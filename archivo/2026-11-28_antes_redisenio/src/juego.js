// Bucle del juego: menú con selector de naves, partida (física en pasos fijos con interpolación, como el simulador
// original), escaneo y disparos, puntaje, cámaras en tercera persona y FPV, pausa y pantalla final.
(function () {
  const C = CONFIG, D = TH.D, V = THREE.Vector3, $ = id => document.getElementById(id);
  const leerLS = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const guardarLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };

  let renderer, scene, cam, luzFoco, luzPunto, luzCielo, luzSol, corredorT = -99, fx, tubo = null, H = null, mod = null, s = null, cn = null, J = null;
  let estado = "menu", acc = 0, last = 0, cadT = 0, danoT = 0, tMenu = 0, alertaT = 0, tPausa = 0, bloqueado = false, padVisto = false;
  const sel = { nave: leerLS("th_nave", "aguja"), cam: leerLS("th_cam", C.camara.inicial), semilla: C.tubo.semilla, mundo: leerLS("th_mundo", C.mundo_inicial) };
  if (!C.naves[sel.nave]) sel.nave = Object.keys(C.naves)[0];
  if (!C.mundos[sel.mundo]) sel.mundo = Object.keys(C.mundos)[0];
  const msg = { txt: "", t: 0, col: null }, hudC = $("hud"), hx = hudC.getContext("2d");
  const camEst = { h: [] }, camQ = { c: new V(), nOut: new V(), tan: new V() }, balaQ = { c: new V(), nOut: new V(), tan: new V() };
  const _aim = new V(), _o = new V(), _w = new V(), _t = new V(), _rt = new V();

  function flash(txt, col) { msg.txt = txt; msg.t = 2.2; msg.col = col || null; }

  // ---------------- Escena ----------------
  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    $("view").appendChild(renderer.domElement);
    scene = new THREE.Scene();
    const ap = C.tubo.apariencia;
    scene.background = new THREE.Color();
    scene.fog = new THREE.Fog(0, ap.niebla_cerca_m, ap.niebla_lejos_m);
    luzCielo = new THREE.HemisphereLight(0x9fd8c8, 0x101410, 0.35); scene.add(luzCielo);
    luzSol = new THREE.DirectionalLight(0xffffff, 0); scene.add(luzSol, luzSol.target);
    cam = new THREE.PerspectiveCamera(C.camara.tercera.fov_grados, 1, C.camara.cerca_m, C.camara.lejos_m);
    luzFoco = new THREE.SpotLight(0xe8fff6, 2.4, 70, 0.55, 0.5, 1.2); scene.add(luzFoco, luzFoco.target);
    luzPunto = new THREE.PointLight(0xbfffe8, 0.7, 7, 1.5); scene.add(luzPunto);
    fx = TH.Efectos.crear(scene);
    addEventListener("resize", resize); resize();
    construirMenu();
    construirMundo(sel.semilla);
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
    hudC.width = W * dpr; hudC.height = Hh * dpr; hudC.style.width = W + "px"; hudC.style.height = Hh + "px"; hx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function construirMundo(semilla) {
    if (tubo && tubo.grupo) TH.liberar(tubo.grupo);
    if (H) TH.liberar(H.grupo);
    const mu = C.mundos[sel.mundo];
    scene.background.set(mu.color_niebla); scene.fog.color.set(mu.color_niebla);
    // Luces, niebla y alcance de la cámara: dentro del tubo (oscuro, con el foco de la nave) o al aire libre
    const AB = mu.abierto, apT = C.tubo.apariencia;
    scene.fog.near = AB ? AB.niebla_cerca_m : apT.niebla_cerca_m; scene.fog.far = AB ? AB.niebla_lejos_m : apT.niebla_lejos_m;
    cam.far = AB ? AB.camara_lejos_m : C.camara.lejos_m; cam.updateProjectionMatrix();
    luzCielo.intensity = AB ? AB.luz_cielo : 0.35; luzCielo.color.set(AB ? AB.cielo_horizonte : 0x9fd8c8); luzCielo.groundColor.set(AB ? AB.color_suelo : 0x101410);
    luzSol.intensity = AB ? AB.luz_sol : 0; if (AB) luzSol.color.set(AB.sol_color);
    luzFoco.intensity = AB ? AB.foco_nave : 2.4; luzPunto.intensity = AB ? 0 : 0.7;
    tubo = TH.Tubo.generar(C.tubo, semilla, mu); TH.Tubo.construirMallas(tubo, scene);
    if (AB) { luzSol.position.copy(tubo.dirSol).multiplyScalar(200); luzSol.target.position.set(0, 0, 0); }
    H = TH.Hallazgos.generar(tubo, C.hallazgos, semilla * 7 + 13, scene);
    tubo.semilla = semilla; camEst.h = [];
  }
  function prepararNave() {
    if (mod) { TH.Nave.liberarEstelas(mod); TH.liberar(mod.raiz); }
    cn = C.naves[sel.nave]; mod = TH.Nave.crearModelo(cn); scene.add(mod.raiz); TH.Nave.crearEstelas(mod, scene);
    // Escudo: cáscara facetada alrededor de la nave
    mod.escudo = new THREE.Mesh(new THREE.IcosahedronGeometry(cn.radio_choque_m * 1.15, 1), new THREE.MeshBasicMaterial({ color: C.armas.poderes.escudo.color, wireframe: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    mod.escudo.visible = false; mod.raiz.add(mod.escudo);
  }
  // Puntos ganados: suman al puntaje, cargan los poderes y recargan los misiles
  function ganar(pts) {
    J.puntos += pts; if (pts <= 0) return;
    const AR = C.armas, PO = AR.poderes, antes = J.poder;
    J.poder = Math.min(PO.carga_max, J.poder + pts / PO.puntos_por_unidad);
    [["hipervelocidad", "B"], ["escudo", "LB"], ["sobrecarga", "RB"]].forEach(([k, b]) => {   // aviso cuando un poder queda listo
      if (antes < PO[k].costo && J.poder >= PO[k].costo) { flash(`${PO[k].nombre.toUpperCase()} LISTO · ${b}`, PO[k].color); TH.Sonido.fijado(); }
    });
    ["guiado", "racimo"].forEach(k => {
      const mc = AR.misiles[k]; J.acum[k] += pts;
      while (J.acum[k] >= mc.puntos_por_recarga) { J.acum[k] -= mc.puntos_por_recarga; if (J.misiles[k] < mc.maximo) { J.misiles[k]++; flash(`+1 ${mc.nombre}`, mc.color); } }
    });
  }
  // Blanco para la fijación o para un misil: el hallazgo vivo más centrado en el cono, a la vista
  const _bv = new V();
  function elegirBlanco(o, dir, semi, alcance, excluir) {
    let mejor = null, mc = Math.cos(semi * D);
    for (const h of H.lista) {
      if (h.destruido || (excluir && excluir.includes(h))) continue;
      _bv.subVectors(h.centro, o); const d = _bv.length(); if (d > alcance || d < 0.3) continue;
      const c = _bv.dot(dir) / d; if (c < mc) continue;
      if (TH.Tubo.rayo(tubo, o, _bv.divideScalar(d), d, s.est) < d - 0.9) continue;   // tapado por la pared
      mc = c; mejor = h;
    }
    return mejor;
  }

  // ---------------- Partida ----------------
  function nuevaPartida() {
    construirMundo(sel.semilla); prepararNave();
    const r = tubo.ramales[0], i0 = Math.round(12 / tubo.ds);
    s = TH.Nave.nuevoEstado(cn, r.pts[i0], Math.atan2(-r.tan[i0].x, -r.tan[i0].z));
    TH.Tubo.consulta(tubo, s.p, s.est, s.q);
    const AR = C.armas;
    J = { puntos: 0, insp: 0, racha: 1, tUltimo: -99, base: 0, centro: 0, penal: 0, tiempo: 0, disparos: 0, aciertos: 0, toques: 0, eliminados: 0, detectados: 0, elimDetect: 0, sMax: s.q.s,
      poder: AR.poderes.carga_inicial, misiles: { guiado: AR.misiles.guiado.inicial, racimo: AR.misiles.racimo.inicial }, acum: { guiado: 0, racimo: 0 } };
    s.escudoT = 0; s.sobreT = 0; s.hiperT = 0; s.blanco = null; corredorT = -99;
    mod.escudo.visible = false;
    TH.Efectos.limpiar(fx); acc = 0; cadT = 0; danoT = 0; s.camPos = null; camEst.h = [];
    estado = "jugando"; mostrar(null); tPausa = performance.now();
    flash("Escanea con LT (clic derecho) y elimina con RT (clic izquierdo)");
  }
  function pausar() {
    if (estado !== "jugando") return;
    estado = "pausa"; tPausa = performance.now(); mostrar("pausa");
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function continuar() { estado = "jugando"; mostrar(null); acc = 0; tPausa = performance.now(); capturar(); }
  function alMenu() {
    estado = "menu"; mostrar("menu");
    if (document.pointerLockElement) document.exitPointerLock();
    if (mod) { TH.Nave.liberarEstelas(mod); TH.liberar(mod.raiz); mod = null; }
    s = null; TH.Efectos.limpiar(fx); construirMundo(sel.semilla);
  }

  function jugar(dt, inp) {
    if (inp.ev.has("pausa") && performance.now() - tPausa > 300) { pausar(); return; }
    if (inp.ev.has("reiniciar")) { nuevaPartida(); return; }
    if (inp.ev.has("camara")) { sel.cam = sel.cam === "fpv" ? "tercera" : "fpv"; guardarLS("th_cam", sel.cam); s.camPos = null; flash(sel.cam === "fpv" ? "Cámara FPV" : "Cámara en tercera persona"); }
    // Mira: stick derecho (con expo), flechas o ratón
    const ap = cn.apuntado, ex = x => x * (1 - ap.expo) + ap.expo * x * x * x, R = C.controles.raton;
    const yaw0 = s.aimYaw, pit0 = s.aimPitch;
    s.aimYaw -=ex(inp.ax) * ap.giro_max_grados_s * D * dt + inp.rdx * R.sensibilidad_grados_px * D;
    s.aimPitch += ex(inp.ay) * ap.cabeceo_max_grados_s * D * dt - inp.rdy * R.sensibilidad_grados_px * D * (R.invertir_y ? -1 : 1);
    const pm = C.controles.mira.cabeceo_max_grados * D; s.aimPitch = TH.clamp(s.aimPitch, -pm, pm);
    s.giroMira = Math.hypot(s.aimYaw - yaw0, s.aimPitch - pit0) / Math.max(dt, 1e-3) / D;   // °/s, para la estabilidad
    // Física en pasos fijos
    const h = C.fisicas.paso_fisica_s, Pp = C.fisicas.pared, P = C.puntaje, mando = { mx: inp.mx, my: inp.my, vert: inp.vert };
    acc += dt;
    while (acc >= h) {
      acc -= h; s.pp.copy(s.p);
      if (s.hiperT > 0) { pasoHiper(h); pasoBalas(h); pasoMisiles(h); avance(P); continue; }
      const ct = TH.Nave.paso(s, cn, mando, h, tubo);
      if (tubo.ab) corredor(h);
      if (ct && ct.nuevo) toque(ct.vn, _w.copy(s.p).addScaledVector(s.q.nOut, cn.radio_choque_m));
      const ob = TH.Hallazgos.chocarObstrucciones(H, s, cn.radio_choque_m);
      if (ob) { if (s.toqueCd <= 0) { if (!(s.escudoT > 0)) s.E -= Pp.dano_base_Wh + Pp.dano_por_m_s_Wh * ob.vn; toque(ob.vn, ob.h.centro); } s.toqueCd = Pp.enfriamiento_toque_s; }
      const ch = TH.Hallazgos.chorros(H, s.p);
      if (ch) { s.v.addScaledVector(ch.F, h / cn.masa_kg); if (!(s.escudoT > 0)) { s.E -= ch.dano * h; danoT = Math.max(danoT, 0.25); } }
      pasoBalas(h); pasoMisiles(h);
      avance(P);
    }
    // Poderes (LB defensa, RB ataque, B hipervelocidad): cuestan carga, que se gana con puntos
    const PO = C.armas.poderes;
    s.escudoT = Math.max(0, s.escudoT - dt); s.sobreT = Math.max(0, s.sobreT - dt);
    if (s.hiperT > 0) {
      s.hiperT -= dt;
      for (let k = 0; k < 8; k++) {   // estelas de velocidad: puntos quietos que la cámara deja atrás
        const a = Math.random() * 6.28, rr = 0.6 + Math.random() * 1.6;
        _w.copy(s.v).multiplyScalar(0.25 + Math.random() * 0.3).add(s.p).addScaledVector(s.q.lat, Math.cos(a) * rr).addScaledVector(s.q.up, Math.sin(a) * rr);
        TH.Efectos.chispas(fx, _w, k % 3 ? "#ffffff" : cn.modelo.color_estela, 1, 0.05, 0.35);
      }
      if (s.hiperT <= 0) { s.hiperT = 0; s.v.setLength(Math.min(s.v.length(), TH.Nave.velMax(cn) * 0.8)); flash("Fin de la hipervelocidad"); }
    }
    [["escudo", "escudoT"], ["sobrecarga", "sobreT"], ["hipervelocidad", "hiperT"]].forEach(([k, campo]) => {
      if (!inp.ev.has(k)) return;
      const pc = PO[k];
      if (s[campo] > 0 || J.poder < pc.costo) { TH.Sonido.negado(); flash(s[campo] > 0 ? `${pc.nombre} ya activo` : `${pc.nombre}: falta carga (${Math.floor(J.poder)} / ${pc.costo})`, "#ffc24d"); return; }
      J.poder -= pc.costo; s[campo] = pc.duracion_s; TH.Sonido[k](); flash(`${pc.nombre} ${pc.duracion_s} s`, pc.color);
    });
    mod.escudo.visible = s.escudoT > 0;
    if (mod.escudo.visible) { mod.escudo.rotation.y += dt * 1.5; mod.escudo.material.opacity = 0.25 + 0.25 * Math.sin(J.tiempo * 10) + (s.escudoT < 1.5 ? 0.2 * Math.sin(J.tiempo * 30) : 0); }
    s.rp.lerpVectors(s.pp, s.p, acc / h);
    J.tiempo += dt;
    // Fijación: con el gatillo izquierdo la mira se va sola al hallazgo más centrado; sin él, no hay blanco
    TH.dir(s.aimYaw, s.aimPitch, _aim); _o.copy(s.p).addScaledVector(_aim, 0.35 * cn.modelo.escala);
    const escaneando = inp.escanear && s.E > 0, FJ = C.armas.fijacion;
    if (escaneando) {
      const semi = cn.escaner.semiangulo_grados * FJ.semiangulo_factor, alc = cn.escaner.alcance_m * FJ.alcance_factor;
      const b = s.blanco;
      const sigue = b && !b.destruido && b.centro.distanceTo(_o) < alc && _bv.subVectors(b.centro, _o).normalize().dot(_aim) > Math.cos(semi * 1.4 * D);
      if (!sigue) { s.blanco = elegirBlanco(_o, _aim, semi, alc); if (s.blanco) TH.Sonido.fijado(); }
    } else s.blanco = null;
    // Disparo: hacia el blanco fijado (guiado) o derecho hacia la mira
    cadT -= dt;
    const sobre = s.sobreT > 0;
    if (inp.disparar && cadT <= 0 && s.E > 0) {
      const b = fx.balas.find(b => !b.vivo);
      if (b) {
        const A = cn.arma, col = sobre ? PO.sobrecarga.color : cn.modelo.color_estela;
        const dirB = s.blanco ? _t.subVectors(s.blanco.centro, _o).normalize() : _aim;
        b.vivo = true; b.p.copy(_o); b.v.copy(dirB).multiplyScalar(A.velocidad_proyectil_m_s).add(s.v); b.vida = A.vida_proyectil_s;
        b.dano = A.dano * (sobre ? PO.sobrecarga.factor_dano : 1); b.blanco = s.blanco;
        b.est.h = s.est.h.slice(); b.m.visible = true; b.m.material.color.set(col); b.gl.material.color.set(col);
        J.disparos++; s.E -= A.energia_disparo_Wh; TH.Sonido.disparo(); cadT = 1 / (A.cadencia_disparos_s * (sobre ? PO.sobrecarga.factor_cadencia : 1));
      }
    }
    // Misiles: A guiado, X racimo
    if (inp.ev.has("misil_guiado")) lanzar("guiado");
    if (inp.ev.has("misil_racimo")) lanzar("racimo");
    // Escaneo
    if (escaneando) {
      s.E -= cn.escaner.potencia_W * dt / 3600;
      const I = C.hallazgos.inspeccion;
      s.estab = Math.min(TH.clamp(1 - s.v.length() / I.velocidad_estable_m_s, 0, 1), TH.clamp(1 - s.giroMira / I.giro_estable_grados_s, 0, 1));
      TH.Hallazgos.escanear(H, tubo, _o, _aim, cn.escaner, dt, s.est, s.estab).forEach(hh => {
        const pts = Math.round(hh.cfg.puntos * I.puntos_factor * hh.nota.factor);
        J.detectados++; J.insp += pts; ganar(pts); TH.Sonido.detectado();
        flash(`${hh.cfg.nombre} inspeccionada · ${hh.nota.nota} +${pts}`, hh.cfg.color);
      });
    } else H.lista.forEach(hh => { hh.enCono = false; TH.Hallazgos.decaer(hh, dt * 2); });
    let pr = 0; H.lista.forEach(hh => { if (hh.enCono) pr = Math.max(pr, hh.prog); });
    TH.Sonido.escaner(escaneando, pr);
    s.escaneando = escaneando;
    TH.Hallazgos.actualizar(H, tubo, J.tiempo, dt);
    // Sonido del rotor y alertas
    const emp = s.T / (cn.empuje_peso * cn.masa_kg * C.fisicas.gravedad_m_s2);
    TH.Sonido.rotor(TH.clamp(emp, 0, 1), s.E > 0, cn.sonido);
    alertaT -= dt; if (s.E / s.Emax * 100 < C.sonido.alerta_bateria_porciento && alertaT <= 0) { TH.Sonido.alerta(); alertaT = 1; }
    danoT = Math.max(0, danoT - dt * 2.2); msg.t -= dt; if (J.golpe) J.golpe.t -= dt;
    // Fin
    if (s.q.k === 0 && s.q.s >= tubo.L - C.tubo.meta_antes_del_final_m) terminar(true);
    else if (s.E <= 0) terminar(false, "Batería agotada", "La batería es la vida de la nave: se gasta con el empuje, el escáner, los disparos y cada toque.");
  }
  // Mundo abierto: lejos de la ruta, una fuerza suave devuelve la nave (sin daño)
  function corredor(h) {
    const AB = tubo.ab.cfg, q = s.q, fuera = q.d - AB.corredor_m;
    if (fuera <= 0) return;
    _t.subVectors(q.c, s.p).divideScalar(q.d || 1);
    s.v.addScaledVector(_t, AB.fuerza_corredor_1_s2 * fuera * h);
    const vo = -s.v.dot(_t); if (vo > 0) s.v.addScaledVector(_t, vo * Math.min(1, 2 * h));   // frena lo que se aleja
    if (J.tiempo - corredorT > 3) { corredorT = J.tiempo; flash("VUELVE A LA RUTA", "#ffb347"); }
  }
  // Avance por el tubo y bono por ir cerca del centro
  function avance(P) {
    const q = s.q;
    if (q.s > J.sMax) { const av = q.s - J.sMax; J.sMax = q.s; if (av < 1 && q.d / q.rr < P.fraccion_centro) { J.centro += av * P.bono_centro_por_m; ganar(av * P.bono_centro_por_m); } }
  }
  // Hipervelocidad: piloto automático por el eje del tubo, sin daño; lo que se cruce se destruye
  const _hv = new V();
  function pasoHiper(h) {
    const HP = C.armas.poderes.hipervelocidad, q = s.q, r = tubo.ramales[q.k], main = tubo.ramales[0];
    const j = q.i + q.t + HP.anticipacion_m / tubo.ds;
    if (j <= r.n - 1) TH.Tubo.punto(r, j, _hv); else TH.Tubo.punto(main, Math.min(main.n - 1, r.i0 + j), _hv);
    _hv.sub(s.p).normalize();
    s.v.lerp(_t.copy(_hv).multiplyScalar(HP.velocidad_m_s), Math.min(1, h / HP.respuesta_s));
    s.p.addScaledVector(s.v, h);
    // la mira y el fuselaje siguen la trayectoria (sin saltos de ±180° en el rumbo)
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
    if (s.escudoT > 0) { TH.Efectos.chispas(fx, p, C.armas.poderes.escudo.color, 30, 2 + vn, 0.5); TH.Sonido.impacto(); flash("ESCUDO: golpe absorbido", C.armas.poderes.escudo.color); return; }   // el escudo absorbe el toque
    const Pp = C.fisicas.pared; J.golpe = { t: 1.2, pct: (Pp.dano_base_Wh + Pp.dano_por_m_s_Wh * vn) / s.Emax * 100 };
    const P = C.puntaje; J.toques++; J.puntos -= P.penalizacion_toque_pared; J.penal += P.penalizacion_toque_pared;
    danoT = Math.min(1, 0.45 + vn * 0.15); TH.Sonido.pared(vn); TH.Efectos.chispas(fx, p, "#ffb347", 24, 2 + vn, 0.5);
    flash(`Toque −${P.penalizacion_toque_pared}`, "#ffc24d");
  }
  // Corrige el rumbo de un proyectil hacia su blanco, con un giro máximo por paso
  function guiar(b, blanco, giroGrados, h) {
    if (!blanco || blanco.destruido) return;
    const sp = b.v.length(); _t.subVectors(blanco.centro, b.p).normalize().multiplyScalar(sp);
    const ang = b.v.angleTo(_t), mx = giroGrados * D * h;
    b.v.lerp(_t, ang > mx ? mx / ang : 1).setLength(sp);
  }
  function pasoBalas(h) {
    for (const b of fx.balas) {
      if (!b.vivo) continue;
      guiar(b, b.blanco, C.armas.fijacion.giro_disparo_guiado_grados_s, h);
      b.p.addScaledVector(b.v, h); b.vida -= h;
      let hit = TH.Hallazgos.impacto(H, b.p, 0.05), muere = b.vida <= 0;
      if (!hit && !muere) {
        const q = TH.Tubo.consulta(tubo, b.p, b.est, balaQ);
        if (q.clear < 0) { hit = TH.Hallazgos.impacto(H, b.p, 0.05, 0.25); if (!hit) TH.Efectos.chispas(fx, b.p, "#9fb8b0", 8, 1.5, 0.3, _t.copy(q.nOut).negate()); muere = true; }
      }
      if (hit) { J.aciertos++; acierto(hit, b.dano, b.p); muere = true; }
      if (muere) { b.vivo = false; b.m.visible = false; }
    }
  }
  // Misiles: salen hacia el blanco fijado (o buscan uno solos al frente), aceleran, se guían y explotan con daño de área
  function lanzar(tipo) {
    const mc = C.armas.misiles[tipo], MS = C.armas.misiles;
    if (J.misiles[tipo] <= 0) { TH.Sonido.negado(); flash(`Sin ${mc.nombre.toLowerCase()}: se recarga con puntos`, "#ffc24d"); return; }
    J.misiles[tipo]--;
    const usados = [];
    for (let k = 0; k < mc.cantidad; k++) {
      const m = fx.misiles.find(x => !x.vivo); if (!m) break;
      let bl = k === 0 && s.blanco ? s.blanco : elegirBlanco(_o, _aim, MS.busqueda_semiangulo_grados, MS.busqueda_alcance_m, usados);
      if (!bl && usados.length) bl = usados[k % usados.length];   // con menos blancos que misiles, se reparten
      if (bl && !usados.includes(bl)) usados.push(bl);
      const ab = (mc.abanico_grados || 0) * D * (mc.cantidad > 1 ? (k / (mc.cantidad - 1) - 0.5) : 0);
      const dir = TH.dir(s.aimYaw + ab, s.aimPitch + (k % 2 ? 0.08 : -0.08) * (mc.cantidad > 1 ? 1 : 0));
      m.vivo = true; m.cfg = mc; m.blanco = bl; m.p.copy(_o); m.v.copy(dir).multiplyScalar(mc.velocidad_inicial_m_s).add(s.v); m.vida = mc.vida_s; m.est.h = s.est.h.slice();
      m.m.visible = true; m.m.material.color.set(mc.color); m.gl.material.color.set(mc.color);
    }
    TH.Sonido.misil(); flash(`${mc.nombre}${s.blanco ? " al blanco" : " · buscando"}`, mc.color);
  }
  function pasoMisiles(h) {
    for (const m of fx.misiles) {
      if (!m.vivo) continue;
      const mc = m.cfg, sp = Math.min(mc.velocidad_max_m_s, m.v.length() + mc.aceleracion_m_s2 * h); m.v.setLength(sp);
      guiar(m, m.blanco, mc.giro_grados_s, h);
      m.p.addScaledVector(m.v, h); m.vida -= h;
      m.humo -= h; if (m.humo <= 0) { m.humo = 0.025; TH.Efectos.chispas(fx, m.p, "#8a9490", 1, 0.3, 0.6); }
      let boom = m.vida <= 0 || TH.Hallazgos.impacto(H, m.p, 0.1);
      if (!boom && TH.Tubo.consulta(tubo, m.p, m.est, balaQ).clear < 0) boom = true;
      if (boom) explotar(m);
    }
  }
  function explotar(m) {
    const mc = m.cfg; m.vivo = false; m.m.visible = false;
    TH.Efectos.chispas(fx, m.p, mc.color, 60, 5, 0.7); TH.Efectos.destello(fx, m.p, mc.color, mc.radio_explosion_m * 2.2, 0.35); TH.Sonido.explosion();
    for (const h of H.lista) if (!h.destruido && h.centro.distanceTo(m.p) < mc.radio_explosion_m + h.rImpacto) acierto(h, mc.dano, h.centro);
  }
  function acierto(hh, dano, p) {
    TH.Sonido.impacto(); TH.Efectos.chispas(fx, p, hh.cfg.color, 14, 2.5, 0.35);
    if (TH.Hallazgos.danar(H, hh, dano)) {
      const P = C.puntaje;
      J.racha = J.tiempo - J.tUltimo < P.racha_ventana_s ? Math.min(P.racha_max, J.racha + P.racha_paso) : 1; J.tUltimo = J.tiempo;
      const pts = Math.round(TH.Hallazgos.puntos(hh, P) * J.racha);
      ganar(pts); J.base += pts; J.eliminados++; if (hh.detectado) J.elimDetect++;
      TH.Efectos.chispas(fx, hh.centro, hh.cfg.color, 70, 4, 0.9); TH.Efectos.destello(fx, hh.centro, hh.cfg.color, 2.2, 0.4);
      TH.Sonido.destruido(); flash(`+${pts} ${hh.cfg.nombre}${hh.detectado ? " · inspección " + hh.nota.nota : " · sin inspeccionar"}${J.racha > 1 ? " · racha ×" + J.racha.toFixed(2) : ""}`, hh.cfg.color);
    }
  }
  function terminar(ok, titulo, texto) {
    estado = "fin"; TH.Sonido.rotor(0, false, cn.sonido); TH.Sonido.escaner(false);
    if (document.pointerLockElement) document.exitPointerLock();
    const P = C.puntaje, perdidos = H.lista.filter(h => !h.destruido).length, prec = J.disparos ? J.aciertos / J.disparos : 0, pc = TH.clamp(s.E / s.Emax, 0, 1);
    const filas = [["Inspecciones", J.insp], ["Hallazgos eliminados", J.base], ["Navegación por el centro", Math.round(J.centro)], [`Toques (${J.toques})`, -J.penal]];
    if (ok) {
      TH.Sonido.meta();
      filas.push(["Tiempo", Math.round(Math.max(0, P.tiempo_referencia_s - J.tiempo) * P.bono_por_segundo_ahorrado)]);
      filas.push(["Sin toques", J.toques === 0 ? P.bono_sin_toques : 0]);
      filas.push([`Precisión (${(prec * 100).toFixed(0)} %)`, Math.round(P.bono_precision_max * prec)]);
      filas.push([`Batería restante (${(pc * 100).toFixed(0)} %)`, Math.round(pc * 100 * P.bono_bateria_por_porciento)]);
      filas.push([`Hallazgos perdidos (${perdidos})`, -perdidos * P.penalizacion_hallazgo_perdido]);
    }
    const total = Math.round(filas.reduce((a, f) => a + f[1], 0));
    const clave = `th_record_${sel.mundo}_${sel.semilla}_${sel.nave}`, rec = +leerLS(clave, "0");
    const nuevoRec = ok && total > rec; if (nuevoRec) guardarLS(clave, String(total));
    $("finOjo").textContent = ok ? "Tubo completado" : "Fin del vuelo";
    $("finTitulo").textContent = ok ? `Puntaje ${total}` : titulo;
    $("finTexto").textContent = ok ? (nuevoRec ? "¡Nuevo récord para esta nave y este tubo!" : `Récord de esta nave en este tubo: ${Math.max(rec, total)}`) : texto;
    $("finStats").innerHTML = [
      [`${Math.floor(J.tiempo / 60)}:${String(Math.floor(J.tiempo % 60)).padStart(2, "0")}`, "tiempo"],
      [`${J.eliminados} / ${H.total}`, "hallazgos eliminados"],
      [`${J.elimDetect}`, "detectados antes de eliminar"],
      [J.disparos ? `${(prec * 100).toFixed(0)} %` : "—", "precisión"],
      [`${J.toques}`, "toques"],
      [`${Math.round(J.sMax)} m`, "recorrido"]
    ].map(([b, t]) => `<div class="stat"><b>${b}</b><span>${t}</span></div>`).join("");
    $("finTabla").innerHTML = filas.map(([k, v]) => `<div><span>${k}</span><b>${v > 0 ? "+" : ""}${Math.round(v)}</b></div>`).join("") + (ok ? `<div class="tot"><span>Total</span><b>${total}</b></div>` : "");
    mostrar("fin");
  }

  // ---------------- Dibujo ----------------
  function render(dt) {
    if (s && mod) {
      mod.raiz.position.copy(s.rp); TH.Nave.orientar(s, mod.raiz.quaternion);
      TH.dir(s.aimYaw, s.aimPitch, _aim);
      const fpv = sel.cam === "fpv", K = fpv ? C.camara.fpv : C.camara.tercera;
      const fovObj = K.fov_grados + (s.hiperT > 0 ? C.armas.poderes.hipervelocidad.campo_vision_extra_grados : 0);
      if (Math.abs(cam.fov - fovObj) > 0.01) { cam.fov += (fovObj - cam.fov) * Math.min(1, dt / 0.2); cam.updateProjectionMatrix(); }
      if (fpv) {
        cam.position.copy(s.rp).addScaledVector(TH.dir(s.headYaw, 0, _t), K.adelante_m * cn.modelo.escala); cam.position.y += K.altura_m;
        const roll = Math.asin(TH.clamp(s.up.dot(TH.derecha(s.headYaw, _rt)), -1, 1));
        cam.rotation.set(s.aimPitch, s.aimYaw, -roll * K.alabeo_cuerpo_factor, "YXZ");
      } else {
        const want = _w.copy(s.rp).addScaledVector(_aim, -K.distancia_m * cn.modelo.escala); want.y += K.altura_m * cn.modelo.escala;
        // Que la cámara no salga del tubo: se acerca a la nave
        if (TH.Tubo.consulta(tubo, want, camEst, camQ).clear < K.holgura_pared_m) {
          let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; _t.lerpVectors(s.rp, want, m); if (TH.Tubo.consulta(tubo, _t, camEst, camQ).clear < K.holgura_pared_m) hi = m; else lo = m; }
          want.lerpVectors(s.rp, want, lo);
        }
        if (!s.camPos) s.camPos = want.clone(); else s.camPos.lerp(want, Math.min(1, dt / K.suavizado_s));
        cam.position.copy(s.camPos); cam.up.set(0, 1, 0); cam.lookAt(_t.copy(s.rp).addScaledVector(_aim, K.mirar_adelante_m));
      }
      if (danoT > 0) cam.position.add(_t.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * C.camara.sacudida_golpe_m * danoT));   // sacudida al chocar
      luzFoco.position.copy(s.rp).addScaledVector(_aim, 0.3); luzFoco.target.position.copy(s.rp).addScaledVector(_aim, 10);
      luzPunto.position.copy(s.rp); luzPunto.position.y += 0.3;
      TH.Nave.animar(mod, s, estado === "jugando" ? dt : 0, cam, !fpv);
    }
    if (estado !== "pausa") TH.Efectos.actualizar(fx, dt);
    fx.balas.forEach(b => { if (b.vivo) { b.m.position.copy(b.p); b.m.lookAt(_t.copy(b.p).add(b.v)); } });
    fx.misiles.forEach(b => { if (b.vivo) { b.m.position.copy(b.p); b.m.lookAt(_t.copy(b.p).add(b.v)); b.gl.scale.setScalar(0.35 + Math.random() * 0.25); } });
    if (tubo && tubo.cielo) tubo.cielo.position.copy(cam.position);   // el cielo sigue a la cámara
    renderer.render(scene, cam);
    if (s && J && estado !== "menu") dibujarHUD(); else hx.clearRect(0, 0, innerWidth, innerHeight);
  }
  const _pc = new V();
  function dibujarHUD() {
    const W = innerWidth, Hh = innerHeight, q = s.q, fpvF = Math.tan(cam.fov * D / 2);
    // Punto al que apunta la mira (pared u obstrucción)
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
    // Con un blanco fijado, la cruz con el punto se va sobre él
    if (s.blanco && !s.blanco.destruido) {
      _pc.copy(s.blanco.centro).project(cam);
      if (_pc.z < 1 && Math.abs(_pc.x) < 1 && Math.abs(_pc.y) < 1) { mira.x = (_pc.x + 1) / 2 * W; mira.y = (1 - _pc.y) / 2 * Hh; mira.dist = s.blanco.centro.distanceTo(_o); mira.fijado = s.blanco.cfg.nombre; mira.col = s.blanco.cfg.color; }
    }
    const AR = C.armas, armas = {
      poder: J.poder, poderMax: AR.poderes.carga_max, misiles: J.misiles, maxMis: { guiado: AR.misiles.guiado.maximo, racimo: AR.misiles.racimo.maximo },
      escudo: { t: s.escudoT, dur: AR.poderes.escudo.duracion_s, costo: AR.poderes.escudo.costo, col: AR.poderes.escudo.color },
      sobre: { t: s.sobreT, dur: AR.poderes.sobrecarga.duracion_s, costo: AR.poderes.sobrecarga.costo, col: AR.poderes.sobrecarga.color },
      hiper: { t: s.hiperT, dur: AR.poderes.hipervelocidad.duracion_s, costo: AR.poderes.hipervelocidad.costo, col: AR.poderes.hipervelocidad.color },
      vel: s.v.length(),
      colG: AR.misiles.guiado.color, colR: AR.misiles.racimo.color
    };
    // Hallazgos detectados o en escaneo
    const proy = [];
    H.lista.forEach(h => {
      if (h.destruido || !(h.detectado || h.prog > 0)) return;
      const d = h.centro.distanceTo(cam.position); if (d > 70) return;
      _t.copy(h.centro).applyMatrix4(cam.matrixWorldInverse);
      const e = { col: h.cfg.color, nombre: h.cfg.nombre, nota: h.nota ? h.nota.nota : "", dist: d, vida: h.vida, vidaMax: h.vidaMax || h.cfg.vida, detectado: h.detectado, prog: Math.min(1, h.prog) };
      _pc.copy(h.centro).project(cam);
      if (_t.z < -0.1 && Math.abs(_pc.x) <= 1 && Math.abs(_pc.y) <= 1) {
        e.x = (_pc.x + 1) / 2 * W; e.y = (1 - _pc.y) / 2 * Hh; e.r = TH.clamp(h.rImpacto / -_t.z * (Hh / 2) / fpvF, 10, 90);
      } else {
        if (!h.detectado || d > 40 || _t.z > 0) return;   // flechas solo para los que quedan adelante, fuera de la vista
        const nx = _t.x, ny = _t.y;
        const ang = Math.atan2(-ny, nx), mx = W / 2 - 30, my = Hh / 2 - 30, k = Math.min(mx / Math.abs(Math.cos(ang) || 1e-6), my / Math.abs(Math.sin(ang) || 1e-6));
        e.fuera = true; e.ang = ang; e.x = W / 2 + Math.cos(ang) * k; e.y = Hh / 2 + Math.sin(ang) * k;
      }
      proy.push(e);
    });
    // Pared cerca: dirección de la pared en pantalla e intensidad del aviso
    const prox = TH.clamp(1 - (q.clear - cn.radio_choque_m) / C.fisicas.pared.aviso_pared_m, 0, 1);
    _t.copy(q.nOut).transformDirection(cam.matrixWorldInverse);
    const ln = Math.hypot(_t.x, _t.y) || 1, pared = { prox, x: _t.x / ln, y: -_t.y / ln };
    // Contactos del sensor: hallazgos al frente, en pantalla y aún sin escanear
    const contactos = [];
    H.lista.forEach(h => {
      if (h.destruido || h.detectado || h.prog > 0) return;
      const d = h.centro.distanceTo(s.p); if (d > C.hallazgos.contacto_alcance_m) return;
      _t.copy(h.centro).applyMatrix4(cam.matrixWorldInverse); if (_t.z > -0.5) return;
      _pc.copy(h.centro).project(cam); if (Math.abs(_pc.x) > 1 || Math.abs(_pc.y) > 1) return;
      contactos.push({ x: (_pc.x + 1) / 2 * W, y: (1 - _pc.y) / 2 * Hh, dist: d });
    });
    // Calidad de la inspección en curso (el hallazgo con más avance dentro del cono)
    let calidad = null, mejor = null;
    H.lista.forEach(h => { if (h.enCono && (!mejor || h.prog > mejor.prog)) mejor = h; });
    if (mejor) {
      const v = mejor.qAhora || 0, nota = C.hallazgos.inspeccion.notas.find(n => v >= n.minimo);
      calidad = { v, nota: nota ? nota.nota : "C", consejo: v >= 0.75 ? "" : mejor.qDist < mejor.qEst ? "ACÉRCATE" : "ESTABILIZA" };
    }
    const fr = C.puntaje.racha_ventana_s, racha = { mult: J.racha, frac: TH.clamp(1 - (J.tiempo - J.tUltimo) / fr, 0, 1) };
    if (racha.frac <= 0) racha.mult = 1;
    TH.HUD.dibujar(hx, {
      W, H: Hh, s, J, t: performance.now() / 1000, sAv: J.sMax, L: tubo.L, contactos, calidad, racha, armas, pared, golpe: J.golpe,
      proy, mira, escaneando: s.escaneando, radioCono: Math.tan(cn.escaner.semiangulo_grados * D) / fpvF * Hh / 2, msg, dano: danoT
    });
  }
  function camaraMenu(dt) {
    tMenu += dt; const r = tubo.ramales[0], ds = tubo.ds, L = (r.n - 1) * ds - 40;
    const sAct = 20 + (tMenu * 6) % L, i = sAct / ds;
    const p = TH.Tubo.punto(r, i), ad = TH.Tubo.punto(r, Math.min(r.n - 1, i + 10 / ds));
    p.y += Math.sin(tMenu * 0.4) * 0.4;
    cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(ad);
    if (cam.fov !== C.camara.tercera.fov_grados) { cam.fov = C.camara.tercera.fov_grados; cam.updateProjectionMatrix(); }
    luzFoco.position.copy(p); luzFoco.target.position.copy(ad); luzPunto.position.copy(p);
    TH.Hallazgos.actualizar(H, tubo, tMenu, dt);
  }

  // ---------------- Menús ----------------
  function retratos() {
    const out = {};
    try {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(192, 192);
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x203030, 1.1));
      const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(1, 2, -1); sc.add(dl);
      const cm = new THREE.PerspectiveCamera(30, 1, 0.01, 30);
      for (const k in C.naves) {
        const md = TH.Nave.crearModelo(C.naves[k]); sc.add(md.raiz);
        md.ductos.forEach(d => { if (d.inclina) d.piv.rotation.x = -0.35; });
        const mo = C.naves[k].modelo, t = Math.max(mo.largo_fuselaje_m, mo.envergadura_ala_m) * mo.escala;
        cm.position.set(0.85, 0.6, -0.9).normalize().multiplyScalar(t * 3.1); cm.lookAt(0, 0, -t * 0.12);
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
      const n = C.naves[k], b = document.createElement("button"); b.type = "button"; b.dataset.v = k;
      const barras = [1, 2, 3].map(i => `<i class="${i <= n.dificultad ? "on" : ""}"></i>`).join("");
      b.innerHTML = `<img alt="" src="${img[k] || ""}"><span class="cn">${n.nombre}</span><span class="cr">${n.uso}</span>` +
        `<span class="cd">DIFICULTAD ${barras}</span><dl>` +
        [["Masa", `${n.masa_kg} kg`], ["Batería", `${n.bateria_Wh} Wh`], ["Quieta", `${n.duracion_estacionario_min} min`], ["Vel. máx.", `~${TH.Nave.velMax(n).toFixed(0)} m/s`],
         ["Inclinación", `${n.inclinacion_max_grados}°`], ["Arma", `${n.arma.cadencia_disparos_s}/s × ${n.arma.dano}`], ["Escáner", `${n.escaner.alcance_m} m · ${n.escaner.semiangulo_grados}°`], ["Tamaño", `${(n.radio_choque_m * 2).toFixed(2)} m`]]
          .map(([a, v]) => `<div>${a}: ${v}</div>`).join("") + `</dl>`;
      b.onclick = () => { sel.nave = k; guardarLS("th_nave", k); syncMenu(); };
      cont.appendChild(b);
    }
    $("segCam").querySelectorAll("button").forEach(b => b.onclick = () => { sel.cam = b.dataset.v; guardarLS("th_cam", sel.cam); syncMenu(); });
    $("segMundo").innerHTML = Object.keys(C.mundos).map(k => `<button type="button" data-v="${k}">${C.mundos[k].nombre}</button>`).join("");
    $("segMundo").querySelectorAll("button").forEach(b => b.onclick = () => { sel.mundo = b.dataset.v; guardarLS("th_mundo", sel.mundo); construirMundo(sel.semilla); syncMenu(); });
    $("semilla").value = sel.semilla;
    $("semilla").onchange = () => { const v = parseInt($("semilla").value, 10); if (v >= 0) { sel.semilla = v; construirMundo(v); } };
    $("btnAzar").onclick = () => { sel.semilla = (Math.random() * 99999) | 0; $("semilla").value = sel.semilla; construirMundo(sel.semilla); };
    $("btnIniciar").onclick = () => { TH.Sonido.init(); nuevaPartida(); capturar(); };
    $("btnSeguir").onclick = continuar;
    $("btnReiniciar").onclick = () => { nuevaPartida(); capturar(); };
    $("btnMenu").onclick = alMenu; $("btnMenu2").onclick = alMenu;
    $("btnOtra").onclick = () => { nuevaPartida(); capturar(); };
    const K = C.controles.teclado, nom = c => c.replace(/^Key/, "").replace("ShiftLeft", "Shift").replace("Space", "Espacio").replace("Escape", "Esc");
    $("ayuda").innerHTML = [
      ["Stick izq. · " + [K.adelante, K.izquierda, K.atras, K.derecha].map(nom).join(""), "mover y empujar (hacia donde mira)"],
      ["Cruceta ↑↓ · " + nom(K.subir) + " / " + nom(K.bajar), "subir / bajar"],
      ["Stick der. · ratón · flechas", "apuntar (la nave gira hacia la mira)"],
      ["LT · clic derecho · " + nom(K.escanear), "escanear y fijar: la mira se va sola al hallazgo"],
      ["RT · clic izquierdo · " + nom(K.disparar), "disparar (guiado si hay blanco fijado)"],
      ["A · clic central · " + nom(K.misil_guiado), "misil guiado"],
      ["X · " + nom(K.misil_racimo), "racimo de 4 misiles"],
      ["LB · " + nom(K.escudo), "escudo (defensa)"],
      ["RB · " + nom(K.sobrecarga), "sobrecarga (ataque)"],
      ["B · " + nom(K.hipervelocidad), "hipervelocidad: piloto automático por unos segundos"],
      ["Y · " + nom(K.camara), "cámara tercera persona / FPV"],
      ["Menú · " + nom(K.pausa), "pausa"], ["Vista · " + nom(K.reiniciar), "reiniciar"], [nom(K.sonido), "sonido sí/no"]
    ].map(([a, b]) => `<kbd>${a}</kbd><span>${b}</span>`).join("");
    syncMenu();
  }
  function syncMenu() {
    $("naves").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === sel.nave));
    $("segCam").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === sel.cam));
    $("segMundo").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === sel.mundo));
    $("mundoDesc").textContent = C.mundos[sel.mundo].descripcion;
  }
  function mostrar(id) { ["menu", "pausa", "fin"].forEach(k => $(k).hidden = k !== id); navIdx = 0; navFoco(); }
  // Navegación de menús con la cruceta, el stick izquierdo o las flechas (como en el simulador original)
  let navIdx = 0, stickPrev = 0;
  function navItems() { const ov = ["pausa", "fin", "menu"].map($).find(e => !e.hidden); return ov ? [...ov.querySelectorAll("button")].filter(e => e.offsetParent !== null) : []; }
  function navFoco() { const it = navItems(); it.forEach((e, i) => e.classList.toggle("padfocus", padVisto && i === navIdx)); }
  function navMenus(inp) {
    const it = navItems(); if (!it.length) return;
    let mov = 0;
    if (inp.ev.has("abajo") || inp.ev.has("derecha")) mov = 1; if (inp.ev.has("arriba") || inp.ev.has("izquierda")) mov = -1;
    const sy = Math.abs(inp.my) > 0.6 ? -Math.sign(inp.my) : Math.abs(inp.mx) > 0.6 ? Math.sign(inp.mx) : 0;   // stick: un paso por empujón
    if (inp.pad && sy !== stickPrev && sy !== 0) mov = sy; stickPrev = inp.pad ? sy : 0;
    if (mov) { navIdx = (navIdx + mov + it.length) % it.length; navFoco(); it[navIdx].focus({ preventScroll: false }); }
    if (inp.ev.has("aceptar") && inp.pad) { TH.Sonido.init(); (it[navIdx] || it[0]).click(); }
    if (estado === "pausa" && (inp.ev.has("volver") || (inp.ev.has("pausa") && performance.now() - tPausa > 300))) continuar();
    if (estado === "fin" && inp.ev.has("reiniciar")) nuevaPartida();
  }

  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(C.fisicas.dt_max_cuadro_s, (t - last) / 1000 || 0.016); last = t;
    const inp = TH.Entrada.leer();
    if (inp.pad && !padVisto) { padVisto = true; $("padEstado").textContent = "Control conectado: " + inp.padId; navFoco(); }
    if (inp.ev.has("sonido")) { TH.Sonido.init(); flash(TH.Sonido.alternar() ? "Sonido activado" : "Sonido apagado"); }
    if (estado === "jugando") jugar(dt, inp);
    else {
      navMenus(inp); msg.t -= dt;
      if (estado === "menu") camaraMenu(dt);
      if (estado !== "jugando" && cn) { TH.Sonido.rotor(0, false, cn.sonido); TH.Sonido.escaner(false); }
    }
    render(dt);
  }
  // Prueba sin animación (el navegador frena requestAnimationFrame con la pestaña oculta): avanza «seg» segundos
  // con un mando fijo, p. ej. TH.Juego.avanzar(2, { my: 1 }, ["hipervelocidad"])
  function avanzar(seg, mando, eventos) {
    const dt = 1 / 60;
    for (let k = 0; k < seg / dt && estado === "jugando"; k++)
      jugar(dt, Object.assign({ mx: 0, my: 0, vert: 0, ax: 0, ay: 0, rdx: 0, rdy: 0, escanear: false, disparar: false, ev: new Set(k === 0 ? eventos || [] : []) }, mando || {}));
    render(dt);
  }
  TH.Juego = { estado: () => estado, s: () => s, J: () => J, tubo: () => tubo, H: () => H, nuevaPartida, avanzar, sel };
  init();
})();
