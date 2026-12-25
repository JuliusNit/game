// Nissan 180SX (RPS13, Typ II ab 1991) als Serienmodell nach Fotos (Julius, 2026-12-25): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,52 Bug.
// Seitenlinie aus einem reinen Seitenfoto gemessen (Radmitten als Maßstab). Alles in 24 Voxel/m, nur Tuningteile (auch die Leuchte im Klappscheinwerfer) sind feiner.
import { CLAMP, inPoly, segD, formTools, lampLayers, seamTools, popLids, pocketTool, closeSheet, innenblech } from './formTools.js';

const V = 1 / 24, DOME = 0.2;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
// Klappscheinwerfer: Deckel zwischen Haube und Kotflügel, vorn auf der Oberkante der Stoßstange (z auf dem Raster ab −0,34)
const POP = { c0: 8, c1: 16, z0: 102 * V - 0.34, z1: 111 * V - 0.34, ang: 0.6 };
const inPop = (c, z) => c >= POP.c0 && c <= POP.c1 && z > POP.z0 && z < POP.z1;

export const SX180 = {
  form: 'sx180', popup: true, fugeWand: true, vox24: true, archTight: true, wellArc: true, wingGap: true, name: 'Nissan 180SX', L: 4.52, W: 1.69, rOH: 1.035, belt: 0.72, deck: 0.78, hoodF: 0.46, cab: [0.5, 1.45, 2.3, 3.03], roof: 1.15, rc: 0.38,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.42, x1: 0.8, top: 0.375, bot: 0.2917 }, rim: 'sx7', tips: 'single', tipSet: [[[0.5, 0.062]], [1]], tipY: 0.09, tipZ: 0.06, tipEnd: 0.4, spoiler: 'form', bay: 'front', lens: 0xd2dade, tailLens: 0x8a1014, glass: 0x27323a, seat: 0x35373b,
  archTrim: 0, rbot: 0.08, sill: 0.02, round: 0.1, crown: 0.045, cornerBoost: 0.08, dome: DOME, rcF: 0.6, roofCrown: 0.03, endR: 0.1, endRr: 0.1, hoodNose: 0.25, frontRecess: true,
  plan: [[0, 0.82], [0.9, 0.845], [1.5, 0.838], [2.3, 0.835], [3.0, 0.84], [3.5, 0.845], [4.52, 0.83]],
  // Lichtkante auf Höhe des Türgriffs: darunter steht die Flanke einen Voxel weiter außen
  sect: [[0, 0.05], [0.08, 0.03], [0.14, 0.01], [0.25, 0], [0.5416, 0.002], [0.5418, 0.03], [0.6, 0.04], [0.7, 0.068], [0.8, 0.11]],
  cabProf: [[0, 0.905], [0.3, 0.84], [0.6, 0.765], [0.8, 0.7], [0.9, 0.645], [0.97, 0.55], [1, 0.42]],
  noseIn: [[0, 0.1], [0.0833, 0.06], [0.25, 0.045], [0.2501, 0.005], [0.33, 0], [0.4167, 0.012], [0.4583, 0.045], [0.5, 0.1], [0.56, 0.24]],
  // Stoßstange steht hinten vor den Leuchten; unten endet sie über dem Endrohr, mit Heck-Bodykit gerade (tailKit)
  tailIn: [[0, 0.6], [0.0833, 0.6], [0.0834, 0.09], [0.125, 0.06], [0.2, 0.03], [0.25, 0.012], [0.29, 0], [0.4167, 0], [0.4583, 0.025], [0.4584, 0.1], [0.66, 0.1], [0.72, 0.115], [0.76, 0.15], [0.82, 0.24]],
  tailKit: [[0, 0.12], [0.0833, 0.09], [0.125, 0.06], [0.2, 0.03], [0.25, 0.012], [0.29, 0], [0.4167, 0], [0.4583, 0.025], [0.4584, 0.1], [0.66, 0.1], [0.72, 0.115], [0.76, 0.15], [0.82, 0.24]],
  lid: [[0, 0.6], [0.5, 0.6], [3.03, 0.7], [3.5, 0.62], [3.88, 0.5], [3.91, 0.33], [4.52, 0.33]],
  topProf: [[0, 0.72], [0.1, 0.748], [0.25, 0.775], [0.46, 0.795], [0.65, 0.79], [1.1, 0.76], [1.7, 0.735], [2.3, 0.725], [3.03, 0.722], [3.3, 0.706], [3.55, 0.678], [3.8, 0.635], [4.0, 0.592], [4.15, 0.553], [4.3, 0.505], [4.42, 0.46], [4.52, 0.4]],
  roofProf: [[0.46, 0.797], [0.6, 0.868], [0.76, 0.945], [0.95, 1.012], [1.15, 1.066], [1.45, 1.125], [1.65, 1.15], [1.95, 1.158], [2.15, 1.15], [2.32, 1.103], [2.5, 1.015], [2.75, 0.873], [3.03, 0.722]],
  strutLow: 0.06, tailC: [0.55, 0.56], mufZ: 0.3,
};

