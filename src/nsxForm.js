// Honda NSX NA1 nach Fotos (Julius, 2026-12-24): Form in Metern aus dem Seitenfoto ausgemessen (Höhen ab Unterkante
// Karosserie, z = 0 Heck … 4,43 Bug). Karosserie 24 Voxel/m; Leuchten, Gitter, Embleme, Klappscheinwerfer und die Füllung
// der Blechfugen sind Einsätze in 48 Voxel/m wie die Felgen.
import { F, CLAMP, inPoly, segD, formTools, grooveTools } from './formTools.js';

const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
const DOME = 0.3;

export const NSX = {
  form: 'nsx', archTight: true, wellArc: true, name: 'Honda NSX', L: 4.43, W: 1.81, rOH: 0.973, belt: 0.65, deck: 0.7, hoodF: 0.42, cab: [1.0, 1.73, 2.46, 3.25], roof: 1.05, rc: 0.3,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.5, x1: 0.84, top: 0.375, bot: 0.292 }, rim: 'five', tips: 'dual', tipSet: [[[0.54, 0.075]], [1, -1]], tipOwn: true, spoiler: 'form', bay: 'mid', darkLens: true, glass: 0x2a333a, rimColor: 0xc9cdd2,
  archTrim: 0, tumble: 0.5, sill: 0.02, round: 0.09, crown: 0.045, cornerBoost: 0.1, dome: DOME, rcF: 0.62, roofCrown: 0.05, endR: 0.1, endRr: 0.1, hoodNose: 0.13, frontRecess: true,
  plan: [[0, 0.88], [0.3, 0.9], [1.3, 0.905], [1.6, 0.9], [1.9, 0.88], [2.9, 0.87], [3.2, 0.885], [3.5, 0.9], [4.0, 0.9], [4.43, 0.88]],
  // Flanke: Schulterkante auf 0,54 m, darüber zieht die Seite nach innen; unten leicht zum Schweller eingezogen
  sect: [[0, 0.03], [0.09, 0.02], [0.17, 0], [0.54, 0], [0.56, 0.02], [0.66, 0.04], [0.8, 0.07]],
  noseIn: [[0, 0.02], [0.083, 0.02], [0.09, 0.035], [0.25, 0.03], [0.29, 0], [0.34, 0.01], [0.4, 0.05], [0.5, 0.1]],
  // Heck: Leuchtenband sitzt 11 cm hinter der weit vorstehenden Stoßstange, darunter schräg nach vorn weg
  tailIn: [[0, 0.32], [0.08, 0.27], [0.134, 0.19], [0.26, 0.02], [0.29, 0], [0.44, 0], [0.4583, 0.01], [0.459, 0.115], [0.7, 0.115]],
  tailDiff: [[0, 0.12], [0.08, 0.09], [0.29, 0], [0.44, 0], [0.4583, 0.01], [0.459, 0.115], [0.7, 0.115]], // mit Diffusor: Heck unten voll
  lid: [[0, 0.6], [0.95, 0.62], [3.25, 0.58], [3.4, 0.47], [3.78, 0.39], [4.43, 0.38]],
  topProf: [[0, 0.62], [0.115, 0.665], [0.6, 0.68], [0.8, 0.74], [1.0, 0.77], [1.53, 0.73], [1.78, 0.71], [2.16, 0.68], [2.54, 0.657], [2.92, 0.65], [3.25, 0.665], [3.37, 0.672], [3.53, 0.65], [3.78, 0.591], [3.95, 0.536], [4.11, 0.482], [4.28, 0.415], [4.38, 0.375], [4.43, 0.33]],
  roofProf: [[0.93, 0.775], [1.095, 0.833], [1.247, 0.888], [1.4, 0.938], [1.55, 0.985], [1.73, 1.035], [1.9, 1.048], [2.1, 1.05], [2.31, 1.045], [2.46, 1.02], [2.85, 0.848], [3.25, 0.668]],
  tailC: [0.64, 0.55], tipZ: 0.05, tipEnd: 0.4, mufZ: 0.36, seat: 0x232427,
};

