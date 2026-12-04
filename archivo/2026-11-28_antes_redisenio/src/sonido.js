// Sonido sintetizado con Web Audio, sin archivos (como en el simulador original).
TH.Sonido = (function () {
  let ctx = null, master = null, on = CONFIG.sonido.activo, rot = null, esc = null, ruidoBuf = null;
  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? CONFIG.sonido.volumen : 0; master.connect(ctx.destination);
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Rotor: dos sierras desafinadas y ruido filtrado
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = o2.type = "sawtooth"; o2.detune.value = 14;
    const nz = ctx.createBufferSource(); nz.buffer = ruidoBuf; nz.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.7;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = 0; const gn = ctx.createGain(); gn.gain.value = 0.35;
    o1.connect(lp); o2.connect(lp); nz.connect(bp); bp.connect(gn); gn.connect(lp); lp.connect(g); g.connect(master);
    o1.start(); o2.start(); nz.start(); rot = { o1, o2, lp, g };
    // Escáner: tono suave con trémolo
    const so = ctx.createOscillator(); so.type = "sine"; so.frequency.value = 520;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9; const lg = ctx.createGain(); lg.gain.value = 0.02;
    const sg = ctx.createGain(); sg.gain.value = 0; lfo.connect(lg); lg.connect(sg.gain); so.connect(sg); sg.connect(master); so.start(); lfo.start();
    esc = { so, sg };
  }
  function rotor(emp, activo, cs) {
    if (!rot) return; const t = ctx.currentTime, f = cs.frecuencia_min_Hz + (cs.frecuencia_max_Hz - cs.frecuencia_min_Hz) * emp;
    rot.o1.frequency.setTargetAtTime(f, t, 0.05); rot.o2.frequency.setTargetAtTime(f * 1.5, t, 0.05);
    rot.lp.frequency.setTargetAtTime(500 + 1600 * emp, t, 0.08); rot.g.gain.setTargetAtTime(activo ? 0.035 + 0.06 * emp : 0, t, 0.1);
  }
  function escaner(activo, prog) { if (!esc) return; const t = ctx.currentTime; esc.sg.gain.setTargetAtTime(activo ? 0.03 : 0, t, 0.03); esc.so.frequency.setTargetAtTime(480 + 500 * (prog || 0), t, 0.05); }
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
    disparo: () => tono("square", 900, 240, 0.07, 0.05),
    detectado: () => { tono("sine", 880, 880, 0.08, 0.12); tono("sine", 1320, 1320, 0.11, 0.12, 0.09); },
    impacto: () => ruido(0.06, 0.15, "highpass", 1800),
    destruido: () => { ruido(0.4, 0.35, "lowpass", 900); tono("triangle", 660, 1320, 0.2, 0.09, 0.03); tono("triangle", 990, 1980, 0.2, 0.07, 0.1); },
    pared: v => { tono("sine", 95, 40, 0.2, Math.min(0.5, 0.18 + v * 0.06)); ruido(0.14, Math.min(0.4, 0.1 + v * 0.05), "lowpass", 420); },
    misil: () => { ruido(0.5, 0.18, "bandpass", 700); tono("sawtooth", 180, 520, 0.35, 0.05); },
    explosion: () => { ruido(0.7, 0.45, "lowpass", 500); tono("sine", 120, 35, 0.5, 0.3); },
    escudo: () => { tono("sine", 330, 990, 0.3, 0.1); tono("triangle", 660, 1320, 0.25, 0.06, 0.1); },
    sobrecarga: () => { tono("sawtooth", 220, 880, 0.3, 0.07); tono("square", 440, 1760, 0.2, 0.04, 0.12); },
    hipervelocidad: () => { ruido(1.2, 0.3, "bandpass", 1200); tono("sawtooth", 110, 1760, 0.9, 0.08); tono("triangle", 880, 1760, 0.4, 0.06, 0.3); },
    negado: () => tono("square", 160, 120, 0.12, 0.06),
    fijado: () => tono("sine", 1400, 1400, 0.05, 0.06),
    alerta: () => tono("square", 1200, 1200, 0.06, 0.04),
    meta: () => [0, 0.12, 0.24, 0.36].forEach((w, i) => tono("triangle", 523 * Math.pow(1.26, i), 523 * Math.pow(1.26, i), 0.25, 0.1, w)),
    alternar() { on = !on; if (master) master.gain.value = on ? CONFIG.sonido.volumen : 0; return on; },
    activo: () => on
  };
})();
