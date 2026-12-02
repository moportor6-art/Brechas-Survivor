'use strict';
// ─── Dibujo: suelo de cada mundo, adornos, portal, personajes, ataques, efectos y HUD ───
// shortcut: suelo y adornos dibujados por código; cuando estén los tiles LPC (OpenGameArt) se cambian aquí.
const SUELOS = {};
function sueloDe(m) {
  if (SUELOS[m]) return SUELOS[m];
  const M = MUNDOS[m], c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  let s = m.length * 977;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = M.suelo[0]; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { g.fillStyle = M.suelo[1 + (rnd() * 2 | 0)]; g.fillRect(rnd() * 128 | 0, rnd() * 128 | 0, 2, 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = M.detalle; g.globalAlpha = 0.5; g.fillRect(rnd() * 128 | 0, rnd() * 128 | 0, 1, 2); }
  g.globalAlpha = 1;
  return SUELOS[m] = ctx.createPattern(c, 'repeat');
}
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };
function adornos(m) {
  const P = 96, x0 = Math.floor((cam.x - VW / 2) / P) - 1, x1 = Math.floor((cam.x + VW / 2) / P) + 1, y0 = Math.floor((cam.y - VH / 2) / P) - 1, y1 = Math.floor((cam.y + VH / 2) / P) + 1;
  const tipo = MUNDOS[m].props;
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
    const h = hash(i, j); if (h > 0.22) continue;
    const x = i * P + hash(j, i) * P, y = j * P + hash(i + 7, j) * P;
    if (m !== 'pradera' && Math.hypot(x, y) > ARENA_R - 30) continue;
    if (tipo === 'bosque') { if (h < 0.12) arbol(x, y); else piedra(x, y, '#7b7b7b'); }
    else if (tipo === 'rocas') { piedra(x, y, '#5a3a32'); if (h < 0.08) brasa(x, y); }
    else if (tipo === 'charcos') charco(x, y);
    else if (tipo === 'lapidas') lapida(x, y);
    else if (tipo === 'columnas') columna(x, y);
  }
}
function arbol(x, y) {
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x - 12, y - 2, 24, 5);
  ctx.fillStyle = '#5b3b22'; ctx.fillRect(x - 3, y - 16, 6, 16);
  ctx.fillStyle = '#2f5a2a'; ctx.beginPath(); ctx.arc(x, y - 28, 15, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#3d7334'; ctx.beginPath(); ctx.arc(x - 4, y - 32, 9, 0, 6.28); ctx.fill();
}
function piedra(x, y, c) { ctx.fillStyle = c; ctx.fillRect(x - 6, y - 5, 12, 6); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(x - 5, y - 5, 6, 2); }
function brasa(x, y) { ctx.fillStyle = `rgba(255,${100 + Math.sin(J.tb * 4 + x) * 40 | 0},40,.8)`; ctx.fillRect(x + 8, y - 2, 3, 3); }
function charco(x, y) { ctx.fillStyle = 'rgba(70,110,50,.6)'; ctx.beginPath(); ctx.ellipse(x, y, 18, 7, 0, 0, 6.28); ctx.fill(); }
function lapida(x, y) { ctx.fillStyle = '#5d6676'; ctx.fillRect(x - 5, y - 14, 10, 14); ctx.fillRect(x - 6, y - 2, 12, 3); ctx.fillStyle = '#3c4350'; ctx.fillRect(x - 1, y - 11, 2, 6); ctx.fillRect(x - 3, y - 9, 6, 2); }
function columna(x, y) { ctx.fillStyle = '#3e3760'; ctx.fillRect(x - 6, y - 30, 12, 30); ctx.fillStyle = '#c79bff'; ctx.globalAlpha = 0.4 + Math.sin(J.tb * 2 + x) * 0.2; ctx.fillRect(x - 2, y - 26, 4, 22); ctx.globalAlpha = 1; }

