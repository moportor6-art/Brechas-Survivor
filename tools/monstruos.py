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
        pon(g, [(ex, ey), (ex + 1, ey), (ex, ey + 1), (ex + 1, ey + 1), (ex, ey + 2), (ex + 1, ey + 2)], 'o'); pon(g, [(ex, ey + 1)], 'r')
    if f != 1:   # boca con dientes
        pon(g, [(x, ey + 4) for x in range(13, 20)] + [(x, ey + 5) for x in range(14, 19)], 'o')
        pon(g, [(13, ey + 4), (15, ey + 4), (17, ey + 4), (19, ey + 4), (14, ey + 5), (16, ey + 5), (18, ey + 5)], 'w')
    for bx, by in [(int(16 + rx * 0.45), base - int(alto * 0.4)), (int(16 - rx * 0.2), base - int(alto * 0.2))]: pon(g, [(bx, by)], 'a')   # burbujas de pus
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
    pon(g, [(x, y) for x in (11, 12, 13) for y in (cy - 1, cy, cy + 1, cy + 2)] + [(x, y) for x in (19, 20, 21) for y in (cy - 1, cy, cy + 1, cy + 2)], 'o')
    pon(g, [(12, cy + 1), (20, cy + 1)], 'r')   # cuencas vacías con brasa
    pon(g, [(x, y) for x in range(14, 19) for y in range(cy + 4, cy + 8)], 'o')   # boca abierta en grito
    pon(g, [(15, cy + 8), (17, cy + 9)], 'a')   # gotea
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
    for vx, vy in [(11, cy - 3), (12, cy - 2), (20, cy + 2), (21, cy + 3), (12, cy + 3), (11, cy + 4), (20, cy - 3), (21, cy - 4)]: pon(g, [(vx, vy)], 'r')   # venas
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
    pon(g, [(13, 19), (13, 20), (18, 19), (18, 20)], 'o'); pon(g, [(13, 19), (18, 19)], 'r')
    pon(g, [(x, 22) for x in range(13, 19)], 'o'); pon(g, [(13, 22), (15, 22), (17, 22)], 'L')   # boca con colmillos
    sombra_suelo(g, 16, 6)
    return g


def arana(f):
    """araña de cripta: cuerpo doble, 8 patas que alternan, racimo de ojos rojos"""
    g = lienzo()
    for k, (lx, sube) in enumerate([(-1, 0), (1, 0)]):
        pass
    for lado in (-1, 1):
        for i in range(4):
            fase = (i + f + (0 if lado < 0 else 1)) % 2
            x0, y0 = 16 + lado * 4, 20 + i - 1
            rod = (16 + lado * (9 + i), 15 + i * 2 - (2 if fase else 0))
            pie = (16 + lado * (12 + i), 27 if i < 3 else 26)
            for (a, b) in [((x0, y0), rod), (rod, pie)]:
                n = max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1)
                for t in range(n + 1): pon(g, [(round(a[0] + (b[0] - a[0]) * t / n), round(a[1] + (b[1] - a[1]) * t / n))], 'a')
    sombrear(g, elipse(16, 22, 7, 5), 16, 22, 7, 5, 'bBC')
    sombrear(g, elipse(16, 16, 4.5, 4), 16, 16, 4.5, 4, 'bBC')
    contorno(g)
    pon(g, [(14, 15), (16, 14), (18, 15), (15, 17), (17, 17)], 'r')
    pon(g, [(13, 22), (19, 21), (16, 24)], 'L')   # marcas en el abdomen
    sombra_suelo(g, 16, 8)
    return g

def cuervo(f):
    """cuervo carroñero: alas negras, pico, ojo rojo"""
    g = murcielago(f)
    for y in range(N):
        for x in range(N):
            if g[y][x] == 'w': g[y][x] = 'B'
    cy = 15 + [0, 1, 2, 1][f]
    pon(g, [(21, cy), (22, cy), (23, cy + 1), (22, cy + 1)], 'W')   # pico
    pon(g, [(18, cy - 2)], 'r'); pon(g, [(14, cy - 1)], 'b')
    pon(g, [(12, cy - 6), (13, cy - 7), (20, cy - 7), (19, cy - 6)], '.')   # sin orejas
    return g

