'use strict';
let J = null;   // partida en curso (aquí, en el primer script, para que exista desde el arranque)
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
    dano: [19, 25, 31, 39, 48], cd: [1.6, 1.5, 1.35, 1.2, 1.05], n: [1, 2, 2, 3, 4], vel: 190 },   // v0.21 +40% y v0.26 +30% (seguía floja)
  ola: { nombre: 'Ola', elem: 'agua', tipo: 'ola', desc: 'Barre en cono hacia donde caminas.',
    dano: [12, 15, 19, 24, 30], cd: [1.8, 1.7, 1.55, 1.4, 1.2], radio: [90, 100, 112, 124, 140] },
  // habilidades propias: cada personaje nace con la suya y solo él puede subirla
  tajo: { nombre: 'Tajo errante', elem: 'viento', tipo: 'tajo', propia: 'caminante', desc: 'Un tajo en arco hacia el enemigo más cercano.',
    dano: [20, 24, 29, 35, 43], cd: [0.75, 0.7, 0.65, 0.6, 0.52], radio: [70, 75, 80, 87, 96] },
  meteoro: { nombre: 'Meteorito arcano', elem: 'fuego', tipo: 'meteoro', propia: 'maga', desc: 'Estrellas caen sobre los enemigos y explotan.',
    dano: [24, 30, 37, 46, 57], cd: [1.2, 1.1, 1.0, 0.9, 0.8], n: [1, 2, 2, 3, 3], radio: 46 },
  escudo: { nombre: 'Escudo sagrado', elem: 'luz', tipo: 'escudo', propia: 'caballera', desc: 'Estallido de luz que empuja y te da un bloqueo contra el siguiente golpe.',
    dano: [18, 23, 29, 36, 44], cd: [1.9, 1.75, 1.6, 1.45, 1.3], radio: [66, 72, 78, 86, 94], n: [1, 1, 1, 2, 2] },
  flecha: { nombre: 'Flechas', elem: 'viento', tipo: 'flecha', propia: 'cazadora', desc: 'Flechas rápidas al más cercano que atraviesan.',
    dano: [12, 15, 19, 23, 28], cd: [0.7, 0.65, 0.6, 0.55, 0.48], n: [1, 2, 2, 3, 3], vel: 430, perfora: 2 },
  esqueletos: { nombre: 'Alzar esqueletos', elem: 'sombra', tipo: 'invocar', propia: 'nigromante', desc: 'Esqueletos que pelean por ti durante 8 s.',
    dano: [8, 10, 13, 16, 20], cd: [3.2, 3.0, 2.8, 2.6, 2.4], n: [1, 2, 2, 3, 4] },
  torbellino: { nombre: 'Torbellino', elem: 'roca', tipo: 'torbellino', propia: 'barbaro', desc: 'Giras con el hacha y golpeas todo alrededor.',
    dano: [20, 25, 31, 38, 47], cd: [1.4, 1.3, 1.2, 1.1, 1.0], radio: [56, 62, 68, 76, 86] },
  dagas: { nombre: 'Dagas envenenadas', elem: 'veneno', tipo: 'boomerang', propia: 'picaro', desc: 'Dagas que van al más cercano y vuelven a tu mano.',
    dano: [14, 17, 21, 25, 30], cd: [0.8, 0.75, 0.7, 0.65, 0.58], n: [1, 2, 2, 3, 3], vel: 300 },
  enredadera: { nombre: 'Enredadera', elem: 'agua', tipo: 'enredadera', propia: 'druida', desc: 'Lianas atrapan a los enemigos cercanos y te curan un poco.',
    dano: [13, 16, 20, 25, 31], cd: [1.5, 1.4, 1.3, 1.15, 1.0], n: [2, 2, 3, 3, 4] },
  cancion: { nombre: 'Canción de trueno', elem: 'rayo', tipo: 'cancion', propia: 'bardo', desc: 'Una onda que sale de ti, daña y ralentiza a todos alrededor.',
    dano: [14, 17, 21, 26, 32], cd: [1.2, 1.1, 1.0, 0.92, 0.82], radio: [84, 90, 98, 108, 120] },
  // armas nuevas (v0.15, armas.js)
  agua_bendita: { nombre: 'Agua bendita', elem: 'luz', tipo: 'charco', desc: 'Frascos que dejan un charco sagrado que quema a quien lo pisa.',
    dano: [6, 8, 10, 12, 15], cd: [3.2, 3.0, 2.8, 2.6, 2.3], n: [1, 1, 2, 2, 3], radio: [34, 38, 42, 46, 52], dur: 2.5 },
  latigo: { nombre: 'Látigo de sangre', elem: 'sombra', tipo: 'latigo', desc: 'Azota en horizontal a tu frente (y atrás desde el nivel 2).',
    dano: [16, 20, 25, 31, 38], cd: [1.3, 1.2, 1.1, 1.0, 0.9], n: [1, 2, 2, 2, 2], largo: [105, 110, 118, 126, 136] },
  hacha: { nombre: 'Hacha arrojadiza', elem: 'roca', tipo: 'hacha', desc: 'Sale disparada hacia arriba y cae atravesando todo.',
    dano: [22, 28, 35, 43, 53], cd: [1.6, 1.5, 1.4, 1.3, 1.15], n: [1, 1, 2, 2, 3] },
  cruz: { nombre: 'Cruz de plata', elem: 'luz', tipo: 'boomerang', cruz: true, desc: 'Va hacia el enemigo más cercano y vuelve, atravesando.',
    dano: [14, 18, 22, 27, 33], cd: [1.4, 1.3, 1.2, 1.1, 1.0], n: [1, 1, 2, 2, 3], vel: 260 },
  grimorio: { nombre: 'Grimorio errante', elem: 'sombra', tipo: 'orbita', icono_orb: 'w-grimorio', desc: 'Páginas que giran lejos de ti.',
    dano: [10, 13, 16, 20, 25], cd: [0.5, 0.48, 0.45, 0.42, 0.4], n: [1, 2, 2, 3, 4], radio: 72 },
  relampago: { nombre: 'Anillo del relámpago', elem: 'rayo', tipo: 'rayo_azar', desc: 'Rayos caen sobre enemigos al azar de la pantalla.',
    dano: [18, 23, 29, 36, 45], cd: [1.8, 1.7, 1.55, 1.4, 1.25], n: [2, 2, 3, 3, 4], radio: 30 },
  drenar: { nombre: 'Colmillos del vacío', elem: 'sombra', tipo: 'drenar', desc: 'Muerde a los enemigos cercanos y te devuelve parte del daño como vida.',
    dano: [22, 28, 35, 43, 53], cd: [1.2, 1.1, 1.0, 0.95, 0.85], n: [1, 2, 2, 3, 3] },   // v0.21: +40% tras la simulación
  granada: { nombre: 'Frasco de fuego', elem: 'fuego', tipo: 'granada', desc: 'Lanza un frasco que estalla en llamas donde cae.',
    dano: [24, 30, 38, 47, 58], cd: [2.0, 1.85, 1.7, 1.55, 1.4], n: [1, 1, 2, 2, 3], radio: [48, 52, 56, 62, 70] },
  espinas: { nombre: 'Trampa de espinas', elem: 'roca', tipo: 'trampa', desc: 'Deja púas a tu paso que dañan y frenan.',
    dano: [7, 9, 11, 14, 17], cd: [1.6, 1.5, 1.4, 1.3, 1.2], radio: [26, 28, 30, 33, 36], dur: 5 },
  haz: { nombre: 'Rayo lunar', elem: 'luz', tipo: 'haz', desc: 'Un haz de luz gira a tu alrededor un momento.',
    dano: [8, 10, 13, 16, 20], cd: [4.5, 4.2, 3.9, 3.6, 3.2], largo: [120, 130, 140, 152, 166], dur: 2.2 },
  // v0.26: armas de clase (cada personaje solo aprende las que le cuadran; ver CLASES). tipo 'golpe' = armas.js
  martillo_sagrado: { nombre: 'Martillo sagrado', elem: 'luz', tipo: 'golpe', blanco: 'cercano', vfxG: 'light_impact_01', marca: 'martillo', marcaDur: 0.45, entorno: 0.8, aturde: 0.6, desc: 'Un martillo de luz cae sobre el enemigo más cercano y aturde a los de alrededor.',
    dano: [20, 26, 32, 40, 49], cd: [2.2, 2.05, 1.9, 1.75, 1.6], n: [1, 1, 2, 2, 3], radio: [40, 44, 48, 52, 58] },
  grito_guerra: { nombre: 'Grito de guerra', elem: 'roca', tipo: 'golpe', blanco: 'yo', vfxG: null, colorOnda: '#ffe0a0', empuja: 26, desc: 'Ruges y la onda golpea y aparta a todo lo que te rodea.',
    dano: [16, 20, 25, 31, 38], cd: [3, 2.8, 2.6, 2.4, 2.2], radio: [80, 88, 96, 106, 118] },
  lluvia_flechas: { nombre: 'Lluvia de flechas', elem: 'viento', tipo: 'golpe', blanco: 'azar', vfxG: null, marca: 'flechas', marcaDur: 0.55, desc: 'Andanadas de flechas caen sobre enemigos al azar.',
    dano: [14, 18, 22, 27, 33], cd: [1.9, 1.8, 1.65, 1.5, 1.35], n: [2, 3, 3, 4, 5], radio: [30, 32, 34, 36, 40] },
  calavera_aullante: { nombre: 'Calavera aullante', elem: 'sombra', tipo: 'proyectil', desc: 'Una calavera que grita, atraviesa y estalla en sombras.',
    dano: [18, 23, 28, 34, 42], cd: [1.5, 1.4, 1.3, 1.2, 1.1], n: [1, 1, 2, 2, 3], vel: 210, radio: 26, perfora: 1 },
  enjambre: { nombre: 'Enjambre venenoso', elem: 'veneno', tipo: 'buscador', desc: 'Avispas que persiguen enemigos y los envenenan.',
    dano: [14, 18, 22, 27, 34], cd: [1.4, 1.3, 1.2, 1.1, 1.0], n: [2, 3, 3, 4, 5], vel: 210 },   // +60% tras la simulación
  acorde: { nombre: 'Acorde atronador', elem: 'rayo', tipo: 'golpe', blanco: 'yo', vfxG: 'thunder_aura_01', lento: 1, desc: 'Un acorde que electrocuta y frena a todo lo cercano.',
    dano: [14, 18, 22, 27, 33], cd: [2.6, 2.4, 2.2, 2.0, 1.8], radio: [90, 98, 106, 116, 128] },
  bomba_humo: { nombre: 'Bomba de humo', elem: 'veneno', tipo: 'golpe', blanco: 'yo', vfxG: null, marca: 'humo', marcaDur: 0.9, colorOnda: '#8a9488', lento: 1.5, esquiva: 0.6, desc: 'Sueltas humo tóxico: envenena, frena y te vuelve intocable un instante.',
    dano: [10, 13, 16, 20, 25], cd: [4, 3.7, 3.4, 3.1, 2.8], radio: [70, 76, 82, 90, 100] },
  nova_helada: { nombre: 'Nova helada', elem: 'hielo', tipo: 'golpe', blanco: 'yo', vfxG: 'ice_aura_01', entorno: 0.2, lento: 2, desc: 'Una explosión de hielo a tu alrededor que congela el paso.',
    dano: [18, 23, 29, 36, 44], cd: [3.2, 3, 2.8, 2.6, 2.4], radio: [85, 92, 100, 110, 122] },
  // v0.34: Sanadora (apoyo divino; su Guardián está en sanadora.js)
  bendicion: { nombre: 'Bendición', elem: 'luz', tipo: 'golpe', blanco: 'yo', propia: 'sanadora', vfxG: null, colorOnda: '#fff2a8', curaPct: 0.05, buffMinion: true, desc: 'Un pulso de luz que te cura, daña a los cercanos y bendice a tu Guardián (dispara más rápido y fuerte).',
    dano: [8, 10, 13, 16, 20], cd: [4.5, 4.2, 3.9, 3.6, 3.3], radio: [90, 98, 106, 116, 128] },
  // v0.31: habilidades propias de las clases nuevas
  rafaga_punos: { nombre: 'Ráfaga de puños', elem: 'viento', tipo: 'cono', propia: 'monje', marcaCono: 'punos', desc: 'Una lluvia de puñetazos hacia delante que aparta a todos.',
    dano: [14, 18, 22, 27, 33], cd: [0.7, 0.66, 0.62, 0.58, 0.52], radio: [52, 56, 60, 66, 72] },
  frasco_acido: { nombre: 'Frasco de ácido', elem: 'veneno', tipo: 'charco', propia: 'alquimista', desc: 'Frascos que revientan en charcos de ácido que corroen a quien los pisa.',
    dano: [5, 6, 8, 10, 12], cd: [2.2, 2.05, 1.9, 1.75, 1.6], n: [1, 2, 2, 3, 3], radio: [34, 36, 40, 44, 48], dur: 3.5 },
  totem: { nombre: 'Tótem del trueno', elem: 'rayo', tipo: 'totem', propia: 'chaman', desc: 'Clavas un tótem que lanza rayos a los enemigos cercanos.',
    dano: [12, 15, 19, 24, 30], cd: [5, 4.7, 4.4, 4.1, 3.8], radio: [160, 170, 180, 195, 210], dur: 6 },
  ballesta: { nombre: 'Ballesta sagrada', elem: 'fuego', tipo: 'proyectil', propia: 'inquisidora', flechaVis: true, desc: 'Virotes benditos que atraviesan y queman.',
    dano: [16, 20, 25, 31, 38], cd: [1.0, 0.95, 0.9, 0.85, 0.78], n: [1, 1, 2, 2, 3], vel: 380, perfora: 2 },
  // v0.28: más armas de clase para que cada personaje tenga solo habilidades coherentes
  estocada: { nombre: 'Estocada', elem: 'viento', tipo: 'linea', ancho: 16, colorLinea: '#dfe8f0', desc: 'Una estocada rapidísima que atraviesa en línea al enemigo más cercano.',
    dano: [20, 25, 31, 38, 47], cd: [1.3, 1.2, 1.1, 1.0, 0.9], largo: [110, 120, 130, 142, 156] },
  filo_cruzado: { nombre: 'Filo cruzado', elem: 'viento', tipo: 'cruzado', desc: 'Dos cortes en cruz sobre el enemigo más cercano.',
    dano: [18, 23, 28, 35, 43], cd: [1.7, 1.6, 1.45, 1.3, 1.15], radio: [46, 50, 54, 58, 64] },
  corte_viento: { nombre: 'Corte de viento', elem: 'viento', tipo: 'proyectil', desc: 'Lanzas el filo de la espada como una onda de viento que atraviesa.',
    dano: [15, 19, 24, 30, 37], cd: [1.4, 1.3, 1.2, 1.1, 1.0], n: [1, 1, 2, 2, 3], vel: 300, perfora: 3 },
  escudo_arrojadizo: { nombre: 'Escudo arrojadizo', elem: 'luz', tipo: 'boomerang', escudoVis: true, rebotes: 3, desc: 'Lanzas el escudo: rebota entre enemigos y vuelve a tu brazo.',
    dano: [18, 23, 29, 36, 44], cd: [1.8, 1.7, 1.55, 1.4, 1.25], n: [1, 1, 1, 2, 2], vel: 240 },
  aura_sagrada: { nombre: 'Aura sagrada', elem: 'luz', tipo: 'aura', cura: 1, desc: 'Luz a tu alrededor que quema a los malditos y te cura poco a poco.',
    dano: [4, 5, 7, 8, 10], cd: [0.7, 0.66, 0.62, 0.58, 0.54], radio: [60, 66, 72, 80, 88] },
  embestida: { nombre: 'Embestida', elem: 'roca', tipo: 'cono', desc: 'Embistes hacia delante: golpea y lanza lejos a los de enfrente.',
    dano: [20, 25, 31, 38, 47], cd: [2.4, 2.25, 2.1, 1.95, 1.8], radio: [70, 76, 82, 90, 100] },
  flecha_explosiva: { nombre: 'Flecha explosiva', elem: 'fuego', tipo: 'proyectil', flechaVis: true, desc: 'Una flecha con pólvora que estalla al dar en el blanco.',
    dano: [18, 23, 29, 36, 44], cd: [1.6, 1.5, 1.4, 1.3, 1.2], n: [1, 1, 2, 2, 3], vel: 330, radio: 38 },
  disparo_perforante: { nombre: 'Disparo perforante', elem: 'viento', tipo: 'linea', ancho: 10, colorLinea: '#f0e0b0', desc: 'Un tiro tensado al máximo que atraviesa toda una fila.',
    dano: [24, 30, 37, 46, 56], cd: [2.0, 1.85, 1.7, 1.55, 1.4], largo: [260, 280, 300, 320, 350] },
  halcon: { nombre: 'Halcón', elem: 'viento', tipo: 'buscador', desc: 'Tu halcón se lanza en picada sobre los enemigos.',
    dano: [29, 36, 45, 56, 68], cd: [1.6, 1.5, 1.4, 1.3, 1.2], n: [1, 1, 2, 2, 3], vel: 240 },   // +80% tras la simulación
  golpe_sismico: { nombre: 'Golpe sísmico', elem: 'roca', tipo: 'golpe', blanco: 'cercano', vfxG: null, marca: 'rocas', entorno: 1.5, aturde: 0.5, desc: 'Golpeas el suelo y la tierra revienta bajo el enemigo más cercano.',
    dano: [24, 30, 37, 46, 56], cd: [2.4, 2.25, 2.1, 1.95, 1.8], n: [1, 1, 1, 2, 2], radio: [46, 50, 55, 60, 66] },
  balada: { nombre: 'Balada curativa', elem: 'agua', tipo: 'golpe', blanco: 'yo', vfxG: null, colorOnda: '#9fe0ff', curaPct: 0.05, lento: 0.5, desc: 'Una balada que te cura y aturde un poco a los que la oyen.',
    dano: [8, 10, 12, 15, 18], cd: [5, 4.7, 4.4, 4.1, 3.8], radio: [80, 86, 92, 100, 110] },
  nota_cortante: { nombre: 'Nota cortante', elem: 'rayo', tipo: 'proyectil', desc: 'Notas afiladas que vuelan hacia el enemigo y lo atraviesan.',
    dano: [17, 21, 26, 32, 40], cd: [1.1, 1.0, 0.95, 0.9, 0.8], n: [1, 2, 2, 3, 3], vel: 280, perfora: 1 },
  tambor: { nombre: 'Tambor de guerra', elem: 'roca', tipo: 'golpe', blanco: 'yo', vfxG: null, colorOnda: '#f0c080', aturde: 0.7, desc: 'Un redoble que retumba y deja aturdidos a los que te rodean.',
    dano: [12, 15, 19, 24, 29], cd: [3.4, 3.2, 3.0, 2.8, 2.6], radio: [90, 98, 106, 116, 128] },
};
// Qué puede aprender cada personaje (además de su habilidad propia): identidad de clase (v0.28: listas estrictas).
const CLASES = {
  caminante: ['cuchillas', 'hacha', 'estocada', 'filo_cruzado', 'corte_viento', 'grito_guerra', 'granada'],   // espadachín errante
  maga: ['bola_fuego', 'esquirla', 'cadena', 'relampago', 'haz', 'grimorio', 'nube', 'ola', 'nova_helada', 'pilar'],   // hechicera
  caballera: ['martillo_sagrado', 'lanza', 'cruz', 'agua_bendita', 'escudo_arrojadizo', 'aura_sagrada', 'embestida'],   // paladina con escudo
  cazadora: ['lluvia_flechas', 'flecha_explosiva', 'disparo_perforante', 'halcon', 'espinas', 'cuchillas'],   // arquera y trampera
  nigromante: ['calavera_aullante', 'murcielagos', 'drenar', 'grimorio', 'latigo', 'nube'],   // sombra, sangre y huesos
  barbaro: ['grito_guerra', 'hacha', 'golpe_sismico', 'embestida', 'filo_cruzado'],   // fuerza bruta
  picaro: ['bomba_humo', 'espinas', 'granada', 'nube', 'cuchillas', 'estocada'],   // venenos, trampas y puñaladas
  druida: ['enjambre', 'ola', 'nube', 'espinas', 'pilar', 'relampago', 'haz'],   // naturaleza, tormenta y luna
  bardo: ['acorde', 'cadena', 'relampago', 'balada', 'nota_cortante', 'tambor'],   // música y trueno
  esqueleto: ['calavera_aullante', 'hacha', 'grito_guerra', 'murcielagos', 'filo_cruzado', 'embestida'],   // guerrero no muerto
  liche: ['calavera_aullante', 'murcielagos', 'drenar', 'esquirla', 'nova_helada', 'nube', 'cadena'],   // hechicero no muerto
  carnicero: ['grito_guerra', 'latigo', 'embestida', 'golpe_sismico', 'filo_cruzado'],   // bruto sanguinario
  sanadora: ['agua_bendita', 'aura_sagrada', 'haz', 'balada', 'lanza', 'cruz'],   // luz, curación y apoyo
  monje: ['corte_viento', 'golpe_sismico', 'embestida', 'grito_guerra', 'aura_sagrada', 'cuchillas'],   // artes marciales y chi
  alquimista: ['granada', 'nube', 'bomba_humo', 'nova_helada', 'agua_bendita', 'espinas'],   // frascos, gases y trampas
  chaman: ['relampago', 'cadena', 'enjambre', 'halcon', 'ola', 'tambor'],   // espíritus, bestias y tormenta
  inquisidora: ['cruz', 'agua_bendita', 'martillo_sagrado', 'flecha_explosiva', 'disparo_perforante', 'lanza'],   // fe y ballesta
};
const aprende = (pj, id) => !CLASES[pj] || CLASES[pj].includes(id);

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
  // pasivos nuevos (v0.15)
  vela:      { nombre: 'Vela eterna', desc: '+duración', val: 0.15, txt: v => `+${Math.round(v * 100)}% duración de charcos, púas y haces` },
  pergamino: { nombre: 'Pergamino', desc: '+cantidad', val: 0.5, txt: v => `+${Math.floor(v)} proyectil/golpe extra` },
  anillo:    { nombre: 'Anillo de ámbar', desc: '+experiencia', val: 0.08, txt: v => `+${Math.round(v * 100)}% experiencia` },
  calavera:  { nombre: 'Calavera maldita', desc: '+enemigos, +oro y experiencia', val: 0.1, txt: v => `+${Math.round(v * 100)}% enemigos, oro y experiencia` },
  capa:      { nombre: 'Capa sombría', desc: '+esquiva', val: 0.06, txt: v => `${Math.round(v * 100)}% de esquivar golpes` },
  // v0.39: estadísticas que faltaban (lógica en estadisticas.js)
  carcaj:    { nombre: 'Carcaj ligero', desc: '+velocidad de proyectil', val: 0.1, txt: v => `+${Math.round(v * 100)}% velocidad de proyectil` },
  caliz:     { nombre: 'Cáliz carmesí', desc: 'robo de vida', val: 0.01, txt: v => `Robas ${(v * 100).toFixed(0)}% del daño como vida (máx. 4/s)` },
  piedra:    { nombre: 'Piedra de afilar', desc: '+daño crítico', val: 0.15, txt: v => `+${Math.round(v * 100)}% daño crítico` },
  herradura: { nombre: 'Herradura', desc: '+suerte', val: 0.1, txt: v => `+${Math.round(v * 100)}% suerte: más oro y a veces 4 opciones` },
  sello:     { nombre: 'Sello del cazador', desc: '+daño a élites y jefes', val: 0.12, txt: v => `+${Math.round(v * 100)}% daño a élites y jefes` },
  coraza_espinas: { nombre: 'Coraza de espinas', desc: 'devuelve daño', val: 0.25, txt: v => `Quien te golpea recibe ${Math.round(v * 300)}% del daño +4` },
  talisman:  { nombre: 'Talismán de barrera', desc: 'escudo que se recarga', val: 10, txt: v => `Barrera de ${v} que se recarga tras 8 s sin golpes` },
  colmillo:  { nombre: 'Colmillo', desc: 'cura al matar', val: 0.02, txt: v => `${Math.round(v * 100)}% de curarte 2 al matar` },
  // v0.32: pasivos exclusivos (solo le salen a su personaje; los de las clases con habilidad propia la evolucionan)
  rosa_vientos: { exclusivo: 'caminante', nombre: 'Rosa de los vientos', val: 0.15, txt: v => `Al caminar cargas el tajo: hasta +${Math.round(v * 100)}% daño` },
  cristal_mana: { exclusivo: 'maga', nombre: 'Cristal de maná', val: 1, txt: v => `Cada ${Math.max(2, 6 - v)}.º hechizo se lanza dos veces` },
  juramento: { exclusivo: 'caballera', nombre: 'Juramento', val: 1, txt: v => `Cada bloqueo te cura ${2 * v} y da +${6 * v}% daño 3 s` },
  ojo_halcon: { exclusivo: 'cazadora', nombre: 'Ojo de halcón', val: 0.08, txt: v => `+${Math.round(v * 100)}% daño a lo lejano; tus críticos marcan presa (+10%)` },
  filacteria: { exclusivo: 'nigromante', nombre: 'Filacteria', val: 1, txt: v => `+${v} esqueleto${v > 1 ? 's' : ''}; al deshacerse explotan` },
  sed_sangre: { exclusivo: 'barbaro', nombre: 'Sed de sangre', val: 0.12, txt: v => `Con menos vida, hasta +${Math.round(v * 100)}% daño y +${Math.round(v * 40)}% velocidad` },
  sombra_furtiva: { exclusivo: 'picaro', nombre: 'Sombra furtiva', val: 1, txt: v => `Tras ${(3.5 - 0.4 * v).toFixed(1)} s sin recibir daño, crítico seguro` },
  raices: { exclusivo: 'druida', nombre: 'Raíces profundas', val: 1, txt: v => `Quieto: regeneras ${(0.4 * v).toFixed(1)}/s y +${v} armadura` },
  estribillo: { exclusivo: 'bardo', nombre: 'Estribillo', val: 0.06, txt: v => `Cada 5 s, -${Math.round(v * 100)}% recarga durante 1.5 s` },
  chi: { exclusivo: 'monje', nombre: 'Chi interior', val: 1, txt: v => `Cada esquiva carga chi: con ${Math.max(2, 6 - v)}, la ráfaga pega doble` },
  piedra_filosofal: { exclusivo: 'alquimista', nombre: 'Piedra filosofal', val: 0.03, txt: v => `${Math.round(v * 100)}% de que una baja dé oro o cristal extra; charcos +${Math.round(v * 300)}%` },
  espiritu_animal: { exclusivo: 'chaman', nombre: 'Espíritu animal', val: 1, txt: v => `Un lobo espiritual pelea a tu lado (fuerza ${v})` },
  sello_condena: { exclusivo: 'inquisidora', nombre: 'Sello de condena', val: 0.06, txt: v => `Los que arden reciben +${Math.round(v * 100)}% daño (jefes el doble)` },
  huesos_rotos: { exclusivo: 'esqueleto', nombre: 'Huesos rotos', val: 1, txt: v => `Al recibir daño sueltas ${3 + v} astillas de hueso` },
  pacto_almas: { exclusivo: 'liche', nombre: 'Pacto de almas', val: 0.005, txt: v => `Cada 50 bajas, +${(v * 100).toFixed(1)}% daño para el resto de la partida` },
  vinculo: { exclusivo: 'sanadora', nombre: 'Vínculo sagrado', val: 0.2, txt: v => `Guardián +${Math.round(v * 100)}% daño; sus flechas a veces te curan` },
  gancho: { exclusivo: 'carnicero', nombre: 'Gancho', val: 1, txt: v => `Cada ${Math.max(3, 8 - v)} s atrapas y aturdes al enemigo grande más cercano` },
};
const MAX_NIVEL = 5, MAX_HAB = 6, MAX_OBJ = 6;

