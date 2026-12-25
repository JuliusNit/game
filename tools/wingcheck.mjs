// Prüft die Heckflügel auf jedem Auto: node tools/wingcheck.mjs [auto,…]
// lose = Flügel-Voxel ohne Verbindung (Fläche an Fläche) zum Auto, unten = tiefster Punkt der Anbauteile gegen den tiefsten Radpunkt (Regel 7).
import { computeStats, defaultState, PARTS } from '../src/tuning.js';
import { CARS } from '../src/cars.js';
import { buildCarModel } from '../src/carModel.js';
const only = process.argv[2]?.split(','); let bad = 0;
for (const c of CARS) { if (only && !only.includes(c.id)) continue;
  PARTS.wing.items.forEach((it, wi) => { if (wi < (c.id === 'f150' ? 2 : 5)) return; let L = 0, N = 1e9, low = 9;
    for (const p of [{}, { rear: 1, exhaust: 2 }, { rear: 2, front: 3, side: 2, fender: 3, exhaust: 3, suspension: PARTS.suspension.items.length - 1 }]) {
      const make = (w) => { const s = defaultState(); s.car = c.id; s.cars = [c.id]; s.starterPending = false; Object.assign(s.installed, p, { wing: w }); const st = computeStats(s); return [st, buildCarModel(st, { _grid: true, _noPoke: true, _noBore: true, _weit: true })]; };
      const [st, { g, m }] = make(wi), [, { g: g0 }] = make(1), { GX, GY, GZ, r } = m, I = (x, y, z) => x + GX * (y + GY * z), seen = new Uint8Array(GX * GY * GZ), q = [];
      const seed = [GX / 2, 0, 0]; for (let y = 0; y < GY && !q.length; y++) if (g.get(seed[0], y, GZ >> 1)) { q.push([seed[0], y, GZ >> 1]); seen[I(...q[0])] = 1; }
      for (let i = 0; i < q.length; i++) for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = q[i][0] + a, y = q[i][1] + b, z = q[i][2] + d; if (x < 0 || y < 0 || z < 0 || x >= GX || y >= GY || z >= GZ || seen[I(x, y, z)] || !g.get(x, y, z)) continue; seen[I(x, y, z)] = 1; q.push([x, y, z]); }
      let n = 0, lose = 0; for (let z = 0; z < GZ; z++) for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) if (g.get(x, y, z) && !g0.get(x, y, z)) { n++; if (!seen[I(x, y, z)]) { lose++; if (process.env.LISTE && x >= GX / 2 && lose < 12) console.log('  lose', JSON.stringify(p), 'i', x - GX / 2, 'y', y, 'k', Math.floor(((z + 0.5) * r - m.PAD) * 24)); } low = Math.min(low, y * r + (st.rideHeight ?? 0.22)); }
      L += lose; N = Math.min(N, n);
    }
    if (L || low < 0.03) bad++; console.log(c.id.padEnd(8), it.name.padEnd(30), 'Voxel', N, 'lose', L, 'unten', (low * 100).toFixed(1) + ' cm'); }); }
console.log(bad ? bad + ' Fehler' : 'alles ok');
