/* Agenda Serena — PWA de prueba, datos en localStorage.
   NO es el backend real: no hay servidor, ni pagos reales, ni notificaciones push.
   Sirve para probar las pantallas, instalarla y ver el flujo completo. */
const LS = 'agenda_serena_v1';
const HORAS = ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00'];
const $ = (id) => document.getElementById(id);
const hoyISO = () => new Date().toISOString().slice(0,10);
const dinero = (n) => '$' + Number(n||0).toLocaleString('es-MX');

function cargar(){
  try { return JSON.parse(localStorage.getItem(LS)) || null; } catch(e){ return null; }
}
function guardar(d){ localStorage.setItem(LS, JSON.stringify(d)); }
function datosIniciales(){
  return {
    perfil: { correo:'', nombre:'Daniela', apodo:'Dani', oficial:'Licenciada Nadiela',
      especialidad:'Psicóloga clínica', cedula:'1234567', foto:'', codigo:'nadiela-8f3k2',
      enlaceActivo:true, precio:550, duracion:50, tolerancia:10, recAuto:true, recMin:60,
      tema:'serena', tourVisto:false, passHash:'' },
    pacientes: [
      {id:'p1', nombre:'Mariana López', tel:'55 1111 2222', correo:'mariana@ejemplo.com',
       nacimiento:'1995-03-10', tutor:'', tutorTel:'', nota:'Olvidadiza, recordatorio 1 h antes.',
       precio:550, activo:true, cancelaciones:1, faltas:0, recPersonal:true, recMin:60}
    ],
    citas: [], solicitudes: [], pagos: [], gastos: [], fijos: [],
    avisos: [{texto:'Bienvenida a Agenda Serena. Tu guía señala cada icono.', leido:false}],
    marcas: {} // fecha -> 'disponible' | 'cerrado'
  };
}
let D = cargar() || datosIniciales();
let sesionAbierta = !!localStorage.getItem('agenda_serena_sesion');
let semanaOffset = 0, vistaActual = 'inicio', sesionEnCurso = null, temporizador = null;

function hashSimple(s){ let h=0; for(let i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))>>>0; } return 'hash-'+h; }
function edad(fecha){ if(!fecha) return ''; const n=new Date(fecha), h=new Date(); let e=h.getFullYear()-n.getFullYear(); if(h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) e--; return e+' años'; }
function saludoSegunHora(){
  const h=new Date().getHours(), a=D.perfil.apodo||D.perfil.nombre;
  const frases = h<12 ? [`Buenos días, ${a}`,`Hola, ${a}, buen día para empezar`]
    : h<19 ? [`Buenas tardes, ${a}`,`Hola de nuevo, ${a}`]
    : [`Buenas noches, ${a}`,`Ya es noche para seguir trabajando, ${a}`];
  return frases[Math.floor(Math.random()*frases.length)];
}
function esMenor(fecha){ if(!fecha) return false; return edad(fecha).startsWith('0') || parseInt(edad(fecha)) < 18; }

/* ---------- Semana abierta: se abre el domingo para lunes a sábado ---------- */
function lunesDeSemana(offset){
  const h=new Date(); h.setDate(h.getDate() - ((h.getDay()+6)%7) + offset*7); h.setHours(0,0,0,0); return h;
}
function semanaAbierta(){
  const lunes=lunesDeSemana(semanaOffset), sab=new Date(lunes); sab.setDate(lunes.getDate()+5);
  return {ini:lunes.toISOString().slice(0,10), fin:sab.toISOString().slice(0,10)};
}
function fechaEnSemanaAbierta(fecha){ const s=semanaAbierta(); return fecha>=s.ini && fecha<=s.fin; }
function diaEsVerde(fecha){
  if(D.marcas[fecha]) return D.marcas[fecha]==='disponible';
  const dia=new Date(fecha+'T12:00:00').getDay(); // 0 dom, 6 sáb
  return dia!==0 && dia!==2 && dia!==4; // ejemplo: martes y jueves cerrados (como en la especificación)
}
function horariosLibres(fecha){
  return HORAS.filter(h => !D.citas.some(c=>c.fecha===fecha && c.hora===h && c.estado!=='cancelada'));
}

