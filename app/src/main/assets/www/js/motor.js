'use strict';
// ─── Motor: lienzo, cámara, controles (teclado y joystick táctil), hojas LPC y bucle ───
const lienzo = document.getElementById('juego');
const ctx = lienzo.getContext('2d', { alpha: false });
const VISTA_ALTO = 380;   // cuánto mundo se ve en vertical (en píxeles del mundo); el ancho sale de la pantalla
let ESC = 1, VW = 640, VH = 360, DPR = 1;

const esVertical = () => innerHeight > innerWidth * 1.05;
const zoomActual = () => (typeof ajustes === 'undefined' ? 1 : (esVertical() ? ajustes.zoomV : ajustes.zoom) || 1);
const hudDY = () => (esVertical() ? 34 : 0);   // en vertical el bloque izquierdo del HUD baja para dejar el reloj arriba
function redimensionar() {
  DPR = Math.min(window.devicePixelRatio || 1, { alta: 2, media: 1.5, baja: 1 }[typeof resolucion === 'function' ? resolucion() : 'alta']);
  lienzo.width = Math.round(innerWidth * DPR);
  lienzo.height = Math.round(innerHeight * DPR);
  const alto = VISTA_ALTO / zoomActual();   // zoom de cámara (Gráficos o botón 🔍; uno para horizontal y otro para vertical)
  // en vertical (modo TikTok) manda el ancho: se ve un 85% de VISTA_ALTO a lo ancho y lo que dé a lo alto
  ESC = esVertical() ? lienzo.width / (alto * 0.85) : lienzo.height / alto;
  VW = lienzo.width / ESC; VH = lienzo.height / ESC;
}
addEventListener('resize', redimensionar);
redimensionar();

// ── Controles ──
const teclas = new Set();
addEventListener('keydown', e => { teclas.add(e.key.toLowerCase()); if (e.key === 'Escape' || e.key === 'p') window.alPausar && alPausar(); });
addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()));
addEventListener('blur', () => teclas.clear());
// Joystick flotante: aparece donde tocas. En cooperativo la pantalla se parte: la mitad izquierda es del jugador 1
// y la derecha del jugador 2 (cada uno con su joystick).
function crearJoy(el) { return { activo: false, id: null, x0: 0, y0: 0, dx: 0, dy: 0, R: 56, el, pomo: el.firstElementChild }; }
const joy = crearJoy(document.getElementById('joy')), joy2 = crearJoy(document.getElementById('joy2'));
const joyDe = e => (typeof J !== 'undefined' && J && J.coop && e.clientX > innerWidth / 2 ? joy2 : joy);
lienzo.addEventListener('pointerdown', e => {
  const k = joyDe(e);
  if (k.activo) return;
  Object.assign(k, { activo: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 });
  k.el.style.display = 'block'; k.el.style.left = e.clientX + 'px'; k.el.style.top = e.clientY + 'px';
  k.pomo.style.transform = 'translate(-50%,-50%)';
  lienzo.setPointerCapture(e.pointerId);
});
lienzo.addEventListener('pointermove', e => {
  for (const k of [joy, joy2]) {
    if (!k.activo || e.pointerId !== k.id) continue;
    let dx = e.clientX - k.x0, dy = e.clientY - k.y0;
    const l = Math.hypot(dx, dy);
    if (l > k.R) { dx *= k.R / l; dy *= k.R / l; }
    k.dx = dx / k.R; k.dy = dy / k.R;
    k.pomo.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }
});
const soltar = e => { for (const k of [joy, joy2]) if (e.pointerId === k.id) { k.activo = false; k.dx = k.dy = 0; k.el.style.display = 'none'; } };
lienzo.addEventListener('pointerup', soltar);
lienzo.addEventListener('pointercancel', soltar);
// jugador 2: flechas, su mando o el joystick derecho
function direccion2() {
  let x = 0, y = 0;
  if (teclas.has('arrowleft')) x--; if (teclas.has('arrowright')) x++; if (teclas.has('arrowup')) y--; if (teclas.has('arrowdown')) y++;
  if (x || y) { const l = Math.hypot(x, y); return [x / l, y / l]; }
  if (typeof dirMando === 'function') { const m = dirMando(1); if (m[0] || m[1]) return m; }
  const l = Math.hypot(joy2.dx, joy2.dy);
  return l < 0.15 ? [0, 0] : [joy2.dx, joy2.dy];
}

function direccion() {
  let x = 0, y = 0;
  const coop = typeof J !== 'undefined' && J && J.coop;   // en cooperativo las flechas son del jugador 2
  if (teclas.has('a') || (!coop && teclas.has('arrowleft'))) x--;
  if (teclas.has('d') || (!coop && teclas.has('arrowright'))) x++;
  if (teclas.has('w') || (!coop && teclas.has('arrowup'))) y--;
  if (teclas.has('s') || (!coop && teclas.has('arrowdown'))) y++;
  if (x || y) { const l = Math.hypot(x, y); return [x / l, y / l]; }
  if (typeof dirMando === 'function') { const m = dirMando(0); if (m[0] || m[1]) return m; }
  const l = Math.hypot(joy.dx, joy.dy);
  return l < 0.15 ? [0, 0] : [joy.dx, joy.dy];   // zona muerta del 15%
}

