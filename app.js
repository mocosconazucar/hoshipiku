const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};

/* ---------- guardado local (solo en el dispositivo de cada persona) ---------- */
const db=new Promise((ok,no)=>{const r=indexedDB.open('hoshipiku',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(modo,fn){const d=await db;return new Promise((ok,no)=>{const t=d.transaction('f',modo),r=fn(t.objectStore('f'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}

/* ---------- inicio ---------- */
let publicos=[], comunidad=[], tab='publicos', cargandoCom=false;
async function pintar(){
  let mios=[],fallo=false;try{mios=await tx('readonly',s=>s.getAll())}catch{fallo=true}
  const q=$('#buscar').value.trim().toLowerCase();
  const todos=tab==='mios'?mios:tab==='comunidad'?comunidad:publicos;
  const ver=todos.filter(f=>(f.nombre+' '+(f.buscar||'')).toLowerCase().includes(q));
  const L=$('#lista');L.replaceChildren();
  $('#nuevo').hidden=tab!=='mios';$('#comu').hidden=tab!=='comunidad';if(tab==='comunidad')barraComu();
  ver.forEach((f,i)=>{
    const t=el('div','tarjeta vidrio');t.style.setProperty('--c',f.color);t.style.animationDelay=i*.08+'s';
    const b=el('button','abrir'),x=el('span','txt'),a=el('span','arte'),im=el('img');
    const sub=tab==='comunidad'?(f.estado==='pendiente'?'⏳ pendiente · ':'')+'por '+(f.autor?.nombre||'?'):'abrir cámara →';
    if(tab==='comunidad'&&f.desc){const info=el('span','info');info.append(el('strong','',f.nombre),el('span','desc',f.desc));x.append(info,el('small','',sub))}else x.append(el('strong','',f.nombre),el('small','',sub));im.src=tab==='comunidad'?f.thumb:f.poses[0];im.alt='';a.append(im);b.append(x,a);b.onclick=()=>tab==='comunidad'?abrirNube(f):abrir(f);t.append(b);
    if(tab==='mios'){const d=el('button','borrar');d.innerHTML='<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';d.ariaLabel='borrar';d.onclick=async()=>{if(confirm('¿Borrar '+f.nombre+'?')){await tx('readwrite',s=>s.delete(f.id));pintar()}};t.append(d);
      const ed=el('button','editar');ed.innerHTML='<svg class="ic" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/></svg><span>Editar</span>';ed.ariaLabel='editar';ed.onclick=()=>editar(f);t.append(ed);
      const c=el('button','compartir');c.innerHTML='<svg class="ic" viewBox="0 0 24 24"><path d="M12 15V4m-4 4 4-4 4 4M8 11H6v9h12v-9h-2"/></svg><span>Subir</span>';c.ariaLabel='subir a la comunidad';c.onclick=()=>subir(f);t.append(c)}
    if(tab==='comunidad'){
      if(f.autor?.foto){const av=el('img','autor');av.src=f.autor.foto;av.alt='';t.append(av)}
      if(window.nube?.esAdmin){
        const d=el('button','borrar');d.innerHTML=SVG_BORRAR;d.ariaLabel='borrar';d.onclick=async()=>{if(confirm('¿Borrar '+f.nombre+' de la comunidad?')){try{await window.nube.borrar(f.id);cargarComunidad()}catch{alert('No pude borrarlo')}}};t.append(d);
        if(f.estado==='pendiente'){const ap=el('button','compartir');ap.textContent='Aprobar';ap.onclick=async()=>{try{await window.nube.aprobar(f.id);cargarComunidad()}catch{alert('No pude aprobarlo')}};t.append(ap)}
      }
    }
    L.append(t);
  });
  if(!ver.length)L.append(el('p','vacio vidrio ventana',textoVacio(q,fallo)));
}
$$('.tabs button').forEach(b=>b.onclick=async()=>{
  const nuevo=b.dataset.tab;
  if(nuevo==='comunidad'&&!perfil&&!await pedirPerfil())return;
  tab=nuevo;$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  if(tab==='comunidad')cargarComunidad();else pintar();
});
$('#buscar').oninput=pintar;
$$('[data-cerrar]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

/* ---------- crear filtro ---------- */
const cargar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('imagen'));i.src=src});
async function leer(file,quitar){
  const u=URL.createObjectURL(file);
  try{
    const i=await cargar(u),k=Math.min(1,1000/Math.max(i.width,i.height)),c=el('canvas');
    c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const g=c.getContext('2d');g.drawImage(i,0,0,c.width,c.height);
    if(quitar){ // borra solo el blanco conectado con los bordes
      const W=c.width,H=c.height,d=g.getImageData(0,0,W,H),p=d.data,v=new Uint8Array(W*H),pila=[];
      const mira=n=>{if(!v[n]){v[n]=1;const j=n*4;if(p[j+3]<10||Math.min(p[j],p[j+1],p[j+2])>236){p[j+3]=0;pila.push(n)}}};
      for(let x=0;x<W;x++){mira(x);mira((H-1)*W+x)}for(let y=0;y<H;y++){mira(y*W);mira(y*W+W-1)}
      while(pila.length){const n=pila.pop(),x=n%W;if(x)mira(n-1);if(x<W-1)mira(n+1);if(n>=W)mira(n-W);if(n<W*(H-1))mira(n+W)}
      g.putImageData(d,0,0);
    }
    return c.toDataURL('image/png');
  }finally{URL.revokeObjectURL(u)}
}
let editando=null;
const FONDOS=['cuadros','lunares','corazones','liso'];
function textosForm(){$('#tituloForm').textContent=editando?'~/editar-filtro':'~/nuevo-filtro';$('#guardarFiltro').textContent=editando?'Guardar cambios':'Guardar filtro'}
$('#nuevo').onclick=()=>{editando=null;textosForm();$('#crear').showModal()};
function editar(f){
  editando=f.id;const F=$('#form').elements,propio=!FONDOS.includes(f.fondo);
  F.nombre.value=f.nombre;F.frase.value=f.frase||'';F.color.value=f.color;F.fondo.value=propio?'cuadros':f.fondo;F.quitar.checked=false;
  elegidas.poses=[...f.poses];elegidas.fondoimg=propio?[f.fondo]:[];elegidas.decos=(f.decos||[]).filter(d=>d.startsWith('data:'));
  for(const k in elegidas)miniaturas(k);
  textosForm();$('#crear').showModal();
}
$('#crear').addEventListener('close',()=>{editando=null;$('#form').reset();for(const k in elegidas){elegidas[k]=[];miniaturas(k)}textosForm()});

/* imágenes elegidas, con miniatura y botón para quitar */
const elegidas={poses:[],fondoimg:[],decos:[]};
function miniaturas(k){
  const caja=$(`.minis[data-de="${k}"]`);caja.querySelectorAll('img').forEach(i=>{if(i.src.startsWith('blob:'))URL.revokeObjectURL(i.src)});caja.replaceChildren();
  elegidas[k].forEach((a,i)=>{const m=el('div','mini'),im=el('img'),b=el('button','','Borrar');im.src=typeof a==='string'?a:URL.createObjectURL(a);im.alt=a.name||'imagen';b.type='button';
    b.onclick=()=>{elegidas[k].splice(i,1);miniaturas(k)};m.append(im);
    if(k!=='fondoimg'){const q=el('button','','Quitar fondo');q.type='button';q.onclick=()=>abrirEditor(k,i);m.append(q)}
    m.append(b);caja.append(m)});
}
for(const k in elegidas)$('#form').elements[k].onchange=e=>{
  const nuevas=[...e.target.files];e.target.value='';
  if(k==='fondoimg'){if(nuevas.length)elegidas[k]=nuevas.slice(0,1)}else elegidas[k].push(...nuevas);
  if(k==='poses'&&elegidas[k].length>4){elegidas[k].length=4;alert('Máximo 4 poses')}
  miniaturas(k);
};
$('#form').onsubmit=async e=>{
  e.preventDefault();const F=e.target.elements,btn=$('#guardarFiltro');
  if(!elegidas.poses.length)return alert('Elige al menos una imagen del personaje');
  btn.disabled=true;
  try{
    const dato=(a,q)=>typeof a==='string'?a:leer(a,q); // texto = imagen ya guardada, File = imagen nueva
    const f={id:editando||'m'+Date.now(),nombre:F.nombre.value.trim()||'Sin nombre',color:F.color.value,frase:F.frase.value.trim(),fondo:F.fondo.value,poses:[]};
    for(const a of elegidas.poses)f.poses.push(await dato(a,F.quitar.checked));
    if(elegidas.fondoimg[0])f.fondo=await dato(elegidas.fondoimg[0]);
    const propias=[];for(const a of elegidas.decos)propias.push(await dato(a,F.quitar.checked));
    f.decos=[...propias,'corazon','estrella','mono','ventana'];
    await tx('readwrite',s=>s.put(f));
    $('#crear').close();pintar();
  }catch(err){alert('No pude guardar el filtro. Prueba con imágenes JPG o PNG más livianas.')}
  btn.disabled=false;
};

/* ---------- editor: quitar fondo dentro de la app ---------- */
let edK=null,edI=null,edG=null,edHist=[],herr='varita',ult=null;
const lienzo=$('#lienzo');
async function abrirEditor(k,i){
  const a=elegidas[k][i];
  try{
    const im=await cargar(typeof a==='string'?a:await leer(a,false));
    lienzo.width=im.width;lienzo.height=im.height;
    edG=lienzo.getContext('2d',{willReadFrequently:true});edG.clearRect(0,0,im.width,im.height);edG.drawImage(im,0,0);
    edK=k;edI=i;edHist=[];elegirHerr('varita');$('#editor').showModal();
  }catch{alert('No pude abrir esa imagen para editarla.')}
}
function elegirHerr(h){
  herr=h;$$('#herr button').forEach(b=>b.classList.toggle('on',b.dataset.h===h));
  $('#tol').parentElement.hidden=$('#conex').parentElement.hidden=h!=='varita';$('#tamano').hidden=h!=='borrador';
  $('#ayudaEd').textContent=h==='varita'?'Toca el color del fondo para quitarlo. Si quedan restos, sube la tolerancia y vuelve a tocar.':'Pasa el dedo por encima para borrar lo que sobre. Sirve para limpiar detalles.';
}
$$('#herr button').forEach(b=>b.onclick=()=>elegirHerr(b.dataset.h));
function guardarHist(){edHist.push(edG.getImageData(0,0,lienzo.width,lienzo.height));if(edHist.length>8)edHist.shift()}
const ptEd=e=>{const r=lienzo.getBoundingClientRect();return{x:Math.min(lienzo.width-1,Math.max(0,Math.floor((e.clientX-r.left)*lienzo.width/r.width))),y:Math.min(lienzo.height-1,Math.max(0,Math.floor((e.clientY-r.top)*lienzo.height/r.height)))}};
function varita(x,y){
  const W=lienzo.width,H=lienzo.height,d=edG.getImageData(0,0,W,H),p=d.data,o=(y*W+x)*4;
  if(p[o+3]<10)return;
  const R=p[o],G=p[o+1],B=p[o+2],umbral=+$('#tol').value*3;
  const dif=n=>{const j=n*4;return Math.abs(p[j]-R)+Math.abs(p[j+1]-G)+Math.abs(p[j+2]-B)};
  const cerca=n=>p[n*4+3]<10||dif(n)<=umbral;
  const quitar=new Uint8Array(W*H);
  if($('#conex').checked){ // solo el fondo que toca el punto elegido
    const pila=[y*W+x];quitar[y*W+x]=1;
    while(pila.length){const n=pila.pop(),px=n%W;
      for(const m of[px>0?n-1:-1,px<W-1?n+1:-1,n>=W?n-W:-1,n<W*(H-1)?n+W:-1])if(m>=0&&!quitar[m]&&cerca(m)){quitar[m]=1;pila.push(m)}}
  }else for(let n=0;n<W*H;n++)if(cerca(n))quitar[n]=1; // ese color en toda la imagen
  const extra=[]; // borra también el borde claro pegado (halo)
  for(let n=0;n<W*H;n++)if(!quitar[n]){const px=n%W;
    if(((px>0&&quitar[n-1])||(px<W-1&&quitar[n+1])||(n>=W&&quitar[n-W])||(n<W*(H-1)&&quitar[n+W]))&&dif(n)<=umbral*1.8)extra.push(n)}
  extra.forEach(n=>quitar[n]=1);
  for(let n=0;n<W*H;n++)if(quitar[n])p[n*4+3]=0;
  edG.putImageData(d,0,0);
}
function trazoBorrar(a,b){
  const r=(+$('#tam').value/100)*Math.max(lienzo.width,lienzo.height)/2;
  edG.save();edG.globalCompositeOperation='destination-out';edG.lineCap=edG.lineJoin='round';edG.lineWidth=2*r;edG.strokeStyle='#000';
  edG.beginPath();edG.moveTo(a.x,a.y);edG.lineTo(b.x+.01,b.y);edG.stroke();edG.restore();
}
lienzo.onpointerdown=e=>{
  if(!edG)return;e.preventDefault();lienzo.setPointerCapture(e.pointerId);const p=ptEd(e);guardarHist();
  if(herr==='varita')varita(p.x,p.y);else{ult=p;trazoBorrar(p,p)}
};
lienzo.onpointermove=e=>{if(herr!=='borrador'||!ult)return;const p=ptEd(e);trazoBorrar(ult,p);ult=p};
lienzo.onpointerup=lienzo.onpointercancel=()=>{ult=null};
$('#deshacer').onclick=()=>{const d=edHist.pop();if(d)edG.putImageData(d,0,0)};
$('#listoEd').onclick=()=>{elegidas[edK][edI]=lienzo.toDataURL('image/png');miniaturas(edK);edG=null;$('#editor').close()};
$('#editor').addEventListener('close',()=>{edG=null});

/* ---------- comunidad: perfil, subir y abrir filtros de otros ---------- */
const SVG_BORRAR='<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';

// reduce una imagen (data URL) para que quepa en la nube
async function reducir(src,max,tipo,q,cuadrado,tope=900000){
  const i=await cargar(src);let m=max;
  for(;;){
    const c=el('canvas'),g=c.getContext('2d');
    if(cuadrado){const s=Math.min(i.width,i.height);c.width=c.height=m;if(tipo==='jpeg'){g.fillStyle='#fff';g.fillRect(0,0,m,m)}g.drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,m,m)}
    else{const k=Math.min(1,m/Math.max(i.width,i.height));c.width=Math.max(1,Math.round(i.width*k));c.height=Math.max(1,Math.round(i.height*k));if(tipo==='jpeg'){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)}g.drawImage(i,0,0,c.width,c.height)}
    const d=c.toDataURL('image/'+tipo,q);
    if(d.length<tope||m<=120)return d;
    m=Math.round(m*.75);
  }
}

let perfil=null,fotoPerfil=null,resolverPerfil=null;
try{perfil=JSON.parse(localStorage.getItem('hp_perfil'))}catch{}
function miniPerfil(){
  const c=$('#miniPerfil');c.replaceChildren();
  if(fotoPerfil){const m=el('div','mini'),im=el('img');im.src=fotoPerfil;im.alt='tu foto';m.append(im);c.append(m)}
}
function pedirPerfil(forzar){
  if(perfil&&!forzar)return Promise.resolve(perfil);
  $('#perfilForm').elements.nombreP.value=perfil?.nombre||'';fotoPerfil=perfil?.foto||null;miniPerfil();
  $('#perfil').showModal();
  return new Promise(ok=>resolverPerfil=ok);
}
$('#perfil').addEventListener('close',()=>{const r=resolverPerfil;resolverPerfil=null;r?.(perfil)});
$('#perfilForm').elements.fotoP.onchange=async e=>{
  const a=e.target.files[0];e.target.value='';if(!a)return;
  try{fotoPerfil=await reducir(await leer(a),160,'jpeg',.85,true);miniPerfil()}catch{alert('No pude leer esa foto. Prueba con otra.')}
};
$('#perfilForm').onsubmit=e=>{
  e.preventDefault();
  if(!fotoPerfil)return alert('Elige una foto de perfil');
  perfil={nombre:e.target.elements.nombreP.value.trim().slice(0,20),foto:fotoPerfil};
  try{localStorage.setItem('hp_perfil',JSON.stringify(perfil))}catch{}
  $('#perfil').close();pintar();
};
$('#miPerfil').onclick=()=>pedirPerfil(true);

let resolverDesc=null,descOk=null;
function pedirDescripcion(f,p){
  $('#subirNombre').textContent='"'+f.nombre+'" se subirá como @'+p.nombre+' y se publicará cuando sea aprobado.';
  $('#subirForm').elements.desc.value='';$('#subirD').showModal();
  return new Promise(ok=>resolverDesc=ok);
}
$('#subirD').addEventListener('close',()=>{const r=resolverDesc,d=descOk;resolverDesc=null;descOk=null;r?.(d)});
$('#subirForm').onsubmit=e=>{e.preventDefault();descOk=e.target.elements.desc.value.trim().slice(0,140);$('#subirD').close()};
async function subir(f){
  const N=window.nube;
  if(!N?.listo)return alert('La comunidad aún no está configurada.');
  const p=await pedirPerfil();if(!p)return;
  const d=await pedirDescripcion(f,p);if(d===null)return;
  document.body.style.cursor='progress';
  try{await N.subir(f,p,d);alert('¡Listo! Tu filtro quedó en revisión y aparecerá en Comunidad cuando sea aprobado.')}
  catch(e){alert('No pude subirlo ('+(e.code||e.message||'error')+'). Revisa tu conexión e inténtalo de nuevo.')}
  document.body.style.cursor='';
}

async function cargarComunidad(){
  if(!window.nube?.listo)return pintar();
  cargandoCom=true;pintar();
  try{comunidad=await window.nube.listar()}catch(e){comunidad=[];alert('No pude cargar la comunidad ('+(e.code||'error')+').')}
  cargandoCom=false;pintar();
}
async function abrirNube(f){
  document.body.style.cursor='progress';
  try{
    if(!f._lleno){
      const im=await window.nube.imgs(f.id),poses=[],propias=[];
      for(let i=0;i<(f.npos||0);i++)if(im['p'+i])poses.push(im['p'+i]);
      for(let i=0;i<(f.ndec||0);i++)if(im['d'+i])propias.push(im['d'+i]);
      if(!poses.length)throw new Error('sin imágenes');
      f.poses=poses;f.decos=[...propias,'corazon','estrella','mono','ventana'];
      if(f.fondo==='img')f.fondo=im.f||'cuadros';
      f._lleno=1;
    }
    await abrir(f);
  }catch(e){alert('No pude abrir este filtro. Revisa tu conexión.')}
  document.body.style.cursor='';
}
function barraComu(){
  if(perfil){$('#perfilFoto').src=perfil.foto;$('#perfilNombre').textContent=perfil.nombre}
  const b=$('#adminBtn');b.hidden=location.hash!=='#admin';b.textContent=window.nube?.esAdmin?'Salir de admin':'Entrar como admin';
}
function textoVacio(q,fallo){
  if(q)return 'No encontré ese nombre';
  if(tab==='comunidad')return !window.nube?.listo?'La comunidad aún no está configurada.':cargandoCom?'Cargando…':'Aún no hay filtros en la comunidad. ¡Sube el primero!';
  if(tab==='mios'&&fallo)return 'No pude leer tus filtros guardados. Sal del modo incógnito o revisa que el navegador permita guardar datos.';
  return 'Aún no hay filtros. ¡Crea el primero!';
}
$('#adminBtn').onclick=()=>{if(window.nube?.esAdmin)window.nube.salir();else $('#adminD').showModal()};
$('#adminForm').onsubmit=async e=>{
  e.preventDefault();const F=e.target.elements;
  try{await window.nube.entrar(F.correo.value.trim(),F.clave.value);F.clave.value='';$('#adminD').close()}
  catch(err){alert('No pude entrar: '+(err.message||err.code))}
};
addEventListener('nube-auth',()=>{if(tab==='comunidad')cargarComunidad();else pintar()});
addEventListener('hashchange',()=>{if(tab==='comunidad')barraComu()});

/* ---------- stickers propios dibujados con código ---------- */
function sticker(tipo){
  const c=el('canvas');c.width=tipo==='ventana'?360:200;c.height=200;const g=c.getContext('2d');
  g.lineWidth=10;g.strokeStyle='#fff';g.lineJoin='round';
  const forma=(color,fn)=>{g.beginPath();fn();g.closePath();g.fillStyle=color;g.stroke();g.fill()};
  const corazon=(x,y,s,color)=>forma(color,()=>{g.moveTo(x,y+s*.8);g.bezierCurveTo(x-s*1.4,y-s*.1,x-s*.6,y-s,x,y-s*.35);g.bezierCurveTo(x+s*.6,y-s,x+s*1.4,y-s*.1,x,y+s*.8)});
  if(tipo==='corazon')corazon(100,100,90,'#bfe3e6');
  if(tipo==='estrella')forma('#d9cdb4',()=>{for(let i=0;i<10;i++){const r=i%2?42:90,a=i*Math.PI/5-Math.PI/2;g.lineTo(100+r*Math.cos(a),105+r*Math.sin(a))}});
  if(tipo==='mono'){for(const s of[-1,1]){forma('#e8e4da',()=>{g.moveTo(100,95);g.quadraticCurveTo(100+s*100,20,100+s*85,105);g.quadraticCurveTo(100+s*80,150,100,105)});forma('#9fb7c4',()=>{g.moveTo(100,105);g.lineTo(100+s*55,180);g.lineTo(100+s*18,170)})}forma('#9fb7c4',()=>g.arc(100,100,22,0,7))}
  if(tipo==='ventana'){g.fillStyle='#eef1f3';g.fillRect(8,28,344,144);g.fillStyle='#3a3d45';g.fillRect(8,28,344,38);g.strokeStyle='#8d939e';g.strokeRect(8,28,344,144);
    g.fillStyle='#d9cdb4';g.font="24px 'JetBrains Mono',monospace";g.fillText('● ● ●',22,56);g.fillText('×',318,56);g.textAlign='center';g.font="38px 'JetBrains Mono',monospace";g.fillText('だいすき',180,130)}
  return c;
}

/* ---------- cámara ---------- */
const video=el('video');video.muted=true;video.playsInline=true;video.setAttribute('playsinline','');
video.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';document.body.append(video);
const vista=$('#vista'),ctx=vista.getContext('2d');
let filtro,poses=[],ip=0,capas=[],tomas=[],total=4,espera=0,lado='user',flujo,anim,sesion=0,pedido=0,ocupado=false,sel=null;

async function abrir(f){
  const s=++sesion;
  try{poses=await Promise.all(f.poses.map(cargar))}catch{return alert('No encontré las imágenes de este filtro.')}
  if(s!==sesion)return;
  filtro=f;ip=0;tomas=[];ocupado=false;
  const p=poses[0],h=620,w=h*p.width/p.height;
  capas=[{img:p,personaje:true,x:960-Math.min(w,460)/2,y:720-Math.min(w,460)*p.height/p.width/2,w:Math.min(w,460)}];sel=capas[0];
  document.documentElement.style.setProperty('--tema',f.color);
  $('#nombre').textContent='~/'+f.nombre;
  const fila=$('#decos');fila.replaceChildren();
  for(const d of f.decos||[]){
    let img;try{img=/^(corazon|estrella|mono|ventana)$/.test(d)?sticker(d):await cargar(d)}catch{continue}
    const b=el('button'),m=el('canvas'),k=80/Math.max(img.width,img.height);m.width=img.width*k;m.height=img.height*k;m.getContext('2d').drawImage(img,0,0,m.width,m.height);b.append(m);
    b.onclick=()=>{capas.push({img,x:180+Math.random()*200,y:150+Math.random()*100,w:d==='ventana'?300:170});sel=capas[capas.length-1]};fila.append(b);
  }
  const x=el('button');x.innerHTML='<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';x.title=x.ariaLabel='quitar stickers';x.onclick=()=>capas=capas.filter(c=>c.personaje);fila.append(x);
  $('#inicio').hidden=true;$('#camara').hidden=false;scrollTo(0,0);estado();dibujar();encender();
}
function apagar(){pedido++;flujo?.getTracks().forEach(t=>t.stop());flujo=null;video.srcObject=null}
async function encender(){
  apagar();const n=pedido;$('#aviso').textContent='Pidiendo permiso de cámara…';$('#disparo').disabled=true;
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:lado,width:{ideal:1280},height:{ideal:960}},audio:false});
    if(n!==pedido)return s.getTracks().forEach(t=>t.stop());
    flujo=s;video.srcObject=s;await video.play();$('#aviso').textContent='';$('#disparo').disabled=false;
  }catch{if(n===pedido)$('#aviso').textContent='No pude usar la cámara. Revisa el permiso en tu navegador y vuelve a abrir el filtro.'}
}
function escena(marco){
  ctx.fillStyle='#1b1d22';ctx.fillRect(0,0,960,720);
  const W=video.videoWidth,H=video.videoHeight;
  if(W){const k=Math.max(960/W,720/H);ctx.save();if(lado==='user'){ctx.translate(960,0);ctx.scale(-1,1)}ctx.drawImage(video,(960-W*k)/2,(720-H*k)/2,W*k,H*k);ctx.restore()}
  for(const c of capas){const h=c.w*c.img.height/c.img.width;ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.r||0);ctx.drawImage(c.img,-c.w/2,-h/2,c.w,h);
    if(marco&&c===sel&&capas.length>1){ctx.setLineDash([10,8]);ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.strokeRect(-c.w/2,-h/2,c.w,h)}ctx.restore()}
}
function dibujar(){cancelAnimationFrame(anim);(function r(){escena(true);anim=requestAnimationFrame(r)})()}
function salir(){sesion++;apagar();cancelAnimationFrame(anim);$('#cuenta').textContent='';$('#camara').hidden=true;$('#inicio').hidden=false}
$('#salir').onclick=salir;
$('#girar').onclick=()=>{if(ocupado)return;lado=lado==='user'?'environment':'user';encender()};
function ponerPose(i){ip=i%poses.length;const c=capas.find(c=>c.personaje);if(c)c.img=poses[ip]}
$('#pose').onclick=()=>ponerPose(ip+1);

