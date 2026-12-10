// firebase-sync.js — Login con correo + grupo con código de invitación + sincronización en Firestore.
// Módulo ES sin build: funciona en GitHub Pages / Vercel tal cual.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,updateProfile}
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,collection,doc,getDoc,setDoc,updateDoc,deleteDoc,onSnapshot,serverTimestamp}
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {firebaseConfig} from './firebase-config.js';

const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);

/* ---------- utilidades ---------- */
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 símbolos, sin I/O/0/1
const genCode=()=>{const a=new Uint8Array(8);crypto.getRandomValues(a);return[...a].map(x=>ALPHA[x%32]).join('')};
const fmtCode=c=>c.slice(0,4)+'-'+c.slice(4);
const normCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const ERR={
 'auth/invalid-email':'El correo no es válido.','auth/missing-password':'Escribe tu contraseña.',
 'auth/weak-password':'La contraseña debe tener al menos 6 caracteres.','auth/email-already-in-use':'Ese correo ya tiene cuenta. Usa “Ingresar”.',
 'auth/invalid-credential':'Correo o contraseña incorrectos.','auth/user-not-found':'Correo o contraseña incorrectos.','auth/wrong-password':'Correo o contraseña incorrectos.',
 'auth/too-many-requests':'Demasiados intentos. Espera unos minutos.','auth/network-request-failed':'Sin conexión a internet.',
 'auth/unauthorized-domain':'Este dominio no está autorizado en Firebase (Authentication → Settings → Authorized domains).',
 'permission-denied':'No tienes permiso. Revisa el código de invitación.'};
const msg=e=>ERR[e&&e.code]||(e&&e.message)||'Ocurrió un error.';
function el(tag,attrs={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else e.setAttribute(k,v)}kids.flat().forEach(k=>e.append(k));return e}

/* ---------- estilos (tema negro + rosa empolvado) ---------- */
const css=`
#cl-ov{position:fixed;inset:0;z-index:1000;display:none;place-items:center;padding:16px;background:radial-gradient(900px 420px at 50% -80px,rgba(217,170,180,.16),transparent),#0a0a0b;font:15px/1.5 Inter,system-ui,sans-serif;color:#f4ede9}
#cl-ov.on{display:grid}
.cl-card{width:min(420px,100%);background:#141415;border:1px solid #2b2728;border-radius:20px;padding:26px;box-shadow:0 20px 50px -20px #000}
.cl-card h1{margin:0 0 4px;font:italic 500 34px/1.1 'Cormorant Garamond',Georgia,serif;color:#d9aab4;text-align:center}
.cl-card p{margin:0 0 16px;color:#9a8f8b;text-align:center;font-size:13px}
.cl-card input{width:100%;margin:0 0 10px;padding:11px 12px;border-radius:12px;border:1px solid #2b2728;background:#0f0f10;color:#f4ede9;font:inherit}
.cl-card input:focus{outline:0;border-color:#b98593}
.cl-btn{width:100%;padding:11px;border:0;border-radius:12px;background:#d9aab4;color:#1a1214;font:600 14px Inter,sans-serif;cursor:pointer;margin-top:2px}
.cl-btn:disabled{opacity:.5}
.cl-btn.g{background:none;color:#d9aab4;border:1px solid rgba(217,170,180,.35)}
.cl-link{background:none;border:0;color:#9a8f8b;cursor:pointer;font:13px Inter,sans-serif;margin-top:10px;width:100%;text-decoration:underline}
.cl-err{color:#e5918a;font-size:13px;min-height:18px;margin:4px 0;text-align:center}
.cl-sep{display:flex;align-items:center;gap:10px;color:#6d6462;font-size:12px;margin:16px 0}
.cl-sep:before,.cl-sep:after{content:"";flex:1;height:1px;background:#2b2728}
#cl-fab{position:fixed;left:14px;bottom:14px;z-index:900;border:1px solid #2b2728;background:#141415;color:#d9aab4;border-radius:99px;padding:8px 14px;font:500 13px Inter,sans-serif;cursor:pointer;display:none}
#cl-panel{position:fixed;left:14px;bottom:56px;z-index:900;width:min(320px,92vw);background:#141415;border:1px solid #2b2728;border-radius:18px;padding:16px;color:#f4ede9;font:14px/1.5 Inter,sans-serif;display:none}
#cl-panel b.code{display:block;font:600 26px 'Cormorant Garamond',serif;letter-spacing:.12em;color:#d9aab4;margin:4px 0 8px}
#cl-panel .m{color:#9a8f8b;font-size:12px}`;
document.head.append(el('style',{},css));