// Seitenfenster aus dem Seitenfoto [z, y]: Türscheibe und dreieckige Scheibe hinter der B-Säule
const DOOR = [[2.94, 0.655], [2.39, 0.995], [2.2, 1.012], [1.85, 1.0], [1.79, 0.72]], QUART = [[1.7, 0.99], [1.53, 0.75], [1.06, 0.775], [1.35, 0.89]];
// Dach und Säulen sind beim NSX immer schwarz
function cabin(C, { ax, y, z, hwc, top }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.09 && z > 1.0 && z < 2.99 && z + k < 3.2) return inPoly(DOOR, z, y) || inPoly(QUART, z, y) ? C.GLASS : C.TRIM;
  if (ax > hwc - 0.24 && y < 1.01 && segD([[2.98, 0.655], [2.42, 1.0]], z, y) < 0.038) return C.TRIM;   // A-Säule
  if (z + k > 2.47) return ax < hwc - 0.055 && y > top + 0.03 ? C.GLASS : C.TRIM;
  if (z - k * 0.45 < 1.68) return ax < hwc - 0.12 && z - k * 0.45 > 1.0 ? C.GLASS : C.TRIM;
  return C.TRIM;
}

// Klappscheinwerfer: Deckel zwischen Haube und Kotflügel, Scharnier an der Hinterkante
export const POP = { x0: 10 / 24, x1: 18 / 24, z0: 3.83, z1: 4.19, ang: 0.45 };

