// Ajustes del jugador: idioma, volumen de música y efectos, calidad gráfica, sensibilidad e invertir eje Y.
// Se guardan en el navegador (localStorage) y se aplican al instante. El panel se maneja con ratón, toque o mando:
// arriba/abajo elige la fila, izquierda/derecha cambia el valor, A (o clic) avanza el valor.
window.TH = window.TH || {};
TH.Ajustes = (function () {
  const CLAVE = "th_ajustes";
  const nav = (navigator.language || "es").toLowerCase();
  const DEF = { idioma: nav.startsWith("es") ? "es" : "en", musica: 7, efectos: 7, calidad: "media", sens: 1.0, invY: false, dificultad: "normal" };
  let v = Object.assign({}, DEF);
  try { Object.assign(v, JSON.parse(localStorage.getItem(CLAVE) || "{}")); } catch (e) { }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) { } };

  const CAL = ["baja", "media", "alta"], RATIO = { baja: 0.72, media: 1.0, alta: 1.5 };
  // Dificultad: daño que recibes y cada cuánto disparan los enemigos (más alto = disparan menos seguido)
  const DIF = ["facil", "normal", "dificil"], NOM_DIF = { facil: "FÁCIL", normal: "NORMAL", dificil: "DIFÍCIL" };
  const FACT = { facil: { dano: 0.6, cad: 1.35, puntos: 0.8 }, normal: { dano: 1, cad: 1, puntos: 1 }, dificil: { dano: 1.4, cad: 0.78, puntos: 1.3 } };
  const SENS = [0.5, 0.65, 0.8, 1.0, 1.25, 1.5, 1.75, 2.0];
  let baseSensRaton = null;

  // Filas del panel: id, etiqueta, valor a mostrar, cambio con dirección (-1 / +1)
  const FILAS = [
    ["dificultad", "DIFICULTAD", () => NOM_DIF[v.dificultad] || "NORMAL", d => { v.dificultad = DIF[(DIF.indexOf(v.dificultad) + d + 3) % 3]; }],
    ["idioma", "IDIOMA", () => v.idioma === "es" ? "ESPAÑOL" : "ENGLISH", d => { v.idioma = v.idioma === "es" ? "en" : "es"; }],
    ["musica", "MÚSICA", () => barra(v.musica), d => { v.musica = TH.clamp(v.musica + d, 0, 10); }],
    ["efectos", "EFECTOS", () => barra(v.efectos), d => { v.efectos = TH.clamp(v.efectos + d, 0, 10); }],
    ["calidad", "CALIDAD", () => v.calidad.toUpperCase(), d => { v.calidad = CAL[(CAL.indexOf(v.calidad) + d + 3) % 3]; }],
    ["sens", "SENSIBILIDAD", () => `${Math.round(v.sens * 100)}%`, d => { let i = SENS.indexOf(v.sens); if (i < 0) i = 3; v.sens = SENS[TH.clamp(i + d, 0, SENS.length - 1)]; }],
    ["invY", "INVERTIR EJE Y", () => v.invY ? "SÍ" : "NO", d => { v.invY = !v.invY; }]
  ];
  function barra(n) { return "▮".repeat(n) + "▯".repeat(10 - n); }

  function aplicar() {
    TH.Idioma.fijar(v.idioma);
    if (TH.Sonido && TH.Sonido.volumenes) TH.Sonido.volumenes(v.musica / 7, v.efectos / 7);
    const R = CONFIG.controles.raton;
    if (baseSensRaton === null) baseSensRaton = R.sensibilidad_grados_px;
    R.sensibilidad_grados_px = baseSensRaton * v.sens;
    R.invertir_y = v.invY; CONFIG.controles.gamepad.invertir_apuntar_y = v.invY;
    dispatchEvent(new Event("th-ajustes"));
  }

  function construir() {
    const m = document.getElementById("modalAjustes"); if (!m) return;
    const lista = m.querySelector("#listaAjustes");
    lista.innerHTML = FILAS.map(([id, et]) =>
      `<button type="button" class="am-list-btn aj-fila" data-aj="${id}"><span class="aj-et">${et}</span>` +
      `<span class="aj-val"><i data-d="-1">◄</i> <b></b> <i data-d="1">►</i></span></button>`).join("") +
      `<button type="button" class="am-list-btn" id="btnCreditos">CRÉDITOS</button>` +
      `<button type="button" class="am-list-btn primary" id="btnCerrarAjustes">LISTO ✓</button>`;
    lista.querySelectorAll(".aj-fila").forEach(b => {
      b.onclick = e => { const d = e.target && e.target.dataset && e.target.dataset.d ? +e.target.dataset.d : 1; cambiar(b.dataset.aj, d); };
    });
    pintar();
  }
  function pintar() {
    document.querySelectorAll("#listaAjustes .aj-fila").forEach(b => {
      const f = FILAS.find(x => x[0] === b.dataset.aj); b.querySelector("b").textContent = f[2]();
    });
  }
  function cambiar(id, d) {
    const f = FILAS.find(x => x[0] === id); if (!f) return;
    f[3](d || 1); guardar(); aplicar(); pintar();
    if (TH.Sonido && TH.Sonido.ui) TH.Sonido.ui();
  }

  return { v, dif: () => FACT[v.dificultad] || FACT.normal, aplicar, construir, cambiar, pintar, ratio: () => Math.min(devicePixelRatio || 1, RATIO[v.calidad] || 2) };
})();
