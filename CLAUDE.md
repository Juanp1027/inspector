# Inspector · Cyber-VTOL Arcade: contexto para cualquier IA

Videojuego arcade 3D en el que un caza VTOL híbrido (física de dron + ala fija) recorre **6 mundos planetarios y de
espacio profundo sin tubos** (**Marte**, **Cinturón de Asteroides**, **Europa**, **Titán**, **Ío Volcánico** y
**Singularidad**), combate escuadrones de drones en formación al estilo *Space Invaders / Star Fox* y derrota al
Guardián IA de cada sector, al ritmo de música electrónica underground con protagonismo de bajos (estilo **Dennis Cruz ×
Funk Tribu**) sintetizada en tiempo real. Primero se pule en web; cuando las mecánicas estén cerradas se porta a Unreal Engine.

## Reglas del proyecto

- Este proyecto se trabaja SOLO en sus propios chats. El proyecto hermano `moto-doble-proposito` se trabaja en
  otro chat: no tocarlo.
- No crear ni tocar nada en Unreal hasta que Juan Pablo lo pida.
- Originales de referencia, SOLO LECTURA:
  - Simulador web: `H:\My Drive\EAFIT\SIATA\Desarrollo\Simulador espacios confinados\simulador_vuelo.html`.
  - Unreal: `C:\Proyectos\SimuladorSIATA` (ver `Source/SimuladorSIATA/DronFPV.h`, struct `FPerfilAeronave`).
- Todos los parámetros (física, controles, naves, tubo, hallazgos, puntaje, cámara, sonido) van en `config/*.js`,
  con unidades en el nombre de la clave (`_m`, `_s`, `_kg`, `_Wh`, `_grados`...). No quemar números en `src/`.
- Sin assets con derechos de autor: geometría procedural y sonido sintetizado con Web Audio.
- Actualizar este archivo y `HISTORIAL.md` al final de cada etapa.

- **Link para Juan Pablo**: el juego está publicado como Artifact privado en
  https://claude.ai/artifact/DHpduLegQEPcASXwqTpcwB. Después de CADA cambio, volver a publicar `index.html` en
  ese mismo URL, con todos los archivos de `config/` y `src/` en `files`, y darle el link. Él lo pidió así
  («siempre que hagas algo, me lo das para yo abrirlo»). En local también corre en http://localhost:8765
  (`.claude/launch.json`).
- **Link para el browser de T3** (pedido de Juan Pablo el 2026/11/27): después de CADA avance, prender el servidor
  local si está apagado (`python -m http.server 8765` en esta carpeta, en segundo plano) y darle el enlace
  http://localhost:8765, además del link del Artifact. Al hacer clic en el enlace se abre Chrome, no T3: hay que
  abrirlo con la herramienta `preview_open` de T3 (`target: {kind: "environment-port", port: 8765}`) para que
  aparezca en el panel del navegador de T3, y recargarlo después de cada avance.

## Stack

- HTML + JavaScript sin compilar (scripts clásicos, sin módulos, para que `index.html` también abra con doble clic),
  three.js r128 desde cdnjs (el mismo del simulador original), HUD en canvas 2D, Web Audio y Gamepad API.
- Para servirlo: `python -m http.server 8765` en esta carpeta (ver README).

## Estructura

- `index.html`: menú, pausa, pantalla final y carga de scripts (primero `config/`, después `src/`).
- `config/`: `fisicas.js`, `naves.js`, `controles.js`, `camara.js`, `tubo.js`, `mundos.js`, `hallazgos.js`,
  `puntaje.js`, `sonido.js`. Cada uno agrega su objeto a `window.CONFIG`.
- `src/`:
  - `util.js` (TH.rng, mkTex, glow; convención: adelante −Z, arriba +Y, derecha +X, yaw positivo a la izquierda);
  - `tubo.js` (generación por tramos, consultas de holgura, rayos, mallas, uniones de ramales en el sombreador);
  - `nave.js` (física, estelas y animación) y `nave_modelo.js` (modelado 3D de las 7 naves: loft cerrado, perfiles NACA con grosor, góndolas torneadas; sin huecos);
  - `hallazgos.js` (tipos, comportamientos, escaneo, impactos, obstrucciones y chorros);
  - `efectos.js` (chispas, destellos y proyectiles);
  - `entrada.js` (gamepad, teclado y ratón);
  - `sonido.js`, `hud.js`;
  - `juego.js` (bucle, estados menú/jugando/pausa/fin, cámaras, puntaje y menús).
