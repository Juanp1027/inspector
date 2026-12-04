// HUD de videojuego, simple y de lectura rápida, con la estética de visor del simulador (Chivo Mono).
// Arriba: puntaje, avance y batería (la vida). Centro: «W» de la nave (verde) y mira del arma (ámbar).
// Abajo: velocidad y botones de armas y poderes. Bordes: pared cerca (rojo) y poder activo (su color).
TH.HUD = (function () {
  const HC = { g: "#8cffc1", gd: "rgba(140,255,193,.55)", mira: "#ffb347", w: "#ffc24d", r: "#ff5a4e", bg: "rgba(0,16,12,.58)", sh: "rgba(0,0,0,.85)" };
  const F = (px, w) => `${w || 600} ${px}px "Chivo Mono", ui-monospace, Consolas, monospace`;
  function texto(c, t, x, y, col, px, al, w) { c.font = F(px, w); c.textAlign = al || "left"; c.fillStyle = HC.sh; c.fillText(t, x + 1, y + 1); c.fillStyle = col; c.fillText(t, x, y); }
  function esquinas(c, x, y, r, col, lw) {
    const k = r * 0.45; c.strokeStyle = col; c.lineWidth = lw || 2; c.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { c.moveTo(x + sx * r, y + sy * (r - k)); c.lineTo(x + sx * r, y + sy * r); c.lineTo(x + sx * (r - k), y + sy * r); });
    c.stroke();
  }
  function rombo(c, x, y, r, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 1.5; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.stroke(); }
  function alfa(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  // Brillo en un borde de la pantalla (dir: vector en pantalla hacia ese borde)
  function bordeLuz(c, W, H, dx, dy, col, a) {
    const cx = W / 2 + dx * W / 2, cy = H / 2 + dy * H / 2, R = Math.max(W, H) * 0.6;
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, alfa(col, a)); g.addColorStop(1, alfa(col, 0));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  function dibujar(c, d) {
    const W = d.W, H = d.H, s = d.s, J = d.J, ar = d.armas;
    c.clearRect(0, 0, W, H);
    const esc = Math.max(0.75, Math.min(1.25, Math.min(W, H) / 800)), m = 16 * esc;

    // ---- Bordes: pared cerca, poder activo y golpe ----
    if (d.pared.prox > 0) bordeLuz(c, W, H, d.pared.x, d.pared.y, "#ff3a2e", 0.55 * d.pared.prox);
    const activos = [["ESCUDO", ar.escudo], ["SOBRECARGA", ar.sobre], ["HIPERVELOCIDAD", ar.hiper]].filter(([, p]) => p.t > 0);
    activos.forEach(([, p], i) => {
      const a = 0.5 + 0.25 * Math.sin(d.t * 8) * (p.t < 1.5 ? 1 : 0.3), k = 6 * esc + i * 6 * esc;
      c.strokeStyle = alfa(p.col, a); c.lineWidth = 5 * esc; c.strokeRect(k, k, W - 2 * k, H - 2 * k);
    });
    if (d.dano > 0) { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, "rgba(255,40,30,0)"); g.addColorStop(1, `rgba(255,40,30,${0.7 * d.dano})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }

    // ---- Arriba: puntaje, avance y batería ----
    texto(c, String(Math.round(J.puntos)), m, m + 30 * esc, HC.g, 32 * esc, "left", 700);
    if (d.racha.mult > 1) {
      texto(c, `RACHA ×${d.racha.mult.toFixed(2)}`, m, m + 52 * esc, HC.w, 14 * esc, "left", 700);
      c.fillStyle = HC.w; c.fillRect(m, m + 58 * esc, 130 * esc * d.racha.frac, 3 * esc);
    }
    const pw = Math.min(260 * esc, W - 2 * (240 * esc + 3 * m)), px = (W - pw) / 2, fr = TH.clamp(d.sAv / d.L, 0, 1);
    c.fillStyle = "rgba(140,255,193,.15)"; c.fillRect(px, m + 8 * esc, pw, 4 * esc);
    c.fillStyle = HC.g; c.fillRect(px, m + 8 * esc, pw * fr, 4 * esc);
    rombo(c, px + pw * fr, m + 10 * esc, 5 * esc, HC.g, 2); rombo(c, px + pw, m + 10 * esc, 5 * esc, "#ffffff", 2);
    // batería = vida: barra grande; parpadea al recibir un golpe o con poca carga
    const bw = 240 * esc, bh = 20 * esc, bx = W - m - bw, by = m + 6 * esc, pc = TH.clamp(s.E / s.Emax, 0, 1);
    const colB = pc < 0.2 ? HC.r : pc < 0.4 ? HC.w : HC.g, golpe = d.golpe && d.golpe.t > 0;
    c.fillStyle = "rgba(0,16,12,.6)"; c.fillRect(bx, by, bw, bh); c.strokeStyle = golpe ? HC.r : alfa(colB, 0.6); c.lineWidth = golpe ? 3 : 1.5; c.strokeRect(bx, by, bw, bh);
    if (!(pc < 0.2 && (d.t % 0.5) < 0.25) && !(golpe && (d.t % 0.16) < 0.08)) { c.fillStyle = colB; c.fillRect(bx + 3, by + 3, (bw - 6) * pc, bh - 6); }
    for (let k = 1; k < 10; k++) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(bx + 3 + (bw - 6) * k / 10, by + 3, 2, bh - 6); }   // celdas
    texto(c, `${Math.ceil(pc * 100)} %`, bx + bw / 2, by + bh - 5 * esc, "#ffffff", 13 * esc, "center", 800);
    if (golpe) { c.globalAlpha = Math.min(1, d.golpe.t); texto(c, `−${d.golpe.pct.toFixed(0)} %`, bx + bw, by + bh + 24 * esc + (1 - d.golpe.t) * 14 * esc, HC.r, 20 * esc, "right", 700); c.globalAlpha = 1; }
    if (pc < 0.2) texto(c, "BATERÍA BAJA", bx + bw, by + bh + (golpe ? 46 : 22) * esc, HC.r, 13 * esc, "right", 700);

    // ---- Poder activo: nombre y cuenta regresiva arriba al centro ----
    activos.forEach(([nom, p], i) => texto(c, `${nom}  ${p.t.toFixed(1)}`, W / 2, m + 40 * esc + i * 24 * esc, p.col, 18 * esc, "center", 700));

    // ---- Hallazgos ----
    d.contactos.forEach(k => rombo(c, k.x, k.y, 7 * esc, `rgba(230,240,235,${0.35 + 0.3 * Math.sin(d.t * 5)})`));
    d.proy.forEach(h => {
      const col = h.col;
      if (h.fuera) { c.save(); c.translate(h.x, h.y); c.rotate(h.ang); c.fillStyle = col; c.beginPath(); c.moveTo(14, 0); c.lineTo(-7, -8); c.lineTo(-7, 8); c.closePath(); c.fill(); c.restore(); return; }
      if (h.detectado) {
        esquinas(c, h.x, h.y, h.r, col, 2.5);
        const vw = Math.max(30, h.r * 1.6); c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(h.x - vw / 2, h.y + h.r + 6, vw, 5);
        c.fillStyle = col; c.fillRect(h.x - vw / 2, h.y + h.r + 6, vw * TH.clamp(h.vida / h.vidaMax, 0, 1), 5);
      } else if (h.prog > 0) {   // escaneando: las esquinas se cierran con el avance
        esquinas(c, h.x, h.y, h.r * (1.8 - 0.8 * h.prog), alfa(col, 0.5 + 0.5 * h.prog), 2);
      }
    });

    // ---- Centro: «W» de la nave (verde) y mira del arma (ámbar) ----
    const cx = W / 2, cy = H / 2;
    c.strokeStyle = HC.g; c.lineWidth = 2.5; c.beginPath();
    c.moveTo(cx - 44 * esc, cy); c.lineTo(cx - 18 * esc, cy); c.lineTo(cx - 9 * esc, cy + 8 * esc); c.lineTo(cx, cy); c.lineTo(cx + 9 * esc, cy + 8 * esc); c.lineTo(cx + 18 * esc, cy); c.lineTo(cx + 44 * esc, cy); c.stroke();
    const a = d.mira, colM = a.fijado ? a.col : HC.mira;
    if (a.fijado) { const rr = 20 * esc; c.save(); c.translate(a.x, a.y); c.rotate(d.t * 3); rombo(c, 0, 0, rr, a.col, 2.5); c.restore(); }
    c.strokeStyle = colM; c.lineWidth = 2.5; c.beginPath();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([sx, sy]) => { c.moveTo(a.x + sx * 7, a.y + sy * 7); c.lineTo(a.x + sx * 17, a.y + sy * 17); }); c.stroke();
    c.fillStyle = colM; c.fillRect(a.x - 2.5, a.y - 2.5, 5, 5);
    if (d.escaneando) {
      esquinas(c, a.x, a.y, d.radioCono, alfa(HC.mira, 0.6), 2);
      if (d.calidad) {   // nota de la inspección en grande junto a la mira
        const q = d.calidad, cq = q.v >= 0.75 ? HC.g : q.v >= 0.45 ? HC.w : HC.r;
        texto(c, q.nota, a.x + 28 * esc, a.y - 10 * esc, cq, 26 * esc, "left", 800);
        if (q.consejo) texto(c, q.consejo, a.x + 28 * esc, a.y + 10 * esc, cq, 11 * esc, "left", 700);
      }
    }

    // ---- Avisos ----
    if (d.msg.t > 0) { c.globalAlpha = Math.min(1, d.msg.t / 0.4); texto(c, d.msg.txt, W / 2, H * 0.3, d.msg.col || HC.g, 20 * esc, "center", 700); c.globalAlpha = 1; }

    // ---- Abajo: velocidad y botones de armas y poderes ----
    const n = 5, cw = 92 * esc, ch = 46 * esc, gap = 8 * esc, tw = n * cw + (n - 1) * gap, x0 = (W - tw) / 2, y0 = H - m - ch;
    const enHiper = ar.hiper.t > 0;
    texto(c, ar.vel.toFixed(0), W / 2, y0 - 22 * esc, enHiper ? "#ffffff" : HC.g, (enHiper ? 40 : 30) * esc, "center", 800);
    texto(c, "m/s", W / 2 + (enHiper ? 44 : 34) * esc, y0 - 22 * esc, HC.gd, 11 * esc);
    // carga de poderes
    c.fillStyle = "rgba(140,255,193,.12)"; c.fillRect(x0, y0 - 10 * esc, tw, 4 * esc);
    c.fillStyle = HC.w; c.fillRect(x0, y0 - 10 * esc, tw * TH.clamp(ar.poder / ar.poderMax, 0, 1), 4 * esc);
    const boton = (i, tecla, nom, col, estado, frac, pips) => {
      const x = x0 + i * (cw + gap), on = estado !== "off";
      c.fillStyle = estado === "activo" ? alfa(col, 0.35) : on ? alfa(col, 0.14) : "rgba(0,16,12,.55)"; c.fillRect(x, y0, cw, ch);
      c.strokeStyle = on ? col : "rgba(140,255,193,.2)"; c.lineWidth = estado === "listo" ? 2 + Math.sin(d.t * 6) : 1.5; c.strokeRect(x, y0, cw, ch);
      if (estado === "activo") { c.fillStyle = col; c.fillRect(x, y0 + ch - 5 * esc, cw * frac, 5 * esc); }
      texto(c, tecla, x + 8 * esc, y0 + 18 * esc, on ? col : HC.gd, 14 * esc, "left", 800);
      texto(c, nom, x + 8 * esc, y0 + 36 * esc, on ? "#e8fff4" : "rgba(140,255,193,.4)", 10 * esc, "left", 700);
      if (pips) for (let k = 0; k < pips[1]; k++) { c.fillStyle = k < pips[0] ? col : "rgba(140,255,193,.18)"; c.fillRect(x + cw - 10 * esc - (pips[1] - 1 - k) * 9 * esc, y0 + 8 * esc, 6 * esc, 12 * esc); }
    };
    const pod = p => p.t > 0 ? "activo" : ar.poder >= p.costo ? "listo" : "off";
    boton(0, "A", "MISIL", ar.colG, ar.misiles.guiado > 0 ? "on" : "off", 0, [ar.misiles.guiado, ar.maxMis.guiado]);
    boton(1, "X", "RACIMO", ar.colR, ar.misiles.racimo > 0 ? "on" : "off", 0, [ar.misiles.racimo, ar.maxMis.racimo]);
    boton(2, "LB", "ESCUDO", ar.escudo.col, pod(ar.escudo), ar.escudo.t / ar.escudo.dur);
    boton(3, "RB", "ATAQUE", ar.sobre.col, pod(ar.sobre), ar.sobre.t / ar.sobre.dur);
    boton(4, "B", "HIPER", ar.hiper.col, pod(ar.hiper), ar.hiper.t / ar.hiper.dur);
  }
  return { dibujar };
})();
