// Cámaras, postprocesado (Bloom + ACES) y partículas ambientales. Unidades: m, s, grados, px.
CONFIG.camara = {
  inicial: "tercera",
  cerca_m: 0.03, lejos_m: 320,
  sacudida_golpe_m: 0.075,
  tercera: { fov_grados: 76, distancia_m: 1.92, altura_m: 0.52, suavizado_s: 0.065, mirar_adelante_m: 9.5, holgura_pared_m: 0.16 },
  fpv: { fov_grados: 94, adelante_m: 0.25, altura_m: 0.03, alabeo_cuerpo_factor: 0.6 },
  hangar: { fov_grados: 42, distancia_factor: 2.55, altura_m: 0.34, giro_auto_grados_s: 16, ciclo_demo_s: 7.5 },
  postproceso: {
    activo: true,
    exposicion: 1.1,
    umbral_bloom: 0.62,
    suavizado_umbral: 0.28,
    intensidad_bloom: 0.55,
    radio_bloom_px: 1.65
  },
  particulas_aire: {
    cantidad: 220,
    caja_m: 26,
    tamano_m: 0.075
  }
};
