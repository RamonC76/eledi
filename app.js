{
const CORAL=getComputedStyle(document.documentElement).getPropertyValue('--coral').trim()||'#ff6b4a';
const $=i=>document.getElementById(i),$$=s=>[...document.querySelectorAll(s)];
const PRE={Original:{},Cálido:{temp:38,sat:12,exp:4},Frío:{temp:-34,con:8},Vivo:{sat:48,con:16},Suave:{fade:26,con:-14,exp:6},Cine:{con:22,sat:-22,temp:12,vig:42,fade:10},Sepia:{sepia:90,con:6,vig:26},'B y N':{sat:-100,con:24}};
const LAB={exp:'Luz',con:'Contraste',sat:'Saturación',temp:'Temperatura',sharp:'Nitidez',blur:'Desenfoque',vig:'Viñeta',grain:'Grano',fade:'Desvaído',sepia:'Sepia'};
const NAT=window.ElediAndroid,UI={};if(NAT)document.documentElement.classList.add('nat');
let mode='foto',tab='Color',tool='add',zoom=1,doc=null,mask=null,selSrc='',hist=[],hi=-1,orig=null,busy=false,cache={};
let CH={corte:'largo',pelo:'#3a221b',piel:'#c98a63',ojos:'#4b7a4a',prenda:'chaqueta',ropa:'#ff6b4a',color2:'#f6e6cf',estampado:'liso',accesorio:'gafas',gesto:'sonrisa',fondo:'estudio'};
try{Object.assign(CH,JSON.parse(localStorage.getItem('estudio-personaje')||'{}'))}catch{}
let mt;const say=(t,hold)=>{$('msg').textContent=$('hmsg').textContent=t;clearTimeout(mt);if(t&&!hold)mt=setTimeout(()=>$('msg').textContent=$('hmsg').textContent='',4200)};
const tick=()=>new Promise(r=>setTimeout(r,40));
async function run(t,f){if(busy)return;busy=true;say(t,true);await tick();try{const m=await f();say(m||'')}catch(e){console.error(e);say('No se pudo completar. '+(e.message||''))}busy=false}

/* ---------- foto ---------- */
const out=$('out'),ov=$('ov');
function commit(){hist=hist.slice(0,hi+1);hist.push({...doc,adj:{...doc.adj}});if(hist.length>25)hist.shift();hi=hist.length-1;ui()}
function go(d){if(T||!hist[hi+d])return;hi+=d;const o=doc;doc={...hist[hi],adj:{...hist[hi].adj}};if(o.base.width!==doc.base.width||o.base.height!==doc.base.height)clearSel();sync();render();ui();thumbs()}
function ui(){$('undo').disabled=T||mode!=='foto'||hi<1;$('redo').disabled=T||mode!=='foto'||hi>=hist.length-1;stackUi();UI.stack?.()}
function paintBg(g,w,h){const b=doc.bg;if(!b)return;if(b.color){g.fillStyle=b.color;g.fillRect(0,0,w,h)}else if(b.img)cover(g,b.img,w,h)}
function compose(){const c=mk(doc.base.width,doc.base.height),g=cx(c);paintBg(g,c.width,c.height);g.drawImage(doc.base,0,0);grade(c,doc.adj);return c}
let raf=0;const soon=()=>{raf||=requestAnimationFrame(()=>{raf=0;render()})};
function render(){if(mode!=='foto'||!doc)return;if(T)return preview();const c=compose();out.width=ov.width=c.width;out.height=ov.height=c.height;cx(out).drawImage(c,0,0);fit();overlay();$('info').textContent=`${c.width} × ${c.height} px`}
function fit(){const v=$('view'),p=innerWidth<821?20:40,s=Math.min((v.clientWidth-p)/out.width,(v.clientHeight-p)/out.height)*zoom;$('wrap').style.width=out.width*s+'px';$('wrap').style.height=out.height*s+'px';$('zv').textContent=Math.round(zoom*100)+' %'}
let cur=null,drag=null,T=null;
function overlay(){const g=cx(ov),w=ov.width,h=ov.height;g.clearRect(0,0,w,h);if(mode!=='foto')return;if(T)return toolOv(g,w,h);
  if(tab==='Zonas'&&mask&&!UI.hide){g.globalAlpha=.55;g.drawImage(mask,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-in';g.fillStyle=CORAL;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';}
  const u=w/Math.max(1,$('wrap').clientWidth);g.lineWidth=2*u;
  if(drag?.rect){const r=drag.rect;g.strokeStyle='#fff';g.strokeRect(...r);g.setLineDash([8*u,8*u]);g.strokeStyle='#000';g.strokeRect(...r);g.setLineDash([])}
  else if(cur&&tab==='Zonas'&&(tool==='add'||tool==='sub')){g.strokeStyle='#fff';g.beginPath();g.arc(cur[0],cur[1],br(),0,7);g.stroke();g.lineWidth=u;g.strokeStyle='#000';g.stroke()}}
const br=()=>+$('bsize').value*Math.max(out.width,out.height)/1400;
function clearSel(){mask=doc?mk(doc.base.width,doc.base.height):null;selSrc='';overlay()}
const hasSel=()=>{const d=px(mask).data;for(let i=3;i<d.length;i+=4)if(d[i]>40)return true;return false};
function needSel(){if(hasSel())return true;say('Primero elige una zona: usa Ropa, Pelo, Persona o pinta con el pincel.');return false}
function setImage(src,o={}){flush('foto');const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height,k=Math.min(1,1600/Math.max(w,h)),b=mk(w*k,h*k),g=cx(b);g.imageSmoothingQuality='high';g.drawImage(src,0,0,b.width,b.height);
  doc={base:b,adj:{...ADJ0},bg:null,back:null,known:o.known||null};orig=b;hist=[];hi=-1;zoom=1;cache={};home(false);setMode('foto');clearSel();commit();sync();render();thumbs();UI.photo?.();fresh('foto')}
function edit(b,p={}){UI.hide=!!NAT;doc={...doc,stack:null,base:b,...p};commit();render();thumbs()}
function thumbs(){const s=mk(120,120);const c=mk(doc.base.width,doc.base.height);paintBg(cx(c),c.width,c.height);cx(c).drawImage(doc.base,0,0);cover(cx(s),c,120,120);
  $$('#presets canvas').forEach((t,i)=>{const d=copy(s);grade(d,{...ADJ0,...Object.values(PRE)[i]});cx(t).clearRect(0,0,120,120);cx(t).drawImage(d,0,0)});
  $$('#looks canvas').forEach((t,i)=>{const d=replay(s,Object.values(looksAll())[i]||[]);cx(t).clearRect(0,0,120,120);cx(t).drawImage(d,0,0)})}
$('presets').innerHTML=Object.keys(PRE).map(k=>`<button data-p="${k}"><canvas width="120" height="120"></canvas>${k}</button>`).join('');
$('sliders').innerHTML=Object.keys(LAB).map(k=>`<label for="s-${k}">${LAB[k]}<input type="range" id="s-${k}" data-k="${k}" min="${['exp','con','sat','temp'].includes(k)?-100:0}" max="100"><output></output></label>`).join('');
const sync=()=>$$('#sliders input').forEach(i=>{i.value=doc.adj[i.dataset.k]||0;i.nextSibling.textContent=i.value});
$('sliders').oninput=e=>{doc.adj[e.target.dataset.k]=+e.target.value;e.target.nextSibling.textContent=e.target.value;soon()};
$('sliders').onchange=commit;
$('presets').onclick=e=>{const b=e.target.closest('button');if(b){doc.adj={...ADJ0,...PRE[b.dataset.p]};sync();commit();render()}};
$('adj0').onclick=()=>{doc.adj={...ADJ0};sync();commit();render()};
const TABS=['Herramientas','Color','Zonas','Fondo','Formato','Restaurar'];
$('tabs').innerHTML=TABS.map(t=>`<button data-tab="${t}">${t}</button>`).join('');
function setTab(t){if(T)closeTool();tab=t;if(t==='Zonas'&&tool==='crop')setTool('add');$$('#tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.tab===t);b.setAttribute('aria-pressed',b.dataset.tab===t)});$$('section[data-t]').forEach(s=>s.classList.toggle('on',s.dataset.t===t));drawCls();overlay()}
$('tabs').onclick=e=>{if(e.target.dataset.tab){if(tool==='crop')setTool('add');setTab(e.target.dataset.tab)}};
const drawing=()=>!!T||mode==='foto'&&(tab==='Zonas'||tool==='crop');
const drawCls=()=>{$('stage').classList.toggle('draw',drawing());$('stage').classList.toggle('pan',!drawing())};
function setTool(k){tool=k;$$('[data-k]').forEach(b=>b.tagName==='BUTTON'&&b.classList.toggle('on',b.dataset.k===k));UI.tool?.();drawCls()}
$('tools').onclick=e=>e.target.dataset.k&&setTool(e.target.dataset.k);$('cropb').onclick=()=>setTool(tool==='crop'?'add':'crop');

/* selección automática */
async function auto(n){const key=doc.base;let k=doc.known||cache.k;
  if(!k){k=await segment(doc.bg||hist[hi].back?compose():doc.base,t=>say(t,true));if(!k.found)throw new Error('No encontré a una persona. Pinta la zona con el pincel.');if(key===doc.base)cache={k}}
  if(n==='fondo'){const c=mk(doc.base.width,doc.base.height),g=cx(c);g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-out';g.drawImage(k.persona,0,0);return c}
  if(n==='cara'&&!k.cara){const c=copy(k.persona),g=cx(c);g.globalCompositeOperation='destination-out';g.drawImage(k.ropa,0,0);g.drawImage(k.pelo,0,0);return c}
  return copy(k[n])}
$('auto').onclick=e=>{const n=e.target.dataset.a;if(n)run('Analizando',async()=>{mask=await auto(n);selSrc=n;UI.hide=false;overlay();return'Zona elegida. Ajústala con el pincel o la goma.'})};
$('inv').onclick=()=>{const c=mk(mask.width,mask.height),g=cx(c);g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-out';g.drawImage(mask,0,0);mask=c;selSrc='';overlay()};
$('none').onclick=clearSel;
const pos=e=>{const r=ov.getBoundingClientRect();return[(e.clientX-r.left)*ov.width/r.width,(e.clientY-r.top)*ov.height/r.height]};
function dab(a,b){const g=cx(mask);g.globalCompositeOperation=tool==='sub'?'destination-out':'source-over';g.strokeStyle='#fff';g.lineCap='round';g.lineWidth=br()*2;g.beginPath();g.moveTo(...a);g.lineTo(b[0]+.01,b[1]);g.stroke();g.globalCompositeOperation='source-over'}
ov.onpointerdown=e=>{if(UI.subDown?.(e))return;if(T)return tDown(e);if(!drawing()||busy||e.button)return;UI.hide=false;const p=pos(e);if(tool==='wand'){run('Buscando color parecido',()=>{wand(doc.base,mask,clampN(p[0]|0,0,ov.width-1),clampN(p[1]|0,0,ov.height-1),+$('tol').value);selSrc='';overlay()});return}
  ov.setPointerCapture(e.pointerId);drag={a:p,l:p};if(tool==='add'||tool==='sub'){if(tool==='add')selSrc='';dab(p,p)}overlay()};
ov.onpointermove=e=>{if(UI.subMove?.(e))return;if(T)return tMove(e);cur=pos(e);if(drag){if(tool==='rect'||tool==='crop'){const a=[clampN(drag.a[0],0,ov.width),clampN(drag.a[1],0,ov.height)],b=[clampN(cur[0],0,ov.width),clampN(cur[1],0,ov.height)];drag.rect=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])]}else{dab(drag.l,cur);drag.l=cur}}if(drawing())overlay()};
ov.onpointerup=ov.onpointercancel=e=>{if(UI.subUp?.())return;if(T)return tUp(e);const r=drag?.rect;drag=null;if(r&&r[2]>8&&r[3]>8){if(tool==='crop'){geo(r[2],r[3],(g,c)=>g.drawImage(c,-r[0],-r[1]));setTool('add')}else{const g=cx(mask);g.fillStyle='#fff';g.fillRect(...r);selSrc=''}}overlay()};
ov.onpointerleave=()=>{cur=null;overlay()};

/* cambios en la zona */
$('print').innerHTML=PRINT.map(p=>`<option>${p}</option>`).join('');
$('paint').onclick=()=>needSel()&&run('Aplicando',()=>edit(recolor(doc.base,mask,$('c1').value,$('amt').value/100,$('print').value,$('c2').value)));
$('blur').onclick=()=>needSel()&&run('Desenfocando',()=>edit(blurSel(doc.base,mask,40)));
$('del').onclick=()=>needSel()&&run('Recortando',()=>{edit(cut(doc.base,mask),{back:doc.back||doc.base});clearSel()});
$('erase').onclick=()=>{if(!needSel())return;if(selSrc==='ropa'||selSrc==='persona')return say('Para la ropa y las personas usa color, estampado o recorte. Borrar sirve para objetos y manchas.');
  run('Borrando y rellenando',async()=>{const r=NAT?(await erase(doc.base,mask)).img:inpaint(doc.base,mask);NAT?.soltar();if(!r)throw new Error('La zona es demasiado grande para rellenarla.');edit(r);clearSel()})};

/* fondo */
$('scenes').innerHTML=SCENES.map(s=>`<button data-s="${s}"><img alt="" src="data:image/svg+xml,${encodeURIComponent(svgWrap(scene(s),200,200))}">${s[0].toUpperCase()+s.slice(1)}</button>`).join('');
const transparent=()=>{const d=px(doc.base).data;for(let i=3;i<d.length;i+=64)if(d[i]<200)return true;return false};
async function setBg(bg){let p={bg},b=doc.base;if(!transparent()){const m=await auto('persona');p.back=doc.base;b=cut(doc.base,m,true)}edit(b,p)}
const sceneImg=async n=>svgImg(svgWrap(scene(n),Math.min(1600,doc.base.width),Math.min(1600,doc.base.height)));
$('nobg').onclick=()=>run('Quitando el fondo',()=>setBg(null));$('bgno').onclick=$('nobg').onclick;
$('scenes').onclick=e=>{const b=e.target.closest('button');if(b)run('Cambiando el fondo',async()=>setBg({img:await sceneImg(b.dataset.s)}))};
$('bgc').onchange=e=>run('Cambiando el fondo',()=>setBg({color:e.target.value}));
$('bgup').onclick=()=>$('bgfile').click();$('bgfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)run('Cambiando el fondo',async()=>setBg({img:await loadImg(URL.createObjectURL(f))}))};
$('bgblur').onclick=()=>run('Desenfocando el fondo',async()=>{const b=doc.back||doc.base,c=copy(b),im=px(c);im.data.set(box(im.data,c.width,c.height,Math.max(4,c.width/50|0)));cx(c).putImageData(im,0,0);await setBg({img:c})});

/* formato */
function geo(w,h,f){const t=c=>{const o=mk(w,h);f(cx(o),c);return o};const kn=doc.known&&Object.fromEntries(['persona','ropa','pelo'].map(k=>[k,t(doc.known[k])]));cache={};edit(t(doc.base),{known:kn,back:doc.back&&t(doc.back)});clearSel()}
$('ratios').onclick=e=>{const r=+e.target.dataset.r;if(!r)return;const W=doc.base.width,H=doc.base.height,w=Math.min(W,H*r),h=w/r;geo(w,h,(g,c)=>g.drawImage(c,-(W-w)/2,-(H-h)/2))};
$$('[data-g]').forEach(b=>b.onclick=()=>{const k=b.dataset.g,W=doc.base.width,H=doc.base.height,q=k==='l'||k==='r';geo(q?H:W,q?W:H,(g,c)=>{if(k==='r'){g.translate(H,0);g.rotate(Math.PI/2)}if(k==='l'){g.translate(0,W);g.rotate(-Math.PI/2)}if(k==='h'){g.translate(W,0);g.scale(-1,1)}if(k==='v'){g.translate(0,H);g.scale(1,-1)}g.drawImage(c,0,0)})});
function writeText(g,w,h,t,size,color,where){g.font=`700 ${size}px Sora,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const L=[];let l='';for(const x of t.split(/\s+/)){if(l&&g.measureText(l+' '+x).width>w*.88){L.push(l);l=x}else l=l?l+' '+x:x}L.push(l);const lh=size*1.15,y=where==='Arriba'?size:where==='Centro'?h/2-(L.length-1)*lh/2:h-size-(L.length-1)*lh;const c=hex(color),dk=c[0]*.3+c[1]*.59+c[2]*.11<110;L.forEach((s,i)=>{g.lineWidth=size*.14;g.strokeStyle=dk?'#fffc':'#000a';g.strokeText(s,w/2,y+i*lh,w*.94);g.fillStyle=color;g.fillText(s,w/2,y+i*lh,w*.94)})}
$('txtgo').onclick=()=>{const t=$('txt').value.trim();if(!t)return say('Escribe una frase primero.');const c=copy(doc.base);writeText(cx(c),c.width,c.height,t,c.width*$('txts').value/100,$('txtc').value,$('txtp').value);edit(c)};

/* restaurar */
$('rlev').onclick=()=>run('Corrigiendo',()=>edit(autoLevels(doc.base)));$('rden').onclick=()=>run('Limpiando',()=>edit(denoise(doc.base)));
$('rup').onclick=()=>{if(Math.max(doc.base.width,doc.base.height)>3200)return say('La foto ya está cerca del tamaño máximo.');run('Ampliando',()=>{const b=upscale(doc.base),k=doc.known&&Object.fromEntries(['persona','ropa','pelo'].map(n=>{const o=mk(b.width,b.height);cx(o).drawImage(doc.known[n],0,0,b.width,b.height);return[n,o]}));cache={};edit(b,{known:k});clearSel();return`Ahora mide ${b.width} × ${b.height} px.`})};
$('rall').onclick=()=>run('Restaurando',()=>{const b=autoLevels(denoise(doc.base));grade(b,{...ADJ0,sharp:22});edit(b)});

/* ---------- crear personaje ---------- */
const FIELDS=[['corte','Peinado',HAIR],['pelo','Pelo'],['piel','Piel'],['ojos','Ojos'],['prenda','Prenda',WEAR],['estampado','Estampado',PRINT],['ropa','Ropa'],['color2','Color 2'],['accesorio','Accesorio',ACC],['gesto','Gesto',FACE],['fondo','Escena',SCENES]];
$('chf').className='cols';$('chf').innerHTML=FIELDS.map(([k,l,o])=>`<label>${l}${o?`<select id="ch-${k}" data-c="${k}">${o.map(v=>`<option>${v}</option>`).join('')}</select>`:`<input type="color" id="ch-${k}" data-c="${k}">`}</label>`).join('');
const chSync=()=>$$('[data-c]').forEach(e=>e.value=CH[e.dataset.c]);chSync();
let chN=0;async function drawCh(){const n=++chN,i=await svgImg(svgWrap(scene(CH.fondo)+character(CH)));if(n!==chN||mode!=='crear')return;out.width=ov.width=1000;out.height=ov.height=1250;cx(out).drawImage(i,0,0);zoom=1;fit();$('info').textContent='Personaje inventado, 1000 × 1250 px'}
$('chf').oninput=e=>{CH[e.target.dataset.c]=e.target.value;try{localStorage.setItem('estudio-personaje',JSON.stringify(CH))}catch{}drawCh()};
const pick=a=>a[Math.random()*a.length|0];
$('rnd').onclick=()=>{FIELDS.forEach(([k,,o])=>{if(o)CH[k]=pick(o)});CH.pelo=pick(['#1d1614','#3a221b','#7a4526','#c98f3f','#b8431f','#9a9aa0','#2d6f8f']);CH.piel=pick(['#f2c9a8','#dba37a','#c98a63','#9a6242','#6d4029']);CH.ojos=pick(['#3f6fa0','#4b7a4a','#5b3a22','#7a7f86']);CH.ropa=pick(['#1f6f8b','#d9542f','#2d2f45','#e9b949','#7a2f4b','#f2efe8','#3f7d58']);CH.color2=pick(['#f6e6cf','#17120f','#ffd0b8','#24476b']);chSync();drawCh()};
async function useCh(){const img=await svgImg(svgWrap(scene(CH.fondo)+character(CH))),known={};for(const p of['persona','ropa','pelo']){const c=mk(1000,1250),g=cx(c);g.drawImage(await svgImg(svgWrap(character(CH,p))),0,0);const im=px(c),d=im.data;for(let i=0;i<d.length;i+=4){d[i+3]=d[i]*d[i+3]/255;d[i]=d[i+1]=d[i+2]=255}g.putImageData(im,0,0);known[p]=c}setImage(img,{known})}
$('chuse').onclick=()=>run('Preparando',async()=>{await useCh();setTab('Zonas');return'Listo. Prueba a elegir Ropa y cambiar su color.'});

/* ---------- video ---------- */
const vid=$('vid'),V={src:'foto',url:null,file:null,segs:[],t:0,on:false,rec:null,photo:null};
// Aspecto de los subtítulos. x, y: centro del bloque, de 0 a 1; s: tamaño en % del lado corto
const SUBF={Moderna:'Sora',Titular:'Bebas Neue',Clásica:'Playfair Display',Manuscrita:'Pacifico',Máquina:'Courier Prime',Cómic:'Bangers',Marcador:'Permanent Marker','A mano':'Caveat',Redonda:'Fredoka',Cine:'Cinzel',Futurista:'Orbitron',Píxel:'Press Start 2P'},SUB0={f:'Moderna',c:'#ffffff',b:'Contorno',s:6.2,x:.5,y:1,i:'Ninguna',o:'Ninguna',d:.5};
const ANIM=['Ninguna','Fundido','Deslizar','Lateral','Zoom','Rebote','Escribir'];
// SUB es siempre el estilo del subtítulo elegido (cues[sel]); sin subtítulos, el último usado
let SUB={...SUB0},sel=-1;try{const s=JSON.parse(localStorage.getItem('eledi-subtitulos')||'{}');for(const k in SUB0)if(typeof s[k]===typeof SUB0[k])SUB[k]=s[k];if(!SUBF[SUB.f])SUB.f=SUB0.f}catch{}
const subFont=()=>Promise.all([...new Set([SUB,...cues.map(c=>c.s)].map(s=>SUBF[s.f]))].map(f=>document.fonts.load(`700 40px "${f}"`,'aáñ¿').catch(()=>{})));
// Cuánto se ve el subtítulo (k, de 0 a 1), con qué efecto (e) y hacia qué lado se mueve (s)
function subAnim(c,t){const SUB=c.s,end=Math.min(c.b,len()),d=Math.min(SUB.d,(end-c.a)/2),x=t-c.a,y=end-t;if(!(d>0))return null;if(SUB.i!=='Ninguna'&&x<d)return{k:clampN(x/d,0,1),e:SUB.i,s:-1};if(SUB.o!=='Ninguna'&&y<d)return{k:clampN(y/d,0,1),e:SUB.o,s:1};return null}
function drawSub(g,w,h,c,an){const SUB=c.s,t=c.t,z=Math.min(w,h)*SUB.s/100,lh=z*1.22,mx=w*.88,L=[];g.save();g.font=`700 ${z}px "${SUBF[SUB.f]}",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  for(const p of t.split('\n')){let l='';for(const x of p.split(/\s+/)){if(l&&g.measureText(l+' '+x).width>mx){L.push(l);l=x}else l=l?l+' '+x:x}L.push(l)}
  const W=Math.min(mx,Math.max(...L.map(l=>g.measureText(l).width)))+z*.7,H=L.length*lh+z*.3,m=z*.35,cX=clampN(SUB.x*w,Math.min(w/2,W/2+m),Math.max(w/2,w-W/2-m)),cY=clampN(SUB.y*h,Math.min(h/2,H/2+m),Math.max(h/2,h-H/2-m)),q=hex(SUB.c),dk=q[0]*.3+q[1]*.59+q[2]*.11<110;
  const subBox=c.box={x:cX-W/2,y:cY-H/2,w:W,h:H,cX,cY};
  let left=Infinity;if(an){const{k,e,s}=an,q=1-(1-k)**3;if(e==='Escribir'){left=Math.round(k*L.join('').length);if(!left){g.restore();return}}else g.globalAlpha=e==='Rebote'?Math.min(1,k*3):e==='Lateral'?Math.min(1,k*2):q;
    if(e==='Deslizar')g.translate(0,(1-q)*z*1.8);if(e==='Lateral')g.translate((1-q)*s*w*.5,0);
    if(e==='Zoom'||e==='Rebote'){const v=Math.max(.01,e==='Zoom'?.4+.6*q:1+2.7*(k-1)**3+1.7*(k-1)**2);g.translate(cX,cY);g.scale(v,v);g.translate(-cX,-cY)}}
  if(SUB.b==='Caja'){g.fillStyle=dk?'#ffffffd9':'#000000b8';g.beginPath();g.roundRect(subBox.x,subBox.y,W,H,z*.25);g.fill()}
  if(SUB.b==='Sombra'){g.shadowColor=dk?'#fff':'#000';g.shadowBlur=z*.28;g.shadowOffsetY=z*.06}
  L.forEach((l,i)=>{const y=cY+(i-(L.length-1)/2)*lh;let X=cX;if(left<Infinity){X=cX-Math.min(mx,g.measureText(l).width)/2;g.textAlign='left';const n=Math.max(0,left);left-=l.length;l=l.slice(0,n)}if(!l)return;if(SUB.b==='Contorno'){g.lineWidth=z*.14;g.strokeStyle=dk?'#fffc':'#000a';g.strokeText(l,X,y,mx)}g.fillStyle=SUB.c;g.fillText(l,X,y,mx)});g.restore()}
const pj={foto:null,video:null};
let cues=[],actx,adest,parts=[];
// Música: un <audio> que sigue al video. from: segundo de la canción en que empieza; vv: volumen del video
const M0={file:null,name:'',vol:70,vv:100,from:0,fade:true},M={...M0},mus=new Audio();let mOn=false,mAt=0,mNo=false;mus.preload='auto';
const rate=()=>V.src==='video'?+$('vsp').value||1:1;
function musVol(){vid.volume=M.vv/100;const r=rate(),p=done(V.t)/r,q=kept()/r-p,f=Math.min(1.5,kept()/r/3)||1;mus.volume=M.vol/100*(M.fade&&V.on?clampN(Math.min(p,q)/f,0,1):1)}
function musOff(){mOn=false;mus.pause()}
function musSync(force){musVol();if(!M.file||!V.on||mNo)return;if(V.jump)return musOff();const d=mus.duration;if(!(d>0))return;
  const from=Math.min(M.from,d-.2),L=d-from,w=from+done(V.t)/rate()%L,x=Math.abs(mus.currentTime-w),n=performance.now();
  if(force||mus.ended||Math.min(x,Math.abs(L-x))>.35&&n-mAt>1200){mAt=n;mus.currentTime=w}
  if(mus.paused||!mOn){mOn=true;mus.play().catch(()=>{if(mOn)mNo=true})}}
mus.onpause=()=>{if(!mOn||!mus.paused||mus.ended||!V.on)return;if(!V.rec)stop()};
function loadMus(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),z=setTimeout(()=>mus.onerror(),8000),end=()=>{clearTimeout(z);mus.onloadedmetadata=mus.onerror=null};mus.onloadedmetadata=()=>{end();if(M.url)URL.revokeObjectURL(M.url);M.url=u;M.file=f;ok()};mus.onerror=()=>{end();URL.revokeObjectURL(u);no(new Error('Este archivo de audio no es compatible.'))};mus.src=u;mus.load()})}
function dropMus(){musOff();if(M.url)URL.revokeObjectURL(M.url);mus.removeAttribute('src');mus.load();Object.assign(M,M0,{url:null,vv:M.vv});musVol()}
$('vfil').innerHTML=Object.keys(PRE).map(k=>`<option>${k}</option>`).join('');
const len=()=>V.src==='video'?(isFinite(vid.duration)?vid.duration:0):clampN(+$('vdur').value||6,1,60),segs=()=>V.src==='video'?V.segs:[[0,len()]];
const kept=()=>segs().reduce((s,a)=>s+a[1]-a[0],0),done=t=>segs().reduce((s,a)=>s+clampN(t-a[0],0,a[1]-a[0]),0);
function frame(t){const[w,h]=$('vfmt').value.split('x').map(Number);if(out.width!==w||out.height!==h||ov.width!==w){out.width=ov.width=w;out.height=ov.height=h;fit()}
  const g=cx(out);g.fillStyle='#000';g.fillRect(0,0,w,h);
  if(V.src==='video'){if(vid.readyState>1){const vw=vid.videoWidth,vh=vid.videoHeight,s=Math.min(w/vw,h/vh);g.drawImage(vid,(w-vw*s)/2,(h-vh*s)/2,vw*s,vh*s)}}
  else{const k=t/len(),e=k*k*(3-2*k),m=$('vmove').value;let z=1.18,x=0,y=0;if(m==='acercar')z=1+.28*e;if(m==='alejar')z=1.28-.28*e;if(m==='izquierda')x=1-2*e;if(m==='derecha')x=2*e-1;if(m==='flotar'){z=1.1+.03*Math.sin(t*1.3);x=.5*Math.sin(t*.9);y=.5*Math.cos(t*.7)}cover(g,V.photo,w,h,z,x,y)}
  grade(out,{...ADJ0,...PRE[$('vfil').value]},true);
  const f=$('vfx').value;if(f!=='ninguno'){if(!parts.length)parts=Array.from({length:130},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
    for(const[a,b,c,q]of parts){const sp={nieve:.13,lluvia:1.3,polvo:-.03,confeti:.24}[f]*(.6+c),y=(((b+t*sp)%1)+1)%1*(h+40)-20,x=((a+Math.sin(t*(.6+c)+q*9)*(f==='lluvia'?0:.03))%1+1)%1*w,r=(f==='polvo'?1.5:3)+c*4;
      if(f==='lluvia'){g.strokeStyle='#dcecff88';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x-4,y+24+c*20);g.stroke()}
      else if(f==='confeti'){g.save();g.translate(x,y);g.rotate(t*4*c+q*6);g.fillStyle=[CORAL,'#ffd35c','#2a9db5','#fff'][q*4|0];g.fillRect(-r,-r/2,r*2.4,r*1.3);g.restore()}
      else{g.fillStyle=f==='polvo'?`rgba(255,235,190,${.25+q*.5})`:`rgba(255,255,255,${.5+q*.5})`;g.beginPath();g.arc(x,y,r,0,7);g.fill()}}}
  for(const c of cues){c.box=null;if(c===V.pv?.c)drawSub(g,w,h,c,subAnim(c,V.pv.t));else if(t>=c.a&&t<c.b&&c.t.trim())drawSub(g,w,h,c,V.on||V.rec?subAnim(c,t):null)}UI.sub?.();
  $('seek').value=t;$('tm').textContent=t.toFixed(1).replace('.',',')+' s';
  if(V.rec)$('prog').value=done(t)/kept()}
function timeline(){const l=len()||1;$('seek').max=l;$('segs').innerHTML=segs().map(s=>`<i style="left:${s[0]/l*100}%;width:${(s[1]-s[0])/l*100}%"></i>`).join('');$('info').textContent=`${V.src==='video'?'Video':'Foto animada'}: ${kept().toFixed(1).replace('.',',')} s`}
const show=()=>mode==='video'&&frame(V.t);
function seekTo(t){V.t=t;if(V.src==='video')vid.currentTime=t;else show()}
vid.onseeked=()=>{if(!V.on)V.t=vid.currentTime;V.jump=false;if(V.rec?.state==='paused')V.rec.resume();show()};vid.onloadeddata=show;
// Si el video no avanza: primero se reanuda y, si sigue igual, se recarga
function stuck(n){if(vid.currentTime!==V.lp){V.lp=vid.currentTime;V.lw=n;V.k=0;return false}if(n-V.lw<1500)return false;V.lw=n;if(!V.k++){if(adest)actx.resume();V.jump=false;vid.play().catch(()=>{});return false}
  const again=!V.rec&&!V.bad;stop();V.bad=true;if(again)play().catch(e=>say('No se pudo reproducir. '+e.message));else say('El video se detuvo. Pulsa Reproducir para seguir.');return true}
let lt=0;function loop(n){if(!V.on)return;if(V.src==='video'&&stuck(n))return;
  if(V.src==='foto'){V.t+=Math.min(.1,(n-lt)/1000);lt=n;if(V.t>=len()){V.t=len();show();return stop()}}
  else if(!V.jump){V.t=vid.currentTime;const s=segs(),i=s.findIndex(a=>V.t<a[1]-.03);if(i<0||vid.ended)return stop();if(V.t<s[i][0]-.06){V.jump=true;musOff();if(V.rec?.state==='recording')V.rec.pause();vid.currentTime=s[i][0]+.01}}
  if(!V.jump)show();musSync();requestAnimationFrame(loop)}
// El audio solo pasa por AudioContext al exportar: si el sistema lo suspende, detiene también el video
const actxOn=()=>actx||=new(window.AudioContext||window.webkitAudioContext)();
function audio(){actxOn();adest||=actx.createMediaStreamDestination();for(const e of[V.src==='video'&&vid,M.file&&mus])if(e&&!e.tap){e.tap=actx.createMediaElementSource(e);e.tap.connect(actx.destination);e.tap.connect(adest)}return Promise.race([actx.resume(),new Promise(r=>setTimeout(r,1500))])}
// Vuelve a cargar el video en el mismo punto si el sistema liberó el decodificador
async function revive(){const t=V.t;await new Promise((ok,no)=>{const end=f=>x=>{clearTimeout(z);vid.onloadeddata=show;vid.onerror=null;f(x)},bad=end(()=>no(new Error('El video dejó de responder. Ábrelo otra vez.'))),z=setTimeout(bad,6000);vid.onloadeddata=end(ok);vid.onerror=bad;vid.src=V.url;vid.load()});V.bad=false;vid.currentTime=V.t=t}
const begin=()=>{vid.playbackRate=+$('vsp').value;return Promise.race([vid.play(),new Promise((_,no)=>setTimeout(()=>no(new Error('El video no respondió.')),4000))])};
// Pausa que no pidió la app: llamada, dictado, otra app con sonido
vid.onpause=()=>{if(!V.on||!vid.paused||vid.ended||V.src!=='video')return;if(V.rec)vid.play().catch(stop);else stop()};
async function play(){if(V.wait)return;V.wait=true;mNo=false;try{if(adest)actx.resume();if(V.src==='video'){if(!V.segs.length)return say('No queda ningún tramo. Pulsa Deshacer cortes.');if(done(V.t)>=kept()-Math.min(.25,kept()/4)){V.t=V.segs[0][0];vid.currentTime=V.t}try{if(V.bad||vid.error||!vid.readyState)throw 0;await begin()}catch{await revive();await begin()}}else if(V.t>=len()-.02)V.t=0;V.on=true;lt=V.lw=performance.now();V.lp=-1;V.k=0;$('play').textContent='Pausar';musSync(true);requestAnimationFrame(loop)}finally{V.wait=false}}
function stop(){V.on=false;V.jump=false;vid.pause();musOff();$('play').textContent='Reproducir';if(V.rec){const r=V.rec;V.rec=null;r.stop()}}
$('play').onclick=()=>V.on?stop():play().catch(e=>say('No se pudo reproducir. '+e.message));
$('seek').oninput=e=>{if(V.rec)return;if(V.on)stop();seekTo(+e.target.value)};
['vfmt','vfx','vfil','vmove'].forEach(i=>$(i).onchange=show);$('vdur').onchange=()=>{V.t=Math.min(V.t,len());timeline();show()};
// Un video nuevo empieza sin lo del anterior
function blank(){if(!NAT)return;cues=[];sel=-1;drawCues();dropMus();M.vv=100;musVol();for(const[i,v]of[['vfil','Original'],['vfx','ninguno'],['vmove','acercar'],['vdur',6],['vsp','1']])$(i).value=v;UI.mus?.();UI.sel?.()}
function vsrc(s,ph){const neu=s==='foto'&&!(V.src==='foto'&&V.photo&&V.from===pj.foto&&!ph);if(neu){flush('video');pj.video=null;blank();V.from=ph?null:pj.foto}stop();V.src=s;V.t=0;$('imgopt').hidden=s==='video';$('vidopt').hidden=s!=='video';if(s==='foto'){V.photo=ph||compose();const q=V.photo.width/V.photo.height;$('vfmt').value=q>1.2?'1280x720':q<.83?'720x1280':'960x960'}result=null;$('res').hidden=true;timeline();show();UI.video?.();if(s==='video'||neu)fresh('video')}
$('vphoto').onclick=()=>doc?vsrc('foto'):pickFile('image/*');$('vopen').onclick=()=>pickFile('video/*');$('vphoto').hidden=false;
async function openVideo(f){home(false);setMode('video');stop();flush('video');pj.video=null;blank();if(V.url)URL.revokeObjectURL(V.url);V.url=URL.createObjectURL(f);V.file=f;await new Promise((ok,no)=>{vid.onloadedmetadata=ok;vid.onerror=()=>no(new Error('Este formato de video no es compatible.'));vid.src=V.url;vid.load()});
  if(!isFinite(vid.duration)){await new Promise(r=>{vid.ondurationchange=()=>isFinite(vid.duration)&&r();vid.currentTime=1e7;setTimeout(r,4000)});vid.currentTime=0}
  V.bad=false;  V.src='video';V.segs=[[0,len()]];$('va').value=0;$('vb').value=len().toFixed(1);$('vfmt').value=Math.abs(vid.videoWidth/vid.videoHeight-1)<.15?'960x960':vid.videoWidth>vid.videoHeight?'1280x720':'720x1280';vsrc('video');vid.currentTime=.01}
const rng=()=>{const a=clampN(+$('va').value||0,0,len()),b=clampN(+$('vb').value||0,0,len());if(b-a<.1){say('El final debe ser mayor que el inicio.');return null}return[a,b]};
const minus=(S,[a,b])=>S.flatMap(([x,y])=>[[x,Math.min(y,a)],[Math.max(x,b),y]]).filter(s=>s[1]-s[0]>.08);
$('keep').onclick=()=>{const r=rng();if(r){V.segs=V.segs.map(s=>[Math.max(s[0],r[0]),Math.min(s[1],r[1])]).filter(s=>s[1]-s[0]>.08);timeline()}};
$('drop').onclick=()=>{const r=rng();if(r){V.segs=minus(V.segs,r);timeline()}};$('seg0').onclick=()=>{V.segs=[[0,len()]];timeline()};
$('sil').onclick=()=>run('Buscando silencios',async()=>{let b;try{b=await actxOn().decodeAudioData(await V.file.arrayBuffer())}catch{throw new Error('Este video no tiene audio legible.')}
  const d=b.getChannelData(0),n=b.sampleRate*.05|0,e=[];for(let i=0;i+n<=d.length;i+=n){let s=0;for(let j=i;j<i+n;j+=4)s+=d[j]*d[j];e.push(Math.sqrt(s/(n/4)))}
  const pk=[...e].sort((a,b)=>a-b)[e.length*.95|0]||0;if(pk<.002)throw new Error('El audio está en silencio de principio a fin.');let st=-1,c=0;for(let i=0;i<=e.length;i++){if(i<e.length&&e[i]<pk*.08){if(st<0)st=i}else{if(st>=0&&i-st>12){V.segs=minus(V.segs,[st*.05+.12,i*.05-.12]);c++}st=-1}}timeline();return c?`${c===1?'Un silencio cortado':c+' silencios cortados'}.`:'No hay silencios de más de medio segundo.'});
function drawCues(){const w=$('cues');cues.forEach(c=>c.s||={...SUB});if(sel>=cues.length)sel=cues.length-1;if(cues[sel])SUB=cues[sel].s;w.textContent='';cues.forEach((c,i)=>{const d=document.createElement('div');d.className='cue'+(i===sel?' act':'');const f=(t,k,l,cl)=>{const e=document.createElement('input');e.type=t;e.value=c[k];e.id=`cue-${i}-${k}`;e.setAttribute('aria-label',l);if(cl)e.className=cl;else{e.step=.1;e.min=0}e.onfocus=()=>{sel=i;SUB=c.s;[...w.children].forEach(q=>q.classList.toggle('act',q===d));if(!NAT)return;UI.sel?.();if(!V.on&&(V.t<c.a||V.t>=c.b))seekTo(c.a+.01)};e.oninput=()=>{c[k]=t==='number'?+e.value:e.value;show()};d.append(e)};f('text','t','Texto del subtítulo','t');f('number','a','Empieza, en segundos');f('number','b','Termina, en segundos');const x=document.createElement('button');x.textContent='×';x.setAttribute('aria-label','Eliminar subtítulo');x.onclick=()=>{cues.splice(i,1);if(sel>i)sel--;drawCues();UI.sel?.();show()};d.append(x);w.append(d)})}drawCues();
$('cueadd').onclick=()=>{const a=Math.round(V.t*10)/10;const b=Math.round((a+2.5)*10)/10,s={...SUB},same=cues.filter(c=>c.a<b&&c.b>a),free=y=>!same.some(c=>Math.abs(c.s.y-y)<.2);
  // Si coincide con otro en el tiempo, empieza en un lugar libre
  if(!free(s.y))s.y=[1,0,.5].find(free)??s.y;cues.push({a,b,t:'Nuevo subtítulo',s});sel=cues.length-1;drawCues();show();$(`cue-${cues.length-1}-t`).select()};
let result=null;
$('exp').onclick=async()=>{if(V.rec){V.cut=true;return stop()}V.cut=false;if(!window.MediaRecorder||!out.captureStream)return say('Este navegador no puede exportar video.');if(V.src==='video'&&!V.segs.length)return say('No queda ningún tramo.');stop();await subFont();
  try{const st=out.captureStream(30);if(V.src==='video'||M.file){await audio();adest.stream.getAudioTracks().forEach(t=>st.addTrack(t))}if(V.src==='video'){V.t=V.segs[0][0];await new Promise(r=>{vid.addEventListener('seeked',r,{once:true});vid.currentTime=V.t+.001;setTimeout(r,1500)})}else V.t=0;
  const mt=(V.src==='video'||M.file?['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm']:['video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp9','video/webm']).find(t=>MediaRecorder.isTypeSupported(t)),r=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:7e6}),bits=[];
  r.ondataavailable=e=>e.data.size&&bits.push(e.data);r.onstop=async()=>{NAT?.pantalla(false);const got=done(V.t),all=kept();$('exp').textContent='Exportar video';$('prog').hidden=true;result={blob:await completarVideo(new Blob(bits,{type:mt.split(';')[0]}),got/rate()),ext:mt.includes('mp4')?'mp4':'webm'};if($('rv').src)URL.revokeObjectURL($('rv').src);$('rv').src=URL.createObjectURL(result.blob);$('res').hidden=false;$('res').scrollIntoView({block:'nearest'});const f=x=>x.toFixed(0)+' s';say(!V.cut&&all-got>1?`La exportación se cortó: ${f(got)} de ${f(all)}. Inténtalo otra vez.`:'Video listo. Revísalo y guárdalo.')};
  r.start(500);V.rec=r;NAT?.pantalla(true);$('res').hidden=true;$('prog').hidden=false;$('exp').textContent='Terminar ahora';await play()}catch(e){V.rec=null;$('prog').hidden=true;$('exp').textContent='Exportar video';say('No se pudo exportar. '+(e.message||''))}};

