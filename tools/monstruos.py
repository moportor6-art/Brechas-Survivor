#!/usr/bin/env python3
"""Monstruos no humanos de Brechas (babosas, murciélagos, fantasmas, fuegos fatuos, ojos y setas).
Se dibujan píxel a píxel con formas y luz (de arriba a la izquierda, contorno de 1 px, 3 tonos por material) y se
pasan por PixelHand (github.com/SirLichDevCraft/PixelHand, MIT) que valida la paleta y exporta cada cuadro. Luego se
arman hojas con el mismo formato que las LPC (576x320: filas arriba/izq/abajo/der con 9 cuadros + fila de herido),
así el juego las dibuja igual que a los demás.
Uso: python3 tools/monstruos.py <carpeta de PixelHand> <salida assets/pj>"""
import json, math, os, subprocess, sys
from PIL import Image

N = 32   # cuadro nativo (1 px = 1 px del mundo, como LPC)

def lienzo(): return [['.'] * N for _ in range(N)]

def sombrear(g, forma, cx, cy, rx, ry, letras, luz=(-0.7, -0.75)):
    """rellena la forma con 3 tonos según la luz (letras = oscuro, medio, claro)"""
    for y in range(N):
        for x in range(N):
            if not forma(x, y): continue
            nx, ny = (x + 0.5 - cx) / max(rx, 1), (y + 0.5 - cy) / max(ry, 1)
            d = nx * luz[0] + ny * luz[1]
            g[y][x] = letras[2] if d > 0.35 else letras[1] if d > -0.3 else letras[0]

