// Sounds mit WebAudio. Motor: echte Aufnahmen von Pixabay (Pixabay-Inhaltslizenz, Quellen in
// docs/sounds.md) als Schleifen, je Motorbauart (R4, 6-Zylinder, V8, V10, V12) eine tiefe und eine
// hohe Drehzahl-Schleife, die mit der Drehzahl umgestimmt und überblendet werden. Darunter liegt leise
// der alte Synth-Motor (Mittelton, Lastgeräusch). Der Auspuff färbt den Klang (Bass, Resonanz, Höhen,
// Verzerrung), Turbo-Pfeifen, Flattern und Fehlzündungs-Knaller sind ebenfalls Aufnahmen.
// Schaltvorgänge (Klack, Zündunterbrechung), Hupe, Zughorn, Reifen, Sirene: Synth.
// Werkstatt: echte Aufnahme (Halle, Hebebühnen-Pumpe, Metallschläge) + Schlagschrauber, Ratsche, Lackierpistole.
import { tonLaden } from './tonladen.js';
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
import s_v12_mid from './sounds/v12_mid.wav?url';
import s_v12t_mid from './sounds/v12t_mid.wav?url';
import s_v12t_high from './sounds/v12t_high.wav?url';
import s_turbo from './sounds/turbo_whistle.wav?url';
import werkstattUrl from "./assets/sounds/werkstatt.mp3?url";

