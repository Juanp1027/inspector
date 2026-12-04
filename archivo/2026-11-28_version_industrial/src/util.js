// Utilidades compartidas. rng y mkTex vienen del simulador de espacios confinados.
// Convención: adelante es −Z, arriba es +Y, derecha es +X; yaw positivo gira a la izquierda (como three.js).
window.TH = window.TH || {};
TH.D = Math.PI / 180;
TH.rng = function (seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
TH.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
TH.lerp = (a, b, t) => a + (b - a) * t;
TH.sstep = (a, b, x) => { const t = TH.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
TH.rango = (r, ab) => ab[0] + (ab[1] - ab[0]) * r();
TH.dir = (yaw, pitch, out) => (out || new THREE.Vector3()).set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
TH.derecha = (yaw, out) => (out || new THREE.Vector3()).set(Math.cos(yaw), 0, -Math.sin(yaw));
TH.mkTex = function (w, h, draw, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
TH.glowTex = (function () {
  let t = null;
  return () => t || (t = TH.mkTex(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }));
})();
TH.glow = function (color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TH.glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1); return s;
};
// Libera geometrías y materiales de un objeto y sus hijos
TH.liberar = function (o) {
  if (!o) return;
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (m.map && m.map !== TH.glowTex()) m.map.dispose(); m.dispose(); });
  });
  if (o.parent) o.parent.remove(o);
};
