'use strict';
// ─── Lógica de la partida: jugador, habilidades, enemigos, brechas, jefes, recompensas y dibujo ───
// J (la partida en curso) se declara en datos.js, el primer script: los temporizadores de otros módulos pueden correr antes de que cargue este

function nuevaPartida(pj = 'caminante', inicial = (PERSONAJES[pj] || PERSONAJES.caminante).habilidad) {
  J = {
    oro: 0, cofres: 0, codicia: 0, bon: { dano: 0, vel: 0, area: 0, crit: 0, cd: 0, xp: 0 }, armBase: 0, monedas: [], cosas: [], inter: null,
    t: 0, modo: 'juego', mundo: 'pradera', nivel: 1, xp: 0, xpSig: 5, kills: 0, brechas: 0, pj,
    p: { x: 0, y: 0, vida: 100, vidaMax: 100, vel: 92, dir: 'abajo', paso: 0, inv: 0, fx: 0, fy: 1, revivir: false },
    hab: {}, obj: {}, rel: new Set(), sin: [],
    enem: [], proy: [], balas: [], gemas: [], vfx: [], aliados: [], retrasos: [], stats: { cofres: 0, santuarios: 0, desafios: 0 }, textos: [], parts: [], marcas: [],
    mapa: generarMapa(RETO ? RETO.semilla : String(Math.floor(Math.random() * 1e9)), RETO ? RETO.mapa : MAPAS[perfil.mapa] ? perfil.mapa : 'pradera'),
    modoJuego: RETO ? RETO.modo : MODOS[perfil.modo] ? perfil.modo : 'normal', diario: RETO ? RETO.fecha : null,
    portal: null, guardado: null, cofre: null, jefe: null, spawnT: 0, eliteT: 60,
    sigBrecha: AJUSTES_PARTIDA.cadaBrecha, brechaIdx: 0, final: false, tb: 0, aviso: null,
  };
  J.hab[inicial] = { nivel: 1, t: 0.5, evo: false };
  J.cargas = { rerrolar: 2, saltar: 2, desterrar: 1 }; J.desterrados = new Set(); J.suelo = []; J.danoPor = {}; J.killsPor = {}; J.zonas = []; J.arcanas = new Set();
  const PJ = PERSONAJES[pj] || PERSONAJES.caminante;   // pasiva del personaje
  Object.assign(J.bon, PJ.bon); J.p.vida = J.p.vidaMax = PJ.vida; J.armBase = PJ.armadura || 0;
  [J.p.x, J.p.y] = J.mapa.inicio; cam.x = J.p.x; cam.y = J.p.y;
  J.cosas = generarInteractivos(J.mapa.semilla);
  perfil.comp.hab[J.inicial = inicial] = 1;
  J.oroGanado = 0; J.mulOro = 1; J.ult = 0; J.furia = 0; J.balada = 0; J.levantar = 0; J.anom = null; J.legado = null; J.ecoActual = false;
  if (typeof aplicarMejoras === 'function') aplicarMejoras();   // mejoras permanentes (progreso.js)
  J.maldicion = maldicionLibre() ? perfil.maldicion : 0; J.mulOro *= MALD(J.maldicion).oro * MODOS[J.modoJuego].oro;  J.hoja = trajeDe(pj);   // (el Pacto oscuro suma su +50% al elegirlo)
  empezarReto();
  if (PJ.oroX) J.mulOro *= 1 + PJ.oroX;   // Alquimista
}

// ── Estadísticas del jugador (objetos y reliquias) ──
const nObj = k => J.obj[k] || 0;
const st = {
  dano: () => 1 + nObj('fuerza') * OBJETOS.fuerza.val + J.bon.dano + arcanaDano() + exDano(),
  cd: () => (1 - nObj('prisa') * OBJETOS.prisa.val - J.bon.cd) * (J.rel.has('reloj_roto') ? 0.8 : 1) * (arc('tiempo_quebrado') ? 0.75 : 1) * exCd(),
  area: () => 1 + nObj('alcance') * OBJETOS.alcance.val + J.bon.area,
  vel: () => J.p.vel * (1 + nObj('botas') * OBJETOS.botas.val + J.bon.vel + exVel()) * (J.p.lento > 0 ? 0.55 : 1) * (J.furia > 0 ? 1.3 : 1) * (arc('furia_herida') && J.p.vida < J.p.vidaMax / 2 ? 1.2 : 1),
  crit: () => 0.05 + nObj('suerte') * OBJETOS.suerte.val + (J.rel.has('lupa') ? 0.15 : 0) + J.bon.crit + (evMapa('eclipse') ? 0.2 : 0),
  critX: () => (J.rel.has('lupa') ? 2.5 : 2) + ((PERSONAJES[J.pj] || {}).critX || 0) + nObj('piedra') * OBJETOS.piedra.val,
  iman: () => 42 * (1 + nObj('iman') * OBJETOS.iman.val + (J.bon.iman || 0)) * (arc('atraccion') ? 3 : 1) * famIman(),
  extra: () => (J.rel.has('ojo_vacio') ? 1 : 0),
  cantidad: () => Math.floor(nObj('pergamino') * OBJETOS.pergamino.val),   // pergamino: +1 cada 2 niveles
};
function valorHab(id, campo) {
  const h = HABILIDADES[id], v = h[campo], n = J.hab[id].nivel - 1;
  return Array.isArray(v) ? v[n] : v;
}
const sinergiaDe = id => J.sin.find(s => s.a === id || s.b === id);

// ── Daño y efectos de elemento ──
function golpear(e, dano, elem, id, opt = {}) {
  if (e.muerto || e.segadora) return;   // a la Segadora no se la puede herir
  if (e.inmune > 0) { if (Math.random() < 0.1) texto(e.x, e.y - 40 * e.escala, 'inmune', '#9fd8ff'); return; }
  dano = golpeConducta(e, dano, id); if (dano <= 0) return;   // intangibles, escudos, escuderos, espejo
  if (J.furia > 0) dano *= 2;
  if (e.jefe && (PERSONAJES[J.pj] || {}).danoJefe) dano *= 1 + PERSONAJES[J.pj].danoJefe;   // Inquisidora
  if ((e.jefe || e.afijo) && st.elite()) dano *= 1 + st.elite();   // Sello del cazador
  const s = id && sinergiaDe(id);
  if (s) dano *= 1.3;
  const [mx, critSeguro] = id ? golpeExclusivo(e) : [1, false]; dano *= mx;
  let critP = st.crit() + (elem === 'luz' ? 0.1 : 0);
  const crit = critSeguro || Math.random() < critP;
  if (crit) { dano *= st.critX(); if (id) trasCritico(e); }
  if (e.jefe && elem === 'luz') dano *= 1.3;
  dano = Math.max(1, Math.round(dano));
  contarDano(e, dano, id); e.vida -= dano; e.flash = 0.08; sangreGolpe(e); golpeGuardian(id); pfxGolpe(e, id); roboDeVida(dano);
  if (ajustes.numeros) texto(e.x, e.y - 30 * (e.escala || 1), crit ? dano + '!' : String(dano), crit ? '#ffd84a' : '#fff', crit);
  if (crit && !opt.sinEfecto) arcanaCritico(e, dano, id);
  if (ajustes.dps) { J.dpsLog = J.dpsLog || []; J.dpsLog.push([J.tb, dano]); }
  if (!opt.sinEfecto) {
    efecto(e, elem, dano);
    if (s) efecto(e, HABILIDADES[s.a === id ? s.b : s.a].elem, dano);   // la sinergia suma el elemento de la otra
    if (J.rel.has('prisma')) efecto(e, elegir(Object.keys(ELEMENTOS)), dano);
  }
  vfxGolpe(elem, e.x, e.y - 20 * (e.escala || 1));
  if (crit) sonar('op_crit', { vol: 0.45, min: 90 }); else sonar('hit', { vol: 0.3, min: 60 });
  if (e.vida <= 0) matar(e);
}
function efecto(e, elem, dano) {
  switch (elem) {
    case 'fuego': e.quema = { t: 2, dps: dano * 0.25 }; break;
    case 'hielo': e.lento = Math.max(e.lento || 0, 1.5); break;
    case 'agua': e.lento = Math.max(e.lento || 0, 1); if (Math.random() < 0.08) curar(1); break;
    case 'veneno': e.veneno = { t: 3, n: Math.min(5, ((e.veneno && e.veneno.n) || 0) + 1), dps: 2 + J.t / 120 }; break;
    case 'sombra': if (Math.random() < 0.2) curar(1); break;
    case 'roca': if (!e.jefe) { e.aturdido = 0.35; empujar(e, 6); } break;
    case 'viento': if (!e.jefe) empujar(e, 16); break;
    case 'rayo':
      if (Math.random() < 0.3) {
        let otro = null;
        cerca(e.x, e.y, 90, o => { if (o !== e && !otro) otro = o; });
        if (otro) { rayoVisual(e, otro, ELEMENTOS.rayo.color); golpear(otro, dano * 0.5, 'rayo', null, { sinEfecto: true }); }
      }
      break;
  }
}
function empujar(e, f) { const dx = e.x - J.p.x, dy = e.y - J.p.y, l = Math.hypot(dx, dy) || 1; e.x += dx / l * f; e.y += dy / l * f; }
function curar(v) {
  if (reto('sin_cura') || reto('cristal')) return;
  v *= 1 + ((PERSONAJES[J.pj] || {}).curaX || 0);   // la Sanadora cura más
  const antes = J.p.vida; J.p.vida = Math.min(J.p.vidaMax, J.p.vida + v);
  if (J.p.vida > antes) { arcanaCura(J.p.vida - antes); J.stats.curado = (J.stats.curado || 0) + J.p.vida - antes; }
}
function texto(x, y, t, color, grande) { if (J.textos.length < 120) J.textos.push({ x, y, t, color, grande, v: 0.8 }); }
function particulas(x, y, color, n, vel = 80) {
  n = Math.round(n * { alta: 1, media: 0.5, baja: 0.2 }[calidadFx()]);
  const tope = { alta: 320, media: 180, baja: 80 }[calidadFx()];
  for (let i = 0; i < n && J.parts.length < tope; i++) { const a = Math.random() * 6.28, v = azar(vel * 0.3, vel), vida = azar(0.25, 0.55); J.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, v: vida, v0: vida, color, r: azar(1, 2.2) }); }
}
function anillo(x, y, r, color, v = 0.35) { J.marcas.push({ tipo: 'anillo', x, y, r, color, v, max: v }); }
function rayoVisual(a, b, color) { J.marcas.push({ tipo: 'linea', x: a.x, y: a.y - 14, x2: b.x, y2: b.y - 14, color, v: 0.18, max: 0.18 }); }

