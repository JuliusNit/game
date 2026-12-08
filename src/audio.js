// Synthetische Sounds mit WebAudio: Motor (mehrere Obertöne, Zylinder-Pulsieren),
// Schaltvorgänge (Klack, Zündunterbrechung, Abblasventil), Hupe, Zughorn, Reifen, Turbo, Sirene.
export class Audio {
  constructor() { this.ctx = null; this.enabled = true; this.hornOn = false; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.6;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);

    // Rauschpuffer
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;

    // --- Motor ---
    // Grundton (Zündfrequenz) + Unterton + Oberton, dazu gefiltertes Auspuff-Rauschen.
    // Ein LFO auf halber Zündfrequenz moduliert die Lautstärke -> unrundes „Blubbern“.
    this.eng1 = ctx.createOscillator(); this.eng1.type = 'sawtooth';
    this.eng2 = ctx.createOscillator(); this.eng2.type = 'square';
    this.eng3 = ctx.createOscillator(); this.eng3.type = 'triangle';
    const g1 = ctx.createGain(); g1.gain.value = 0.55;
    const g2 = ctx.createGain(); g2.gain.value = 0.3;
    this.g3 = ctx.createGain(); this.g3.gain.value = 0.18;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(512);
    for (let i = 0; i < 512; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 3.2) * 0.9; }
    shaper.curve = curve;
    this.lump = ctx.createGain(); this.lump.gain.value = 1;
    this.lfo = ctx.createOscillator(); this.lfo.type = 'sine';
    this.lfoDepth = ctx.createGain(); this.lfoDepth.gain.value = 0.25;
    this.lfo.connect(this.lfoDepth); this.lfoDepth.connect(this.lump.gain);
    this.eng1.connect(g1); this.eng2.connect(g2); this.eng3.connect(this.g3);
    g1.connect(shaper); g2.connect(shaper); this.g3.connect(shaper);
    const exNoise = ctx.createBufferSource(); exNoise.buffer = buf; exNoise.loop = true;
    this.exFilter = ctx.createBiquadFilter(); this.exFilter.type = 'bandpass'; this.exFilter.Q.value = 1.2;
    this.exGain = ctx.createGain(); this.exGain.gain.value = 0;
    exNoise.connect(this.exFilter); this.exFilter.connect(this.exGain);
    this.engFilter = ctx.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.Q.value = 2.2;
    this.engPeak = ctx.createBiquadFilter(); this.engPeak.type = 'peaking'; this.engPeak.Q.value = 1.5; this.engPeak.gain.value = 6;
    this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
    this.shiftDuck = ctx.createGain(); this.shiftDuck.gain.value = 1;
    shaper.connect(this.lump); this.exGain.connect(this.lump);
    this.lump.connect(this.engFilter); this.engFilter.connect(this.engPeak); this.engPeak.connect(this.engGain);
    this.engGain.connect(this.shiftDuck); this.shiftDuck.connect(this.master);
    for (const o of [this.eng1, this.eng2, this.eng3, this.lfo]) o.start();
    exNoise.start();

    // Reifen
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    this.tireFilter = ctx.createBiquadFilter(); this.tireFilter.type = 'bandpass'; this.tireFilter.frequency.value = 1100; this.tireFilter.Q.value = 6;
    this.tireGain = ctx.createGain(); this.tireGain.gain.value = 0;
    noise.connect(this.tireFilter); this.tireFilter.connect(this.tireGain); this.tireGain.connect(this.master);
    noise.start();

    // Turbo-Pfeifen
    this.turbo = ctx.createOscillator(); this.turbo.type = 'sine'; this.turbo.frequency.value = 3000;
    this.turboGain = ctx.createGain(); this.turboGain.gain.value = 0;
    this.turbo.connect(this.turboGain); this.turboGain.connect(this.master); this.turbo.start();

    // Sirene
    this.siren = ctx.createOscillator(); this.siren.type = 'triangle';
    this.sirenGain = ctx.createGain(); this.sirenGain.gain.value = 0;
    this.siren.connect(this.sirenGain); this.sirenGain.connect(this.master); this.siren.start();

    // Hupe: zwei verstimmte Töne (wie eine echte Zweiklang-Fanfare)
    this.hornGain = ctx.createGain(); this.hornGain.gain.value = 0;
    const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 2200;
    const hs = ctx.createWaveShaper(); const hc = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; hc[i] = Math.tanh(x * 4); } hs.curve = hc;
    for (const f of [415, 520]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.5; o.connect(g); g.connect(hs); o.start(); }
    hs.connect(hf); hf.connect(this.hornGain); this.hornGain.connect(this.master);
  }

  update(car, { siren = 0, muted = false, garage = false } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const st = car.st;
    const vol = muted ? 0 : 1;
    this.master.gain.setTargetAtTime(muted ? 0 : 0.6, t, 0.05);
    const cyl = st.cyl || 4;
    const f = (car.rpm / 60) * (cyl / 2);
    const load = car.throttle;
    this.eng1.frequency.setTargetAtTime(f, t, 0.02);
    this.eng2.frequency.setTargetAtTime(f * 0.5, t, 0.02);
    this.eng3.frequency.setTargetAtTime(f * 2.01, t, 0.02);
    this.lfo.frequency.setTargetAtTime(f * (cyl === 8 ? 0.25 : 0.5), t, 0.02);
    this.lfoDepth.gain.setTargetAtTime(cyl === 8 ? 0.45 : 0.18 + (1 - load) * 0.1, t, 0.1);
    this.g3.gain.setTargetAtTime(0.1 + load * 0.25, t, 0.05);
    this.exFilter.frequency.setTargetAtTime(f * 1.5 + 80, t, 0.03);
    this.exGain.gain.setTargetAtTime((0.25 + load * 0.6) * (st.exLoud || 1), t, 0.05);
    this.engFilter.frequency.setTargetAtTime(260 + load * 1800 + car.rpm * 0.18, t, 0.04);
    this.engPeak.frequency.setTargetAtTime(cyl === 8 ? 140 : 220 + car.rpm * 0.03, t, 0.1);
    this.engGain.gain.setTargetAtTime(vol * (garage ? 0.05 : 0.08 + load * 0.11), t, 0.05);
    const slip = Math.max(Math.abs(car.beta) > 0.2 ? Math.min(1, Math.abs(car.beta)) : 0, car.wheelspin ? 0.7 : 0);
    const tire = !garage && car.speed > 4 && !car.airborne ? slip : 0;
    this.tireGain.gain.setTargetAtTime(vol * tire * (car.driftMode ? 0.3 : 0.2), t, 0.05);
    this.tireFilter.frequency.setTargetAtTime(750 + car.speed * 6 + Math.abs(car.beta) * 500 + Math.sin(t * 23) * 60, t, 0.05);
    this.turboGain.gain.setTargetAtTime(vol * car.boost * 0.025, t, 0.05);
    this.turbo.frequency.setTargetAtTime(2500 + car.boost * 3500, t, 0.1);
    if (st.boost > 0 && car.prevBoost > 0.3 && car.throttle === 0 && !this._blown) { this.blowOff(0.8); this._blown = true; }
    if (car.throttle > 0) this._blown = false;
    this.sirenGain.gain.setTargetAtTime(vol * siren * 0.05, t, 0.1);
    this.siren.frequency.setTargetAtTime((Math.floor(t * 1.6) % 2) ? 900 : 650, t, 0.02);
  }

  horn(on) {
    if (!this.ctx || on === this.hornOn) return;
    this.hornOn = on;
    this.hornGain.gain.setTargetAtTime(on ? 0.16 : 0, this.ctx.currentTime, on ? 0.01 : 0.03);
  }
  // Hupe eines anderen Autos (kurz, leiser je nach Abstand)
  otherHorn(vol = 0.1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 0.36);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    for (const fr of [370 + Math.random() * 40, 465]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 0.4); }
    f.connect(g); g.connect(this.master);
  }
  trainHorn(vol = 0.2) {
    if (!this.ctx || vol < 0.01) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + 1.3); g.gain.linearRampToValueAtTime(0, t + 1.6);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    for (const fr of [277, 349, 415]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 1.7); }
    f.connect(g); g.connect(this.master);
  }

  // Gangwechsel: Zündunterbrechung (Motor kurz leiser), mechanisches Klacken,
  // bei Turbo Abblasventil, beim sequenziellen Getriebe ein knackiges „Brapp“.
  shift(dir, st) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const dur = Math.max(0.06, Math.min(0.35, st.shiftTime));
    if (dir === 'up') {
      this.shiftDuck.gain.cancelScheduledValues(t);
      this.shiftDuck.gain.setValueAtTime(1, t);
      this.shiftDuck.gain.linearRampToValueAtTime(0.25, t + 0.025);
      this.shiftDuck.gain.setValueAtTime(0.25, t + dur * 0.8);
      this.shiftDuck.gain.linearRampToValueAtTime(1, t + dur + 0.06);
      if (st.shiftTime < 0.12) { for (let i = 0; i < 3; i++) this.burst(0.035, 700 + i * 90, 0.22, t + i * 0.03); }
      if (st.boost > 0) this.blowOff(0.6);
    } else this.burst(0.05, 900, 0.12, t + 0.02); // Zwischengas beim Runterschalten
    // Klack
    this.burst(0.05, 180, 0.25, t);
    this.beep(2400, 0.02, 0.05, 'square');
  }
  blowOff(vol = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 2.5;
    fl.frequency.setValueAtTime(3800, t); fl.frequency.exponentialRampToValueAtTime(1400, t + 0.35);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    src.connect(fl); fl.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + 0.45);
  }

  burst(dur = 0.3, freq = 300, vol = 0.4, when) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = when ?? ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq; fl.Q.value = 1;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }
  beep(freq = 880, dur = 0.12, vol = 0.15, type = 'square') {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  // Mechaniker: Schlagschrauber „brrrt-brrrt“, dann metallisches Klacken (Teil sitzt)
  wrench() {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime;
    for (const [s, n] of [[0, 14], [0.42, 10], [0.78, 16]]) for (let i = 0; i < n; i++) this.burst(0.035, 1800 + (i % 3) * 300, 0.32, t0 + s + i * 0.022);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t0); o.frequency.linearRampToValueAtTime(70, t0 + 1.2);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.06, t0 + 0.05); g.gain.setValueAtTime(0.06, t0 + 1.1); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.25);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + 1.3);
    setTimeout(() => { this.beep(2600, 0.09, 0.1, 'triangle'); this.burst(0.12, 900, 0.5); }, 1250);
  }
  cash() { this.beep(1318, 0.1, 0.12); setTimeout(() => this.beep(1760, 0.18, 0.12), 90); }
}
