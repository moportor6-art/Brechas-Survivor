'use strict';
// ─── Efectos KanaWorks (VFX: KanaWorks_AI @KanaWorks_AI, con permiso del autor) ───
// Hojas en assets/vfx/ (tools/vfx_kana.py): 8 columnas, 15 fps. Se usan para proyectiles, golpes, habilidades,
// sinergias, jefes, portal y subir de nivel. vfx(): efecto suelto; spriteVfx(): un cuadro (proyectiles, cuchillas).
const VIDX = window.VFX_IDX || {};
const VIMG = {};
const vimg = id => VIMG[id] || (VIMG[id] = Object.assign(new Image(), { src: 'assets/vfx/' + id + '.png' }));
const E2K = { fuego: 'fire', hielo: 'ice', rayo: 'thunder', veneno: 'poison', sombra: 'dark', luz: 'light', roca: 'rock', viento: 'wind', agua: 'water' };
const PROY_VFX = { fuego: 'fire_projectile_01', hielo: 'ice_projectile_01', sombra: 'dark_projectile_01', veneno: 'poison_projectile_01' };
const MAX_VFX = 70;
let ultGolpe = {};

// opt: { rot, pasadas, sigue (objeto con x/y), dy, abajo (debajo de los personajes), alfa }
// Duración en pantalla de cada tipo (s). Las hojas duran 1.3–2.1 s a 15 fps: un golpe que brilla 2 s se ve pegado y
// antinatural, y con muchos a la vez baja el rendimiento. Se reproducen más rápido y se apagan al final.
const DURACION_VFX = { impact_01: 0.5, impact_03: 0.75, slash_01: 0.42, column_01: 0.7, strike_01: 0.55, strike_02: 0.6, charge_01: 0.8, aura_01: 1.1, shield_01: 0.9, vortex_01: 1.4, projectile_01: 1.3 };
const velVfx = id => { const m = VIDX[id], tipo = id.replace(/^[a-z]+_/, ''); return m ? (m.n / m.fps) / (DURACION_VFX[tipo] || 1) : 1; };
// Mezcla aditiva probada y descartada: sobre el pasto claro quemaba todo a blanco. Las hojas KanaWorks ya traen su
// brillo; con la duración corta y el desvanecido final se ven naturales con mezcla normal.
const ADITIVO = /^$/;
function vfx(id, x, y, s, opt = {}) {
  if (!J || !VIDX[id] || J.vfx.length >= { alta: MAX_VFX, media: 40, baja: 18 }[calidad()]) return;
  J.vfx.push({ id, x, y, s, t0: J.tb, rot: opt.rot || 0, pasadas: opt.pasadas || 1, sigue: opt.sigue || null, dy: opt.dy || 0, abajo: !!opt.abajo, alfa: opt.alfa || 1, vel: opt.lento ? 1 : velVfx(id) });
}
// destello de golpe del elemento (como mucho uno cada 50 ms por elemento: con cientos de golpes no tapa la pantalla)
function vfxGolpe(elem, x, y, s = 0.42) {
  const c = calidad();
  if (c === 'baja' || ajustes.destellos === false || J.tb - (ultGolpe[elem] || 0) < (c === 'media' ? 0.12 : 0.05)) return;   // destellos: menos con calidad media, nada en baja
  ultGolpe[elem] = J.tb;
  vfx(E2K[elem] + '_impact_01', x + azar(-4, 4), y + azar(-4, 4), s);
}
// un cuadro de un efecto. Sin save()/restore() (caros con cientos por segundo): se deshace a mano lo que se cambió.
function spriteVfx(id, k, x, y, s, rot = 0, alfa = 1) {
  const m = VIDX[id], im = vimg(id);
  if (!m || !im.complete || !im.naturalWidth) return false;
  k = ((k % m.n) + m.n) % m.n;
  const w = m.w * s, h = m.h * s, a0 = ctx.globalAlpha, sum = ADITIVO.test(id);
  ctx.translate(x, y); if (rot) ctx.rotate(rot);
  if (alfa < 1) ctx.globalAlpha = a0 * alfa;
  if (sum) ctx.globalCompositeOperation = 'lighter';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, (k % 8) * m.w, Math.floor(k / 8) * m.h, m.w, m.h, -m.px * w, -m.py * h, w, h);
  ctx.imageSmoothingEnabled = false;
  if (sum) ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = a0;
  if (rot) ctx.rotate(-rot); ctx.translate(-x, -y);
  return true;
}
const cuadroVfx = (id, t) => Math.floor(t * (VIDX[id] ? VIDX[id].fps : 15));
function dibujarVfx(abajo) {
  for (const f of J.vfx) {
    if (f.abajo !== abajo) continue;
    const m = VIDX[f.id], k = Math.floor((J.tb - f.t0) * m.fps * f.vel), total = m.n * f.pasadas;
    if (k >= total) { f.fin = true; continue; }
    const x = f.sigue ? f.sigue.x : f.x, y = (f.sigue ? f.sigue.y : f.y) + f.dy;
    const resto = (total - k) / total, apaga = resto < 0.35 ? resto / 0.35 : 1;   // se desvanece en el último tercio
    if (enPantalla(x, y, 140 * f.s)) spriteVfx(f.id, k, x, y, f.s, f.rot, f.alfa * apaga);
  }
  if (!abajo) J.vfx = J.vfx.filter(f => !f.fin && !(f.sigue && f.sigue.muerto));
}
Object.keys(VIDX).forEach(vimg);   // precarga (9 MB): que el primer efecto no salga tarde