function matar(e) {
  if (e.brasero) { e.muerto = true; vfx('fire_impact_01', e.x, e.y - 14, 0.6); sonar('break', { vol: 0.5 }); soltarObjeto(e.x, e.y); return; }   // no cuenta como baja
  e.muerto = true; J.kills++;
  if (J.pj === 'nigromante' && J.kills % 20 === 0) { curar(8); if (J.bon.dano < 0.4) J.bon.dano += 0.01; vfx('dark_impact_01', J.p.x, J.p.y - 20, 0.6); }
  if (J.pj === 'carnicero' && J.kills % 10 === 0) curar(1);   // pasiva del Carnicero
  sonar(e.jefe ? 'bossDown' : 'op_enemydie', { vol: e.jefe ? 1 : 0.28, min: e.jefe ? 0 : 70 });
  if (e.jefe) particulas(e.x, e.y - 14, '#ffd84a', 40);   // la sangre de los normales sale de sangreMuerte()
  if (J.rel.has('caliz') && Math.random() < 0.05) curar(3);
  if (nObj('colmillo') && Math.random() < nObj('colmillo') * OBJETOS.colmillo.val) curar(2);
  arcanaMuerte(); alMatar(e); alMorirMonstruo(e);
  if (!e.eco) perfil.comp.enem[e.tipo] = (perfil.comp.enem[e.tipo] || 0) + 1;   // compendio
  contarBaja(e); sangreMuerte(e); explotarAlMorir(e); levantarMuerto(e); eliteMuere(e);
  if (!e.jefe && !e.afijo && Math.random() < 0.006) soltarObjeto(e.x, e.y);   // a veces sueltan algo
  if (!e.jefe) cargarDefinitiva(1 / 45);
  if (evMapa('oro') && J.mundo === 'pradera') J.monedas.push({ x: e.x, y: e.y, v: 1 });
  if (e.jefe) {
    cam.temblor = 0.5; anillo(e.x, e.y, 120, '#ffd84a', 0.8);
    vfx('fire_impact_03', e.x, e.y - 24, 1.7); vfx('light_column_01', e.x, e.y + 6, 1.4); vfx(E2K[e.def.elem] + '_impact_01', e.x, e.y - 24, 1.5);
    vibrar(e.final ? 400 : 180, 1);
    if (e.final) return finPartida(true);
    if ((J.mundo !== 'pradera' && !e.invasor) || e.altar || e.mini) J.cofre = { x: e.x, y: e.y };
    if (e.eco) legadoEco();
    if (e.invasor) { J.stats.invasores = (J.stats.invasores || 0) + 1; for (let i = 0; i < 10; i++) J.monedas.push({ x: e.x + azar(-30, 30), y: e.y + azar(-20, 20), v: 3 }); }
    if (e.altar) J.stats.desafios++;
    if (e.altar) for (let i = 0; i < 8; i++) J.monedas.push({ x: e.x + azar(-30, 30), y: e.y + azar(-20, 20), v: 4 });
    if (J.jefe === e) J.jefe = null;
    return;
  }
  J.gemas.push({ x: e.x, y: e.y, v: e.xp * (1 + 0.2 * J.codicia), atraida: false });
  if (e.escala >= 1.4) for (let i = 0; i < 5; i++) J.monedas.push({ x: e.x + azar(-16, 16), y: e.y + azar(-10, 10), v: 2 });
  else if (Math.random() < 0.06 * (1 + 0.3 * J.codicia) * (1 + st.suerte())) J.monedas.push({ x: e.x, y: e.y - 4, v: 1 });
}

