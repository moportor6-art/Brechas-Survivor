'use strict';
// ─── La Sanadora y su Guardián (v0.34) ───
// Clase de apoyo: cura, bendice y potencia. La acompaña siempre un Guardián (esqueleto arquero, hoja LPC propia) que
// dispara solo, sube de nivel con ella y aprende habilidades por su cuenta. Sus datos se ven en la pausa.
const HAB_GUARDIAN = [
  { nivel: 1, id: 'disparo', nombre: 'Disparo', desc: 'Flecha al enemigo más cercano.' },
  { nivel: 5, id: 'triple', nombre: 'Flecha triple', desc: 'Dispara tres flechas en abanico.' },
  { nivel: 10, id: 'fuego', nombre: 'Flecha de fuego', desc: 'Cada tercera flecha estalla en llamas.' },
  { nivel: 15, id: 'lluvia', nombre: 'Lluvia de huesos', desc: 'Cada 6 s, flechas caen sobre un grupo.' },
  { nivel: 20, id: 'perfora', nombre: 'Flecha perforante', desc: 'Sus flechas atraviesan a 3 más.' },
  { nivel: 25, id: 'furia', nombre: 'Furia del guardián', desc: 'Dispara un 30% más rápido.' },
  { nivel: 30, id: 'protector', nombre: 'Protector', desc: 'Cada 15 s te cubre de un golpe.' },
];
const tieneG = id => HAB_GUARDIAN.some(h => h.id === id && J.nivel >= h.nivel);
function statsGuardian() {
  const vin = nEx('vinculo'), bendito = J.guardian && J.guardian.bendito > 0;
  const dano = (10 + J.nivel * 2.2) * st.dano() * (1 + OBJETOS.vinculo.val * vin) * (bendito ? 1.3 : 1);
  const cd = Math.max(0.35, 1.3 - J.nivel * 0.02) * (tieneG('furia') ? 0.7 : 1) * (bendito ? 0.6 : 1);
  return { dano, cd, alcance: 300 };
}
function guardianPaso(dt) {
  if (J.pj !== 'sanadora') { J.guardian = null; return; }
  const p = J.p, G = J.guardian || (J.guardian = { x: p.x - 34, y: p.y + 6, t: 1, paso: 0, dir: 'abajo', tiros: 0, lluviaT: 6, protT: 0, sabe: 0 });
  // aprende solo: aviso cuando gana una habilidad nueva
  const sabe = HAB_GUARDIAN.filter(h => J.nivel >= h.nivel).length;
  if (sabe > G.sabe) { if (G.sabe) { const h = HAB_GUARDIAN[sabe - 1]; aviso('El Guardián aprendió: ' + h.nombre); sonar('op_evolve', { vol: 0.5 }); vfx('light_column_01', G.x, G.y, 0.7); } G.sabe = sabe; }
  if (G.bendito > 0) G.bendito -= dt;
  // te sigue un paso por detrás
  const ox = p.x - 34 * (p.fx >= 0 ? 1 : -1), oy = p.y + 8, dx = ox - G.x, dy = oy - G.y, l = Math.hypot(dx, dy);
  if (l > 6) { const v = Math.min(l, (l > 120 ? 260 : 110) * dt); G.x += dx / l * v; G.y += dy / l * v; G.paso += dt * 9; G.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'abajo' : 'arriba'); }
  if (l > 420) { G.x = ox; G.y = oy; }
  const S = statsGuardian();
  // Protector: te cubre de un golpe cada 15 s
  if (tieneG('protector') && (G.protT -= dt) <= 0 && !(p.bloqueo > 0)) { G.protT = 15; p.bloqueo = 1; texto(G.x, G.y - 50, 'Protector', '#ffe27a'); }
  // Lluvia de huesos
  if (tieneG('lluvia') && (G.lluviaT -= dt) <= 0) {
    const e = enemigoCercano(G.x, G.y, S.alcance); G.lluviaT = 6;
    if (e) { J.marcas.push({ tipo: 'flechas', x: e.x, y: e.y, r: 50, v: 0.55, max: 0.55 }); J.retrasos.push({ t: 0.35, fn: () => cerca(e.x, e.y, 55, o => golpear(o, S.dano * 1.4, 'viento', 'guardian')) }); }
  }
  // disparo
  if ((G.t -= dt) > 0) return;
  const e = enemigoCercano(G.x, G.y, S.alcance); if (!e) { G.t = 0.2; return; }
  G.t = S.cd; G.tiros++; G.dir = e.x > G.x ? 'der' : 'izq';
  const a0 = Math.atan2(e.y - G.y, e.x - G.x), fuego = tieneG('fuego') && G.tiros % 3 === 0;
  for (const a of tieneG('triple') ? [a0 - 0.18, a0, a0 + 0.18] : [a0])
    J.proy.push({ id: 'guardian', x: G.x, y: G.y - 22, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, v: 1.1, dano: S.dano, elem: fuego ? 'fuego' : 'viento', flecha: true,
      perfora: tieneG('perfora') ? 3 : 0, radio: fuego ? 30 : 0, tam: 4, tocados: new Set() });
  sonar('shot_flying', { vol: 0.25, min: 120 });
}
// Vínculo sagrado: cada flecha del Guardián que acierta te cura un poco
function golpeGuardian(id) { if (id === 'guardian' && nEx('vinculo') && Math.random() < 0.35) curar(0.5 * nEx('vinculo')); }
function dibujarGuardian() {
  const G = J.guardian; if (!G) return;
  const cu = 1 + Math.floor(G.paso) % 8;
  if (G.bendito > 0) { ctx.globalAlpha = 0.35 + 0.15 * Math.sin(J.tb * 8); ctx.drawImage(brillo('#ffe27a'), G.x - 26, G.y - 60, 52, 64); ctx.globalAlpha = 1; }
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(G.x, G.y, 10, 4, 0, 0, 6.28); ctx.fill();
  if (G.bendito > 0) dibujarPJTinte('guardian', G.x, G.y, G.dir, cu, 0.95, '#ffe27a', 0.3); else dibujarPJ('guardian', G.x, G.y, G.dir, cu, 0.95);
  // arco a la mano (la hoja LPC lo deja escondido de frente)
  const s = G.dir === 'izq' ? -1 : 1; ctx.strokeStyle = '#1a1424'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(G.x + 10 * s, G.y - 26, 9, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = '#a0784a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(G.x + 10 * s, G.y - 26, 9, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = '#e8e0cc'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(G.x + 10 * s + Math.cos(-1.2) * 9, G.y - 26 + Math.sin(-1.2) * 9); ctx.lineTo(G.x + 10 * s + Math.cos(1.2) * 9, G.y - 26 + Math.sin(1.2) * 9); ctx.stroke();
  const im = imagenTexto('Nv ' + J.nivel, '#ffe27a', false); ctx.drawImage(im, G.x - im.w / 2, G.y - 62, im.w, im.h);
}
// líneas para la pausa: nivel, daño, cadencia y lo que ya sabe
function lineasGuardian() {
  if (!J.guardian) return '';
  const S = statsGuardian(), li = (t, v, ic) => `<li>${ic ? `<img class="li-ico" src="${urlIcono(ic)}" alt="">` : ''}<b>${esc(t)}</b> ${esc(v)}</li>`;
  let h = li('Guardián', `Nv ${J.nivel} · ${Math.round(S.dano)} daño · ${(1 / S.cd).toFixed(1)} disparos/s`, 'x-guardian');
  for (const g of HAB_GUARDIAN) h += J.nivel >= g.nivel ? li('  ✓ ' + g.nombre, g.desc, null) : li('  🔒 ' + g.nombre, 'al nivel ' + g.nivel, null);
  return h;
}
