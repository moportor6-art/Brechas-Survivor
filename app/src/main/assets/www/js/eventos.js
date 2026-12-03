'use strict';
// ─── Oleadas con eventos, minijefes, objetos en el suelo, élites con atributo y daño por arma ───
// (ideas tomadas de los clones de referencia: canvas-vampire-survivors, CrystalSurvivors, vampire-survivors-enhanced)

// ── Eventos de oleada (pradera) ──
const EVENTOS = {
  enjambre: { aviso: '¡Un enjambre de murciélagos cruza el prado!', fn: () => {
    const lado = Math.random() < 0.5 ? -1 : 1, x0 = J.p.x - lado * (VW / 2 + 40);
    for (let i = 0; i < 18; i++) { const e = crearEnemigo('murcielago', x0 - lado * (i % 3) * 18, J.p.y - 140 + i * 16 + azar(-6, 6)); e.cruza = { vx: lado * 150, vy: azar(-10, 10) }; e.vidaT = 9; }
  } },
  cerco: { aviso: '¡Te están rodeando!', fn: () => {
    const ola = OLEADAS[Math.min(Math.floor(J.t / 60), OLEADAS.length - 1)], n = 26;
    for (let i = 0; i < n; i++) { const a = i / n * 6.28, x = J.p.x + Math.cos(a) * 230, y = J.p.y + Math.sin(a) * 170; crearEnemigo(elegirPeso(ola), x, y); }
  } },
  marea: { aviso: '¡Marea de babas!', fn: () => {
    const lado = Math.random() < 0.5 ? -1 : 1;
    for (let i = 0; i < 30; i++) { const [x, y] = [J.p.x + lado * (VW / 2 + 30 + (i % 5) * 16), J.p.y - 150 + Math.floor(i / 5) * 55 + azar(-10, 10)]; crearEnemigo(J.t > 400 ? elegir(['baba', 'lodo']) : 'baba', x, y); }
  } },
};
// Minijefes de la pradera: el Carnicero a los 5 minutos y la Madre de las babas a los 10
const MINIJEFES = [[300, 'carnicero'], [600, 'madre_babas']];
function eventosPaso(dt) {
  if (J.mundo !== 'pradera' || J.final) return;
  if (J.eventoT === undefined) J.eventoT = 110;
  if ((J.eventoT -= dt) <= 0) { J.eventoT = azar(70, 100); const k = elegir(Object.keys(EVENTOS)); aviso(EVENTOS[k].aviso); sonar('op_warn'); EVENTOS[k].fn(); }
  J.minis = J.minis || {};
  for (const [t, id] of MINIJEFES) if (J.t >= t && !J.minis[id] && !J.jefe) {
    J.minis[id] = true; const [x, y] = puntoLibre(J.p.x, J.p.y, 230, 300), e = crearJefe(id, x, y); e.mini = true;
    aviso('¡' + e.nombre + ' te encontró!');
  }
  if (J.congelado > 0) J.congelado -= dt;
}

// ── Objetos en el suelo: corazón (cura), imán, reloj (congela), bomba de sangre (limpia la pantalla), cofre de élite ──
const SUELO = {
  carne:  { ico: 'st-charm', peso: 45, nombre: 'Corazón', fn: () => { curar(J.p.vidaMax * 0.3); sonar('heal'); vfx('light_aura_01', 0, 0, 0.8, { sigue: J.p, dy: 6 }); } },
  iman:   { ico: 'c-lodestone', peso: 25, nombre: 'Imán', fn: () => { for (const g of J.gemas) g.atraida = true; sonar('op_magnet'); } },
  reloj:  { ico: 'l-clock', peso: 15, nombre: 'Reloj', fn: () => { J.congelado = 4; sonar('shot_ice'); anillo(J.p.x, J.p.y, 200, '#9fd8ff', 0.6); } },
  bomba:  { ico: 'e-volcano', peso: 15, nombre: 'Bomba de sangre', fn: () => {
    cam.temblor = 0.5; sonar('op_boom'); vfx('fire_impact_03', J.p.x, J.p.y - 20, 2.4);
    for (const e of J.enem) if (!e.muerto && !e.jefe && enPantalla(e.x, e.y, 0)) golpear(e, 99999, 'fuego', 'bomba', { sinEfecto: true });
  } },
  cofrecito: { ico: 'treasure', peso: 0, nombre: 'Cofre de élite', fn: () => { sonar('chest'); J.modo = 'elegir'; mostrarCartas('Cofre de élite', opcionesNivel(), o => { aplicarOpcion(o); J.modo = 'juego'; }); } },
};
function soltarObjeto(x, y, tipo) {
  if (!tipo) { const ids = Object.keys(SUELO).filter(k => SUELO[k].peso), tot = ids.reduce((s, k) => s + SUELO[k].peso, 0); let r = Math.random() * tot; tipo = ids.find(k => (r -= SUELO[k].peso) < 0) || 'carne'; }
  (J.suelo = J.suelo || []).push({ tipo, x, y, t: 0 });
}
function sueloPaso(dt) {
  if (!J.suelo) return;
  for (const o of J.suelo) {
    o.t += dt;
    const quien = [J.p].concat(J.coop && J.p2 && !J.p2.caido ? [J.p2] : []);
    if (J.modo === 'juego' && quien.some(p => Math.hypot(p.x - o.x, p.y - o.y) < 18)) { o.ok = true; texto(o.x, o.y - 24, SUELO[o.tipo].nombre, '#ffe27a', true); SUELO[o.tipo].fn(); }
  }
  J.suelo = J.suelo.filter(o => !o.ok && o.t < 90);
}
function dibujarSuelo() {
  if (!J.suelo) return;
  for (const o of J.suelo) {
    if (!enPantalla(o.x, o.y, 20)) continue;
    const b = Math.sin(J.tb * 3 + o.x) * 1.5, s = o.tipo === 'cofrecito' ? 22 : 14;
    sombra(o.x, o.y + 2, s * 0.35, s * 0.14);
    ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 0.5 + Math.sin(J.tb * 5) * 0.2; ctx.drawImage(brillo(o.tipo === 'bomba' ? '#ff3a2a' : '#ffe27a'), o.x - s, o.y - s * 0.9 + b - s * 0.4, s * 2, s * 2); ctx.globalAlpha = 1;
    if (o.t > 80 && Math.floor(J.tb * 8) % 2) continue;   // parpadea antes de desaparecer
    pintarIcono(SUELO[o.tipo].ico, o.x - s / 2, o.y - s + b, s); ctx.imageSmoothingEnabled = false;
  }
}

