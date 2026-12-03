'use strict';
// ─── Efectos KanaWorks (VFX: KanaWorks_AI @KanaWorks_AI, con permiso del autor) ───
// Hojas en assets/vfx/ (tools/vfx_kana.py): 8 columnas, 15 fps. Se usan para proyectiles, golpes, habilidades,
// sinergias, jefes, portal y subir de nivel. vfx(): efecto suelto; spriteVfx(): un cuadro (proyectiles, cuchillas).
const VIDX = window.VFX_IDX || {};
const VIMG = {};
const vimg = id => VIMG[id] || (VIMG[id] = Object.assign(new Image(), { src: 'assets/vfx/' + id + '.png' }));
const E2K = { fuego: 'fire', hielo: 'ice', rayo: 'thunder', veneno: 'poison', sombra: 'dark', luz: 'light', roca: 'rock', viento: 'wind', agua: 'water' };
const PROY_VFX = { fuego: 'fire_projectile_01', hielo: 'ice_projectile_01', sombra: 'dark_projectile_01', veneno: 'poison_projectile_01' };
const MAX_VFX = 90;
let ultGolpe = {};

// opt: { rot, pasadas, sigue (objeto con x/y), dy, abajo (debajo de los personajes), alfa }
function vfx(id, x, y, s, opt = {}) {
  if (!J || !VIDX[id] || J.vfx.length >= { alta: MAX_VFX, media: 45, baja: 20 }[calidad()]) return;
  J.vfx.push({ id, x, y, s, t0: J.tb, rot: opt.rot || 0, pasadas: opt.pasadas || 1, sigue: opt.sigue || null, dy: opt.dy || 0, abajo: !!opt.abajo, alfa: opt.alfa || 1 });
}
// destello de golpe del elemento (como mucho uno cada 50 ms por elemento: con cientos de golpes no tapa la pantalla)
function vfxGolpe(elem, x, y, s = 0.42) {
  const c = calidad();
  if (c === 'baja' || J.tb - (ultGolpe[elem] || 0) < (c === 'media' ? 0.12 : 0.05)) return;   // destellos: menos con calidad media, nada en baja
  ultGolpe[elem] = J.tb;
  vfx(E2K[elem] + '_impact_01', x + azar(-4, 4), y + azar(-4, 4), s);
}
function spriteVfx(id, k, x, y, s, rot = 0, alfa = 1) {
  const m = VIDX[id], im = vimg(id);
  if (!m || !im.complete || !im.naturalWidth) return false;
  k = ((k % m.n) + m.n) % m.n;
  const w = m.w * s, h = m.h * s;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (alfa < 1) ctx.globalAlpha = alfa;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, (k % 8) * m.w, Math.floor(k / 8) * m.h, m.w, m.h, -m.px * w, -m.py * h, w, h);
  ctx.restore();
  return true;
}
const cuadroVfx = (id, t) => Math.floor(t * (VIDX[id] ? VIDX[id].fps : 15));
function dibujarVfx(abajo) {
  for (const f of J.vfx) {
    if (f.abajo !== abajo) continue;
    const m = VIDX[f.id], k = cuadroVfx(f.id, J.tb - f.t0);
    if (k >= m.n * f.pasadas) { f.fin = true; continue; }
    const x = f.sigue ? f.sigue.x : f.x, y = (f.sigue ? f.sigue.y : f.y) + f.dy;
    if (enPantalla(x, y, 140 * f.s)) spriteVfx(f.id, k, x, y, f.s, f.rot, f.alfa);
  }
  if (!abajo) J.vfx = J.vfx.filter(f => !f.fin && !(f.sigue && f.sigue.muerto));
}
Object.keys(VIDX).forEach(vimg);   // precarga (9 MB): que el primer efecto no salga tarde