def contorno(g, tinta='o'):
    dentro = [[g[y][x] != '.' for x in range(N)] for y in range(N)]
    for y in range(N):
        for x in range(N):
            if dentro[y][x]: continue
            if any(0 <= y + dy < N and 0 <= x + dx < N and dentro[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = tinta

def pon(g, pts, c):
    for x, y in pts:
        if 0 <= x < N and 0 <= y < N: g[y][x] = c

def elipse(cx, cy, rx, ry): return lambda x, y: ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1

def sombra_suelo(g, cx, w, y=N - 1):
    for x in range(int(cx - w), int(cx + w) + 1):
        if 0 <= x < N and g[y][x] == '.': g[y][x] = 'h'

# ── diseños: cada uno devuelve los cuadros (mapas de texto) ──
def babosa(f):
    """babosa que salta: 0 normal, 1 aplastada, 2 estirada, 3 en el aire (cúpula con base plana)"""
    rx, alto, base = [(11, 13, 30), (13, 10, 30), (9, 16, 30), (10, 13, 26)][f]
    g = lienzo()
    forma = lambda x, y: elipse(16, base, rx, alto)(x, y) and y < base
    sombrear(g, forma, 16, base - alto * 0.55, rx, alto * 0.6, 'bBC')
    contorno(g)
    ey = base - int(alto * 0.55)   # ojos grandes con brillo
    for ex in (12, 19):
        pon(g, [(ex, ey), (ex + 1, ey), (ex, ey + 1), (ex + 1, ey + 1), (ex, ey + 2), (ex + 1, ey + 2)], 'o'); pon(g, [(ex, ey)], 'w')
    if f != 1: pon(g, [(15, ey + 4), (16, ey + 4), (17, ey + 4)], 'o')   # boca
    hx, hy = int(16 - rx * 0.5), base - int(alto * 0.85)
    pon(g, [(hx, hy), (hx + 1, hy), (hx, hy + 1)], 'L')   # brillo
    sombra_suelo(g, 16, rx * (0.6 if f == 3 else 0.9))
    return g

def murcielago(f):
    """aleteo: alas arriba, medio, abajo, medio"""
    g = lienzo(); cy = 15 + [0, 1, 2, 1][f]
    sombrear(g, elipse(16, cy, 5, 5.5), 16, cy, 5, 5.5, 'bBC')
    ala = [-7, -2, 4, -2][f]   # altura de la punta del ala respecto al cuerpo
    for lado in (-1, 1):
        for i in range(1, 12):
            x = 16 + lado * (4 + i)
            top = cy - 2 + int(ala * i / 11) - (1 if i in (4, 8) else 0)
            alto = max(1, 5 - i // 3)
            for y in range(top, top + alto): pon(g, [(x, y)], 'a' if y > top else 'A')
    contorno(g)
    pon(g, [(14, cy - 1), (18, cy - 1)], 'r')   # ojos rojos
    pon(g, [(13, cy - 6), (12, cy - 7), (19, cy - 6), (20, cy - 7)], 'o')   # orejas
    pon(g, [(15, cy + 3), (17, cy + 3)], 'w')   # colmillos
    sombra_suelo(g, 16, 4)
    return g

def fantasma(f):
    """flota y ondula la cola"""
    g = lienzo(); cy = 13 + [0, -1, 0, 1][f]
    def forma(x, y):
        if y < cy: return elipse(16, cy, 9, 9)(x, y)
        onda = math.sin((x + f * 2) * 0.9) * 1.5
        return 7 <= x <= 25 and y <= cy + 10 + onda
    sombrear(g, forma, 16, cy + 2, 9, 11, 'bBC')
    contorno(g)
    pon(g, [(12, cy), (12, cy + 1), (13, cy), (13, cy + 1), (19, cy), (19, cy + 1), (20, cy), (20, cy + 1)], 'o')
    pon(g, [(15, cy + 5), (16, cy + 5), (17, cy + 5), (16, cy + 4)], 'o')
    pon(g, [(11, cy - 5), (12, cy - 6)], 'L')
    sombra_suelo(g, 16, 5)
    return g

def fatuo(f):
    """llama viva: lengua que sube y cambia"""
    g = lienzo(); h = [12, 13, 11, 13][f]; ox = [0, 1, 0, -1][f]
    def forma(x, y):
        cy = 22
        if y >= cy: return elipse(16, cy, 7, 6)(x, y)
        t = (cy - y) / h
        return t <= 1 and abs(x + 0.5 - (16 + ox * t * 3)) <= 7 * (1 - t) ** 0.8
    sombrear(g, forma, 16, 20, 7, 10, 'bBC')
    nucleo = lambda x, y: elipse(16, 22, 3.5, 3.5)(x, y)
    for y in range(N):
        for x in range(N):
            if nucleo(x, y) and g[y][x] != '.': g[y][x] = 'L'
    contorno(g)
    pon(g, [(14, 21), (18, 21)], 'o')
    sombra_suelo(g, 16, 4)
    return g

def ojo(f):
    """ojo flotante con párpado y mirada"""
    g = lienzo(); cy = 15 + [0, -1, 0, 1][f]
    sombrear(g, elipse(16, cy, 9, 9), 16, cy, 9, 9, 'bBC')
    ix = 16 + [0, 2, 0, -2][f]
    for y in range(N):
        for x in range(N):
            if elipse(16, cy, 6.5, 6.5)(x, y): g[y][x] = 'W' if elipse(15, cy - 1, 6, 6)(x, y) else 'w'
            if elipse(ix, cy, 3.5, 3.5)(x, y): g[y][x] = 'A'
            if elipse(ix, cy, 1.8, 1.8)(x, y): g[y][x] = 'o'
    pon(g, [(ix - 2, cy - 2)], 'L')
    for i, x in enumerate(range(9, 24, 3)):   # tentáculos abajo
        for k in range(3): pon(g, [(x + (1 if (k + f) % 2 else 0), cy + 9 + k)], 'b')
    contorno(g)
    sombra_suelo(g, 16, 5)
    return g

def seta(f):
    """seta que camina: sombrero y patas"""
    g = lienzo(); bob = [0, -1, 0, -1][f]
    sombrear(g, lambda x, y: elipse(16, 12 + bob, 12, 8)(x, y) and y <= 14 + bob, 16, 12 + bob, 12, 8, 'bBC')
    for y in range(15 + bob, 27):
        for x in range(11, 22):
            if g[y][x] == '.': g[y][x] = 'W' if x < 18 else 'w'
    for (x, y) in [(10, 8), (11, 8), (16, 6), (17, 6), (21, 9), (22, 9), (14, 10)]: pon(g, [(x, y + bob)], 'L')   # motas
    pierna = [(12, 27), (13, 28), (19, 27), (20, 28)] if f % 2 == 0 else [(13, 27), (12, 28), (18, 27), (19, 28)]
    pon(g, pierna, 'A')
    contorno(g)
    pon(g, [(13, 19), (13, 20), (18, 19), (18, 20)], 'o'); pon(g, [(15, 22), (16, 22)], 'o')
    sombra_suelo(g, 16, 6)
    return g

# paletas: tonos (oscuro, medio, claro) del cuerpo + acento + brillo
PAL = {
    'baba':       (babosa, ['#2e6b3a', '#4fae4a', '#93e26b'], ['#1d3d26', '#2e6b3a'], '#e6ffd0'),
    'magma':      (babosa, ['#8a2a12', '#e25b1e', '#ffb347'], ['#5a1a0a', '#8a2a12'], '#fff1a8'),
    'lodo':       (babosa, ['#4a2a5e', '#7e4aa0', '#b48ad0'], ['#2e1a3d', '#4a2a5e'], '#e8d8ff'),
    'murcielago': (murcielago, ['#2c2440', '#4a3d6a', '#6e5e96'], ['#1c1530', '#3a2e58'], '#c9b8ff'),
    'cristalino': (murcielago, ['#1f4a6a', '#3d86b0', '#8fd2f0'], ['#123048', '#2a6a90'], '#e8fbff'),
    'fantasma':   (fantasma, ['#7d8fb0', '#b7c6e0', '#eef3ff'], ['#4a5878', '#7d8fb0'], '#ffffff'),
    'fatuo':      (fatuo, ['#b83a10', '#ff8a2e', '#ffd36a'], ['#6a2008', '#b83a10'], '#fff6c8'),
    'escarcha':   (fatuo, ['#2a6ab0', '#6ec4ff', '#d4f4ff'], ['#163a6a', '#2a6ab0'], '#ffffff'),
    'ojo':        (ojo, ['#6a2a4a', '#a8486e', '#e07aa0'], ['#3a5a8a', '#6a8ad0'], '#ffffff'),
    'seta':       (seta, ['#8a1c26', '#d83a3a', '#ff7a6a'], ['#5a4a3a', '#8a7a62'], '#fff6e0'),
}

def leyenda(nombre):
    _, cuerpo, acento, luz = PAL[nombre]
    return {'b': 'cuerpo.0', 'B': 'cuerpo.1', 'C': 'cuerpo.2', 'a': 'acento.0', 'A': 'acento.1', 'L': 'luz.0',
            'W': 'hueso.1', 'w': 'hueso.0', 'r': 'ojo', 'o': 'tinta', 'h': 'suelo'}

def main():
    ph, sal = sys.argv[1], sys.argv[2]
    trabajo = '/tmp/monstruos_ph'; os.makedirs(trabajo, exist_ok=True)
    pedido = []
    for nombre, (fn, cuerpo, acento, luz) in PAL.items():
        cuadros = [[''.join(f) for f in fn(i)] for i in range(4)]
        pedido.append({'id': nombre, 'cuadros': cuadros, 'leyenda': leyenda(nombre),
                       'ramps': {'cuerpo': cuerpo, 'acento': acento, 'luz': [luz], 'hueso': ['#d8cfc0', '#f4efe6']},
                       'single': {'tinta': '#1a1424', 'ojo': '#ff3a3a', 'suelo': '#00000055'}})
    json.dump(pedido, open(f'{trabajo}/pedido.json', 'w'))
    r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'monstruos_ph.cjs'), ph, trabajo], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-3000:])
    salida = json.loads(r.stdout)
    for nombre, pngs in salida.items():
        fr = [Image.open(p).convert('RGBA') for p in pngs]
        hoja = Image.new('RGBA', (9 * 64, 5 * 64))
        for fila in range(4):
            for c in range(9):
                im = fr[c % 4] if c else fr[0]
                if fila == 1: im = im.transpose(Image.FLIP_LEFT_RIGHT)   # izquierda = espejo (los diseños miran a la derecha)
                hoja.alpha_composite(im, (c * 64 + 16, fila * 64 + 32))
        for c in range(6):   # herido: el primer cuadro más claro
            im = fr[0].copy(); px = im.load()
            for y in range(N):
                for x in range(N):
                    p = px[x, y]
                    if p[3] > 200: px[x, y] = tuple(min(255, v + 70) for v in p[:3]) + (p[3],)
            hoja.alpha_composite(im, (c * 64 + 16, 4 * 64 + 32))
        px = hoja.load()   # la sombra del suelo, semitransparente (PixelHand exporta colores opacos)
        for y in range(hoja.height):
            for x in range(hoja.width):
                p = px[x, y]
                if p[3] and p[:3] == (0, 0, 0): px[x, y] = (0, 0, 0, 70)
        assert hoja.getbbox(), nombre
        hoja.save(f'{sal}/m_{nombre}.png', optimize=True)
    print(len(salida), 'monstruos')

if __name__ == '__main__': main()
