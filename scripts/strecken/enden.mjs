// Prüft jedes Ende der Rennbande: liegt es an einer Haus- oder Uferkante (Kante), auf glatter Wand (Wand) oder frei?
// node --import ./scripts/strecken/hook.mjs scripts/strecken/enden.mjs [Klasse 0-5 | Rennen]
import { SpielWelt } from '../../src/neuwelt/spiel.js'; import { Nav } from '../../src/nav.js'; import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js'; import { buildLine } from '../../src/rennlinie.js'; import { Rennbarriere } from '../../src/rennbarriere.js';
const w = new SpielWelt(), nav = new Nav(w), only = process.argv[2], S = { Kante: 0, Wand: 0, frei: 0 };
let offen = 0, bogen = 0, zonen = 0;
for (const p of KLASSENRENNEN) {
  if (only && p.id !== only && +only !== p.ci) continue;
  const B = new Rennbarriere(buildLine(buildRoute(nav, p.wp, w, p.laps), w), w), K = {}, aus = []; bogen += B.boegen || 0; zonen += B.zonen.length;
  for (const q of B.items.wall) (K[q.kette] ??= []).push(q);
  for (const L of Object.values(K)) for (const [q, se] of [[L[0], -1], [L[L.length - 1], 1]]) {
    const x = q.x + q.dx / 2 * se, z = q.z + q.dz / 2 * se, z0 = B.zonen.reduce((a, b) => { const d = (v) => { const m = B.M[(v.a + v.b) >> 1]; return Math.hypot(m.x - x, m.z - z); }; return d(b) < d(a) ? b : a; });
    const F = B.kanten((z0.a + z0.b) >> 1), nah = (L) => Math.min(99, ...L.map((e) => Math.hypot(e.x - x, e.z - z))), art = nah(F.ecken) < 1.6 ? 'Kante' : nah(F.wand) < 3 ? 'Wand' : 'frei';
    S[art]++; if (art !== 'Kante') aus.push(`${art} ${x.toFixed(0)},${z.toFixed(0)}${art === 'Wand' ? ` (Kante ${Math.min(99, ...F.ecken.filter((e) => F.gleich({ x, z }, e)).map((e) => Math.hypot(e.x - x, e.z - z))).toFixed(0)} m)` : ''}`);
  }
  // Seitenstraßen nach außen: kommt man in 100 m Weg hin?
  for (const v of B.zonen) {
    const im = (v.a + v.b) >> 1, m = B.M[im], sg = v.sg, ziele = B.strassen(v, sg); if (!ziele.size) continue;
    const pts = []; const da = new Set(B.items.wall.filter((q) => q.i > v.a - 60 && q.i < v.b + 60).map((q) => q.kette));
    for (const q of B.items.wall) if (da.has(q.kette)) { const L = Math.hypot(q.dx, q.dz); for (let t = -0.5; t <= 0.5; t += 0.4 / Math.max(0.4, L)) pts.push({ x: q.x + q.dx * t, z: q.z + q.dz * t }); }
    const solide = (x, z, y) => { const t = w.topAt(x, z, y + 0.5); return t > y + 1.1 || t < y - 1.2; };
    if (pts.length && B.umfahrbar({ x: 1e5, z: 1e5, A: { pts }, B: { pts: [] } }, m, 0, 0, solide, new Map(), ziele)) { offen++; aus.push(`STRASSE ${m.x.toFixed(0)},${m.z.toFixed(0)}`); }
  }
  console.log(p.id, aus.join(' | '));
}
console.log('Bogen', bogen, 'von', zonen, JSON.stringify(S), 'Straße offen', offen);
