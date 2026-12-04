// Envoltorio de escritorio (Electron) para vender INSPECTOR en Steam u otras tiendas de PC.
// Carga la misma versión web desde app/ (la arma herramientas/empaquetar.py). F11 = pantalla completa.
const { app, BrowserWindow, Menu } = require("electron");
const path = require("path");

function crear() {
  const v = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540, backgroundColor: "#03070f",
    title: "INSPECTOR", autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false }
  });
  Menu.setApplicationMenu(null);
  // registro para diagnosticar fallos (se ve en la terminal con npm start)
  v.webContents.on("render-process-gone", (e, d) => console.log("[inspector] el juego se cerró:", d.reason, d.exitCode));
  v.webContents.on("did-finish-load", () => console.log("[inspector] juego cargado"));
  v.webContents.on("console-message", (e, nivel, msg) => { if (nivel >= 2) console.log("[inspector] consola:", msg); });
  v.loadFile(path.join(__dirname, "app", "index.html"));
  v.webContents.on("before-input-event", (e, inp) => {
    if (inp.type === "keyDown" && inp.key === "F11") { v.setFullScreen(!v.isFullScreen()); e.preventDefault(); }
  });
}

app.whenReady().then(crear);
app.on("window-all-closed", () => app.quit());
