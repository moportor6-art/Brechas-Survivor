'use strict';
// ─── Uniones (v0.36): dos armas evolucionadas se funden de verdad ───
// Las dos siguen atacando (×1.5, multUnion en extras.js), la absorbida no ocupa hueco, sus proyectiles brillan con el color
// de la unión, dos emblemas giran a tu alrededor y cada 7 s sale el golpe propio de la unión (su «firma»).
const unionDe = H => UNIONES[H.unionId] || UNIONES.find(u => u.nombre === H.union) || UNIONES[0];
function danoUnion(H, id) {
  const evo = H.evo ? EVOLUCIONES[id] : null;
  return valorHab(id, 'dano') * st.dano() * (evo ? evo.mult : 1) * 1.5;
}
const vivosPantalla = () => J.enem.filter(e => !e.muerto && !e.brasero && enPantalla(e.x, e.y, -10));
const FIRMAS = {
  tajos(u, d) {   // cortes en cruz sobre los 5 más fuertes
    for (const e of vivosPantalla().sort((a, b) => b.vida - a.vida).slice(0, 5)) {
      const { x, y } = e;
      J.marcas.push({ tipo: 'lanza', x: x - 30, y: y - 46, x2: x + 30, y2: y + 14, color: u.color, v: 0.35, max: 0.35 }, { tipo: 'lanza', x: x + 30, y: y - 46, x2: x - 30, y2: y + 14, color: u.color, v: 0.35, max: 0.35 });
      vfx(E2K[u.elem] + '_impact_01', x, y - 16, 0.9); golpear(e, d * 2.5, u.elem, 'union');
    }
    sonar('op_slash', { vol: 0.6 });
  },
  tormenta(u, d) {   // rayos del cielo
    const v = vivosPantalla(); for (let i = 0; i < 6 && v.length; i++) {
      const e = v.splice(Math.floor(Math.random() * v.length), 1)[0], { x, y } = e;
      J.marcas.push({ tipo: 'lanza', x: x + 24, y: y - 300, x2: x, y2: y - 10, color: u.color, v: 0.3, max: 0.3 });
      pfx('rayo', x, y, { siempre: true }); cerca(x, y, 42, o => golpear(o, d * 2, u.elem, 'union'));
    }
    cam.temblor = Math.max(cam.temblor, 0.15); sonar('op_thunder', { vol: 0.6 });
  },
  remolino(u, d) {   // arrastra al centro y tritura
    const c = enemigoCercano(J.p.x, J.p.y, 260); if (!c) return;
    const x = c.x, y = c.y; J.marcas.push({ tipo: 'zona', x, y, r: 95, color: u.color, v: 1.6, max: 1.6 }); sonar('op_slash', { vol: 0.5 });
    for (let i = 0; i < 6; i++) J.retrasos.push({ t: i * 0.25, fn: () => {
      cerca(x, y, 115, e => { if (!e.jefe) { const dx = x - e.x, dy = y - e.y, l = Math.hypot(dx, dy) || 1; e.x += dx / l * Math.min(l, 16); e.y += dy / l * Math.min(l, 16); } golpear(e, d * 0.6, u.elem, 'union'); });
      particulas(x, y - 10, u.color, 8, 90);
    } });
  },
  lluvia(u, d) {   // 8 impactos avisados
    const v = vivosPantalla(); for (let i = 0; i < 8; i++) {
      const e = v.length ? v[Math.floor(Math.random() * v.length)] : null, x = e ? e.x + azar(-20, 20) : J.p.x + azar(-180, 180), y = e ? e.y + azar(-14, 14) : J.p.y + azar(-120, 120), t = 0.35 + i * 0.07;
      J.marcas.push({ tipo: 'zona', x, y, r: 34, color: u.color, v: t, max: t });
      J.retrasos.push({ t, fn: () => { J.marcas.push({ tipo: 'lanza', x: x - 40, y: y - 120, x2: x, y2: y - 8, color: u.color, v: 0.15, max: 0.15 }); vfx(E2K[u.elem] + '_impact_01', x, y - 10, 0.9); cerca(x, y, 40, o => golpear(o, d * 1.8, u.elem, 'union')); } });
    }
  },
  nova(u, d) {   // dos ondas que empujan
    for (let i = 0; i < 2; i++) J.retrasos.push({ t: i * 0.3, fn: () => {
      J.marcas.push({ tipo: 'onda', x: J.p.x, y: J.p.y - 6, r: 210, color: u.color, v: 0.45, max: 0.45 });
      cerca(J.p.x, J.p.y, 210, e => { golpear(e, d * 1.5, u.elem, 'union'); if (!e.jefe) empujar(e, 70); });
    } });
    vfx(E2K[u.elem] + '_impact_01', J.p.x, J.p.y - 20, 1.6); sonar('op_boom', { vol: 0.5 });
  },
  pilar(u, d) {   // columna sobre el más fuerte
    const e = vivosPantalla().sort((a, b) => b.vidaMax - a.vidaMax)[0]; if (!e) return;
    J.marcas.push({ tipo: 'zona', x: e.x, y: e.y, r: 60, color: u.color, v: 0.4, max: 0.4 });
    J.retrasos.push({ t: 0.4, fn: () => {
      pfx('pilar', e.x, e.y, { siempre: true });
      vfx(E2K[u.elem] === 'rock' || E2K[u.elem] === 'water' ? E2K[u.elem] + '_column_01' : 'light_column_01', e.x, e.y, 1.6); cam.temblor = Math.max(cam.temblor, 0.25);
      cerca(e.x, e.y, 64, o => { golpear(o, d * (o === e ? 5 : 2), u.elem, 'union'); if (o.jefe) o.lento = 2; else o.aturdido = Math.max(o.aturdido || 0, 1.5); });
    } });
    sonar('shot_beam', { vol: 0.6 });
  },
};
function unionesPaso(dt) {
  for (const id in J.hab) {
    const H = J.hab[id]; if (!H.union) continue;
    if (H.unionId == null) H.unionId = UNIONES.indexOf(unionDe(H));   // partidas guardadas antes de v0.36
    if ((H.firmaT = (H.firmaT ?? 3) - dt) > 0) continue;
    H.firmaT = 7; const u = unionDe(H);
    if (!vivosPantalla().length) { H.firmaT = 0.5; continue; }
    FIRMAS[u.firma](u, danoUnion(H, id));
    J.marcas.push({ tipo: 'onda', x: J.p.x, y: J.p.y - 6, r: 46, color: u.color, v: 0.3, max: 0.3 });
  }
}
// colores de las armas unidas (las dos), para el brillo de sus proyectiles
function coloresUnion() {
  const c = {}; for (const id in J.hab) { const H = J.hab[id]; if (H.union) { const u = unionDe(H); c[u.a] = c[u.b] = u.color; } } return c;
}
function brilloUniones() {
  if (!J.proy.length) return; const c = coloresUnion(); let hay = false; for (const k in c) { hay = true; break; } if (!hay) return;
  ctx.globalAlpha = 0.55 + 0.15 * Math.sin(J.tb * 10);
  for (const q of J.proy) { const col = c[q.id]; if (col) { const s = 30 + (q.tam || 4) * 2; ctx.drawImage(brillo(col), q.x - s / 2, q.y - s / 2, s, s); } }
  ctx.globalAlpha = 1;
}
function dibujarUniones() {   // dos emblemas por unión giran a tu alrededor
  let k = 0;
  for (const id in J.hab) {
    const H = J.hab[id]; if (!H.union) continue; const u = unionDe(H), r = 30 + k * 8, a0 = J.tb * 2.2 + k * 1.3; k++;
    const carga = 1 - Math.max(0, H.firmaT || 0) / 7;
    for (const [j, col] of [[0, u.color], [1, ELEMENTOS[u.elem].color]]) {
      const a = a0 + j * Math.PI, x = J.p.x + Math.cos(a) * r, y = J.p.y - 14 + Math.sin(a) * r * 0.45;
      ctx.globalAlpha = 0.55 + carga * 0.45; ctx.drawImage(brillo(col), x - 14, y - 14, 28, 28);
      ctx.globalAlpha = 1; pintarIcono(ICONO_HAB[j ? u.b : u.a], x - 9, y - 9, 18);
    }
  }
}
