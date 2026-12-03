'use strict';
// ─── Pantallas: menú, elegir habilidad inicial, subir de nivel, recompensa de brecha, pausa, fin, opciones ───
const $ = id => document.getElementById(id);
const NATIVO = window.BRNative || null;   // puente de la APK (actualizador); en el navegador no está
const REC_KEY = 'brechas.records';
let records = {};
try { records = JSON.parse(localStorage.getItem(REC_KEY)) || {}; } catch (e) { records = {}; }

function pantalla(id) { for (const el of document.querySelectorAll('.pantalla')) el.style.display = el.id === id ? 'flex' : 'none'; $('btn-pausa').style.display = $('btn-ult').style.display = id || !J ? 'none' : 'block'; }
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function carta(o) {
  const hab = (id) => HABILIDADES[id], el = id => ELEMENTOS[HABILIDADES[id].elem];
  if (o.tipo === 'hab') {
    const n = J && J.hab[o.id] ? J.hab[o.id].nivel : 0;
    return { color: el(o.id).color, titulo: hab(o.id).nombre, sub: o.legado ? 'Legado del eco · ' + el(o.id).nombre : n ? `Nivel ${n} → ${n + 1}` : `Nueva · ${el(o.id).nombre}`, txt: hab(o.id).desc + ' ' + el(o.id).efecto + '.' };
  }
  if (o.tipo === 'pj') { const P = PERSONAJES[o.id], H = HABILIDADES[P.habilidad], abierto = desbloqueado(o.id);
    return { color: abierto ? ELEMENTOS[H.elem].color : '#6b6680', titulo: (abierto ? '' : '🔒 ') + P.nombre, retrato: o.id,
      sub: abierto ? `${P.vida} de vida · ${H.nombre}` : `${P.req.txt} o ${P.precio} oro`, txt: H.desc + ' ' + P.desc }; }
  if (o.tipo === 'obj') { const n = J.obj[o.id] || 0, d = OBJETOS[o.id]; return { color: '#8a8aa6', titulo: d.nombre, sub: n ? `Nivel ${n} → ${n + 1}` : 'Nuevo', txt: d.txt(d.val * (n + 1)) }; }
  if (o.tipo === 'evo') return { color: '#ffd84a', titulo: 'Evolución: ' + EVOLUCIONES[o.id].nombre, sub: hab(o.id).nombre + ' + ' + OBJETOS[EVOLUCIONES[o.id].obj].nombre, txt: EVOLUCIONES[o.id].desc };
  if (o.tipo === 'sin') return { color: el(o.a).color, color2: el(o.b).color, titulo: 'Sinergia: ' + nombreSinergia(hab(o.a).elem, hab(o.b).elem), sub: hab(o.a).nombre + ' + ' + hab(o.b).nombre,
    txt: 'Cada golpe suma el elemento de la otra, las dos pegan +30% y cada 4 s sale el ataque combinado.' };
  if (o.tipo === 'rel') return { color: '#c79bff', titulo: RELIQUIAS[o.id].icono + ' ' + RELIQUIAS[o.id].nombre, sub: 'Reliquia de brecha', txt: RELIQUIAS[o.id].desc };
  return { color: '#ff6b8a', titulo: 'Descanso', sub: '', txt: 'Vida al máximo y +10 de vida máxima.' };
}
function mostrarCartas(titulo, ops, alElegir) {
  $('cartas-titulo').textContent = titulo;
  const cont = $('cartas-lista'); cont.innerHTML = '';
  for (const o of ops) {
    const c = carta(o), b = document.createElement('button');
    b.className = 'carta';
    b.style.borderColor = c.color;
    if (c.color2) b.style.background = `linear-gradient(135deg, ${c.color}33, ${c.color2}33), #1b1530`;
    b.innerHTML = `<b style="color:${c.color}">${esc(c.titulo)}</b><small>${esc(c.sub)}</small><span>${esc(c.txt)}</span>`;
    if (c.retrato) b.insertAdjacentHTML('afterbegin', `<div class="retrato" style="background-image:url(assets/pj/${c.retrato}.png)"></div>`);
    b.onclick = () => { sonar('confirm'); pantalla(null); alElegir(o); };
    cont.appendChild(b);
  }
  pantalla('cartas');
}
function mostrarSubida(ops) { J.modo = 'elegir'; mostrarCartas('¡Subiste al nivel ' + J.nivel + '!', ops, o => { aplicarOpcion(o); J.modo = 'juego'; }); }
function mostrarRecompensa(ops) {
  const brecha = J.mundo !== 'pradera';
  J.modo = 'elegir';
  mostrarCartas(brecha ? 'Recompensa de la brecha' : 'Recompensa del desafío', ops, o => { aplicarOpcion(o); if (brecha) salirBrecha(); J.modo = 'juego'; });
}

