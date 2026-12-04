// Fijación de blanco, misiles y poderes. Unidades: m, s, grados, puntos.
// Para Unreal: DataAsset «FArmas» (fijación, misiles) y DataTable «FPoder».
CONFIG.armas = {
  // Con el gatillo izquierdo (escanear) la mira se fija sola al hallazgo más cercano a donde se mira, y los
  // disparos salen guiados hacia él. Sin fijación, el disparo sale derecho.
  fijacion: {
    semiangulo_factor: 1.6,           // el cono de fijación es este múltiplo del cono del escáner
    alcance_factor: 1.2,              // y su alcance, este múltiplo del alcance del escáner
    giro_disparo_guiado_grados_s: 900 // qué tan rápido corrige el rumbo un disparo guiado
  },
  misiles: {
    guiado: {
      nombre: "Misil guiado", inicial: 3, maximo: 6, puntos_por_recarga: 600,   // +1 misil cada tantos puntos ganados
      velocidad_inicial_m_s: 20, velocidad_max_m_s: 45, aceleracion_m_s2: 60, giro_grados_s: 300,
      dano: 6, radio_explosion_m: 1.6, vida_s: 3, cantidad: 1, color: "#ff8a3d"
    },
    racimo: {
      nombre: "Racimo", inicial: 2, maximo: 4, puntos_por_recarga: 900,
      velocidad_inicial_m_s: 18, velocidad_max_m_s: 38, aceleracion_m_s2: 50, giro_grados_s: 360,
      dano: 2, radio_explosion_m: 0.9, vida_s: 2.5, cantidad: 4, abanico_grados: 25, color: "#ff4fd8"
    },
    busqueda_semiangulo_grados: 35,   // sin blanco fijado, el misil busca solo dentro de este cono al frente
    busqueda_alcance_m: 50
  },
  poderes: {
    carga_inicial: 50, carga_max: 100,
    puntos_por_unidad: 20,            // cada tantos puntos ganados suman 1 unidad de carga
    escudo:     { nombre: "Escudo",     tipo: "defensa", costo: 50, duracion_s: 6, color: "#33d6ff" },   // sin daño de paredes ni chorros
    sobrecarga: { nombre: "Sobrecarga", tipo: "ataque",  costo: 50, duracion_s: 6, factor_cadencia: 2, factor_dano: 2, color: "#ff4fd8" },
    // Piloto automático por el centro del tubo a velocidad abrumadora, sin tocar las paredes; lo que se cruce se destruye
    hipervelocidad: { nombre: "Hipervelocidad", tipo: "movilidad", costo: 80, duracion_s: 4, velocidad_m_s: 55,
      anticipacion_m: 12,               // mira este tramo adelante del eje para tomar las curvas
      respuesta_s: 0.15,                // qué tan rápido la nave toma el rumbo del piloto automático
      campo_vision_extra_grados: 22,    // la cámara se abre para dar sensación de velocidad
      radio_arrasa_m: 1.2, color: "#ffffff" }
  }
};
