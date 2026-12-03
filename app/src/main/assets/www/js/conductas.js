'use strict';
// ─── Conductas de los monstruos (v0.33) ───
// Cada tipo tiene algo propio. moverEnemigos() (juego.js) llama a CONDUCTA[tipo]: si devuelve true, la conducta ya movió
// al monstruo (se aleja, carga, se lanza…); si no, camina hacia ti como siempre. Lo que queda en el suelo (lava,
// escarcha, esporas, telarañas, semillas) son «peligros»: te dañan o te frenan si los pisas.
const PELIGROS = {
  lava: { color: '#ff6a2a', borde: '#ffb040', dano: 6, cada: 0.5 },
  hielo: { color: '#bfefff', borde: '#ffffff', lento: 0.6 },
  esporas: { color: '#8bbf4e', borde: '#c8f08a', dano: 3, cada: 0.6 },
  telarana: { color: '#e8e8f0', borde: '#ffffff', lento: 0.8 },
};
function peligro(tipo, x, y, r, t) { if (J.mundo === 'pradera' || J.mundo) (J.peligros = J.peligros || []).push({ tipo, x, y, r, t, max: t, tick: 0 }); if (J.peligros.length > 80) J.peligros.shift(); }
const lejos = (e, p, cerca, lejosD, dx, dy, l, dt, vel) => {   // mantenerse a distancia (para los que disparan)
  const v = vel || e.vel; if (l < cerca) { e.x -= dx / l * v * dt; e.y -= dy / l * v * dt; } else if (l > lejosD) { e.x += dx / l * v * dt; e.y += dy / l * v * dt; }
};
function balaEnemiga(e, a, vel, dano, color, elem, extra) { J.balas.push(Object.assign({ x: e.x, y: e.y - 20, vx: Math.cos(a) * vel, vy: Math.sin(a) * vel, v: 3, dano, color, elem }, extra || {})); }

