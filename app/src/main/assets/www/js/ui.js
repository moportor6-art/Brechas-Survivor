'use strict';
// ─── Pantallas: menú, elegir habilidad inicial, subir de nivel, recompensa de brecha, pausa, fin, opciones ───
const $ = id => document.getElementById(id);
const NATIVO = window.BRNative || null;   // puente de la APK (actualizador); en el navegador no está
const REC_KEY = 'brechas.records';
let records = {};
try { records = JSON.parse(localStorage.getItem(REC_KEY)) || {}; } catch (e) { records = {}; }

function pantalla(id) { for (const el of document.querySelectorAll('.pantalla')) el.style.display = el.id === id ? 'flex' : 'none'; $('btn-pausa').style.display = $('btn-ult').style.display = $('btn-vel').style.display = $('btn-zoom').style.display = id || !J ? 'none' : 'block'; }
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function carta(o) {
  const hab = (id) => HABILIDADES[id], el = id => ELEMENTOS[HABILIDADES[id].elem];
  if (o.tipo === 'hab') {
    const n = J && J.hab[o.id] ? J.hab[o.id].nivel : 0, H = hab(o.id);
    const NOM = { dano: 'Daño', n: 'Cantidad', cd: 'Recarga', radio: 'Área', largo: 'Largo' };
    const cambios = n ? Object.keys(NOM).filter(k => Array.isArray(H[k]) && H[k][n - 1] !== H[k][n]).map(k => `${NOM[k]} ${H[k][n - 1]}→${H[k][n]}`).join(' · ') : '';
    if (cambios) return { color: el(o.id).color, titulo: H.nombre, sub: `Nivel ${n} → ${n + 1}`, txt: cambios };
    return { color: el(o.id).color, titulo: hab(o.id).nombre, sub: o.legado ? 'Legado del eco · ' + el(o.id).nombre : n ? `Nivel ${n} → ${n + 1}` : `Nueva · ${el(o.id).nombre}`, txt: hab(o.id).desc + ' ' + el(o.id).efecto + '.' };
  }
  if (o.tipo === 'pj') { const P = PERSONAJES[o.id], H = HABILIDADES[P.habilidad], abierto = desbloqueado(o.id);
    return { color: abierto ? ELEMENTOS[H.elem].color : '#6b6680', titulo: (abierto ? '' : '🔒 ') + (abierto || !P.secreto ? P.nombre : '???'), retrato: o.id,
      sub: abierto ? `${P.vida} de vida · ${H.nombre}` : P.secreto ? P.req.txt : `${P.req.txt} o ${P.precio} oro`, txt: H.desc + ' ' + P.desc, retrato: trajeDe(o.id) }; }
  if (o.tipo === 'obj') { const n = J.obj[o.id] || 0, d = OBJETOS[o.id];
    if (d.exclusivo) return { color: '#e0b030', color2: '#b06cff', titulo: '✦ ' + d.nombre, sub: `Exclusivo de ${PERSONAJES[d.exclusivo].nombre} · ` + (n ? `Nivel ${n} → ${n + 1}` : 'Nuevo'), txt: d.txt(d.val * (n + 1)) };
    return { color: '#8a8aa6', titulo: d.nombre, sub: n ? `Nivel ${n} → ${n + 1}` : 'Nuevo', txt: d.txt(d.val * (n + 1)) }; }
  if (o.tipo === 'evo') return { color: '#ffd84a', titulo: 'Evolución: ' + EVOLUCIONES[o.id].nombre, sub: hab(o.id).nombre + ' + ' + OBJETOS[EVOLUCIONES[o.id].obj].nombre, txt: EVOLUCIONES[o.id].desc };
  if (o.tipo === 'sin') return { color: el(o.a).color, color2: el(o.b).color, titulo: 'Sinergia: ' + nombreSinergia(hab(o.a).elem, hab(o.b).elem), sub: hab(o.a).nombre + ' + ' + hab(o.b).nombre,
    txt: 'Cada golpe suma el elemento de la otra, las dos pegan +30% y cada 4 s: ' + FORMA_TXT[formaSinergia(hab(o.a).elem, hab(o.b).elem)] + '.' };
  if (o.tipo === 'tienda') return cartaTienda(o);
  if (o.tipo === 'union') { const u = UNIONES[o.id]; return { color: u.color, color2: ELEMENTOS[u.elem].color, titulo: 'Unión: ' + u.nombre, sub: HABILIDADES[u.a].nombre + ' + ' + HABILIDADES[u.b].nombre, txt: u.desc }; }
  if (o.tipo === 'limite') return { color: '#ff9a3a', titulo: 'Límite superado', sub: LIMITE.find(l => l.id === o.id).t, txt: 'Todo está al máximo: esta mejora se puede repetir sin fin.' };
  if (o.tipo === 'arcana') return { color: '#b06cff', titulo: ARCANAS[o.id].nombre, sub: 'Arcana', txt: ARCANAS[o.id].desc };
  if (o.tipo === 'mut') return { color: '#ff4a8a', color2: '#7a5cff', titulo: 'Mutación: ' + MUTACIONES[o.id].nombre, sub: 'Premio de brecha aberrante', txt: MUTACIONES[o.id].desc };
  if (o.tipo === 'rel') return { color: '#d8c8a8', titulo: RELIQUIAS[o.id].nombre, sub: 'Reliquia de brecha', txt: RELIQUIAS[o.id].desc };
  return { color: '#ff6b8a', titulo: 'Descanso', sub: '', txt: 'Vida al máximo y +10 de vida máxima.' };
}
function mostrarCartas(titulo, ops, alElegir) {
  $('cartas-titulo').textContent = titulo; $('cartas-extra').innerHTML = ''; $('cartas').classList.remove('desterrando');
  const cont = $('cartas-lista'); cont.innerHTML = '';
  for (const o of ops) {
    const c = carta(o), b = document.createElement('button');
    b.className = 'carta';
    b.style.borderColor = c.color;
    if (c.color2) b.style.background = `linear-gradient(135deg, ${c.color}33, ${c.color2}33), #1b1530`;
    b.innerHTML = `<b style="color:${c.color}">${esc(c.titulo)}</b><small>${esc(c.sub)}</small><span>${esc(c.txt)}</span>`;
    if (c.retrato) b.insertAdjacentHTML('afterbegin', `<div class="retrato" style="background-image:url(assets/pj/${c.retrato}.png)"></div>`);
    else {   // icono propio (en las sinergias, los dos; en las habilidades, su elemento en la esquina)
      const ics = o.tipo === 'sin' ? [ICONO_HAB[o.a], ICONO_HAB[o.b]] : [iconoDe(o)].filter(Boolean);
      const el = (o.tipo === 'hab' || o.tipo === 'evo') && ICONO_ELEM[HABILIDADES[o.id].elem];
      if (ics.length) b.insertAdjacentHTML('afterbegin', `<div class="carta-ico${o.tipo === 'evo' ? ' evo' : ''}">${ics.map(n => `<img src="${urlIcono(n)}" alt="">`).join(o.tipo === 'sin' ? '<span>+</span>' : '')}${el ? `<img class="elem" src="${urlIcono(el)}" alt="">` : ''}</div>`);
    }
    b.onclick = () => { sonar('confirm'); pantalla(null); alElegir(o); if (J && J.modo === 'juego') pantalla(null); };   // al empezar, J recién existe: ahí aparecen ★ y II
    cont.appendChild(b);
  }
  pantalla('cartas');
}
// Subida de nivel con Rerrolar (otras 3 cartas), Saltar (te curas un 15%) y Desterrar (esa carta no vuelve en la partida)
function mostrarSubida(ops, titulo) {
  J.modo = 'elegir'; J.desterrando = false;
  const t = titulo || '¡Subiste al nivel ' + J.nivel + '!';
  mostrarCartas(t, ops, o => {
    if (J.desterrando) {   // la carta elegida se destierra y salen otras
      J.desterrados.add(o.tipo + ':' + (o.id || '')); J.cargas.desterrar--; sonar('break');
      return mostrarSubida(opcionesNivel(), t);
    }
    aplicarOpcion(o); J.modo = 'juego';
  });
  const C = J.cargas, b = (id, txt, n, ok = n > 0) => `<button class="btn gris chico" id="${id}"${ok ? '' : ' disabled'}>${txt} (${n})</button>`;
  $('cartas-extra').innerHTML = b('x-rerrolar', '🎲 Rerrolar', C.rerrolar) + b('x-saltar', '⏭ Saltar', C.saltar) + b('x-desterrar', '✖ Desterrar', C.desterrar);
  $('x-rerrolar').onclick = () => { C.rerrolar--; sonar('select'); mostrarSubida(opcionesNivel(), t); };
  $('x-saltar').onclick = () => { C.saltar--; curar(J.p.vidaMax * 0.15); sonar('heal'); pantalla(null); J.modo = 'juego'; };
  $('x-desterrar').onclick = () => { J.desterrando = !J.desterrando; $('cartas').classList.toggle('desterrando', J.desterrando); $('cartas-titulo').textContent = J.desterrando ? 'Toca la carta que quieres desterrar' : t; };
}
function mostrarRecompensa(ops) {
  const brecha = J.mundo !== 'pradera';
  J.modo = 'elegir';
  mostrarCartas(brecha ? 'Recompensa de la brecha' : 'Recompensa del desafío', ops, o => { aplicarOpcion(o); if (brecha) salirBrecha(); J.modo = 'juego'; });
}

