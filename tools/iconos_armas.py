#!/usr/bin/env python3
"""Iconos propios (32 px) de las 10 armas de la v0.15, dibujados con las mismas herramientas que los monstruos
(tools/monstruos.py: formas con luz de arriba a la izquierda, contorno de 1 px, rampas de 3 tonos) y pasados por
PixelHand (github.com/SirLichDevCraft/PixelHand, MIT), que valida la paleta y exporta el PNG.
Uso: python3 tools/iconos_armas.py <carpeta de PixelHand> <assets/iconos>"""
import json, math, os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from monstruos import lienzo, sombrear, contorno, pon, elipse, poligono, linea, rampa

def frasco(g, agua):
    sombrear(g, lambda x, y: elipse(16, 20, 9, 9)(x, y) or (13 <= x <= 18 and 6 <= y <= 12), 16, 18, 9, 11, 'bBC')
    sombrear(g, lambda x, y: elipse(16, 21, 7, 7)(x, y) and y >= 18, 16, 21, 7, 5, agua)
    sombrear(g, lambda x, y: 12 <= x <= 19 and 4 <= y <= 6, 15, 5, 4, 2, 'wWW')   # corcho

def agua_bendita():
    g = lienzo(); frasco(g, 'aAA'); contorno(g)
    pon(g, [(16, y) for y in range(15, 25)] + [(x, 18) for x in range(13, 20)], 'W'); pon(g, [(12, 15), (12, 16), (13, 14)], 'L')
    return g

def latigo():
    g = lienzo()
    pts = [(6 + 22 * t + 3 * math.sin(t * 9), 26 - 18 * t + 5 * math.sin(t * 6)) for t in [i / 40 for i in range(41)]]
    for i in range(len(pts) - 1): linea(g, round(pts[i][0]), round(pts[i][1]), round(pts[i + 1][0]), round(pts[i + 1][1]), 'B' if i % 6 else 'C', 2 if i < 28 else 1)
    linea(g, 3, 29, 7, 25, 'W', 3)   # mango
    contorno(g); pon(g, [(28, 7), (29, 6)], 'a')
    return g

def hacha():
    g = lienzo()
    linea(g, 7, 28, 22, 7, 'W', 3)
    sombrear(g, poligono([(16, 5), (28, 3), (30, 14), (23, 18), (19, 11)]), 24, 9, 7, 8, 'bBC')
    contorno(g); pon(g, [(27, 5), (28, 7), (29, 9)], 'L'); pon(g, [(24, 15), (22, 16)], 'a')   # sangre en el filo
    return g

def cruz():
    g = lienzo()
    sombrear(g, lambda x, y: (13 <= x <= 18 and 3 <= y <= 29) or (6 <= x <= 25 and 9 <= y <= 14), 16, 14, 10, 13, 'bBC')
    contorno(g); pon(g, [(15, 11), (16, 12), (15, 12), (16, 11)], 'a'); pon(g, [(14, 5), (14, 6), (8, 11)], 'L')
    return g

def grimorio():
    g = lienzo()
    sombrear(g, lambda x, y: 6 <= x <= 25 and 5 <= y <= 27, 15, 14, 10, 12, 'bBC')
    pon(g, [(x, y) for x in range(22, 26) for y in range(6, 27)], 'W')   # hojas
    contorno(g)
    for a in range(5):   # pentáculo de acento
        t = a * 2 * math.pi / 5 - math.pi / 2; t2 = (a + 2) * 2 * math.pi / 5 - math.pi / 2
        linea(g, round(14 + 6 * math.cos(t)), round(16 + 6 * math.sin(t)), round(14 + 6 * math.cos(t2)), round(16 + 6 * math.sin(t2)), 'A')
    pon(g, [(14, 16)], 'r')
    return g

def relampago():
    g = lienzo()
    sombrear(g, poligono([(19, 2), (8, 17), (15, 17), (11, 30), (25, 12), (17, 12), (22, 2)]), 16, 14, 8, 14, 'bBC')
    contorno(g); pon(g, [(18, 4), (17, 6), (16, 8)], 'L')
    return g

def drenar():
    g = lienzo()
    for cx in (10, 21):
        sombrear(g, poligono([(cx - 4, 4), (cx + 4, 4), (cx + 1, 22), (cx, 24)]), cx, 10, 4, 10, 'wWW')
    contorno(g)
    sombrear(g, lambda x, y: elipse(16, 26, 3, 3)(x, y) or (y >= 21 and abs(x - 16) <= (y - 21) * 0.7), 16, 25, 3, 4, 'aAA')   # gota
    pon(g, [(15, 25)], 'L')
    return g

def granada():
    g = lienzo(); frasco(g, 'aAA'); contorno(g)
    for i, (x, y) in enumerate([(18, 3), (19, 2), (20, 1), (21, 2)]): pon(g, [(x, y)], 'r' if i % 2 else 'L')   # mecha encendida
    pon(g, [(13, 20), (18, 23), (15, 24)], 'C'); pon(g, [(12, 16), (12, 17)], 'L')
    return g

