#!/usr/bin/env python3
"""Arma las hojas de personajes y enemigos con las piezas del Universal LPC Spritesheet Character Generator
(github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator), igual que el generador web:
capas por zPos y recolor por paleta. Salida por personaje: una hoja 576x320 (filas 0-3 caminar arriba/izq/abajo/der,
9 cuadros; fila 4 herido, 6 cuadros) y los créditos de cada pieza en CREDITOS-LPC.md (las licencias lo exigen).
Uso: python3 tools/lpc_componer.py <repo del generador> <carpeta de salida> <CREDITOS-LPC.md>"""
import json, os, subprocess, sys
from PIL import Image

# Personajes: (definición, color o {color_1, color_2}). body = tipo de cuerpo del generador.
PJ = {
    'caminante': ('male', [('body/body.json', 'light'), ('head/heads/human/heads_human_male.json', {'color_1': 'light', 'color_2': 'brown'}),
                           ('head/faces/face_neutral.json', {'color_1': 'light', 'color_2': 'brown'}), ('legs/pants/legs_pants.json', 'navy'),
                           ('feet/boots/feet_boots_basic.json', 'brown'), ('torso/armour/torso_armour_leather.json', {'color_1': 'leather', 'color_2': 'steel'}),
                           ('hair/spiky/hair_halfmessy.json', 'chestnut'), ('torso/cape/cape_solid.json', 'red')]),
    'esqueleto': ('male', [('body/special/body_skeleton.json', 'white'), ('head/heads/undead/heads_skeleton.json', None)]),
    'zombi': ('male', [('body/body.json', 'zombie'), ('head/heads/undead/heads_zombie.json', 'zombie'), ('legs/pants/legs_pants.json', 'gray')]),
    'goblin': ('male', [('body/body.json', 'green'), ('head/heads/fantasy/heads_goblin.json', 'green'), ('legs/pants/legs_pants.json', 'brown')]),
    'orco': ('muscular', [('body/body.json', 'dark_green'), ('head/heads/fantasy/heads_orc_male.json', 'dark_green'), ('legs/pants/legs_pants.json', 'walnut'),
                          ('feet/boots/feet_boots_basic.json', 'black')]),
    'lobo': ('male', [('body/body.json', 'fur_grey'), ('head/heads/beast/heads_wolf_male.json', 'fur_grey'), ('legs/pants/legs_pants.json', 'charcoal')]),
    # personajes jugables nuevos
    'maga': ('female', [('body/body.json', 'light'), ('head/heads/human/heads_human_female.json', {'color_1': 'light', 'color_2': 'purple'}),
                        ('head/faces/face_neutral.json', {'color_1': 'light', 'color_2': 'purple'}), ('feet/shoes/feet_shoes_basic.json', 'purple'),
                        ('torso/dresses/dress_sash.json', 'purple'), ('hair/long/hair_long_straight.json', 'platinum'), ('headwear/hats/magic/hat_magic_wizard.json', 'purple')]),
    'caballera': ('female', [('body/body.json', 'amber'), ('head/heads/human/heads_human_female.json', {'color_1': 'amber', 'color_2': 'blue'}),
                             ('head/faces/face_neutral.json', {'color_1': 'amber', 'color_2': 'blue'}), ('legs/legs_armour.json', 'steel'),
                             ('feet/boots/feet_boots_basic.json', 'black'), ('torso/armour/torso_armour_plate.json', 'steel'),
                             ('hair/braids/hair_high_ponytail.json', 'blonde'), ('torso/cape/cape_solid.json', 'blue')]),
    'cazadora': ('female', [('body/body.json', 'olive'), ('head/heads/human/heads_human_female.json', {'color_1': 'olive', 'color_2': 'green'}),
                            ('head/faces/face_neutral.json', {'color_1': 'olive', 'color_2': 'green'}), ('legs/leggings/legs_leggings.json', 'forest'),
                            ('feet/boots/feet_boots_basic.json', 'brown'), ('torso/armour/torso_armour_leather.json', {'color_1': 'walnut', 'color_2': 'bronze'}),
                            ('hair/braids/hair_braid.json', 'redhead'), ('torso/backpack/quiver.json', 'quiver'), ('headwear/coverings/hoods/hat_hood_cloth.json', 'forest')]),
    'nigromante': ('male', [('body/body.json', 'taupe'), ('head/heads/human/heads_human_male.json', {'color_1': 'taupe', 'color_2': 'red'}),
                            ('head/faces/face_neutral.json', {'color_1': 'taupe', 'color_2': 'red'}), ('legs/pants/legs_pants.json', 'black'),
                            ('feet/boots/feet_boots_basic.json', 'black'), ('torso/jacket/torso_jacket_iverness.json', 'black'),
                            ('hair/long/hair_long_messy.json', 'raven'), ('torso/cape/cape_tattered.json', 'purple')]),
    'barbaro': ('muscular', [('body/body.json', 'bronze'), ('head/heads/human/heads_human_male.json', {'color_1': 'bronze', 'color_2': 'gray'}),
                             ('head/faces/face_neutral.json', {'color_1': 'bronze', 'color_2': 'gray'}), ('legs/pants/legs_pants.json', 'brown'),
                             ('feet/boots/feet_boots_basic.json', 'brown'), ('hair/beards/beards_beard.json', 'carrot'), ('hair/bald/hair_longhawk.json', 'carrot'), ('torso/torso_bandages.json', 'white')]),
    'rata': ('male', [('body/body.json', 'fur_grey'), ('head/heads/farm/heads_rat.json', 'fur_grey'), ('legs/pants/legs_pants.json', 'brown')]),
    'jabali': ('muscular', [('body/body.json', 'fur_brown'), ('head/heads/beast/heads_boarman.json', 'fur_brown'), ('legs/pants/legs_pants.json', 'charcoal')]),
    'lagarto': ('male', [('body/body.json', 'green'), ('head/heads/reptile/heads_lizard_male.json', 'green'), ('legs/pants/legs_pants.json', 'tan'),
                         ('torso/armour/torso_armour_leather.json', {'color_1': 'leather', 'color_2': 'bronze'})]),
    'vampiro': ('male', [('body/body.json', 'lavender'), ('head/heads/undead/heads_vampire.json', 'lavender'), ('legs/pants/legs_pants.json', 'black'),
                         ('feet/boots/feet_boots_basic.json', 'black'), ('torso/jacket/torso_jacket_iverness.json', 'black'), ('torso/cape/cape_solid.json', 'maroon')]),
    'frankenstein': ('muscular', [('body/body.json', 'zombie_green'), ('head/heads/undead/heads_frankenstein.json', 'zombie_green'), ('legs/pants/legs_pants.json', 'charcoal'),
                                  ('feet/boots/feet_boots_basic.json', 'black')]),
    'calabaza': ('male', [('body/body.json', 'light'), ('head/heads/undead/heads_jack.json', 'jack'), ('legs/pants/legs_pants.json', 'walnut'),
                          ('torso/torso_bandages.json', 'white')]),
    # jefes de brecha
    'lobo_escarcha': ('muscular', [('body/body.json', 'fur_white'), ('head/heads/beast/heads_wolf_male.json', 'fur_white'), ('legs/pants/legs_pants.json', 'sky'),
                                   ('torso/cape/cape_tattered.json', 'sky')]),
    'rey_lagarto': ('muscular', [('body/body.json', 'blue'), ('head/heads/reptile/heads_lizard_male.json', 'blue'), ('legs/legs_armour.json', 'gold'),
                                 ('torso/armour/torso_armour_plate.json', 'gold'), ('torso/cape/cape_solid.json', 'teal')]),
    'jabali_ancestral': ('muscular', [('body/body.json', 'fur_black'), ('head/heads/beast/heads_boarman.json', 'fur_black'), ('legs/pants/legs_pants.json', 'forest'),
                                      ('torso/armour/torso_armour_leather.json', {'color_1': 'forest', 'color_2': 'gold'}), ('torso/cape/cape_tattered.json', 'green')]),

    # personajes jugables de la v0.9
    'picaro': ('male', [('body/body.json', 'olive'), ('head/heads/human/heads_human_male.json', {'color_1': 'olive', 'color_2': 'gray'}),
                        ('head/faces/face_neutral.json', {'color_1': 'olive', 'color_2': 'gray'}), ('legs/pants/legs_pants.json', 'charcoal'),
                        ('feet/boots/feet_boots_basic.json', 'black'), ('torso/armour/torso_armour_leather.json', {'color_1': 'black', 'color_2': 'iron'}),
                        ('hair/spiky/hair_halfmessy.json', 'raven'), ('torso/cape/cape_tattered.json', 'charcoal'), ('headwear/coverings/hoods/hat_hood_cloth.json', 'charcoal')]),
    'druida': ('female', [('body/body.json', 'bronze'), ('head/heads/human/heads_human_female.json', {'color_1': 'bronze', 'color_2': 'green'}),
                          ('head/faces/face_neutral.json', {'color_1': 'bronze', 'color_2': 'green'}), ('feet/shoes/feet_shoes_basic.json', 'brown'),
                          ('torso/shirts/torso_clothes_robe.json', 'brown'), ('hair/long/hair_long_straight.json', 'ginger'), ('torso/cape/cape_solid.json', 'forest')]),
    'bardo': ('male', [('body/body.json', 'amber'), ('head/heads/human/heads_human_male.json', {'color_1': 'amber', 'color_2': 'blue'}),
                       ('head/faces/face_neutral.json', {'color_1': 'amber', 'color_2': 'blue'}), ('legs/pants/legs_pants.json', 'navy'),
                       ('feet/boots/feet_boots_basic.json', 'brown'), ('torso/shirts/longsleeve/torso_clothes_longsleeve_laced.json', 'maroon'),
                       ('torso/vest/torso_clothes_vest.json', 'yellow'), ('hair/spiky/hair_halfmessy.json', 'blonde'),
                       ('headwear/hats/caps/hat_cap_cavalier.json', 'red'), ('headwear/hats/caps/hat_cap_cavalier_feather.json', 'white')]),

    # minijefe: el Carnicero (capucha de saco, delantal ensangrentado)
    'carnicero': ('male', [('body/body.json', 'taupe'), ('head/heads/human/heads_human_male.json', {'color_1': 'taupe', 'color_2': 'red'}),
                           ('legs/pants/legs_pants.json', 'charcoal'), ('feet/boots/feet_boots_basic.json', 'black'),
                           ('torso/aprons/torso_aprons_apron.json', 'white'), ('headwear/coverings/hoods/hat_hood_sack_cloth.json', 'walnut')]),

    # mercader errante (v0.19): viejo encapuchado con túnica y mochila
    'mercader': ('male', [('body/body.json', 'taupe'), ('head/heads/human/heads_human_male_elderly.json', {'color_1': 'taupe', 'color_2': 'brown'}),
                          ('feet/shoes/feet_shoes_basic.json', 'brown'), ('legs/pants/legs_pants.json', 'brown'), ('torso/shirts/longsleeve/torso_clothes_longsleeve_laced.json', 'brown'), ('torso/vest/torso_clothes_vest.json', 'walnut'),
                          ('hair/beards/beards_beard.json', 'white'), ('torso/backpack/backpack.json', 'leather'), ('headwear/coverings/hoods/hat_hood_cloth.json', 'maroon')]),
    # jefe final del Camposanto (v0.20): el Sepulturero, enorme, con capucha de saco y capa raída
    'sepulturero': ('male', [('body/body.json', 'zombie'), ('head/heads/undead/heads_zombie.json', 'zombie'), ('legs/pants/legs_pants.json', 'black'),
                                 ('feet/boots/feet_boots_basic.json', 'black'), ('torso/aprons/torso_aprons_apron.json', 'charcoal'),
                                 ('headwear/coverings/hoods/hat_hood_sack_cloth.json', 'black'), ('torso/cape/cape_tattered.json', 'black')]),
    # clases de la v0.31 (se desbloquean con misiones)
    'monje': ('male', [('body/body.json', 'bronze'), ('head/heads/human/heads_human_male.json', {'color_1': 'bronze', 'color_2': 'brown'}),
                       ('head/faces/face_neutral.json', {'color_1': 'bronze', 'color_2': 'brown'}), ('legs/pants/legs_pants.json', 'orange'),
                       ('feet/feet_sandals.json', None), ('torso/shirts/sleeveless/torso_clothes_sleeveless.json', 'orange'), ('torso/waist/belt_sash.json', 'black'),
                       ('hair/bald/hair_buzzcut.json', 'black')]),
    'alquimista': ('female', [('body/body.json', 'light'), ('head/heads/human/heads_human_female.json', {'color_1': 'light', 'color_2': 'green'}),
                              ('head/faces/face_neutral.json', {'color_1': 'light', 'color_2': 'green'}), ('feet/shoes/feet_shoes_basic.json', 'brown'),
                              ('torso/shirts/torso_clothes_robe.json', 'brown'), ('torso/waist/belt_mage.json', 'bronze'),
                              ('hair/long/hair_loose.json', 'ginger'), ('torso/backpack/backpack.json', 'leather')]),
    'chaman': ('male', [('body/body.json', 'olive'), ('head/heads/human/heads_human_male.json', {'color_1': 'olive', 'color_2': 'brown'}),
                        ('head/faces/face_neutral.json', {'color_1': 'olive', 'color_2': 'brown'}), ('legs/pants/legs_pants.json', 'brown'),
                        ('feet/feet_sandals.json', None), ('torso/torso_bandages.json', 'white'), ('torso/cape/cape_tattered.json', 'charcoal'),
                        ('torso/waist/belt_loose.json', 'leather'), ('hair/long/hair_long_messy.json', 'raven'), ('headwear/hats/magic/hat_magic_large.json', 'brown')]),
    'inquisidora': ('female', [('body/body.json', 'light'), ('head/heads/human/heads_human_female.json', {'color_1': 'light', 'color_2': 'gray'}),
                               ('head/faces/face_neutral.json', {'color_1': 'light', 'color_2': 'gray'}), ('legs/leggings/legs_leggings.json', 'black'),
                               ('feet/boots/feet_boots_basic.json', 'black'), ('torso/armour/torso_armour_plate.json', 'iron'),
                               ('torso/cape/cape_solid.json', 'red'), ('headwear/coverings/hoods/hat_hood_cloth.json', 'red')]),
    # v0.33: curandero de la brecha (enemigo que cura a los demás): sectaria pálida con túnica y capucha verdes
    'curandero': ('female', [('body/body.json', 'zombie'), ('head/heads/human/heads_human_female.json', {'color_1': 'zombie', 'color_2': 'green'}),
                             ('head/faces/face_neutral.json', {'color_1': 'zombie', 'color_2': 'green'}), ('feet/shoes/feet_shoes_basic.json', 'black'),
                             ('torso/shirts/torso_clothes_robe.json', 'forest_green'), ('headwear/coverings/hoods/hat_hood_cloth.json', 'forest'),
                             ('torso/waist/belt_mage.json', 'gold')]),
    # v0.34: Sanadora (apoyo divino) y su Guardián (esqueleto arquero que la acompaña siempre)
    'sanadora': ('female', [('body/body.json', 'light'), ('head/heads/human/heads_human_female.json', {'color_1': 'light', 'color_2': 'blue'}),
                            ('head/faces/face_neutral.json', {'color_1': 'light', 'color_2': 'blue'}), ('feet/shoes/feet_shoes_basic.json', 'brown'),
                            ('torso/shirts/torso_clothes_robe.json', 'white'), ('torso/waist/belt_mage.json', 'gold'), ('torso/cape/cape_solid.json', 'white'),
                            ('hair/long/hair_long_straight.json', 'blonde'), ('weapons/magic/weapon_magic_crystal.json', 'yellow')]),
    'guardian': ('male', [('body/special/body_skeleton.json', 'white'), ('head/heads/undead/heads_skeleton.json', None),
                          ('torso/cape/cape_tattered.json', 'white'), ('headwear/coverings/hoods/hat_hood_cloth.json', 'white'),
                          ('weapons/ranged/bow/weapon_ranged_bow_recurve.json', 'light')]),
    'minotauro': ('muscular', [('body/body.json', 'fur_brown'), ('head/heads/beast/heads_minotaur.json', 'fur_brown'), ('legs/pants/legs_pants.json', 'maroon')]),
    'troll': ('muscular', [('body/body.json', 'pale_green'), ('head/heads/fantasy/heads_troll.json', 'pale_green'), ('legs/pants/legs_pants.json', 'brown')]),
    'caballero': ('male', [('body/body.json', 'black'), ('head/heads/human/heads_human_male.json', {'color_1': 'black', 'color_2': 'red'}),
                           ('legs/pants/legs_pants.json', 'black'), ('feet/boots/feet_boots_basic.json', 'black'),
                           ('torso/armour/torso_armour_plate.json', 'iron'), ('headwear/helmets/helmets/hat_helmet_barbuta.json', 'iron'),
                           ('torso/cape/cape_solid.json', 'black')]),
    'liche': ('male', [('body/special/body_skeleton.json', 'white'), ('head/heads/undead/heads_skeleton.json', None),
                       ('torso/cape/cape_solid.json', 'purple'), ('headwear/hats/magic/hat_magic_wizard.json', 'purple')]),
}
# Trajes: el mismo personaje con otros colores (se compran con oro). Cada traje cambia colores por nombre.
TRAJES = {
    'caminante': [{'navy': 'black', 'red': 'black', 'chestnut': 'platinum'}, {'navy': 'forest', 'red': 'forest', 'chestnut': 'carrot', 'steel': 'gold'}],
    'maga': [{'purple': 'red', 'platinum': 'raven'}, {'purple': 'teal', 'platinum': 'pink'}],
    'caballera': [{'steel': 'gold', 'blue': 'red', 'blonde': 'raven'}, {'steel': 'iron', 'blue': 'black', 'blonde': 'white'}],
    'cazadora': [{'forest': 'black', 'redhead': 'platinum'}, {'forest': 'sky', 'redhead': 'blue', 'walnut': 'white'}],
    'nigromante': [{'purple': 'red', 'raven': 'white'}, {'purple': 'green', 'raven': 'platinum'}],
    'barbaro': [{'carrot': 'black', 'brown': 'charcoal'}, {'carrot': 'white', 'brown': 'maroon'}],
    'picaro': [{'charcoal': 'maroon', 'raven': 'red'}, {'charcoal': 'forest', 'raven': 'blonde'}],
    'druida': [{'forest': 'maroon', 'ginger': 'white'}, {'forest': 'sky', 'ginger': 'green'}],
    'bardo': [{'maroon': 'purple', 'red': 'blue', 'yellow': 'white', 'blonde': 'chestnut'}, {'maroon': 'forest', 'red': 'brown', 'yellow': 'tan', 'blonde': 'raven'}],
}
def con_traje(items, cambios):
    def c(v):
        if isinstance(v, dict): return {k: cambios.get(x, x) for k, x in v.items()}
        return cambios.get(v, v) if isinstance(v, str) else v
    # el color de la piel no cambia (la primera pieza es el cuerpo)
    return [items[0]] + [(d, v if d.startswith('head/') else c(v)) for d, v in items[1:]]   # ni la cabeza ni los ojos