let modoCoop = false;
// Jugar abre la pantalla Preparar (menu.js). En cooperativo, al darle Jugar ahí, el jugador 2 elige con las cartas.
function empezar(p1 = null) {
  if (!p1) return abrirPreparar();
  J = null;
  const ops = Object.keys(PERSONAJES).map(id => ({ tipo: 'pj', id }));
  mostrarCartas('Jugador 2: elige personaje', ops, o => {
    const P = PERSONAJES[o.id];
    if (!desbloqueado(o.id)) {   // bloqueado: se compra con oro o se gana con su logro
      if (perfil.oro < P.precio) { sonar('error'); return empezar(p1); }
      perfil.oro -= P.precio; perfil.comprados.push(o.id); guardarPerfil(); sonar('op_reward');
    }
    nuevaPartida(p1); iniciarCoop(o.id);
  });
}
function alPausar() {
  if (!J || J.modo === 'fin') return;
  if (J.modo === 'pausa') return seguir();
  if (J.modo !== 'juego') return;
  J.modo = 'pausa'; sonar('pause'); guardarPartida();
  const linea = (t, v, ic) => `<li>${ic ? `<img class="li-ico" src="${urlIcono(ic)}" alt="">` : ''}<b>${esc(t)}</b> ${esc(v)}</li>`;
  let h = '';
  for (const id in J.hab) if (J.hab[id].union) { const u = unionDe(J.hab[id]); h += linea('Unión ' + u.nombre, `${HABILIDADES[u.a].nombre} + ${HABILIDADES[u.b].nombre} · ${FIRMA_TXT[u.firma]}`, ICONO_HAB[id]); }
  else if (!J.hab[id].absorbida) h += linea(J.hab[id].union || (J.hab[id].evo ? EVOLUCIONES[id].nombre : HABILIDADES[id].nombre), J.hab[id].evo ? '★' : 'Nv ' + J.hab[id].nivel, ICONO_HAB[id]);
  for (const id in J.obj) h += linea(OBJETOS[id].nombre, 'Nv ' + J.obj[id], ICONO_OBJ[id]);
  h += lineasGuardian(); h += lineasMutaciones();
  for (const s of J.sin) h += linea('Sinergia ' + s.nombre, HABILIDADES[s.a].nombre + ' + ' + HABILIDADES[s.b].nombre, 'e-twin');
  for (const id of J.rel) h += linea(RELIQUIAS[id].nombre, RELIQUIAS[id].desc, ICONO_REL[id]);
  for (const id of J.arcanas || []) h += linea('Arcana · ' + ARCANAS[id].nombre, ARCANAS[id].desc, ARCANAS[id].ico);
  $('pausa-lista').innerHTML = h;
  // estadísticas actuales (como la ficha de la pausa de Vampire Survivors)
  const pc = v => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%', p = J.p;
  const stat = (ic, t, v) => `<div class="stat"><img src="${urlIcono(ic)}" alt=""><span>${t}</span><b>${v}</b></div>`;
  $('pausa-stats').innerHTML = `<div class="stat-cab">${esc(MODOS[J.modoJuego].nombre)} · ${esc((MAPAS[J.mapa.id] || MUNDOS[J.mundo]).nombre)} · ${reloj(J.t)}</div>`
    + stat('st-charm', 'Vida', `${Math.ceil(p.vida)}/${Math.round(p.vidaMax)}`) + stat('c-knuckle', 'Daño', pc(st.dano() - 1)) + stat('u-hourglass', 'Recarga', pc(-(1 - st.cd())))
    + stat('research', 'Área', pc(st.area() - 1)) + stat('dash', 'Velocidad', Math.round(st.vel())) + stat('u-clover', 'Crítico', Math.round(st.crit() * 100) + '% ×' + st.critX().toFixed(1))
    + stat('c-lodestone', 'Imán', Math.round(st.iman())) + stat('st-shield', 'Armadura', (J.obj.armadura || 0) * OBJETOS.armadura.val + (J.armBase || 0))
    + statsExtra(stat, pc) + stat('gold', 'Oro', '×' + (J.mulOro || 1).toFixed(2)) + stat('map-boss', 'Bajas', J.kills) + stat('maldicion', 'Maldición', J.maldicion || 0);
  pantalla('pausa');
}
function seguir() { if (J && J.modo === 'pausa') { J.modo = 'juego'; pantalla(null); } }
function salirGuardando() { guardarPartida(); J = null; menu(); }   // la partida queda para Continuar
function alMenu() { if (J && J.modo !== 'fin') { cerrarPartida(false); borrarPartida(); } J = null; menu(); }
function finPartida(gano) {
  if (J.modo === 'fin') return;
  J.modo = 'fin'; J.gano = gano; borrarPartida();
  const r = records, antes = r.partidas ? { t: r.mejorTiempo || 0, k: r.mejorKills || 0, n: r.mejorNivel || 0 } : null;
  r.partidas = (r.partidas || 0) + 1;
  r.mejorTiempo = Math.max(r.mejorTiempo || 0, Math.floor(J.t));
  r.mejorKills = Math.max(r.mejorKills || 0, J.kills);
  r.mejorNivel = Math.max(r.mejorNivel || 0, J.nivel);
  r.brechas = (r.brechas || 0) + J.brechas;
  if (gano) r.victorias = (r.victorias || 0) + 1;
  try { localStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) { /* sin guardado */ }
  sonar(gano ? 'op_victory' : 'gameover');
  vibrar(gano ? 600 : 300, 1);
  $('fin-titulo').textContent = gano ? '¡Venciste ' + vencerFinal() + '!' : 'Caíste';
  $('fin-sub').textContent = gano ? (FINALES[J.mapa.id] || PERSONAJES[J.pj].nombre + ' sale de la última brecha con vida.') + (J.reto ? ' · Reto superado: ' + RETOS[J.reto].nombre : '') : `La brecha reclamó a ${PERSONAJES[J.pj].nombre} a los ${reloj(J.t)}.`;
  $('fin').classList.toggle('gano', !!gano); $('fin').classList.toggle('perdio', !gano);
  $('fin-retrato').style.backgroundImage = `url(assets/pj/${J.hoja || J.pj}.png)`;
  const res = typeof cerrarPartida === 'function' ? cerrarPartida(gano) : null;
  // casillas con récord: se marcan si superan lo mejor que tenías (en la primera partida no hay nada que superar)
  const casilla = (ico, nom, v, rec, i) => `<div class="fin-casilla" style="animation-delay:${0.35 + i * 0.12}s"><img src="${urlIcono(ico)}" alt=""><b>${v}</b><small>${nom}</small>${rec ? '<i class="record">¡Nuevo récord!</i>' : ''}</div>`;
  $('fin-stats').innerHTML = [['u-hourglass', 'Tiempo', reloj(J.t), antes && Math.floor(J.t) > antes.t], ['level', 'Nivel', J.nivel, antes && J.nivel > antes.n],
    ['map-boss', 'Derrotados', J.kills, antes && J.kills > antes.k], ['map-portal', 'Brechas', J.brechas, false], ['gold', 'Oro', res ? '+' + res.oro : Math.floor(J.oroGanado || 0), false]]
    .map((c, i) => casilla(...c, i)).join('');
  $('fin-datos').innerHTML = cerrarDiario(gano) + (res ? `<span class="fin-oro">Tienes ${res.total} oro</span>` + res.nuevos.map(t => '<br>' + esc(t)).join('') : '') + tablaDano();
  setTimeout(() => pantalla('fin'), 600);
}
function menu() {
  const r = records;
  $('menu-oro').innerHTML = `<img class="menu-ico" src="assets/objetos/moneda.png" alt="">${perfil.oro}`;
  const pg = partidaGuardada();
  $('btn-continuar').style.display = pg ? '' : 'none';
  if (pg) $('btn-continuar').innerHTML = `<img class="menu-ico" src="${urlIcono('map-portal')}" alt="">Continuar · ${esc(PERSONAJES[pg.pj].nombre)} ${reloj(pg.t)} · Nv ${pg.nivel}`;
  $('menu-records').textContent = r.partidas ? `Mejor ${reloj(r.mejorTiempo || 0)} · ${r.mejorKills || 0} bajas · ${r.victorias || 0} victorias` : 'Primera incursión';
  $('menu-records').style.display = '';
  const pj = PERSONAJES[perfil.ultimoPj] ? perfil.ultimoPj : 'caminante';
  $('menu-pj-nombre').textContent = PERSONAJES[pj].nombre; $('menu-pj-hab').innerHTML = `<img class="menu-ico" src="${urlIcono(ICONO_HAB[PERSONAJES[pj].habilidad])}" alt="">${esc(HABILIDADES[PERSONAJES[pj].habilidad].nombre)}`;
  $('m-sfx').classList.toggle('off', !ajustes.sfx); $('m-mus').classList.toggle('off', !ajustes.mus);
  pantalla('menu');
}
let opDesde = 'menu';
function opciones(desde) {
  if (typeof desde === 'string') opDesde = desde;
  let info = {};
  try { info = NATIVO ? JSON.parse(NATIVO.updInfo()) : {}; } catch (e) { info = {}; }
  $('op-version').textContent = NATIVO ? `App build ${info.app || '?'} · contenido ${info.active || info.base || '?'}` : 'Versión web';
  $('op-upd').style.display = NATIVO && info.enabled ? '' : 'none';
  pantalla('opciones');
}
// Botón Atrás de Android (MainActivity): en partida pausa, en una ventana la cierra, en el menú pide salir
window.psBack = function () {
  if (window.EditorHUD && EditorHUD.abierto) { EditorHUD.cerrar(); return 'ok'; }
  if ($('graficos').style.display === 'flex') { cerrarGraficos(); return 'ok'; }
  if (['respaldo', 'creditos', 'historial'].some(id => $(id).style.display === 'flex')) { opciones(); return 'ok'; }
  if ($('opciones').style.display === 'flex') { cerrarOpciones(); return 'ok'; }   // (antes que la pausa: desde ahí también se abre)
  if (J && J.modo === 'consejo') { cerrarConsejo(); return 'ok'; }
  if (J && J.modo === 'juego') { alPausar(); return 'ok'; }
  if (J && J.modo === 'pausa') { seguir(); return 'ok'; }
  if (['mejoras', 'logros', 'compendio', 'trajes', 'preparar', 'salir'].some(id => $(id).style.display === 'flex')) { menu(); return 'ok'; }
  if ($('menu').style.display === 'flex') { $('m-salir').click(); return 'ok'; }
  if (J && J.modo === 'fin') { alMenu(); return 'ok'; }
  return 'ok';
};
window.juegoSilencio = function (s) { silenciarMusica(s); if (s) guardarPartida(); if (s && J && J.modo === 'juego') alPausar(); };

