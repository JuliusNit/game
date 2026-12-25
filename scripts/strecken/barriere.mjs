// Messskript Absperrung: node --import ./scripts/strecken/hook.mjs scripts/strecken/barriere.mjs [id|ci]
// Je Rennen: Banden, Pfeile, Reifen, Breite der Strecke, Lücken (Fahrbahn verlässt den Schlauch ohne Bande),
// Bande mitten auf der Strecke, Kurven ohne Pfeile, Abschlüsse zur Hauswand (Zahl, längster, offene Enden).
// Alle Klassen gleichzeitig: for c in 0 1 2 3 4 5; do node … barriere.mjs $c & done; wait
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine } from '../../src/rennlinie.js';
import { Rennbarriere, masten } from '../../src/rennbarriere.js';
const w = new SpielWelt(), nav = new Nav(w), only = process.argv[2];
for (const p of KLASSENRENNEN) {
  if (only && p.id !== only && +only !== p.ci) continue;
  const L = buildLine(buildRoute(nav, p.wp, w, p.laps), w), t0 = performance.now(), B = new Rennbarriere(L, w), ms = performance.now() - t0;
  const { wall, arrow } = B.items, tire = [...B.items.tire, ...B.items.tireH], n = B.M.length;
  let gaps = [], inside = 0, slope = 0;
  // Umriss abtasten: überall, wo ein Randpunkt außen liegt, muss Bande in 1,3 m Nähe stehen
  // (Kreise um alle Streckenpunkte; was auf keinem anderen Kreis liegt, ist Umriss)
  let i0 = -99;
  for (let i = 2; i < B.E + L.mid.length; i++) for (let a = 0; a < 6.28; a += 0.12) {
    const m = B.M[i], c = Math.cos(a), s = Math.sin(a), re = s * m.dx - c * m.dz > 0, o = re ? B.r[i] : B.l[i], bit = re ? 2 : 1, x = m.x + c * o, z = m.z + s * o;
    if (![-4, 0, 4].every((q) => B.zu[i + q] & bit) || B.dist(x, z, i - 59, i + 59) < -0.03 || Math.abs(i - i0) < 5) continue;   // Geraden sind offen, Enden der Bande auch
    if (!wall.some((q) => Math.abs(q.i - i) < 60 && Math.hypot(q.x - x, q.z - z) < 1.5)) { gaps.push(`${i - B.E}@${x.toFixed(0)},${z.toFixed(0)}`); i0 = i; }
  }
  let steil = ''; for (const q of wall) { if (Math.abs(q.dy) / Math.hypot(q.dx, q.dz) > 0.38) steil += ` ${q.x.toFixed(0)},${q.z.toFixed(0)}`; if (B.dist(q.x, q.z, q.i - 59, q.i + 59) < 0.05) inside++; slope = Math.max(slope, Math.abs(q.dy) / Math.hypot(q.dx, q.dz)); }
  const T = B.turns(), no = T.filter((t) => !arrow.some((a) => a.i >= t.i0 - 4 && a.i <= t.i1 + 4)).map((t) => `${t.i0 - B.E}(${(t.ang * 57).toFixed(0)}°)`);
  const W = B.l.map((v, i) => v + B.r[i]).sort((a, b) => a - b);
  const len = wall.map((q) => Math.hypot(q.dx, q.dz)).sort((a, b) => a - b);
  const auf = wall.filter((q) => { if (q.quer) return false; const L2 = Math.hypot(q.dx, q.dz) || 1, s = B.dist(q.x, q.z, q.i - 59, q.i + 59) > 0 ? 1 : 1; const m = B.M[B.j]; const d = Math.hypot(q.x - m.x, q.z - m.z) || 1; return w.isRoad(q.x + (q.x - m.x) / d * 1.3 * s, q.z + (q.z - m.z) / d * 1.3 * s, q.y + 0.3); }).length;
  const falsch = [...wall, ...tire, ...arrow].filter((q) => !q.quer && !B.zu[q.i]).length;
  console.log(p.id, `${n} m`.padStart(7), 'abgesperrt', Math.round(B.zu.reduce((a, b) => a + b) / n * 100) + '%', 'auf Geraden', falsch, 'Bande', wall.length, `(offen ${auf})`, 'Pfeile', arrow.length, 'Kurven', T.length, 'Reifen', tire.length, 'Breite', W[0].toFixed(1), W[n >> 1].toFixed(1), W[n - 1].toFixed(1), 'Element', len[0].toFixed(2), len[len.length - 1].toFixed(2), 'steil', slope.toFixed(2) + steil,
    '| Lücken', gaps.length, gaps.slice(0, 3).join(' '), 'innen', inside, 'Masten auf der Strecke', masten(w).filter((q) => B.dist(q.x, q.z, 0, n, q.y) < -0.2).map((q) => `${q.x.toFixed(0)},${q.z.toFixed(0)}`).join(' ') || 0, 'ohne Pfeil', no.join(' ') || 0, 'sperrt Strecke', wall.filter((q) => q.quer && B.dist(q.x, q.z, 0, n, q.y) < -0.6).map((q) => `${q.x.toFixed(0)},${q.z.toFixed(0)}/${q.i}`).slice(0, 4).join(' ') || 0, 'Enden', B.enden.length, 'längstes', Math.max(...B.enden.map((e) => e.len)).toFixed(0), 'offen', B.offen.length, B.offen.map((q) => `${q.x.toFixed(0)},${q.z.toFixed(0)}`).join(' '), 'alt', wall.filter((q) => q.alt.length).length, `${ms.toFixed(0)} ms`);
}
