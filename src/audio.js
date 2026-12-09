// Sounds mit WebAudio. Motor: echte Aufnahmen von Pixabay (Pixabay-Inhaltslizenz, Quellen in
// docs/sounds.md) als Schleifen, je Motorbauart (R4, 6-Zylinder, V8, V10, V12) eine tiefe und eine
// hohe Drehzahl-Schleife, die mit der Drehzahl umgestimmt und überblendet werden. Darunter liegt leise
// der alte Synth-Motor (Mittelton, Lastgeräusch). Der Auspuff färbt den Klang (Bass, Resonanz, Höhen,
// Verzerrung), Turbo-Pfeifen, Flattern und Fehlzündungs-Knaller sind ebenfalls Aufnahmen.
// Schaltvorgänge (Klack, Zündunterbrechung), Hupe, Zughorn, Reifen, Sirene: Synth.
// Werkstatt: echte Aufnahme (Halle, Hebebühnen-Pumpe, Metallschläge) + Schlagschrauber, Ratsche, Lackierpistole.
import s_i4_low from './sounds/i4_low.wav?url';
import s_i4_high from './sounds/i4_high.wav?url';
import s_i6_low from './sounds/i6_low.wav?url';
import s_i6_high from './sounds/i6_high.wav?url';
import s_v8_low from './sounds/v8_low.wav?url';
import s_v8_high from './sounds/v8_high.wav?url';
import s_v10_low from './sounds/v10_low.wav?url';
import s_v10_mid from './sounds/v10_mid.wav?url';
import s_v10_high from './sounds/v10_high.wav?url';
import s_v12_low from './sounds/v12_low.wav?url';
import s_v12_high from './sounds/v12_high.wav?url';
import s_turbo from './sounds/turbo_whistle.wav?url';
import s_flutter from './sounds/turbo_flutter.wav?url';
import s_pop1 from './sounds/pop1.wav?url';
import s_pop2 from './sounds/pop2.wav?url';
import werkstattUrl from "./assets/sounds/werkstatt.mp3?url";

// rpm = Drehzahl, bei der das Stück aufgenommen wurde (aus der gemessenen Zündfrequenz)
export const ENGINE_BANKS = {
  i4: [{ url: s_i4_low, rpm: 885 }, { url: s_i4_high, rpm: 4800 }],
  i6: [{ url: s_i6_low, rpm: 660 }, { url: s_i6_high, rpm: 2600 }],
  v8: [{ url: s_v8_low, rpm: 705 }, { url: s_v8_high, rpm: 5850 }],
  v10: [{ url: s_v10_low, rpm: 816 }, { url: s_v10_mid, rpm: 2020 }, { url: s_v10_high, rpm: 4200 }],
  v12: [{ url: s_v12_low, rpm: 820 }, { url: s_v12_high, rpm: 3250 }],
};
export function bankFor(st) {
  const c = st.cyl || 4;
  if (st.layout === 'ROT' || c <= 4) return 'i4';
  return c >= 12 ? 'v12' : c >= 10 ? 'v10' : c >= 8 ? 'v8' : 'i6';
}
// Auspuff-Klang: Bass-Anhebung (shelf), Resonanz (pf/pg/pq), Höhen (lp + lpLoad bei Vollgas),
// Verzerrung (drive), Lautstärke, Knaller beim Gaswegnehmen (pops)
export const EXHAUSTS = {
  stock: { shelf: 0, pf: 900, pg: -3, pq: 0.8, lp: 1500, lpLoad: 1300, drive: 0, gain: 0.85, pops: 0 },
  dual: { shelf: 5, pf: 320, pg: 3, pq: 1, lp: 3200, lpLoad: 2800, drive: 0.12, gain: 1.0, pops: 0.5 },
  titan: { shelf: 2, pf: 1800, pg: 7, pq: 2.2, lp: 7000, lpLoad: 3000, drive: 0.25, gain: 1.05, pops: 0.8 },
  side: { shelf: 6, pf: 600, pg: 4, pq: 1, lp: 9500, lpLoad: 2500, drive: 0.6, gain: 1.25, pops: 1.4 },
};
const smooth = (x) => x * x * (3 - 2 * x);
// Überblend-Bereich zwischen zwei Aufnahmen (log. Drehzahl): nur dort, wo beide noch ohne Grenze
// umgestimmt werden können (tiefe höchstens 5-fach hoch, hohe höchstens 2,5-fach runter)
const RATE_MIN = 0.4, RATE_MAX = 5;
function xfade(lo, hi) {
  let a = Math.max(lo * 1.15, hi * RATE_MIN), b = Math.min(hi * 0.95, lo * RATE_MAX);
  if (b <= a * 1.1) { const m = Math.sqrt(a * b); a = m / 1.05; b = m * 1.05; }
  return [Math.log(a), Math.log(b)];
}

