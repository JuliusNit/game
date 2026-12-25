// Subaru Impreza 22B STi (1998) nach Fotos (Julius, 2026-12-25): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,365 Bug.
// Seitenlinie aus dem Seitenfoto gemessen (Radstand als Maßstab, Perspektive herausgerechnet). Alles in 24 Voxel/m, nur Räder 48.
import { CLAMP, inPoly, segD, formTools, lampLayers, seamTools, pocketTool, closeSheet, innenblech } from './formTools.js';

const V = 1 / 24, DOME = 0.13;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
const TOP = [[0, 0.76], [0.12, 0.79], [0.22, 0.822], [0.4, 0.832], [0.6, 0.835], [0.8, 0.826], [1.0, 0.79], [1.7, 0.757], [2.4, 0.74], [2.9, 0.735], [3.05, 0.768], [3.2, 0.758], [3.4, 0.737], [3.6, 0.71], [3.8, 0.673], [3.9, 0.651], [4.0, 0.626], [4.1, 0.594], [4.17, 0.565], [4.23, 0.535], [4.27, 0.49], [4.365, 0.41]];
// Haubenhutze (Ladeluftkühler): Dach waagrecht, läuft hinten in die Haube aus. Vorderkante auf dem Raster (z ab −0,34)
const SC = { z1: 94 * V - 0.34, z0: 3.13, x: 7 * V, y: 0.785 };
const VENT = { c0: 9, c1: 13, z0: 96 * V - 0.34, z1: 99 * V - 0.34 };   // Luftauslässe links und rechts davor
const LAMP_Z = 3.985;                                    // hinteres Ende der Scheinwerfer an der Seite
const inLamp = (c, j) => j >= 10 && j <= 12 && c >= [9, 10, 13][j - 10];