def espinas():
    g = lienzo()
    for bx, h in ((8, 14), (16, 22), (24, 16)):
        sombrear(g, poligono([(bx - 5, 28), (bx + 5, 28), (bx, 28 - h)]), bx, 22, 5, h / 2, 'bBC')
    contorno(g)
    pon(g, [(16, 7), (16, 8), (8, 15), (24, 13)], 'a')   # puntas ensangrentadas
    pon(g, [(x, 29) for x in range(3, 30)], 'o')
    return g

def haz():
    g = lienzo()
    sombrear(g, lambda x, y: elipse(13, 12, 9, 9)(x, y) and not elipse(17, 9, 8, 8)(x, y), 13, 12, 9, 9, 'bBC')   # luna
    for i in range(14): pon(g, [(14 + i, 18 + i), (15 + i, 18 + i), (14 + i, 19 + i)], 'A' if i % 3 else 'a')   # rayo
    contorno(g); pon(g, [(7, 9), (7, 10), (8, 8)], 'L')
    return g

# v0.26: armas de clase
def martillo():
    g = lienzo(); linea(g, 6, 28, 18, 14, 'W', 3)
    sombrear(g, poligono([(14, 6), (26, 2), (30, 12), (18, 16)]), 22, 9, 8, 7, 'bBC')
    contorno(g); pon(g, [(22, 7), (23, 8), (24, 9)], 'L'); pon(g, [(5, 29), (6, 30)], 'a')
    return g

def cuerno():
    g = lienzo()
    sombrear(g, lambda x, y: elipse(14, 20, 11, 8)(x, y) and not elipse(10, 26, 9, 7)(x, y) and x > 3, 14, 18, 11, 8, 'bBC')
    sombrear(g, elipse(25, 14, 4, 6), 25, 14, 4, 6, 'wWW')   # boca del cuerno
    contorno(g)
    for i, (x, y) in enumerate([(29, 6), (30, 9), (31, 13)]): pon(g, [(x, y)], 'a')   # ondas del rugido
    return g

def lluvia():
    g = lienzo()
    for bx, by in ((6, 4), (14, 9), (22, 3)):
        linea(g, bx, by, bx + 7, by + 16, 'W', 1)
        sombrear(g, poligono([(bx + 5, by + 15), (bx + 10, by + 15), (bx + 8, by + 21)]), bx + 8, by + 17, 3, 3, 'bBC')
        pon(g, [(bx - 1, by - 1), (bx + 1, by - 1)], 'a')   # plumas
    contorno(g)
    return g

def calavera():
    g = lienzo()
    sombrear(g, lambda x, y: elipse(16, 13, 10, 10)(x, y) or (10 <= x <= 22 and 20 <= y <= 26), 16, 15, 10, 12, 'wWW')
    contorno(g)
    for ex in (11, 18): pon(g, [(ex + i, 12 + j) for i in range(3) for j in range(4)], 'o'); pon(g, [(ex + 1, 13)], 'a')
    pon(g, [(15, 18), (16, 17), (17, 18)], 'o'); pon(g, [(x, 24) for x in range(11, 22)], 'o'); pon(g, [(x, 24) for x in range(12, 22, 2)], 'W')
    pon(g, [(27, 6), (28, 9), (29, 12)], 'A')   # aullido
    return g

def avispa():
    g = lienzo()
    sombrear(g, lambda x, y: elipse(17, 18, 9, 6)(x, y), 17, 18, 9, 6, 'bBC')
    for x in (13, 17, 21): pon(g, [(x, y) for y in range(12, 25)], 'o')   # rayas
    sombrear(g, elipse(7, 16, 4, 4), 7, 16, 4, 4, 'bBC')
    sombrear(g, lambda x, y: elipse(14, 8, 5, 4)(x, y) or elipse(21, 8, 5, 4)(x, y), 17, 8, 8, 4, 'wWW')   # alas
    contorno(g); pon(g, [(27, 18), (28, 18), (29, 19)], 'a'); pon(g, [(6, 15)], 'r')
    return g

def nota():
    g = lienzo()
    sombrear(g, elipse(10, 24, 6, 5), 10, 24, 6, 5, 'bBC'); sombrear(g, elipse(23, 21, 6, 5), 23, 21, 6, 5, 'bBC')
    pon(g, [(15, y) for y in range(5, 24)] + [(16, y) for y in range(5, 24)] + [(28, y) for y in range(3, 21)] + [(29, y) for y in range(3, 21)], 'B')
    linea(g, 15, 5, 29, 3, 'B', 3)
    contorno(g); pon(g, [(20, 10), (22, 12), (21, 14), (23, 16)], 'A')   # chispa
    return g

