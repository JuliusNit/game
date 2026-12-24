// Mazda MX-5 NA mit Hardtop nach Fotos (Julius, 2026-12-24): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 3,97 Bug.
// Seitenlinie aus dem Seitenfoto gemessen (Radmitten als Maßstab). Karosserie, Leuchten und Fugen 24 Voxel/m, Leuchte im Klappscheinwerfer 32, Antenne 48.
import { inPoly, segD, formTools, lampLayers, seamTools, popLids, pocketTool, closeSheet } from './formTools.js';

const V = 1 / 24, DOME = 0.18;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
// Klappscheinwerfer: Deckel zwischen Haube und Kotflügel, vordere Kante auf der Nasenfuge (z auf dem Raster ab −0,34)
const POP = { c0: 8, c1: 15, z0: 90 * V - 0.34, z1: 98 * V - 0.34, ang: 0.8 };
const inPop = (c, z) => c >= POP.c0 && c <= POP.c1 && z > POP.z0 && z < POP.z1;

export const MX5 = {
  form: 'mx5', popup: true, fugeWand: true, vox24: true, archTight: true, wellArc: true, noFall: true, name: 'Mazda MX-5', L: 3.97, W: 1.675, rOH: 0.86, belt: 0.69, deck: 0.74, hoodF: 0.46, cab: [0.8, 1.25, 1.95, 2.52], roof: 1.115, rc: 0.45,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.42, x1: 0.76, top: 0.4583, bot: 0.375 }, rim: 'daisy', tips: 'single', tipSet: [[[0.54, 0.062]], [-1]], tipY: 0.09, tipZ: 0.1, tipEnd: 0.4, spoiler: 'form', bay: 'front', lens: 0xd2dade, tailLens: 0x4a1215, glass: 0x27323a, seat: 0x2a2725,
  archTrim: 0, rbot: 0.06, sill: 0.02, round: 0.11, crown: 0.045, cornerBoost: 0.1, dome: DOME, rcF: 0.62, roofCrown: 0.05, endR: 0.1, endRr: 0.1, hoodNose: 0.127, frontRecess: true,
  plan: [[0, 0.83], [0.86, 0.8375], [1.4, 0.83], [1.9, 0.82], [2.5, 0.822], [3.1, 0.835], [3.97, 0.825]],
  sect: [[0, 0.06], [0.124, 0.045], [0.126, 0.012], [0.22, 0], [0.4, 0], [0.5, 0.012], [0.6, 0.035], [0.68, 0.07], [0.78, 0.11]],
  cabProf: [[0, 0.89], [0.3, 0.83], [0.6, 0.76], [0.8, 0.69], [0.9, 0.62], [0.97, 0.52], [1, 0.4]],
  noseIn: [[0, 0.26], [0.0417, 0.2], [0.0833, 0.15], [0.125, 0.11], [0.1667, 0.08], [0.25, 0.04], [0.333, 0.04], [0.334, 0.075], [0.4167, 0.105], [0.46, 0.15], [0.5, 0.24], [0.56, 0.45]],
  // Heck endet unten auf Höhe der Schürze, darunter schaut der Endtopf hervor; mit Heck-Bodykit gerade (tailKit)
  tailIn: [[0, 0.6], [0.0833, 0.6], [0.0834, 0.1], [0.125, 0.08], [0.2, 0.05], [0.29, 0.03], [0.4167, 0.03], [0.4168, 0.08], [0.5, 0.1], [0.6, 0.125], [0.66, 0.17], [0.7, 0.24], [0.74, 0.36]],
  tailKit: [[0, 0.13], [0.0833, 0.1], [0.125, 0.08], [0.2, 0.05], [0.29, 0.03], [0.4167, 0.03], [0.4168, 0.08], [0.5, 0.1], [0.6, 0.125], [0.66, 0.17], [0.7, 0.24], [0.74, 0.36]],
  lid: [[0, 0.54], [0.8, 0.54], [2.5, 0.62], [3.0, 0.57], [3.4, 0.326], [3.97, 0.326]],
  topProf: [[0, 0.66], [0.09, 0.7], [0.34, 0.73], [0.77, 0.75], [1.0, 0.742], [1.4, 0.705], [1.9, 0.685], [2.5, 0.7], [2.74, 0.69], [2.94, 0.677], [3.14, 0.652], [3.34, 0.618], [3.52, 0.57], [3.67, 0.52], [3.75, 0.488], [3.88, 0.425], [3.97, 0.34]],
  roofProf: [[0.8, 0.752], [0.9, 0.84], [1.0, 0.92], [1.1, 0.99], [1.2, 1.045], [1.35, 1.09], [1.55, 1.112], [1.75, 1.113], [1.9, 1.092], [2.02, 1.045], [2.2, 0.92], [2.4, 0.785], [2.52, 0.7]],
  wandW: 0.6, strutLow: 0.06, lampCell: (ax, y, z) => ax > 10 * V && ax < 18 * V && y > 9 * V && y < 11 * V && z > 3.55,
  tailC: [0.55, 0.54], mufZ: 0.3,
};

