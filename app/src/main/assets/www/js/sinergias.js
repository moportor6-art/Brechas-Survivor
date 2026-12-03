'use strict';
// ─── Ataque combinado de cada sinergia (v0.27) ───
// Antes las 36 parejas hacían lo mismo (dos anillos sobre un enemigo). Ahora la forma sale del nombre:
// un tornado se mueve y arrastra, el magma y los géiseres brotan del suelo, las tormentas caen en cadena,
// los humos y plagas se quedan, el granizo llueve, las auroras son un rayo, los eclipses una onda y los espectros persiguen.
const FORMA_SIN = {
  tornado: ['fuego+viento', 'hielo+viento', 'rayo+viento', 'veneno+viento', 'roca+viento', 'viento+agua'],
  nube: ['fuego+hielo', 'fuego+veneno', 'hielo+veneno', 'veneno+sombra', 'veneno+agua', 'roca+agua'],
  tormenta: ['fuego+rayo', 'hielo+rayo', 'rayo+veneno', 'rayo+sombra', 'rayo+luz', 'rayo+agua'],
  erupcion: ['fuego+roca', 'fuego+agua', 'hielo+roca', 'veneno+roca', 'sombra+roca', 'luz+roca'],
  lluvia: ['fuego+sombra', 'hielo+agua'],
  rayo: ['hielo+luz', 'veneno+luz', 'luz+agua'],
  nova: ['fuego+luz', 'hielo+sombra', 'rayo+roca', 'sombra+luz', 'sombra+agua', 'luz+viento'],
  espiritus: ['sombra+viento'],
};
const FORMA_TXT = { tornado: 'tornado que arrastra', nube: 'nube que se queda', tormenta: 'rayos en cadena', erupcion: 'brota del suelo', lluvia: 'lluvia del cielo', rayo: 'haz que atraviesa', nova: 'onda a tu alrededor', espiritus: 'espectros que persiguen' };
const TIRA_SIN = new Set(['rayo+roca', 'sombra+agua']);   // Imán terrestre y Abismo: la onda atrae antes de golpear
function formaSinergia(a, b) {
  for (const [f, l] of Object.entries(FORMA_SIN)) if (l.includes(a + '+' + b) || l.includes(b + '+' + a)) return f;
  return 'nova';
}
const COLUMNA = { fuego: 'fire_impact_03', agua: 'water_column_01', roca: 'rock_column_01', luz: 'light_column_01', hielo: 'ice_impact_03', veneno: 'poison_charge_01', sombra: 'dark_impact_03' };

