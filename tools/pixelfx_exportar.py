#!/usr/bin/env python3
"""Efectos de pixelfx (github.com/patch-gg/pixelfx, MIT, Patch y Hugo Duprez) para Brechas.
Renderiza cada efecto con su propio tools/render.mjs (--sheet), recorta todos los cuadros al mismo rectángulo, se queda
con uno de cada `paso` cuadros y guarda una rejilla compacta en assets/pfx/<clave>.png. Los datos van a js/pfx-datos.js.
Uso: python3 tools/pixelfx_exportar.py <carpeta de pixelfx> <carpeta www>"""
import json, math, os, subprocess, sys, tempfile
from PIL import Image

LUNA = ['#0a1020', '#1a2a50', '#3a5a9a', '#7a9ad8', '#b8d0ff', '#e0ecff', '#ffffff']
ORO = ['#2a1a04', '#6a4a10', '#b08020', '#f0c040', '#ffe080', '#fff4c8', '#ffffff']
MORADO = ['#1a0a2a', '#3a1060', '#6a20a0', '#9a3ad8', '#c070ff', '#d8a0ff', '#ecd0ff', '#f8ecff', '#ffffff']
# clave: (efecto, opciones, paso, segundos que dura en el juego (None = su duración), escala)
EFECTOS = {
    'calavera': ('critters/flying-skull', {'palette': MORADO, 'hover': 0, 'floor': False}, 3, None, 0.75),
    'murcielago': ('critters/bat', {}, 3, None, 0.9),
    'halcon': ('critters/bird', {}, 3, None, 1.0),
    'bola_fuego': ('fire/fireball', {}, 2, None, 0.8),
    'rayo': ('lightning/lightning-strike', {}, 3, 0.7, 0.8),
    'nova': ('ice/frost-nova', {}, 3, 0.9, 1.0),
    'smite': ('holy/smite', {}, 3, 0.8, 0.9),
    'espiga': ('nature/earth-spike', {}, 3, 0.8, 0.8),
    'explosion': ('explosions/small-explosion', {}, 4, 0.8, 0.55),
    'humo': ('explosions/smoke-bomb', {}, 4, 1.2, 0.9),
    'espinas': ('nature/thorns', {}, 3, 0.8, 0.7),
    'latigo': ('melee/whip-crack', {}, 1, 0.45, 1.2),
    'tajo': ('melee/sword-slash', {}, 1, 0.4, 1.3),
    'doble': ('melee/double-slash', {}, 1, 0.42, 1.3),
    'giro': ('melee/spin-slash', {}, 1, 0.42, 1.3),
    'dagas': ('melee/dagger-flurry', {}, 2, 0.5, 1.2),
    'cura': ('holy/heal', {}, 2, 0.8, 1.2),
    'invocar': ('spawn/summon-rise', {}, 4, 1.0, 0.7),
    'agua': ('water/splash', {}, 3, 0.7, 0.8),
    'pilar': ('holy/holy-pillar', {}, 3, 0.9, 0.8),
    'martillo': ('melee/hammer-smash', {}, 2, 0.6, 1.1),
    'oscura': ('shadow/dark-explosion', {}, 4, 0.8, 0.45),
    'chispa': ('impacts/hit-spark', {}, 1, 0.3, 0.8),
    # v0.38: auditoría de las armas que seguían con aros, líneas y círculos de canvas
    'haz_lunar': ('arcane/arcane-beam', {'palette': LUNA}, 2, None, 1.0),
    'haz_oro': ('arcane/arcane-beam', {'palette': ORO}, 2, None, 1.0),
    'esquirla': ('ice/ice-lance', {}, 2, None, 0.7),
    'hielo_rompe': ('ice/ice-shatter', {}, 3, 0.6, 0.6),
    'nube': ('nature/poison-cloud', {}, 4, None, 1.0),
    'liana': ('nature/vine-whip', {}, 2, 0.5, 1.0),
    'raices': ('nature/root-snare', {}, 3, 0.8, 0.8),
    'runas': ('arcane/rune-circle', {}, 4, 0.8, 1.0),
    'drenar': ('shadow/life-steal', {}, 3, 0.6, 1.0),
    'temblor': ('impacts/ground-slam', {}, 3, 0.7, 0.8),
    'trueno': ('lightning/thunderclap', {}, 2, 0.7, 0.8),
    'bendicion': ('holy/blessing', {}, 3, 0.9, 1.1),
    'cura_area': ('holy/heal-aoe', {}, 3, 0.8, 0.8),
    'acido': ('nature/acid-splash', {}, 3, 0.7, 0.6),
    'escudo_divino': ('holy/divine-shield', {}, 3, None, 1.0),
    'estoque': ('melee/thrust', {}, 1, 0.35, 1.2),
    'golpe_pesado': ('melee/heavy-cleave', {}, 2, 0.5, 1.1),
    'contundente': ('impacts/blunt-hit', {}, 1, 0.35, 0.7),
    'orbe': ('arcane/arcane-orb', {}, 3, None, 0.35),
    # v0.40: cofres (el primer cuadro es el cofre cerrado; al recogerlo se abre) y haz de botín
    'cofre': ('pickups/chest-open', {}, 3, 1.4, 2.4),
    'botin': ('pickups/loot-beam', {'palette': ORO}, 3, None, 0.55),
    # v0.41: agua bendita dorada (frasco en vuelo, salpicadura, charco consagrado y la fuente de su evolución)
    'frasco_santo': ('water/water-orb', {'palette': ORO, 'radius': 9}, 3, None, 0.8),
    'agua_santa': ('water/splash', {'palette': ORO, 'stone': False}, 2, 0.6, 1.0),
    'charco_santo': ('water/ripples', {'palette': ORO}, 2, None, 1.0),
    'fuente': ('water/fountain', {'palette': ORO}, 3, None, 0.5),
}