$('btn-op-gfx').onclick = () => pantallaGraficos('opciones');
$('btn-p-op').onclick = () => opciones('pausa');
// pestañas de Opciones: cada grupo en su panel
for (const b of document.querySelectorAll('.op-pes')) b.onclick = () => { for (const x of document.querySelectorAll('.op-pes')) x.classList.toggle('on', x === b); for (const pn of document.querySelectorAll('.op-panel')) pn.hidden = pn.dataset.p !== b.dataset.p; sonar('select'); };
// Salir del juego (menú): en la app cierra; en el navegador solo se puede cerrar la pestaña
$('m-salir').onclick = () => { $('salir-web').textContent = NATIVO ? '' : (NATIVO === null ? 'En el navegador, cierra la pestaña para salir.' : ''); pantalla('salir'); };
$('btn-salir-no').onclick = menu;
$('btn-salir-si').onclick = () => { guardarPerfil(); try { if (NATIVO && NATIVO.salir) return NATIVO.salir(); } catch (e) { /* sin puente */ } window.close(); $('salir-web').textContent = 'En el navegador, cierra la pestaña para salir.'; };
$('btn-otra').onclick = () => { const pj = J ? J.pj : perfil.ultimoPj; alMenu(); nuevaPartida(pj); pantalla(null); };
$('btn-gfx-volver').onclick = cerrarGraficos;
$('btn-p-hud').onclick = () => EditorHUD.abrir();
$('op-sfx').value = Math.round(ajustes.sfx * 100); $('op-sfx-v').textContent = $('op-sfx').value + '%';
$('op-sfx').oninput = e => { volumen(e.target.value / 100); $('op-sfx-v').textContent = e.target.value + '%'; };
$('op-sfx').onchange = () => sonar('xp', { min: 0 });
$('op-mus').value = Math.round(ajustes.mus * 100); $('op-mus-v').textContent = $('op-mus').value + '%';
$('op-mus').oninput = e => { ajustes.mus = e.target.value / 100; guardarAjustes(); $('op-mus-v').textContent = e.target.value + '%'; };
document.addEventListener('click', e => { if (e.target.closest('.btn, #btn-pausa')) sonar('click', { vol: 0.6 }); });
$('btn-jugar').onclick = () => empezar();
$('btn-diario').onclick = jugarDiario;
$('btn-op-respaldo').onclick = pantallaRespaldo; $('btn-op-historial').onclick = pantallaHistorial; $('btn-op-creditos').onclick = pantallaCreditos;
$('btn-resp-copiar').onclick = copiarRespaldo; $('btn-resp-bajar').onclick = descargarRespaldo; $('btn-resp-importar').onclick = importarRespaldo;
for (const id of ['btn-resp-volver', 'btn-cred-volver', 'btn-hist-volver']) $(id).onclick = opciones;
$('btn-mejoras').onclick = pantallaMejoras;
$('btn-logros').onclick = pantallaLogros;
for (const b of document.querySelectorAll('.btn-volver')) b.onclick = menu;
$('btn-opciones').onclick = () => opciones('menu');
const cerrarOpciones = () => (opDesde === 'pausa' && J && J.modo === 'pausa' ? pantalla('pausa') : menu());
$('btn-op-volver').onclick = cerrarOpciones;
$('btn-op-buscar').onclick = () => NATIVO && NATIVO.updCheck();
$('btn-op-reset').onclick = () => NATIVO && NATIVO.updReset();
$('btn-pausa').onclick = alPausar;
$('btn-zoom').onclick = cambiarZoom; pintarBotonZoom();
$('btn-vel').onclick = () => { ajustes.rapido = !ajustes.rapido; guardarAjustes(); pintarBotonVel(); };
pintarBotonVel();
$('btn-ult').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); definitiva(); };
$('btn-ult2').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); definitivaP2(); };
$('btn-compendio').onclick = pantallaCompendio;
$('prep-volver').onclick = $('prep-volver2').onclick = menu;
$('prep-jugar').onclick = jugarPreparar;
vitrina($('menu-pj'), () => (PERSONAJES[perfil.ultimoPj] ? perfil.ultimoPj : 'caminante'));
vitrina($('prep-pj'), () => prepPj || 'caminante');
// silenciar rápido desde el menú (recuerda el volumen anterior)
$('m-sfx').onclick = () => { ajustes.sfxAntes = ajustes.sfx || ajustes.sfxAntes || 0.7; ajustes.sfx = ajustes.sfx ? 0 : ajustes.sfxAntes; guardarAjustes(); menu(); };
$('m-mus').onclick = () => { ajustes.musAntes = ajustes.mus || ajustes.musAntes || 0.5; ajustes.mus = ajustes.mus ? 0 : ajustes.musAntes; guardarAjustes(); menu(); };
$('btn-trajes').onclick = pantallaTrajes;
$('btn-seguir').onclick = seguir;
$('btn-salir').onclick = salirGuardando;
$('btn-rendirse').onclick = () => { if (J) finPartida(false); };
$('btn-consejo').onclick = cerrarConsejo;
$('op-consejos').value = ajustes.consejos ? '1' : '0';
$('op-arcanas').value = ajustes.arcanas === false ? '0' : '1';
$('op-apuntado').value = ajustes.apuntado || 'auto';
$('op-apuntado').onchange = e => { ajustes.apuntado = e.target.value; guardarAjustes(); };
$('op-vibrar').value = ajustes.vibrar === false ? '0' : '1';
$('op-vibrar').onchange = e => { ajustes.vibrar = e.target.value === '1'; guardarAjustes(); vibrar(80); };
$('op-arcanas').onchange = e => { ajustes.arcanas = e.target.value === '1'; guardarAjustes(); };
$('op-consejos').onchange = e => { ajustes.consejos = e.target.value === '1'; guardarAjustes(); };
$('btn-op-consejos').onclick = () => { perfil.consejos = {}; guardarPerfil(); ajustes.consejos = true; guardarAjustes(); $('op-consejos').value = '1'; sonar('confirm'); };
$('btn-continuar').onclick = () => { if (!continuarPartida()) menu(); };
$('btn-fin').onclick = alMenu;

