'use strict';
// ─── Progreso entre partidas: oro guardado, mejoras permanentes, desbloqueo de personajes, logros y misiones diarias ───
// Todo se guarda en el teléfono (localStorage 'brechas.perfil'). El oro que recoges en la partida se guarda entero al
// terminar (lo que gastes en cofres dentro de la partida no se descuenta).
const PERFIL_KEY = 'brechas.perfil';
const MEJORAS_PERM = {
  vigor: { nombre: 'Vigor', txt: n => `+${10 * n} de vida`, max: 5, precio: 60 },
  poder: { nombre: 'Poder', txt: n => `+${5 * n}% daño`, max: 5, precio: 80 },
  celeridad: { nombre: 'Celeridad', txt: n => `+${4 * n}% velocidad`, max: 5, precio: 60 },
  sabiduria: { nombre: 'Sabiduría', txt: n => `+${6 * n}% experiencia`, max: 5, precio: 70 },
  fortuna: { nombre: 'Fortuna', txt: n => `+${12 * n}% oro`, max: 5, precio: 70 },
  atraccion: { nombre: 'Atracción', txt: n => `+${15 * n}% alcance para recoger`, max: 3, precio: 50 },
  presteza: { nombre: 'Presteza', txt: n => `-${3 * n}% recarga`, max: 5, precio: 90 },
  segunda_vida: { nombre: 'Segunda vida', txt: n => (n ? 'Revives una vez con media vida' : 'Revivir una vez por partida'), max: 1, precio: 600 },
};
const precioMejora = (id, n) => Math.round(MEJORAS_PERM[id].precio * Math.pow(n + 1, 1.5));
const LOGROS = [
  { id: 'primera', txt: 'Juega tu primera partida', ok: s => s.partidas >= 1, oro: 30 },
  { id: 'k500', txt: 'Derrota a 500 enemigos (total)', ok: s => s.kills >= 500, oro: 60 },
  { id: 'k3000', txt: 'Derrota a 3000 enemigos (total)', ok: s => s.kills >= 3000, oro: 150 },
  { id: 'k15000', txt: 'Derrota a 15000 enemigos (total)', ok: s => s.kills >= 15000, oro: 400 },
  { id: 'brecha1', txt: 'Cierra tu primera brecha', ok: s => s.brechas >= 1, oro: 60 },
  { id: 'brecha10', txt: 'Cierra 10 brechas (total)', ok: s => s.brechas >= 10, oro: 200 },
  { id: 't5', txt: 'Sobrevive 5 minutos', ok: s => s.mejorTiempo >= 300, oro: 60 },
  { id: 't10', txt: 'Sobrevive 10 minutos', ok: s => s.mejorTiempo >= 600, oro: 150 },
  { id: 'rey', txt: 'Vence al Rey de las brechas', ok: s => s.victorias >= 1, oro: 500 },
  { id: 'cofres25', txt: 'Abre 25 cofres (total)', ok: s => s.cofres >= 25, oro: 120 },
  { id: 'santuarios15', txt: 'Usa 15 santuarios (total)', ok: s => s.santuarios >= 15, oro: 120 },
  { id: 'desafio3', txt: 'Vence 3 desafíos del altar (total)', ok: s => s.desafios >= 3, oro: 150 },
  { id: 'nivel30', txt: 'Llega al nivel 30 en una partida', ok: s => s.nivelMax >= 30, oro: 150 },
  { id: 'evo', txt: 'Evoluciona una habilidad', ok: s => s.evos >= 1, oro: 100 },
  { id: 'sin', txt: 'Crea una sinergia', ok: s => s.sinergias >= 1, oro: 100 },
];
// misiones diarias: 3 al día (las mismas todo el día); se cumplen en una sola partida
const MISIONES = [
  { id: 'kills', txt: n => `Derrota a ${n} enemigos en una partida`, ns: [300, 500, 800], oro: 80, val: J => J.kills },
  { id: 'brechas', txt: n => `Cierra ${n} brecha${n > 1 ? 's' : ''} en una partida`, ns: [1, 2], oro: 100, val: J => J.brechas },
  { id: 'cofres', txt: n => `Abre ${n} cofres en una partida`, ns: [2, 4], oro: 70, val: J => J.stats.cofres },
  { id: 'santuarios', txt: n => `Usa ${n} santuarios en una partida`, ns: [2, 3], oro: 70, val: J => J.stats.santuarios },
  { id: 'nivel', txt: n => `Llega al nivel ${n}`, ns: [15, 20], oro: 80, val: J => J.nivel },
  { id: 'tiempo', txt: n => `Sobrevive ${n / 60} minutos`, ns: [300, 480], oro: 90, val: J => J.t },
  { id: 'desafio', txt: () => 'Vence un desafío del altar', ns: [1], oro: 90, val: J => J.stats.desafios },
];

let perfil = { oro: 0, mejoras: {}, logros: {}, comprados: [], stats: {}, misiones: { dia: '', lista: [] } };
try { Object.assign(perfil, JSON.parse(localStorage.getItem(PERFIL_KEY)) || {}); } catch (e) { /* perfil nuevo */ }
perfil.stats = Object.assign({ kills: 0, brechas: 0, partidas: 0, victorias: 0, mejorTiempo: (() => { try { return JSON.parse(localStorage.getItem('brechas.records')).mejorTiempo || 0; } catch (e) { return 0; } })(), cofres: 0, santuarios: 0,
  desafios: 0, nivelMax: 0, evos: 0, sinergias: 0 }, perfil.stats);
