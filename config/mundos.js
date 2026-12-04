// Campaña de 7 mundos vastos (planetas abiertos, espacio profundo y cavernas abisales subterráneas; CERO tubos).
// Cada mundo tiene su propia atmósfera musical sobre la base electrónica de bajos profundos.
CONFIG.mundos = {
  marte: {
    // Física real del lugar: gravedad, aire (sin aire = vacío: propulsores en vez de hélices, sin ala ni viento)
    entorno: { gravedad_m_s2: 3.71, densidad_aire_kg_m3: 0.020, atmosfera: "CO₂ muy tenue", viento: true },
    nivel: 1, nombre: "Marte", subtitulo: "Valles Marineris · Planeta Rojo", dificultad: 1,
    musica: "marte_base", musica_nombre: "Groove base",
    descripcion: "Valles inmensos de óxido rojo, cráteres abiertos y arcos naturales bajo Fobos y Deimos.",
    color_niebla: "#9e4b33", color_guia: "#00f5d4",
    semilla_base: 105,
    abierto: {
      modo: "planeta",
      altura_ruta_m: 7.0, radio_ruta_m: 6.5, anillo_ruta_cada_m: 72,
      corredor_m: 96, fuerza_corredor_1_s2: 2.6, cabeceo_factor: 0.38,
      terreno: { margen_m: 340, paso_m: 7, suavizado_m: 38, colinas_m: 54, escala_colinas_m: 210, inicio_colinas_m: 28, fin_colinas_m: 125, rocas_cantidad: 420, cristales_cantidad: 75 },
      cielo_cenit: "#1f0c0a", cielo_horizonte: "#c45c3b", sol_color: "#ffd6b0", sol_direccion: [-0.45, 0.36, -0.82],
      astro: { color: "#d9b8a3", radio_factor: 0.065, anillos: false, pos: [0.38, 0.52, -0.76] },
      astro2: { color: "#bfa393", radio_factor: 0.034, anillos: false, pos: [-0.28, 0.62, -0.73] }, estrellas: true,
      color_suelo: "#6e2c1b", color_suelo_medio: "#963f27", color_suelo_alto: "#bd5b3a", color_roca: "#542114", color_cristal: "#ff9a4d",
      luz_cielo: 0.94, luz_sol: 1.45, foco_nave: 0.5,
      niebla_cerca_m: 115, niebla_lejos_m: 680, camara_lejos_m: 1100
    }
  },
  cinturon_asteroides: {
    // Física real del lugar: gravedad, aire (sin aire = vacío: propulsores en vez de hélices, sin ala ni viento)
    entorno: { gravedad_m_s2: 0, densidad_aire_kg_m3: 0, atmosfera: null, viento: false },
    nivel: 2, nombre: "Cinturón Estelar", subtitulo: "Espacio Profundo · Sector Imperial", dificultad: 1,
    musica: "estrellas_epico", musica_nombre: " Atmósfera Épica Oscura · Metales Espaciales + Sub-Bass",
    descripcion: "Campo abierto de asteroides colosales en gravedad cero frente a un gigante anillado.",
    color_niebla: "#040814", color_guia: "#38b6ff",
    semilla_base: 212,
    abierto: {
      modo: "espacio",
      altura_ruta_m: 0, radio_ruta_m: 7.2, anillo_ruta_cada_m: 76,
      corredor_m: 105, fuerza_corredor_1_s2: 2.5, cabeceo_factor: 0.55,
      asteroides_ruta: 76, asteroides_fondo: 520,
      cielo_cenit: "#020309", cielo_horizonte: "#091830", sol_color: "#9ee8ff", sol_direccion: [0.52, 0.4, -0.75],
      astro: { color: "#2b6cb0", radio_factor: 0.23, anillos: "#7be3ff", pos: [-0.42, 0.26, -0.86] }, estrellas: true,
      color_roca: "#3b4352", color_cristal: "#00f5d4",
      luz_cielo: 0.42, luz_sol: 2.3, foco_nave: 0.95, // espacio: sol duro y lado oscuro marcado
      niebla_cerca_m: 150, niebla_lejos_m: 780, camara_lejos_m: 1150
    }
  },
  cavernas_abisales: {
    // Física real del lugar: gravedad, aire (sin aire = vacío: propulsores en vez de hélices, sin ala ni viento)
    entorno: { gravedad_m_s2: 9.81, densidad_aire_kg_m3: 1.2, atmosfera: "aire", viento: true },
    nivel: 3, nombre: "Cavernas Abisales", subtitulo: "Centro de la Tierra · Bóveda Subterránea", dificultad: 2,
    musica: "caverna_profunda", musica_nombre: "Techno oscuro con rebote",
    descripcion: "Inmensas cavernas subterráneas bajo una bóveda colosal de estalactitas y vetas bioluminiscentes.",
    color_niebla: "#080612", color_guia: "#b84dff",
    semilla_base: 277,
    abierto: {
      modo: "caverna",
      altura_ruta_m: 11.0, alto_boveda_m: 64.0, radio_ruta_m: 6.8, anillo_ruta_cada_m: 70,
      corredor_m: 92, fuerza_corredor_1_s2: 2.8, cabeceo_factor: 0.42,
      terreno: { margen_m: 320, paso_m: 7, suavizado_m: 34, colinas_m: 44, escala_colinas_m: 185, inicio_colinas_m: 26, fin_colinas_m: 118, rocas_cantidad: 360, cristales_cantidad: 340, estalactitas_cantidad: 240 },
      cielo_cenit: "#04020a", cielo_horizonte: "#160b29", sol_color: "#c875ff", sol_direccion: [0.22, 0.65, -0.72],
      estrellas: false,
      color_suelo: "#120e1c", color_suelo_medio: "#1d1530", color_suelo_alto: "#2d1f47", color_roca: "#0e0b16", color_cristal: "#00f5d4",
      luz_cielo: 0.82, luz_sol: 1.25, foco_nave: 1.45,
      niebla_cerca_m: 75, niebla_lejos_m: 470, camara_lejos_m: 900
    }
  },
  europa: {
    // Física real del lugar: gravedad, aire (sin aire = vacío: propulsores en vez de hélices, sin ala ni viento)
    entorno: { gravedad_m_s2: 1.315, densidad_aire_kg_m3: 0, atmosfera: null, viento: false },
    nivel: 4, nombre: "Europa", subtitulo: "Luna de Hielo · Órbita de Júpiter", dificultad: 2,
    musica: "europa_cristal", musica_nombre: "Neo-Trance Cristalino + Sub-Bass",
    descripcion: "Cuencas abiertas de hielo azul y agujas congeladas con el gigante Júpiter en el horizonte.",
    color_niebla: "#0f2942", color_guia: "#5ce6ff",
    semilla_base: 318,
    abierto: {
      modo: "planeta",
      altura_ruta_m: 7.2, radio_ruta_m: 6.4, anillo_ruta_cada_m: 70,
      corredor_m: 94, fuerza_corredor_1_s2: 2.7, cabeceo_factor: 0.42,
      terreno: { margen_m: 340, paso_m: 7, suavizado_m: 36, colinas_m: 54, escala_colinas_m: 195, inicio_colinas_m: 26, fin_colinas_m: 118, rocas_cantidad: 240, cristales_cantidad: 340 },
      cielo_cenit: "#020612", cielo_horizonte: "#163b5c", sol_color: "#d6f5ff", sol_direccion: [0.4, 0.44, -0.8],
      astro: { color: "#d99b66", radio_factor: 0.28, anillos: false, pos: [0.32, 0.34, -0.88] }, estrellas: true,
      color_suelo: "#14344d", color_suelo_medio: "#23577a", color_suelo_alto: "#68b5d9", color_roca: "#193a54", color_cristal: "#7afff4",
      luz_cielo: 0.96, luz_sol: 1.38, foco_nave: 0.55,
      niebla_cerca_m: 110, niebla_lejos_m: 660, camara_lejos_m: 1080
    }
  },
  titan: {
    // Física real del lugar: gravedad, aire (sin aire = vacío: propulsores en vez de hélices, sin ala ni viento)
    entorno: { gravedad_m_s2: 1.352, densidad_aire_kg_m3: 5.4, atmosfera: "N₂ denso", viento: true },
    nivel: 5, nombre: "Titán", subtitulo: "Luna de Saturno · Bruma Dorada", dificultad: 2,
    musica: "titan_minimal", musica_nombre: "Groove mínimo oscuro",
    descripcion: "Cordilleras oscuras sobre valles de metano bajo los enormes anillos dorados de Saturno.",
    color_niebla: "#ba7434", color_guia: "#ffe14a",
    semilla_base: 424,
    abierto: {
      modo: "planeta",
      altura_ruta_m: 7.2, radio_ruta_m: 6.4, anillo_ruta_cada_m: 68,
      corredor_m: 94, fuerza_corredor_1_s2: 2.7, cabeceo_factor: 0.45,
      terreno: { margen_m: 340, paso_m: 7, suavizado_m: 38, colinas_m: 48, escala_colinas_m: 210, inicio_colinas_m: 26, fin_colinas_m: 120, rocas_cantidad: 330, cristales_cantidad: 140 },
      cielo_cenit: "#261608", cielo_horizonte: "#d9893b", sol_color: "#ffebb3", sol_direccion: [-0.38, 0.35, -0.85],
      astro: { color: "#e3b468", radio_factor: 0.25, anillos: "#ffe49e", pos: [-0.35, 0.38, -0.85] }, estrellas: false,
      color_suelo: "#241914", color_suelo_medio: "#473121", color_suelo_alto: "#7a5330", color_roca: "#1f1510", color_cristal: "#00f5d4",
      luz_cielo: 0.96, luz_sol: 1.38, foco_nave: 0.55,
      niebla_cerca_m: 100, niebla_lejos_m: 620, camara_lejos_m: 1050
    }
  },
  io_volcanico: {
    // Física real del lugar: gravedad, aire (sin aire = vacío: propulsores en vez de hélices, sin ala ni viento)
    entorno: { gravedad_m_s2: 1.796, densidad_aire_kg_m3: 0, atmosfera: null, viento: false },
    nivel: 6, nombre: "Ío Volcánico", subtitulo: "Caldera de Magma · Planeta Ígneo", dificultad: 3,
    musica: "io_acido", musica_nombre: "Acid Dark Bass + Percusión Industrial",
    descripcion: "Campos abiertos de obsidiana negra y fisuras incandescentes defendidos por acorazados.",
    color_niebla: "#4a1514", color_guia: "#ff8a3d",
    semilla_base: 531,
    abierto: {
      modo: "planeta",
      altura_ruta_m: 7.0, radio_ruta_m: 6.2, anillo_ruta_cada_m: 66,
      corredor_m: 90, fuerza_corredor_1_s2: 2.8, cabeceo_factor: 0.5,
      terreno: { margen_m: 340, paso_m: 7, suavizado_m: 34, colinas_m: 58, escala_colinas_m: 185, inicio_colinas_m: 24, fin_colinas_m: 115, rocas_cantidad: 380, cristales_cantidad: 260 },
      cielo_cenit: "#0d0306", cielo_horizonte: "#781e18", sol_color: "#ff9436", sol_direccion: [-0.35, 0.42, -0.84],
      astro: { color: "#ff4726", radio_factor: 0.16, anillos: false, pos: [-0.35, 0.42, -0.84] }, estrellas: true,
      color_suelo: "#3b100c", color_suelo_medio: "#1c1216", color_suelo_alto: "#331e21", color_roca: "#140c10", color_cristal: "#ff551a",
      luz_cielo: 0.88, luz_sol: 1.48, foco_nave: 0.75,
      niebla_cerca_m: 95, niebla_lejos_m: 600, camara_lejos_m: 1050
    }
  },
  singularidad: {
    // Física real del lugar: gravedad, aire (sin aire = vacío: propulsores en vez de hélices, sin ala ni viento)
    entorno: { gravedad_m_s2: 0, densidad_aire_kg_m3: 0, atmosfera: null, viento: false },
    nivel: 7, nombre: "Singularidad", subtitulo: "Horizonte de Sucesos · Sector Final", dificultad: 3,
    musica: "singularidad_final", musica_nombre: "Clímax Neo-Trance Épico + Sub-Bass",
    descripcion: "Combate abierto en el espacio profundo frente al disco de acreción de un agujero negro.",
    color_niebla: "#080314", color_guia: "#ff3df0",
    semilla_base: 642,
    abierto: {
      modo: "espacio",
      altura_ruta_m: 0, radio_ruta_m: 7.0, anillo_ruta_cada_m: 68,
      corredor_m: 102, fuerza_corredor_1_s2: 2.6, cabeceo_factor: 0.6,
      asteroides_ruta: 88, asteroides_fondo: 560,
      cielo_cenit: "#010104", cielo_horizonte: "#0d0714", sol_color: "#ffb070", sol_direccion: [0.0, 0.25, -0.96],
      astro: { color: "#030106", radio_factor: 0.2, agujero_negro: true, disco_caliente: "#fff1d0", disco_frio: "#ff6a1f", pos: [0.0, 0.22, -0.97] }, estrellas: true,
      color_roca: "#1d142b", color_cristal: "#ff3df0",
      luz_cielo: 0.45, luz_sol: 2.2, foco_nave: 1.0, // espacio: sol duro y lado oscuro marcado
      niebla_cerca_m: 140, niebla_lejos_m: 760, camara_lejos_m: 1150
    }
  }
};
CONFIG.mundo_inicial = "marte";