// Tuning-Turbos auf die Klänge abbilden: große Lader flattern, kleine pfeifen
const TURBO_SOUND = { t25: 'small', t28: 'small', twin: 'small', t35: 'big', t42: 'big' };
export class Audio {
  constructor() { this.ctx = null; this.enabled = true; this.hornOn = false; this.vol = { all: 1, motor: 1, fx: 1 }; this.paused = false; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.6;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    // getrennte Lautstärke: Motor (Motor, Reifen, Turbo) und Effekte (alles andere)
    this.eng = ctx.createGain(); this.eng.connect(this.master);
    this.fx = ctx.createGain(); this.fx.connect(this.master);
    this.setVolume(this.vol);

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
    for (const o of [this.eng1, this.eng2, this.eng3, this.lfo]) o.start();
    exNoise.start();

    // Auspuff-Kette: alles vom Motor (Aufnahmen + Synth) läuft hier durch
    this.exIn = ctx.createGain();
    this.exShelf = ctx.createBiquadFilter(); this.exShelf.type = 'lowshelf'; this.exShelf.frequency.value = 140;
    this.exPeak = ctx.createBiquadFilter(); this.exPeak.type = 'peaking';
    this.exLp = ctx.createBiquadFilter(); this.exLp.type = 'lowpass'; this.exLp.Q.value = 0.7;
    this.exDry = ctx.createGain(); this.exWet = ctx.createGain(); this.exWet.gain.value = 0;
    const drive = ctx.createWaveShaper(); const dc = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; dc[i] = Math.tanh(x * 5) * 0.55; }
    drive.curve = dc; drive.oversample = '2x';
    this.exOut = ctx.createGain();
    this.exIn.connect(this.exShelf); this.exShelf.connect(this.exPeak); this.exPeak.connect(this.exLp);
    this.exLp.connect(this.exDry); this.exLp.connect(drive); drive.connect(this.exWet);
    this.exDry.connect(this.exOut); this.exWet.connect(this.exOut);
    this.exOut.connect(this.shiftDuck); this.shiftDuck.connect(this.eng);
    this.synthBus = ctx.createGain(); this.synthBus.gain.value = 1;
    this.engGain.connect(this.synthBus); this.synthBus.connect(this.exIn);
    this.sampleGain = ctx.createGain(); this.sampleGain.gain.value = 0;
    this.sampleGain.connect(this.exIn);
    this.layers = []; this.bankId = null;
    this.bufs = {};
    this.loadSamples();

    // Reifen
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    this.tireFilter = ctx.createBiquadFilter(); this.tireFilter.type = 'bandpass'; this.tireFilter.frequency.value = 1100; this.tireFilter.Q.value = 6;
    this.tireGain = ctx.createGain(); this.tireGain.gain.value = 0;
    noise.connect(this.tireFilter); this.tireFilter.connect(this.tireGain); this.tireGain.connect(this.eng);
    noise.start();

