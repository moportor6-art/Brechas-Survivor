'use strict';
// ─── v0.16: la Segadora (Clásico), el mercader errante, apuntado manual/semi, velocidad ×1.5 y vibración ───

// Vibración: la del teléfono (la APK ya pide VIBRATE) y la del mando si tiene motor. Se apaga en Opciones.
function vibrar(ms, fuerza = 0.6) {
  if (ajustes.vibrar === false) return;
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* sin vibración */ }
  try {
    for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.vibrationActuator && g.vibrationActuator.playEffect)
      g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: fuerza, weakMagnitude: fuerza / 2 }).catch(() => {});
  } catch (e) { /* mando sin motor */ }
}

// Apuntado: auto (al más cercano, como siempre), semi (al más cercano delante de ti; si no hay, hacia donde miras)
// y manual (siempre hacia donde miras, como en Vampire Survivors). Lo usan proyectiles, flechas, dagas y el tajo.
function apuntar(p, r) {
  const mira = typeof MANDO !== 'undefined' && MANDO.mira && MANDO.mira[0];
  if (mira && (mira[0] || mira[1])) return { x: p.x + mira[0] * 100, y: p.y + mira[1] * 100 };   // stick derecho: apuntas tú
  const m = ajustes.apuntado || 'auto', l = Math.hypot(p.fx, p.fy);
  if (m === 'auto' || !l) return enemigoCercano(p.x, p.y, r);
  const frente = { x: p.x + p.fx / l * 100, y: p.y + p.fy / l * 100 };
  if (m === 'manual') return frente;
  let mejor = null, d = r * r;
  for (const e of J.enem) {
    if (e.muerto || e.brasero || e.segadora) continue;
    const dx = e.x - p.x, dy = e.y - p.y, q = dx * dx + dy * dy;
    if (q < d && (dx * p.fx + dy * p.fy) / l > 0.5 * Math.sqrt(q)) { d = q; mejor = e; }   // dentro de un cono de ±60°
  }
  return mejor || frente;
}

// Velocidad ×1.5 (como el modo rápido de los survivors): el bucle da dos pasos de ¾ para no atravesar paredes
const velocidadJuego = () => (J && ajustes.rapido ? 1.5 : 1);
function pintarBotonVel() { const b = document.getElementById('btn-vel'); if (b) { b.textContent = ajustes.rapido ? '×1.5' : '×1'; b.classList.toggle('on', !!ajustes.rapido); } }

// La Segadora: en Clásico, si al minuto 31 el Rey sigue vivo, viene ella; no se le puede herir y mata de un toque.
// Cada minuto que pase llega otra, más rápida.
function segadoraPaso() {
  if (J.modoJuego !== 'clasico' || !J.final || J.mundo !== 'pradera') return;
  if (J.t < MODOS.clasico.dur + 60 * (1 + (J.segadoras || 0))) return;
  J.segadoras = (J.segadoras || 0) + 1;
  const [x, y] = puntoLibre(J.p.x, J.p.y, 240, 300), e = crearEnemigo('fantasma', x, y, { escala: 2.1 });
  Object.assign(e, { hoja: 'liche', segadora: true, nombre: 'La Segadora', vel: 120 + J.segadoras * 25, dano: 65535, vida: 1, vidaMax: 1, xp: 0, mov: 'flota' });
  aviso('La Segadora viene por ti'); sonar('toll'); vibrar(500, 1); cam.temblor = 0.5;
  vfx('dark_impact_03', x, y - 30, 2);
}

