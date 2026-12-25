// Chevrolet Corvette C5 Z06 nach Fotos (Julius, 2026-12-25): Form in Metern aus dem Seitenfoto ausgemessen (Höhen ab
// Unterkante Karosserie, z = 0 Heck … 4,565 Bug). Alles in 24 Voxel/m; nur Tuningteile (auch die Leuchte im Klappscheinwerfer) sind feiner.
import { CLAMP, inPoly, segD, formTools, lampLayers, seamTools, popLids, pocketTool, closeSheet } from './formTools.js';

const V = 1 / 24, DOME = 0.28;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
// Klappscheinwerfer: Deckel zwischen Haube und Kotflügel, Scharnier an der Hinterkante (z auf dem Raster ab −0,34)
const POP = { c0: 9, c1: 17, z0: 102 * V - 0.34, z1: 109 * V - 0.34, ang: 0.45 };
const inPop = (c, z) => c >= POP.c0 && c <= POP.c1 && z > POP.z0 && z < POP.z1;

export const C5 = {
  form: 'c5', popup: true, fugeWand: true, vox24: true, archTight: true, wellArc: true, name: 'Chevrolet Corvette C5', L: 4.565, W: 1.87, rOH: 0.93, belt: 0.7, deck: 0.82, hoodF: 0.4, cab: [0.92, 1.42, 2.2, 3.05], roof: 1.08, rc: 0.3,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.58, x1: 0.9, top: 0.2917, bot: 0.2083 }, rim: 'z06', rimColor: 0xc4c8ce, caliper: 0xc8141c, tips: 'quad', tipSet: [[[0.125, 0.06], [0.28125, 0.06]], [1, -1]], tipY: 0.125, tipZ: 0.13, tipEnd: 0.42, mufZ: 0.5, spoiler: 'form', bay: 'front', lens: 0xc6d2da, tailLens: 0x8a1014, glass: 0x27323a, seat: 0x1f2023,
  archTrim: 0, sill: 0.02, round: 0.1, crown: 0.04, cornerBoost: 0.1, dome: DOME, rcF: 0.75, roofCrown: 0.045, endR: 0.1, endRr: 0.1, hoodNose: 0.24, frontRecess: true,
  plan: [[0, 0.925], [0.5, 0.935], [1.0, 0.935], [1.5, 0.915], [2.0, 0.9], [2.7, 0.9], [3.1, 0.915], [3.6, 0.922], [4.565, 0.915]],
  sect: [[0, 0.03], [0.1, 0.012], [0.2, 0], [0.5, 0], [0.6, 0.015], [0.72, 0.045], [0.85, 0.09]],
  cabProf: [[0, 0.88], [0.3, 0.825], [0.6, 0.745], [0.8, 0.67], [0.9, 0.61], [0.97, 0.52], [1, 0.4]],
  noseIn: [[0, 0.07], [0.0416, 0.06], [0.1, 0.03], [0.2, 0], [0.3, 0], [0.34, 0.02], [0.38, 0.06], [0.45, 0.18], [0.5, 0.3]],
  // Heck: fast senkrecht mit leichter Wölbung, unten schräg nach vorn weg
  tailIn: [[0, 0.14], [0.08, 0.085], [0.16, 0.04], [0.28, 0.01], [0.42, 0], [0.7, 0], [0.79, 0.015], [0.84, 0.05]],
  lid: [[0.1, 0.66], [0.9, 0.62], [3.05, 0.7], [3.5, 0.62], [3.88, 0.37], [4.565, 0.37]],
  topProf: [[0, 0.81], [0.1, 0.832], [0.4, 0.848], [0.8, 0.852], [1.05, 0.84], [1.3, 0.8], [1.5, 0.765], [2.0, 0.728], [2.5, 0.698], [3.05, 0.7], [3.3, 0.685], [3.6, 0.64], [3.9, 0.56], [4.1, 0.495], [4.3, 0.42], [4.45, 0.36], [4.565, 0.29]],
  roofProf: [[0.9, 0.853], [1.0, 0.895], [1.1, 0.938], [1.25, 0.995], [1.42, 1.045], [1.6, 1.07], [1.8, 1.08], [2.0, 1.073], [2.2, 1.04], [2.4, 0.965], [2.6, 0.882], [2.8, 0.798], [3.05, 0.7]],
  // Kotflügel wölben sich über die Haube, in der Mitte die flache Aufwölbung, die von der Scheibe zur Nase schmaler wird
  hood: (ax, z) => { if (z < 3.05) return 0; const k = CLAMP((z - 3.05) / 0.3, 0, 1) * CLAMP((4.15 - z) / 0.4, 0, 1), u = CLAMP((ax - 0.46) / 0.16, 0, 1);
    return -0.045 * k * u * u * (3 - 2 * u) - 0.03 * CLAMP((0.44 - 0.2 * (z - 3.05) - ax) / 0.04, 0, 1) * CLAMP((4.2 - z) / 0.2, 0, 1); },
  tailC: [0.58, 0.71],
};