function ataqueSinergia(s, e, ea, eb, dano, r) {
  const ca = ELEMENTOS[ea].color, cb = ELEMENTOS[eb].color, p = J.p, forma = formaSinergia(ea, eb);
  const pega = (o, d) => { golpear(o, d, ea, null, { sinEfecto: true }); efecto(o, ea, d); efecto(o, eb, d); };
  J.sinFx = J.sinFx || [];
  texto(p.x, p.y - 70, nombreSinergia(ea, eb), ca, false);
  if (forma === 'tornado') {   // se mueve hacia los enemigos, arrastra y pega muchas veces
    J.sinFx.push({ tipo: 'tornado', x: e.x, y: e.y, t: 2.6, max: 2.6, r: r * 0.75, ca, cb, tick: 0, d: dano * 0.3, pega });
    sonar('op_wind', { vol: 0.7 });
  } else if (forma === 'nube') {   // se queda donde cae, daño continuo y frena
    J.sinFx.push({ tipo: 'nube', x: e.x, y: e.y, t: 3.2, max: 3.2, r: r * 1.1, ca, cb, tick: 0, d: dano * 0.28, pega });
    sonar('shot_poison', { vol: 0.7 });
  } else if (forma === 'tormenta') {   // rayos en cadena sobre varios enemigos, uno tras otro
    const vivos = [e, ...J.enem.filter(o => o !== e && !o.muerto && !o.brasero && Math.hypot(o.x - e.x, o.y - e.y) < 220)].slice(0, 6);
    vivos.forEach((o, i) => J.retrasos.push({ t: i * 0.09, fn: () => {
      if (o.muerto) return; const prev = i ? vivos[i - 1] : { x: p.x, y: p.y - 30 };
      rayoVisual(prev, o, i % 2 ? cb : ca); vfx('thunder_strike_01', o.x, o.y + 2, 0.9); pega(o, dano * 0.7); sonar('op_thunder', { vol: 0.35, min: 60 });
    } }));
  } else if (forma === 'erupcion') {   // columnas que brotan del suelo en círculo alrededor del enemigo
    for (let i = 0; i < 7; i++) J.retrasos.push({ t: i * 0.07, fn: () => {
      const a = i / 7 * 6.28, x = e.x + (i ? Math.cos(a) * r * 0.75 : 0), y = e.y + (i ? Math.sin(a) * r * 0.55 : 0);
      const elc = i % 2 ? eb : ea; if (elc === 'roca') J.marcas.push({ tipo: 'rocas', x, y: y + 4, r: r * 0.4, n: 3, v: 0.5, max: 0.5 }); else vfx(COLUMNA[elc] || E2K[elc] + '_impact_01', x, y + 4, 0.9); particulas(x, y, i % 2 ? cb : ca, 6, 90);
      cerca(x, y, r * 0.45, o => pega(o, dano * 0.55)); golpearEntorno(x, y, r * 0.4, elc, 0.8); if (i === 0) { cam.temblor = Math.max(cam.temblor, 0.15); sonar('op_boom', { vol: 0.5 }); }
    } });
  } else if (forma === 'lluvia') {   // granizo o fuego que cae del cielo en una zona grande
    for (let i = 0; i < 12; i++) {
      const x = e.x + azar(-r * 1.3, r * 1.3), y = e.y + azar(-r, r), c = i % 2 ? cb : ca;
      J.marcas.push({ tipo: 'linea', x: x - 30, y: y - 120, x2: x, y2: y, color: c, v: 0.12 + i * 0.05, max: 0.12 + i * 0.05 });
      J.retrasos.push({ t: 0.12 + i * 0.05, fn: () => { vfx(E2K[i % 2 ? eb : ea] + '_impact_01', x, y - 6, 0.7); cerca(x, y, 30, o => pega(o, dano * 0.45)); } });
    }
    sonar('burst3', { vol: 0.6 });
  } else if (forma === 'rayo') {   // un haz de dos colores desde ti, atravesando todo en línea
    const a = Math.atan2(e.y - p.y, e.x - p.x), largo = 300, x2 = p.x + Math.cos(a) * largo, y2 = p.y - 18 + Math.sin(a) * largo;
    J.marcas.push({ tipo: 'lanza', x: p.x, y: p.y - 18, x2, y2, color: ca, v: 0.6, max: 0.6 });
    J.marcas.push({ tipo: 'linea', x: p.x, y: p.y - 18, x2, y2, color: cb, v: 0.6, max: 0.6 });
    for (const o of J.enem) { if (o.muerto) continue; const t = ((o.x - p.x) * Math.cos(a) + (o.y - p.y) * Math.sin(a));
      if (t > 0 && t < largo && Math.abs(-(o.x - p.x) * Math.sin(a) + (o.y - p.y) * Math.cos(a)) < 22 + o.radio) pega(o, dano); }
    vfx(E2K[ea] + '_impact_01', x2, y2, 1); sonar('op_laser', { vol: 0.6 });
  } else if (forma === 'espiritus') {   // espectros que persiguen a los enemigos
    for (let i = 0; i < 6; i++) J.proy.push({ id: null, sin: true, x: p.x, y: p.y - 20, vx: azar(-90, 90), vy: azar(-120, -40), v: 3, dano: dano * 0.5, elem: ea, busca: true, vel: 220, tam: 6, perfora: 1, tocados: new Set() });
    sonar('shot_ghost', { vol: 0.7 });
  } else {   // nova: onda desde ti (Imán terrestre y Abismo primero atraen)
    const R = r * 2.1, tira = TIRA_SIN.has(ea + '+' + eb) || TIRA_SIN.has(eb + '+' + ea);
    J.marcas.push({ tipo: 'onda', x: p.x, y: p.y - 6, r: R, color: ca, v: 0.65, max: 0.65 });
    J.marcas.push({ tipo: 'onda', x: p.x, y: p.y - 6, r: R * 0.7, color: cb, v: 0.55, max: 0.55 });
    cerca(p.x, p.y, R, o => { if (tira && !o.jefe) { const dx = p.x - o.x, dy = p.y - o.y, l = Math.hypot(dx, dy) || 1; o.x += dx / l * Math.min(60, l * 0.6); o.y += dy / l * Math.min(60, l * 0.6); } pega(o, dano * 0.8); });
    sonar('shot_nova', { vol: 0.7 });
  }
}

