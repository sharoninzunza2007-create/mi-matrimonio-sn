const KEY='matrimonio-v1';
const CATS=['Lugar','Banquete','Fotografía y video','Música','Vestuario','Flores y decoración','Iglesia / ceremonia','Papelería','Transporte','Otros'];
const MENUS=['Plato Normal adulto','Jóvenes y Adolescentes','Plato Infantil'];
const KINDS=['Postre','Torta','Entrada','Bebida','Otro'];
const CHECK0=[['Definir fecha y presupuesto',12],['Reservar lugar de ceremonia',11],['Reservar lugar de recepción',11],['Armar lista de invitados',10],['Contratar fotógrafo y video',9],['Contratar banquetera',9],['Contratar música / DJ',8],['Elegir vestido y traje',7],['Encargar invitaciones',5],['Enviar invitaciones',4],['Prueba de menú',3],['Confirmar asistencia (RSVP)',2],['Plan de mesas',1],['Ensayo de ceremonia',0.2]];
const CRONO0=[['10:00','Peinado y maquillaje'],['13:00','Sesión de fotos'],['16:00','Llegada de invitados'],['16:30','Ceremonia'],['18:00','Cóctel de bienvenida'],['19:30','Cena'],['21:00','Vals y baile'],['22:00','Torta'],['23:00','Fiesta'],['03:00','Cierre']];
let TAB='resumen',FG='todos',FA='todos',FQ='';
const GROUPS=['Familia novia','Familia novio','Amigos','Iglesia','Trabajo'];
const MICON={'Plato Normal adulto':'🍽️','Jóvenes y Adolescentes':'🍕','Plato Infantil':'🧒'};
const ST={si:'Confirmó',pen:'Pendiente',no:'No asiste'};
const grupos=()=>[...new Set([...GROUPS,...S.inv.map(i=>i.g).filter(Boolean)])];
const ini=n=>n.trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
let S=load();
function blank(){return{cfg:{nombres:'',fecha:'',lugar:'',presupuesto:0,msg:''},inv:[],gas:[],chk:CHECK0.map(([t,m],i)=>({id:i+1,t,done:false,m})),prov:[],mesas:[],crono:[],carta:{platos:{},extras:[]},plano:{items:[],pos:{},rad:{},dm:{},rot:{},lk:{},mw:20,nm:'seat',bg:'',bgo:.6}}}
function migrate(o){const b=blank();o=o||b;for(const k in b)if(o[k]===undefined)o[k]=b[k];o.inv.forEach(i=>{if(!i.menu)i.menu='Normal'});if(!o.carta.platos)o.carta.platos={};if(!o.carta.extras)o.carta.extras=[];if(!o.plano.items)o.plano.items=[];if(!o.plano.pos)o.plano.pos={};if(!o.plano.rad)o.plano.rad={};if(!o.plano.mw)o.plano.mw=20;if(!o.plano.dm)o.plano.dm={};if(!o.plano.rot)o.plano.rot={};if(!o.plano.lk)o.plano.lk={};if(o.plano.bg===undefined)o.plano.bg='';if(!o.plano.nm)o.plano.nm='seat';return o}
function load(){try{const r=localStorage.getItem(KEY);if(r)return migrate(JSON.parse(r))}catch(e){}return blank()}
let docRef=null,syncT=null,lastJson='';
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  if(window.cloud)window.cloud.save();
  if(docRef){clearTimeout(syncT);syncT=setTimeout(async()=>{const j=JSON.stringify(S);if(j===lastJson)return;lastJson=j;try{await docRef.set({json:j})}catch(e){setSync('Error al sincronizar')}},700)}}
function setSync(t){$('#hSync').textContent=t}
async function initDb(){
  try{const db=await claude.use('db');if(!db)return;docRef=db.doc('boda/estado');
   const to=setTimeout(()=>setSync('Solo en este dispositivo'),10000);
   docRef.onSnapshot(snap=>{clearTimeout(to);const fc=snap.metadata&&snap.metadata.fromCache;
     if(snap.exists){try{const o=migrate(JSON.parse(snap.data().json));const j=JSON.stringify(o);if(j!==JSON.stringify(S)){S=o;lastJson=j;try{localStorage.setItem(KEY,j)}catch(e){}rerenderKeep()}else lastJson=j;setSync('Compartido ✓')}catch(e){}}
     else if(!fc){setSync('Compartido ✓');save()}
   },()=>setSync('Solo en este dispositivo'))
  }catch(e){}
}
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clp=n=>'$'+Math.round(n||0).toLocaleString('es-CL');
let _u=0;const uid=()=>Date.now()*100+(_u=(_u+1)%100);
const dias=()=>S.cfg.fecha?Math.ceil((new Date(S.cfg.fecha+'T00:00:00')-new Date().setHours(0,0,0,0))/864e5):null;
function chkDate(c){if(!S.cfg.fecha)return null;const d=new Date(S.cfg.fecha+'T00:00:00');d.setDate(d.getDate()-Math.round(c.m*30.4));return d}
function fmt(d){return d?d.toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'}):''}
const party=i=>1+(+i.acomp||0);
const kidsOf=i=>i.menu==='Infantil'?party(i):Math.min(+i.ninos||0,party(i));
function menuSplit(i){const e=ages(i);return{[MENUS[0]]:e.a,[MENUS[1]]:e.j+e.t,[MENUS[2]]:e.n}}
const menuN=(m,rs)=>S.inv.filter(i=>rs.includes(i.rsvp||'pen')).reduce((a,i)=>a+(menuSplit(i)[m]||0),0);
const ages=i=>{if(i.ed){const e={a:+i.ed.a||0,j:+i.ed.j||0,t:+i.ed.t||0,n:+i.ed.n||0},d=party(i)-(e.a+e.j+e.t+e.n);if(d>0)e.a+=d;return e}const n=kidsOf(i);return{a:party(i)-n,j:0,t:0,n}};
const AGEL=[['a','adulto','adultos'],['j','joven','jóvenes'],['t','adolescente','adolescentes'],['n','niño','niños']];
const ageText=i=>{const e=ages(i);return AGEL.filter(([k])=>e[k]>0).map(([k,s1,pl])=>e[k]+' '+(e[k]>1?pl:s1)).join(' · ')};
const tot=()=>S.gas.reduce((a,g)=>a+(+g.monto||0),0);
const pag=()=>S.gas.reduce((a,g)=>a+(+g.pagado||0),0);
const asis=()=>S.inv.filter(i=>i.rsvp==='si').reduce((a,i)=>a+party(i),0);
const CATM=[['a','Adultos'],['j','Jóvenes y adolescentes'],['n','Niños']];
const CATL={a:['adulto','adultos'],j:['joven o adolescente','jóvenes y adolescentes'],n:['niño','niños']};
const TTL=['Cualquiera','Adultos','Jóvenes y adolescentes','Niños'],TTK=['','a','j','n'];
const cnt=(c,k)=>k+' '+CATL[c][k===1?0:1];
const catN=(i,c)=>{const e=ages(i);return c==='a'?e.a:c==='j'?e.j+e.t:e.n};
const seatOf=(i,c)=>i.mx&&i.mx[c]!==undefined?i.mx[c]:(i.mesa||'');
function setSeat(i,c,v){i.mx=i.mx||{a:seatOf(i,'a'),j:seatOf(i,'j'),n:seatOf(i,'n')};i.mx[c]=v}
const unseated=i=>CATM.reduce((s,[c])=>s+(seatOf(i,c)?0:catN(i,c)),0);
const seatText=i=>[...new Set(CATM.filter(([c])=>catN(i,c)>0).map(([c])=>seatOf(i,c)).filter(Boolean))].join(', ');
const ocup=n=>S.inv.filter(i=>i.rsvp!=='no').reduce((a,i)=>a+CATM.reduce((t,[c])=>t+(seatOf(i,c)===n?catN(i,c):0),0),0);
const tableGuests=n=>S.inv.filter(i=>i.rsvp!=='no').map(i=>[i,CATM.map(([c])=>[c,seatOf(i,c)===n?catN(i,c):0]).filter(x=>x[1]>0)]).filter(x=>x[1].length);
const short=n=>{const t=clean(n).split(' ');return t.length>1?t[0]+' '+t[1]:t[0]};
function seatNames(m){const out=[];tableGuests(m.n).forEach(([i,parts])=>{const k=parts.reduce((a,x)=>a+x[1],0);for(let j=0;j<k;j++)out.push(j===0?short(i.n):((i.names&&i.names[j-1])||short(i.n).split(' ')[0]+' +'+j))});return out}
const partTxt=(i,parts)=>parts.reduce((a,x)=>a+x[1],0)===party(i)?'':parts.map(([c,k])=>cnt(c,k)).join(', ');

/* ===== utilidades, importación y exportación ===== */
const nrm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9+&?]+/g,' ').trim();
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const tcase=s=>{s=clean(s);return(s&&(s===s.toUpperCase()||s===s.toLowerCase()))?s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()):s};
function toast(t,undo){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status');document.body.appendChild(e)}e.textContent=t;
 if(undo){const b=document.createElement('button');b.textContent='Deshacer';b.onclick=()=>{S=JSON.parse(undo);commit();toast('Cambio deshecho')};e.appendChild(b)}
 e.className='show';clearTimeout(toast.t);toast.t=setTimeout(()=>{e.className=''},undo?7000:4000)}
const LIBS={three:['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','THREE'],xlsx:['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','XLSX'],pdf:['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','jspdf']};
const _lp={};
function lib(k){const[u,g]=LIBS[k];if(window[g])return Promise.resolve(window[g]);return _lp[k]||(_lp[k]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=()=>res(window[g]);s.onerror=()=>{delete _lp[k];rej(new Error('no se pudo cargar la librería'))};document.head.appendChild(s)}))}
let IMP=null,DL=null;
function modal(html){let m=$('#mod');if(!m){m=document.createElement('div');m.id='mod';document.body.appendChild(m)}m.innerHTML='<div class="mbg"></div><div class="mbox">'+html+'</div>';m.style.display='block';m.querySelector('.mbg').onclick=closeModal;return m}
function closeModal(){const m=$('#mod');if(m)m.style.display='none';IMP=null}
async function initDl(){try{DL=await claude.use('downloads');if(DL)render()}catch(e){}}
async function saveFile(name,data){if(!DL){const u=URL.createObjectURL(new Blob([data])),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Descargando '+name);return}try{await DL.save({filename:name,data});toast('Archivo listo: '+name)}catch(e){if(e&&e.code==='declined')return;toast('No se pudo descargar ('+((e&&e.code)||'error')+')')}}

/* ---- lectura de Excel ---- */
const HSYN={
 completo:['nombre completo','nombre y apellido','nombres y apellidos','nombre apellido','full name','invitado','invitados'],
 apellido:['apellido','apellidos','last name','surname'],
 total:['total','personas','pax','cupos','cantidad','n personas','numero de personas','total personas'],
 acomp:['acompanantes','acompanante','acompanado','acomp','extras','plus one','mas uno','+1','invitados extra'],
 grupo:['familia','grupo','lado','categoria','relacion','vinculo','pertenece','nombre partes','nombre de partes','nombre parte','partes','parte','tarjeta','nombre invitacion'],
 rsvp:['confirmacion','confirmado','confirmo','confirmaron','confirma','asistencia','asiste','rsvp','estado','respuesta'],
 menu:['menu','tipo de menu','dieta','alimentacion','comida','restriccion alimentaria','restriccion'],
 nombre:['nombre','nombres','name','first name','primer nombre'],
 tel:['telefono','celular','whatsapp','fono','movil']};
const ORDER=['completo','apellido','total','acomp','grupo','rsvp','menu','tel','nombre'];
function mapHeader(row){const map={},used=new Set(),h=row.map(nrm);
 for(const pass of[0,1])for(const f of ORDER){if(map[f]!==undefined)continue;
  const j=h.findIndex((x,idx)=>x&&!used.has(idx)&&HSYN[f].some(s=>pass?(s.length>3&&x.includes(s)):x===s));
  if(j>=0){map[f]=j;used.add(j)}}
 const AGE=['adultos','adulto','ninos','nino','ninas','jovenes','joven','adolescentes','adolescente','bebes','bebe','menores'];
 const ages=[];h.forEach((x,idx)=>{if(!used.has(idx)&&AGE.includes(x))ages.push(idx)});if(ages.length)map.ages=ages;
 return map}
function numAcomp(v,total){const t=nrm(v);if(t==='')return 0;const n=parseInt(String(v).replace(/[^0-9]/g,''),10);
 if(/^(si|s|x|yes|\+1|mas uno)$/.test(t))return total?0:1;
 if(/^(no|n|sola|solo|ninguno)$/.test(t))return 0;
 if(!isNaN(n))return total?Math.max(0,n-1):n;
 return/pareja|esposa|esposo|pololo|polola|novia|novio|acompan/.test(t)?1:0}
function parseRsvp(v){const raw=String(v??''),t=nrm(raw);if(!t&&!/[✓✔✅❌]/.test(raw))return{v:'pen'};
 if(/❌/.test(raw))return{v:'no'};if(/[✓✔✅]/.test(raw))return{v:'si'};
 if(/sin confirmar|no confirm|pendiente|por confirmar|\?|no responde|sin respuesta|duda|tal vez|quizas/.test(t))return{v:'pen'};
 if(/^(no|n|0|false|falso)$|no asiste|no va|no puede|no podra|rechaz|declin|cancel|excus/.test(t))return{v:'no'};
 if(/^(si|s|y|yes|x|ok|1|true|verdadero)$|confirm|asiste|va a ir|asistira|acepta/.test(t))return{v:'si'};
 return{v:'pen',unk:clean(raw)}}
function parseMenu(v){const t=nrm(v);if(!t)return{v:'Normal'};
 if(/vegan/.test(t))return{v:'Vegano'};if(/veg/.test(t))return{v:'Vegetariano'};
 if(/gluten|celiac|tacc/.test(t))return{v:'Sin gluten'};
 if(/infant|nino|nina|kid|menor|ninos/.test(t))return{v:'Infantil'};
 if(/normal|tradicional|carne|pollo|pescado|estandar|regular|general|comun|todo/.test(t))return{v:'Normal'};
 return{v:'Normal',unk:clean(v)}}
const toks=n=>nrm(n).split(' ').filter(Boolean);
function sameP(a,b){const A=toks(a),B=toks(b);if(!A.length||!B.length)return false;if([...A].sort().join(' ')===[...B].sort().join(' '))return true;return A.length>=2&&B.length>=2&&A[0]===B[0]&&A[A.length-1]===B[B.length-1]}
function parseRow(r,map,sg,head){const g=k=>map[k]!==undefined?clean(r[map[k]]):'';const note=[];
 const ap=g('apellido');let name=map.completo!==undefined?tcase(g('completo')):[tcase(g('nombre')),tcase(ap)].filter(Boolean).join(' ');
 name=clean(name);if(!name||!/\p{L}/u.test(name))return null;
 let a0=0;const m=name.match(/\(?\+\s*(\d+)\)?\s*$/);if(m){a0=+m[1];name=clean(name.replace(m[0],''))}
 const a1=map.acomp!==undefined?numAcomp(r[map.acomp],false):0,a2=map.total!==undefined?numAcomp(r[map.total],true):0;
 const ed={a:0,j:0,t:0,n:0};
 if(map.ages)map.ages.forEach(j=>{const v=parseInt(r[j],10)||0,h=nrm((head&&head[j])||'');if(!v)return;if(/nin|bebe|menor/.test(h))ed.n+=v;else if(/joven/.test(h))ed.j+=v;else if(/adolesc/.test(h))ed.t+=v;else ed.a+=v});
 const sum0=ed.a+ed.j+ed.t+ed.n,a3=sum0>0?sum0-1:0;
 const acomp=Math.max(a0,a1,a2,a3);if(acomp>6)note.push('revisa la cantidad de acompañantes');
 if(sum0<acomp+1)ed.a+=acomp+1-sum0;
 let grp=g('grupo');if(!grp&&sg)grp=sg;
 if(!grp){let sn='';if(ap)sn=tcase(ap).split(' ')[0];else{const t=name.split(' ');if(t.length>=2)sn=t.length===2?t[1]:t[t.length-2]}
  if(sn){grp='Familia '+sn;note.push('familia inferida del apellido')}}
 if(!grp)grp='Sin grupo';else{const ex=grupos().find(x=>nrm(x)===nrm(grp));grp=ex||tcase(grp)}
 const rs=map.rsvp!==undefined?parseRsvp(r[map.rsvp]):{v:'pen'};if(rs.unk)note.push('confirmación no reconocida: “'+rs.unk+'”');
 const mn={v:'Normal'};
 const skip=/^(extras?|garzon|garzones|cocinero|cocineros|personal|staff|total)\b/.test(nrm(name));if(skip)note.push('parece personal de apoyo, no invitado');
 return{n:name,tel:g('tel'),acomp,ninos:ed.n,ed,g:grp,rsvp:rs.v,menu:mn.v,note:note.join(' · '),dup:'',inc:true,skip}}
function flagRows(){IMP.rows.forEach((r,k)=>{r.dup='';const ex=S.inv.find(i=>sameP(i.n,r.n));if(ex){r.dup='Ya está en la lista: '+ex.n;return}
 const p=IMP.rows.findIndex((o,j)=>j<k&&sameP(o.n,r.n));if(p>=0)r.dup='Repetido en el archivo: '+IMP.rows[p].n})}
async function startImport(f){toast('Leyendo archivo…');const X=await lib('xlsx');const wb=X.read(await f.arrayBuffer(),{type:'array'});
 const all=[];let fm=null,fh=[];const multi=wb.SheetNames.length>1;
 wb.SheetNames.forEach(sn=>{const rows=X.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:'',raw:false}).filter(r=>r.some(c=>clean(c)!==''));if(!rows.length)return;
  let hi=-1,map={},best=0;for(let r=0;r<Math.min(10,rows.length);r++){const m=mapHeader(rows[r]);if(m.completo===undefined&&m.nombre===undefined)continue;const sc=Object.keys(m).length;if(sc>best){best=sc;hi=r;map=m}}
  if(hi<0){if(multi)return;map={completo:0}}
  if(!fm){fm=map;fh=hi>=0?rows[hi].map(clean):[]}
  const sg=multi&&!/^(hoja|sheet)\s*\d*$/i.test(sn)?sn:'';
  const hd=hi>=0?rows[hi].map(clean):[];rows.slice(hi+1).forEach(r=>{const p=parseRow(r,map,sg,hd);if(p)all.push(p)})});
 if(!all.length){toast('No encontré invitados en el archivo');return}
 IMP={file:f.name,map:fm,head:fh,rows:all};flagRows();IMP.rows.forEach(r=>{r.inc=!r.dup&&!r.skip});renderImport()}