# trajes de los personajes secretos (v0.23): el Liche y el Carnicero cambian colores; Osario se viste
TRAJES['monje'] = [{'orange': 'white', 'black': 'red'}, {'orange': 'navy', 'black': 'white'}]
TRAJES['alquimista'] = [{'brown': 'purple', 'ginger': 'platinum'}, {'brown': 'black', 'ginger': 'raven'}]
TRAJES['chaman'] = [{'charcoal': 'maroon', 'raven': 'white'}, {'charcoal': 'forest', 'raven': 'ginger'}]
TRAJES['inquisidora'] = [{'red': 'black', 'iron': 'gold'}, {'red': 'white', 'iron': 'steel'}]
TRAJES['sanadora'] = [{'white': 'blue', 'blonde': 'raven'}, {'white': 'purple', 'blonde': 'white'}]
TRAJES['liche'] = [{'purple': 'red'}, {'purple': 'green'}]
TRAJES['carnicero'] = [{'white': 'maroon', 'walnut': 'black'}, {'white': 'black', 'walnut': 'charcoal', 'charcoal': 'navy'}]
PJ['esqueleto_t1'] = ('male', PJ['esqueleto'][1] + [('torso/cape/cape_tattered.json', 'maroon'), ('headwear/coverings/hoods/hat_hood_cloth.json', 'black')])
PJ['esqueleto_t2'] = ('male', PJ['esqueleto'][1] + [('torso/armour/torso_armour_plate.json', 'iron'), ('headwear/helmets/helmets/hat_helmet_barbuta.json', 'iron')])
for _pj, _ts in TRAJES.items():
    for _i, _c in enumerate(_ts, 1): PJ[f'{_pj}_t{_i}'] = (PJ[_pj][0], con_traje(PJ[_pj][1], _c))