/* ---------- herramientas con gestos y lista de ediciones ---------- */
if(!window.ElediAndroid)delete TOOLS.magico;
$('tgrid').innerHTML=Object.entries(TOOLS).map(([k,t])=>`<button data-tool="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t.ic}"/></svg>${t.n}</button>`).join('')+'<button data-go="Formato"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2v15h15M2 7h15v15"/></svg>Recortar, girar y texto</button>';
$('tgrid').onclick=e=>{const b=e.target.closest('button');if(!b||busy)return;b.dataset.go?setTab('Formato'):openTool(b.dataset.tool)};
let mine={};try{mine=JSON.parse(localStorage.getItem('estudio-estilos')||'{}')}catch{}
const looksAll=()=>({...LOOKS,...mine}),same=p=>JSON.parse(JSON.stringify(p));
function drawLooks(){const w=$('looks');w.textContent='';for(const n of Object.keys(looksAll())){const b=document.createElement('button'),c=mk(120,120);c.setAttribute('aria-hidden','true');b.append(c,n);b.onclick=()=>run('Aplicando',()=>pushSteps(looksAll()[n].map(s=>({k:s.k,p:same(s.p)}))));w.append(b)}}drawLooks();
function pushSteps(ss){const S=doc.stack||{root:doc.base,steps:[]};edit(replay(doc.base,ss),{stack:{root:S.root,steps:[...S.steps,...ss]}})}
function stackUi(){const w=$('stack'),S=doc?.stack?.steps||[];w.textContent='';$('stackbox').hidden=!S.length;S.forEach((s,i)=>{const d=document.createElement('div'),b=(t,f)=>{const x=document.createElement('button');x.textContent=t;x.onclick=f;d.append(x)};d.className='step';const n=document.createElement('span');n.textContent=TOOLS[s.k].n+(s.z?` (${s.z.toLowerCase()})`:'');d.append(n);if(!['curvas'].includes(s.k)||s.p.pts)b('Editar',()=>openTool(s.k,i));b('Eliminar',()=>run('Recalculando',()=>{const ss=S.filter((_,j)=>j!==i);edit(replay(doc.stack.root,ss),{stack:ss.length?{root:doc.stack.root,steps:ss}:null})}));w.append(d)})}
$('lksave').onclick=()=>{const ss=(doc.stack?.steps||[]).filter(s=>!s.p.m&&!s.p.img&&!s.p.pts?.length).map(s=>({k:s.k,p:same(s.p)})),n=$('lkn').value.trim().slice(0,24);if(!n)return say('Ponle un nombre al estilo.');if(!ss.length)return say('Estas ediciones dependen de la foto y no se pueden guardar como estilo.');mine[n]=ss;try{localStorage.setItem('estudio-estilos',JSON.stringify(mine))}catch{}$('lkn').value='';drawLooks();thumbs();say('Estilo guardado.')};
const small=c=>{const k=Math.min(1,850/Math.max(c.width,c.height)),o=mk(c.width*k,c.height*k);cx(o).drawImage(c,0,0,o.width,o.height);return o};
function openTool(k,idx=-1){const go=async()=>{const t=TOOLS[k],S=doc.stack,old=idx>=0?S.steps[idx]:null,src=old?replay(S.root,S.steps.slice(0,idx)):doc.base,p=old?{...same({...old.p,m:0,img:0}),m:old.p.m,img:old.p.img}:defs(k);
    if(t.face&&!p.m){const z=await auto('cara');p.m=z}
    clearSel();T={k,t,p,idx,src,sm:small(src),m:old?.m,z:old?.z||'',cur:0,rest:old?S.steps.slice(idx+1):[]};if(t.brush&&!t.heal&&!p.m)p.m=mk(src.width,src.height);if(!t.heal&&t.brush)p.m=copy(p.m);
    $('tlist').hidden=true;$('tpanel').hidden=false;$('tname').textContent=t.n;drawCls();ui();toolUi();render()};run('Abriendo '+TOOLS[k].n.toLowerCase(),go)}