def humo():
    g = lienzo()
    sombrear(g, elipse(14, 21, 9, 9), 14, 21, 9, 9, 'bBC')
    sombrear(g, lambda x, y: elipse(23, 9, 6, 5)(x, y) or elipse(27, 5, 4, 3)(x, y), 24, 7, 6, 5, 'aAA')   # humo
    contorno(g); linea(g, 18, 13, 21, 10, 'W', 1); pon(g, [(9, 17), (10, 16)], 'L')
    return g

def copo():
    g = lienzo()
    for k in range(6):
        t = k * math.pi / 3; linea(g, 16, 16, round(16 + 13 * math.cos(t)), round(16 + 13 * math.sin(t)), 'B', 2)
        linea(g, round(16 + 8 * math.cos(t)), round(16 + 8 * math.sin(t)), round(16 + 11 * math.cos(t + 0.5)), round(16 + 11 * math.sin(t + 0.5)), 'C', 1)
    contorno(g); pon(g, [(16, 16), (15, 16), (16, 15)], 'L')
    return g

# v0.28: más armas de clase
def espada(g, x0, y0, x1, y1):
    linea(g, x0, y0, x1, y1, 'C', 3); linea(g, x0, y0, x1, y1, 'B', 1)
def estocada():
    g = lienzo(); espada(g, 6, 26, 26, 6); linea(g, 6, 21, 11, 26, 'a', 2); linea(g, 3, 29, 6, 26, 'W', 2)
    for i in range(3): pon(g, [(28 - i, 3 + i)], 'L')
    contorno(g); return g
def filo():
    g = lienzo(); espada(g, 5, 27, 27, 5); espada(g, 5, 5, 27, 27); contorno(g); pon(g, [(16, 16)], 'a'); return g
def corte():
    g = lienzo()
    sombrear(g, lambda x, y: elipse(14, 16, 12, 13)(x, y) and not elipse(9, 16, 11, 13)(x, y), 16, 16, 10, 13, 'bBC')
    contorno(g); pon(g, [(26, 10), (28, 16), (26, 22)], 'L'); return g
def escudo_ic():
    g = lienzo()
    sombrear(g, poligono([(16, 3), (28, 7), (26, 19), (16, 29), (6, 19), (4, 7)]), 16, 14, 12, 13, 'bBC')
    contorno(g); pon(g, [(15, y) for y in range(8, 23)] + [(16, y) for y in range(8, 23)] + [(x, 13) for x in range(10, 22)] + [(x, 14) for x in range(10, 22)], 'A'); return g
def aura_ic():
    g = lienzo()
    sombrear(g, lambda x, y: elipse(16, 16, 13, 13)(x, y) and not elipse(16, 16, 9, 9)(x, y), 16, 16, 13, 13, 'aAA')
    sombrear(g, elipse(16, 16, 5, 5), 16, 16, 5, 5, 'bBC'); contorno(g); pon(g, [(16, 5), (16, 27), (5, 16), (27, 16)], 'L'); return g
def embestida_ic():
    g = lienzo()
    sombrear(g, poligono([(4, 10), (20, 6), (28, 16), (20, 26), (4, 22)]), 16, 16, 12, 10, 'bBC')
    for y in (8, 16, 24): linea(g, 1, y, 6, y, 'a', 1)
    contorno(g); pon(g, [(22, 12), (23, 13)], 'L'); return g
def flecha_ex():
    g = lienzo(); linea(g, 4, 28, 20, 12, 'W', 2); pon(g, [(3, 27), (5, 29), (2, 29)], 'a')
    sombrear(g, elipse(24, 9, 6, 6), 24, 9, 6, 6, 'bBC'); contorno(g)
    for x, y in ((28, 2), (30, 6), (31, 10), (25, 1)): pon(g, [(x, y)], 'A'); return g
def perforante():
    g = lienzo(); linea(g, 2, 16, 29, 16, 'W', 2)
    sombrear(g, poligono([(24, 11), (31, 16), (24, 21)]), 27, 16, 3, 4, 'bBC'); pon(g, [(2, 13), (4, 13), (2, 19), (4, 19)], 'a')
    for x in (10, 16): pon(g, [(x, 11), (x, 21)], 'A')
    contorno(g); return g
def halcon_ic():
    g = lienzo()
    sombrear(g, poligono([(2, 14), (14, 10), (16, 4), (19, 11), (30, 13), (19, 17), (17, 27), (14, 18)]), 16, 14, 12, 10, 'bBC')
    pon(g, [(21, 12)], 'r'); pon(g, [(23, 13), (24, 14)], 'a'); contorno(g); return g
def sismico():
    g = lienzo()
    sombrear(g, lambda x, y: y >= 20 and y <= 28, 16, 24, 14, 4, 'bBC')
    for x0, h in ((6, 10), (14, 16), 22 and (22, 12)): sombrear(g, poligono([(x0 - 4, 21), (x0 + 4, 21), (x0, 21 - h)]), x0, 16, 4, h / 2, 'aAA')
    contorno(g); pon(g, [(9, 24), (16, 26), (24, 23)], 'o'); return g