# Tono macabro: manchas de sangre sobre el cuerpo (solo donde hay píxeles), fijas por cuadro
SANGRIENTOS = {'carnicero': 22, 'minotauro': 12, 'troll': 10, 'jabali_ancestral': 10, 'lobo_escarcha': 8, 'orco': 8, 'lobo': 6,
               'jabali': 6, 'zombi': 8, 'frankenstein': 8, 'vampiro': 6, 'caballero': 8, 'rey_lagarto': 6}
def ensangrentar(hoja, n, semilla):
    import random
    px = hoja.load(); r = random.Random(semilla)
    rojos = [(110, 8, 14, 255), (140, 14, 20, 255), (78, 4, 10, 255)]
    puntos = [(r.randint(20, 44), r.randint(26, 60), r.randint(1, 3)) for _ in range(n)]
    for fila in range(5):
        for col in range(9):
            for x0, y0, t in puntos:
                for dx in range(-t, t + 1):
                    for dy in range(-t, t + 2):
                        if abs(dx) + abs(dy) > t + (1 if dy > 0 else 0): continue
                        x, y = col * 64 + x0 + dx, fila * 64 + y0 + dy
                        if 0 <= x < hoja.width and 0 <= y < hoja.height and px[x, y][3] > 200:
                            px[x, y] = rojos[(x0 + y0 + dx * 3 + dy) % 3]
    return hoja

