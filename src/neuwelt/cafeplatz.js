// Café-Platz in der Oststadt (Julius, 2026-12-25): statt des orangen Eckhauses ein Platz mit Baum in der Mitte, Rundbank,
// Tischen und Stühlen; in der freien Seitenwand des rosa Hauses ein offenes, begehbares Café. Alles in 24 Voxeln/m.
// Teile auf dem Platz malt fussgaengerzone.js (TEIL), das Café im Haus cafeOps (über towerVox in hochhaus.js).
import { B } from '../blocks.js';
import { FONT } from '../pixelfont.js';
import { SIGN, CREAM, IRON, WHITE, ALU, STONE, NEONID } from './mittelhaus.js';

export const PLATZ = [804.6, 670.2, 819.4, 684.9];            // Grundstück [x0, z0, x1, z1]
export const HAUS_WEG = [811.6, 677.4], HAUS_CAFE = [798.7, 677.7];   // Mitte des entfernten und des Café-Hauses
export const inPlatz = (x, z, r = 0) => x > PLATZ[0] - r && x < PLATZ[2] + r && z > PLATZ[1] - r && z < PLATZ[3] + r;
const WOOD = 254;   // helles Holz wie in der Fußgängerzone (fussgaengerzone.js)
const MX = 812, MZ = 677.5, LIGHT = NEONID(CREAM), GRUEN = B.CONT_GREEN, GLAS = 94;
export const F0 = 4 / 24;   // Fußboden im Café (Oberkante über dem Boden)
export const inViereck = (q, x, z) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };

// ---------- Tisch mit vier Stühlen: u, w ab Tischmitte; g = besetzte Seiten (Bit 0 +u, 1 +w, 2 −u, 3 −w) bekommen eine Tasse ----------
export const SEITE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function tischOps(u, w, g, H, P, y = 0, stuehle = 15) {
  const d = Math.hypot(u, w); if (d > 1.05) return;
  if (d < 0.42) P(y + 0.71, y + 0.76, WHITE); if (d < 0.26) P(y, y + 0.06, IRON); if (d < Math.max(0.05, H)) P(y, y + 0.71, IRON);
  for (let k = 0; k < 4; k++) if (g >> k & 1) {
    const a = u - SEITE[k][0] * 0.27 - SEITE[k][1] * 0.1, b = w - SEITE[k][1] * 0.27 + SEITE[k][0] * 0.1, m = Math.max(Math.abs(a), Math.abs(b));
    if (m < 0.09) P(y + 0.76, y + 0.8, ALU); if (m < 0.05) P(y + 0.8, y + 0.88, SIGN[k === 1 ? 0 : 2]);
  }
  const quer = Math.abs(u) > Math.abs(w), k = quer ? (u > 0 ? 0 : 2) : (w > 0 ? 1 : 3); if (!(stuehle >> k & 1)) return;
  const s = Math.abs(quer ? w : u), v = Math.abs(quer ? u : w);
  if (s > 0.21 || v < 0.55 || v > 0.99) return;
  P(y + 0.42, y + 0.47, WOOD);
  if (s > 0.16 && (v < 0.6 || v > 0.93)) P(y, y + 0.42, IRON);
  if (v > 0.93) { if (s > 0.16) P(y + 0.47, y + 0.92, IRON); else { P(y + 0.6, y + 0.7, WOOD); P(y + 0.78, y + 0.9, WOOD); } }
}