const MAPN={ages:'Personas por edad',completo:'Nombre completo',nombre:'Nombre',apellido:'Apellido',total:'Total personas',acomp:'Acompañantes',grupo:'Familia/grupo',rsvp:'Confirmación',menu:'Menú',tel:'Teléfono'};
function updImp(){const n=IMP.rows.filter(r=>r.inc&&clean(r.n)).length;const a=$('#impCnt'),b=$('#impOK');if(a)a.textContent=n;if(b){b.textContent='Importar '+n+' invitados';b.disabled=!n}}
function renderImport(){if(!IMP)return;const R=IMP.rows,dups=R.filter(r=>r.dup).length;
 const det=Object.entries(IMP.map).map(([k,j])=>{const nm=Array.isArray(j)?j.map(x=>IMP.head[x]||'col '+(x+1)).join(' + '):(IMP.head[j]||'columna '+(j+1));return `<span class="chip sm">${MAPN[k]} ← ${esc(nm)}</span>`}).join('');
 const rs=v=>`<option value="pen" ${v==='pen'?'selected':''}>Pendiente</option><option value="si" ${v==='si'?'selected':''}>Confirmó</option><option value="no" ${v==='no'?'selected':''}>No asiste</option>`;
 modal(`<h2>Revisar importación</h2><p class="mut" style="margin:0 0 10px">${esc(IMP.file)} · ${R.length} filas leídas · ${dups} posibles duplicados · <b id="impCnt">0</b> se importarán</p>
  <div class="chips">${det}</div>
  <div class="row"><button class="btn ghost" id="impAll">Marcar todos</button><button class="btn ghost" id="impNoDup">Desmarcar duplicados</button></div>
  <div style="overflow:auto"><table class="imp"><thead><tr><th></th><th>Nombre</th><th>Adultos</th><th>Jóvenes</th><th>Adolesc.</th><th>Niños</th><th>Familia / grupo</th><th>Confirmación</th><th>Aviso</th></tr></thead><tbody>${R.map((r,i)=>`<tr class="${r.dup?'dup':''}"><td><input type="checkbox" data-ii="${i}" ${r.inc?'checked':''}></td>
   <td><input data-if="n" data-i="${i}" value="${esc(r.n)}"></td>${['a','j','t','n'].map(k=>`<td><input type="number" min="0" data-if="ed_${k}" data-i="${i}" value="${r.ed[k]}" style="width:62px"></td>`).join('')}
   <td><input list="dlg" data-if="g" data-i="${i}" value="${esc(r.g)}"></td><td><select data-if="rsvp" data-i="${i}">${rs(r.rsvp)}</select></td>
   <td class="mut">${r.dup?`<span class="late">${esc(r.dup)}</span> `:''}${esc(r.note)}</td></tr>`).join('')}</tbody></table></div>
  <datalist id="dlg">${grupos().map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
  <div class="row" style="margin:14px 0 0;justify-content:flex-end"><button class="btn ghost" id="impX">Cancelar</button><button class="btn" id="impOK">Importar</button></div>`);
 const M=$('#mod');
 M.querySelectorAll('[data-ii]').forEach(c=>c.onchange=()=>{IMP.rows[c.dataset.ii].inc=c.checked;updImp()});
 M.querySelectorAll('[data-if]').forEach(e=>e.onchange=()=>{const r=IMP.rows[e.dataset.i],f=e.dataset.if;if(f.startsWith('ed_')){r.ed[f.slice(3)]=Math.max(0,+e.value||0);const sm=r.ed.a+r.ed.j+r.ed.t+r.ed.n;r.acomp=Math.max(0,sm-1);r.ninos=r.ed.n}else r[f]=e.value;
  if(f==='n'){const was=!!r.dup,top=$('.mbox').scrollTop;flagRows();if(r.dup)r.inc=false;else if(was)r.inc=true;renderImport();$('.mbox').scrollTop=top}});
 $('#impAll').onclick=()=>{R.forEach(r=>r.inc=true);const top=$('.mbox').scrollTop;renderImport();$('.mbox').scrollTop=top};
 $('#impNoDup').onclick=()=>{R.forEach(r=>{if(r.dup)r.inc=false});const top=$('.mbox').scrollTop;renderImport();$('.mbox').scrollTop=top};
 $('#impX').onclick=closeModal;
 $('#impOK').onclick=()=>{const add=R.filter(r=>r.inc&&clean(r.n));add.forEach(r=>S.inv.push({id:uid(),n:clean(r.n),...(()=>{const e={...r.ed};if(e.a+e.j+e.t+e.n<1)e.a=1;return{acomp:e.a+e.j+e.t+e.n-1,ninos:e.n,ed:e}})(),g:clean(r.g)||'Sin grupo',menu:r.menu,mesa:'',rsvp:r.rsvp,tel:r.tel||''}));closeModal();TAB='invitados';commit();toast(add.length+' invitados importados')};
 updImp()}
function editGuest(id){const i=S.inv.find(x=>x.id==id);if(!i)return;const E=ages(i);
 modal(`<h2>Editar invitado</h2><div class="row"><input id="eN" value="${esc(i.n)}" placeholder="Nombre"><input id="eT" type="tel" value="${esc(i.tel||'')}" placeholder="WhatsApp (ej: 9 1234 5678)"></div>
  <div class="row"><label>Adultos<input id="eAa" type="number" min="0" value="${E.a}"></label><label>Jóvenes<input id="eAj" type="number" min="0" value="${E.j}"></label><label>Adolescentes<input id="eAt" type="number" min="0" value="${E.t}"></label><label>Niños (menú infantil)<input id="eAn" type="number" min="0" value="${E.n}"></label></div>
  <div class="row"><input id="eG" list="dlg" value="${esc(i.g)}" placeholder="Familia / grupo"></div>
  <div class="row"><input id="eNm" value="${esc((i.names||[]).join(', '))}" placeholder="Nombres de los acompañantes, separados por coma (para los cartelitos)"></div>
  <div class="row"><select id="eR"><option value="pen" ${(i.rsvp||'pen')==='pen'?'selected':''}>Pendiente</option><option value="si" ${i.rsvp==='si'?'selected':''}>Confirmó</option><option value="no" ${i.rsvp==='no'?'selected':''}>No asiste</option></select></div>
  <datalist id="dlg">${grupos().map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
  <div class="row" style="justify-content:flex-end;margin:0"><button class="btn ghost" id="eX">Cancelar</button><button class="btn" id="eOK">Guardar</button></div>`);
 $('#eX').onclick=closeModal;
 $('#eOK').onclick=()=>{const n=clean($('#eN').value);if(!n)return;i.n=n;i.tel=clean($('#eT').value);const ed={a:Math.max(0,+$('#eAa').value||0),j:Math.max(0,+$('#eAj').value||0),t:Math.max(0,+$('#eAt').value||0),n:Math.max(0,+$('#eAn').value||0)};if(ed.a+ed.j+ed.t+ed.n<1)ed.a=1;i.ed=ed;i.acomp=ed.a+ed.j+ed.t+ed.n-1;i.ninos=ed.n;i.g=clean($('#eG').value)||'Sin grupo';i.names=clean($('#eNm').value).split(',').map(clean).filter(Boolean);i.rsvp=$('#eR').value;closeModal();commit()}}

/* ---- exportación ---- */
function DATASETS(){
 const inv=S.inv.map(i=>{const e=ages(i);return[i.n,+i.acomp||0,party(i),e.a,e.j,e.t,e.n,i.g,ST[i.rsvp||'pen'],seatText(i),i.tel||'']});
 const mesas=S.mesas.map(m=>{const o=ocup(m.n);return[m.n,shpLabel(m.f),m.cap,o,m.cap-o,tableGuests(m.n).map(([i,p])=>i.n+(partTxt(i,p)?' ('+partTxt(i,p)+')':(i.acomp>0?' +'+i.acomp:''))).join(', ')]});
 const menus=[...MENUS.map(m=>[m,menuN(m,['si']),menuN(m,['pen']),menuN(m,['si','pen']),(S.carta.platos[m]||[]).map(x=>x.t).join(' · ')]),...S.carta.extras.map(x=>[x.k,'','','',x.t])];
 const pres=S.gas.map(g=>[g.d,g.c,+g.monto||0,+g.pagado||0,(+g.monto||0)-(+g.pagado||0)]);
 if(pres.length)pres.push(['TOTAL','',tot(),pag(),tot()-pag()]);
 const prov=S.prov.map(p=>[p.n,p.r,p.c,+p.k||0,p.est]);
 const chk=[...S.chk].sort((a,b)=>b.m-a.m).map(c=>[c.t,fmt(chkDate(c))||c.m+' meses antes',c.done?'Lista':'Pendiente']);
 const crono=cronoSort().map(r=>[r.h,r.t,r.r||'']);
 return{invitados:{name:'Invitados',head:['Nombre','Acompañantes','Total personas','Adultos','Jóvenes','Adolescentes','Niños','Familia / grupo','Confirmación','Mesa','Teléfono'],rows:inv,w:[3,1.4,1.2,1,1,1.3,1,2.4,2,1.4,2]},
  mesas:{name:'Mesas',head:['Mesa','Forma','Capacidad','Ocupadas','Libres','Invitados'],rows:mesas,w:[1.6,1.4,1.1,1.1,1,6]},
  menus:{name:'Menús',head:['Menú','Confirmados','Pendientes','Total (sin los que no asisten)','Qué se sirve'],rows:menus,w:[2.2,1.2,1.2,1.8,4]},
  presupuesto:{name:'Presupuesto',head:['Concepto','Categoría','Monto','Pagado','Por pagar'],rows:pres,w:[3,2.2,1.6,1.6,1.6]},
  proveedores:{name:'Proveedores',head:['Nombre','Rubro','Contacto','Costo','Estado'],rows:prov,w:[3,2.4,3,1.6,1.6]},
  checklist:{name:'Checklist',head:['Tarea','Plazo','Estado'],rows:chk,w:[5,2,1.5]},
  cronograma:{name:'Cronograma',head:['Hora','Actividad','Responsable'],rows:crono,w:[1,5,2.5]}}}
async function exportXlsx(key){const D=DATASETS();if(key!=='todo'&&!D[key].rows.length){toast('Todavía no hay datos para exportar');return}
 const X=await lib('xlsx'),wb=X.utils.book_new();
 (key==='todo'?Object.keys(D):[key]).forEach(k=>{const d=D[k],ws=X.utils.aoa_to_sheet([d.head,...d.rows]);
  ws['!cols']=d.head.map((h,j)=>({wch:Math.min(60,Math.max(String(h).length,...d.rows.map(r=>String(r[j]??'').length),8)+2)}));X.utils.book_append_sheet(wb,ws,d.name)});
 await saveFile((key==='todo'?'matrimonio':key)+'.xlsx',X.write(wb,{type:'array',bookType:'xlsx'}))}
async function exportPdf(key){const D=DATASETS();if(key!=='todo'&&!D[key].rows.length){toast('Todavía no hay datos para exportar');return}
 const J=await lib('pdf'),doc=new J.jsPDF({unit:'mm',format:'a4'}),W=180,L=15;let y=20;
 doc.setFont('helvetica','bold');doc.setFontSize(18);doc.text(S.cfg.nombres||'Nuestro matrimonio',L,y);y+=7;
 doc.setFont('helvetica','normal');doc.setFontSize(10);
 const f=S.cfg.fecha?new Date(S.cfg.fecha+'T00:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'}):'';
 doc.text([f,S.cfg.lugar].filter(Boolean).join(' · '),L,y);y+=10;
 (key==='todo'?Object.keys(D):[key]).forEach(k=>{const d=D[k],tw=d.w.reduce((a,b)=>a+b,0),cw=d.w.map(x=>x/tw*W);
  const need=h=>{if(y+h>282){doc.addPage();y=20}};
  need(24);doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(d.name,L,y);y+=7;
  const out=(cells,bold)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(9);
   const ls=cells.map((c,j)=>doc.splitTextToSize(String(k==='presupuesto'&&j>=2&&typeof c==='number'?clp(c):c??''),cw[j]-2));
   const h=Math.max(...ls.map(l=>l.length))*4.2+2;need(h);let x=L;ls.forEach((l,j)=>{doc.text(l,x,y+4);x+=cw[j]});y+=h;doc.setDrawColor(200);doc.line(L,y-.5,L+W,y-.5)};
  out(d.head,true);d.rows.forEach(r=>out(r,false));
  if(!d.rows.length){doc.setFont('helvetica','italic');doc.setFontSize(9);doc.text('Sin datos',L,y+4);y+=6}y+=8});
 await saveFile((key==='todo'?'matrimonio':key)+'.pdf',doc.output('arraybuffer'))}
