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
  reflejos: { nombre: 'Reflejos', txt: n => `+${2 * n}% esquiva`, max: 5, precio: 90 },
  coraza: { nombre: 'Coraza', txt: n => `+${n} armadura`, max: 3, precio: 120 },
  precision: { nombre: 'Precisión', txt: n => `+${2 * n}% crítico`, max: 5, precio: 80 },
  recuperacion: { nombre: 'Recuperación', txt: n => `+${(0.1 * n).toFixed(1)} vida/s`, max: 5, precio: 90 },
  alcance_proy: { nombre: 'Alcance', txt: n => `+${10 * n}% alcance de proyectiles`, max: 5, precio: 90 },
  rebote: { nombre: 'Rebote', txt: n => `Proyectiles rebotan a ${n} enemigo${n > 1 ? 's' : ''} más`, max: 3, precio: 250 },
  relanzar: { nombre: 'Más opciones', txt: n => `+${n} relanzar y +${n} saltar por partida`, max: 2, precio: 150 },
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
  { id: 'maldito', txt: 'Vence al Rey con Maldición 3 o más', ok: s => s.victoriaMaldita >= 3, oro: 400 },
  { id: 'clasico', txt: 'Gana el modo Clásico (30 minutos)', ok: s => s.victoriaClasico >= 1, oro: 600 },
  { id: 'dificil', txt: 'Gana el modo Difícil', ok: s => s.victoriaDificil >= 1, oro: 500 },
  { id: 'infinito', txt: 'Aguanta 25 minutos en Infinito', ok: s => s.mejorInfinito >= 1500, oro: 400 },
  { id: 'eco', txt: 'Vence a tu propio eco', ok: s => s.ecos >= 1, oro: 150 },
  { id: 'colosal', txt: 'Cierra una brecha de riesgo ☠☠☠', ok: s => s.anomalias >= 1, oro: 120 },
  { id: 'aberrante', txt: 'Cierra 3 brechas aberrantes (total)', ok: s => (s.aberrantes || 0) >= 3, oro: 150 },
  { id: 'invasor', txt: 'Derrota a 3 jefes invasores (total)', ok: s => s.invasores >= 3, oro: 100 },
  { id: 'arcanas5', txt: 'Prueba 5 arcanas distintas', ok: () => Object.keys(perfil.comp.arcanas || {}).length >= 5, oro: 120 },
  { id: 'arcanas10', txt: 'Prueba las 10 arcanas', ok: () => Object.keys(perfil.comp.arcanas || {}).length >= 10, oro: 300 },
  { id: 'ataud1', txt: 'Abre un ataúd sellado', ok: s => s.ataudes >= 1, oro: 150 },
  { id: 'ataud3', txt: 'Libera a los tres personajes secretos', ok: s => s.ataudes >= 3, oro: 500 },
  { id: 'diario', txt: 'Juega un desafío diario', ok: s => s.diarios >= 1, oro: 60 },
  { id: 'diario7', txt: 'Juega 7 desafíos diarios (total)', ok: s => s.diarios >= 7, oro: 250 },
  { id: 'segadora', txt: 'Ve a la Segadora cara a cara', ok: s => s.segadoras >= 1, oro: 100 },
  { id: 'mercader', txt: 'Compra 15 veces al mercader (total)', ok: s => s.compras >= 15, oro: 120 },
  { id: 'torre', txt: 'Vence a la Gárgola madre en la Torre', ok: s => s.victoriaTorre >= 1, oro: 400 },
  { id: 'armas10', txt: 'Usa las 10 armas nuevas', ok: () => ['agua_bendita', 'latigo', 'hacha', 'cruz', 'grimorio', 'relampago', 'drenar', 'granada', 'espinas', 'haz'].every(k => perfil.comp.hab[k]), oro: 200 },
  { id: 'reto_solo_arma', txt: 'Gana el reto «Un solo arma»', ok: s => s.reto_solo_arma >= 1, oro: 300 },
  { id: 'reto_sin_cura', txt: 'Gana el reto «Sin curación»', ok: s => s.reto_sin_cura >= 1, oro: 300 },
  { id: 'reto_horda', txt: 'Gana el reto «Horda»', ok: s => s.reto_horda >= 1, oro: 300 },
  { id: 'reto_cristal', txt: 'Gana el reto «Cuerpo de cristal»', ok: s => s.reto_cristal >= 1, oro: 500 },
  { id: 'sepulturero', txt: 'Vence al Sepulturero en el Camposanto', ok: s => s.victoriaCamposanto >= 1, oro: 400 },
  { id: 'destrozos', txt: 'Rompe 50 árboles o rocas (total)', ok: s => s.destrozos >= 50, oro: 150 },
  { id: 'clases4', txt: 'Desbloquea al Monje, la Alquimista, el Chamán y la Inquisidora', ok: () => ['monje', 'alquimista', 'chaman', 'inquisidora'].every(desbloqueado), oro: 400 },
  { id: 'union', txt: 'Une dos armas evolucionadas', ok: s => s.uniones >= 1, oro: 200 },
  { id: 'eventos5', txt: 'Sobrevive a 5 eventos de mapa (total)', ok: s => s.eventosMapa >= 5, oro: 150 },
  { id: 'comp', txt: 'Descubre 12 sinergias en el compendio', ok: () => Object.keys(perfil.comp.sin).length >= 12, oro: 200 },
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

