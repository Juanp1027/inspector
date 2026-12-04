// Bucle principal de Inspector: Hangar 3D interactivo, física en pasos fijos, multi-fijación, obstáculos,
// celdas y orbes de energía, postprocesado Bloom + ACES, HUD adaptativo y pantalla final con Rangos S/A/B/C.
(function () {
  const C = CONFIG, D = TH.D, V = THREE.Vector3, $ = id => document.getElementById(id);
  const leerLS = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const guardarLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };

  let renderer, post, scene, cam, luzFoco, luzPunto, luzCielo, luzSol, fx;
  let tubo = null, H = null, mod = null, s = null, cn = null, J = null;
  let modHangar = null, hangarYaw = 0.55, hangarPitch = 0.22, arrastrandoHangar = false, prevRX = 0, prevRY = 0;
  let estado = "menu", acc = 0, last = 0, cadT = 0, danoT = 0, tMenu = 0, alertaT = 0, tPausa = 0, corredorT = -99;
  let bloqueado = false, padVisto = false, puntosVis = 0, popups = [], disparoIdx = 0;

  const sel = {
    nave: leerLS("th_nave", C.nave_inicial || "vortice"),
    cam: leerLS("th_cam", C.camara.inicial),
    semilla: C.tubo.semilla,
    mundo: leerLS("th_mundo", C.mundo_inicial)
  };
  if (!C.naves[sel.nave]) sel.nave = C.nave_inicial || Object.keys(C.naves)[0];
  if (!C.mundos[sel.mundo]) sel.mundo = Object.keys(C.mundos)[0];

  const msg = { txt: "", t: 0, col: null }, hudC = $("hud"), hx = hudC.getContext("2d");
  const camEst = { h: [] }, camQ = { c: new V(), nOut: new V(), tan: new V() }, balaQ = { c: new V(), nOut: new V(), tan: new V() };
  const _aim = new V(), _o = new V(), _w = new V(), _t = new V(), _rt = new V(), _pc = new V(), _bv = new V();

  function flash(txt, col) { msg.txt = txt; msg.t = 2.1; msg.col = col || null; }
  function popup3D(pos, txt, col) {
    if (!pos) return;
    if (popups.length > 14) popups.shift();
    popups.push({ p: pos.clone(), txt, col: col || "#38f2d2", t: 1.15, t0: 1.15 });
  }
  function rangoDe(pts) {
    return C.puntaje.rangos.find(r => pts >= r.minimo) || C.puntaje.rangos[C.puntaje.rangos.length - 1];
  }

  // ---------------- Escena y Renderizador ----------------
  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = C.camara.postproceso ? C.camara.postproceso.exposicion : 1.1;
    $("view").appendChild(renderer.domElement);

    scene = new THREE.Scene();
    const ap = C.tubo.apariencia;
    scene.background = new THREE.Color();
    scene.fog = new THREE.Fog(0, ap.niebla_cerca_m, ap.niebla_lejos_m);
    luzCielo = new THREE.HemisphereLight(0x9fd8c8, 0x10181a, 0.42); scene.add(luzCielo);

    luzSol = new THREE.DirectionalLight(0xffffff, 0);
    luzSol.castShadow = true;
    luzSol.shadow.mapSize.set(1024, 1024);
    luzSol.shadow.camera.near = 10; luzSol.shadow.camera.far = 260;
    luzSol.shadow.camera.left = -55; luzSol.shadow.camera.right = 55;
    luzSol.shadow.camera.top = 55; luzSol.shadow.camera.bottom = -55;
    luzSol.shadow.bias = -0.0008;
    scene.add(luzSol, luzSol.target);

    cam = new THREE.PerspectiveCamera(C.camara.tercera.fov_grados, 1, C.camara.cerca_m, C.camara.lejos_m);
    luzFoco = new THREE.SpotLight(0xeafff9, 3.1, 105, 0.72, 0.55, 1.05); scene.add(luzFoco, luzFoco.target);
    luzPunto = new THREE.PointLight(0x88f5e2, 1.1, 14, 1.3); scene.add(luzPunto);
    fx = TH.Efectos.crear(scene);
    post = TH.Post.crear(renderer);
    // Si el postproceso ya aplica ACES en el shader, dejamos el renderer en NoToneMapping para no aplicarlo dos veces
    if (post && post.ok) renderer.toneMapping = THREE.NoToneMapping;

    addEventListener("resize", resize); resize();
    construirMenu();
    construirMundo(sel.semilla);
    prepararHangar();

    // Órbita interactiva con ratón sobre el fondo del Hangar
    addEventListener("pointerdown", e => {
      if (estado !== "menu" || e.target.closest(".panel-glass, button, input, .overlay-modal")) return;
      arrastrandoHangar = true; prevRX = e.clientX; prevRY = e.clientY;
    });
    addEventListener("pointermove", e => {
      if (!arrastrandoHangar || estado !== "menu") return;
      hangarYaw -= (e.clientX - prevRX) * 0.007;
      hangarPitch = TH.clamp(hangarPitch + (e.clientY - prevRY) * 0.005, -0.18, 0.65);
      prevRX = e.clientX; prevRY = e.clientY;
    });
    addEventListener("pointerup", () => { arrastrandoHangar = false; });

    document.addEventListener("pointerlockchange", () => {
      const ahora = !!document.pointerLockElement;
      if (bloqueado && !ahora && estado === "jugando") pausar();
      bloqueado = ahora; if (!ahora) TH.Entrada.soltarRaton();
    });
    renderer.domElement.addEventListener("click", () => { if (estado === "jugando" && !document.pointerLockElement) capturar(); });
    requestAnimationFrame(loop);
  }

  function capturar() { try { const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
  function resize() {
    const W = innerWidth, Hh = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setSize(W, Hh); cam.aspect = W / Hh; cam.updateProjectionMatrix();
    TH.Post.resize(post, W, Hh, dpr);
    hudC.width = W * dpr; hudC.height = Hh * dpr; hudC.style.width = W + "px"; hudC.style.height = Hh + "px";
    hx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function construirMundo(semilla) {
    if (tubo && tubo.grupo) TH.liberar(tubo.grupo);
    if (H) TH.liberar(H.grupo);
    const mu = C.mundos[sel.mundo];
    scene.background.set(mu.color_niebla); scene.fog.color.set(mu.color_niebla);
    const AB = mu.abierto, apT = C.tubo.apariencia;
    scene.fog.near = AB ? AB.niebla_cerca_m : apT.niebla_cerca_m;
    scene.fog.far = AB ? AB.niebla_lejos_m : apT.niebla_lejos_m;
    cam.far = AB ? AB.camara_lejos_m : C.camara.lejos_m; cam.updateProjectionMatrix();
    luzCielo.intensity = AB ? AB.luz_cielo : 0.44;
    luzCielo.color.set(AB ? AB.cielo_horizonte : 0x9fd8c8);
    luzCielo.groundColor.set(AB ? AB.color_suelo : 0x10181c);
    luzSol.intensity = AB ? AB.luz_sol : 0;
    luzSol.castShadow = !!AB;
    if (AB) luzSol.color.set(AB.sol_color);
    luzFoco.intensity = AB ? AB.foco_nave : 2.55;
    luzPunto.intensity = AB ? 0.25 : 0.85;
    tubo = TH.Tubo.generar(C.tubo, semilla, mu);
    tubo.semilla = semilla;
    TH.Tubo.construirMallas(tubo, scene);
    H = TH.Hallazgos.generar(tubo, C.hallazgos, semilla * 7 + 13, scene);
    camEst.h = [];
  }

  // Nave demostrativa flotando en el Hangar 3D
  function prepararHangar() {
    if (modHangar) { TH.liberar(modHangar.raiz); modHangar = null; }
    if (estado !== "menu") return;
    const nCfg = C.naves[sel.nave];
    modHangar = TH.Nave.crearModelo(nCfg);
    scene.add(modHangar.raiz);
  }

  function prepararNave() {
    if (modHangar) { TH.liberar(modHangar.raiz); modHangar = null; }
    if (mod) { TH.Nave.liberarEstelas(mod); TH.liberar(mod.raiz); }
    cn = C.naves[sel.nave]; mod = TH.Nave.crearModelo(cn); scene.add(mod.raiz); TH.Nave.crearEstelas(mod, scene);
    mod.escudo = new THREE.Mesh(
      new THREE.IcosahedronGeometry(cn.radio_choque_m * 1.18, 1),
      new THREE.MeshBasicMaterial({ color: C.armas.poderes.escudo.color, wireframe: true, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mod.escudo.visible = false; mod.raiz.add(mod.escudo);
  }

  function ganar(pts) {
    J.puntos += pts; if (pts <= 0) return;
    const AR = C.armas, PO = AR.poderes, antes = J.poder;
    J.poder = Math.min(PO.carga_max, J.poder + pts / PO.puntos_por_unidad);
    [["hipervelocidad", "B"], ["escudo", "LB"], ["sobrecarga", "RB"]].forEach(([k, b]) => {
      if (antes < PO[k].costo && J.poder >= PO[k].costo) { flash(`${PO[k].nombre.toUpperCase()} LISTO · ${b}`, PO[k].color); TH.Sonido.fijado(2); }
    });
    ["guiado", "racimo"].forEach(k => {
      const mc = AR.misiles[k]; J.acum[k] += pts;
      while (J.acum[k] >= mc.puntos_por_recarga) {
        J.acum[k] -= mc.puntos_por_recarga;
        if (J.misiles[k] < mc.maximo) { J.misiles[k]++; flash(`+1 ${mc.nombre}`, mc.color); }
      }
    });
  }

  function elegirBlanco(o, dir, semi, alcance, excluir) {
    let mejor = null, mc = Math.cos(semi * D);
    for (const h of H.lista) {
      if (h.destruido || (excluir && excluir.includes(h))) continue;
      _bv.subVectors(h.centro, o); const d = _bv.length(); if (d > alcance || d < 0.3) continue;
      const c = _bv.dot(dir) / d; if (c < mc) continue;
      if (TH.Tubo.rayo(tubo, o, _bv.divideScalar(d), d, s.est) < d - 0.9) continue;
      mc = c; mejor = h;
    }
    return mejor;
  }

  // ---------------- Partida ----------------
  function nuevaPartida() {
    $("modalAyuda").hidden = true;
    construirMundo(sel.semilla); prepararNave();
    const r = tubo.ramales[0], i0 = Math.round(12 / tubo.ds);
    s = TH.Nave.nuevoEstado(cn, r.pts[i0], Math.atan2(-r.tan[i0].x, -r.tan[i0].z));
    TH.Tubo.consulta(tubo, s.p, s.est, s.q);
    const AR = C.armas;
    J = {
      puntos: 0, insp: 0, racha: 1, tUltimo: -99, base: 0, centro: 0, maniobras: 0, penal: 0, tiempo: 0,
      disparos: 0, aciertos: 0, toques: 0, eliminados: 0, detectados: 0, elimDetect: 0, rasantes: 0, celdas: 0, sMax: s.q.s,
      poder: AR.poderes.carga_inicial,
      misiles: { guiado: AR.misiles.guiado.inicial, racimo: AR.misiles.racimo.inicial },
      acum: { guiado: 0, racimo: 0 }
    };
    puntosVis = 0; popups = []; disparoIdx = 0;
    s.escudoT = 0; s.sobreT = 0; s.hiperT = 0; s.blanco = null; s.blancos = []; corredorT = -99;
    mod.escudo.visible = false;
    TH.Efectos.limpiar(fx); acc = 0; cadT = 0; danoT = 0; s.camPos = null; camEst.h = [];
    estado = "jugando"; mostrar(null); tPausa = performance.now();
    const esPad = TH.Entrada.modo() === "pad";
    flash(esPad ? "LT escanea y fija · RT dispara · Aros cian recargan batería" : "Clic der. (o Q) escanea y fija · Clic izq. dispara");
  }

  function pausar() {
    if (estado !== "jugando") return;
    estado = "pausa"; tPausa = performance.now();
    $("pausaInfo").textContent = `${C.mundos[sel.mundo].nombre} · Ruta #${sel.semilla} · ${C.naves[sel.nave].nombre}`;
    mostrar("pausa");
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function continuar() {
    $("modalAyuda").hidden = true;
    estado = "jugando"; mostrar(null); acc = 0; tPausa = performance.now(); capturar();
  }
  function alMenu() {
    $("modalAyuda").hidden = true;
    estado = "menu"; mostrar("menu");
    if (document.pointerLockElement) document.exitPointerLock();
    if (mod) { TH.Nave.liberarEstelas(mod); TH.liberar(mod.raiz); mod = null; }
    s = null; popups = []; TH.Efectos.limpiar(fx);
    construirMundo(sel.semilla); prepararHangar(); syncMenu();
  }

  function jugar(dt, inp) {
    if (inp.ev.has("pausa") && performance.now() - tPausa > 300) { pausar(); return; }
    if (inp.ev.has("reiniciar")) { nuevaPartida(); return; }
    if (inp.ev.has("camara")) {
      sel.cam = sel.cam === "fpv" ? "tercera" : "fpv"; guardarLS("th_cam", sel.cam); s.camPos = null;
      flash(sel.cam === "fpv" ? "Cámara de cabina FPV" : "Cámara en tercera persona");
    }

    const ap = cn.apuntado, ex = x => x * (1 - ap.expo) + ap.expo * x * x * x, R = C.controles.raton;
    const yaw0 = s.aimYaw, pit0 = s.aimPitch;
    s.aimYaw -= ex(inp.ax) * ap.giro_max_grados_s * D * dt + inp.rdx * R.sensibilidad_grados_px * D;
    s.aimPitch += ex(inp.ay) * ap.cabeceo_max_grados_s * D * dt - inp.rdy * R.sensibilidad_grados_px * D * (R.invertir_y ? -1 : 1);
    const pm = C.controles.mira.cabeceo_max_grados * D; s.aimPitch = TH.clamp(s.aimPitch, -pm, pm);
    s.giroMira = Math.hypot(s.aimYaw - yaw0, s.aimPitch - pit0) / Math.max(dt, 1e-3) / D;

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
      if (ct && ct.nuevo) toque(ct.vn, _w.copy(s.p).addScaledVector(s.q.nOut, cn.radio_choque_m));
      const ob = TH.Hallazgos.chocarObstrucciones(H, s, cn.radio_choque_m);
      if (ob) {
        if (ob.rasante) {
          const pts = Math.round(P.bono_vuelo_rasante * multZona());
          J.rasantes++; J.maniobras += pts; ganar(pts); J.poder = Math.min(C.armas.poderes.carga_max, J.poder + 6);
          TH.Sonido.rasante(); TH.Entrada.vibrar(0.15, 0.35, 55);
          popup3D(ob.p, `VUELO RASANTE +${pts}`, "#ffe14a");
        } else {
          if (s.toqueCd <= 0) { if (!(s.escudoT > 0)) s.E -= Pp.dano_base_Wh + Pp.dano_por_m_s_Wh * ob.vn; toque(ob.vn, ob.p); }
          s.toqueCd = Pp.enfriamiento_toque_s;
        }
      }
      const cel = TH.Hallazgos.recogerCeldas(H, s, cn.radio_choque_m);
      if (cel) alRecogerCelda(cel);

      const ch = TH.Hallazgos.chorros(H, s.p);
      if (ch) { s.v.addScaledVector(ch.F, h / cn.masa_kg); if (!(s.escudoT > 0)) { s.E -= ch.dano * h; danoT = Math.max(danoT, 0.25); } }
      pasoBalas(h); pasoMisiles(h);
      avance(P);
    }

    // Poderes activos y activación
    const PO = C.armas.poderes;
    s.escudoT = Math.max(0, s.escudoT - dt); s.sobreT = Math.max(0, s.sobreT - dt);
    if (s.hiperT > 0) {
      s.hiperT -= dt;
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * 6.28, rr = 0.7 + Math.random() * 1.7;
        _w.copy(s.v).multiplyScalar(0.22 + Math.random() * 0.28).add(s.p).addScaledVector(s.q.lat, Math.cos(a) * rr).addScaledVector(s.q.up, Math.sin(a) * rr);
        TH.Efectos.chispas(fx, _w, k % 2 ? "#ffffff" : "#5cffc9", 1, 0.05, 0.32);
      }
      if (s.hiperT <= 0) { s.hiperT = 0; s.v.setLength(Math.min(s.v.length(), TH.Nave.velMax(cn) * 0.82)); flash("Fin de la hipervelocidad"); }
    }
    [["escudo", "escudoT"], ["sobrecarga", "sobreT"], ["hipervelocidad", "hiperT"]].forEach(([k, campo]) => {
      if (!inp.ev.has(k)) return;
      const pc = PO[k];
      if (s[campo] > 0 || J.poder < pc.costo) {
        TH.Sonido.negado();
        flash(s[campo] > 0 ? `${pc.nombre} ya activo` : `${pc.nombre}: carga ${Math.floor(J.poder)}/${pc.costo}`, "#ffc24d");
        return;
      }
      J.poder -= pc.costo; s[campo] = pc.duracion_s;
      TH.Sonido[k](); TH.Entrada.vibrar(0.45, 0.7, 160);
      flash(`${pc.nombre.toUpperCase()} ACTIVO`, pc.color);
    });
    mod.escudo.visible = s.escudoT > 0;
    if (mod.escudo.visible) {
      mod.escudo.rotation.y += dt * 1.6;
      mod.escudo.material.opacity = 0.22 + 0.22 * Math.sin(J.tiempo * 10) + (s.escudoT < 1.5 ? 0.2 * Math.sin(J.tiempo * 30) : 0);
    }

    s.rp.lerpVectors(s.pp, s.p, acc / h);
    J.tiempo += dt;

    // Escaneo y Multi-Fijación (hasta 4 blancos manteniendo LT)
    TH.dir(s.aimYaw, s.aimPitch, _aim); _o.copy(s.p).addScaledVector(_aim, 0.35 * cn.modelo.escala);
    const escaneando = inp.escanear && s.E > 0, FJ = C.armas.fijacion;
    if (escaneando) {
      const semi = cn.escaner.semiangulo_grados * FJ.semiangulo_factor, alc = cn.escaner.alcance_m * FJ.alcance_factor;
      s.blancos = s.blancos.filter(b => b && !b.destruido && b.centro.distanceTo(_o) < alc && _bv.subVectors(b.centro, _o).normalize().dot(_aim) > Math.cos(semi * 1.5 * D));
      if (s.blancos.length < FJ.multi_blancos_max) {
        const nuevo = elegirBlanco(_o, _aim, semi, alc, s.blancos);
        if (nuevo) { s.blancos.push(nuevo); TH.Sonido.fijado(s.blancos.length); TH.Entrada.vibrar(0.08, 0.22, 35); }
      }
      s.blanco = s.blancos[0] || null;
    } else { s.blancos.length = 0; s.blanco = null; }

    // Disparo: guiado a los blancos fijados si LT está activo, o con asistencia magnética suave apuntando libre
    cadT -= dt;
    const sobre = s.sobreT > 0;
    if (inp.disparar && cadT <= 0 && s.E > 0) {
      const b = fx.balas.find(x => !x.vivo);
      if (b) {
        const A = cn.arma, col = sobre ? PO.sobrecarga.color : cn.modelo.color_acento;
        let bl = null, libre = false;
        if (s.blancos.length) { bl = s.blancos[disparoIdx++ % s.blancos.length]; }
        else { bl = elegirBlanco(_o, _aim, FJ.semiangulo_asistencia_grados, cn.escaner.alcance_m * 1.15); libre = true; }
        const dirB = (bl && !libre) ? _t.subVectors(bl.centro, _o).normalize() : _aim;
        b.vivo = true; b.p.copy(_o); b.v.copy(dirB).multiplyScalar(A.velocidad_proyectil_m_s).add(s.v); b.vida = A.vida_proyectil_s;
        b.dano = A.dano * (sobre ? PO.sobrecarga.factor_dano : 1); b.blanco = bl; b.libre = libre;
        b.est.h = s.est.h.slice(); b.m.visible = true; b.m.material.color.set(col); b.gl.material.color.set(col);
        J.disparos++; s.E -= A.energia_disparo_Wh; TH.Sonido.disparo(); TH.Entrada.vibrar(0.05, 0.12, 28);
        cadT = 1 / (A.cadencia_disparos_s * (sobre ? PO.sobrecarga.factor_cadencia : 1));
      }
    }

    if (inp.ev.has("misil_guiado")) lanzar("guiado");
    if (inp.ev.has("misil_racimo")) lanzar("racimo");

    if (escaneando) {
      s.E -= cn.escaner.potencia_W * dt / 3600;
      const I = C.hallazgos.inspeccion;
      s.estab = Math.min(TH.clamp(1 - s.v.length() / I.velocidad_estable_m_s, 0, 1), TH.clamp(1 - s.giroMira / I.giro_estable_grados_s, 0, 1));
      TH.Hallazgos.escanear(H, tubo, _o, _aim, cn.escaner, dt, s.est, s.estab).forEach(hh => {
        const pts = Math.round(hh.cfg.puntos * I.puntos_factor * hh.nota.factor * multZona());
        J.detectados++; J.insp += pts; ganar(pts); TH.Sonido.detectado(hh.nota.nota);
        popup3D(hh.centro, `INSPECCIÓN ${hh.nota.nota} +${pts}`, hh.nota.nota === "A" ? "#38f2d2" : "#ffe14a");
      });
    } else H.lista.forEach(hh => { hh.enCono = false; TH.Hallazgos.decaer(hh, dt * 1.8); });

    let pr = 0; H.lista.forEach(hh => { if (hh.enCono) pr = Math.max(pr, hh.prog); });
    TH.Sonido.escaner(escaneando, pr);
    s.escaneando = escaneando;

    const nOrbes = TH.Hallazgos.actualizar(H, tubo, J.tiempo, dt, s);
    if (nOrbes > 0) {
      const OE = C.hallazgos.orbes_energia, rec = s.Emax * OE.recarga_bateria_fraccion * nOrbes;
      s.E = Math.min(s.Emax, s.E + rec);
      J.poder = Math.min(C.armas.poderes.carga_max, J.poder + OE.recarga_poder * nOrbes);
      J.recarga = { t: 1.1, pct: rec / s.Emax * 100 };
      TH.Sonido.orbe();
    }

    const emp = s.T / (cn.empuje_peso * cn.masa_kg * C.fisicas.gravedad_m_s2);
    TH.Sonido.rotor(TH.clamp(emp, 0, 1), s.E > 0, cn.sonido);
    alertaT -= dt;
    if (s.E / s.Emax * 100 < C.sonido.alerta_bateria_porciento && alertaT <= 0) { TH.Sonido.alerta(); alertaT = 1; }
    danoT = Math.max(0, danoT - dt * 2.2); msg.t -= dt;
    if (J.golpe) J.golpe.t -= dt; if (J.recarga) J.recarga.t -= dt;
    popups.forEach(p => { p.t -= dt; }); popups = popups.filter(p => p.t > 0);
    puntosVis += (J.puntos - puntosVis) * Math.min(1, dt * 14);

    if (s.q.k === 0 && s.q.s >= tubo.L - C.tubo.meta_antes_del_final_m) terminar(true);
    else if (s.E <= 0) terminar(false, "Batería agotada", "La energía llegó a cero. Usa el modo ala en tramos largos y cruza los aros cian para recargar.");
  }

  function multZona() { return (s && s.q && s.q.k > 0) ? C.puntaje.multiplicador_ruta_critica : 1; }

  function alRecogerCelda(cel) {
    const CE = C.tubo.celdas, P = C.puntaje;
    const rec = s.Emax * CE.recarga_bateria_fraccion;
    s.E = Math.min(s.Emax, s.E + rec);
    J.poder = Math.min(C.armas.poderes.carga_max, J.poder + CE.recarga_poder);
    s.v.addScaledVector(cel.tan, CE.impulso_m_s);
    const pts = Math.round(P.bono_celda_energia * multZona());
    J.celdas++; J.maniobras += pts; ganar(pts);
    J.recarga = { t: 1.4, pct: CE.recarga_bateria_fraccion * 100 };
    TH.Efectos.onda(fx, cel.p, cel.tan, "#38f2d2", CE.radio_m * 2.2, 0.45);
    TH.Efectos.chispas(fx, cel.p, "#ffe14a", 34, 4, 0.6);
    TH.Sonido.celda(); TH.Entrada.vibrar(0.25, 0.5, 110);
    popup3D(cel.p, `+${Math.round(CE.recarga_bateria_fraccion * 100)}% ENERGÍA`, "#5cffb0");
  }

  function corredor(h) {
    const AB = tubo.ab.cfg, q = s.q, fuera = q.d - AB.corredor_m;
    if (fuera <= 0) return;
    _t.subVectors(q.c, s.p).divideScalar(q.d || 1);
    s.v.addScaledVector(_t, AB.fuerza_corredor_1_s2 * fuera * h);
    const vo = -s.v.dot(_t); if (vo > 0) s.v.addScaledVector(_t, vo * Math.min(1, 2 * h));
    if (J.tiempo - corredorT > 3) { corredorT = J.tiempo; flash("VUELVE AL CORREDOR DE RUTA", "#ffb347"); }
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
    for (const hh of H.lista) if (!hh.destruido && hh.centro.distanceTo(s.p) < HP.radio_arrasa_m + hh.rImpacto + rc) acierto(hh, 99, hh.centro);
  }

  function toque(vn, p) {
    if (s.escudoT > 0) {
      TH.Efectos.chispas(fx, p, C.armas.poderes.escudo.color, 32, 2 + vn, 0.5);
      TH.Efectos.onda(fx, p, s.q.nOut, C.armas.poderes.escudo.color, 1.4, 0.3);
      TH.Sonido.impacto(); TH.Entrada.vibrar(0.2, 0.35, 70);
      flash("ESCUDO: impacto absorbido", C.armas.poderes.escudo.color); return;
    }
    const Pp = C.fisicas.pared; J.golpe = { t: 1.2, pct: (Pp.dano_base_Wh + Pp.dano_por_m_s_Wh * vn) / s.Emax * 100 };
    const P = C.puntaje; J.toques++; J.puntos = Math.max(0, J.puntos - P.penalizacion_toque_pared); J.penal += P.penalizacion_toque_pared;
    danoT = Math.min(1, 0.45 + vn * 0.15);
    TH.Sonido.pared(vn); TH.Entrada.vibrar(0.75, 0.9, 140);
    TH.Efectos.chispas(fx, p, "#ffb347", 28, 2.2 + vn, 0.52);
    popup3D(p, `TOQUE −${P.penalizacion_toque_pared}`, "#ff5263");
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
      guiar(b, b.blanco, b.libre ? FJ.giro_asistencia_grados_s : FJ.giro_disparo_guiado_grados_s, h);
      b.p.addScaledVector(b.v, h); b.vida -= h;
      let hit = TH.Hallazgos.impacto(H, b.p, 0.06), muere = b.vida <= 0;
      if (!hit && !muere) {
        const q = TH.Tubo.consulta(tubo, b.p, b.est, balaQ);
        if (q.clear < 0) {
          hit = TH.Hallazgos.impacto(H, b.p, 0.06, 0.25);
          if (!hit) TH.Efectos.chispas(fx, b.p, "#9fb8b0", 8, 1.6, 0.28, _t.copy(q.nOut).negate());
          muere = true;
        }
      }
      if (hit) { J.aciertos++; acierto(hit, b.dano, b.p); muere = true; }
      if (muere) { b.vivo = false; b.m.visible = false; }
    }
  }

  function lanzar(tipo) {
    const mc = C.armas.misiles[tipo], MS = C.armas.misiles;
    if (J.misiles[tipo] <= 0) { TH.Sonido.negado(); flash(`Sin ${mc.nombre.toLowerCase()}: gana puntos para recargar`, "#ffc24d"); return; }
    J.misiles[tipo]--;
    const usados = s.blancos.slice();
    for (let k = 0; k < mc.cantidad; k++) {
      const m = fx.misiles.find(x => !x.vivo); if (!m) break;
      let bl = s.blancos[k] || elegirBlanco(_o, _aim, MS.busqueda_semiangulo_grados, MS.busqueda_alcance_m, usados);
      if (!bl && usados.length) bl = usados[k % usados.length];
      if (bl && !usados.includes(bl)) usados.push(bl);
      const ab = (mc.abanico_grados || 0) * D * (mc.cantidad > 1 ? (k / (mc.cantidad - 1) - 0.5) : 0);
      const dir = TH.dir(s.aimYaw + ab, s.aimPitch + (k % 2 ? 0.08 : -0.08) * (mc.cantidad > 1 ? 1 : 0));
      m.vivo = true; m.cfg = mc; m.blanco = bl; m.p.copy(_o); m.v.copy(dir).multiplyScalar(mc.velocidad_inicial_m_s).add(s.v);
      m.vida = mc.vida_s; m.est.h = s.est.h.slice();
      m.m.visible = true; m.m.material.color.set(mc.color); m.gl.material.color.set(mc.color);
    }
    TH.Sonido.misil(); TH.Entrada.vibrar(0.35, 0.55, 110);
    flash(`${mc.nombre.toUpperCase()} LANZADO`, mc.color);
  }

  function pasoMisiles(h) {
    for (const m of fx.misiles) {
      if (!m.vivo) continue;
      const mc = m.cfg, sp = Math.min(mc.velocidad_max_m_s, m.v.length() + mc.aceleracion_m_s2 * h); m.v.setLength(sp);
      guiar(m, m.blanco, mc.giro_grados_s, h);
      m.p.addScaledVector(m.v, h); m.vida -= h;
      m.humo -= h; if (m.humo <= 0) { m.humo = 0.022; TH.Efectos.chispas(fx, m.p, mc.color, 1, 0.35, 0.45); }
      let boom = m.vida <= 0 || TH.Hallazgos.impacto(H, m.p, 0.12);
      if (!boom && TH.Tubo.consulta(tubo, m.p, m.est, balaQ).clear < 0) boom = true;
      if (boom) explotar(m);
    }
  }
  function explotar(m) {
    const mc = m.cfg; m.vivo = false; m.m.visible = false;
    TH.Efectos.chispas(fx, m.p, mc.color, 65, 5.5, 0.72);
    TH.Efectos.onda(fx, m.p, null, mc.color, mc.radio_explosion_m * 1.6, 0.42);
    TH.Efectos.destello(fx, m.p, mc.color, mc.radio_explosion_m * 2.4, 0.38);
    TH.Sonido.explosion(); TH.Entrada.vibrar(0.65, 0.85, 160);
    for (const h of H.lista) if (!h.destruido && h.centro.distanceTo(m.p) < mc.radio_explosion_m + h.rImpacto) acierto(h, mc.dano, h.centro);
  }

  function acierto(hh, dano, p) {
    TH.Sonido.impacto(); TH.Efectos.chispas(fx, p, hh.cfg.color, 15, 2.8, 0.36, hh.n);
    if (TH.Hallazgos.danar(H, hh, dano)) {
      const P = C.puntaje;
      J.racha = J.tiempo - J.tUltimo < P.racha_ventana_s ? Math.min(P.racha_max, J.racha + P.racha_paso) : 1;
      J.tUltimo = J.tiempo;
      const pts = Math.round(TH.Hallazgos.puntos(hh, P) * J.racha * multZona());
      ganar(pts); J.base += pts; J.eliminados++;
      if (hh.detectado) { J.elimDetect++; TH.Hallazgos.soltarOrbe(H, hh.centro); }
      TH.Efectos.chispas(fx, hh.centro, hh.cfg.color, 72, 4.5, 0.85, hh.n);
      TH.Efectos.onda(fx, hh.centro, hh.n, hh.cfg.color, Math.max(1.4, hh.rImpacto * 2.4), 0.4);
      TH.Efectos.escombros(fx, hh.centro, hh.tipo === "obstruccion" ? "#7a6658" : hh.cfg.color, hh.tipo === "obstruccion" ? 10 : 5, 4.5, hh.n);
      TH.Efectos.destello(fx, hh.centro, hh.cfg.color, 2.4, 0.42);
      TH.Sonido.destruido(J.racha); TH.Entrada.vibrar(0.3, 0.5, 95);
      popup3D(hh.centro, `+${pts}${J.racha > 1 ? " ×" + J.racha.toFixed(2) : ""}`, hh.cfg.color);
    }
  }

  function terminar(ok, titulo, texto) {
    estado = "fin"; TH.Sonido.rotor(0, false, cn.sonido); TH.Sonido.escaner(false);
    if (document.pointerLockElement) document.exitPointerLock();
    const P = C.puntaje, perdidos = H.lista.filter(h => !h.destruido).length, prec = J.disparos ? J.aciertos / J.disparos : 0, pc = TH.clamp(s.E / s.Emax, 0, 1);
    const filas = [
      ["Inspecciones científicas", J.insp],
      ["Hallazgos eliminados", J.base],
      ["Maniobras y celdas", Math.round(J.maniobras)],
      ["Vuelo centrado", Math.round(J.centro)],
      [`Impactos (${J.toques})`, -J.penal]
    ];
    if (ok) {
      TH.Sonido.meta();
      filas.push(["Bono de velocidad", Math.round(Math.max(0, P.tiempo_referencia_s - J.tiempo) * P.bono_por_segundo_ahorrado)]);
      filas.push(["Casco intacto (0 toques)", J.toques === 0 ? P.bono_sin_toques : 0]);
      filas.push([`Precisión (${(prec * 100).toFixed(0)}%)`, Math.round(P.bono_precision_max * prec)]);
      filas.push([`Energía sobrante (${(pc * 100).toFixed(0)}%)`, Math.round(pc * 100 * P.bono_bateria_por_porciento)]);
      filas.push([`Sin atender (${perdidos})`, -perdidos * P.penalizacion_hallazgo_perdido]);
    }
    const total = Math.max(0, Math.round(filas.reduce((a, f) => a + f[1], 0)));
    const rg = ok ? rangoDe(total) : { letra: "—", color: "#ff5c6a", titulo: "Misión interrumpida" };

    // Guardar récord por mundo+semilla+nave y también el mejor rango general del mundo para el Hangar
    const clave = `th_record_${sel.mundo}_${sel.semilla}_${sel.nave}`, rec = +leerLS(clave, "0");
    const nuevoRec = ok && total > rec; if (nuevoRec) guardarLS(clave, String(total));
    if (ok) {
      const mejorM = +leerLS(`th_best_${sel.mundo}`, "0");
      if (total > mejorM) { guardarLS(`th_best_${sel.mundo}`, String(total)); guardarLS(`th_rank_${sel.mundo}`, rg.letra); }
    }

    $("finRango").textContent = rg.letra;
    $("finRangoBox").style.setProperty("--rc", rg.color);
    $("finOjo").textContent = ok ? `${C.mundos[sel.mundo].nombre.toUpperCase()} · ${rg.titulo.toUpperCase()}` : "MISIÓN INTERRUMPIDA";
    $("finTitulo").textContent = ok ? `${total.toLocaleString("es-CO")} puntos` : titulo;
    $("finTexto").textContent = ok ? (nuevoRec ? "¡Nuevo récord personal en esta ruta!" : `Récord en esta ruta: ${Math.max(rec, total).toLocaleString("es-CO")} pts`) : texto;

    const medallas = [
      ["🛡 Casco Intacto", ok && J.toques === 0],
      ["🔍 Ojo Clínico", ok && H.total > 0 && J.detectados / H.total >= 0.65],
      ["💥 Limpieza Total", ok && perdidos === 0],
      ["⚡ Supersónico", ok && J.tiempo <= P.tiempo_referencia_s * 0.72]
    ];
    $("finMedallas").innerHTML = medallas.map(([nom, ganada]) => `<span class="medal ${ganada ? "" : "off"}">${nom}</span>`).join("");

    $("finStats").innerHTML = [
      [`${Math.floor(J.tiempo / 60)}:${String(Math.floor(J.tiempo % 60)).padStart(2, "0")}`, "tiempo"],
      [`${J.eliminados}/${H.total}`, "eliminados"],
      [`${J.detectados}`, "inspeccionados"],
      [J.disparos ? `${(prec * 100).toFixed(0)}%` : "—", "precisión"],
      [`${J.rasantes}`, "vuelos rasantes"],
      [`${Math.round(J.sMax)} m`, "recorrido"]
    ].map(([b, t]) => `<div class="stat"><b>${b}</b><span>${t}</span></div>`).join("");

    $("finTabla").innerHTML = filas.map(([k, v]) => `<div class="${v < 0 ? "neg" : ""}"><span>${k}</span><b>${v > 0 ? "+" : ""}${Math.round(v).toLocaleString("es-CO")}</b></div>`).join("") +
      (ok ? `<div class="tot"><span>Puntaje Final</span><b>${total.toLocaleString("es-CO")}</b></div>` : "");
    syncMenu();
    mostrar("fin");
  }

  // ---------------- Dibujo y Cámara ----------------
  function render(dt) {
    if (s && mod && estado !== "menu") {
      mod.raiz.position.copy(s.rp); TH.Nave.orientar(s, mod.raiz.quaternion);
      TH.dir(s.aimYaw, s.aimPitch, _aim);
      const fpv = sel.cam === "fpv", K = fpv ? C.camara.fpv : C.camara.tercera;
      const fovObj = K.fov_grados + (s.hiperT > 0 ? C.armas.poderes.hipervelocidad.campo_vision_extra_grados : (s.w || 0) * 6);
      if (Math.abs(cam.fov - fovObj) > 0.01) { cam.fov += (fovObj - cam.fov) * Math.min(1, dt / 0.2); cam.updateProjectionMatrix(); }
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
      if (danoT > 0) cam.position.add(_t.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * C.camara.sacudida_golpe_m * danoT));
      luzFoco.position.copy(s.rp).addScaledVector(_aim, 0.3); luzFoco.target.position.copy(s.rp).addScaledVector(_aim, 12);
      luzPunto.position.copy(s.rp); luzPunto.position.y += 0.35;
      TH.Nave.animar(mod, s, estado === "jugando" ? dt : 0, cam, !fpv);
    }

    if (tubo && tubo.ab && tubo.dirSol) {
      const ref = (s && estado !== "menu") ? s.rp : cam.position;
      luzSol.position.copy(ref).addScaledVector(tubo.dirSol, 110);
      luzSol.target.position.copy(ref);
      luzSol.target.updateMatrixWorld();
    }

    const colPolvo = tubo && tubo.mundo ? (tubo.ab ? "#fff0d8" : tubo.mundo.color_guia) : "#8cffc1";
    if (estado !== "pausa") TH.Efectos.actualizar(fx, dt, cam.position, s ? s.v.length() : 3, colPolvo);
    fx.balas.forEach(b => { if (b.vivo) { b.m.position.copy(b.p); b.m.lookAt(_t.copy(b.p).add(b.v)); } });
    fx.misiles.forEach(b => { if (b.vivo) { b.m.position.copy(b.p); b.m.lookAt(_t.copy(b.p).add(b.v)); b.gl.scale.setScalar(0.4 + Math.random() * 0.25); } });
    if (tubo && tubo.cielo) tubo.cielo.position.copy(cam.position);

    const warp = (danoT > 0 ? danoT * 0.032 : 0) + (s && s.hiperT > 0 ? 0.022 : 0);
    TH.Post.render(post, renderer, scene, cam, warp);

    if (s && J && estado !== "menu") dibujarHUD();
    else hx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function dibujarHUD() {
    const W = innerWidth, Hh = innerHeight, q = s.q, fpvF = Math.tan(cam.fov * D / 2);
    TH.dir(s.aimYaw, s.aimPitch, _aim); _o.copy(s.p).addScaledVector(_aim, 0.35 * cn.modelo.escala);
    let dist = TH.Tubo.rayo(tubo, _o, _aim, 90, s.est);
    H.lista.forEach(h => {
      if (h.destruido || h.tipo !== "obstruccion") return;
      _t.subVectors(h.centro, _o); const b = _t.dot(_aim), c2 = _t.lengthSq() - b * b, r2 = h.rObs * h.rObs;
      if (b > 0 && c2 < r2) { const tt = b - Math.sqrt(r2 - c2); if (tt < dist) dist = Math.max(0, tt); }
    });
    _pc.copy(_o).addScaledVector(_aim, dist).project(cam);
    const mira = { x: (_pc.x + 1) / 2 * W, y: (1 - _pc.y) / 2 * Hh, dist };
    if (!(Math.abs(_pc.x) < 1.2 && Math.abs(_pc.y) < 1.2 && _pc.z < 1)) { mira.x = W / 2; mira.y = Hh / 2; }
    if (s.blanco && !s.blanco.destruido) {
      _pc.copy(s.blanco.centro).project(cam);
      if (_pc.z < 1 && Math.abs(_pc.x) < 1 && Math.abs(_pc.y) < 1) {
        mira.x = (_pc.x + 1) / 2 * W; mira.y = (1 - _pc.y) / 2 * Hh;
        mira.dist = s.blanco.centro.distanceTo(_o); mira.fijado = s.blanco.cfg.nombre; mira.col = s.blanco.cfg.color;
      }
    }

    const AR = C.armas, armas = {
      poder: J.poder, poderMax: AR.poderes.carga_max, misiles: J.misiles,
      maxMis: { guiado: AR.misiles.guiado.maximo, racimo: AR.misiles.racimo.maximo },
      escudo: { t: s.escudoT, dur: AR.poderes.escudo.duracion_s, costo: AR.poderes.escudo.costo, col: AR.poderes.escudo.color },
      sobre: { t: s.sobreT, dur: AR.poderes.sobrecarga.duracion_s, costo: AR.poderes.sobrecarga.costo, col: AR.poderes.sobrecarga.color },
      hiper: { t: s.hiperT, dur: AR.poderes.hipervelocidad.duracion_s, costo: AR.poderes.hipervelocidad.costo, col: AR.poderes.hipervelocidad.color },
      vel: s.v.length(), colG: AR.misiles.guiado.color, colR: AR.misiles.racimo.color
    };

    const proy = [];
    H.lista.forEach(h => {
      const idxFij = s.blancos.indexOf(h) + 1;
      if (h.destruido || !(h.detectado || h.prog > 0 || idxFij > 0)) return;
      const d = h.centro.distanceTo(cam.position); if (d > 75) return;
      _t.copy(h.centro).applyMatrix4(cam.matrixWorldInverse);
      const e = {
        col: h.cfg.color, nombre: h.cfg.nombre, nota: h.nota ? h.nota.nota : "", dist: d,
        vida: h.vida, vidaMax: h.vidaMax || h.cfg.vida, detectado: h.detectado, prog: Math.min(1, h.prog), ordenFijado: idxFij
      };
      _pc.copy(h.centro).project(cam);
      if (_t.z < -0.1 && Math.abs(_pc.x) <= 1 && Math.abs(_pc.y) <= 1) {
        e.x = (_pc.x + 1) / 2 * W; e.y = (1 - _pc.y) / 2 * Hh;
        e.r = TH.clamp(h.rImpacto / -_t.z * (Hh / 2) / fpvF, 11, 88);
      } else {
        if (!h.detectado || d > 42 || _t.z > 0) return;
        const ang = Math.atan2(-_t.y, _t.x), mx = W / 2 - 32, my = Hh / 2 - 32;
        const k = Math.min(mx / Math.abs(Math.cos(ang) || 1e-6), my / Math.abs(Math.sin(ang) || 1e-6));
        e.fuera = true; e.ang = ang; e.x = W / 2 + Math.cos(ang) * k; e.y = Hh / 2 + Math.sin(ang) * k;
      }
      proy.push(e);
    });

    const prox = TH.clamp(1 - (q.clear - cn.radio_choque_m) / C.fisicas.pared.aviso_pared_m, 0, 1);
    _t.copy(q.nOut).transformDirection(cam.matrixWorldInverse);
    const ln = Math.hypot(_t.x, _t.y) || 1, pared = { prox, x: _t.x / ln, y: -_t.y / ln };

    const contactos = [];
    H.lista.forEach(h => {
      if (h.destruido || h.detectado || h.prog > 0) return;
      const d = h.centro.distanceTo(s.p); if (d > C.hallazgos.contacto_alcance_m) return;
      _t.copy(h.centro).applyMatrix4(cam.matrixWorldInverse); if (_t.z > -0.5) return;
      _pc.copy(h.centro).project(cam); if (Math.abs(_pc.x) > 1 || Math.abs(_pc.y) > 1) return;
      contactos.push({ x: (_pc.x + 1) / 2 * W, y: (1 - _pc.y) / 2 * Hh, dist: d });
    });

    let calidad = null, mejor = null;
    H.lista.forEach(h => { if (h.enCono && (!mejor || h.prog > mejor.prog)) mejor = h; });
    if (mejor) {
      const v = mejor.qAhora || 0, nota = C.hallazgos.inspeccion.notas.find(n => v >= n.minimo);
      calidad = { v, nota: nota ? nota.nota : "C", consejo: v >= 0.72 ? "" : (mejor.qEnc || 0) < 0.65 ? "CENTRA LA MIRA" : mejor.qDist < 0.5 ? "ACÉRCATE" : "SUAVIZA EL GIRO" };
    }

    // Aviso anticipado de bifurcación
    let avisoBif = "";
    if (q.k === 0 && tubo.bifs) {
      const bf = tubo.bifs.find(b => b.s0 - q.s > 2 && b.s0 - q.s < 46);
      if (bf) avisoBif = bf.lado < 0 ? "◄ BIFURCACIÓN IZQ: RUTA CRÍTICA ×1.5 + ENERGÍA" : "BIFURCACIÓN DER: RUTA CRÍTICA ×1.5 + ENERGÍA ►";
    }

    const pops2D = [];
    popups.forEach(p => {
      _pc.copy(p.p).project(cam);
      if (_pc.z < 1 && Math.abs(_pc.x) < 1.1 && Math.abs(_pc.y) < 1.1) {
        pops2D.push({ x: (_pc.x + 1) / 2 * W, y: (1 - _pc.y) / 2 * Hh, txt: p.txt, col: p.col, t: p.t, t0: p.t0 });
      }
    });

    const fr = C.puntaje.racha_ventana_s, racha = { mult: J.racha, frac: TH.clamp(1 - (J.tiempo - J.tUltimo) / fr, 0, 1) };
    if (racha.frac <= 0) racha.mult = 1;

    TH.HUD.dibujar(hx, {
      W, H: Hh, s, J, puntosVis, popups: pops2D, bifs: tubo.bifs, avisoBif, enCritica: q.k > 0,
      modoEntrada: TH.Entrada.modo(), recarga: J.recarga,
      t: performance.now() / 1000, sAv: J.sMax, L: tubo.L, contactos, calidad, racha, armas, pared, golpe: J.golpe,
      proy, mira, escaneando: s.escaneando, radioCono: Math.tan(cn.escaner.semiangulo_grados * D) / fpvF * Hh / 2, msg, dano: danoT
    });
  }

  // Cámara del Hangar 3D: muestra la nave elegida en vivo dentro del mundo seleccionado y alterna VTOL ⇄ ALA
  function camaraMenu(dt, inp) {
    tMenu += dt;
    const HG = C.camara.hangar, r = tubo.ramales[0], i = Math.min(r.n - 5, Math.round(24 / tubo.ds));
    const base = r.pts[i], yawRuta = Math.atan2(-r.tan[i].x, -r.tan[i].z);
    if (!arrastrandoHangar && (!inp || Math.hypot(inp.ax, inp.ay) < 0.08)) hangarYaw += HG.giro_auto_grados_s * D * dt;
    else if (inp) { hangarYaw -= inp.ax * 1.8 * dt; hangarPitch = TH.clamp(hangarPitch + inp.ay * 1.1 * dt, -0.15, 0.65); }

    const nCfg = C.naves[sel.nave], mo = nCfg.modelo;
    const tam = Math.max(mo.largo_fuselaje_m, mo.envergadura_ala_m) * mo.escala;
    const posNave = _w.copy(base);
    posNave.y += Math.sin(tMenu * 1.9) * 0.045;

    if (modHangar) {
      modHangar.raiz.position.copy(posNave);
      const rollSuave = Math.sin(tMenu * 1.1) * 0.08;
      modHangar.raiz.rotation.set(0, yawRuta, rollSuave, "YXZ");
      const fase = (tMenu % HG.ciclo_demo_s) / HG.ciclo_demo_s;
      const wDemo = fase < 0.45 ? TH.sstep(0.08, 0.25, fase) : 1 - TH.sstep(0.55, 0.72, fase);
      const sDemo = { w: wDemo, T: nCfg.masa_kg * C.fisicas.gravedad_m_s2 * (1.1 + 1.1 * wDemo), v: new V(0, 0, 0) };
      TH.Nave.animar(modHangar, sDemo, dt, null, true);
      const lbl = $("naveModoDemo");
      if (lbl) lbl.textContent = wDemo > 0.6 ? "DEMO: MODO ALA" : wDemo > 0.15 ? "DEMO: TRANSICIÓN" : "DEMO: MODO VTOL";
    }

    const dist = tam * HG.distancia_factor, ang = yawRuta + hangarYaw;
    // Ligeramente desplazada para que la nave quede encuadrada en la zona derecha libre del Hangar
    const foco = _t.copy(posNave).addScaledVector(TH.derecha(ang, _rt), -tam * 0.22);
    cam.position.set(
      foco.x + Math.sin(ang) * Math.cos(hangarPitch) * dist,
      foco.y + Math.sin(hangarPitch) * dist + HG.altura_m * 0.35,
      foco.z + Math.cos(ang) * Math.cos(hangarPitch) * dist
    );
    cam.up.set(0, 1, 0); cam.lookAt(foco);
    if (cam.fov !== HG.fov_grados) { cam.fov = HG.fov_grados; cam.updateProjectionMatrix(); }
    luzFoco.position.copy(cam.position).add(new V(0, 1.4, 0)); luzFoco.target.position.copy(posNave);
    luzPunto.position.copy(posNave).add(new V(-0.8, 0.9, 0.6));
    TH.Hallazgos.actualizar(H, tubo, tMenu, dt, null);
  }

  // ---------------- Construcción de Menús ----------------
  function retratos() {
    const out = {};
    try {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(192, 192);
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x182830, 1.25));
      const dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(1.2, 2.2, -1.2); sc.add(dl);
      const cm = new THREE.PerspectiveCamera(30, 1, 0.01, 30);
      for (const k in C.naves) {
        const md = TH.Nave.crearModelo(C.naves[k]); sc.add(md.raiz);
        md.ductos.forEach(d => { if (d.inclina) d.piv.rotation.x = -0.45; });
        const mo = C.naves[k].modelo, t = Math.max(mo.largo_fuselaje_m, mo.envergadura_ala_m) * mo.escala;
        cm.position.set(0.88, 0.62, -0.92).normalize().multiplyScalar(t * 2.95); cm.lookAt(0, 0, -t * 0.08);
        r.render(sc, cm); out[k] = r.domElement.toDataURL("image/png"); TH.liberar(md.raiz);
      }
      r.dispose(); if (r.forceContextLoss) r.forceContextLoss();
    } catch (e) { console.warn("Retratos de naves:", e); }
    return out;
  }

  function construirMenu() {
    const img = retratos(), cont = $("naves");
    cont.innerHTML = "";
    for (const k in C.naves) {
      const n = C.naves[k], b = document.createElement("button");
      b.type = "button"; b.className = "ship-card"; b.dataset.v = k;
      const dots = [1, 2, 3].map(i => `<i class="${i <= n.dificultad ? "on" : ""}"></i>`).join("");
      const pVel = TH.clamp((TH.Nave.velMax(n) - 14) / 15 * 100, 22, 100);
      const pAgi = TH.clamp((n.giro_actitud_max_grados_s - 220) / 340 * 100, 22, 100);
      const pFue = TH.clamp((n.arma.cadencia_disparos_s * n.arma.dano) / 12 * 100, 25, 100);
      const pBat = TH.clamp(n.bateria_Wh / 150 * 100, 25, 100);
      b.innerHTML = `<img alt="${n.nombre}" src="${img[k] || ""}">` +
        `<div><div class="ship-head"><span class="ship-name">${n.nombre}</span><span class="diff-dots" title="Dificultad">${dots}</span></div>` +
        `<div class="ship-bars">` +
        [["VEL", pVel], ["AGI", pAgi], ["ARMA", pFue], ["BAT", pBat]].map(([l, p]) => `<div class="sbar"><span>${l}</span><div><b style="width:${p.toFixed(0)}%"></b></div></div>`).join("") +
        `</div></div>`;
      b.onclick = () => { sel.nave = k; guardarLS("th_nave", k); TH.Sonido.init(); TH.Sonido.ui(); prepararHangar(); syncMenu(); };
      cont.appendChild(b);
    }

    $("segCam").querySelectorAll("button").forEach(b => b.onclick = () => {
      sel.cam = b.dataset.v; guardarLS("th_cam", sel.cam); TH.Sonido.init(); TH.Sonido.ui(); syncMenu();
    });

    const renderMundos = () => {
      $("segMundo").innerHTML = Object.keys(C.mundos).map(k => {
        const m = C.mundos[k], rk = leerLS(`th_rank_${k}`, "");
        return `<button type="button" class="world-card" data-v="${k}" style="--wcol:${m.color_guia}">` +
          `<div class="w-top"><span class="w-tag">${m.entorno || "TÚNEL"}</span>` +
          `<span class="w-rank ${rk ? "has" : ""}">${rk || "—"}</span></div>` +
          `<div class="w-name">${m.nombre}</div></button>`;
      }).join("");
      $("segMundo").querySelectorAll("button").forEach(b => b.onclick = () => {
        sel.mundo = b.dataset.v; guardarLS("th_mundo", sel.mundo); TH.Sonido.init(); TH.Sonido.ui();
        construirMundo(sel.semilla); prepararHangar(); syncMenu();
      });
    };
    renderMundos();
    construirMenu.actualizarMundos = renderMundos;

    $("semilla").value = sel.semilla;
    $("semilla").onchange = () => {
      const v = parseInt($("semilla").value, 10);
      if (v >= 0) { sel.semilla = v; construirMundo(v); prepararHangar(); syncMenu(); }
    };
    $("btnAzar").onclick = () => {
      sel.semilla = (Math.random() * 99999) | 0; $("semilla").value = sel.semilla;
      TH.Sonido.init(); TH.Sonido.ui(); construirMundo(sel.semilla); prepararHangar(); syncMenu();
    };
    $("btnIniciar").onclick = () => { TH.Sonido.init(); nuevaPartida(); capturar(); };
    $("btnSeguir").onclick = continuar;
    $("btnReiniciar").onclick = () => { nuevaPartida(); capturar(); };
    $("btnMenu").onclick = alMenu; $("btnMenu2").onclick = alMenu;
    $("btnOtra").onclick = () => { nuevaPartida(); capturar(); };
    $("btnOtraAzar").onclick = () => {
      sel.semilla = (Math.random() * 99999) | 0; $("semilla").value = sel.semilla;
      nuevaPartida(); capturar();
    };

    $("btnSonidoMenu").onclick = () => {
      TH.Sonido.init(); const on = TH.Sonido.alternar();
      $("btnSonidoMenu").textContent = on ? "🔊 Sonido" : "🔇 Silencio";
    };
    $("btnAbrirAyuda").onclick = () => { $("modalAyuda").hidden = false; };
    $("btnAyudaPausa").onclick = () => { $("modalAyuda").hidden = false; };
    $("btnCerrarAyuda").onclick = () => { $("modalAyuda").hidden = true; };

    const K = C.controles.teclado, nom = c => c.replace(/^Key/, "").replace("ShiftLeft", "Shift").replace("Space", "Espacio").replace("Escape", "Esc");
    const colPad = [
      ["Stick izquierdo", "Mover e impulsar"],
      ["Stick derecho", "Apuntar y orientar caza"],
      ["Cruceta ↑ / ↓", "Subir / bajar vertical"],
      ["LT (mantener)", "Escanear y fijar hasta 4 blancos"],
      ["RT", "Cañón principal"],
      ["A / X", "Misil guiado / Racimo de 4"],
      ["LB / RB", "Escudo / Sobrecarga de ataque"],
      ["B", "Hipervelocidad automática"],
      ["Y · Menú · Vista", "Cámara · Pausa · Reiniciar"]
    ];
    const colTec = [
      [[K.adelante, K.izquierda, K.atras, K.derecha].map(nom).join(" "), "Mover e impulsar"],
      ["Ratón o Flechas", "Apuntar y orientar caza"],
      [`${nom(K.subir)} / ${nom(K.bajar)}`, "Subir / bajar vertical"],
      [`Clic der. o ${nom(K.escanear)}`, "Escanear y fijar hasta 4 blancos"],
      [`Clic izq. o ${nom(K.disparar)}`, "Cañón principal"],
      [`${nom(K.misil_guiado)} / ${nom(K.misil_racimo)}`, "Misil guiado / Racimo de 4"],
      [`${nom(K.escudo)} / ${nom(K.sobrecarga)}`, "Escudo / Sobrecarga de ataque"],
      [nom(K.hipervelocidad), "Hipervelocidad automática"],
      [`${nom(K.camara)} · Esc · ${nom(K.reiniciar)}`, "Cámara · Pausa · Reiniciar"]
    ];
    $("ayuda").innerHTML = [
      ["🎮 Control Xbox / Gamepad", colPad],
      ["⌨ Teclado y Ratón", colTec]
    ].map(([tit, filas]) => `<div class="ctrl-box"><h3>${tit}</h3>` +
      filas.map(([k, d]) => `<div class="ctrl-row"><span>${d}</span><kbd>${k}</kbd></div>`).join("") + `</div>`).join("");

    syncMenu();
  }

  function syncMenu() {
    if (construirMenu.actualizarMundos) {
      $("segMundo").querySelectorAll(".world-card").forEach(b => {
        const k = b.dataset.v, rk = leerLS(`th_rank_${k}`, "");
        const sp = b.querySelector(".w-rank");
        if (sp) { sp.textContent = rk || "—"; sp.className = "w-rank " + (rk ? "has" : ""); }
      });
    }
    $("naves").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === sel.nave));
    $("segCam").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === sel.cam));
    $("segMundo").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === sel.mundo));
    $("mundoDesc").textContent = C.mundos[sel.mundo].descripcion;

    const nv = C.naves[sel.nave];
    $("naveRol").textContent = nv.rol || "CAZA VTOL";
    $("naveNombre").textContent = nv.nombre;
    $("naveUso").textContent = nv.uso;

    const rec = +leerLS(`th_record_${sel.mundo}_${sel.semilla}_${sel.nave}`, "0");
    $("menuRecord").textContent = rec > 0 ? `★ Récord ruta: ${rec.toLocaleString("es-CO")}` : "";
  }

  function mostrar(id) { ["menu", "pausa", "fin"].forEach(k => $(k).hidden = k !== id); navIdx = 0; navFoco(); }

  // Navegación completa con control o flechas en Hangar, Pausa y Fin
  let navIdx = 0, stickPrev = 0;
  function navItems() {
    if (!$("modalAyuda").hidden) return [...$("modalAyuda").querySelectorAll("button")];
    const ov = ["pausa", "fin", "menu"].map($).find(e => !e.hidden);
    return ov ? [...ov.querySelectorAll("button")].filter(e => e.offsetParent !== null) : [];
  }
  function navFoco() { const it = navItems(); it.forEach((e, i) => e.classList.toggle("padfocus", padVisto && i === navIdx)); }
  function navMenus(inp) {
    if (!$("modalAyuda").hidden && (inp.ev.has("volver") || inp.ev.has("pausa"))) { $("modalAyuda").hidden = true; return; }
    const it = navItems(); if (!it.length) return;
    let mov = 0;
    if (inp.ev.has("abajo") || inp.ev.has("derecha")) mov = 1;
    if (inp.ev.has("arriba") || inp.ev.has("izquierda")) mov = -1;
    const sy = Math.abs(inp.my) > 0.6 ? -Math.sign(inp.my) : Math.abs(inp.mx) > 0.6 ? Math.sign(inp.mx) : 0;
    if (inp.pad && sy !== stickPrev && sy !== 0) mov = sy;
    stickPrev = inp.pad ? sy : 0;
    if (mov) { navIdx = (navIdx + mov + it.length) % it.length; navFoco(); it[navIdx].focus({ preventScroll: false }); }
    if (inp.ev.has("aceptar") && (inp.pad || document.activeElement === document.body)) { TH.Sonido.init(); (it[navIdx] || it[0]).click(); }
    if (estado === "pausa" && (inp.ev.has("volver") || (inp.ev.has("pausa") && performance.now() - tPausa > 300))) continuar();
    if (estado === "fin" && inp.ev.has("reiniciar")) nuevaPartida();
  }

  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(C.fisicas.dt_max_cuadro_s, (t - last) / 1000 || 0.016); last = t;
    const inp = TH.Entrada.leer();
    if (inp.pad && !padVisto) {
      padVisto = true;
      const pill = $("padEstado");
      pill.textContent = "🎮 Control conectado"; pill.classList.add("on");
      navFoco();
    }
    if (inp.ev.has("sonido")) {
      TH.Sonido.init(); const on = TH.Sonido.alternar();
      $("btnSonidoMenu").textContent = on ? "🔊 Sonido" : "🔇 Silencio";
      flash(on ? "Sonido activado" : "Sonido apagado");
    }
    if (estado === "jugando") jugar(dt, inp);
    else {
      navMenus(inp); msg.t -= dt;
      if (estado === "menu") camaraMenu(dt, inp);
      if (estado !== "jugando" && cn) { TH.Sonido.rotor(0, false, cn.sonido); TH.Sonido.escaner(false); }
    }
    render(dt);
  }

  function avanzar(seg, mando, eventos) {
    const dt = 1 / 60;
    for (let k = 0; k < seg / dt && estado === "jugando"; k++) {
      jugar(dt, Object.assign({ mx: 0, my: 0, vert: 0, ax: 0, ay: 0, rdx: 0, rdy: 0, escanear: false, disparar: false, ev: new Set(k === 0 ? eventos || [] : []) }, mando || {}));
    }
    render(dt);
  }

  TH.Juego = { estado: () => estado, s: () => s, J: () => J, tubo: () => tubo, H: () => H, nuevaPartida, avanzar, sel };
  init();
})();
