// Sonido sintetizado con Web Audio: turbinas, escáner, multi-fijación, combos de racha, celdas de energía y explosiones.
TH.Sonido = (function () {
  let ctx = null, master = null, on = CONFIG.sonido.activo, rot = null, esc = null, ruidoBuf = null;
  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? CONFIG.sonido.volumen : 0; master.connect(ctx.destination);
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Turbina: osciladores armónicos y flujo de aire filtrado
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = "triangle"; o2.type = "sawtooth"; o2.detune.value = 12;
    const nz = ctx.createBufferSource(); nz.buffer = ruidoBuf; nz.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1100; bp.Q.value = 0.8;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 950;
    const g = ctx.createGain(); g.gain.value = 0; const gn = ctx.createGain(); gn.gain.value = 0.32;
    o1.connect(lp); o2.connect(lp); nz.connect(bp); bp.connect(gn); gn.connect(lp); lp.connect(g); g.connect(master);
    o1.start(); o2.start(); nz.start(); rot = { o1, o2, lp, g };
    // Escáner
    const so = ctx.createOscillator(); so.type = "sine"; so.frequency.value = 540;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 10; const lg = ctx.createGain(); lg.gain.value = 0.018;
    const sg = ctx.createGain(); sg.gain.value = 0; lfo.connect(lg); lg.connect(sg.gain); so.connect(sg); sg.connect(master); so.start(); lfo.start();
    esc = { so, sg };
  }
  function rotor(emp, activo, cs) {
    if (!rot) return; const t = ctx.currentTime, f = cs.frecuencia_min_Hz + (cs.frecuencia_max_Hz - cs.frecuencia_min_Hz) * emp;
    rot.o1.frequency.setTargetAtTime(f, t, 0.05); rot.o2.frequency.setTargetAtTime(f * 1.498, t, 0.05);
    rot.lp.frequency.setTargetAtTime(600 + 1800 * emp, t, 0.08); rot.g.gain.setTargetAtTime(activo ? 0.03 + 0.055 * emp : 0, t, 0.1);
  }
  function escaner(activo, prog) {
    if (!esc) return; const t = ctx.currentTime;
    esc.sg.gain.setTargetAtTime(activo ? 0.028 : 0, t, 0.03);
    esc.so.frequency.setTargetAtTime(500 + 540 * (prog || 0), t, 0.05);
  }
  function tono(tipo, f0, f1, dur, vol, cuando) {
    if (!ctx) return; const t = ctx.currentTime + (cuando || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function ruido(dur, vol, tipo, f, cuando) {
    if (!ctx) return; const t = ctx.currentTime + (cuando || 0), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruidoBuf; fl.type = tipo; fl.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  return {
    init, rotor, escaner,
    disparo: () => { tono("triangle", 1050, 260, 0.065, 0.06); ruido(0.03, 0.05, "highpass", 2400); },
    detectado: nota => {
      const f = nota === "A" ? 1046 : nota === "B" ? 880 : 740;
      tono("sine", f, f, 0.08, 0.11); tono("sine", f * 1.5, f * 1.5, 0.13, 0.12, 0.075);
    },
    impacto: () => ruido(0.055, 0.14, "highpass", 1900),
    destruido: mult => {
      const k = 1 + Math.min(1, ((mult || 1) - 1) * 0.35);
      ruido(0.38, 0.32, "lowpass", 950);
      tono("triangle", 620 * k, 1280 * k, 0.18, 0.09, 0.02);
      tono("sine", 930 * k, 1860 * k, 0.22, 0.08, 0.09);
    },
    pared: v => { tono("sine", 95, 38, 0.22, Math.min(0.5, 0.18 + v * 0.06)); ruido(0.15, Math.min(0.4, 0.1 + v * 0.05), "lowpass", 420); },
    misil: () => { ruido(0.5, 0.18, "bandpass", 750); tono("sawtooth", 190, 560, 0.35, 0.055); },
    explosion: () => { ruido(0.75, 0.45, "lowpass", 480); tono("sine", 125, 32, 0.52, 0.32); },
    escudo: () => { tono("sine", 350, 1050, 0.3, 0.1); tono("triangle", 700, 1400, 0.25, 0.06, 0.1); },
    sobrecarga: () => { tono("sawtooth", 240, 920, 0.3, 0.07); tono("square", 460, 1840, 0.2, 0.04, 0.12); },
    hipervelocidad: () => { ruido(1.2, 0.3, "bandpass", 1300); tono("sawtooth", 120, 1800, 0.9, 0.08); tono("triangle", 880, 1760, 0.4, 0.06, 0.28); },
    celda: () => { [523, 659, 784, 1046].forEach((f, i) => tono("sine", f, f * 1.04, 0.16, 0.1, i * 0.055)); },
    orbe: () => { tono("sine", 880, 1320, 0.11, 0.075); },
    rasante: () => { ruido(0.22, 0.16, "bandpass", 1600); tono("triangle", 660, 990, 0.14, 0.07); },
    negado: () => tono("square", 160, 115, 0.12, 0.06),
    fijado: n => tono("sine", 1250 + Math.min(4, n || 0) * 180, 1350 + Math.min(4, n || 0) * 180, 0.055, 0.065),
    alerta: () => tono("square", 1180, 1180, 0.06, 0.04),
    ui: () => tono("sine", 720, 960, 0.04, 0.035),
    meta: () => [0, 0.11, 0.22, 0.34, 0.48].forEach((w, i) => tono("triangle", 523 * Math.pow(1.2, i), 523 * Math.pow(1.2, i), 0.28, 0.11, w)),
    alternar() { on = !on; if (master) master.gain.value = on ? CONFIG.sonido.volumen : 0; return on; },
    activo: () => on
  };
})();