// Türscheibe und hintere Seitenscheibe, dazwischen die breite schwarze Säule; das vordere Drittel hinten ist schwarz abgedeckt, [z, y]
const DOOR = [[2.76, 0.715], [2.5, 0.89], [2.36, 0.97], [2.22, 1.0], [1.75, 1.0], [1.71, 0.72]];
const QUART = [[1.44, 0.74], [1.46, 1.03], [1.3, 0.985], [1.1, 0.925], [0.72, 0.8], [0.8, 0.785], [1.2, 0.755]];
function cabin(C, { ax, y, z, hwc, eT, top, r, roofId }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && (inPoly(DOOR, z, y) || inPoly(QUART, z, y))) return C.GLASS;
  if (z + k > 2.34) return ax < hwc - 0.09 && y > top + 0.03 ? C.GLASS : C.TRIM;                     // Frontscheibe, A-Säulen schwarz
  const zr = z - k * 0.45;
  if (zr < 1.4) return ax < hwc - 0.085 && y > top + 0.025 ? C.GLASS : C.TRIM;                         // große Heckscheibe mit schwarzem Rand
  return (eT || y > 1.09) && ax < hwc - 0.02 && y > 1.05 ? roofId : C.TRIM;                           // Dach in Wagenfarbe, Türrahmen schwarz
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, upper } = K, T = formTools(K), { mapF, mapB, front, back } = T;
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6;
  const lamp = lampLayers(K, V), pocket = pocketTool(K, T);
  closeSheet(K, 14.5 * V, 2.95, 4.3, 0.45);

  // --- Front ---
  if (!KF) {
    const f0 = front(GX / 2, 7);
    // Kühleröffnung unter dem Kennzeichen: 5 Voxel tief, hinten der Kühler. Außen die Schlitze mit waagrechten Lamellen
    pocket(mapF, (c, j) => {
      if (c <= 8 && j >= 2 && j <= 5) return c === 8 && (j === 2 || j === 5) ? null : [c % 2 ? C.IC : C.HUB, 5];
      return c >= 11 && c <= 14 && j >= 3 && j <= 5 ? [C.INTAKE, j === 4 ? 1 : 3] : null; });
    // Kennzeichen steht einen Voxel vor der Stoßstange
    if (full) for (let iy = 6; iy <= 9; iy++) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c > 3) continue;
      const f = front(ix, iy), txt = (iy === 7 || iy === 8) && c < 3 && '101101'[Math.floor(X(ix) / V + 1e-6) + 3] === '1';
      for (let iz = f + 1; iz <= Math.max(f + 1, f0 + 1); iz++) reg[I(ix, iy, iz)] = 100 + (txt ? C.PLATETXT : C.PLATE); }
    // Schwarze Unterlippe
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, 0, iz)] === 1 && Zp(iz) > 3.95) reg[I(ix, 0, iz)] = 100 + C.TRIM;
  }
  // Blinker (innen, orange) und Standlicht (außen, klar): Glas, dahinter Hohlraum mit Birne vor dem Reflektor
  lamp(7, 8, (c, z) => z > 4.1 && c >= 10 && c <= 17, 3, (l, c) => {
    if (l === 0) return c <= 13 ? C.BLENS : C.LENS;
    if (c <= 13) return C.BLINK;
    return l === 1 ? (c === 15 ? C.LED : 0) : C.CHROME; });
  // Seitenleuchte vor dem Vorderrad: oranges Glas vor Leuchtkörper
  if (!KF) lamp(8, 8, (c, z) => c > 17 && z > 3.93 && z < 4.05, 2, (l) => (l ? C.BLINK : C.BLENS));

  // --- Heck: Leuchtenband über die ganze Breite. Oben rot, außen darunter orange, in der Mitte die Blende mit zwei Rückfahrlichtern ---
  lamp(11, 15, (c, z, j) => z < 0.33 && (j >= 13 || c >= (j === 12 ? 10 : 11)), 3, (l, c, j) => {
    if (j <= 12) return l === 0 ? C.BLENS : l === 1 && c % 3 === 0 ? 0 : C.BLINK;
    if (c === 9) return C.HOUSING;                                                                     // Steg zwischen Leuchte und Blende
    if (c < 9) return j === 14 && (c === 6 || c === 7) ? (l ? C.REVERSE : C.LENS) : l === 0 ? C.TLENS : C.TAIL2;
    return l === 0 ? C.TLENS : l === 1 && j === 13 ? C.TAIL2 : C.TAIL; });
  // Kofferraumabdeckung unter der Heckscheibe (verdeckt Radhäuser und Federbeine)
  const sh = Math.floor(17.5 * V / r);
  for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.45 && Zp(iz) < 1.4) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.68 && reg[I(ix, sh, iz)]) { let q = sh + 1; while (reg[I(ix, q, iz)]) q++; if (q > sh + 2) reg[I(ix, sh, iz)] = 100 + C.TRIM; }
  if (!KR) {
    // Kennzeichen in seiner Mulde in der Stoßstange
    pocket(mapB, (c, j, x) => (c <= 5 && j >= 3 && j <= 7 ? [c > 3 || j === 7 ? 0 : (j === 4 || j === 5) && c < 3 && '101101'[2 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 2] : null), upper);
  }
}

