// El grabador del navegador entrega MP4 por trozos, y su cabecera solo declara la duración del primero: muchas galerías
// muestran solo esos segundos. Aquí se rehace la cabecera con todos los cuadros, sin volver a comprimir ni cargar el video en memoria.
const completarVideo=(()=>{
  const u32=n=>{const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,n);return b},txt=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
  const une=ps=>{const o=new Uint8Array(ps.reduce((s,p)=>s+p.length,0));let i=0;for(const p of ps){o.set(p,i);i+=p.length}return o};
  const caja=(t,...ps)=>{const c=une(ps);return une([u32(c.length+8),txt(t),c])};
  const tabla=(t,extra,n,vals)=>{const b=new Uint8Array(8+extra.length*4+vals.length*4),d=new DataView(b.buffer);extra.forEach((v,i)=>d.setUint32(4+i*4,v));d.setUint32(4+extra.length*4,n);vals.forEach((v,i)=>d.setUint32(8+extra.length*4+i*4,v));return caja(t,b)};
  const vista=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
  // Cajas dentro de un bloque ya leído: {t, b: todo, c: contenido}
  const hijas=b=>{const d=vista(b),r=[];for(let i=0;i+8<=b.length;){const n=d.getUint32(i);if(n<8||i+n>b.length)throw new Error('MP4 no reconocido');r.push({t:String.fromCharCode(...b.subarray(i+4,i+8)),b:b.subarray(i,i+n),c:b.subarray(i+8,i+n)});i+=n}return r};
  const una=(b,t)=>hijas(b).find(x=>x.t===t)?.c;
  // Escribe una duración en mvhd, tkhd o mdhd; p0 y p1: su lugar en las versiones 0 y 1
  const conDur=(x,p0,p1,v)=>{const b=x.b.slice(),d=vista(b);if(b[8])d.setBigUint64(8+p1,BigInt(v));else d.setUint32(8+p0,v);return b};
  async function mp4(blob){
    const lee=async(a,n)=>new Uint8Array(await blob.slice(a,a+n).arrayBuffer());let ftyp,moov;const moofs=[],datos=[];
    for(let i=0;i+8<=blob.size;){const h=await lee(i,16),d=vista(h);let n=d.getUint32(0),k=8;const t=String.fromCharCode(...h.subarray(4,8));if(n===1){n=Number(d.getBigUint64(8));k=16}else if(!n)n=blob.size-i;if(n<k)throw new Error('MP4 no reconocido');
      if(t==='ftyp')ftyp=await lee(i,n);if(t==='moov')moov=await lee(i,n);if(t==='moof')moofs.push({i,b:await lee(i,n)});if(t==='mdat')datos.push({a:i+k,z:Math.min(i+n,blob.size)});i+=n}
    if(!moov||!ftyp||!moofs.length)return blob;
    const M=moov.subarray(8),pistas={},mvex=una(M,'mvex');
    for(const x of hijas(M))if(x.t==='trak'){const tk=una(x.c,'tkhd'),id=vista(tk).getUint32(tk[0]?20:12),md=una(una(x.c,'mdia'),'mdhd');pistas[id]={esc:vista(md).getUint32(md[0]?20:12),m:[],tro:[],def:[0,0,0]}}
    if(mvex)for(const x of hijas(mvex))if(x.t==='trex'){const d=vista(x.c);pistas[d.getUint32(4)].def=[12,16,20].map(o=>d.getUint32(o))}
    for(const f of moofs)for(const tf of hijas(f.b.subarray(8)))if(tf.t==='traf'){const H=una(tf.c,'tfhd'),h=vista(H),fl=h.getUint32(0)&0xffffff,P=pistas[h.getUint32(4)];let o=8,base=f.i,[dur,tam,ban]=P.def;
      if(fl&1){base=Number(h.getBigUint64(o));o+=8}if(fl&2)o+=4;if(fl&8){dur=h.getUint32(o);o+=4}if(fl&16){tam=h.getUint32(o);o+=4}if(fl&32)ban=h.getUint32(o);
      const T=una(tf.c,'tfdt');let t=T?T[0]?Number(vista(T).getBigUint64(4)):vista(T).getUint32(4):P.fin||0,pos=base;
      for(const tr of hijas(tf.c))if(tr.t==='trun'){const d=vista(tr.c),g=d.getUint32(0)&0xffffff,n=d.getUint32(4);let q=8,pri=null;if(g&1){pos=base+d.getInt32(q);q+=4}if(g&4){pri=d.getUint32(q);q+=4}
        if(n)P.tro.push({pos,n});for(let j=0;j<n;j++){let D=dur,S=tam,B=j===0&&pri!==null?pri:ban,C=0;if(g&256){D=d.getUint32(q);q+=4}if(g&512){S=d.getUint32(q);q+=4}if(g&1024){B=d.getUint32(q);q+=4}if(g&2048){C=d.getInt32(q);q+=4}P.m.push({t,D,S,C,k:!(B&0x10000)});t+=D;pos+=S}}
      P.fin=t}
    const usadas=Object.values(pistas).filter(p=>p.m.length);if(!usadas.length)return blob;
    // El tiempo de cada cuadro manda: así un hueco entre trozos no desfasa imagen y sonido
    for(const p of usadas){p.ini=p.m[0].t;p.m.forEach((m,i)=>{const s=p.m[i+1];if(s)m.D=Math.max(0,s.t-m.t)});p.dur=p.m.reduce((s,m)=>s+m.D,0)}
    const cero=Math.min(...usadas.map(p=>p.ini/p.esc)),mv=una(M,'mvhd'),E=vista(mv).getUint32(mv[0]?20:12);
    for(const p of usadas){p.esp=Math.round((p.ini/p.esc-cero)*E);p.tot=p.esp+Math.round(p.dur/p.esc*E)}
    const total=Math.max(...usadas.map(p=>p.tot)),peso=datos.reduce((s,x)=>s+x.z-x.a,0),largo=peso+1e8>2**32;
    const corre=(vals)=>{const r=[];for(const v of vals)if(r.length&&r.at(-1)===v)r[r.length-2]++;else r.push(1,v);return r};
    const arma=ini=>{const lugar=pos=>{let s=ini;for(const x of datos){if(pos>=x.a&&pos<x.z)return s+pos-x.a;s+=x.z-x.a}throw new Error('Trozo fuera de lugar')};
      const stbl=(p,x)=>{const st=corre(p.m.map(m=>m.D)),ct=corre(p.m.map(m=>m.C>>>0)),sc=[];p.tro.forEach((c,i)=>{if(!i||p.tro[i-1].n!==c.n)sc.push(i+1,c.n,1)});const of=p.tro.map(c=>lugar(c.pos)),ks=p.m.flatMap((m,i)=>m.k?[i+1]:[]);
        const o=[hijas(x).find(y=>y.t==='stsd').b,tabla('stts',[],st.length/2,st)];if(p.m.some(m=>m.C)){const c=tabla('ctts',[],ct.length/2,ct);if(p.m.some(m=>m.C<0))c[8]=1;o.push(c)}if(ks.length<p.m.length)o.push(tabla('stss',[],ks.length,ks));
        o.push(tabla('stsc',[],sc.length/3,sc),tabla('stsz',[0],p.m.length,p.m.map(m=>m.S)),largo?tabla('co64',[],of.length,of.flatMap(v=>[Math.floor(v/2**32),v%2**32])):tabla('stco',[],of.length,of));return caja('stbl',...o)};
      const pista=x=>{const tk=una(x.c,'tkhd'),p=pistas[vista(tk).getUint32(tk[0]?20:12)];if(!p.m.length)return new Uint8Array(0);const sub=(b,f)=>hijas(b).map(y=>f[y.t]?f[y.t](y):y.b);
        const partes=sub(x.c,{tkhd:y=>conDur(y,20,28,p.tot),mdia:y=>caja('mdia',...sub(y.c,{mdhd:z=>conDur(z,16,24,p.dur),minf:z=>caja('minf',...sub(z.c,{stbl:w=>stbl(p,w.c)}))}))});
        if(p.esp)partes.splice(1,0,caja('edts',tabla('elst',[],2,[p.esp,0xffffffff,0x10000,p.tot-p.esp,0,0x10000])));return caja('trak',...partes)};
      return caja('moov',...hijas(M).filter(x=>x.t!=='mvex').map(x=>x.t==='mvhd'?conDur(x,16,24,total):x.t==='trak'?pista(x):x.b))};
    const k=largo?16:8,tam=arma(NaN).length,cab=largo?une([u32(1),txt('mdat'),u32(Math.floor((peso+16)/2**32)),u32((peso+16)%2**32)]):une([u32(peso+8),txt('mdat')]);
    return new Blob([ftyp,arma(ftyp.length+tam+k),cab,...datos.map(x=>blob.slice(x.a,x.z))],{type:blob.type})}
  // WebM: solo falta anotar la duración, en milisegundos
  async function webm(blob,seg){const b=new Uint8Array(await blob.slice(0,4096).arrayBuffer());for(let i=0;i<b.length-5;i++)if(b[i]===0x15&&b[i+1]===0x49&&b[i+2]===0xa9&&b[i+3]===0x66){
      let L=1;while(L<=8&&!(b[i+4]&(0x80>>(L-1))))L++;let n=b[i+4]&(0xff>>L);for(let j=1;j<L;j++)n=n*256+b[i+4+j];const a=i+4+L,z=a+n;if(z>b.length)return blob;
      for(let j=a;j<z-2;j++)if(b[j]===0x44&&b[j+1]===0x89&&b[j+2]===0x88)return blob;
      const d=new Uint8Array(11);d.set([0x44,0x89,0x88]);vista(d).setFloat64(3,seg*1000);const s=n+11,t=new Uint8Array(8);t[0]=1;vista(t).setUint32(4,s);return new Blob([b.slice(0,i+4),t,d,b.slice(a,z),blob.slice(z)],{type:blob.type})}return blob}
  return async(blob,seg)=>{try{return await(blob.type.includes('mp4')?mp4(blob):webm(blob,seg))}catch(e){console.error(e);return blob}}
})();
