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
  aviso('La Segadora viene por ti'); sonar('boss'); vibrar(500, 1); cam.temblor = 0.5;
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
    J.oro -= pr; J.compras = (J.compras || 0) + 1; J.modo = 'juego';
    t.fn();
    if (J.modo === 'juego' && o.id !== 'mejora') abrirTienda();   // sigue comprando hasta que salgas
  });
}
function cartaTienda(o) {
  if (o.id === 'salir') return { color: '#8a8aa6', titulo: 'Seguir el camino', sub: '', txt: 'Cerrar la tienda.' };
  const t = TIENDA.find(x => x.id === o.id), pr = precioTienda(t), ok = J.oro >= pr;
  return { color: ok ? '#ffd84a' : '#6b6680', titulo: t.nombre, sub: pr + ' oro' + (ok ? '' : ' · no te alcanza'), txt: t.txt };
}
