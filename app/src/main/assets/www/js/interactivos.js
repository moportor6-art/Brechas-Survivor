'use strict';
// ─── Cosas del mapa (estilo Megabonk): santuarios, altar de la codicia, altar de jefe, menas de oro, bayas, jaulas y cofres ───
// Solo en la Pradera. Se activan quedándote encima (barra que se llena; si te vas se vacía): sirve igual con el dedo.
// Arte: atlas común de PokéBonk (Charcher, con permiso) en assets/mundo/comun.png; el cofre se dibuja aquí.
const INTER = {
  santuario: { spr: 'altar', n: 6, hold: 2, nombre: 'Santuario' },
  codicia: { spr: 'greed', n: 2, hold: 2, nombre: 'Altar de la codicia' },
  altar_jefe: { spr: 'boss', n: 3, hold: 2.5, nombre: 'Altar del desafío' },
  mena: { spr: 'rock', n: 10, hold: 1, nombre: 'Mena de oro' },
  baya: { spr: 'berry', n: 8, hold: 0.6, nombre: 'Arbusto de bayas', recarga: 60 },
  jaula: { spr: 'cage', n: 4, hold: 1.5, nombre: 'Prisionero' },
  cofre: { spr: null, n: 10, hold: 0.8, nombre: 'Cofre' },
  ataud: { spr: null, n: 0, hold: 2.5, nombre: 'Ataúd sellado' },
  mercader: { spr: null, n: 3, hold: 0.8, nombre: 'Mercader errante', recarga: 45 },
};
// bendiciones de los santuarios (se suman durante la partida)
const BENDICIONES = [
  { k: 'dano', v: 0.1, t: '+10% daño' }, { k: 'vel', v: 0.08, t: '+8% velocidad' }, { k: 'area', v: 0.12, t: '+12% área' },
  { k: 'crit', v: 0.06, t: '+6% crítico' }, { k: 'cd', v: 0.08, t: '-8% recarga' }, { k: 'vida', v: 20, t: '+20 vida máxima' },
];
const precioCofre = () => 10 + 8 * (J.cofres || 0);

function generarInteractivos(semilla) {
  const rng = WG.core.createRng(semilla + '|cosas'), b = J.mapa.bounds, out = [];
  for (const [tipo, d] of Object.entries(INTER)) {
    for (let i = 0, intentos = 0; i < d.n && intentos < 400; intentos++) {
      const x = rng.range(b.x0, b.x1), y = rng.range(b.y0, b.y1);
      if (!libreEn(x, y, 30) || Math.hypot(x - J.mapa.inicio[0], y - J.mapa.inicio[1]) < 220 || out.some(o => Math.hypot(o.x - x, o.y - y) < 160)) continue;
      out.push({ tipo, x: Math.round(x), y: Math.round(y), usado: false, prog: 0, t: 0 }); i++;
    }
  }
  ponerAtaud(out);
  return out;
}

function actualizarInteractivos(dt) {
  J.inter = null;
  if (J.mundo !== 'pradera') return;
  const p = J.p;
  for (const o of J.cosas) {
    if (o.t > 0 && (o.t -= dt) <= 0) o.usado = false;   // las bayas vuelven a crecer
    if (o.usado) continue;
    const cerca = Math.hypot(p.x - o.x, p.y - o.y) < 34;
    if (!cerca) { o.prog = Math.max(0, o.prog - dt * 2); continue; }
    J.inter = o;
    if (o.tipo === 'cofre' && J.oro < precioCofre()) { o.prog = 0; continue; }
    o.prog += dt;
    if (o.prog >= INTER[o.tipo].hold) { o.prog = 0; activar(o); }
  }
  // monedas: se atraen y se recogen como la experiencia
  const im = st.iman();
  for (const m of J.monedas) {
    const d = Math.hypot(p.x - m.x, p.y - 12 - m.y);
    if (d < im) { m.x += (p.x - m.x) * Math.min(1, dt * 9); m.y += (p.y - 12 - m.y) * Math.min(1, dt * 9); }
    if (d < 12) { m.ok = true; const v = m.v * (J.mulOro || 1) * (1 + st.suerte() * 0.5); J.oro += v; J.oroGanado = (J.oroGanado || 0) + v; sonar('coin', { vol: 0.35, min: 40 }); }
  }
  J.monedas = J.monedas.filter(m => !m.ok);
  // rendimiento: con más de 150 monedas en el suelo, las sobrantes se suman a la más cercana (no se pierde oro)
  while (J.monedas.length > 150) {
    const m = J.monedas.pop(); let mejor = J.monedas[0], d = Infinity;
    for (let i = 0; i < 24; i++) { const o = J.monedas[(Math.random() * J.monedas.length) | 0], q = (o.x - m.x) ** 2 + (o.y - m.y) ** 2; if (q < d) { d = q; mejor = o; } }
    mejor.v += m.v;
  }
}

