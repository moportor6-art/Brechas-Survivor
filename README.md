# Brechas Survivor

Juego propio tipo survivor (Android y navegador). Sobrevive 15 minutos en la Pradera de Valdren; cada pocos minutos
se abre una **brecha** a otro mundo: entras, vences a su jefe y vuelves con una **sinergia**, una **evolución** o una
**reliquia**. A los 15 minutos llega el **Rey de las brechas**.

## Fase 1 (esta versión)

- **6 personajes LPC con pasiva propia:** Caminante (+15% experiencia), Maga (+20% área, -10% recarga, 85 de vida),
  Caballera (130 de vida, -2 de daño recibido, más lenta), Cazadora (+12% crítico, +10% velocidad), Nigromante (cada 20
  derrotados se cura y gana daño) y Bárbaro (+25% daño, 120 de vida, -10% área). Después eliges tu primera habilidad.
- **Sonido:** ~50 efectos (disparo propio de cada elemento, golpes, críticos, monedas, cofres, nivel, jefes, brecha,
  terremoto, fusión, victoria…) del port de Godot de JayElDragon y de PXVLO, con permiso. Volumen en Opciones.
- **Cosas en la Pradera (estilo Megabonk, arte de PokéBonk):** te quedas encima y se llena una barra.
  Santuarios (bendición al azar), Altar de la codicia (más enemigos, más oro y experiencia), Altar del desafío (invoca a
  un jefe de brecha; al vencerlo da recompensa de brecha y oro), menas de oro, arbustos de bayas (curan y vuelven a
  crecer), jaulas (el prisionero te enseña algo) y cofres que cuestan oro (cada vez más). Los enemigos sueltan oro.
- **9 elementos** con efecto propio en cada golpe: fuego (quema), hielo (ralentiza), rayo (salta), veneno (se acumula),
  sombra (roba vida), luz (crítico y más daño a jefes), roca (aturde), viento (empuja), agua (ralentiza y cura).
- **9 habilidades** (proyectil, cadena, aura, órbita, pilar, lanza, buscadores, ola) con 5 niveles y **8 objetos**;
  hasta 6 de cada uno. Al subir de nivel eliges 1 de 3.
- **Mundo generado con WorldGen** (`js/worldgen.js` + `js/mundo.js`): cada partida es una Pradera nueva (isla con
  árboles, rocas, ruinas y casas) y cada brecha genera su arena con obstáculos de su mundo (rocas y obsidiana, árboles
  secos y troncos, lápidas y sarcófagos, columnas y muros). Se valida que el 97% del suelo se pueda recorrer.
  Los obstáculos frenan al jugador y a los enemigos; los disparos los atraviesan.
- **Arte del mundo de PokéBonk** (Charcher, con permiso; `tools/recursos_pokebonk.py`): cada mundo con su suelo,
  senderos, acantilado en la orilla y sus objetos. Pradera: robles, pinos, sauces, cerezos, arces, abedules, arcos y
  pilares de ruina con musgo, rocas, troncos, flores y hongos, con senderos que salen del centro. Brechas: volcán con
  lava, cristales y obsidiana; pantano con sauces y manglares; cementerio con árboles muertos, obeliscos y lápidas;
  desierto con ruinas, cactus y estatuas. Los personajes pasan por detrás de árboles y rocas.
- **Efectos KanaWorks** (`tools/vfx_kana.py`, 32 efectos): proyectiles animados, destello del elemento en cada golpe,
  rayos que caen, pilares de roca, aura tóxica, cuchillas de viento, lanza y ola, explosiones de las sinergias,
  carga de los jefes antes de embestir o saltar, rayo al llegar y explosión al morir, portal en remolino,
  columna de luz al subir de nivel y aura al evolucionar.
- **Enemigos LPC:** zombi, esqueleto, goblin, lobo y orco; un orco jefe cada minuto.
- **Brechas** cada 2:30 (duran 45 s abiertas, con flecha en el borde): Fragua del volcán (Minotauro),
  Pantano podrido (Troll), Cripta helada (Liche) y Ruinas de otro tiempo (Caballero sin nombre). Cada jefe tiene
  patrones: embestida, salto, anillo de disparos e invocación.
- **Recompensas de brecha** (eliges 1 de 3):
  - **Evolución:** habilidad al nivel 5 + su objeto (Meteoro, Ventisca, Juicio del trueno, Pantano, Huracán,
    Terremoto, Lanza solar, Enjambre, Maremoto).
  - **Sinergia:** dos habilidades se funden. Cada golpe suma el elemento de la otra, las dos pegan +30% y cada 4 s
    sale el ataque combinado. Las 36 parejas tienen nombre (Magma, Tormenta helada, Eclipse…).
  - **Reliquia:** Corazón de brecha, Ojo del vacío, Reloj roto, Cáliz de sangre, Corona del errante, Prisma, Espejo,
    Ancla, Ojo de halcón.
- **App:** pantalla completa, botón Atrás (pausa / cierra ventanas / pregunta al salir), actualizador que baja solo lo
  que cambió (Opciones), récords guardados en el teléfono.

## v0.6

- **Habilidad propia por personaje** (ya no se elige al empezar): Caminante → Tajo errante, Maga → Meteorito arcano,
  Caballera → Escudo sagrado (bloquea golpes), Cazadora → Flechas, Nigromante → Esqueletos aliados,
  Bárbaro → Torbellino. Cada una evoluciona (Tajo del vacío, Lluvia de estrellas, Égida, Lluvia de flechas, Legión,
  Tormenta de acero) y solo le sale a su dueño.