// rpm = Drehzahl, bei der das Stück aufgenommen wurde (aus der gemessenen Zündfrequenz)
export const ENGINE_BANKS = {
  i4: [{ url: s_i4_low, rpm: 885 }, { url: s_i4_high, rpm: 4800 }],
  i6: [{ url: s_i6_low, rpm: 660 }, { url: s_i6_high, rpm: 2600 }],
  // Fünfzylinder: Vierzylinder-Aufnahme so umgestimmt, dass die Zündfrequenz stimmt (2,5 statt 2 Zündungen je Umdrehung)
  i5: [{ url: s_i4_low, rpm: 708 }, { url: s_i4_high, rpm: 3840 }],
  v8: [{ url: s_v8_low, rpm: 705 }, { url: s_v8_high, rpm: 5850 }],
  v10: [{ url: s_v10_low, rpm: 816 }, { url: s_v10_mid, rpm: 2020 }, { url: s_v10_high, rpm: 4116 }],
  v12: [{ url: s_v12_low, rpm: 660 }, { url: s_v12_mid, rpm: 2480 }],
  // V12 mit Motortuning (ab Stage 1): begradigte Mitte + eigene Aufnahme oben, jault bei hoher Drehzahl nicht
  v12t: [{ url: s_v12_low, rpm: 660 }, { url: s_v12t_mid, rpm: 2480 }, { url: s_v12t_high, rpm: 3900 }],
};
export function bankFor(st) {
  const c = st.cyl || 4;
  if (st.layout === 'ROT' || c <= 4) return 'i4';
  if (c === 5) return 'i5';
  return c >= 12 ? 'v12' : c >= 10 ? 'v10' : c >= 8 ? 'v8' : 'i6';
}
// Eigener Klang je Motor (Schlüssel = Motor-Id aus cars.js). Jeder Motor nutzt die Aufnahmen seiner
// Bauart (bank) und wird dann eigen gefärbt: low = Bass (dB bei 160 Hz), tone/toneF/toneQ = Resonanz
// (dB, Hz, Güte), high = Höhen (dB ab 3 kHz), rasp = Rauheit/Verzerrung (0..1), lope = Unrundheit bei
// niedriger Drehzahl (0..1; scharfe Nockenwelle, Boxer, Wankel), lopeMul = Takt der Unrundheit
// (1 = einmal pro Arbeitsspiel), synth = Anteil des Synth-Motors, wave = dessen Wellenform,
// vtec = ab dieser Drehzahl schaltet der Klang auf scharf (Honda), gain = Lautstärke (1 = normal).
export const ENGINE_SOUND = {
  b6: { bank: 'i4', low: -4, tone: 5, toneF: 2100, toneQ: 1.4, high: 5, rasp: 0.04, lope: 0.05, synth: 0.3 }, // kleiner, heller, sirrender Sauger
  m102: { bank: 'i4', low: 3, tone: -4, toneF: 1800, toneQ: 0.8, high: -6, rasp: 0, lope: 0.08, synth: 0.2 }, // weich, gedämpft
  sr20r: { bank: 'i4', low: 3, tone: 8, toneF: 720, toneQ: 1.6, high: -1, rasp: 0.4, lope: 0.07, synth: 0.35 }, // SR20 Red Top (180SX), etwas heller
  sr20: { bank: 'i4', low: 3, tone: 8, toneF: 700, toneQ: 1.6, high: -1, rasp: 0.42, lope: 0.07, synth: 0.35 }, // tiefer, rauer Turbo-Vierer
  lampredi: { bank: 'i4', low: 2, tone: 6, toneF: 1050, toneQ: 1.5, high: 1, rasp: 0.48, lope: 0.1, synth: 0.36 }, // Delta Integrale: kehliger, rauer Rallye-Vierer mit Turbo
  audi5: { bank: 'i5', low: 3, tone: 9, toneF: 560, toneQ: 1.7, high: 1, rasp: 0.38, lope: 0.35, synth: 0.5 }, // Fünfzylinder: kehliges, unrundes Trompeten
  r13b: { bank: 'i4', low: -2, tone: 7, toneF: 1700, toneQ: 2.2, high: 5, rasp: 0.5, lope: 0.4, lopeMul: 1.5, synth: 0.55, wave: 'square' }, // Wankel: „Brapp“, sägt
  ford300: { bank: 'i6', low: 6, tone: -3, toneF: 1300, toneQ: 0.9, high: -7, rasp: 0.08, lope: 0.15, synth: 0.3 }, // Pickup-Sechser: tief, dumpf
  m30: { bank: 'i6', low: 0, tone: 5, toneF: 1300, toneQ: 1, high: 3, rasp: 0, lope: 0.03, synth: 0.2 }, // seidiger, klarer BMW-Reihensechser
  m64: { bank: 'i6', low: 2, tone: 10, toneF: 420, toneQ: 2, high: -2, rasp: 0.32, lope: 0.4, lopeMul: 2, synth: 0.6, wave: 'square' }, // Boxer: hohl, blubbernd
  ej22: { bank: 'i4', low: 6, tone: 9, toneF: 360, toneQ: 1.8, high: -3, rasp: 0.34, lope: 0.55, lopeMul: 1, synth: 0.5, wave: 'square' }, // Subaru-Boxer: tief, wummernd durch ungleich lange Krümmer
  c30a: { bank: 'i6', low: 2, tone: 0, toneF: 1600, toneQ: 1.2, high: -2, rasp: 0.05, lope: 0.03, synth: 0.3, vtec: 5800 }, // V6: brav, ab 5800 VTEC scharf
  rb26: { bank: 'i6', low: -1, tone: 8, toneF: 1900, toneQ: 2.2, high: 5, rasp: 0.45, lope: 0.05, synth: 0.35 }, // heiser, metallisch
  jz2: { bank: 'i6', low: 6, tone: 5, toneF: 620, toneQ: 1.2, high: -3, rasp: 0.15, lope: 0.04, synth: 0.3 }, // voll und tief
  ford428: { bank: 'v8', low: 5, tone: 6, toneF: 400, toneQ: 1.4, high: -4, rasp: 0.32, lope: 0.6, synth: 0.45 }, // Ami-V8 mit scharfer Nockenwelle
  ls6: { bank: 'v8', low: 4, tone: 4, toneF: 800, toneQ: 1.1, high: 0, rasp: 0.18, lope: 0.25, synth: 0.35, gain: 1.2 }, // Corvette Z06, kräftiger Klang
  ls3: { bank: 'v8', low: 3, tone: 3, toneF: 950, toneQ: 1, high: 1, rasp: 0.12, lope: 0.15, synth: 0.3, gain: 1.3 }, // moderner V8, glatter
  v10: { bank: 'v10', low: 2, tone: 5, toneF: 2000, toneQ: 1.4, high: 3, rasp: 0.22, lope: 0.06, synth: 0.25, gain: 1.75 }, // laut, kreischt oben raus
  v12: { bank: 'v12', low: 3, tone: 4, toneF: 1300, toneQ: 1.2, high: 2, rasp: 0.12, lope: 0.04, synth: 0.2, gain: 1.75 }, // voll, laut, glatt
};
export function engineSound(st) { return ENGINE_SOUND[st.engineId] || { bank: bankFor(st), low: 0, tone: 0, toneF: 1000, toneQ: 1, high: 0, rasp: 0.1, lope: 0.1, synth: 0.35 }; }

