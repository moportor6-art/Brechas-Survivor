#!/usr/bin/env python3
"""Recorta el arte LPC del mundo (árboles, rocas, columnas, lápidas, flores, fuego…) y arma las texturas de suelo
de cada bioma, desde el repo de Source of Tales (github.com/tales/sourceoftales, carpeta tiles/, todo LPC).
Escribe los créditos de cada archivo usado (sacados de su AUTHORS.txt).
Uso: python3 tools/recursos_mundo.py <repo sourceoftales> <carpeta de salida> <CREDITOS-MUNDO.md>"""
import os, random, re, subprocess, sys
from PIL import Image

RECORTES = {   # nombre: (archivo, caja x0, y0, x1, y1)
    'pino': ('outside.png', (448, 0, 512, 160)), 'roble': ('outside.png', (512, 64, 640, 192)),
    'arbol_redondo': ('outside.png', (544, 192, 640, 320)), 'arbol_chico': ('outside.png', (480, 192, 544, 288)),
    'arbol_otono': ('outside.png', (544, 320, 640, 448)), 'roca_gris1': ('outside.png', (288, 64, 352, 128)),
    'roca_gris2': ('outside.png', (352, 64, 416, 128)), 'roca_alta': ('outside.png', (416, 64, 448, 128)),
    'roca_arena1': ('outside.png', (288, 128, 352, 192)), 'roca_arena2': ('outside.png', (352, 128, 416, 192)),
    'moai': ('outside.png', (288, 256, 352, 352)), 'pena': ('outside.png', (352, 256, 416, 320)), 'menhir': ('outside.png', (416, 256, 448, 352)),
    'columna': ('outside.png', (288, 352, 320, 448)), 'columna_rota': ('outside.png', (320, 352, 352, 448)),
    'columna_hiedra': ('outside.png', (384, 352, 416, 448)), 'tocon': ('outside.png', (576, 512, 640, 576)),
    'hongos': ('outside.png', (608, 448, 640, 512)), 'muro_roto': ('outside.png', (128, 256, 288, 384)), 'juncos': ('outside.png', (96, 0, 128, 64)),
    'fuego0': ('outside.png', (320, 192, 352, 256)), 'fuego1': ('outside.png', (352, 192, 384, 256)),
    'fuego2': ('outside.png', (384, 192, 416, 256)), 'fuego3': ('outside.png', (416, 192, 448, 256)),
    'lapida': ('gravestones.png', (0, 0, 32, 64)), 'lapida_triple': ('gravestones.png', (32, 0, 96, 64)),
    'tumba': ('gravestones.png', (96, 0, 160, 96)), 'cruz': ('gravestones.png', (0, 64, 32, 96)),
    'lapida_redonda': ('gravestones.png', (32, 64, 64, 96)), 'cruz_madera': ('gravestones.png', (64, 64, 96, 96)),
    'arbol_seco': ('whitheredtree1.png', None), 'flor_blanca': ('flowers.png', (0, 0, 32, 32)), 'flores_amarillas': ('flowers.png', (64, 0, 96, 32)),
    'flor_roja': ('flowers.png', (128, 0, 160, 32)), 'flores_azules': ('flowers.png', (160, 32, 192, 64)), 'flores_campo': ('flowers.png', (64, 96, 128, 160)),
    'arbusto': ('flowers.png', (208, 26, 290, 66)), 'piedritas': ('flowers.png', (288, 30, 320, 64)),
}
TEXTURAS = {   # suelo de cada bioma: hojas de terreno LPC (la fila de abajo son 3 variantes de relleno de 32 px)
    'pradera': ['grass.png', 'grass.png', 'grassalt.png'], 'arena': ['sand.png'], 'agua': ['water.png'],
    'volcan': ['lavarock.png'], 'lava': ['lava.png'], 'pantano': ['dirt.png'], 'cienaga': ['brackish.png'],
}
LOSAS = {'cripta': ('outside.png', (0, 448, 96, 544)), 'ruinas': ('outside.png', (128, 480, 224, 576))}


def textura(raiz, hojas, semilla, oscurecer=None):
    rnd, t = random.Random(semilla), Image.new('RGBA', (128, 128))
    for i in range(4):
        for j in range(4):
            h = Image.open(f'{raiz}/tiles/{rnd.choice(hojas)}').convert('RGBA')
            # solo cuadros llenos: el centro del bloque 3x3 y las variantes de abajo que no tengan huecos
            ops = [c for c in [(32, 96)] + [(v * 32, 160) for v in range(3)] if h.crop((*c, c[0] + 32, c[1] + 32)).getextrema()[3][0] == 255]
            x, y = rnd.choice(ops)
            t.paste(h.crop((x, y, x + 32, y + 32)), (i * 32, j * 32))
    if oscurecer: t = Image.blend(t, Image.new('RGBA', t.size, oscurecer), 0.45)
    return t


if __name__ == '__main__':
    raiz, sal, cred = sys.argv[1:4]
    os.makedirs(sal, exist_ok=True)
    usados = set()
    archivos = {f for f, _ in RECORTES.values()} | {f for hs in TEXTURAS.values() for f in hs} | {f for f, _ in LOSAS.values()}
    subprocess.run(['git', '-C', raiz, 'checkout', '-q', 'HEAD', '--', 'AUTHORS.txt'] + [f'tiles/{f}' for f in archivos], check=True)
    for n, (f, caja) in RECORTES.items():
        im = Image.open(f'{raiz}/tiles/{f}').convert('RGBA')
        im = im.crop(caja) if caja else im
        im = im.crop(im.getbbox())
        assert im.width and im.height, n   # autocomprobación: el recorte no salió vacío
        im.save(f'{sal}/{n}.png', optimize=True); usados.add(f)
    for n, hojas in TEXTURAS.items():
        textura(raiz, hojas, n, (24, 40, 20, 255) if n == 'pantano' else None).save(f'{sal}/suelo_{n}.png', optimize=True); usados |= set(hojas)
    for n, (f, caja) in LOSAS.items():
        Image.open(f'{raiz}/tiles/{f}').convert('RGBA').crop(caja).save(f'{sal}/suelo_{n}.png', optimize=True); usados.add(f)
    autores = open(f'{raiz}/AUTHORS.txt', encoding='utf-8', errors='replace').read().splitlines()
    with open(cred, 'w') as fo:
        fo.write('# Créditos del arte del mundo\n\nTiles LPC tomados del repo de Source of Tales (https://github.com/tales/sourceoftales),\n'
                 'recortados y combinados con `tools/recursos_mundo.py`. Autores y licencias de cada archivo (de su AUTHORS.txt):\n\n')
        for f in sorted(usados):
            for l in autores:
                if re.search(r'\btiles/' + re.escape(f) + r'\s*$', l): fo.write('- ' + re.sub(r'\s{2,}', ' · ', l.strip()) + '\n')
    print(len(RECORTES), 'recortes,', len(TEXTURAS) + len(LOSAS), 'suelos,', len(usados), 'archivos acreditados')