- **Progreso entre partidas:** el oro que recoges se guarda; *Mejoras* permanentes (vida, daño, velocidad,
  experiencia, oro, alcance, recarga, segunda vida); *Logros* con premio y 3 *misiones diarias*. Cazadora, Nigromante
  y Bárbaro se desbloquean con su logro o con oro.
- **Opciones de gráficos:** límite de FPS (30–sin límite), calidad de efectos (alta/media/baja, también baja la
  resolución), modo batería (automático al 20%), números de daño, temblor de cámara, DPS en vivo y contador de FPS.
- **Más brechas y enemigos:** Glaciar aullante (Lobo de escarcha), Cueva de cristal (Rey lagarto) y Santuario
  olvidado (Jabalí ancestral); enemigos nuevos rata, lagarto, calabaza, vampiro (se cura al morder), jabalí y
  Frankenstein, y esbirros propios en cada brecha.

## v0.7 — lo propio de Brechas

- **Anomalías:** cada brecha puede venir alterada (Tiempo roto, Horda, Gravedad rota, Oscuridad, Frenesí, Volátil,
  Jefe colosal). El portal se tiñe y avisa el riesgo (☠). Más riesgo = más oro y, desde ☠☠, una carta extra.
- **Invasión:** si dejas que una brecha se cierre, su mundo invade la pradera con esbirros y su jefe debilitado.
- **Eco del caído:** tu partida anterior (de 2 min o más) aparece como jefe en una brecha especial, con su personaje y
  ataques sacados de sus habilidades. Al vencerlo te deja su habilidad propia como *Legado*.
- **Definitivas:** botón ★ (o E / espacio), se carga derrotando enemigos: Vendaval, Lluvia arcana, Cúpula sagrada,
  Andanada, Ejército de muertos y Furia.
- **Jefes con ataques propios:** Lobo (aullido helado que ralentiza), Rey lagarto (cadena de rayos y coraza de
  cristal inmune), Jabalí (triple embestida).
- **Compendio:** enemigos, jefes, habilidades, evoluciones y las 36 sinergias que vas descubriendo. 4 logros nuevos.

## v0.8 — HUD editable y Gráficos

- **Editar HUD** (en la pausa, igual que en el port de DBZ): cada pieza (experiencia, reloj, datos, vida,
  habilidades, objetos, DPS, FPS, barra del jefe, avisos y los botones ★ y II) se arrastra, se agranda o gira con dos
  dedos, cambia de opacidad o se oculta. Se guarda en el teléfono.
- **Gráficos** (menú, Opciones y pausa): límite de FPS 30/60/90/120/sin límite (en la app la pantalla cambia a
  90/120 Hz si la admite), resolución, partículas, efectos KanaWorks, temblor, números de daño, DPS, contador de FPS
  y modo batería (apagado, encendido o automático al 20% leyendo la batería del teléfono).
- La triple embestida del Jabalí ancestral rompe árboles y rocas.

## v0.9

- **Música** de los autores de PokéDive y del port de JayElDragon (con su permiso): una pista por mundo, jefe, Rey
  de las brechas, victoria y menú; cruce suave, baja en la pausa y se calla con la app en segundo plano. Volumen en Opciones.
- **Guardar partida:** se guarda sola (cada 15 s, al pausar y al salir de la app). *Guardar y salir* en la pausa y
  *Continuar* en el menú; *Rendirse* termina y cobra el oro.
- **Minimapa** (isla, tú, brechas, cofres, altares, jefes; se mueve con Editar HUD) y **zoom de cámara** en Gráficos.
- **Tutorial:** consejos cortos la primera vez que pasa cada cosa. Se apagan o se vuelven a ver en Opciones.
- **Mando:** stick/cruceta para moverte, A/Y definitiva, Start pausa, B atrás; en los menús, foco con stick y A para elegir.
- **3 personajes nuevos:** Pícaro (dagas envenenadas que vuelven), Druida (enredaderas que atrapan y curan) y Bardo
  (onda de trueno), con su evolución, definitiva y logro para desbloquearlos.
- **Maldiciones** (después de vencer al Rey): 5 niveles de enemigos más duros con +20% de oro por nivel.
- **Trajes:** dos colores más por personaje, comprados con oro.
- **Cooperativo local:** dos jugadores en la misma pantalla (teclado WASD/flechas, dos mandos, o la pantalla partida
  en el teléfono con un joystick por mitad). Comparten nivel y objetos; cada uno tiene su vida, su habilidad y su ★.
- **Balance:** Caminante, Maga, Pícaro y Bardo empezaban débiles; maldiciones algo más suaves.

## v0.9.1 / v0.9.2 — identidad visual

- Cristales de experiencia (azul, verde, rosa y dorado) y monedas con sprites de PokéBonk, con brillo, flote y destello.
- Iconos propios para las 18 habilidades (con su elemento), 8 objetos, 9 reliquias, 8 mejoras, logros y misiones; en
  el HUD, las cartas, la pausa, el compendio y el menú. Datos del HUD (nivel, bajas, brechas, oro) con icono.
- Estados sobre los enemigos (quemado, envenenado, ralentizado, atrapado) y cofre con tesoro en vez de cajas de colores.

## v0.9.3 — rendimiento y efectos

