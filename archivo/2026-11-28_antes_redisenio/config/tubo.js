// Generación procedural del tubo. Unidades: m, grados. Misma semilla = mismo tubo.
// Para Unreal: una DataAsset «FGeneradorTubo»; el eje se arma con un Spline y las paredes con ProceduralMesh.
CONFIG.tubo = {
  semilla: 2026,
  largo_total_m: 900,
  paso_muestreo_m: 1,                 // distancia entre anillos del eje central
  segmentos_anillo: 40,               // vértices por anillo (más, para las esquinas de las secciones rectangulares)
  radio_base_m: 3.0,
  radio_min_m: 1.2, radio_max_m: 5.5,
  inicio_recto_m: 40, final_recto_m: 30,
  meta_antes_del_final_m: 8,          // la meta está a esta distancia del final
  max_bifurcaciones: 2,
  rumbo_max_grados: 70,               // desvío máximo respecto a la dirección inicial (evita que el tubo se cruce)
  tramos: {
    recto:          { peso: 2.5, largo_m: [25, 60] },
    curva:          { peso: 4,   largo_m: [30, 60], giro_horizontal_grados: [25, 75], cabeceo_grados: [-16, 16] },
    estrechamiento: { peso: 2,   largo_m: [30, 50], radio_factor: [0.42, 0.6] },
    camara:         { peso: 1.2, largo_m: [30, 45], radio_factor: [1.4, 1.75] },
    bifurcacion:    { peso: 1.2, largo_m: [80, 110], radio_ramal_factor: 0.72, separacion_extra_m: 1.5 }
  },
  apariencia: {                       // los colores y la textura van en cada mundo (config/mundos.js)
    luz_guia_cada_m: 15,
    estilo_guia: "balizas",           // "balizas" (segmentos, como luces de aproximación) o "anillo" (continuo)
    patron_balizas: [2, 3],           // de cada 5 segmentos del anillo, 2 encendidos y 3 apagados
    ancho_anillo_guia_m: 0.3,         // ancho de la banda de luz sobre la pared
    separacion_anillo_pared_m: 0.02,  // la banda va un poco adentro de la pared para que no parpadee
    ancho_portal_m: 0.45,
    niebla_cerca_m: 10, niebla_lejos_m: 110
  }
};