// ── Enemigos ──
function crearEnemigo(tipo, x, y, opt = {}) {
  const d = ENEMIGOS[tipo], M = MALD(J.maldicion || 0), MO = MODOS[J.modoJuego] || MODOS.normal;
  // la vida crece lineal y, pasados los 10 min, cada vez más rápido (si no, al final todo muere de un golpe)
  const f = (1 + J.t / 60 * 0.22 + Math.pow(Math.max(0, J.t - 600) / 60, 1.35) * 0.12) * M.vida * MO.vida * (evMapa('luna') ? 1.5 : 1);
  const e = { tipo, hoja: d.hoja, x, y, vida: d.vida * f * (opt.vidaX || 1), dano: d.dano * (1 + J.t / 600) * (1 + Math.max(0, J.t / MO.dur - 0.5)) * M.dano * MO.dano,   /* 2.ª mitad del modo: hasta +50% al final */ vel: d.vel * azar(0.9, 1.1) * M.vel * (MO.vel || 1),
    xp: d.xp * (opt.xpX || 1), radio: d.radio * (opt.escala || 1), escala: (opt.escala || 1) * (d.escala || 1), mov: d.mov, fase: Math.random() * 6.28, paso: Math.random() * 9, dir: 'abajo', flash: 0 };
  e.vidaMax = e.vida;
  iniciarConducta(e); iniciarAberracion(e);
  J.enem.push(e);
  return e;
}
function aparecer(dt) {
  if (J.enem.length > 260) return;
  J.spawnT -= dt;
  if (J.spawnT > 0) return;
  const m = Math.floor(J.t / 60);
  J.spawnT = Math.max(J.t > 1200 ? 0.16 : 0.25, 1.0 - m * 0.06) / MALD(J.maldicion || 0).aparicion / (MODOS[J.modoJuego] || MODOS.normal).aparicion / (1 + nObj('calavera') * OBJETOS.calavera.val) / (arc('pacto_oscuro') ? 1.5 : 1);
  const tanda = Math.round((1 + Math.floor(m / 3)) * (1 + 0.25 * J.codicia) * (reto('horda') ? 2 : 1)), LISTA = J.mapa.id === 'camposanto' ? OLEADAS_CAMPOSANTO : J.mapa.id === 'torre' ? OLEADAS_TORRE : OLEADAS;
  // en Clásico (30 min) las oleadas avanzan a la mitad de velocidad; en Infinito se quedan en la última y crece la vida
  const iOla = MODOS[J.modoJuego].dur === 1800 ? Math.floor(m / 2) : m,   // los modos de 30 min reparten las oleadas en 30
    ola = LISTA[Math.min(Math.floor(iOla * LISTA.length / 15), LISTA.length - 1)];
  for (let i = 0; i < tanda; i++) {
    const r = Math.hypot(VW, VH) / 2 + 30, [x, y] = puntoLibre(J.p.x, J.p.y, r, r + 60);
    crearEnemigo(elegirPeso(ola), x, y);
  }
}
function moverEnemigos(dt) {
  for (const e of J.enem) {
    if (e.muerto) continue;
    const p = J.coop ? objetivoDe(e) : J.p;   // en cooperativo, al jugador más cercano
    if (e.quema && (e.quema.t -= dt) > 0) { e.vida -= e.quema.dps * dt; if (Math.random() < dt * 6) particulas(e.x, e.y - 20, '#ff7a2e', 1, 20); }
    if (e.veneno && (e.veneno.t -= dt) > 0) e.vida -= e.veneno.dps * e.veneno.n * dt;
    if (e.vida <= 0) { matar(e); continue; }
    if (e.flash > 0) e.flash -= dt;
    if (e.aturdido > 0) { e.aturdido -= dt; continue; }
    if (e.brasero || (J.congelado > 0 && !e.jefe)) continue;   // braseros quietos; reloj: todo quieto
    if (e.jefe) { iaJefe(e, dt); continue; }
    if (e.cruza) {   // enjambre: cruza recto y se va
      e.x += e.cruza.vx * dt; e.y += e.cruza.vy * dt; e.paso += dt * 8; e.dir = e.cruza.vx > 0 ? 'der' : 'izq';
      if ((e.vidaT -= dt) <= 0) e.muerto = true;
      const pp = objetivoDe ? (J.coop ? objetivoDe(e) : J.p) : J.p; if (Math.hypot(pp.x - e.x, pp.y - e.y) < e.radio + 10) { if (pp === J.p) tocarJugador(e); else tocarP2(e); }
      continue;
    }
    const dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy) || 1;
    const cfn = CONDUCTA[e.tipo];   // conducta propia del monstruo (conductas.js)
    if (cfn && cfn(e, p, dt, dx, dy, l)) {
      e.paso += dt * 7; e.dir = dirDe(dx, dy); enSuelo(e, e.radio * 0.7);
      if (!e.muerto && !(e.intangible > 0) && Math.hypot(p.x - e.x, p.y - e.y) < e.radio + 10) { if (p === J.p) tocarJugador(e); else tocarP2(e); }
      if (l > 800) e.muerto = true;   // se fue lejísimos (el goblin escapó con el botín)
      continue;
    }
    let v = e.vel * (e.lento > 0 ? 0.5 : 1) * (e.rapidoT > 0 ? 1.6 : 1);
    if (e.lento > 0) e.lento -= dt;
    if (e.mov === 'salto') v *= 0.25 + 1.6 * Math.max(0, Math.sin(J.tb * 4.5 + e.fase));   // a brincos
    e.x += dx / l * v * dt; e.y += dy / l * v * dt;
    if (e.mov === 'vuelo') { const z = Math.sin(J.tb * 6 + e.fase) * 55 * dt; e.x += -dy / l * z; e.y += dx / l * z; }   // zigzag
    e.paso += v * dt / 9 + (e.mov && e.mov !== 'salto' ? dt * 7 : 0); e.dir = dirDe(dx, dy);   // los que vuelan aletean siempre
    enSuelo(e, e.radio * 0.7);
    if (l < e.radio + 10 && !(e.intangible > 0)) { if (p === J.p) tocarJugador(e); else tocarP2(e); }
    // lejos de la pantalla: se reubica cerca (no se acumulan atrás)
    if (l > Math.hypot(VW, VH) * 0.9) { const r = Math.hypot(VW, VH) / 2 + 20; [e.x, e.y] = puntoLibre(J.p.x, J.p.y, r, r + 60); }
  }
  // que no se encimen del todo (empuje suave entre vecinos)
  for (const e of J.enem) {
    if (e.muerto || e.jefe || e.brasero) continue;
    cerca(e.x, e.y, e.radio, o => { if (o === e || o.jefe) return; const dx = e.x - o.x, dy = e.y - o.y, l = Math.hypot(dx, dy) || 1; e.x += dx / l * 0.6; e.y += dy / l * 0.6; });
  }
  J.enem = J.enem.filter(e => !e.muerto);
}
function tocarJugador(e) {
  const p = J.p;
  toqueConducta(e);
  if (J.rel.has('ancla') && !e.jefe && e.vida !== undefined) empujar(e, 24);
  if (p.inv > 0) return;
  if (tiraEsquiva(p)) return;   // esquiva unificada: Monje + Capa sombría + mutaciones + Reflejos (estadisticas.js)
  if (p.bloqueo > 0) { p.bloqueo--; alBloquear(); p.inv = 0.4; vfx('light_impact_01', 0, 0, 0.7, { sigue: p, dy: -20 }); sonar('break', { vol: 0.6 }); return; }   // escudo de la Caballera
  const bruto = e.dano * (arc('tiempo_quebrado') ? 1.2 : 1);   // la armadura resta, pero cada golpe hace al menos el 35% (antes podía quedar en 1)
  const d = absorberBarrera(Math.max(1, bruto * 0.35, bruto - nObj('armadura') * OBJETOS.armadura.val - J.armBase - exArmadura()));
  espinasReflejo(e, d); if (d <= 0) { p.inv = 0.4; return; }
  p.vida -= d; p.inv = 0.5; cam.temblor = 0.15; sonar('hurt', { vol: 0.7 }); vibrar(40, 0.4); alRecibirDano();
  texto(p.x, p.y - 44, '-' + Math.round(d), '#ff5a5a');
  if (((ENEMIGOS[e.tipo] || {}).roba || e.roba) && e.vidaMax) e.vida = Math.min(e.vidaMax, e.vida + d * 2);   // el vampiro se cura al morder
  if (J.rel.has('espejo') && e.vida !== undefined && !e.muerto) golpear(e, d * 0.5, 'luz', null, { sinEfecto: true });
  if (p.vida <= 0) {
    if (J.rel.has('corazon_brecha') && !p.revivir) { vfx('light_shield_01', 0, 0, 0.8, { sigue: p, dy: -20, pasadas: 4 }); sonar('op_revive'); p.revivir = true; p.vida = p.vidaMax / 2; p.inv = 2; anillo(p.x, p.y, 90, '#ff6b8a', 0.8); texto(p.x, p.y - 60, '¡Revives!', '#ff6b8a', true); }
    else if (p.extra > 0) { p.extra--; p.vida = p.vidaMax / 2; p.inv = 2; vfx('light_shield_01', 0, 0, 0.8, { sigue: p, dy: -20, pasadas: 4 }); sonar('op_revive'); texto(p.x, p.y - 60, '¡Segunda vida!', '#ff6b8a', true); }
    else finPartida(false);
  }
}

