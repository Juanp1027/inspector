// Hallazgos sobre las paredes. Unidades: m, s, grados, W·h. Comportamientos: "fijo", "crece", "se_desplaza",
// "fijo_solido" (además bloquea el paso y se choca). Para Unreal: DataTable «FTipoHallazgo», una fila por tipo.
CONFIG.hallazgos = {
  densidad_por_100m: 6,
  separacion_min_m: 6,
  sin_hallazgos_inicio_m: 35,
  contacto_alcance_m: 45,             // el sensor marca en el HUD los hallazgos al frente, aún sin escanear
  // Calidad de la inspección (como una foto real): mejor de cerca y con la nave estable
  inspeccion: {
    distancia_optima_m: 5,            // a esta distancia o menos la calidad por distancia es 1
    velocidad_estable_m_s: 6,         // a esta velocidad o más la calidad por estabilidad es 0
    giro_estable_grados_s: 120,       // girando la mira a esta tasa o más, la calidad por estabilidad es 0
    puntos_factor: 0.5,               // la inspección en sí da esta fracción de los puntos del hallazgo
    notas: [
      { nota: "A", minimo: 0.75, factor: 1.5 },
      { nota: "B", minimo: 0.45, factor: 1.0 },
      { nota: "C", minimo: 0.0,  factor: 0.6 }
    ]
  },
  tipos: {
    grieta: {
      nombre: "Grieta", comportamiento: "fijo", peso: 3, puntos: 100, vida: 1,
      radio_impacto_m: 0.45, largo_m: [0.8, 1.6], color: "#ffe14a"
    },
    corrosion: {
      nombre: "Corrosión", comportamiento: "crece", peso: 3, puntos: 150,
      radio_inicial_m: 0.3, radio_max_m: 1.2, crecimiento_m_s: 0.006,   // desde que empieza el vuelo
      vida_min: 2, vida_max: 6,                                          // según el tamaño
      factor_puntos_pequena: 1.5, factor_puntos_grande: 0.7,
      color: "#ff9a2e"
    },
    fuga: {
      nombre: "Fuga", comportamiento: "se_desplaza", peso: 2, puntos: 200, vida: 2,
      radio_impacto_m: 0.4, velocidad_angular_grados_s: 25, desplazamiento_axial_m: 2.5, periodo_axial_s: 6,
      chorro_largo_m: 2.2, chorro_semiangulo_grados: 18, chorro_dano_Wh_s: 2.5, chorro_fuerza_N: 6,
      color: "#33d6ff"
    },
    obstruccion: {
      nombre: "Obstrucción", comportamiento: "fijo_solido", peso: 1.5, puntos: 250, vida: 6,
      radio_m: [0.5, 0.9], fraccion_max_radio_tubo: 0.4, color: "#c28a52"
    }
  }
};
