// Funkgerät: spielt die Sprachaufnahmen (stimmen/*.mp3, Texte in zeilen.json) mit Untertitel ab.
// Klang je Figur: „radio“ (Voss: warmer Radioklang ohne Rauschen, ab und zu kurz verzerrt), „funk“ (Milo, Krähen: enger, rauer)
// und „direkt“ (du selbst: ungefiltert, nur ein Hauch Innenraum). Die Zeit läuft über update(dt), nicht über den Ton:
// ohne Ton (stumm, noch nicht geladen) bleiben die Untertitel trotzdem passend lange stehen.
import DATEN from './zeilen.json';
import { tonLaden } from '../tonladen.js';
const URLS = import.meta.glob('./stimmen/*.mp3', { eager: true, query: '?url', import: 'default' });
export const ZEILEN = DATEN.zeilen, FIGUREN = DATEN.figuren;

// Stille am Ende der Aufnahme zählt nicht (sonst hängen die Dialoge)
function ende(b) { const d = b.getChannelData(0); let i = d.length - 1; while (i > 0 && Math.abs(d[i]) < 0.012) i--; return Math.min(b.duration, i / b.sampleRate + 0.12); }

export class Funk {
  constructor(audio, music) {
    this.audio = audio; this.music = music;
    this.bufs = {}; this.lad = {}; this.queue = []; this.cur = null; this.vol = 1; this.duckTo = 0.35;
    const el = this.el = document.createElement('div');
    el.id = 'funk'; el.className = 'aus';
    el.innerHTML = '<div class="fk-kopf"><span class="fk-wave"><i></i><i></i><i></i><i></i><i></i></span><b></b></div><div class="fk-text"></div><div class="fk-info"></div>';
    document.body.appendChild(el);
    this.nameEl = el.querySelector('b'); this.textEl = el.querySelector('.fk-text'); this.infoEl = el.querySelector('.fk-info');
  }
  get busy() { return !!this.cur || this.queue.length > 0; }

