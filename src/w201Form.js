// Mercedes 190 E 2.3-16 (W201) nach Fotos (Julius, 2026-12-24): Seitenlinie am Seitenfoto ausgemessen (Radstand 2,665 m = Maßstab).
// Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,42 Bug. Alles in 24 Voxel/m; nur Tuningteile sind feiner.
import { CLAMP, inPoly, segD, formTools } from './formTools.js';

const V = 1 / 24, DOME = 0.12;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante

export const W201 = {
  form: 'w201', fugeWand: true, vox24: true, archTight: true, wellArc: true, noFall: true, wingGap: true, rearSeat: true, name: 'Mercedes 190 E', L: 4.42, W: 1.7, rOH: 1.0, belt: 0.7, deck: 0.76, hoodF: 0.6, cab: [0.7, 1.15, 2.5, 3.15], roof: 1.215, rc: 0.2, doors: 4,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.25, x1: 0.85, top: 0.5417, bot: 0.375 }, rim: 'gulli', tips: 'single', tipSet: [[[0.4, 0.062], [0.55, 0.062]], [1]], tipY: 0.0625, tipZ: 0.05, tipEnd: 0.2, spoiler: 'form', bay: 'front', lens: 0xc6d2da, tailLens: 0x8a1216, glass: 0x27323a, seat: 0x24262a,
  archTrim: 0, sill: 0.02, round: 0.06, crown: 0.035, cornerBoost: 0.03, dome: DOME, rcF: 0.2, roofCrown: 0.032, endR: 0.1, endRr: 0.1, hoodNose: 0.14,
  // Bug mit Grill und Scheinwerfern bleibt beim Öffnen der Haube an der Karosserie
  lampCell: (ax, y, z) => y > 0.37 && (z > 4.18 || (z > 4.08 && (ax < 0.3 || y < 0.55))), frontRecess: true,
  plan: [[0, 0.862], [4.42, 0.862]],
  // Drei Stufen wie am Blech: Beplankung unten (bis 0,33), Tür, darüber die eingezogene Schulter über der Lichtkante (0,625)
  sect: [[0, 0], [0.333, 0], [0.334, 0.042], [0.625, 0.042], [0.626, 0.084], [0.9, 0.095]],
  cabProf: [[0, 0.905], [0.3, 0.845], [0.6, 0.78], [0.8, 0.73], [0.9, 0.695], [0.97, 0.63], [1, 0.52]],
  noseIn: [[0, 0.03], [0.0416, 0.03], [0.0417, 0.075], [0.2083, 0.06], [0.2084, 0], [0.31, 0], [0.333, 0.03], [0.334, 0.1], [0.5417, 0.11], [0.5833, 0.125], [0.625, 0.17], [0.7, 0.3]],
  tailIn: [[0, 0.09], [0.0416, 0.09], [0.0417, 0.04], [0.125, 0.045], [0.1251, 0.042], [0.2083, 0.042], [0.2084, 0], [0.31, 0], [0.3334, 0.09], [0.6, 0.09], [0.7, 0.105], [0.75, 0.13], [0.8, 0.17]],
  bow: (ax) => 0.075 * (ax / 0.85) ** 2,
  lid: [[0.1, 0.71], [0.6, 0.71], [3.1, 0.71], [4.3, 0.63]],
  topProf: [[0, 0.72], [0.1, 0.742], [0.3, 0.76], [0.7, 0.768], [1.2, 0.752], [1.8, 0.728], [2.6, 0.712], [3.15, 0.705], [3.6, 0.69], [4.0, 0.655], [4.2, 0.628], [4.3, 0.605], [4.42, 0.56]],
  roofProf: [[0.7, 0.768], [1.12, 1.13], [1.25, 1.175], [1.6, 1.205], [2.0, 1.215], [2.3, 1.2], [2.45, 1.17], [2.55, 1.115], [3.15, 0.705]],
  tailC: [0.55, 0.46],
};

