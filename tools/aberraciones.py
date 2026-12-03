#!/usr/bin/env python3
"""Aberraciones de las brechas: monstruos procedurales con semilla (idea de los generadores tipo Deep-Fold, código propio).
Cuerpo simétrico hecho de manchas, ojos, boca con dientes, tentáculos, patas, alas o púas, y un latido entre cuadros.
Reutiliza el dibujo y la tubería de PixelHand de monstruos.py (misma hoja 576x320, mismas reglas de luz y paleta).
Uso: python3 tools/aberraciones.py <carpeta de PixelHand> <salida assets/pj>"""
import math, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import monstruos as M

def li(g, x0, y0, x1, y1, c, gr=1): M.linea(g, round(x0), round(y0), round(x1), round(y1), c, gr)

def aberracion(semilla, manchas=4, ojos=3, boca=True, tentaculos=0, patas=0, alas=False, puas=0, ojo_grande=False, flota=False):
    def fn(f):
        N = M.N; c = N / 2; k = N / 32; R = random.Random(semilla)
        g = M.lienzo(); late = [0, 0.7, 1.2, 0.5][f] * k   # el latido: se hincha y se encoge
        base = N - (5 if flota else 2) * k - ([0, 1, 2, 1][f] * k if flota else 0)
        cuerpo = []
        for i in range(manchas):   # manchas espejadas alrededor del centro
            dx = R.uniform(0, 5) * k if i else 0; dy = R.uniform(-7, 1) * k; rx = R.uniform(5.5, 9) * k + late; ry = R.uniform(5, 8) * k + late * 0.7
            cuerpo.append((c + dx, base - 10 * k + dy, rx, ry)); cuerpo.append((c - dx, base - 10 * k + dy, rx, ry))
        dentro = lambda x, y: any(M.elipse(cx, cy, rx, ry)(x, y) for cx, cy, rx, ry in cuerpo)
        top = min(cy - ry for _, cy, _, ry in cuerpo); bot = max(cy + ry for _, cy, _, ry in cuerpo)
        if alas:   # membranas detrás del cuerpo
            ab = [-3, 0, 3, 0][f] * k
            for s in (1, -1):
                M.sombrear(g, M.poligono([(c, top + 6 * k), (c + s * 15 * k, top - 2 * k + ab), (c + s * 13 * k, top + 9 * k + ab), (c + s * 7 * k, top + 11 * k)]), c + s * 9 * k, top + 4 * k, 6 * k, 5 * k, 'aaA')
        for i in range(patas):   # patas de insecto que se alternan al andar
            yy = bot - 2 * k - i * 3 * k; m = (1 if (i + f) % 2 else -1) * 2 * k
            for s in (1, -1): li(g, c + s * 5 * k, yy, c + s * 11 * k, yy + 3 * k + m, 'a', max(1, int(k))); li(g, c + s * 11 * k, yy + 3 * k + m, c + s * 12 * k, min(N - 1, base), 'a', max(1, int(k)))
        for i in range(tentaculos):   # tentáculos que ondulan
            x0 = c + (i - (tentaculos - 1) / 2) * 4 * k; L = R.uniform(6, 10) * k
            pts = [(x0 + math.sin(t / 2.2 + f * 1.6 + i) * 2 * k, bot - 3 * k + t) for t in range(0, int(L) + 1)]
            for (x1, y1), (x2, y2) in zip(pts, pts[1:]): li(g, x1, y1, x2, y2, 'A' if i % 2 else 'a', max(1, int(1.6 * k)))
        M.sombrear(g, dentro, c, (top + bot) / 2, max(rx for *_, rx, _ in cuerpo) + 2 * k, (bot - top) / 2, 'bBC')
        for i in range(puas):   # púas en el lomo
            a = -math.pi / 2 + (i - (puas - 1) / 2) * 0.45; x0 = c + math.cos(a) * 5 * k; y0 = top + 3 * k
            M.sombrear(g, M.poligono([(x0 - 1.5 * k, y0 + 1 * k), (x0 + 1.5 * k, y0 + 1 * k), (x0 + math.cos(a) * 6 * k, y0 + math.sin(a) * 6 * k)]), x0, y0, 2 * k, 3 * k, 'wWW')
        for i in range(2 + manchas // 2):   # venas que laten bajo la piel
            vx = c + R.uniform(-6, 6) * k; vy = top + (bot - top) * R.uniform(0.45, 0.85); ang = R.uniform(0, 6.28)
            for t in range(int(4 * k)):
                x, y = int(vx + math.cos(ang + t * 0.5) * t * 0.8), int(vy + math.sin(ang + t * 0.4) * t * 0.6)
                if 0 <= x < N and 0 <= y < N and g[y][x] in 'bBC': g[y][x] = 'a' if (t + f) % 3 else 'A'
        M.contorno(g)
        cy0 = top + (bot - top) * 0.38
        if ojo_grande:   # un solo ojo enorme que mira alrededor
            r = 5 * k; M.sombrear(g, M.elipse(c, cy0, r, r), c, cy0, r, r, 'wWW')
            px = c + [-1, 0, 1, 0][f] * 1.5 * k
            for y in range(N):
                for x in range(N):
                    if M.elipse(px, cy0 + k, 2.2 * k, 2.6 * k)(x, y): g[y][x] = 'r'
                    if M.elipse(px, cy0 + k, 1 * k, 1.6 * k)(x, y): g[y][x] = 'o'
        else:
            lug = [(0, 0)] if ojos % 2 else []
            for i in range(ojos // 2): lug += [((3.5 + i * 3.5) * k, (-3 if i % 2 else 0) * k - (2 * k if ojos % 2 else 0))]   # ojos separados, sin pisarse
            for dx, dy in lug:
                for s in ((1, -1) if dx else (1,)):
                    x0, y0 = int(c + s * dx), int(cy0 + dy); parpadea = f == 2 and (dx * 7 + dy) % 3 < 1
                    M.pon(g, [(x0 + a, y0 + b) for a in (-2, -1, 0, 1, 2) for b in (-2, -1, 0, 1, 2) if abs(a) + abs(b) < 4], 'o'); M.pon(g, [(x0 + a, y0 + b) for a in (-1, 0, 1) for b in (-1, 0, 1)], 'o' if parpadea else 'W')
                    if not parpadea: M.pon(g, [(x0, y0), (x0, y0 + 1), (x0 + (1 if s > 0 else -1) * (f % 2), y0)], 'r')
        if boca:   # boca dentada que se abre y cierra
            by = int(cy0 + 4.5 * k); w = int(3.5 * k); ab = [1, 2, 3, 2][f]
            M.pon(g, [(x, by + j) for x in range(int(c - w), int(c + w) + 1) for j in range(ab)], 'o')
            M.pon(g, [(x, by) for x in range(int(c - w), int(c + w) + 1, 2)], 'w')
            if ab > 1: M.pon(g, [(x, by + ab - 1) for x in range(int(c - w) + 1, int(c + w) + 1, 2)], 'w')
        M.pon(g, [(int(c - 4 * k), int(top + 2 * k)), (int(c - 3 * k), int(top + 2 * k)), (int(c - 4 * k), int(top + 3 * k))], 'L')
        M.sombra_suelo(g, c, 7 * k if not flota else 5 * k, N - 1)
        return g
    return fn

# (diseño, cuerpo, acento, brillo). Entraña viva (carne), Vacío estelar (violeta y estrellas) y Colmena carmesí (insectos)
ABERRACIONES = {
    'ab_tumor': (aberracion(11, manchas=5, ojos=5, tentaculos=2), '#9a3a4a', '#c86a5a', '#ffd0c8'),
    'ab_lengua': (aberracion(23, manchas=3, ojos=2, tentaculos=4, puas=0), '#b04a5a', '#e07a8a', '#ffe0e0'),
    'ab_ojos': (aberracion(37, manchas=4, ojo_grande=True, boca=False, tentaculos=3, flota=True), '#7a2a3a', '#a04a3a', '#ffffff'),
    'ab_parpadeo': (aberracion(41, manchas=3, ojos=1, alas=True, flota=True), '#3a2a6a', '#6a4ab0', '#d8c8ff'),
    'ab_estrella': (aberracion(53, manchas=4, ojos=5, puas=5, flota=True, boca=True, tentaculos=2), '#2a3a6a', '#7a5cff', '#ffffff'),
    'ab_vacio': (aberracion(67, manchas=5, ojo_grande=True, tentaculos=5, flota=True), '#1e1840', '#4a3a8a', '#b8a8ff'),
    'ab_zangano': (aberracion(71, manchas=3, ojos=2, alas=True, patas=1, flota=True), '#8a5a10', '#e0a020', '#fff0b0'),
    'ab_obrera': (aberracion(83, manchas=3, ojos=4, patas=3, puas=2), '#6a2a10', '#c06020', '#ffd8a0'),
    'ab_larva': (aberracion(97, manchas=4, ojos=3, boca=True, patas=2), '#c8a060', '#8a5020', '#fff4d0'),
    'ab_nucleo': (aberracion(139, manchas=6, ojos=3, boca=False, puas=6, tentaculos=4), '#5a2a5a', '#ff4a8a', '#ffd0f0'),   # núcleo de la brecha (no se mueve)
    # jefes (48 px)
    'ab_corazon': (aberracion(101, manchas=6, ojos=5, tentaculos=6, puas=3), '#a02a3a', '#e05a5a', '#ffd0d0'),
    'ab_devorador': (aberracion(113, manchas=6, ojo_grande=True, tentaculos=7, alas=True, flota=True), '#22184a', '#7a5cff', '#e0d8ff'),
    'ab_reina': (aberracion(127, manchas=5, ojos=4, alas=True, patas=3, puas=4), '#8a3a10', '#ffb02e', '#fff0c0'),
}
JEFES_AB = {'ab_corazon', 'ab_devorador', 'ab_reina'}

if __name__ == '__main__':
    M.PAL = {k: (fn, M.rampa(c), M.rampa(a)[:2], l) for k, (fn, c, a, l) in ABERRACIONES.items()}
    M.GRANDES_JEFES = set(M.GRANDES_JEFES) | JEFES_AB
    M.main()
