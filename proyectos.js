// Proyectos guardados en el teléfono (IndexedDB). p: fichas; f: archivos {n,type}; c: trozos de cada archivo
const PROY=(()=>{
  const TROZO=8<<20;let abierta;
  const pide=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const bd=()=>abierta||=new Promise((ok,no)=>{const r=indexedDB.open('eledi',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('p',{keyPath:'id'});d.createObjectStore('f');d.createObjectStore('c')};r.onsuccess=()=>{navigator.storage?.persist?.().catch(()=>{});ok(r.result)};r.onerror=()=>{abierta=null;no(r.error)}});
  const tx=async(modo,f)=>{const t=(await bd()).transaction(['p','f','c'],modo),fin=new Promise((ok,no)=>{t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error||new Error('Guardado interrumpido'))});fin.catch(()=>{});const r=await f(s=>t.objectStore(s));await fin;return r};
  // Las escrituras van en fila: así la limpieza nunca borra lo que otra está guardando
  let fila=Promise.resolve();const turno=f=>{const r=fila.then(f);fila=r.catch(()=>{});return r};
  const limpiar=()=>tx('readwrite',async s=>{const usados=new Set((await pide(s('p').getAll())).flatMap(p=>p.files));for(const k of await pide(s('f').getAllKeys()))if(!usados.has(k))s('f').delete(k);for(const k of await pide(s('c').getAllKeys()))if(!usados.has(k[0]))s('c').delete(k)});
  // Se copia por trozos para no cargar un video largo entero en memoria
  async function archivo(id,x){const b=x instanceof Blob?x:await new Promise((ok,no)=>x.toBlob(r=>r?ok(r):no(new Error('Imagen vacía')),'image/png'));const n=Math.max(1,Math.ceil(b.size/TROZO));
    for(let i=0;i<n;i++){const a=await b.slice(i*TROZO,(i+1)*TROZO).arrayBuffer();await tx('readwrite',s=>{s('c').put(new Blob([a]),[id,i])})}
    await tx('readwrite',s=>{s('f').put({n,type:b.type},id)})}
  return{
    guardar:(ficha,archivos)=>turno(async()=>{const hay=new Set(await tx('readonly',s=>pide(s('f').getAllKeys())));for(const[id,x]of archivos)if(!hay.has(id))await archivo(id,x);await tx('readwrite',s=>{s('p').put({...ficha,files:[...archivos.keys()]})});await limpiar()}),
    lista:async()=>(await tx('readonly',s=>pide(s('p').getAll()))).sort((a,b)=>b.at-a.at),
    leer:id=>turno(()=>tx('readonly',async s=>{const p=await pide(s('p').get(id));if(!p)throw new Error('El proyecto ya no existe.');const blobs={};for(const f of p.files){const m=await pide(s('f').get(f)),t=[];if(!m)throw new Error('Falta un archivo del proyecto.');for(let i=0;i<m.n;i++)t.push(await pide(s('c').get([f,i])));blobs[f]=new Blob(t,{type:m.type})}return{p,blobs}})),
    cambiar:(id,d)=>turno(()=>tx('readwrite',async s=>{const p=await pide(s('p').get(id));if(p)s('p').put({...p,...d})})),
    // La copia comparte los archivos pesados: no ocupa el doble
    duplicar:(id,nuevo,name)=>turno(()=>tx('readwrite',async s=>{const p=await pide(s('p').get(id));if(p)s('p').put({...p,id:nuevo,name,at:Date.now()})})),
    borrar:id=>turno(async()=>{await tx('readwrite',s=>{s('p').delete(id)});await limpiar()}),
  };
})();
