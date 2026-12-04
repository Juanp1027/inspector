// Invasores espaciales 3D agresivos (inspiración directa Space Invaders / Galaga en 3D):
// - Formaciones que marchan de lado a lado, avanzan hacia tu caza y aceleran al perder miembros.
// - Todos los invasores disparan y lanzan pasadas en picado (ataques kamikaze) hacia el jugador.
CONFIG.hallazgos = {
  separacion_oleadas_m: 48,
  escala_visual: 2.6,      // tamaño de las naves enemigas (antes se veían como puntos)
  escala_impacto: 1.9,     // radio de impacto acorde al tamaño nuevo
  // Encuentros: el escuadrón se pone delante del jugador y baja hacia él hasta que lo destruye (o huye).
  encuentro: {
    alcance_m: 60, distancia_inicial_m: 26, distancia_min_m: 10, velocidad_descenso_m_s: 0.6,
    respuesta_1_s: 1.6, tiempo_max_s: 45, velocidad_huida_m_s: 35, max_activos: 1, bono_escuadron: 300
  },
  sin_enemigos_inicio_m: 46,
  margen_antes_jefe_m: 98,
  disparo_enemigo: {
    color: "#ff4a3d",        // láser enemigo (rojo, estilo Star Wars)
    velocidad_m_s: 44,
    radio_m: 0.35,
    dano_Wh: 5.5,
    alcance_activacion_m: 98,
    vida_s: 4.5
  },
  ataque_invasor: {
    alcance_avance_m: 118,
    velocidad_avance_m_s: 3.4,
    velocidad_picado_m_s: 16.5,
    intervalo_picado_s: [2.6, 5.2]
  },
  capsulas: {
    radio_iman_m: 13,
    velocidad_iman_m_s: 30,
    radio_recoger_m: 1.45,
    vida_s: 14,
    recarga_bateria_fraccion: 0.15,
    recarga_poder: 24
  },
  jefe: {
    distancia_antes_meta_m: 42,
    vida_base: 26,
    vida_por_nivel: 8,
    radio_m: 2.0,
    puntos_base: 1600,
    cadencia_rafaga_s: 1.75,
    proyectiles_por_rafaga: 5
  },
  tipos: {
    explorador: {
      nombre: "Invasor", peso: 3.5, puntos: 140, vida: 1,
      radio_impacto_m: 0.78, cadencia_disparo_s: 2.2, frecuencia_hz: 0.62,
      ia: "pasada", velocidad_m_s: 24, agilidad_1_s: 2.0, rafaga: 2,
      tamano_grupo: [3, 5], color: "#00f5d4"
    },
    centinela: {
      nombre: "Artillero", peso: 2.3, puntos: 240, vida: 2.5,
      radio_impacto_m: 0.86, cadencia_disparo_s: 2.4,
      ia: "canonera", velocidad_m_s: 18, agilidad_1_s: 1.4, rafaga: 3,
      tamano_grupo: [2, 3], color: "#ffb347"
    },
    mina: {
      nombre: "Caza Sombra", peso: 1.9, puntos: 360, vida: 3.5,
      radio_impacto_m: 0.78, cadencia_disparo_s: 1.7, velocidad_acecho_m_s: 11.5, alcance_acecho_m: 58,
      ia: "caza", velocidad_m_s: 30, agilidad_1_s: 3.0, rafaga: 3, evasivo: true, // el difícil: se te pone en la cola
      tamano_grupo: [2, 3], color: "#ff4fd8"
    },
    acorazado: {
      nombre: "Acorazado", peso: 1.2, puntos: 480, vida: 6.5,
      radio_impacto_m: 1.22, cadencia_disparo_s: 2.6, suelta_mejora: true,
      ia: "canonera", velocidad_m_s: 12, agilidad_1_s: 0.8, rafaga: 4,
      tamano_grupo: [1, 2], color: "#ff3d71"
    }
  }
};
