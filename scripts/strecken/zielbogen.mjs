// Messskript Zielbogen: node --import ./scripts/strecken/hook.mjs scripts/strecken/zielbogen.mjs
// Je Strecke mit Ziel: Platz der Füße (frei, Abstand zur Fahrbahnkante) und ob etwas in den Bogen ragt.
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { POOL as NEU_POOL } from '../../src/neuwelt/strecken.js';
import { StreetRaces } from '../../src/streetrace.js';
import { buildLine } from '../../src/rennlinie.js';
import { buildTour } from '../../src/racepool.js';
import { fuss, breite, mastImWeg } from '../../src/zielbogen.js';
const w = new SpielWelt(), nav = new Nav(w), R = Object.create(StreetRaces.prototype);
R.c = { world: w, nav, playerStats: () => ({}) }; R.pool = NEU_POOL;
let bad = 0, n = 0;
for (const p of NEU_POOL) {
  if (p.kind !== 'drag' && (p.course || p.ring)) continue;
  try { if (!R.prep(p)) { console.log(p.id, 'geht nicht'); continue; } } catch (e) { console.log(p.id, e.message); continue; }
  let g, zurueck = 0;
  if (p.kind === 'street') { const L = buildLine(p.route, w); g = R.zielTor(L.mid, L); zurueck = L.mid.length - 1 - g.i; }
  else if (p.kind === 'drag') { g = R.gateAt(p.route, p.route.length - 1, true); [g.wl, g.wr] = breite(w, p.route); }
  else { const C = buildTour(p.route, w), q = C.gates.at(-1); g = R.gateAt(C.route, q.i, true); [g.wl, g.wr] = breite(w, C.route.slice(0, q.i + 1)); }
  const l = fuss(w, g, -1, g.wl), r = fuss(w, g, 1, g.wr); n++;
  let oben = 0; for (let o = -l.o; o <= r.o; o += 0.25) for (const t of [-0.5, 0, 0.5]) { const q = w.topAt(g.x + g.rx * o + g.dx * t, g.z + g.rz * o + g.dz * t, g.y + 9); if (Math.abs(q - g.y) > 0.5) oben++; }
  const m = mastImWeg(w, g, l.o, r.o);
  const schlecht = !l.frei || !r.frei || oben || m || l.o - 0.75 < g.wl - 0.01 || r.o - 0.75 < g.wr - 0.01; bad += !!schlecht;
  console.log(p.id.padEnd(8), p.kind.padEnd(6), `${g.x.toFixed(0)},${g.z.toFixed(0)}`.padEnd(9), 'Breite', g.wl.toFixed(1), g.wr.toFixed(1), 'Fuß +', (l.o - g.wl - 0.75).toFixed(1), (r.o - g.wr - 0.75).toFixed(1), l.frei && r.frei ? '' : 'NICHT FREI', oben ? 'ragt hinein ' + oben : '', m ? 'Mast im Weg' : '', zurueck ? `${zurueck} m vor` : '', schlecht ? '<<<' : '');
}
console.log(n, 'Ziele,', bad, 'auffällig');
