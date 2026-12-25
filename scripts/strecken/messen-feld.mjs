// Teilnehmerzahl je Straßenrennen aus Länge und Kurvigkeit: node --import ./scripts/strecken/hook.mjs scripts/strecken/messen-feld.mjs
// Ausgabe gehört nach TEILNEHMER in src/neuwelt/klassenrennen.js
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine } from '../../src/rennlinie.js';
const w = new SpielWelt(), nav = new Nav(w); let z = [], ci = 0;
const aus = () => { console.log('  ' + z.join(', ') + ','); z = []; };
for (const p of KLASSENRENNEN) {
  const L = buildLine(buildRoute(nav, p.wp, w, p.laps), w), m = L.total, grad = L.turns.reduce((a, t) => a + Math.abs(t.ang), 0) * 5730 / m;
  if (p.ci !== ci) { aus(); ci = p.ci; }
  z.push(`${p.id.slice(2)}: ${p.laps ? (m / p.laps < 400 ? 4 : m / p.laps < 800 ? 6 : 8) : Math.max(4, (m < 700 ? 4 : m < 1000 ? 6 : m < 1400 ? 8 : m < 1800 ? 10 : 12) - (grad >= 65 ? 2 : 0))}`);
}
aus();