    // Turbo-Pfeifen
    this.turbo = ctx.createOscillator(); this.turbo.type = 'sine'; this.turbo.frequency.value = 3000;
    this.turboGain = ctx.createGain(); this.turboGain.gain.value = 0;
    this.turbo.connect(this.turboGain); this.turboGain.connect(this.eng); this.turbo.start();
    // Turbo-Pfeifen als Aufnahme (Schleife), startet sobald geladen; Kompressor-Heulen (Roots) als Synth
    this.turboSGain = ctx.createGain(); this.turboSGain.gain.value = 0;
    const tbp = ctx.createBiquadFilter(); tbp.type = 'highpass'; tbp.frequency.value = 700;
    this.turboSGain.connect(tbp); tbp.connect(this.eng);
    this.spool = 0;
    this.whine = ctx.createOscillator(); this.whine.type = 'sawtooth';
    const wbp = ctx.createBiquadFilter(); wbp.type = 'bandpass'; wbp.Q.value = 3; this.whineBp = wbp;
    this.whineGain = ctx.createGain(); this.whineGain.gain.value = 0;
    this.whine.connect(wbp); wbp.connect(this.whineGain); this.whineGain.connect(this.eng); this.whine.start();

    // Sirene
    this.siren = ctx.createOscillator(); this.siren.type = 'triangle';
    this.sirenGain = ctx.createGain(); this.sirenGain.gain.value = 0;
    this.siren.connect(this.sirenGain); this.sirenGain.connect(this.fx); this.siren.start();