/* ---------- Render ---------- */
function mostrar(id){
  ['pantalla-login','pantalla-registro','app','menuInferior'].forEach(x=>$(x).classList.add('oculto'));
  if(id==='login') $('pantalla-login').classList.remove('oculto');
  else if(id==='registro') $('pantalla-registro').classList.remove('oculto');
  else { $('app').classList.remove('oculto'); $('menuInferior').classList.remove('oculto'); mostrarVista(vistaActual); }
}
function mostrarVista(v){
  vistaActual=v;
  ['inicio','agenda','reservar','pacientes','finanzas','ajustes'].forEach(x=>$('vista-'+x).classList.add('oculto'));
  $('vista-'+v).classList.remove('oculto');
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('activo', b.dataset.vista===v));
  if(v==='inicio') renderInicio(); if(v==='agenda') renderAgenda(); if(v==='reservar') renderReservar();
  if(v==='pacientes') renderPacientes(); if(v==='finanzas') renderFinanzas(); if(v==='ajustes') renderAjustes();
}
function renderInicio(){
  $('saludo').textContent = saludoSegunHora();
  $('solLuna').textContent = (new Date().getHours()>=19 || new Date().getHours()<6) ? '🌙' : '☀️';
  const hoy=D.citas.filter(c=>c.fecha===hoyISO() && c.estado==='programada').sort((a,b)=>a.hora.localeCompare(b.hora))[0];
  const p=hoy && D.pacientes.find(x=>x.id===hoy.pacienteId);
  $('siguienteSesion').innerHTML = hoy
    ? `<b>${hoy.hora} · ${p?p.nombre:'Paciente'}</b><br><span class="muted">Precio: ${dinero(hoy.precio)} · Pago: ${hoy.pagoEstado}</span>`
    : 'No hay sesión hoy. Tu siguiente sesión aparecerá aquí.';
  const ing=D.pagos.reduce((s,p)=>s+p.monto,0), gas=D.gastos.reduce((s,g)=>s+g.monto,0);
  $('saldoCirculo').textContent = dinero(ing-gas);
  const s=semanaAbierta(); $('semanaTexto').textContent = `Semana abierta: ${s.ini} a ${s.fin} (se abre el domingo).`;
  $('diasSemana').innerHTML='';
  for(let i=0;i<6;i++){ const f=new Date(s.ini+'T12:00:00'); f.setDate(f.getDate()+i); const iso=f.toISOString().slice(0,10);
    const b=document.createElement('button'); b.className='sec '+(diaEsVerde(iso)?'dia-verde':'dia-rojo');
    b.textContent = f.toLocaleDateString('es-MX',{weekday:'short',day:'numeric'}) + (diaEsVerde(iso)?' 🟢':' 🔴');
    b.onclick=()=>{ const cs=D.citas.filter(c=>c.fecha===iso);
      $('detalleDia').innerHTML = `<b>${iso}</b><br>` + (cs.length? cs.map(c=>{const pp=D.pacientes.find(x=>x.id===c.pacienteId); return `${c.hora} · ${pp?pp.nombre:''} · ${c.estado} · ${c.pagoEstado}`;}).join('<br>') : 'Sin citas. Solo para revisar.'); };
    $('diasSemana').appendChild(b); }
  // Alertas de gastos fijos: 5 días antes
  const hoyD=new Date();
  D.fijos.forEach(f=>{ const prox=new Date(hoyD.getFullYear(), hoyD.getMonth(), f.dia); if(prox<hoyD) prox.setMonth(prox.getMonth()+1);
    const diff=Math.round((prox-hoyD)/86400000);
    if(diff<=5 && diff>=0) avisar(`⚠️ En ${diff} día(s) se paga ${f.concepto} (${dinero(f.monto)}).`); });
  const noLeidos=D.avisos.filter(a=>!a.leido).length;
  $('btnCampana').classList.toggle('tiene-aviso', noLeidos>0);
  $('avisos').innerHTML = D.avisos.slice(-3).map(a=>`<div class="card">${a.texto}</div>`).join('');
}
function avisar(texto){ D.avisos.push({texto, leido:false}); guardar(D); }
function renderAgenda(){
  $('agendaFecha').value = $('agendaFecha').value || hoyISO();
  const fecha=$('agendaFecha').value;
  $('citaHora').innerHTML = horariosLibres(fecha).map(h=>`<option>${h}</option>`).join('') || '<option>No hay horarios libres</option>';
  $('citaPaciente').innerHTML = D.pacientes.filter(p=>p.activo).map(p=>`<option value="${p.id}">${p.nombre}</option>`).join('');
  $('horariosDia').innerHTML = HORAS.map(h=>{ const oc=D.citas.some(c=>c.fecha===fecha && c.hora===h && c.estado!=='cancelada');
    return `<span class="chip ${oc?'ocupado':'libre'}">${h} ${oc?'Ocupado':'Libre'}</span>`; }).join('');
  const cs=D.citas.filter(c=>c.fecha===fecha);
  $('citasDia').innerHTML = '<h3>Citas de ese día</h3>' + (cs.length? cs.map(c=>{ const p=D.pacientes.find(x=>x.id===c.pacienteId);
    return `<div class="row"><span><b>${c.hora}</b> ${p?p.nombre:''} · ${c.estado} · ${c.pagoEstado}</span>
      <button class="sec" onclick="abrirSesion('${c.id}')">Sesión</button></div>`; }).join('') : 'Sin citas.');
}
function renderReservar(){
  $('enlaceReservaTexto').textContent = D.perfil.enlaceActivo ? 'reserva/'+D.perfil.codigo : 'Enlace apagado';
  $('enlaceReserva2').textContent = $('enlaceReservaTexto').textContent;
  $('estadoEnlace').textContent = D.perfil.enlaceActivo ? 'Enlace activo.' : 'Enlace apagado: la reserva pública no abre.';
  $('solicitudes').innerHTML = D.solicitudes.length ? D.solicitudes.map(s=>`<div class="card"><b>${s.tipo}</b> · ${s.nombre} · ${s.fecha} ${s.hora} · ${s.estado}<br>
    <button class="verde" onclick="resolverSolicitud('${s.id}',true)">Aceptar</button>
    <button class="sec" onclick="resolverSolicitud('${s.id}',false)">No aceptar</button></div>`).join('') : 'No hay solicitudes pendientes.';
}
function renderPacientes(){
  $('listaPacientes').innerHTML = D.pacientes.map(p=>`<div class="row"><span><b>${p.nombre}</b> · ${p.tel} · ${edad(p.nacimiento)} · ${dinero(p.precio)} · Cancelaciones: ${p.cancelaciones} · ${p.activo?'Activo':'Inactivo'}</span></div>
    ${p.tutor?`<span class="muted">Tutor: ${p.tutor} · ${p.tutorTel}</span>`:''}${p.nota?`<span class="muted">Nota: ${p.nota}</span>`:''}`).join('');
}
function renderFinanzas(){
  const ef=D.pagos.filter(p=>p.metodo==='efectivo').reduce((s,p)=>s+p.monto,0);
  const tr=D.pagos.filter(p=>p.metodo==='transferencia').reduce((s,p)=>s+p.monto,0);
  const gas=D.gastos.reduce((s,g)=>s+g.monto,0);
  $('finEfectivo').textContent=dinero(ef); $('finTransf').textContent=dinero(tr);
  $('finGastos').textContent=dinero(gas); $('finSobra').textContent=dinero(ef+tr-gas);
  $('finEquilibrio').textContent = 'Equilibrio: los gastos con tarjeta se cubren con lo pagado por transferencia. Si falta, revisa pacientes pendientes de pago.';
  $('listaGastosFijos').innerHTML = D.fijos.map(f=>`<div>${f.concepto} · ${dinero(f.monto)} · día ${f.dia} de cada mes</div>`).join('');
  $('listaMovimientos').innerHTML = [...D.pagos.map(p=>`Ingreso ${dinero(p.monto)} · ${p.metodo}`), ...D.gastos.map(g=>`Gasto ${dinero(g.monto)} · ${g.concepto} (${g.categoria})`)].join('<br>') || 'Sin movimientos todavía.';
}
function renderAjustes(){
  $('aOficial').value=D.perfil.oficial; $('aEspecialidad').value=D.perfil.especialidad; $('aCedula').value=D.perfil.cedula;
  $('aPrecio').value=D.perfil.precio; $('aDuracion').value=D.perfil.duracion; $('aTolerancia').value=D.perfil.tolerancia;
  $('aRecAuto').checked=D.perfil.recAuto; $('aRecMin').value=String(D.perfil.recMin);
  $('nombreProfesional').textContent=D.perfil.oficial||D.perfil.nombre;
  $('datosProfesional').textContent=`${D.perfil.especialidad} · Céd. ${D.perfil.cedula}`;
  $('avatarLetra').textContent=(D.perfil.oficial||'D').trim()[0]||'D';
  document.body.dataset.tema=D.perfil.tema;
}
function guardarAjustes(){
  D.perfil.oficial=$('aOficial').value; D.perfil.especialidad=$('aEspecialidad').value; D.perfil.cedula=$('aCedula').value;
  D.perfil.precio=Number($('aPrecio').value||0); D.perfil.duracion=Number($('aDuracion').value||50);
  D.perfil.tolerancia=Number($('aTolerancia').value||10); D.perfil.recAuto=$('aRecAuto').checked;
  D.perfil.recMin=Number($('aRecMin').value); guardar(D); renderAjustes();
}

