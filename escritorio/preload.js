// Puente seguro entre el juego y el escritorio. Aquí se conectarán los logros de Steam (steamworks.js)
// cuando exista la página en Steam y su App ID.
const { contextBridge } = require("electron");
contextBridge.exposeInMainWorld("inspectorEscritorio", {
  evento: tipo => { /* futuro: logros y estadísticas de Steam */ }
});
