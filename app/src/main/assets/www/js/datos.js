'use strict';
// ─── Datos del juego: elementos, habilidades, objetos, reliquias, sinergias, evoluciones, enemigos, jefes y mundos ───
// Todo lo que se balancea está aquí; la lógica (juego.js) no tiene números sueltos de contenido.

// Cada elemento le pone un efecto a cada golpe (lo aplica juego.js → efectoElemento)
const ELEMENTOS = {
  fuego:  { nombre: 'Fuego',  color: '#ff7a2e', efecto: 'Quema: daño por segundo' },
  hielo:  { nombre: 'Hielo',  color: '#7fd8ff', efecto: 'Ralentiza' },
  rayo:   { nombre: 'Rayo',   color: '#c79bff', efecto: 'Salta a otro enemigo' },
  veneno: { nombre: 'Veneno', color: '#8be04e', efecto: 'Veneno que se acumula' },
  sombra: { nombre: 'Sombra', color: '#9a5cff', efecto: 'Roba vida' },
  luz:    { nombre: 'Luz',    color: '#ffe27a', efecto: '+Crítico y más daño a jefes' },
  roca:   { nombre: 'Roca',   color: '#c9a36b', efecto: 'Aturde y empuja' },
  viento: { nombre: 'Viento', color: '#bff5e0', efecto: 'Empuja lejos' },
  agua:   { nombre: 'Agua',   color: '#4aa3ff', efecto: 'Ralentiza y cura un poco' },
};

// Habilidades: tipo de ataque + números por nivel (1..5). Al 5 pueden evolucionar en una brecha.
// tipo: proyectil (al más cercano), orbita (giran alrededor), aura (daño alrededor), cadena (salta), pilar (bajo enemigos al azar),
//       lanza (línea hacia donde caminas), buscador (persiguen), ola (cono hacia donde caminas)
const HABILIDADES = {
  bola_fuego: { nombre: 'Bola de fuego', elem: 'fuego', tipo: 'proyectil', desc: 'Dispara al enemigo más cercano y explota.',
    dano: [14, 18, 24, 30, 38], cd: [1.1, 1.0, 0.9, 0.8, 0.7], n: [1, 1, 2, 2, 3], vel: 260, radio: 34 },
  esquirla: { nombre: 'Esquirla de hielo', elem: 'hielo', tipo: 'proyectil', desc: 'Atraviesa enemigos y los ralentiza.',
    dano: [10, 13, 16, 20, 25], cd: [0.9, 0.85, 0.75, 0.7, 0.6], n: [1, 2, 2, 3, 3], vel: 340, perfora: 3 },
  cadena: { nombre: 'Cadena de rayos', elem: 'rayo', tipo: 'cadena', desc: 'Cae sobre un enemigo y salta a los de al lado.',
    dano: [16, 20, 26, 32, 40], cd: [1.4, 1.3, 1.2, 1.05, 0.9], n: [2, 3, 3, 4, 5] },
  nube: { nombre: 'Nube tóxica', elem: 'veneno', tipo: 'aura', desc: 'Daña todo lo que te rodea.',
    dano: [5, 7, 9, 11, 14], cd: [0.5, 0.5, 0.45, 0.45, 0.4], radio: [60, 68, 76, 86, 96] },
  cuchillas: { nombre: 'Cuchillas de viento', elem: 'viento', tipo: 'orbita', desc: 'Giran a tu alrededor.',
    dano: [9, 11, 14, 17, 21], cd: [0.35, 0.35, 0.3, 0.3, 0.25], n: [2, 3, 3, 4, 5], radio: 58 },
  pilar: { nombre: 'Pilar de roca', elem: 'roca', tipo: 'pilar', desc: 'Brota bajo los enemigos y los aturde.',
    dano: [20, 26, 33, 41, 50], cd: [2.0, 1.85, 1.7, 1.5, 1.3], n: [1, 2, 2, 3, 4], radio: 36 },
  lanza: { nombre: 'Lanza de luz', elem: 'luz', tipo: 'lanza', desc: 'Atraviesa en línea hacia donde caminas.',
    dano: [18, 23, 29, 36, 45], cd: [1.5, 1.4, 1.25, 1.1, 0.95], largo: [160, 180, 200, 230, 260] },
  murcielagos: { nombre: 'Murciélagos de sombra', elem: 'sombra', tipo: 'buscador', desc: 'Persiguen enemigos y te curan.',
    dano: [11, 14, 17, 21, 26], cd: [1.6, 1.5, 1.35, 1.2, 1.05], n: [1, 2, 2, 3, 4], vel: 190 },
  ola: { nombre: 'Ola', elem: 'agua', tipo: 'ola', desc: 'Barre en cono hacia donde caminas.',
    dano: [12, 15, 19, 24, 30], cd: [1.8, 1.7, 1.55, 1.4, 1.2], radio: [90, 100, 112, 124, 140] },
};

