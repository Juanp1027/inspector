// Generación procedural de las rutas vastas planetarias / espaciales, arcos naturales y portales.
CONFIG.tubo = {
  semilla: 101,
  largo_total_m: 2600,                // largo de cada sector (antes 1040: Juan Pablo los sentía muy cortos)
  largo_referencia_m: 1040,           // largo con el que se calibraron rocas, asteroides y portales: se escalan solos
  paso_muestreo_m: 1,
  segmentos_anillo: 40,
  radio_base_m: 5.5,
  radio_min_m: 3.0, radio_max_m: 8.5,
  inicio_recto_m: 52, final_recto_m: 62,
  meta_antes_del_final_m: 12,
  max_bifurcaciones: 1,
  rumbo_max_grados: 68,
  tramos: {
    recto:          { peso: 2.8, largo_m: [38, 76] },
    curva:          { peso: 3.6, largo_m: [42, 82], giro_horizontal_grados: [20, 62], cabeceo_grados: [-14, 14] },
    estrechamiento: { peso: 1.2, largo_m: [30, 50], radio_factor: [0.68, 0.82] },
    camara:         { peso: 2.2, largo_m: [45, 72], radio_factor: [1.35, 1.75] },
    bifurcacion:    { peso: 1.0, largo_m: [85, 115], radio_ramal_factor: 0.82, separacion_extra_m: 2.0 }
  },
  estructura: {
    costilla_cada_m: 14,
    alto_costilla_m: 0.16,
    ancho_costilla_m: 0.36,
    conductos_laterales: true,
    radio_conducto_m: 0.12,
    agua_altura_factor: 0.84
  },
  obstaculos: {
    densidad_por_100m: 0.95,
    separacion_min_m: 68,
    sin_obstaculos_inicio_m: 95,
    porticos: false,   // pórticos de dos columnas con viga sobre el camino: quitados (a Juan Pablo no le gustaban)
    rotores: false,          // sin barras láser giratorias (Juan Pablo: se veían raras)
    giro_rotor_grados_s: 34,
    grosor_m: 0.38,
    radio_vuelo_rasante_m: 1.4,
    velocidad_min_rasante_m_s: 9,
    enfriamiento_rasante_s: 1.1
  },
  celdas: {
    por_ruta_principal: 4,
    por_ramal_critico: 3,
    radio_m: 1.6,
    recarga_bateria_fraccion: 0.16,
    recarga_poder: 26,
    impulso_m_s: 6.0,
    escudo_s: 4,             // al cruzar el portal se enciende el escudo...
    escudo_cada_s: 40        // ...como mucho una vez cada 40 s
  },
  apariencia: {
    luz_guia_cada_m: 18,
    estilo_guia: "balizas",
    patron_balizas: [2, 2],
    ancho_anillo_guia_m: 0.3,
    separacion_anillo_pared_m: 0.025,
    ancho_portal_m: 0.65,
    niebla_cerca_m: 24, niebla_lejos_m: 180
  }
};