// ── Élites con atributo ──
const AFIJOS = {
  veloz:     { nombre: 'Veloz', color: '#7fd8ff', fn: e => { e.vel *= 1.6; } },
  blindado:  { nombre: 'Blindado', color: '#c8c0b0', fn: e => { e.vida *= 1.8; e.vidaMax = e.vida; } },
  vampirico: { nombre: 'Vampírico', color: '#ff3a4a', fn: e => { e.roba = true; } },
  explosivo: { nombre: 'Explosivo', color: '#ffb02e', fn: e => { e.explota = true; } },
};
function hacerElite(e) {
  const k = elegir(Object.keys(AFIJOS)); e.afijo = k; AFIJOS[k].fn(e);
  return e;
}
function eliteMuere(e) {
  if (!e.afijo) return;
  soltarObjeto(e.x, e.y, 'cofrecito');
  if (e.explota) {   // explota como en la anomalía Volátil, pero más grande
    const x = e.x, y = e.y, dano = e.dano;
    J.marcas.push({ tipo: 'zona', x, y, r: 70, color: '#ffb02e', v: 0.6, max: 0.6 });
    J.retrasos.push({ t: 0.6, fn: () => { vfx('fire_impact_03', x, y - 10, 1.4); sonar('op_boom'); cam.temblor = 0.3; if (Math.hypot(J.p.x - x, J.p.y - y) < 70) tocarJugador({ dano, x, y }); } });
  }
}

// ── Daño por arma (tabla al terminar) ──
function contarDano(e, dano, id) { J.danoPor = J.danoPor || {}; const k = id || 'otros'; J.danoPor[k] = (J.danoPor[k] || 0) + Math.min(dano, Math.max(0, e.vida + dano)); e.ultId = k; }
function contarBaja(e) { J.killsPor = J.killsPor || {}; const k = e.ultId || 'otros'; J.killsPor[k] = (J.killsPor[k] || 0) + 1; }
const NOMBRE_FUENTE = { ult: 'Definitiva', bomba: 'Bomba de sangre', otros: 'Sinergias y otros' };
function tablaDano() {
  const D = J.danoPor || {}, K = J.killsPor || {}, filas = Object.keys(D).sort((a, b) => D[b] - D[a]);
  if (!filas.length) return '';
  const k = v => (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : Math.round(v));
  return '<table class="tabla-dano"><tr><th></th><th>Arma</th><th>Daño</th><th>DPS</th><th>Bajas</th></tr>' + filas.map(id => {
    const H = HABILIDADES[id], h = J.hab[id], seg = Math.max(1, J.t - ((h && h.desde) || 0));
    const nom = H ? (h && h.evo ? EVOLUCIONES[id].nombre : H.nombre) : NOMBRE_FUENTE[id] || id;
    return `<tr><td>${ICONO_HAB[id] ? `<img class="li-ico" src="${urlIcono(ICONO_HAB[id])}" alt="">` : ''}</td><td>${esc(nom)}</td><td>${k(D[id])}</td><td>${H ? k(D[id] / seg) : '—'}</td><td>${K[id] || 0}</td></tr>`;
  }).join('') + '</table>';
}
