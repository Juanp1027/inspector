// Cámaras, postprocesado (Bloom + ACES) y partículas ambientales. Unidades: m, s, grados, px.
CONFIG.camara = {
  inicial: "tercera",
  cerca_m: 0.03, lejos_m: 420,
  sacudida_golpe_m: 0.075,
  tercera: { fov_grados: 74, distancia_m: 1.78, altura_m: 0.48, suavizado_s: 0.065, mirar_adelante_m: 10.5, holgura_pared_m: 0.16 },
  fpv: { fov_grados: 94, adelante_m: 0.25, altura_m: 0.03, alabeo_cuerpo_factor: 0.6 },
  hangar: { fov_grados: 40, distancia_factor: 1.95, altura_m: 0.28, giro_auto_grados_s: 15, ciclo_demo_s: 7.2 },
  postproceso: {
    activo: true,
    exposicion: 1.12,
    umbral_bloom: 0.64,
    suavizado_umbral: 0.28,
    intensidad_bloom: 0.52,
    radio_bloom_px: 1.6
  },
  // Sensación de velocidad (inspirada en las carreras antigravedad): el campo de visión se abre al acelerar,
  // aparecen líneas de velocidad, los bordes se desenfocan y la cámara vibra un poco a tope.
  velocidad: { desde_m_s: 9, fov_extra_grados: 12, desenfoque: 0.8, vibracion_m: 0.012 },
  // Luces que realzan la nave: contraluz de borde y resplandor de los motores sobre el casco.
  luces_nave: { borde: 1.3, motor: 2.2 },
  particulas_aire: {
    cantidad: 240,
    caja_m: 34,
    tamano_m: 0.075
  }
};