// ── Jefes ──
function crearJefe(id, x, y, final = false) {
  const d = JEFES[id], MO = MODOS[J.modoJuego] || MODOS.normal;
  // los jefes escalan con el tiempo y con tu nivel (antes con los minutos y el equipo caían en segundos)
  const f = (final ? 2.2 : 1 + J.brechas * 0.35) * (1 + J.t / 60 * 0.18) * Math.pow(1 + Math.max(0, J.nivel - 15) * 0.1, 1.5) * MALD(J.maldicion || 0).vida * MO.vida;
  const e = { tipo: id, hoja: d.hoja, x, y, vida: d.vida * f, dano: d.dano * (final ? 1.4 : 1), vel: d.vel, radio: 16 * d.escala, escala: d.escala * (final ? 1.25 : 1),
    jefe: true, final, nombre: final ? nombreFinal() : d.nombre, paso: 0, dir: 'abajo', flash: 0, ia: { t: 2, fase: 'andar' }, def: d };
  e.vidaMax = e.vida;
  J.enem.push(e); J.jefe = e;
  cam.temblor = 0.4; anillo(x, y, 90, ELEMENTOS[d.elem].color, 0.9);
  vfx('thunder_strike_02', x, y + 6, 1.4); sonar('boss');
  return e;
}
function iaJefe(e, dt) {
  const p = J.p, ia = e.ia, dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy) || 1;
  if (!e.enfurecido && e.vida < e.vidaMax * 0.5) {   // a media vida se enfurece: ataca más seguido y corre más
    e.enfurecido = true; e.vel *= 1.25; aviso('¡' + e.nombre + ' se enfurece!'); sonar('boss'); vfx('fire_impact_03', e.x, e.y - 24, 1.2 * e.escala); cam.temblor = 0.3;
  }
  ia.t -= dt * (e.enfurecido ? 1.5 : 1);
  if (e.inmune > 0) e.inmune -= dt;
  if (ia.fase === 'andar') {
    const v = e.vel * (e.lento > 0 ? 0.7 : 1); if (e.lento > 0) e.lento -= dt;
    e.x += dx / l * v * dt; e.y += dy / l * v * dt; e.paso += v * dt / 9; e.dir = dirDe(dx, dy);
    if (ia.t <= 0) {
      ia.patron = elegir(e.def.patrones);
      if (ia.patron === 'cargar' || ia.patron === 'saltar') sonar('op_warn', { vol: 0.6 });
      if (ia.patron === 'cargar' || ia.patron === 'saltar') vfx({ roca: 'rock_charge_01', veneno: 'poison_charge_01' }[e.def.elem] || 'dark_charge_01', 0, 0, 0.9 * e.escala, { sigue: e, dy: -30 * e.escala });
      if (ia.patron === 'cargar') Object.assign(ia, { fase: 'aviso', t: 0.7, vx: dx / l, vy: dy / l });
      else if (ia.patron === 'saltar') { Object.assign(ia, { fase: 'aviso', t: 0.9, tx: p.x, ty: p.y }); J.marcas.push({ tipo: 'zona', x: p.x, y: p.y, r: 62, color: '#ff4a3a', v: 0.9, max: 0.9 }); }
      else if (ia.patron === 'anillo') { sonar('shot_nova', { vol: 0.7 }); disparosAnillo(e, 14); Object.assign(ia, { fase: 'andar', t: 2.6 }); }
      else if (ia.patron === 'aullido') { sonar('op_warn', { vol: 0.7 }); vfx('ice_aura_01', 0, 0, 1.3, { sigue: e, dy: 0 }); J.marcas.push({ tipo: 'zona', x: e.x, y: e.y, r: 150, color: '#7fd8ff', v: 0.9, max: 0.9 }); Object.assign(ia, { fase: 'aviso', t: 0.9 }); }
      else if (ia.patron === 'cadena') {   // rayos que caen donde estás, uno tras otro
        sonar('op_thunder', { vol: 0.6 });
        for (let i = 0; i < 5; i++) J.retrasos.push({ t: 0.3 * i, fn: () => {
          const x = J.p.x + azar(-18, 18), y = J.p.y + azar(-14, 14);
          J.marcas.push({ tipo: 'zona', x, y, r: 34, color: '#ffe14a', v: 0.5, max: 0.5 });
          J.retrasos.push({ t: 0.5, fn: () => { vfx('thunder_strike_02', x, y + 6, 0.8); sonar('op_thunder', { vol: 0.4, min: 80 }); if (Math.hypot(J.p.x - x, J.p.y - y) < 34) tocarJugador(e); } });
        } });
        Object.assign(ia, { fase: 'andar', t: 3 });
      }
      else if (ia.patron === 'cristal') {   // se encierra en cristal: inmune mientras dispara
        e.inmune = 2.2; sonar('break', { vol: 0.6 }); vfx('ice_impact_03', e.x, e.y - 20, 1.3); disparosAnillo(e, 10);
        J.retrasos.push({ t: 1.1, fn: () => { if (!e.muerto) disparosAnillo(e, 12); } });
        Object.assign(ia, { fase: 'andar', t: 3 });
      }
      else if (ia.patron === 'embestida') { sonar('op_warn', { vol: 0.6 }); vfx('rock_charge_01', 0, 0, 0.9 * e.escala, { sigue: e, dy: -30 * e.escala }); Object.assign(ia, { fase: 'aviso', t: 0.6, vx: dx / l, vy: dy / l, rep: 3 }); }
      else if (ia.patron === 'invocar') { sonar('shot_dark'); vfx('dark_impact_03', e.x, e.y - 20, 1.1); for (let i = 0; i < 4; i++) crearEnemigo(e.def.esbirro || 'esqueleto', e.x + azar(-60, 60), e.y + azar(-60, 60)); anillo(e.x, e.y, 70, '#9a5cff', 0.6); Object.assign(ia, { fase: 'andar', t: 3 }); }
    }
  } else if (ia.fase === 'aviso') {
    e.flash = 0.05;
    if (ia.t <= 0) {
      if (ia.patron === 'cargar' || ia.patron === 'embestida') Object.assign(ia, { fase: 'cargar', t: ia.patron === 'embestida' ? 0.55 : 0.75 });
      else if (ia.patron === 'aullido') {   // onda helada: daña y te ralentiza
        vfx('ice_impact_03', e.x, e.y - 20, 2); anillo(e.x, e.y, 150, '#7fd8ff', 0.5); sonar('shot_ice');
        if (Math.hypot(p.x - e.x, p.y - e.y) < 150) { tocarJugador(e); p.lento = 2; }
        Object.assign(ia, { fase: 'andar', t: 2.4 });
      }
      else { e.x = ia.tx; e.y = ia.ty; cam.temblor = 0.3; vfx('rock_impact_01', e.x, e.y - 10, 1.5); sonar('quake'); golpearEntorno(e.x, e.y, 62, 'roca', 2); anillo(e.x, e.y, 62, '#ff4a3a', 0.4); particulas(e.x, e.y, '#c9a36b', 20, 140);
        if (Math.hypot(p.x - e.x, p.y - e.y) < 62) tocarJugador(e);
        Object.assign(ia, { fase: 'andar', t: 2.4 }); }
    }
  } else if (ia.fase === 'cargar') {
    e.x += ia.vx * e.vel * 5 * dt; e.y += ia.vy * e.vel * 5 * dt; e.paso += 2; e.dir = dirDe(ia.vx, ia.vy);
    if (Math.random() < 0.5) particulas(e.x, e.y, '#c9a36b', 1, 30);
    if (ia.patron === 'embestida') romperObstaculos(e);
    if (ia.t <= 0) {
      if (ia.rep > 1) { ia.rep--; const ex = p.x - e.x, ey = p.y - e.y, el = Math.hypot(ex, ey) || 1; Object.assign(ia, { fase: 'aviso', t: 0.35, vx: ex / el, vy: ey / el }); }
      else Object.assign(ia, { fase: 'andar', t: 2.2, rep: 0 });
    }
  }
  if (l < e.radio + 12) tocarJugador(e);
  enSuelo(e, e.radio * 0.7);
}
function disparosAnillo(e, n) {
  const col = ELEMENTOS[e.def.elem].color;
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + J.tb; J.balas.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, v: 4, dano: e.dano * 0.6, color: col, elem: e.def.elem }); }
}

