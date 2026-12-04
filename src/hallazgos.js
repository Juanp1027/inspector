// Invasores 3D agresivos de invasores:
// - Siluetas mecatrónicas angulares con pinzas/alas articuladas que laten al ritmo de marcha.
// - Marcha sincronizada lateral + avance frontal hacia el jugador + aceleración de furia al reducir el grupo.
// - Picados kamikaze (pasadas de ataque directo) y ráfagas de plasma en abanico / tiro predictivo.
TH.Hallazgos = (function () {
  const V = THREE.Vector3, D = TH.D;

  function mallaInvasor(h) {
    const g = new THREE.Group(), c = h.cfg, col = new THREE.Color(c.color);
    const matCasco = new THREE.MeshStandardMaterial({ color: 0x121c29, roughness: 0.24, metalness: 0.88, flatShading: true });
    const matOsc = new THREE.MeshStandardMaterial({ color: 0x090e16, roughness: 0.35, metalness: 0.8, flatShading: true });
    const matNeon = new THREE.MeshBasicMaterial({ color: col });
    const matHalo = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

    if (h.esJefe) {
      const nuc = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), new THREE.MeshStandardMaterial({
        color: 0x1a0f26, emissive: col, emissiveIntensity: 0.78, roughness: 0.18, metalness: 0.86, flatShading: true
      }));
      g.add(nuc);
      const aros = [];
      [1.45, 1.8, 2.15].forEach((rr, idx) => {
        const a = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.07, 8, 6), idx === 1 ? new THREE.MeshBasicMaterial({ color: 0xffe14a }) : matNeon);
        g.add(a); aros.push(a);
      });
      g.add(TH.glow(c.color, 4.6));
      h.arosJefe = aros;
      return g;
    }

    // Naves enemigas modeladas con el mismo sistema de las aeronaves del jugador (fuselajes cerrados y alas con
    // perfil), casco oscuro y luces de neón del color del tipo. La nariz mira al jugador (+Z tras el giro).
    const NM = TH.NaveModelo, n = new THREE.Group(); n.rotation.y = Math.PI; g.add(n);
    const piel = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0.7, roughness: 0.32 });
    const tonos = { colArriba: 0x343f4e, colAbajo: 0x0d1219, colTapa: 0x07090d };
    const neonC = { colArriba: col, colAbajo: col.clone().multiplyScalar(0.6), colTapa: col };
    const matNeonV = new THREE.MeshBasicMaterial({ vertexColors: true });
    const cuerpo = (secs, o) => { const m = new THREE.Mesh(NM.loft(secs, Object.assign({}, tonos, o || {})), piel); n.add(m); return m; };
    const ala = (padre, sg, secs, o) => { const m = new THREE.Mesh(NM.alaGeo(sg, secs, Object.assign({}, tonos, o || {})), piel); padre.add(m); return m; };
    const neonAla = (padre, sg, secs) => { const m = new THREE.Mesh(NM.alaGeo(sg, secs, neonC), matNeonV); padre.add(m); return m; };
    const ojo = (x, y, z, r) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), matNeon); e.position.set(x, y, z); n.add(e); return e; };
    const tobera = (x, y, z, r) => {
      const a = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 8, 24), matNeon); a.position.set(x, y, z); n.add(a);
      const gl = TH.glow(c.color, r * 5); gl.position.set(x, y, z + 0.05); n.add(gl);
    };

    if (h.tipo === "explorador") {
      // INVASOR · cangrejo de combate: cuerpo ancho y bajo, dos pinzas que se adelantan y laten al ritmo de la marcha,
      // visor de neón y antenas. Es una silueta de invasor llevada a nave.
      cuerpo([
        { z: -0.42, w: 0.12, ht: 0.08, hb: 0.06 }, { z: -0.3, w: 0.38, ht: 0.2, hb: 0.13 },
        { z: 0.0, w: 0.5, ht: 0.24, hb: 0.16 }, { z: 0.3, w: 0.4, ht: 0.18, hb: 0.13 }, { z: 0.42, w: 0.28, ht: 0.12, hb: 0.1 }
      ], { nt: 2.8, nb: 2.4 });
      const visor = new THREE.Mesh(NM.loft([{ z: -0.36, w: 0, ht: 0, hb: 0, y: 0.1 }, { z: -0.3, w: 0.26, ht: 0.07, hb: 0.03, y: 0.12 },
        { z: -0.14, w: 0.3, ht: 0.08, hb: 0.03, y: 0.16 }, { z: -0.04, w: 0, ht: 0, hb: 0, y: 0.17 }], neonC), matNeonV); n.add(visor);
      const pinzas = [];
      [-1, 1].forEach(sg => {
        const piv = new THREE.Group(); piv.position.set(sg * 0.4, 0, 0.0); n.add(piv);
        ala(piv, sg, [{ x: 0, z: -0.2, c: 0.46, t: 0.34 }, { x: 0.45, z: -0.52, c: 0.24, t: 0.34 }]);
        neonAla(piv, sg, [{ x: 0.42, z: -0.58, c: 0.3, t: 0.4, y: 0.04 }, { x: 0.56, z: -0.86, c: 0.1, t: 0.4, y: 0.04 }]);
        neonAla(piv, sg, [{ x: 0.3, z: -0.5, c: 0.22, t: 0.4, y: -0.1 }, { x: 0.36, z: -0.74, c: 0.08, t: 0.4, y: -0.1 }]);
        // patas traseras, como el invasor clásico
        ala(n, sg, [{ x: 0.3, z: 0.05, c: 0.26, t: 0.3, y: -0.08 }, { x: 0.62, z: 0.38, c: 0.1, t: 0.3, y: -0.2 }]);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.3, 8), matNeon);
        ant.position.set(sg * 0.14, 0.32, 0.05); ant.rotation.z = -sg * 0.4; n.add(ant);
        ojo(sg * 0.25, 0.43, 0.02, 0.035);
        pinzas.push({ piv, sg });
      });
      tobera(0, 0, 0.43, 0.12);
      h.pinzas = pinzas;
      g.add(TH.glow(c.color, 1.6));
    } else if (h.tipo === "centinela") {
      // ARTILLERO · platillo de artillería: disco perfilado, cúpula de neón, anillo giratorio y doble cañón.
      const perfil = [[0, 0.16], [0.3, 0.14], [0.62, 0.05], [0.72, 0.0], [0.66, -0.05], [0.32, -0.13], [0, -0.15]].map(([r, y]) => new THREE.Vector2(r, y)).reverse();
      const disco = new THREE.Mesh(new THREE.LatheGeometry(perfil, 48), new THREE.MeshStandardMaterial({ color: 0x2c3644, metalness: 0.75, roughness: 0.3 }));
      n.add(disco);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0a1018, emissive: col, emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.1 }));
      cup.position.y = 0.12; n.add(cup);
      const giro = new THREE.Group(); n.add(giro);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.03, 8, 64), matNeon); aro.rotation.x = Math.PI / 2; giro.add(aro);
      for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), matNeon); const a2 = k / 6 * Math.PI * 2; l.position.set(Math.cos(a2) * 0.62, -0.06, Math.sin(a2) * 0.62); l.rotation.y = -a2; giro.add(l); }
      h.giroY = giro;
      [-1, 1].forEach(sg => {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0x0d1219, metalness: 0.8, roughness: 0.3 }));
        can.rotation.x = Math.PI / 2; can.position.set(sg * 0.2, -0.1, -0.5); n.add(can);
        const bo = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 16), matNeon); bo.position.set(sg * 0.2, -0.1, -0.75); n.add(bo);
      });
      g.add(TH.glow(c.color, 1.9));
    } else if (h.tipo === "mina") {
      // CAZA SOMBRA · interceptor en flecha: fuselaje de aguja con aristas, ala delta con bordes de neón y dos derivas.
      cuerpo([
        { z: -0.8, w: 0, ht: 0, hb: 0 }, { z: -0.6, w: 0.1, ht: 0.07, hb: 0.05 }, { z: -0.2, w: 0.2, ht: 0.14, hb: 0.1 },
        { z: 0.25, w: 0.22, ht: 0.14, hb: 0.1 }, { z: 0.5, w: 0.15, ht: 0.1, hb: 0.08 }
      ], { nt: 3.4, nb: 2.6 });
      const cab = new THREE.Mesh(NM.loft([{ z: -0.5, w: 0, ht: 0, hb: 0, y: 0.08 }, { z: -0.4, w: 0.08, ht: 0.06, hb: 0.02, y: 0.09 },
        { z: -0.2, w: 0.1, ht: 0.08, hb: 0.02, y: 0.11 }, { z: -0.06, w: 0, ht: 0, hb: 0, y: 0.12 }], neonC), matNeonV); n.add(cab);
      [-1, 1].forEach(sg => {
        ala(n, sg, [{ x: 0.12, z: -0.25, c: 0.68, t: 0.06 }, { x: 0.78, z: 0.3, c: 0.14, t: 0.05 }]);
        neonAla(n, sg, [{ x: 0.76, z: 0.28, c: 0.18, t: 0.07 }, { x: 0.86, z: 0.36, c: 0.08, t: 0.06 }]);
        const gD = new THREE.Group(); gD.position.set(sg * 0.16, 0.08, 0); gD.rotation.z = -sg * 0.45; n.add(gD);
        const gS = new THREE.Group(); gS.rotation.z = Math.PI / 2; gD.add(gS);
        ala(gS, 1, [{ x: 0, z: 0.12, c: 0.32, t: 0.08 }, { x: 0.3, z: 0.32, c: 0.12, t: 0.07 }]);
        tobera(sg * 0.08, 0, 0.5, 0.06);
      });
      g.add(TH.glow(c.color, 1.6));
    } else {
      // ACORAZADO · cañonera pesada: casco ancho, dos góndolas laterales con baterías y escudo hexagonal frontal.
      cuerpo([
        { z: -0.85, w: 0.25, ht: 0.18, hb: 0.16 }, { z: -0.6, w: 0.5, ht: 0.34, hb: 0.28 }, { z: 0.0, w: 0.6, ht: 0.4, hb: 0.32 },
        { z: 0.55, w: 0.5, ht: 0.32, hb: 0.26 }, { z: 0.75, w: 0.38, ht: 0.24, hb: 0.2 }
      ], { nV: 8, fase: Math.PI / 8 });
      [-1, 1].forEach(sg => {
        cuerpo([
          { z: -0.95, w: 0.1, ht: 0.1, hb: 0.1, x: sg * 0.95 }, { z: -0.7, w: 0.22, ht: 0.22, hb: 0.22, x: sg * 0.95 },
          { z: 0.4, w: 0.24, ht: 0.24, hb: 0.24, x: sg * 0.95 }, { z: 0.7, w: 0.18, ht: 0.18, hb: 0.18, x: sg * 0.95 }
        ], { nV: 6 });
        ala(n, sg, [{ x: 0.45, z: -0.3, c: 0.7, t: 0.1 }, { x: 0.9, z: -0.2, c: 0.55, t: 0.1 }]);
        [-0.12, 0.12].forEach(dy => {
          const can = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0x0d1219, metalness: 0.8, roughness: 0.3 }));
          can.rotation.x = Math.PI / 2; can.position.set(sg * 0.95, dy, -1.1); n.add(can);
        });
        tobera(sg * 0.95, 0, 0.71, 0.13);
      });
      ojo(0, 0.25, -0.62, 0.09);
      const esc = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 6), matHalo); esc.position.z = 0.95; g.add(esc); h.aroGiro = esc;
      g.add(TH.glow(c.color, 2.6));
    }
    return g;
  }

  function crearObstaculosYCeldas(tubo, rnd, grupo) {
    const obs = [], celdas = [], ds = tubo.ds, OB = tubo.cfg.obstaculos, CE = tubo.cfg.celdas;
    const main = tubo.ramales[0];

    if (OB) {
      let s = OB.sin_obstaculos_inicio_m;
      const media = 100 / OB.densidad_por_100m;
      while (s < tubo.L - tubo.cfg.final_recto_m - 65) {
        s += OB.separacion_min_m + rnd() * Math.max(14, media - OB.separacion_min_m);
        const i = Math.round(s / ds);
        if (i < 5 || i >= main.n - 12) continue;

        const c = main.pts[i], la = main.lat[i], up = main.up[i], tn = main.tan[i];
        const basis = new THREE.Matrix4().makeBasis(la, up, tn);

        if (OB.porticos !== false && tubo.ab && (tubo.ab.modo === "planeta" || tubo.ab.modo === "caverna") && rnd() < 0.65) {
          const g = new THREE.Group(); g.position.copy(c); g.quaternion.setFromRotationMatrix(basis);
          const ABc = tubo.ab.cfg, R = ABc.radio_ruta_m * 0.95;
          const colRoca = ABc.color_roca || "#542114", colCris = ABc.color_cristal || "#ff9a4d";
          const matRoca = new THREE.MeshStandardMaterial({ color: colRoca, roughness: 0.88, metalness: 0.08, flatShading: true });
          const matCris = new THREE.MeshStandardMaterial({ color: colCris, emissive: colCris, emissiveIntensity: 0.72, roughness: 0.22, metalness: 0.6, flatShading: true });

          [-0.62, 0, 0.62].forEach((fx, bi) => {
            const bl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), matRoca);
            bl.position.set(fx * R * 1.15, R * 0.68 + (bi === 1 ? 0.16 : 0), 0);
            bl.scale.set(1.65, 0.58, 0.75);
            bl.rotation.z = fx * -0.18;
            g.add(bl);
          });
          const crisTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), matCris);
          crisTop.position.set(0, R * 0.5, 0); crisTop.scale.set(1.5, 0.75, 0.75); g.add(crisTop);

          const altSuelo = ABc.altura_ruta_m + 3.0;
          [-1, 1].forEach(sg => {
            const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.98, altSuelo + R * 0.72, 6), matRoca);
            pil.position.set(sg * R * 1.06, (R * 0.72 - altSuelo) * 0.5, 0);
            pil.rotation.y = sg * 0.4;
            g.add(pil);
            const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matCris);
            cr.position.set(sg * R * 0.96, R * 0.64, 0.16); cr.scale.set(0.85, 1.8, 0.85); g.add(cr);
            const bal = TH.glow(colCris, 1.25); bal.position.set(sg * R * 0.96, R * 0.64, 0.16); g.add(bal);
          });
          grupo.add(g);
          obs.push({ tipo: "portico", s, c: c.clone(), la: la.clone(), up: up.clone(), tn: tn.clone(), yBarra: R * 0.68, xPilar: R * 1.06, grosor: 0.46, malla: g });
        } else if (OB.rotores !== false) {
          // Satélite / Haz de plasma rotatorio flotante con geometría hexagonal tecnológica
          const g = new THREE.Group(); g.position.copy(c); g.quaternion.setFromRotationMatrix(basis);
          const R = (tubo.ab ? tubo.ab.cfg.radio_ruta_m : Math.min(main.a[i], main.b[i])) * 0.92;
          const piv = new THREE.Group(); g.add(piv);
          const cubo = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), new THREE.MeshStandardMaterial({ color: 0x162232, metalness: 0.9, roughness: 0.2, flatShading: true }));
          piv.add(cubo);
          const aroHub = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3d71 }));
          piv.add(aroHub);
          const aspa = new THREE.Mesh(new THREE.BoxGeometry(R * 1.92, 0.24, 0.16), new THREE.MeshBasicMaterial({ color: 0xff3d71, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending }));
          piv.add(aspa);
          [-1, 1].forEach(sg => { const gl = TH.glow("#ff3d71", 1.05); gl.position.x = sg * R * 0.92; piv.add(gl); });
          grupo.add(g);
          obs.push({ tipo: "rotor", s, c: c.clone(), la: la.clone(), up: up.clone(), tn: tn.clone(), R, anchoAspa: 0.24, rHub: 0.54, ang0: rnd() * 6.28, ang: 0, vel: (rnd() < 0.5 ? 1 : -1) * OB.giro_rotor_grados_s * D, piv, grosor: OB.grosor_m });
        }
      }
    }

    if (CE) {
      // Portales hexagonales angulares de recarga energética (sin aros redondos genéricos)
      const matExt = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
      const matInt = new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const gExt = new THREE.TorusGeometry(CE.radio_m, 0.075, 6, 6);
      const gInt = new THREE.TorusGeometry(CE.radio_m * 0.76, 0.045, 6, 6);
      const ponerCelda = (r, k, iF) => {
        const i = TH.clamp(Math.round(iF), 4, r.n - 8);
        const p = r.pts[i].clone();
        p.addScaledVector(r.lat[i], (rnd() - 0.5) * r.a[i] * 1.2).addScaledVector(r.up[i], (rnd() - 0.5) * 1.6);
        const g = new THREE.Group(); g.position.copy(p); g.lookAt(p.clone().add(r.tan[i]));
        g.add(new THREE.Mesh(gExt, matExt));
        const inM = new THREE.Mesh(gInt, matInt); g.add(inM);
        const gl = TH.glow("#00f5d4", CE.radio_m * 2.2); gl.material.opacity = 0.52; g.add(gl);
        grupo.add(g);
        celdas.push({ p, tan: r.tan[i].clone(), malla: g, inM, k, vivo: true });
      };
      const nCel = Math.round(CE.por_ruta_principal * Math.max(1, tubo.L / (CONFIG.tubo.largo_referencia_m || 1040)));
      for (let c = 1; c <= nCel; c++) {
        const s = 85 + (tubo.L - 200) * (c - 0.4) / nCel;
        ponerCelda(main, 0, s / ds);
      }
    }
    return { obs, celdas };
  }

  function generar(tubo, cfg, semilla, scene) {
    const rnd = TH.rng(semilla), tipos = Object.keys(cfg.tipos), lista = [], grupos = [], ds = tubo.ds, grupo = new THREE.Group();
    const tot = tipos.reduce((a, k) => a + cfg.tipos[k].peso, 0);
    const nvMundo = (tubo.mundo && tubo.mundo.nivel) || 1;
    const AT = cfg.ataque_invasor;

    let s = cfg.sin_enemigos_inicio_m, idGr = 0;
    const fin = tubo.L - cfg.margen_antes_jefe_m;
    while (s < fin) {
      s += cfg.separacion_oleadas_m * (0.78 + rnd() * 0.42);
      if (s >= fin) break;
      const r = tubo.ramales[0], iF = s / ds;
      if (iF < 3 || iF > r.n - 6) continue;

      // Enemigos según la zona del camino: al principio exploradores; al final, cazas sombra y acorazados
      const zk = TH.Zonas.indice(s / tubo.L), perm = TH.Zonas.TIPOS[zk].filter(k => cfg.tipos[k]);
      const totZ = perm.reduce((a, k) => a + cfg.tipos[k].peso, 0);
      let x = rnd() * totZ, ti = 0; while (ti < perm.length - 1 && x > cfg.tipos[perm[ti]].peso) { x -= cfg.tipos[perm[ti]].peso; ti++; }
      const tipo = perm[ti], c = cfg.tipos[tipo];
      const cant = Math.round(TH.rango(rnd, c.tamano_grupo || [2, 4])) + TH.Zonas.EXTRA_GRUPO[zk];
      const patron = (rnd() * 3) | 0; // 0 grilla Invader, 1 formación en V, 2 órbita agresiva
      const gr = {
        id: idGr++, total: cant, vivos: cant, faseMarcha: rnd() * 6.28,
        avanceS: 0, picadoCd: TH.rango(rnd, AT.intervalo_picado_s),
        offsetCentroX: (rnd() - 0.5) * 8.0, // repartidos en un frente más vasto
        sueltaArma: tipo === "acorazado" || (idGr % 3 === 0),
        iBase: iF, iAncla: null, estado: "espera", tCombate: 0, dist: 0
      };
      grupos.push(gr);

      for (let m = 0; m < cant; m++) {
        const fila = cant >= 5 ? (m % 2) : 0;
        const colIdx = cant >= 5 ? Math.floor(m / 2) : m;
        const nCols = cant >= 5 ? Math.ceil(cant / 2) : cant;
        const u = nCols > 1 ? (colIdx / (nCols - 1) - 0.5) : 0;
        const iM = TH.clamp(iF + fila * 3.5 + (patron === 1 ? Math.abs(u) * 6 : 0), 2, r.n - 4);
        const vidaEsc = (c.vida || 1) * (1 + (nvMundo - 1) * 0.12) * TH.Zonas.VIDA[zk];
        const h = {
          tipo, cfg: c, k: 0, iF0: iM, iF: iM, u0: u, fila, patron, fase: rnd() * 6.28, idx: m, cant,
          grupo: gr, vida: vidaEsc, vidaMax: vidaEsc,
          dano: 0, detectado: true, prog: 1, destruido: false,
          dispT: 0.5 + rnd() * 1.6,
          enPicado: false, velPicado: new V(),
          pos: new V(), n: new V(0, 0, 1), tan: new V(), centro: new V(), offAcecho: new V(),
          rImpacto: c.radio_impacto_m
        };
        h.malla = mallaInvasor(h); h.escala = cfg.escala_visual || 1.7; h.malla.scale.setScalar(h.escala);
        h.rImpacto = c.radio_impacto_m * (cfg.escala_impacto || 1.45);
        grupo.add(h.malla);
        posicionarInvasor(tubo, h, 0);
        lista.push(h);
      }
    }

    // Guardián IA custodiando el portal final
    const JF = cfg.jefe, rMain = tubo.ramales[0], iJ = Math.max(10, rMain.n - 1 - Math.round(JF.distancia_antes_meta_m / ds));
    const vidaJ = JF.vida_base + nvMundo * JF.vida_por_nivel;
    const jefe = {
      tipo: "jefe", esJefe: true,
      cfg: { nombre: "Guardián IA", puntos: JF.puntos_base + nvMundo * 250, vida: vidaJ, color: "#ff3d71" },
      k: 0, iF0: iJ, iF: iJ, u0: 0, patron: 0, fase: 0,
      vida: vidaJ, vidaMax: vidaJ, dano: 0, detectado: true, prog: 1, destruido: false, dispT: 1.1,
      pos: new V(), n: new V(0, 0, 1), tan: new V(), centro: new V(), offAcecho: new V(),
      rImpacto: JF.radio_m
    };
    jefe.malla = mallaInvasor(jefe); grupo.add(jefe.malla);
    posicionarInvasor(tubo, jefe, 0);
    lista.push(jefe);

    const extra = crearObstaculosYCeldas(tubo, rnd, grupo);

    // Piscina ampliada de proyectiles de plasma enemigos (64 proyectiles brillantes y veloces)
    const balasEnemigas = [];
    // Rayos láser alargados: núcleo blanco + envoltura de color, orientados según su velocidad
    const gNuc = new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6); gNuc.rotateX(Math.PI / 2);
    const gEnv = new THREE.CylinderGeometry(0.13, 0.13, 2.0, 8); gEnv.rotateX(Math.PI / 2);
    const mNuc = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 96; i++) {
      const bg = new THREE.Group(); bg.visible = false;
      bg.add(new THREE.Mesh(gNuc, mNuc));
      const mEnv = new THREE.MeshBasicMaterial({ color: 0xff5263, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
      bg.add(new THREE.Mesh(gEnv, mEnv));
      const gl = TH.glow("#ff5263", 1.1); bg.add(gl);
      grupo.add(bg);
      balasEnemigas.push({ m: bg, gl, mEnv, p: new V(), v: new V(), vivo: false, vida: 0 });
    }

    // Cápsulas angulares de mejora de cañón ("arma" dorada) o energía ("energia" cian)
    const capsulas = [];
    const gCubo = new THREE.OctahedronGeometry(0.3, 0);
    const gAroC = new THREE.TorusGeometry(0.46, 0.045, 6, 6);
    for (let i = 0; i < 22; i++) {
      const cg = new THREE.Group(); cg.visible = false;
      const matC = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
      cg.add(new THREE.Mesh(gCubo, matC));
      cg.add(new THREE.Mesh(gAroC, matC));
      const gl = TH.glow("#00f5d4", 1.35); cg.add(gl);
      grupo.add(cg);
      capsulas.push({ m: cg, mat: matC, gl, p: new V(), tipo: "energia", vivo: false, vida: 0 });
    }

    scene.add(grupo);
    return { lista, grupos, jefe, balasEnemigas, capsulas, obstaculos: extra.obs, celdas: extra.celdas, grupo, total: lista.length };
  }

  function posicionarInvasor(tubo, h, t) {
    if (h.libre) {
      h.malla.position.copy(h.centro);
      if (h.vel.lengthSq() > 0.01) { h.malla.lookAt(_vo.copy(h.centro).add(h.vel)); h.malla.rotateZ(h.roll || 0); }
      return;
    }
    if (h.enPicado) {
      h.malla.position.copy(h.centro);
      h.malla.lookAt(h.centro.clone().add(h.velPicado));
      return;
    }
    const r = tubo.ramales[h.k];
    const gA = h.grupo && h.grupo.iAncla != null ? h.grupo : null;
    const iDin = TH.clamp(gA ? gA.iAncla + (h.iF0 - gA.iBase) : h.iF0 - (h.grupo ? h.grupo.avanceS / tubo.ds : 0), 2, r.n - 2);
    h.iF = iDin;
    const i = Math.floor(iDin), f = iDin - i;
    const base = h.pos.copy(r.pts[i]).lerp(r.pts[Math.min(r.n - 1, i + 1)], f);
    const la = r.lat[i], up = r.up[i];
    h.tan.copy(r.tan[i]); h.n.copy(h.tan).negate();
    const rad = Math.min(r.a[i], r.b[i]) * 1.15;

    let ox = 0, oy = 0;
    if (h.esJefe) {
      ox = Math.sin(t * 1.15) * rad * 1.05;
      oy = Math.cos(t * 1.55) * rad * 0.45 + 0.8;
    } else {
      // Aceleración clásica: cuantos menos quedan en el grupo, más rápido marchan
      const gr = h.grupo;
      const furia = gr ? 1 + 1.25 * (1 - gr.vivos / Math.max(1, gr.total)) : 1;
      if (h.patron === 2 && h.cant > 1) {
        const ang = t * 1.65 * furia + (h.idx / h.cant) * Math.PI * 2;
        ox = (gr ? gr.offsetCentroX * 0.5 : 0) + Math.cos(ang) * rad * 0.78;
        oy = Math.sin(ang) * rad * 0.62 + 0.5;
      } else {
        const marcha = Math.sin(gr ? gr.faseMarcha : t * 2) * rad * 0.75;
        ox = (gr ? gr.offsetCentroX : 0) + h.u0 * rad * 1.55 + marcha;
        oy = (h.fila ? 1.85 : 0) + (h.patron === 1 ? (0.35 - Math.abs(h.u0)) * rad * 0.5 : Math.sin(t * 2.8 + h.fase) * 0.35) + 0.5;
      }
    }
    base.addScaledVector(la, ox).addScaledVector(up, oy).add(h.offAcecho);
    h.centro.copy(base);
    h.malla.position.copy(base);
    h.malla.lookAt(base.clone().add(h.n));
  }

  function soltarCapsula(H, pos, tipo) {
    const c = H.capsulas.find(x => !x.vivo); if (!c) return;
    c.vivo = true; c.tipo = tipo || "energia"; c.vida = CONFIG.hallazgos.capsulas.vida_s;
    const col = c.tipo === "arma" ? "#ffe14a" : "#00f5d4";
    c.mat.color.set(col); c.gl.material.color.set(col);
    c.p.copy(pos); c.m.position.copy(pos); c.m.visible = true;
  }

  function dispararOrbe(H, orig, dir, col, factorVel) {
    const b = H.balasEnemigas.find(x => !x.vivo); if (!b) return;
    const DE = CONFIG.hallazgos.disparo_enemigo;
    b.vivo = true; b.vida = DE.vida_s; b.p.copy(orig);
    b.v.copy(dir).normalize().multiplyScalar(DE.velocidad_m_s * (factorVel || 1));
    const cL = DE.color || col || "#ff5263";
    b.gl.material.color.set(cL); if (b.mEnv) b.mEnv.color.set(cL);
    b.m.position.copy(orig); b.m.lookAt(_vo.copy(orig).add(b.v)); b.m.visible = true;
  }

  // ---------------------------------------------------------------- COMBATE AÉREO (duelo de cazas)
  // Cada nave enemiga vuela por su cuenta según su papel:
  //  · "pasada" (Invasor): viene de frente disparando, te pasa rozando, se abre y vuelve a dar la vuelta para otra pasada.
  //  · "caza" (Caza Sombra, el difícil): se te pone en la cola, zigzaguea y dispara; si lo fijas con la mira, esquiva.
  //  · "canonera" (Artillero y Acorazado): se mantiene delante, deslizándose de lado, y dispara ráfagas largas.
  const _fw = new V(), _la = new V(), _up = new V(), _rel = new V(), _des = new V(), _obj = new V(), _vAnt = new V(), _Y = new V(0, 1, 0);
  function volar(H, h, sN, dt, t) {
    const C = h.cfg, gr = h.grupo, vBase = C.velocidad_m_s || 22, ag = C.agilidad_1_s || 2;
    const vJ = sN.v.length();
    _fw.copy(sN.q && sN.q.tan ? sN.q.tan : _Y); if (vJ > 3) _fw.copy(sN.v).divideScalar(vJ);
    _la.crossVectors(_fw, _Y); if (_la.lengthSq() < 1e-4) _la.set(1, 0, 0); _la.normalize(); _up.crossVectors(_la, _fw);
    _rel.subVectors(sN.p, h.centro); const d = _rel.length();
    const vel = Math.max(vBase, vJ + 5), fase = h.fase || 0;
    h.tEst += dt;
    if (gr && gr.estado === "huida") {
      _des.copy(_fw).multiplyScalar(vel * 1.8).addScaledVector(_up, 6);
    } else if (h.ia === "caza") {
      _obj.copy(sN.p).addScaledVector(_fw, -9).addScaledVector(_la, Math.sin(t * 1.3 + fase) * 3).addScaledVector(_up, Math.cos(t * 1.1 + fase) * 2 + 0.8);
      _des.subVectors(_obj, h.centro).multiplyScalar(1.6).add(sN.v).clampLength(0, vBase * 1.4);
      if (_rel.dot(_fw) > 2 && d < 16) H.enCola = true;
    } else if (h.ia === "canonera") {
      _obj.copy(sN.p).addScaledVector(_fw, 24 + (h.idx % 3) * 4).addScaledVector(_la, Math.sin(t * 0.45 + fase) * 9 + h.off.x).addScaledVector(_up, 2.5 + h.off.y);
      _des.subVectors(_obj, h.centro).multiplyScalar(1.3).add(sN.v).clampLength(0, vBase * 1.6);
    } else {
      if (h.est === "pasada") {
        _obj.copy(sN.p).addScaledVector(_fw, 2).addScaledVector(_la, h.off.x * 0.4).addScaledVector(_up, h.off.y * 0.4);
        _des.subVectors(_obj, h.centro).normalize().multiplyScalar(vel);
        if (d < 5 || _rel.dot(_fw) > 4) {
          h.est = "romper"; h.tEst = 0;
          h.dirR.copy(_la).multiplyScalar(Math.random() < 0.5 ? -1 : 1).addScaledVector(_up, (Math.random() - 0.3) * 1.2).addScaledVector(_fw, -0.4).normalize();
        }
      } else if (h.est === "romper") {
        _des.copy(h.dirR).multiplyScalar(vel);
        if (h.tEst > 1.2) { h.est = "regreso"; h.tEst = 0; }
      } else {
        _obj.copy(sN.p).addScaledVector(_fw, 42).addScaledVector(_la, h.off.x * 2).addScaledVector(_up, h.off.y * 2);
        _des.subVectors(_obj, h.centro); const dO = _des.length();
        _des.normalize().multiplyScalar(vel * 1.35);
        if (dO < 10 || h.tEst > 6) { h.est = "pasada"; h.tEst = 0; }
      }
    }
    // los difíciles esquivan cuando los fijas con la mira
    if (C.evasivo && sN.blanco === h && sN.apuntandoLT) _des.addScaledVector(_la, Math.sin(t * 6 + fase) * vel * 0.9).addScaledVector(_up, Math.cos(t * 5 + fase) * vel * 0.5);
    _vAnt.copy(h.vel);
    h.vel.lerp(_des, Math.min(1, dt * ag)).clampLength(0, vBase * 1.8);
    h.centro.addScaledVector(h.vel, dt);
    // alabeo al girar
    if (dt > 0 && h.vel.lengthSq() > 1) {
      const latE = _obj.crossVectors(h.vel, _Y).normalize();
      const aLat = _vAnt.sub(h.vel).dot(latE) / dt;
      h.roll += (TH.clamp(aLat * 0.06, -1.3, 1.3) - h.roll) * Math.min(1, dt * 4);
    }
    // nunca encima del jugador, y si se aleja demasiado reaparece por delante
    if (d < 2.4) h.centro.addScaledVector(_rel, -(2.4 - d) / Math.max(d, 1e-3));
    if (d > 150 && (!gr || gr.estado !== "huida")) { h.centro.copy(sN.p).addScaledVector(_fw, 60).add(h.off); h.est = "pasada"; }

    // FUEGO: ráfagas de láser cuando te tiene en el cono de tiro
    const DE = CONFIG.hallazgos.disparo_enemigo;
    if (h.rafagaN > 0) {
      h.rafT -= dt;
      if (h.rafT <= 0) { h.rafagaN--; h.rafT = 0.11; dispararLaser(H, h, sN, d); }
    } else if (!gr || gr.estado !== "huida") {
      h.dispT -= dt;
      const enCono = h.ia === "canonera" ? true : h.vel.lengthSq() > 1 && _des.copy(h.vel).normalize().dot(_rel.clone().divideScalar(Math.max(d, 1e-3))) > 0.9;
      if (h.dispT <= 0 && enCono && d < DE.alcance_activacion_m * 0.7 && d > 4) {
        h.dispT = C.cadencia_disparo_s * (0.8 + Math.random() * 0.4) * TH.Ajustes.dif().cad;
        h.rafagaN = (C.rafaga || 2) - 1; h.rafT = 0.11; dispararLaser(H, h, sN, d);
      }
    }
  }
  function dispararLaser(H, h, sN, d) {
    const DE = CONFIG.hallazgos.disparo_enemigo, tV = d / DE.velocidad_m_s;
    _pred.copy(sN.p).addScaledVector(sN.v, tV * 0.55).sub(h.centro).normalize();
    _pred.x += (Math.random() - 0.5) * 0.05; _pred.y += (Math.random() - 0.5) * 0.05;
    dispararOrbe(H, h.centro, _pred, h.cfg.color, 1);
  }

  const _vo = new V(), _dirP = new V(), _pred = new V();
  function actualizar(H, tubo, t, dt, sNave) {
    const DE = CONFIG.hallazgos.disparo_enemigo, AT = CONFIG.hallazgos.ataque_invasor;

    // 0. ENCUENTROS: al acercarte, el escuadrón se pone DELANTE de ti y te acompaña mientras baja hacia tu nave
    //    (como filas de invasores). No lo puedes dejar atrás: lo destruyes o, pasado un tiempo, huye.
    let iniciaOleada = 0; H.enCola = false;
    const EN = CONFIG.hallazgos.encuentro;
    if (sNave && sNave.q && EN && H.grupos) {
      const ds = tubo.ds, sN = sNave.q.s, iN = sN / ds;
      let activos = H.grupos.filter(gr => gr.estado === "combate").length;
      H.grupos.forEach(gr => {
        if (gr.vivos <= 0) { if (gr.estado === "combate") gr.estado = "fin"; return; }
        if (gr.estado === "espera" && gr.iBase * ds - sN < EN.alcance_m && activos < EN.max_activos) {
          gr.estado = "combate"; gr.tCombate = 0; activos++; iniciaOleada++;
          gr.iAncla = gr.iBase; gr.dist = TH.clamp(gr.iBase * ds - sN, EN.distancia_min_m + 8, EN.distancia_inicial_m);
          H.lista.forEach(x => {
            if (x.grupo !== gr || x.destruido) return;
            x.libre = true; x.enPicado = false; x.ia = x.cfg.ia || "pasada"; x.est = "regreso"; x.tEst = 0;
            x.vel = new V().subVectors(sNave.p, x.centro).normalize().multiplyScalar(x.cfg.velocidad_m_s || 22);
            x.off = new V((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4);
            x.dirR = new V(); x.roll = 0; x.rafagaN = 0; x.rafT = 0; x.dispT = 0.8 + Math.random() * 1.5;
          });
        }
        if (gr.estado === "combate") {
          const furia = 1 + 1.2 * (1 - gr.vivos / Math.max(1, gr.total));
          gr.tCombate += dt;
          gr.dist = Math.max(EN.distancia_min_m, gr.dist - EN.velocidad_descenso_m_s * furia * dt);
          gr.offsetCentroX *= 1 - Math.min(1, dt * 0.8); // se centra delante del jugador
          const meta = iN + gr.dist / ds;
          gr.iAncla += (meta - gr.iAncla) * Math.min(1, dt * EN.respuesta_1_s);
          if (gr.tCombate > EN.tiempo_max_s) gr.estado = "huida";
        } else if (gr.estado === "huida") {
          gr.dist += EN.velocidad_huida_m_s * dt; gr.iAncla = iN + gr.dist / ds;
          if (gr.dist > 140) {
            gr.estado = "fin";
            H.lista.forEach(x => { if (x.grupo === gr && !x.destruido) { x.destruido = true; x.huyo = true; x.malla.visible = false; } });
            gr.vivos = 0;
          }
        }
      });
    }

    // 1. Marcha sincronizada y lanzamiento de picados kamikaze por grupo (clásica)
    if (H.grupos) {
      H.grupos.forEach(gr => {
        if (gr.vivos <= 0) return;
        const furia = 1 + 1.35 * (1 - gr.vivos / Math.max(1, gr.total));
        gr.faseMarcha += dt * 2.2 * furia;
        if (sNave) {
          const miembro = H.lista.find(x => x.grupo === gr && !x.destruido && !x.enPicado);
          if (miembro) {
            const distJug = miembro.centro.distanceTo(sNave.p);
            // Avanzan de frente presionando al jugador cuando entras en su sector
            if (gr.iAncla == null && distJug < AT.alcance_avance_m && distJug > 16 && gr.avanceS < 28) {
              gr.avanceS += AT.velocidad_avance_m_s * furia * dt;
            }
            // Lanzar un invasor en picado agresivo hacia el caza del jugador
            if (distJug < 82 && distJug > 18) {
              gr.picadoCd -= dt * furia;
              if (gr.picadoCd <= 0) {
                gr.picadoCd = AT.intervalo_picado_s[0] + Math.random() * (AT.intervalo_picado_s[1] - AT.intervalo_picado_s[0]);
                const atacante = H.lista.find(x => x.grupo === gr && !x.destruido && !x.enPicado && !x.libre && (x.tipo === "explorador" || x.tipo === "mina"));
                if (atacante) {
                  atacante.enPicado = true;
                  atacante.flash = 0.35;
                  atacante.velPicado.subVectors(sNave.p, atacante.centro).normalize().multiplyScalar(AT.velocidad_picado_m_s);
                  dispararOrbe(H, atacante.centro, atacante.velPicado, atacante.cfg.color, 1.15);
                }
              }
            }
          }
        }
      });
    }

    // 2. Actualizar cada invasor y su fuego agresivo
    H.lista.forEach(h => {
      if (h.destruido) return;

      if (h.enPicado) {
        if (sNave) {
          // Corrige rumbo suavemente durante la pasada de ataque
          _vo.subVectors(sNave.p, h.centro);
          if (_vo.length() > 8 && _vo.dot(h.velPicado) > 0) {
            _vo.normalize().multiplyScalar(AT.velocidad_picado_m_s);
            h.velPicado.lerp(_vo, Math.min(1, dt * 2.2));
          }
        }
        h.centro.addScaledVector(h.velPicado, dt);
        if (sNave && h.centro.distanceTo(sNave.p) > 135) h.enPicado = false;
      } else if (sNave && h.tipo === "mina") {
        // Caza Sombra: intercepción veloz
        const d = h.centro.distanceTo(sNave.p);
        if (d < h.cfg.alcance_acecho_m && d > 1.8) {
          _vo.subVectors(sNave.p, h.centro).addScaledVector(h.tan, -_vo.dot(h.tan) * 0.5);
          if (_vo.lengthSq() > 0.01) h.offAcecho.addScaledVector(_vo.normalize(), h.cfg.velocidad_acecho_m_s * dt * 0.65);
          h.offAcecho.clampLength(0, 7.5);
        }
      }

      if (h.libre && sNave) volar(H, h, sNave, dt, t);
      posicionarInvasor(tubo, h, t);

      // Animación mecánica de pinzas y anillos giroscópicos
      if (h.pinzas) {
        const aPinza = Math.sin(t * 7.5 + h.idx) * 0.32;
        h.pinzas.forEach(pz => { pz.piv.rotation.z = pz.sg * aPinza; });
      }
      if (h.aroGiro) h.aroGiro.rotation.z = t * 3.2;
      if (h.giroY) h.giroY.rotation.y = t * 2.4;
      if (h.arosJefe) {
        h.arosJefe[0].rotation.x = t * 2.0; h.arosJefe[0].rotation.y = t * 1.2;
        h.arosJefe[1].rotation.y = -t * 2.3; h.arosJefe[1].rotation.z = t * 1.5;
        h.arosJefe[2].rotation.x = -t * 1.4; h.arosJefe[2].rotation.z = -t * 2.0;
      }
      if (h.flash > 0) {
        h.flash -= dt;
        h.malla.scale.setScalar((h.escala || 1) * (1 + Math.max(0, h.flash) * 0.65));
      } else h.malla.scale.setScalar(h.escala || 1);

      // Todos los tipos disparan cuando están frente al jugador
      if (h.libre) { /* dispara en volar() */ }
      else if (sNave && h.cfg.cadencia_disparo_s || (sNave && h.esJefe)) {
        _dirP.subVectors(sNave.p, h.centro);
        const dist = _dirP.length();
        if (dist < DE.alcance_activacion_m && dist > 6 && (_dirP.dot(h.n) > -0.15 || h.enPicado)) {
          const furia = h.grupo ? 1 + 0.55 * (1 - h.grupo.vivos / Math.max(1, h.grupo.total)) : 1;
          h.dispT -= dt * furia;
          if (h.dispT <= 0) {
            if (h.esJefe) {
              const JF = CONFIG.hallazgos.jefe; h.dispT = JF.cadencia_rafaga_s * TH.Ajustes.dif().cad;
              const baseDir = _dirP.normalize(), lat = tubo.ramales[0].lat[Math.floor(h.iF)];
              for (let k = 0; k < JF.proyectiles_por_rafaga; k++) {
                const ab = (k / (JF.proyectiles_por_rafaga - 1) - 0.5) * 0.62;
                dispararOrbe(H, h.centro, baseDir.clone().addScaledVector(lat, ab), "#ff3d71", 1.1);
              }
            } else if (h.tipo === "acorazado") {
              h.dispT = h.cfg.cadencia_disparo_s * TH.Ajustes.dif().cad;
              const baseDir = _dirP.normalize(), lat = tubo.ramales[0].lat[Math.floor(h.iF)];
              [-0.22, 0, 0.22].forEach(ab => dispararOrbe(H, h.centro, baseDir.clone().addScaledVector(lat, ab), h.cfg.color, 1.05));
            } else if (h.tipo === "centinela") {
              // Tiro predictivo ligero hacia la trayectoria del jugador
              h.dispT = h.cfg.cadencia_disparo_s * TH.Ajustes.dif().cad;
              const tVuelo = dist / DE.velocidad_m_s;
              _pred.copy(sNave.p).addScaledVector(sNave.v, tVuelo * 0.42).sub(h.centro).normalize();
              dispararOrbe(H, h.centro, _pred, h.cfg.color, 1.08);
            } else {
              // Invasores y Cazas Sombra disparan por turnos para mantener lluvia arcade constante pero esquivable
              h.dispT = h.cfg.cadencia_disparo_s * (0.85 + Math.random() * 0.5) * TH.Ajustes.dif().cad;
              if (Math.random() < 0.65 || h.enPicado) dispararOrbe(H, h.centro, _dirP.normalize(), h.cfg.color, 0.95);
            }
          }
        }
      }
    });

    // 3. Actualizar proyectiles enemigos
    let golpesPlasma = 0;
    const rc = sNave ? 0.52 : 0;
    H.balasEnemigas.forEach(b => {
      if (!b.vivo) return;
      b.vida -= dt; b.p.addScaledVector(b.v, dt); b.m.position.copy(b.p);
      if (b.vida <= 0) { b.vivo = false; b.m.visible = false; return; }
      if (sNave && b.p.distanceTo(sNave.p) < DE.radio_m + rc) {
        b.vivo = false; b.m.visible = false;
        golpesPlasma++;
      }
    });

    // 4. Obstáculos y celdas
    H.obstaculos.forEach(o => { if (o.tipo === "rotor") { o.ang = o.ang0 + o.vel * t; o.piv.rotation.z = o.ang; } });
    H.celdas.forEach((c, idx) => {
      if (!c.vivo) return;
      c.inM.rotation.z = t * 2.5 + idx; c.malla.scale.setScalar(1 + 0.05 * Math.sin(t * 5 + idx));
    });

    // 5. Cápsulas con imán
    const recogidas = { energia: 0, arma: 0 };
    const CP = CONFIG.hallazgos.capsulas;
    H.capsulas.forEach(c => {
      if (!c.vivo) return;
      c.vida -= dt; c.m.rotation.y += dt * 3.5; c.m.rotation.x += dt * 1.8;
      if (c.vida <= 0) { c.vivo = false; c.m.visible = false; return; }
      if (sNave) {
        _vo.subVectors(sNave.p, c.p); const d = _vo.length();
        if (d < CP.radio_recoger_m) {
          c.vivo = false; c.m.visible = false;
          recogidas[c.tipo] = (recogidas[c.tipo] || 0) + 1;
          return;
        }
        if (d < CP.radio_iman_m) c.p.addScaledVector(_vo.divideScalar(d || 1), CP.velocidad_iman_m_s * dt);
        c.m.position.copy(c.p);
      }
    });

    return { golpesPlasma, energia: recogidas.energia, arma: recogidas.arma, iniciaOleada, enCola: H.enCola };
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
      h.destruido = true; h.malla.visible = false;
      if (h.grupo) h.grupo.vivos = Math.max(0, h.grupo.vivos - 1);
      return true;
    }
    return false;
  }

  function puntos(h) { return Math.round(h.cfg.puntos); }

  const _d = new V(), _nEmp = new V();
  function chocarObstrucciones(H, s, rc) {
    for (const h of H.lista) {
      if (h.destruido) continue;
      _d.subVectors(s.p, h.centro); const d = _d.length(), lim = h.rImpacto * 0.85 + rc;
      if (d < lim && d > 1e-6) {
        _d.divideScalar(d); s.p.addScaledVector(_d, lim - d);
        const vn = -s.v.dot(_d); if (vn > 0) s.v.addScaledVector(_d, vn * 1.35);
        h.enPicado = false;
        return { h, vn: Math.max(2, vn), p: h.centro };
      }
    }
    const OB = CONFIG.tubo.obstaculos;
    for (const o of H.obstaculos) {
      _d.subVectors(s.p, o.c);
      const dz = _d.dot(o.tn);
      if (Math.abs(dz) > o.grosor + rc + 1.2) continue;
      const x = _d.dot(o.la), y = _d.dot(o.up);
      let distLibre = 99;
      if (o.tipo === "rotor") {
        const ca = Math.cos(o.ang), sa = Math.sin(o.ang);
        const u = x * ca + y * sa, w = -x * sa + y * ca;
        const dAspa = Math.hypot(Math.max(0, Math.abs(u) - o.R), Math.max(0, Math.abs(w) - o.anchoAspa));
        const dHub = Math.max(0, Math.hypot(x, y) - o.rHub);
        distLibre = Math.hypot(Math.min(dAspa, dHub), Math.max(0, Math.abs(dz) - o.grosor * 0.6));
        if (distLibre < rc) _nEmp.copy(o.tn).multiplyScalar(dz >= 0 ? 1 : -1);
      } else if (o.tipo === "portico") {
        const dxViga = Math.max(0, Math.abs(x) - (o.xPilar + 0.35));
        const dViga = Math.hypot(dxViga, Math.max(0, Math.abs(y - o.yBarra) - 0.32), Math.max(0, Math.abs(dz) - o.grosor));
        const dyPilar = y > o.yBarra + 0.2 ? (y - (o.yBarra + 0.2)) : 0;
        const dPilar = Math.hypot(Math.max(0, Math.abs(Math.abs(x) - o.xPilar) - 0.34), dyPilar, Math.max(0, Math.abs(dz) - o.grosor));
        distLibre = Math.min(dViga, dPilar);
        if (distLibre < rc) _nEmp.copy(o.tn).multiplyScalar(dz >= 0 ? 1 : -1);
      }

      if (distLibre < rc) {
        s.p.addScaledVector(_nEmp, rc - distLibre + 0.02);
        const vn = -s.v.dot(_nEmp); if (vn > 0) s.v.addScaledVector(_nEmp, vn * 1.35);
        return { obstaculo: o, vn: Math.max(2, vn), p: s.p.clone() };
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
      if (c.p.distanceTo(s.p) < CE.radio_m + rc * 0.75) { c.vivo = false; c.malla.visible = false; return c; }
    }
    return null;
  }

  return { generar, actualizar, impacto, danar, puntos, soltarCapsula, chocarObstrucciones, recogerCeldas };
})();
