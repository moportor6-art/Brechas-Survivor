'use strict';
// ─── Daño al entorno (v0.31) ───
// Las habilidades con lógica de destrucción marcan el suelo y golpean árboles y rocas:
//  · el suelo: fuego quema, roca agrieta, hielo escarcha, veneno deja ácido, rayo y luz chamuscan, sombra mancha, agua moja;
//    las marcas se estampan en los trozos del suelo ya pintados (como la sangre: no cuestan nada por cuadro).
//  · árboles: los rompen el fuego (se queman antes), la roca, el rayo y el viento fuerte; rocas: solo roca y fuego fuerte.
//    Cada golpe los sacude y suelta hojas, astillas o piedritas; con varios golpes se rompen y queda un tocón o escombro.
// Se apaga en Gráficos → Ambiente → «Daño al entorno».
const SUELO_ELEM = { fuego: 'quemado', roca: 'grieta', hielo: 'escarcha', veneno: 'acido', rayo: 'chamuscado', luz: 'chamuscado', sombra: 'sombra', agua: 'mojado' };
const DECALS = {};
function decal(tipo, k) {   // marca hecha a mano (4 variantes por tipo, semilla fija)
  const clave = tipo + k;
  if (DECALS[clave]) return DECALS[clave];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  let s = 131 * (k + 3) + tipo.length * 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mancha = (col, a, n, r) => { g.globalAlpha = a; g.fillStyle = col; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(32 + (rnd() - 0.5) * 22, 32 + (rnd() - 0.5) * 14, r * (0.5 + rnd()), r * 0.6 * (0.5 + rnd()), rnd() * 3, 0, 6.28); g.fill(); } };
  if (tipo === 'quemado') { mancha('#120a06', 0.7, 8, 10); mancha('#2a160c', 0.6, 6, 6); g.globalAlpha = 0.9; for (let i = 0; i < 6; i++) { g.fillStyle = rnd() < 0.5 ? '#ff7a2a' : '#ffb040'; g.fillRect(14 + rnd() * 36, 22 + rnd() * 20, 2, 2); } }   // brasas
  else if (tipo === 'grieta') {
    mancha('#3a2a1a', 0.35, 4, 9); g.globalAlpha = 0.85; g.strokeStyle = '#1a120a'; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { let x = 32, y = 32, a = rnd() * 6.28; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (rnd() - 0.5) * 1.2; x += Math.cos(a) * 6; y += Math.sin(a) * 3.6; g.lineTo(x, y); } g.stroke(); }
  }
  else if (tipo === 'escarcha') { mancha('#dff4ff', 0.45, 7, 9); g.globalAlpha = 0.8; g.strokeStyle = '#ffffff'; g.lineWidth = 1; for (let i = 0; i < 8; i++) { const a = rnd() * 6.28, d = 6 + rnd() * 16; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * d, 32 + Math.sin(a) * d * 0.6); g.stroke(); } }
  else if (tipo === 'acido') { mancha('#3a6a1a', 0.55, 7, 8); mancha('#9be04e', 0.45, 5, 5); g.globalAlpha = 0.9; g.fillStyle = '#d8ff9a'; for (let i = 0; i < 5; i++) g.fillRect(18 + rnd() * 28, 24 + rnd() * 16, 2, 1); }   // burbujas
  else if (tipo === 'chamuscado') { g.globalAlpha = 0.7; g.strokeStyle = '#1a1414'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd(); g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * (12 + rnd() * 14), 32 + Math.sin(a) * (7 + rnd() * 8)); g.stroke(); } mancha('#1a1414', 0.6, 3, 6); }
  else if (tipo === 'sombra') { mancha('#1a0a24', 0.55, 8, 9); mancha('#5a2a7a', 0.25, 4, 6); }
  else if (tipo === 'mojado') { mancha('#1a2a3a', 0.4, 7, 10); }
  else { mancha('#2a2018', 0.5, 6, 8); }   // escombro / tocón
  g.globalAlpha = 1;
  return (DECALS[clave] = c);
}
function marcarSuelo(x, y, r, tipo, k = Math.floor(Math.random() * 4), repetir = false) {   // estampa la marca en los trozos del suelo (como la sangre)
  const m = J.mapa; if (!tipo) return;
  if (!repetir) { (J.marcasSuelo = J.marcasSuelo || []).push({ x, y, r, tipo, k }); if (J.marcasSuelo.length > 240) J.marcasSuelo.shift(); }   // se recuerdan para repintarlas
  if (!m.trozos) return;
  const im = decal(tipo, k), w = r * 2.2, h = r * 1.4;
  for (let j = Math.floor((y - h) / TROZO); j <= Math.floor((y + h) / TROZO); j++) for (let i = Math.floor((x - w) / TROZO); i <= Math.floor((x + w) / TROZO); i++) {
    const c = m.trozos.get(i + ',' + j); if (!c) continue;
    c.marcas = (c.marcas || 0) + 1; if (c.marcas > 120) continue;   // tope por trozo
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(im, x - (i * TROZO - 1) - w / 2, y - (j * TROZO - 1) - h / 2, w, h);
  }
}
// un trozo de suelo recién pintado (o vuelto a pintar) recibe las marcas que le tocan: así no se pierden
function estamparEnTrozo(c, i, j) {
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const s of J.marcasSuelo) {
    const w = s.r * 2.2, h = s.r * 1.4; if (s.x + w / 2 < i * TROZO - 1 || s.x - w / 2 > (i + 1) * TROZO + 1 || s.y + h / 2 < j * TROZO - 1 || s.y - h / 2 > (j + 1) * TROZO + 1) continue;
    g.drawImage(decal(s.tipo, s.k), s.x - (i * TROZO - 1) - w / 2, s.y - (j * TROZO - 1) - h / 2, w, h);
  }
}
const PUEDE_ROMPER = { arbol: ['fuego', 'roca', 'rayo', 'viento'], roca: ['roca', 'fuego'] };
function golpearEntorno(x, y, r, elem, fuerza = 1) {
  if (ajustes.entorno === false || !J || !J.mapa) return;
  marcarSuelo(x, y, r * 0.75, SUELO_ELEM[elem]);
  const m = J.mapa, vistos = new Set();
  for (let cy = Math.floor((y - r - 40) / 128); cy <= Math.floor((y + r + 40) / 128); cy++) for (let cx = Math.floor((x - r - 40) / 128); cx <= Math.floor((x + r + 40) / 128); cx++) {
    const lista = m.rej && m.rej.get(cx + ',' + cy); if (!lista) continue;
    for (const o of lista.slice()) {
      if (vistos.has(o)) continue; vistos.add(o);
      if (!PUEDE_ROMPER[o.tipo] || !PUEDE_ROMPER[o.tipo].includes(elem) || Math.hypot(o.ax - x, o.ay - y) > r + o.r) continue;
      if (o.tipo === 'roca' && elem === 'fuego' && fuerza < 1.4) continue;   // el fuego solo raja rocas si es muy fuerte
      o.hp = (o.hp === undefined ? (o.tipo === 'arbol' ? 3 : 5) : o.hp) - fuerza * (elem === 'fuego' && o.tipo === 'arbol' ? 1.5 : 1);
      o.temblor = 0.3; if (elem === 'fuego' && o.tipo === 'arbol') o.arde = 3;
      particulas(o.ax, o.ay - 24, o.tipo === 'arbol' ? '#4f7a3a' : '#8a8070', 5, 90);
      if (o.hp <= 0) romperObstaculo(o, elem);
    }
  }
}
function romperObstaculo(o, elem) {
  const m = J.mapa, i = m.obst.indexOf(o); if (i < 0) return;
  m.obst.splice(i, 1); m.trozos = null;   // la sombra estaba pintada en el suelo: se vuelve a pintar
  for (const l of m.rej.values()) { const k = l.indexOf(o); if (k >= 0) l.splice(k, 1); }
  marcarSuelo(o.ax, o.ay, o.tipo === 'arbol' ? 14 : 16, elem === 'fuego' ? 'quemado' : 'escombro');   // el tocón quemado o el escombro
  J.restos = (J.restos || 0) + 1;
  vfx(o.tipo === 'arbol' ? (elem === 'fuego' ? 'fire_impact_03' : 'wind_impact_03') : 'rock_impact_03', o.ax, o.ay - 16, 1.1);
  particulas(o.ax, o.ay - 20, o.tipo === 'arbol' ? (elem === 'fuego' ? '#ff8a2e' : '#4f7a3a') : '#9a8f80', 18, 140);
  particulas(o.ax, o.ay - 10, o.tipo === 'arbol' ? '#6a4a2a' : '#5e5448', 10, 100);   // astillas o piedras
  sonar('break', { vol: 0.6, min: 60 }); cam.temblor = Math.max(cam.temblor, 0.12);
  J.stats.destrozos = (J.stats.destrozos || 0) + 1;
}
// cada cuadro: sacudida de los golpeados y brasas de los árboles que arden
function entornoPaso(dt) {
  if (!J || !J.mapa || !J.mapa.obst) return;
  for (const o of J.mapa.obst) {
    if (o.temblor > 0) o.temblor -= dt;
    if (o.arde > 0) { o.arde -= dt; if (Math.random() < dt * 12) particulas(o.ax + azar(-10, 10), o.ay - 30 - Math.random() * 40, Math.random() < 0.5 ? '#ff8a2e' : '#ffd84a', 1, 40); }
  }
}
