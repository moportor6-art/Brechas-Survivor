'use strict';
// ─── Brechas aberrantes (v0.35) ───
// Desde la 2.ª brecha, a veces se abre una aberrante: Entraña viva, Vacío estelar o Colmena carmesí.
// Dentro no hay jefe al llegar: hay 3 núcleos vivos que paren aberraciones. Al romperlos sale la aberración madre.
// Su cofre trae mutaciones: mejoras fuertes con un precio. Sprites procedurales: tools/aberraciones.py.
Object.assign(ENEMIGOS, {
  ab_tumor:    { hoja: 'm_ab_tumor', vida: 60, dano: 10, vel: 38, xp: 4, radio: 13, escala: 1.3 },
  ab_lengua:   { hoja: 'm_ab_lengua', vida: 22, dano: 8, vel: 70, xp: 2, radio: 10, escala: 1.1 },
  ab_ojos:     { hoja: 'm_ab_ojos', vida: 30, dano: 9, vel: 48, xp: 3, radio: 11, mov: 'flota', escala: 1.2 },
  ab_parpadeo: { hoja: 'm_ab_parpadeo', vida: 28, dano: 10, vel: 64, xp: 3, radio: 11, mov: 'flota', escala: 1.2 },
  ab_estrella: { hoja: 'm_ab_estrella', vida: 34, dano: 9, vel: 42, xp: 3, radio: 11, mov: 'flota', escala: 1.25 },
  ab_vacio:    { hoja: 'm_ab_vacio', vida: 48, dano: 11, vel: 40, xp: 4, radio: 12, mov: 'flota', escala: 1.3 },
  ab_zangano:  { hoja: 'm_ab_zangano', vida: 14, dano: 6, vel: 104, xp: 1, radio: 9, mov: 'vuelo', escala: 1.05 },
  ab_obrera:   { hoja: 'm_ab_obrera', vida: 44, dano: 10, vel: 52, xp: 3, radio: 12, escala: 1.25 },
  ab_larva:    { hoja: 'm_ab_larva', vida: 18, dano: 5, vel: 30, xp: 1, radio: 10, escala: 1.1 },
  ab_nucleo:   { hoja: 'm_ab_nucleo', vida: 420, dano: 12, vel: 0, xp: 12, radio: 22, escala: 1.9 },
});
Object.assign(JEFES, {
  ab_corazon: { nombre: 'Corazón de la brecha', hoja: 'm_ab_corazon', vida: 1600, dano: 26, vel: 44, escala: 2.3, patrones: ['anillo', 'invocar', 'saltar'], elem: 'sombra', esbirro: 'ab_lengua' },
  ab_devorador: { nombre: 'Devorador del vacío', hoja: 'm_ab_devorador', vida: 1500, dano: 26, vel: 52, escala: 2.3, patrones: ['cadena', 'anillo', 'cargar'], elem: 'sombra', esbirro: 'ab_parpadeo' },
  ab_reina: { nombre: 'Reina de la colmena', hoja: 'm_ab_reina', vida: 1700, dano: 28, vel: 56, escala: 2.3, patrones: ['invocar', 'cargar', 'saltar'], elem: 'veneno', esbirro: 'ab_zangano' },
});
Object.assign(MUNDOS, {
  entrana: { nombre: 'Brecha aberrante: Entraña viva', detalle: '#ff4a7a', velo: 'rgba(120,10,40,0.16)', bioma: 'pantano', jefe: 'ab_corazon', aberrante: true, esbirros: ['ab_tumor', 'ab_lengua', 'ab_ojos', 'ab_lengua'] },
  vacio: { nombre: 'Brecha aberrante: Vacío estelar', detalle: '#9a7cff', velo: 'rgba(30,10,80,0.22)', bioma: 'ruinas', jefe: 'ab_devorador', aberrante: true, esbirros: ['ab_parpadeo', 'ab_estrella', 'ab_vacio', 'ab_parpadeo'] },
  colmena: { nombre: 'Brecha aberrante: Colmena carmesí', detalle: '#ffb02e', velo: 'rgba(110,50,0,0.16)', bioma: 'cueva', jefe: 'ab_reina', aberrante: true, esbirros: ['ab_zangano', 'ab_obrera', 'ab_larva', 'ab_zangano'] },
});
const BRECHAS_ABERRANTES = ['entrana', 'vacio', 'colmena'];
const aberrante = () => !!(MUNDOS[J.mundo] || {}).aberrante;
// ¿esta brecha sale aberrante? (desde la 2.ª, 30%, nunca dos seguidas)
function quizaAberrante(portal) {
  if (J.brechaIdx < 1 || portal.mundo === 'eco' || J.ultAberrante === J.brechaIdx - 1 || Math.random() > 0.3) return;
  portal.mundo = elegir(BRECHAS_ABERRANTES); J.ultAberrante = J.brechaIdx;
}

