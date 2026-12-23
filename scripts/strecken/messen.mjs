// Messskript Strecken-Pool neue Welt: node --import ./scripts/strecken/hook.mjs scripts/strecken/messen.mjs [id]
// Baut jede Strecke wie im Spiel (buildRoute/buildTour bzw. buildCourse) und prüft, ob sie auf Fahrbahn liegt.
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { POOL } from '../../src/neuwelt/strecken.js';
import { buildRoute, buildTour, routeLen } from '../../src/racepool.js';
import { buildCourse } from '../../src/driftcourse.js';
import fs from 'fs';
const w = new SpielWelt(); const nav = new Nav(w);
const only = process.argv[2];
const out = {};
for (const p of POOL) {
  if ((only && p.id !== only) || p.kind === 'drag') continue;   // Drag-Strecken prüft StreetRaces.prepDrag
  let pts, kind;
  if (p.wp) { const r = buildRoute(nav, p.wp, w); if (!r) { console.log(p.id, 'GEHT NICHT'); continue; } pts = buildTour(r, w).route; kind = 'route'; }
  else if (p.ring) { const rb = w.rounds.find((r) => r.name === p.ring); pts = buildCourse({ ring: rb, x: rb.x + 40, z: rb.z }, w).route; kind = 'ring'; }
  else { pts = buildCourse({ ...p, name: p.course }, w).route; kind = 'course'; }
  let off = 0, jump = 0, maxOffRun = 0, run = 0, wall = 0, firstOff = null, bend = 0;
  for (let i = 0; i < pts.length; i++) {
    const q = pts[i], t = w.topAt(q.x, q.z, (q.y ?? 14) + 0.5);
    const road = w.isRoad(q.x, q.z, t + 0.3);
    if (!road && kind !== 'course') { off++; run++; if (!firstOff) firstOff = [q.x, q.z, t].map((v) => +v.toFixed(1)); } else run = 0;
    maxOffRun = Math.max(maxOffRun, run);
    if (i) jump = Math.max(jump, Math.abs(t - w.topAt(pts[i - 1].x, pts[i - 1].z, (pts[i - 1].y ?? 14) + 0.5)));
    // Wände/Hindernisse quer zur Fahrtrichtung im Abstand bis 2 m (Fahrzeugbreite)
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const rx = -(b.z - a.z) / L, rz = (b.x - a.x) / L;
    for (const s of [-2, -1, 1, 2]) { const tt = w.topAt(q.x + rx * s, q.z + rz * s, t + 0.5); if (tt > t + 0.6) { wall++; break; } }
    if (i > 3 && i < pts.length - 4) { const u = pts[i - 3], v = pts[i + 3]; const c = ((q.x - u.x) * (v.x - q.x) + (q.z - u.z) * (v.z - q.z)) / (Math.hypot(q.x - u.x, q.z - u.z) * Math.hypot(v.x - q.x, v.z - q.z) || 1); if (c < -0.5) bend++; }
  }
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  out[p.id] = pts.filter((_, i) => i % 2 === 0).map((q) => [+q.x.toFixed(1), +q.z.toFixed(1), +w.topAt(q.x, q.z, (q.y ?? 14) + 0.5).toFixed(2)]);
  console.log(p.id.padEnd(14), kind.padEnd(6), String(Math.round(L)).padStart(5) + ' m', 'neben', ((off / pts.length) * 100).toFixed(1) + '%', 'max', maxOffRun, 'Sprung', jump.toFixed(2), 'Wand', wall, 'Kehre', bend, firstOff ? 'erst ' + firstOff : '');
}
fs.writeFileSync(process.env.OUT || 'C:/Users/juliu/AppData/Local/Temp/claude/s/950101026672/scratchpad/strecken.json', JSON.stringify(out));
