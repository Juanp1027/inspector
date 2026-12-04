// HUD sci-fi táctico: paneles biselados de cristal, iconos vectoriales, botones adaptativos Xbox / Teclado,
// indicador dinámico VTOL ⇄ MODO ALA, multi-fijación, textos flotantes 3D y mira de alto contraste.
TH.HUD = (function () {
  const HC = {
    cyan: "#38f2d2", amber: "#ffb347", red: "#ff5263", gold: "#ffe14a", ink: "#eef9f7",
    dim: "rgba(215,240,238,.58)", panel: "rgba(6,15,22,.74)", line: "rgba(56,242,210,.34)", dark: "rgba(3,8,12,.88)"
  };
  const FUi = (px, w) => `${w || 700} ${px}px "Chakra Petch", system-ui, sans-serif`;
  const FMo = (px, w) => `${w || 700} ${px}px "JetBrains Mono", ui-monospace, Consolas, monospace`;

  function alfa(hex, a) {
    if (hex.startsWith("rgb")) return hex;
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function texto(c, t, x, y, col, px, al, w, mono) {
    c.font = mono ? FMo(px, w) : FUi(px, w);
    c.textAlign = al || "left";
    c.lineWidth = Math.max(2.5, px * 0.16);
    c.strokeStyle = "rgba(2,8,12,.86)";
    c.lineJoin = "round";
    c.strokeText(t, x, y);
    c.fillStyle = col;
    c.fillText(t, x, y);
  }

  // Caja con esquinas biseladas estilo cabina moderna
  function bisel(c, x, y, w, h, cut) {
    const k = Math.min(cut || 8, w * 0.25, h * 0.4);
    c.beginPath();
    c.moveTo(x + k, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - k);
    c.lineTo(x + w - k, y + h); c.lineTo(x, y + h); c.lineTo(x, y + k);
    c.closePath();
  }

  // Trazo doble con sombra oscura para que la mira se lea igual sobre túnel oscuro o cielo naranja brillante
  function trazarContraste(c, col, lw, fn) {
    c.save();
    c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = "rgba(3,9,14,.85)"; c.lineWidth = lw + 2.6;
    c.beginPath(); fn(); c.stroke();
    c.strokeStyle = col; c.lineWidth = lw;
    c.beginPath(); fn(); c.stroke();
    c.restore();
  }

  function esquinas(c, x, y, r, col, lw) {
    const k = r * 0.44;
    trazarContraste(c, col, lw || 2.2, () => {
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        c.moveTo(x + sx * r, y + sy * (r - k)); c.lineTo(x + sx * r, y + sy * r); c.lineTo(x + sx * (r - k), y + sy * r);
      });
    });
  }

  function rombo(c, x, y, r, col, lw) {
    trazarContraste(c, col, lw || 2, () => {
      c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath();
    });
  }

  function bordeLuz(c, W, H, dx, dy, col, a) {
    const cx = W / 2 + dx * W / 2, cy = H / 2 + dy * H / 2, R = Math.max(W, H) * 0.55;
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, alfa(col, a)); g.addColorStop(1, alfa(col, 0));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  // Iconos vectoriales limpios para las 5 ranuras de armas y poderes
  function iconoArma(c, tipo, cx, cy, s, col) {
    c.save(); c.translate(cx, cy); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.8 * s; c.lineJoin = "round";
    if (tipo === "misil") {
      c.beginPath(); c.moveTo(0, -9 * s); c.lineTo(4 * s, -2 * s); c.lineTo(4 * s, 6 * s); c.lineTo(7 * s, 9 * s);
      c.lineTo(-7 * s, 9 * s); c.lineTo(-4 * s, 6 * s); c.lineTo(-4 * s, -2 * s); c.closePath(); c.stroke();
    } else if (tipo === "racimo") {
      [[-5, -2], [5, -2], [-2.5, 5], [2.5, 5]].forEach(([ox, oy]) => {
        c.beginPath(); c.moveTo(ox * s, (oy - 4.5) * s); c.lineTo((ox + 2.2) * s, (oy + 2.5) * s); c.lineTo((ox - 2.2) * s, (oy + 2.5) * s); c.closePath(); c.fill();
      });
    } else if (tipo === "escudo") {
      c.beginPath(); c.moveTo(0, -9 * s); c.lineTo(8 * s, -5 * s); c.lineTo(7 * s, 3 * s); c.lineTo(0, 9.5 * s);
      c.lineTo(-7 * s, 3 * s); c.lineTo(-8 * s, -5 * s); c.closePath(); c.stroke();
    } else if (tipo === "ataque") {
      c.beginPath(); c.moveTo(2 * s, -9.5 * s); c.lineTo(-5 * s, 1 * s); c.lineTo(1 * s, 1 * s);
      c.lineTo(-2 * s, 9.5 * s); c.lineTo(6 * s, -1 * s); c.lineTo(0, -1 * s); c.closePath(); c.fill();
    } else if (tipo === "hiper") {
      [-4, 1, 6].forEach(oy => {
        c.beginPath(); c.moveTo(-6 * s, (oy + 3) * s); c.lineTo(0, (oy - 3) * s); c.lineTo(6 * s, (oy + 3) * s); c.stroke();
      });
    }
    c.restore();
  }

  function dibujar(c, d) {
    const W = d.W, H = d.H, s = d.s, J = d.J, ar = d.armas;
    c.clearRect(0, 0, W, H);
    const esc = Math.max(0.76, Math.min(1.22, Math.min(W, H) / 820)), m = 16 * esc;

    // 1. Avisos suaves de borde: proximidad de pared, viñeta de poder activo o daño (sin marcos rectangulares duros)
    if (d.pared.prox > 0) bordeLuz(c, W, H, d.pared.x, d.pared.y, "#ff3b30", 0.5 * d.pared.prox);
    const activos = [["ESCUDO", ar.escudo], ["SOBRECARGA", ar.sobre], ["HIPERVELOCIDAD", ar.hiper]].filter(([, p]) => p.t > 0);
    if (activos.length) {
      const colP = activos[activos.length - 1][1].col;
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.72);
      g.addColorStop(0, alfa(colP, 0)); g.addColorStop(1, alfa(colP, 0.18 + 0.06 * Math.sin(d.t * 7)));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (d.dano > 0) {
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, "rgba(255,35,45,0)"); g.addColorStop(1, `rgba(255,35,45,${0.65 * d.dano})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }

    // 2. Arriba Izquierda: Panel biselado de Puntaje + Racha + Ruta Crítica
    const pW = 196 * esc, pH = 56 * esc;
    bisel(c, m, m, pW, pH, 10 * esc);
    c.fillStyle = HC.panel; c.fill(); c.strokeStyle = HC.line; c.lineWidth = 1.4; c.stroke();
    texto(c, "PUNTOS", m + 12 * esc, m + 17 * esc, HC.cyan, 10 * esc, "left", 700, true);
    texto(c, Math.round(d.puntosVis).toLocaleString("es-CO"), m + 12 * esc, m + 44 * esc, "#ffffff", 27 * esc, "left", 800, true);

    if (d.racha.mult > 1) {
      const rx = m, ry = m + pH + 7 * esc, rw = 148 * esc, rh = 24 * esc;
      bisel(c, rx, ry, rw, rh, 6 * esc);
      c.fillStyle = "rgba(38,28,6,.82)"; c.fill(); c.strokeStyle = HC.gold; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = alfa(HC.gold, 0.26); c.fillRect(rx + 2, ry + rh - 4 * esc, (rw - 4) * d.racha.frac, 3 * esc);
      texto(c, `RACHA ×${d.racha.mult.toFixed(2)}`, rx + 10 * esc, ry + 16 * esc, HC.gold, 12 * esc, "left", 800, true);
    }
    if (d.enCritica) {
      const cyCr = m + pH + (d.racha.mult > 1 ? 37 : 8) * esc;
      texto(c, `⚡ RUTA CRÍTICA ×${CONFIG.puntaje.multiplicador_ruta_critica}`, m + 4 * esc, cyCr + 12 * esc, "#ff5ce1", 12 * esc, "left", 800, true);
    }

    // 3. Arriba Centro: Progreso del Sector con marcas de bifurcación
    const barW = Math.min(310 * esc, W - 2 * (235 * esc + 2 * m));
    if (barW > 90) {
      const bx0 = (W - barW) / 2, by0 = m + 16 * esc, fr = TH.clamp(d.sAv / d.L, 0, 1);
      bisel(c, bx0 - 14 * esc, m, barW + 28 * esc, 38 * esc, 8 * esc);
      c.fillStyle = "rgba(6,15,22,.62)"; c.fill();
      c.fillStyle = "rgba(255,255,255,.14)"; c.fillRect(bx0, by0, barW, 4 * esc);
      // Marcas de bifurcaciones
      (d.bifs || []).forEach(b => {
        const u0 = b.s0 / d.L, u1 = b.s1 / d.L;
        c.fillStyle = "rgba(255,92,225,.45)";
        c.fillRect(bx0 + barW * u0, by0 - 2 * esc, barW * (u1 - u0), 8 * esc);
      });
      c.fillStyle = HC.cyan; c.fillRect(bx0, by0, barW * fr, 4 * esc);
      rombo(c, bx0 + barW * fr, by0 + 2 * esc, 5.5 * esc, "#ffffff", 2);
      texto(c, `${Math.max(0, Math.round(d.L - d.sAv))} m a meta`, W / 2, m + 33 * esc, HC.dim, 10.5 * esc, "center", 600, true);
    }
    if (d.avisoBif) {
      texto(c, d.avisoBif, W / 2, m + 56 * esc, "#ff7ae8", 13 * esc, "center", 800, true);
    }

    // 4. Arriba Derecha: Barra biselada de Batería / Escudo
    const bw = 228 * esc, bh = 46 * esc, bx = W - m - bw, by = m, pc = TH.clamp(s.E / s.Emax, 0, 1);
    const colB = ar.escudo.t > 0 ? "#38e8ff" : pc < 0.22 ? HC.red : pc < 0.45 ? HC.amber : HC.cyan;
    const golpe = d.golpe && d.golpe.t > 0, recarga = d.recarga && d.recarga.t > 0;
    bisel(c, bx, by, bw, bh, 10 * esc);
    c.fillStyle = HC.panel; c.fill();
    c.strokeStyle = golpe ? HC.red : recarga ? "#66ffaa" : alfa(colB, 0.65);
    c.lineWidth = golpe || ar.escudo.t > 0 ? 2.4 : 1.4; c.stroke();

    texto(c, ar.escudo.t > 0 ? "ESCUDO ACTIVO" : "ENERGÍA", bx + 12 * esc, by + 16 * esc, colB, 10 * esc, "left", 700, true);
    texto(c, `${Math.ceil(pc * 100)}%`, bx + bw - 12 * esc, by + 17 * esc, "#ffffff", 14 * esc, "right", 800, true);

    const sx0 = bx + 12 * esc, sy0 = by + 24 * esc, sw = bw - 24 * esc, sh = 13 * esc;
    c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(sx0, sy0, sw, sh);
    if (!(pc < 0.2 && (d.t % 0.46) < 0.2) && !(golpe && (d.t % 0.14) < 0.07)) {
      c.fillStyle = colB; c.fillRect(sx0 + 1, sy0 + 1, (sw - 2) * pc, sh - 2);
    }
    for (let k = 1; k < 10; k++) { c.fillStyle = "rgba(4,10,14,.7)"; c.fillRect(sx0 + sw * k / 10, sy0, 2, sh); }
    if (golpe) texto(c, `−${d.golpe.pct.toFixed(0)}%`, bx + bw - 6 * esc, by + bh + 20 * esc, HC.red, 17 * esc, "right", 800, true);
    else if (recarga) texto(c, `+${d.recarga.pct.toFixed(0)}% ENERGÍA`, bx + bw - 6 * esc, by + bh + 20 * esc, "#5cffb0", 14 * esc, "right", 800, true);
    if (pc < 0.22) texto(c, "⚠ BATERÍA CRÍTICA", bx + bw - 6 * esc, by + bh + (golpe ? 38 : 20) * esc, HC.red, 12 * esc, "right", 800, true);

    // 5. Marcadores de Hallazgos en mundo y Multi-fijación
    d.contactos.forEach(k => rombo(c, k.x, k.y, 6.5 * esc, `rgba(235,250,248,${0.38 + 0.28 * Math.sin(d.t * 5)})`, 1.6));
    d.proy.forEach(h => {
      const col = h.col;
      if (h.fuera) {
        c.save(); c.translate(h.x, h.y); c.rotate(h.ang);
        c.fillStyle = "rgba(0,0,0,.75)"; c.beginPath(); c.moveTo(16, 0); c.lineTo(-8, -9); c.lineTo(-8, 9); c.closePath(); c.fill();
        c.fillStyle = col; c.beginPath(); c.moveTo(14, 0); c.lineTo(-7, -7.5); c.lineTo(-7, 7.5); c.closePath(); c.fill();
        c.restore(); return;
      }
      if (h.detectado) {
        esquinas(c, h.x, h.y, h.r, col, 2.3);
        const vw = Math.max(32, h.r * 1.5);
        c.fillStyle = "rgba(2,8,12,.78)"; c.fillRect(h.x - vw / 2 - 1, h.y + h.r + 5, vw + 2, 6);
        c.fillStyle = col; c.fillRect(h.x - vw / 2, h.y + h.r + 6, vw * TH.clamp(h.vida / h.vidaMax, 0, 1), 4);
        if (h.nota) texto(c, h.nota, h.x + h.r + 6 * esc, h.y - h.r + 8 * esc, col, 11 * esc, "left", 800, true);
      } else if (h.prog > 0) {
        const rr = h.r * (1.55 - 0.55 * h.prog);
        esquinas(c, h.x, h.y, rr, col, 2);
        trazarContraste(c, col, 2.6, () => c.arc(h.x, h.y, rr + 5 * esc, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * h.prog));
      }
      if (h.ordenFijado > 0) {
        c.save(); c.translate(h.x, h.y); c.rotate(d.t * 2.6);
        rombo(c, 0, 0, h.r + 8 * esc, HC.gold, 2.4);
        c.restore();
        texto(c, `FIJADO #${h.ordenFijado}`, h.x, h.y - h.r - 10 * esc, HC.gold, 10.5 * esc, "center", 800, true);
      }
    });

    // 6. Centro: Símbolo «W» de actitud + Retícula de alto contraste
    const cx = W / 2, cy = H / 2;
    trazarContraste(c, "rgba(56,242,210,.78)", 2.2, () => {
      c.moveTo(cx - 38 * esc, cy); c.lineTo(cx - 16 * esc, cy); c.lineTo(cx - 8 * esc, cy + 7 * esc);
      c.lineTo(cx, cy); c.lineTo(cx + 8 * esc, cy + 7 * esc); c.lineTo(cx + 16 * esc, cy); c.lineTo(cx + 38 * esc, cy);
    });

    const a = d.mira, colM = a.fijado ? HC.gold : HC.amber;
    trazarContraste(c, colM, 2.4, () => {
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([sx, sy]) => {
        c.moveTo(a.x + sx * 8 * esc, a.y + sy * 8 * esc); c.lineTo(a.x + sx * 18 * esc, a.y + sy * 18 * esc);
      });
    });
    c.fillStyle = "rgba(0,0,0,.85)"; c.fillRect(a.x - 3.5, a.y - 3.5, 7, 7);
    c.fillStyle = colM; c.fillRect(a.x - 2.2, a.y - 2.2, 4.4, 4.4);

    if (d.escaneando) {
      trazarContraste(c, alfa(HC.cyan, 0.72), 1.8, () => {
        c.arc(a.x, a.y, d.radioCono, 0, Math.PI * 2);
      });
      if (d.calidad) {
        const q = d.calidad, cq = q.v >= 0.72 ? HC.cyan : q.v >= 0.44 ? HC.gold : HC.red;
        texto(c, `NOTA ${q.nota}`, a.x + 26 * esc, a.y - 6 * esc, cq, 19 * esc, "left", 800, false);
        if (q.consejo) texto(c, q.consejo, a.x + 26 * esc, a.y + 12 * esc, cq, 11 * esc, "left", 700, true);
      }
    }

    // 7. Textos flotantes 3D proyectados (+puntos, rasante, energía) y avisos centrales
    (d.popups || []).forEach(p => {
      const k = TH.clamp(p.t / p.t0, 0, 1);
      c.save(); c.globalAlpha = Math.min(1, k * 1.6);
      texto(c, p.txt, p.x, p.y - (1 - k) * 34 * esc, p.col, 15 * esc, "center", 800, false);
      c.restore();
    });
    if (d.msg.t > 0) {
      c.save(); c.globalAlpha = Math.min(1, d.msg.t / 0.35);
      texto(c, d.msg.txt, W / 2, H * 0.25, d.msg.col || HC.cyan, 19 * esc, "center", 800, false);
      c.restore();
    }

    // 8. Abajo: Píldoras de Poderes Activos + Velocímetro + Modo VTOL/ALA + 5 Ranuras Vectoriales
    const n = 5, cw = 104 * esc, ch = 50 * esc, gap = 8 * esc, tw = n * cw + (n - 1) * gap, x0 = (W - tw) / 2, y0 = H - m - ch;

    // Poderes activos encima del velocímetro
    if (activos.length) {
      activos.forEach(([nom, p], idx) => {
        const pw2 = 168 * esc, ph2 = 22 * esc, px2 = W / 2 - pw2 / 2, py2 = y0 - 72 * esc - idx * 26 * esc;
        bisel(c, px2, py2, pw2, ph2, 6 * esc);
        c.fillStyle = "rgba(5,12,18,.85)"; c.fill(); c.strokeStyle = p.col; c.lineWidth = 1.6; c.stroke();
        c.fillStyle = alfa(p.col, 0.32); c.fillRect(px2 + 2, py2 + 2, (pw2 - 4) * TH.clamp(p.t / p.dur, 0, 1), ph2 - 4);
        texto(c, `${nom} · ${p.t.toFixed(1)}s`, W / 2, py2 + 15 * esc, "#ffffff", 11 * esc, "center", 800, true);
      });
    }

    // Velocímetro + Indicador dinámico VTOL / TRANSICIÓN / MODO ALA
    const enHiper = ar.hiper.t > 0, wAla = s.w || 0;
    const modoTxt = enHiper ? "HIPERVELOCIDAD" : wAla > 0.8 ? "MODO ALA · EFICIENTE" : wAla > 0.15 ? "TRANSICIÓN" : "MODO VTOL";
    const modoCol = enHiper ? "#66ffd9" : wAla > 0.8 ? HC.cyan : wAla > 0.15 ? HC.gold : HC.amber;
    texto(c, ar.vel.toFixed(0), W / 2 - 42 * esc, y0 - 20 * esc, "#ffffff", (enHiper ? 36 : 30) * esc, "right", 800, true);
    texto(c, "m/s", W / 2 - 36 * esc, y0 - 20 * esc, HC.dim, 11 * esc, "left", 700, true);

    const mx0 = W / 2 + 6 * esc, my0 = y0 - 36 * esc, mw = 136 * esc, mh = 20 * esc;
    bisel(c, mx0, my0, mw, mh, 5 * esc);
    c.fillStyle = "rgba(6,15,22,.78)"; c.fill(); c.strokeStyle = alfa(modoCol, 0.65); c.lineWidth = 1.2; c.stroke();
    c.fillStyle = alfa(modoCol, 0.25); c.fillRect(mx0 + 2, my0 + 2, (mw - 4) * (enHiper ? 1 : wAla), mh - 4);
    texto(c, modoTxt, mx0 + mw / 2, my0 + 14 * esc, modoCol, 9.5 * esc, "center", 800, true);

    // Barra general de carga de poderes
    c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(x0, y0 - 9 * esc, tw, 4 * esc);
    c.fillStyle = HC.gold; c.fillRect(x0, y0 - 9 * esc, tw * TH.clamp(ar.poder / ar.poderMax, 0, 1), 4 * esc);

    // Ranuras de armas y poderes con botón adaptativo (Xbox vs Teclado)
    const usarPad = d.modoEntrada === "pad";
    const colXbox = { A: "#3ad968", X: "#45a6ff", B: "#ff5757", LB: "#d2e0e6", RB: "#d2e0e6" };
    const ranura = (i, btnPad, btnTec, nom, icono, col, estado, frac, pips) => {
      const x = x0 + i * (cw + gap), on = estado !== "off";
      bisel(c, x, y0, cw, ch, 8 * esc);
      c.fillStyle = estado === "activo" ? alfa(col, 0.3) : on ? "rgba(9,24,32,.84)" : "rgba(5,12,18,.62)";
      c.fill();
      c.strokeStyle = estado === "listo" ? col : on ? alfa(col, 0.72) : "rgba(255,255,255,.13)";
      c.lineWidth = estado === "listo" ? 2 + 0.6 * Math.sin(d.t * 7) : 1.3;
      c.stroke();

      if (estado === "activo" || frac > 0) {
        c.fillStyle = col;
        c.fillRect(x + 4 * esc, y0 + ch - 4.5 * esc, (cw - 8 * esc) * TH.clamp(frac, 0, 1), 3 * esc);
      }

      iconoArma(c, icono, x + 20 * esc, y0 + ch / 2, esc * 0.95, on ? col : "rgba(180,205,205,.3)");

      // Insignia de tecla o botón del mando
      const lbl = usarPad ? btnPad : btnTec;
      const bCol = usarPad ? (colXbox[btnPad] || col) : HC.cyan;
      const kw = Math.max(18 * esc, (lbl.length * 7 + 8) * esc), kh = 15 * esc, kx = x + 38 * esc, ky = y0 + 7 * esc;
      c.fillStyle = on ? alfa(bCol, 0.22) : "rgba(255,255,255,.06)";
      c.fillRect(kx, ky, kw, kh);
      c.strokeStyle = on ? bCol : "rgba(255,255,255,.18)"; c.lineWidth = 1; c.strokeRect(kx, ky, kw, kh);
      texto(c, lbl, kx + kw / 2, ky + 11.5 * esc, on ? "#ffffff" : HC.dim, 9.5 * esc, "center", 800, true);

      texto(c, nom, x + 38 * esc, y0 + 39 * esc, on ? "#eef9f7" : "rgba(170,195,195,.38)", 10.5 * esc, "left", 700, false);

      if (pips) {
        for (let k = 0; k < pips[1]; k++) {
          c.fillStyle = k < pips[0] ? col : "rgba(255,255,255,.14)";
          c.fillRect(x + cw - 9 * esc - (pips[1] - 1 - k) * 7.5 * esc, y0 + 8 * esc, 5 * esc, 10 * esc);
        }
      }
    };

    const pod = p => p.t > 0 ? "activo" : ar.poder >= p.costo ? "listo" : "off";
    const fCarga = p => p.t > 0 ? p.t / p.dur : TH.clamp(ar.poder / p.costo, 0, 0.99);
    const K = CONFIG.controles.teclado, limp = k => k.replace(/^Key/, "");
    ranura(0, "A", limp(K.misil_guiado), "MISIL", "misil", ar.colG, ar.misiles.guiado > 0 ? "on" : "off", 0, [ar.misiles.guiado, ar.maxMis.guiado]);
    ranura(1, "X", limp(K.misil_racimo), "RACIMO", "racimo", ar.colR, ar.misiles.racimo > 0 ? "on" : "off", 0, [ar.misiles.racimo, ar.maxMis.racimo]);
    ranura(2, "LB", limp(K.escudo), "ESCUDO", "escudo", ar.escudo.col, pod(ar.escudo), fCarga(ar.escudo));
    ranura(3, "RB", limp(K.sobrecarga), "ATAQUE", "ataque", ar.sobre.col, pod(ar.sobre), fCarga(ar.sobre));
    ranura(4, "B", limp(K.hipervelocidad), "HIPER", "hiper", ar.hiper.col, pod(ar.hiper), fCarga(ar.hiper));
  }

  return { dibujar };
})();
