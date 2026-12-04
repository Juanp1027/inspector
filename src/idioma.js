// Idiomas: español (base) e inglés. Los textos del juego se escriben en español; TH.t() los traduce.
// - En la interfaz HTML, un observador traduce los textos apenas cambian (no hay que tocar cada línea del juego).
// - En el HUD (canvas), hud.js pasa cada texto por TH.t() antes de dibujarlo.
// Para agregar un texto nuevo: añadir la pareja "español": "inglés" en EN (o una regla si lleva números).
window.TH = window.TH || {};
(function () {
  const EN = {
    // portada y botones
    "TECLADO + RATÓN": "KEYBOARD + MOUSE", "MÚSICA ON": "MUSIC ON", "MÚSICA OFF": "MUSIC OFF",
    "EFECTOS ON": "SFX ON", "EFECTOS OFF": "SFX OFF", "CONTROLES": "CONTROLS", "Controles": "Controls",
    "AJUSTES": "SETTINGS", "⚙ AJUSTES": "⚙ SETTINGS", "MANDO XBOX": "XBOX CONTROLLER", "PANTALLA TÁCTIL": "TOUCHSCREEN", "Ajustes": "Settings", "CERRAR": "CLOSE", "INTERCEPTOR": "INTERCEPTOR",
    "INICIAR MISIÓN": "START MISSION", "CÁMARA: 3ª PERSONA": "CAMERA: 3RD PERSON", "CÁMARA: CABINA FPV": "CAMERA: COCKPIT",
    "Nave anterior": "Previous ship", "Nave siguiente": "Next ship", "Sector anterior": "Previous sector", "Siguiente sector": "Next sector",
    // pausa y fin
    "PAUSA": "PAUSED", "Misión en Pausa": "Mission Paused", "CONTINUAR": "RESUME", "SECTOR:": "SECTOR:",
    "REINICIAR SECTOR": "RESTART SECTOR", "VER CONTROLES": "CONTROLS", "SALIR AL HANGAR": "BACK TO HANGAR",
    "SECTOR COMPLETADO": "SECTOR COMPLETE", "COMPLETADO": "COMPLETE", "Siguiente sector": "Next sector", "REPETIR": "RETRY",
    "HANGAR": "HANGAR", "Jugar de nuevo": "Play again", "AERONAVE FUERA DE COMBATE": "SHIP DESTROYED", "ENERGÍA AGOTADA": "OUT OF ENERGY",
    "Esquiva los picados y disparos enemigos, usa el Modo Ala para ahorrar energía y cruza los portales cian.":
      "Dodge enemy dives and fire, use Wing Mode to save energy and fly through the cyan portals.",
    // controles y guía
    "Apuntar": "Aim", "APUNTAR": "AIM", "Disparar": "Fire", "DISPARAR": "FIRE", "Misil": "Missile", "MISIL": "MISSILE",
    "Misil Guiado": "Guided Missile", "Escudo": "Shield", "ESCUDO": "SHIELD", "Ataque ×2": "Attack ×2", "ATAQUE ×2": "ATTACK ×2",
    "Hiper-Turbo": "Hyper-Boost", "HIPER-TURBO": "HYPER-BOOST", "HIPER": "HYPER", "MANTENER": "HOLD", "LISTO": "READY",
    "CLIC DER": "R-CLICK", "CLIC IZQ": "L-CLICK", "Mover": "Move", "Subir / bajar": "Up / down", "Mirar": "Look",
    "Fijar + disparar": "Lock + fire", "Misil / Hiper-Turbo": "Missile / Hyper-Boost", "Escudo / Ataque ×2": "Shield / Attack ×2",
    "Cámara / pausa": "Camera / pause", "Mando Xbox": "Xbox controller", "Teclado y Ratón": "Keyboard & Mouse",
    "Stick Izquierdo (L)": "Left stick (L)", "Stick Derecho (R)": "Right stick (R)", "Stick Izquierdo": "Left stick", "Stick Derecho": "Right stick",
    "Cruceta ↑ / ↓": "D-pad ↑ / ↓", "L2 (apuntar) + R2 (disparar)": "L2 (aim) + R2 (fire)", "LT (apuntar) + RT (disparar)": "LT (aim) + RT (fire)",
    "✕ (Cruz) / ○ (Círculo)": "✕ (Cross) / ○ (Circle)", "△ (Triángulo) / Options": "△ (Triangle) / Options", "Y / Menú": "Y / Menu",
    "Espacio / Shift": "Space / Shift", "Ratón (capturado)": "Mouse (captured)", "Clic Der + Clic Izq": "R-click + L-click",
    "STICK IZQUIERDO": "LEFT STICK", "STICK DERECHO": "RIGHT STICK", "STICK IZQUIERDO (L)": "LEFT STICK (L)", "STICK DERECHO (R)": "RIGHT STICK (R)",
    "PULGAR IZQUIERDO": "LEFT THUMB", "PULGAR DERECHO": "RIGHT THUMB", "TECLAS W A S D": "W A S D KEYS", "RATÓN · FLECHAS": "MOUSE · ARROWS",
    "ESPACIO · SHIFT": "SPACE · SHIFT", "CRUCETA ↑ ↓": "D-PAD ↑ ↓", "BOTONES ▲ ▼": "BUTTONS ▲ ▼",
    "IZQUIERDA": "LEFT", "DERECHA": "RIGHT", "AVANZAR": "FORWARD", "FRENAR · ATRÁS": "BRAKE · BACK", "SUBIR": "UP", "BAJAR": "DOWN",
    "GIRAR": "TURN", "MIRAR ARRIBA": "LOOK UP", "MIRAR ABAJO": "LOOK DOWN", "ESPACIO": "SPACE",
    "mover la nave": "move the ship", "cámara y mira": "camera & aim", "arrastra en la mitad izquierda": "drag on the left half",
    "arrastra en la mitad derecha": "drag on the right half",
    // HUD y avisos
    "ENERGÍA CASCO": "HULL ENERGY", "+ENERGÍA": "+ENERGY", "BLANCO FIJADO": "TARGET LOCKED", "FIJANDO": "LOCKING",
    "ESCUDO ACTIVO": "SHIELD ON", "ESCUDO BLOQUEÓ IMPACTO": "SHIELD BLOCKED HIT", "¡CONTACTO!": "CONTACT!", "⚠ EN TU COLA": "⚠ ON YOUR SIX",
    "CAÑÓN AL MÁXIMO +500 PTS": "CANNON MAXED +500 PTS", "IMPACTO // CAÑÓN BAJÓ DE NIVEL": "HIT // CANNON DOWNGRADED",
    "GUARDIÁN DESTRUIDO // CRUZA EL PORTAL": "GUARDIAN DOWN // FLY THROUGH THE PORTAL",
    "LÍMITE DEL SECTOR // REGRESANDO AL ÁREA": "SECTOR LIMIT // RETURNING", "SIN MISILES // DERRIBA INVASORES PARA RECARGAR": "NO MISSILES // DESTROY INVADERS TO RELOAD",
    "VISTA 3ª PERSONA": "3RD PERSON VIEW", "VISTA CABINA FPV": "COCKPIT VIEW", "EFECTOS ACTIVADOS": "SFX ON", "EFECTOS APAGADOS": "SFX OFF",
    "LÁSER NV.1": "LASER LV.1", "DOBLE NV.2": "DOUBLE LV.2", "TRIPLE NV.3": "TRIPLE LV.3",
    // rangos y enemigos
    "As Galáctico": "Galactic Ace", "Comandante Estelar": "Star Commander", "Piloto de Élite": "Elite Pilot", "Cadete Espacial": "Space Cadet",
    "Invasor": "Invader", "Artillero": "Gunner", "Caza Sombra": "Shadow Fighter", "Acorazado": "Dreadnought",
    // mundos y naves
    "Marte": "Mars", "Cinturón Estelar": "Star Belt", "Cavernas Abisales": "Abyssal Caverns", "Europa": "Europa", "Titán": "Titan",
    "Ío Volcánico": "Volcanic Io", "Singularidad": "Singularity",
    "Vórtice": "Vortex", "Cóndor": "Condor", "Rayo": "Bolt", "Aguja": "Needle", "Halcón": "Falcon", "Topo": "Mole",
    // ajustes
    "IDIOMA": "LANGUAGE", "ESPAÑOL": "ESPAÑOL", "MÚSICA": "MUSIC", "EFECTOS": "SOUND FX", "CALIDAD": "QUALITY", "ALTA": "HIGH",
    "MEDIA": "MEDIUM", "BAJA": "LOW", "SENSIBILIDAD": "SENSITIVITY", "INVERTIR EJE Y": "INVERT Y AXIS", "SÍ": "YES", "NO": "NO",
    "LISTO ✓": "DONE ✓",
    "LLANURA": "PLAINS", "CAÑÓN": "CANYON", "BOSQUE DE PILARES": "PILLAR FOREST", "CAMPO DE CRISTALES": "CRYSTAL FIELD",
    "GALERÍA": "GALLERY", "GARGANTA": "GORGE", "GRUTA DE CRISTAL": "CRYSTAL GROTTO", "NÚCLEO": "CORE",
    "CAMPO ABIERTO": "OPEN FIELD", "MURO DE ASTEROIDES": "ASTEROID WALL", "CEMENTERIO DE NAVES": "SHIP GRAVEYARD", "HIELO PROFUNDO": "DEEP ICE", "DIFICULTAD": "DIFFICULTY", "FÁCIL": "EASY", "NORMAL": "NORMAL", "DIFÍCIL": "HARD",
    "CRÉDITOS": "CREDITS", "Diseño y desarrollo": "Design & development", "Música y sonido": "Music & sound",
    "Generados por el juego en tiempo real": "Generated by the game in real time", "Motor 3D": "3D engine",
    "three.js r128 · licencia MIT": "three.js r128 · MIT license", "Tipografía": "Typeface",
    "Este juego no recoge datos personales. El progreso y los ajustes se guardan solo en tu equipo.":
      "This game collects no personal data. Progress and settings are stored only on your device.",
    "Versión 0.9 · 2026": "Version 0.9 · 2026", "Misión fallida": "Mission failed"
  };
  // Textos con números o nombres dentro: [expresión, función que arma el inglés]
  const MAY = s => s.toUpperCase();
  const tr = s => t(s);
  const REGLAS = [
    [/^SECTOR (\d+) \/ (\d+)$/, m => `SECTOR ${m[1]} / ${m[2]}`],
    [/^SECTOR (\d+) \/\/ (.+?) \/\/ (.+)$/, m => `SECTOR ${m[1]} // ${trM(m[2])} // ${trM(m[3])}`],
    [/^SECTOR (\d+) COMPLETADO \/\/ (.+)$/, m => `SECTOR ${m[1]} COMPLETE // ${trM(m[2])}`],
    [/^SECTOR (\d+) \/\/ (.+)$/, m => `SECTOR ${m[1]} // ${trM(m[2])}`],
    [/^Sector (\d+) · (.+)$/, m => `Sector ${m[1]} · ${tr(m[2])}`],
    [/^RÉCORD \/\/ (.+) PTS$/, m => `BEST // ${m[1]} PTS`],
    [/^CARGA DE PODER (\d+)%$/, m => `POWER CHARGE ${m[1]}%`],
    [/^CARGA INSUFICIENTE PARA \[(.+?)\] (.+)$/, m => `NOT ENOUGH CHARGE FOR [${m[1]}] ${trM(m[2])}`],
    [/^\[(.+?)\] (.+) LISTO$/, m => `[${m[1]}] ${trM(m[2])} READY`],
    [/^(.+) ACTIVADO$/, m => `${trM(m[1])} ON`],
    [/^(.+) EN CURSO$/, m => `${trM(m[1])} ACTIVE`],
    [/^(.+) CONECTADO$/, m => `${trM(m[1])} CONNECTED`],
    [/^ALERTA \/\/ (.+)$/, m => `ALERT // ${trM(m[1])}`],
    [/^ESCUADRÓN DESTRUIDO \+(\d+)$/, m => `SQUADRON DOWN +${m[1]}`],
    [/^MEJORA DE CAÑÓN \/\/ (.+)$/, m => `CANNON UPGRADE // ${tr(m[1])}`],
    [/^RACHA ×(.+)$/, m => `STREAK ×${m[1]}`],
    [/^RASANTE \+(\d+)$/, m => `LOW PASS +${m[1]}`],
    [/^\+1 MISIL \[(.+)\]$/, m => `+1 MISSILE [${m[1]}]`],
    [/^\/\/ (.+)$/, m => `// ${tr(m[1])}`],
    [/^ZONA (\d) \/\/ (.+)$/, m => `ZONE ${m[1]} // ${trM(m[2])}`],
    [/^🔒 ★ (\d+) \/ (\d+)$/, m => m[0]],
    [/^Invasores abatidos: (\d+) · Impactos recibidos: (\d+)$/, m => `Invaders down: ${m[1]} · Hits taken: ${m[2]}`],
    [/^(\d+(?:[.,]\d+)?)% ?$/, m => m[0]]
  ];
  // Traduce un nombre que viene en mayúsculas (busca su forma normal en el diccionario)
  const MAYUS = {};
  Object.keys(EN).forEach(k => { MAYUS[MAY(k)] = MAY(EN[k]); });
  function trM(s) { return EN[s] || MAYUS[s] || s; }

  let idioma = "es";
  function t(s) {
    if (idioma === "es" || typeof s !== "string" || !s) return s;
    const k = s.trim(); if (!k) return s;
    let r = EN[k] || MAYUS[k];
    if (r === undefined) { for (const [re, f] of REGLAS) { const m = k.match(re); if (m) { r = f(m); break; } } }
    if (r === undefined) return s;
    return s.replace(k, r);
  }

  // Traductor de la interfaz HTML: guarda el original en español de cada texto y lo vuelve a traducir si cambia.
  function traducirNodo(n) {
    if (n.nodeType === 3) {
      const v = n.nodeValue;
      if (n.__tr !== v) { n.__es = v; }
      const nv = idioma === "es" ? n.__es : t(n.__es);
      n.__tr = nv; if (v !== nv) n.nodeValue = nv;
    } else if (n.nodeType === 1) {
      if (n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
      ["aria-label", "title"].forEach(a => {
        if (!n.hasAttribute(a)) return;
        const v = n.getAttribute(a), k = "__es_" + a;
        if (n["__tr_" + a] !== v) n[k] = v;
        const nv = idioma === "es" ? n[k] : t(n[k]); n["__tr_" + a] = nv; if (v !== nv) n.setAttribute(a, nv);
      });
      n.childNodes.forEach(traducirNodo);
    }
  }
  let obs = null;
  function observar() {
    if (obs || !document.body) return;
    obs = new MutationObserver(lista => {
      obs.disconnect();
      lista.forEach(m => { if (m.type === "characterData") traducirNodo(m.target); else m.addedNodes.forEach(traducirNodo); });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    traducirNodo(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function fijar(id) {
    idioma = id === "en" ? "en" : "es";
    document.documentElement.lang = idioma;
    if (obs) { obs.disconnect(); obs = null; }
    observar();
  }
  TH.t = t;
  TH.Idioma = { fijar, actual: () => idioma, observar };
})();
