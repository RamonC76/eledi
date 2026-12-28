// Motor de imagen: todo trabaja sobre canvas, en el navegador
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const cx=c=>c.getContext('2d',{willReadFrequently:true});
const copy=c=>{const d=mk(c.width,c.height);cx(d).drawImage(c,0,0);return d};
const px=c=>cx(c).getImageData(0,0,c.width,c.height);
const clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('No se pudo leer la imagen'));i.src=u});
const svgImg=s=>loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s));
function cover(g,img,w,h,z=1,dx=0,dy=0){const iw=img.videoWidth||img.naturalWidth||img.width,ih=img.videoHeight||img.naturalHeight||img.height,s=Math.max(w/iw,h/ih)*z,W=iw*s,H=ih*s;g.drawImage(img,(w-W)/2+dx*(W-w)/2,(h-H)/2+dy*(H-h)/2,W,H)}
const ADJ0={exp:0,con:0,sat:0,temp:0,fade:0,sepia:0,vig:0,grain:0,sharp:0,blur:0};
const isZero=a=>Object.keys(ADJ0).every(k=>!a[k]);
function box(src,w,h,r){ // desenfoque de caja en 2 pasadas, 4 canales
  let a=src,b=new Uint8ClampedArray(src.length);
  for(let p=0;p<2;p++){
    for(let c=0;c<4;c++){
      for(let y=0;y<h;y++){let s=0;const o=y*w;for(let i=-r;i<=r;i++)s+=a[(o+clampN(i,0,w-1))*4+c];
        for(let x=0;x<w;x++){b[(o+x)*4+c]=s/(2*r+1);s+=a[(o+Math.min(w-1,x+r+1))*4+c]-a[(o+Math.max(0,x-r))*4+c]}}}
    const t=new Uint8ClampedArray(src.length);
    for(let c=0;c<4;c++)for(let x=0;x<w;x++){let s=0;for(let i=-r;i<=r;i++)s+=b[(clampN(i,0,h-1)*w+x)*4+c];
      for(let y=0;y<h;y++){t[(y*w+x)*4+c]=s/(2*r+1);s+=b[(Math.min(h-1,y+r+1)*w+x)*4+c]-b[(Math.max(0,y-r)*w+x)*4+c]}}
    a=t}
  return a}
