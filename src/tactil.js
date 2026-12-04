// Controles táctiles para celular y tableta (aparecen solo al jugar con el dedo).
// - Mitad izquierda: joystick flotante para avanzar y moverse (donde pongas el pulgar).
// - Mitad derecha: joystick flotante para la cámara y la mira.
// - Botones: ▲ / ▼ altura, FUEGO (mantener), MIRA (mantener), MISIL, ESCUDO, ×2, HIPER, pausa y cámara.
// Escribe en TH.Entrada.tactil; entrada.js lo mezcla con mando y teclado.
TH.Tactil = (function () {
  const T = TH.Entrada.tactil;
  const esTactil = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
  const RADIO_PX = 58;

  const raiz = document.createElement("div");
  raiz.id = "tactil"; raiz.className = "tc"; raiz.hidden = true;
  raiz.innerHTML = `
    <div class="tc-zona tc-izq" data-stick="mov"></div>
    <div class="tc-zona tc-der" data-stick="mira"></div>
    <div class="tc-base" id="tcBaseMov"><i></i></div>
    <div class="tc-base" id="tcBaseMira"><i></i></div>
    <div class="tc-ayuda tc-ayuda-izq">MOVER</div>
    <div class="tc-ayuda tc-ayuda-der">CÁMARA · MIRA</div>
    <div class="tc-alt">
      <button type="button" class="tc-btn tc-chico" data-mant="subir">▲</button>
      <button type="button" class="tc-btn tc-chico" data-mant="bajar">▼</button>
    </div>
    <div class="tc-sup">
      <button type="button" class="tc-btn tc-mini" data-ev="camara">CAM</button>
      <button type="button" class="tc-btn tc-mini" data-ev="pausa">❚❚</button>
    </div>
    <div class="tc-poderes">
      <button type="button" class="tc-btn tc-poder c-verde" data-ev="misil_guiado">MISIL</button>
      <button type="button" class="tc-btn tc-poder c-azul" data-ev="escudo">ESCUDO</button>
      <button type="button" class="tc-btn tc-poder c-rosa" data-ev="sobrecarga">×2</button>
      <button type="button" class="tc-btn tc-poder c-gris" data-ev="hipervelocidad">HIPER</button>
    </div>
    <div class="tc-acc">
      <button type="button" class="tc-btn tc-mira" data-mant="mira">MIRA</button>
      <button type="button" class="tc-btn tc-fuego" data-mant="fuego">FUEGO</button>
    </div>
    <div class="tc-girar">Gira el celular para jugar mejor ⟳</div>`;
  document.body.appendChild(raiz);

  // ---- Joysticks flotantes ----
  const sticks = {
    mov: { id: null, ox: 0, oy: 0, base: raiz.querySelector("#tcBaseMov") },
    mira: { id: null, ox: 0, oy: 0, base: raiz.querySelector("#tcBaseMira") }
  };
  function aplicar(nom, dx, dy) {
    const m = Math.hypot(dx, dy), k = m > RADIO_PX ? RADIO_PX / m : 1;
    const x = dx * k / RADIO_PX, y = dy * k / RADIO_PX;
    const st = sticks[nom];
    st.base.firstElementChild.style.transform = `translate(${x * RADIO_PX}px, ${y * RADIO_PX}px)`;
    if (nom === "mov") { T.mx = x; T.my = -y; } else { T.ax = x; T.ay = -y; }
  }
  function soltar(nom) {
    const st = sticks[nom]; st.id = null; st.base.classList.remove("on");
    st.base.firstElementChild.style.transform = "";
    if (nom === "mov") { T.mx = 0; T.my = 0; } else { T.ax = 0; T.ay = 0; }
  }
  raiz.querySelectorAll(".tc-zona").forEach(z => {
    const nom = z.dataset.stick;
    z.addEventListener("pointerdown", e => {
      e.preventDefault();
      const st = sticks[nom]; if (st.id !== null) return;
      st.id = e.pointerId; st.ox = e.clientX; st.oy = e.clientY;
      st.base.style.left = e.clientX + "px"; st.base.style.top = e.clientY + "px"; st.base.classList.add("on");
      try { z.setPointerCapture(e.pointerId); } catch (er) { }
      aplicar(nom, 0, 0);
    });
    z.addEventListener("pointermove", e => {
      const st = sticks[nom]; if (st.id !== e.pointerId) return;
      e.preventDefault(); aplicar(nom, e.clientX - st.ox, e.clientY - st.oy);
    });
    const fin = e => { if (sticks[nom].id === e.pointerId) soltar(nom); };
    z.addEventListener("pointerup", fin); z.addEventListener("pointercancel", fin); z.addEventListener("lostpointercapture", fin);
  });

  // ---- Botones ----
  const mant = { subir: false, bajar: false, mira: false, fuego: false };
  function syncMant() {
    T.vert = (mant.subir ? 1 : 0) - (mant.bajar ? 1 : 0);
    T.disparar = mant.fuego; T.escanear = mant.mira;
  }
  raiz.querySelectorAll(".tc-btn").forEach(b => {
    b.addEventListener("pointerdown", e => {
      e.preventDefault(); e.stopPropagation(); b.classList.add("on");
      try { b.setPointerCapture(e.pointerId); } catch (er) { }
      if (b.dataset.mant) { mant[b.dataset.mant] = true; syncMant(); }
      if (b.dataset.ev) { T.ev.add(b.dataset.ev); if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) { } }
    });
    const fin = () => { b.classList.remove("on"); if (b.dataset.mant) { mant[b.dataset.mant] = false; syncMant(); } };
    b.addEventListener("pointerup", fin); b.addEventListener("pointercancel", fin); b.addEventListener("lostpointercapture", fin);
    b.addEventListener("contextmenu", e => e.preventDefault());
  });

  function soltarTodo() {
    soltar("mov"); soltar("mira");
    for (const k in mant) mant[k] = false; syncMant();
    raiz.querySelectorAll(".tc-btn.on").forEach(b => b.classList.remove("on"));
  }

  // ---- Pantalla completa y horizontal al primer toque (si el navegador lo permite) ----
  function pantallaCompleta() {
    if (!esTactil || document.fullscreenElement) return;
    const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!rq) return;
    try {
      const p = rq.call(el, { navigationUI: "hide" });
      if (p && p.then) p.then(() => { try { screen.orientation.lock("landscape").catch(() => { }); } catch (e) { } }).catch(() => { });
    } catch (e) { }
  }
  addEventListener("touchend", pantallaCompleta, { passive: true });

  // ---- Mostrar solo mientras se juega con el dedo ----
  let visible = false;
  function bucle() {
    const ver = esTactil && TH.Entrada.modo() === "tactil" && TH.Juego && TH.Juego.estado && TH.Juego.estado() === "jugando";
    if (ver !== visible) { visible = ver; raiz.hidden = !ver; document.body.classList.toggle("modo-tactil", ver); if (!ver) soltarTodo(); }
    requestAnimationFrame(bucle);
  }
  requestAnimationFrame(bucle);

  return { esTactil, soltarTodo };
})();
