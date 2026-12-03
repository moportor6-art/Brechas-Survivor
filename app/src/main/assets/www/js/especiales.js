'use strict';
// ─── Lo propio de Brechas: anomalías, invasiones, el Eco del caído y las definitivas ───
// Va después de juego.js; juego.js solo llama a estas funciones en sus puntos de enganche.

// ── Anomalías ──
function elegirAnomalia() {
  if (J.brechaIdx === 0) return 'estable';   // la primera brecha siempre es normal
  const ids = Object.keys(ANOMALIAS), total = ids.reduce((s, k) => s + ANOMALIAS[k].peso, 0);
  let r = Math.random() * total;
  for (const k of ids) if ((r -= ANOMALIAS[k].peso) < 0) return k;
  return 'estable';
}
const anom = k => J.mundo !== 'pradera' && J.anom === k;
// multiplicador de tiempo para enemigos dentro de la brecha
const ritmoEnemigos = () => (anom('tiempo') ? 0.6 : anom('frenesi') ? 1.35 : 1) * (evMapa('eclipse') ? 0.8 : 1);
function anomaliaEnJefe(e) {
  if (!anom('colosal')) return;
  e.vida *= 1.7; e.vidaMax = e.vida; e.dano *= 1.25; e.escala *= 1.15; e.radio *= 1.15;
}
function anomaliaPaso(dt) {
  if (anom('gravedad') && J.jefe) {   // te arrastra hacia el jefe
    const dx = J.jefe.x - J.p.x, dy = J.jefe.y - J.p.y, l = Math.hypot(dx, dy) || 1;
    if (l > 40) { J.p.x += dx / l * 38 * dt; J.p.y += dy / l * 38 * dt; enSuelo(J.p, 10); }
    if (Math.random() < dt * 6) particulas(J.p.x, J.p.y - 10, '#9a5cff', 1, 40);
  }
}
function explotarAlMorir(e) {
  if (!anom('volatil') || e.jefe) return;
  const x = e.x, y = e.y, dano = e.dano * 0.8;
  J.marcas.push({ tipo: 'zona', x, y, r: 44, color: '#ffb02e', v: 0.5, max: 0.5 });
  J.retrasos.push({ t: 0.5, fn: () => { vfx('fire_impact_01', x, y - 10, 0.7); sonar('op_boom', { vol: 0.3, min: 90 }); if (Math.hypot(J.p.x - x, J.p.y - y) < 44) tocarJugador({ dano, x, y }); } });
}
function premioAnomalia() {
  const A = ANOMALIAS[J.anom || 'estable'];
  if (!A.riesgo) return;
  const v = Math.round(A.riesgo * 25 * (J.mulOro || 1));
  J.oro += v; J.oroGanado = (J.oroGanado || 0) + v; texto(J.p.x, J.p.y - 70, `+${v} oro (${A.nombre})`, '#ffd84a', true);
  if (A.riesgo >= 3) J.stats.anomalias = (J.stats.anomalias || 0) + 1;
}
function dibujarOscuridad() {
  const ec = evMapa('eclipse'); if (!anom('oscuridad') && !ec) return;
  const p = J.p, g = ctx.createRadialGradient(p.x, p.y - 14, 60, p.x, p.y - 14, ec ? 230 : 190);
  g.addColorStop(0, 'rgba(5,4,12,0)'); g.addColorStop(1, ec ? 'rgba(5,4,12,0.88)' : 'rgba(5,4,12,0.96)');
  ctx.fillStyle = g; ctx.fillRect(p.x - 3000, p.y - 3000, 6000, 6000);
}

// ── Embestida del Jabalí ancestral: rompe árboles y rocas a su paso ──
function romperObstaculos(e) {
  const m = J.mapa, lista = m.rej.get(Math.floor(e.x / 128) + ',' + Math.floor(e.y / 128));
  if (!lista) return;
  for (const o of lista.slice()) {
    if (Math.hypot(o.ax - e.x, o.ay - e.y) > o.r + e.radio) continue;
    m.obst.splice(m.obst.indexOf(o), 1); m.trozos = null;   // la sombra estaba pintada en el suelo: se vuelve a pintar
    for (const l of m.rej.values()) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); }
    vfx('rock_impact_03', o.ax, o.ay - 16, 1.2); particulas(o.ax, o.ay - 10, o.tipo === 'arbol' ? '#4f7a3a' : '#9a8f80', 16, 130);
    sonar('break', { vol: 0.7, min: 60 }); cam.temblor = Math.max(cam.temblor, 0.2);
  }
}

