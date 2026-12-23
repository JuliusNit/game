// Rennstrecke aus einer Navi-Route: geglättete Fahrbahn-Mitte im 1-m-Raster samt Breite links/rechts und darin
// eine Ideallinie (möglichst wenig Krümmung, Kurven werden außen–innen–außen gefahren).
// Alle Listen sind gleich lang; Index i = etwa Meter i. Die Gegner (gegner.js) fahren relativ zur Ideallinie:
// lat = Meter rechts davon, erlaubt sind −wl[i] … wr[i] (Bordstein bis Bordstein, Autobreite schon abgezogen).
import { trackLimits } from './rennbarriere.js';

const MARGIN = 1.35;   // halbe Autobreite + etwas Luft zum Bordstein
const WAND = 2.5;      // an Leitwänden, Geländern und Häusern mehr Luft (das Auto steht in der Kurve schräg)

export function buildLine(route, world) {
  // 1. gleichmäßig abtasten, Raster-Zacken der Navi glätten
  let p = resample(route.map((q) => ({ x: q.x, z: q.z, y: q.y ?? 14 })), 1);
  p = resample(smooth(p, 5), 1);
  const n = p.length, mid = [];
  let y = p[0].y;
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 3)], b = p[Math.min(n - 1, i + 3)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
    y = world.topAt(p[i].x, p[i].z, p[i].y + 0.6);
    mid.push({ x: p[i].x, z: p[i].z, y, dx, dz });
  }
  // 2. Fahrbahnbreite quer zur Fahrtrichtung (rechts = (−dz, dx)), ohne Mittelstreifen zu überspringen
  const reach = (m, sg) => {
    let e = 0, wand = false;
    for (let t = 0.5; t <= 10; t += 0.5) {
      const x = m.x - m.dz * t * sg, z = m.z + m.dx * t * sg;
      if (!world.isRoad(x, z, m.y + 0.3) || Math.abs(world.topAt(x, z, m.y + 0.5) - m.y) > 0.5) {
        for (const q of [0, 0.5, 1]) if (world.topAt(m.x - m.dz * (t + q) * sg, m.z + m.dx * (t + q) * sg, m.y + 0.5) > m.y + 0.6) wand = true;
        break;
      }
      e = t;
    }
    return e - (wand ? WAND : MARGIN);
  };
  const wl = [], wr = [];
  for (const m of mid) { wl.push(Math.max(0, reach(m, -1))); wr.push(Math.max(0, reach(m, 1))); }
  // Einmündungen machen die Fahrbahn kurz breiter: nur nutzen, was auch ein Stück davor/danach frei ist
  const wL = minWin(wl, 5), wR = minWin(wr, 5);
  // Absperrung (rennbarriere.js): die Ideallinie bleibt mit Luft innerhalb der Bande
  const { bl, br, al, ar } = trackLimits(mid, world);
  for (let i = 0; i < n; i++) { wL[i] = Math.min(wL[i], bl[i] - MARGIN); wR[i] = Math.min(wR[i], br[i] - MARGIN); }
  // 3. Ideallinie: Versatz o[i] so wählen, dass die Krümmung klein wird (Gradientenabstieg auf der zweiten Differenz)
  const o = new Float64Array(n), X = new Float64Array(n), Z = new Float64Array(n);
  for (const K of [12, 6]) {
    for (let it = 0; it < 500; it++) {
      for (let i = 0; i < n; i++) { X[i] = mid[i].x - mid[i].dz * o[i]; Z[i] = mid[i].z + mid[i].dx * o[i]; }
      for (let i = 2 * K; i < n - 2 * K; i++) {
        const gx = 6 * X[i] - 4 * (X[i - K] + X[i + K]) + X[i - 2 * K] + X[i + 2 * K];
        const gz = 6 * Z[i] - 4 * (Z[i - K] + Z[i + K]) + Z[i - 2 * K] + Z[i + 2 * K];
        const v = o[i] - 0.055 * (-gx * mid[i].dz + gz * mid[i].dx);
        o[i] = v < -wL[i] ? -wL[i] : v > wR[i] ? wR[i] : v;
      }
    }
    const s = smooth1(o, 3); for (let i = 0; i < n; i++) o[i] = Math.max(-wL[i], Math.min(wR[i], s[i]));
  }
  // 4. fertige Linie: Punkte, Richtung, Weg, Krümmung (+ = Rechtskurve), Platz nach links/rechts
  const pts = [], cum = [0], k = new Float64Array(n);
  for (let i = 0; i < n; i++) pts.push({ x: mid[i].x - mid[i].dz * o[i], z: mid[i].z + mid[i].dx * o[i], y: mid[i].y, wl: wL[i] + o[i], wr: wR[i] - o[i] });
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 3)], b = pts[Math.min(n - 1, i + 3)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    pts[i].dx = (b.x - a.x) / L; pts[i].dz = (b.z - a.z) / L;
  }
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 4)], b = pts[Math.min(n - 1, i + 4)];
    k[i] = Math.atan2(a.dz * -b.dx + a.dx * b.dz, a.dx * b.dx + a.dz * b.dz) / Math.max(1, cum[Math.min(n - 1, i + 4)] - cum[Math.max(0, i - 4)]);
  }
  return { mid, al, ar, pts, cum, k, total: cum[n - 1], turns: findTurns(k, cum) };
}