// Mercader errante (en la Pradera): vende con el oro de la partida. Los precios suben con cada compra.
const TIENDA = [
  { id: 'cura', nombre: 'Poción de sangre', ico: 'st-charm', base: 15, txt: 'Recupera la mitad de tu vida.', fn: () => { curar(J.p.vidaMax * 0.5); sonar('heal'); } },
  { id: 'cargas', nombre: 'Dados marcados', ico: 'reroll', base: 20, txt: '+1 Rerrolar, +1 Saltar y +1 Desterrar.', fn: () => { J.cargas.rerrolar++; J.cargas.saltar++; J.cargas.desterrar++; sonar('select'); } },
  { id: 'iman', nombre: 'Imán de almas', ico: 'c-lodestone', base: 12, txt: 'Atrae toda la experiencia del mapa.', fn: () => { for (const g of J.gemas) g.atraida = true; sonar('op_magnet'); } },
  { id: 'mejora', nombre: 'Saber prohibido', ico: 'research', base: 35, txt: 'Elige una mejora como al subir de nivel.', fn: () => mostrarSubida(opcionesNivel(), 'Saber prohibido') },
];
const precioTienda = t => Math.round(t.base * (1 + 0.25 * (J.compras || 0)) * (1 + J.t / 1200));
function abrirTienda() {
  J.modo = 'elegir';
  const ops = TIENDA.map(t => ({ tipo: 'tienda', id: t.id, ico: t.ico })).concat([{ tipo: 'tienda', id: 'salir', ico: 'skip' }]);
  mostrarCartas('Mercader errante · tienes ' + Math.floor(J.oro) + ' oro', ops, o => {
    if (o.id === 'salir') { J.modo = 'juego'; return; }
    const t = TIENDA.find(x => x.id === o.id), pr = precioTienda(t);
    if (J.oro < pr) { sonar('error'); return abrirTienda(); }
    J.oro -= pr; J.compras = (J.compras || 0) + 1; J.modo = 'juego'; sonar('buy');
    t.fn();
    if (J.modo === 'juego' && o.id !== 'mejora') abrirTienda();   // sigue comprando hasta que salgas
  });
}
function cartaTienda(o) {
  if (o.id === 'salir') return { color: '#8a8aa6', titulo: 'Seguir el camino', sub: '', txt: 'Cerrar la tienda.' };
  const t = TIENDA.find(x => x.id === o.id), pr = precioTienda(t), ok = J.oro >= pr;
  return { color: ok ? '#ffd84a' : '#6b6680', titulo: t.nombre, sub: pr + ' oro' + (ok ? '' : ' · no te alcanza'), txt: t.txt };
}

// ─── v0.17: ataúdes con personajes secretos y desafío diario ───
// Cada mapa esconde un ataúd sellado (lejos del inicio) mientras su personaje siga bloqueado. Abrirlo lo libera para siempre.
const ATAUDES = { pradera: 'esqueleto', camposanto: 'liche', torre: 'carnicero' };
function ponerAtaud(out) {
  const pj = ATAUDES[J.mapa.id], b = J.mapa.bounds;
  if (!pj || desbloqueado(pj) || J.diario) return;
  for (let i = 0; i < 400; i++) {
    const x = azar(b.x0, b.x1), y = azar(b.y0, b.y1);
    if (!libreEn(x, y, 30) || Math.hypot(x - J.mapa.inicio[0], y - J.mapa.inicio[1]) < 900 || out.some(o => Math.hypot(o.x - x, o.y - y) < 160)) continue;
    out.push({ tipo: 'ataud', x: Math.round(x), y: Math.round(y), usado: false, prog: 0, t: 0, pj }); return;
  }
}
function abrirAtaud(o) {
  perfil.stats['ataud_' + o.pj] = 1; guardarPerfil();
  aviso('¡' + PERSONAJES[o.pj].nombre + ' despierta! Ya puedes jugar con él');
  sonar('op_bell'); sonar('op_achievement'); vibrar(300, 1); cam.temblor = 0.4; J.stats.ataudes = (J.stats.ataudes || 0) + 1;
  vfx('dark_impact_03', o.x, o.y - 20, 1.6); vfx('light_column_01', o.x, o.y, 1); particulas(o.x, o.y - 10, '#b06cff', 24, 120);
}
function dibujarAtaud(o) {   // ataúd de madera negra con cruz de plata
  ctx.save(); ctx.translate(o.x, o.y - 4);
  ctx.fillStyle = '#1b0f0d'; ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(12, -24); ctx.lineTo(9, 6); ctx.lineTo(-9, 6); ctx.lineTo(-12, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9c3d6'; ctx.fillRect(-1.5, -26, 3, 18); ctx.fillRect(-6, -21, 12, 3);
  ctx.globalAlpha = 0.25 + 0.2 * Math.sin(J.tb * 3); ctx.fillStyle = '#b06cff'; ctx.beginPath(); ctx.ellipse(0, 4, 18, 6, 0, 0, 6.28); ctx.fill();
  ctx.restore();
}

// Desafío diario: misma semilla de mapa, mismo mapa, modo y personaje para todos ese día; récord propio por fecha.
let RETO = null;
const fechaHoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function retoDiario(fecha = fechaHoy()) {
  let h = 2166136261; for (const c of fecha) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;   // FNV-1a
  const tomar = arr => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return arr[h % arr.length]; };
  const pjs = Object.keys(PERSONAJES).filter(k => !PERSONAJES[k].secreto);
  const r = { fecha, semilla: 'diario-' + fecha, mapa: tomar(Object.keys(MAPAS)), modo: tomar(['normal', 'normal', 'dificil']), pj: tomar(pjs) };
  r.extra = tomar(Object.keys(HABILIDADES).filter(k => !Object.values(PERSONAJES).some(P => P.habilidad === k)));   // arma extra del día
  return r;
}
const puntosReto = gano => Math.floor(J.t) * 2 + J.kills + J.nivel * 10 + J.brechas * 50 + (gano ? 1000 : 0);
function jugarDiario() {
  RETO = retoDiario(); sonar('confirm');
  nuevaPartida(RETO.pj); J.diario = RETO.fecha;
  if (!J.hab[RETO.extra]) J.hab[RETO.extra] = { nivel: 1, t: 1, evo: false };
  RETO = null; pantalla(null); aviso('Desafío diario · ' + fechaHoy());
}
// guarda el récord del día y devuelve la línea para la pantalla final
function cerrarDiario(gano) {
  if (!J.diario) return '';
  const pts = puntosReto(gano), d = perfil.diario && perfil.diario.fecha === J.diario ? perfil.diario : { fecha: J.diario, mejor: 0, intentos: 0 };
  const nuevo = pts > d.mejor; d.intentos++; if (nuevo) d.mejor = pts; perfil.diario = d; guardarPerfil();
  return `<div class="fin-reto">Desafío diario: <b>${pts}</b> puntos ${nuevo ? '<i class="record">¡Nuevo récord del día!</i>' : `(récord de hoy ${d.mejor})`}</div>`;
}

