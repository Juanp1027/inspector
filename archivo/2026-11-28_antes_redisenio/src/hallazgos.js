// Hallazgos sobre las paredes: grietas (fijas), corrosión (crece), fugas (se desplazan y lanzan un chorro) y
// obstrucciones (fijas y sólidas). Se escanean con el gatillo izquierdo y se eliminan con el derecho.
TH.Hallazgos = (function () {
  const V = THREE.Vector3, D = TH.D;

  // Punto de la pared en el ángulo th: posición, normal hacia adentro y tangente. Devuelve el radio menor de la sección.
  const _sec = {}, _np = [0, 0, 0];
  // En el mundo abierto (ab) el hallazgo va en la cara exterior de la tubería, con la normal hacia afuera.
  function marcoPared(r, iF, th, inset, pos, n, tan, ab) {
    const i = TH.clamp(Math.floor(iF), 0, r.n - 2), f = TH.clamp(iF - i, 0, 1);
    const c = new V().copy(r.pts[i]).lerp(r.pts[i + 1], f);
    const la = new V().copy(r.lat[i]).lerp(r.lat[i + 1], f).normalize(), up = new V().copy(r.up[i]).lerp(r.up[i + 1], f).normalize();
    if (ab) {
      c.addScaledVector(up, -ab.off);
      n.copy(la).multiplyScalar(Math.cos(th)).addScaledVector(up, Math.sin(th));
      pos.copy(c).addScaledVector(n, ab.Rp + inset);
      if (tan) tan.copy(r.tan[i]).lerp(r.tan[i + 1], f).normalize();
      return ab.Rp * 2;
    }
    const S = TH.Tubo.seccion(r, iF, _sec); TH.Tubo.nPolar(S.a, S.b, S.nT, S.nB, th, _np);
    pos.copy(c).addScaledVector(la, Math.cos(th) * _np[2]).addScaledVector(up, Math.sin(th) * _np[2]);
    n.copy(la).multiplyScalar(-_np[0]).addScaledVector(up, -_np[1]);
    pos.addScaledVector(n, inset);
    if (tan) tan.copy(r.tan[i]).lerp(r.tan[i + 1], f).normalize();
    return Math.min(S.a, S.b);
  }

  // ---------------- Mallas ----------------
  function cinta(puntos, ancho) {   // tira plana (plano XY) a lo largo de una polilínea
    const pos = [], idx = [];
    puntos.forEach((p, i) => {
      const a = puntos[Math.max(0, i - 1)], b = puntos[Math.min(puntos.length - 1, i + 1)];
      let nx = -(b.y - a.y), ny = b.x - a.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const w = ancho * (i === 0 || i === puntos.length - 1 ? 0.2 : 1) / 2;
      pos.push(p.x + nx * w, p.y + ny * w, 0, p.x - nx * w, p.y - ny * w, 0);
      if (i > 0) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }
  let texOx = null;
  function texCorrosion() {
    return texOx || (texOx = TH.mkTex(128, 128, (c, w, h) => {
      const r = TH.rng(31);
      for (let i = 0; i < 90; i++) {
        const a = r() * 6.28, d = Math.pow(r(), 0.7) * 50, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rr = 6 + r() * 16;
        const g = c.createRadialGradient(x, y, 0, x, y, rr), cols = ["150,70,20", "190,95,30", "110,45,15", "220,130,50"], col = cols[(r() * 4) | 0];
        g.addColorStop(0, `rgba(${col},.85)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(40,15,5,.6)"; c.beginPath(); c.arc(64 + (r() - .5) * 70, 64 + (r() - .5) * 70, 1 + r() * 3, 0, 7); c.fill(); }
    }));
  }
  function mallaTipo(h, rnd) {
    const g = new THREE.Group(), c = h.cfg, col = new THREE.Color(c.color);
    if (h.tipo === "grieta") {
      const L = TH.rango(rnd, c.largo_m), pts = [], N = 10;
      let x = 0; for (let i = 0; i <= N; i++) { x += (rnd() - 0.5) * 0.12; pts.push(new THREE.Vector2(x, -L / 2 + L * i / N)); }
      const br = pts[4 + ((rnd() * 3) | 0)], ram = [br]; let bx = br.x, by = br.y;
      for (let i = 0; i < 4; i++) { bx += (rnd() > 0.5 ? 1 : -1) * 0.05 + 0.06; by += 0.05 + rnd() * 0.04; ram.push(new THREE.Vector2(bx, by)); }
      [pts, ram].forEach(P => {
        g.add(new THREE.Mesh(cinta(P, 0.07), new THREE.MeshBasicMaterial({ color: 0x080503, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
        const nucleo = new THREE.Mesh(cinta(P, 0.02), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
        nucleo.position.z = 0.003; g.add(nucleo); (h.brillos = h.brillos || []).push(nucleo.material);
      });
      h.rImpacto = c.radio_impacto_m;
    } else if (h.tipo === "corrosion") {
      const disco = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshLambertMaterial({ map: texCorrosion(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      disco.rotation.z = rnd() * 6.28; g.add(disco); h.disco = disco;
    } else if (h.tipo === "fuga") {
      const tubito = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0x2a3336, metalness: 0.6, roughness: 0.4 }));
      tubito.rotation.x = Math.PI / 2; tubito.position.z = 0.05; g.add(tubito);
      const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: col })); nuc.position.z = 0.13; g.add(nuc);
      const gl = TH.glow(col, 0.5); gl.position.z = 0.14; g.add(gl);
      const N = 50, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), vida = new Float32Array(N);
      for (let i = 0; i < N; i++) vida[i] = Math.random();
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const chorro = new THREE.Points(pg, new THREE.PointsMaterial({ color: col, size: 0.09, map: TH.glowTex(), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
      chorro.frustumCulled = false; g.add(chorro); h.chorro = { pos, vel, vida, N, pts: chorro };
      h.rImpacto = c.radio_impacto_m;
    } else if (h.tipo === "obstruccion") {
      const geo = new THREE.IcosahedronGeometry(h.rObs, 1), pa = geo.attributes.position, mapa = {};
      for (let i = 0; i < pa.count; i++) {   // deformar igual los vértices repetidos para que no se abran grietas
        const k = pa.getX(i).toFixed(3) + pa.getY(i).toFixed(3) + pa.getZ(i).toFixed(3);
        const f = mapa[k] || (mapa[k] = 0.75 + rnd() * 0.45); pa.setXYZ(i, pa.getX(i) * f, pa.getY(i) * f, pa.getZ(i) * f);
      }
      geo.computeVertexNormals();
      const roca = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, metalness: 0.1, flatShading: true, emissive: col, emissiveIntensity: 0 }));
      roca.position.z = h.rObs * 0.45; g.add(roca); h.roca = roca;
      h.rImpacto = h.rObs;
    }
    // Marca de detectado: anillo que late
    const marca = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    marca.position.z = h.tipo === "obstruccion" ? h.rObs * 0.5 : 0.02; marca.visible = false; g.add(marca); h.marca = marca;
    return g;
  }

  // ---------------- Generación ----------------
  function generar(tubo, cfg, semilla, scene) {
    const rnd = TH.rng(semilla), tipos = Object.keys(cfg.tipos), lista = [], ds = tubo.ds, grupo = new THREE.Group();
    const media = 100 / cfg.densidad_por_100m, est = { h: [] }, q = {}, tmpP = new V(), tmpN = new V();
    let s = cfg.sin_hallazgos_inicio_m;
    const tot = tipos.reduce((a, k) => a + cfg.tipos[k].peso, 0);
    while (s < tubo.L - tubo.cfg.final_recto_m) {
      s += cfg.separacion_min_m + rnd() * 2 * Math.max(0, media - cfg.separacion_min_m);
      // ¿en un ramal?
      let k = 0;
      tubo.ramales.forEach((r, kk) => { if (kk > 0 && s > r.i0 * ds + 20 && s < r.i1 * ds - 20 && rnd() < 0.5) k = kk; });
      const r = tubo.ramales[k], iF = s / ds - r.i0;
      if (iF < 1 || iF > r.n - 2) continue;
      let x = rnd() * tot, ti = 0; while (ti < tipos.length - 1 && x > cfg.tipos[tipos[ti]].peso) { x -= cfg.tipos[tipos[ti]].peso; ti++; }
      const tipo = tipos[ti], c = cfg.tipos[tipo];
      const AB = tubo.ab && tubo.ab.cfg;
      const th = tipo === "obstruccion" ? (AB ? Math.PI / 2 : -Math.PI / 2) + (rnd() - 0.5) * (AB ? 1.2 : 1.8)
        : AB ? TH.rango(rnd, AB.angulo_hallazgos_grados) * D : rnd() * Math.PI * 2;
      const rr = marcoPared(r, iF, th, 0, tmpP, tmpN, null, tubo.ab);
      // fuera de los huecos de unión (dentro de otro ramal)
      let hueco = false;
      tubo.ramales.forEach((o, kk) => { if (kk === k) return; const e = { h: [] }; const qq = TH.Tubo.consulta({ ramales: [o], ds }, tmpP, e, {c: new V(), nOut: new V(), tan: new V()}); if (qq.clear > -0.4) hueco = true; });
      if (hueco) continue;
      const h = { tipo, cfg: c, k, iF0: iF, iF, th0: th, th, vida: c.vida || c.vida_min, dano: 0, detectado: false, prog: 0, destruido: false, pos: new V(), n: new V(), tan: new V(), centro: new V(), rImpacto: 0.4 };
      if (tipo === "obstruccion") h.rObs = Math.min(TH.rango(rnd, c.radio_m), rr * c.fraccion_max_radio_tubo);
      if (tipo === "corrosion") h.r = c.radio_inicial_m;
      h.malla = mallaTipo(h, rnd); grupo.add(h.malla);
      colocar(tubo, h);
      lista.push(h);
    }
    scene.add(grupo);
    return { lista, grupo, total: lista.length };
  }
  function colocar(tubo, h) {
    const r = tubo.ramales[h.k];
    marcoPared(r, h.iF, h.th, 0.01, h.pos, h.n, h.tan, tubo.ab);
    h.malla.position.copy(h.pos); h.malla.up.copy(h.tan); h.malla.lookAt(h.pos.clone().add(h.n));
    h.centro.copy(h.pos).addScaledVector(h.n, h.tipo === "obstruccion" ? h.rObs * 0.45 : 0.05);
  }

  // ---------------- Comportamiento ----------------
  function actualizar(H, tubo, t, dt) {
    H.lista.forEach(h => {
      if (h.destruido) return;
      const c = h.cfg;
      if (h.tipo === "corrosion") {
        h.r = Math.min(c.radio_max_m, c.radio_inicial_m + c.crecimiento_m_s * t);
        h.frac = (h.r - c.radio_inicial_m) / (c.radio_max_m - c.radio_inicial_m);
        h.disco.scale.setScalar(h.r); h.rImpacto = h.r;
        h.vidaMax = Math.ceil(TH.lerp(c.vida_min, c.vida_max, h.frac)); h.vida = Math.max(0.01, h.vidaMax - h.dano);
      } else h.vidaMax = c.vida;
      if (h.tipo === "fuga") {
        const r = tubo.ramales[h.k];
        h.th = h.th0 + c.velocidad_angular_grados_s * D * t;
        h.iF = TH.clamp(h.iF0 + c.desplazamiento_axial_m / tubo.ds * Math.sin(2 * Math.PI * t / c.periodo_axial_s), 1, r.n - 2);
        colocar(tubo, h);
        const J = h.chorro, ang = c.chorro_semiangulo_grados * D, vel = c.chorro_largo_m / 0.6;
        for (let i = 0; i < J.N; i++) {
          J.vida[i] -= dt / 0.6;
          if (J.vida[i] <= 0) {
            J.vida[i] += 1; J.pos[i * 3] = J.pos[i * 3 + 1] = 0; J.pos[i * 3 + 2] = 0.14;
            const a = Math.random() * 6.28, sp = Math.tan(ang) * Math.random();
            J.vel[i * 3] = Math.cos(a) * sp * vel; J.vel[i * 3 + 1] = Math.sin(a) * sp * vel; J.vel[i * 3 + 2] = vel * (0.7 + 0.3 * Math.random());
          }
          for (let a = 0; a < 3; a++) J.pos[i * 3 + a] += J.vel[i * 3 + a] * dt;
        }
        J.pts.geometry.attributes.position.needsUpdate = true;
      }
      if (h.detectado) { const k = 1 + 0.12 * Math.sin(t * 6); h.marca.scale.setScalar(h.rImpacto * 1.3 * k); h.marca.material.opacity = 0.55 + 0.35 * Math.sin(t * 6); }
      if (h.flash > 0) {
        h.flash -= dt;
        if (h.roca) h.roca.material.emissiveIntensity = Math.max(0, h.flash) * 4;
      }
    });
  }
  // Escaneo: los hallazgos dentro del cono y a la vista acumulan progreso hasta quedar marcados
  const _v = new V(), _p = new V();
  function decaer(h, amt) {   // el progreso se pierde si se deja de escanear; la calidad acumulada baja en proporción
    if (h.detectado || !h.prog) return;
    const p = Math.max(0, h.prog - amt); h.calSum = h.prog > 0 ? (h.calSum || 0) * p / h.prog : 0; h.prog = p;
  }
  // estab: estabilidad de la nave de 0 a 1. La calidad de cada inspección es el promedio mientras se escanea.
  function escanear(H, tubo, o, dir, ce, dt, est, estab) {
    const nuevos = [], cosA = Math.cos(ce.semiangulo_grados * D), I = CONFIG.hallazgos.inspeccion;
    H.lista.forEach(h => {
      h.enCono = false;
      if (h.destruido || h.detectado) return;
      _v.subVectors(h.centro, o); const d = _v.length();
      if (d > ce.alcance_m || d < 0.2 || _v.dot(dir) / d < cosA) { decaer(h, dt); return; }
      if (!aLaVista(tubo, o, h.centro, d, est)) { decaer(h, dt); return; }
      h.enCono = true;
      h.qDist = TH.clamp(1 - (d - I.distancia_optima_m) / Math.max(1, ce.alcance_m - I.distancia_optima_m), 0, 1); h.qEst = estab;
      h.qAhora = h.qDist * (0.4 + 0.6 * estab);
      const inc = dt / ce.tiempo_marcado_s; h.prog += inc; h.calSum = (h.calSum || 0) + h.qAhora * inc;
      if (h.prog >= 1) {
        h.detectado = true; h.calidad = h.calSum / h.prog; h.nota = I.notas.find(n => h.calidad >= n.minimo) || I.notas[I.notas.length - 1]; h.marca.visible = true; (h.brillos || []).forEach(m => m.opacity = 1); nuevos.push(h); }
    });
    return nuevos;
  }
  const _lq = { c: new V(), nOut: new V(), tan: new V() };
  function aLaVista(tubo, o, p, d, est) {
    const e = { h: est.h.slice() }, n = Math.ceil(d / 1.2);
    for (let i = 1; i < n; i++) {
      const f = i / n; if (d * (1 - f) < 0.9) break;
      _p.copy(o).lerp(p, f);
      if (TH.Tubo.consulta(tubo, _p, e, _lq).clear < -0.05) return false;
    }
    return true;
  }
  // ¿Un proyectil en p (radio rp) toca algún hallazgo? s: distancia a lo largo del tubo para filtrar
  function impacto(H, p, rp, extra) {
    let mejor = null, md = Infinity;
    for (const h of H.lista) {
      if (h.destruido) continue;
      const d = h.centro.distanceTo(p) - h.rImpacto - rp - (extra || 0);
      if (d < 0 && d < md) { md = d; mejor = h; }
    }
    return mejor;
  }
  function danar(H, h, dano) {
    h.dano += dano; h.vida -= dano; h.flash = 0.15;
    if (h.vida <= 0) { h.destruido = true; h.malla.visible = false; return true; }
    return false;
  }
  function puntos(h, P) {
    let pts = h.cfg.puntos;
    if (h.tipo === "corrosion") pts *= TH.lerp(h.cfg.factor_puntos_pequena, h.cfg.factor_puntos_grande, h.frac || 0);
    if (h.detectado) pts *= P.multiplicador_detectado * (h.nota ? h.nota.factor : 1);
    return Math.round(pts);
  }
  // Obstrucciones sólidas: empujan la nave fuera de la esfera
  const _d = new V();
  function chocarObstrucciones(H, s, rc) {
    for (const h of H.lista) {
      if (h.destruido || h.tipo !== "obstruccion") continue;
      _d.subVectors(s.p, h.centro); const d = _d.length(), lim = h.rObs * 0.9 + rc;
      if (d < lim && d > 1e-6) {
        _d.divideScalar(d); s.p.addScaledVector(_d, lim - d);
        const vn = -s.v.dot(_d); if (vn > 0) s.v.addScaledVector(_d, vn * (1 + CONFIG.fisicas.pared.restitucion));
        return { h, vn: Math.max(0, vn) };
      }
    }
    return null;
  }
  // Chorro de las fugas: empuja y descarga la batería si la nave está dentro del cono
  function chorros(H, p) {
    let dano = 0; const F = new V();
    for (const h of H.lista) {
      if (h.destruido || h.tipo !== "fuga") continue;
      const c = h.cfg; _d.subVectors(p, h.pos); const ax = _d.dot(h.n);
      if (ax < 0 || ax > c.chorro_largo_m) continue;
      const rad = _d.clone().addScaledVector(h.n, -ax).length();
      if (rad > 0.15 + ax * Math.tan(c.chorro_semiangulo_grados * D)) continue;
      dano += c.chorro_dano_Wh_s; F.addScaledVector(h.n, c.chorro_fuerza_N * (1 - ax / c.chorro_largo_m));
    }
    return dano > 0 ? { dano, F } : null;
  }
  return { generar, actualizar, escanear, decaer, impacto, danar, puntos, chocarObstrucciones, chorros };
})();
