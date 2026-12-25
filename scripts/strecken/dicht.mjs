// Kommt ein Auto an der Bande vorbei? node --import ./scripts/strecken/hook.mjs scripts/strecken/dicht.mjs [id|ci]
// (Uferböschungen zählen als dicht: 45° steil, unten Wasser)
// Flutet je Kurve von der Strecke aus alle Stellen, an die ein 1,8 m breites Auto passt (Umkreis R), und meldet
// jede Kurve, bei der die Fläche direkt hinter der Bande erreicht wird: Streckenmeter@Stelle und den Durchschlupf.
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine } from '../../src/rennlinie.js';
import { Rennbarriere } from '../../src/rennbarriere.js';
const w = new SpielWelt(), nav = new Nav(w), only = process.argv[2], R = 34, S = 0.5, HALB = 0.9;
const RAND = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * HALB, Math.sin(k * Math.PI / 4) * HALB]);
let summe = 0, leck = 0;
for (const p of KLASSENRENNEN) {
  if (only && p.id !== only && +only !== p.ci) continue;
  const B = new Rennbarriere(buildLine(buildRoute(nav, p.wp, w, p.laps), w), w), raus = [], n = Math.ceil(2 * R / S);
  for (const z of B.zonen) {
    const im = (z.a + z.b) >> 1, c = B.M[im], x0 = c.x - R, z0 = c.z - R, seen = new Int32Array(n * n).fill(-1), Y = new Float32Array(n * n);
    const da = new Set(B.items.wall.filter((q) => q.i > z.a - 60 && q.i < z.b + 60).map((q) => q.kette));   // ganze Ketten, auch quer über die Insel
    const segs = B.items.wall.filter((q) => da.has(q.kette) && Math.abs(q.x - c.x) < R + 3 && Math.abs(q.z - c.z) < R + 3);
    const eng = (x, zz) => segs.some((q) => { const L = Math.hypot(q.dx, q.dz) || 1, t = Math.max(-L / 2, Math.min(L / 2, ((x - q.x) * q.dx + (zz - q.z) * q.dz) / L)); return Math.hypot(x - q.x - q.dx / L * t, zz - q.z - q.dz / L * t) < HALB + 0.25; });
    const fest = (x, zz, y) => { const t = w.topAt(x, zz, y + 0.5); if (B.ufer(x, zz, c.y)) return true; return t > y + 1.1 || t < y - 1.2 || (w.isWater(x, zz) && t < y + 0.5 && !w.isRoad(x, zz, y + 0.3)); };
    const Q = [], add = (k, von, y) => { if (seen[k] !== -1) return; const x = x0 + (k % n + 0.5) * S, zz = z0 + (Math.floor(k / n) + 0.5) * S;
      if (fest(x, zz, y) || eng(x, zz) || RAND.some(([a, b]) => fest(x + a, zz + b, y))) { seen[k] = -2; return; }
      const t = w.topAt(x, zz, y + 0.5); seen[k] = von; Y[k] = t; Q.push(k); };
    for (let i = Math.max(0, z.a - 25); i <= Math.min(B.M.length - 1, z.b + 25); i++) { const m = B.M[i], a = Math.floor((m.x - x0) / S), b = Math.floor((m.z - z0) / S); if (a > 0 && b > 0 && a < n && b < n) add(b * n + a, 1e9, m.y); }
    for (let h = 0; h < Q.length; h++) { const k = Q[h], a = k % n, b = Math.floor(k / n); if (a > 0) add(k - 1, k, Y[k]); if (a < n - 1) add(k + 1, k, Y[k]); if (b > 0) add(k - n, k, Y[k]); if (b < n - 1) add(k + n, k, Y[k]); }
    // Fläche hinter der Bande in der Kurve
    const t = B.items.wall.find((q) => !q.quer && q.i >= z.a + 6 && q.i <= z.b - 6 && Math.hypot(q.x - c.x, q.z - c.z) < R - 4 && [1.6, 2].some((d) => { const a = Math.floor((q.x + q.nx / (q.len ||= Math.hypot(q.nx, q.nz) || 1) * d - x0) / S), b = Math.floor((q.z + q.nz / q.len * d - z0) / S); return seen[b * n + a] >= 0 && Math.abs(Y[b * n + a] - q.y) < 1.2; }));
    summe++;
    if (t) { leck++; let k = Math.floor((t.z + t.nz / t.len * 2 - z0) / S) * n + Math.floor((t.x + t.nx / t.len * 2 - x0) / S), weg = 0, fern = 0, wo = ''; while (k < 1e9 && k >= 0 && weg++ < 9999) { const x = x0 + (k % n + 0.5) * S, zz = z0 + (Math.floor(k / n) + 0.5) * S, d = Math.hypot(x - t.x, zz - t.z); if (d > fern) { fern = d; wo = `${x.toFixed(0)},${zz.toFixed(0)}`; } k = seen[k]; } raus.push(`${im}@${t.x.toFixed(0)},${t.z.toFixed(0)}(über ${wo}, ${(weg * S).toFixed(0)} m)`); }
  }
  console.log(p.id, 'Kurven', B.zonen.length, 'undicht', raus.length, raus.join(' '));
}
console.log('Summe', summe, 'undicht', leck);