// Evoluciones (VS): habilidad al nivel 5 + su objeto → se ofrece al vencer a un jefe de brecha
const EVOLUCIONES = {
  bendicion: { obj: 'vinculo', nombre: 'Gracia divina', desc: 'Cura el doble, llega más lejos y la bendición dura más.', mult: 1.5, extra: { cura: 2, radio: 1.3, buff: 1.5 } },
  bola_fuego: { obj: 'fuerza', nombre: 'Meteoro', desc: 'Bolas enormes que dejan el suelo ardiendo.', mult: 1.8, extra: { radio: 2, n: 1 } },
  esquirla: { obj: 'prisa', nombre: 'Tormenta de cristal', desc: 'Lluvia de esquirlas que congela.', mult: 1.6, extra: { n: 3, perfora: 6 } },
  cadena: { obj: 'suerte', nombre: 'Juicio del trueno', desc: 'Rayos que saltan sin fin entre enemigos.', mult: 1.7, extra: { n: 4 } },
  nube: { obj: 'corazon', nombre: 'Pantano', desc: 'Aura enorme que te cura al dañar.', mult: 1.7, extra: { radio: 1.6 } },
  cuchillas: { obj: 'alcance', nombre: 'Huracán', desc: 'Cuchillas que abarcan el doble y no paran.', mult: 1.8, extra: { n: 2, radio: 1.5 } },
  pilar: { obj: 'armadura', nombre: 'Terremoto', desc: 'Pilares por toda la pantalla.', mult: 1.7, extra: { n: 3 } },
  lanza: { obj: 'iman', nombre: 'Lanza solar', desc: 'Rayo de luz en cruz.', mult: 1.8, extra: { cruz: true } },
  murcielagos: { obj: 'botas', nombre: 'Nube de murciélagos', desc: 'Una nube de murciélagos que te cura.', mult: 1.6, extra: { n: 3 } },
  ola: { obj: 'alcance', nombre: 'Maremoto', desc: 'Ola en círculo completo.', mult: 1.8, extra: { circulo: true } },
  tajo: { obj: 'rosa_vientos', nombre: 'Tajo del vacío', desc: 'Tajo hacia delante y hacia atrás, enorme.', mult: 1.8, extra: { radio: 1.4, doble: true } },
  meteoro: { obj: 'cristal_mana', nombre: 'Lluvia de estrellas', desc: 'Caen el doble de estrellas.', mult: 1.6, extra: { n: 3 } },
  escudo: { obj: 'juramento', nombre: 'Égida', desc: 'Estallido enorme y dos bloqueos más.', mult: 1.7, extra: { radio: 1.4, n: 2 } },
  flecha: { obj: 'ojo_halcon', nombre: 'Andanada del cazador', desc: 'Abanico de flechas que lo atraviesan todo.', mult: 1.6, extra: { n: 3, perfora: 8 } },
  esqueletos: { obj: 'filacteria', nombre: 'Legión', desc: 'Un ejército de esqueletos que te curan.', mult: 1.7, extra: { n: 3 } },
  torbellino: { obj: 'sed_sangre', nombre: 'Tormenta de acero', desc: 'Torbellino enorme y continuo.', mult: 1.8, extra: { radio: 1.4 } },
  dagas: { obj: 'sombra_furtiva', nombre: 'Danza de cuchillas', desc: 'Dos dagas más, y envenenan el doble.', mult: 1.7, extra: { n: 2 } },
  enredadera: { obj: 'raices', nombre: 'Bosque ancestral', desc: 'Más lianas, aturden más y curan más.', mult: 1.7, extra: { n: 2 } },
  cancion: { obj: 'estribillo', nombre: 'Sinfonía de tormenta', desc: 'La onda es enorme y suena dos veces.', mult: 1.8, extra: { radio: 1.4 } },
  agua_bendita: { obj: 'vela', nombre: 'Fuente sagrada', desc: 'Los charcos duran el doble y te siguen.', mult: 1.6, extra: { dur: 2, sigue: true } },
  latigo: { obj: 'colmillo', nombre: 'Látigo sangriento', desc: 'Cada latigazo te cura y llega más lejos.', mult: 1.7, extra: { largo: 1.3, cura: true } },
  hacha: { obj: 'pergamino', nombre: 'Hacha del verdugo', desc: 'Hachas enormes que giran.', mult: 1.8, extra: { n: 1, grande: true } },
  cruz: { obj: 'suerte', nombre: 'Cruz celestial', desc: 'Más cruces y más rápidas.', mult: 1.7, extra: { n: 2 } },
  grimorio: { obj: 'anillo', nombre: 'Tomo prohibido', desc: 'Más páginas, más lejos y nunca se cierran.', mult: 1.7, extra: { n: 2, radio: 1.3 } },
  relampago: { obj: 'prisa', nombre: 'Tormenta perpetua', desc: 'El doble de rayos y más grandes.', mult: 1.6, extra: { n: 3, radio: 1.4 } },
  drenar: { obj: 'corazon', nombre: 'Sed eterna', desc: 'Muerde a más enemigos y cura el doble.', mult: 1.7, extra: { n: 2, cura: 2 } },
  granada: { obj: 'alcance', nombre: 'Artillería del infierno', desc: 'Cada frasco estalla tres veces.', mult: 1.6, extra: { repite: 3 } },
  espinas: { obj: 'capa', nombre: 'Campo de púas', desc: 'Púas más grandes y que duran el doble.', mult: 1.7, extra: { radio: 1.5, dur: 2 } },
  haz: { obj: 'calavera', nombre: 'Luna doble', desc: 'Dos haces opuestos, más largos.', mult: 1.7, extra: { doble: true, largo: 1.3 } },
  martillo_sagrado: { obj: 'armadura', nombre: 'Juicio celestial', desc: 'Caen más martillos, más grandes, y aturden el doble.', mult: 1.7, extra: { n: 2, radio: 1.3, aturde: 2 } },
  grito_guerra: { obj: 'fuerza', nombre: 'Rugido del titán', desc: 'La onda es enorme y retumba dos veces.', mult: 1.7, extra: { radio: 1.3, repite: 2 } },
  lluvia_flechas: { obj: 'botas', nombre: 'Cielo de acero', desc: 'El doble de andanadas.', mult: 1.6, extra: { n: 4 } },
  calavera_aullante: { obj: 'calavera', nombre: 'Coro de los condenados', desc: 'Más calaveras, que atraviesan a todos.', mult: 1.7, extra: { n: 2, perfora: 5 } },
  enjambre: { obj: 'iman', nombre: 'Colmena furiosa', desc: 'Un enjambre enorme que no deja de picar.', mult: 1.6, extra: { n: 4 } },
  acorde: { obj: 'pergamino', nombre: 'Sinfonía de la tormenta', desc: 'El acorde suena dos veces y llega más lejos.', mult: 1.7, extra: { radio: 1.25, repite: 2 } },
  bomba_humo: { obj: 'capa', nombre: 'Velo de sombras', desc: 'Humo más grande y más tiempo intocable.', mult: 1.7, extra: { radio: 1.3, esquiva: 2 } },
  nova_helada: { obj: 'alcance', nombre: 'Era de hielo', desc: 'Una nova enorme que congela casi del todo.', mult: 1.7, extra: { radio: 1.3, lento: 2 } },
  rafaga_punos: { obj: 'chi', nombre: 'Cien puños', desc: 'Puños más rápidos y que aturden.', mult: 1.7, extra: { radio: 1.3, aturde: 0.5 } },
  frasco_acido: { obj: 'piedra_filosofal', nombre: 'Lago corrosivo', desc: 'Charcos enormes que siguen contigo un rato.', mult: 1.6, extra: { radio: 1.4, sigue: true, dur: 1.5 } },
  totem: { obj: 'espiritu_animal', nombre: 'Tótem de los ancestros', desc: 'Dura el doble y lanza dos rayos a la vez.', mult: 1.6, extra: { dur: 2, doble: true } },
  ballesta: { obj: 'sello_condena', nombre: 'Juicio de fuego', desc: 'Virotes que estallan en llamas.', mult: 1.7, extra: { n: 1, perfora: 3, estalla: 34 } },
  estocada: { obj: 'botas', nombre: 'Mil estocadas', desc: 'Tres estocadas seguidas, más largas.', mult: 1.6, extra: { repite: 3, largo: 1.3 } },
  filo_cruzado: { obj: 'fuerza', nombre: 'Cruz del verdugo', desc: 'Cortes en cruz sobre dos enemigos, más grandes.', mult: 1.7, extra: { n: 1, radio: 1.3 } },
  corte_viento: { obj: 'alcance', nombre: 'Vendaval cortante', desc: 'Más cortes que atraviesan a todos.', mult: 1.6, extra: { n: 2, perfora: 6 } },
  escudo_arrojadizo: { obj: 'armadura', nombre: 'Escudo de los santos', desc: 'Dos escudos más grandes que rebotan 2 veces más y te bloquean un golpe cada vez que vuelven.', mult: 1.7, extra: { n: 1, bloquea: true, rebotes: 2 } },
  aura_sagrada: { obj: 'corazon', nombre: 'Santuario viviente', desc: 'Aura más grande que cura el triple.', mult: 1.6, extra: { radio: 1.3, cura: 3 } },
  embestida: { obj: 'armadura', nombre: 'Ariete', desc: 'Embestida enorme que aturde a todos.', mult: 1.7, extra: { radio: 1.35, aturde: 1 } },
  flecha_explosiva: { obj: 'alcance', nombre: 'Saeta de dragón', desc: 'Más flechas con explosiones enormes.', mult: 1.6, extra: { n: 2, radio: 1.5 } },
  disparo_perforante: { obj: 'prisa', nombre: 'Disparo del ocaso', desc: 'Tres tiros en abanico.', mult: 1.6, extra: { abanico: true } },
  halcon: { obj: 'botas', nombre: 'Rey de los cielos', desc: 'Una bandada de halcones.', mult: 1.6, extra: { n: 3 } },
  golpe_sismico: { obj: 'fuerza', nombre: 'Falla abismal', desc: 'La tierra revienta bajo varios enemigos y tiembla todo.', mult: 1.7, extra: { n: 2, radio: 1.3, aturde: 2 } },
  balada: { obj: 'corazon', nombre: 'Himno de los héroes', desc: 'Cura el doble y suena más lejos.', mult: 1.5, extra: { radio: 1.3, cura: 2 } },
  nota_cortante: { obj: 'pergamino', nombre: 'Fuga en re menor', desc: 'Una lluvia de notas que atraviesan a todos.', mult: 1.6, extra: { n: 2, perfora: 5 } },
  tambor: { obj: 'pergamino', nombre: 'Redoble del fin', desc: 'El tambor suena dos veces y aturde el doble.', mult: 1.7, extra: { repite: 2, aturde: 2 } },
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
  'sombra+luz': 'Crepúsculo', 'sombra+roca': 'Obsidiana', 'sombra+viento': 'Espectros', 'sombra+agua': 'Abismo',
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
  caminante: { nombre: 'Caminante', habilidad: 'tajo', desc: 'Equilibrado. +15% de experiencia.', vida: 100, bon: { xp: 0.15 } },
  maga: { nombre: 'Maga', habilidad: 'meteoro', desc: '+20% área y -10% recarga, pero solo 85 de vida.', vida: 85, bon: { area: 0.2, cd: 0.1 } },
  caballera: { nombre: 'Caballera', habilidad: 'escudo', desc: '130 de vida y -2 de daño recibido, pero 8% más lenta.', vida: 130, armadura: 2, bon: { vel: -0.08 } },
  cazadora: { nombre: 'Cazadora', habilidad: 'flecha', desc: '+12% crítico y +10% velocidad.', vida: 95, bon: { crit: 0.12, vel: 0.1 },
    req: { txt: 'Derrota a 1000 enemigos en total', stat: 'kills', n: 1000 }, precio: 250 },
  nigromante: { nombre: 'Nigromante', habilidad: 'esqueletos', desc: 'Cada 20 enemigos derrotados te curas 8 de vida y ganas +1% de daño (hasta +40%).', vida: 95, bon: {},
    req: { txt: 'Cierra 4 brechas en total', stat: 'brechas', n: 4 }, precio: 300 },
  barbaro: { nombre: 'Bárbaro', habilidad: 'torbellino', desc: '+25% daño y 120 de vida, pero -10% área.', vida: 120, bon: { dano: 0.25, area: -0.1 },
    req: { txt: 'Sobrevive 8 minutos', stat: 'mejorTiempo', n: 480 }, precio: 300 },
  picaro: { nombre: 'Pícaro', habilidad: 'dagas', desc: '+15% crítico y +50% daño de los críticos, pero 85 de vida.', vida: 85, bon: { crit: 0.15 }, critX: 0.5,
    req: { txt: 'Abre 25 cofres en total', stat: 'cofres', n: 25 }, precio: 350 },
  druida: { nombre: 'Druida', habilidad: 'enredadera', desc: 'Regeneras 0.6 de vida por segundo y +10% área.', vida: 100, bon: { area: 0.1 }, regen: 0.6,
    req: { txt: 'Usa 15 santuarios en total', stat: 'santuarios', n: 15 }, precio: 350 },
  bardo: { nombre: 'Bardo', habilidad: 'cancion', desc: '+15% recarga y +10% experiencia.', vida: 95, bon: { cd: 0.15, xp: 0.1 },
    req: { txt: 'Crea 6 sinergias en total', stat: 'sinergias', n: 6 }, precio: 400 },
  // v0.34: apoyo divino con un Guardián esqueleto arquero que sube de nivel con ella
  sanadora: { nombre: 'Sanadora', habilidad: 'bendicion', desc: 'Cura un 50% más y la acompaña siempre un Guardián arquero que aprende solo.', vida: 95, bon: { area: 0.1 }, curaX: 0.5,
    req: { txt: 'Cura 1500 de vida en total', stat: 'curado', n: 1500 }, precio: 500 },
  // v0.31: clases nuevas, se ganan con misiones (o se compran)
  monje: { nombre: 'Monje', habilidad: 'rafaga_punos', desc: '+12% velocidad y 8% de esquivar golpes.', vida: 100, bon: { vel: 0.12 }, esquiva: 0.08,
    req: { txt: 'Llega al nivel 30 en una partida', stat: 'nivelMax', n: 30 }, precio: 450 },
  alquimista: { nombre: 'Alquimista', habilidad: 'frasco_acido', desc: '+25% duración de lo que dejas en el suelo y +15% oro.', vida: 90, bon: {}, oroX: 0.15, durX: 0.25,
    req: { txt: 'Une dos armas evolucionadas (Unión)', stat: 'uniones', n: 1 }, precio: 500 },
  chaman: { nombre: 'Chamán', habilidad: 'totem', desc: '+15% área y regeneras 0.3 de vida por segundo.', vida: 100, bon: { area: 0.15 }, regen: 0.3,
    req: { txt: 'Sobrevive a 5 eventos de mapa (total)', stat: 'eventosMapa', n: 5 }, precio: 500 },
  inquisidora: { nombre: 'Inquisidora', habilidad: 'ballesta', desc: '+10% crítico y +25% de daño a jefes.', vida: 105, bon: { crit: 0.1 }, danoJefe: 0.25,
    req: { txt: 'Vence al Sepulturero en el Camposanto', stat: 'victoriaCamposanto', n: 1 }, precio: 550 },
  // personajes secretos: salen de los ataúdes escondidos (extras.js). Su id es el nombre de su hoja.
  esqueleto: { nombre: 'Osario', habilidad: 'cruz', desc: 'No siente el dolor: -3 de daño recibido y +10% daño, pero 10% más lento.', vida: 90, armadura: 3, bon: { dano: 0.1, vel: -0.1 },
    secreto: true, req: { txt: 'Secreto: un ataúd sellado en la Pradera', stat: 'ataud_esqueleto', n: 1 }, precio: Infinity },
  carnicero: { nombre: 'El Carnicero', habilidad: 'hacha', desc: '150 de vida y se cura 1 por cada 10 enemigos, pero 12% más lento.', vida: 150, bon: { vel: -0.12, dano: 0.1 },
    secreto: true, req: { txt: 'Secreto: un ataúd sellado en la Torre de los Lamentos', stat: 'ataud_carnicero', n: 1 }, precio: Infinity },
  liche: { nombre: 'Liche', habilidad: 'grimorio', desc: '+20% área y -15% recarga, pero solo 75 de vida.', vida: 75, bon: { area: 0.2, cd: 0.15 },
    secreto: true, req: { txt: 'Secreto: un ataúd sellado en el Camposanto', stat: 'ataud_liche', n: 1 }, precio: Infinity },
  // (las definitivas van abajo, en DEFINITIVAS)
};

