// Cámaras. Unidades: m, s, grados. Para Unreal: SpringArm (tercera) y cámara fija en la nariz (FPV).
CONFIG.camara = {
  inicial: "tercera",                 // "tercera" o "fpv"
  cerca_m: 0.03, lejos_m: 300,
  sacudida_golpe_m: 0.07,             // la cámara tiembla al chocar (se reduce con el tiempo)
  tercera: { fov_grados: 75, distancia_m: 1.7, altura_m: 0.5, suavizado_s: 0.07, mirar_adelante_m: 8, holgura_pared_m: 0.15 },
  fpv: { fov_grados: 95, adelante_m: 0.25, altura_m: 0.03, alabeo_cuerpo_factor: 0.6 }
};