// ── Hojas LPC: filas 0-3 caminar (arriba, izquierda, abajo, derecha; 9 cuadros), fila 4 herido (6 cuadros) ──
const HOJAS = {};
function hoja(n) {
  if (!HOJAS[n]) { HOJAS[n] = new Image(); HOJAS[n].src = 'assets/pj/' + n + '.png'; }
  return HOJAS[n];
}
const FILA_DIR = { arriba: 0, izq: 1, abajo: 2, der: 3 };
function dirDe(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'izq' : 'der') : (dy < 0 ? 'arriba' : 'abajo'); }
// Dibuja con los pies en (x, y)
function dibujarPJ(nombre, x, y, dir, cuadro, escala = 1, herido = false) {
  const im = hoja(nombre);
  if (!im.complete || !im.naturalWidth) return;
  const fila = herido ? 4 : FILA_DIR[dir] ?? 2, c = herido ? Math.min(5, cuadro) : cuadro % 9;
  const t = 64 * escala;
  ctx.drawImage(im, c * 64, fila * 64, 64, 64, Math.round(x - t / 2), Math.round(y - t * 0.92), Math.round(t), Math.round(t));
}

// ── Sprites cacheados (rendimiento) ──
// Nada de ctx.filter en el juego: en Android cada filtro (brightness, drop-shadow…) obliga a dibujar fuera de la GPU y
// era lo que tumbaba los FPS cuando muchos enemigos parpadeaban al recibir golpes. En su lugar, la hoja ya teñida se
// prepara una vez y se pinta encima con transparencia.
const TINTES = {};
function hojaTinte(n, color) {
  const k = n + color, im = hoja(n);
  if (TINTES[k]) return TINTES[k];
  if (!im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return (TINTES[k] = c);
}
// personaje con un tinte encima (golpe = blanco, aliado = violeta, inmune = celeste, eco = azul pálido)
function dibujarPJTinte(nombre, x, y, dir, cuadro, escala, color, a) {
  dibujarPJ(nombre, x, y, dir, cuadro, escala);
  const t = hojaTinte(nombre, color); if (!t) return;
  const fila = FILA_DIR[dir] ?? 2, c = cuadro % 9, s = 64 * escala, a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * a; ctx.drawImage(t, c * 64, fila * 64, 64, 64, Math.round(x - s / 2), Math.round(y - s * 0.92), Math.round(s), Math.round(s)); ctx.globalAlpha = a0;
}
// brillo redondo y suave de un color (partículas, cristales); sombra ovalada en el suelo
const BRILLOS = {};
function brillo(color) {
  if (BRILLOS[color]) return BRILLOS[color];
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.fillStyle = color; const h = /^#[0-9a-f]{6}$/i.test(g.fillStyle) ? g.fillStyle : '#ffffff';   // el navegador lo deja como #rrggbb
  r.addColorStop(0, '#ffffff'); r.addColorStop(0.18, h); r.addColorStop(0.5, h + '66'); r.addColorStop(1, h + '00');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32); return (BRILLOS[color] = c);
}
const SOMBRA = (() => { const c = document.createElement('canvas'); c.width = 40; c.height = 16; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(20, 8, 19, 7, 0, 0, 6.28); g.fill(); return c; })();
const sombra = (x, y, rx, ry) => ctx.drawImage(SOMBRA, x - rx, y - ry, rx * 2, ry * 2);

// ── Cámara ──
const cam = { x: 0, y: 0, temblor: 0 };
function aMundo() {
  const s = cam.temblor > 0 && (typeof ajustes === 'undefined' || ajustes.temblor) ? cam.temblor * 6 : 0;
  ctx.setTransform(ESC, 0, 0, ESC, Math.round(lienzo.width / 2 - cam.x * ESC + (Math.random() - 0.5) * s), Math.round(lienzo.height / 2 - cam.y * ESC + (Math.random() - 0.5) * s));
  ctx.imageSmoothingEnabled = false;
}
const enPantalla = (x, y, m = 40) => Math.abs(x - cam.x) < VW / 2 + m && Math.abs(y - cam.y) < VH / 2 + m;

// ── Utilidades ──
const azar = (a, b) => a + Math.random() * (b - a);
const elegir = arr => arr[Math.floor(Math.random() * arr.length)];
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
function elegirPeso(lista) {
  let t = 0; for (const [, p] of lista) t += p;
  let r = Math.random() * t;
  for (const [v, p] of lista) if ((r -= p) <= 0) return v;
  return lista[0][0];
}
// Rejilla para buscar enemigos cerca sin recorrerlos todos
const REJ = 64;
let rejilla = new Map();
function llenarRejilla(lista) {
  rejilla = new Map();
  for (const e of lista) {
    const k = Math.floor(e.x / REJ) + ',' + Math.floor(e.y / REJ);
    let c = rejilla.get(k); if (!c) rejilla.set(k, c = []); c.push(e);
  }
}
function cerca(x, y, r, fn) {
  const x0 = Math.floor((x - r) / REJ), x1 = Math.floor((x + r) / REJ), y0 = Math.floor((y - r) / REJ), y1 = Math.floor((y + r) / REJ);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
    const c = rejilla.get(i + ',' + j); if (!c) continue;
    for (const e of c) if (!e.muerto && (e.x - x) ** 2 + (e.y - y) ** 2 <= (r + e.radio) ** 2) fn(e);
  }
}
