#!/usr/bin/env python3
"""Proyectiles y piezas de ataque en pixel art (v0.37): antes se dibujaban con figuras de canvas.
Misma regla que los monstruos (luz arriba-izquierda, contorno, 3 tonos) y pasan por PixelHand.
Salida: assets/proy/<id>.png = tira horizontal de cuadros (todos miran a la derecha; el juego los rota).
Uso: python3 tools/proyectiles.py <carpeta de PixelHand> <salida assets/proy>"""
import json, math, os, subprocess, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import monstruos as M

def L(g, x0, y0, x1, y1, c, gr=1): M.linea(g, round(x0), round(y0), round(x1), round(y1), c, gr)

def calavera(f):   # calavera que grita, con llama de alma detrás
    g = M.lienzo(); fl = [0, 2, 1, 3][f]
    M.sombrear(g, M.poligono([(2, 16), (12, 8 - fl), (14, 13), (16, 6 + fl), (17, 16), (14, 23 + fl), (12, 19), (5, 21)]), 9, 15, 7, 6, 'aAA')
    M.sombrear(g, lambda x, y: M.elipse(20, 14, 8, 8)(x, y) or M.poligono([(15, 18), (26, 18), (26, 24), (15, 23)])(x, y), 20, 15, 8, 8, 'wWW')
    M.contorno(g)
    M.pon(g, [(x, y) for x in (17, 18, 19) for y in (11, 12, 13, 14)] + [(x, y) for x in (22, 23, 24) for y in (11, 12, 13, 14)], 'o'); M.pon(g, [(18, 12), (18, 13), (23, 12), (23, 13)], 'r')
    M.pon(g, [(21, 16), (21, 17)], 'o')
    ab = 1 + f % 2 * 2   # la mandíbula se abre al gritar
    M.pon(g, [(x, y) for x in range(17, 26) for y in range(20, 20 + ab)], 'o'); M.pon(g, [(x, 19) for x in (17, 19, 21, 23, 25)] + [(x, 20 + ab) for x in (18, 20, 22, 24)], 'W')
    M.pon(g, [(17, 9), (18, 9), (17, 10)], 'L'); return g

def hueso(f):
    g = M.lienzo()
    M.sombrear(g, lambda x, y: M.poligono([(6, 10), (18, 10), (18, 14), (6, 14)])(x, y) or any(M.elipse(cx, cy, 2.6, 2.6)(x, y) for cx in (5, 19) for cy in (9.5, 14.5)), 12, 12, 9, 5, 'wWW')
    M.contorno(g); M.pon(g, [(7, 11), (8, 11)], 'L'); return g

def nota(f):
    g = M.lienzo()
    M.sombrear(g, M.elipse(9, 17, 5, 3.6), 9, 17, 5, 4, 'bBC'); L(g, 13, 17, 13, 4, 'B', 2); M.sombrear(g, M.poligono([(13, 3), (20, 6), (20, 10), (14, 7)]), 16, 6, 4, 3, 'bBC')
    M.contorno(g); M.pon(g, [(7, 16), (8, 15)], 'L'); M.pon(g, [(18, 7)], 'a'); return g

def halcon(f):   # visto desde arriba, en picada a la derecha
    g = M.lienzo(); ala = [-4, 0, 4, 0][f]
    for s in (1, -1):
        M.sombrear(g, M.poligono([(12, 16), (18, 16 + s * 2), (10, 16 + s * (12 + ala)), (5, 16 + s * (11 + ala))]), 11, 16 + s * 6, 5, 6, 'bBC')
    M.sombrear(g, M.poligono([(2, 14), (6, 16), (2, 18)]), 4, 16, 2, 2, 'bbB')
    M.sombrear(g, M.elipse(15, 16, 8, 3.5), 15, 16, 8, 4, 'bBC'); M.sombrear(g, M.elipse(22, 16, 3.5, 3), 22, 16, 3, 3, 'wWW')
    M.contorno(g); M.pon(g, [(26, 16), (27, 16), (26, 17)], 'a'); M.pon(g, [(23, 15)], 'o'); return g

