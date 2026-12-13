// Bucle principal de Inspector:
// - Mapa de reflejos metálicos procedural (PMREMGenerator) por mundo para resaltar los mecanismos de titanio y cromo de las aeronaves.
// - Soporte completo para Xbox, PlayStation 5 (DualSense) / PS4 y Teclado, con guía directa de vuelo tipo dron en la portada.
// - Cambio dinámico de atmósfera musical según el mundo elegido, manteniendo la base electrónica de bajos profundos.
(function () {
  const C = CONFIG, D = TH.D, V = THREE.Vector3, $ = id => document.getElementById(id);
  const leerLS = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const guardarLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };

  const LISTA_MUNDOS = Object.keys(C.mundos);
  const LISTA_NAVES = Object.keys(C.naves);

  let renderer, pmrem = null, envRT = null, post, scene, cam, luzFoco, luzPunto, luzCielo, luzSol, fx, luzBorde, luzMotor, kVel = 0;
  let tubo = null, H = null, mod = null, s = null, cn = null, J = null;
  let modHangar = null, hangarYaw = 0.56, hangarPitch = 0.2, hangarZoom = 1.0, arrastrandoHangar = false, prevRX = 0, prevRY = 0;
  let estado = "menu", acc = 0, last = 0, cadT = 0, danoT = 0, hitT = 0, tMenu = 0, alertaT = 0, colaT = 0, tPausa = 0, corredorT = -99;
  let sacudida = 0, hitstopT = 0, cadenaExp = [], humoT = 0, tapA = -9, tapD = -9, escalaAuto = 1.0, fpsLentoT = 0;
  let bloqueado = false, padVisto = false, firmaUI = "", puntosVis = 0, popups = [], mundoPartida = "";

  const sel = {
    nave: leerLS("th_nave", C.nave_inicial || LISTA_NAVES[0]),
    cam: leerLS("th_cam", C.camara.inicial),
    mundo: leerLS("th_mundo", C.mundo_inicial || LISTA_MUNDOS[0]),
    semilla: C.tubo.semilla
  };
  if (!C.naves[sel.nave]) sel.nave = LISTA_NAVES[0];
  if (!C.mundos[sel.mundo]) sel.mundo = LISTA_MUNDOS[0];
  sel.semilla = C.mundos[sel.mundo].semilla_base || C.tubo.semilla;

  const msg = { txt: "", t: 0, col: null }, hudC = $("hud"), hx = hudC.getContext("2d");
  const camEst = { h: [] }, camQ = { c: new V(), nOut: new V(), tan: new V() }, balaQ = { c: new V(), nOut: new V(), tan: new V() };
  const _aim = new V(), _o = new V(), _w = new V(), _t = new V(), _rt = new V(), _pc = new V(), _bv = new V();

  function flash(txt, col, dur) { msg.txt = txt; msg.t = dur || 2.1; msg.col = col || null; }
  function popup3D(pos, txt, col) {
    if (!pos) return;
    if (popups.length > 14) popups.shift();
    popups.push({ p: pos.clone(), txt, col: col || "#00f5d4", t: 1.05, t0: 1.05 });
  }
  function rangoDe(pts) {
    return C.puntaje.rangos.find(r => pts >= r.minimo) || C.puntaje.rangos[C.puntaje.rangos.length - 1];
  }
  function estrellasTxt(n) { return "★".repeat(n) + "☆".repeat(Math.max(0, 3 - n)); }

  // Genera un entorno de reflejos especulares aeroespaciales para que el titanio, el cromo y la cabina brillen con realismo
  function actualizarEntornoReflejos(mu) {
    if (!pmrem) return;
    const AB = mu.abierto;
    const envScene = new THREE.Scene();
    const texEnv = TH.mkTex(256, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, AB ? AB.cielo_cenit : "#0a1628");
      g.addColorStop(0.46, AB ? AB.cielo_horizonte : "#1e4b70");
      g.addColorStop(0.5, "#ffffff"); // línea especular brillante del horizonte para los biseles metálicos
      g.addColorStop(0.56, AB ? (AB.color_suelo_alto || AB.color_roca || "#3a251c") : "#101824");
      g.addColorStop(1, "#05080f");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = mu.color_guia || "#00f5d4";
      c.globalAlpha = 0.55;
      c.fillRect(w * 0.15, h * 0.18, w * 0.18, h * 0.08);
      c.fillStyle = AB ? AB.sol_color : "#ffd6b0";
      c.globalAlpha = 0.85;
      c.beginPath(); c.arc(w * 0.72, h * 0.26, h * 0.12, 0, Math.PI * 2); c.fill();
    });
    const domo = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ map: texEnv, side: THREE.BackSide }));
    envScene.add(domo);
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.03);
    scene.environment = envRT.texture;
    domo.geometry.dispose(); domo.material.dispose(); texEnv.dispose();
  }

  // ---------------- Escena y Renderizador ----------------
  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = C.camara.postproceso ? C.camara.postproceso.exposicion : 1.12;
    $("view").appendChild(renderer.domElement);

    if (THREE.PMREMGenerator) {
      pmrem = new THREE.PMREMGenerator(renderer);
      if (pmrem.compileEquirectangularShader) pmrem.compileEquirectangularShader();
    }

    scene = new THREE.Scene();
    const ap = C.tubo.apariencia;
    scene.background = new THREE.Color();
    scene.fog = new THREE.Fog(0, ap.niebla_cerca_m, ap.niebla_lejos_m);
    luzCielo = new THREE.HemisphereLight(0x9fd8ff, 0x0c1422, 0.55); scene.add(luzCielo);

    luzSol = new THREE.DirectionalLight(0xffffff, 0);
    luzSol.castShadow = true;
    luzSol.shadow.mapSize.set(1024, 1024);
    luzSol.shadow.camera.near = 10; luzSol.shadow.camera.far = 280;
    luzSol.shadow.camera.left = -65; luzSol.shadow.camera.right = 65;
    luzSol.shadow.camera.top = 65; luzSol.shadow.camera.bottom = -65;
    luzSol.shadow.bias = -0.0008; luzSol.shadow.normalBias = 0.02;
    scene.add(luzSol, luzSol.target);

    cam = new THREE.PerspectiveCamera(C.camara.tercera.fov_grados, 1, C.camara.cerca_m, C.camara.lejos_m);
    luzFoco = new THREE.SpotLight(0xeafff9, 3.2, 125, 0.74, 0.55, 1.05); scene.add(luzFoco, luzFoco.target);
    luzPunto = new THREE.PointLight(0x55f2de, 1.2, 16, 1.3); scene.add(luzPunto);
    // Luz de borde (contraluz frío que recorta la silueta) y luz de los motores que tiñe el casco
    luzBorde = new THREE.DirectionalLight(0xbfe6ff, 0); scene.add(luzBorde, luzBorde.target);
    luzMotor = new THREE.PointLight(0xffffff, 0, 2.6, 2); scene.add(luzMotor);
    fx = TH.Efectos.crear(scene);
    post = TH.Post.crear(renderer);
    if (post && post.ok) renderer.toneMapping = THREE.NoToneMapping;

    addEventListener("resize", resize); resize();
    addEventListener("th-ajustes", resize);
    construirMenu();
    try { TH.Ajustes.aplicar(); } catch (e) { console.error(e); } // un fallo de traducción nunca debe trabar el juego
    construirMundo(sel.semilla);
    prepararHangar();
    requestAnimationFrame(() => { const cg = $("carga"); if (cg) { cg.classList.add("fuera"); setTimeout(() => cg.remove(), 700); } });

    const desbloquearAudio = () => { TH.Sonido.init(); };
    addEventListener("pointerdown", desbloquearAudio, { passive: true });
    addEventListener("keydown", desbloquearAudio, { passive: true });

    addEventListener("pointerdown", e => {
      if (estado !== "menu" || e.target.closest("button, .am-stage-card, .am-flight-guide, .am-modal, .am-pad")) return;
      arrastrandoHangar = true; prevRX = e.clientX; prevRY = e.clientY;
    });
    addEventListener("pointermove", e => {
      if (!arrastrandoHangar || estado !== "menu") return;
      hangarYaw -= (e.clientX - prevRX) * 0.007;
      hangarPitch = TH.clamp(hangarPitch + (e.clientY - prevRY) * 0.005, -0.18, 0.65);
      prevRX = e.clientX; prevRY = e.clientY;
    });
    addEventListener("pointerup", () => { arrastrandoHangar = false; });
    addEventListener("wheel", e => {
      if (estado !== "menu" || !$("modalAyuda").hidden) return;
      hangarZoom = TH.clamp(hangarZoom + Math.sign(e.deltaY) * 0.1, 0.62, 1.55);
    }, { passive: true });

    document.addEventListener("pointerlockchange", () => {
      const ahora = !!document.pointerLockElement;
      if (bloqueado && !ahora && estado === "jugando") pausar();
      bloqueado = ahora; if (!ahora) TH.Entrada.soltarRaton();
    });
    renderer.domElement.addEventListener("click", () => { if (estado === "jugando" && !document.pointerLockElement) capturar(); });
    requestAnimationFrame(loop);
  }

  function capturar() { if (estado !== "jugando" || TH.Entrada.esToqueReciente()) return; try { const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
  function resize() {
    const W = innerWidth, Hh = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), rq = TH.Ajustes.ratio() * escalaAuto;
    renderer.setPixelRatio(rq); // calidad gráfica elegida en Ajustes (el HUD siempre a resolución completa)
    renderer.setSize(W, Hh); cam.aspect = W / Hh; cam.updateProjectionMatrix();
    TH.Post.resize(post, W, Hh, rq);
    hudC.width = W * dpr; hudC.height = Hh * dpr; hudC.style.width = W + "px"; hudC.style.height = Hh + "px";
    hx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function construirMundo(semilla) {
    if (tubo && tubo.grupo) TH.liberar(tubo.grupo);
    if (H) TH.liberar(H.grupo);
    const mu = C.mundos[sel.mundo];
    // Física del lugar: gravedad y aire reales (sin aire = vacío)
    const EN = mu.entorno || {};
    TH.Entorno = Object.assign({}, EN, { vacio: !(EN.densidad_aire_kg_m3 > 0.001) && EN.densidad_aire_kg_m3 !== undefined });
    const sem = semilla || mu.semilla_base || C.tubo.semilla;
    sel.semilla = sem;
    TH.Sonido.setTema(mu.musica || "marte_base");
    actualizarEntornoReflejos(mu);

    scene.background.set(mu.color_niebla); scene.fog.color.set(mu.color_niebla);
    const AB = mu.abierto, apT = C.tubo.apariencia;
    scene.fog.near = AB ? AB.niebla_cerca_m : apT.niebla_cerca_m;
    scene.fog.far = AB ? AB.niebla_lejos_m : apT.niebla_lejos_m;
    cam.far = AB ? AB.camara_lejos_m : C.camara.lejos_m; cam.updateProjectionMatrix();
    luzCielo.intensity = AB ? AB.luz_cielo : 0.52;
    luzCielo.color.set(AB ? AB.cielo_horizonte : 0x9fd8ff);
    luzCielo.groundColor.set(AB ? (AB.color_suelo || 0x0c1422) : 0x0c1422);
    luzSol.intensity = AB ? AB.luz_sol : 0;
    luzSol.castShadow = !!AB;
    if (AB) luzSol.color.set(AB.sol_color);
    luzFoco.intensity = AB ? AB.foco_nave : 3.2;
    luzPunto.intensity = AB ? 0.55 : 1.1;
    tubo = TH.Tubo.generar(C.tubo, sem, mu);
    tubo.semilla = sem;
    TH.Tubo.construirMallas(tubo, scene);
    H = TH.Hallazgos.generar(tubo, C.hallazgos, sem * 7 + 13, scene);
    camEst.h = [];
  }

  function prepararHangar() {
    if (modHangar) { TH.liberar(modHangar.raiz); modHangar = null; }
    if (estado !== "menu") return;
    modHangar = TH.Nave.crearModelo(C.naves[sel.nave]);
    scene.add(modHangar.raiz);
  }

  function prepararNave() {
    if (modHangar) { TH.liberar(modHangar.raiz); modHangar = null; }
    if (mod) { TH.Nave.liberarEstelas(mod); TH.liberar(mod.raiz); }
    cn = C.naves[sel.nave]; mod = TH.Nave.crearModelo(cn); scene.add(mod.raiz); TH.Nave.crearEstelas(mod, scene);
    mod.escudo = new THREE.Mesh(
      new THREE.IcosahedronGeometry(cn.radio_choque_m * 1.28, 1),
      new THREE.MeshBasicMaterial({ color: C.armas.poderes.escudo.color, wireframe: true, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mod.escudo.visible = false; mod.raiz.add(mod.escudo);
  }

  function ganar(pts) {
    J.puntos += pts; if (pts <= 0) return;
    const AR = C.armas, et = TH.Entrada.etiquetas();
    const mg = AR.misiles.guiado;
    J.acumMisil += pts;
    while (J.acumMisil >= mg.puntos_por_recarga) {
      J.acumMisil -= mg.puntos_por_recarga;
      if (J.misiles < mg.maximo) { J.misiles++; flash(`+1 MISIL [${et.misil[0]}]`, mg.color); }
    }
  }

  function elegirBlanco(o, dir, semi, alcance, excluir) {
    let mejor = null, mc = Math.cos(semi * D);
    for (const h of H.lista) {
      if (h.destruido || !h.malla.visible || (excluir && excluir.includes(h))) continue;
      _bv.subVectors(h.centro, o); const d = _bv.length(); if (d > alcance || d < 0.4) continue;
      const c = _bv.dot(dir) / d; if (c < mc) continue;
      if (TH.Tubo.rayo(tubo, o, _bv.divideScalar(d), d, s.est) < d - 1.2) continue;
      mc = c; mejor = h;
    }
    return mejor;
  }

  // ---------------- Progreso: sectores y naves que se desbloquean ----------------
  // Un sector se abre al completar el anterior. Las naves se abren con estrellas acumuladas (C.progreso).
  // Con ?todo=1 en la dirección todo queda abierto (para probar).
  const TODO_ABIERTO = /[?&]todo=1/.test(location.search);
  const estrellasDe = k => +leerLS(`th_stars_${k}`, "0");
  const estrellasTotales = () => LISTA_MUNDOS.reduce((a, k) => a + estrellasDe(k), 0);
  function mundoAbierto(k) {
    const i = LISTA_MUNDOS.indexOf(k);
    return TODO_ABIERTO || i <= 0 || estrellasDe(LISTA_MUNDOS[i - 1]) > 0;
  }
  const estrellasNave = k => (C.progreso && C.progreso.estrellas_nave && C.progreso.estrellas_nave[k]) || 0;
  const naveAbierta = k => TODO_ABIERTO || estrellasTotales() >= estrellasNave(k);

  // Resumen del entorno físico: gravedad en g y si hay aire (hélices) o vacío (propulsores)
  function textoEntorno(en) {
    const E = TH.Entorno || {}, g = (E.gravedad_m_s2 !== undefined ? E.gravedad_m_s2 : 9.81) / 9.80665;
    const gTxt = g < 0.005 ? (en ? "ZERO G" : "GRAVEDAD CERO") : `${g.toFixed(2).replace(".", en ? "." : ",")} G`;
    if (E.vacio) return en ? `VACUUM · ${gTxt} · ION THRUSTERS` : `VACÍO · ${gTxt} · PROPULSORES IÓNICOS`;
    return en ? `ATMOSPHERE · ${gTxt} · ROTORS` : `ATMÓSFERA · ${gTxt} · ROTORES`;
  }
  // Primeras partidas: consejos cortos en pantalla según el control que uses
  function consejos() {
    if (!J) return;
    if (!J.avisoEntorno && J.tiempo >= 2.4) { J.avisoEntorno = true; flash(textoEntorno(TH.Idioma.actual() === "en"), "#8cffc1", 3.2); }
    if (leerLS("th_tutorial", "0") === "1") return;
    const et = TH.Entrada.etiquetas(), en = TH.Idioma.actual() === "en", f = et.familia;
    const mover = f === "teclado" ? "W A S D" : f === "tactil" ? (en ? "LEFT HALF" : "MITAD IZQUIERDA") : (en ? "LEFT STICK" : "STICK IZQUIERDO");
    const L = [
      [5.8, en ? `MOVE: ${mover}` : `MUÉVETE: ${mover}`],
      [9.6, en ? `HOLD [${et.apuntar[0]}] TO LOCK ON` : `MANTÉN [${et.apuntar[0]}] PARA FIJAR BLANCO`],
      [11, en ? `[${et.disparar[0]}] FIRE` : `[${et.disparar[0]}] DISPARA`],
      [17, en ? "FLY THROUGH CYAN PORTALS: ENERGY + SHIELD" : "CRUZA LOS PORTALES CIAN: ENERGÍA Y ESCUDO"],
      [24, en ? `[${et.escudo[0]}] SHIELD · [${et.sobre[0]}] ATTACK ×2 · [${et.hiper[0]}] HYPER` : `[${et.escudo[0]}] ESCUDO · [${et.sobre[0]}] ATAQUE ×2 · [${et.hiper[0]}] HIPER`]
    ];
    J.consejo = J.consejo || 0;
    if (J.consejo < L.length && J.tiempo >= L[J.consejo][0]) { flash(L[J.consejo][1], "#00f5d4", 3.6); J.consejo++; }
  }

  // ---------------- Zonas: aviso al entrar y ambiente que cambia (niebla, luz, música) ----------------
  const _cZ = new THREE.Color(), _cZ2 = new THREE.Color();
  function ambienteZona(dt) {
    if (!tubo || !tubo.mundo || !tubo.mundo.abierto || !s || !s.q) return;
    const mu = tubo.mundo, AB = mu.abierto, L = tubo.L, sp = TH.clamp(s.q.s, 0, L), modo = AB.modo;
    const k = TH.Zonas.indice(sp / L);
    if (J.zona === undefined) J.zona = 0;
    if (k !== J.zona) {
      J.zona = k; TH.Sonido.zona(k); TH.Sonido.mejora();
      flash(`ZONA ${k + 1} // ${TH.Zonas.nombre(modo, k)}`, mu.color_guia, 2.8);
    }
    // mezcla suave del ambiente de las 4 zonas
    let fN = 0, fL = 0; _cZ.setRGB(0, 0, 0);
    for (let z = 0; z < TH.Zonas.N; z++) {
      const w = TH.Zonas.peso(sp, L, z, 80); if (w <= 0) continue;
      const A = TH.Zonas.AMB[z]; fN += w * A.niebla; fL += w * A.luz;
      _cZ2.set(mu.color_niebla);
      if (A.tinte === "oscuro") _cZ2.multiplyScalar(1 - A.k);
      else if (A.tinte === "cristal") _cZ2.lerp(new THREE.Color(AB.color_cristal), A.k);
      else if (A.tinte === "guia") _cZ2.lerp(new THREE.Color(mu.color_guia), A.k * 0.6);
      _cZ.r += _cZ2.r * w; _cZ.g += _cZ2.g * w; _cZ.b += _cZ2.b * w;
    }
    scene.fog.color.copy(_cZ); scene.background.copy(_cZ);
    scene.fog.near = AB.niebla_cerca_m * fN; scene.fog.far = AB.niebla_lejos_m * fN;
    luzSol.intensity = AB.luz_sol * fL; luzCielo.intensity = AB.luz_cielo * (0.4 + 0.6 * fL);
  }

  // ---------------- Partida ----------------
  function nuevaPartida() {
    if (!mundoAbierto(sel.mundo) || !naveAbierta(sel.nave)) { TH.Sonido.init(); TH.Sonido.negado(); if (estado !== "menu") { estado = "menu"; mostrar("menu"); } syncMenu(); return; }
    TH.Sonido.init();
    $("modalAyuda").hidden = true;
    mundoPartida = sel.mundo;
    construirMundo(C.mundos[sel.mundo].semilla_base);
    prepararNave();
    const r = tubo.ramales[0], i0 = Math.round(14 / tubo.ds);
    s = TH.Nave.nuevoEstado(cn, r.pts[i0], Math.atan2(-r.tan[i0].x, -r.tan[i0].z));
    TH.Tubo.consulta(tubo, s.p, s.est, s.q);
    const AR = C.armas, mu = C.mundos[sel.mundo];
    J = {
      puntos: 0, racha: 1, tUltimo: -99, base: 0, centro: 0, maniobras: 0, penal: 0, tiempo: 0,
      disparos: 0, aciertos: 0, toques: 0, eliminados: 0, rasantes: 0, sMax: s.q.s,
      nivelArma: 1, poder: AR.poderes.carga_inicial, misiles: AR.misiles.guiado.inicial, acumMisil: 0, zona: 0
    };
    TH.Sonido.zona(0);
    puntosVis = 0; popups = []; hitT = 0;
    s.escudoT = 0; s.sobreT = 0; s.hiperT = 0; s.blanco = null; s.apuntandoLT = false; corredorT = -99;
    mod.escudo.visible = false;
    TH.Efectos.limpiar(fx); acc = 0; cadT = 0; danoT = 0; sacudida = 0; hitstopT = 0; cadenaExp = []; humoT = 0; tapA = -9; tapD = -9; s.camPos = null; camEst.h = [];
    // Precompilar shaders de explosión antes del primer combate para evitar tirones
    if (fx.bolas && fx.bolas[0]) { fx.bolas[0].m.visible = true; renderer.compile(scene, cam); fx.bolas[0].m.visible = false; }
    estado = "jugando"; mostrar(null); tPausa = performance.now(); TH.Plataforma.evento("inicio");
    flash(`SECTOR 0${mu.nivel} // ${mu.nombre.toUpperCase()}`, mu.color_guia);
  }

  function actualizarBotonMundoPausa() {
    const mu = C.mundos[sel.mundo], et = TH.Entrada.etiquetas();
    $("lblMundoPausa").textContent = sel.mundo !== mundoPartida ? `IR A: ${mu.nombre.toUpperCase()} (${et.aceptar[0]})` : mu.nombre.toUpperCase();
  }

  function pausar() {
    if (estado !== "jugando") return;
    estado = "pausa"; tPausa = performance.now(); TH.Plataforma.evento("pausa");
    const mu = C.mundos[mundoPartida || sel.mundo];
    $("pausaInfo").textContent = `SECTOR 0${mu.nivel} // ${mu.nombre.toUpperCase()} // ${C.naves[sel.nave].nombre.toUpperCase()}`;
    actualizarBotonMundoPausa();
    mostrar("pausa");
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function continuar() {
    $("modalAyuda").hidden = true;
    if (mundoPartida) { sel.mundo = mundoPartida; guardarLS("th_mundo", sel.mundo); TH.Sonido.setTema(C.mundos[sel.mundo].musica); }
    estado = "jugando"; mostrar(null); acc = 0; tPausa = performance.now(); TH.Plataforma.evento("inicio"); capturar();
  }
  function alMenu() {
    $("modalAyuda").hidden = true;
    estado = "menu"; mostrar("menu");
    if (document.pointerLockElement) document.exitPointerLock();
    if (mod) { TH.Nave.liberarEstelas(mod); TH.liberar(mod.raiz); mod = null; }
    s = null; popups = []; TH.Efectos.limpiar(fx);
    construirMundo(C.mundos[sel.mundo].semilla_base); prepararHangar(); syncMenu();
  }

  function jugar(dt, inp) {
    if (inp.ev.has("pausa") && performance.now() - tPausa > 300) { pausar(); return; }
    if (inp.ev.has("reiniciar")) { nuevaPartida(); return; }
    if (inp.ev.has("camara")) {
      sel.cam = sel.cam === "fpv" ? "tercera" : "fpv"; guardarLS("th_cam", sel.cam); s.camPos = null;
      flash(sel.cam === "fpv" ? "VISTA CABINA FPV" : "VISTA 3ª PERSONA");
    }

    // Micro-hitstop cinematográfico al destruir naves pesadas o jefes
    if (hitstopT > 0) { hitstopT = Math.max(0, hitstopT - dt); dt *= 0.14; }

    // Explosiones en cadena (jefes finales al caer)
    for (let i = cadenaExp.length - 1; i >= 0; i--) {
      const ce = cadenaExp[i]; ce.t -= dt;
      if (ce.t <= 0) {
        TH.Efectos.explosion(fx, ce.p, ce.r, ce.col);
        TH.Sonido.explosion();
        sacudida = Math.min(1.25, sacudida + 0.55);
        cadenaExp.splice(i, 1);
      }
    }

    // Tonel / esquiva rápida (doble toque A o D): impulso lateral + giro 360° + desvía láser enemigo
    s.tonelT = Math.max(0, (s.tonelT || 0) - dt);
    s.tonelCd = Math.max(0, (s.tonelCd || 0) - dt);
    const ahoraS = performance.now() * 0.001;
    let dirTonel = 0;
    if (inp.ev.has("izquierda")) { if (ahoraS - tapA < 0.28) dirTonel = -1; tapA = ahoraS; }
    if (inp.ev.has("derecha")) { if (ahoraS - tapD < 0.28) dirTonel = 1; tapD = ahoraS; }
    if (dirTonel && s.tonelCd <= 0 && s.hiperT <= 0 && s.E > 0) {
      s.tonelT = 0.44; s.tonelDir = dirTonel; s.tonelCd = 0.72;
      s.v.addScaledVector(TH.derecha(s.headYaw, _rt), dirTonel * 13.5);
      TH.Sonido.tonel(); TH.Entrada.vibrar(0.25, 0.4, 80);
      TH.Efectos.chispas(fx, s.p, cn.modelo.color_estela, 16, 5.5, 0.34);
      sacudida = Math.max(sacudida, 0.2);
    }

    const sensApuntando = inp.escanear ? 0.72 : 1.0;
    const ap = cn.apuntado, ex = x => x * (1 - ap.expo) + ap.expo * x * x * x, R = C.controles.raton;
    const sAj = TH.Ajustes.v.sens;
    s.aimYaw -= ex(inp.ax) * ap.giro_max_grados_s * sensApuntando * sAj * D * dt + inp.rdx * R.sensibilidad_grados_px * sensApuntando * D;
    s.aimPitch += ex(inp.ay) * ap.cabeceo_max_grados_s * sensApuntando * sAj * D * dt - inp.rdy * R.sensibilidad_grados_px * sensApuntando * D * (R.invertir_y ? -1 : 1);
    const pm = C.controles.mira.cabeceo_max_grados * D; s.aimPitch = TH.clamp(s.aimPitch, -pm, pm);

    const h = C.fisicas.paso_fisica_s, Pp = C.fisicas.pared, P = C.puntaje, mando = { mx: inp.mx, my: inp.my, vert: inp.vert };
    acc += dt;
    while (acc >= h) {
      acc -= h; s.pp.copy(s.p);
      if (s.hiperT > 0) {
        pasoHiper(h); pasoBalas(h); pasoMisiles(h);
        const celH = TH.Hallazgos.recogerCeldas(H, s, cn.radio_choque_m); if (celH) alRecogerCelda(celH);
        avance(P); continue;
      }
      const ct = TH.Nave.paso(s, cn, mando, h, tubo);
      if (tubo.ab) corredor(h);
      if (H.jefe && !H.jefe.destruido && s.q.s > tubo.L - C.tubo.meta_antes_del_final_m - 14) {
        s.v.addScaledVector(s.q.tan, -18 * h);
      }
      if (ct && ct.nuevo) toque(ct.vn, _w.copy(s.p).addScaledVector(s.q.nOut, cn.radio_choque_m));
      const ob = TH.Hallazgos.chocarObstrucciones(H, s, cn.radio_choque_m);
      if (ob) {
        if (ob.rasante) {
          const pts = Math.round(P.bono_vuelo_rasante * multZona());
          J.rasantes++; J.maniobras += pts; ganar(pts); J.poder = Math.min(C.armas.poderes.carga_max, J.poder + 8);
          TH.Sonido.rasante(); TH.Entrada.vibrar(0.15, 0.35, 55);
          popup3D(ob.p, `RASANTE +${pts}`, "#ffe14a");
        } else {
          if (s.toqueCd <= 0) { if (!(s.escudoT > 0)) s.E -= Pp.dano_base_Wh + Pp.dano_por_m_s_Wh * ob.vn; toque(ob.vn, ob.p); }
          s.toqueCd = Pp.enfriamiento_toque_s;
        }
      }
      const cel = TH.Hallazgos.recogerCeldas(H, s, cn.radio_choque_m);
      if (cel) alRecogerCelda(cel);
      pasoBalas(h); pasoMisiles(h);
      avance(P);
    }

    const PO = C.armas.poderes, et = TH.Entrada.etiquetas();
    s.escudoT = Math.max(0, s.escudoT - dt); s.sobreT = Math.max(0, s.sobreT - dt);
    if (s.hiperT > 0) {
      s.hiperT -= dt;
      for (let k = 0; k < 5; k++) {
        const a = Math.random() * 6.28, rr = 0.8 + Math.random() * 1.8;
        _w.copy(s.v).multiplyScalar(0.2 + Math.random() * 0.25).add(s.p).addScaledVector(s.q.lat, Math.cos(a) * rr).addScaledVector(s.q.up, Math.sin(a) * rr);
        TH.Efectos.chispas(fx, _w, k % 2 ? "#ffffff" : "#00f5d4", 1, 0.05, 0.3);
      }
      if (s.hiperT <= 0) { s.hiperT = 0; s.v.setLength(Math.min(s.v.length(), TH.Nave.velMax(cn) * 0.85)); }
    }
    // Los poderes se activan automáticamente al cogerlos flotando en el mapa (sin teclas extra)
    mod.escudo.visible = s.escudoT > 0;
    if (mod.escudo.visible) {
      mod.escudo.rotation.y += dt * 1.8;
      mod.escudo.material.opacity = 0.24 + 0.2 * Math.sin(J.tiempo * 10);
    }

    s.rp.lerpVectors(s.pp, s.p, acc / h);
    J.tiempo += dt; hitT = Math.max(0, hitT - dt); consejos();
    ambienteZona(dt);

    TH.dir(s.aimYaw, s.aimPitch, _aim); _o.copy(s.p).addScaledVector(_aim, 0.4 * cn.modelo.escala);
    const FJ = C.armas.fijacion;
    s.apuntandoLT = !!(inp.escanear && s.E > 0);
    const prevBlanco = s.blanco;
    if (s.apuntandoLT) {
      s.blanco = elegirBlanco(_o, _aim, FJ.semiangulo_apuntar_grados, FJ.alcance_apuntar_m);
      if (s.blanco && s.blanco !== prevBlanco) { TH.Sonido.fijado(2); TH.Entrada.vibrar(0.06, 0.18, 30); }
    } else {
      s.blanco = elegirBlanco(_o, _aim, FJ.semiangulo_libre_grados, FJ.alcance_apuntar_m * 0.85);
    }
    TH.Sonido.escaner(s.apuntandoLT, s.blanco ? 0.8 : 0.2);

    cadT -= dt;
    const sobre = s.sobreT > 0, nvCfg = C.armas.niveles_canon[Math.min(C.armas.niveles_canon.length - 1, J.nivelArma - 1)];
    if (inp.disparar && cadT <= 0 && s.E > 0) {
      const A = cn.arma, col = sobre ? PO.sobrecarga.color : (nvCfg.color || cn.modelo.color_acento);
      const dirBase = (s.blanco && s.apuntandoLT) ? _t.subVectors(s.blanco.centro, _o).normalize() : _aim;
      const baseYaw = Math.atan2(-dirBase.x, -dirBase.z), basePit = Math.asin(TH.clamp(dirBase.y, -1, 1));
      let disparadas = 0;
      for (let q = 0; q < nvCfg.disparos; q++) {
        const b = fx.balas.find(x => !x.vivo); if (!b) break;
        const offAng = nvCfg.disparos > 1 ? (q / (nvCfg.disparos - 1) - 0.5) * nvCfg.apertura_grados * D : 0;
        const dB = TH.dir(baseYaw + offAng, basePit);
        b.vivo = true; b.p.copy(_o).addScaledVector(TH.derecha(s.headYaw, _rt), nvCfg.disparos > 1 ? (q - (nvCfg.disparos - 1) / 2) * 0.22 : 0);
        b.v.copy(dB).multiplyScalar(A.velocidad_proyectil_m_s).add(s.v); b.vida = A.vida_proyectil_s;
        b.dano = A.dano * nvCfg.factor_dano * (sobre ? PO.sobrecarga.factor_dano : 1);
        b.blanco = s.blanco; b.guiadoFuerte = s.apuntandoLT; b.est.h = s.est.h.slice();
        b.m.visible = true; b.m.material.color.set(col); b.gl.material.color.set(col);
        disparadas++;
      }
      if (disparadas) {
        J.disparos++; s.E -= A.energia_disparo_Wh;
        TH.Sonido.disparo(J.nivelArma); TH.Entrada.vibrar(0.04, 0.1, 24);
        TH.Efectos.destello(fx, _o, col, 0.85, 0.075);
        TH.Efectos.chispas(fx, _o, col, 3, 2.8, 0.13, dirBase);
        sacudida = Math.max(sacudida, 0.055);
        cadT = 1 / (A.cadencia_disparos_s * (sobre ? PO.sobrecarga.factor_cadencia : 1));
      }
    }

    if (inp.ev.has("misil_guiado") || inp.ev.has("misil_racimo")) lanzarMisilRapido();

    const evH = TH.Hallazgos.actualizar(H, tubo, J.tiempo, dt, s);
    if (evH.iniciaOleada > 0) { flash("¡CONTACTO!", "#ff4fd8"); TH.Sonido.detectado(); }
    colaT -= dt;
    if (evH.enCola && colaT <= 0) { flash("⚠ EN TU COLA", "#ff3d71"); TH.Sonido.alerta(); colaT = 5; }
    if (evH.golpesPlasma > 0) {
      if (s.escudoT > 0 || s.hiperT > 0) {
        TH.Sonido.impacto(); flash("ESCUDO BLOQUEÓ IMPACTO", PO.escudo.color);
      } else if (s.tonelT > 0) {
        TH.Sonido.impacto(); TH.Efectos.chispas(fx, s.p, "#00f5d4", 20, 7, 0.35);
        popup3D(s.p, "DESVIADO", "#00f5d4");
      } else {
        const dWh = C.hallazgos.disparo_enemigo.dano_Wh * evH.golpesPlasma * TH.Ajustes.dif().dano;
        s.E -= dWh; J.golpe = { t: 1.0, pct: dWh / s.Emax * 100 };
        danoT = Math.min(1, danoT + 0.55); sacudida = Math.min(1.2, sacudida + 0.55); J.toques++;
        if (J.nivelArma > 1) { J.nivelArma--; flash("IMPACTO // CAÑÓN BAJÓ DE NIVEL", "#ff3d71"); }
        TH.Sonido.pared(3); TH.Entrada.vibrar(0.7, 0.85, 130);
      }
    }
    if (evH.energia > 0) {
      const CP = C.hallazgos.capsulas;
      s.E = Math.min(s.Emax, s.E + s.Emax * CP.recarga_bateria_fraccion * evH.energia);
      J.poder = Math.min(PO.carga_max, J.poder + CP.recarga_poder * evH.energia);
      TH.Sonido.celda(); popup3D(s.p, "+ENERGÍA", "#00f5d4");
    }
    if (evH.arma > 0) {
      TH.Sonido.mejora(); TH.Entrada.vibrar(0.3, 0.55, 120);
      if (J.nivelArma < C.armas.niveles_canon.length) {
        J.nivelArma++;
        flash(`MEJORA DE CAÑÓN // ${C.armas.niveles_canon[J.nivelArma - 1].nombre}`, "#ffe14a");
      } else {
        ganar(500); J.poder = Math.min(PO.carga_max, J.poder + 30);
        flash("CAÑÓN AL MÁXIMO +500 PTS", "#ffe14a");
      }
    }

    if (evH.poderesRecogidos && evH.poderesRecogidos.length) {
      evH.poderesRecogidos.forEach(po => {
        TH.Efectos.chispas(fx, po.p, po.col, 24, 9, 0.5);
        TH.Entrada.vibrar(0.35, 0.6, 130);
        if (po.tipo === "escudo") {
          s.escudoT = Math.max(s.escudoT, PO.escudo.duracion_s);
          TH.Sonido.escudo(); flash("ESCUDO ACTIVADO", PO.escudo.color); popup3D(po.p, "ESCUDO", PO.escudo.color);
        } else if (po.tipo === "sobrecarga") {
          s.sobreT = Math.max(s.sobreT, PO.sobrecarga.duracion_s);
          TH.Sonido.sobrecarga(); flash("ATAQUE ×2 ACTIVADO", PO.sobrecarga.color); popup3D(po.p, "ATAQUE ×2", PO.sobrecarga.color);
        } else if (po.tipo === "hipervelocidad") {
          s.hiperT = Math.max(s.hiperT, PO.hipervelocidad.duracion_s);
          TH.Sonido.hiper(); flash("HIPER-TURBO ACTIVADO", PO.hipervelocidad.color); popup3D(po.p, "HIPER-TURBO", PO.hipervelocidad.color);
        } else if (po.tipo === "reparar") {
          s.E = Math.min(s.Emax, s.E + s.Emax * 0.35);
          TH.Sonido.celda(); flash("CASCO REPARADO +35%", po.col); popup3D(po.p, "+35% CASCO", po.col);
        } else if (po.tipo === "misiles") {
          const mc = C.armas.misiles.guiado;
          J.misiles = Math.min(mc.maximo, J.misiles + 2);
          TH.Sonido.mejora(); flash("MISILES +2", mc.color); popup3D(po.p, "+2 MISILES", mc.color);
        } else if (po.tipo === "arma") {
          TH.Sonido.mejora();
          if (J.nivelArma < C.armas.niveles_canon.length) {
            J.nivelArma++;
            flash(`CAÑÓN MEJORADO // ${C.armas.niveles_canon[J.nivelArma - 1].nombre}`, "#ffe14a");
            popup3D(po.p, C.armas.niveles_canon[J.nivelArma - 1].nombre, "#ffe14a");
          } else {
            ganar(500); J.misiles = Math.min(C.armas.misiles.guiado.maximo, J.misiles + 1);
            flash("CAÑÓN AL MÁXIMO +500 PTS", "#ffe14a"); popup3D(po.p, "+500 PTS", "#ffe14a");
          }
        }
      });
    }

    if (evH.jefeFase2) {
      TH.Sonido.alerta(); TH.Efectos.onda(fx, evH.jefeFase2.p, s.q.tan, evH.jefeFase2.col, 14, 0.7);
      flash(`FASE 2 // ${evH.jefeFase2.nombre.toUpperCase()} EN SOBRECARGA`, evH.jefeFase2.col);
    }

    if (tubo.portalMat) tubo.portalMat.color.setHex((!H.jefe || H.jefe.destruido) ? 0x00f5d4 : 0xff3d71);

    const emp = s.T / (cn.empuje_peso * cn.masa_kg * C.fisicas.gravedad_m_s2) * (TH.Entorno && TH.Entorno.vacio ? 2.2 : 1); // sin gravedad el empuje es menor: se escala para el sonido
    TH.Sonido.rotor(TH.clamp(emp, 0, 1), s.E > 0, cn.sonido, s.w || 0);
    alertaT -= dt;
    if (s.E / s.Emax * 100 < C.sonido.alerta_bateria_porciento && alertaT <= 0) { TH.Sonido.alerta(); alertaT = 1; }
    // Humo y chispas visibles del casco cuando la integridad baja del 35%
    if (s.E > 0 && s.E / s.Emax < 0.35) {
      humoT -= dt;
      if (humoT <= 0) {
        humoT = 0.055;
        _w.copy(s.p).addScaledVector(_aim, -0.35 * cn.modelo.escala);
        TH.Efectos.chispas(fx, _w, Math.random() < 0.55 ? "#ff7828" : "#8894a8", 3, 2.2, 0.42);
      }
    }
    danoT = Math.max(0, danoT - dt * 2.2); msg.t -= dt;
    if (J.golpe) J.golpe.t -= dt;
    popups.forEach(p => { p.t -= dt; }); popups = popups.filter(p => p.t > 0);
    puntosVis += (J.puntos - puntosVis) * Math.min(1, dt * 14);

    if (s.q.k === 0 && s.q.s >= tubo.L - C.tubo.meta_antes_del_final_m && (!H.jefe || H.jefe.destruido)) terminar(true);
    else if (s.E <= 0) terminar(false, "ENERGÍA AGOTADA", "Esquiva los picados y disparos enemigos, usa el Modo Ala para ahorrar energía y cruza los portales cian.");
  }

  function multZona() { return (s && s.q && s.q.k > 0) ? C.puntaje.multiplicador_ruta_critica : 1; }

  function alRecogerCelda(cel) {
    const CE = C.tubo.celdas, P = C.puntaje;
    s.E = Math.min(s.Emax, s.E + s.Emax * CE.recarga_bateria_fraccion);
    J.poder = Math.min(C.armas.poderes.carga_max, J.poder + CE.recarga_poder);
    s.v.addScaledVector(cel.tan, CE.impulso_m_s);
    const pts = Math.round(P.bono_celda_energia * multZona());
    J.maniobras += pts; ganar(pts);
    TH.Efectos.onda(fx, cel.p, cel.tan, "#00f5d4", CE.radio_m * 2.2, 0.42);
    TH.Efectos.chispas(fx, cel.p, "#ffe14a", 34, 4, 0.6);
    TH.Sonido.celda(); TH.Entrada.vibrar(0.25, 0.5, 100);
    // Recompensa: el portal enciende el escudo (sin gastar carga de poder)
    // ...pero no siempre: solo si pasó un buen rato desde el último escudo regalado (si no, es muy fácil)
    const PE = C.armas.poderes.escudo;
    if (J.tiempo - (J.escudoPortalT ?? -999) >= (CE.escudo_cada_s || 40)) {
      J.escudoPortalT = J.tiempo;
      s.escudoT = Math.max(s.escudoT, CE.escudo_s || PE.duracion_s);
      TH.Sonido.escudo();
      popup3D(cel.p, "ESCUDO", PE.color);
    }
  }

  function corredor(h) {
    const AB = tubo.ab.cfg, q = s.q, fuera = q.d - AB.corredor_m;
    if (fuera <= 0) return;
    _t.subVectors(q.c, s.p).divideScalar(q.d || 1);
    s.v.addScaledVector(_t, AB.fuerza_corredor_1_s2 * fuera * h);
    const vo = -s.v.dot(_t); if (vo > 0) s.v.addScaledVector(_t, vo * Math.min(1, 2 * h));
    if (J.tiempo - corredorT > 3) { corredorT = J.tiempo; flash("LÍMITE DEL SECTOR // REGRESANDO AL ÁREA", "#ffb347"); }
  }

  function avance(P) {
    const q = s.q;
    if (q.s > J.sMax) {
      const av = q.s - J.sMax; J.sMax = q.s;
      if (av < 1 && q.d / q.rr < P.fraccion_centro) { const pts = av * P.bono_centro_por_m * multZona(); J.centro += pts; ganar(pts); }
    }
  }

  const _hv = new V();
  function pasoHiper(h) {
    const HP = C.armas.poderes.hipervelocidad, q = s.q, r = tubo.ramales[q.k], main = tubo.ramales[0];
    const j = q.i + q.t + HP.anticipacion_m / tubo.ds;
    if (j <= r.n - 1) TH.Tubo.punto(r, j, _hv); else TH.Tubo.punto(main, Math.min(main.n - 1, r.i0 + j), _hv);
    _hv.sub(s.p).normalize();
    s.v.lerp(_t.copy(_hv).multiplyScalar(HP.velocidad_m_s), Math.min(1, h / HP.respuesta_s));
    s.p.addScaledVector(s.v, h);
    _t.copy(s.v).normalize();
    let yaw = Math.atan2(-_t.x, -_t.z); yaw += Math.round((s.aimYaw - yaw) / (2 * Math.PI)) * 2 * Math.PI;
    s.aimYaw = yaw; s.headYaw = yaw; s.aimPitch = Math.asin(TH.clamp(_t.y, -1, 1)); s.yawRate = 0;
    s.up.lerp(_hv.set(0, 1, 0), Math.min(1, h / 0.2)).normalize();
    s.w = 1; s.L = cn.masa_kg * C.fisicas.gravedad_m_s2; s.T = cn.empuje_peso * s.L; s.P = cn.potencia_auxiliar_W;
    TH.Tubo.consulta(tubo, s.p, s.est, s.q);
    const rc = cn.radio_choque_m; if (s.q.clear < rc) s.p.addScaledVector(s.q.nOut, -(rc - s.q.clear));
    for (const hh of H.lista) if (!hh.destruido && hh.malla.visible && !hh.esJefe && hh.centro.distanceTo(s.p) < HP.radio_arrasa_m + hh.rImpacto + rc) acierto(hh, 99, hh.centro);
  }

  function toque(vn, p) {
    if (s.escudoT > 0) {
      TH.Efectos.chispas(fx, p, C.armas.poderes.escudo.color, 30, 2 + vn, 0.45);
      TH.Efectos.onda(fx, p, s.q.nOut, C.armas.poderes.escudo.color, 1.5, 0.3);
      TH.Sonido.impacto(); TH.Entrada.vibrar(0.2, 0.35, 70);
      return;
    }
    const Pp = C.fisicas.pared; J.golpe = { t: 1.1, pct: (Pp.dano_base_Wh + Pp.dano_por_m_s_Wh * vn) / s.Emax * 100 };
    const P = C.puntaje; J.toques++; J.puntos = Math.max(0, J.puntos - P.penalizacion_toque_pared); J.penal += P.penalizacion_toque_pared;
    danoT = Math.min(1, 0.45 + vn * 0.15);
    TH.Sonido.pared(vn); TH.Entrada.vibrar(0.75, 0.9, 130);
    TH.Efectos.chispas(fx, p, "#ff3d71", 28, 2.2 + vn, 0.5);
  }

  function guiar(b, blanco, giroGrados, h) {
    if (!blanco || blanco.destruido) return;
    const sp = b.v.length(); _t.subVectors(blanco.centro, b.p).normalize().multiplyScalar(sp);
    const ang = b.v.angleTo(_t), mx = giroGrados * D * h;
    b.v.lerp(_t, ang > mx ? mx / ang : 1).setLength(sp);
  }
  function pasoBalas(h) {
    const FJ = C.armas.fijacion;
    for (const b of fx.balas) {
      if (!b.vivo) continue;
      guiar(b, b.blanco, b.guiadoFuerte ? FJ.giro_disparo_apuntando_grados_s : FJ.giro_libre_grados_s, h);
      b.p.addScaledVector(b.v, h); b.vida -= h;
      let hit = TH.Hallazgos.impacto(H, b.p, 0.12), muere = b.vida <= 0;
      // Dispararle a un poder del mapa lo atrae al instante hacia tu nave (estilo Metal Slug / Star Fox)
      if (!hit && !muere && H.poderesMapa) {
        for (const po of H.poderesMapa) {
          if (po.vivo && !po.atraido && po.p.distanceTo(b.p) < 2.5) {
            po.atraido = true; muere = true;
            TH.Efectos.chispas(fx, po.p, po.col, 14, 6, 0.35);
            TH.Sonido.fijado(2);
            break;
          }
        }
      }
      if (!hit && !muere) {
        const q = TH.Tubo.consulta(tubo, b.p, b.est, balaQ);
        if (q.clear < 0) {
          TH.Efectos.chispas(fx, b.p, "#38b6ff", 6, 1.5, 0.24, _t.copy(q.nOut).negate());
          muere = true;
        }
      }
      if (hit) { J.aciertos++; hitT = 0.11; acierto(hit, b.dano, b.p); muere = true; }
      if (muere) { b.vivo = false; b.m.visible = false; }
    }
  }

  function lanzarMisilRapido() {
    const mc = C.armas.misiles.guiado, MS = C.armas.misiles;
    if (J.misiles <= 0) { TH.Sonido.negado(); flash("SIN MISILES // DERRIBA INVASORES PARA RECARGAR", "#ffb347"); return; }
    const m = fx.misiles.find(x => !x.vivo); if (!m) return;
    J.misiles--;
    const bl = s.blanco || elegirBlanco(_o, _aim, MS.busqueda_semiangulo_grados, MS.busqueda_alcance_m);
    m.vivo = true; m.cfg = mc; m.blanco = bl; m.p.copy(_o);
    m.v.copy(_aim).multiplyScalar(mc.velocidad_inicial_m_s).add(s.v);
    m.vida = mc.vida_s; m.est.h = s.est.h.slice();
    m.m.visible = true; m.m.material.color.set(mc.color); m.gl.material.color.set(mc.color);
    TH.Sonido.misil(1); TH.Entrada.vibrar(0.4, 0.6, 115);
  }

  function pasoMisiles(h) {
    for (const m of fx.misiles) {
      if (!m.vivo) continue;
      const mc = m.cfg, sp = Math.min(mc.velocidad_max_m_s, m.v.length() + mc.aceleracion_m_s2 * h); m.v.setLength(sp);
      guiar(m, m.blanco, mc.giro_grados_s, h);
      m.p.addScaledVector(m.v, h); m.vida -= h;
      m.humo -= h; if (m.humo <= 0) { m.humo = 0.022; TH.Efectos.chispas(fx, m.p, mc.color, 1, 0.35, 0.42); }
      let boom = m.vida <= 0 || TH.Hallazgos.impacto(H, m.p, 0.16);
      if (!boom && TH.Tubo.consulta(tubo, m.p, m.est, balaQ).clear < 0) boom = true;
      if (boom) explotar(m);
    }
  }
  function explotar(m) {
    const mc = m.cfg; m.vivo = false; m.m.visible = false;
    TH.Efectos.explosion(fx, m.p, Math.max(2.8, mc.radio_explosion_m * 0.85), mc.color);
    sacudida = Math.min(1.2, sacudida + 0.52);
    TH.Sonido.explosion(); TH.Entrada.vibrar(0.65, 0.85, 150);
    for (const h of H.lista) if (!h.destruido && h.malla.visible && h.centro.distanceTo(m.p) < mc.radio_explosion_m + h.rImpacto) acierto(h, mc.dano, h.centro);
  }

  // Eliminaciones limpias y directas (sin jerga de "escuadrón")
  function acierto(hh, dano, p) {
    TH.Sonido.impacto();
    TH.Efectos.destello(fx, p, "#ffcf70", 0.95, 0.09);
    TH.Efectos.chispas(fx, p, hh.cfg.color, 18, 4.2, 0.34, hh.n);
    if (TH.Hallazgos.danar(H, hh, dano)) {
      const P = C.puntaje;
      J.racha = J.tiempo - J.tUltimo < P.racha_ventana_s ? Math.min(P.racha_max, J.racha + P.racha_paso) : 1;
      J.tUltimo = J.tiempo;
      const pts = Math.round(TH.Hallazgos.puntos(hh) * J.racha * multZona());
      ganar(pts); J.base += pts; J.eliminados++;

      const radioExp = hh.esJefe ? 6.4 : (hh.tipo === "acorazado" ? 4.2 : 2.6);
      TH.Efectos.explosion(fx, hh.centro, radioExp, hh.cfg.color, hh.n);
      sacudida = Math.min(1.25, sacudida + (hh.esJefe ? 0.95 : (hh.tipo === "acorazado" ? 0.45 : 0.22)));
      if (hh.esJefe) hitstopT = Math.max(hitstopT, 0.045);
      if (hh.esJefe) TH.Sonido.explosion(); else TH.Sonido.destruido(J.racha);
      TH.Entrada.vibrar(hh.esJefe ? 0.95 : 0.36, 0.65, hh.esJefe ? 280 : 95);

      if (hh.esJefe) {
        for (let k = 0; k < 4; k++) {
          const off = new V((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 6);
          cadenaExp.push({ t: 0.16 + k * 0.18, p: hh.centro.clone().add(off), r: 4.5 + k * 0.9, col: hh.cfg.color });
        }
        flash("GUARDIÁN DESTRUIDO // CRUZA EL PORTAL", "#00f5d4");
        popup3D(hh.centro, `+${pts}`, "#ffe14a");
      } else if (hh.grupo && hh.grupo.vivos === 0) {
        TH.Sonido.oleada();
        const bono = (C.hallazgos.encuentro && C.hallazgos.encuentro.bono_escuadron || 0) * hh.grupo.total / 4 | 0;
        if (bono) { ganar(bono); flash(`ESCUADRÓN DESTRUIDO +${bono}`, "#ffe14a"); }
        TH.Hallazgos.soltarCapsula(H, hh.centro, hh.grupo.sueltaArma ? "arma" : "energia");
        popup3D(hh.centro, `+${pts}`, "#ffe14a");
      } else {
        if (hh.cfg.suelta_mejora) TH.Hallazgos.soltarCapsula(H, hh.centro, "arma");
        popup3D(hh.centro, `+${pts}`, hh.cfg.color);
      }
    }
  }

  function terminar(ok, titulo, texto) {
    estado = "fin"; TH.Sonido.rotor(0, false, cn.sonido, 0); TH.Sonido.escaner(false);
    if (document.pointerLockElement) document.exitPointerLock();
    const P = C.puntaje, pc = TH.clamp(s.E / s.Emax, 0, 1);
    let total = Math.round(J.puntos);
    if (ok) {
      TH.Sonido.meta();
      total += Math.round(Math.max(0, P.tiempo_referencia_s - J.tiempo) * P.bono_por_segundo_ahorrado);
      if (J.toques === 0) total += P.bono_sin_toques;
      total += Math.round(pc * 100 * P.bono_bateria_por_porciento);
    }
    total = Math.round(total * TH.Ajustes.dif().puntos);
    const rg = ok ? rangoDe(total) : { letra: "—", estrellas: 0, color: "#ff3d71", titulo: "Misión fallida" };
    const mu = C.mundos[sel.mundo], idxM = LISTA_MUNDOS.indexOf(sel.mundo);

    if (ok) guardarLS("th_tutorial", "1");
    TH.Plataforma.evento(ok ? "logro" : "fin");
    if (ok) {
      const mejor = +leerLS(`th_best_${sel.mundo}`, "0");
      if (total > mejor) guardarLS(`th_best_${sel.mundo}`, String(total));
      const estAnt = +leerLS(`th_stars_${sel.mundo}`, "0");
      if (rg.estrellas > estAnt) guardarLS(`th_stars_${sel.mundo}`, String(rg.estrellas));
    }

    $("finRango").textContent = rg.letra;
    $("finRangoBox").style.setProperty("--rc", rg.color);
    J.completado = ok; $("finOjo").textContent = ok ? `SECTOR 0${mu.nivel} COMPLETADO // ${rg.titulo.toUpperCase()}` : "AERONAVE FUERA DE COMBATE";
    $("finTitulo").textContent = ok ? `${total.toLocaleString("es-CO")} PTS` : titulo;
    $("finEstrellas").textContent = ok ? estrellasTxt(rg.estrellas) : "☆☆☆";
    $("finTexto").textContent = ok ? `Invasores abatidos: ${J.eliminados} · Impactos recibidos: ${J.toques}` : texto;
    $("lblBtnSig").textContent = ok && idxM < LISTA_MUNDOS.length - 1 ? `Sector 0${mu.nivel + 1} · ${C.mundos[LISTA_MUNDOS[idxM + 1]].nombre}` : "Jugar de nuevo";

    const prec = J.disparos > 0 ? Math.min(100, Math.round((J.aciertos / J.disparos) * 100)) : 0;
    $("finStats").innerHTML = [
      [`${Math.floor(J.tiempo / 60)}:${String(Math.floor(J.tiempo % 60)).padStart(2, "0")}`, "Tiempo"],
      [`${J.eliminados}`, "Abatidos"],
      [`${prec}%`, "Precisión"],
      [`${J.toques}`, "Impactos"]
    ].map(([b, t]) => `<div class="am-stat"><b>${b}</b><span>${t}</span></div>`).join("");

    syncMenu();
    mostrar("fin");
  }

  // ---------------- Dibujo y Cámara ----------------
  function render(dt) {
    if (s && mod && estado !== "menu") {
      mod.raiz.position.copy(s.rp); TH.Nave.orientar(s, mod.raiz.quaternion);
      TH.dir(s.aimYaw, s.aimPitch, _aim);
      const fpv = sel.cam === "fpv", K = fpv ? C.camara.fpv : C.camara.tercera;
      const zoomLT = s.apuntandoLT ? -C.armas.fijacion.zoom_fov_menos_grados : 0;
      const VE = C.camara.velocidad || {};
      const kObj = s.hiperT > 0 ? 1.15 : TH.clamp((s.v.length() - (VE.desde_m_s || 9)) / Math.max(1, TH.Nave.velMax(cn) - (VE.desde_m_s || 9)), 0, 1);
      kVel += (kObj - kVel) * Math.min(1, dt * 3);
      const fovObj = K.fov_grados + zoomLT + (s.hiperT > 0 ? C.armas.poderes.hipervelocidad.campo_vision_extra_grados : kVel * (VE.fov_extra_grados || 12));
      if (Math.abs(cam.fov - fovObj) > 0.01) { cam.fov += (fovObj - cam.fov) * Math.min(1, dt / 0.16); cam.updateProjectionMatrix(); }
      if (fpv) {
        cam.position.copy(s.rp).addScaledVector(TH.dir(s.headYaw, 0, _t), K.adelante_m * cn.modelo.escala); cam.position.y += K.altura_m;
        const roll = Math.asin(TH.clamp(s.up.dot(TH.derecha(s.headYaw, _rt)), -1, 1));
        cam.rotation.set(s.aimPitch, s.aimYaw, -roll * K.alabeo_cuerpo_factor, "YXZ");
      } else {
        const want = _w.copy(s.rp).addScaledVector(_aim, -K.distancia_m * cn.modelo.escala); want.y += K.altura_m * cn.modelo.escala;
        if (TH.Tubo.consulta(tubo, want, camEst, camQ).clear < K.holgura_pared_m) {
          let lo = 0, hi = 1;
          for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; _t.lerpVectors(s.rp, want, m); if (TH.Tubo.consulta(tubo, _t, camEst, camQ).clear < K.holgura_pared_m) hi = m; else lo = m; }
          want.lerpVectors(s.rp, want, lo);
        }
        if (!s.camPos) s.camPos = want.clone(); else s.camPos.lerp(want, Math.min(1, dt / K.suavizado_s));
        cam.position.copy(s.camPos); cam.up.set(0, 1, 0); cam.lookAt(_t.copy(s.rp).addScaledVector(_aim, K.mirar_adelante_m));
      }
      sacudida = Math.max(0, sacudida - dt * 2.5);
      if (kVel > 0.55 && estado === "jugando") cam.position.add(_t.set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar((VE.vibracion_m || 0.012) * (kVel - 0.55)));
      if (danoT > 0) cam.position.add(_t.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * C.camara.sacudida_golpe_m * danoT));
      if (sacudida > 0.01 && estado === "jugando") {
        const sh = sacudida * sacudida * 0.42;
        cam.position.add(_t.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.4).multiplyScalar(sh));
        cam.rotation.z += (Math.random() - 0.5) * 0.045 * sacudida * sacudida;
      }
      luzFoco.position.copy(s.rp).addScaledVector(_aim, 0.3); luzFoco.target.position.copy(s.rp).addScaledVector(_aim, 16);
      if (fx.luzExp && fx.luzExpT > 0) {
        luzPunto.position.copy(fx.luzExp.pos);
        luzPunto.color.copy(fx.luzExp.col);
        luzPunto.intensity = fx.luzExp.intensity;
        luzPunto.distance = 48;
      } else {
        luzPunto.position.copy(s.rp); luzPunto.position.y += 0.4;
        luzPunto.color.setHex(0x55f2de); luzPunto.intensity = 1.2; luzPunto.distance = 16;
      }
      const LZ = C.camara.luces_nave || {};
      luzBorde.intensity = LZ.borde || 1.3; luzBorde.position.copy(s.rp).addScaledVector(_aim, 8); luzBorde.position.y += 3; luzBorde.target.position.copy(s.rp); luzBorde.target.updateMatrixWorld();
      if (luzMotor.userData.cn !== cn) { luzMotor.color.set(cn.modelo.color_estela); luzMotor.userData.cn = cn; }
      luzMotor.position.copy(s.rp).addScaledVector(_aim, -0.45 * cn.modelo.escala);
      luzMotor.intensity = (LZ.motor || 2.2) * (0.35 + 0.65 * TH.clamp(s.T / (cn.empuje_peso * cn.masa_kg * C.fisicas.gravedad_m_s2), 0, 1)) * (s.hiperT > 0 ? 1.8 : 1);
      TH.Nave.animar(mod, s, estado === "jugando" ? dt : 0, cam, !fpv);
    }

    if (tubo && tubo.ab && tubo.dirSol) {
      const ref = (s && estado !== "menu") ? s.rp : cam.position;
      luzSol.position.copy(ref).addScaledVector(tubo.dirSol, 120);
      luzSol.target.position.copy(ref);
      luzSol.target.updateMatrixWorld();
    }

    const colPolvo = tubo && tubo.mundo && tubo.mundo.abierto ? (tubo.mundo.abierto.sol_color || tubo.mundo.color_niebla) : "#d8d0c8";
    if (estado !== "pausa") TH.Efectos.actualizar(fx, dt, cam.position, s ? s.v.length() : 4, colPolvo);
    if (!fx.lineas) TH.Efectos.crearLineas(fx, scene);
    const kLin = (s && estado === "jugando") ? kVel : 0;
    TH.Efectos.velocidad(fx, cam.position, s ? s.v : _t.set(0, 0, 1), kLin, colPolvo, !!(s && s.hiperT > 0));
    fx.balas.forEach(b => { if (b.vivo) { b.m.position.copy(b.p); b.m.lookAt(_t.copy(b.p).add(b.v)); } });
    fx.misiles.forEach(m => { if (m.vivo) { mLook(m); } });
    if (tubo && tubo.cielo) tubo.cielo.position.copy(cam.position);

    const warp = (danoT > 0 ? danoT * 0.032 : 0) + (s && s.hiperT > 0 ? 0.024 : 0);
    TH.Post.render(post, renderer, scene, cam, warp, (s && estado === "jugando") ? kVel * ((C.camara.velocidad || {}).desenfoque || 0.8) : 0);

    if (s && J && estado !== "menu") dibujarHUD();
    else hx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function mLook(m) { m.m.position.copy(m.p); m.m.lookAt(_t.copy(m.p).add(m.v)); m.gl.scale.setScalar(0.45 + Math.random() * 0.25); }

  function proyectar(pos3D, W, Hh) {
    _pc.copy(pos3D).project(cam);
    if (_pc.z < 1 && Math.abs(_pc.x) < 1.25 && Math.abs(_pc.y) < 1.25) {
      return { x: (_pc.x + 1) / 2 * W, y: (1 - _pc.y) / 2 * Hh, ok: true };
    }
    return { x: W / 2, y: Hh / 2, ok: false };
  }

  function dibujarHUD() {
    const W = innerWidth, Hh = innerHeight, q = s.q, fpvF = Math.tan(cam.fov * D / 2);
    TH.dir(s.aimYaw, s.aimPitch, _aim); _o.copy(s.p).addScaledVector(_aim, 0.4 * cn.modelo.escala);

    const miraCerca = proyectar(_t.copy(_o).addScaledVector(_aim, 9), W, Hh);
    const mira = proyectar(_t.copy(_o).addScaledVector(_aim, 28), W, Hh);
    // La mira solo salta al enemigo cuando apuntas (clic der / L2); si no, se queda fija con el puntero de navegación
    if (s.apuntandoLT && s.blanco && !s.blanco.destruido) {
      const pMag = proyectar(s.blanco.centro, W, Hh);
      if (pMag.ok) { mira.x = pMag.x; mira.y = pMag.y; mira.enganchado = true; }
    }

    const AR = C.armas, armas = {
      poder: J.poder, poderMax: AR.poderes.carga_max, misiles: J.misiles,
      escudo: { t: s.escudoT, dur: AR.poderes.escudo.duracion_s, costo: AR.poderes.escudo.costo, col: AR.poderes.escudo.color },
      sobre: { t: s.sobreT, dur: AR.poderes.sobrecarga.duracion_s, costo: AR.poderes.sobrecarga.costo, col: AR.poderes.sobrecarga.color },
      hiper: { t: s.hiperT, dur: AR.poderes.hipervelocidad.duracion_s, costo: AR.poderes.hipervelocidad.costo, col: AR.poderes.hipervelocidad.color },
      vel: s.v.length()
    };

    const proy = [];
    H.lista.forEach(h => {
      if (h.destruido || !h.malla.visible) return;
      const d = h.centro.distanceTo(cam.position); if (d > 105) return;
      const esFij = s.apuntandoLT && s.blanco === h;
      _t.copy(h.centro).applyMatrix4(cam.matrixWorldInverse);
      _pc.copy(h.centro).project(cam);
      if (_t.z < -0.1 && Math.abs(_pc.x) <= 1 && Math.abs(_pc.y) <= 1) {
        proy.push({
          x: (_pc.x + 1) / 2 * W, y: (1 - _pc.y) / 2 * Hh,
          r: TH.clamp(h.rImpacto / -_t.z * (Hh / 2) / fpvF, 11, 75),
          col: h.cfg.color, vida: h.vida, vidaMax: h.vidaMax, fijado: esFij, esJefe: !!h.esJefe, enPicado: !!h.enPicado
        });
      } else if (d < 55 && _t.z < 0) {
        const ang = Math.atan2(-_t.y, _t.x), mx = W / 2 - 26, my = Hh / 2 - 26;
        const k = Math.min(mx / Math.abs(Math.cos(ang) || 1e-6), my / Math.abs(Math.sin(ang) || 1e-6));
        proy.push({ fuera: true, ang, x: W / 2 + Math.cos(ang) * k, y: Hh / 2 + Math.sin(ang) * k, col: h.cfg.color });
      }
    });

    const proyPod = [];
    if (H.poderesMapa) {
      H.poderesMapa.forEach(po => {
        if (!po.vivo) return;
        const d = po.p.distanceTo(cam.position); if (d > 115 || d < 3) return;
        _t.copy(po.p).applyMatrix4(cam.matrixWorldInverse);
        _pc.copy(po.p).project(cam);
        if (_t.z < -0.5 && Math.abs(_pc.x) <= 0.98 && Math.abs(_pc.y) <= 0.98) {
          proyPod.push({ x: (_pc.x + 1) / 2 * W, y: (1 - _pc.y) / 2 * Hh, nom: po.nom, col: po.col, d });
        }
      });
    }

    const prox = TH.clamp(1 - (q.clear - cn.radio_choque_m) / C.fisicas.pared.aviso_pared_m, 0, 1);
    _t.copy(q.nOut).transformDirection(cam.matrixWorldInverse);
    const ln = Math.hypot(_t.x, _t.y) || 1, pared = { prox, x: _t.x / ln, y: -_t.y / ln };

    const pops2D = [];
    popups.forEach(p => {
      const pr = proyectar(p.p, W, Hh);
      if (pr.ok) pops2D.push({ x: pr.x, y: pr.y, txt: p.txt, col: p.col, t: p.t, t0: p.t0 });
    });

    const fr = C.puntaje.racha_ventana_s, racha = { mult: J.racha, frac: TH.clamp(1 - (J.tiempo - J.tUltimo) / fr, 0, 1) };
    if (racha.frac <= 0) racha.mult = 1;
    const mu = C.mundos[sel.mundo];
    const jefeInfo = H.jefe ? { nombre: H.jefe.cfg.nombre, vida: H.jefe.vida, vidaMax: H.jefe.vidaMax, destruido: H.jefe.destruido, dist: H.jefe.centro.distanceTo(s.p) } : null;

    TH.HUD.dibujar(hx, {
      W, H: Hh, s, J, puntosVis, popups: pops2D, jefe: jefeInfo,
      nivelNum: mu.nivel || 1, mundoNombre: mu.nombre,
      armaCfg: C.armas.niveles_canon[Math.min(C.armas.niveles_canon.length - 1, J.nivelArma - 1)],
      etiquetas: TH.Entrada.etiquetas(), hitT, apuntandoLT: s.apuntandoLT,
      t: performance.now() / 1000, sAv: J.sMax, L: tubo.L, racha, armas, pared, golpe: J.golpe,
      proy, proyPod, mira, miraCerca, msg, dano: danoT
    });
  }

  function camaraMenu(dt, inp) {
    tMenu += dt;
    const HG = C.camara.hangar, r = tubo.ramales[0], i = Math.min(r.n - 5, Math.round(24 / tubo.ds));
    const base = r.pts[i], yawRuta = Math.atan2(-r.tan[i].x, -r.tan[i].z);
    if (!arrastrandoHangar && (!inp || Math.hypot(inp.ax, inp.ay) < 0.08)) hangarYaw += HG.giro_auto_grados_s * D * dt;
    else if (inp) { hangarYaw -= inp.ax * 2.1 * dt; hangarPitch = TH.clamp(hangarPitch + inp.ay * 1.2 * dt, -0.18, 0.65); }

    // Con gatillos L2/LT o R2/RT en el menú puedes acercar la vista para examinar los pistones y turbinas de cerca
    if (inp && (inp.escanear || inp.disparar)) {
      hangarZoom += (inp.disparar ? -0.75 : 0.75) * dt;
      hangarZoom = TH.clamp(hangarZoom, 0.62, 1.55);
    }

    const nCfg = C.naves[sel.nave], mo = nCfg.modelo;
    const tam = Math.max(mo.largo_fuselaje_m, mo.envergadura_ala_m) * mo.escala;
    const posNave = _w.copy(base);
    posNave.y += Math.sin(tMenu * 1.9) * 0.035 + 0.28;

    if (modHangar) {
      modHangar.raiz.position.copy(posNave);
      modHangar.raiz.rotation.set(0, yawRuta, Math.sin(tMenu * 1.05) * 0.07, "YXZ");
      const fase = (tMenu % HG.ciclo_demo_s) / HG.ciclo_demo_s;
      const wDemo = fase < 0.46 ? TH.sstep(0.08, 0.28, fase) : 1 - TH.sstep(0.54, 0.74, fase);
      TH.Nave.animar(modHangar, { w: wDemo, T: nCfg.masa_kg * C.fisicas.gravedad_m_s2 * (1.25 + wDemo), v: new V(), mandoX: Math.sin(tMenu * 1.5) * 0.5 }, dt, null, true);
    }

    const dist = tam * HG.distancia_factor * hangarZoom, ang = yawRuta + hangarYaw;
    const foco = _t.copy(posNave).add(new V(0, -tam * 0.12, 0));
    cam.position.set(
      foco.x + Math.sin(ang) * Math.cos(hangarPitch) * dist,
      foco.y + Math.sin(hangarPitch) * dist + 0.12,
      foco.z + Math.cos(ang) * Math.cos(hangarPitch) * dist
    );
    cam.up.set(0, 1, 0); cam.lookAt(foco);
    if (cam.fov !== HG.fov_grados) { cam.fov = HG.fov_grados; cam.updateProjectionMatrix(); }
    luzFoco.position.copy(cam.position).add(new V(0, 1.4, 0)); luzFoco.target.position.copy(posNave);
    luzPunto.position.copy(posNave).add(new V(-0.8, 0.85, 0.6));
    TH.Hallazgos.actualizar(H, tubo, tMenu, dt, null);
  }

  // ---------------- Insignias HTML para Xbox / PS5 DualSense / Teclado ----------------
  function htmlBadge(par) {
    const [txt, tipo] = par;
    const cls = {
      XBOX_A: "xbox-a", XBOX_B: "xbox-b", XBOX_X: "xbox-x", XBOX_Y: "xbox-y",
      PS_X: "ps-x", PS_O: "ps-o", PS_S: "ps-s", PS_T: "ps-t",
      BUMPER: "bumper", PS_BUMP: "ps-bump", TRIGGER: "trigger", PS_TRIG: "ps-trig", KEY: ""
    }[tipo] || "";
    return `<b class="btag ${cls}">${txt}</b>`;
  }

  // Guía gráfica de vuelo: dos joysticks dibujados (izquierdo y derecho) + control de altura,
  // con lo que hace cada dirección. Se adapta a teclado, mando Xbox/PlayStation y pantalla táctil.
  function svgStick(col) {
    const oct = "30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30";
    const fl = (r) => `<polygon points="50,9 58,19 42,19" transform="rotate(${r} 50 50)" fill="${col}"/>`;
    return `<svg viewBox="0 0 100 100" class="cz-svg" aria-hidden="true">
      <polygon points="${oct}" fill="rgba(4,12,22,.85)" stroke="${col}" stroke-opacity=".55" stroke-width="2"/>
      <polygon points="36,22 64,22 78,36 78,64 64,78 36,78 22,64 22,36" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
      <line x1="50" y1="24" x2="50" y2="76" stroke="rgba(255,255,255,.1)"/><line x1="24" y1="50" x2="76" y2="50" stroke="rgba(255,255,255,.1)"/>
      ${fl(0)}${fl(90)}${fl(180)}${fl(270)}
      <circle cx="50" cy="50" r="15" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width="2.5"/>
      <circle cx="50" cy="50" r="5" fill="${col}"/></svg>`;
  }
  function svgAltura(col) {
    return `<svg viewBox="0 0 100 100" class="cz-svg" aria-hidden="true">
      <path d="M38 6h24v32h32v24H62v32H38V62H6V38h32z" fill="rgba(4,12,22,.85)" stroke="rgba(255,255,255,.22)" stroke-width="2"/>
      <path d="M38 6h24v32H38z" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="2"/>
      <path d="M38 62h24v32H38z" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="2"/>
      <polygon points="50,12 59,26 41,26" fill="${col}"/><polygon points="50,88 59,74 41,74" fill="${col}"/></svg>`;
  }
  function htmlSticks(et) {
    const fam = et.familia, tec = fam === "teclado", tac = fam === "tactil", ps = fam === "ps5";
    const k = t => t ? `<kbd>${t}</kbd>` : "";
    const caja = (cls, col, tit, sub, svg, n, s, o, e, nota) => `
      <div class="cz ${cls}" style="--cz:${col}">
        <div class="cz-tit">${tit}<small>${sub}</small></div>
        <div class="cz-cuerpo">
          <span class="cz-l cz-n">${n}</span>
          ${o !== null ? `<span class="cz-l cz-o">${o}</span>` : ""}
          <div class="cz-pad">${svg}</div>
          ${e !== null ? `<span class="cz-l cz-e">${e}</span>` : ""}
          <span class="cz-l cz-s">${s}</span>
        </div>
        <div class="cz-nota">${nota}</div>
      </div>`;
    const izq = caja("cz-izq", "#00f5d4",
      tac ? "PULGAR IZQUIERDO" : tec ? "TECLAS W A S D" : ps ? "STICK IZQUIERDO (L)" : "STICK IZQUIERDO",
      tac ? "arrastra en la mitad izquierda" : "mover la nave",
      svgStick("#00f5d4"),
      `${k(tec && "W")}<b>AVANZAR</b>`, `${k(tec && "S")}<b>FRENAR · ATRÁS</b>`,
      `${k(tec && "A")}<b>IZQUIERDA</b>`, `<b>DERECHA</b>${k(tec && "D")}`,
      "");
    const alt = caja("cz-alt", "#ff3df0",
      tac ? "BOTONES ▲ ▼" : tec ? "ESPACIO · SHIFT" : "CRUCETA ↑ ↓",
      "altura", svgAltura("#ff3df0"),
      `${k(tec && "ESPACIO")}<b>SUBIR</b>`, `${k(tec && "SHIFT")}<b>BAJAR</b>`, null, null,
      "");
    const der = caja("cz-der", "#ffb347",
      tac ? "PULGAR DERECHO" : tec ? "RATÓN · FLECHAS" : ps ? "STICK DERECHO (R)" : "STICK DERECHO",
      tac ? "arrastra en la mitad derecha" : "cámara y mira",
      svgStick("#ffb347"),
      `${k(tec && "↑")}<b>MIRAR ARRIBA</b>`, `${k(tec && "↓")}<b>MIRAR ABAJO</b>`,
      `${k(tec && "←")}<b>GIRAR</b>`, `<b>GIRAR</b>${k(tec && "→")}`,
      "");
    return izq + alt + der;
  }

  function renderControlesPortada() {
    const et = TH.Entrada.etiquetas(), esPad = et.familia !== "teclado";
    const pill = $("padEstado");
    pill.textContent = TH.Entrada.pad() ? `${et.nombreDispositivo} CONECTADO` : et.nombreDispositivo;
    pill.classList.toggle("on", !!TH.Entrada.pad() || esPad);

    // Explicación sencilla y visible en portada de cómo se opera el vuelo tipo dron + cámara
    $("guiaVueloSticks").innerHTML = htmlSticks(et);
    $("ayudaSticks").innerHTML = htmlSticks(et);

    $("barraRapida").innerHTML = [
      `<span class="qb-item">${htmlBadge(et.apuntar)} Apuntar</span>`,
      `<span class="qb-item">${htmlBadge(et.disparar)} Disparar</span>`,
      `<span class="qb-item">${htmlBadge(et.misil)} Misil</span>`,
      `<span class="qb-item">Poderes: cógelos al vuelo</span>`
    ].join("");

    $("wrapTagJugar").innerHTML = htmlBadge(et.aceptar);
    $("wrapTagCam").innerHTML = htmlBadge(et.camara);
    $("wrapTagAyuda").innerHTML = htmlBadge(et.ayuda);
    $("wrapTagCerrar").innerHTML = htmlBadge(et.volver);
    $("wrapTagSeguir").innerHTML = htmlBadge(et.aceptar);
    $("wrapTagSig").innerHTML = htmlBadge(et.aceptar);
  }

  function cambiarNivel(delta) {
    const i = (LISTA_MUNDOS.indexOf(sel.mundo) + delta + LISTA_MUNDOS.length) % LISTA_MUNDOS.length;
    sel.mundo = LISTA_MUNDOS[i]; guardarLS("th_mundo", sel.mundo);
    TH.Sonido.init(); TH.Sonido.uiCambio();
    TH.Sonido.setTema(C.mundos[sel.mundo].musica);
    if (estado === "menu") { construirMundo(C.mundos[sel.mundo].semilla_base); prepararHangar(); }
    syncMenu();
    actualizarBotonMundoPausa();
  }
  function cambiarNave(delta) {
    const i = (LISTA_NAVES.indexOf(sel.nave) + delta + LISTA_NAVES.length) % LISTA_NAVES.length;
    sel.nave = LISTA_NAVES[i]; guardarLS("th_nave", sel.nave);
    TH.Sonido.init(); TH.Sonido.ui();
    prepararHangar(); syncMenu();
  }

  function construirMenu() {
    $("padEstado").onclick = () => {
      TH.Sonido.init(); TH.Sonido.ui();
      TH.Entrada.ciclarPerfilMando();
      firmaUI = ""; renderControlesPortada();
    };
    $("btnNivelAnt").onclick = () => { menuFila = 1; pintarSeleccion(); cambiarNivel(-1); };
    $("btnNivelSig").onclick = () => { menuFila = 1; pintarSeleccion(); cambiarNivel(1); };
    $("stageCard").onclick = () => { nuevaPartida(); capturar(); };
    $("btnNaveAnt").onclick = () => { menuFila = 0; pintarSeleccion(); cambiarNave(-1); };
    $("btnNaveSig").onclick = () => { menuFila = 0; pintarSeleccion(); cambiarNave(1); };
    $("btnCamMenu").onclick = () => {
      sel.cam = sel.cam === "fpv" ? "tercera" : "fpv"; guardarLS("th_cam", sel.cam);
      TH.Sonido.init(); TH.Sonido.ui(); syncMenu();
    };
    $("btnIniciar").onclick = () => { nuevaPartida(); capturar(); };
    $("btnSeguir").onclick = continuar;
    $("pausaMundoAnt").onclick = e => { e.stopPropagation(); cambiarNivel(-1); };
    $("pausaMundoSig").onclick = e => { e.stopPropagation(); cambiarNivel(1); };
    $("btnMundoPausa").onclick = () => {
      if (sel.mundo === mundoPartida) cambiarNivel(1);
      else { nuevaPartida(); if (!TH.Entrada.pad()) capturar(); }
    };
    $("btnReiniciar").onclick = () => { if (mundoPartida) sel.mundo = mundoPartida; nuevaPartida(); capturar(); };
    $("btnMenu").onclick = alMenu; $("btnMenu2").onclick = alMenu;
    $("btnOtra").onclick = () => { nuevaPartida(); capturar(); };
    $("btnSigNivel").onclick = () => {
      const idx = LISTA_MUNDOS.indexOf(sel.mundo);
      if (J && J.completado && idx < LISTA_MUNDOS.length - 1) {
        sel.mundo = LISTA_MUNDOS[idx + 1]; guardarLS("th_mundo", sel.mundo);
      }
      nuevaPartida(); capturar();
    };

    $("btnSonidoMenu").onclick = () => {
      TH.Sonido.init(); const on = TH.Sonido.alternar();
      $("btnSonidoMenu").textContent = on ? "EFECTOS ON" : "EFECTOS OFF";
    };
    $("btnMusicaMenu").onclick = () => {
      TH.Sonido.init(); const on = TH.Sonido.alternarMusica();
      $("btnMusicaMenu").textContent = on ? "MÚSICA ON" : "MÚSICA OFF";
    };
    $("btnAbrirAyuda").onclick = () => { $("modalAyuda").hidden = false; pintarSeleccion(); };
    TH.Ajustes.construir();
    const abrirAjustes = () => { TH.Sonido.init(); $("modalAjustes").hidden = false; modalIdx = 0; TH.Ajustes.pintar(); pintarSeleccion(); };
    $("btnAbrirAjustes").onclick = abrirAjustes; $("btnAjustesPausa").onclick = abrirAjustes;
    $("btnCreditos").onclick = () => { $("modalCreditos").hidden = false; };
    $("btnCerrarCreditos").onclick = () => { $("modalCreditos").hidden = true; };
    $("btnCerrarAjustes").onclick = () => { $("modalAjustes").hidden = true; modalIdx = 0; pintarSeleccion(); };
    $("btnAyudaPausa").onclick = () => { $("modalAyuda").hidden = false; pintarSeleccion(); };
    $("btnCerrarAyuda").onclick = () => { $("modalAyuda").hidden = true; pintarSeleccion(); };

    $("ayudaPoderes").innerHTML = [
      [`<b class="btag trigger">L2 / LT</b>`, "Apuntar", "Mantén pulsado para fijar al invasor cercano con zoom suave y disparo guiado."],
      [`<b class="btag ps-x">✕</b> <b class="btag xbox-a">A</b> <b class="btag">F</b>`, "Misil Guiado", "Lanza un misil pesado directo al blanco. Recargas munición sumando puntos."],
      [`<b class="btag bumper">L1 / LB</b> <b class="btag">Z</b>`, "Escudo", "Inmunidad total frente a impactos, rocas y fuego enemigo durante 5.5 s."],
      [`<b class="btag bumper">R1 / RB</b> <b class="btag">C</b>`, "Ataque ×2", "Duplica la cadencia y la potencia de tus cañones láser durante 6 s."],
      [`<b class="btag ps-o">○</b> <b class="btag xbox-b">B</b>`, "Hiper-Turbo", "Impulso supersónico automático invencible que arrasa invasores al paso."]
    ].map(([b, tit]) => `<div class="pw-card"><div class="pw-card-top">${b} <span>${tit}</span></div></div>`).join("");

    $("ayuda").innerHTML = [
      ["PlayStation 5 (DualSense) / PS4", [
        ["Mover", "Stick Izquierdo (L)"],
        ["Subir / bajar", "Cruceta ↑ / ↓"],
        ["Mirar", "Stick Derecho (R)"],
        ["Fijar + disparar", "L2 (apuntar) + R2 (disparar)"],
        ["Misil / Hiper-Turbo", "✕ (Cruz) / ○ (Círculo)"],
        ["Escudo / Ataque ×2", "L1 / R1"],
        ["Cámara / pausa", "△ (Triángulo) / Options"]
      ]],
      ["Mando Xbox", [
        ["Mover", "Stick Izquierdo"],
        ["Subir / bajar", "Cruceta ↑ / ↓"],
        ["Mirar", "Stick Derecho"],
        ["Fijar + disparar", "LT (apuntar) + RT (disparar)"],
        ["Misil / Hiper-Turbo", "A / B"],
        ["Escudo / Ataque ×2", "LB / RB"],
        ["Cámara / pausa", "Y / Menú"]
      ]],
      ["Teclado y Ratón", [
        ["Mover", "W A S D"],
        ["Subir / bajar", "Espacio / Shift"],
        ["Mirar", "Ratón (capturado)"],
        ["Fijar + disparar", "Clic Der + Clic Izq"],
        ["Misil / Hiper-Turbo", "F / B"],
        ["Escudo / Ataque ×2", "Z / C"],
        ["Cámara / pausa", "V / Esc"]
      ]]
    ].map(([t, fl]) => `<div class="ctrl-col"><h3>${t}</h3>` + fl.map(([a, b]) => `<div class="ctrl-line"><span>${a}</span><b>${b}</b></div>`).join("") + `</div>`).join("");

    renderControlesPortada();
    syncMenu();
    pintarSeleccion();
  }

  function syncMenu() {
    const mu = C.mundos[sel.mundo], nv = C.naves[sel.nave];
    const stars = +leerLS(`th_stars_${sel.mundo}`, "0"), best = +leerLS(`th_best_${sel.mundo}`, "0");
    $("mundoNum").textContent = `SECTOR ${mu.nivel} / ${LISTA_MUNDOS.length}`;
    $("mundoEstrellas").textContent = estrellasTxt(stars);
    $("mundoNombre").textContent = mu.nombre;
    const mAb = mundoAbierto(sel.mundo), nAb = naveAbierta(sel.nave);
    $("stageCard").classList.toggle("bloq", !mAb); $("filaNave").classList.toggle("bloq", !nAb);
    $("btnIniciar").classList.toggle("bloq", !mAb || !nAb);
    $("candadoMundo").textContent = mAb ? "" : "🔒";
    $("candadoNave").textContent = nAb ? "" : `🔒 ★ ${estrellasTotales()} / ${estrellasNave(sel.nave)}`;
    $("mundoMusica").textContent = "";
    $("mundoDesc").textContent = "";
    $("stageCard").style.setProperty("--wcol", mu.color_guia);

    $("naveRol").textContent = "INTERCEPTOR";
    $("naveNombre").textContent = nv.nombre;
    // Barras en vez de números: velocidad, cañón y energía comparadas con la mejor de la flota
    const flota = Object.values(C.naves), mx = f => Math.max(...flota.map(f));
    const vel = n => TH.Nave.velMax(n), can = n => n.arma.cadencia_disparos_s * n.arma.dano, ene = n => n.bateria_Wh;
    const barra = (ico, col, v) => `<span class="st-b" style="--c:${col}"><i>${ico}</i><em><u style="width:${Math.round(100 * v)}%"></u></em></span>`;
    $("naveStats").innerHTML = barra("»", "#00f5d4", vel(nv) / mx(vel)) + barra("✦", "#ffb347", can(nv) / mx(can)) + barra("▮", "#ffe14a", ene(nv) / mx(ene));
    $("lblCamMenu").textContent = sel.cam === "fpv" ? "CÁMARA: CABINA FPV" : "CÁMARA: 3ª PERSONA";
    $("menuRecord").textContent = best > 0 ? `RÉCORD // ${best.toLocaleString("es-CO")} PTS` : "";
  }

  let menuFila = 1, modalIdx = 0, navRepX = 0, navRepY = 0, prevNavX = 0, prevNavY = 0, recienAbierto = true;
  function botonesModalActivo() {
    if (!$("modalAyuda").hidden) return [$("btnCerrarAyuda")];
    if (!$("modalAjustes").hidden) return [...$("listaAjustes").querySelectorAll("button")];
    if (estado === "pausa") return [...$("listaPausa").querySelectorAll("button")];
    if (estado === "fin") return [...$("listaFin").querySelectorAll("button")];
    return [];
  }
  function pintarSeleccion() {
    const filas = [$("filaNave"), $("stageCard"), $("btnIniciar"), $("btnCamMenu")];
    filas.forEach((el, i) => { if (el) el.classList.toggle("menu-sel", estado === "menu" && $("modalAyuda").hidden && $("modalAjustes").hidden && i === menuFila); });
    const bs = botonesModalActivo();
    bs.forEach((b, i) => b.classList.toggle("sel", i === modalIdx));
  }
  function mostrar(id) {
    ["menu", "pausa", "fin"].forEach(k => $(k).hidden = k !== id);
    if (id === "menu") menuFila = 1;
    modalIdx = 0; recienAbierto = true;
    pintarSeleccion();
  }

  function pasoEjeMenu(val, prev, repT, dt) {
    if (val === 0) return { pulso: 0, rep: 0 };
    if (val !== prev) return { pulso: val, rep: 0.34 };
    const nr = repT - dt;
    if (nr <= 0) return { pulso: val, rep: 0.17 };
    return { pulso: 0, rep: nr };
  }

  function navConsola(dt, inp) {
    if (recienAbierto) { prevNavX = inp.navX; prevNavY = inp.navY; navRepX = 0.34; navRepY = 0.34; recienAbierto = false; }
    const rx = pasoEjeMenu(inp.navX, prevNavX, navRepX, dt); prevNavX = inp.navX; navRepX = rx.rep;
    const ry = pasoEjeMenu(inp.navY, prevNavY, navRepY, dt); prevNavY = inp.navY; navRepY = ry.rep;
    const pulsoX = rx.pulso || (inp.ev.has("derecha") ? 1 : inp.ev.has("izquierda") ? -1 : 0);
    const pulsoY = ry.pulso || (inp.ev.has("abajo") ? 1 : inp.ev.has("arriba") ? -1 : 0);

    if (!$("modalCreditos").hidden) {
      if (inp.ev.has("aceptar") || inp.ev.has("volver") || inp.ev.has("pausa")) { $("modalCreditos").hidden = true; TH.Sonido.ui(); }
      return;
    }
    if (!$("modalAjustes").hidden) {
      // panel de ajustes: arriba/abajo elige fila, izquierda/derecha cambia el valor, A acepta, B cierra
      const bs = botonesModalActivo();
      if (pulsoY) { modalIdx = (modalIdx + pulsoY + bs.length) % bs.length; TH.Sonido.ui(); pintarSeleccion(); }
      const b = bs[modalIdx];
      if (pulsoX && b && b.dataset.aj) TH.Ajustes.cambiar(b.dataset.aj, pulsoX);
      if (inp.ev.has("aceptar") && b) b.click();
      if (inp.ev.has("volver") || inp.ev.has("pausa")) $("btnCerrarAjustes").click();
      return;
    }
    if (!$("modalAyuda").hidden) {
      if (inp.ev.has("volver") || inp.ev.has("aceptar") || inp.ev.has("pausa") || inp.ev.has("misil_racimo")) {
        $("modalAyuda").hidden = true; TH.Sonido.ui(); pintarSeleccion();
      }
      return;
    }

    if (estado === "menu") {
      if (pulsoY !== 0) {
        menuFila = (menuFila + pulsoY + 4) % 4;
        TH.Sonido.ui(); pintarSeleccion();
      }
      if (pulsoX !== 0) {
        if (menuFila === 0) cambiarNave(pulsoX);
        else if (menuFila === 3) $("btnCamMenu").click();
        else cambiarNivel(pulsoX);
      }
      if (inp.ev.has("escudo")) cambiarNave(-1);
      if (inp.ev.has("sobrecarga")) cambiarNave(1);
      if (inp.ev.has("camara")) $("btnCamMenu").click();
      if (inp.ev.has("misil_racimo")) { $("modalAyuda").hidden = false; pintarSeleccion(); return; }
      if (inp.ev.has("aceptar") || (inp.ev.has("pausa") && inp.pad)) {
        if (menuFila === 0) cambiarNave(1);
        else if (menuFila === 3) $("btnCamMenu").click();
        else { nuevaPartida(); if (!inp.pad) capturar(); }
      }
      return;
    }

    const bs = botonesModalActivo();
    if (!bs.length) return;
    const vertical = estado === "pausa";
    const movLista = vertical ? pulsoY : (pulsoX || pulsoY);
    if (movLista) {
      modalIdx = (modalIdx + movLista + bs.length) % bs.length;
      TH.Sonido.ui(); pintarSeleccion();
    }
    if (estado === "pausa" && bs[modalIdx] && bs[modalIdx].id === "btnMundoPausa" && pulsoX !== 0) {
      cambiarNivel(pulsoX);
    }
    if (inp.ev.has("aceptar")) { (bs[modalIdx] || bs[0]).click(); return; }
    if (estado === "pausa" && (inp.ev.has("volver") || (inp.ev.has("pausa") && performance.now() - tPausa > 300))) continuar();
    if (estado === "fin" && inp.ev.has("reiniciar")) nuevaPartida();
  }

  function loop(t) {
    requestAnimationFrame(loop);
    const dtReal = (t - last) / 1000 || 0.016;
    const dt = Math.min(C.fisicas.dt_max_cuadro_s, dtReal); last = t;
    // Escala adaptativa automática si el equipo baja de ~28 FPS durante el vuelo
    if (estado === "jugando" && dtReal > 0.036 && dtReal < 0.25 && escalaAuto > 0.66) {
      fpsLentoT += dtReal;
      if (fpsLentoT > 1.4) { fpsLentoT = 0; escalaAuto = Math.max(0.65, escalaAuto - 0.17); resize(); }
    } else if (dtReal < 0.024) { fpsLentoT = Math.max(0, fpsLentoT - dtReal); }
    const inp = TH.Entrada.leer();
    if (inp.pad && !padVisto) { padVisto = true; TH.Sonido.init(); }
    const nuevaFirma = `${inp.modo}_${inp.tipoPad}_${inp.pad ? 1 : 0}`;
    if (nuevaFirma !== firmaUI) { firmaUI = nuevaFirma; renderControlesPortada(); }

    if (inp.ev.has("sonido")) {
      TH.Sonido.init(); const on = TH.Sonido.alternar();
      $("btnSonidoMenu").textContent = on ? "EFECTOS ON" : "EFECTOS OFF";
      flash(on ? "EFECTOS ACTIVADOS" : "EFECTOS APAGADOS");
    }
    if (estado === "jugando") jugar(dt, inp);
    else {
      navConsola(dt, inp); msg.t -= dt;
      if (estado === "menu") camaraMenu(dt, inp);
      if (estado !== "jugando" && cn) { TH.Sonido.rotor(0, false, cn.sonido, 0); TH.Sonido.escaner(false); }
    }
    render(dt);
  }

  function avanzar(seg, mando, eventos) {
    const dt = 1 / 60;
    for (let k = 0; k < seg / dt && estado === "jugando"; k++) {
      jugar(dt, Object.assign({ mx: 0, my: 0, vert: 0, ax: 0, ay: 0, navX: 0, navY: 0, rdx: 0, rdy: 0, escanear: false, disparar: false, ev: new Set(k === 0 ? eventos || [] : []) }, mando || {}));
    }
    render(dt);
  }

  TH.Juego = { estado: () => estado, s: () => s, J: () => J, tubo: () => tubo, H: () => H, nuevaPartida, avanzar, sel, cambiarNivel, cambiarNave };
  init();
})();
