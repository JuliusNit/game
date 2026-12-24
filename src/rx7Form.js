// Mazda RX-7 FD nach Fotos (Julius, 2026-12-24): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,28 Bug.
// Alles in 24 Voxel/m, auch Leuchten, Fugen und Einlässe; nur Tuningteile (auch die Leuchte im Klappscheinwerfer) sind feiner.
import { CLAMP, inPoly, segD, formTools, lampLayers, seamTools, popLids, pocketTool, closeSheet } from './formTools.js';

const V = 1 / 24, DOME = 0.26;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
// Klappscheinwerfer: Deckel zwischen Haube und Kotflügel, Scharnier an der Hinterkante (z auf dem Raster ab −0,34)
const POP = { c0: 10, c1: 17, z0: 97 * V - 0.34, z1: 105 * V - 0.34, ang: 0.45 };
const inPop = (c, z) => c >= POP.c0 && c <= POP.c1 && z > POP.z0 && z < POP.z1;

export const RX7 = {
  form: 'rx7', popup: true, fugeWand: true, vox24: true, archTight: true, wellArc: true, name: 'Mazda RX-7', L: 4.28, W: 1.76, rOH: 0.93, belt: 0.7, deck: 0.76, hoodF: 0.44, cab: [0.45, 1.4, 2.25, 2.95], roof: 1.1, rc: 0.42,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.458, x1: 0.8, top: 0.4167, bot: 0.3333 }, rim: 'five', tips: 'single', tipSet: [[[0.5, 0.08]], [-1]], spoiler: 'form', bay: 'front', lens: 0xc6d2da, tailLens: 0x3a1013, glass: 0x27323a, seat: 0x2a2523,
  archTrim: 0, sill: 0.02, round: 0.1, crown: 0.045, cornerBoost: 0.12, dome: DOME, rcF: 0.72, roofCrown: 0.045, endR: 0.1, endRr: 0.1, hoodNose: 0.1, frontRecess: true,
  // Grundriss: Taille an den Türen, breite Hüften hinten
  plan: [[0, 0.87], [0.9, 0.88], [1.4, 0.868], [1.9, 0.845], [2.6, 0.845], [3.0, 0.862], [3.4, 0.875], [4.28, 0.865]],
  sect: [[0, 0.035], [0.12, 0.015], [0.22, 0], [0.44, 0], [0.56, 0.018], [0.66, 0.05], [0.78, 0.1], [0.9, 0.14]],
  cabProf: [[0, 0.9], [0.3, 0.83], [0.6, 0.745], [0.8, 0.665], [0.9, 0.6], [0.97, 0.5], [1, 0.38]],
  noseIn: [[0, 0.045], [0.0833, 0.045], [0.0834, 0.07], [0.12, 0.05], [0.25, 0.01], [0.3, 0], [0.35, 0.01], [0.4167, 0.045], [0.46, 0.1], [0.5, 0.18], [0.56, 0.32]],
  tailIn: [[0, 0.14], [0.08, 0.085], [0.16, 0.035], [0.24, 0.005], [0.3, 0], [0.42, 0], [0.47, 0.02], [0.5, 0.05], [0.58, 0.075], [0.7, 0.085], [0.76, 0.11], [0.82, 0.15]],
  lid: [[0.1, 0.62], [0.5, 0.62], [2.95, 0.68], [3.3, 0.6], [3.69, 0.41], [4.28, 0.41]],
  topProf: [[0, 0.73], [0.1, 0.752], [0.35, 0.768], [0.75, 0.775], [1.1, 0.762], [1.6, 0.728], [2.2, 0.705], [2.95, 0.695], [3.3, 0.648], [3.6, 0.6], [3.9, 0.538], [4.1, 0.475], [4.2, 0.425], [4.28, 0.36]],
  roofProf: [[0.42, 0.768], [0.6, 0.82], [0.8, 0.885], [1.0, 0.945], [1.2, 1.0], [1.4, 1.045], [1.6, 1.08], [1.8, 1.097], [2.0, 1.1], [2.15, 1.088], [2.3, 1.045], [2.5, 0.95], [2.75, 0.815], [2.95, 0.695]],
  // Vordere Kotflügel wölben sich über die Haube, dazwischen läuft eine flache Senke zur Nase
  hood: (ax, z) => { if (z < 2.95) return 0; const k = CLAMP((z - 2.95) / 0.3, 0, 1) * CLAMP((4.1 - z) / 0.5, 0, 1), u = CLAMP((ax - 0.42) / 0.16, 0, 1); return -0.048 * k * u * u * (3 - 2 * u); },
  tailC: [0.62, 0.66], mufZ: 0.3,
};

