// Flota completa de 7 aeronaves VTOL con arquitecturas, fuselajes, alas, mecanismos y colas completamente distintos.
// Incluye tanto los cazas de turbinas/toberas (Vórtice, Cóndor, Rayo, Titán) como los cazas facetados originales
// restaurados y detallados (Aguja, Halcón, Topo). Unidades SI: kg, m, s, N, W, W·h, grados.
CONFIG.naves = {
  vortice: {
    nombre: "Vórtice",
    rol: "Multirrol · Alas en X",
    uso: "Cuatro turbinas carenadas en alas en X con cardanes hidráulicos y doble aguijón de cola.",
    dificultad: 1,
    masa_kg: 1.25, empuje_peso: 3.1, inclinacion_max_grados: 42,
    tau_actitud_s: 0.075, giro_actitud_max_grados_s: 420, tau_motor_s: 0.055, tau_rumbo_s: 0.11,
    aceleracion_mando_m_s2: { adelante: 12.5, lateral: 7.5, vertical: 6.5 },
    freno_asistido_1_s: 0.9, cd_a_m2: 0.028, arrastre_lineal_N_s_m: 0.14,
    ala: {
      superficie_m2: 0.1, cl_max: 1.15, alargamiento: 4.2,
      velocidad_transicion_m_s: 5, velocidad_ala_plena_m_s: 13, sustentacion_max_g: 1.55,
      inclinacion_max_crucero_grados: 74, amortiguacion_lateral_1_s: 2.2, alabeo_gira_grados_s: 64
    },
    bateria_Wh: 100, duracion_estacionario_min: 6.2, potencia_auxiliar_W: 10, radio_choque_m: 0.33,
    apuntado: { giro_max_grados_s: 215, cabeceo_max_grados_s: 160, expo: 0.4 },
    arma: { cadencia_disparos_s: 6.5, velocidad_proyectil_m_s: 76, dano: 1.15, energia_disparo_Wh: 0.045, vida_proyectil_s: 1.25 },
    escaner: { alcance_m: 38, semiangulo_grados: 13.5, tiempo_marcado_s: 0.42, potencia_W: 36 },
    sonido: { frecuencia_min_Hz: 175, frecuencia_max_Hz: 490 },
    modelo: {
      arquitectura: "vortice_x", palas: 14, palas_forma: "turbina",
      esquema: { patron: "carreras", franja: "#1d5bb0" },
      escala: 0.96, largo_fuselaje_m: 0.66, ancho_fuselaje_m: 0.125,
      envergadura_ala_m: 0.56, alas_x: true, diedro_grados: 19,
      ducto_radio_m: 0.034, ducto_alto_m: 0.088, inclinacion_ducto_max_grados: 86,
      color_casco: "#e6edf2", color_oscuro: "#141e28", color_acento: "#00f5d4", color_estela: "#5ce6ff"
    }
  },
  condor: {
    nombre: "Cóndor",
    rol: "Táctica · 3 toberas",
    uso: "Ala alta en flecha, dos toberas laterales vectoriales, propulsor trasero y cola de triple punta.",
    dificultad: 2,
    masa_kg: 1.4, empuje_peso: 2.95, inclinacion_max_grados: 40,
    tau_actitud_s: 0.085, giro_actitud_max_grados_s: 390, tau_motor_s: 0.065, tau_rumbo_s: 0.12,
    aceleracion_mando_m_s2: { adelante: 13, lateral: 6.8, vertical: 6.5 },
    freno_asistido_1_s: 0.82, cd_a_m2: 0.026, arrastre_lineal_N_s_m: 0.13,
    ala: {
      superficie_m2: 0.105, cl_max: 1.12, alargamiento: 3.8,
      velocidad_transicion_m_s: 5, velocidad_ala_plena_m_s: 13.5, sustentacion_max_g: 1.55,
      inclinacion_max_crucero_grados: 76, amortiguacion_lateral_1_s: 2.3, alabeo_gira_grados_s: 68
    },
    bateria_Wh: 105, duracion_estacionario_min: 5.8, potencia_auxiliar_W: 11, radio_choque_m: 0.32,
    apuntado: { giro_max_grados_s: 220, cabeceo_max_grados_s: 160, expo: 0.42 },
    arma: { cadencia_disparos_s: 6, velocidad_proyectil_m_s: 82, dano: 1.6, energia_disparo_Wh: 0.055, vida_proyectil_s: 1.25 },
    escaner: { alcance_m: 36, semiangulo_grados: 12.5, tiempo_marcado_s: 0.45, potencia_W: 38 },
    sonido: { frecuencia_min_Hz: 190, frecuencia_max_Hz: 540 },
    modelo: {
      arquitectura: "condor_toberas",
      esquema: { patron: "camuflaje", franja: "#46525e" },
      escala: 1.06, largo_fuselaje_m: 0.68, ancho_fuselaje_m: 0.145,
      envergadura_ala_m: 0.60, diedro_grados: -9,
      ducto_radio_m: 0.025, ducto_alto_m: 0.052, inclinacion_ducto_max_grados: 90,
      color_casco: "#94a6b5", color_oscuro: "#141b22", color_acento: "#ffb347", color_estela: "#ff9d42"
    }
  },
  rayo: {
    nombre: "Rayo",
    rol: "Interceptor · Furtivo",
    uso: "Lomo liso, tobera vectorial trasera y cola afilada.",
    dificultad: 3,
    masa_kg: 0.98, empuje_peso: 3.55, inclinacion_max_grados: 48,
    tau_actitud_s: 0.055, giro_actitud_max_grados_s: 540, tau_motor_s: 0.045, tau_rumbo_s: 0.085,
    aceleracion_mando_m_s2: { adelante: 15.5, lateral: 8.8, vertical: 7.8 },
    freno_asistido_1_s: 0.55, cd_a_m2: 0.019, arrastre_lineal_N_s_m: 0.1,
    ala: {
      superficie_m2: 0.082, cl_max: 1.1, alargamiento: 3.4,
      velocidad_transicion_m_s: 6, velocidad_ala_plena_m_s: 15, sustentacion_max_g: 1.7,
      inclinacion_max_crucero_grados: 80, amortiguacion_lateral_1_s: 2.7, alabeo_gira_grados_s: 82
    },
    bateria_Wh: 82, duracion_estacionario_min: 4.8, potencia_auxiliar_W: 9, radio_choque_m: 0.28,
    apuntado: { giro_max_grados_s: 265, cabeceo_max_grados_s: 190, expo: 0.32 },
    arma: { cadencia_disparos_s: 9, velocidad_proyectil_m_s: 92, dano: 1.0, energia_disparo_Wh: 0.038, vida_proyectil_s: 1.1 },
    escaner: { alcance_m: 34, semiangulo_grados: 11.5, tiempo_marcado_s: 0.48, potencia_W: 34 },
    sonido: { frecuencia_min_Hz: 230, frecuencia_max_Hz: 660 },
    modelo: {
      arquitectura: "rayo_stealth", palas: 14, palas_forma: "trapecio",
      esquema: { patron: "furtivo", franja: "#b9c4d1" },
      escala: 0.98, largo_fuselaje_m: 0.74, ancho_fuselaje_m: 0.13,
      envergadura_ala_m: 0.50, diedro_grados: 2,
      ducto_radio_m: 0.052, ducto_alto_m: 0.092, inclinacion_ducto_max_grados: 90,
      color_casco: "#252c36", color_oscuro: "#0b0f14", color_acento: "#ff4d73", color_estela: "#63b8ff"
    }
  },
  aguja: {
    nombre: "Aguja",
    rol: "Exploradora · Facetada Hex",
    uso: "Chasis furtivo hexagonal con canards, cuatro rotores carenados hexagonales y cola en golondrina afilada.",
    dificultad: 1,
    masa_kg: 1.18, empuje_peso: 3.05, inclinacion_max_grados: 41,
    tau_actitud_s: 0.078, giro_actitud_max_grados_s: 410, tau_motor_s: 0.05, tau_rumbo_s: 0.115,
    aceleracion_mando_m_s2: { adelante: 11.8, lateral: 7.2, vertical: 6.2 },
    freno_asistido_1_s: 0.9, cd_a_m2: 0.029, arrastre_lineal_N_s_m: 0.14,
    ala: {
      superficie_m2: 0.092, cl_max: 1.12, alargamiento: 4.0,
      velocidad_transicion_m_s: 5, velocidad_ala_plena_m_s: 13, sustentacion_max_g: 1.5,
      inclinacion_max_crucero_grados: 72, amortiguacion_lateral_1_s: 2.1, alabeo_gira_grados_s: 62
    },
    bateria_Wh: 95, duracion_estacionario_min: 6.0, potencia_auxiliar_W: 10, radio_choque_m: 0.32,
    apuntado: { giro_max_grados_s: 205, cabeceo_max_grados_s: 155, expo: 0.42 },
    arma: { cadencia_disparos_s: 6.2, velocidad_proyectil_m_s: 74, dano: 1.1, energia_disparo_Wh: 0.048, vida_proyectil_s: 1.2 },
    escaner: { alcance_m: 36, semiangulo_grados: 12.5, tiempo_marcado_s: 0.45, potencia_W: 38 },
    sonido: { frecuencia_min_Hz: 115, frecuencia_max_Hz: 310 },
    modelo: {
      arquitectura: "aguja_hex", palas: 4, palas_forma: "ancha",
      esquema: { patron: "bandas", franja: "#13807b" },
      escala: 0.98, largo_fuselaje_m: 0.66, ancho_fuselaje_m: 0.12,
      envergadura_ala_m: 0.56, alas_x: true, diedro_grados: 21,
      ducto_radio_m: 0.032, ducto_alto_m: 0.095, inclinacion_ducto_max_grados: 82,
      color_casco: "#d6e3e2", color_oscuro: "#182224", color_acento: "#3fd0c9", color_estela: "#7effc4"
    }
  },
  halcon: {
    nombre: "Halcón",
    rol: "Asalto Ágil · Ala Invertida",
    uso: "Alas en flecha hacia adelante, dos ductos hexagonales basculantes y doble larguero trasero en aguja.",
    dificultad: 2,
    masa_kg: 0.88, empuje_peso: 3.6, inclinacion_max_grados: 50,
    tau_actitud_s: 0.05, giro_actitud_max_grados_s: 580, tau_motor_s: 0.035, tau_rumbo_s: 0.08,
    aceleracion_mando_m_s2: { adelante: 14.5, lateral: 9.0, vertical: 8.0 },
    freno_asistido_1_s: 0.52, cd_a_m2: 0.02, arrastre_lineal_N_s_m: 0.1,
    ala: {
      superficie_m2: 0.07, cl_max: 1.05, alargamiento: 4.8,
      velocidad_transicion_m_s: 6.5, velocidad_ala_plena_m_s: 15.5, sustentacion_max_g: 1.65,
      inclinacion_max_crucero_grados: 78, amortiguacion_lateral_1_s: 2.5, alabeo_gira_grados_s: 84
    },
    bateria_Wh: 72, duracion_estacionario_min: 4.6, potencia_auxiliar_W: 8, radio_choque_m: 0.27,
    apuntado: { giro_max_grados_s: 260, cabeceo_max_grados_s: 190, expo: 0.32 },
    arma: { cadencia_disparos_s: 8.8, velocidad_proyectil_m_s: 86, dano: 1.0, energia_disparo_Wh: 0.04, vida_proyectil_s: 1.05 },
    escaner: { alcance_m: 32, semiangulo_grados: 11, tiempo_marcado_s: 0.52, potencia_W: 34 },
    sonido: { frecuencia_min_Hz: 155, frecuencia_max_Hz: 420 },
    modelo: {
      arquitectura: "halcon_invertido", palas: 3, palas_forma: "cimitarra", palas_color: "#c8323c",
      esquema: { patron: "garra", franja: "#c8323c" },
      escala: 0.94, largo_fuselaje_m: 0.64, ancho_fuselaje_m: 0.105,
      envergadura_ala_m: 0.50, alas_x: false, diedro_grados: 4,
      ducto_radio_m: 0.038, ducto_alto_m: 0.105, inclinacion_ducto_max_grados: 85,
      color_casco: "#262c36", color_oscuro: "#0c0f14", color_acento: "#ff6b5e", color_estela: "#ffb347"
    }
  },
  topo: {
    nombre: "Topo",
    rol: "Cañonera Pesada · 4 Ductos",
    uso: "Chasis acorazado ancho, cuatro ductos octogonales blindados y doble cola en H con cuatro lanzas traseras.",
    dificultad: 3,
    masa_kg: 1.95, empuje_peso: 2.48, inclinacion_max_grados: 33,
    tau_actitud_s: 0.13, giro_actitud_max_grados_s: 270, tau_motor_s: 0.09, tau_rumbo_s: 0.18,
    aceleracion_mando_m_s2: { adelante: 9.2, lateral: 5.5, vertical: 5.4 },
    freno_asistido_1_s: 1.25, cd_a_m2: 0.046, arrastre_lineal_N_s_m: 0.22,
    ala: {
      superficie_m2: 0.14, cl_max: 1.2, alargamiento: 3.5,
      velocidad_transicion_m_s: 4.2, velocidad_ala_plena_m_s: 11.2, sustentacion_max_g: 1.38,
      inclinacion_max_crucero_grados: 62, amortiguacion_lateral_1_s: 1.7, alabeo_gira_grados_s: 48
    },
    bateria_Wh: 145, duracion_estacionario_min: 7.2, potencia_auxiliar_W: 14, radio_choque_m: 0.39,
    apuntado: { giro_max_grados_s: 165, cabeceo_max_grados_s: 120, expo: 0.52 },
    arma: { cadencia_disparos_s: 3.6, velocidad_proyectil_m_s: 62, dano: 3.1, energia_disparo_Wh: 0.095, vida_proyectil_s: 1.55 },
    escaner: { alcance_m: 45, semiangulo_grados: 18, tiempo_marcado_s: 0.34, potencia_W: 45 },
    sonido: { frecuencia_min_Hz: 85, frecuencia_max_Hz: 230 },
    modelo: {
      arquitectura: "topo_acorazado", palas: 14, palas_forma: "turbina",
      esquema: { patron: "peligro", franja: "#d99b26" },
      escala: 1.06, largo_fuselaje_m: 0.74, ancho_fuselaje_m: 0.16,
      envergadura_ala_m: 0.64, alas_x: false, diedro_grados: -5,
      ducto_radio_m: 0.036, ducto_alto_m: 0.098, inclinacion_ducto_max_grados: 82,
      color_casco: "#3e4640", color_oscuro: "#121614", color_acento: "#ffbe3b", color_estela: "#ffb347"
    }
  },
  titan: {
    nombre: "Titán",
    rol: "Crucero Espacial · Ala Integrada",
    uso: "Cuerpo sustentador delta ancho con dos megaturbinas basculantes y triple aguijón afilado en la popa.",
    dificultad: 2,
    masa_kg: 1.8, empuje_peso: 2.65, inclinacion_max_grados: 35,
    tau_actitud_s: 0.11, giro_actitud_max_grados_s: 305, tau_motor_s: 0.08, tau_rumbo_s: 0.15,
    aceleracion_mando_m_s2: { adelante: 10.4, lateral: 6.0, vertical: 5.8 },
    freno_asistido_1_s: 1.15, cd_a_m2: 0.038, arrastre_lineal_N_s_m: 0.18,
    ala: {
      superficie_m2: 0.15, cl_max: 1.24, alargamiento: 3.7,
      velocidad_transicion_m_s: 4.5, velocidad_ala_plena_m_s: 11.8, sustentacion_max_g: 1.45,
      inclinacion_max_crucero_grados: 66, amortiguacion_lateral_1_s: 1.9, alabeo_gira_grados_s: 52
    },
    bateria_Wh: 140, duracion_estacionario_min: 7.4, potencia_auxiliar_W: 13, radio_choque_m: 0.37,
    apuntado: { giro_max_grados_s: 180, cabeceo_max_grados_s: 135, expo: 0.48 },
    arma: { cadencia_disparos_s: 4.2, velocidad_proyectil_m_s: 70, dano: 2.7, energia_disparo_Wh: 0.085, vida_proyectil_s: 1.45 },
    escaner: { alcance_m: 46, semiangulo_grados: 18, tiempo_marcado_s: 0.32, potencia_W: 44 },
    sonido: { frecuencia_min_Hz: 135, frecuencia_max_Hz: 380 },
    modelo: {
      arquitectura: "titan_bwb", palas: 16, palas_forma: "cimitarra",
      esquema: { patron: "transporte", franja: "#d9c28a" },
      escala: 1.04, largo_fuselaje_m: 0.72, ancho_fuselaje_m: 0.175,
      envergadura_ala_m: 0.60, alas_x: false, diedro_grados: -3,
      ducto_radio_m: 0.062, ducto_alto_m: 0.135, inclinacion_ducto_max_grados: 82,
      color_casco: "#4f6b3a", color_oscuro: "#151a10", color_acento: "#b6ff3b", color_estela: "#c8ff7a"
    }
  },
  espectro: {
    nombre: "Espectro",
    rol: "Bombardero Furtivo · Ala Volante",
    uso: "Ala volante furtiva estilo B-2 con borde de salida en dientes de sierra, tomas dorsales y propulsores integrados.",
    dificultad: 2,
    masa_kg: 1.72, empuje_peso: 2.85, inclinacion_max_grados: 36,
    tau_actitud_s: 0.105, giro_actitud_max_grados_s: 320, tau_motor_s: 0.075, tau_rumbo_s: 0.14,
    aceleracion_mando_m_s2: { adelante: 11.8, lateral: 6.4, vertical: 6.0 },
    freno_asistido_1_s: 1.0, cd_a_m2: 0.032, arrastre_lineal_N_s_m: 0.16,
    ala: {
      superficie_m2: 0.17, cl_max: 1.26, alargamiento: 4.6,
      velocidad_transicion_m_s: 4.5, velocidad_ala_plena_m_s: 12.0, sustentacion_max_g: 1.5,
      inclinacion_max_crucero_grados: 68, amortiguacion_lateral_1_s: 2.1, alabeo_gira_grados_s: 56
    },
    bateria_Wh: 135, duracion_estacionario_min: 7.0, potencia_auxiliar_W: 12, radio_choque_m: 0.36,
    apuntado: { giro_max_grados_s: 195, cabeceo_max_grados_s: 145, expo: 0.44 },
    arma: { cadencia_disparos_s: 4.8, velocidad_proyectil_m_s: 78, dano: 2.4, energia_disparo_Wh: 0.075, vida_proyectil_s: 1.4 },
    escaner: { alcance_m: 44, semiangulo_grados: 16, tiempo_marcado_s: 0.36, potencia_W: 42 },
    sonido: { frecuencia_min_Hz: 115, frecuencia_max_Hz: 340 },
    modelo: {
      arquitectura: "b2_espectro",
      esquema: { patron: "furtivo", franja: "#2e3642" },
      escala: 1.04, largo_fuselaje_m: 0.44, ancho_fuselaje_m: 0.15,
      envergadura_ala_m: 0.84, alas_x: false, diedro_grados: 0,
      ducto_radio_m: 0.024, ducto_alto_m: 0.052, inclinacion_ducto_max_grados: 85,
      color_casco: "#1c2129", color_oscuro: "#0a0d12", color_acento: "#38b6ff", color_estela: "#38b6ff"
    }
  }
};
CONFIG.nave_inicial = "vortice";
