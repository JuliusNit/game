// BMW 635 CSi (E24) nach Fotos (Julius, 2026-12-24): Seitenansicht ausgemessen (Räder als Maßstab), Höhen ab Unterkante
// Karosserie, z = 0 Heck … 4,75 Bug. Alles in 24 Voxel/m; feiner sind nur Tuningteile (32) und Räder (48).
// Haifischnase: die Front lehnt sich nach vorn (noseIn) und knickt von oben gesehen neben der Niere nach hinten ab (bow).
import { CLAMP, inPoly, segD, formTools, grooveTools, lampLayers } from './formTools.js';

const V = 1 / 24, DOME = 0.05;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
// Karosserie im Querschnitt: Schweller zurückgesetzt, Lichtkante rundum auf Höhe des Türgriffs
const SECT = [[0, 0.06], [0.0832, 0.045], [0.0834, 0.012], [0.2, 0], [0.5, 0], [0.6249, 0.012], [0.6251, 0.05], [0.72, 0.075]];
// Knicke der Motorhaube: laufen von der Niere leicht auseinander zur Scheibe, dazwischen liegt die Haube höher
const RIDGE = (z) => PR([[3.33, 0.375], [4.7, 0.167]], z);
const BF = [0.2083, 0.3333], BR = [0.25, 0.4167];        // Stoßstange vorn / hinten: Unter- und Oberkante

export const E24 = {
  form: 'e24', vox24: true, fugeWand: true, archTight: true, noFall: true, name: 'BMW E24', L: 4.75, W: 1.725, rOH: 1.19, belt: 0.73, deck: 0.76, hoodF: 0.6, cab: [0.93, 1.52, 2.66, 3.33], roof: 1.222, rc: 0.16,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.2917, x1: 0.8, top: 0.5417, bot: 0.375 }, rim: 'mesh', tips: 'dual1', tipSet: [[[0.4, 0.062], [0.54, 0.062]], [1]], tipZ: 0.17, tipEnd: 0.5, spoiler: 'form', bay: 'front', lens: 0xdde6ec, glass: 0x2b363d,
  archTrim: 0, sill: 0.02, round: 0.06, rbot: 0.03, crown: 0.008, cornerBoost: 0.02, dome: DOME, rcF: 0.12, roofCrown: 0.035, endR: 0.1, endRr: 0.12, hoodNose: 0, frontRecess: true,
  plan: [[0, 0.8], [0.4, 0.835], [1.1, 0.8625], [3.7, 0.8625], [4.3, 0.84], [4.75, 0.81]],
  flank: (z, y) => {
    let d = PR(SECT, y);
    if (z > 4.1 && y > BF[0] && y < BF[1]) d = y > 0.25 && y < 0.2917 ? -0.045 : -0.012;      // Stoßstange, Gummileiste steht vor
    if (z < 0.9 && y > BR[0] && y < BR[1]) d = y > 0.3333 && y < 0.375 ? -0.045 : -0.012;
    return d;
  },
  noseIn: [[0, 0.03], [0.0833, 0.03], [0.0834, 0.085], [0.2083, 0.085], [0.2084, 0.042], [0.25, 0.042], [0.2501, 0], [0.2916, 0], [0.2917, 0.042], [0.3333, 0.042], [0.3334, 0.2], [0.57, 0.1], [0.6, 0.105], [0.64, 0.16]],
  bow: (ax) => 0.2 * Math.max(0, ax - 0.17),
  // mit Heck-Bodykit geht die Schürze gerade nach unten, sonst läuft die Unterseite schräg zum Hinterrad hoch
  tailKit: [[0, 0.06], [0.2499, 0.05], [0.25, 0.042], [0.4166, 0.042], [0.4167, 0.145], [0.6, 0.165], [0.72, 0.175]],
  tailIn: [[0, 0.92], [0.11, 0.9], [0.125, 0.55], [0.146, 0.4], [0.17, 0.28], [0.19, 0.2], [0.2499, 0.1], [0.25, 0.042], [0.3333, 0.042], [0.3334, 0], [0.375, 0], [0.3751, 0.042], [0.4166, 0.042], [0.4167, 0.145], [0.6, 0.165], [0.72, 0.175]],
  lid: [[0.1, 0.62], [0.9, 0.64], [3.33, 0.7], [4.44, 0.68], [4.52, 0.62], [4.65, 0.2]],
  hood: (ax, z) => (z > 3.33 && ax > RIDGE(z) ? V : 0),
  topProf: [[0, 0.7], [0.2, 0.715], [0.5, 0.74], [0.93, 0.765], [1.4, 0.72], [2.6, 0.705], [3.2, 0.715], [3.33, 0.745], [3.8, 0.742], [4.1, 0.712], [4.35, 0.675], [4.55, 0.635], [4.75, 0.6]],
  roofProf: [[0.88, 0.765], [1.0, 0.845], [1.2, 0.955], [1.37, 1.06], [1.52, 1.14], [1.68, 1.188], [1.9, 1.213], [2.2, 1.222], [2.5, 1.205], [2.66, 1.165], [2.8, 1.085], [2.95, 0.985], [3.1, 0.885], [3.25, 0.79], [3.33, 0.735]],
  cabW: (y, top, hw0) => { const t = CLAMP((y - top) / (1.222 - top), 0, 1), k = Math.max(0, (t - 0.78) / 0.22); return hw0 - 0.095 - (y - top) * 0.36 - 0.06 * (1 - Math.sqrt(1 - k * k)); },
  lampCell: (ax, y, z) => z > 4.36 && y > 0.3333 && y < 0.5833,   // Grill, Scheinwerfer und Niere bleiben bei offener Haube stehen
  mufZ: 0.48, mufDark: true, tailC: [0.58, 0.5],
};

