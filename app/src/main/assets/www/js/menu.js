'use strict';
// ─── Menú (rediseño v0.14) ───
// Lo mejor de cada port: el mundo vivo detrás del menú (PokéSurvivor), panel con el personaje en grande y botones
// grandes + rejilla de accesos (DBZ), tarjetas de personaje con cinta de bloqueado (One Piece) y una sola pantalla
// para preparar la partida (mapa, modo, personaje, cooperativo y maldición) con la barra de Jugar fija abajo (DBZ).

// ── Fondo vivo: el mapa elegido, con monstruos paseando, cámara lenta y penumbra ──
let DEMO = null;
function fondoMenu() {
  const id = MAPAS[perfil.mapa] ? perfil.mapa : 'camposanto';
  if (!DEMO || DEMO.id !== id) {
    DEMO = { id, mapa: generarMapa('menu|' + id, id), t: 0, ult: performance.now(), bichos: [] };
    const tipos = id === 'camposanto' ? ['zombi', 'esqueleto', 'm_fantasma', 'm_arana', 'm_cabeza', 'm_cuervo'] : id === 'torre' ? ['esqueleto', 'm_murcielago', 'm_ojo', 'm_fatuo', 'vampiro', 'm_cuervo'] : ['zombi', 'goblin', 'm_baba', 'm_murcielago', 'lobo', 'm_seta'];
    for (let i = 0; i < 14; i++) {
      const [x, y] = puntoLibre(azar(-250, 250), azar(-180, 180), 0, 120, 14, DEMO.mapa);
      DEMO.bichos.push({ hoja: tipos[i % tipos.length], x, y, dx: 0, dy: 0, paso: Math.random() * 8, t: 0 });
    }
  }
  const ahora = performance.now(), dt = Math.min(0.05, (ahora - DEMO.ult) / 1000); DEMO.ult = ahora; DEMO.t += dt;
  cam.x = Math.cos(DEMO.t * 0.045) * 220; cam.y = Math.sin(DEMO.t * 0.06) * 150; cam.temblor = 0;
  aMundo();
  dibujarMapa(DEMO.mapa);
  const lista = [];
  for (const b of DEMO.bichos) {   // pasean sin rumbo
    if ((b.t -= dt) <= 0) { b.t = azar(1.5, 4); const a = Math.random() * 6.28, q = Math.random() < 0.3 ? 0 : 1; b.dx = Math.cos(a) * q; b.dy = Math.sin(a) * q; }
    b.x += b.dx * 26 * dt; b.y += b.dy * 26 * dt; enSuelo(b, 8, DEMO.mapa); b.paso += (b.dx || b.dy ? 7 : 0) * dt;
    if (enPantalla(b.x, b.y, 40)) lista.push(b);
  }
  for (const o of DEMO.mapa.obst) for (const pz of piezas(o)) if (enPantalla(pz.x, pz.y, 140)) lista.push(pz);
  lista.sort((a, b) => a.y - b.y);
  for (const e of lista) {
    if (e.hoja) { sombra(e.x, e.y, 9, 3.5); dibujarPJ(e.hoja, e.x, e.y, dirDe(e.dx || 0.01, e.dy), e.dx || e.dy ? 1 + Math.floor(e.paso) % 8 : 0); }
    else dibujarPieza(e, DEMO.mapa);
  }
  // penumbra (como el ambiente oscuro de la partida) para que el menú se lea encima
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = id !== 'pradera' ? '#5e5872' : '#7a6e86'; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(70,6,12,.12)'; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(vineta(), -lienzo.width * 0.08, -lienzo.height * 0.12, lienzo.width * 1.16, lienzo.height * 1.24); ctx.imageSmoothingEnabled = false;
}