// Enemigos (hoja LPC en assets/pj). vida/daño/vel base; el tiempo los hace más fuertes
const ENEMIGOS = {
  zombi:     { hoja: 'zombi', vida: 18, dano: 6, vel: 38, xp: 1, radio: 13 },
  curandero: { hoja: 'curandero', vida: 34, dano: 4, vel: 50, xp: 5, radio: 13 },   // v0.33: cura a los demás monstruos (conductas.js)
  esqueleto: { hoja: 'esqueleto', vida: 24, dano: 8, vel: 52, xp: 2, radio: 13 },
  goblin:    { hoja: 'goblin', vida: 16, dano: 7, vel: 74, xp: 2, radio: 12 },
  lobo:      { hoja: 'lobo', vida: 40, dano: 10, vel: 66, xp: 3, radio: 14 },
  orco:      { hoja: 'orco', vida: 85, dano: 14, vel: 42, xp: 5, radio: 16 },
  rata:      { hoja: 'rata', vida: 14, dano: 6, vel: 92, xp: 1, radio: 11 },
  lagarto:   { hoja: 'lagarto', vida: 55, dano: 11, vel: 58, xp: 3, radio: 14 },
  calabaza:  { hoja: 'calabaza', vida: 48, dano: 12, vel: 50, xp: 3, radio: 13 },
  vampiro:   { hoja: 'vampiro', vida: 70, dano: 13, vel: 72, xp: 4, radio: 13, roba: true },
  jabali:    { hoja: 'jabali', vida: 120, dano: 16, vel: 60, xp: 6, radio: 16 },
  frankenstein: { hoja: 'frankenstein', vida: 200, dano: 20, vel: 34, xp: 9, radio: 17 },
  // monstruos no humanos (tools/monstruos.py con PixelHand). mov: salto (avanza a brincos), vuelo (zigzag), flota (ondula y es translúcido)
  baba:       { hoja: 'm_baba', vida: 14, dano: 5, vel: 50, xp: 1, radio: 11, mov: 'salto' },
  murcielago: { hoja: 'm_murcielago', vida: 10, dano: 5, vel: 96, xp: 1, radio: 9, mov: 'vuelo' },
  cristalino: { hoja: 'm_cristalino', vida: 26, dano: 8, vel: 100, xp: 2, radio: 9, mov: 'vuelo', escala: 1.15 },
  fantasma:   { hoja: 'm_fantasma', vida: 32, dano: 9, vel: 56, xp: 2, radio: 11, mov: 'flota', escala: 1.15 },
  fatuo:      { hoja: 'm_fatuo', vida: 26, dano: 9, vel: 72, xp: 2, radio: 9, mov: 'flota', escala: 1.25 },
  escarcha:   { hoja: 'm_escarcha', vida: 28, dano: 9, vel: 70, xp: 2, radio: 9, mov: 'flota', escala: 1.25 },
  magma:      { hoja: 'm_magma', vida: 44, dano: 11, vel: 42, xp: 3, radio: 12, mov: 'salto', escala: 1.2 },
  lodo:       { hoja: 'm_lodo', vida: 38, dano: 9, vel: 44, xp: 3, radio: 12, mov: 'salto', escala: 1.2 },
  ojo:        { hoja: 'm_ojo', vida: 36, dano: 10, vel: 52, xp: 3, radio: 11, mov: 'flota', escala: 1.15 },
  seta:       { hoja: 'm_seta', vida: 32, dano: 8, vel: 48, xp: 2, radio: 11, escala: 1.15 },
  // macabros (v0.12)
  arana:      { hoja: 'm_arana', vida: 30, dano: 9, vel: 88, xp: 2, radio: 11, escala: 1.25 },
  cuervo:     { hoja: 'm_cuervo', vida: 18, dano: 7, vel: 104, xp: 1, radio: 9, mov: 'vuelo', escala: 1.1 },
  larva:      { hoja: 'm_larva', vida: 22, dano: 6, vel: 34, xp: 1, radio: 10, escala: 1.15 },
  abominacion:{ hoja: 'm_abominacion', vida: 260, dano: 22, vel: 30, xp: 12, radio: 18, escala: 1.6 },
  cabeza:     { hoja: 'm_cabeza', vida: 34, dano: 10, vel: 64, xp: 2, radio: 10, mov: 'flota', escala: 1.2 },
  mano:       { hoja: 'm_mano', vida: 24, dano: 8, vel: 80, xp: 2, radio: 10, escala: 1.2 },
};
// Oleadas por minuto: [enemigo, peso]
const OLEADAS = [
  [['zombi', 1], ['baba', 1]],
  [['zombi', 3], ['esqueleto', 1], ['baba', 2]],
  [['zombi', 2], ['esqueleto', 2], ['goblin', 1], ['murcielago', 2]],
  [['esqueleto', 2], ['goblin', 2], ['lobo', 1], ['murcielago', 2], ['curandero', 1]],
  [['goblin', 2], ['lobo', 2], ['orco', 1]],
  [['esqueleto', 2], ['lobo', 2], ['orco', 1], ['curandero', 1]],
  [['lobo', 2], ['orco', 2], ['goblin', 1], ['cuervo', 2], ['arana', 1]],
  [['rata', 3], ['lagarto', 2], ['orco', 1], ['arana', 2], ['larva', 2], ['curandero', 1]],
  [['lagarto', 2], ['calabaza', 2], ['lobo', 1]],
  [['calabaza', 2], ['vampiro', 2], ['jabali', 1], ['cuervo', 2], ['mano', 2], ['curandero', 1]],
  [['vampiro', 2], ['jabali', 2], ['rata', 2]],
  [['jabali', 2], ['frankenstein', 1], ['vampiro', 2], ['abominacion', 1], ['curandero', 1]],
  [['frankenstein', 2], ['jabali', 2], ['lagarto', 2]],
  [['frankenstein', 2], ['vampiro', 2], ['orco', 2], ['jabali', 1], ['abominacion', 1], ['cabeza', 2], ['curandero', 1]],
];