// ── Habilidades ──
function enemigoCercano(x, y, maxR = 340) {
  let mejor = null, d = maxR * maxR;
  for (const e of J.enem) { if (e.muerto || e.brasero) continue; const q = (e.x - x) ** 2 + (e.y - y) ** 2; if (q < d) { d = q; mejor = e; } }
  return mejor;
}
const enPantallaVivos = () => J.enem.filter(e => !e.muerto && !e.brasero && enPantalla(e.x, e.y, -10));   // los braseros no atraen la puntería
function usarHabilidades(dt) {
  const p = J.p;
  for (const id in J.hab) {
    const H = J.hab[id], d = HABILIDADES[id], evo = H.evo ? EVOLUCIONES[id] : null, ex = (evo && evo.extra) || {};
    let dano = valorHab(id, 'dano') * st.dano() * (evo ? evo.mult : 1) * multUnion(H); const area = st.area();
    if (d.tipo === 'orbita') { orbitas(id, H, dt, dano, area, ex); continue; }
    if (d.tipo === 'aura') { aura(id, H, dt, dano, area * (ex.radio || 1)); continue; }
    H.t -= dt;
    if (H.t > 0) continue;
    H.t = valorHab(id, 'cd') * st.cd() * (J.balada > 0 ? 0.6 : 1);
    if (arc('eco_arcano') && Math.random() < 0.25) H.t = 0.18;   // Eco arcano: se repite enseguida
    dano *= multExclusivo(id); alLanzar(id, H); pfxLanzar(id);   // pasivos exclusivos (exclusivos.js)
    sonar(SONIDO_HAB[id] || { cadena: 'op_thunder', lanza: 'op_laser', ola: 'shot_water', pilar: 'shot_rock', tajo: 'op_slash', escudo: 'shot_fairy', flecha: 'shot_flying', invocar: 'shot_dark', torbellino: 'op_slash', meteoro: 'shot_beam', boomerang: 'shot_poison', enredadera: 'shot_water', cancion: 'op_thunder' }[d.tipo] || SONIDO_ELEM[d.elem], { vol: 0.35, min: 90 });
    const n = (d.n ? valorHab(id, 'n') : 1) + (ex.n || 0) + (id === 'esqueletos' ? nEx('filacteria') : 0) + (['proyectil', 'cadena', 'buscador'].includes(d.tipo) ? st.extra() : 0) + (d.n ? st.cantidad() : 0);
    if (ARMAS[d.tipo]) { ARMAS[d.tipo](id, H, d, n, dano, area, ex, p); continue; }   // armas nuevas (armas.js)
    if (d.tipo === 'proyectil') {
      const obj = apuntar(p, 340); if (!obj) { H.t = 0.2; continue; }
      const a0 = Math.atan2(obj.y - 18 - (p.y - 18), obj.x - p.x);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * 0.18;
        J.proy.push({ id, x: p.x, y: p.y - 18, vx: Math.cos(a) * d.vel, vy: Math.sin(a) * d.vel, v: 1.6, dano, elem: d.elem,
          radio: d.radio ? d.radio * area * (ex.radio || 1) : ex.estalla ? ex.estalla * area : 0, perfora: (d.perfora || 0) + (ex.perfora || 0), tam: 4 * Math.sqrt(area) * (ex.radio || 1), tocados: new Set(), flecha: !!d.flechaVis });
      }
    } else if (d.tipo === 'cadena') {
      let e = enemigoCercano(p.x, p.y, 300); const hechos = new Set(); let prev = { x: p.x, y: p.y - 30 };
      for (let i = 0; i < n && e; i++) {
        hechos.add(e); rayoVisual(prev, e, ELEMENTOS.rayo.color); vfx('thunder_strike_01', e.x, e.y + 2, 0.85 * Math.sqrt(area)); golpear(e, dano, d.elem, id); prev = e;
        let sig = null; cerca(e.x, e.y, 110 * area, o => { if (!hechos.has(o) && !sig) sig = o; }); e = sig;
      }
    } else if (d.tipo === 'boomerang') {   // Pícaro: van al más cercano y vuelven
      const obj = apuntar(p, 320); if (!obj) { H.t = 0.2; continue; }
      const a0 = Math.atan2(obj.y - p.y, obj.x - p.x), ida = Math.max(0.6, Math.min(1.3, Math.hypot(obj.x - p.x, obj.y - p.y) / d.vel + 0.15));   // llega hasta el enemigo (antes 0.45 s: ~110 px)
      for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.35;
        J.proy.push({ id, x: p.x, y: p.y - 18, vx: Math.cos(a) * d.vel, vy: Math.sin(a) * d.vel, vel: d.vel, v: 2.2 + ida, ida, rebotes: (d.rebotes || 0) + (ex.rebotes || 0), vuelve: true, dueno: p, dano, elem: d.elem, perfora: 99, tam: 5, tocados: new Set(), daga: !d.cruz && !d.escudoVis, cruz: !!d.cruz, escudo: !!d.escudoVis, bloquea: !!ex.bloquea }); }
    } else if (d.tipo === 'enredadera') {   // Druida: lianas a los más cercanos, los atrapan y te curan
      const vivos = J.enem.filter(e => !e.muerto && Math.hypot(e.x - p.x, e.y - p.y) < 230).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      if (!vivos.length) { H.t = 0.2; continue; }
      for (const e of vivos.slice(0, n)) {
        J.marcas.push({ tipo: 'liana', x: p.x, y: p.y - 8, x2: e.x, y2: e.y - 10, v: 0.45, max: 0.45 }); particulas(e.x, e.y - 10, '#5fd36b', 6, 50); golpear(e, dano, d.elem, id);
        if (!e.jefe) e.aturdido = Math.max(e.aturdido || 0, H.evo ? 1.2 : 0.7);
        curar(H.evo ? 1 : 0.5);
      }
    } else if (d.tipo === 'cancion') {   // Bardo: onda que sale de ti (la evolución suena dos veces)
      const r = valorHab(id, 'radio') * area * (ex.radio || 1), onda = () => {
        if (!pfxListo('runas')) { anillo(p.x, p.y, r, '#c79bff', 0.45); vfx('thunder_aura_01', 0, 0, r / 70, { sigue: p, dy: 4 }); } else pfx('runas', p.x, p.y, { siempre: true, sigue: p, s: r / 60 });
        cerca(p.x, p.y - 10, r, e => { golpear(e, dano, d.elem, id); e.lento = Math.max(e.lento || 0, 1.2); });
      };
      onda(); if (H.evo) J.retrasos.push({ t: 0.45, fn: onda });
    } else if (d.tipo === 'pilar') {
      const vivos = enPantallaVivos();
      for (let i = 0; i < n && vivos.length; i++) {
        const e = vivos.splice(Math.floor(Math.random() * vivos.length), 1)[0], r = d.radio * area;
        J.marcas.push({ tipo: 'rocas', x: e.x, y: e.y + 4, r, n: 4, v: 0.55, max: 0.55 }); particulas(e.x, e.y, '#a08868', 10, 90); golpearEntorno(e.x, e.y, r, 'roca', 1.2);
        cerca(e.x, e.y, r, o => golpear(o, dano, d.elem, id));
      }
    } else if (d.tipo === 'lanza') {
      const largo = valorHab(id, 'largo') * area, [ax, ay] = dirApunte(p, largo), dirs = ex.cruz ? [[ax, ay], [-ax, -ay], [-ay, ax], [ay, -ax]] : [[ax, ay]];   // al enemigo (antes: hacia donde mirabas)
      for (const [fx, fy] of dirs) {
        if (pfxListo('haz_oro')) pfxRayoUna('haz_oro', p.x, p.y - 18, Math.atan2(fy, fx), largo, 1, 0.3);   // lanza de luz (pixelfx)
        else J.marcas.push({ tipo: 'lanza', x: p.x, y: p.y - 18, x2: p.x + fx * largo, y2: p.y - 18 + fy * largo, color: ELEMENTOS.luz.color, v: 0.25, max: 0.25 });
        vfx('light_slash_01', p.x + fx * 26, p.y - 18 + fy * 26, 0.8, { rot: Math.atan2(fy, fx) }); vfx('light_impact_01', p.x + fx * largo, p.y - 18 + fy * largo, 0.8);
        for (const e of J.enem) {
          if (e.muerto) continue;
          const t = Math.max(0, Math.min(largo, (e.x - p.x) * fx + (e.y - p.y) * fy));
          if (Math.hypot(p.x + fx * t - e.x, p.y + fy * t - e.y) < 14 + e.radio) golpear(e, dano, d.elem, id);
        }
      }
    } else if (d.tipo === 'buscador') {
      for (let i = 0; i < n; i++) J.proy.push({ id, x: p.x, y: p.y - 20, vx: azar(-60, 60), vy: azar(-90, -30), v: 3, dano, elem: d.elem, busca: true, vel: d.vel, tam: 3, perfora: 0, tocados: new Set() });
    } else if (d.tipo === 'ola') {
      const r = valorHab(id, 'radio') * area, [ax, ay] = dirApunte(p, r * 1.5), a0 = Math.atan2(ay, ax);
      J.marcas.push({ tipo: 'ola', x: p.x, y: p.y - 10, r, a: a0, circulo: !!ex.circulo, color: ELEMENTOS.agua.color, v: 0.35, max: 0.35 });
      if (ex.circulo) for (let i = 0; i < 6; i++) vfx('water_column_01', p.x + Math.cos(i * 1.05) * r * 0.6, p.y + Math.sin(i * 1.05) * r * 0.45, 0.8);
      else vfx('water_slash_01', p.x + Math.cos(a0) * r * 0.45, p.y - 10 + Math.sin(a0) * r * 0.45, r / 70, { rot: a0 });
      cerca(p.x, p.y, r, e => {
        let da = Math.abs(((Math.atan2(e.y - p.y, e.x - p.x) - a0 + 9.42) % 6.28) - 3.14);
        if (ex.circulo || da < 0.8) { golpear(e, dano, d.elem, id); if (!e.jefe) empujar(e, 22); }
      });
    } else if (d.tipo === 'flecha') {   // Cazadora
      const obj = apuntar(p, 380); if (!obj) { H.t = 0.15; continue; }
      const a0 = Math.atan2(obj.y - p.y, obj.x - p.x);
      for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.12;
        J.proy.push({ id, x: p.x, y: p.y - 22, vx: Math.cos(a) * d.vel, vy: Math.sin(a) * d.vel, v: 1, dano, elem: d.elem, flecha: true, perfora: d.perfora + (ex.perfora || 0), tam: 4, tocados: new Set() }); }
    } else if (d.tipo === 'tajo') {   // Caminante
      const r = valorHab(id, 'radio') * area * (ex.radio || 1), o = apuntar(p, r * 1.6), a0 = o ? Math.atan2(o.y - p.y, o.x - p.x) : Math.atan2(p.fy, p.fx);   // apunta al más cercano (táctil)
      for (const a of ex.doble ? [a0, a0 + Math.PI] : [a0]) {
        J.marcas.push({ tipo: 'tajo', x: p.x, y: p.y - 14, r: r * 0.9, a, color: H.evo ? '#9fe0ff' : '#cfe8f0', v: 0.28, max: 0.28 });   // la hoja
        vfx('wind_slash_01', p.x + Math.cos(a) * r * 0.55, p.y - 14 + Math.sin(a) * r * 0.55, r / 70, { rot: a });
        cerca(p.x, p.y - 10, r, e => { const da = Math.abs(((Math.atan2(e.y - p.y, e.x - p.x) - a + 9.42) % 6.28) - 3.14); if (da < 1.5) { golpear(e, dano, d.elem, id); if (!e.jefe) empujar(e, 8); } });
      }
    } else if (d.tipo === 'meteoro') {   // Maga: la estrella marca el sitio y explota un instante después
      const vivos = enPantallaVivos(), r = d.radio * area;
      for (let i = 0; i < n && vivos.length; i++) {
        const e = vivos.splice(Math.floor(Math.random() * vivos.length), 1)[0], x = e.x, y = e.y;
        J.marcas.push({ tipo: 'meteoro', x, y, v: 0.35, max: 0.35 });   // la roca ardiente cae en diagonal
        J.retrasos.push({ t: 0.35, fn: () => { vfx('fire_impact_03', x, y - 10, r / 42); golpearEntorno(x, y, r, 'fuego', 1.5); sonar('op_boom', { vol: 0.4, min: 80 }); cam.temblor = Math.max(cam.temblor, 0.08); cerca(x, y, r, o => golpear(o, dano, d.elem, id)); } });
      }
    } else if (d.tipo === 'escudo') {   // Caballera
      const r = valorHab(id, 'radio') * area * (ex.radio || 1);
      vfx('light_shield_01', 0, 0, r / 48, { sigue: p, dy: -14 }); vfx('light_impact_01', 0, 0, r / 40, { sigue: p, dy: -16 });
      cerca(p.x, p.y - 10, r, e => { golpear(e, dano, d.elem, id); if (!e.jefe) empujar(e, 26); });
      p.bloqueo = Math.min(n, (p.bloqueo || 0) + 1);
    } else if (d.tipo === 'invocar') {   // Nigromante
      for (let i = 0; i < n && J.aliados.length < 14; i++) {
        const [x, y] = puntoLibre(p.x, p.y, 20, 50);
        J.aliados.push({ x, y, v: 8, dano, t: 0, paso: 0, dir: 'abajo', evo: H.evo, id }); vfx('dark_charge_01', x, y - 20, 0.5);
      }
    } else if (d.tipo === 'torbellino') {   // Bárbaro
      const r = valorHab(id, 'radio') * area * (ex.radio || 1);
      J.marcas.push({ tipo: 'giro', r, a: Math.random() * 6.28, v: 0.4, max: 0.4 }); particulas(p.x, p.y, '#a08868', 8, r);
      cerca(p.x, p.y - 10, r, e => { golpear(e, dano, d.elem, id); if (!e.jefe) empujar(e, 12); });
      if (H.evo) H.t *= 0.6;
    }
  }
  sinergias(dt);
}
function orbitas(id, H, dt, dano, area, ex) {
  const p = J.p, n = valorHab(id, 'n') + (ex.n || 0) + st.extra() + st.cantidad(), r = HABILIDADES[id].radio * area * (ex.radio || 1);
  H.ang = (H.ang || 0) + dt * (HABILIDADES[id].icono_orb ? 2.2 : 3.2);
  H.pos = [];
  const cdg = valorHab(id, 'cd');
  for (let i = 0; i < n; i++) {
    const a = H.ang + i / n * 6.28, x = p.x + Math.cos(a) * r, y = p.y - 16 + Math.sin(a) * r * 0.8;
    H.pos.push([x, y, a]);
    cerca(x, y + 16, 12, e => { e.golpeOrb = e.golpeOrb || {}; if ((e.golpeOrb[id] || 0) > J.tb) return; e.golpeOrb[id] = J.tb + cdg; golpear(e, dano, HABILIDADES[id].elem, id); });
  }
}
function aura(id, H, dt, dano, area) {
  const r = valorHab(id, 'radio') * area;
  H.r = r; H.t -= dt;
  if (H.t > 0) return;
  H.t = valorHab(id, 'cd') * st.cd();
  cerca(J.p.x, J.p.y, r, e => { golpear(e, dano, HABILIDADES[id].elem, id); if (H.evo && Math.random() < 0.05) curar(1); });
  if (HABILIDADES[id].cura) curar(HABILIDADES[id].cura * 0.6 * ((H.evo && EVOLUCIONES[id].extra.cura) || 1));   // Aura sagrada
}
function sinergias(dt) {
  for (const s of J.sin) {
    s.t -= dt;
    if (s.t > 0) continue;
    s.t = 4 * st.cd();
    const e = enemigoCercano(J.p.x, J.p.y, 320); if (!e) { s.t = 0.5; continue; }
    const ea = HABILIDADES[s.a].elem, eb = HABILIDADES[s.b].elem, dano = (valorHab(s.a, 'dano') + valorHab(s.b, 'dano')) * 1.2 * st.dano(), r = 70 * st.area();
    ataqueSinergia(s, e, ea, eb, dano, r);   // cada pareja con su forma (sinergias.js)
  }
  sinergiasFxPaso(dt);
}
// Esqueletos del Nigromante: van al enemigo más cercano y lo golpean; duran 8 s
function aliados(dt) {
  for (const a of J.aliados) {
    a.v -= dt; a.t -= dt;
    const e = enemigoCercano(a.x, a.y, 260);
    const tx = e ? e.x : J.p.x + 30, ty = e ? e.y : J.p.y + 10, dx = tx - a.x, dy = ty - a.y, l = Math.hypot(dx, dy) || 1;
    if (l > 18) { a.x += dx / l * 118 * dt; a.y += dy / l * 118 * dt; a.paso += 118 * dt / 9; a.dir = dirDe(dx, dy); enSuelo(a, 8); }
    else if (e && a.t <= 0) { a.t = 0.6; golpear(e, a.dano, 'sombra', a.id); if (a.evo) curar(0.5); }
    if (a.v <= 0) { vfx('dark_impact_01', a.x, a.y - 20, 0.5); alDeshacerseEsqueleto(a); }
  }
  J.aliados = J.aliados.filter(a => a.v > 0);
}
function moverProyectiles(dt) {
  for (const q of J.proy) {
    if (!q.alc) { q.alc = 1; const k = st.alcanceProy(); q.v *= k; if (q.ida) q.ida *= k; if (q.rebotes === undefined && !q.busca && !q.grav) q.rebotes = 0; q.rebotes += mej('rebote'); }   // alcance y rebote (v0.40)
    q.v -= dt;
    if (q.busca) {
      const e = enemigoCercano(q.x, q.y, 260);
      if (e) { const dx = e.x - q.x, dy = e.y - 18 - q.y, l = Math.hypot(dx, dy) || 1; q.vx += (dx / l * q.vel - q.vx) * dt * 4; q.vy += (dy / l * q.vel - q.vy) * dt * 4; }
    }
    if (q.vuelve && (q.ida -= dt) <= 0) {   // de regreso a la mano: puede volver a golpear a los mismos
      if (!q.regreso) { q.regreso = true; q.tocados.clear(); }
      const o = q.dueno || J.p, dx = o.x - q.x, dy = o.y - 18 - q.y, l = Math.hypot(dx, dy) || 1;
      q.vx = dx / l * q.vel * 1.2; q.vy = dy / l * q.vel * 1.2;
      if (l < 14) { q.v = 0; if (q.bloquea && !(o.santosT > J.t)) { o.santosT = J.t + 5; o.bloqueo = Math.max(o.bloqueo || 0, 1); } }   // el Escudo de los santos vuelve y te cubre (como mucho cada 5 s: antes te hacía casi intocable)
    }
    if (q.grav) q.vy += q.grav * dt;   // hacha: cae
    const kv = q.grav ? 1 : st.velProy();   // Carcaj ligero
    q.x += q.vx * dt * kv; q.y += q.vy * dt * kv;
    cerca(q.x, q.y + 18, q.tam + 4, e => {
      if (q.v <= 0 || q.tocados.has(e)) return;
      q.tocados.add(e);
      if (q.radio) { golpearEntorno(q.x, q.y + 18, q.radio * 0.7, q.elem, 0.6); sonar('op_boom', { vol: 0.35, min: 110 }); vfx(E2K[q.elem] + '_impact_01', q.x, q.y, q.radio / 30); particulas(q.x, q.y, ELEMENTOS[q.elem].color, 8, 90); cerca(q.x, q.y + 18, q.radio, o => golpear(o, q.dano, q.elem, q.id)); q.v = 0; return; }
      golpear(e, q.dano, q.elem, q.id);
      if (rebotar(q, e)) return;   // rebota al siguiente enemigo (escudo, mejora Rebote)
      if (q.busca && q.id === 'murcielagos' && Math.random() < 0.3) curar(1);   // solo los murciélagos curan
      if (q.perfora-- <= 0) q.v = 0;
    });
  }
  J.proy = J.proy.filter(q => q.v > 0);
  for (const b of J.balas) {
    b.v -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (Math.hypot(b.x - J.p.x, b.y - (J.p.y - 18)) < 12) { b.v = 0; tocarJugador({ dano: b.dano, jefe: true }); if (b.lento) J.p.lento = Math.max(J.p.lento || 0, b.lento); if (b.telarana) peligro('telarana', J.p.x, J.p.y, 26, 2.5); }
  }
  J.balas = J.balas.filter(b => b.v > 0);
}

