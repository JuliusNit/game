// Messanzeige (Pause → Messung): zeigt, was pro Bild Zeit kostet, damit wir auf dem Handy
// nicht raten müssen. Werte über die letzten 10 s: Bildrate, Bildzeit (Median/95 %/Max),
// Ruckler, CPU-Zeit je Abschnitt, Zeichenaufrufe/Dreiecke und Ton-Aussetzer.
const WIN = 10000; // Messfenster in ms

export class Messung {
  constructor(renderer, audioCtx) {
    this.r = renderer; this.getCtx = audioCtx;
    this.on = localStorage.getItem('vdc-messung') === '1';
    this.frames = []; // { t, dt, cpu, sec: {name: ms} }
    this.counts = {}; // Ereignisse im Fenster: name → [Zeitpunkte]
    this.extra = {}; // Zeit außerhalb der Bildschleife (z. B. Kachel-Einbau), wird dem nächsten Bild zugerechnet
    this.lastNow = 0; this.cur = null;
    this.gpu = '';
    try {
      const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      this.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch (e) { /* egal */ }
    this.el = document.createElement('div');
    this.el.id = 'messung';
    this.el.style.cssText = 'position:fixed;left:4px;top:4px;z-index:9999;background:rgba(0,0,0,.72);color:#cfe;font:11px/1.25 monospace;padding:4px 6px;white-space:pre;pointer-events:auto;max-width:96vw;overflow:hidden';
    this.el.addEventListener('click', () => { try { navigator.clipboard.writeText(this.text()); this.flash = 1; } catch (e) { /* egal */ } });
    document.body.appendChild(this.el);
    this.el.style.display = this.on ? '' : 'none';
    this.nextDraw = 0;
    // Lange Aufgaben (> 50 ms) auf dem Hauptthread – gibt es nur in Chrome/Android
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) this.count('Lange Aufgabe', e.duration); }).observe({ type: 'longtask', buffered: false });
      this.longtask = true;
    } catch (e) { this.longtask = false; }
    window.__mess = this;
  }
  toggle() {
    this.on = !this.on; localStorage.setItem('vdc-messung', this.on ? '1' : '0');
    this.el.style.display = this.on ? '' : 'none';
    this.frames.length = 0; this.counts = {};
  }
  // Ereignis zählen (optional mit Wert, z. B. Dauer)
  count(name, v = 0) {
    if (!this.on) return;
    (this.counts[name] ||= []).push([performance.now(), v]);
  }
  // Zeit außerhalb der Bildschleife
  add(name, ms) { if (this.on) this.extra[name] = (this.extra[name] || 0) + ms; }
  begin(now) {
    if (!this.on) return;
    const dt = this.lastNow ? now - this.lastNow : 16.7;
    this.lastNow = now;
    const p = performance.now();
    this.cur = { t: p, dt, sec: this.extra, start: p, mark: p };
    this.extra = {};
  }
  mark(name) {
    const c = this.cur; if (!c) return;
    const p = performance.now();
    c.sec[name] = (c.sec[name] || 0) + p - c.mark; c.mark = p;
  }
  end() {
    const c = this.cur; if (!c) return;
    this.mark('Rest');
    c.cpu = performance.now() - c.start;
    const ri = this.r.info;
    c.calls = ri.render.calls; c.tris = ri.render.triangles;
    this.frames.push(c); this.cur = null;
    const old = c.t - WIN;
    while (this.frames.length && this.frames[0].t < old) this.frames.shift();
    for (const k in this.counts) { const a = this.counts[k]; while (a.length && a[0][0] < old) a.shift(); }
    if (c.t > this.nextDraw) { this.nextDraw = c.t + 500; this.el.textContent = this.text(); }
  }
  text() {
    const f = this.frames, n = f.length;
    if (!n) return 'Messung …';
    const q = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
    const dts = f.map((x) => x.dt), cpus = f.map((x) => x.cpu);
    const span = (f[n - 1].t - f[0].t) / 1000 || 1;
    const fx = (v, d = 1) => v.toFixed(d).padStart(5);
    const L = [];
    L.push(`Bilder/s ${fx(n / span)}   Ruckler >50ms: ${dts.filter((d) => d > 50).length}  >100ms: ${dts.filter((d) => d > 100).length}`);
    L.push(`Bildzeit ms  Median ${fx(q(dts, 0.5))}  95% ${fx(q(dts, 0.95))}  Max ${fx(Math.max(...dts))}`);
    L.push(`CPU ms       Median ${fx(q(cpus, 0.5))}  95% ${fx(q(cpus, 0.95))}  Max ${fx(Math.max(...cpus))}`);
    const names = new Set(); for (const x of f) for (const k in x.sec) names.add(k);
    for (const k of names) {
      const v = f.map((x) => x.sec[k] || 0);
      L.push(`  ${k.padEnd(10)} Ø ${fx(v.reduce((a, b) => a + b, 0) / n)}  95% ${fx(q(v, 0.95))}  Max ${fx(Math.max(...v))}`);
    }
    const last = f[n - 1], mi = this.r.info.memory;
    L.push(`Zeichenaufrufe ${last.calls}  Dreiecke ${(last.tris / 1000).toFixed(0)}k  Geometrien ${mi.geometries}  Texturen ${mi.textures}  Shader ${this.r.info.programs?.length ?? '?'}`);
    const cv = this.r.domElement;
    L.push(`Bild ${cv.width}×${cv.height} (Pixelfaktor ${this.r.getPixelRatio().toFixed(2)}, Gerät ${devicePixelRatio})  Schatten ${this.r.shadowMap.enabled ? 'an' : 'aus'}`);
    const ev = Object.entries(this.counts).filter(([, a]) => a.length).map(([k, a]) => `${k} ${a.length}×${a[0][1] ? ` (max ${Math.max(...a.map((x) => x[1])).toFixed(0)}ms)` : ''}`);
    L.push(`Ereignisse 10s: ${ev.join(', ') || 'keine'}${this.longtask ? '' : '  (Lange Aufgaben hier nicht messbar)'}`);
    const ctx = this.getCtx && this.getCtx();
    if (ctx) {
      const ps = ctx.playoutStats;
      L.push(`Ton ${ctx.state} ${ctx.sampleRate}Hz Latenz ${((ctx.baseLatency || 0) * 1000).toFixed(0)}+${((ctx.outputLatency || 0) * 1000).toFixed(0)}ms${ps ? `  Aussetzer gesamt ${ps.fallbackFramesEvents ?? '?'} (${(ps.fallbackDuration ?? 0).toFixed(2)}s)` : ''}`);
    }
    L.push(`GPU ${this.gpu}`.slice(0, 90));
    L.push(this.flash ? 'kopiert ✓' : '(antippen = Text kopieren)');
    this.flash = 0;
    return L.join('\n');
  }
}

