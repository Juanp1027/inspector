// Entrada universal: Mando Xbox, Control PlayStation 5 (DualSense) y PlayStation 4 (DualShock 4), mandos genéricos, teclado y ratón.
// - Soporta tanto el mapeo W3C "standard" (Chrome/Edge) como DirectInput crudo para mandos Sony (054c / DualSense / Wireless Controller).
// - Detecta automáticamente si el control es PlayStation (PS5/PS4) o Xbox para mostrar los iconos reales (✕ ○ □ △ L1 R1 L2 R2 vs A B X Y LB RB LT RT),
//   y permite alternar el perfil visual si alguien usa DS4Windows o Steam Input.
TH.Entrada = (function () {
  const C = CONFIG.controles, teclas = {}, flancosTec = new Set(), raton = { dx: 0, dy: 0, b: {} };
  let prevPad = [], modoActivo = "teclado", perfilForzado = ""; // "", "ps5", "xbox"
  // Pantalla táctil (celular/tableta): src/tactil.js escribe aquí sus joysticks y botones
  const tactil = { mx: 0, my: 0, ax: 0, ay: 0, vert: 0, disparar: false, escanear: false, ev: new Set() };
  let tToque = -1e9;
  addEventListener("touchstart", () => { tToque = performance.now(); modoActivo = "tactil"; }, { passive: true, capture: true });
  const esToqueReciente = () => performance.now() - tToque < 1200;

  try { perfilForzado = localStorage.getItem("th_pad_perfil") || ""; } catch (e) { }

  addEventListener("keydown", e => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (!teclas[e.code]) flancosTec.add(e.code);
    teclas[e.code] = true; modoActivo = "teclado";
  });
  addEventListener("keyup", e => { teclas[e.code] = false; });
  addEventListener("blur", () => { for (const k in teclas) teclas[k] = false; raton.b = {}; });
  addEventListener("mousemove", e => {
    if (document.pointerLockElement) { raton.dx += e.movementX; raton.dy += e.movementY; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) modoActivo = "teclado"; }
  });
  addEventListener("mousedown", e => { if (esToqueReciente()) return; modoActivo = "teclado"; if (document.pointerLockElement) { raton.b[e.button] = true; if (e.button === 1) e.preventDefault(); } });
  addEventListener("mouseup", e => { raton.b[e.button] = false; });
  addEventListener("contextmenu", e => { if (document.pointerLockElement) e.preventDefault(); });

  // Radios de dron/aeromodelismo (FrSky, RadioMaster, Jumper…): el navegador las ve como «mando», pero su acelerador
  // reposa en un extremo y el juego creía que el stick estaba empujado (cambiaba de mundo solo). Se ignoran.
  const NO_MANDO = /frsky|taranis|radiomaster|jumper|edgetx|opentx|betaflight|tx16|tx12|zorro|boxer|t-?lite|flysky|spektrum|rc/i;
  // Además, un dispositivo no estándar con un eje quieto en un extremo desde que se conectó no se usa hasta que
  // ese eje se mueva (evita que cualquier joystick raro mueva los menús por su cuenta).
  const reposo = {};
  function confiable(p) {
    if (NO_MANDO.test(p.id || "")) return false;
    if (p.mapping === "standard") return true;
    const r = reposo[p.index] || (reposo[p.index] = { ax: p.axes.slice(), ok: false });
    if (!r.ok) {
      const extremo = r.ax.some(v => Math.abs(v) > 0.9);
      const movido = p.axes.some((v, i) => Math.abs(v - r.ax[i]) > 0.3) || p.buttons.some(b => b.pressed);
      r.ok = !extremo || movido;
    }
    return r.ok;
  }
  function pad() {
    try {
      const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected && p.axes.length >= 2 && confiable(p));
      return pads.find(p => p.mapping === "standard") || pads[0] || null;
    } catch (e) { }
    return null;
  }

  function esSony(id) {
    return /054c|0ce6|0df2|09cc|05c4|dualsense|dualshock|playstation|ps5|ps4|wireless controller/i.test(id || "");
  }

  function tipoMando() {
    if (perfilForzado === "ps5" || perfilForzado === "xbox") return perfilForzado;
    const p = pad();
    if (p && esSony(p.id)) return "ps5";
    return "xbox";
  }

  function ciclarPerfilMando() {
    if (!perfilForzado) perfilForzado = tipoMando() === "ps5" ? "xbox" : "ps5";
    else if (perfilForzado === "ps5") perfilForzado = "xbox";
    else perfilForzado = "";
    try { localStorage.setItem("th_pad_perfil", perfilForzado); } catch (e) { }
    modoActivo = "pad";
    return tipoMando();
  }

  // Etiquetas de botones adaptadas dinámicamente a PS5 DualSense o Xbox
  function etiquetas() {
    if (modoActivo === "tactil") {
      return {
        familia: "tactil", nombreDispositivo: "PANTALLA TÁCTIL",
        apuntar: ["MIRA", "KEY"], disparar: ["FUEGO", "KEY"],
        misil: ["MSL", "KEY"], escudo: ["ESC", "KEY"], sobre: ["×2", "KEY"], hiper: ["HIP", "KEY"],
        aceptar: ["TOCA", "KEY"], volver: ["✕", "KEY"], camara: ["CAM", "KEY"], ayuda: ["?", "KEY"]
      };
    }
    if (modoActivo !== "pad") {
      const K = C.teclado, limp = k => k.replace(/^Key/, "");
      return {
        familia: "teclado", nombreDispositivo: "TECLADO + RATÓN",
        apuntar: ["CLIC DER", "KEY"], disparar: ["CLIC IZQ", "KEY"],
        misil: [limp(K.misil_guiado), "KEY"], escudo: [limp(K.escudo), "KEY"],
        sobre: [limp(K.sobrecarga), "KEY"], hiper: [limp(K.hipervelocidad), "KEY"],
        aceptar: ["ENTER", "KEY"], volver: ["ESC", "KEY"], camara: [limp(K.camara), "KEY"], ayuda: ["?", "KEY"]
      };
    }
    if (tipoMando() === "ps5") {
      return {
        familia: "ps5", nombreDispositivo: "DUALSENSE PS5",
        apuntar: ["L2", "PS_TRIG"], disparar: ["R2", "PS_TRIG"],
        misil: ["✕", "PS_X"], escudo: ["L1", "PS_BUMP"],
        sobre: ["R1", "PS_BUMP"], hiper: ["○", "PS_O"],
        aceptar: ["✕", "PS_X"], volver: ["○", "PS_O"], camara: ["△", "PS_T"], ayuda: ["□", "PS_S"]
      };
    }
    return {
      familia: "xbox", nombreDispositivo: "MANDO XBOX",
      apuntar: ["LT", "TRIGGER"], disparar: ["RT", "TRIGGER"],
      misil: ["A", "XBOX_A"], escudo: ["LB", "BUMPER"],
      sobre: ["RB", "BUMPER"], hiper: ["B", "XBOX_B"],
      aceptar: ["A", "XBOX_A"], volver: ["B", "XBOX_B"], camara: ["Y", "XBOX_Y"], ayuda: ["X", "XBOX_X"]
    };
  }

  function stick(x, y, dz) {
    const m = Math.hypot(x, y); if (m < dz) return [0, 0];
    const k = Math.min(1, (m - dz) / (1 - dz)) / m; return [x * k, y * k];
  }
  const expo = (x, e) => x * (1 - e) + e * x * x * x;

  function vibrar(fuerte, debil, ms) {
    const p = pad();
    if (!p || modoActivo !== "pad") return;
    try {
      const va = p.vibrationActuator || (p.hapticActuators && p.hapticActuators[0]);
      if (va && va.playEffect) va.playEffect("dual-rumble", { startDelay: 0, duration: ms || 90, strongMagnitude: TH.clamp(fuerte || 0, 0, 1), weakMagnitude: TH.clamp(debil || 0, 0, 1) });
      else if (va && va.pulse) va.pulse(TH.clamp(Math.max(fuerte || 0, debil || 0), 0, 1), ms || 90);
    } catch (e) { }
  }

  // Normaliza un mando Sony DirectInput crudo (mapping === "") al estándar W3C de 16 botones y 4 ejes
  function normalizarPad(p, G) {
    const crudoSony = p.mapping !== "standard" && esSony(p.id);
    const btnRaw = i => p.buttons[i] || { pressed: false, value: 0 };
    const valRaw = i => Math.max(btnRaw(i).value || 0, btnRaw(i).pressed ? 1 : 0);

    if (!crudoSony) {
      return {
        lx: p.axes[G.ejes.mover_x] || 0,
        ly: p.axes[G.ejes.mover_y] || 0,
        rx: p.axes[G.ejes.apuntar_x] || 0,
        ry: p.axes[G.ejes.apuntar_y] || 0,
        val: valRaw,
        len: p.buttons.length
      };
    }

    // En DirectInput crudo de DualSense / DualShock 4:
    // Botones: 0=□, 1=✕, 2=○, 3=△, 4=L1, 5=R1, 6=L2, 7=R2, 8=Create/Share, 9=Options
    // Ejes: 0=LX, 1=LY, 2=RX, 5=RY (3 y 4 son L2/R2 analógicos de -1 a +1), eje 9 = POV Hat D-pad
    const mapSony = { 0: 1, 1: 2, 2: 0, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9 };
    let dUp = 0, dDown = 0, dLeft = 0, dRight = 0;
    const hat = p.axes.length > 9 ? p.axes[9] : 2;
    if (hat >= -1.05 && hat <= 1.05) {
      // Codificación estándar DirectInput POV Hat (-1 = arriba, -0.43 = derecha, 0.14 = abajo, 0.71 = izquierda)
      const deg = Math.round((hat + 1) * 7 / 2) * 45;
      if (deg === 0 || deg === 45 || deg === 315) dUp = 1;
      if (deg >= 45 && deg <= 135) dRight = 1;
      if (deg >= 135 && deg <= 225) dDown = 1;
      if (deg >= 225 && deg <= 315) dLeft = 1;
    }
    const l2Axis = p.axes.length > 3 ? (p.axes[3] + 1) * 0.5 : 0;
    const r2Axis = p.axes.length > 4 ? (p.axes[4] + 1) * 0.5 : 0;

    return {
      lx: p.axes[0] || 0,
      ly: p.axes[1] || 0,
      rx: p.axes[2] || 0,
      ry: (p.axes.length > 5 ? p.axes[5] : p.axes[3]) || 0,
      len: 16,
      val: idx => {
        if (idx === 12) return dUp || valRaw(12);
        if (idx === 13) return dDown || valRaw(13);
        if (idx === 14) return dLeft || valRaw(14);
        if (idx === 15) return dRight || valRaw(15);
        if (idx === 6) return Math.max(valRaw(6), l2Axis > 0.15 ? l2Axis : 0);
        if (idx === 7) return Math.max(valRaw(7), r2Axis > 0.15 ? r2Axis : 0);
        return valRaw(mapSony[idx] !== undefined ? mapSony[idx] : idx);
      }
    };
  }

  function leer() {
    const G = C.gamepad, K = C.teclado;
    const out = { mx: 0, my: 0, vert: 0, ax: 0, ay: 0, navX: 0, navY: 0, rdx: 0, rdy: 0, escanear: false, disparar: false, ev: new Set(), pad: false, padId: "", tipoPad: tipoMando(), modo: modoActivo };
    const p = pad();
    if (p) {
      out.pad = true; out.padId = p.id;
      const np = normalizarPad(p, G);
      const [lx, ly] = stick(np.lx, np.ly, G.zona_muerta);
      const [rx, ry] = stick(np.rx, np.ry, G.zona_muerta);
      out.mx = expo(lx, G.expo_movimiento); out.my = expo(-ly, G.expo_movimiento);
      out.ax = rx; out.ay = (G.invertir_apuntar_y ? 1 : -1) * ry;

      out.vert = np.val(G.botones.subir) - np.val(G.botones.bajar);
      out.escanear = np.val(G.botones.escanear) > G.umbral_gatillo;
      out.disparar = np.val(G.botones.disparar) > G.umbral_gatillo;

      const ahora = [];
      let usoPad = Math.hypot(lx, ly) > 0.08 || Math.hypot(rx, ry) > 0.08 || out.escanear || out.disparar;
      for (let i = 0; i < Math.max(16, np.len); i++) {
        ahora[i] = np.val(i) > 0.45;
        if (ahora[i]) usoPad = true;
      }
      for (const nom in G.botones) {
        const i = G.botones[nom];
        if (ahora[i] && !prevPad[i]) out.ev.add(nom);
      }
      prevPad = ahora;

      const dxBtn = (ahora[G.botones.derecha] ? 1 : 0) - (ahora[G.botones.izquierda] ? 1 : 0);
      const dyBtn = (ahora[G.botones.abajo] ? 1 : 0) - (ahora[G.botones.arriba] ? 1 : 0);
      const dxHat = (p.mapping !== "standard" && !esSony(p.id) && p.axes.length >= 8 && Math.abs(p.axes[6]) > 0.5) ? Math.sign(p.axes[6]) : 0;
      const dyHat = (p.mapping !== "standard" && !esSony(p.id) && p.axes.length >= 8 && Math.abs(p.axes[7]) > 0.5) ? Math.sign(p.axes[7]) : 0;
      out.navX = dxBtn || dxHat || (Math.abs(lx) > 0.55 ? Math.sign(lx) : 0);
      out.navY = dyBtn || dyHat || (Math.abs(ly) > 0.55 ? Math.sign(ly) : 0);
      if (dxHat || dyHat) usoPad = true;
      if (usoPad) modoActivo = "pad";
      out.tipoPad = tipoMando();
    } else {
      prevPad = [];
    }

    const t = c => !!teclas[c];
    const kx = (t(K.derecha) ? 1 : 0) - (t(K.izquierda) ? 1 : 0), ky = (t(K.adelante) ? 1 : 0) - (t(K.atras) ? 1 : 0);
    const kv = (t(K.subir) ? 1 : 0) - (t(K.bajar) || t("ShiftRight") ? 1 : 0);
    if (kx) out.mx = kx; if (ky) out.my = ky; if (kv) out.vert = kv;
    const kax = (t(K.apuntar_derecha) ? 1 : 0) - (t(K.apuntar_izquierda) ? 1 : 0), kay = (t(K.apuntar_arriba) ? 1 : 0) - (t(K.apuntar_abajo) ? 1 : 0);
    if (kax) out.ax = kax * K.factor_apuntado; if (kay) out.ay = kay * K.factor_apuntado;
    if (t(K.escanear) || raton.b[C.raton.boton_escanear]) out.escanear = true;
    if (t(K.disparar) || raton.b[C.raton.boton_disparar]) out.disparar = true;
    out.rdx = raton.dx; out.rdy = raton.dy; raton.dx = raton.dy = 0;

    const mapaTec = {
      camara: K.camara, pausa: K.pausa, reiniciar: K.reiniciar, sonido: K.sonido,
      misil_guiado: K.misil_guiado, misil_racimo: K.misil_racimo, escudo: K.escudo, sobrecarga: K.sobrecarga, hipervelocidad: K.hipervelocidad
    };
    if (raton.b[C.raton.boton_misil] && !raton.prevMisil) out.ev.add("misil_guiado");
    raton.prevMisil = !!raton.b[C.raton.boton_misil];
    for (const nom in mapaTec) if (flancosTec.has(mapaTec[nom])) out.ev.add(nom);

    if (flancosTec.has("ArrowUp") || flancosTec.has("KeyW")) out.ev.add("arriba");
    if (flancosTec.has("ArrowDown") || flancosTec.has("KeyS")) out.ev.add("abajo");
    if (flancosTec.has("ArrowLeft") || flancosTec.has("KeyA")) out.ev.add("izquierda");
    if (flancosTec.has("ArrowRight") || flancosTec.has("KeyD")) out.ev.add("derecha");
    if (flancosTec.has("Enter") || flancosTec.has("Space")) out.ev.add("aceptar");
    if (flancosTec.has("Backspace")) out.ev.add("volver");
    if (!out.navX) out.navX = (t("ArrowRight") || t("KeyD") ? 1 : 0) - (t("ArrowLeft") || t("KeyA") ? 1 : 0);
    if (!out.navY) out.navY = (t("ArrowDown") || t("KeyS") ? 1 : 0) - (t("ArrowUp") || t("KeyW") ? 1 : 0);

    // Pantalla táctil: suma joysticks y botones virtuales
    if (tactil.mx || tactil.my) { out.mx = tactil.mx; out.my = tactil.my; }
    if (tactil.ax || tactil.ay) { out.ax = tactil.ax; out.ay = tactil.ay; }
    if (tactil.vert) out.vert = tactil.vert;
    if (tactil.disparar) out.disparar = true;
    if (tactil.escanear) out.escanear = true;
    tactil.ev.forEach(e => out.ev.add(e)); tactil.ev.clear();

    flancosTec.clear();
    out.modo = modoActivo;
    return out;
  }

  function soltarRaton() { raton.b = {}; }
  return { leer, pad, soltarRaton, tactil, esToqueReciente, vibrar, modo: () => modoActivo, tipoMando, ciclarPerfilMando, etiquetas };
})();