- El suelo (isla, caminos, adornos y sombras) se pinta una vez en trozos de 512 px y se copia: antes se redibujaba
  entero en cada cuadro. Sin `ctx.filter` (en Android es lentísimo): destellos y tintes con hojas precalculadas.
- HUD, números de daño y avisos en caché; efectos sin save/restore. En la prueba: ~31 ms → ~16 ms por cuadro.
- Efectos KanaWorks más cortos (golpes 0.5 s en vez de 2.1 s) y con desvanecido; partículas redondas con brillo que
  caen y se apagan; brillos de cristales suaves. Arreglado: el personaje caminando hacia arriba se veía de frente.

## v0.9.4 — monstruos propios

- 10 monstruos no humanos dibujados píxel a píxel (`tools/monstruos.py` + PixelHand): baba del prado, de magma y
  lodo podrido (avanzan a brincos), murciélago y murciélago de cristal (zigzag), fantasma, fuego fatuo, fatuo de
  escarcha y ojo errante (flotan translúcidos) y seta andante. Cada brecha tiene ahora sus esbirros propios.
- Jefes y élites con aura de su elemento bajo los pies.

## v0.10 — tono oscuro y sangre

- Ambiente oscuro: cada mundo con su luz sombría (un relleno en modo multiplicar), viñeta, niebla roja que sube con
  la noche y la Maldición, y luces propias (jugador, portal, altares, fatuos, jefes, proyectiles). Los efectos brillan encima.
- Sangre: gotas al golpear y al morir y manchas que quedan en el suelo (se estampan en los trozos ya pintados: cero
  coste por cuadro). Roja, negra, verde o morada según el enemigo; esqueletos y espectros sueltan polvo. Ajustes:
  Normal / Reducida / Sin sangre, y Ambiente oscuro sí/no, en Gráficos.
- Interfaz en negro, vino y hueso.

## v0.11 — mecánicas

- Subida de nivel con **Rerrolar** (2), **Saltar** (2, te curas 15%) y **Desterrar** (1, esa carta no vuelve); la
  carta dice qué cambia (Daño 18→24 · Cantidad 1→2…).
- **Eventos de oleada** cada 70–100 s: enjambre de murciélagos que cruza, cerco que te rodea y marea de babas.
- **Minijefes:** el Carnicero (5:00) y la Madre de las babas (10:00), con cofre de recompensa.
- **Objetos en el suelo:** corazón (cura 30%), imán, reloj (congela 4 s) y bomba de sangre (limpia la pantalla).
- **Élites con atributo** (Veloz, Blindado, Vampírico, Explosivo) que sueltan un cofre de élite.
- **Tabla de daño por arma** al terminar (daño, DPS y bajas).
- Enemigos grandes y jefes ensangrentados (`tools/lpc_componer.py`).

## v0.12 — monstruos macabros y powerups

- Los 10 monstruos rehechos con paleta sombría y detalles grotescos (dientes, cuencas vacías, venas, pus) y 6
  nuevos: araña de cripta, cuervo carroñero, larva, abominación, cabeza flotante y mano cortada. Entran en las
  oleadas de la pradera y en los esbirros del pantano, la cripta, las ruinas y el Eco.
- Powerups (como en Vampire Survivors): corazón, imán, reloj, bomba de sangre, bolsa de oro, cristal mayor, escudo
  divino (6 s invulnerable), rabia (doble daño 10 s) y frenesí (recarga rápida 10 s).
- **Braseros** en la pradera: velas que se rompen con los ataques y sueltan un powerup (la puntería no los elige).
- Caballera: Escudo sagrado más fuerte (era la que menos aguantaba en las simulaciones).

## v0.13 — modos, Camposanto y jefes duros

- **Modos:** Normal (15 min), **Clásico** (30 min, oleadas a mitad de ritmo), **Infinito** (sin final; el Rey vuelve
  cada 10 min) y **Difícil** (+60% vida, +35% daño, más rápidos y más enemigos, +60% oro). Se eligen arriba al elegir personaje.
- **Segundo mapa: el Camposanto de Valdren** (arte de cementerio de PokéBonk + ruinas): más oscuro, con niebla, música
  de cripta y oleadas propias (fantasmas, arañas, manos, cabezas, abominaciones…).
- **Jefes:** su vida escala con el tiempo y tu nivel (antes al minuto 12 caían en 1 s; ahora ~17–25 s) y a media vida
  **se enfurecen** (atacan 50% más seguido y corren más). Los enemigos comunes también endurecen más pasados los 10 min.
- Cofres de élite: 1, 2 o 3 premios seguidos (como los cofres de Vampire Survivors). 3 logros nuevos (Clásico,
  Difícil, 25 min en Infinito).

## v0.14 — menú y HUD nuevos

Rediseño reuniendo lo mejor de los ports (PokéSurvivor, One Piece, DBZ y PokéBonk):
- **Menú:** el mapa elegido vivo detrás (monstruos paseando, cámara lenta, penumbra), logo, tu personaje animado en
  una vitrina, botón Jugar grande, accesos con icono (Mejoras, Trajes, Logros, Compendio, Opciones), oro y récord
  arriba y silencio rápido de efectos y música.
- **Preparar la incursión:** una sola pantalla con mapa (miniatura), modo, personaje (tarjetas con cinta de
  BLOQUEADO), ficha del personaje (vida, habilidad, pasiva y definitiva), cooperativo y maldición, y la barra fija
  Volver / ¡A la brecha! (o Comprar si está bloqueado).
