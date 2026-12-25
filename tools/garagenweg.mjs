// Kommt man mit dem Auto (2,2 m Platz) von der Straße zu jedem Ort? node --import ./scripts/strecken/hook.mjs tools/garagenweg.mjs
import { SpielWelt } from '../src/neuwelt/spiel.js';
const w = new SpielWelt(), N = 1280, S = 2, M = N * S, top = (i, j) => w.topAt((i + 0.5) / S, (j + 0.5) / S, 15.2);
const T = new Float32Array(M * M).fill(NaN), t = (i, j) => { const k = i + M * j; if (isNaN(T[k])) T[k] = top(i, j); return T[k]; };
const ok = (i, j) => { const y = t(i, j); if (y > 15.5 || y < 12.5) return false; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, 2], [2, -2], [-2, -2]]) if (Math.abs(t(i + a, j + b) - y) > 0.6) return false; return true; };
for (const p of w.places) {
  const seen = new Set(), st = []; let res = null;
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const i = Math.floor(p.x * S) + a, j = Math.floor(p.z * S) + b; if (ok(i, j)) { st.push([i, j]); seen.add(i + M * j); } }
  for (let q = 0; q < st.length && q < 120000; q++) { const [i, j] = st[q]; if (w.isRoad(i / S, j / S, 14.5)) { res = Math.hypot(i / S - p.x, j / S - p.z); break; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = i + a + M * (j + b); if (!seen.has(k) && ok(i + a, j + b)) { seen.add(k); st.push([i + a, j + b]); } } }
  console.log(p.type, p.size || '', `${p.x | 0},${p.z | 0}`, res == null ? 'NICHT ERREICHBAR (' + st.length + ')' : 'ok ' + res.toFixed(0) + ' m');
}