// Seitenscheiben vorn und hinten (dazwischen die B-Säule in Wagenfarbe), [z, y]
const DF = [[2.86, 0.708], [2.41, 1.085], [2.08, 1.085], [2.08, 0.708]], DR = [[1.96, 0.708], [1.96, 1.085], [1.44, 1.085], [1.12, 0.708]];
function cabin(C, { ax, y, z, hwc, eT, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.09 && z > 1.05 && z < 2.9) {
    const f = inPoly(DF, z, y), b = inPoly(DR, z, y);
    if (f || b) return y < 0.75 || (f && z > 2.7 && y < 0.79) || (b && Math.abs(z - 1.47) < r * 0.51) ? C.TRIM : C.GLASS;   // Dichtung unten, Spiegeldreieck, Steg der hinteren Dreiecksscheibe
  }
  if (z + k > 2.53) return ax < hwc - 0.06 && y < 1.15 ? (y < top + 0.03 ? C.TRIM : C.GLASS) : upper;
  const zr = z - k * 0.45, e = hwc - 0.13;                                                          // Heckscheibe mit schwarzer Dichtung
  if (zr < 1.12 && ax < e && y > top) return ax > e - r || zr > 1.12 - r || y < top + 0.04 ? C.TRIM : C.GLASS;
  return eT || y > 1.12 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, upper } = K, { mapF, mapB, front, back, sink } = formTools(K);
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, body = (i) => reg[i] === 1;
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // Leuchte als eigenes Bauteil: Karosserie-Voxel der Zone nach Schichten von außen (auch um die Ecke).
  // fn(Schicht, Spalte, Zeile, z) → Farbe, 0 = Luft; Schicht 0 = Glas. Angrenzendes bleibt Wagenfarbe (kein schwarzer Rand).
  const lamp = (j0, j1, zone, depth, fn) => {
    const all = new Map();
    for (let iy = 1; iy < GY - 1; iy++) { if (J(iy) < j0 || J(iy) > j1) continue;
      let cur = []; const seen = new Set();
      for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const i = I(ix, iy, iz); if (body(i) && zone(col(X(ix)), Zp(iz)) && N4.some(([a, c]) => !reg[I(ix + a, iy, iz + c)])) { seen.add(i); cur.push([ix, iz]); } }
      for (let l = 0; l < depth; l++) { const nx = [];
        for (const [ix, iz] of cur) { all.set(I(ix, iy, iz), [l, ix, iy, iz]); if (l + 1 < depth) for (const [a, c] of N4) { const i = I(ix + a, iy, iz + c); if (body(i) && !seen.has(i)) { seen.add(i); nx.push([ix + a, iz + c]); } } }
        cur = nx; }
    }
    for (const [i, [l, ix, iy, iz]] of all) { const id = fn(l, col(X(ix)), J(iy), Zp(iz)); reg[i] = id < 0 ? 1 : id ? 100 + id : 0; }   // −1 = bleibt Karosserie
    for (const [, [, ix, iy, iz]] of all) for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const i = I(ix + a, iy + c, iz + e); if (body(i)) reg[i] = 100 + upper; }
  };
  // Vertiefung: fn(Spalte, Zeile, x) → [Farbe der Rückwand, Tiefe in Voxeln]
  const pocket = (M, fn, wall = C.INTAKE) => { const s = M === mapF ? -1 : 1, cells = sink(M, (ax, y) => (fn(col(ax), col(y), ax)?.[1] || 0) * V, C.INTAKE, false, wall);
    for (const [ix, iy, f, n] of cells) { const q = fn(col(X(ix)), J(iy), X(ix)); reg[I(ix, iy, f + s * n)] = q[0] ? 100 + q[0] : 1; } return cells; };
  // Außenhaut einer Zone färben (Stoßstangen aus schwarzem Kunststoff), 2 Schichten, auch Ober- und Unterseite
  const skin = (j0, j1, zone, id) => { const c = []; for (let iy = 0; iy < GY - 1; iy++) { if (J(iy) < j0 || J(iy) > j1) continue; for (let iz = 1; iz < GZ - 1; iz++) { if (!zone(Zp(iz))) continue; for (let ix = 1; ix < GX - 1; ix++) if (body(I(ix, iy, iz)) && ([1, 2].some((k) => N4.some(([a, e]) => !reg[I(ix + a * k, iy, CLAMP(iz + e * k, 0, GZ - 1))])) || !reg[I(ix, iy + 1, iz)])) c.push(I(ix, iy, iz)); } } for (const i of c) reg[i] = 100 + id; };

  // Fugengrund der Haube: wo das Blech über den Radhäusern nur eine Lage dick ist, kommt eine zweite darunter
  const top = (ix, iz) => { let q = GY - 1; while (q > 0 && !reg[I(ix, q, iz)]) q--; return J(q) > 8 ? q : 0; };
  for (let iz = 1; iz < GZ - 1; iz++) if (Zp(iz) > 3.1 && Zp(iz) < 4.27) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz);
    if (K.inLid(Math.abs(x), z) || ![-2, -1, 0, 1, 2].some((a) => [-2, -1, 0, 1, 2].some((c) => K.inLid(Math.abs(x + a * r), z + c * r)))) continue;
    const q = top(ix, iz); for (const d of [1, 2]) if (q > 2 && !reg[I(ix, q - d, iz)] && Y(q - d) > 0.54) reg[I(ix, q - d, iz)] = 1; }

  // --- Kühlergrill: Chromrahmen steht vor, dahinter vertiefte schwarze Lamellen und der Mittelsteg ---
  const g0 = new Map(); for (let iy = 0; iy < GY; iy++) if (J(iy) >= 9 && J(iy) <= 14) for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= 6) g0.set(ix + ',' + iy, front(ix, iy));
  let gz = 0; for (const [k, f] of g0) if (J(+k.split(',')[1]) === 9) gz = Math.max(gz, f);                 // Grillebene
  for (const [k, f] of g0) { const [ix, iy] = k.split(',').map(Number), c = col(X(ix)), j = J(iy), lean = j >= 13 ? 1 : 0, F = gz - 1 - lean;
    if (f < 0) continue;
    for (let iz = Math.min(f, F - 3); iz <= Math.max(f, F); iz++) reg[I(ix, iy, iz)] = 0;
    for (let iz = F - 4; iz <= F - 3; iz++) reg[I(ix, iy, iz)] = 100 + (j === 14 ? upper : C.GRILLE);              // Rückwand, oben schließt die Haube an
    if (c === 6 || j === 14 || j === 9) for (let iz = F - 2; iz <= F; iz++) reg[I(ix, iy, iz)] = 100 + C.CHROME;   // Rahmen
    else { if (j % 2 === 1 || c === 0) reg[I(ix, iy, F - 1)] = 100 + C.DISC; reg[I(ix, iy, F - 2)] = 100 + (c === 0 ? C.CHROME : C.GRILLE); } }

  // --- Scheinwerfer: Klarglas, dahinter Hohlraum mit Birnen vor Chromreflektoren; Blinker orange um die Ecke ---
  lamp(9, 12, (c, z) => z > 4.08 && c >= 7, 4, (l, c, j) => {
    const amber = c >= 17, mid = j === 10 || j === 11;
    if (l === 0) return amber ? C.BLINK : C.LENS;
    if (amber) return l === 1 ? C.BLINK : -1;
    if (c === 10) return l === 1 ? 0 : C.HOUSING;                                                                 // Trennwand zwischen den Leuchten
    const main = c >= 11;
    if (l === 1) return 0;
    if (main) { const rim = (c === 11 || c === 16) && !mid; if (rim) return l === 2 ? C.CHROME : C.LAMPL; return l === 2 ? (mid && (c === 13 || c === 14) ? C.LED : mid || c === 13 || c === 14 ? 0 : C.CHROME) : C.LAMPL; }
    return l === 2 ? (mid && c === 8 ? C.LAMPL : 0) : C.CHROME; });

  if (!KF) {
    // Stoßstange aus schwarzem Kunststoff, darunter die lackierte Schürze mit Einlass und Nebelscheinwerfern
    skin(5, 7, (z) => z > 4.1, C.TRIM);
    const f0 = new Map(); for (let iy = 0; iy < 8; iy++) for (let ix = 0; ix < GX; ix++) f0.set(ix + ',' + iy, front(ix, iy));
    pocket(mapF, (c, j) => (j >= 2 && j <= 3 ? (c <= 9 ? [C.INTAKE, 4] : c >= 12 && c <= 15 ? [C.HOUSING, 3] : null) : null));
    if (full) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); for (const iy of [2, 3]) { const f = f0.get(ix + ',' + iy);
      if (c <= 9 && c % 3 === 0 && c) reg[I(ix, iy, f - 2)] = 100 + C.TRIM;                                        // Streben im Einlass
      if (c <= 9) reg[I(ix, iy, f - 3)] = 100 + (iy === 2 ? C.HUB : C.GRILLE);
      if (c >= 12 && c <= 15) { reg[I(ix, iy, f)] = 100 + C.LENS; reg[I(ix, iy, f - 2)] = 100 + (c === 13 || c === 14 ? C.LAMPL : C.CHROME); } } }
    if (full) for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= 5) for (const iy of [5, 6, 7]) { const f = f0.get((GX / 2) + ',6'), n = Math.floor(X(ix) / V + 1e-6);
      for (let q = f; q > f - 3; q--) if (!reg[I(ix, iy, q)]) reg[I(ix, iy, q)] = 100 + C.TRIM;
      reg[I(ix, iy, f + 1)] = 100 + (iy === 6 && '01101101101'[n + 5] === '1' && col(X(ix)) < 5 ? C.PLATETXT : C.PLATE); }
  }

  // --- Rückleuchten: geriffelt (jede zweite Zeile steht vor), innen rot, Rückfahrlicht weiß, rot, außen orange um die Ecke ---
  lamp(9, 12, (c, z) => z < 0.27 && c >= 7, 3, (l, c, j) => {
    const glas = c >= 17 ? C.BLINK : c === 12 || c === 13 ? C.REVERSE : C.TAIL, rib = j === 10 || j === 12;
    if (l === 0) return rib ? (glas === C.TAIL ? C.TLENS : glas === C.REVERSE ? C.LENS : C.BLINK) : 0;
    return l > 1 ? -1 : rib ? glas : glas === C.TAIL ? C.TAIL2 : glas === C.REVERSE ? C.LENSG : C.GOLD; });   // Rillen dunkler, Rippen leuchten
  // Kennzeichenmulde zwischen den Leuchten, oben die Griffleiste
  pocket(mapB, (c, j, x) => (c <= 6 && j >= 9 && j <= 12 ? (j === 12 || c === 6 ? [0, 2] : [j === 10 && '1101101011'[4 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 1]) : null), upper);
  if (full) { const f = back(GX / 2, 15); for (const ix of [GX / 2 - 1, GX / 2]) for (const iy of [14, 15]) reg[I(ix, iy, f - 1)] = 100 + C.CHROME;   // Stern steht vor dem Blech
    for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c >= 11 && c <= 15 && c !== 13) { const q = back(ix, 14); if (q >= 0) reg[I(ix, 14, q)] = 100 + C.CHROME; } } }   // Schriftzüge 190 E / 2.3-16
  if (!KR) {
    skin(3, 7, (z) => z < 0.2, C.TRIM);                                                                           // schwarze Stoßstange, zweistufig
    skin(0, 0, (z) => z < 0.5, C.TRIM);
  }

  // Hutablage unter der Heckscheibe (verdeckt Radhäuser und Federbeine)
  const sh = Math.floor(17.5 * V / r);
  for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.62 && Zp(iz) < 1.2) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.74 && reg[I(ix, sh, iz)]) { let q = sh + 1; while (reg[I(ix, q, iz)]) q++; if (q > sh + 2) reg[I(ix, sh, iz)] = 100 + C.TRIM; }
  // --- Entlüftung unten an der C-Säule: eingelassen, mit Lamellen ---
  for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) { const z = Zp(iz); if (J(iy) !== 18 || z < 0.84 || z > 1.06) continue;
    for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { reg[I(ix, iy, iz)] = 0; reg[I(ix - s, iy, iz)] = 100 + (iz % 2 ? C.HUB : C.INTAKE); break; } }
}

