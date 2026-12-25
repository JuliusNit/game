// Audi Sport Quattro (1984, Straßenversion) nach Fotos (Julius, 2026-12-25): Seitenlinie am Seitenfoto ausgemessen (Radstand 2,204 m = Maßstab,
// Radebene und Wagenmitte getrennt entzerrt). Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,16 Bug. Alles in 24 Voxel/m; nur Tuningteile und Räder sind feiner.
import { inPoly, segD, formTools, lampLayers, seamTools, pocketTool, closeSheet } from './formTools.js';

const V = 1 / 24, DOME = 0.14;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
const mix = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u; };

// Flanke: Tür schmal mit ausgestelltem Schweller, davor und dahinter die breiten, eckigen Kotflügel mit flacher Oberkante (Zeile 15, so tief wie es der Reifen beim tiefsten Fahrwerk erlaubt)
function flank(z, y) {
  const j = col(y), tuer = j < 2 ? 0.06 : j < 4 ? 0.012 : j < 14 ? 0.045 : 0.09, backe = j < 2 ? 0.06 : j < 16 ? 0 : 0.09;
  const k = Math.max(mix(2.72, 2.88, z), mix(1.56, 1.46, z));
  return tuer + (Math.min(tuer, backe) - tuer) * k;
}

export const QUATTRO = {
  form: 'quattro', fugeWand: true, vox24: true, archTight: true, wellArc: true, noFall: true, wingGap: true, rearSeat: true, name: 'Audi Sport Quattro', L: 4.16, W: 1.74, rOH: 1.0, belt: 0.735, deck: 0.76, hoodF: 0.58, cab: [0.3, 1.15, 2.25, 2.86], roof: 1.172, rc: 0.1,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.45, x1: 0.72, top: 0.5417, bot: 0.375 }, rim: 'ronal15', rimColor: 0xefeee6, tips: 'single', tipSet: [[[0.28, 0.062], [0.43, 0.062]], [1]], tipY: 0.0625, tipZ: 0.06, tipEnd: 0.3, spoiler: 'form', bay: 'front', lens: 0xc6d2da, tailLens: 0x3a2022, glass: 0x27323a, seat: 0x2a2b2f,
  archTrim: 0, rbot: 0.03, sill: 0.02, round: 0.06, crown: 0.004, hood: (ax) => 0.036 * mix(0.5, 0.72, ax), cornerBoost: 0.02, dome: DOME, rcF: 0.08, roofCrown: 0.02, endR: 0.1, endRr: 0.1, hoodNose: 0.14, lipMax: 0.625, flank,
  lampCell: (ax, y, z) => y > 0.37 && y < 0.5833 && z > 3.8, frontRecess: true,   // Bug mit Grill und Scheinwerfern bleibt beim Öffnen der Haube stehen
  plan: [[0, 0.85], [0.35, 0.87], [3.64, 0.87], [3.9, 0.82], [4.02, 0.785], [4.16, 0.76]],
  cabProf: [[0, 0.89], [0.25, 0.835], [0.5, 0.785], [0.75, 0.735], [0.88, 0.7], [0.95, 0.65], [1, 0.55]],
  // Bug: Stoßstange vorn, Grill mit Scheinwerfern 6 cm zurück, darüber die Haubenkante
  noseIn: [[0, 0.16], [0.0832, 0.16], [0.0833, 0.03], [0.25, 0], [0.3749, 0.01], [0.375, 0.06], [0.5416, 0.075], [0.5417, 0.07], [0.5833, 0.085], [0.625, 0.17], [0.7, 0.36]],
  // Heck: Stoßstange unten offen über dem Auspuff, schwarze Leiste (Zeile 7, 8), Leuchtenband 11 bis 16
  tailIn: [[0, 0.33], [0.0832, 0.33], [0.0833, 0.05], [0.2, 0.02], [0.2917, 0], [0.4166, 0], [0.4167, 0.07], [0.7, 0.115], [0.75, 0.13], [0.8, 0.2]],
  tailKit: [[0, 0.12], [0.0833, 0.05], [0.2, 0.02], [0.2917, 0], [0.4166, 0], [0.4167, 0.07], [0.7, 0.115], [0.75, 0.13], [0.8, 0.2]],
  bow: (ax) => 0.15 * (ax / 0.76) ** 3, bowR: (ax) => 0.06 * (ax / 0.85) ** 4,
  lid: [[0, 0.6], [2.86, 0.71], [3.7, 0.71], [4.16, 0.69]],
  topProf: [[0, 0.74], [0.1, 0.752], [0.3, 0.765], [1.0, 0.755], [2.0, 0.742], [2.86, 0.735], [3.4, 0.705], [3.8, 0.665], [4.0, 0.63], [4.08, 0.6], [4.16, 0.57]],
  roofProf: [[0.3, 0.77], [1.1, 1.118], [1.2, 1.16], [1.35, 1.17], [1.65, 1.174], [1.95, 1.17], [2.12, 1.16], [2.26, 1.112], [2.86, 0.735]],
  tailC: [0.5, 0.5], mufZ: 0.3,
};