// Objetos normales (al subir de nivel). Valor por nivel 1..5.
const OBJETOS = {
  fuerza:   { nombre: 'Guantelete', desc: '+daño', val: 0.1, txt: v => `+${Math.round(v * 100)}% daño` },
  prisa:    { nombre: 'Reloj de arena', desc: '-recarga', val: 0.07, txt: v => `-${Math.round(v * 100)}% recarga` },
  alcance:  { nombre: 'Tomo grande', desc: '+área', val: 0.1, txt: v => `+${Math.round(v * 100)}% área` },
  botas:    { nombre: 'Botas aladas', desc: '+velocidad', val: 0.08, txt: v => `+${Math.round(v * 100)}% velocidad` },
  corazon:  { nombre: 'Corazón de roble', desc: '+vida y regeneración', val: 20, txt: v => `+${v} vida, +${(v / 40).toFixed(1)}/s` },
  iman:     { nombre: 'Imán', desc: '+alcance para recoger', val: 0.3, txt: v => `+${Math.round(v * 100)}% recoger` },
  suerte:   { nombre: 'Trébol', desc: '+crítico', val: 0.05, txt: v => `+${Math.round(v * 100)}% crítico` },
  armadura: { nombre: 'Escudo', desc: '-daño recibido', val: 1, txt: v => `-${v} daño recibido` },
};
const MAX_NIVEL = 5, MAX_HAB = 6, MAX_OBJ = 6;

// Evoluciones (VS): habilidad al nivel 5 + su objeto → se ofrece al vencer a un jefe de brecha
const EVOLUCIONES = {
  bola_fuego: { obj: 'fuerza', nombre: 'Meteoro', desc: 'Bolas enormes que dejan el suelo ardiendo.', mult: 1.8, extra: { radio: 2, n: 1 } },
  esquirla: { obj: 'prisa', nombre: 'Ventisca', desc: 'Lluvia de esquirlas que congela.', mult: 1.6, extra: { n: 3, perfora: 6 } },
  cadena: { obj: 'suerte', nombre: 'Juicio del trueno', desc: 'Rayos que saltan sin fin entre enemigos.', mult: 1.7, extra: { n: 4 } },
  nube: { obj: 'corazon', nombre: 'Pantano', desc: 'Aura enorme que te cura al dañar.', mult: 1.7, extra: { radio: 1.6 } },
  cuchillas: { obj: 'alcance', nombre: 'Huracán', desc: 'Cuchillas que abarcan el doble y no paran.', mult: 1.8, extra: { n: 2, radio: 1.5 } },
  pilar: { obj: 'armadura', nombre: 'Terremoto', desc: 'Pilares por toda la pantalla.', mult: 1.7, extra: { n: 3 } },
  lanza: { obj: 'iman', nombre: 'Lanza solar', desc: 'Rayo de luz en cruz.', mult: 1.8, extra: { cruz: true } },
  murcielagos: { obj: 'botas', nombre: 'Enjambre', desc: 'Una nube de murciélagos que te cura.', mult: 1.6, extra: { n: 3 } },
  ola: { obj: 'alcance', nombre: 'Maremoto', desc: 'Ola en círculo completo.', mult: 1.8, extra: { circulo: true } },
};

