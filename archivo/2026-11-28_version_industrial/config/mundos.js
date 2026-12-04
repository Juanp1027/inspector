// Mundos: cada uno define qué secciones transversales usa el tubo, cada cuánto cambia y su apariencia.
// La sección es una superelipse: |x/ancho|^n + |y/alto|^n = 1, con un exponente arriba y otro abajo.
// Para Unreal: DataTable «FMundo» y «FFormaSeccion».
CONFIG.formas_seccion = {
  circulo:    { nombre: "Circular",      ancho_factor: 1.0,  alto_factor: 1.0,  n_arriba: 2,  n_abajo: 2 },
  elipse:     { nombre: "Elíptica",      ancho_factor: 1.3,  alto_factor: 0.82, n_arriba: 2,  n_abajo: 2 },
  rectangulo: { nombre: "Rectangular",   ancho_factor: 1.15, alto_factor: 0.95, n_arriba: 12, n_abajo: 12 },
  chaflan:    { nombre: "Con chaflanes", ancho_factor: 1.1,  alto_factor: 0.95, n_arriba: 4,  n_abajo: 4 },
  boveda:     { nombre: "Abovedada",     ancho_factor: 1.06, alto_factor: 1.0,  n_arriba: 2,  n_abajo: 12 }
};

CONFIG.mundos = {
  alcantarilla: {
    nombre: "Colector Acero", entorno: "TÚNEL", dificultad: 1,
    descripcion: "Tubería maestra de acero con costillas remachadas y lámina de agua en la base.",
    formas: { circulo: 4, elipse: 1 },
    largo_forma_m: [80, 150], transicion_forma_m: 14,
    textura: "acero", tiene_agua: true,
    color_pared: "#4c5c62", color_niebla: "#03090c",
    color_guia: "#38f2d2", color_guia_estrecho: "#ffb347", color_guia_ramal: "#ff5ce1"
  },
  box_culvert: {
    nombre: "Box Culvert", entorno: "TÚNEL", dificultad: 2,
    descripcion: "Cajón hidráulico subterráneo de concreto armado con compuertas y secciones rectas.",
    formas: { rectangulo: 3, chaflan: 2, boveda: 2 },
    largo_forma_m: [50, 105], transicion_forma_m: 12,
    textura: "concreto", tiene_agua: true,
    color_pared: "#6e716b", color_niebla: "#060807",
    color_guia: "#ffc257", color_guia_estrecho: "#ff5a4e", color_guia_ramal: "#47d7ff"
  },
  galeria: {
    nombre: "Galería Antigua", entorno: "TÚNEL", dificultad: 2,
    descripcion: "Bóvedas centenarias de ladrillo y piedra con curvas cerradas y fugas activas.",
    formas: { boveda: 3, elipse: 2, circulo: 1 },
    largo_forma_m: [55, 115], transicion_forma_m: 15,
    textura: "ladrillo", tiene_agua: false,
    color_pared: "#6b4c3e", color_niebla: "#090504",
    color_guia: "#ff8e53", color_guia_estrecho: "#ffe14a", color_guia_ramal: "#38f2d2"
  },
  mutante: {
    nombre: "Núcleo Mutante", entorno: "TÚNEL", dificultad: 3,
    descripcion: "Conducto industrial experimental: la geometría se transforma cada pocos metros.",
    formas: { circulo: 1, elipse: 1, rectangulo: 1, chaflan: 1, boveda: 1 },
    largo_forma_m: [18, 34], transicion_forma_m: 9,
    textura: "tecno", tiene_agua: false,
    color_pared: "#3f4d63", color_niebla: "#040510",
    color_guia: "#b48cff", color_guia_estrecho: "#ffb347", color_guia_ramal: "#38f2d2"
  },
  oleoducto: {
    nombre: "Oleoducto", entorno: "EXTERIOR", dificultad: 1,
    descripcion: "Al aire libre: vuela sobre una tubería elevada cruzando un valle rocoso al atardecer.",
    formas: { circulo: 1 },
    largo_forma_m: [100, 200], transicion_forma_m: 10,
    textura: "acero", color_pared: "#878f8c", color_niebla: "#d8986c",
    color_guia: "#38f2d2", color_guia_estrecho: "#ffb347", color_guia_ramal: "#47d7ff",
    abierto: {
      radio_tubo_m: 1.15,
      altura_ruta_sobre_tubo_m: 4.2,
      altura_soportes_m: 5.2,
      soporte_cada_m: 16, radio_soporte_m: 0.24, separacion_soportes_m: 1.05,
      radio_ruta_m: 3.4,
      anillo_ruta_cada_m: 52,
      corredor_m: 26,
      fuerza_corredor_1_s2: 3.0,
      cabeceo_factor: 0.35,
      angulo_hallazgos_grados: [-35, 215],
      terreno: { margen_m: 240, paso_m: 6, suavizado_m: 36, colinas_m: 26, escala_colinas_m: 210, inicio_colinas_m: 32, fin_colinas_m: 165, rocas_cantidad: 320, arbustos_cantidad: 240 },
      cielo_cenit: "#1f3b5c", cielo_horizonte: "#eeab79", sol_color: "#ffe0b2", sol_direccion: [-0.52, 0.34, -0.78],
      color_suelo: "#546339", color_suelo_medio: "#786e48", color_suelo_alto: "#947858", color_roca: "#6e6559", color_arbusto: "#43532d",
      luz_cielo: 0.85, luz_sol: 1.35, foco_nave: 0.45,
      niebla_cerca_m: 85, niebla_lejos_m: 560, camara_lejos_m: 950
    }
  },
  desfiladero: {
    nombre: "Desfiladero", entorno: "EXTERIOR", dificultad: 3,
    descripcion: "Al aire libre: acueducto de alta presión encajonado entre paredes de roca roja.",
    formas: { circulo: 1 },
    largo_forma_m: [100, 200], transicion_forma_m: 10,
    textura: "acero", color_pared: "#6d7d86", color_niebla: "#9ec9dc",
    color_guia: "#ffae38", color_guia_estrecho: "#ff5a4e", color_guia_ramal: "#38f2d2",
    abierto: {
      radio_tubo_m: 1.2,
      altura_ruta_sobre_tubo_m: 4.0,
      altura_soportes_m: 9.5,
      soporte_cada_m: 18, radio_soporte_m: 0.28, separacion_soportes_m: 1.15,
      radio_ruta_m: 3.2,
      anillo_ruta_cada_m: 48,
      corredor_m: 22,
      fuerza_corredor_1_s2: 3.6,
      cabeceo_factor: 0.55,
      angulo_hallazgos_grados: [-30, 210],
      terreno: { margen_m: 240, paso_m: 6, suavizado_m: 26, colinas_m: 58, escala_colinas_m: 150, inicio_colinas_m: 18, fin_colinas_m: 95, rocas_cantidad: 420, arbustos_cantidad: 110 },
      cielo_cenit: "#1c5a8a", cielo_horizonte: "#b4dfee", sol_color: "#fff4d6", sol_direccion: [0.45, 0.58, -0.68],
      color_suelo: "#8c563c", color_suelo_medio: "#ab6846", color_suelo_alto: "#c7855c", color_roca: "#7a4632", color_arbusto: "#5e683b",
      luz_cielo: 0.9, luz_sol: 1.45, foco_nave: 0.35,
      niebla_cerca_m: 95, niebla_lejos_m: 580, camara_lejos_m: 950
    }
  }
};
CONFIG.mundo_inicial = "alcantarilla";