// Seitenscheiben aus dem Seitenfoto als Vieleck [z, y]: spitz nach vorn, hinten der Hofmeister-Knick
const DLO = [[3.05, 0.75], [2.66, 1.085], [2.04, 1.11], [1.74, 1.09], [1.605, 1.04], [1.438, 0.94], [1.304, 0.84], [1.287, 0.8], [1.337, 0.76], [1.4, 0.75]];
function cabin(C, { ax, y, z, hwc, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && z > 1.2 && z < 3.16) {
    if (inPoly(DLO, z, y)) return Math.abs(z - 2.01) < r ? C.TRIM : C.GLASS;
    if (segD(DLO, z, y, true) < r * 0.62 && (z < 2.7 || y < 0.75)) return C.CHROME;   // A-Säule bleibt ruhig in Wagenfarbe, dort trägt die Frontscheibe den Chromrahmen
    return y > 1.12 ? roofId : upper;
  }
  if (z + k > 2.68) { // Frontscheibe im Chromrahmen, unten der schwarze Wischerkasten
    const u = hwc - 0.085 - ax; if (u < 0) return upper;
    if (y < top + 0.035) return C.TRIM;
    return u < r || z + k < 2.68 + r ? C.CHROME : C.GLASS;
  }
  const zl = z - k * 0.45;
  if (zl < 1.52) { const u = Math.min(hwc - 0.1, 0.64) - ax; return u < 0 ? upper : u < r || zl > 1.52 - r || y < top + 0.03 ? C.CHROME : C.GLASS; }
  return roofId;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, plain, keep } = K, { mapF, mapB, front, back, sink } = formTools(K), lamp = lampLayers(K, V);
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, set = (ix, iy, iz, id) => { reg[I(ix, iy, iz)] = id === upper ? 1 : id ? 100 + id : 0; };
  const D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  // Außenhaut einer Zone umfärben (Chrom- und Gummileisten der Stoßstangen: eigene, vorstehende Lagen in der Form;
  // Chrom nur an der Kante, die Ablage dahinter ist schwarz)
  const skin = (fn) => { const L = []; for (let iz = 1; iz < GZ - 1; iz++) for (let iy = 0; iy < GY - 1; iy++) for (let ix = 1; ix < GX - 1; ix++) { if (reg[I(ix, iy, iz)] !== 1) continue; const id = fn(col(X(ix)), J(iy), Zp(iz)); if (id && D6.some(([a, c, e]) => iy + c < 0 || !reg[I(ix + a, iy + c, iz + e)])) L.push([I(ix, iy, iz), id === C.CHROME && D6.every(([a, c, e]) => c || reg[I(ix + a, iy, iz + e)]) ? C.TRIM : id]); } for (const [i, id] of L) reg[i] = 100 + id; };

  // --- Blinker vorn um die Ecke: oranges Glas, dahinter Birne vor Chrom ---
  lamp(9, 12, (c, z, j) => c >= 16 && z > 4.41 + (j - 9) * 0.016, 3, (l, c, j) => (l === 0 ? C.BLENS : l === 1 ? C.BLINK : C.CHROME));

  // --- Grill: schwarze Lamellen zurückgesetzt im Chromrahmen, darin je zwei runde Scheinwerfer ---
  const f0 = new Map(), F0 = (ix, iy) => f0.get(ix + ',' + iy);
  for (let iy = 0; iy < GY; iy++) if (J(iy) >= 7 && J(iy) <= 14) for (let ix = 0; ix < GX; ix++) f0.set(ix + ',' + iy, front(ix, iy));
  // Lampe rund aus 4 × 4 Voxeln: 0 = keine, 1 = Reflektorring, 2 = Mitte
  const round = (c, j) => { const u = c >= 7 && c <= 10 ? c - 8.5 : c >= 12 && c <= 15 ? c - 13.5 : 9, w = j - 10.5; return Math.abs(u) > 2 || Math.abs(w) > 2 || (Math.abs(u) > 1 && Math.abs(w) > 1) ? 0 : Math.abs(u) < 1 && Math.abs(w) < 1 ? 2 : 1; };
  const plane = {}, unit = (ix) => (X(ix) > 0 ? 1 : 0) + (col(X(ix)) < 11 ? 2 : 0);   // jede Lampe steht eben, bündig mit der tiefsten Stelle
  for (const [k, f] of f0) { const [ix, iy] = k.split(',').map(Number), q = unit(ix); if (f >= 0 && round(col(X(ix)), J(iy))) plane[q] = Math.min(plane[q] ?? 1e9, f); }
  for (const [k, f] of f0) { const [ix, iy] = k.split(',').map(Number), c = col(X(ix)), j = J(iy); if (f < 0 || c < 4 || j < 8 || j > 13) continue;
    if (j === 13) { if (c <= 18) set(ix, iy, f, C.CHROME); continue; }
    if (c > 15) continue;
    const q = full ? round(c, j) : 0;
    if (!q) { const d = j % 2 ? 1 : 2; for (let i = 0; i < d; i++) set(ix, iy, f - i, 0); set(ix, iy, f - d, d === 1 ? C.TRIM : C.GRILLE); set(ix, iy, f - d - 1, C.GRILLE); continue; }
    const p = plane[unit(ix)]; for (let i = f; i > p; i--) set(ix, iy, i, 0);
    set(ix, iy, p, C.LENS); if (q === 1) { set(ix, iy, p - 1, C.REVERSE); set(ix, iy, p - 2, C.CHROME); } else { set(ix, iy, p - 1, 0); set(ix, iy, p - 2, C.LED); }   // gewölbter Reflektor: Mitte liegt tiefer
    set(ix, iy, p - 3, C.HOUSING);
  }
  // Niere: zwei Chromrahmen stehen vor der Front, innen tiefe Öffnung mit senkrechten Stäben
  for (const [k, f] of f0) { const [ix, iy] = k.split(',').map(Number), c = col(X(ix)), j = J(iy); if (c > 3 || j < 8 || j > 13 || f < 0) continue;
    if (c === 0 || c === 3 || j === 8 || j === 13) { set(ix, iy, f, C.CHROME); if (!(c === 3 && (j === 8 || j === 13))) set(ix, iy, f + 1, C.CHROME); for (let i = 1; i < 4; i++) set(ix, iy, f - i, C.TRIM); continue; }
    if (c === 1) set(ix, iy, f, 0); else set(ix, iy, f, C.TRIM); set(ix, iy, f - 1, C.GRILLE); set(ix, iy, f - 2, C.GRILLE); }
  // M-Schriftzug im Grill (nur links am Wagen, wie im Foto)
  if (full) [[4, C.HOSE], [5, C.CALIPER], [6, C.LABEL]].forEach(([c, id]) => { const ix = GX / 2 + c, f = F0(ix, 11); set(ix, 11, f - 1, id); });
  for (const [k, f] of f0) { const [ix, iy] = k.split(',').map(Number); if (f > 0 && J(iy) >= 8 && J(iy) <= 13) for (let i = f - 6; i <= f + 1; i++) { const q = I(ix, iy, i); if (reg[q] !== 1) keep.push([q, reg[q]]); } }

  if (!KF) {
    skin((c, j, z) => (z < 4.1 ? 0 : j === 7 ? C.CHROME : j === 6 ? C.TRIM : j === 0 ? upper : 0));
    // Lufteinlass unter der Stoßstange, daneben die Nebelscheinwerfer in eigenen Öffnungen
    sink(mapF, (ax, y) => (col(y) >= 2 && col(y) <= 3 && col(ax) <= 8 ? 2 * V : 0), C.GRILLE, false);
    for (const [ix, iy, f, n] of sink(mapF, (ax, y) => (col(y) >= 3 && col(y) <= 4 && col(ax) >= 10 && col(ax) <= 13 ? 3 * V : 0), C.HOUSING, false, upper)) if (full) { const c = col(X(ix));
      set(ix, iy, f, C.LENS); set(ix, iy, f - 1, c === 11 || c === 12 ? C.LED : 0); set(ix, iy, f - 2, C.CHROME); set(ix, iy, f - n, C.HOUSING); }
    // Kennzeichen vor der Gummileiste
    if (full) { const p = front(GX / 2, 6) + 1; for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c < 6) for (let iy = 4; iy < 7; iy++) set(ix, iy, p, iy === 5 && '110111101110'[GX / 2 + 5 - ix] === '1' ? C.PLATETXT : C.PLATE); } }
  }

  // --- Heck: Rückleuchten um die Ecke (außen orange, innen weißes Rückfahrlicht), dazwischen die Kennzeichenmulde ---
  lamp(10, 13, (c, z) => c >= 9 && z < 0.27, 3, (l, c, j) => {
    const t = c >= 17 ? 1 : c <= 12 && j === 11 ? 2 : 0;
    return l === 0 ? [C.TLENS, C.BLENS, C.LENS][t] : l === 1 ? [j === 12 ? C.TAIL2 : C.TAIL, C.BLINK, C.REVERSE][t] : t === 1 ? C.BLINK : C.CHROME; });
  sink(mapB, (ax, y) => (col(y) >= 10 && col(y) <= 13 && col(ax) <= 7 ? (col(ax) <= 5 && col(y) >= 11 ? V : 2 * V) : 0), C.TRIM, false);
  if (full) for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= 5) for (let iy = 11; iy < 14; iy++) set(ix, iy, back(ix, iy), iy === 12 && '110111101110'[ix - GX / 2 + 6] === '1' ? C.PLATETXT : C.PLATE);
  // Emblem in der Mitte, Schriftzug rechts (als aufgesetzte Chromteile)
  if (full) { const e = (ix, iy, id) => { const f = back(ix, iy); if (f > 0) set(ix, iy, f - 1, id); }; const m = GX / 2;
    e(m - 1, 15, C.HOSE); e(m, 15, C.LABEL); e(m - 1, 14, C.LABEL); e(m, 14, C.HOSE); for (const c of [8, 9, 10, 12, 13, 14]) e(m - 1 - c, 14, C.CHROME); }
  if (!KR) skin((c, j, z) => (z > 0.9 ? 0 : j === 9 ? C.CHROME : j === 8 ? C.TRIM : j <= 1 ? upper : 0));

  // --- Seiten: vorstehende Chromleiste von Radlauf zu Radlauf, schwarzer Schweller, Seitenblinker ---
  if (!plain) for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); if (z < 1.6 || z > 3.4) continue;
    for (const s of [1, -1]) for (let iy = 0; iy < 12 * V / r; iy++) { const j = J(iy); let ix = s > 0 ? GX - 1 : 0; while (ix !== GX / 2 && !reg[I(ix, iy, iz)]) ix -= s; if (reg[I(ix, iy, iz)] !== 1) continue;
      if (j <= 2 && !sideKit) set(ix, iy, iz, C.TRIM);
      else if (j === 7) set(ix + s, iy, iz, C.CHROME);
      else if (full && j === 8 && z > 3.27) { set(ix, iy, iz, C.BLENS); set(ix - s, iy, iz, C.BLINK); } } }

  // Unterkante der Schweller liegt höher als die Radläufe: unterste Lage außen weg
  if (!plain && !sideKit) for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 1.2 && Zp(iz) < 3.8) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) > 0.55 && J(0) === 0 && reg[I(ix, 0, iz)] && reg[I(ix, 1, iz)]) set(ix, 0, iz, 0);

  // Fugengrund der Haube: über den Radhäusern ist das Blech nur eine Lage dick, dort kommt eine zweite darunter
  const topOf = (ix, iz) => { let q = GY - 1; while (q > 0 && !reg[I(ix, q, iz)]) q--; return q; };
  for (let iz = 1; iz < GZ - 1; iz++) if (Zp(iz) > 3.1 && Zp(iz) < 4.6) for (let ix = 2; ix < GX - 2; ix++) { const x = X(ix), z = Zp(iz), lid = (a, c) => K.inLid(Math.abs(a), c);
    if (lid(x, z) || ![-2, -1, 0, 1, 2].some((a) => [-2, -1, 0, 1, 2].some((c) => lid(x + a * r, z + c * r)))) continue;
    const q = topOf(ix, iz); for (const d of [1, 2]) if (q > 2 && !reg[I(ix, q - d, iz)] && Y(q - d) > 0.58) reg[I(ix, q - d, iz)] = 1; }

  // --- Haube: zwei Lüftungsgitter vor der Scheibe, Schlitze ein Voxel tief ---
  if (!K.bay && !K.st.hoodStyle && full) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 3.5 || z > 3.62) continue;
    for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c < 2 || c > 7) continue; let iy = GY - 1; while (iy > 2 && !reg[I(ix, iy, iz)]) iy--; if (reg[I(ix, iy, iz)] !== 1 || !reg[I(ix, iy - 1, iz)]) continue;
      if (c % 2) { set(ix, iy, iz, 0); set(ix, iy - 1, iz, C.INTAKE); } else set(ix, iy, iz, C.TRIM); } }
}