- **HUD:** experiencia a lo ancho arriba, panel con retrato, nivel y vida con rastro de daño, bajas/brechas/oro con
  icono, reloj en placa, casillas redondeadas por elemento, barra de jefe con calavera y marca de furia, avisos sobre
  cinta y barra de vida bajo los pies cuando te falta. Todo sigue editable con Editar HUD.
- **Pausa:** tu build con iconos y una ficha de estadísticas (vida, daño, recarga, área, velocidad, crítico, imán,
  armadura, oro, bajas, maldición).

## v0.14.1 — actualizaciones solo de lo que cambia

- El actualizador ya bajaba archivo por archivo, pero el manifiesto contaba `app/build.gradle` como parte nativa y
  cada publicación cambia ahí el número de versión: eso obligaba a bajar la APK completa (~29 MB) siempre. Ahora la
  línea de la versión no cuenta (`.github/scripts/manifiesto.py`), así que si solo cambia el juego se bajan solo
  los archivos distintos. La APK completa se pide únicamente cuando cambia de verdad la parte nativa (Java,
  recursos, Gradle). Compatible con la build 20: desde ella, las siguientes ya llegan por archivos.

## v0.41.1
- Cofres: los de pago del mapa (los que piden oro) vuelven a su dibujo y tamaño de siempre; en v0.40 habían heredado el cofre nuevo y salían gigantes. El cofre de jefe queda algo mayor que los de pago y el de élite, un poco menor.

## v0.41 — Agua bendita visible y balance del final
- **Agua bendita** con pixelfx en dorado: el frasco vuela en arco, salpica al caer y deja un charco consagrado con ondas; su evolución (Fuente sagrada) lleva una fuente en el centro.
- Balance (medido con partidas AFK simuladas):
  - **Escudo de los santos**: el escudo que vuelve solo te cubre una vez cada 5 s (antes: 266 bloqueos en 3 min y ninguna muerte quieto).
  - **Armadura**: cada golpe hace al menos el 35% de su daño (antes podía quedar en 1).
  - **Daño enemigo**: en la segunda mitad de cada modo sube poco a poco hasta +50% al final (Normal: desde el minuto 7:30).
  - Resultado: la misma Caballera quieta pasa de 0 a 6-8 muertes en 3 min al final; el principio de la partida no cambia.

## v0.40 — Alcance, rebote y cofres
- Escudo, Cruz y Dagas (bumerán) solo llegaban a ~110 px antes de volver: ahora llegan hasta el enemigo al que apuntan.
- El **Escudo arrojadizo rebota** de verdad entre 3 enemigos (su evolución, 5) antes de volver; su descripción ya lo decía.
- Mejoras permanentes nuevas: **Alcance** (+10% alcance de proyectiles y de apuntado por nivel, máx. 5) y **Rebote** (los proyectiles rebotan a 1-3 enemigos más). Se ven en la pausa.
- Cofres más grandes: el de élite y el de jefe usan el cofre de pixelfx (×2.4) con un haz dorado encima, y se abren con su animación al recogerlos. Los demás objetos del suelo pasan de 18 a 26 px.

## v0.39 — Estadísticas que faltaban y auto-apuntado
- **Esquiva unificada**: personaje (Monje) + Capa sombría + mutaciones + mejora Reflejos en una sola tirada, con **tope de 60%**.
- 7 pasivas nuevas (iconos con PixelHand): **Carcaj ligero** (+10% velocidad de proyectil), **Cáliz carmesí** (robo de vida 1% del daño, máx. 4/s), **Piedra de afilar** (+15% daño crítico), **Herradura** (+10% suerte: más monedas y oro, y a veces 4 opciones al subir), **Sello del cazador** (+12% daño a élites y jefes), **Coraza de espinas** (devuelve daño a quien te toca) y **Talismán de barrera** (escudo de 10 por nivel que se recarga tras 8 s sin golpes).
- Pausa: ahora muestra esquiva, regeneración, duración, cantidad, velocidad de proyectil, robo de vida, suerte, daño a élites, espinas y barrera.
- Mejoras permanentes nuevas: **Reflejos** (+2% esquiva), **Coraza** (+1 armadura), **Precisión** (+2% crítico), **Recuperación** (+0.1 vida/s) y **Más opciones** (+1 relanzar y +1 saltar).
- **Auto-apuntado revisado arma por arma**: la Lanza de luz (y su versión en cruz), la Ola, el Rayo lunar, el Látigo y las Hachas iban hacia donde mirabas; ahora siguen el modo de apuntado (automático: al enemigo más cercano).

## v0.38 — Auditoría de diseño, arma por arma
- Se revisaron las 54 armas en 6 cuadros cada una. 22 seguían con aros, líneas o círculos de canvas; ahora usan pixelfx:
  - Esquirla: lanza de hielo que estalla en esquirlas. Nube tóxica: nube venenosa real. Aura sagrada: escudo divino.
  - Rayo lunar: haz lunar azulado que gira. Lanza de luz y Disparo perforante: haz dorado.
  - Pilar y Golpe sísmico: púas de tierra (sin los triángulos grises). Torbellino: solo el giro de pixelfx.
  - Enredadera: látigo de liana y raíces que atrapan. Drenar: robo de vida (sin línea ni colmillos de canvas).
  - Canción: círculo de runas. Acorde: trueno. Grito de guerra y Tambor: golpe de tierra. Bendición: columna de bendición. Balada: anillo de curación.
  - Frasco de ácido: salpicadura de ácido. Estocada: estocada. Embestida: tajo pesado y golpe contundente. Grimorio: orbe arcano bajo cada libro.
