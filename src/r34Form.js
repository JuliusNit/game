// Nissan Skyline GT-R R34 nach Fotos (Julius, 2026-12-24): Form in Metern aus Seiten-, Front- und Heckfoto ausgemessen
// (Höhen ab Unterkante Karosserie, z = 0 Heck … 4,6 Bug). Karosserie 24 Voxel/m; Leuchten, Embleme, Kennzeichen,
// Ladeluftkühler, Sicken und die Füllung der Blechfugen sind Einsätze in 48 Voxel/m wie die Felgen.
import { F, DIG, CLAMP, inPoly, segD, formTools, grooveTools } from './formTools.js';

const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
const S01 = (a, b, t) => { const u = CLAMP((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const DOME = 0.06;

export const R34 = {
  form: 'r34', archTight: true, name: 'Nissan Skyline R34', L: 4.6, W: 1.785, rOH: 0.98, belt: 0.82, deck: 0.875, hoodF: 0.56, cab: [0.78, 1.42, 2.4, 3.1], roof: 1.235, rc: 0.13,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.375, x1: 0.875, top: 0.625, bot: 0.4375 }, lens: 0xaeb8c0, noFall: true, rim: 'six', tips: 'single', tipSet: [[[0.44, 0.115]], [1]], spoiler: 'form', bay: 'front', darkLens: true, glass: 0x2c343b, rimColor: 0x6e4b2d,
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

// Scheinwerfer nach Foto, ganz in 48 Voxel/m: großes schräges Glas, innen am Grill niedrig, nach außen höher, oben außen
// gerundet und um die Ecke in den Kotflügel gezogen. Umriss in Feinvoxeln (u = Abstand zur Mitte, v = Höhe).
const LAMP = { u0: 18, u1: 42, v0: 21, v1: 31 };
const lampIn = (u, v) => u > LAMP.u0 + (v - 21) * 0.2 && u < LAMP.u1 && v > LAMP.v0 && v < 26.7 + 0.21 * (Math.min(u, 36) - 18) - 4 * Math.max(0, (u - 37) / 5) ** 2;
const lampZ = (b, u, v) => { // Glasfläche: nach hinten geneigt, folgt der Nasenrundung
  const ax = u * F, c = CLAMP(ax - (b.W / 2 - 0.005 - b.rcF), 0, b.rcF - 0.004);
  return b.L - Math.max(0.05 + 1.15 * (v * F - 0.4583) + b.bow(ax), b.rcF - Math.sqrt(b.rcF ** 2 - c * c) + 0.01);
};
function lampLook(C, u, v) { // [Farbe, Tiefe hinter dem Glas in Feinvoxeln]
  const p = Math.hypot(u - 23.5, v - 24.5), q = Math.hypot((u - 31.5) / 1.25, v - 25.5), k = Math.hypot(u - 38.5, v - 25);
  if (p < 2.6) return p < 1.5 ? [C.LED, 1] : [C.CHROME, 1];                                            // innen: runde Linse im Chromring
  if (u > 27 && u < 36) return q < 1.6 ? [C.LED, 2] : [Math.floor(u) % 3 === 0 ? C.CHROME : C.LABEL, 2];  // Mitte: großer gerippter Reflektor
  if (u > 37) return k < 1.2 ? [C.LENSG, 1] : [u > 40 ? C.CHROME : C.HUB, 2];                             // außen: Standlicht, heller Bogen
  return [C.HOUSING, 3];
}
function headlamps(K) {
  const { reg, I, X, Y, GX, GZ, r, C, b, upper, pput, PAD } = K, N = Math.round(r / F);
  for (let iy = Math.floor(LAMP.v0 / N); iy * N < LAMP.v1; iy++) for (let ix = 0; ix < GX; ix++) {
    const s = X(ix) > 0 ? 1 : -1, iu = Math.round((Math.abs(X(ix)) - r / 2) / F), iv = iy * N, sub = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) sub.push([iu + i + 0.5, iv + j + 0.5]);
    if (!sub.some(([u, v]) => lampIn(u, v))) continue;
    const ze = Math.floor((Math.min(...sub.map(([u, v]) => lampZ(b, u + 1, v))) - 5 * F + PAD) / r);   // Rückwand
    for (let iz = ze + 1; iz < GZ; iz++) reg[I(ix, iy, iz)] = 0;
    reg[I(ix, iy, ze)] = 1;
    const zb = (ze + 1) * r - PAD;
    for (const [u, v] of sub) {
      const x = s * u * F, y = v * F, z0 = lampZ(b, u, v), inn = lampIn(u, v), put = (d, id) => pput(x, y, z0 - (d + 0.5) * F, id);
      const n = Math.ceil((z0 - zb) / F + 0.5), rim = inn && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => !lampIn(u + a, v + c));
      if (!inn || rim) { for (let d = 0; d < n; d++) put(d, inn && (d < 2 || v < 23) ? C.INTAKE : upper); continue; }
      const step = Math.max(1, Math.round((z0 - Math.min(lampZ(b, u + 1, v), lampZ(b, u, v + 1))) / F)), [id, t] = lampLook(C, u, v);
      for (let d = 0; d < Math.min(step, t); d++) put(d, C.LENS);
      for (let d = Math.max(t, 1); d < n; d++) put(d, id);
    }
  }
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, upper, pput, st, b } = K;
  const { mapF, mapB, surf, sink, inlay, disc, smooth, pot } = formTools(K);
  const one = (M, x, y, d, id, n = 2) => { const s = M === mapF ? -1 : 1, z = surf(M, Math.abs(x), y); for (let k = 0; k < n; k++) pput(x, y, z + s * (d + (k + 0.5) * F), id); };

  headlamps(K);

  // --- Grill: tief sitzendes Wabengitter, davor das GT-R-Emblem ---
  sink(mapF, (ax, y) => (y > 0.4167 && y < 0.5 && ax < 0.334 ? 0.13 : 0), C.GRILLE, false);
  inlay(mapF, 0, 0.334, 0.4167, 0.5, (x, y) => ((Math.floor(x / F) + Math.floor(y / F)) % 2 ? [C.HUB, 0.085] : null), 0.1, smooth);
  { const zg = surf(mapF, 0.05, 0.44) - 0.055;
    ['SSSS', 'RRR.', 'RR..', 'R.R.'].forEach((q, j) => [...q].forEach((c, i) => { if (c !== '.') for (let k = 0; k < 2; k++) pput((1.5 - i) * F, 0.5 - (j + 0.5) * F, zg - k * F, c === 'S' ? C.CHROME : C.CALIPER); })); }

  if (!KF) {
    // --- Stoßstange: großer Einlass mit Ladeluftkühler, äußere Einlässe, Blinker mit Luftschacht, untere Schlitze, Carbonlippe ---
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let iy = 0; Y(iy) < 0.042; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 4.02) reg[I(ix, iy, iz)] = 100 + ((ix + iz) % 2 ? C.CARBON : C.TRIM);
    sink(mapF, (ax, y) => (y > 0.125 && y < 0.2917 && ax < 0.375 - (y > 0.25 || y < 0.1667 ? 0.0417 : 0) ? 0.17 : 0), C.GRILLE, false);
    inlay(mapF, 0, 0.36, 0.14, 0.2917, (x, y) => { const j = Math.floor((y - 0.146) / F); return j < 0 ? null : x > 0.3 ? (x < 0.33 ? [C.DISC, 0.085] : null) : j % 2 ? [C.HEATER, 0.115] : [C.IC, 0.095]; }, 0.15);
    // Kennzeichenhalter als Platte vor der Oberkante des Einlasses
    inlay(mapF, 0, 0.167, 0.2917, 0.333, () => [upper, -F], 0.03, (M, x, y) => surf(M, x, 0.31));
    sink(mapF, (ax, y) => (y > 0.1667 && y < 0.25 && ax > 0.4584 - 0.2 * (y - 0.1667) && ax < 0.75 ? 0.15 : 0), C.INTAKE, false);
    sink(mapF, (ax, y) => (y > 0.0833 && y < 0.125 && ax > 0.4167 && ax < 0.75 && Math.abs(ax - 0.5625) > 0.02 ? 0.085 : 0), C.INTAKE, false);
    sink(mapF, (ax, y) => (y > 0.2917 && y < 0.375 && ax > 0.5 && ax < 0.5834 ? 0.13 : 0), C.INTAKE, false);
    sink(mapF, (ax, y) => (y > 0.2917 && y < 0.375 && ax > 0.625 && ax < 0.75 ? r : 0), C.HOUSING, false);
    inlay(mapF, 0.625, 0.75, 0.2917, 0.375, (x, y) => (x < 0.645 || x > 0.73 || y < 0.31 || y > 0.355 ? [C.HOUSING, 0.02] : Math.floor(x / F) % 2 ? [C.LENSG, 0.004] : [C.PLATE, 0.004]), 0.042, smooth);
    // Luftschlitz in der Stoßstangenseite vor dem Vorderrad, schräg gestellt
    if (!K.plain) for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) { const z = Zp(iz), y = Y(iy); if (y < 0.12 || y > 0.335) continue; const z1 = 4.17 - 0.2 * (y - 0.12); if (z > z1 || z < z1 - 0.1) continue;
      for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { for (let k = 0; k < 2; k++) reg[I(ix - s * k, iy, iz)] = 0; reg[I(ix - s * 2, iy, iz)] = 100 + C.INTAKE; break; } }
  }

  // --- Vier runde Rückleuchten: außen groß rot, innen kleiner mit orangem Kern, jede in eigenem Topf im Blech ---
  const TL = [[32 * F, 35 * F, 5 * F], [21 * F, 35 * F, 4 * F]];
  sink(mapB, (ax, y) => (TL.some(([x, c, R]) => disc(ax, y, x, c) < R - F * 0.7) ? 2 * r : 0), C.HOUSING, false, upper);
  TL.forEach(([cx, cy, R], i) => {
    const kx = (smooth(mapB, cx + 0.05, cy) - smooth(mapB, cx - 0.05, cy)) / 0.1, z = smooth(mapB, cx, cy) - F * 0.9;
    pot(mapB, cx, cy, R, z, kx, (d) => { const q = d / R; return q > 0.86 ? [C.HOUSING, 0] : i ? (q > 0.5 ? [C.TAIL, F] : [C.BLINK, F * 0.5]) : q > 0.48 ? [C.TAIL, F] : q > 0.3 ? [C.TAIL2, F * 1.5] : [C.TAIL, F * 0.5]; }, 0.09);
  });

  // --- Heckklappe: Emblem, Schloss, GT-R-Schriftzug rechts, dritte Bremsleuchte in der Kante ---
  { const E = ['.XXX.', 'XOOOX', '.XXX.']; E.forEach((q, j) => [...q].forEach((c, i) => { if (c !== '.') one(mapB, (i - 2) * F + 1e-4, 0.7188 + (1 - j) * F, c === 'O' ? -F * 0.5 : -F, c === 'O' ? C.DISC : C.CHROME); })); }
  for (const i of [0, 1]) one(mapB, -0.26 - i * F, 0.7604, -F, C.CHROME);
  { const zb = surf(mapB, 0.27, 0.66) - F; ['SSSS', 'RRR.', 'RR..', 'R.R.'].forEach((q, j) => [...q].forEach((c, i) => { if (c !== '.') for (let k = 0; k < 3; k++) pput(-0.2292 - (i + 0.5) * F, 0.7083 - (j + 0.5) * F, zb + (k + 0.5) * F, c === 'S' ? C.CHROME : C.CALIPER); })); }
  [...'WWWR'].forEach((c, i) => one(mapB, -0.65 - (i + 0.5) * F, 0.552, -F, c === 'W' ? C.LABEL : C.CALIPER));   // „V-spec II“
  sink(mapB, (ax, y) => (y > 0.7917 && y < 0.8333 && ax < 0.125 ? r : 0), C.HOUSING, false, C.GAP);
  inlay(mapB, 0, 0.115, 0.7917, 0.8333, () => [C.TAIL2, 0.008], 0.045);

  // --- Stoßstange hinten: Kennzeichenmulde mit Leuchten links/rechts, Ausschnitt mit Finnen, schwarzer Diffusor ---
  if (!KR) {
    sink(mapB, (ax, y) => (y > 0.2083 && y < 0.4167 && ax < 0.2084 ? 2 * r : 0), upper, false, C.GAP);
    sink(mapB, (ax, y) => (y > 0.3333 && y < 0.4167 && ax > 0.2083 && ax < 0.4167 ? r : 0), C.HOUSING, false, C.HOUSING);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) for (const s of [1, -1]) { // links Rückfahrlicht, rechts Nebelschlussleuchte
      const x = 0.2188 + (i + 0.5) * F, y = 0.344 + (j + 0.5) * F; one(mapB, s * x, y, 0.006, s > 0 ? (i % 2 ? C.REVERSE : C.LENSG) : (i % 2 ? C.TAIL : C.TAIL2)); }
    // Diffusor schwarz, in der Mitte zurückgesetzt; Ecken der Stoßstange bleiben lackiert
    for (let iz = 0; iz < GZ * 0.4; iz++) { const z = Zp(iz); if (z > 0.62) break; for (let iy = 0; Y(iy) < 0.2; iy++) for (let ix = 0; ix < GX; ix++) { const y = Y(iy), ax = Math.abs(X(ix)); if (reg[I(ix, iy, iz)] === 1 && (y < 0.042 || (ax < 0.7 && y < 0.125))) reg[I(ix, iy, iz)] = 100 + C.TRIM; } }
    sink(mapB, (ax, y) => (y > 0.125 && y < 0.2084 && ax < 0.7 - (y > 0.1667 ? 0.0417 : 0) && !(ax > 0.25 && ax < 0.2917) ? (y > 0.1667 ? r : 2 * r) : 0), C.TRIM, false, C.GAP);
    if (!K.plain) for (const vx of [0.14, 0.31, 0.6]) for (const s of [1, -1]) for (let z = 0.06; z < 0.4; z += F) for (let y = 0.01; y < 0.125; y += F) if (y > 0.115 - (z - 0.03) * 0.5 && y < 0.125) pput(s * vx, y, z, C.TRIM);   // Leitbleche
  }
  { // Kennzeichen mit Schrift (von hinten gelesen: links = +x)
    const y0 = KR ? 0.46 : 0.25, zp = surf(mapB, 0.1, 0.33) + (KR ? -F : 0.03), txt = 'R34', w = txt.length * 4 - 1;
    for (let i = -8; i < 8; i++) for (let j = 0; j < 7; j++) for (let k = 0; k < 2; k++) pput((i + 0.5) * F, y0 + (j + 0.5) * F, zp + (k + 1.5) * F, C.PLATE);
    for (let c = 0; c < txt.length; c++) for (let q = 0; q < 5; q++) for (let k = 0; k < 3; k++) if (DIG[txt[c]][q][k] === '1') pput((Math.floor(w / 2) - (c * 4 + k) + 0.5) * F, y0 + (5.5 - q) * F, zp + 0.5 * F, C.PLATETXT);
  }

  // --- Motorhaube: zwei schmale Luftschlitze (hinten offen und dunkel, laufen nach vorn flach aus) ---
  if (!K.bay && !st.hoodStyle) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz), u = (z - 3.2) / 0.34; if (u < 0 || u > 1) continue;
    for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)), xo = 0.43 - 0.08 * u; if (ax > xo || ax < xo - 0.085 * (1 - u) - 0.03) continue;
      for (let iy = GY - 1; iy > 2; iy--) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] !== 1) break; reg[I(ix, iy, iz)] = 0; if (u < 0.45) reg[I(ix, iy - 1, iz)] = 100 + C.INTAKE; break; } } }
}

