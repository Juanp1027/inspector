// Puntaje, bonos de maniobra y rangos de misión.
CONFIG.puntaje = {
  multiplicador_detectado: 2.0,
  multiplicador_ruta_critica: 1.5,    // los ramales secundarios dan más puntos y tienen más celdas de energía
  racha_ventana_s: 6.5,
  racha_paso: 0.25,
  racha_max: 3.0,
  bono_vuelo_rasante: 40,             // pasar rozando un obstáculo a velocidad sin tocarlo
  bono_celda_energia: 75,
  penalizacion_toque_pared: 100,
  bono_centro_por_m: 2,
  fraccion_centro: 0.42,
  tiempo_referencia_s: 145,
  bono_por_segundo_ahorrado: 22,
  bono_sin_toques: 2000,
  bono_precision_max: 2000,
  bono_bateria_por_porciento: 12,
  penalizacion_hallazgo_perdido: 45,
  rangos: [
    { letra: "S", minimo: 9500, color: "#ffe14a", titulo: "Inspector Maestro" },
    { letra: "A", minimo: 6800, color: "#38f2d2", titulo: "Operación Impecable" },
    { letra: "B", minimo: 4200, color: "#5cb8ff", titulo: "Ruta Certificada" },
    { letra: "C", minimo: 0,    color: "#ffb347", titulo: "Inspección Básica" }
  ]
};