let perfil = { oro: 0, mejoras: {}, logros: {}, comprados: [], stats: {}, misiones: { dia: '', lista: [] }, comp: {}, eco: null };
try { Object.assign(perfil, JSON.parse(localStorage.getItem(PERFIL_KEY)) || {}); } catch (e) { /* perfil nuevo */ }
perfil.stats = Object.assign({ kills: 0, brechas: 0, partidas: 0, victorias: 0, mejorTiempo: (() => { try { return JSON.parse(localStorage.getItem('brechas.records')).mejorTiempo || 0; } catch (e) { return 0; } })(), cofres: 0, santuarios: 0,
  desafios: 0, nivelMax: 0, evos: 0, sinergias: 0, ecos: 0, anomalias: 0, invasores: 0, victoriaMaldita: 0, victoriaClasico: 0, victoriaDificil: 0, mejorInfinito: 0,
  ataudes: 0, diarios: 0, segadoras: 0, compras: 0, victoriaTorre: 0, victoriaCamposanto: 0 }, perfil.stats);
perfil.modo = perfil.modo || 'normal'; perfil.mapa = perfil.mapa || 'pradera';
perfil.familiares = perfil.familiares || []; perfil.trajes = perfil.trajes || {}; perfil.trajesComprados = perfil.trajesComprados || []; perfil.maldicion = perfil.maldicion || 0;
perfil.comp = Object.assign({ enem: {}, hab: {}, evo: {}, sin: {} }, perfil.comp);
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
  J.armBase = (J.armBase || 0) + m('coraza'); J.bon.crit += 0.02 * m('precision'); J.cargas.rerrolar += m('relanzar'); J.cargas.saltar += m('relanzar');   // (v0.39; Reflejos y Recuperación van en st)
}

// al terminar (o al salir al menú): guarda el oro y las estadísticas; devuelve lo que hay que contar en pantalla
function cerrarPartida(gano) {
  if (!J || J.cerrada) return null;
  J.cerrada = true;
  const s = perfil.stats, oroAntes = perfil.oro;
  s.partidas++; s.kills += J.kills; s.brechas += J.brechas; s.cofres += J.stats.cofres; s.santuarios += J.stats.santuarios; s.desafios += J.stats.desafios;
  s.evos += J.stats.evos || 0; s.sinergias += J.stats.sinergias || 0;
  s.ecos += J.stats.ecos || 0; s.anomalias += J.stats.anomalias || 0; s.aberrantes = (s.aberrantes || 0) + (J.stats.aberrantes || 0); s.invasores += J.stats.invasores || 0;
  s.uniones = (s.uniones || 0) + (J.stats.uniones || 0); s.eventosMapa = (s.eventosMapa || 0) + (J.stats.eventosMapa || 0);
  s.destrozos = (s.destrozos || 0) + (J.stats.destrozos || 0); s.curado = Math.round((s.curado || 0) + (J.stats.curado || 0));
  s.ataudes += J.stats.ataudes || 0; s.diarios += J.diario ? 1 : 0; s.segadoras += J.segadoras || 0; s.compras += J.compras || 0;
  if (gano && J.reto) s['reto_' + J.reto] = (s['reto_' + J.reto] || 0) + 1;
  if (gano && J.mapa.id === 'torre') s.victoriaTorre++; if (gano && J.mapa.id === 'camposanto') s.victoriaCamposanto++;
  guardarEco();
  s.mejorTiempo = Math.max(s.mejorTiempo, Math.floor(J.t)); s.nivelMax = Math.max(s.nivelMax, J.nivel);
  if (gano) { s.victorias++; s.victoriaMaldita = Math.max(s.victoriaMaldita, J.maldicion || 0); if (J.modoJuego === 'clasico') s.victoriaClasico++; if (J.modoJuego === 'dificil') s.victoriaDificil++; }
  if (J.modoJuego === 'infinito') s.mejorInfinito = Math.max(s.mejorInfinito, Math.floor(J.t));
  perfil.oro += Math.round(J.oroGanado || 0);
  anotarHistorial(gano);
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
    b.innerHTML = `<div class="carta-ico"><img src="${urlIcono(ICONO_MEJ[id])}" alt=""></div><b>${esc(M.nombre)}</b><small>Nivel ${n}/${M.max}</small><span>${esc(M.txt(Math.max(1, n)))}</span><em>${lleno ? 'Al máximo' : precio + ' oro'}</em>`;
    b.onclick = () => { if (perfil.oro < precio || lleno) return; perfil.oro -= precio; perfil.mejoras[id] = n + 1; guardarPerfil(); sonar('op_reward'); pantallaMejoras(); };
    cont.appendChild(b);
  }
  pantalla('mejoras');
}
function pantallaLogros() {
  let h = '<h3>Misiones de hoy</h3>';
  for (const m of misionesDeHoy()) { const M = MISIONES.find(x => x.id === m.id); h += `<li class="${m.hecha ? 'hecho' : ''}"><img class="li-ico" src="${urlIcono('mission')}" alt="">${m.hecha ? '✔' : '○'} ${esc(M.txt(m.n))} <em>${M.oro} oro</em></li>`; }
  h += '<h3>Logros</h3>';
  for (const l of LOGROS) h += `<li class="${perfil.logros[l.id] ? 'hecho' : ''}"><img class="li-ico" src="${urlIcono(ICONO_LOGRO[l.id] || 'record')}" alt="">${perfil.logros[l.id] ? '✔' : '○'} ${esc(l.txt)} <em>${l.oro} oro</em></li>`;
  $('logros-lista').innerHTML = h;
  pantalla('logros');
}