const LET = { N: ['1001', '1101', '1011', '1001', '1001'], S: ['0111', '1000', '0110', '0001', '1110'], X: ['1001', '1001', '0110', '1001', '1001'], H: ['1001', '1001', '1111', '1001', '1001'], O: ['0110', '1001', '1001', '1001', '0110'], D: ['1110', '1001', '1001', '1001', '1110'], A: ['0110', '1001', '1111', '1001', '1001'] };

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, b, KF, KR, sideKit, pput, st } = K, T = formTools(K);
  const { mapF, mapB, surf, sink, inlay, smooth } = T;
  const word = (txt, M, cx, yT, d, id) => { // Schrift 48/m, von hinten gelesen (links = +x)
    const w = txt.length * 5 - 1;
    [...txt].forEach((ch, c) => LET[ch].forEach((row, q) => [...row].forEach((v, k) => { if (v !== '1') return;
      const x = cx + (Math.floor(w / 2) - (c * 5 + k) - 0.5) * F, y = yT - (q + 0.5) * F, z = smooth(M, Math.abs(x), y); if (!Number.isNaN(z)) pput(x, y, z + d + F / 2, id); })));
  };

  if (!KF) {
    // schwarze Lippe
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let iy = 0; Y(iy) < 0.07; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 3.85) reg[I(ix, iy, iz)] = 100 + C.TRIM;
    // Kühleröffnung in der Mitte: tief, Kühlerlamellen dahinter, davor die Strebe in Wagenfarbe
    sink(mapF, (ax, y) => (y > 0.125 && y < 0.25 && ax < 0.375 ? 0.17 : 0), C.GRILLE, false);
    inlay(mapF, 0, 0.37, 0.13, 0.25, (x, y) => (Math.floor(x / F) % 3 === 0 ? [C.HUB, 0.13] : Math.floor(y / F) % 2 ? [C.IC, 0.145] : null), 0.17);
    inlay(mapF, 0, 0.375, 0.1875, 0.208, () => [K.upper, 0.01], 0.05);
    // seitliche Schächte mit Lamellen
    sink(mapF, (ax, y) => (y > 0.125 && y < 0.208 && ax > 0.5 && ax < 0.75 ? 0.13 : 0), C.INTAKE, false);
    inlay(mapF, 0.5, 0.75, 0.125, 0.208, (x, y) => (Math.floor(y / F) % 2 ? [C.HUB, 0.075] : null), 0.1);
  }
  // Blinker-/Standlicht-Band: Mulde läuft innen flach aus, Klarglas mit senkrechten Rippen, außen orange
  sink(mapF, (ax, y) => (y > 0.292 && y < 0.375 && ax > 0.4583 && ax < 0.8 && surf(mapF, ax, y) > 4.16 ? (ax < 0.5 ? r : 2 * r) : 0), C.HOUSING, false, C.HOUSING);
  inlay(mapF, 0.5, 0.86, 0.3125, 0.354, (x, y) => { const i = Math.floor(x / F); if (x > 0.79 || !(surf(mapF, x, y) > 4.17)) return null; return x < 0.521 ? [C.CHROME, 0.012] : i % 3 === 0 ? [C.CHROME, 0.02] : x > 0.645 && x < 0.73 ? [C.BLINK, 0.012] : [y > 0.333 ? C.PLATE : C.LENSG, 0.012]; }, 0.085, smooth);

  // Oberkante über den Blinkern bleibt Wagenfarbe (keine dunklen Innenwände, die oben herausschauen)
  for (let iz = Math.floor(GZ * 0.7); iz < GZ; iz++) for (let iy = Math.floor(0.375 / r + 1e-6); iy < GY - 1; iy++) for (let ix = 0; ix < GX; ix++) { const v = reg[I(ix, iy, iz)]; if (v === 100 + C.HOUSING || v === 100 + C.INTAKE) reg[I(ix, iy, iz)] = 1; }

  // --- Heck: durchgehendes Leuchtenband, außen rot und orange, in der Mitte rauchig mit Rückfahrlicht und Schriftzug ---
  sink(mapB, (ax, y) => (y > 0.4583 && y < 0.625 && ax < 0.83 && surf(mapB, ax, y) < 0.24 ? r : 0), C.HOUSING, false, C.HOUSING);
  inlay(mapB, 0, 0.88, 0.4583, 0.625, (x, y) => {
    const j = Math.floor((y - 0.4583) / F + 1e-6), i = Math.floor(x / F), d = 0.008; if (x > 0.83 || !(surf(mapB, x, y) < 0.25)) return null;
    if (j === 0 || j === 7) return [C.HOUSING, 0];                                    // Rahmen
    if (x > 0.5) { if (i === 24) return [C.HOUSING, d]; return j < 3 && x > 0.7 ? [C.BLINK, d] : [j === 3 ? C.TAIL2 : C.TAIL, d]; }
    if (j === 6) return [C.TAIL, d];                                                    // schmaler roter Streifen oben
    if (j === 5) return [C.HOUSING, d + 0.01];
    if (x > 0.33 && j > 0 && j < 5) return [i % 2 ? C.REVERSE : C.LENSG, d];              // Rückfahrlicht
    return [C.TAIL2, d];
  }, 0.04, smooth);
  word('NSX', mapB, 0, 0.5834, -0.008, C.HUB);
  // Deckel unter dem Spoilerblatt liegt im Schatten
  if (!st.wingStyle) for (let iz = 0; Zp(iz) < 0.42; iz++) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.7) for (let iy = Math.floor(0.72 / r); iy > 12; iy--) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] === 1) reg[I(ix, iy, iz)] = 100 + C.GAP; break; }
  // Endrohre Serie: ein großes ovales, poliertes Rohr je Seite
  if (!st.exhaust) for (let x = 0.42; x < 0.66; x += F) for (let y = 0.02; y < 0.16; y += F) { const d = Math.hypot((x + F / 2 - 0.5417) / 0.088, (y + F / 2 - 0.0833) / 0.056); if (d > 1.02) continue;
    for (let z = 0.05; z < 0.44; z += F) { const hollow = d < 0.7; if (hollow && z < 0.13) continue; const id = hollow ? C.INTAKE : C.CHROME; pput(x + F / 2, y + F / 2, z + F / 2, id); pput(-x - F / 2, y + F / 2, z + F / 2, id); } }
  if (!KR) {
    // Schwarze Schürze unten und Kennzeichenmulde
    for (let iz = 0; Zp(iz) < 0.62; iz++) for (let iy = 0; Y(iy) < 0.125; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Y(iy) < 0.125 - Math.max(0, Zp(iz) - 0.3) * 0.2 && Math.abs(X(ix)) < 0.8) reg[I(ix, iy, iz)] = 100 + C.TRIM;
    sink(mapB, (ax, y) => (y > 0.125 && y < 0.29 && ax < 0.333 ? r : 0), C.TRIM, false, C.TRIM);
    inlay(mapB, 0, 0.26, 0.146, 0.2708, () => [C.PLATE, 0], 0.03, () => 0.055);
    { const w = 14; [...'NSX'].forEach((ch, c) => LET[ch].forEach((row, q) => [...row].forEach((v, k) => { if (v === '1') pput((w / 2 - (c * 5 + k) - 0.5) * F, 0.2604 - (q + 0.5) * F, 0.055 - F / 2, C.PLATETXT); }))); }
  }

  // --- Lufteinlass hinter der Tür: Flanke läuft nach hinten immer tiefer ein, am Ende die offene schwarze Mündung mit Lamellen ---
  if (!sideKit && !K.plain) for (let iz = 0; iz < GZ; iz++) {
    const z = Zp(iz); if (z < 1.48 || z > 1.98) continue;
    const u = (1.98 - z) / 0.5, slot = z < 1.6, n = slot ? 4 : Math.round(0.115 * u / r), hi = 0.54, lo = 0.25 + 0.04 * Math.max(0, 1 - u * 4) + (z < 1.52 ? 0.04 : 0);
    if (!n) continue;
    for (let iy = 0; iy < GY; iy++) { const y = Y(iy); if (y < lo || y > hi) continue;
      for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) {
        for (let k = 0; k < n; k++) reg[I(ix - s * k, iy, iz)] = 0;
        reg[I(ix - s * n, iy, iz)] = slot ? 100 + C.INTAKE : 1;
        if (slot) { // Rückwand der Mündung schwarz, waagrechte Lamellen
          for (let k = 1; k <= n; k++) for (const [a, c] of [[0, -1], [1, 0], [-1, 0]]) { const q = I(ix - s * k, iy + a, iz + c); if (reg[q] === 1 && (c || Y(iy + a) > hi || Y(iy + a) < lo) && !(a === 0 && Zp(iz - 1) > 1.48)) reg[q] = 100 + C.INTAKE; }
          const N = Math.round(r / F); for (let k = 2; k < n; k++) for (let e = 0; e < N; e++) for (let f = 0; f < N; f++) pput(X(ix - s * k) - r / 2 + (e + 0.5) * F, iy * r + F / 2, iz * r - K.PAD + (f + 0.5) * F, C.HOUSING);
        }
        break;
      } }
  }
}