def balada_ic():
    g = lienzo()
    sombrear(g, poligono([(8, 4), (12, 4), (24, 12), (24, 28), (8, 28)]), 15, 16, 8, 12, 'bBC')
    for x in (12, 15, 18, 21): linea(g, x, 6, x, 26, 'W', 1)
    contorno(g); pon(g, [(27, 6), (28, 7), (26, 8)], 'a'); return g
def nota_ic():
    g = lienzo()
    sombrear(g, elipse(11, 23, 6, 5), 11, 23, 6, 5, 'bBC'); pon(g, [(16, y) for y in range(4, 23)] + [(17, y) for y in range(4, 23)], 'B')
    linea(g, 17, 4, 25, 10, 'B', 2); contorno(g); pon(g, [(22, 18), (24, 16), (26, 18), (28, 16)], 'A'); return g
def tambor_ic():
    g = lienzo()
    sombrear(g, lambda x, y: (6 <= x <= 26 and 12 <= y <= 26) or elipse(16, 12, 10, 4)(x, y), 16, 18, 10, 9, 'bBC')
    sombrear(g, elipse(16, 12, 9, 3), 16, 12, 9, 3, 'wWW')
    for x in range(7, 26, 4): linea(g, x, 14, x + 2, 25, 'a', 1)
    linea(g, 22, 2, 18, 9, 'W', 2); contorno(g); return g

# v0.31: habilidades propias de las clases nuevas
def puno():
    g = lienzo()
    sombrear(g, lambda x, y: (8 <= x <= 24 and 8 <= y <= 22) or elipse(10, 24, 5, 4)(x, y), 16, 15, 9, 9, 'bBC')
    contorno(g)
    for y in (12, 16, 20): pon(g, [(x, y) for x in range(9, 24)], 'b')   # dedos
    pon(g, [(x, 26) for x in range(12, 22)] + [(x, 27) for x in range(12, 22)], 'a')   # vendas
    for i in range(3): pon(g, [(27 + i, 6 + i * 4)], 'L')
    return g
def frasco_verde():
    g = lienzo(); frasco(g, 'aAA'); contorno(g); pon(g, [(13, 22), (17, 20), (15, 24)], 'L')
    for x, y in ((19, 3), (21, 1), (16, 2)): pon(g, [(x, y)], 'A')   # vapor
    return g
def totem_ic():
    g = lienzo()
    sombrear(g, lambda x, y: 11 <= x <= 20 and 5 <= y <= 30, 15, 17, 5, 13, 'bBC')
    sombrear(g, lambda x, y: (5 <= x <= 10 or 21 <= x <= 26) and 7 <= y <= 10, 16, 8, 11, 2, 'aAA')   # alas
    contorno(g); pon(g, [(13, 11), (14, 11), (17, 11), (18, 11)], 'o'); pon(g, [(x, 15) for x in range(13, 19)], 'o'); pon(g, [(x, 20) for x in range(11, 21)], 'r')
    for i in range(3): pon(g, [(15 + (i % 2), 1 + i)], 'L')   # chispa
    return g
def ballesta_ic():
    g = lienzo()
    linea(g, 4, 16, 27, 16, 'W', 3)   # cuerpo
    sombrear(g, lambda x, y: elipse(22, 16, 4, 13)(x, y) and not elipse(25, 16, 4, 12)(x, y), 21, 16, 3, 12, 'bBC')   # arco
    linea(g, 20, 4, 20, 28, 'w', 1)   # cuerda
    contorno(g); pon(g, [(28, 15), (29, 16), (28, 17)], 'a'); pon(g, [(30, 16)], 'A')   # punta en llamas
    return g

# v0.32: pasivos exclusivos
def rosa():
    g = lienzo()
    sombrear(g, poligono([(16, 2), (19, 13), (30, 16), (19, 19), (16, 30), (13, 19), (2, 16), (13, 13)]), 16, 16, 12, 12, 'bBC')
    contorno(g); sombrear(g, elipse(16, 16, 3, 3), 16, 16, 3, 3, 'aAA'); pon(g, [(16, 4), (16, 5)], 'L'); return g
def cristal():
    g = lienzo(); sombrear(g, poligono([(16, 2), (24, 10), (21, 28), (11, 28), (8, 10)]), 16, 15, 8, 13, 'bBC')
    contorno(g); linea(g, 16, 3, 16, 27, 'C', 1); pon(g, [(12, 9), (13, 8)], 'L'); return g
def juramento_ic():
    g = lienzo(); sombrear(g, lambda x, y: 6 <= x <= 25 and 4 <= y <= 26, 15, 15, 10, 11, 'wWW')
    for y in (9, 13, 17): linea(g, 9, y, 22, y, 'b', 1)
    sombrear(g, elipse(20, 24, 5, 5), 20, 24, 5, 5, 'aAA'); contorno(g); return g