// ── Compendio: enemigos, jefes, habilidades, evoluciones y sinergias descubiertas ──
const NOMBRES_ENEM = { ab_tumor: 'Tumor andante', ab_lengua: 'Lengua saltarina', ab_ojos: 'Racimo de ojos', ab_parpadeo: 'Parpadeo', ab_estrella: 'Estrella hambrienta', ab_vacio: 'Boca del vacío', ab_zangano: 'Zángano carmesí', ab_obrera: 'Obrera de quitina', ab_larva: 'Larva de colmena', ab_nucleo: 'Núcleo de la brecha', zombi: 'Zombi', esqueleto: 'Esqueleto', goblin: 'Goblin', lobo: 'Lobo', orco: 'Orco', rata: 'Rata gigante', lagarto: 'Hombre lagarto',
  calabaza: 'Calabaza maldita', vampiro: 'Vampiro', jabali: 'Jabalí', frankenstein: 'Frankenstein', baba: 'Baba del prado', murcielago: 'Murciélago',
  cristalino: 'Murciélago de cristal', fantasma: 'Fantasma', fatuo: 'Fuego fatuo', escarcha: 'Fatuo de escarcha', magma: 'Baba de magma', lodo: 'Lodo podrido', ojo: 'Ojo errante', seta: 'Seta andante',
  arana: 'Araña de cripta', cuervo: 'Cuervo carroñero', larva: 'Larva', abominacion: 'Abominación', cabeza: 'Cabeza flotante', mano: 'Mano cortada', curandero: 'Curandera de la brecha' };
