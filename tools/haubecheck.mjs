// Prüft die aufklappbaren Hauben: node tools/haubecheck.mjs [auto,…]
// Je Auto und Haubenform: lose Stücke der Haube, schwebende Karosseriereste (≤ 400 Voxel), dickste Stelle, Radhaus-/Lampenfarben an der Haube, Symmetrie.
import { buildCarModel } from '../src/carModel.js'; import { CARS } from '../src/cars.js';
import { computeStats, defaultState, switchCar, PARTS } from '../src/tuning.js';
const only = process.argv[2]?.split(','), D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
for (const c of CARS) { if (only && !only.includes(c.id)) continue;
  for (let h = 0; h < PARTS.hood.items.length; h++) { if (PARTS.hood.items[h].off) continue;
    const s = defaultState(); s.cars = []; s.starterPending = false; switchCar(s, c.id); s.cars = [c.id]; s.installed.hood = h;
    const q = buildCarModel(computeStats(s), { hinge: true, _haube: true }); if (!q.hg) { console.log(c.id, h, 'keine Haube'); continue; }
    const { hg, g, C, m: { GX, GY, GZ, r, PAD } } = q, I = (x, y, z) => x + GX * (y + GY * z), name = Object.fromEntries(Object.entries(C).map(([k, v]) => [v, k]));
    const teile = (G) => { const seen = new Uint8Array(GX * GY * GZ), out = []; for (let z = 0; z < GZ; z++) for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { if (!G.get(x, y, z) || seen[I(x, y, z)]) continue; const l = [[x, y, z]]; seen[I(x, y, z)] = 1;
      for (let i = 0; i < l.length; i++) for (const [a, b, d] of D) { const n = [l[i][0] + a, l[i][1] + b, l[i][2] + d]; if (n[0] < 0 || n[1] < 0 || n[2] < 0 || n[0] >= GX || n[1] >= GY || n[2] >= GZ || seen[I(...n)] || !G.get(...n)) continue; seen[I(...n)] = 1; l.push(n); } out.push(l); } return out.sort((a, b) => b.length - a.length); };
    const H = teile(hg), B = teile(g).slice(1).filter((l) => l.length <= 400), farb = {}; let dick = 0, asym = 0, n = 0;
    for (let z = 0; z < GZ; z++) for (let x = 0; x < GX; x++) { let k = 0; for (let y = 0; y < GY; y++) { const v = hg.get(x, y, z); if (v) { k++; n++; farb[name[v]] = (farb[name[v]] || 0) + 1; if (!hg.get(GX - 1 - x, y, z)) asym++; } } dick = Math.max(dick, k); }
    const wo = (l) => l.length + '@' + [((l[0][0] + 0.5 - GX / 2) * r).toFixed(2), (l[0][1] * r).toFixed(2), ((l[0][2] + 0.5) * r - PAD).toFixed(2)].join('/');
    console.log(c.id, h, 'Voxel', n, 'dick', dick, 'asym', asym, H.length > 1 ? 'LOSE ' + H.slice(1).map(wo).join(' ') : '', B.length ? 'REST ' + B.map(wo).join(' ') : '', h === 0 ? JSON.stringify(farb) : ''); } }
