'use strict';
// ─── Sonido: efectos de assets/sonido (port de Godot de JayElDragon y los op_* de PXVLO, con permiso) ───
// Web Audio con los sonidos ya decodificados. sonar(nombre) con límite por sonido (con cientos de golpes por segundo no
// satura) y un tope de voces a la vez. El volumen se guarda en Opciones.
const AJ_KEY = 'brechas.ajustes';
let ajustes = { sfx: 0.7, fps: 60, calidad: 'alta', bateria: 'auto', numeros: true, temblor: true, dps: false, verFps: false };
// modo batería: con 'auto' se activa al bajar del 20% sin cargar (si el navegador deja leer la batería)
let bateriaBaja = false;
try { navigator.getBattery && navigator.getBattery().then(b => { const f = () => { bateriaBaja = b.level <= 0.2 && !b.charging; }; f(); b.onlevelchange = f; b.onchargingchange = f; }); } catch (e) { /* sin batería */ }
const ahorro = () => ajustes.bateria === 'si' || (ajustes.bateria === 'auto' && bateriaBaja);
const calidad = () => (ahorro() ? 'baja' : ajustes.calidad);
const fpsMax = () => (ahorro() ? 30 : +ajustes.fps);
try { Object.assign(ajustes, JSON.parse(localStorage.getItem(AJ_KEY)) || {}); } catch (e) { /* por defecto */ }
const guardarAjustes = () => { try { localStorage.setItem(AJ_KEY, JSON.stringify(ajustes)); } catch (e) { /* sin guardado */ } };
const SONIDOS = ['hit', 'hurt', 'xp', 'levelup', 'chest', 'coin', 'heal', 'boss', 'bossDown', 'rift', 'descend', 'quake', 'fusion', 'gameover', 'click',
  'confirm', 'back', 'pause', 'select', 'error', 'break', 'burst1', 'burst3', 'shot_fire', 'shot_ice', 'shot_electric', 'shot_poison', 'shot_dark',
  'shot_fairy', 'shot_rock', 'shot_flying', 'shot_water', 'shot_nova', 'shot_beam', 'shot_orbit', 'op_crit', 'op_enemydie', 'op_evolve', 'op_revive',
  'op_victory', 'op_warn', 'op_thunder', 'op_slash', 'op_laser', 'op_wind', 'op_boom', 'op_magnet', 'op_achievement', 'op_reward', 'op_gem'];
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