- Depuración en la consola del navegador: `TH.Juego.s()` (estado de la nave), `TH.Juego.J()` (puntaje),
  `TH.Juego.tubo()`, `TH.Juego.H()`.

## Decisiones tomadas

- **Nombre**: el juego se llama **Inspector** (Juan Pablo, 2026/11/27; antes «Tubo Hallazgos»).
- **Carpeta**: `C:\Proyectos\inspector` (elegida por Juan Pablo, junto al Unreal; fuera de Google Drive). Hasta el
  2026/11/27 fue `C:\Proyectos\tubo-hallazgos`; las conversaciones viejas están en
  `C:\Users\jp_ga\.claude\projects\C--Proyectos-tubo-hallazgos`.
- **Física** (adaptada de `step()` del simulador original, modo ÁNGULO): los sticks piden una aceleración en el marco
  de la mira, más la compensación de la gravedad (se sostiene sola en el aire). Eso da un vector de empuje, con la
  inclinación limitada a `inclinacion_max_grados` y el empuje a `empuje_peso`. La nave inclina su eje hacia ese
  vector con `tau_actitud_s`, y los motores responden con `tau_motor_s`. Después actúan la gravedad, el arrastre
  `½ρ·CdA·v² + lineal`, la corriente del tubo con ráfagas y, cerca de la pared, turbulencia y succión.
  `freno_asistido_1_s` frena la nave cuando se suelta el stick; en 0 la nave deriva libre. La física corre en pasos
  fijos de 1/240 s y se dibuja interpolando, como en el original.
- **Batería = vida**: la potencia es `P_est·(T/mg)^1.5 + P_aux`, la misma curva del original. `P_est` se calibra con
  `duracion_estacionario_min`. También gastan batería el escáner, cada disparo, cada toque, el raspado contra la
  pared y el chorro de las fugas. Con la batería en 0 se acaba el vuelo.
- **Controles de doble stick**: el stick izquierdo mueve. Adelante va hacia donde mira la mira (con su cabeceo), y
  el movimiento de lado es horizontal. LB/RB bajan y suben. El stick derecho apunta y el fuselaje sigue a la mira
  con `tau_rumbo_s`. LT escanea y RT dispara. Con teclado y ratón: WASD, Espacio/Shift, ratón con el puntero
  capturado, clic derecho escanea y clic izquierdo dispara.
- **Tubo**: el eje se arma por tramos (recto, curva, estrechamiento, cámara ancha, bifurcación) con una semilla, así
  que la misma semilla da el mismo tubo. El rumbo y el cabeceo están limitados para que el tubo no se cruce. Una
  bifurcación es un ramal paralelo que se separa y vuelve a unirse. El hueco de cada unión se abre en el
  sombreador: cada pared descarta los fragmentos que quedan dentro del otro tubo (cápsulas en uniforms, máximo 40).
  Los choques usan la unión de los ramales: manda la mayor holgura.
- **Hallazgos**: hay cuatro tipos. La grieta es fija y pequeña, de 1 golpe. La corrosión crece desde el inicio del
  vuelo: necesita más golpes y da menos puntos mientras más grande. La fuga se desplaza por la pared y lanza un
  chorro que empuja y gasta batería. La obstrucción es fija y sólida: se choca contra ella y necesita 6 golpes.
  Para detectar un hallazgo hay que mantenerlo dentro del cono del escáner, a la vista, durante
  `tiempo_marcado_s`. Eliminar uno detectado vale ×2.
- **Puntaje**: hallazgos (×2 si se detectaron), bono por metro avanzado cerca del centro y −100 por toque. Al
  llegar se suman los bonos de tiempo, sin toques, precisión (aciertos / disparos) y batería restante, y se restan
  los hallazgos perdidos. El récord se guarda por semilla y nave en localStorage.
- **Naves** (`config/naves.js`): flota consolidada en cuatro cazas VTOL de turbinas y toberas (**Vórtice**, **Cóndor**,
  **Rayo** y **Titán**; los modelos viejos de hélices quedaron respaldados en `archivo/2026-11-28_antes_redisenio/`).
  Cada nave muestra barras visuales en el Hangar 3D y también su modelo 3D en vivo haciendo la transición `VTOL ⇄ ALA`.
- **Modelo de la nave**: fuselaje de revolución afilado hacia adelante y aplanado, ala delta, brazos en V
  adelantados y ductos en las puntas que se inclinan hacia adelante con la velocidad (hasta
  `inclinacion_ducto_max_grados`). Tiene rotor de cola opcional, luz roja a babor, verde a estribor,
  estroboscopio blanco en la cola y estelas de cinta en cada ducto.
