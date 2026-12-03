'use strict';
// ─── Gráficos (como el menú de Gráficos del port de DBZ): límite de FPS y Hz de la pantalla, resolución,
// partículas, efectos KanaWorks, temblor, números de daño, DPS, contador de FPS y modo batería ───
// Valores de calidad internos: 'alta' | 'media' | 'baja'. El modo batería manda sobre lo elegido sin borrarlo.
const NAT = window.BRNative || null;
if (ajustes.calidad) { ajustes.res = ajustes.fx = ajustes.vfx = ajustes.calidad; delete ajustes.calidad; }   // ajustes de la v0.6

// ── Batería: el automático se enciende con 20% o menos y sin cargador ──
const BAT = { nivel: null, cargando: null };
async function leerBateria() {
  try {
    if (NAT && NAT.battery) { const [l, c] = String(NAT.battery()).split(','); if (l !== '') { BAT.nivel = +l; BAT.cargando = c === '1'; } }
    else if (navigator.getBattery) { const b = await navigator.getBattery(); BAT.nivel = Math.round(b.level * 100); BAT.cargando = b.charging; }
  } catch (e) { /* sin datos de batería */ }
}
const ahorro = () => ajustes.bateria === 'si' || (ajustes.bateria === 'auto' && BAT.nivel !== null && BAT.nivel <= 20 && !BAT.cargando);
const bajar = v => (v === 'alta' ? 'media' : 'baja');
const calidad = () => (ahorro() ? bajar(ajustes.vfx) : ajustes.vfx);       // efectos KanaWorks (vfx.js)
const calidadFx = () => (ahorro() ? bajar(ajustes.fx) : ajustes.fx);       // partículas (juego.js)
const resolucion = () => (ahorro() ? 'baja' : ajustes.res);                // lienzo (motor.js)
const fpsMax = () => { const f = +ajustes.fps; return ahorro() ? (f && f < 30 ? f : 30) : f; };

// ── Frecuencia de la pantalla (solo en la APK): 90/120 Hz si el límite lo pide ──
let hzPantalla = [];
try { hzPantalla = NAT && NAT.refreshRates ? String(NAT.refreshRates()).split(',').filter(Boolean).map(Number) : []; } catch (e) { hzPantalla = []; }
let hzPuesto = -1;
let oriPuesta = null;
function aplicarGraficos() {
  if (NAT && NAT.setRefreshRate) {
    const f = fpsMax(), hz = ahorro() ? 60 : f === 0 ? 0 : f <= 60 ? 60 : f;   // 0 = la más alta de la pantalla
    if (hz !== hzPuesto) { hzPuesto = hz; try { NAT.setRefreshRate(hz); } catch (e) { /* sin puente */ } }
  }
  if (typeof redimensionar === 'function') redimensionar();
  document.documentElement.style.setProperty('--zt', ajustes.texto || 1);
  if (ajustes.orientacion !== oriPuesta) {   // en la app la fija Android; en el navegador solo se puede en pantalla completa
    oriPuesta = ajustes.orientacion;
    try { if (NAT && NAT.setOrientation) NAT.setOrientation(oriPuesta || 'auto'); else if (oriPuesta !== 'auto' && screen.orientation && screen.orientation.lock) screen.orientation.lock(oriPuesta === 'vertical' ? 'portrait' : 'landscape').catch(() => {}); } catch (e) { /* sin bloqueo */ }
  }
}

