'use strict';
// ─── Estadísticas nuevas (v0.39) ───
// Evasión unificada (personaje + Capa sombría + mutaciones + Reflejos, tope 60%), velocidad de proyectil, robo de vida,
// daño crítico, suerte, daño a élites y jefes, espinas y barrera. Pasivas en OBJETOS (datos.js), mejoras en MEJORAS_PERM.
const TOPE_ESQUIVA = 0.6;
const mej = id => (perfil.mejoras && perfil.mejoras[id]) || 0;
Object.assign(st, {
  esquiva: () => Math.min(TOPE_ESQUIVA, ((PERSONAJES[J.pj] || {}).esquiva || 0) + nObj('capa') * OBJETOS.capa.val + (J.bon.esquiva || 0) + 0.02 * mej('reflejos')),
  velProy: () => 1 + nObj('carcaj') * OBJETOS.carcaj.val + (J.bon.velProy || 0),
  robo: () => nObj('caliz') * OBJETOS.caliz.val,
  suerte: () => nObj('herradura') * OBJETOS.herradura.val + (J.bon.suerte || 0),
  elite: () => nObj('sello') * OBJETOS.sello.val,
  espinas: () => nObj('coraza_espinas') * OBJETOS.coraza_espinas.val,
  barreraMax: () => nObj('talisman') * OBJETOS.talisman.val,
  regen: () => nObj('corazon') * OBJETOS.corazon.val / 40 + 0.1 * mej('recuperacion'),
});
// ¿esquivas este golpe? (una sola tirada para todo)
function tiraEsquiva(p) {
  if (Math.random() >= st.esquiva()) return false;
  p.inv = 0.25; alEsquivar(); texto(p.x, p.y - 44, 'Esquiva', '#bfe8ff'); sonar('op_wind', { vol: 0.3, min: 120 });
  particulas(p.x - 10, p.y - 20, '#bfe8ff', 6, 50); return true;
}
// robo de vida: un % del daño hecho, con tope de 4 de vida por segundo
function roboDeVida(dano) {
  const r = st.robo(); if (!r) return;
  J.roboAcum = Math.min(4, (J.roboAcum || 0) + dano * r);
}
function estadisticasPaso(dt) {
  const p = J.p;
  if (J.roboAcum > 0) { const c = Math.min(J.roboAcum, 4 * dt); J.roboAcum -= c; curar(c); }
  // barrera: se recarga entera tras 8 s sin recibir golpes
  const bm = st.barreraMax(); if (!bm) return;
  if ((J.barreraT = (J.barreraT ?? 0) - dt) <= 0 && (p.barrera || 0) < bm) { p.barrera = bm; texto(p.x, p.y - 56, 'Barrera', '#8ad8ff'); sonar('op_bell', { vol: 0.35 }); }
}
// absorbe con la barrera; devuelve el daño que pasa
function absorberBarrera(d) {
  const p = J.p; J.barreraT = 8; if (!(p.barrera > 0)) return d;
  const a = Math.min(p.barrera, d); p.barrera -= a; vfx('light_shield_01', 0, 0, 0.6, { sigue: p, dy: -20 });
  if (p.barrera <= 0) texto(p.x, p.y - 56, 'Barrera rota', '#8ad8ff');
  return d - a;
}
function espinasReflejo(e, d) {
  const k = st.espinas(); if (!k || !e || e.vida === undefined || e.muerto) return;
  golpear(e, d * k * 3 + 4, 'roca', 'espinas_coraza', { sinEfecto: true }); particulas(e.x, e.y - 14, '#c8a060', 5, 60);
}
function dibujarBarrera() {
  const p = J.p, b = p.barrera || 0, bm = st.barreraMax(); if (!b || !bm) return;
  ctx.globalAlpha = 0.25 + 0.35 * b / bm; ctx.strokeStyle = '#8ad8ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 20, 20, 28, 0, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1;
}
// fila extra del panel de la pausa
function statsExtra(stat, pc) {
  return stat(ICONO_OBJ.capa, 'Esquiva', Math.round(st.esquiva() * 100) + '%' + (st.esquiva() >= TOPE_ESQUIVA ? ' (tope)' : ''))
    + stat(ICONO_OBJ.corazon, 'Regeneración', st.regen().toFixed(1) + '/s')
    + stat(ICONO_OBJ.vela, 'Duración', pc(nObj('vela') * OBJETOS.vela.val)) + stat(ICONO_OBJ.pergamino, 'Cantidad', '+' + st.cantidad())
    + stat(ICONO_OBJ.carcaj, 'Vel. proyectil', pc(st.velProy() - 1)) + stat(ICONO_OBJ.caliz, 'Robo de vida', (st.robo() * 100).toFixed(1) + '%')
    + stat(ICONO_OBJ.herradura, 'Suerte', pc(st.suerte())) + stat(ICONO_OBJ.sello, 'Daño a élites', pc(st.elite()))
    + stat(ICONO_OBJ.coraza_espinas, 'Espinas', pc(st.espinas())) + stat(ICONO_OBJ.talisman, 'Barrera', `${Math.round(J.p.barrera || 0)}/${st.barreraMax()}`);
}
