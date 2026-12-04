// LT sencillo para Apuntar (fija el blanco cercano y hace un ligero zoom de precisión), Cañón evolutivo (NV.1 a NV.3),
// Misil con A y Poderes claros en LB / RB / B.
CONFIG.armas = {
  // Sin LT disparas libre; manteniendo LT se activa Apuntar (zoom suave + fijación magnética al invasor más centrado)
  fijacion: {
    semiangulo_apuntar_grados: 20,
    alcance_apuntar_m: 75,
    giro_disparo_apuntando_grados_s: 620,
    zoom_fov_menos_grados: 10,
    semiangulo_libre_grados: 5.5,
    giro_libre_grados_s: 180
  },
  niveles_canon: [
    { nivel: 1, nombre: "LÁSER NV.1", disparos: 1, apertura_grados: 0,   factor_dano: 1.0,  color: null },
    { nivel: 2, nombre: "DOBLE NV.2", disparos: 2, apertura_grados: 2.2, factor_dano: 0.9,  color: "#ffe14a" },
    { nivel: 3, nombre: "TRIPLE NV.3", disparos: 3, apertura_grados: 4.8, factor_dano: 0.85, color: "#ff3df0" }
  ],
  misiles: {
    guiado: {
      nombre: "Misil", inicial: 3, maximo: 5, puntos_por_recarga: 600,
      velocidad_inicial_m_s: 26, velocidad_max_m_s: 56, aceleracion_m_s2: 80, giro_grados_s: 420,
      dano: 5.5, radio_explosion_m: 2.4, vida_s: 3.2, cantidad: 1, color: "#3ad968"
    },
    busqueda_semiangulo_grados: 36,
    busqueda_alcance_m: 70
  },
  poderes: {
    carga_inicial: 60, carga_max: 100,
    puntos_por_unidad: 20,
    escudo:     { nombre: "Escudo",     costo: 40, duracion_s: 5.5, color: "#38e8ff" },
    sobrecarga: { nombre: "Ataque ×2",  costo: 45, duracion_s: 6.0, factor_cadencia: 1.9, factor_dano: 1.8, color: "#ff3df0" },
    hipervelocidad: {
      nombre: "Hiper-Turbo", costo: 65, duracion_s: 3.8, velocidad_m_s: 58,
      anticipacion_m: 12, respuesta_s: 0.15, campo_vision_extra_grados: 22,
      radio_arrasa_m: 2.4, color: "#00f5d4"
    }
  }
};
