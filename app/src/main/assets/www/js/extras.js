'use strict';
// ─── v0.16: la Segadora (Clásico), el mercader errante, apuntado manual/semi, velocidad ×1.5 y vibración ───

// Vibración: la del teléfono (la APK ya pide VIBRATE) y la del mando si tiene motor. Se apaga en Opciones.
function vibrar(ms, fuerza = 0.6) {
  if (ajustes.vibrar === false) return;
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* sin vibración */ }
  try {
    for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.vibrationActuator && g.vibrationActuator.playEffect)
      g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: fuerza, weakMagnitude: fuerza / 2 }).catch(() => {});
  } catch (e) { /* mando sin motor */ }
}

// Apuntado: auto (al más cercano, como siempre), semi (al más cercano delante de ti; si no hay, hacia donde miras)
// y manual (siempre hacia donde miras, como en Vampire Survivors). Lo usan proyectiles, flechas, dagas y el tajo.
// dirección unitaria hacia el objetivo (según el modo de apuntado); sin objetivo, hacia donde miras (v0.39)
function dirApunte(p, r) {
  const o = apuntar(p, r); let dx = o ? o.x - p.x : p.fx, dy = o ? o.y - p.y : p.fy; const l = Math.hypot(dx, dy);
  return l ? [dx / l, dy / l] : [1, 0];
}
function apuntar(p, r) {
  r *= st.alcanceProy();   // mejora Alcance
  const mira = typeof MANDO !== 'undefined' && MANDO.mira && MANDO.mira[0];
  if (mira && (mira[0] || mira[1])) return { x: p.x + mira[0] * 100, y: p.y + mira[1] * 100 };   // stick derecho: apuntas tú
  const m = ajustes.apuntado || 'auto', l = Math.hypot(p.fx, p.fy);
  if (m === 'auto' || !l) return enemigoCercano(p.x, p.y, r);
  const frente = { x: p.x + p.fx / l * 100, y: p.y + p.fy / l * 100 };
  if (m === 'manual') return frente;
  let mejor = null, d = r * r;
  for (const e of J.enem) {
    if (e.muerto || e.brasero || e.segadora) continue;
    const dx = e.x - p.x, dy = e.y - p.y, q = dx * dx + dy * dy;
    if (q < d && (dx * p.fx + dy * p.fy) / l > 0.5 * Math.sqrt(q)) { d = q; mejor = e; }   // dentro de un cono de ±60°
  }
  return mejor || frente;
}

// Velocidad ×1.5 (como el modo rápido de los survivors): el bucle da dos pasos de ¾ para no atravesar paredes
const velocidadJuego = () => (J && ajustes.rapido ? 1.5 : 1);
function pintarBotonVel() { const b = document.getElementById('btn-vel'); if (b) { b.textContent = ajustes.rapido ? '×1.5' : '×1'; b.classList.toggle('on', !!ajustes.rapido); } }

// La Segadora: en Clásico, si al minuto 31 el Rey sigue vivo, viene ella; no se le puede herir y mata de un toque.
// Cada minuto que pase llega otra, más rápida.
function segadoraPaso() {
  if (J.modoJuego !== 'clasico' || !J.final || J.mundo !== 'pradera') return;
  if (J.t < MODOS.clasico.dur + 60 * (1 + (J.segadoras || 0))) return;
  J.segadoras = (J.segadoras || 0) + 1;
  const [x, y] = puntoLibre(J.p.x, J.p.y, 240, 300), e = crearEnemigo('fantasma', x, y, { escala: 2.1 });
  Object.assign(e, { hoja: 'liche', segadora: true, nombre: 'La Segadora', vel: 120 + J.segadoras * 25, dano: 65535, vida: 1, vidaMax: 1, xp: 0, mov: 'flota' });
  aviso('La Segadora viene por ti'); sonar('toll'); vibrar(500, 1); cam.temblor = 0.5;
  vfx('dark_impact_03', x, y - 30, 2);
}