// Seitenscheibe [z, y] aus dem Seitenfoto; dahinter die breite Säule in Wagenfarbe (festes Dach des Z06)
const DLO = [[2.68, 0.7], [2.45, 0.82], [2.25, 0.92], [2.08, 0.985], [1.87, 1.01], [1.56, 1.0], [1.5, 0.79], [1.52, 0.765]];
function cabin(C, { ax, y, z, hwc, eT, top, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && z > 1.4 && z < 2.8 && y < 1.02) {
    if (inPoly(DLO, z, y)) return z > 2.5 ? C.TRIM : C.GLASS;                                    // vorn das schwarze Dreieck am Spiegel
    if (segD([[2.76, 0.7], [2.25, 0.95], [2.1, 1.01]], z, y) < 0.05) return C.TRIM;               // A-Säule schwarz
  }
  if (z + k > 2.25) return ax < hwc - 0.05 ? (y < top + 0.03 ? C.TRIM : C.GLASS) : C.TRIM;
  const zr = z - k * 0.45;                                                                       // steile Heckscheibe, um die Ecken gezogen
  if (zr < 1.4 && ax < hwc - 0.04) return y < top + 0.02 ? C.TRIM : C.GLASS;
  return eT || y > 1.02 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, plain } = K, T = formTools(K), { mapF, mapB, back } = T;
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6;
  const lamp = lampLayers(K, V), pocket = pocketTool(K, T);
  closeSheet(K, 15.5 * V, 2.5, 4.26, 0.5);

  if (!KF) {
    // Zwei flache Einlässe neben der Nummernschild-Blende, dahinter Gitter; kleine Öffnung unter dem Blinker
    pocket(mapF, (c, j) => (c >= 7 && c <= 13 && (j === 5 || j === 6) ? [(c + j) % 2 ? C.HUB : C.INTAKE, 3] : c >= 14 && c <= 17 && j === 3 ? [C.INTAKE, 2] : null));
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) for (let iy = 0; iy < GY && J(iy) < 1; iy++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 3.98) reg[I(ix, iy, iz)] = 100 + C.TRIM;   // schwarze Lippe
  }
  // Über den Einlässen bleibt die Nase Wagenfarbe (keine dunklen Innenwände, die oben herausschauen)
  for (let iz = Math.floor(GZ * 0.7); iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) if (J(iy) >= 7) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 100 + C.INTAKE) reg[I(ix, iy, iz)] = 1;
  // Ablage unter der Heckscheibe schwarz (Radhäuser stehen sonst als Lackstreifen im Innenraum)
  for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.92 && Zp(iz) < 1.6) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.72) { let q = GY - 1; while (q > 0 && reg[I(ix, q, iz)] !== 1) q--; if (reg[I(ix, q + 1, iz)] === 2) for (let k = 0; k < 6; k++) if (reg[I(ix, q - k, iz)] === 1) reg[I(ix, q - k, iz)] = 100 + C.TRIM; }
  // Blinker um die Ecke gezogen: innen klares Standlicht, außen orange
  lamp(5, 6, (c, z) => z > 4.12 && c >= 14, 3, (l, c, j) => {
    if (l === 0) return c <= 15 ? C.LENS : C.BLENS;
    if (l === 2) return c <= 15 ? C.CHROME : C.BLINK;
    return c <= 15 ? (j === 5 ? C.LED : C.LAMPL) : C.BLINK; });
  // Seitenleuchte hinten rot
  if (!KR) lamp(11, 11, (c, z) => c > 17 && z > 0.38 && z < 0.55, 2, (l) => (l ? C.TAIL : C.TLENS));

  // --- Heck: vier runde Leuchten, jede ein eigener Topf: Glas bündig, Leuchtkörper dahinter ---
  const ring = (c, j, c0) => c >= c0 && c <= c0 + 4 && j >= 14 && j <= 18 && !((c === c0 || c === c0 + 4) && (j === 14 || j === 18));
  for (const c0 of [8, 14]) for (const s of [1, -1]) {
    const cells = [], at = new Map(); for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)), j = J(iy); if (X(ix) * s < 0 || !ring(c, j, c0)) continue; const f = back(ix, iy); if (f >= 0) { cells.push([ix, iy, f, c, j]); if (c === c0 + 2 && j === 16) at.set(0, f); } }
    const p = at.get(0) ?? cells[0]?.[2];                                                         // ebene Leuchte, auch wo das Heck schon rund wird
    for (const [ix, iy, f, c, j] of cells) { const mid = Math.abs(c - c0 - 2) < 2 && Math.abs(j - 16) < 2, core = c === c0 + 2 && j === 16;
      for (let iz = Math.min(f, p); iz < p; iz++) reg[I(ix, iy, iz)] = 0;
      reg[I(ix, iy, p)] = 100 + C.TLENS; reg[I(ix, iy, p + 1)] = mid && !core ? 0 : 100 + (core ? C.TAIL : C.TAIL2); reg[I(ix, iy, p + 2)] = 100 + C.TAIL;
      for (let iz = p + 3; iz < f; iz++) reg[I(ix, iy, iz)] = 100 + C.TAIL2; }
  }
  // Dritte Bremsleuchte in der Deckelkante
  if (full) for (const ix of [GX / 2 - 2, GX / 2 - 1, GX / 2, GX / 2 + 1]) { let q = GY - 1; const iz = Math.floor((0.06 + K.PAD) / r); while (q > 0 && !reg[I(ix, q, iz)]) q--; const f = back(ix, q); if (f >= 0) reg[I(ix, q, f)] = 100 + C.TAIL; }
  if (!KR) {
    // Kennzeichenmulde: zwei Voxel tief, Schild an der Rückwand
    pocket(mapB, (c, j, x) => (c <= 5 && j >= 9 && j <= 13 ? [c <= 3 && j >= 10 && j <= 12 ? (j === 11 && '1101011'[3 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE) : C.TRIM, 2] : null), C.PAINT2);
    // Je zwei schmale Luftschlitze außen, schwarzer Ausschnitt um die vier Endrohre
    pocket(mapB, (c, j) => (c >= 10 && c <= 17 && (j === 4 || j === 6) ? [C.INTAKE, 1] : c <= 8 && j <= 4 && !(c === 8 && j === 4) ? [C.TRIM, 3] : null), C.TRIM);
  }

  if (sideKit || plain) return;
  const flank = (test) => { for (let iz = 0; iz < GZ; iz++) for (let iy = 1; iy < GY; iy++) { const q = test(Zp(iz), Y(iy)); if (!q) continue; const [n, id] = q;
    for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] !== 1) break;
      for (let k = 0; k < n; k++) reg[I(ix - s * k, iy, iz)] = 0;
      reg[I(ix - s * n, iy, iz)] = id ? 100 + id : 1; break; } } };
  // --- Kehle hinter dem Vorderrad: vorn 3 Voxel tief mit schwarzem Auslass unter der Kotflügelkante, läuft als Keil in die Tür aus ---
  flank((z, y) => { const e = 2.98 + (y - 0.24) * 0.62, u = e - z, w = CLAMP(u / 1.0, 0, 1); if (u < 0 || u > 1.0 || y < 0.235 + 0.06 * w || y > 0.44 - 0.09 * w) return null;
    return u < 0.09 ? [3, C.INTAKE] : u < 0.2 ? [2, 0] : [1, 0]; });
  // --- Bremsluft-Einlass vor dem Hinterrad (nur Z06): schwarzer Kunststoff, innen das Gitter vertieft ---
  const DUCT = [[1.32, 0.25], [1.48, 0.25], [1.53, 0.16], [1.7, 0.1], [1.68, 0.06], [1.4, 0.06]], HOLE = [[1.36, 0.215], [1.46, 0.215], [1.51, 0.13], [1.58, 0.095], [1.42, 0.085]];
  flank((z, y) => (inPoly(HOLE, z, y) ? [1, (Math.floor(z / r) + Math.floor(y / r)) % 2 ? C.HUB : C.INTAKE] : inPoly(DUCT, z, y) ? [0, C.TRIM] : null));
}