// Seitenscheibe mit runder Hinterkante, dahinter die schmale schwarze Blende mit dem Türgriff, [z, y]
const DLO = [[2.7, 0.715], [2.4, 0.89], [2.18, 1.0], [1.95, 1.045], [1.7, 1.045], [1.5, 0.99], [1.38, 0.9], [1.35, 0.8], [1.4, 0.745], [2.0, 0.725]];
function cabin(C, { ax, y, z, hwc, eT, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && z > 1.3 && z < 2.75 && inPoly(DLO, z, y)) return z < 1.49 && y < 0.93 ? C.TRIM : C.GLASS;
  if (z + k > 2.36) return ax < hwc - 0.05 ? (y < top + 0.03 ? C.TRIM : C.GLASS) : upper;
  const zr = z - k * 0.45, e = Math.min(hwc - 0.09, 0.64);                                       // große Heckscheibe, Ecken rund
  if (zr < 1.32 && z > 0.4 && ax < e) { const c = Math.max(0, ax - e + 0.2), v = Math.max(0, zr - 1.12); if (Math.hypot(c, v) < 0.2) return C.GLASS; }
  return eT || y > 1.04 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, plain } = K, T = formTools(K), { mapF, mapB, front, back } = T;
  // Zeilen und Spalten zählen immer in 24 Voxel/m, auch bei gröberen Detailstufen (Gegner in der Ferne: 16/m)
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6;
  const lamp = lampLayers(K, V);
  const pocket = pocketTool(K, T);
  closeSheet(K, 14.5 * V, 2.9, 4.19, 0.58);

  if (!KF) {
    const f0 = new Map(); for (let iy = 3; iy < 8; iy++) for (let ix = 0; ix < GX; ix++) f0.set(ix + ',' + iy, front(ix, iy));
    // Kühlermaul in der Mitte: 5 Voxel tief, hinten der Kühler mit Lamellen; außen die Schächte für Bremsen und Ölkühler
    pocket(mapF, (c, j) => {
      if (c <= 9 && j >= 3 && j <= 6) return c === 9 && (j === 3 || j === 6) ? null : [c % 2 ? C.IC : C.HUB, 5];
      return c >= 12 && c <= 16 && j >= 3 && j <= 4 ? [(c + j) % 2 ? C.HUB : C.INTAKE, 3] : null; });
    // Nebelscheinwerfer: runde Töpfe im Maul, 2 × 2 Voxel, Glas vor dem Reflektor
    if (full) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c !== 6 && c !== 7) continue; for (const iy of [4, 5]) { const f = f0.get(ix + ',' + iy);
      reg[I(ix, iy, f - 1)] = 100 + C.LENS; reg[I(ix, iy, f - 2)] = 100 + (iy === 5 ? C.LED : C.LAMPL); reg[I(ix, iy, f - 3)] = 100 + C.CHROME; reg[I(ix, iy, f - 4)] = 100 + C.HOUSING; } }
    // Schwarze Unterlippe
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) for (let iy = 0; iy < 1; iy++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 3.75) reg[I(ix, iy, iz)] = 100 + C.TRIM;
  }
  // Blinker und Standlicht: Klarglas, dahinter Hohlraum mit Birne vor hellem Reflektor; außen orange
  lamp(8, 9, (c, z) => z > 3.9 && c >= 11 && c <= 18, 3, (l, c, j) => {
    if (l === 0) return C.LENS;
    if (l === 2) return c >= 14 ? C.BLINK : C.CHROME;
    return c >= 14 ? C.BLINK : c === 13 || c === 12 ? (j === 8 ? C.LED : C.LAMPL) : C.REVERSE; });
  // Seitenleuchte im Stoßfänger vor dem Vorderrad (orange), hinten rot: Glas vor Leuchtkörper
  if (!KF) lamp(8, 8, (c, z) => c > 17 && z > 3.78 && z < 3.88, 2, (l) => (l ? C.BLINK : C.LENS));
  if (!KR) lamp(8, 8, (c, z) => c > 17 && z > 0.3 && z < 0.44, 2, (l) => (l ? C.TAIL : C.TLENS));

  // --- Heck: rauchige Leuchten mit je zwei runden Lampen, um die Ecke gezogen; dazwischen die vertiefte schwarze Blende ---
  const ring = (c, j, c0) => c >= c0 && c <= c0 + 3 && !((c === c0 || c === c0 + 3) && (j === 14 || j === 17));
  lamp(14, 17, (c, z) => z < 0.33 && c >= 10, 3, (l, c, j, z) => {
    if (l === 0) return C.TLENS;
    const on = ring(c, j, 11) || (ring(c, j, 16) && z < 0.36);
    return l === 1 ? (on ? C.TAIL : 0) : on ? C.TAIL : C.TAIL2; });                    // runde Lampen stehen einen Voxel vor dem Gehäuse
  pocket(mapB, (c, j) => (c < 10 && j >= 16 && j <= 17 ? [C.TRIM, 1] : null), C.TRIM);
  if (full) { const f = back(GX / 2, 14); for (const ix of [GX / 2 - 1, GX / 2]) reg[I(ix, 14, f - 1)] = 100 + C.CHROME; }          // Emblem steht vor dem Blech
  // Kofferraumabdeckung unter der Heckscheibe (verdeckt Radhäuser und Federbeine)
  const sh = Math.floor(17.5 * V / r);
  for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.45 && Zp(iz) < 1.3) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.7 && reg[I(ix, sh, iz)]) { let q = sh + 1; while (reg[I(ix, q, iz)]) q++; if (q > sh + 2) reg[I(ix, sh, iz)] = 100 + C.TRIM; }
  if (!KR) {
    // Leuchten in der Stoßstange: innen Rückfahrlicht, außen rot
    lamp(8, 9, (c, z) => z < 0.3 && c >= 10 && c <= 16, 2, (l, c) => (c <= 11 ? (l ? C.REVERSE : C.LENS) : l ? C.TAIL : C.TLENS));
    // Kennzeichen in seiner Mulde
    pocket(mapB, (c, j, x) => (c <= 5 && j >= 5 && j <= 8 ? [c === 5 ? 0 : (j === 6 || j === 7) && '1101101011'[4 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 1] : null), upper);
    // Schwarze Schürze, unten zurückgesetzt
    pocket(mapB, (c, j) => (j <= 2 && c <= 15 ? [C.TRIM, 2] : null), C.TRIM);
  }

  // --- Luftauslass hinter dem Vorderrad: vorn 3 Voxel tief und schwarz, nach hinten läuft die Mulde in Wagenfarbe aus ---
  if (!sideKit && !plain) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; iy < GY; iy++) {
    const j = J(iy); if (j < 3 || j > 8) continue;
    const z = Zp(iz) - (j - 5.5) * 0.008, n = z > 2.945 || z < 2.78 ? 0 : z > 2.86 ? 3 : z > 2.82 ? 2 : 1; if (!n || ((j === 3 || j === 8) && n < 2)) continue;
    for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) {
      if (reg[I(ix, iy, iz)] !== 1) break;
      for (let k = 0; k < n; k++) reg[I(ix - s * k, iy, iz)] = 0;
      reg[I(ix - s * n, iy, iz)] = n === 3 ? 100 + C.INTAKE : 1; break; }
  }
}