function closeTool(){if(T?.k==='magico')window.ElediAndroid?.soltar();T=null;$('tlist').hidden=false;$('tpanel').hidden=true;$('hud').textContent='';drawCls();ui();render()}
const vals=()=>T.k==='selectivo'?T.p.pts[T.p.sel]:T.p;
function toolUi(){const t=T.t,p=T.p,w=$('tctl');w.innerHTML='';
  const H={curvas:'Toca para añadir un punto y arrástralo. Doble toque lo quita.',selectivo:'Toca la foto para poner un punto. Afecta a los colores parecidos que lo rodean.',pincel:'Pinta sobre la foto. Una fuerza negativa hace el efecto contrario.',magico:'Pinta lo que quieras quitar, con un poco de margen, y pulsa Borrar. Funciona dentro del teléfono y puede tardar unos segundos.',correctora:'Pinta sobre una mancha o un objeto pequeño y se rellena al soltar.',lente:'Arrastra el círculo para elegir la zona nítida.',vineta:'Arrastra el círculo para mover el centro.',doble:'Elige una segunda imagen para mezclarla.'}[T.k]||'';
  $('thelp').textContent=(H+(t.ps.length&&!t.brush&&!NAT?' Sobre la foto, desliza arriba o abajo para elegir el ajuste y a los lados para cambiarlo.':'')).trim();
  if(t.st){const r=document.createElement('div');r.className='row';t.st.forEach(s=>{const b=document.createElement('button');b.textContent=s;b.className=p.st===s?'on':'';b.onclick=()=>{p.st=s;toolUi();soon()};r.append(b)});w.append(r)}
  if(t.img){const b=document.createElement('button');b.className='w';b.textContent=p.img?'Cambiar imagen':'Elegir imagen';b.onclick=()=>$('dblfile').click();w.append(b)}
  if(t.brush){const l=document.createElement('label');l.textContent='Tamaño del pincel';const i=$('bsize').cloneNode();i.id='tb';i.value=$('bsize').value;i.oninput=()=>$('bsize').value=i.value;l.append(i);w.append(l)}
  const v=vals();if(v)t.ps.forEach((q,i)=>{const l=document.createElement('label');l.className='sl';l.htmlFor='t-'+q.k;l.append(q.l);const s=document.createElement('input'),o=document.createElement('output');s.type='range';s.id='t-'+q.k;s.min=q.a;s.max=q.b;s.value=v[q.k];o.textContent=v[q.k];s.oninput=()=>{v[q.k]=+s.value;o.textContent=s.value;T.cur=i;if(!t.slow)soon()};if(t.slow)s.onchange=()=>run('Rellenando los bordes',()=>preview());l.append(s,o);w.append(l)});
  UI.params?.(w);
  if(T.k==='selectivo'&&v){const b=document.createElement('button');b.className='w';b.textContent='Quitar este punto';b.onclick=()=>{p.pts.splice(p.sel,1);p.sel=p.pts.length-1;toolUi();render()};w.append(b)}
  if(T.k==='blancos'){const b=document.createElement('button');b.className='w';b.textContent='Automático';b.onclick=()=>{const d=px(T.sm).data;let R=0,G=0,B=0,n=0;for(let i=0;i<d.length;i+=16)if(d[i+3]>200){R+=d[i];G+=d[i+1];B+=d[i+2];n++}p.te=clampN(Math.round((B-R)/n/.9),-60,60);p.ti=clampN(Math.round((G-(R+B)/2)/n/.45),-50,50);toolUi();soon()};w.append(b)}
  if(T.k==='magico'){const f=(t,c,fn,off)=>{const b=document.createElement('button');b.textContent=t;b.className=c;b.disabled=!!off;b.onclick=fn;return b},r=document.createElement('div');r.className='row';
    r.append(f('Quitar trazo','',()=>{clearSel()}),f('Deshacer borrado','',()=>{T.src=T.prev.pop();T.sm=small(T.src);T.healed=T.prev.length>0;clearSel();toolUi();render()},!T.prev?.length));
    w.append(f('Borrar','ink w',()=>hasSel()?run('Borrando con IA',async()=>{const{img,ia}=await erase(T.src,mask);(T.prev||=[]).push(T.src);if(T.prev.length>8)T.prev.shift();T.src=img;T.sm=small(img);T.healed=true;clearSel();toolUi();render();return ia?'Listo. Puedes seguir borrando o pulsar Aplicar.':'La IA no pudo cargarse; usé el relleno básico.'}):say('Pinta primero lo que quieras quitar.')),r)}
  if(T.k==='curvas')curveUi(w);
  $('tzone').hidden=!!(t.geo||t.brush||t.face);$('tz').value=T.z}
