// Prüft die Fußgängerzone: node --import ./scripts/strecken/hook.mjs tools/fuzocheck.mjs
// 1) Fußwege frei  2) kein Auto kommt zwischen den Pollern hinein  3) zu Fuß kommt man hinein  4) Straßen rundum frei
import { SpielWelt } from '../src/neuwelt/spiel.js';
import { pathAt } from '../src/geo.js';
import { FUZO, inFuzo, G } from '../src/neuwelt/layout.js';
const w = new SpielWelt(), y = G + 0.15, hoch = (x, z) => w.topAt(x, z, y) > y + 0.6;
let zu = 0, n = 0;
for (const e of w.fussWege) for (let s = 0; s <= e.len; s += 0.25) for (const sg of [-1, 1]) { const p = pathAt(e.path, s), o = (e.half + 1.25) * sg; n++; if (hoch(p.x + p.nx * o, p.z + p.nz * o)) zu++; }
console.log('Fußwege:', w.fussWege.length, 'Punkte', n, 'versperrt', zu);
// Flutfüllung von der Straße aus mit freiem Kreis r
const flut = (r) => FUZO.map(([x0, z0, x1, z1]) => {
  const S = 4, X = x0 - 8, Z = z0 - 8, W = (x1 - x0 + 16) * S, D = (z1 - z0 + 16) * S, frei = (i, j) => { const x = X + (i + 0.5) / S, z = Z + (j + 0.5) / S; for (let a = 0; a < 16; a++) if (hoch(x + Math.cos(a * Math.PI / 8) * r, z + Math.sin(a * Math.PI / 8) * r)) return false; return !hoch(x, z); };
  const seen = new Uint8Array(W * D), st = [0]; seen[0] = 1; let innen = 0;
  while (st.length) { const k = st.pop(), i = k % W, j = (k / W) | 0; if (inFuzo(X + i / S - 1.5, Z + j / S - 1.5) && inFuzo(X + i / S + 1.5, Z + j / S + 1.5)) innen++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, q = I + W * J; if (I < 0 || J < 0 || I >= W || J >= D || seen[q] || !frei(I, J)) continue; seen[q] = 1; st.push(q); } }
  return Math.round(innen / S / S);
});
console.log('erreichbar mit Auto (Radius 0,85):', flut(0.85).join(' '), 'm² | zu Fuß (0,3):', flut(0.3).join(' '), 'm²');
let weg = 0, m = 0;
for (const e of w.graph.edges) for (let s = 0; s < e.len; s += 1) { const p = pathAt(e.path, s); if (p.x < 340 || p.x > 394 || p.z < 606 || p.z > 814) continue; for (let o = -e.half; o <= e.half; o += 0.5) { m++; if (hoch(p.x + p.nx * o, p.z + p.nz * o)) weg++; } }
console.log('Straßenpunkte rundum', m, 'versperrt', weg);
