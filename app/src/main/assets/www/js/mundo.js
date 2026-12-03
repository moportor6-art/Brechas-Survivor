'use strict';
// ─── Mundos generados con WorldGen (js/worldgen.js, copia de dist/worldgen.js del repo worldgen) ───
// Cada partida genera una Pradera nueva (isla grande con árboles, rocas, ruinas y casas) y cada brecha su propia arena.
// Todo se valida con checkReachable: el 97% del suelo tiene que poder recorrerse (si no, prueba con otra semilla).
// Los obstáculos son cápsulas (segmento + radio): chocan el jugador y los enemigos; los disparos los atraviesan.
const WG = window.WorldGen;
const G = WG.core.geom;
// Arte: entornos de PokéBonk (Charcher, con permiso del autor), en assets/mundo/<mundo> (tools/recursos_pokebonk.py).
// arbol / roca: obstáculos (chocan); deco: objetos chicos sin choque. caminos: senderos con la textura de camino.
const BIOMAS_BR = {
  pradera: { rx: 1500, ry: 1100, rugosidad: 0.38, detalle: 1.6, separacion: 115, fuera: '#1d3b4a', caminos: 4, deco: 62,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 6, r: [12, 16] }, { tipo: 'roca', cat: 'big', peso: 2, r: [14, 20] }] },
  volcan: { rx: 400, ry: 300, rugosidad: 0.45, detalle: 2, separacion: 82, fuera: '#2a0c06', plaza: 95, deco: 58,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 2, r: [12, 15] }, { tipo: 'roca', cat: 'big', peso: 3, r: [14, 20] }] },
  pantano: { rx: 420, ry: 310, rugosidad: 0.55, detalle: 2.3, separacion: 80, fuera: '#0e1a10', plaza: 95, deco: 50,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 4, r: [12, 15] }, { tipo: 'roca', cat: 'big', peso: 2, r: [12, 17] }] },
  cripta: { rx: 380, ry: 290, rugosidad: 0.2, detalle: 1.2, separacion: 75, fuera: '#07080f', plaza: 90, deco: 52,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 2, r: [12, 15] }, { tipo: 'roca', cat: 'big', peso: 4, r: [12, 16] }] },
  glaciar: { rx: 410, ry: 300, rugosidad: 0.4, detalle: 1.8, separacion: 80, fuera: '#0e2a3a', plaza: 95, deco: 52,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 4, r: [12, 15] }, { tipo: 'roca', cat: 'big', peso: 2, r: [12, 16] }] },
  cueva: { rx: 400, ry: 300, rugosidad: 0.5, detalle: 2.2, separacion: 78, fuera: '#05040c', plaza: 90, deco: 48,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 4, r: [12, 15] }, { tipo: 'roca', cat: 'big', peso: 1, r: [10, 12] }] },
  santuario: { rx: 430, ry: 310, rugosidad: 0.35, detalle: 1.6, separacion: 85, fuera: '#10241a', plaza: 100, deco: 50,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 5, r: [13, 17] }, { tipo: 'roca', cat: 'big', peso: 2, r: [12, 16] }] },
  camposanto: { rx: 1450, ry: 1080, rugosidad: 0.3, detalle: 1.4, separacion: 100, fuera: '#05060a', caminos: 5, deco: 80,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 3, r: [12, 16] }, { tipo: 'roca', cat: 'big', peso: 5, r: [12, 18] }] },
  torre: { rx: 1400, ry: 1050, rugosidad: 0.28, detalle: 1.3, separacion: 96, fuera: '#06040a', caminos: 5, deco: 76,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 3, r: [12, 16] }, { tipo: 'roca', cat: 'big', peso: 5, r: [12, 18] }] },
  campanario: { rx: 420, ry: 300, rugosidad: 0.3, detalle: 1.4, separacion: 86, fuera: '#08060e', plaza: 100, deco: 56,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 3, r: [12, 16] }, { tipo: 'roca', cat: 'big', peso: 3, r: [12, 18] }] },
  abismo: { rx: 420, ry: 300, rugosidad: 0.45, detalle: 1.8, separacion: 86, fuera: '#0a0302', plaza: 100, deco: 56,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 3, r: [12, 16] }, { tipo: 'roca', cat: 'big', peso: 4, r: [12, 18] }] },
  ruinas: { rx: 420, ry: 300, rugosidad: 0.3, detalle: 1.4, separacion: 88, fuera: '#120a06', plaza: 100, deco: 60,
    obstaculos: [{ tipo: 'arbol', cat: 'tree', peso: 3, r: [12, 16] }, { tipo: 'roca', cat: 'big', peso: 3, r: [14, 20] }] },
};
const OBJ_CAT = {};   // mundo → categoría → nombres de objetos de su hoja
for (const [m, d] of Object.entries(window.MUNDO_IDX || {})) {
  if (m[0] === '_') continue;
  OBJ_CAT[m] = { tree: [], big: [], small: [] };
  for (const [n, v] of Object.entries(d.objetos)) OBJ_CAT[m][v[4]].push(n);
}
// distancia de un punto a una polilínea
function distCamino(x, y, c) {
  let d = Infinity;
  for (let i = 0; i + 1 < c.length; i++) {
    const [ax, ay] = c[i], [bx, by] = c[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return d;
}

// Genera el mapa de un mundo. libres: puntos que deben quedar despejados (aparición del jugador y del jefe)
function generarMapa(semilla, id) {
  const B = BIOMAS_BR[id], arena = !(id in MAPAS);   // los mapas principales son grandes; las brechas, arenas
  const libres = arena ? [[0, B.ry * 0.45], [0, -B.ry * 0.3]] : [[0, 0]];
  const res = WG.core.validate.firstValid(semilla, s => {
    const rng = WG.core.createRng(s);
    const walk = G.roundPoly(WG.core.shapes.island(s + '|isla', { rx: B.rx, ry: B.ry, rugosidad: B.rugosidad, detalle: B.detalle, puntos: 96, suavizado: 3 }));
    const b = G.polyBounds(walk);
    // shortcut: rejilla de 16 px con la distancia a la orilla (negativa fuera): las pruebas de los cientos de miles de
    // candidatos de poissonDisk miran la celda en vez de recorrer el polígono (error < 23 px, de sobra para adornos)
    const MC = 32, mw = Math.ceil((b.x1 - b.x0) / MC) + 1, mh = Math.ceil((b.y1 - b.y0) / MC) + 1, mascara = new Float32Array(mw * mh);
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) mascara[j * mw + i] = G.pointInPoly(b.x0 + i * MC, b.y0 + j * MC, walk) ? 999 : -1;
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {   // distancia exacta solo cerca de la orilla
      if (mascara[j * mw + i] < 0) continue;
      let borde = false;
      for (let dj = -3; dj <= 3 && !borde; dj++) for (let di = -3; di <= 3; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= mw || jj >= mh || mascara[jj * mw + ii] < 0) { borde = true; break; } }
      if (borde) mascara[j * mw + i] = G.distToPolyEdge(b.x0 + i * MC, b.y0 + j * MC, walk);
    }
    const dentro = (x, y, m) => { const i = Math.round((x - b.x0) / MC), j = Math.round((y - b.y0) / MC); return i >= 0 && j >= 0 && i < mw && j < mh && mascara[j * mw + i] > m; };
    const libre = (x, y, m) => libres.every(([lx, ly]) => Math.hypot(x - lx, y - ly) > m);
    // senderos: salen del centro y serpentean hasta la orilla
    const rC = rng.fork('caminos'), caminos = [];
    for (let i = 0; i < (B.caminos || 0); i++) {
      let a = i / B.caminos * 6.28 + rC.range(-0.4, 0.4), x = 0, y = 0;
      const c = [[0, 0]];
      for (let k = 0; k < 80 && G.pointInPoly(x, y, walk); k++) { a += rC.range(-0.35, 0.35); x += Math.cos(a) * 60; y += Math.sin(a) * 60; c.push([Math.round(x), Math.round(y)]); }
      caminos.push(c);
    }
    // shortcut: celdas de 32 px a menos de 40 px de un sendero (exacto de sobra para no plantar árboles encima)
    const celdas = new Set();
    for (const c of caminos) for (let i = 0; i + 1 < c.length; i++)
      for (let t = 0; t <= 1; t += 0.25) { const x = c[i][0] + (c[i + 1][0] - c[i][0]) * t, y = c[i][1] + (c[i + 1][1] - c[i][1]) * t;
        for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) celdas.add((Math.floor(x / 32) + dx) + ',' + (Math.floor(y / 32) + dy)); }
    const enCamino = (x, y, m) => (celdas.has(Math.floor(x / 32) + ',' + Math.floor(y / 32)) && caminos.some(c => distCamino(x, y, c) < m)) || (B.plaza && Math.hypot(x, y) < B.plaza + m * 0.5);
    const objs = OBJ_CAT[id] || { tree: [], big: [], small: [] };
    const rO = rng.fork('obstaculos'), obst = [];
    for (const [x, y] of WG.core.poissonDisk(rO, b, B.separacion, (x, y) => dentro(x, y, 40) && libre(x, y, 110) && !enCamino(x, y, 34))) {
      const t = rO.weighted(B.obstaculos), r = Math.round(rO.range(t.r[0], t.r[1])), lista = objs[t.cat];
      if (!lista.length) continue;
      obst.push({ ax: x, ay: y, bx: x, by: y, r, tipo: t.tipo, spr: lista[Math.floor(rO.next() * lista.length)] });
    }
    const rejO = new Map();   // obstáculos por celda de 64 px: la decoración solo mira los de su celda y las vecinas
    for (const o of obst) { const k = Math.floor(o.ax / 64) + ',' + Math.floor(o.ay / 64); if (!rejO.has(k)) rejO.set(k, []); rejO.get(k).push(o); }
    const cercaObst = (x, y, r = 10) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of rejO.get((Math.floor(x / 64) + i) + ',' + (Math.floor(y / 64) + j)) || []) if (G.capsuleHit(o, x, y, r)) return true; return false; };
    const rD = rng.fork('decoracion'), deco = [];
    for (const [x, y] of WG.core.poissonDisk(rD, b, B.deco, (x, y) => dentro(x, y, 16) && !cercaObst(x, y) && !enCamino(x, y, 22)))
      if (objs.small.length) deco.push({ x: Math.round(x), y: Math.round(y), spr: objs.small[Math.floor(rD.next() * objs.small.length)] });
    const check = WG.core.validate.checkReachable({ bounds: b, celda: arena ? 16 : 24, spawn: libres[0], minRatio: 0.97, minArea: G.polyArea(walk) * 0.5,
      walkable: (x, y) => dentro(x, y, 0) && !cercaObst(x, y, 14) });
    return { mapa: { id, walk, obst, deco, caminos, bounds: b, B, inicio: libres[0], jefe: libres[1] || null }, check };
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
function enSuelo(o, radio = 10, m = J.mapa) {   // m: otro mapa (el fondo del menú)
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
function libreEn(x, y, radio = 14, m = J.mapa) {
  return G.pointInPoly(x, y, m.walk) && G.distToPolyEdge(x, y, m.walk) > radio && !(m.rej.get(Math.floor(x / 128) + ',' + Math.floor(y / 128)) || []).some(o => G.capsuleHit(o, x, y, radio));
}
// Un punto libre a cierta distancia de (x, y); si no hay, el más cercano posible
function puntoLibre(x, y, rMin, rMax, intentos = 14, m = J.mapa) {
  for (let i = 0; i < intentos; i++) {
    const a = Math.random() * 6.28, r = azar(rMin, rMax), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (libreEn(px, py, 14, m)) return [px, py];
  }
  const o = { x: x + azar(-rMax, rMax), y: y + azar(-rMax, rMax) };
  enSuelo(o, 14, m);
  return [o.x, o.y];
}

// ── Dibujo del mapa ──
const MIMG = {};
const mimg = n => MIMG[n] || (MIMG[n] = Object.assign(new Image(), { src: 'assets/mundo/' + n + '.png' }));
const PATRONES = {};
function patron(n) {
  if (PATRONES[n]) return PATRONES[n];
  const im = mimg(n);
  return im.complete && im.naturalWidth ? (PATRONES[n] = ctx.createPattern(im, 'repeat')) : null;
}
for (const m of Object.keys(window.MUNDO_IDX || {}).filter(k => k[0] !== '_')) ['objetos', 'ground', 'path', 'cliff'].concat(MUNDO_IDX[m].fuera ? ['fuera'] : []).forEach(t => mimg(m + '/' + t));
function objeto(m, spr, x, y, g = ctx) {
  const v = MUNDO_IDX[m] && MUNDO_IDX[m].objetos[spr], im = mimg(m + '/objetos');
  if (!v || !im.complete || !im.naturalWidth) return;
  g.drawImage(im, v[0], v[1], v[2], v[3], Math.round(x - v[2] / 2), Math.round(y - v[3]), v[2], v[3]);
}
// Partes dibujables de un obstáculo (se ordenan por y con los personajes: puedes pasar detrás de un árbol)
function piezas(o) {
  return o.piezas || (o.piezas = [{ obst: o, spr: o.spr, x: o.ax, y: o.ay + o.r * 0.4 }]);
}
function dibujarPieza(pz, m = J.mapa) {   // la sombra ya está pintada en el trozo del suelo
  const o = pz.obst, sx = o && o.temblor > 0 ? Math.sin(o.temblor * 70) * 2.5 : 0;   // golpeado: se sacude (entorno.js)
  objeto(m.id, pz.spr, pz.x + sx, pz.y);
  if (o && o.arde > 0) { ctx.globalAlpha = 0.25 + 0.1 * Math.sin(o.arde * 20); ctx.drawImage(brillo('#ff7a2a'), pz.x - 26, pz.y - 70, 52, 70); ctx.globalAlpha = 1; }
}
// ── Suelo por trozos ──
// Todo lo que no se mueve (agua de fuera, acantilado, suelo, caminos, decoración y sombras de los obstáculos) se
// pinta una sola vez en trozos de 512 px del mundo y después cada cuadro solo copia los 4-6 trozos que se ven.
// Antes se volvían a trazar el polígono de la isla, los caminos y ~500 adornos en cada cuadro (lo más caro del juego).
const TROZO = 512, MAX_TROZOS = 40;
function imgsListas(id) { return ['ground', 'path', 'cliff', 'objetos'].concat(MUNDO_IDX[id] && MUNDO_IDX[id].fuera ? ['fuera'] : []).every(t => { const im = mimg(id + '/' + t); return im.complete && im.naturalWidth; }); }
function pintarSuelo(g, m, x0, y0, w, h) {
  const B = m.B, id = m.id, pat = t => { const im = mimg(id + '/' + t); return im.complete && im.naturalWidth ? g.createPattern(im, 'repeat') : null; };
  const pS = pat('ground'), pC = pat('path'), pA = pat('cliff'), pF = MUNDO_IDX[id] && MUNDO_IDX[id].fuera ? pat('fuera') : null;
  g.fillStyle = pF || B.fuera; g.fillRect(x0, y0, w, h);
  if (pF) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0, y0, w, h); }
  g.beginPath();
  m.walk.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  // acantilado: la mitad de fuera de una banda gruesa con la textura de roca
  g.save(); g.translate(0, 14); g.strokeStyle = pA || '#555'; g.lineWidth = id in MAPAS ? 56 : 40; g.lineJoin = 'round'; g.stroke(); g.restore();
  g.fillStyle = pS || '#3d5a32'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.stroke();
  if (pC) {
    g.save(); g.beginPath(); m.walk.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip();
    g.strokeStyle = pC; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 44;
    for (const c of m.caminos) { g.beginPath(); c.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    if (B.plaza) { g.fillStyle = pC; g.beginPath(); g.ellipse(0, 0, B.plaza, B.plaza * 0.8, 0, 0, 6.28); g.fill(); }
    g.restore();
  }
  const dentro = (x, y, mx, my) => x > x0 - mx && x < x0 + w + mx && y > y0 - my && y < y0 + h + my;
  for (const d of m.deco) if (dentro(d.x, d.y, 80, 160)) objeto(id, d.spr, d.x, d.y, g);
  for (const o of m.obst) {   // sombras de árboles y rocas (el árbol en sí se dibuja ordenado con los personajes)
    const v = MUNDO_IDX[id] && MUNDO_IDX[id].objetos[o.spr], pz = piezas(o)[0];
    if (v && dentro(pz.x, pz.y, 40, 10)) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(pz.x, pz.y - 3, Math.min(v[2] * 0.36, 34), 6, 0, 0, 6.28); g.fill(); }
  }
}
function trozo(m, i, j) {
  const k = i + ',' + j;
  if (!m.trozos) m.trozos = new Map();
  let c = m.trozos.get(k);
  if (c) { m.trozos.delete(k); m.trozos.set(k, c); return c; }   // el más usado queda al final (LRU)
  if (!imgsListas(m.id)) return null;
  c = document.createElement('canvas'); c.width = c.height = TROZO + 2;   // 1 px de más por lado: sin costuras entre trozos
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(1 - i * TROZO, 1 - j * TROZO);
  pintarSuelo(g, m, i * TROZO - 1, j * TROZO - 1, TROZO + 2, TROZO + 2);
  m.trozos.set(k, c);
  if (typeof J !== 'undefined' && J && m === J.mapa && J.marcasSuelo) estamparEnTrozo(c, i, j);   // quemaduras, grietas… (entorno.js)
  if (m.trozos.size > MAX_TROZOS) m.trozos.delete(m.trozos.keys().next().value);
  return c;
}
function dibujarMapa(m = J.mapa) {
  const x0 = cam.x - VW / 2 - 8, y0 = cam.y - VH / 2 - 8, x1 = x0 + VW + 16, y1 = y0 + VH + 16;
  let falta = false;
  for (let j = Math.floor(y0 / TROZO); j <= Math.floor(y1 / TROZO); j++) for (let i = Math.floor(x0 / TROZO); i <= Math.floor(x1 / TROZO); i++) {
    const c = trozo(m, i, j);
    if (c) ctx.drawImage(c, i * TROZO - 1, j * TROZO - 1); else falta = true;
  }
  if (falta) pintarSuelo(ctx, m, x0, y0, x1 - x0, y1 - y0);   // las imágenes aún cargan: como antes, directo
}