function curveUi(w){T.ch||='rgb';const names={rgb:'Todo',r:'Rojo',g:'Verde',b:'Azul'},r=document.createElement('div');r.className='row';for(const k in names){const b=document.createElement('button');b.textContent=names[k];b.className=T.ch===k?'on':'';b.onclick=()=>{T.ch=k;toolUi()};r.append(b)}
  const c=mk(300,300);c.id='curve';c.setAttribute('aria-label','Curva de tonos');const P=T.p.pts,g=c.getContext('2d');let hold=null;
  const dr=()=>{const pts=P[T.ch],s=getComputedStyle(document.body).color;g.clearRect(0,0,300,300);g.strokeStyle=s;g.globalAlpha=.18;for(let i=0;i<5;i++){g.beginPath();g.moveTo(i*75,0);g.lineTo(i*75,300);g.moveTo(0,i*75);g.lineTo(300,i*75);g.stroke()}g.globalAlpha=1;const l=curveLut(pts);g.lineWidth=3;g.beginPath();for(let i=0;i<256;i++)g.lineTo(i/255*300,300-l[i]/255*300);g.stroke();g.fillStyle=CORAL;pts.forEach(q=>{g.beginPath();g.arc(q[0]*300,300-q[1]*300,9,0,7);g.fill()});g.lineWidth=1};
  const at=e=>{const b=c.getBoundingClientRect();return[clampN((e.clientX-b.left)/b.width,0,1),clampN(1-(e.clientY-b.top)/b.height,0,1)]},near=q=>P[T.ch].findIndex(z=>Math.hypot(z[0]-q[0],z[1]-q[1])<.09);
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);const q=at(e),i=near(q);if(i<0)P[T.ch].push(q);hold=i<0?q:P[T.ch][i];dr();soon()};c.onpointermove=e=>{if(!hold)return;const q=at(e),A=[...P[T.ch]].sort((a,b)=>a[0]-b[0]),i=A.indexOf(hold);hold[0]=clampN(q[0],i?A[i-1][0]+.02:0,i<A.length-1?A[i+1][0]-.02:1);hold[1]=q[1];dr();soon()};c.onpointerup=()=>hold=null;c.ondblclick=e=>{const i=near(at(e));if(i>=0&&P[T.ch].length>2){P[T.ch].splice(i,1);dr();soon()}};
  w.append(r,c);const b=document.createElement('button');b.className='w';b.textContent='Restablecer esta curva';b.onclick=()=>{P[T.ch]=[[0,0],[1,1]];toolUi();soon()};w.append(b);dr()}