// ── Bucle ──
let ultimo = performance.now();
// Límite de FPS (como el port de DBZ): se acumula el tiempo y se dibuja cuando toca, con media vuelta de pantalla de
// margen; así en monitores de 75/100/144 Hz el tope de 60 da 60 parejos. La lógica usa el tiempo real: misma velocidad.
let fpsVisto = 0, cuadros = 0, segFps = 0, prevRaf = 0, acum = 0, rafDt = 16.7;
function bucle(ahora) {
  const d = prevRaf ? ahora - prevRaf : 0; prevRaf = ahora;
  if (d > 0 && d < 100) rafDt += (d - rafDt) * 0.1;
  const max = fpsMax();
  if (max) {
    const iv = 1000 / max; acum += d;
    if (d && acum < iv - rafDt / 2) { requestAnimationFrame(bucle); return; }
    acum = Math.min(acum - iv, iv); if (acum < -iv) acum = 0;
  }
  const dt = Math.min(0.05, (ahora - ultimo) / 1000);
  ultimo = ahora;
  cuadros++; if (ahora - segFps >= 500) { fpsVisto = Math.round(cuadros * 1000 / (ahora - segFps)); cuadros = 0; segFps = ahora; }
  try { if (velocidadJuego() > 1) { paso(dt * 0.75); paso(dt * 0.75); } else paso(dt); dibujar(); } catch (e) { console.error(e); }
  requestAnimationFrame(bucle);
}
redimensionar();
menu();
requestAnimationFrame(bucle);
try { NATIVO && NATIVO.updBooted(); } catch (e) { /* nada */ }   // el actualizador sabe que esta versión arrancó bien
