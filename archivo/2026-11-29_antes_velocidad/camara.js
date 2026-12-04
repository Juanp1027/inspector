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
  particulas_aire: {
    cantidad: 240,
    caja_m: 34,
    tamano_m: 0.075
  }
};