// Sinergias: dos habilidades se funden (se ganan en las brechas). Cada golpe de una aplica el elemento de la otra,
// las dos pegan +30% y cada pocos segundos sale el ataque combinado (nombre propio según la pareja).
const SINERGIAS = {
  'fuego+viento': 'Tornado ígneo', 'fuego+hielo': 'Vapor hirviente', 'fuego+rayo': 'Plasma', 'fuego+veneno': 'Humo negro',
  'fuego+sombra': 'Llama infernal', 'fuego+luz': 'Sol naciente', 'fuego+roca': 'Magma', 'fuego+agua': 'Géiser',
  'hielo+rayo': 'Tormenta helada', 'hielo+veneno': 'Escarcha podrida', 'hielo+sombra': 'Invierno eterno', 'hielo+luz': 'Aurora',
  'hielo+roca': 'Glaciar', 'hielo+viento': 'Ventisca', 'hielo+agua': 'Granizo', 'rayo+veneno': 'Neurotoxina',
  'rayo+sombra': 'Rayo negro', 'rayo+luz': 'Juicio', 'rayo+roca': 'Imán terrestre', 'rayo+viento': 'Tempestad', 'rayo+agua': 'Electrocución',
  'veneno+sombra': 'Plaga', 'veneno+luz': 'Purga', 'veneno+roca': 'Ácido', 'veneno+viento': 'Miasma', 'veneno+agua': 'Ciénaga',
  'sombra+luz': 'Eclipse', 'sombra+roca': 'Obsidiana', 'sombra+viento': 'Espectros', 'sombra+agua': 'Abismo',
  'luz+roca': 'Cristal', 'luz+viento': 'Halo', 'luz+agua': 'Arcoíris', 'roca+viento': 'Tormenta de arena', 'roca+agua': 'Lodo',
  'viento+agua': 'Tifón',
};
const nombreSinergia = (a, b) => SINERGIAS[a + '+' + b] || SINERGIAS[b + '+' + a] || 'Fusión';

// Reliquias: objetos especiales, solo salen de las brechas
const RELIQUIAS = {
  corazon_brecha: { nombre: 'Corazón de brecha', desc: 'Revives una vez con media vida.', icono: '❤' },
  ojo_vacio: { nombre: 'Ojo del vacío', desc: '+1 proyectil, cuchilla, rayo y murciélago.', icono: '◉' },
  reloj_roto: { nombre: 'Reloj roto', desc: '-20% recarga de todo.', icono: '⌛' },
  caliz: { nombre: 'Cáliz de sangre', desc: '5% de curarte 3 al matar.', icono: '⚱' },
  corona: { nombre: 'Corona del errante', desc: '+50% experiencia.', icono: '♛' },
  prisma: { nombre: 'Prisma', desc: 'Cada golpe aplica además un elemento al azar.', icono: '◆' },
  espejo: { nombre: 'Espejo', desc: 'Devuelve el 50% del daño que recibes.', icono: '◇' },
  ancla: { nombre: 'Ancla', desc: 'Empujas a los enemigos que te tocan.', icono: '⚓' },
  lupa: { nombre: 'Ojo de halcón', desc: '+15% crítico y críticos x2.5.', icono: '✦' },
};

// Personajes jugables (hoja LPC en assets/pj, tools/lpc_componer.py): pasiva = bonos que se suman a los de la partida
const PERSONAJES = {
  caminante: { nombre: 'Caminante', desc: 'Equilibrado. +15% de experiencia.', vida: 100, bon: { xp: 0.15 } },
  maga: { nombre: 'Maga', desc: '+20% área y -10% recarga, pero solo 85 de vida.', vida: 85, bon: { area: 0.2, cd: 0.1 } },
  caballera: { nombre: 'Caballera', desc: '130 de vida y -2 de daño recibido, pero 8% más lenta.', vida: 130, armadura: 2, bon: { vel: -0.08 } },
  cazadora: { nombre: 'Cazadora', desc: '+12% crítico y +10% velocidad.', vida: 95, bon: { crit: 0.12, vel: 0.1 } },
  nigromante: { nombre: 'Nigromante', desc: 'Cada 20 enemigos derrotados te curas 8 de vida y ganas +1% de daño (hasta +40%).', vida: 95, bon: {} },
  barbaro: { nombre: 'Bárbaro', desc: '+25% daño y 120 de vida, pero -10% área.', vida: 120, bon: { dano: 0.25, area: -0.1 } },
};

