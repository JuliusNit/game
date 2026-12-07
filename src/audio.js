// Synthetische Sounds mit WebAudio: Motor, Reifenquietschen, Turbo, Sirene, Effekte
export class Audio {
  constructor() { this.ctx = null; this.enabled = true; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.6; this.master.connect(ctx.destination);

    // Motor: zwei Oszillatoren -> Verzerrung -> Tiefpass
    this.eng1 = ctx.createOscillator(); this.eng1.type = 'sawtooth';
    this.eng2 = ctx.createOscillator(); this.eng2.type = 'square';
    this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
    this.engFilter = ctx.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.Q.value = 3;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.5); }
    shaper.curve = curve;
    const g2 = ctx.createGain(); g2.gain.value = 0.35;
    this.eng1.connect(shaper); this.eng2.connect(g2); g2.connect(shaper);
    shaper.connect(this.engFilter); this.engFilter.connect(this.engGain); this.engGain.connect(this.master);
    this.eng1.start(); this.eng2.start();

    // Rauschen (Reifen, Abblasventil, Crash)
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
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
  }

  update(car, { siren = 0, muted = false, garage = false } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const st = car.st;
    const vol = muted ? 0 : 1;
    const f = (car.rpm / 60) * (st.cyl / 2);
    this.eng1.frequency.setTargetAtTime(f, t, 0.03);
    this.eng2.frequency.setTargetAtTime(f * 0.5, t, 0.03);
    this.engFilter.frequency.setTargetAtTime(300 + car.throttle * 1400 + car.rpm * 0.15, t, 0.05);
    this.engGain.gain.setTargetAtTime(vol * (garage ? 0.05 : 0.09 + car.throttle * 0.1), t, 0.05);
    const slip = Math.max(Math.abs(car.beta) > 0.2 ? Math.min(1, Math.abs(car.beta)) : 0, car.wheelspin ? 0.7 : 0);
    const tire = !garage && car.speed > 4 && !car.airborne ? slip : 0;
    this.tireGain.gain.setTargetAtTime(vol * tire * (car.driftMode ? 0.3 : 0.2), t, 0.05);
    this.tireFilter.frequency.setTargetAtTime(750 + car.speed * 6 + Math.abs(car.beta) * 500 + Math.sin(t * 23) * 60, t, 0.05);
    this.turboGain.gain.setTargetAtTime(vol * car.boost * 0.025, t, 0.05);
    this.turbo.frequency.setTargetAtTime(2500 + car.boost * 3500, t, 0.1);
    // Abblasventil
    if (st.boost > 0 && car.prevBoost > 0.3 && car.throttle === 0 && !this._blown) { this.burst(0.25, 2500, 0.15); this._blown = true; }
    if (car.throttle > 0) this._blown = false;
    // Sirene
    this.sirenGain.gain.setTargetAtTime(vol * siren * 0.05, t, 0.1);
    this.siren.frequency.setTargetAtTime((Math.floor(t * 1.6) % 2) ? 900 : 650, t, 0.02);
  }

  burst(dur = 0.3, freq = 300, vol = 0.4) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq; fl.Q.value = 1;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.05);
  }
  beep(freq = 880, dur = 0.12, vol = 0.15, type = 'square') {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  cash() { this.beep(1318, 0.1, 0.12); setTimeout(() => this.beep(1760, 0.18, 0.12), 90); }
}