// ── Brecha ignorada: se desborda y su mundo invade la pradera ──
function invasion(m) {
  const M = MUNDOS[m], n = 8 + 3 * J.brechas;
  for (let i = 0; i < n; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 230, 330); crearEnemigo(elegir(M.esbirros || ['esqueleto', 'goblin', 'zombi']), x, y, { vidaX: 1.3 }); }
  if (!J.jefe && m !== 'eco') {
    const [x, y] = puntoLibre(J.p.x, J.p.y, 250, 320), e = crearJefe(M.jefe, x, y);
    e.vida *= 0.5; e.vidaMax = e.vida; e.invasor = true; e.nombre += ' (invasor)';
  }
  aviso('¡La brecha se desbordó! ' + M.nombre.replace(/^Brecha[^:]*: /, '') + ' invade la pradera'); sonar('op_warn');
  J.brechaIdx++;
}

// ── El Eco del caído ──
function guardarEco() {
  if (J.t < 120 || J.ecoActual) return;   // solo partidas de 2 minutos o más, y no el eco de un eco
  perfil.eco = { pj: J.pj, hoja: J.hoja || J.pj, nivel: J.nivel, t: Math.floor(J.t), habs: Object.keys(J.hab).map(id => [id, J.hab[id].nivel, J.hab[id].evo]) };
}
function patronesEco(E) {
  const P = { proyectil: 'anillo', flecha: 'anillo', rayo: 'cadena', meteoro: 'cadena', tajo: 'cargar', torbellino: 'embestida', orbita: 'cargar',
    invocar: 'invocar', escudo: 'cristal', aura: 'aullido', boomerang: 'anillo', enredadera: 'cadena', cancion: 'aullido' };
  const s = new Set(E.habs.map(([id]) => P[(HABILIDADES[id] || {}).tipo] || 'saltar'));
  if (s.size < 2) s.add('saltar');
  return [...s];
}
function prepararEco(e) {
  const E = perfil.eco, propia = PERSONAJES[E.pj].habilidad;
  e.hoja = E.hoja || E.pj; e.eco = true; e.nombre = 'Eco de ' + PERSONAJES[E.pj].nombre;
  e.vida *= 1 + E.nivel / 20; e.vidaMax = e.vida;
  e.def = Object.assign({}, JEFES.eco, { elem: HABILIDADES[propia].elem, patrones: patronesEco(E) });
  J.ecoActual = true;
}
function legadoEco() {   // al vencerlo: te deja su habilidad propia (si no es la tuya)
  const id = PERSONAJES[perfil.eco.pj].habilidad;
  J.stats.ecos = (J.stats.ecos || 0) + 1;
  if (!J.hab[id]) J.legado = id;
}