const wing = () => {};   // ab Werk ohne Spoiler

// Spiegel auf schrägem Fuß in Wagenfarbe
function mirror({ put, r, upper, C }) {
  for (let y = 0.7; y < 0.92; y += r / 2) for (let x = 0.84; x < 1.1; x += r / 2) for (let z = 2.2; z < 2.5; z += r / 2) {
    const u = CLAMP((z - 2.28) / 0.16, 0, 1), e = Math.max(0, Math.abs(x - 0.97) - 0.06 + u * 0.035) ** 2 + Math.max(0, Math.abs(y - 0.8125) - 0.008 + u * 0.02) ** 2;
    if (e < 0.0022 && z > 2.26 && z < 2.45) { const id = z < 2.26 + r && e < 0.0004 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.76; x < 0.94; x += r / 2) for (const z of [2.4, 2.44]) for (const s of [1, -1]) put(s * x, x < 0.86 ? 0.71 : 0.75, z, upper);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief) und die Klappscheinwerfer
function grooves(K) {
  const { g, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, sideKit } = K;
  const { zc, yc, groove, walls, outer, topOf, rim, arm } = seamTools(K, (x, z) => inPop(col(x), z));
  const lo = yc(sideKit ? 0.24 : 0.1), J = (iy) => col(Y(iy));
  // Tür: vorn leicht gewölbt, hinten im Bogen um den Bremsluft-Einlass
  const LINES = [[[2.7, 0.72], [2.75, 0.58], [2.75, 0.3], [2.7, lo], [1.82, lo], [1.62, Math.max(lo, 0.19)], [1.5, 0.32], [1.44, 0.48], [1.44, 0.62], [1.48, 0.8]],
    ...(KR ? [] : [[[0.24, 0.8], [0.3, 0.58], [0.38, yc(0.33)], [0.56, yc(0.33)]]])];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.84; iy++) { const y = Y(iy), z = Zp(iz);
    const tz = Math.round(Math.abs(z - zc(1.24)) / r), ty = Math.round(Math.abs(y - yc(0.68)) / r), tank = s > 0 && Math.max(tz, ty) === 2 && tz + ty < 4;   // runder Tankdeckel links
    if (!tank && !LINES.some((P) => segD(P, z, y) < r * 0.5)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0]); }
  // Türgriff-Mulde und Z06-Emblem auf dem Kotflügel
  const chip = (za, zb, y, id) => { for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > za && Zp(iz) < zb) { const iy = Math.floor(y / r), ix = outer(iy, iz, s); if (ix >= 0 && K.bodyIds.has(g.get(ix, iy, iz))) { if (id === C.GAP) { groove(ix, iy, iz, [-s, 0, 0], C.PAINT2); } else g.set(ix, iy, iz, id); } } };
  chip(1.52, 1.69, 0.6, C.GAP); chip(2.96, 3.0, 0.52, C.CALIPER); chip(3.0, 3.08, 0.52, C.CHROME);
  // Haube und Kofferraumdeckel
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.4, 4.26);
  rim((x) => Math.abs(x) < 0.68, 0.12, 0.84);
  // Blende mit rundem Rahmen in der Mitte der Schürze
  if (!KF) for (let iy = 1; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)), j = J(iy); if (c > 5 || j < 3 || j > 7 || !((c === 5) !== (j === 3 || j === 7))) continue;
    let iz = GZ - 1; while (iz > 0 && !g.get(ix, iy, iz)) iz--; groove(ix, iy, iz, [0, 0, -1], C.PAINT2); }
  // Radhaus-Innenblech, das in den Stufen über dem Vorderrad von vorn, oben oder außen frei liegt: Wagenfarbe statt schwarzer Fleck
  for (let iz = Math.floor((3.55 + PAD) / r); iz < GZ - 1; iz++) for (let iy = 1; iy < GY; iy++) if (Y(iy) > 0.42) for (let ix = 0; ix < GX; ix++) { const v = g.get(ix, iy, iz); if (Math.abs(X(ix)) < 0.6 || (v !== C.TRIM && v !== C.INTERIOR)) continue;
    let n = iz + 1; while (n < GZ && !g.get(ix, iy, n)) n++; let q = iy + 1; while (q < GY && !g.get(ix, q, iz)) q++;
    if (n === GZ || q === GY) g.set(ix, iy, iz, K.upper); }
  // Flaggen-Emblem auf der Nase, Scheibenwischer flach auf der Scheibe
  const nose = Math.floor((4.36 + PAD) / r); for (const [d, id] of [[-2, C.CHROME], [-1, C.HUB], [0, C.CALIPER], [1, C.CHROME]]) { const ix = GX / 2 + d, iy = topOf(ix, nose); if (iy > 0) g.set(ix, iy, nose, id); }
  arm(0.5, 2.88, -0.02, 2.96); arm(-0.08, 2.96, -0.58, 2.84);

  if (Math.abs(r - V) > 1e-6) { rim((x, z) => inPop(col(x), z) && Math.abs(x) > POP.c0 * V + r && Math.abs(x) < (POP.c1 + 1) * V - r && z > POP.z0 + r && z < POP.z1 - r, 3, 4.4); return; }   // grobe Stufe: Deckel nur als Fuge
  popLids(K, POP, walls, { H: 5, NX: 7, sideId: C.HOUSING });
}

export const C5_FORM = { cabin, details, wing, mirror, grooves };