// GT-R-Flügel: Carbonblatt, nach hinten ansteigend, darunter lackiertes Unterblatt, geschwungene Endplatten, zwei Stützen
function wing({ pput, C, upper }) {
  const at = (z) => 1.045 + 0.075 * S01(0.05, 0.42, 0.47 - z);
  for (let i = 0; i < 38; i++) for (let k = 0; k < 19; k++) { const x = (i + 0.5) * F, z = 0.05 + (k + 0.5) * F, y = at(z), p = (yy, id) => { pput(x, yy, z, id); pput(-x, yy, z, id); };
    if (i >= 36) { const lo = 1.0 + 0.5 * Math.max(0, 0.12 - z) + 0.35 * Math.max(0, z - 0.36), hi = y + 0.035; for (let yy = lo; yy < hi; yy += F) p(yy, upper); continue; }
    p(y, (i + k) % 2 ? C.CARBON : C.CARBON2); p(y - F, k > 15 || k < 2 ? C.CARBON : C.TRIM);
    if (z > 0.13 && z < 0.4) p(y - 2 * F, upper);
  }
  for (let y = 0.86; y < 1.05; y += F) { const u = CLAMP((y - 0.88) / 0.16, 0, 1), hw = 0.034 + 0.05 * (1 - u) ** 3;  // Fuß breit, oben schmal
    for (let z = 0.16 + 0.02 * u; z < 0.4 - 0.05 * u; z += F) for (let x = 0.46 - hw; x < 0.46 + hw; x += F) if (y < at(z) - F) { pput(x, y, z, upper); pput(-x, y, z, upper); } }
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
  const { g, X, Y, Zp, GZ, PAD, r, C, KF, KR, sideKit, pput } = K;
  const { N, outer, groove, sideLines, lidGroove, faceLines, frontal, arm } = grooveTools(K);
  // Säulen und Scheibenrahmen zwei Lagen dick, damit die nach innen geneigten Stufen zusammenhängen
  for (const s of [1, -1]) for (let iy = Math.floor(0.84 / r); Y(iy) < 1.18; iy++) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.2 || z > 2.95) continue;
    const ix = outer(iy, iz, s), id = ix >= 0 && Math.abs(X(ix)) < 0.8 ? g.get(ix, iy, iz) : 0; if (id && id !== C.GLASS && !g.get(ix - s, iy, iz)) g.set(ix - s, iy, iz, id); }
  const DOOR = [[3.0, 0.83], [3.05, 0.7], [3.06, 0.42], [3.035, 0.21], [2.96, 0.155], [1.92, 0.155], [1.8, 0.21], [1.73, 0.36], [1.7, 0.56], [1.71, 0.72], [1.745, 0.84]];
  const LINES = [DOOR, ...(sideKit ? [] : [[[1.36, 0.2396], [1.8, 0.2396]], [[3.05, 0.2396], [3.3, 0.2396]]]),
    ...(KF ? [] : [[[3.98, 0.4479], [4.24, 0.4479]]]), ...(KR ? [] : [[[0.62, 0.41], [0.36, 0.4479], [0.2, 0.4479], [0.13, 0.52]]])];
  sideLines(LINES, [[0.62, 0.56], [0.62, 0.7], [0.79, 0.7], [0.79, 0.56]], 0.86);
  const put = (iy, z, s, y, id, zm = z) => { const ix = outer(iy, Math.floor((zm + PAD) / r + 1e-6), s); if (ix >= 0) for (let k = -2; k < 1; k++) pput(X(ix) + s * (r / 2 + (k + 0.5) * F), y, z, id); };
  for (const s of [1, -1]) {
    // Türgriff: Mulde unter dem erhabenen Griff, hinten das Schloss
    const iy = Math.floor(0.72 / r);
    for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.83 || z > 2.04) continue; const ix = outer(iy, iz, s); if (ix < 0) continue; const id = g.get(ix, iy, iz);
      groove(ix, iy, iz, [-s, 0, 0], (x, y) => y - iy * r < F); for (let e = 0; e < N; e++) pput(X(ix) + s * (r / 2 + F / 2), iy * r + r - F / 2, iz * r - PAD + (e + 0.5) * F, z < 1.87 ? C.CHROME : id); }
    // Seitenblinker und Motor-Emblem im Kotflügel
    for (let i = 0; i < 3; i++) for (const j of [0, 1]) put(Math.floor(0.575 / r), 3.15 + i * F, s, 0.573 + j * F, C.LABEL, 3.2);
    for (const i of [0, 1]) put(Math.floor(0.31 / r), 3.15 + i * F, s, 0.313, i ? C.GOLD : C.CHROME);
  }
  lidGroove(); lidGroove('rear');
  // Heckklappe zwischen den Leuchten, Kante über der Stoßstange
  faceLines([[[0.344, 0.85], [0.344, 0.594], [0, 0.594]], ...(KR ? [] : [[[0.385, 0.5104], [0.9, 0.5104]]])], -1);
  arm(0.55, 3.03, 0.02, 2.96); arm(-0.08, 3.06, -0.6, 2.93); arm(0, 0.8, -0.33, 0.88);
}

export const R34_FORM = { cabin, details, wing, mirror, grooves };