// Auspuff-Klang (Schlüssel = pipe aus tuning.js, null = Serie): Bass-Anhebung (shelf), Resonanz
// (pf/pg/pq), Höhen (lp + lpLoad bei Vollgas), Verzerrung (drive), Lautstärke (gain).
// Knaller beim Gaswegnehmen: pops = wie viele (0 = keine), crack = wie hell/scharf, boom = wie viel Wumms.
export const EXHAUSTS = {
  stock: { shelf: 0, pf: 900, pg: -3, pq: 0.8, lp: 1500, lpLoad: 1300, drive: 0, gain: 0.85, pops: 0 },
  dual: { shelf: 4, pf: 320, pg: 3, pq: 1, lp: 3200, lpLoad: 2800, drive: 0.12, gain: 1.0, pops: 0.5, crack: 0.5, boom: 0.6 }, // tiefes Brummen
  quad: { shelf: 6, pf: 250, pg: 4, pq: 1.2, lp: 3800, lpLoad: 3000, drive: 0.16, gain: 1.08, pops: 0.6, crack: 0.45, boom: 0.8 }, // breit, voll
  cannon: { shelf: 1, pf: 1800, pg: 7, pq: 2.2, lp: 7000, lpLoad: 3000, drive: 0.25, gain: 1.05, pops: 0.8, crack: 1, boom: 0.3 }, // hell, metallisch, Reiskocher
  center: { shelf: 3, pf: 1150, pg: 5, pq: 1.6, lp: 6000, lpLoad: 3000, drive: 0.4, gain: 1.12, pops: 1, crack: 0.8, boom: 0.5 }, // rau wie ein Rennwagen
  side: { shelf: 6, pf: 600, pg: 4, pq: 1, lp: 9500, lpLoad: 2500, drive: 0.6, gain: 1.25, pops: 1.4, crack: 0.7, boom: 0.8 }, // offen, brutal
  stack: { shelf: 4, pf: 430, pg: 7, pq: 2.6, lp: 5000, lpLoad: 3000, drive: 0.3, gain: 1.2, pops: 1.1, crack: 0.6, boom: 0.7 }, // Rohrresonanz, hallig
  zoomies: { shelf: 7, pf: 800, pg: 5, pq: 1, lp: 11000, lpLoad: 2000, drive: 0.75, gain: 1.35, pops: 1.6, crack: 0.9, boom: 1 }, // ungedämpft, laut
};

// Eigener Turbo-Klang. whistle = Tonhöhe des Pfeifens (1 = Aufnahme), wLoud = dessen Lautstärke.
// Flattern beim Gaswegnehmen: erst ein langer Ton (first = Länge in s), dann „tu-tu-tu“ mit rate
// Stößen pro Sekunde, die mit jedem Stoß etwas schneller (accel) und tiefer (drop) werden.
// count = wie viele Stöße, freq/q = Klangfarbe (hoch = „ti“, tief = „tu“), loud = Lautstärke,
// twin = zwei Lader versetzt, bov = vorher kurzes Zischen des Abblasventils.
export const TURBO_SOUND = {
  stock1: { whistle: 0.9, wLoud: 0.06, first: 0.22, rate: 12, count: 7, accel: 0.96, drop: 0.97, freq: 1100, q: 6, loud: 0.5 }, // Serien-Turbo (SR20)
  stock2: { whistle: 1.0, wLoud: 0.07, first: 0.2, rate: 13, count: 8, accel: 0.96, drop: 0.97, freq: 1250, q: 6, loud: 0.5, twin: true }, // Serien-Biturbo
  t25: { whistle: 1.3, wLoud: 0.07, first: 0.17, rate: 15, count: 7, accel: 0.96, drop: 0.975, freq: 1700, q: 7, loud: 0.45 }, // klein: „ti-ti-ti“
  t28: { whistle: 1.05, wLoud: 0.08, first: 0.21, rate: 13, count: 8, accel: 0.96, drop: 0.97, freq: 1250, q: 6, loud: 0.5, bov: 0.5 }, // mit Blow-off
  t35: { whistle: 0.8, wLoud: 0.1, first: 0.28, rate: 10, count: 9, accel: 0.965, drop: 0.965, freq: 800, q: 5, loud: 0.65 }, // groß: tiefer, langsamer
  t42: { whistle: 0.62, wLoud: 0.12, first: 0.36, rate: 8, count: 10, accel: 0.965, drop: 0.96, freq: 520, q: 4.5, loud: 0.8 }, // riesig: TUUU – TU – TU – TU
  twin: { whistle: 1.05, wLoud: 0.09, first: 0.22, rate: 12, count: 9, accel: 0.96, drop: 0.97, freq: 1100, q: 6, loud: 0.55, twin: true }, // zwei Lader
};
export function turboSound(st) {
  if (st.turboKind) return TURBO_SOUND[st.turboKind] || null;
  return st.stockTurbos ? TURBO_SOUND[st.stockTurbos > 1 ? 'stock2' : 'stock1'] : null;
}
const SYNTH_MIX = 0.18; // Anteil des Synth-Motors unter den Aufnahmen (× synth aus ENGINE_SOUND)
const smooth = (x) => x * x * (3 - 2 * x);
// Überblend-Bereich zwischen zwei Aufnahmen (log. Drehzahl): nur dort, wo beide noch ohne Grenze
// umgestimmt werden können (tiefe höchstens 5-fach hoch, hohe höchstens 2,5-fach runter)
const RATE_MIN = 0.4, RATE_MAX = 5;
function xfade(lo, hi) {
  let a = Math.max(lo * 1.15, hi * RATE_MIN), b = Math.min(hi * 0.95, lo * RATE_MAX);
  if (b <= a * 1.1) { const m = Math.sqrt(a * b); a = m / 1.05; b = m * 1.05; }
  return [Math.log(a), Math.log(b)];
}