// ── Experiencia y niveles ──
function recoger(dt) {
  const p = J.p, im = st.iman();
  for (const g of J.gemas) {
    const d = Math.hypot(p.x - g.x, p.y - 12 - g.y);
    if (d < im) g.atraida = true;
    if (g.atraida) { g.x += (p.x - g.x) * Math.min(1, dt * 9); g.y += (p.y - 12 - g.y) * Math.min(1, dt * 9); }
    if (d < 12) { g.ok = true; sonar('xp', { vol: 0.25, min: 35 }); J.xp += g.v * (J.rel.has('corona') ? 1.5 : 1) * (evMapa('luna') ? 2 : 1) * (1 + J.bon.xp + nObj('anillo') * OBJETOS.anillo.val + nObj('calavera') * OBJETOS.calavera.val * 0.5 + (arc('atraccion') ? 0.15 : 0) + (arc('pacto_oscuro') ? 0.5 : 0)); }
  }
  J.gemas = J.gemas.filter(g => !g.ok);
  if (J.gemas.length > 400) { const r = J.gemas.splice(0, 100); J.gemas.push({ x: r[0].x, y: r[0].y, v: r.reduce((s, g) => s + g.v, 0) }); }   // se juntan en una grande
  if (J.xp >= J.xpSig && J.modo === 'juego') {
    J.xp -= J.xpSig; J.nivel++; J.xpSig = Math.floor(J.xpSig * 1.13 + 3);
    anillo(p.x, p.y, 50, '#ffe27a', 0.5); vfx('light_column_01', 0, 0, 0.8, { sigue: p, dy: 6 }); sonar('levelup');
    mostrarSubida(opcionesNivel());
  }
}
function opcionesNivel() {
  const ops = [];
  const nh = huecosHab(), no = Object.keys(J.obj).length;
  for (const id in HABILIDADES) if (!J.desterrados.has('hab:' + id) && !(reto('solo_arma') && !J.hab[id]) && (J.hab[id] || HABILIDADES[id].propia || aprende(J.pj, id)) && (!HABILIDADES[id].propia || HABILIDADES[id].propia === J.pj || id === J.legado) && (J.hab[id] ? J.hab[id].nivel < MAX_NIVEL : nh < MAX_HAB)) ops.push({ tipo: 'hab', id });
  for (const id in OBJETOS) if (!J.desterrados.has('obj:' + id) && (!OBJETOS[id].exclusivo || OBJETOS[id].exclusivo === J.pj) && (J.obj[id] ? J.obj[id] < MAX_NIVEL : no < MAX_OBJ)) ops.push({ tipo: 'obj', id });
  const out = [];
  const nOp = 3 + (Math.random() < st.suerte() ? 1 : 0);   // Herradura: a veces una cuarta opción
  while (out.length < nOp && ops.length) out.push(ops.splice(Math.floor(Math.random() * ops.length), 1)[0]);
  if (!out.length) out.push(...opcionesLimite());   // todo al máximo: Límite superado (extras.js)
  return out;
}
function aplicarOpcion(o) {
  if (o.tipo === 'hab') { if (J.hab[o.id]) J.hab[o.id].nivel++; else J.hab[o.id] = { nivel: 1, t: 0.3, evo: false, desde: J.t }; }
  else if (o.tipo === 'obj') { J.obj[o.id] = (J.obj[o.id] || 0) + 1; (perfil.comp.obj = perfil.comp.obj || {})[o.id] = 1; if (o.id === 'corazon') { J.p.vidaMax += OBJETOS.corazon.val; curar(OBJETOS.corazon.val); } }
  else if (o.tipo === 'evo') { J.stats.evos = (J.stats.evos || 0) + 1; sonar('op_evolve'); vfx('light_aura_01', 0, 0, 1, { sigue: J.p, dy: 6, pasadas: 4 }); J.hab[o.id].evo = true; texto(J.p.x, J.p.y - 60, EVOLUCIONES[o.id].nombre + '!', '#ffd84a', true); }
  else if (o.tipo === 'sin') { J.stats.sinergias = (J.stats.sinergias || 0) + 1; sonar('fusion'); vfx(E2K[HABILIDADES[o.a].elem] + '_impact_01', 0, 0, 1.2, { sigue: J.p, dy: -20 }); vfx(E2K[HABILIDADES[o.b].elem] + '_impact_01', 0, 0, 0.9, { sigue: J.p, dy: -20 }); J.sin.push({ a: o.a, b: o.b, t: 1, nombre: nombreSinergia(HABILIDADES[o.a].elem, HABILIDADES[o.b].elem) }); }
  else if (o.tipo === 'rel') { sonar('op_reward'); J.rel.add(o.id); vfx('light_shield_01', 0, 0, 0.7, { sigue: J.p, dy: -20, pasadas: 2 }); }
  else if (o.tipo === 'mut') aplicarMutacion(o.id);
  else if (o.tipo === 'cura') { J.p.vidaMax += 10; J.p.vida = J.p.vidaMax; }
  else if (o.tipo === 'limite') aplicarLimite(o.id);
  else if (o.tipo === 'union') aplicarUnion(o.id);
  const C = perfil.comp;   // compendio: lo descubierto queda para siempre
  if (o.tipo === 'hab') C.hab[o.id] = 1; else if (o.tipo === 'evo') C.evo[o.id] = 1; else if (o.tipo === 'sin') C.sin[[HABILIDADES[o.a].elem, HABILIDADES[o.b].elem].sort().join('+')] = 1;
  anillo(J.p.x, J.p.y, 60, '#ffe27a', 0.5);
}

