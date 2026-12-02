'use strict';
// ─── Mundos generados con WorldGen (js/worldgen.js, copia de dist/worldgen.js del repo worldgen) ───
// Cada partida genera una Pradera nueva (isla grande con árboles, rocas, ruinas y casas) y cada brecha su propia arena.
// Todo se valida con checkReachable: el 97% del suelo tiene que poder recorrerse (si no, prueba con otra semilla).
// Los obstáculos son cápsulas (segmento + radio): chocan el jugador y los enemigos; los disparos los atraviesan.
const WG = window.WorldGen;
const G = WG.core.geom;
const BIOMAS_BR = {
  pradera: { rx: 1500, ry: 1100, rugosidad: 0.38, detalle: 1.6, separacion: 135, fuera: '#2a5d86', orilla: '#d9c48c',
    obstaculos: [{ tipo: 'arbol', peso: 6, color: '#2f5a2a', r: [15, 21], largo: [0, 0] }, { tipo: 'roca', peso: 2, color: '#7b7b74', r: [16, 28], largo: [0, 26] },
      { tipo: 'ruina', peso: 1, color: '#9a9180', r: [9, 12], largo: [90, 190] }, { tipo: 'casa', peso: 1, color: '#7a4b30', r: [26, 34], largo: [30, 70] }],
    decoracion: [{ tipo: 'flores', color: '#f2d14b', separacion: 120 }, { tipo: 'arbusto', color: '#3d7334', separacion: 95 }, { tipo: 'hongo', color: '#d9543c', separacion: 320 }] },
  volcan: { rx: 400, ry: 300, rugosidad: 0.45, detalle: 2, separacion: 85, fuera: '#120606', orilla: '#ff6a2a',
    obstaculos: [{ tipo: 'roca', peso: 4, color: '#4a2c26', r: [18, 28], largo: [0, 24] }, { tipo: 'obsidiana', peso: 2, color: '#1d1420', r: [9, 12], largo: [50, 110] }],
    decoracion: [{ tipo: 'brasa', color: '#ff7a2e', separacion: 60 }, { tipo: 'grieta', color: '#ff4a1a', separacion: 110 }] },
  pantano: { rx: 420, ry: 310, rugosidad: 0.55, detalle: 2.3, separacion: 80, fuera: '#0e1a10', orilla: '#5d7a3c',
    obstaculos: [{ tipo: 'seco', peso: 4, color: '#3b2f22', r: [14, 18], largo: [0, 0] }, { tipo: 'tronco', peso: 2, color: '#5a4126', r: [10, 13], largo: [60, 120] }],
    decoracion: [{ tipo: 'charco', color: '#466e32', separacion: 80 }, { tipo: 'junco', color: '#8aa64a', separacion: 55 }] },
  cripta: { rx: 380, ry: 290, rugosidad: 0.2, detalle: 1.2, separacion: 75, fuera: '#05070c', orilla: '#7fd8ff',
    obstaculos: [{ tipo: 'lapida', peso: 4, color: '#5d6676', r: [9, 11], largo: [0, 0] }, { tipo: 'sarcofago', peso: 2, color: '#4a5363', r: [12, 14], largo: [36, 56] },
      { tipo: 'pilar', peso: 1, color: '#6e788a', r: [15, 18], largo: [0, 0] }],
    decoracion: [{ tipo: 'huesos', color: '#e8e2d0', separacion: 90 }, { tipo: 'vela', color: '#ffd27a', separacion: 140 }] },
  ruinas: { rx: 420, ry: 300, rugosidad: 0.3, detalle: 1.4, separacion: 90, fuera: '#08060f', orilla: '#c79bff',
    obstaculos: [{ tipo: 'columna', peso: 3, color: '#3e3760', r: [12, 15], largo: [0, 0] }, { tipo: 'muro', peso: 2, color: '#4a4270', r: [9, 11], largo: [90, 170] }],
    decoracion: [{ tipo: 'runa', color: '#c79bff', separacion: 100 }, { tipo: 'cristal', color: '#7fe0ff', separacion: 170 }] },
};