// Mercader errante (en la Pradera): vende con el oro de la partida. Los precios suben con cada compra.
const TIENDA = [
  { id: 'cura', nombre: 'Poción de sangre', ico: 'st-charm', base: 15, txt: 'Recupera la mitad de tu vida.', fn: () => { curar(J.p.vidaMax * 0.5); sonar('heal'); } },
  { id: 'cargas', nombre: 'Dados marcados', ico: 'reroll', base: 20, txt: '+1 Rerrolar, +1 Saltar y +1 Desterrar.', fn: () => { J.cargas.rerrolar++; J.cargas.saltar++; J.cargas.desterrar++; sonar('select'); } },
  { id: 'iman', nombre: 'Imán de almas', ico: 'c-lodestone', base: 12, txt: 'Atrae toda la experiencia del mapa.', fn: () => { for (const g of J.gemas) g.atraida = true; sonar('op_magnet'); } },
  { id: 'mejora', nombre: 'Saber prohibido', ico: 'research', base: 35, txt: 'Elige una mejora como al subir de nivel.', fn: () => mostrarSubida(opcionesNivel(), 'Saber prohibido') },
];
const precioTienda = t => Math.round(t.base * (1 + 0.25 * (J.compras || 0)) * (1 + J.t / 1200));
function abrirTienda() {
  J.modo = 'elegir';
  const ops = TIENDA.map(t => ({ tipo: 'tienda', id: t.id, ico: t.ico })).concat([{ tipo: 'tienda', id: 'salir', ico: 'skip' }]);
  mostrarCartas('Mercader errante · tienes ' + Math.floor(J.oro) + ' oro', ops, o => {
    if (o.id === 'salir') { J.modo = 'juego'; return; }
    const t = TIENDA.find(x => x.id === o.id), pr = precioTienda(t);
    if (J.oro < pr) { sonar('error'); return abrirTienda(); }
    J.oro -= pr; J.compras = (J.compras || 0) + 1; J.modo = 'juego'; sonar('buy');
    t.fn();
    if (J.modo === 'juego' && o.id !== 'mejora') abrirTienda();   // sigue comprando hasta que salgas
  });
}
function cartaTienda(o) {
  if (o.id === 'salir') return { color: '#8a8aa6', titulo: 'Seguir el camino', sub: '', txt: 'Cerrar la tienda.' };
  const t = TIENDA.find(x => x.id === o.id), pr = precioTienda(t), ok = J.oro >= pr;
  return { color: ok ? '#ffd84a' : '#6b6680', titulo: t.nombre, sub: pr + ' oro' + (ok ? '' : ' · no te alcanza'), txt: t.txt };
}

// ─── v0.17: ataúdes con personajes secretos y desafío diario ───
// Cada mapa esconde un ataúd sellado (lejos del inicio) mientras su personaje siga bloqueado. Abrirlo lo libera para siempre.
const ATAUDES = { pradera: 'esqueleto', camposanto: 'liche', torre: 'carnicero' };
function ponerAtaud(out) {
  const pj = ATAUDES[J.mapa.id], b = J.mapa.bounds;
  if (!pj || desbloqueado(pj) || J.diario) return;
  for (let i = 0; i < 1500; i++) {   // lejos del inicio; si cuesta encontrar sitio, se acepta algo más cerca
    const x = azar(b.x0, b.x1), y = azar(b.y0, b.y1), lejos = i < 800 ? 900 : 550;
    if (!libreEn(x, y, 30) || Math.hypot(x - J.mapa.inicio[0], y - J.mapa.inicio[1]) < lejos || out.some(o => Math.hypot(o.x - x, o.y - y) < 160)) continue;
    out.push({ tipo: 'ataud', x: Math.round(x), y: Math.round(y), usado: false, prog: 0, t: 0, pj }); return;
  }
}
function abrirAtaud(o) {
  perfil.stats['ataud_' + o.pj] = 1; guardarPerfil();
  aviso('¡' + PERSONAJES[o.pj].nombre + ' despierta! Ya puedes jugar con él');
  sonar('op_bell'); sonar('op_achievement'); vibrar(300, 1); cam.temblor = 0.4; J.stats.ataudes = (J.stats.ataudes || 0) + 1;
  vfx('dark_impact_03', o.x, o.y - 20, 1.6); vfx('light_column_01', o.x, o.y, 1); particulas(o.x, o.y - 10, '#b06cff', 24, 120);
}
function dibujarAtaud(o) {   // ataúd de madera negra con cruz de plata
  ctx.save(); ctx.translate(o.x, o.y - 4);
  ctx.fillStyle = '#1b0f0d'; ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(12, -24); ctx.lineTo(9, 6); ctx.lineTo(-9, 6); ctx.lineTo(-12, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9c3d6'; ctx.fillRect(-1.5, -26, 3, 18); ctx.fillRect(-6, -21, 12, 3);
  ctx.globalAlpha = 0.25 + 0.2 * Math.sin(J.tb * 3); ctx.fillStyle = '#b06cff'; ctx.beginPath(); ctx.ellipse(0, 4, 18, 6, 0, 0, 6.28); ctx.fill();
  ctx.restore();
}

// Desafío diario: misma semilla de mapa, mismo mapa, modo y personaje para todos ese día; récord propio por fecha.
let RETO = null;
const fechaHoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function retoDiario(fecha = fechaHoy()) {
  let h = 2166136261; for (const c of fecha) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;   // FNV-1a
  const tomar = arr => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return arr[h % arr.length]; };
  const pjs = Object.keys(PERSONAJES).filter(k => !PERSONAJES[k].secreto);
  const r = { fecha, semilla: 'diario-' + fecha, mapa: tomar(Object.keys(MAPAS)), modo: tomar(['normal', 'normal', 'dificil']), pj: tomar(pjs) };
  r.extra = tomar(Object.keys(HABILIDADES).filter(k => !Object.values(PERSONAJES).some(P => P.habilidad === k)));   // arma extra del día
  return r;
}
const puntosReto = gano => Math.floor(J.t) * 2 + J.kills + J.nivel * 10 + J.brechas * 50 + (gano ? 1000 : 0);
function jugarDiario() {
  RETO = retoDiario(); sonar('confirm');
  nuevaPartida(RETO.pj); J.diario = RETO.fecha;
  if (!J.hab[RETO.extra]) J.hab[RETO.extra] = { nivel: 1, t: 1, evo: false };
  RETO = null; pantalla(null); aviso('Desafío diario · ' + fechaHoy());
}
// guarda el récord del día y devuelve la línea para la pantalla final
function cerrarDiario(gano) {
  if (!J.diario) return '';
  const pts = puntosReto(gano), d = perfil.diario && perfil.diario.fecha === J.diario ? perfil.diario : { fecha: J.diario, mejor: 0, intentos: 0 };
  const nuevo = pts > d.mejor; d.intentos++; if (nuevo) d.mejor = pts; perfil.diario = d; guardarPerfil();
  return `<div class="fin-reto">Desafío diario: <b>${pts}</b> puntos ${nuevo ? '<i class="record">¡Nuevo récord del día!</i>' : `(récord de hoy ${d.mejor})`}</div>`;
}

