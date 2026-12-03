#!/usr/bin/env python3
"""Arma el arte de los mundos con los entornos de PokéBonk (Charcher; uso autorizado por el autor):
suelo, camino y acantilado (texturas de 128 px que se repiten) y los objetos del atlas de cada bioma (árboles, rocas,
plantas…), ya escalados al tamaño del juego y juntos en una hoja por mundo. Escribe el índice en js/mundo-indice.js.
Uso: python3 tools/recursos_pokebonk.py <carpeta site/assets/env de PokéBonk> <carpeta assets/mundo> <js/mundo-indice.js>"""
import json, os, statistics, sys
from PIL import Image

# mundo del juego: atlas de PokéBonk, textura de lo que hay fuera del suelo, objetos extra de otro atlas
BIOMAS = {
    'pradera': {'src': 'forest', 'fuera': 'ragelake/ground.png', 'extra': ('wilds', [
        'w_oak_big', 'w_pine_tall', 'w_pine_twin', 'w_willow', 'w_maple_red', 'w_blossom', 'w_birch_gold', 'w_ruin_arch', 'w_ruin_pillar',
        'w_rock_cliff', 'w_rock_moss', 'w_cattails', 'w_reeds', 'w_flowers_blue', 'w_flowers_purple', 'w_flowers_yellow', 'w_mushroom_red',
        'w_tallgrass_gold', 'w_stump_mush', 'w_ferns', 'w_lily', 'w_bush_berries'])},
    'volcan': {'src': 'volcano', 'fuera': 'volcano/path.png'},
    'pantano': {'src': 'furia', 'fuera': 'ragelake/ground.png'},
    'cripta': {'src': 'graveyard', 'fuera': None},
    'ruinas': {'src': 'ruins', 'fuera': None},
    'glaciar': {'src': 'glacier', 'fuera': 'ragelake/ground.png'},
    'cueva': {'src': 'mewden', 'fuera': None},
    'santuario': {'src': 'sanctum', 'fuera': 'ragelake/ground.png'},
    # segundo mapa principal: el camposanto (tumbas, ruinas, árboles secos, fogatas)
    # brechas de la Torre (v0.20): el campanario (mismo arte de la torre) y el abismo de obsidiana
    'campanario': {'src': 'tower', 'fuera': None},
    'abismo': {'src': 'crater', 'fuera': None},
    # tercer mapa principal: la Torre de los Lamentos (losas, obeliscos, candelabros, gárgolas, telarañas y huesos)
    'torre': {'src': 'tower', 'fuera': None, 'extra': ('wilds', ['w_ruin_arch', 'w_ruin_pillar', 'w_rock_cliff', 'w_campfire'])},
    'camposanto': {'src': 'graveyard', 'fuera': 'ragelake/ground.png', 'extra': ('wilds', ['w_ruin_arch', 'w_ruin_pillar', 'w_rock_cliff', 'w_stump_mush', 'w_campfire', 'w_signpost', 'w_pine_twin'])},
}
ARBOLES = {'oak', 'w_oak_big', 'w_pine_tall', 'w_pine_twin', 'w_willow', 'w_maple_red', 'w_blossom', 'w_birch_gold'}
GRANDES = {'boulder', 'arch', 'hollowlog', 'log', 'stump', 'w_ruin_arch', 'w_ruin_pillar', 'w_rock_cliff', 'w_rock_moss'}
ALTO = {'tree': 118, 'big': 58, 'small': 30}
COMUNES = {'altar': 70, 'greed': 68, 'boss': 78, 'rock': 42, 'berry': 66, 'cage': 50}   # alto en el mundo   # alto objetivo en píxeles del mundo (un personaje LPC mide ~50)


def categoria(n):
    b = n.split('_', 1)[1] if n[:2] in ('f_', 'g_') else n
    if n in ARBOLES or b.startswith('tree'): return 'tree'
    if n in GRANDES or b.startswith('big'): return 'big'
    return 'small'