// Genera el mapa de un mundo. libres: puntos que deben quedar despejados (aparición del jugador y del jefe)
function generarMapa(semilla, id) {
  const B = BIOMAS_BR[id], arena = id !== 'pradera';
  const libres = arena ? [[0, B.ry * 0.45], [0, -B.ry * 0.3]] : [[0, 0]];
  const res = WG.core.validate.firstValid(semilla, s => {
    const rng = WG.core.createRng(s);
    const walk = G.roundPoly(WG.core.shapes.island(s + '|isla', { rx: B.rx, ry: B.ry, rugosidad: B.rugosidad, detalle: B.detalle, puntos: 96, suavizado: 3 }));
    const b = G.polyBounds(walk), libre = (x, y, m) => libres.every(([lx, ly]) => Math.hypot(x - lx, y - ly) > m);
    const rO = rng.fork('obstaculos'), obst = [];
    for (const [x, y] of WG.core.poissonDisk(rO, b, B.separacion, (x, y) => G.pointInPoly(x, y, walk) && G.distToPolyEdge(x, y, walk) > 40 && libre(x, y, 110))) {
      const t = rO.weighted(B.obstaculos), r = Math.round(rO.range(t.r[0], t.r[1])), largo = rO.range(t.largo[0], t.largo[1]), a = rO.range(0, Math.PI);
      const c = { ax: x - Math.cos(a) * largo / 2, ay: y - Math.sin(a) * largo / 2, bx: x + Math.cos(a) * largo / 2, by: y + Math.sin(a) * largo / 2, r, tipo: t.tipo, color: t.color };
      if ([[c.ax, c.ay], [c.bx, c.by]].every(([px, py]) => G.pointInPoly(px, py, walk) && G.distToPolyEdge(px, py, walk) > r) && libres.every(([lx, ly]) => !G.capsuleHit(c, lx, ly, 70))) obst.push(c);
    }
    const rD = rng.fork('decoracion'), deco = [];
    for (const d of B.decoracion) for (const [x, y] of WG.core.poissonDisk(rD.fork(d.tipo), b, d.separacion, (x, y) => G.pointInPoly(x, y, walk) && !obst.some(o => G.capsuleHit(o, x, y, 8))))
      deco.push({ tipo: d.tipo, color: d.color, x: Math.round(x), y: Math.round(y), h: rD.next() });
    const check = WG.core.validate.checkReachable({ bounds: b, celda: arena ? 16 : 24, spawn: libres[0], minRatio: 0.97, minArea: G.polyArea(walk) * 0.5,
      walkable: (x, y) => G.pointInPoly(x, y, walk) && !obst.some(o => G.capsuleHit(o, x, y, 14)) });
    return { mapa: { id, walk, obst, deco, bounds: b, B, inicio: libres[0], jefe: libres[1] || null }, check };
  }, 20);
  const m = res.mapa;
  // rejilla de obstáculos para chocar sin recorrerlos todos
  m.rej = new Map();
  for (const o of m.obst) {
    const x0 = Math.floor((Math.min(o.ax, o.bx) - o.r) / 128), x1 = Math.floor((Math.max(o.ax, o.bx) + o.r) / 128);
    const y0 = Math.floor((Math.min(o.ay, o.by) - o.r) / 128), y1 = Math.floor((Math.max(o.ay, o.by) + o.r) / 128);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = i + ',' + j; if (!m.rej.has(k)) m.rej.set(k, []); m.rej.get(k).push(o); }
  }
  m.semilla = semilla; m.valido = res.check.ok;
  return m;
}

