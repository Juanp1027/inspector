// 7 Aeronaves VTOL con arquitecturas radicalmente distintas (CERO piezas redondas/puntiagudas repetidas en las alas):
// 1. Vórtice: fuselaje furtivo esbelto + alas en X + 4 turbinas de aro limpio con cardanes hidráulicos + doble aguijón trasero puntiagudo.
// 2. Cóndor: fuselaje táctico alto con tomas trapezoidales + ala alta negativa + 4 toberas con biela sincronizada + cola de triple lanza afilada.
// 3. Rayo: dardo furtivo tipo F-35B/YF-23 con bahía dorsal Lift-Fan articulada + tobera trasera de pétalos + doble cola puntiaguda en diamante.
// 4. Aguja: chasis facetado hexagonal con canards + 4 ductos hexagonales basculantes + cola afilada en golondrina y propulsores rectangulares.
// 5. Halcón: interceptor de ala en flecha invertida (hacia adelante) + 2 ductos poligonales + doble larguero trasero largo en aguja.
// 6. Topo: cañonera acorazada ancha + 4 ductos octogonales pesados + doble viga trasera en H con 4 puntas de lanza.
// 7. Titán: crucero de ala integrada (lifting-body) + 2 megaturbinas carenadas + triple aguijón trasero esculpido.
TH.Nave = (function () {
  const V = THREE.Vector3, D = TH.D;
  let _texCasco = null;

  function texturaPaneles() {
    if (_texCasco) return _texCasco;
    _texCasco = TH.mkTex(512, 512, (c, w, h) => {
      c.fillStyle = "#e8edf2"; c.fillRect(0, 0, w, h);
      const r = TH.rng(404);
      for (let i = 0; i < 2000; i++) {
        const v = 220 + (r() * 30 | 0);
        c.fillStyle = `rgba(${v},${v + 2},${v + 4},0.2)`;
        c.fillRect(r() * w, r() * h, 1 + r() * 2, 8 + r() * 24);
      }
      c.strokeStyle = "rgba(30,42,56,0.34)"; c.lineWidth = 1.5;
      [68, 156, 256, 356, 444].forEach(y => { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); });
      [96, 200, 312, 416].forEach((x, k) => { c.beginPath(); c.moveTo(x, k % 2 ? 68 : 0); c.lineTo(x, k % 2 ? 444 : h); c.stroke(); });
    }, true);
    _texCasco.repeat.set(2, 2);
    return _texCasco;
  }

  // Fuselaje paramétrico distinto según el perfil de cada aeronave (sin repetir el mismo cuerpo)
  function geoFuselaje(L, R, perfil) {
    const esFacetado = perfil === "hex" || perfil === "acorazado";
    const nU = esFacetado ? 22 : 44, nV = perfil === "hex" ? 8 : (perfil === "acorazado" ? 10 : 40);
    const pos = new Float32Array((nU + 1) * (nV + 1) * 3);
    const uv = new Float32Array((nU + 1) * (nV + 1) * 2);
    const idx = [];

    const zMin = (perfil === "dardo" ? -0.66 : perfil === "invertido" ? -0.62 : perfil === "acorazado" ? -0.52 : -0.58) * L;
    const zMax = (perfil === "bwb" ? 0.46 : 0.48) * L;

    for (let iu = 0; iu <= nU; iu++) {
      const u = iu / nU;
      const z = TH.lerp(zMin, zMax, u);
      let wF = 1, hSupF = 0.65, hInfF = 0.35, chine = 0.62;

      if (perfil === "dardo") {
        // Rayo: dardo furtivo largo y afilado
        wF = u < 0.25 ? Math.pow(u / 0.25, 0.78) * 0.85 : (u < 0.72 ? 0.85 + 0.38 * Math.sin((u - 0.25) / 0.47 * Math.PI) : 1.05 * (1 - 0.55 * (u - 0.72) / 0.28));
        hSupF = 0.52 * Math.sin(Math.pow(u, 0.75) * Math.PI) + Math.exp(-Math.pow((u - 0.34) / 0.18, 2)) * 0.34;
        hInfF = 0.28 * Math.sin(u * Math.PI);
        chine = 0.48;
      } else if (perfil === "harrier") {
        // Cóndor: lomo alto y musculoso para alojar turbina central y ala alta
        wF = u < 0.18 ? Math.pow(u / 0.18, 0.62) * 0.95 : (u < 0.68 ? 0.95 + 0.32 * Math.sin((u - 0.18) / 0.5 * Math.PI) : 1.0 * (1 - 0.68 * (u - 0.68) / 0.32));
        hSupF = 0.82 * Math.sin(Math.pow(u, 0.68) * Math.PI) + Math.exp(-Math.pow((u - 0.38) / 0.24, 2)) * 0.36;
        hInfF = 0.42 * Math.sin(u * Math.PI);
        chine = 0.78;
      } else if (perfil === "bwb") {
        // Titán: cuerpo sustentador ancho tipo ala integrada (Blended Wing Body)
        wF = u < 0.20 ? Math.pow(u / 0.20, 0.72) * 1.15 : (u < 0.75 ? 1.15 + 0.75 * Math.sin((u - 0.20) / 0.55 * Math.PI) : 1.45 * (1 - 0.52 * (u - 0.75) / 0.25));
        hSupF = 0.56 * Math.sin(Math.pow(u, 0.7) * Math.PI) + Math.exp(-Math.pow((u - 0.32) / 0.2, 2)) * 0.28;
        hInfF = 0.24 * Math.sin(u * Math.PI);
        chine = 0.44;
      } else if (perfil === "acorazado") {
        // Topo: chasis pesado de nariz chata acorazada y hombros cuadrados
        wF = u < 0.12 ? Math.pow(u / 0.12, 0.45) * 1.05 : (u < 0.82 ? 1.18 : 1.18 * (1 - 0.45 * (u - 0.82) / 0.18));
        hSupF = 0.68 * Math.sin(Math.pow(u, 0.6) * Math.PI);
        hInfF = 0.42 * Math.sin(Math.pow(u, 0.6) * Math.PI);
        chine = 0.38;
      } else if (perfil === "invertido") {
        // Halcón: fuselaje estrecho tipo aguja negra de asalto
        wF = u < 0.28 ? Math.pow(u / 0.28, 0.85) * 0.82 : (u < 0.78 ? 0.92 : 0.92 * (1 - 0.65 * (u - 0.78) / 0.22));
        hSupF = 0.55 * Math.sin(Math.pow(u, 0.75) * Math.PI) + Math.exp(-Math.pow((u - 0.36) / 0.18, 2)) * 0.28;
        hInfF = 0.26 * Math.sin(u * Math.PI);
        chine = 0.52;
      } else {
        // Vórtice / Aguja: equilibrado con arista furtiva limpia
        wF = u < 0.20 ? Math.pow(u / 0.20, 0.72) * 0.92 : (u < 0.72 ? 0.92 + 0.38 * Math.sin((u - 0.20) / 0.52 * Math.PI) : 1.04 * (1 - 0.62 * (u - 0.72) / 0.28));
        hSupF = 0.58 * Math.sin(Math.pow(u, 0.72) * Math.PI) + Math.exp(-Math.pow((u - 0.34) / 0.20, 2)) * 0.34;
        hInfF = 0.30 * Math.sin(u * Math.PI);
        chine = 0.55;
      }

      const ancho = wF * R, hSup = hSupF * R, hInf = hInfF * R;
      for (let iv = 0; iv <= nV; iv++) {
        const v = iv / nV, th = v * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const sx = Math.sign(ct) * Math.pow(Math.abs(ct), chine);
        const sy = st >= 0 ? Math.pow(st, 0.84) * hSup : -Math.pow(-st, 1.25) * hInf;
        const k = iu * (nV + 1) + iv;
        pos[k * 3] = sx * ancho;
        pos[k * 3 + 1] = sy;
        pos[k * 3 + 2] = z;
        uv[k * 2] = v * 2;
        uv[k * 2 + 1] = u * 2.4;
      }
    }

    for (let iu = 0; iu < nU; iu++) {
      for (let iv = 0; iv < nV; iv++) {
        const a = iu * (nV + 1) + iv, b = a + 1, c = a + (nV + 1), d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // Ala aerodinámica 3D limpia (sin tubos redondos colgando ni conos puntiagudos en las puntas)
  function geoAlaPerfil(sg, x0, x1, zRaiz, cRaiz, cPunta, flechaZ, espRaiz, espPunta) {
    const nS = 10, nC = 24;
    const pos = new Float32Array((nS + 1) * (nC + 1) * 3);
    const uv = new Float32Array((nS + 1) * (nC + 1) * 2);
    const idx = [];
    for (let is = 0; is <= nS; is++) {
      const s = is / nS, x = TH.lerp(x0, x1, s) * sg;
      const cuerda = TH.lerp(cRaiz, cPunta, Math.pow(s, 0.9));
      const zLE = zRaiz + flechaZ * s;
      const fillet = s < 0.2 ? Math.pow(1 - s / 0.2, 2) * 1.4 : 0;
      const esp = TH.lerp(espRaiz, espPunta, s) * (1 + fillet);
      for (let ic = 0; ic <= nC; ic++) {
        const th = (ic / nC) * Math.PI * 2, xc = 0.5 * (1 - Math.cos(th));
        const yt = 5 * esp * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * Math.pow(xc, 3) - 0.1015 * Math.pow(xc, 4));
        const y = (Math.sin(th) >= 0 ? yt : -yt * 0.78) + 0.012 * cuerda * Math.sin(xc * Math.PI);
        const k = is * (nC + 1) + ic;
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = zLE + xc * cuerda;
        uv[k * 2] = xc; uv[k * 2 + 1] = s;
      }
    }
    for (let is = 0; is < nS; is++) {
      for (let ic = 0; ic < nC; ic++) {
        const a = is * (nC + 1) + ic, b = a + 1, c = a + (nC + 1), d = c + 1;
        if (sg > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  function crearModelo(cn) {
    const m = cn.modelo, arq = m.arquitectura || "vortice_x";
    const esFacetada = arq === "aguja_hex" || arq === "halcon_invertido" || arq === "topo_acorazado";
    const raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); g.scale.setScalar(m.escala);
    const tx = texturaPaneles();

    const casco = new THREE.MeshStandardMaterial({
      color: m.color_casco, map: tx, bumpMap: tx, bumpScale: 0.002,
      roughness: esFacetada ? 0.34 : 0.25, metalness: esFacetada ? 0.55 : 0.65,
      flatShading: esFacetada, envMapIntensity: 1.4
    });
    const oscuro = new THREE.MeshStandardMaterial({
      color: m.color_oscuro, roughness: 0.38, metalness: 0.78, flatShading: esFacetada, envMapIntensity: 1.2, side: THREE.DoubleSide
    });
    const titanio = new THREE.MeshStandardMaterial({
      color: 0x9aa8b8, roughness: 0.22, metalness: 0.92, envMapIntensity: 1.65, side: THREE.DoubleSide
    });
    const cromo = new THREE.MeshStandardMaterial({
      color: 0xeef6ff, roughness: 0.06, metalness: 0.98, envMapIntensity: 2.0
    });
    const carbono = new THREE.MeshStandardMaterial({
      color: 0x0f151e, roughness: 0.42, metalness: 0.68, side: THREE.DoubleSide
    });
    const acento = new THREE.MeshStandardMaterial({
      color: m.color_acento, emissive: m.color_acento, emissiveIntensity: 0.95, roughness: 0.2
    });
    const vidrio = new THREE.MeshStandardMaterial({
      color: 0x051320, roughness: 0.04, metalness: 0.94,
      emissive: m.color_acento, emissiveIntensity: 0.16,
      flatShading: esFacetada, transparent: true, opacity: 0.88, envMapIntensity: 2.1
    });

    const L = m.largo_fuselaje_m, R = m.ancho_fuselaje_m / 2;
    const ductos = [], luces = [], motores = [], llamas = [], puntas = [];
    const actuadores = [], compuertasVtol = [], alerones = [], iris = [], bielas = [];

    const placa = (puntos, grosor, mat, padre, fn) => {
      const sh = new THREE.Shape(); puntos.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: grosor, bevelEnabled: true, bevelThickness: grosor * 0.4, bevelSize: grosor * 0.4, bevelSegments: esFacetada ? 1 : 2
      });
      geo.rotateX(Math.PI / 2); if (fn) fn(geo);
      const me = new THREE.Mesh(geo, mat); me.castShadow = true; me.receiveShadow = true;
      (padre || g).add(me); return me;
    };

    // ---------------- HERRAMIENTAS DE MECANISMOS VISIBLES (CARDÁN, HIDRÁULICO, IRIS, PLASMA) ----------------
    const crearLlamaMach = (padre, rn, yPos, apaga) => {
      const gLlama = new THREE.Group(); gLlama.position.y = yPos; padre.add(gLlama);
      const geoC = new THREE.ConeGeometry(rn * 0.72, rn * 3.9, 20, 1, true);
      geoC.rotateX(Math.PI); geoC.translate(0, -rn * 1.95, 0);
      const matC = new THREE.MeshBasicMaterial({
        color: m.color_estela, transparent: true, opacity: 0.7,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      const cono = new THREE.Mesh(geoC, matC); gLlama.add(cono);
      const geoN = new THREE.ConeGeometry(rn * 0.36, rn * 2.2, 16, 1, true);
      geoN.rotateX(Math.PI); geoN.translate(0, -rn * 1.1, 0);
      cono.add(new THREE.Mesh(geoN, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })));
      [0.6, 1.25].forEach((f, idx) => {
        const dm = new THREE.Mesh(new THREE.OctahedronGeometry(rn * (0.28 - idx * 0.08), 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 - idx * 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
        dm.scale.set(1, 1.7, 1); dm.position.y = -rn * f * 1.3; cono.add(dm);
      });
      llamas.push({ cono: gLlama, matC, apaga: !!apaga, colorBase: new THREE.Color(m.color_estela) });
    };

    const crearToberaPetalos = (padre, rn, yBase, lados) => {
      const gIris = new THREE.Group(); gIris.position.y = yBase; padre.add(gIris);
      const nPet = lados || 12, listaP = [];
      for (let k = 0; k < nPet; k++) {
        const ancla = new THREE.Group(); ancla.rotation.y = (k / nPet) * Math.PI * 2;
        const pivP = new THREE.Group(); pivP.position.set(rn * 0.84, 0, 0);
        const pet = new THREE.Mesh(new THREE.BoxGeometry(rn * 0.08, rn * 0.52, rn * 0.40), k % 2 === 0 ? titanio : carbono);
        pet.position.set(0, -rn * 0.24, 0); pivP.add(pet); pivP.rotation.z = -0.22;
        ancla.add(pivP); gIris.add(ancla); listaP.push(pivP);
      }
      iris.push({ petalos: listaP });
    };

    const crearActuadorHidraulico = (padreFijo, posFija, nodoMovil, posEnMovil, rC) => {
      rC = rC || 0.008;
      const anclaBase = new THREE.Object3D(); anclaBase.position.copy(posFija); padreFijo.add(anclaBase);
      const anclaFin = new THREE.Object3D(); anclaFin.position.copy(posEnMovil); nodoMovil.add(anclaFin);
      const oreja = new THREE.Mesh(new THREE.CylinderGeometry(rC * 1.45, rC * 1.45, rC * 2.1, 12), titanio);
      oreja.rotation.z = Math.PI / 2; anclaBase.add(oreja); anclaFin.add(oreja.clone());

      const gCil = new THREE.Group(); anclaBase.add(gCil);
      const lCil = Math.max(0.022, posFija.distanceTo(posEnMovil) * 0.58);
      const tuboCil = new THREE.Mesh(new THREE.CylinderGeometry(rC, rC * 1.08, 1, 14), oscuro);
      tuboCil.rotation.x = Math.PI / 2; tuboCil.position.z = 0.5;
      const escCil = new THREE.Group(); escCil.scale.set(1, 1, lCil); escCil.add(tuboCil);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(rC * 1.12, rC * 0.24, 8, 14), acento);
      collar.position.z = lCil; gCil.add(escCil, collar);

      const gVastago = new THREE.Group(); gCil.add(gVastago);
      const barraCr = new THREE.Mesh(new THREE.CylinderGeometry(rC * 0.56, rC * 0.56, 1, 14), cromo);
      barraCr.rotation.x = Math.PI / 2; barraCr.position.z = 0.5; gVastago.add(barraCr);
      actuadores.push({ gCil, gVastago, anclaBase, anclaFin });
    };

    const crearCoronaCardan = (padre, rG, grosor, sgX) => {
      const gEng = new THREE.Group();
      const discoE = new THREE.Mesh(new THREE.CylinderGeometry(rG, rG, grosor, 20), titanio);
      discoE.rotation.z = Math.PI / 2; gEng.add(discoE);
      const aroLuz = new THREE.Mesh(new THREE.TorusGeometry(rG * 0.7, grosor * 0.26, 8, 20), acento);
      aroLuz.rotation.y = Math.PI / 2; aroLuz.position.x = sgX * grosor * 0.52; gEng.add(aroLuz);
      for (let d = 0; d < 12; d++) {
        const a = (d / 12) * Math.PI * 2;
        const diente = new THREE.Mesh(new THREE.BoxGeometry(grosor * 0.85, rG * 0.22, rG * 0.18), carbono);
        diente.position.set(0, Math.cos(a) * rG * 1.04, Math.sin(a) * rG * 1.04); diente.rotation.x = -a;
        gEng.add(diente);
      }
      padre.add(gEng); return gEng;
    };

    // Góndola carenada (puede ser cilíndrica limpia de 32 caras o poligonal blindada de 6 u 8 caras; SIN cono puntiagudo sobresaliente)
    const crearMotorBasculante = (padre, pos, rd, len, lados, opc) => {
      opc = opc || {};
      const sg = Math.sign(pos.x) || 1, esFija = opc.inclina === false;
      const seg = lados || 32, rotPoli = seg === 6 ? Math.PI / 6 : (seg === 8 ? Math.PI / 8 : 0);

      const soporte = new THREE.Group(); soporte.position.copy(pos); padre.add(soporte);
      if (!esFija) {
        // Horquilla mecánica angular en el encastre ala-motor + eje de cromo + pistón hidráulico real
        const yugo = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.55, rd * 0.48, len * 0.58), oscuro);
        yugo.position.set(-sg * rd * 1.08, 0, -len * 0.05); soporte.add(yugo);
        const ejeCr = new THREE.Mesh(new THREE.CylinderGeometry(rd * 0.24, rd * 0.24, rd * 1.2, 20), cromo);
        ejeCr.rotation.z = Math.PI / 2; ejeCr.position.x = -sg * rd * 0.65; soporte.add(ejeCr);
        const torreta = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.24, rd * 0.48, rd * 0.34), titanio);
        torreta.position.set(-sg * rd * 1.02, rd * 0.36, -len * 0.24); soporte.add(torreta);
      }

      const piv = new THREE.Group(); soporte.add(piv);
      if (!esFija) {
        const eng = crearCoronaCardan(piv, rd * 0.48, rd * 0.2, -sg);
        eng.position.x = -sg * rd * 0.98;
        const brazoPiv = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.2, rd * 0.28, rd * 0.38), titanio);
        brazoPiv.position.set(-sg * rd * 0.88, len * 0.22, -rd * 0.36); piv.add(brazoPiv);
        crearActuadorHidraulico(
          soporte, new V(-sg * rd * 1.02, rd * 0.48, -len * 0.26),
          piv, new V(-sg * rd * 0.88, len * 0.26, -rd * 0.46),
          Math.max(0.0055, rd * 0.12)
        );
      }

      // Carcasa exterior (6, 8 o 32 caras) + anillo rasante de entrada (plano y limpio, sin punta sobresaliendo)
      const ext = new THREE.Mesh(new THREE.CylinderGeometry(rd, rd * 0.88, len, seg, 1, true), seg <= 8 ? oscuro : casco);
      ext.rotation.y = rotPoli; ext.castShadow = true; piv.add(ext);
      const intT = new THREE.Mesh(new THREE.CylinderGeometry(rd * 0.84, rd * 0.78, len * 0.92, seg, 1, true), carbono);
      intT.rotation.y = rotPoli; piv.add(intT);

      // Borde superior luminoso a ras
      const labio = new THREE.Mesh(new THREE.CylinderGeometry(rd * 1.03, rd * 1.01, len * 0.14, seg, 1, true), acento);
      labio.rotation.y = rotPoli; labio.position.y = len * 0.44; piv.add(labio);

      // Rejillas laterales VTOL que abren en estacionario y cierran en modo ala
      if (!esFija && seg > 8) {
        const bis = new THREE.Group(); bis.position.set(sg * rd * 0.99, len * 0.12, 0);
        const aleta = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.06, len * 0.28, rd * 0.55), oscuro);
        aleta.position.y = -len * 0.14; bis.add(aleta); piv.add(bis);
        compuertasVtol.push({ piv: bis, eje: "z", angAbierto: sg * 0.52 });
      }

      // Rotor empotrado DENTRO del ducto con buje plano de titanio (nada puntiagudo asomando arriba)
      const rotor = new THREE.Group(); rotor.position.y = len * 0.22; piv.add(rotor);
      const nP = m.palas || 12;
      for (let k = 0; k < nP; k++) {
        const pa = new THREE.Mesh(new THREE.BoxGeometry(rd * 0.78, 0.0035, rd * (nP <= 5 ? 0.26 : 0.19)), seg <= 8 ? casco : titanio);
        pa.position.x = rd * 0.42; pa.rotation.x = nP <= 5 ? 0.34 : 0.54;
        const h = new THREE.Group(); h.rotation.y = (k / nP) * Math.PI * 2; h.add(pa); rotor.add(h);
      }
      const bujePlano = new THREE.Mesh(new THREE.CylinderGeometry(rd * 0.22, rd * 0.24, len * 0.22, seg <= 8 ? seg : 18), titanio);
      bujePlano.rotation.y = rotPoli; rotor.add(bujePlano);

      // Tobera inferior de pétalos (en turbinas) + disco luminoso + plasma
      if (!esFija && seg > 8) crearToberaPetalos(piv, rd * 0.88, -len * 0.45, 10);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rd * 0.75, seg), new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      disco.rotation.x = Math.PI / 2; disco.rotation.z = rotPoli; disco.position.y = -len * 0.5 - 0.002; piv.add(disco);
      crearLlamaMach(piv, rd * (seg <= 8 ? 0.72 : 0.84), -len * 0.5, opc.apagaEnAla);
      const gl = TH.glow(m.color_estela, rd * 3.6); gl.position.y = -len * 0.5 - rd * 0.55; gl.userData.apaga = !!opc.apagaEnAla; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len * 0.5 - 0.02; piv.add(salida);
      ductos.push({ piv, rotor, disco, salida, inclina: !esFija, apagaEnAla: !!opc.apagaEnAla, op: [0.2, 0.78] });
      return { soporte, piv };
    };

    // Tobera vectorial acodada (para Cóndor y Rayo)
    const crearToberaAcodada = (padre, pos, rn, len) => {
      const sg = Math.sign(pos.x) || 0;
      const codo = new THREE.Group(); codo.position.copy(pos); padre.add(codo);
      codo.add(new THREE.Mesh(new THREE.SphereGeometry(rn * 1.05, 24, 16), titanio));
      const piv = new THREE.Group(); codo.add(piv);
      if (sg !== 0) {
        const eje = new THREE.Mesh(new THREE.CylinderGeometry(rn * 0.4, rn * 0.4, rn * 0.85, 18), cromo);
        eje.rotation.z = Math.PI / 2; eje.position.x = -sg * rn * 0.52; codo.add(eje);
        crearCoronaCardan(piv, rn * 0.75, rn * 0.24, sg);
      }
      const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(rn, rn * 0.85, len * 0.76, 28), titanio);
      cuerpo.position.y = -len * 0.38; piv.add(cuerpo);
      crearToberaPetalos(piv, rn, -len * 0.74, 12);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rn * 0.74, 28), new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -len - 0.003; piv.add(disco);
      crearLlamaMach(piv, rn, -len, false);
      const gl = TH.glow(m.color_estela, rn * 4.4); gl.position.y = -len - rn * 0.8; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len - 0.02; piv.add(salida);
      ductos.push({ piv, rotor: new THREE.Group(), disco, salida, inclina: true, apagaEnAla: false, op: [0.25, 0.85] });
      return { codo, piv };
    };

    // Ala aerodinámica limpia con flaperón móvil (SIN cilindros ni cañones redondos debajo)
    const crearAlaLimpia = (sg, phi, y, xIni, xFin, z0, cRaiz, cPunta, flecha, padre, conEstela) => {
      const ga = new THREE.Group(); ga.rotation.z = sg * phi; ga.position.y = y; (padre || g).add(ga);
      const mAla = new THREE.Mesh(geoAlaPerfil(sg, xIni, xFin, z0, cRaiz, cPunta, flecha, 0.10, 0.08), casco);
      mAla.castShadow = true; mAla.receiveShadow = true; ga.add(mAla);

      const p0 = new V(sg * xIni, 0.002, z0), p1 = new V(sg * xFin, 0.002, z0 + flecha);
      const le = new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.005, p0.distanceTo(p1)), acento);
      le.position.copy(p0).add(p1).multiplyScalar(0.5); le.lookAt(p1); ga.add(le);

      const xFlap = sg * TH.lerp(xIni, xFin, 0.54), wFlap = Math.abs(xFin - xIni) * 0.54;
      const zBis = z0 + flecha * 0.54 + TH.lerp(cRaiz, cPunta, 0.54) * 0.78;
      const pivFlap = new THREE.Group(); pivFlap.position.set(xFlap, 0, zBis);
      pivFlap.rotation.y = -sg * Math.atan2(flecha + (cPunta - cRaiz) * 0.78, Math.abs(xFin - xIni));
      const hoja = new THREE.Mesh(new THREE.BoxGeometry(wFlap, 0.0055, 0.044 * L), oscuro);
      hoja.position.z = 0.022 * L; pivFlap.add(hoja); ga.add(pivFlap);
      alerones.push({ piv: pivFlap, sg });

      if (conEstela) {
        const pt = new THREE.Object3D(); pt.position.set(sg * xFin, 0, z0 + flecha + cPunta); ga.add(pt); puntas.push(pt);
      }
      return ga;
    };

    // Cabina adaptada (burbuja furtiva con piloto+HUD o cristal facetado angular)
    const ponerCabina = (zC, yC, sx, sy, sz, facetada) => {
      const hud = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.32, R * 0.2), new THREE.MeshBasicMaterial({
        color: m.color_acento, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      }));
      hud.position.set(0, yC + R * 0.16, zC - sz * 0.34); hud.rotation.x = -0.5; g.add(hud);
      if (facetada) {
        const cg = new THREE.LatheGeometry([[0, -1], [0.72, -0.45], [0.88, 0.12], [0.52, 0.65], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 4, Math.PI / 4);
        cg.rotateX(-Math.PI / 2);
        const cab = new THREE.Mesh(cg, vidrio); cab.scale.set(sx, sy, sz); cab.position.set(0, yC, zC); g.add(cab);
      } else {
        const cascoP = new THREE.Mesh(new THREE.SphereGeometry(R * 0.15, 16, 12), oscuro);
        cascoP.position.set(0, yC + R * 0.18, zC + sz * 0.06); g.add(cascoP);
        const cab = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), vidrio);
        cab.scale.set(sx, sy, sz); cab.position.set(0, yC, zC); g.add(cab);
        const arco = new THREE.Mesh(new THREE.TorusGeometry(sx * 0.86, 0.005, 8, 28, Math.PI), titanio);
        arco.position.set(0, yC + 0.004, zC - sz * 0.16); arco.rotation.x = 0.2; g.add(arco);
      }
    };

    // Tomas de aire ANGULARES trapezoidales (nunca tubos redondos repetidos)
    const ponerTomasAngulares = (xOff, yOff, zOff, anchoT, altoT) => {
      [-1, 1].forEach(sg => {
        const cajaT = placa([
          [sg * xOff, zOff], [sg * (xOff + anchoT), zOff + 0.06 * L],
          [sg * (xOff + anchoT * 0.78), zOff + 0.28 * L], [sg * xOff, zOff + 0.30 * L]
        ], altoT, oscuro, g, geo => geo.translate(0, yOff, 0));
        cajaT.castShadow = true;
        const boca = new THREE.Mesh(new THREE.PlaneGeometry(anchoT * 0.85, altoT * 0.82), new THREE.MeshBasicMaterial({ color: 0x03060c }));
        boca.position.set(sg * (xOff + anchoT * 0.48), yOff - altoT * 0.5, zOff + 0.03 * L);
        boca.rotation.y = Math.PI + sg * 0.35; g.add(boca);
      });
    };

    const sp = m.envergadura_ala_m / 2, rn = m.ducto_radio_m, ln = m.ducto_alto_m, dh = (m.diedro_grados || 0) * D;

    // =========================================================================
    // ENSAMBLAJE EXCLUSIVO DE CADA UNA DE LAS 7 AERONAVES (con colas puntiagudas y detalladas)
    // =========================================================================
    if (arq === "vortice_x") {
      // 1. VÓRTICE: Fuselaje furtivo + 4 alas en X + 4 turbinas limpias + DOBLE AGUIJÓN TRASERO PUNTIAGUDO
      const mf = new THREE.Mesh(geoFuselaje(L, R, "furtivo"), casco); mf.castShadow = true; g.add(mf);
      ponerCabina(-0.21 * L, R * 0.38, R * 0.62, R * 0.40, L * 0.25, false);
      ponerTomasAngulares(R * 0.82, R * 0.04, -0.14 * L, R * 0.52, R * 0.34);

      [[1, dh, true], [1, -dh, false], [-1, dh, true], [-1, -dh, false]].forEach(([sg, phi, cp]) => {
        const ga = crearAlaLimpia(sg, phi, 0, R * 0.78, sp - rn * 0.9, -0.08 * L, 0.32 * L, 0.15 * L, 0.16 * L, g, cp);
        crearMotorBasculante(ga, new V(sg * sp, 0, 0.11 * L), rn, ln, 32);
      });

      // COLA DETALLADA PUNTIAGUDA: Doble aguijón furtivo afilado extendido hacia atrás + aletas traseras en V
      [-1, 1].forEach(sg => {
        placa([
          [sg * R * 0.35, 0.22 * L], [sg * R * 1.45, 0.34 * L],
          [sg * R * 0.95, 0.64 * L], [sg * R * 0.22, 0.46 * L]
        ], 0.008, casco, g, geo => geo.translate(0, R * 0.04, 0));
        placa([
          [sg * R * 0.42, 0.28 * L], [sg * R * 1.15, 0.36 * L], [sg * R * 0.88, 0.61 * L]
        ], 0.004, acento, g, geo => geo.translate(0, R * 0.08, 0));
        const aletaCola = placa([[0, 0.28 * L], [R * 1.55, 0.44 * L], [R * 1.35, 0.58 * L], [0, 0.45 * L]], 0.005, oscuro, g, geo => geo.rotateZ(Math.PI / 2));
        aletaCola.position.set(sg * R * 0.72, R * 0.16, 0); aletaCola.rotation.z = -sg * 0.42;
      });

    } else if (arq === "condor_harrier") {
      // 2. CÓNDOR: Fuselaje alto + ala alta anédrica con punta afilada + 4 toberas con biela + COLA TRIPLE LANZA PUNTIAGUDA
      const mf = new THREE.Mesh(geoFuselaje(L, R, "harrier"), casco); mf.castShadow = true; g.add(mf);
      ponerCabina(-0.22 * L, R * 0.50, R * 0.58, R * 0.42, L * 0.24, false);
      ponerTomasAngulares(R * 0.85, R * 0.22, -0.20 * L, R * 0.56, R * 0.48);

      [-1, 1].forEach(sg => {
        const ga = crearAlaLimpia(sg, dh, R * 0.52, R * 0.78, sp, -0.06 * L, 0.38 * L, 0.14 * L, 0.20 * L, g, true);
        // Punta de ala afilada hacia atrás (wingtip strake puntiagudo, no redondo)
        placa([[sg * (sp - 0.02), 0.12 * L], [sg * (sp + 0.035), 0.22 * L], [sg * (sp - 0.01), 0.34 * L]], 0.005, oscuro, ga);

        const tDel = crearToberaAcodada(g, new V(sg * (R * 1.18 + rn * 0.8), -R * 0.12, -0.06 * L), rn, ln);
        crearToberaAcodada(g, new V(sg * (R * 1.18 + rn * 0.8), -R * 0.12, 0.16 * L), rn, ln);

        const biela = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.22 * L, 10), cromo);
        biela.rotation.x = Math.PI / 2; g.add(biela);
        bielas.push({ malla: biela, x: sg * (R * 1.18 + rn * 1.1), y0: -R * 0.12, zCentro: 0.05 * L, r: rn * 0.56 });
        crearActuadorHidraulico(g, new V(sg * R * 1.24, R * 0.16, -0.20 * L), tDel.piv, new V(sg * rn * 0.32, -ln * 0.18, -rn * 0.58), 0.007);

        [-0.04, 0.08].forEach(zf => {
          const pComp = new THREE.Group(); pComp.position.set(sg * R * 0.65, R * 0.66, zf * L);
          const tapa = new THREE.Mesh(new THREE.BoxGeometry(R * 0.38, 0.006, L * 0.085), casco);
          tapa.position.z = L * 0.042; pComp.add(tapa); g.add(pComp);
          compuertasVtol.push({ piv: pComp, eje: "x", angAbierto: 0.5 });
        });

        // Estabilizadores traseros en flecha muy puntiaguda
        placa([
          [sg * R * 0.25, 0.26 * L], [sg * R * 2.85, 0.44 * L],
          [sg * R * 2.35, 0.60 * L], [sg * R * 0.25, 0.46 * L]
        ], 0.006, casco, g, geo => geo.translate(0, R * 0.24, 0));
      });
      // Aguijón central puntiagudo + gran deriva vertical afilada
      placa([[0, 0.30 * L], [R * 0.52, 0.42 * L], [0, 0.66 * L], [-R * 0.52, 0.42 * L]], 0.009, oscuro, g, geo => geo.translate(0, R * 0.18, 0));
      placa([[0, 0.18 * L], [R * 2.35, 0.44 * L], [R * 1.95, 0.60 * L], [0, 0.46 * L]], 0.006, casco, g, geo => { geo.rotateZ(Math.PI / 2); geo.translate(0, R * 0.55, 0); });

    } else if (arq === "rayo_stealth") {
      // 3. RAYO: Dardo furtivo F-35B/YF-23 con bahía Lift-Fan articulada + COLA EN DIAMANTE MUY PUNTIAGUDA
      const mf = new THREE.Mesh(geoFuselaje(L, R, "dardo"), casco); mf.castShadow = true; g.add(mf);
      ponerCabina(-0.24 * L, R * 0.34, R * 0.56, R * 0.36, L * 0.24, false);
      ponerTomasAngulares(R * 0.76, 0, -0.16 * L, R * 0.52, R * 0.32);

      [-1, 1].forEach(sg => {
        crearAlaLimpia(sg, dh, 0, R * 0.72, sp, -0.02 * L, 0.36 * L, 0.12 * L, 0.16 * L, g, true);
        // Largueros traseros en punta de lanza estilo YF-23 enmarcando la tobera vectorial
        placa([
          [sg * R * 0.45, 0.20 * L], [sg * R * 1.85, 0.38 * L],
          [sg * R * 1.05, 0.66 * L], [sg * R * 0.38, 0.45 * L]
        ], 0.007, casco, g, geo => geo.translate(0, R * 0.02, 0));
        const der = placa([[0, 0.22 * L], [R * 2.05, 0.42 * L], [R * 1.70, 0.58 * L], [0, 0.44 * L]], 0.0055, oscuro, g, geo => geo.rotateZ(Math.PI / 2));
        der.position.set(sg * R * 0.75, R * 0.26, 0); der.rotation.z = -sg * 0.52;
      });

      // Bahía dorsal Lift-Fan con compuertas almeja articuladas
      crearMotorBasculante(g, new V(0, R * 0.12, 0.01 * L), rn * 0.84, R * 0.96, 28, { inclina: false, apagaEnAla: true });
      [-1, 1].forEach(sg => {
        const bis = new THREE.Group(); bis.position.set(sg * rn * 0.94, R * 0.58, 0.01 * L);
        const puerta = new THREE.Mesh(new THREE.BoxGeometry(rn * 0.94, 0.006, rn * 1.9), casco);
        puerta.position.x = -sg * rn * 0.47; bis.add(puerta); g.add(bis);
        compuertasVtol.push({ piv: bis, eje: "z", angAbierto: -sg * 1.15 });
      });

      const tPost = crearToberaAcodada(g, new V(0, -R * 0.02, 0.42 * L), R * 0.64, ln);
      [-1, 1].forEach(sg => crearActuadorHidraulico(g, new V(sg * R * 0.64, R * 0.24, 0.28 * L), tPost.piv, new V(sg * R * 0.52, -ln * 0.3, -R * 0.2), 0.007));

    } else if (arq === "aguja_hex") {
      // 4. AGUJA (Restaurada y detallada): Chasis hexagonal facetado + canards + 4 ductos hexagonales + COLA EN GOLONDRINA PUNTIAGUDA
      const mf = new THREE.Mesh(geoFuselaje(L, R, "hex"), casco); mf.castShadow = true; g.add(mf);
      ponerCabina(-0.21 * L, R * 0.34, R * 0.58, R * 0.38, L * 0.22, true);

      // Canards delanteros angulares + doble propulsor rectangular trasero + cola bífida muy puntiaguda
      [-1, 1].forEach(sg => {
        placa([[sg * R * 0.65, -0.40 * L], [sg * R * 1.85, -0.28 * L], [sg * R * 1.55, -0.22 * L], [sg * R * 0.65, -0.28 * L]], 0.005, casco, g);
        const propR = new THREE.Mesh(new THREE.BoxGeometry(R * 0.62, R * 0.38, L * 0.12), oscuro);
        propR.position.set(sg * R * 0.52, 0, 0.42 * L); g.add(propR);
        const nuc = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.48, R * 0.24), new THREE.MeshBasicMaterial({ color: m.color_estela }));
        nuc.position.set(sg * R * 0.52, 0, 0.482 * L); g.add(nuc);
        const gl = TH.glow(m.color_estela, R * 2.2); gl.position.set(sg * R * 0.52, 0, 0.50 * L); g.add(gl); motores.push(gl);

        // Puntas de golondrina traseras largas y afiladas
        placa([
          [sg * R * 0.55, 0.24 * L], [sg * R * 1.65, 0.38 * L],
          [sg * R * 1.25, 0.67 * L], [sg * R * 0.72, 0.46 * L]
        ], 0.0065, casco, g);
        const aleta = placa([[0, 0.24 * L], [R * 1.6, 0.40 * L], [R * 1.35, 0.56 * L], [0, 0.42 * L]], 0.005, oscuro, g, geo => geo.rotateZ(Math.PI / 2));
        aleta.position.set(sg * R * 0.75, R * 0.16, 0); aleta.rotation.z = -sg * 0.38;
      });

      [[1, dh, true], [1, -dh, false], [-1, dh, true], [-1, -dh, false]].forEach(([sg, phi, cp]) => {
        const ga = crearAlaLimpia(sg, phi, 0, R * 0.72, sp - rn * 0.85, -0.06 * L, 0.30 * L, 0.15 * L, 0.16 * L, g, cp);
        crearMotorBasculante(ga, new V(sg * sp, 0, 0.11 * L), rn, ln, 6);
      });

    } else if (arq === "halcon_invertido") {
      // 5. HALCÓN (Restaurada y detallada): Ala en flecha INVERTIDA (hacia adelante) + 2 ductos hexagonales + DOBLE LARGUERO AGUJA ATRÁS
      const mf = new THREE.Mesh(geoFuselaje(L, R, "invertido"), casco); mf.castShadow = true; g.add(mf);
      ponerCabina(-0.22 * L, R * 0.34, R * 0.54, R * 0.36, L * 0.23, true);

      [-1, 1].forEach(sg => {
        // Ala en flecha invertida (flecha negativa -0.14 * L)
        const ga = crearAlaLimpia(sg, dh, 0, R * 0.70, sp - rn * 0.85, 0.06 * L, 0.32 * L, 0.15 * L, -0.14 * L, g, true);
        crearMotorBasculante(ga, new V(sg * sp, 0, -0.02 * L), rn, ln, 6);

        // Larguero trasero largo terminado en punta afilada + deriva inclinada hacia adentro
        placa([
          [sg * R * 0.55, 0.12 * L], [sg * R * 1.55, 0.24 * L],
          [sg * R * 1.18, 0.70 * L], [sg * R * 0.65, 0.44 * L]
        ], 0.007, casco, g);
        placa([[sg * R * 0.72, 0.28 * L], [sg * R * 1.38, 0.32 * L], [sg * R * 1.14, 0.66 * L]], 0.004, acento, g, geo => geo.translate(0, 0.005, 0));
        const derIn = placa([[0, 0.28 * L], [R * 1.65, 0.46 * L], [R * 1.4, 0.62 * L], [0, 0.46 * L]], 0.005, oscuro, g, geo => geo.rotateZ(Math.PI / 2));
        derIn.position.set(sg * R * 1.1, R * 0.08, 0); derIn.rotation.z = sg * 0.34;
      });

    } else if (arq === "topo_acorazado") {
      // 6. TOPO (Restaurada y detallada): Cañonera acorazada ancha + 4 ductos octogonales + DOBLE VIGA EN H CON 4 LANZAS TRASERAS
      const mf = new THREE.Mesh(geoFuselaje(L, R, "acorazado"), casco); mf.castShadow = true; g.add(mf);
      ponerCabina(-0.20 * L, R * 0.40, R * 0.66, R * 0.36, L * 0.22, true);
      ponerTomasAngulares(R * 0.95, R * 0.05, -0.18 * L, R * 0.48, R * 0.42);

      [[1, dh, true], [1, -dh, false], [-1, dh, true], [-1, -dh, false]].forEach(([sg, phi, cp]) => {
        const ga = crearAlaLimpia(sg, phi, 0, R * 0.88, sp - rn * 0.85, -0.06 * L, 0.34 * L, 0.18 * L, 0.12 * L, g, cp);
        crearMotorBasculante(ga, new V(sg * sp, 0, 0.08 * L), rn, ln, 8);
      });

      // Cola pesada de doble viga terminada en 4 puntas de lanza + puente estabilizador horizontal alto
      [-1, 1].forEach(sg => {
        placa([
          [sg * R * 0.75, 0.16 * L], [sg * R * 1.55, 0.26 * L],
          [sg * R * 1.32, 0.66 * L], [sg * R * 0.82, 0.48 * L]
        ], 0.011, oscuro, g);
        const finV = placa([[0, 0.26 * L], [R * 1.6, 0.40 * L], [R * 1.25, 0.62 * L], [0, 0.46 * L]], 0.006, casco, g, geo => geo.rotateZ(Math.PI / 2));
        finV.position.set(sg * R * 1.15, R * 0.06, 0);
      });
      placa([[-R * 1.25, 0.36 * L], [R * 1.25, 0.36 * L], [R * 1.55, 0.52 * L], [0, 0.60 * L], [-R * 1.55, 0.52 * L]], 0.006, casco, g, geo => geo.translate(0, R * 0.92, 0));

    } else {
      // 7. TITÁN: Crucero de ala integrada (Blended Wing Body) + 2 megaturbinas + TRIPLE AGUIJÓN TRASERO ESCULPIDO
      const mf = new THREE.Mesh(geoFuselaje(L, R, "bwb"), casco); mf.castShadow = true; g.add(mf);
      ponerCabina(-0.22 * L, R * 0.32, R * 0.58, R * 0.34, L * 0.24, false);
      ponerTomasAngulares(R * 1.05, R * 0.06, -0.14 * L, R * 0.55, R * 0.32);

      [-1, 1].forEach(sg => {
        const ga = crearAlaLimpia(sg, dh, 0, R * 1.1, sp - rn * 0.9, -0.10 * L, 0.44 * L, 0.18 * L, 0.18 * L, g, true);
        crearMotorBasculante(ga, new V(sg * sp, 0, 0.11 * L), rn, ln, 32);

        // Aguijones laterales puntiagudos integrados en el borde de salida del ala delta + derivas inclinadas
        placa([
          [sg * R * 0.65, 0.20 * L], [sg * R * 2.05, 0.34 * L],
          [sg * R * 1.45, 0.65 * L], [sg * R * 0.55, 0.44 * L]
        ], 0.008, casco, g);
        const der = placa([[0, 0.22 * L], [R * 1.75, 0.40 * L], [R * 1.45, 0.58 * L], [0, 0.44 * L]], 0.006, oscuro, g, geo => geo.rotateZ(Math.PI / 2));
        der.position.set(sg * R * 1.05, R * 0.18, 0); der.rotation.z = -sg * 0.3;
      });
      // Tercer aguijón central afilado en la popa
      placa([[0, 0.26 * L], [R * 0.62, 0.38 * L], [0, 0.68 * L], [-R * 0.62, 0.38 * L]], 0.009, oscuro, g, geo => geo.translate(0, R * 0.04, 0));
    }

    // Luces de navegación y estroboscopio trasero
    [-1, 1].forEach(sg => {
      const col = sg < 0 ? 0xff3b56 : 0x00f5d4, gl = TH.glow(col, 0.11);
      gl.position.set(sg * (sp + 0.02), R * 0.16, 0.14 * L); g.add(gl); luces.push({ gl, tipo: "fija" });
    });
    const est = TH.glow(0xffffff, 0.16); est.position.set(0, R * 0.85, 0.48 * L); g.add(est); luces.push({ gl: est, tipo: "estrobo" });

    return {
      raiz, cuerpo: g, ductos, luces, motores, llamas, puntas,
      actuadores, compuertasVtol, alerones, iris, bielas,
      cn, estelas: null, inc: 0, t: 0
    };
  }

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
    s.mandoX = m.mx || 0; s.mandoY = m.my || 0;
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

  const _x = new V(), _z = new V(), _y = new V(), _mm = new THREE.Matrix4(), _pB = new V(), _pLoc = new V();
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
    const emp = s ? TH.clamp(s.T / (cn.empuje_peso * cn.masa_kg * CONFIG.fisicas.gravedad_m_s2), 0, 1) : 0.45;
    const enHiper = s && s.hiperT > 0;

    mod.ductos.forEach(d => {
      const on = d.apagaEnAla ? Math.max(0, 1 - fracT * 1.15) : 1, op = d.op || [0.15, 0.75];
      if (d.inclina !== false) d.piv.rotation.x = -mod.inc;
      d.rotor.rotation.y += dt * (48 + 190 * Math.sqrt(emp)) * on;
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
        const pulso = 0.9 + 0.18 * Math.sin(mod.t * 48 + Math.random() * 1.2);
        const largo = (0.38 + 1.42 * emp + (enHiper ? 1.25 : 0)) * pulso * on;
        ll.cono.scale.set(0.86 + 0.2 * emp, largo, 0.86 + 0.2 * emp);
        ll.matC.opacity = (0.38 + 0.54 * emp) * on;
        if (enHiper) ll.matC.color.setHex(0x5cffc9); else ll.matC.color.copy(ll.colorBase);
      });
    }

    mod.motores.forEach(gl => {
      const base = gl.userData.base || (gl.userData.base = gl.scale.x), on = gl.userData.apaga ? Math.max(0, 1 - fracT * 1.15) : 1;
      gl.scale.setScalar(base * (0.45 + 1.15 * emp * (0.92 + 0.16 * Math.random())) * Math.max(0.05, on));
      gl.material.opacity = (0.35 + 0.6 * emp) * on;
    });
    mod.luces.forEach(l => { if (l.tipo === "estrobo") l.gl.visible = (mod.t % 1.1) < 0.07 || ((mod.t % 1.1) > 0.16 && (mod.t % 1.1) < 0.21); });
    mod.cuerpo.visible = visible;
    if (cam) actualizarEstelas(mod, cam, s);
  }

  return { crearModelo, crearEstelas, liberarEstelas, nuevoEstado, paso, orientar, velMax, animar };
})();