def objetos(env, atlas, nombres=None):
    meta = json.load(open(f'{env}/{atlas}/atlas.json'))['sprites']
    im = Image.open(f'{env}/{atlas}/atlas.png').convert('RGBA')
    out = {n: (im.crop((v['x'], v['y'], v['x'] + v['w'], v['y'] + v['h'])), categoria(n)) for n, v in meta.items() if nombres is None or n in nombres}
    return out


def escalar(objs):
    # misma escala para toda una categoría del atlas (conserva la variedad de tamaños entre objetos)
    res = {}
    for cat in ALTO:
        hs = [o.height for o, c in objs.values() if c == cat]
        if not hs: continue
        s = ALTO[cat] / statistics.median(hs)
        for n, (o, c) in objs.items():
            if c == cat:
                o = o.crop(o.getbbox())
                res[n] = (o.resize((max(1, round(o.width * s)), max(1, round(o.height * s))), Image.LANCZOS), cat)
    return res


def empaquetar(objs, ancho=1024):
    x = y = alto_fila = 0
    pos = {}
    for n, (o, c) in sorted(objs.items(), key=lambda kv: -kv[1][0].height):
        if x + o.width > ancho: x, y, alto_fila = 0, y + alto_fila + 1, 0
        pos[n] = [x, y, o.width, o.height, c]
        x += o.width + 1; alto_fila = max(alto_fila, o.height)
    hoja = Image.new('RGBA', (ancho, y + alto_fila))
    for n, (o, c) in objs.items(): hoja.paste(o, tuple(pos[n][:2]))
    return hoja, pos


if __name__ == '__main__':
    env, sal, js = sys.argv[1:4]
    idx = {}
    for b, cfg in BIOMAS.items():
        os.makedirs(f'{sal}/{b}', exist_ok=True)
        objs = objetos(env, cfg['src'])
        if 'extra' in cfg: objs.update(objetos(env, *cfg['extra']))
        hoja, pos = empaquetar(escalar(objs))
        hoja.save(f'{sal}/{b}/objetos.png', optimize=True)
        for t in ('ground', 'path', 'cliff'): Image.open(f'{env}/{cfg["src"]}/{t}.png').convert('RGB').save(f'{sal}/{b}/{t}.png', optimize=True)
        if cfg['fuera']: Image.open(f'{env}/{cfg["fuera"]}').convert('RGB').save(f'{sal}/{b}/fuera.png', optimize=True)
        cats = {c: sum(1 for p in pos.values() if p[4] == c) for c in ALTO}
        assert all(cats.values()), (b, cats)   # autocomprobación: cada mundo tiene árboles, objetos grandes y chicos
        idx[b] = {'objetos': pos, 'fuera': bool(cfg['fuera'])}
        print(b, cats, hoja.size)
    # objetos con los que se interactúa (atlas común de PokéBonk; los cofres son Pokéballs y no se usan)
    meta = json.load(open(f'{env}/common/atlas.json'))['sprites']
    im = Image.open(f'{env}/common/atlas.png').convert('RGBA')
    comunes = {}
    for n, alto in COMUNES.items():
        v = meta[n]; o = im.crop((v['x'], v['y'], v['x'] + v['w'], v['y'] + v['h'])); o = o.crop(o.getbbox())
        comunes[n] = (o.resize((round(o.width * alto / o.height), alto), Image.LANCZOS), 'comun')
    hoja, pos = empaquetar(comunes, 512)
    hoja.save(f'{sal}/comun.png', optimize=True)
    idx['_comun'] = {'objetos': pos}
    with open(js, 'w') as f:
        f.write('// Generado por tools/recursos_pokebonk.py. Arte de los mundos: PokéBonk (Charcher), con permiso del autor.\n')
        f.write('window.MUNDO_IDX = ' + json.dumps(idx, separators=(',', ':')) + ';\n')