ANIMS = [('walk', 4, 9), ('hurt', 1, 6)]
W = 64


def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


class Gen:
    def __init__(self, raiz):
        self.r = raiz
        self.pal = {}

    def paleta(self, material, nombre):
        """'green' → paleta por defecto del material; 'ulpc.green' / 'body.ulpc' → explícita."""
        meta = json.load(open(f'{self.r}/palette_definitions/{material}/meta_{material}.json'))
        fuente, clave = (nombre.split('.', 1) if '.' in nombre else (None, nombre))
        for f in ([fuente] if fuente else []) + [meta.get('default', 'ulpc'), 'ulpc', 'lpcr']:
            p = f'{self.r}/palette_definitions/{material}/{material}_{f}.json'
            if os.path.exists(p):
                d = self.pal.setdefault(p, json.load(open(p)))
                if clave in d: return d[clave]
        raise KeyError(f'{material}: sin color {nombre}')

    def base(self, rec):
        meta = json.load(open(f'{self.r}/palette_definitions/{rec["material"]}/meta_{rec["material"]}.json'))
        return self.paleta(rec['material'], rec.get('base') or meta['base'])

    def bajar(self, rutas):   # el clon es parcial: trae solo los PNG que hacen falta
        faltan = [p for p in rutas if not os.path.exists(f'{self.r}/{p}')]
        if faltan: subprocess.run(['git', '-C', self.r, 'checkout', '-q', 'HEAD', '--'] + faltan, check=True, stderr=subprocess.DEVNULL)

    def capas(self, body, items, lista):
        out = []
        for defi, color in items:
            d = json.load(open(f'{self.r}/sheet_definitions/{defi}'))
            for k in sorted(k for k in d if k.startswith('layer_')):
                L = d[k]
                ruta = (L.get(body) or L.get('male')).replace('${head}', 'female' if body == 'female' else 'male')
                out.append((L['zPos'], ruta, d, color))
        rutas = []
        for _, ruta, d, color in out:
            for a, _, _ in ANIMS:
                v, var = f'spritesheets/{ruta}{a}.png', f'spritesheets/{ruta}{a}/{color}.png'
                if d.get('variants') and isinstance(color, str) and var in lista: rutas.append(var)   # variante de color: su propio PNG
                elif v in lista: rutas.append(v)
        self.bajar(rutas)
        return sorted(out, key=lambda c: c[0])

    def recolor(self, im, d, color):
        rec = d.get('recolors')
        if not rec or color is None or d.get('variants'): return im
        pares = [(rec, color)] if 'material' in rec else [(rec[k], color.get(k) if isinstance(color, dict) else color) for k in sorted(rec) if k.startswith('color_')]
        mapa = {}
        for r, c in pares:
            if c is None: continue
            for a, b in zip(self.base(r), self.paleta(r['material'], c)): mapa.setdefault(hexrgb(a), hexrgb(b))
        if not mapa: return im
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                p = px[x, y]
                if p[3] and p[:3] in mapa: px[x, y] = mapa[p[:3]] + (p[3],)
        return im

    def hoja(self, body, items, lista):
        capas = self.capas(body, items, lista)
        hoja = Image.new('RGBA', (9 * W, 5 * W))
        y0 = 0
        for a, filas, n in ANIMS:
            for _, ruta, d, color in capas:
                f = f'{self.r}/spritesheets/{ruta}{a}.png'
                if d.get('variants') and isinstance(color, str) and os.path.exists(f'{self.r}/spritesheets/{ruta}{a}/{color}.png'):
                    f = f'{self.r}/spritesheets/{ruta}{a}/{color}.png'
                if not os.path.exists(f): continue
                im = self.recolor(Image.open(f).convert('RGBA'), d, color).crop((0, 0, n * W, filas * W))
                hoja.alpha_composite(im, (0, y0))
            y0 += filas * W
        return hoja, [json.load(open(f'{self.r}/sheet_definitions/{d}')) for d, _ in items]


