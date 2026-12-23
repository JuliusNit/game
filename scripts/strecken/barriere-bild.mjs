// Draufsicht der Absperrung als SVG: … barriere-bild.mjs <id> <x> <z> <Radius> <Datei.svg>  (weiß = Fahrbahn, rot = Bande, orange = Pfeil, schwarz = Reifen)
import { writeFileSync } from 'fs';
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine } from '../../src/rennlinie.js';
import { Rennbarriere } from '../../src/rennbarriere.js';
const w = new SpielWelt(), nav = new Nav(w);
for (const a of process.argv.slice(2)) {
  const [id, X, Z, R, file] = a.split(','), p = KLASSENRENNEN.find((q) => q.id === id), x0 = X - R, z0 = Z - R, S = 2 * R;
  const L = buildLine(buildRoute(nav, p.wp, w, p.laps), w), B = new Rennbarriere(L, w), inb = (q) => q.x > x0 && q.z > z0 && q.x < x0 + S && q.z < z0 + S;
  const near = B.M.filter(inb), y = near.length ? near[0].y : 14; let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${z0} ${S} ${S}" width="700" height="700"><rect x="${x0}" y="${z0}" width="${S}" height="${S}" fill="#8a9"/>`;
  for (let x = x0; x < x0 + S; x++) for (let z = z0; z < z0 + S; z++) { const r = w.isRoad(x + 0.5, z + 0.5, y + 0.3), t = w.topAt(x + 0.5, z + 0.5, y + 0.5); if (r || t > y + 1) s += `<rect x="${x}" y="${z}" width="1.02" height="1.02" fill="${t > y + 1 ? '#567' : '#fff'}"/>`; }
  s += `<polyline fill="none" stroke="#39f" stroke-width=".3" points="${L.mid.map((q) => q.x.toFixed(1) + ',' + q.z.toFixed(1)).join(' ')}"/><polyline fill="none" stroke="#0a0" stroke-width=".3" points="${L.pts.map((q) => q.x.toFixed(1) + ',' + q.z.toFixed(1)).join(' ')}"/>`;
  for (const q of [...B.items.tire, ...B.items.tireH].filter(inb)) s += `<circle cx="${q.x}" cy="${q.z}" r=".34" fill="#111"/>`;
  for (const q of B.items.wall.filter(inb)) s += `<line x1="${q.x - q.dx / 2}" y1="${q.z - q.dz / 2}" x2="${q.x + q.dx / 2}" y2="${q.z + q.dz / 2}" stroke="#d00" stroke-width=".45"/>`;
  for (const q of B.items.arrow.filter(inb)) { const l = Math.hypot(q.dx, q.dz), dx = q.dx / l, dz = q.dz / l; s += `<polyline fill="none" stroke="#f80" stroke-width=".4" points="${q.x - dx * .6 - dz * .8},${q.z - dz * .6 + dx * .8} ${q.x + dx * .6},${q.z + dz * .6} ${q.x - dx * .6 + dz * .8},${q.z - dz * .6 - dx * .8}"/>`; }
  writeFileSync(file, s + '</svg>');
}