// Seitenscheibe mit schräger, runder Hinterkante; vorn das Dreiecksfenster hinter einem schwarzen Steg, [z, y]
const DLO = [[2.3, 0.71], [2.03, 0.9], [1.9, 0.99], [1.75, 1.035], [1.5, 1.03], [1.36, 0.985], [1.27, 0.88], [1.23, 0.71]];
const PILLAR = [[2.34, 0.68], [2.1, 0.9], [1.94, 1.02]];   // A-Säule in Wagenfarbe
function cabin(C, { ax, y, z, hwc, eT, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.13 && segD(PILLAR, z, y) < 0.05) return upper;
  if (ax > hwc - 0.1 && inPoly(DLO, z, y)) return Math.abs(z - 1.95) < V / 2 ? C.TRIM : C.GLASS;
  if (z + k > 2.02) return ax < hwc - 0.05 ? (y < top + 0.03 ? C.TRIM : C.GLASS) : upper;
  const zr = z - k * 0.45;                                                                         // Heckscheibe des Hardtops, Ecken rund
  if (zr < 1.18 && Math.hypot(Math.max(0, ax - 0.43), Math.max(0, zr - 1.07, 0.96 - zr)) < 0.1) return C.GLASS;
  return eT || y > 1.04 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, KFe, st, sideKit, upper, plain } = K, T = formTools(K), { mapF, mapB, back } = T;
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6;
  const lamp = lampLayers(K, V), pocket = pocketTool(K, T);
  // Kotflügel: Säulen ohne Blech zwischen zwei Blechsäulen links und rechts (bis 4 Voxel breit) schließen
  const oben = (ix, iz) => { let q = GY - 1; while (q > 0 && !reg[I(ix, q, iz)]) q--; return Y(q) > 0.45 ? q : 0; };
  for (let iz = 1; iz < GZ - 1; iz++) { const t = Array.from({ length: GX }, (_, ix) => oben(ix, iz)); for (let ix = 1; ix < GX - 1; ix++) { if (t[ix]) continue;
    let l = 0, h = 0; for (let k = 1; k <= 4; k++) { l ||= t[ix - k] || 0; h ||= t[ix + k] || 0; } if (l && h) reg[I(ix, Math.min(l, h), iz)] = 1; } }
  // … und Stufen im dünnen Blech bis zur tieferen Nachbarsäule hinunter schließen
  { const t = new Int16Array(GX * GZ); for (let iz = 0; iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) t[ix + GX * iz] = oben(ix, iz);
    for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const h = t[ix + GX * iz]; if (!h) continue; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = t[ix + a + GX * (iz + c)]; if (n && h - n < 6) for (let q = n + 1; q < h; q++) if (!reg[I(ix, q, iz)]) reg[I(ix, q, iz)] = 1; } } }
  closeSheet(K, 12.5 * V, 2.55, 3.74, 0.42);

  // --- Front: das „Lächeln“, 5 Voxel tief, hinten der Kühler mit Lamellen ---
  if (!KF) pocket(mapF, (c, j) => (j >= 3 && j <= 6 && c <= [6, 8, 8, 7][j - 3] ? [c % 2 ? C.IC : C.HUB, 5] : null));
  // Standlicht/Blinker: Klarglas, dahinter Hohlraum mit oranger Birne in der Mitte vor dem Chromreflektor
  lamp(9, 10, (c, z) => z > 3.6 && c >= 10 && c <= 17, 3, (l, c) => (l === 0 ? C.LENS : c >= 12 && c <= 15 ? C.BLINK : l === 1 && c > 10 && c < 17 ? 0 : C.CHROME));
  // Seitenleuchten: oranges Glas vor Leuchtkörper, vorn und hinten im Stoßfänger, dazu der Blinker hinter dem Vorderrad
  if (!KF) lamp(6, 6, (c, z) => c > 14 && z > 3.52 && z < 3.65, 2, (l) => (l ? C.BLINK : C.BLENS));
  if (!KR) lamp(8, 8, (c, z) => c > 14 && z > 0.32 && z < 0.45, 2, (l) => (l ? C.BLINK : C.BLENS));
  lamp(11, 11, (c, z) => c > 16 && Math.abs(z - (70.5 * V - 0.34)) < V / 2, 2, (l, c, j, z) => (Math.abs(z - (70.5 * V - 0.34)) > V / 2 ? upper : l ? C.BLINK : C.BLENS));

  // --- Heck: ovale Rauchglas-Leuchten, innen rund Rückfahrlicht (weiß), Bremslicht (rot), Blinker (orange) ---
  lamp(11, 14, (c, z, j) => z < 0.24 && c >= 9 && !((c === 9 || z > 0.19) && (j === 11 || j === 14)), 3, (l, c, j) => {
    if (l === 0) return C.TLENS;
    const id = c >= 10 && c <= 11 && j >= 12 && j <= 13 ? C.REVERSE : c >= 12 && c <= 13 && j <= 13 ? C.TAIL : c >= 14 && c <= 15 && j >= 12 && j <= 13 ? C.BLINK : 0;
    return id || (l === 1 ? 0 : C.TAIL2); });
  // Mulde zwischen den Leuchten, darin das Kennzeichen
  pocket(mapB, (c, j, x) => (c <= 8 && j >= 11 && j <= 13 ? [c > 5 ? 0 : j === 12 && c < 5 && '1101101011'[4 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 1] : null), upper);
  if (!KR) {
    pocket(mapB, (c, j) => (j <= 2 && c <= 15 ? [C.TRIM, 2] : null), C.TRIM);                        // schwarze Schürze, unten zurückgesetzt
    if (full) for (const x of [1.5 * V, 2.5 * V]) for (const y of [1.5 * V, 2.5 * V]) {               // Nebelschlussleuchte hängt links der Mitte unter dem Stoßfänger
      const ix = T.cellX(x), iy = T.cellY(y), f = back(ix, iy) < 0 ? -1 : (() => { let q = 0; while (!reg[I(ix, iy, q)]) q++; return q; })(); if (f < 2) continue;
      reg[I(ix, iy, f - 1)] = 100 + C.TAIL; reg[I(ix, iy, f - 2)] = 100 + C.TLENS; }
  }
  // Schwarzes, zurückgesetztes Schwellerband zwischen den Rädern, an den Radläufen genauso weit innen wie unter der Tür
  if (!sideKit && !plain) { const serie = !(st.flare || KFe || st.boltOn); for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.1 || z > 2.9) continue;
    for (let iy = 0; J(iy) <= 2; iy++) for (let ix = 0; ix < GX; ix++) { const i = I(ix, iy, iz), ax = Math.abs(X(ix)); if (ax > 0.6 && reg[i] === 1) reg[i] = serie && ax > 0.79 ? 0 : 100 + C.TRIM; }
    if (serie) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) > 0.79) for (let iy = 1; J(iy) <= 3; iy++) if (reg[I(ix, iy, iz)] === 1 && !reg[I(ix, iy + 1, iz)]) reg[I(ix, iy, iz)] = 0; } }   // kein einzelner Zacken unten am Radlauf
  // Löcher im Kotflügel: Zellen, die von der Seite tiefer liegen als alle vier Nachbarn, bis zu deren Tiefe schließen
  if (!plain) for (const s of [1, -1]) for (let pass = 0; pass < 2; pass++) { const D = (iy, iz) => { let ix = s > 0 ? GX - 1 : 0, n = 0; while (n < GX / 2 && !reg[I(ix, iy, iz)]) { ix -= s; n++; } return n; };
    for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); if (z > 3.75 || z < 0.3) continue; for (let iy = 4; J(iy) < 15; iy++) {
      const d = D(iy, iz), m = Math.max(D(iy + 1, iz), D(iy - 1, iz), D(iy, iz + 1), D(iy, iz - 1)); if (d - m < 1 || d - m > 12) continue;
      for (let n = m; n < d; n++) reg[I(s > 0 ? GX - 1 - n : n, iy, iz)] = 1; } } }
}

