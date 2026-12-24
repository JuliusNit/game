// Prüft die Übergänge der Bodykit-Teile: node tools/kitcheck.mjs [auto,…] [teil/anzahl]
// Je Voxel-Zeile wird die Außenkante der Karosserie längs gemessen (ohne Einlässe, Scheinwerfer und abstehende Winglets/Canards/Endplatten):
//   Sprung = > 2 Voxel zwischen zwei Nachbar-Scheiben, Kante = Radlauf vorn/hinten verschieden breit,
//   Rinne  = die Außenhaut springt zwischen zwei Teilen zurück und danach wieder heraus (Lücke, z. B. Stoßstange–Rad), > 1 Voxel, bis 33 cm breit.
// Getestet: jeder Kotflügel mit jeder Front, jedem Schweller und jedem Heck (die drei Abschnitte sind durch die Radläufe
// getrennt), dazu Zufallsmischungen mit Fahrwerk, Fahrhöhe, Spurplatten und Radstand. ALT=pfad prüft ein anderes carModel.
import { computeStats, defaultState, PARTS } from '../src/tuning.js';
import { CARS } from '../src/cars.js';
const { buildCarModel } = await import(process.env.ALT || '../src/carModel.js');
const only = process.argv[2]?.split(','), [sh, shN] = (process.argv[3] || '0/1').split('/').map(Number);
const len = (k) => PARTS[k].items.length; let seed = 7; const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
const list = [];
for (let k = 0; k < len('fender'); k++) for (let i = 0; i < len('front'); i++) list.push([{ front: i, side: i % len('side'), rear: i % len('rear'), fender: k }, {}]);
for (let n = 0; n < 44; n++) list.push([{ front: rnd(len('front')), side: rnd(len('side')), rear: rnd(len('rear')), fender: rnd(len('fender')), suspension: rnd(len('suspension')), arms: 4 },
  { track: rnd(21) * 0.005, wb: (rnd(5) - 2) * 0.02, height: -rnd(10) * 0.01 }]);
const worst = [];
for (const c of CARS) { if (only && !only.includes(c.id)) continue;
  const S = { Kombis: 0, Fehlerhaft: 0, Sprung: 0, Kante: 0, Rinne: 0 };
  list.forEach(([p, tune], li) => { if (li % shN !== sh) return;
    const s = defaultState(); s.car = c.id; s.cars = [c.id]; s.starterPending = false; Object.assign(s.installed, p); Object.assign(s.tune, tune);
    const st = computeStats(s), { reg, m } = buildCarModel(st, { _grid: true, _noPoke: true, _noBore: true });
    const E = (iy, iz) => { for (let ix = m.GX - 1; ix >= m.GX / 2; ix--) if (reg[ix + m.GX * (iy + m.GY * iz)]) return ix; return -1; };
    const open = m.open || ((z, y) => m.archEdge(z, y) < 0.01), Z = (iz) => (iz + 0.5) * m.r - m.PAD, bad = { Sprung: 0, Kante: 0, Rinne: 0 };
    const note = (t, d, y, z) => { bad[t]++; worst.push([d, t, c.id, JSON.stringify({ ...p, ...tune }), 'y' + y.toFixed(2), 'z' + z.toFixed(2)]); };
    for (let iy = 0; iy < Math.floor((m.yc + m.WR) / m.r); iy++) { const y = (iy + 0.5) * m.r, segs = []; let cur = null;
      for (let iz = 0; iz < m.GZ; iz++) { const z = Z(iz); if (z < (m.tail?.(y) || 0) || z > (m.nose?.(y) ?? m.L) || open(z, y)) { cur = null; continue; } if (!cur) segs.push(cur = []); cur.push([iz, E(iy, iz)]); }
      segs.forEach((g, gi) => {
        for (let i = 0; i < g.length; i++) { const [iz, e] = g[i], z = Z(iz);
          let a = -1, b = -1; for (let j = Math.max(0, i - 8); j < i; j++) a = Math.max(a, g[j][1]); for (let j = i + 1; j <= Math.min(g.length - 1, i + 8); j++) b = Math.max(b, g[j][1]);
          // Treppenstufe einer schräg abfallenden Oberseite (darunter steht die Karosserie weiter, darüber nichts Breiteres) ist kein Fehler
          const stufe = (v) => iy > 0 && Math.max(E(iy - 1, iz), iy > 1 ? E(iy - 2, iz) : -1) >= v - 2 && E(iy + 1, iz) <= e;
          const d = Math.min(a, b) - e; if (d > 1 && !stufe(Math.min(a, b)) && !(z > m.L - 0.45 && y > m.lampBot)) note('Rinne', d, y, z);
          if (i && iy && z > 0.45 && z < m.L - 0.45 && Math.abs(e - g[i - 1][1]) > 2 && !(e < g[i - 1][1] && stufe(g[i - 1][1]))) note('Sprung', Math.abs(e - g[i - 1][1]), y, z); }
        if (gi && iy) { const v = g[0][1], w = segs[gi - 1].at(-1)[1]; if (Math.abs(v - w) > 1 || v < m.GX / 2 + 8) note('Kante', Math.abs(v - w), y, Z(g[0][0])); }
      }); }
    S.Kombis++; if (bad.Sprung || bad.Kante || bad.Rinne) S.Fehlerhaft++; for (const k in bad) S[k] += bad[k];
  });
  console.log(c.id.padEnd(8), JSON.stringify(S));
}
worst.sort((a, b) => b[0] - a[0]); const seen = {}; for (const w of worst) { const k = w[1] + w[2] + w[4]; if (!seen[k]) { seen[k] = 1; if (Object.keys(seen).length < 13) console.log(' ', w.join(' ')); } }
