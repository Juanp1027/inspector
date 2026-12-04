// Nave VTOL: modelo 3D procedural facetado (fuselaje de sección hexagonal, alas en X o planas con góndolas de
// rotores basculantes hexagonales en las puntas) y modelo de vuelo híbrido.
// A baja velocidad es la física del simulador de espacios confinados en modo ÁNGULO: los sticks piden una
// aceleración, el controlador la convierte en un vector de empuje con la inclinación limitada, la nave se inclina
// hacia él con retardo (tau), los motores responden con retardo, y actúan gravedad, arrastre y la corriente del tubo.
// Al ganar velocidad entra el ala: la sustentación (½ρv²·S·CL) sostiene el peso, los rotores se inclinan hacia
// adelante y solo empujan, la nave vuela nivelada, la velocidad sigue a la nariz y alabear hace girar.
TH.Nave = (function () {
  const V = THREE.Vector3, D = TH.D;

  // ---------------- Modelo ----------------
  function crearModelo(cn) {
    if (cn.modelo.propulsion && cn.modelo.propulsion !== "rotores") return modeloJet(cn);
    const m = cn.modelo, raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); g.scale.setScalar(m.escala);
    const casco = new THREE.MeshStandardMaterial({ color: m.color_casco, roughness: 0.38, metalness: 0.4, flatShading: true });
    const oscuro = new THREE.MeshStandardMaterial({ color: m.color_oscuro, roughness: 0.55, metalness: 0.55, flatShading: true, side: THREE.DoubleSide });
    const acento = new THREE.MeshStandardMaterial({ color: m.color_acento, emissive: m.color_acento, emissiveIntensity: 0.5, roughness: 0.4, flatShading: true });
    const vidrio = new THREE.MeshStandardMaterial({ color: 0x0a1414, roughness: 0.08, metalness: 0.85, emissive: m.color_acento, emissiveIntensity: 0.1, flatShading: true });
    const L = m.largo_fuselaje_m, R = m.ancho_fuselaje_m / 2, nz = m.largo_nariz_factor || 0.8;
    const caja = (w, h, l, mat, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat); b.position.set(x, y, z); g.add(b); return b; };
    const barra = (a, b, grosor, mat, padre) => { const br = new THREE.Mesh(new THREE.BoxGeometry(grosor, grosor, a.distanceTo(b)), mat); br.position.copy(a).add(b).multiplyScalar(0.5); br.lookAt(b); (padre || g).add(br); return br; };
    // Fuselaje facetado: perfil de revolución con 6 caras (sección hexagonal aplanada) y nariz larga y aguda
    const prof = [[0.0, -0.40], [0.50, -0.40], [0.72, -0.30], [0.86, -0.12], [0.82, 0.06], [0.58, 0.26], [0.32, 0.46], [0.14, 0.62], [0.04, nz - 0.06], [0.0, nz]]
      .map(([r, y]) => new THREE.Vector2(r * R / 0.86, y * L));
    const fg = new THREE.LatheGeometry(prof, 6, Math.PI / 6); fg.rotateX(-Math.PI / 2); fg.scale(1.35, 0.5, 1);
    g.add(new THREE.Mesh(fg, casco));
    caja(R * 0.16, 0.004, L * 0.72, acento, 0, R * 0.44, L * 0.02);             // franja del lomo
    caja(0.004, 0.004, L * 0.22, oscuro, 0, 0, -(nz + 0.1) * L);                // sonda pitot en la nariz
    // Cabina facetada
    const cg = new THREE.LatheGeometry([[0, -1], [0.7, -0.5], [0.85, 0.1], [0.5, 0.6], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 4, Math.PI / 4);
    cg.rotateX(-Math.PI / 2); const cab = new THREE.Mesh(cg, vidrio); cab.scale.set(R * 0.6, R * 0.38, L * 0.2); cab.position.set(0, R * 0.3, -L * 0.2); g.add(cab);
    // Canards y aletas de cola inclinadas
    [-1, 1].forEach(sg => {
      const cs = new THREE.Shape(); cs.moveTo(0, 0); cs.lineTo(sg * R * 1.6, L * 0.1); cs.lineTo(sg * R * 1.4, L * 0.13); cs.lineTo(0, L * 0.1); cs.closePath();
      const cgm = new THREE.ExtrudeGeometry(cs, { depth: 0.006, bevelEnabled: false }); cgm.rotateX(Math.PI / 2); cgm.translate(sg * R * 0.5, 0.004, -L * 0.42);
      g.add(new THREE.Mesh(cgm, casco));
      const as = new THREE.Shape(); as.moveTo(0, 0); as.lineTo(L * 0.16, 0); as.lineTo(L * 0.22, R * 1.4); as.lineTo(L * 0.14, R * 1.4); as.closePath();
      const ag = new THREE.ExtrudeGeometry(as, { depth: 0.005, bevelEnabled: false }); ag.rotateY(-Math.PI / 2);
      const aleta = new THREE.Mesh(ag, casco); aleta.position.set(sg * R * 0.6, R * 0.15, L * 0.22); aleta.rotation.z = -sg * 0.4; g.add(aleta);
    });
    // Toberas rectangulares con brillo según el empuje
    const motores = [];
    [-1, 1].forEach(sg => {
      caja(R * 0.7, R * 0.42, L * 0.1, oscuro, sg * R * 0.5, 0, L * 0.4);
      const nuc = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.55, R * 0.28), new THREE.MeshBasicMaterial({ color: m.color_estela })); nuc.position.set(sg * R * 0.5, 0, L * 0.451); g.add(nuc);
      const gl = TH.glow(m.color_estela, R * 2.2); gl.position.set(sg * R * 0.5, 0, L * 0.47); g.add(gl); motores.push(gl);
    });
    // Góndola de rotor basculante: carenado hexagonal con su rotor; en vuelo de ala gira hacia adelante
    const ductos = [], luces = [];
    const hacerDucto = (padre, pos, rd, hd) => {
      const piv = new THREE.Group(); piv.position.copy(pos); padre.add(piv);
      const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(rd, rd * 0.9, hd, 6, 1, true), oscuro); cuerpo.rotation.y = Math.PI / 6; piv.add(cuerpo);
      const labio = new THREE.Mesh(new THREE.CylinderGeometry(rd * 1.05, rd * 1.05, hd * 0.2, 6, 1, true), acento); labio.rotation.y = Math.PI / 6; labio.position.y = hd * 0.45; piv.add(labio);
      const rotor = new THREE.Group(); piv.add(rotor);
      for (let k = 0; k < m.palas; k++) { const pa = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.85, 0.003, rd * 0.2), casco); pa.position.x = rd * 0.43; const h = new THREE.Group(); h.rotation.y = k / m.palas * Math.PI * 2; pa.rotation.x = 0.25; h.add(pa); rotor.add(h); }
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rd * 0.9, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = -Math.PI / 2; disco.rotation.z = Math.PI / 6; piv.add(disco);
      piv.add(new THREE.Mesh(new THREE.CylinderGeometry(rd * 0.16, rd * 0.16, hd * 0.6, 6), oscuro));
      const salida = new THREE.Object3D(); salida.position.y = -hd * 0.7; piv.add(salida);
      ductos.push({ piv, rotor, disco, salida });
    };
    // Alas en X (cuatro góndolas) o planas (dos), en flecha
    const sp = m.envergadura_ala_m / 2, cant = m.diedro_grados * D, rd = m.ducto_radio_m;
    const alas = m.alas_x ? [[1, cant], [1, -cant], [-1, cant], [-1, -cant]] : [[1, cant], [-1, cant]];
    alas.forEach(([sg, phi]) => {
      const ga = new THREE.Group(); ga.rotation.z = sg * phi; g.add(ga);
      const x0 = sg * R * 0.7, x1 = sg * sp, sh = new THREE.Shape();
      sh.moveTo(x0, -0.05 * L); sh.lineTo(x1, 0.12 * L); sh.lineTo(x1, 0.3 * L); sh.lineTo(x0, 0.4 * L); sh.closePath();
      const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false }); wg.rotateX(Math.PI / 2); wg.translate(0, -0.004, 0);
      ga.add(new THREE.Mesh(wg, casco));
      barra(new V(x0, 0, -0.05 * L), new V(x1, 0, 0.12 * L), 0.007, acento, ga);   // borde de ataque con luz
      const zD = 0.12 * L - rd * 0.5;
      barra(new V(x1, 0, zD), new V(x1, 0, 0.36 * L), rd * 0.5, oscuro, ga);     // carenado de la góndola
      hacerDucto(ga, new V(x1, 0, zD), rd, m.ducto_alto_m);
      if (phi >= 0) {   // luces de navegación: roja a babor (izquierda), verde a estribor
        const col = sg < 0 ? 0xff3030 : 0x30ff60, lp = new V(x1 + sg * (rd + 0.012), 0, zD);
        const bulbo = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: col })); bulbo.position.copy(lp); ga.add(bulbo);
        const gl = TH.glow(col, 0.14); gl.position.copy(lp); ga.add(gl); luces.push({ gl, tipo: "fija" });
      }
    });
    // Estroboscopio blanco en la cola y luz de nariz
    const est = TH.glow(0xffffff, 0.22); est.position.set(0, 0.03, 0.45 * L); g.add(est); luces.push({ gl: est, tipo: "estrobo" });
    const nariz = TH.glow(m.color_acento, 0.08); nariz.position.set(0, -0.005, -nz * L); g.add(nariz);
    return { raiz, cuerpo: g, ductos, luces, motores, cn, estelas: null, inc: 0, t: 0 };
  }

  // ---------------- Modelos de turbinas y toberas (lisos y redondos) ----------------
  // propulsion: "toberas4" (cuatro toberas basculantes a los lados, tipo Harrier), "tobera_trasera" (tobera trasera
  // que gira hacia abajo y ventilador de sustentación detrás de la cabina, tipo F-35B) o "turbinas_punta" (alas en X
  // con turbinas redondas basculantes en las puntas). Todas apuntan abajo en estacionario y atrás en vuelo de ala.
  function modeloJet(cn) {
    const m = cn.modelo, raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); g.scale.setScalar(m.escala);
    const casco = new THREE.MeshStandardMaterial({ color: m.color_casco, roughness: 0.3, metalness: 0.45 });
    const oscuro = new THREE.MeshStandardMaterial({ color: m.color_oscuro, roughness: 0.45, metalness: 0.7, side: THREE.DoubleSide });
    const metal = new THREE.MeshStandardMaterial({ color: 0x8a9194, roughness: 0.25, metalness: 0.9, side: THREE.DoubleSide });
    const acento = new THREE.MeshStandardMaterial({ color: m.color_acento, emissive: m.color_acento, emissiveIntensity: 0.55, roughness: 0.35 });
    const vidrio = new THREE.MeshStandardMaterial({ color: 0x0b1416, roughness: 0.05, metalness: 0.9, emissive: m.color_acento, emissiveIntensity: 0.12 });
    const L = m.largo_fuselaje_m, R = m.ancho_fuselaje_m / 2, nz = m.largo_nariz_factor || 0.8, ductos = [], luces = [], motores = [];
    const barra = (a, b, gr, mat, padre) => { const br = new THREE.Mesh(new THREE.BoxGeometry(gr, gr, a.distanceTo(b)), mat); br.position.copy(a).add(b).multiplyScalar(0.5); br.lookAt(b); (padre || g).add(br); return br; };
    const placa = (puntos, grosor, mat, padre, fn) => {   // pieza plana (ala, aleta) a partir de puntos (x, z)
      const sh = new THREE.Shape(); puntos.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: grosor, bevelEnabled: true, bevelThickness: grosor * 0.4, bevelSize: grosor * 0.4, bevelSegments: 2 });
      geo.rotateX(Math.PI / 2); if (fn) fn(geo); const me = new THREE.Mesh(geo, mat); (padre || g).add(me); return me;
    };
    // Fuselaje liso: perfil de revolución con nariz aguda
    const prof = [[0.0, -0.42], [0.55, -0.42], [0.78, -0.3], [0.95, -0.1], [1.0, 0.08], [0.82, 0.26], [0.5, 0.46], [0.22, 0.62], [0.06, nz - 0.06], [0.0, nz]]
      .map(([r, y]) => new THREE.Vector2(r * R, y * L));
    const fg = new THREE.LatheGeometry(prof, 32); fg.rotateX(-Math.PI / 2); fg.scale(1.15, 0.78, 1); g.add(new THREE.Mesh(fg, casco));
    const cab = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), vidrio); cab.scale.set(R * 0.55, R * 0.42, L * 0.2); cab.position.set(0, R * 0.48, -L * 0.2); g.add(cab);
    const franja = new THREE.Mesh(new THREE.BoxGeometry(R * 0.12, 0.003, L * 0.55), acento); franja.position.set(0, R * 0.78, L * 0.08); g.add(franja);
    // Tomas de aire redondas a los lados de la cabina
    [-1, 1].forEach(sg => {
      const toma = new THREE.Mesh(new THREE.TorusGeometry(R * 0.42, R * 0.1, 12, 28), metal); toma.position.set(sg * R * 1.02, -R * 0.05, -L * 0.08); g.add(toma);
      const boca = new THREE.Mesh(new THREE.CircleGeometry(R * 0.42, 28), new THREE.MeshBasicMaterial({ color: 0x050808 })); boca.position.copy(toma.position); boca.position.z += 0.002; g.add(boca);
    });
    // Tobera basculante: en reposo apunta hacia abajo; animar() la gira hacia atrás en vuelo de ala
    const tobera = (padre, pos, rn, len, opc) => {
      opc = opc || {};
      const piv = new THREE.Group(); piv.position.copy(pos); padre.add(piv);
      const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(rn, rn * 0.82, len, 28, 1, true), metal); cuerpo.position.y = -len / 2; piv.add(cuerpo);
      const codo = new THREE.Mesh(new THREE.SphereGeometry(rn, 20, 12), metal); piv.add(codo);
      const labio = new THREE.Mesh(new THREE.TorusGeometry(rn * 0.84, rn * 0.12, 10, 28), oscuro); labio.rotation.x = Math.PI / 2; labio.position.y = -len; piv.add(labio);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rn * 0.75, 28), new THREE.MeshBasicMaterial({ color: m.color_estela, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -len - 0.002; piv.add(disco);
      const gl = TH.glow(m.color_estela, rn * 5); gl.position.y = -len - rn * 0.8; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len - 0.02; piv.add(salida);
      ductos.push({ piv, rotor: new THREE.Group(), disco, salida, inclina: opc.inclina !== false, apagaEnAla: !!opc.apagaEnAla, op: [0.15, 0.75] });
    };
    // Turbina redonda: góndola con toma, ventilador que gira y cono de escape; también bascula
    const turbina = (padre, pos, rd, len, opc) => {
      opc = opc || {};
      const piv = new THREE.Group(); piv.position.copy(pos); padre.add(piv);
      piv.add(new THREE.Mesh(new THREE.CylinderGeometry(rd, rd * 0.78, len, 32, 1, true), casco));
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(rd, rd * 0.12, 12, 32), acento); anillo.rotation.x = Math.PI / 2; anillo.position.y = len / 2; piv.add(anillo);
      const rotor = new THREE.Group(); rotor.position.y = len / 2 - 0.01; piv.add(rotor);
      for (let k = 0; k < (m.palas || 12); k++) { const pa = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.85, 0.002, rd * 0.18), metal); pa.position.x = rd * 0.45; pa.rotation.x = 0.5; const h = new THREE.Group(); h.rotation.y = k / (m.palas || 12) * Math.PI * 2; h.add(pa); rotor.add(h); }
      const cono = new THREE.Mesh(new THREE.ConeGeometry(rd * 0.28, rd * 0.5, 20), metal); cono.position.y = len / 2 + rd * 0.1; piv.add(cono);
      const escape = new THREE.Mesh(new THREE.ConeGeometry(rd * 0.3, rd * 0.6, 20), oscuro); escape.rotation.x = Math.PI; escape.position.y = -len / 2 - rd * 0.15; piv.add(escape);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rd * 0.72, 32), new THREE.MeshBasicMaterial({ color: m.color_estela, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -len / 2 - 0.002; piv.add(disco);
      const gl = TH.glow(m.color_estela, rd * 4); gl.position.y = -len / 2 - rd * 0.6; gl.userData.apaga = !!opc.apagaEnAla; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len / 2 - 0.02; piv.add(salida);
      ductos.push({ piv, rotor, disco, salida, inclina: opc.inclina !== false, apagaEnAla: !!opc.apagaEnAla, op: [0.1, 0.6] });
    };
    const ala = (sg, phi, y, sp, z0, padre) => {   // ala en flecha; devuelve el grupo (girado con el diedro)
      const ga = new THREE.Group(); ga.rotation.z = sg * phi; ga.position.y = y; (padre || g).add(ga);
      const x0 = sg * R * 0.8, x1 = sg * sp;
      placa([[x0, z0 - 0.08 * L], [x1, z0 + 0.12 * L], [x1, z0 + 0.26 * L], [x0, z0 + 0.36 * L]], 0.006, casco, ga);
      barra(new V(x0, 0.004, z0 - 0.08 * L), new V(x1, 0.004, z0 + 0.12 * L), 0.006, acento, ga);
      return ga;
    };
    const sp = m.envergadura_ala_m / 2, rn = m.ducto_radio_m, ln = m.ducto_alto_m, dh = (m.diedro_grados || 0) * D;
    if (m.propulsion === "toberas4") {
      [-1, 1].forEach(sg => {
        ala(sg, dh, R * 0.55, sp, 0);
        [-0.08, 0.14].forEach(zf => tobera(g, new V(sg * (R * 1.15 + rn * 0.9), -R * 0.15, zf * L), rn, ln));
        placa([[sg * R * 0.3, 0.3 * L], [sg * R * 2.6, 0.4 * L], [sg * R * 2.6, 0.46 * L], [sg * R * 0.3, 0.44 * L]], 0.004, casco, g, geo => geo.translate(0, R * 0.2, 0));   // estabilizador
      });
      placa([[0, 0.2 * L], [R * 1.9, 0.4 * L], [R * 1.9, 0.47 * L], [0, 0.42 * L]], 0.004, casco, g, geo => { geo.rotateZ(Math.PI / 2); geo.translate(0, R * 0.55, 0); });   // deriva
    } else if (m.propulsion === "tobera_trasera") {
      [-1, 1].forEach(sg => {
        ala(sg, dh, 0, sp, 0.04 * L);
        const der = placa([[0, 0.24 * L], [R * 1.8, 0.36 * L], [R * 1.8, 0.43 * L], [0, 0.42 * L]], 0.004, casco, g, geo => geo.rotateZ(Math.PI / 2));
        der.position.set(sg * R * 0.7, R * 0.4, 0); der.rotation.z = -sg * 0.45;   // derivas dobles inclinadas
      });
      turbina(g, new V(0, R * 0.2, -0.04 * L), rn * 0.85, R * 1.1, { inclina: false, apagaEnAla: true });   // ventilador de sustentación
      tobera(g, new V(0, -R * 0.05, 0.42 * L), R * 0.62, ln);                                                  // tobera principal
    } else {   // turbinas_punta
      const alas = m.alas_x ? [[1, dh], [1, -dh], [-1, dh], [-1, -dh]] : [[1, dh], [-1, dh]];
      alas.forEach(([sg, phi]) => { const ga = ala(sg, phi, 0, sp, 0); turbina(ga, new V(sg * sp, 0, 0.1 * L), rn, ln); });
    }
    // Luces de navegación (roja a babor, verde a estribor), estroboscopio en la cola y luz de nariz
    [-1, 1].forEach(sg => { const col = sg < 0 ? 0xff3030 : 0x30ff60, gl = TH.glow(col, 0.14); gl.position.set(sg * (sp + 0.015), R * 0.2, 0.15 * L); g.add(gl); luces.push({ gl, tipo: "fija" }); });
    const est = TH.glow(0xffffff, 0.22); est.position.set(0, R * 1.2, 0.45 * L); g.add(est); luces.push({ gl: est, tipo: "estrobo" });
    const nariz = TH.glow(m.color_acento, 0.08); nariz.position.set(0, 0, -nz * L); g.add(nariz);
    return { raiz, cuerpo: g, ductos, luces, motores, cn, estelas: null, inc: 0, t: 0 };
  }

  // Estela de cada rotor: cinta que mira a la cámara y se desvanece
  function crearEstelas(mod, scene) {
    const N = 36, col = new THREE.Color(mod.cn.modelo.color_estela);
    mod.estelas = mod.ductos.map(du => {
      const pos = new Float32Array(N * 2 * 3), cl = new Float32Array(N * 2 * 3), idx = [];
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(cl, 3)); g.setIndex(idx);
      const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      me.frustumCulled = false; scene.add(me);
      return { me, hist: [], N, col, du };
    });
  }
  const _w = new V(), _s = new V(), _tc = new V(), _seg = new V();
  function actualizarEstelas(mod, cam, empuje) {
    if (!mod.estelas) return;
    mod.estelas.forEach(e => {
      e.du.salida.getWorldPosition(_w);
      e.hist.unshift(_w.clone()); if (e.hist.length > e.N) e.hist.pop();
      const pos = e.me.geometry.attributes.position.array, cl = e.me.geometry.attributes.color.array, n = e.hist.length;
      for (let i = 0; i < e.N; i++) {
        const p = e.hist[Math.min(i, n - 1)], q = e.hist[Math.min(i + 1, n - 1)], age = i / (e.N - 1);
        _seg.subVectors(p, q); if (_seg.lengthSq() < 1e-8) _seg.set(0, 0, 1);
        _tc.subVectors(cam.position, p); _s.crossVectors(_seg, _tc).normalize().multiplyScalar(0.012 + 0.06 * age);
        pos.set([p.x + _s.x, p.y + _s.y, p.z + _s.z, p.x - _s.x, p.y - _s.y, p.z - _s.z], i * 6);
        const k = Math.pow(1 - age, 2) * (0.25 + 0.75 * empuje) * (i < n ? 1 : 0);
        cl.set([e.col.r * k, e.col.g * k, e.col.b * k, e.col.r * k, e.col.g * k, e.col.b * k], i * 6);
      }
      e.me.geometry.attributes.position.needsUpdate = true; e.me.geometry.attributes.color.needsUpdate = true;
    });
  }
  function liberarEstelas(mod) { if (mod && mod.estelas) mod.estelas.forEach(e => TH.liberar(e.me)); }

  // ---------------- Vuelo ----------------
  function nuevoEstado(cn, pos, yaw) {
    const E = cn.bateria_Wh;
    return {
      p: pos.clone(), v: new V(), up: new V(0, 1, 0), T: cn.masa_kg * CONFIG.fisicas.gravedad_m_s2, L: 0, w: 0, yawRate: 0,
      aimYaw: yaw, aimPitch: 0, headYaw: yaw, E, Emax: E, P: 0,
      Ph: Math.max(50, E * 3600 / (cn.duracion_estacionario_min * 60) - cn.potencia_auxiliar_W),
      est: { h: [] }, q: { c: new V(), nOut: new V(), tan: new V(), clear: 9 },
      gust: 0, gustTgt: 0, gustT: 0, toqueCd: 0, pp: pos.clone(), rp: pos.clone()
    };
  }
  const _f = new V(), _r = new V(), _fh = new V(), _rh = new V(), _fb = new V(), _a = new V(), _T = new V(), _dT = new V(), _Tr = new V(), _dR = new V();
  const _F = new V(), _air = new V(), _rel = new V(), _qq = new THREE.Quaternion(), _qi = new THREE.Quaternion();
  // m: {mx, my, vert} de −1 a 1. Devuelve el contacto con la pared en este paso (o null).
  function paso(s, cn, m, h, tubo) {
    const F0 = CONFIG.fisicas, G = F0.gravedad_m_s2, M = cn.masa_kg, Pp = F0.pared, A = cn.aceleracion_mando_m_s2, AL = cn.ala, rho = F0.densidad_aire_kg_m3;
    // Cuánto vuela como ala (0 = cuadricóptero, 1 = ala plena), según la velocidad hacia la nariz
    TH.dir(s.headYaw, 0, _fh); TH.derecha(s.headYaw, _rh);
    const vf = Math.max(0, s.v.dot(TH.dir(s.headYaw, s.aimPitch, _fb)));
    const w = AL ? TH.sstep(AL.velocidad_transicion_m_s, AL.velocidad_ala_plena_m_s, vf) : 0; s.w = w;
    if (AL) s.aimYaw -= m.mx * w * AL.alabeo_gira_grados_s * D * h;   // en vuelo de ala, alabear hace girar
    const fwd = TH.dir(s.aimYaw, s.aimPitch, _f), rt = TH.derecha(s.aimYaw, _r);
    // Aceleración pedida en el marco de la mira; con el stick suelto, frenado asistido (0 = deriva libre)
    _a.set(0, 0, 0).addScaledVector(fwd, m.my * A.adelante).addScaledVector(rt, m.mx * A.lateral * (1 - 0.5 * w)); _a.y += m.vert * A.vertical;
    const mag = Math.min(1, Math.max(Math.abs(m.mx), Math.abs(m.my), Math.abs(m.vert)));
    _a.addScaledVector(s.v, -cn.freno_asistido_1_s * TH.clamp(1 - mag / 0.3, 0, 1) * (1 - 0.6 * w));   // en vuelo de ala, planea
    // Fuerza total pedida, con el giro coordinado (fuerza centrípeta del viraje) en vuelo de ala
    _T.copy(_a).multiplyScalar(M); _T.y += M * G;
    _T.addScaledVector(_rh, -s.yawRate * vf * M * w);
    _T.y = Math.max(_T.y, 0.25 * M * G);
    const incl = AL ? TH.lerp(cn.inclinacion_max_grados, AL.inclinacion_max_crucero_grados, w) : cn.inclinacion_max_grados;
    const hmax = _T.y * Math.tan(incl * D), hl = Math.hypot(_T.x, _T.z);
    if (hl > hmax) { _T.x *= hmax / hl; _T.z *= hmax / hl; }
    // El cuerpo se inclina hacia la fuerza pedida; en vuelo de ala sin la parte hacia adelante (va nivelado y alabea)
    _dT.copy(_fh).multiplyScalar(-w * _T.dot(_fh)).add(_T).normalize();
    const q = s.q, rc = cn.radio_choque_m, prox = TH.clamp(1 - (q.clear - rc) / Pp.distancia_efecto_m, 0, 1);
    if (prox > 0) { _dT.x += (Math.random() - 0.5) * Pp.turbulencia_rad * prox; _dT.z += (Math.random() - 0.5) * Pp.turbulencia_rad * prox; _dT.normalize(); }
    const ang = Math.acos(TH.clamp(s.up.dot(_dT), -1, 1));
    if (ang > 1e-5) {
      const st = Math.min(ang * Math.min(1, h / cn.tau_actitud_s), cn.giro_actitud_max_grados_s * D * h);
      _qq.setFromUnitVectors(s.up, _dT); _qi.set(0, 0, 0, 1).slerp(_qq, st / ang); s.up.applyQuaternion(_qi).normalize();
    }
    // Sustentación disponible y la que se usa (el ala sostiene hasta lo que se pide en su eje)
    const qd = 0.5 * rho * vf * vf, Ldisp = AL ? Math.min(qd * AL.superficie_m2 * AL.cl_max, AL.sustentacion_max_g * M * G) : 0;
    s.L = TH.clamp(_T.dot(s.up), 0, Ldisp);
    // Los rotores ponen el resto; en vuelo de ala se inclinan hacia esa dirección
    _Tr.copy(_T).addScaledVector(s.up, -s.L);
    const Tmax = cn.empuje_peso * M * G; let Tm = Math.min(_Tr.length(), Tmax);
    if (!(s.E > 0)) Tm = 0;
    _dR.copy(_Tr).normalize(); _dR.lerp(s.up, 1 - w).normalize();
    s.T += (Tm - s.T) * Math.min(1, h / cn.tau_motor_s);
    // Fuerzas
    _F.copy(_dR).multiplyScalar(s.T).addScaledVector(s.up, s.L); _F.y -= M * G;
    s.gustT -= h; if (s.gustT <= 0) { const R_ = F0.rafagas; s.gustT = R_.periodo_min_s + Math.random() * (R_.periodo_max_s - R_.periodo_min_s); s.gustTgt = Math.random() * 2 - 1; }
    s.gust += (s.gustTgt - s.gust) * Math.min(1, h / F0.rafagas.suavizado_s);
    _air.copy(q.tan).multiplyScalar(-F0.viento_tubo_m_s * (1 + F0.rafagas.factor * s.gust));
    _rel.subVectors(s.v, _air); const sp = _rel.length();
    _F.addScaledVector(_rel, -0.5 * rho * cn.cd_a_m2 * sp - cn.arrastre_lineal_N_s_m);
    if (AL && qd > 1 && sp > 0.1) _F.addScaledVector(_rel, -(s.L * s.L) / (qd * AL.superficie_m2 * Math.PI * AL.alargamiento) / sp);   // arrastre inducido
    if (AL) _F.addScaledVector(_rh, -s.v.dot(_rh) * AL.amortiguacion_lateral_1_s * M * w);   // la velocidad sigue a la nariz
    if (prox > 0) _F.addScaledVector(q.nOut, Pp.succion_factor * (s.T + s.L) * prox * prox);
    s.v.addScaledVector(_F, h / M); s.p.addScaledVector(s.v, h);
    // Batería: solo los rotores gastan (misma curva de potencia que el simulador original)
    s.P = s.E > 0 ? s.Ph * Math.pow(s.T / (M * G), 1.5) + cn.potencia_auxiliar_W : 0;
    s.E -= s.P * h / 3600;
    // Rumbo del fuselaje sigue a la mira
    const h0 = s.headYaw; s.headYaw += (s.aimYaw - s.headYaw) * Math.min(1, h / cn.tau_rumbo_s); s.yawRate = (s.headYaw - h0) / h;
    // Choque con la pared
    TH.Tubo.consulta(tubo, s.p, s.est, q);
    s.toqueCd -= h;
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
      if (!(s.escudoT > 0)) s.E -= dano;   // con el escudo activo, los toques no gastan batería
      TH.Tubo.consulta(tubo, s.p, s.est, q);
      return { nuevo, vn: Math.max(0, vn), dano };
    }
    return null;
  }
  // Orientación del cuerpo: arriba = eje de empuje; adelante = rumbo, con el cabeceo de la mira en vuelo de ala
  const _x = new V(), _z = new V(), _y = new V(), _mm = new THREE.Matrix4();
  function orientar(s, out) {
    _y.copy(s.up); TH.dir(s.headYaw, s.aimPitch * 0.8 * (s.w || 0), _z).negate();   // +Z del cuerpo apunta hacia atrás
    _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y).normalize();
    _mm.makeBasis(_x, _y, _z); return out.setFromRotationMatrix(_mm);
  }
  function velMax(cn) {   // velocidad terminal aproximada hacia adelante, en vuelo de ala
    const G = CONFIG.fisicas.gravedad_m_s2, incl = cn.ala ? cn.ala.inclinacion_max_crucero_grados : cn.inclinacion_max_grados;
    const a = Math.min(cn.aceleracion_mando_m_s2.adelante, G * Math.tan(incl * D));
    const k = 0.5 * CONFIG.fisicas.densidad_aire_kg_m3 * cn.cd_a_m2, b = cn.arrastre_lineal_N_s_m;
    return (-b + Math.sqrt(b * b + 4 * k * cn.masa_kg * a)) / (2 * k);
  }
  function animar(mod, s, dt, cam, visible) {
    mod.t += dt;
    const cn = mod.cn, m = cn.modelo;
    mod.inc += ((s.w || 0) * m.inclinacion_ducto_max_grados * D - mod.inc) * Math.min(1, dt / 0.3);
    const emp = TH.clamp(s.T / (cn.empuje_peso * cn.masa_kg * CONFIG.fisicas.gravedad_m_s2), 0, 1);
    const w = s.w || 0;
    mod.ductos.forEach(d => {
      const on = d.apagaEnAla ? 1 - w : 1, op = d.op || [0.06, 0.16];   // el ventilador de sustentación se apaga en vuelo de ala
      if (d.inclina !== false) d.piv.rotation.x = -mod.inc;
      d.rotor.rotation.y += dt * (40 + 160 * Math.sqrt(emp)) * on; d.disco.material.opacity = (op[0] + op[1] * emp) * on;
    });
    mod.motores.forEach(gl => {
      const base = gl.userData.base || (gl.userData.base = gl.scale.x), on = gl.userData.apaga ? 1 - w : 1;
      gl.scale.setScalar(base * (0.5 + 1.2 * emp * (0.9 + 0.2 * Math.random())) * Math.max(0.05, on)); gl.material.opacity = (0.4 + 0.6 * emp) * on;
    });
    mod.luces.forEach(l => { if (l.tipo === "estrobo") l.gl.visible = (mod.t % 1.1) < 0.07 || ((mod.t % 1.1) > 0.16 && (mod.t % 1.1) < 0.21); });
    mod.cuerpo.visible = visible;
    actualizarEstelas(mod, cam, emp);
  }
  return { crearModelo, crearEstelas, liberarEstelas, nuevoEstado, paso, orientar, velMax, animar };
})();