export const IMPREZA = {
  form: 'impreza', fugeWand: true, vox24: true, archTight: true, wellArc: true, wingGap: true, name: 'Subaru Impreza 22B', L: 4.365, W: 1.77, rOH: 0.915, belt: 0.75, deck: 0.83, hoodF: 0.53, cab: [0.76, 1.4, 2.4, 3.05], roof: 1.255, rc: 0.3,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.375, x1: 0.8333, top: 0.5417, bot: 0.4167 }, rim: 'bbs22', rimColor: 0xc49a45, caliper: 0xc8141c, tips: 'single', tipSet: [[[0.39, 0.08]], [1]], tipY: 0.1, tipZ: 0.03, tipEnd: 0.5, spoiler: 'form', bay: 'front', lens: 0xdde6ec, tailLens: 0x9a1016, glass: 0x27323a, seat: 0x23262c,
  archTrim: 0, rbot: 0.05, sill: 0.02, round: 0.12, crown: 0.045, cornerBoost: 0.06, dome: DOME, rcF: 0.36, roofCrown: 0.03, endR: 0.1, endRr: 0.1, hoodNose: -0.1, frontRecess: true,
  // schmale Türen, breite Kotflügel wie am 22B
  plan: [[0, 0.87], [0.4, 0.885], [1.2, 0.885], [1.4, 0.872], [1.66, 0.845], [2.95, 0.84], [3.1, 0.862], [3.25, 0.885], [3.85, 0.885], [4.365, 0.87]],
  // Sicke auf 0,42 m an Tür und Seitenteil, darüber einen Voxel zurück; unten der ausgestellte Schweller
  flank: (z, y) => {
    let d = PR([[0, 0], [0.55, 0], [0.66, 0.02], [0.75, 0.045], [0.83, 0.085]], y);
    if (z > 1.3 && z < 3.02 && y > 0.4167) d = Math.max(d, 0.022);
    if (z > 1.2 && z < 3.1 && y < 0.0833) d -= 0.042;
    return d;
  },
  noseIn: [[0, 0.05], [0.0416, 0.03], [0.0417, 0], [0.0833, 0], [0.0834, 0.028], [0.25, 0.03], [0.2916, 0.02], [0.2917, 0], [0.375, 0.002], [0.3751, 0.03], [0.4166, 0.05], [0.4167, 0.11], [0.5, 0.13], [0.5417, 0.145], [0.6, 0.17]],
  bow: (ax) => 0.1 * Math.max(0, (ax - 0.22) / 0.6) ** 2,
  // Stoßstange endet hinten über dem Endrohr; mit Heck-Bodykit gerade nach unten (tailKit)
  tailIn: [[0, 0.6], [0.0833, 0.6], [0.0834, 0.24], [0.125, 0.13], [0.1667, 0.075], [0.2083, 0.05], [0.2916, 0.04], [0.2917, 0.004], [0.4, 0], [0.4167, 0.02], [0.4583, 0.045], [0.4584, 0.105], [0.6666, 0.11], [0.6667, 0.135], [0.75, 0.15], [0.8, 0.165], [0.86, 0.2]],
  tailKit: [[0, 0.1], [0.0833, 0.08], [0.125, 0.06], [0.2083, 0.045], [0.2916, 0.04], [0.2917, 0.004], [0.4, 0], [0.4167, 0.02], [0.4583, 0.045], [0.4584, 0.105], [0.6666, 0.11], [0.6667, 0.135], [0.75, 0.15], [0.8, 0.165], [0.86, 0.2]],
  bowR: (ax) => 0.05 * Math.max(0, (ax - 0.3) / 0.55) ** 2,
  lid: [[0, 0.62], [0.9, 0.62], [3.05, 0.7], [4.08, 0.7], [4.14, 0.62], [4.18, 0.4], [4.365, 0.345]],
  hood: (ax, z) => (z > SC.z0 && z < SC.z1 && ax < SC.x ? Math.min(0, PR(TOP, z) - SC.y) : 0),
  topProf: TOP,
  roofProf: [[0.76, 0.865], [0.9, 0.96], [1.0, 1.025], [1.1, 1.09], [1.2, 1.155], [1.3, 1.205], [1.4, 1.235], [1.55, 1.25], [1.75, 1.255], [1.95, 1.25], [2.15, 1.233], [2.3, 1.207], [2.4, 1.18], [2.5, 1.13], [2.6, 1.068], [2.7, 1.002], [2.8, 0.935], [2.9, 0.868], [3.05, 0.768]],
  cabW: (y) => PR([[0.7, 0.8], [0.78, 0.775], [0.9, 0.735], [1.0, 0.685], [1.1, 0.625], [1.17, 0.565], [1.21, 0.5], [1.24, 0.4], [1.26, 0.2]], y),
  lampCell: (ax, y, z) => z > LAMP_Z - 0.05 && y > 0.4167 && y < (ax < 0.355 ? 0.5 : 0.5417),   // Scheinwerfer und Grill bleiben bei offener Haube stehen
  strutLow: 0.04, mufZ: 0.42, tailC: [0.6, 0.6],
};

