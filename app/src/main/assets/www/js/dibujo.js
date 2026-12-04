'use strict';
// ─── Dibujo: suelo de cada mundo, adornos, portal, personajes, ataques, efectos y HUD ───
// shortcut: suelo dibujado por código; cuando estén los tiles LPC (OpenGameArt) se cambian aquí.
const SUELOS = {};
function sueloDe(m) {
  if (SUELOS[m]) return SUELOS[m];
  const M = MUNDOS[m], c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  let s = m.length * 977;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = M.suelo[0]; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { g.fillStyle = M.suelo[1 + (rnd() * 2 | 0)]; g.fillRect(rnd() * 128 | 0, rnd() * 128 | 0, 2, 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = M.detalle; g.globalAlpha = 0.5; g.fillRect(rnd() * 128 | 0, rnd() * 128 | 0, 1, 2); }
  g.globalAlpha = 1;
  return SUELOS[m] = ctx.createPattern(c, 'repeat');
}

function dibujar() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!J) { if (typeof fondoMenu === 'function' && ajustes.fondoMenu !== false) fondoMenu(); else { ctx.fillStyle = '#0b0a14'; ctx.fillRect(0, 0, lienzo.width, lienzo.height); } return; }   // en partida el suelo cubre toda la pantalla
  aMundo();
  dibujarMapa();   // suelo, orilla, decoración y obstáculos generados (mundo.js)
  for (const k of J.marcas) if (k.tipo === 'zona') { ctx.fillStyle = k.color; ctx.globalAlpha = 0.25 + 0.25 * (1 - k.v / k.max); ctx.beginPath(); ctx.ellipse(k.x, k.y, k.r, k.r * 0.7, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; }
  dibujarZonas(true);
  dibujarGemas();
  dibujarSuelo();
  if (J.portal) portal(J.portal.x, J.portal.y, J.portal.anom && J.portal.anom !== 'estable' ? ANOMALIAS[J.portal.anom].color : MUNDOS[J.portal.mundo].detalle);
  if (J.cofre) cofre(J.cofre.x, J.cofre.y);
  for (const id in J.hab) if (J.hab[id].r) {   // aura (nube tóxica): suelo teñido + aura KanaWorks
    ctx.fillStyle = ELEMENTOS[HABILIDADES[id].elem].color; ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.ellipse(J.p.x, J.p.y - 8, J.hab[id].r, J.hab[id].r * 0.75, 0, 0, 6.28); ctx.fill();
    ctx.globalAlpha = 0.45 + Math.sin(J.tb * 4) * 0.1; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;   // borde: se ve hasta dónde llega
    const pa = id === 'nube' ? 'nube' : id === 'aura_sagrada' ? 'escudo_divino' : null;   // auras de pixelfx
    if (pa && pfxBucle(pa, J.p.x, J.p.y + (pa === 'nube' ? 10 : -14), 0, 0, J.hab[id].r / (pa === 'nube' ? 70 : 34))) continue;
    const au = E2K[HABILIDADES[id].elem] + '_aura_01', an = VFX_IDX[au] ? au : 'poison_aura_01';   // cada aura con el de su elemento
    spriteVfx(an, cuadroVfx(an, J.tb), J.p.x, J.p.y + 6, J.hab[id].r / 55, 0, 0.75);
  }
  dibujarVfx(true);
  dibujarPeligros();
  dibujarMonedas();
  // personajes y obstáculos ordenados por y (los de abajo tapan a los de arriba: puedes pasar detrás de un árbol)
  const lista = J.enem.filter(e => enPantalla(e.x, e.y, 60));
  lista.push(J.p);
  if (J.coop && J.p2) lista.push({ p2: J.p2, y: J.p2.y });
  for (const o of J.mapa.obst) for (const pz of piezas(o)) if (enPantalla(pz.x, pz.y, 140)) lista.push(pz);
  for (const a of J.aliados) lista.push({ aliado: a, y: a.y });
  if (J.fam) lista.push({ fam: J.fam, y: J.fam.y });
  if (J.mundo === 'pradera') for (const o of J.cosas) if (enPantalla(o.x, o.y, 90)) lista.push({ cosa: o, y: o.y });
  lista.sort((a, b) => a.y - b.y);
  for (const e of lista) {
    if (e.obst) { dibujarPieza(e); continue; }
    if (e.cosa) { dibujarCosa(e.cosa); continue; }
    if (e.p2) { dibujarP2(e.p2); continue; }
    if (e.fam) { dibujarFamiliar(e.fam); continue; }
    if (e.aliado) { const a = e.aliado; ctx.globalAlpha = Math.min(1, a.v); dibujarPJTinte('esqueleto', a.x, a.y, a.dir, 1 + Math.floor(a.paso) % 8, 0.85, '#9a5cff', 0.35); ctx.globalAlpha = 1; continue; }
    sombra(e.x, e.y, 10 * (e.escala || 1), 4 * (e.escala || 1));
    if (e.jefe || e.escala >= 1.4) {   // jefes y élites: aura del color de su elemento que late bajo los pies
      const col = e.jefe ? (e.eco ? '#b8c7ff' : ELEMENTOS[e.def.elem].color) : ajustes.daltonico ? '#ffffff' : '#ff5a5a', r = 22 * e.escala * (1 + Math.sin(J.tb * 4) * 0.08);
      ctx.imageSmoothingEnabled = true; ctx.globalAlpha = e.jefe ? 0.55 : 0.35; ctx.drawImage(brillo(col), e.x - r, e.y - r * 0.4, r * 2, r * 0.8); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
    }
    if (e === J.p) {
      if (J.p.inv > 0 && Math.floor(J.tb * 20) % 2) continue;
      const anda = direccion()[0] || direccion()[1];
      dibujarPJ(J.hoja || J.pj, e.x, e.y, e.dir, anda ? 1 + Math.floor(e.paso) % 8 : 0);
    } else {
      if (e.brasero) { dibujarBrasero(e); continue; }
      const cu = 1 + Math.floor(e.paso) % 8;
      if (e.flash > 0 && ajustes.destellos !== false) dibujarPJTinte(e.hoja, e.x, e.y, e.dir, cu, e.escala, '#ffffff', 0.5);   // golpe: destello blanco
      else if (e.segadora) { dibujarPJTinte(e.hoja, e.x, e.y - 4 + Math.sin(J.tb * 2) * 3, e.dir, cu, e.escala, '#1a0006', 0.7); if (Math.random() < 0.3) particulas(e.x, e.y - 30, '#5a0014', 1, 30); }
      else if (e.inmune > 0) dibujarPJTinte(e.hoja, e.x, e.y, e.dir, cu, e.escala, '#9fd8ff', 0.55);
      else if (e.eco) { ctx.globalAlpha = 0.82; dibujarPJTinte(e.hoja, e.x, e.y, e.dir, cu, e.escala, '#c8d6ff', 0.55); ctx.globalAlpha = 1; }
      else if (e.mov === 'flota') { ctx.globalAlpha = e.intangible > 0 ? 0.25 : 0.85; dibujarPJ(e.hoja, e.x, e.y - 3 + Math.sin(J.tb * 3 + e.fase) * 2, e.dir, cu, e.escala); ctx.globalAlpha = 1; }
      else if (e.mov === 'vuelo') dibujarPJ(e.hoja, e.x, e.y - 6 + Math.sin(J.tb * 8 + e.fase) * 2, e.dir, cu, e.escala);
      else dibujarPJ(e.hoja, e.x, e.y, e.dir, cu, e.escala);
      // estados sobre la cabeza: quemado, envenenado, ralentizado, atrapado
      const est = [];
      if (e.quema && e.quema.t > 0) est.push('st-burn'); if (e.veneno && e.veneno.t > 0) est.push('st-poison');
      if (e.lento > 0 || (J.congelado > 0 && !e.jefe)) est.push('st-chill'); if (e.aturdido > 0) est.push('st-root');
      if (e.afijo) { const im = imagenTexto(AFIJOS[e.afijo].nombre, AFIJOS[e.afijo].color, false); ctx.drawImage(im, e.x - im.w / 2, e.y - 64 * e.escala - im.h, im.w, im.h); }
      dibujarMarcaConducta(e);
      est.forEach((n, i) => pintarIcono(n, e.x - est.length * 4 + i * 8, e.y - 50 * e.escala - 8, 8));
    }
  }
  // ataques
  vidaBajoPies();
  ambiente();   // tono oscuro y luces (ambiente.js); los ataques y efectos se dibujan encima, brillando
  for (const hs of J.coop && J.p2 && !J.p2.caido ? [J.hab, J.p2.hab] : [J.hab]) for (const id in hs) if (hs[id].pos) for (const [x, y, a] of hs[id].pos) {
    if (id === 'grimorio') pfxBucle('orbe', x, y + 14, 0, a);   // orbe arcano bajo el libro (pixelfx)
    if (HABILIDADES[id].icono_orb) pintarIcono(HABILIDADES[id].icono_orb, x - 13, y - 13 + Math.sin(J.tb * 4 + a) * 2, 26); else
    if (!spriteVfx('wind_slash_01', 10 + (Math.floor(J.tb * 15) % 8), x, y, 0.62 * (hs[id].evo ? 1.3 : 1), a + 1.57)) cuchilla(x, y, a, ELEMENTOS[HABILIDADES[id].elem].color);
  }
  brilloUniones();
  for (const q of J.proy) if (q.flecha) dibujarFlecha(q.x, q.y, Math.atan2(q.vy, q.vx));
  for (const q of J.proy) if (q.daga) daga(q.x, q.y, J.tb * 18 + q.tam); else if (q.cruz) dibujarCruz(q); else if (q.hacha) dibujarHacha(q); else if (q.escudo) dibujarEscudoArma(q);
  dibujarZonas(false); dibujarSinergiasFx(); dibujarExclusivos(); dibujarGuardian(); dibujarUniones(); dibujarBarrera();
  for (const q of J.proy) if (q.busca && BUSCA_VIS.has(q.id)) dibujarBuscador(q);
  for (const q of J.proy) { if (PROY_DIBUJO[q.id]) { PROY_DIBUJO[q.id](q); continue; } if (q.flecha || q.daga || q.cruz || q.hacha || q.escudo || (q.busca && BUSCA_VIS.has(q.id))) continue; const an = PROY_VFX[q.elem]; if (!an || !spriteVfx(an, cuadroVfx(an, J.tb + q.tam), q.x, q.y, q.tam / 7, Math.atan2(q.vy, q.vx))) bola(q.x, q.y, q.tam, ELEMENTOS[q.elem].color); }
  dibujarPfx();   // efectos de pixelfx
  if (ajustes.daltonico) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (const b of J.balas) { ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, 6.28); ctx.stroke(); } }
  for (const b of J.balas) { const an = PROY_VFX[b.elem]; if (!an || !spriteVfx(an, cuadroVfx(an, J.tb), b.x, b.y, 0.38, Math.atan2(b.vy, b.vx))) bola(b.x, b.y, 4, b.color); }
  dibujarVfx(false);
  for (const k of J.marcas) marca(k);
  dibujarVelo(); dibujarOscuridad(); dibujarEventoMapa();
  ctx.imageSmoothingEnabled = true;
  for (const q of J.parts) {   // chispas: brillo redondo que se achica y se apaga (antes, cuadritos de un color)
    const f = Math.min(1, q.v / q.v0), r = q.r * (0.5 + f * 0.9);
    ctx.globalAlpha = Math.min(1, f * 1.6);
    if (q.gota) ctx.drawImage(gota(q.color), q.x - r * 1.4, q.y - r * 1.4, r * 2.8, r * 2.8);   // sangre: sin brillo
    else ctx.drawImage(brillo(q.color), q.x - r * 2, q.y - r * 2, r * 4, r * 4);
  }
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  for (const t of J.textos) {   // números y avisos: cada texto distinto se pinta una vez y luego se copia
    const im = imagenTexto(t.t, t.color, t.grande); ctx.globalAlpha = Math.min(1, t.v * 3);
    ctx.drawImage(im, t.x - im.w / 2, t.y - im.h + 3, im.w, im.h);
  }
  ctx.globalAlpha = 1;
  etiquetaCosa();
  try { hud(); } finally { hudLimpiar(); }
}
function portal(x, y, c) {
  spriteVfx('wind_vortex_01', 8 + Math.floor(J.tb * 15) % 16, x, y - 22, 0.75, J.tb * 0.7, 0.85);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 1 ? '#fff' : c; ctx.lineWidth = 3 - i; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.ellipse(x, y - 22, 14 + i * 4 + Math.sin(J.tb * 4 + i) * 2, 22 + i * 4, 0, 0, 6.28); ctx.stroke();
  }
  ctx.fillStyle = '#150a25'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(x, y - 22, 12, 20, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
  for (let i = 0; i < 2; i++) particulas(x + azar(-14, 14), y - azar(0, 44), c, 1, 10);
}
function cofre(x, y, clasico) {
  if (!clasico && cofrePfx(x, y, 0.75)) return;   // cofre de jefe: algo mayor que los de pago, de pixelfx (los de pago del mapa usan el dibujo clásico)
  const im = imgIcono('treasure');
  if (im.complete && im.naturalWidth) {   // cofre con tesoro (PokéBonk), con brillo que late
    ctx.globalAlpha = 0.35 + Math.sin(J.tb * 5) * 0.2; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(x, y - 8, 17, 10, 0, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 11, 3.5, 0, 0, 6.28); ctx.fill();
    ctx.drawImage(im, x - 13, y - 24 + Math.sin(J.tb * 3) * 0.8, 26, 26);
    if (((J.tb * 1.5) % 2) < 0.15) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 6, y - 22, 1, 4); ctx.fillRect(x + 4.5, y - 20.5, 4, 1); }
    return;
  }
  ctx.fillStyle = '#7a4a1e'; ctx.fillRect(x - 10, y - 14, 20, 14); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 10, y - 9, 20, 2); ctx.fillRect(x - 2, y - 11, 4, 5);
  ctx.strokeStyle = '#ffd84a'; ctx.globalAlpha = 0.5 + Math.sin(J.tb * 5) * 0.4; ctx.strokeRect(x - 12, y - 16, 24, 18); ctx.globalAlpha = 1;
}
function dibujarFlecha(x, y, a) {   // (antes se llamaba igual que el indicador de la brecha y quedaba tapada: las flechas no se veían)
 if (spr('flecha', x, y, a, 0, 1.2)) return;
 ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(ESC_ARMA * 0.85, ESC_ARMA * 0.85); ctx.fillStyle = '#1a1424'; ctx.fillRect(-13, -1.6, 19, 3.2); ctx.fillStyle = '#7a5230'; ctx.fillRect(-12, -1, 18, 2); ctx.fillStyle = '#d9d9e0'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(5, -3); ctx.lineTo(5, 3); ctx.fill(); ctx.fillStyle = '#e8e2d0'; ctx.fillRect(-13, -3, 4, 2); ctx.fillRect(-13, 1, 4, 2); ctx.restore(); }
