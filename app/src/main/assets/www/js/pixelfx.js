'use strict';
// ─── Efectos de pixelfx (v0.37) ───
// pixelfx (github.com/patch-gg/pixelfx, MIT, Patch y Hugo Duprez): efectos de pixel art hechos con código. Se exportan a
// hojas con tools/pixelfx_exportar.py (assets/pfx + js/pfx-datos.js) y aquí se reproducen:
//  · pfx(clave, x, y, opc): efecto de una vez (golpes, impactos, invocaciones)
//  · pfxBucle(clave, x, y, ...): cuadro de un efecto en bucle para dibujar un proyectil (calavera, murciélago, halcón, bola de fuego)
const IMG_PFX = {};
function imgPfx(k) { return IMG_PFX[k] || (IMG_PFX[k] = Object.assign(new Image(), { src: 'assets/pfx/' + k + '.png' })); }
function cuadroPfx(k, i, x, y, s, rot, voltear) {
  const D = PFX_DATOS[k], im = imgPfx(k); if (!D || !im.complete || !im.naturalWidth) return false;
  const c = Math.max(0, Math.min(D.n - 1, i)), sx = (c % D.col) * D.w, sy = Math.floor(c / D.col) * D.h, e = D.esc * s;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (voltear) ctx.scale(-1, 1);
  ctx.drawImage(im, sx, sy, D.w, D.h, -D.px * e, -D.py * e, D.w * e, D.h * e); ctx.restore(); return true;
}
const PFX_ULT = {};
function pfx(k, x, y, o = {}) {
  if (!PFX_DATOS[k]) return;
  const L = J.pfx || (J.pfx = []);
  if (!o.siempre && (J.tb - (PFX_ULT[k] || -9) < 0.1 || L.length > 36)) return;   // sin amontonar
  PFX_ULT[k] = J.tb; imgPfx(k);
  L.push({ k, x, y, t0: J.tb, s: o.s || 1, rot: o.rot || 0, voltear: !!o.voltear, sigue: o.sigue || null });
}
function pfxBucle(k, x, y, rot = 0, fase = 0, s = 1, voltear = false) {
  const D = PFX_DATOS[k]; if (!D) return false;
  return cuadroPfx(k, Math.floor(((J.tb + fase) / D.dur % 1) * D.n), x, y, s, rot, voltear);
}
function dibujarPfx() {
  const L = J.pfx; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i], D = PFX_DATOS[f.k], t = (J.tb - f.t0) / D.dur;
    if (t >= 1 || t < 0) { L.splice(i, 1); continue; }
    const x = f.sigue ? f.sigue.x : f.x, y = f.sigue ? f.sigue.y : f.y;
    cuadroPfx(f.k, Math.floor(t * D.n), x, y, f.s, f.rot, f.voltear);
  }
}
// al lanzar: los golpes cuerpo a cuerpo y los conjuros salen del personaje, mirando al enemigo más cercano
const PFX_LANZAR = { tajo: 'tajo', estocada: 'tajo', filo_cruzado: 'doble', torbellino: 'giro', dagas: 'dagas', latigo: 'latigo', nova_helada: 'nova',
  bendicion: 'cura', balada: 'cura', bomba_humo: 'humo', esqueletos: 'invocar', golpe_sismico: 'martillo' };
function pfxLanzar(id) {
  const k = PFX_LANZAR[id]; if (!k) return;
  const p = J.p, e = enemigoCercano(p.x, p.y, 340), izq = e ? e.x < p.x : p.fx < 0;
  pfx(k, p.x, p.y, { voltear: izq, sigue: ['cura', 'giro', 'nova', 'humo'].includes(k) ? p : null });
}
// al golpear: el impacto propio del arma sobre el enemigo
const PFX_GOLPE = { relampago: 'rayo', martillo_sagrado: 'smite', golpe_sismico: 'espiga', bola_fuego: 'explosion', granada: 'explosion', flecha_explosiva: 'explosion', meteoro: 'explosion',
  calavera_aullante: 'oscura', espinas: 'espinas', agua_bendita: 'agua', ola: 'agua', cuchillas: 'chispa', flecha: 'chispa', disparo_perforante: 'chispa', ballesta: 'chispa', cadena: 'chispa' };
function pfxGolpe(e, id) { const k = PFX_GOLPE[id]; if (k) pfx(k, e.x, e.y, { s: k === 'chispa' ? 0.8 : 1, voltear: e.x < J.p.x }); }
