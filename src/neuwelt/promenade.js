// Flusspromenade am Nordufer zwischen Brücke 11 und Brücke 5 (Julius, 2026-12-11).
// Der ebene Boden und die Kaimauer kommen aus dem Gelände (welt.js terrain); hier entstehen in 24 Voxeln/m
// die beiden Treppen an der Kaikante hoch auf die Brücken (mit Podesten und Geländer), die Öffnung in der
// Brückenbrüstung oben an der Treppe und das Geländer entlang der Kaikante.
import { B } from '../blocks.js';
import * as L from './layout.js';

const RW = L.RIVERWALK, G = L.G;
const RISE = 4, RUN = 8;          // Stufe: 4 Voxel hoch (1/6 m), 8 Voxel tief (1/3 m)
const FLIGHT = 16, LAND = 1.5, TOP = 1.5, CUT = 0.6;   // Stufen je Lauf, Podest- und Austrittslänge, Brüstungs-Öffnung
const RAIL_T = 0.125, RAIL_H = 0.95;
const MAT = B.QUAY, IRON = B.STEEL;

// Treppen einmal ausrechnen (auch im Worker). Die Treppe nimmt die ganze Promenadenbreite ein (Julius, 2026-12-12).
// Die Brücke steigt quer dazu um ~1 m an, darum ist die Höhe oben je Reihe z der Brücken-Gehweg an dieser Stelle;
// die Stufenkanten liegen in allen Reihen gleich, die Stufenhöhe wird je Reihe gleichmäßig verteilt.
function plan(W) {
  if (W._rw) return W._rw;
  const V = 24, out = [];
  for (const s of RW.stairs) {
    const R = W.roads.find((r) => r.spec.id === s.road), xb = s.xTop - s.dir * 8;
    let xr = 0, bd = 1e9;
    for (let i = 0; i < R.n; i++) { const d = Math.abs(R.z[i] - (RW.sz0 + RW.zq) / 2) + Math.abs(R.x[i] - xb); if (d < bd) { bd = d; xr = R.x[i]; } }
    const pts = [];
    for (let i = 0; i < R.n; i++) if (Math.abs(R.x[i] - xr) < 0.5 && R.z[i] > RW.sz0 - 3 && R.z[i] < RW.zq + 3) pts.push([R.z[i], R.y[i]]);
    pts.sort((a, b) => a[0] - b[0]);
    const yAt = (z) => {
      if (z <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }
      return pts[pts.length - 1][1];
    };
    const Yb = Math.round(G * V), YtAt = (z) => Math.floor((yAt(z) + 0.15 + 0.005) * V);
    const Yt = Math.max(YtAt(RW.sz0), YtAt(RW.zq)), n = Math.max(1, Math.round((Yt - Yb) / RISE));
    // Abschnitte [u0, u1, Anteil der Höhe 0..1] mit u = Abstand von der Brücke
    const seg = [[-CUT, TOP, 1]], nose = [[TOP, 1]];
    let u = TOP;
    for (let k = 1; k < n; k++) {
      const f = (n - k) / n;
      if (k % FLIGHT === 0) { seg.push([u, u + LAND, f]); u += LAND; nose.push([u, f]); continue; }
      seg.push([u, u + RUN / V, f]); u += RUN / V; nose.push([u, f]);
    }
    nose.push([u, 0]);
    out.push({ ...s, yAt, YtAt, Yb, seg, nose, len: u });
  }
  return (W._rw = out);
}
const topAt = (S, u, z) => { for (const s of S.seg) if (u >= s[0] && u < s[1]) return S.Yb + Math.round((S.YtAt(z) - S.Yb) * s[2]); return -1; };
// Handlauf-Linie: durch die Stufenkanten, auf Podesten waagrecht
const lineAt = (S, u, z) => {
  const p = S.nose;
  let f = p[p.length - 1][1];
  if (u <= p[0][0]) f = p[0][1];
  else for (let i = 1; i < p.length; i++) if (u <= p[i][0]) { const a = p[i - 1], b = p[i]; f = a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); break; }
  return S.Yb + (S.YtAt(z) - S.Yb) * f;
};