function activar(o) {
  const p = J.p, d = INTER[o.tipo];
  o.usado = true;
  if (o.tipo === 'santuario') {
    const b = elegir(BENDICIONES);
    if (b.k === 'vida') { p.vidaMax += b.v; curar(b.v); } else J.bon[b.k] += b.v;
    J.stats.santuarios++; texto(o.x, o.y - 80, d.nombre + ': ' + b.t, '#7fe0ff', true); sonar('op_achievement'); vfx('light_column_01', o.x, o.y, 0.9);
  } else if (o.tipo === 'codicia') {
    J.codicia++;
    aviso('Codicia ' + J.codicia + ': más enemigos, más oro y experiencia'); sonar('shot_dark'); vfx('dark_impact_03', o.x, o.y - 30, 1.2);
  } else if (o.tipo === 'altar_jefe') {
    const e = crearJefe(elegir(Object.keys(JEFES).filter(k => k !== 'eco')), o.x, o.y - 70);
    e.altar = true; aviso('¡' + e.nombre + ' acepta el desafío!');
  } else if (o.tipo === 'mena') {
    const v = Math.round(azar(8, 15) * (1 + 0.3 * J.codicia));
    for (let i = 0; i < 6; i++) J.monedas.push({ x: o.x + azar(-20, 20), y: o.y + azar(-16, 8), v: Math.ceil(v / 6) });
    sonar('break'); particulas(o.x, o.y - 20, '#ffd84a', 14, 110);
  } else if (o.tipo === 'baya') {
    curar(p.vidaMax * 0.3); o.t = d.recarga;
    texto(o.x, o.y - 70, '+' + Math.round(p.vidaMax * 0.3) + ' vida', '#6cff8f', true); sonar('heal');
  } else if (o.tipo === 'jaula') {
    sonar('break'); J.modo = 'elegir';
    mostrarCartas('El prisionero te enseña algo', opcionesNivel(), op => { aplicarOpcion(op); J.modo = 'juego'; });
  } else if (o.tipo === 'cofre') {
    J.oro -= precioCofre(); J.cofres = (J.cofres || 0) + 1; J.stats.cofres++;
    sonar('chest'); J.modo = 'elegir';
    mostrarCartas('Cofre', opcionesNivel(), op => { aplicarOpcion(op); J.modo = 'juego'; });
  } else if (o.tipo === 'ataud') abrirAtaud(o);
  else if (o.tipo === 'mercader') { o.t = d.recarga; sonar('coin'); abrirTienda(); }
}

// ── Dibujo ──
const imgComun = mimg('comun');
function dibujarCosa(o) {
  const d = INTER[o.tipo], usado = o.usado && o.tipo !== 'santuario' && o.tipo !== 'codicia';
  if (usado && o.tipo !== 'baya') return;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 2, 22, 6, 0, 0, 6.28); ctx.fill();
  if (o.usado) ctx.globalAlpha = 0.4;
  if (d.spr) {
    const v = MUNDO_IDX._comun.objetos[d.spr];
    if (v && imgComun.complete) ctx.drawImage(imgComun, v[0], v[1], v[2], v[3], Math.round(o.x - v[2] / 2), Math.round(o.y - v[3]), v[2], v[3]);
  } else if (o.tipo === 'ataud') dibujarAtaud(o);
  else if (o.tipo === 'mercader') dibujarPJ('mercader', o.x, o.y, 'abajo', 0);
  else { ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1.7, 1.7); cofre(0, 0, true); ctx.restore(); }
  ctx.globalAlpha = 1;
  if (o.prog > 0) {   // barra circular de activación
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.arc(o.x, o.y - 30, 16, -1.57, -1.57 + 6.28 * Math.min(1, o.prog / d.hold)); ctx.stroke();
  }
}
function etiquetaCosa() {
  const o = J.inter;
  if (!o) return;
  const d = INTER[o.tipo];
  let t = d.nombre;
  if (o.tipo === 'cofre') t += J.oro >= precioCofre() ? ` · ${precioCofre()} oro` : ` · necesitas ${precioCofre()} oro`;
  ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
  ctx.strokeText(t, o.x, o.y - 56 - (o.tipo === 'altar_jefe' ? 30 : 0)); ctx.fillStyle = '#ffe27a'; ctx.fillText(t, o.x, o.y - 56 - (o.tipo === 'altar_jefe' ? 30 : 0));
}
function dibujarMonedas() {
  for (const m of J.monedas) {
    if (!enPantalla(m.x, m.y, 10)) continue;
    const im = imgObj('moneda'), giro = Math.abs(Math.cos(J.tb * 3 + m.x * 0.3));   // gira sobre sí misma
    if (J.monedas.length < 60) sombra(m.x, m.y + 4, 3, 1.2);   // con muchas, sin sombrita
    if (im.complete && im.naturalWidth) ctx.drawImage(im, m.x - 5.5 * Math.max(0.2, giro), m.y - 6, 11 * Math.max(0.2, giro), 11);
    else { ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(m.x, m.y, 3, 0, 6.28); ctx.fill(); }
  }
}