def ojo_ic():
    g = lienzo(); sombrear(g, lambda x, y: elipse(16, 16, 13, 7)(x, y), 16, 16, 13, 7, 'wWW')
    sombrear(g, elipse(16, 16, 5, 5), 16, 16, 5, 5, 'bBC'); contorno(g); pon(g, [(16, 16), (15, 16)], 'o'); pon(g, [(14, 14)], 'L'); return g
def filacteria_ic():
    g = lienzo(); sombrear(g, lambda x, y: 8 <= x <= 23 and 10 <= y <= 26, 15, 18, 8, 8, 'bBC')
    sombrear(g, poligono([(16, 2), (21, 9), (16, 14), (11, 9)]), 16, 8, 5, 6, 'aAA'); contorno(g); pon(g, [(15, 18), (16, 18), (15, 20), (16, 20)], 'L'); return g
def gota():
    g = lienzo(); sombrear(g, lambda x, y: elipse(16, 21, 9, 9)(x, y) or (y >= 5 and y < 16 and abs(x - 16) <= (y - 4) * 0.75), 16, 17, 9, 12, 'bBC')
    contorno(g); pon(g, [(12, 18), (12, 19), (13, 17)], 'L'); return g
def mascara():
    g = lienzo(); sombrear(g, lambda x, y: elipse(16, 15, 12, 9)(x, y) and y < 21, 16, 15, 12, 9, 'bBC')
    for ex in (10, 19): pon(g, [(ex + i, 13 + j) for i in range(4) for j in range(2)], 'o')
    contorno(g); linea(g, 22, 22, 29, 29, 'W', 2); return g
def raices_ic():
    g = lienzo(); sombrear(g, lambda x, y: 13 <= x <= 18 and 3 <= y <= 18, 15, 10, 3, 8, 'bBC')
    for x0, x1 in ((15, 5), (16, 27), (15, 11), (16, 21)): linea(g, x0, 18, x1, 28, 'B', 2)
    contorno(g); sombrear(g, elipse(16, 5, 6, 3), 16, 5, 6, 3, 'aAA'); return g
def laud():
    g = lienzo(); sombrear(g, elipse(12, 21, 8, 8), 12, 21, 8, 8, 'bBC'); linea(g, 16, 17, 27, 5, 'B', 3)
    contorno(g); sombrear(g, elipse(12, 21, 3, 3), 12, 21, 3, 3, 'oo' + 'o')
    for i in range(3): linea(g, 9 + i, 22, 25 + i, 6, 'W', 1)
    return g
def chi_ic():
    g = lienzo(); sombrear(g, elipse(16, 16, 12, 12), 16, 16, 12, 12, 'aAA')
    sombrear(g, lambda x, y: elipse(16, 16, 12, 12)(x, y) and (x > 16 if not elipse(16, 10, 6, 6)(x, y) else False) or elipse(16, 22, 6, 6)(x, y) and not elipse(16, 10, 6, 6)(x, y), 18, 16, 6, 12, 'bBC')
    contorno(g); pon(g, [(16, 10)], 'b'); pon(g, [(16, 22)], 'A'); return g
def piedra():
    g = lienzo(); sombrear(g, poligono([(16, 4), (26, 10), (27, 22), (16, 29), (5, 22), (6, 10)]), 16, 16, 11, 12, 'bBC')
    contorno(g); linea(g, 16, 5, 16, 28, 'C', 1); linea(g, 6, 11, 26, 21, 'a', 1); pon(g, [(11, 9), (12, 8)], 'L'); return g
def lobo_ic():
    g = lienzo(); sombrear(g, poligono([(4, 6), (10, 12), (16, 10), (22, 12), (28, 6), (26, 18), (20, 26), (12, 26), (6, 18)]), 16, 16, 12, 11, 'bBC')
    contorno(g); pon(g, [(11, 16), (12, 16), (20, 16), (21, 16)], 'A'); pon(g, [(15, 22), (16, 22), (17, 22)], 'o'); return g
def sello():
    g = lienzo(); sombrear(g, elipse(16, 17, 11, 11), 16, 17, 11, 11, 'bBC'); contorno(g)
    pon(g, [(16, y) for y in range(11, 24)] + [(x, 15) for x in range(11, 22)], 'A'); return g
def hueso():
    g = lienzo(); linea(g, 8, 24, 24, 8, 'W', 4)
    for cx, cy in ((7, 22), (10, 26), (22, 6), (26, 10)): sombrear(g, elipse(cx, cy, 3, 3), cx, cy, 3, 3, 'wWW')
    contorno(g); return g