/* ---------- Sesión en vivo: llegada -> conteo -> cobro ---------- */
window.abrirSesion = function(id){
  const c=D.citas.find(x=>x.id===id); if(!c) return;
  const p=D.pacientes.find(x=>x.id===c.pacienteId);
  const llego=confirm(`¿Llegó ${p?p.nombre:'el paciente'} a su cita de las ${c.hora}? Aceptar = sí llegó, Cancelar = no llegó`);
  if(!llego){ c.estado='no_llego'; avisar(`No llegó ${p?p.nombre:''}. Se mandó otro recordatorio.`); guardar(D); renderAgenda(); return; }
  sesionEnCurso=c; c.estado='en_curso'; guardar(D);
  $('btnFlotante').classList.remove('oculto');
  let seg=D.perfil.duracion*60;
  clearInterval(temporizador);
  temporizador=setInterval(()=>{ seg--; if(seg<=0){ clearInterval(temporizador); terminarSesion(); } },1000);
  alert('Sesión iniciada. El temporizador corre y el círculo flotante queda en primer plano dentro de la app.');
};
function terminarSesion(){
  const c=sesionEnCurso; if(!c) return;
  const metodo=prompt('Sesión finalizada. Cobro: escribe efectivo, transferencia, esperar o pagado_antes','efectivo');
  if(metodo==='esperar'){ c.pagoEstado='esperando_transferencia'; avisar('Esperando transferencia. Recordatorio activo hasta confirmar.'); }
  else if(metodo==='pagado_antes'){ c.pagoEstado='pagado_antes'; D.pagos.push({monto:c.precio, metodo:'transferencia', fecha:new Date().toISOString()}); }
  else { c.pagoEstado='pagado'; D.pagos.push({monto:c.precio, metodo: metodo==='transferencia'?'transferencia':'efectivo', fecha:new Date().toISOString()}); }
  c.estado='completada';
  const p=D.pacientes.find(x=>x.id===c.pacienteId); if(p && !p.registroAutomatico){ p.registroAutomatico=true; avisar(`Registro automático: ${p.nombre} quedó registrado tras su primera sesión.`); }
  avisar('Sesión finalizada. Recordatorio de cobro enviado.');
  sesionEnCurso=null; $('btnFlotante').classList.add('oculto'); guardar(D); renderInicio(); renderAgenda(); renderFinanzas();
}
window.resolverSolicitud = function(id, aceptar){
  const s=D.solicitudes.find(x=>x.id===id); if(!s) return;
  if(!aceptar){ s.estado='rechazada'; guardar(D); renderReservar(); return; }
  s.estado='aceptada';
  if(s.tipo==='nueva'){
    let p=D.pacientes.find(x=>x.nombre===s.nombre);
    if(!p){ p={id:'p'+Date.now(), nombre:s.nombre, tel:s.whatsapp, correo:'', nacimiento:'', tutor:'', tutorTel:'', nota:'', precio:D.perfil.precio, activo:true, cancelaciones:0, faltas:0, recpersonal:false}; D.pacientes.push(p); }
    D.citas.push({id:'c'+Date.now(), pacienteId:p.id, fecha:s.fecha, hora:s.hora, precio:D.perfil.precio, estado:'programada', pagoEstado:'pendiente'});
  } else if(s.tipo==='cancelacion'){
    const c=D.citas.find(x=>x.id===s.citaId); if(c){ c.estado='cancelada'; const p=D.pacientes.find(x=>x.id===c.pacienteId); if(p) p.cancelaciones++; }
    avisar('Espacio liberado para pacientes en espera.');
  }
  guardar(D); renderReservar(); renderAgenda();
};

