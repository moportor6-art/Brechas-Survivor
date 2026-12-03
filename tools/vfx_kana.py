#!/usr/bin/env python3
"""Pasa efectos de KanaWorks SAKUGA VFX (github.com/kanaworksai-hue/kanaworks-sakuga-vfx) a hojas para el juego:
uno de cada dos cuadros (15 fps) y celda reducida (96 px los chicos, 128 los grandes), sin perder el estilo HD.
Uso: python3 tools/vfx_kana.py <repo kanaworks> <carpeta de salida> <archivo .js de índice>
VFX: KanaWorks_AI (@KanaWorks_AI), usados con permiso del autor."""
import json, glob, os, sys
from PIL import Image

E9 = ['fire', 'water', 'thunder', 'wind', 'poison', 'dark', 'ice', 'light', 'rock']
CHICOS = [e + '_impact_01' for e in E9] + ['fire_projectile_01', 'ice_projectile_01', 'dark_projectile_01', 'poison_projectile_01',
          'wind_slash_01', 'water_slash_01', 'light_slash_01']
GRANDES = ['fire_impact_03', 'dark_impact_03', 'light_impact_03', 'thunder_impact_03', 'rock_column_01', 'light_column_01', 'water_column_01',
           'thunder_strike_01', 'thunder_strike_02', 'poison_aura_01', 'light_aura_01', 'rock_charge_01', 'poison_charge_01', 'dark_charge_01',
           'wind_vortex_01', 'light_shield_01', 'rock_slash_01', 'rock_impact_03', 'wind_impact_03', 'ice_impact_03', 'ice_aura_01', 'dark_aura_01',
           'thunder_aura_01', 'water_impact_03']
COLS = 8


def convertir(src, out_dir):
    idx = {}
    for i in CHICOS + GRANDES:
        jf = glob.glob(os.path.join(src, 'assets', '*', i, i + '.flipbook.json'))[0]
        m = json.load(open(jf))
        hoja = Image.open(os.path.join(os.path.dirname(jf), m['source'])).convert('RGBA')
        gc, (cw, ch) = m['grid'][0], m['cell']
        esc = (96 if i in CHICOS else 128) / max(cw, ch)
        w, h = round(cw * esc), round(ch * esc)
        cuadros = list(range(0, m['frames'], 2))
        out = Image.new('RGBA', (COLS * w, -(-len(cuadros) // COLS) * h))
        for k, f in enumerate(cuadros):
            cel = hoja.crop(((f % gc) * cw, (f // gc) * ch, (f % gc + 1) * cw, (f // gc + 1) * ch))
            out.paste(cel.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'), ((k % COLS) * w, (k // COLS) * h))
        out.save(os.path.join(out_dir, i + '.png'), optimize=True)
        idx[i] = {'w': w, 'h': h, 'n': len(cuadros), 'fps': m['fps'] / 2, 'px': m['pivot'][0], 'py': m['pivot'][1], 'loop': bool(m['loop'])}
    return idx


if __name__ == '__main__':
    src, out_dir, js = sys.argv[1:4]
    os.makedirs(out_dir, exist_ok=True)
    idx = convertir(src, out_dir)
    assert all(os.path.getsize(os.path.join(out_dir, k + '.png')) > 0 for k in idx)   # autocomprobación
    with open(js, 'w') as f:
        f.write('// Generado por tools/vfx_kana.py. VFX: KanaWorks_AI (@KanaWorks_AI), con permiso del autor.\n')
        f.write('window.VFX_IDX = ' + json.dumps(idx, separators=(',', ':')) + ';\n')
    print(len(idx), 'efectos,', sum(os.path.getsize(os.path.join(out_dir, k + '.png')) for k in idx) // 1024, 'KB')