// Mantiene a alguien (jugador o enemigo) dentro del suelo y fuera de los obstáculos
function enSuelo(o, radio = 10) {
  const m = J.mapa;
  if (!G.pointInPoly(o.x, o.y, m.walk)) {   // fuera: al punto más cercano de la orilla, un poco hacia dentro
    let mejor = null, d = Infinity;
    const w = m.walk;
    for (let i = 0, n = w.length; i < n; i++) {
      const [ax, ay] = w[i], [bx, by] = w[(i + 1) % n], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.y - ay) * dy) / l2)), px = ax + dx * t, py = ay + dy * t, q = (o.x - px) ** 2 + (o.y - py) ** 2;
      if (q < d) { d = q; mejor = [px, py]; }
    }
    const cx = (m.bounds.x0 + m.bounds.x1) / 2, cy = (m.bounds.y0 + m.bounds.y1) / 2, l = Math.hypot(cx - mejor[0], cy - mejor[1]) || 1;
    o.x = mejor[0] + (cx - mejor[0]) / l * 3; o.y = mejor[1] + (cy - mejor[1]) / l * 3;
  }
  const lista = m.rej.get(Math.floor(o.x / 128) + ',' + Math.floor(o.y / 128));
  if (!lista) return;
  for (const c of lista) {   // empuja fuera de la cápsula por el camino más corto
    const dx = c.bx - c.ax, dy = c.by - c.ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((o.x - c.ax) * dx + (o.y - c.ay) * dy) / l2)) : 0;
    const px = c.ax + dx * t, py = c.ay + dy * t, ex = o.x - px, ey = o.y - py, d = Math.hypot(ex, ey), min = c.r + radio;
    if (d < min) { if (d < 0.01) { o.x += min; continue; } o.x = px + ex / d * min; o.y = py + ey / d * min; }
  }
}
function libreEn(x, y, radio = 14) {
  const m = J.mapa;
  return G.pointInPoly(x, y, m.walk) && G.distToPolyEdge(x, y, m.walk) > radio && !(m.rej.get(Math.floor(x / 128) + ',' + Math.floor(y / 128)) || []).some(o => G.capsuleHit(o, x, y, radio));
}
// Un punto libre a cierta distancia de (x, y); si no hay, el más cercano posible
function puntoLibre(x, y, rMin, rMax, intentos = 14) {
  for (let i = 0; i < intentos; i++) {
    const a = Math.random() * 6.28, r = azar(rMin, rMax), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (libreEn(px, py)) return [px, py];
  }
  const o = { x: x + azar(-rMax, rMax), y: y + azar(-rMax, rMax) };
  enSuelo(o, 14);
  return [o.x, o.y];
}