async function exportCsv(){const d=DATASETS().invitados;if(!d.rows.length){toast('Todavía no hay invitados para exportar');return}
 const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return /[";\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 await saveFile('invitados.csv','\ufeff'+[d.head,...d.rows].map(r=>r.map(q).join(';')).join('\r\n'))}
async function templateXlsx(){const X=await lib('xlsx');
 const ws=X.utils.aoa_to_sheet([['Nombre','Adultos','Jóvenes','Adolescentes','Niños','Familia / Grupo','Confirmación','Teléfono'],['Ana Pérez',2,'','',1,'Familia Pérez Soto','Sí',''],['Luis Rojas',1,'','','','Luis Rojas','Pendiente',''],['Carla Muñoz',2,1,2,'','Familia Muñoz','No','']]);
 ws['!cols']=[{wch:18},{wch:9},{wch:9},{wch:13},{wch:8},{wch:22},{wch:14},{wch:14},{wch:14}];const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Invitados');
 await saveFile('plantilla-invitados.xlsx',X.write(wb,{type:'array',bookType:'xlsx'}))}
const fail=e=>toast('Error: '+((e&&e.message)||'no se pudo completar'));

const V={
resumen(){
  const t=tot(),p=+S.cfg.presupuesto||0,ok=S.chk.filter(c=>c.done).length;
  const c={si:0,no:0,pen:0};S.inv.forEach(i=>c[i.rsvp||'pen']+=party(i));const tIn=c.si+c.no+c.pen;
  const ring=(parts,big,small,label)=>{let off=0;const arcs=parts.map(([v,col])=>{const len=Math.max(0,Math.min(100-off,v));const s=len?`<circle cx="60" cy="60" r="50" pathLength="100" style="stroke:${col}" stroke-dasharray="${len} ${100-len}" stroke-dashoffset="${-off}"/>`:'';off+=len;return s}).join('');
   return `<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${esc(label)}"><circle cx="60" cy="60" r="50" style="stroke:var(--line)"/><g transform="rotate(-90 60 60)">${arcs}</g><text x="60" y="62" class="rb">${big}</text><text x="60" y="80" class="rs">${small}</text></svg>`};
  const pct=(v,m)=>m?v/m*100:0;
  const al=[],hoy=new Date().setHours(0,0,0,0);
  const late=S.chk.filter(x=>!x.done&&chkDate(x)&&chkDate(x)<hoy).length;if(late)al.push(['bad',late+(late===1?' tarea atrasada':' tareas atrasadas'),'checklist']);
  S.gas.filter(g=>g.vence&&g.monto>g.pagado).sort((x,y)=>x.vence.localeCompare(y.vence)).forEach(g=>{const d=Math.round((new Date(g.vence+'T00:00:00')-hoy)/864e5);if(d<=30)al.push([d<0?'bad':'',`${esc(g.d)}: ${clp(g.monto-g.pagado)} ${d<0?'vencido':d===0?'vence hoy':'vence en '+d+(d===1?' día':' días')}`,'presupuesto'])});
  if(p&&t>p)al.push(['bad','Presupuesto excedido en '+clp(t-p),'presupuesto']);
  const over=S.mesas.filter(m=>ocup(m.n)>m.cap).length;if(over)al.push(['bad',over+(over===1?' mesa sobrepasada':' mesas sobrepasadas'),'mesas']);
  const sin=S.inv.filter(i=>i.rsvp==='si').reduce((x,i)=>x+unseated(i),0);if(sin&&S.mesas.length)al.push(['',sin+' confirmados sin mesa','mesas']);
  if(c.pen)al.push(['',c.pen+(c.pen===1?' persona':' personas')+' por confirmar','invitados']);
  return `<div class="grid3">
   <button class="card gauge" data-go="invitados">${ring([[pct(c.si,tIn),'var(--ok)'],[pct(c.pen,tIn),'var(--warn)'],[pct(c.no,tIn),'var(--bad)']],c.si,'de '+tIn,c.si+' confirmados de '+tIn)}<h3>Invitados</h3><span>${c.si} confirmados · ${c.pen} pendientes</span></button>
   <button class="card gauge" data-go="presupuesto">${ring([[pct(t,p),t>p&&p?'var(--bad)':'var(--acc)']],p?Math.round(t/p*100)+'%':'—','usado','Presupuesto usado')}<h3>Presupuesto</h3><span>${clp(t)} de ${clp(p)}</span></button>
   <button class="card gauge" data-go="checklist">${ring([[pct(ok,S.chk.length),'var(--gold)']],ok,'de '+S.chk.length,ok+' tareas listas')}<h3>Preparativos</h3><span>${S.prov.filter(x=>x.est==='contratado').length} proveedores contratados</span></button>
  </div>
  <div class="two">
   <div class="card"><h3>Requiere atención</h3><div class="list">${al.slice(0,7).map(([k,txt,go])=>`<div><i class="dot ${k}"></i><div class="grow">${txt}</div><button class="link" data-go="${go}">Ver</button></div>`).join('')||'<div class="empty">Nada urgente por ahora</div>'}</div></div>
   <div class="card"><h3>Próximas tareas</h3><div class="list">${S.chk.filter(c=>!c.done).sort((a,b)=>b.m-a.m).slice(0,5).map(c=>{const d=chkDate(c);const l=d&&d<hoy;return `<div><input type="checkbox" data-ck="${c.id}" aria-label="Marcar lista"><div class="grow">${esc(c.t)}<small class="${l?'late':''}">${d?(l?'Atrasada · ':'Antes del ')+fmt(d):'Define la fecha para ver plazos'}</small></div></div>`}).join('')||'<div class="empty">Todo listo 🎉</div>'}</div></div>
  </div>
  <div class="card"><h2>Datos de la boda</h2><div class="row">
   <label>Nombres<input id="cN" placeholder="Ana & Pedro" value="${esc(S.cfg.nombres)}"></label>
   <label>Fecha<input id="cF" type="date" value="${esc(S.cfg.fecha)}"></label>
   <label>Lugar<input id="cL" placeholder="Lugar / ciudad" value="${esc(S.cfg.lugar)}"></label>
   <label>Presupuesto (CLP)<input id="cP" type="number" min="0" value="${S.cfg.presupuesto||''}"></label></div></div>
  <div class="two">
   <div class="card"><h3>Exportar</h3><div class="list">${[['invitados','Invitados'],['mesas','Mesas'],['menus','Menús'],['presupuesto','Presupuesto'],['proveedores','Proveedores'],['cronograma','Cronograma'],['todo','Todo junto']].map(([k,t])=>`<div><div class="grow">${t}</div><button class="btn ghost sm" data-xl="${k}">Excel</button><button class="btn ghost sm" data-pdf="${k}">PDF</button></div>`).join('')}</div></div>
   <div class="card"><h3>Respaldo</h3><p class="mut">Copia el respaldo para guardarlo aparte o traer los datos desde tu organizador anterior.</p>
    <div class="row"><button class="btn ghost" id="bCopy">Copiar respaldo</button><button class="btn ghost" id="bImp">Restaurar respaldo</button></div>
    <textarea id="bTxt" rows="4" style="width:100%;display:none" placeholder="Pega aquí el respaldo y pulsa Restaurar otra vez"></textarea></div>
  </div>`},
invitados(){
  const c={si:0,no:0,pen:0};S.inv.forEach(i=>c[i.rsvp||'pen']+=party(i));
  const mc=MENUS.map(m=>[m,menuN(m,['si']),menuN(m,['si','pen'])]);
  const mt=Math.max(1,...mc.map(x=>x[1]));
  const L=S.inv.filter(i=>(FG==='todos'||i.g===FG)&&(FA==='todos'||(i.rsvp||'pen')===FA)&&(!FQ||(nrm(i.n)+' '+nrm(i.g)).includes(nrm(FQ))));
  const chip=(a,v,t)=>`<button class="chip ${(a==='g'?FG:FA)===v?'on':''}" data-f${a}="${esc(v)}">${esc(t)}</button>`;
  return `<div class="card"><h2>Invitados</h2>
   <div class="kpis"><div class="kpi si"><b>${c.si}</b><span>Confirmados</span></div><div class="kpi pen"><b>${c.pen}</b><span>Pendientes</span></div><div class="kpi no"><b>${c.no}</b><span>No asisten</span></div><div class="kpi"><b>${c.si+c.pen+c.no}</b><span>Total invitados</span></div></div>
   <h3 style="margin:6px 0 8px">Por edades <span class="mut" style="font-size:14px;font-family:Inter,sans-serif">· sin contar a quienes no asisten</span></h3>
   <div class="kpis">${AGEL.map(([k,s1,pl])=>`<div class="kpi"><b>${S.inv.filter(i=>i.rsvp!=='no').reduce((a,i)=>a+ages(i)[k],0)}</b><span>${pl[0].toUpperCase()+pl.slice(1)}</span></div>`).join('')}</div>
   <h3 style="margin:6px 0 8px">Menús <span class="mut" style="font-size:14px;font-family:Inter,sans-serif">· según la edad, incluye acompañantes</span></h3>
   <div class="menus">${mc.map(([m,n,t])=>`<div class="mtile ${t?'':'zero'}"><span class="ico">${MICON[m]}</span><div class="grow"><b>${n}</b><small>${m}</small><small class="mut" style="display:block">${t} previstos (con pendientes)</small><div class="bar"><i style="width:${n/mt*100}%"></i></div></div></div>`).join('')}</div><p class="mut" style="font-size:13px;margin:12px 0 0">Adultos van al plato normal, jóvenes y adolescentes a su menú, y los niños al plato infantil. <button class="link" data-go="menu">Ver qué se sirve</button></p></div>
  <div class="card"><div class="row"><button class="btn" id="iImp">Importar desde Excel</button><button class="btn ghost" id="iTpl">Descargar plantilla</button><button class="btn ghost" id="iExp">Exportar a Excel</button><button class="btn ghost" id="iCsv">Exportar CSV</button>${S.inv.length?'<button class="btn ghost" id="iClr">Vaciar lista</button>':''}<button class="btn ghost" id="iMsg">Mensaje de WhatsApp</button><input type="file" id="iFile" accept=".xlsx,.xls,.csv" hidden></div>
   <div class="row"><input id="iN" placeholder="Nombre"><input id="iA" type="number" min="0" placeholder="Acompañantes" style="max-width:130px">
   <input id="iG" list="dlg0" placeholder="Familia / grupo" value="Amigos"><datalist id="dlg0">${grupos().map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
   <button class="btn" id="iAdd">Agregar</button></div>
   <div class="row"><input id="iQ" type="search" placeholder="Buscar por nombre o familia…" value="${esc(FQ)}"></div>
   <div class="chips">${chip('a','todos','Todos')}${chip('a','si','Confirmaron')}${chip('a','pen','Pendientes')}${chip('a','no','No asisten')}</div>
   ${(()=>{const gl=grupos().filter(g=>S.inv.some(i=>i.g===g));return gl.length>8?`<div class="row"><select id="fgSel"><option value="todos">Todas las familias (${gl.length})</option>${gl.sort((a,b)=>a.localeCompare(b,'es')).map(g=>`<option value="${esc(g)}" ${FG===g?'selected':''}>${esc(g)}</option>`).join('')}</select></div>`:`<div class="chips">${chip('g','todos','Todas las familias')}${gl.map(g=>chip('g',g,g)).join('')}</div>`})()}
   <p class="mut" style="font-size:13px;margin:0 0 4px">Mostrando ${L.length} de ${S.inv.length}</p>
   <div class="glist">${L.map(i=>{const st=i.rsvp||'pen';return `<div class="g ${st}"><div class="av">${esc(ini(i.n))}</div><div class="grow"><b>${esc(i.n)}</b>${i.acomp>0?` <span class="mut">+${i.acomp}</span>`:''}<small>${esc(i.g)}${seatText(i)?' · '+esc(seatText(i)):''}</small>${party(i)>1?`<small>${ageText(i)}</small>`:''}</div>
    <span class="st ${st}"><i></i>${ST[st]}</span>
    <select data-rs="${i.id}"><option value="pen" ${st==='pen'?'selected':''}>Pendiente</option><option value="si" ${st==='si'?'selected':''}>Confirmó</option><option value="no" ${st==='no'?'selected':''}>No asiste</option></select>
    ${st==='pen'?`<button class="btn ghost sm" data-wa="${i.id}">Recordar</button>`:''}
    <button class="x" data-eg="${i.id}" aria-label="Editar" title="Editar">✎</button>
    <button class="x" data-di="${i.id}" aria-label="Eliminar" title="Eliminar">×</button></div>`}).join('')||`<div class="empty">${S.inv.length?'Ningún invitado con estos filtros':'Aún no hay invitados. Agrégalos a mano o importa tu Excel.'}</div>`}</div>
   <p class="mut" style="font-size:13px;margin:8px 0 0">El menú de cada persona depende de su edad. Cámbialo con ✎ indicando cuántos adultos, jóvenes, adolescentes y niños son.</p></div>`},
menu(){
  const C=S.carta,list=(arr,attr,ed)=>arr.map(d=>`<div><div class="grow">${d.k?`<span class="tag">${esc(d.k)}</span> `:''}${esc(d.t)}</div><button class="x" data-${ed}="${attr(d)}" aria-label="Editar">✎</button><button class="x" data-${ed==='me'?'md':'xd'}="${attr(d)}" aria-label="Eliminar">×</button></div>`).join('');
  return `<div class="card"><h2>Menú</h2><p class="mut" style="margin:0">Escribe qué se servirá a cada grupo. Las cantidades salen de tu lista de invitados.</p></div>
  <div class="carta">${MENUS.map((m,k)=>{const L=C.platos[m]||[];return `<div class="card"><div class="row" style="margin:0 0 6px"><span class="ico">${MICON[m]}</span><h3>${m}</h3></div>
    <p class="mut" style="margin:0 0 8px;font-size:13px"><b style="color:var(--acc)">${menuN(m,['si'])}</b> confirmados · ${menuN(m,['si','pen'])} previstos con pendientes</p>
    <div class="list">${list(L,d=>k+':'+d.id,'me')||'<div class="empty">Aún no hay platos</div>'}</div>
    <div class="row" style="margin:10px 0 0"><input id="mt${k}" placeholder="Ej: Lomo con puré rústico"><button class="btn sm" data-ma="${k}">Agregar</button></div></div>`}).join('')}</div>
  <div class="card"><h3>Postre y otras cosas</h3><p class="mut" style="margin:4px 0 10px;font-size:13px">Para todos los invitados: postre, torta, bebidas, entrada u otro.</p>
   <div class="row"><select id="xK" style="max-width:150px">${KINDS.map(x=>`<option>${x}</option>`).join('')}</select><input id="xT" placeholder="Ej: Torta de tres leches"><button class="btn" id="xAdd">Agregar</button></div>
   <div class="list">${list(C.extras,d=>d.id,'xe')||'<div class="empty">Aún no hay postres ni extras</div>'}</div></div>`},
mesas(){
  const cap=S.mesas.reduce((a,m)=>a+m.cap,0),sent=S.mesas.reduce((a,m)=>a+ocup(m.n),0);
  const sinN=S.inv.filter(i=>i.rsvp!=='no').reduce((a,i)=>a+unseated(i),0);
  const llenas=S.mesas.filter(m=>ocup(m.n)===m.cap),pasadas=S.mesas.filter(m=>ocup(m.n)>m.cap);
  const svg=m=>{const o=ocup(m.n),n=Math.max(m.cap,o),d=tblDim(m,40),pts=seatPts(m,n,12,40),gap=seatGap(pts),rs=Math.max(2.5,Math.min(9,gap*.36)),ext=Math.max(...pts.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))))+rs,k=Math.min(1.7,70/ext);let seats='';
    pts.forEach((p,i)=>{const f=i>=m.cap?'var(--bad)':i<o?'var(--acc)':'none';seats+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${rs.toFixed(1)}" style="fill:${f};stroke:${i<o?'none':'var(--mut)'}" stroke-width="1.2"/>`});
    const body=d.f==='redonda'?`<circle r="40"`:d.f==='ovalada'?`<ellipse rx="${d.w/2}" ry="${d.h/2}"`:`<rect x="${-d.w/2}" y="${-d.h/2}" width="${d.w}" height="${d.h}" rx="6"`;
    const nm=m.n.length>(d.h<50?10:12)?m.n.slice(0,(d.h<50?9:11))+'…':m.n,thin=d.h<50;
    return `<svg viewBox="0 0 160 160" role="img" aria-label="${esc(m.n)}: ${o} de ${m.cap}"><g transform="translate(80 80) scale(${k.toFixed(3)})">${body} style="fill:var(--field);stroke:var(--line)" stroke-width="${(2/k).toFixed(2)}"/>${seats}</g>${thin?`<text x="80" y="84" text-anchor="middle" style="fill:var(--ink);font:600 12px Inter,sans-serif">${esc(nm)} · ${o}/${m.cap}</text>`:`<text x="80" y="76" text-anchor="middle" style="fill:var(--ink);font:600 14px Inter,sans-serif">${esc(nm)}</text><text x="80" y="94" text-anchor="middle" style="fill:var(--mut);font:12px Inter,sans-serif">${o}/${m.cap}</text>`}</svg>`};
  const gs=grupos().filter(g=>S.inv.some(i=>i.g===g&&i.rsvp!=='no'));
  const famRow=S.mesas.length&&gs.length?`<div class="row"><select id="fG">${gs.map(g=>`<option value="${esc(g)}">${esc(g)} · ${S.inv.filter(i=>i.g===g&&i.rsvp!=='no').reduce((a,i)=>a+party(i),0)} pers.</option>`).join('')}</select><select id="fM">${S.mesas.map(m=>{const l=m.cap-ocup(m.n);return `<option value="${esc(m.n)}">${esc(m.n)} · ${l>=0?l+' libres':'sobran '+(-l)}</option>`}).join('')}</select><select id="fC"><option value="">Todos</option>${CATM.map(([c,l])=>`<option value="${c}">Solo ${l.toLowerCase()}</option>`).join('')}</select><button class="btn" id="fAdd">Asignar a la mesa</button></div>`:'';
  const opts=sel=>`<option value="">Sin mesa</option>`+S.mesas.map(m=>{const l=m.cap-ocup(m.n);return `<option value="${esc(m.n)}" ${sel===m.n?'selected':''}>${esc(m.n)}${m.t?' · '+TTL[TTK.indexOf(m.t)]:''} · ${l>0?l+' libres':l===0?'llena':'sobran '+(-l)}</option>`}).join('');
  return `<div class="card"><h2>Mesas</h2><div class="kpis"><div class="kpi"><b>${S.mesas.length}</b><span>Mesas</span></div><div class="kpi"><b>${cap}</b><span>Capacidad total</span></div><div class="kpi si"><b>${sent}</b><span>Personas sentadas</span></div><div class="kpi ${cap-sent<0?'no':''}"><b>${cap-sent}</b><span>Asientos libres</span></div><div class="kpi ${sinN?'pen':''}"><b>${sinN}</b><span>Sin mesa</span></div></div>
   <div class="row"><input id="mN" placeholder="Nombre de la mesa (ej: Mesa 1, Familia)"><input id="mC" type="number" min="1" value="10" placeholder="Capacidad" style="max-width:130px"><select id="mF" style="max-width:170px" aria-label="Forma de la mesa">${SHP.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><select id="mT" style="max-width:210px" aria-label="Para quién es la mesa">${TTL.map((l,k)=>`<option value="${TTK[k]}">${k?'Mesa de '+l.toLowerCase():'Mesa para cualquiera'}</option>`).join('')}</select><button class="btn" id="mAdd">Agregar mesa</button>${S.mesas.length&&sinN?'<button class="btn ghost" id="mAuto">Acomodar automáticamente</button>':''}</div>${famRow}</div>
  ${pasadas.map(m=>`<div class="alert bad">⚠️ <b>${esc(m.n)}</b> está sobrepasada: ${ocup(m.n)-m.cap} persona(s) de más. Mueve invitados a otra mesa.</div>`).join('')}
  ${llenas.length?`<div class="alert">🔔 Mesas completas: <b>${llenas.map(m=>esc(m.n)).join(', ')}</b></div>`:''}
  <div class="tables">${S.mesas.map(m=>{const o=ocup(m.n),l=m.cap-o,inv=tableGuests(m.n);return `<div class="card ${o>m.cap?'over':o===m.cap?'full':''}">${svg(m)}${[m.f&&m.f!=='redonda'?shpLabel(m.f):'',m.t?TTL[TTK.indexOf(m.t)]:''].filter(Boolean).join(' · ')?`<div class="mut" style="text-align:center;font-size:12px;margin:-2px 0 6px">${[m.f&&m.f!=='redonda'?shpLabel(m.f):'',m.t?TTL[TTK.indexOf(m.t)]:''].filter(Boolean).join(' · ')}</div>`:''}
    <div class="row" style="justify-content:center;margin:0 0 8px"><span class="tag ${l<0?'no':l===0?'si':'pen'}">${l<0?'Sobrepasada +'+(-l):l===0?'Mesa completa':l+' lugares libres'}</span><button class="x" data-em="${m.id}" aria-label="Editar mesa">✎</button><button class="x" data-dm="${m.id}" aria-label="Eliminar mesa">×</button></div>
    <div class="chips" style="justify-content:center;margin:0">${inv.map(([i,p])=>`<span class="chip sm">${esc(i.n)}${partTxt(i,p)?' · '+esc(partTxt(i,p)):(i.acomp>0?' +'+i.acomp:'')}</span>`).join('')||'<span class="mut">Vacía</span>'}</div></div>`}).join('')||'<div class="empty">Crea tu primera mesa para empezar</div>'}</div>
  <div class="card" style="margin-top:14px"><h3>Distribución de invitados</h3><div class="glist">${S.inv.filter(i=>i.rsvp!=='no').map(i=>`<div class="g ${i.rsvp||'pen'}"><div class="av">${esc(ini(i.n))}</div><div class="grow"><b>${esc(i.n)}</b>${i.acomp>0?` <span class="mut">+${i.acomp}</span>`:''}<small>${esc(i.g)}</small></div><div class="seats">${CATM.filter(([c])=>catN(i,c)>0).map(([c])=>`<label>${cnt(c,catN(i,c))}<select data-sm="${i.id}:${c}">${opts(seatOf(i,c))}</select></label>`).join('')}</div></div>`).join('')||'<div class="empty">No hay invitados</div>'}</div></div>`},
plano(){
  if(placeTables(false))save();
  const sel=PSEL,it=sel&&sel.t==='e'?S.plano.items.find(x=>x.id==sel.id):null,mm=sel&&sel.t==='m'?S.mesas.find(x=>x.id==sel.id):null;
  const dim=it?`<label>Ancho (m)<input id="plW" type="number" min="0.5" step="0.1" value="${(it.w/ppm()).toFixed(1)}"></label><label>Largo (m)<input id="plH" type="number" min="0.5" step="0.1" value="${(it.h/ppm()).toFixed(1)}"></label>`:'';
  const panel0=it?`<div class="row" style="margin:14px 0 0"><label>Nombre del elemento<input id="plL" value="${esc(it.label)}"></label>${dim}<button class="btn ghost" id="plBig">Más grande</button><button class="btn ghost" id="plSm">Más pequeño</button><button class="btn ghost" id="plRot">Girar</button><button class="btn ghost" id="plDel">Quitar del plano</button></div>`
   :mm?`<div style="margin-top:14px"><h3>${esc(mm.n)} <span class="mut" style="font-size:14px;font-family:Inter,sans-serif">· ${ocup(mm.n)} de ${mm.cap}${mm.t?' · '+TTL[TTK.indexOf(mm.t)]:''}</span></h3><div class="row" style="margin:8px 0 0"><label>Forma<select id="plF">${SHP.map(([k,l])=>`<option value="${k}" ${(mm.f||'redonda')===k?'selected':''}>${l}</option>`).join('')}</select></label><label>${(mm.f||'redonda')==='redonda'?'Diámetro':'Largo'} (m)<input id="plD" type="number" min="0.5" step="0.1" value="${(tblDim(mm).w/ppm()).toFixed(1)}"></label>${(mm.f||'redonda')==='redonda'?'':`<label>Ancho (m)<input id="plD2" type="number" min="0.5" step="0.1" value="${(tblDim(mm).h/ppm()).toFixed(1)}"></label>`}<label>Cantidad de sillas<input id="plC" type="number" min="1" max="60" value="${mm.cap}"></label><label>Cómo van las sillas<select id="plS">${SEATM.map(([k,l])=>`<option value="${k}" ${(mm.sm||((mm.f==='imperial')?'two':'around'))===k?'selected':''}>${l}</option>`).join('')}</select></label><label>Girar (grados)<input id="plRt" type="number" step="5" value="${Math.round((S.plano.rot&&S.plano.rot[mm.id])||0)}"></label><button class="btn ghost" id="plR1">↺ 15°</button><button class="btn ghost" id="plR2">↻ 15°</button><button class="btn ghost" id="plDr">Tamaño automático</button></div><div style="margin:12px 0">${tableDetail(mm)}</div><button class="link" data-go="mesas">Cambiar invitados en Mesas</button></div>`
   :'<p class="mut" style="margin:12px 0 0;font-size:13px">Toca un elemento o una mesa para ver sus detalles y arrástralo para moverlo.</p>';
  const lkd=(it||mm)?isLk(it?'e':'m',(it||mm).id):false,panel=(it||mm)?`<div class="row" style="margin:14px 0 0"><button class="btn ${lkd?'':'ghost'}" id="plLk">${lkd?'🔒 Bloqueado · tocar para desbloquear':'🔓 Bloquear para que no se mueva'}</button></div><fieldset ${lkd?'disabled':''} style="border:0;padding:0;margin:0;min-width:0">${panel0}</fieldset>`:panel0;
  const seg=`<div class="chips" style="margin:0 0 12px"><button class="chip ${PMODE==='2d'?'on':''}" data-pm="2d">Plano 2D</button><button class="chip ${PMODE==='3d'?'on':''}" data-pm="3d">Vista 3D</button></div>`;
  const meas=`<label class="inl" style="flex:0 1 auto">Ancho del local (m)<input id="plM" type="number" min="3" step="0.5" value="${S.plano.mw}" style="width:90px"></label>`;
  const anyU=S.plano.items.some(i=>!i.lock)||S.mesas.some(m=>!isLk('m',m.id)),tb2b=`<div class="row"><button class="btn ghost" id="plLkA">${anyU?'🔒 Bloquear todo lo listo':'🔓 Desbloquear todo'}</button><select id="plN" aria-label="Nombres" style="max-width:220px"><option value="seat" ${S.plano.nm!=='off'?'selected':''}>Mostrar nombres en los asientos</option><option value="off" ${S.plano.nm==='off'?'selected':''}>Ocultar nombres</option></select><button class="btn ghost" id="plBg">${S.plano.bg?'Cambiar imagen del local':'Importar imagen del local o de las mesas'}</button>${S.plano.bg?`<button class="btn ghost" id="plBgX">Quitar imagen</button><label class="inl" style="flex:0 1 auto">Transparencia<input id="plBgO" type="range" min="15" max="100" value="${Math.round((S.plano.bgo??.6)*100)}" style="width:110px;padding:0"></label>`:''}<input type="file" id="plBgF" accept="image/*" hidden></div>`;
  const tb2=`<div class="row"><select id="plK" aria-label="Elemento">${Object.entries(ELEM).map(([k,e])=>`<option value="${k}">${e.ic} ${e.l}</option>`).join('')}</select><button class="btn" id="plAdd">Agregar al plano</button><button class="btn ghost" id="plTpl">Plantilla inicial</button><button class="btn ghost" id="plDis">Ordenar mesas</button><button class="btn ghost" id="plImg">Descargar imagen</button>${meas}</div>`;
  const tb3=`<div class="row"><select id="plN" aria-label="Nombres" style="max-width:220px"><option value="seat" ${S.plano.nm!=='off'?'selected':''}>Mostrar cartelitos con nombres</option><option value="off" ${S.plano.nm==='off'?'selected':''}>Ocultar nombres</option></select><button class="btn ghost" data-pv="persp">En perspectiva</button><button class="btn ghost" data-pv="low">A nivel del salón</button><button class="btn ghost" data-pv="top">Desde arriba</button><button class="btn ghost" id="plImg">Descargar imagen</button>${meas}</div>`;
  return `<div class="card"><h2>Plano del local</h2><p class="mut" style="margin:0 0 12px">Ubica las mesas, el baño, la cocina, el sonido y dónde tocan los músicos. Las mesas vienen de la pestaña Mesas.</p>${seg}
   ${PMODE==='3d'?`${tb3}<div class="plano p3" id="plano3d"></div><p class="mut" style="margin:10px 0 0;font-size:13px">Arrastra para girar y usa la rueda del mouse (o dos dedos) para acercar. Para mover o cambiar el tamaño de las cosas, vuelve al plano 2D.</p>`:`${tb2}${tb2b}<div class="plano">${planoSvg(PP,sel)}</div><div class="row" style="margin:10px 0 0;font-size:12px;color:var(--mut);gap:16px"><span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;background:#8adbd4;border:1px solid #4fb0a8;vertical-align:-2px"></i> Silla con invitado asignado</span><span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;background:#cdeede;border:1px solid #8cc5ac;vertical-align:-2px"></i> Silla libre (sin asignar)</span><span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;background:#f0a39b;border:1px solid #c4655b;vertical-align:-2px"></i> Sobra gente en la mesa</span></div>${panel}`}
   ${S.mesas.length?'':'<div class="alert" style="margin-top:12px">Aún no tienes mesas. Créalas en la pestaña Mesas y aparecerán aquí.</div>'}</div>`},
presupuesto(){
  const p=+S.cfg.presupuesto||0,t=tot(),by=CATS.map(c=>[c,S.gas.filter(g=>g.c===c).reduce((a,g)=>a+(+g.monto||0),0)]).filter(x=>x[1]>0),mx=Math.max(1,...by.map(x=>x[1]));
  return `<div class="card"><h2>Presupuesto</h2><div class="grid"><div class="stat"><b>${clp(p)}</b><span>presupuesto</span></div><div class="stat"><b>${clp(t)}</b><span>comprometido</span></div><div class="stat"><b>${clp(pag())}</b><span>pagado</span></div><div class="stat"><b style="color:${p-t<0?'var(--bad)':'var(--ok)'}">${clp(p-t)}</b><span>disponible</span></div></div></div>
  <div class="card"><div class="row"><input id="gD" placeholder="Concepto"><select id="gC">${CATS.map(c=>`<option>${c}</option>`).join('')}</select><input id="gM" type="number" min="0" placeholder="Monto"><input id="gP" type="number" min="0" placeholder="Pagado"><label class="inl">Vence<input id="gV" type="date"></label><button class="btn" id="gAdd">Agregar</button></div>
   <div class="list">${S.gas.map(g=>`<div><div class="grow">${esc(g.d)}<small>${esc(g.c)} · pagado ${clp(g.pagado)}${g.vence&&g.monto>g.pagado?' · vence '+fmt(new Date(g.vence+'T00:00:00')):''}</small><div class="bar thin"><i style="width:${g.monto?Math.min(100,g.pagado/g.monto*100):0}%"></i></div></div><b>${clp(g.monto)}</b><button class="x" data-edg="${g.id}" aria-label="Editar">✎</button><button class="x" data-dg="${g.id}" aria-label="Eliminar">×</button></div>`).join('')||'<div class="empty">Sin gastos registrados</div>'}</div></div>
  ${by.length?`<div class="card"><h3>Por categoría</h3>${by.map(([c,m])=>`<div class="cat"><span>${c}</span><div class="bar"><i style="width:${m/mx*100}%"></i></div><span>${clp(m)}</span></div>`).join('')}</div>`:''}`},
checklist(){
  return `<div class="card"><h2>Checklist</h2><div class="row"><input id="kT" placeholder="Nueva tarea"><input id="kM" type="number" min="0" step="0.5" placeholder="Meses antes de la boda" style="max-width:190px"><button class="btn" id="kAdd">Agregar</button></div>
  <div class="list">${[...S.chk].sort((a,b)=>b.m-a.m).map(c=>{const d=chkDate(c);const l=d&&d<new Date()&&!c.done;return `<div class="${c.done?'done':''}"><input type="checkbox" data-ck="${c.id}" ${c.done?'checked':''}><div class="grow">${esc(c.t)}<small class="${l?'late':''}">${d?fmt(d):c.m+' meses antes'}</small></div><button class="x" data-ek="${c.id}" aria-label="Editar">✎</button><button class="x" data-dk="${c.id}" aria-label="Eliminar">×</button></div>`}).join('')}</div></div>`},
proveedores(){
  return `<div class="card"><h2>Proveedores</h2><div class="row"><input id="pN" placeholder="Nombre"><input id="pR" placeholder="Rubro (fotógrafo, banquetera…)"><input id="pC" placeholder="Contacto (teléfono / correo)"><input id="pK" type="number" min="0" placeholder="Costo (CLP)"><select id="pE"><option value="cotizando">Cotizando</option><option value="contratado">Contratado</option><option value="descartado">Descartado</option></select><button class="btn" id="pAdd">Agregar</button></div>
  <div class="list">${S.prov.map(p=>`<div><div class="grow">${esc(p.n)}<small>${esc(p.r)}${p.c?' · '+esc(p.c):''}${p.k?' · '+clp(p.k):''}</small></div><select data-ps="${p.id}">${['cotizando','contratado','descartado'].map(e=>`<option value="${e}" ${p.est===e?'selected':''}>${e[0].toUpperCase()+e.slice(1)}</option>`).join('')}</select>${p.k?`<button class="btn ghost sm" data-pg="${p.id}">Al presupuesto</button>`:''}<button class="x" data-ep="${p.id}" aria-label="Editar">✎</button><button class="x" data-dp="${p.id}" aria-label="Eliminar">×</button></div>`).join('')||'<div class="empty">Sin proveedores</div>'}</div></div>`},
cronograma(){
  const L=cronoSort();
  return `<div class="card"><h2>Cronograma del día</h2><div class="row"><input id="rH" type="time" style="max-width:130px"><input id="rT" placeholder="Actividad"><input id="rR" placeholder="Responsable (opcional)"><button class="btn" id="rAdd">Agregar</button>${S.crono.length?'':'<button class="btn ghost" id="rTpl">Usar plantilla</button>'}</div>
  <div class="list time">${L.map(r=>`<div><span class="hora">${esc(r.h)}</span><div class="grow">${esc(r.t)}${r.r?`<small>${esc(r.r)}</small>`:''}</div><button class="x" data-er="${r.id}" aria-label="Editar">✎</button><button class="x" data-dr="${r.id}" aria-label="Eliminar">×</button></div>`).join('')||'<div class="empty">Aún no hay actividades. Puedes partir con la plantilla y ajustar los horarios.</div>'}</div></div>`}
};


const MSG0='Hola {nombre}, te escribimos por nuestro matrimonio ({fecha}, {lugar}). ¿Nos confirmas si podrás acompañarnos? Un abrazo, {pareja}';
function cronoSort(){const f=h=>{let v=+String(h).replace(':','')||0;return v<600?v+2400:v};return[...S.crono].sort((a,b)=>f(a.h)-f(b.h))}
function form(title,fields,done){
 modal(`<h2>${title}</h2><div class="form">${fields.map(([k,l,v,t],j)=>`<label>${l}${Array.isArray(t)?`<select id="f${j}">${t.map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`:t==='area'?`<textarea id="f${j}" rows="5">${esc(v)}</textarea>`:`<input id="f${j}" type="${t||'text'}" ${t==='number'?'min="0" step="any"':''} value="${esc(v)}">`}</label>`).join('')}</div>
  <div class="row end"><button class="btn ghost" id="fX">Cancelar</button><button class="btn" id="fOK">Guardar</button></div>`);
 $('#fX').onclick=closeModal;
 $('#fOK').onclick=()=>{const v={};fields.forEach(([k],j)=>v[k]=$('#f'+j).value.trim());if(done(v)===false)return;closeModal();commit()}}
function whatsapp(i){
 const f=S.cfg.fecha?new Date(S.cfg.fecha+'T00:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long'}):'fecha por confirmar';
 const val={nombre:i.n.split(' ')[0],pareja:S.cfg.nombres||'los novios',fecha:f,lugar:S.cfg.lugar||'lugar por confirmar'};
 const txt=(S.cfg.msg||MSG0).replace(/\{(nombre|pareja|fecha|lugar)\}/g,(m,k)=>val[k]);
 let tel=String(i.tel||'').replace(/\D/g,'');if(tel.length===9&&tel[0]==='9')tel='56'+tel;
 modal(`<h2>Recordar a ${esc(i.n)}</h2><textarea id="wT" rows="5" style="width:100%">${esc(txt)}</textarea>
  <p class="mut">${tel?'Se abrirá WhatsApp con el número +'+tel+'.':'Sin teléfono guardado: WhatsApp te pedirá elegir el contacto. Puedes agregarlo con ✎.'}</p>
  <div class="row end"><button class="btn ghost" id="wX">Cerrar</button><button class="btn ghost" id="wC">Copiar</button><a class="btn" id="wA" target="_blank" rel="noopener">Abrir WhatsApp</a></div>`);
 const up=()=>{$('#wA').href='https://wa.me/'+tel+'?text='+encodeURIComponent($('#wT').value)};up();$('#wT').oninput=up;$('#wX').onclick=closeModal;
 $('#wC').onclick=async()=>{try{await navigator.clipboard.writeText($('#wT').value);toast('Mensaje copiado')}catch(e){$('#wT').select()}}}

/* ===== plano del local ===== */
let PSEL=null,PMODE='2d',P3=null;
const ppm=()=>PW/(+S.plano.mw||20);
const mtr=v=>(v/ppm()).toLocaleString('es-CL',{maximumFractionDigits:1});
const PW=1000,PH=640;
const ELEM={
 bano:{l:'Baño hombres',ic:'🚹',w:150,h:190,g:'s'},banof:{l:'Baño mujeres',ic:'🚺',w:150,h:190,g:'s'},cocina:{l:'Cocina',ic:'🍳',w:190,h:150,g:'s'},bar:{l:'Bar / bebidas',ic:'🍹',w:140,h:60,g:'s'},entrada:{l:'Entrada',ic:'🚪',w:130,h:44,g:'s'},
 escalera:{l:'Escalones',ic:'🪜',w:110,h:80,g:'s'},sonido:{l:'Sonido / DJ',ic:'🎛️',w:120,h:80,g:'m'},musicos:{l:'Músicos / escenario',ic:'🎸',w:240,h:90,g:'m'},
 pista:{l:'Pista de baile',ic:'💃',w:240,h:130,g:'d'},novios:{l:'Mesa de novios',ic:'💍',w:200,h:60,g:'d'},torta:{l:'Torta',ic:'🎂',w:60,h:60,g:'d'},otro:{l:'Otro',ic:'📍',w:100,h:70,g:'d'}};
const PTPL=[['musicos',500,62],['sonido',770,62],['pista',500,205],['novios',170,70],['torta',170,150],['banof',755,125],['bano',915,125],['cocina',890,330],['bar',910,500],['entrada',500,612]];
const clampP=(v,a,b)=>Math.max(a,Math.min(b,v));
const tblR=m=>S.plano.rad&&S.plano.rad[m.id]?S.plano.rad[m.id]:Math.max(28,Math.min(48,16+m.cap*2.2));
const SHP=[['redonda','Redonda'],['cuadrada','Cuadrada'],['rectangular','Rectangular'],['ovalada','Ovalada'],['imperial','Imperial (larga)']];
const shpLabel=f=>(SHP.find(x=>x[0]===f)||SHP[0])[1];
function tblDim(m,r){if(!r){const o=S.plano.dm&&S.plano.dm[m.id];if(o&&(m.f||'redonda')!=='redonda')return{f:m.f,w:o.w,h:o.h}}r=r||tblR(m);const f=m.f||'redonda';return f==='cuadrada'?{f,w:r*1.77,h:r*1.77}:f==='rectangular'?{f,w:r*2.4,h:r*1.4}:f==='ovalada'?{f,w:r*2.7,h:r*1.6}:f==='imperial'?{f,w:r*3.6,h:r*.95}:{f,w:r*2,h:r*2}}
const hpos=d=>d.f==='redonda'||d.f==='ovalada'?[d.w/2*.7071,d.h/2*.7071]:[d.w/2,d.h/2];
const SEATM=[['around','Alrededor de la mesa'],['two','Dos lados largos'],['one','Un solo lado']];
function seatPts(m,n,off,r,dd){const d=dd||tblDim(m,r),hw=d.w/2,hh=d.h/2,out=[],rd=d.f==='redonda'||d.f==='ovalada',md=m.sm||(d.f==='imperial'?'two':'around');
 if(md==='one'){for(let i=0;i<n;i++){if(rd){const a=Math.PI*(i+.5)/n;out.push([(hw+off)*Math.cos(a),(hh+off)*Math.sin(a)])}else out.push([-hw+(i+.5)*d.w/n,hh+off])}}
 else if(md==='two'&&!rd){const n1=Math.ceil(n/2),n2=n-n1;for(let i=0;i<n1;i++)out.push([-hw+(i+.5)*d.w/n1,-hh-off]);for(let i=0;i<n2;i++)out.push([-hw+(i+.5)*d.w/n2,hh+off])}
 else if(rd){for(let i=0;i<n;i++){const a=-Math.PI/2+2*Math.PI*i/n;out.push([(hw+off)*Math.cos(a),(hh+off)*Math.sin(a)])}}
 else{const W=d.w+2*off,H=d.h+2*off,P=2*(W+H);for(let i=0;i<n;i++){let t=(i+.5)*P/n;let x,y;
  if(t<W){x=-W/2+t;y=-H/2}else if((t-=W)<H){x=W/2;y=-H/2+t}else if((t-=H)<W){x=W/2-t;y=H/2}else{t-=W;x=-W/2;y=H/2-t}out.push([x,y])}}
 return out}
const seatGap=pts=>pts.length>1?Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1]):20;
function slotPos(k){const cols=7;return{x:70+(k%cols)*120,y:385+Math.floor(k/cols)*115}}
function placeTables(reset){
 if(reset){const k={};S.mesas.forEach(m=>{if(isLk('m',m.id)&&S.plano.pos[m.id])k[m.id]=S.plano.pos[m.id]});S.plano.pos=k}let changed=false;
 const box=m=>{const d=tblDim(m);return[d.w,d.h]};
 S.mesas.forEach(m=>{if(S.plano.pos[m.id])return;const[w,h]=box(m);let best=null;
  const free=(x,y)=>!S.mesas.some(o=>{const q=S.plano.pos[o.id];if(!q||o===m)return false;const[w2,h2]=box(o);return Math.abs(q.x-x)<(w+w2)/2+26&&Math.abs(q.y-y)<(h+h2)/2+26});
  for(let y=340+h/2;y<=PH-30-h/2&&!best;y+=20)for(let x=50+w/2;x<=830-w/2;x+=20)if(free(x,y)){best={x,y};break}
  if(!best)best={x:clampP(80+S.mesas.indexOf(m)*40,30,PW-30),y:clampP(560,30,PH-30)};
  S.plano.pos[m.id]={x:Math.round(best.x),y:Math.round(best.y)};changed=true});
 return changed}
function palette(resolved){
 if(!resolved)return{bg:'var(--field)',line:'var(--line)',ink:'var(--ink)',mut:'var(--mut)',acc:'var(--acc)',gold:'var(--gold)',ok:'var(--ok)',bad:'var(--bad)',card:'var(--card)',tint:'var(--glow)'};
 const cs=getComputedStyle(document.documentElement),g=n=>cs.getPropertyValue('--'+n).trim();
 return{bg:g('field'),line:g('line'),ink:g('ink'),mut:g('mut'),acc:g('acc'),gold:g('gold'),ok:g('ok'),bad:g('bad'),card:g('card'),tint:g('glow')}}
const isLk=(t,id)=>t==='m'?!!(S.plano.lk&&S.plano.lk[id]):!!((S.plano.items.find(x=>x.id==id))||{}).lock;
function toggleLk(t,id){if(t==='m'){S.plano.lk=S.plano.lk||{};S.plano.lk[id]=!S.plano.lk[id]}else{const i=S.plano.items.find(x=>x.id==id);if(i)i.lock=!i.lock}}
const rotP=(q,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[q[0]*c-q[1]*s,q[0]*s+q[1]*c]};
const outAng=(q,d)=>{if(d.f==='redonda'||d.f==='ovalada')return Math.atan2(q[1],q[0]);const dx=Math.abs(q[0])-d.w/2,dy=Math.abs(q[1])-d.h/2;return dy>=dx?(q[1]<0?-Math.PI/2:Math.PI/2):(q[0]<0?Math.PI:0)};
const PP={bg:'#eadfca',line:'#dccdb0',ink:'#25201c',mut:'#7a6e5d',acc:'#d9a0ad',gold:'#a8844a',ok:'#5d8f6b',bad:'#c0564d',card:'#fffdf7',tint:'#efe3c8'};
function fixtures(it,P){const w=it.w,h=it.h,x0=-w/2,y0=-h/2,ln=`stroke:${P.ink};stroke-width:1`,wh=`fill:#fff;${ln}`;let o='';
 if(isBano(it.k)){const wl=`stroke:${P.ink};stroke-width:4`,toi=(cx,cy,rot)=>`<g transform="translate(${cx} ${cy}) rotate(${rot})"><rect x="-6" y="-10" width="12" height="6" rx="1" style="${wh}"/><ellipse cx="0" cy="3" rx="6.5" ry="8.5" style="${wh}"/><ellipse cx="0" cy="3" rx="3.4" ry="5" style="fill:none;stroke:${P.ink};stroke-width:.7"/></g>`,sink=(cx,cy,rot)=>`<g transform="translate(${cx} ${cy}) rotate(${rot})"><rect x="-8" y="-6" width="16" height="12" rx="3" style="${wh}"/><circle cx="0" cy="0" r="3" style="fill:none;${ln}"/></g>`;
  if(h>w*1.05){const n=Math.max(1,Math.floor((h-24)/36)),sh=(h-16)/n,sd=Math.min(w*.52,64);
   for(let i=0;i<n;i++){const cy=y0+8+sh*(i+.5);o+=toi(x0+w-sd/2-4,cy,90);if(i>0)o+=`<line x1="${x0+w}" y1="${y0+8+sh*i}" x2="${x0+w-sd}" y2="${y0+8+sh*i}" style="${wl}"/>`}
   o+=`<line x1="${x0+w-sd}" y1="${y0+8}" x2="${x0+w-sd}" y2="${y0+8+sh*n}" style="stroke:${P.ink};stroke-width:2"/>`;
   const m=Math.max(1,Math.floor((h-60)/30));for(let i=0;i<m;i++)o+=sink(x0+14,y0+22+i*30,90)}
  else{const n=Math.max(1,Math.floor((w-14)/36)),sw=(w-12)/n;
   for(let i=0;i<n;i++){const cx=x0+6+sw*(i+.5);o+=toi(cx,y0+18,0);if(i>0)o+=`<line x1="${x0+6+sw*i}" y1="${y0}" x2="${x0+6+sw*i}" y2="${y0+Math.min(h*.6,48)}" style="${wl}"/>`}
   if(h>=70){const m=Math.max(1,Math.floor((w-70)/26));for(let i=0;i<m;i++)o+=sink(x0+24+i*26,y0+h-20,0)}}}
 else if(it.k==='cocina'){const n=Math.max(1,Math.min(4,Math.floor((w-30)/26)));o+=`<rect x="${x0+6}" y="${y0+6}" width="${w-12}" height="14" rx="2" style="fill:#e7dab9;${ln}"/>`;
  for(let i=0;i<n;i++)o+=`<circle cx="${x0+18+i*24}" cy="${y0+13}" r="4.5" style="fill:#fff;${ln}"/><circle cx="${x0+18+i*24}" cy="${y0+13}" r="1.8" style="fill:${P.ink}"/>`;
  o+=`<rect x="${x0+w-34}" y="${y0+8}" width="22" height="10" rx="3" style="${wh}"/>`;if(h>=70)o+=`<rect x="${-w*.22}" y="${-h*.08}" width="${w*.44}" height="${h*.22}" rx="3" style="fill:#e7dab9;${ln}"/>`}
 else if(it.k==='bar'){const n=Math.max(2,Math.floor((w-20)/22));o+=`<rect x="${x0+6}" y="${y0+h-20}" width="${w-12}" height="13" rx="3" style="fill:#d9c3a0;${ln}"/>`;for(let i=0;i<n;i++)o+=`<circle cx="${x0+10+(w-20)*(i+.5)/n}" cy="${y0+h-30}" r="5" style="${wh}"/>`;if(h>=50)for(let i=0;i<n;i++)o+=`<rect x="${x0+9+(w-20)*(i+.5)/n-2}" y="${y0+6}" width="4" height="9" rx="1.5" style="fill:#9cc2a2;${ln}"/>`}
 else if(it.k==='entrada'){const L=Math.max(8,Math.min(w/2-8,h-6));[[x0+6,1],[-x0-6,-1]].forEach(([hx,sg])=>{o+=`<line x1="${hx}" y1="${y0}" x2="${hx}" y2="${y0+L}" style="stroke:${P.ink};stroke-width:2"/><path d="M${hx} ${y0+L} A ${L} ${L} 0 0 ${sg>0?0:1} ${hx+sg*L} ${y0}" style="fill:none;stroke:${P.ink};stroke-width:.8;stroke-dasharray:3 2"/>`})}
 else if(it.k==='escalera'){const v=h>=w,L=v?h:w,n=Math.max(3,Math.floor((L-14)/13)),st=(L-14)/n;for(let i=1;i<n;i++){const t=-L/2+7+st*i;o+=v?`<line x1="${x0+3}" y1="${t}" x2="${x0+w-3}" y2="${t}" style="stroke:${P.ink};stroke-width:1.4"/>`:`<line x1="${t}" y1="${y0+3}" x2="${t}" y2="${y0+h-3}" style="stroke:${P.ink};stroke-width:1.4"/>`}o+=v?`<path d="M0 ${L/2-14} V${-L/2+16} M-6 ${-L/2+23} L0 ${-L/2+15} L6 ${-L/2+23}" style="fill:none;stroke:${P.ink};stroke-width:1.8"/>`:`<path d="M${-L/2+14} 0 H${L/2-16} M${L/2-23} -6 L${L/2-15} 0 L${L/2-23} 6" style="fill:none;stroke:${P.ink};stroke-width:1.8"/>`}
 else if(it.k==='sonido'){[-1,1].forEach(sg=>{const cx=sg*(w/2-16);o+=`<rect x="${cx-10}" y="${-h/2+8}" width="20" height="${h-26}" rx="3" style="fill:#d9d2e6;${ln}"/><circle cx="${cx}" cy="${-h/2+22}" r="5" style="${wh}"/><circle cx="${cx}" cy="${h/2-28}" r="3" style="${wh}"/>`});o+=`<rect x="${-w/2+34}" y="${-h/2+14}" width="${w-68}" height="14" rx="2" style="fill:#fff;${ln}"/>`}
 else if(it.k==='musicos'){const n=Math.max(2,Math.floor(w/52));for(let i=0;i<n;i++){const cx=x0+w*(i+.5)/n;o+=`<circle cx="${cx}" cy="${-4}" r="9" style="fill:#fff;${ln}"/><circle cx="${cx}" cy="${-4}" r="3.5" style="fill:#d9a0ad;${ln}"/>`}}
 else if(it.k==='novios'){const n=Math.max(2,Math.floor(w/28));o+=`<rect x="${x0+8}" y="${-h*.18}" width="${w-16}" height="${h*.36}" rx="4" style="fill:#fffdf9;${ln}"/>`;for(let i=0;i<n;i++)o+=`<rect x="${x0+8+(w-16)*(i+.5)/n-6}" y="${h*.18+3}" width="12" height="12" rx="3.5" style="fill:#d9a0ad;${ln}"/>`}
 else if(it.k==='torta'){const r=Math.min(w,h)/2-4;o+=`<circle r="${r}" style="${wh}"/><circle r="${r*.6}" style="fill:#f5c9d3;${ln}"/><circle r="${r*.25}" style="fill:#fff;${ln}"/>`}
 return o}
const FIXK=['bano','banof','cocina','bar','entrada'];const isBano=k=>k==='bano'||k==='banof';
function roomFill(it){if(isBano(it.k))return it.k==='banof'||/muj|dama|fem|ni[nñ]a|ella/i.test(it.label)?'#fbe0e7':'#e1ecfb';return({cocina:'#f7edd4',bar:'#f3e6d1',entrada:'#e8f1e4',sonido:'#ebe6f3',musicos:'#f1e7f1',pista:'url(#pq)',escalera:'#f3efe7',novios:'#fbeaee',torta:'none'})[it.k]||'#fffdf7'}
function planoSvg(P,sel,full){
 const pl=S.plano,st=(f,s,w)=>`style="fill:${f};stroke:${s||'none'};stroke-width:${w||0}"`;
 const tx=(t,y,sz,wt,col,extra)=>`<text y="${y}" text-anchor="middle" style="fill:${col};font:${wt} ${sz}px Inter,Arial,sans-serif;${extra||''}">${esc(t)}</text>`;
 const cut=(t,n)=>String(t).length>n?String(t).slice(0,n-1)+'…':String(t);
 const badge=(t,id,x,y,on,lk)=>{x=+x;y=+y;const r=on?12:10,k=on?1.25:1,sh=lk?`M${x-2.6*k} ${y-1*k} v${-2.4*k} a${2.6*k} ${2.6*k} 0 0 1 ${5.2*k} 0 v${2.4*k}`:`M${x+2.6*k} ${y-1.5*k} v${-1.9*k} a${2.6*k} ${2.6*k} 0 0 0 ${-5.2*k} 0 v${1.2*k}`;return `<g class="lkb" data-lk="${t}:${id}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r}" style="fill:${lk?'#f8d9a0':'#fff'};stroke:${P.ink};stroke-width:1.6"/><path d="${sh}" style="fill:none;stroke:${P.ink};stroke-width:1.6;pointer-events:none"/><rect x="${x-4*k}" y="${y-1*k}" width="${8*k}" height="${6*k}" rx="1" style="fill:${P.ink};pointer-events:none"/></g>`};
 const showN=pl.nm!=='off';let g='';
 pl.items.forEach(it=>{const E=ELEM[it.k]||ELEM.otro,on=sel&&sel.t==='e'&&sel.id==it.id,lk=!!it.lock,mc=Math.max(4,Math.floor(it.w/7.5)),fx=FIXK.includes(it.k),yb=it.h/2,x0=-it.w/2;
  const door=(isBano(it.k)||it.k==='cocina')&&it.w>=60?`<rect x="${x0+10}" y="${yb-3.5}" width="26" height="7" style="fill:${P.bg};stroke:none"/><line x1="${x0+10}" y1="${yb}" x2="${x0+10}" y2="${yb-26}" style="stroke:${P.ink};stroke-width:1.6"/><path d="M${x0+10} ${yb-26} A 26 26 0 0 1 ${x0+36} ${yb}" style="fill:none;stroke:${P.ink};stroke-width:.8;stroke-dasharray:3 2"/>`:'';
  g+=`<g class="pi" data-pi="e:${it.id}" transform="translate(${it.x} ${it.y})"><rect class="pr" x="${-it.w/2}" y="${-it.h/2}" width="${it.w}" height="${it.h}" rx="${fx?1:6}" style="fill:${roomFill(it)};stroke:${on?P.acc:P.ink};stroke-width:${fx?8:on?2.4:1.3}"${on?' stroke-dasharray="8 4"':''}/>${fixtures(it,P)}${door}`+
   `<text y="${it.h/2-(fx?9:6)}" text-anchor="middle" style="fill:${P.ink};font:600 9.5px Inter,Arial,sans-serif;letter-spacing:.08em;stroke:${P.bg};stroke-width:2.4px;paint-order:stroke;pointer-events:none">${esc(cut((it.h<46?E.ic+' ':'')+it.label.toUpperCase(),mc))}</text>`+(it.h>=56&&!['bano','banof','cocina','bar','sonido','musicos','novios','torta','entrada','escalera'].includes(it.k)?tx(E.ic,5,Math.min(26,it.h/2.8),400,P.ink):'')+
   (on&&!lk?`<circle class="rh" data-rh="e:${it.id}" cx="${it.w/2}" cy="${it.h/2}" r="10" style="fill:${P.ink};stroke:${P.bg};stroke-width:2"/>`:'')+badge('e',it.id,it.w/2-2,-it.h/2+2,on,lk)+'</g>'});
 S.mesas.forEach(m=>{const p=pl.pos[m.id];if(!p)return;const o=ocup(m.n),d=tblDim(m),rot=(pl.rot&&pl.rot[m.id])||0,on=sel&&sel.t==='m'&&sel.id==m.id,lk=!!(pl.lk&&pl.lk[m.id]),thin=d.h<56,mc=Math.max(5,Math.floor(Math.min(d.w,d.h*3)/7.2)),sty=st('#fdfcf8',o>m.cap?P.bad:on?P.acc:'#cbbfa8',on?2.4:1.4)+(on?' stroke-dasharray="7 4"':'');
  const n=Math.max(m.cap,o);let pts=seatPts(m,n,9,undefined,d);const cs=clampP(seatGap(pts)*.62,showN?9:6,15);pts=seatPts(m,n,cs/2+3,undefined,d);
  const nm=showN?seatNames(m):[],rp=pts.map(q=>rotP(q,rot)),far=Math.max(...pts.map(q=>Math.hypot(q[0],q[1])))+cs/2+22,hp=rotP(hpos(d),rot),rh=rotP([0,-far],rot),ext=Math.max(d.w,d.h)/2+cs+8;
  const cp=(d.f==='redonda'||d.f==='cuadrada')?[[0,0]]:(d.w>d.h*1.6?[[-d.w/4,0],[0,0],[d.w/4,0]]:[[0,0]]),cr=Math.max(3,Math.min(8,Math.min(d.w,d.h)/5));
  const deco=(thin&&d.f!=='redonda')?'':cp.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${cr+2.5}" style="fill:#c5dbc7;stroke:none"/><circle cx="${x}" cy="${y}" r="${cr}" style="fill:#e8b3be;stroke:none"/>`).join('');
  const body=d.f==='redonda'?`<circle class="pr" r="${d.w/2}" ${sty}/>`:d.f==='ovalada'?`<ellipse class="pr" rx="${d.w/2}" ry="${d.h/2}" ${sty}/>`:`<rect class="pr" x="${-d.w/2}" y="${-d.h/2}" width="${d.w}" height="${d.h}" rx="5" ${sty}/>`;
  const ch=pts.map((q,i)=>{const a=outAng(q,d)*180/Math.PI,bad=i>=m.cap,occ=i<o,f=bad?'#f0a39b':occ?'#8adbd4':'#cdeede',b=bad?'#c4655b':occ?'#4fb0a8':'#8cc5ac';return `<g transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) rotate(${a.toFixed(1)})"><rect x="${(-cs/2).toFixed(1)}" y="${(-cs/2).toFixed(1)}" width="${cs.toFixed(1)}" height="${cs.toFixed(1)}" rx="${(cs*.3).toFixed(1)}" style="fill:${f};stroke:${b};stroke-width:.8"/><rect x="${(cs*.18).toFixed(1)}" y="${(-cs*.42).toFixed(1)}" width="${(cs*.26).toFixed(1)}" height="${(cs*.84).toFixed(1)}" rx="1.5" style="fill:${b};stroke:none"/></g>`}).join('');
  const nt=rp.map((q,i)=>{if(!nm[i])return'';const L=Math.hypot(q[0],q[1])||1,ux=q[0]/L,uy=q[1]/L,a=ux>.35?'start':ux<-.35?'end':'middle',r0=cs/2+3,t=cut(nm[i],14),w=t.length*4.2+8,tx0=q[0]+ux*r0,by=q[1]+uy*(r0+5)+(uy>.35?5:uy<-.35?-3:2.6),rx=a==='start'?tx0-1:a==='end'?tx0-w+1:tx0-w/2,ii=/\+\d+$/.test(nm[i])?nm[i].match(/\+\d+$/)[0]:ini(nm[i]);
   return `<text x="${q[0].toFixed(1)}" y="${(q[1]+2.4).toFixed(1)}" text-anchor="middle" style="fill:#1d3d3a;font:700 ${Math.min(7.5,cs*.5).toFixed(1)}px Inter,Arial,sans-serif;pointer-events:none">${esc(ii)}</text><rect x="${rx.toFixed(1)}" y="${(by-7.4).toFixed(1)}" width="${w.toFixed(1)}" height="10" rx="5" style="fill:#fffdf8;fill-opacity:.92;stroke:#cfc3ab;stroke-width:.6"/><text x="${(a==='start'?rx+4:a==='end'?rx+w-4:rx+w/2).toFixed(1)}" y="${by.toFixed(1)}" text-anchor="${a}" style="fill:${P.ink};font:500 7px Inter,Arial,sans-serif">${esc(t)}</text>`}).join('');
  const lab=thin&&rot===0?tx(cut(m.n,mc)+'  '+o+'/'+m.cap,3.5,10,600,P.ink,`stroke:#fdfcf8;stroke-width:2.4px;paint-order:stroke`):tx(cut(m.n,mc),-cr-6,10.5,600,P.ink,`stroke:#fdfcf8;stroke-width:2.4px;paint-order:stroke`)+tx(o+'/'+m.cap,cr+13,9.5,500,P.mut,`stroke:#fdfcf8;stroke-width:2.4px;paint-order:stroke`);
  g+=`<g class="pi" data-pi="m:${m.id}" transform="translate(${p.x} ${p.y})"><g class="rg" transform="rotate(${rot})" filter="url(#sh)">${ch}${body}${deco}</g>${lab}${nt}${on&&!lk?`<line x1="0" y1="0" x2="${rh[0].toFixed(1)}" y2="${rh[1].toFixed(1)}" style="stroke:${P.mut};stroke-width:1;stroke-dasharray:3 3"/><circle class="rh" data-rh="m:${m.id}" cx="${hp[0].toFixed(1)}" cy="${hp[1].toFixed(1)}" r="10" style="fill:${P.ink};stroke:${P.bg};stroke-width:2"/><circle class="rot-h" data-rot="${m.id}" cx="${rh[0].toFixed(1)}" cy="${rh[1].toFixed(1)}" r="10" style="fill:${P.acc};stroke:${P.ink};stroke-width:2"/><text x="${rh[0].toFixed(1)}" y="${(rh[1]+4).toFixed(1)}" text-anchor="middle" style="fill:${P.ink};font:700 12px Inter,sans-serif;pointer-events:none">↻</text>`:''}${badge('m',m.id,ext.toFixed(1),(-ext).toFixed(1),on,lk)}</g>`});
 const bg=pl.bg?`<image href="${pl.bg}" x="0" y="0" width="${PW}" height="${PH}" preserveAspectRatio="xMidYMid meet" opacity="${pl.bgo??.6}"/>`:'';
 return `<svg id="planoSvg" viewBox="0 0 ${PW} ${PH}" ${full?`xmlns="http://www.w3.org/2000/svg" width="${PW*2}" height="${PH*2}"`:''} role="img" aria-label="Plano del local con ${S.mesas.length} mesas y ${pl.items.length} elementos"><defs><filter id="sh" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#000" flood-opacity=".28"/></filter><pattern id="tl" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" style="fill:none;stroke:${P.line};stroke-width:1"/></pattern><pattern id="pq" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" style="fill:#f4e7c8"/><path d="M0 0V16" style="stroke:#e5d3a8;stroke-width:1.5"/></pattern></defs><rect width="${PW}" height="${PH}" style="fill:${P.bg}"/><rect width="${PW}" height="${PH}" style="fill:url(#tl)"/>${bg}<rect x="17" y="17" width="${PW-34}" height="${PH-34}" style="fill:none;stroke:#cfe0da;stroke-width:14"/><rect x="6" y="6" width="${PW-12}" height="${PH-12}" style="fill:none;stroke:#1d1d20;stroke-width:12"/><text x="30" y="40" style="fill:${P.mut};font:500 11px Inter,Arial,sans-serif">Ancho del local: ${pl.mw} m</text>${g}</svg>`}
function tableDetail(m){
 const o=ocup(m.n),n=Math.max(m.cap,o),d=tblDim(m),pts=seatPts(m,n,12,undefined,d),ext=Math.max(...pts.map(q=>Math.max(Math.abs(q[0])*.62,Math.abs(q[1]))),d.w/2*.62,d.h/2)+10,k=Math.min(2.4,125/ext),nm=seatNames(m),rs=clampP(seatGap(pts)*.34*k,6,12);
 const P=PP,X=(v)=>(v*k).toFixed(1);
 const body=d.f==='redonda'?`<circle r="${X(d.w/2)}"`:d.f==='ovalada'?`<ellipse rx="${X(d.w/2)}" ry="${X(d.h/2)}"`:`<rect x="${X(-d.w/2)}" y="${X(-d.h/2)}" width="${X(d.w)}" height="${X(d.h)}" rx="8"`;
 const seats=pts.map((q,i)=>`<circle cx="${X(q[0])}" cy="${X(q[1])}" r="${rs}" style="fill:${i>=m.cap?'#f0a39b':i<o?'#8adbd4':'#cdeede'};stroke:${i>=m.cap?P.bad:i<o?'#4fb0a8':'#8cc5ac'};stroke-width:1.6"/>`).join('');
 const cards=pts.map((q,i)=>{if(!nm[i])return'';const cx=q[0]*k*.66,cy=q[1]*k*.66,t=nm[i].length>13?nm[i].slice(0,12)+'…':nm[i];
  return `<g><rect x="${(cx-31).toFixed(1)}" y="${(cy-9).toFixed(1)}" width="62" height="18" rx="3" style="fill:#fff;stroke:${P.acc};stroke-width:1.2"/><text x="${cx.toFixed(1)}" y="${(cy+3.5).toFixed(1)}" text-anchor="middle" style="fill:${P.ink};font:600 9px Inter,Arial,sans-serif">${esc(t)}</text></g>`}).join('');
 return `<svg viewBox="-190 -170 380 340" style="width:100%;max-width:380px;background:${P.bg};border-radius:14px" role="img" aria-label="Detalle de ${esc(m.n)}">${seats}${body} style="fill:${P.card};stroke:${P.ink};stroke-width:2"/>${cards}</svg>`}


function build3d(T,box){
 const INK='#2d2620',col=c=>new T.Color(c);
 const canvas=document.createElement('canvas');box.append(canvas);
 const R=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));
 const sc=new T.Scene();sc.background=col('#e4e1dc');
 sc.add(new T.AmbientLight(0xffffff,.95));const dl=new T.DirectionalLight(0xffffff,.55);dl.position.set(200,800,300);sc.add(dl);
 const mat=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:col(c),roughness:.9,metalness:.02},o||{}));
 const add=(geo,m,x,y,z)=>{const me=new T.Mesh(geo,m);me.position.set(x-PW/2,y,z-PH/2);sc.add(me);return me};
 const bx=(w,h,d,c,x,z,y0,o)=>add(new T.BoxGeometry(w,h,d),mat(c,o),x,(y0||0)+h/2,z);
 const mkLabel=(t,sz,w,h,bgc,bd)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');if(bgc){g.fillStyle=bgc;g.fillRect(0,0,w,h);g.strokeStyle=bd||'#d9a7b2';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6)}g.textAlign='center';g.fillStyle=INK;g.font='600 '+sz+'px Arial,sans-serif';g.fillText(String(t),w/2,h/2+sz*.35);return new T.CanvasTexture(c)};
 const label=(t,x,y,z,k)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:mkLabel(String(t).slice(0,18),46,320,100),transparent:true,depthTest:false}));sp.scale.set(150*k,47*k,1);sp.position.set(x-PW/2,y,z-PH/2);sc.add(sp)};
 const cardAt=(t,x,y,z)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:mkLabel(String(t).slice(0,13),44,256,84,'#ffffff'),transparent:true}));sp.scale.set(40,13,1);sp.position.set(x-PW/2,y,z-PH/2);sc.add(sp)};
 const floor=add(new T.PlaneGeometry(PW,PH),mat('#ece8e1'),PW/2,0,PH/2);floor.rotation.x=-Math.PI/2;
 const WH=120;bx(PW,WH,8,'#8c7571',PW/2,0,0);bx(PW,WH,8,'#e9e2da',PW/2,PH,0);bx(8,WH,PH,'#ded6cd',0,PH/2,0);bx(8,WH,PH,'#ded6cd',PW,PH/2,0);bx(PW,10,10,'#cfc6bb',PW/2,4,0);
 const HH={bano:72,banof:72,cocina:72,bar:46,entrada:4,sonido:30,musicos:14,pista:2,novios:30,otro:34};
 S.plano.items.forEach(it=>{const E=ELEM[it.k]||ELEM.otro,c=E.g==='s'?'#a99c8c':E.g==='m'?'#d9a7b2':'#d8c39a';
  if(it.k==='torta'){const r=Math.min(it.w,it.h)/2*.8;add(new T.CylinderGeometry(r,r,20,32),mat('#fff'),it.x,10,it.y);add(new T.CylinderGeometry(r*.6,r*.6,14,32),mat('#d9a7b2'),it.x,27,it.y);label(it.label,it.x,62,it.y,.8);return}
  if(it.k==='escalera'){const v=it.h>=it.w,L=v?it.h:it.w,n=Math.min(8,Math.max(3,Math.floor(L/14))),st=L/n;for(let i=0;i<n;i++){const off=-L/2+st*(i+.5);v?bx(it.w,5*(n-i),st,'#cfc8bb',it.x,it.y+off,0):bx(st,5*(i+1),it.h,'#cfc8bb',it.x+off,it.y,0)}label(it.label,it.x,50,it.y,.8);return}
  const h=HH[it.k]||34;
  if(it.k==='pista')bx(it.w,h,it.h,'#d8c39a',it.x,it.y,0,{transparent:true,opacity:.55});
  else if(it.k==='entrada')bx(it.w,h,it.h,'#9cc2a2',it.x,it.y,0);
  else bx(it.w,h,it.h,c,it.x,it.y,0);
  if(it.k==='musicos'){bx(it.w*.2,26,it.h*.35,INK,it.x-it.w*.28,it.y,14);bx(it.w*.2,26,it.h*.35,INK,it.x+it.w*.28,it.y,14)}
  if(it.k==='sonido'){bx(it.w*.28,38,it.h*.5,INK,it.x-it.w*.34,it.y,30);bx(it.w*.28,38,it.h*.5,INK,it.x+it.w*.34,it.y,30)}
  label(it.label,it.x,h+30,it.y,.8)});
 const showN=S.plano.nm!=='off';
 S.mesas.forEach(m=>{const p=S.plano.pos[m.id];if(!p)return;const d=tblDim(m),o=ocup(m.n),n=Math.min(60,Math.max(m.cap,o)),pts=seatPts(m,n,12,undefined,d),cs=Math.min(17,Math.max(9,seatGap(pts)*.8)),nm=showN?seatNames(m):[],TH=36,rdeg=(S.plano.rot&&S.plano.rot[m.id])||0,ang=rdeg*Math.PI/180,rp=pts.map(q=>rotP(q,rdeg));
  if(d.f==='redonda'||d.f==='ovalada'){const a1=add(new T.CylinderGeometry(1,1,TH,48),mat('#fbfaf6'),p.x,TH/2,p.y);a1.scale.set(d.w/2,1,d.h/2);a1.rotation.y=-ang;const a2=add(new T.CylinderGeometry(1,1,1.5,48),mat('#ffffff'),p.x,TH+.5,p.y);a2.scale.set(d.w/2+1,1,d.h/2+1);a2.rotation.y=-ang}
  else{add(new T.BoxGeometry(d.w,TH,d.h),mat('#fbfaf6'),p.x,TH/2,p.y).rotation.y=-ang;add(new T.BoxGeometry(d.w+2,1.5,d.h+2),mat('#ffffff'),p.x,TH+.5,p.y).rotation.y=-ang}
  add(new T.CylinderGeometry(5,5,12,16),mat(o>m.cap?'#c0564d':'#c98b98'),p.x,TH+7,p.y);add(new T.CylinderGeometry(9,9,3,16),mat('#6f9b78'),p.x,TH+3,p.y);
  pts.forEach((q,i)=>{const gr=new T.Group(),bad=i>=m.cap,cc=bad?'#c0564d':i<o?'#5fc7bf':'#b5e3cf';
   const seat=new T.Mesh(new T.BoxGeometry(cs,5,cs),mat(cc));seat.position.set(0,22,0);const back=new T.Mesh(new T.BoxGeometry(3,24,cs),mat(cc));back.position.set(cs/2,34,0);const base=new T.Mesh(new T.BoxGeometry(cs*.6,20,cs*.6),mat('#23272d'));base.position.set(0,10,0);
   gr.add(seat);gr.add(back);gr.add(base);gr.position.set(p.x+rp[i][0]-PW/2,0,p.y+rp[i][1]-PH/2);gr.rotation.y=-(outAng(q,d)+ang);sc.add(gr);
   if(nm[i])cardAt(nm[i],p.x+rp[i][0]*.62,TH+14,p.y+rp[i][1]*.62)});
  label(m.n+' · '+o+'/'+m.cap,p.x,TH+46,p.y,.8)});
 const cam=new T.PerspectiveCamera(42,1.5,10,6000),V=window.CAM3||(window.CAM3={th:.35,ph:1.1,rad:1050});
 let want=false;const draw=()=>{want=false;cam.position.set(V.rad*Math.sin(V.ph)*Math.sin(V.th),V.rad*Math.cos(V.ph),V.rad*Math.sin(V.ph)*Math.cos(V.th));cam.lookAt(0,0,0);R.render(sc,cam)};
 const ask=()=>{if(!want){want=true;requestAnimationFrame(draw)}};
 if(S.plano.bg){const im=new Image();im.onload=()=>{const tx=new T.Texture(im);tx.needsUpdate=true;const ia=im.width/im.height,pa=PW/PH;if(ia>=pa){tx.repeat.set(1,ia/pa);tx.offset.set(0,(1-ia/pa)/2)}else{tx.repeat.set(pa/ia,1);tx.offset.set((1-pa/ia)/2,0)}floor.material.map=tx;floor.material.color.set(0xffffff);floor.material.needsUpdate=true;ask()};im.src=S.plano.bg}
 const size=()=>{const w=box.clientWidth||600,h=box.clientHeight||400;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();ask()};
 const ro=new ResizeObserver(size);ro.observe(box);size();
 const pts=new Map();let d0=0;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const[a,b]=[...pts.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1])}};
 canvas.onpointermove=e=>{const q=pts.get(e.pointerId);if(!q)return;
  if(pts.size===1){V.th-=(e.clientX-q[0])*.006;V.ph=clampP(V.ph-(e.clientY-q[1])*.005,.08,1.45)}
  pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const[a,b]=[...pts.values()],dd=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0)V.rad=clampP(V.rad*d0/dd,250,2400);d0=dd}ask()};
 canvas.onpointerup=canvas.onpointercancel=e=>{pts.delete(e.pointerId)};
 canvas.onwheel=e=>{e.preventDefault();V.rad=clampP(V.rad*(1+Math.sign(e.deltaY)*.1),250,2400);ask()};
 return{draw,view:k=>{if(k==='top'){V.th=0;V.ph=.08;V.rad=1050}else if(k==='low'){V.th=.25;V.ph=1.38;V.rad=620}else{V.th=.35;V.ph=1.1;V.rad=1050}ask()},png:()=>{draw();return new Promise(r=>canvas.toBlob(r,'image/png'))},
  dispose:()=>{ro.disconnect();R.dispose();canvas.remove()}}}
