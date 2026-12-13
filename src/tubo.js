// Generador de Mundos Vastos (SIN TUBOS NI PASILLOS ESTRECHOS):
// - Modo "planeta" (Marte, Europa, Titán, Ío): cuencas y valles abiertos de gran escala con cráteres y astros gigantes.
// - Modo "caverna" (Cavernas Abisales): inmensas cavernas subterráneas al fondo de la Tierra con bóveda de roca a 64 m de altura y estalactitas.
// - Modo "espacio" (Cinturón Estelar, Singularidad): vacío 360° de gran amplitud con campos de asteroides y nebulosas/agujero negro.
TH.Tubo = (function () {
  const V = THREE.Vector3, D = TH.D;

  function marcos(r) {
    const n = r.pts.length; r.tan = []; r.lat = []; r.up = [];
    for (let i = 0; i < n; i++) {
      const t = r.pts[Math.min(n - 1, i + 1)].clone().sub(r.pts[Math.max(0, i - 1)]).normalize();
      const l = new V().crossVectors(t, new V(0, 1, 0)).normalize();
      r.tan.push(t); r.lat.push(l); r.up.push(new V().crossVectors(l, t).normalize());
    }
    r.n = n;
  }

  // Cuánto más largo es el sector que el largo de calibración (para repartir rocas y asteroides igual de densos)
  const escalaLargo = tubo => Math.max(1, (tubo.L || CONFIG.tubo.largo_total_m) / (CONFIG.tubo.largo_referencia_m || 1040));

  function generar(cfg, semilla, mundo) {
    const AB = mundo.abierto, cabF = AB ? AB.cabeceo_factor : 0.45;
    const rnd = TH.rng(semilla), ds = cfg.paso_muestreo_m, L = (AB && AB.largo_m) || cfg.largo_total_m, tr = cfg.tramos;
    const tramos = [{ tipo: "recto", largo: cfg.inicio_recto_m, s0: 0 }];
    let s = cfg.inicio_recto_m, yawPlan = 0;
    const fin = L - cfg.final_recto_m;
    while (s < fin - 20) {
      const esCurva = rnd() < 0.6;
      const tipo = esCurva ? "curva" : "recto", c = tr[tipo];
      const largo = Math.min(TH.rango(rnd, c.largo_m), fin - s);
      if (largo < 15) break;
      const t = { tipo, largo, s0: s };
      if (tipo === "curva") {
        let dy = TH.rango(rnd, c.giro_horizontal_grados) * D * (rnd() < 0.5 ? -1 : 1);
        const lim = cfg.rumbo_max_grados * D;
        if (Math.abs(yawPlan + dy) > lim) dy = -dy;
        if (Math.abs(yawPlan + dy) > lim) dy = Math.sign(dy) * Math.max(0, lim - Math.abs(yawPlan));
        yawPlan += dy; t.dYaw = dy; t.pitch = TH.rango(rnd, c.cabeceo_grados) * D * cabF;
      }
      tramos.push(t); s += largo;
    }
    tramos.push({ tipo: "recto", largo: L - s, s0: s });

    const n = Math.round(L / ds) + 1, pts = [];
    const p = new V(), dv = new V();
    let yaw = 0, pitch = 0, ti = 0;
    for (let i = 0; i < n; i++) {
      const si = i * ds;
      while (ti < tramos.length - 1 && si >= tramos[ti].s0 + tramos[ti].largo) ti++;
      const t = tramos[ti], u = TH.clamp((si - t.s0) / Math.max(t.largo, 1), 0, 1);
      if (t.tipo === "curva") { yaw += t.dYaw * (Math.PI / 2) * Math.sin(Math.PI * u) * ds / t.largo; pitch += (t.pitch - pitch) * Math.min(1, ds / 18); }
      else pitch += (0 - pitch) * Math.min(1, ds / 28);
      pts.push(p.clone());
      p.addScaledVector(TH.dir(yaw, pitch, dv), ds);
    }

    const Rr = AB ? AB.radio_ruta_m : 6.0;
    const a = pts.map(() => Rr), b = pts.map(() => Rr), rad = pts.map(() => Rr), nT = pts.map(() => 2), nB = pts.map(() => 2);
    const main = { pts, rad, a, b, nT, nB, tipo: "principal", i0: 0, solapa: new Array(n).fill(false) };
    marcos(main);

    const tubo = { cfg, mundo, ds, L, R0: Rr, ramales: [main], bifs: [], tramos, mallas: [] };
    if (AB.modo === "espacio") prepararEspacio(tubo, semilla);
    else prepararPlanetaOCaverna(tubo, semilla, AB.modo === "caverna");
    return tubo;
  }

  // ---------------- Planeta abierto o Caverna subterránea inmensa ----------------
  function prepararPlanetaOCaverna(tubo, semilla, esCaverna) {
    const AB = tubo.mundo.abierto, main = tubo.ramales[0], n = main.n, ds = tubo.ds, T = AB.terreno;
    const ab = tubo.ab = { cfg: AB, modo: esCaverna ? "caverna" : "planeta" };

    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    main.pts.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
    x0 -= T.margen_m; x1 += T.margen_m; z0 -= T.margen_m; z1 += T.margen_m;
    const st = T.paso_m, nx = Math.ceil((x1 - x0) / st) + 1, nz = Math.ceil((z1 - z0) / st) + 1;
    const hs = new Float32Array(nx * nz), ht = esCaverna ? new Float32Array(nx * nz) : null;
    const alto = new Float32Array(nx * nz), det = new Float32Array(nx * nz), zs = new Float32Array(nx * nz), muestras = [];
    for (let i = 0; i < n; i += Math.max(1, Math.round(5 / ds))) {
      muestras.push({ x: main.pts[i].x, z: main.pts[i].z, y: main.pts[i].y - AB.altura_ruta_m, s: i * ds });
    }
    const rn = TH.rng(semilla * 3 + 11), ondas = [], crateres = [];
    for (let k = 0; k < 6; k++) {
      const a = rn() * 6.28, f = (1 + k * 0.85) / T.escala_colinas_m * 2 * Math.PI;
      ondas.push({ kx: Math.cos(a) * f, kz: Math.sin(a) * f, ph: rn() * 6.28, w: 1 / (1 + k * 0.75) });
    }
    for (let k = 0; k < 24; k++) {
      crateres.push({ x: x0 + 50 + rn() * (x1 - x0 - 100), z: z0 + 50 + rn() * (z1 - z0 - 100), r: 22 + rn() * 44, prof: 4 + rn() * 6.5 });
    }
    const wTot = ondas.reduce((a, o) => a + o.w, 0), s2 = 2 * T.suavizado_m * T.suavizado_m;
    const altoBov = AB.alto_boveda_m || 64;

    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const x = x0 + ix * st, z = z0 + iz * st;
      let sw = 0, sy = 0, dm = 1e18, yn = 0, sN = 0;
      for (const m of muestras) {
        const dx = x - m.x, dz = z - m.z, d2 = dx * dx + dz * dz;
        if (d2 < dm) { dm = d2; yn = m.y; sN = m.s; }
        if (d2 < 9 * s2) { const w = Math.exp(-d2 / s2); sw += w; sy += w * m.y; }
      }
      const dmin = Math.sqrt(dm);
      let y = sw > 1e-6 ? sy / sw : yn;
      if (dmin < 22) y = Math.min(y, yn); // cuenca amplia y abierta
      let ru = 0; for (const o of ondas) ru += o.w * (0.5 + 0.5 * Math.sin(o.kx * x + o.kz * z + o.ph)); ru /= wTot;
      const micro = 0.5 + 0.5 * Math.sin(x * 0.12 + z * 0.09) * Math.cos(x * 0.07 - z * 0.11);
      // Zona 2 (cañón / garganta): paredes más cerca del camino y más altas
      const wC = TH.Zonas.peso(sN, tubo.L, 1, 90);
      const f = TH.sstep(T.inicio_colinas_m * (1 - 0.7 * wC), T.fin_colinas_m * (1 - 0.55 * wC), dmin);

      let cr = 0;
      if (!esCaverna && dmin > 26) {
        for (const c of crateres) {
          const dc = Math.hypot(x - c.x, z - c.z) / c.r;
          if (dc < 1.25) cr += c.prof * (dc < 0.85 ? -(1 - dc * dc / 0.72) : Math.exp(-Math.pow((dc - 0.95) * 6, 2)) * 0.45);
        }
      }
      const idx = iz * nx + ix;
      hs[idx] = y + T.colinas_m * (1 + 1.1 * wC) * f * (0.28 + 0.72 * TH.sstep(0.12, 0.92, ru)) + cr + 1.1 * (micro - 0.5);
      zs[idx] = sN;
      if (esCaverna) {
        // Bóveda gigante de caverna: muy alta en el valle central (~64 m) y baja cerrando la caverna a 150 m a los lados
        const cierre = TH.sstep(75, 220, dmin) * 34;
        const domoRuido = Math.sin(x * 0.045 + z * 0.038) * 6.5 + Math.cos(x * 0.09 - z * 0.07) * 3.2;
        ht[idx] = Math.max(hs[idx] + 8, yn + altoBov * (1 - 0.42 * wC) - cierre + domoRuido);
      }
      alto[idx] = TH.clamp(f * (0.35 + 0.65 * ru), 0, 1);
      det[idx] = micro;
    }
    ab.suelo = { x0, z0, x1, z1, st, nx, nz, hs, ht, alto, det, zs };
  }

  // ---------------- Espacio profundo vasto ----------------
  function prepararEspacio(tubo, semilla) {
    const AB = tubo.mundo.abierto, main = tubo.ramales[0], rnd = TH.rng(semilla * 5 + 23);
    const ab = tubo.ab = { cfg: AB, modo: "espacio", asteroides: [] };
    const cant = Math.round((AB.asteroides_ruta || 76) * escalaLargo(tubo));
    for (let k = 0; k < cant; k++) {
      const s = 58 + rnd() * (tubo.L - 135), i = Math.min(main.n - 2, Math.round(s / tubo.ds));
      const ang = rnd() * Math.PI * 2, dist = 5.2 + rnd() * 34;
      const rAst = 1.6 + rnd() * 4.4;
      const p = main.pts[i].clone().addScaledVector(main.lat[i], Math.cos(ang) * dist).addScaledVector(main.up[i], Math.sin(ang) * dist);
      ab.asteroides.push({ p, r: rAst, rot: new V(rnd() * 3, rnd() * 3, rnd() * 3), s });
    }
    // Zona 2: muro de asteroides (más cerca del camino y más juntos: hay que esquivar)
    const L4 = tubo.L / TH.Zonas.N, nMuro = Math.round(70 * L4 / 650);
    for (let k = 0; k < nMuro; k++) {
      const s = L4 + 20 + rnd() * (L4 - 40), i = Math.min(main.n - 2, Math.round(s / tubo.ds));
      const ang = rnd() * Math.PI * 2, dist = 6.5 + rnd() * 16;
      const p = main.pts[i].clone().addScaledVector(main.lat[i], Math.cos(ang) * dist).addScaledVector(main.up[i], Math.sin(ang) * dist);
      ab.asteroides.push({ p, r: 1.2 + rnd() * 3.2, rot: new V(rnd() * 3, rnd() * 3, rnd() * 3), s });
    }
  }

  function mallaAltura(S, arr, x, z, defVal) {
    const fx = (x - S.x0) / S.st, fz = (z - S.z0) / S.st;
    if (fx < 0 || fz < 0 || fx >= S.nx - 1 || fz >= S.nz - 1) return defVal;
    const ix = fx | 0, iz = fz | 0, u = fx - ix, v = fz - iz, k = iz * S.nx + ix, nx = S.nx;
    return u > v ? arr[k] + u * (arr[k + 1] - arr[k]) + v * (arr[k + nx + 1] - arr[k + 1]) : arr[k] + v * (arr[k + nx] - arr[k]) + u * (arr[k + nx + 1] - arr[k + nx]);
  }
  function sueloY(ab, x, z) { return mallaAltura(ab.suelo, ab.suelo.hs, x, z, -1e4); }
  function techoY(ab, x, z) { return ab.suelo.ht ? mallaAltura(ab.suelo, ab.suelo.ht, x, z, 1e4) : 1e4; }

  const _ab = new V(), _ap = new V(), _c = new V();
  function d2(r, i, p) {
    const a = r.pts[i]; _ab.subVectors(r.pts[i + 1], a); _ap.subVectors(p, a);
    const t = TH.clamp(_ap.dot(_ab) / _ab.lengthSq(), 0, 1);
    return _c.copy(a).addScaledVector(_ab, t).distanceToSquared(p);
  }
  function grueso(r, p) { let bi = 0, bd = Infinity; for (let i = 0; i < r.n - 1; i += 8) { const d = d2(r, i, p); if (d < bd) { bd = d; bi = i; } } return bi; }
  function cercano(r, p, h) {
    let i = TH.clamp(h | 0, 0, r.n - 2), d = d2(r, i, p);
    for (let k = 0; k < 4000; k++) {
      if (i + 1 <= r.n - 2) { const dn = d2(r, i + 1, p); if (dn < d) { i++; d = dn; continue; } }
      if (i - 1 >= 0) { const dp = d2(r, i - 1, p); if (dp < d) { i--; d = dp; continue; } }
      break;
    }
    return i;
  }

  function consulta(tubo, p, est, out) {
    out = out || { c: new V(), nOut: new V(), tan: new V() }; out.forma = out.forma || {};
    const r = tubo.ramales[0], ab = tubo.ab, AB = ab.cfg;
    let h = est.h[0]; if (h == null || h < 0) h = grueso(r, p);
    const i = cercano(r, p, h); est.h[0] = i;
    const a = r.pts[i]; _ab.subVectors(r.pts[i + 1], a); _ap.subVectors(p, a);
    const t = TH.clamp(_ap.dot(_ab) / _ab.lengthSq(), 0, 1);
    _c.copy(a).addScaledVector(_ab, t); _ap.subVectors(p, _c);
    out.c.copy(_c); out.tan.copy(r.tan[i]); out.lat = r.lat[i]; out.up = r.up[i];
    out.d = _ap.length(); out.rr = AB.radio_ruta_m; out.th = Math.atan2(_ap.dot(r.up[i]), _ap.dot(r.lat[i]));
    out.k = 0; out.i = i; out.t = t; out.s = (i + t) * tubo.ds;
    out.forma.a = out.forma.b = AB.radio_ruta_m; out.forma.nT = out.forma.nB = 2;

    let best = 99;
    out.nOut.set(0, -1, 0);
    if (ab.modo === "planeta" || ab.modo === "caverna") {
      const clSuelo = p.y - sueloY(ab, p.x, p.z);
      const eps = 2.5;
      const hx = sueloY(ab, p.x + eps, p.z) - sueloY(ab, p.x - eps, p.z);
      const hz = sueloY(ab, p.x, p.z + eps) - sueloY(ab, p.x, p.z - eps);
      best = clSuelo;
      out.nOut.set(hx / (2 * eps), -1, hz / (2 * eps)).normalize();

      if (ab.modo === "caverna") {
        const clTecho = techoY(ab, p.x, p.z) - p.y;
        if (clTecho < best) {
          best = clTecho;
          out.nOut.set(0, 1, 0); // empuja hacia abajo si toca la bóveda superior
        }
      }
    } else {
      for (const ast of ab.asteroides) {
        if (Math.abs(ast.s - out.s) > 28) continue;
        const dx = p.x - ast.p.x, dy = p.y - ast.p.y, dz = p.z - ast.p.z;
        const dd = Math.hypot(dx, dy, dz) || 1e-6, cl = dd - ast.r;
        if (cl < best) { best = cl; out.nOut.set(-dx / dd, -dy / dd, -dz / dd); }
      }
    }
    out.clear = best;
    return out;
  }

  const _rp = new V(), _rq = { c: new V(), nOut: new V(), tan: new V() };
  function rayo(tubo, o, dir, maxD, est) {
    const e = { h: est.h.slice() }; let d = 0;
    for (let k = 0; k < 220 && d < maxD; k++) {
      _rp.copy(o).addScaledVector(dir, d);
      const q = consulta(tubo, _rp, e, _rq);
      if (q.clear < 0) return d;
      d += Math.max(0.4, Math.min(4.5, q.clear * 0.8));
    }
    return maxD;
  }
  function punto(r, iF, out) {
    const i = TH.clamp(Math.floor(iF), 0, r.n - 2), f = TH.clamp(iF - i, 0, 1);
    return (out || new V()).copy(r.pts[i]).lerp(r.pts[i + 1], f);
  }

  // ---------------------------------------------------------------- CIELO REALISTA (2026/12/04)
  // Ruido 3D en GLSL (valor + fbm) compartido por el cielo, los planetas y el agujero negro.
  const GLSL_RUIDO = `
    float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { a += w * ruido(p); p = p * 2.03 + 11.7; w *= 0.5; } return a; }
  `;

  // Bóveda del cielo: degradado + halo del sol (dispersión atmosférica en los planetas). En el espacio profundo:
  // banda de la Vía Láctea con polvo oscuro y nebulosas tenues del color del mundo.
  function materialCielo(mu, AB, dSol) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uCenit: { value: new THREE.Color(AB.cielo_cenit) }, uHoriz: { value: new THREE.Color(AB.cielo_horizonte) },
        uNiebla: { value: new THREE.Color(mu.color_niebla) }, uSolCol: { value: new THREE.Color(AB.sol_color) },
        uSol: { value: dSol.clone() }, uEsp: { value: AB.modo === "espacio" ? 1 : 0 }, uCav: { value: AB.modo === "caverna" ? 1 : 0 },
        uNeb: { value: new THREE.Color(mu.color_guia) }
      },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: GLSL_RUIDO + `
        uniform vec3 uCenit, uHoriz, uNiebla, uSolCol, uSol, uNeb; uniform float uEsp, uCav; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir); float h = d.y, mu = max(dot(d, normalize(uSol)), 0.0);
          vec3 col;
          if (uEsp > 0.5) {
            col = mix(uCenit, uHoriz, 0.35 + 0.25 * d.y);
            // Vía Láctea: banda inclinada con brillo granular y vetas de polvo oscuro
            vec3 nB = normalize(vec3(0.35, 0.85, 0.4)); float db = dot(d, nB);
            float banda = exp(-db * db * 14.0), nucleo = exp(-db * db * 60.0);
            float g = fbm(d * 7.0), polvo = smoothstep(0.45, 0.75, fbm(d * 4.0 + 3.0));
            vec3 via = vec3(0.75, 0.78, 0.95) * banda * (0.10 + 0.22 * g) + vec3(1.0, 0.86, 0.7) * nucleo * 0.18 * g;
            col += via * (1.0 - 0.75 * polvo * banda);
            // nebulosas tenues del color del mundo
            float nb = smoothstep(0.52, 0.85, fbm(d * 2.2 + 7.0));
            col += mix(uNeb * 0.5, uHoriz * 2.5, 0.5 + 0.5 * fbm(d * 3.0)) * nb * 0.08;
          } else {
            float k = smoothstep(-0.02, 0.62, h);
            col = mix(uHoriz, uCenit, pow(k, 0.7));
            col = mix(col, uNiebla, smoothstep(0.06, -0.12, h));
            // dispersión: el horizonte se ilumina hacia el sol
            col += uSolCol * pow(mu, 4.0) * 0.22 * (1.0 - k * 0.6) * (1.0 - uCav);
          }
          // halo del sol (Mie) y disco brillante
          col += uSolCol * (pow(mu, 60.0) * 0.55 + pow(mu, 900.0) * 3.0) * (1.0 - uCav);
          gl_FragColor = vec4(col, 1.0);
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false
    });
  }

  // Textura de planeta gigante: bandas turbulentas con tormentas (o superficie rocosa si no hay anillos).
  function texturaPlaneta(AS, semilla) {
    const W = 512, H = 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d"), img = c.createImageData(W, H), d = img.data, base = new THREE.Color(AS.color), cc = new THREE.Color();
    const gas = AS.radio_factor > 0.12;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W * Math.PI * 2, v = y / H, px = Math.cos(u) * 2, pz = Math.sin(u) * 2;
      let k;
      if (gas) {
        const tur = fbm3(px * 1.5, v * 6, pz * 1.5, semilla, 5);
        k = 0.5 + 0.3 * Math.sin(v * 46 + tur * 2.6) + 0.2 * Math.sin(v * 13 + 1.3) + (tur - 0.5) * 0.35;
      } else {
        const n = fbm3(px * 2.2, v * 9, pz * 2.2, semilla, 6); k = 0.25 + n * 1.0;
        const cr = fbm3(px * 6, v * 24, pz * 6, semilla + 5, 3); if (cr > 0.66) k *= 0.75;
      }
      cc.copy(base).multiplyScalar(0.55 + 0.75 * k).offsetHSL((k - 0.5) * 0.03, 0, 0);
      const i = (y * W + x) * 4; d[i] = Math.min(255, cc.r * 255); d[i + 1] = Math.min(255, cc.g * 255); d[i + 2] = Math.min(255, cc.b * 255); d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; return tex;
  }
  // Planeta iluminado de verdad por el sol del mundo: día, noche, terminador suave y atmósfera en el borde.
  function materialPlaneta(AS, dSol, semilla) {
    return new THREE.ShaderMaterial({
      uniforms: { tMap: { value: texturaPlaneta(AS, semilla) }, uSol: { value: dSol.clone() }, uAtm: { value: new THREE.Color(AS.anillos || AS.color).lerp(new THREE.Color("#bfe6ff"), 0.4) } },
      vertexShader: `varying vec3 vN; varying vec3 vP; varying vec2 vUv;
        void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D tMap; uniform vec3 uSol, uAtm; varying vec3 vN; varying vec3 vP; varying vec2 vUv;
        void main(){
          vec3 n = normalize(vN), v = normalize(cameraPosition - vP), s = normalize(uSol);
          float l = dot(n, s), dia = smoothstep(-0.12, 0.35, l);
          vec3 base = texture2D(tMap, vUv).rgb;
          vec3 col = base * (0.05 + 0.9 * dia * (0.3 + 0.7 * max(l, 0.0)));
          float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          col += uAtm * fr * (0.15 + 0.9 * smoothstep(-0.3, 0.5, l));
          gl_FragColor = vec4(col, 1.0);
        }`,
      fog: false
    });
  }

  // Agujero negro realista (como las imágenes reales): sombra negra, anillo de fotones finísimo, disco de acreción casi
  // de canto que cruza por delante, y la parte trasera del disco doblada por la gravedad que se ve arriba y abajo de
  // la sombra. Un lado brilla más (efecto Doppler: el gas viene hacia nosotros) y el gas gira con turbulencia.
  function materialAgujero(AS) {
    const t0 = performance.now();
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uCal: { value: new THREE.Color(AS.disco_caliente || "#fff2d6") }, uFrio: { value: new THREE.Color(AS.disco_frio || "#ff7a26") } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: GLSL_RUIDO + `
        uniform float uT; uniform vec3 uCal, uFrio; varying vec2 vUv;
        const float RS = 0.2, RF = 0.232;
        // brillo del gas a radio r y ángulo a (gira más rápido por dentro)
        float gas(float r, float a){
          float giro = a - uT * 0.35 / pow(max(r, 0.2), 1.5);
          float n = fbm(vec3(r * 9.0, cos(giro) * 2.2, sin(giro) * 2.2));
          float perfil = smoothstep(0.26, 0.31, r) * (1.0 - smoothstep(0.55, 0.95, r)) * pow(0.31 / max(r, 0.31), 1.2);
          return perfil * (0.45 + 0.9 * n);
        }
        vec3 tinte(float b){ return mix(uFrio, uCal, clamp(b, 0.0, 1.0)); }
        void main(){
          vec2 p = vUv; float r = length(p);
          float inc = 0.12;                       // disco casi de canto
          vec3 col = vec3(0.0); float alfa = 0.0;
          // 1) disco principal (plano): coordenadas del disco
          vec2 q = vec2(p.x, p.y / inc); float rd = length(q), ad = atan(q.y, q.x);
          float dop = max(0.35, 1.0 - 0.6 * (q.x / max(rd, 0.01)));  // lado izquierdo viene hacia nosotros (más brillante)
          float bD = gas(rd, ad) * dop;
          bool delante = p.y < 0.0 || r > RS * 1.02; // la mitad trasera queda tapada por la sombra
          // 2) imagen secundaria: la parte trasera del disco, doblada sobre y bajo la sombra (anillo deformado)
          float ang = atan(p.y, p.x);
          float rl = r / (1.0 + 0.18 * abs(sin(ang)));
          float bL = 0.0;
          if (r > RF) { float rr = RS + (rl - RS) * 1.25; bL = gas(rr + 0.07, ang * 2.0) * (0.35 + 0.75 * abs(sin(ang))) * (1.0 + 0.5 * -cos(ang)) * smoothstep(RF, RF + 0.03, r); }
          // 3) anillo de fotones
          float anillo = exp(-pow((r - RF) / 0.007, 2.0)) * (0.9 + 0.6 * -p.x / max(r, 0.01));
          // sombra (horizonte de sucesos + región de captura): tapa el anillo y la imagen doblada
          float sombra = 1.0 - smoothstep(RS * 0.97, RF * 0.99, r);
          float bA = bL * 0.9 + anillo * 1.4;
          col = tinte(bA * 0.9) * bA * 1.6 * (1.0 - sombra);
          // el disco principal pasa por delante de la sombra (mitad cercana)
          if (delante) col += tinte(bD * 0.8) * bD * 2.0;
          // halo tenue de luz dispersada
          col += uFrio * 0.05 * exp(-r * 3.5);
          alfa = clamp(max(sombra, max(col.r, max(col.g, col.b))), 0.0, 1.0) * (1.0 - smoothstep(0.92, 1.0, r));
          gl_FragColor = vec4(col, alfa);
        }`,
      transparent: true, depthWrite: false, fog: false
    });
    mat.userData.t0 = t0;
    return mat;
  }

  function crearCieloPlanetario(mu, AB) {
    const cielo = new THREE.Group(), Rc = AB.camara_lejos_m * 0.9;
    const dSol = new V().fromArray(AB.sol_direccion).normalize();
    const cup = new THREE.Mesh(new THREE.SphereGeometry(Rc, 64, 32), materialCielo(mu, AB, dSol));
    cup.renderOrder = -3; cielo.add(cup);

    if (AB.estrellas) {
      // estrellas de distinto brillo y color (azules, blancas, amarillas, rojizas); unas pocas muy brillantes
      const capa = (nE, tam, sem, brillo) => {
        const rE = TH.rng(sem), pE = new Float32Array(nE * 3), cE = new Float32Array(nE * 3), cc = new THREE.Color();
        const tonos = ["#9fc3ff", "#ffffff", "#fff4e0", "#ffd9a0", "#ffb38a"];
        for (let i = 0; i < nE; i++) {
          const th = rE() * 6.28, ph = Math.acos(AB.modo === "espacio" ? (rE() * 2 - 1) : (rE() * 0.88 + 0.08)), rr = Rc * 0.86;
          pE[i * 3] = Math.sin(ph) * Math.cos(th) * rr; pE[i * 3 + 1] = Math.cos(ph) * rr; pE[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * rr;
          cc.set(tonos[Math.floor(rE() * tonos.length)]).multiplyScalar(brillo * (0.35 + 0.65 * rE() * rE()));
          cE[i * 3] = cc.r; cE[i * 3 + 1] = cc.g; cE[i * 3 + 2] = cc.b;
        }
        const gE = new THREE.BufferGeometry(); gE.setAttribute("position", new THREE.BufferAttribute(pE, 3)); gE.setAttribute("color", new THREE.BufferAttribute(cE, 3));
        const ptsE = new THREE.Points(gE, new THREE.PointsMaterial({ size: tam, vertexColors: true, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        ptsE.renderOrder = -2; cielo.add(ptsE);
      };
      capa(AB.modo === "espacio" ? 4200 : 2200, 2.0, 131, 1.0);
      capa(AB.modo === "espacio" ? 160 : 70, 4.6, 137, 1.3);
    }

    [AB.astro, AB.astro2].forEach((AS, ia) => {
      if (!AS) return;
      const dAst = new V().fromArray(AS.pos).normalize().multiplyScalar(Rc * 0.76);
      const rA = Rc * (AS.radio_factor || 0.18);
      const gAst = new THREE.Group(); gAst.position.copy(dAst); gAst.lookAt(0, 0, 0);
      if (AS.agujero_negro) {
        const mat = materialAgujero(AS);
        const plano = new THREE.Mesh(new THREE.PlaneGeometry(rA * 5.2, rA * 5.2), mat);
        plano.rotation.z = -0.18; plano.renderOrder = -1;
        plano.onBeforeRender = () => { mat.uniforms.uT.value = (performance.now() - mat.userData.t0) / 1000; };
        gAst.add(plano);
      } else {
        // luz que le llega al planeta: de lado (hacia donde está el sol) y un poco de frente, para verlo en fase gibosa
        const hacia = dAst.clone().normalize().negate(), lado = dSol.clone().addScaledVector(hacia, -dSol.dot(hacia));
        if (lado.lengthSq() < 1e-3) lado.set(0, 1, 0);
        const dirLuz = lado.normalize().multiplyScalar(0.8).addScaledVector(hacia, 0.6).normalize();
        const esf = new THREE.Mesh(new THREE.SphereGeometry(rA, 64, 40), materialPlaneta(AS, dirLuz, 3 + ia * 5));
        esf.rotation.set(0.35, 0.4, 0.2); esf.renderOrder = -1; gAst.add(esf);
        if (AS.anillos) {
          // anillos con divisiones (como Saturno): textura radial con huecos y transparencia
          const texA = TH.mkTex(512, 8, (c, w, h) => {
            const rr = TH.rng(41 + ia), col = new THREE.Color(AS.anillos);
            for (let x = 0; x < w; x++) {
              const u = x / w, hueco = (u > 0.62 && u < 0.67) || (u > 0.86 && u < 0.875) ? 0.08 : 1;
              const a = (0.25 + 0.6 * rr()) * hueco * Math.min(1, u * 6) * Math.min(1, (1 - u) * 5);
              const k = 0.7 + 0.5 * rr();
              c.fillStyle = `rgba(${col.r * 255 * k | 0},${col.g * 255 * k | 0},${col.b * 255 * k | 0},${a.toFixed(3)})`; c.fillRect(x, 0, 1, h);
            }
          });
          const gR = new THREE.RingGeometry(rA * 1.3, rA * 2.3, 128, 1), pR = gR.attributes.position, uvR = gR.attributes.uv, v3 = new V();
          for (let i = 0; i < pR.count; i++) { v3.fromBufferAttribute(pR, i); uvR.setXY(i, (v3.length() - rA * 1.3) / (rA * 1.0), 0.5); }
          const aro = new THREE.Mesh(gR, new THREE.MeshBasicMaterial({ map: texA, fog: false, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
          aro.rotation.x = 1.18; aro.rotation.y = 0.25; aro.renderOrder = -1; gAst.add(aro);
        }
      }
      cielo.add(gAst);
    });

    return { cielo, dSol };
  }

  // ---------------------------------------------------------------- ZONAS (2026/12/04)
  // Punto al costado del camino en el tramo [s0, s1]: lado al azar, a una distancia [d0, d1] del eje
  function puntoCostado(main, ds, rnd, s0, s1, d0, d1) {
    const s = s0 + rnd() * (s1 - s0), i = Math.max(0, Math.min(main.n - 1, Math.round(s / ds)));
    const lado = rnd() < 0.5 ? -1 : 1, d = d0 + rnd() * (d1 - d0);
    return { p: main.pts[i].clone().addScaledVector(main.lat[i], lado * d), i, s };
  }
  // Arco de roca natural: medio toro deformado con ruido, parado sobre el suelo y cruzando el camino
  function geoArco(R, r, sem) {
    const g = new THREE.TorusGeometry(R, r, 10, 40, Math.PI), p = g.attributes.position, v = new V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = fbm3(v.x * 0.12 + sem, v.y * 0.12, v.z * 0.12, sem, 4) - 0.5;
      v.multiplyScalar(1 + n * 0.08); v.z += n * r * 0.9;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  }

  // Planeta y caverna: pilares y arcos en la zona 3, cristales gigantes en la zona 4, peñascos en el cañón
  function decoradoZonasSuelo(tubo, grupo, ab, AB, mu, main, matRocaD, matCris, rnd) {
    const L4 = tubo.L / TH.Zonas.N, ds = tubo.ds, dummy = new THREE.Object3D(), cav = ab.modo === "caverna";
    const matArco = new THREE.MeshStandardMaterial({ color: AB.color_roca, roughness: 0.9, metalness: 0.05, bumpMap: texturaTerreno(), bumpScale: 0.6 });
    const y0 = (x, z) => sueloY(ab, x, z);

    // Zona 2: peñascos sueltos en el fondo del cañón
    const geoP = rocaGeo(41, { color: AB.color_roca, detalle: 3, crateres: 2 });
    const nP = Math.round(L4 / 14), imP = new THREE.InstancedMesh(geoP, matRocaD, nP); let kP = 0;
    for (let k = 0; k < nP; k++) {
      const q = puntoCostado(main, ds, rnd, L4, 2 * L4, 9, 30), y = y0(q.p.x, q.p.z); if (Math.abs(y) > 5000) continue;
      const sc = 1.5 + rnd() * 3.5; dummy.position.set(q.p.x, y + sc * 0.2, q.p.z); dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      dummy.scale.set(sc, sc * (0.6 + rnd() * 0.5), sc); dummy.updateMatrix(); imP.setMatrixAt(kP++, dummy.matrix);
    }
    imP.count = kP; imP.castShadow = imP.receiveShadow = true; grupo.add(imP);

    // Zona 3: bosque de pilares de roca altísimos y arcos naturales que cruzan por encima del camino
    const geoPil = rocaGeo(51, { color: AB.color_roca, detalle: 3, crateres: 1 });
    const nPil = Math.round(L4 / 9), imPil = new THREE.InstancedMesh(geoPil, matRocaD, nPil); let kPil = 0;
    for (let k = 0; k < nPil; k++) {
      const q = puntoCostado(main, ds, rnd, 2 * L4, 3 * L4, 16, 85), y = y0(q.p.x, q.p.z); if (Math.abs(y) > 5000) continue;
      const sc = 3 + rnd() * 5, alto = cav ? 5 + rnd() * 6 : 6 + rnd() * 12;
      dummy.position.set(q.p.x, y + sc * alto * 0.5, q.p.z); dummy.rotation.set((rnd() - 0.5) * 0.15, rnd() * 6.28, (rnd() - 0.5) * 0.15);
      dummy.scale.set(sc, sc * alto, sc); dummy.updateMatrix(); imPil.setMatrixAt(kPil++, dummy.matrix);
    }
    imPil.count = kPil; imPil.castShadow = imPil.receiveShadow = true; grupo.add(imPil);
    const nArcos = Math.max(3, Math.round(L4 / 110));
    for (let k = 0; k < nArcos; k++) {
      const s = 2 * L4 + (k + 0.5) * L4 / nArcos, i = Math.min(main.n - 2, Math.round(s / ds)), c = main.pts[i];
      const y = y0(c.x, c.z); if (Math.abs(y) > 5000) continue;
      const R = (cav ? 24 : 30) + rnd() * 8, m = new THREE.Mesh(geoArco(R, 3 + rnd() * 1.6, k + 3), matArco);
      m.position.set(c.x, y - 2, c.z);
      m.lookAt(c.x + main.tan[i].x, y - 2, c.z + main.tan[i].z); // el plano del arco queda de frente al camino
      m.castShadow = m.receiveShadow = true; grupo.add(m);
    }

    // Zona 4: agujas minerales orgánicas (roca suavizada con brillo mineral sutil, sin pirámides facetadas)
    const geoMin = rocaGeo(61, { color: AB.color_roca, detalle: 3, crateres: 2 });
    const nC = Math.round(L4 / 12), imC = new THREE.InstancedMesh(geoMin, matCris, nC); let kC = 0;
    for (let k = 0; k < nC; k++) {
      const q = puntoCostado(main, ds, rnd, 3 * L4, 4 * L4 - 40, 14, 72), y = y0(q.p.x, q.p.z); if (Math.abs(y) > 5000) continue;
      const sc = 1.6 + rnd() * 3.0, alto = 2.0 + rnd() * 3.4;
      dummy.position.set(q.p.x, y + sc * alto * 0.32, q.p.z); dummy.rotation.set((rnd() - 0.5) * 0.35, rnd() * 6.28, (rnd() - 0.5) * 0.35);
      dummy.scale.set(sc, sc * alto, sc); dummy.updateMatrix(); imC.setMatrixAt(kC++, dummy.matrix);
    }
    imC.count = kC; imC.castShadow = imC.receiveShadow = true; grupo.add(imC);
  }

  // Espacio, zona 3: cementerio de naves (cascos partidos, anillos rotos, vigas y luces de emergencia que parpadean)
  function restosDeNaves(tubo, grupo, main, mu) {
    const L4 = tubo.L / TH.Zonas.N, ds = tubo.ds, rnd = TH.rng((tubo.semilla || 1) * 31 + 3);
    const metal = new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: 0.55, metalness: 0.75, flatShading: true });
    const metalO = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.7, metalness: 0.6, flatShading: true });
    const luz = new THREE.MeshBasicMaterial({ color: 0xff3d3d });
    const n = Math.round(L4 / 22);
    for (let k = 0; k < n; k++) {
      const q = puntoCostado(main, ds, rnd, 2 * L4, 3 * L4, 16, 70), g = new THREE.Group();
      const tipo = (rnd() * 3) | 0, esc = 2 + rnd() * 5;
      if (tipo === 0) {        // casco partido: cilindro abierto con costillas
        const c = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.15, 4, 10, 1, true, 0, Math.PI * (1.1 + rnd() * 0.6)), metal);
        c.material.side = THREE.DoubleSide; g.add(c);
        for (let j = -1; j <= 1; j++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 4, 12, Math.PI * 1.3), metalO); r.rotation.x = Math.PI / 2; r.position.y = j * 1.4; g.add(r); }
      } else if (tipo === 1) { // anillo de estación roto
        g.add(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 6, 20, Math.PI * (0.9 + rnd() * 0.8)), metal));
        for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.2), metalO); b.rotation.z = j * 0.8; b.position.set(Math.cos(j * 0.8) * 1.1, Math.sin(j * 0.8) * 1.1, 0); g.add(b); }
      } else {                 // vigas y placas sueltas
        for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.25 + rnd() * 1.6, 0.2 + rnd() * 0.3, 1 + rnd() * 3), j % 2 ? metal : metalO); b.position.set((rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2); b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); g.add(b); }
      }
      const lz = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), luz); lz.position.set(0.9, 0.5, 0); g.add(lz);
      const brillo = TH.glow("#ff3d3d", 1.1); brillo.material.opacity = 0.7; lz.add(brillo);
      const fase = rnd() * 6.28; lz.onBeforeRender = () => { lz.visible = Math.sin(performance.now() / 260 + fase) > -0.2; };
      g.position.copy(q.p).addScaledVector(main.up[q.i], (rnd() - 0.5) * 30);
      g.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); g.scale.setScalar(esc);
      grupo.add(g);
    }
  }

  // ---------------------------------------------------------------- DETALLE DE MUNDOS (2026/11/29)
  // Rocas y asteroides con forma orgánica: esfera subdividida, deformada con ruido fractal, cráteres con borde y
  // color por vértice (grietas oscuras, crestas claras). Superficie suave (no facetada) y varias variantes.
  const hashR = (x, y, z, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453; return v - Math.floor(v); };
  function ruido3(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, k) => a + (b - a) * k;
    const h = (i, j, k) => hashR(xi + i, yi + j, zi + k, s);
    return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
  }
  function fbm3(x, y, z, s, oct) { let a = 0, f = 1, amp = 0.5; for (let i = 0; i < oct; i++) { a += amp * ruido3(x * f, y * f, z * f, s + i * 7); f *= 2.03; amp *= 0.5; } return a; }

  function rocaGeo(semilla, o) {
    o = o || {};
    const base = new THREE.IcosahedronGeometry(1, o.detalle || 4), pa = base.attributes.position;
    // unir vértices repetidos para que la superficie quede suave
    const mapa = new Map(), pos = [], idx = [];
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
      let j = mapa.get(k); if (j === undefined) { j = pos.length / 3; mapa.set(k, j); pos.push(x, y, z); }
      idx.push(j);
    }
    const rnd = TH.rng(semilla * 97 + 13), cr = [];
    for (let i = 0; i < (o.crateres ?? 7); i++) {
      const d = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
      cr.push({ d, r: 0.14 + rnd() * 0.34, h: 0.09 + rnd() * 0.1 });
    }
    const esc = new THREE.Vector3(0.75 + rnd() * 0.5, 0.6 + rnd() * 0.45, 0.8 + rnd() * 0.5);
    const n = pos.length / 3, col = new Float32Array(n * 3), cB = new THREE.Color(o.color || "#5a5f6a"), cc = new THREE.Color(), p = new THREE.Vector3();
    const cHz = cB.clone().offsetHSL(0.04, 0.1, -0.12);
    const alt = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      let r = 1 + 0.5 * (fbm3(p.x * 1.4 + semilla, p.y * 1.4, p.z * 1.4, semilla, 5) - 0.5) + 0.13 * (fbm3(p.x * 5, p.y * 5, p.z * 5, semilla + 3, 4) - 0.5)
        - 0.05 * Math.abs(ruido3(p.x * 9, p.y * 9, p.z * 9, semilla + 5) - 0.5);
      for (const c of cr) {
        const ang = Math.acos(TH.clamp(p.dot(c.d), -1, 1)) / c.r;
        if (ang < 1.35) r += ang < 1 ? -c.h * (1 - ang * ang) : c.h * 0.6 * Math.sin((ang - 1) / 0.35 * Math.PI);
      }
      alt[i] = r;
      pos[i * 3] = p.x * r * esc.x; pos[i * 3 + 1] = p.y * r * esc.y; pos[i * 3 + 2] = p.z * r * esc.z;
    }
    for (let i = 0; i < n; i++) {
      // hondonadas oscuras, crestas claras y manchas de otro mineral
      const k = TH.clamp((alt[i] - 0.78) / 0.5, 0, 1), px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
      const mancha = fbm3(px * 2.2, py * 2.2, pz * 2.2, semilla + 8, 3);
      cc.copy(cB).multiplyScalar(0.28 + 1.05 * k * k);
      if (mancha > 0.55) cc.lerp(cHz, TH.clamp((mancha - 0.55) * 4, 0, 0.6));
      cc.offsetHSL(0, 0, (hashR(i, 1, 2, semilla) - 0.5) * 0.04);
      col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }

  // Textura de terreno: ruido fractal con estratos y grietas; sirve de color y de relieve (bumpMap).
  let texTerreno = null;
  function texturaTerreno() {
    if (texTerreno) return texTerreno;
    const N = 512, cv = document.createElement("canvas"); cv.width = cv.height = N;
    const c = cv.getContext("2d"), img = c.createImageData(N, N), d = img.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * 8, v = y / N * 8;
      // ruido que se repite sin costuras (mezcla de 4 muestras desplazadas)
      const f = (uu, vv) => fbm3(uu, vv, 0.5, 5, 6);
      const tx = x / N, ty = y / N;
      let h = f(u, v) * (1 - tx) * (1 - ty) + f(u - 8, v) * tx * (1 - ty) + f(u, v - 8) * (1 - tx) * ty + f(u - 8, v - 8) * tx * ty;
      const estr = 0.5 + 0.5 * Math.sin((v + h * 3) * 2.4);
      let g = 0.55 + 0.75 * (h - 0.5) + 0.08 * (estr - 0.5);
      g = TH.clamp(g, 0, 1) * 255 | 0;
      const k = (y * N + x) * 4; d[k] = d[k + 1] = d[k + 2] = g; d[k + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
    texTerreno = tex; return tex;
  }

  function construirMallas(tubo, scene) {
    const mu = tubo.mundo, AB = mu.abierto, ab = tubo.ab, main = tubo.ramales[0], grupo = new THREE.Group();
    const { cielo, dSol } = crearCieloPlanetario(mu, AB);
    tubo.cielo = cielo; tubo.dirSol = dSol; grupo.add(cielo);

    if (ab.modo === "planeta" || ab.modo === "caverna") {
      const S = ab.suelo, nV = S.nx * S.nz;
      const texS = texturaTerreno();

      const armarSuperficie = (arrY, invertir) => {
        const pos = new Float32Array(nV * 3), col = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = [];
        const cB = new THREE.Color(AB.color_suelo), cM = new THREE.Color(AB.color_suelo_medio || AB.color_suelo), cA = new THREE.Color(AB.color_suelo_alto), cc = new THREE.Color();
        const cRocaZ = new THREE.Color(AB.color_roca), cCrisZ = new THREE.Color(AB.color_cristal), cGuiaZ = new THREE.Color(mu.color_guia);
        for (let iz = 0; iz < S.nz; iz++) for (let ix = 0; ix < S.nx; ix++) {
          const k = iz * S.nx + ix, x = S.x0 + ix * S.st, z = S.z0 + iz * S.st;
          pos[k * 3] = x; pos[k * 3 + 1] = arrY[k]; pos[k * 3 + 2] = z;
          const alt = S.alto[k];
          if (alt < 0.45) cc.copy(cB).lerp(cM, alt / 0.45); else cc.copy(cM).lerp(cA, (alt - 0.45) / 0.55);
          cc.offsetHSL(0, 0, (S.det[k] - 0.5) * 0.08);
          if (S.zs) {   // tinte por zona: roca oscura en el cañón, reflejos de cristal en la zona 3, brasas al final
            const sz = S.zs[k];
            cc.lerp(cRocaZ, 0.35 * TH.Zonas.peso(sz, tubo.L, 1, 90)).lerp(cCrisZ, 0.16 * TH.Zonas.peso(sz, tubo.L, 2, 90)).lerp(cGuiaZ, 0.12 * TH.Zonas.peso(sz, tubo.L, 3, 90));
          }
          col[k * 3] = cc.r; col[k * 3 + 1] = cc.g; col[k * 3 + 2] = cc.b;
          uv[k * 2] = x / 38; uv[k * 2 + 1] = z / 38;
          if (ix < S.nx - 1 && iz < S.nz - 1) {
            const a = k, b = k + 1, c = k + S.nx, d = k + S.nx + 1;
            if (invertir) idx.push(a, d, c, a, b, d);
            else idx.push(a, c, d, a, d, b);
          }
        }
        const gS = new THREE.BufferGeometry();
        gS.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        gS.setAttribute("color", new THREE.BufferAttribute(col, 3));
        gS.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        gS.setIndex(idx); gS.computeVertexNormals(); gS.computeBoundingSphere();
        return new THREE.Mesh(gS, new THREE.MeshStandardMaterial({ map: texS, bumpMap: texS, bumpScale: 0.45, vertexColors: true, roughness: 0.92, metalness: 0.05 }));
      };

      const mSuelo = armarSuperficie(S.hs, false);
      mSuelo.receiveShadow = true; grupo.add(mSuelo);

      // Si es Caverna Abisal, construimos la bóveda de roca subterránea gigante y estalactitas colgantes + cristales abisales
      if (ab.modo === "caverna" && S.ht) {
        const mBoveda = armarSuperficie(S.ht, true);
        grupo.add(mBoveda);
      }

      const T = AB.terreno, rnD = TH.rng((tubo.semilla || 1) * 13 + 7), dummy = new THREE.Object3D();
      const poblar = (cant, geo, mat, syMin, syMax, sMin, sMax, enTecho) => {
        if (!cant) return;
        const im = new THREE.InstancedMesh(geo, mat, cant); im.castShadow = !enTecho; im.receiveShadow = true;
        let puestos = 0, intentos = 0;
        while (puestos < cant && intentos < cant * 5) {
          intentos++;
          const x = S.x0 + 30 + rnD() * (S.x1 - S.x0 - 60), z = S.z0 + 30 + rnD() * (S.z1 - S.z0 - 60);
          let cerca = false;
          if (!enTecho) {
            for (let i = 0; i < main.n; i += 8) { const dx = x - main.pts[i].x, dz = z - main.pts[i].z; if (dx * dx + dz * dz < 140) { cerca = true; break; } }
          }
          if (cerca) continue;
          const y = enTecho ? techoY(ab, x, z) : sueloY(ab, x, z);
          if (Math.abs(y) > 5000) continue;
          const sc = sMin + rnD() * (sMax - sMin);
          const sy = sc * (syMin + rnD() * (syMax - syMin));
          dummy.position.set(x, enTecho ? y - sy * 0.42 : y - sc * 0.1, z);
          dummy.rotation.set(enTecho ? Math.PI : (rnD() - 0.5) * 0.3, rnD() * 6.28, (rnD() - 0.5) * 0.25);
          dummy.scale.set(sc * 0.85, sy, sc * 0.85);
          dummy.updateMatrix(); im.setMatrixAt(puestos++, dummy.matrix);
        }
        im.count = puestos; grupo.add(im);
      };

      const matRocaD = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, metalness: 0.04, bumpMap: texturaTerreno(), bumpScale: 0.35 });
      const matCris = new THREE.MeshStandardMaterial({
        color: 0xffffff, vertexColors: true, emissive: AB.color_cristal, emissiveIntensity: ab.modo === "caverna" ? 0.38 : 0.22,
        roughness: 0.52, metalness: 0.25, bumpMap: texturaTerreno(), bumpScale: 0.3
      });
      const fL = escalaLargo(tubo), nRocas = Math.round((T.rocas_cantidad || 0) * fL);
      for (let v = 0; v < 4; v++) poblar(Math.round(nRocas / 4), rocaGeo(v + 1, { color: AB.color_roca, detalle: 3, crateres: 3 }), matRocaD, 0.5, 1.3, 1.0, 5.0, false);
      // formaciones minerales orgánicas en cavernas (sin pirámides ni conos facetados)
      if (ab.modo === "caverna") poblar(Math.round((T.cristales_cantidad || 0) * fL * 0.65), rocaGeo(71, { color: AB.color_roca, detalle: 3, crateres: 2 }), matCris, 1.6, 3.6, 1.2, 3.0, false);

      decoradoZonasSuelo(tubo, grupo, ab, AB, mu, main, matRocaD, matCris, rnD);

      if (ab.modo === "caverna") {
        // Estalactitas orgánicas colgando de la bóveda subterránea y formaciones minerales suaves en el techo
        poblar(Math.round((T.estalactitas_cantidad || 220) * fL * 0.75), rocaGeo(73, { color: AB.color_roca, detalle: 3, crateres: 2 }), matRocaD, 1.8, 4.6, 1.4, 3.4, true);
        poblar(65, rocaGeo(79, { color: AB.color_roca, detalle: 3, crateres: 1 }), matCris, 1.4, 2.8, 1.1, 2.2, true);
      }
    } else {
      // Espacio profundo: asteroides colisionables + nube de asteroides lejanos en 360°
      const matAst = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.12, bumpMap: texturaTerreno(), bumpScale: 0.25 });
      const variantes = [];
      for (let v = 0; v < 6; v++) variantes.push(rocaGeo(v + 11, { color: AB.color_roca || "#4a5160", detalle: 4, crateres: 6 + v }));
      const geoAst = variantes[0];

      // Zona 4: hielo profundo (asteroides claros que brillan un poco con el color del cristal del mundo)
      const matHielo = new THREE.MeshStandardMaterial({ color: 0xcfe9ff, vertexColors: true, roughness: 0.35, metalness: 0.2, emissive: AB.color_cristal || "#7ad9ff", emissiveIntensity: 0.18, bumpMap: texturaTerreno(), bumpScale: 0.2 });
      ab.asteroides.forEach((a, ia) => {
        const hielo = TH.Zonas.peso(a.s, tubo.L, 3, 40) > 0.5;
        const m = new THREE.Mesh(variantes[ia % variantes.length], hielo ? matHielo : matAst); m.castShadow = m.receiveShadow = false;
        m.position.copy(a.p); m.rotation.set(a.rot.x, a.rot.y, a.rot.z); m.scale.setScalar(a.r);
        grupo.add(m);
      });

      const nF = AB.asteroides_fondo || 520, geoF = rocaGeo(31, { color: AB.color_roca || "#4a5160", detalle: 2, crateres: 4 });
      const imF = new THREE.InstancedMesh(geoF, matAst, nF);
      const rnF = TH.rng((tubo.semilla || 1) * 19 + 5), dummy = new THREE.Object3D();
      for (let k = 0; k < nF; k++) {
        const i = (rnF() * (main.n - 1)) | 0, ang = rnF() * 6.28, dist = 34 + rnF() * 230, sc = 1.5 + Math.pow(rnF(), 2) * 16;
        const p = main.pts[i].clone().addScaledVector(main.lat[i], Math.cos(ang) * dist).addScaledVector(main.up[i], Math.sin(ang) * dist);
        dummy.position.copy(p); dummy.rotation.set(rnF() * 6, rnF() * 6, rnF() * 6);
        dummy.scale.set(sc, sc * (0.65 + rnF() * 0.6), sc);
        dummy.updateMatrix(); imF.setMatrixAt(k, dummy.matrix);
      }
      grupo.add(imF);
      restosDeNaves(tubo, grupo, main, mu);
    }

    // Balizas de vector de navegación discretas (4 esquinas finas en lugar de aros redondos gigantes) + Portal Hiperespacial final
    const matBal = new THREE.MeshBasicMaterial({ color: mu.color_guia, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false });
    const gBarra = new THREE.BoxGeometry(1.1, 0.08, 0.08);
    const cada = Math.max(2, Math.round(AB.anillo_ruta_cada_m / tubo.ds)), iM = main.n - 1 - Math.round(tubo.cfg.meta_antes_del_final_m / tubo.ds);
    for (let i = cada; i < iM - cada / 2; i += cada) {
      const marco = new THREE.Group();
      marco.position.copy(main.pts[i]); marco.lookAt(_c.copy(main.pts[i]).add(main.tan[i]));
      [-1, 1].forEach(sx => [-1, 1].forEach(sy => {
        const b1 = new THREE.Mesh(gBarra, matBal);
        b1.position.set(sx * AB.radio_ruta_m * 1.15, sy * AB.radio_ruta_m * 0.72, 0);
        b1.rotation.z = sx * sy * 0.55;
        marco.add(b1);
      }));
      grupo.add(marco);
    }

    // Portal hexagonal tecnológico de salida del sector
    const matMeta = new THREE.MeshBasicMaterial({ color: 0xff3d71 });
    const aroMeta = new THREE.Mesh(new THREE.TorusGeometry(AB.radio_ruta_m * 1.1, 0.22, 8, 6), matMeta);
    aroMeta.position.copy(main.pts[iM]); aroMeta.lookAt(_c.copy(main.pts[iM]).add(main.tan[iM])); grupo.add(aroMeta);
    const g = TH.glow(mu.color_guia, AB.radio_ruta_m * 4.2); g.position.copy(main.pts[iM]); grupo.add(g);
    tubo.portalMat = matMeta; tubo.portalGlow = g;

    scene.add(grupo); tubo.grupo = grupo;
    return grupo;
  }

  return { generar, consulta, rayo, punto, construirMallas };
})();
