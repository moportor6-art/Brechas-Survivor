'use strict';
// ─── Armas nuevas (v0.15): charco, látigo, hacha, rayos al azar, drenar, granada, trampa y haz ───
// usarHabilidades() (juego.js) llama a ARMAS[d.tipo] cuando el tipo no es de los de siempre; lo que dura en el suelo
// (charcos, púas, haces) vive en J.zonas y se mueve en armasPaso() y se dibuja en dibujarZonas().
const dur = (d, ex) => (d.dur || 1) * (1 + nObj('vela') * OBJETOS.vela.val + ((PERSONAJES[J.pj] || {}).durX || 0) + exDur()) * (ex.dur || 1);
const ARMAS = {
  charco(id, H, d, n, dano, area, ex, p) {   // agua bendita: frascos a enemigos al azar de la pantalla
    const vivos = enPantallaVivos(), r = valorHab(id, 'radio') * area;
    for (let i = 0; i < n; i++) {
      const e = vivos.length ? vivos[Math.floor(Math.random() * vivos.length)] : null;
      const x = e ? e.x : p.x + azar(-90, 90), y = e ? e.y : p.y + azar(-70, 70);
      if (d.elem === 'luz') pfxVuelo('frasco_santo', p.x, p.y - 20, x, y, 0.3 + i * 0.12);   // el frasco vuela en arco (pixelfx)
      J.retrasos.push({ t: 0.3 + i * 0.12, fn: () => { if (d.elem === 'luz') pfx('agua_santa', x, y, { siempre: true, s: r / 45 }); vfx(d.elem === 'veneno' ? 'poison_impact_01' : 'light_impact_01', x, y - 8, 0.8); if (d.elem === 'veneno') golpearEntorno(x, y, r, 'veneno', 0.3); J.zonas.push({ tipo: 'charco', id, x, y, r, dano, elem: d.elem, v: dur(d, ex), tick: 0, sigue: ex.sigue ? p : null, ox: x - p.x, oy: y - p.y }); } });
    }
  },
  latigo(id, H, d, n, dano, area, ex, p) {   // horizontal, al frente y (desde nivel 2) atrás
    const largo = valorHab(id, 'largo') * area * (ex.largo || 1), o = apuntar(p, largo + 40), lado = o ? (o.x < p.x ? -1 : 1) : (p.fx < 0 ? -1 : 1);   // del lado del enemigo
    for (let k = 0; k < n; k++) {
      const s = k === 0 ? lado : -lado;
      J.retrasos.push({ t: k * 0.15, fn: () => {
        const cx = p.x + s * largo / 2, cy = p.y - 20;
        vfx('dark_slash_01', cx, cy, largo / 80, { rot: s < 0 ? Math.PI : 0 });
        J.marcas.push({ tipo: 'latigo', x: p.x + s * 8, y: cy, x2: p.x + s * largo, y2: cy + 4, color: '#b3243a', v: 0.18, max: 0.18 });
        let golpes = 0;
        for (const e of J.enem) if (!e.muerto && !e.brasero && (e.x - p.x) * s > 0 && Math.abs(e.x - p.x) < largo + e.radio && Math.abs(e.y - 14 - cy) < 22 + e.radio) { golpear(e, dano, d.elem, id); golpes++; }
        if (ex.cura && golpes) curar(Math.min(4, golpes * 0.5));
      } });
    }
  },
  hacha(id, H, d, n, dano, area, ex, p) {   // arco con gravedad: sube y cae atravesando
    for (let i = 0; i < n; i++) {
      const o = apuntar(p, 320), lado = o ? Math.sign(o.x - p.x) || 1 : (p.fx || 0), vx = (i % 2 ? -1 : 1) * azar(40, 110) + lado * 60;   // se inclinan hacia los enemigos
      J.proy.push({ id, x: p.x, y: p.y - 24, vx, vy: azar(-360, -300), grav: 720, v: 1.7, dano, elem: d.elem, perfora: 99, tam: (ex.grande ? 9 : 6) * Math.sqrt(area), radio: 0, tocados: new Set(), hacha: true, giro: (vx > 0 ? 1 : -1) * 14 });
    }
  },
  golpe(id, H, d, n, dano, area, ex, p) {   // armas de clase: golpe de zona en ti, en el más cercano o al azar
    const r = valorHab(id, 'radio') * area * (ex.radio || 1), centros = [];
    if (d.blanco === 'yo') centros.push(p);
    else {
      const vivos = d.blanco === 'cercano' ? J.enem.filter(e => !e.muerto && !e.brasero && Math.hypot(e.x - p.x, e.y - p.y) < 320).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)) : enPantallaVivos();
      for (let i = 0; i < n && vivos.length; i++) centros.push(d.blanco === 'cercano' ? vivos.shift() : vivos.splice(Math.floor(Math.random() * vivos.length), 1)[0]);
      if (!centros.length) { H.t = 0.25; return; }
    }
    const una = () => { for (const c of centros) {
      const x = c.x, y = c.y;
      if (d.vfxG) vfx(d.vfxG, x, y + (d.blanco === 'yo' ? 0 : 4), r / (d.blanco === 'yo' ? 70 : 40));
      if (d.marca) J.marcas.push({ tipo: d.marca, x, y: y + 2, r, n: 4, v: d.marcaDur || 0.5, max: d.marcaDur || 0.5 });
      if (d.entorno) golpearEntorno(x, y, r, d.elem, d.entorno);
      if (d.blanco === 'yo') { if (!pfxListo(PFX_LANZAR[id])) J.marcas.push({ tipo: 'onda', x, y: y - 6, r, color: d.colorOnda || ELEMENTOS[d.elem].color, v: 0.4, max: 0.4 }); particulas(x, y - 6, ELEMENTOS[d.elem].color, 10, r * 1.4); }
      cerca(x, y - 10, r, e => { golpear(e, dano, d.elem, id); if (e.jefe) return;
        if (d.aturde) e.aturdido = Math.max(e.aturdido || 0, d.aturde * (ex.aturde || 1));
        if (d.lento) e.lento = Math.max(e.lento || 0, d.lento * (ex.lento || 1));
        if (d.empuja) empujar(e, d.empuja); });
    } };
    una(); if (ex.repite) for (let k = 1; k < ex.repite; k++) J.retrasos.push({ t: k * 0.35, fn: una });
    if (d.esquiva) p.inv = Math.max(p.inv, d.esquiva * (ex.esquiva || 1));
    if (d.buffMinion && J.guardian) { J.guardian.bendito = 4 * (ex.buff || 1); texto(J.guardian.x, J.guardian.y - 50, '¡Bendito!', '#ffe27a'); }
    if (d.curaPct) { curar(p.vidaMax * d.curaPct * (ex.cura || 1)); texto(p.x, p.y - 50, d.buffMinion ? '✚' : '♪', d.buffMinion ? '#ffe27a' : '#9fe0ff'); }
  },
  linea(id, H, d, n, dano, area, ex, p) {   // estocada / disparo perforante: atraviesa en línea al más cercano
    const obj = apuntar(p, 340); if (!obj) { H.t = 0.2; return; }
    const largo = valorHab(id, 'largo') * area * (ex.largo || 1), a0 = Math.atan2(obj.y - p.y, obj.x - p.x);
    const tiro = () => { for (const a of ex.abanico ? [a0 - 0.25, a0, a0 + 0.25] : [a0]) {
      const x2 = p.x + Math.cos(a) * largo, y2 = p.y - 18 + Math.sin(a) * largo;
      if (id === 'disparo_perforante' && pfxListo('haz_oro')) pfxRayoUna('haz_oro', p.x, p.y - 18, a, largo, 0.55, 0.25);   // flecha de luz (pixelfx)
      else if (!(id === 'estocada' && pfxListo('estoque'))) J.marcas.push({ tipo: 'lanza', x: p.x, y: p.y - 18, x2, y2, color: d.colorLinea, v: 0.22, max: 0.22 });
      vfx(E2K[d.elem] + '_slash_01' in VFX_IDX ? E2K[d.elem] + '_slash_01' : 'wind_slash_01', p.x + Math.cos(a) * 30, p.y - 18 + Math.sin(a) * 30, 0.7, { rot: a });
      for (const e of J.enem) { if (e.muerto || e.brasero) continue; const t = (e.x - p.x) * Math.cos(a) + (e.y - p.y) * Math.sin(a);
        if (t > 0 && t < largo && Math.abs(-(e.x - p.x) * Math.sin(a) + (e.y - p.y) * Math.cos(a)) < d.ancho + e.radio) golpear(e, dano, d.elem, id); }
    } };
    tiro(); if (ex.repite) for (let k = 1; k < ex.repite; k++) J.retrasos.push({ t: k * 0.12, fn: tiro });
  },
  cruzado(id, H, d, n, dano, area, ex, p) {   // filo cruzado: dos cortes en X sobre el más cercano
    const r = valorHab(id, 'radio') * area * (ex.radio || 1);
    const vivos = J.enem.filter(e => !e.muerto && !e.brasero && Math.hypot(e.x - p.x, e.y - p.y) < 260).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, n);
    if (!vivos.length) { H.t = 0.25; return; }
    for (const e of vivos) {
      for (const a of [0.785, 2.356]) J.marcas.push({ tipo: 'tajo', x: e.x - Math.cos(a) * r * 0.5, y: e.y - 18 - Math.sin(a) * r * 0.5, r: r * 0.9, a, color: '#e8f0ff', v: 0.22, max: 0.22 });
      vfx('wind_slash_01', e.x, e.y - 18, r / 50, { rot: 0.785 });
      cerca(e.x, e.y - 10, r, o => golpear(o, dano, d.elem, id));
    }
  },
  cono(id, H, d, n, dano, area, ex, p) {   // embestida: golpe en cono hacia delante que lanza lejos
    const r = valorHab(id, 'radio') * area * (ex.radio || 1), o = apuntar(p, r * 1.8), a0 = o ? Math.atan2(o.y - p.y, o.x - p.x) : Math.atan2(p.fy, p.fx);
    if (d.marcaCono || !pfxListo(PFX_LANZAR[id])) J.marcas.push(d.marcaCono ? { tipo: d.marcaCono, x: p.x, y: p.y - 18, r, a: a0, v: 0.3, max: 0.3 } : { tipo: 'tajo', x: p.x, y: p.y - 12, r, a: a0, color: '#e8c890', v: 0.3, max: 0.3 });
    particulas(p.x + Math.cos(a0) * r * 0.5, p.y + Math.sin(a0) * r * 0.5, '#a08868', 14, r * 1.6); if (d.elem === 'roca') golpearEntorno(p.x + Math.cos(a0) * r * 0.6, p.y + Math.sin(a0) * r * 0.6, r * 0.6, 'roca', 1); cam.temblor = Math.max(cam.temblor, 0.1);
    cerca(p.x, p.y - 10, r, e => { const da = Math.abs(((Math.atan2(e.y - p.y, e.x - p.x) - a0 + 9.42) % 6.28) - 3.14);
      if (da < 0.9) { golpear(e, dano, d.elem, id); if (!e.jefe) { empujar(e, 40); if (ex.aturde) e.aturdido = Math.max(e.aturdido || 0, ex.aturde); } } });
  },
  totem(id, H, d, n, dano, area, ex, p) {   // tótem del chamán: se clava a tu lado y lanza rayos
    const a = Math.random() * 6.28;
    J.zonas.push({ tipo: 'totem', id, x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 20, r: valorHab(id, 'radio') * area, dano, elem: d.elem, v: dur(d, ex), v0: dur(d, ex), tick: 0.3, doble: !!ex.doble });
    vfx('thunder_strike_01', p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 20, 0.6); particulas(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 20, '#a08868', 8, 60);
  },
  rayo_azar(id, H, d, n, dano, area, ex, p) {   // anillo del relámpago
    const vivos = enPantallaVivos(), r = valorHab(id, 'radio') * area * (ex.radio || 1);
    for (let i = 0; i < n && vivos.length; i++) {
      const e = vivos.splice(Math.floor(Math.random() * vivos.length), 1)[0];
      vfx('thunder_strike_02', e.x, e.y + 4, 0.7 * (r / 30)); cam.temblor = Math.max(cam.temblor, 0.06); golpearEntorno(e.x, e.y, r * 0.8, 'rayo', 0.7);
      cerca(e.x, e.y, r, o => golpear(o, dano, d.elem, id));
    }
  },
  drenar(id, H, d, n, dano, area, ex, p) {   // colmillos: mordisco con cura
    const vivos = J.enem.filter(e => !e.muerto && !e.brasero && Math.hypot(e.x - p.x, e.y - p.y) < 160 * area).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    for (const e of vivos.slice(0, n)) {
      if (!pfxListo('drenar')) J.marcas.push({ tipo: 'linea', x: p.x, y: p.y - 18, x2: e.x, y2: e.y - 16, color: '#9a1a2a', v: 0.35, max: 0.35 });
      J.marcas.push({ tipo: 'mordisco', x: e.x, y: e.y - 20, v: 0.35, max: 0.35 }); golpear(e, dano, d.elem, id); curar(dano * 0.06 * (ex.cura || 1));
    }
    if (!vivos.length) H.t = 0.25;
  },
  granada(id, H, d, n, dano, area, ex, p) {   // frasco que cae donde está el enemigo y estalla
    const vivos = enPantallaVivos(), r = valorHab(id, 'radio') * area;
    for (let i = 0; i < n; i++) {
      const e = vivos.length ? vivos[Math.floor(Math.random() * vivos.length)] : null;
      const x = e ? e.x + azar(-10, 10) : p.x + azar(-120, 120), y = e ? e.y + azar(-10, 10) : p.y + azar(-80, 80);
      J.marcas.push({ tipo: 'zona', x, y, r, color: '#ff8a2e', v: 0.55, max: 0.55 });
      for (let k = 0; k < (ex.repite || 1); k++) J.retrasos.push({ t: 0.55 + k * 0.3, fn: () => {
        vfx('fire_impact_03', x, y - 12, r / 42); sonar('op_boom', { vol: 0.3, min: 70 }); particulas(x, y - 6, '#ff8a2e', 6, 120); golpearEntorno(x, y, r, 'fuego', 1);
        cerca(x, y, r, o => golpear(o, dano, d.elem, id));
      } });
    }
  },
  trampa(id, H, d, n, dano, area, ex, p) {   // púas que quedan donde pasaste
    J.zonas.push({ tipo: 'puas', id, x: p.x, y: p.y + 2, r: valorHab(id, 'radio') * area * (ex.radio || 1), dano, elem: d.elem, v: dur(d, ex), tick: 0, semilla: Math.random() * 1e4 });
    if (J.zonas.length > 60) J.zonas.shift();
  },
  haz(id, H, d, n, dano, area, ex, p) {   // rayo lunar que gira
    const [hx, hy] = dirApunte(p, 300);
    J.zonas.push({ tipo: 'haz', id, sigue: p, a: Math.atan2(hy, hx), largo: valorHab(id, 'largo') * area * (ex.largo || 1), dano, elem: d.elem, v: dur(d, ex), v0: dur(d, ex), tick: 0, doble: !!ex.doble });
    vfx('light_charge_01', 0, 0, 0.8, { sigue: p, dy: -18 });
  },
};
function armasPaso(dt) {
  if (!J.zonas || !J.zonas.length) return;
  for (const z of J.zonas) {
    z.v -= dt; z.tick -= dt;
    if (z.sigue && z.tipo === 'charco') { z.x = z.sigue.x + z.ox * 0.4; z.y = z.sigue.y + z.oy * 0.4; }
    if (z.tick > 0) continue;
    if (z.tipo === 'charco') { z.tick = 0.3; cerca(z.x, z.y, z.r, e => golpear(e, z.dano, z.elem, z.id, { sinEfecto: true })); }
    else if (z.tipo === 'totem') {
      z.tick = 0.65; const vivos = J.enem.filter(e => !e.muerto && !e.brasero && Math.hypot(e.x - z.x, e.y - z.y) < z.r).sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y)).slice(0, z.doble ? 2 : 1);
      for (const e of vivos) { rayoVisual({ x: z.x, y: z.y - 44 }, e, '#9fd8ff'); vfx('thunder_impact_01', e.x, e.y - 14, 0.6); golpear(e, z.dano, z.elem, z.id); }
    }
    else if (z.tipo === 'puas') { z.tick = 0.35; cerca(z.x, z.y, z.r, e => { golpear(e, z.dano, z.elem, z.id, { sinEfecto: true }); e.lento = Math.max(e.lento || 0, 0.5); }); }
    else if (z.tipo === 'haz') {
      z.tick = 0.12; z.a += 0.12 * 3.4;
      const p = z.sigue, golpe = a => { const fx = Math.cos(a), fy = Math.sin(a);
        for (const e of J.enem) { if (e.muerto || e.brasero) continue; const t = Math.max(0, Math.min(z.largo, (e.x - p.x) * fx + (e.y - p.y) * fy));
          if (Math.hypot(p.x + fx * t - e.x, p.y + fy * t - e.y) < 12 + e.radio) golpear(e, z.dano, z.elem, z.id, { sinEfecto: true }); } };
      golpe(z.a); if (z.doble) golpe(z.a + Math.PI);
    }
  }
  J.zonas = J.zonas.filter(z => z.v > 0);
}
// charcos y púas en el suelo (antes que los personajes); los haces se dibujan con los efectos
function dibujarZonas(suelo) {
  if (!J.zonas) return;
  for (const z of J.zonas) {
    if (suelo && z.tipo === 'charco') {
      const a = Math.min(1, z.v * 2) * (0.55 + Math.sin(J.tb * 9 + z.x) * 0.1);
      const cz = z.elem === 'luz' ? '#ffe27a' : ELEMENTOS[z.elem].color;   // agua bendita dorada, ácido verde…
      if (z.elem === 'luz' && pfxListo('charco_santo')) {   // charco consagrado: ondas doradas (pixelfx); la evolución, con su fuente
        ctx.imageSmoothingEnabled = true; ctx.globalAlpha = Math.min(1, z.v * 2) * 0.4; ctx.drawImage(brillo(cz), z.x - z.r, z.y - z.r * 0.55, z.r * 2, z.r * 1.1); ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = Math.min(1, z.v * 2); pfxBucle('charco_santo', z.x, z.y + 4, 0, z.x * 0.01, z.r / 58);
        if (z.sigue) pfxBucle('fuente', z.x, z.y + 6, 0, z.y * 0.01, 0.9); ctx.globalAlpha = 1;
      } else {
      ctx.imageSmoothingEnabled = true; ctx.globalAlpha = a; ctx.drawImage(brillo(cz), z.x - z.r, z.y - z.r * 0.55, z.r * 2, z.r * 1.1); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
      }
      if (Math.random() < 0.25) particulas(z.x + azar(-z.r, z.r) * 0.7, z.y + azar(-z.r, z.r) * 0.35, z.elem === 'luz' ? '#fff2a8' : cz, 1, 25);
    } else if (suelo && z.tipo === 'puas') {
      ctx.globalAlpha = Math.min(1, z.v * 2); let s = z.semilla;
      for (let i = 0; i < 9; i++) {   // púas: triangulitos grises con punta clara
        s = (s * 16807) % 2147483647; const px = z.x + ((s % 1000) / 1000 - 0.5) * z.r * 1.6; s = (s * 16807) % 2147483647; const py = z.y + ((s % 1000) / 1000 - 0.5) * z.r * 0.8;
        ctx.fillStyle = '#3a3438'; ctx.beginPath(); ctx.moveTo(px - 3, py); ctx.lineTo(px, py - 7); ctx.lineTo(px + 3, py); ctx.fill();
        ctx.fillStyle = '#c8c0b0'; ctx.fillRect(px - 0.5, py - 7, 1, 2);
      }
      ctx.globalAlpha = 1;
    } else if (!suelo && z.tipo === 'totem') {   // poste tallado con cara, plumas y chispas arriba
      const sube = Math.min(1, (z.v0 - z.v) * 5), h = 46 * sube, x = z.x, y = z.y;
      ctx.globalAlpha = Math.min(1, z.v * 2);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 9, 3, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#1a1424'; ctx.fillRect(x - 6, y - h - 1, 12, h + 1);
      ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 5, y - h, 10, h); ctx.fillStyle = '#a0784a'; ctx.fillRect(x - 5, y - h, 3, h);
      if (h > 30) { ctx.fillStyle = '#1a1424'; ctx.fillRect(x - 3, y - h + 8, 2, 2); ctx.fillRect(x + 1, y - h + 8, 2, 2); ctx.fillRect(x - 2, y - h + 14, 4, 1);
        ctx.fillStyle = '#c03030'; ctx.fillRect(x - 5, y - h + 20, 10, 2); ctx.fillStyle = '#e0b030'; ctx.fillRect(x - 9, y - h + 2, 4, 2); ctx.fillRect(x + 5, y - h + 2, 4, 2);
        ctx.fillStyle = '#58a0e0'; ctx.fillRect(x - 10, y - h + 4, 2, 6); ctx.fillRect(x + 8, y - h + 4, 2, 6);
        if (Math.random() < 0.4) particulas(x + azar(-4, 4), y - h - 2, '#9fd8ff', 1, 30); }
      ctx.globalAlpha = 1;
    } else if (!suelo && z.tipo === 'haz') {
      const p = z.sigue, a0 = Math.min(1, z.v * 3, (z.v0 - z.v) * 6);
      for (const a of z.doble ? [z.a, z.a + Math.PI] : [z.a]) {
        if (pfxRayo('haz_lunar', p.x, p.y - 18, a, z.largo, 1, J.tb, a0)) continue;   // rayo lunar (pixelfx)
        const x2 = p.x + Math.cos(a) * z.largo, y2 = p.y - 18 + Math.sin(a) * z.largo;
        ctx.globalAlpha = a0 * 0.45; ctx.strokeStyle = '#b8ccff'; ctx.lineWidth = 12;   // luz de luna: blanca azulada ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 18); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.globalAlpha = a0; ctx.strokeStyle = '#f4f8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y - 18); ctx.lineTo(x2, y2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
}
// ─── v0.37: proyectiles en pixel art (tools/proyectiles.py + PixelHand, assets/proy). Si la imagen no cargó, queda el dibujo de antes ───
const IMG_PROY = {};
function spr(n, x, y, a = 0, cuadro = 0, s = 1, voltear = false) {
  const im = IMG_PROY[n] || (IMG_PROY[n] = Object.assign(new Image(), { src: 'assets/proy/' + n + '.png' }));
  if (!im.complete || !im.naturalWidth) return false;
  const l = im.naturalHeight, nc = Math.max(1, Math.round(im.naturalWidth / l)), c = Math.floor(cuadro) % nc;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); if (voltear && Math.cos(a) < 0) ctx.scale(1, -1);
  ctx.drawImage(im, c * l, 0, l, l, -l * s / 2, -l * s / 2, l * s, l * s); ctx.restore(); return true;
}
// hacha y cruz (antes dibujadas en código; ahora sprite, y el código queda de respaldo)
function dibujarHacha(q) {
  if (spr('hacha', q.x, q.y, J.tb * q.giro, 0, 1.4 * q.tam / 6)) return;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(J.tb * q.giro); const s = q.tam / 6 * ESC_ARMA;
  ctx.fillStyle = '#1a1424'; ctx.fillRect(-1.6 * s, -7.6 * s, 3.2 * s, 15.2 * s);
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(-1 * s, -7 * s, 2 * s, 14 * s);
  ctx.fillStyle = '#9aa0a8'; ctx.beginPath(); ctx.moveTo(1 * s, -7 * s); ctx.quadraticCurveTo(9 * s, -5 * s, 7 * s, 2 * s); ctx.lineTo(1 * s, -1 * s); ctx.fill();
  ctx.fillStyle = '#e8ecf0'; ctx.fillRect(6 * s, -3 * s, 1.2 * s, 4 * s);
  ctx.restore();
}
function dibujarCruz(q) {
  if (spr('cruz', q.x, q.y, J.tb * 12, 0, 1.5)) return;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(J.tb * 12); ctx.scale(ESC_ARMA, ESC_ARMA);
  ctx.fillStyle = '#1a1424'; ctx.fillRect(-2.5, -8, 5, 16); ctx.fillRect(-6, -3.5, 12, 5);
  ctx.fillStyle = '#e8ecf4'; ctx.fillRect(-1.5, -7, 3, 14); ctx.fillRect(-5, -2.5, 10, 3);
  ctx.fillStyle = '#ffe27a'; ctx.fillRect(-0.5, -1.5, 1, 1);
  ctx.restore();
}

const BUSCA_VIS = new Set(['murcielagos', 'enjambre', 'halcon']);
// murciélagos (hoja del monstruo, chiquita), avispas (a mano) y el halcón (cuervo dorado): antes eran bolitas de color
function dibujarBuscador(q) {
  const a = Math.atan2(q.vy, q.vx);
  if (q.id === 'halcon' && pfxBucle('halcon', q.x, q.y, 0, q.tam, 1, q.vx < 0)) return;
  if (q.id === 'murcielagos' && pfxBucle('murcielago', q.x, q.y, 0, q.tam, 0.8, q.vx < 0)) return;
  if (q.id === 'halcon') return dibujarHalcon(q);
  if (q.id === 'murcielagos') { dibujarPJ('m_murcielago', q.x, q.y + 12, Math.abs(q.vx) > Math.abs(q.vy) ? (q.vx > 0 ? 'der' : 'izq') : q.vy > 0 ? 'abajo' : 'arriba', 1 + Math.floor(J.tb * 12 + q.tam) % 4, 1.25); return; }
  if (spr('avispa', q.x, q.y, a, J.tb * 30 + q.tam, 1.15, true)) return;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a); ctx.scale(1.7, 1.7);
  const ala = Math.sin(J.tb * 60) * 2;
  ctx.fillStyle = 'rgba(230,240,255,.8)'; ctx.beginPath(); ctx.ellipse(-1, -3 - ala * 0.5, 3, 2 + ala * 0.3, 0, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#1a1424'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.6, 0, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#e8b828'; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.8, 0, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#1a1424'; ctx.fillRect(-2.5, -2.8, 1.4, 5.6); ctx.fillRect(0.5, -2.8, 1.4, 5.6);
  ctx.fillStyle = '#58b030'; ctx.fillRect(-7, -0.5, 2, 1);
  ctx.restore();
}
function dibujarEscudoArma(q) {   // escudo de la Caballera girando: plata con cruz dorada
  if (spr('escudo', q.x, q.y, J.tb * 10, 0, 1.5)) return;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(J.tb * 10); ctx.scale(ESC_ARMA, ESC_ARMA);
  ctx.fillStyle = '#1a1424'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7, -5); ctx.lineTo(6, 3); ctx.lineTo(0, 9); ctx.lineTo(-6, 3); ctx.lineTo(-7, -5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8ccd8'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(6, -4.5); ctx.lineTo(5, 2.5); ctx.lineTo(0, 7.5); ctx.lineTo(-5, 2.5); ctx.lineTo(-6, -4.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(-0.8, -5, 1.6, 10); ctx.fillRect(-3.5, -1.5, 7, 1.6);
  ctx.restore();
}

// ─── v0.30: cada arma se ve como lo que dice su nombre ───
// Marcas de dibujo propias (dibujo.js → marca() las llama por tipo). f va de 1 (recién puesta) a 0 (se acaba).
const MARCAS_EXTRA = {
  meteoro(k, f) {   // roca ardiente que cae en diagonal con estela; la explosión la pone el golpe al llegar
    const t = Math.min(1, (1 - f) * 1.05), sx = k.x - 110, sy = k.y - 240, x = sx + (k.x - sx) * t, y = sy + (k.y - 8 - sy) * t;
    ctx.globalAlpha = 0.35 * t; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(k.x, k.y, 6 + 10 * t, 3 + 4 * t, 0, 0, 6.28); ctx.fill();   // sombra que crece
    const g = ctx.createLinearGradient(x, y, x - 55, y - 120); g.addColorStop(0, 'rgba(255,170,60,.9)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 55, y - 120); ctx.stroke();
    if (spr('meteoro', x, y, 1.14, J.tb * 12, 1.3)) return;
    ctx.fillStyle = '#ffb040'; ctx.beginPath(); ctx.arc(x, y, 13, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#5a3020'; ctx.beginPath(); ctx.arc(x + 1.5, y + 1.5, 10, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#ff7a2a'; ctx.fillRect(x - 3, y - 2, 3, 3); ctx.fillRect(x + 3, y + 3, 3, 3); ctx.fillRect(x - 1, y + 5, 2, 2);
  },
  rocas(k, f) {   // picos de piedra que brotan del suelo y se desmoronan
    if (pfxListo('espiga')) { if (!k.pfx) { k.pfx = 1; pfx('espiga', k.x, k.y, { siempre: true, s: Math.max(0.7, (k.r || 40) / 50) }); } return; }   // púas de tierra (pixelfx)
    const sube = Math.min(1, (1 - f) * 6), cae = f < 0.35 ? f / 0.35 : 1;
    ctx.globalAlpha = cae;
    for (let i = 0; i < (k.n || 4); i++) {
      const dx = (i - ((k.n || 4) - 1) / 2) * k.r * 0.42, h = k.r * (0.9 + 0.35 * ((i * 7) % 3)) * sube, w = k.r * 0.24, x = k.x + dx, y = k.y + (i % 2) * 4;
      ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.moveTo(x - w - 1.5, y + 1); ctx.lineTo(x + w * 0.2, y - h - 2); ctx.lineTo(x + w + 1.5, y + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5e5448'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w * 0.2, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#857a68'; ctx.beginPath(); ctx.moveTo(x - w * 0.6, y); ctx.lineTo(x + w * 0.2, y - h); ctx.lineTo(x - w * 0.1, y); ctx.closePath(); ctx.fill();
    }
  },
  giro(k, f) {   // torbellino: el hacha da la vuelta completa alrededor del bárbaro
    if (pfxListo('giro')) return;   // el giro lo dibuja pixelfx (pfxLanzar)
    const p = J.p, t = Math.min(1, (1 - f) * 1.6), a1 = k.a, a2 = a1 + 6.28 * t, cx = p.x, cy = p.y - 12;
    ctx.globalAlpha = 0.45 * Math.min(1, f * 2); ctx.fillStyle = '#e8dcc8'; ctx.beginPath(); ctx.arc(cx, cy, k.r, a1, a2); ctx.arc(cx, cy, k.r * 0.62, a2, a1, true); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.min(1, f * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, k.r, a1, a2); ctx.stroke();
    if (spr('hacha', cx + Math.cos(a2) * k.r * 0.8, cy + Math.sin(a2) * k.r * 0.8, a2 + 2.4, 0, 1.4)) return;
    ctx.save(); ctx.translate(cx + Math.cos(a2) * k.r * 0.8, cy + Math.sin(a2) * k.r * 0.8); ctx.rotate(a2 + 1.57); ctx.scale(1.6, 1.6);   // la hoja del hacha en la punta
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(-1, -2, 2, 10); ctx.fillStyle = '#c8ccd4'; ctx.beginPath(); ctx.moveTo(1, -2); ctx.quadraticCurveTo(8, 0, 6, 7); ctx.lineTo(1, 4); ctx.fill(); ctx.restore();
  },
  liana(k, f) {   // enredadera: liana verde que ondula con hojitas
    if (pfxListo('liana')) { if (!k.pfx) { k.pfx = 1; pfx('liana', k.x, k.y + 8, { siempre: true, voltear: k.x2 < k.x }); } return; }   // látigo de liana (pixelfx)
    const dx = k.x2 - k.x, dy = k.y2 - k.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, t = Math.min(1, (1 - f) * 4);
    const punto = s => { const w = Math.sin(s * 10 + k.x) * 6 * (1 - s * 0.5); return [k.x + dx * s * t + nx * w, k.y + dy * s * t + ny * w]; };
    ctx.globalAlpha = Math.min(1, f * 2); ctx.lineCap = 'round';
    for (const [c, w] of [['#1f4a1a', 5], ['#3a8a3a', 3], ['#7fd36b', 1]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= 12; i++) { const [x, y] = punto(i / 12); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.fillStyle = '#5fd36b'; for (let i = 2; i < 12; i += 3) { const [x, y] = punto(i / 12); ctx.beginPath(); ctx.ellipse(x + 3, y - 2, 3.5, 1.8, 0.6, 0, 6.28); ctx.fill(); }
  },
  mordisco(k, f) {   // colmillos que se cierran sobre el enemigo
    if (pfxListo('drenar')) return;   // robo de vida de pixelfx (pfxLanzar)
    const c = Math.min(1, (1 - f) * 4), g = 12 * (1 - c), x = k.x, y = k.y;
    ctx.globalAlpha = Math.min(1, f * 2.5);
    for (const s of [-1, 1]) for (const ox of [-5, 5]) {   // arriba y abajo
      ctx.fillStyle = '#1a1424'; ctx.beginPath(); ctx.moveTo(x + ox - 4, y + s * (g + 8)); ctx.lineTo(x + ox + 4, y + s * (g + 8)); ctx.lineTo(x + ox, y + s * (g - 2)); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f0ece4'; ctx.beginPath(); ctx.moveTo(x + ox - 3, y + s * (g + 7)); ctx.lineTo(x + ox + 3, y + s * (g + 7)); ctx.lineTo(x + ox, y + s * (g - 1)); ctx.closePath(); ctx.fill();
    }
    if (c >= 1) { ctx.fillStyle = '#b01828'; ctx.fillRect(x - 6, y + 2, 2, 4); ctx.fillRect(x + 4, y + 3, 2, 5); }
  },
  martillo(k, f) {   // martillo de luz que cae del cielo y golpea
    const t = Math.min(1, (1 - f) * 3.5), y = k.y - 18 - 90 * (1 - t), x = k.x;
    ctx.globalAlpha = Math.min(1, f * 2.5);
    if (!spr('martillo', x, y - 10, -0.5 * (1 - t), 0, 1.7)) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 * (1 - t)); ctx.scale(2.8, 2.8);
    ctx.fillStyle = '#1a1424'; ctx.fillRect(-1.6, -14, 3.2, 15); ctx.fillRect(-8, -1, 16, 9);
    ctx.fillStyle = '#8a6a3a'; ctx.fillRect(-1, -13, 2, 13); ctx.fillStyle = '#e8d080'; ctx.fillRect(-7, 0, 14, 7); ctx.fillStyle = '#fff6c8'; ctx.fillRect(-7, 0, 14, 2);
    ctx.restore(); }
    if (t >= 1) { ctx.globalAlpha = f; ctx.strokeStyle = '#fff2a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, k.y, k.r * (1.3 - f * 0.5), k.r * 0.5 * (1.3 - f * 0.5), 0, 0, 6.28); ctx.stroke(); }
  },
  flechas(k, f) {   // flechas que caen del cielo en la zona y quedan clavadas
    ctx.globalAlpha = Math.min(1, f * 3);
    for (let i = 0; i < 5; i++) {
      const ox = Math.cos(i * 2.4 + k.x) * k.r * 0.7, oy = Math.sin(i * 2.4 + k.y) * k.r * 0.45, t = Math.min(1, (1 - f) * 4 - i * 0.12);
      if (t <= 0) continue;
      const x = k.x + ox + 30 * (1 - t), y = k.y + oy - 140 * (1 - t);
      if (spr('flecha', x, y, 1.85, 0, 1.1)) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(1.85); ctx.scale(1.4, 1.4);
      ctx.fillStyle = '#1a1424'; ctx.fillRect(-13, -1.6, 19, 3.2); ctx.fillStyle = '#7a5230'; ctx.fillRect(-12, -1, 18, 2);
      ctx.fillStyle = '#d9d9e0'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(5, -3); ctx.lineTo(5, 3); ctx.fill(); ctx.fillStyle = '#e8e2d0'; ctx.fillRect(-13, -3, 4, 2); ctx.fillRect(-13, 1, 4, 2);
      ctx.restore();
    }
  },
  aviso_linea(k, f) {   // aviso de ataque en línea: franja roja que parpadea
    ctx.globalAlpha = (0.25 + 0.35 * Math.abs(Math.sin(J.tb * 18))) * Math.min(1, f * 4); ctx.strokeStyle = k.color; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x2, k.y2); ctx.stroke();
  },
  punos(k, f) {   // ráfaga de puños: varios puños que salen hacia delante en abanico
    const t = 1 - f;
    for (let i = 0; i < 4; i++) {
      const a = k.a + (i - 1.5) * 0.28, d = k.r * (0.3 + 0.7 * Math.min(1, t * 3 - i * 0.25)); if (d <= k.r * 0.3) continue;
      const x = k.x + Math.cos(a) * d, y = k.y + Math.sin(a) * d * 0.8;
      ctx.globalAlpha = Math.min(1, f * 2.5) * 0.5; ctx.strokeStyle = '#ffe8c0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(k.x + Math.cos(a) * k.r * 0.25, k.y + Math.sin(a) * k.r * 0.2); ctx.lineTo(x, y); ctx.stroke();
      ctx.globalAlpha = Math.min(1, f * 2.5); if (spr('puno', x, y, a, 0, 1.1)) continue; ctx.fillStyle = '#1a1424'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#c88a5a'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#e8b088'; ctx.fillRect(x - 3, y - 4, 6, 2);
    }
  },
  humo(k, f) {   // bocanadas de humo gris verdoso que se abren
    const t = 1 - f;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.28 + k.x, d = k.r * (0.25 + 0.6 * t), rr = k.r * (0.25 + 0.25 * t);
      ctx.globalAlpha = 0.32 * Math.min(1, f * 2); ctx.fillStyle = i % 2 ? '#6a7a68' : '#8a9488';
      ctx.beginPath(); ctx.ellipse(k.x + Math.cos(a) * d, k.y - 8 + Math.sin(a) * d * 0.6, rr, rr * 0.7, 0, 0, 6.28); ctx.fill();
    }
  },
};
// Proyectiles con forma propia (en vez de la bolita del elemento)
const PROY_DIBUJO = {
  esquirla(q) { const a = Math.atan2(q.vy, q.vx); if (!pfxBucle('esquirla', q.x, q.y, a, q.tam)) spriteVfx('ice_impact_03', 0, q.x, q.y, 0.3, a); },   // lanza de hielo (pixelfx)
  bola_fuego(q) { const a = Math.atan2(q.vy, q.vx); if (!pfxBucle('bola_fuego', q.x, q.y, a, q.tam)) bola(q.x, q.y, 5, '#ff6a2a'); },   // bola de fuego con estela (pixelfx)
  calavera_aullante(q) {
    const a = Math.atan2(q.vy, q.vx);
    if (pfxBucle('calavera', q.x, q.y + 30, 0, q.tam, 1, q.vx < 0)) return;   // calavera en llamas de alma (pixelfx)
    if (spr('calavera', q.x, q.y, a, J.tb * 10 + q.tam, 1.15, true)) return; ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1.6, 1.6);
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#9a3ad8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 4, -Math.sin(a) * 4); ctx.lineTo(-Math.cos(a) * 14, -Math.sin(a) * 14); ctx.stroke(); ctx.globalAlpha = 1;   // estela
    ctx.fillStyle = '#1a1424'; ctx.beginPath(); ctx.arc(0, -1, 6.5, 0, 6.28); ctx.fill(); ctx.fillRect(-4.5, 2, 9, 5);
    ctx.fillStyle = '#e8e0cc'; ctx.beginPath(); ctx.arc(0, -1, 5.5, 0, 6.28); ctx.fill(); ctx.fillRect(-3.5, 2, 7, 4);
    ctx.fillStyle = '#1a1424'; ctx.fillRect(-3.5, -2.5, 2.5, 2.5); ctx.fillRect(1, -2.5, 2.5, 2.5); ctx.fillRect(-0.5, 1, 1, 1.5);
    ctx.fillStyle = '#c070ff'; ctx.fillRect(-3, -2, 1, 1); ctx.fillRect(1.5, -2, 1, 1);
    ctx.fillStyle = '#1a1424'; for (let x = -3; x <= 2; x += 2) ctx.fillRect(x, 4, 1, 2);
    ctx.restore();
  },
  huesos_rotos(q) {   // astilla de hueso girando (Osario)
    if (spr('hueso', q.x, q.y, J.tb * 16 + q.tam, 0, 1.15)) return;
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(J.tb * 16 + q.tam); ctx.scale(1.5, 1.5);
    ctx.fillStyle = '#1a1424'; ctx.fillRect(-5, -1.6, 10, 3.2); ctx.fillStyle = '#e8e0cc'; ctx.fillRect(-4.5, -1, 9, 2);
    ctx.beginPath(); ctx.arc(-4.5, -1, 1.6, 0, 6.28); ctx.arc(-4.5, 1, 1.6, 0, 6.28); ctx.arc(4.5, -1, 1.6, 0, 6.28); ctx.arc(4.5, 1, 1.6, 0, 6.28); ctx.fill();
    ctx.restore();
  },
  corte_viento(q) {   // media luna de viento que vuela (VFX de KanaWorks)
    const a = Math.atan2(q.vy, q.vx);
    if (spriteVfx('wind_slash_01', 10 + (Math.floor(J.tb * 15 + q.tam) % 8), q.x, q.y, 0.75, a)) return; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a);
    ctx.globalAlpha = 0.85; ctx.fillStyle = '#bff0ff'; ctx.beginPath(); ctx.arc(0, 0, 14, -1.3, 1.3); ctx.arc(-6, 0, 13, 1.2, -1.2, true); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 14, -1.3, 1.3); ctx.stroke();
    ctx.restore();
  },
  nota_cortante(q) {   // corchea brillante
    if (spr('nota', q.x, q.y, Math.sin(J.tb * 10 + q.tam) * 0.3, 0, 1.25)) return;
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.sin(J.tb * 10 + q.tam) * 0.3); ctx.scale(1.5, 1.5);
    ctx.fillStyle = '#1a1424'; ctx.beginPath(); ctx.ellipse(-2, 4, 4.5, 3.5, -0.4, 0, 6.28); ctx.fill(); ctx.fillRect(1, -9, 2.6, 13); ctx.fillRect(1, -9, 7, 3);
    ctx.fillStyle = '#b090ff'; ctx.beginPath(); ctx.ellipse(-2, 4, 3.5, 2.5, -0.4, 0, 6.28); ctx.fill(); ctx.fillRect(1.6, -8, 1.4, 12); ctx.fillRect(1.6, -8, 6, 1.6);
    ctx.fillStyle = '#ffe040'; ctx.fillRect(-3, 3, 1, 1);
    ctx.restore();
  },
};
function dibujarHalcon(q) {   // halcón en picada: alas que baten, pico amarillo
  const a = Math.atan2(q.vy, q.vx), ala = Math.sin(J.tb * 22 + q.tam) * 5;
  if (spr('halcon', q.x, q.y, a, J.tb * 14 + q.tam, 1.1, true)) return;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a); ctx.scale(1.5, 1.5);
  ctx.fillStyle = '#1a1424'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-1, -9 - ala); ctx.lineTo(3, 0); ctx.lineTo(-1, 9 + ala); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6a40'; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-1, -8 - ala); ctx.lineTo(2, 0); ctx.lineTo(-1, 8 + ala); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4028'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#e8d8b8'; ctx.beginPath(); ctx.ellipse(3, 0, 3, 2.2, 0, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#e0b030'; ctx.beginPath(); ctx.moveTo(6, -1); ctx.lineTo(9, 0); ctx.lineTo(6, 1.5); ctx.fill(); ctx.fillStyle = '#1a1424'; ctx.fillRect(4, -1.2, 1, 1);
  ctx.restore();
}