- Los efectos se cargan solo para las armas que llevas (todo junto ocuparía ~110 MB de memoria en el móvil).
- Corregido: el límite para no amontonar efectos usaba el reloj de la partida anterior y a veces los bloqueaba.

## v0.37 — Efectos de pixelfx y proyectiles en pixel art
- **pixelfx** (github.com/patch-gg/pixelfx, MIT): 23 efectos exportados con `tools/pixelfx_exportar.py` (recortados y con menos cuadros, 3.7 MB).
  - Proyectiles: Calavera aullante = calavera en llamas de alma (morada), murciélagos, halcón y bola de fuego con estela.
  - Al lanzar: tajo, doble corte, giro del torbellino, ráfaga de dagas, latigazo, nova de escarcha, curación, nube de humo, invocación de esqueletos y golpe de martillo del sísmico.
  - Al golpear: rayo del cielo, castigo sagrado, púas de tierra, explosiones, estallido oscuro, espinas, salpicadura y chispas de impacto. Los golpes de unión usan el pilar sagrado y el rayo.
- Las piezas que se dibujaban con figuras de canvas (hueso, nota, hacha, cruz, escudo, daga, flecha, cuchilla, puño, martillo, meteoro, avispa) ahora son sprites hechos con PixelHand (`tools/proyectiles.py`); el corte de viento usa el VFX de KanaWorks. El dibujo antiguo queda solo de respaldo.

## v0.36 — Uniones de verdad
- Antes la unión solo daba ×2.2 al primer arma y borraba la segunda (sin cambio visual). Ahora **las dos siguen atacando** (×1.5 cada una) y la absorbida **no ocupa hueco**.
- Cada unión tiene **golpe propio cada 7 s** (cortes en cruz, rayos del cielo, remolino, lluvia de impactos, ondas o columna) en su color.
- Diseño: los proyectiles de las armas unidas brillan con el color de la unión, dos emblemas giran a tu alrededor (más brillantes cuando el golpe está listo) y el HUD muestra un solo icono con ∞ y marco del color.
- De 5 uniones (2 imposibles de conseguir) a **21**: al menos una por clase. Juicio de acero y Biblioteca en llamas se corrigieron para que se puedan lograr.

## v0.35 — Brechas aberrantes y mutaciones
- Desde la 2.ª brecha, un 30% sale **aberrante** (nunca dos seguidas): **Entraña viva**, **Vacío estelar** o **Colmena carmesí**, cada una con su tinte.
- Dentro no hay jefe al llegar: hay **3 núcleos** que paren aberraciones. Al romperlos sale la aberración madre: **Corazón de la brecha**, **Devorador del vacío** o **Reina de la colmena**.
- 9 aberraciones con mecánica: tumor que revienta en lenguas, lengua que salta, racimo de ojos que escupe, parpadeo que se teletransporta, estrella con anillo de balas, boca del vacío que te arrastra, zángano rápido, obrera con escudo de quitina y larva que eclosiona.
- Sprites procedurales propios (tools/aberraciones.py, con semilla, pasados por PixelHand).
- Premio: +60 oro y **mutaciones** (8, fuertes pero con un precio) junto a 2 premios normales. Se ven en la pausa. Logro nuevo: cierra 3 brechas aberrantes.

## v0.34 — Sanadora y su Guardián
- Nueva clase **Sanadora** (apoyo divino, hoja LPC propia + 2 trajes). Cura +50%. Se desbloquea curando 1500 de vida en total (o 500 de oro).
- **Bendición** (propia): pulso de luz que cura, daña cerca y bendice al Guardián (+30% daño, dispara más rápido). Evoluciona con **Vínculo sagrado** en **Gracia divina**.
- **Guardián**: esqueleto arquero permanente (hoja LPC propia) que la sigue, dispara solo y sube con su nivel. Aprende solo: Flecha triple (5), Flecha de fuego (10), Lluvia de huesos (15), Flecha perforante (20), Furia (25), Protector (30). Sus datos se ven en la pausa y su nivel sobre la cabeza.
- Pasiva exclusiva **Vínculo sagrado**: +20% daño del Guardián por nivel; sus flechas a veces te curan.
- Definitiva **Milagro**: vida al máximo, 4 s invulnerable, Guardián furioso y luz en toda la pantalla.
- Aprende: agua bendita, aura sagrada, haz, balada, lanza de luz y cruz.

## v0.33 — Monstruos con mecánicas
- Normal: 15 min con más monstruos. Clásico y Difícil: 30 min.
- Cada monstruo tiene conducta propia (arqueros esqueleto, goblin ladrón, aullido de lobos, escudo de orco, babas que se dividen, fantasmas intangibles, fatuos kamikaze, láser del ojo, telarañas, picado del cuervo, agarre de la mano, zombis que reviven, vampiro que se teletransporta, embestida del jabalí, escupitajo del lagarto, semillas de calabaza…).
- Élites nuevos: Escudero, Invocador, Gélido, Espejo. Enemigo nuevo: Curandera de la brecha (cura a los demás).