def alma():
    g = lienzo(); sombrear(g, lambda x, y: elipse(16, 20, 8, 8)(x, y) or (y >= 4 and y < 16 and abs(x - 16 - (y - 10) * 0.3) <= (y - 3) * 0.55), 16, 16, 8, 12, 'aAA')
    contorno(g); pon(g, [(13, 19), (19, 19)], 'o'); pon(g, [(16, 23)], 'o'); return g
def gancho_ic():
    g = lienzo(); linea(g, 16, 2, 16, 14, 'W', 2)
    sombrear(g, lambda x, y: elipse(16, 21, 8, 8)(x, y) and not elipse(16, 21, 5, 5)(x, y) and not (x > 16 and y < 21), 16, 21, 8, 8, 'bBC')
    sombrear(g, poligono([(8, 19), (8, 13), (11, 17)]), 9, 16, 2, 3, 'bBC'); contorno(g); pon(g, [(13, 27), (11, 25)], 'a'); return g

def bendicion_ic():   # mano abierta bajo una estrella de luz
    g = lienzo(); sombrear(g, elipse(16, 10, 6, 6), 16, 10, 6, 6, 'aAL')
    for x0, y0, x1, y1 in [(16, 1, 16, 4), (16, 16, 16, 19), (7, 10, 10, 10), (22, 10, 25, 10), (10, 4, 12, 6), (22, 4, 20, 6)]: linea(g, x0, y0, x1, y1, 'L')
    sombrear(g, poligono([(6, 22), (26, 22), (23, 29), (9, 29)]), 16, 25, 10, 4, 'bBC'); contorno(g); return g
def vinculo_ic():    # dos anillos entrelazados de luz
    g = lienzo()
    for cx in (12, 20): sombrear(g, lambda x, y, cx=cx: elipse(cx, 16, 8, 8)(x, y) and not elipse(cx, 16, 5, 5)(x, y), cx, 16, 8, 8, 'bBC')
    contorno(g); pon(g, [(16, 9), (16, 23), (9, 12)], 'L'); return g
def guardian_ic():   # calavera con arco detrás
    g = lienzo()
    for t in range(-10, 11): pon(g, [(int(26 - 0.06 * t * t), 16 + t)], 'a')
    linea(g, 24, 6, 24, 26, 'L')
    sombrear(g, elipse(14, 14, 8, 8), 14, 14, 8, 8, 'WWw'); sombrear(g, poligono([(9, 19), (19, 19), (18, 25), (10, 25)]), 14, 22, 5, 3, 'WWw')
    contorno(g); pon(g, [(11, 14), (12, 14), (16, 14), (17, 14), (14, 18), (12, 23), (14, 23), (16, 23)], 'o'); return g

def carcaj_ic():   # carcaj de cuero con plumas
    g = lienzo(); sombrear(g, poligono([(10, 10), (20, 8), (23, 28), (13, 30)]), 16, 19, 6, 10, 'bBC')
    for x0 in (12, 16, 20): linea(g, x0, 10, x0 - 2, 2, 'W'); pon(g, [(x0 - 3, 2), (x0 - 1, 2), (x0 - 2, 1)], 'a')
    contorno(g); linea(g, 11, 14, 21, 12, 'a'); return g
def caliz_ic():    # cáliz dorado con sangre
    g = lienzo(); sombrear(g, poligono([(7, 5), (25, 5), (21, 15), (11, 15)]), 16, 10, 9, 5, 'bBC')
    linea(g, 16, 15, 16, 24, 'B', 2); sombrear(g, elipse(16, 26, 7, 2.5), 16, 26, 7, 3, 'bBC'); contorno(g)
    for x in range(9, 24): pon(g, [(x, 6)], 'a')
    pon(g, [(13, 7), (13, 8), (19, 7)], 'a'); pon(g, [(9, 8), (10, 9)], 'L'); return g
def piedra_ic():   # piedra de afilar y hoja con chispa
    g = lienzo(); sombrear(g, poligono([(4, 20), (22, 16), (26, 22), (8, 27)]), 15, 21, 10, 4, 'bBC')
    sombrear(g, poligono([(12, 4), (16, 2), (20, 16), (17, 17)]), 16, 10, 4, 7, 'WWw'); contorno(g)
    pon(g, [(22, 12), (24, 10), (23, 14), (25, 13)], 'L'); return g
def herradura_ic():   # herradura dorada
    g = lienzo(); sombrear(g, lambda x, y: elipse(16, 14, 11, 11)(x, y) and not elipse(16, 14, 6.5, 6.5)(x, y) and not (abs(x - 16) < 6 and y > 17), 16, 14, 11, 11, 'bBC'); contorno(g)
    for x, y in [(7, 12), (25, 12), (9, 20), (23, 20), (12, 5), (20, 5)]: pon(g, [(x, y)], 'o')
    pon(g, [(9, 7), (10, 6)], 'L'); return g
