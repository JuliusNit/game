// Nissan Skyline GT-R R34 nach Fotos (Julius, 2026-12-24): Form in Metern aus Seiten-, Front- und Heckfoto ausgemessen
// (Höhen ab Unterkante Karosserie, z = 0 Heck … 4,6 Bug). Alles in 24 Voxel/m: Karosserie, Leuchten, Embleme,
// Kennzeichen, Ladeluftkühler, Flügel und Blechfugen (1 Voxel breit und tief).
import { CLAMP, inPoly, segD, formTools, grooveTools } from './formTools.js';

const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
const S01 = (a, b, t) => { const u = CLAMP((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const DOME = 0.06;
const F = 1 / 24;   // alles am R34 in 24 Voxel/m (Julius, 2026-12-24); feiner sind nur Tuningteile und Räder

export const R34 = {
  form: 'r34', archTight: true, name: 'Nissan Skyline R34', L: 4.6, W: 1.785, rOH: 0.98, belt: 0.82, deck: 0.875, hoodF: 0.56, cab: [0.78, 1.42, 2.4, 3.1], roof: 1.235, rc: 0.13,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.375, x1: 0.875, top: 0.625, bot: 0.4375 }, lens: 0x8497a8, noFall: true, rim: 'six', tips: 'single', tipSet: [[[0.44, 0.115]], [1]], spoiler: 'form', bay: 'front', darkLens: true, glass: 0x2c343b, rimColor: 0x6e4b2d,
  archTrim: 0, tumble: 0.42, sill: 0.02, round: 0.07, rbot: 0.05, crown: 0.012, cornerBoost: 0.05, dome: DOME, rcF: 0.3, roofCrown: 0.03, endR: 0.14, endRr: 0.12, frontRecess: true,
  // halbe Breite über die Länge: schmale Türen, ausgestellte Kotflügel
  plan: [[0, 0.885], [0.5, 0.9], [1.3, 0.9], [1.6, 0.885], [1.7, 0.865], [3.07, 0.865], [3.2, 0.885], [3.5, 0.9], [4.2, 0.9], [4.6, 0.885]],
  // Einzug der Flanke: Türkante auf 0,42 m, hinten die ansteigende Schulter über dem Radlauf, unten der ausgestellte Schweller
  flank: (z, y) => {
    const door = (z > 1.67 && z < 3.07 ? 1 : 0), hip = PR([[0, 0.72], [0.5, 0.7], [1, 0.665], [1.6, 0.6]], z);
    const up = PR([[0, 0], [0.5, 0], [0.64, 0.02], [0.8, 0.045], [0.9, 0.08]], y);
    let d = Math.max(up, door * (y > 0.4167 ? 0.014 : 0)) + (z < 1.7 && y > hip ? 0.02 : 0);
    if (y < 0.09 && z > 1.35 && z < 3.28) d -= 0.036;
    return d;
  },
  noseIn: [[0, 0], [0.042, 0], [0.045, 0.045], [0.25, 0.04], [0.33, 0], [0.42, 0.005], [0.46, 0.045], [0.5, 0.09], [0.57, 0.15], [0.65, 0.2]], bow: (ax) => 0.12 * Math.max(0, (ax - 0.3) / 0.6) ** 2,
  tailIn: [[0, 0.33], [0.07, 0.11], [0.1, 0.075], [0.13, 0.05], [0.2, 0.02], [0.3, 0], [0.5, 0], [0.505, 0.05], [0.7, 0.075], [0.84, 0.1], [0.875, 0.14], [0.95, 0.17]],
  // hinten Kofferraumdeckel, vorn Haube: läuft an den Scheinwerfern entlang schmal bis über den Grill
  lid: [[0, 0.35], [0.14, 0.36], [0.24, 0.58], [0.8, 0.62], [3.1, 0.71], [3.7, 0.72], [4.05, 0.71], [4.2, 0.67], [4.3, 0.56], [4.42, 0.4], [4.6, 0.385]], hoodNose: 0,
  hood: (ax, z) => (z > 3.17 && z < 4.47 && ax > PR([[3.17, 0.6], [4.45, 0.39]], z) ? 0.032 * (1 - S01(3.9, 4.25, z)) : 0),
  topProf: [[0, 0.86], [0.12, 0.885], [0.8, 0.885], [1.0, 0.87], [1.35, 0.84], [1.75, 0.82], [2.6, 0.81], [3.1, 0.825], [3.5, 0.79], [3.8, 0.745], [4.0, 0.7], [4.2, 0.655], [4.35, 0.61], [4.45, 0.57], [4.5, 0.52], [4.6, 0.46]],
  roofProf: [[0.74, 0.87], [0.9, 0.935], [1.1, 1.03], [1.3, 1.125], [1.45, 1.19], [1.7, 1.228], [1.95, 1.235], [2.2, 1.215], [2.4, 1.165], [2.6, 1.06], [2.8, 0.95], [3.05, 0.82], [3.1, 0.79]],
  cabW: (y, top, hw0) => { const t = CLAMP((y - top) / (1.235 - top), 0, 1), k = Math.max(0, (t - 0.7) / 0.3); return hw0 - 0.11 - (y - top) * 0.36 - 0.075 * (1 - Math.sqrt(1 - k * k)); },
  lampCell: (ax, y, z) => { const c = Math.floor(ax * 24), j = Math.floor(y * 24); return z > 3.9 && j >= LAMP.j0 && j <= LAMP.top[c]; },   // gehört zum Scheinwerfer, bleibt bei offener Haube stehen
  mufZ: 0.4, tailC: [0.6, 0.72],
};

// Seitenscheibe aus dem Seitenfoto als Vieleck [z, y]; B-Säule schräg nach hinten
const DLO = [[2.87, 0.815], [2.53, 0.99], [2.39, 1.075], [2.28, 1.12], [2.1, 1.15], [1.7, 1.15], [1.58, 1.11], [1.45, 1.03], [1.32, 0.925], [1.28, 0.875], [1.36, 0.855], [1.77, 0.84], [2.5, 0.815]];
function cabin(C, { ax, y, z, hwc, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && z > 1.2 && z < 2.98) {
    if (inPoly(DLO, z, y)) return Math.abs(z - (1.76 + (y - 0.845) * 0.25)) < 0.034 ? C.TRIM : C.GLASS;
    if (segD(DLO, z, y, true) < r * (y < 0.86 ? 0.62 : 0.42)) return C.TRIM;
    return z > 1.42 && z < 2.36 && y > 1.1 ? roofId : upper;
  }
  if (z + k > 2.45) { if (ax > hwc - 0.1) return upper; return y < top + 0.04 || z + k < 2.5 || ax > hwc - 0.1 - r ? C.TRIM : C.GLASS; }
  const zl = z - k * 0.45;
  if (zl < 1.42) { // Heckscheibe: schwarzer Rand, unten bis an den Kofferraumdeckel, breite C-Säule
    const e = Math.min(hwc - 0.1, 0.63), u = Math.min(e - ax, (1.42 - zl) * 0.9, z - 0.77);
    return u > r * 0.95 ? C.GLASS : u > 0 ? C.TRIM : upper;
  }
  return roofId;
}

// Scheinwerfer als eigenes Bauteil: der ganze Kasten wird aus der Karosserie geschnitten, vorn sitzt eine klare Scheibe,
// dahinter stehen drei senkrechte Lampentöpfe (runder Fernlicht-Topf, großer Abblendlicht-Reflektor, Standlicht).
// Spalten c = Voxel ab Fahrzeugmitte, Zeilen j = Voxel ab Unterkante. L = Leuchte, C = Chrom, G = hellgrau, vorn/hinten = Tiefe
const LAMP = { j0: 10, top: { 9: 12, 10: 12, 11: 13, 12: 13, 13: 13, 14: 13, 15: 14, 16: 14, 17: 14, 18: 14, 19: 14, 20: 13 } };
const UNITS = [ // [erste Spalte, Zeilen von oben nach unten als 'Farbe+Tiefe' je Voxel]
  { c0: 9, j1: 13, map: ['.. .. G0 G0', 'G0 C0 C0 G0', 'C0 L1 L1 C0', 'G0 C0 C0 G0'] },
  { c0: 13, j1: 14, map: ['.. G0 C0 C0 C0', 'C0 L1 L1 L1 L1', 'C0 L1 L1 L1 L1', 'C0 L1 L1 L1 L1', 'G0 C0 C0 C0 C0'] },
  { c0: 18, j1: 14, map: ['G1 G1 ..', 'G1 W0 G1', 'G1 W0 G1', 'G1 G1 G1', 'G0 G0 G0'] },
];
function headlamps(K, front) {
  const { reg, I, GX, GY, GZ, C, upper } = K, col = { G: C.LENSG, C: C.PLATE, L: C.LED, W: C.REVERSE };
  for (const s of [1, -1]) {
    const cx = (c) => (s > 0 ? GX / 2 + c : GX / 2 - 1 - c), inn = (c, j) => LAMP.top[c] !== undefined && j >= LAMP.j0 && j <= LAMP.top[c];
    const f0 = {}, was = (c, j, z) => { const v = reg[I(cx(c), j, z)]; return v === 1 || v >= 100; }, shell = [];
    for (const u of UNITS) { u.n = u.map[0].split(' ').length; u.p = 1e9; }
    for (const u of UNITS) for (let c = u.c0; c < u.c0 + u.n; c++) u.p = Math.min(u.p, front(cx(c), LAMP.top[c]) - 1);   // Topf-Ebene knapp hinter der Scheibe oben
    const unit = (c) => UNITS.find((u) => c >= u.c0 && c < u.c0 + u.n), at = (c, j) => unit(c).p + ((unit(c).j1 - j) >> 1);   // Töpfe leicht geneigt wie die Scheibe
    // 1. Scheibe = Außenhaut des Kastens (vorher merken), 2. ausräumen, 3. Töpfe einsetzen
    for (const c of Object.keys(LAMP.top).map(Number)) for (let j = LAMP.j0; j <= LAMP.top[c]; j++) { const f = front(cx(c), j); f0[c + ',' + j] = f;
      for (let z = at(c, j) + 1; z <= f; z++) if (!was(c, j, z + 1) || !was(c, j + 1, z) || !was(c + 1, j, z)) shell.push([c, j, z]); }
    for (const k in f0) { const [c, j] = k.split(',').map(Number), p = at(c, j); for (let z = p - 1; z <= f0[k]; z++) reg[I(cx(c), j, z)] = 0; reg[I(cx(c), j, p - 2)] = 100 + C.LENSG; }
    for (const [c, j, z] of shell) reg[I(cx(c), j, z)] = 100 + C.LENS;
    for (const u of UNITS) u.map.forEach((q, i) => q.split(' ').forEach((w, k) => { const c = u.c0 + k, j = u.j1 - i; if (!inn(c, j)) return;
      if (w === '..') w = 'G0'; for (let z = at(c, j) - (+w[1]); z >= at(c, j) - 1; z--) reg[I(cx(c), j, z)] = 100 + col[w[0]]; }));
    for (const k in f0) { const [c, j] = k.split(',').map(Number); for (let z = at(c, j) - 2; z <= f0[k]; z++) { const q = I(cx(c), j, z); K.keep.push([q, reg[q]]); } }
    // Boden und Innenwände des Kastens hell statt Wagenfarbe, soweit sie von außen nicht zu sehen sind
    for (const k in f0) { const [c, j] = k.split(',').map(Number), p = at(c, j); for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (inn(c + a, j + d)) continue;
      for (let z = p - 2; z <= f0[k]; z++) { const q = I(cx(c + a), j + d, z); if (reg[q] === 100 + C.INTAKE) reg[q] = 1; if (reg[q] !== 1) continue; if (c + a < 9) { reg[q] = 1; continue; } const g = front(cx(c + a), j + d); if (z < g && was(c + a, j + d + 1, z) | d === -1 && was(c + a + 1, j + d, z)) reg[q] = 100 + C.LENSG; } } }
  }
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, upper, st, PAD } = K;
  const pput = (x, y, z, id) => { const ix = Math.floor(x / r + GX / 2 + 1e-6), iy = Math.floor(y / r + 1e-6), iz = Math.floor((z + PAD) / r + 1e-6); if (ix >= 0 && iy >= 0 && iz >= 0 && ix < GX && iy < GY && iz < GZ) reg[I(ix, iy, iz)] = id === upper ? 1 : 100 + id; };
  const { mapF, mapB, surf, sink, inlay, front, back } = formTools({ ...K, F, pput });
  const one = (M, x, y, d, id, n = 2) => { const s = M === mapF ? -1 : 1, z = surf(M, Math.abs(x), y); for (let k = 0; k < n; k++) pput(x, y, z + s * (d + (k + 0.5) * F), id); };

  // --- Grill: tief sitzendes Wabengitter, davor das GT-R-Emblem ---
  for (const [ix, iy, f, n] of sink(mapF, (ax, y) => (y > 0.4167 && y < 0.5 && ax < 0.334 ? 3 * r : 0), C.GRILLE, false)) if ((ix + iy) % 2) reg[I(ix, iy, f - n + 1)] = 100 + C.HUB;
  { const zg = surf(mapF, 0.02, 0.44) - r * 0.6; for (const x of [-r / 2, r / 2]) { pput(x, 0.48, zg, C.CHROME); pput(x, 0.44, zg, C.CALIPER); } }

  if (!KF) {
    // --- Stoßstange: großer Einlass mit Ladeluftkühler, äußere Einlässe, Blinker mit Luftschacht, untere Schlitze, Carbonlippe ---
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let iy = 0; Y(iy) < 0.042; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 4.02) reg[I(ix, iy, iz)] = 100 + ((ix + iz) % 2 ? C.CARBON : C.TRIM);
    sink(mapF, (ax, y) => (y > 0.125 && y < 0.2917 && ax < 0.375 - (y > 0.25 || y < 0.1667 ? 0.0417 : 0) ? 0.17 : 0), C.GRILLE, false);
    // Ladeluftkühler: Lamellen und Rohre abwechselnd vor und zurück, seitlich die Endkästen
    for (let iy = 3; iy < 7; iy++) for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)); if (ax > 0.334) continue; const e = ax > 0.2917, d = e || iy % 2 === 0 ? 2 : 3; const f = Math.floor((surf(mapF, 0.02, 0.2) + PAD) / r - 1e-6);
      for (let z = f - d - 1; z <= f - d; z++) reg[I(ix, iy, z)] = 100 + (e ? C.DISC : iy % 2 ? C.HUB : C.IC); }
    // Kennzeichenhalter als Platte vor der Oberkante des Einlasses
    for (let x = r / 2; x < 0.167; x += r) for (const s of [1, -1]) pput(s * x, 0.31, surf(mapF, x, 0.31) + r / 2, upper);
    sink(mapF, (ax, y) => (y > 0.1667 && y < 0.25 && ax > 0.4584 - 0.2 * (y - 0.1667) && ax < 0.75 ? 0.15 : 0), C.INTAKE, false);
    sink(mapF, (ax, y) => (y > 0.0833 && y < 0.125 && ax > 0.4167 && ax < 0.75 && Math.abs(ax - 0.5625) > 0.02 ? 0.085 : 0), C.INTAKE, false);
    sink(mapF, (ax, y) => (y > 0.2917 && y < 0.375 && ax > 0.5 && ax < 0.5834 ? 0.13 : 0), C.INTAKE, false);
    // Blinker: klare Scheibe, dahinter geriffelter Reflektor
    for (const [ix, iy, f] of sink(mapF, (ax, y) => (y > 0.2917 && y < 0.375 && ax > 0.625 && ax < 0.75 ? r : 0), C.PLATE, true, upper)) reg[I(ix, iy, f - 1)] = 100 + (ix % 2 ? C.PLATE : C.LENSG);
    // Luftschlitz in der Stoßstangenseite vor dem Vorderrad, schräg gestellt
    if (!K.plain) for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) { const z = Zp(iz), y = Y(iy); if (y < 0.12 || y > 0.335) continue; const z1 = 4.17 - 0.2 * (y - 0.12); if (z > z1 || z < z1 - 0.1) continue;
      for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { for (let k = 0; k < 2; k++) reg[I(ix - s * k, iy, iz)] = 0; reg[I(ix - s * 2, iy, iz)] = 100 + C.INTAKE; break; } }
  }

  headlamps(K, front);

  // --- Vier runde Rückleuchten: außen groß rot, innen kleiner mit orangem Kern, jede in eigenem Topf im Blech ---
  const TL = [ // [Mitte x, Mitte y, Muster je Voxel: Farbe + Tiefe]
    [0.6875, 0.7292, ['.. R1 R1 R1 ..', 'R1 D2 D2 D2 R1', 'R1 D2 R1 D2 R1', 'R1 D2 D2 D2 R1', '.. R1 R1 R1 ..']],
    [0.4583, 0.7083, ['.. R1 R1 ..', 'R1 O1 O1 R1', 'R1 O1 O1 R1', '.. R1 R1 ..']]];
  for (const [cx, cy, M] of TL) for (const s of [1, -1]) { const n = M.length, cell = [];
    M.forEach((q, j) => q.split(' ').forEach((w, i) => { if (w === '..') return; const ix = Math.floor(s * (cx + (i - (n - 1) / 2) * r) / r + GX / 2 + 1e-6), iy = Math.floor((cy + ((n - 1) / 2 - j) * r) / r + 1e-6); cell.push([ix, iy, w, back(ix, iy)]); }));
    const p = Math.max(...cell.map((q) => q[3]));   // ebener Topf hinter der tiefsten Stelle des Blechs
    for (const [ix, iy, w, f] of cell) { for (let z = f; z < p + 3; z++) reg[I(ix, iy, z)] = 0; for (let z = p + (+w[1]); z < p + 4; z++) reg[I(ix, iy, z)] = 100 + { R: C.TAIL, D: C.TAIL2, O: C.BLINK }[w[0]]; } }

  // --- Heckklappe: Emblem, GT-R-Schriftzug rechts, dritte Bremsleuchte in der Kante ---
  for (const x of [-r / 2, r / 2]) one(mapB, x, 0.7292, -F, C.CHROME, 1);
  one(mapB, -0.2708, 0.7292, -F, C.CHROME, 1); one(mapB, -0.2708, 0.6875, -F, C.CALIPER, 1);
  sink(mapB, (ax, y) => (y > 0.7917 && y < 0.8333 && ax < 0.125 ? r : 0), C.TAIL2, false, C.GAP);

  // --- Stoßstange hinten: Kennzeichenmulde mit Leuchten links/rechts, Ausschnitt mit Finnen, schwarzer Diffusor ---
  if (!KR) {
    sink(mapB, (ax, y) => (y > 0.2083 && y < 0.4167 && ax < 0.25 ? 2 * r : 0), upper, false, C.GAP);
    // links Rückfahrlicht, rechts Nebelschlussleuchte: Scheibe vor geriffeltem Reflektor
    for (const [ix, iy, f] of sink(mapB, (ax, y) => (y > 0.3333 && y < 0.4167 && ax > 0.2917 && ax < 0.4583 ? r : 0), C.HOUSING, true, upper)) reg[I(ix, iy, f + 1)] = 100 + (X(ix) > 0 ? (ix % 2 ? C.REVERSE : C.LENSG) : (ix % 2 ? C.TAIL : C.TAIL2));
    // Diffusor schwarz, in der Mitte zurückgesetzt; Ecken der Stoßstange bleiben lackiert
    for (let iz = 0; iz < GZ * 0.4; iz++) { const z = Zp(iz); if (z > 0.62) break; for (let iy = 0; Y(iy) < 0.2; iy++) for (let ix = 0; ix < GX; ix++) { const y = Y(iy), ax = Math.abs(X(ix)); if (reg[I(ix, iy, iz)] === 1 && (y < 0.042 || (ax < 0.7 && y < 0.125))) reg[I(ix, iy, iz)] = 100 + C.TRIM; } }
    sink(mapB, (ax, y) => (y > 0.125 && y < 0.2084 && ax < 0.7 - (y > 0.1667 ? 0.0417 : 0) && !(ax > 0.25 && ax < 0.2917) ? (y > 0.1667 ? r : 2 * r) : 0), C.TRIM, false, C.GAP);
    if (!K.plain) for (const vx of [0.14, 0.31, 0.6]) for (const s of [1, -1]) for (let z = 0.06; z < 0.4; z += F) for (let y = 0.01; y < 0.125; y += F) if (y > 0.115 - (z - 0.03) * 0.5 && y < 0.125) pput(s * vx, y, z, C.TRIM);   // Leitbleche
  }
  { // Kennzeichen mit Schrift (von hinten gelesen: links = +x)
    const j0 = KR ? 11 : 5, zp = surf(mapB, 0.1, 0.33) + (KR ? -r / 2 : 1.5 * r), txt = ['111111101', '110011111', '101111001'];
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const q = 10 - i, on = q % 4 !== 3 && q >= 0 && j > 0 && j < 4 && txt[3 - j][q - (q >> 2)] === '1'; pput((i - 5.5) * r, (j0 + j + 0.5) * r, zp, on ? C.PLATETXT : C.PLATE); }
  }

  // --- Motorhaube: zwei schmale Luftschlitze (hinten offen und dunkel, laufen nach vorn flach aus) ---
  if (!K.bay && !st.hoodStyle) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz), u = (z - 3.2) / 0.34; if (u < 0 || u > 1) continue;
    for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)), xo = 0.43 - 0.08 * u; if (ax > xo || ax < xo - 0.085 * (1 - u) - 0.03) continue;
      for (let iy = GY - 1; iy > 2; iy--) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] !== 1) break; reg[I(ix, iy, iz)] = 0; if (u < 0.45) reg[I(ix, iy - 1, iz)] = 100 + C.INTAKE; break; } } }
}

