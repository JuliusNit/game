// Messskript Klassenrennen: node --import ./scripts/strecken/hook.mjs scripts/strecken/klassen.mjs [id|ci …]
// Länge, Kurven, längste Gerade, Tunnelanteil; prüft Fahrbahn, Höhensprünge und Wände entlang der Ideallinie.
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine } from '../../src/rennlinie.js';
import { breitAnteil } from './breit.mjs';
const w = new SpielWelt(), nav = new Nav(w), only = process.argv.slice(2);
for (const p of KLASSENRENNEN) {
  if (only.length && !only.includes(p.id) && !only.includes(String(p.ci))) continue;
  const r = buildRoute(nav, p.wp, w, p.laps);
  if (!r) { console.log(p.id, 'GEHT NICHT'); continue; }
  const t0 = performance.now(), L = buildLine(r, w), ms = performance.now() - t0;
  let off = 0, wall = 0, jump = 0, narrow = 0, first = null, roof = 0, straight = 0, run = 0;
  L.pts.forEach((q, i) => {
    const y = w.topAt(q.x, q.z, q.y + 0.5), bad = (why) => { first ||= `${why}@${i} ${q.x.toFixed(0)},${q.z.toFixed(0)},${y.toFixed(1)}`; };
    if (!w.isRoad(q.x, q.z, y + 0.3)) { off++; bad('neben'); }
    if (i) { const d = Math.abs(y - w.topAt(L.pts[i - 1].x, L.pts[i - 1].z, L.pts[i - 1].y + 0.5)); if (d > 0.5) { jump++; bad('stufe'); } }
    for (const s of [-1, 1]) if (w.topAt(q.x - q.dz * s, q.z + q.dx * s, y + 0.5) > y + 0.6) { wall++; bad('wand'); break; }
    if (q.wl + q.wr < 1.5) narrow++;
    if (w.topAt(q.x, q.z, 99) > y + 3) roof++;
    run = Math.abs(L.k[i]) < 1 / 80 ? run + 1 : 0; straight = Math.max(straight, run);
  });
  console.log(p.id, p.name.padEnd(24), `${Math.round(L.total)} m`.padStart(7), 'Kurven', String(L.turns.length).padStart(2), 'Rmin', Math.min(...L.turns.map((t) => t.R)).toFixed(0), 'Gerade', String(straight).padStart(3), 'Tunnel', String(roof).padStart(3), 'breit', String(Math.round(breitAnteil(L, w) * 100)).padStart(3) + '%', p.laps ? p.laps + ' Runden' : '',
    '| neben', off, 'Wand', wall, 'Stufe', jump, 'eng', narrow, first || '', `${ms.toFixed(0)} ms`);
}