function sinergiasFxPaso(dt) {
  if (!J.sinFx || !J.sinFx.length) return;
  for (const f of J.sinFx) {
    f.t -= dt;
    if (f.tipo === 'tornado') {   // va al enemigo más cercano a él y lo arrastra
      const e = enemigoCercano(f.x, f.y, 260);
      if (e) { const dx = e.x - f.x, dy = e.y - f.y, l = Math.hypot(dx, dy) || 1; f.x += dx / l * 70 * dt; f.y += dy / l * 70 * dt; }
      cerca(f.x, f.y, f.r * 1.3, o => { if (!o.jefe) { o.x += (f.x - o.x) * dt * 2.5; o.y += (f.y - o.y) * dt * 2.5; } });
    }
    if ((f.tick -= dt) <= 0) {
      f.tick = f.tipo === 'tornado' ? 0.25 : 0.4;
      cerca(f.x, f.y, f.r, o => { f.pega(o, f.d); if (f.tipo === 'nube') o.lento = Math.max(o.lento || 0, 0.6); });
    }
  }
  J.sinFx = J.sinFx.filter(f => f.t > 0);
}

function dibujarSinergiasFx() {
  if (!J.sinFx) return;
  for (const f of J.sinFx) {
    const vida = Math.min(1, f.t / 0.4, (f.max - f.t) / 0.25);
    ctx.save(); ctx.translate(f.x, f.y);
    if (f.tipo === 'tornado') {   // embudo: elipses que giran, más anchas arriba, en los dos colores
      for (let i = 0; i < 7; i++) {
        const h = i / 6, w = f.r * (0.3 + h * 0.8), y = -h * f.r * 1.7, a = J.tb * 9 + i * 0.9;
        ctx.globalAlpha = 0.55 * vida; ctx.strokeStyle = i % 2 ? f.cb : f.ca; ctx.lineWidth = 3 + h * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 4 * h, y, w, w * 0.28, 0, 0, 6.28); ctx.stroke();
      }
      ctx.globalAlpha = 0.25 * vida; ctx.fillStyle = f.ca; ctx.beginPath(); ctx.ellipse(0, 0, f.r, f.r * 0.35, 0, 0, 6.28); ctx.fill();
    } else {   // nube: manchas suaves que laten en los dos colores
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.28 + J.tb * 0.6, rr = f.r * (0.45 + 0.08 * Math.sin(J.tb * 3 + i));
        ctx.globalAlpha = 0.22 * vida; ctx.fillStyle = i % 2 ? f.cb : f.ca;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * f.r * 0.45, Math.sin(a) * f.r * 0.32 - 8, rr, rr * 0.7, 0, 0, 6.28); ctx.fill();
      }
      ctx.globalAlpha = 0.5 * vida; ctx.strokeStyle = f.ca; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -4, f.r, f.r * 0.72, 0, 0, 6.28); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
