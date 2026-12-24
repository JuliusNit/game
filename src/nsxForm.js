// Honda NSX NA1 nach Fotos (Julius, 2026-12-24): Form in Metern aus dem Seitenfoto ausgemessen (Höhen ab Unterkante
// Karosserie, z = 0 Heck … 4,43 Bug). Alles in 24 Voxel/m, auch Leuchten, Gitter, Fugen und Klappscheinwerfer
// (Julius, 2026-12-24: „in 24 Voxeln alles außer Tuning-Teile“).
import { CLAMP, inPoly, segD, formTools, grooveTools } from './formTools.js';

const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
const DOME = 0.3;

export const NSX = {
  form: 'nsx', popup: true, vox24: true, archTight: true, wellArc: true, name: 'Honda NSX', L: 4.43, W: 1.81, rOH: 0.973, belt: 0.65, deck: 0.7, hoodF: 0.42, cab: [1.0, 1.73, 2.46, 3.25], roof: 1.05, rc: 0.3,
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
export const POP = { x0: 9 / 24, x1: 18 / 24, z0: 3.83, z1: 4.19, ang: 0.45 };

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, b, KF, KR, sideKit, pput, st } = K, T = formTools(K);
  const { mapF, mapB, surf, sink } = T;
  // Mulde mit farbiger Rückwand: fn(ax, y, x) → [Farbe, Tiefe in Voxeln]; Farbe 0 = Wagenfarbe
  const paint = (M, fn, wall = C.HOUSING) => { const s = M === mapF ? -1 : 1;
    for (const [ix, iy, f, n] of sink(M, (ax, y) => (fn(ax, y, ax)?.[1] || 0) * r, C.HOUSING, false, wall)) { const q = fn(Math.abs(X(ix)), Y(iy), X(ix)); reg[I(ix, iy, f + s * n)] = q[0] ? 100 + q[0] : 1; } };
  const V = 1 / 24, col = (x) => Math.floor(x / V + 1e-6);   // Voxel-Nummer ab Mitte bzw. ab Unterkante

  if (!KF) {
    // schwarze Lippe
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let iy = 0; Y(iy) < 0.07; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 3.85) reg[I(ix, iy, iz)] = 100 + C.TRIM;
    // Kühleröffnung in der Mitte: tief, Kühlerlamellen dahinter, davor die Strebe in Wagenfarbe; seitliche Schächte mit Lamelle
    paint(mapF, (ax, y) => { const j = col(y), i = col(ax); if (j < 3 || j > 5) return null;
      if (i < 9) return j === 4 ? [0, 1] : [i % 3 === 0 ? C.HUB : C.IC, 3];
      return i >= 12 && i < 18 && j < 5 ? (j === 3 ? [C.HUB, 2] : [C.INTAKE, 3]) : null; }, C.INTAKE);
  }
  // Blinker-/Standlicht-Band: Klarglas mit senkrechten Chromrippen, außen orange
  paint(mapF, (ax, y) => { const j = col(y), i = col(ax); if (j < 7 || j > 8 || i < 11 || i > 19 || !(surf(mapF, ax, y) > 4.16)) return null;
    return [i === 11 || i === 14 ? C.CHROME : i > 14 ? C.BLINK : j === 8 ? C.PLATE : C.LENSG, 1]; });

  // Oberkante über den Blinkern bleibt Wagenfarbe (keine dunklen Innenwände, die oben herausschauen)
  for (let iz = Math.floor(GZ * 0.7); iz < GZ; iz++) for (let iy = Math.floor(0.375 / r + 1e-6); iy < GY - 1; iy++) for (let ix = 0; ix < GX; ix++) { const v = reg[I(ix, iy, iz)]; if (v === 100 + C.HOUSING || v === 100 + C.INTAKE) reg[I(ix, iy, iz)] = 1; }

  // --- Heck: durchgehendes Leuchtenband, außen rot und orange, in der Mitte rauchig mit Rückfahrlicht und Schriftzug ---
  paint(mapB, (ax, y, x) => { const j = col(y) - 11, i = col(ax); if (j < 0 || j > 3 || ax > 0.83 || !(surf(mapB, ax, y) < 0.25)) return null;
    if (i === 12) return [C.HOUSING, 1];
    if (i > 12) return [j === 0 && i > 16 ? C.BLINK : j === 1 ? C.TAIL2 : C.TAIL, 1];
    if (j === 3) return [C.TAIL, 1];
    if (i > 7) return [j === 1 ? C.REVERSE : C.HOUSING, 1];                               // Rückfahrlicht
    return [i < 2 && j === 1 ? C.HUB : C.HOUSING, 1]; });                                  // rauchige Mitte mit kleinem Emblem
  // Deckel unter dem Spoilerblatt liegt im Schatten
  if (!st.wingStyle) for (let iz = 0; Zp(iz) < 0.42; iz++) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.7) for (let iy = Math.floor(0.72 / r); iy > 12; iy--) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] === 1) reg[I(ix, iy, iz)] = 100 + C.GAP; break; }
  // Endrohre Serie: ein großes ovales, poliertes Rohr je Seite
  if (!st.exhaust) for (let i = 11; i < 15; i++) for (let j = 1; j < 4; j++) {
    const hollow = j === 2 && (i === 12 || i === 13); for (let z = V * 1.5; z < 0.44; z += V) if (!hollow || z > 0.13) for (const s of [1, -1]) pput(s * (i + 0.5) * V, (j + 0.5) * V, z, hollow ? C.INTAKE : C.CHROME); }
  if (!KR) {
    // Schwarze Schürze unten und Kennzeichenmulde
    for (let iz = 0; Zp(iz) < 0.62; iz++) for (let iy = 0; Y(iy) < 0.125; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Y(iy) < 0.125 - Math.max(0, Zp(iz) - 0.3) * 0.2 && Math.abs(X(ix)) < 0.8) reg[I(ix, iy, iz)] = 100 + C.TRIM;
    paint(mapB, (ax, y, x) => { const j = col(y), i = col(ax); if (j < 3 || j > 6 || i > 7) return null;
      return [i > 5 || j === 3 ? C.TRIM : j === 5 && '101101011010'[5 - col(x)] === '1' ? C.PLATETXT : C.PLATE, 1]; }, C.TRIM);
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
          if (iy % 2) for (let k = 2; k < n; k++) pput(X(ix - s * k), (iy + 0.5) * r, z, C.HOUSING);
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
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, sideKit, pop, light } = K, F = r, G = grooveTools(K), { HW, outer, groove, topY } = G;
  const lines = (LINES, sides, back, closed) => { for (const s of sides) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.78; iy++) {
    const y = Y(iy), z = Zp(iz), L = LINES.filter((P) => segD(P, z, y, closed) < r); if (!L.length) continue;
    const ix = outer(iy, iz, s); if (ix < 0 || Math.abs(X(ix)) < 0.5 || (z > POP.z0 && Math.abs(X(ix)) < POP.x1)) continue;
    groove(ix, iy, iz, [-s, 0, 0], (x, yy, zz) => L.some((P) => segD(P, zz, yy, closed) < HW), back); } };
  // Tür: vorn unten rund, hinten im Bogen am Einlass vorbei hoch zur B-Säule
  const door = [[3.03, 0.66], [3.085, 0.6], [3.085, 0.25], [3.05, 0.13], [2.98, 0.0938], [1.97, 0.0938], [1.86, 0.15], [1.78, 0.27], [1.71, 0.45], [1.67, 0.58], [1.665, 0.74]];
  lines([sideKit ? door.map(([z, y]) => [z, Math.max(y, 0.24)]) : door, ...(KF ? [] : [[[3.86, 0.2188], [4.06, 0.2188]]])], [1, -1]);
  lines([[[1.468, 0.572], [1.468, 0.69], [1.282, 0.69], [1.282, 0.572]]], [1], C.GAP, true);                         // Tankdeckel links
  if (!sideKit) lines([[[1.98, 0.2396], [3.05, 0.2396]]], [1, -1], C.PAINT2);                                       // Sicke unten in der Tür
  if (!KR) lines([[[0.03, 0.2708], [0.56, 0.2292]]], [1, -1], C.PAINT2);
  // Seitenleuchten (vorn orange, hinten rot), Türschloss und Griffmulde hinter der Scheibe
  const chip = (za, zb, y, id) => { for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > za && Zp(iz) < zb) { const iy = Math.floor(y / r), ix = outer(iy, iz, s); if (ix >= 0) g.set(ix, iy, iz, id); } };
  if (!KF) chip(3.93, 4.05, 0.33, C.BLINK);
  if (!KR) chip(0.26, 0.42, 0.43, C.TAIL2);
  chip(1.73, 1.772, 0.61, C.HUB);
  const topLines = (LINES) => { for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) {
    const ax = Math.abs(X(ix)), z = Zp(iz), L = LINES.filter((P) => segD(P, ax, z) < r); if (!L.length) continue;
    for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) { groove(ix, iy, iz, [0, -1, 0], (x, y, zz) => L.some((P) => segD(P, Math.abs(x), zz) < HW)); break; } } };
  // Fronthaube: vorn quer im leichten Bogen, an den Scheinwerferdeckeln entlang, dahinter schräg zur Scheibenecke; Heckdeckel
  topLines([[[0, 4.235], [0.25, 4.215], [0.354, 4.2]], [[0.42, 3.81], [0.479, 3.4], [0.6, 3.24], [0.66, 3.12]]]);
  if (!K.lidOpen) G.lidGroove('mid');
  // Emblem auf der Nase und Wischer: bündig in der Oberfläche
  const top = (x, z, id) => { const ix = Math.floor(x / r + GX / 2), iz = Math.floor((z + PAD) / r); for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) { g.set(ix, iy, iz, id); return; } };
  for (const x of [r / 2, -r / 2]) for (const z of [4.27, 4.27 + r]) top(x, z, C.CHROME);
  const arm = (xa, za, xb, zb) => { for (let t = 0; t <= 1; t += 0.02) top(xa + (xb - xa) * t, za + (zb - za) * t, C.HEATER); };
  arm(0.5, 3.1, -0.1, 3.2); arm(-0.05, 3.24, -0.58, 3.0);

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
    // Schacht unter dem Deckel; was vorn an der Ecke Außenhaut ist, bleibt stehen (sonst sieht man neben dem Blinker hinein)
    for (let q = 0; q < 5 && iy - q > 2; q++) if (q <= d || [1, 2].every((k) => reg[I(ix, iy - q, iz + k)])) g.set(ix, iy - q, iz, q < 4 ? 0 : C.INTAKE);
  }
  // --- Scheinwerfer-Kasten in ausgeklappter Stellung: Deckel waagrecht, Seiten in Wagenfarbe, vorn die Leuchte ---
  const zh = iz0 * r - PAD, ze = iz1 * r - PAD, X0 = POP.x0 + r, nx = Math.round((POP.x1 - POP.x0) / r) - 2, nz = iz1 - iz0;
  const idAt = (x, z) => col.get(Math.floor(x / r + GX / 2 + 1e-6) + ',' + Math.floor((z + PAD) / r + 1e-6)) || K.upper;
  // Leuchte = Tuning-Teil in 32 Voxel/m (Julius, 2026-12-24): 6 × 4 Voxel, i von innen nach außen, j von unten → [Farbe, Tiefe]
  const lamp = (i, j) => {
    const mid = (i === 2 || i === 3) && (j === 1 || j === 2);
    if (light === 'led') return j % 2 ? [C.INTAKE, 1] : [C.LED, 0];                          // zwei Lichtleisten
    if (light === 'xenon') return mid ? [C.LED, 0] : i > 0 && i < 5 ? ((i === 1 || i === 4) && (j === 0 || j === 3) ? [C.CHROME, 1] : [C.LAMPL, 0]) : [C.INTAKE, 1];
    return i === 0 || i === 5 ? [C.CHROME, 0] : mid ? [C.LED, 1] : [i % 2 ? C.LAMPL : C.LENSG, 1];
  };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const [id, d] = lamp(i, j); for (let k = d; k < 2; k++) pop.lamp.set((i - 3) + ',' + j + ',' + (1 - k), id); }
  pop.lampX = (POP.x0 + POP.x1) / 2; pop.lampY = yh - 4 * r; pop.lampZ = zh + (nz - 2) * r - 2 / 32 - 0.012;
  for (const s of [1, -1]) for (let i = 0; i < nx; i++) for (let c = 1; c < nz - 1; c++) {
    const x = s * (X0 + (i + 0.5) * r), z = zh + (c + 0.5) * r, id = idAt(x, z), side = i === 0 || i === nx - 1, k = nz - 3 - c; // k = Voxel hinter der Leuchtenfläche
    const set = (q, v) => unit.set(key(x, yh - (q + 0.5) * r, z), v);
    set(0, id); if (k < 0) continue;                                                      // Deckel steht vorn 1 Voxel über
    for (let q = 1; q < 5; q++) if (side) set(q, id); else if (k === 2 || (k < 2 && q === 4)) set(q, C.HOUSING);   // vorn offen für die Leuchte
  }
  pop.yh = yh; pop.zh = zh; pop.ang = POP.ang;
}

export const NSX_FORM = { cabin, details, wing, mirror, grooves };