// Schwarzer Fensterrahmen, darin Türscheibe und hintere Seitenscheibe, [z, y]
const FRAME = [[2.62, 0.72], [2.12, 1.13], [1.22, 1.13], [0.8, 0.72]], DOOR = [[2.48, 0.75], [2.07, 1.085], [1.6, 1.085], [1.61, 0.75]], QUART = [[1.5, 0.75], [1.49, 1.085], [1.25, 1.085], [0.9, 0.75]];
function cabin(C, { ax, y, z, hwc, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.09 && inPoly(FRAME, z, y)) return inPoly(DOOR, z, y) || inPoly(QUART, z, y) ? C.GLASS : C.TRIM;
  if (z + k > 2.26 && y < 1.15) { const e = hwc - 0.05; return ax > e ? upper : ax > e - r || y < top + 0.03 || z + k < 2.26 + r ? C.TRIM : C.GLASS; }   // Frontscheibe mit schwarzem Rand, A-Säulen in Wagenfarbe
  const zr = z - k * 0.45, e = hwc - 0.12;                                                                     // Heckscheibe, breite C-Säulen in Wagenfarbe
  if (zr < 1.06 && ax < e && y > top) return ax > e - r || zr > 1.06 - r || y < top + 0.03 ? C.TRIM : C.GLASS;
  const q = QUATTRO.roofProf, i = Math.max(1, q.findIndex(([a]) => a >= zr)), [a, b] = q[i - 1], [d, f] = q[i], haut = b + (f - b) * (zr - a) / (d - a);
  if (ax < hwc - 0.06 && y < haut - 0.02 - 1.6 * r) return C.TRIM;                                              // Innenseite von Dach und Säulen
  return y > 1.1 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, KFe, sideKit, upper, st } = K, T = formTools(K), { mapF, mapB, front, back } = T;
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, body = (i) => reg[i] === 1, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const lamp = lampLayers(K, V), pocket = pocketTool(K, T);
  // Außenhaut einer Zone färben, zwei Schichten dick
  const skin = (j0, j1, zone, id) => { const c = []; for (let iy = 0; iy < GY - 1; iy++) { if (J(iy) < j0 || J(iy) > j1) continue; for (let iz = 2; iz < GZ - 2; iz++) for (let ix = 2; ix < GX - 2; ix++) if (body(I(ix, iy, iz)) && zone(col(X(ix)), Zp(iz), J(iy)) && [1, 2].some((k) => N4.some(([a, e]) => !reg[I(ix + a * k, iy, iz + e * k)]))) c.push(I(ix, iy, iz)); } for (const i of c) reg[i] = 100 + id; };
  closeSheet(K, 13.5 * V, 2.7, 3.95, 0.45);

  // Unterste zwei Zeilen: zurückgesetzter schwarzer Unterboden, die lackierten Teile enden darüber (wie auf den Fotos, 22 cm über dem Boden)
  skin(0, 1, (c, z) => !(z > 3.3 ? KF : z < 1 ? KR : sideKit), C.TRIM);

  // --- Bug: schwarzer Grillrahmen läuft außen um die Ecke; Scheinwerfer: Klarglas, dahinter Hohlraum mit Birne vor dem Chromreflektor ---
  skin(9, 12, (c, z) => c >= 17 && z > 3.93, C.TRIM);
  lamp(9, 12, (c, z) => z > 3.75 && c >= 11 && c <= 16, 4, (l, c, j) => {
    if (l === 0) return C.LENS;
    const mid = (j === 10 || j === 11) && (c === 13 || c === 14);
    if (l === 1) return 0;
    return l === 2 ? (mid ? C.LED : c === 11 || c === 16 || j === 9 || j === 12 ? C.CHROME : 0) : mid ? C.LAMPL : C.CHROME; });
  const f0 = new Map(); for (let iy = 0; iy < GY; iy++) if (J(iy) >= 1 && J(iy) <= 13) for (let ix = 0; ix < GX; ix++) f0.set(ix + ',' + iy, front(ix, iy));
  const vorn = (ix, iy, d, id) => { const f = f0.get(ix + ',' + iy); if (f > 0) reg[I(ix, iy, f - d)] = 100 + id; };
  // Kühlergrill: drei Voxel tief, waagrechte Lamellen und zwei Stege, davor die vier Ringe (4 × 4 Voxel, kleiner sind sie in 24 Voxel/m nicht als Ringe lesbar)
  pocket(mapF, (c, j) => (j >= 9 && j <= 12 && c <= 10 ? [C.GRILLE, 3] : null), C.TRIM);
  if (full) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c > 10) continue;
    for (let iy = 9; iy <= 12; iy++) { if (iy % 2 || c === 7) vorn(ix, iy, 1, C.HOUSING); if (iy % 2 || c === 7) vorn(ix, iy, 2, C.GRILLE); }
    const n = ix - GX / 2 + 6; if (n >= 0 && n <= 12) for (let iy = 9; iy <= 12; iy++) if ((iy === 9 || iy === 12) === (n % 3 > 0)) { vorn(ix, iy, 0, C.CHROME); vorn(ix, iy, 1, C.HOUSING); vorn(ix, iy, 2, C.GRILLE); } }
  if (!KF) {
    // Stoßstange: oben drei Einlässe mit Gitter, unten drei flache mit Lamelle, dazwischen Stege in Wagenfarbe
    pocket(mapF, (c, j) => { const feld = c <= 3 || (c >= 5 && c <= (j === 3 ? 12 : j === 4 ? 14 : 13)); if (!feld) return null;
      return j === 6 || j === 7 ? [j === 6 ? C.TRIM : C.GRILLE, 2] : j === 3 || j === 4 ? [C.INTAKE, 3] : null; });
    if (full) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c <= 3 || (c >= 5 && c <= 12)) vorn(ix, 3, 2, C.TRIM); }
  }
  // Blinker orange um die Ecke: Glas vor Leuchtkörper
  if (!KF) lamp(6, 7, (c, z) => c >= 15 && z > 3.94, 2, (l) => (l ? C.BLINK : C.BLENS));
  // Drei Schlitze vorn in der Haubenkante
  pocket(mapF, (c, j) => (j === 14 && c <= 8 && c !== 4 ? [C.GRILLE, 1] : null));

  // --- Heck: Leuchten hinter dunklem Glas (oben orange, Mitte Rückfahrlicht, unten rot), dazwischen die schwarze Blende mit Lamellen ---
  const hinten = (c, z) => z < 0.3 && c <= 16;
  lamp(11, 16, (c, z) => z < 0.24 && c >= 17, 3, (l, c, j) => (l === 0 ? (j >= 15 ? C.BLENS : C.TLENS) : l === 1 && j !== 13 ? 0 : j >= 15 ? C.HOUSING : j === 14 ? C.LENSG : l === 1 ? C.TAIL2 : j === 12 && c === 18 ? C.TAIL : C.TAIL2));
  skin(11, 16, hinten, C.TRIM);
  const b0 = new Map(); for (let iy = 0; iy < GY; iy++) if (J(iy) >= 11 && J(iy) <= 16) for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= 16) b0.set(ix + ',' + iy, back(ix, iy));
  if (full) for (const [k, f] of b0) { const [ix, iy] = k.split(',').map(Number), c = col(X(ix)), n = ix - GX / 2 + 4; if (f < 0) continue;
    if (c <= 4 && iy >= 13) { reg[I(ix, iy, f)] = 0; const p = n >= 0 && n <= 7 && iy <= 15; reg[I(ix, iy, f + 1)] = 100 + (p ? (iy === 14 && '01101110'[7 - n] === '1' ? C.PLATETXT : C.PLATE) : C.INTAKE); reg[I(ix, iy, f + 2)] = 100 + C.TRIM; }   // Kennzeichen in seiner Mulde
    else if (c >= 7 && c <= 16 && (iy === 14 || iy === 16)) { reg[I(ix, iy, f)] = 0; reg[I(ix, iy, f + 1)] = 100 + C.INTAKE; }                    // Lamellen
    else if (c >= 7 && iy === 15) reg[I(ix, iy, f)] = 100 + C.HOUSING; }
  if (!KR) {
    skin(7, 8, (c, z) => z < 0.2, C.TRIM);                                                                      // schwarze Stoßleiste mit roten Rückstrahlern
    for (let iy = 0; iy < GY; iy++) if (J(iy) === 7) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c >= 14 && c <= 16) { const f = back(ix, iy); if (f > 0) reg[I(ix, iy, f)] = 100 + C.TAIL2; } }
    for (let iy = 0; iy < GY; iy++) if (J(iy) === 2) for (let iz = 0; iz < GZ; iz++) if (Zp(iz) < 0.45) for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= 10 && body(I(ix, iy, iz))) reg[I(ix, iy, iz)] = 0;   // Ausschnitt über dem Auspuff
  }
  // Kofferraumabdeckung unter der Heckscheibe (verdeckt Radhäuser und Federbeine)
  const sh = Math.floor(17.5 * V / r);
  for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.36 && Zp(iz) < 1.15) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.72 && reg[I(ix, sh, iz)]) { let q = sh + 1; while (reg[I(ix, q, iz)]) q++; if (q > sh + 2) reg[I(ix, sh, iz)] = 100 + C.TRIM; }

  // --- Seite: schwarzes Gitter hinter dem Seitenfenster und Mulde vor dem Hinterrad ---
  const MULDE = [[1.54, 0.4], [1.36, 0.4], [1.36, 0.34], [1.44, 0.16], [1.5, 0.16]];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) { const z = Zp(iz), y = Y(iy);
    const gitter = J(iy) === 16 && z > 0.17 && z < 0.74, mulde = !sideKit && !KFe && !st.flare && inPoly(MULDE, z, y); if (!gitter && !mulde) continue;
    for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { if (!body(I(ix, iy, iz))) break;
      if (gitter) { reg[I(ix, iy, iz)] = 0; reg[I(ix - s, iy, iz)] = 100 + (iz % 2 ? C.TRIM : C.INTAKE); }
      else { const d = 2; for (let q = 0; q < d; q++) reg[I(ix - s * q, iy, iz)] = 0; reg[I(ix - s * d, iy, iz)] = 100 + C.PAINT2; }
      break; } }
}