// ─── v0.20: Límite superado y familiares ───
// Límite superado (como el Limit Break de VS): con todo al máximo, mejoras pequeñas que se repiten sin fin.
const LIMITE = [
  { id: 'dano', t: '+4% daño', ico: 'c-knuckle', fn: () => { J.bon.dano += 0.04; } },
  { id: 'cd', t: '-2% recarga', ico: 'u-hourglass', fn: () => { J.bon.cd += 0.02; } },
  { id: 'area', t: '+4% área', ico: 'research', fn: () => { J.bon.area += 0.04; } },
  { id: 'vel', t: '+2% velocidad', ico: 'dash', fn: () => { J.bon.vel += 0.02; } },
  { id: 'crit', t: '+2% crítico', ico: 'target', fn: () => { J.bon.crit += 0.02; } },
  { id: 'vida', t: '+8 vida máxima', ico: 'st-charm', fn: () => { J.p.vidaMax += 8; curar(8); } },
  { id: 'xp', t: '+3% experiencia', ico: 'level', fn: () => { J.bon.xp += 0.03; } },
];
function opcionesLimite() {
  const ls = [...LIMITE].sort(() => Math.random() - 0.5).slice(0, 2).map(l => ({ tipo: 'limite', id: l.id }));
  return ls.concat([{ tipo: 'cura' }]);
}
function aplicarLimite(id) { LIMITE.find(l => l.id === id).fn(); J.limites = (J.limites || 0) + 1; sonar('op_reward'); }