/* mover y pellizcar */
const dedos=new Map();let activa=null;
const punto=e=>{const r=vista.getBoundingClientRect();return{x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*720/r.height}};
vista.onpointerdown=e=>{const p=punto(e);vista.setPointerCapture(e.pointerId);
  if(!dedos.size){activa=[...capas].reverse().find(c=>{const dx=p.x-c.x,dy=p.y-c.y,k=Math.cos(c.r||0),s=Math.sin(c.r||0),lx=dx*k+dy*s,ly=-dx*s+dy*k;return Math.abs(lx)<c.w/2&&Math.abs(ly)<c.w*c.img.height/c.img.width/2})||null;if(activa)sel=activa}
  dedos.set(e.pointerId,p)};
vista.onpointermove=e=>{if(!dedos.has(e.pointerId)||!activa)return;const antes=dedos.get(e.pointerId),p=punto(e);
  if(dedos.size===1){activa.x+=p.x-antes.x;activa.y+=p.y-antes.y}
  else{const o=[...dedos].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(antes.x-o.x,antes.y-o.y),b=Math.hypot(p.x-o.x,p.y-o.y);if(a>10){activa.w=Math.min(1400,Math.max(60,activa.w*b/a));let g=Math.atan2(p.y-o.y,p.x-o.x)-Math.atan2(antes.y-o.y,antes.x-o.x);if(g>Math.PI)g-=2*Math.PI;if(g<-Math.PI)g+=2*Math.PI;activa.r=(activa.r||0)+g}}
  dedos.set(e.pointerId,p)};