// Seitenscheiben aus dem Seitenfoto als Vieleck [z, y] mit schwarzem Rahmen; schmale B-Säule leicht nach vorn geneigt
const DLO = [[2.93, 0.71], [2.65, 0.9], [2.45, 1.015], [2.3, 1.075], [2.1, 1.13], [1.9, 1.155], [1.5, 1.16], [1.4, 1.145], [1.3, 1.095], [1.2, 1.015], [1.1, 0.915], [1.02, 0.83], [0.985, 0.8], [1.2, 0.772], [1.7, 0.755], [2.3, 0.735]];
function cabin(C, { ax, y, z, hwc, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && z > 0.94 && z < 2.98) {
    const d = segD(DLO, z, y, true);
    if (inPoly(DLO, z, y)) return d < r * 0.5 || Math.abs(z - (1.69 + (y - 0.76) * 0.18)) < r * 0.62 ? C.TRIM : C.GLASS;
    if (y < 0.78 && y > top - 0.01 && z > 1.2 && z < 2.8 && d < r * 0.5) return C.TRIM;
    return y > 1.14 ? roofId : upper;
  }
  if (y > 1.1667) return roofId;
  if (z + k > 2.3) { // Frontscheibe: schwarzer Rand, unten der Wischerkasten, A-Säulen in Wagenfarbe
    const u = hwc - 0.07 - ax; if (u < 0) return upper;
    return u < r * 0.9 || y < top + 0.04 || y > 1.125 ? C.TRIM : C.GLASS;
  }
  const zl = z - k * 0.45;
  if (zl < 1.42) { // Heckscheibe mit schwarzem Rand, breite C-Säulen
    const u = Math.min(hwc - 0.1, 0.66 - (y - 0.87) * 0.42) - ax; if (u < 0) return upper;
    return u < r * 0.9 || y > 1.125 || y < top + 0.03 ? C.TRIM : C.GLASS;
  }
  return roofId;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, plain, st } = K, T = formTools(K), { mapF, mapB, front, back } = T;
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, set = (ix, iy, iz, id) => { reg[I(ix, iy, iz)] = id === upper ? 1 : id ? 100 + id : 0; };
  const lamp = lampLayers(K, V), pocket = pocketTool(K, T);
  closeSheet(K, 14.5 * V, 2.8, 4.25, 0.5);

  // --- Front ---
  // Scheinwerfer um die Ecke: klares Glas, innen Reflektor mit Birne, heller Steg, außen Standlicht
  lamp(10, 12, (c, z, j) => z > LAMP_Z && inLamp(c, j), 4, (l, c, j, z) => {
    if (z < LAMP_Z || !inLamp(c, j)) return upper;                              // nichts läuft in den Kotflügel aus
    if (l === 0) return C.LENS;
    if (c === 16) return C.LENSG;                                               // Steg zwischen Hauptlampe und Standlicht
    if (c > 16) return l === 1 ? (c === 18 && j === 11 ? C.HEAD : 0) : C.CHROME;
    if (l === 1) return 0;                                                       // Luft hinter dem Glas
    return (c === 12 || c === 13) && j < 12 ? C.LED : l === 2 && (c < 11 || c === 15) ? C.CHROME : c % 2 ? C.CHROME : C.LENSG; });
  // Kühlergrill zwischen den Scheinwerfern: Gitter in der Tiefe, davor das ovale Emblem am Steg
  const gr = (c, j) => c <= 7 && (j === 10 || j === 11);
  pocket(mapF, (c, j) => (gr(c, j) ? [(c + j) % 2 ? C.GRILLE : C.HOUSING, 3] : null));
  for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) if (J(iy) === 12) for (let ix = 0; ix < GX; ix++) if (Zp(iz) > 3.9 && col(X(ix)) <= 8 && reg[I(ix, iy, iz)] === 100 + C.INTAKE) reg[I(ix, iy, iz)] = 1;   // Haubenkante darüber bleibt lackiert
  if (full) for (const ix of [GX / 2 - 1, GX / 2]) for (const iy of [10, 11]) { const f = front(ix, iy); set(ix, iy, f + 1, C.TRIM); set(ix, iy, f + 2, C.PINK); }

  if (!KF) {
    // Großer Einlass, 5 Voxel tief mit Wabengitter; außen die Luftschächte unter den Blinkern
    pocket(mapF, (c, j) => {
      if (j >= 3 && j <= 6 && c <= (j === 3 ? 7 : 8)) return [(c + j) % 2 ? C.GRILLE : C.HOUSING, 5];
      return (j === 5 && c >= 16 && c <= 18) || (j === 4 && c >= 16 && c <= 18) || (j === 3 && (c === 16 || c === 17)) ? [C.INTAKE, 3] : null; });
    // Runde STi-Abdeckungen: stehen einen Voxel vor der Stoßstange, Ecken abgerundet, weißer Schriftzug
    if (full) { const D = []; for (let ix = 0; ix < GX; ix++) for (let iy = 2; iy <= 6; iy++) { const c = col(X(ix)); if (c >= 10 && c <= 14) D.push([ix, iy, c, front(ix, iy)]); }
      const p = Math.max(...D.map((q) => q[3])) + 1;                              // eben nach vorn gerichtet, nicht der Rundung der Stoßstange nach
      for (const [ix, iy, c, f] of D) if ((c > 10 && c < 14) || (iy > 2 && iy < 6)) for (let z = f + 1; z <= p; z++) set(ix, iy, z, z === p && iy === 4 && c > 10 && c < 14 ? C.LABEL : upper); }
    // Blinker um die Ecke: oranges Glas vor Birne und Reflektor
    lamp(6, 6, (c, z) => c >= 15 && z > 4.07, 3, (l, c, j, z) => (c < 15 || z < 4.07 ? upper : l === 0 ? C.BLENS : l === 1 ? C.BLINK : C.CHROME));
  }

  // --- Heck: Rückleuchten um die Ecke, oben rot, unten klar mit Rückfahrlicht (innen) und Blinker (außen) ---
  const TZ = [0.33, 0.39, 0.37, 0.31];
  lamp(12, 15, (c, z, j) => c >= 10 && z < TZ[j - 12], 3, (l, c, j, z) => {
    if (c < 10 || z > TZ[j - 12]) return upper;
    if (j >= 14) return l === 0 ? C.TLENS : l === 1 ? (c % 3 === 1 ? 0 : C.TAIL) : C.TAIL;
    if (l === 0) return C.LENS;
    if (c <= 12) return l === 1 ? C.REVERSE : C.CHROME;
    if (c === 13) return C.LENSG;
    return l === 1 ? (c === 16 ? C.BLINK : 0) : C.CHROME; });
  if (full) { // 22B-Plakette links, Schloss rechts (von hinten gesehen)
    const e = (ix, iy, id) => { const f = back(ix, iy); if (f > 0) reg[I(ix, iy, f)] = 100 + id; }, m = GX / 2;
    for (const c of [6, 7, 8]) { e(m + c, 13, C.GOLD); e(m + c, 12, C.TRIM); }
    e(m - 1 - 6, 13, C.CHROME); }
  if (!KR) {
    // Ausschnitt unter der Stoßstange, rund um das Endrohr höher; darüber die Kennzeichenmulde
    pocket(mapB, (c, j) => (j === 2 && c <= 10 ? [C.TRIM, 5] : null), C.TRIM);
    for (let iy = 0; iy < GY; iy++) if (J(iy) === 3) for (let ix = GX / 2; ix < GX; ix++) if (col(X(ix)) >= 8 && col(X(ix)) <= 10) { const f = back(ix, iy), n = Math.round(5 * V / r); for (let k = 0; k <= n; k++) if (reg[I(ix, iy, f + k)] === 1) reg[I(ix, iy, f + k)] = k < n ? 0 : 100 + C.TRIM; }
    pocket(mapB, (c, j, x) => (c <= 6 && j >= 3 && j <= 7 ? [c > 3 || j < 4 || j > 6 ? 0 : j === 5 && '11011011'[3 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 2] : null), upper);
  }

  // --- Seiten: Schweller ganz in Wagenfarbe, Seitenblinker, STi-Plakette am Kotflügel ---
  for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); for (const s of [1, -1]) {
    const out = (iy) => { let ix = s > 0 ? GX - 1 : 0; while (ix !== GX / 2 && !reg[I(ix, iy, iz)]) ix -= s; return ix; };
    if (!sideKit) { const ix = out(0); if (z > 1.2 && z < 3.12 && reg[I(ix, 0, iz)] === 1) reg[I(ix, 0, iz)] = 100 + upper; }
    if (!KF && z > 3.7 && Math.floor(0.02 / r) === 0) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, 0, iz)] === 1) reg[I(ix, 0, iz)] = 100 + upper;
    if (full && !plain) {
      if (z > 3.07 && z < 3.16) { const ix = out(13); if (reg[I(ix, 13, iz)] === 1) { set(ix, 13, iz, C.BLENS); for (const a of [-1, 0, 1]) if (reg[I(ix - s, 13, iz + a)]) set(ix - s, 13, iz + a, C.BLINK); } }
      if (z > 3.03 && z < 3.07) { const ix = out(8); if (reg[I(ix, 8, iz)] === 1) set(ix, 8, iz, C.CHROME); } } } }

  // --- Haube: offene Hutze mit Stegen, zwei flache Luftauslässe ---
  if (!K.bay && !plain) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 3.2 || z > VENT.z1) continue;
    for (let ix = 0; ix < GX; ix++) { const c = col(X(ix));
      if (z > SC.z1 - 5 * V && z < SC.z1 && c <= 5) { const iy = Math.floor(17.5 * V / r), k = I(ix, iy, iz); if (reg[k] !== 1) continue;
        if (z < SC.z1 - 4 * V) reg[k] = 100 + C.INTAKE; else reg[k] = full && c === 2 && z < SC.z1 - V && z > SC.z1 - 2 * V ? 100 + C.HOUSING : 0;
        const u = I(ix, iy - 1, iz); if (z < SC.z1 - V && reg[u] === 1) reg[u] = 100 + C.INTAKE; }
      else if (!st.hoodStyle && z > VENT.z0 && c >= VENT.c0 && c <= VENT.c1) { let iy = GY - 1; while (iy > 2 && !reg[I(ix, iy, iz)]) iy--; if (reg[I(ix, iy, iz)] !== 1) continue;
        reg[I(ix, iy, iz)] = 0; reg[I(ix, iy - 1, iz)] = z > VENT.z1 - V ? 100 + C.INTAKE : st.livery === 'checker' ? 1 : 100 + C.PAINT2; } } }
}

