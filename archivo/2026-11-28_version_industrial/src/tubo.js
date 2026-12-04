// Tubo procedural y mundos abiertos: secciones superelípticas, costillas 3D, conductos laterales, lámina de agua
// reflectante, ramales de Ruta Crítica y mundos exteriores con terreno natural y rocas/matorrales instanciados.
TH.Tubo = (function () {
  const V = THREE.Vector3, D = TH.D;

  function rPolar(a, b, nT, nB, th) {
    const c = Math.abs(Math.cos(th)), s = Math.sin(th), n = s >= 0 ? nT : nB;
    return Math.pow(Math.pow(c / a, n) + Math.pow(Math.abs(s) / b, n), -1 / n);
  }
  function nPolar(a, b, nT, nB, th, out) {
    const e = 0.01, R = rPolar(a, b, nT, nB, th), dR = (rPolar(a, b, nT, nB, th + e) - rPolar(a, b, nT, nB, th - e)) / (2 * e);
    const c = Math.cos(th), s = Math.sin(th); let nx = R * c + dR * s, ny = R * s - dR * c; const l = Math.hypot(nx, ny) || 1;
    out[0] = nx / l; out[1] = ny / l; out[2] = R; return out;
  }
  function seccion(r, iF, out) {
    const i = TH.clamp(Math.floor(iF), 0, r.n - 2), f = TH.clamp(iF - i, 0, 1);
    out = out || {};
    out.a = TH.lerp(r.a[i], r.a[i + 1], f); out.b = TH.lerp(r.b[i], r.b[i + 1], f);
    out.nT = TH.lerp(r.nT[i], r.nT[i + 1], f); out.nB = TH.lerp(r.nB[i], r.nB[i + 1], f);
    return out;
  }
  function marcos(r) {
    const n = r.pts.length; r.tan = []; r.lat = []; r.up = [];
    for (let i = 0; i < n; i++) {
      const t = r.pts[Math.min(n - 1, i + 1)].clone().sub(r.pts[Math.max(0, i - 1)]).normalize();
      const l = new V().crossVectors(t, new V(0, 1, 0)).normalize();
      r.tan.push(t); r.lat.push(l); r.up.push(new V().crossVectors(l, t).normalize());
    }
    r.n = n;
  }
  function suavizar(arr, w) {
    if (w < 1) return arr;
    const n = arr.length, pre = [0]; for (let i = 0; i < n; i++) pre.push(pre[i] + arr[i]);
    return arr.map((_, i) => { const a = Math.max(0, i - w), b = Math.min(n - 1, i + w); return (pre[b + 1] - pre[a]) / (b - a + 1); });
  }

  function generar(cfg, semilla, mundo) {
    const AB = mundo.abierto, maxBif = AB ? 0 : cfg.max_bifurcaciones, cabF = AB ? AB.cabeceo_factor : 1;
    const rnd = TH.rng(semilla), ds = cfg.paso_muestreo_m, L = cfg.largo_total_m, R0 = cfg.radio_base_m, tr = cfg.tramos;
    const tipos = Object.keys(tr), tramos = [{ tipo: "recto", largo: cfg.inicio_recto_m, s0: 0 }];
    let s = cfg.inicio_recto_m, nBif = 0, prev = "recto", yawPlan = 0;
    const fin = L - cfg.final_recto_m;
    while (s < fin - 20) {
      let tot = 0;
      const pesos = tipos.map(k => {
        let w = tr[k].peso;
        if (k === prev && k !== "curva") w *= 0.2;
        if (k === "bifurcacion" && (nBif >= maxBif || s < 85)) w = 0;
        tot += w; return w;
      });
      let x = rnd() * tot, k = 0; while (k < tipos.length - 1 && x > pesos[k]) { x -= pesos[k]; k++; }
      const tipo = tipos[k], c = tr[tipo], largo = Math.min(TH.rango(rnd, c.largo_m), fin - s);
      if (largo < 15) break;
      const t = { tipo, largo, s0: s };
      if (tipo === "curva") {
        let dy = TH.rango(rnd, c.giro_horizontal_grados) * D * (rnd() < 0.5 ? -1 : 1);
        const lim = cfg.rumbo_max_grados * D;
        if (Math.abs(yawPlan + dy) > lim) dy = -dy;
        if (Math.abs(yawPlan + dy) > lim) dy = Math.sign(dy) * Math.max(0, lim - Math.abs(yawPlan));
        yawPlan += dy; t.dYaw = dy; t.pitch = TH.rango(rnd, c.cabeceo_grados) * D * cabF;
      }
      if (tipo === "estrechamiento" || tipo === "camara") t.rf = TH.rango(rnd, c.radio_factor);
      if (tipo === "bifurcacion") { t.lado = rnd() < 0.5 ? -1 : 1; nBif++; }
      tramos.push(t); s += largo; prev = tipo;
    }
    tramos.push({ tipo: "recto", largo: L - s, s0: s });

    const n = Math.round(L / ds) + 1, pts = [], esc = [], enBif = new Array(n).fill(false);
    const p = new V(), dv = new V();
    let yaw = 0, pitch = 0, ti = 0;
    for (let i = 0; i < n; i++) {
      const si = i * ds;
      while (ti < tramos.length - 1 && si >= tramos[ti].s0 + tramos[ti].largo) ti++;
      const t = tramos[ti], u = TH.clamp((si - t.s0) / Math.max(t.largo, 1), 0, 1);
      let k = 1;
      if (t.tipo === "curva") { yaw += t.dYaw * (Math.PI / 2) * Math.sin(Math.PI * u) * ds / t.largo; pitch += (t.pitch - pitch) * Math.min(1, ds / 15); }
      else pitch += (0 - pitch) * Math.min(1, ds / (t.tipo === "bifurcacion" ? 8 : 25));
      if (t.rf) k = TH.lerp(1, t.rf, TH.sstep(0, 0.25, u) * (1 - TH.sstep(0.75, 1, u)));
      if (t.tipo === "bifurcacion") enBif[i] = true;
      pts.push(p.clone()); esc.push(k);
      p.addScaledVector(TH.dir(yaw, pitch, dv), ds);
    }

    const F = CONFIG.formas_seccion, nomF = Object.keys(mundo.formas), totF = nomF.reduce((a, k) => a + mundo.formas[k], 0);
    const rawA = [], rawB = [], rawT = [], rawN = [], trans = Math.round(mundo.transicion_forma_m / ds);
    let forma = nomF[0], prox = 0;
    const margenBif = mundo.transicion_forma_m + 4, cercaBif = i => {
      for (let d = -margenBif; d <= margenBif; d += 2) { const j = i + Math.round(d / ds); if (j >= 0 && j < n && enBif[j]) return true; }
      return false;
    };
    for (let i = 0; i < n; i++) {
      if (i * ds >= prox) {
        let x = rnd() * totF, k = 0; while (k < nomF.length - 1 && x > mundo.formas[nomF[k]]) { x -= mundo.formas[nomF[k]]; k++; }
        if (nomF[k] === forma && nomF.length > 1) k = (k + 1 + Math.floor(rnd() * (nomF.length - 1))) % nomF.length;
        forma = nomF[k]; prox = i * ds + TH.rango(rnd, mundo.largo_forma_m);
      }
      const f = cercaBif(i) ? F.circulo : F[forma];
      rawA.push(f.ancho_factor); rawB.push(f.alto_factor); rawT.push(f.n_arriba); rawN.push(f.n_abajo);
    }
    const sA = suavizar(rawA, trans), sB = suavizar(rawB, trans), sT = suavizar(rawT, trans), sN = suavizar(rawN, trans);
    const a = [], b = [], rad = [];
    for (let i = 0; i < n; i++) {
      a.push(TH.clamp(R0 * esc[i] * sA[i], cfg.radio_min_m, cfg.radio_max_m));
      b.push(TH.clamp(R0 * esc[i] * sB[i], cfg.radio_min_m, cfg.radio_max_m));
      rad.push(Math.min(a[i], b[i]));
    }
    const main = { pts, rad, a, b, nT: sT, nB: sN, tipo: "principal", i0: 0, solapa: new Array(n).fill(false) }; marcos(main);

    const ramales = [main], bifs = [];
    tramos.filter(t => t.tipo === "bifurcacion").forEach(t => {
      const c = tr.bifurcacion, i0 = Math.round(t.s0 / ds), i1 = Math.min(n - 1, Math.round((t.s0 + t.largo) / ds));
      const P = [], Rr = [], sol = [];
      for (let i = i0; i <= i1; i++) {
        const u = (i - i0) / (i1 - i0), rm = main.rad[i], rb = rm * c.radio_ramal_factor, Dd = Math.max(main.a[i], rm) + rb + c.separacion_extra_m;
        const off = Dd * TH.sstep(0, 0.3, u) * (1 - TH.sstep(0.7, 1, u));
        P.push(main.pts[i].clone().addScaledVector(main.lat[i], t.lado * off)); Rr.push(rb);
        const s_ = off < rm + rb + 0.6; sol.push(s_); if (s_) main.solapa[i] = true;
      }
      const br = { pts: P, rad: Rr, a: Rr, b: Rr, nT: Rr.map(() => 2), nB: Rr.map(() => 2), tipo: "ramal", critico: true, i0, i1, lado: t.lado, solapa: sol };
      marcos(br);
      ramales.push(br); bifs.push({ s0: i0 * ds, s1: i1 * ds, lado: t.lado, k: ramales.length - 1 });
    });
    const tubo = { cfg, mundo, ds, L, R0, ramales, bifs, tramos, mallas: [] };
    if (AB) prepararAbierto(tubo, semilla);
    return tubo;
  }

  // ---------------- Mundo abierto ----------------
  function prepararAbierto(tubo, semilla) {
    const AB = tubo.mundo.abierto, main = tubo.ramales[0], n = main.n, ds = tubo.ds, T = AB.terreno;
    for (let i = 0; i < n; i++) { main.a[i] = main.b[i] = main.rad[i] = AB.radio_ruta_m; main.nT[i] = main.nB[i] = 2; }
    const off = AB.radio_tubo_m + AB.altura_ruta_sobre_tubo_m;
    const ab = tubo.ab = { cfg: AB, off, Rp: AB.radio_tubo_m };
    ab.tuberia = main.pts.map((p, i) => p.clone().addScaledVector(main.up[i], -off));

    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    main.pts.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
    x0 -= T.margen_m; x1 += T.margen_m; z0 -= T.margen_m; z1 += T.margen_m;
    const st = T.paso_m, nx = Math.ceil((x1 - x0) / st) + 1, nz = Math.ceil((z1 - z0) / st) + 1;
    const hs = new Float32Array(nx * nz), alto = new Float32Array(nx * nz), det = new Float32Array(nx * nz), muestras = [];
    for (let i = 0; i < n; i += Math.max(1, Math.round(4 / ds))) muestras.push({ x: main.pts[i].x, z: main.pts[i].z, y: ab.tuberia[i].y - AB.radio_tubo_m - AB.altura_soportes_m });
    const rn = TH.rng(semilla * 3 + 11), ondas = [];
    for (let k = 0; k < 6; k++) { const a = rn() * 6.28, f = (1 + k * 0.85) / T.escala_colinas_m * 2 * Math.PI; ondas.push({ kx: Math.cos(a) * f, kz: Math.sin(a) * f, ph: rn() * 6.28, w: 1 / (1 + k * 0.75) }); }
    const wTot = ondas.reduce((a, o) => a + o.w, 0), s2 = 2 * T.suavizado_m * T.suavizado_m;
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const x = x0 + ix * st, z = z0 + iz * st;
      let sw = 0, sy = 0, dm = 1e18, yn = 0;
      for (const m of muestras) {
        const dx = x - m.x, dz = z - m.z, d2 = dx * dx + dz * dz;
        if (d2 < dm) { dm = d2; yn = m.y; }
        if (d2 < 9 * s2) { const w = Math.exp(-d2 / s2); sw += w; sy += w * m.y; }
      }
      const dmin = Math.sqrt(dm); let y = sw > 1e-6 ? sy / sw : yn;
      if (dmin < 12) y = Math.min(y, yn);
      let ru = 0; for (const o of ondas) ru += o.w * (0.5 + 0.5 * Math.sin(o.kx * x + o.kz * z + o.ph)); ru /= wTot;
      const micro = 0.5 + 0.5 * Math.sin(x * 0.13 + z * 0.09) * Math.cos(x * 0.07 - z * 0.15);
      const f = TH.sstep(T.inicio_colinas_m, T.fin_colinas_m, dmin);
      const idx = iz * nx + ix;
      hs[idx] = y + T.colinas_m * f * TH.sstep(0.15, 0.95, ru) + 0.9 * (micro - 0.5);
      alto[idx] = f * ru; det[idx] = micro;
    }
    ab.suelo = { x0, z0, x1, z1, st, nx, nz, hs, alto, det };
    ab.cols = [];
    for (let s = AB.soporte_cada_m; s < tubo.L; s += AB.soporte_cada_m) {
      const i = Math.round(s / ds), pc = ab.tuberia[i], la = main.lat[i], top = pc.y - AB.radio_tubo_m * 0.6;
      ab.cols.push([-1, 1].map(sg => {
        const x = pc.x + la.x * sg * AB.separacion_soportes_m, z = pc.z + la.z * sg * AB.separacion_soportes_m;
        return { x, z, top, bot: sueloY(ab, x, z) - 0.6, i };
      }));
    }
  }

  function sueloY(ab, x, z) {
    const S = ab.suelo, fx = (x - S.x0) / S.st, fz = (z - S.z0) / S.st;
    if (fx < 0 || fz < 0 || fx >= S.nx - 1 || fz >= S.nz - 1) return -1e4;
    const ix = fx | 0, iz = fz | 0, u = fx - ix, v = fz - iz, k = iz * S.nx + ix, h = S.hs, nx = S.nx;
    return u > v ? h[k] + u * (h[k + 1] - h[k]) + v * (h[k + nx + 1] - h[k + 1]) : h[k] + v * (h[k + nx] - h[k]) + u * (h[k + nx + 1] - h[k + nx]);
  }

  const _w2 = new V(), _ab = new V(), _ap = new V(), _c = new V(), _np = [0, 0, 0];
  function consultaAbierto(tubo, p, est, out) {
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
    _w2.copy(_ap).addScaledVector(r.up[i], ab.off); _w2.addScaledVector(r.tan[i], -_w2.dot(r.tan[i]));
    const dw = _w2.length() || 1e-6; let best = dw - ab.Rp; out.nOut.copy(_w2).multiplyScalar(-1 / dw);
    const g = p.y - sueloY(ab, p.x, p.z); if (g < best) { best = g; out.nOut.set(0, -1, 0); }
    const j = Math.round(out.s / AB.soporte_cada_m) - 1;
    for (let jj = j - 1; jj <= j + 1; jj++) {
      const par = ab.cols[jj]; if (!par) continue;
      for (const c of par) {
        if (p.y > c.top + 0.3) continue;
        const dx = p.x - c.x, dz = p.z - c.z, dh = Math.hypot(dx, dz) || 1e-6, cl = dh - AB.radio_soporte_m;
        if (cl < best) { best = cl; out.nOut.set(-dx / dh, 0, -dz / dh); }
      }
    }
    out.clear = best;
    return out;
  }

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
    if (tubo.ab) return consultaAbierto(tubo, p, est, out);
    out = out || { c: new V(), nOut: new V(), tan: new V() };
    out.forma = out.forma || {};
    let best = -1e9;
    for (let k = 0; k < tubo.ramales.length; k++) {
      const r = tubo.ramales[k];
      let h = est.h[k]; if (h == null || h < 0) h = grueso(r, p);
      const i = cercano(r, p, h); est.h[k] = i;
      const a = r.pts[i]; _ab.subVectors(r.pts[i + 1], a); _ap.subVectors(p, a);
      const t = TH.clamp(_ap.dot(_ab) / _ab.lengthSq(), 0, 1);
      _c.copy(a).addScaledVector(_ab, t);
      _ap.subVectors(p, _c);
      const d = _ap.length(), x = _ap.dot(r.lat[i]), y = _ap.dot(r.up[i]), th = Math.atan2(y, x);
      const A = TH.lerp(r.a[i], r.a[i + 1], t), B = TH.lerp(r.b[i], r.b[i + 1], t), NT = TH.lerp(r.nT[i], r.nT[i + 1], t), NB = TH.lerp(r.nB[i], r.nB[i + 1], t);
      nPolar(A, B, NT, NB, th, _np);
      const R = _np[2], cosF = d > 1e-6 ? Math.max(0.2, _np[0] * Math.cos(th) + _np[1] * Math.sin(th)) : 1;
      let clear = (R - d) * cosF, tapa = 0;
      if (r.tipo === "principal") {
        const ini = _ap.subVectors(p, r.pts[0]).dot(r.tan[0]);
        if (ini < clear) { clear = ini; tapa = -1; }
        const fin = _ap.subVectors(r.pts[r.n - 1], p).dot(r.tan[r.n - 1]);
        if (fin < clear) { clear = fin; tapa = 1; }
      }
      if (clear > best) {
        best = clear;
        out.clear = clear; out.k = k; out.i = i; out.t = t; out.rr = R; out.d = d; out.th = th;
        out.forma.a = A; out.forma.b = B; out.forma.nT = NT; out.forma.nB = NB;
        out.c.copy(_c); out.tan.copy(r.tan[i]);
        if (tapa) out.nOut.copy(r.tan[tapa < 0 ? 0 : r.n - 1]).multiplyScalar(tapa);
        else out.nOut.copy(r.lat[i]).multiplyScalar(_np[0]).addScaledVector(r.up[i], _np[1]);
        out.s = (r.i0 + i + t) * tubo.ds;
        out.lat = r.lat[i]; out.up = r.up[i];
      }
    }
    return out;
  }

  const _rp = new V(), _rq = { c: new V(), nOut: new V(), tan: new V() };
  function rayo(tubo, o, dir, maxD, est) {
    const e = { h: est.h.slice() }; let d = 0;
    for (let k = 0; k < 400 && d < maxD; k++) {
      _rp.copy(o).addScaledVector(dir, d);
      const q = consulta(tubo, _rp, e, _rq);
      if (q.clear < 0) {
        let lo = Math.max(0, d - 0.6), hi = d;
        for (let j = 0; j < 8; j++) { const m = (lo + hi) / 2; _rp.copy(o).addScaledVector(dir, m); if (consulta(tubo, _rp, e, _rq).clear < 0) hi = m; else lo = m; }
        return hi;
      }
      d += Math.max(0.12, q.clear * 0.8);
    }
    return maxD;
  }
  function punto(r, iF, out) {
    const i = TH.clamp(Math.floor(iF), 0, r.n - 2), f = TH.clamp(iF - i, 0, 1);
    return (out || new V()).copy(r.pts[i]).lerp(r.pts[i + 1], f);
  }

  // ---------------- Texturas mejoradas (512×512) ----------------
  function texPared(mundo) {
    return TH.mkTex(512, 512, (c, w, h) => {
      const r = TH.rng(17);
      c.fillStyle = mundo.color_pared; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) {
        const v = (r() * 48 - 24) | 0, g = v > 0 ? 255 : 0;
        c.fillStyle = `rgba(${g},${g},${g},${Math.abs(v) / 290})`;
        c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
      }
      if (mundo.textura === "ladrillo") {
        for (let y = 0; y < h; y += 32) for (let x = ((y / 32) % 2) * 32 - 32; x < w; x += 64) {
          c.fillStyle = `rgba(${(r() * 55) | 0},${(r() * 20) | 0},5,.24)`; c.fillRect(x + 2, y + 2, 60, 28);
          c.strokeStyle = "rgba(18,10,6,.75)"; c.lineWidth = 3; c.strokeRect(x, y, 64, 32);
        }
      } else if (mundo.textura === "concreto") {
        c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(0, 0, w, 4); c.fillRect(0, 256, w, 3); c.fillRect(0, 0, 4, h); c.fillRect(256, 0, 3, h);
        for (let i = 0; i < 12; i++) {
          const x = r() * w, g = c.createLinearGradient(x, 0, x, h);
          g.addColorStop(0, "rgba(25,38,30,.38)"); g.addColorStop(1, "rgba(25,38,30,0)");
          c.fillStyle = g; c.fillRect(x, 0, 10 + r() * 28, h);
        }
        for (let y = 40; y < h; y += 128) for (let x = 40; x < w; x += 128) {
          c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill();
        }
      } else if (mundo.textura === "tecno") {
        c.strokeStyle = "rgba(15,20,32,.85)"; c.lineWidth = 4;
        for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
        c.strokeStyle = "rgba(180,140,255,.18)"; c.lineWidth = 1.5;
        for (let y = 32; y < h; y += 128) { c.beginPath(); c.moveTo(16, y); c.lineTo(w - 16, y); c.stroke(); }
      } else {
        // Paneles de acero remachados con bisel luminoso
        for (let i = 0; i < 20; i++) { const x = r() * w; c.fillStyle = "rgba(18,28,28,.2)"; c.fillRect(x, 0, 2 + r() * 5, h); }
        [0, 256].forEach(yy => {
          c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(0, yy, w, 6);
          c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(0, yy + 6, w, 2);
          for (let x = 12; x < w; x += 32) {
            c.fillStyle = "rgba(0,0,0,.55)"; c.beginPath(); c.arc(x, yy + 16, 3, 0, 7); c.fill();
            c.fillStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.arc(x - 0.8, yy + 15.2, 1.2, 0, 7); c.fill();
          }
        });
        c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(0, 0, 4, h); c.fillRect(256, 0, 4, h);
      }
    }, true);
  }

  // ---------------- Mallas de túnel ----------------
  function capsulasDe(fuente) {
    const caps = [];
    for (let j = 0; j < fuente.n - 1; j += 3) {
      const j2 = Math.min(fuente.n - 1, j + 3);
      if (!fuente.solapa[j] && !fuente.solapa[j2]) continue;
      caps.push(new THREE.Vector4(fuente.pts[j].x, fuente.pts[j].y, fuente.pts[j].z, fuente.rad[j]));
      caps.push(new THREE.Vector4(fuente.pts[j2].x, fuente.pts[j2].y, fuente.pts[j2].z, fuente.rad[j2]));
    }
    return caps;
  }
  const MAXC = 40;
  function materialPared(tex, caps, texTipo) {
    const esMetal = texTipo === "acero" || texTipo === "tecno";
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: esMetal ? 0.58 : 0.82, metalness: esMetal ? 0.45 : 0.15, side: THREE.DoubleSide });
    const arr = []; for (let i = 0; i < MAXC * 2; i++) arr.push(caps[i] || new THREE.Vector4());
    const nC = Math.min(MAXC, caps.length / 2);
    m.onBeforeCompile = sh => {
      sh.uniforms.uCap = { value: arr }; sh.uniforms.uCapN = { value: nC };
      sh.vertexShader = "varying vec3 vWP;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = `varying vec3 vWP;\nuniform vec4 uCap[${MAXC * 2}];\nuniform int uCapN;\n` + sh.fragmentShader.replace("void main() {", `void main() {
  for (int i = 0; i < ${MAXC}; i++) {
    if (i >= uCapN) break;
    vec3 a = uCap[2*i].xyz, b = uCap[2*i+1].xyz, ab = b - a;
    float t = clamp(dot(vWP - a, ab) / dot(ab, ab), 0.0, 1.0);
    if (length(vWP - a - ab*t) < mix(uCap[2*i].w, uCap[2*i+1].w, t) - 0.03) discard;
  }`);
    };
    return m;
  }

  function mallaRamal(tubo, r, mat) {
    const M = tubo.cfg.segmentos_anillo, n = r.n, ds = tubo.ds, np = [0, 0, 0];
    const pos = new Float32Array(n * (M + 1) * 3), nor = new Float32Array(n * (M + 1) * 3), uv = new Float32Array(n * (M + 1) * 2), idx = [];
    const rep = Math.max(4, Math.round(2 * Math.PI * tubo.R0 / 2.5));
    for (let i = 0; i < n; i++) {
      const c = r.pts[i], la = r.lat[i], up = r.up[i];
      for (let j = 0; j <= M; j++) {
        const th = j / M * Math.PI * 2, cx = Math.cos(th), sy = Math.sin(th), o = i * (M + 1) + j;
        nPolar(r.a[i], r.b[i], r.nT[i], r.nB[i], th, np);
        const rr = np[2], dx = la.x * cx + up.x * sy, dy = la.y * cx + up.y * sy, dz = la.z * cx + up.z * sy;
        pos[o * 3] = c.x + dx * rr; pos[o * 3 + 1] = c.y + dy * rr; pos[o * 3 + 2] = c.z + dz * rr;
        nor[o * 3] = -(la.x * np[0] + up.x * np[1]); nor[o * 3 + 1] = -(la.y * np[0] + up.y * np[1]); nor[o * 3 + 2] = -(la.z * np[0] + up.z * np[1]);
        uv[o * 2] = j / M * rep; uv[o * 2 + 1] = (r.i0 + i) * ds / 4;
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j, b = a + M + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }

  // Costillas estructurales 3D unidas en una sola malla por ramal (un solo draw call)
  function mallaCostillas(tubo, r, mat) {
    const E = tubo.cfg.estructura, cada = Math.max(2, Math.round(E.costilla_cada_m / tubo.ds));
    const M = tubo.cfg.segmentos_anillo, h = E.alto_costilla_m, w = E.ancho_costilla_m / 2;
    const pos = [], nor = [], idx = [];
    let base = 0;
    for (let i = cada; i < r.n - 2; i += cada) {
      if (r.solapa[i]) continue;
      const c = r.pts[i], la = r.lat[i], up = r.up[i], tn = r.tan[i];
      for (let j = 0; j <= M; j++) {
        const th = j / M * Math.PI * 2, cx = Math.cos(th), sy = Math.sin(th);
        const Rw = rPolar(r.a[i], r.b[i], r.nT[i], r.nB[i], th), Ri = Rw - h;
        const dx = la.x * cx + up.x * sy, dy = la.y * cx + up.y * sy, dz = la.z * cx + up.z * sy;
        // 4 vértices de sección de la viga: pared atrás, borde interno atrás, borde interno adelante, pared adelante
        [[Rw, -w, -tn.x, -tn.y, -tn.z], [Ri, -w * 0.7, -dx, -dy, -dz], [Ri, w * 0.7, -dx, -dy, -dz], [Rw, w, tn.x, tn.y, tn.z]].forEach(([R, oz, nx, ny, nz]) => {
          pos.push(c.x + dx * R + tn.x * oz, c.y + dy * R + tn.y * oz, c.z + dz * R + tn.z * oz);
          nor.push(nx, ny, nz);
        });
        if (j < M) {
          const a = base + j * 4, b = a + 4;
          for (let q = 0; q < 3; q++) idx.push(a + q, b + q, a + q + 1, a + q + 1, b + q, b + q + 1);
        }
      }
      base += (M + 1) * 4;
    }
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }

  // Conductos longitudinales en los hombros superiores del túnel (líneas de fuga continuas)
  function mallaConductos(tubo, r, mat) {
    const rc = tubo.cfg.estructura.radio_conducto_m, seg = 6, pos = [], nor = [], idx = [];
    let base = 0;
    [0.58, Math.PI - 0.58].forEach(thP => {
      const cxP = Math.cos(thP), syP = Math.sin(thP);
      for (let i = 0; i < r.n; i += 2) {
        const c = r.pts[i], la = r.lat[i], up = r.up[i];
        const R = rPolar(r.a[i], r.b[i], r.nT[i], r.nB[i], thP) - rc * 1.15;
        const px = c.x + (la.x * cxP + up.x * syP) * R, py = c.y + (la.y * cxP + up.y * syP) * R, pz = c.z + (la.z * cxP + up.z * syP) * R;
        for (let j = 0; j <= seg; j++) {
          const a = j / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
          const nx = la.x * ca + up.x * sa, ny = la.y * ca + up.y * sa, nz = la.z * ca + up.z * sa;
          pos.push(px + nx * rc, py + ny * rc, pz + nz * rc);
          nor.push(nx, ny, nz);
        }
      }
      const filas = Math.ceil(r.n / 2);
      for (let i = 0; i < filas - 1; i++) {
        const iReal = i * 2;
        if (r.solapa[iReal]) continue;
        for (let j = 0; j < seg; j++) {
          const a = base + i * (seg + 1) + j, b = a + seg + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      base += filas * (seg + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }

  // Lámina de agua reflectante en el fondo del colector / box culvert
  function mallaAgua(tubo, r) {
    const fh = tubo.cfg.estructura.agua_altura_factor, pos = [], nor = [], idx = [];
    for (let i = 0; i < r.n; i++) {
      const c = r.pts[i], la = r.lat[i], up = r.up[i], yOff = -r.b[i] * fh;
      const wMax = r.a[i] * Math.sqrt(Math.max(0.08, 1 - Math.pow(fh, r.nB[i])));
      [-wMax, wMax].forEach(x => {
        pos.push(c.x + la.x * x + up.x * yOff, c.y + la.y * x + up.y * yOff, c.z + la.z * x + up.z * yOff);
        nor.push(up.x, up.y, up.z);
      });
      if (i < r.n - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx); g.computeBoundingSphere();
    const mat = new THREE.MeshStandardMaterial({ color: 0x0b252c, roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.84, side: THREE.DoubleSide });
    return new THREE.Mesh(g, mat);
  }

  function banda(tubo, r, i, ancho, sep, mat, patron) {
    const M = tubo.cfg.segmentos_anillo, c = r.pts[i], la = r.lat[i], up = r.up[i], tn = r.tan[i], pos = [], idx = [];
    for (let j = 0; j <= M; j++) {
      const th = j / M * Math.PI * 2, R = rPolar(r.a[i], r.b[i], r.nT[i], r.nB[i], th) - sep, cx = Math.cos(th), sy = Math.sin(th);
      [-ancho / 2, ancho / 2].forEach(o => pos.push(c.x + (la.x * cx + up.x * sy) * R + tn.x * o, c.y + (la.y * cx + up.y * sy) * R + tn.y * o, c.z + (la.z * cx + up.z * sy) * R + tn.z * o));
      if (j < M && (!patron || j % (patron[0] + patron[1]) < patron[0])) { const k = j * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }

  function tapaForma(r, i, mat) {
    const sh = new THREE.Shape(), M = 48;
    for (let j = 0; j <= M; j++) { const th = j / M * Math.PI * 2, R = rPolar(r.a[i], r.b[i], r.nT[i], r.nB[i], th); if (j) sh.lineTo(Math.cos(th) * R, Math.sin(th) * R); else sh.moveTo(R, 0); }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat);
    m.position.copy(r.pts[i]); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r.lat[i], r.up[i], new V().crossVectors(r.lat[i], r.up[i])));
    return m;
  }

  // ---------------- Construcción de mundo abierto ----------------
  function construirAbierto(tubo, scene) {
    const mu = tubo.mundo, AB = mu.abierto, ab = tubo.ab, main = tubo.ramales[0], grupo = new THREE.Group();
    const cielo = new THREE.Group(), Rc = AB.camara_lejos_m * 0.9;
    const texC = TH.mkTex(64, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, AB.cielo_cenit); g.addColorStop(0.52, AB.cielo_horizonte); g.addColorStop(1, mu.color_niebla);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    const cup = new THREE.Mesh(new THREE.SphereGeometry(Rc, 32, 16), new THREE.MeshBasicMaterial({ map: texC, side: THREE.BackSide, fog: false, depthWrite: false }));
    cup.renderOrder = -2; cielo.add(cup);
    const dSol = new V().fromArray(AB.sol_direccion).normalize(), sol = TH.glow(AB.sol_color, Rc * 0.2);
    sol.material.fog = false; sol.position.copy(dSol).multiplyScalar(Rc * 0.8); sol.renderOrder = -1; cielo.add(sol);
    tubo.cielo = cielo; tubo.dirSol = dSol;

    // Terreno con gradiente natural de 3 tonos y detalle sin cuadrícula
    const S = ab.suelo, nV = S.nx * S.nz, pos = new Float32Array(nV * 3), col = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = [];
    const cB = new THREE.Color(AB.color_suelo), cM = new THREE.Color(AB.color_suelo_medio || AB.color_suelo), cA = new THREE.Color(AB.color_suelo_alto), cc = new THREE.Color();
    for (let iz = 0; iz < S.nz; iz++) for (let ix = 0; ix < S.nx; ix++) {
      const k = iz * S.nx + ix, x = S.x0 + ix * S.st, z = S.z0 + iz * S.st;
      pos[k * 3] = x; pos[k * 3 + 1] = S.hs[k]; pos[k * 3 + 2] = z;
      const alt = TH.clamp(S.alto[k] * 1.45, 0, 1);
      if (alt < 0.45) cc.copy(cB).lerp(cM, alt / 0.45); else cc.copy(cM).lerp(cA, (alt - 0.45) / 0.55);
      cc.offsetHSL(0, 0, (S.det[k] - 0.5) * 0.07);
      col[k * 3] = cc.r; col[k * 3 + 1] = cc.g; col[k * 3 + 2] = cc.b;
      uv[k * 2] = x / 38; uv[k * 2 + 1] = z / 38;
      if (ix < S.nx - 1 && iz < S.nz - 1) { const a = k, b = k + 1, c = k + S.nx, d = k + S.nx + 1; idx.push(a, c, d, a, d, b); }
    }
    const gS = new THREE.BufferGeometry();
    gS.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    gS.setAttribute("color", new THREE.BufferAttribute(col, 3));
    gS.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    gS.setIndex(idx); gS.computeVertexNormals(); gS.computeBoundingSphere();
    const texS = TH.mkTex(512, 512, (c, w, h) => {
      const r = TH.rng(19); c.fillStyle = "#d2d2ce"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const v = 175 + r() * 75 | 0; c.fillStyle = `rgba(${v},${v},${v},.38)`;
        c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4);
      }
      for (let i = 0; i < 65; i++) {
        const x = r() * w, y = r() * h, rr = 18 + r() * 55, g = c.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, "rgba(95,85,68,.22)"); g.addColorStop(1, "rgba(95,85,68,0)");
        c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
    }, true);
    const mSuelo = new THREE.Mesh(gS, new THREE.MeshStandardMaterial({ map: texS, vertexColors: true, roughness: 0.94, metalness: 0.02 }));
    mSuelo.receiveShadow = true; grupo.add(mSuelo);

    // Rocas y matorrales instanciados sobre el terreno (2 draw calls para cientos de elementos)
    const T = AB.terreno, rnD = TH.rng((tubo.semilla || 1) * 13 + 7), dummy = new THREE.Object3D();
    const poblar = (cant, geo, mat, syMin, syMax, sMin, sMax) => {
      if (!cant) return;
      const im = new THREE.InstancedMesh(geo, mat, cant); im.castShadow = true; im.receiveShadow = true;
      let puestos = 0, intentos = 0;
      while (puestos < cant && intentos < cant * 5) {
        intentos++;
        const x = S.x0 + 25 + rnD() * (S.x1 - S.x0 - 50), z = S.z0 + 25 + rnD() * (S.z1 - S.z0 - 50);
        // evitar justo debajo de la tubería para no atravesar columnas
        let cerca = false;
        for (let i = 0; i < main.n; i += 8) { const dx = x - main.pts[i].x, dz = z - main.pts[i].z; if (dx * dx + dz * dz < 85) { cerca = true; break; } }
        if (cerca) continue;
        const y = sueloY(ab, x, z); if (y < -5000) continue;
        const sc = sMin + rnD() * (sMax - sMin);
        dummy.position.set(x, y - sc * 0.15, z);
        dummy.rotation.set((rnD() - 0.5) * 0.35, rnD() * 6.28, (rnD() - 0.5) * 0.35);
        dummy.scale.set(sc * (0.8 + rnD() * 0.5), sc * (syMin + rnD() * (syMax - syMin)), sc * (0.8 + rnD() * 0.5));
        dummy.updateMatrix(); im.setMatrixAt(puestos++, dummy.matrix);
      }
      im.count = puestos; grupo.add(im);
    };
    poblar(T.rocas_cantidad || 0, new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: AB.color_roca || "#6d6458", roughness: 0.9, flatShading: true }), 0.45, 0.9, 0.7, 3.2);
    poblar(T.arbustos_cantidad || 0, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: AB.color_arbusto || "#45562f", roughness: 0.95, flatShading: true }), 0.4, 0.75, 0.6, 1.8);

    // Tubería exterior con sombras
    const ext = Math.round(80 / tubo.ds), P = [];
    for (let i = ext; i > 0; i--) P.push(ab.tuberia[0].clone().addScaledVector(main.tan[0], -i * tubo.ds));
    ab.tuberia.forEach(p => P.push(p));
    for (let i = 1; i <= ext; i++) P.push(ab.tuberia[ab.tuberia.length - 1].clone().addScaledVector(main.tan[main.n - 1], i * tubo.ds));
    const tub = { pts: P, i0: -ext }; marcos(tub);
    tub.a = P.map(() => ab.Rp); tub.b = tub.a; tub.nT = P.map(() => 2); tub.nB = tub.nT;
    const texT = texPared(mu); texT.repeat.set(1, 1);
    const mT = mallaRamal({ cfg: tubo.cfg, ds: tubo.ds, R0: ab.Rp * 2 }, tub, new THREE.MeshStandardMaterial({ map: texT, roughness: 0.48, metalness: 0.52 }));
    const nA = mT.geometry.attributes.normal; for (let i = 0; i < nA.array.length; i++) nA.array[i] = -nA.array[i];
    mT.geometry.index.array.reverse(); mT.castShadow = true; mT.receiveShadow = true; grupo.add(mT);

    // Soportes y bridas
    const matS = new THREE.MeshStandardMaterial({ color: 0x949188, roughness: 0.85 }), matB = new THREE.MeshStandardMaterial({ color: 0x4b5458, roughness: 0.45, metalness: 0.68 });
    const gCol = new THREE.CylinderGeometry(AB.radio_soporte_m, AB.radio_soporte_m * 1.15, 1, 10), gDado = new THREE.BoxGeometry(0.9, 0.65, 0.9);
    const gBrida = new THREE.TorusGeometry(ab.Rp + 0.055, 0.09, 8, 28), gViga = new THREE.BoxGeometry(AB.separacion_soportes_m * 2 + 0.65, 0.32, 0.48);
    ab.cols.forEach(par => {
      const i = par[0].i, yaw = Math.atan2(-main.tan[i].x, -main.tan[i].z);
      par.forEach(c => {
        const hC = c.top - c.bot, m = new THREE.Mesh(gCol, matS); m.scale.y = hC; m.position.set(c.x, c.bot + hC / 2, c.z); m.castShadow = true; grupo.add(m);
        const dd = new THREE.Mesh(gDado, matS); dd.position.set(c.x, c.bot + 0.55, c.z); dd.rotation.y = yaw; grupo.add(dd);
      });
      const v = new THREE.Mesh(gViga, matS); v.position.set((par[0].x + par[1].x) / 2, par[0].top - 0.1, (par[0].z + par[1].z) / 2); v.rotation.y = yaw; v.castShadow = true; grupo.add(v);
      const b = new THREE.Mesh(gBrida, matB); b.position.copy(ab.tuberia[i]); b.lookAt(_c.copy(ab.tuberia[i]).add(main.tan[i])); grupo.add(b);
    });

    // Aros holográficos finos para marcar la ruta aérea (sin tiras gruesas de papel)
    const matAro = new THREE.MeshBasicMaterial({ color: mu.color_guia, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false });
    const gAro = new THREE.TorusGeometry(AB.radio_ruta_m, 0.045, 8, 40);
    const cada = Math.max(2, Math.round(AB.anillo_ruta_cada_m / tubo.ds)), iM = main.n - 1 - Math.round(tubo.cfg.meta_antes_del_final_m / tubo.ds);
    for (let i = cada; i < iM - cada / 2; i += cada) {
      const aro = new THREE.Mesh(gAro, matAro);
      aro.position.copy(main.pts[i]); aro.lookAt(_c.copy(main.pts[i]).add(main.tan[i]));
      grupo.add(aro);
    }
    const aroMeta = new THREE.Mesh(new THREE.TorusGeometry(AB.radio_ruta_m * 1.1, 0.14, 12, 48), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    aroMeta.position.copy(main.pts[iM]); aroMeta.lookAt(_c.copy(main.pts[iM]).add(main.tan[iM])); grupo.add(aroMeta);
    const g = TH.glow(mu.color_guia, AB.radio_ruta_m * 3.8); g.position.copy(main.pts[iM]); grupo.add(g);

    scene.add(grupo); tubo.grupo = grupo; grupo.add(cielo);
    return grupo;
  }

  function construirMallas(tubo, scene) {
    if (tubo.ab) return construirAbierto(tubo, scene);
    const mu = tubo.mundo, ap = tubo.cfg.apariencia, tex = texPared(mu), grupo = new THREE.Group();
    const main = tubo.ramales[0], matGuia = {};
    const guia = col => matGuia[col] || (matGuia[col] = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    const matCost = new THREE.MeshStandardMaterial({ color: 0x1d2528, roughness: 0.45, metalness: 0.72 });
    const matCond = new THREE.MeshStandardMaterial({ color: 0x313d42, roughness: 0.38, metalness: 0.8 });

    tubo.ramales.forEach((r, k) => {
      let caps = [];
      if (k === 0) tubo.ramales.slice(1).forEach(b => { caps = caps.concat(capsulasDe(b)); });
      else caps = capsulasDe({ n: r.n, pts: main.pts.slice(r.i0, r.i1 + 1), rad: main.rad.slice(r.i0, r.i1 + 1), solapa: r.solapa });
      grupo.add(mallaRamal(tubo, r, materialPared(tex, caps, mu.textura)));

      const cost = mallaCostillas(tubo, r, matCost);
      if (cost) grupo.add(cost);
      if (k === 0 && tubo.cfg.estructura.conductos_laterales && mu.textura !== "ladrillo") grupo.add(mallaConductos(tubo, r, matCond));
      if (k === 0 && mu.tiene_agua) grupo.add(mallaAgua(tubo, r));

      const cada = Math.max(2, Math.round(ap.luz_guia_cada_m / tubo.ds));
      for (let i = cada; i < r.n - 2; i += cada) {
        if (r.solapa[i]) continue;
        const col = k > 0 ? mu.color_guia_ramal : r.rad[i] < tubo.R0 * 0.7 ? mu.color_guia_estrecho : mu.color_guia;
        grupo.add(banda(tubo, r, i, ap.ancho_anillo_guia_m, ap.separacion_anillo_pared_m, guia(col), ap.estilo_guia === "balizas" ? ap.patron_balizas : null));
      }
    });

    const tapa = tapaForma(main, 0, new THREE.MeshStandardMaterial({
      roughness: 0.8, side: THREE.DoubleSide, map: TH.mkTex(128, 128, (c, w, h) => {
        c.fillStyle = "#181d1e"; c.fillRect(0, 0, w, h); c.strokeStyle = "#ffb347"; c.lineWidth = 9;
        for (let x = -h; x < w; x += 28) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); }
      })
    }));
    tapa.material.map.repeat.set(0.5, 0.5); tapa.material.map.wrapS = tapa.material.map.wrapT = THREE.RepeatWrapping;
    grupo.add(tapa);

    const iM = main.n - 1 - Math.round(tubo.cfg.meta_antes_del_final_m / tubo.ds);
    grupo.add(banda(tubo, main, iM, ap.ancho_portal_m, ap.separacion_anillo_pared_m, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })));
    grupo.add(tapaForma(main, main.n - 1, new THREE.MeshBasicMaterial({ color: 0xd8fff6, side: THREE.DoubleSide })));
    const g = TH.glow(mu.color_guia, main.rad[iM] * 3.2); g.position.copy(main.pts[iM]); grupo.add(g);
    scene.add(grupo); tubo.grupo = grupo;
    return grupo;
  }

  return { generar, consulta, rayo, punto, construirMallas, seccion, rPolar, nPolar };
})();