## v0.32
- Pasivos exclusivos (js/exclusivos.js): cada personaje tiene uno que solo le sale a él (carta dorada «✦ Exclusivo de…», ícono PixelHand propio). En las clases con habilidad propia, además es lo que la evoluciona.
  - Caminante: Rosa de los vientos (caminar carga el tajo) · Maga: Cristal de maná (hechizos dobles) · Caballera: Juramento (bloquear cura y da daño) · Cazadora: Ojo de halcón (daño a lo lejano y presa marcada) · Nigromante: Filacteria (más esqueletos que explotan) · Bárbaro: Sed de sangre (más daño y velocidad con poca vida) · Pícaro: Sombra furtiva (crítico seguro tras no recibir daño) · Druida: Raíces profundas (quieto regeneras y aguantas) · Bardo: Estribillo (recargas rápidas cada 5 s) · Monje: Chi interior (las esquivas cargan una ráfaga doble) · Alquimista: Piedra filosofal (oro o cristales extra, charcos más largos) · Chamán: Espíritu animal (un lobo espiritual) · Inquisidora: Sello de condena (los que arden reciben más daño) · Osario: Huesos rotos (astillas al recibir daño) · Liche: Pacto de almas (+daño cada 50 bajas) · Carnicero: Gancho (atrapa y aturde al enemigo grande).
- Se ven en Preparar y en el compendio. El ataúd secreto ahora siempre encuentra sitio.

## v0.31
- Daño al entorno (js/entorno.js): el suelo queda quemado, agrietado, escarchado, con ácido, chamuscado o manchado según el elemento; árboles y rocas se sacuden, sueltan hojas o piedras, arden y se rompen (tocón quemado o escombro). Lo hacen el Meteorito, el Frasco de fuego, el Pilar y el Golpe sísmico, la Embestida, el Martillo, la Nova, los rayos, las explosiones, las erupciones de las sinergias y los saltos de los jefes. Se apaga en Gráficos → Ambiente.
- 4 clases nuevas (hojas LPC con 2 trajes cada una), cada una con habilidad propia, definitiva, pasiva, lista de armas y misión para desbloquearla (o comprarla):
  - Monje (Ráfaga de puños, Palma del dragón; esquiva): llega al nivel 30.
  - Alquimista (Frasco de ácido, Gran transmutación; +duración y +oro): une dos armas.
  - Chamán (Tótem del trueno, Espíritus ancestrales; regenera): sobrevive a 5 eventos de mapa.
  - Inquisidora (Ballesta sagrada, Hoguera; +crítico y +daño a jefes): vence al Sepulturero.
- 2 logros nuevos (romper 50 árboles o rocas; desbloquear las 4 clases).

## v0.30
- Cada habilidad se ve como lo que dice su nombre: el Meteorito arcano es una roca ardiente que cae en diagonal con estela; el Pilar de roca y el Golpe sísmico hacen brotar picos de piedra; el Torbellino da la vuelta completa con el hacha; la Enredadera lanza lianas verdes; los Colmillos muerden; el Rayo lunar es luz de luna; el Martillo sagrado cae del cielo; la Lluvia de flechas son flechas que caen y se clavan; la Bomba de humo suelta humo; la Calavera aullante es una calavera; el Corte de viento una media luna; la Nota cortante una corchea; el Halcón un halcón en picada; los Murciélagos más grandes; la Embestida levanta polvo.
- Nombres sin repetir: evoluciones renombradas (Andanada del cazador, Tormenta de cristal, Falla abismal, Escudo de los santos, Luna doble, Era de hielo, Nube de murciélagos) y la sinergia Sombra+Luz ahora es Crepúsculo (Eclipse queda para el evento).

## v0.29
- Menú ordenado: botón «⏻ Salir» en el menú principal (con confirmación; en la app cierra el juego) y «↻ Jugar otra vez» en la pantalla final.
- Opciones por pestañas: Juego (apuntado, arcanas, consejos), Sonido (música, efectos, vibración), Pantalla (abre Gráficos), Controles (táctil, teclado, mando y cooperativo) y Datos (respaldo, historial, créditos, versión y actualizaciones).
- Gráficos agrupado: Rendimiento, Cámara y orientación, Ambiente, HUD y Accesibilidad.
- La pausa abre Opciones completas (y vuelve a la pausa). El botón Atrás funciona en todas las ventanas (respaldo, historial, créditos, salir) y en el menú pide salir.

## v0.28
- Clases estrictas: cada personaje solo aprende lo propio de su oficio. Caminante (espadachín): espadas, hachas y frascos; Maga: magia; Caballera (paladina): martillo, lanza y cruz sagradas, agua bendita, escudo arrojadizo, aura y embestida; Cazadora: arco, trampas y halcón; Nigromante: sombra, sangre y huesos; Bárbaro y Carnicero: fuerza bruta; Pícaro: venenos, trampas y puñaladas; Druida: naturaleza, tormenta y luna; Bardo: música y trueno.
- 13 armas de clase nuevas con evolución, ícono PixelHand y sonido: Estocada, Filo cruzado, Corte de viento, Escudo arrojadizo, Aura sagrada, Embestida, Flecha explosiva, Disparo perforante, Halcón, Golpe sísmico, Balada curativa, Nota cortante y Tambor de guerra.
- Las auras usan el efecto de su elemento (antes todas el de veneno). Balance por simulación: Halcón +80%, Nota cortante +30%, Aura sagrada −15% (además cura).