// Schwarzer Heckspoiler: Blatt steigt nach hinten an, steht außen auf zwei Füßen, dazwischen Luft
function wing({ put, r, C }) {
  for (let x = r / 2; x < 0.72; x += r / 2) for (let z = 0.05; z < 0.34; z += r / 2) {
    const y1 = 0.875 - (z - 0.05) * 0.16, fuss = x > 0.62;
    for (let y = fuss ? 0.74 : y1; y <= y1 + 1e-6; y += r / 2) { put(x, y, z, C.TRIM); put(-x, y, z, C.TRIM); }
  }
}

// Eckiger schwarzer Spiegel im Fensterdreieck, Glas nach hinten
function mirror({ put, r, C }) {
  const two = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let x = 0.815; x < 1.0; x += r / 2) for (let y = 0.735; y < 0.86; y += r / 2) for (let z = 2.46; z < 2.58; z += r / 2) {
    if (z > 2.54 && (x > 0.96 || y > 0.84)) continue;
    two(x, y, z, z < 2.46 + r * 0.6 && x > 0.84 && x < 0.95 && y > 0.76 && y < 0.83 ? C.CHROME : C.TRIM); }
  for (let x = 0.7; x < 0.84; x += r / 2) for (const z of [2.52, 2.56]) two(x, 0.77, z, C.TRIM);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), Türgriffe, Wischer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GZ, PAD, r, C, inLid, lidOpen, sideKit, KF, KR } = K, { zc, yc, groove, outer, rim, arm } = seamTools(K), full = Math.abs(r - V) < 1e-6;
  const lo = yc(sideKit ? 0.27 : 0.15), zA = zc(2.7), zS = zc(3.9), zH = zc(0.2);
  const LINES = [[[zA, 0.72], [zA, lo], [1.6, lo], [1.6, 0.4], [1.545, 0.6], [1.545, 0.72]],                          // Tür
    ...(KF ? [] : [[[zS, 0.6], [zS, 0.02]]]), ...(KR ? [] : [[[0.05, yc(0.43)], [zH, yc(0.43)], [zH, 0.1]]])];        // Stoßstangen
  const t0 = zc(0.52), t1 = zc(0.68), u0 = yc(0.52), u1 = yc(0.65), TANK = [[t0, u0], [t0, u1], [t1, u1], [t1, u0]];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.74; iy++) { const y = Y(iy), z = Zp(iz);
    const tank = s < 0 && segD(TANK, z, y, true) < r * 0.45;                                                          // Tankdeckel rechts
    if (!tank && !LINES.some((P) => segD(P, z, y) < r * 0.5)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0], C.GAP, true); }
  // Türgriffe: schwarzer Bügel steht vor, darunter die Griffmulde
  if (full) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const iz = Math.floor((1.61 + PAD) / r) + i, ix = outer(15, iz, s); if (ix < 0) continue;
    g.set(ix + s, 15, iz, C.TRIM);
    if (i > 0 && i < 4) { const q = outer(14, iz, s); if (reg[I(q, 14, iz)] === 1) { g.set(q, 14, iz, 0); g.set(q - s, 14, iz, C.TRIM); } } }
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.65, 3.98);                                                       // Haube: vorn schließt sie am Grill ab, dort keine Fuge
  arm(0.5, 2.72, -0.04, 2.8); arm(-0.06, 2.8, -0.58, 2.7); arm(0, 0.42, -0.42, 0.5);
}

export const QUATTRO_FORM = { cabin, details, wing, mirror, grooves };
