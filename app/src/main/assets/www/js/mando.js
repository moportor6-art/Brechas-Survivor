'use strict';
// ─── Mando (Gamepad API, mapeo estándar: Xbox / PlayStation / genéricos) ───
// Juego: stick izquierdo o cruceta para moverte, stick derecho para apuntar, A o Y = definitiva ★, RB = velocidad ×1.5, Start = pausa, B = atrás.
// Menús: stick o cruceta mueven el foco entre botones y cartas, A elige, B vuelve.
// Cooperativo: con dos mandos, el 1 es del jugador 1 y el 2 del jugador 2; con uno solo, el mando es del jugador 2
// (el 1 juega con el teclado WASD o el táctil).
const MANDO = { dir: [[0, 0], [0, 0]], mira: [[0, 0], [0, 0]], previo: {}, conectados: 0 };
const ZM = 0.22;   // zona muerta
function padsConectados() { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected); } catch (e) { return []; } }
// qué mando le toca a cada jugador
function padDe(j, pads) {
  if (J && J.coop) return pads.length >= 2 ? pads[j] : j === 1 ? pads[0] : null;
  return j === 0 ? pads[0] : null;
}
const pulsado = (p, i) => !!(p && p.buttons[i] && p.buttons[i].pressed);
function leerMandos() {
  const pads = padsConectados(); MANDO.conectados = pads.length;
  for (let j = 0; j < 2; j++) {
    const p = padDe(j, pads); let x = 0, y = 0;
    if (p) {
      x = p.axes[0] || 0; y = p.axes[1] || 0;
      if (pulsado(p, 14)) x = -1; if (pulsado(p, 15)) x = 1; if (pulsado(p, 12)) y = -1; if (pulsado(p, 13)) y = 1;
      const l = Math.hypot(x, y); if (l < ZM) x = y = 0; else if (l > 1) { x /= l; y /= l; }
    }
    MANDO.dir[j] = [x, y];
    let mx = p ? p.axes[2] || 0 : 0, my = p ? p.axes[3] || 0 : 0; const lm = Math.hypot(mx, my);
    MANDO.mira[j] = lm < 0.4 ? [0, 0] : [mx / lm, my / lm];
  }
  for (const p of pads) {   // botones: solo al bajar (no se repiten mientras siguen apretados)
    const prev = MANDO.previo[p.index] || [], ahora = p.buttons.map(b => b.pressed);
    const baja = i => ahora[i] && !prev[i];
    const j = J && J.coop && pads.length >= 2 ? pads.indexOf(p) : J && J.coop ? 1 : 0;
    if (enMenu()) {
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0, ejes = MANDO.ejes || {}, d = (k, v) => { const on = Math.abs(v) > 0.6 ? Math.sign(v) : 0, r = on && on !== ejes[k]; ejes[k] = on; return r ? on : 0; };
      const dx = (baja(15) ? 1 : baja(14) ? -1 : 0) || d(p.index + 'x', ax), dy = (baja(13) ? 1 : baja(12) ? -1 : 0) || d(p.index + 'y', ay); MANDO.ejes = ejes;
      if (dx || dy) moverFoco(dx, dy);
      if (baja(0)) { const f = document.activeElement; if (f && f !== document.body && visible(f)) f.click(); else moverFoco(0, 1); }
    } else if (J && J.modo === 'juego') {
      if (baja(0) || baja(3)) { if (j === 0) definitiva(); else if (typeof definitivaP2 === 'function') definitivaP2(); }
      if (baja(5) && j === 0) { ajustes.rapido = !ajustes.rapido; guardarAjustes(); pintarBotonVel(); aviso(ajustes.rapido ? 'Velocidad ×1.5' : 'Velocidad normal'); }
    }
    if (baja(1) && window.psBack) psBack();
    if (baja(9)) { if (J && (J.modo === 'juego' || J.modo === 'pausa')) alPausar(); else if (window.psBack) psBack(); }
    MANDO.previo[p.index] = ahora;
  }
}
setInterval(leerMandos, 16);
addEventListener('gamepadconnected', () => { if (typeof aviso === 'function' && J) aviso('Mando conectado'); });
const dirMando = j => MANDO.dir[j];

// ── Foco para menús ──
const visible = el => !!(el.offsetWidth || el.offsetHeight) && getComputedStyle(el).visibility !== 'hidden';
function enMenu() {
  if (window.EditorHUD && EditorHUD.abierto) return false;
  return [...document.querySelectorAll('.pantalla')].some(p => p.style.display === 'flex');
}
function enfocables() {
  const pan = [...document.querySelectorAll('.pantalla')].find(p => p.style.display === 'flex');
  return pan ? [...pan.querySelectorAll('button:not([disabled]), select, input')].filter(visible) : [];
}
function moverFoco(dx, dy) {
  const lista = enfocables(); if (!lista.length) return;
  const act = document.activeElement;
  if (!lista.includes(act)) { lista[0].focus(); return; }
  const a = act.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let mejor = null, md = Infinity;
  for (const el of lista) {
    if (el === act) continue;
    const b = el.getBoundingClientRect(), bx = b.left + b.width / 2 - ax, by = b.top + b.height / 2 - ay;
    const adelante = dx ? bx * dx : by * dy, lado = dx ? Math.abs(by) : Math.abs(bx);
    if (adelante <= 4) continue;
    const dist = adelante + lado * 2.5;
    if (dist < md) { md = dist; mejor = el; }
  }
  if (mejor) { mejor.focus(); mejor.scrollIntoView({ block: 'nearest' }); sonar('select', { vol: 0.35, min: 60 }); }
}