// Impulsantwort einer Betonröhre: harte Echos zwischen Wänden, Decke und Boden (Flattern), danach ein
// langer Nachhall (~3 s), der nach hinten dumpfer wird
function tunnelIR(ctx) {
  const sr = ctx.sampleRate, len = Math.floor(sr * 2.8), ir = ctx.createBuffer(2, len, sr);
  let seed = 16; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;   // fest, damit der Tunnel immer gleich klingt
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) {
      const s = i / sr, k = 0.75 * Math.exp(-s * 1.6) + 0.06;   // Tiefpass schließt sich mit der Zeit
      lp += ((rnd() * 2 - 1) - lp) * k;
      d[i] = lp / Math.sqrt(k / (2 - k)) * 0.3 * Math.exp(-s * 2.3) * Math.min(1, s / 0.03) * Math.min(1, (len - i) / (sr * 0.2));
    }
    for (let n = 1; n <= 9; n++) {
      const at = Math.floor(sr * (0.021 * n + (ch ? 0.004 : 0) + 0.0016 * (n % 3))), a = 3.2 * 0.74 ** n * (n % 2 ? 1 : -1);
      for (let i = 0; i < 40; i++) d[at + i] += a * (1 - i / 40) * (i % 2 ? 0.5 : 1);
    }
  }
  return ir;
}
// Lautstärke des Tunnelhalls (1 = ganz im Tunnel) und wie viel lauter der Direktschall von den Wänden zurückkommt
const HALL_WET = 0.6, HALL_DRY = 0.4;

export class Audio {
  constructor() { this.ctx = null; this.enabled = true; this.hornOn = false; this.vol = { all: 1, motor: 1, fx: 1 }; this.paused = false; }

