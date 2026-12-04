// Efectos visuales (chispas, ondas expansivas, escombros 3D, polvo atmosférico, proyectiles) y postprocesado Bloom + ACES.
// Todo usa piscinas de objetos reutilizados para no alojar memoria durante el vuelo.
TH.Efectos = (function () {
  const V = THREE.Vector3;

  function crear(scene) {
    // 1. Chispas brillantes
    const N = 1100, pos = new Float32Array(N * 3).fill(-9999), col = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.085, vertexColors: true, map: TH.glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    pts.frustumCulled = false; scene.add(pts);

    const fx = {
      pts, pos, col, vel: new Float32Array(N * 3), vida: new Float32Array(N), vida0: new Float32Array(N), c0: new Float32Array(N * 3),
      N, i: 0, flashes: [], ondas: [], escombros: [], balas: [], misiles: [], polvo: null
    };

    // 2. Destellos puntuales
    for (let k = 0; k < 12; k++) {
      const s = TH.glow(0xffffff, 1); s.visible = false; scene.add(s);
      fx.flashes.push({ s, t: 0, t0: 1, tam: 1 });
    }

    // 3. Ondas expansivas (anillos aditivos)
    const geoOnda = new THREE.RingGeometry(0.76, 1.0, 40);
    for (let k = 0; k < 14; k++) {
      const m = new THREE.Mesh(geoOnda, new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      }));
      m.visible = false; scene.add(m);
      fx.ondas.push({ m, t: 0, t0: 0.4, rMax: 2 });
    }

    // 4. Escombros 3D (fragmentos facetados con giro y gravedad)
    const geoEsc = new THREE.DodecahedronGeometry(0.085, 0);
    for (let k = 0; k < 36; k++) {
      const m = new THREE.Mesh(geoEsc, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.25, flatShading: true }));
      m.visible = false; scene.add(m);
      fx.escombros.push({ m, t: 0, t0: 1, v: new V(), rv: new V() });
    }

    // 5. Polvo atmosférico / motas de velocidad alrededor de la cámara
    const PA = CONFIG.camara.particulas_aire, np = PA.cantidad, pPos = new Float32Array(np * 3);
    for (let k = 0; k < np; k++) {
      pPos[k * 3] = (Math.random() - 0.5) * PA.caja_m;
      pPos[k * 3 + 1] = (Math.random() - 0.5) * PA.caja_m;
      pPos[k * 3 + 2] = (Math.random() - 0.5) * PA.caja_m;
    }
    const gPolvo = new THREE.BufferGeometry();
    gPolvo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const matPolvo = new THREE.PointsMaterial({
      color: 0xbfffe8, size: PA.tamano_m, map: TH.glowTex(), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const mPolvo = new THREE.Points(gPolvo, matPolvo);
    mPolvo.frustumCulled = false; scene.add(mPolvo);
    fx.polvo = { m: mPolvo, pos: pPos, n: np, caja: PA.caja_m, mat: matPolvo };

    // 6. Proyectiles del cañón (núcleo + halo láser)
    const geoB = new THREE.CylinderGeometry(0.018, 0.026, 0.72, 6); geoB.rotateX(Math.PI / 2);
    for (let k = 0; k < 48; k++) {
      const m = new THREE.Mesh(geoB, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; scene.add(m);
      const gl = TH.glow(0xffffff, 0.42); m.add(gl);
      fx.balas.push({ m, gl, vivo: false, p: new V(), v: new V(), vida: 0, dano: 1, blanco: null, libre: false, est: { h: [] } });
    }

    // 7. Misiles con aletas y llama trasera
    const geoM = new THREE.ConeGeometry(0.04, 0.28, 6); geoM.rotateX(Math.PI / 2);
    for (let k = 0; k < 20; k++) {
      const m = new THREE.Mesh(geoM, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      m.visible = false; scene.add(m);
      const gl = TH.glow(0xffffff, 0.55); gl.position.z = -0.15; m.add(gl);
      fx.misiles.push({ m, gl, vivo: false, p: new V(), v: new V(), vida: 0, cfg: null, blanco: null, humo: 0, est: { h: [] } });
    }
    return fx;
  }

  const _c = new THREE.Color(), _tmp = new V();
  function chispas(fx, p, color, n, vel, vida, dir) {
    _c.set(color);
    for (let k = 0; k < n; k++) {
      const i = fx.i; fx.i = (fx.i + 1) % fx.N;
      fx.pos[i * 3] = p.x; fx.pos[i * 3 + 1] = p.y; fx.pos[i * 3 + 2] = p.z;
      let x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, z = Math.random() * 2 - 1;
      if (dir) { x = x * 0.65 + dir.x; y = y * 0.65 + dir.y; z = z * 0.65 + dir.z; }
      const s = vel * (0.4 + Math.random() * 0.85) / Math.max(0.3, Math.hypot(x, y, z));
      fx.vel[i * 3] = x * s; fx.vel[i * 3 + 1] = y * s; fx.vel[i * 3 + 2] = z * s;
      fx.vida[i] = fx.vida0[i] = vida * (0.45 + Math.random() * 0.75);
      fx.c0[i * 3] = _c.r; fx.c0[i * 3 + 1] = _c.g; fx.c0[i * 3 + 2] = _c.b;
    }
  }

  function destello(fx, p, color, tam, dur) {
    const f = fx.flashes.find(x => x.t <= 0) || fx.flashes[0];
    f.s.position.copy(p); f.s.material.color.set(color); f.t = f.t0 = dur; f.tam = tam; f.s.visible = true;
  }

  function onda(fx, p, dirMirar, color, rMax, dur) {
    const o = fx.ondas.find(x => x.t <= 0) || fx.ondas[0];
    o.m.position.copy(p);
    if (dirMirar) o.m.lookAt(_tmp.copy(p).add(dirMirar)); else o.m.rotation.set(0, 0, 0);
    o.m.material.color.set(color);
    o.rMax = rMax || 2.0; o.t = o.t0 = dur || 0.38;
    o.m.scale.setScalar(0.15); o.m.visible = true;
  }

  function escombros(fx, p, color, n, vel, dir) {
    for (let k = 0; k < n; k++) {
      const e = fx.escombros.find(x => x.t <= 0) || fx.escombros[k % fx.escombros.length];
      e.m.position.copy(p);
      e.m.material.color.set(color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.16);
      e.m.scale.set(0.6 + Math.random() * 0.9, 0.5 + Math.random() * 0.8, 0.6 + Math.random() * 0.9);
      let x = Math.random() * 2 - 1, y = Math.random() * 1.6 - 0.3, z = Math.random() * 2 - 1;
      if (dir) { x += dir.x * 0.8; y += dir.y * 0.8; z += dir.z * 0.8; }
      const s = vel * (0.5 + Math.random() * 0.8) / Math.max(0.3, Math.hypot(x, y, z));
      e.v.set(x * s, y * s, z * s);
      e.rv.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      e.t = e.t0 = 0.65 + Math.random() * 0.55;
      e.m.visible = true;
    }
  }

  function actualizar(fx, dt, camPos, velNave, colorPolvo) {
    for (let i = 0; i < fx.N; i++) {
      if (fx.vida[i] <= 0) continue;
      fx.vida[i] -= dt;
      const k = Math.max(0, fx.vida[i] / fx.vida0[i]);
      if (fx.vida[i] <= 0) { fx.pos[i * 3 + 1] = -9999; fx.col[i * 3] = fx.col[i * 3 + 1] = fx.col[i * 3 + 2] = 0; continue; }
      fx.vel[i * 3 + 1] -= 3.2 * dt;
      const dr = Math.max(0, 1 - 2.4 * dt);
      for (let a = 0; a < 3; a++) {
        fx.vel[i * 3 + a] *= dr;
        fx.pos[i * 3 + a] += fx.vel[i * 3 + a] * dt;
        fx.col[i * 3 + a] = fx.c0[i * 3 + a] * k * 1.3;
      }
    }
    fx.pts.geometry.attributes.position.needsUpdate = true;
    fx.pts.geometry.attributes.color.needsUpdate = true;

    fx.flashes.forEach(f => {
      if (f.t <= 0) return;
      f.t -= dt; const k = Math.max(0, f.t / f.t0);
      f.s.scale.setScalar(f.tam * (1.45 - 0.55 * k)); f.s.material.opacity = k;
      if (f.t <= 0) f.s.visible = false;
    });

    fx.ondas.forEach(o => {
      if (o.t <= 0) return;
      o.t -= dt; const u = 1 - Math.max(0, o.t / o.t0);
      o.m.scale.setScalar(0.15 + o.rMax * (1 - Math.pow(1 - u, 2.2)));
      o.m.material.opacity = Math.pow(1 - u, 1.5) * 0.85;
      if (o.t <= 0) o.m.visible = false;
    });

    fx.escombros.forEach(e => {
      if (e.t <= 0) return;
      e.t -= dt;
      // los escombros caen con la gravedad del lugar (en gravedad cero siguen flotando y girando)
      const gE = TH.Entorno && TH.Entorno.gravedad_m_s2 !== undefined ? TH.Entorno.gravedad_m_s2 : 9.81;
      e.v.y -= gE * 0.87 * dt;
      e.m.position.addScaledVector(e.v, dt);
      e.m.rotation.x += e.rv.x * dt; e.m.rotation.y += e.rv.y * dt; e.m.rotation.z += e.rv.z * dt;
      const k = Math.max(0, e.t / e.t0);
      if (k < 0.3) e.m.scale.multiplyScalar(0.92);
      if (e.t <= 0) e.m.visible = false;
    });

    // Motas atmosféricas envueltas alrededor de la cámara
    if (fx.polvo && camPos) {
      const P = fx.polvo, B = P.caja, B2 = B * 0.5, arr = P.pos;
      if (colorPolvo) P.mat.color.set(colorPolvo);
      P.mat.opacity = 0.22 + 0.25 * TH.clamp((velNave || 0) / 30, 0, 1);
      for (let k = 0; k < P.n; k++) {
        const j = k * 3;
        arr[j + 1] += Math.sin(k + camPos.z * 0.1) * 0.15 * dt;
        let dx = arr[j] - camPos.x, dy = arr[j + 1] - camPos.y, dz = arr[j + 2] - camPos.z;
        if (dx > B2) arr[j] -= B; else if (dx < -B2) arr[j] += B;
        if (dy > B2) arr[j + 1] -= B; else if (dy < -B2) arr[j + 1] += B;
        if (dz > B2) arr[j + 2] -= B; else if (dz < -B2) arr[j + 2] += B;
      }
      P.m.geometry.attributes.position.needsUpdate = true;
    }
  }

  function limpiar(fx) {
    fx.vida.fill(0); fx.pos.fill(-9999); fx.col.fill(0);
    fx.flashes.forEach(f => { f.t = 0; f.s.visible = false; });
    fx.ondas.forEach(o => { o.t = 0; o.m.visible = false; });
    fx.escombros.forEach(e => { e.t = 0; e.m.visible = false; });
    fx.balas.forEach(b => { b.vivo = false; b.m.visible = false; });
    fx.misiles.forEach(b => { b.vivo = false; b.m.visible = false; });
  }

  // Líneas de velocidad: trazos finos fijos en el mundo alrededor de la cámara; al pasar rápido se ven como estelas.
  function crearLineas(fx, scene) {
    const n = 110, pos = new Float32Array(n * 6), base = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.LineSegments(g, mat); m.frustumCulled = false; scene.add(m);
    fx.lineas = { n, pos, base, m, mat, caja: 36, listo: false };
  }
  const _vd = new THREE.Vector3();
  function velocidad(fx, camPos, vVec, k, color) {
    if (!fx.lineas) return;
    const L = fx.lineas, B = L.caja, B2 = B / 2;
    if (!L.listo) { for (let i = 0; i < L.n * 3; i++) L.base[i] = (Math.random() - 0.5) * B + (camPos ? [camPos.x, camPos.y, camPos.z][i % 3] : 0); L.listo = true; }
    L.mat.opacity = 0.5 * k; L.m.visible = k > 0.02;
    if (!L.m.visible || !camPos) return;
    if (color) L.mat.color.set(color);
    const v = vVec.length() || 1; _vd.copy(vVec).divideScalar(v);
    const largo = 0.4 + 5.5 * k;
    for (let i = 0; i < L.n; i++) {
      const j = i * 3;
      for (let a = 0; a < 3; a++) {
        const c = a === 0 ? camPos.x : a === 1 ? camPos.y : camPos.z;
        let d = L.base[j + a] - c;
        if (d > B2) L.base[j + a] -= B; else if (d < -B2) L.base[j + a] += B;
      }
      let x = L.base[j], y = L.base[j + 1], z = L.base[j + 2];
      // fuera del tubo central donde va la nave (radio 2,2 m alrededor del eje de avance)
      const rx = x - camPos.x, ry = y - camPos.y, rz = z - camPos.z, ax = rx * _vd.x + ry * _vd.y + rz * _vd.z;
      const px = rx - _vd.x * ax, py = ry - _vd.y * ax, pz = rz - _vd.z * ax, pr = Math.hypot(px, py, pz);
      if (pr < 2.2) { const f = 2.2 / Math.max(pr, 0.01); x = camPos.x + _vd.x * ax + px * f; y = camPos.y + _vd.y * ax + py * f; z = camPos.z + _vd.z * ax + pz * f; }
      const o = i * 6;
      L.pos[o] = x; L.pos[o + 1] = y; L.pos[o + 2] = z;
      L.pos[o + 3] = x - _vd.x * largo; L.pos[o + 4] = y - _vd.y * largo; L.pos[o + 5] = z - _vd.z * largo;
    }
    L.m.geometry.attributes.position.needsUpdate = true;
  }

  return { crear, chispas, destello, onda, escombros, actualizar, limpiar, crearLineas, velocidad };
})();

// Postprocesado WebGL propio (Bloom separable de media resolución + ACES Filmic + aberración radial en impacto/hipervelocidad)
TH.Post = (function () {
  const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const fsBright = `
    uniform sampler2D tDiffuse; uniform float uThresh; uniform float uSoft; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float br = max(c.r, max(c.g, c.b));
      float k = smoothstep(uThresh - uSoft, uThresh + uSoft, br);
      gl_FragColor = vec4(c * k, 1.0);
    }`;
  const fsBlur = `
    uniform sampler2D tDiffuse; uniform vec2 uDir; varying vec2 vUv;
    void main() {
      vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227027;
      s += (texture2D(tDiffuse, vUv + uDir * 1.384615).rgb + texture2D(tDiffuse, vUv - uDir * 1.384615).rgb) * 0.316216;
      s += (texture2D(tDiffuse, vUv + uDir * 3.230769).rgb + texture2D(tDiffuse, vUv - uDir * 3.230769).rgb) * 0.070270;
      gl_FragColor = vec4(s, 1.0);
    }`;
  const fsComp = `
    uniform sampler2D tScene; uniform sampler2D tBloom;
    uniform float uBloom; uniform float uExp; uniform float uWarp; uniform float uVel; varying vec2 vUv;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      vec2 d = vUv - 0.5; float r2 = dot(d, d);
      vec2 off = d * r2 * uWarp;
      vec3 sc;
      sc.r = texture2D(tScene, vUv + off).r;
      sc.g = texture2D(tScene, vUv).g;
      sc.b = texture2D(tScene, vUv - off).b;
      // Desenfoque radial de velocidad: solo en los bordes, el centro (la nave y la mira) queda nítido
      if (uVel > 0.001) {
        float m = smoothstep(0.03, 0.25, r2) * uVel;
        vec3 acc = sc; float ws = 1.0;
        for (int i = 1; i <= 6; i++) {
          float f = float(i) / 6.0, w = 1.0 - f * 0.55;
          acc += texture2D(tScene, vUv - d * f * 0.075 * m).rgb * w; ws += w;
        }
        sc = acc / ws;
      }
      vec3 bl = texture2D(tBloom, vUv).rgb;
      vec3 col = aces((sc + bl * uBloom) * uExp);
      col *= 1.0 - r2 * 0.28;
      gl_FragColor = vec4(col, 1.0);
    }`;

  function crear(renderer) {
    const P = CONFIG.camara.postproceso;
    if (!P || !P.activo) return null;
    try {
      const camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
      const scQ = new THREE.Scene(); scQ.add(quad);
      const pars = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
      const crearRT = (w, h, msaa) => {
        if (msaa && renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget) {
          const rt = new THREE.WebGLMultisampleRenderTarget(w, h, pars); rt.samples = 4; return rt;
        }
        return new THREE.WebGLRenderTarget(w, h, pars);
      };
      const st = {
        rtScene: crearRT(4, 4, true), rtBright: crearRT(2, 2, false), rtBlurA: crearRT(2, 2, false), rtBlurB: crearRT(2, 2, false),
        mBright: new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fsBright, uniforms: { tDiffuse: { value: null }, uThresh: { value: P.umbral_bloom }, uSoft: { value: P.suavizado_umbral } }, depthTest: false, depthWrite: false }),
        mBlur: new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fsBlur, uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false }),
        mComp: new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fsComp, uniforms: { tScene: { value: null }, tBloom: { value: null }, uBloom: { value: P.intensidad_bloom }, uExp: { value: P.exposicion }, uWarp: { value: 0 }, uVel: { value: 0 } }, depthTest: false, depthWrite: false }),
        camQ, quad, scQ, w: 4, h: 4, ok: true
      };
      return st;
    } catch (e) {
      console.warn("Postproceso desactivado:", e);
      return null;
    }
  }

  function resize(st, w, h, dpr) {
    if (!st || !st.ok) return;
    const W = Math.max(4, Math.floor(w * dpr)), H = Math.max(4, Math.floor(h * dpr));
    const hw = Math.max(2, W >> 1), hh = Math.max(2, H >> 1);
    st.w = hw; st.h = hh;
    st.rtScene.setSize(W, H); st.rtBright.setSize(hw, hh); st.rtBlurA.setSize(hw, hh); st.rtBlurB.setSize(hw, hh);
  }

  function render(st, renderer, scene, cam, warp, vel) {
    if (!st || !st.ok) { renderer.render(scene, cam); return; }
    try {
      const P = CONFIG.camara.postproceso, rx = P.radio_bloom_px / st.w, ry = P.radio_bloom_px / st.h;
      renderer.setRenderTarget(st.rtScene); renderer.render(scene, cam);
      st.quad.material = st.mBright; st.mBright.uniforms.tDiffuse.value = st.rtScene.texture;
      renderer.setRenderTarget(st.rtBright); renderer.render(st.scQ, st.camQ);

      st.quad.material = st.mBlur;
      st.mBlur.uniforms.tDiffuse.value = st.rtBright.texture; st.mBlur.uniforms.uDir.value.set(rx, 0);
      renderer.setRenderTarget(st.rtBlurA); renderer.render(st.scQ, st.camQ);
      st.mBlur.uniforms.tDiffuse.value = st.rtBlurA.texture; st.mBlur.uniforms.uDir.value.set(0, ry);
      renderer.setRenderTarget(st.rtBlurB); renderer.render(st.scQ, st.camQ);
      // Segunda pasada de desenfoque para halo más sedoso
      st.mBlur.uniforms.tDiffuse.value = st.rtBlurB.texture; st.mBlur.uniforms.uDir.value.set(rx * 1.8, 0);
      renderer.setRenderTarget(st.rtBlurA); renderer.render(st.scQ, st.camQ);
      st.mBlur.uniforms.tDiffuse.value = st.rtBlurA.texture; st.mBlur.uniforms.uDir.value.set(0, ry * 1.8);
      renderer.setRenderTarget(st.rtBlurB); renderer.render(st.scQ, st.camQ);

      st.quad.material = st.mComp;
      st.mComp.uniforms.tScene.value = st.rtScene.texture;
      st.mComp.uniforms.tBloom.value = st.rtBlurB.texture;
      st.mComp.uniforms.uWarp.value = warp || 0; st.mComp.uniforms.uVel.value = vel || 0;
      renderer.setRenderTarget(null); renderer.render(st.scQ, st.camQ);
    } catch (e) {
      st.ok = false; renderer.setRenderTarget(null); renderer.render(scene, cam);
    }
  }

  return { crear, resize, render };
})();
