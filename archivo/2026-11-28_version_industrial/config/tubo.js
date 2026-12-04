// Generación procedural del tubo, estructura interna, obstáculos y celdas de recarga. Unidades: m, s, grados.
// Para Unreal: una DataAsset «FGeneradorTubo»; el eje se arma con un Spline y las paredes con ProceduralMesh.
CONFIG.tubo = {
  semilla: 2026,
  largo_total_m: 900,
  paso_muestreo_m: 1,
  segmentos_anillo: 40,
  radio_base_m: 3.1,
  radio_min_m: 1.3, radio_max_m: 5.6,
  inicio_recto_m: 42, final_recto_m: 32,
  meta_antes_del_final_m: 8,
  max_bifurcaciones: 2,
  rumbo_max_grados: 70,
  tramos: {
    recto:          { peso: 2.4, largo_m: [26, 58] },
    curva:          { peso: 4.0, largo_m: [32, 62], giro_horizontal_grados: [25, 75], cabeceo_grados: [-16, 16] },
    estrechamiento: { peso: 2.0, largo_m: [28, 48], radio_factor: [0.46, 0.64] },
    camara:         { peso: 1.4, largo_m: [32, 48], radio_factor: [1.4, 1.75] },
    bifurcacion:    { peso: 1.5, largo_m: [82, 112], radio_ramal_factor: 0.74, separacion_extra_m: 1.5 }
  },
  estructura: {
    costilla_cada_m: 12,
    alto_costilla_m: 0.13,
    ancho_costilla_m: 0.32,
    conductos_laterales: true,
    radio_conducto_m: 0.11,
    agua_altura_factor: 0.83          // fracción hacia abajo desde el centro donde va la lámina de agua
  },
  obstaculos: {
    densidad_por_100m: 1.35,          // compuertas parciales y rotores de ventilación en el tubo
    separacion_min_m: 52,
    sin_obstaculos_inicio_m: 75,
    giro_rotor_grados_s: 36,
    grosor_m: 0.38,
    radio_vuelo_rasante_m: 1.05,      // pasar más cerca que esto sin chocar da bono de vuelo rasante
    velocidad_min_rasante_m_s: 10,
    enfriamiento_rasante_s: 1.1
  },
  celdas: {
    por_ruta_principal: 4,            // aros de recarga de batería repartidos en el tramo principal
    por_ramal_critico: 3,             // los ramales secundarios («Ruta Crítica») tienen más recargas
    radio_m: 1.25,
    recarga_bateria_fraccion: 0.12,   // +12 % de batería máxima
    recarga_poder: 22,
    impulso_m_s: 4.5
  },
  apariencia: {
    luz_guia_cada_m: 15,
    estilo_guia: "balizas",
    patron_balizas: [2, 3],
    ancho_anillo_guia_m: 0.28,
    separacion_anillo_pared_m: 0.025,
    ancho_portal_m: 0.55,
    niebla_cerca_m: 14, niebla_lejos_m: 125
  }
};