- **Mundos y secciones** (`config/mundos.js`): la sección transversal es una superelipse con ancho, alto y un
  exponente arriba y otro abajo. Así salen las formas circular, elíptica, rectangular, con chaflanes y abovedada
  (como los box culverts del simulador). Cada mundo elige sus formas por peso, cada cuánto cambian
  (`largo_forma_m`) y la transición, además de la textura (acero, concreto o ladrillo) y los colores. Hay cuatro
  hay cuatro mundos de tubo (*Colector Acero*, *Box Culvert*, *Galería Antigua* y *Núcleo Mutante*, con costillas 3D,
  conductos y lámina de agua reflectante) y dos mundos abiertos (*Oleoducto* y *Desfiladero*, con terreno de tres
  tonos sin cuadrícula y rocas/matorrales con `InstancedMesh`). Las bifurcaciones son **Rutas Críticas** (`×1.5`
  puntos y más celdas de recarga).
- **Postprocesado, obstáculos y energía** (2026/11/28): `TH.Post` en `src/efectos.js` aplica Bloom y mapeo de tonos
  ACES Filmic. `src/hallazgos.js` añade compuertas parciales, rotores industriales, pórticos, detección de vuelo
  rasante, aros de recarga de batería y orbes de energía al eliminar hallazgos inspeccionados, además de multi-fijación
  de hasta 4 blancos con LT y vibración del control Xbox (`TH.Entrada.vibrar`).
- **Interfaz y HUD** (2026/11/28): Hangar 3D abierto en `index.html` + `src/estilo.css`, modal separado de controles,
  `src/hud.js` con paneles biselados, iconos vectoriales adaptativos Xbox/Teclado, mira de alto contraste y pantalla
  final con Rangos `S / A / B / C` y medallas. Las siguientes notas sobre la geometría original de las bifurcaciones:
  siempre circulares. La holgura es `(R(θ) − d)·cos` del ángulo entre el radio y la normal, y la normal sale de
  la derivada de R(θ).
- **Mundos abiertos** (pedido de Juan Pablo el 2026/11/27). Si un mundo tiene el bloque `abierto`, el tubo deja de
  ser un tubo: el eje procedural pasa a ser la ruta de vuelo y debajo va una tubería elevada (`radio_tubo_m`,
  `altura_ruta_sobre_tubo_m`), con soportes y suelo. `TH.Tubo.consulta` devuelve la holgura al obstáculo más
  cercano (tubería, suelo o columna), con `nOut` hacia él, así que la física, la cámara, los rayos y el HUD no
  cambian. El suelo es una malla regular (`terreno`) que la física lee con la misma triangulación (`sueloY`).
  Fuera de `corredor_m` actúa una fuerza suave de regreso, sin daño. Primer mundo abierto: **Oleoducto**.
- **Estilo de la nave** (pedido de Juan Pablo el 2026/10/28): caza puntiagudo y aerodinámico, en la línea de los
  cazas de la Alianza de Star Wars (inspirado, sin copiar ningún diseño). Tiene nariz larga
  (`largo_nariz_factor`), canards, cañones en las puntas del ala, aletas de cola, toberas que brillan según el
  empuje y ductos más grandes.
- **Vuelo híbrido cuadricóptero + ala** (pedido de Juan Pablo el 2026/10/28, en `src/nave.js` y `ala` en cada
  nave):
  - `w` va de 0 a 1 según la velocidad hacia la nariz, entre `velocidad_transicion_m_s` y
    `velocidad_ala_plena_m_s`.
  - La sustentación es `½ρv²·S·cl_max`, con tope en `sustentacion_max_g`, y sostiene hasta lo que se pide en el
    eje del cuerpo. Los rotores ponen el resto y se inclinan hacia esa dirección en proporción a `w`.
  - Solo los rotores gastan batería, así que en crucero se ahorra (a media palanca, 393 W contra 900 W quieta).
  - Con `w` alto:
    - el cuerpo va nivelado, sin inclinarse para avanzar, y alabea en los giros (fuerza centrípeta coordinada);
    - el límite de inclinación sube a `inclinacion_max_crucero_grados`;
    - una fuerza lateral hace que la velocidad siga a la nariz;
    - el stick izquierdo de lado hace girar (`alabeo_gira_grados_s`);
    - el freno asistido baja (la nave planea).
  - Hay arrastre inducido según `alargamiento`.
  - El freno asistido solo actúa con el stick casi suelto (menos de 0,3).
