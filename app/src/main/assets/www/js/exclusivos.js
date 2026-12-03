'use strict';
// ─── Pasivos exclusivos (v0.32): uno por personaje, solo le sale a él (datos.js → OBJETOS con «exclusivo») ───
// Los de las clases con habilidad propia además la evolucionan. Aquí está lo que hace cada uno; juego.js llama a
// estos ganchos en los sitios de siempre (daño de las habilidades, golpear, recibir daño, matar y cada cuadro).
const nEx = k => (J && OBJETOS[k] && OBJETOS[k].exclusivo === J.pj ? nObj(k) : 0);

// daño de una habilidad al lanzarse (usarHabilidades)
function multExclusivo(id) {
  let m = 1;
  if (id === 'tajo' && nEx('rosa_vientos')) { m *= 1 + OBJETOS.rosa_vientos.val * nEx('rosa_vientos') * (J.rosa || 0); J.rosa = 0; }   // Rosa de los vientos
  if (id === 'rafaga_punos' && nEx('chi') && (J.chi || 0) >= Math.max(2, 6 - nEx('chi'))) {   // Chi interior: ráfaga doble
    J.chi = 0; m *= 2; texto(J.p.x, J.p.y - 60, 'Chi', '#ffe8c0', true); vfx('wind_impact_03', 0, 0, 1, { sigue: J.p, dy: -14 });
  }
  return m;
}
// tras lanzar una habilidad: el Cristal de maná repite un hechizo de cada pocos
function alLanzar(id, H) {
  const n = nEx('cristal_mana'); if (!n) return;
  J.mana = (J.mana || 0) + 1;
  if (J.mana >= Math.max(2, 6 - n)) { J.mana = 0; H.t = Math.min(H.t, 0.15); particulas(J.p.x, J.p.y - 30, '#9fd8ff', 6, 60); }
}
// al golpear (antes del crítico): devuelve [multiplicador, crítico forzado]
function golpeExclusivo(e) {
  let m = 1, critSeguro = false;
  const p = J.p;
  if (nEx('ojo_halcon') && Math.hypot(e.x - p.x, e.y - p.y) > 150) m *= 1 + OBJETOS.ojo_halcon.val * nEx('ojo_halcon');
  if (e.presaHasta > J.tb) m *= 1.1;
  if (nEx('sello_condena') && e.quema && e.quema.t > 0) m *= 1 + OBJETOS.sello_condena.val * nEx('sello_condena') * (e.jefe ? 2 : 1);
  if (nEx('sombra_furtiva') && J.tb - Math.max(J.ultDano || 0, J.furtivo || 0) > 3.5 - 0.4 * nEx('sombra_furtiva')) { critSeguro = true; J.furtivo = J.tb; }
  return [m, critSeguro];
}
function trasCritico(e) { if (nEx('ojo_halcon')) e.presaHasta = J.tb + 3; }   // presa marcada
// bonos de estadística (st.dano, st.vel, st.cd) mientras se cumplen
const exDano = () => (nEx('juramento') && J.juramento > 0 ? 0.06 * nEx('juramento') : 0) + (nEx('sed_sangre') ? OBJETOS.sed_sangre.val * nEx('sed_sangre') * (1 - J.p.vida / J.p.vidaMax) : 0);
const exVel = () => (nEx('sed_sangre') ? OBJETOS.sed_sangre.val * 0.4 * nEx('sed_sangre') * (1 - J.p.vida / J.p.vidaMax) : 0);
const exCd = () => (nEx('estribillo') && J.estribilloOn > 0 ? 1 - OBJETOS.estribillo.val * nEx('estribillo') : 1);
const exArmadura = () => (nEx('raices') && (J.quieto || 0) > 0.5 ? nEx('raices') : 0);
const exDur = () => (nEx('piedra_filosofal') ? OBJETOS.piedra_filosofal.val * 3 * nEx('piedra_filosofal') : 0);
// eventos
function alBloquear() { const n = nEx('juramento'); if (!n) return; curar(2 * n); J.juramento = 3; texto(J.p.x, J.p.y - 56, 'Juramento', '#ffe27a'); }
function alEsquivar() { if (nEx('chi')) { J.chi = Math.min(9, (J.chi || 0) + 1); particulas(J.p.x, J.p.y - 30, '#ffe8c0', 4, 50); } }
function alRecibirDano() {
  J.ultDano = J.tb;
  const n = nEx('huesos_rotos'); if (!n) return;   // Osario: astillas de hueso en todas direcciones
  const p = J.p, k = 3 + n, dano = 10 * n * st.dano();
  for (let i = 0; i < k; i++) { const a = i / k * 6.28 + Math.random() * 0.4;
    J.proy.push({ id: 'huesos_rotos', x: p.x, y: p.y - 20, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, v: 0.6, dano, elem: 'roca', perfora: 2, tam: 4, tocados: new Set(), hueso: true }); }
}
function alMatar(e) {
  const nl = nEx('pacto_almas');
  if (nl && J.kills % 50 === 0) { J.bon.dano += OBJETOS.pacto_almas.val * nl; texto(J.p.x, J.p.y - 60, 'Pacto de almas', '#b06cff'); }
  const np = nEx('piedra_filosofal');
  if (np && !e.jefe && Math.random() < OBJETOS.piedra_filosofal.val * np) {
    if (Math.random() < 0.5 && J.mundo === 'pradera') J.monedas.push({ x: e.x, y: e.y, v: 2 }); else soltarGema(e.x, e.y, Math.max(1, e.xp || 1));
    particulas(e.x, e.y - 10, '#ffd84a', 5, 60);
  }
}
const soltarGema = (x, y, v) => J.gemas.push({ x: x + azar(-6, 6), y: y + azar(-6, 6), v });
// cada cuadro
function exclusivosPaso(dt) {
  const p = J.p;
  // Rosa de los vientos: caminar carga el próximo tajo (150 px = carga llena)
  if (nEx('rosa_vientos')) { const d = Math.hypot(p.x - (J.exX ?? p.x), p.y - (J.exY ?? p.y)); J.rosa = Math.min(1, (J.rosa || 0) + d / 150); }
  // Raíces profundas: quieto, regeneras
  const movio = Math.hypot(p.x - (J.exX ?? p.x), p.y - (J.exY ?? p.y)) > 0.01;
  J.quieto = movio ? 0 : (J.quieto || 0) + dt;
  if (nEx('raices') && J.quieto > 0.5) { curar(0.4 * nEx('raices') * dt); if (Math.random() < dt * 4) particulas(p.x + azar(-10, 10), p.y, '#5fd36b', 1, 20); }
  J.exX = p.x; J.exY = p.y;
  if (J.juramento > 0) J.juramento -= dt;
  // Estribillo: cada 5 s, recargas más rápidas 1.5 s
  if (nEx('estribillo')) { J.estribilloT = (J.estribilloT || 5) - dt; if (J.estribilloT <= 0) { J.estribilloT = 5; J.estribilloOn = 1.5; texto(p.x, p.y - 56, '♪', '#9fe0ff', true); } }
  if (J.estribilloOn > 0) J.estribilloOn -= dt;
  // Gancho del Carnicero
  const ng = nEx('gancho');
  if (ng && (J.ganchoT = (J.ganchoT ?? 1) - dt) <= 0) {
    J.ganchoT = Math.max(3, 8 - ng);
    const e = J.enem.filter(o => !o.muerto && !o.brasero && !o.jefe && Math.hypot(o.x - p.x, o.y - p.y) < 240).sort((a, b) => (b.escala || 1) - (a.escala || 1) || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (e) {
      J.marcas.push({ tipo: 'linea', x: p.x, y: p.y - 18, x2: e.x, y2: e.y - 16, color: '#9a9aa8', v: 0.3, max: 0.3 });
      const dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy) || 1; e.x += dx / l * Math.max(0, l - 34); e.y += dy / l * Math.max(0, l - 34);
      e.aturdido = Math.max(e.aturdido || 0, 1); golpear(e, 15 * ng * st.dano(), 'roca', 'gancho'); sonar('shot_steel', { vol: 0.5 });
    }
  }
  // Espíritu animal del Chamán: un lobo espiritual que muerde
  const nl = nEx('espiritu_animal');
  if (nl) {
    const L = J.lobo || (J.lobo = { x: p.x + 30, y: p.y, t: 0.5, paso: 0, dir: 'abajo' });
    const e = enemigoCercano(L.x, L.y, 220), tx = e ? e.x : p.x + 34, ty = e ? e.y : p.y + 6, dx = tx - L.x, dy = ty - L.y, l = Math.hypot(dx, dy);
    if (l > 16) { L.x += dx / l * Math.min(l, 150 * dt); L.y += dy / l * Math.min(l, 150 * dt); L.paso += dt * 10; L.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'abajo' : 'arriba'); }
    if (Math.hypot(L.x - p.x, L.y - p.y) > 400) { L.x = p.x; L.y = p.y; }
    if ((L.t -= dt) <= 0 && e && l < 30) { L.t = 0.9; golpear(e, 9 * nl * (1 + J.nivel * 0.05) * st.dano(), 'viento', 'espiritu_animal'); vfx('wind_impact_01', e.x, e.y - 14, 0.5); }
  } else J.lobo = null;
}
// las explosiones de la Filacteria (aliados() llama al deshacerse un esqueleto)
function alDeshacerseEsqueleto(a) {
  const n = nEx('filacteria'); if (!n) return;
  vfx('dark_impact_03', a.x, a.y - 16, 0.8); cerca(a.x, a.y, 50, o => golpear(o, 12 * n * st.dano(), 'sombra', 'filacteria'));
}
function dibujarExclusivos() {
  if (J.lobo) { ctx.globalAlpha = 0.75; dibujarPJTinte('lobo', J.lobo.x, J.lobo.y, J.lobo.dir, 1 + Math.floor(J.lobo.paso) % 8, 0.85, '#9fd8ff', 0.55); ctx.globalAlpha = 1; }
  if (nEx('rosa_vientos') && J.rosa >= 1) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(J.tb * 8); ctx.strokeStyle = '#cfe8f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(J.p.x, J.p.y, 16, 6, 0, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1; }   // tajo cargado
  if (nEx('chi') && J.chi) for (let i = 0; i < Math.min(J.chi, Math.max(2, 6 - nEx('chi'))); i++) { ctx.fillStyle = '#ffe8c0'; ctx.beginPath(); ctx.arc(J.p.x - 12 + i * 6, J.p.y - 58, 2, 0, 6.28); ctx.fill(); }   // cargas de chi
}