function empezar() {
  J = null;
  const ops = Object.keys(PERSONAJES).map(id => ({ tipo: 'pj', id }));
  mostrarCartas('Elige personaje · ' + perfil.oro + ' oro', ops, o => {
    const P = PERSONAJES[o.id];
    if (!desbloqueado(o.id)) {   // bloqueado: se compra con oro o se gana con su logro
      if (perfil.oro < P.precio) { sonar('error'); return empezar(); }
      perfil.oro -= P.precio; perfil.comprados.push(o.id); guardarPerfil(); sonar('op_reward');
    }
    nuevaPartida(o.id);   // cada personaje nace con su habilidad propia
  });
}
function alPausar() {
  if (!J || J.modo === 'fin') return;
  if (J.modo === 'pausa') return seguir();
  if (J.modo !== 'juego') return;
  J.modo = 'pausa'; sonar('pause');
  const linea = (t, v) => `<li><b>${esc(t)}</b> ${esc(v)}</li>`;
  let h = '';
  for (const id in J.hab) h += linea(J.hab[id].evo ? EVOLUCIONES[id].nombre : HABILIDADES[id].nombre, J.hab[id].evo ? '★' : 'Nv ' + J.hab[id].nivel);
  for (const id in J.obj) h += linea(OBJETOS[id].nombre, 'Nv ' + J.obj[id]);
  for (const s of J.sin) h += linea('Sinergia ' + s.nombre, HABILIDADES[s.a].nombre + ' + ' + HABILIDADES[s.b].nombre);
  for (const id of J.rel) h += linea(RELIQUIAS[id].nombre, RELIQUIAS[id].desc);
  $('pausa-lista').innerHTML = h;
  pantalla('pausa');
}
function seguir() { if (J && J.modo === 'pausa') { J.modo = 'juego'; pantalla(null); } }
function alMenu() { if (J && J.modo !== 'fin') cerrarPartida(false); J = null; menu(); }
function finPartida(gano) {
  if (J.modo === 'fin') return;
  J.modo = 'fin';
  const r = records;
  r.partidas = (r.partidas || 0) + 1;
  r.mejorTiempo = Math.max(r.mejorTiempo || 0, Math.floor(J.t));
  r.mejorKills = Math.max(r.mejorKills || 0, J.kills);
  r.brechas = (r.brechas || 0) + J.brechas;
  if (gano) r.victorias = (r.victorias || 0) + 1;
  try { localStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) { /* sin guardado */ }
  sonar(gano ? 'op_victory' : 'gameover');
  $('fin-titulo').textContent = gano ? '¡Venciste al Rey de las brechas!' : 'Caíste';
  const res = typeof cerrarPartida === 'function' ? cerrarPartida(gano) : null;
  $('fin-datos').innerHTML = `Tiempo ${reloj(J.t)} · Nivel ${J.nivel} · ${J.kills} derrotados · ${J.brechas} brechas cerradas`
    + (res ? `<br><b>+${res.oro} oro</b> (tienes ${res.total})` + res.nuevos.map(t => '<br>' + esc(t)).join('') : '');
  setTimeout(() => pantalla('fin'), 600);
}
function menu() {
  const r = records;
  $('menu-oro').textContent = perfil.oro + ' oro';
  $('menu-records').textContent = r.partidas ? `Mejor: ${reloj(r.mejorTiempo || 0)} · ${r.mejorKills || 0} derrotados · ${r.victorias || 0} victorias` : '';
  pantalla('menu');
}
function opciones() {
  let info = {};
  try { info = NATIVO ? JSON.parse(NATIVO.updInfo()) : {}; } catch (e) { info = {}; }
  $('op-version').textContent = NATIVO ? `App build ${info.app || '?'} · contenido ${info.active || info.base || '?'}` : 'Versión web';
  $('op-upd').style.display = NATIVO && info.enabled ? '' : 'none';
  pantalla('opciones');
}
// Botón Atrás de Android (MainActivity): en partida pausa, en una ventana la cierra, en el menú pide salir
window.psBack = function () {
  if (J && J.modo === 'juego') { alPausar(); return 'ok'; }
  if (J && J.modo === 'pausa') { seguir(); return 'ok'; }
  if (['opciones', 'mejoras', 'logros', 'compendio'].some(id => $(id).style.display === 'flex')) { menu(); return 'ok'; }
  if ($('menu').style.display === 'flex') return 'exit';
  if (J && J.modo === 'fin') { alMenu(); return 'ok'; }
  return 'ok';
};
window.juegoSilencio = function (s) { if (s && J && J.modo === 'juego') alPausar(); };

