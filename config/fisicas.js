// Física general. Unidades SI (m, s, kg, N, W·h). Modelo tomado del simulador de espacios confinados (step()).
// Para Unreal: una DataAsset «FFisicaGeneral»; las longitudes se pasan a cm (×100) al cargar.
CONFIG.fisicas = {
  gravedad_m_s2: 9.80665,
  densidad_aire_kg_m3: 1.2,
  paso_fisica_s: 1 / 240,          // paso fijo; se dibuja interpolando entre pasos
  dt_max_cuadro_s: 0.05,           // si un cuadro tarda más, se recorta (evita saltos)
  viento_tubo_m_s: 0.8,            // corriente de aire hacia la entrada del tubo (en contra del avance)
  rafagas: { factor: 0.6, periodo_min_s: 0.6, periodo_max_s: 2.0, suavizado_s: 0.8 },
  pared: {
    distancia_efecto_m: 0.6,       // a menos de esto (desde el borde de la nave) el aire de los rotores rebota
    turbulencia_rad: 0.35,         // sacudida máxima de la inclinación pegado a la pared
    succion_factor: 0.06,          // fracción del empuje con que la pared atrae la nave (Coandă simplificado)
    restitucion: 0.35,             // rebote (0 = se pega, 1 = rebota igual)
    friccion: 0.3,                 // pérdida de velocidad a lo largo de la pared en cada toque
    dano_base_Wh: 2.0,             // batería que cuesta cada toque
    dano_por_m_s_Wh: 1.0,          // más batería según la velocidad de choque (componente hacia la pared)
    raspado_Wh_s: 1.5,             // mientras se mantenga el contacto
    enfriamiento_toque_s: 0.4,     // un roce continuo cuenta como un solo toque
    aviso_pared_m: 0.8             // a menos de esto (desde el borde de la nave) el borde de la pantalla se pone rojo
  }
};