/* ---------- Guía que señala cada icono ---------- */
const GUIA=[
  {sel:'#btnCampana', t:'Campana', x:'Aquí llegan tus avisos: solicitudes, llegada de pacientes y pagos.'},
  {sel:'#tour-siguiente', t:'Siguiente sesión', x:'Al entrar ya aparece tu siguiente sesión, con hora y paciente.'},
  {sel:'#tour-semana', t:'Tu semana de un vistazo', x:'Toca un día pasado o futuro para revisar rápido su agenda.'},
  {sel:'#tour-finanzas', t:'Mis finanzas', x:'Solo un círculo animado. Tócalo para ver tus finanzas completas.'},
  {sel:'nav button[data-vista="agenda"]', t:'Agenda', x:'Calendario en verde y rojo, con horarios libres y ocupados.'},
  {sel:'nav button[data-vista="reservar"]', t:'Reservar', x:'Tus solicitudes y tu enlace único de reserva para pacientes.'},
  {sel:'nav button[data-vista="pacientes"]', t:'Pacientes', x:'Datos, tutor si es menor, cancelaciones y registro automático.'},
  {sel:'nav button[data-vista="finanzas"]', t:'Finanzas', x:'Ingresos en efectivo y transferencia, gastos y lectura de tickets.'},
  {sel:'nav button[data-vista="ajustes"]', t:'Ajustes', x:'Tu nombre oficial, cédula, foto, costos, recordatorios y diseños.'},
];
let pasoGuia=0;
function iniciarGuia(){ pasoGuia=0; $('guia').classList.remove('oculto'); mostrarPaso(); }
function mostrarPaso(){
  document.querySelectorAll('.anillo').forEach(e=>e.classList.remove('anillo'));
  const p=GUIA[pasoGuia]; if(!p){ $('guia').classList.add('oculto'); return; }
  $('guiaTitulo').textContent=p.t+' ('+(pasoGuia+1)+'/'+GUIA.length+')'; $('guiaTexto').textContent=p.x;
  const el=document.querySelector(p.sel); if(el){ el.scrollIntoView({behavior:'smooth', block:'center'}); el.classList.add('anillo'); }
}
$('guiaSiguiente').onclick=()=>{ pasoGuia++; if(pasoGuia>=GUIA.length){ $('guia').classList.add('oculto'); D.perfil.tourVisto=true; guardar(D); } else mostrarPaso(); };
$('guiaAtras').onclick=()=>{ if(pasoGuia>0){ pasoGuia--; mostrarPaso(); } };