// ── Dibujo del mapa ──
function dibujarMapa() {
  const m = J.mapa, B = m.B;
  ctx.fillStyle = B.fuera; ctx.fillRect(cam.x - VW / 2 - 8, cam.y - VH / 2 - 8, VW + 16, VH + 16);
  ctx.beginPath();
  m.walk.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.strokeStyle = B.orilla; ctx.lineWidth = m.id === 'pradera' ? 26 : 8;
  if (m.id !== 'pradera') ctx.globalAlpha = 0.55 + Math.sin(J.tb * 3) * 0.3;
  ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = sueloDe(m.id); ctx.fill();
  for (const d of m.deco) if (enPantalla(d.x, d.y, 20)) deco(d);
  for (const o of m.obst) if (enPantalla((o.ax + o.bx) / 2, (o.ay + o.by) / 2, Math.hypot(o.bx - o.ax, o.by - o.ay) / 2 + o.r + 40)) obstaculo(o);
}
function deco(d) {
  const { x, y, color: c } = d;
  ctx.fillStyle = c;
  switch (d.tipo) {
    case 'flores': ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 4, y + 2, 2, 2); ctx.fillStyle = '#e86a9a'; ctx.fillRect(x + 2, y + 4, 2, 2); break;
    case 'arbusto': ctx.beginPath(); ctx.ellipse(x, y, 9, 6, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#4d8f40'; ctx.fillRect(x - 4, y - 4, 4, 3); break;
    case 'hongo': ctx.fillRect(x - 3, y - 4, 6, 3); ctx.fillStyle = '#eee'; ctx.fillRect(x - 1, y - 1, 2, 3); break;
    case 'brasa': brasa(x - 8, y); break;
    case 'grieta': ctx.globalAlpha = 0.5 + Math.sin(J.tb * 2 + x) * 0.3; ctx.fillRect(x - 8, y, 16, 1); ctx.fillRect(x - 2, y - 2, 1, 5); ctx.globalAlpha = 1; break;
    case 'charco': ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.ellipse(x, y, 16, 6, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; break;
    case 'junco': ctx.fillRect(x, y - 8, 1, 8); ctx.fillRect(x + 3, y - 6, 1, 6); break;
    case 'huesos': ctx.fillRect(x - 4, y, 8, 2); ctx.fillRect(x - 5, y - 1, 2, 4); break;
    case 'vela': ctx.fillStyle = '#ddd'; ctx.fillRect(x, y - 5, 2, 5); ctx.fillStyle = c; ctx.globalAlpha = 0.7 + Math.sin(J.tb * 9 + x) * 0.3; ctx.fillRect(x, y - 8, 2, 3); ctx.globalAlpha = 1; break;
    case 'runa': ctx.globalAlpha = 0.35 + Math.sin(J.tb * 2 + y) * 0.25; ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.strokeRect(x - 5, y - 3, 10, 6); ctx.globalAlpha = 1; break;
    case 'cristal': ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 4, y); ctx.lineTo(x - 4, y); ctx.fill(); break;
  }
}
function obstaculo(o) {
  const mx = (o.ax + o.bx) / 2, my = (o.ay + o.by) / 2;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(mx, my + o.r * 0.5, o.r + Math.abs(o.bx - o.ax) / 2, o.r * 0.45 + Math.abs(o.by - o.ay) / 4, 0, 0, 6.28); ctx.fill();
  switch (o.tipo) {
    case 'arbol': ctx.fillStyle = '#5b3b22'; ctx.fillRect(mx - 3, my - 6, 6, 12); ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(mx, my - 16, o.r, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#3d7334'; ctx.beginPath(); ctx.arc(mx - o.r * 0.3, my - 20, o.r * 0.55, 0, 6.28); ctx.fill(); return;
    case 'seco': ctx.strokeStyle = o.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(mx, my + 4); ctx.lineTo(mx, my - 26); ctx.moveTo(mx, my - 14); ctx.lineTo(mx - 10, my - 24); ctx.moveTo(mx, my - 18); ctx.lineTo(mx + 9, my - 30); ctx.stroke(); return;
    case 'lapida': lapida(mx, my + 4); return;
    case 'pilar': case 'columna': ctx.fillStyle = o.color; ctx.fillRect(mx - o.r * 0.7, my - 34, o.r * 1.4, 38); ctx.fillStyle = '#ffffff22'; ctx.fillRect(mx - o.r * 0.7, my - 34, 3, 38);
      if (o.tipo === 'columna') { ctx.fillStyle = '#c79bff'; ctx.globalAlpha = 0.4 + Math.sin(J.tb * 2 + mx) * 0.2; ctx.fillRect(mx - 2, my - 30, 4, 28); ctx.globalAlpha = 1; } return;
    case 'casa': {
      const w = Math.hypot(o.bx - o.ax, o.by - o.ay) + o.r * 1.4, h = o.r * 1.5;
      ctx.fillStyle = '#c9b48a'; ctx.fillRect(mx - w / 2, my - h * 0.6, w, h); ctx.fillStyle = o.color; ctx.beginPath(); ctx.moveTo(mx - w / 2 - 4, my - h * 0.6); ctx.lineTo(mx, my - h * 1.4); ctx.lineTo(mx + w / 2 + 4, my - h * 0.6); ctx.fill();
      ctx.fillStyle = '#5b3b22'; ctx.fillRect(mx - 5, my + h * 0.4 - 14, 10, 14); return;
    }
  }
  // cápsula: rocas, ruinas, muros, troncos, sarcófagos, obsidiana
  ctx.lineCap = 'round'; ctx.strokeStyle = o.color; ctx.lineWidth = o.r * 2;
  ctx.beginPath(); ctx.moveTo(o.ax, o.ay); ctx.lineTo(o.bx + 0.01, o.by); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = Math.max(2, o.r * 0.5);
  ctx.beginPath(); ctx.moveTo(o.ax, o.ay - o.r * 0.45); ctx.lineTo(o.bx + 0.01, o.by - o.r * 0.45); ctx.stroke();
  ctx.lineCap = 'butt';
}