const CONDUCTA = {
  esqueleto(e, p, dt, dx, dy, l) {   // los arqueros lanzan huesos desde lejos
    if (!e.arquero) return false;
    lejos(e, p, 130, 200, dx, dy, l, dt);
    if ((e.tiro = (e.tiro ?? 1.5) - dt) <= 0 && l < 280) { e.tiro = 2.4; balaEnemiga(e, Math.atan2(dy, dx), 170, e.dano * 0.8, '#e8e0cc', 'roca', { hueso: true }); }
    return true;
  },
  goblin(e, p, dt, dx, dy, l) {   // ladrón: va por las monedas del suelo y huye con ellas
    if (e.botin) { e.x -= dx / l * e.vel * 1.1 * dt; e.y -= dy / l * e.vel * 1.1 * dt; return true; }
    let m = null, d = 160; for (const c of J.monedas || []) { const q = Math.hypot(c.x - e.x, c.y - e.y); if (q < d) { d = q; m = c; } }
    if (!m) return false;
    const mx = m.x - e.x, my = m.y - e.y, ml = Math.hypot(mx, my) || 1; e.x += mx / ml * e.vel * dt; e.y += my / ml * e.vel * dt;
    if (ml < 12) { m.ok = true; e.botin = (e.botin || 0) + m.v; texto(e.x, e.y - 40, '¡Robo!', '#ffd84a'); J.monedas = J.monedas.filter(c => !c.ok); }
    return true;
  },
  lobo(e, p, dt) {   // manada: cuando uno aúlla, los cercanos aceleran
    if ((e.aullido = (e.aullido ?? azar(3, 8)) - dt) <= 0) {
      e.aullido = azar(7, 10); let n = 0; cerca(e.x, e.y, 200, o => { if (o.tipo === 'lobo') { o.rapidoT = 3; n++; } });
      if (n >= 2) { texto(e.x, e.y - 44, 'Auuuu', '#c8d6ff'); sonar('op_warn', { vol: 0.25, min: 600 }); }
    }
    return false;
  },
  fantasma(e, p, dt) {   // a ratos se vuelve intangible
    e.fasT = (e.fasT ?? azar(1, 4)) - dt;
    if (e.fasT <= 0) { if (e.intangible > 0) { e.intangible = 0; e.fasT = azar(3, 5); } else { e.intangible = 1.3; e.fasT = 1.3; } }
    if (e.intangible > 0) e.intangible -= dt;
    return false;
  },
  fatuo(e, p, dt, dx, dy, l) {   // kamikaze: se lanza y revienta cerca de ti
    if (e.lanzado === undefined && l < 130) { e.lanzado = 1.2; e.vx = dx / l * e.vel * 3.2; e.vy = dy / l * e.vel * 3.2; }
    if (e.lanzado !== undefined) {
      e.x += e.vx * dt; e.y += e.vy * dt; e.lanzado -= dt; if (Math.random() < 0.6) particulas(e.x, e.y - 14, '#ff8a2e', 1, 30);
      if (e.lanzado <= 0 || Math.hypot(p.x - e.x, p.y - e.y) < 24) explotarFatuo(e, p);
      return true;
    }
    return false;
  },
  escarcha(e, p, dt) { if ((e.rastro = (e.rastro ?? 1) - dt) <= 0) { e.rastro = 1.1; peligro('hielo', e.x, e.y, 26, 4); } return false; },
  magma(e, p, dt) { if ((e.rastro = (e.rastro ?? 1) - dt) <= 0) { e.rastro = 0.9; peligro('lava', e.x, e.y, 18, 3); } return false; },
  ojo(e, p, dt, dx, dy, l) {   // carga un láser en línea (aviso rojo) y dispara
    if (e.laser) {
      e.laser.t -= dt;
      if (e.laser.t <= 0) {
        const a = e.laser.a, L = 320, x2 = e.x + Math.cos(a) * L, y2 = e.y - 20 + Math.sin(a) * L;
        J.marcas.push({ tipo: 'lanza', x: e.x, y: e.y - 20, x2, y2, color: '#ff3a3a', v: 0.25, max: 0.25 }); sonar('op_laser', { vol: 0.3, min: 200 });
        const t = (p.x - e.x) * Math.cos(a) + (p.y - 18 - (e.y - 20)) * Math.sin(a), off = Math.abs(-(p.x - e.x) * Math.sin(a) + (p.y - 18 - (e.y - 20)) * Math.cos(a));
        if (t > 0 && t < L && off < 16) tocarJugador({ dano: e.dano * 1.6, jefe: true });
        e.laser = null; e.laserT = 4.5;
      }
      return true;
    }
    if ((e.laserT = (e.laserT ?? azar(2, 5)) - dt) <= 0 && l < 260) {
      const a = Math.atan2(p.y - e.y, p.x - e.x); e.laser = { t: 0.8, a };
      J.marcas.push({ tipo: 'aviso_linea', x: e.x, y: e.y - 20, x2: e.x + Math.cos(a) * 320, y2: e.y - 20 + Math.sin(a) * 320, color: '#ff3a3a', v: 0.8, max: 0.8 });
      return true;
    }
    lejos(e, p, 120, 190, dx, dy, l, dt); return true;
  },
  arana(e, p, dt, dx, dy, l) {   // escupe telarañas que frenan
    if ((e.tela = (e.tela ?? azar(1.5, 3.5)) - dt) <= 0 && l < 240) { e.tela = 3.5; balaEnemiga(e, Math.atan2(dy, dx), 150, e.dano * 0.4, '#e8e8f0', 'veneno', { lento: 1.5, telarana: true }); }
    return false;
  },
  cuervo(e, p, dt, dx, dy, l) {   // da vueltas y se lanza en picada
    if (e.picada > 0) { e.picada -= dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.picada <= 0) e.ronda = azar(1.5, 2.5); return true; }
    if ((e.ronda = (e.ronda ?? azar(1, 2.5)) - dt) <= 0 && l < 220) { e.picada = 0.6; e.vx = dx / l * 330; e.vy = dy / l * 330; texto(e.x, e.y - 36, '!', '#ff5a5a'); return true; }
    if (l < 140) { const a = Math.atan2(e.y - p.y, e.x - p.x) + dt * 2.2; e.x = p.x + Math.cos(a) * 120; e.y = p.y + Math.sin(a) * 90; return true; }
    return false;
  },
  cabeza(e, p, dt, dx, dy, l) {   // grita: una onda que te empuja
    if ((e.grito = (e.grito ?? azar(2, 4)) - dt) <= 0 && l < 150) {
      e.grito = 4.5; J.marcas.push({ tipo: 'onda', x: e.x, y: e.y - 10, r: 130, color: '#c8b0a0', v: 0.45, max: 0.45 }); sonar('shot_ghost', { vol: 0.35, min: 300 });
      if (l < 130) { p.x += dx / l * 55; p.y += dy / l * 55; enSuelo(p, 10); tocarJugador({ dano: e.dano * 0.5, jefe: true }); }
    }
    return false;
  },
  abominacion(e, p, dt) {   // pare larvas
    if ((e.parto = (e.parto ?? 4) - dt) <= 0 && J.enem.length < 250) { e.parto = 5.5; for (let i = 0; i < 2; i++) crearEnemigo('larva', e.x + azar(-20, 20), e.y + azar(-10, 10)); particulas(e.x, e.y - 10, '#a03a42', 8, 70); }
    return false;
  },
  vampiro(e, p, dt, dx, dy, l) {   // se teletransporta a tu lado
    if ((e.salto = (e.salto ?? azar(3, 6)) - dt) <= 0 && l > 110) {
      e.salto = azar(6, 8); vfx('dark_impact_01', e.x, e.y - 20, 0.7); const a = Math.random() * 6.28; e.x = p.x + Math.cos(a) * 60; e.y = p.y + Math.sin(a) * 45; enSuelo(e, 10);
      vfx('dark_impact_01', e.x, e.y - 20, 0.7); sonar('shot_dark', { vol: 0.3, min: 300 });
    }
    return false;
  },
  jabali(e, p, dt, dx, dy, l) {   // avisa y embiste en línea recta
    if (e.embiste) {
      e.embiste.t -= dt;
      if (e.embiste.aviso > 0) { e.embiste.aviso -= dt; return true; }
      e.x += e.embiste.vx * dt; e.y += e.embiste.vy * dt; if (Math.random() < 0.5) particulas(e.x, e.y, '#a08868', 1, 40);
      if (e.embiste.t <= 0) { e.embiste = null; e.embT = azar(3, 5); }
      return true;
    }
    if ((e.embT = (e.embT ?? azar(1, 3)) - dt) <= 0 && l < 200 && l > 50) {
      e.embiste = { aviso: 0.55, t: 1.2, vx: dx / l * 300, vy: dy / l * 300 };
      J.marcas.push({ tipo: 'aviso_linea', x: e.x, y: e.y - 10, x2: e.x + dx / l * 190, y2: e.y - 10 + dy / l * 190, color: '#ff8a3a', v: 0.55, max: 0.55 });
      return true;
    }
    return false;
  },
  lagarto(e, p, dt, dx, dy, l) {   // escupe veneno
    if ((e.escupe = (e.escupe ?? azar(1.5, 3)) - dt) <= 0 && l < 220) { e.escupe = 3; balaEnemiga(e, Math.atan2(dy, dx), 190, e.dano * 0.7, '#8be04e', 'veneno', { veneno: true }); }
    return false;
  },
  curandero(e, p, dt, dx, dy, l) {   // se queda atrás y cura a los monstruos cercanos: mátalo primero
    lejos(e, p, 170, 230, dx, dy, l, dt);
    if ((e.cura = (e.cura ?? 1.5) - dt) <= 0) {
      e.cura = 2.4; let n = 0;
      cerca(e.x, e.y, 140, o => { if (o === e || o.muerto || o.brasero || o.vida >= o.vidaMax) return; const c = o.vidaMax * (o.jefe ? 0.03 : 0.2); o.vida = Math.min(o.vidaMax, o.vida + c); n++;
        J.marcas.push({ tipo: 'linea', x: e.x, y: e.y - 30, x2: o.x, y2: o.y - 20, color: '#6cff8f', v: 0.35, max: 0.35 }); texto(o.x, o.y - 34 * (o.escala || 1), '+' + Math.round(c), '#6cff8f'); });
      if (n) { vfx('light_aura_01', 0, 0, 0.6, { sigue: e, dy: 4 }); sonar('heal', { vol: 0.25, min: 400 }); }
    }
    return true;
  },
};
// nuevos rasgos de élite (se suman a los de eventos.js)
Object.assign(AFIJOS, {
  escudero: { nombre: 'Escudero', color: '#8ab8ff', fn: e => { e.escudero = true; } },
  invocador: { nombre: 'Invocador', color: '#c070ff', fn: e => { e.invocador = true; } },
  gelido: { nombre: 'Gélido', color: '#bfefff', fn: e => { e.gelido = true; } },
  espejo: { nombre: 'Espejo', color: '#e8e8ff', fn: e => { e.espejo = true; } },
});