if __name__ == '__main__':
    raiz, sal, cred = sys.argv[1:4]
    os.makedirs(sal, exist_ok=True)
    lista = set(subprocess.run(['git', '-C', raiz, 'ls-tree', '-r', '--name-only', 'HEAD', 'spritesheets'], capture_output=True, text=True).stdout.split())
    g, creditos = Gen(raiz), {}
    for nombre, (body, items) in PJ.items():
        hoja, defs = g.hoja(body, items, lista)
        if nombre in SANGRIENTOS: hoja = ensangrentar(hoja, SANGRIENTOS[nombre], nombre)
        assert hoja.getbbox(), nombre + ' salió vacío'   # autocomprobación
        hoja.save(f'{sal}/{nombre}.png', optimize=True)
        for d in defs:
            for c in d.get('credits', []): creditos[c['file']] = c
    with open(cred, 'w') as f:
        f.write('# Créditos de los sprites LPC\n\nPersonajes y enemigos armados con piezas del Universal LPC Spritesheet Character Generator\n'
                '(https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator). Licencias por pieza abajo;\n'
                'las hojas derivadas se comparten bajo CC-BY-SA 4.0 / GPL 3.0, como piden.\n\n')
        for k in sorted(creditos):
            c = creditos[k]
            f.write(f'- **{k}** — {", ".join(c.get("authors", []))}. Licencias: {", ".join(c.get("licenses", []))}. {" ".join(c.get("urls", []))}\n')
    print(len(PJ), 'hojas,', len(creditos), 'créditos')