def sello_ic():    # sello de lacre con calavera
    g = lienzo(); sombrear(g, elipse(16, 16, 12, 12), 16, 16, 12, 12, 'aAA'); contorno(g)
    sombrear(g, elipse(16, 14, 5, 5), 16, 14, 5, 5, 'WWw'); pon(g, [(14, 14), (18, 14), (15, 19), (17, 19), (16, 19)], 'o'); pon(g, [(9, 9), (10, 8)], 'L'); return g
def espinas_ic():  # coraza con púas
    g = lienzo(); sombrear(g, poligono([(8, 6), (24, 6), (26, 20), (16, 29), (6, 20)]), 16, 16, 10, 11, 'bBC')
    for x, y, dx, dy in [(6, 10, -4, -2), (26, 10, 4, -2), (5, 18, -4, 1), (27, 18, 4, 1), (16, 29, 0, 3), (11, 6, -1, -4), (21, 6, 1, -4)]:
        sombrear(g, poligono([(x - 1, y - 1), (x + 1, y + 1), (x + dx, y + dy)]), x, y, 3, 3, 'WWw')
    contorno(g); linea(g, 16, 8, 16, 26, 'a'); return g
def talisman_ic():   # talismán con burbuja de barrera
    g = lienzo(); sombrear(g, lambda x, y: elipse(16, 16, 13, 13)(x, y) and not elipse(16, 16, 11, 11)(x, y), 16, 16, 13, 13, 'aAL')
    sombrear(g, poligono([(16, 8), (22, 16), (16, 24), (10, 16)]), 16, 16, 6, 8, 'bBC'); contorno(g); pon(g, [(15, 11), (14, 13)], 'L'); return g

def rebote_ic():   # proyectil que rebota en zigzag entre dos golpes
    g = lienzo()
    for (x0, y0, x1, y1) in [(3, 26, 12, 8), (12, 8, 21, 24), (21, 24, 28, 6)]: linea(g, x0, y0, x1, y1, 'a', 2)
    for cx, cy in [(12, 8), (21, 24)]: sombrear(g, elipse(cx, cy, 3.5, 3.5), cx, cy, 4, 4, 'WWw')
    sombrear(g, elipse(27, 6, 3, 3), 27, 6, 3, 3, 'bBC'); contorno(g); pon(g, [(11, 7), (20, 23)], 'L'); return g

