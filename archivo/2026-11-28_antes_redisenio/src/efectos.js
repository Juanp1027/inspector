// Chispas, destellos y proyectiles (grupos de objetos reutilizados; nada se crea durante el vuelo).
TH.Efectos = (function () {
  const V = THREE.Vector3;
  function crear(scene) {
    const N = 900, pos = new Float32Array(N * 3).fill(-9999), col = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, map: TH.glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts);
    const fx = { pts, pos, col, vel: new Float32Array(N * 3), vida: new Float32Array(N), vida0: new Float32Array(N), c0: new Float32Array(N * 3), N, i: 0, flashes: [], balas: [] };
    for (let k = 0; k < 10; k++) { const s = TH.glow(0xffffff, 1); s.visible = false; scene.add(s); fx.flashes.push({ s, t: 0, t0: 1, tam: 1 }); }
    const geoB = new THREE.BoxGeometry(0.035, 0.035, 0.55);
    for (let k = 0; k < 40; k++) {
      const m = new THREE.Mesh(geoB, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; scene.add(m);
      const gl = TH.glow(0xffffff, 0.35); m.add(gl);
      fx.balas.push({ m, gl, vivo: false, p: new V(), v: new V(), vida: 0, dano: 1, est: { h: [] } });
    }
    // Misiles: cuerpo facetado con la punta hacia +Z (se orientan con lookAt) y brillo del motor
    fx.misiles = [];
    const geoM = new THREE.ConeGeometry(0.035, 0.24, 6); geoM.rotateX(Math.PI / 2);
    for (let k = 0; k < 16; k++) {
      const m = new THREE.Mesh(geoM, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m);
      const gl = TH.glow(0xffffff, 0.45); gl.position.z = -0.14; m.add(gl);
      fx.misiles.push({ m, gl, vivo: false, p: new V(), v: new V(), vida: 0, cfg: null, blanco: null, humo: 0, est: { h: [] } });
    }
    return fx;
  }
  const _c = new THREE.Color();
  function chispas(fx, p, color, n, vel, vida, dir) {
    _c.set(color);
    for (let k = 0; k < n; k++) {
      const i = fx.i; fx.i = (fx.i + 1) % fx.N;
      fx.pos[i * 3] = p.x; fx.pos[i * 3 + 1] = p.y; fx.pos[i * 3 + 2] = p.z;
      let x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, z = Math.random() * 2 - 1;
      if (dir) { x = x * 0.6 + dir.x; y = y * 0.6 + dir.y; z = z * 0.6 + dir.z; }
      const s = vel * (0.4 + Math.random() * 0.8) / Math.max(0.3, Math.hypot(x, y, z));
      fx.vel[i * 3] = x * s; fx.vel[i * 3 + 1] = y * s; fx.vel[i * 3 + 2] = z * s;
      fx.vida[i] = fx.vida0[i] = vida * (0.5 + Math.random() * 0.7);
      fx.c0[i * 3] = _c.r; fx.c0[i * 3 + 1] = _c.g; fx.c0[i * 3 + 2] = _c.b;
    }
  }
  function destello(fx, p, color, tam, dur) {
    const f = fx.flashes.find(f => f.t <= 0) || fx.flashes[0];
    f.s.position.copy(p); f.s.material.color.set(color); f.t = f.t0 = dur; f.tam = tam; f.s.visible = true;
  }
  function actualizar(fx, dt) {
    for (let i = 0; i < fx.N; i++) {
      if (fx.vida[i] <= 0) continue;
      fx.vida[i] -= dt;
      const k = Math.max(0, fx.vida[i] / fx.vida0[i]);
      if (fx.vida[i] <= 0) { fx.pos[i * 3 + 1] = -9999; fx.col[i * 3] = fx.col[i * 3 + 1] = fx.col[i * 3 + 2] = 0; continue; }
      fx.vel[i * 3 + 1] -= 3 * dt;
      const dr = Math.max(0, 1 - 2.5 * dt);
      for (let a = 0; a < 3; a++) { fx.vel[i * 3 + a] *= dr; fx.pos[i * 3 + a] += fx.vel[i * 3 + a] * dt; fx.col[i * 3 + a] = fx.c0[i * 3 + a] * k; }
    }
    fx.pts.geometry.attributes.position.needsUpdate = true; fx.pts.geometry.attributes.color.needsUpdate = true;
    fx.flashes.forEach(f => {
      if (f.t <= 0) return; f.t -= dt; const k = Math.max(0, f.t / f.t0);
      f.s.scale.setScalar(f.tam * (1.4 - 0.6 * k)); f.s.material.opacity = k; if (f.t <= 0) f.s.visible = false;
    });
  }
  function limpiar(fx) {
    fx.vida.fill(0); fx.pos.fill(-9999); fx.col.fill(0);
    fx.flashes.forEach(f => { f.t = 0; f.s.visible = false; });
    fx.balas.forEach(b => { b.vivo = false; b.m.visible = false; });
    fx.misiles.forEach(b => { b.vivo = false; b.m.visible = false; });
  }
  return { crear, chispas, destello, actualizar, limpiar };
})();