function bola(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; }
function cuchilla(x, y, a, c) { if (spr('cuchilla', x, y, a, 0, 1.4)) return; ctx.save(); ctx.translate(x, y); ctx.rotate(a + 1.57); ctx.scale(1.5, 1.5); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(4, 0); ctx.lineTo(0, 9); ctx.lineTo(-2, 0); ctx.fill(); ctx.restore(); }
function marca(k) {
  const f = k.v / k.max;
  ctx.globalAlpha = Math.min(1, f * 1.5); ctx.strokeStyle = k.color; ctx.fillStyle = k.color;
  if (k.tipo === 'anillo') { ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(k.x, k.y, k.r * (1.1 - f * 0.6), k.r * 0.75 * (1.1 - f * 0.6), 0, 0, 6.28); ctx.stroke(); }
  else if (k.tipo === 'linea') { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo((k.x + k.x2) / 2 + azar(-6, 6), (k.y + k.y2) / 2 + azar(-6, 6)); ctx.lineTo(k.x2, k.y2); ctx.stroke(); }
  else if (k.tipo === 'lanza') { ctx.lineWidth = 6 * f + 2; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x2, k.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  else if (k.tipo === 'latigo') {   // latigazo: curva que ondula y se adelgaza
    ctx.lineCap = 'round'; ctx.lineWidth = 5 * f + 1; ctx.beginPath(); ctx.moveTo(k.x, k.y);
    for (let i = 1; i <= 8; i++) { const t = i / 8; ctx.lineTo(k.x + (k.x2 - k.x) * t, k.y + Math.sin(t * 9 + J.tb * 30) * 5 * (1 - t) + (k.y2 - k.y) * t); }
    ctx.stroke(); ctx.strokeStyle = '#ff8a8a'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  else if (MARCAS_EXTRA[k.tipo]) { ctx.save(); MARCAS_EXTRA[k.tipo](k, f); ctx.restore(); }
  else if (k.tipo === 'tajo') {   // tajo de espada: media luna que barre de un lado al otro y se desvanece
    const barrido = Math.min(1, (1 - f) * 3), a1 = k.a - 1.25, a2 = a1 + 2.5 * barrido;
    ctx.globalAlpha = Math.min(1, f * 2) * 0.42; ctx.fillStyle = k.color; ctx.beginPath();
    ctx.arc(k.x, k.y, k.r, a1, a2); ctx.arc(k.x, k.y, k.r * 0.62, a2, a1, true); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.min(1, f * 2); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(k.x, k.y, k.r, a1, a2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(k.x + Math.cos(a2) * k.r * 0.85, k.y + Math.sin(a2) * k.r * 0.85, 3, 0, 6.28); ctx.fill();   // punta de la hoja
  }
  else if (k.tipo === 'onda') {   // onda de choque: anillo que se expande hasta el alcance real del golpe
    const rr = k.r * (0.35 + (1 - f) * 0.7); ctx.globalAlpha = f * 0.3; ctx.beginPath(); ctx.ellipse(k.x, k.y, rr, rr * 0.75, 0, 0, 6.28); ctx.fill();
    ctx.globalAlpha = Math.min(1, f * 1.6); ctx.lineWidth = 4 * f + 1.5; ctx.beginPath(); ctx.ellipse(k.x, k.y, rr, rr * 0.75, 0, 0, 6.28); ctx.stroke();
  }
  else if (k.tipo === 'ola') { ctx.globalAlpha = f * 0.45; ctx.beginPath(); ctx.moveTo(k.x, k.y); if (k.circulo) ctx.arc(k.x, k.y, k.r * (1.2 - f * 0.5), 0, 6.28); else ctx.arc(k.x, k.y, k.r * (1.2 - f * 0.5), k.a - 0.8, k.a + 0.8); ctx.fill(); }
  ctx.globalAlpha = 1;
}

// ── HUD (en pantalla) ──
const hudTitulo = () => (J.mundo === 'pradera' ? reloj(J.t) : MUNDOS[J.mundo].nombre + (J.anom && J.anom !== 'estable' ? ' · ' + ANOMALIAS[J.anom].nombre + ' ' + '☠'.repeat(ANOMALIAS[J.anom].riesgo) : ''));
const hudDatos = () => [['level', String(J.nivel)], ['map-boss', String(J.kills)], ['map-portal', String(J.brechas)], ['moneda', String(Math.floor(J.oro))]];   // (el nivel va en el retrato)
const hudInfo = () => hudDatos().map(d => '00 ' + d[1]).join('  ');   // solo para medir el ancho (editor del HUD)
// ── HUD (rediseño v0.14: lo mejor de los ports) ──
// Barra de experiencia arriba a lo ancho (Vampire Survivors), panel con retrato, nivel y vida con rastro de daño
// (DBZ / One Piece), reloj en placa al centro, barra de jefe con calavera y marca de furia, casillas redondeadas con
// el color del elemento. Cada parte sigue entre hudPieza(id)/hudPiezaFin(id) para el editor del HUD.
function placa(x, y, w, h, borde = '#5a2a2e', fondo = 'rgba(10,5,6,.74)', r = 6) {
  ctx.fillStyle = fondo; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fill();
  ctx.strokeStyle = borde; ctx.lineWidth = 1.5; ctx.stroke();
}
function retrato(hojaN, x, y, s) {   // cara del personaje: recorte de la cabeza en su hoja LPC (mirando al frente)
  const im = hoja(hojaN); if (!im.complete || !im.naturalWidth) return;
  ctx.drawImage(im, 16, 2 * 64 + 6, 32, 30, x, y, s, s * 30 / 32);
}
const HUD_PANEL = { x: 6, y: 14, w: 200, h: 42 };
function hud() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const W = innerWidth, p = J.p, P = HUD_PANEL;
  hudPieza('xp');   // experiencia: a lo ancho, con marcas cada 10%
  ctx.fillStyle = '#120a0c'; ctx.fillRect(0, 0, W, 10);
  const fx = W * Math.min(1, J.xp / J.xpSig), gx = ctx.createLinearGradient(0, 0, 0, 10); gx.addColorStop(0, '#9fe0ff'); gx.addColorStop(1, '#3a86d0');
  ctx.fillStyle = gx; ctx.fillRect(0, 0, fx, 10); ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 1; k < 10; k++) ctx.fillRect(Math.round(W * k / 10), 0, 1, 10);
  ctx.fillStyle = '#5a2a2e'; ctx.fillRect(0, 10, W, 1);
  hudPiezaFin('xp'); hudPieza('reloj');   // reloj en placa (en una brecha, su nombre)
  const tt = hudTitulo(), enPradera = J.mundo === 'pradera';
  ctx.font = enPradera ? 'bold 17px monospace' : 'bold 12px monospace'; const tw = ctx.measureText(tt).width + 26;
  placa(W / 2 - tw / 2, 14, tw, 26, enPradera ? '#7a3a3e' : (ANOMALIAS[J.anom || 'estable'] || {}).color || '#7a3a3e');
  ctx.textAlign = 'center'; ctx.fillStyle = J.final ? '#ff6a6a' : '#efe6dc'; ctx.fillText(tt, W / 2, enPradera ? 33 : 31);
  hudPiezaFin('reloj'); hudPieza('vida');   // panel: retrato + nivel + vida con rastro
  placa(P.x, P.y, P.w, P.h);
  ctx.fillStyle = '#1a0c0e'; ctx.fillRect(P.x + 4, P.y + 4, 34, 34); retrato(J.hoja || J.pj, P.x + 4, P.y + 5, 34);
  ctx.strokeStyle = '#a8323e'; ctx.lineWidth = 2; ctx.strokeRect(P.x + 4, P.y + 4, 34, 34);
  ctx.fillStyle = '#a8323e'; ctx.beginPath(); ctx.arc(P.x + 36, P.y + 36, 9, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#1a0c0e'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = 'bold 9px monospace'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(J.nivel, P.x + 36, P.y + 39);
  const bx = P.x + 46, by = P.y + 5, bw = P.w - 52, fr = Math.max(0, p.vida / p.vidaMax);
  J.rastro = J.rastro === undefined ? fr : J.rastro > fr ? Math.max(fr, J.rastro - 0.004) : fr;   // la parte perdida se vacía despacio
  ctx.fillStyle = '#2a0a0e'; ctx.fillRect(bx, by, bw, 12); ctx.fillStyle = '#f0d0b0'; ctx.fillRect(bx, by, bw * J.rastro, 12);
  const gv = ctx.createLinearGradient(0, by, 0, by + 12); gv.addColorStop(0, fr < 0.3 ? '#ff6a4a' : '#ef4a5e'); gv.addColorStop(1, '#8a1222');
  ctx.fillStyle = gv; ctx.fillRect(bx, by, bw * fr, 12); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.strokeRect(bx, by, bw, 12);
  ctx.font = 'bold 9px monospace'; ctx.fillStyle = '#fff'; ctx.fillText(`${Math.ceil(p.vida)}/${Math.round(p.vidaMax)}`, bx + bw / 2, by + 9);
  for (let i = 0; i < (p.bloqueo || 0); i++) { ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(bx + bw + 8 + i * 11, by + 6, 4.5, 0, 6.28); ctx.fill(); }
  hudPiezaFin('vida'); hudPieza('info');   // bajas, brechas y oro, bajo la vida
  const datos = hudDatos().slice(1), cI = hudCache('info', datos.map(d => d[1]).join(), 160, 16, g => {
    g.textAlign = 'left'; g.font = 'bold 10px monospace'; g.fillStyle = '#efe6dc'; let ix = 0, ok = true;
    for (const [n, v] of datos) { if (n === 'moneda') { const im = imgObj('moneda'); if (im.complete && im.naturalWidth) g.drawImage(im, ix, 2, 11, 11); else ok = false; } else ok = pintarIcono(n, ix - 1, 0, 13, g) && ok;
      ix += 13; g.fillStyle = n === 'moneda' ? '#ffd84a' : '#efe6dc'; g.fillText(v, ix, 11); ix += g.measureText(v).width + 8; }
    return ok;
  });
  ctx.drawImage(cI, P.x + 46, P.y + 22, 160, 16);
  hudPiezaFin('info'); hudPieza('habilidades');
  const habs = Object.keys(J.hab).filter(id => !J.hab[id].absorbida), fH = habs.map(id => id + J.hab[id].nivel + J.hab[id].evo + !!sinergiaDe(id) + (J.hab[id].unionId ?? '')).join();
  const cH = hudCache('hab', fH, habs.length * 24 + 2, 24, g => { let ok = true, x = 1; for (const id of habs) { ok = icono(x, 1, ELEMENTOS[HABILIDADES[id].elem].color, J.hab[id].union ? '∞' : J.hab[id].evo ? '★' : J.hab[id].nivel, J.hab[id].union ? unionDe(J.hab[id]).color : sinergiaDe(id), ICONO_HAB[id], g) && ok; x += 24; } return ok; });
  if (habs.length) ctx.drawImage(cH, 7, 60, cH.w, 24);
  hudPiezaFin('habilidades'); hudPieza('objetos');
  const objs = Object.keys(J.obj), rels = [...J.rel], arcs = [...(J.arcanas || [])], fO = objs.map(id => id + J.obj[id]).join() + '|' + rels.join() + '|' + arcs.join();
  const cO = hudCache('obj', fO, (objs.length + rels.length + arcs.length) * 24 + 2, 24, g => { let ok = true, x = 1;
    for (const id of arcs) { ok = icono(x, 1, '#b06cff', '', false, ARCANAS[id].ico, g) && ok; x += 24; }
    for (const id of objs) { ok = icono(x, 1, '#8a8a96', J.obj[id], false, ICONO_OBJ[id], g) && ok; x += 24; }
    for (const id of rels) { ok = icono(x, 1, '#d8c8a8', '', false, ICONO_REL[id], g) && ok; x += 24; } return ok; });
  if (objs.length + rels.length + arcs.length) ctx.drawImage(cO, 7, 86, cO.w, 24);
  hudPiezaFin('objetos');
  if (ajustes.dps && J.dpsLog) {
    hudPieza('dps');   // daño por segundo de los últimos 5 s
    while (J.dpsLog.length && J.dpsLog[0][0] < J.tb - 5) J.dpsLog.shift();
    const dps = Math.round(J.dpsLog.reduce((s, d) => s + d[1], 0) / 5);
    placa(6, 114, 92, 18, '#7a4a2a'); ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#ff9f5a'; ctx.fillText('DPS ' + dps, 12, 127);
    hudPiezaFin('dps');
  }
  if (ajustes.verFps) { hudPieza('fps'); const vF = esVertical(), fX = vF ? 6 : W - 170, fY = vF ? 138 + hudDY() : 14; placa(fX, fY, 54, 18, '#2a5a2a'); ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#9f9'; ctx.fillText(fpsVisto + ' FPS', fX + 27, fY + 13); hudPiezaFin('fps'); }
  if (ajustes.minimapa) { hudPieza('mapa'); minimapa(); hudPiezaFin('mapa'); }
  const jf = J.jefe;
  if (jf && !jf.muerto) {   // jefe: calavera, nombre, barra con marca de furia a la mitad
    hudPieza('jefe');
    const w = Math.min(440, W * (esVertical() ? 0.9 : 0.56)), x0 = (W - w) / 2, y0 = esVertical() ? 180 : 46, fj = Math.max(0, jf.vida / jf.vidaMax);
    placa(x0 - 6, y0 - 2, w + 12, 30, jf.enfurecido ? '#ff3a3a' : '#8a5a2a');
    pintarIcono('map-boss', x0 - 2, y0, 14);
    ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = jf.enfurecido ? '#ff7a6a' : '#efe6dc'; ctx.fillText(jf.nombre + (jf.enfurecido ? '  · FURIA' : ''), x0 + 15, y0 + 10);
    ctx.fillStyle = '#1a0608'; ctx.fillRect(x0, y0 + 14, w, 10);
    const gj = ctx.createLinearGradient(0, y0 + 14, 0, y0 + 24); gj.addColorStop(0, jf.enfurecido ? '#ff5a3a' : '#c8304a'); gj.addColorStop(1, '#5a0a14');
    ctx.fillStyle = gj; ctx.fillRect(x0, y0 + 14, w * fj, 10);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(x0 + w / 2), y0 + 12, 1.5, 14);   // aquí se enfurece
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.strokeRect(x0, y0 + 14, w, 10);
    hudPiezaFin('jefe');
  }
  if (J.portal) { const A = ANOMALIAS[J.portal.anom || 'estable']; flecha(J.portal, J.portal.mundo === 'eco' ? `Eco ${Math.ceil(J.portal.v)}s` : `Brecha ${Math.ceil(J.portal.v)}s` + (J.portal.anom !== 'estable' ? ' · ' + A.nombre + ' ' + '☠'.repeat(A.riesgo) : ''), J.portal.anom !== 'estable' ? A.color : MUNDOS[J.portal.mundo].detalle); }
  if (J.cofre) flecha(J.cofre, 'Cofre', '#ffd84a');
  if (J.aviso) {   // aviso sobre una cinta oscura
    hudPieza('avisos');
    const a = Math.min(1, J.aviso.v), y = innerHeight * 0.3; ctx.font = 'bold 15px monospace'; const aw = ctx.measureText(J.aviso.t).width + 40;
    ctx.globalAlpha = a * 0.8; const gc = ctx.createLinearGradient(W / 2 - aw / 2, 0, W / 2 + aw / 2, 0); gc.addColorStop(0, 'rgba(40,6,10,0)'); gc.addColorStop(0.15, 'rgba(40,6,10,.9)'); gc.addColorStop(0.85, 'rgba(40,6,10,.9)'); gc.addColorStop(1, 'rgba(40,6,10,0)');
    ctx.fillStyle = gc; ctx.fillRect(W / 2 - aw / 2, y - 17, aw, 24);
    ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe27a'; ctx.fillText(J.aviso.t, W / 2, y);
    ctx.globalAlpha = 1;
    hudPiezaFin('avisos');
  }
}
// barra de vida bajo los pies (como en Vampire Survivors), solo si te falta vida
function vidaBajoPies() {
  const p = J.p; if (p.vida >= p.vidaMax) return;
  const w = 26, x = Math.round(p.x - w / 2), y = Math.round(p.y + 5);
  ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = '#e8384f'; ctx.fillRect(x, y, w * Math.max(0, p.vida / p.vidaMax), 3);
}
// casilla del HUD: fondo con el color, el icono propio y el nivel abajo a la derecha (★ = evolucionada)
function icono(x, y, c, t, marco, img, g = ctx) {   // casilla redondeada: borde del color del elemento, icono y nivel
  g.fillStyle = 'rgba(10,5,6,.8)'; g.beginPath(); g.roundRect ? g.roundRect(x, y, 22, 22, 4) : g.rect(x, y, 22, 22); g.fill();
  g.strokeStyle = marco ? (typeof marco === 'string' ? marco : '#ffffff') : c; g.lineWidth = marco ? 2 : 1.5; g.stroke();
  let ok = true; if (img) ok = pintarIcono(img, x + 2, y + 2, 18, g);
  if (t !== '' && t != null) { g.font = 'bold 9px monospace'; g.textAlign = 'right'; g.strokeStyle = '#000'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(t, x + 22, y + 22); g.fillStyle = t === '★' ? '#ffd84a' : '#fff'; g.fillText(t, x + 22, y + 22); }
  return ok;
}
// ── Partes del HUD que cambian poco: se pintan en una imagen aparte y se copian mientras no cambien ──
// (texto con contorno e iconos cada cuadro era lo más caro del HUD)
const HUD_CACHE = {};
function hudCache(clave, firma, w, h, pintar) {
  let c = HUD_CACHE[clave];
  const esc = DPR;
  if (!c || c.firma !== firma || c.esc !== esc || c.w !== w) {
    c = c || document.createElement('canvas');
    c.width = Math.ceil(w * esc); c.height = Math.ceil(h * esc); c.w = w; c.esc = esc;
    const g = c.getContext('2d'); g.setTransform(esc, 0, 0, esc, 0, 0); g.clearRect(0, 0, w, h);
    c.firma = pintar(g) === false ? null : firma;   // si un icono aún no cargó, se vuelve a pintar el próximo cuadro
    HUD_CACHE[clave] = c;
  }
  return c;
}
function flecha(o, txt, c) {
  const sx = (o.x - cam.x) * ESC / DPR + innerWidth / 2, sy = (o.y - cam.y) * ESC / DPR + innerHeight / 2;
  if (sx > 20 && sx < innerWidth - 20 && sy > 20 && sy < innerHeight - 20) return;
  const a = Math.atan2(sy - innerHeight / 2, sx - innerWidth / 2), r = Math.min(innerWidth, innerHeight) / 2 - 30;
  const x = innerWidth / 2 + Math.cos(a) * r * (innerWidth / innerHeight > 1 ? 1.6 : 1), y = innerHeight / 2 + Math.sin(a) * r;
  ctx.save(); ctx.translate(Math.max(20, Math.min(innerWidth - 20, x)), Math.max(20, Math.min(innerHeight - 20, y)));
  ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.fill(); ctx.restore();
  ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = c;
  ctx.fillText(txt, Math.max(40, Math.min(innerWidth - 40, x)), Math.max(14, Math.min(innerHeight - 24, y)) + 22);
}
const reloj = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// ── Minimapa: la isla se pinta una vez por mapa; encima, cosas, brecha, cofre, jefe y tú ──
const MINI = 112;
const miniRect = () => [innerWidth - MINI - 12, 58, MINI, MINI];
// texto con contorno cacheado (a la escala de la pantalla para que se vea nítido); se guardan los últimos 300
const TEXTOS_IMG = new Map();
function imagenTexto(t, color, grande) {
  const T = ajustes.texto || 1, k = t + '|' + color + '|' + (grande ? 1 : 0) + '|' + ESC.toFixed(2) + '|' + T;
  let c = TEXTOS_IMG.get(k);
  if (c) return c;
  const f = (grande ? 'bold 13px' : 'bold 9px') + ' monospace', s = Math.max(1, ESC);
  c = document.createElement('canvas'); const g = c.getContext('2d'); g.font = f;
  c.w = Math.ceil((g.measureText(t).width + 6) * T); c.h = (grande ? 18 : 13) * T;
  c.width = Math.ceil(c.w * s); c.height = Math.ceil(c.h * s);
  g.scale(s * T, s * T); g.font = f; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.lineWidth = 3;
  g.strokeText(t, c.w / T / 2, c.h / T - 4); g.fillStyle = color; g.fillText(t, c.w / T / 2, c.h / T - 4);
  TEXTOS_IMG.set(k, c); if (TEXTOS_IMG.size > 300) TEXTOS_IMG.delete(TEXTOS_IMG.keys().next().value);
  return c;
}
function minimapa() {
  const m = J.mapa, b = m.bounds, [x0, y0, w, h] = miniRect(), e = Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0));
  const ox = x0 + (w - (b.x1 - b.x0) * e) / 2, oy = y0 + (h - (b.y1 - b.y0) * e) / 2, P = (x, y) => [ox + (x - b.x0) * e, oy + (y - b.y0) * e];
  if (!m.mini || m.mini.e !== e) {   // fondo cacheado (isla y obstáculos)
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2);
    g.fillStyle = (J.mundo === 'pradera' && m.id !== 'pradera') ? '#8a7aa0' : MUNDOS[J.mundo].detalle || '#6c9a4c'; g.globalAlpha = 0.55; g.beginPath();
    m.walk.forEach(([x, y], i) => { const [px, py] = [(x - b.x0) * e + ox - x0, (y - b.y0) * e + oy - y0]; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.fill();
    g.globalAlpha = 0.5; g.fillStyle = '#123'; for (const o of m.obst) g.fillRect((o.ax - b.x0) * e + ox - x0 - 1, (o.ay - b.y0) * e + oy - y0 - 1, 2, 2);
    m.mini = { c, e };
  }
  ctx.fillStyle = '#0009'; ctx.fillRect(x0 - 3, y0 - 3, w + 6, h + 6); ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 1; ctx.strokeRect(x0 - 3, y0 - 3, w + 6, h + 6);
  ctx.drawImage(m.mini.c, x0, y0, w, h);
  const punto = (x, y, c, r = 2) => { const [px, py] = P(x, y); ctx.fillStyle = c; ctx.fillRect(px - r, py - r, r * 2, r * 2); };
  if (J.mundo === 'pradera') for (const o of J.cosas) if (!o.usado) punto(o.x, o.y, o.tipo === 'altar_jefe' ? '#ff5a5a' : o.tipo === 'cofre' ? '#ffd84a' : o.tipo === 'santuario' ? '#7fe0ff' : '#c7c3d6', 1.5);
  for (const e2 of J.enem) if (e2.jefe && !e2.muerto) punto(e2.x, e2.y, '#ff2e6a', 3);
  if (J.portal) punto(J.portal.x, J.portal.y, ANOMALIAS[J.portal.anom || 'estable'].color, 3 + (Math.floor(J.tb * 4) % 2));
  if (J.cofre) punto(J.cofre.x, J.cofre.y, '#ffd84a', 3);
  if (J.p2) punto(J.p2.x, J.p2.y, '#7fd8ff', 2.5);
  punto(J.p.x, J.p.y, '#fff', 2.5);
}

// daga del Pícaro: gira en el aire (dibujada en código, como las flechas)
const ESC_ARMA = 1.8;   // tamaño de las armas que se lanzan (antes se veían enanas junto a un personaje de ~50 px)
function daga(x, y, a) {
  if (spr('daga', x, y, a, 0, 1.3)) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(ESC_ARMA, ESC_ARMA);
  ctx.strokeStyle = '#1a1424'; ctx.lineWidth = 1; ctx.fillStyle = '#d8dde6'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(0, -2.2); ctx.lineTo(0, 2.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-5, -1.5, 5, 3); ctx.strokeRect(-5, -1.5, 5, 3); ctx.fillStyle = '#8be04e'; ctx.fillRect(-1, -3, 2, 6);
  ctx.restore();
}

// ── Cristales de experiencia y monedas (sprites de PokéBonk, assets/objetos) ──
const IMG_OBJ = {};
const imgObj = n => IMG_OBJ[n] || (IMG_OBJ[n] = Object.assign(new Image(), { src: 'assets/objetos/' + n + '.png' }));
const GEMA = v => (v >= 30 ? ['gema_oro', '#ffd84a', 1.15] : v >= 10 ? ['gema_rosa', '#ff5c8a', 1] : v >= 3 ? ['gema_verde', '#6cff8f', 0.85] : ['gema_azul', '#6fd0ff', 0.7]);
function dibujarGemas() {
  const t = J.tb;
  ctx.imageSmoothingEnabled = true;   // brillos suaves (el cristal es pixel art pero chico: se ve igual)
  for (const g of J.gemas) {
    if (!enPantalla(g.x, g.y, 12)) continue;
    const [n, color, s] = GEMA(g.v), im = imgObj(n), bob = Math.sin(t * 4 + g.x * 0.7) * 1.5, w = 14 * s, h = 16 * s;
    ctx.globalAlpha = 0.45 + 0.15 * Math.sin(t * 5 + g.y); const b = 9 * s; ctx.drawImage(brillo(color), g.x - b, g.y - 3 - b, b * 2, b * 2); ctx.globalAlpha = 1;   // brillo en el suelo
    if (im.complete && im.naturalWidth) ctx.drawImage(im, Math.round(g.x - w / 2), Math.round(g.y - h + 2 + bob), w, h);
    else { ctx.fillStyle = color; ctx.fillRect(Math.round(g.x) - 2, Math.round(g.y) - 3, 4, 6); }
    if (((t * 2 + g.x * 0.13) % 3) < 0.12) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(g.x + 2 * s), Math.round(g.y - h + 4 + bob), 1, 3); ctx.fillRect(Math.round(g.x + 1 * s), Math.round(g.y - h + 5 + bob), 3, 1); }   // destello
  }
  ctx.imageSmoothingEnabled = false;
}