// ── Brechas ──
function brechas(dt) {
  if (J.mundo !== 'pradera') return;
  if (!J.portal && J.t >= J.sigBrecha && !J.final) {
    const [x, y] = puntoLibre(J.p.x, J.p.y, 150, 230);
    const eco = perfil.eco && !J.ecoVisto && J.brechas >= 2 && Math.random() < 0.5;
    if (eco) J.ecoVisto = true;
    J.portal = { x, y, v: AJUSTES_PARTIDA.brechaAbierta, mundo: eco ? 'eco' : (MAPAS[J.mapa.id].brechas || ORDEN_BRECHAS)[J.brechaIdx % (MAPAS[J.mapa.id].brechas || ORDEN_BRECHAS).length], anom: eco ? 'estable' : elegirAnomalia() };
    quizaAberrante(J.portal);
    const A = ANOMALIAS[J.portal.anom];
    if (MUNDOS[J.portal.mundo].aberrante) aviso('¡Brecha aberrante! Rompe sus núcleos: guarda mutaciones'); else aviso(eco ? '¡Tu eco te espera en una brecha!' : A.riesgo || J.portal.anom !== 'estable' ? `¡Brecha con anomalía: ${A.nombre}! ${A.desc}` : '¡Se abrió una brecha! Entra antes de que se cierre'); sonar('rift');
  }
  if (J.portal) {
    J.portal.v -= dt;
    if (Math.hypot(J.p.x - J.portal.x, J.p.y - J.portal.y) < 24) return entrarBrecha();
    if (J.portal.v <= 0) { const m = J.portal.mundo; J.portal = null; J.sigBrecha = J.t + AJUSTES_PARTIDA.cadaBrecha; invasion(m); }
  }
}
function entrarBrecha() {
  sonar('descend');
  const m = J.portal.mundo; J.anom = J.portal.anom || 'estable';
  J.guardado = { enem: J.enem, gemas: J.gemas, monedas: J.monedas, x: J.p.x, y: J.p.y, mapa: J.mapa };
  J.monedas = [];
  J.enem = []; J.gemas = []; J.proy = []; J.balas = []; J.vfx = []; J.pfx = []; J.retrasos = []; J.portal = null;
  J.mundo = m; J.mapa = generarMapa(J.mapa.semilla + '|' + m + J.brechaIdx, MUNDOS[m].bioma || m);
  [J.p.x, J.p.y] = J.mapa.inicio; cam.x = J.p.x; cam.y = J.p.y;
  for (const a of J.aliados) { a.x = J.p.x + azar(-20, 20); a.y = J.p.y + azar(-10, 10); } llevarP2();
  J.brechaT = 1.2; J.esbirrosT = 6;
  aviso(MUNDOS[m].nombre + (J.anom !== 'estable' ? ' · ' + ANOMALIAS[J.anom].nombre : ''));
}
function enBrecha(dt) {
  if (J.brechaT > 0 && (J.brechaT -= dt) <= 0) {
    if (aberrante()) empezarAberrante();   // aberrante: primero los núcleos (aberrantes.js)
    else { const e = crearJefe(MUNDOS[J.mundo].jefe, J.mapa.jefe[0], J.mapa.jefe[1]); if (J.mundo === 'eco') prepararEco(e); anomaliaEnJefe(e); }
  }
  if (J.jefe && (J.esbirrosT -= dt) <= 0) {   // unos pocos esbirros para ir sumando experiencia
    J.esbirrosT = anom('horda') ? 3 : 5;
    for (let i = 0; i < (anom('horda') ? 6 : 3); i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 220, 320); crearEnemigo(elegir(MUNDOS[J.mundo].esbirros || ['esqueleto', 'goblin', 'zombi']), x, y); }
  }
  anomaliaPaso(dt); aberrantePaso();
  if (J.cofre && Math.hypot(J.p.x - J.cofre.x, J.p.y - J.cofre.y) < 26) { pfx('cofre', J.cofre.x, J.cofre.y + 4, { siempre: true, s: 0.75 }); J.cofre = null; sonar('chest'); premioAnomalia(); mostrarRecompensa(aberrante() ? (premioAberrante(), opcionesAberrantes()) : opcionesRecompensa()); }
}
function opcionesRecompensa() {
  const evo = Object.keys(J.hab).filter(id => J.hab[id].nivel >= MAX_NIVEL && !J.hab[id].evo && nObj(EVOLUCIONES[id].obj) > 0).map(id => ({ tipo: 'evo', id }));
  const libres = Object.keys(J.hab).filter(id => !sinergiaDe(id) && !J.hab[id].absorbida && J.hab[id].nivel >= 2), sin = [];
  for (let i = 0; i < libres.length; i++) for (let k = i + 1; k < libres.length; k++) sin.push({ tipo: 'sin', a: libres[i], b: libres[k] });
  const rel = Object.keys(RELIQUIAS).filter(id => !J.rel.has(id)).map(id => ({ tipo: 'rel', id }));
  const out = [];
  out.push(...opcionesUnion().slice(0, 1));   // una unión posible va primero
  for (const lista of [evo, sin, rel]) if (lista.length) out.push(lista.splice(Math.floor(Math.random() * lista.length), 1)[0]);
  const resto = [...evo, ...sin, ...rel];
  const cuantas = J.mundo !== 'pradera' && ANOMALIAS[J.anom || 'estable'].riesgo >= 2 ? 4 : 3;
  if (J.mundo === 'eco' && J.legado) out.unshift({ tipo: 'hab', id: J.legado, legado: true });
  while (out.length < cuantas && resto.length) out.push(resto.splice(Math.floor(Math.random() * resto.length), 1)[0]);
  if (!out.length) out.push({ tipo: 'cura' });
  return out;
}
function salirBrecha() {
  const g = J.guardado;
  J.enem = g.enem; J.gemas = g.gemas; J.monedas = g.monedas; J.mapa = g.mapa; J.proy = []; J.balas = []; J.vfx = []; J.pfx = []; J.retrasos = []; J.p.x = g.x; J.p.y = g.y; cam.x = g.x; cam.y = g.y;
  J.mundo = 'pradera'; J.anom = null; J.guardado = null; J.brechas++; J.brechaIdx++; J.p.inv = 2;
  J.sigBrecha = J.t + AJUSTES_PARTIDA.cadaBrecha;
  aviso('Vuelves a ' + (MAPAS[J.mapa.id] || MAPAS.pradera).nombre);
  for (const a of J.aliados) { a.x = J.p.x + azar(-20, 20); a.y = J.p.y + azar(-10, 10); } llevarP2();
}
function aviso(t) { J.aviso = { t, v: 3 }; }