/* ---------- API principal ---------- */
export function startCloud({getState,setState,onStatus=()=>{},onSignOut=()=>{}}){
 let gid=null,role=null,gdata=null,unsub=null,timer=null,lastJson='',me=null;
 const ov=el('div',{id:'cl-ov'}),fab=el('button',{id:'cl-fab'},'👤 Cuenta'),panel=el('div',{id:'cl-panel'});
 document.body.append(ov,fab,panel);
 fab.onclick=()=>{panel.style.display=panel.style.display==='block'?'none':'block';if(panel.style.display==='block')drawPanel()};
 const stateRef=()=>doc(db,'groups',gid,'data','state');

 /* --- pantallas --- */
 function screen(...kids){ov.replaceChildren(el('div',{class:'cl-card'},...kids));ov.classList.add('on');fab.style.display='none';panel.style.display='none'}
 function loginScreen(mode='in'){
  const err=el('div',{class:'cl-err'}),email=el('input',{type:'email',placeholder:'Correo',autocomplete:'email'}),
   pass=el('input',{type:'password',placeholder:'Contraseña (mínimo 6 caracteres)',autocomplete:mode==='in'?'current-password':'new-password'}),
   name=el('input',{type:'text',placeholder:'Tu nombre',autocomplete:'name'});
  const go=el('button',{class:'cl-btn'},mode==='in'?'Ingresar':'Crear cuenta');
  go.onclick=async()=>{err.textContent='';go.disabled=true;try{
    if(mode==='in')await signInWithEmailAndPassword(auth,email.value.trim(),pass.value);
    else{const c=await createUserWithEmailAndPassword(auth,email.value.trim(),pass.value);if(name.value.trim())await updateProfile(c.user,{displayName:name.value.trim()})}
   }catch(e){err.textContent=msg(e)}go.disabled=false};
  const toggle=el('button',{class:'cl-link'},mode==='in'?'¿No tienes cuenta? Crear una':'¿Ya tienes cuenta? Ingresar');toggle.onclick=()=>loginScreen(mode==='in'?'up':'in');
  const reset=el('button',{class:'cl-link'},'Olvidé mi contraseña');
  reset.onclick=async()=>{if(!email.value.trim()){err.textContent='Escribe tu correo arriba y vuelve a pulsar.';return}
   try{await sendPasswordResetEmail(auth,email.value.trim());err.style.color='#9cc2a2';err.textContent='Te enviamos un correo para restablecerla.'}catch(e){err.textContent=msg(e)}};
  screen(el('h1',{},'Mi Matrimonio'),el('p',{},mode==='in'?'Ingresa con tu cuenta':'Crea tu cuenta personal'),mode==='up'?name:'',email,pass,err,go,toggle,mode==='in'?reset:'')}
 function groupScreen(user){
  const err=el('div',{class:'cl-err'}),gname=el('input',{type:'text',placeholder:'Nombre del matrimonio (ej: Ana & Pedro)'}),code=el('input',{type:'text',placeholder:'Código de invitación (XXXX-XXXX)',autocapitalize:'characters'});
  const mk=el('button',{class:'cl-btn'},'Crear grupo (soy la administradora)'),jn=el('button',{class:'cl-btn g'},'Unirme con código'),out=el('button',{class:'cl-link'},'Salir de '+(user.email||'la cuenta'));
  mk.onclick=async()=>{err.textContent='';if(!gname.value.trim()){err.textContent='Escribe un nombre para el grupo.';return}mk.disabled=true;try{const id=await createGroup(user,gname.value.trim());await enter(user,id)}catch(e){err.textContent=msg(e)}mk.disabled=false};
  jn.onclick=async()=>{err.textContent='';jn.disabled=true;try{const id=await joinGroup(user,code.value);await enter(user,id)}catch(e){err.textContent=msg(e)}jn.disabled=false};
  out.onclick=()=>signOut(auth);
  screen(el('h1',{},'Tu grupo'),el('p',{},'Crea el grupo de la boda o únete con el código que te enviaron'),gname,mk,el('div',{class:'cl-sep'},'o'),code,jn,err,out)}

 /* --- grupo --- */
 async function createGroup(user,name){
  const g=doc(collection(db,'groups')),id=g.id,code=genCode();
  await setDoc(g,{name,ownerUid:user.uid,code,createdAt:serverTimestamp()});
  await setDoc(doc(db,'groups',id,'members',user.uid),{role:'owner',email:user.email,joinedAt:serverTimestamp()});
  await setDoc(doc(db,'invites',code),{groupId:id});
  await setDoc(doc(db,'users',user.uid),{groupId:id,email:user.email});
  return id}
 async function joinGroup(user,raw){
  const code=normCode(raw);if(code.length!==8)throw{message:'El código debe tener 8 caracteres.'};
  const inv=await getDoc(doc(db,'invites',code));if(!inv.exists())throw{message:'Código no válido.'};
  const id=inv.data().groupId;
  await setDoc(doc(db,'groups',id,'members',user.uid),{role:'member',code,email:user.email,joinedAt:serverTimestamp()});
  await setDoc(doc(db,'users',user.uid),{groupId:id,email:user.email});
  return id}
 async function regenerate(){
  const old=gdata.code,n=genCode();
  await setDoc(doc(db,'invites',n),{groupId:gid});
  await updateDoc(doc(db,'groups',gid),{code:n});
  await deleteDoc(doc(db,'invites',old));gdata.code=n;drawPanel()}

 async function enter(user,id){
  try{
   const m=await getDoc(doc(db,'groups',id,'members',user.uid));if(!m.exists())throw 0;role=m.data().role;
   gdata=(await getDoc(doc(db,'groups',id))).data();gid=id;
  }catch(e){await deleteDoc(doc(db,'users',user.uid)).catch(()=>{});groupScreen(user);return}
  ov.classList.remove('on');fab.style.display='block';
  if(unsub)unsub();
  unsub=onSnapshot(stateRef(),snap=>{
   if(snap.metadata.hasPendingWrites)return;
   if(snap.exists()){const j=snap.data().json;onStatus('Sincronizado ✓');if(j!==lastJson){lastJson=j;try{setState(JSON.parse(j))}catch(e){}}}
   else if(role==='owner'){lastJson='';save(true);onStatus('Sincronizado ✓')}
  },e=>onStatus(e.code==='permission-denied'?'Sin permiso':'Sin conexión'))}
 function save(now){
  if(!gid)return;clearTimeout(timer);
  const run=async()=>{const j=JSON.stringify(getState());if(j===lastJson)return;lastJson=j;
   try{await setDoc(stateRef(),{json:j,by:me.uid,updatedAt:serverTimestamp()});onStatus('Sincronizado ✓')}catch(e){onStatus('Error al guardar')}};
  now?run():timer=setTimeout(run,700)}
 function stop(){if(unsub)unsub();unsub=null;gid=null;role=null;gdata=null;lastJson=''}

 /* --- panel de cuenta --- */
 function drawPanel(){
  if(!gdata)return;
  const kids=[el('div',{class:'m'},me.email+' · '+(role==='owner'?'administradora':'miembro')),el('div',{},gdata.name),
   el('div',{class:'m',style:'margin-top:10px'},'Código de invitación'),el('b',{class:'code'},fmtCode(gdata.code))];
  const cp=el('button',{class:'cl-btn g',style:'margin-bottom:8px'},'Copiar código');
  cp.onclick=async()=>{try{await navigator.clipboard.writeText(fmtCode(gdata.code));cp.textContent='¡Copiado!'}catch(e){cp.textContent=fmtCode(gdata.code)}};
  kids.push(cp);
  if(role==='owner'){const rg=el('button',{class:'cl-btn g',style:'margin-bottom:8px'},'Generar código nuevo');rg.onclick=async()=>{rg.disabled=true;try{await regenerate()}catch(e){rg.textContent=msg(e)}};kids.push(rg)}
  const so=el('button',{class:'cl-btn'},'Cerrar sesión');so.onclick=async()=>{await signOut(auth);try{onSignOut()}catch(e){}};kids.push(so);
  panel.replaceChildren(...kids)}

 onAuthStateChanged(auth,async user=>{
  me=user;stop();
  if(!user){panel.style.display='none';loginScreen('in');return}
  try{const u=await getDoc(doc(db,'users',user.uid));if(u.exists()&&u.data().groupId)await enter(user,u.data().groupId);else groupScreen(user)}
  catch(e){groupScreen(user)}});

 return{save:()=>save(false),signOut:()=>signOut(auth),openPanel:()=>{fab.click()}}}