// al crearse: arqueros entre los esqueletos, escudo de los orcos
function iniciarConducta(e) {
  if (e.tipo === 'esqueleto' && Math.random() < 0.3) e.arquero = true;
  if (e.tipo === 'orco') e.escudo = e.vida * 0.4;
}
// al golpear: intangibles, escudo del orco, escuderos y espejo. Devuelve el daño que entra (0 = nada)
function golpeConducta(e, dano, id) {
  if (e.intangible > 0) { if (Math.random() < 0.15) texto(e.x, e.y - 40, 'intangible', '#c8d6ff'); return 0; }
  if (J.enem.some(o => o.escudero && o !== e && !o.muerto && Math.hypot(o.x - e.x, o.y - e.y) < 100)) dano *= 0.6;
  if (e.escudo > 0) { const a = Math.min(e.escudo, dano); e.escudo -= a; dano -= a; if (e.escudo <= 0) { sonar('break', { vol: 0.5, min: 80 }); particulas(e.x, e.y - 20, '#8a8a98', 10, 80); texto(e.x, e.y - 44, '¡Escudo roto!', '#c8c0b0'); } }
  if (e.espejo && id && dano > 0 && (J.espejoT || 0) < J.tb) { J.espejoT = J.tb + 0.6; tocarJugador({ dano: Math.min(6, dano * 0.08), jefe: true }); }
  return dano;
}
// al morir: babas que se dividen, esporas, semillas, zombis que se levantan, botín del goblin
function alMorirMonstruo(e) {
  muerteAberrante(e);
  if (['baba', 'lodo', 'magma'].includes(e.tipo) && !e.hija && J.enem.length < 255) for (let i = 0; i < 2; i++) {
    const h = crearEnemigo(e.tipo, e.x + (i ? 10 : -10), e.y, { escala: 0.6, vidaX: 0.35, xpX: 0.3 }); h.hija = true;
  }
  if (e.tipo === 'magma') peligro('lava', e.x, e.y, 26, 3);
  if (e.tipo === 'seta') { peligro('esporas', e.x, e.y, 42, 3.5); particulas(e.x, e.y - 10, '#8bbf4e', 12, 60); }
  if (e.tipo === 'calabaza') for (let i = 0; i < 4; i++) { const a = i * 1.57 + Math.random(), x = e.x + Math.cos(a) * 40, y = e.y + Math.sin(a) * 28;
    J.marcas.push({ tipo: 'zona', x, y, r: 24, color: '#ff8a2e', v: 0.8, max: 0.8 });
    J.retrasos.push({ t: 0.8, fn: () => { vfx('fire_impact_01', x, y - 8, 0.6); if (Math.hypot(J.p.x - x, J.p.y - y) < 28) tocarJugador({ dano: e.dano * 0.8, jefe: true }); } }); }
  if (e.tipo === 'zombi' && !e.revivido && Math.random() < 0.25) {
    const x = e.x, y = e.y; J.retrasos.push({ t: 1.5, fn: () => { if (J.mundo === undefined) return; const z = crearEnemigo('zombi', x, y, { vidaX: 0.5 }); z.revivido = true; vfx('dark_impact_01', x, y - 16, 0.6); texto(x, y - 40, 'Se levanta…', '#a0a0b0'); } });
  }
  if (e.botin && J.mundo === 'pradera') for (let i = 0; i < Math.min(8, Math.ceil(e.botin / 2)); i++) J.monedas.push({ x: e.x + azar(-14, 14), y: e.y + azar(-10, 10), v: Math.ceil(e.botin / Math.min(8, Math.ceil(e.botin / 2))) });
}
// al tocarte: la mano te agarra y el élite gélido te congela
function toqueConducta(e) {
  if (e.tipo === 'mano' && !(J.p.agarrado > 0) && (J.agarreT || 0) < J.tb) { J.p.agarrado = 0.6; J.agarreT = J.tb + 3; texto(J.p.x, J.p.y - 50, '¡Te agarra!', '#ff9a9a'); }
  if (e.gelido) J.p.lento = Math.max(J.p.lento || 0, 1.5);
}
function explotarFatuo(e, p) {
  e.muerto = true; vfx('fire_impact_03', e.x, e.y - 10, 0.9); sonar('op_boom', { vol: 0.35, min: 80 }); peligro('lava', e.x, e.y, 22, 2);
  if (Math.hypot(p.x - e.x, p.y - e.y) < 46) tocarJugador({ dano: e.dano * 1.3, jefe: true });
}
// cada cuadro: peligros del suelo, invocadores, agarre
function conductasPaso(dt) {
  const p = J.p;
  if (J.p.agarrado > 0) J.p.agarrado -= dt;
  for (const e of J.enem) if (e.invocador && !e.muerto && (e.invT = (e.invT ?? 4) - dt) <= 0 && J.enem.length < 250) {
    e.invT = 6; for (let i = 0; i < 2; i++) crearEnemigo('zombi', e.x + azar(-30, 30), e.y + azar(-20, 20)); vfx('dark_impact_03', e.x, e.y - 20, 0.8);
  }
  if (J.enem.some(e => e.rapidoT > 0)) for (const e of J.enem) if (e.rapidoT > 0) e.rapidoT -= dt;
  if (!J.peligros || !J.peligros.length) return;
  for (const z of J.peligros) {
    z.t -= dt; const P = PELIGROS[z.tipo];
    if (Math.hypot(p.x - z.x, (p.y - z.y) * 1.4) < z.r) {
      if (P.lento) p.lento = Math.max(p.lento || 0, P.lento);
      if (P.dano && (z.tick -= dt) <= 0) { z.tick = P.cada; tocarJugador({ dano: P.dano * (1 + J.t / 600), jefe: true }); }
    }
  }
  J.peligros = J.peligros.filter(z => z.t > 0);
}
function dibujarPeligros() {
  if (!J.peligros) return;
  for (const z of J.peligros) {
    const P = PELIGROS[z.tipo], a = Math.min(1, z.t * 2, (z.max - z.t) * 6);
    ctx.globalAlpha = 0.35 * a; ctx.fillStyle = P.color; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.7, 0, 0, 6.28); ctx.fill();
    ctx.globalAlpha = 0.6 * a; ctx.strokeStyle = P.borde; ctx.lineWidth = 1.5; ctx.stroke();
    if (z.tipo === 'telarana') { ctx.beginPath(); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.28; ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(t) * z.r, z.y + Math.sin(t) * z.r * 0.7); } ctx.stroke(); }
    if (z.tipo === 'lava' && Math.random() < 0.1) particulas(z.x + azar(-z.r, z.r) * 0.6, z.y, '#ffb040', 1, 25);
  }
  ctx.globalAlpha = 1;
}
// encima del monstruo: cruz verde del curandero, escudo del orco y aura del escudero
function dibujarMarcaConducta(e) {
  if (e.tipo === 'curandero') { const y = e.y - 64 * e.escala; ctx.fillStyle = '#1a1424'; ctx.fillRect(e.x - 4, y - 9, 8, 18); ctx.fillRect(e.x - 9, y - 4, 18, 8); ctx.fillStyle = '#6cff8f'; ctx.fillRect(e.x - 3, y - 8, 6, 16); ctx.fillRect(e.x - 8, y - 3, 16, 6); }
  if (e.escudo > 0) { const w = 24 * e.escala, f = e.escudo / (e.vidaMax * 0.4); ctx.fillStyle = '#1a1424'; ctx.fillRect(e.x - w / 2 - 1, e.y - 52 * e.escala - 1, w + 2, 4); ctx.fillStyle = '#8ab8ff'; ctx.fillRect(e.x - w / 2, e.y - 52 * e.escala, w * f, 2); }
  if (e.escudero) { ctx.globalAlpha = 0.35; ctx.strokeStyle = '#8ab8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, 100, 70, 0, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1; }
}