vista.onpointerup=vista.onpointercancel=e=>dedos.delete(e.pointerId);
vista.onwheel=e=>{e.preventDefault();const c=capas.includes(sel)?sel:capas[capas.length-1];if(!c)return;if(e.shiftKey)c.r=(c.r||0)+(e.deltaY<0?-.1:.1);else c.w=Math.min(1400,Math.max(60,c.w*(e.deltaY<0?1.06:.94)))};
$$('#giro button').forEach(b=>b.onclick=()=>{const c=capas.includes(sel)?sel:capas.find(c=>c.personaje);if(!c)return;c.r=b.dataset.g==='0'?0:(c.r||0)+(+b.dataset.g)*Math.PI/180});

/* sonido: usa sonido.mp3 si lo subes; si no, hace un "clic" generado */
let audio,propio;
const mp3=fetch('sonido.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
function activarSonido(){
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!audio){audio=new A();mp3.then(d=>d&&audio.decodeAudioData(d,b=>propio=b,()=>{}))}
  audio.resume();
}
function sonar(){
  if(!audio)return;const f=audio.createBufferSource();
  if(propio)f.buffer=propio;
  else{const n=audio.sampleRate*.16,b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++){const t=i/audio.sampleRate,g=t<.09?t:t-.09;d[i]=(Math.random()*2-1)*Math.exp(-g*90)*.5}f.buffer=b}
  f.connect(audio.destination);f.start();
}