function importBg(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('no se pudo leer la imagen'))};
 im.onload=()=>{URL.revokeObjectURL(u);const c=document.createElement('canvas');let w=1400,h=Math.round(im.height*w/im.width);if(h>w*.8){h=Math.round(w*.8);w=Math.round(im.width*h/im.height)}c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
  let q=.75,d=c.toDataURL('image/jpeg',q);while(d.length>320000&&q>.3){q-=.1;d=c.toDataURL('image/jpeg',q)}
  if(d.length>320000){no(new Error('La imagen es muy pesada, prueba con una más pequeña'));return}
  const u0=JSON.stringify(S);S.plano.bg=d;S.plano.bgo=.6;PMODE='2d';commit();toast('Imagen del local importada',u0);ok()};im.src=u})}
async function planoImg(){
 if(PMODE==='3d'&&P3){const b=await P3.png();await saveFile('plano-3d.png',b);return}
 const svg=planoSvg(PP,null,true),img=new Image();
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(new Error('no se pudo generar la imagen'));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
 const c=document.createElement('canvas');c.width=PW*2;c.height=PH*2;c.getContext('2d').drawImage(img,0,0);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));await saveFile('plano-del-local.png',blob)}
function autoSeat(){
 const u=JSON.stringify(S),units={};
 S.inv.filter(i=>i.rsvp!=='no').forEach(i=>CATM.forEach(([c])=>{const k=catN(i,c);if(k>0&&!seatOf(i,c))(units[i.g+'|'+c]=units[i.g+'|'+c]||{g:i.g,c,list:[]}).list.push([i,k])}));
 const free=m=>m.cap-ocup(m.n);let n=0,left=0;
 Object.values(units).sort((x,y)=>y.list.reduce((s,z)=>s+z[1],0)-x.list.reduce((s,z)=>s+z[1],0)).forEach(U=>{
  const size=U.list.reduce((s,z)=>s+z[1],0),ok=S.mesas.filter(m=>!m.t||m.t===U.c),pref=ok.filter(m=>m.t===U.c);
  const same=m=>S.inv.some(i=>i.g===U.g&&catN(i,U.c)>0&&seatOf(i,U.c)===m.n);
  const rank=(a,b)=>same(b)-same(a)||(b.t===U.c)-(a.t===U.c)||free(a)-free(b);
  const whole=[...ok].filter(m=>free(m)>=size).sort(rank)[0];
  U.list.forEach(([i,k])=>{const m=whole||[...ok].filter(m=>free(m)>=k).sort((a,b)=>same(b)-same(a)||(b.t===U.c)-(a.t===U.c)||free(b)-free(a))[0];if(m){setSeat(i,U.c,m.n);n+=k}else left+=k})});
 commit();toast(n+' personas acomodadas'+(left?', '+left+' sin espacio':''),u)}