/* ---------- Eventos ---------- */
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>mostrarVista(b.dataset.vista));
$('btnCampana').onclick=()=>{ D.avisos.forEach(a=>a.leido=true); guardar(D); renderInicio(); alert(D.avisos.map(a=>a.texto).join('\n')); };
$('tour-finanzas').onclick=()=>mostrarVista('finanzas');
$('semanaAntes').onclick=()=>{ semanaOffset--; renderInicio(); };
$('semanaDespues').onclick=()=>{ semanaOffset++; renderInicio(); };
$('btnFlotante').onclick=()=>{ if(sesionEnCurso) alert('Sesión en curso. Toca "Sesión" en Agenda para terminar y cobrar.'); };

$('btnEntrar').onclick=()=>{
  const correo=$('loginCorreo').value.trim(), pass=$('loginPass').value;
  if(D.perfil.correo && correo===D.perfil.correo && D.perfil.passHash===hashSimple(pass)){
    sesionAbierta=true; localStorage.setItem('agenda_serena_sesion','1'); entrarApp();
  } else if(!D.perfil.correo){ $('loginError').textContent='Aún no tienes cuenta. Crea tu cuenta abajo.'; }
  else $('loginError').textContent='Correo o contraseña incorrectos.';
};
$('btnCrear').onclick=()=>{
  const correo=$('regCorreo').value.trim(), pass=$('regPass').value;
  if(!correo || pass.length<6){ alert('Pon un correo y una contraseña de al menos 6 caracteres.'); return; }
  D.perfil.correo=correo; D.perfil.passHash=hashSimple(pass); guardar(D); mostrar('registro');
};
$('btnCompletar').onclick=()=>{
  D.perfil.nombre=$('regNombre').value||'Daniela'; D.perfil.apodo=$('regApodo').value||D.perfil.nombre;
  D.perfil.oficial=$('regOficial').value||'Licenciada Nadiela'; D.perfil.especialidad=$('regEspecialidad').value||'Psicóloga clínica';
  D.perfil.cedula=$('regCedula').value||''; sesionAbierta=true; localStorage.setItem('agenda_serena_sesion','1');
  guardar(D); entrarApp();
};
document.querySelectorAll('[data-social]').forEach(b=>b.onclick=()=>{
  alert('Conectando con '+b.dataset.social+'… (en el backend real aquí va OAuth; en este paquete se entra directo y luego se completa el registro).');
  mostrar('registro');
});
function entrarApp(){ mostrar('app'); renderAjustes(); renderInicio(); if(!D.perfil.tourVisto) setTimeout(iniciarGuia, 600); }
$('btnRepetirGuia').onclick=iniciarGuia;