- **Diseño de la nave** (sin formas redondas, a pedido de Juan Pablo):
  - fuselaje y cabina facetados (sección hexagonal);
  - alas en X (cuatro góndolas: Aguja y Topo) o planas (dos: Halcón);
  - góndolas hexagonales con rotor en las puntas, que basculan hasta `inclinacion_ducto_max_grados` según `w`;
  - toberas rectangulares, canards, aletas y sonda pitot.
- **Diseños con turbinas** (pedido de Juan Pablo el 2026/10/28: los rotores le parecen feos, quiere toberas de
  caza VTOL lisas y redondas; los diseños de rotores facetados se quedan para comparar). `modelo.propulsion` en
  `naves.js` y `modeloJet()` en `nave.js`:
  - **Cóndor** (`toberas4`): cuatro toberas basculantes a los lados del fuselaje, tipo Harrier, con ala alta de
    diedro negativo.
  - **Rayo** (`tobera_trasera`): tobera trasera que gira hacia abajo, más ventilador de sustentación detrás de la
    cabina, tipo F-35B. El ventilador se apaga en vuelo de ala (`apagaEnAla`). Derivas dobles.
  - **Vórtice** (`turbinas_punta`): alas en X con cuatro turbinas redondas en las puntas, con toma, ventilador
    que gira y cono de escape.
  - Todas tienen fuselaje liso con tomas de aire laterales redondas. Las toberas y turbinas apuntan abajo en
    estacionario y basculan hacia atrás en vuelo de ala (`inclinacion_ducto_max_grados`). El brillo del escape
    sigue al empuje.
- **HUD aeronáutico** (como el simulador original, sin círculos): símbolo de la nave en «W», cinta de rumbo, modo
  VTOL / TRANSICIÓN / ALA con la barra de sustentación y escáner con marco cuadrado. La escalera, las cintas y
  el vector velocidad se quitaron después; ver «Armas y poderes».
- **Objetivos más claros y retadores**:
  - contactos del sensor (rombos «?» a menos de `contacto_alcance_m`);
  - calidad de inspección: distancia × (0,4 + 0,6·estabilidad), donde la estabilidad es la menor entre la de
    velocidad y la de giro de la mira. Da nota A/B/C (`inspeccion.notas`), con puntos al inspeccionar y
    multiplicador al eliminar;
  - racha (`racha_*` en `puntaje.js`).
- **Armas y poderes** (`config/armas.js`, pedido de Juan Pablo el 2026/10/28):
  - **Fijación**: con LT (escanear), la mira se va sola al hallazgo más centrado dentro del cono de fijación
    (`semiangulo_factor` y `alcance_factor` sobre el escáner, a la vista). El blanco se mantiene mientras siga
    cerca del cono. RT dispara hacia él con guiado (`giro_disparo_guiado_grados_s`). Sin LT, el disparo sale
    derecho.
  - **Misiles**: A dispara el guiado (daño 6 y explosión) y X el racimo (4 minimisiles a blancos distintos). Van al
    blanco fijado o buscan uno al frente. Aceleran, se guían y explotan con daño de área, también al chocar con
    la pared cerca de un hallazgo. La munición se recarga con los puntos ganados (`puntos_por_recarga`).
  - **Poderes**:
    - LB, escudo (defensa): los toques no gastan batería ni restan puntos, y los chorros no hacen daño;
    - RB, sobrecarga (ataque): ×2 cadencia y ×2 daño.
    Cuestan carga, que se gana con los puntos (`puntos_por_unidad`, `ganar()` en `juego.js`).
  - **Subir y bajar**: pasan a la cruceta ↑↓. En teclado: F misil guiado, G racimo, Z escudo, C sobrecarga; el
    clic central también lanza el misil guiado.
  - **Hipervelocidad** (B o tecla B, costo 80): durante 4 s la nave va a 55 m/s con piloto automático por el eje
    del tubo (mira `anticipacion_m` adelante; en un ramal sigue al principal). En ese tiempo:
    - no gasta batería ni recibe daño;
    - arrasa los hallazgos que se cruza (`radio_arrasa_m`);
    - la cámara se abre (`campo_vision_extra_grados`) y aparecen estelas de velocidad.
    Al terminar, la velocidad baja al 80 % de la máxima normal.