def main():
    pfx, www = sys.argv[1], sys.argv[2]
    sal = os.path.join(www, 'assets', 'pfx'); os.makedirs(sal, exist_ok=True)
    datos = {}
    with tempfile.TemporaryDirectory() as tmp:
        for clave, (fx, opts, paso, dur, esc) in EFECTOS.items():
            cmd = ['node', os.path.join(pfx, 'tools', 'render.mjs'), fx, '--sheet', '--no-actor', '--bg', 'none', '--out', tmp]
            if opts: cmd += ['--opts', json.dumps(opts)]
            r = subprocess.run(cmd, capture_output=True, text=True)
            if r.returncode: sys.exit(r.stderr[-2000:])
            base = os.path.join(tmp, fx, fx.split('/')[1])
            m = json.load(open(base + '.json'))['meta']['pixelfx']; hoja = Image.open(base + '.png').convert('RGBA')
            fw, fh = m['frameSize']; c = m['columns']
            fr = [hoja.crop(((k % c) * fw, (k // c) * fh, (k % c + 1) * fw, (k // c + 1) * fh)) for k in range(0, m['frames'], paso)]
            caja = None   # el rectángulo que cubre todos los cuadros
            for im in fr:
                b = im.getbbox()
                if b: caja = b if not caja else (min(caja[0], b[0]), min(caja[1], b[1]), max(caja[2], b[2]), max(caja[3], b[3]))
            fr = [im.crop(caja) for im in fr]; w, h = caja[2] - caja[0], caja[3] - caja[1]
            col = max(1, min(len(fr), 2048 // w)); fil = math.ceil(len(fr) / col)
            rej = Image.new('RGBA', (col * w, fil * h))
            for i, im in enumerate(fr): rej.alpha_composite(im, ((i % col) * w, (i // col) * h))
            rej.save(os.path.join(sal, clave + '.png'), optimize=True)
            datos[clave] = {'n': len(fr), 'w': w, 'h': h, 'col': col, 'px': m['pivot'][0] - caja[0], 'py': m['pivot'][1] - caja[1],
                            'dur': dur or m['frames'] / m['fps'], 'loop': m['loop'], 'esc': esc}
            print(f'{clave:12s} {fx:28s} {len(fr):3d} cuadros {w}x{h}  {os.path.getsize(os.path.join(sal, clave + ".png")) // 1024} KB')
    with open(os.path.join(www, 'js', 'pfx-datos.js'), 'w') as f:
        f.write("'use strict';\n// Generado por tools/pixelfx_exportar.py: efectos de pixelfx (github.com/patch-gg/pixelfx, MIT)\n")
        f.write('const PFX_DATOS = ' + json.dumps(datos, separators=(',', ':')) + ';\n')

if __name__ == '__main__': main()