// Heckspoiler des 2.3-16: flaches Blatt auf der Deckelkante, außen läuft es in zwei Füße aus, innen zwei schwarze Stützen, dazwischen Luft
function wing({ put, r, upper, C }) {
  for (let x = r / 2; x < 0.75; x += r / 2) for (let z = 0.06; z < 0.42; z += r / 2) {
    const end = x > 0.625, z1 = end ? 0.4 : 0.25;
    if (z > z1) continue;
    const y1 = 0.83 - (end ? Math.max(0, z - 0.2) * 0.4 : 0), y0 = end ? 0.72 : 0.8;
    for (let y = y0; y <= y1; y += r / 2) { put(x, y, z, upper); put(-x, y, z, upper); }
    if (Math.abs(x - 0.27) < r * 0.5 && z > 0.11 && z < 0.21) for (let y = 0.72; y < 0.79; y += r / 2) { put(x, y, z, C.TRIM); put(-x, y, z, C.TRIM); }
  }
}

// Eckiger schwarzer Spiegel im Fensterdreieck, Glas nach hinten vertieft
function mirror({ put, r, C }) {
  const two = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let x = 0.855; x < 1.04; x += r / 2) for (let y = 0.715; y < 0.83; y += r / 2) for (let z = 2.68; z < 2.83; z += r / 2) {
    if ((z > 2.79 && (x > 0.99 || y > 0.8))) continue;
    two(x, y, z, z < 2.7 && x > 0.88 && x < 0.99 && y > 0.75 && y < 0.79 ? C.CHROME : C.TRIM);
  }
  for (let x = 0.72; x < 0.88; x += r / 2) for (const z of [2.75, 2.79]) two(x, 0.73, z, C.TRIM);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), Türgriffe, Stern, Wischer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, inLid, lidOpen, bodyIds, sideKit } = K;
  const zc = (z) => Zp(Math.floor((z + PAD) / r + 1e-6)), yc = (y) => Y(Math.floor(y / r + 1e-6)), done = new Set(), full = Math.abs(r - V) < 1e-6;
  const walls = (ix, iy, iz, id) => { for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = [ix + a, iy + c, iz + e], v = g.get(...n); if (reg[I(...n)] === 1 && (v === C.TRIM || v === C.INTERIOR)) g.set(...n, id); } };
  const groove = (ix, iy, iz, d, back = C.GAP, force) => { const k = I(ix, iy, iz); if (done.has(k) || reg[k] !== 1 || !bodyIds.has(g.get(ix, iy, iz))) return;
    const j = [ix + d[0], iy + d[1], iz + d[2]], b = g.get(...j); if ((!b && !force) || b === C.GLASS || done.has(I(...j))) return;
    done.add(k); g.set(ix, iy, iz, 0); g.set(...j, back); walls(ix, iy, iz, back); };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const topOf = (ix, iz) => { for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) return iy; return -1; };
  const zA = zc(3.06), zB = zc(2.02), lo = yc(sideKit ? 0.27 : 0.1);
  const LINES = [[[zA, 0.69], [zA, lo]], [[zB, 0.72], [zB, lo]], [[1.4, lo], [zA, lo]], [[zc(1.08), 0.72], [zc(1.08), yc(0.6)], [1.18, 0.53]]];   // Türen, Schweller
  const t0 = zc(0.72), t1 = zc(0.9), u0 = yc(0.55), u1 = yc(0.68), TANK = [[t0, u0], [t0, u1], [t1, u1], [t1, u0]];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.75; iy++) { const y = Y(iy), z = Zp(iz);
    const tank = s < 0 && segD(TANK, z, y, true) < r * 0.45;                                                  // Tankdeckel rechts
    if (!tank && !LINES.some((P) => segD(P, z, y) < r * 0.45)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0], C.GAP, true); }
  // Türgriffe: schwarzer Bügel steht vor, darunter die Griffmulde
  if (full) for (const s of [1, -1]) for (const z0 of [2.12, 1.18]) for (let i = 0; i < 6; i++) { const iz = Math.floor((z0 + PAD) / r) + i, ix = outer(15, iz, s); if (ix < 0) continue;
    g.set(ix + s, 15, iz, C.TRIM);
    if (i > 0 && i < 5) { const q = outer(14, iz, s); if (reg[I(q, 14, iz)] === 1) { g.set(q, 14, iz, 0); g.set(q - s, 14, iz, C.TRIM); } } }
  // Haube und Kofferraumdeckel
  const rim = (lid, z0, z1) => { for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (z < z0 || z > z1 || lid(x, z) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z + r) || lid(x, z - r))) continue;
    const iy = topOf(ix, iz); if (iy > 0) groove(ix, iy, iz, [0, -1, 0], C.PAINT2, true); } };
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 3.1, 4.17);
  rim((x) => Math.abs(x) < 0.71, 0.1, 0.62);
  for (let iy = 13; iy < 18; iy++) for (let ix = 1; ix < GX - 1; ix++) { if (!full || col(X(ix)) !== 17) continue; for (let iz = 0; iz < 20; iz++) if (g.get(ix, iy, iz)) { groove(ix, iy, iz, [0, 0, 1]); break; } }   // Deckelfuge läuft am Heck herunter
  // Stern auf dem Grillrahmen
  if (full) for (const ix of [GX / 2 - 1, GX / 2]) { let iz = GZ - 1; while (iz > 0 && !g.get(ix, 14, iz)) iz--; const iy = topOf(ix, iz); if (iy > 0) { g.set(ix, iy + 1, iz, C.CHROME); g.set(ix, iy + 2, iz, C.CHROME); } }
  // Ein-Arm-Wischer, flach auf der Scheibe
  const arm = (xa, za, xb, zb) => { for (let i = 0; i <= 60; i++) { const ix = Math.floor((xa + (xb - xa) * i / 60) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 60 + PAD) / r), iy = topOf(ix, iz); if (iy > 0 && g.get(ix, iy, iz) === C.GLASS) g.set(ix, iy, iz, C.HEATER); } };
  arm(0, 3.08, -0.55, 2.93);
}

export const W201_FORM = { cabin, details, wing, mirror, grooves };
