// Controles. Gamepad con el mapeo estándar del navegador (Xbox: ejes 0-1 stick izquierdo, 2-3 derecho;
// botones 6 LT, 7 RT, 4 LB, 5 RB, 3 Y, 9 Menú, 8 Vista, 0 A, 1 B, 12-15 cruceta). Teclas con KeyboardEvent.code.
// Para Unreal: pasa a Enhanced Input (un Input Action por cada entrada de «botones» y «teclado»).
CONFIG.controles = {
  gamepad: {
    zona_muerta: 0.12,              // 0 a 1, radial en cada stick
    expo_movimiento: 0.25,          // 0 = lineal; más alto = más suave cerca del centro
    umbral_gatillo: 0.25,           // 0 a 1
    invertir_apuntar_y: false,
    ejes: { mover_x: 0, mover_y: 1, apuntar_x: 2, apuntar_y: 3 },
    botones: { escanear: 6, disparar: 7, escudo: 4, sobrecarga: 5, misil_guiado: 0, misil_racimo: 2, hipervelocidad: 1,
               subir: 12, bajar: 13, camara: 3, pausa: 9, reiniciar: 8,
               aceptar: 0, volver: 1, arriba: 12, abajo: 13, izquierda: 14, derecha: 15 }   // en los menús, A acepta y la cruceta navega
  },
  teclado: {
    adelante: "KeyW", atras: "KeyS", izquierda: "KeyA", derecha: "KeyD", subir: "Space", bajar: "ShiftLeft",
    apuntar_arriba: "ArrowUp", apuntar_abajo: "ArrowDown", apuntar_izquierda: "ArrowLeft", apuntar_derecha: "ArrowRight",
    escanear: "KeyQ", disparar: "KeyE", camara: "KeyV", pausa: "Escape", reiniciar: "KeyR", sonido: "KeyN",
    misil_guiado: "KeyF", misil_racimo: "KeyG", escudo: "KeyZ", sobrecarga: "KeyC", hipervelocidad: "KeyB",
    factor_apuntado: 0.6            // fracción del giro máximo con las flechas
  },
  raton: {
    sensibilidad_grados_px: 0.12,   // grados de mira por píxel movido (con el puntero capturado)
    invertir_y: false,
    boton_disparar: 0,              // 0 izquierdo, 2 derecho
    boton_escanear: 2,
    boton_misil: 1                  // clic central: misil guiado
  },
  mira: { cabeceo_max_grados: 60 }  // cuánto se puede apuntar hacia arriba o abajo
};
