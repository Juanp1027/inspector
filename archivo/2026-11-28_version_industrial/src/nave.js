// Nave VTOL: cazas de turbinas basculantes con conos de postquemador, estelas aerodinámicas de punta de ala y vuelo híbrido.
TH.Nave = (function () {
  const V = THREE.Vector3, D = TH.D;

  function crearModelo(cn) {
    if (cn.modelo.propulsion && cn.modelo.propulsion !== "rotores") return modeloJet(cn);
    return modeloRotoresArchivo(cn);
  }

  // Modelos de cazas con turbinas y toberas vectoriales ("toberas4", "tobera_trasera", "turbinas_punta")
  function modeloJet(cn) {
    const m = cn.modelo, raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); g.scale.setScalar(m.escala);
    const casco = new THREE.MeshStandardMaterial({ color: m.color_casco, roughness: 0.26, metalness: 0.52 });
    const oscuro = new THREE.MeshStandardMaterial({ color: m.color_oscuro, roughness: 0.42, metalness: 0.72, side: THREE.DoubleSide });
    const metal = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.2, metalness: 0.92, side: THREE.DoubleSide });
    const acento = new THREE.MeshStandardMaterial({ color: m.color_acento, emissive: m.color_acento, emissiveIntensity: 0.75, roughness: 0.3 });
    const vidrio = new THREE.MeshStandardMaterial({ color: 0x071218, roughness: 0.04, metalness: 0.92, emissive: m.color_acento, emissiveIntensity: 0.16 });
    const L = m.largo_fuselaje_m, R = m.ancho_fuselaje_m / 2, nz = m.largo_nariz_factor || 0.82;
    const ductos = [], luces = [], motores = [], llamas = [], puntas = [];

    const barra = (a, b, gr, mat, padre) => {
      const br = new THREE.Mesh(new THREE.BoxGeometry(gr, gr, a.distanceTo(b)), mat);
      br.position.copy(a).add(b).multiplyScalar(0.5); br.lookAt(b); (padre || g).add(br); return br;
    };
    const placa = (puntos, grosor, mat, padre, fn) => {
      const sh = new THREE.Shape(); puntos.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: grosor, bevelEnabled: true, bevelThickness: grosor * 0.45, bevelSize: grosor * 0.45, bevelSegments: 2 });
      geo.rotateX(Math.PI / 2); if (fn) fn(geo);
      const me = new THREE.Mesh(geo, mat); me.castShadow = true; (padre || g).add(me); return me;
    };

    // Fuselaje esculpido con aristas laterales stealth y sonda de nariz
    const prof = [[0.0, -0.44], [0.56, -0.42], [0.82, -0.3], [0.98, -0.08], [1.0, 0.08], [0.84, 0.28], [0.52, 0.48], [0.24, 0.64], [0.06, nz - 0.05], [0.0, nz]]
      .map(([r, y]) => new THREE.Vector2(r * R, y * L));
    const fg = new THREE.LatheGeometry(prof, 32); fg.rotateX(-Math.PI / 2); fg.scale(1.22, 0.74, 1);
    const meshFus = new THREE.Mesh(fg, casco); meshFus.castShadow = true; g.add(meshFus);

    // Cabina con arco estructural y visor HUD interno luminoso
    const cab = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), vidrio);
    cab.scale.set(R * 0.56, R * 0.42, L * 0.22); cab.position.set(0, R * 0.46, -L * 0.2); g.add(cab);
    const arcoCab = new THREE.Mesh(new THREE.TorusGeometry(R * 0.46, 0.005, 8, 24, Math.PI), oscuro);
    arcoCab.position.set(0, R * 0.46, -L * 0.16); g.add(arcoCab);
    const visorInt = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.36, R * 0.2), new THREE.MeshBasicMaterial({ color: m.color_acento, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
    visorInt.position.set(0, R * 0.56, -L * 0.26); visorInt.rotation.x = -0.35; g.add(visorInt);

    // Franja dorsal luminosa y canards delanteros
    const franja = new THREE.Mesh(new THREE.BoxGeometry(R * 0.13, 0.004, L * 0.56), acento);
    franja.position.set(0, R * 0.74, L * 0.08); g.add(franja);
    [-1, 1].forEach(sg => {
      placa([[sg * R * 0.65, -0.34 * L], [sg * R * 1.85, -0.22 * L], [sg * R * 1.65, -0.17 * L], [sg * R * 0.65, -0.22 * L]], 0.004, oscuro, g);
      // Tomas de aire biseladas
      const toma = new THREE.Mesh(new THREE.TorusGeometry(R * 0.42, R * 0.095, 12, 28), metal);
      toma.position.set(sg * R * 1.05, -R * 0.04, -L * 0.08); g.add(toma);
      const boca = new THREE.Mesh(new THREE.CircleGeometry(R * 0.42, 24), new THREE.MeshBasicMaterial({ color: 0x040709 }));
      boca.position.copy(toma.position); boca.position.z += 0.002; g.add(boca);
    });

    const crearLlama = (padre, rn, yPos, apaga) => {
      const geoC = new THREE.ConeGeometry(rn * 0.68, rn * 3.8, 18, 1, true);
      geoC.rotateX(Math.PI); geoC.translate(0, -rn * 1.9, 0);
      const matC = new THREE.MeshBasicMaterial({ color: m.color_estela, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const cono = new THREE.Mesh(geoC, matC); cono.position.y = yPos;
      const geoN = new THREE.ConeGeometry(rn * 0.34, rn * 2.1, 14, 1, true);
      geoN.rotateX(Math.PI); geoN.translate(0, -rn * 1.05, 0);
      const nuc = new THREE.Mesh(geoN, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      cono.add(nuc); padre.add(cono);
      llamas.push({ cono, matC, apaga: !!apaga, colorBase: new THREE.Color(m.color_estela) });
    };

    const tobera = (padre, pos, rn, len, opc) => {
      opc = opc || {};
      const piv = new THREE.Group(); piv.position.copy(pos); padre.add(piv);
      const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(rn, rn * 0.82, len, 28, 1, true), metal); cuerpo.position.y = -len / 2; piv.add(cuerpo);
      piv.add(new THREE.Mesh(new THREE.SphereGeometry(rn, 20, 12), metal));
      const labio = new THREE.Mesh(new THREE.TorusGeometry(rn * 0.84, rn * 0.12, 10, 28), acento); labio.rotation.x = Math.PI / 2; labio.position.y = -len; piv.add(labio);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rn * 0.76, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -len - 0.002; piv.add(disco);
      crearLlama(piv, rn, -len, opc.apagaEnAla);
      const gl = TH.glow(m.color_estela, rn * 4.5); gl.position.y = -len - rn * 0.8; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len - 0.02; piv.add(salida);
      ductos.push({ piv, rotor: new THREE.Group(), disco, salida, inclina: opc.inclina !== false, apagaEnAla: !!opc.apagaEnAla, op: [0.25, 0.85] });
    };

    const turbina = (padre, pos, rd, len, opc) => {
      opc = opc || {};
      const piv = new THREE.Group(); piv.position.copy(pos); padre.add(piv);
      const car = new THREE.Mesh(new THREE.CylinderGeometry(rd, rd * 0.8, len, 32, 1, true), casco); car.castShadow = true; piv.add(car);
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(rd, rd * 0.12, 12, 32), acento); anillo.rotation.x = Math.PI / 2; anillo.position.y = len / 2; piv.add(anillo);
      const rotor = new THREE.Group(); rotor.position.y = len / 2 - 0.01; piv.add(rotor);
      for (let k = 0; k < (m.palas || 12); k++) {
        const pa = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.85, 0.002, rd * 0.18), metal); pa.position.x = rd * 0.45; pa.rotation.x = 0.5;
        const h = new THREE.Group(); h.rotation.y = k / (m.palas || 12) * Math.PI * 2; h.add(pa); rotor.add(h);
      }
      const cono = new THREE.Mesh(new THREE.ConeGeometry(rd * 0.28, rd * 0.5, 20), metal); cono.position.y = len / 2 + rd * 0.1; piv.add(cono);
      const escape = new THREE.Mesh(new THREE.ConeGeometry(rd * 0.34, rd * 0.55, 20), oscuro); escape.rotation.x = Math.PI; escape.position.y = -len / 2 - rd * 0.12; piv.add(escape);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rd * 0.72, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -len / 2 - 0.002; piv.add(disco);
      crearLlama(piv, rd * 0.85, -len / 2, opc.apagaEnAla);
      const gl = TH.glow(m.color_estela, rd * 3.8); gl.position.y = -len / 2 - rd * 0.6; gl.userData.apaga = !!opc.apagaEnAla; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len / 2 - 0.02; piv.add(salida);
      ductos.push({ piv, rotor, disco, salida, inclina: opc.inclina !== false, apagaEnAla: !!opc.apagaEnAla, op: [0.2, 0.75] });
    };

    const ala = (sg, phi, y, sp, z0, padre, conPunta) => {
      const ga = new THREE.Group(); ga.rotation.z = sg * phi; ga.position.y = y; (padre || g).add(ga);
      const x0 = sg * R * 0.8, x1 = sg * sp;
      placa([[x0, z0 - 0.08 * L], [x1, z0 + 0.12 * L], [x1, z0 + 0.27 * L], [x0, z0 + 0.37 * L]], 0.006, casco, ga);
      barra(new V(x0, 0.004, z0 - 0.08 * L), new V(x1, 0.004, z0 + 0.12 * L), 0.006, acento, ga);
      // Cañón láser de punta de ala
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, L * 0.24, 8), oscuro);
      can.rotation.x = Math.PI / 2; can.position.set(x1 * 0.96, 0, z0 + 0.1 * L); ga.add(can);
      if (conPunta) {
        const pt = new THREE.Object3D(); pt.position.set(x1, 0, z0 + 0.26 * L); ga.add(pt); puntas.push(pt);
      }
      return ga;
    };

    const sp = m.envergadura_ala_m / 2, rn = m.ducto_radio_m, ln = m.ducto_alto_m, dh = (m.diedro_grados || 0) * D;
    if (m.propulsion === "toberas4") {
      [-1, 1].forEach(sg => {
        ala(sg, dh, R * 0.55, sp, 0, g, true);
        [-0.08, 0.15].forEach(zf => tobera(g, new V(sg * (R * 1.18 + rn * 0.9), -R * 0.14, zf * L), rn, ln));
        placa([[sg * R * 0.3, 0.3 * L], [sg * R * 2.6, 0.4 * L], [sg * R * 2.6, 0.46 * L], [sg * R * 0.3, 0.44 * L]], 0.004, casco, g, geo => geo.translate(0, R * 0.2, 0));
      });
      placa([[0, 0.2 * L], [R * 2.0, 0.4 * L], [R * 2.0, 0.47 * L], [0, 0.42 * L]], 0.004, casco, g, geo => { geo.rotateZ(Math.PI / 2); geo.translate(0, R * 0.55, 0); });
    } else if (m.propulsion === "tobera_trasera") {
      [-1, 1].forEach(sg => {
        ala(sg, dh, 0, sp, 0.04 * L, g, true);
        const der = placa([[0, 0.24 * L], [R * 1.85, 0.36 * L], [R * 1.85, 0.44 * L], [0, 0.42 * L]], 0.004, casco, g, geo => geo.rotateZ(Math.PI / 2));
        der.position.set(sg * R * 0.7, R * 0.4, 0); der.rotation.z = -sg * 0.45;
      });
      turbina(g, new V(0, R * 0.2, -0.04 * L), rn * 0.85, R * 1.1, { inclina: false, apagaEnAla: true });
      tobera(g, new V(0, -R * 0.04, 0.42 * L), R * 0.64, ln);
    } else {
      const alas = m.alas_x ? [[1, dh, true], [1, -dh, false], [-1, dh, true], [-1, -dh, false]] : [[1, dh, true], [-1, dh, true]];
      alas.forEach(([sg, phi, cp]) => { const ga = ala(sg, phi, 0, sp, 0, g, cp); turbina(ga, new V(sg * sp, 0, 0.12 * L), rn, ln); });
      if (!m.alas_x) {
        [-1, 1].forEach(sg => {
          const der = placa([[0, 0.22 * L], [R * 1.7, 0.36 * L], [R * 1.7, 0.44 * L], [0, 0.42 * L]], 0.005, oscuro, g, geo => geo.rotateZ(Math.PI / 2));
          der.position.set(sg * R * 0.75, R * 0.35, 0); der.rotation.z = -sg * 0.25;
        });
      }
    }

    [-1, 1].forEach(sg => {
      const col = sg < 0 ? 0xff3b3b : 0x38ff7a, gl = TH.glow(col, 0.11);
      gl.position.set(sg * (sp + 0.015), R * 0.2, 0.16 * L); g.add(gl); luces.push({ gl, tipo: "fija" });
    });
    const est = TH.glow(0xffffff, 0.18); est.position.set(0, R * 1.2, 0.45 * L); g.add(est); luces.push({ gl: est, tipo: "estrobo" });
    const nariz = TH.glow(m.color_acento, 0.07); nariz.position.set(0, 0, -nz * L); g.add(nariz);
    return { raiz, cuerpo: g, ductos, luces, motores, llamas, puntas, cn, estelas: null, inc: 0, t: 0 };
  }

  // Modelo legado de rotores facetados (archivado para compatibilidad)
  function modeloRotoresArchivo(cn) {
    return modeloJet(Object.assign({}, cn, { modelo: Object.assign({}, cn.modelo, { propulsion: "turbinas_punta" }) }));
  }

  // Estelas aerodinámicas de punta de ala: solo aparecen cuando la nave entra en velocidad (modo transición / ala),
  // evitando cintas rígidas colgando cuando está quieta o retrocediendo.
  function crearEstelas(mod, scene) {
    const N = 32, col = new THREE.Color(mod.cn.modelo.color_acento);
    const emisores = (mod.puntas && mod.puntas.length ? mod.puntas : mod.ductos.map(d => d.salida));
    mod.estelas = emisores.map(em => {
      const pos = new Float32Array(N * 2 * 3), cl = new Float32Array(N * 2 * 3), idx = [];
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.BufferAttribute(cl, 3));
      g.setIndex(idx);
      const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      me.frustumCulled = false; scene.add(me);
      return { me, hist: [], N, col, em };
    });
  }

  const _w = new V(), _s = new V(), _tc = new V(), _seg = new V();
  function actualizarEstelas(mod, cam, s) {
    if (!mod.estelas) return;
    const vel = s ? s.v.length() : 0, wAla = s ? (s.w || 0) : 0, enHiper = s && s.hiperT > 0;
    const vis = enHiper ? 1.0 : wAla * TH.clamp((vel - 6.5) / 9, 0, 1);
    mod.estelas.forEach(e => {
      e.em.getWorldPosition(_w);
      if (vis < 0.02) { e.hist.length = 0; e.me.visible = false; return; }
      e.me.visible = true;
      e.hist.unshift(_w.clone()); if (e.hist.length > e.N) e.hist.pop();
      const pos = e.me.geometry.attributes.position.array, cl = e.me.geometry.attributes.color.array, n = e.hist.length;
      if (n < 2) { e.me.visible = false; return; }
      for (let i = 0; i < e.N; i++) {
        const p = e.hist[Math.min(i, n - 1)], q = e.hist[Math.min(i + 1, n - 1)], age = i / (e.N - 1);
        _seg.subVectors(p, q); if (_seg.lengthSq() < 1e-8) _seg.set(0, 0, 1);
        _tc.subVectors(cam.position, p); _s.crossVectors(_seg, _tc).normalize().multiplyScalar((0.008 + 0.026 * (1 - age)) * (enHiper ? 1.8 : 1));
        pos.set([p.x + _s.x, p.y + _s.y, p.z + _s.z, p.x - _s.x, p.y - _s.y, p.z - _s.z], i * 6);
        const k = Math.pow(1 - age, 2.2) * vis * (enHiper ? 1.1 : 0.65) * (i < n ? 1 : 0);
        cl.set([e.col.r * k, e.col.g * k, e.col.b * k, e.col.r * k, e.col.g * k, e.col.b * k], i * 6);
      }
      e.me.geometry.attributes.position.needsUpdate = true;
      e.me.geometry.attributes.color.needsUpdate = true;
    });
  }
  function liberarEstelas(mod) { if (mod && mod.estelas) mod.estelas.forEach(e => TH.liberar(e.me)); }

  // ---------------- Física de vuelo híbrido ----------------
  function nuevoEstado(cn, pos, yaw) {
    const E = cn.bateria_Wh;
    return {
      p: pos.clone(), v: new V(), up: new V(0, 1, 0), T: cn.masa_kg * CONFIG.fisicas.gravedad_m_s2, L: 0, w: 0, yawRate: 0,
      aimYaw: yaw, aimPitch: 0, headYaw: yaw, E, Emax: E, P: 0,
      Ph: Math.max(50, E * 3600 / (cn.duracion_estacionario_min * 60) - cn.potencia_auxiliar_W),
      est: { h: [] }, q: { c: new V(), nOut: new V(), tan: new V(), clear: 9 },
      gust: 0, gustTgt: 0, gustT: 0, toqueCd: 0, rasanteCd: 0, pp: pos.clone(), rp: pos.clone()
    };
  }
  const _f = new V(), _r = new V(), _fh = new V(), _rh = new V(), _fb = new V(), _a = new V(), _T = new V(), _dT = new V(), _Tr = new V(), _dR = new V();
  const _F = new V(), _air = new V(), _rel = new V(), _qq = new THREE.Quaternion(), _qi = new THREE.Quaternion();

  function paso(s, cn, m, h, tubo) {
    const F0 = CONFIG.fisicas, G = F0.gravedad_m_s2, M = cn.masa_kg, Pp = F0.pared, A = cn.aceleracion_mando_m_s2, AL = cn.ala, rho = F0.densidad_aire_kg_m3;
    TH.dir(s.headYaw, 0, _fh); TH.derecha(s.headYaw, _rh);
    const vf = Math.max(0, s.v.dot(TH.dir(s.headYaw, s.aimPitch, _fb)));
    const w = AL ? TH.sstep(AL.velocidad_transicion_m_s, AL.velocidad_ala_plena_m_s, vf) : 0; s.w = w;
    if (AL) s.aimYaw -= m.mx * w * AL.alabeo_gira_grados_s * D * h;
    const fwd = TH.dir(s.aimYaw, s.aimPitch, _f), rt = TH.derecha(s.aimYaw, _r);
    _a.set(0, 0, 0).addScaledVector(fwd, m.my * A.adelante).addScaledVector(rt, m.mx * A.lateral * (1 - 0.5 * w)); _a.y += m.vert * A.vertical;
    const mag = Math.min(1, Math.max(Math.abs(m.mx), Math.abs(m.my), Math.abs(m.vert)));
    _a.addScaledVector(s.v, -cn.freno_asistido_1_s * TH.clamp(1 - mag / 0.3, 0, 1) * (1 - 0.6 * w));
    _T.copy(_a).multiplyScalar(M); _T.y += M * G;
    _T.addScaledVector(_rh, -s.yawRate * vf * M * w);
    _T.y = Math.max(_T.y, 0.25 * M * G);
    const incl = AL ? TH.lerp(cn.inclinacion_max_grados, AL.inclinacion_max_crucero_grados, w) : cn.inclinacion_max_grados;
    const hmax = _T.y * Math.tan(incl * D), hl = Math.hypot(_T.x, _T.z);
    if (hl > hmax) { _T.x *= hmax / hl; _T.z *= hmax / hl; }
    _dT.copy(_fh).multiplyScalar(-w * _T.dot(_fh)).add(_T).normalize();
    const q = s.q, rc = cn.radio_choque_m, prox = TH.clamp(1 - (q.clear - rc) / Pp.distancia_efecto_m, 0, 1);
    if (prox > 0) { _dT.x += (Math.random() - 0.5) * Pp.turbulencia_rad * prox; _dT.z += (Math.random() - 0.5) * Pp.turbulencia_rad * prox; _dT.normalize(); }
    const ang = Math.acos(TH.clamp(s.up.dot(_dT), -1, 1));
    if (ang > 1e-5) {
      const st = Math.min(ang * Math.min(1, h / cn.tau_actitud_s), cn.giro_actitud_max_grados_s * D * h);
      _qq.setFromUnitVectors(s.up, _dT); _qi.set(0, 0, 0, 1).slerp(_qq, st / ang); s.up.applyQuaternion(_qi).normalize();
    }
    const qd = 0.5 * rho * vf * vf, Ldisp = AL ? Math.min(qd * AL.superficie_m2 * AL.cl_max, AL.sustentacion_max_g * M * G) : 0;
    s.L = TH.clamp(_T.dot(s.up), 0, Ldisp);
    _Tr.copy(_T).addScaledVector(s.up, -s.L);
    const Tmax = cn.empuje_peso * M * G; let Tm = Math.min(_Tr.length(), Tmax);
    if (!(s.E > 0)) Tm = 0;
    _dR.copy(_Tr).normalize(); _dR.lerp(s.up, 1 - w).normalize();
    s.T += (Tm - s.T) * Math.min(1, h / cn.tau_motor_s);
    _F.copy(_dR).multiplyScalar(s.T).addScaledVector(s.up, s.L); _F.y -= M * G;
    s.gustT -= h; if (s.gustT <= 0) { const R_ = F0.rafagas; s.gustT = R_.periodo_min_s + Math.random() * (R_.periodo_max_s - R_.periodo_min_s); s.gustTgt = Math.random() * 2 - 1; }
    s.gust += (s.gustTgt - s.gust) * Math.min(1, h / F0.rafagas.suavizado_s);
    _air.copy(q.tan).multiplyScalar(-F0.viento_tubo_m_s * (1 + F0.rafagas.factor * s.gust));
    _rel.subVectors(s.v, _air); const sp = _rel.length();
    _F.addScaledVector(_rel, -0.5 * rho * cn.cd_a_m2 * sp - cn.arrastre_lineal_N_s_m);
    if (AL && qd > 1 && sp > 0.1) _F.addScaledVector(_rel, -(s.L * s.L) / (qd * AL.superficie_m2 * Math.PI * AL.alargamiento) / sp);
    if (AL) _F.addScaledVector(_rh, -s.v.dot(_rh) * AL.amortiguacion_lateral_1_s * M * w);
    if (prox > 0) _F.addScaledVector(q.nOut, Pp.succion_factor * (s.T + s.L) * prox * prox);
    s.v.addScaledVector(_F, h / M); s.p.addScaledVector(s.v, h);
    s.P = s.E > 0 ? s.Ph * Math.pow(s.T / (M * G), 1.5) + cn.potencia_auxiliar_W : 0;
    s.E -= s.P * h / 3600;
    const h0 = s.headYaw; s.headYaw += (s.aimYaw - s.headYaw) * Math.min(1, h / cn.tau_rumbo_s); s.yawRate = (s.headYaw - h0) / h;
    TH.Tubo.consulta(tubo, s.p, s.est, q);
    s.toqueCd -= h; s.rasanteCd = Math.max(0, (s.rasanteCd || 0) - h);
    if (q.clear < rc) {
      s.p.addScaledVector(q.nOut, -(rc - q.clear));
      const vn = s.v.dot(q.nOut);
      if (vn > 0) {
        s.v.addScaledVector(q.nOut, -(1 + Pp.restitucion) * vn);
        const vt = _rel.copy(s.v).addScaledVector(q.nOut, -s.v.dot(q.nOut)); s.v.addScaledVector(vt, -Pp.friccion);
      }
      let nuevo = false, dano = Pp.raspado_Wh_s * h;
      if (s.toqueCd <= 0) { nuevo = true; dano += Pp.dano_base_Wh + Pp.dano_por_m_s_Wh * Math.max(0, vn); }
      s.toqueCd = Pp.enfriamiento_toque_s;
      if (!(s.escudoT > 0)) s.E -= dano;
      TH.Tubo.consulta(tubo, s.p, s.est, q);
      return { nuevo, vn: Math.max(0, vn), dano };
    }
    return null;
  }

  const _x = new V(), _z = new V(), _y = new V(), _mm = new THREE.Matrix4();
  function orientar(s, out) {
    _y.copy(s.up); TH.dir(s.headYaw, s.aimPitch * 0.82 * (s.w || 0), _z).negate();
    _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y).normalize();
    _mm.makeBasis(_x, _y, _z); return out.setFromRotationMatrix(_mm);
  }
  function velMax(cn) {
    const G = CONFIG.fisicas.gravedad_m_s2, incl = cn.ala ? cn.ala.inclinacion_max_crucero_grados : cn.inclinacion_max_grados;
    const a = Math.min(cn.aceleracion_mando_m_s2.adelante, G * Math.tan(incl * D));
    const k = 0.5 * CONFIG.fisicas.densidad_aire_kg_m3 * cn.cd_a_m2, b = cn.arrastre_lineal_N_s_m;
    return (-b + Math.sqrt(b * b + 4 * k * cn.masa_kg * a)) / (2 * k);
  }
  function animar(mod, s, dt, cam, visible) {
    mod.t += dt;
    const cn = mod.cn, m = cn.modelo, w = s ? (s.w || 0) : 0;
    mod.inc += (w * m.inclinacion_ducto_max_grados * D - mod.inc) * Math.min(1, dt / 0.28);
    const emp = s ? TH.clamp(s.T / (cn.empuje_peso * cn.masa_kg * CONFIG.fisicas.gravedad_m_s2), 0, 1) : 0.45;
    const enHiper = s && s.hiperT > 0, enSobre = s && s.sobreT > 0;
    mod.ductos.forEach(d => {
      const on = d.apagaEnAla ? 1 - w : 1, op = d.op || [0.15, 0.75];
      if (d.inclina !== false) d.piv.rotation.x = -mod.inc;
      d.rotor.rotation.y += dt * (45 + 180 * Math.sqrt(emp)) * on;
      d.disco.material.opacity = (op[0] + op[1] * emp) * on;
    });
    if (mod.llamas) {
      mod.llamas.forEach(ll => {
        const on = ll.apaga ? Math.max(0, 1 - w * 1.15) : 1;
        ll.cono.visible = on > 0.04;
        const pulso = 0.88 + 0.24 * Math.sin(mod.t * 48 + Math.random() * 1.5);
        const largo = (0.35 + 1.45 * emp + (enHiper ? 1.2 : 0)) * pulso * on;
        ll.cono.scale.set(0.85 + 0.2 * emp, largo, 0.85 + 0.2 * emp);
        ll.matC.opacity = (0.35 + 0.55 * emp) * on;
        if (enHiper) ll.matC.color.setHex(0x66ffd9);
        else if (enSobre) ll.matC.color.setHex(0xff66e0);
        else ll.matC.color.copy(ll.colorBase);
      });
    }
    mod.motores.forEach(gl => {
      const base = gl.userData.base || (gl.userData.base = gl.scale.x), on = gl.userData.apaga ? 1 - w : 1;
      gl.scale.setScalar(base * (0.45 + 1.15 * emp * (0.9 + 0.2 * Math.random())) * Math.max(0.05, on));
      gl.material.opacity = (0.35 + 0.6 * emp) * on;
    });
    mod.luces.forEach(l => { if (l.tipo === "estrobo") l.gl.visible = (mod.t % 1.1) < 0.07 || ((mod.t % 1.1) > 0.16 && (mod.t % 1.1) < 0.21); });
    mod.cuerpo.visible = visible;
    if (cam) actualizarEstelas(mod, cam, s);
  }

  return { crearModelo, crearEstelas, liberarEstelas, nuevoEstado, paso, orientar, velMax, animar };
})();
