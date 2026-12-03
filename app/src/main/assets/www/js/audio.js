'use strict';
// ─── Sonido: efectos de assets/sonido (port de Godot de JayElDragon y los op_* de PXVLO, con permiso) ───
// Web Audio con los sonidos ya decodificados. sonar(nombre) con límite por sonido (con cientos de golpes por segundo no
// satura) y un tope de voces a la vez. El volumen se guarda en Opciones.
const AJ_KEY = 'brechas.ajustes';
// gráficos (js/graficos.js): en PC sin límite de FPS por defecto; en el teléfono 60 para cuidar batería
const ES_PC = typeof window.BRNative === 'undefined' && !(window.matchMedia && matchMedia('(pointer: coarse)').matches);
let ajustes = { sfx: 0.7, mus: 0.5, fps: ES_PC ? 0 : 60, res: 'alta', fx: 'alta', vfx: 'alta', bateria: 'auto', zoom: 1, minimapa: true, consejos: true, oscuro: true, sangre: 'normal', arcanas: true, entorno: true, orientacion: 'auto', zoomV: 0.8, texto: 1, destellos: true, daltonico: false, apuntado: 'auto', vibrar: true, rapido: false, numeros: true, temblor: true, dps: false, verFps: false };
try { Object.assign(ajustes, JSON.parse(localStorage.getItem(AJ_KEY)) || {}); } catch (e) { /* por defecto */ }
const guardarAjustes = () => { try { localStorage.setItem(AJ_KEY, JSON.stringify(ajustes)); } catch (e) { /* sin guardado */ } };
const SONIDOS = ['hit', 'hurt', 'xp', 'levelup', 'chest', 'coin', 'heal', 'boss', 'bossDown', 'rift', 'descend', 'quake', 'fusion', 'gameover', 'click',
  'confirm', 'back', 'pause', 'select', 'error', 'break', 'burst1', 'burst3', 'shot_fire', 'shot_ice', 'shot_electric', 'shot_poison', 'shot_dark',
  'shot_fairy', 'shot_rock', 'shot_flying', 'shot_water', 'shot_nova', 'shot_beam', 'shot_orbit', 'op_crit', 'op_enemydie', 'op_evolve', 'op_revive',
  'op_victory', 'op_warn', 'op_thunder', 'op_slash', 'op_laser', 'op_wind', 'op_boom', 'op_magnet', 'op_achievement', 'op_reward', 'op_gem',
  'op_whip', 'op_throw', 'op_bell', 'toll', 'shot_psychic', 'shot_ghost', 'shot_steel', 'buy'];
// sonido propio de las armas de la v0.15 (manda sobre el del tipo y el del elemento)
const SONIDO_HAB = { agua_bendita: 'op_throw', latigo: 'op_whip', hacha: 'op_throw', cruz: 'shot_steel', relampago: 'op_thunder', drenar: 'shot_ghost', granada: 'op_throw', espinas: 'shot_steel', haz: 'shot_psychic',
  martillo_sagrado: 'shot_fairy', grito_guerra: 'op_boom', lluvia_flechas: 'shot_flying', calavera_aullante: 'shot_ghost', enjambre: 'shot_poison', acorde: 'op_thunder', bomba_humo: 'shot_poison', nova_helada: 'shot_ice',
  estocada: 'op_slash', filo_cruzado: 'op_slash', corte_viento: 'op_wind', escudo_arrojadizo: 'shot_steel', embestida: 'op_boom', flecha_explosiva: 'shot_flying',
  disparo_perforante: 'shot_flying', halcon: 'op_wind', golpe_sismico: 'quake', balada: 'heal', nota_cortante: 'shot_electric', tambor: 'op_boom',
  rafaga_punos: 'op_slash', frasco_acido: 'shot_poison', totem: 'op_thunder', ballesta: 'shot_flying' };
// sonido de disparo de cada elemento
const SONIDO_ELEM = { fuego: 'shot_fire', hielo: 'shot_ice', rayo: 'shot_electric', veneno: 'shot_poison', sombra: 'shot_dark', luz: 'shot_fairy', roca: 'shot_rock', viento: 'shot_flying', agua: 'shot_water' };
let actx = null, maestro = null, voces = 0;
const buf = {}, ultSonido = {};
function iniciarAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  actx = new AC();
  maestro = actx.createGain(); maestro.gain.value = ajustes.sfx; maestro.connect(actx.destination);
  for (const n of SONIDOS) fetch('assets/sonido/' + n + '.ogg').then(r => r.arrayBuffer()).then(a => actx.decodeAudioData(a)).then(b => { buf[n] = b; }).catch(() => { /* sin ese sonido */ });
}
addEventListener('pointerdown', iniciarAudio);   // el navegador solo deja sonar tras tocar la pantalla
addEventListener('keydown', iniciarAudio);
// opt: { vol (0-1), min (ms entre dos iguales), tono (velocidad) }
function sonar(n, opt = {}) {
  if (!actx || !buf[n] || ajustes.sfx <= 0 || voces > 18) return;
  const ahora = performance.now();
  if (ahora - (ultSonido[n] || 0) < (opt.min != null ? opt.min : 45)) return;
  ultSonido[n] = ahora;
  const s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = buf[n]; s.playbackRate.value = (opt.tono || 1) * (0.96 + Math.random() * 0.08);
  g.gain.value = opt.vol != null ? opt.vol : 1;
  s.connect(g); g.connect(maestro);
  voces++; s.onended = () => voces--;
  s.start();
}
function volumen(v) { ajustes.sfx = v; if (maestro) maestro.gain.value = v; guardarAjustes(); }