// Begehbare Oberfläche der Treppen (Julius, 2026-12-23): Stufenhöhe in Metern an (x, z), sonst null.
// rail = im Streifen des Geländers (Wasser- und Promenadenseite)
export function riverwalkStep(W, x, z) {
  if (z < RW.sz0 || z >= RW.zq || x < RW.x0 - 1 || x > RW.x1 + 1) return null;
  for (const s of plan(W)) {
    const u = (x - s.xTop) * s.dir;
    if (u < -CUT || u >= s.len) continue;
    return { y: topAt(s, u, z) / 24, u, rail: u >= 0 && (z < RW.sz0 + 0.25 || z > RW.zq - 0.45) };
  }
  return null;
}
export const riverwalkTops = (W) => plan(W).map((s) => ({ x: s.xTop, dir: s.dir, len: s.len, z0: RW.sz0, z1: RW.zq }));

export function riverwalkVox(C, W, U) {
  const V = C.V, x0 = C.x0, z0 = C.z0, x1 = x0 + C.n / V, z1 = z0 + C.n / V;
  if (x1 < RW.x0 - 1 || x0 > RW.x1 + 1 || z1 < RW.z0 || z0 > RW.zq + 1) return;
  // plan() rechnet in 24 Voxeln/m; in Fern-Chunks (8/m, 4/m) auf deren Auflösung umrechnen, sonst stehen die Treppen als Türme da
  const S = plan(W), f = V / 24, Yg = Math.round(G * V), rh = Math.round(RAIL_H * V), bar = Math.max(1, Math.round(2 * f));
  const zW = RW.zq - RAIL_T - 0.08, zP = RW.sz0;   // Geländer-Streifen: Wasserseite, Promenadenseite der Treppe
  const rail = (k, base, line, post) => {
    if (post) { C.add(k, base, line + rh, IRON); return; }
    C.add(k, line + rh - bar, line + rh, IRON);                    // Handlauf
    C.add(k, line + Math.round(rh / 2) - 1, line + Math.round(rh / 2) + 1, IRON);   // Knieleiste
  };
  C.scan([[RW.x0 - CUT - 0.1, RW.z0], [RW.x1 + CUT + 0.1, RW.z0], [RW.x1 + CUT + 0.1, RW.zq], [RW.x0 - CUT - 0.1, RW.zq]], (k, px, pz) => {
    let st = null, u = 0;
    for (const s of S) { const uu = (px - s.xTop) * s.dir; if (uu >= -CUT && uu < s.len) { st = s; u = uu; } }
    const inStair = st && pz >= RW.sz0;
    if (inStair) {
      const t = Math.round(topAt(st, u, pz) * f), y = st.yAt(pz);
      if (u < 0) {                                                  // Öffnung in der Brückenbrüstung, Austritt bündig
        C.add(k, U(y - 0.02), U(y + 1.4), 0);
        C.add(k, U(y - 0.3), t, MAT);
      } else C.add(k, Yg - 2, t, MAT);
      const wS = pz >= zW && pz < zW + RAIL_T, pS = pz >= zP && pz < zP + RAIL_T;
      if ((wS || pS) && u >= 0) {
        const line = Math.round(lineAt(st, u, pz) * f), post = ((u % 1.2) + 1.2) % 1.2 < bar / V;
        rail(k, t, Math.max(line, t), post || u < bar / V);
      }
      return;
    }
    if (px < RW.x0 || px >= RW.x1) return;
    // Kaikante: Geländer auf der ganzen Länge; an den Enden zur tieferen Böschung unter den Brücken ebenso
    const post = (a) => ((a % 1.6) + 1.6) % 1.6 < bar / V;
    if (pz >= zW && pz < zW + RAIL_T) rail(k, Yg, Yg, post(px - RW.x0));
    else if (pz > 443 && pz < RW.sz0 && ((px >= RW.x0 + 0.08 && px < RW.x0 + 0.08 + RAIL_T) || (px >= RW.x1 - 0.58 - RAIL_T && px < RW.x1 - 0.58))) rail(k, Yg, Yg, post(pz));
  });
}

// Laternen an der Kaikante alle 18 m (nicht auf den Treppen)
export function riverwalkLamps(W) {
  const S = plan(W);
  for (let x = RW.x0 + 30; x < RW.x1 - 25; x += 18) {
    if (S.some((s) => { const u = (x - s.xTop) * s.dir; return u > -2 && u < s.len + 2; })) continue;
    W.lamps.push({ x, z: RW.zq - 0.7, y: G, rot: Math.PI / 2 });
  }
}
