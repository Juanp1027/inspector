# INSPECTOR para escritorio (Steam)

Envoltorio con Electron: abre el juego web en una ventana propia, sin navegador.

1. `python ../herramientas/empaquetar.py` (copia el juego a `app/`).
2. `npm install` (una sola vez; descarga Electron, unos 200 MB).
3. `npm start` para probarlo. `npm run build` crea la versión para Windows en `out/`.

Para Steam falta: crear la cuenta Steamworks (US$100), el App ID y conectar `steamworks.js` en `preload.js`
(logros). Lo que se sube a Steam es la carpeta de `out/`.