// ── Personaje animado en un lienzo chico (menú y preparar) ──
const VITRINAS = new Set();
function vitrina(canvas, getPj) { VITRINAS.add({ canvas, getPj, t: 0 }); }
setInterval(() => {
  for (const v of VITRINAS) {
    if (!v.canvas.offsetParent) continue;   // solo si se ve
    const pj = v.getPj(), im = hoja(trajeDe(pj)); v.t++;
    const g = v.canvas.getContext('2d'), s = v.canvas.width / 64, dirs = [2, 3, 0, 1], fila = dirs[Math.floor(v.t / 24) % 4];
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, v.canvas.width, v.canvas.height);
    const r = g.createRadialGradient(32 * s, 58 * s, 2, 32 * s, 58 * s, 22 * s); r.addColorStop(0, 'rgba(160,20,30,.45)'); r.addColorStop(1, 'rgba(160,20,30,0)');
    g.fillStyle = r; g.fillRect(0, 40 * s, 64 * s, 24 * s);
    if (im.complete && im.naturalWidth) g.drawImage(im, (1 + v.t % 8) * 64, fila * 64, 64, 64, 0, 0, 64 * s, 64 * s);
  }
}, 110);

// ── Pantalla Preparar ──
const ICONO_MODO = { normal: 'u-hourglass', clasico: 'l-clock', infinito: 'rift', dificil: 'maldicion' };
const MINI_MAPA = { pradera: 'assets/ui/mapa_pradera.jpg', camposanto: 'assets/ui/mapa_camposanto.jpg', torre: 'assets/ui/mapa_torre.jpg' };
let prepPj = null, prepComprar = false, prepP2 = null, prepLado = 1;   // en cooperativo, prepLado dice quién está eligiendo
function abrirPreparar() {
  J = null;
  prepPj = prepPj || (PERSONAJES[perfil.ultimoPj] ? perfil.ultimoPj : 'caminante'); prepComprar = false;
  pintarPreparar(); pantalla('preparar');
}
function pintarPreparar() {
  $('prep-oro').innerHTML = `<img class="menu-ico" src="assets/objetos/moneda.png" alt="">${perfil.oro}`;
  $('prep-mapas').innerHTML = Object.entries(MAPAS).map(([id, M]) => `<button class="tarjeta mapa${perfil.mapa === id ? ' sel' : ''}" data-mapa="${id}">
    <img src="${MINI_MAPA[id]}" alt=""><b>${esc(M.nombre.replace(' de Valdren', ''))}</b></button>`).join('');
  $('prep-modos').innerHTML = Object.entries(MODOS).map(([id, M]) => `<button class="tarjeta modo${perfil.modo === id ? ' sel' : ''}" data-modo="${id}">
    <img src="${urlIcono(ICONO_MODO[id])}" alt=""><b>${esc(M.nombre)}</b><small>${esc(M.desc)}</small></button>`).join('');
  if (modoCoop && !prepP2) prepP2 = prepPj;
  const sel = modoCoop && prepLado === 2 ? prepP2 : prepPj;
  $('prep-pjs').innerHTML = Object.keys(PERSONAJES).map(id => { const ab = desbloqueado(id), oculto = !ab && PERSONAJES[id].secreto;
    const marca = modoCoop ? (prepPj === id ? '<i class="lado">J1</i>' : '') + (prepP2 === id ? '<i class="lado j2">J2</i>' : '') : '';
    return `<button class="tarjeta pj${sel === id ? ' sel' : ''}${ab ? '' : ' bloq'}${oculto ? ' secreto' : ''}" data-pj="${id}"><div class="retrato" style="background-image:url(assets/pj/${trajeDe(id)}.png)"></div>
      <b>${oculto ? '???' : esc(PERSONAJES[id].nombre)}</b>${ab ? '' : `<i class="cinta">${oculto ? 'SECRETO' : 'BLOQUEADO'}</i>`}${marca}</button>`; }).join('');
  for (const b of $('prep-mapas').children) b.onclick = () => { perfil.mapa = b.dataset.mapa; guardarPerfil(); sonar('select'); pintarPreparar(); };
  for (const b of $('prep-modos').children) b.onclick = () => { perfil.modo = b.dataset.modo; guardarPerfil(); sonar('select'); pintarPreparar(); };
  for (const b of $('prep-pjs').children) b.onclick = () => { if (modoCoop && prepLado === 2) prepP2 = b.dataset.pj; else prepPj = b.dataset.pj; prepComprar = false; sonar('select'); pintarPreparar(); };
  // detalle del personaje elegido
  const P = PERSONAJES[sel], H = HABILIDADES[P.habilidad], D = DEFINITIVAS[sel], ab = desbloqueado(sel), m = perfil.maldicion, oc = !ab && P.secreto;
  $('prep-nombre').textContent = (modoCoop ? (prepLado === 2 ? 'J2 · ' : 'J1 · ') : '') + (oc ? '???' : P.nombre);
  $('prep-info').innerHTML = `<div class="linea"><img src="${urlIcono('st-charm')}" alt=""><span><b>${P.vida}</b> de vida</span></div>
    <div class="linea"><img src="${urlIcono(ICONO_HAB[P.habilidad])}" alt=""><span><b>${esc(H.nombre)}</b> · ${esc(H.desc)}</span></div>
    <div class="linea"><img src="${urlIcono('blessing')}" alt=""><span><b>Pasiva</b> · ${esc(P.desc)}</span></div>
    <div class="linea"><img src="${urlIcono('l-star')}" alt=""><span><b>★ ${esc(D.nombre)}</b> · ${esc(D.desc)}</span></div>
    ${(() => { const k = Object.keys(OBJETOS).find(o => OBJETOS[o].exclusivo === sel); return k ? `<div class="linea"><img src="${urlIcono(ICONO_OBJ[k])}" alt=""><span><b>✦ ${esc(OBJETOS[k].nombre)}</b> · pasivo exclusivo: ${esc(OBJETOS[k].txt(OBJETOS[k].val))}</span></div>` : ''; })()}
    <div class="linea aprende"><span><b>Puede aprender:</b></span><span class="aprende-ico">${(CLASES[sel] || []).map(h => `<img src="${urlIcono(ICONO_HAB[h])}" alt="" title="${esc(HABILIDADES[h].nombre)}">`).join('')}</span></div>
    ${ab ? '' : `<div class="linea bloq"><img src="${urlIcono('lock')}" alt=""><span>${esc(P.req.txt)}${P.secreto ? '' : ' — o cómpralo'}</span></div>`}`;
  $('prep-extra').innerHTML = `<button class="btn gris chico${modoCoop ? ' activo' : ''}" id="x-coop">👥 Cooperativo local: ${modoCoop ? 'Sí' : 'No'}</button>`
    + botonFamiliar() + botonReto()
    + (modoCoop ? `<span class="lados"><button class="btn gris chico${prepLado === 1 ? ' activo' : ''}" id="x-j1">Elige J1</button><button class="btn gris chico${prepLado === 2 ? ' activo' : ''}" id="x-j2">Elige J2</button></span>` : '') + (maldicionLibre()
    ? `<span class="mald"><img class="menu-ico" src="${urlIcono('maldicion')}" alt="">Maldición <button class="btn gris chico" id="x-m-">−</button> <b>${m}</b> <button class="btn gris chico" id="x-m+">+</button>
       <small>${m ? `enemigos +${Math.round((MALD(m).vida - 1) * 100)}% vida, +${Math.round((MALD(m).dano - 1) * 100)}% daño · +${Math.round((MALD(m).oro - 1) * 100)}% oro` : 'sin maldición'}</small></span>`
    : '<small class="mald">Maldiciones: vence al Rey de las brechas</small>');
  $('x-coop').onclick = () => { modoCoop = !modoCoop; prepLado = 1; sonar('select'); pintarPreparar(); };
  $('x-reto').onclick = () => { const ks = [null, ...Object.keys(RETOS)], i = ks.indexOf(perfil.reto || null); perfil.reto = ks[(i + 1) % ks.length]; guardarPerfil(); sonar('select'); pintarPreparar(); };
  $('x-fam').onclick = () => {   // cambia de familiar (los que no tienes se ven con su precio)
    const ks = [null, ...Object.keys(FAMILIARES)], i = ks.indexOf(perfil.familiar || null); perfil.familiar = ks[(i + 1) % ks.length]; guardarPerfil(); sonar('select'); pintarPreparar(); };
  if ($('x-fam-comprar')) $('x-fam-comprar').onclick = () => {
    const F = FAMILIARES[perfil.familiar]; if (perfil.oro < F.precio) return sonar('error');
    perfil.oro -= F.precio; perfil.familiares.push(perfil.familiar); guardarPerfil(); sonar('op_reward'); pintarPreparar(); };
  if (modoCoop) { $('x-j1').onclick = () => { prepLado = 1; sonar('select'); pintarPreparar(); }; $('x-j2').onclick = () => { prepLado = 2; sonar('select'); pintarPreparar(); }; }
  if (maldicionLibre()) {
    $('x-m-').onclick = () => { perfil.maldicion = Math.max(0, m - 1); guardarPerfil(); pintarPreparar(); };
    $('x-m+').onclick = () => { perfil.maldicion = Math.min(MALDICION_MAX, m + 1); guardarPerfil(); pintarPreparar(); };
  }
  const jb = $('prep-jugar');
  if (ab) { const ok2 = !modoCoop || desbloqueado(prepP2) && desbloqueado(prepPj); jb.disabled = !ok2; jb.textContent = ok2 ? (modoCoop ? '¡A la brecha, juntos!' : '¡A la brecha!') : 'El otro jugador está bloqueado'; }
  else if (P.secreto) { jb.disabled = true; jb.textContent = 'Búscalo en su ataúd'; }
  else { jb.disabled = perfil.oro < P.precio; jb.textContent = `Comprar por ${P.precio} oro`; }
}
function jugarPreparar() {
  const sel = modoCoop && prepLado === 2 ? prepP2 : prepPj, P = PERSONAJES[sel];
  if (!desbloqueado(sel)) {   // primero se compra (los secretos no)
    if (P.secreto || perfil.oro < P.precio) return sonar('error');
    perfil.oro -= P.precio; perfil.comprados.push(sel); guardarPerfil(); sonar('op_reward'); return pintarPreparar();
  }
  if (modoCoop && !(desbloqueado(prepPj) && desbloqueado(prepP2))) return sonar('error');
  perfil.ultimoPj = prepPj; guardarPerfil(); sonar('confirm');
  if (modoCoop) { nuevaPartida(prepPj); return iniciarCoop(prepP2); }   // los dos eligieron aquí
  nuevaPartida(prepPj); pantalla(null);
}

// botón de familiar en Preparar: nombre, qué hace y, si no lo tienes, comprarlo
function botonFamiliar() {
  const id = perfil.familiar, F = FAMILIARES[id], tiene = id && perfil.familiares.includes(id);
  return `<button class="btn gris chico" id="x-fam" title="${F ? esc(F.desc) : ''}">🐾 Familiar: ${F ? esc(F.nombre) + (tiene ? '' : ' 🔒') : 'Ninguno'}</button>`
    + (F && !tiene ? `<button class="btn chico" id="x-fam-comprar"${perfil.oro < F.precio ? ' disabled' : ''}>Comprar ${F.precio} oro</button>` : '')
    + (F ? `<small class="fam-desc">${esc(F.desc)}</small>` : '');
}
function botonReto() {
  const R = RETOS[perfil.reto];
  return `<button class="btn gris chico${R ? ' activo' : ''}" id="x-reto">⚔ Reto: ${R ? esc(R.nombre) : 'Ninguno'}</button>` + (R ? `<small class="fam-desc">${esc(R.desc)} · +50% oro</small>` : '');
}