function head(){
 const nm=S.cfg.nombres||'Nuestro Matrimonio';$('#hTitulo').textContent=nm;
 const p=S.cfg.nombres.split(/\s*(?:&|\sy\s|\+)\s*/i).filter(Boolean);
 $('#hMono').textContent=p.length>1?p[0].trim()[0].toUpperCase()+' & '+p[1].trim()[0].toUpperCase():'♡';
 const f=S.cfg.fecha?new Date(S.cfg.fecha+'T00:00:00').toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'';
 $('#hSub').textContent=[f,S.cfg.lugar].filter(Boolean).join(' · ')||'Agrega la fecha y el lugar en Resumen';
 tick()}
function tick(){
 const e=$('#hCount');if(!S.cfg.fecha){e.innerHTML='';return}
 const ms=new Date(S.cfg.fecha+'T00:00:00')-Date.now();
 if(ms<=0){e.innerHTML='<p class="today">'+(dias()===0?'¡Es hoy! 💍':'¡Ya están casados!')+'</p>';return}
 e.innerHTML=[[Math.floor(ms/864e5),'días'],[Math.floor(ms/36e5)%24,'horas'],[Math.floor(ms/6e4)%60,'minutos']].map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}
function render(){
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===TAB));
  $('#main').innerHTML=V[TAB]();head();bind();
}
function rerenderKeep(){
  const keep=[...document.querySelectorAll('#main input[id]:not([type=file]),#main textarea[id]')].filter(e=>e===document.activeElement||(!/^c[NFLP]$/.test(e.id)&&e.value!==e.defaultValue)).map(e=>[e.id,e.value,e===document.activeElement]);
  render();keep.forEach(([id,v,f])=>{const e=document.getElementById(id);if(e){e.value=v;if(f)e.focus()}});
}
function commit(){save();render()}
function bind(){
  const on=(s,f)=>{const e=$(s);if(e)e.onclick=f};
  document.querySelectorAll('[data-fg]').forEach(b=>b.onclick=()=>{FG=b.dataset.fg;render()});
  const fgs=$('#fgSel');if(fgs)fgs.onchange=()=>{FG=fgs.value;render()};
  document.querySelectorAll('[data-fa]').forEach(b=>b.onclick=()=>{FA=b.dataset.fa;render()});
  ['N:nombres','F:fecha','L:lugar','P:presupuesto'].forEach(x=>{const[i,k]=x.split(':'),e=$('#c'+i);if(e)e.onchange=()=>{S.cfg[k]=e.value;commit()}});
  on('#bCopy',async()=>{const t=JSON.stringify(S);try{await navigator.clipboard.writeText(t);$('#bCopy').textContent='¡Copiado!'}catch(e){const a=$('#bTxt');a.style.display='block';a.value=t;a.select()}});
  on('#bImp',()=>{const a=$('#bTxt');if(a.style.display==='none'){a.style.display='block';a.value='';return}try{const o=JSON.parse(a.value);if(o.cfg&&o.inv){const u=JSON.stringify(S);S=migrate(o);commit();toast('Respaldo restaurado',u)}else{a.value='';a.placeholder='Respaldo inválido'}}catch(e){a.value='';a.placeholder='Respaldo inválido'}});
  on('#iAdd',()=>{const n=$('#iN').value.trim();if(!n)return;S.inv.push({id:uid(),n,acomp:+$('#iA').value||0,g:clean($('#iG').value)||'Sin grupo',menu:'',mesa:'',rsvp:'pen'});commit()});
  on('#mAdd',()=>{const n=$('#mN').value.trim();if(!n||S.mesas.some(m=>m.n===n))return;S.mesas.push({id:uid(),n,cap:+$('#mC').value||10,t:$('#mT').value,f:$('#mF').value});commit()});
  on('#gAdd',()=>{const d=$('#gD').value.trim();if(!d)return;S.gas.push({id:uid(),d,c:$('#gC').value,monto:+$('#gM').value||0,pagado:+$('#gP').value||0,vence:$('#gV').value});commit()});
  on('#kAdd',()=>{const t=$('#kT').value.trim();if(!t)return;S.chk.push({id:uid(),t,done:false,m:+$('#kM').value||1});commit()});
  on('#pAdd',()=>{const n=$('#pN').value.trim();if(!n)return;S.prov.push({id:uid(),n,r:$('#pR').value.trim(),c:$('#pC').value.trim(),k:+$('#pK').value||0,est:$('#pE').value});commit()});
  on('#rAdd',()=>{const t=$('#rT').value.trim(),h=$('#rH').value;if(!t||!h)return;S.crono.push({id:uid(),h,t,r:$('#rR').value.trim()});commit()});
  on('#rTpl',()=>{CRONO0.forEach(([h,t])=>S.crono.push({id:uid(),h,t,r:''}));commit()});
  on('#iImp',()=>$('#iFile').click());
  const fi=$('#iFile');if(fi)fi.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{await startImport(f)}catch(err){fail(err)}};
  on('#iTpl',()=>templateXlsx().catch(fail));on('#iExp',()=>exportXlsx('invitados').catch(fail));on('#iCsv',()=>exportCsv().catch(fail));
  on('#iClr',()=>{modal('<h2>¿Vaciar la lista de invitados?</h2><p class="mut">Se quitan los '+S.inv.length+' invitados. Las mesas, el presupuesto y lo demás no cambian. Podrás deshacerlo unos segundos.</p><div class="row end"><button class="btn ghost" id="cX">Cancelar</button><button class="btn" id="cOK">Vaciar lista</button></div>');$('#cX').onclick=closeModal;$('#cOK').onclick=()=>{const u=JSON.stringify(S);S.inv=[];closeModal();commit();toast('Lista vaciada',u)}});
  document.querySelectorAll('[data-xl]').forEach(b=>b.onclick=()=>exportXlsx(b.dataset.xl).catch(fail));
  document.querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>exportPdf(b.dataset.pdf).catch(fail));
  document.querySelectorAll('[data-eg]').forEach(b=>b.onclick=()=>editGuest(b.dataset.eg));
  const q=$('#iQ');if(q)q.oninput=()=>{const p=q.selectionStart;FQ=q.value;render();const n=$('#iQ');n.focus();n.setSelectionRange(p,p)};
  on('#fAdd',()=>{const g=$('#fG').value,m=$('#fM').value;if(!g||!m)return;const cc=$('#fC').value;S.inv.forEach(i=>{if(i.g===g&&i.rsvp!=='no')CATM.forEach(([c])=>{if((!cc||cc===c)&&catN(i,c)>0)setSeat(i,c,m)})});commit();const mm=S.mesas.find(x=>x.n===m);toast(ocup(m)>mm.cap?'La mesa '+m+' quedó sobrepasada':'Asignado a '+m)});
  const del=(attr,key)=>document.querySelectorAll(`[${attr}]`).forEach(b=>b.onclick=()=>{const u=JSON.stringify(S);S[key]=S[key].filter(i=>i.id!=b.getAttribute(attr));if(key==='mesas')S.inv.forEach(i=>{if(!S.mesas.some(m=>m.n===i.mesa))i.mesa='';if(i.mx)for(const c in i.mx)if(!S.mesas.some(m=>m.n===i.mx[c]))i.mx[c]=''});commit();toast('Eliminado',u)});
  del('data-di','inv');del('data-dg','gas');del('data-dk','chk');del('data-dp','prov');del('data-dm','mesas');del('data-dr','crono');
  const sel=(attr,list,fld)=>document.querySelectorAll(`[${attr}]`).forEach(s=>s.onchange=()=>{S[list].find(i=>i.id==s.getAttribute(attr))[fld]=s.value;commit()});
  sel('data-rs','inv','rsvp');sel('data-mu','inv','menu');sel('data-am','inv','mesa');sel('data-ps','prov','est');
  document.querySelectorAll('[data-ck]').forEach(c=>c.onchange=()=>{S.chk.find(i=>i.id==c.dataset.ck).done=c.checked;commit()});
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{TAB=b.dataset.go;render();scrollTo(0,0)});
  const ed=(a,f)=>document.querySelectorAll(`[${a}]`).forEach(b=>b.onclick=()=>f(b.getAttribute(a)));
  ed('data-em',id=>{const m=S.mesas.find(x=>x.id==id);form('Editar mesa',[['n','Nombre',m.n],['cap','Capacidad',m.cap,'number'],['t','Para',TTL[TTK.indexOf(m.t||'')],TTL],['f','Forma',shpLabel(m.f),SHP.map(x=>x[1])]],v=>{if(!v.n||S.mesas.some(x=>x!==m&&x.n===v.n)){toast('Usa un nombre que no esté repetido');return false}S.inv.forEach(i=>{if(i.mesa===m.n)i.mesa=v.n;if(i.mx)for(const c in i.mx)if(i.mx[c]===m.n)i.mx[c]=v.n});m.n=v.n;m.t=TTK[TTL.indexOf(v.t)]||'';m.f=(SHP.find(x=>x[1]===v.f)||SHP[0])[0];m.cap=Math.max(1,+v.cap||1)})});
  ed('data-edg',id=>{const g=S.gas.find(x=>x.id==id);form('Editar gasto',[['d','Concepto',g.d],['c','Categoría',g.c,CATS],['monto','Monto',g.monto,'number'],['pagado','Pagado',g.pagado,'number'],['vence','Vence',g.vence||'','date']],v=>{if(!v.d)return false;Object.assign(g,v,{monto:+v.monto||0,pagado:+v.pagado||0})})});
  ed('data-ek',id=>{const c=S.chk.find(x=>x.id==id);form('Editar tarea',[['t','Tarea',c.t],['m','Meses antes de la boda',c.m,'number']],v=>{if(!v.t)return false;c.t=v.t;c.m=Math.max(0,+v.m||0)})});
  ed('data-ep',id=>{const p=S.prov.find(x=>x.id==id);form('Editar proveedor',[['n','Nombre',p.n],['r','Rubro',p.r],['c','Contacto',p.c],['k','Costo (CLP)',p.k,'number']],v=>{if(!v.n)return false;Object.assign(p,v,{k:+v.k||0})})});
  ed('data-er',id=>{const r=S.crono.find(x=>x.id==id);form('Editar actividad',[['h','Hora',r.h,'time'],['t','Actividad',r.t],['r','Responsable',r.r||'']],v=>{if(!v.h||!v.t)return false;Object.assign(r,v)})});
  ed('data-pg',id=>{const p=S.prov.find(x=>x.id==id),d=p.n+(p.r?' ('+p.r+')':'');if(S.gas.some(g=>g.d===d)){toast('Ese proveedor ya está en el presupuesto');return}const u=JSON.stringify(S);S.gas.push({id:uid(),d,c:'Otros',monto:+p.k||0,pagado:0,vence:''});commit();toast('Agregado al presupuesto',u)});
  ed('data-wa',id=>whatsapp(S.inv.find(x=>x.id==id)));
  on('#iMsg',()=>form('Mensaje de recordatorio',[['msg','Usa {nombre}, {pareja}, {fecha} y {lugar}',S.cfg.msg||MSG0,'area']],v=>{S.cfg.msg=v.msg}));
  document.querySelectorAll('[data-ma]').forEach(b=>b.onclick=()=>{const k=+b.dataset.ma,t=clean($('#mt'+k).value);if(!t)return;const m=MENUS[k];(S.carta.platos[m]=S.carta.platos[m]||[]).push({id:uid(),t});commit()});
  const dish=a=>{const[k,id]=a.split(':');return[MENUS[+k],id]};
  document.querySelectorAll('[data-md]').forEach(b=>b.onclick=()=>{const[m,id]=dish(b.dataset.md),u=JSON.stringify(S);S.carta.platos[m]=(S.carta.platos[m]||[]).filter(d=>d.id!=id);commit();toast('Plato eliminado',u)});
  document.querySelectorAll('[data-me]').forEach(b=>b.onclick=()=>{const[m,id]=dish(b.dataset.me),d=(S.carta.platos[m]||[]).find(x=>x.id==id);if(d)form('Editar plato',[['t','Plato',d.t]],v=>{if(!v.t)return false;d.t=v.t})});
  on('#xAdd',()=>{const t=clean($('#xT').value);if(!t)return;S.carta.extras.push({id:uid(),k:$('#xK').value,t});commit()});
  document.querySelectorAll('[data-xd]').forEach(b=>b.onclick=()=>{const u=JSON.stringify(S);S.carta.extras=S.carta.extras.filter(d=>d.id!=b.dataset.xd);commit();toast('Eliminado',u)});
  document.querySelectorAll('[data-xe]').forEach(b=>b.onclick=()=>{const d=S.carta.extras.find(x=>x.id==b.dataset.xe);if(d)form('Editar',[['k','Tipo',d.k,KINDS],['t','Descripción',d.t]],v=>{if(!v.t)return false;d.k=v.k;d.t=v.t})});
  document.querySelectorAll('[data-sm]').forEach(e=>e.onchange=()=>{const[id,c]=e.dataset.sm.split(':'),i=S.inv.find(x=>x.id==id);setSeat(i,c,e.value);commit();const m=S.mesas.find(x=>x.n===e.value);if(m&&ocup(m.n)>m.cap)toast('La mesa '+m.n+' quedó sobrepasada')});
  const sv=$('#planoSvg');
  const toSvg=ev=>{const p=sv.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(sv.getScreenCTM().inverse())};
  if(sv){
   sv.querySelectorAll('[data-pi]').forEach(g=>g.onpointerdown=ev=>{ev.preventDefault();const[t,id]=g.dataset.pi.split(':'),o=t==='m'?S.plano.pos[id]:S.plano.items.find(x=>x.id==id);if(!o)return;
    PSEL={t,id};const s0=toSvg(ev),ox=o.x,oy=o.y;let moved=false;try{g.setPointerCapture(ev.pointerId)}catch(e){}
    g.onpointermove=e=>{const p=toSvg(e);if(Math.abs(p.x-s0.x)+Math.abs(p.y-s0.y)>4)moved=true;if(!moved)return;if(isLk(t,id)){if(!g._w){g._w=1;toast('Está bloqueado 🔒. Toca el candado para moverlo')}return}o.x=Math.round(clampP(ox+p.x-s0.x,20,PW-20));o.y=Math.round(clampP(oy+p.y-s0.y,20,PH-20));g.setAttribute('transform','translate('+o.x+' '+o.y+')')};
    const end=()=>{g.onpointermove=null;g.onpointerup=null;g.onpointercancel=null;if(moved)save();render()};g.onpointerup=end;g.onpointercancel=end});
  }
  const pit=()=>S.plano.items.find(x=>x.id==(PSEL&&PSEL.id));
  if(P3){P3.dispose();P3=null}
  document.querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{PMODE=b.dataset.pm;render()});
  document.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>P3&&P3.view(b.dataset.pv));
  const c3=$('#plano3d');if(c3)lib('three').then(T=>{if(document.body.contains(c3)&&!c3.firstChild)P3=build3d(T,c3)}).catch(()=>{c3.innerHTML='<div class="empty">No se pudo cargar la vista 3D. Revisa tu conexión a internet.</div>'});
  const pM=$('#plM');if(pM)pM.onchange=()=>{S.plano.mw=clampP(+pM.value||20,3,200);commit()};
  const pW=$('#plW');if(pW)pW.onchange=()=>{const i=pit();if(i){i.w=clampP(Math.round((+pW.value||1)*ppm()),36,900);commit()}};
  const pH=$('#plH');if(pH)pH.onchange=()=>{const i=pit();if(i){i.h=clampP(Math.round((+pH.value||1)*ppm()),30,600);commit()}};
  const pD=$('#plD');if(pD)pD.onchange=()=>{const m=S.mesas.find(x=>x.id==PSEL.id);if((m.f||'redonda')==='redonda'){S.plano.rad[PSEL.id]=clampP(Math.round((+pD.value||1)*ppm()/tblDim(m,1).w),20,110)}else{const d=tblDim(m);S.plano.dm[PSEL.id]={w:clampP(Math.round((+pD.value||1)*ppm()),30,700),h:Math.round(d.h)}}commit()};
  const pD2=$('#plD2');if(pD2)pD2.onchange=()=>{const m=S.mesas.find(x=>x.id==PSEL.id),d=tblDim(m);S.plano.dm[PSEL.id]={w:Math.round(d.w),h:clampP(Math.round((+pD2.value||1)*ppm()),20,400)};commit()};
  const pC=$('#plC');if(pC)pC.onchange=()=>{const m=S.mesas.find(x=>x.id==PSEL.id);m.cap=clampP(Math.round(+pC.value||1),1,60);commit()};
  const pS=$('#plS');if(pS)pS.onchange=()=>{const m=S.mesas.find(x=>x.id==PSEL.id);m.sm=pS.value;commit()};
  const setRot=v=>{const m=S.mesas.find(x=>x.id==PSEL.id);if(!m)return;S.plano.rot=S.plano.rot||{};S.plano.rot[m.id]=((Math.round(v)%360)+360)%360;commit()};
  const pRt=$('#plRt');if(pRt)pRt.onchange=()=>setRot(+pRt.value||0);
  const rotNow=()=>(S.plano.rot&&S.plano.rot[PSEL.id])||0;
  on('#plR1',()=>setRot(rotNow()-15));on('#plR2',()=>setRot(rotNow()+15));
  if(sv)sv.querySelectorAll('[data-rot]').forEach(h=>h.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();const id=h.dataset.rot,o=S.plano.pos[id],g=h.parentNode,rg=g.querySelector('.rg');let moved=false;try{h.setPointerCapture(ev.pointerId)}catch(e){}
   h.onpointermove=e=>{const p=toSvg(e);moved=true;let a=Math.atan2(p.y-o.y,p.x-o.x)*180/Math.PI+90;a=((Math.round(a/5)*5)%360+360)%360;S.plano.rot=S.plano.rot||{};S.plano.rot[id]=a;rg.setAttribute('transform','rotate('+a+')')};
   const end=()=>{h.onpointermove=null;h.onpointerup=null;h.onpointercancel=null;if(moved)save();render()};h.onpointerup=end;h.onpointercancel=end});
  on('#plLk',()=>{toggleLk(PSEL.t,PSEL.id);commit()});
  on('#plLkA',()=>{const any=S.plano.items.some(i=>!i.lock)||S.mesas.some(m=>!isLk('m',m.id));S.plano.items.forEach(i=>i.lock=any);S.plano.lk={};if(any)S.mesas.forEach(m=>S.plano.lk[m.id]=true);commit();toast(any?'Todo bloqueado 🔒':'Todo desbloqueado 🔓')});
  if(sv)sv.querySelectorAll('[data-lk]').forEach(h=>h.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();const[t,id]=h.dataset.lk.split(':');toggleLk(t,id);PSEL={t,id};commit()});
  const plN=$('#plN');if(plN)plN.onchange=()=>{S.plano.nm=plN.value;commit()};
  on('#plBg',()=>$('#plBgF').click());
  const bgF=$('#plBgF');if(bgF)bgF.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{await importBg(f)}catch(err){fail(err)}};
  on('#plBgX',()=>{const u=JSON.stringify(S);S.plano.bg='';commit();toast('Imagen quitada',u)});
  const bgo=$('#plBgO');if(bgo){bgo.oninput=()=>{S.plano.bgo=+bgo.value/100;const im=document.querySelector('#planoSvg image');if(im)im.setAttribute('opacity',S.plano.bgo)};bgo.onchange=()=>save()}
  const pF=$('#plF');if(pF)pF.onchange=()=>{const m=S.mesas.find(x=>x.id==PSEL.id);m.f=pF.value;delete S.plano.dm[m.id];commit()};
  on('#plDr',()=>{delete S.plano.rad[PSEL.id];delete S.plano.dm[PSEL.id];commit()});
  if(sv)sv.querySelectorAll('[data-rh]').forEach(h=>h.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();const[t,id]=h.dataset.rh.split(':'),it=t==='e'?S.plano.items.find(x=>x.id==id):null,o=t==='m'?S.plano.pos[id]:it,g=h.parentNode,pr=g.querySelector('.pr');let moved=false;try{h.setPointerCapture(ev.pointerId)}catch(e){}
   h.onpointermove=e=>{const p=toSvg(e);moved=true;
    if(t==='e'){const w=clampP(Math.round(2*Math.abs(p.x-o.x)),36,900),hh=clampP(Math.round(2*Math.abs(p.y-o.y)),30,600);it.w=w;it.h=hh;pr.setAttribute('x',-w/2);pr.setAttribute('y',-hh/2);pr.setAttribute('width',w);pr.setAttribute('height',hh);h.setAttribute('cx',w/2);h.setAttribute('cy',hh/2)}
    else{const mm=S.mesas.find(x=>x.id==id),c=Math.hypot(...hpos(tblDim(mm,1))),r=clampP(Math.round(Math.hypot(p.x-o.x,p.y-o.y)/c),20,110),d=tblDim(mm,r),hp=hpos(d);S.plano.rad[id]=r;delete S.plano.dm[id];if(d.f==='redonda')pr.setAttribute('r',r);else if(d.f==='ovalada'){pr.setAttribute('rx',d.w/2);pr.setAttribute('ry',d.h/2)}else{pr.setAttribute('x',-d.w/2);pr.setAttribute('y',-d.h/2);pr.setAttribute('width',d.w);pr.setAttribute('height',d.h)}h.setAttribute('cx',hp[0]);h.setAttribute('cy',hp[1])}};
   const end=()=>{h.onpointermove=null;h.onpointerup=null;h.onpointercancel=null;if(moved)save();render()};h.onpointerup=end;h.onpointercancel=end});
  on('#plAdd',()=>{const k=$('#plK').value,E=ELEM[k],n=uid();S.plano.items.push({id:n,k,label:E.l,x:500,y:330,w:E.w,h:E.h});PSEL={t:'e',id:n};commit()});
  on('#plTpl',()=>{const u=JSON.stringify(S);let n=0;PTPL.forEach(([k,x,y])=>{if(S.plano.items.some(i=>i.k===k))return;const E=ELEM[k];S.plano.items.push({id:uid(),k,label:E.l,x,y,w:E.w,h:E.h});n++});if(!n){toast('El plano ya tiene todos los elementos básicos');return}commit();toast(n+' elementos agregados',u)});
  on('#plDis',()=>{const u=JSON.stringify(S);placeTables(true);commit();toast('Mesas ordenadas',u)});
  on('#plImg',()=>planoImg().catch(fail));
  const pl=$('#plL');if(pl)pl.onchange=()=>{const i=pit();if(i&&clean(pl.value)){i.label=clean(pl.value);commit()}};
  on('#plBig',()=>{const i=pit();if(i){i.w=Math.min(500,Math.round(i.w*1.15));i.h=Math.min(400,Math.round(i.h*1.15));commit()}});
  on('#plSm',()=>{const i=pit();if(i){i.w=Math.max(40,Math.round(i.w/1.15));i.h=Math.max(36,Math.round(i.h/1.15));commit()}});
  on('#plRot',()=>{const i=pit();if(i){[i.w,i.h]=[i.h,i.w];commit()}});
  on('#plDel',()=>{const i=pit();if(!i)return;const u=JSON.stringify(S);S.plano.items=S.plano.items.filter(x=>x!==i);PSEL=null;commit();toast('Quitado del plano',u)});
  on('#mAuto',autoSeat);
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{TAB=b.dataset.t;render()});
function skin(s){document.documentElement.dataset.skin=s;$('#hSkin').textContent=s==='marfil'?'Tema noche':'Tema marfil';try{localStorage.setItem('matrimonio-skin',s)}catch(e){}}
$('#hSkin').onclick=()=>skin(document.documentElement.dataset.skin==='marfil'?'noche':'marfil');
let sk='noche';try{sk=localStorage.getItem('matrimonio-skin')||sk}catch(e){}skin(sk);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('#main .row input:not([type=search]):not([id^=c])')){const b=e.target.closest('.row').querySelector('.btn:not(.ghost)');if(b)b.click()}});
setInterval(tick,30000);
render();
initDb();
initDl();