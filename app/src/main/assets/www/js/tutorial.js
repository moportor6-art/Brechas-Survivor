'use strict';
// ─── Tutorial: consejos cortos la primera vez que pasa cada cosa (se pausa el juego hasta "Entendido") ───
// Se recuerdan en el perfil; en Opciones se apagan o se vuelven a ver.
const CONSEJOS = {
  inicio: ['Cómo se juega', () => `Muévete tocando y arrastrando en cualquier parte de la pantalla (o con WASD / flechas / mando). Tus ataques salen solos: tú solo esquiva. Recoge los cristales para subir de nivel y elegir mejoras. ${PERSONAJES[J.pj].nombre} empieza con su habilidad propia: <b>${HABILIDADES[PERSONAJES[J.pj].habilidad].nombre}</b>.`],
  cosas: ['Cosas del mapa', () => 'Quédate encima de santuarios, altares, menas y cofres hasta que se llene la barra. Los santuarios bendicen, los cofres cuestan oro y dan una carta, el altar del desafío invoca un jefe con premio y el altar de la codicia trae más enemigos y más oro.'],
  brecha: ['¡Una brecha!', () => 'Entra al portal antes de que se cierre: adentro hay otro mundo con su jefe. Al vencerlo, su cofre da evoluciones, sinergias entre dos habilidades o reliquias. Si la dejas cerrar, su mundo <b>invade</b> la pradera.'],
  anomalia: ['Brecha con anomalía', () => 'Algunas brechas vienen alteradas (oscuridad, frenesí, jefe colosal…). Cada ☠ es más riesgo y más premio: oro extra y, desde ☠☠, una carta más en el cofre.'],
  definitiva: ['Definitiva lista', () => `Toca el botón ★ (o E / espacio / botón Y del mando) para lanzar <b>${DEFINITIVAS[J.pj].nombre}</b>: ${DEFINITIVAS[J.pj].desc} Se recarga derrotando enemigos.`],
  invasion: ['Invasión', () => 'Dejaste cerrar una brecha y su mundo salió a la pradera, con su jefe debilitado. Si lo vences suelta monedas.'],
  eco: ['El Eco del caído', () => 'Tu partida anterior volvió como jefe, con su personaje y sus ataques. Si lo vences te deja su habilidad propia como <b>Legado</b>.'],
  arcanas: ['Arcanas', () => 'Al empezar y al minuto 10 eliges una <b>Arcana</b>: cambia las reglas de toda la partida. Se pueden apagar en Opciones.'],
  mercader: ['Mercader errante', () => 'Quédate encima para comprar con el oro de la partida: pociones, cargas de rerrolar, imán o una mejora. Cada compra sube los precios; vuelve en un rato.'],
  ataud: ['Ataúd sellado', () => 'Algo duerme aquí. Quédate encima hasta que se llene la barra para abrirlo: libera a un <b>personaje secreto</b> para siempre.'],
  velocidad: ['Ritmo y puntería', () => 'El botón <b>×1</b> de arriba acelera el juego a ×1.5 (RB en el mando). En Opciones puedes apuntar en automático, semi o manual; con mando, el stick derecho apunta.'],
  segadora: ['La Segadora', () => 'Llegó la Segadora: no se la puede herir y mata de un toque. Vence al jefe final cuanto antes.'],
  final: ['El jefe final', () => 'Se acabó el tiempo: ' + nombreFinal() + ' vino por ti. Vencerlo gana la partida.'],
};
perfil.consejos = perfil.consejos || {};
let consejoAntes = null;
function mostrarConsejo(id) {
  if (!ajustes.consejos || perfil.consejos[id] || !J || J.modo !== 'juego') return false;
  perfil.consejos[id] = true; guardarPerfil();
  const [t, txt] = CONSEJOS[id];
  $('consejo-titulo').textContent = t; $('consejo-txt').innerHTML = txt();
  consejoAntes = J.modo; J.modo = 'consejo'; pantalla('consejo'); sonar('select', { vol: 0.6 });
  return true;
}
function cerrarConsejo() { if (J && J.modo === 'consejo') { J.modo = 'juego'; pantalla(null); } }
// se revisa una vez por cuadro (comparaciones baratas)
function revisarConsejos() {
  if (!ajustes.consejos || !J || J.modo !== 'juego') return;
  if (J.t > 0.5 && mostrarConsejo('inicio')) return;
  if (J.inter && J.inter.tipo === 'mercader' && mostrarConsejo('mercader')) return;
  if (J.inter && J.inter.tipo === 'ataud' && mostrarConsejo('ataud')) return;
  if (J.inter && mostrarConsejo('cosas')) return;
  if (J.mundo === 'pradera' && J.t > 2.5 && J.t < 3 && ajustes.arcanas !== false && !J.arcanaInicio && mostrarConsejo('arcanas')) return;
  if (J.t > 25 && mostrarConsejo('velocidad')) return;
  if (J.segadoras && mostrarConsejo('segadora')) return;
  if (J.portal) { if (J.portal.mundo === 'eco' && mostrarConsejo('eco')) return; if (J.portal.anom !== 'estable' && mostrarConsejo('anomalia')) return; if (mostrarConsejo('brecha')) return; }
  if (J.jefe && J.jefe.invasor && mostrarConsejo('invasion')) return;
  if (J.jefe && J.jefe.final && mostrarConsejo('final')) return;
  if (J.ult >= 1) mostrarConsejo('definitiva');
}
