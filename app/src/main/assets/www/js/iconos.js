'use strict';
// ─── Iconos: identidad para cada elemento, habilidad, objeto, reliquia, mejora y logro ───
// Arte de las reliquias e iconos de PokéBonk (Charcher / JayElDragon), con permiso: assets/iconos.
// (Se dejaron fuera los que tienen marcas de Pokémon.)
const ICONO_ELEM = { fuego: 'st-burn', hielo: 'st-frozen', rayo: 'st-para', veneno: 'st-poison', sombra: 'st-curse', luz: 'st-stun', roca: 'map-rock', viento: 'st-pull', agua: 'st-wet' };
const ICONO_HAB = {
  bola_fuego: 'streak', esquirla: 'c-crystal', cadena: 'weather', nube: 'u-venom', cuchillas: 'c-feather', pilar: 'map-rock', lanza: 'l-star',
  murcielagos: 'l-dragon', ola: 'c-shell', tajo: 'r-scythe', meteoro: 'r-meteor', escudo: 'r-aegis', flecha: 'target', esqueletos: 'map-boss',
  torbellino: 'e-cyclone', dagas: 'c-fang', enredadera: 'st-root', cancion: 'e-whistle',
  agua_bendita: 'w-agua', latigo: 'w-latigo', hacha: 'w-hacha', cruz: 'w-cruz', grimorio: 'w-grimorio', relampago: 'w-rayo', drenar: 'w-colmillos', granada: 'w-granada', espinas: 'w-espinas', haz: 'w-haz',
  martillo_sagrado: 'w-martillo', grito_guerra: 'w-cuerno', lluvia_flechas: 'w-lluvia', calavera_aullante: 'w-calavera', enjambre: 'w-avispa', acorde: 'w-acorde', bomba_humo: 'w-humo', nova_helada: 'w-nova',
  estocada: 'w-estocada', filo_cruzado: 'w-filo', corte_viento: 'w-corte', escudo_arrojadizo: 'w-escudo', aura_sagrada: 'w-aura', embestida: 'w-embestida',
  flecha_explosiva: 'w-flecha-ex', disparo_perforante: 'w-perforante', halcon: 'w-halcon', golpe_sismico: 'w-sismico', balada: 'w-balada', nota_cortante: 'w-nota', tambor: 'w-tambor',
  bendicion: 'w-bendicion', rafaga_punos: 'w-puno', frasco_acido: 'w-acido', totem: 'w-totem', ballesta: 'w-ballesta',
};
const ICONO_OBJ = { fuerza: 'c-knuckle', prisa: 'u-hourglass', alcance: 'research', botas: 'dash', corazon: 'st-charm', iman: 'c-lodestone', suerte: 'u-clover', armadura: 'st-shield',
  vela: 'vela', pergamino: 'mission', carcaj: 'o-carcaj', caliz: 'o-caliz', piedra: 'o-piedra', herradura: 'o-herradura', sello: 'o-sello', coraza_espinas: 'o-espinas', talisman: 'o-talisman', anillo: 'c-amber', calavera: 'maldicion', capa: 'u-mask', colmillo: 'c-fang',
  rosa_vientos: 'x-rosa', cristal_mana: 'x-cristal', juramento: 'x-juramento', ojo_halcon: 'x-ojo', filacteria: 'x-filacteria', sed_sangre: 'x-sed', sombra_furtiva: 'x-sombra', raices: 'x-raices',
  estribillo: 'x-laud', chi: 'x-chi', piedra_filosofal: 'x-piedra', espiritu_animal: 'x-lobo', sello_condena: 'x-sello', huesos_rotos: 'x-hueso', pacto_almas: 'x-alma', gancho: 'x-gancho', vinculo: 'x-vinculo' };
const ICONO_REL = { corazon_brecha: 'rift', ojo_vacio: 'l-abyss', reloj_roto: 'l-clock', caliz: 'l-chalice', corona: 'e-crown', prisma: 'e-prism', espejo: 'u-mirror', ancla: 'u-scale', lupa: 'r-lens' };
const ICONO_MEJ = { vigor: 'st-charm', poder: 'c-knuckle', celeridad: 'dash', sabiduria: 'research', fortuna: 'treasure', atraccion: 'c-lodestone', presteza: 'u-hourglass', segunda_vida: 'vela', alcance_proy: 'o-carcaj', rebote: 'o-rebote', reflejos: 'u-mask', coraza: 'st-shield', precision: 'u-clover', recuperacion: 'st-charm', relanzar: 'mission' };
const ICONO_LOGRO = { primera: 'exp-flag', k500: 'map-boss', k3000: 'map-boss', k15000: 'map-boss', brecha1: 'map-portal', brecha10: 'map-portal', t5: 'u-hourglass', t10: 'u-hourglass',
  rey: 'crown', cofres25: 'treasure', santuarios15: 'map-shrine', desafio3: 'map-challenge', nivel30: 'level', evo: 'blessing', sin: 'e-twin', maldito: 'maldicion',
  eco: 'l-abyss', colosal: 'maldicion', invasor: 'map-cursed', aberrante: 'mutacion', comp: 'research' };
const IMG_ICONO = {};
const imgIcono = n => IMG_ICONO[n] || (IMG_ICONO[n] = Object.assign(new Image(), { src: 'assets/iconos/' + n + '.png' }));
const urlIcono = n => 'assets/iconos/' + n + '.png';
const iconoDe = o => (o.tipo === 'union' ? ICONO_HAB[UNIONES[o.id].a] : o.tipo === 'tienda' ? o.ico : o.tipo === 'limite' ? LIMITE.find(l => l.id === o.id).ico : o.tipo === 'arcana' ? ARCANAS[o.id].ico : o.tipo === 'hab' || o.tipo === 'evo' ? ICONO_HAB[o.id] : o.tipo === 'obj' ? ICONO_OBJ[o.id] : o.tipo === 'rel' ? ICONO_REL[o.id] : o.tipo === 'cura' ? 'st-charm' : o.tipo === 'mut' ? 'mutacion' : null);
// dibuja un icono en el lienzo (si todavía no cargó, no dibuja nada)
function pintarIcono(n, x, y, s, g = ctx) { const im = imgIcono(n); if (im.complete && im.naturalWidth) g.drawImage(im, x, y, s, s); return im.complete && im.naturalWidth; }