// Schwarze Gummilippe auf dem Kofferraumdeckel: ein Voxel hoch, läuft an den Seiten nach vorn aus
function wing({ put, r, C }) {
  const set = (x, y, z) => { put(x, y, z, C.TRIM); put(-x, y, z, C.TRIM); };
  for (let x = r / 2; x < 0.7; x += r / 2) for (let z = 0.13; z < 0.46; z += r / 2) {
    if (z > 0.29 && x < 0.66) continue;
    set(x, 0.729, z); set(x, 0.6875, z);
  }
}

// Spiegel am Fensterdreieck: gerundetes Gehäuse, Glas nach hinten
function mirror({ put, r, upper, C }) {
  for (let y = 0.7; y < 0.9; y += r / 2) for (let x = 0.78; x < 1.02; x += r / 2) for (let z = 2.84; z < 3.04; z += r / 2) {
    const e = Math.max(0, Math.abs(x - 0.9) - 0.07) ** 2 + Math.max(0, Math.abs(y - 0.8125) - 0.03) ** 2, zf = 3.01 - 0.4 * Math.max(0, x - 0.86);
    if (e < 0.0012 && z > 2.87 && z < zf) { const id = z < 2.87 + r && e < 0.0001 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.72; x < 0.86; x += r / 2) for (const z of [2.94, 2.98]) { put(x, 0.771, z, C.TRIM); put(-x, 0.771, z, C.TRIM); }
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), Türgriffe, Emblem, Wischer
function grooves(K) {
  const { g, X, Y, Zp, GX, GY, GZ, PAD, r, C } = K, pput = (x, y, z, id) => { const ix = Math.floor(x / r + GX / 2 + 1e-6), iy = Math.floor(y / r + 1e-6), iz = Math.floor((z + PAD) / r + 1e-6); if (ix >= 0 && iy >= 0 && iz >= 0 && ix < GX && iy < GY && iz < GZ) g.set(ix, iy, iz, id); };
  const { outer, groove, sideLines, lidGroove, faceLines } = grooveTools({ ...K, F: r, pput });
  // Säulen zwei Lagen dick, damit die nach innen geneigten Stufen zusammenhängen
  for (const s of [1, -1]) for (let iy = Math.floor(0.73 / r); Y(iy) < 1.18; iy++) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.2 || z > 3.2) continue;
    const ix = outer(iy, iz, s), id = ix >= 0 && Math.abs(X(ix)) < 0.8 ? g.get(ix, iy, iz) : 0; if (id && id !== C.GLASS && !g.get(ix - s, iy, iz)) g.set(ix - s, iy, iz, id); }
  sideLines([[[3.2, 0.73], [3.2, 0.13], [2.1, 0.13], [2.06, 0.17], [2.06, 0.73]]], [[0.5, 0.46], [0.5, 0.6], [0.67, 0.6], [0.67, 0.46]], 0.74);
  for (const s of [1, -1]) { const iy = Math.floor(0.6 / r); for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 2.12 || z > 2.31) continue; const ix = outer(iy, iz, s); if (ix < 0) continue;
    groove(outer(iy - 1, iz, s), iy - 1, iz, [-s, 0, 0], () => true); g.set(ix + s, iy, iz, C.CHROME); } }
  lidGroove(); lidGroove('rear');
  faceLines([[[0.62, 0.8], [0.62, 0.6], [0, 0.6]]], -1);
  // BMW-Emblem auf der Nase vor der Haube, bleibt beim Öffnen am Auto
  const top = (ix, iz) => { let q = GY - 1; while (q > 0 && !g.get(ix, q, iz)) q--; return q; }, m = GX / 2, z0 = Math.floor((4.58 + PAD) / r);
  for (const [a, c, id] of [[-1, 0, C.HOSE], [0, 0, C.LABEL], [-1, 1, C.LABEL], [0, 1, C.HOSE]]) { const q = top(m + a, z0 + c); if (q > 8) g.set(m + a, q, z0 + c, id); }
  // Wischer liegen flach unten in der Scheibe
  const wipe = (xa, za, xb, zb) => { for (let i = 0; i <= 60; i++) { const ix = Math.floor((xa + (xb - xa) * i / 60) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 60 + PAD) / r), q = top(ix, iz); if (q > 0 && g.get(ix, q, iz) === C.GLASS) g.set(ix, q, iz, C.HEATER); } };
  wipe(0.56, 3.13, 0.02, 3.22); wipe(-0.06, 3.13, -0.56, 3.22);
}

export const E24_FORM = { cabin, details, wing, mirror, grooves };