// Serienflügel: Sockel auf dem Heckdeckel mit dritter Bremsleuchte, geschwungene Seitenteile, Blatt oben dazwischen
const LEAD = [[0.83, 0.58], [0.95, 0.49], [1.04, 0.41], [1.1, 0.35], [1.13, 0.3]], TRAIL = [[0.83, 0.27], [0.9, 0.24], [0.98, 0.2], [1.06, 0.165], [1.13, 0.15]];
function wing({ put, r, C, upper }) {
  const h = r / 2, p = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let x = h / 2; x < 0.7; x += h) for (let z = 0.17; z < 0.6; z += h) if (z < 0.32 || x > 0.56) { if (x > 0.62 && z < 0.2) continue; p(x, 0.854, z, x < 0.2 && z < 0.17 + r ? C.TAIL : upper); if (z < 0.32) p(x, 0.8125, z, upper); }
  for (let y = 0.85; y < 1.12; y += h) { const x = 0.665 - (y - 0.85) * 0.3, a = PR(TRAIL, y), b = PR(LEAD, y); for (let z = a; z < b; z += h) { p(x, y, z, upper); if (y < 0.94) p(x - r, y, z, upper); } }
  for (let x = h / 2; x < 0.6; x += h) for (let z = 0.17; z < 0.38; z += h) p(x, z < 0.21 ? 1.104 : 1.0625, z, upper);
  for (let x = h / 2; x < 0.6; x += h) p(x, 1.0625, 0.19, upper);
}

