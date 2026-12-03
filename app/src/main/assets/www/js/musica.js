'use strict';
// ─── Música: pistas hechas por los autores de PokéDive y del port de PokéBonk (JayElDragon), con su permiso ───
// Dos <audio> que se cruzan suave (1 s). Cada mundo tiene la suya; los jefes de la pradera (altar, invasores) y el
// Rey de las brechas tienen la propia. En la pausa baja el volumen; con la app en segundo plano se calla.
const PISTAS_MUNDO = { volcan: 'volcan', pantano: 'pantano', glaciar: 'glaciar', cripta: 'cripta', cueva: 'cueva', santuario: 'santuario', ruinas: 'ruinas', eco: 'eco', campanario: 'campanario', abismo: 'abismo' };
const reproductores = [new Audio(), new Audio()];
for (const a of reproductores) { a.preload = 'auto'; a.volume = 0; }
let pistaActual = '', activo = 0, musicaLista = false, silencioApp = false, praderaN = 0;
function pistaQueToca() {
  if (!J || J.modo === 'menu') return 'menu';
  if (J.modo === 'fin') return J.gano ? 'victoria' : 'menu';
  if (J.jefe && J.jefe.final && !J.jefe.muerto) return 'jefe_final';
  if (J.mundo !== 'pradera') return PISTAS_MUNDO[J.mundo] || 'jefe';
  if (J.jefe && !J.jefe.muerto) return /^(gargola|coloso|ojo_abismo|sepulturero)$/.test(J.jefe.tipo) ? 'jefe2' : 'jefe';   // los jefes nuevos tienen la suya
  if (J.mapa && J.mapa.id === 'camposanto') return 'cripta';   // el camposanto suena a cripta
  if (J.mapa && J.mapa.id === 'torre') return 'torre';
  return praderaN % 2 ? 'pradera2' : 'pradera';
}
function ponerPista(n) {
  if (n === pistaActual) return;
  pistaActual = n; activo = 1 - activo;
  const a = reproductores[activo];
  a.src = 'assets/musica/' + n + '.ogg'; a.loop = !n.startsWith('pradera') && n !== 'victoria'; a.currentTime = 0;
  a.onended = () => { if (n.startsWith('pradera')) { praderaN++; } };   // la pradera alterna sus dos pistas
  a.play().catch(() => { /* hasta que se toque la pantalla */ });
}
function volMusica() { return silencioApp ? 0 : ajustes.mus * (J && J.modo === 'pausa' ? 0.4 : 1); }
setInterval(() => {
  if (!musicaLista) return;
  ponerPista(pistaQueToca());
  for (let i = 0; i < 2; i++) {   // cruce suave
    const a = reproductores[i], meta = i === activo ? volMusica() : 0;
    a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(meta - a.volume) * Math.min(0.1, Math.abs(meta - a.volume))));
    if (i !== activo && a.volume === 0 && !a.paused) a.pause();
    if (i === activo && a.paused && meta > 0 && a.src) a.play().catch(() => {});
  }
}, 100);
function arrancarMusica() { if (!musicaLista) { musicaLista = true; ponerPista(pistaQueToca()); } }
addEventListener('pointerdown', arrancarMusica);
addEventListener('keydown', arrancarMusica);
document.addEventListener('visibilitychange', () => { silencioApp = document.hidden; });
function silenciarMusica(s) { silencioApp = !!s; if (s) for (const a of reproductores) { a.volume = 0; a.pause(); } }
