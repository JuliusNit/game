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

// Treppen einmal ausrechnen (auch im Worker): Höhe oben = Gehweg der Brücke an der Treppe
function plan(W) {
  if (W._rw) return W._rw;
  const zc = (RW.sz0 + RW.zq) / 2, V = 24;
  const out = [];
  for (const s of RW.stairs) {
    const R = W.roads.find((r) => r.spec.id === s.road);
    let bi = 0, bd = 1e9;
    for (let i = 0; i < R.n; i++) { const d = Math.abs(R.z[i] - zc) + Math.abs(R.x[i] - (s.xTop - s.dir * 8)); if (d < bd) { bd = d; bi = i; } }
    const y = R.y[bi], Yb = Math.round(G * V), Yt = Math.floor((y + 0.15 + 0.005) * V);
    const n = Math.max(1, Math.round((Yt - Yb) / RISE));
    // Abschnitte [u0, u1, Höhe in Voxeln] mit u = Abstand von der Brücke
    const seg = [[-CUT, TOP, Yt]], nose = [[TOP, Yt]];
    let u = TOP;
    for (let k = 1; k < n; k++) {
      const Y = Yb + Math.round((Yt - Yb) * (n - k) / n);
      if (k % FLIGHT === 0) { seg.push([u, u + LAND, Y]); u += LAND; nose.push([u, Y]); continue; }
      seg.push([u, u + RUN / V, Y]); u += RUN / V; nose.push([u, Y]);
    }
    nose.push([u, Yb]);
    out.push({ ...s, y, Yt, Yb, seg, nose, len: u });
  }
  return (W._rw = out);
}
const topAt = (S, u) => { for (const s of S.seg) if (u >= s[0] && u < s[1]) return s[2]; return -1; };
// Handlauf-Linie: durch die Stufenkanten, auf Podesten waagrecht
const lineAt = (S, u) => {
  const p = S.nose;
  if (u <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (u <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); }
  return p[p.length - 1][1];
};

export function riverwalkVox(C, W, U) {
  const V = C.V, x0 = C.x0, z0 = C.z0, x1 = x0 + C.n / V, z1 = z0 + C.n / V;
  if (x1 < RW.x0 - 1 || x0 > RW.x1 + 1 || z1 < RW.z0 || z0 > RW.zq + 1) return;
  const S = plan(W), Yg = Math.round(G * V), rh = Math.round(RAIL_H * V), bar = 2;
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
      const t = topAt(st, u);
      if (u < 0) {                                                  // Öffnung in der Brückenbrüstung, Austritt bündig
        C.add(k, U(st.y - 0.02), U(st.y + 1.4), 0);
        C.add(k, U(st.y - 0.3), t, MAT);
      } else C.add(k, Yg - 2, t, MAT);
      const wS = pz >= zW && pz < zW + RAIL_T, pS = pz >= zP && pz < zP + RAIL_T;
      if ((wS || pS) && u >= 0) {
        const line = Math.round(lineAt(st, u)), post = ((u % 1.2) + 1.2) % 1.2 < bar / V;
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