// Serienspoiler: flaches Blatt über dem Heckdeckel, außen auf den Deckel heruntergezogen, in der Mitte Luft darunter und die dritte Bremsleuchte
function wing({ put, r, upper, C }) {
  const set = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let x = r / 2; x < 0.665; x += r / 2) for (let z = 0.02; z < 0.36; z += r / 2) {
    const c = Math.max(0, x - 0.4), z0 = 0.05 + (0.4 - Math.sqrt(Math.max(0, 0.16 - c * c))) * 0.6;
    if (z < z0 || z > 0.3) continue;
    const y1 = x > 0.58 ? 0.8125 : 0.854;
    set(x, y1, z, upper);
    if (x > 0.5 && z > 0.13) for (let y = 0.73; y < y1; y += r / 2) set(x, y, z, upper);
  }
  for (let x = r / 2; x < 3 * V; x += r / 2) for (const z of [0.1875, 0.23]) for (const y of [0.77, 0.8125]) set(x, y, z, z < 0.2 ? C.TAIL : C.HOUSING);
}

// Spiegel: glattes Gehäuse auf schwarzem Fuß im Fensterdreieck, Glas nach hinten
function mirror({ put, r, C }) {
  const both = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let y = 0.74; y < 0.9; y += r / 2) for (let x = 0.8; x < 1.0; x += r / 2) for (let z = 2.52; z < 2.68; z += r / 2) {
    const u = CLAMP((z - 2.57) / 0.1, 0, 1), e = Math.max(0, Math.abs(x - 0.9) - 0.06 + u * 0.03) ** 2 + Math.max(0, Math.abs(y - 0.8125) - 0.03 + u * 0.025) ** 2;
    if (e < 0.0016) both(x, y, z, z < 2.52 + r && e < 0.0003 ? C.CHROME : C.TRIM); }
  for (let x = 0.7; x < 0.86; x += r / 2) for (const z of [2.6, 2.64]) both(x, 0.755, z, C.TRIM);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), schwarze Zierlinie, Türgriffe in ihrer Mulde, Klappscheinwerfer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, sideKit, fein } = K;
  const { zc, yc, groove, walls, outer, topOf, rim, arm } = seamTools(K, (x, z) => inPop(col(x), z));
  const full = Math.abs(r - V) < 1e-6, dF = zc(2.92), lo = yc(sideKit ? 0.24 : 0.12), zS = zc(4.1), zR = zc(0.29);
  const LINES = [[[2.85, 0.8], [dF, 0.62], [dF, lo], [1.86, lo], [1.76, 0.22], [1.7, 0.4], [zc(1.67), 0.6], [zc(1.67), 0.8]],        // Tür: hinten unten im Bogen hoch
    ...(KR ? [] : [[[0.05, yc(0.47)], [zR, yc(0.47)], [zR, 0.1]]]),                                                             // Stoßstange hinten
    ...(KF ? [] : [[[zS, 0.6], [zS, 0.05]], [[zS, yc(0.47)], [4.34, yc(0.47)]]])];                                              // Stoßstange vorn
  const strip = yc(0.27), sLo = sideKit ? 9 : 0;                                                                              // schwarze Zierlinie rundum
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.8; iy++) { const y = Y(iy), z = Zp(iz);
    const ix = outer(iy, iz, s); if (ix < 0 || Math.abs(X(ix)) < 0.5 || (z > 3 && inPop(col(X(ix)), z) && y > 0.48)) continue;
    if (full && col(y) === 13 && z > 1.76 && z < 1.93 && reg[I(ix, iy, iz)] === 1) { if (z < 1.8) g.set(ix, iy, iz, C.TRIM); else groove(ix, iy, iz, [-s, 0, 0], C.TRIM); continue; }   // Türgriff mit Schloss
    const tz = Math.round(Math.abs(z - zc(0.73)) / r), ty = Math.round(Math.abs(y - yc(0.63)) / r), tank = s < 0 && Math.max(tz, ty) === 2 && tz + ty < 4;   // Tankdeckel rechts
    if (tank || LINES.some((P) => segD(P, z, y) < r * 0.5)) groove(ix, iy, iz, [-s, 0, 0]);
    else if (Math.abs(y - strip) < r / 2 && !(z < 1.035 ? KR : z > 3.51 ? KF : sLo) && z > 0.25 && z < 4.2) groove(ix, iy, iz, [-s, 0, 0], C.TRIM); }
  // Zierlinie quer über die Heckstoßstange bis an die Kennzeichenmulde
  if (!KR) for (let iy = 0; iy < GY; iy++) if (Math.abs(Y(iy) - strip) < 1e-6) for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)); if (ax > 0.8 || col(ax) < 7) continue;
    let iz = 0; while (iz < GZ / 2 && !g.get(ix, iy, iz)) iz++; groove(ix, iy, iz, [0, 0, 1], C.TRIM); }
  // Haube und Heckklappe
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.95, 4.3);
  rim((x) => Math.abs(x) < 0.6, 0.12, 0.5);
  // Emblem auf der Nase, Scheibenwischer flach auf den Scheiben
  const nose = Math.floor((4.3 + PAD) / r); for (const ix of [GX / 2 - 1, GX / 2]) { const iy = topOf(ix, nose); if (iy > 0) g.set(ix, iy, nose, C.CHROME); }
  arm(0.55, 2.86, -0.02, 2.94); arm(-0.08, 2.94, -0.6, 2.82); arm(0, 0.56, 0.42, 0.78);

  if (!full) { rim((x, z) => inPop(col(x), z) && Math.abs(x) > POP.c0 * V + r && Math.abs(x) < (POP.c1 + 1) * V - r && z > POP.z0 + r && z < POP.z1 - r, 3, 4.4); return; }   // grobe Stufe: Deckel nur als Fuge
  // Klappscheinwerfer: eckige Leuchte (Tuning-Teil, 32/m) im schwarzen Rahmen
  popLids(K, POP, walls, { H: 6, rise: 2, NX: 7, NY: 4, sideId: C.HOUSING, leuchte: (i, j, light) => {
    if (light === 'led') return j % 2 ? [C.INTAKE, 1] : [C.LED, 0];
    const mid = i > 1 && i < 5 && (j === 1 || j === 2);
    if (light === 'xenon') return mid ? [C.LED, 0] : [(i + j) % 2 ? C.CHROME : C.LAMPL, 1];
    return mid ? [C.LED, 0] : [i % 2 ? C.LAMPL : C.LENSG, 1]; } });
  innenblech(K, POP, { z0: 0.5, z1: 3.04, yMin: 0.42 });
  // Eingefahrene Antenne links hinten auf dem Kotflügel
  if (K.pop) { const xa = 0.7, za = 0.56, y0 = (topOf(Math.floor(xa / r + GX / 2), Math.floor((za + PAD) / r)) + 1) * r; for (let y = y0 + 1 / 96; y < y0 + 0.06; y += 1 / 48) fein(xa, y, za, C.TRIM); }
}

export const SX180_FORM = { cabin, details, wing, mirror, grooves };