// Jefes de brecha: patrones = cargar (embiste), anillo (disparos en círculo), invocar (llama esbirros), saltar (cae sobre ti)
const JEFES = {
  minotauro: { nombre: 'Minotauro', hoja: 'minotauro', vida: 900, dano: 22, vel: 60, escala: 1.6, patrones: ['cargar', 'saltar'], elem: 'roca' },
  troll: { nombre: 'Troll del pantano', hoja: 'troll', vida: 1300, dano: 26, vel: 45, escala: 1.7, patrones: ['saltar', 'anillo'], elem: 'veneno' },
  liche: { nombre: 'Liche', hoja: 'liche', vida: 1100, dano: 20, vel: 50, escala: 1.4, patrones: ['anillo', 'invocar'], elem: 'sombra', esbirro: 'esqueleto' },
  lobo_escarcha: { nombre: 'Lobo de escarcha', hoja: 'lobo_escarcha', vida: 1200, dano: 24, vel: 70, escala: 1.6, patrones: ['cargar', 'aullido', 'anillo'], elem: 'hielo', esbirro: 'lobo' },
  rey_lagarto: { nombre: 'Rey lagarto de cristal', hoja: 'rey_lagarto', vida: 1500, dano: 26, vel: 55, escala: 1.6, patrones: ['cadena', 'cristal', 'invocar'], elem: 'rayo', esbirro: 'lagarto' },
  jabali_ancestral: { nombre: 'Jabalí ancestral', hoja: 'jabali_ancestral', vida: 1600, dano: 30, vel: 62, escala: 1.7, patrones: ['embestida', 'saltar', 'invocar'], elem: 'viento', esbirro: 'jabali' },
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
MUNDOS.glaciar = { nombre: 'Brecha: Glaciar aullante', detalle: '#bfefff', jefe: 'lobo_escarcha', esbirros: ['lobo', 'escarcha', 'rata', 'escarcha'] };
MUNDOS.cueva = { nombre: 'Brecha: Cueva de cristal', detalle: '#9fd8ff', jefe: 'rey_lagarto', esbirros: ['lagarto', 'cristalino', 'rata', 'cristalino'] };
MUNDOS.campanario = { nombre: 'Brecha: Campanario maldito', detalle: '#c79bff', jefe: 'coloso', esbirros: ['esqueleto', 'murcielago', 'fatuo', 'esqueleto'] };
MUNDOS.abismo = { nombre: 'Brecha: Abismo de obsidiana', detalle: '#ff6a2a', jefe: 'ojo_abismo', esbirros: ['magma', 'ojo', 'fatuo', 'magma'] };
MUNDOS.santuario = { nombre: 'Brecha: Santuario olvidado', detalle: '#8be04e', jefe: 'jabali_ancestral', esbirros: ['jabali', 'seta', 'goblin', 'seta'] };
// Minijefes de la pradera (aparecen a los 5 y 10 minutos; ver eventos.js)
JEFES.carnicero = { nombre: 'El Carnicero', hoja: 'carnicero', vida: 1300, dano: 26, vel: 68, escala: 1.7, patrones: ['cargar', 'embestida', 'saltar'], elem: 'sombra' };
// jefes grandes hechos con PixelHand (tools/monstruos.py, lienzo de 48 px)
JEFES.gargola = { nombre: 'Gárgola madre', nombreFinal: 'Gárgola madre', vencer: 'a la Gárgola madre', hoja: 'm_gargola', vida: 1700, dano: 30, vel: 66, escala: 2.3, patrones: ['saltar', 'anillo', 'invocar', 'cargar'], elem: 'roca', esbirro: 'murcielago' };
JEFES.coloso = { nombre: 'Coloso de huesos', hoja: 'm_coloso', vida: 1700, dano: 30, vel: 48, escala: 2.3, patrones: ['saltar', 'cargar', 'invocar'], elem: 'sombra', esbirro: 'esqueleto' };
JEFES.ojo_abismo = { nombre: 'Ojo del abismo', hoja: 'm_ojo_abismo', vida: 1300, dano: 22, vel: 40, escala: 2.2, patrones: ['anillo', 'cadena', 'cristal'], elem: 'sombra', esbirro: 'ojo' };
JEFES.sepulturero = { nombre: 'El Sepulturero', nombreFinal: 'El Sepulturero', vencer: 'al Sepulturero', hoja: 'sepulturero', vida: 1700, dano: 30, vel: 60, escala: 1.9,
  patrones: ['saltar', 'invocar', 'cargar', 'anillo'], elem: 'sombra', esbirro: 'zombi' };
JEFES.madre_babas = { nombre: 'Madre de las babas', hoja: 'm_lodo', vida: 1600, dano: 22, vel: 42, escala: 3, patrones: ['saltar', 'invocar', 'anillo'], elem: 'veneno', esbirro: 'baba' };
// El Eco del caído: tu partida anterior vuelve como jefe (hoja, nombre y ataques salen de esa partida)
JEFES.eco = { nombre: 'Eco del caído', hoja: 'caminante', vida: 1000, dano: 24, vel: 70, escala: 1.35, patrones: ['cargar', 'anillo'], elem: 'sombra', esbirro: 'esqueleto' };
MUNDOS.eco = { nombre: 'Brecha: Eco del caído', detalle: '#b8c7ff', jefe: 'eco', esbirros: ['fantasma', 'ojo', 'mano', 'vampiro'], bioma: 'cripta' };

// Anomalías: cada brecha puede venir alterada. Más riesgo = más premio (oro y una carta extra desde riesgo 2)
const ANOMALIAS = {
  estable:   { nombre: 'Estable', desc: 'Sin alteraciones.', color: '#c7c3d6', riesgo: 0, peso: 3 },
  tiempo:    { nombre: 'Tiempo roto', desc: 'Todo va lento menos tú.', color: '#7fd8ff', riesgo: 0, peso: 1 },
  horda:     { nombre: 'Horda', desc: 'El doble de esbirros.', color: '#ff9f5a', riesgo: 1, peso: 2 },
  gravedad:  { nombre: 'Gravedad rota', desc: 'El jefe te arrastra hacia él.', color: '#9a5cff', riesgo: 1, peso: 2 },
  oscuridad: { nombre: 'Oscuridad', desc: 'Solo ves a tu alrededor.', color: '#5a5f8a', riesgo: 2, peso: 2 },
  frenesi:   { nombre: 'Frenesí', desc: 'Los enemigos van un 35% más rápido.', color: '#ff5a5a', riesgo: 2, peso: 2 },
  volatil:   { nombre: 'Volátil', desc: 'Los enemigos explotan al morir.', color: '#ffb02e', riesgo: 2, peso: 2 },
  colosal:   { nombre: 'Jefe colosal', desc: 'El jefe tiene +70% de vida y pega más fuerte.', color: '#ff2e6a', riesgo: 3, peso: 1 },
};

// esbirros de los primeros mundos (antes salían los genéricos)
MUNDOS.volcan.esbirros = ['fatuo', 'magma', 'goblin', 'fatuo'];
MUNDOS.pantano.esbirros = ['lodo', 'larva', 'zombi', 'abominacion', 'larva'];
MUNDOS.cripta.esbirros = ['fantasma', 'arana', 'cabeza', 'esqueleto', 'arana'];
MUNDOS.ruinas.esbirros = ['ojo', 'cabeza', 'ojo', 'calabaza', 'cuervo'];

const ORDEN_BRECHAS = ['volcan', 'pantano', 'glaciar', 'cripta', 'cueva', 'santuario', 'ruinas'];

// Modos de juego: duración, dureza y oro. Infinito: sin Rey final; cada 10 min (desde el 15) vuelve un jefe y todo sigue creciendo.
const MODOS = {
  normal:   { nombre: 'Normal', desc: '15 minutos, más monstruos', dur: 15 * 60, vida: 1, dano: 1, aparicion: 1.4, oro: 1 },
  clasico:  { nombre: 'Clásico', desc: '30 minutos, como Vampire Survivors', dur: 30 * 60, vida: 1, dano: 1, aparicion: 1, oro: 1.25 },
  infinito: { nombre: 'Infinito', desc: 'Sin final: aguanta lo que puedas', dur: Infinity, vida: 1, dano: 1, aparicion: 1, oro: 1.15 },
  dificil:  { nombre: 'Difícil', desc: '30 min; enemigos +60% vida, +35% daño, más rápidos y más', dur: 30 * 60, vida: 1.6, dano: 1.35, aparicion: 1.3, oro: 1.6, vel: 1.1 },
};
// Mapas principales: la Pradera y el Camposanto (tumbas, niebla, más oscuro)
const MAPAS = { pradera: { nombre: 'Pradera de Valdren' }, camposanto: { nombre: 'Camposanto de Valdren' },
  // tercer mapa: losas, obeliscos y candelabros; su jefe de los 15/30 min es la Gárgola madre (no el Rey)
  torre: { nombre: 'Torre de los Lamentos', jefeFinal: 'gargola', minis: [[300, 'ojo_abismo'], [600, 'coloso']],
    brechas: ['campanario', 'abismo', 'cripta', 'ruinas', 'campanario', 'abismo', 'volcan'] } };
MAPAS.camposanto.jefeFinal = 'sepulturero';   // v0.20: el Camposanto tiene su propio jefe final
// el jefe del final y su nombre dependen del mapa
const jefeFinalDe = () => (J && MAPAS[J.mapa.id] && MAPAS[J.mapa.id].jefeFinal) || AJUSTES_PARTIDA.jefeFinal;
const nombreFinal = () => JEFES[jefeFinalDe()].nombreFinal || 'Rey de las brechas';
const vencerFinal = () => JEFES[jefeFinalDe()].vencer || 'al Rey de las brechas';   // «¡Venciste …!»
const OLEADAS_TORRE = [
  [['murcielago', 2], ['rata', 2]], [['esqueleto', 2], ['murcielago', 2], ['ojo', 1]], [['esqueleto', 2], ['fatuo', 2], ['cuervo', 2]],
  [['fantasma', 2], ['ojo', 2], ['esqueleto', 2], ['curandero', 1]], [['vampiro', 2], ['fatuo', 2], ['murcielago', 3]], [['cabeza', 2], ['fantasma', 2], ['vampiro', 1], ['curandero', 1]],
  [['vampiro', 2], ['ojo', 2], ['mano', 2]], [['frankenstein', 1], ['cabeza', 2], ['fatuo', 3], ['curandero', 1]], [['abominacion', 1], ['vampiro', 2], ['ojo', 3]],
  [['frankenstein', 2], ['vampiro', 2], ['cabeza', 2], ['fantasma', 2], ['curandero', 1]], [['abominacion', 2], ['frankenstein', 1], ['mano', 3], ['vampiro', 2]],
];
const OLEADAS_CAMPOSANTO = [
  [['zombi', 2], ['cuervo', 1]], [['zombi', 2], ['esqueleto', 2], ['larva', 2]], [['esqueleto', 2], ['fantasma', 1], ['cuervo', 2]],
  [['fantasma', 2], ['arana', 2], ['zombi', 1], ['curandero', 1]], [['arana', 2], ['mano', 2], ['esqueleto', 2]], [['fantasma', 2], ['cabeza', 2], ['vampiro', 1], ['curandero', 1]],
  [['vampiro', 2], ['arana', 2], ['mano', 2]], [['cabeza', 2], ['abominacion', 1], ['vampiro', 2], ['curandero', 1]], [['frankenstein', 1], ['fantasma', 2], ['cuervo', 3]],
  [['abominacion', 1], ['vampiro', 2], ['cabeza', 2], ['arana', 2], ['curandero', 1]], [['frankenstein', 2], ['abominacion', 1], ['mano', 3]],
];
const AJUSTES_PARTIDA = { duracion: 15 * 60, cadaBrecha: 150, brechaAbierta: 45, jefeFinal: 'caballero' };

// Habilidad definitiva de cada personaje: se carga derrotando enemigos y se lanza con el botón ★ (o E / espacio)
const DEFINITIVAS = {
  caminante:  { nombre: 'Vendaval', desc: 'Ocho tajos a tu alrededor que barren a todos.' },
  maga:       { nombre: 'Lluvia arcana', desc: 'Doce meteoritos sobre los enemigos de la pantalla.' },
  caballera:  { nombre: 'Cúpula sagrada', desc: 'Invulnerable 3 s y una onda que aparta a todos.' },
  cazadora:   { nombre: 'Andanada', desc: 'Treinta y seis flechas en todas direcciones.' },
  nigromante: { nombre: 'Ejército de muertos', desc: 'Durante 6 s, cada enemigo que cae se levanta como esqueleto.' },
  barbaro:    { nombre: 'Furia', desc: 'Durante 6 s: doble daño, +30% velocidad y regeneras vida.' },
  picaro:     { nombre: 'Sombra letal', desc: 'Invulnerable 2 s mientras apuñalas a los 12 enemigos más cercanos.' },
  druida:     { nombre: 'Bosque viviente', desc: 'Raíces atrapan 3 s a todo lo que ves y recuperas un 30% de vida.' },
  bardo:      { nombre: 'Balada heroica', desc: 'Durante 8 s tus habilidades recargan un 40% más rápido y te curas.' },
  esqueleto:  { nombre: 'Danza macabra', desc: 'Veinticuatro cruces giran a tu alrededor y vuelven a ti.' },
  sanadora:   { nombre: 'Milagro', desc: 'Vida al máximo, 4 s invulnerable, el Guardián se enfurece y la luz daña a todo lo que ves.' },
  monje:      { nombre: 'Palma del dragón', desc: 'Una palma de energía que arrasa en línea recta todo lo que tienes delante.' },
  alquimista: { nombre: 'Gran transmutación', desc: 'Todo lo que ves recibe ácido; lo que muere se vuelve oro.' },
  chaman:     { nombre: 'Espíritus ancestrales', desc: 'Diez espíritus persiguen a tus enemigos y te curas un 15%.' },
  inquisidora: { nombre: 'Hoguera', desc: 'Un círculo de fuego sagrado arde a tu alrededor 4 segundos.' },
  carnicero:  { nombre: 'Matanza', desc: 'Doce hachas salen en espiral y te curas un 20% de vida.' },
  liche:      { nombre: 'Noche eterna', desc: 'Todo lo que ves recibe daño de sombra y queda lento 4 s; te curas por cada uno.' },
};