def larva(f):
    """gusano pálido que se arrastra por segmentos"""
    g = lienzo()
    segs = 6
    for i in range(segs):
        x = 7 + i * 3.4 + (1 if (i + f) % 2 else 0) * 0.6
        y = 25 - (1.2 if (i + f) % 3 == 0 else 0)
        r = 3.4 + (1 if 1 <= i <= 3 else 0)
        sombrear(g, elipse(x, y, r, r * 0.85), x, y, r, r * 0.85, 'bBC')
    contorno(g)
    hx = int(7 + (segs - 1) * 3.4) + 1
    pon(g, [(hx + 1, 23), (hx + 1, 25)], 'o'); pon(g, [(hx + 2, 24)], 'r')   # boca redonda
    for i in range(segs - 1): pon(g, [(int(9 + i * 3.4), 22)], 'a')   # pliegues
    sombra_suelo(g, 16, 10)
    return g

def abominacion(f):
    """masa de carne con varias bocas y ojos, late"""
    g = lienzo(); late = [0, 1, 0, -1][f]
    forma = lambda x, y: (elipse(16, 20, 12 + late, 10)(x, y) or elipse(10, 14, 6, 6)(x, y) or elipse(22, 13, 5, 6)(x, y)) and y < 30
    sombrear(g, forma, 16, 18, 12, 12, 'bBC')
    contorno(g)
    for ex, ey in [(9, 13), (21, 12), (15, 17)]:
        pon(g, [(ex, ey), (ex + 1, ey), (ex, ey + 1), (ex + 1, ey + 1)], 'W'); pon(g, [(ex + (f % 2), ey + 1)], 'o')
    for mx, my in [(12, 23), (20, 21)]:
        pon(g, [(x, my) for x in range(mx, mx + 5)] + [(x, my + 1) for x in range(mx, mx + 5)], 'o'); pon(g, [(mx, my), (mx + 2, my), (mx + 4, my), (mx + 1, my + 1), (mx + 3, my + 1)], 'w')
    for vx, vy in [(6, 20), (7, 22), (25, 18), (26, 20), (17, 27)]: pon(g, [(vx, vy)], 'a')   # venas
    sombra_suelo(g, 16, 12)
    return g

def cabeza(f):
    """cabeza flotante con la columna colgando"""
    g = lienzo(); cy = 12 + [0, -1, 0, 1][f]
    sombrear(g, elipse(16, cy, 7, 8), 16, cy, 7, 8, 'bBC')
    for i in range(6): pon(g, [(16 + (1 if (i + f) % 2 else 0) * (1 if i > 2 else 0), cy + 8 + i * 2), (16 + (1 if (i + f) % 2 else 0) * (1 if i > 2 else 0), cy + 9 + i * 2)], 'W' if i % 2 == 0 else 'w')
    contorno(g)
    pon(g, [(x, y) for x in (12, 13) for y in (cy - 1, cy, cy + 1)] + [(x, y) for x in (18, 19) for y in (cy - 1, cy, cy + 1)], 'o'); pon(g, [(13, cy), (19, cy)], 'r')
    pon(g, [(x, cy + 4) for x in range(13, 20)], 'o'); pon(g, [(14, cy + 4), (16, cy + 4), (18, cy + 4)], 'w')
    pon(g, [(11, cy - 6), (12, cy - 7), (20, cy - 6)], 'a')   # pelo ralo
    sombra_suelo(g, 16, 4)
    return g