const guardarPerfil = () => { try { localStorage.setItem(PERFIL_KEY, JSON.stringify(perfil)); } catch (e) { /* sin guardado */ } };

function misionesDeHoy() {
  const hoy = new Date().toISOString().slice(0, 10);
  if (perfil.misiones.dia !== hoy) {
    let semilla = [...hoy].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
    const rnd = () => ((semilla = (semilla * 1103515245 + 12345) >>> 0) / 4294967296);
    const pool = MISIONES.slice(), lista = [];
    while (lista.length < 3) { const m = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; lista.push({ id: m.id, n: m.ns[Math.floor(rnd() * m.ns.length)], hecha: false }); }
    perfil.misiones = { dia: hoy, lista };
    guardarPerfil();
  }
  return perfil.misiones.lista;
}
const desbloqueado = id => { const P = PERSONAJES[id]; return !P.req || perfil.comprados.includes(id) || perfil.stats[P.req.stat] >= P.req.n; };

// al empezar: mejoras permanentes sobre la partida
function aplicarMejoras() {
  const m = id => perfil.mejoras[id] || 0;
  J.p.vidaMax += 10 * m('vigor'); J.p.vida = J.p.vidaMax;
  J.bon.dano += 0.05 * m('poder'); J.bon.vel += 0.04 * m('celeridad'); J.bon.xp += 0.06 * m('sabiduria'); J.bon.cd += 0.03 * m('presteza');
  J.bon.iman = 0.15 * m('atraccion'); J.mulOro = 1 + 0.12 * m('fortuna'); J.p.extra = m('segunda_vida');
}

// al terminar (o al salir al menú): guarda el oro y las estadísticas; devuelve lo que hay que contar en pantalla
function cerrarPartida(gano) {
  if (!J || J.cerrada) return null;
  J.cerrada = true;
  const s = perfil.stats, oroAntes = perfil.oro;
  s.partidas++; s.kills += J.kills; s.brechas += J.brechas; s.cofres += J.stats.cofres; s.santuarios += J.stats.santuarios; s.desafios += J.stats.desafios;
  s.evos += J.stats.evos || 0; s.sinergias += J.stats.sinergias || 0;
  s.mejorTiempo = Math.max(s.mejorTiempo, Math.floor(J.t)); s.nivelMax = Math.max(s.nivelMax, J.nivel);
  if (gano) s.victorias++;
  perfil.oro += Math.round(J.oroGanado || 0);
  const nuevos = [];
  for (const l of LOGROS) if (!perfil.logros[l.id] && l.ok(s)) { perfil.logros[l.id] = true; perfil.oro += l.oro; nuevos.push(`Logro: ${l.txt} (+${l.oro} oro)`); }
  for (const m of misionesDeHoy()) {
    const M = MISIONES.find(x => x.id === m.id);
    if (!m.hecha && M.val(J) >= m.n) { m.hecha = true; perfil.oro += M.oro; nuevos.push(`Misión: ${M.txt(m.n)} (+${M.oro} oro)`); }
  }
  for (const id in PERSONAJES) if (PERSONAJES[id].req && !perfil.comprados.includes(id) && s[PERSONAJES[id].req.stat] >= PERSONAJES[id].req.n && !perfil.logros['pj_' + id]) {
    perfil.logros['pj_' + id] = true; nuevos.push('¡Desbloqueaste a ' + PERSONAJES[id].nombre + '!');
  }
  guardarPerfil();
  return { oro: perfil.oro - oroAntes, total: perfil.oro, nuevos };
}

// ── Pantallas ──
function pantallaMejoras() {
  const cont = $('mejoras-lista'); cont.innerHTML = '';
  $('mejoras-oro').textContent = `Oro: ${perfil.oro}`;
  for (const [id, M] of Object.entries(MEJORAS_PERM)) {
    const n = perfil.mejoras[id] || 0, lleno = n >= M.max, precio = precioMejora(id, n);
    const b = document.createElement('button');
    b.className = 'carta mejora'; b.disabled = lleno || perfil.oro < precio;
    b.innerHTML = `<b>${esc(M.nombre)}</b><small>Nivel ${n}/${M.max}</small><span>${esc(M.txt(Math.max(1, n)))}</span><em>${lleno ? 'Al máximo' : precio + ' oro'}</em>`;
    b.onclick = () => { if (perfil.oro < precio || lleno) return; perfil.oro -= precio; perfil.mejoras[id] = n + 1; guardarPerfil(); sonar('op_reward'); pantallaMejoras(); };
    cont.appendChild(b);
  }
  pantalla('mejoras');
}
function pantallaLogros() {
  let h = '<h3>Misiones de hoy</h3>';
  for (const m of misionesDeHoy()) { const M = MISIONES.find(x => x.id === m.id); h += `<li class="${m.hecha ? 'hecho' : ''}">${m.hecha ? '✔' : '○'} ${esc(M.txt(m.n))} <em>${M.oro} oro</em></li>`; }
  h += '<h3>Logros</h3>';
  for (const l of LOGROS) h += `<li class="${perfil.logros[l.id] ? 'hecho' : ''}">${perfil.logros[l.id] ? '✔' : '○'} ${esc(l.txt)} <em>${l.oro} oro</em></li>`;
  $('logros-lista').innerHTML = h;
  pantalla('logros');
}