## v0.27
- Cada sinergia ataca según su nombre (js/sinergias.js): Tornado ígneo/Ventisca/Tifón… un tornado que avanza y arrastra; Vapor/Humo negro/Plaga… una nube que se queda y frena; Plasma/Juicio/Electrocución… rayos en cadena; Magma/Géiser/Glaciar/Cristal… columnas que brotan del suelo; Granizo y Llama infernal… lluvia del cielo; Aurora/Purga/Arcoíris… un haz que atraviesa; Eclipse/Halo/Sol naciente… una onda (Imán terrestre y Abismo además atraen); Espectros… fantasmas que persiguen.
- Al lanzarse se ve el nombre de la sinergia; la carta y el compendio dicen qué forma tiene.
- Arreglo: solo los Murciélagos de sombra curan al golpear (el Enjambre también lo hacía).

## v0.26.1
- Auditoría visual de las armas: las arrojadizas (dagas, flechas, hachas, cruces) ahora miden 1.8× y llevan contorno oscuro; órbitas (cuchillas y páginas del grimorio) más grandes; los Murciélagos de sombra son murciélagos de verdad y el Enjambre son avispas (antes eran bolitas); proyectiles elementales y la Cadena de rayos un poco más grandes.
- El Tajo errante del Caminante es ahora una media luna de espada que barre hacia el enemigo (antes era una mancha de viento).
- Los golpes alrededor tuyo (Grito, Acorde, Bomba de humo, Nova helada) muestran una onda del tamaño real de su alcance; la Nube tóxica marca su borde.

## v0.26
- Identidad de clase: cada personaje solo aprende las armas que le cuadran (lista en `CLASES`, js/datos.js). La maga, magia; la cazadora, armas de cazador; el nigromante, sombra y huesos; etc. Se ve en Preparar («Puede aprender») y en el compendio («la aprenden: …»).
- 8 armas de clase nuevas con evolución, ícono PixelHand y sonido: Martillo sagrado, Grito de guerra, Lluvia de flechas, Calavera aullante, Enjambre venenoso, Acorde atronador, Bomba de humo y Nova helada.
- Balance tras simulación: Martillo −15%, Calavera −10%, Enjambre +60%, Murciélagos de sombra +30%.

## v0.25
- Botón de cámara 🔍 en el HUD (se mueve con Editar HUD): cada toque aleja un paso (Cerca → Normal → Algo lejos → Lejos → Muy lejos) y vuelve a empezar.
- La distancia se guarda aparte para horizontal y para vertical (en vertical empieza en «Lejos»); también en Gráficos → Cámara en horizontal / en vertical.

## v0.24
- Modo vertical (TikTok): con el teléfono de pie la cámara se ajusta al ancho (se ve más mundo hacia arriba y abajo), el HUD baja su bloque izquierdo para dejar el reloj arriba, la barra del jefe va debajo del minimapa y el contador de FPS a la izquierda.
- Menús en vertical: menú con rejilla de 3, Preparar en una sola columna que se desplaza entera, pausa, cartas, final y Gráficos apilados.
- Gráficos → Orientación: Automática (gira con el teléfono), Vertical u Horizontal fijas (en la app; requiere la APK nueva).

## v0.23
- Uniones de armas: dos armas evolucionadas se funden (Juicio de acero, Tormenta lunar, Campo consagrado, Látigo sanguinario, Biblioteca en llamas): ×2.2 de daño y un hueco libre.
- Eventos de mapa desde el minuto 4: Luna de sangre, Eclipse y Lluvia de oro.
- Íconos propios para las 10 armas nuevas, dibujados y validados con PixelHand (tools/iconos_armas.py).
- Música nueva: la Torre, el Campanario, el Abismo y los jefes nuevos tienen su propia pista (de PokéDive y JayElDragon, con permiso).
- Trajes para los personajes secretos (Osario encapuchado y caballero, Liche rojo y verde, Carnicero ensangrentado y negro).

## v0.22
- Respaldo del progreso (Opciones → Respaldo): un código con perfil, ajustes, récords y la partida en curso para copiar o descargar, y pegarlo para recuperarlo.
- Historial de las últimas 20 partidas (personaje, mapa, modo, reto, tiempo, nivel, bajas y las 3 armas con más daño).
- Pantalla de créditos dentro del juego (resumen y las listas completas de música, mundo y LPC).
- Bestiario: cada enemigo y jefe derrotado muestra su línea de historia en el compendio.
- Los tirones de hasta ~200 ms de la medición sin GPU son del dibujado por software de la prueba (con el dibujo apagado no aparecen), no del código del juego.

## v0.21
- Retos en Preparar: Un solo arma, Sin curación, Horda y Cuerpo de cristal (+50% oro y logro al ganarlos).
- Finales por mapa: texto propio al vencer al jefe final de la Pradera, el Camposanto y la Torre.
- Balance (simulación de 60 s por arma en el minuto 7): Murciélagos de sombra y Colmillos del vacío +40% de daño (eran las más flojas).
- Rendimiento: con muchas monedas en el suelo, las sobrantes se juntan en la más cercana (sin perder oro). En el peor caso medido (Torre, minuto 25, 10 armas evolucionadas) el dibujo bajó de ~64 ms a ~6 ms por cuadro en la prueba sin GPU.
- Accesibilidad (Gráficos): tamaño de texto, apagar destellos y modo daltónico.