def avispa(f):
    g = M.lienzo(); ala = [1, -1][f % 2]
    for s in (1, -1): M.sombrear(g, M.elipse(10, 12 + s * (4 + ala), 4, 2.5), 10, 12, 4, 3, 'wWW')
    M.sombrear(g, M.elipse(12, 12, 7, 3.6), 12, 12, 7, 4, 'aAA')
    for x in (9, 12): L(g, x, 9, x, 15, 'o')
    M.sombrear(g, M.elipse(19, 12, 2.6, 2.6), 19, 12, 3, 3, 'bbB'); M.contorno(g); M.pon(g, [(4, 12), (3, 12)], 'o'); M.pon(g, [(20, 11)], 'r'); return g

def hacha(f):   # hacha arrojadiza: mango largo y hoja de media luna
    g = M.lienzo(); L(g, 4, 21, 15, 6, 'B', 2)
    M.sombrear(g, lambda x, y: M.elipse(16, 7, 7, 6)(x, y) and not M.elipse(9, 4, 5, 5)(x, y) and x >= 12, 17, 7, 6, 6, 'wWW'); M.contorno(g)
    L(g, 19, 2, 22, 7, 'L'); M.pon(g, [(13, 5), (14, 6)], 'a'); return g

def cruz(f):
    g = M.lienzo(); M.sombrear(g, lambda x, y: (10 <= x <= 13 and 3 <= y <= 21) or (5 <= x <= 18 and 8 <= y <= 11), 12, 12, 7, 9, 'wWW')
    M.contorno(g); M.pon(g, [(11, 9), (12, 9), (11, 10), (12, 10)], 'a'); M.pon(g, [(10, 4), (6, 8)], 'L'); return g

def escudo(f):
    g = M.lienzo(); M.sombrear(g, M.poligono([(12, 2), (21, 5), (20, 14), (12, 22), (4, 14), (3, 5)]), 12, 11, 9, 10, 'wWW')
    M.contorno(g)
    for y in range(5, 19): M.pon(g, [(12, y)], 'a')
    for x in range(7, 18): M.pon(g, [(x, 9)], 'a')
    M.pon(g, [(6, 5), (5, 6)], 'L'); return g

def daga(f):
    g = M.lienzo(); M.sombrear(g, M.poligono([(10, 10), (22, 12), (10, 14)]), 15, 12, 6, 2, 'wWW')
    L(g, 9, 8, 9, 16, 'a', 2); L(g, 3, 12, 8, 12, 'B', 2); M.contorno(g); M.pon(g, [(12, 11), (14, 11)], 'L'); M.pon(g, [(2, 12)], 'a'); return g

def flecha(f):
    g = M.lienzo(); L(g, 4, 16, 24, 16, 'B', 2)
    M.sombrear(g, M.poligono([(23, 12), (30, 16.5), (23, 21)]), 26, 16, 3, 4, 'wWW')
    for s in (1, -1): M.sombrear(g, M.poligono([(3, 16), (8, 16), (5, 16 + s * 4), (1, 16 + s * 4)]), 5, 16, 3, 2, 'aAA')
    M.contorno(g); return g

def cuchilla(f):   # hoja espectral que orbita
    g = M.lienzo(); M.sombrear(g, M.poligono([(3, 12), (12, 7), (22, 12), (12, 16)]), 12, 11, 9, 4, 'aAL'); M.contorno(g)
    L(g, 6, 12, 19, 12, 'L'); return g

def puno(f):
    g = M.lienzo(); M.sombrear(g, lambda x, y: M.elipse(14, 12, 7, 6)(x, y) or M.poligono([(3, 9), (9, 8), (9, 16), (3, 15)])(x, y), 12, 12, 8, 6, 'bBC')
    M.contorno(g)
    for y in (9, 12, 15): L(g, 17, y, 20, y, 'o')
    L(g, 3, 9, 3, 15, 'a', 2); M.pon(g, [(12, 8), (13, 8)], 'L'); return g

def martillo(f):
    g = M.lienzo(); L(g, 16, 30, 16, 12, 'B', 2)
    M.sombrear(g, M.poligono([(5, 4), (27, 4), (27, 13), (5, 13)]), 16, 8, 11, 5, 'aAL'); M.contorno(g)
    L(g, 6, 5, 26, 5, 'L'); M.pon(g, [(x, 8) for x in range(14, 19)] + [(16, y) for y in range(6, 12)], 'w'); return g