// Familiares: se compran con oro en Preparar y te siguen toda la partida. Cada uno ayuda a su manera.
const FAMILIARES = {
  murcielago: { nombre: 'Murciélago', hoja: 'm_murcielago', precio: 300, desc: 'Muerde al enemigo más cercano y a veces te cura 1.' },
  fatuo: { nombre: 'Fuego fatuo', hoja: 'm_fatuo', precio: 250, desc: '+30% alcance para recoger y quema a quien toca.' },
  cuervo: { nombre: 'Cuervo', hoja: 'm_cuervo', precio: 350, desc: 'Cada 20 s trae monedas.' },
  ojo: { nombre: 'Ojo vigía', hoja: 'm_ojo', precio: 400, desc: 'Lanza un rayo de sombra cada 2 s.' },
};
const famElegido = () => (FAMILIARES[perfil.familiar] && (perfil.familiares || []).includes(perfil.familiar) ? perfil.familiar : null);
function familiarPaso(dt) {
  if (J.fam === undefined) { const f = famElegido(); J.fam = f ? { tipo: f, x: J.p.x - 24, y: J.p.y, t: 1, dir: 'abajo', paso: 0 } : null; }
  const F = J.fam; if (!F) return;
  const p = J.p, ox = p.x - 26 * (p.fx >= 0 ? 1 : -1), oy = p.y - 6, d = Math.hypot(ox - F.x, oy - F.y);
  if (d > 4) { F.x += (ox - F.x) * Math.min(1, dt * 4); F.y += (oy - F.y) * Math.min(1, dt * 4); F.paso += dt * 8; F.dir = Math.abs(ox - F.x) > Math.abs(oy - F.y) ? (ox > F.x ? 'der' : 'izq') : (oy > F.y ? 'abajo' : 'arriba'); }
  if (d > 400) { F.x = ox; F.y = oy; }
  const base = 8 * (1 + J.bon.dano) * (1 + J.nivel * 0.05);
  if ((F.t -= dt) > 0) return;
  if (F.tipo === 'murcielago') { F.t = 1.2; const e = enemigoCercano(F.x, F.y, 160); if (e) { golpear(e, base, 'sombra', 'fam'); vfx('dark_impact_01', e.x, e.y - 16, 0.4); if (Math.random() < 0.15) curar(1); } }
  else if (F.tipo === 'fatuo') { F.t = 0.5; cerca(F.x, F.y, 22, e => golpear(e, base * 0.6, 'fuego', 'fam')); }
  else if (F.tipo === 'cuervo') { F.t = 20; if (J.mundo === 'pradera') { for (let i = 0; i < 4; i++) J.monedas.push({ x: F.x + azar(-12, 12), y: F.y + azar(-8, 8), v: 2 }); sonar('coin', { vol: 0.4 }); } }
  else if (F.tipo === 'ojo') { F.t = 2; const e = enemigoCercano(F.x, F.y, 260); if (e) { const a = Math.atan2(e.y - F.y, e.x - F.x);
    J.proy.push({ id: 'fam', x: F.x, y: F.y - 20, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, v: 1.2, dano: base * 2, elem: 'sombra', perfora: 2, tam: 4, tocados: new Set() }); } }
}
const famIman = () => (J && J.fam && J.fam.tipo === 'fatuo' ? 1.3 : 1);
function dibujarFamiliar(F) {
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(F.x, F.y, 7, 3, 0, 0, 6.28); ctx.fill();
  dibujarPJ(FAMILIARES[F.tipo].hoja, F.x, F.y - 12 + Math.sin(J.tb * 4) * 2, F.dir, 1 + Math.floor(F.paso) % 8, 0.6);
}

// ─── v0.21: retos con reglas y finales por mapa ───
// Un reto se elige en Preparar y cambia las reglas de la partida; da +50% oro y, al ganarlo, su logro.
const RETOS = {
  solo_arma: { nombre: 'Un solo arma', desc: 'Solo subes tu arma inicial: no salen armas nuevas (sí pasivos).' },
  sin_cura: { nombre: 'Sin curación', desc: 'Nada te cura: ni bayas, ni pociones, ni pasivos.' },
  horda: { nombre: 'Horda', desc: 'El doble de enemigos en cada oleada.' },
  cristal: { nombre: 'Cuerpo de cristal', desc: '+50% de daño, pero tienes 1 de vida.' },
};
const reto = k => !!J && J.reto === k;
function empezarReto() {   // se llama al final de nuevaPartida
  J.reto = RETOS[perfil.reto] && !J.diario ? perfil.reto : null;
  if (!J.reto) return;
  J.mulOro *= 1.5;
  if (J.reto === 'cristal') { J.p.vida = J.p.vidaMax = 1; J.bon.dano += 0.5; }
}
// textos del final de cada mapa (se ven en la pantalla de victoria)
const FINALES = {
  pradera: 'La corona del Rey rueda entre la hierba. Las brechas de Valdren se cierran una a una, y por primera vez en años amanece sin humo.',
  camposanto: 'El Sepulturero cae en la fosa que cavó para ti. Las lápidas dejan de susurrar; los muertos vuelven a dormir… por ahora.',
  torre: 'La Gárgola madre se parte en mil piedras y la campana de la Torre suena sola una última vez. Nadie volverá a oír sus lamentos.',
};