function dibujar() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0a14'; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  if (!J) return;
  aMundo();
  const m = J.mundo;
  ctx.fillStyle = sueloDe(m);
  if (m === 'pradera') ctx.fillRect(cam.x - VW / 2 - 64, cam.y - VH / 2 - 64, VW + 128, VH + 128);
  else {   // arena redonda flotando en el vacío
    ctx.beginPath(); ctx.arc(0, 0, ARENA_R, 0, 6.28); ctx.fill();
    ctx.strokeStyle = MUNDOS[m].detalle; ctx.lineWidth = 3; ctx.globalAlpha = 0.6 + Math.sin(J.tb * 3) * 0.3; ctx.stroke(); ctx.globalAlpha = 1;
  }
  adornos(m);
  for (const k of J.marcas) if (k.tipo === 'zona') { ctx.fillStyle = k.color; ctx.globalAlpha = 0.25 + 0.25 * (1 - k.v / k.max); ctx.beginPath(); ctx.ellipse(k.x, k.y, k.r, k.r * 0.7, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; }
  for (const g of J.gemas) { ctx.fillStyle = g.v >= 10 ? '#ff5c8a' : g.v >= 3 ? '#6cff8f' : '#6fd0ff'; ctx.fillRect(Math.round(g.x) - 2, Math.round(g.y) - 3, 4, 6); }
  if (J.portal) portal(J.portal.x, J.portal.y, MUNDOS[J.portal.mundo].detalle);
  if (J.cofre) cofre(J.cofre.x, J.cofre.y);
  for (const id in J.hab) if (J.hab[id].r) { ctx.fillStyle = ELEMENTOS[HABILIDADES[id].elem].color; ctx.globalAlpha = 0.12; ctx.beginPath(); ctx.ellipse(J.p.x, J.p.y - 8, J.hab[id].r, J.hab[id].r * 0.75, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; }
  // personajes ordenados por y (los de abajo tapan a los de arriba)
  const lista = J.enem.filter(e => enPantalla(e.x, e.y, 60));
  lista.push(J.p);
  lista.sort((a, b) => a.y - b.y);
  for (const e of lista) {
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 10 * (e.escala || 1), 4 * (e.escala || 1), 0, 0, 6.28); ctx.fill();
    if (e === J.p) {
      if (J.p.inv > 0 && Math.floor(J.tb * 20) % 2) continue;
      const anda = direccion()[0] || direccion()[1];
      dibujarPJ(J.pj, e.x, e.y, e.dir, anda ? 1 + Math.floor(e.paso) % 8 : 0);
    } else {
      if (e.flash > 0) ctx.filter = 'brightness(2.5)';
      dibujarPJ(e.hoja, e.x, e.y, e.dir, 1 + Math.floor(e.paso) % 8, e.escala);
      if (e.flash > 0) ctx.filter = 'none';
      if (e.veneno && e.veneno.t > 0) { ctx.fillStyle = ELEMENTOS.veneno.color; ctx.fillRect(e.x - 1, e.y - 52 * e.escala, 2, 2); }
      if (e.lento > 0) { ctx.fillStyle = 'rgba(127,216,255,.35)'; ctx.fillRect(e.x - 8, e.y - 4, 16, 3); }
    }
  }
  // ataques
  for (const id in J.hab) if (J.hab[id].pos) for (const [x, y, a] of J.hab[id].pos) cuchilla(x, y, a, ELEMENTOS[HABILIDADES[id].elem].color);
  for (const q of J.proy) bola(q.x, q.y, q.tam, ELEMENTOS[q.elem].color);
  for (const b of J.balas) bola(b.x, b.y, 4, b.color);
  for (const k of J.marcas) marca(k);
  for (const q of J.parts) { ctx.globalAlpha = Math.min(1, q.v * 2); ctx.fillStyle = q.color; ctx.fillRect(q.x, q.y, q.r, q.r); }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const t of J.textos) {
    ctx.font = (t.grande ? 'bold 13px' : 'bold 9px') + ' monospace'; ctx.globalAlpha = Math.min(1, t.v * 3);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText(t.t, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.t, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  hud();
}
function portal(x, y, c) {
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 1 ? '#fff' : c; ctx.lineWidth = 3 - i; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.ellipse(x, y - 22, 14 + i * 4 + Math.sin(J.tb * 4 + i) * 2, 22 + i * 4, 0, 0, 6.28); ctx.stroke();
  }
  ctx.fillStyle = '#150a25'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(x, y - 22, 12, 20, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
  for (let i = 0; i < 2; i++) particulas(x + azar(-14, 14), y - azar(0, 44), c, 1, 10);
}
function cofre(x, y) {
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(x - 10, y - 14, 20, 14); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 10, y - 9, 20, 2); ctx.fillRect(x - 2, y - 11, 4, 5);
  ctx.strokeStyle = '#ffd84a'; ctx.globalAlpha = 0.5 + Math.sin(J.tb * 5) * 0.4; ctx.strokeRect(x - 12, y - 16, 24, 18); ctx.globalAlpha = 1;
}
function bola(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; }
function cuchilla(x, y, a, c) { ctx.save(); ctx.translate(x, y); ctx.rotate(a + 1.57); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(4, 0); ctx.lineTo(0, 9); ctx.lineTo(-2, 0); ctx.fill(); ctx.restore(); }
function marca(k) {
  const f = k.v / k.max;
  ctx.globalAlpha = Math.min(1, f * 1.5); ctx.strokeStyle = k.color; ctx.fillStyle = k.color;
  if (k.tipo === 'anillo') { ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(k.x, k.y, k.r * (1.1 - f * 0.6), k.r * 0.75 * (1.1 - f * 0.6), 0, 0, 6.28); ctx.stroke(); }
  else if (k.tipo === 'linea') { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo((k.x + k.x2) / 2 + azar(-6, 6), (k.y + k.y2) / 2 + azar(-6, 6)); ctx.lineTo(k.x2, k.y2); ctx.stroke(); }
  else if (k.tipo === 'lanza') { ctx.lineWidth = 6 * f + 2; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x2, k.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  else if (k.tipo === 'ola') { ctx.globalAlpha = f * 0.45; ctx.beginPath(); ctx.moveTo(k.x, k.y); if (k.circulo) ctx.arc(k.x, k.y, k.r * (1.2 - f * 0.5), 0, 6.28); else ctx.arc(k.x, k.y, k.r * (1.2 - f * 0.5), k.a - 0.8, k.a + 0.8); ctx.fill(); }
  ctx.globalAlpha = 1;
}

// ── HUD (en pantalla) ──
function hud() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const W = innerWidth, p = J.p;
  ctx.fillStyle = '#1b1530'; ctx.fillRect(0, 0, W, 8);
  ctx.fillStyle = '#6fd0ff'; ctx.fillRect(0, 0, W * Math.min(1, J.xp / J.xpSig), 8);
  ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
  const tt = J.mundo === 'pradera' ? reloj(J.t) : MUNDOS[J.mundo].nombre;
  ctx.strokeText(tt, W / 2, 28); ctx.fillText(tt, W / 2, 28);
  ctx.textAlign = 'left'; ctx.font = 'bold 12px monospace';
  const info = `Nv ${J.nivel}  ☠ ${J.kills}  ⟁ ${J.brechas}`;
  ctx.strokeText(info, 10, 26); ctx.fillText(info, 10, 26);
  // vida
  ctx.fillStyle = '#3a0d14'; ctx.fillRect(10, 34, 140, 9); ctx.fillStyle = '#e8384f'; ctx.fillRect(10, 34, 140 * Math.max(0, p.vida / p.vidaMax), 9);
  ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.strokeRect(10, 34, 140, 9);
  // habilidades y objetos
  let x = 10;
  for (const id in J.hab) { icono(x, 48, ELEMENTOS[HABILIDADES[id].elem].color, J.hab[id].evo ? '★' : J.hab[id].nivel, sinergiaDe(id)); x += 22; }
  x = 10;
  for (const id in J.obj) { icono(x, 70, '#8a8aa6', J.obj[id]); x += 22; }
  for (const id of J.rel) { icono(x, 70, '#ffd84a', RELIQUIAS[id].icono); x += 22; }
  // jefe
  const jf = J.jefe;
  if (jf && !jf.muerto) {
    const w = Math.min(420, W * 0.6), x0 = (W - w) / 2;
    ctx.fillStyle = '#000a'; ctx.fillRect(x0 - 2, 38, w + 4, 14); ctx.fillStyle = '#b8243a'; ctx.fillRect(x0, 40, w * Math.max(0, jf.vida / jf.vidaMax), 10);
    ctx.textAlign = 'center'; ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#fff'; ctx.fillText(jf.nombre, W / 2, 64);
  }
  // flecha al portal
  if (J.portal) flecha(J.portal, `Brecha ${Math.ceil(J.portal.v)}s`, MUNDOS[J.portal.mundo].detalle);
  if (J.cofre) flecha(J.cofre, 'Cofre', '#ffd84a');
  if (J.aviso) {
    ctx.globalAlpha = Math.min(1, J.aviso.v); ctx.textAlign = 'center'; ctx.font = 'bold 16px monospace';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeText(J.aviso.t, W / 2, innerHeight * 0.3); ctx.fillStyle = '#ffe27a'; ctx.fillText(J.aviso.t, W / 2, innerHeight * 0.3);
    ctx.globalAlpha = 1;
  }
}
function icono(x, y, c, t, marco) {
  ctx.fillStyle = '#0008'; ctx.fillRect(x, y, 20, 20); ctx.fillStyle = c; ctx.fillRect(x + 2, y + 2, 16, 16);
  if (marco) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, 18, 18); }
  ctx.fillStyle = '#000'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText(t, x + 10, y + 14);
}
function flecha(o, txt, c) {
  const sx = (o.x - cam.x) * ESC / DPR + innerWidth / 2, sy = (o.y - cam.y) * ESC / DPR + innerHeight / 2;
  if (sx > 20 && sx < innerWidth - 20 && sy > 20 && sy < innerHeight - 20) return;
  const a = Math.atan2(sy - innerHeight / 2, sx - innerWidth / 2), r = Math.min(innerWidth, innerHeight) / 2 - 30;
  const x = innerWidth / 2 + Math.cos(a) * r * (innerWidth / innerHeight > 1 ? 1.6 : 1), y = innerHeight / 2 + Math.sin(a) * r;
  ctx.save(); ctx.translate(Math.max(20, Math.min(innerWidth - 20, x)), Math.max(20, Math.min(innerHeight - 20, y)));
  ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.fill(); ctx.restore();
  ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = c;
  ctx.fillText(txt, Math.max(40, Math.min(innerWidth - 40, x)), Math.max(14, Math.min(innerHeight - 24, y)) + 22);
}
const reloj = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