$('btnMarcarVerde').onclick=()=>{ D.marcas[$('agendaFecha').value]='disponible'; guardar(D); renderAgenda(); };
$('btnMarcarRojo').onclick=()=>{ D.marcas[$('agendaFecha').value]='cerrado'; guardar(D); renderAgenda(); };
$('btnAgendar').onclick=()=>{
  const fecha=$('agendaFecha').value, hora=$('citaHora').value, pid=$('citaPaciente').value;
  if(!fechaEnSemanaAbierta(fecha) && !confirm('Esa fecha está fuera de la semana abierta. Solo tú puedes agendarla. ¿Seguro?')) return;
  if(!diaEsVerde(fecha)){ alert('Ese día está en rojo. Elige un día en verde.'); return; }
  D.citas.push({id:'c'+Date.now(), pacienteId:pid, fecha, hora, precio:Number($('citaPrecio').value||D.perfil.precio), estado:'programada', pagoEstado:'pendiente'});
  guardar(D); renderAgenda(); renderInicio();
};
$('btnCancelarDia').onclick=()=>{
  const fecha=$('agendaFecha').value;
  if(!confirm('¿Cancelar todas las sesiones del '+fecha+' por fuerza mayor?')) return;
  D.citas.filter(c=>c.fecha===fecha && c.estado==='programada').forEach(c=>{ c.estado='cancelada'; });
  D.marcas[fecha]='cerrado';
  avisar('Por causas de fuerza mayor, las sesiones del '+fecha+' se cancelaron. No cuenta como falta.');
  guardar(D); renderAgenda();
};
$('btnAgregarPaciente').onclick=()=>{
  const nombre=$('pNombre').value.trim(); if(!nombre){ alert('Pon el nombre del paciente.'); return; }
  const nac=$('pNac').value;
  if(esMenor(nac) && !$('pTutor').value.trim()){ alert('Es menor de edad: pon el nombre del padre o tutor responsable.'); return; }
  D.pacientes.push({id:'p'+Date.now(), nombre, tel:$('pTel').value, correo:$('pCorreo').value, nacimiento:nac,
    tutor:$('pTutor').value, tutorTel:$('pTutorTel').value, nota:$('pNota').value, precio:Number($('pPrecio').value||D.perfil.precio),
    activo:true, cancelaciones:0, faltas:0, recpersonal:false});
  guardar(D); renderPacientes();
};
$('btnLeerTicket').onclick=()=>{
  const t=$('gTicket').value; const m=t.match(/\$?\s?([\d,]+\.\d{2}|[\d,]+)/);
  if(m){ $('gMonto').value=m[1].replace(/,/g,''); }
  if(/walmart/i.test(t)){ $('gConcepto').value='Compra Walmart'; $('gCategoria').value='alimentos'; }
  else if(/mercado libre/i.test(t)){ $('gConcepto').value='Compra Mercado Libre'; $('gCategoria').value='otro'; }
  alert('Ticket leído (simulado en este paquete): revisa concepto, monto y categoría antes de guardar. En el backend real lo lee una IA con visión.');
};
$('btnGuardarGasto').onclick=()=>{
  D.gastos.push({concepto:$('gConcepto').value||'Gasto', monto:Number($('gMonto').value||0), categoria:$('gCategoria').value, metodo:$('gMetodo').value, fecha:hoyISO()});
  guardar(D); renderFinanzas();
};
$('btnGuardarFijo').onclick=()=>{
  D.fijos.push({concepto:$('fConcepto').value||'Gasto fijo', monto:Number($('fMonto').value||0), dia:Number($('fDia').value||5)});
  guardar(D); renderFinanzas();
};
document.querySelectorAll('[data-tema]').forEach(b=>b.onclick=()=>{ D.perfil.tema=b.dataset.tema; guardar(D); renderAjustes(); });
['aOficial','aEspecialidad','aCedula','aPrecio','aDuracion','aTolerancia','aRecAuto','aRecMin'].forEach(id=>$(id).addEventListener('change', guardarAjustes));
$('aFoto').addEventListener('change', (e)=>{ const f=e.target.files[0]; if(!f) return;
  const r=new FileReader(); r.onload=()=>{ D.perfil.foto=r.result; guardar(D); alert('Foto guardada. Se muestra sin botón de descarga.'); }; r.readAsDataURL(f); });