  // ctxIn: optional eigener Kontext (z. B. OfflineAudioContext zum Aufnehmen/Prüfen)
  start(ctxIn) {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC && !ctxIn) return;
    const ctx = this.ctx = ctxIn || new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.6;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    // getrennte Lautstärke: Motor (Motor, Reifen, Turbo) und Effekte (alles andere)
    // (beide über carBus, von dort zusätzlich in den Tunnelhall); ui = Pieptöne der Oberfläche, nie mit Hall
    this.carBus = ctx.createGain(); this.carBus.connect(this.master);
    this.eng = ctx.createGain(); this.eng.connect(this.carBus);
    this.fx = ctx.createGain(); this.fx.connect(this.carBus);
    this.ui = ctx.createGain(); this.ui.connect(this.master);
    // Tunnelhall: Zuleitung wird aufgedreht, der Nachhall klingt nach der Ausfahrt von selbst aus
    this.hallSend = ctx.createGain(); this.hallSend.gain.value = 0;
    const hallConv = ctx.createConvolver(); hallConv.buffer = tunnelIR(ctx);
    const hallHp = ctx.createBiquadFilter(); hallHp.type = 'highpass'; hallHp.frequency.value = 55;
    const hallBoom = ctx.createBiquadFilter(); hallBoom.type = 'peaking'; hallBoom.frequency.value = 170; hallBoom.Q.value = 0.8; hallBoom.gain.value = 5;
    this.carBus.connect(this.hallSend); this.hallSend.connect(hallHp); hallHp.connect(hallBoom); hallBoom.connect(hallConv); hallConv.connect(this.master);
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
    // Motor-Färbung (eigener Klang je Motor, ENGINE_SOUND): Bass, Resonanz, Höhen, Rauheit, Unrundheit
    this.engIn = ctx.createGain();
    this.engLow = ctx.createBiquadFilter(); this.engLow.type = 'lowshelf'; this.engLow.frequency.value = 160;
    this.engTone = ctx.createBiquadFilter(); this.engTone.type = 'peaking';
    this.engHigh = ctx.createBiquadFilter(); this.engHigh.type = 'highshelf'; this.engHigh.frequency.value = 3000;
    const rasp = ctx.createWaveShaper(); const rc = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; rc[i] = Math.tanh(x * 7) * 0.5 + Math.sign(x) * Math.min(1, Math.abs(x) * 3) * 0.12; }
    rasp.curve = rc; rasp.oversample = '2x';
    this.raspDry = ctx.createGain(); this.raspWet = ctx.createGain(); this.raspWet.gain.value = 0;
    this.lope = ctx.createGain(); this.lope.gain.value = 1;
    this.lopeLfo = ctx.createOscillator(); this.lopeLfo.type = 'sine'; this.lopeLfo.frequency.value = 6;
    this.lopeDepth = ctx.createGain(); this.lopeDepth.gain.value = 0;
    this.lopeLfo.connect(this.lopeDepth); this.lopeDepth.connect(this.lope.gain); this.lopeLfo.start();
    this.engIn.connect(this.engLow); this.engLow.connect(this.engTone); this.engTone.connect(this.engHigh);
    this.engHigh.connect(this.raspDry); this.engHigh.connect(rasp); rasp.connect(this.raspWet);
    this.raspDry.connect(this.lope); this.raspWet.connect(this.lope); this.lope.connect(this.exIn);
    this.synthBus = ctx.createGain(); this.synthBus.gain.value = 1;
    this.engGain.connect(this.synthBus); this.synthBus.connect(this.engIn);
    this.sampleGain = ctx.createGain(); this.sampleGain.gain.value = 0;
    this.sampleGain.connect(this.engIn);
    // Nitro: Gasrauschen (Lachgas strömt), läuft solange Nitro an ist
    const nx = ctx.createBufferSource(); nx.buffer = buf; nx.loop = true;
    const nhp = ctx.createBiquadFilter(); nhp.type = 'highpass'; nhp.frequency.value = 1600;
    this.nitroBp = ctx.createBiquadFilter(); this.nitroBp.type = 'bandpass'; this.nitroBp.frequency.value = 4200; this.nitroBp.Q.value = 0.6;
    this.nitroGain = ctx.createGain(); this.nitroGain.gain.value = 0;
    nx.connect(nhp); nhp.connect(this.nitroBp); this.nitroBp.connect(this.nitroGain); this.nitroGain.connect(this.eng); nx.start();
    this._nitro = false; this._bf = false;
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

  update(car, { siren = 0, muted = false, garage = false, tunnel = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const st = car.st;
    const vol = muted ? 0 : 1;
    if (garage) this.zug({ vol: 0 });
    this.master.gain.setTargetAtTime(muted ? 0 : 0.6 * this.vol.all, t, 0.05);
    this.hallSend.gain.setTargetAtTime(garage ? 0 : tunnel * HALL_WET, t, 0.08);
    this.carBus.gain.setTargetAtTime(garage ? 1 : 1 + tunnel * HALL_DRY, t, 0.08);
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
    const es = engineSound(st);
    const bank = es.bank === 'v12' && st.engineStage > 0 ? 'v12t' : es.bank;
    if (bank !== this.bankId) this.setBank(bank);
    const ready = this.layers.length && this.layers.every((l) => l.src);
    // Synth nur ganz leise dazu (reine Sägezahn-Töne klingen sonst nach Elektromotor/Raumschiff)
    this.synthBus.gain.setTargetAtTime(ready ? es.synth * SYNTH_MIX : 1, t, 0.2);
    // eigener Klang je Motor
    const wave = es.wave || 'sawtooth';
    if (this.eng1.type !== wave) this.eng1.type = wave;
    const vt = es.vtec && car.rpm > es.vtec ? 1 : 0;
    this.engLow.gain.setTargetAtTime(es.low, t, 0.1);
    this.engIn.gain.setTargetAtTime(es.gain || 1, t, 0.1);
    this.engTone.frequency.setTargetAtTime(es.toneF * (1 + vt * 0.35), t, 0.05);
    this.engTone.Q.setTargetAtTime(es.toneQ || 1, t, 0.1);
    this.engTone.gain.setTargetAtTime(es.tone + vt * 5, t, 0.05);
    this.engHigh.gain.setTargetAtTime(es.high + vt * 4, t, 0.05);
    const rs = Math.min(1, es.rasp * (0.5 + load * 0.7) + vt * 0.15);
    this.raspWet.gain.setTargetAtTime(rs, t, 0.05); this.raspDry.gain.setTargetAtTime(1 - rs * 0.5, t, 0.1);
    // Unrundheit: stark im Leerlauf, verschwindet mit Drehzahl; leicht schwankender Takt
    const lowRev = Math.max(0, Math.min(1, 1 - (car.rpm - 700) / 2600));
    this.lopeDepth.gain.setTargetAtTime(Math.min(0.85, es.lope * lowRev * 1.3), t, 0.1);
    this.lopeLfo.frequency.setTargetAtTime(car.rpm / 120 * (es.lopeMul || 1) * (0.93 + Math.random() * 0.14), t, 0.05);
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
    this.ex = ex;
    // Knaller beim Gaswegnehmen (gleichzeitig mit der Flamme, car.backfire); Serienauspuff: keine
    const bf = car.backfire > 0;
    if (bf && !this._bf && ex.pops > 0 && !garage) this.crackle(ex.pops, vol);
    this._bf = bf;
    // Nitro: beim Zünden ein Knall, dann Gasrauschen solange es strömt
    const nitro = !!car.nitroOn && !garage;
    if (nitro && !this._nitro) this.pop(0.5 * vol, t + 0.01, { crack: 0.8, boom: 0.7 });
    this._nitro = nitro;
    this.nitroGain.gain.setTargetAtTime(nitro ? vol * 0.09 : 0, t, nitro ? 0.04 : 0.18);
    this.nitroBp.frequency.setTargetAtTime(3800 + car.rpm * 0.12, t, 0.1);

    // --- Lader ---
    const tp = turboSound(st);
    let spoolT = 0;
    if (tp) spoolT = st.boost > 0 ? car.boost / st.boost : (load > 0.5 && car.rpm > st.maxRpm * 0.4 ? 1 : 0);
    this.spool += (spoolT - this.spool) * Math.min(1, (spoolT > this.spool ? 1.6 : 6) / 60);
    if (this.turboSrc) {
      this.turboSGain.gain.setTargetAtTime(garage || !tp ? 0 : vol * this.spool * tp.wLoud, t, 0.05);
      if (tp) this.turboSrc.playbackRate.setTargetAtTime(tp.whistle * (0.7 + this.spool * 0.85) + car.rpm / 20000, t, 0.08);
      this.turboGain.gain.setTargetAtTime(0, t, 0.05);
    } else {
      this.turboGain.gain.setTargetAtTime(garage || !tp ? 0 : vol * this.spool * 0.025, t, 0.05);
      if (tp) this.turbo.frequency.setTargetAtTime((2500 + this.spool * 3500) * tp.whistle, t, 0.1);
    }
    // Flattern („tu-tu-tu“), wenn bei Ladedruck das Gas zugeht
    if (tp && this.spool > 0.45 && load === 0 && !this._blown && !garage) { this.turboOff(tp, this.spool * vol); this._blown = true; }
    if (load > 0) this._blown = false;
    // Kompressor: Heulen proportional zur Drehzahl
    const wf = car.rpm / 60 * 7;
    this.whine.frequency.setTargetAtTime(wf, t, 0.02); this.whineBp.frequency.setTargetAtTime(wf * 2, t, 0.05);
    this.whineGain.gain.setTargetAtTime((st.turboKind === 'roots' || st.compKind) && !garage ? vol * (0.012 + load * 0.035) : 0, t, 0.05);
    this.sirenGain.gain.setTargetAtTime(vol * siren * 0.05, t, 0.1);
    this.siren.frequency.setTargetAtTime((Math.floor(t * 1.6) % 2) ? 900 : 650, t, 0.02);
  }

  // Lautstärken 0..1 (Gesamt, Motor, Effekte); pausiert = Motor und Effekte still
  setVolume(v) {
    Object.assign(this.vol, v);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.eng.gain.setTargetAtTime(this.paused ? 0 : this.vol.motor * (this.duckK ?? 1), t, 0.12);
    this.fx.gain.setTargetAtTime(this.paused ? 0 : this.vol.fx, t, 0.05);
    this.ui.gain.setTargetAtTime(this.paused ? 0 : this.vol.fx, t, 0.05);
    this.master.gain.setTargetAtTime(0.6 * this.vol.all, t, 0.05);
  }
  setPaused(p) { this.paused = p; this.setVolume({}); }
  duck(k) { this.duckK = k; this.setVolume({}); } // Motor leiser, solange jemand funkt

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
  // Zug: Rollen (tiefes Rauschen), Sirren der Räder, Fahrmotor, Bremsenquietschen; dazu „ta-tack“ je Schienenstoß.
  // vol = Nähe 0..1, tempo 0..1, pan -1..1
  zug({ vol = 0, tempo = 0, brems = 0, stoesse = 0, pan = 0 } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    if (!this.zugN) {
      if (vol < 0.001) return;
      const N = this.zugN = { out: ctx.createGain(), pan: ctx.createStereoPanner() };
      N.out.gain.value = 0; N.out.connect(N.pan); N.pan.connect(this.fx);
      const rausch = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(N.out); s.start(0, Math.random()); return { b, g }; };
      N.roll = rausch('lowpass', 180, 0.8); N.mitte = rausch('bandpass', 520, 0.7); N.sirr = rausch('bandpass', 2600, 1.2); N.quiet = rausch('bandpass', 3100, 28);
      N.motor = ['sawtooth', 'triangle'].map((type, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; g.gain.value = 0; o.connect(g); g.connect(N.out); o.start(); return { o, g, k: i ? 2.02 : 1 }; });
    }
    const N = this.zugN, T = Math.min(1, tempo), an = Math.min(1, T * 4);
    N.out.gain.setTargetAtTime(vol, t, 0.12); N.pan.pan.setTargetAtTime(pan, t, 0.1);
    N.roll.g.gain.setTargetAtTime(an * (0.25 + 0.75 * T) * 1.5, t, 0.15); N.roll.b.frequency.setTargetAtTime(110 + 150 * T, t, 0.2);
    N.mitte.g.gain.setTargetAtTime(an * T * 0.34, t, 0.15); N.mitte.b.frequency.setTargetAtTime(300 + 420 * T, t, 0.2);
    N.sirr.g.gain.setTargetAtTime(T * T * 0.11, t, 0.15);
    N.quiet.g.gain.setTargetAtTime(brems * 0.5, t, 0.3);
    for (const m of N.motor) { m.o.frequency.setTargetAtTime((55 + 330 * T) * m.k, t, 0.1); m.g.gain.setTargetAtTime(an * (m.k > 1 ? 0.035 : 0.018), t, 0.15); }
    if (vol > 0.01) for (let i = 0; i < Math.min(3, stoesse); i++) {
      const at = t + i * 0.02, k = 0.45 + 0.55 * T, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = this.noiseBuf; b.type = 'bandpass'; b.frequency.value = 900 + Math.random() * 250; b.Q.value = 2.2;
      g.gain.setValueAtTime(1.5 * k, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.07); s.connect(b); b.connect(g); g.connect(N.out); s.start(at, Math.random() * 1.5, 0.09);
      const o = ctx.createOscillator(), h = ctx.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(55, at + 0.1);
      h.gain.setValueAtTime(0.9 * k, at); h.gain.exponentialRampToValueAtTime(0.001, at + 0.13); o.connect(h); h.connect(N.out); o.start(at); o.stop(at + 0.14);
    }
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
      const tp = turboSound(st);
      if (tp && this.spool > 0.3) this.turboOff(tp, this.spool * 0.6, 0.55);
    } else this.burst(0.05, 900, 0.12, t + 0.02); // Zwischengas beim Runterschalten
    // Klack
    this.burst(0.05, 180, 0.25, t);
    this.beep(2400, 0.02, 0.05, 'square');
  }
  // Aufnahmen laden (WAV-Dateien in src/sounds, beim Einzeldatei-Build eingebettet)
  loadSamples() {
    const urls = { turbo: s_turbo };
    for (const [k, bank] of Object.entries(ENGINE_BANKS)) bank.forEach((l, i) => { urls[k + i] = l.url; });
    this.bufP = {};
    for (const [k, u] of Object.entries(urls)) {
      this.bufP[k] = tonLaden(u).then((ab) => this.ctx.decodeAudioData(ab)).then((b) => {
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
  // Fehlzündungs-Knall, synthetisch: harter, kurzer Knack (Rauschen) + kurzer Wumms (Sinus fällt
  // von ~130 auf 40 Hz). Nach spätestens 0,1 s ist er vorbei, kein Brummen danach (das klang wie ein
  // Pups). ch = Auspuff-Charakter { crack: Helligkeit 0..1, boom: Wumms 0..1 }.
  pop(vol = 0.35, when, ch = this.ex) {
    if (!this.ctx || vol <= 0) return;
    const ctx = this.ctx, t = when ?? ctx.currentTime;
    const crack = ch?.crack ?? 0.7, boom = ch?.boom ?? 0.6, r = 0.85 + Math.random() * 0.3;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = (2200 + crack * 7000) * r;
    const g = ctx.createGain(); const dk = 0.02 + (1 - crack) * 0.03;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 1.4, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + dk);
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.eng);
    src.start(t, Math.random() * 1.5); src.stop(t + dk + 0.02);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime((95 + boom * 40) * r, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.06);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(vol * boom * 1.2, t + 0.003); og.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(og); og.connect(this.eng); o.start(t); o.stop(t + 0.1);
  }
  // Knallen nach dem Gaswegnehmen: mehrere Knaller in unregelmäßigen Abständen
  crackle(amount = 1, vol = 1) {
    if (!this.ctx || vol <= 0) return;
    const t = this.ctx.currentTime, n = Math.round(2 + amount * 3 + Math.random() * 2);
    let k = t + 0.04;
    for (let i = 0; i < n; i++) { this.pop((0.3 + Math.random() * 0.3) * Math.min(1.3, 0.5 + amount * 0.5) * vol, k); k += 0.06 + Math.random() * 0.16; }
  }
  // Turbo geht vom Gas: erst ein langer Ton, dann „tu-tu-tu“, das etwas schneller und tiefer wird
  // (Klang je Lader aus TURBO_SOUND), beim Lader mit Abblasventil davor kurzes Zischen.
  // amt = Ladedruck-Anteil, len = Länge (1 = voll, beim Schalten kürzer).
  turboOff(tp, amt = 1, len = 1) {
    if (!this.ctx || amt <= 0) return;
    const t = this.ctx.currentTime;
    let k = t + (tp.bov ? 0.06 : 0.02);
    if (tp.bov) this.blowOff(tp.bov * amt);
    const a0 = tp.loud * amt;
    this.puff(k, tp.freq * 1.04, tp.q, a0, tp.first * (0.7 + 0.3 * len));
    k += tp.first * (0.7 + 0.3 * len) + 0.03;
    const n = Math.max(3, Math.round(tp.count * len * (0.6 + 0.4 * Math.min(1, amt))));
    let per = 1 / tp.rate, f = tp.freq;
    for (let i = 0; i < n; i++) {
      const a = a0 * (0.85 - 0.5 * i / n) * (0.9 + Math.random() * 0.2);
      this.puff(k, f, tp.q, a, per * 0.85);
      if (tp.twin) this.puff(k + per * 0.5, f * 1.12, tp.q, a * 0.65, per * 0.45);
      k += per * (0.95 + Math.random() * 0.1);
      per *= tp.accel; f *= tp.drop;
    }
  }
  // ein Ton des Flatterns: tonales Rauschen + Grundton, fällt innerhalb des Tons leicht ab („tu“)
  puff(t, f, q, a, len = 0.05) {
    const ctx = this.ctx, end = t + len;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f * 1.05, t); bp.frequency.exponentialRampToValueAtTime(f * 0.92, end);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 9, t + 0.008);
    g.gain.setValueAtTime(a * 9, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.001, end);
    src.connect(bp); bp.connect(g); g.connect(this.eng); src.start(t, Math.random() * 1.5); src.stop(end + 0.02);
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(f * 0.52, t); o.frequency.exponentialRampToValueAtTime(f * 0.46, end);
    const og = ctx.createGain(); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(a * 0.8, t + 0.008);
    og.gain.setValueAtTime(a * 0.8, t + len * 0.65); og.gain.exponentialRampToValueAtTime(0.001, end);
    o.connect(og); og.connect(this.eng); o.start(t); o.stop(end + 0.02);
  }
  // Abblasventil: kurzes Zischen
  blowOff(vol = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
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
    o.connect(g); g.connect(this.ui); o.start(t); o.stop(t + dur + 0.02);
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
    tonLaden(werkstattUrl).then((ab) => this.ctx.decodeAudioData(ab)).then((b) => {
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
    if (k === 'paint' || k === 'finish' || k === 'livery' || k === 'accent' || k === 'rimColor' || k === 'caliperColor' || k === 'tireColor' || k === 'tint' || k === 'headTint' || k === 'headFilm' || k === 'tailTint') { this.spray(t); return; }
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