// ajustes de gráficos y pantalla (como el menú de gráficos del port de DBZ)
const AJUSTES_UI = [
  ['fps', 'Límite de FPS', [[30, '30'], [60, '60'], [90, '90'], [120, '120'], [0, 'Sin límite']]],
  ['calidad', 'Calidad de efectos', [['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']]],
  ['bateria', 'Modo batería', [['auto', 'Automático (20%)'], ['si', 'Siempre'], ['no', 'Nunca']]],
  ['numeros', 'Números de daño', [[true, 'Sí'], [false, 'No']]],
  ['temblor', 'Temblor de cámara', [[true, 'Sí'], [false, 'No']]],
  ['dps', 'Daño por segundo en vivo', [[false, 'No'], [true, 'Sí']]],
  ['verFps', 'Mostrar FPS', [[false, 'No'], [true, 'Sí']]],
];
for (const [k, txt, ops] of AJUSTES_UI) {
  const l = document.createElement('label'); l.className = 'ajuste';
  l.innerHTML = `${txt} <select>${ops.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
  const sel = l.querySelector('select'); sel.value = String(ajustes[k]);
  sel.onchange = () => { const v = sel.value; ajustes[k] = v === 'true' ? true : v === 'false' ? false : (isNaN(+v) ? v : +v); guardarAjustes(); redimensionar(); };
  $('op-ajustes').appendChild(l);
}
$('op-sfx').value = Math.round(ajustes.sfx * 100); $('op-sfx-v').textContent = $('op-sfx').value + '%';
$('op-sfx').oninput = e => { volumen(e.target.value / 100); $('op-sfx-v').textContent = e.target.value + '%'; };
$('op-sfx').onchange = () => sonar('xp', { min: 0 });
document.addEventListener('click', e => { if (e.target.closest('.btn, #btn-pausa')) sonar('click', { vol: 0.6 }); });
$('btn-jugar').onclick = empezar;
$('btn-mejoras').onclick = pantallaMejoras;
$('btn-logros').onclick = pantallaLogros;
for (const b of document.querySelectorAll('.btn-volver')) b.onclick = menu;
$('btn-opciones').onclick = opciones;
$('btn-op-volver').onclick = menu;
$('btn-op-buscar').onclick = () => NATIVO && NATIVO.updCheck();
$('btn-op-reset').onclick = () => NATIVO && NATIVO.updReset();
$('btn-pausa').onclick = alPausar;
$('btn-ult').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); definitiva(); };
$('btn-compendio').onclick = pantallaCompendio;
$('btn-seguir').onclick = seguir;
$('btn-salir').onclick = alMenu;
$('btn-fin').onclick = alMenu;

// ── Bucle ──
let ultimo = performance.now();
let fpsVisto = 0, cuadros = 0, segFps = 0;
function bucle(ahora) {
  const max = fpsMax();
  if (max && ahora - ultimo < 1000 / max - 1.5) { requestAnimationFrame(bucle); return; }   // límite de FPS (ahorra batería)
  const dt = Math.min(0.05, (ahora - ultimo) / 1000);
  ultimo = ahora;
  cuadros++; if (ahora - segFps >= 1000) { fpsVisto = cuadros; cuadros = 0; segFps = ahora; }
  try { paso(dt); dibujar(); } catch (e) { console.error(e); }
  requestAnimationFrame(bucle);
}
redimensionar();
menu();
requestAnimationFrame(bucle);
try { NATIVO && NATIVO.updBooted(); } catch (e) { /* nada */ }   // el actualizador sabe que esta versión arrancó bien