// Spiegel: rundes Gehäuse in Wagenfarbe am Fensterdreieck, Glas nach hinten
function mirror({ put, r, upper, C }) {
  const p = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let y = 0.75; y < 0.88; y += r / 2) for (let x = 0.78; x < 0.98; x += r / 2) for (let z = 2.62; z < 2.82; z += r / 2) {
    const u = CLAMP((z - 2.7) / 0.1, 0, 1), e = Math.max(0, Math.abs(x - 0.875) - 0.055 + u * 0.02) ** 2 + Math.max(0, Math.abs(y - 0.8125) - 0.025 + u * 0.02) ** 2;
    if (e < 0.0014) p(x, y, z, z < 2.62 + r && e < 0.0002 ? C.CHROME : upper); }
  for (let x = 0.72; x < 0.86; x += r / 2) for (const z of [2.73, 2.77]) p(x, 0.771, z, upper);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), Griffe in ihrer Mulde, Wischer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, sideKit } = K;
  const { zc, yc, groove, outer, rim, arm } = seamTools(K);
  const full = Math.abs(r - V) < 1e-6, lo = yc(sideKit ? 0.24 : 0.105), zF = zc(2.99), zR = zc(1.645);
  // Säulen zwei Lagen dick, damit die nach innen geneigten Stufen zusammenhängen
  for (const s of [1, -1]) for (let iy = Math.floor(0.75 / r); Y(iy) < 1.22; iy++) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 0.9 || z > 3.0) continue;
    const ix = outer(iy, iz, s), id = ix >= 0 && Math.abs(X(ix)) < 0.8 && reg[I(ix, iy, iz)] === 2 ? g.get(ix, iy, iz) : 0; if (id && id !== C.GLASS && !g.get(ix - s, iy, iz)) g.set(ix - s, iy, iz, id); }
  const LINES = [[[2.92, 0.73], [2.965, 0.64], [zF, 0.56], [zF, 0.2], [2.96, lo], [1.82, lo], [1.72, 0.17], [zR, 0.27], [zR, 0.64], [1.68, 0.76]],
    ...(KF ? [] : [[[3.8, yc(0.396)], [LAMP_Z + 0.02, yc(0.396)]]]), ...(KR ? [] : [[[0.13, yc(0.4375)], [0.8, yc(0.4375)]]])];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.8; iy++) { const y = Y(iy), z = Zp(iz);
    const ix = outer(iy, iz, s); if (ix < 0 || Math.abs(X(ix)) < 0.5) continue;
    if (full && iy === 14 && z > 1.74 && z < 1.92 && reg[I(ix, iy, iz)] === 1) { groove(ix, iy, iz, [-s, 0, 0], C.TRIM); continue; }   // Griffmulde, der Griff liegt eine Reihe darüber
    if (full && iy === 15 && z > 1.74 && z < 1.92) { if (g.get(ix, iy, iz)) g.set(ix + s, iy, iz, g.get(ix, iy, iz)); continue; }
    const tz = Math.round(Math.abs(z - zc(0.72)) / r), ty = Math.round(Math.abs(y - yc(0.6458)) / r), tank = full && s < 0 && Math.max(tz, ty) === 2 && tz + ty < 4;   // Tankdeckel rechts
    if (tank || LINES.some((P) => segD(P, z, y) < r * 0.5)) groove(ix, iy, iz, [-s, 0, 0]); }
  // Heckklappe: Fuge zwischen den Leuchten, Kante über der Stoßstange, oben neben den Leuchten hoch
  for (let iy = 1; Y(iy) < 0.83; iy++) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)), j = col(Y(iy)); if (!full) break;
    if (!((c === 9 && j >= 11 && j <= 15) || (c === 15 && j >= 16) || (!KR && j === 10 && c <= 20))) continue;
    let iz = 0; while (iz < GZ / 2 && !g.get(ix, iy, iz)) iz++; if (Zp(iz) < 0.5) groove(ix, iy, iz, [0, 0, 1], C.PAINT2); }
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.75, 4.25);
  rim((x) => Math.abs(x) < 15 * V, 0.3, 0.74);
  arm(0.55, 2.86, 0.02, 2.99); arm(-0.08, 2.99, -0.58, 2.85); arm(0, 0.82, 0.42, 0.92);
  innenblech(K, { c0: 99, c1: 99, z0: 9, z1: 9 }, { z0: 0.74, z1: 3.06, yMin: 0.42 });
}

export const IMPREZA_FORM = { cabin, details, wing, mirror, grooves };
