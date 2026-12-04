# Historial: Inspector (antes «Tubo Hallazgos»)

## 2026/12/04 (12): sin pórticos de columnas (Claude Code)

- Se quitaron los pórticos (dos columnas de roca con viga sobre el camino, «como para pasar entre ellas»):
  `obstaculos.porticos: false` en `config/tubo.js`. Los arcos naturales de la zona 3 y los pilares lejanos siguen.
- Se quitaron los cristales sueltos medio enterrados en el suelo de los planetas (se veían como pirámides amarillas).
  Quedan en las cavernas y el campo de cristales gigantes de la zona 4.

## 2026/12/04 (11): Rayo sin ventilador y naves sin pixelado (Claude Code)

- Rayo: se quitó el ventilador dorsal redondo con rejilla; lomo liso. Chevron en gris claro (#b9c4d1): el blanco
  puro se quemaba con el resplandor.
- Pixelado en todas las naves: la sombra del sol (texeles de ~12 cm) caía sobre el casco y se veía en cuadritos.
  Ahora la nave proyecta sombra al suelo pero no la recibe sobre sí misma; sombra del sol a 2048 px con normalBias.
- Mallas más finas (fuselaje 112×30 por tramo, alas 40×36) para que los bordes de los colores queden lisos.

## 2026/12/04 (10): propulsor del vacío rediseñado, sin rejillas (Claude Code)

- A Juan Pablo no le gustaron las rejillas (anillos y rayos). Ahora, sin aire, cada ducto se vuelve una cápsula
  propulsora: cúpula lisa del color del casco con un punto de acento tapando la admisión, y tobera de campana en
  titanio pulido (convergente–divergente) con borde de acento, garganta de plasma y cono interior que brilla con el
  empuje. Revisado en el hangar de Europa con Vórtice, Halcón y Topo.
- La cúpula redonda no le gustó: ahora es una tapa plana al ras de la admisión, con bisel fino y un punto de acento.

## 2026/12/04 (9): física según el lugar: hélices solo donde hay aire (Claude Code)

- Observación de un ingeniero aeroespacial (compañero de Juan Pablo): las hélices no tienen sentido en el espacio.
- Cada mundo tiene `entorno` real en `config/mundos.js` (gravedad y densidad del aire):
  Marte 3,71 m/s² y CO₂ muy tenue; Cavernas 9,81 y aire; Titán 1,352 y N₂ denso (5,4 kg/m³); Europa 1,315, Ío
  1,796, Cinturón 0 y Singularidad 0, sin aire.
- Sin aire (`TH.Entorno.vacio`): los ductos ocultan las aspas y muestran un propulsor iónico (rejilla de anillos,
  núcleo de plasma y garganta que brillan con el empuje). Física (`pasoVacio` en `src/nave.js`): el empuje va directo
  en la dirección pedida (RCS), la nave no necesita inclinarse, no hay sustentación del ala, ni viento, ni rebufo
  contra las paredes.
- Con aire: hélices; gravedad local para el peso; los ductos vectorean el empuje para que la nave sea igual de ágil
  con poca gravedad; en Titán un poco más de resistencia por el aire denso.
- En todos: el tope de velocidad lo pone el computador de vuelo (retrocohetes); consumo calculado con la gravedad
  terrestre (con poca gravedad la batería dura más).
- Al empezar cada sector: «VACÍO · 0,13 G · PROPULSORES IÓNICOS» o «ATMÓSFERA · 0,38 G · ROTORES».
- Prueba: flotando 3 s y avanzando 3 s en cada mundo, sin errores; velocidad ~21 m/s (Titán ~16).
- Las alas se quedan (es un juego): sin aire no sustentan, pero la nave sigue girando en modo crucero con RCS.
- Escombros de explosiones caen con la gravedad local (en gravedad cero flotan). Proyectiles en línea recta (sin
  cambios). El sonido del motor en el vacío se escala porque el empuje es menor sin peso que sostener.

## 2026/12/04 (8): cada mundo cambia al avanzar: 4 zonas (Claude Code)

- Juan Pablo: que los mundos no sean iguales todo el camino; que al avanzar cambie todo, también los enemigos.
- `src/zonas.js`: el camino se divide en 4 zonas con transición suave. Al entrar a cada una sale «ZONA n // NOMBRE» y
  un acorde.
  - Planeta: llanura → cañón (paredes más cerca y más altas, peñascos) → bosque de pilares de roca y arcos naturales
    sobre el camino → campo de cristales gigantes.
  - Caverna: galería → garganta (techo 40 % más bajo) → gruta de cristal → núcleo.
  - Espacio: campo abierto → muro de asteroides (más cerca y colisionables) → cementerio de naves (cascos, anillos
    rotos, vigas, luces de emergencia) → hielo profundo (asteroides claros con brillo).
- Enemigos por zona (`TH.Zonas.TIPOS`): exploradores al principio; artilleros en la 2; cazas sombra en la 3;
  acorazados en la 4. Grupos +1 y algo más de vida en las zonas 3–4.
- Ambiente por zona: niebla, color del cielo y luz cambian suave (cañón más oscuro y cerrado, tinte de cristal,
  tinte del color guía al final). La música sube de intensidad con cada zona. Suelo teñido por zona.
- Las pruebas se hicieron teletransportando la nave por el camino en el panel; pudieron quedar récords de prueba en
  ese navegador.

## 2026/12/04 (7): mira como en el simulador de SIATA (Claude Code)

- A Juan Pablo no le gustaban las dos rayas verticales. Vuelve la mira del simulador de SIATA (`src/hud.js`, sección
  7): «W» verde de la nave (puntero de navegación) y cruz ámbar de cuatro trazos con punto central (arma). Al
  apuntar se vuelve dorada; con blanco enganchado, rombo girando; al acertar, marca blanca en X.
- Luego, a pedido de Juan Pablo («muy visible»), más sutil: «W» un tercio más pequeña al 50 % de opacidad y cruz más
  corta y fina al 60 % (85 % al apuntar).
- Con blanco fijado ya no hay cruz (se veía saturada sobre el rombo del blanco): queda un círculo fino dorado con punto
  central. Sin blanco fijado, la cruz sigue igual.

## 2026/12/04 (6): sectores 2,5 veces más largos (Claude Code)

- Juan Pablo: «están demasiado cortos los mundos». `largo_total_m` pasa de 1040 a 2600 m (`config/tubo.js`); cada
  mundo puede tener su propio largo con `abierto.largo_m`.
- Rocas, cristales, estalactitas, asteroides y portales se escalan solos con el largo (`largo_referencia_m`), para
  que no quede vacío. Hay más oleadas porque salen cada 48 m.
- Puntaje recalibrado: tiempo de referencia 330 s y rangos/estrellas ×2.
- Armar un sector tarda 1,3–2,2 s (antes ~1,3 s); los cuadros por segundo no cambian.

## 2026/12/04 (5): los mundos cambiaban solos (Claude Code)

- Causa: la radio FrSky Taranis de Juan Pablo conectada al PC. El navegador la ve como mando y su eje 0 reposa en −1
  (acelerador abajo), así que el juego leía «stick a la izquierda» y pasaba de mundo sin parar (también empujaba la
  nave en vuelo).
- Arreglo (`src/entrada.js`): se ignoran radios de aeromodelismo por nombre (FrSky, RadioMaster, Jumper, EdgeTX…) y
  cualquier dispositivo no estándar con un eje quieto en un extremo hasta que se mueva. Se prefiere el mando estándar.
- El panel de prueba volvió a español (había quedado en inglés por las pruebas).

## 2026/12/04 (4): fases 2 a 4 para vender: progreso, tutorial, paquete, escritorio y kit de tienda (Claude Code)

- **Juego**: dificultad (fácil/normal/difícil: daño recibido, ritmo de disparo enemigo y puntos), progreso con
  desbloqueos (cada sector abre el siguiente; naves por estrellas acumuladas en `CONFIG.progreso`; `?todo=1` abre
  todo para probar), consejos en pantalla en las primeras partidas, pantalla de carga y créditos (en Ajustes).
- **Plataformas** (`src/plataforma.js`): conexión con el SDK de CrazyGames (solo en su dominio) y puente para
  escritorio.
- **Paquete**: `herramientas/empaquetar.py` arma `dist/inspector-web-0.9.0.zip` (0,4 MB) y `escritorio/app/`.
- **Escritorio** (`escritorio/`, Electron 33): abre y carga el juego (probado). `npm start` / `npm run build`.
- **Kit de tienda** (`tienda/`): portada, cápsulas de Steam, 8 capturas y textos en español e inglés
  (`TIENDA.md`), con los pasos para itch.io, CrazyGames y Steam.
- **Pendiente (Juan Pablo)**: crear la cuenta de itch.io y subir el zip como borrador; decidir nombre
  definitivo/estudio y precio; tráiler; logros de Steam.

## 2026/12/04 (3): fase 1 para vender: Git, limpieza legal, ajustes, inglés y sin internet (Claude Code)

- **Git**: repositorio local en `C:\Proyectos\inspector` (sin remoto). Primer commit con el estado anterior.
- **Limpieza legal**: fuera del código los nombres de artistas, aviones de marca y juegos ajenos (temas de música y
  arquitecturas renombrados: `marte_base`, `caverna_profunda`, `titan_minimal`, `condor_toberas`, modos `rebote`,
  `epico`, `minimal`).
- **Sin internet**: three.js r128 y la fuente Chakra Petch (licencia OFL) copiados en `vendor/`.
- **Ajustes** (`src/ajustes.js`, botón ⚙ en la portada y en la pausa): idioma, volumen de música y de efectos
  (0–10), calidad gráfica (alta/media/baja = resolución), sensibilidad e invertir eje Y. Se guardan en el navegador
  y funcionan con mando (arriba/abajo fila, izquierda/derecha valor).
- **Inglés** (`src/idioma.js`): diccionario español→inglés y reglas para textos con números; traduce la interfaz
  HTML sola (observador) y el HUD. Arranca en el idioma del navegador.
- **Pendiente fase 1**: revisar textos sueltos en inglés jugando todos los mundos; pantalla de carga.

## 2026/12/04 (2): análisis para vender el juego (Claude Code)

- Barrido del proyecto y lista de lo que falta para venderlo; plataformas investigadas: itch.io, CrazyGames, Poki y
  Steam. El detalle quedó en la respuesta del chat.
- Hallazgos clave: no hay Git en `C:\Proyectos\inspector`; quedan nombres de artistas, marcas de aviones y juegos
  ajenos en `config/` (no se ven en pantalla, pero hay que quitarlos); three.js y la fuente se cargan por internet.
- **Pendiente**: que Juan Pablo elija la ruta (itch.io primero, recomendado) y arrancar la fase 1.

## 2026/12/04: Rayo sin compuertas, colores más definidos, cielos y planetas reales, agujero negro y disparo afinado (Claude Code)

- **Rayo**: a Juan Pablo no le quedaba claro lo que se abría arriba (compuertas almeja sobre el ventilador dorsal).
  Se quitaron; el ventilador queda fijo y a la vista bajo una rejilla de lamas. Casco más oscuro (#252c36) y chevron
  casi blanco para que el diseño se lea.
- **Colores de todas las naves**: pintura menos metálica y con menos reflejo (metalness 0.22, envMap 0.7) para que el
  color propio se vea; los patrones se pintan a color pleno. Cóndor con camuflaje más contrastado.
- **Cielos**: bóveda con shader: degradado, halo del sol y dispersión hacia el horizonte en los planetas; en el
  espacio, Vía Láctea con polvo oscuro y nebulosas tenues. Estrellas de varios colores y brillos (dos capas).
- **Planetas del cielo**: iluminados de lado (fase gibosa, terminador y lado nocturno), bandas turbulentas de gigante
  gaseoso, atmósfera en el borde. Anillos con divisiones y transparencia.
- **Agujero negro (Singularidad)**: shader animado tipo imagen real: sombra, anillo de fotones, disco de acreción casi
  de canto que pasa por delante, parte trasera del disco doblada arriba y abajo, un lado más brillante (Doppler) y gas
  girando. Colores reales (blanco-dorado a naranja).
- **Disparo**: golpecito corto afinado con la tónica/quinta del tema (alterna), suave para no tapar la música.
- **Pendiente**: que Juan Pablo aclare qué quería «más sutil»; terreno de los planetas aún simple.

## 2026/11/30: sin pitido al apuntar, escudo de portal más escaso, mira como antes y mundos con más detalle (Claude Code)

- **Sonido**: se quitó el pitido del escáner al apuntar; el aviso de blanco fijado es un tono grave suave, afinado con
  la canción.
- **Portales**: el escudo dura 4 s y sale como máximo cada 40 s (`escudo_s`, `escudo_cada_s` en `config/tubo.js`);
  hay 4 portales por ruta.
- **Punteros**: la mira solo salta al enemigo mientras se mantiene apuntar; sin apuntar, los dos punteros (navegación
  y mira) quedan como antes.
- **Mundos**: rocas y asteroides orgánicos (`rocaGeo`: ruido fractal, cráteres con borde, color por cavidad), 6
  variantes de asteroide y 4 de roca; textura de terreno fractal con relieve; sol más duro en los mundos espaciales.
- **Pendiente**: aclarar con Juan Pablo qué quiere «más sutil» (mensaje confuso); seguir con detalle de enemigos y
  naves.

## 2026/11/29 (noche, 7): sin viento al acelerar, portales con escudo y luces montadas en la nave (Claude Code)

- **Sonido**: Juan Pablo seguía oyendo «viento» al acelerar («en el espacio no hay viento»). Se quitó todo el ruido del
  motor: el soplido de turbina queda en 0 y, en su lugar, suena un zumbido iónico tonal (dos senos afinados con la
  canción que laten despacio y se abren al acelerar). El hiper-turbo y el vuelo rasante tampoco usan ruido; ahora son
  barridos tonales.
- **Portales hexagonales**: además de la energía, ahora **encienden el escudo** 5,5 s (`escudo_s` en
  `config/tubo.js`), sin gastar carga de poder. A Juan Pablo le encanta cómo se ve el escudo.
- **Luces de navegación**: antes flotaban fuera de la punta del ala. Ahora van montadas en el borde de salida de cada
  punta (carcasa, lente encendida y halo corto; roja a la izquierda, verde-agua a la derecha). El estroboscopio blanco
  quedó pegado al lomo del fuselaje.
- Juan Pablo dice que los gráficos todavía «se ven muy IA» (mundos, naves, objetos y enemigos) y quiere mucho más
  detalle. Queda como frente principal.
- Artifact Versión 17. Copia previa en `archivo/2026-11-29_antes_luces_viento/`.

## 2026/11/29 (noche, 6): menos texto, más gráfico; «Interceptor» y modos con íconos (Claude Code)

- Juan Pablo: menos descriptivo y más gráfico. No mostrar el estilo de la música ni referencias. Nada de «dron VTOL»:
  algo propio.
- **Nombre**: las naves del jugador son **INTERCEPTOR** (lo eligió él). Título de la página: solo «INSPECTOR».
- **Modos de vuelo sin texto** (él eligió «solo íconos»): en el HUD, junto a la velocidad, va un pictograma (`iconoModo`
  en `src/hud.js`): nave con flechas de sustentación al flotar y tres chevrones en crucero, que se mezclan en la
  transición.
- **Menú**: sector como «SECTOR 2 / 7» y nombre; sin descripción ni música. Las estadísticas de la nave pasan de
  números a barras con ícono (» velocidad, ✦ cañón, ▮ energía).
- **Controles**: sin las notas largas de los joysticks ni las explicaciones de los poderes; filas cortas (Mover,
  Subir / bajar, Mirar…). Avisos de combate cortos: «¡CONTACTO!» y «⚠ EN TU COLA».
- Artifact Versión 16.

## 2026/11/29 (noche, 5): referente WipEout Pulse, sensación de velocidad y luces de la nave (Claude Code)

- **Referente**: Juan Pablo propone **WipEout Pulse** (PSP, 2007) como inspiración por su interfaz, sus efectos de
  velocidad, el detalle y la iluminación de los vehículos y el diseño de los mundos. Se toma como referencia sin copiar
  nombres, equipos ni diseños; el juego sigue siendo espacial y de combate.
- **Sonido**: se quitó el silbido que subía por las notas al acelerar (no le gustó) y el soplido de turbina quedó más
  grave y suave.
- **Sensación de velocidad** (`velocidad` en `config/camara.js`):
  - el campo de visión se abre hasta 12° al acelerar;
  - líneas de velocidad alrededor de la cámara, del color del mundo (`TH.Efectos.velocidad`);
  - desenfoque radial en los bordes con el centro nítido (`uVel` en el postproceso);
  - vibración leve de cámara a tope.
- **Luces de la nave** (`luces_nave`): contraluz frío de borde que recorta la silueta y luz de los motores (del color
  de la estela) que tiñe el casco según el empuje y crece con el hiper-turbo.
- Probado en el navegador sin errores. Artifact Versión 15. Copia previa en `archivo/2026-11-29_antes_velocidad/`.
- Pendiente: confirmar con Juan Pablo si el sonido que no le gustaba era el silbido; interfaz con toques WipEout
  (tipografía gruesa, pictogramas, velocímetro grande); más detalle de polígonos y sombras.

## 2026/11/29 (noche, 4): combate aéreo estilo Star Wars en vez de formaciones clásicas (Claude Code)

- A Juan Pablo las formaciones tipo Space Invaders le parecieron demasiado clásicas, y las barras láser giratorias,
  raras. Pidió algo más moderno: enemigos que persigan, algunos difíciles, con un combate al estilo Star Wars.
- **Combate aéreo** (`volar()` en `src/hallazgos.js`, campo `ia` de cada tipo en `config/hallazgos.js`): al
  acercarte, el escuadrón rompe formación («¡CAZAS ENEMIGOS! ROMPEN FORMACIÓN») y cada nave vuela por su cuenta, con
  alabeo en los giros:
  - **Invasor (`pasada`)**: viene de frente disparando, te pasa rozando, se abre y da la vuelta para otra pasada.
  - **Caza Sombra (`caza`, el difícil)**: más rápido y con más vida (3,5). Se te pone en la cola zigzagueando y
    esquiva si lo fijas con la mira. Aviso: «¡ENEMIGO EN TU COLA! GIRA».
  - **Artillero y Acorazado (`canonera`)**: se mantienen delante, deslizándose de lado, y disparan ráfagas.
- **Láser enemigo**: rayos rojos alargados (antes eran bolitas), más rápidos (44 m/s), en ráfagas de 2 a 4
  disparos con puntería anticipada. El daño por impacto bajó de 8 a 5,5 Wh para compensar.
- **Obstáculos**: se quitaron las barras láser giratorias (`rotores: false` en `config/tubo.js`). En los planetas
  siguen los pórticos de roca.
- Probado con piloto automático: 34 derribos en 60 s, sin errores. Artifact Versión 14. Copias previas en
  `archivo/2026-11-29_antes_enemigos_motor/` (`hallazgos_formaciones.js`, `config_hallazgos_formaciones.js` y
  `config_tubo.js`).
- Pendiente: ajustar la dificultad cuando Juan Pablo lo juegue; el nombre del juego de PSP de referencia.

## 2026/11/29 (noche, 3): Titán con colores propios (Claude Code)

- El Titán se parecía mucho al Vórtice (los dos blanco y azul). Ahora es verde oliva militar con panza y colas color
  arena y luces lima (`config/naves.js`); el Vórtice sigue blanco con azul. Artifact Versión 13.

## 2026/11/29 (noche, 2): motor musical, naves enemigas nuevas y escuadrones al frente tipo Space Invaders (Claude Code)

- **Sonido del motor** (`src/sonido.js`, `rotor`): ya no es un zumbido de tono fijo que choca con la música. Ahora
  tiene un retumbo grave afinado en la tónica del tema del mundo (más una quinta suave) y un soplido de turbina que
  se abre al acelerar. Encima va un silbido que salta por las notas del acorde del tema (`stab`) a medida que
  aceleras, y el motor baja un instante con cada bombo de la música (sidechain), así respira con el groove. El Rayo,
  por su rango de frecuencias, suena una octava arriba.
- **Diagnóstico de la jugabilidad**: los enemigos se veían como puntitos lejanos entre asteroides y uno pasaba de
  largo (en 30 s disparando solo se derribó uno).
- **Naves enemigas nuevas** (`mallaInvasor` en `src/hallazgos.js`), hechas con el mismo sistema de las naves del
  jugador: Invasor (cangrejo con pinzas que laten, visor y antenas), Artillero (platillo con cúpula, anillo giratorio
  y doble cañón), Caza Sombra (interceptor en flecha con delta de neón) y Acorazado (cañonera con góndolas, baterías y
  escudo hexagonal). Son 2,6 veces más grandes (`escala_visual`) y tienen un radio de impacto acorde
  (`escala_impacto`).
- **Escuadrones al frente** (`encuentro` en `config/hallazgos.js`): al acercarte, el escuadrón aparece delante de ti
  («¡ESCUADRÓN INVASOR AL FRENTE!»), se centra, te acompaña y va bajando hacia tu nave como las filas de Space
  Invaders. No se puede dejar atrás: o lo destruyes (bono `ESCUADRÓN DESTRUIDO +N`) o, a los 30 s, huye. Hay uno a la
  vez. El Invasor sale en grupos de 6 a 8 (dos filas).
- Probado en el navegador: sin errores. En una prueba con piloto automático se derribaron 25 enemigos en 100 s.
  Artifact Versión 12. Copia anterior en `archivo/2026-11-29_antes_enemigos_motor/` (su `sonido.js` ya trae el motor
  nuevo; el original sin cambios está en `archivo/2026-11-29_antes_motores_colores/`).
- Pendiente: que Juan Pablo lo pruebe y diga el nombre del juego de PSP que quiere de referencia; obstáculos con más
  sentido (por ejemplo, búnkeres destructibles como en Space Invaders y la nave nodriza que cruza por arriba); el
  piloto automático de prueba se trabó una vez en 262 m (revisar si fue un asteroide).

## 2026/11/29 (noche): motores redondos con aspas propias, esquemas de pintura, audio separado y menú despejado (Claude Code)

- **Motores**: todos redondos (Juan Pablo no quiso hexagonales). Cada nave tiene aspas propias (`palas_forma` en
  `config/naves.js`: turbina, trapecio, ancha o cimitarra; `palas_color` opcional) y las aspas ya no tocan la pared.
  Las góndolas largas del Vórtice y el Titán llevan una banda del color del esquema.
- **Colores**: esquema propio por nave (`esquema: { patron, franja }`), pintado por color de vértice en
  `pintar()` de `src/nave_modelo.js`: Vórtice con rayas de carreras azules, Cóndor con camuflaje gris, Rayo con
  chevron claro y bordes rojos, Aguja con bandas verde petróleo, Halcón con garras rojas, Topo con franjas negras en
  la nariz y Titán con panza y colas azules. Para que las franjas salieran nítidas, se subió la resolución del fuselaje
  y de las alas.
- **Audio**: los botones MÚSICA y EFECTOS (antes AUDIO) ya son independientes; antes AUDIO apagaba también la
  música. Los efectos bajaron de volumen (`volumen_efectos: 0.6`) y ahora suenan más graves y suaves, con sinusoides
  y acordes menores en el tono de la música, más un poco de eco de la música. Ya no suenan a «arcade de niño».
- **Menú**: la guía grande de joysticks salió de la portada (sigue en CONTROLES) para que la nave se vea completa.
- Probado: las 7 naves sin errores en la hoja de contacto y en partida. Artifact Versión 11. Copia anterior en
  `archivo/2026-11-29_antes_motores_colores/`.
- Pendiente: lo que Juan Pablo diga tras verlo; enemigos más agresivos; vuelo menos lineal; prueba real en el celular.

## 2026/11/29: revisión de lo que dejó Antigravity, colas afiladas distintas por nave y arreglo del HUD (Claude Code)

- Las últimas corridas de Antigravity (Gemini, 2026/11/28, después de la entrada (3)) no dejaron historial. Quedó en el
  código y se verificó en el navegador de T3, sin errores de consola:
  - **7 mundos** (`config/mundos.js`): Marte, Cinturón Estelar, **Cavernas Abisales** (nuevo, subterráneo y muy oscuro),
    Europa, Titán, Ío Volcánico y Singularidad.
  - **Música propia por mundo** (`src/sonido.js`, `TEMAS` + `setTema`): Marte con el groove Funk Tribu × Dennis Cruz,
    Cinturón Estelar oscuro y épico (metales graves), Cavernas a 142 BPM estilo Ueberrest (dark techno, bounce, trance).
    La música del menú se mantuvo.
  - **Mandos PS5/PS4** además de Xbox (`src/entrada.js`, detección `esSony`), con los iconos ✕ ○ □ △ L1 R1 L2 R2 en el
    menú y en el HUD.
  - **Interfaz angular** con la fuente Chakra Petch (menos redonda) y una **guía de vuelo** en el menú que explica
    mover, subir/bajar y cámara.
  - **7 naves con arquitectura propia** en `src/nave.js` (Vórtice, Cóndor, Rayo, Aguja, Halcón, Topo, Titán), con
    mecanismos visibles: cardán, pistones hidráulicos, toberas de pétalos, compuertas VTOL.
- Hecho en esta sesión:
  - **Colas**: las derivas eran placas oscuras cuadradas (se veían como losas negras) y casi todas con la misma forma.
    Nueva función `deriva()` con perfil en flecha, punta trasera aguda y borde de ataque luminoso; cada nave con un
    arreglo distinto: Vórtice en V abierta, Cóndor una deriva central alta, Rayo dos bajas muy inclinadas, Aguja
    ventrales hacia abajo + dorsales cortas, Halcón inclinadas hacia adentro, Topo dobles verticales con puente, Titán
    triple. Copia previa en `archivo/2026-11-29_antes_colas/nave.js`.
  - **HUD**: la tecla «CLIC DER» se montaba sobre el texto «APUNTAR»; ahora el texto se corre según el ancho real de la
    tecla (`src/hud.js`).
  - Último «escuadrón»: el rango B se llama ahora «Piloto de Élite» (`config/puntaje.js`).
  - Versión de los scripts en `index.html`: `?v=20261129b`.
- **Naves más limpias** (segundo ajuste, pedido de Juan Pablo: «elegante y tecnológica, profesional»; veía protuberancias
  agudas al lado del fuselaje y todo muy cuadriculado):
  - Se quitaron todas las placas planas afiladas pegadas a los costados de la cola («aguijones», «largueros»,
    «golondrina»), las cajas trapezoidales de las tomas de aire y las cajas rectangulares de los propulsores de Aguja.
  - Colas y canards ahora son superficies lisas con perfil aerodinámico (`superficie`, `deriva`, `estabilizador` en
    `src/nave.js`), sin textura de paneles y con un filo de luz muy fino. Aguja lleva dos toberas ovaladas lisas.
  - Las líneas de panel del casco bajaron de opacidad (0,34 → 0,13) para que no se vea cuadriculado.
  - Copia previa: `archivo/2026-11-29_antes_naves_limpias/nave.js`. Versión de scripts `?v=20261129c`.
- **Juego en el celular** (Juan Pablo va a seguir desde el celular):
  - `src/tactil.js` (nuevo): controles táctiles que aparecen solo al jugar con el dedo. Mitad izquierda = joystick
    flotante para moverse; mitad derecha = joystick para cámara y mira; botones ▲ ▼ (altura), FUEGO y MIRA
    (mantener), MISIL, ESCUDO, ×2, HIPER, CAM y pausa. Al primer toque pide pantalla completa y horizontal (si el
    navegador lo permite; en iPhone Safari no). De pie muestra «Gira el celular».
  - `src/entrada.js`: modo «tactil» que mezcla los controles virtuales; los clics que el celular simula tras un toque
    ya no lo devuelven a modo teclado. `src/juego.js`: no pide bloqueo del ratón tras un toque; guía de vuelo del
    menú con textos táctiles. `src/hud.js`: en táctil no repite las tarjetas de poderes abajo.
  - `src/estilo.css`: menú compacto en pantallas bajas o angostas (se ve la nave; se oculta la descripción del mundo
    y la guía larga).
  - Probado en un marco de 844×390 (celular acostado) dentro del navegador de T3: menú, misión, joystick y FUEGO
    llegan al juego sin errores. Falta probarlo en un celular real.
  - Copia previa: `archivo/2026-11-29_antes_celular/`. Versión de scripts `?v=20261129e`.
- **Guía gráfica de los controles de vuelo** (pedido de Juan Pablo: «como dos crucetas, que muestre qué hace cada
  movimiento»): en el menú y en el manual de CONTROLES se dibujan el joystick izquierdo (cian), el control de altura
  (magenta) y el joystick derecho (ámbar), con flechas y lo que hace cada dirección: izquierdo = avanzar, frenar/atrás,
  izquierda, derecha (despacio se desliza de lado; en modo ala gira); altura = subir/bajar; derecho = mirar
  arriba/abajo y girar (la nave vuela hacia donde apunta la mira). Los nombres cambian solos según se juegue con
  teclado (W A S D, Espacio/Shift, ratón/flechas), mando Xbox o PlayStation (stick L/R, cruceta) o el dedo (pulgar
  izquierdo/derecho, botones ▲ ▼). Funciones `htmlSticks`, `svgStick`, `svgAltura` en `src/juego.js`; estilos `.cz`
  en `src/estilo.css`. Copia previa: `archivo/2026-11-29_antes_guia_sticks/`. Versión `?v=20261129f`.
- **Raíz de las alas limpia** (Juan Pablo seguía viendo «cosas redondas y puntiagudas al comienzo de las alas,
  pegadas al fuselaje»): eran el abultamiento de la raíz en `geoAlaPerfil` (el grosor se multiplicaba hasta ×2,4
  cerca del fuselaje y terminaba en punta) y las esferas del codo de las toberas de Cóndor y Rayo. Se quitó el
  abultamiento (`fillet = 0`) y la esfera pasó a un tambor horizontal a ras. Copia previa:
  `archivo/2026-11-29_antes_raiz_alas/nave.js`. Versión `?v=20261129g`.
- **Rediseño completo del modelado de las 7 naves** (Juan Pablo: «rediseña todas, que sea parejo, sin huecos, que se
  vea bien; el diseño de las aeronaves es el foco principal»). Causas de fondo encontradas: alas como láminas sin
  grosor, piezas que no se unían (el ala alta del Cóndor flotaba), tubos de motor abiertos, cola del fuselaje abierta,
  arco de cabina con forma de manija y textura de cuadrícula. Nuevo `src/nave_modelo.js` (`TH.NaveModelo.crear`):
  - Fuselajes por loft de secciones superelípticas (Catmull-Rom), nariz cerrada y popa con tapa + aro de escape.
  - Alas, derivas, estabilizadores y canards con perfil NACA con grosor y tapas; la raíz nace dentro del fuselaje.
    Los alerones son el mismo perfil cortado al 76 % de la cuerda y articulado (sin rendijas).
  - Góndolas y ductos torneados con perfil cerrado (labio de admisión, pared interior), fondo oscuro, rotor, cubo,
    estatores, labio de luz, pétalos en turbinas, eje de giro y pistón hidráulico. Hexagonales (Aguja, Halcón) y
    octogonales (Topo) facetados.
  - Dos tonos por color de vértice, tiras de luz a ras en los costados, cabina de cristal liso sin manija.
  - Cada nave conserva su arquitectura: Vórtice (X + 4 turbinas + cola en V), Cóndor (Harrier: tomas laterales, ala
    alta anédrica, 4 toberas con biela, deriva alta), Rayo (furtivo: ventilador dorsal con compuertas, tobera
    trasera), Aguja (hexagonal, canards, 4 ductos hex, 2 escapes), Halcón (flecha invertida, 2 ductos hex, derivas
    hacia adentro), Topo (octogonal, cañones bajo la nariz, 4 ductos oct, cola en H), Titán (ala integrada, 2
    megaturbinas, triple deriva).
  - `src/nave.js` quedó con física, estelas y animación; el modelado viejo se quitó (copia en
    `archivo/2026-11-29_antes_rediseno_naves/`). Probado: las 7 naves en el menú y en vuelo, sin errores. Versión
    `?v=20261129h`.
- Pendiente:
  - Enemigos más agresivos tipo Invaders (formaciones que bajan, disparos en abanico, picadas) y vuelo menos lineal
    (zonas abiertas con objetivos repartidos, no solo un corredor). Propuesto a Juan Pablo; falta su visto bueno.
  - Probar con un DualSense real conectado.
  - Proyecto de T3 aún apunta a `C:\Proyectos\tubo-hallazgos`: Juan Pablo debe cambiarlo a `C:\Proyectos\inspector`.

## 2026/11/28 (3): mundos planetarios y espaciales sin tubos, música club de bajos (Dennis Cruz × Funk Tribu), LT para apuntar y arreglo del mando en menús

- Juan Pablo probó la versión anterior con el mando Xbox y pidió cuatro cambios clave:
  1. **Corregir la navegación en el menú y en la pausa con el mando**: antes no dejaba bajar con las flechas/cruceta ni
     confirmar con `A` ni cambiar de mundo desde la pausa.
  2. **Agrandar la interfaz inferior** y poner `LT` sencillo como **Apuntar**.
  3. **Música electrónica con prioridad total en los bajos**, fusionando el groove oscuro minimal de **Dennis Cruz** con
     la atmósfera hipnótica Neo-Trance de **Funk Tribu**.
  4. **Quitar por completo los tubos y pistas**: reemplazarlos por **planetas y espacio profundo** (empezando por
     **Marte**).
- **Arreglo de raíz del mando Xbox en menús y pausa (`src/entrada.js`, `src/juego.js`, `index.html`, `src/estilo.css`):**
  - En `config/controles.js`, los botones `0` (`A`), `1` (`B`), `12` (`↑`) y `13` (`↓`) estaban asignados tanto a
    acciones de vuelo (`misil_guiado`, `hipervelocidad`, `subir`, `bajar`) como a acciones de menú (`aceptar`, `volver`,
    `arriba`, `abajo`). `prevPad[i]` se actualizaba dentro del bucle y consumía el flanco en la primera acción, por lo
    que `aceptar`, `arriba` y `abajo` nunca se disparaban. Ahora `src/entrada.js` fotografía primero todos los botones y
    emite todas las acciones asociadas, además de `navX`/`navY` con repetición suave para cruceta, stick izquierdo,
    ejes de sombrero DirectInput y teclado.
  - Menú principal por filas con borde dorado de foco (`Nave`, `Mundo`, `Jugar Nivel`, `Cámara`) y menú de **Pausa**
    vertical con selector directo `◄ Mundo: … ►` que permite elegir planeta con `◄/►` y lanzarlo con `A`.
- **6 Mundos Planetarios y de Espacio Profundo, cero tubos (`config/mundos.js`, `src/tubo.js`, `src/hallazgos.js`):**
  1. **Marte** (*Valles Marineris · Planeta Rojo*): cañones abiertos de óxido rojo, cráteres, arcos de roca natural y
     las dos lunas marcianas en el cielo.
  2. **Cinturón de Asteroides** (*Espacio Profundo · Gravedad Cero*): vacío estelar 360° con asteroides colisionables,
     nube de asteroides lejanos, rotores láser flotantes y planeta gigante anillado.
  3. **Europa** (*Luna de Hielo · Órbita de Júpiter*): grietas de hielo azul y agujas cristalinas bajo Júpiter.
  4. **Titán** (*Luna de Saturno · Bruma Dorada*): desfiladeros oscuros bajo los anillos dorados de Saturno.
  5. **Ío Volcánico** (*Caldera de Magma · Planeta Ígneo*): riscos de obsidiana y cristales incandescentes.
  6. **Singularidad** (*Horizonte de Sucesos · Nivel Final*): campo de asteroides frente al disco luminoso de un
     agujero negro.
- **Música Club / Underground con bajos protagonistas (`config/sonido.js`, `src/sonido.js`):**
  - Motor Web Audio a **133 BPM** con compresor maestro, ecualizador `lowshelf` (+5,5 dB bajo 135 Hz) y línea de
    **sub-bajo rodante en Fa# frigio** en doble capa (sub-grave con sidechain marcado contra el bombo 4×4 + bajo
    medio-grave saturado con filtro resonante y sub-toms secos al estilo **Dennis Cruz**), acompañado de arpegios y
    stabs menores con eco punteado 3/16 al estilo **Funk Tribu**.
- **HUD inferior agrandado y `LT` sencillo para Apuntar (`config/armas.js`, `src/hud.js`, `src/juego.js`):**
  - Barra inferior más alta (`52 px` base) con 5 tarjetas grandes: `[LT] APUNTAR`, `(A) MISIL`, `[LB] ESCUDO`,
    `[RB] ATAQUE ×2` y `(B) HIPER`. Mantener `LT` aplica un zoom suave y fija el invasor más cercano a la mira para
    que los tiros de `RT` vayan guiados.
- Verificado en el navegador de T3 (`http://localhost:8765`), incluyendo prueba de flancos del Xbox 360 Controller
  conectado y recorrido de los 6 mundos sin errores de consola.

## 2026/11/28 (2): giro a videojuego Arcade Cyber-Tech (6 niveles, drones Invaders, música electrónica e interfaz de consola)

- Al jugarlo con el mando Xbox, Juan Pablo definió la dirección del juego:
  - alejarlo de las alcantarillas y tuberías industriales del simulador: que sea un **videojuego tecnológico-futurista
    terrestre con toque aeroespacial**, dividido en niveles y con espíritu *Space Invaders*;
  - mantener juntas la navegación híbrida de dron VTOL + ala y el apuntado/disparo de doble stick, pero con blancos
    claros en el aire;
  - arreglar el menú con mando Xbox (antes `A` caía sobre botones secundarios y no iniciaba) y limpiar toda la interfaz
    mostrando con total claridad qué botón o tecla activa cada poder;
  - cambiar el sonido por **música electrónica de fondo** y efectos tecnológicos limpios, y esculpir mejor el **frente
    de la nave** conservando los motores VTOL basculantes.
- La versión industrial previa quedó archivada en `archivo/2026-11-28_version_industrial/`.
- **6 Niveles Cyber-Tech (`config/mundos.js`, `src/tubo.js`):**
  1. *Valle Neón* (pista Maglev exterior nocturna con cristales cian y cielo estrellado);
  2. *Túnel Hyperloop* (interior electromagnético limpio con rieles de neón);
  3. *Horizonte Solar* (exterior sobre dunas doradas y torres heliotérmicas);
  4. *Matriz de Datos* (interior cuántico hexagonal magenta);
  5. *Caldera Geotérmica* (exterior sobre basalto y fisuras térmicas);
  6. *Ascensor Orbital* (conducto aeroespacial mutante hacia la estratosfera).
- **Combate estilo *Space Invaders* 3D (`config/hallazgos.js`, `src/hallazgos.js`, `config/armas.js`, `src/juego.js`):**
  - Escuadrones de **drones invasores 3D** flotando en formación frente al jugador (*Invasor*, *Centinela*,
    *Caza Sombra* y *Acorazado*), con orbes de plasma esquivables y **Guardián IA de fin de nivel** antes del portal.
  - Eliminar un escuadrón entero da bono de oleada limpia y suelta cápsulas de **Energía** o **Mejora de Cañón**
    (`LÁSER NV.1 → DOBLE NV.2 → TRIPLE NV.3`).
  - **Doble retícula 3D estilo *Star Fox*** con magnetismo claro, indicador de impacto `✕`, y **Salva Multi-Misil en
    `LT`** (mantener para fijar hasta 6 drones y soltar para disparar la ráfaga).
- **Música electrónica, frente de nave e interfaz de consola (`src/sonido.js`, `src/nave.js`, `src/hud.js`, `index.html`, `src/estilo.css`):**
  - Secuenciador electrónico en vivo con Web Audio (126 BPM: bombo, hi-hats, bajo synthwave con filtro dinámico según
    la velocidad y arpegios) más efectos digitales FM.
  - Frente de nave rediseñado con morro biselado tipo caza furtivo, quillas delanteras, cabina adelantada y ópticas LED,
    manteniendo intactas las turbinas y toberas basculantes VTOL.
  - **Menú de consola real:** `◄/►` cambia de Nivel (1 a 6 con estrellas `★★★`), `LB/RB` (o `▲/▼`) cambia de caza, y
    **`A` inicia siempre al instante**.
  - **HUD limpio con botones clarísimos:** insignias grandes con los colores y formas reales del mando Xbox (`(A)`,
    `[LB]`, `[RB]`, `(B)`, `[LT]`) o teclas (`[F]`, `[Z]`, `[C]`, `[B]`) en cada poder y en la barra rápida.
- Verificado en el navegador de T3 (`http://localhost:8765`), sin errores de consola.

## 2026/11/28: rediseño completo de interfaz (Hangar 3D + HUD), gráficos con Bloom y mejoras de jugabilidad

- Juan Pablo pidió revisar todo el juego y su historial, y mejorarlo en tres frentes: interfaz (que estaba muy fea),
  apartado gráfico y jugabilidad/reto. La versión anterior quedó respaldada en `archivo/2026-11-28_antes_redisenio/`.
- **Interfaz y Hangar 3D (`index.html`, `src/estilo.css`, `src/hud.js`, `src/juego.js`):**
  - El menú deja de ser un formulario de texto y pasa a un **Hangar 3D abierto**: la nave elegida flota en primer
    plano dentro del mundo seleccionado (se puede girar arrastrando con el ratón o con el stick derecho) y muestra en
    vivo la transición `VTOL ⇄ ALA`.
  - Tarjetas de nave con retrato 3D y 4 barras limpias (`VEL`, `AGI`, `ARMA`, `BAT`). Los controles pasan a un modal
    aparte (`? Controles`) con dos columnas separadas: **Control Xbox** y **Teclado y Ratón**.
  - Selector de 6 mundos con etiqueta `TÚNEL` / `EXTERIOR`, color propio y el mejor **Rango (`S`, `A`, `B`, `C`)**
    guardado en `localStorage`.
  - **HUD nuevo:** paneles biselados de cristal oscuro, mira y marcadores con doble contorno de contraste (se leen en
    túnel oscuro y contra el cielo de los mundos abiertos), indicador dinámico `MODO VTOL / TRANSICIÓN / MODO ALA`,
    barra de avance con zonas de bifurcación, textos flotantes en 3D y 5 ranuras con iconos vectoriales que cambian
    solas entre botones de Xbox (`A / X / LB / RB / B`) y teclado (`F / G / Z / C / B`).
  - **Pantalla final:** insignia de **Rango `S / A / B / C`** y 4 medallas (*Casco Intacto*, *Ojo Clínico*,
    *Limpieza Total*, *Supersónico*).
- **Gráficos 3D (`src/efectos.js`, `src/tubo.js`, `src/nave.js`, `config/mundos.js`, `config/naves.js`):**
  - Postprocesado WebGL propio (`TH.Post`) con Bloom suave, mapeo de tonos ACES Filmic y aberración radial al chocar
    o en hipervelocidad; sombras suaves en exteriores.
  - Flota consolidada en 4 cazas de turbinas y toberas (**Vórtice, Cóndor, Rayo y Titán**), con conos de postquemador
    reactivos y estelas finas en las puntas de ala que solo aparecen en velocidad (sin cintas rígidas en estacionario).
  - Túneles con costillas estructurales 3D, conductos superiores, lámina de agua reflectante (*Colector Acero* y
    *Box Culvert*) y motas atmosféricas de velocidad.
  - Exteriores sin cuadrícula visible en el suelo, con rocas y matorrales instanciados (`InstancedMesh`), aros guía
    holográficos finos y un segundo mundo al aire libre: **Desfiladero** (cañón de roca roja).
  - Hallazgos con más volumen (racimo de rocas en obstrucciones, nódulos en corrosión), escombros 3D, ondas
    expansivas y **sello luminoso de reparación** sobre la pared al eliminarlos.
- **Jugabilidad y reto (`src/hallazgos.js`, `src/juego.js`, `src/entrada.js`, `src/sonido.js`):**
  - Escaneo ágil en movimiento: pondera qué tan centrado llevas el hallazgo en la mira para poder sacar **Nota A**
    también a velocidad de crucero, sin obligar a frenar en seco.
  - Multi-fijación de hasta 4 blancos manteniendo LT (`FIJADO #1..#4`) y asistencia magnética suave al disparar libre.
  - Obstáculos de pilotaje: **compuertas parciales**, **rotores industriales** y **pórticos**, con bono de
    **Vuelo Rasante** al pasarles cerca a velocidad sin tocarlos.
  - **Aros de recarga de energía + impulso** y **orbes de energía** al eliminar hallazgos inspeccionados; los ramales
    de bifurcación pasan a ser **Ruta Crítica (`×1.5` puntos + más celdas de batería)**.
  - Vibración háptica en el mando Xbox (`vibrationActuator`) y nuevos sonidos sintetizados.
- Verificado en el navegador de T3 (`http://localhost:8765`), sin errores de consola en los 6 mundos y las 4 naves.
- Pendiente:
  - que Juan Pablo lo pruebe con el control Xbox y ajuste a su gusto dificultad, velocidades o apariencia.

## 2026/11/27 (2): primer mundo al aire libre, «Oleoducto»

- Juan Pablo preguntó si podía haber mundos en espacios libres y pidió diseñar uno.
- Hecho: mundo **Oleoducto** (`config/mundos.js`, bloque `abierto`). La nave vuela por fuera de una tubería
  elevada sobre soportes, que cruza un valle al atardecer.
  - La ruta es el mismo eje procedural del tubo, 4,5 m por encima del lomo de la tubería. Sin bifurcaciones y con
    subidas más suaves.
  - Los hallazgos están en la cara exterior de la tubería (lomo y costados). Las obstrucciones son rocas sobre el
    lomo.
  - Se choca contra la tubería, las columnas y el suelo. Si la nave se aleja más de 26 m de la ruta, una fuerza
    suave la devuelve y aparece «VUELVE A LA RUTA».
  - Tiene cielo con degradado y sol, suelo con colinas lejos de la tubería, bridas en cada soporte, anillos guía
    (solo visuales) cada 45 m y un portal de llegada.
  - Código: `prepararAbierto`, `consultaAbierto` y `construirAbierto` en `src/tubo.js`; luces, niebla y corredor en
    `src/juego.js`; `marcoPared` en `src/hallazgos.js`.
- Verificado en el navegador de T3, sin errores en la consola:
  - el mundo se arma en unos 65 ms;
  - funcionan el vuelo, los choques con el suelo, el límite lateral, la hipervelocidad y la llegada a la meta;
  - los mundos de tubo siguen funcionando.
- Pendiente:
  - que Juan Pablo lo juegue y diga qué le cambia;
  - si gusta, más mundos abiertos (por ejemplo, líneas de transmisión, puentes o un cañón).

## 2026/11/27: el juego se llama Inspector

- A Juan Pablo no le gustaba el nombre «Tubo Hallazgos». Eligió **Inspector**.
- Cambiado en el título de la pestaña, el menú, el README, `.claude/launch.json` y los encabezados de `CLAUDE.md` y este historial.
- La carpeta también cambió: de `C:\Proyectos\tubo-hallazgos` a `C:\Proyectos\inspector`. Se actualizaron las
  referencias en `C:\Proyectos\AGENTS.md` y en el `AGENTS.md` del simulador web. Los récords guardados no se
  pierden. La conversación vieja sigue en `C:\Users\jp_ga\.claude\projects\C--Proyectos-tubo-hallazgos`.
- Pendiente: lo mismo de la sesión anterior (elegir nave, jugarlo con el control, la nube de puntos).

## 2026/10/28 (8): naves con toberas y turbinas

- A Juan Pablo le gusta la transición: en estacionario los motores apuntan abajo y en crucero basculan. No le
  gustan las hélices. Pidió diseños con toberas de caza VTOL (tipo Harrier o F-35B), redondos y más bonitos, sin
  perder el VTOL ni los cuatro puntos de apoyo. La nave actual se deja para comparar.
- Hecho: tres naves nuevas en el selector.
  - Cóndor: cuatro toberas basculantes, tipo Harrier.
  - Rayo: tobera trasera giratoria y ventilador de sustentación que se apaga en vuelo de ala, tipo F-35B.
  - Vórtice: alas en X con cuatro turbinas redondas basculantes en las puntas.
  - Todas lisas, con tomas de aire redondas, escape que brilla con el empuje y sonido de turbina más agudo.
- Los retratos del menú ahora encuadran también la envergadura.
- Verificado en el navegador, sin errores, con renders en estacionario y en crucero.
- Pendiente: que Juan Pablo elija cuál le gusta más para seguir puliendo ese diseño.

## 2026/10/28 (7): HUD simple de videojuego

- Juan Pablo pidió:
  - poner la mira y la «W» de distinto color;
  - quitar telemetría: el juego debe ser divertido, simple y fácil de interpretar;
  - que se note cuándo hay poder, cuándo hay protección y cuándo la nave se daña al chocar.
- Hecho:
  - mira en ámbar y «W» en verde;
  - arriba: puntaje, avance y batería como barra de vida grande (parpadea y muestra «−X %» al chocar);
  - abajo: velocidad y cinco botones de armas y poderes que se encienden cuando están listos;
  - bordes: rojo del lado de la pared cercana, marco del color del poder activo con su cuenta regresiva;
  - sacudida de cámara al chocar y avisos de poder listo y de golpe absorbido por el escudo;
  - quitados: rumbo, modo y sustentación, panel de datos, indicador de sección, distancias y rótulos.
- Verificado en el navegador, sin errores.
- Pendiente: que Juan Pablo lo juegue y diga si se lee bien.

## 2026/10/28 (6): HUD más limpio y poder de hipervelocidad

- Juan Pablo pidió:
  - quitar las cintas laterales, la escalera punteada con números y el marcador de trayectoria;
  - dejar la cruz con el punto y la «W»;
  - mostrar la velocidad abajo;
  - un poder de velocidad abrumadora por unos segundos que lleve la nave sola por el tubo sin tocarlo, al estilo
    Mario. El vuelo normal sigue igual de rápido que en el simulador de confinados.
- Hecho:
  - el HUD queda con la cruz, la «W», el rumbo, el modo de vuelo y la velocidad grande abajo;
  - poder Hipervelocidad (B, costo 80): 4 s a 55 m/s con piloto automático por el eje, sin daño ni consumo, que
    arrasa los hallazgos que cruza, con la cámara abierta y estelas;
  - `TH.Juego.avanzar()` para probar sin animación.
- Verificado con `avanzar`: 212 m en 4 s sin toques, 2 hallazgos arrasados y salida a velocidad manejable. Sin
  errores en la consola.
- Pendiente: que Juan Pablo lo juegue con el control.

## 2026/10/28 (5): fijación automática, misiles y poderes

- Juan Pablo pidió:
  - que con el gatillo izquierdo la mira se vaya sola al blanco y los disparos lleguen guiados (sin LT,
    disparo derecho);
  - dos misiles en A y X;
  - pasar LB y RB a un poder de defensa y otro de ataque que se ganen con puntos;
  - dejar por ahora los instrumentos de navegación.
- Hecho (`config/armas.js`):
  - fijación con LT, con la cruz y el rombo «FIJADO» sobre el blanco, y disparos guiados;
  - misil guiado (A) y racimo de 4 (X), con explosión de área y munición que se recarga con puntos;
  - escudo (LB) y sobrecarga (RB), con carga por puntos;
  - subir y bajar pasan a la cruceta;
  - panel de armas y poderes en el HUD y ayuda del menú actualizada.
- Verificado en el navegador, sin errores: fijación sobre una obstrucción con 3 de 3 aciertos guiados, misiles que
  eliminan, escudo activo y sobrecarga negada por falta de carga.
- Pendiente:
  - los comentarios de Juan Pablo al jugar;
  - decidir qué instrumentos de navegación se van quitando.

## 2026/10/28 (4): vuelo híbrido, nave facetada, HUD aeronáutico y objetivos

- Juan Pablo pidió:
  - conservar la interfaz aeronáutica del simulador;
  - quitar lo redondo de la nave y que parezca un dron VTOL conceptual, tipo caza;
  - combinar la física de cuadricóptero de freestyle con la de ala fija;
  - que los objetivos sean más claros, retadores y cercanos a la realidad de una inspección.
- Hecho:
  - vuelo híbrido: el ala sostiene el peso desde unos 13 m/s, los rotores basculan, la nave va nivelada, la
    velocidad sigue a la nariz y alabear hace girar. En crucero gasta menos de la mitad (393 W a media palanca,
    contra 900 W quieta). Velocidades máximas: Aguja ~22 m/s, Halcón ~26, Topo ~17;
  - nave facetada: alas en X con góndolas hexagonales basculantes (Aguja y Topo) o alas planas (Halcón);
  - HUD: escalera de cabeceo, rumbo, cintas de velocidad y de piso, modo VTOL / TRANSICIÓN / ALA con la
    sustentación, vector velocidad, escáner cuadrado;
  - objetivos: contactos «?» del sensor, nota de inspección A/B/C según distancia y estabilidad (con consejos
    ACÉRCATE / ESTABILIZA), puntos por inspeccionar y racha de eliminaciones hasta ×3;
  - las guías del tubo pasan a balizas segmentadas (configurable).
- Verificado:
  - en el navegador, sin errores en la consola;
  - la física con simulación paso a paso de las tres naves, sin toques siguiendo el eje del tubo.
- Pendiente:
  - que Juan Pablo juegue con el control y diga cómo se siente;
  - decidir si se agregan misiones con orden de trabajo.

## 2026/10/28 (3): anillos de luz más anchos

- Juan Pablo aclaró que los «círculos más amplios» eran los anillos de luz del tubo.
- Ahora son bandas de 0,3 m pegadas a la pared y con la forma de la sección. El ancho se ajusta en
  `config/tubo.js` (`ancho_anillo_guia_m`) y el del portal de salida en `ancho_portal_m`.
- Verificado en el navegador sin errores.
- Pendiente: los comentarios de Juan Pablo después de jugar.

## 2026/10/28 (2): mundos con secciones distintas y nave más puntiaguda

- Juan Pablo pidió:
  - varios mundos, con contornos que no sean solo circulares (como los box culverts) y que cambien;
  - círculos «más amplios»;
  - una nave más puntiaguda y aerodinámica, tipo caza de la Alianza de Star Wars.
- Hecho:
  - la sección del tubo ahora es una superelipse y puede ser circular, elíptica, rectangular, con chaflanes o
    abovedada;
  - cuatro mundos en `config/mundos.js` (Alcantarilla, Box culvert, Galería, Mutante), con su textura y colores,
    que se eligen en el menú;
  - los anillos guía, las tapas, el indicador de sección del HUD, los choques y los hallazgos siguen la forma;
  - nave con nariz larga, canards, cañones en las puntas del ala, aletas, toberas con brillo y ductos más grandes.
- Verificado en el navegador con los cuatro mundos, sin errores. Juan Pablo ya tiene un Xbox 360 Controller
  conectado.
- Pendiente:
  - confirmar si «círculos más amplios» eran los ductos o los anillos del tubo;
  - los comentarios después de jugar.

## 2026/10/28: proyecto nuevo y MVP web jugable

- Paso 0: revisé el simulador web de espacios confinados (`simulador_vuelo.html`, solo lectura). De ahí reutilicé el
  stack (HTML + three.js r128 + canvas + Web Audio + Gamepad API), el modelo de vuelo de `step()`, la lectura del
  control, las tarjetas de aeronave y la estética de visor. Del Unreal `C:\Proyectos\SimuladorSIATA` tomé, como
  referencia, la forma de organizar los parámetros (`FPerfilAeronave`).
- Carpeta creada en `C:\Proyectos\tubo-hallazgos` (Juan Pablo eligió `C:\Proyectos`).
- Parámetros en `config/` con unidades. Código en `src/`. Están `CLAUDE.md` y `README.md`.
- El MVP incluye:
  - tubo procedural por semilla (curvas, estrechamientos, cámaras, bifurcaciones);
  - tres naves VTOL (Aguja, Halcón, Topo);
  - cuatro tipos de hallazgo;
  - escaneo y disparo, batería como vida, puntaje con desglose y récord;
  - cámaras en tercera persona y FPV, pausa y menús con el control.
- Verificado en el navegador:
  - sin errores en la consola;
  - el vuelo, el escaneo, la eliminación de cada tipo, la bifurcación, la meta y la batería agotada funcionan con
    las tres naves.
- Pendiente:
  - probar con un control físico;
  - que Juan Pablo juegue y dé comentarios sobre la física, la dificultad, el daño por toque y los puntos;
  - después, decidir el contenido nuevo y el plan para Unreal.