// ── Ventana de Gráficos ──
const ZOOMS = [[0.65, 'Muy lejos'], [0.8, 'Lejos'], [0.9, 'Algo lejos'], [1, 'Normal'], [1.15, 'Cerca']];
const SI_NO = [[true, 'Sí'], [false, 'No']], CAL = [['alta', 'Todos'], ['media', 'Reducidos'], ['baja', 'Mínimos']];
const FILAS_GFX = [
  ['fps', '🎞️ Límite de FPS', 'Más FPS se ve más fluido pero gasta más batería. En la app, a 90/120 la pantalla sube a esa frecuencia si la admite.',
    [[30, '30'], [60, '60'], [90, '90'], [120, '120'], [0, 'Sin límite']]],
  ['res', '🖼️ Resolución', 'Baja dibuja menos píxeles: el arte se ve igual de pixelado, solo los textos quedan menos nítidos.', [['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']]],
  ['fx', '✨ Partículas', 'Chispas, sangre y polvo de golpes y explosiones.', CAL],
  ['vfx', '💥 Efectos KanaWorks', 'Destellos de golpe y cuántos efectos a la vez. Los ataques se siguen viendo siempre.', CAL],
  ['orientacion', '📱 Orientación', 'Automática gira con el teléfono (vertical = modo TikTok). En la app también puedes dejarla fija.', [['auto', 'Automática'], ['vertical', 'Vertical'], ['horizontal', 'Horizontal']]],
  ['zoom', '🔍 Cámara en horizontal', 'Lejos ves más mundo (personajes más chicos); cerca, al revés. También con el botón 🔍 en partida.', ZOOMS],
  ['zoomV', '🔍 Cámara en vertical', 'Igual, pero con el teléfono de pie (cada orientación recuerda la suya).', ZOOMS],
  ['minimapa', '🗺️ Minimapa', 'Arriba a la derecha: la isla, tú, brechas, cofres, altares y jefes. Se mueve con Editar HUD.', SI_NO],
  ['oscuro', '🌑 Ambiente oscuro', 'Cada mundo con su luz sombría, viñeta, niebla roja que sube con la noche y luces propias (portal, altares, fatuos).', SI_NO],
  ['sangre', '🩸 Sangre', 'Gotas al golpear y matar, y manchas que quedan en el suelo. Reducida: mucho menos. Sin sangre: solo polvo.', [['normal', 'Normal'], ['reducida', 'Reducida'], ['no', 'Sin sangre']]],
  ['texto', '🔠 Tamaño de texto', 'Menús, cartas, números de daño y avisos.', [[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Muy grande']]],
  ['destellos', '⚡ Destellos', 'Parpadeos blancos al golpear y destellos de impacto. Apágalos si te molestan las luces intermitentes.', SI_NO],
  ['daltonico', '🎨 Modo daltónico', 'Balas enemigas con borde blanco y élites marcados en blanco: se distinguen sin depender del rojo y el verde.', SI_NO],
  ['entorno', '🌋 Daño al entorno', 'Quemaduras, grietas, escarcha y ácido en el suelo; árboles y rocas que se rompen con fuego, roca y rayos.', SI_NO],
  ['temblor', '📳 Temblor de cámara', 'Al recibir golpes, con los jefes y las explosiones.', SI_NO],
  ['numeros', '🔢 Números de daño', 'Los avisos se siguen viendo.', SI_NO],
  ['dps', '⚔️ Daño por segundo', 'Tu daño de los últimos 5 segundos, debajo de las habilidades.', SI_NO],
  ['verFps', '📈 Mostrar FPS', 'Contador arriba a la derecha (se mueve con Editar HUD).', SI_NO],
  ['bateria', '🔋 Modo batería', 'Encendido: 30 FPS, pantalla a 60 Hz, resolución baja y efectos reducidos. Automático: se enciende solo con 20% o menos y sin cargador.',
    [['no', 'Apagado'], ['si', 'Encendido'], ['auto', 'Automático']]],
];
// v0.29: las filas van agrupadas (el título sale antes de la primera fila de cada grupo)
const ORDEN_GFX = ['fps', 'res', 'fx', 'vfx', 'bateria', 'orientacion', 'zoom', 'zoomV', 'oscuro', 'sangre', 'entorno', 'temblor', 'minimapa', 'numeros', 'dps', 'verFps', 'texto', 'destellos', 'daltonico'];
const GRUPO_GFX = { fps: '⚡ Rendimiento', orientacion: '📷 Cámara y orientación', oscuro: '🌑 Ambiente', minimapa: '🧭 HUD', texto: '♿ Accesibilidad' };
const ordenGfx = () => ORDEN_GFX.map(k => FILAS_GFX.find(f => f[0] === k)).filter(Boolean).concat(FILAS_GFX.filter(f => !ORDEN_GFX.includes(f[0])));
let gfxDesde = 'menu';
function pintarGraficos() {
  const hz = NAT && NAT.currentRefreshRate ? Math.round(NAT.currentRefreshRate()) : null;
  const info = (hzPantalla.length ? `Pantalla: ${[...new Set(hzPantalla)].sort((a, b) => a - b).join(' / ')} Hz · ahora a ${hz} Hz` : 'En el navegador la frecuencia la decide la pantalla; en la app se ajusta sola.')
    + (BAT.nivel !== null ? ` · Batería: ${BAT.nivel}%${BAT.cargando ? ' (cargando)' : ''}` : '');
  $('gfx-lista').innerHTML = `<p class="sub">${info}</p>` + (ahorro() ? '<p class="gfx-on">🔋 Modo batería activo: 30 FPS, resolución baja y efectos reducidos.</p>' : '')
    + ordenGfx().map(([k, t, ayuda, ops]) => (GRUPO_GFX[k] ? `<h3 class="gfx-grupo">${GRUPO_GFX[k]}</h3>` : '') + `<div class="gfx-fila"><div class="gfx-lbl"><b>${t}</b><small>${ayuda}</small></div><div class="gfx-seg">${
      ops.map(([v, n]) => `<button type="button" class="gfx-op${String(ajustes[k]) === String(v) ? ' on' : ''}" data-k="${k}" data-v='${JSON.stringify(v)}'>${n}</button>`).join('')}</div></div>`).join('');
  for (const b of $('gfx-lista').querySelectorAll('.gfx-op')) b.onclick = () => { ajustes[b.dataset.k] = JSON.parse(b.dataset.v); guardarAjustes(); aplicarGraficos(); pintarGraficos(); sonar('select', { vol: 0.5 }); };
}
function pantallaGraficos(desde) {
  gfxDesde = desde || 'menu';
  pintarGraficos(); leerBateria().then(() => { aplicarGraficos(); pintarGraficos(); });
  pantalla('graficos');
}
function cerrarGraficos() { if (gfxDesde === 'pausa' && J && J.modo === 'pausa') pantalla('pausa'); else if (gfxDesde === 'opciones') opciones(); else menu(); }

leerBateria().then(aplicarGraficos);
setInterval(() => leerBateria().then(aplicarGraficos), 60000);
