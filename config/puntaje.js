// Puntaje arcade, combos por oleada, estrellas por nivel (1 a 3) y rangos.
CONFIG.puntaje = {
  multiplicador_ruta_critica: 1.5,
  racha_ventana_s: 6.5,
  racha_paso: 0.25,
  racha_max: 4.0,
  bono_vuelo_rasante: 60,
  bono_celda_energia: 100,
  penalizacion_toque_pared: 100,
  bono_centro_por_m: 1.5,
  fraccion_centro: 0.5,
  tiempo_referencia_s: 330,   // sectores de 2,6 km
  bono_por_segundo_ahorrado: 25,
  bono_sin_toques: 1500,
  bono_bateria_por_porciento: 12,
  estrellas_puntos: [7000, 13000, 19000],
  rangos: [
    { letra: "S", estrellas: 3, minimo: 19000, color: "#ffe14a", titulo: "As Galáctico" },
    { letra: "A", estrellas: 3, minimo: 13600, color: "#38f2d2", titulo: "Comandante Estelar" },
    { letra: "B", estrellas: 2, minimo: 8000, color: "#5cb8ff", titulo: "Piloto de Élite" },
    { letra: "C", estrellas: 1, minimo: 0,    color: "#ffb347", titulo: "Cadete Espacial" }
  ]
};

// Progreso: estrellas acumuladas (entre todos los sectores) que pide cada nave para desbloquearse.
// Los sectores se abren en orden al completar el anterior.
CONFIG.progreso = {
  estrellas_nave: { vortice: 0, condor: 0, rayo: 0, espectro: 0, aguja: 3, halcon: 6, topo: 9, titan: 12 }
};