def meteoro(f):   # roca ardiente con cola de fuego (cae en diagonal)
    g = M.lienzo(); fl = [0, 1, 2, 1][f]
    M.sombrear(g, M.poligono([(2, 6 + fl), (16, 11), (14, 17), (4 - fl, 22)]), 10, 14, 8, 6, 'aAL')
    M.sombrear(g, M.elipse(20, 15, 7.5, 7), 20, 15, 8, 7, 'bBC'); M.contorno(g)
    M.pon(g, [(18, 13), (19, 13), (22, 17), (23, 16), (20, 19)], 'a'); M.pon(g, [(17, 10), (18, 10)], 'L'); return g

# id: (diseño, lado, cuadros, cuerpo, acento, luz, ojo)
PROY = {
    'calavera': (calavera, 32, 4, '#5a4a6a', '#9a3ad8', '#f0d8ff', '#c070ff'),
    'hueso': (hueso, 24, 1, '#8a7a68', '#c8b8a0', '#ffffff', '#ff3a3a'),
    'nota': (nota, 24, 1, '#7a5ad8', '#ffd84a', '#e8d8ff', '#ff3a3a'),
    'halcon': (halcon, 32, 4, '#7a5a38', '#e0b030', '#e8d8b8', '#ff3a3a'),
    'avispa': (avispa, 24, 2, '#3a2a20', '#e8b828', '#fff4c0', '#ff3a3a'),
    'hacha': (hacha, 24, 1, '#6a4a2a', '#a01818', '#ffffff', '#ff3a3a'),
    'cruz': (cruz, 24, 1, '#9aa0b0', '#ffd84a', '#ffffff', '#ff3a3a'),
    'escudo': (escudo, 24, 1, '#9aa0b0', '#ffd84a', '#ffffff', '#ff3a3a'),
    'daga': (daga, 24, 1, '#6a4a2a', '#5aa040', '#ffffff', '#ff3a3a'),
    'flecha': (flecha, 32, 1, '#7a5230', '#e8e2d0', '#ffffff', '#ff3a3a'),
    'cuchilla': (cuchilla, 24, 1, '#5a6a8a', '#9ad8ff', '#ffffff', '#ff3a3a'),
    'puno': (puno, 24, 1, '#c88a5a', '#e8e0cc', '#ffe8c8', '#ff3a3a'),
    'martillo': (martillo, 32, 1, '#7a5a30', '#e8c860', '#fff6c8', '#ff3a3a'),
    'meteoro': (meteoro, 32, 4, '#5a3020', '#ff7a2a', '#ffe08a', '#ff3a3a'),
}

def main():
    ph, sal = sys.argv[1], sys.argv[2]; os.makedirs(sal, exist_ok=True)
    trabajo = '/tmp/proy_ph'; os.makedirs(trabajo, exist_ok=True); pedido = []
    leyenda = {'b': 'cuerpo.0', 'B': 'cuerpo.1', 'C': 'cuerpo.2', 'a': 'acento.0', 'A': 'acento.1', 'L': 'luz.0',
               'W': 'hueso.1', 'w': 'hueso.0', 'r': 'ojo', 'o': 'tinta', 'h': 'suelo'}
    for nombre, (fn, n, nc, c, a, l, ojo) in PROY.items():
        M.N = n
        pedido.append({'id': nombre, 'n': n, 'cuadros': [[''.join(fila) for fila in fn(i)] for i in range(nc)], 'leyenda': leyenda,
                       'ramps': {'cuerpo': M.rampa(c), 'acento': M.rampa(a)[:2], 'luz': [l], 'hueso': ['#b8ae9a', '#e4dccc']},
                       'single': {'tinta': '#1a1424', 'ojo': ojo, 'suelo': '#00000055'}})
    json.dump(pedido, open(f'{trabajo}/pedido.json', 'w'))
    r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'monstruos_ph.cjs'), ph, trabajo], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-3000:])
    for nombre, pngs in json.loads(r.stdout).items():
        fr = [Image.open(p).convert('RGBA') for p in pngs]; n = fr[0].width
        tira = Image.new('RGBA', (n * len(fr), n))
        for i, im in enumerate(fr): tira.alpha_composite(im, (i * n, 0))
        tira.save(f'{sal}/{nombre}.png', optimize=True)
    print(len(PROY), 'proyectiles')

if __name__ == '__main__': main()
