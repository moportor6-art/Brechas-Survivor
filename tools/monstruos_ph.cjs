// Pasa cada cuadro de tools/monstruos.py por PixelHand: paleta con rampas, mapa con nombres, revisión y PNG indexado.
'use strict';
const path = require('path'), fs = require('fs');
const [ph, trabajo] = process.argv.slice(2);
const { createEngine } = require(path.join(ph, 'src/index.js'));
fs.rmSync(path.join(trabajo, 'proyecto'), { recursive: true, force: true });   // cada vez desde cero: lo que manda es tools/monstruos.py
const engine = createEngine(path.join(trabajo, 'proyecto'));
const call = (n, a) => { const r = engine.call(n, a); if (!r.ok) throw new Error(n + ': ' + JSON.stringify(r.violations || r).slice(0, 600)); return r; };
const pedido = JSON.parse(fs.readFileSync(path.join(trabajo, 'pedido.json'), 'utf8'));
const style = { id: 'brechas', projection: 'side', art_scale: 32, palette_size: 16, temperature: 'warm-cool-hue-shift', edge_policy: 'full-1px',
  shading: 'ramp-lit', detail: 'moderate', motion: '4-frame', mood: 'menacing', light_vector: [-0.7, -0.75] };
call('project_init', { game: 'brechas-monstruos', style, canvas: { w: 32, h: 32 }, directions: ['right'] });
const out = {};
for (const m of pedido) {
  const ramps = {}; for (const [k, cs] of Object.entries(m.ramps)) ramps[k] = { role: k === 'luz' ? 'light' : 'material', colors: cs };
  const single = {}; for (const [k, c] of Object.entries(m.single)) single[k] = { rgb: c.slice(0, 7), role: k === 'tinta' ? 'outline' : k === 'suelo' ? 'shadow' : 'accent' };
  try { call('palette_set', { id: m.id, spec: { ramps, single } }); } catch (e) { throw new Error(m.id + ' → ' + e.message); }
  const n = m.n || 32;
  call('sprite_create', { id: m.id, w: n, h: n, palette: m.id, style: 'brechas', tier: 'support' });
  const cels = m.cuadros.map((_, i) => `${m.id}.f${i}`);
  call('asset_begin', { asset: m.id, brief: 'Monstruo de Brechas: ' + m.id, cels });
  out[m.id] = [];
  m.cuadros.forEach((mapa, i) => {
    call('cel_new', { cel: cels[i], w: n, h: n, palette: m.id });
    call('draw_named_map', { cel: cels[i], legend: m.leyenda, map: mapa });
    call('save_cel', { cel: cels[i], sprite: m.id, cel_key: 'f' + i });
    const png = call('export_indexed_png', { cel: cels[i], name: `${m.id}_f${i}` });
    out[m.id].push(png.file);
  });
}
process.stdout.write(JSON.stringify(out));