# nombre: (diseño, cuerpo, acento, brillo)
ICONOS = {
    'w-agua': (agua_bendita, '#8a96a8', '#3a88d8', '#ffffff'),
    'w-latigo': (latigo, '#9a2430', '#e04a4a', '#ffd0c8'),
    'w-hacha': (hacha, '#8a9098', '#a01818', '#ffffff'),
    'w-cruz': (cruz, '#b8bcc8', '#c02030', '#ffffff'),
    'w-grimorio': (grimorio, '#5a2a6a', '#e0b040', '#ffe8b0'),
    'w-rayo': (relampago, '#e0b828', '#3a6ac0', '#fff8c8'),
    'w-colmillos': (drenar, '#7a6a8a', '#b01828', '#ffd0d0'),
    'w-granada': (granada, '#7a8a6a', '#58b030', '#fff0a0'),
    'w-espinas': (espinas, '#6a6470', '#b01828', '#e8e0f0'),
    'w-haz': (haz, '#c8c4e0', '#8a7ae8', '#ffffff'),
    'w-martillo': (martillo, '#c8a848', '#ffe890', '#ffffff'),
    'w-cuerno': (cuerno, '#a08868', '#c04020', '#fff0d0'),
    'w-lluvia': (lluvia, '#8a9098', '#c03030', '#ffffff'),
    'w-calavera': (calavera, '#b8ae9a', '#9a3ad8', '#ffffff'),
    'w-avispa': (avispa, '#d8a828', '#58b030', '#ffffff'),
    'w-acorde': (nota, '#4a6ac8', '#ffe040', '#ffffff'),
    'w-humo': (humo, '#3a3a48', '#78a860', '#e0e0f0'),
    'w-nova': (copo, '#7ab8e8', '#ffffff', '#ffffff'),
    'w-estocada': (estocada, '#b8c0d0', '#7a4a2a', '#ffffff'),
    'w-filo': (filo, '#b8c0d0', '#c03030', '#ffffff'),
    'w-corte': (corte, '#9fd8e8', '#ffffff', '#ffffff'),
    'w-escudo': (escudo_ic, '#a8b0c8', '#e0b030', '#ffffff'),
    'w-aura': (aura_ic, '#e8c860', '#fff0a0', '#ffffff'),
    'w-embestida': (embestida_ic, '#8a6a4a', '#e0c890', '#fff0d0'),
    'w-flecha-ex': (flecha_ex, '#c04020', '#ffb030', '#ffe0a0'),
    'w-perforante': (perforante, '#8a9098', '#e0d0a0', '#ffffff'),
    'w-halcon': (halcon_ic, '#8a6a40', '#e0b030', '#f0e0c0'),
    'w-sismico': (sismico, '#6a5a48', '#a08868', '#e0d0b0'),
    'w-balada': (balada_ic, '#b08850', '#58a0e0', '#fff0c0'),
    'w-nota': (nota_ic, '#7a5ae0', '#ffe040', '#ffffff'),
    'w-tambor': (tambor_ic, '#a04030', '#e0c070', '#fff0d0'),
    'w-puno': (puno, '#c88a5a', '#e8e0d0', '#ffffff'),
    'w-acido': (frasco_verde, '#8a96a8', '#58c030', '#ffffff'),
    'w-totem': (totem_ic, '#8a6040', '#58a0e0', '#9fe8ff'),
    'w-ballesta': (ballesta_ic, '#7a5230', '#ff7a2a', '#ffe0a0'),
    'x-rosa': (rosa, '#c8c4b8', '#3a88d8', '#ffffff'),
    'x-cristal': (cristal, '#5a9ae8', '#ffffff', '#e8f4ff'),
    'x-juramento': (juramento_ic, '#8a7050', '#c02030', '#ffffff'),
    'x-ojo': (ojo_ic, '#c8a040', '#ffffff', '#ffffff'),
    'x-filacteria': (filacteria_ic, '#5a4a6a', '#40e0a0', '#e0fff0'),
    'x-sed': (gota, '#b01828', '#ff6a6a', '#ffd0d0'),
    'x-sombra': (mascara, '#3a3448', '#8a6aa0', '#c8c0e0'),
    'x-raices': (raices_ic, '#6a4a2a', '#58b030', '#c8f0a0'),
    'x-laud': (laud, '#b08850', '#e0d0a0', '#fff0c0'),
    'x-chi': (chi_ic, '#2a2a38', '#f0e8d8', '#ffffff'),
    'x-piedra': (piedra, '#c02040', '#ffd040', '#ffd0e0'),
    'x-lobo': (lobo_ic, '#7ab8e8', '#ffffff', '#e8f8ff'),
    'x-sello': (sello, '#b02020', '#ffd84a', '#ffd0c0'),
    'x-hueso': (hueso, '#b8ae9a', '#ffffff', '#ffffff'),
    'x-alma': (alma, '#7a3ad8', '#c090ff', '#f0e0ff'),
    'x-gancho': (gancho_ic, '#8a8a98', '#a01818', '#ffffff'),
    'o-rebote': (rebote_ic, '#c8a040', '#8ad8ff', '#ffffff'),
    'o-carcaj': (carcaj_ic, '#7a4a28', '#c84a2a', '#ffe0b0'),
    'o-caliz': (caliz_ic, '#c89a30', '#a01828', '#fff4c0'),
    'o-piedra': (piedra_ic, '#6a6a78', '#4a4a58', '#ffffff'),
    'o-herradura': (herradura_ic, '#d8a830', '#6a4a10', '#fff4c0'),
    'o-sello': (sello_ic, '#8a2020', '#a82828', '#ffd8c8'),
    'o-espinas': (espinas_ic, '#6a5a48', '#3a2a18', '#e8e0cc'),
    'o-talisman': (talisman_ic, '#2a6aa0', '#8ad8ff', '#ffffff'),
    'w-bendicion': (bendicion_ic, '#e8c890', '#ffd84a', '#fff8d0'),
    'x-vinculo': (vinculo_ic, '#d8a830', '#ffe27a', '#ffffff'),
    'x-guardian': (guardian_ic, '#8a6a40', '#a0784a', '#e8e0cc'),
}

def main():
    ph, sal = sys.argv[1], sys.argv[2]
    trabajo = '/tmp/iconos_ph'; os.makedirs(trabajo, exist_ok=True)
    leyenda = {'b': 'cuerpo.0', 'B': 'cuerpo.1', 'C': 'cuerpo.2', 'a': 'acento.0', 'A': 'acento.1', 'L': 'luz.0',
               'W': 'hueso.1', 'w': 'hueso.0', 'r': 'ojo', 'o': 'tinta', 'h': 'suelo'}
    pedido = [{'id': n.replace('-', '_'), 'n': 32, 'cuadros': [[''.join(f) for f in fn()]], 'leyenda': leyenda,
               'ramps': {'cuerpo': rampa(c), 'acento': rampa(a)[:2], 'luz': [l], 'hueso': ['#b8ae9a', '#e4dccc']},
               'single': {'tinta': '#1a1424', 'ojo': '#ff3a3a', 'suelo': '#00000055'}} for n, (fn, c, a, l) in ICONOS.items()]
    json.dump(pedido, open(f'{trabajo}/pedido.json', 'w'))
    r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'monstruos_ph.cjs'), ph, trabajo], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-3000:])
    for nombre, pngs in json.loads(r.stdout).items():
        shutil.copy(pngs[0], os.path.join(sal, nombre.replace('_', '-') + '.png'))
    print(len(ICONOS), 'iconos')

if __name__ == '__main__': main()
