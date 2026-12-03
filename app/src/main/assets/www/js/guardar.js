'use strict';
// ─── Guardar la partida a medias (localStorage 'brechas.partida') ───
// Se guarda cada 15 s, al pausar, al salir al menú y cuando Android manda la app al fondo. Se guarda el estado de la
// pradera: si estabas dentro de una brecha vuelves a la pradera con la brecha abierta otra vez. Los enemigos no se
// guardan (vuelven a salir); el mapa se rehace con su semilla. Al terminar la partida se borra.
const PARTIDA_KEY = 'brechas.partida';
const CAMPOS = ['pj', 'diario', 'segadoras', 'compras', 'evMapa', 'evMapaT', 'reto', 'limites', 't', 'nivel', 'xp', 'xpSig', 'kills', 'brechas', 'brechaIdx', 'sigBrecha', 'eliteT', 'final', 'hab', 'obj', 'sin', 'oro', 'oroGanado', 'mulOro',
  'cofres', 'codicia', 'bon', 'armBase', 'stats', 'cosas', 'legado', 'ult', 'ecoVisto', 'ecoActual', 'inicial', 'maldicion', 'hoja', 'tb',
  'cargas', 'danoPor', 'killsPor', 'minis', 'eventoT', 'modoJuego', 'reyT', 'arcanaInicio', 'arcanaMedio'];
function guardarPartida() {
  if (!J || J.modo === 'fin' || J.cerrada || J.coop) return;   // shortcut: el cooperativo no se guarda (dos jugadores), se juega de una
  const g = J.guardado, s = {};
  for (const k of CAMPOS) s[k] = J[k];
  s.rel = [...J.rel]; s.arcanas = [...(J.arcanas || [])]; s.desterrados = [...(J.desterrados || [])];
  const pos = g ? [g.x, g.y] : [J.p.x, J.p.y];
  s.p = { x: pos[0], y: pos[1], vida: J.p.vida, vidaMax: J.p.vidaMax, vel: J.p.vel, revivir: J.p.revivir, extra: J.p.extra || 0 };
  s.semilla = (g ? g.mapa : J.mapa).semilla; s.mapaBase = (g ? g.mapa : J.mapa).id;
  s.gemas = (g ? g.gemas : J.gemas).slice(0, 300); s.monedas = (g ? g.monedas : J.monedas).slice(0, 200);
  s.enBrecha = !!g; s.v = 1; s.fecha = Date.now();
  try { localStorage.setItem(PARTIDA_KEY, JSON.stringify(s)); } catch (e) { /* sin espacio: no pasa nada */ }
}
const partidaGuardada = () => { try { return JSON.parse(localStorage.getItem(PARTIDA_KEY)); } catch (e) { return null; } };
const borrarPartida = () => { try { localStorage.removeItem(PARTIDA_KEY); } catch (e) { /* nada */ } };
function continuarPartida() {
  const s = partidaGuardada();
  if (!s) return false;
  nuevaPartida(s.pj, Object.keys(s.hab)[0]);
  J.mapa = generarMapa(s.semilla, s.mapaBase || 'pradera');
  for (const k of CAMPOS) if (s[k] !== undefined) J[k] = s[k];
  J.rel = new Set(s.rel); J.arcanas = new Set(s.arcanas || []); J.desterrados = new Set(s.desterrados || []); J.hab = s.hab; J.gemas = s.gemas || []; J.monedas = s.monedas || [];
  Object.assign(J.p, s.p); J.p.inv = 2;
  cam.x = J.p.x; cam.y = J.p.y;
  if (s.enBrecha) J.sigBrecha = J.t + 1;   // la brecha en la que estabas se vuelve a abrir
  if (J.final) { J.final = false; }        // el Rey de las brechas vuelve a aparecer
  J.modo = 'juego'; pantalla(null);
  aviso('Partida recuperada'); return true;
}
setInterval(() => { if (J && J.modo === 'juego') guardarPartida(); }, 15000);
document.addEventListener('visibilitychange', () => { if (document.hidden) guardarPartida(); });