/* tiempo y modo */
function elegir(sel,fn){$$(sel+' button').forEach(b=>b.onclick=()=>{if(ocupado)return;$$(sel+' button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset)})}
elegir('#tiempos',d=>espera=+d.t);
elegir('#modos',d=>{total=+d.n;tomas=[];estado()});
function estado(){$('#contador').textContent=total===1?'Modo: 1 foto':`Foto ${tomas.length+1} de ${total}`}
const pausa=ms=>new Promise(r=>setTimeout(r,ms));
$('#disparo').onclick=async()=>{
  if(ocupado||!video.videoWidth)return;ocupado=true;activarSonido();const s=sesion;$('#disparo').disabled=true;
  for(let n=espera;n>0;n--){$('#cuenta').textContent=n;await pausa(1000);if(s!==sesion)return}
  $('#cuenta').textContent='';sonar();$('#flash').classList.remove('on');void $('#flash').offsetWidth;$('#flash').classList.add('on');
  escena();const c=el('canvas');c.width=960;c.height=720;c.getContext('2d').drawImage(vista,0,0);tomas.push(c);
  if(tomas.length>=total){await armar();tomas=[];ponerPose(0)}else ponerPose(ip+1);
  if(s!==sesion)return;estado();ocupado=false;$('#disparo').disabled=!flujo;
};

/* ---------- armar la tira ---------- */
let archivo;
async function fondo(g,W,H){
  const t=filtro.fondo,col=filtro.color;g.fillStyle=col;g.fillRect(0,0,W,H);
  if(t.startsWith('data:')||t.includes('.')){try{const i=await cargar(t),k=Math.max(W/i.width,H/i.height);g.drawImage(i,(W-i.width*k)/2,(H-i.height*k)/2,i.width*k,i.height*k)}catch{}return}
  if(t==='liso')return;
  g.fillStyle='rgba(255,255,255,.55)';
  for(let y=0,f=0;y<H;y+=40,f++)for(let x=0,n=0;x<W;x+=40,n++){
    if(t==='cuadros'){if((n+f)%2)g.fillRect(x,y,40,40)}
    else if(t==='lunares'){g.beginPath();g.arc(x+(f%2?20:0),y+20,7,0,7);g.fill()}
    else if((n+f)%2){g.font='26px sans-serif';g.fillText('♥',x+8,y+30)}
  }
}
async function armar(){
  const c=el('canvas'),n=tomas.length;c.width=640;c.height=36+n*(435+18)+120;const g=c.getContext('2d');
  await fondo(g,c.width,c.height);
  tomas.forEach((t,i)=>{const y=36+i*453;g.fillStyle='#fff';g.beginPath();g.roundRect?g.roundRect(30,y,580,435,22):g.rect(30,y,580,435);g.fill();g.drawImage(t,40,y+10,560,415)});
  const y=c.height-92;g.fillStyle='rgba(255,255,255,.88)';g.fillRect(90,y,460,66);g.fillStyle='#1b1d22';g.textAlign='center';
  g.font="28px 'JetBrains Mono',monospace";g.fillText(filtro.nombre+'  /  '+(filtro.frase||'ほしピク'),320,y+43,440);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  archivo=new File([blob],'hoshipiku-'+Date.now()+'.png',{type:'image/png'});
  URL.revokeObjectURL($('#final').src);$('#final').src=URL.createObjectURL(blob);$('#aviso-desc').hidden=true;$('#resultado').showModal();
}
function bajar(file){ // descarga directa (funciona en Android y escritorio)
  const l=el('a'),u=URL.createObjectURL(file);l.href=u;l.download=file.name;l.style.display='none';document.body.append(l);l.click();
  setTimeout(()=>{l.remove();URL.revokeObjectURL(u)},4000);
}
const esIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(esIOS)$('#guardar').lastChild.textContent='Guardar en Fotos';
$('#guardar').onclick=async()=>{
  if(!archivo)return;const m=$('#aviso-desc');m.hidden=false;
  if(esIOS){ // en iPhone la única vía a la galería es el menú de compartir → "Guardar imagen"
    if(navigator.canShare?.({files:[archivo]})){
      m.textContent='En el menú que aparece, elige “Guardar imagen” para que quede en Fotos.';
      try{await navigator.share({files:[archivo]});m.textContent='✓ Si elegiste “Guardar imagen”, la foto ya está en tu galería.'}
      catch(e){if(e.name==='AbortError')m.hidden=true}
      return;
    }
    m.textContent='Mantén presionada la foto de arriba y elige “Guardar en Fotos”.';return;
  }
  bajar(archivo); // Android y computador: descarga directa
  m.textContent='✓ Foto descargada. Búscala en tu galería (álbum Descargas) o en la carpeta Descargas.';
};
$('#compartirFoto').onclick=async()=>{
  if(!archivo)return;
  if(navigator.canShare?.({files:[archivo]})){try{await navigator.share({files:[archivo],title:'ほしピク'});return}catch(e){if(e.name==='AbortError')return}}
  bajar(archivo);alert('Tu navegador no permite compartir directo; descargué la foto para que la compartas desde tu galería.');
};
$('#resultado').addEventListener('close',()=>{$('#aviso-desc').hidden=true});
$('#resultado').addEventListener('show',()=>{});
document.addEventListener('visibilitychange',()=>{if($('#camara').hidden)return;if(document.hidden)apagar();else encender()});

/* ---------- arranque ---------- */
const posters=$('#carga .posters');
for(let c=0;c<3;c++){const col=el('div');for(let r=0;r<2;r++)for(let i=0;i<5;i++){const im=el('img');im.src=`poster-${(i+c*2)%5+1}.jpg`;im.alt='';col.append(im)}posters.append(col)}
const cod=$('#codigo'),cg=cod.getContext('2d');cod.width=innerWidth;cod.height=innerHeight;
const letras='01<>{}/=;#$ほしピクアイウエオ',gotas=Array.from({length:Math.ceil(cod.width/16)},()=>Math.random()*-40);
const lluvia=setInterval(()=>{cg.globalCompositeOperation='destination-out';cg.fillStyle='rgba(0,0,0,.22)';cg.fillRect(0,0,cod.width,cod.height);
  cg.globalCompositeOperation='source-over';cg.fillStyle='#cfeff0';cg.font='13px monospace';
  gotas.forEach((y,i)=>{cg.fillText(letras[Math.random()*letras.length|0],i*16,y*16);gotas[i]=y*16>cod.height&&Math.random()>.9?0:y+1})},45);
let cerrado=false;const quitar=()=>{if(cerrado)return;cerrado=true;$('#carga').classList.add('fuera');setTimeout(()=>{clearInterval(lluvia);posters.replaceChildren()},700)};
$('#carga').onclick=quitar;
const reloj=()=>{const d=new Date();const h=d.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});$('#hora').textContent=$('#grande').textContent=h;$('#fecha').textContent=d.toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short'})};reloj();setInterval(reloj,10000);
fetch('filtros.json').then(r=>r.json()).then(j=>publicos=j).catch(()=>{}).finally(()=>{pintar();setTimeout(quitar,3200)});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