function preview(){const st={k:T.k,p:T.p,m:T.m};let c=T.t.heal?T.src:replay(T.sm,[st,...T.rest]);const full=T.t.geo&&T.k==='expandir'?[c.width*T.src.width/T.sm.width,c.height*T.src.width/T.sm.width]:[T.src.width,T.src.height],o=mk(...full),g=cx(o);paintBg(g,o.width,o.height);g.drawImage(c,0,0,o.width,o.height);grade(o,doc.adj);out.width=ov.width=o.width;out.height=ov.height=o.height;cx(out).drawImage(o,0,0);fit();overlay();$('info').textContent=`${o.width} × ${o.height} px`;histo(c)}
function histo(c){const s=mk(160,Math.max(1,160*c.height/c.width));cx(s).drawImage(c,0,0,s.width,s.height);const d=px(s).data,h=[0,1,2].map(()=>new Uint32Array(64));for(let i=0;i<d.length;i+=4)if(d[i+3])for(let k=0;k<3;k++)h[k][d[i+k]>>2]++;const m=Math.max(1,...h.flatMap(a=>[...a].sort((x,y)=>y-x).slice(3,4))),v=$('hist'),g=v.getContext('2d');g.clearRect(0,0,192,60);g.globalAlpha=.6;h.forEach((a,k)=>{g.fillStyle=['#e5383b','#3a9b57','#2f7fd1'][k];g.beginPath();g.moveTo(0,60);a.forEach((n,i)=>g.lineTo(i*192/63,60-Math.min(1,n/m)*56));g.lineTo(192,60);g.fill()})}
function toolOv(g,w,h){const u=w/Math.max(1,$('wrap').clientWidth),ring=(x,y,r,on)=>{g.lineWidth=4*u;g.strokeStyle='#000a';g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.lineWidth=2*u;g.strokeStyle=on?CORAL:'#fff';g.stroke()};
  if(T.t.pt)ring(T.p.x*w,T.p.y*h,16*u,true);
  if(T.k==='selectivo')T.p.pts.forEach((q,i)=>{ring(q.x*w,q.y*h,11*u,i===T.p.sel);if(i===T.p.sel&&T.dr?.pt){g.setLineDash([6*u,6*u]);ring(q.x*w,q.y*h,q.r/100*Math.max(w,h)*.7,true);g.setLineDash([])}});
  if(T.t.brush){if(T.t.heal&&(T.dr||T.k==='magico')){g.globalAlpha=.5;g.drawImage(mask,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-in';g.fillStyle=CORAL;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'}if(cur)ring(cur[0],cur[1],br())}}
function hud(){const q=T?.t.ps[T.cur],v=T&&vals();$('hud').textContent=q&&v?`${q.l}  ${v[q.k]>0&&q.a<0?'+':''}${v[q.k]}`:''}
const line=(m,a,b)=>{const g=cx(m);g.strokeStyle='#fff';g.lineCap='round';g.lineWidth=br()*2;g.beginPath();g.moveTo(...a);g.lineTo(b[0]+.01,b[1]);g.stroke()};
/* Borrador mágico: la red neuronal corre en Android (Borrador.kt) sobre un recorte de 512×512 */
const waits={};let wn=0;
const neural=b64=>new Promise(ok=>{const id=++wn;waits[id]=ok;window.ElediAndroid.borrar(id,b64)});
async function erase(src,sel){
  const W=src.width,H=src.height,md=px(sel).data;let x0=W,y0=H,x1=-1,y1=-1;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(md[(y*W+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  await noStrip(sel);
  // Margen alrededor del trazo para cubrir bordes y sombras
  const D=Math.max(2,Math.max(W,H)*.005),fat=mk(W,H),fg=cx(fat);fg.drawImage(sel,0,0);for(let i=0;i<16;i++)fg.drawImage(sel,Math.cos(i*Math.PI/8)*D,Math.sin(i*Math.PI/8)*D);
  const s=Math.max(512,Math.max(x1-x0,y1-y0)*1.9+2*D),w=Math.round(Math.min(W,s)),h=Math.round(Math.min(H,s)),X=Math.round(clampN((x0+x1-w)/2,0,W-w)),Y=Math.round(clampN((y0+y1-h)/2,0,H-h)),N=512;
  const c=mk(N,N),g=cx(c);g.imageSmoothingQuality='high';g.fillStyle='#808080';g.fillRect(0,0,N,N);g.drawImage(src,X,Y,w,h,0,0,N,N);const k=mk(N,N);cx(k).drawImage(fat,X,Y,w,h,0,0,N,N);
  const d=px(c).data,m=px(k).data,raw=new Uint8Array(N*N*4);for(let i=0;i<raw.length;i+=4){raw[i]=d[i];raw[i+1]=d[i+1];raw[i+2]=d[i+2];raw[i+3]=m[i+3]>20?255:0}
  let b='';for(let i=0;i<raw.length;i+=32768)b+=String.fromCharCode.apply(null,raw.subarray(i,i+32768));
  const res=await neural(btoa(b));if(!res){const r=inpaint(src,sel);if(!r)throw new Error('La zona es demasiado grande.');return{img:r,ia:false}}
  const q=atob(res),im=cx(c).createImageData(N,N);for(let i=0;i<N*N;i++){im.data[i*4]=q.charCodeAt(i*3);im.data[i*4+1]=q.charCodeAt(i*3+1);im.data[i*4+2]=q.charCodeAt(i*3+2);im.data[i*4+3]=255}cx(c).putImageData(im,0,0);
  // Borde suave y transparencia original
  const p=mk(w,h),pg=cx(p),z=mk(Math.max(1,w/6),Math.max(1,h/6));cx(z).drawImage(fat,X,Y,w,h,0,0,z.width,z.height);pg.imageSmoothingQuality='high';pg.drawImage(c,0,0,w,h);const e=mk(w,h);cx(e).drawImage(z,0,0,w,h);cx(e).drawImage(sel,X,Y,w,h,0,0,w,h);pg.globalCompositeOperation='destination-in';pg.drawImage(e,0,0);
  const o=copy(src),og=cx(o);og.globalCompositeOperation='source-atop';og.drawImage(p,X,Y);return{img:o,ia:true}}
// No quita ropa a las personas: una persona entera sí se puede borrar
async function noStrip(sel){let k=doc.known||cache.k;if(!k){try{k=await segment(doc.base,t=>say(t,true));cache={k}}catch{return}say('Borrando con IA',true);await tick()}if(k.found===false||k.ropa.width!==sel.width||k.ropa.height!==sel.height)return;
  const S=c=>{const o=mk(200,200*c.height/c.width);cx(o).drawImage(c,0,0,o.width,o.height);return px(o).data},m=S(sel),r=S(k.ropa),p=S(k.persona);let a=0,cl=0,on=0,body=0;for(let i=3;i<m.length;i+=4){const M=m[i]>60,R=r[i]>128;cl+=R;if(M){a++;on+=R;body+=p[i]>128&&!R}}
  if(a&&on/a>.6&&on/Math.max(1,cl)>.12&&body/a<.06)throw new Error('El borrador no quita ropa. Para cambiarla, usa Zonas: color o estampado.')}
function tDown(e){if(busy||e.button)return;ov.setPointerCapture(e.pointerId);const q=pos(e),w=ov.width,h=ov.height,u=w/$('wrap').clientWidth;T.dr={q,x:e.clientX,y:e.clientY};
  if(T.t.brush){line(T.t.heal?mask:T.p.m,q,q);T.t.heal?overlay():soon();return}
  if(T.t.pt&&Math.hypot(q[0]-T.p.x*w,q[1]-T.p.y*h)<30*u)T.dr.pt=T.p;
  if(T.k==='selectivo'){const i=T.p.pts.findIndex(z=>Math.hypot(q[0]-z.x*w,q[1]-z.y*h)<24*u);if(i>=0){T.p.sel=i;T.dr.pt=T.p.pts[i];toolUi();overlay()}}}
function tMove(e){cur=pos(e);const d=T.dr;if(!d){if(T.t.brush)overlay();return}
  if(T.t.brush){line(T.t.heal?mask:T.p.m,d.q,cur);d.q=cur;T.t.heal?overlay():soon();return}
  if(d.pt){d.moved=1;d.pt.x=clampN(cur[0]/ov.width,0,1);d.pt.y=clampN(cur[1]/ov.height,0,1);soon();return}
  const X=e.clientX-d.x,Y=e.clientY-d.y,ps=T.t.ps,v=vals();if(!d.ax&&Math.hypot(X,Y)>9){d.ax=Math.abs(X)>Math.abs(Y)?'x':'y';d.v=v?.[ps[T.cur]?.k];d.c=T.cur}if(!d.ax||!v||!ps.length)return;
  if(d.ax==='y'){T.cur=clampN(d.c+Math.round(Y/34),0,ps.length-1);UI.pick?.(T.cur)}else{const q=ps[T.cur];v[q.k]=clampN(Math.round(d.v+X/$('wrap').clientWidth*1.3*(q.b-q.a)/(q.a<0?2:1)),q.a,q.b);const s=$('t-'+q.k);s.value=v[q.k];s.nextSibling.textContent=v[q.k];if(!T.t.slow)soon()}hud()}
function tUp(e){const d=T.dr;T.dr=null;$('hud').textContent='';if(!d)return;
  if(T.k==='magico')return overlay();
  if(T.t.heal){run('Corrigiendo',()=>{const r=inpaint(T.src,mask);clearSel();if(!r)throw new Error('La zona es demasiado grande.');T.src=r;T.sm=small(r);T.healed=true;render()});return}
  if(T.k==='selectivo'&&!d.ax&&!d.pt&&e.type==='pointerup'){if(T.p.pts.length>=8)return say('Máximo ocho puntos.');T.p.pts.push({x:d.q[0]/ov.width,y:d.q[1]/ov.height,br:25,co:0,sa:0,es:0,r:30});T.p.sel=T.p.pts.length-1;toolUi();soon()}
  else if(T.t.slow&&d.ax==='x')run('Rellenando los bordes',()=>preview());else overlay()}
$('tz').onchange=e=>{const z=e.target.value;if(!z){T.m=null;T.z='';return render()}run('Buscando la zona',async()=>{try{T.m=await auto(z.toLowerCase());T.z=z}catch(x){T.m=null;T.z='';$('tz').value='';throw x}render()})};
$('dblfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f&&T)run('Abriendo la imagen',async()=>{T.p.img=small(await loadImg(URL.createObjectURL(f)).then(i=>{const c=mk(i.naturalWidth,i.naturalHeight);cx(c).drawImage(i,0,0);return c}));toolUi();render()})};
$('tno').onclick=()=>!busy&&closeTool();
$('tok').onclick=()=>run('Aplicando',()=>{const{k,t,p,m,z,idx,src,healed}=T,s={k,p,m,z};
  if(t.heal){closeTool();if(healed)edit(src);return}
  if(t.geo){const b=t.fn(copy(src),p),f=c=>{if(k==='perspectiva')return t.fn(copy(c),p);const o=mk(b.width,b.height);cx(o).drawImage(c,(b.width-c.width)/2,(b.height-c.height)/2);return o},kn=doc.known&&Object.fromEntries(['persona','ropa','pelo'].map(n=>[n,f(doc.known[n])])),bk=doc.back&&k==='perspectiva'?f(doc.back):null;closeTool();cache={};edit(b,{known:kn,back:bk});clearSel();return}
  if(k==='selectivo'&&!p.pts.length||k==='doble'&&!p.img)return closeTool();
  closeTool();if(idx>=0){const S=doc.stack,ss=S.steps.map((x,i)=>i===idx?s:x);edit(replay(S.root,ss),{stack:{root:S.root,steps:ss}})}else pushSteps([s])});

/* ---------- proyectos, solo en Android ---------- */
// pj: proyecto abierto de cada tipo. key es el último estado guardado; mientras no cambie, no se escribe nada
const VIDS=['vfmt','vfx','vfil','vmove','vdur','vsp'],fid=new WeakMap();
const idOf=o=>{if(!fid.has(o))fid.set(o,crypto.randomUUID());return fid.get(o)};
const toCv=i=>{const c=mk(i.naturalWidth,i.naturalHeight);cx(c).drawImage(i,0,0);return c};
// Cambia cada imagen o archivo por su identificador y lo apunta en refs
function pack(kind,refs){const ref=o=>{const id=idOf(o);refs?.set(id,o instanceof HTMLImageElement?toCv(o):o);return{$f:id}};
  const x=kind==='foto'?{doc,orig}:{src:V.src,file:V.src==='video'?V.file:V.photo,segs:V.segs,cues:cues.map(({a,b,t,s})=>({a,b,t,s})),set:Object.fromEntries(VIDS.map(i=>[i,$(i).value])),mus:{file:M.file,name:M.name,vol:M.vol,vv:M.vv,from:M.from,fade:M.fade}};
  const walk=o=>!o||typeof o!=='object'?o:o instanceof HTMLCanvasElement||o instanceof HTMLImageElement||o instanceof Blob?ref(o):Array.isArray(o)||ArrayBuffer.isView(o)?Array.from(o,walk):Object.fromEntries(Object.entries(o).map(([k,v])=>[k,walk(v)]));return JSON.stringify(walk(x))}
async function unpack(st,blobs){const got={};for(const[id,b]of Object.entries(blobs)){if(b.type==='image/png'){const u=URL.createObjectURL(b);try{got[id]=toCv(await loadImg(u))}finally{URL.revokeObjectURL(u)}}else got[id]=b;fid.set(got[id],id)}
  return JSON.parse(st,(k,v)=>v&&v.$f?got[v.$f]:v)}
const pst=t=>{if(UI.pst)UI.pst.textContent=t};
function fresh(kind,p){if(!NAT)return;pj[kind]={kind,id:p?.id,name:p?.name,key:pack(kind)};pst(p?'Guardado':'')}
function flush(kind,force){const P=pj[kind];if(!NAT||!P||P.bad&&!force)return Promise.resolve();if(pack(kind)===P.key)return P.job||Promise.resolve();
  const refs=new Map(),st=pack(kind,refs),old=P.key;P.key=st;P.bad=false;if(!P.id){P.id=crypto.randomUUID();P.name=(kind==='foto'?'Foto':'Video')+' '+new Date().toLocaleDateString('es-MX',{day:'numeric',month:'short'})}
  if(mode===kind||!P.th){const c=mk(144,144),src=kind===mode?out:kind==='foto'?doc.base:V.photo;if(src?.width)cover(cx(c),src,144,144);P.th=c.toDataURL('image/jpeg',.8)}
  if(mode===kind)pst('Guardando…');const job=P.job=PROY.guardar({id:P.id,kind,name:P.name,at:Date.now(),th:P.th,st},refs).then(()=>{if(P.job===job){P.job=null;if(pj[kind]===P&&mode===kind)pst('Guardado')}},e=>{console.error(e);if(P.job===job)P.job=null;P.key=old;P.bad=true;pst('Sin guardar');say(e?.name==='QuotaExceededError'?'No hay espacio en el teléfono para guardar el proyecto.':'No se pudo guardar el proyecto.')});return job}
if(NAT){let seen={};setInterval(()=>{if(busy||V.rec||document.hidden)return;for(const k of['foto','video']){if(!pj[k])continue;const s=pack(k);if(s!==pj[k].key&&s===seen[k])flush(k);seen[k]=s}},1200);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)return;if(V.on&&!V.rec)stop();flush('foto',true);flush('video',true)})}
async function openProject(id){for(const k of['foto','video'])if(pj[k]?.id===id){home(false);setMode(k);k==='foto'?render():(timeline(),show());return}
  const{p,blobs}=await PROY.leer(id),d=await unpack(p.st,blobs);
  if(p.kind==='foto'){setImage(d.doc.base);doc=d.doc;orig=d.orig;hist=[];hi=-1;cache={};clearSel();commit();sync();render();thumbs();UI.photo?.()}
  else{if(d.src==='video')await openVideo(d.file);else{home(false);setMode('video');vsrc('foto',d.file)}
    for(const i of VIDS)$(i).value=d.set[i];if(d.src==='video')V.segs=d.segs;cues=d.cues;sel=cues.length?0:-1;drawCues();const{file,...m}=d.mus;let bad='';if(file)try{await loadMus(file)}catch(e){bad=e.message}Object.assign(M,m);musVol();UI.mus?.();UI.sel?.();await subFont();timeline();show();if(bad)say(bad)}
  fresh(p.kind,p);pj[p.kind].th=p.th}

/* ---------- modos, abrir y guardar ---------- */
function setMode(m){if(T)closeTool();if(mode==='video'&&m!=='video')stop();mode=m;zoom=1;$$('.mode').forEach(e=>e.classList.toggle('on',e.dataset.m===m));$$('#modes button').forEach(b=>{b.classList.toggle('on',b.dataset.m===m);b.setAttribute('aria-pressed',b.dataset.m===m)});$('tl').hidden=m!=='video';$('cmp').hidden=m!=='foto';document.documentElement.classList.toggle('vidm',m==='video');drawCls();ui()}
// Pantalla de inicio, solo en Android
function home(on){if(!NAT)return;$('home').hidden=!on;$('hcont').hidden=!(doc||V.src==='video'||V.photo);if(on&&mode==='video')stop();if(on)UI.projects?.()}
const pickFile=a=>{$('file').accept=a;$('file').click()};
$('hfoto').onclick=()=>pickFile('image/*');$('hvideo').onclick=()=>pickFile('video/*');
$('hcont').onclick=()=>{home(false);const m=doc&&mode!=='video'?'foto':V.src==='video'||V.photo?'video':'foto';setMode(m);m==='foto'?render():(timeline(),show())};
$('modes').onclick=e=>{const m=e.target.dataset.m;if(!m||busy)return;say('');if(!doc&&(m==='foto'||m==='video'&&V.src!=='video'))return home(true);setMode(m);if(m==='foto')render();if(m==='crear')drawCh();if(m==='video')V.src==='video'?(timeline(),show()):vsrc('foto')};
async function openFile(f){if(!f)return;if(f.type.startsWith('video/'))return run('Abriendo el video',()=>openVideo(f));run('Abriendo la foto',async()=>{const u=URL.createObjectURL(f);try{setImage(await loadImg(u))}finally{URL.revokeObjectURL(u)}})}
$('open').onclick=()=>pickFile('image/*,video/*');$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';openFile(f)};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();openFile(e.dataTransfer.files[0])});
addEventListener('paste',e=>{const f=[...e.clipboardData.files][0];if(f)openFile(f)});
// En la app de Android, guardar y compartir pasan por el puente nativo (MainActivity.kt)
async function saveNative(name,blob,share){say('Guardando',true);const id=NAT.iniciar(name,blob.type);if(!id)return say('No se pudo guardar. Revisa el espacio libre.');
  try{for(let o=0;o<blob.size;o+=768e3){const b=await new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result.slice(f.result.indexOf(',')+1));f.onerror=()=>no(f.error);f.readAsDataURL(blob.slice(o,o+768e3))});if(!NAT.parte(id,b))throw 0}
    if(!NAT.terminar(id,!!share))throw 0;say(blob.type.startsWith('video')?'Guardado en la galería, en Movies/Eledi.':'Guardado en la galería, en Pictures/Eledi.')}catch{NAT.cancelar(id);say('No se pudo guardar. Revisa el espacio libre.')}}