function grade(c,a,quick){
  if(isZero(a))return;
  const g=cx(c),w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data;
  if(!quick&&a.blur)d.set(box(d,w,h,Math.max(1,Math.round(a.blur/100*w/60))));
  if(!quick&&a.sharp){const b=box(d,w,h,1),k=a.sharp/40;for(let i=0;i<d.length;i++)if(i%4<3)d[i]=d[i]+(d[i]-b[i])*k}
  const e=2**(a.exp/60),k=1+a.con/110,t=a.temp*.35,f=a.fade*.6,lut=o=>{const l=new Uint8ClampedArray(256);for(let i=0;i<256;i++){const v=(i*e-128)*k+128+o;l[i]=v*(1-f/255)+f}return l};
  const R=lut(t),G=lut(t*.15),B=lut(-t),s=1+a.sat/100,q=a.sepia/100,n=a.grain*.6;
  for(let i=0;i<d.length;i+=4){let r=R[d[i]],v=G[d[i+1]],b=B[d[i+2]];const l=.3*r+.59*v+.11*b;r=l+(r-l)*s;v=l+(v-l)*s;b=l+(b-l)*s;
    if(q){r+=(l*1.08+16-r)*q;v+=(l*.93+6-v)*q;b+=(l*.72-b)*q}
    if(n){const z=(Math.random()-.5)*n;r+=z;v+=z;b+=z}
    d[i]=r;d[i+1]=v;d[i+2]=b}
  g.putImageData(im,0,0);
  if(a.vig){const v=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.hypot(w,h)*.55);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(0,0,0,${a.vig/115})`);g.globalCompositeOperation='source-atop';g.fillStyle=v;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'}
}
// Mezcla el resultado de fn(r,g,b,x,y) según la opacidad de la selección
function mapSel(base,mask,fn){const c=copy(base),g=cx(c),im=px(c),d=im.data,m=px(mask).data,w=c.width;
  for(let i=0;i<d.length;i+=4){const k=m[i+3]/255;if(k){const p=i/4,o=fn(d[i],d[i+1],d[i+2],p%w,p/w|0,i);d[i]+=(o[0]-d[i])*k;d[i+1]+=(o[1]-d[i+1])*k;d[i+2]+=(o[2]-d[i+2])*k}}
  g.putImageData(im,0,0);return c}
function meanLum(base,mask){const d=px(base).data,m=px(mask).data;let s=0,n=0;for(let i=0;i<d.length;i+=16){const k=m[i+3];s+=(.3*d[i]+.59*d[i+1]+.11*d[i+2])*k;n+=k}return n?s/n:128}
function recolor(base,mask,color,amount=1,print='liso',color2='#ffffff'){
  const a=hex(color),b=hex(color2),L=Math.max(24,meanLum(base,mask)),u=Math.max(8,base.width/34);
  return mapSel(base,mask,(r,g,bl,x,y)=>{const l=(.3*r+.59*g+.11*bl)/L,X=x%(2*u),Y=y%(2*u);
    let t=0;if(print==='rayas')t=Y<u?1:0;else if(print==='cuadros')t=((X<u)+(Y<u))/2;else if(print==='lunares')t=Math.hypot(X-u,Y-u)<u*.45?1:0;
    const sh=v=>{const z=v*Math.min(l,1);return z+(255-z)*Math.max(0,l-1)*.45};
    return [0,1,2].map(i=>{const v=sh(a[i]+(b[i]-a[i])*t);return [r,g,bl][i]*(1-amount)+v*amount})})}
function blurSel(base,mask,n){const w=base.width,b=box(px(base).data,w,base.height,Math.max(2,Math.round(w*n/2500)));return mapSel(base,mask,(r,g,l,x,y,i)=>[b[i],b[i+1],b[i+2]])}
function cut(base,mask,keep){const c=copy(base),g=cx(c);g.globalCompositeOperation=keep?'destination-in':'destination-out';g.drawImage(mask,0,0);return c}
// Varita: región contigua de color parecido
function wand(base,mask,x,y,tol){const w=base.width,h=base.height,d=px(base).data,im=px(mask),m=im.data,s=(y*w+x)*4,c=[d[s],d[s+1],d[s+2]],seen=new Uint8Array(w*h),q=[y*w+x],T=tol*tol*3;seen[q[0]]=1;
  while(q.length){const p=q.pop(),i=p*4;if((d[i]-c[0])**2+(d[i+1]-c[1])**2+(d[i+2]-c[2])**2>T)continue;m[i]=m[i+1]=m[i+2]=m[i+3]=255;const X=p%w;for(const n of[X?p-1:-1,X<w-1?p+1:-1,p-w,p+w])if(n>=0&&n<w*h&&!seen[n]){seen[n]=1;q.push(n)}}
  cx(mask).putImageData(im,0,0)}
// Borrador de objetos: PatchMatch multiescala. Rellena con textura del entorno.
function inpaint(base,mask){
  const W=base.width,H=base.height,md=px(mask).data;let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(md[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return null;
  const mg=Math.max(40,Math.max(x1-x0,y1-y0)*.9)|0;x0=Math.max(0,x0-mg);y0=Math.max(0,y0-mg);x1=Math.min(W,x1+mg+1);y1=Math.min(H,y1+mg+1);
  const rw=x1-x0,rh=y1-y0,top=Math.min(1,230/Math.max(rw,rh)),R=3;let prev=null,last=null;
  for(const lv of[.2,.4,.7,1]){
    const s=top*lv,w=Math.max(12,Math.round(rw*s)),h=Math.max(12,Math.round(rh*s)),c=mk(w,h),mc=mk(w,h);
    cx(c).drawImage(base,x0,y0,rw,rh,0,0,w,h);cx(mc).drawImage(mask,x0,y0,rw,rh,0,0,w,h);
    const id=px(c).data,a=px(mc).data,I=new Float32Array(w*h*3),hole=new Uint8Array(w*h);
    for(let i=0;i<w*h;i++){I[i*3]=id[i*4];I[i*3+1]=id[i*4+1];I[i*3+2]=id[i*4+2]}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){let m=id[(y*w+x)*4+3]<250;for(let v=-1;v<2&&!m;v++)for(let u=-1;u<2;u++){const X=x+u,Y=y+v;if(X>=0&&Y>=0&&X<w&&Y<h&&a[(Y*w+X)*4+3]>12)m=true}hole[y*w+x]=m?1:0}
    const ok=[],good=new Uint8Array(w*h);for(let y=R;y<h-R;y++)for(let x=R;x<w-R;x++){let g=1;for(let v=-R;v<=R&&g;v++)for(let u=-R;u<=R;u++)if(hole[(y+v)*w+x+u]){g=0;break}if(g){good[y*w+x]=1;ok.push(y*w+x)}}
    if(!ok.length){if(lv<1)continue;return null}
    const hs=[];for(let i=0;i<w*h;i++)if(hole[i])hs.push(i);
    const N=new Int32Array(w*h),D=new Float32Array(w*h).fill(1e12),rnd=()=>ok[Math.random()*ok.length|0];
    for(const i of hs){let t=rnd();if(prev){const x=i%w,y=i/w|0,qx=Math.min(prev.w-1,x*prev.w/w|0),qy=Math.min(prev.h-1,y*prev.h/h|0),q=qy*prev.w+qx;if(prev.hole[q]){const n=prev.N[q],X=clampN(Math.round(x+(n%prev.w-qx)*w/prev.w),0,w-1),Y=clampN(Math.round(y+((n/prev.w|0)-qy)*h/prev.h),0,h-1);if(good[Y*w+X])t=Y*w+X}}
      N[i]=t;for(let k=0;k<3;k++)I[i*3+k]=I[t*3+k]}
    if(!prev){let left=hs.slice();const st=Uint8Array.from(hole);while(left.length){const nx=[],set=[];for(const i of left){const x=i%w;let n=0,r=[0,0,0];for(const q of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(q>=0&&q<w*h&&!st[q]){n++;for(let k=0;k<3;k++)r[k]+=I[q*3+k]}if(n){for(let k=0;k<3;k++)I[i*3+k]=r[k]/n;set.push(i)}else nx.push(i)}if(!set.length)break;set.forEach(i=>st[i]=0);left=nx}}
    const dist=(p,q,mx)=>{const x=p%w,y=p/w|0;let e=0,n=0;for(let v=-R;v<=R;v++){const Y=y+v;if(Y<0||Y>=h)continue;for(let u=-R;u<=R;u++){const X=x+u;if(X<0||X>=w)continue;const i=(Y*w+X)*3,j=(q+v*w+u)*3,k=hole[Y*w+X]?1:3;e+=k*((I[i]-I[j])**2+(I[i+1]-I[j+1])**2+(I[i+2]-I[j+2])**2);n+=k}if(e>mx*147)return 1e12}return e/n};
    for(let it=0;it<(lv<1?6:4);it++){
      for(const i of hs)D[i]=dist(i,N[i],1e12);
      for(let ps=0;ps<2;ps++){const st=ps?-1:1;for(let z=0;z<hs.length;z++){const i=hs[ps?hs.length-1-z:z],x=i%w;
        const tr=q=>{if(q>=0&&q<w*h&&good[q]&&q!==N[i]){const e=dist(i,q,D[i]);if(e<D[i]){D[i]=e;N[i]=q}}};
        const l=i-st,u=i-st*w;if(l>=0&&l<w*h&&hole[l]&&Math.abs(l%w-x)===1)tr(N[l]+st);if(u>=0&&u<w*h&&hole[u])tr(N[u]+st*w);
        for(let r=Math.max(w,h);r>=1;r/=2){const n=N[i],X=n%w+(Math.random()*2-1)*r|0,Y=(n/w|0)+(Math.random()*2-1)*r|0;if(X>=0&&Y>=0&&X<w&&Y<h)tr(Y*w+X)}}}
      const O=new Float32Array(w*h*3),K=new Float32Array(w*h);
      for(const i of hs){const x=i%w,y=i/w|0,wt=1/(40+D[i]);for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){const X=x+u,Y=y+v;if(X<0||Y<0||X>=w||Y>=h)continue;const p=Y*w+X;if(!hole[p])continue;const q=(N[i]+v*w+u)*3;K[p]+=wt;O[p*3]+=I[q]*wt;O[p*3+1]+=I[q+1]*wt;O[p*3+2]+=I[q+2]*wt}}
      for(const i of hs)for(let k=0;k<3;k++)I[i*3+k]=O[i*3+k]/K[i]}
    prev={N,w,h,hole};last=I}
  // Pasar a resolución completa: detalle copiado del origen + color suave del relleno
  const out=copy(base),im=cx(out).getImageData(x0,y0,rw,rh),d=im.data,src=new Uint8ClampedArray(d),{N,w,h,hole}=prev;
  const lo=(x,y,k)=>{const X=clampN(x,0,w-1.001),Y=clampN(y,0,h-1.001),a=X|0,b=Y|0,u=X-a,v=Y-b,i=(b*w+a)*3+k;return(last[i]*(1-u)+last[i+3]*u)*(1-v)+(last[i+w*3]*(1-u)+last[i+w*3+3]*u)*v};
  for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){const fx=x*w/rw,fy=y*h/rh,p=(fy|0)*w+(fx|0);if(!hole[p])continue;const n=N[p],sx=clampN(Math.round(x+(n%w-(p%w))*rw/w),0,rw-1),sy=clampN(Math.round(y+((n/w|0)-(p/w|0))*rh/h),0,rh-1),j=(sy*rw+sx)*4,i=(y*rw+x)*4;
    const lx=sx*w/rw-.5,ly=sy*h/rh-.5;for(let k=0;k<3;k++)d[i+k]=lo(fx-.5,fy-.5,k)+(src[j+k]-lo(lx,ly,k));d[i+3]=255}
  cx(out).putImageData(im,x0,y0);return out}
function autoLevels(base){const c=copy(base),im=px(c),d=im.data,h=[0,1,2].map(()=>new Uint32Array(256));let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>20){n++;for(let k=0;k<3;k++)h[k][d[i+k]]++}
  const l=h.map(q=>{let s=0,a=0,b=255;while(a<254&&(s+=q[a])<n*.004)a++;s=0;while(b>a+1&&(s+=q[b])<n*.004)b--;a*=.85;b=255-(255-b)*.85;return Uint8ClampedArray.from({length:256},(_,i)=>(i-a)*255/(b-a))});
  for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=l[k][d[i+k]];cx(c).putImageData(im,0,0);return c}
function denoise(base){ // mediana 3×3: quita grano, motas y rayas finas
  const c=copy(base),im=px(c),d=im.data,s=new Uint8ClampedArray(d),w=c.width,h=c.height,v=new Uint8Array(9);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)for(let k=0;k<3;k++){const i=(y*w+x)*4+k;let n=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const z=s[i+(b*w+a)*4];let j=n++;while(j&&v[j-1]>z){v[j]=v[j-1];j--}v[j]=z}d[i]=v[4]}
  cx(c).putImageData(im,0,0);return c}
function upscale(base){const k=Math.min(2,4096/Math.max(base.width,base.height)),c=mk(base.width*k,base.height*k),g=cx(c);g.imageSmoothingQuality='high';g.drawImage(base,0,0,c.width,c.height);grade(c,{...ADJ0,sharp:32});return c}
// Segmentación de personas (MediaPipe, modelo local)
let segP;
function segmenter(say){return segP||=(async()=>{
  const get=async(u,t)=>{const r=await fetch(u);if(!r.ok)throw new Error(u);const rd=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);n+=value.length;say(`${t}: ${(n/1e6).toFixed(1)} MB`)}return new Blob(p)};
  const V=await import('./ia/vision.js'),m=await get('ia/modelo.tflite','Descargando modelo');
  say('Preparando el modelo');
  return V.ImageSegmenter.createFromOptions({wasmLoaderPath:'ia/wasm.js',wasmBinaryPath:'ia/wasm.wasm'},{baseOptions:{modelAssetBuffer:new Uint8Array(await m.arrayBuffer()),delegate:'CPU'},runningMode:'IMAGE',outputCategoryMask:false,outputConfidenceMasks:true})
})().catch(e=>{segP=null;throw e})}
async function segment(base,say){
  const s=await segmenter(say);say('Buscando a la persona');await new Promise(r=>setTimeout(r,30));
  const k=Math.min(1,768/Math.max(base.width,base.height)),c=mk(base.width*k,base.height*k),g=cx(c);g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(base,0,0,c.width,c.height);
  const r=s.segment(c),M=r.confidenceMasks,w=M[0].width,h=M[0].height,A=M.map(m=>Float32Array.from(m.getAsFloat32Array()));r.close?.();
  const make=f=>{const c=mk(w,h),im=cx(c).createImageData(w,h);for(let i=0;i<w*h;i++){im.data.fill(255,i*4,i*4+3);im.data[i*4+3]=clampN((f(i)-.3)/.4,0,1)*255}cx(c).putImageData(im,0,0);const o=mk(base.width,base.height),g=cx(o);g.imageSmoothingQuality='high';g.drawImage(c,0,0,o.width,o.height);return o};
  // Quitar motas: solo quedan las regiones grandes de primer plano
  const L=new Int32Array(w*h),Z=[0];for(let i=0;i<w*h;i++)if(!L[i]&&A[0][i]<.7){const id=Z.length,q=[i];L[i]=id;let z=0;while(q.length){const p=q.pop(),x=p%w;z++;for(const v of[x?p-1:-1,x<w-1?p+1:-1,p-w,p+w])if(v>=0&&v<w*h&&!L[v]&&A[0][v]<.7){L[v]=id;q.push(v)}}Z.push(z)}
  const big=Math.max(...Z);for(let i=0;i<w*h;i++)if(L[i]&&Z[L[i]]<big*.12){A[0][i]=1;A[1][i]=A[4][i]=0}
  let n=0;for(let i=0;i<w*h;i++)if(A[0][i]<.5)n++;
  return{found:n>w*h*.004,persona:make(i=>1-A[0][i]),ropa:make(i=>A[4][i]),pelo:make(i=>A[1][i]),cara:make(i=>A[3][i])}}
