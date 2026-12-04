// Naves VTOL de inspección: cuadricóptero de rotores basculantes con ala. Unidades SI: kg, m, s, N, W, W·h, grados.
// Para Unreal: cada nave es una fila de una DataTable con la estructura «FPerfilNave» (ver CLAUDE.md), como
// FPerfilAeronave en SimuladorSIATA; las longitudes se pasan a cm (×100). Son datos de juego (supuestos).
CONFIG.naves = {
  aguja: {
    nombre: "Aguja",
    uso: "Equilibrada. La primera para aprender.",
    dificultad: 1,                          // 1 a 3
    masa_kg: 1.2,
    empuje_peso: 3.0,                       // empuje máximo de los rotores / peso
    inclinacion_max_grados: 40,             // límite de inclinación en modo cuadricóptero (ÁNGULO)
    tau_actitud_s: 0.08,                    // qué tan rápido se inclina hacia donde se pide
    giro_actitud_max_grados_s: 400,
    tau_motor_s: 0.05,                      // respuesta de los motores
    tau_rumbo_s: 0.12,                      // el fuselaje sigue a la mira
    aceleracion_mando_m_s2: { adelante: 11, lateral: 7, vertical: 6 },
    freno_asistido_1_s: 0.9,                // frenado al soltar el stick (0 = deriva libre)
    cd_a_m2: 0.03,                          // coeficiente de arrastre × área frontal
    arrastre_lineal_N_s_m: 0.15,
    // Ala: a baja velocidad vuela como cuadricóptero; al ganar velocidad el ala sostiene el peso, los rotores se
    // inclinan hacia adelante y la nave vuela nivelada como un ala fija (gasta menos batería).
    ala: {
      superficie_m2: 0.09, cl_max: 1.1, alargamiento: 4,          // sustentación = ½·ρ·v²·S·CL
      velocidad_transicion_m_s: 5,          // empieza la transición
      velocidad_ala_plena_m_s: 13,          // vuelo de ala completo
      sustentacion_max_g: 1.5,              // tope de sustentación en múltiplos del peso
      inclinacion_max_crucero_grados: 70,   // con los rotores inclinados empuja más hacia adelante
      amortiguacion_lateral_1_s: 2.0,       // en vuelo de ala la velocidad sigue a la nariz (poca deriva)
      alabeo_gira_grados_s: 60              // en vuelo de ala, el stick izquierdo de lado también hace girar
    },
    bateria_Wh: 90,
    duracion_estacionario_min: 6,           // autonomía quieta en el aire, sin disparar
    potencia_auxiliar_W: 10,
    radio_choque_m: 0.32,
    apuntado: { giro_max_grados_s: 200, cabeceo_max_grados_s: 150, expo: 0.45 },
    arma: { cadencia_disparos_s: 6, velocidad_proyectil_m_s: 70, dano: 1, energia_disparo_Wh: 0.05, vida_proyectil_s: 1.2 },
    escaner: { alcance_m: 35, semiangulo_grados: 12, tiempo_marcado_s: 0.5, potencia_W: 40 },
    sonido: { frecuencia_min_Hz: 95, frecuencia_max_Hz: 260 },
    modelo: {                               // largo_nariz_factor: punta de la nariz en fracciones del largo
      escala: 1, largo_fuselaje_m: 0.62, largo_nariz_factor: 0.8, ancho_fuselaje_m: 0.12,
      envergadura_ala_m: 0.56, alas_x: true, diedro_grados: 22,     // alas en X (cuatro rotores) o planas (dos)
      ducto_radio_m: 0.085, ducto_alto_m: 0.06, palas: 3, inclinacion_ducto_max_grados: 80,
      color_casco: "#d9e2e0", color_oscuro: "#1c2523", color_acento: "#3fd0c9", color_estela: "#8cffc1"
    }
  },
  halcon: {
    nombre: "Halcón",
    uso: "Rápida y nerviosa. Poca batería.",
    dificultad: 2,
    masa_kg: 0.85,
    empuje_peso: 3.6,
    inclinacion_max_grados: 50,
    tau_actitud_s: 0.05,
    giro_actitud_max_grados_s: 600,
    tau_motor_s: 0.03,
    tau_rumbo_s: 0.08,
    aceleracion_mando_m_s2: { adelante: 14, lateral: 9, vertical: 8 },
    freno_asistido_1_s: 0.5,
    cd_a_m2: 0.02,
    arrastre_lineal_N_s_m: 0.1,
    ala: {
      superficie_m2: 0.06, cl_max: 1.0, alargamiento: 5,
      velocidad_transicion_m_s: 7, velocidad_ala_plena_m_s: 16, sustentacion_max_g: 1.6,
      inclinacion_max_crucero_grados: 75, amortiguacion_lateral_1_s: 2.5, alabeo_gira_grados_s: 80
    },
    bateria_Wh: 60,
    duracion_estacionario_min: 4.5,
    potencia_auxiliar_W: 8,
    radio_choque_m: 0.27,
    apuntado: { giro_max_grados_s: 260, cabeceo_max_grados_s: 190, expo: 0.3 },
    arma: { cadencia_disparos_s: 9, velocidad_proyectil_m_s: 80, dano: 1, energia_disparo_Wh: 0.04, vida_proyectil_s: 1.0 },
    escaner: { alcance_m: 30, semiangulo_grados: 10, tiempo_marcado_s: 0.6, potencia_W: 35 },
    sonido: { frecuencia_min_Hz: 150, frecuencia_max_Hz: 400 },
    modelo: {
      escala: 0.85, largo_fuselaje_m: 0.58, largo_nariz_factor: 0.9, ancho_fuselaje_m: 0.10,
      envergadura_ala_m: 0.46, alas_x: false, diedro_grados: 4,
      ducto_radio_m: 0.075, ducto_alto_m: 0.05, palas: 2, inclinacion_ducto_max_grados: 85,
      color_casco: "#30353d", color_oscuro: "#0d0f12", color_acento: "#ff6b5e", color_estela: "#ffb347"
    }
  },
  topo: {
    nombre: "Topo",
    uso: "Pesada y lenta. Arma fuerte y escáner amplio.",
    dificultad: 3,
    masa_kg: 2.0,
    empuje_peso: 2.4,
    inclinacion_max_grados: 32,
    tau_actitud_s: 0.14,
    giro_actitud_max_grados_s: 250,
    tau_motor_s: 0.1,
    tau_rumbo_s: 0.2,
    aceleracion_mando_m_s2: { adelante: 8, lateral: 5, vertical: 5 },
    freno_asistido_1_s: 1.3,
    cd_a_m2: 0.05,
    arrastre_lineal_N_s_m: 0.25,
    ala: {
      superficie_m2: 0.14, cl_max: 1.2, alargamiento: 3.5,
      velocidad_transicion_m_s: 4, velocidad_ala_plena_m_s: 11, sustentacion_max_g: 1.3,
      inclinacion_max_crucero_grados: 60, amortiguacion_lateral_1_s: 1.5, alabeo_gira_grados_s: 45
    },
    bateria_Wh: 140,
    duracion_estacionario_min: 7,
    potencia_auxiliar_W: 15,
    radio_choque_m: 0.4,
    apuntado: { giro_max_grados_s: 150, cabeceo_max_grados_s: 110, expo: 0.55 },
    arma: { cadencia_disparos_s: 3.5, velocidad_proyectil_m_s: 55, dano: 3, energia_disparo_Wh: 0.12, vida_proyectil_s: 1.6 },
    escaner: { alcance_m: 45, semiangulo_grados: 18, tiempo_marcado_s: 0.35, potencia_W: 50 },
    sonido: { frecuencia_min_Hz: 70, frecuencia_max_Hz: 190 },
    modelo: {
      escala: 1.2, largo_fuselaje_m: 0.70, largo_nariz_factor: 0.72, ancho_fuselaje_m: 0.16,
      envergadura_ala_m: 0.62, alas_x: true, diedro_grados: 22,
      ducto_radio_m: 0.1, ducto_alto_m: 0.07, palas: 4, inclinacion_ducto_max_grados: 70,
      color_casco: "#e3b04b", color_oscuro: "#2a2418", color_acento: "#ffe14a", color_estela: "#ffd27a"
    }
  },
  // ---- Diseños con turbinas (lisos y redondos). propulsion: "rotores" (los de arriba), "toberas4",
  // "tobera_trasera" o "turbinas_punta". ducto_radio_m y ducto_alto_m son el radio y el largo de toberas o turbinas.
  condor: {
    nombre: "Cóndor",
    uso: "Cuatro toberas basculantes, tipo Harrier.",
    dificultad: 2,
    masa_kg: 1.4,
    empuje_peso: 2.8,
    inclinacion_max_grados: 38,
    tau_actitud_s: 0.09,
    giro_actitud_max_grados_s: 380,
    tau_motor_s: 0.07,                      // las turbinas responden algo más lento que los rotores
    tau_rumbo_s: 0.13,
    aceleracion_mando_m_s2: { adelante: 12, lateral: 6, vertical: 6 },
    freno_asistido_1_s: 0.8,
    cd_a_m2: 0.028,
    arrastre_lineal_N_s_m: 0.14,
    ala: {
      superficie_m2: 0.1, cl_max: 1.1, alargamiento: 3.5,
      velocidad_transicion_m_s: 5, velocidad_ala_plena_m_s: 13, sustentacion_max_g: 1.5,
      inclinacion_max_crucero_grados: 75, amortiguacion_lateral_1_s: 2.2, alabeo_gira_grados_s: 65
    },
    bateria_Wh: 100,
    duracion_estacionario_min: 5.5,
    potencia_auxiliar_W: 12,
    radio_choque_m: 0.32,
    apuntado: { giro_max_grados_s: 210, cabeceo_max_grados_s: 150, expo: 0.45 },
    arma: { cadencia_disparos_s: 6, velocidad_proyectil_m_s: 75, dano: 1.5, energia_disparo_Wh: 0.06, vida_proyectil_s: 1.2 },
    escaner: { alcance_m: 35, semiangulo_grados: 12, tiempo_marcado_s: 0.5, potencia_W: 40 },
    sonido: { frecuencia_min_Hz: 190, frecuencia_max_Hz: 540 },
    modelo: {
      propulsion: "toberas4",
      escala: 1, largo_fuselaje_m: 0.66, largo_nariz_factor: 0.82, ancho_fuselaje_m: 0.15,
      envergadura_ala_m: 0.5, diedro_grados: -8,      // ala alta con diedro negativo, como el Harrier
      ducto_radio_m: 0.032, ducto_alto_m: 0.07, inclinacion_ducto_max_grados: 90,
      color_casco: "#9aa6ad", color_oscuro: "#1a1f22", color_acento: "#7ad7ff", color_estela: "#ffb26b"
    }
  },
  rayo: {
    nombre: "Rayo",
    uso: "Tobera trasera y ventilador, tipo F-35B. Muy rápida.",
    dificultad: 2,
    masa_kg: 1.1,
    empuje_peso: 3.2,
    inclinacion_max_grados: 42,
    tau_actitud_s: 0.07,
    giro_actitud_max_grados_s: 450,
    tau_motor_s: 0.06,
    tau_rumbo_s: 0.1,
    aceleracion_mando_m_s2: { adelante: 14, lateral: 7, vertical: 7 },
    freno_asistido_1_s: 0.7,
    cd_a_m2: 0.022,
    arrastre_lineal_N_s_m: 0.12,
    ala: {
      superficie_m2: 0.085, cl_max: 1.1, alargamiento: 3,
      velocidad_transicion_m_s: 6, velocidad_ala_plena_m_s: 15, sustentacion_max_g: 1.6,
      inclinacion_max_crucero_grados: 78, amortiguacion_lateral_1_s: 2.6, alabeo_gira_grados_s: 75
    },
    bateria_Wh: 85,
    duracion_estacionario_min: 4.8,
    potencia_auxiliar_W: 10,
    radio_choque_m: 0.3,
    apuntado: { giro_max_grados_s: 240, cabeceo_max_grados_s: 170, expo: 0.35 },
    arma: { cadencia_disparos_s: 7, velocidad_proyectil_m_s: 85, dano: 1, energia_disparo_Wh: 0.05, vida_proyectil_s: 1.1 },
    escaner: { alcance_m: 32, semiangulo_grados: 11, tiempo_marcado_s: 0.55, potencia_W: 40 },
    sonido: { frecuencia_min_Hz: 220, frecuencia_max_Hz: 620 },
    modelo: {
      propulsion: "tobera_trasera", palas: 14,
      escala: 1, largo_fuselaje_m: 0.7, largo_nariz_factor: 0.86, ancho_fuselaje_m: 0.13,
      envergadura_ala_m: 0.48, diedro_grados: 0,
      ducto_radio_m: 0.05, ducto_alto_m: 0.09, inclinacion_ducto_max_grados: 90,
      color_casco: "#5d6670", color_oscuro: "#14181c", color_acento: "#ffe14a", color_estela: "#9fd8ff"
    }
  },
  vortice: {
    nombre: "Vórtice",
    uso: "Cuatro turbinas redondas en las puntas de las alas.",
    dificultad: 1,
    masa_kg: 1.3,
    empuje_peso: 3.0,
    inclinacion_max_grados: 40,
    tau_actitud_s: 0.08,
    giro_actitud_max_grados_s: 400,
    tau_motor_s: 0.06,
    tau_rumbo_s: 0.12,
    aceleracion_mando_m_s2: { adelante: 12, lateral: 7, vertical: 6 },
    freno_asistido_1_s: 0.9,
    cd_a_m2: 0.03,
    arrastre_lineal_N_s_m: 0.15,
    ala: {
      superficie_m2: 0.1, cl_max: 1.1, alargamiento: 4,
      velocidad_transicion_m_s: 5, velocidad_ala_plena_m_s: 13, sustentacion_max_g: 1.5,
      inclinacion_max_crucero_grados: 72, amortiguacion_lateral_1_s: 2.0, alabeo_gira_grados_s: 60
    },
    bateria_Wh: 95,
    duracion_estacionario_min: 6,
    potencia_auxiliar_W: 10,
    radio_choque_m: 0.34,
    apuntado: { giro_max_grados_s: 200, cabeceo_max_grados_s: 150, expo: 0.45 },
    arma: { cadencia_disparos_s: 6, velocidad_proyectil_m_s: 70, dano: 1, energia_disparo_Wh: 0.05, vida_proyectil_s: 1.2 },
    escaner: { alcance_m: 38, semiangulo_grados: 13, tiempo_marcado_s: 0.45, potencia_W: 40 },
    sonido: { frecuencia_min_Hz: 170, frecuencia_max_Hz: 480 },
    modelo: {
      propulsion: "turbinas_punta", palas: 12,
      escala: 1, largo_fuselaje_m: 0.62, largo_nariz_factor: 0.82, ancho_fuselaje_m: 0.12,
      envergadura_ala_m: 0.58, alas_x: true, diedro_grados: 22,
      ducto_radio_m: 0.06, ducto_alto_m: 0.13, inclinacion_ducto_max_grados: 85,
      color_casco: "#e8ecef", color_oscuro: "#1c2226", color_acento: "#ff6b5e", color_estela: "#ff9a6b"
    }
  }
};