// GT-R-Flügel: Carbonblatt, nach hinten ansteigend, lackierte Unterseite, geschwungene Endplatten, zwei Stützen
function wing({ put, r, C, upper }) {
  const at = (z) => 1.02 + 0.085 * S01(0.05, 0.42, 0.47 - z), p = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let i = 0; i < 19; i++) for (let k = 0; k < 9; k++) { const x = (i + 0.5) * r, z = 0.0625 + k * r, y = at(z);
    if (i === 18) { const lo = y - 0.045 - (k > 1 && k < 7 ? r : 0), hi = y + 0.05; for (let yy = lo; yy < hi; yy += r / 2) p(x, yy, z, upper); continue; }
    p(x, y, z, (i + k) % 2 ? C.CARBON : C.CARBON2); if (k > 1 && k < 8) p(x, y - r, z, upper); }
  for (let y = 0.86; y < 1.08; y += r / 2) { const u = CLAMP((y - 0.88) / 0.12, 0, 1); for (let z = 0.17 + 0.03 * u; z < 0.4 - 0.06 * u; z += r / 2) if (y < at(z)) { p(0.4375, y, z, upper); if (u < 0.35) { p(0.4792, y, z, upper); p(0.3958, y, z, upper); } } }
}

// Spiegel: eckig-gerundetes Gehäuse, Fuß am Fensterdreieck, Glas nach hinten
function mirror({ put, r, upper, C }) {
  for (let y = 0.83; y < 0.99; y += r / 2) for (let x = 0.78; x < 1.02; x += r / 2) for (let z = 2.64; z < 2.88; z += r / 2) {
    const e = Math.max(0, Math.abs(x - 0.92) - 0.065) ** 2 + Math.max(0, Math.abs(y - 0.915) - 0.03) ** 2, zf = 2.83 - 0.35 * Math.max(0, x - 0.86);
    if (e < 0.0012 && z > 2.68 && z < zf) { const id = z < 2.68 + r && e < 0.0001 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.74; x < 0.9; x += r / 2) for (const z of [2.75, 2.79]) { put(x, 0.854, z, C.TRIM); put(-x, 0.854, z, C.TRIM); }
}

// Blechfugen, Sicken, Griffe, Wischer
function grooves(K) {
  const { g, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, sideKit } = K;
  const pput = (x, y, z, id) => { const ix = Math.floor(x / r + GX / 2 + 1e-6), iy = Math.floor(y / r + 1e-6), iz = Math.floor((z + PAD) / r + 1e-6); if (ix >= 0 && iy >= 0 && iz >= 0 && ix < GX && iy < GY && iz < GZ) g.set(ix, iy, iz, id); };
  const { outer, groove, sideLines, lidGroove, faceLines, arm } = grooveTools({ ...K, F, pput });
  // Säulen und Scheibenrahmen zwei Lagen dick, damit die nach innen geneigten Stufen zusammenhängen
  for (const s of [1, -1]) for (let iy = Math.floor(0.84 / r); Y(iy) < 1.18; iy++) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.2 || z > 2.95) continue;
    const ix = outer(iy, iz, s), id = ix >= 0 && Math.abs(X(ix)) < 0.8 ? g.get(ix, iy, iz) : 0; if (id && id !== C.GLASS && !g.get(ix - s, iy, iz)) g.set(ix - s, iy, iz, id); }
  const DOOR = [[3.0, 0.83], [3.05, 0.7], [3.06, 0.42], [3.035, 0.21], [2.96, 0.155], [1.92, 0.155], [1.8, 0.21], [1.73, 0.36], [1.7, 0.56], [1.71, 0.72], [1.745, 0.84]];
  const LINES = [DOOR, ...(sideKit ? [] : [[[1.36, 0.2396], [1.8, 0.2396]], [[3.05, 0.2396], [3.3, 0.2396]]]),
    ...(KF ? [] : [[[3.98, 0.4479], [4.24, 0.4479]]]), ...(KR ? [] : [[[0.62, 0.41], [0.36, 0.4479], [0.2, 0.4479], [0.13, 0.52]]])];
  sideLines(LINES, [[0.62, 0.56], [0.62, 0.7], [0.79, 0.7], [0.79, 0.56]], 0.86);
  for (const s of [1, -1]) {
    // Türgriff: erhabener Bügel über einer Mulde, hinten das Schloss
    const iy = Math.floor(0.72 / r);
    for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.83 || z > 2.04) continue; const ix = outer(iy, iz, s); if (ix < 0) continue; const id = g.get(ix, iy, iz);
      groove(outer(iy - 1, iz, s), iy - 1, iz, [-s, 0, 0], () => true); g.set(ix + s, iy, iz, z < 1.87 ? C.CHROME : id); }
    // Seitenblinker im Kotflügel
    for (const z of [3.17, 3.21]) { const iz = Math.floor((z + PAD) / r), ix = outer(13, iz, s); if (ix >= 0) g.set(ix, 13, iz, C.LABEL); }
  }
  lidGroove(); lidGroove('rear');
  // Heckklappe zwischen den Leuchten, Kante über der Stoßstange
  faceLines([[[0.344, 0.85], [0.344, 0.594], [0, 0.594]], ...(KR ? [] : [[[0.385, 0.5104], [0.9, 0.5104]]])], -1);
  arm(0, 0.8, -0.33, 0.88);
}

export const R34_FORM = { cabin, details, wing, mirror, grooves };
