// HUD Aeroespacial Táctico:
// - 100% tipografía Chakra Petch (la misma de INSPECTOR) con dígitos tabulares.
// - Geometría angular biselada a 45° con marcas técnicas (cero cápsulas redondas tipo IA).
// - Botones dinámicos para Xbox (LT, RT, A, LB, RB, B), PlayStation 5 DualSense (L2, R2, ✕, L1, R1, ○) y Teclado.
TH.HUD = (function () {
  const HC = {
    cyan: "#00f5d4", blue: "#38b6ff", magenta: "#ff3df0", amber: "#ffb347",
    gold: "#ffe14a", red: "#ff3d71", green: "#3ad968"
  };
  const F = (px, w, it) => `${it ? "italic " : ""}${w || 700} ${px}px "Chakra Petch", sans-serif`;

  function alfa(hex, a) {
    if (hex.startsWith("rgb")) return hex;
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // Pictograma del modo de vuelo (sin texto): FLOTAR = nave con flechas de sustentación hacia abajo;
  // CRUCERO = tres chevrones hacia adelante. En la transición se mezclan.
  function iconoModo(c, x, y, s, w) {
    c.save(); c.lineWidth = Math.max(1.6, s * 0.22); c.lineJoin = "miter"; c.lineCap = "square";
    const aF = TH.clamp(1 - w / 0.5, 0, 1), aC = TH.clamp((w - 0.3) / 0.5, 0, 1);
    if (aF > 0) {
      c.globalAlpha = aF; c.strokeStyle = "#dbeeff";
      c.beginPath(); c.moveTo(x - s, y - s * 0.2); c.lineTo(x, y - s * 0.7); c.lineTo(x + s, y - s * 0.2); c.stroke();
      [-0.6, 0, 0.6].forEach(k => { c.beginPath(); c.moveTo(x + k * s, y + s * 0.1); c.lineTo(x + k * s, y + s * 0.8); c.moveTo(x + k * s - s * 0.22, y + s * 0.55); c.lineTo(x + k * s, y + s * 0.8); c.lineTo(x + k * s + s * 0.22, y + s * 0.55); c.stroke(); });
    }
    if (aC > 0) {
      c.globalAlpha = aC; c.strokeStyle = HC.cyan;
      [0, 1, 2].forEach(k => { const xx = x - s * 0.9 + k * s * 0.75; c.globalAlpha = aC * (0.45 + 0.27 * k); c.beginPath(); c.moveTo(xx, y - s * 0.6); c.lineTo(xx + s * 0.5, y); c.lineTo(xx, y + s * 0.6); c.stroke(); });
    }
    c.restore();
  }
  function texto(c, t, x, y, col, px, al, w, it, maxW) {
    if (TH.t) t = TH.t(t);
    c.font = F(px, w, it);
    c.textAlign = al || "left";
    c.lineWidth = Math.max(2.6, px * 0.16);
    c.strokeStyle = "rgba(3,7,15,.94)";
    c.lineJoin = "miter";
    if (maxW) { c.strokeText(t, x, y, maxW); c.fillStyle = col; c.fillText(t, x, y, maxW); }
    else { c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  }

  function trazarContraste(c, col, lw, fn) {
    c.save();
    c.lineCap = "square"; c.lineJoin = "miter";
    c.strokeStyle = "rgba(3,7,15,.9)"; c.lineWidth = lw + 2.6;
    c.beginPath(); fn(); c.stroke();
    c.strokeStyle = col; c.lineWidth = lw;
    c.beginPath(); fn(); c.stroke();
    c.restore();
  }

  // Polígono técnico biselado a 45° (reemplaza cualquier rectángulo redondeado)
  function cajaBisel(c, x, y, w, h, k) {
    const b = Math.min(k, w * 0.25, h * 0.45);
    c.beginPath();
    c.moveTo(x + b, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w, y + h - b);
    c.lineTo(x + w - b, y + h);
    c.lineTo(x, y + h);
    c.lineTo(x, y + b);
    c.closePath();
  }

  function rombo(c, x, y, r, col, lw) {
    trazarContraste(c, col, lw || 2, () => {
      c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath();
    });
  }

  // Botón vectorial para Xbox, PlayStation 5 DualSense o Teclado
  function insigniaBoton(c, x, y, par, esc, activo) {
    const txt = par[0], tipo = par[1];
    const esXboxCara = tipo.startsWith("XBOX_");
    const esPsCara = tipo.startsWith("PS_") && tipo !== "PS_BUMP" && tipo !== "PS_TRIG";

    c.save();
    if (!activo) c.globalAlpha = 0.48;

    if (esXboxCara) {
      const mapaX = { XBOX_A: ["#3ad968", "#041b0b"], XBOX_B: ["#ff4757", "#ffffff"], XBOX_X: ["#38a6ff", "#041629"], XBOX_Y: ["#ffd43b", "#241a00"] };
      const [bg, fg] = mapaX[tipo] || ["#00f5d4", "#041820"];
      const r = 13.5 * esc;
      c.fillStyle = "rgba(0,0,0,.78)"; c.beginPath(); c.arc(x, y + 1.5, r + 1.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = bg; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.font = F(14.5 * esc, 700); c.textAlign = "center"; c.fillStyle = fg; c.fillText(txt, x, y + 5 * esc);
    } else if (esPsCara) {
      // Botón DualSense PS5: círculo oscuro con geometría vectorial luminosa (✕ azul, ○ rojo, □ rosa, △ verde)
      const r = 14 * esc;
      const colSim = tipo === "PS_X" ? "#5ca8ff" : tipo === "PS_O" ? "#ff6473" : tipo === "PS_S" ? "#e87aff" : "#3ee0a8";
      c.fillStyle = "#121926"; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = colSim; c.lineWidth = 1.8 * esc; c.stroke();
      c.beginPath();
      const s = 5.4 * esc;
      if (tipo === "PS_X") {
        c.moveTo(x - s, y - s); c.lineTo(x + s, y + s);
        c.moveTo(x + s, y - s); c.lineTo(x - s, y + s);
      } else if (tipo === "PS_O") {
        c.arc(x, y, s * 1.05, 0, Math.PI * 2);
      } else if (tipo === "PS_S") {
        c.rect(x - s, y - s, s * 2, s * 2);
      } else {
        c.moveTo(x, y - s * 1.15); c.lineTo(x + s * 1.1, y + s * 0.9); c.lineTo(x - s * 1.1, y + s * 0.9); c.closePath();
      }
      c.lineWidth = 2.1 * esc; c.stroke();
    } else {
      // Gatillos (LT/RT / L2/R2), Bumpers (LB/RB / L1/R1) y Teclas: placa técnica biselada
      const esTrig = tipo === "TRIGGER" || tipo === "PS_TRIG";
      const esBump = tipo === "BUMPER" || tipo === "PS_BUMP";
      const bg = esTrig ? "#ffb347" : esBump ? "#dceaf5" : "#00f5d4";
      const fg = esTrig ? "#1c0f00" : "#05131e";
      const w = Math.max(32 * esc, (txt.length * 8.4 + 13) * esc), h = 25 * esc;
      cajaBisel(c, x - w / 2, y - h / 2, w, h, 5 * esc);
      c.fillStyle = bg; c.fill();
      c.font = F(12.8 * esc, 700); c.textAlign = "center"; c.fillStyle = fg; c.fillText(txt, x, y + 4.5 * esc);
    }
    c.restore();
  }

  function dibujar(c, d) {
    const W = d.W, H = d.H, s = d.s, ar = d.armas, et = d.etiquetas;
    c.clearRect(0, 0, W, H);
    const esc = Math.max(0.82, Math.min(1.25, Math.min(W, H) / 800)), m = 18 * esc;

    // 1. Avisos de proximidad de terreno/obstáculo y daño
    if (d.pared.prox > 0) {
      const cx = W / 2 + d.pared.x * W / 2, cy = H / 2 + d.pared.y * H / 2, R = Math.max(W, H) * 0.52;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, alfa(HC.red, 0.45 * d.pared.prox)); g.addColorStop(1, alfa(HC.red, 0));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (d.dano > 0) {
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, "rgba(255,30,60,0)"); g.addColorStop(1, `rgba(255,30,60,${0.6 * d.dano})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }

    // 2. Arriba Izquierda: Puntaje en fuente Chakra Petch cursiva + Cañón + Multiplicador de Racha
    texto(c, String(Math.round(d.puntosVis)).padStart(6, "0"), m, m + 31 * esc, "#ffffff", 35 * esc, "left", 700, true);
    texto(c, `// ${d.armaCfg.nombre}`, m, m + 51 * esc, d.armaCfg.color || HC.cyan, 13.5 * esc, "left", 700, false);
    if (d.racha.mult > 1) {
      const rx = m + 128 * esc, ry = m + 38 * esc;
      texto(c, `RACHA ×${d.racha.mult.toFixed(1)}`, rx, ry + 13 * esc, HC.gold, 14.5 * esc, "left", 700, true);
      c.fillStyle = "rgba(255,255,255,.15)"; c.fillRect(rx, ry + 18 * esc, 88 * esc, 3 * esc);
      c.fillStyle = HC.gold; c.fillRect(rx, ry + 18 * esc, 88 * esc * d.racha.frac, 3 * esc);
    }

    // 3. Arriba Derecha: Barra técnica biselada de ENERGÍA / ESCUDO
    const bw = Math.min(235 * esc, W * 0.31), bh = 17 * esc, bx = W - m - bw, by = m + 18 * esc, pc = TH.clamp(s.E / s.Emax, 0, 1);
    const enEscudo = ar.escudo.t > 0;
    const colB = enEscudo ? "#38e8ff" : pc < 0.22 ? HC.red : pc < 0.45 ? HC.amber : HC.cyan;
    texto(c, enEscudo ? "ESCUDO ACTIVO" : "ENERGÍA CASCO", bx, by - 5 * esc, colB, 12 * esc, "left", 700, false);
    texto(c, `${Math.ceil(pc * 100)}%`, bx + bw, by - 5 * esc, "#ffffff", 15 * esc, "right", 700, true);
    cajaBisel(c, bx, by, bw, bh, 6 * esc);
    c.fillStyle = "rgba(4,10,20,.84)"; c.fill();
    c.strokeStyle = d.golpe && d.golpe.t > 0 ? HC.red : alfa(colB, 0.72); c.lineWidth = enEscudo ? 2.2 : 1.4; c.stroke();
    if (!(pc < 0.2 && (d.t % 0.42) < 0.18) && pc > 0.01) {
      cajaBisel(c, bx + 2, by + 2, Math.max(6, (bw - 4) * pc), bh - 4, 4 * esc);
      c.fillStyle = colB; c.fill();
    }

    // 4. Arriba Centro: Guardián IA o Progreso del Sector
    const xIzq = m + 154 * esc, xDer = bx - 14 * esc, anchoHueco = Math.max(90, xDer - xIzq);
    const cxTop = W > 860 ? W / 2 : (xIzq + xDer) / 2;
    if (d.jefe && !d.jefe.destruido && d.jefe.dist < 145) {
      const jw = Math.min(340 * esc, anchoHueco - 8), jx = cxTop - jw / 2, jy = m + 8 * esc;
      texto(c, `ALERTA // ${d.jefe.nombre.toUpperCase()}`, cxTop, jy + 8 * esc, HC.red, 13.5 * esc, "center", 700, true, anchoHueco);
      cajaBisel(c, jx, jy + 14 * esc, jw, 12 * esc, 5 * esc);
      c.fillStyle = "rgba(12,5,14,.88)"; c.fill(); c.strokeStyle = alfa(HC.red, 0.75); c.lineWidth = 1.4; c.stroke();
      const fw = (jw - 4) * TH.clamp(d.jefe.vida / d.jefe.vidaMax, 0, 1);
      if (fw > 2) { cajaBisel(c, jx + 2, jy + 16 * esc, fw, 8 * esc, 3 * esc); c.fillStyle = HC.red; c.fill(); }
    } else {
      const pw = Math.min(240 * esc, anchoHueco - 10), px = cxTop - pw / 2, py = m + 18 * esc, fr = TH.clamp(d.sAv / d.L, 0, 1);
      texto(c, `SECTOR 0${d.nivelNum} // ${d.mundoNombre.toUpperCase()}`, cxTop, py - 5 * esc, "rgba(225,244,255,.85)", 12.5 * esc, "center", 700, false, anchoHueco - 4);
      c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(px, py + 3 * esc, pw, 3 * esc);
      c.fillStyle = HC.cyan; c.fillRect(px, py + 3 * esc, pw * fr, 3 * esc);
      rombo(c, px + pw * fr, py + 4.5 * esc, 4.5 * esc, "#ffffff", 1.8);
    }

    // 5. Marcadores angulares sobre Invasores
    d.proy.forEach(h => {
      if (h.fuera) {
        c.save(); c.translate(h.x, h.y); c.rotate(h.ang);
        c.fillStyle = h.col; c.beginPath(); c.moveTo(13, 0); c.lineTo(-6.5, -6.5); c.lineTo(-3, 0); c.lineTo(-6.5, 6.5); c.closePath(); c.fill();
        c.restore(); return;
      }
      if (h.vida < h.vidaMax && !h.esJefe) {
        const vw = Math.max(30, h.r * 1.45);
        c.fillStyle = "rgba(0,0,0,.8)"; c.fillRect(h.x - vw / 2 - 1, h.y - h.r - 11, vw + 2, 5);
        c.fillStyle = h.col; c.fillRect(h.x - vw / 2, h.y - h.r - 10, vw * TH.clamp(h.vida / h.vidaMax, 0, 1), 3);
      }
      if (h.fijado) {
        const rr = h.r + 9;
        rombo(c, h.x, h.y, rr, HC.amber, 2.4);
        texto(c, "BLANCO FIJADO", h.x, h.y - rr - 7, HC.amber, 11.5 * esc, "center", 700, true);
      } else if (h.enPicado) {
        // Aviso de invasor lanzándose en picado agresivo
        rombo(c, h.x, h.y, h.r + 6, HC.red, 1.8);
      }
    });

    // 5b. Etiquetas discretas sobre los poderes cercanos del mapa (para ubicarlos y cogerlos o dispararles)
    if (d.proyPod) {
      d.proyPod.forEach(po => {
        const op = TH.clamp(1 - (po.d - 45) / 75, 0.25, 0.88);
        c.save(); c.globalAlpha = op;
        rombo(c, po.x, po.y, 7.5 * esc, po.col, 1.5);
        texto(c, po.nom, po.x, po.y - 12 * esc, po.col, 10.5 * esc, "center", 700, false);
        c.restore();
      });
    }

    // 6. Textos flotantes 3D limpios (sin jerga confusa)
    if (d.popups) {
      d.popups.forEach(p => {
        const k = TH.clamp(p.t / p.t0, 0, 1);
        c.save(); c.globalAlpha = Math.min(1, k * 1.5);
        texto(c, p.txt, p.x, p.y - (1 - k) * 28, p.col, 15.5 * esc, "center", 700, true);
        c.restore();
      });
    }

    // 7. Mira como en el simulador de SIATA: «W» verde de la nave (hacia dónde va) y cruz ámbar del arma
    //    (hacia dónde dispara). Al apuntar, la cruz se vuelve dorada; con blanco enganchado aparece un rombo girando.
    {
      const mc = d.miraCerca && d.miraCerca.ok ? d.miraCerca : { x: W / 2, y: H / 2 };
      // sutil: más pequeña, trazo fino y semitransparente (Juan Pablo la veía demasiado)
      c.save(); c.globalAlpha = 0.5;
      trazarContraste(c, "#8cffc1", 1.4, () => {
        const x = mc.x, y = mc.y;
        c.moveTo(x - 30 * esc, y); c.lineTo(x - 13 * esc, y); c.lineTo(x - 6.5 * esc, y + 5.5 * esc); c.lineTo(x, y);
        c.lineTo(x + 6.5 * esc, y + 5.5 * esc); c.lineTo(x + 13 * esc, y); c.lineTo(x + 30 * esc, y);
      });
      c.restore();
    }
    if (d.mira && d.mira.ok) {
      const mx = d.mira.x, my = d.mira.y, colM = d.apuntandoLT || d.mira.enganchado ? HC.gold : HC.amber;
      // Con blanco fijado la cruz se cambia por un círculo fino (la cruz encima del rombo del blanco se veía saturada)
      c.save();
      if (d.mira.enganchado) {
        c.globalAlpha = 0.75;
        trazarContraste(c, HC.gold, 1.3, () => { c.arc(mx, my, 9 * esc, 0, Math.PI * 2); });
        c.fillStyle = HC.gold; c.fillRect(mx - 1.2, my - 1.2, 2.4, 2.4);
      } else {
        c.globalAlpha = d.apuntandoLT ? 0.85 : 0.6;
        trazarContraste(c, colM, 1.5, () => {
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([sx, sy]) => { c.moveTo(mx + sx * 5 * esc, my + sy * 5 * esc); c.lineTo(mx + sx * 12 * esc, my + sy * 12 * esc); });
        });
        c.fillStyle = colM; c.fillRect(mx - 1.5, my - 1.5, 3, 3);
      }
      c.restore();
      if (d.hitT > 0) {
        const hr = 11 * esc;
        trazarContraste(c, "#ffffff", 2.4, () => {
          c.moveTo(mx - hr, my - hr); c.lineTo(mx - 4, my - 4); c.moveTo(mx + hr, my - hr); c.lineTo(mx + 4, my - 4);
          c.moveTo(mx - hr, my + hr); c.lineTo(mx - 4, my + 4); c.moveTo(mx + hr, my + hr); c.lineTo(mx + 4, my + 4);
        });
      }
    }

    // 8. Barra inferior minimalista: velocidad/modo a la izquierda, poderes activos al centro (solo mientras duran)
    //    y misiles a la derecha. Sin módulos pesados ni teclas de poderes (los poderes se cogen y se activan solos).
    const baseY = H - m - 8 * esc;
    const wAla = s.w || 0;
    const txtVel = `${ar.vel.toFixed(0)} M/S`;
    texto(c, txtVel, m + 4 * esc, baseY - 2 * esc, wAla > 0.72 ? HC.cyan : "#dbeeff", 14.5 * esc, "left", 700, false);
    iconoModo(c, m + 4 * esc + c.measureText(txtVel).width + 22 * esc, baseY - 7 * esc, 9.5 * esc, wAla);

    // Poderes activos (solo aparecen cuando acabas de coger uno en el mapa, con barra de duración limpia)
    const activos = [];
    if (ar.escudo.t > 0) activos.push({ nom: "ESCUDO", t: ar.escudo.t, dur: ar.escudo.dur, col: ar.escudo.col });
    if (ar.sobre.t > 0)  activos.push({ nom: "ATAQUE ×2", t: ar.sobre.t, dur: ar.sobre.dur, col: ar.sobre.col });
    if (ar.hiper.t > 0)  activos.push({ nom: "HIPER-TURBO", t: ar.hiper.t, dur: ar.hiper.dur, col: ar.hiper.col });
    if (activos.length) {
      const pw = 148 * esc, ph = 28 * esc, gap = 10 * esc;
      const totW = activos.length * pw + (activos.length - 1) * gap;
      let ax = (W - totW) / 2, ay = H - m - ph;
      activos.forEach(ac => {
        cajaBisel(c, ax, ay, pw, ph, 6 * esc);
        c.fillStyle = "rgba(6,13,24,.78)"; c.fill();
        c.strokeStyle = alfa(ac.col, 0.75); c.lineWidth = 1.2; c.stroke();
        const fr = TH.clamp(ac.t / Math.max(0.1, ac.dur), 0, 1);
        c.fillStyle = ac.col; c.fillRect(ax + 4 * esc, ay + ph - 3 * esc, (pw - 8 * esc) * fr, 2.5 * esc);
        texto(c, ac.nom, ax + 10 * esc, ay + 16 * esc, "#ffffff", 11.5 * esc, "left", 700, false);
        texto(c, `${ac.t.toFixed(1)}S`, ax + pw - 10 * esc, ay + 16 * esc, ac.col, 11.5 * esc, "right", 700, true);
        ax += pw + gap;
      });
    }

    // Misiles disponibles a la derecha (discreto)
    if (et.familia !== "tactil") {
      const colMis = ar.misiles > 0 ? HC.green : "rgba(200,220,235,.35)";
      texto(c, `MISIL ×${ar.misiles}  [${et.misil[0]}]`, W - m - 4 * esc, baseY - 2 * esc, colMis, 13.5 * esc, "right", 700, ar.misiles > 0);
    }

    if (d.msg && d.msg.t > 0) {
      c.save(); c.globalAlpha = Math.min(1, d.msg.t * 1.5);
      texto(c, d.msg.txt, W / 2, H * 0.22, d.msg.col || "#ffffff", 21 * esc, "center", 700, true, W - 40);
      c.restore();
    }
  }

  return { dibujar };
})();