// ---------- Platz ----------
// Tische rund um den Baum, nur vor der Café-Tür (Westen) frei; Schirme in den Ecken, g = besetzte Seiten
const TISCHE = [
  [812, 672.5, 0, 0b0101], [816.4, 672.9, 1, 0b0010], [817.2, 677.5, 0, 0b1010], [816.4, 682, 3, 0b0101],
  [812, 682.4, 0, 0b1101], [807.6, 682, 1, 0b0001], [807.6, 672.9, 3, 0b1010],
];
export const platzTeile = [
  ...TISCHE.map(([x, z, k, g]) => ({ t: 'tisch', x, z, r: 0, k, g, schirm: k > 0 })),
  { t: 'rondell', x: MX, z: MZ, r: 0 },
  { t: 'beet', x: 808.2, z: 684.45, r: 0, w: 4.2, d: 0.7 }, { t: 'beet', x: 815.6, z: 684.45, r: 0, w: 4.2, d: 0.7 },
  { t: 'beet', x: 818.95, z: 673.2, r: 1, w: 4.2, d: 0.7 }, { t: 'beet', x: 818.95, z: 681.2, r: 1, w: 4.2, d: 0.7 },
  { t: 'hecke', x: 805.5, z: 670.65, r: 0, w: 2.6, d: 0.75 },   // schließt die Lücke zum Hof
];
export const platzBaum = [MX, MZ];
export const platzLampen = [[818.5, 670.9, 5], [805.4, 684.1, 1]];   // [x, z, Drehung in Achteln], Ausleger zur Mitte
export function platzBelag(x, z) {
  const d = Math.hypot(x - MX, z - MZ), e = Math.min(x - PLATZ[0], PLATZ[2] - x, z - PLATZ[1], PLATZ[3] - z);
  if (e < 0) return -1;
  if (e < 0.3 || (d > 3.1 && d < 3.35)) return B.COBBLE;
  return d < 3.1 ? B.SANDSTONE : B.PLAZA;
}