// Serienspoiler: Bogen über dem Heckdeckel, steht außen auf zwei Füßen, dazwischen frei
function wing({ put, r, upper }) {
  const set = (x, y, z) => { put(x, y, z, upper); put(-x, y, z, upper); };
  for (let x = r / 2; x < 0.8; x += r / 2) for (let z = 0; z < 0.42; z += r / 2) {
    const u = x / 0.8, y1 = 0.915 - 0.07 * u ** 3, c = Math.max(0, x - 0.42), z0 = 0.44 - Math.sqrt(Math.max(0, 0.1764 - c * c)), len = 0.21 + 0.06 * CLAMP((u - 0.6) / 0.3, 0, 1);
    if (z < z0 || z > z0 + len) continue;
    for (let y = y1 - r * (z < z0 + r ? 0.9 : 0.4); y <= y1; y += r / 2) set(x, y, z);
    if (x > 0.6 && x < 0.77 && z > z0 + 0.05) for (let y = 0.7; y < y1; y += r / 2) set(x, y, z);
  }
}

// Runder Spiegel auf kurzem Fuß in Wagenfarbe
function mirror({ put, r, upper, C }) {
  for (let y = 0.68; y < 0.9; y += r / 2) for (let x = 0.8; x < 1.04; x += r / 2) for (let z = 2.4; z < 2.66; z += r / 2) {
    const u = CLAMP((z - 2.46) / 0.16, 0, 1), e = Math.max(0, Math.abs(x - 0.92) - 0.055 + u * 0.035) ** 2 + Math.max(0, Math.abs(y - 0.8125) - 0.025 + u * 0.03) ** 2;
    if (e < 0.0022 && z > 2.45 && z < 2.62) { const id = z < 2.45 + r && e < 0.0004 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.7; x < 0.9; x += r / 2) for (const z of [2.52, 2.56]) for (const s of [1, -1]) put(s * x, 0.75, z, upper);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief) und die Klappscheinwerfer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, bodyIds, sideKit, upper } = K;
  const { zc, yc, groove, walls, outer, topOf, rim, arm } = seamTools(K, (x, z) => inPop(col(x), z));
  const dF = zc(2.72), lo = yc(sideKit ? 0.24 : 0.1);
  const LINES = [[[dF, 0.8], [dF, lo], [1.95, lo], [1.76, lo + 0.05], [1.62, 0.28], [1.52, 0.45], [1.46, 0.6], [1.45, 0.7]],      // Tür: hinten im Bogen hoch
    ...(KR ? [] : [[[0.34, yc(0.44)], [0.6, yc(0.44)]]])];                 // Stoßstangenfugen
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.8; iy++) { const y = Y(iy), z = Zp(iz);
    const tz = Math.round(Math.abs(z - zc(0.6)) / r), ty = Math.round(Math.abs(y - yc(0.6)) / r);
    const tank = s > 0 && Math.max(tz, ty) === 2 && tz + ty < 4;                                     // runder Tankdeckel links
    if (!tank && !LINES.some((P) => segD(P, z, y) < r * 0.5)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5 && !(z > 3 && inPop(col(X(ix)), z))) groove(ix, iy, iz, [-s, 0, 0]); }
  // Haube und Heckklappe
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.9, 4.19);
  rim((x) => Math.abs(x) < 0.62, 0.08, 0.5);
  // Emblem auf der Nase, Scheibenwischer flach auf der Scheibe
  const nose = Math.floor((4.14 + PAD) / r); for (const ix of [GX / 2 - 1, GX / 2]) { const iy = topOf(ix, nose); if (iy > 0) g.set(ix, iy, nose, C.CHROME); }
  arm(0.5, 2.8, -0.02, 2.86); arm(-0.08, 2.86, -0.58, 2.74);

  // --- Klappscheinwerfer: Deckel aus der Karosserie gelöst (Spalt rundum), darunter der Schacht ---
  if (Math.abs(r - V) > 1e-6) { rim((x, z) => inPop(col(x), z) && Math.abs(x) > POP.c0 * V + r && Math.abs(x) < (POP.c1 + 1) * V - r && z > POP.z0 + r && z < POP.z1 - r, 3, 4.2); return; }   // grobe Stufe: Deckel nur als Fuge
  popLids(K, POP, walls);
}

export const RX7_FORM = { cabin, details, wing, mirror, grooves };