// Runder Spiegel auf kurzem Fuß in Wagenfarbe
function mirror({ put, r, upper, C }) {
  const both = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let y = 0.7; y < 0.9; y += r / 2) for (let x = 0.78; x < 1.0; x += r / 2) for (let z = 2.035; z < 2.16; z += r / 2) {
    const i = Math.floor((z - 2.035) / r), e = Math.hypot((x - 0.9) / 0.1, (y - 0.8125) / 0.08); if (e < [1, 1, 0.72][i]) both(x, y, z, !i && e < 0.6 ? C.CHROME : upper); }
  for (let x = 0.68; x < 0.88; x += r / 2) both(x, 0.73, 2.1, upper);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), Türgriffe in ihrer Mulde, Klappscheinwerfer, Antenne
function grooves(K) {
  const { g, reg, X, Y, Zp, I, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, sideKit, upper, fein } = K;
  const { zc, yc, groove, walls, outer, topOf, rim, arm } = seamTools(K, (x, z) => inPop(col(x), z));
  const full = Math.abs(r - V) < 1e-6, dF = zc(2.52), lo = yc(sideKit ? 0.24 : 0.15);
  const LINES = [[[dF, 0.8], [dF, lo], [1.5, lo], [1.42, 0.4], [1.36, 0.6], [1.34, 0.8]],                          // Tür
    ...(KR ? [] : [[[0.05, yc(0.44)], [0.52, yc(0.44)]], [[zc(0.5), yc(0.44)], [zc(0.46), 0.08]]]),   // Stoßstange und Kotflügelecke hinten
    ...(KF ? [] : [[[3.45, yc(0.35)], [3.9, yc(0.35)]]])];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.8; iy++) { const y = Y(iy), z = Zp(iz);
    const ix = outer(iy, iz, s); if (ix < 0 || Math.abs(X(ix)) < 0.5) continue;
    if (full && col(y) === 14 && z > 1.45 && z < 1.58 && reg[I(ix, iy, iz)] === 1) { g.set(ix, iy, iz, 0); g.set(ix - s, iy, iz, C.CHROME); continue; }   // Türgriff
    const L = LINES.findIndex((P) => segD(P, z, y) < r * 0.5); if (L >= 0) groove(ix, iy, iz, [-s, 0, 0], L ? C.PAINT2 : C.GAP); }
  // Stoßstangenfugen quer über Bug und Heck, Kante des Kofferraumdeckels zwischen den Leuchten
  const face = (row, x1, s, x0 = 0) => { for (let iy = 0; iy < GY; iy++) if (col(Y(iy)) === row && Math.abs(Y(iy) - yc((row + 0.5) * V)) < 1e-6) for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)); if (ax > x1 || ax < x0) continue;
    let iz = s > 0 ? GZ - 1 : 0; while (iz > 0 - (s < 0) && iz < GZ && !g.get(ix, iy, iz)) iz -= s; if (iz > 0 && iz < GZ) groove(ix, iy, iz, [0, 0, -s], C.PAINT2); } };
  if (!KF) face(8, 0.8, 1);
  if (!KR) face(10, 0.8, -1);
  face(15, 0.56, -1);
  // Haube und Kofferraumdeckel
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.5, 3.8);
  rim((x) => Math.abs(x) < 0.54, 0.1, 0.72); rim((x, z) => Math.abs(x) < 0.54 && z < 0.72, 0.6, 0.76);
  // Emblem auf der Nase, Scheibenwischer flach auf der Scheibe
  const nose = Math.floor((3.86 + PAD) / r); for (const ix of [GX / 2 - 1, GX / 2]) { const iy = topOf(ix, nose); if (iy > 0) g.set(ix, iy, nose, C.CHROME); }
  arm(0.46, 2.38, -0.04, 2.44); arm(-0.1, 2.44, -0.54, 2.34);

  if (!full) { rim((x, z) => inPop(col(x), z) && Math.abs(x) > POP.c0 * V + r && Math.abs(x) < (POP.c1 + 1) * V - r && z > POP.z0 + r && z < POP.z1 - r, 3, 3.9); return; }   // grobe Stufe: Deckel nur als Fuge
  // Klappscheinwerfer: schwarzer Kasten, Deckel in Wagenfarbe, runde Leuchte (Tuning-Teil, 5 × 5 Voxel in 32/m)
  popLids(K, POP, walls, { H: 6, rise: 3, NX: 5, NY: 5, sideId: C.HOUSING, leuchte: (i, j, light) => {
    const d = Math.hypot(i - 2, j - 2); if (d > 2.5) return null;
    if (light === 'led') return j % 2 ? [C.INTAKE, 1] : [C.LED, 0];
    if (light === 'xenon') return d < 1.2 ? [C.LED, 0] : [d > 1.9 ? C.CHROME : C.INTAKE, d > 1.9 ? 0 : 1];
    return d > 1.9 ? [C.CHROME, 0] : d < 1 ? [C.LED, 0] : [C.LAMPL, 1]; } });
  // Von den Fugen angeschnittenes Innenblech, das man von oben oder außen sieht: Wagenfarbe statt schwarzer Flecken
  const frei = (ix, iy, iz, a, c, e = 0) => { do { ix += a; iy += c; iz += e; if (ix < 0 || ix >= GX || iy >= GY || iz < 0 || iz >= GZ) return true; } while (!g.get(ix, iy, iz)); return false; };
  const schacht = (ix, iz) => { const c = col(X(ix)), z = Zp(iz); return c > POP.c0 && c < POP.c1 && z > POP.z0 + V && z < POP.z1 - V; };
  const rille = (ix, iy, iz) => !schacht(ix, iz) && [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, d]) => reg[I(ix + a, iy + c, iz + d)] === 1 && !g.get(ix + a, iy + c, iz + d) && !schacht(ix + a, iz + d));   // Wände der Fugen
  const sicht = (ix, iy, iz) => !g.get(ix, iy, iz) && !schacht(ix, iz) && (frei(ix, iy, iz, 0, 1) || frei(ix, iy, iz, X(ix) > 0 ? 1 : -1, 0) || frei(ix, iy, iz, 0, 0, 1) || frei(ix, iy, iz, 0, 0, -1));   // Luft, in die man von außen hineinsieht
  for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); if (z > 0.78 && z < 2.53) continue; for (let iy = 0; iy < GY; iy++) if (Y(iy) > 0.46) for (let ix = 0; ix < GX; ix++) { const v = g.get(ix, iy, iz);
    if (reg[I(ix, iy, iz)] === 1 && (v === C.TRIM || v === C.INTERIOR) && (rille(ix, iy, iz) || [[0, 1, 0], [X(ix) > 0 ? 1 : -1, 0, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, d]) => sicht(ix + a, iy + c, iz + d)))) g.set(ix, iy, iz, C.PAINT2); } }
  // Stabantenne rechts hinten auf dem Kotflügel
  if (K.pop) { const xa = -0.635, za = 0.655, y0 = (topOf(Math.floor(xa / r + GX / 2), Math.floor((za + PAD) / r)) + 1) * r; for (let y = y0 + 1 / 96; y < y0 + 0.54; y += 1 / 48) fein(xa, y, za, y < y0 + 0.03 ? C.TRIM : C.CHROME); }
}

export const MX5_FORM = { cabin, details, wing: () => {}, mirror, grooves };
