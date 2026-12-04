// Entrada: gamepad (Gamepad API + vibración háptica), teclado y ratón, con detección automática del último dispositivo usado.
TH.Entrada = (function () {
  const C = CONFIG.controles, teclas = {}, flancosTec = new Set(), raton = { dx: 0, dy: 0, b: {} };
  let prevPad = [], modoActivo = "teclado";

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
  addEventListener("mousedown", e => { modoActivo = "teclado"; if (document.pointerLockElement) { raton.b[e.button] = true; if (e.button === 1) e.preventDefault(); } });
  addEventListener("mouseup", e => { raton.b[e.button] = false; });
  addEventListener("contextmenu", e => { if (document.pointerLockElement) e.preventDefault(); });

  function pad() {
    try { for (const p of (navigator.getGamepads ? navigator.getGamepads() : [])) if (p && p.connected && p.axes.length >= 4) return p; } catch (e) { }
    return null;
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
      const va = p.vibrationActuator;
      if (va && va.playEffect) va.playEffect("dual-rumble", { startDelay: 0, duration: ms || 90, strongMagnitude: TH.clamp(fuerte || 0, 0, 1), weakMagnitude: TH.clamp(debil || 0, 0, 1) });
    } catch (e) { }
  }

  function leer() {
    const G = C.gamepad, K = C.teclado;
    const out = { mx: 0, my: 0, vert: 0, ax: 0, ay: 0, rdx: 0, rdy: 0, escanear: false, disparar: false, ev: new Set(), pad: false, padId: "", modo: modoActivo };
    const p = pad();
    if (p) {
      out.pad = true; out.padId = p.id;
      const [lx, ly] = stick(p.axes[G.ejes.mover_x] || 0, p.axes[G.ejes.mover_y] || 0, G.zona_muerta);
      const [rx, ry] = stick(p.axes[G.ejes.apuntar_x] || 0, p.axes[G.ejes.apuntar_y] || 0, G.zona_muerta);
      out.mx = expo(lx, G.expo_movimiento); out.my = expo(-ly, G.expo_movimiento);
      out.ax = rx; out.ay = (G.invertir_apuntar_y ? 1 : -1) * ry;
      const b = i => p.buttons[i] || { pressed: false, value: 0 }, val = i => Math.max(b(i).value || 0, b(i).pressed ? 1 : 0);
      out.vert = val(G.botones.subir) - val(G.botones.bajar);
      out.escanear = val(G.botones.escanear) > G.umbral_gatillo;
      out.disparar = val(G.botones.disparar) > G.umbral_gatillo;
      let usoPad = Math.hypot(lx, ly) > 0.05 || Math.hypot(rx, ry) > 0.05 || out.escanear || out.disparar || Math.abs(out.vert) > 0.1;
      for (const nom in G.botones) { const i = G.botones[nom], d = val(i) > 0.5; if (d) usoPad = true; if (d && !prevPad[i]) out.ev.add(nom); prevPad[i] = d; }
      if (usoPad) modoActivo = "pad";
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
    if (flancosTec.has("ArrowUp")) out.ev.add("arriba");
    if (flancosTec.has("ArrowDown")) out.ev.add("abajo");
    if (flancosTec.has("ArrowLeft")) out.ev.add("izquierda");
    if (flancosTec.has("ArrowRight")) out.ev.add("derecha");
    if (flancosTec.has("Enter")) out.ev.add("aceptar");
    flancosTec.clear();
    out.modo = modoActivo;
    return out;
  }

  function soltarRaton() { raton.b = {}; }
  return { leer, pad, soltarRaton, vibrar, modo: () => modoActivo };
})();
