// Hallazgos sobre las paredes y orbes de energía. Unidades: m, s, grados, W·h.
// Para Unreal: DataTable «FTipoHallazgo», una fila por tipo.
CONFIG.hallazgos = {
  densidad_por_100m: 6.2,
  separacion_min_m: 6,
  sin_hallazgos_inicio_m: 34,
  contacto_alcance_m: 48,
  // Calidad de inspección dinámica: premia mantener el hallazgo bien encuadrado en la mira y a buena distancia,
  // permitiendo sacar nota A también en vuelo ágil de crucero si el apuntado es limpio.
  inspeccion: {
    distancia_optima_m: 8,
    distancia_max_calidad_m: 36,
    velocidad_estable_m_s: 24,
    giro_estable_grados_s: 165,
    peso_encuadre: 0.55,
    peso_distancia: 0.25,
    peso_estabilidad: 0.20,
    puntos_factor: 0.55,
    notas: [
      { nota: "A", minimo: 0.72, factor: 1.6 },
      { nota: "B", minimo: 0.44, factor: 1.15 },
      { nota: "C", minimo: 0.0,  factor: 0.75 }
    ]
  },
  // Eliminar un hallazgo ya inspeccionado suelta una célula de energía que la nave atrae al pasar cerca
  orbes_energia: {
    radio_iman_m: 9.5,
    velocidad_iman_m_s: 26,
    radio_recoger_m: 1.15,
    vida_s: 8,
    recarga_bateria_fraccion: 0.04,
    recarga_poder: 8
  },
  tipos: {
    grieta: {
      nombre: "Grieta", comportamiento: "fijo", peso: 3, puntos: 110, vida: 1,
      radio_impacto_m: 0.48, largo_m: [0.9, 1.7], color: "#ffe14a"
    },
    corrosion: {
      nombre: "Corrosión", comportamiento: "crece", peso: 3, puntos: 160,
      radio_inicial_m: 0.32, radio_max_m: 1.25, crecimiento_m_s: 0.0055,
      vida_min: 2, vida_max: 6,
      factor_puntos_pequena: 1.5, factor_puntos_grande: 0.75,
      color: "#ff9a2e"
    },
    fuga: {
      nombre: "Fuga", comportamiento: "se_desplaza", peso: 2.1, puntos: 220, vida: 2,
      radio_impacto_m: 0.44, velocidad_angular_grados_s: 24, desplazamiento_axial_m: 2.5, periodo_axial_s: 6,
      chorro_largo_m: 2.4, chorro_semiangulo_grados: 18, chorro_dano_Wh_s: 2.4, chorro_fuerza_N: 6.5,
      color: "#38e8ff"
    },
    obstruccion: {
      nombre: "Obstrucción", comportamiento: "fijo_solido", peso: 1.6, puntos: 280, vida: 6,
      radio_m: [0.55, 0.95], fraccion_max_radio_tubo: 0.4, color: "#ff6b4a"
    }
  }
};