// ─── v0.22: respaldo del progreso, créditos, historial y bestiario ───
// Respaldo: todo lo guardado (perfil, ajustes, récords y la partida en curso) en un código de texto que se copia o
// se descarga, y se pega para recuperarlo (en otra instalación u otro teléfono).
const CLAVES_RESPALDO = ['brechas.perfil', 'brechas.ajustes', 'brechas.records', 'brechas.partida'];
function codigoRespaldo() {
  const d = { v: 1, fecha: new Date().toISOString() };
  for (const k of CLAVES_RESPALDO) { const v = localStorage.getItem(k); if (v !== null) d[k] = v; }
  return 'BRECHAS1:' + btoa(unescape(encodeURIComponent(JSON.stringify(d))));
}
function leerRespaldo(txt) {   // devuelve el objeto o lanza error con un mensaje claro
  const t = String(txt || '').trim();
  if (!t.startsWith('BRECHAS1:')) throw new Error('Ese texto no es un respaldo de Brechas.');
  let d; try { d = JSON.parse(decodeURIComponent(escape(atob(t.slice(9))))); } catch (e) { throw new Error('El código está incompleto o dañado.'); }
  if (!d || d.v !== 1 || !d['brechas.perfil']) throw new Error('El respaldo no trae el perfil.');
  JSON.parse(d['brechas.perfil']);   // que el perfil sea JSON válido antes de tocar nada
  return d;
}
function pantallaRespaldo() {
  $('resp-codigo').value = codigoRespaldo(); $('resp-msg').textContent = ''; delete $('btn-resp-importar').dataset.ok; $('btn-resp-importar').textContent = 'Importar';
  pantalla('respaldo');
}
function importarRespaldo() {
  let d; try { d = leerRespaldo($('resp-codigo').value); } catch (e) { $('resp-msg').textContent = e.message; sonar('error'); return; }
  const b = $('btn-resp-importar');   // confirmación en la propia página (los diálogos del sistema no van bien en la app)
  if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = '¿Seguro? Toca otra vez'; $('resp-msg').textContent = 'Se reemplazará tu progreso actual por el del ' + String(d.fecha).slice(0, 10) + '.'; return; }
  for (const k of CLAVES_RESPALDO) { if (k in d) localStorage.setItem(k, d[k]); else localStorage.removeItem(k); }
  sonar('op_reward'); location.reload();
}
function copiarRespaldo() {
  const t = $('resp-codigo'); t.select();
  const ok = () => { $('resp-msg').textContent = 'Copiado. Guárdalo en una nota o mándatelo.'; sonar('confirm'); };
  if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, () => { document.execCommand('copy'); ok(); }); else { document.execCommand('copy'); ok(); }
}
function descargarRespaldo() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([codigoRespaldo()], { type: 'text/plain' }));
  a.download = 'brechas-respaldo-' + fechaHoy() + '.txt'; document.body.appendChild(a); a.click(); a.remove();
  $('resp-msg').textContent = 'Si no se descargó (en la app puede pasar), usa Copiar.';
}