// Enemigos (hoja LPC en assets/pj). vida/daño/vel base; el tiempo los hace más fuertes
const ENEMIGOS = {
  zombi:     { hoja: 'zombi', vida: 18, dano: 6, vel: 38, xp: 1, radio: 13 },
  esqueleto: { hoja: 'esqueleto', vida: 24, dano: 8, vel: 52, xp: 2, radio: 13 },
  goblin:    { hoja: 'goblin', vida: 16, dano: 7, vel: 74, xp: 2, radio: 12 },
  lobo:      { hoja: 'lobo', vida: 40, dano: 10, vel: 66, xp: 3, radio: 14 },
  orco:      { hoja: 'orco', vida: 85, dano: 14, vel: 42, xp: 5, radio: 16 },
};
// Oleadas por minuto: [enemigo, peso]
const OLEADAS = [
  [['zombi', 1]],
  [['zombi', 3], ['esqueleto', 1]],
  [['zombi', 2], ['esqueleto', 2], ['goblin', 1]],
  [['esqueleto', 2], ['goblin', 2], ['lobo', 1]],
  [['goblin', 2], ['lobo', 2], ['orco', 1]],
  [['esqueleto', 2], ['lobo', 2], ['orco', 1]],
  [['lobo', 2], ['orco', 2], ['goblin', 1]],
];

// Jefes de brecha: patrones = cargar (embiste), anillo (disparos en círculo), invocar (llama esbirros), saltar (cae sobre ti)
const JEFES = {
  minotauro: { nombre: 'Minotauro', hoja: 'minotauro', vida: 900, dano: 22, vel: 60, escala: 1.6, patrones: ['cargar', 'saltar'], elem: 'roca' },
  troll: { nombre: 'Troll del pantano', hoja: 'troll', vida: 1300, dano: 26, vel: 45, escala: 1.7, patrones: ['saltar', 'anillo'], elem: 'veneno' },
  liche: { nombre: 'Liche', hoja: 'liche', vida: 1100, dano: 20, vel: 50, escala: 1.4, patrones: ['anillo', 'invocar'], elem: 'sombra', esbirro: 'esqueleto' },
  caballero: { nombre: 'Caballero sin nombre', hoja: 'caballero', vida: 1700, dano: 30, vel: 64, escala: 1.5, patrones: ['cargar', 'anillo', 'invocar'], elem: 'sombra', esbirro: 'orco' },
};

// Mundos de las brechas (medieval por fuera, cada brecha abre otro mundo)
const MUNDOS = {
  pradera: { nombre: 'Pradera de Valdren', suelo: ['#4f7a3a', '#5a8742', '#476e34'], detalle: '#6c9a4c', props: 'bosque' },
  volcan: { nombre: 'Brecha: Fragua del volcán', suelo: ['#3a2220', '#4a2a24', '#2e1a18'], detalle: '#ff6a2a', props: 'rocas', jefe: 'minotauro' },
  pantano: { nombre: 'Brecha: Pantano podrido', suelo: ['#2f3d2a', '#38492f', '#283523'], detalle: '#8be04e', props: 'charcos', jefe: 'troll' },
  cripta: { nombre: 'Brecha: Cementerio de los ecos', suelo: ['#2a3240', '#323b4c', '#242b37'], detalle: '#7fd8ff', props: 'lapidas', jefe: 'liche' },
  ruinas: { nombre: 'Brecha: Ruinas del desierto eterno', suelo: ['#25223a', '#2d2946', '#1f1c31'], detalle: '#c79bff', props: 'columnas', jefe: 'caballero' },
};
const ORDEN_BRECHAS = ['volcan', 'pantano', 'cripta', 'ruinas'];

const AJUSTES_PARTIDA = { duracion: 15 * 60, cadaBrecha: 150, brechaAbierta: 45, jefeFinal: 'caballero' };