// Integrierter Heckspoiler: wächst aus den hinteren Kotflügeln, Blatt frei über dem Deckel (Luft darunter)
function wing({ put, r, upper }) {
  const side = (z) => PR([[0.1, 0.83], [0.3, 0.83], [0.5, 0.79], [0.72, 0.745], [0.86, 0.72]], z);
  for (let x = r / 2; x < 0.87; x += r / 2) for (let z = 0.12; z < 0.86; z += r / 2) {
    const e = Math.max(0, x - 0.72), top = side(z) - e * e * 7;
    for (let y = 0.58; y < top; y += r / 2) {
      const horn = x > 0.7 - 0.06 * CLAMP((z - 0.35) / 0.3, 0, 1) && x < 0.83 - Math.max(0, y - 0.66) * 0.35 && y > 0.63;
      const blade = z < 0.42 && y > 0.75 && (y < 0.79 || z < 0.22);
      if (horn || (blade && x < 0.78)) { put(x, y, z, upper); put(-x, y, z, upper); }
    }
  }
}

function mirror({ put, r, upper, C }) {
  for (let y = 0.6; y < 0.8; y += r / 2) for (let x = 0.84; x < 1.08; x += r / 2) for (let z = 2.68; z < 2.92; z += r / 2) {
    const u = CLAMP((z - 2.72) / 0.18, 0, 1), e = Math.max(0, Math.abs(x - 0.96) - 0.055 + u * 0.03) ** 2 + Math.max(0, Math.abs(y - 0.69) - 0.03 + u * 0.02) ** 2;
    if (e < 0.002 && z > 2.71 && z < 2.88) { const id = z < 2.71 + r && e < 0.0003 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.8; x < 0.93; x += r / 2) for (const z of [2.79, 2.83]) { put(x, 0.66, z, C.TRIM); put(-x, 0.66, z, C.TRIM); }
}

function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, sideKit, pput, pop, light } = K, G = grooveTools(K), { HW, outer, groove, topY } = G;
  const lines = (LINES, sides, back, closed) => { for (const s of sides) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.78; iy++) {
    const y = Y(iy), z = Zp(iz), L = LINES.filter((P) => segD(P, z, y, closed) < r); if (!L.length) continue;
    const ix = outer(iy, iz, s); if (ix < 0 || Math.abs(X(ix)) < 0.5 || (z > POP.z0 && Math.abs(X(ix)) < POP.x1)) continue;
    groove(ix, iy, iz, [-s, 0, 0], (x, yy, zz) => L.some((P) => segD(P, zz, yy, closed) < HW), back); } };
  // Tür: vorn unten rund, hinten im Bogen am Einlass vorbei hoch zur B-Säule
  const door = [[3.03, 0.66], [3.085, 0.6], [3.085, 0.25], [3.05, 0.13], [2.98, 0.0938], [1.97, 0.0938], [1.86, 0.15], [1.78, 0.27], [1.71, 0.45], [1.67, 0.58], [1.665, 0.74]];
  lines([sideKit ? door.map(([z, y]) => [z, Math.max(y, 0.24)]) : door, ...(KF ? [] : [[[4.16, 0.46], [4.09, 0.38], [4.06, 0.3], [4.06, 0.2188]], [[3.86, 0.2188], [4.33, 0.2188]]])], [1, -1]);
  lines([[[1.468, 0.572], [1.468, 0.69], [1.282, 0.69], [1.282, 0.572]]], [1], C.GAP, true);                         // Tankdeckel links
  if (!sideKit) lines([[[1.98, 0.2396], [3.05, 0.2396]]], [1, -1], C.PAINT2);                                       // Sicke unten in der Tür
  if (!KR) lines([[[0.03, 0.2708], [0.56, 0.2292]]], [1, -1], C.PAINT2);
  // Seitenleuchten (vorn orange, hinten rot), Türschloss und Griffmulde hinter der Scheibe
  const chip = (za, zb, ya, yb, id) => { for (const s of [1, -1]) for (let z = za + F / 2; z < zb; z += F) for (let y = ya + F / 2; y < yb; y += F) {
    const ix = outer(Math.floor(y / r + 1e-6), Math.floor((z + PAD) / r + 1e-6), s); if (ix < 0) continue; pput(X(ix) + s * (r / 2 + F / 2), y, z, id); } };
  if (!KF) chip(3.94, 4.045, 0.3125, 0.3542, C.BLINK);
  if (!KR) chip(0.26, 0.42, 0.4167, 0.4375, C.TAIL2);
  chip(1.74, 1.761, 0.6042, 0.625, C.HUB);
  const topLines = (LINES) => { for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) {
    const ax = Math.abs(X(ix)), z = Zp(iz), L = LINES.filter((P) => segD(P, ax, z) < r); if (!L.length) continue;
    for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) { groove(ix, iy, iz, [0, -1, 0], (x, y, zz) => L.some((P) => segD(P, Math.abs(x), zz) < HW)); break; } } };
  // Fronthaube: vorn quer im leichten Bogen, an den Scheinwerferdeckeln entlang, dahinter schräg zur Scheibenecke; Heckdeckel
  topLines([[[0, 4.235], [0.25, 4.215], [0.396, 4.19]], [[0.42, 3.81], [0.479, 3.4], [0.6, 3.24], [0.66, 3.12]]]);
  if (!K.lidOpen) G.lidGroove('mid');
  // Emblem auf der Nase, Spritzdüsen, Wischer
  { const zc = 4.27, y0 = topY(0.01, zc); for (let j = 0; j < 5; j++) for (let i = -3; i < 3; i++) { const z = zc + (2 - j) * F, x = (i + 0.5) * F, y = Math.max(y0, topY(x, z)), a = Math.abs(i + 0.5), h = (a > 1 && a < 2) || (j === 2 && a < 2); if ((j === 0 || j === 4) && a > 2) continue; pput(x, y + F / 2, z, h ? C.CHROME : C.HOUSING); } }
  for (const x of [0.26, -0.26]) pput(x, topY(x, 3.42) + F / 2, 3.42, C.PAINT2);
  G.arm(0.5, 3.1, -0.1, 3.2); G.arm(-0.05, 3.24, -0.58, 3.0);

  // --- Klappscheinwerfer: Deckelhaut aus der Karosserie lösen (Spalt rundum), darunter dunkler Schacht ---
  if (!pop) return;
  const { skin, unit } = pop, key = (x, y, z) => Math.floor(x / F + 1e-6) + ',' + Math.floor(y / F + 1e-6) + ',' + Math.floor((z + PAD) / F + 1e-6);
  const inX = (x) => Math.abs(x) > POP.x0 && Math.abs(x) < POP.x1, iz0 = Math.round((POP.z0 + PAD) / r), iz1 = Math.round((POP.z1 + PAD) / r), col = new Map();
  let yh = 0;
  for (let iz = iz0; iz < iz1; iz++) for (let ix = 0; ix < GX; ix++) { const x = X(ix); if (!inX(x)) continue;
    let iy = GY - 1; while (iy > 0 && !g.get(ix, iy, iz)) iy--; if (iy < 4) continue;
    const id = K.bodyIds.has(g.get(ix, iy, iz)) ? g.get(ix, iy, iz) : K.upper, low = (a, c) => { let q = GY - 1; while (q > 0 && !reg[I(ix + a, q, iz + c)]) q--; return q; };
    col.set(ix + ',' + iz, id); if (iz === iz0) yh = Math.max(yh, (iy + 1) * r);
    const d = Math.min(2, iy - 1, Math.max(1, iy - Math.min(low(0, 1), low(0, -1), low(1, 0), low(-1, 0)))); // Stufen zu, kein Loch
    for (let q = 0; q <= d; q++) for (let a = 0; a < G.N; a++) for (let c = 0; c < G.N; c++) for (let e = 0; e < G.N; e++) {
      const fx = X(ix) - r / 2 + (a + 0.5) * F, fz = iz * r - PAD + (e + 0.5) * F, fy = (iy - q) * r + (c + 0.5) * F;
      if (Math.abs(fx) < POP.x0 + F || Math.abs(fx) > POP.x1 - F || (iz === iz0 && e === 0) || (iz === iz1 - 1 && e === G.N - 1)) continue;
      skin.set(key(fx, fy, fz), id);
    }
    for (let q = 0; q < 4 && iy - q > 2; q++) g.set(ix, iy - q, iz, 0);
    if (iy > 6) g.set(ix, iy - 4, iz, C.INTAKE);
  }
  // --- Scheinwerfer-Kasten in ausgeklappter Stellung: Deckel waagrecht, Seiten in Wagenfarbe, vorn die Leuchte ---
  const zh = iz0 * r - PAD, ze = iz1 * r - PAD, X0 = POP.x0 + F, X1 = POP.x1 - F, nx = Math.round((X1 - X0) / F), HF = 7; // Leuchte 7 Feinvoxel hoch
  const idAt = (x, z) => col.get(Math.floor(x / r + GX / 2 + 1e-6) + ',' + Math.floor((z + PAD) / r + 1e-6)) || K.upper;
  const lamp = (i, j) => { // i von innen nach außen, j von unten: [Farbe, Tiefe hinter dem Rahmen]
    if (i < 1 || i > nx - 2 || j < 1 || j > HF - 1) return [C.HOUSING, 0];
    const cx = i - (nx - 1) / 2, cy = j - HF / 2 , n = nx - 2;
    if (light === 'led') { const u = i <= nx / 2 - 1 ? i - 1 : nx - 2 - i, e = u === 0 || u >= n / 2 - 1 || j === HF - 1; return j === 1 ? [C.LED, 1] : e ? [C.INTAKE, 2] : [C.LED, 2]; }
    if (light === 'xenon') { const d = Math.hypot(cx, cy); return d < 1.6 ? [C.LED, 1] : d < 2.6 ? [C.LAMPL, 1] : d < 3.4 ? [C.CHROME, 1] : j === 1 || j === HF - 1 ? [C.CHROME, 2] : [C.INTAKE, 3]; }
    if (i === 1 || i === nx - 2 || j === 1 || j === HF - 1) return [C.CHROME, 1];
    return Math.abs(cx) < 1.6 && Math.abs(cy) < 1.6 ? [C.LED, 2] : [i % 2 ? C.LAMPL : C.LENSG, 2];
  };
  for (const s of [1, -1]) for (let i = 0; i < nx; i++) {
    const x = X0 + (i + 0.5) * F, set = (y, z, id) => unit.set(key(s * x, y, z), id);
    for (let z = zh + F * 1.5; z < ze - F; z += F) {
      const yl = yh + Math.floor((z - zh) * 0.15 / F) * F, id = idAt(s * x, z), zf = ze - 3 * F;                // Deckel steigt nach vorn leicht an
      set(yl - F / 2, z, id); set(yl - 1.5 * F, z, z > zf ? C.HOUSING : id);
      if (z > zf || z < zh + 0.06) continue;
      const k = Math.round((zf - z) / F - 0.5);                                                             // Feinvoxel hinter der Leuchtenfläche
      for (let q = 0; q < HF + 2; q++) { const y = yl - (2.5 + q) * F, j = HF - 1 - q + (HF > 7 ? 0 : 0);
        const side = i === 0 || i === nx - 1, [li, ld] = j >= 0 ? lamp(i, j) : [C.HOUSING, 0];
        if (k < 4) { if (k < ld) continue; set(y, z, k === ld ? li : side && k > 0 ? id : C.HOUSING); if (side && k > 0) set(y, z, id); }
        else if (side) set(y, z, id); else if (k === 4) set(y, z, C.HOUSING); }
    }
  }
  pop.yh = yh; pop.zh = zh; pop.ang = POP.ang;
}

export const NSX_FORM = { cabin, details, wing, mirror, grooves };