// ---------- Café im rosa Haus ----------
// v = Tiefe ab der Wand nach innen, s = entlang der Wand; Raum s0..s1 × 0..D
const D = 5.8, RH = 3.2, WD = 0.3, SO = 2.76;                 // Raumtiefe, Raumhöhe, Wandstärke, Sturzhöhe
const TH = { v0: 3.45, v1: 4.1 };                             // Theke
const INNEN = [[1.6, 1.75, 0b0101, 5], [8.4, 1.75, 0b0001, 5], [8.6, 4.3, 0b0101, 5]];   // Tische [s ab s0, v, besetzt, Stühle]
export function planCafe(T) {
  let ei = -1; T.E.forEach((e, i) => { if (e.nx < -0.9) ei = i; });   // Wand nach Osten zum Platz
  const e = T.E[ei], s0 = e.L / 2 - 5, s1 = e.L / 2 + 5, sm = e.L / 2;
  const at = (s, v) => [e.px + e.tx * s + e.nx * v, e.pz + e.tz * s + e.nz * v], quad = (a, b, c, d) => [at(a, c), at(b, c), at(b, d), at(a, d)];
  const S = { y: T.yb, px: e.px, pz: e.pz, tx: e.tx, tz: e.tz, nx: e.nx, nz: e.nz, L: e.L, s0, s1, wall: T.wall, frei: [], fest: [], leute: [] };
  // Kollision: Raum und Tür frei, danach Theke und Tische fest
  S.frei.push(quad(s0, s1, WD + 0.1, D), quad(sm - 1, sm + 1, -0.3, WD + 0.4));
  S.fest.push([quad(s0 + 0.9, s1 - 3.1, TH.v0, TH.v1), 1.2], [quad(s0, s1, D - 0.5, D), 30]);
  for (const [a, v] of INNEN) { const p = at(s0 + a, v); S.fest.push([Array.from({ length: 12 }, (_, i) => [p[0] + Math.cos(i * Math.PI / 6) * 0.8, p[1] + Math.sin(i * Math.PI / 6) * 0.8]), 1.2]); }
  // Leute: { x, z, y (über Boden), rot (Blick), sitz }
  const blick = (dx, dz) => Math.atan2(dx, dz), yb = T.yb;
  for (const [x, z, , g] of TISCHE) SEITE.forEach(([a, b], k) => { if (g >> k & 1) S.leute.push({ x: x + a * 0.76, z: z + b * 0.76, y: yb + 0.125, rot: blick(-a, -b), sitz: 1 }); });
  for (const [a, v, g] of INNEN) SEITE.forEach(([q, w], k) => { if (g >> k & 1) { const [x, z] = at(s0 + a + q * 0.76, v + w * 0.76); S.leute.push({ x, z, y: yb + F0, rot: blick(-(e.tx * q + e.nx * w), -(e.tz * q + e.nz * w)), sitz: 1 }); } });
  { const [x, z] = at(sm - 0.9, 4.65); S.leute.push({ x, z, y: yb + F0, rot: blick(-e.nx, -e.nz), rolle: 'barista' }); }
  { const [x, z] = at(sm - 0.2, 3.0); S.leute.push({ x, z, y: yb + F0, rot: blick(e.nx, e.nz), rolle: 'kunde' }); }
  { const [x, z] = at(sm - 2.6, 3.0); S.leute.push({ x, z, y: yb + F0, rot: blick(e.nx, e.nz), rolle: 'kunde' }); }
  return S;
}
let H = 1 / 48, GT = 1 / 12;
export function cafeLOD(V) { H = 0.5 / V; GT = Math.max(1 / 12, 1.01 / V); }
export function cafeOps(S, x, z, P) {
  const dx = x - S.px, dz = z - S.pz, v = dx * S.nx + dz * S.nz, s = dx * S.tx + dz * S.tz, sm = S.L / 2;
  if (s < 0 || s > S.L || v < -1.45 || v > D + 0.2) return;
  const a = Math.abs(s - sm);
  if (v < 0) {   // vor der Wand
    const ov = -v;
    P(0, 3.74, 0);                                                                   // Fensterbänke des Hauses im Erdgeschoss weg
    if (a < 5.3 && ov <= 0.09) { P(SO, 3.72, GRUEN); P(SO, SO + 0.05, WOOD); P(3.67, 3.72, WOOD); }   // Ladenblende
    if (a < 5.1 && ov > 0.04 && ov < 1.3) {                                          // Markise
      const y = SO + 0.02 - (ov - 0.04) * 0.36, m = Math.floor((s - sm + 6) / 0.3) % 2 ? CREAM : GRUEN;
      P(y - 0.07, y, m); if (ov > 1.22) P(y - 0.24, y, m);
    }
    const p = 1 / 12, b = 23 * p, t = s - sm + b / 2;                                // Leuchtschrift CAFE
    if (ov > 0.09 && ov < 0.18 && t >= 0 && t < b) { const c = Math.floor(t / p), g = FONT['CAFE'[Math.floor(c / 6)]]; if (g && c % 6 < 5) for (let r = 0; r < 7; r++) if (g[r][c % 6] === '1') P(2.93 + (6 - r) * p, 2.93 + (7 - r) * p, LIGHT); }
    if (ov < 0.22 && a > 1.2 && a < 4.85) P(0.98, 1.04, WOOD);                       // Fensterbrett außen
    return;
  }
  const innen = s > S.s0 && s < S.s1;
  if (v < WD) {   // Wand mit Tür und zwei großen offenen Fenstern
    P(0, 3.9, S.wall); P(0, 0.35, STONE);
    if (a < 5) P(0, SO, GRUEN); if (a < 5) P(0, 0.3, STONE);
    if (a < 1) { P(0, F0, WOOD); P(F0, 2.55, a > 0.92 ? WOOD : 0); P(2.47, 2.55, WOOD); }
    else if (a > 1.25 && a < 4.8) {
      const rahmen = a < 1.33 || a > 4.72 || Math.abs(a - 3.025) < Math.max(0.04, H);
      P(0.98, 2.55, rahmen ? WOOD : 0); P(0.98, 1.04, WOOD); P(2.47, 2.55, WOOD);
    }
    return;
  }
  if (!innen || v > D) { if (s > S.s0 - 0.15 && s < S.s1 + 0.15) P(0, RH + 0.12, v > D ? GRUEN : CREAM); return; }
  P(0, RH, 0); P(0, F0, WOOD); P(RH, RH + 0.12, WHITE);
  const f = s - S.s0, W = S.s1 - S.s0, y = F0;
  if (f < GT || W - f < GT) { P(y, 1.1, WOOD); P(1.1, RH, CREAM); }                    // Holzverkleidung unten
  if (v > 0.9 && v < 3.2 && Math.abs((v - 0.9) % 1.8 - 0.9) < 0.25 && f % 2.5 > 0.5 && f % 2.5 < 2) P(RH - 0.05, RH, LIGHT);
  // Theke mit Kuchenvitrine und Kasse
  if (v > TH.v0 && v < TH.v1 && f > 0.9 && f < W - 3.1) {
    const vor = v < TH.v0 + 0.08;
    P(y, 1.12, vor && Math.floor(f / 0.25) % 2 ? GRUEN : WOOD); P(1.12, 1.18, WHITE);
    if (f > 1.1 && f < 2.9 && v < TH.v1 - 0.1) {
      const r = f < 1.1 + GT || f > 2.9 - GT || v < TH.v0 + GT || v > TH.v1 - 0.1 - GT;
      P(1.18, 1.62, r ? GLAS : 0); P(1.62, 1.66, ALU); if (!r) { P(1.38, 1.4, ALU); const n = Math.floor(f / 0.22), q = Math.abs(f / 0.22 - n - 0.5); if (q < 0.34) { P(1.18, 1.27, [WOOD, SIGN[1], SIGN[5]][n % 3]); P(1.4, 1.48, [SIGN[3], WOOD, CREAM][n % 3]); } }
    }
    if (f > 5.9 && f < 6.3 && v > TH.v0 + 0.2 && v < TH.v0 + 0.5) P(1.18, 1.4, IRON);
  }
  // Rückwand: Unterschrank, Kaffeemaschine, Borde mit Bechern und Flaschen, Tafel
  if (v > D - GT) { P(y, RH, CREAM); P(1.1, 2.3, LIGHT); }   // hinter den Borden hinterleuchtet
  if (v > D - 0.5 && f > 0.5 && f < W - 2.6) {
    P(y, 1.02, Math.abs(f / 0.8 - Math.round(f / 0.8)) < 0.04 ? IRON : WOOD); P(1.02, 1.07, WHITE);
    if (f > 2.6 && f < 3.6 && v < D - 0.05) { P(1.07, 1.5, ALU); if (v < D - 0.34) P(1.14, 1.36, f % 0.34 < 0.1 ? IRON : 0); P(1.5, 1.54, IRON); if (Math.floor(f / 0.12) % 2) P(1.54, 1.62, WHITE); }
    if (v > D - 0.28 && (f < 2.4 || f > 3.8)) for (const [yb, k] of [[1.5, 0], [1.95, 3]]) {
      P(yb, yb + 0.05, WOOD); const n = Math.floor(f / 0.14);
      if (n % 2 && v < D - 0.1) P(yb + 0.05, yb + 0.15 + ((n * 7 + k) % 5) * 0.035, [CREAM, SIGN[0], SIGN[1], SIGN[2], SIGN[4]][(n * 3 + k) % 5]);
    }
  }
  if (v > D - 0.1 && f > 3 && f < 6) { P(2.35, 3.0, IRON); if (f > 3.1 && f < 5.9) for (let k = 0; k < 4; k++) if ((f + k * 0.37) % 0.9 < 0.6) P(2.44 + k * 0.13, 2.49 + k * 0.13, CREAM); }
  // Hängelampen über der Theke
  for (const l of [1.8, 3.9, 6]) { const d = Math.hypot(f - l, v - 3.75); if (d < Math.max(0.03, H)) P(2.5, RH, IRON); if (d < 0.16) P(2.3, 2.38, LIGHT); if (d < 0.2 && d > 0.05) P(2.38, 2.5, IRON); }
  for (const [ts, tv, g, st] of INNEN) tischOps(f - ts, v - tv, g, H, P, y, st);
}
