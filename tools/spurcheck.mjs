// Spurplatten/Fahrhöhe dürfen nur die Räder bewegen: node tools/spurcheck.mjs [auto,…]
// Prüft je Auto × Verbreiterung × Höhe × Spurplatten: Federn/Anbauteile und Karosseriebreite fest, Reifen nie durch die Haut.
import { buildCarModel } from '../src/carModel.js';
import { computeStats, defaultState } from '../src/tuning.js';
import { CARS } from '../src/cars.js';
// Canvas-Ersatz (Lichttexturen), damit das ganze Modell ohne Browser gebaut werden kann
const stub = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : stub()), set: () => true, apply: () => stub() });
globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => stub() }), createElementNS: () => ({ style: {} }) };
const only = process.argv[2]?.split(',');
let warn = 0; console.warn = (...a) => { warn = a[2] ?? 1; };
const width = (o) => { let w = 0; o.traverse((q) => { const p = q.geometry?.attributes?.position; if (!p) return; q.geometry.computeBoundingBox(); w = Math.max(w, q.geometry.boundingBox.max.x); }); return w.toFixed(3); };
for (const c of CARS) { if (only && !only.includes(c.id)) continue;
  let n = 0, moved = 0, wide = 0; const bad = [];
  for (const fender of [0, 1, 3, 5]) { let ref = null;
    for (const height of [0.03, 0, -0.03, -0.09]) for (const track of [0, 0.015, 0.03, 0.06, 0.1]) {
      const s = defaultState(); s.car = c.id; s.cars = [c.id]; s.starterPending = false;
      Object.assign(s.installed, { suspension: 6, arms: 4, fender }); Object.assign(s.tune, { height, track });
      warn = 0; const m = buildCarModel(computeStats(s), {}); n++;
      const q = JSON.stringify(m.body.children.map((x) => x.position.toArray().map((v) => +v.toFixed(4)))), w = width(m.body);
      ref ??= { q, w }; if (q !== ref.q) moved++; if (w !== ref.w) wide++;
      if (warn || (track > 0.012 && m.steerVis < 0.4)) bad.push(`f${fender} h${height} t${track} lenk${m.steerVis.toFixed(2)} w${warn}`);
    } }
  console.log(c.id.padEnd(8), 'Kombis', n, 'Federn bewegt', moved, 'Breite geändert', wide, 'Durchstoß/Lenkung', bad.length, bad.slice(0, 6).join(' | '));
}