// ---------- Absturz-Spur ----------
// Das Handy beendet die Seite bei zu viel Speicher ohne Fehlermeldung. Darum merken wir uns,
// in welchem Abschnitt das Spiel gerade ist; endet die Seite mitten darin, steht es beim nächsten Start oben.
const PK = 'vdc-phase', FK = 'vdc-fehler';
const heap = () => (performance.memory ? ` · Speicher ${Math.round(performance.memory.usedJSHeapSize / 1e6)} MB` : '');
export function phase(name) { try { localStorage.setItem(PK, name + heap()); } catch (e) { /* egal */ } }
function banner(txt) {
  const b = document.createElement('div');
  b.style.cssText = 'position:fixed;left:4px;right:4px;bottom:4px;z-index:10000;background:#6a1010;color:#fff;font:12px/1.3 monospace;padding:6px 8px;white-space:pre-wrap';
  b.textContent = txt + '\n(antippen = schließen)';
  b.addEventListener('click', () => b.remove());
  document.body.appendChild(b);
}
export function initAbsturzSpur(canvas) {
  try {
    const p = localStorage.getItem(PK), f = localStorage.getItem(FK);
    if (p && !p.startsWith('zu') && !p.startsWith('stadt-läuft')) banner('Letzter Start ist abgestürzt bei: ' + p + (f ? '\nLetzter Fehler: ' + f : ''));
    else if (f) banner('Letzter Fehler: ' + f);
    localStorage.removeItem(FK);
  } catch (e) { /* egal */ }
  phase('laden');
  const err = (t) => { try { localStorage.setItem(FK, t.slice(0, 300)); } catch (e) { /* egal */ } banner('Fehler: ' + t); };
  window.addEventListener('error', (e) => err(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`));
  window.addEventListener('unhandledrejection', (e) => err(String(e.reason && (e.reason.stack || e.reason)).slice(0, 300)));
  canvas.addEventListener('webglcontextlost', () => err('Grafik-Kontext verloren (Grafikspeicher voll oder GPU überlastet)'));
  // normales Schließen/Wegwechseln ist kein Absturz
  const zu = () => { const p = localStorage.getItem(PK) || ''; phase('zu (' + p.split(' ·')[0] + ')'); };
  window.addEventListener('pagehide', zu);
  document.addEventListener('visibilitychange', () => { if (document.hidden) zu(); else phase(state0 || 'zurück'); });
}
let state0 = '';
export function phaseMerken(name) { state0 = name; phase(name); }
