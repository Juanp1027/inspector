// Puntaje. Premia detectar antes de eliminar, la precisión, el tiempo y no tocar las paredes.
CONFIG.puntaje = {
  multiplicador_detectado: 2.0,       // eliminar un hallazgo ya escaneado vale el doble
  racha_ventana_s: 6,                 // eliminar otro antes de este tiempo sube la racha
  racha_paso: 0.25,                   // cuánto sube el multiplicador en cada eliminación seguida
  racha_max: 3,
  penalizacion_toque_pared: 100,      // por cada toque (pared u obstrucción)
  bono_centro_por_m: 2,               // por metro avanzado cerca del centro
  fraccion_centro: 0.4,               // "cerca del centro" = a menos de esta fracción del radio
  tiempo_referencia_s: 150,
  bono_por_segundo_ahorrado: 20,      // por cada segundo por debajo del tiempo de referencia (solo si llega)
  bono_sin_toques: 2000,
  bono_precision_max: 2000,           // × (aciertos / disparos)
  bono_bateria_por_porciento: 10,     // batería que sobra al llegar
  penalizacion_hallazgo_perdido: 50   // hallazgos que quedaron sin eliminar al llegar
};
