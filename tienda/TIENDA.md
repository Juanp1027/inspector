# INSPECTOR: kit de tienda

Imágenes en esta carpeta:

| Archivo | Para qué |
| :--- | :--- |
| `portada_itch_630x500.png` | Portada en itch.io |
| `portada_1280x720.png` | Portada en CrazyGames y en redes |
| `capsula_steam_920x430.png`, `capsula_steam_616x353.png` | Cápsulas de Steam (cuando haya página) |
| `capturas/01…08` | Capturas de pantalla (1280×800), una por mundo y el hangar |

Paquete del juego: `python herramientas/empaquetar.py` → `dist/inspector-web-0.9.0.zip`.

---

## Textos en español

**Nombre:** INSPECTOR

**Frase corta (máx. 1 línea):** Combate espacial a toda velocidad en siete mundos, de Marte al borde de un agujero negro.

**Descripción:**

Pilota un interceptor a través de siete sectores: los valles rojos de Marte, un cinturón de asteroides, cavernas
abisales, el hielo de Europa bajo Júpiter, las dunas de Titán, los volcanes de Ío y la Singularidad, frente a un
agujero negro.

- 7 naves con manejo propio: de interceptores ágiles a cañoneras acorazadas.
- Escuadrones enemigos que te persiguen, se te ponen en la cola y atacan en formación.
- Poderes: misil guiado, escudo, ataque ×2 e hiper-turbo.
- Música electrónica generada en tiempo real, distinta en cada mundo.
- Teclado y ratón, mando de Xbox o PlayStation, y pantalla táctil.
- Tres niveles de dificultad, español e inglés.

**Etiquetas:** acción, espacio, naves, disparos, arcade, ciencia ficción, 3D, combate aéreo, un jugador

---

## Texts in English

**Name:** INSPECTOR

**Tagline:** High-speed space combat across seven worlds, from Mars to the edge of a black hole.

**Description:**

Fly an interceptor through seven sectors: the red valleys of Mars, an asteroid belt, abyssal caverns, the ice of
Europa under Jupiter, the dunes of Titan, the volcanoes of Io and the Singularity, facing a black hole.

- 7 ships, each with its own handling: from agile interceptors to armored gunships.
- Enemy squadrons that hunt you down, get on your six and attack in formation.
- Powers: guided missile, shield, attack ×2 and hyper-boost.
- Electronic music generated in real time, different on every world.
- Keyboard & mouse, Xbox or PlayStation controller, and touchscreen.
- Three difficulty levels, English and Spanish.

**Tags:** action, space, shooter, arcade, sci-fi, 3D, flight, dogfight, singleplayer

---

## Cómo subirlo a itch.io (gratis, demo)

1. Crear cuenta en itch.io (la crea Juan Pablo) y en *Payouts* elegir PayPal o Payoneer.
2. *Upload new project* → Kind of project: **HTML**.
3. Subir `dist/inspector-web-0.9.0.zip` y marcar **This file will be played in the browser**.
4. Tamaño de la ventana: 1280 × 720, con **Fullscreen button** activado y **Mobile friendly** activado.
5. Pricing: *No payments* para la demo, o *Donate* (pago voluntario) con mínimo 0.
6. Portada: `portada_itch_630x500.png`. Capturas: `capturas/`.
7. Género: Action / Shooter. Etiquetas de la lista de arriba.
8. Guardar primero como **Draft** (borrador), probarlo y luego publicarlo.

## CrazyGames (después de itch.io)

- Subir el mismo zip en su portal de desarrolladores. El juego ya trae la conexión con su SDK (`src/plataforma.js`):
  se activa sola en su dominio y avisa inicio, pausa y logros. No muestra anuncios todavía.
- Requisitos: que cargue rápido (el zip pesa 0,4 MB) y que funcione en celular.

## Steam (versión completa)

- Cuenta Steamworks y pago de US$100 por juego; formulario de impuestos (W-8BEN) y datos bancarios.
- La página "Próximamente" debe estar publicada al menos 2 semanas antes del lanzamiento.
- La versión de escritorio está en `escritorio/` (Electron). `npm run build` arma la carpeta que se sube.
- Faltan para Steam: tráiler (30–60 s), logros (con `steamworks.js`) y probar con mando en pantalla completa.

**Precio sugerido para Steam:** US$4,99 (rango US$3–7 para un juego indie arcade de este tamaño).