// ── conductas de las aberraciones ──
Object.assign(CONDUCTA, {
  ab_lengua(e, p, dt, dx, dy, l) {   // salta sobre ti desde cerca
    if ((e.salto = (e.salto ?? azar(1, 2.5)) - dt) <= 0 && l < 170) { e.salto = 2.6; e.vx = dx / l * 330; e.vy = dy / l * 330; e.saltoT = 0.3; }
    if (e.saltoT > 0) { e.saltoT -= dt; e.x += e.vx * dt; e.y += e.vy * dt; enSuelo(e, 10); return true; }
    return false;
  },
  ab_ojos(e, p, dt, dx, dy, l) {   // escupe tres gotas de sangre
    lejos(e, p, 120, 190, dx, dy, l, dt);
    if ((e.tiro = (e.tiro ?? 2) - dt) <= 0 && l < 260) { e.tiro = 2.8; const a = Math.atan2(dy, dx); for (const d of [-0.25, 0, 0.25]) balaEnemiga(e, a + d, 150, e.dano * 0.6, '#c0203a', 'sombra'); }
    return true;
  },
  ab_parpadeo(e, p, dt, dx, dy, l) { return CONDUCTA.vampiro(e, p, dt, dx, dy, l); },   // parpadea a tu lado
  ab_estrella(e, p, dt, dx, dy, l) {   // anillo de estrellas
    lejos(e, p, 140, 210, dx, dy, l, dt);
    if ((e.tiro = (e.tiro ?? 2.5) - dt) <= 0 && l < 300) { e.tiro = 3.4; for (let i = 0; i < 8; i++) balaEnemiga(e, i * 0.785 + J.tb, 120, e.dano * 0.5, '#c8b8ff', 'luz'); }
    return true;
  },
  ab_vacio(e, p, dt, dx, dy, l) {   // te arrastra hacia su boca
    if (l < 170 && l > 30) { J.p.x -= dx / l * 34 * dt; J.p.y -= dy / l * 34 * dt; enSuelo(J.p, 10); if (Math.random() < dt * 8) particulas(J.p.x, J.p.y - 10, '#7a5cff', 1, 40); }
    return false;
  },
  ab_larva(e, p, dt) {   // si no la matas, eclosiona en zángano
    if ((e.eclosion = (e.eclosion ?? 7) - dt) <= 0 && !e.muerto) { e.muerto = true; crearEnemigo('ab_zangano', e.x, e.y); particulas(e.x, e.y - 8, '#e8c070', 10, 60); }
    return false;
  },
  ab_nucleo(e, p, dt) {   // no se mueve: late y pare aberraciones
    if ((e.parto = (e.parto ?? 2) - dt) <= 0 && J.enem.length < 200) {
      e.parto = 3.5; const lista = MUNDOS[J.mundo].esbirros || MUNDOS.entrana.esbirros;
      for (let i = 0; i < 2; i++) crearEnemigo(elegir(lista), e.x + azar(-30, 30), e.y + azar(10, 30));
      particulas(e.x, e.y - 30, '#ff4a8a', 10, 80);
    }
    return true;
  },
});
function iniciarAberracion(e) { if (e.tipo === 'ab_obrera') e.escudo = e.vida * 0.5; }   // quitina: escudo como el orco
function muerteAberrante(e) {
  if (e.tipo === 'ab_tumor' && !e.hija && J.enem.length < 255) for (let i = 0; i < 2; i++) { const h = crearEnemigo('ab_lengua', e.x + (i ? 12 : -12), e.y, { xpX: 0.4 }); h.hija = true; }
  if (e.tipo === 'ab_nucleo') { vfx('dark_impact_01', e.x, e.y - 30, 1.6); cam.temblor = Math.max(cam.temblor, 0.3); sonar('break');
    const q = J.enem.filter(o => o.tipo === 'ab_nucleo' && !o.muerto && o !== e).length; aviso(q ? `Núcleo destruido · quedan ${q}` : '¡La brecha se retuerce! Sale la aberración madre'); }
}

