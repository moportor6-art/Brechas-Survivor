'use strict';
// ─── Cooperativo local: dos jugadores en la misma pantalla ───
// Jugador 1: WASD, táctil (mitad izquierda) o mando 1. Jugador 2: flechas, táctil (mitad derecha) o mando 2 (con un
// solo mando, es del jugador 2). Comparten experiencia, nivel, objetos, reliquias y oro; las cartas las elige el
// jugador 1 y la habilidad propia del jugador 2 sube sola con el nivel. Cada uno tiene su vida y su definitiva.
// Si el jugador 2 cae, revive a los 15 s; si cae el jugador 1, se acaba la partida.
// Truco: para que el jugador 2 ataque se reutiliza usarHabilidades() cambiando J.p/J.hab/J.pj por los suyos un momento.
function iniciarCoop(pj2) {
  const P = PERSONAJES[pj2], h = P.habilidad;
  J.coop = true;
  J.p2 = { pj: pj2, hoja: trajeDe(pj2), x: J.p.x + 30, y: J.p.y, vida: P.vida + 10 * (perfil.mejoras.vigor || 0), vidaMax: P.vida + 10 * (perfil.mejoras.vigor || 0), vel: 92 * (1 + (P.bon.vel || 0)),
    dir: 'abajo', paso: 0, inv: 1, fx: 0, fy: 1, revivir: false, hab: { [h]: { nivel: 1, t: 0.6, evo: false } }, caido: false, reviveT: 0, ult: 0, bloqueo: 0 };
  perfil.comp.hab[h] = 1;
  aviso('Cooperativo: ' + PERSONAJES[J.pj].nombre + ' y ' + P.nombre);
}
const vivoP2 = () => J.coop && J.p2 && !J.p2.caido;
// a quién persigue cada enemigo: al jugador vivo más cercano
function objetivoDe(e) {
  if (!vivoP2()) return J.p;
  return Math.hypot(J.p2.x - e.x, J.p2.y - e.y) < Math.hypot(J.p.x - e.x, J.p.y - e.y) ? J.p2 : J.p;
}
function tocarP2(e) {
  const q = J.p2;
  if (q.inv > 0 || q.caido) return;
  if (q.bloqueo > 0) { q.bloqueo--; q.inv = 0.4; vfx('light_impact_01', 0, 0, 0.7, { sigue: q, dy: -20 }); sonar('break', { vol: 0.6 }); return; }
  const d = Math.max(1, e.dano - nObj('armadura') * OBJETOS.armadura.val - (PERSONAJES[q.pj].armadura || 0));
  q.vida -= d; q.inv = 0.5; sonar('hurt', { vol: 0.5, tono: 1.15 }); texto(q.x, q.y - 44, '-' + Math.round(d), '#ff9f5a');
  if (q.vida <= 0) { q.caido = true; q.vida = 0; q.reviveT = 15; aviso(PERSONAJES[q.pj].nombre + ' cayó: revive en 15 s'); sonar('break', { tono: 0.6 }); }
}
// el jugador 2 usa su habilidad, su definitiva y recoge cristales con su propia posición
function comoP2(fn) {
  const g = [J.p, J.hab, J.sin, J.pj, J.ult];
  J.p = J.p2; J.hab = J.p2.hab; J.sin = []; J.pj = J.p2.pj; J.ult = J.p2.ult;
  try { fn(); } finally { J.p2.ult = J.ult; [J.p, J.hab, J.sin, J.pj, J.ult] = g; }
}
function definitivaP2() { if (vivoP2() && J.p2.ult >= 1) comoP2(definitiva); }
function coopPaso(dt) {
  const q = J.p2;
  if (q.caido) {
    if ((q.reviveT -= dt) <= 0) { q.caido = false; q.vida = q.vidaMax / 2; q.inv = 2; q.x = J.p.x + 24; q.y = J.p.y; vfx('light_column_01', 0, 0, 0.8, { sigue: q, dy: 6 }); sonar('op_revive'); }
    return;
  }
  const [dx, dy] = direccion2(), v = q.vel * (1 + nObj('botas') * OBJETOS.botas.val) * (J.furia > 0 ? 1.3 : 1);
  if (dx || dy) { q.x += dx * v * dt; q.y += dy * v * dt; q.paso += v * dt / 9; q.dir = dirDe(dx, dy); q.fx = dx; q.fy = dy; }
  // que no se separen más que la pantalla (la cámara va entre los dos)
  const mx = VW * 0.42, my = VH * 0.4;
  q.x = Math.max(J.p.x - mx * 2, Math.min(J.p.x + mx * 2, q.x)); q.y = Math.max(J.p.y - my * 2, Math.min(J.p.y + my * 2, q.y));
  enSuelo(q, 10);
  if (q.inv > 0) q.inv -= dt;
  const reg = nObj('corazon') * OBJETOS.corazon.val / 40 + ((PERSONAJES[q.pj] || {}).regen || 0);
  if (reg) q.vida = Math.min(q.vidaMax, q.vida + reg * dt);
  // su habilidad sube con el nivel compartido (nivel 5 al 17; evoluciona al 25)
  const h = PERSONAJES[q.pj].habilidad, H = q.hab[h];
  H.nivel = Math.min(MAX_NIVEL, 1 + Math.floor((J.nivel - 1) / 4)); if (J.nivel >= 25 && !H.evo) { H.evo = true; texto(q.x, q.y - 60, EVOLUCIONES[h].nombre + '!', '#ffd84a', true); }
  comoP2(() => { usarHabilidades(dt); recoger(dt); });
  if (q.ult < 1 && (q.ult = Math.min(1, q.ult + dt / 90)) >= 1) texto(q.x, q.y - 64, '★ J2 lista', '#7fd8ff', true);
  // jefes y balas también lo lastiman
  for (const e of J.enem) if (e.jefe && !e.muerto && Math.hypot(e.x - q.x, e.y - q.y) < e.radio + 12) tocarP2(e);
  for (const b of J.balas) if (b.v > 0 && Math.hypot(b.x - q.x, b.y - (q.y - 18)) < 12) { b.v = 0; tocarP2({ dano: b.dano }); }
}
// la cámara mira al punto medio entre los dos
const objetivoCamara = () => (vivoP2() ? [(J.p.x + J.p2.x) / 2, (J.p.y + J.p2.y) / 2] : [J.p.x, J.p.y]);
function llevarP2() { if (J.coop && J.p2) { J.p2.x = J.p.x + 26; J.p2.y = J.p.y; } }
function dibujarP2(q) {
  if (q.caido) { ctx.globalAlpha = 0.35; dibujarPJ(q.hoja, q.x, q.y, 'abajo', 0); ctx.globalAlpha = 1; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#7fd8ff'; ctx.fillText(Math.ceil(q.reviveT) + ' s', q.x, q.y - 52); return; }
  if (q.inv > 0 && Math.floor(J.tb * 20) % 2) return;
  const [dx, dy] = direccion2();
  dibujarPJ(q.hoja, q.x, q.y, q.dir, dx || dy ? 1 + Math.floor(q.paso) % 8 : 0);
  ctx.fillStyle = '#000a'; ctx.fillRect(q.x - 15, q.y - 54, 30, 5); ctx.fillStyle = '#7fd8ff'; ctx.fillRect(q.x - 14, q.y - 53, 28 * Math.max(0, q.vida / q.vidaMax), 3);
  ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#7fd8ff'; ctx.fillText('J2' + (q.ult >= 1 ? ' ★' : ''), q.x, q.y - 57);
}
addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === '0') && J && J.coop && J.modo === 'juego') definitivaP2(); });
// botón ★ del jugador 2 (abajo a la izquierda); se llena con su carga
let ult2Visto = -1;
setInterval(() => {
  const b = document.getElementById('btn-ult2'), on = !!(J && J.coop && J.p2 && J.modo === 'juego');
  b.style.display = on ? 'block' : 'none'; if (!on) return;
  const c = Math.floor(J.p2.ult * 100); if (c !== ult2Visto) { ult2Visto = c; b.style.setProperty('--c', c); b.classList.toggle('lista', c >= 100); }
}, 100);