function pantallaCompendio() {
  const C = perfil.comp, sec = (titulo, items) => `<h3>${titulo} · ${items.filter(i => i.ok).length}/${items.length}</h3><div class="comp">` +
    items.map(i => `<div class="${i.ok ? '' : 'no'}">${i.ico ? `<img class="comp-ico" src="${urlIcono(i.ico)}" alt=""${i.ok ? '' : ' style="filter:brightness(0)"'}>` : ''}${i.hoja ? `<div class="mini" style="background-image:url(assets/pj/${i.hoja}.png)${i.ok ? '' : ';filter:brightness(0)'}"></div>` : ''}${i.ok ? esc(i.t) : '???'}${i.ok && i.n ? `<br><small>${i.n}</small>` : ''}</div>`).join('') + '</div>';
  const els = Object.keys(ELEMENTOS), sin = [];
  for (let i = 0; i < els.length; i++) for (let k = i + 1; k < els.length; k++) { const key = [els[i], els[k]].sort().join('+');
    sin.push({ ok: C.sin[key], t: nombreSinergia(els[i], els[k]), n: ELEMENTOS[els[i]].nombre + ' + ' + ELEMENTOS[els[k]].nombre + ' · ' + FORMA_TXT[formaSinergia(els[i], els[k])] }); }
  $('compendio-lista').innerHTML =
    sec('Enemigos', Object.keys(ENEMIGOS).map(id => ({ ok: C.enem[id], t: NOMBRES_ENEM[id] || id, hoja: ENEMIGOS[id].hoja, n: C.enem[id] + ' derrotados' + (C.enem[id] && LORE[id] ? ' · ' + LORE[id] : '') }))) +
    sec('Jefes', Object.keys(JEFES).filter(id => id !== 'eco').map(id => ({ ok: C.enem[id], t: JEFES[id].nombre, hoja: JEFES[id].hoja, n: C.enem[id] + ' veces' + (C.enem[id] && LORE[id] ? ' · ' + LORE[id] : '') }))) +
    sec('Armas y habilidades', Object.keys(HABILIDADES).map(id => ({ ok: C.hab[id], t: HABILIDADES[id].nombre, ico: ICONO_HAB[id],
      n: ELEMENTOS[HABILIDADES[id].elem].nombre + ' · ' + (HABILIDADES[id].propia ? 'propia de ' + PERSONAJES[HABILIDADES[id].propia].nombre : 'la aprenden: ' + Object.keys(CLASES).filter(pj => CLASES[pj].includes(id)).map(pj => PERSONAJES[pj].nombre).join(', ')) }))) +
    sec('Pasivos', Object.keys(OBJETOS).map(id => ({ ok: C.obj && C.obj[id], t: OBJETOS[id].nombre, n: OBJETOS[id].txt(OBJETOS[id].val), ico: ICONO_OBJ[id] }))) +
    sec('Arcanas', Object.keys(ARCANAS).map(id => ({ ok: (C.arcanas || {})[id], t: ARCANAS[id].nombre, n: ARCANAS[id].desc, ico: ARCANAS[id].ico }))) +
    sec('Evoluciones', Object.keys(EVOLUCIONES).map(id => ({ ok: C.evo[id], t: EVOLUCIONES[id].nombre, n: HABILIDADES[id].nombre, ico: ICONO_HAB[id] }))) +
    sec('Sinergias', sin);
  pantalla('compendio');
}

// ── Trajes: el mismo personaje con otros colores (assets/pj/<pj>_t1/_t2.png, tools/lpc_componer.py) ──
const TRAJES = [{ suf: '', nombre: 'Clásico', precio: 0 }, { suf: '_t1', nombre: 'Traje oscuro', precio: 150 }, { suf: '_t2', nombre: 'Traje real', precio: 250 }];
const trajeDe = pj => perfil.trajes[pj] || pj;
function pantallaTrajes() {
  let h = '';
  for (const pj in PERSONAJES) {
    if (PERSONAJES[pj].secreto && !desbloqueado(pj)) continue;   // los secretos, solo cuando ya los liberaste
    h += `<div class="traje-fila"><b>${esc(PERSONAJES[pj].nombre)}</b>` + TRAJES.map(t => {
      const hoja = pj + t.suf, tiene = !t.precio || perfil.trajesComprados.includes(hoja), puesto = trajeDe(pj) === hoja;
      return `<button class="carta traje${puesto ? ' puesto' : ''}" data-h="${hoja}" data-p="${t.precio}"${!tiene && perfil.oro < t.precio ? ' disabled' : ''}>
        <div class="retrato" style="background-image:url(assets/pj/${hoja}.png)"></div><small>${t.nombre}</small><em>${puesto ? 'Puesto' : tiene ? 'Ponerse' : t.precio + ' oro'}</em></button>`;
    }).join('') + '</div>';
  }
  $('trajes-lista').innerHTML = h; $('trajes-oro').textContent = `Oro: ${perfil.oro}`;
  for (const b of $('trajes-lista').querySelectorAll('.traje')) b.onclick = () => {
    const hoja = b.dataset.h, pj = hoja.replace(/_t\d$/, ''), precio = +b.dataset.p;
    if (precio && !perfil.trajesComprados.includes(hoja)) { if (perfil.oro < precio) return sonar('error'); perfil.oro -= precio; perfil.trajesComprados.push(hoja); sonar('op_reward'); }
    else sonar('confirm');
    perfil.trajes[pj] = hoja; guardarPerfil(); pantallaTrajes();
  };
  pantalla('trajes');
}

// ── Maldiciones: después de vencer al Rey; cada nivel, enemigos más duros y más oro ──
const MALDICION_MAX = 5;
const maldicionLibre = () => perfil.stats.victorias >= 1;
const MALD = n => ({ vida: 1 + 0.2 * n, dano: 1 + 0.1 * n, vel: 1 + 0.03 * n, aparicion: 1 + 0.08 * n, oro: 1 + 0.2 * n });