let dl=null;async function save(name,blob,share){if(NAT)return saveNative(name,blob,share);if(!dl&&window.claude)dl=await window.claude.use('downloads').catch(()=>null);
  if(dl){try{await dl.save({filename:name,data:blob});say('Archivo guardado.')}catch(e){say(e.code==='declined'?'No se guardó.':'No se pudo guardar aquí. Prueba en un navegador de escritorio.')}}
  else if(window.claude)say('La descarga no está disponible en esta vista.');
  else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}}
const saveNow=share=>{if(mode==='video')return result?save('eledi-video.'+result.ext,result.blob,share):(UI.vpage?.('exportar'),say('Primero pulsa Exportar video.'));const c=mode==='foto'?compose():copy(out);c.toBlob(b=>save(mode==='foto'?'eledi-foto.png':'eledi-personaje.png',b,share),'image/png')};
$('save').onclick=()=>saveNow();$('share').hidden=!NAT;$('share').onclick=()=>saveNow(true);
// Lo que Android llama desde fuera de la página
window.eledi={borrado(id,b){waits[id]?.(b);delete waits[id]},atras(){if(busy)return true;if(!$('home').hidden)return false;if(T){closeTool();return true}if(mode==='foto'&&UI.back?.())return true;if(mode!=='foto'&&doc){setMode('foto');render();return true}home(true);return true},
  async recibir(n,t){const r=await fetch('/entrada/'+encodeURIComponent(n));openFile(new File([await r.blob()],n,{type:t}))}};