// Kurven: zusammenhängende Stücke mit Radius unter 45 m; ang = Richtungsänderung (+ rechts), R = kleinster Radius
function findTurns(k, cum) {
  const out = [];
  let t = null;
  for (let i = 0; i < k.length; i++) {
    const on = Math.abs(k[i]) > 1 / 45;
    if (t && (!on || Math.sign(k[i]) !== t.sg)) { if (Math.abs(t.ang) > 0.6) out.push(t); t = null; }
    if (on) { if (!t) t = { i0: i, sg: Math.sign(k[i]), ang: 0, R: 1e9 }; t.i1 = i; t.ang += k[i] * (i ? cum[i] - cum[i - 1] : 0); t.R = Math.min(t.R, 1 / Math.abs(k[i])); }
  }
  if (t && Math.abs(t.ang) > 0.6) out.push(t);
  return out;
}
// Kurventempo je Punkt für Querbeschleunigung a und Bremse b (m/s²), rückwärts mit Bremswegen
export function speedProfile(line, a, b = 7.5) {
  const n = line.pts.length, v = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = Math.abs(line.k[i]); v[i] = Math.min(75, Math.sqrt(a / Math.max(1e-4, k)) * (k > 1 / 14 ? 0.93 : 1)); }
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * b * (line.cum[i + 1] - line.cum[i])));
  return v;
}

function resample(p, step) {
  const out = [{ ...p[0] }];
  let need = step;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], L = Math.hypot(b.x - a.x, b.z - a.z);
    let s = need;
    for (; s <= L; s += step) { const t = s / L; out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t }); }
    need = s - L;
  }
  return out;
}
function smooth(p, r) {
  let q = p;
  for (let pass = 0; pass < 2; pass++) {
    const s = q;
    q = s.map((c, i) => { const w = Math.min(r, i, s.length - 1 - i); let x = 0, z = 0; for (let j = i - w; j <= i + w; j++) { x += s[j].x; z += s[j].z; } return { x: x / (2 * w + 1), z: z / (2 * w + 1), y: c.y }; });
  }
  return q;
}
function smooth1(a, r) { return Float64Array.from(a, (_, i) => { const w = Math.min(r, i, a.length - 1 - i); let s = 0; for (let j = i - w; j <= i + w; j++) s += a[j]; return s / (2 * w + 1); }); }
function minWin(a, r) { return a.map((_, i) => { let m = 1e9; for (let j = Math.max(0, i - r); j <= Math.min(a.length - 1, i + r); j++) m = Math.min(m, a[j]); return m; }); }
