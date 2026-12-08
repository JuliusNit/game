// Gemeinsame Geometrie der Welt: Maße, Höhen, Fluss, Bahn, Rauschen, Pfade.
// Eigene Datei, damit world.js, citygen.js und buildings.js sie ohne Kreis-Import teilen.
import { hash3 } from './voxel.js';

export const N = 640;          // Weltgröße in Metern (1 Block = 1 m)
export const H = 84;           // max. Höhe
export const GROUND = 14;      // Stadtniveau (Oberkante Straße)
export const WATER_Y = GROUND - 6;   // Wasseroberfläche (Oberkante Wasserblock)
export const BED_Y = GROUND - 11;    // Flussbett
export const HWY = GROUND + 9;       // Fahrbahn des Stelzen-Highways
export const CMIN = 150, CMAX = 490; // Stadtfläche (flach)
export const CX = 320;
export const EDGE = 14;              // Felswand am Weltrand (Highway verschwindet darin)

// Straßenklassen (Hierarchie): halbe Breite, Spurmitten je Richtung, Mittelstreifen
export const CLS = {
  boulevard: { half: 10, lanes: [3.4, 6.7], median: 1.6, rank: 4 },
  avenue: { half: 7, lanes: [1.8, 5.2], rank: 3 },
  street: { half: 4.5, lanes: [2.2], rank: 2 },
  lane: { half: 3.5, lanes: [1.7], rank: 1 },
  country: { half: 4.5, lanes: [2.2], rank: 2 },
  ring: { half: 4.5, lanes: [2.6], rank: 3 },
};

// --- Rauschen ---
export function vnoise(x, z, seed) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash3(xi, seed, zi), b = hash3(xi + 1, seed, zi);
  const c = hash3(xi, seed, zi + 1), d = hash3(xi + 1, seed, zi + 1);
  const u = s(xf), v = s(zf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z) {
  return vnoise(x / 48, z / 48, 1) * 0.6 + vnoise(x / 20, z / 20, 2) * 0.3 + vnoise(x / 8, z / 8, 3) * 0.1;
}
export const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// --- Fluss: schmal im Norden, breites Becken in der Südstadt (große Hängebrücke) ---
export const basin = (z) => smooth(318, 362, z) * smooth(472, 428, z);
export function riverX(z) {
  return 300 + 12 * Math.sin(z * 0.011 + 0.4) + 5 * Math.sin(z * 0.037 + 1.1) + 10 * basin(z);
}
export function riverHalf(z) {
  return 10 + 33 * basin(z);
}
// Uferstraßen-Mitte (Kaimauer + Promenade + Straße)
export const QUAY_GAP = 9.5;
export function quayX(z, side) { return riverX(z) + side * (riverHalf(z) + QUAY_GAP); }

export function railZ(x) {
  return 88 + 9 * Math.sin(x * 0.011);
}

// --- Pfade (Straßen, Highway, Bahn) ---
// ctrl: [{x,z,y}], Catmull-Rom in xz, Höhe linear. Ergebnis: dichte Stützpunkte mit Tangente.
export function buildPath(ctrl, closed = false, step = 0.5) {
  const n = ctrl.length;
  const at = (i) => closed ? ctrl[(i + n) % n] : ctrl[Math.max(0, Math.min(n - 1, i))];
  const pts = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const len = Math.hypot(p2.x - p1.x, p2.z - p1.z);
    const k = Math.max(1, Math.ceil(len / step));
    const straight = p1.straight || ctrl.straight;
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      if (straight) pts.push({ x: lerp(p1.x, p2.x, t), z: lerp(p1.z, p2.z, t), y: lerp(p1.y ?? GROUND, p2.y ?? GROUND, t) });
      else pts.push({ x: cr(p0.x, p1.x, p2.x, p3.x), z: cr(p0.z, p1.z, p2.z, p3.z), y: lerp(p1.y ?? GROUND, p2.y ?? GROUND, t) });
    }
  }
  if (!closed) { const l = ctrl[n - 1]; pts.push({ x: l.x, z: l.z, y: l.y ?? GROUND }); }
  return finishPath(pts, closed);
}
// Tangenten, Normalen (n = rechte Seite in Fahrtrichtung) und Bogenlänge s
export function finishPath(pts, closed = false) {
  let s = 0;
  const L = pts.length;
  for (let i = 0; i < L; i++) {
    const pa = closed ? pts[(i - 1 + L) % L] : pts[Math.max(0, i - 1)];
    const pb = closed ? pts[(i + 1) % L] : pts[Math.min(L - 1, i + 1)];
    let tx = pb.x - pa.x, tz = pb.z - pa.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const p = pts[i];
    p.tx = tx; p.tz = tz; p.nx = -tz; p.nz = tx;
    if (i > 0) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    p.s = s;
  }
  return { pts, closed, len: s + (closed && L ? Math.hypot(pts[0].x - pts[L - 1].x, pts[0].z - pts[L - 1].z) : 0) };
}
// Punkt auf Pfad bei Bogenlänge s (linear interpoliert)
export function pathAt(path, s) {
  const pts = path.pts;
  let lo = 0, hi = pts.length - 1;
  if (s <= 0) return pts[0];
  if (s >= pts[hi].s) return pts[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s < s) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], t = (s - a.s) / Math.max(1e-6, b.s - a.s);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, tx: a.tx, tz: a.tz, nx: a.nx, nz: a.nz, s };
}
// Teilstück [s0, s1] eines Pfads als neuer Pfad (s beginnt bei 0)
export function slicePath(path, s0, s1) {
  const out = [];
  const a = pathAt(path, s0); out.push({ x: a.x, z: a.z, y: a.y });
  for (const p of path.pts) if (p.s > s0 + 0.2 && p.s < s1 - 0.2) out.push({ x: p.x, z: p.z, y: p.y });
  const b = pathAt(path, s1); out.push({ x: b.x, z: b.z, y: b.y });
  return finishPath(out, false);
}
