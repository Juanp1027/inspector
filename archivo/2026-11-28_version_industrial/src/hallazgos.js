// Hallazgos en paredes (con sello de reparación), escaneo dinámico por encuadre, orbes de energía,
// obstáculos de pilotaje (compuertas parciales y rotores industriales) y aros de recarga de batería.
TH.Hallazgos = (function () {
  const V = THREE.Vector3, D = TH.D;
  const _sec = {}, _np = [0, 0, 0];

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

  function cinta(puntos, ancho) {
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

  let texOx = null, texPeligro = null;
  function texCorrosion() {
    return texOx || (texOx = TH.mkTex(128, 128, (c) => {
      const r = TH.rng(31);
      for (let i = 0; i < 95; i++) {
        const a = r() * 6.28, d = Math.pow(r(), 0.7) * 52, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rr = 6 + r() * 16;
        const g = c.createRadialGradient(x, y, 0, x, y, rr), cols = ["165,75,20", "210,105,30", "120,45,15", "245,150,45"], col = cols[(r() * 4) | 0];
        g.addColorStop(0, `rgba(${col},.88)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      for (let i = 0; i < 45; i++) { c.fillStyle = "rgba(40,15,5,.65)"; c.beginPath(); c.arc(64 + (r() - .5) * 70, 64 + (r() - .5) * 70, 1 + r() * 3, 0, 7); c.fill(); }
    }));
  }
  function texFranjas() {
    return texPeligro || (texPeligro = TH.mkTex(128, 128, (c, w, h) => {
      c.fillStyle = "#191e22"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "#f5a623"; c.lineWidth = 14;
      for (let x = -h; x < w * 2; x += 36) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); }
      c.strokeStyle = "rgba(0,0,0,.6)"; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
    }, true));
  }

  function mallaTipo(h, rnd) {
    const raiz = new THREE.Group(), vivo = new THREE.Group(), c = h.cfg, col = new THREE.Color(c.color);
    raiz.add(vivo); h.vivoG = vivo;
    if (h.tipo === "grieta") {
      const L = TH.rango(rnd, c.largo_m), pts = [], N = 11;
      let x = 0; for (let i = 0; i <= N; i++) { x += (rnd() - 0.5) * 0.14; pts.push(new THREE.Vector2(x, -L / 2 + L * i / N)); }
      const br = pts[4 + ((rnd() * 3) | 0)], ram = [br]; let bx = br.x, by = br.y;
      for (let i = 0; i < 4; i++) { bx += (rnd() > 0.5 ? 1 : -1) * 0.06 + 0.06; by += 0.05 + rnd() * 0.05; ram.push(new THREE.Vector2(bx, by)); }
      [pts, ram].forEach(P => {
        vivo.add(new THREE.Mesh(cinta(P, 0.085), new THREE.MeshBasicMaterial({ color: 0x090604, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
        const nucleo = new THREE.Mesh(cinta(P, 0.028), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
        nucleo.position.z = 0.005; vivo.add(nucleo); (h.brillos = h.brillos || []).push(nucleo.material);
      });
      const gl = TH.glow(c.color, 0.55); gl.position.z = 0.04; gl.material.opacity = 0.55; vivo.add(gl);
      h.rImpacto = c.radio_impacto_m;
    } else if (h.tipo === "corrosion") {
      const disco = new THREE.Group();
      const placa = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshLambertMaterial({ map: texCorrosion(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      placa.rotation.z = rnd() * 6.28; disco.add(placa);
      const matNod = new THREE.MeshStandardMaterial({ color: 0xd96b1f, emissive: 0xff6a00, emissiveIntensity: 0.35, roughness: 0.65, flatShading: true });
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * 6.28 + rnd(), rr = 0.2 + rnd() * 0.42;
        const nod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + rnd() * 0.1, 0), matNod);
        nod.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.04); nod.scale.z = 0.45; disco.add(nod);
      }
      vivo.add(disco); h.disco = disco;
    } else if (h.tipo === "fuga") {
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 20), new THREE.MeshStandardMaterial({ color: 0x323e44, metalness: 0.75, roughness: 0.35 }));
      base.position.z = 0.02; vivo.add(base);
      const tubito = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0x243036, metalness: 0.7, roughness: 0.35 }));
      tubito.rotation.x = Math.PI / 2; tubito.position.z = 0.06; vivo.add(tubito);
      const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); nuc.position.z = 0.14; vivo.add(nuc);
      const gl = TH.glow(c.color, 0.68); gl.position.z = 0.16; vivo.add(gl);
      const N = 56, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), vida = new Float32Array(N);
      for (let i = 0; i < N; i++) vida[i] = Math.random();
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const chorro = new THREE.Points(pg, new THREE.PointsMaterial({ color: c.color, size: 0.11, map: TH.glowTex(), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
      chorro.frustumCulled = false; vivo.add(chorro); h.chorro = { pos, vel, vida, N, pts: chorro };
      h.rImpacto = c.radio_impacto_m;
    } else if (h.tipo === "obstruccion") {
      // Racimo de bloques rocosos/concreto con núcleo incandescente de fractura
      const racimo = new THREE.Group();
      const matRoca = new THREE.MeshStandardMaterial({ color: 0x5c5048, roughness: 0.88, metalness: 0.12, flatShading: true, emissive: col, emissiveIntensity: 0.08 });
      const matVeta = new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
      const sub = [[0, 0, 0.42, 0.88], [0.42, 0.25, 0.28, 0.55], [-0.38, 0.2, 0.26, 0.52], [0.1, -0.4, 0.25, 0.5]];
      sub.forEach(([ox, oy, oz, sc]) => {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(h.rObs * sc, 0), matRoca);
        b.position.set(ox * h.rObs, oy * h.rObs, oz * h.rObs);
        b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        b.scale.set(1, 0.8 + rnd() * 0.35, 0.85 + rnd() * 0.3);
        b.castShadow = true; racimo.add(b);
      });
      const aroVeta = new THREE.Mesh(new THREE.TorusGeometry(h.rObs * 0.52, 0.025, 6, 18), matVeta);
      aroVeta.position.z = h.rObs * 0.45; aroVeta.rotation.x = 0.4; racimo.add(aroVeta);
      const gl = TH.glow(c.color, h.rObs * 1.4); gl.position.z = h.rObs * 0.55; gl.material.opacity = 0.45; racimo.add(gl);
      vivo.add(racimo); h.rocaMat = matRoca;
      h.rImpacto = h.rObs;
    }
    // Marca de detectado
    const marca = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    marca.position.z = h.tipo === "obstruccion" ? h.rObs * 0.55 : 0.025; marca.visible = false; vivo.add(marca); h.marca = marca;

    // Sello permanente de reparación cuando se elimina el hallazgo
    const sello = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 24), new THREE.MeshBasicMaterial({ color: 0x38f2d2, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    sello.position.z = 0.02; sello.visible = false; raiz.add(sello); h.sello = sello;
    return raiz;
  }

  // ---------------- Obstáculos de maniobra y Celdas de energía ----------------
  function crearObstaculosYCeldas(tubo, rnd, grupo) {
    const obs = [], celdas = [], ds = tubo.ds, OB = tubo.cfg.obstaculos, CE = tubo.cfg.celdas;
    const main = tubo.ramales[0];

    // 1. Obstáculos: compuertas parciales / rotores en túnel, o pórticos industriales en exterior
    if (OB) {
      let s = OB.sin_obstaculos_inicio_m;
      const media = 100 / OB.densidad_por_100m;
      while (s < tubo.L - tubo.cfg.final_recto_m - 25) {
        s += OB.separacion_min_m + rnd() * Math.max(10, media - OB.separacion_min_m);
        const i = Math.round(s / ds);
        if (i < 5 || i >= main.n - 10 || main.solapa[i]) continue;
        // evitar justo donde nace o muere una bifurcación
        if (tubo.bifs.some(b => Math.abs(s - b.s0) < 18 || Math.abs(s - b.s1) < 18)) continue;

        const c = main.pts[i], la = main.lat[i], up = main.up[i], tn = main.tan[i];
        const basis = new THREE.Matrix4().makeBasis(la, up, tn);

        if (tubo.ab) {
          // Pórtico de inspección sobre la tubería: obliga a pasar limpio bajo el arco o volar rasante
          const g = new THREE.Group(); g.position.copy(c); g.quaternion.setFromRotationMatrix(basis);
          const R = tubo.ab.cfg.radio_ruta_m * 0.92;
          const matP = new THREE.MeshStandardMaterial({ map: texFranjas(), roughness: 0.55, metalness: 0.5 });
          const viga = new THREE.Mesh(new THREE.BoxGeometry(R * 2.2, 0.48, 0.52), matP);
          viga.position.y = R * 0.62; viga.castShadow = true; g.add(viga);
          [-1, 1].forEach(sg => {
            const pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, R * 2.1, 0.42), matP);
            pil.position.set(sg * R * 1.05, -R * 0.25, 0); pil.castShadow = true; g.add(pil);
            const bal = TH.glow("#ff6b4a", 0.9); bal.position.set(sg * R * 1.05, R * 0.72, 0); g.add(bal);
          });
          grupo.add(g);
          obs.push({ tipo: "portico", s, c: c.clone(), la: la.clone(), up: up.clone(), tn: tn.clone(), yBarra: R * 0.62, xPilar: R * 1.05, grosor: 0.35, malla: g });
        } else if (main.rad[i] > tubo.R0 * 1.02 && rnd() < 0.42) {
          // Rotor industrial de ventilación de 2 aspas giratorias en tramos amplios
          const g = new THREE.Group(); g.position.copy(c); g.quaternion.setFromRotationMatrix(basis);
          const R = Math.min(main.a[i], main.b[i]) * 0.92;
          const piv = new THREE.Group(); g.add(piv);
          const matM = new THREE.MeshStandardMaterial({ map: texFranjas(), roughness: 0.5, metalness: 0.6 });
          const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.55, 16), new THREE.MeshStandardMaterial({ color: 0x252e34, metalness: 0.8, roughness: 0.3 }));
          cubo.rotation.x = Math.PI / 2; piv.add(cubo);
          const aspa = new THREE.Mesh(new THREE.BoxGeometry(R * 1.92, 0.46, 0.22), matM); piv.add(aspa);
          [-1, 1].forEach(sg => { const gl = TH.glow("#ff8a3d", 0.85); gl.position.x = sg * R * 0.88; piv.add(gl); });
          grupo.add(g);
          obs.push({ tipo: "rotor", s, c: c.clone(), la: la.clone(), up: up.clone(), tn: tn.clone(), R, anchoAspa: 0.26, rHub: 0.44, ang0: rnd() * 6.28, ang: 0, vel: (rnd() < 0.5 ? 1 : -1) * OB.giro_rotor_grados_s * D, piv, grosor: OB.grosor_m });
        } else {
          // Compuerta parcial: bloquea casi la mitad de la sección por un costado, techo o base
          const dirIdx = (rnd() * 4) | 0, ang = dirIdx * Math.PI / 2; // 0 der, PI/2 arriba, PI izq, 3PI/2 abajo
          const nx = Math.cos(ang), ny = Math.sin(ang);
          const Rdir = Math.abs(nx) > 0.5 ? main.a[i] : main.b[i], Rperp = Math.abs(nx) > 0.5 ? main.b[i] : main.a[i];
          const g = new THREE.Group(); g.position.copy(c); g.quaternion.setFromRotationMatrix(basis);
          const matC = new THREE.MeshStandardMaterial({ map: texFranjas(), roughness: 0.55, metalness: 0.5 });
          const wC = Math.abs(nx) > 0.5 ? Rdir * 1.05 : Rperp * 2.1, hC = Math.abs(ny) > 0.5 ? Rdir * 1.05 : Rperp * 2.1;
          const bloque = new THREE.Mesh(new THREE.BoxGeometry(wC, hC, OB.grosor_m), matC);
          bloque.position.set(nx * Rdir * 0.52, ny * Rdir * 0.52, 0); g.add(bloque);
          // Borde luminoso en el labio libre para que se lea desde lejos
          const bordeW = Math.abs(nx) > 0.5 ? 0.08 : Rperp * 1.9, bordeH = Math.abs(ny) > 0.5 ? 0.08 : Rperp * 1.9;
          const labio = new THREE.Mesh(new THREE.BoxGeometry(bordeW, bordeH, OB.grosor_m + 0.05), new THREE.MeshBasicMaterial({ color: 0xff6b4a }));
          labio.position.set(nx * 0.02, ny * 0.02, 0); g.add(labio);
          const gl = TH.glow("#ff5a4e", 1.1); gl.position.set(nx * 0.1, ny * 0.1, 0); g.add(gl);
          grupo.add(g);
          obs.push({ tipo: "compuerta", s, c: c.clone(), la: la.clone(), up: up.clone(), tn: tn.clone(), nx, ny, umbral: 0.0, Rdir, grosor: OB.grosor_m * 0.55, malla: g });
        }
      }
    }

    // 2. Celdas / Aros de recarga de batería e impulso
    if (CE) {
      const matExt = new THREE.MeshBasicMaterial({ color: 0x38f2d2 });
      const matInt = new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const gExt = new THREE.TorusGeometry(CE.radio_m, 0.075, 10, 36);
      const gInt = new THREE.TorusGeometry(CE.radio_m * 0.76, 0.045, 8, 6);
      const ponerCelda = (r, k, iF) => {
        const i = TH.clamp(Math.round(iF), 4, r.n - 6);
        const p = r.pts[i].clone();
        if (!tubo.ab) p.addScaledVector(r.lat[i], (rnd() - 0.5) * r.a[i] * 0.55).addScaledVector(r.up[i], (rnd() - 0.5) * r.b[i] * 0.45);
        else p.addScaledVector(r.up[i], (rnd() - 0.5) * 1.2);
        const g = new THREE.Group(); g.position.copy(p); g.lookAt(p.clone().add(r.tan[i]));
        g.add(new THREE.Mesh(gExt, matExt));
        const inM = new THREE.Mesh(gInt, matInt); g.add(inM);
        const gl = TH.glow("#38f2d2", CE.radio_m * 2.4); gl.material.opacity = 0.55; g.add(gl);
        grupo.add(g);
        celdas.push({ p, tan: r.tan[i].clone(), malla: g, inM, k, vivo: true });
      };
      for (let c = 1; c <= CE.por_ruta_principal; c++) {
        const s = 90 + (tubo.L - 170) * (c - 0.35 + (rnd() - 0.5) * 0.35) / CE.por_ruta_principal;
        ponerCelda(main, 0, s / ds);
      }
      tubo.ramales.forEach((r, k) => {
        if (k === 0) return;
        for (let c = 1; c <= CE.por_ramal_critico; c++) {
          const iF = r.n * (0.22 + 0.56 * (c - 0.5) / CE.por_ramal_critico);
          ponerCelda(r, k, iF);
        }
      });
    }
    return { obs, celdas };
  }

  function generar(tubo, cfg, semilla, scene) {
    const rnd = TH.rng(semilla), tipos = Object.keys(cfg.tipos), lista = [], ds = tubo.ds, grupo = new THREE.Group();
    const media = 100 / cfg.densidad_por_100m, tmpP = new V(), tmpN = new V();
    let s = cfg.sin_hallazgos_inicio_m;
    const tot = tipos.reduce((a, k) => a + cfg.tipos[k].peso, 0);
    while (s < tubo.L - tubo.cfg.final_recto_m) {
      s += cfg.separacion_min_m + rnd() * 2 * Math.max(0, media - cfg.separacion_min_m);
      let k = 0;
      tubo.ramales.forEach((r, kk) => { if (kk > 0 && s > r.i0 * ds + 18 && s < r.i1 * ds - 18 && rnd() < 0.55) k = kk; });
      const r = tubo.ramales[k], iF = s / ds - r.i0;
      if (iF < 1 || iF > r.n - 2) continue;
      let x = rnd() * tot, ti = 0; while (ti < tipos.length - 1 && x > cfg.tipos[tipos[ti]].peso) { x -= cfg.tipos[tipos[ti]].peso; ti++; }
      const tipo = tipos[ti], c = cfg.tipos[tipo];
      const AB = tubo.ab && tubo.ab.cfg;
      const th = tipo === "obstruccion" ? (AB ? Math.PI / 2 : -Math.PI / 2) + (rnd() - 0.5) * (AB ? 1.1 : 1.7)
        : AB ? TH.rango(rnd, AB.angulo_hallazgos_grados) * D : rnd() * Math.PI * 2;
      const rr = marcoPared(r, iF, th, 0, tmpP, tmpN, null, tubo.ab);
      let hueco = false;
      tubo.ramales.forEach((o, kk) => {
        if (kk === k) return;
        const qq = TH.Tubo.consulta({ ramales: [o], ds }, tmpP, { h: [] }, { c: new V(), nOut: new V(), tan: new V() });
        if (qq.clear > -0.4) hueco = true;
      });
      if (hueco) continue;
      const h = { tipo, cfg: c, k, iF0: iF, iF, th0: th, th, vida: c.vida || c.vida_min, dano: 0, detectado: false, prog: 0, destruido: false, pos: new V(), n: new V(), tan: new V(), centro: new V(), rImpacto: 0.45 };
      if (tipo === "obstruccion") h.rObs = Math.min(TH.rango(rnd, c.radio_m), rr * c.fraccion_max_radio_tubo);
      if (tipo === "corrosion") h.r = c.radio_inicial_m;
      h.malla = mallaTipo(h, rnd); grupo.add(h.malla);
      colocar(tubo, h);
      lista.push(h);
    }

    const extra = crearObstaculosYCeldas(tubo, rnd, grupo);
    // Piscina de orbes de energía recolectables
    const orbes = [];
    const gOrbe = new THREE.OctahedronGeometry(0.16, 0);
    const matOrbe = new THREE.MeshBasicMaterial({ color: 0x5cffd6 });
    for (let i = 0; i < 18; i++) {
      const og = new THREE.Group(); og.visible = false;
      og.add(new THREE.Mesh(gOrbe, matOrbe));
      og.add(TH.glow("#38f2d2", 0.85));
      grupo.add(og);
      orbes.push({ m: og, p: new V(), vivo: false, vida: 0 });
    }

    scene.add(grupo);
    return { lista, obstaculos: extra.obs, celdas: extra.celdas, orbes, grupo, total: lista.length };
  }

  function colocar(tubo, h) {
    const r = tubo.ramales[h.k];
    marcoPared(r, h.iF, h.th, 0.012, h.pos, h.n, h.tan, tubo.ab);
    h.malla.position.copy(h.pos); h.malla.up.copy(h.tan); h.malla.lookAt(h.pos.clone().add(h.n));
    h.centro.copy(h.pos).addScaledVector(h.n, h.tipo === "obstruccion" ? h.rObs * 0.45 : 0.06);
  }

  function soltarOrbe(H, pos) {
    const o = H.orbes.find(x => !x.vivo); if (!o) return;
    o.vivo = true; o.vida = CONFIG.hallazgos.orbes_energia.vida_s;
    o.p.copy(pos); o.m.position.copy(pos); o.m.visible = true;
  }

  const _vo = new V();
  function actualizar(H, tubo, t, dt, sNave) {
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
      if (h.detectado) { const k = 1 + 0.12 * Math.sin(t * 6); h.marca.scale.setScalar(h.rImpacto * 1.32 * k); h.marca.material.opacity = 0.55 + 0.35 * Math.sin(t * 6); }
      if (h.flash > 0) {
        h.flash -= dt;
        if (h.rocaMat) h.rocaMat.emissiveIntensity = 0.08 + Math.max(0, h.flash) * 4.5;
      }
    });

    // Animar rotores y aros de recarga
    H.obstaculos.forEach(o => {
      if (o.tipo === "rotor") { o.ang = o.ang0 + o.vel * t; o.piv.rotation.z = o.ang; }
    });
    H.celdas.forEach((c, idx) => {
      if (!c.vivo) return;
      c.inM.rotation.z = t * 2.4 + idx;
      c.malla.scale.setScalar(1 + 0.06 * Math.sin(t * 5 + idx));
    });

    // Imán y recolección de orbes de energía
    let orbesRecogidos = 0;
    const OE = CONFIG.hallazgos.orbes_energia;
    H.orbes.forEach(o => {
      if (!o.vivo) return;
      o.vida -= dt; o.m.rotation.y += dt * 4; o.m.rotation.x += dt * 2.5;
      if (o.vida <= 0) { o.vivo = false; o.m.visible = false; return; }
      if (sNave) {
        _vo.subVectors(sNave.p, o.p); const d = _vo.length();
        if (d < OE.radio_recoger_m) { o.vivo = false; o.m.visible = false; orbesRecogidos++; return; }
        if (d < OE.radio_iman_m) o.p.addScaledVector(_vo.divideScalar(d || 1), OE.velocidad_iman_m_s * dt * (1.2 - 0.6 * d / OE.radio_iman_m));
        o.m.position.copy(o.p);
      }
    });
    return orbesRecogidos;
  }

  // Escaneo ágil: pondera encuadre (centrado en la mira), distancia y suavidad
  const _v = new V(), _p = new V();
  function decaer(h, amt) {
    if (h.detectado || !h.prog) return;
    const p = Math.max(0, h.prog - amt); h.calSum = h.prog > 0 ? (h.calSum || 0) * p / h.prog : 0; h.prog = p;
  }
  function escanear(H, tubo, o, dir, ce, dt, est, estab) {
    const nuevos = [], cosA = Math.cos(ce.semiangulo_grados * D), I = CONFIG.hallazgos.inspeccion;
    H.lista.forEach(h => {
      h.enCono = false;
      if (h.destruido || h.detectado) return;
      _v.subVectors(h.centro, o); const d = _v.length();
      const cosAng = d > 0.2 ? _v.dot(dir) / d : -1;
      if (d > ce.alcance_m || d < 0.2 || cosAng < cosA) { decaer(h, dt); return; }
      if (!aLaVista(tubo, o, h.centro, d, est)) { decaer(h, dt); return; }
      h.enCono = true;
      h.qEnc = TH.sstep(cosA, Math.cos(ce.semiangulo_grados * 0.28 * D), cosAng);
      h.qDist = TH.clamp(1 - Math.max(0, d - I.distancia_optima_m) / Math.max(1, (I.distancia_max_calidad_m || ce.alcance_m) - I.distancia_optima_m), 0, 1);
      h.qEst = estab;
      h.qAhora = I.peso_encuadre * h.qEnc + I.peso_distancia * h.qDist + I.peso_estabilidad * estab;
      const inc = dt / ce.tiempo_marcado_s; h.prog += inc; h.calSum = (h.calSum || 0) + h.qAhora * inc;
      if (h.prog >= 1) {
        h.detectado = true; h.calidad = h.calSum / h.prog;
        h.nota = I.notas.find(n => h.calidad >= n.minimo) || I.notas[I.notas.length - 1];
        h.marca.visible = true; (h.brillos || []).forEach(m => m.opacity = 1);
        nuevos.push(h);
      }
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
    h.dano += dano; h.vida -= dano; h.flash = 0.16;
    if (h.vida <= 0) {
      h.destruido = true;
      if (h.vivoG) h.vivoG.visible = false; else h.malla.visible = false;
      if (h.sello) { h.sello.visible = true; h.sello.scale.setScalar(Math.max(0.8, h.rImpacto * 1.4)); }
      return true;
    }
    return false;
  }
  function puntos(h, P) {
    let pts = h.cfg.puntos;
    if (h.tipo === "corrosion") pts *= TH.lerp(h.cfg.factor_puntos_pequena, h.cfg.factor_puntos_grande, h.frac || 0);
    if (h.detectado) pts *= P.multiplicador_detectado * (h.nota ? h.nota.factor : 1);
    return Math.round(pts);
  }

  // Choques con obstrucciones, compuertas/rotores/pórticos, vuelo rasante y recolección de aros de batería
  const _d = new V(), _nEmp = new V();
  function chocarObstrucciones(H, s, rc) {
    for (const h of H.lista) {
      if (h.destruido || h.tipo !== "obstruccion") continue;
      _d.subVectors(s.p, h.centro); const d = _d.length(), lim = h.rObs * 0.9 + rc;
      if (d < lim && d > 1e-6) {
        _d.divideScalar(d); s.p.addScaledVector(_d, lim - d);
        const vn = -s.v.dot(_d); if (vn > 0) s.v.addScaledVector(_d, vn * (1 + CONFIG.fisicas.pared.restitucion));
        return { h, vn: Math.max(0, vn), p: h.centro };
      }
    }
    // Obstáculos estructurales (compuertas, rotores, pórticos)
    const OB = CONFIG.tubo.obstaculos;
    for (const o of H.obstaculos) {
      _d.subVectors(s.p, o.c);
      const dz = _d.dot(o.tn);
      if (Math.abs(dz) > o.grosor + rc + 1.2) continue;
      const x = _d.dot(o.la), y = _d.dot(o.up);
      let distLibre = 99;
      if (o.tipo === "compuerta") {
        const proj = x * o.nx + y * o.ny; // > 0 está del lado bloqueado
        const dAxial = Math.abs(dz) - o.grosor, dBorde = -proj;
        distLibre = Math.max(dAxial, dBorde);
        if (distLibre < rc) {
          if (dAxial > dBorde) _nEmp.copy(o.tn).multiplyScalar(dz >= 0 ? 1 : -1);
          else _nEmp.copy(o.la).multiplyScalar(-o.nx).addScaledVector(o.up, -o.ny);
        }
      } else if (o.tipo === "rotor") {
        const ca = Math.cos(o.ang), sa = Math.sin(o.ang);
        const u = x * ca + y * sa, w = -x * sa + y * ca;
        const dAspa = Math.hypot(Math.max(0, Math.abs(u) - o.R), Math.max(0, Math.abs(w) - o.anchoAspa));
        const dHub = Math.max(0, Math.hypot(x, y) - o.rHub);
        const dPlano = Math.min(dAspa, dHub), dAxial = Math.max(0, Math.abs(dz) - o.grosor * 0.6);
        distLibre = Math.hypot(dPlano, dAxial);
        if (distLibre < rc) _nEmp.copy(o.tn).multiplyScalar(dz >= 0 ? 1 : -1);
      } else if (o.tipo === "portico") {
        const dViga = Math.hypot(Math.max(0, Math.abs(y - o.yBarra) - 0.26), Math.max(0, Math.abs(dz) - o.grosor));
        const dPilar = Math.hypot(Math.max(0, Math.abs(Math.abs(x) - o.xPilar) - 0.2), Math.max(0, Math.abs(dz) - o.grosor));
        distLibre = y < o.yBarra + 0.35 ? Math.min(dViga, dPilar) : dViga;
        if (distLibre < rc) _nEmp.copy(o.tn).multiplyScalar(dz >= 0 ? 1 : -1);
      }

      if (distLibre < rc) {
        const pen = rc - distLibre + 0.02;
        s.p.addScaledVector(_nEmp, pen);
        const vn = -s.v.dot(_nEmp); if (vn > 0) s.v.addScaledVector(_nEmp, vn * (1 + CONFIG.fisicas.pared.restitucion));
        return { obstaculo: o, vn: Math.max(0, vn), p: s.p.clone() };
      } else if (OB && distLibre < rc + OB.radio_vuelo_rasante_m && Math.abs(dz) < o.grosor + 0.45 && s.rasanteCd <= 0 && s.v.length() >= OB.velocidad_min_rasante_m_s) {
        s.rasanteCd = OB.enfriamiento_rasante_s;
        return { rasante: true, p: o.c };
      }
    }
    return null;
  }

  function recogerCeldas(H, s, rc) {
    const CE = CONFIG.tubo.celdas; if (!CE) return null;
    for (const c of H.celdas) {
      if (!c.vivo) continue;
      if (c.p.distanceTo(s.p) < CE.radio_m + rc * 0.7) {
        c.vivo = false; c.malla.visible = false;
        return c;
      }
    }
    return null;
  }

  function chorros(H, p) {
    let dano = 0; const F = new V();
    for (const h of H.lista) {
      if (h.destruido || h.tipo !== "fuga") continue;
      const c = h.cfg; _d.subVectors(p, h.pos); const ax = _d.dot(h.n);
      if (ax < 0 || ax > c.chorro_largo_m) continue;
      const rad = _d.clone().addScaledVector(h.n, -ax).length();
      if (rad > 0.16 + ax * Math.tan(c.chorro_semiangulo_grados * D)) continue;
      dano += c.chorro_dano_Wh_s; F.addScaledVector(h.n, c.chorro_fuerza_N * (1 - ax / c.chorro_largo_m));
    }
    return dano > 0 ? { dano, F } : null;
  }

  return { generar, actualizar, escanear, decaer, impacto, danar, puntos, soltarOrbe, chocarObstrucciones, recogerCeldas, chorros };
})();
