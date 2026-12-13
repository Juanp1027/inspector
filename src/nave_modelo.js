// Modelado de las 7 aeronaves (rediseño 2026/11/29): superficies CERRADAS y continuas, sin huecos.
// - Fuselajes por «loft» (secciones superelípticas interpoladas con Catmull-Rom), nariz cerrada y popa con tapa.
// - Alas, derivas, estabilizadores y canards con perfil aerodinámico real (NACA) con grosor, tapas en raíz y punta;
//   la raíz siempre nace DENTRO del fuselaje (no hay rendijas). Los alerones son el mismo perfil cortado y articulado.
// - Góndolas y ductos por torneado (Lathe) de un perfil cerrado: labio de admisión, pared interior, fondo oscuro.
// - Dos tonos por color de vértice (arriba casco, abajo oscuro). Sin texturas de cuadrícula.
// Ejes: nariz hacia -Z, cola +Z, arriba +Y. Unidades en metros antes de `modelo.escala`.
TH.NaveModelo = (function () {
  const V = THREE.Vector3, D = Math.PI / 180;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------------------------------------------------------------- utilidades de malla
  function catmull(secs, key, u) {
    const n = secs.length, i = Math.max(0, Math.min(n - 2, Math.floor(u))), t = u - i;
    const p0 = secs[Math.max(0, i - 1)][key], p1 = secs[i][key], p2 = secs[i + 1][key], p3 = secs[Math.min(n - 1, i + 2)][key];
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  // Tapa en abanico con vértices propios (borde nítido); se orienta sola hacia `quiere`.
  function tapa(pos, col, idx, puntos, quiere, c) {
    const n = puntos.length; if (n < 3) return;
    const cen = new V(); puntos.forEach(p => cen.add(p)); cen.multiplyScalar(1 / n);
    const nw = new V(); // normal de Newell
    for (let i = 0; i < n; i++) { const a = puntos[i], b = puntos[(i + 1) % n]; nw.x += (a.y - b.y) * (a.z + b.z); nw.y += (a.z - b.z) * (a.x + b.x); nw.z += (a.x - b.x) * (a.y + b.y); }
    const inv = nw.dot(quiere) < 0;
    const b0 = pos.length / 3; pos.push(cen.x, cen.y, cen.z); col.push(c.r, c.g, c.b);
    puntos.forEach(p => { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); });
    for (let i = 0; i < n; i++) { const a = b0 + 1 + i, b = b0 + 1 + (i + 1) % n; if (inv) idx.push(b0, b, a); else idx.push(b0, a, b); }
  }
  function geo(pos, col, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  // ---------------------------------------------------------------- LOFT (fuselajes, cabinas, góndolas laterales)
  // secs: [{z, w, ht, hb, x, y, nt, nb}] de la nariz a la cola. w = semiancho, ht/hb = alto arriba/abajo del centro,
  // nt/nb = exponente superelíptico (2 elipse, 3-4 aristas furtivas). o.nV lados (6/8 = facetado).
  function loft(secs, o) {
    o = o || {};
    secs = secs.map(s => Object.assign({ x: 0, y: 0, nt: 2.3, nb: 2.3 }, s));
    const nV = o.nV || 112, porTramo = o.porTramo || 30, nS = secs.length, nU = (nS - 1) * porTramo;
    const cA = new THREE.Color(o.colArriba || 0xffffff), cB = new THREE.Color(o.colAbajo || o.colArriba || 0xffffff);
    const pos = [], col = [], idx = [], anillos = [];
    const muestra = (u, th) => {
      const g = k => catmull(secs, k, u);
      const w = Math.max(0, g("w")), ht = Math.max(0, g("ht")), hb = Math.max(0, g("hb"));
      const c = Math.cos(th), s = Math.sin(th), n = s >= 0 ? g("nt") : g("nb");
      return new V(g("x") + w * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), g("y") + (s >= 0 ? ht : hb) * Math.sign(s) * Math.pow(Math.abs(s), 2 / n), g("z"));
    };
    for (let iu = 0; iu <= nU; iu++) {
      const u = Math.min(iu / porTramo, nS - 1 - 1e-6), anillo = [];
      for (let iv = 0; iv < nV; iv++) {
        const th = (iv / nV) * Math.PI * 2 + (o.fase || 0), p = muestra(u, th);
        pos.push(p.x, p.y, p.z); anillo.push(p);
        const k = TH.clamp(0.5 + Math.sin(th) * (o.nitidez || 2.2), 0, 1);
        col.push(lerp(cB.r, cA.r, k), lerp(cB.g, cA.g, k), lerp(cB.b, cA.b, k));
      }
      anillos.push(anillo);
    }
    for (let iu = 0; iu < nU; iu++) for (let iv = 0; iv < nV; iv++) {
      const a = iu * nV + iv, b = iu * nV + (iv + 1) % nV, c = (iu + 1) * nV + iv, d = (iu + 1) * nV + (iv + 1) % nV;
      idx.push(a, b, c, b, d, c);
    }
    const ancho = a => a.reduce((m, p, i) => Math.max(m, p.distanceTo(a[(i + nV / 2) % nV])), 0);
    const cTapa = new THREE.Color(o.colTapa || o.colAbajo || 0x222222);
    if (ancho(anillos[0]) > 1e-4) tapa(pos, col, idx, anillos[0], new V(0, 0, -1), cTapa);
    if (ancho(anillos[nU]) > 1e-4) tapa(pos, col, idx, anillos[nU], new V(0, 0, 1), cTapa);
    const g = geo(pos, col, idx); g.userData.muestra = muestra; g.userData.secs = secs; return g;
  }

  // ---------------------------------------------------------------- PERFIL AERODINÁMICO CERRADO
  // secs: [{x, z, c, t, y}] de la raíz a la punta (x >= 0); z = borde de ataque, c = cuerda, t = espesor relativo.
  // o.xa..o.xb = tramo de cuerda (0 ataque, 1 salida); o.s0..o.s1 = tramo de envergadura.
  function alaGeo(sg, secs, o) {
    o = o || {};
    const xa = o.xa || 0, xb = o.xb === undefined ? 1 : o.xb, s0 = o.s0 || 0, s1 = o.s1 === undefined ? 1 : o.s1;
    const nC = o.nC || 40, nS = o.nS || 36; // más fino: bordes de color lisos
    const yt = xc => 5 * (0.2969 * Math.sqrt(Math.max(0, xc)) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc * xc * xc - 0.1036 * xc * xc * xc * xc);
    const bruto = [];
    for (let i = 0; i <= nC; i++) { const xc = lerp(xa, xb, 0.5 - 0.5 * Math.cos(Math.PI * i / nC)); bruto.push([xc, yt(xc)]); }
    for (let i = nC; i >= 0; i--) { const xc = lerp(xa, xb, 0.5 - 0.5 * Math.cos(Math.PI * i / nC)); bruto.push([xc, -yt(xc) * 0.8]); }
    const P = [];
    bruto.forEach(p => { const q = P[P.length - 1]; if (!q || Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > 1e-7) P.push(p); });
    if (Math.abs(P[0][0] - P[P.length - 1][0]) + Math.abs(P[0][1] - P[P.length - 1][1]) < 1e-7) P.pop();
    const nP = P.length;
    const enS = s => {
      const k = s * (secs.length - 1), i = Math.min(secs.length - 2, Math.floor(k)), t = k - i, a = secs[i], b = secs[i + 1];
      return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), c: lerp(a.c, b.c, t), t: lerp(a.t, b.t, t), y: lerp(a.y || 0, b.y || 0, t) };
    };
    const cA = new THREE.Color(o.colArriba || 0xffffff), cB = new THREE.Color(o.colAbajo || o.colArriba || 0xffffff);
    const pos = [], col = [], idx = [], anillos = [];
    for (let is = 0; is <= nS; is++) {
      const S = enS(lerp(s0, s1, is / nS)), anillo = [];
      P.forEach(([xc, yu]) => {
        const p = new V(sg * S.x, S.y + yu * S.t * S.c, S.z + xc * S.c);
        pos.push(p.x, p.y, p.z); anillo.push(p);
        const cc = yu >= 0 ? cA : cB; col.push(cc.r, cc.g, cc.b);
      });
      anillos.push(anillo);
    }
    for (let is = 0; is < nS; is++) for (let i = 0; i < nP; i++) {
      const a = is * nP + i, b = is * nP + (i + 1) % nP, c = (is + 1) * nP + i, d = (is + 1) * nP + (i + 1) % nP;
      if (sg > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    tapa(pos, col, idx, anillos[0], new V(-sg, 0, 0), cB);
    tapa(pos, col, idx, anillos[nS], new V(sg, 0, 0), cB);
    const g = geo(pos, col, idx); g.userData.enS = enS; return g;
  }

  // ---------------------------------------------------------------- ESQUEMAS DE PINTURA
  // Cada nave tiene su propio esquema (estilo caza): se pinta por color de vértice según la posición en la nave
  // (metros, sin escala) y la normal. c llega con el dos tonos base y se mezcla con la franja, el oscuro o el acento.
  const ss = (a, b, x) => { const k = TH.clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const banda = (x, a, b, w) => ss(a - w, a + w, x) * (1 - ss(b - w, b + w, x));
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const ruido = (x, y, z) => { // ruido de valor 3D suave
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const L2 = (a, b, k) => a + (b - a) * k, h = (i, j, k) => hash(xi + i, yi + j, zi + k);
    return L2(L2(L2(h(0, 0, 0), h(1, 0, 0), u), L2(h(0, 1, 0), h(1, 1, 0), u), v), L2(L2(h(0, 0, 1), h(1, 0, 1), u), L2(h(0, 1, 1), h(1, 1, 1), u), v), w);
  };
  const PATRONES = {
    // Vórtice: blanco con doble raya de carreras en el lomo, puntas de ala y de deriva en azul, radomo oscuro.
    carreras(p, n, c, k) {
      const ax = Math.abs(p.x), arriba = ss(-0.1, 0.25, n.y);
      const rayas = (p.y > 0 && ax < 1.2 * k.R) ? Math.max(banda(ax, 0.1 * k.R, 0.2 * k.R, 0.012 * k.R), banda(ax, 0.3 * k.R, 0.36 * k.R, 0.012 * k.R)) * arriba : 0;
      const puntas = ss(0.76 * k.sp, 0.8 * k.sp, ax), aleta = ss(1.05 * k.R, 1.12 * k.R, p.y);
      c.lerp(k.colFranja, Math.max(rayas, puntas, aleta));
      c.lerp(k.colAcento, banda(ax, 0.705 * k.sp, 0.735 * k.sp, 0.004 * k.sp) * 0.85);
      c.lerp(k.colOsc, ss(-0.43 * k.L, -0.45 * k.L, p.z) * 0.85);
    },
    // Cóndor: camuflaje gris de dos tonos por manchas arriba, panza clara y puntas naranja.
    camuflaje(p, n, c, k) {
      const f = 9 / k.L, mancha = ss(0.5, 0.56, ruido(p.x * f + 3.1, p.y * f * 0.6, p.z * f));
      c.lerp(k.colFranja, mancha * ss(-0.35, 0.1, n.y));
      c.lerp(k.colAcento, Math.max(ss(0.9 * k.sp, 0.93 * k.sp, Math.abs(p.x)), ss(2.25 * k.R, 2.32 * k.R, p.y)));
      c.lerp(k.colOsc, ss(-0.44 * k.L, -0.46 * k.L, p.z) * 0.8);
    },
    // Rayo: gris furtivo con un gran chevron más claro que cruza lomo y alas, bordes de cola en rojo.
    furtivo(p, n, c, k) {
      const ax = Math.abs(p.x), d = p.z - 0.55 * ax;
      c.lerp(k.colFranja, banda(d, -0.16 * k.L, -0.04 * k.L, 0.006 * k.L) * ss(-0.2, 0.2, n.y));
      c.lerp(k.colAcento, Math.max(ss(1.25 * k.R, 1.32 * k.R, p.y), ss(0.95 * k.sp, 0.97 * k.sp, ax)));
    },
    // Aguja: blanco verdoso con nariz, banda tras la cabina, aletas y puntas en verde petróleo.
    bandas(p, n, c, k) {
      const ax = Math.abs(p.x);
      const m = Math.max(ss(-0.34 * k.L, -0.37 * k.L, p.z), banda(p.z, 0.02 * k.L, 0.09 * k.L, 0.004 * k.L) * (ax < 1.05 * k.R ? 1 : 0),
        ss(0.78 * k.sp, 0.82 * k.sp, ax), ss(0.75 * k.R, 0.8 * k.R, Math.abs(p.y)) * (ax < 1.6 * k.R ? 1 : 0));
      c.lerp(k.colFranja, m);
      c.lerp(k.colAcento, banda(p.z, 0.11 * k.L, 0.125 * k.L, 0.003 * k.L) * (ax < 1.05 * k.R ? 0.9 : 0));
    },
    // Halcón: negro con garras rojas: franjas en diagonal siguiendo la flecha invertida, nariz y aletas rojas.
    garra(p, n, c, k) {
      const ax = Math.abs(p.x), d = ax * 0.55 + p.z;
      const garras = ax > 1.1 * k.R ? Math.max(banda(ax - 0.9 * d, 0.62 * k.sp, 0.7 * k.sp, 0.006 * k.sp), banda(ax - 0.9 * d, 0.78 * k.sp, 0.82 * k.sp, 0.006 * k.sp)) * ss(-0.2, 0.2, n.y) : 0;
      c.lerp(k.colFranja, Math.max(garras, ss(-0.42 * k.L, -0.45 * k.L, p.z), ss(1.3 * k.R, 1.36 * k.R, p.y)));
    },
    // Topo: dorado acorazado con franjas de peligro diagonales en nariz, puntas de ala y cola.
    peligro(p, n, c, k) {
      // nariz con 3 franjas anchas en V (se leen bien aun con caras planas) y puntas de ala/cola oscuras con filo de acento
      const ax = Math.abs(p.x), s = (p.z + ax * 0.6 + 0.47 * k.L) / (0.05 * k.L);
      const nariz = (s > 0 && s < 5) ? ss(0.35, 0.55, s - Math.floor(s)) : 0;
      c.lerp(k.colFranja, Math.max(nariz * (ax < 1.2 * k.R ? 1 : 0), ss(0.84 * k.sp, 0.87 * k.sp, ax), ss(1.02 * k.R, 1.07 * k.R, p.y)));
      c.lerp(k.colAcento, banda(ax, 0.8 * k.sp, 0.825 * k.sp, 0.004 * k.sp) * 0.8);
      c.lerp(k.colOsc, ss(0.1, -0.4, n.y) * 0.35);
    },
    // Titán: estilo transporte: panza y colas azules, línea lateral de acento, puntas azules.
    transporte(p, n, c, k) {
      const ax = Math.abs(p.x);
      const panza = ss(-0.08 * k.R, -0.2 * k.R, p.y) * (ax < 1.8 * k.R ? 1 : 0);
      c.lerp(k.colFranja, Math.max(panza, ss(0.62 * k.R, 0.7 * k.R, p.y), ss(0.86 * k.sp, 0.9 * k.sp, ax)));
      c.lerp(k.colAcento, banda(p.y, -0.02 * k.R, 0.04 * k.R, 0.008 * k.R) * (ax < 1.75 * k.R ? 0.9 : 0));
    }
  };
  function pintar(g, mats, patron, k) {
    const fn = PATRONES[patron]; if (!fn) return;
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), M = new THREE.Matrix4(), NM = new THREE.Matrix3();
    const p = new V(), n = new V(), c = new THREE.Color();
    g.traverse(o => {
      if (!o.isMesh || mats.indexOf(o.material) < 0) return;
      const P = o.geometry.attributes.position, C = o.geometry.attributes.color, N = o.geometry.attributes.normal; if (!C || !N) return;
      M.multiplyMatrices(inv, o.matrixWorld); NM.getNormalMatrix(M);
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize();
        c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); fn(p, n, c, k); C.setXYZ(i, c.r, c.g, c.b);
      }
      C.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------- PINTURA POR PÍXEL (2026/12/05)
  // Los esquemas (rayas, franjas, camuflaje…) se calculan en la tarjeta de video para cada píxel, no por vértice:
  // bordes nítidos a cualquier distancia. Encima: filetes finos en el borde de cada franja, líneas de paneles
  // (juntas del fuselaje y de las alas) y un leve desgaste. La posición y la normal de cada vértice en el espacio
  // de la nave se hornean en atributos (aPint, aPintN) para que el dibujo viaje pegado a cada pieza.
  function hornearPintura(g, mats) {
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), M = new THREE.Matrix4(), NM = new THREE.Matrix3();
    const p = new V(), n = new V();
    g.traverse(o => {
      if (!o.isMesh || mats.indexOf(o.material) < 0) return;
      const geo = o.geometry, P = geo.attributes.position; if (!geo.attributes.normal) geo.computeVertexNormals();
      const N = geo.attributes.normal, ap = new Float32Array(P.count * 3), an = new Float32Array(P.count * 3);
      M.multiplyMatrices(inv, o.matrixWorld); NM.getNormalMatrix(M);
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize();
        ap[i * 3] = p.x; ap[i * 3 + 1] = p.y; ap[i * 3 + 2] = p.z; an[i * 3] = n.x; an[i * 3 + 1] = n.y; an[i * 3 + 2] = n.z;
      }
      geo.setAttribute("aPint", new THREE.BufferAttribute(ap, 3)); geo.setAttribute("aPintN", new THREE.BufferAttribute(an, 3));
    });
  }
  const PAT_ID = { carreras: 1, camuflaje: 2, furtivo: 3, bandas: 4, garra: 5, peligro: 6, transporte: 7 };
  const GLSL_PINTURA = `
    varying vec3 vPint; varying vec3 vPintN;
    uniform float uL, uR, uSp; uniform int uPat; uniform vec3 uFranja, uOsc, uAcento;
    // transición suave con antialias (el ancho nunca baja de un píxel); a > b invierte el sentido
    float ssA(float a, float b, float x) {
      float aa = fwidth(x) * 0.75, lo = min(a, b), hi = max(a, b);
      if (hi - lo < 2.0 * aa) { float m = 0.5 * (lo + hi); lo = m - aa; hi = m + aa; }
      float k = clamp((x - lo) / (hi - lo), 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
      return a < b ? k : 1.0 - k;
    }
    float bnd(float x, float a, float b, float w) { return ssA(a - w, a + w, x) * (1.0 - ssA(b - w, b + w, x)); }
    // filete: línea fina justo en el borde de una máscara (0→1)
    float filete(float m) { float e = fwidth(m) * 1.4 + 1e-4; return clamp(1.0 - abs(m - 0.5) / (0.5 * e + 0.06), 0.0, 1.0) * step(0.02, m) * step(m, 0.98); }
    float hashP(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float ruidoP(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hashP(i), hashP(i + vec3(1,0,0)), f.x), mix(hashP(i + vec3(0,1,0)), hashP(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hashP(i + vec3(0,0,1)), hashP(i + vec3(1,0,1)), f.x), mix(hashP(i + vec3(0,1,1)), hashP(i + vec3(1,1,1)), f.x), f.y), f.z); }
    // línea de panel: junta fina cada 'paso' metros
    float junta(float x, float paso, float ancho) { float d = abs(fract(x / paso + 0.5) - 0.5) * paso; float aa = fwidth(x) + 1e-5; return 1.0 - smoothstep(ancho, ancho + aa, d); }

    vec3 pintarNave(vec3 c) {
      vec3 p = vPint, n = normalize(vPintN); float L = uL, R = uR, sp = uSp, ax = abs(p.x);
      float mF = 0.0, mA = 0.0, mO = 0.0;
      if (uPat == 1) {        // carreras: doble raya de lomo, puntas y aletas
        float arriba = ssA(-0.1, 0.25, n.y);
        float rayas = (p.y > 0.0 && ax < 1.2 * R) ? max(bnd(ax, 0.1 * R, 0.2 * R, 0.004 * R), bnd(ax, 0.3 * R, 0.36 * R, 0.004 * R)) * arriba : 0.0;
        mF = max(max(rayas, ssA(0.76 * sp, 0.77 * sp, ax)), ssA(1.05 * R, 1.07 * R, p.y));
        mA = bnd(ax, 0.705 * sp, 0.735 * sp, 0.002 * sp) * 0.9;
        mO = ssA(-0.43 * L, -0.44 * L, p.z) * 0.9;
      } else if (uPat == 2) { // camuflaje: manchas de bordes duros arriba, puntas de acento
        float f = 9.0 / L, r = ruidoP(vec3(p.x * f + 3.1, p.y * f * 0.6, p.z * f)) * 0.7 + ruidoP(vec3(p.x, p.y, p.z) * f * 2.3) * 0.3;
        mF = ssA(0.5, 0.515, r) * ssA(-0.35, 0.1, n.y);
        mA = max(ssA(0.9 * sp, 0.91 * sp, ax), ssA(2.25 * R, 2.28 * R, p.y)) * 0.9;
        mO = ssA(-0.44 * L, -0.45 * L, p.z) * 0.85;
      } else if (uPat == 3) { // furtivo: gran chevron, bordes de cola en acento
        float d = p.z - 0.55 * ax;
        mF = bnd(d, -0.16 * L, -0.04 * L, 0.002 * L) * ssA(-0.2, 0.2, n.y);
        mA = max(ssA(1.25 * R, 1.28 * R, p.y), ssA(0.95 * sp, 0.96 * sp, ax)) * 0.9;
      } else if (uPat == 4) { // bandas: nariz, banda tras cabina, puntas y aletas
        float dentro = step(ax, 1.05 * R);
        mF = max(max(ssA(-0.34 * L, -0.355 * L, p.z), bnd(p.z, 0.02 * L, 0.09 * L, 0.0015 * L) * dentro), max(ssA(0.78 * sp, 0.795 * sp, ax), ssA(0.75 * R, 0.77 * R, abs(p.y)) * step(ax, 1.6 * R)));
        mA = bnd(p.z, 0.11 * L, 0.125 * L, 0.001 * L) * dentro * 0.9;
      } else if (uPat == 5) { // garra: zarpazos en diagonal siguiendo la flecha invertida
        float d = ax * 0.55 + p.z, q = ax - 0.9 * d;
        float g = ax > 1.1 * R ? max(bnd(q, 0.62 * sp, 0.7 * sp, 0.002 * sp), bnd(q, 0.78 * sp, 0.82 * sp, 0.002 * sp)) * ssA(-0.2, 0.2, n.y) : 0.0;
        mF = max(g, max(ssA(-0.42 * L, -0.435 * L, p.z), ssA(1.3 * R, 1.33 * R, p.y)));
      } else if (uPat == 6) { // peligro: chevrones en V en la nariz, puntas oscuras con filo de acento
        float s = (p.z + ax * 0.6 + 0.47 * L) / (0.05 * L);
        float nariz = (s > 0.0 && s < 5.0) ? ssA(0.42, 0.46, fract(s)) * (1.0 - ssA(0.94, 0.98, fract(s))) : 0.0;
        mF = max(nariz * step(ax, 1.2 * R), max(ssA(0.84 * sp, 0.85 * sp, ax), ssA(1.02 * R, 1.04 * R, p.y))) * 0.95;
        mA = bnd(ax, 0.8 * sp, 0.825 * sp, 0.0015 * sp) * 0.85;
        mO = ssA(0.1, -0.4, n.y) * 0.35;
      } else if (uPat == 7) { // transporte: panza y colas, línea lateral de acento
        mF = max(ssA(-0.08 * R, -0.12 * R, p.y) * step(ax, 1.8 * R), max(ssA(0.62 * R, 0.65 * R, p.y), ssA(0.86 * sp, 0.875 * sp, ax)));
        mA = bnd(p.y, -0.02 * R, 0.04 * R, 0.003 * R) * step(ax, 1.75 * R) * 0.9;
      }
      c = mix(c, uFranja, mF);
      c = mix(c, uAcento, mA);
      c = mix(c, uOsc, mO);
      // filetes finos claros/oscuros en los bordes de cada franja (acabado de pintura de competición)
      float fil = max(filete(mF), filete(mA / 0.9));
      c = mix(c, mix(c * 0.45, vec3(1.0), 0.18), fil * 0.55);
      // líneas de paneles: anillos del fuselaje y juntas de las alas
      float enFus = 1.0 - step(1.35 * R, ax);
      // pocas juntas y bien puestas (no cuadrícula): anillos del fuselaje y una junta a lo largo y a lo ancho del ala
      float pan = enFus * junta(p.z + 0.05 * L, 0.19 * L, 0.0007 * L) + (1.0 - enFus) * max(junta(ax - 0.08 * sp, 0.34 * sp, 0.0009 * sp), junta(p.z, 0.21 * L, 0.0007 * L) * 0.7);
      c *= 1.0 - 0.22 * clamp(pan, 0.0, 1.0);
      // desgaste leve: variación fina y suciedad hacia el borde de salida y la panza
      float suc = ruidoP(p * (60.0 / L)) * 0.5 + ruidoP(p * (190.0 / L)) * 0.5;
      c *= 0.95 + 0.07 * suc - 0.05 * ssA(0.1, -0.5, n.y);
      return c;
    }
  `;
  function pinturaShader(mats, patron, k) {
    mats.forEach(mat => {
      mat.extensions = Object.assign(mat.extensions || {}, { derivatives: true });
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, {
          uL: { value: k.L }, uR: { value: k.R }, uSp: { value: k.sp }, uPat: { value: PAT_ID[patron] || 0 },
          uFranja: { value: k.colFranja }, uOsc: { value: k.colOsc }, uAcento: { value: k.colAcento }
        });
        sh.vertexShader = "attribute vec3 aPint; attribute vec3 aPintN; varying vec3 vPint; varying vec3 vPintN;\n" +
          sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vPint = aPint; vPintN = aPintN;");
        sh.fragmentShader = GLSL_PINTURA + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb = pintarNave(diffuseColor.rgb);");
      };
      mat.customProgramCacheKey = () => "pintura_" + patron;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------- MODELO
  function crear(cn) {
    const m = cn.modelo, arq = m.arquitectura || "vortice_x";
    const raiz = new THREE.Group(), g = new THREE.Group(); raiz.add(g); g.scale.setScalar(m.escala);
    const L = m.largo_fuselaje_m, R = m.ancho_fuselaje_m / 2, sp = m.envergadura_ala_m / 2, rn = m.ducto_radio_m, ln = m.ducto_alto_m;
    const dh = (m.diedro_grados || 0) * D;
    const colCasco = new THREE.Color(m.color_casco), colOsc = new THREE.Color(m.color_oscuro);
    const colBajo = colCasco.clone().lerp(colOsc, 0.62);
    const esq = m.esquema || {}, colFranja = new THREE.Color(esq.franja || m.color_oscuro);

    // Materiales
    const piel = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0.22, roughness: 0.42, envMapIntensity: 0.7 });
    const pielFacetada = piel.clone(); pielFacetada.flatShading = true;
    const oscuro = new THREE.MeshStandardMaterial({ color: m.color_oscuro, metalness: 0.7, roughness: 0.4, envMapIntensity: 1.1 });
    const oscuroFac = oscuro.clone(); oscuroFac.flatShading = true;
    const titanio = new THREE.MeshStandardMaterial({ color: 0x9aa8b8, metalness: 0.9, roughness: 0.24, envMapIntensity: 1.6 });
    const cromo = new THREE.MeshStandardMaterial({ color: 0xeef6ff, metalness: 0.98, roughness: 0.08, envMapIntensity: 2.0 });
    const carbono = new THREE.MeshStandardMaterial({ color: 0x0b1018, metalness: 0.5, roughness: 0.55, side: THREE.DoubleSide });
    const acento = new THREE.MeshStandardMaterial({ color: m.color_acento, emissive: m.color_acento, emissiveIntensity: 1.0, roughness: 0.25 });
    const vidrio = new THREE.MeshStandardMaterial({ color: 0x06121e, metalness: 0.92, roughness: 0.05, emissive: m.color_acento, emissiveIntensity: 0.12, envMapIntensity: 2.2, transparent: true, opacity: 0.93 });

    let fusPrin = null;
    const ductos = [], luces = [], motores = [], llamas = [], puntas = [];
    const actuadores = [], compuertasVtol = [], alerones = [], iris = [], bielas = [];
    // la nave proyecta sombra al suelo, pero no recibe la del sol sobre sí misma: con texeles de ~12 cm se veía pixelada
    const malla = (geom, mat, padre) => { const me = new THREE.Mesh(geom, mat); me.castShadow = true; me.receiveShadow = false; (padre || g).add(me); return me; };
    const dosTonos = { colArriba: colCasco, colAbajo: colBajo, colTapa: colOsc };

    // ---------- fuselaje + tiras de luz a ras + cabina
    const fuselaje = (secs, o) => {
      o = Object.assign({}, dosTonos, o || {});
      const gf = loft(secs, o); malla(gf, o.facetado ? pielFacetada : piel); if (!fusPrin) fusPrin = gf;
      return gf;
    };
    // Tira luminosa pegada a la piel (sin relieve): sigue la superficie en el ángulo th entre las secciones u0..u1
    const tira = (gf, th, u0, u1, dth) => {
      const mu = gf.userData.muestra, pos = [], idx = [], n = 40;
      for (let i = 0; i <= n; i++) {
        const u = lerp(u0, u1, i / n);
        [th - dth, th + dth].forEach(t => { const p = mu(u, t); p.x *= 1.012; p.y = p.y * 1.012; pos.push(p.x, p.y, p.z); });
      }
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      const me = new THREE.Mesh(gg, acento); acento.side = THREE.DoubleSide; g.add(me); return me;
    };
    const cabina = (secs, o) => {
      o = o || {};
      const gc = loft(secs, { nV: o.nV || 48, colArriba: 0xffffff, fase: o.fase || 0 });
      const mat = o.facetado ? Object.assign(vidrio.clone(), { flatShading: true }) : vidrio;
      malla(gc, mat);
      // HUD tenue dentro del cristal
      const hud = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.36, R * 0.2), new THREE.MeshBasicMaterial({ color: m.color_acento, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      const s0 = secs[1]; hud.position.set(0, (s0.y || 0) + s0.ht * 0.55, s0.z + 0.01); hud.rotation.x = -0.6; g.add(hud);
    };

    // ---------- superficies (alas, derivas, estabilizadores, canards)
    const superficie = (padre, sg, secs, o) => malla(alaGeo(sg, secs, Object.assign({}, dosTonos, o || {})), (o && o.mat) || piel, padre);
    // Ala con alerón articulado en el mismo perfil (sin rendijas): delantero 0-76 % de cuerda en toda la envergadura,
    // trasero fijo en raíz y punta, y el alerón (76-100 %) entre s 0.32 y 0.86.
    const alaConAleron = (padre, sg, secs, o) => {
      o = o || {};
      const corte = 0.76, sA = o.sA || 0.32, sB = o.sB || 0.86;
      superficie(padre, sg, secs, { xb: corte });
      superficie(padre, sg, secs, { xa: corte, s1: sA, nS: 8 });
      superficie(padre, sg, secs, { xa: corte, s0: sB, nS: 5 });
      const gAl = alaGeo(sg, secs, Object.assign({}, dosTonos, { xa: corte, s0: sA, s1: sB, nS: 14 }));
      const enS = gAl.userData.enS, a = enS(sA), b = enS(sB);
      const p1 = new V(sg * a.x, a.y, a.z + corte * a.c), p2 = new V(sg * b.x, b.y, b.z + corte * b.c);
      let h = p2.clone().sub(p1); if (h.x < 0) h.negate();
      const ext = new THREE.Group(); ext.position.copy(p1); ext.rotation.y = Math.atan2(-h.z, h.x); padre.add(ext);
      ext.updateMatrix(); gAl.applyMatrix4(ext.matrix.clone().invert());
      const piv = new THREE.Group(); ext.add(piv); malla(gAl, piel, piv);
      alerones.push({ piv, sg });
      // filo de luz en la bisagra (a ras, muy fino)
      return { enS };
    };
    // Deriva vertical (cant > 0 abre hacia afuera, < 0 hacia adentro, ~PI hacia abajo). La raíz nace bajo la piel.
    const deriva = (sg, x, y, z0, alto, cRaiz, cPunta, flecha, cant, o) => {
      const gD = new THREE.Group(); gD.position.set(x, y, 0); gD.rotation.z = -sg * cant; g.add(gD);
      const gS = new THREE.Group(); gS.rotation.z = Math.PI / 2; gD.add(gS);
      superficie(gS, 1, [{ x: 0, z: z0, c: cRaiz, t: 0.09 }, { x: alto, z: z0 + flecha, c: cPunta, t: 0.07 }], o);
      return gD;
    };
    const estabilizador = (y, x0, x1, z0, cRaiz, cPunta, flecha, diedro, o) => {
      [-1, 1].forEach(sg => {
        const gE = new THREE.Group(); gE.position.y = y; gE.rotation.z = sg * (diedro || 0); g.add(gE);
        superficie(gE, sg, [{ x: x0, z: z0, c: cRaiz, t: 0.08 }, { x: x1, z: z0 + flecha, c: cPunta, t: 0.06 }], o);
      });
    };

    // ---------- piezas mecánicas
    // Shader de chorro a reacción caliente tipo candela (Stoke Space / postcombustión real):
    // núcleo azul eléctrico incandescente con diamantes de Mach + lenguas turbulentas de fuego naranja-dorado vivo.
    const crearLlama = (padre, r, yPos, apaga) => {
      const gl = new THREE.Group(); gl.position.y = yPos; padre.add(gl);
      const u = { uT: { value: 0 }, uEmp: { value: 0.65 }, uOp: { value: 1.0 } };
      const mkMat = (cFuego, cInt, cNuc, fres, machAmp, fuegoAmp) => new THREE.ShaderMaterial({
        uniforms: Object.assign({
          uFuego: { value: new THREE.Color(cFuego) }, uInt: { value: new THREE.Color(cInt) },
          uNuc: { value: new THREE.Color(cNuc) }, uFres: { value: fres }, uMach: { value: machAmp }, uFAmp: { value: fuegoAmp }
        }, u),
        vertexShader: `
          varying vec2 vUv; varying vec3 vN; varying vec3 vV;
          uniform float uT, uEmp;
          void main() {
            vUv = uv;
            float y = 1.0 - uv.y;
            // vibración térmica sutil en la punta del chorro (sensación de fuego vivo / candela)
            vec3 pos = position;
            float turb = sin(y * 18.0 - uT * 42.0 + position.x * 30.0) * 0.06 * y * (0.5 + 0.5 * uEmp);
            pos.x += pos.x * turb; pos.z += pos.z * turb;
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            vN = normalize(normalMatrix * normal);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          varying vec2 vUv; varying vec3 vN; varying vec3 vV;
          uniform float uT, uEmp, uOp, uFres, uMach, uFAmp;
          uniform vec3 uFuego, uInt, uNuc;
          void main() {
            float y = 1.0 - vUv.y; // 0 en la boca de la tobera, 1 en la punta del chorro
            float ang = vUv.x * 6.28318;
            float borde = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), uFres);
            float cola = pow(clamp(1.0 - y, 0.0, 1.0), 1.35) * smoothstep(0.0, 0.05, y);
            // turbulencia de llama viva (candela) fluyendo a alta velocidad desde la tobera
            float llama = 0.5 + 0.5 * sin(y * 22.0 - uT * 48.0 + sin(ang * 3.0 + uT * 14.0) * 1.4);
            float mach = pow(0.5 + 0.5 * cos(y * 16.0 - uT * 28.0), 3.4) * (1.0 - y * 0.65) * uMach;
            float flick = 0.88 + 0.14 * sin(uT * 58.0 + y * 13.0) * (0.7 + 0.3 * llama);
            // mezcla térmica: núcleo azul-blanco súper caliente → azul eléctrico → bordes/punta en fuego naranja vivo
            float zonaCalor = clamp((1.0 - borde) * 0.95 + y * 0.85 + llama * 0.25, 0.0, 1.0) * uFAmp;
            vec3 col = mix(uInt, uFuego, smoothstep(0.25, 0.88, zonaCalor));
            col = mix(col, uNuc, clamp(pow(borde, 2.0) * (1.0 - y * 0.5) + mach * 0.9, 0.0, 1.0));
            float a = borde * cola * (0.62 + 0.45 * uEmp) * (1.0 + mach * 0.55 + llama * 0.22 * uFAmp) * flick * uOp;
            gl_FragColor = vec4(col, clamp(a, 0.0, 0.98));
          }`,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      // Envolvente externa caliente: azul eléctrico en la base que se enciende en fuego naranja-dorado hacia afuera/punta
      const perfExt = [[r * 0.70, 0], [r * 0.80, -r * 0.48], [r * 0.66, -r * 1.45], [r * 0.40, -r * 2.75], [r * 0.08, -r * 3.85]].map(([a, b]) => new THREE.Vector2(a, b));
      gl.add(new THREE.Mesh(new THREE.LatheGeometry(perfExt, 28), mkMat(0xff5e14, 0x1e9cff, 0xc8f2ff, 1.38, 0.45, 0.95)));
      // Núcleo interno supersónico con diamantes de Mach azul eléctrico y centro incandescente blanco-caliente
      const perfNuc = [[r * 0.44, -r * 0.04], [r * 0.42, -r * 0.52], [r * 0.30, -r * 1.38], [r * 0.15, -r * 2.35], [r * 0.03, -r * 2.9]].map(([a, b]) => new THREE.Vector2(a, b));
      gl.add(new THREE.Mesh(new THREE.LatheGeometry(perfNuc, 24), mkMat(0xffa430, 0x38c2ff, 0xfff8ea, 1.85, 1.15, 0.35)));
      llamas.push({ cono: gl, u, apaga: !!apaga });
    };
    const petalos = (padre, r, yBase, n) => {
      const gI = new THREE.Group(); gI.position.y = yBase; padre.add(gI); const lista = [];
      for (let k = 0; k < n; k++) {
        const an = new THREE.Group(); an.rotation.y = (k / n) * Math.PI * 2;
        const pv = new THREE.Group(); pv.position.set(r * 0.9, 0, 0);
        const pe = new THREE.Mesh(new THREE.BoxGeometry(r * 0.07, r * 0.5, r * 0.5), k % 2 ? carbono : titanio);
        pe.position.y = -r * 0.24; pv.add(pe); pv.rotation.z = -0.22; an.add(pv); gI.add(an); lista.push(pv);
      }
      iris.push({ petalos: lista });
    };
    const actuador = (padreFijo, posFija, nodoMovil, posMovil, rC) => {
      const aB = new THREE.Object3D(); aB.position.copy(posFija); padreFijo.add(aB);
      const aF = new THREE.Object3D(); aF.position.copy(posMovil); nodoMovil.add(aF);
      const gC = new THREE.Group(); aB.add(gC);
      const lC = Math.max(0.02, posFija.distanceTo(posMovil) * 0.55);
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(rC, rC * 1.06, lC, 16), oscuro); tubo.rotation.x = Math.PI / 2; tubo.position.z = lC / 2; gC.add(tubo);
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(rC * 1.05, rC * 0.22, 8, 16), acento); anillo.position.z = lC; gC.add(anillo);
      const gV = new THREE.Group(); gC.add(gV);
      const barra = new THREE.Mesh(new THREE.CylinderGeometry(rC * 0.55, rC * 0.55, 1, 14), cromo); barra.rotation.x = Math.PI / 2; barra.position.z = 0.5; gV.add(barra);
      actuadores.push({ gCil: gC, gVastago: gV, anclaBase: aB, anclaFin: aF });
    };

    // Pala del rotor (forma en el plano XZ, eje radial = +X). turbina: fina y recta; ancha: remo con punta redondeada;
    // cimitarra: curva hacia atrás; trapecio: ancha en la raíz y afilada en la punta.
    const hoja = (forma, r0, r1, nP) => {
      const L1 = r1 - r0, cu = Math.min(0.42, 2.4 / nP) * r1, s = new THREE.Shape(), q = [];
      if (forma === "ancha") q.push([0, -0.28], [0.55, -0.5], [0.9, -0.48], [1, -0.25], [1, 0.25], [0.9, 0.48], [0.55, 0.5], [0, 0.28]);
      else if (forma === "cimitarra") q.push([0, -0.3], [0.4, -0.38], [0.75, -0.2], [1, 0.25], [0.95, 0.5], [0.7, 0.42], [0.35, 0.36], [0, 0.3]);
      else if (forma === "trapecio") q.push([0, -0.5], [1, -0.22], [1, 0.22], [0, 0.5]);
      else q.push([0, -0.45], [1, -0.38], [1, 0.38], [0, 0.45]);
      q.forEach(([u, v], i) => (i ? s.lineTo : s.moveTo).call(s, r0 + u * L1, v * cu));
      const gg = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0015, cu * 0.06), bevelEnabled: false });
      gg.rotateX(Math.PI / 2); gg.computeVertexNormals(); return gg;
    };

    // Perfil cerrado para tornear (r, y). Eje = Y local; admisión arriba (+Y), salida abajo.
    const perfilDucto = (rO, h, largo) => {
      const rI = rO * (largo ? 0.76 : 0.86);
      const p = largo
        ? [[rI, -h * 0.5], [rO * 0.84, -h * 0.5], [rO * 0.93, -h * 0.42], [rO, -h * 0.2], [rO * 1.03, h * 0.08], [rO, h * 0.34], [rO * 0.96, h * 0.45], [rO * 0.88, h * 0.5], [rI * 1.07, h * 0.49], [rI * 1.01, h * 0.43], [rI, h * 0.3], [rI, -h * 0.5]]
        : [[rI, -h * 0.5], [rO * 0.93, -h * 0.5], [rO, -h * 0.34], [rO, h * 0.3], [rO * 0.97, h * 0.44], [rO * 0.91, h * 0.5], [rI * 1.07, h * 0.5], [rI * 1.015, h * 0.42], [rI, h * 0.3], [rI, -h * 0.5]];
      return { rI, pts: p.map(([r, y]) => new THREE.Vector2(r, y)) };
    };

    // Góndola/ducto basculante completo: carcasa torneada cerrada, fondo oscuro, rotor, cubo, estatores, labio de luz,
    // tobera de pétalos (turbinas), llama, resplandor y eje de giro con actuador hidráulico.
    const motor = (padre, pos, o) => {
      const sg = o.sg || Math.sign(pos.x) || 1, lados = o.lados || 40, rO = o.r, h = o.h, largo = !!o.largo, fija = o.inclina === false;
      // Forma del ducto: n lados (40+ redondo; 4 cuadrado, 5 pentágono, 6 hexágono, 8 octógono, 12 dodecágono facetado).
      const fac = lados <= 12 || !!o.facetado, fase = fac ? Math.PI / lados : 0;
      const apo = fac ? Math.cos(Math.PI / lados) : 1; // apotema relativa: lo que cabe dentro del polígono
      const soporte = new THREE.Group(); soporte.position.copy(pos); padre.add(soporte);
      const piv = new THREE.Group(); piv.position.x = o.desfase !== undefined ? o.desfase : sg * (rO + 0.004); soporte.add(piv);
      if (!fija) {
        // eje de giro: collar liso que entra en el ala y en la góndola
        const eje = new THREE.Mesh(new THREE.CylinderGeometry(rO * 0.3, rO * 0.3, rO * 1.3, 24), titanio);
        eje.rotation.z = Math.PI / 2; eje.position.x = sg * rO * 0.45; soporte.add(eje);
        const tapaEje = new THREE.Mesh(new THREE.CylinderGeometry(rO * 0.36, rO * 0.36, rO * 0.1, 24), acento);
        tapaEje.rotation.z = Math.PI / 2; tapaEje.position.x = sg * rO * 0.04; soporte.add(tapaEje);
        actuador(soporte, new V(sg * rO * 0.25, rO * 0.4, -h * 0.35), piv, new V(-sg * rO * 0.8, h * 0.3, -rO * 0.2), Math.max(0.005, rO * 0.1));
      }
      const { rI, pts } = perfilDucto(rO, h, largo);
      const lat = new THREE.LatheGeometry(pts, lados, fase); lat.computeVertexNormals();
      const carcasa = new THREE.Mesh(lat, fac ? oscuroFac : (largo ? titanio : oscuro)); carcasa.castShadow = true; piv.add(carcasa);
      // cubierta exterior en color de casco (solo en góndolas lisas largas) para integrarla con la nave
      if (largo) {
        const fr = new THREE.LatheGeometry([[rO * 1.035, -h * 0.18], [rO * 1.05, h * 0.08], [rO * 1.035, h * 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), lados, fase);
        const cub = new THREE.Mesh(fr, new THREE.MeshStandardMaterial({ color: m.color_casco, metalness: 0.55, roughness: 0.3, side: THREE.DoubleSide, flatShading: fac })); piv.add(cub);
        if (o.franja) { // banda de color del esquema alrededor de la góndola
          const fb = new THREE.LatheGeometry([[rO * 1.052, -h * 0.02], [rO * 1.056, h * 0.06], [rO * 1.052, h * 0.14]].map(([r, y]) => new THREE.Vector2(r, y)), lados, fase);
          piv.add(new THREE.Mesh(fb, new THREE.MeshStandardMaterial({ color: o.franja, metalness: 0.5, roughness: 0.35, side: THREE.DoubleSide, flatShading: fac })));
        }
      }
      // labio luminoso de admisión
      const labio = new THREE.Mesh(new THREE.TorusGeometry((rI + rO) * 0.5 * 0.98, (rO - rI) * 0.22, 8, lados), acento);
      labio.rotation.x = Math.PI / 2; labio.rotation.z = Math.PI / 2 - fase; labio.position.y = h * 0.5; piv.add(labio);
      // fondo oscuro (nunca se ve a través del ducto)
      const fondo = new THREE.Mesh(new THREE.CircleGeometry(rI * 1.001, lados, fase - Math.PI / 2), carbono); fondo.rotation.x = -Math.PI / 2; fondo.position.y = -h * 0.08; piv.add(fondo);
      // rotor tipo turbofan empotrado + cono de choque supersónico estilo SR-71 en el centro
      const rotor = new THREE.Group(); rotor.position.y = h * 0.04; piv.add(rotor);
      const nP = 18, rPunta = rI * apo * 0.95;
      const matPala = new THREE.MeshStandardMaterial({ color: 0x1a222d, metalness: 0.85, roughness: 0.35, envMapIntensity: 1.0, side: THREE.DoubleSide });
      const geoPala = hoja("turbina", rI * 0.28, rPunta, nP);
      for (let k = 0; k < nP; k++) {
        const pa = new THREE.Mesh(geoPala, matPala); pa.rotation.x = 0.52;
        const hb = new THREE.Group(); hb.rotation.y = (k / nP) * Math.PI * 2; hb.add(pa); rotor.add(hb);
      }
      const velo = new THREE.Mesh(new THREE.RingGeometry(rI * 0.28, rPunta * 0.98, lados), new THREE.MeshStandardMaterial({ color: 0x0b1118, metalness: 0.6, roughness: 0.5, transparent: true, opacity: 0.38, side: THREE.DoubleSide }));
      velo.rotation.x = -Math.PI / 2; velo.position.y = -h * 0.03; rotor.add(velo);
      // cono de choque supersónico (aguja central fina de titanio oscuro que asoma del centro de la admisión)
      const espiga = new THREE.Mesh(new THREE.LatheGeometry([[0, h * 0.60], [rI * 0.12, h * 0.44], [rI * 0.26, h * 0.20], [rI * 0.30, 0], [0, 0]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 24), oscuro);
      rotor.add(espiga);
      const aroEsp = new THREE.Mesh(new THREE.TorusGeometry(rI * 0.22, rI * 0.025, 8, 24), acento); aroEsp.rotation.x = Math.PI / 2; aroEsp.position.y = h * 0.28; rotor.add(aroEsp);
      // estatores
      for (let k = 0; k < 4; k++) {
        const es = new THREE.Mesh(new THREE.BoxGeometry(rI * apo * 1.98, h * 0.1, 0.003), oscuro);
        es.rotation.y = k * Math.PI / 4 + Math.PI / 8; es.position.y = -h * 0.04; if (k < 2) piv.add(es);
      }
      if (largo) petalos(piv, rI * 1.02, -h * 0.5, 12);
      // núcleo de postcombustión empotrado (color de la estela, no disco blanco plano)
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rI * 0.62, lados, Math.PI / 2 - fase), new THREE.MeshBasicMaterial({ color: m.color_estela, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -h * 0.38; piv.add(disco);
      crearLlama(piv, rI * 0.95, -h * 0.5, o.apagaEnAla);
      const gl = TH.glow("#3ea8ff", rI * 2.3); gl.position.y = -h * 0.5 - rI * 0.4; gl.userData.apaga = !!o.apagaEnAla; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -h * 0.5 - 0.02; piv.add(salida);
      // Propulsor cohete/reacción para el vacío: frente aerodinámico liso y limpio (ojiva metálica oscura con punta
      // de aleación, sin radios ni ruedas) y tobera de campana profunda atrás con garganta azul incandescente.
      const ionico = new THREE.Group(); ionico.visible = false; piv.add(ionico);
      const mPl = new THREE.MeshBasicMaterial({ color: 0x38c6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const mPl2 = new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const matOjiva = new THREE.MeshStandardMaterial({ color: 0x121820, metalness: 0.55, roughness: 0.52, envMapIntensity: 0.8, side: THREE.DoubleSide });
      const matTob = new THREE.MeshStandardMaterial({ color: 0x36414f, metalness: 0.92, roughness: 0.2, envMapIntensity: 1.8, side: THREE.DoubleSide });
      // frente en vacío: góndola cerrada mate aerodinámica con punta supersónica fina y anillo de energía sutil (cero aspecto de parlante)
      const perfFrente = [[rI * 1.0, h * 0.40], [rI * 0.88, h * 0.50], [rI * 0.52, h * 0.58], [rI * 0.22, h * 0.68], [0, h * 0.78]].map(([r, y]) => new THREE.Vector2(r, y));
      ionico.add(new THREE.Mesh(new THREE.LatheGeometry(perfFrente, 36), matOjiva));
      const aroOjiva = new THREE.Mesh(new THREE.TorusGeometry(rI * 0.52, rI * 0.026, 8, 32), acento); aroOjiva.rotation.x = Math.PI / 2; aroOjiva.position.y = h * 0.58; ionico.add(aroOjiva);
      // tobera de campana convergente-divergente profunda que asoma por la salida
      const y0 = -h * 0.40, perfTob = [[rI * 0.74, y0], [rI * 0.52, y0 - h * 0.12], [rI * 0.44, y0 - h * 0.18], [rI * 0.54, y0 - h * 0.30], [rI * 0.74, y0 - h * 0.48], [rI * 0.88, y0 - h * 0.64], [rI * 0.92, y0 - h * 0.68]]
        .map(([r, y]) => new THREE.Vector2(r, y));
      ionico.add(new THREE.Mesh(new THREE.LatheGeometry(perfTob, 40), matTob));
      const bordeTob = new THREE.Mesh(new THREE.TorusGeometry(rI * 0.92, rI * 0.028, 8, 40), titanio); bordeTob.rotation.x = Math.PI / 2; bordeTob.position.y = y0 - h * 0.68; ionico.add(bordeTob);
      // plasma azul eléctrico dentro de la garganta de la campana
      const garg = new THREE.Mesh(new THREE.CircleGeometry(rI * 0.44, 32), mPl); garg.rotation.x = Math.PI / 2; garg.position.y = y0 - h * 0.18; ionico.add(garg);
      const conoPl = new THREE.Mesh(new THREE.CylinderGeometry(rI * 0.42, rI * 0.82, h * 0.50, 32, 1, true), mPl2); conoPl.position.y = y0 - h * 0.43; ionico.add(conoPl);
      ionico.userData.mat = [mPl, mPl2];
      ductos.push({ piv, rotor, disco, salida, ionico, inclina: !fija, apagaEnAla: !!o.apagaEnAla, op: [0.15, 0.55] });
      return { soporte, piv };
    };

    // Tobera vectorial (Cóndor y Rayo): tambor de giro a ras + campana torneada cerrada + pétalos.
    const toberaVectorial = (padre, pos, r, len) => {
      const sg = Math.sign(pos.x) || 0;
      const codo = new THREE.Group(); codo.position.copy(pos); padre.add(codo);
      const tambor = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, r * 1.3, 28), titanio); tambor.rotation.z = Math.PI / 2; codo.add(tambor);
      const piv = new THREE.Group(); codo.add(piv);
      const campana = new THREE.LatheGeometry([[0, -len * 0.06], [r * 0.7, -len * 0.06], [r * 0.95, -len * 0.25], [r, -len * 0.6], [r * 0.9, -len * 0.92], [r * 0.82, -len], [r * 0.7, -len * 0.97], [r * 0.7, -len * 0.3], [0, -len * 0.3]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), 32);
      const cuerpo = new THREE.Mesh(campana, titanio); cuerpo.castShadow = true; piv.add(cuerpo);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, r * 0.07, 8, 32), acento); aro.rotation.x = Math.PI / 2; aro.position.y = -len * 0.62; piv.add(aro);
      petalos(piv, r * 0.84, -len * 0.98, 12);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(r * 0.68, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -len - 0.003; piv.add(disco);
      crearLlama(piv, r * 0.9, -len, false);
      const gl = TH.glow("#3ea8ff", r * 2.3); gl.position.y = -len - r * 0.45; piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len - 0.02; piv.add(salida);
      ductos.push({ piv, rotor: new THREE.Group(), disco, salida, inclina: true, apagaEnAla: false, op: [0.25, 0.85] });
      return { codo, piv, sg };
    };
    // Tobera tipo Harrier (Cóndor): codo metálico curvo pegado al costado del fuselaje (sin campana colgante ni pétalos),
    // con carenado aerodinámico delante. Gira de -Y (estacionario) a +Z (crucero) a ras del casco.
    const toberaHarrier = (padre, pos, r, len, sg, sinEstela) => {
      const base = new THREE.Group(); base.position.copy(pos); padre.add(base);
      // carenado frontal pegado al costado del fuselaje (como el bulbo delante de la tobera del Harrier)
      const bulbo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.12, 18, 12), oscuro);
      bulbo.scale.set(0.68, 0.88, 1.9); bulbo.position.set(-sg * r * 0.12, r * 0.12, -r * 1.15); base.add(bulbo);
      const piv = new THREE.Group(); base.add(piv);
      const curva = new THREE.QuadraticBezierCurve3(
        new V(-sg * r * 0.55, r * 0.18, 0),
        new V(sg * r * 0.42, r * 0.12, 0),
        new V(sg * r * 0.42, -len, 0)
      );
      const matCodo = new THREE.MeshStandardMaterial({ color: 0x2c343e, metalness: 0.86, roughness: 0.3, envMapIntensity: 1.5 });
      const geoCodo = new THREE.TubeGeometry(curva, 16, r * 0.82, 18, false);
      const codo = new THREE.Mesh(geoCodo, matCodo); codo.scale.set(0.78, 1, 1.08); codo.castShadow = true; piv.add(codo);
      // boca de salida oscura y aro sutil
      const bocaX = sg * r * 0.42 * 0.78;
      const fondo = new THREE.Mesh(new THREE.CircleGeometry(r * 0.74, 18), carbono);
      fondo.rotation.x = Math.PI / 2; fondo.scale.set(0.78, 1.08, 1); fondo.position.set(bocaX, -len + 0.002, 0); piv.add(fondo);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(r * 0.58, 18), new THREE.MeshBasicMaterial({ color: m.color_estela, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.scale.set(0.78, 1.08, 1); disco.position.set(bocaX, -len - 0.002, 0); piv.add(disco);
      const gLlama = new THREE.Group(); gLlama.position.set(bocaX, 0, 0); piv.add(gLlama);
      crearLlama(gLlama, r * 0.78, -len, false);
      const gl = TH.glow("#3ea8ff", r * 2.0); gl.position.set(bocaX, -len - r * 0.35, 0); piv.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.set(bocaX, -len - 0.01, 0); piv.add(salida);
      ductos.push({ piv, rotor: new THREE.Group(), disco, salida, inclina: true, apagaEnAla: false, sinEstela: !!sinEstela, op: [0.15, 0.55] });
      return { base, piv };
    };
    // Tobera trasera fija (popa del Cóndor): carcasa cónica oscura + llama de empuje hacia atrás (+Z)
    const toberaTrasera = (x, y, z, r, len) => {
      const gT = new THREE.Group(); gT.position.set(x, y, z); gT.rotation.x = -Math.PI / 2; g.add(gT);
      const matT = new THREE.MeshStandardMaterial({ color: 0x2b333d, metalness: 0.9, roughness: 0.25, envMapIntensity: 1.6, side: THREE.DoubleSide });
      const perf = [[r * 1.1, 0], [r * 0.98, -len * 0.5], [r * 0.84, -len], [r * 0.76, -len], [r * 0.82, -len * 0.3], [0, -len * 0.2]].map(([a, b]) => new THREE.Vector2(a, b));
      const carc = new THREE.Mesh(new THREE.LatheGeometry(perf, 28), matT); carc.castShadow = true; gT.add(carc);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(r * 0.72, 24), new THREE.MeshBasicMaterial({ color: m.color_estela, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disco.rotation.x = Math.PI / 2; disco.position.y = -len * 0.85; gT.add(disco);
      crearLlama(gT, r * 0.95, -len, false);
      const gl = TH.glow("#3ea8ff", r * 2.5); gl.position.y = -len - r * 0.4; gT.add(gl); motores.push(gl);
      const salida = new THREE.Object3D(); salida.position.y = -len - 0.01; gT.add(salida);
      ductos.push({ piv: gT, rotor: new THREE.Group(), disco, salida, inclina: false, apagaEnAla: false, op: [0.2, 0.65] });
    };
    // Escape trasero fijo integrado en la popa (tapa oscura + aro + resplandor)
    const escapePopa = (x, y, z, rx, ry) => {
      const aro = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 10, 40), acento); aro.scale.set(rx, ry, Math.min(rx, ry)); aro.position.set(x, y, z); g.add(aro);
      const nuc = new THREE.Mesh(new THREE.CircleGeometry(0.92, 40), new THREE.MeshBasicMaterial({ color: m.color_estela })); nuc.scale.set(rx, ry, 1); nuc.position.set(x, y, z + 0.001); g.add(nuc);
      const gl = TH.glow(m.color_estela, Math.max(rx, ry) * 1.9); gl.position.set(x, y, z + 0.012); g.add(gl); motores.push(gl);
    };
    // Punta de ala: además de marcar la estela, lleva la luz de navegación montada en el borde de salida
    // (izquierda roja, derecha verde-agua): carcasa pequeña, lente encendida y un halo corto.
    const punta = (padre, x, y, z) => {
      const pt = new THREE.Object3D(); pt.position.set(x, y, z); padre.add(pt); puntas.push(pt);
      const sgL = Math.sign(x) || 1, colL = sgL < 0 ? 0xff3b56 : 0x00f5d4, rL = Math.max(0.004, L * 0.008);
      const caja = new THREE.Mesh(new THREE.SphereGeometry(rL * 1.35, 16, 10), oscuro); caja.scale.set(1, 0.7, 1.6); pt.add(caja);
      const lente = new THREE.Mesh(new THREE.SphereGeometry(rL, 16, 10), new THREE.MeshBasicMaterial({ color: colL })); lente.position.set(0, 0, rL * 0.9); pt.add(lente);
      const gl = TH.glow(colL, rL * 9); gl.position.copy(lente.position); pt.add(gl); luces.push({ gl, tipo: "fija" });
    };

    // =====================================================================================
    // LAS 7 AERONAVES
    // =====================================================================================
    if (arq === "vortice_x") {
      // 1. VÓRTICE · multirrol de alas en X con cuatro turbinas basculantes en las puntas y cola en V.
      const f = fuselaje([
        { z: -0.5 * L, w: 0, ht: 0, hb: 0 },
        { z: -0.44 * L, w: 0.24 * R, ht: 0.2 * R, hb: 0.17 * R },
        { z: -0.34 * L, w: 0.55 * R, ht: 0.44 * R, hb: 0.35 * R },
        { z: -0.2 * L, w: 0.82 * R, ht: 0.64 * R, hb: 0.5 * R },
        { z: -0.03 * L, w: 0.98 * R, ht: 0.7 * R, hb: 0.56 * R },
        { z: 0.15 * L, w: 1.0 * R, ht: 0.64 * R, hb: 0.55 * R },
        { z: 0.3 * L, w: 0.84 * R, ht: 0.5 * R, hb: 0.45 * R },
        { z: 0.43 * L, w: 0.6 * R, ht: 0.38 * R, hb: 0.36 * R },
        { z: 0.48 * L, w: 0.5 * R, ht: 0.32 * R, hb: 0.3 * R }
      ], { nt: 2.4, nb: 2.2 });
      tira(f, 0, 2.2, 6.6, 0.035); tira(f, Math.PI, 2.2, 6.6, 0.035);
      cabina([
        { z: -0.38 * L, w: 0, ht: 0, hb: 0, y: 0.3 * R },
        { z: -0.32 * L, w: 0.3 * R, ht: 0.32 * R, hb: 0.2 * R, y: 0.3 * R },
        { z: -0.21 * L, w: 0.42 * R, ht: 0.44 * R, hb: 0.2 * R, y: 0.32 * R },
        { z: -0.09 * L, w: 0.36 * R, ht: 0.32 * R, hb: 0.2 * R, y: 0.32 * R },
        { z: 0.0 * L, w: 0.0, ht: 0.0, hb: 0, y: 0.32 * R }
      ]);
      [[1, dh, true], [1, -dh, false], [-1, dh, true], [-1, -dh, false]].forEach(([sg, phi, arriba]) => {
        const ga = new THREE.Group(); ga.rotation.z = sg * phi; g.add(ga);
        const secs = [{ x: 0.35 * R, z: -0.12 * L, c: 0.34 * L, t: 0.11 }, { x: sp, z: 0.05 * L, c: 0.15 * L, t: 0.08 }];
        alaConAleron(ga, sg, secs);
        motor(ga, new V(sg * sp, 0, 0.05 * L + 0.075 * L), { sg, r: rn, h: ln, largo: true, lados: 40, franja: colFranja });
        if (arriba) punta(ga, sg * sp, 0, 0.2 * L);
      });
      [-1, 1].forEach(sg => deriva(sg, sg * 0.42 * R, 0.25 * R, 0.2 * L, 1.35 * R, 0.24 * L, 0.08 * L, 0.18 * L, 0.5));
      escapePopa(0, 0, 0.481 * L, 0.36 * R, 0.24 * R);

    } else if (arq === "condor_toberas") {
      // 2. CÓNDOR · lomo alto, tomas laterales, ala alta con anédrico, 4 toberas vectoriales y deriva alta.
      const f = fuselaje([
        { z: -0.5 * L, w: 0, ht: 0, hb: 0, y: -0.05 * R },
        { z: -0.44 * L, w: 0.3 * R, ht: 0.26 * R, hb: 0.24 * R, y: -0.05 * R },
        { z: -0.32 * L, w: 0.62 * R, ht: 0.56 * R, hb: 0.48 * R },
        { z: -0.17 * L, w: 0.95 * R, ht: 0.84 * R, hb: 0.66 * R },
        { z: 0.0 * L, w: 1.12 * R, ht: 0.95 * R, hb: 0.72 * R },
        { z: 0.17 * L, w: 1.06 * R, ht: 0.86 * R, hb: 0.68 * R },
        { z: 0.31 * L, w: 0.74 * R, ht: 0.62 * R, hb: 0.45 * R },
        { z: 0.44 * L, w: 0.42 * R, ht: 0.42 * R, hb: 0.28 * R, y: 0.1 * R },
        { z: 0.5 * L, w: 0.28 * R, ht: 0.3 * R, hb: 0.2 * R, y: 0.14 * R }
      ], { nt: 2.6, nb: 2.8 });
      tira(f, 0, 3.2, 6.2, 0.03); tira(f, Math.PI, 3.2, 6.2, 0.03);
      // tomas de aire laterales integradas (bocas oscuras), parcialmente metidas en el fuselaje
      [-1, 1].forEach(sg => {
        const gT = loft([
          { z: -0.25 * L, w: 0.3 * R, ht: 0.42 * R, hb: 0.42 * R, x: sg * 0.92 * R, y: 0.12 * R, nt: 3, nb: 3 },
          { z: -0.1 * L, w: 0.34 * R, ht: 0.46 * R, hb: 0.44 * R, x: sg * 0.98 * R, y: 0.12 * R, nt: 3, nb: 3 },
          { z: 0.08 * L, w: 0.22 * R, ht: 0.32 * R, hb: 0.3 * R, x: sg * 0.9 * R, y: 0.1 * R, nt: 3, nb: 3 },
          { z: 0.18 * L, w: 0.02 * R, ht: 0.04 * R, hb: 0.04 * R, x: sg * 0.75 * R, y: 0.1 * R, nt: 3, nb: 3 }
        ], dosTonos);
        malla(gT, piel);
        const boca = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 32), acento); boca.scale.set(0.3 * R, 0.42 * R, 0.3 * R); boca.position.set(sg * 0.92 * R, 0.12 * R, -0.251 * L); g.add(boca);
      });
      cabina([
        { z: -0.37 * L, w: 0, ht: 0, hb: 0, y: 0.45 * R },
        { z: -0.31 * L, w: 0.3 * R, ht: 0.3 * R, hb: 0.2 * R, y: 0.45 * R },
        { z: -0.2 * L, w: 0.45 * R, ht: 0.44 * R, hb: 0.2 * R, y: 0.5 * R },
        { z: -0.08 * L, w: 0.36 * R, ht: 0.3 * R, hb: 0.2 * R, y: 0.52 * R },
        { z: 0.0 * L, w: 0, ht: 0, hb: 0, y: 0.55 * R }
      ]);
      [-1, 1].forEach(sg => {
        const ga = new THREE.Group(); ga.position.y = 0.62 * R; ga.rotation.z = sg * dh; g.add(ga);
        alaConAleron(ga, sg, [{ x: 0.2 * R, z: -0.13 * L, c: 0.38 * L, t: 0.1 }, { x: sp, z: 0.08 * L, c: 0.13 * L, t: 0.07 }]);
        punta(ga, sg * sp, 0, 0.21 * L);
        const xT = sg * (1.02 * R);
        // Solo dos toberas laterales al frente (estilo Harrier, un poco más grandes) + una principal atrás
        toberaHarrier(g, new V(xT, -0.08 * R, 0.02 * L), rn, ln * 0.9, sg, false);
      });
      deriva(1, 0, 0.45 * R, 0.14 * L, 2.0 * R, 0.3 * L, 0.1 * L, 0.3 * L, 0);
      estabilizador(0.22 * R, 0.25 * R, 2.2 * R, 0.3 * L, 0.2 * L, 0.07 * L, 0.14 * L, -0.14);
      toberaTrasera(0, 0.14 * R, 0.49 * L, 0.32 * R, 0.068 * L);

    } else if (arq === "rayo_stealth") {
      // 3. RAYO · furtivo de aristas vivas: lomo liso, tobera trasera vectorial,
      //    ala trapezoidal, derivas en V abiertas y estabilizadores.
      const f = fuselaje([
        { z: -0.52 * L, w: 0, ht: 0, hb: 0 },
        { z: -0.44 * L, w: 0.34 * R, ht: 0.16 * R, hb: 0.14 * R },
        { z: -0.3 * L, w: 0.72 * R, ht: 0.4 * R, hb: 0.3 * R },
        { z: -0.14 * L, w: 1.05 * R, ht: 0.56 * R, hb: 0.38 * R },
        { z: 0.05 * L, w: 1.25 * R, ht: 0.54 * R, hb: 0.4 * R },
        { z: 0.25 * L, w: 1.15 * R, ht: 0.44 * R, hb: 0.36 * R },
        { z: 0.39 * L, w: 0.72 * R, ht: 0.34 * R, hb: 0.3 * R },
        { z: 0.44 * L, w: 0.56 * R, ht: 0.3 * R, hb: 0.28 * R }
      ], { nt: 3.6, nb: 2.6, nitidez: 4 });
      tira(f, 0, 1.2, 5.4, 0.025); tira(f, Math.PI, 1.2, 5.4, 0.025);
      cabina([
        { z: -0.4 * L, w: 0, ht: 0, hb: 0, y: 0.22 * R },
        { z: -0.34 * L, w: 0.3 * R, ht: 0.26 * R, hb: 0.15 * R, y: 0.22 * R },
        { z: -0.24 * L, w: 0.42 * R, ht: 0.4 * R, hb: 0.15 * R, y: 0.24 * R },
        { z: -0.12 * L, w: 0.34 * R, ht: 0.3 * R, hb: 0.15 * R, y: 0.28 * R },
        { z: -0.04 * L, w: 0, ht: 0, hb: 0, y: 0.3 * R }
      ], { nV: 40 });
      [-1, 1].forEach(sg => {
        alaConAleron(g, sg, [{ x: 0.4 * R, z: -0.07 * L, c: 0.42 * L, t: 0.07 }, { x: sp, z: 0.14 * L, c: 0.12 * L, t: 0.05 }]);
        punta(g, sg * sp, 0, 0.26 * L);
        deriva(sg, sg * 0.62 * R, 0.2 * R, 0.19 * L, 1.45 * R, 0.24 * L, 0.08 * L, 0.2 * L, 0.55);
      });
      estabilizador(0.02 * R, 0.6 * R, 1.95 * R, 0.29 * L, 0.18 * L, 0.06 * L, 0.15 * L, 0);
      // (sin ventilador dorsal: lomo liso; la sustentación en vuelo estacionario la dan la tobera trasera y el empuje vectorial)
      const tP = toberaVectorial(g, new V(0, 0.0, 0.42 * L), R * 0.46, ln * 0.9);
      [-1, 1].forEach(sg => actuador(g, new V(sg * 0.55 * R, 0.25 * R, 0.3 * L), tP.piv, new V(sg * R * 0.4, -ln * 0.3, -R * 0.15), 0.006));

    } else if (arq === "aguja_hex") {
      // 4. AGUJA · chasis hexagonal facetado, canards, alas en X con 4 ductos hexagonales y dos escapes ovalados.
      const f = fuselaje([
        { z: -0.53 * L, w: 0, ht: 0, hb: 0 },
        { z: -0.4 * L, w: 0.36 * R, ht: 0.3 * R, hb: 0.3 * R },
        { z: -0.2 * L, w: 0.8 * R, ht: 0.62 * R, hb: 0.55 * R },
        { z: 0.05 * L, w: 1.0 * R, ht: 0.7 * R, hb: 0.6 * R },
        { z: 0.28 * L, w: 0.88 * R, ht: 0.56 * R, hb: 0.5 * R },
        { z: 0.42 * L, w: 0.72 * R, ht: 0.46 * R, hb: 0.42 * R }
      ], { nV: 6, fase: 0, facetado: true, porTramo: 16 });
      cabina([
        { z: -0.36 * L, w: 0, ht: 0, hb: 0, y: 0.25 * R },
        { z: -0.3 * L, w: 0.3 * R, ht: 0.3 * R, hb: 0.15 * R, y: 0.25 * R },
        { z: -0.2 * L, w: 0.42 * R, ht: 0.42 * R, hb: 0.15 * R, y: 0.3 * R },
        { z: -0.08 * L, w: 0.34 * R, ht: 0.3 * R, hb: 0.15 * R, y: 0.34 * R },
        { z: 0.0 * L, w: 0, ht: 0, hb: 0, y: 0.36 * R }
      ], { nV: 8, facetado: true, fase: Math.PI / 8 });
      [-1, 1].forEach(sg => {
        superficie(g, sg, [{ x: 0.3 * R, z: -0.38 * L, c: 0.13 * L, t: 0.08, y: 0.05 * R }, { x: 1.7 * R, z: -0.31 * L, c: 0.05 * L, t: 0.06, y: 0.05 * R }]);
        deriva(sg, sg * 0.5 * R, -0.2 * R, 0.24 * L, 1.0 * R, 0.17 * L, 0.06 * L, 0.14 * L, Math.PI - 0.5);
        deriva(sg, sg * 0.3 * R, 0.3 * R, 0.26 * L, 0.85 * R, 0.15 * L, 0.05 * L, 0.12 * L, 0.18, { mat: piel });
      });
      [[1, dh, true], [1, -dh, false], [-1, dh, true], [-1, -dh, false]].forEach(([sg, phi, arriba]) => {
        const ga = new THREE.Group(); ga.rotation.z = sg * phi; g.add(ga);
        alaConAleron(ga, sg, [{ x: 0.35 * R, z: -0.08 * L, c: 0.3 * L, t: 0.1 }, { x: sp, z: 0.07 * L, c: 0.14 * L, t: 0.08 }]);
        motor(ga, new V(sg * sp, 0, 0.14 * L), { sg, r: rn, h: ln, largo: true, lados: 40, franja: colFranja });
        if (arriba) punta(ga, sg * sp, 0, 0.21 * L);
      });
      [-1, 1].forEach(sg => escapePopa(sg * 0.36 * R, 0, 0.421 * L, 0.24 * R, 0.16 * R));

    } else if (arq === "halcon_invertido") {
      // 5. HALCÓN · ala en flecha invertida con 2 ductos hexagonales en las puntas y derivas inclinadas hacia adentro.
      const f = fuselaje([
        { z: -0.5 * L, w: 0, ht: 0, hb: 0 },
        { z: -0.41 * L, w: 0.34 * R, ht: 0.28 * R, hb: 0.24 * R },
        { z: -0.22 * L, w: 0.76 * R, ht: 0.62 * R, hb: 0.46 * R },
        { z: 0.0 * L, w: 0.94 * R, ht: 0.62 * R, hb: 0.5 * R },
        { z: 0.25 * L, w: 0.82 * R, ht: 0.46 * R, hb: 0.42 * R },
        { z: 0.42 * L, w: 0.5 * R, ht: 0.32 * R, hb: 0.3 * R },
        { z: 0.46 * L, w: 0.42 * R, ht: 0.28 * R, hb: 0.26 * R }
      ], { nt: 2.9, nb: 2.4 });
      tira(f, 0, 1.0, 5.6, 0.035); tira(f, Math.PI, 1.0, 5.6, 0.035);
      cabina([
        { z: -0.37 * L, w: 0, ht: 0, hb: 0, y: 0.28 * R },
        { z: -0.31 * L, w: 0.28 * R, ht: 0.3 * R, hb: 0.15 * R, y: 0.28 * R },
        { z: -0.21 * L, w: 0.4 * R, ht: 0.42 * R, hb: 0.15 * R, y: 0.3 * R },
        { z: -0.08 * L, w: 0.32 * R, ht: 0.3 * R, hb: 0.15 * R, y: 0.32 * R },
        { z: 0.0 * L, w: 0, ht: 0, hb: 0, y: 0.34 * R }
      ], { nV: 8, facetado: true, fase: Math.PI / 8 });
      [-1, 1].forEach(sg => {
        alaConAleron(g, sg, [{ x: 0.3 * R, z: 0.03 * L, c: 0.34 * L, t: 0.1 }, { x: sp, z: -0.12 * L, c: 0.15 * L, t: 0.07 }]);
        punta(g, sg * sp, 0, 0.03 * L);
        motor(g, new V(sg * sp, 0, -0.05 * L), { sg, r: rn, h: ln, largo: true, lados: 40, franja: colFranja });
        deriva(sg, sg * 0.62 * R, 0.15 * R, 0.24 * L, 1.45 * R, 0.22 * L, 0.08 * L, 0.2 * L, -0.38);
      });
      estabilizador(0.02 * R, 0.4 * R, 1.25 * R, 0.3 * L, 0.17 * L, 0.08 * L, 0.08 * L, 0);
      escapePopa(0, 0, 0.461 * L, 0.3 * R, 0.2 * R);

    } else if (arq === "topo_acorazado") {
      // 6. TOPO · cañonera pesada de asalto (estilo Pelican / A-10): casco blindado con aristas marcadas,
      //    cabina tándem acorazada, cañón rotativo bajo el mentón, 4 reactores en tándem (2 en aletas delanteras
      //    y 2 en alas principales traseras) y doble deriva inclinada.
      const f = fuselaje([
        { z: -0.52 * L, w: 0, ht: 0, hb: 0, y: -0.06 * R },
        { z: -0.44 * L, w: 0.44 * R, ht: 0.28 * R, hb: 0.26 * R, y: -0.05 * R },
        { z: -0.28 * L, w: 0.92 * R, ht: 0.62 * R, hb: 0.48 * R },
        { z: -0.06 * L, w: 1.15 * R, ht: 0.72 * R, hb: 0.56 * R },
        { z:  0.18 * L, w: 1.06 * R, ht: 0.64 * R, hb: 0.48 * R },
        { z:  0.38 * L, w: 0.74 * R, ht: 0.46 * R, hb: 0.34 * R, y: 0.06 * R },
        { z:  0.49 * L, w: 0.52 * R, ht: 0.34 * R, hb: 0.24 * R, y: 0.10 * R }
      ], { nt: 3.4, nb: 3.6, nitidez: 3.5 });
      tira(f, 0, 1.8, 5.2, 0.03); tira(f, Math.PI, 1.8, 5.2, 0.03);
      // cabina blindada tándem integrada
      cabina([
        { z: -0.40 * L, w: 0, ht: 0, hb: 0, y: 0.32 * R },
        { z: -0.34 * L, w: 0.36 * R, ht: 0.28 * R, hb: 0.14 * R, y: 0.34 * R },
        { z: -0.20 * L, w: 0.50 * R, ht: 0.40 * R, hb: 0.14 * R, y: 0.40 * R },
        { z: -0.05 * L, w: 0.42 * R, ht: 0.30 * R, hb: 0.14 * R, y: 0.44 * R },
        { z:  0.04 * L, w: 0, ht: 0, hb: 0, y: 0.46 * R }
      ], { nV: 8, facetado: true, fase: Math.PI / 8 });
      // cañón rotativo compacto bajo el mentón (integrado, sin caja colgante)
      const torreta = loft([
        { z: -0.44 * L, w: 0.22 * R, ht: 0.14 * R, hb: 0.14 * R, y: -0.34 * R },
        { z: -0.32 * L, w: 0.30 * R, ht: 0.18 * R, hb: 0.18 * R, y: -0.40 * R },
        { z: -0.20 * L, w: 0.20 * R, ht: 0.14 * R, hb: 0.12 * R, y: -0.36 * R }
      ], { nV: 16, colArriba: colOsc, colAbajo: colOsc });
      malla(torreta, oscuro);
      [-1, 1].forEach(sg => {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * R, 0.055 * R, 0.20 * L, 16), titanio);
        can.rotation.x = Math.PI / 2; can.position.set(sg * 0.12 * R, -0.42 * R, -0.50 * L); g.add(can);
        const boca = new THREE.Mesh(new THREE.TorusGeometry(0.05 * R, 0.012 * R, 6, 16), acento);
        boca.position.set(sg * 0.12 * R, -0.42 * R, -0.60 * L); g.add(boca);
      });
      // Disposición de cañonera en tándem (estilo Pelican): 2 aletas delanteras cortas con reactores + 2 alas altas traseras
      [-1, 1].forEach(sg => {
        // Aleta delantera corta con reactor basculante frontal
        const gDel = new THREE.Group(); gDel.position.y = -0.08 * R; gDel.rotation.z = sg * -0.06; g.add(gDel);
        superficie(gDel, sg, [{ x: 0.55 * R, z: -0.24 * L, c: 0.20 * L, t: 0.12 }, { x: 0.54 * sp, z: -0.18 * L, c: 0.13 * L, t: 0.09 }]);
        motor(gDel, new V(sg * 0.54 * sp, 0, -0.115 * L), { sg, r: rn * 0.9, h: ln * 0.9, largo: true, lados: 40, franja: colFranja });
        // Ala principal alta trasera con alerón y reactor basculante exterior
        const gTra = new THREE.Group(); gTra.position.y = 0.34 * R; gTra.rotation.z = sg * dh; g.add(gTra);
        alaConAleron(gTra, sg, [{ x: 0.45 * R, z: 0.02 * L, c: 0.34 * L, t: 0.11 }, { x: sp, z: 0.16 * L, c: 0.16 * L, t: 0.08 }]);
        motor(gTra, new V(sg * sp, 0, 0.24 * L), { sg, r: rn, h: ln, largo: true, lados: 40, franja: colFranja });
        punta(gTra, sg * sp, 0, 0.32 * L);
        // Doble deriva inclinada estilo A-10 / cañonera pesada
        deriva(sg, sg * 0.68 * R, 0.28 * R, 0.26 * L, 1.35 * R, 0.24 * L, 0.10 * L, 0.16 * L, 0.30);
      });
      estabilizador(0.18 * R, 0.4 * R, 1.5 * R, 0.34 * L, 0.16 * L, 0.09 * L, 0.08 * L, 0);
      escapePopa(0, 0.10 * R, 0.491 * L, 0.34 * R, 0.18 * R);

    } else if (arq === "b2_espectro") {
      // 8. ESPECTRO · bombardero furtivo ala volante estilo B-2 Spirit:
      //    sin derivas verticales, borde de ataque en flecha continua, borde de salida en dientes de sierra (W),
      //    tomas de aire dorsales furtivas y propulsores gemelos empotrados en el lomo trasero.
      const f = fuselaje([
        { z: -0.50 * L, w: 0, ht: 0, hb: 0, y: -0.02 * R },
        { z: -0.40 * L, w: 0.52 * R, ht: 0.24 * R, hb: 0.12 * R, y: -0.01 * R },
        { z: -0.22 * L, w: 1.05 * R, ht: 0.48 * R, hb: 0.16 * R },
        { z:  0.02 * L, w: 1.38 * R, ht: 0.52 * R, hb: 0.18 * R },
        { z:  0.26 * L, w: 1.12 * R, ht: 0.34 * R, hb: 0.14 * R },
        { z:  0.46 * L, w: 0.48 * R, ht: 0.14 * R, hb: 0.08 * R },
        { z:  0.54 * L, w: 0, ht: 0, hb: 0 }
      ], { nt: 3.4, nb: 3.8, nitidez: 3.6 });
      // cabina furtiva en rasante integrada en el pico delantero (estilo B-2)
      cabina([
        { z: -0.37 * L, w: 0, ht: 0, hb: 0, y: 0.20 * R },
        { z: -0.30 * L, w: 0.38 * R, ht: 0.20 * R, hb: 0.08 * R, y: 0.22 * R },
        { z: -0.18 * L, w: 0.50 * R, ht: 0.24 * R, hb: 0.08 * R, y: 0.28 * R },
        { z: -0.06 * L, w: 0.36 * R, ht: 0.16 * R, hb: 0.06 * R, y: 0.30 * R },
        { z:  0.03 * L, w: 0, ht: 0, hb: 0, y: 0.30 * R }
      ], { nV: 8, facetado: true, fase: Math.PI / 8 });
      // ala volante en flecha continua con el borde de salida en dientes de sierra (W) característico del B-2
      [-1, 1].forEach(sg => {
        const secsB2 = [
          { x: 0.10 * sp, z: -0.42 * L, c: 0.90 * L, t: 0.085, y: 0.01 * R },
          { x: 0.34 * sp, z: -0.18 * L, c: 0.52 * L, t: 0.075, y: 0.0 },
          { x: 0.56 * sp, z:  0.04 * L, c: 0.56 * L, t: 0.065, y: -0.01 * R },
          { x: 0.80 * sp, z:  0.28 * L, c: 0.26 * L, t: 0.055, y: -0.02 * R },
          { x: sp,        z:  0.48 * L, c: 0.20 * L, t: 0.045, y: -0.02 * R }
        ];
        alaConAleron(g, sg, secsB2, { sA: 0.52, sB: 0.92 });
        punta(g, sg * sp, -0.02 * R, 0.66 * L);
        // toma de aire dorsal furtiva en S a cada lado de la cabina
        const gToma = loft([
          { z: -0.20 * L, w: 0.24 * R, ht: 0.22 * R, hb: 0.08 * R, x: sg * 0.92 * R, y: 0.24 * R, nt: 3.6, nb: 3.6 },
          { z: -0.02 * L, w: 0.30 * R, ht: 0.28 * R, hb: 0.10 * R, x: sg * 1.02 * R, y: 0.26 * R, nt: 3.6, nb: 3.6 },
          { z:  0.20 * L, w: 0.26 * R, ht: 0.22 * R, hb: 0.08 * R, x: sg * 0.98 * R, y: 0.20 * R, nt: 3.6, nb: 3.6 },
          { z:  0.34 * L, w: 0.18 * R, ht: 0.12 * R, hb: 0.06 * R, x: sg * 0.92 * R, y: 0.12 * R, nt: 3.6, nb: 3.6 }
        ], dosTonos);
        malla(gToma, piel);
        // boca oscura de la toma dorsal
        const bocaD = new THREE.Mesh(new THREE.BoxGeometry(0.42 * R, 0.24 * R, 0.02 * L), carbono);
        bocaD.position.set(sg * 0.92 * R, 0.28 * R, -0.201 * L); bocaD.rotation.y = sg * 0.22; g.add(bocaD);
        // par de propulsores traseros empotrados sobre el borde de salida (4 motores en 2 parejas, como el B-2)
        toberaTrasera(sg * 0.82 * R, 0.14 * R, 0.32 * L, 0.21 * R, 0.055 * L);
        toberaTrasera(sg * 1.18 * R, 0.12 * R, 0.36 * L, 0.19 * R, 0.052 * L);
        // 2 propulsores VTOL pequeños y a ras en la barriga (apenas sobresalen; se apagan al pasar a vuelo en ala)
        const gV = new THREE.Group(); gV.position.set(sg * 0.56 * R, -0.15 * R, 0.02 * L); g.add(gV);
        const rV = 0.24 * R, lenV = 0.022 * L;
        const matV = new THREE.MeshStandardMaterial({ color: 0x202731, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.5, side: THREE.DoubleSide });
        const perfV = [[rV * 1.15, 0], [rV * 1.05, -lenV * 0.5], [rV * 0.88, -lenV], [rV * 0.78, -lenV], [rV * 0.82, -lenV * 0.25], [0, -lenV * 0.2]].map(([a, b]) => new THREE.Vector2(a, b));
        gV.add(new THREE.Mesh(new THREE.LatheGeometry(perfV, 24), matV));
        const discoV = new THREE.Mesh(new THREE.CircleGeometry(rV * 0.72, 20), new THREE.MeshBasicMaterial({ color: 0x38b6ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        discoV.rotation.x = Math.PI / 2; discoV.position.y = -lenV * 0.82; gV.add(discoV);
        crearLlama(gV, rV * 0.9, -lenV, true);
        const glV = TH.glow("#3ea8ff", rV * 2.2); glV.position.y = -lenV - rV * 0.3; glV.userData.apaga = true; gV.add(glV); motores.push(glV);
        const salV = new THREE.Object3D(); salV.position.y = -lenV - 0.01; gV.add(salV);
        ductos.push({ piv: gV, rotor: new THREE.Group(), disco: discoV, salida: salV, inclina: false, apagaEnAla: true, sinEstela: true, op: [0.18, 0.55] });
      });

    } else {
      // 7. TITÁN · ala integrada (cuerpo sustentador), 2 megaturbinas basculantes y triple deriva.
      const f = fuselaje([
        { z: -0.5 * L, w: 0, ht: 0, hb: 0 },
        { z: -0.42 * L, w: 0.42 * R, ht: 0.24 * R, hb: 0.18 * R },
        { z: -0.25 * L, w: 0.95 * R, ht: 0.46 * R, hb: 0.3 * R },
        { z: 0.0 * L, w: 1.45 * R, ht: 0.56 * R, hb: 0.32 * R },
        { z: 0.25 * L, w: 1.7 * R, ht: 0.46 * R, hb: 0.28 * R },
        { z: 0.42 * L, w: 1.4 * R, ht: 0.3 * R, hb: 0.2 * R },
        { z: 0.48 * L, w: 1.1 * R, ht: 0.22 * R, hb: 0.16 * R }
      ], { nt: 2.5, nb: 3.2 });
      tira(f, 0, 1.4, 5.4, 0.04); tira(f, Math.PI, 1.4, 5.4, 0.04);
      cabina([
        { z: -0.37 * L, w: 0, ht: 0, hb: 0, y: 0.2 * R },
        { z: -0.31 * L, w: 0.32 * R, ht: 0.28 * R, hb: 0.15 * R, y: 0.2 * R },
        { z: -0.2 * L, w: 0.48 * R, ht: 0.42 * R, hb: 0.15 * R, y: 0.24 * R },
        { z: -0.06 * L, w: 0.4 * R, ht: 0.32 * R, hb: 0.15 * R, y: 0.3 * R },
        { z: 0.04 * L, w: 0, ht: 0, hb: 0, y: 0.34 * R }
      ]);
      [-1, 1].forEach(sg => {
        alaConAleron(g, sg, [{ x: 0.8 * R, z: -0.08 * L, c: 0.5 * L, t: 0.09 }, { x: sp, z: 0.17 * L, c: 0.17 * L, t: 0.08 }], { sA: 0.4, sB: 0.88 });
        motor(g, new V(sg * sp, 0, 0.255 * L), { sg, r: rn, h: ln, largo: true, lados: 44, franja: colFranja });
        punta(g, sg * sp, 0, 0.34 * L);
        deriva(sg, sg * 1.05 * R, 0.15 * R, 0.2 * L, 1.35 * R, 0.24 * L, 0.08 * L, 0.2 * L, 0.32);
      });
      deriva(1, 0, 0.3 * R, 0.25 * L, 1.0 * R, 0.22 * L, 0.07 * L, 0.2 * L, 0, { mat: piel });
      escapePopa(0, 0.02 * R, 0.481 * L, 0.7 * R, 0.14 * R);
    }

    // Estroboscopio blanco montado sobre el lomo del fuselaje (pegado a la piel, no flotando)
    if (fusPrin) {
      const mu = fusPrin.userData.muestra, nS = fusPrin.userData.secs.length, zT = 0.3 * L;
      let mejor = null;
      for (let u = 0; u <= nS - 1.001; u += 0.02) { const p = mu(u, Math.PI / 2); if (!mejor || Math.abs(p.z - zT) < Math.abs(mejor.z - zT)) mejor = p; }
      const rE = Math.max(0.004, L * 0.007);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(rE * 1.2, rE * 1.6, rE * 1.2, 16), oscuro); base.position.set(0, mejor.y + rE * 0.4, mejor.z); g.add(base);
      const lenteE = new THREE.Mesh(new THREE.SphereGeometry(rE, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); lenteE.position.set(0, mejor.y + rE * 1.2, mejor.z); g.add(lenteE);
      const est = TH.glow(0xffffff, rE * 14); est.position.copy(lenteE.position); g.add(est); luces.push({ gl: est, tipo: "estrobo" });
    }

    hornearPintura(g, [piel, pielFacetada]);
    pinturaShader([piel, pielFacetada], esq.patron, { L, R, sp, colOsc, colFranja, colAcento: new THREE.Color(m.color_acento) });

    return {
      raiz, cuerpo: g, ductos, luces, motores, llamas, puntas,
      actuadores, compuertasVtol, alerones, iris, bielas,
      cn, estelas: null, inc: 0, t: 0
    };
  }

  return { crear, loft, alaGeo };
})();