// Créditos: resumen y las listas completas de los archivos CREDITOS-*.md
const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/(https?:\/\/[^\s)<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
function mdAHtml(texto) {
  return texto.split('\n').map(l => l.startsWith('# ') ? `<h3>${md(l.slice(2))}</h3>` : l.startsWith('## ') ? `<h4>${md(l.slice(3))}</h4>`
    : l.startsWith('- ') ? `<li>${md(l.slice(2))}</li>` : l.startsWith('|') ? (/^\|[-| ]+\|$/.test(l) ? '' : `<div class="cred-fila">${l.split('|').slice(1, -1).map(c => `<span>${md(c.trim())}</span>`).join('')}</div>`)
    : l.trim() ? `<p>${md(l)}</p>` : '').join('');
}
async function pantallaCreditos() {
  $('creditos-lista').innerHTML = `<p><b>Brechas Survivor</b> · código y diseño: moportor6-art, con Claude.</p>
    <p>Arte del mundo, iconos, cristales, monedas y sonidos: <b>PokéBonk</b> (Charcher) y su port de <b>JayElDragon</b>, con permiso.
    Música: autores de <b>PokéDive</b> y <b>JayElDragon</b>, con permiso. Efectos: <b>KanaWorks_AI</b>, con permiso.
    Personajes: <b>Universal LPC Spritesheet Character Generator</b> (CC-BY-SA / GPL). Monstruos y jefes grandes validados con <b>PixelHand</b> (MIT).</p>`;
  pantalla('creditos');
  for (const f of ['CREDITOS-MUSICA.md', 'CREDITOS-MUNDO.md', 'CREDITOS-LPC.md']) {
    try { const t = await (await fetch(f)).text(); $('creditos-lista').insertAdjacentHTML('beforeend', mdAHtml(t)); } catch (e) { /* sin ese archivo */ }
  }
}

// Historial: las últimas 20 partidas (se guarda al cerrar cada una)
function anotarHistorial(gano) {
  const top = Object.entries(J.danoPor || {}).filter(([k]) => HABILIDADES[k]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  perfil.historial = [{ f: Date.now(), pj: J.pj, mapa: J.mapa.id, modo: J.modoJuego, t: Math.floor(J.t), nivel: J.nivel, kills: J.kills, gano: !!gano,
    armas: top, reto: J.reto || null, diario: !!J.diario }, ...(perfil.historial || [])].slice(0, 20);
}
function pantallaHistorial() {
  const H = perfil.historial || [];
  $('historial-lista').innerHTML = H.length ? H.map(h => `<div class="hist${h.gano ? ' gano' : ''}">
      <div class="retrato" style="background-image:url(assets/pj/${h.pj}.png)"></div>
      <div><b>${h.gano ? '🏆 Victoria' : '☠ Caída'} · ${esc((PERSONAJES[h.pj] || {}).nombre || h.pj)}</b>
      <small>${new Date(h.f).toLocaleDateString('es-MX')} · ${esc((MAPAS[h.mapa] || {}).nombre || h.mapa)} · ${esc((MODOS[h.modo] || {}).nombre || h.modo)}${h.reto ? ' · Reto: ' + esc(RETOS[h.reto].nombre) : ''}${h.diario ? ' · Diario' : ''}</small>
      <span>${reloj(h.t)} · Nivel ${h.nivel} · ${h.kills} bajas</span></div>
      <div class="hist-armas">${h.armas.map(a => `<img src="${urlIcono(ICONO_HAB[a])}" alt="" title="${esc(HABILIDADES[a].nombre)}">`).join('')}</div></div>`).join('')
    : '<p class="sub">Todavía no hay partidas.</p>';
  pantalla('historial');
}

// Bestiario: una línea de historia para cada enemigo y jefe (se lee en el compendio cuando ya lo derrotaste)
const LORE = {
  ab_tumor: 'Carne de la brecha que aprendió a andar; al reventar suelta lenguas.', ab_lengua: 'Salta antes de que la veas.', ab_ojos: 'Mira y escupe; nunca parpadea a la vez.',
  ab_parpadeo: 'Existe a ratos, siempre cerca de ti.', ab_estrella: 'Una estrella caída que siguió con hambre.', ab_vacio: 'Su boca tira de todo lo que respira.',
  ab_zangano: 'Nunca vuela solo.', ab_obrera: 'Su quitina aguanta golpes que partirían un escudo.', ab_larva: 'Mátala antes de que eclosione.', ab_nucleo: 'El corazón de una brecha aberrante: pare sin descanso.',
  zombi: 'Campesinos de Valdren que no supieron morirse del todo.', esqueleto: 'Huesos limpios por la brecha; recuerdan cómo empuñar.',
  goblin: 'Saqueadores que llegaron detrás de la primera grieta.', lobo: 'Manadas hambrientas desde que el bosque huele a sangre.',
  orco: 'Mercenarios que cobran en carne.', rata: 'Del tamaño de un perro y el doble de rencor.', lagarto: 'Cazadores del desierto que cruzó la brecha.',
  calabaza: 'La cosecha del año en que nadie la recogió.', vampiro: 'Nobles viejos; muerden para seguir siendo jóvenes.', jabali: 'Colmillos que ya no distinguen árbol de hombre.',
  frankenstein: 'Cosido con lo que sobró del camposanto.', baba: 'Lo que queda cuando la lluvia cae sobre la brecha.', murcielago: 'Vuelan en nubes que tapan la luna.',
  cristalino: 'Sus alas se volvieron vidrio en la cueva.', fantasma: 'Lloran nombres que ya nadie recuerda.', fatuo: 'Luces que guían al viajero hacia el pantano.',
  escarcha: 'Un fatuo que se apagó en el glaciar y siguió andando.', magma: 'Una baba que durmió demasiado cerca del volcán.', lodo: 'Pantano con hambre.',
  ojo: 'Mira sin párpado. Nunca deja de mirar.', seta: 'Esporas que caminan en busca de cadáveres.', arana: 'Teje entre lápidas, caza entre ataúdes.',
  cuervo: 'Llega antes que la muerte y se queda después.', larva: 'Lo que la abominación deja crecer.', abominacion: 'Varias bocas, ningún nombre.',
  cabeza: 'Su cuerpo sigue buscándola en algún lugar.', curandero: 'Remienda a los monstruos con hilo de brecha. Mátala primero.', mano: 'Cortada por ladrona; sigue robando.',
  minotauro: 'Guardián de la Fragua, nunca encontró la salida.', troll: 'El pantano lo cura más rápido de lo que lo hieres.', liche: 'Cambió su alma por un libro.',
  lobo_escarcha: 'El primer lobo que aulló al glaciar… y el glaciar respondió.', rey_lagarto: 'Su corona creció de la roca de la cueva.',
  jabali_ancestral: 'El santuario lo adoró hasta volverlo dios.', caballero: 'Juró proteger Valdren; la brecha le quitó el nombre y el juramento.',
  carnicero: 'Atendía el mercado del pueblo. Sigue atendiendo.', madre_babas: 'Todas las babas vuelven a ella.', gargola: 'Cuidaba la Torre desde el techo; ahora la Torre es suya.',
  coloso: 'Los huesos del campanario se juntaron en uno solo.', ojo_abismo: 'Lo que mira desde el fondo de la brecha.', sepulturero: 'Cavó todas las tumbas del Camposanto. Le falta la tuya.',
};

// ─── v0.23: uniones de armas y eventos de mapa ───
// Unión (como en VS): dos armas evolucionadas se funden. La segunda deja libre su hueco y la primera pega ×2.2.
const FIRMA_TXT = { tajos: 'cortes en cruz sobre los más fuertes', tormenta: 'rayos del cielo sobre 6 enemigos', remolino: 'un remolino que arrastra y tritura',
  lluvia: 'una lluvia de 8 impactos', nova: 'dos ondas que empujan a todo', pilar: 'una columna que aplasta y aturde al más fuerte' };
const UNIONES = [   // (v0.36) el orden se conserva: el compendio guarda el índice
  { a: 'hacha', b: 'cruz', nombre: 'Juicio de acero', color: '#e8e0ff', firma: 'tajos', elem: 'luz' },
  { a: 'relampago', b: 'haz', nombre: 'Tormenta lunar', color: '#9ad8ff', firma: 'tormenta', elem: 'rayo' },
  { a: 'agua_bendita', b: 'espinas', nombre: 'Campo consagrado', color: '#9fe0ff', firma: 'remolino', elem: 'luz' },
  { a: 'latigo', b: 'drenar', nombre: 'Látigo sanguinario', color: '#ff3a4a', firma: 'tajos', elem: 'sombra' },
  { a: 'bola_fuego', b: 'grimorio', nombre: 'Biblioteca en llamas', color: '#ff8a2e', firma: 'lluvia', elem: 'fuego' },
  { a: 'tajo', b: 'filo_cruzado', nombre: 'Danza de mil filos', color: '#e8f0ff', firma: 'tajos', elem: 'viento' },
  { a: 'meteoro', b: 'nova_helada', nombre: 'Cometa de escarcha', color: '#bfefff', firma: 'lluvia', elem: 'hielo' },
  { a: 'escudo', b: 'martillo_sagrado', nombre: 'Bastión sagrado', color: '#ffe27a', firma: 'nova', elem: 'luz' },
  { a: 'lluvia_flechas', b: 'flecha_explosiva', nombre: 'Lluvia incendiaria', color: '#ffb040', firma: 'lluvia', elem: 'fuego' },
  { a: 'esqueletos', b: 'calavera_aullante', nombre: 'Legión aullante', color: '#c8b0ff', firma: 'nova', elem: 'sombra' },
  { a: 'torbellino', b: 'grito_guerra', nombre: 'Huracán de guerra', color: '#ffcf8a', firma: 'remolino', elem: 'viento' },
  { a: 'dagas', b: 'bomba_humo', nombre: 'Danza de sombras', color: '#8a7aa8', firma: 'tajos', elem: 'sombra' },
  { a: 'enredadera', b: 'espinas', nombre: 'Jardín de espinas', color: '#8be04e', firma: 'pilar', elem: 'veneno' },
  { a: 'cancion', b: 'tambor', nombre: 'Gran sinfonía', color: '#ffd84a', firma: 'nova', elem: 'viento' },
  { a: 'bendicion', b: 'aura_sagrada', nombre: 'Santuario vivo', color: '#fff2a8', firma: 'pilar', elem: 'luz' },
  { a: 'rafaga_punos', b: 'corte_viento', nombre: 'Puño del vendaval', color: '#d8f8ff', firma: 'remolino', elem: 'viento' },
  { a: 'frasco_acido', b: 'nube', nombre: 'Plaga alquímica', color: '#a8f04a', firma: 'lluvia', elem: 'veneno' },
  { a: 'totem', b: 'halcon', nombre: 'Tótem de las bestias', color: '#9ad8ff', firma: 'tormenta', elem: 'rayo' },
  { a: 'ballesta', b: 'cruz', nombre: 'Cruzada', color: '#fff2c8', firma: 'pilar', elem: 'luz' },
  { a: 'hacha', b: 'latigo', nombre: 'Matadero', color: '#c02030', firma: 'tajos', elem: 'sombra' },
  { a: 'grimorio', b: 'nova_helada', nombre: 'Grimorio glacial', color: '#a8c8ff', firma: 'pilar', elem: 'hielo' },
];
for (const u of UNIONES) u.desc = `${HABILIDADES[u.a].nombre} y ${HABILIDADES[u.b].nombre} se funden: las dos siguen atacando (×1.5), liberas un hueco de arma y cada 7 s: ${FIRMA_TXT[u.firma]}.`;
const libreUnion = id => J.hab[id] && J.hab[id].evo && !J.hab[id].union && !J.hab[id].absorbida && !sinergiaDe(id);
const opcionesUnion = () => UNIONES.map((u, i) => ({ u, i })).filter(({ u }) => libreUnion(u.a) && libreUnion(u.b)).map(({ i }) => ({ tipo: 'union', id: i }));
function aplicarUnion(i) {   // la segunda queda absorbida: sigue atacando pero ya no ocupa hueco
  const u = UNIONES[i]; J.hab[u.b].absorbida = u.a; J.hab[u.a].union = u.nombre; J.hab[u.a].unionId = i; J.hab[u.a].firmaT = 2;
  J.stats.uniones = (J.stats.uniones || 0) + 1; (perfil.comp.union = perfil.comp.union || {})[i] = 1;
  sonar('fusion'); sonar('op_evolve'); vfx('light_column_01', J.p.x, J.p.y, 1.4); texto(J.p.x, J.p.y - 70, 'Unión: ' + u.nombre, u.color, true); vibrar(200, 1);
  J.marcas.push({ tipo: 'onda', x: J.p.x, y: J.p.y - 6, r: 160, color: u.color, v: 0.6, max: 0.6 });
}
const multUnion = H => (H.union || H.absorbida ? 1.5 : 1);
const huecosHab = () => Object.keys(J.hab).filter(id => !J.hab[id].absorbida).length;

// Eventos de mapa: desde el minuto 4, cada ~5 min, unos segundos con reglas distintas y mejor botín (solo en el mapa).
const EVENTOS_MAPA = {
  luna: { nombre: 'Luna de sangre', dur: 60, aviso: 'Luna de sangre: enemigos +50% vida, el doble de experiencia', color: 'rgba(120,0,10,0.22)' },
  eclipse: { nombre: 'Eclipse', dur: 45, aviso: 'Eclipse: no ves lejos, pero tus críticos +20% y ellos más lentos', color: null },
  oro: { nombre: 'Lluvia de oro', dur: 30, aviso: 'Lluvia de oro: cada enemigo suelta una moneda', color: 'rgba(255,200,40,0.08)' },
};
const evMapa = k => !!J && !!J.evMapa && J.evMapa.id === k;
function eventosMapaPaso(dt) {
  if (J.mundo !== 'pradera' || J.final) { return; }
  if (J.evMapa) { if ((J.evMapa.t -= dt) <= 0) { aviso(EVENTOS_MAPA[J.evMapa.id].nombre + ' terminó'); J.evMapa = null; } return; }
  if (J.evMapaT === undefined) J.evMapaT = 240;
  if (J.t < J.evMapaT) return;
  const id = elegir(Object.keys(EVENTOS_MAPA)); J.evMapa = { id, t: EVENTOS_MAPA[id].dur }; J.evMapaT = J.t + EVENTOS_MAPA[id].dur + azar(240, 330);
  aviso(EVENTOS_MAPA[id].aviso); sonar(id === 'oro' ? 'op_reward' : 'toll'); vibrar(150, 0.6);
  J.stats.eventosMapa = (J.stats.eventosMapa || 0) + 1;
}
function dibujarEventoMapa() {   // tinte de pantalla (va después de dibujar el mundo, en coordenadas de pantalla)
  if (!J || !J.evMapa) return;
  const c = EVENTOS_MAPA[J.evMapa.id].color; if (!c) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = c; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
}

// ─── v0.25: botón de cámara 🔍 (se mueve con Editar HUD). Cada toque aleja un paso; tras el más lejano vuelve a «Cerca».
// Guarda el zoom de la orientación actual (horizontal y vertical recuerdan cada uno el suyo).
function cambiarZoom() {
  const k = esVertical() ? 'zoomV' : 'zoom', vals = ZOOMS.map(z => z[0]), i = vals.indexOf(zoomActual());
  const nuevo = vals[(i <= 0 ? vals.length : i) - 1];   // hacia más lejos
  ajustes[k] = nuevo; guardarAjustes(); redimensionar(); pintarBotonZoom(); sonar('select');
  if (J) aviso('Cámara: ' + ZOOMS.find(z => z[0] === nuevo)[1]);
}
function pintarBotonZoom() { const b = document.getElementById('btn-zoom'); if (b) b.innerHTML = '🔍<small>' + zoomActual() + '</small>'; }
addEventListener('resize', pintarBotonZoom);
