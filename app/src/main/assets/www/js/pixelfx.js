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
function pfx(k, x, y, o = {}) {
  if (!PFX_DATOS[k]) return;
  const L = J.pfx || (J.pfx = []);
  const U = J.pfxUlt || (J.pfxUlt = {});   // por partida (el reloj J.tb vuelve a 0 en cada una)
  if (!o.siempre && (J.tb - (U[k] ?? -9) < 0.1 || L.length > 36)) return;   // sin amontonar
  U[k] = J.tb; imgPfx(k);
  L.push({ k, x, y, t0: J.tb, s: o.s || 1, rot: o.rot || 0, voltear: !!o.voltear, sigue: o.sigue || null });
}
function pfxBucle(k, x, y, rot = 0, fase = 0, s = 1, voltear = false) {
  const D = PFX_DATOS[k]; if (!D) return false;
  return cuadroPfx(k, Math.floor(((J.tb + fase) / D.dur % 1) * D.n), x, y, s, rot, voltear);
}
// precarga solo lo de las armas que llevas (todo junto ocuparía ~110 MB de memoria en el móvil)
const PFX_BUCLES = { agua_bendita: ['frasco_santo', 'agua_santa', 'charco_santo', 'fuente'], calavera_aullante: ['calavera'], murcielagos: ['murcielago'], halcon: ['halcon'], bola_fuego: ['bola_fuego'], esquirla: ['esquirla'], nube: ['nube'],
  aura_sagrada: ['escudo_divino'], grimorio: ['orbe'], haz: ['haz_lunar'], lanza: ['haz_oro'], disparo_perforante: ['haz_oro'], pilar: ['espiga'], enredadera: ['liana'] };
function precargarPfx() {
  imgPfx('cofre'); imgPfx('botin');   // cofres (v0.40)
  for (const id in J.hab) { if (PFX_LANZAR[id]) imgPfx(PFX_LANZAR[id]); if (PFX_GOLPE[id]) imgPfx(PFX_GOLPE[id]); for (const k of PFX_BUCLES[id] || []) imgPfx(k); }
}
// cofre de pixelfx: cerrado (primer cuadro), con haz dorado encima para verlo de lejos
function cofrePfx(x, y, s = 1) {
  if (!pfxListo('cofre')) return false;
  if (pfxListo('botin')) { ctx.globalAlpha = 0.75; pfxBucle('botin', x, y + 2, 0, x * 0.01, s); ctx.globalAlpha = 1; }
  return cuadroPfx('cofre', 0, x, y + 4 + Math.sin(J.tb * 3) * 0.8, s);
}
function dibujarPfx() {
  precargarPfx();
  const L = J.pfx; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i], D = PFX_DATOS[f.k], t = (J.tb - f.t0) / (f.rayo ? f.rayo.dur : f.vuelo ? f.vuelo.dur : D.dur);
    if (t >= 1 || t < 0) { L.splice(i, 1); continue; }
    if (f.vuelo) { const v = f.vuelo; cuadroPfx(f.k, Math.floor((J.tb * 12) % D.n), v.x0 + (v.x1 - v.x0) * t, v.y0 + (v.y1 - v.y0) * t - Math.sin(t * Math.PI) * 50 + 40, 0.6); continue; }
    if (f.rayo) { pfxRayo(f.k, f.x, f.y, f.rayo.a, f.rayo.largo, f.rayo.grosor, J.tb - f.t0, Math.min(1, (1 - t) * 4)); continue; }
    const x = f.sigue ? f.sigue.x : f.x, y = f.sigue ? f.sigue.y : f.y;
    cuadroPfx(f.k, Math.floor(t * D.n), x, y, f.s, f.rot, f.voltear);
  }
}
const pfxListo = k => { const im = PFX_DATOS[k] && imgPfx(k); return !!(im && im.complete && im.naturalWidth); };
// rayo de pixelfx estirado de (x,y) con ángulo a y largo dado (haz lunar, lanza de luz, disparo perforante)
const RAYO_PFX = { ini: 20, fin: 215, fila: 50 };   // dónde está la línea de luz dentro de la hoja (medido)
function pfxRayo(k, x, y, a, largo, grosor = 1, t = J.tb, alfa = 1) {
  const D = PFX_DATOS[k], im = imgPfx(k); if (!D || !im.complete || !im.naturalWidth) return false;
  const c = Math.floor((t / D.dur % 1) * D.n), sx = largo / (RAYO_PFX.fin - RAYO_PFX.ini);
  ctx.save(); ctx.globalAlpha *= alfa; ctx.translate(x, y); ctx.rotate(a); ctx.scale(sx, grosor);
  ctx.drawImage(im, (c % D.col) * D.w, Math.floor(c / D.col) * D.h, D.w, D.h, -RAYO_PFX.ini, -RAYO_PFX.fila, D.w, D.h); ctx.restore(); return true;
}
function pfxVuelo(k, x0, y0, x1, y1, dur) {   // algo que vuela en arco de (x0,y0) a (x1,y1)
  (J.pfx || (J.pfx = [])).push({ k, x: x0, y: y0, t0: J.tb, vuelo: { x0, y0, x1, y1, dur } }); imgPfx(k);
}
function pfxRayoUna(k, x, y, a, largo, grosor, dur) {   // rayo que dura un momento y se apaga
  (J.pfx || (J.pfx = [])).push({ k, x, y, t0: J.tb, rayo: { a, largo, grosor, dur } });
}
// al lanzar: los golpes cuerpo a cuerpo y los conjuros salen del personaje, mirando al enemigo más cercano
const PFX_LANZAR = { estocada: 'estoque', grito_guerra: 'temblor', tambor: 'temblor', acorde: 'trueno', cancion: 'runas', embestida: 'golpe_pesado', drenar: 'drenar', tajo: 'tajo', filo_cruzado: 'doble', torbellino: 'giro', dagas: 'dagas', latigo: 'latigo', nova_helada: 'nova',
  bendicion: 'bendicion', balada: 'cura_area', bomba_humo: 'humo', esqueletos: 'invocar', golpe_sismico: 'martillo' };
function pfxLanzar(id) {
  const k = PFX_LANZAR[id]; if (!k) return;
  const p = J.p, e = enemigoCercano(p.x, p.y, 340), izq = e ? e.x < p.x : p.fx < 0;
  pfx(k, p.x, p.y, { voltear: izq, sigue: ['cura', 'giro', 'nova', 'humo', 'bendicion', 'cura_area', 'runas'].includes(k) ? p : null });
}
// al golpear: el impacto propio del arma sobre el enemigo
const PFX_GOLPE = { esquirla: 'hielo_rompe', frasco_acido: 'acido', enredadera: 'raices', embestida: 'contundente', relampago: 'rayo', martillo_sagrado: 'smite', golpe_sismico: 'espiga', bola_fuego: 'explosion', granada: 'explosion', flecha_explosiva: 'explosion', meteoro: 'explosion',
  calavera_aullante: 'oscura', espinas: 'espinas', ola: 'agua', cuchillas: 'chispa', flecha: 'chispa', disparo_perforante: 'chispa', ballesta: 'chispa', cadena: 'chispa' };
function pfxGolpe(e, id) { const k = PFX_GOLPE[id]; if (k) pfx(k, e.x, e.y, { s: k === 'chispa' ? 0.8 : 1, voltear: e.x < J.p.x }); }