    // Hupe: zwei verstimmte Töne (wie eine echte Zweiklang-Fanfare)
    this.hornGain = ctx.createGain(); this.hornGain.gain.value = 0;
    const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 2200;
    const hs = ctx.createWaveShaper(); const hc = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; hc[i] = Math.tanh(x * 4); } hs.curve = hc;
    for (const f of [415, 520]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.5; o.connect(g); g.connect(hs); o.start(); }
    hs.connect(hf); hf.connect(this.hornGain); this.hornGain.connect(this.fx);
    this.loadWorkshop();
  }

  update(car, { siren = 0, muted = false, garage = false } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const st = car.st;
    const vol = muted ? 0 : 1;
    this.master.gain.setTargetAtTime(muted ? 0 : 0.6 * this.vol.all, t, 0.05);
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
    this.exGain.gain.setTargetAtTime(garage ? 0 : (0.25 + load * 0.6) * (st.exLoud || 1), t, 0.05);
    this.engFilter.frequency.setTargetAtTime(260 + load * 1800 + car.rpm * 0.18, t, 0.04);
    this.engPeak.frequency.setTargetAtTime(cyl === 8 ? 140 : 220 + car.rpm * 0.03, t, 0.1);
    this.engGain.gain.setTargetAtTime(vol * (garage ? 0 : 0.08 + load * 0.11), t, 0.05);
    const slip = Math.max(Math.abs(car.beta) > 0.2 ? Math.min(1, Math.abs(car.beta)) : 0, car.wheelspin ? 0.7 : 0);
    const tire = !garage && car.speed > 4 && !car.airborne ? slip : 0;
    this.tireGain.gain.setTargetAtTime(vol * tire * (car.driftMode ? 0.3 : 0.2), t, 0.05);
    this.tireFilter.frequency.setTargetAtTime(750 + car.speed * 6 + Math.abs(car.beta) * 500 + Math.sin(t * 23) * 60, t, 0.05);
    // --- Aufnahmen: Motor-Schleifen je Bauart, Auspuff-Klang ---
    const bank = bankFor(st);
    if (bank !== this.bankId) this.setBank(bank);
    const ready = this.layers.length && this.layers.every((l) => l.src);
    this.synthBus.gain.setTargetAtTime(ready ? 0.35 : 1, t, 0.2);
    this.sampleGain.gain.setTargetAtTime(ready && !garage ? vol * (0.5 + load * 0.4) : 0, t, 0.05);
    if (ready) {
      // Überblendung im Logarithmus der Drehzahl zwischen benachbarten Aufnahmen (siehe xfade)
      const lr = Math.log(Math.max(500, car.rpm));
      const L = this.layers;
      for (let i = 0; i < L.length; i++) {
        let w = 1;
        if (i > 0) { const [a, b] = xfade(L[i - 1].rpm, L[i].rpm); w = Math.min(w, smooth(Math.max(0, Math.min(1, (lr - a) / Math.max(0.05, b - a))))); }
        if (i < L.length - 1) { const [a, b] = xfade(L[i].rpm, L[i + 1].rpm); w = Math.min(w, 1 - smooth(Math.max(0, Math.min(1, (lr - a) / Math.max(0.05, b - a))))); }
        L[i].g.gain.setTargetAtTime(Math.sqrt(w), t, 0.04);
        L[i].src.playbackRate.setTargetAtTime(Math.max(RATE_MIN, Math.min(RATE_MAX, car.rpm / L[i].rpm)), t, 0.02);
      }
    }
    const ex = EXHAUSTS[st.exhaust] || EXHAUSTS.stock;
    this.exShelf.gain.setTargetAtTime(ex.shelf, t, 0.1);
    this.exPeak.frequency.setTargetAtTime(ex.pf, t, 0.1); this.exPeak.gain.setTargetAtTime(ex.pg, t, 0.1); this.exPeak.Q.setTargetAtTime(ex.pq, t, 0.1);
    this.exLp.frequency.setTargetAtTime(ex.lp + load * ex.lpLoad + car.rpm * 0.2, t, 0.05);
    this.exWet.gain.setTargetAtTime(ex.drive * (0.4 + load * 0.6), t, 0.05);
    this.exDry.gain.setTargetAtTime(1 - ex.drive * 0.4, t, 0.1);
    this.exOut.gain.setTargetAtTime(ex.gain, t, 0.1);
    // Knaller beim Gaswegnehmen aus hoher Drehzahl (Sportauspuff und lauter)
    if (ex.pops > 0 && !garage && this.lastLoad > 0.6 && load < 0.1 && car.rpm > st.maxRpm * 0.55) this.crackle(ex.pops, vol);
    this.lastLoad = load;

    // --- Lader ---
    const kind = TURBO_SOUND[st.turboKind] || st.turboKind || (st.stockTurbos ? 'stock' : null);
    let spoolT = 0;
    if (kind === 'roots') spoolT = 0;
    else if (kind) spoolT = st.boost > 0 ? car.boost / st.boost : (load > 0.5 && car.rpm > st.maxRpm * 0.4 ? 1 : 0);
    this.spool += (spoolT - this.spool) * Math.min(1, (spoolT > this.spool ? 1.6 : 6) / 60);
    const big = kind === 'big';
    const tLoud = kind === 'stock' ? (st.stockTurbos > 1 ? 0.07 : 0.06) : big ? 0.11 : 0.08;
    if (this.turboSrc) {
      this.turboSGain.gain.setTargetAtTime(garage ? 0 : vol * this.spool * tLoud, t, 0.05);
      this.turboSrc.playbackRate.setTargetAtTime((big ? 0.55 : 0.75) + this.spool * (big ? 0.9 : 0.8) + car.rpm / 20000, t, 0.08);
      this.turboGain.gain.setTargetAtTime(0, t, 0.05);
    } else {
      this.turboGain.gain.setTargetAtTime(garage ? 0 : vol * this.spool * 0.025, t, 0.05);
      this.turbo.frequency.setTargetAtTime(2500 + this.spool * 3500, t, 0.1);
    }
    // Abblasventil bzw. Flattern, wenn bei Ladedruck das Gas zugeht
    if (kind && kind !== 'roots' && this.spool > 0.45 && load === 0 && !this._blown) { this.blowOff(0.8, kind); this._blown = true; }
    if (load > 0) this._blown = false;
    // Roots-Kompressor: Heulen proportional zur Drehzahl
    const wf = car.rpm / 60 * 7;
    this.whine.frequency.setTargetAtTime(wf, t, 0.02); this.whineBp.frequency.setTargetAtTime(wf * 2, t, 0.05);
    this.whineGain.gain.setTargetAtTime((kind === 'roots' || st.compKind) && !garage ? vol * (0.012 + load * 0.035) : 0, t, 0.05);
    this.sirenGain.gain.setTargetAtTime(vol * siren * 0.05, t, 0.1);
    this.siren.frequency.setTargetAtTime((Math.floor(t * 1.6) % 2) ? 900 : 650, t, 0.02);
  }

  // Lautstärken 0..1 (Gesamt, Motor, Effekte); pausiert = Motor und Effekte still
  setVolume(v) {
    Object.assign(this.vol, v);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.eng.gain.setTargetAtTime(this.paused ? 0 : this.vol.motor, t, 0.05);
    this.fx.gain.setTargetAtTime(this.paused ? 0 : this.vol.fx, t, 0.05);
    this.master.gain.setTargetAtTime(0.6 * this.vol.all, t, 0.05);
  }
  setPaused(p) { this.paused = p; this.setVolume({}); }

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
    f.connect(g); g.connect(this.fx);
  }
  trainHorn(vol = 0.2) {
    if (!this.ctx || vol < 0.01) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + 1.3); g.gain.linearRampToValueAtTime(0, t + 1.6);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    for (const fr of [277, 349, 415]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 1.7); }
    f.connect(g); g.connect(this.fx);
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
      const kind = TURBO_SOUND[st.turboKind] || st.turboKind || (st.stockTurbos ? 'stock' : null);
      if (kind && kind !== 'roots' && this.spool > 0.3) this.blowOff(0.6, kind);
    } else this.burst(0.05, 900, 0.12, t + 0.02); // Zwischengas beim Runterschalten
    // Klack
    this.burst(0.05, 180, 0.25, t);
    this.beep(2400, 0.02, 0.05, 'square');
  }
  // Aufnahmen laden (WAV-Dateien in src/sounds, beim Einzeldatei-Build eingebettet)
  loadSamples() {
    const urls = { turbo: s_turbo, flutter: s_flutter, pop1: s_pop1, pop2: s_pop2 };
    for (const [k, bank] of Object.entries(ENGINE_BANKS)) bank.forEach((l, i) => { urls[k + i] = l.url; });
    this.bufP = {};
    for (const [k, u] of Object.entries(urls)) {
      this.bufP[k] = fetch(u).then((r) => r.arrayBuffer()).then((ab) => this.ctx.decodeAudioData(ab)).then((b) => {
        this.bufs[k] = b;
        if (k === 'turbo') {
          const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true;
          s.connect(this.turboSGain); s.start(); this.turboSrc = s;
        }
        return b;
      }).catch((e) => { console.warn('Sound nicht geladen:', k, e); return null; });
    }
  }
  // Motor-Bauart wechseln: alte Schleifen aus, neue an (alle laufen synchron als Schleife)
  setBank(id) {
    this.bankId = id;
    const t = this.ctx.currentTime;
    for (const l of this.layers) { l.g.gain.setTargetAtTime(0, t, 0.05); if (l.src) l.src.stop(t + 0.3); }
    const layers = ENGINE_BANKS[id].map((l, i) => {
      const g = this.ctx.createGain(); g.gain.value = 0; g.connect(this.sampleGain);
      return { rpm: l.rpm, g, src: null, key: id + i };
    });
    this.layers = layers;
    for (const l of layers) {
      this.bufP[l.key].then((b) => {
        if (!b || this.layers !== layers) return;
        const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true;
        s.connect(l.g); s.start(this.ctx.currentTime, Math.random() * b.duration); l.src = s;
      });
    }
  }
  // Fehlzündungs-Knall aus der Aufnahme (mit zufälliger Tonhöhe, damit nicht jeder gleich klingt)
  pop(vol = 0.35, when) {
    if (!this.ctx) return;
    const b = this.bufs[Math.random() < 0.6 ? 'pop1' : 'pop2'];
    if (!b) { this.burst(0.06, 600, vol, when); return; }
    const t = when ?? this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = 0.8 + Math.random() * 0.6;
    const g = this.ctx.createGain(); g.gain.value = vol;
    s.connect(g); g.connect(this.eng); s.start(t, 0, 0.25 + Math.random() * 0.2);
    g.gain.setValueAtTime(vol, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  }
  // Knistern/Knallen nach dem Gaswegnehmen: mehrere Knaller in unregelmäßigen Abständen
  crackle(amount = 1, vol = 1) {
    if (!this.ctx || vol <= 0) return;
    const t = this.ctx.currentTime, n = Math.round(2 + amount * 3 + Math.random() * 2);
    let k = t + 0.05;
    for (let i = 0; i < n; i++) { this.pop((0.25 + Math.random() * 0.25) * Math.min(1.4, amount) * vol, k); k += 0.05 + Math.random() * 0.14; }
  }
  blowOff(vol = 1, kind = 'small') {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    // großer Turbo: echtes Flattern (Aufnahme), sonst Abblasventil-Zischen
    if (kind === 'big' && this.bufs.flutter) {
      const s = ctx.createBufferSource(); s.buffer = this.bufs.flutter; s.playbackRate.value = 0.9 + Math.random() * 0.2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.6 * vol, t); g.gain.setValueAtTime(0.6 * vol, t + 0.5); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      s.connect(g); g.connect(this.fx); s.start(t, 0, 1.2); return;
    }
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 2.5;
    fl.frequency.setValueAtTime(3800, t); fl.frequency.exponentialRampToValueAtTime(1400, t + 0.35);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    src.connect(fl); fl.connect(g); g.connect(this.fx);
    src.start(t); src.stop(t + 0.45);
  }

  burst(dur = 0.3, freq = 300, vol = 0.4, when) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = when ?? ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq; fl.Q.value = 1;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(this.fx);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }
  beep(freq = 880, dur = 0.12, vol = 0.15, type = 'square') {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + dur + 0.02);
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
  // ---------- Werkstatt-Geräusche (echte Aufnahme src/assets/sounds/werkstatt.mp3 + passende Synth-Werkzeuge) ----------
  // Aufbau der Aufnahme (per Spektrum bestimmt): 0–2,4 s und 14,4–17,9 s ruhige Halle,
  // 2,7–8,3 s Pumpenmotor (Hebebühne fährt), ~13,3 s und ~14,2 s metallische Schläge (Rasten/Werkzeug).
  loadWorkshop() {
    if (!this.ctx || this.ws) return;
    this.ws = { ready: false };
    fetch(werkstattUrl).then((r) => r.arrayBuffer()).then((ab) => this.ctx.decodeAudioData(ab)).then((b) => {
      const sr = b.sampleRate;
      const ch = [...Array(b.numberOfChannels)].map((_, i) => b.getChannelData(i));
      const peak = (a, e) => { let best = a * sr, m = 0; for (let i = Math.floor(a * sr); i < e * sr; i++) { const v = Math.abs(ch[0][i]); if (v > m) { m = v; best = i; } } return best / sr; };
      // Halle: beide ruhigen Stücke aneinander, mit Überblendung, damit die Schleife nicht klickt
      const A = [0.05, 2.4], B = [14.45, 17.9], X = 0.35;
      const la = Math.floor((A[1] - A[0]) * sr), lb = Math.floor((B[1] - B[0]) * sr), lx = Math.floor(X * sr), len = la + lb - 2 * lx;
      const amb = this.ctx.createBuffer(b.numberOfChannels, len, sr);
      ch.forEach((src, c) => {
        const o = amb.getChannelData(c), a0 = Math.floor(A[0] * sr), b0 = Math.floor(B[0] * sr);
        for (let i = 0; i < len; i++) {
          let v;
          if (i < la - lx) v = src[a0 + i];
          else if (i < la) { const k = (i - (la - lx)) / lx; v = src[a0 + i] * (1 - k) + src[b0 + i - (la - lx)] * k; }
          else v = src[b0 + i - (la - lx)];
          // Schleifenende in den Anfang überblenden
          if (i >= len - lx) { const k = (i - (len - lx)) / lx; v = v * (1 - k) + src[a0 + (i - (len - lx))] * k; }
          o[i] = v;
        }
      });
      Object.assign(this.ws, { buf: b, amb, ready: true, clank1: peak(12.9, 13.6) - 0.01, clank2: peak(13.8, 14.4) - 0.01 });
      if (this.ambVol) this.workshopAmbience(this.ambVol);
    }).catch((e) => console.warn('Werkstatt-Sound nicht geladen', e));
  }
  // Ausschnitt der Aufnahme abspielen (mit kurzen Blenden gegen Knackser)
  wsPlay(from, dur, vol = 0.5, when, rate = 1) {
    if (!this.ws || !this.ws.ready) return null;
    const ctx = this.ctx, t = when ?? ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.ws.buf; s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + Math.max(0.04, dur - 0.25)); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(g); g.connect(this.fx); s.start(t, from, dur + 0.05);
    return { s, g };
  }
  // Hallen-Ambiente als Schleife: 0 = aus, sonst Lautstärke
  workshopAmbience(vol) {
    this.ambVol = vol;                     // gemerkt, falls der Ton erst später startet
    if (!this.ctx) return;
    this.loadWorkshop();
    if (!this.ws.ready) return;
    const t = this.ctx.currentTime;
    if (vol > 0 && !this.ws.ambSrc) {
      const s = this.ctx.createBufferSource(); s.buffer = this.ws.amb; s.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0;
      s.connect(g); g.connect(this.fx); s.start();
      this.ws.ambSrc = s; this.ws.ambGain = g;
    }
    if (this.ws.ambGain) this.ws.ambGain.gain.setTargetAtTime(vol, t, 0.4);
  }
  // Hebebühne fährt hoch: Pumpenmotor aus der Aufnahme, so lange wie die Fahrt dauert
  liftPump(dur) {
    if (!this.ws || !this.ws.ready) return;
    this.wsPlay(2.65, Math.min(5.5, dur + 0.25), 0.55);
  }
  // Sicherungsrasten der Säulen: leises „Klack“ bei jeder Raste
  liftLatch(vol = 0.12) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.burst(0.03, 2600, vol, t); this.burst(0.05, 700, vol * 0.8, t + 0.005);
  }
  // oben eingerastet / Metall abgelegt: echter Schlag aus der Aufnahme
  clank(which = 1, vol = 0.5, when) {
    if (!this.ws || !this.ws.ready) { this.burst(0.25, 900, vol * 0.6, when); return; }
    this.wsPlay(which === 1 ? this.ws.clank1 : this.ws.clank2, 0.45, vol, when);
  }
  // Druckluft-Schlagschrauber: Luftmotor + Hammerwerk (~24 Schläge/s), am Ende Luft-Zischen
  impactWrench(dur = 0.5, when) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = when ?? ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(1500, t); bp.frequency.linearRampToValueAtTime(2300, t + dur);
    const am = ctx.createGain(); am.gain.value = 0.55;
    const ham = ctx.createOscillator(); ham.type = 'square';
    ham.frequency.setValueAtTime(19, t); ham.frequency.linearRampToValueAtTime(26, t + dur);
    const hd = ctx.createGain(); hd.gain.value = 0.45; ham.connect(hd); hd.connect(am.gain);
    const whine = ctx.createOscillator(); whine.type = 'sawtooth';
    whine.frequency.setValueAtTime(520, t); whine.frequency.linearRampToValueAtTime(760, t + dur);
    const wg = ctx.createGain(); wg.gain.value = 0.05;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32, t + 0.02);
    g.gain.setValueAtTime(0.32, t + dur - 0.04); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(bp); bp.connect(am); whine.connect(wg); wg.connect(am); am.connect(g); g.connect(this.fx);
    src.start(t, Math.random()); src.stop(t + dur + 0.05); ham.start(t); ham.stop(t + dur + 0.05); whine.start(t); whine.stop(t + dur + 0.05);
    // Luft entweicht beim Loslassen
    const air = ctx.createBufferSource(); air.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4500;
    const ag = ctx.createGain(); ag.gain.setValueAtTime(0.0001, t + dur); ag.gain.exponentialRampToValueAtTime(0.06, t + dur + 0.03); ag.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.3);
    air.connect(hp); hp.connect(ag); ag.connect(this.fx); air.start(t + dur, Math.random()); air.stop(t + dur + 0.35);
  }
  // Knarre/Ratsche: schnelle helle Klicks
  ratchet(n = 10, when) {
    if (!this.ctx) return;
    const t = when ?? this.ctx.currentTime;
    for (let i = 0; i < n; i++) { const k = t + i * 0.075 + (i % 5 === 4 ? 0.12 : 0) + Math.floor(i / 5) * 0.12; this.burst(0.018, 3800, 0.16, k); this.burst(0.03, 1200, 0.07, k); }
    return n * 0.075 + Math.floor(n / 5) * 0.24;
  }
  // Lackierpistole: zwei Sprühstöße
  spray(when) {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = when ?? ctx.currentTime;
    for (const [o, d] of [[0, 0.7], [0.95, 0.9]]) {
      const t = t0 + o, s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.06); g.gain.setValueAtTime(0.13, t + d - 0.1); g.gain.linearRampToValueAtTime(0, t + d);
      s.connect(hp); hp.connect(g); g.connect(this.fx); s.start(t, Math.random()); s.stop(t + d + 0.05);
    }
  }
  // Teil ein-/ausbauen: passendes Werkzeug je nach Teil
  partSwap(k) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (k === 'paint' || k === 'finish' || k === 'livery' || k === 'accent' || k === 'rimColor') { this.spray(t); return; }
    if (k === 'neon') { this.ratchet(5, t); this.beep(120, 0.35, 0.05, 'sawtooth'); return; }
    if (k === 'decor') { this.clank(2, 0.45, t); return; }
    if (k === 'car') { this.clank(1, 0.4, t); this.impactWrench(0.35, t + 0.5); return; }
    if (k === 'tires' || k === 'rims') {                      // vier Räder, je ein Stoß mit dem Schlagschrauber
      for (let i = 0; i < 4; i++) this.impactWrench(0.42, t + i * 0.62);
      this.clank(2, 0.3, t + 2.55); return;
    }
    if (k === 'lights' || k === 'hood' || k === 'bodykit' || k === 'kit' || k === 'front' || k === 'side' || k === 'rear' || k === 'fender' || k === 'wing') { const d = this.ratchet(8, t); this.clank(2, 0.3, t + d + 0.1); return; }
    // Motor, Turbo, Auspuff, Getriebe, Fahrwerk: Ratsche lösen, Schlagschrauber anziehen, Teil ablegen
    const d = this.ratchet(6, t);
    this.impactWrench(0.55, t + d + 0.15); this.impactWrench(0.4, t + d + 0.9);
    this.clank(1, 0.4, t + d + 1.45);
  }
}