$('btnRenovarCodigo').onclick=()=>{ D.perfil.codigo='nadiela-'+Math.random().toString(36).slice(2,7); guardar(D); renderReservar(); renderAjustes(); alert('Código renovado. El enlace viejo ya no funciona.'); };
$('btnApagarEnlace').onclick=()=>{ D.perfil.enlaceActivo=!D.perfil.enlaceActivo; guardar(D); renderReservar(); };
$('btnCopiarEnlace').onclick=()=>{ navigator.clipboard && navigator.clipboard.writeText(location.origin+location.pathname+'?reserva='+D.perfil.codigo); alert('Enlace copiado: reserva/'+D.perfil.codigo); };
$('btnCompartirWA').onclick=()=>{ window.open('https://wa.me/?text='+encodeURIComponent('Reserva tu cita con '+D.perfil.oficial+': reserva/'+D.perfil.codigo),'_blank'); };
$('btnCambiarPass').onclick=()=>{ const n=prompt('Nueva contraseña (mínimo 6 caracteres):'); if(n && n.length>=6){ D.perfil.passHash=hashSimple(n); guardar(D); alert('Contraseña cambiada.'); } };
$('btnCerrarSesion').onclick=()=>{ localStorage.removeItem('agenda_serena_sesion'); sesionAbierta=false; mostrar('login'); };

/* Solicitud de prueba desde el enlace (para probar sin backend) */
function simularSolicitud(){
  const s=semanaAbierta();
  D.solicitudes.push({id:'s'+Date.now(), tipo:'nueva', nombre:'Paciente de prueba', whatsapp:'55 0000 0000', fecha:s.ini, hora:'10:00', estado:'pendiente'});
  guardar(D);
}

/* Inicio */
if('serviceWorker' in navigator){ navigator.serviceWorker.register('./service-worker.js').catch(()=>{}); }
guardar(D);
if(sesionAbierta) entrarApp(); else mostrar('login');
