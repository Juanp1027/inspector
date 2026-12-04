// Naves VTOL de inspección con propulsión por turbinas y toberas vectoriales. Unidades SI: kg, m, s, N, W, W·h, grados.
// Para Unreal: cada nave es una fila de una DataTable con la estructura «FPerfilNave» (ver CLAUDE.md), como
// FPerfilAeronave en SimuladorSIATA; las longitudes se pasan a cm (×100). Son datos de juego (supuestos).
CONFIG.naves = {
  vortice: {
    nombre: "Vórtice",
    rol: "Equilibrada · Multirrol",
    uso: "Alas en X con cuatro turbinas basculantes. Estable, ágil y fácil de dominar.",
    dificultad: 1,
    masa_kg: 1.25,
    empuje_peso: 3.1,
    inclinacion_max_grados: 42,
    tau_actitud_s: 0.075,
    giro_actitud_max_grados_s: 420,
    tau_motor_s: 0.055,
    tau_rumbo_s: 0.11,
    aceleracion_mando_m_s2: { adelante: 12.5, lateral: 7.5, vertical: 6.5 },
    freno_asistido_1_s: 0.9,
    cd_a_m2: 0.028,
    arrastre_lineal_N_s_m: 0.14,
    ala: {
      superficie_m2: 0.1, cl_max: 1.15, alargamiento: 4.2,
      velocidad_transicion_m_s: 5, velocidad_ala_plena_m_s: 13, sustentacion_max_g: 1.55,
      inclinacion_max_crucero_grados: 74, amortiguacion_lateral_1_s: 2.2, alabeo_gira_grados_s: 64
    },
    bateria_Wh: 100,
    duracion_estacionario_min: 6.2,
    potencia_auxiliar_W: 10,
    radio_choque_m: 0.33,
    apuntado: { giro_max_grados_s: 215, cabeceo_max_grados_s: 160, expo: 0.4 },
    arma: { cadencia_disparos_s: 6.5, velocidad_proyectil_m_s: 76, dano: 1.1, energia_disparo_Wh: 0.045, vida_proyectil_s: 1.25 },
    escaner: { alcance_m: 38, semiangulo_grados: 13.5, tiempo_marcado_s: 0.42, potencia_W: 36 },
    sonido: { frecuencia_min_Hz: 175, frecuencia_max_Hz: 490 },
    modelo: {
      propulsion: "turbinas_punta", palas: 12,
      escala: 0.94, largo_fuselaje_m: 0.66, largo_nariz_factor: 0.86, ancho_fuselaje_m: 0.125,
      envergadura_ala_m: 0.56, alas_x: true, diedro_grados: 18,
      ducto_radio_m: 0.043, ducto_alto_m: 0.115, inclinacion_ducto_max_grados: 86,
      color_casco: "#e6edf2", color_oscuro: "#162028", color_acento: "#38f2d2", color_estela: "#5ce6ff"
    }
  },
  condor: {
    nombre: "Cóndor",
    rol: "Táctica · Precisión",
    uso: "Cuatro toberas vectoriales tipo Harrier y cañón reforzado de alto impacto.",
    dificultad: 2,
    masa_kg: 1.4,
    empuje_peso: 2.95,
    inclinacion_max_grados: 40,
    tau_actitud_s: 0.085,
    giro_actitud_max_grados_s: 390,
    tau_motor_s: 0.065,
    tau_rumbo_s: 0.12,
    aceleracion_mando_m_s2: { adelante: 13, lateral: 6.8, vertical: 6.5 },
    freno_asistido_1_s: 0.82,
    cd_a_m2: 0.026,
    arrastre_lineal_N_s_m: 0.13,
    ala: {
      superficie_m2: 0.105, cl_max: 1.12, alargamiento: 3.8,
      velocidad_transicion_m_s: 5, velocidad_ala_plena_m_s: 13.5, sustentacion_max_g: 1.55,
      inclinacion_max_crucero_grados: 76, amortiguacion_lateral_1_s: 2.3, alabeo_gira_grados_s: 68
    },
    bateria_Wh: 105,
    duracion_estacionario_min: 5.8,
    potencia_auxiliar_W: 11,
    radio_choque_m: 0.32,
    apuntado: { giro_max_grados_s: 220, cabeceo_max_grados_s: 160, expo: 0.42 },
    arma: { cadencia_disparos_s: 6, velocidad_proyectil_m_s: 82, dano: 1.6, energia_disparo_Wh: 0.055, vida_proyectil_s: 1.25 },
    escaner: { alcance_m: 36, semiangulo_grados: 12.5, tiempo_marcado_s: 0.45, potencia_W: 38 },
    sonido: { frecuencia_min_Hz: 190, frecuencia_max_Hz: 540 },
    modelo: {
      propulsion: "toberas4",
      escala: 1.02, largo_fuselaje_m: 0.68, largo_nariz_factor: 0.85, ancho_fuselaje_m: 0.145,
      envergadura_ala_m: 0.52, diedro_grados: -9,
      ducto_radio_m: 0.034, ducto_alto_m: 0.075, inclinacion_ducto_max_grados: 90,
      color_casco: "#98a9b8", color_oscuro: "#141b22", color_acento: "#ffb347", color_estela: "#ff9d42"
    }
  },
  rayo: {
    nombre: "Rayo",
    rol: "Interceptor · Alta velocidad",
    uso: "Tobera trasera vectorial y turbina dorsal tipo F-35B. Rapidísima en modo ala.",
    dificultad: 3,
    masa_kg: 0.98,
    empuje_peso: 3.55,
    inclinacion_max_grados: 48,
    tau_actitud_s: 0.055,
    giro_actitud_max_grados_s: 540,
    tau_motor_s: 0.045,
    tau_rumbo_s: 0.085,
    aceleracion_mando_m_s2: { adelante: 15.5, lateral: 8.8, vertical: 7.8 },
    freno_asistido_1_s: 0.55,
    cd_a_m2: 0.019,
    arrastre_lineal_N_s_m: 0.1,
    ala: {
      superficie_m2: 0.082, cl_max: 1.1, alargamiento: 3.4,
      velocidad_transicion_m_s: 6, velocidad_ala_plena_m_s: 15, sustentacion_max_g: 1.7,
      inclinacion_max_crucero_grados: 80, amortiguacion_lateral_1_s: 2.7, alabeo_gira_grados_s: 82
    },
    bateria_Wh: 78,
    duracion_estacionario_min: 4.8,
    potencia_auxiliar_W: 9,
    radio_choque_m: 0.28,
    apuntado: { giro_max_grados_s: 265, cabeceo_max_grados_s: 190, expo: 0.32 },
    arma: { cadencia_disparos_s: 9, velocidad_proyectil_m_s: 92, dano: 1.0, energia_disparo_Wh: 0.038, vida_proyectil_s: 1.1 },
    escaner: { alcance_m: 34, semiangulo_grados: 11.5, tiempo_marcado_s: 0.48, potencia_W: 34 },
    sonido: { frecuencia_min_Hz: 230, frecuencia_max_Hz: 660 },
    modelo: {
      propulsion: "tobera_trasera", palas: 14,
      escala: 0.96, largo_fuselaje_m: 0.72, largo_nariz_factor: 0.88, ancho_fuselaje_m: 0.13,
      envergadura_ala_m: 0.49, diedro_grados: 2,
      ducto_radio_m: 0.052, ducto_alto_m: 0.095, inclinacion_ducto_max_grados: 90,
      color_casco: "#394452", color_oscuro: "#10151c", color_acento: "#ff5c7a", color_estela: "#63b8ff"
    }
  },
  titan: {
    nombre: "Titán",
    rol: "Blindada · Escáner amplio",
    uso: "Doble turbina pesada de gran autonomía, escáner panorámico y cañón de plasma.",
    dificultad: 2,
    masa_kg: 1.9,
    empuje_peso: 2.55,
    inclinacion_max_grados: 34,
    tau_actitud_s: 0.12,
    giro_actitud_max_grados_s: 290,
    tau_motor_s: 0.085,
    tau_rumbo_s: 0.16,
    aceleracion_mando_m_s2: { adelante: 9.8, lateral: 5.8, vertical: 5.5 },
    freno_asistido_1_s: 1.2,
    cd_a_m2: 0.042,
    arrastre_lineal_N_s_m: 0.2,
    ala: {
      superficie_m2: 0.145, cl_max: 1.22, alargamiento: 3.6,
      velocidad_transicion_m_s: 4.5, velocidad_ala_plena_m_s: 11.5, sustentacion_max_g: 1.4,
      inclinacion_max_crucero_grados: 64, amortiguacion_lateral_1_s: 1.8, alabeo_gira_grados_s: 50
    },
    bateria_Wh: 145,
    duracion_estacionario_min: 7.5,
    potencia_auxiliar_W: 14,
    radio_choque_m: 0.38,
    apuntado: { giro_max_grados_s: 175, cabeceo_max_grados_s: 130, expo: 0.5 },
    arma: { cadencia_disparos_s: 3.8, velocidad_proyectil_m_s: 66, dano: 3.0, energia_disparo_Wh: 0.09, vida_proyectil_s: 1.5 },
    escaner: { alcance_m: 46, semiangulo_grados: 18, tiempo_marcado_s: 0.32, potencia_W: 44 },
    sonido: { frecuencia_min_Hz: 130, frecuencia_max_Hz: 370 },
    modelo: {
      propulsion: "turbinas_punta", palas: 16,
      escala: 1.06, largo_fuselaje_m: 0.7, largo_nariz_factor: 0.76, ancho_fuselaje_m: 0.16,
      envergadura_ala_m: 0.58, alas_x: false, diedro_grados: -4,
      ducto_radio_m: 0.064, ducto_alto_m: 0.145, inclinacion_ducto_max_grados: 80,
      color_casco: "#e2a93b", color_oscuro: "#1d1a14", color_acento: "#ffe46b", color_estela: "#ffbe55"
    }
  }
};
CONFIG.nave_inicial = "vortice";
