// Mundos: cada uno define qué secciones transversales usa el tubo, cada cuánto cambia y su apariencia.
// La sección es una superelipse: |x/ancho|^n + |y/alto|^n = 1, con un exponente arriba y otro abajo
// (n = 2 círculo o elipse; n alto = rectangular; n arriba 2 y abajo alto = abovedada con piso plano).
// Para Unreal: DataTable «FMundo» y «FFormaSeccion».
CONFIG.formas_seccion = {
  circulo:    { nombre: "Circular",      ancho_factor: 1.0,  alto_factor: 1.0,  n_arriba: 2,  n_abajo: 2 },
  elipse:     { nombre: "Elíptica",      ancho_factor: 1.3,  alto_factor: 0.8,  n_arriba: 2,  n_abajo: 2 },
  rectangulo: { nombre: "Rectangular",   ancho_factor: 1.15, alto_factor: 0.95, n_arriba: 12, n_abajo: 12 },
  chaflan:    { nombre: "Con chaflanes", ancho_factor: 1.1,  alto_factor: 0.95, n_arriba: 4,  n_abajo: 4 },
  boveda:     { nombre: "Abovedada",     ancho_factor: 1.05, alto_factor: 1.0,  n_arriba: 2,  n_abajo: 12 }
};
// ancho_factor y alto_factor multiplican el radio del tramo (CONFIG.tubo.radio_base_m por estrechamientos y cámaras).
CONFIG.mundos = {
  alcantarilla: {
    nombre: "Alcantarilla", descripcion: "Tubo circular de acero, con alguna elipse.",
    formas: { circulo: 4, elipse: 1 },            // pesos
    largo_forma_m: [80, 160], transicion_forma_m: 14,
    textura: "acero", color_pared: "#5f6d69", color_niebla: "#020605",
    color_guia: "#8cffc1", color_guia_estrecho: "#ffb347", color_guia_ramal: "#33d6ff"
  },
  box_culvert: {
    nombre: "Box culvert", descripcion: "Cajón de concreto: rectangular, con chaflanes o abovedado.",
    formas: { rectangulo: 3, chaflan: 2, boveda: 2 },
    largo_forma_m: [50, 110], transicion_forma_m: 12,
    textura: "concreto", color_pared: "#7c7b73", color_niebla: "#050504",
    color_guia: "#ffd27a", color_guia_estrecho: "#ff6b5e", color_guia_ramal: "#33d6ff"
  },
  galeria: {
    nombre: "Galería", descripcion: "Bóvedas y elipses de ladrillo.",
    formas: { boveda: 3, elipse: 2, circulo: 1 },
    largo_forma_m: [60, 120], transicion_forma_m: 16,
    textura: "ladrillo", color_pared: "#6e5446", color_niebla: "#070403",
    color_guia: "#ff9a6b", color_guia_estrecho: "#ffe14a", color_guia_ramal: "#33d6ff"
  },
  mutante: {
    nombre: "Mutante", descripcion: "La sección cambia todo el tiempo.",
    formas: { circulo: 1, elipse: 1, rectangulo: 1, chaflan: 1, boveda: 1 },
    largo_forma_m: [18, 35], transicion_forma_m: 10,
    textura: "acero", color_pared: "#4e5f6e", color_niebla: "#02040a",
    color_guia: "#b48cff", color_guia_estrecho: "#ffb347", color_guia_ramal: "#33d6ff"
  },
  // Mundo al aire libre: la nave vuela POR FUERA de una tubería elevada que cruza un valle. La ruta de vuelo es el
  // mismo eje procedural del tubo, pero queda por encima de la tubería; los hallazgos están en su cara exterior.
  // Se choca contra la tubería, sus soportes y el suelo. Si la nave se aleja de la ruta, una fuerza suave la devuelve.
  oleoducto: {
    nombre: "Oleoducto", descripcion: "Al aire libre: inspecciona por fuera una tubería elevada que cruza un valle al atardecer.",
    formas: { circulo: 1 },
    largo_forma_m: [100, 200], transicion_forma_m: 10,
    textura: "acero", color_pared: "#8a8f86", color_niebla: "#e0a77c",
    color_guia: "#8cffc1", color_guia_estrecho: "#ffb347", color_guia_ramal: "#33d6ff",
    abierto: {
      radio_tubo_m: 1.1,               // radio exterior de la tubería
      altura_ruta_sobre_tubo_m: 4.5,   // la ruta de vuelo va esta distancia por encima del lomo de la tubería
      altura_soportes_m: 5,            // del suelo a la base de la tubería
      soporte_cada_m: 14, radio_soporte_m: 0.22, separacion_soportes_m: 1.0,   // pares de columnas
      radio_ruta_m: 3.5,               // anillos guía de la ruta (solo visuales) y zona del bono por ir centrado
      anillo_ruta_cada_m: 45,
      corredor_m: 26,                  // más allá de esta distancia a la ruta, una fuerza suave devuelve la nave
      fuerza_corredor_1_s2: 3.0,       // aceleración de regreso por cada metro fuera del corredor
      cabeceo_factor: 0.35,            // las subidas y bajadas de la ruta son más suaves que en el tubo
      angulo_hallazgos_grados: [-35, 215],   // dónde salen los hallazgos (0 = costado derecho, 90 = lomo)
      terreno: { margen_m: 220, paso_m: 6, suavizado_m: 35, colinas_m: 24, escala_colinas_m: 220, inicio_colinas_m: 35, fin_colinas_m: 170 },
      cielo_cenit: "#27466b", cielo_horizonte: "#f0b183", sol_color: "#ffd8a8", sol_direccion: [-0.5, 0.35, -0.8],
      color_suelo: "#5d6b3c", color_suelo_alto: "#8a7a55",
      luz_cielo: 0.85, luz_sol: 1.15, foco_nave: 0.6,
      niebla_cerca_m: 60, niebla_lejos_m: 520, camara_lejos_m: 900
    }
  }
};
CONFIG.mundo_inicial = "alcantarilla";