- **HUD de videojuego, simple** (2026/10/28, a pedido de Juan Pablo: «no necesitamos tanta telemetría, que sea
  divertido y fácil de interpretar»). `src/hud.js` dibuja solo:
  - **arriba**: el puntaje (con la racha), una barra fina de avance por el tubo y la batería como barra de vida
    grande. La batería tiene celdas, parpadea al recibir un golpe, muestra «−X %» y avisa «BATERÍA BAJA»;
  - **centro**: la «W» de la nave en verde y la mira del arma en ámbar, que toma el color del blanco fijado.
    Al escanear sale la nota A/B/C en grande junto a la mira;
  - **abajo**: la velocidad en grande y cinco botones (A misil, X racimo, LB escudo, RB ataque, B hiper), que se
    encienden y laten cuando están listos y muestran la cuenta cuando están activos. Encima va la barra de carga;
  - **bordes**: brillo rojo del lado de la pared cercana (`aviso_pared_m`), marco del color de cada poder activo
    con su nombre y la cuenta regresiva, y destello rojo con sacudida de cámara al chocar
    (`sacudida_golpe_m`).
  - Aviso «… LISTO · botón» cuando un poder alcanza su costo. El escudo avisa cuando absorbe un golpe.
  - Se quitaron la cinta de rumbo, el modo y la sustentación, el panel de datos, el indicador de sección, las
    distancias y los rótulos de cámara y nave.
- **Pruebas**: con la pestaña oculta, el navegador frena `requestAnimationFrame`. Para probar sin animación:
  `TH.Juego.avanzar(seg, {my: 1}, ["hipervelocidad"])` en la consola.
- **Guías del tubo**: balizas segmentadas (`estilo_guia: "balizas"`, `patron_balizas`), como luces de
  aproximación. Con `"anillo"` vuelven a ser continuas.
- **Cámaras**: tercera persona (detrás de la mira, sin salirse del tubo) y FPV (en la nariz, con parte del alabeo
  del cuerpo). Se alternan con Y o V.

## Plan para portar a Unreal (cuando se valide)

Seguir el patrón de `SimuladorSIATA`: unidades SI en los datos y conversión a cm al mover actores.

- `naves.js` → DataTable de `FPerfilNave` (como `FPerfilAeronave`: Masa, EmpujePeso, InclinacionMax, TauActitud...).
- `fisicas.js`, `tubo.js`, `puntaje.js`, `camara.js` → DataAssets.
- `hallazgos.js` → DataTable de `FTipoHallazgo`.
- `controles.js` → Enhanced Input.
- Tubo: Spline más ProceduralMesh. El descarte de las uniones de ramales se puede hacer con booleanas de geometría
  o con un material con máscara de cápsulas.
- Para exportar a JSON: en la consola, `copy(JSON.stringify(CONFIG, null, 2))`.

## Estado actual (2026/10/28)

- **Etapa 1 (MVP web) lista y verificada en el navegador**:
  - menú con selector de naves;
  - vuelo, escaneo, disparos y los cuatro tipos de hallazgo;
  - bifurcación con hueco de unión;
  - toques y daño, meta, batería agotada, pantalla final con desglose;
  - pausa y FPV.
  - Sin errores en la consola, unos 230 cuadros/s en el navegador de prueba.
- **Etapa 2 (primeros comentarios) lista**:
  - cuatro mundos con sección variable y selector en el menú;
  - la nave rediseñada más puntiaguda, con ductos más grandes.
  - Verificado en los cuatro mundos sin errores.
- Juan Pablo ya conectó un Xbox 360 Controller (el navegador lo detecta). Falta que confirme cómo se siente.
- «Círculos más amplios» eran los anillos de luz del tubo (lo confirmó Juan Pablo). Ahora son bandas pegadas a la
  pared, de `ancho_anillo_guia_m` (0,3 m), con la forma de la sección (`config/tubo.js`, `apariencia`). Los ductos
  más grandes se quedan.
- Vista previa en la app: `.claude/launch.json` sirve esta carpeta en el puerto 8765.
- **Etapa 3 lista** (verificada sin errores):
  - vuelo híbrido cuadricóptero + ala;
  - nave facetada en X;
  - HUD aeronáutico;
  - contactos, calidad de inspección y racha;
  - guías en balizas.
- Ideas propuestas para más adelante:
  - misiones con orden de trabajo (como las inspecciones reales: «inspecciona 5 grietas con nota B o mejor»);
  - fugas que se agravan si no se atienden;
  - tramos con obstrucción que bloquea el paso hasta eliminarla.
- **Etapa 4 lista** (verificada sin errores): fijación con LT y disparos guiados, misiles guiado y racimo,
  poderes escudo y sobrecarga, cargas por puntos y HUD de armas.
- **Siguiente**: los comentarios de Juan Pablo al jugar con el control (física híbrida, objetivos, armas). Luego
  decidir qué instrumentos se quitan.