  // Signalwege einmal aufbauen
  init() {
    const ctx = this.audio.ctx;
    if (this.bus || !ctx) return !!this.bus;
    this.bus = ctx.createGain(); this.bus.gain.value = 1.25 * this.vol; this.bus.connect(this.audio.master);
    const bq = (type, f, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (g) b.gain.value = g; return b; };
    const shape = (k) => { const w = ctx.createWaveShaper(), c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } w.curve = c; w.oversample = '2x'; return w; };
    const chain = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); n[n.length - 1].connect(this.bus); return n[0]; };
    const amp = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.ein = {
      // Radio nur leicht färben (UKW-Sender), damit die Stimme natürlich bleibt
      radio: chain(bq('highpass', 170, 0.7), bq('peaking', 1700, 0.8, 3.5), shape(1.5), bq('lowpass', 6000, 0.7), amp(0.85), this.rein = amp(1)),
      funk: chain(bq('highpass', 380, 0.8), bq('peaking', 1900, 1.1, 6), shape(3), bq('highpass', 340, 0.7), bq('lowpass', 3600, 0.9), amp(0.4)),
      direkt: amp(1.05),
    };
    // ab und zu kurz gestörter Empfang: schmal und verzerrt, überblendet mit dem sauberen Weg (stoerung)
    this.ein.radio.connect(chain(bq('bandpass', 1500, 1.3), shape(9), bq('lowpass', 3000, 0.9), this.gest = amp(0)));
    // eigene Stimme: trocken, etwas wärmer, dazu ein kurzer Nachhall wie im Auto
    const warm = bq('lowshelf', 220, 0, 2.5), klar = bq('highshelf', 3200, 0, 3), room = ctx.createConvolver(), rg = amp(0.22);
    const ir = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate), d = ir.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3 * 0.5;
    room.buffer = ir;
    this.ein.direkt.connect(warm); warm.connect(klar); klar.connect(this.bus); klar.connect(room); room.connect(rg); rg.connect(this.bus);
    // Rauschteppich, nur bei Milo und den Krähen (Voss ohne Rauschen, Wunsch Julius)
    const n = ctx.createBufferSource(); n.buffer = this.audio.noiseBuf; n.loop = true;
    this.hiss = amp(0); const hb = bq('bandpass', 2300, 0.6); n.connect(hb); hb.connect(this.hiss); this.hiss.connect(this.bus); n.start();
    return true;
  }
  // Aufnahmen vorab laden (sonst beim ersten Abspielen)
  load(ids) { return Promise.all(ids.map((id) => this.buf(id))); }
  buf(id) {
    if (this.bufs[id] !== undefined) return Promise.resolve(this.bufs[id]);
    const ctx = this.audio.ctx, url = URLS[`./stimmen/${id}.mp3`];
    if (!ctx || !url) return Promise.resolve(null);
    return this.lad[id] ??= tonLaden(url).then((ab) => ctx.decodeAudioData(ab)).then((b) => { b.ende = ende(b); return (this.bufs[id] = b); })
      .catch((e) => { console.warn('Stimme nicht geladen:', id, e); return (this.bufs[id] = null); });
  }
  // Zeile sprechen; Promise ist fertig, wenn sie zu Ende ist. info = Zusatzzeile unter dem Untertitel (z. B. Rennen)
  say(id, { info = '', nach = 0.25 } = {}) {
    return new Promise((ok) => { this.buf(id); this.queue.push({ id, info, nach, ok }); });
  }
  // Erst starten, wenn die Aufnahme bereit ist (sonst bliebe der Satz beim ersten Mal stumm), höchstens 2 s warten
  geladen(q, dt) {
    if (this.bufs[q.id] !== undefined || !this.audio.ctx || !URLS[`./stimmen/${q.id}.mp3`]) return true;
    this.buf(q.id);
    return (q.warten = (q.warten || 0) + dt) > 2;
  }
  start(q) {
    const [who, text] = ZEILEN[q.id], F = FIGUREN[who];
    const buf = this.bufs[q.id];
    this.cur = { ...q, who, klang: F.klang, t: 0, off: 0, dur: buf ? buf.ende : 0.6 + text.length * 0.066, src: null };
    this.nameEl.textContent = F.name; this.textEl.textContent = text; this.infoEl.textContent = q.info;
    this.el.style.setProperty('--fk', F.farbe); this.el.dataset.klang = F.klang; this.el.classList.remove('aus');
    this.play();
    this.duck(true);
  }
  play() {
    const c = this.cur, b = this.bufs[c.id];
    if (!b || !this.init() || this.vol <= 0) return;
    const ctx = this.audio.ctx, t = ctx.currentTime;
    if (c.off >= b.duration) return;
    c.src = ctx.createBufferSource(); c.src.buffer = b; c.src.connect(this.ein[c.klang]); c.src.start(t + 0.06, c.off);
    if (c.klang !== 'direkt') { if (c.off === 0) this.knack(t, 0.07); this.hiss.gain.setTargetAtTime(c.klang === 'radio' ? 0 : 0.034, t, 0.02); }
    if (c.klang === 'radio') this.stoerung(t, c.dur - c.off);
  }
  // Empfangsstörungen für die nächsten dauer Sekunden: etwa jeder zweite Satz, je 0.12–0.35 s, nicht ganz am Anfang
  stoerung(t, dauer) {
    for (let z = 0.8 + Math.random() * 9; z < dauer - 0.4; z += 4 + Math.random() * 8) {
      const a = t + z, e = a + 0.12 + Math.random() * 0.23;
      this.rein.gain.setTargetAtTime(0.25, a, 0.012); this.rein.gain.setTargetAtTime(1, e, 0.03);
      this.gest.gain.setTargetAtTime(0.5, a, 0.012); this.gest.gain.setTargetAtTime(0, e, 0.03);
    }
  }
  stopSrc() {
    const c = this.cur; if (!c) return;
    if (c.src) { try { c.src.stop(); } catch { /* schon zu Ende */ } c.src = null; }
    if (this.hiss) {
      const t = this.audio.ctx.currentTime;
      for (const [g, v] of [[this.hiss, 0], [this.rein, 1], [this.gest, 0]]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, 0.03); }
    }
  }
  // Funk-Knacken (Sprechtaste) am Anfang und Ende
  knack(t, v) {
    const ctx = this.audio.ctx, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = this.audio.noiseBuf; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8;
    g.gain.setValueAtTime(v * 2.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    s.connect(f); f.connect(g); g.connect(this.bus); s.start(t, Math.random()); s.stop(t + 0.1);
  }
  duck(on) {
    this.music.duck?.(on ? this.duckTo : this.ruhe ?? 1);
    this.audio.duck?.(on ? 0.55 : 1);
  }
  // Grundlautstärke der Musik außerhalb der Sätze (Intro: leise bzw. still)
  setRuhe(k) { this.ruhe = k; this.duckTo = Math.min(0.35, k); this.duck(!!this.cur); }
  setVolume(v) { this.vol = v; if (this.bus) this.bus.gain.setTargetAtTime(1.25 * v, this.audio.ctx.currentTime, 0.05); }
  // Pause: Ton anhalten und danach an derselben Stelle weiter
  setPaused(p) { const c = this.cur; if (!c) return; if (p) { c.off = c.t; this.stopSrc(); } else this.play(); }
  // aktuelle Zeile sofort beenden
  next() { if (this.cur) this.cur.t = this.cur.dur + this.cur.nach; }
  clear() { this.stopSrc(); this.cur = null; this.queue.length = 0; this.el.classList.add('aus'); this.duck(false); }
  update(dt) {
    const c = this.cur;
    if (c) {
      c.t += dt;
      if (c.t >= c.dur && !c.ende) { c.ende = true; if (c.klang !== 'direkt' && this.bus && this.vol > 0) this.knack(this.audio.ctx.currentTime, 0.09); if (this.hiss) this.hiss.gain.setTargetAtTime(0, this.audio.ctx.currentTime, 0.03); }
      if (c.t < c.dur + c.nach) return;
      this.stopSrc(); this.cur = null; c.ok();
    }
    if (this.queue.length) { if (this.geladen(this.queue[0], dt)) this.start(this.queue.shift()); }
    else if (c) { this.el.classList.add('aus'); this.duck(false); }
  }
}
