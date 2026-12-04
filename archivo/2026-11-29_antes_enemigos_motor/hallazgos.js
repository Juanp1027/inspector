// Invasores 3D agresivos estilo Space Invaders:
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

    if (h.tipo === "explorador") {
      // Invasor clásico Space Invaders llevado a mecha 3D: cráneo angular + visor + brazos/pinzas batientes
      g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matCasco));
      const coraza = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.36), matOsc); g.add(coraza);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.22), matNeon); visor.position.set(0, 0.03, 0.14); g.add(visor);
      const pinzas = [];
      [-1, 1].forEach(sg => {
        const pivB = new THREE.Group(); pivB.position.set(sg * 0.28, 0.04, 0);
        const hombro = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.22), matCasco);
        hombro.position.set(sg * 0.2, 0.04, -0.03); hombro.rotation.z = sg * 0.35; pivB.add(hombro);
        const garra = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.16), matNeon);
        garra.position.set(sg * 0.40, -0.10, 0.04); pivB.add(garra);
        const antena = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), matNeon);
        antena.position.set(sg * 0.12, 0.24, 0); antena.rotation.z = -sg * 0.35; pivB.add(antena);
        g.add(pivB); pinzas.push({ piv: pivB, sg });
      });
      h.pinzas = pinzas;
      g.add(TH.glow(c.color, 1.4));
    } else if (h.tipo === "centinela") {
      // Artillero pesado con anillo hexagonal giratorio y doble cañón frontal
      g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), matCasco));
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 6), matNeon); g.add(aro); h.aroGiro = aro;
      [-1, 1].forEach(sg => {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.48, 8), matOsc);
        can.rotation.x = Math.PI / 2; can.position.set(sg * 0.24, -0.06, 0.24); g.add(can);
      });
      const ojo = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      ojo.position.z = 0.32; g.add(ojo);
      g.add(TH.glow(c.color, 1.7));
    } else if (h.tipo === "mina") {
      // Caza Sombra interceptor en flecha agresiva
      const delta = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.96, 4), matCasco);
      delta.rotation.x = Math.PI / 2; delta.scale.set(1.25, 0.48, 1); g.add(delta);
      const borde = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 6, 4), matNeon); g.add(borde); h.aroGiro = borde;
      g.add(TH.glow(c.color, 1.6));
    } else {
      // Acorazado pesado con escudo hexagonal y baterías laterales
      const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.54, 1.0), matCasco); g.add(cuerpo);
      [-1, 1].forEach(sg => {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.12, 6), matOsc);
        pod.rotation.x = Math.PI / 2; pod.position.set(sg * 0.72, 0, 0); g.add(pod);
        const can = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.048, 6, 6), matNeon);
        can.position.set(sg * 0.72, 0, 0.56); g.add(can);
      });
      const esc = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.08, 6), matHalo); esc.position.z = 0.58; g.add(esc); h.aroGiro = esc;
      g.add(TH.glow(c.color, 2.5));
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

        if (tubo.ab && (tubo.ab.modo === "planeta" || tubo.ab.modo === "caverna") && rnd() < 0.65) {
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
        } else {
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
      for (let c = 1; c <= CE.por_ruta_principal; c++) {
        const s = 85 + (tubo.L - 200) * (c - 0.4) / CE.por_ruta_principal;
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

      let x = rnd() * tot, ti = 0; while (ti < tipos.length - 1 && x > cfg.tipos[tipos[ti]].peso) { x -= cfg.tipos[tipos[ti]].peso; ti++; }
      const tipo = tipos[ti], c = cfg.tipos[tipo];
      const cant = Math.round(TH.rango(rnd, c.tamano_grupo || [2, 4]));
      const patron = (rnd() * 3) | 0; // 0 grilla Invader, 1 formación en V, 2 órbita agresiva
      const gr = {
        id: idGr++, total: cant, vivos: cant, faseMarcha: rnd() * 6.28,
        avanceS: 0, picadoCd: TH.rango(rnd, AT.intervalo_picado_s),
        offsetCentroX: (rnd() - 0.5) * 8.0, // repartidos en un frente más vasto
        sueltaArma: tipo === "acorazado" || (idGr % 3 === 0)
      };
      grupos.push(gr);

      for (let m = 0; m < cant; m++) {
        const fila = cant >= 5 ? (m % 2) : 0;
        const colIdx = cant >= 5 ? Math.floor(m / 2) : m;
        const nCols = cant >= 5 ? Math.ceil(cant / 2) : cant;
        const u = nCols > 1 ? (colIdx / (nCols - 1) - 0.5) : 0;
        const iM = TH.clamp(iF + fila * 3.5 + (patron === 1 ? Math.abs(u) * 6 : 0), 2, r.n - 4);
        const vidaEsc = (c.vida || 1) * (1 + (nvMundo - 1) * 0.12);
        const h = {
          tipo, cfg: c, k: 0, iF0: iM, iF: iM, u0: u, fila, patron, fase: rnd() * 6.28, idx: m, cant,
          grupo: gr, vida: vidaEsc, vidaMax: vidaEsc,
          dano: 0, detectado: true, prog: 1, destruido: false,
          dispT: 0.5 + rnd() * 1.6,
          enPicado: false, velPicado: new V(),
          pos: new V(), n: new V(0, 0, 1), tan: new V(), centro: new V(), offAcecho: new V(),
          rImpacto: c.radio_impacto_m
        };
        h.malla = mallaInvasor(h); grupo.add(h.malla);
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
    const gBE = new THREE.OctahedronGeometry(0.24, 0);
    const mBE = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 64; i++) {
      const bg = new THREE.Group(); bg.visible = false;
      bg.add(new THREE.Mesh(gBE, mBE));
      const gl = TH.glow("#ff5263", 1.35); bg.add(gl);
      grupo.add(bg);
      balasEnemigas.push({ m: bg, gl, p: new V(), v: new V(), vivo: false, vida: 0 });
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
    if (h.enPicado) {
      h.malla.position.copy(h.centro);
      h.malla.lookAt(h.centro.clone().add(h.velPicado));
      return;
    }
    const r = tubo.ramales[h.k];
    const iDin = TH.clamp(h.iF0 - (h.grupo ? h.grupo.avanceS / tubo.ds : 0), 2, r.n - 2);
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
      // Aceleración clásica Space Invaders: cuantos menos quedan en el grupo, más rápido marchan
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
    b.gl.material.color.set(col || "#ff5263");
    b.m.position.copy(orig); b.m.visible = true;
  }

  const _vo = new V(), _dirP = new V(), _pred = new V();
  function actualizar(H, tubo, t, dt, sNave) {
    const DE = CONFIG.hallazgos.disparo_enemigo, AT = CONFIG.hallazgos.ataque_invasor;

    // 1. Marcha sincronizada y lanzamiento de picados kamikaze por grupo (estilo Space Invaders / Galaga)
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
            if (distJug < AT.alcance_avance_m && distJug > 16 && gr.avanceS < 28) {
              gr.avanceS += AT.velocidad_avance_m_s * furia * dt;
            }
            // Lanzar un invasor en picado agresivo hacia el caza del jugador
            if (distJug < 82 && distJug > 18) {
              gr.picadoCd -= dt * furia;
              if (gr.picadoCd <= 0) {
                gr.picadoCd = AT.intervalo_picado_s[0] + Math.random() * (AT.intervalo_picado_s[1] - AT.intervalo_picado_s[0]);
                const atacante = H.lista.find(x => x.grupo === gr && !x.destruido && !x.enPicado && (x.tipo === "explorador" || x.tipo === "mina"));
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

      posicionarInvasor(tubo, h, t);

      // Animación mecánica de pinzas Space Invaders y anillos giroscópicos
      if (h.pinzas) {
        const aPinza = Math.sin(t * 7.5 + h.idx) * 0.32;
        h.pinzas.forEach(pz => { pz.piv.rotation.z = pz.sg * aPinza; });
      }
      if (h.aroGiro) h.aroGiro.rotation.z = t * 3.2;
      if (h.arosJefe) {
        h.arosJefe[0].rotation.x = t * 2.0; h.arosJefe[0].rotation.y = t * 1.2;
        h.arosJefe[1].rotation.y = -t * 2.3; h.arosJefe[1].rotation.z = t * 1.5;
        h.arosJefe[2].rotation.x = -t * 1.4; h.arosJefe[2].rotation.z = -t * 2.0;
      }
      if (h.flash > 0) {
        h.flash -= dt;
        h.malla.scale.setScalar(1 + Math.max(0, h.flash) * 0.65);
      } else h.malla.scale.setScalar(1);

      // Todos los tipos disparan cuando están frente al jugador
      if (sNave && h.cfg.cadencia_disparo_s || (sNave && h.esJefe)) {
        _dirP.subVectors(sNave.p, h.centro);
        const dist = _dirP.length();
        if (dist < DE.alcance_activacion_m && dist > 6 && (_dirP.dot(h.n) > -0.15 || h.enPicado)) {
          const furia = h.grupo ? 1 + 0.55 * (1 - h.grupo.vivos / Math.max(1, h.grupo.total)) : 1;
          h.dispT -= dt * furia;
          if (h.dispT <= 0) {
            if (h.esJefe) {
              const JF = CONFIG.hallazgos.jefe; h.dispT = JF.cadencia_rafaga_s;
              const baseDir = _dirP.normalize(), lat = tubo.ramales[0].lat[Math.floor(h.iF)];
              for (let k = 0; k < JF.proyectiles_por_rafaga; k++) {
                const ab = (k / (JF.proyectiles_por_rafaga - 1) - 0.5) * 0.62;
                dispararOrbe(H, h.centro, baseDir.clone().addScaledVector(lat, ab), "#ff3d71", 1.1);
              }
            } else if (h.tipo === "acorazado") {
              h.dispT = h.cfg.cadencia_disparo_s;
              const baseDir = _dirP.normalize(), lat = tubo.ramales[0].lat[Math.floor(h.iF)];
              [-0.22, 0, 0.22].forEach(ab => dispararOrbe(H, h.centro, baseDir.clone().addScaledVector(lat, ab), h.cfg.color, 1.05));
            } else if (h.tipo === "centinela") {
              // Tiro predictivo ligero hacia la trayectoria del jugador
              h.dispT = h.cfg.cadencia_disparo_s;
              const tVuelo = dist / DE.velocidad_m_s;
              _pred.copy(sNave.p).addScaledVector(sNave.v, tVuelo * 0.42).sub(h.centro).normalize();
              dispararOrbe(H, h.centro, _pred, h.cfg.color, 1.08);
            } else {
              // Invasores y Cazas Sombra disparan por turnos para mantener lluvia arcade constante pero esquivable
              h.dispT = h.cfg.cadencia_disparo_s * (0.85 + Math.random() * 0.5);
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
      b.m.rotation.z += dt * 8;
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

    return { golpesPlasma, energia: recogidas.energia, arma: recogidas.arma };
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
