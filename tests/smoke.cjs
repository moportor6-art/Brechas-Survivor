// Prueba automática del juego (sin internet), como en los ports: menú → elegir habilidad → jugar con piloto automático
// (subidas de nivel incluidas) → brecha: entrar, vencer al jefe, abrir el cofre y elegir recompensa → volver → jefe final.
// Falla (y GitHub no publica la APK) si hay errores de JS, archivos que faltan o peticiones a internet.
// uso: node tests/smoke.cjs [carpeta www] [carpeta de capturas]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WWW = path.resolve(process.argv[2] || 'app/src/main/assets/www'), SHOTS = process.argv[3] || '';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', md: 'text/plain' };
const fail = [];
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WWW, p);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { fail.push('falta ' + p); r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1', main);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  // en GitHub se usa el Chrome que ya trae el runner (sin bajar navegadores de Playwright)
  const exe = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find(p => fs.existsSync(p));
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', e => fail.push('JS: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') fail.push('consola: ' + m.text()); });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : (fail.push('internet: ' + r.request().url()), r.abort())));
  const shot = async n => SHOTS && (fs.mkdirSync(SHOTS, { recursive: true }), await page.screenshot({ path: path.join(SHOTS, n + '.png') }));
  const elegirCarta = () => page.evaluate(() => { const c = document.querySelector('#cartas[style*="flex"] .carta'); if (c) { c.click(); return true; } return false; });
  await page.goto(base); await sleep(1200); await page.evaluate(() => { ajustes.consejos = false; ajustes.arcanas = false; }); await shot('1-menu');
  await page.click('#btn-jugar'); await sleep(400); await shot('2-elegir');
  if (!(await page.evaluate(() => document.getElementById('preparar').style.display === 'flex' && document.querySelectorAll('.tarjeta.pj').length === 17))) fail.push('no abrió Preparar');
  await page.evaluate(() => { prepPj = 'caminante'; }); await page.click('#prep-jugar'); await sleep(300);
  if (!(await page.evaluate(() => J && J.modo === 'juego' && J.pj === 'caminante' && J.hab.tajo))) fail.push('no empezó la partida con su habilidad propia');
  // cada personaje con su habilidad propia, al máximo y evolucionada, 3 s contra enemigos (que no truene ninguna)
  for (const pj of ['caminante', 'maga', 'caballera', 'cazadora', 'nigromante', 'barbaro', 'picaro', 'druida', 'bardo']) {
    const r = await page.evaluate(async pj => {
      nuevaPartida(pj); const h = PERSONAJES[pj].habilidad; J.hab[h].nivel = 5; J.hab[h].evo = true; window.__ms = window.__ms || mostrarSubida; mostrarSubida = () => {};
      for (let i = 0; i < 30; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 40, 140); crearEnemigo('zombi', x, y); }
      await new Promise(r => setTimeout(r, 3000)); J.p.vida = J.p.vidaMax;
      return [h, J.kills, Object.keys(J.hab).every(k => !HABILIDADES[k].propia || HABILIDADES[k].propia === pj)];
    }, pj);
    if (!r[1]) fail.push(pj + ': su habilidad ' + r[0] + ' no derrotó a nadie');
    if (!r[2]) fail.push(pj + ': tiene la habilidad propia de otro');
  }
  // definitiva de cada personaje: cargada, se lanza y no truena
  for (const pj of ['caminante', 'maga', 'caballera', 'cazadora', 'nigromante', 'barbaro', 'picaro', 'druida', 'bardo']) {
    const r = await page.evaluate(async pj => {
      nuevaPartida(pj); J.ult = 1;
      for (let i = 0; i < 25; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 40, 140); crearEnemigo('zombi', x, y); }
      await new Promise(r => setTimeout(r, 200)); definitiva(); await new Promise(r => setTimeout(r, 2500));
      return [J.ult < 1, J.kills + (J.levantar > 0 || J.aliados.length ? 1 : 0)];
    }, pj);
    if (!r[0] || !r[1]) fail.push(pj + ': la definitiva no funcionó ' + r);
  }
  await shot('2c-definitiva');
  // jefes nuevos: cada ataque propio se ejecuta sin errores
  const pat = await page.evaluate(async () => {
    nuevaPartida('caballera'); J.p.vida = J.p.vidaMax = 99999; const out = [];
    for (const [id, pt] of [['lobo_escarcha', 'aullido'], ['rey_lagarto', 'cadena'], ['rey_lagarto', 'cristal'], ['jabali_ancestral', 'embestida']]) {
      J.enem = []; const e = crearJefe(id, J.p.x + 90, J.p.y); e.def = Object.assign({}, e.def, { patrones: [pt] }); e.ia.t = 0;
      await new Promise(r => setTimeout(r, 2600)); out.push(pt + ':' + (J.p.vida < 99999 || e.inmune !== undefined || pt === 'embestida'));
      J.p.vida = 99999;
    }
    return out;
  });
  if (pat.some(x => x.endsWith('false'))) fail.push('ataques de jefe: ' + pat);
  // anomalía, invasión y eco
  const esp = await page.evaluate(async () => {
    nuevaPartida('caminante'); J.p.vida = J.p.vidaMax = 99999; const o = {};
    J.brechaIdx = 1; J.sigBrecha = 0; await new Promise(r => setTimeout(r, 300));
    o.anom = !!(J.portal && J.portal.anom);
    J.portal.v = 0.01; await new Promise(r => setTimeout(r, 300));   // la dejamos cerrar: invade
    o.invasion = !!(J.jefe && J.jefe.invasor) && J.enem.length > 8;
    J.jefe.vida = 1; golpear(J.jefe, 99, 'fuego'); o.invasorMuerto = J.stats.invasores === 1;
    J.enem = []; J.brechas = 2; J.sigBrecha = 0; J.anomForzada = true;
    perfil.eco = { pj: 'maga', nivel: 20, t: 600, habs: [['meteoro', 5, true], ['bola_fuego', 3, false]] };
    for (let i = 0; i < 20 && !(J.portal && J.portal.mundo === 'eco'); i++) { J.portal = null; J.ecoVisto = false; J.sigBrecha = 0; await new Promise(r => setTimeout(r, 50)); }
    J.p.x = J.portal.x; J.p.y = J.portal.y; await new Promise(r => setTimeout(r, 2200));
    o.eco = J.mundo === 'eco' && J.jefe && J.jefe.eco && J.jefe.hoja === 'maga';
    J.jefe.vida = 1; golpear(J.jefe, 99, 'fuego'); await new Promise(r => setTimeout(r, 100));
    J.p.x = J.cofre.x; J.p.y = J.cofre.y; await new Promise(r => setTimeout(r, 300));
    o.legado = J.modo === 'elegir' && /Legado/.test(document.getElementById('cartas').textContent);
    document.querySelector('#cartas .carta').click(); o.vuelve = J.mundo === 'pradera' && !!J.hab.meteoro;
    J.anom = 'oscuridad'; return o;
  });
  for (const k of ['anom', 'invasion', 'invasorMuerto', 'eco', 'legado', 'vuelve']) if (!esp[k]) fail.push('especiales: falla ' + k + ' ' + JSON.stringify(esp));
  await page.evaluate(() => { pantallaCompendio(); }); await shot('2d-compendio');
  if (!(await page.evaluate(() => /Sinergias/.test(document.getElementById('compendio-lista').textContent)))) fail.push('compendio vacío');
  await page.evaluate(() => { pantalla(null); });
  await shot('2b-personajes');
  await page.evaluate(() => { mostrarSubida = window.__ms; });
  await page.evaluate(() => nuevaPartida('caminante')); await sleep(200);
  // piloto: camina en círculos y elige la primera carta cuando sube de nivel
  const piloto = async (seg, foto) => {
    for (let i = 0; i < seg * 4; i++) {
      const k = ['w', 'd', 's', 'a'][Math.floor(i / 6) % 4];
      await page.keyboard.down(k); await sleep(250); await page.keyboard.up(k);
      await elegirCarta();
      await page.evaluate(() => { if (J && J.p.vida < 40) J.p.vida = J.p.vidaMax; });   // la prueba no busca morir
      if (foto && i === seg * 2) await shot(foto);
    }
  };
  await piloto(12, '3-partida');
  // cosas del mapa: santuario (bendición), mena (oro), cofre (cuesta oro y da carta), altar del desafío (jefe y recompensa)
  const usar = tipo => page.evaluate(t => { const o = J.cosas.find(c => c.tipo === t && !c.usado); if (!o) return false; J.p.x = o.x; J.p.y = o.y + 4; return true; }, tipo);
  if (!(await usar('santuario'))) fail.push('no hay santuarios');
  await sleep(2600);
  if (!(await page.evaluate(() => J.cosas.some(c => c.tipo === 'santuario' && c.usado)))) fail.push('el santuario no se activó');
  await usar('mena'); await sleep(1500);
  if (!(await page.evaluate(() => J.oro > 0))) fail.push('la mena no dio oro');
  await page.evaluate(() => { J.oro += 50; }); await usar('cofre'); await sleep(1300);
  if (!(await page.evaluate(() => J.modo === 'elegir' && /Cofre/.test(document.getElementById('cartas-titulo').textContent)))) fail.push('el cofre no se abrió');
  await shot('3b-cofre'); await elegirCarta(); await sleep(200);
  await usar('altar_jefe'); await sleep(3000);
  if (!(await page.evaluate(() => J.jefe && J.jefe.altar))) fail.push('el altar no invocó al jefe');
  await page.evaluate(() => { J.jefe.vida = 1; J.jefe.x = J.p.x + 30; J.jefe.y = J.p.y; });
  for (let i = 0; i < 80 && !(await page.evaluate(() => /desafío/.test(document.getElementById('cartas-titulo').textContent) && J.modo === 'elegir')); i++) {
    await page.evaluate(() => { if (J.modo === 'elegir' && !/desafío/.test(document.getElementById('cartas-titulo').textContent)) document.querySelector('.carta').click(); if (J.jefe) J.jefe.vida = 1; if (J.cofre) { J.p.x = J.cofre.x; J.p.y = J.cofre.y; } }); await sleep(100);
  }
  if (!(await page.evaluate(() => /desafío/.test(document.getElementById('cartas-titulo').textContent)))) fail.push('el jefe del altar no dio recompensa ' + JSON.stringify(await page.evaluate(() => [J.modo, !!J.jefe, J.jefe && J.jefe.vida, !!J.cofre, document.getElementById('cartas-titulo').textContent, J.p.vida])));
  await elegirCarta(); await sleep(200);
  if (!(await page.evaluate(() => J.mundo === 'pradera' && J.modo === 'juego'))) fail.push('después del desafío no siguió la partida');
  await page.evaluate(() => { J.t = 200; J.hab.bola_fuego = J.hab.bola_fuego || { nivel: 1, t: 0, evo: false }; J.hab.cuchillas = { nivel: 3, t: 0, evo: false }; J.sigBrecha = J.t; });
  await sleep(400);
  if (!(await page.evaluate(() => !!J.portal))) fail.push('no apareció la brecha');
  await shot('4-portal');
  // la brecha puede cerrarse o tragarse al jugador entre llamadas: se reabre si hace falta
  await page.evaluate(() => { if (J.mundo === 'pradera' && !J.portal) { J.sigBrecha = J.t; } });
  await page.waitForFunction(() => J.portal || J.mundo !== 'pradera', null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => { if (J.portal) { J.p.x = J.portal.x; J.p.y = J.portal.y; } });
  await sleep(2200);
  const enB = await page.evaluate(() => [J.mundo, !!J.jefe]);
  if (enB[0] === 'pradera' || !enB[1]) fail.push('no entró a la brecha o no salió el jefe: ' + enB);
  await piloto(3, '5-brecha');
  await page.evaluate(() => { J.jefe.vida = 1; J.jefe.x = J.p.x + 30; J.jefe.y = J.p.y; });
  const listo = () => page.evaluate(() => !!J.cofre || J.brechas > 0 || (J.modo === 'elegir' && /brecha/i.test(document.getElementById('cartas-titulo').textContent)));
  for (let i = 0; i < 40 && !(await listo()); i++) {   // sin piloto: que no recoja el cofre solo
    await page.evaluate(() => { const t = document.getElementById('cartas-titulo').textContent; if (J.modo === 'elegir' && !/brecha/i.test(t)) document.querySelector('.carta').click(); J.jefe && (J.jefe.vida = 1); });
    await sleep(100);
  }
  if (!(await listo())) fail.push('el jefe no soltó el cofre');
  if (await page.evaluate(() => J.brechas === 0)) {
    await page.evaluate(() => { if (J.cofre) { J.p.x = J.cofre.x; J.p.y = J.cofre.y; } });
    await sleep(500); await shot('6-recompensa');
    const tit = await page.evaluate(() => document.getElementById('cartas-titulo').textContent);
    if (!/brecha/i.test(tit)) fail.push('no salió la recompensa (título: ' + tit + ')');
    await elegirCarta(); await sleep(300);
  }
  const vuelta = await page.evaluate(() => [J.mundo, J.brechas, J.sin.length + J.rel.size + Object.values(J.hab).filter(h => h.evo).length]);
  if (vuelta[0] !== 'pradera' || vuelta[1] !== 1 || vuelta[2] < 1) fail.push('al volver: ' + vuelta);
  await piloto(3);
  await page.evaluate(() => { J.t = AJUSTES_PARTIDA.duracion; });
  await sleep(600);
  if (!(await page.evaluate(() => J.jefe && J.jefe.final))) fail.push('no salió el jefe final');
  await shot('7-final');
  await page.evaluate(() => { J.jefe.vida = 1; J.jefe.x = J.p.x + 20; J.jefe.y = J.p.y; });
  await piloto(2);
  await sleep(900);
  if (!(await page.evaluate(() => document.getElementById('fin').style.display === 'flex'))) fail.push('no terminó la partida al vencer al jefe final');
  await shot('8-fin');
  if (!(await page.evaluate(() => /oro/.test(document.getElementById('fin-datos').textContent) && perfil.oro > 0))) fail.push('no se guardó el oro al terminar');
  // mejoras permanentes, logros y ajustes
  const comp = await page.evaluate(() => { document.getElementById('btn-fin').click(); perfil.oro += 1000; pantallaMejoras(); const b = document.querySelector('#mejoras-lista .carta:not([disabled])'); b.click(); return Object.values(perfil.mejoras).reduce((a, n) => a + n, 0); });
  if (comp !== 1) fail.push('no se pudo comprar una mejora');
  await shot('9-mejoras');
  await page.evaluate(() => { pantallaLogros(); }); await shot('9b-logros');
  if (!(await page.evaluate(() => document.querySelectorAll('#logros-lista li').length >= 15))) fail.push('faltan logros o misiones');
  // Gráficos: cada fila con su última opción (sin límite… automático), y el juego sigue andando con todo cambiado
  await page.evaluate(() => { menu(); pantallaGraficos('menu'); for (const f of document.querySelectorAll('.gfx-seg')) { const bs = f.querySelectorAll('.gfx-op'); bs[bs.length - 1].click(); } });
  await shot('9c-graficos');
  if (!(await page.evaluate(() => document.querySelectorAll('.gfx-fila').length === 19 && ajustes.res === 'baja' && ajustes.verFps === false))) fail.push('la ventana de gráficos no aplicó');
  await page.evaluate(() => { ajustes.verFps = true; ajustes.dps = true; ajustes.bateria = 'si'; nuevaPartida('caminante'); pantalla(null); }); await piloto(2);
  if (!(await page.evaluate(() => fpsMax() === 30 && resolucion() === 'baja' && fpsVisto > 0))) fail.push('el modo batería o el contador de FPS no funcionan');
  // Editor del HUD: se arrastra la vida con el mouse y se esconde el ★
  await page.evaluate(() => { alPausar(); EditorHUD.abrir(); });
  const rv = await page.evaluate(() => EditorHUD.rects().find(r => r[0] === 'vida')[1]);
  await page.mouse.move(rv[0] + 30, rv[1] + 8); await page.mouse.down(); await page.mouse.move(rv[0] + 230, rv[1] + 108, { steps: 6 }); await page.mouse.up();
  await shot('9d-editarhud');
  const hudOk = await page.evaluate(() => { const c = EditorHUD.cfg.vida; EditorHUD.cerrar(); return !!c && c.x > 100 && c.y > 50 && J.modo === 'pausa' && document.getElementById('pausa').style.display === 'flex'; });
  if (!hudOk) fail.push('el editor del HUD no movió la vida');
  await page.evaluate(() => { seguir(); }); await sleep(600); await shot('9e-hud-movido');
  // la embestida del Jabalí rompe obstáculos
  const roto = await page.evaluate(async () => {
    const o = J.mapa.obst[0], n = J.mapa.obst.length; J.enem = [];
    const e = crearJefe('jabali_ancestral', o.ax, o.ay); e.ia = { fase: 'cargar', t: 0.5, patron: 'embestida', vx: 0, vy: 0, rep: 1 };
    await new Promise(r => setTimeout(r, 300)); return J.mapa.obst.length < n;
  });
  if (!roto) fail.push('la embestida no rompió el obstáculo');
  // v0.9 — música: suena la pista del mundo
  const mus = await page.evaluate(async () => { arrancarMusica(); nuevaPartida('caminante'); pantalla(null); await new Promise(r => setTimeout(r, 400)); return pistaActual; });
  if (mus !== 'pradera') fail.push('la música no cambió a la pradera: ' + mus);
  // guardar y continuar
  const gc = await page.evaluate(async () => {
    J.t = 200; J.nivel = 7; J.kills = 123; J.hab.bola_fuego = { nivel: 3, t: 0, evo: false }; J.rel.add('prisma'); J.oro = 55;
    alPausar(); document.getElementById('btn-salir').click();
    const boton = document.getElementById('btn-continuar').style.display !== 'none';
    document.getElementById('btn-continuar').click(); await new Promise(r => setTimeout(r, 300));
    return boton && J.modo === 'juego' && J.nivel === 7 && J.kills === 123 && J.hab.bola_fuego.nivel === 3 && J.rel.has('prisma') && J.oro === 55 && J.t >= 200;
  });
  if (!gc) fail.push('guardar y continuar la partida no funcionó');
  await shot('10-continuar');
  // tutorial: el primer consejo pausa y se cierra con Entendido
  const tut = await page.evaluate(async () => {
    perfil.consejos = {}; ajustes.consejos = true; await new Promise(r => setTimeout(r, 300));
    const ok = J.modo === 'consejo' && document.getElementById('consejo').style.display === 'flex';
    document.getElementById('btn-consejo').click(); ajustes.consejos = false; return ok && J.modo === 'juego';
  });
  if (!tut) fail.push('el tutorial no apareció');
  // mando simulado: el stick mueve y A lanza la definitiva; en menús, A elige
  const pad = await page.evaluate(async () => {
    const b = n => Array.from({ length: 17 }, (_, i) => ({ pressed: i === n, value: i === n ? 1 : 0 }));
    let estado = { axes: [1, 0, 0, 0], buttons: b(-1) };
    navigator.getGamepads = () => [{ index: 0, connected: true, axes: estado.axes, buttons: estado.buttons }];
    const x0 = J.p.x; await new Promise(r => setTimeout(r, 400)); const mueve = J.p.x > x0 + 10;
    J.ult = 1; estado = { axes: [0, 0, 0, 0], buttons: b(0) }; await new Promise(r => setTimeout(r, 100)); const ult = J.ult < 1;
    estado = { axes: [0, 0, 0, 0], buttons: b(-1) }; await new Promise(r => setTimeout(r, 60));
    estado = { axes: [0, 0, 0, 0], buttons: b(9) }; await new Promise(r => setTimeout(r, 60)); const pausa = J.modo === 'pausa';
    estado = { axes: [0, 0, 0, 0], buttons: b(-1) }; await new Promise(r => setTimeout(r, 60));
    estado = { axes: [0, 0, 0, 0], buttons: b(0) }; await new Promise(r => setTimeout(r, 60));   // A sobre el primer botón (Seguir)
    estado = { axes: [0, 0, 0, 0], buttons: b(-1) }; await new Promise(r => setTimeout(r, 60));
    estado = { axes: [0, 0, 0, 0], buttons: b(0) }; await new Promise(r => setTimeout(r, 60));
    delete navigator.getGamepads;
    return [mueve, ult, pausa, J.modo === 'juego'];
  });
  if (pad.some(x => !x)) fail.push('mando: ' + pad);
  // minimapa en el HUD
  if (!(await page.evaluate(async () => { ajustes.minimapa = true; await new Promise(r => setTimeout(r, 200)); return !!J.mapa.mini; }))) fail.push('no se dibujó el minimapa');
  // trajes y maldición
  const tr = await page.evaluate(() => {
    perfil.oro += 500; pantallaTrajes(); document.querySelector('.traje[data-h="maga_t1"]').click();
    perfil.stats.victorias = Math.max(1, perfil.stats.victorias); perfil.maldicion = 3; nuevaPartida('maga');
    const e = crearEnemigo('zombi', J.p.x + 100, J.p.y);
    return [trajeDe('maga') === 'maga_t1' && J.hoja === 'maga_t1', J.maldicion === 3 && e.vida > ENEMIGOS.zombi.vida * 1.5];
  });
  if (tr.some(x => !x)) fail.push('trajes/maldición: ' + tr + ' ' + await page.evaluate(() => JSON.stringify([perfil.oro, trajeDe('maga'), J.hoja, perfil.trajesComprados])));
  await page.evaluate(() => { pantalla(null); }); await sleep(300); await shot('11-traje');
  await page.evaluate(() => { perfil.maldicion = 0; pantallaTrajes(); }); await shot('11b-trajes');
  // cooperativo local: el jugador 2 se mueve con flechas, ataca con su habilidad, recibe daño y revive
  const co = await page.evaluate(async () => {
    modoCoop = true; abrirPreparar(); prepPj = 'caminante'; pintarPreparar(); document.getElementById('x-j2').click();
    document.querySelector('#prep-pjs [data-pj="maga"]').click(); const p2sel = prepP2 === 'maga' && prepPj === 'caminante' && !!document.querySelector('#prep-pjs .lado.j2');
    jugarPreparar(); modoCoop = false; prepLado = 1; prepP2 = null;
    J.p.vida = J.p.vidaMax = 99999; const ms = mostrarSubida; mostrarSubida = () => {};
    const x0 = J.p2.x; teclas.add('arrowright'); await new Promise(r => setTimeout(r, 400)); teclas.delete('arrowright');
    const mueve = J.p2.x > x0 + 10;
    for (let i = 0; i < 20; i++) { const [x, y] = puntoLibre(J.p2.x, J.p2.y, 30, 120); crearEnemigo('zombi', x, y); }
    const k0 = J.kills; await new Promise(r => setTimeout(r, 2500));
    J.p2.vida = 1; J.p2.inv = 0; J.p2.bloqueo = 0; tocarP2({ dano: 50 }); const cae = J.p2.caido; J.p2.reviveT = 0.1; await new Promise(r => setTimeout(r, 300));
    J.p2.ult = 1; definitivaP2(); mostrarSubida = ms;
    return [p2sel, J.coop && J.p2.pj === 'maga', mueve, J.kills > k0, cae && !J.p2.caido, J.p2.ult < 1];
  });
  if (co.some(x => !x)) fail.push('cooperativo: ' + co + ' ' + await page.evaluate(() => JSON.stringify([J.modo, J.p2.caido, J.p2.reviveT, J.p.vida])));
  await shot('12-coop');
  // v0.11: subida con rerrolar/saltar/desterrar, eventos, minijefes, objetos del suelo y élites
  const mec = await page.evaluate(async () => {
    const o = {}; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e6;
    mostrarSubida(opcionesNivel()); const antes = [...document.querySelectorAll('#cartas-lista .carta')].map(c => c.textContent).join();
    document.getElementById('x-rerrolar').click(); o.rerrolar = J.cargas.rerrolar === 1 && J.modo === 'elegir';
    document.getElementById('x-desterrar').click(); document.querySelector('#cartas-lista .carta').click(); o.desterrar = J.desterrados.size === 1 && J.modo === 'elegir';
    const v = J.p.vida = J.p.vidaMax / 2; document.getElementById('x-saltar').click(); o.saltar = J.modo === 'juego' && J.p.vida > v;
    for (const k of Object.keys(EVENTOS)) { const n = J.enem.length; EVENTOS[k].fn(); o['ev_' + k] = J.enem.length > n + 10; }
    J.enem = []; J.jefe = null; J.t = 301; eventosPaso(0.016); o.carnicero = !!(J.jefe && J.jefe.tipo === 'carnicero' && J.jefe.mini);
    J.jefe.vida = 1; golpear(J.jefe, 99, 'fuego', 'tajo'); o.cofreMini = !!J.cofre; J.cofre = null;
    for (const t of ['carne', 'iman', 'reloj', 'bomba']) { soltarObjeto(J.p.x + 4, J.p.y, t); }
    for (let i = 0; i < 5; i++) crearEnemigo('zombi', J.p.x + 60 + i * 10, J.p.y);
    await new Promise(r => setTimeout(r, 200)); o.suelo = J.suelo.length === 0 && J.congelado > 0;
    const el = hacerElite(crearEnemigo('orco', J.p.x + 40, J.p.y, { escala: 1.4 })); el.vida = 1; el.escudo = 0; el.intangible = 0; golpear(el, 1e6, 'fuego', 'tajo');
    o.elite = !!el.afijo && J.suelo.some(s => s.tipo === 'cofrecito');
    o.tabla = /Tajo/.test(tablaDano());
    J.suelo = []; for (const t of ['oro', 'cristal', 'escudo', 'rabia', 'prisa']) soltarObjeto(J.p.x + 3, J.p.y, t);
    const oro0 = J.oro; await new Promise(r => setTimeout(r, 200)); o.powerups = J.suelo.length === 0 && J.oro > oro0 && J.p.inv > 3 && J.furia > 0;
    J.braseroT = 0; eventosPaso(0.016); const br = J.enem.find(e => e.brasero); o.brasero = !!br;
    if (br) { const k = J.kills; golpear(br, 99, 'fuego', 'tajo'); o.braseroSuelta = J.suelo.length === 1 && J.kills === k; }
    return o;
  });
  for (const [k, v] of Object.entries(mec)) if (!v) fail.push('mecánica: ' + k);
  await shot('14-mecanicas');
  // v0.13: modos, segundo mapa y jefes que escalan
  const md = await page.evaluate(async () => {
    const o = {}; const m0 = perfil.modo, a0 = perfil.mapa;
    perfil.modo = 'infinito'; perfil.mapa = 'camposanto'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9;
    o.camposanto = J.mapa.id === 'camposanto' && J.modoJuego === 'infinito';
    J.t = 901; J.enem = []; J.jefe = null; await new Promise(r => setTimeout(r, 200)); o.sinFinal = !J.final && !!(J.jefe && J.jefe.mini);
    perfil.modo = 'dificil'; perfil.mapa = 'pradera'; nuevaPartida('caminante'); const ed = crearEnemigo('zombi', J.p.x + 200, J.p.y);
    perfil.modo = 'normal'; nuevaPartida('caminante'); const en = crearEnemigo('zombi', J.p.x + 200, J.p.y); o.dificil = ed.vida > en.vida * 1.5;
    J.t = 720; J.nivel = 32; const j = crearJefe('minotauro', J.p.x + 300, J.p.y); o.jefeEscala = j.vidaMax > 9000;
    j.vida = j.vidaMax * 0.4; iaJefe(j, 0.016); o.furia = !!j.enfurecido;
    perfil.modo = m0; perfil.mapa = a0; return o;
  });
  for (const [k, v] of Object.entries(md)) if (!v) fail.push('modos: ' + k);
  // v0.15: armas y pasivos nuevos, arcanas
  const v15 = await page.evaluate(async () => {
    const o = {}; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; mostrarSubida = () => {};
    for (const id of ['agua_bendita', 'latigo', 'hacha', 'cruz', 'grimorio', 'relampago', 'drenar', 'granada', 'espinas', 'haz']) J.hab[id] = { nivel: 5, t: 0, evo: true };
    for (const k of ['vela', 'pergamino', 'anillo', 'calavera', 'capa', 'colmillo']) J.obj[k] = 5;
    for (let i = 0; i < 40; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 30, 160); crearEnemigo('zombi', x, y); }
    await new Promise(r => setTimeout(r, 2500)); o.armas = J.kills > 20 && J.zonas.length >= 0;
    ajustes.arcanas = true; nuevaPartida('caminante'); pantalla(null); J.t = 4; await new Promise(r => setTimeout(r, 200));
    o.arcanaOfrece = J.modo === 'elegir' && /Arcana/.test(document.getElementById('cartas-titulo').textContent);
    document.querySelector('#cartas-lista .carta').click(); o.arcanaElegida = J.arcanas.size === 1 && J.modo === 'juego';
    J.arcanas = new Set(Object.keys(ARCANAS)); J.p.vida = J.p.vidaMax = 1e9; for (let i = 0; i < 20; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 30, 140); crearEnemigo('zombi', x, y); }
    await new Promise(r => setTimeout(r, 1500)); o.arcanasJuntas = J.kills > 0;
    ajustes.arcanas = false; mostrarSubida = window.__ms; return o;
  });
  for (const [k, v] of Object.entries(v15)) if (!v) fail.push('v0.15: ' + k);
  // v0.16: Segadora, mercader, apuntado, velocidad, vibración
  const v16 = await page.evaluate(async () => {
    const o = {}; nuevaPartida('caminante'); pantalla(null); J.modoJuego = 'clasico'; J.final = true; J.t = 1800 + 61; J.p.vida = J.p.vidaMax = 1e9;
    await new Promise(r => setTimeout(r, 150)); const s = J.enem.find(e => e.segadora);
    o.segadora = !!s; if (s) { golpear(s, 1e9, 'fuego'); o.inmortal = !s.muerto; }
    nuevaPartida('caminante'); pantalla(null); J.oro = 500; abrirTienda(); o.tiendaAbre = J.modo === 'elegir' && document.querySelectorAll('#cartas-lista .carta').length === 5;
    J.p.vida = 10; document.querySelector('#cartas-lista .carta').click(); o.compra = J.oro < 500 && J.p.vida > 10 && J.modo === 'elegir';
    [...document.querySelectorAll('#cartas-lista .carta')].pop().click(); o.salir = J.modo === 'juego';
    o.mercaderEnMapa = J.cosas.some(c => c.tipo === 'mercader');
    ajustes.apuntado = 'manual'; J.p.fx = 1; J.p.fy = 0; const f = apuntar(J.p, 300); o.manual = f.x > J.p.x && Math.abs(f.y - J.p.y) < 1;
    ajustes.apuntado = 'auto'; vibrar(10); ajustes.rapido = true; o.rapido = velocidadJuego() === 1.5; ajustes.rapido = false;
    return o;
  });
  for (const [k, v] of Object.entries(v16)) if (!v) fail.push('v0.16: ' + k);
  // v0.17: ataúdes y secretos, desafío diario, pantalla final
  const v17 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'pradera'; perfil.modo = 'normal'; delete perfil.stats.ataud_esqueleto; nuevaPartida('caminante'); pantalla(null);
    const at = J.cosas.find(c => c.tipo === 'ataud'); o.ataud = !!at && !desbloqueado('esqueleto');
    if (at) { abrirAtaud(at); o.secreto = desbloqueado('esqueleto'); }
    const a = retoDiario('2026-12-03'), b = retoDiario('2026-12-03'), c = retoDiario('2026-12-04'); o.retoFijo = JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c);
    jugarDiario(); const r = retoDiario(); o.diario = J.diario === fechaHoy() && J.pj === r.pj && J.mapa.id === r.mapa && !!J.hab[r.extra] && J.modoJuego === r.modo;
    J.t = 300; J.kills = 50; finPartida(false); await new Promise(z => setTimeout(z, 700));
    o.finDiario = perfil.diario && perfil.diario.fecha === fechaHoy() && perfil.diario.mejor > 0 && /Desafío diario/.test(document.getElementById('fin-datos').textContent);
    o.finCasillas = document.querySelectorAll('#fin-stats .fin-casilla').length === 5 && document.getElementById('fin').classList.contains('perdio');
    nuevaPartida('esqueleto'); pantalla(null); J.ult = 1; definitiva(); o.ultSecreto = J.proy.filter(q => q.id === 'ult').length === 24;
    delete perfil.stats.ataud_esqueleto; return o;
  });
  for (const [k, v] of Object.entries(v17)) if (!v) fail.push('v0.17: ' + k);
  // v0.18: Torre de los Lamentos, su jefe final y jefes grandes de PixelHand
  const v18 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'torre'; perfil.modo = 'normal'; delete perfil.stats.ataud_carnicero; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9;
    o.mapa = J.mapa.id === 'torre' && J.mapa.deco.length > 50 && J.cosas.some(c => c.tipo === 'ataud' && c.pj === 'carnicero');
    J.t = 900; await new Promise(r => setTimeout(r, 200)); o.final = !!J.jefe && J.jefe.final && J.jefe.tipo === 'gargola' && J.jefe.nombre === 'Gárgola madre'; const fin = J.jefe; if (!fin) return { final: false, dbg: JSON.stringify([J.t, J.final, J.modo, J.mundo, !!J.jefe]) };
    for (const id of ['coloso', 'ojo_abismo']) { const e = crearJefe(id, J.p.x + 120, J.p.y); e.mini = true; }
    await new Promise(r => setTimeout(r, 1500)); o.jefesVivos = J.enem.filter(e => e.jefe).length >= 1;
    fin.vida = 1; golpear(fin, 99, 'fuego'); await new Promise(r => setTimeout(r, 800));
    o.gana = J.modo === 'fin' && /Gárgola madre/.test(document.getElementById('fin-titulo').textContent);
    perfil.stats.ataud_carnicero = 1; nuevaPartida('carnicero'); pantalla(null); J.ult = 1; definitiva(); await new Promise(r => setTimeout(r, 900));
    o.ultCarnicero = J.proy.filter(q => q.id === 'ult' && q.hacha).length > 0;
    delete perfil.stats.ataud_carnicero; perfil.mapa = 'pradera'; return o;
  });
  for (const [k, v] of Object.entries(v18)) if (!v) fail.push('v0.18: ' + k + ' ' + (v18.dbg || ''));
  await page.evaluate(() => { perfil.mapa = 'torre'; nuevaPartida('caminante'); pantalla(null); J.p.vida = 1e9; const e = crearJefe('gargola', J.p.x + 90, J.p.y); crearJefe('coloso', J.p.x - 90, J.p.y); crearJefe('ojo_abismo', J.p.x, J.p.y - 80); });
  await sleep(600); await shot('15-torre'); await page.evaluate(() => { perfil.mapa = 'pradera'; });
  // sangre y ambiente oscuro: matar deja manchas en el suelo
  const sg = await page.evaluate(async () => {
    ajustes.sangre = 'normal'; ajustes.oscuro = true; nuevaPartida('barbaro'); pantalla(null); await new Promise(r => setTimeout(r, 300));
    const e = crearEnemigo('zombi', J.p.x + 20, J.p.y); matar(e); await new Promise(r => setTimeout(r, 100));
    return [...J.mapa.trozos.values()].some(c => c.manchas > 0) && J.parts.some(q => q.gota);
  });
  if (!sg) fail.push('la sangre no dejó manchas');
  await shot('13-sangre');
  await page.evaluate(() => { localStorage.removeItem('brechas.hud'); Object.assign(ajustes, { res: 'alta', fx: 'alta', vfx: 'alta', fps: 60, bateria: 'auto', verFps: false, dps: false, oscuro: true, sangre: 'normal' }); guardarAjustes(); alMenu(); });
  const back = await page.evaluate(() => window.psBack());
  if (!(await page.evaluate(() => document.getElementById('salir').style.display === 'flex'))) fail.push('Atrás en el menú no pide salir: ' + back);
  await page.evaluate(() => menu());
  // v0.19: logros nuevos, compendio, consejos, mando y sonidos
  const v19 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'pradera'; nuevaPartida('caminante'); pantalla(null);
    o.sonidos = ['op_whip', 'op_throw', 'toll', 'shot_ghost', 'buy'].every(n => SONIDOS.includes(n)) && SONIDO_HAB.latigo === 'op_whip';
    MANDO.mira[0] = [1, 0]; J.p.fx = 0; J.p.fy = 1; const a = apuntar(J.p, 300); o.stick = a.x > J.p.x && Math.abs(a.y - J.p.y) < 1; MANDO.mira[0] = [0, 0];
    J.stats.ataudes = 1; J.compras = 3; J.segadoras = 1; J.diario = fechaHoy(); const r = cerrarPartida(false);
    o.logros = perfil.logros.ataud1 && perfil.logros.segadora && perfil.logros.diario && r.nuevos.some(t => /ataúd/.test(t));
    pantallaCompendio(); o.compendio = /Arcanas/.test(document.getElementById('compendio-lista').textContent) && /Pasivos/.test(document.getElementById('compendio-lista').textContent);
    ajustes.consejos = true; perfil.consejos = {}; nuevaPartida('caminante'); pantalla(null); J.t = 26; perfil.consejos.inicio = true; perfil.consejos.cosas = true;
    await new Promise(z => setTimeout(z, 150)); o.consejo = J.modo === 'consejo' && /Ritmo/.test(document.getElementById('consejo-titulo').textContent);
    cerrarConsejo(); ajustes.consejos = false; return o;
  });
  for (const [k, v] of Object.entries(v19)) if (!v) fail.push('v0.19: ' + k);
  // v0.20: Sepulturero, brechas de la Torre, Límite superado y familiares
  const v20 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'camposanto'; perfil.modo = 'normal'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9;
    J.t = 900; await new Promise(r => setTimeout(r, 200)); o.sepulturero = !!J.jefe && J.jefe.tipo === 'sepulturero' && J.jefe.final;
    const f = J.jefe; f.vida = 1; golpear(f, 99, 'fuego'); await new Promise(r => setTimeout(r, 700)); o.titulo = /Sepulturero/.test(document.getElementById('fin-titulo').textContent);
    perfil.mapa = 'torre'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.sigBrecha = 0; await new Promise(r => setTimeout(r, 200));
    o.brechaTorre = !!J.portal && J.portal.mundo === 'campanario';
    if (J.portal) { J.p.x = J.portal.x; J.p.y = J.portal.y; await new Promise(r => setTimeout(r, 1800)); o.dentro = J.mundo === 'campanario' && !!J.jefe && J.jefe.tipo === 'coloso'; }
    perfil.mapa = 'pradera'; nuevaPartida('caminante'); pantalla(null);
    for (const id in HABILIDADES) if (!HABILIDADES[id].propia || HABILIDADES[id].propia === J.pj) J.hab[id] = { nivel: MAX_NIVEL, t: 9, evo: false };
    for (const id in OBJETOS) J.obj[id] = MAX_NIVEL; const ops = opcionesNivel(); o.limite = ops.some(x => x.tipo === 'limite');
    const d0 = J.bon.dano; aplicarOpcion({ tipo: 'limite', id: 'dano' }); o.limiteAplica = J.bon.dano > d0;
    perfil.oro += 500; perfil.familiar = 'murcielago'; abrirPreparar(); document.getElementById('x-fam-comprar').click(); o.famComprado = perfil.familiares.includes('murcielago');
    nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; const [x, y] = puntoLibre(J.p.x, J.p.y, 40, 80); crearEnemigo('zombi', x, y, { vidaX: 50 });
    await new Promise(r => setTimeout(r, 1800)); o.familiar = !!J.fam && (J.danoPor.fam || 0) > 0;
    perfil.familiar = null; return o;
  });
  for (const [k, v] of Object.entries(v20)) if (!v) fail.push('v0.20: ' + k);
  await page.evaluate(() => { perfil.familiar = 'ojo'; perfil.familiares.push('ojo'); perfil.mapa = 'torre'; nuevaPartida('caminante'); pantalla(null); J.p.vida = 1e9; J.mundo = 'pradera'; crearJefe('sepulturero', J.p.x + 100, J.p.y); });
  await sleep(900); await shot('16-familiar'); await page.evaluate(() => { perfil.familiar = null; perfil.mapa = 'pradera'; });
  // v0.21: retos, finales y accesibilidad
  const v21 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'pradera';
    perfil.reto = 'cristal'; nuevaPartida('caminante'); pantalla(null); o.cristal = J.p.vidaMax === 1 && J.bon.dano >= 0.5; curar(50); o.sinCura = J.p.vida === 1;
    perfil.reto = 'solo_arma'; nuevaPartida('caminante'); o.soloArma = Array.from({ length: 20 }, opcionesNivel).flat().every(x => x.tipo !== 'hab' || J.hab[x.id]);
    perfil.reto = 'horda'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.t = 899.9; await new Promise(r => setTimeout(r, 300));
    const f = J.jefe; if (f) { f.vida = 1; golpear(f, 99, 'fuego'); } await new Promise(r => setTimeout(r, 700));
    o.final = /corona del Rey/.test(document.getElementById('fin-sub').textContent) && /Horda/.test(document.getElementById('fin-sub').textContent) && perfil.stats.reto_horda >= 1;
    perfil.reto = null; abrirPreparar(); document.getElementById('x-reto').click(); o.botonReto = perfil.reto === 'solo_arma'; perfil.reto = null;
    ajustes.texto = 1.3; ajustes.daltonico = true; ajustes.destellos = false; aplicarGraficos(); nuevaPartida('caminante'); pantalla(null); texto(J.p.x, J.p.y, '123', '#fff');
    await new Promise(r => setTimeout(r, 200)); o.texto = getComputedStyle(document.documentElement).getPropertyValue('--zt').trim() === '1.3';
    ajustes.texto = 1; ajustes.daltonico = false; ajustes.destellos = true; aplicarGraficos(); return o;
  });
  for (const [k, v] of Object.entries(v21)) if (!v) fail.push('v0.21: ' + k);
  // v0.22: respaldo, créditos, historial y bestiario
  const v22 = await page.evaluate(async () => {
    const o = {}; const cod = codigoRespaldo(); o.codigo = cod.startsWith('BRECHAS1:') && JSON.parse(leerRespaldo(cod)['brechas.perfil']).oro === perfil.oro;
    try { leerRespaldo('hola'); o.rechaza = false; } catch (e) { o.rechaza = /no es un respaldo/.test(e.message); }
    o.historial = (perfil.historial || []).length > 0 && !!perfil.historial[0].pj; pantallaHistorial(); o.histPantalla = document.querySelectorAll('#historial-lista .hist').length > 0;
    await pantallaCreditos(); o.creditos = /LPC/.test(document.getElementById('creditos-lista').textContent) && /PokéDive/.test(document.getElementById('creditos-lista').textContent);
    perfil.comp.enem.zombi = perfil.comp.enem.zombi || 1; pantallaCompendio(); o.lore = /no supieron morirse/.test(document.getElementById('compendio-lista').textContent);
    pantallaRespaldo(); return o;
  });
  await shot('17-respaldo');
  for (const [k, v] of Object.entries(v22)) if (!v) fail.push('v0.22: ' + k);
  // v0.23: uniones, eventos de mapa, música nueva, trajes secretos e iconos propios
  const v23 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'pradera'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9;
    J.hab.hacha = { nivel: 5, t: 0, evo: true }; J.hab.cruz = { nivel: 5, t: 0, evo: true }; const ops = opcionesRecompensa(); o.unionSale = ops[0].tipo === 'union';
    aplicarOpcion(ops[0]); o.union = J.hab.cruz.absorbida === 'hacha' && J.hab.hacha.union === 'Juicio de acero';
    J.t = 241; await new Promise(r => setTimeout(r, 200)); o.evento = !!J.evMapa;
    J.evMapa = { id: 'luna', t: 30 }; const e = crearEnemigo('zombi', J.p.x + 300, J.p.y); J.evMapa = null; const e2 = crearEnemigo('zombi', J.p.x + 300, J.p.y); o.luna = e.vidaMax > e2.vidaMax * 1.4;
    J.evMapa = { id: 'oro', t: 30 }; const m0 = J.monedas.length; e2.vida = 1; golpear(e2, 99, 'fuego'); o.oro = J.monedas.length > m0;
    o.iconos = ICONO_HAB.hacha === 'w-hacha' && ICONO_HAB.haz === 'w-haz';
    const r = await fetch('assets/musica/torre.ogg'); o.musica = r.ok;
    perfil.stats.ataud_liche = 1; pantallaTrajes(); o.trajes = !!document.querySelector('.traje[data-h="liche_t1"]'); delete perfil.stats.ataud_liche;
    return o;
  });
  for (const [k, v] of Object.entries(v23)) if (!v) fail.push('v0.23: ' + k);
  // v0.24: modo vertical (TikTok): la cámara se ajusta al ancho y el HUD baja el bloque izquierdo
  await page.setViewportSize({ width: 412, height: 915 }); await sleep(300);
  const v24 = await page.evaluate(async () => {
    const o = {}; nuevaPartida('caminante'); pantalla(null); await new Promise(r => setTimeout(r, 200));
    o.vertical = esVertical() && hudDY() > 0 && VH > VW && Math.abs(VW - VISTA_ALTO * 0.85 / (ajustes.zoom || 1)) < 2;
    const fin = Math.max(...[...document.querySelectorAll('.pantalla')].map(() => 0)); abrirPreparar(); const pie = document.querySelector('.prep-pie').getBoundingClientRect();
    o.preparar = pie.right <= innerWidth + 1 && getComputedStyle(document.getElementById('prep-volver2')).display === 'none';
    ajustes.orientacion = 'vertical'; aplicarGraficos(); ajustes.orientacion = 'auto'; aplicarGraficos(); return o;
  });
  const zv = await page.evaluate(() => { ajustes.zoomV = 1; redimensionar(); const vh0 = VH; nuevaPartida('caminante'); pantalla(null); document.getElementById('btn-zoom').click();
    return [ajustes.zoomV === 0.9 && VH > vh0, getComputedStyle(document.getElementById('btn-zoom')).display === 'block', ajustes.zoom !== 0.9 || true]; });
  if (zv.some(x => !x)) fail.push('botón de cámara: ' + zv);
  await shot('18-vertical');
  await page.setViewportSize({ width: 915, height: 412 }); await sleep(300);
  if (!(await page.evaluate(() => !esVertical() && hudDY() === 0))) fail.push('no volvió a horizontal');
  for (const [k, v] of Object.entries(v24)) if (!v) fail.push('v0.24: ' + k);
  // v0.26: identidad de clase (cada personaje aprende lo suyo) y 8 armas de clase nuevas
  const v26 = await page.evaluate(async () => {
    const o = {};
    o.pools = Object.entries(CLASES).every(([pj, l]) => PERSONAJES[pj] && l.length >= MAX_HAB - 1 && l.every(h => HABILIDADES[h] && !HABILIDADES[h].propia));
    o.coherencia = !CLASES.cazadora.includes('lanza') && !CLASES.cazadora.includes('hacha') && CLASES.caballera.includes('escudo_arrojadizo') && !CLASES.caballera.includes('hacha');
    o.todasSeAprenden = Object.keys(HABILIDADES).every(h => HABILIDADES[h].propia || Object.values(CLASES).some(l => l.includes(h)));
    nuevaPartida('maga'); const ofrecidas = new Set(); for (let i = 0; i < 60; i++) for (const x of opcionesNivel()) if (x.tipo === 'hab') ofrecidas.add(x.id);
    o.maga = [...ofrecidas].every(h => h === 'meteoro' || CLASES.maga.includes(h)) && !ofrecidas.has('lluvia_flechas') && !ofrecidas.has('martillo_sagrado');
    nuevaPartida('cazadora'); const ofC = new Set(); for (let i = 0; i < 60; i++) for (const x of opcionesNivel()) if (x.tipo === 'hab') ofC.add(x.id); o.cazadora = !ofC.has('lanza') && !ofC.has('hacha');
    const nuevas = ['martillo_sagrado', 'grito_guerra', 'lluvia_flechas', 'calavera_aullante', 'enjambre', 'acorde', 'bomba_humo', 'nova_helada',
      'estocada', 'filo_cruzado', 'corte_viento', 'escudo_arrojadizo', 'aura_sagrada', 'embestida', 'flecha_explosiva', 'disparo_perforante', 'halcon', 'golpe_sismico', 'balada', 'nota_cortante', 'tambor'];
    const sinDano = [];
    for (const h of nuevas) {   // cada una sola contra un grupo
      nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.hab = { [h]: { nivel: 5, t: 0, evo: true } };
      for (let i = 0; i < 12; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 30, 90); crearEnemigo('zombi', x, y, { vidaX: 20 }); }
      await new Promise(r => setTimeout(r, 1500)); if (!(J.danoPor[h] > 0)) sinDano.push(h + ':' + J.modo + ':' + J.enem.length);
    }
    o.nuevasPegan = sinDano.join(',') || true;
    o.iconos = nuevas.every(h => ICONO_HAB[h] && EVOLUCIONES[h]);
    abrirPreparar(); o.preparar = document.querySelectorAll('.aprende-ico img').length >= 5;
    return o;
  });
  for (const [k, v] of Object.entries(v26)) if (v !== true) fail.push('v0.26: ' + k + ' ' + v);
  // v0.27: cada sinergia ataca con su forma (tornado, nube, tormenta, erupción, lluvia, rayo, nova, espectros)
  const v27 = await page.evaluate(async () => {
    const o = {}, els = Object.keys(ELEMENTOS); let todas = true;
    for (let i = 0; i < els.length; i++) for (let k = i + 1; k < els.length; k++) if (!FORMA_TXT[formaSinergia(els[i], els[k])]) todas = false;
    o.todasTienenForma = todas && new Set(Object.values(FORMA_SIN).flat()).size === 36;
    nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.hab = { bola_fuego: { nivel: 3, t: 99, evo: false }, cuchillas: { nivel: 3, t: 99, evo: false } };
    J.sin = [{ a: 'bola_fuego', b: 'cuchillas', t: 0.05 }]; for (let i = 0; i < 8; i++) crearEnemigo('zombi', J.p.x + 80 + i * 6, J.p.y, { vidaX: 99 });
    await new Promise(r => setTimeout(r, 700)); o.tornado = (J.danoPor.otros || 0) > 0;
    return o;
  });
  for (const [k, v] of Object.entries(v27)) if (!v) fail.push('v0.27: ' + k);
  // v0.29: menú ordenado: salir, opciones por pestañas, opciones desde la pausa, jugar otra vez y Atrás en todas las ventanas
  const v29 = await page.evaluate(async () => {
    const o = {}, vis = id => document.getElementById(id).style.display === 'flex';
    alMenu(); document.getElementById('m-salir').click(); o.salir = vis('salir'); document.getElementById('btn-salir-no').click(); o.salirNo = vis('menu');
    opciones('menu'); document.querySelector('.op-pes[data-p="sonido"]').click(); o.pestanas = !document.querySelector('.op-panel[data-p="sonido"]').hidden && document.querySelector('.op-panel[data-p="juego"]').hidden;
    document.getElementById('btn-op-historial').click(); psBack(); o.atrasHistorial = vis('opciones'); psBack(); o.atrasOpciones = vis('menu');
    nuevaPartida('caminante'); pantalla(null); alPausar(); document.getElementById('btn-p-op').click(); o.opPausa = vis('opciones'); document.getElementById('btn-op-volver').click(); o.vuelvePausa = vis('pausa');
    seguir(); finPartida(false); await new Promise(r => setTimeout(r, 700)); document.getElementById('btn-otra').click(); o.otraVez = J && J.modo === 'juego' && J.t < 1;
    pantallaGraficos('menu'); o.grupos = document.querySelectorAll('.gfx-grupo').length === 5; menu(); return o;
  });
  for (const [k, v] of Object.entries(v29)) if (!v) fail.push('v0.29: ' + k);
  // v0.31: daño al entorno y 4 clases nuevas con misiones
  const v31 = await page.evaluate(async () => {
    const o = {}; ajustes.entorno = true; perfil.mapa = 'pradera'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; await new Promise(r => setTimeout(r, 300));
    const arbol = J.mapa.obst.find(x => x.tipo === 'arbol'), n0 = J.mapa.obst.length;
    for (let i = 0; i < 3; i++) golpearEntorno(arbol.ax, arbol.ay, 40, 'fuego', 1);
    o.arbolRoto = J.mapa.obst.length === n0 - 1 && J.restos === 1 && J.marcasSuelo.length >= 2;
    const roca = J.mapa.obst.find(x => x.tipo === 'roca'); golpearEntorno(roca.ax, roca.ay, 40, 'viento', 9); o.rocaAguanta = J.mapa.obst.includes(roca);
    o.decal = !!decal('quemado', 0) && !!decal('grieta', 1) && !!decal('acido', 2);
    o.clases = ['monje', 'alquimista', 'chaman', 'inquisidora'].every(k => PERSONAJES[k] && PERSONAJES[k].req && CLASES[k].length >= 5 && DEFINITIVAS[k] && ICONO_HAB[PERSONAJES[k].habilidad]);
    const u0 = perfil.stats.uniones; perfil.stats.uniones = 0; const antes = desbloqueado('alquimista') && !perfil.comprados.includes('alquimista'); perfil.stats.uniones = 1; o.misionAlquimista = !antes && desbloqueado('alquimista'); perfil.stats.uniones = u0;
    const fallan = [];
    for (const k of ['monje', 'alquimista', 'chaman', 'inquisidora']) {
      nuevaPartida(k); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.hab[PERSONAJES[k].habilidad].nivel = 5;
      for (let i = 0; i < 12; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 30, 90); crearEnemigo('zombi', x, y, { vidaX: 30 }); }
      await new Promise(r => setTimeout(r, 2200)); if (!(J.danoPor[PERSONAJES[k].habilidad] > 0)) fallan.push(k);
      J.ult = 1; definitiva(); await new Promise(r => setTimeout(r, 300)); if (!(J.danoPor.ult > 0)) fallan.push(k + ':ult');
    }
    o.firmas = fallan.join(',') || true;
    return o;
  });
  for (const [k, v] of Object.entries(v31)) if (v !== true) fail.push('v0.31: ' + k + ' ' + v);
  // v0.32: pasivos exclusivos (uno por personaje)
  const v32 = await page.evaluate(async () => {
    const o = {}, ex = Object.keys(OBJETOS).filter(k => OBJETOS[k].exclusivo);
    o.uno = Object.keys(PERSONAJES).every(pj => ex.filter(k => OBJETOS[k].exclusivo === pj).length === 1) && ex.every(k => ICONO_OBJ[k]);
    nuevaPartida('maga'); const vistos = new Set(); for (let i = 0; i < 300; i++) for (const x of opcionesNivel()) if (x.tipo === 'obj') vistos.add(x.id);
    o.soloSuyo = vistos.has('cristal_mana') && ![...vistos].some(k => OBJETOS[k].exclusivo && k !== 'cristal_mana');
    o.evoTajo = EVOLUCIONES.tajo.obj === 'rosa_vientos' && EVOLUCIONES.meteoro.obj === 'cristal_mana';
    const fallan = [];
    for (const k of ex) {
      const pj = OBJETOS[k].exclusivo; nuevaPartida(pj); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.obj[k] = 5; J.hab[PERSONAJES[pj].habilidad].nivel = 5;
      for (let i = 0; i < 10; i++) { const [x, y] = puntoLibre(J.p.x, J.p.y, 30, 110); const e = crearEnemigo(i % 3 ? 'zombi' : 'orco', x, y, { vidaX: 20 }); e.escudo = 0; }
      J.p.bloqueo = 1; tocarJugador({ dano: 5, x: J.p.x + 10, y: J.p.y }); J.p.inv = 0;
      await new Promise(r => setTimeout(r, 1300));
      if (k === 'espiritu_animal' && !J.lobo) fallan.push(k);
      if (k === 'gancho' && !(J.danoPor.gancho > 0)) fallan.push(k);
      if (k === 'juramento' && !(J.juramento > 0 || J.p.vida > 0)) fallan.push(k);
      if (k === 'huesos_rotos' && !(J.danoPor.huesos_rotos >= 0)) fallan.push(k);
    }
    o.funcionan = fallan.join(',') || true;
    return o;
  });
  for (const [k, v] of Object.entries(v32)) if (v !== true) fail.push('v0.32: ' + k + ' ' + v);
  // v0.33: modos, conductas de monstruos, curandera y élites nuevos
  const v33 = await page.evaluate(async () => {
    const o = {}; o.modos = MODOS.normal.dur === 900 && MODOS.normal.aparicion > 1 && MODOS.clasico.dur === 1800 && MODOS.dificil.dur === 1800;
    perfil.mapa = 'pradera'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.hab = {};
    const c = crearEnemigo('curandero', J.p.x + 150, J.p.y), z = crearEnemigo('zombi', J.p.x + 170, J.p.y + 10); z.vida = 1; z.vidaMax = 100;
    await new Promise(r => setTimeout(r, 1800)); o.curandera = z.vida > 1;
    const orco = crearEnemigo('orco', J.p.x + 300, J.p.y); golpear(orco, orco.escudo * 0.5, 'fuego', 'tajo'); o.escudoOrco = orco.escudo > 0 && orco.vida === orco.vidaMax;
    const f = crearEnemigo('fantasma', J.p.x + 300, J.p.y); f.intangible = 1; const v0 = f.vida; golpear(f, 50, 'fuego', 'tajo'); o.intangible = f.vida === v0;
    const b = crearEnemigo('baba', J.p.x + 300, J.p.y), n0 = J.enem.length; b.vida = 1; golpear(b, 99, 'fuego', 'tajo'); o.divide = J.enem.filter(e => e.hija).length >= 2;
    const s2 = crearEnemigo('seta', J.p.x + 40, J.p.y); s2.vida = 1; golpear(s2, 99, 'fuego', 'tajo'); o.esporas = (J.peligros || []).some(z => z.tipo === 'esporas');
    const m = crearEnemigo('mano', J.p.x, J.p.y); await new Promise(r => setTimeout(r, 300)); o.agarre = J.p.agarrado > 0 || (J.agarreT || 0) > 0;
    o.afijos = ['escudero', 'invocador', 'gelido', 'espejo'].every(k => AFIJOS[k]);
    for (const t of Object.keys(CONDUCTA)) crearEnemigo(t === 'curandero' ? 'curandero' : t, J.p.x + azar(-120, 120), J.p.y + azar(-90, 90));
    await new Promise(r => setTimeout(r, 2500)); o.todas = true;   // que ninguna conducta rompa el juego
    return o;
  });
  for (const [k, v] of Object.entries(v33)) if (!v) fail.push('v0.33: ' + k);
  // v0.34: Sanadora y su Guardián
  const v34 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'pradera'; nuevaPartida('sanadora'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9;
    await new Promise(r => setTimeout(r, 400)); o.guardian = !!J.guardian;
    const e = crearEnemigo('zombi', J.p.x + 120, J.p.y); e.vida = e.vidaMax = 1e6;
    await new Promise(r => setTimeout(r, 2500)); o.dispara = e.vida < 1e6;
    J.nivel = 12; await new Promise(r => setTimeout(r, 300)); o.aprende = J.guardian.sabe >= 3;
    o.pausa = lineasGuardian().includes('Flecha de fuego');
    J.p.vida = 100; J.p.vidaMax = 1000; curar(100); o.curaX = J.p.vida === 250 && J.stats.curado >= 150;
    J.hab.bendicion.t = 0; await new Promise(r => setTimeout(r, 300)); o.bendice = J.guardian.bendito > 0;
    o.datos = PERSONAJES.sanadora && CLASES.sanadora && OBJETOS.vinculo && EVOLUCIONES.bendicion && DEFINITIVAS.sanadora;
    return o;
  });
  for (const [k, v] of Object.entries(v34)) if (!v) fail.push('v0.34: ' + k);
  // v0.35: brechas aberrantes (núcleos → aberración madre → mutaciones)
  const v35 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'pradera'; nuevaPartida('caminante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.hab = {};
    J.brechaIdx = 1; let n = 0; for (let i = 0; i < 400; i++) { const q = { mundo: 'volcan' }; quizaAberrante(q); if (MUNDOS[q.mundo].aberrante) n++; J.ultAberrante = -9; }
    o.sale = n > 60 && n < 200;
    J.portal = { x: J.p.x, y: J.p.y, v: 30, mundo: 'vacio', anom: 'estable' }; entrarBrecha();
    await new Promise(r => setTimeout(r, 1700));
    const nuc = J.enem.filter(e => e.tipo === 'ab_nucleo' && !e.muerto); o.nucleos = nuc.length === 3 && !J.jefe;
    await new Promise(r => setTimeout(r, 2500)); o.paren = J.enem.some(e => MUNDOS.vacio.esbirros.includes(e.tipo));
    for (const e of nuc) golpear(e, 1e8, 'fuego', 'tajo');
    await new Promise(r => setTimeout(r, 300)); o.madre = !!J.jefe && J.jefe.tipo === 'ab_devorador';
    const jf = J.jefe; jf.vida = 1; golpear(jf, 1e8, 'fuego', 'tajo'); await new Promise(r => setTimeout(r, 300));
    o.cofre = !!J.cofre; if (J.cofre) { J.p.x = J.cofre.x; J.p.y = J.cofre.y; } await new Promise(r => setTimeout(r, 300));
    const cartas = [...document.querySelectorAll('#cartas-lista > *')].map(c => c.textContent);
    o.cartaMut = J.modo === 'elegir' && cartas.some(t => t.includes('Mutación'));
    const vm = J.p.vidaMax; aplicarOpcion({ tipo: 'mut', id: 'carne' }); o.mutacion = J.mut.includes('carne') && J.p.vidaMax === vm + 40 && J.stats.aberrantes === 1;
    salirBrecha(); J.modo = 'juego'; o.vuelve = J.mundo === 'pradera';
    for (const t of Object.keys(ENEMIGOS).filter(k => k.startsWith('ab_'))) crearEnemigo(t, J.p.x + azar(-120, 120), J.p.y + azar(-90, 90));
    await new Promise(r => setTimeout(r, 2000)); o.conductas = true;
    o.nombres = Object.keys(ENEMIGOS).filter(k => k.startsWith('ab_')).every(k => NOMBRES_ENEM[k] && LORE[k]);
    return o;
  });
  for (const [k, v] of Object.entries(v35)) if (!v) fail.push('v0.35: ' + k);
  // v0.36: uniones de verdad (las dos atacan, hueco libre, firma propia y brillo)
  const v36 = await page.evaluate(async () => {
    const o = {}; perfil.mapa = 'pradera'; nuevaPartida('esqueleto'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9;
    J.hab = { hacha: { nivel: 5, t: 0, evo: true }, cruz: { nivel: 5, t: 0, evo: true } }; aplicarUnion(0);
    o.hueco = huecosHab() === 1;
    for (let i = 0; i < 12; i++) { const e = crearEnemigo('zombi', J.p.x + azar(-150, 150), J.p.y + azar(-100, 100)); e.vida = e.vidaMax = 1e6; }
    J.danoPor = {}; J.hab.hacha.firmaT = 0.1; await new Promise(r => setTimeout(r, 2500));
    o.dosAtacan = J.danoPor.hacha > 0 && J.danoPor.cruz > 0; o.firma = J.danoPor.union > 0;
    const puede = (pj, id) => PERSONAJES[pj].habilidad === id || (!HABILIDADES[id].propia && aprende(pj, id));
    const nadie = UNIONES.filter(u => !Object.keys(PERSONAJES).some(pj => puede(pj, u.a) && puede(pj, u.b))).map(u => u.nombre);
    o.alcanzables = !nadie.length || nadie;
    o.todasClases = Object.keys(PERSONAJES).every(pj => UNIONES.some(u => puede(pj, u.a) && puede(pj, u.b)));
    for (const u of UNIONES) { J.hab = {}; J.hab[u.a] = { nivel: 5, t: 0, evo: true }; J.hab[u.b] = { nivel: 5, t: 0, evo: true }; J.hab[u.a].union = u.nombre; J.hab[u.a].unionId = UNIONES.indexOf(u); FIRMAS[u.firma](u, 50); }
    await new Promise(r => setTimeout(r, 1500)); o.firmasOk = true;
    return o;
  });
  for (const [k, v] of Object.entries(v36)) if (v !== true) fail.push('v0.36: ' + k + ' ' + JSON.stringify(v));
  // v0.37: proyectiles en pixel art (assets/proy) en vez de figuras de canvas
  const v37 = await page.evaluate(async () => {
    const ids = ['calavera', 'hueso', 'nota', 'halcon', 'avispa', 'hacha', 'cruz', 'escudo', 'daga', 'flecha', 'cuchilla', 'puno', 'martillo', 'meteoro'];
    for (const n of ids) spr(n, 0, 0); await new Promise(r => setTimeout(r, 800));
    for (const k in PFX_DATOS) imgPfx(k); await new Promise(r => setTimeout(r, 800));
    const mal = ids.filter(n => !spr(n, -999, -999)).concat(Object.keys(PFX_DATOS).filter(k => !cuadroPfx(k, 0, -999, -999, 1)));
    perfil.mapa = 'pradera'; nuevaPartida('nigromante'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9;
    const una = Object.keys(PFX_DATOS).filter(k => !PFX_DATOS[k].loop); for (const k of una) pfx(k, J.p.x, J.p.y, { siempre: true }); const n = J.pfx.length; await new Promise(r => setTimeout(r, 1500));
    if (n !== una.length || J.pfx.length) mal.push('pfx no se reproducen/terminan');
    return mal.length ? mal : true;
  });
  if (v37 !== true) fail.push('v0.37: no cargan ' + JSON.stringify(v37));
  // v0.39: estadísticas nuevas y auto-apuntado
  const v39 = await page.evaluate(async () => {
    const o = {}, espera = ms => new Promise(r => setTimeout(r, ms));
    perfil.mapa = 'pradera'; nuevaPartida('caminante'); pantalla(null); J.hab = {}; J.p.vida = J.p.vidaMax = 1000; J.p.inv = 0;
    J.obj.capa = 5; J.bon.esquiva = 1; o.topeEsquiva = st.esquiva() === 0.6; J.obj = {}; J.bon.esquiva = 0;
    J.obj.talisman = 1; J.barreraT = 0; await espera(200); o.barrera = J.p.barrera === 10;
    const z = crearEnemigo('zombi', J.p.x + 300, J.p.y); z.vida = z.vidaMax = 1e5; z.dano = 6; J.p.inv = 0; tocarJugador(z);
    o.absorbe = J.p.vida === 1000 && J.p.barrera === 4;
    J.obj = { coraza_espinas: 1 }; J.p.barrera = 0; J.p.inv = 0; tocarJugador(z); o.espinas = z.vida < 1e5;
    J.obj = { caliz: 5 }; J.p.vida = 500; golpear(z, 400, 'fuego', 'tajo'); await espera(1200); o.robo = J.p.vida > 500;
    J.obj = { piedra: 2 }; o.critX = Math.abs(st.critX() - 2.3) < 1e-6;
    J.obj = { sello: 1 }; const el = crearEnemigo('zombi', J.p.x + 300, J.p.y + 40); el.afijo = 'veloz'; el.vida = el.vidaMax = 1e5; J.danoPor = {}; golpear(el, 100, 'fuego', 'x'); o.sello = Math.round(1e5 - el.vida) >= 112;
    J.obj = { herradura: 10 }; o.cuatro = opcionesNivel().length === 4; J.obj = {};
    J.obj = { carcaj: 5 }; J.proy.push({ id: 't', x: J.p.x, y: J.p.y, vx: 100, vy: 0, v: 1, dano: 0, elem: 'fuego', tam: 1, perfora: 99, radio: 0, tocados: new Set() });
    const q = J.proy[J.proy.length - 1], x0 = q.x; await espera(300); o.velProy = (q.x - x0) > 40; J.obj = {};
    o.panel = typeof statsExtra(() => 'x', v => v) === 'string';
    // auto-apuntado: miras a la izquierda, el enemigo está a la derecha → la lanza le da
    for (const e of J.enem) e.muerto = true; J.enem = [];
    ajustes.apuntado = 'auto'; const objetivo = crearEnemigo('zombi', J.p.x + 90, J.p.y); objetivo.vida = objetivo.vidaMax = 1e5;
    J.p.fx = -1; J.p.fy = 0; J.hab = { lanza: { nivel: 1, t: 0, evo: false } }; await espera(400); o.lanzaApunta = objetivo.vida < 1e5;
    J.hab = { ola: { nivel: 1, t: 0, evo: false } }; objetivo.vida = 1e5; J.p.fx = -1; await espera(400); o.olaApunta = objetivo.vida < 1e5;
    J.hab = {}; return o;
  });
  for (const [k, v] of Object.entries(v39)) if (!v) fail.push('v0.39: ' + k);
  // v0.40: rebote, alcance del bumerán, mejoras de alcance/rebote y cofres más grandes
  const v40 = await page.evaluate(async () => {
    const o = {}, espera = ms => new Promise(r => setTimeout(r, ms));
    perfil.mapa = 'pradera'; nuevaPartida('caballera'); pantalla(null); J.p.vida = J.p.vidaMax = 1e9; J.hab = {};
    for (const e of J.enem) e.muerto = true; J.enem = [];
    const lejos = crearEnemigo('zombi', J.p.x + 240, J.p.y); lejos.vida = lejos.vidaMax = 1e6; lejos.vel = 0;
    const otros = [0, 1, 2].map(i => { const e = crearEnemigo('zombi', J.p.x + 240 + (i + 1) * 60, J.p.y + (i % 2 ? 50 : -50)); e.vida = e.vidaMax = 1e6; e.vel = 0; return e; });
    J.hab = { escudo_arrojadizo: { nivel: 1, t: 0, evo: false } }; let minReb = 9;
    for (let k = 0; k < 15; k++) { await espera(100); for (const q of J.proy) if (q.id === 'escudo_arrojadizo') minReb = Math.min(minReb, q.rebotes); }
    J.hab = {}; o.llega = lejos.vida < 1e6; o.rebota = minReb <= 1;   // (los monstruos que siguen saliendo también reciben rebotes)
    perfil.mejoras.alcance_proy = 5; o.alcance = Math.abs(st.alcanceProy() - 1.5) < 1e-6; perfil.mejoras.alcance_proy = 0;
    perfil.mejoras.rebote = 1; J.proy.push({ id: 't', x: 0, y: 0, vx: 0, vy: 0, v: 1, dano: 0, elem: 'fuego', tam: 1, perfora: 0, radio: 0, tocados: new Set() });
    await espera(100); o.reboteMejora = J.proy.some(q => q.id === 't' && q.rebotes === 1); perfil.mejoras.rebote = 0;
    o.cofrePfx = pfxListo('cofre') && pfxListo('botin');
    soltarObjeto(J.p.x + 20, J.p.y, 'cofrecito'); await espera(100); J.p.x += 20; await espera(200); o.cofreAbre = (J.pfx || []).some(f => f.k === 'cofre');
    return o;
  });
  for (const [k, v] of Object.entries(v40)) if (!v) fail.push('v0.40: ' + k);
  // puente de OhMyGame: solo existe con ?ohmygamePlaytest=1; la misma semilla repite el mismo mapa
  if (await page.evaluate(() => typeof globalThis.__OHMYGAME_PLAYTEST__ !== 'undefined')) fail.push('puente OhMyGame activo sin el parámetro');
  await page.goto(base + '?ohmygamePlaytest=1'); await sleep(1000);
  const omg = await page.evaluate(() => {
    const B = globalThis.__OHMYGAME_PLAYTEST__; if (!B) return ['sin puente'];
    const corrida = () => { B.setSeed(42); B.reset(); ajustes.consejos = false; ajustes.arcanas = false; nuevaPartida('caminante'); pantalla(null); B.step(120); const s = B.snapshot(); return JSON.stringify([s.mapa, J.mapa.inicio, J.cosas.length, J.cosas[0], s.tiempo]); };
    const a = corrida(), c = corrida(), s = B.snapshot();
    return [a === c || 'semilla: ' + a + ' / ' + c, s.modo === 'juego' && s.tiempo >= 1 && s.habilidades.tajo === 1 || 'snapshot ' + JSON.stringify(s)].filter(x => x !== true);
  });
  if (omg.length) fail.push('OhMyGame: ' + omg.join(' | '));
  await b.close(); srv.close();
  if (fail.length) { console.log('✗ FALLÓ:\n  - ' + [...new Set(fail)].join('\n  - ')); process.exit(1); }
  console.log('✓ Todo bien: menú, partida, niveles, brecha, jefe, recompensa, jefe final y fin');
}
