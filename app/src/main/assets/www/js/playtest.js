'use strict';
// ─── Puente de pruebas para OhMyGame (github.com/WhiteTowerAI/ohmygame, Apache-2.0) ───
// Su agente abre el juego con ?ohmygamePlaytest=1, lee el estado con __OHMYGAME_PLAYTEST__.snapshot() y puede usar
// reset / setSeed / step para repetir una partida igual. Fuera de esa URL no se crea nada (ni en la APK ni al jugar).
(() => {
  if (new URLSearchParams(location.search).get('ohmygamePlaytest') !== '1') return;
  const visible = () => [...document.querySelectorAll('.pantalla')].filter(el => el.style.display === 'flex').map(el => el.id)[0] || (J ? 'juego' : 'menu');
  let semilla = null;
  const sembrar = s => {   // mulberry32: con la misma semilla salen el mismo mapa, oleadas y cartas
    let a = s >>> 0;
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  globalThis.__OHMYGAME_PLAYTEST__ = Object.assign(globalThis.__OHMYGAME_PLAYTEST__ || {}, {
    snapshot: () => {
      const base = { pantalla: visible(), version: (document.getElementById('op-version') || {}).textContent || '', oroPerfil: perfil.oro, semilla };
      if (!J) return base;
      const cartas = J.modo === 'elegir' ? [...document.querySelectorAll('#cartas-lista .carta b')].map(b => b.textContent) : undefined;
      return Object.assign(base, {
        modo: J.modo, personaje: J.pj, mapa: J.mapa.id, modoJuego: J.modoJuego, mundo: J.mundo, tiempo: Math.floor(J.t), nivel: J.nivel,
        vida: Math.round(J.p.vida), vidaMax: J.p.vidaMax, kills: J.kills, oro: Math.floor(J.oro), brechas: J.brechas, enemigos: J.enem.filter(e => !e.muerto).length,
        jefe: J.jefe && !J.jefe.muerto ? { nombre: J.jefe.nombre, vida: Math.round(J.jefe.vida), vidaMax: Math.round(J.jefe.vidaMax) } : null,
        habilidades: Object.fromEntries(Object.entries(J.hab).map(([k, h]) => [k, h.evo ? 'evo' : h.nivel])), pasivos: J.obj, arcanas: [...(J.arcanas || [])],
        cartas, gano: J.modo === 'fin' ? !!J.gano : undefined, fps: fpsVisto,
      });
    },
    reset: () => { if (semilla !== null) sembrar(semilla); J = null; menu(); },
    setSeed: v => { semilla = Math.floor(v) >>> 0; sembrar(semilla); },
    step: n => { for (let i = 0; i < Math.max(1, Math.floor(n)); i++) paso(1 / 60); dibujar(); },   // n cuadros de 1/60 s
  });
})();
