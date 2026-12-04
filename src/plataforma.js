// Capa de plataforma: avisa a la tienda o portal donde corre el juego (inicio de partida, pausa, logro).
// - Navegador normal o itch.io: no hace nada.
// - CrazyGames: se activa sola en su dominio (o con ?plataforma=crazygames) y carga su SDK v3.
// - Escritorio (Steam con Electron): window.inspectorEscritorio lo expone el envoltorio de escritorio.
window.TH = window.TH || {};
TH.Plataforma = (function () {
  const q = new URLSearchParams(location.search);
  const nombre = q.get("plataforma") || (/crazygames/.test(location.hostname) ? "crazygames" : window.inspectorEscritorio ? "escritorio" : "web");
  let sdk = null, enJuego = false;

  if (nombre === "crazygames") {
    const s = document.createElement("script");
    s.src = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
    s.onload = async () => { try { await window.CrazyGames.SDK.init(); sdk = window.CrazyGames.SDK; } catch (e) { sdk = null; } };
    document.head.appendChild(s);
  }

  function evento(tipo) {
    try {
      if (nombre === "crazygames" && sdk) {
        if (tipo === "inicio" && !enJuego) { sdk.game.gameplayStart(); enJuego = true; }
        if ((tipo === "pausa" || tipo === "fin" || tipo === "logro") && enJuego) { sdk.game.gameplayStop(); enJuego = false; }
        if (tipo === "logro") sdk.game.happytime();
      }
      if (nombre === "escritorio" && window.inspectorEscritorio && window.inspectorEscritorio.evento) window.inspectorEscritorio.evento(tipo);
    } catch (e) { }
  }
  return { nombre, evento };
})();