## v0.20
- El Camposanto tiene su jefe final: el Sepulturero (hoja LPC nueva).
- Brechas propias de la Torre: Campanario maldito (jefe: Coloso de huesos) y Abismo de obsidiana (jefe: Ojo del abismo), con arte de PokéBonk.
- Límite superado: con todo al máximo, las subidas ofrecen mejoras pequeñas que se repiten sin fin.
- Familiares (se compran en Preparar): Murciélago, Fuego fatuo, Cuervo y Ojo vigía.

## v0.19
- 10 logros nuevos (arcanas, ataúdes, desafío diario, Segadora, mercader, Torre, armas nuevas) y el compendio suma Pasivos y Arcanas.
- Consejos del tutorial para arcanas, mercader, ataúdes, velocidad/puntería y la Segadora.
- Mando: el stick derecho apunta (en cualquier modo) y RB cambia la velocidad ×1.5.
- Sonidos propios para las armas nuevas, el mercader (compra), la Segadora (campana) y los ataúdes.
- El mercader tiene hoja LPC propia (viejo encapuchado con mochila).

## v0.18.1
- Puente de pruebas para [OhMyGame](https://github.com/WhiteTowerAI/ohmygame): abriendo el juego con `?ohmygamePlaytest=1`, su agente lee el estado (`__OHMYGAME_PLAYTEST__.snapshot()`) y puede usar `reset`, `setSeed` (misma semilla = misma partida) y `step`. Sin ese parámetro no se activa nada.

## v0.18
- Tercer mapa: Torre de los Lamentos (losas, obeliscos, candelabros, gárgolas y huesos; arte de PokéBonk), con sus oleadas y música.
- Su jefe final (15/30 min) es la Gárgola madre; minijefes Ojo del abismo (5 min) y Coloso de huesos (10 min).
- Tres jefes grandes nuevos dibujados con PixelHand a 48 px (tools/monstruos.py); también salen en el altar del desafío.
- Tercer personaje secreto: El Carnicero (Hacha), en el ataúd de la Torre.
- El contador de FPS se movió para no tapar el botón de velocidad.

## v0.17
- Ataúdes sellados escondidos lejos del inicio: el de la Pradera libera a Osario (esqueleto, Cruz) y el del Camposanto al Liche (Grimorio), cada uno con su definitiva.
- Desafío diario (botón Diario): mismo mapa, semilla, modo, personaje y arma extra para todos ese día, con puntos y récord del día.
- Pantalla final nueva: retrato, animación de victoria/derrota, casillas de tiempo, nivel, bajas, brechas y oro con «¡Nuevo récord!».
- Cooperativo: el jugador 2 elige su personaje dentro de Preparar (botones Elige J1 / Elige J2).

## v0.16
- La Segadora: en Clásico, si al minuto 31 el Rey sigue vivo, llega ella (no se la puede herir y mata de un toque); cada minuto, otra más rápida.
- Mercader errante en la Pradera: pociones, cargas de rerrolar/saltar/desterrar, imán y mejoras con el oro de la partida.
- Apuntado automático, semi o manual (Opciones) y botón de velocidad ×1.5 en el HUD (editable).
- Vibración del teléfono y del mando al recibir daño, matar jefes y lanzar la definitiva (se apaga en Opciones).
- Arreglo: matar enemigos vuelve a cargar la definitiva.

## v0.15
- 10 armas nuevas con evolución: Agua bendita, Látigo, Hacha, Cruz, Grimorio, Relámpago, Drenar, Granada, Espinas y Haz.
- 6 pasivos nuevos: Vela (duración), Pergamino (+cantidad), Anillo (+XP), Calavera (más enemigos y botín), Capa (esquiva), Colmillo (cura al matar).
- Arcanas: 10 modificadores de partida que se eligen al empezar y al minuto 10 (se pueden apagar en Opciones).

## Cómo está hecho

- `app/src/main/assets/www/`: el juego (HTML + JS sin dependencias). `js/datos.js` tiene todo el contenido y los
  números; `juego.js` la lógica; `dibujo.js` el dibujo; `ui.js` las pantallas; `motor.js` lienzo, controles y hojas.
- `tools/lpc_componer.py`: arma las hojas de personajes con el generador LPC (capas y paletas, como la web) y escribe
  los créditos. `python3 tools/lpc_componer.py <repo del generador> app/src/main/assets/www/assets/pj app/src/main/assets/www/CREDITOS-LPC.md`
- `tests/smoke.cjs`: prueba la partida completa (brecha, jefe, recompensa, jefe final). GitHub la corre antes de
  compilar; si falla, no publica.
- Cada subida a `main` compila la APK y la publica en *Releases*; la app se actualiza sola.

## Pendiente (siguientes fases)

Música (pendiente de confirmar procedencia).

## Créditos

- Sprites: Universal LPC Spritesheet Character Generator y sus autores (CC-BY-SA 3.0 / GPL 3.0 / OGA-BY);
  lista completa en `app/src/main/assets/www/CREDITOS-LPC.md`. Las hojas derivadas se comparten con la misma licencia.
- Arte del mundo: entornos de PokéBonk (Charcher), con permiso del autor; ver `app/src/main/assets/www/CREDITOS-MUNDO.md`.
- Efectos: KanaWorks_AI (@KanaWorks_AI), https://github.com/kanaworksai-hue/kanaworks-sakuga-vfx, con permiso del autor.
- Efectos: pixelfx (Patch y Hugo Duprez, MIT), https://github.com/patch-gg/pixelfx: `tools/pixelfx_exportar.py` los exporta a `assets/pfx`.
- Código del juego: moportor6-art.