// ─── v0.20: Límite superado y familiares ───
// Límite superado (como el Limit Break de VS): con todo al máximo, mejoras pequeñas que se repiten sin fin.
const LIMITE = [
  { id: 'dano', t: '+4% daño', ico: 'c-knuckle', fn: () => { J.bon.dano += 0.04; } },
  { id: 'cd', t: '-2% recarga', ico: 'u-hourglass', fn: () => { J.bon.cd += 0.02; } },
  { id: 'area', t: '+4% área', ico: 'research', fn: () => { J.bon.area += 0.04; } },
  { id: 'vel', t: '+2% velocidad', ico: 'dash', fn: () => { J.bon.vel += 0.02; } },
  { id: 'crit', t: '+2% crítico', ico: 'target', fn: () => { J.bon.crit += 0.02; } },
  { id: 'vida', t: '+8 vida máxima', ico: 'st-charm', fn: () => { J.p.vidaMax += 8; curar(8); } },
  { id: 'xp', t: '+3% experiencia', ico: 'level', fn: () => { J.bon.xp += 0.03; } },
];
function opcionesLimite() {
  const ls = [...LIMITE].sort(() => Math.random() - 0.5).slice(0, 2).map(l => ({ tipo: 'limite', id: l.id }));
  return ls.concat([{ tipo: 'cura' }]);
}
function aplicarLimite(id) { LIMITE.find(l => l.id === id).fn(); J.limites = (J.limites || 0) + 1; sonar('op_reward'); }

