'use strict';
// ─── Arcanas (como las de Vampire Survivors): cartas que cambian las reglas de la partida ───
// Se elige una al empezar (a los pocos segundos) y otra en el cofre del minuto 10. Quedan hasta el final.
const ARCANAS = {
  sangre_hirviente: { nombre: 'Sangre hirviente', ico: 'r-fire', desc: 'Los críticos hacen estallar al enemigo: daño en área al 50%.' },
  escarcha_eterna:  { nombre: 'Escarcha eterna', ico: 'mut-glass', desc: 'Los críticos congelan 1 segundo (a los jefes los frenan).' },
  sanacion_ardiente:{ nombre: 'Sanación ardiente', ico: 'shiny-charm', desc: 'Cada vez que te curas, estalla luz que daña alrededor.' },
  codicia:          { nombre: 'Codicia', ico: 'gold', desc: '+1% de daño por cada 15 de oro que lleves en la partida.' },
  eco_arcano:       { nombre: 'Eco arcano', ico: 'mut-metronome', desc: '25% de que cada habilidad se lance otra vez al instante.' },
  vampirismo:       { nombre: 'Vampirismo', ico: 'exp-seal', desc: 'Cada enemigo que cae te cura 1 (hasta 6 por segundo).' },
  atraccion:        { nombre: 'Atracción', ico: 'stardust', desc: 'Recoges desde el triple de distancia y +15% de experiencia.' },
  furia_herida:     { nombre: 'Furia herida', ico: 'jump', desc: 'Con menos de la mitad de vida: +50% daño y +20% velocidad.' },
  tiempo_quebrado:  { nombre: 'Tiempo quebrado', ico: 'mut-daynight', desc: '-25% de recarga, pero recibes +20% de daño.' },
  pacto_oscuro:     { nombre: 'Pacto oscuro', ico: 'torre', desc: '+50% enemigos, pero +50% de oro y experiencia.' },
};
const arc = k => !!(J && J.arcanas && J.arcanas.has(k));
function ofrecerArcana(titulo) {
  const libres = Object.keys(ARCANAS).filter(k => !J.arcanas.has(k));
  if (!libres.length) return false;
  const ops = []; while (ops.length < 3 && libres.length) ops.push({ tipo: 'arcana', id: libres.splice(Math.floor(Math.random() * libres.length), 1)[0] });
  J.modo = 'elegir'; sonar('op_evolve');
  mostrarCartas(titulo, ops, o => { J.arcanas.add(o.id); if (o.id === 'pacto_oscuro') J.mulOro *= 1.5; perfil.comp.arcanas = perfil.comp.arcanas || {}; perfil.comp.arcanas[o.id] = 1; J.modo = 'juego'; aviso('Arcana: ' + ARCANAS[o.id].nombre); });
  return true;
}
function arcanasPaso(dt) {
  if (J.mundo !== 'pradera' || ajustes.arcanas === false) return;   // se pueden apagar en Opciones (como en VS)
  if (!J.arcanaInicio && J.t > 3 && J.modo === 'juego') { J.arcanaInicio = true; ofrecerArcana('Elige una Arcana'); }
  if (!J.arcanaMedio && J.t >= 600 && J.modo === 'juego') { J.arcanaMedio = true; ofrecerArcana('Arcana del minuto 10'); }
  J.vampT = Math.max(0, (J.vampT || 0) - dt * 6);
}
// enganches (los llama juego.js)
function arcanaCritico(e, dano, id) {
  if (arc('sangre_hirviente') && !e.arcExplota) {
    vfx('fire_impact_01', e.x, e.y - 16, 0.6);
    cerca(e.x, e.y, 46, o => { if (o !== e) { o.arcExplota = true; golpear(o, dano * 0.5, 'fuego', id, { sinEfecto: true }); o.arcExplota = false; } });
  }
  if (arc('escarcha_eterna')) { if (e.jefe) e.lento = Math.max(e.lento || 0, 1); else e.aturdido = Math.max(e.aturdido || 0, 1); }
}
function arcanaCura(v) {
  if (!arc('sanacion_ardiente') || v < 1 || (J.curaT || 0) > J.tb) return;
  J.curaT = J.tb + 0.4; anillo(J.p.x, J.p.y, 70, '#ffe27a', 0.35);
  cerca(J.p.x, J.p.y - 10, 70, e => golpear(e, 6 + v * 4, 'luz', 'ult', { sinEfecto: true }));
}
function arcanaMuerte() { if (arc('vampirismo') && J.vampT < 6) { J.vampT += 1; J.p.vida = Math.min(J.p.vidaMax, J.p.vida + 1); } }
const arcanaDano = () => (arc('codicia') ? Math.floor((J.oroGanado || 0) / 15) * 0.01 : 0) + (arc('furia_herida') && J.p.vida < J.p.vidaMax / 2 ? 0.5 : 0);