// ── dentro de la brecha ──
function empezarAberrante() {   // en vez del jefe: 3 núcleos repartidos
  for (let i = 0; i < 3; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 200, 340); crearEnemigo('ab_nucleo', x, y, { vidaX: 1 + J.brechas * 0.25 }).nucleo = true; }
  J.nucleos = true; aviso('Destruye los 3 núcleos de la brecha');
}
function aberrantePaso() {
  if (!J.nucleos || J.enem.some(e => e.tipo === 'ab_nucleo' && !e.muerto)) return;
  J.nucleos = false; const [x, y] = puntoLibre(J.p.x, J.p.y, 160, 240); anomaliaEnJefe(crearJefe(MUNDOS[J.mundo].jefe, x, y)); sonar('op_warn');
}
function dibujarVelo() {   // tinte del mundo aberrante
  const v = (MUNDOS[J.mundo] || {}).velo; if (!v) return;
  ctx.fillStyle = v; ctx.fillRect(J.p.x - 3000, J.p.y - 3000, 6000, 6000);
}

// ── mutaciones: premio de las brechas aberrantes (fuertes, con precio) ──
const MUTACIONES = {
  carne: { nombre: 'Carne de más', desc: '+40 vida máxima, pero −10% velocidad.', fn: () => { J.p.vidaMax += 40; curar(40); J.bon.vel -= 0.1; } },
  ojo: { nombre: 'Ojo de la brecha', desc: '+15% crítico, pero −15 vida máxima.', fn: () => { J.bon.crit += 0.15; J.p.vidaMax = Math.max(20, J.p.vidaMax - 15); J.p.vida = Math.min(J.p.vida, J.p.vidaMax); } },
  sangre: { nombre: 'Sangre negra', desc: '+25% daño, pero −25 vida máxima.', fn: () => { J.bon.dano += 0.25; J.p.vidaMax = Math.max(20, J.p.vidaMax - 25); J.p.vida = Math.min(J.p.vida, J.p.vidaMax); } },
  alas: { nombre: 'Alas de zángano', desc: '+25% velocidad, pero −10% daño.', fn: () => { J.bon.vel += 0.25; J.bon.dano -= 0.1; } },
  vacio: { nombre: 'Vacío interior', desc: '+30% área, pero −10% daño.', fn: () => { J.bon.area += 0.3; J.bon.dano -= 0.1; } },
  tentaculos: { nombre: 'Tentáculos', desc: '+80% imán y +10% área, pero −10% velocidad.', fn: () => { J.bon.iman = (J.bon.iman || 0) + 0.8; J.bon.area += 0.1; J.bon.vel -= 0.1; } },
  colmena: { nombre: 'Mente colmena', desc: '−15% recarga, pero −20 vida máxima.', fn: () => { J.bon.cd += 0.15; J.p.vidaMax = Math.max(20, J.p.vidaMax - 20); J.p.vida = Math.min(J.p.vida, J.p.vidaMax); } },
  quitina: { nombre: 'Quitina', desc: '+60 vida máxima, pero −8% recarga (más lenta).', fn: () => { J.p.vidaMax += 60; curar(60); J.bon.cd -= 0.08; } },
};
function opcionesAberrantes() {   // 2 mutaciones + 2 premios normales
  const libres = Object.keys(MUTACIONES).filter(k => !(J.mut || []).includes(k)), out = [];
  while (out.length < 2 && libres.length) out.push({ tipo: 'mut', id: libres.splice(Math.floor(Math.random() * libres.length), 1)[0] });
  return out.concat(opcionesRecompensa().slice(0, 2));
}
function aplicarMutacion(id) {
  (J.mut = J.mut || []).push(id); MUTACIONES[id].fn(); sonar('op_evolve'); vfx('dark_impact_01', J.p.x, J.p.y - 20, 1.2);
  texto(J.p.x, J.p.y - 60, 'Mutación: ' + MUTACIONES[id].nombre, '#ff4a8a', true);
}
function premioAberrante() {   // oro extra y cuenta para el logro
  const v = Math.round(60 * (J.mulOro || 1)); J.oro += v; J.oroGanado = (J.oroGanado || 0) + v; texto(J.p.x, J.p.y - 84, `+${v} oro (aberrante)`, '#ffd84a', true);
  J.stats.aberrantes = (J.stats.aberrantes || 0) + 1;
}
const lineasMutaciones = () => (J.mut || []).map(k => `<li><img class="li-ico" src="assets/iconos/mutacion.png" alt=""><b>Mutación ${esc(MUTACIONES[k].nombre)}</b> ${esc(MUTACIONES[k].desc)}</li>`).join('');