// ── Definitivas ──
function cargarDefinitiva(v) { if (J.ult < 1 && (J.ult = Math.min(1, J.ult + v)) >= 1) { sonar('op_achievement', { vol: 0.5 }); texto(J.p.x, J.p.y - 64, '★ Definitiva lista', '#ffd84a', true); } }
function definitiva() {
  if (J && J.ult >= 1) vibrar(120, 0.8);
  if (!J || J.modo !== 'juego' || J.ult < 1) return;
  J.ult = 0;
  const p = J.p, base = 30 * (1 + J.bon.dano) * (1 + J.nivel * 0.08), D = DEFINITIVAS[J.pj];
  sonar('op_evolve'); cam.temblor = 0.3; texto(p.x, p.y - 64, D.nombre + '!', '#ffd84a', true);
  if (J.pj === 'caminante') {
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; vfx('wind_slash_01', p.x + Math.cos(a) * 70, p.y - 14 + Math.sin(a) * 70, 2, { rot: a }); }
    vfx('wind_vortex_01', 0, 0, 1.6, { sigue: p, dy: -10 });
    cerca(p.x, p.y - 10, 170, e => { golpear(e, base * 3, 'viento', 'ult'); if (!e.jefe) empujar(e, 40); });
  } else if (J.pj === 'maga') {
    for (let i = 0; i < 12; i++) J.retrasos.push({ t: i * 0.15, fn: () => {
      const v = enPantallaVivos(), e = v[Math.floor(Math.random() * v.length)];
      const x = e ? e.x : p.x + azar(-150, 150), y = e ? e.y : p.y + azar(-100, 100);
      vfx('light_column_01', x, y + 4, 0.8);
      J.retrasos.push({ t: 0.3, fn: () => { vfx('fire_impact_03', x, y - 10, 1.3); sonar('op_boom', { vol: 0.4, min: 60 }); cerca(x, y, 60, o => golpear(o, base * 2, 'fuego', 'ult')); } });
    } });
  } else if (J.pj === 'caballera') {
    p.inv = 3; vfx('light_shield_01', 0, 0, 1.6, { sigue: p, dy: -20, pasadas: 6 }); anillo(p.x, p.y, 140, '#ffe27a', 0.6);
    cerca(p.x, p.y, 140, e => { golpear(e, base, 'luz', 'ult'); if (!e.jefe) empujar(e, 80); });
  } else if (J.pj === 'cazadora') {
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.28;
      J.proy.push({ id: 'ult', x: p.x, y: p.y - 22, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, v: 1.2, dano: base * 1.5, elem: 'viento', flecha: true, perfora: 4, tam: 4, tocados: new Set() }); }
    vfx('wind_impact_03', 0, 0, 1.4, { sigue: p, dy: -20 });
  } else if (J.pj === 'nigromante') {
    J.levantar = 6; vfx('dark_aura_01', 0, 0, 1.4, { sigue: p, dy: 6, pasadas: 5 });
  } else if (J.pj === 'barbaro') {
    J.furia = 6; vfx('fire_impact_03', 0, 0, 1.2, { sigue: p, dy: -20 });
  } else if (J.pj === 'picaro') {   // salta de sombra en sombra apuñalando
    p.inv = 2; const vivos = J.enem.filter(e => !e.muerto).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 12);
    vivos.forEach((e, i) => J.retrasos.push({ t: i * 0.12, fn: () => { if (e.muerto) return; vfx('dark_impact_01', e.x, e.y - 20, 0.8); sonar('op_slash', { vol: 0.4, min: 50 }); golpear(e, base * 3, 'veneno', 'ult'); } }));
  } else if (J.pj === 'druida') {
    for (const e of enPantallaVivos()) { if (!e.jefe) e.aturdido = 3; else e.lento = 3; vfx('water_impact_03', e.x, e.y - 10, 0.6); golpear(e, base, 'agua', 'ult'); }
    curar(J.p.vidaMax * 0.3); vfx('light_aura_01', 0, 0, 1.4, { sigue: p, dy: 6, pasadas: 4 });
  } else if (J.pj === 'esqueleto') {
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28;
      J.proy.push({ id: 'ult', x: p.x, y: p.y - 18, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, vel: 300, v: 2.6, ida: 0.5, vuelve: true, dueno: p, dano: base * 1.6, elem: 'luz', perfora: 99, tam: 6, tocados: new Set(), cruz: true }); }
  } else if (J.pj === 'carnicero') {
    for (let i = 0; i < 12; i++) J.retrasos.push({ t: i * 0.06, fn: () => { const a = i / 12 * 6.28 + J.tb;
      J.proy.push({ id: 'ult', x: p.x, y: p.y - 18, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200 - 140, grav: 360, v: 1.8, dano: base * 2, elem: 'fuego', perfora: 99, tam: 6, tocados: new Set(), hacha: true }); } });
    curar(J.p.vidaMax * 0.2); vfx('fire_impact_03', 0, 0, 1.2, { sigue: p, dy: -20 });
  } else if (J.pj === 'sanadora') {   // Milagro: cura total, invulnerable, Guardián furioso y luz en toda la pantalla
    J.p.vida = J.p.vidaMax; p.inv = 4; if (J.guardian) J.guardian.bendito = 8; vfx('light_column_01', p.x, p.y, 1.6); vfx('light_shield_01', 0, 0, 1.4, { sigue: p, dy: -20, pasadas: 5 });
    for (const e of enPantallaVivos()) { golpear(e, base * 1.5, 'luz', 'ult'); vfx('light_impact_01', e.x, e.y - 16, 0.6); }
  } else if (J.pj === 'monje') {   // Palma del dragón: línea enorme hacia delante
    const o = apuntar(p, 400), a = o ? Math.atan2(o.y - p.y, o.x - p.x) : Math.atan2(p.fy, p.fx), L = 340, x2 = p.x + Math.cos(a) * L, y2 = p.y - 18 + Math.sin(a) * L;
    J.marcas.push({ tipo: 'lanza', x: p.x, y: p.y - 18, x2, y2, color: '#ffd84a', v: 0.6, max: 0.6 }); vfx('wind_impact_03', p.x + Math.cos(a) * 40, p.y - 18 + Math.sin(a) * 40, 1.6);
    for (const e of J.enem) { if (e.muerto) continue; const t = (e.x - p.x) * Math.cos(a) + (e.y - p.y) * Math.sin(a);
      if (t > 0 && t < L && Math.abs(-(e.x - p.x) * Math.sin(a) + (e.y - p.y) * Math.cos(a)) < 44 + e.radio) { golpear(e, base * 4, 'viento', 'ult'); if (!e.jefe) empujar(e, 60); } }
    for (let k = 1; k < 6; k++) golpearEntorno(p.x + Math.cos(a) * L * k / 6, p.y + Math.sin(a) * L * k / 6, 40, 'viento', 3);
  } else if (J.pj === 'alquimista') {   // Gran transmutación: ácido en pantalla; lo que muere da oro
    for (const e of enPantallaVivos()) { golpear(e, base * 2.5, 'veneno', 'ult'); vfx('poison_impact_01', e.x, e.y - 16, 0.8);
      if (e.muerto && J.mundo === 'pradera') J.monedas.push({ x: e.x, y: e.y, v: 2 }); golpearEntorno(e.x, e.y, 24, 'veneno', 0.2); }
  } else if (J.pj === 'chaman') {   // Espíritus ancestrales
    for (let i = 0; i < 10; i++) J.proy.push({ id: 'ult', x: p.x, y: p.y - 20, vx: azar(-120, 120), vy: azar(-160, -40), v: 4, dano: base * 1.6, elem: 'rayo', busca: true, vel: 240, tam: 6, perfora: 2, tocados: new Set() });
    curar(J.p.vidaMax * 0.15); vfx('thunder_aura_01', 0, 0, 1.4, { sigue: p, dy: 4, pasadas: 4 });
  } else if (J.pj === 'inquisidora') {   // Hoguera: anillo de fuego sagrado 4 s
    J.sinFx = J.sinFx || []; J.sinFx.push({ tipo: 'nube', x: p.x, y: p.y, t: 4, max: 4, r: 110, ca: '#ff7a2a', cb: '#ffe27a', tick: 0, d: base * 0.6,
      pega: o => { golpear(o, base * 0.6, 'fuego', 'ult'); } });
    golpearEntorno(p.x, p.y, 110, 'fuego', 1.5); vfx('fire_impact_03', 0, 0, 1.6, { sigue: p, dy: -10 });
  } else if (J.pj === 'liche') {
    let n = 0; for (const e of enPantallaVivos()) { e.lento = Math.max(e.lento || 0, 4); golpear(e, base * 1.5, 'sombra', 'ult'); vfx('dark_impact_01', e.x, e.y - 20, 0.6); n++; }
    curar(Math.min(30, n)); vfx('dark_aura_01', 0, 0, 1.6, { sigue: p, dy: 6, pasadas: 4 });
  } else if (J.pj === 'bardo') {
    J.balada = 8; vfx('thunder_aura_01', 0, 0, 1.4, { sigue: p, dy: 4, pasadas: 6 });
  }
}
let ultVisto = -1;
function definitivaPaso(dt) {
  cargarDefinitiva(dt / 90);
  const c = Math.floor(J.ult * 100);   // botón ★: el borde se llena con la carga
  if (c !== ultVisto) { ultVisto = c; const b = document.getElementById('btn-ult'); b.style.setProperty('--c', c); b.classList.toggle('lista', c >= 100); }   // también se carga poco a poco con el tiempo
  if (J.furia > 0) { J.furia -= dt; curar(3 * dt); if (Math.random() < dt * 10) particulas(J.p.x, J.p.y - 20, '#ff5a2e', 1, 50); }
  if (J.levantar > 0) J.levantar -= dt;
  if (J.balada > 0) { J.balada -= dt; curar(2 * dt); if (Math.random() < dt * 8) particulas(J.p.x, J.p.y - 30, '#c79bff', 1, 40); }
  const regen = (PERSONAJES[J.pj] || {}).regen; if (regen) curar(regen * dt);   // pasiva del Druida
}
function levantarMuerto(e) {   // Ejército de muertos del Nigromante
  if (!(J.levantar > 0) || e.jefe || J.aliados.length >= 30) return;
  J.aliados.push({ x: e.x, y: e.y, v: 8, dano: 20 * (1 + J.nivel * 0.08), t: 0, paso: 0, dir: 'abajo', evo: false, id: 'ult' }); vfx('dark_charge_01', e.x, e.y - 20, 0.5);
}
window.usarDefinitiva = definitiva;
addEventListener('keydown', e => { if (e.key === 'e' || e.key === 'E' || e.key === ' ') definitiva(); });
