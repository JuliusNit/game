// Prüft die Übergänge der Bodykit-Teile: node tools/kitcheck.mjs [auto,…]
// Misst je Seite die Außenkante der Karosserie (Zeile für Zeile, längs). Sprünge > 2 Voxel zwischen zwei Nachbar-Scheiben
// außerhalb der Radläufe sind Stufen/Lücken; "Kante" vergleicht jedes Teil direkt am Radlauf mit der Kotflügelkante.
import { buildCarModel } from '../src/carModel.js';
import { computeStats, defaultState } from '../src/tuning.js';
import { CARS } from '../src/cars.js';
const only = process.argv[2]?.split(','), F = [0, 1, 3, 4, 5, 6, 7, 8, 9, 10], S = [0, 1, 2, 3, 4, 5, 6, 7, 8], H = [0, 1, 3, 4, 5, 6, 7, 8], K = [0, 1, 2, 3, 4, 8, 9]; // Breite/Form der übrigen Set-Kotflügel ist gleich
let bad = 0, n = 0, sum = 0; const worst = [];
for (const c of CARS) { if (only && !only.includes(c.id)) continue;
  let cj = 0, ce = 0, cn = 0; const seen = new Set();
  // Vorder- und Hinterwagen hängen nur je über den Kotflügel zusammen: alle Paare Kotflügel×(Front|Schweller|Heck) reichen
  for (const k of K) for (let i = 0; i < 10; i++) {
    const p = { front: F[i], side: S[i % 9], rear: H[i % 8], fender: k };
    const s = defaultState(); s.car = c.id; s.cars = [c.id]; s.starterPending = false; Object.assign(s.installed, p);
    const { reg, m } = buildCarModel(computeStats(s), { _grid: true, _noPoke: true, _noBore: true });
    const E = (iy, iz) => { for (let ix = m.GX - 1; ix >= m.GX / 2; ix--) if (reg[ix + m.GX * (iy + m.GY * iz)]) return ix; return -1; };
    const lim = Math.floor((m.yc + m.WR) / m.r); let j = 0, e = 0;
    for (let iy = 1; iy < lim; iy++) { const y = (iy + 0.5) * m.r; let lip = null;
      for (let iz = 0; iz < m.GZ - 1; iz++) { const z = (iz + 0.5) * m.r - m.PAD, z2 = z + m.r;
        if (z < 0.45 || z2 > m.L - 0.45) continue;
        const a = m.archEdge(z, y) < 0.01, b = m.archEdge(z2, y) < 0.01;
        if (a && b) continue;
        if (a !== b) { const v = E(iy, a ? iz + 1 : iz); if (lip != null && Math.abs(v - lip) > 1) { e++; } lip = v; if (v < m.GX / 2 + 8) e++; continue; }
        const d = Math.abs(E(iy, iz) - E(iy, iz + 1));
        if (d > 2) { j++; const key = `${iy}:${z.toFixed(2)}:${d}`; if (!seen.has(key) && worst.length < 400) { seen.add(key); worst.push([d, c.id, JSON.stringify(p), 'y' + y.toFixed(2), 'z' + z.toFixed(2)]); } } } }
    cn++; if (j || e) bad++; cj += j; ce += e; n++;
  }
  console.log(c.id.padEnd(8), 'Kombis', cn, 'Sprünge', cj, 'ungleiche Kante', ce);
}
console.log('Kombis mit Fehlern', bad, 'von', n); worst.sort((a, b) => b[0] - a[0]); for (const w of worst.slice(0, 8)) console.log(w.join(' '));