// Familiares: se compran con oro en Preparar y te siguen toda la partida. Cada uno ayuda a su manera.
const FAMILIARES = {
  murcielago: { nombre: 'Murciélago', hoja: 'm_murcielago', precio: 300, desc: 'Muerde al enemigo más cercano y a veces te cura 1.' },
  fatuo: { nombre: 'Fuego fatuo', hoja: 'm_fatuo', precio: 250, desc: '+30% alcance para recoger y quema a quien toca.' },
  cuervo: { nombre: 'Cuervo', hoja: 'm_cuervo', precio: 350, desc: 'Cada 20 s trae monedas.' },
  ojo: { nombre: 'Ojo vigía', hoja: 'm_ojo', precio: 400, desc: 'Lanza un rayo de sombra cada 2 s.' },
};
const famElegido = () => (FAMILIARES[perfil.familiar] && (perfil.familiares || []).includes(perfil.familiar) ? perfil.familiar : null);
function familiarPaso(dt) {
  if (J.fam === undefined) { const f = famElegido(); J.fam = f ? { tipo: f, x: J.p.x - 24, y: J.p.y, t: 1, dir: 'abajo', paso: 0 } : null; }
  const F = J.fam; if (!F) return;
  const p = J.p, ox = p.x - 26 * (p.fx >= 0 ? 1 : -1), oy = p.y - 6, d = Math.hypot(ox - F.x, oy - F.y);
  if (d > 4) { F.x += (ox - F.x) * Math.min(1, dt * 4); F.y += (oy - F.y) * Math.min(1, dt * 4); F.paso += dt * 8; F.dir = Math.abs(ox - F.x) > Math.abs(oy - F.y) ? (ox > F.x ? 'der' : 'izq') : (oy > F.y ? 'abajo' : 'arriba'); }
  if (d > 400) { F.x = ox; F.y = oy; }
  const base = 8 * (1 + J.bon.dano) * (1 + J.nivel * 0.05);
  if ((F.t -= dt) > 0) return;
  if (F.tipo === 'murcielago') { F.t = 1.2; const e = enemigoCercano(F.x, F.y, 160); if (e) { golpear(e, base, 'sombra', 'fam'); vfx('dark_impact_01', e.x, e.y - 16, 0.4); if (Math.random() < 0.15) curar(1); } }
  else if (F.tipo === 'fatuo') { F.t = 0.5; cerca(F.x, F.y, 22, e => golpear(e, base * 0.6, 'fuego', 'fam')); }
  else if (F.tipo === 'cuervo') { F.t = 20; if (J.mundo === 'pradera') { for (let i = 0; i < 4; i++) J.monedas.push({ x: F.x + azar(-12, 12), y: F.y + azar(-8, 8), v: 2 }); sonar('coin', { vol: 0.4 }); } }
  else if (F.tipo === 'ojo') { F.t = 2; const e = enemigoCercano(F.x, F.y, 260); if (e) { const a = Math.atan2(e.y - F.y, e.x - F.x);
    J.proy.push({ id: 'fam', x: F.x, y: F.y - 20, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, v: 1.2, dano: base * 2, elem: 'sombra', perfora: 2, tam: 4, tocados: new Set() }); } }
}
const famIman = () => (J && J.fam && J.fam.tipo === 'fatuo' ? 1.3 : 1);
function dibujarFamiliar(F) {
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(F.x, F.y, 7, 3, 0, 0, 6.28); ctx.fill();
  dibujarPJ(FAMILIARES[F.tipo].hoja, F.x, F.y - 12 + Math.sin(J.tb * 4) * 2, F.dir, 1 + Math.floor(F.paso) % 8, 0.6);
}

// ─── v0.21: retos con reglas y finales por mapa ───
// Un reto se elige en Preparar y cambia las reglas de la partida; da +50% oro y, al ganarlo, su logro.
const RETOS = {
  solo_arma: { nombre: 'Un solo arma', desc: 'Solo subes tu arma inicial: no salen armas nuevas (sí pasivos).' },
  sin_cura: { nombre: 'Sin curación', desc: 'Nada te cura: ni bayas, ni pociones, ni pasivos.' },
  horda: { nombre: 'Horda', desc: 'El doble de enemigos en cada oleada.' },
  cristal: { nombre: 'Cuerpo de cristal', desc: '+50% de daño, pero tienes 1 de vida.' },
};
const reto = k => !!J && J.reto === k;
function empezarReto() {   // se llama al final de nuevaPartida
  J.reto = RETOS[perfil.reto] && !J.diario ? perfil.reto : null;
  if (!J.reto) return;
  J.mulOro *= 1.5;
  if (J.reto === 'cristal') { J.p.vida = J.p.vidaMax = 1; J.bon.dano += 0.5; }
}
// textos del final de cada mapa (se ven en la pantalla de victoria)
const FINALES = {
  pradera: 'La corona del Rey rueda entre la hierba. Las brechas de Valdren se cierran una a una, y por primera vez en años amanece sin humo.',
  camposanto: 'El Sepulturero cae en la fosa que cavó para ti. Las lápidas dejan de susurrar; los muertos vuelven a dormir… por ahora.',
  torre: 'La Gárgola madre se parte en mil piedras y la campana de la Torre suena sola una última vez. Nadie volverá a oír sus lamentos.',
};