def mano(f):
    """mano cortada que camina con los dedos"""
    g = lienzo()
    sombrear(g, elipse(16, 18, 6, 5), 16, 18, 6, 5, 'bBC')
    for i, dx in enumerate((-6, -3, 0, 3, 6)):
        alto = [4, 6, 7, 6, 4][i]; paso = ((i + f) % 2) * 2
        for k in range(alto): pon(g, [(16 + dx + (1 if k > alto - 3 and dx > 0 else 0), 21 + k - paso)], 'B' if k < alto - 1 else 'W')
    for k in range(4): pon(g, [(9 - k, 17 + k // 2)], 'B')   # pulgar
    contorno(g)
    pon(g, [(15, 14), (16, 14), (17, 14), (16, 13)], 'a')   # muñón
    pon(g, [(15, 15), (17, 15)], 'r')
    sombra_suelo(g, 16, 8)
    return g

# ── jefes grandes (lienzo de 48 px; main() cambia N mientras los dibuja) ──
GRANDES_JEFES = {'gargola', 'coloso', 'ojo_abismo'}

def poligono(pts):
    def dentro(x, y):
        x, y, c, j = x + 0.5, y + 0.5, False, len(pts) - 1
        for i in range(len(pts)):
            (xi, yi), (xj, yj) = pts[i], pts[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
            j = i
        return c
    return dentro

def linea(g, x0, y0, x1, y1, c, grosor=1):
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(n + 1):
        x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
        pon(g, [(x + dx, y + dy) for dx in range(-(grosor // 2), grosor - grosor // 2) for dy in range(-(grosor // 2), grosor - grosor // 2)], c)

def gargola(f):
    """gárgola de piedra agazapada que bate las alas (mira a la derecha)"""
    g = lienzo(); bat = [0, -4, -7, -3][f]; cuerpo_y = [0, -1, -2, -1][f]
    ala = poligono([(20, 24 + cuerpo_y), (4, 6 + bat), (8, 14 + bat), (3, 18 + bat), (9, 22 + bat), (5, 28 + bat // 2), (18, 31 + cuerpo_y)])
    sombrear(g, ala, 12, 18, 10, 12, 'aAA')
    forma = lambda x, y: (elipse(23, 33 + cuerpo_y, 10, 9)(x, y) or elipse(31, 21 + cuerpo_y, 7, 6)(x, y) or elipse(19, 42, 4, 4)(x, y)
                          or elipse(29, 42, 4, 4)(x, y) or elipse(36, 34 + cuerpo_y, 3, 6)(x, y))
    sombrear(g, forma, 26, 28, 12, 14, 'bBC')
    linea(g, 14, 38, 8, 42, 'b', 2); linea(g, 8, 42, 5, 39, 'b', 2)   # cola
    linea(g, 28, 16 + cuerpo_y, 25, 10 + cuerpo_y, 'b', 2); linea(g, 33, 16 + cuerpo_y, 35, 10 + cuerpo_y, 'b', 2)   # cuernos
    contorno(g)
    pon(g, [(32, 20 + cuerpo_y), (33, 20 + cuerpo_y), (36, 20 + cuerpo_y)], 'r')   # ojos que arden
    pon(g, [(x, 24 + cuerpo_y) for x in range(32, 38)], 'o'); pon(g, [(33, 24 + cuerpo_y), (35, 24 + cuerpo_y), (37, 24 + cuerpo_y)], 'w')
    pon(g, [(20, 30 + cuerpo_y), (23, 34 + cuerpo_y), (27, 31 + cuerpo_y), (21, 37 + cuerpo_y)], 'o')   # grietas
    pon(g, [(27, 17 + cuerpo_y), (28, 17 + cuerpo_y)], 'L')
    for cx in (17, 21, 27, 31): pon(g, [(cx, 46)], 'W')   # garras
    sombra_suelo(g, 24, 13)
    return g

def coloso(f):
    """coloso de huesos: cráneo sobre un costillar, brazos que se balancean"""
    g = lienzo(); bal = [0, 2, 0, -2][f]; sube = [0, -1, 0, -1][f]
    forma = lambda x, y: (elipse(24, 13 + sube, 9, 8)(x, y) or elipse(24, 31 + sube, 11, 9)(x, y) or elipse(24, 21 + sube, 4, 4)(x, y))
    sombrear(g, forma, 24, 22, 11, 16, 'bBC')
    for x0, y0, x1, y1 in ((14, 25, 8 + bal, 38), (34, 25, 40 - bal, 38)): linea(g, x0, y0 + sube, x1, y1, 'B', 3)   # brazos
    for fx in (8 + bal, 40 - bal): sombrear(g, elipse(fx, 40, 4, 3), fx, 40, 4, 3, 'bBC')   # puños
    for lx in (19, 29): linea(g, lx, 38 + sube, lx + (bal // 2 if lx < 24 else -bal // 2), 46, 'B', 3)   # piernas
    contorno(g)
    for y in range(26 + sube, 38 + sube, 3): pon(g, [(x, y) for x in range(16, 33) if forma(x, y) and abs(x - 24) > 1], 'o')   # entre costillas
    pon(g, [(24, y) for y in range(23 + sube, 39 + sube)], 'C')   # esternón
    for ex in (19, 27): pon(g, [(ex + i, 12 + sube + j) for i in range(3) for j in range(3)], 'o'); pon(g, [(ex + 1, 13 + sube)], 'r')
    pon(g, [(23, 16 + sube), (24, 17 + sube), (25, 16 + sube)], 'o')   # nariz
    pon(g, [(x, 19 + sube) for x in range(19, 30)], 'o'); pon(g, [(x, 19 + sube) for x in range(19, 30, 2)], 'W')   # dientes
    pon(g, [(18, 8 + sube), (19, 7 + sube)], 'L'); pon(g, [(30, 10 + sube), (31, 12 + sube), (16, 30 + sube)], 'a')   # musgo y sangre seca
    sombra_suelo(g, 24, 14)
    return g

def ojo_abismo(f):
    """ojo gigante del abismo con tentáculos que se retuercen"""
    g = lienzo(); fl = [0, -1, -2, -1][f]
    for i, bx in enumerate((14, 19, 24, 29, 34)):   # tentáculos
        x, y = bx, 30 + fl
        for k in range(14):
            x2 = bx + round(2.5 * math.sin(k * 0.6 + f * 1.4 + i))
            pon(g, [(x2, y + k), (x2 + 1, y + k)] if k < 10 else [(x2, y + k)], 'a' if k % 4 else 'A'); 
    sombrear(g, elipse(24, 20 + fl, 14, 13), 24, 20 + fl, 14, 13, 'bBC')
    contorno(g)
    sombrear(g, elipse(27, 20 + fl, 8, 8), 27, 20 + fl, 8, 8, 'WWW')   # el blanco
    sombrear(g, elipse(28, 20 + fl, 5, 5), 28, 20 + fl, 5, 5, 'aAA')   # iris
    mir = [0, 1, 0, -1][f]
    pon(g, [(28 + mir + i, 19 + fl + j) for i in range(2) for j in range(3)], 'o'); pon(g, [(26, 17 + fl)], 'L')
    for vx, vy in ((20, 15), (21, 16), (21, 24), (20, 25), (33, 14), (34, 26)): pon(g, [(vx, vy + fl)], 'r')   # venas
    pon(g, [(x, 10 + fl) for x in range(19, 32)], 'o')   # párpado
    sombra_suelo(g, 24, 10)
    return g

# paletas: tonos (oscuro, medio, claro) del cuerpo + acento + brillo (paleta sombría)
import colorsys
def rampa(medio, paso=0.17):
    """3 tonos desde el medio: la sombra más oscura y algo más saturada, la luz más clara y menos saturada
    (lo que pide PixelHand: saltos de valor parejos y luces que se desaturan hacia la fuente de luz)"""
    r, g, b = (int(medio[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, sat, v = colorsys.rgb_to_hsv(r, g, b)
    hx = lambda hh, ss, vv: '#%02x%02x%02x' % tuple(round(c * 255) for c in colorsys.hsv_to_rgb(hh % 1, max(0, min(1, ss)), max(0, min(1, vv))))
    return [hx(h + 0.01, sat * 1.05, v - paso), hx(h, sat, v), hx(h - 0.02, sat * 0.8, v + paso)]
# (diseño, tono medio del cuerpo, tono medio del acento, brillo): paleta sombría
PAL = {k: (fn, rampa(c), rampa(a)[:2], l) for k, (fn, c, a, l) in {
    'baba': (babosa, '#3f5e26', '#a89a38', '#c8d890'),
    'magma': (babosa, '#9a2410', '#ffb02e', '#ffe2a0'),
    'lodo': (babosa, '#4a2a5e', '#9ab048', '#d8c8e8'),
    'murcielago': (murcielago, '#3a2e48', '#20182a', '#9a8ab0'),
    'cristalino': (murcielago, '#2e6088', '#18405e', '#d8f4ff'),
    'fantasma': (fantasma, '#8a948a', '#5a1a1a', '#e8ece4'),
    'fatuo': (fatuo, '#c03a10', '#5a1006', '#ffe08a'),
    'escarcha': (fatuo, '#3e7ab0', '#14305a', '#ffffff'),
    'ojo': (ojo, '#7a2a3e', '#9a3a2a', '#ffffff'),
    'seta': (seta, '#8a1a20', '#5a4a38', '#d8c8a0'),
    'arana': (arana, '#3a2a32', '#8a6a5a', '#c05050'),
    'cuervo': (cuervo, '#2e2e3c', '#4a4a5a', '#9a9ab0'),
    'larva': (larva, '#a8987a', '#6a5a40', '#ffffff'),
    'abominacion': (abominacion, '#a03a42', '#4a1020', '#ffd0c8'),
    'cabeza': (cabeza, '#a08a72', '#3a2418', '#ffffff'),
    'mano': (mano, '#948070', '#7a1418', '#ffffff'),
    'gargola': (gargola, '#6a6878', '#3e3a4c', '#d8d4e8'),
    'coloso': (coloso, '#b0a48a', '#4a6a2a', '#fff4d8'),
    'ojo_abismo': (ojo_abismo, '#5a2a4a', '#a02a3a', '#ffe8f0'),
}.items()}

def leyenda(nombre):
    _, cuerpo, acento, luz = PAL[nombre]
    return {'b': 'cuerpo.0', 'B': 'cuerpo.1', 'C': 'cuerpo.2', 'a': 'acento.0', 'A': 'acento.1', 'L': 'luz.0',
            'W': 'hueso.1', 'w': 'hueso.0', 'r': 'ojo', 'o': 'tinta', 'h': 'suelo'}

def main():
    ph, sal = sys.argv[1], sys.argv[2]
    trabajo = '/tmp/monstruos_ph'; os.makedirs(trabajo, exist_ok=True)
    pedido = []
    global N
    for nombre, (fn, cuerpo, acento, luz) in PAL.items():
        N = 48 if nombre in GRANDES_JEFES else 32
        cuadros = [[''.join(f) for f in fn(i)] for i in range(4)]
        pedido.append({'id': nombre, 'n': N, 'cuadros': cuadros, 'leyenda': leyenda(nombre),
                       'ramps': {'cuerpo': cuerpo, 'acento': acento, 'luz': [luz], 'hueso': ['#b8ae9a', '#e4dccc']},
                       'single': {'tinta': '#1a1424', 'ojo': '#ff3a3a', 'suelo': '#00000055'}})
    json.dump(pedido, open(f'{trabajo}/pedido.json', 'w'))
    r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'monstruos_ph.cjs'), ph, trabajo], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-3000:])
    salida = json.loads(r.stdout)
    for nombre, pngs in salida.items():
        fr = [Image.open(p).convert('RGBA') for p in pngs]; n = fr[0].width; ox, oy = (64 - n) // 2, 64 - n
        hoja = Image.new('RGBA', (9 * 64, 5 * 64))
        for fila in range(4):
            for c in range(9):
                im = fr[c % 4] if c else fr[0]
                if fila == 1: im = im.transpose(Image.FLIP_LEFT_RIGHT)   # izquierda = espejo (los diseños miran a la derecha)
                hoja.alpha_composite(im, (c * 64 + ox, fila * 64 + oy))
        for c in range(6):   # herido: el primer cuadro más claro
            im = fr[0].copy(); px = im.load()
            for y in range(n):
                for x in range(n):
                    p = px[x, y]
                    if p[3] > 200: px[x, y] = tuple(min(255, v + 70) for v in p[:3]) + (p[3],)
            hoja.alpha_composite(im, (c * 64 + ox, 4 * 64 + oy))
        px = hoja.load()   # la sombra del suelo, semitransparente (PixelHand exporta colores opacos)
        for y in range(hoja.height):
            for x in range(hoja.width):
                p = px[x, y]
                if p[3] and p[:3] == (0, 0, 0): px[x, y] = (0, 0, 0, 70)
        assert hoja.getbbox(), nombre
        hoja.save(f'{sal}/m_{nombre}.png', optimize=True)
    print(len(salida), 'monstruos')

if __name__ == '__main__': main()