$('rsave').onclick=()=>save('eledi-video.'+result.ext,result.blob);
$('undo').onclick=()=>!busy&&go(-1);$('redo').onclick=()=>!busy&&go(1);
addEventListener('keydown',e=>{if(/^(TEXTAREA|SELECT)$/.test(e.target.tagName)||(e.target.tagName==='INPUT'&&e.target.type!=='range'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&mode==='foto'&&!busy){e.preventDefault();go(e.shiftKey?1:-1)}});
const cmp=$('cmp'),old=()=>{const c=T?T.src:orig;out.width=c.width;out.height=c.height;cx(out).drawImage(c,0,0);cx(ov).clearRect(0,0,ov.width,ov.height);fit();cmp.classList.add('on')},now=()=>{if(cmp.classList.contains('on')){cmp.classList.remove('on');render()}};
cmp.onclick=()=>cmp.classList.contains('on')?now():old();
$('zi').onclick=()=>{zoom=Math.min(6,zoom*1.25);fit();overlay()};$('zo').onclick=()=>{zoom=Math.max(.4,zoom/1.25);fit();overlay()};
const ro=new ResizeObserver(()=>out.width&&fit());ro.observe($('view'));

/* ---------- Claude (texto) ---------- */
let sample=null;(window.claude?window.claude.use('sample').catch(()=>null):Promise.resolve(null)).then(s=>{sample=s;$('ask').hidden=$('gen').hidden=!s});
const why=e=>new Error({not_granted:'No diste permiso para usar Claude.',rate_limited:'Llegaste al límite de uso. Prueba más tarde.',refused:'Claude no puede hacer esa petición.',invalid_json:'La respuesta no sirvió. Inténtalo otra vez.'}[e.code]||'Claude no respondió. Inténtalo otra vez.');
const col=v=>/^#[0-9a-f]{6}$/i.test(v)?v:null;
$('ask').onsubmit=e=>{e.preventDefault();const q=$('q').value.trim();if(q)run('Interpretando tu petición',async()=>{let r;try{r=await sample.json(`Traduce una petición de edición de foto a JSON. Responde solo con un objeto; incluye solo las claves que hagan falta:
{"ajustes":{"exp|con|sat|temp":-100..100,"fade|sepia|vig|grain|sharp|blur":0..100},"ropa":{"color":"#rrggbb","color2":"#rrggbb","estampado":"liso|rayas|cuadros|lunares"},"pelo":{"color":"#rrggbb"},"fondo":{"escena":"estudio|montaña|ciudad|playa"} o {"color":"#rrggbb"} o {"quitar":true},"nota":"frase breve en español si algo no se puede hacer con estas herramientas"}
Estas herramientas solo cambian color y estampado de la ropa; no la quitan ni alteran el cuerpo.
Petición: ${q.slice(0,1500)}`)}catch(x){throw why(x)}
  let b=doc.base,ch=false;for(const z of['ropa','pelo']){const c=r[z]&&col(r[z].color);if(c){b=recolor(b,await auto(z),c,.92,PRINT.includes(r[z].estampado)?r[z].estampado:'liso',col(r[z].color2)||'#ffffff');ch=true}}
  const adj={...doc.adj};for(const k in ADJ0)if(isFinite(r.ajustes?.[k])&&r.ajustes[k]!==null){adj[k]=clampN(+r.ajustes[k],['exp','con','sat','temp'].includes(k)?-100:0,100);ch=true}
  const p={adj},f=r.fondo;if(f){const bg=SCENES.includes(f.escena)?{img:await sceneImg(f.escena)}:col(f.color)?{color:f.color}:null;if(bg||f.quitar){if(!transparent()){p.back=doc.base;b=cut(b,await auto('persona'),true)}p.bg=bg;ch=true}}
  if(ch){edit(b,p);sync()}return r.nota?String(r.nota).slice(0,200):ch?'Cambios aplicados.':'No encontré ningún cambio que aplicar.'})};
$('gen').onsubmit=e=>{e.preventDefault();const q=$('gq').value.trim();if(q)run('Claude está dibujando',async()=>{let t;try{t=(await sample(`Dibuja una ilustración vectorial cuidada, con fondo completo, capas, luz y sombras. Responde solo con un SVG válido y autónomo: xmlns, viewBox="0 0 1200 900", width="1200" height="900", sin script, foreignObject, imágenes externas ni fuentes externas. Menos de 14 KB. Contenido apto para todo público, con personajes ficticios. Tema: ${q.slice(0,1500)}`,{cache:false,onText:({text})=>say(`Claude está dibujando: ${(text.length/1000).toFixed(1)} KB`,true)})).text}catch(x){throw why(x)}
  const s=t.match(/<svg[\s\S]*<\/svg>/i);if(!s)throw new Error('No llegó un dibujo completo. Prueba con una escena más sencilla.');const i=await svgImg(s[0]).catch(()=>{throw new Error('El dibujo llegó con errores. Inténtalo otra vez.')}),c=mk(1200,900);cx(c).drawImage(i,0,0,1200,900);setImage(c);return'Ilustración lista. Ya puedes editarla.'})};

/* ---------- pantalla de Android: categorías fijas abajo y todo a la vista ---------- */
if(NAT){
  const el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e},
    ico=d=>{const s=document.createElement('span');s.className='ic';s.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return s},
    btn=(t,f,c='')=>{const b=el('button',c,t);b.onclick=f;return b},
    tile=(t,d,f)=>{const b=el('button','',ico(d),t);b.onclick=()=>!busy&&f();return b},
    tools=ks=>ks.map(k=>{const b=tile(TOOLS[k].n,TOOLS[k].ic,()=>openTool(k));b.dataset.tool=k;return b}),
    grid=(...k)=>el('div','tiles',...k),lab=i=>$(i).closest('label'),press=i=>()=>$(i).click();
  // Un solo control deslizante a la vista; los demás se eligen con botones
  const single=(ls,i,on)=>{const c=el('div','chips'),pick=n=>{ls.forEach((l,j)=>l.hidden=j!==n);[...c.children].forEach((b,j)=>{b.classList.toggle('on',j===n);b.setAttribute('aria-pressed',j===n)})};
    ls.forEach((l,j)=>c.append(btn(l.firstChild.textContent,()=>{pick(j);on?.(j)})));pick(i);return[c,pick]};
  UI.params=w=>{const st=T.t.st&&w.querySelector('.row');if(st){const n=st.children.length;st.style.cssText=`display:grid;grid-template-columns:repeat(${n===5||T.t.st.every(s=>s.length<3)?(n===5?3:n):n===6?3:Math.min(n,4)},minmax(0,1fr))`}
    const ls=[...w.querySelectorAll('.sl')];UI.pick=null;if(ls.length<2)return;T.cur=Math.min(T.cur,ls.length-1);const[c,p]=single(ls,T.cur,j=>T.cur=j);ls[0].before(c);UI.pick=p};

  const fm=document.querySelector('.mode[data-m=foto]'),box=el('div','box');box.id='np';fm.append($('tpanel'),box);
  const PG={};let now='ajustes',filt='estilos';
  const def=(id,cat,title,...k)=>{const s=el('section','pg');if(title){const b=btn('',()=>page(cat),'bk');b.append(ico('M15 5l-7 7 7 7'),title);b.setAttribute('aria-label','Volver. '+title);s.append(b)}s.append(...k);box.append(s);PG[id]={s,cat,title};return s};
  const page=id=>{if(id==='filtros')id=filt;if(T)closeTool();if(tool==='crop'&&id!=='recortar')setTool('add');if(PG[id].cat==='filtros'&&!PG[id].title)filt=id;now=id;for(const k in PG)PG[k].s.hidden=k!==id;tab=id==='zona'?'Zonas':id;
    [...nav.children].forEach(b=>{const o=b.dataset.c===PG[id].cat;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});drawCls();overlay()};
  const seg=(names,cur,f)=>{const d=el('div','seg');for(const k in names){const b=btn(names[k],()=>f(k),k===cur?'on':'');b.dataset.s=k;d.append(b)}return d};
  const fseg=c=>seg({estilos:'Estilos',color:'Color',efectos:'Efectos'},c,page);

  def('ajustes','ajustes','',grid(...tools(['ajustar','detalles','curvas','blancos','hdr','tonal','selectivo','pincel'])));
  def('estilos','filtros','',fseg('estilos'),$('looks'));
  const fine=btn('Afinar a mano',()=>page('afinar'),'w');def('color','filtros','',fseg('color'),$('presets'),fine);
  def('efectos','filtros','',fseg('efectos'),grid(...tools(['resplandor','drama','vintage','pelicula','retro','grunge','bn','noir','lente','vineta','doble'])));
  def('afinar','filtros','Afinar el color',single([...$('sliders').children],0)[0],$('sliders'),$('adj0'));
  def('retocar','retocar','',grid(...tools(['magico','correctora','retrato']),tile('Foto vieja','M4 5h16v14H4zM8 15l3-4 2 2 2-3 3 5M8 8h.1',press('rall')),tile('Luz y color automático','M5 19L15 9M13 7l4 4M18 3v4M16 5h4M6 4v3M4.500 5.500h3',press('rlev')),tile('Quitar grano','M6 6h.1M12 5h.1M18 7h.1M5 12h.1M11 11h.1M17 13h.1M7 18h.1M13 17h.1M19 19h.1',press('rden')),tile('Ampliar ×2','M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',press('rup'))));
  const zone=n=>{page('zona');step('elegir');run('Buscando la zona',async()=>{mask=await auto(n);selSrc=n;overlay();step('cambiar');return'Zona elegida. Elige un color y pulsa Aplicar.'})};
  def('zonas','zonas','',grid(tile('Color de la ropa','M8 4L3 8l2 4 2-1v9h10v-9l2 1 2-4-5-4c-1 3-7 3-8 0z',()=>zone('ropa')),tile('Color del pelo','M6 20c-3-9 0-16 6-16s9 7 6 16M9 11c3 0 5-1 6-3M9 11v3a3 3 0 006 0v-3',()=>zone('pelo')),tile('Elegir otra zona','M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 12h6M12 9v6',()=>{page('zona');step('elegir')}),tile('Quitar el fondo','M12 5a3 3 0 100 6 3 3 0 000-6zM6 20c0-4 3-6 6-6s6 2 6 6M3 3l18 18',press('nobg')),tile('Cambiar el fondo','M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 8h.1',()=>page('fondo')),tile('Desenfocar el fondo','M12 4c4 5 6 7 6 10a6 6 0 01-12 0c0-3 2-5 6-10z',press('bgblur'))));
  const zp={elegir:el('div','',$('auto'),$('tools'),lab('bsize'),lab('tol'),el('div','two',$('inv'),$('none'))),cambiar:el('div','',$('c1').closest('.cols'),lab('amt'),$('paint'),el('div','three',$('erase'),$('blur'),$('del')))};
  const zs=seg({elegir:'1. Elegir',cambiar:'2. Cambiar'},'elegir',k=>step(k)),step=k=>{UI.hide=false;overlay();for(const q in zp)zp[q].hidden=q!==k;[...zs.children].forEach(b=>b.classList.toggle('on',b.dataset.s===k))};
  def('zona','zonas','Elegir y cambiar una zona',zs,zp.elegir,zp.cambiar);step('elegir');
  def('fondo','zonas','Cambiar el fondo',$('scenes'),el('div','three',$('bgup'),lab('bgc'),$('bgno')));$('bgup').textContent='Usar imagen';
  def('formato','formato','',grid(tile('Recortar','M7 2v15h15M2 7h15v15',()=>page('recortar')),tile('Girar','M20 12a8 8 0 11-3-6M18 2v5h-5',()=>page('girar')),...tools(['perspectiva','expandir']),tile('Texto','M5 7V4h14v3M12 4v16M9 20h6',()=>page('texto')),...tools(['marcos']),tile('Animar en video','M4 5h16v14H4zM10 9l5 3-5 3z',()=>{setMode('video');vsrc('foto')})));
  def('recortar','formato','Recortar',$('ratios'),$('cropb'));$('cropb').className+=' w';
  def('girar','formato','Girar',el('div','four',...$$('[data-g]')));
  def('texto','formato','Texto',lab('txt'),$('txtc').closest('.cols'),lab('txts'),$('txtgo'));
  def('ediciones','','Ediciones',$('stackbox'));PG.ediciones.s.firstChild.onclick=()=>page(prev);

  const CAT={ajustes:['Ajustes','M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4'],filtros:['Filtros','M9 4a5 5 0 100 10A5 5 0 009 4zM15 4a5 5 0 110 10M12 10a5 5 0 100 10 5 5 0 000-10z'],retocar:['Retocar','M7 20h13M4.500 15.500l9-9 5 5-8.500 8.500H8zM9 11l5 5'],zonas:['Zonas','M12 5a3 3 0 100 6 3 3 0 000-6zM6 20c0-4 3-6 6-6s6 2 6 6'],formato:['Formato','M7 2v15h15M2 7h15v15']},
    VC={mover:['Cortar','M6 4a2 2 0 100 5 2 2 0 000-5zM6 15a2 2 0 100 5 2 2 0 000-5zM8 8l12 9M8 16L20 7'],tamano:['Formato','M4 6h16v12H4zM9 6v12'],efectos:['Efectos','M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M18 6l-2 2M6 18l2-2'],musica:['Música','M9 18V6l11-2v12M9 18a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM20 16a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0z'],textos:['Subtítulos','M4 5h16v14H4zM7 15h6M15 15h2M7 12h2M11 12h6'],exportar:['Exportar','M12 15V4M8 8l4-4 4 4M5 14v6h14v-6']};
  const bar=(C,f,id)=>{const n=el('nav','bottom');n.id=id;for(const k in C){const b=btn('',()=>!busy&&f(k));b.dataset.c=k;b.append(ico(C[k][1]),el('span','',C[k][0]));n.append(b)}return n};
  const nav=bar(CAT,page,'fnav');fm.append(nav);
  const th=el('div','th',$('tname'),$('tzone'));$('tpanel').prepend(th);$('tzone').firstChild.remove();$('tz').setAttribute('aria-label','Aplicar en');

  const vm=document.querySelector('.mode[data-m=video]'),VP={mover:el('section','pg',$('imgopt'),$('vidopt')),tamano:el('section','pg',lab('vfmt')),efectos:el('section','pg',lab('vfil'),lab('vfx')),musica:el('section','pg'),textos:el('section','pg'),exportar:el('section','pg',$('exp'),$('prog'),el('p','n','Tarda lo mismo que dura el video. No cierres la app mientras se exporta.'),$('res'))};
  const vnav=bar(VC,k=>UI.vpage(k),'vnav'),vb=el('div','box');for(const k in VP)vb.append(VP[k]);vm.append(vb,vnav);
  // Subtítulos: textos por un lado, aspecto y posición por otro
  const keep=()=>{try{localStorage.setItem('eledi-subtitulos',JSON.stringify(SUB))}catch{}},redo=()=>{keep();ssync();if(!V.on)show()},active=c=>c&&c.t.trim()&&V.t>=c.a&&V.t<c.b;
  const opts=(ks,k,f)=>{const d=el('div','chips');for(const n of ks){const b=btn(n,async()=>{SUB[k]=n;if(k==='f')await subFont();redo();if(k==='i'||k==='o')demo(k)});b.dataset.v=n;f?.(b,n);d.append(b)}return d};
  const sf=opts(Object.keys(SUBF),'f',(b,n)=>b.style.fontFamily=`"${SUBF[n]}"`);sf.classList.add('fonts');const sb=opts(['Contorno','Caja','Sombra','Sin fondo'],'b');
  const inp=(t,ty,k,x={})=>{const i=el('input');i.type=ty;Object.assign(i,x);i.id='sub-'+k;i.oninput=()=>{SUB[k]=ty==='range'?+i.value:i.value;redo()};return el('label','',t,i)},ss=inp('Tamaño','range','s',{min:3,max:16,step:.2}),sc=inp('Color','color','c');
  const at=(t,y)=>btn(t,()=>{SUB.x=.5;SUB.y=y;redo()}),ssync=()=>{for(const[d,k]of[[sf,'f'],[sb,'b'],[si,'i'],[so,'o']])[...d.children].forEach(b=>{b.classList.toggle('on',b.dataset.v===SUB[k]);b.setAttribute('aria-pressed',b.dataset.v===SUB[k])});ss.lastChild.value=SUB.s;sc.lastChild.value=SUB.c;sdur.lastChild.value=SUB.d};
  const tp={texto:el('div','',$('cueadd'),$('cues')),letra:sf,estilo:el('div','',sb,el('div','subrow',ss,sc)),lugar:el('div','',el('p','n','Arrastra el subtítulo sobre la imagen o elige un lugar.'),el('div','three',at('Arriba',0),at('Centro',.5),at('Abajo',1)))};
  // Muestra el efecto sobre la imagen en pausa
  let dn=0;const demo=k=>{const c=cues[sel];if(!c?.t.trim()||V.on||V.rec||SUB[k]==='Ninguna')return;const n=++dn,end=Math.min(c.b,len()),z=performance.now(),from=k==='i'?c.a:Math.max(c.a,end-SUB.d-.3),dur=SUB.d+(k==='i'?.4:.3);
    const f=()=>{if(n!==dn)return;const t=(performance.now()-z)/1000;if(t>dur+(k==='o'?.35:0)||V.on||V.rec||mode!=='video'){V.pv=null;if(!V.on)show();return}V.pv={c,t:Math.min(from+t,k==='i'?c.a+SUB.d+.001:end)};show();requestAnimationFrame(f)};f()};
  const si=opts(ANIM,'i'),so=opts(ANIM,'o');so.hidden=true;let io='i';const sio=seg({i:'Al aparecer',o:'Al desaparecer'},'i',k=>{io=k;si.hidden=k!=='i';so.hidden=k!=='o';[...sio.children].forEach(b=>b.classList.toggle('on',b.dataset.s===k));demo(k)}),sdur=inp('Duración','range','d',{min:.2,max:1.5,step:.1});sdur.lastChild.onchange=()=>demo(io);
  tp.anima=el('div','',sio,si,so,sdur);
  // Elegir qué subtítulo se cambia, y copiar lo de este panel a los demás
  const KEYS={letra:['f'],estilo:['b','s','c'],lugar:['x','y'],anima:['i','o','d']};let pane='texto';
  const arrow=(d,n,l)=>{const b=btn('',()=>choose((sel+n+cues.length)%cues.length));b.append(ico(d));b.setAttribute('aria-label',l);return b},which=el('span',''),
    all=btn('Copiar a todos',()=>{for(const c of cues)for(const k of KEYS[pane])c.s[k]=SUB[k];redo();say('Copiado a todos los subtítulos.')}),pickr=el('div','pickr',arrow('M15 5l-7 7 7 7',-1,'Subtítulo anterior'),which,arrow('M9 5l7 7-7 7',1,'Subtítulo siguiente'),all);
  const choose=i=>{sel=i;SUB=cues[i].s;V.pv=null;dn++;if(!V.on&&!V.rec&&!active(cues[i]))seekTo(cues[i].a+.01);UI.sel();if(!V.on)show()};
  UI.sel=()=>{which.textContent=cues[sel]?`${sel+1} de ${cues.length}: ${cues[sel].t}`:'';pickr.hidden=pane==='texto'||cues.length<2;[...$('cues').children].forEach((d,i)=>d.classList.toggle('act',i===sel));ssync()};
  let sty=false;const tstep=k=>{for(const q in tp)tp[q].hidden=q!==k;[...ts.children].forEach(b=>b.classList.toggle('on',b.dataset.s===k));sty=k!=='texto';pane=k;say('');if(sty){if(!cues.length)say('Primero añade un subtítulo en Textos.');else{const i=active(cues[sel])?sel:cues.findIndex(active);choose(i<0?Math.max(0,sel):i)}}UI.sel();if(mode==='video')show()},ts=seg({texto:'Textos',letra:'Letra',estilo:'Estilo',lugar:'Lugar',anima:'Efecto'},'texto',k=>tstep(k));
  VP.textos.append(ts,pickr,tp.texto,tp.letra,tp.estilo,tp.lugar,tp.anima);tstep('texto');ssync();
  let sd=null;const live=()=>mode==='video'&&!VP.textos.hidden&&!V.on&&!V.rec&&cues.some(c=>c.box);
  UI.sub=()=>{const g=cx(ov),w=ov.width,h=ov.height,subBox=cues[sel]?.box;g.clearRect(0,0,w,h);const on=live()&&sty&&!V.pv;$('stage').classList.toggle('draw',mode==='video'?!!live():drawing());if(!on&&!sd||!subBox)return;const u=w/Math.max(1,$('wrap').clientWidth);
    if(sd?.mid){g.strokeStyle=CORAL;g.lineWidth=2*u;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke()}
    g.lineWidth=3*u;g.strokeStyle='#000a';g.strokeRect(subBox.x,subBox.y,subBox.w,subBox.h);g.lineWidth=2*u;g.strokeStyle='#00d9c0';g.setLineDash([7*u,5*u]);g.strokeRect(subBox.x,subBox.y,subBox.w,subBox.h);g.setLineDash([])};
  UI.subDown=e=>{if(mode!=='video')return false;dn++;V.pv=null;if(!live()||busy||e.button)return true;const p=pos(e),hit=u=>cues.findLastIndex(({box:b})=>b&&p[0]>=b.x-u&&p[0]<=b.x+b.w+u&&p[1]>=b.y-u&&p[1]<=b.y+b.h+u);let i=hit(0);if(i<0)i=hit(ov.width/$('wrap').clientWidth*24);if(i<0&&!sty)return true;if(i>=0&&i!==sel)choose(i);const b=cues[sel]?.box;if(!b)return true;ov.setPointerCapture(e.pointerId);sd={p,x:b.cX,y:b.cY};return true};
  UI.subMove=e=>{if(mode!=='video')return false;if(sd){const p=pos(e),x=(sd.x+p[0]-sd.p[0])/ov.width;sd.mid=Math.abs(x-.5)<.025;SUB.x=sd.mid?.5:clampN(x,0,1);SUB.y=clampN((sd.y+p[1]-sd.p[1])/ov.height,0,1);show()}return true};
  UI.subUp=()=>{if(mode!=='video')return false;if(sd){sd=null;keep();show()}return true};subFont().then(()=>show());
  // Música
  const mf=el('input');mf.type='file';mf.accept='audio/*';mf.id='mfile';mf.hidden=true;const mpick=()=>{if(V.on)stop();mf.click()};
  mf.onchange=()=>{const f=mf.files[0];mf.value='';if(f)run('Abriendo la canción',async()=>{const old=M.file;try{await loadMus(f)}catch(e){if(old)await loadMus(old).catch(dropMus);UI.mus();throw e}M.name=f.name.replace(/\.\w+$/,'')||'Canción';M.from=0;UI.mus();musVol();return'Música añadida. Pulsa Reproducir para oírla.'})};
  const mmss=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`,mr=(t,k,mx,f)=>{const i=el('input'),o=el('output');i.type='range';i.min=0;i.max=mx;i.id='m-'+k;i.oninput=()=>{M[k]=+i.value;o.textContent=f(M[k]);k==='from'?V.on&&musSync(true):musVol()};const l=el('label','mr',t,i,o);l.set=()=>{i.value=M[k];o.textContent=f(M[k])};return l},pc=v=>v+' %';
  const mv=mr('Música','vol',100,pc),mfr=mr('Empezar en','from',1,mmss),mvv=mr('Sonido del video','vv',100,pc),mname=el('span',''),mfade=btn('Suavizar inicio y final',()=>{M.fade=!M.fade;UI.mus();musVol()},'w'),
    mhas=el('div','',el('div','mhead',mname,btn('Cambiar',mpick),btn('Quitar',()=>{if(V.on)stop();dropMus();UI.mus();say('Música quitada.')})),mv,mfr),mnone=el('div','',btn('Elegir canción',mpick,'ink w'),el('p','n','Elige un audio guardado en tu teléfono, como MP3 o M4A. Si es más corto que el video, se repite.'));
  VP.musica.append(mf,mnone,mhas,mvv,mfade);UI.mus=()=>{mnone.hidden=!!M.file;mhas.hidden=mfade.hidden=!M.file;mvv.hidden=V.src!=='video';mname.textContent=M.name;mfr.children[0].max=Math.max(0,Math.floor((mus.duration||1)-1));for(const l of[mv,mfr,mvv])l.set();mfade.classList.toggle('on',M.fade);mfade.setAttribute('aria-pressed',M.fade)};UI.mus();

  // Lista de proyectos en Inicio
  UI.pst=el('span','');UI.pst.id='pst';$('info').after(UI.pst);
  const pl=el('div','');pl.id='plist';$('home').querySelector('.hb').after(pl);let open=null;
  const when=t=>{const d=new Date(t),h=d.toLocaleTimeString('es-MX',{hour:'numeric',minute:'2-digit'});return new Date().toDateString()===d.toDateString()?'Hoy, '+h:d.toLocaleDateString('es-MX',{day:'numeric',month:'short'})+', '+h};
  const fail=e=>{console.error(e);say('No se pudo completar. '+(e.message||''))},act=f=>()=>f().then(draw).catch(fail),sync1=(id,d)=>{for(const k in pj)if(pj[k]?.id===id)Object.assign(pj[k],d)};
  async function draw(){const ps=await PROY.lista();$('home').classList.toggle('has',!!ps.length);const c=pj[mode==='video'?'video':'foto'];if(c&&ps.some(p=>p.id===c.id))$('hcont').hidden=true;pl.textContent='';if(!ps.length)return;pl.append(el('h2','','Tus proyectos'));
    for(const p of ps){const im=el('img');im.src=p.th;im.alt='';const go=btn('',()=>run('Abriendo el proyecto',()=>openProject(p.id)),'pgo');go.append(im,el('span','',el('b','',p.name),el('small','',(p.kind==='foto'?'Foto':'Video')+' · '+when(p.at))));
      const more=btn('',()=>{open=open===p.id?null:p.id;draw().catch(fail)},'pmore');more.append(ico('M5 12h.1M12 12h.1M19 12h.1'));more.setAttribute('aria-label','Opciones de '+p.name);more.setAttribute('aria-expanded',open===p.id);const row=el('div','prow',go,more);
      if(open===p.id){const i=el('input');i.type='text';i.value=p.name;i.maxLength=40;i.setAttribute('aria-label','Nombre del proyecto');i.onchange=()=>{const name=i.value.trim();if(!name){i.value=p.name;return}sync1(p.id,{name});PROY.cambiar(p.id,{name}).then(()=>{p.name=name;go.querySelector('b').textContent=name}).catch(fail)};i.onkeydown=e=>e.key==='Enter'&&i.blur();
        const del=btn('Borrar',()=>{if(!del.sure){del.sure=true;del.textContent='Sí, borrar';del.classList.add('red');return}sync1(p.id,{id:null});open=null;act(()=>PROY.borrar(p.id))()});
        row.append(el('div','pact',i,btn('Duplicar',()=>{open=null;const base=p.name.replace(/ \(\d+\)$/,'');let n=2;while(ps.some(q=>q.name===`${base} (${n})`))n++;act(()=>PROY.duplicar(p.id,crypto.randomUUID(),`${base} (${n})`))()}),del))}
      pl.append(row)}}
  UI.projects=()=>{draw().catch(fail);Promise.all([flush('foto',true),flush('video',true)]).then(draw).catch(fail)};

  UI.vpage=k=>{for(const q in VP)VP[q].hidden=q!==k;[...vnav.children].forEach(b=>{b.classList.toggle('on',b.dataset.c===k);b.setAttribute('aria-pressed',b.dataset.c===k)});if(mode==='video')show()};
  // Con el teclado abierto se ocultan las barras para que la imagen siga a la vista
  const tall={},kb=()=>{const w=innerWidth;tall[w]=Math.max(tall[w]||0,innerHeight);document.documentElement.classList.toggle('kb',innerHeight<tall[w]-140)};addEventListener('resize',kb);kb();
  UI.video=()=>{vnav.firstChild.lastChild.textContent=V.src==='video'?'Cortar':'Movimiento';UI.mus();UI.vpage('mover')};UI.vpage('mover');

  const hb=btn('',()=>!busy&&home(true),'hm');hb.append(ico('M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6'),'Inicio');$('logo').replaceWith(hb);
  const sh=$('share');sh.textContent='';sh.append(ico('M12 15V4M8 8l4-4 4 4M5 12v8h14v-8'));sh.setAttribute('aria-label','Compartir');$('save').before(sh);
  let prev='ajustes';const ed=btn('',()=>{if(busy)return;prev=now==='ediciones'?prev:now;page('ediciones')});ed.id='eds';$('cmp').before(ed);
  UI.stack=()=>{const n=doc?.stack?.steps.length||0;ed.textContent=`Ediciones (${n})`;ed.hidden=!n||!!T;if(!n&&now==='ediciones')page(prev)};
  UI.tool=()=>{lab('bsize').hidden=tool!=='add'&&tool!=='sub';lab('tol').hidden=tool!=='wand'};UI.tool();
  UI.photo=()=>page('ajustes');
  UI.back=()=>{const p=PG[now];if(!p.title)return false;page(now==='ediciones'?prev:p.cat);return true};
  page('ajustes');UI.stack();
}

/* ---------- inicio ---------- */
const h=window.claude?.hot,start=async d=>{if(d?.ch)Object.assign(CH,d.ch);if(d?.cues){cues=d.cues;drawCues()}chSync();const last=()=>{const e=NAT?.listo();if(e){const[n,t]=JSON.parse(e);window.eledi.recibir(n,t)}};if(NAT){setTool('add');home(true);return last()}await useCh();if(d?.adj){doc.adj={...ADJ0,...d.adj};sync();commit();render()}if(d?.q)$('q').value=d.q;if(d?.gq)$('gq').value=d.gq;setTool('add');setTab('Herramientas');say('Personaje de ejemplo. Pulsa Abrir para usar tu foto.');};
h?.snapshot?.(()=>({ch:CH,cues,adj:doc?.adj,q:$('q').value,gq:$('gq').value}));
setMode('foto');h?.ready?h.ready(start):start(h?.data);
}
