// Motor de música electrónica protagonista con variaciones atmosféricas por mundo:
// - Base / Inicio / Marte ("marte_base"): groove base de club (133 BPM, sub-bajo gordo con sidechain + arpegio hipnótico).
// - Cinturón Estelar ("estrellas_epico"): mantiene la pegada de bajos club pero suma metales analógicos oscuros épicos (quintas y sextas menores).
// - Cavernas Abisales ("caverna_profunda"): 142 BPM con rebote — Dark Hard Techno + bajo Bounce elástico en contratiempo + rave/trance oscuro.
// - Variaciones sutiles dedicadas para Europa (trance cristalino), Titán (minimal groove profundo), Ío (acid bass) y Singularidad (clímax final).
TH.Sonido = (function () {
  let ctx = null, master = null, comp = null, musicGain = null, delayBus = null, delayNode = null, delayFilter = null, sfxGain = null;
  let on = CONFIG.sonido.activo, musOn = CONFIG.sonido.musica_activa !== false;
  let kM = 1, kE = 1, zonaExtra = 0; // zonaExtra: la música se intensifica al avanzar por las zonas // volumen elegido en Ajustes (1 = normal)
  const VOL_SFX = CONFIG.sonido.volumen_efectos || 0.6;
  let rot = null, esc = null, ruidoBuf = null, satDrive = null;
  let seqTimer = null, step = 0, nextNoteT = 0, intensidad = 0.35;
  let temaActual = "marte_base";

  const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);

  // Perfiles musicales por mundo (todos conservan la prioridad absoluta de bajos de club)
  const TEMAS = {
    marte_base: {
      bpm: 133,
      subNotas: [30, 30, 42, 30, 30, 31, 43, 30, 30, 30, 42, 33, 30, 31, 40, 38],
      subVel:   [0.18, 0.76, 1.0, 0.86, 0.18, 0.74, 0.96, 0.88, 0.18, 0.78, 1.0, 0.9, 0.18, 0.82, 0.96, 0.92],
      arp:      [54, 57, 61, 66, 64, 61, 57, 62, 54, 57, 61, 69, 66, 64, 61, 59],
      stab:     [54, 57, 61, 64],
      modo: "base"
    },
    estrellas_epico: {
      // Do menor / Lab mayor imperial oscuro (intervalos épicos de ópera espacial sobre sub-bajo club)
      bpm: 129,
      subNotas: [24, 24, 36, 24, 24, 24, 36, 31, 32, 32, 44, 32, 31, 31, 43, 30],
      subVel:   [0.18, 0.72, 1.0, 0.84, 0.18, 0.72, 0.96, 0.86, 0.18, 0.78, 1.0, 0.88, 0.18, 0.80, 0.98, 0.90],
      arp:      [48, 55, 60, 63, 67, 63, 60, 55, 56, 60, 63, 68, 67, 62, 59, 55],
      stab:     [48, 55, 60, 63],
      fanfarria:[60, 60, 60, 56, 63, 60, 56, 63, 60, 67, 67, 67, 68, 63, 60, 55],
      modo: "epico"
    },
    caverna_profunda: {
      // Estilo propio: 142 BPM, Hard Dark Techno + Bounce elástico en contratiempo + Hard Trance oscuro en Fa menor
      bpm: 142,
      subNotas: [29, 29, 41, 29, 29, 29, 41, 42, 29, 29, 41, 29, 29, 32, 44, 39],
      subVel:   [0.14, 0.58, 1.08, 0.78, 0.14, 0.58, 1.08, 0.82, 0.14, 0.62, 1.08, 0.80, 0.14, 0.68, 1.08, 0.90],
      arp:      [53, 56, 60, 65, 63, 60, 56, 61, 53, 56, 60, 68, 67, 65, 61, 60],
      stab:     [53, 56, 60, 65],
      modo: "rebote"
    },
    europa_cristal: {
      bpm: 135,
      subNotas: [32, 32, 44, 32, 32, 35, 47, 32, 30, 30, 42, 30, 28, 28, 40, 39],
      subVel:   [0.18, 0.74, 1.0, 0.85, 0.18, 0.72, 0.96, 0.86, 0.18, 0.76, 1.0, 0.88, 0.18, 0.80, 0.95, 0.90],
      arp:      [56, 59, 63, 68, 71, 68, 63, 59, 54, 58, 61, 66, 70, 66, 61, 58],
      stab:     [56, 59, 63, 68],
      modo: "cristal"
    },
    titan_minimal: {
      bpm: 130,
      subNotas: [27, 27, 39, 27, 27, 28, 40, 27, 27, 27, 39, 30, 27, 28, 37, 35],
      subVel:   [0.16, 0.80, 1.02, 0.88, 0.16, 0.78, 0.98, 0.90, 0.16, 0.82, 1.02, 0.92, 0.16, 0.84, 0.98, 0.94],
      arp:      [51, 54, 58, 63, 61, 58, 54, 59, 51, 54, 58, 66, 63, 61, 58, 56],
      stab:     [51, 54, 58, 61],
      modo: "minimal"
    },
    io_acido: {
      bpm: 138,
      subNotas: [28, 28, 40, 29, 28, 28, 40, 31, 28, 28, 40, 34, 28, 29, 41, 39],
      subVel:   [0.16, 0.78, 1.04, 0.88, 0.16, 0.76, 1.0, 0.90, 0.16, 0.80, 1.04, 0.92, 0.16, 0.84, 1.0, 0.95],
      arp:      [52, 53, 56, 59, 64, 59, 56, 53, 52, 53, 56, 65, 64, 59, 56, 55],
      stab:     [52, 56, 59, 64],
      modo: "acido"
    },
    singularidad_final: {
      bpm: 140,
      subNotas: [34, 34, 46, 34, 32, 32, 44, 32, 30, 30, 42, 30, 29, 29, 41, 33],
      subVel:   [0.16, 0.80, 1.05, 0.90, 0.16, 0.80, 1.02, 0.90, 0.16, 0.82, 1.05, 0.92, 0.16, 0.86, 1.04, 0.96],
      arp:      [58, 61, 65, 70, 73, 70, 65, 61, 54, 58, 61, 66, 69, 65, 60, 57],
      stab:     [58, 61, 65, 70],
      fanfarria:[58, 58, 65, 65, 66, 65, 61, 58, 54, 54, 61, 61, 65, 63, 60, 57],
      modo: "epico"
    }
  };

  function curvaSaturacion(k) {
    const n = 512, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); }
    return c;
  }

  function setTema(id) {
    if (TEMAS[id]) {
      temaActual = id;
      if (ctx && delayNode) {
        const beat = 60 / TEMAS[temaActual].bpm;
        delayNode.delayTime.setTargetAtTime(beat * 0.75, ctx.currentTime, 0.08);
      }
    }
  }

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();

    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4.6;
    comp.attack.value = 0.004; comp.release.value = 0.14;

    master = ctx.createGain(); master.gain.value = CONFIG.sonido.volumen;
    comp.connect(master); master.connect(ctx.destination);

    musicGain = ctx.createGain(); musicGain.gain.value = musOn ? (CONFIG.sonido.volumen_musica || 0.66) * kM : 0;
    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = "lowshelf"; bassShelf.frequency.value = 140; bassShelf.gain.value = 5.8;
    musicGain.connect(bassShelf); bassShelf.connect(comp);

    const beat = 60 / (TEMAS[temaActual].bpm || 133);
    delayNode = ctx.createDelay(1.2); delayNode.delayTime.value = beat * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.4;
    delayFilter = ctx.createBiquadFilter(); delayFilter.type = "bandpass"; delayFilter.frequency.value = 1450; delayFilter.Q.value = 0.85;
    delayBus = ctx.createGain(); delayBus.gain.value = 0.44;
    delayBus.connect(delayNode); delayNode.connect(delayFilter); delayFilter.connect(fb); fb.connect(delayNode); delayFilter.connect(musicGain);

    sfxGain = ctx.createGain(); sfxGain.gain.value = on ? VOL_SFX * kE : 0; sfxGain.connect(comp);
    // un poco de eco de la música en los efectos para que suenen dentro del mismo espacio
    const envio = ctx.createGain(); envio.gain.value = 0.1; sfxGain.connect(envio); envio.connect(delayBus);

    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // MOTOR MUSICAL: en vez de un zumbido con tono fijo que choca con la música, el motor está afinado con la
    // canción del mundo. (1) Retumbo grave en la tónica del tema, (2) soplido de turbina (ruido filtrado que se abre
    // al acelerar), (3) silbido que va saltando por las notas del acorde del tema a medida que aceleras y
    // (4) bombeo con el bombo de la música (sidechain), para que respire con el ritmo en vez de tapar el groove.
    const duck = ctx.createGain(); duck.gain.value = 1; duck.connect(sfxGain);
    const g = ctx.createGain(); g.gain.value = 0; g.connect(duck);
    const o1 = ctx.createOscillator(); o1.type = "sine";                // retumbo (tónica +1 octava)
    const o1b = ctx.createOscillator(); o1b.type = "triangle";          // quinta suave encima
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 300; lp.Q.value = 0.7;
    const gR = ctx.createGain(); gR.gain.value = 0.9; const gQ = ctx.createGain(); gQ.gain.value = 0.25;
    o1.connect(gR); o1b.connect(gQ); gR.connect(lp); gQ.connect(lp); lp.connect(g);
    const nz = ctx.createBufferSource(); nz.buffer = ruidoBuf; nz.loop = true;   // soplido de turbina
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 600; bp.Q.value = 0.9;
    const gn = ctx.createGain(); gn.gain.value = 0.55; nz.connect(bp); bp.connect(gn); gn.connect(g);
    const o2 = ctx.createOscillator(); o2.type = "sine";                // silbido de turbina afinado al acorde
    const vib = ctx.createOscillator(), gVib = ctx.createGain(); vib.frequency.value = 5.2; gVib.gain.value = 3;
    vib.connect(gVib); gVib.connect(o2.frequency);
    const gW = ctx.createGain(); gW.gain.value = 0; o2.connect(gW); gW.connect(g);
    // zumbido iónico: dos senos casi iguales una octava arriba que laten despacio (sin ruido, nada de viento)
    const oH1 = ctx.createOscillator(), oH2 = ctx.createOscillator(); oH1.type = oH2.type = "sine";
    const lpH = ctx.createBiquadFilter(); lpH.type = "lowpass"; lpH.frequency.value = 600;
    const gH = ctx.createGain(); gH.gain.value = 0; oH1.connect(gH); oH2.connect(gH); gH.connect(lpH); lpH.connect(g);
    gn.gain.value = 0;
    o1.start(); o1b.start(); o2.start(); vib.start(); oH1.start(); oH2.start();
    rot = { o1, o1b, o2, lp, bp, g, gW, gn, duck, oH1, oH2, gH, lpH, nota: -1 };

    const so = ctx.createOscillator(); so.type = "sine"; so.frequency.value = 680;
    const sg = ctx.createGain(); sg.gain.value = 0;
    so.connect(sg); sg.connect(sfxGain); so.start();
    esc = { so, sg };

    iniciarMusica();
  }

  function iniciarMusica() {
    if (seqTimer || !ctx) return;
    satDrive = ctx.createWaveShaper(); satDrive.curve = curvaSaturacion(2.6);
    const subLP = ctx.createBiquadFilter(); subLP.type = "lowpass"; subLP.frequency.value = 320;
    satDrive.connect(subLP); subLP.connect(musicGain);

    nextNoteT = ctx.currentTime + 0.05;
    seqTimer = setInterval(() => {
      if (!ctx || ctx.state !== "running" || !musOn) { if (ctx) nextNoteT = ctx.currentTime + 0.05; return; }
      const T = TEMAS[temaActual] || TEMAS.marte_base;
      const segPaso = 60 / T.bpm / 4;
      while (nextNoteT < ctx.currentTime + 0.15) {
        tocarPasoClub(T, step, nextNoteT, segPaso);
        nextNoteT += segPaso;
        step = (step + 1) % 64;
      }
    }, 30);
  }

  function tocarPasoClub(T, s, t, dur) {
    const i16 = s % 16, compas = (s >> 4) % 4, esReb = T.modo === "rebote", esSW = T.modo === "epico";

    // 1. BOMBO CLUB PROFUNDO (en Cavernas lleva aún más pegada industrial + rumble subterráneo)
    if (i16 % 4 === 0) {
      const ok = ctx.createOscillator(), gk = ctx.createGain();
      ok.type = "sine";
      ok.frequency.setValueAtTime(esReb ? 185 : 165, t);
      ok.frequency.exponentialRampToValueAtTime(esReb ? 52 : 48, t + 0.045);
      ok.frequency.exponentialRampToValueAtTime(35, t + 0.18);
      gk.gain.setValueAtTime(esReb ? 0.82 : 0.76, t);
      if (rot) { rot.duck.gain.setValueAtTime(0.45, t); rot.duck.gain.linearRampToValueAtTime(1, t + 0.2); }
      gk.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      ok.connect(gk); gk.connect(musicGain); ok.start(t); ok.stop(t + 0.21);

      const oc = ctx.createOscillator(), gc = ctx.createGain();
      oc.type = "triangle"; oc.frequency.setValueAtTime(esReb ? 1250 : 920, t); oc.frequency.exponentialRampToValueAtTime(90, t + 0.015);
      gc.gain.setValueAtTime(esReb ? 0.22 : 0.15, t); gc.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
      oc.connect(gc); gc.connect(musicGain); oc.start(t); oc.stop(t + 0.02);

      // Rumble oscuro de caverna (sello Hard Techno europeo ) en el contratiempo grave
      if (esReb) {
        const nr = ctx.createBufferSource(), lpR = ctx.createBiquadFilter(), gr = ctx.createGain();
        nr.buffer = ruidoBuf; lpR.type = "lowpass"; lpR.frequency.value = 115; lpR.Q.value = 2.8;
        gr.gain.setValueAtTime(0.01, t + dur * 0.6);
        gr.gain.linearRampToValueAtTime(0.28, t + dur * 1.9);
        gr.gain.exponentialRampToValueAtTime(0.002, t + dur * 3.8);
        nr.connect(lpR); lpR.connect(gr); gr.connect(satDrive || musicGain);
        nr.start(t + dur * 0.5, 0.2); nr.stop(t + dur * 3.9);
      }
    }

    // 2. SUB-BAJO PROTAGONISTA (con variante Bounce elástica en Cavernas y ácido en Ío)
    const vSub = T.subVel[i16];
    const semiShift = (compas === 3 && i16 >= 12 && !esSW) ? 1 : 0;
    const fSub = midiHz(T.subNotas[i16] + semiShift);

    const oSub = ctx.createOscillator(), fSubLP = ctx.createBiquadFilter(), gSub = ctx.createGain();
    oSub.type = "triangle";
    if (esReb && i16 % 4 === 2) {
      // Bajo "Bounce" elástico en el "&" (cae rápido de octava dando ese rebote adictivo )
      oSub.frequency.setValueAtTime(fSub * 2.1, t);
      oSub.frequency.exponentialRampToValueAtTime(fSub, t + 0.055);
    } else {
      oSub.frequency.setValueAtTime(fSub, t);
    }
    fSubLP.type = "lowpass"; fSubLP.frequency.value = 180;
    gSub.gain.setValueAtTime(0.002, t);
    gSub.gain.linearRampToValueAtTime(0.68 * vSub, t + 0.011);
    gSub.gain.exponentialRampToValueAtTime(0.022, t + dur * 0.96);
    oSub.connect(fSubLP); fSubLP.connect(gSub); gSub.connect(musicGain);
    oSub.start(t); oSub.stop(t + dur);

    // Capa B: Bajo medio-grave con carácter según el mundo
    const oMid = ctx.createOscillator(), fMid = ctx.createBiquadFilter(), gMid = ctx.createGain();
    oMid.type = "sawtooth";
    if (esReb && i16 % 4 === 2) {
      oMid.frequency.setValueAtTime(fSub * 3.0, t);
      oMid.frequency.exponentialRampToValueAtTime(fSub * 2, t + 0.05);
    } else {
      oMid.frequency.setValueAtTime(fSub * 2, t);
    }
    fMid.type = "lowpass"; fMid.Q.value = T.modo === "acido" ? 8.5 : (esReb ? 6.2 : 4.8);
    const corteBajo = (T.modo === "acido" ? 340 : 225) + 195 * vSub + intensidad * 160;
    fMid.frequency.setValueAtTime(corteBajo, t);
    fMid.frequency.exponentialRampToValueAtTime(84, t + dur * 0.92);
    gMid.gain.setValueAtTime(0.002, t);
    gMid.gain.linearRampToValueAtTime(0.38 * vSub, t + 0.01);
    gMid.gain.exponentialRampToValueAtTime(0.009, t + dur * 0.94);
    oMid.connect(fMid); fMid.connect(gMid); gMid.connect(satDrive || musicGain);
    oMid.start(t); oMid.stop(t + dur);

    // 3. PERCUSIÓN GROOVE CLUB
    if (i16 % 4 === 2) {
      const n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = ruidoBuf; hp.type = "highpass"; hp.frequency.value = esReb ? 6800 : 7900;
      g.gain.setValueAtTime(esReb ? 0.11 : 0.082, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.115);
      n.connect(hp); hp.connect(g); g.connect(musicGain); n.start(t, 0.1); n.stop(t + 0.125);
    } else if (i16 % 2 === 1) {
      const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = ruidoBuf; bp.type = "bandpass"; bp.frequency.value = 6200; bp.Q.value = 1.8;
      g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.032);
      n.connect(bp); bp.connect(g); g.connect(musicGain); n.start(t, (s * 0.09) % 1); n.stop(t + 0.04);
    }
    if (i16 === 4 || i16 === 12) {
      const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = ruidoBuf; bp.type = "bandpass"; bp.frequency.value = 1600; bp.Q.value = 1.6;
      g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.085);
      n.connect(bp); bp.connect(g); g.connect(musicGain); n.start(t, 0.35); n.stop(t + 0.095);
    }
    if (i16 === 14 || (compas % 2 === 1 && i16 === 7) || (T.modo === "minimal" && i16 === 11)) {
      const ot = ctx.createOscillator(), gt = ctx.createGain();
      ot.type = "sine"; ot.frequency.setValueAtTime(114, t); ot.frequency.exponentialRampToValueAtTime(55, t + 0.095);
      gt.gain.setValueAtTime(0.32, t); gt.gain.exponentialRampToValueAtTime(0.001, t + 0.115);
      ot.connect(gt); gt.connect(musicGain); ot.start(t); ot.stop(t + 0.125);
    }

    // 4. CAPA MELÓDICA / ATMOSFÉRICA SEGÚN EL MUNDO
    if (esSW && T.fanfarria && (i16 % 2 === 0)) {
      // Cinturón Estelar / Singularidad: Metales sintéticos oscuros y épicos (quintas imperiales)
      const nEpica = T.fanfarria[i16];
      [0, 7].forEach((intv, k) => {
        const ob = ctx.createOscillator(), fb = ctx.createBiquadFilter(), gb = ctx.createGain();
        ob.type = "sawtooth";
        ob.frequency.setValueAtTime(midiHz(nEpica + intv) * (k ? 1.004 : 0.997), t);
        fb.type = "lowpass"; fb.Q.value = 2.6;
        fb.frequency.setValueAtTime(420, t);
        fb.frequency.exponentialRampToValueAtTime(1450 + intensidad * 900, t + dur * 0.55);
        fb.frequency.exponentialRampToValueAtTime(380, t + dur * 1.8);
        const vB = (k === 0 ? 0.036 : 0.024) * (i16 % 4 === 0 ? 1.2 : 0.85);
        gb.gain.setValueAtTime(0.002, t);
        gb.gain.linearRampToValueAtTime(vB, t + 0.025);
        gb.gain.exponentialRampToValueAtTime(0.0008, t + dur * 1.85);
        ob.connect(fb); fb.connect(gb); gb.connect(musicGain);
        if (delayBus) gb.connect(delayBus);
        ob.start(t); ob.stop(t + dur * 1.9);
      });
    }

    // Arpegio hipnótico Neo-Trance / Hard-Trance (en todos los mundos, cambiando timbre sutilmente)
    if (i16 % 2 === 0 || intensidad > 0.42 || esReb) {
      const notaA = T.arp[i16] + (compas === 2 ? 2 : 0);
      const oa = ctx.createOscillator(), fa = ctx.createBiquadFilter(), ga = ctx.createGain();
      oa.type = T.modo === "cristal" ? "triangle" : "sawtooth";
      oa.frequency.setValueAtTime(midiHz(notaA), t);
      fa.type = "lowpass"; fa.Q.value = esReb ? 5.8 : 4.6;
      const fCut = (T.modo === "minimal" ? 440 : 600) + intensidad * 2100 + 320 * Math.sin(s * 0.2);
      fa.frequency.setValueAtTime(fCut, t); fa.frequency.exponentialRampToValueAtTime(260, t + dur * 1.1);
      const volA = (esSW ? 0.018 : 0.028) + intensidad * 0.032;
      ga.gain.setValueAtTime(volA, t); ga.gain.exponentialRampToValueAtTime(0.0008, t + dur * 1.15);
      oa.connect(fa); fa.connect(ga); ga.connect(musicGain);
      if (delayBus) ga.connect(delayBus);
      oa.start(t); oa.stop(t + dur * 1.2);
    }

    // Stabs menores oscuros con eco punteado (en Cavernas hacen puerta trance rítmica en pasos 2, 6, 10, 14)
    const tocaStab = esReb ? (i16 % 4 === 2) : (i16 === 2 || (compas % 2 === 1 && i16 === 10));
    if (tocaStab) {
      T.stab.forEach((n, idx) => {
        const os = ctx.createOscillator(), fs = ctx.createBiquadFilter(), gs = ctx.createGain();
        os.type = esReb ? "sawtooth" : "triangle";
        os.frequency.setValueAtTime(midiHz(n) * (idx % 2 ? 1.003 : 0.998), t);
        fs.type = "bandpass"; fs.frequency.value = (esReb ? 1350 : 920) + intensidad * 1050; fs.Q.value = 1.5;
        gs.gain.setValueAtTime(esReb ? 0.028 : 0.032, t); gs.gain.exponentialRampToValueAtTime(0.0008, t + 0.17);
        os.connect(fs); fs.connect(gs); gs.connect(musicGain);
        if (delayBus) gs.connect(delayBus);
        os.start(t); os.stop(t + 0.19);
      });
    }
  }

  function rotor(emp, activo, cs, wAla) {
    intensidad = Math.min(1, (activo ? 0.4 + 0.6 * Math.max(emp || 0, wAla || 0) : 0.32) + zonaExtra);
    if (!rot) return;
    const T = TEMAS[temaActual] || TEMAS.marte_base, t = ctx.currentTime;
    const e = TH.clamp(emp || 0, 0, 1), w = TH.clamp(wAla || 0, 0, 1);
    // cada nave conserva su carácter: su rango de frecuencias define el registro (grave o agudo) del motor
    const reg = TH.clamp(((cs.frecuencia_min_Hz || 180) - 160) / 60, 0, 1) * 12; // 0 o 12 semitonos
    const tonica = (T.subNotas[0] % 12) + 36 + (reg > 6 ? 12 : 0);           // octava 2-3
    rot.o1.frequency.setTargetAtTime(midiHz(tonica), t, 0.2);
    rot.o1b.frequency.setTargetAtTime(midiHz(tonica + 7), t, 0.2);
    rot.lp.frequency.setTargetAtTime(160 + 420 * e, t, 0.12);
    // soplido: se abre y sube con el empuje y la velocidad de crucero
    rot.gn.gain.setTargetAtTime(0, t, 0.05); // sin soplido de viento
    rot.oH1.frequency.setTargetAtTime(midiHz(tonica + 12), t, 0.2);
    rot.oH2.frequency.setTargetAtTime(midiHz(tonica + 12) * 1.006, t, 0.2);
    rot.gH.gain.setTargetAtTime(0.12 + 0.3 * Math.max(e, w), t, 0.15);
    rot.lpH.frequency.setTargetAtTime(320 + 700 * Math.max(e, w), t, 0.18);
    rot.gW.gain.setTargetAtTime(0, t, 0.1); // silbido quitado (a Juan Pablo no le gustó al acelerar)
    rot.g.gain.setTargetAtTime(activo ? 0.03 + 0.05 * Math.max(e, w * 0.8) : 0, t, 0.12);
  }

  function escaner(activo, prog) {
    if (!esc) return;
    const t = ctx.currentTime;
    esc.sg.gain.setTargetAtTime(0, t, 0.03); // sin pitido continuo al apuntar (no iba con la música)
    esc.so.frequency.setTargetAtTime(640 + 420 * (prog || 0), t, 0.04);
  }

  function pulsoTech(f0, f1, dur, vol, tipo, cuando, qFiltro) {
    if (!ctx) return;
    const t = ctx.currentTime + (cuando || 0);
    const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = tipo || "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
    fl.type = "lowpass"; fl.frequency.setValueAtTime(Math.max(f0, f1) * 1.5, t); fl.Q.value = qFiltro || 1.5;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }

  let disparoN = 0;
  const curvasSat = {};
  function obtenerCurvaSat(k) {
    const clave = Math.round((k || 3.8) * 10);
    return curvasSat[clave] || (curvasSat[clave] = curvaSaturacion(clave / 10));
  }
  function ruidoTech(dur, vol, tipo, f, q, cuando) {
    if (!ctx) return;
    const t = ctx.currentTime + (cuando || 0);
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruidoBuf; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q || 1.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(sfxGain);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  // Ruido con barrido exponencial de filtro (fuego, explosiones, cohetes, estelas aerodinámicas)
  function ruidoBarrido(dur, vol, tipo, f0, f1, q, cuando, conEco) {
    if (!ctx || !ruidoBuf) return;
    const t = ctx.currentTime + (cuando || 0);
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruidoBuf;
    fl.type = tipo || "lowpass";
    fl.frequency.setValueAtTime(Math.max(30, f0), t);
    fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    fl.Q.value = q || 1.1;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.014, dur * 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(sfxGain);
    if (conEco && delayBus) {
      const send = ctx.createGain(); send.gain.value = 0.22;
      g.connect(send); send.connect(delayBus);
    }
    s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.03);
  }

  // Golpe sub-grave saturado (pegada física de cañón, explosiones e impactos de casco)
  function golpeSub(f0, f1, dur, vol, drive, cuando) {
    if (!ctx) return;
    const t = ctx.currentTime + (cuando || 0);
    const o = ctx.createOscillator(), ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur);
    ws.curve = obtenerCurvaSat(drive || 3.8);
    lp.type = "lowpass"; lp.frequency.setValueAtTime(Math.max(140, f0 * 3.2), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(70, f1 * 2.2), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(ws); ws.connect(lp); lp.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + 0.03);
  }

  const hiperFn = () => {
    golpeSub(48, 190, 0.72, 0.14, 2.2);
    ruidoBarrido(0.82, 0.13, "bandpass", 280, 2600, 1.8, 0.02, true);
    pulsoTech(110, 440, 0.75, 0.055, "sawtooth", 0.03, 1.4);
  };

  return {
    init, setTema, rotor, escaner,
    // Cañón de plasma cinético: golpe grave rápido + chasquido de plasma filtrado (sin pitidos Atari)
    disparo: nv => {
      disparoN = (disparoN + 1) % 4;
      const n = nv || 1, varF = 0.94 + disparoN * 0.04;
      golpeSub(215 * varF, 52, 0.068, 0.085 + n * 0.012, 2.4);
      ruidoBarrido(0.055, 0.068 + n * 0.01, "bandpass", (2750 + n * 280) * varF, 580, 2.2);
      if (n >= 2) pulsoTech(520 * varF, 170, 0.05, 0.032, "sawtooth", 0, 2.0);
    },
    detectado: () => {
      ruidoBarrido(0.16, 0.05, "bandpass", 900, 2200, 2.5);
      pulsoTech(330, 495, 0.14, 0.045, "triangle", 0.03, 1.8);
    },
    // Impacto metálico en blindaje enemigo
    impacto: () => {
      golpeSub(175, 58, 0.055, 0.095, 3.0);
      ruidoBarrido(0.065, 0.09, "bandpass", 2300, 740, 1.9);
    },
    // Explosión cinematográfica de enemigo: sub-grave saturado + rugido de fuego + metralla
    destruido: racha => {
      const k = Math.min(1.25, 1 + ((racha || 1) - 1) * 0.06);
      golpeSub(118, 23, 0.42, 0.28 * k, 4.2);
      ruidoBarrido(0.48, 0.24 * k, "lowpass", 1350, 92, 1.1, 0.008, true);
      ruidoBarrido(0.24, 0.14, "bandpass", 3100, 820, 1.4, 0.025);
      ruidoBarrido(0.16, 0.08, "highpass", 2400, 1100, 0.9, 0.09);
    },
    oleada: () => { [220, 261.6, 329.6].forEach((f, i) => pulsoTech(f, f * 1.01, 0.42, 0.05, "triangle", i * 0.08, 1.4)); },
    // Choque/daño en el casco propio: crujido de metal y golpe seco
    pared: v => {
      const k = Math.min(1.4, 0.8 + (v || 2) * 0.12);
      golpeSub(125, 26, 0.28, Math.min(0.38, 0.22 * k), 4.6);
      ruidoBarrido(0.22, 0.19 * k, "bandpass", 1450, 220, 1.5, 0.005);
      ruidoBarrido(0.14, 0.11, "highpass", 1900, 900, 1.2, 0.02);
    },
    // Ignición de cohete con empuje de motor sólido
    misil: n => {
      const cant = Math.min(4, Math.max(1, n || 1));
      for (let i = 0; i < cant; i++) {
        const dt = i * 0.055;
        golpeSub(160 + i * 18, 48, 0.18, 0.12, 3.0, dt);
        ruidoBarrido(0.38, 0.15, "bandpass", 380 + i * 120, 2300, 1.6, dt, true);
      }
    },
    // Detonación pesada (misil / jefe): onda expansiva profunda + cola de fuego y escombros
    explosion: () => {
      golpeSub(96, 18, 0.78, 0.38, 5.2);
      ruidoBarrido(0.88, 0.30, "lowpass", 1050, 68, 1.25, 0.01, true);
      ruidoBarrido(0.42, 0.18, "bandpass", 2600, 480, 1.3, 0.04, true);
      ruidoBarrido(0.28, 0.11, "bandpass", 3400, 950, 1.8, 0.14);
    },
    // Tonel / esquiva aerodinámica (corte de aire + quemador rápido)
    tonel: () => {
      golpeSub(145, 58, 0.18, 0.12, 2.2);
      ruidoBarrido(0.22, 0.14, "bandpass", 360, 1850, 2.1, 0);
      ruidoBarrido(0.24, 0.11, "bandpass", 1750, 420, 1.8, 0.14);
    },
    escudo: () => {
      golpeSub(130, 260, 0.34, 0.09, 1.8);
      ruidoBarrido(0.38, 0.08, "bandpass", 600, 2800, 2.6, 0.02);
      pulsoTech(294, 587, 0.36, 0.05, "triangle", 0.04, 1.6);
    },
    sobrecarga: () => {
      golpeSub(95, 290, 0.32, 0.12, 3.2);
      ruidoBarrido(0.32, 0.10, "bandpass", 450, 2400, 2.2, 0.02);
    },
    hipervelocidad: hiperFn,
    hiper: hiperFn,
    celda: () => { [440, 523.3, 659.3].forEach((f, i) => pulsoTech(f, f, 0.24, 0.045, "triangle", i * 0.055, 1.6)); },
    mejora: () => {
      golpeSub(180, 360, 0.22, 0.08, 2.0);
      [261.6, 329.6, 440, 659.3].forEach((f, i) => pulsoTech(f, f * 1.01, 0.28, 0.048, "triangle", i * 0.06, 1.5));
    },
    orbe: () => pulsoTech(740, 988, 0.1, 0.04, "sine"),
    rasante: () => { ruidoBarrido(0.18, 0.08, "bandpass", 650, 2100, 2.4); },
    negado: () => { pulsoTech(196, 147, 0.1, 0.05, "sawtooth", 0, 2.2); pulsoTech(147, 110, 0.12, 0.05, "sawtooth", 0.08, 2.2); },
    fijado: () => { ruidoBarrido(0.06, 0.04, "bandpass", 1800, 2600, 3.2); pulsoTech(520, 660, 0.06, 0.028, "triangle"); },
    alerta: () => pulsoTech(680, 520, 0.09, 0.045, "triangle", 0, 2.0),
    ui: () => pulsoTech(660, 700, 0.04, 0.03, "sine"),
    uiCambio: () => pulsoTech(440, 523, 0.05, 0.035, "sine"),
    meta: () => [220, 261.6, 329.6, 440, 523.3, 659.3].forEach((f, i) => pulsoTech(f, f, 0.5, 0.06, "sine", i * 0.11)),
    alternar() { on = !on; if (sfxGain) sfxGain.gain.value = on ? VOL_SFX * kE : 0; return on; },
    alternarMusica() { musOn = !musOn; if (musicGain) musicGain.gain.value = musOn ? (CONFIG.sonido.volumen_musica || 0.66) * kM : 0; return musOn; },
    zona(k) { zonaExtra = 0.07 * (k || 0); },
    // Volúmenes desde Ajustes (0 = apagado)
    volumenes(m, e) {
      kM = m; kE = e; musOn = m > 0; on = e > 0;
      if (musicGain) musicGain.gain.value = musOn ? (CONFIG.sonido.volumen_musica || 0.66) * kM : 0;
      if (sfxGain) sfxGain.gain.value = on ? VOL_SFX * kE : 0;
    },
    activo: () => on,
    musicaActiva: () => musOn
  };
})();
