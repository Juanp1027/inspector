// Física, estelas y animación de las aeronaves. El modelado 3D está en src/nave_modelo.js (TH.NaveModelo).
TH.Nave = (function () {
  const V = THREE.Vector3, D = TH.D;
  function crearEstelas(mod, scene) {
    // Estelas: exactamente una por cada motor (sin duplicar con puntas de ala; así una nave de 4 motores tiene 4 estelas).
    const N = 22, colM = new THREE.Color(mod.cn.modelo.color_estela);
    const emisores = (mod.ductos && mod.ductos.length ? mod.ductos.filter(d => !d.sinEstela).map(d => d.salida) : (mod.puntas || []));
    mod.estelas = emisores.map(em => {
      const col = colM;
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
    const vel = s ? s.v.length() : 0, enHiper = s && s.hiperT > 0;
    const vis = enHiper ? 1.0 : TH.clamp((vel - 3.5) / 10, 0, 1);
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
        _tc.subVectors(cam.position, p); _s.crossVectors(_seg, _tc).normalize().multiplyScalar((0.004 + 0.017 * Math.pow(1 - age, 1.5)) * (enHiper ? 1.8 : 1));
        pos.set([p.x + _s.x, p.y + _s.y, p.z + _s.z, p.x - _s.x, p.y - _s.y, p.z - _s.z], i * 6);
        const k = Math.pow(1 - age, 2.8) * vis * (enHiper ? 1.05 : 0.55) * (i < n ? 1 : 0);
        cl.set([e.col.r * k, e.col.g * k, e.col.b * k, e.col.r * k, e.col.g * k, e.col.b * k], i * 6);
      }
      e.me.geometry.attributes.position.needsUpdate = true;
      e.me.geometry.attributes.color.needsUpdate = true;
    });
  }
  function liberarEstelas(mod) { if (mod && mod.estelas) mod.estelas.forEach(e => TH.liberar(e.me)); }

  function nuevoEstado(cn, pos, yaw) {
    const E = cn.bateria_Wh;
    return {
      p: pos.clone(), v: new V(), up: new V(0, 1, 0), T: cn.masa_kg * CONFIG.fisicas.gravedad_m_s2, L: 0, w: 0, yawRate: 0,
      aimYaw: yaw, aimPitch: 0, headYaw: yaw, E, Emax: E, P: 0,
      Ph: Math.max(50, E * 3600 / (cn.duracion_estacionario_min * 60) - cn.potencia_auxiliar_W),
      est: { h: [] }, q: { c: new V(), nOut: new V(), tan: new V(), clear: 9 },
      gust: 0, gustTgt: 0, gustT: 0, toqueCd: 0, rasanteCd: 0, pp: pos.clone(), rp: pos.clone(),
      tonelT: 0, tonelDir: 1, tonelCd: 0
    };
  }
  const _f = new V(), _r = new V(), _fh = new V(), _rh = new V(), _fb = new V(), _a = new V(), _T = new V(), _dT = new V(), _Tr = new V(), _dR = new V();
  const _F = new V(), _air = new V(), _rel = new V(), _qq = new THREE.Quaternion(), _qi = new THREE.Quaternion();

  // Entorno del mundo actual (lo fija juego.js al armar el sector). Por defecto, la Tierra.
  // - G: gravedad local (el peso). GREF: la de la Tierra, con la que se definieron empuje máximo y consumo.
  // - En el vacío no hay hélices ni ala: los propulsores empujan en cualquier dirección sin inclinar la nave,
  //   no hay sustentación, viento ni rebufo contra las paredes.
  // - El tope de velocidad lo pone el computador de vuelo (retrocohetes), igual en todos los mundos.
  const GREF = 9.80665;
  function entorno() {
    const e = TH.Entorno || {};
    return { G: e.gravedad_m_s2 !== undefined ? e.gravedad_m_s2 : GREF, rho: e.densidad_aire_kg_m3 !== undefined ? e.densidad_aire_kg_m3 : 1.2,
             vacio: !!e.vacio, viento: e.viento !== false };
  }
  const _v0 = new V(), _Ta = new V();

  function paso(s, cn, m, h, tubo) {
    const EN = entorno(), F0 = CONFIG.fisicas, G = EN.G, M = cn.masa_kg, Pp = F0.pared, A = cn.aceleracion_mando_m_s2, AL = EN.vacio ? null : cn.ala;
    const rho = EN.rho, rhoLim = F0.densidad_aire_kg_m3; // rhoLim: limitador de velocidad del computador de vuelo
    s.mandoX = m.mx || 0; s.mandoY = m.my || 0;
    TH.dir(s.headYaw, 0, _fh); TH.derecha(s.headYaw, _rh);
    const vf = Math.max(0, s.v.dot(TH.dir(s.headYaw, s.aimPitch, _fb)));
    const ALc = cn.ala; // geometría de crucero (también vale en el vacío para girar)
    const w = ALc ? TH.sstep(ALc.velocidad_transicion_m_s, ALc.velocidad_ala_plena_m_s, vf) : 0; s.w = w;
    if (ALc) s.aimYaw -= m.mx * w * ALc.alabeo_gira_grados_s * D * h;
    const fwd = TH.dir(s.aimYaw, s.aimPitch, _f), rt = TH.derecha(s.aimYaw, _r);
    // Al ir hacia atrás (S / frenar) usamos el vector horizontal (_fh) para que nunca te dispare hacia arriba
    const dirY = m.my >= 0 ? fwd : _fh;
    _a.set(0, 0, 0).addScaledVector(dirY, m.my * A.adelante).addScaledVector(rt, m.mx * A.lateral * (1 - 0.5 * w)); _a.y += m.vert * A.vertical;
    const mag = Math.min(1, Math.max(Math.abs(m.mx), Math.abs(m.my), Math.abs(m.vert)));
    _a.addScaledVector(s.v, -cn.freno_asistido_1_s * TH.clamp(1 - mag / 0.3, 0, 1) * (1 - 0.6 * w));
    _T.copy(_a).multiplyScalar(M); _T.y += M * G;
    _T.addScaledVector(_rh, -s.yawRate * vf * M * w);
    _T.y = Math.max(_T.y, 0.25 * M * G);
    if (EN.vacio) return pasoVacio(s, cn, m, h, tubo, EN, M, G, w, vf);
    const incl = AL ? TH.lerp(cn.inclinacion_max_grados, AL.inclinacion_max_crucero_grados, w) : cn.inclinacion_max_grados;
    const hmax = M * GREF * Math.tan(incl * D), hl = Math.hypot(_T.x, _T.z); // los ductos vectorean el empuje: igual de ágil con poca gravedad
    if (hl > hmax) { _T.x *= hmax / hl; _T.z *= hmax / hl; }
    // actitud como si hubiera gravedad terrestre (con poca gravedad la nave no se acuesta: vectorea los ductos)
    _Ta.copy(_T); _Ta.y += M * (GREF - G);
    _dT.copy(_fh).multiplyScalar(-w * _Ta.dot(_fh)).add(_Ta).normalize();
    const q = s.q, rc = cn.radio_choque_m, prox = rho > 0.05 ? TH.clamp(1 - (q.clear - rc) / Pp.distancia_efecto_m, 0, 1) : 0;
    if (prox > 0) { _dT.x += (Math.random() - 0.5) * Pp.turbulencia_rad * prox; _dT.z += (Math.random() - 0.5) * Pp.turbulencia_rad * prox; _dT.normalize(); }
    const ang = Math.acos(TH.clamp(s.up.dot(_dT), -1, 1));
    if (ang > 1e-5) {
      const st = Math.min(ang * Math.min(1, h / cn.tau_actitud_s), cn.giro_actitud_max_grados_s * D * h);
      _qq.setFromUnitVectors(s.up, _dT); _qi.set(0, 0, 0, 1).slerp(_qq, st / ang); s.up.applyQuaternion(_qi).normalize();
    }
    const qd = 0.5 * rho * vf * vf, Ldisp = AL ? Math.min(qd * AL.superficie_m2 * AL.cl_max, AL.sustentacion_max_g * M * G) : 0;
    s.L = TH.clamp(_T.dot(s.up), 0, Ldisp);
    _Tr.copy(_T).addScaledVector(s.up, -s.L);
    const Tmax = cn.empuje_peso * M * GREF; let Tm = Math.min(_Tr.length(), Tmax);
    if (!(s.E > 0)) Tm = 0;
    _dR.copy(_Tr).normalize(); _dR.lerp(s.up, (1 - w) * TH.clamp(G / GREF, 0, 1)).normalize();
    s.T += (Tm - s.T) * Math.min(1, h / cn.tau_motor_s);
    _F.copy(_dR).multiplyScalar(s.T).addScaledVector(s.up, s.L); _F.y -= M * G;
    s.gustT -= h; if (s.gustT <= 0) { const R_ = F0.rafagas; s.gustT = R_.periodo_min_s + Math.random() * (R_.periodo_max_s - R_.periodo_min_s); s.gustTgt = Math.random() * 2 - 1; }
    s.gust += (s.gustTgt - s.gust) * Math.min(1, h / F0.rafagas.suavizado_s);
    _air.copy(q.tan).multiplyScalar(EN.viento ? -F0.viento_tubo_m_s * (1 + F0.rafagas.factor * s.gust) : 0);
    _rel.subVectors(s.v, _air); const sp = _rel.length();
    // resistencia: el limitador del computador en todas partes, más algo de arrastre extra si el aire es más denso que en la Tierra (Titán)
    _F.addScaledVector(_rel, -0.5 * (rhoLim + 0.3 * Math.max(0, rho - rhoLim)) * cn.cd_a_m2 * sp - cn.arrastre_lineal_N_s_m);
    if (AL && qd > 1 && sp > 0.1) _F.addScaledVector(_rel, -(s.L * s.L) / (qd * AL.superficie_m2 * Math.PI * AL.alargamiento) / sp);
    if (AL) _F.addScaledVector(_rh, -s.v.dot(_rh) * AL.amortiguacion_lateral_1_s * M * w);
    if (prox > 0) _F.addScaledVector(q.nOut, Pp.succion_factor * (s.T + s.L) * prox * prox);
    s.v.addScaledVector(_F, h / M); s.p.addScaledVector(s.v, h);
    s.P = s.E > 0 ? s.Ph * Math.pow(s.T / (M * GREF), 1.5) + cn.potencia_auxiliar_W : 0;
    s.E -= s.P * h / 3600;
    const h0 = s.headYaw; s.headYaw += (s.aimYaw - s.headYaw) * Math.min(1, h / cn.tau_rumbo_s); s.yawRate = (s.headYaw - h0) / h;
    return choque(s, cn, h, tubo);
  }

  function choque(s, cn, h, tubo) {
    const Pp = CONFIG.fisicas.pared, q = s.q, rc = cn.radio_choque_m;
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

  // Vuelo en el vacío: propulsores (RCS e iónicos) empujan directo en la dirección pedida, sin inclinar la nave.
  // La nave solo se ladea un poco al acelerar de lado (estético). Sin ala, sin viento; el tope de velocidad lo
  // mantiene el computador de vuelo con retrocohetes.
  function pasoVacio(s, cn, m, h, tubo, EN, M, G, w, vf) {
    const Tmax = cn.empuje_peso * M * GREF;
    let Tm = Math.min(_T.length(), Tmax); if (!(s.E > 0)) Tm = 0;
    s.T += (Tm - s.T) * Math.min(1, h / cn.tau_motor_s);
    // actitud: casi vertical, con un ladeo suave hacia la aceleración lateral
    _dT.set(_a.x * 0.045, 1, _a.z * 0.045).normalize();
    const ang = Math.acos(TH.clamp(s.up.dot(_dT), -1, 1));
    if (ang > 1e-5) {
      const st = Math.min(ang * Math.min(1, h / cn.tau_actitud_s), cn.giro_actitud_max_grados_s * D * h);
      _qq.setFromUnitVectors(s.up, _dT); _qi.set(0, 0, 0, 1).slerp(_qq, st / ang); s.up.applyQuaternion(_qi).normalize();
    }
    s.L = 0;
    const lT = _T.length();
    _F.copy(lT > 1e-6 ? _T : _v0).multiplyScalar(lT > 1e-6 ? s.T / lT : 0); _F.y -= M * G;
    const sp = s.v.length();
    _F.addScaledVector(s.v, -0.5 * CONFIG.fisicas.densidad_aire_kg_m3 * cn.cd_a_m2 * sp - cn.arrastre_lineal_N_s_m); // limitador del computador
    if (cn.ala) _F.addScaledVector(_rh, -s.v.dot(_rh) * cn.ala.amortiguacion_lateral_1_s * M * w); // RCS anula el derrape
    s.v.addScaledVector(_F, h / M); s.p.addScaledVector(s.v, h);
    s.P = s.E > 0 ? s.Ph * Math.pow(s.T / (M * GREF), 1.5) + cn.potencia_auxiliar_W : 0;
    s.E -= s.P * h / 3600;
    const h0 = s.headYaw; s.headYaw += (s.aimYaw - s.headYaw) * Math.min(1, h / cn.tau_rumbo_s); s.yawRate = (s.headYaw - h0) / h;
    return choque(s, cn, h, tubo);
  }

  const _x = new V(), _z = new V(), _y = new V(), _mm = new THREE.Matrix4(), _pB = new V(), _pLoc = new V();
  const _cAzulJet = new THREE.Color(0x32a4ff), _cNaranjaJet = new THREE.Color(0xff6b2b), _cAzulNuc = new THREE.Color(0xc4ecff);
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
    const maxInc = m.inclinacion_ducto_max_grados * D;
    mod.inc += (w * maxInc - mod.inc) * Math.min(1, dt / 0.26);
    const fracT = maxInc > 0.01 ? TH.clamp(mod.inc / maxInc, 0, 1) : w;
    const emp = s ? TH.clamp(s.T / (cn.empuje_peso * cn.masa_kg * GREF) * (TH.Entorno && TH.Entorno.vacio ? 2.2 : 1), 0, 1) : 0.45;
    const vac = !!(TH.Entorno && TH.Entorno.vacio);
    const enHiper = s && s.hiperT > 0;

    mod.ductos.forEach(d => {
      const on = d.apagaEnAla ? Math.max(0, 1 - fracT * 1.15) : 1, op = d.op || [0.15, 0.75];
      if (d.inclina !== false) d.piv.rotation.x = -mod.inc;
      // sin aire las hélices no sirven: se ocultan y se enciende el núcleo del propulsor iónico
      d.rotor.visible = !vac;
      if (d.ionico) {
        d.ionico.visible = vac;
        if (vac) { const k = (0.35 + 0.65 * emp) * on; d.ionico.userData.mat.forEach((mt, j) => { mt.opacity = TH.clamp(k * (j ? 0.55 : 0.95) * (0.92 + 0.08 * Math.sin(mod.t * 31 + j)), 0, 1); }); }
      }
      if (!vac) d.rotor.rotation.y += dt * (48 + 190 * Math.sqrt(emp)) * on;
      d.disco.material.opacity = (op[0] + op[1] * emp) * on;
    });

    if (mod.actuadores && mod.actuadores.length) {
      mod.raiz.updateMatrixWorld(true);
      mod.actuadores.forEach(ac => {
        ac.anclaFin.getWorldPosition(_pB);
        _pLoc.copy(_pB);
        ac.anclaBase.worldToLocal(_pLoc);
        ac.gCil.lookAt(_pB);
        ac.gVastago.scale.set(1, 1, Math.max(0.01, _pLoc.length()));
      });
    }

    if (mod.bielas) {
      mod.bielas.forEach(bl => {
        bl.malla.position.set(bl.x, bl.y0 - Math.cos(mod.inc) * bl.r, bl.zCentro + Math.sin(mod.inc) * bl.r);
      });
    }

    if (mod.compuertasVtol) {
      const aper = 1 - TH.sstep(0.08, 0.88, fracT);
      mod.compuertasVtol.forEach(cv => { cv.piv.rotation[cv.eje] = cv.angAbierto * aper; });
    }

    if (mod.alerones) {
      const mx = s && s.mandoX ? s.mandoX : Math.sin(mod.t * 1.2) * 0.14;
      const my = s && s.mandoY ? s.mandoY : 0;
      const flap = (1 - fracT) * 0.3;
      mod.alerones.forEach(al => { al.piv.rotation.x = flap + al.sg * mx * 0.34 - my * 0.16; });
    }

    if (mod.iris) {
      const angIris = -0.25 + emp * 0.24 + (enHiper ? 0.16 : 0) + 0.02 * Math.sin(mod.t * 22);
      mod.iris.forEach(ir => ir.petalos.forEach(p => { p.rotation.z = angIris; }));
    }

    if (mod.llamas) {
      mod.llamas.forEach(ll => {
        const on = ll.apaga ? Math.max(0, 1 - fracT * 1.18) : 1;
        ll.cono.visible = on > 0.04;
        const pulso = 0.94 + 0.1 * Math.sin(mod.t * 52 + Math.random() * 1.2);
        const largo = (0.55 + 1.1 * emp + (enHiper ? 0.95 : 0)) * pulso * on;
        ll.cono.scale.set(0.88 + 0.2 * emp, largo, 0.88 + 0.2 * emp);
        if (ll.u) {
          ll.u.uT.value = mod.t;
          ll.u.uEmp.value = enHiper ? 1.25 : emp;
          ll.u.uOp.value = on;
        }
      });
    }

    mod.motores.forEach(gl => {
      const base = gl.userData.base || (gl.userData.base = gl.scale.x), on = gl.userData.apaga ? Math.max(0, 1 - fracT * 1.15) : 1;
      gl.material.color.copy(_cAzulJet);
      gl.scale.setScalar(base * (0.62 + 0.72 * emp * (0.93 + 0.14 * Math.random())) * Math.max(0.05, on));
      gl.material.opacity = (0.28 + 0.36 * emp + (enHiper ? 0.16 : 0)) * on;
    });
    mod.luces.forEach(l => { if (l.tipo === "estrobo") l.gl.visible = (mod.t % 1.1) < 0.07 || ((mod.t % 1.1) > 0.16 && (mod.t % 1.1) < 0.21); });
    if (s && s.tonelT > 0) {
      const u = TH.clamp(1 - s.tonelT / 0.44, 0, 1);
      mod.cuerpo.rotation.z = -(s.tonelDir || 1) * Math.PI * 2 * (u * u * (3 - 2 * u));
    } else {
      mod.cuerpo.rotation.z *= Math.max(0, 1 - dt * 16);
    }
    mod.cuerpo.visible = visible;
    if (cam) actualizarEstelas(mod, cam, s);
  }

  return { crearModelo: cn => TH.NaveModelo.crear(cn), crearEstelas, liberarEstelas, nuevoEstado, paso, orientar, velMax, animar };
})();