// ── Paso de la partida ──
function paso(dt) {
  if (!J || J.modo !== 'juego') return;
  J.tb += dt;
  const p = J.p, [dx, dy] = J.p.agarrado > 0 ? [0, 0] : direccion();   // la mano cortada te agarra un instante
  if (dx || dy) { p.x += dx * st.vel() * dt; p.y += dy * st.vel() * dt; p.paso += st.vel() * dt / 9; p.dir = dirDe(dx, dy); p.fx = dx; p.fy = dy; }
  enSuelo(p, 10);
  if (p.inv > 0) p.inv -= dt;
  if (p.lento > 0) p.lento -= dt;
  definitivaPaso(dt);
  const reg = st.regen();   // Corazón de roble + Recuperación
  if (reg) curar(reg * dt);
  estadisticasPaso(dt);
  const [cx, cy] = J.coop ? objetivoCamara() : [p.x, p.y];
  cam.x += (cx - cam.x) * Math.min(1, dt * 8); cam.y += (cy - cam.y) * Math.min(1, dt * 8);
  if (cam.temblor > 0) cam.temblor -= dt;
  if (J.mundo === 'pradera') {
    J.t += dt; J.eliteT -= dt;
    aparecer(dt);
    if (J.eliteT <= 0) { J.eliteT = 60; const [ex, ey] = puntoLibre(p.x, p.y, 280, 340); const el = hacerElite(crearEnemigo('orco', ex, ey, { vidaX: 8, xpX: 12, escala: 1.4 })); aviso('¡Un orco ' + AFIJOS[el.afijo].nombre.toLowerCase() + ' se acerca!'); sonar('op_warn'); }
    if (J.modoJuego === 'infinito' && J.t >= 900 && J.t >= (J.reyT || 900) && !J.jefe) {   // infinito: el Rey vuelve cada 10 min, cada vez más fuerte
      J.reyT = J.t + 600; const [fx, fy] = puntoLibre(p.x, p.y, 200, 240), e = crearJefe(jefeFinalDe(), fx, fy); e.mini = true; e.nombre = nombreFinal(); aviso('¡' + nombreFinal() + ' regresa!');
    }
    if (!J.final && J.t >= MODOS[J.modoJuego].dur) { J.final = true; J.portal = null; const [fx, fy] = puntoLibre(p.x, p.y, 200, 240); crearJefe(jefeFinalDe(), fx, fy, true); aviso('¡' + nombreFinal() + '!'); }
    brechas(dt); eventosPaso(dt); segadoraPaso(); eventosMapaPaso(dt);
  } else enBrecha(dt);
  llenarRejilla(J.enem);
  moverEnemigos(dt * ritmoEnemigos());
  if (J.modo !== 'juego') return;
  usarHabilidades(dt);
  armasPaso(dt); arcanasPaso(dt); familiarPaso(dt); entornoPaso(dt); exclusivosPaso(dt); unionesPaso(dt); conductasPaso(dt); guardianPaso(dt);
  if (J.coop) coopPaso(dt);
  aliados(dt);
  for (const r of J.retrasos) if ((r.t -= dt) <= 0) r.fn();
  J.retrasos = J.retrasos.filter(r => r.t > 0);
  moverProyectiles(dt);
  recoger(dt);
  actualizarInteractivos(dt);
  sueloPaso(dt);
  if (J.cofre && J.mundo === 'pradera' && J.modo === 'juego' && Math.hypot(J.p.x - J.cofre.x, J.p.y - J.cofre.y) < 26) { pfx('cofre', J.cofre.x, J.cofre.y + 4, { siempre: true, s: 0.75 }); J.cofre = null; sonar('chest'); mostrarRecompensa(opcionesRecompensa()); }
  for (const t of J.textos) { t.v -= dt; t.y -= 26 * dt; }
  J.textos = J.textos.filter(t => t.v > 0);
  const fr = Math.pow(0.92, dt * 60);   // mismo frenado a 30, 60 o 120 fps
  for (const q of J.parts) { q.v -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= fr; q.vy = q.vy * fr + 90 * dt; }
  J.parts = J.parts.filter(q => q.v > 0);
  for (const m of J.marcas) m.v -= dt;
  J.marcas = J.marcas.filter(m => m.v > 0);
  if (J.aviso && (J.aviso.v -= dt) <= 0) J.aviso = null;
  revisarConsejos();
}
