'use strict';
// ─── Ambiente oscuro y sangre ───
// Ambiente: después de dibujar el mundo y antes de los efectos, un solo relleno en modo "multiply" tiñe la escena
// con el color de cada mundo (más oscuro a medida que cae la noche y con la Maldición), una viñeta oscurece los
// bordes y una niebla roja sube con el tiempo. Encima, luces suaves (jugador, portal, altares, fatuos, proyectiles).
// Los efectos y partículas van después, así brillan sobre lo oscuro. Coste: 2-3 rellenos de pantalla por cuadro.
// Sangre: gotas con gravedad al golpear y al morir, y manchas que se estampan en el suelo ya pintado (los trozos de
// mundo.js), así que quedan toda la partida sin costar nada por cuadro.
const GRADO = { pradera: '#a99aae', camposanto: '#7a7590', torre: '#6e6488', volcan: '#c07a6c', pantano: '#8d9a7e', cripta: '#6c7088', cueva: '#767ea0', glaciar: '#98a8bc',
  santuario: '#8a9886', ruinas: '#a08e7e', eco: '#7a7890', campanario: '#6e6488', abismo: '#a0605a' };
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
let VINETA = null;
function vineta() {
  if (VINETA) return VINETA;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 60, 128, 128, 182);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.65, 'rgba(8,0,2,0.35)'); r.addColorStop(1, 'rgba(8,0,2,0.82)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return (VINETA = c);
}
const LUZ_MONSTRUO = { fatuo: '#ff8a2e', magma: '#ff6a1e', escarcha: '#6ec4ff', fantasma: '#b7c6e0', ojo: '#e07aa0', cristalino: '#8fd2f0' };
function ambiente() {
  if (!ajustes.oscuro || !J) return;
  const T = ctx.getTransform(), W = lienzo.width, H = lienzo.height;
  const dur = (MODOS[J.modoJuego] || MODOS.normal).dur, noche = J.mundo === 'pradera' ? Math.min(1, J.t / (isFinite(dur) ? dur : 1800)) : 0.5, mald = (J.maldicion || 0) / 5;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = mezcla(GRADO[J.mundo === 'pradera' ? J.mapa.id : J.mundo] || '#a99aae', mald > 0 ? '#5a2a2e' : '#4a4258', Math.min(0.75, noche * 0.45 + mald * 0.4)); ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const niebla = 0.05 + noche * 0.1 + mald * 0.12 + (J.mapa.id === 'camposanto' || J.mapa.id === 'torre' ? 0.06 : 0) + (J.modoJuego === 'dificil' ? 0.04 : 0);   // niebla roja que se espesa
  ctx.fillStyle = `rgba(110,8,14,${niebla.toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(vineta(), -W * 0.08, -H * 0.12, W * 1.16, H * 1.24);
  // luces (en coordenadas del mundo)
  ctx.setTransform(T); ctx.globalCompositeOperation = 'screen';
  const luz = (x, y, r, color, a) => { ctx.globalAlpha = a; ctx.drawImage(brillo(color), x - r, y - r, r * 2, r * 2); };
  luz(J.p.x, J.p.y - 16, 70, '#ffb070', 0.22);
  if (J.coop && J.p2 && !J.p2.caido) luz(J.p2.x, J.p2.y - 16, 60, '#9fd8ff', 0.18);
  if (J.portal) luz(J.portal.x, J.portal.y - 22, 70, J.portal.anom && J.portal.anom !== 'estable' ? ANOMALIAS[J.portal.anom].color : '#b06cff', 0.45);
  if (J.cofre) luz(J.cofre.x, J.cofre.y - 10, 40, '#ffd84a', 0.35);
  if (J.mundo === 'pradera') for (const o of J.cosas) if (!o.usado && enPantalla(o.x, o.y, 60)) {
    const c = { santuario: '#7fe0ff', altar_jefe: '#ff3a3a', codicia: '#c060ff', mena: '#ffd84a' }[o.tipo];
    if (c) luz(o.x, o.y - 30, 55, c, 0.3);
  }
  let n = 0;
  for (const e of J.enem) {
    if (n > 30) break;
    const c = e.brasero ? '#ffa040' : LUZ_MONSTRUO[e.tipo] || (e.jefe ? ELEMENTOS[(e.def || {}).elem || 'fuego'].color : null);
    if (c && enPantalla(e.x, e.y, 40)) { luz(e.x, e.y - 14, e.jefe ? 80 : 32, c, e.jefe ? 0.3 : 0.4); n++; }
  }
  for (const q of J.proy) { if (n++ > 60) break; luz(q.x, q.y, 22, ELEMENTOS[q.elem] ? ELEMENTOS[q.elem].color : '#ffffff', 0.35); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false;
}

// ── Sangre ──
// color según lo que es: roja (humanos y bestias), negra (no-muertos), verde o morada (babas), ceniza (espectros, sin mancha)
const SANGRE = { zombi: '#5a1a12', esqueleto: null, liche: null, fantasma: null, fatuo: null, escarcha: null, baba: '#3f7a2a', lodo: '#4a2a5e',
  magma: '#c0400e', ojo: '#6a0a1a', seta: '#7a5a3a', calabaza: '#c06010', frankenstein: '#2a3a10', vampiro: '#6a0010', arana: '#3a5a1a', larva: '#b8a050' };
const sangreDe = e => (e.eco ? null : SANGRE[e.tipo] !== undefined ? SANGRE[e.tipo] : '#a3121a');
const POLVO = { esqueleto: '#c8c0b0', liche: '#c8c0b0', fantasma: '#c8d4f0', fatuo: '#ffb060', escarcha: '#bfe8ff' };
const GOTAS = {};
function gota(color) {   // gota sólida con borde oscuro (la sangre no brilla)
  if (GOTAS[color]) return GOTAS[color];
  const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d');
  g.fillStyle = mezcla(color, '#000000', 0.45); g.beginPath(); g.arc(4, 4, 3.5, 0, 6.28); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(3.6, 3.6, 2.6, 0, 6.28); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(2, 2, 1, 1);
  return (GOTAS[color] = c);
}
const MANCHAS = {};
function mancha(color, k) {   // salpicadura irregular hecha a mano (6 variantes por color, con semilla fija)
  const clave = color + k;
  if (MANCHAS[clave]) return MANCHAS[clave];
  const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d');
  let s = 97 * (k + 1); const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const oscuro = mezcla(color, '#000000', 0.35);
  g.fillStyle = oscuro;
  for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(24 + (rnd() - 0.5) * 14, 24 + (rnd() - 0.5) * 9, 3 + rnd() * 7, 2 + rnd() * 5, rnd() * 3, 0, 6.28); g.fill(); }
  g.fillStyle = color;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(24 + (rnd() - 0.5) * 10, 24 + (rnd() - 0.5) * 6, 2 + rnd() * 5, 1.5 + rnd() * 3.5, rnd() * 3, 0, 6.28); g.fill(); }
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = 10 + rnd() * 12, r = 0.8 + rnd() * 1.6; g.fillStyle = rnd() < 0.5 ? color : oscuro; g.beginPath(); g.arc(24 + Math.cos(a) * d, 24 + Math.sin(a) * d * 0.6, r, 0, 6.28); g.fill(); }
  return (MANCHAS[clave] = c);
}
// estampa la mancha en los trozos de suelo ya pintados (si el trozo no está en memoria, no pasa nada)
function manchaSuelo(x, y, r, color) {
  const m = J.mapa; if (!m.trozos) return;
  const im = mancha(color, Math.floor(Math.random() * 6)), w = r * 2, h = r * 1.3;
  for (let j = Math.floor((y - h) / TROZO); j <= Math.floor((y + h) / TROZO); j++) for (let i = Math.floor((x - w) / TROZO); i <= Math.floor((x + w) / TROZO); i++) {
    const c = m.trozos.get(i + ',' + j); if (!c) continue;
    c.manchas = (c.manchas || 0) + 1; if (c.manchas > 160) continue;   // tope por trozo
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.9;
    g.drawImage(im, x - (i * TROZO - 1) - w / 2, y - (j * TROZO - 1) - h / 2, w, h); g.globalAlpha = 1;
  }
}
function gotas(x, y, color, n, fuerza = 90) {
  const tope = { alta: 320, media: 180, baja: 80 }[calidadFx()];
  for (let i = 0; i < n && J.parts.length < tope; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = fuerza * (0.4 + Math.random() * 0.8), vida = 0.35 + Math.random() * 0.35;
    J.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v: vida, v0: vida, color, r: 0.8 + Math.random() * 1.2, gota: true });
  }
}
function sangreGolpe(e) {
  if (e.brasero) return;
  if (ajustes.sangre === 'no' || Math.random() > (ajustes.sangre === 'reducida' ? 0.08 : 0.22)) return;
  const c = sangreDe(e); if (c) gotas(e.x, e.y - 18 * (e.escala || 1), c, 3, 60);
}
function sangreMuerte(e) {
  if (ajustes.sangre === 'no') return;
  const c = sangreDe(e), poca = ajustes.sangre === 'reducida', s = e.escala || 1;
  if (!c) { if (POLVO[e.tipo]) particulas(e.x, e.y - 16, POLVO[e.tipo], poca ? 3 : 7, 60); return; }   // huesos y espectros: polvo
  gotas(e.x, e.y - 16 * s, c, Math.round((e.jefe ? 40 : 9) * (poca ? 0.4 : 1)), e.jefe ? 160 : 110);
  if (!poca || Math.random() < 0.4) manchaSuelo(e.x + (Math.random() - 0.5) * 6, e.y, (e.jefe ? 34 : 14) * s * (poca ? 0.7 : 1), c);
  if (e.jefe) for (let i = 0; i < 5; i++) manchaSuelo(e.x + (Math.random() - 0.5) * 70, e.y + (Math.random() - 0.5) * 40, 10 + Math.random() * 12, c);
}
