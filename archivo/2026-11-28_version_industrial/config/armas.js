// Fijación múltiple de blancos, asistencia de puntería, misiles y poderes. Unidades: m, s, grados, puntos.
// Para Unreal: DataAsset «FArmas» y DataTable «FPoder».
CONFIG.armas = {
  // Con LT (escanear) se fijan hasta multi_blancos_max hallazgos dentro del cono y los disparos salen guiados.
  // Sin LT, el cañón dispara hacia la mira con una asistencia magnética suave para premiar la puntería.
  fijacion: {
    multi_blancos_max: 4,
    semiangulo_factor: 1.5,
    alcance_factor: 1.2,
    giro_disparo_guiado_grados_s: 760,
    semiangulo_asistencia_grados: 6.5,
    giro_asistencia_grados_s: 220
  },
  misiles: {
    guiado: {
      nombre: "Misil guiado", inicial: 3, maximo: 6, puntos_por_recarga: 600,
      velocidad_inicial_m_s: 22, velocidad_max_m_s: 48, aceleracion_m_s2: 65, giro_grados_s: 320,
      dano: 6, radio_explosion_m: 1.75, vida_s: 3, cantidad: 1, color: "#ff8a3d"
    },
    racimo: {
      nombre: "Racimo", inicial: 2, maximo: 4, puntos_por_recarga: 850,
      velocidad_inicial_m_s: 19, velocidad_max_m_s: 40, aceleracion_m_s2: 55, giro_grados_s: 380,
      dano: 2.2, radio_explosion_m: 1.05, vida_s: 2.6, cantidad: 4, abanico_grados: 26, color: "#ff4fd8"
    },
    busqueda_semiangulo_grados: 36,
    busqueda_alcance_m: 54
  },
  poderes: {
    carga_inicial: 50, carga_max: 100,
    puntos_por_unidad: 18,
    escudo:     { nombre: "Escudo",     tipo: "defensa", costo: 50, duracion_s: 6, color: "#38e8ff" },
    sobrecarga: { nombre: "Sobrecarga", tipo: "ataque",  costo: 50, duracion_s: 6, factor_cadencia: 2, factor_dano: 2, color: "#ff4fd8" },
    hipervelocidad: {
      nombre: "Hipervelocidad", tipo: "movilidad", costo: 80, duracion_s: 4, velocidad_m_s: 56,
      anticipacion_m: 12,
      respuesta_s: 0.15,
      campo_vision_extra_grados: 22,
      radio_arrasa_m: 1.35, color: "#5cffc9"
    }
  }
};
