// Shelby Mustang GT500 (1968) nach vier Fotos (Julius, 2026-12-24): Kameras der Fotos zurückgerechnet, Maße daraus.
// Höhen ab Unterkante Karosserie (20 cm über dem Boden), z = 0 Heck … 4,75 Bug. Alles in 24 Voxel/m; feiner sind nur
// Tuningteile (32) und Räder (48). Bug: Grill steht vorn, die Scheinwerfer sitzen 25 cm weiter hinten in den Kotflügeln (bow).
import { CLAMP, inPoly, segD, formTools, grooveTools } from './formTools.js';

const V = 1 / 24, DOME = 0.2, L = 4.75;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
// Querschnitt der Flanke: Schweller eingezogen, Lichtkante (0,53) am weitesten außen, darüber fällt die Schulter nach innen
const SECT = [[0, 0.05], [0.0832, 0.045], [0.0834, 0.01], [0.3, 0.005], [0.5, 0], [0.5416, 0], [0.5418, 0.03], [0.62, 0.045], [0.7, 0.075], [0.8, 0.1]];
const ROOF = [[0.62, 0.84], [0.9, 0.925], [1.2, 1.015], [1.5, 1.092], [1.64, 1.128], [2.1, 1.14], [2.5, 1.128], [2.64, 1.09], [3.21, 0.755]];
const CROWN = 0.05;
// Heckscheibe: halbe Breite ihrer Kante; daneben läuft die Dachflanke schräg bis zur Schulter
const WIN = (z) => PR([[0.62, 0.53], [1.5, 0.575]], z);

export const GT500 = {
  form: 'gt500', vox24: true, fugeWand: true, archTight: true, wellArc: true, noFall: true, rearSeat: true, name: 'Shelby GT500', L, W: 1.75, rOH: 1.1, belt: 0.69, deck: 0.76, hoodF: 0.6, cab: [0.66, 1.5, 2.64, 3.21], roof: 1.14, rc: 0.1,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.55, x1: 0.8, top: 0.5417, bot: 0.3333 }, rim: 'shelby', tips: 'dual', tipSet: [[[0.47, 0.062]], [1, -1]], tipY: 0.156, tipZ: 0.13, tipEnd: 0.45, mufZ: 0.86, mufDark: true, spoiler: 'form', bay: 'front', lens: 0xd3dbe0, tailLens: 0x9a1016, glass: 0x2b363d, seat: 0x1f2023,
  archTrim: 0, sill: 0.02, round: 0.07, rbot: 0.03, crown: 0, cornerBoost: 0.02, dome: DOME, rcF: 0.1, roofCrown: CROWN, endR: 0.1, endRr: 0.1, hoodNose: 0.12, frontRecess: true,
  plan: [[0, 0.8], [0.12, 0.83], [0.5, 0.87], [1.0, 0.9], [3.7, 0.9], [4.1, 0.88], [4.4, 0.845], [4.75, 0.8]],
  flank: (z, y) => {
    const d = PR(SECT, y);
    // eingezogenes Feld unter der Lichtkante, läuft auf die Seitenhutze zu
    return z > 1.55 && z < 3.3 && y > 0.29 && y < 0.5 ? d + 0.045 : d;
  },
  // mit Front-Bodykit geht die Schürze gerade nach unten, sonst ist unter ihr vor dem Rad frei
  noseKit: [[0, 0], [0.2083, 0], [0.3333, 0.06], [0.55, 0.04], [0.5833, 0.06], [0.625, 0.13], [0.66, 0.25]],
  noseIn: [[0, 0.95], [0.0832, 0.95], [0.0834, 0.26], [0.125, 0.18], [0.1666, 0.12], [0.2083, 0.09], [0.3333, 0.06], [0.55, 0.04], [0.5833, 0.06], [0.625, 0.13], [0.66, 0.25]],
  bow: (ax) => PR([[0, 0], [0.3, 0.01], [0.5, 0.03], [0.6, 0.22], [0.72, 0.24], [0.8, 0.27], [0.9, 0.36]], ax),
  // mit Heck-Bodykit geht die Schürze gerade nach unten, sonst läuft die Unterseite zum Hinterrad hoch
  tailKit: [[0, 0.12], [0.33, 0.12], [0.4166, 0.11], [0.6249, 0.1], [0.625, 0.05], [0.72, 0.045]],
  tailIn: [[0, 0.76], [0.0833, 0.74], [0.0834, 0.6], [0.125, 0.45], [0.1666, 0.22], [0.2083, 0.15], [0.33, 0.12], [0.4166, 0.11], [0.6249, 0.1], [0.625, 0.05], [0.72, 0.045]],
  lid: [[0.1, 0.66], [0.62, 0.62], [3.2, 0.68], [4.35, 0.6], [4.55, 0.54]],
  topProf: [[0, 0.72], [0.12, 0.725], [0.3, 0.752], [0.655, 0.845], [0.665, 0.752], [1.16, 0.785], [1.42, 0.765], [1.62, 0.715], [1.8, 0.692], [3.0, 0.685], [3.2, 0.69], [3.215, 0.757], [3.44, 0.75], [3.82, 0.718], [4.26, 0.682], [4.42, 0.668], [4.43, 0.62], [4.62, 0.605], [4.75, 0.575]],
  hood: (ax, z) => {
    if (z < 0.66) return PR([[0, 0.01], [0.3, 0.035], [0.66, 0.095]], z) * CLAMP((ax - 0.5) / 0.3, 0, 1) ** 1.2;           // Heckdeckel fällt zu den Flanken ab
    return z > 3.21 ? PR([[3.21, 0.07], [3.84, 0.062], [4.4, 0.04], [4.75, 0.03]], z) * CLAMP(ax / 0.72, 0, 1) ** 2 : 0;
  },
  roofProf: ROOF,
  cabW: (y, top, hw0, z) => {
    const side = () => { const k = CLAMP((y - 0.98) / 0.13, 0, 1); return hw0 - 0.1 - (y - top) * 0.33 - 0.07 * (1 - Math.sqrt(1 - k * k)); };
    if (z > 1.75) return side();
    const w = WIN(z), ye = PR(ROOF, z) - CROWN * (w / 0.75) ** 2, t = CLAMP((y - top) / Math.max(0.03, ye - top), 0, 1), sail = 0.815 + (w + 0.03 - 0.815) * t ** 1.25;
    const m = CLAMP((z - 1.45) / 0.3, 0, 1); return sail + (side() - sail) * m;
  },
  lampCell: (ax, y, z) => z > 4.3 && y > 0.3333 && y < 0.5833,   // Grill und Scheinwerfer bleiben bei offener Haube stehen
  tailC: [0.5, 0.5],
};

// Seitenscheibe aus den Seitenfotos [z, y]: vorn spitz mit Dreiecksscheibe, hinten runde Ecke
const DLO = [[2.9, 0.7], [2.52, 1.01], [2.24, 1.045], [1.87, 1.035], [1.72, 1.0], [1.675, 0.88], [1.74, 0.7]];
function cabin(C, { ax, y, z, hwc, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && z > 1.55 && z < 3.0) {
    if (inPoly(DLO, z, y)) return Math.abs(z - 2.47) < r * 0.52 ? C.CHROME : C.GLASS;
    if (z < 2.5 || y < 0.72) return y > 1.06 ? roofId : upper;
    return y > 1.05 ? roofId : C.CHROME;                          // A-Säule: Chromrahmen von Front- und Dreiecksscheibe
  }
  if (z + k > 2.66) {                                             // Frontscheibe im Chromrahmen, unten der Wischerkasten
    const u = hwc - 0.05 - ax; if (y > 1.05) return roofId; if (u < 0) return y > 0.755 ? C.CHROME : upper;
    if (y < 0.755) return ax < 0.6 ? C.TRIM : upper;
    return C.GLASS;
  }
  const zl = z - k * 0.45;
  if (zl < 1.5 && y < 1.07) { const u = WIN(z) - ax; return u < 0 ? upper : C.GLASS; }
  return roofId;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, plain, keep } = K, { mapF, mapB, front, back, sink } = formTools(K);
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, m = GX / 2;
  const set = (ix, iy, iz, id) => { if (ix > 0 && iy >= 0 && iz > 0 && ix < GX - 1 && iy < GY && iz < GZ - 1) reg[I(ix, iy, iz)] = id === upper ? 1 : id ? 100 + id : 0; };
  const Zi = (z) => (z + K.PAD) / r - 0.5;                         // Meter → Rasterstelle
  const top = (ix, iz) => { let q = GY - 1; while (q > 0 && !reg[I(ix, q, iz)]) q--; return q; };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== m; ix -= s) if (reg[I(ix, iy, iz)]) return ix; return -1; };

  // --- Scheinwerfer: runder Chromtopf, vorn Klarglas, dahinter Hohlraum, Reflektor und Birne ---
  const HC = 16, HJ = 10, ring = (c, j) => { const a = Math.abs(c - HC), e = Math.abs(j - HJ); return a > 2 || e > 2 || a + e > 3 ? 0 : a === 2 || e === 2 ? 1 : 2; };   // 1 = Rand, 2 = Mitte
  const hz = [0, 0], near = [9, 9], cells = [];
  for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)), q = ring(c, J(iy)); if (!q) continue; const f = front(ix, iy), s = X(ix) > 0 ? 1 : 0; if (f < 0) continue; cells.push([ix, iy, f, q, s]); const d = Math.hypot(Math.abs(X(ix)) - (HC + 0.5) * V, Y(iy) - (HJ + 0.5) * V); if (d < near[s]) { near[s] = d; hz[s] = f; } }
  for (const [ix, iy, f, q, s] of cells) { const p = hz[s] + 1;
    for (let i = p + 1; i <= f; i++) set(ix, iy, i, 0);
    for (let i = Math.min(f, p - 4); i < p; i++) if (!reg[I(ix, iy, i)]) set(ix, iy, i, upper);
    if (q === 1) { set(ix, iy, p, C.LENS); for (let i = 1; i < 4; i++) set(ix, iy, p - i, C.CHROME); }
    else { const mid = Math.hypot(Math.abs(X(ix)) - (HC + 0.5) * V, Y(iy) - (HJ + 0.5) * V) < near[s] + 1e-6; set(ix, iy, p, C.LENS); set(ix, iy, p - 1, mid && full ? C.LED : 0); set(ix, iy, p - 2, mid ? C.LED : C.REVERSE); set(ix, iy, p - 3, C.CHROME); } }

  // --- Grill: Chromrahmen bündig, dahinter tief liegendes Wabengitter, darin zwei eckige Lucas-Zusatzscheinwerfer ---
  const GW = { 8: 12, 9: 12, 10: 12, 11: 12, 12: 11, 13: 10 }, f0 = new Map();
  for (let iy = 0; iy < GY; iy++) if (GW[J(iy)] !== undefined) for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= GW[J(iy)]) f0.set(ix + ',' + iy, front(ix, iy));
  let gp = 1e9; for (const [k, f] of f0) if (col(X(+k.split(',')[0])) <= 9) gp = Math.min(gp, f);       // Grillebene
  for (const [k, f] of f0) { const [ix, iy] = k.split(',').map(Number), c = col(X(ix)), j = J(iy); if (f < 0) continue;
    if (c === GW[j] || j === 13) { set(ix, iy, f, C.CHROME); for (let i = 1; i < 5; i++) if (reg[I(ix, iy, f - i)]) set(ix, iy, f - i, C.TRIM); continue; }
    for (let i = f; i > gp - 4; i--) set(ix, iy, i, 0);
    if (j === 8) for (let i = f; i > gp - 4; i--) if (reg[I(ix, iy - 1, i)] === 1) set(ix, iy - 1, i, C.TRIM);   // Boden der Öffnung dunkel
    const web = (c + iy) % 2; set(ix, iy, gp - 3, web ? C.TRIM : 0); set(ix, iy, gp - 4, C.GRILLE); set(ix, iy, gp - 5, C.GRILLE);
    if (full && c >= 6 && c <= 9) { const e = c === 6 || c === 9;                                         // Lampe 4 × 3, Ecken gerundet, Chromfassung
      if (j === 10) { set(ix, iy, gp, e ? C.CHROME : C.LENS); set(ix, iy, gp - 1, e ? C.HOUSING : C.LAMPL); set(ix, iy, gp - 2, C.HOUSING); set(ix, iy, gp - 3, C.HOUSING); }
      else if (!e && j === 8) set(ix, iy, gp - 2, C.HUB);
      else if (!e && (j === 9 || j === 11)) { set(ix, iy, gp, C.CHROME); for (let i = 1; i < 4; i++) set(ix, iy, gp - i, C.HOUSING); } }
  }

  if (!KF) {
    // Unterer Lufteinlass im Chromrahmen, zwei Lagen Lamellen dahinter
    const lo = new Map(); for (let iy = 0; iy < GY; iy++) if (J(iy) >= 3 && J(iy) <= 6) for (let ix = 0; ix < GX; ix++) lo.set(ix + ',' + iy, front(ix, iy));
    const LW = { 3: 9, 4: 10, 5: 11, 6: 11 };
    for (const [k, f] of lo) { const [ix, iy] = k.split(',').map(Number), c = col(X(ix)), j = J(iy); if (c > LW[j] || f < 0) continue;
      if (c === LW[j] || j === 3) { set(ix, iy, f, C.CHROME); continue; }
      for (let i = 0; i < 4; i++) set(ix, iy, f - i, 0); set(ix, iy, f - 4, C.GRILLE); set(ix, iy, f - 5, C.GRILLE);
      if (full && c % 4 === 0 && c) set(ix, iy, f - 3, C.TRIM); }
    // Runde Standlichter in der Schürze: Klarglas in einer Mulde, dahinter der weiße Reflektor
    for (const [ix, iy, f] of sink(mapF, (ax, y) => (col(ax) >= 15 && col(ax) <= 16 && col(y) >= 4 && col(y) <= 5 ? 2 * V : 0), C.CHROME, false, upper)) if (full) { set(ix, iy, f - 1, C.REVERSE); set(ix, iy, f, C.LENS); }
    // Stoßstange: Chromblatt vor dem Bug, außen um die Ecke bis kurz vor den Radlauf, Unterkante in der Mitte ausgespart
    if (!plain) { const zb = (ax) => L + 0.02 - PR([[0, 0], [0.45, 0.04], [0.6, 0.12], [0.72, 0.19], [0.8, 0.27], [0.86, 0.36], [0.9, 0.46]], ax);
      for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j < 6 || j > 7) continue; for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)), c = col(ax); if (ax > 0.9 || (j === 6 && c < 4)) continue;
        const a = Math.round(Zi(zb(ax))), e = Math.min(a - 1, Math.round(Zi(zb(ax + r)))); let i = a; for (; i >= Math.min(a - 1, e); i--) set(ix, iy, i, C.CHROME);
        if (j === 7 || c > LW[6]) for (; i > a - 14 && !reg[I(ix, iy, i)] && Zp(i) > 4.28; i--) set(ix, iy, i, ax > 0.8 ? 0 : j === 7 && c > 12 ? C.CHROME : C.TRIM); } } }
  }

  // --- Heck: silberne Blende, darin je Seite sechs rote Kammern mit Chromstegen, Mitte Tankdeckel ---
  const b0 = new Map(); for (let iy = 0; iy < GY; iy++) if (J(iy) >= 10 && J(iy) <= 14) for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= 18) b0.set(ix + ',' + iy, back(ix, iy));
  const bp = back(m, Math.floor(12 * V / r + 1e-6));               // Ebene der Blende
  for (const [k, f] of b0) { const [ix, iy] = k.split(',').map(Number), c = col(X(ix)), j = J(iy); if (f < 0) continue;
    for (let i = f; i < bp; i++) set(ix, iy, i, 0);
    for (let i = bp; i < f; i++) set(ix, iy, i, upper);
    if (j < 11 || j > 13 || c < 3 || c > 17) { set(ix, iy, bp, C.TURBC); continue; }
    set(ix, iy, bp, C.TLENS);
    if (full && (c === 4 || c === 7 || c === 10 || c === 13 || c === 16)) { set(ix, iy, bp + 1, C.TURBC); set(ix, iy, bp + 2, C.TURBC); }   // Stege hinter dem Glas trennen die sechs Kammern
    else { set(ix, iy, bp + 1, 0); set(ix, iy, bp + 2, C.TAIL); } set(ix, iy, bp + 3, C.HOUSING); }
  if (full) for (let ix = m - 2; ix < m + 2; ix++) for (let iy = 10; iy <= 13; iy++) { const e = (ix === m - 2 || ix === m + 1) && (iy === 10 || iy === 13); if (e) continue;   // Tankdeckel steht vor
    const mid = ix >= m - 1 && ix <= m && iy >= 11 && iy <= 12; set(ix, iy, bp - 1, mid ? 0 : C.CHROME); set(ix, iy, bp, mid ? C.DISC : C.CHROME); }
  // Schriftzug SHELBY: sechs aufgesetzte Chromteile am Bug und auf der Heckblende
  if (full) for (const c of [1, 4, 7]) for (const s of [1, -1]) { const ix = s > 0 ? m + c : m - 1 - c; const f = front(ix, 14), q = back(ix, 15); if (f > 0) set(ix, 14, f, C.CHROME); if (q > 0) set(ix, 15, q, C.CHROME); }

  if (!KR) {
    // Kennzeichen in seiner Mulde unter der Stoßstange, runde Rückfahrlichter im Chromtopf
    for (const [ix, iy, f, n] of sink(mapB, (ax, y) => (col(ax) <= 3 && col(y) >= 5 && col(y) <= 7 ? 2 * V : 0), C.TRIM, false)) if (full) set(ix, iy, f + n - 1, iy === 6 && '1011011'[m + 3 - ix] === '1' ? C.PLATETXT : C.PLATE);
    if (full) for (const s of [1, -1]) for (const c of [14, 15]) for (const iy of [5, 6]) { const ix = s > 0 ? m + c : m - 1 - c, f = back(ix, iy), p = back(s > 0 ? m + 14 : m - 15, 6); if (f < 0) continue;
      for (let i = p - 1; i <= f; i++) set(ix, iy, i, C.CHROME); set(ix, iy, p - 1, C.LENS); set(ix, iy, p, C.REVERSE); }
    // Stoßstange hinten: Chromblatt, um die Ecken gezogen, Enden höher
    if (!plain) { const zb = (ax) => PR([[0, 0], [0.5, 0.015], [0.72, 0.05], [0.8, 0.1], [0.85, 0.18], [0.88, 0.26]], ax);
      for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j < 8 || j > 10) continue; for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)), c = col(ax); if (ax > 0.88 || (j === 10 && c < 18)) continue;
        const a = Math.round(Zi(zb(ax))), e = Math.max(a + 1, Math.round(Zi(zb(ax + r)))); let i = a; for (; i <= e; i++) set(ix, iy, i, C.CHROME);
        for (; i < a + 8 && !reg[I(ix, iy, i)] && Zp(i) < 0.3; i++) set(ix, iy, i, C.CHROME); } } }
  }

  // --- Seiten ---
  if (!plain) for (const s of [1, -1]) {
    for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz);
      for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j > 12) break; const ix = outer(iy, iz, s); if (ix < 0 || reg[I(ix, iy, iz)] !== 1) continue;
        const side = !reg[I(ix + s, iy, iz)] && Math.abs(X(ix)) > 0.6; if (!side) continue;
        if (z > 1.46 && z < 3.46 && !sideKit) {                      // Schweller grau, Chromleiste, weiße Streifen
          if (j === 0 && z > 1.52 && z < 3.4 && reg[I(ix, iy + 1, iz)]) { set(ix, iy, iz, 0); if (reg[I(ix - s, iy, iz)] === 1) set(ix - s, iy, iz, C.HUB); } else if (j <= 1) set(ix, iy, iz, C.HUB); else if (j === 2) set(ix, iy, iz, C.CHROME);
          else if (j === 4 || j === 5) { const t = Math.round((z - 3.0) / V); if (!full || z < 2.98 || ![0, 3, 5, 7].includes(t)) set(ix, iy, iz, C.LABEL); } }
        // Seitenleuchten: hinten rot im Chromrahmen, vorn orange
        const kr = Math.round((z - 0.32) / V), kf = Math.round((z - 4.36) / V);
        if (full && !KR && (j === 11 || j === 12) && Math.abs(kr) <= 2) { if (Math.abs(kr) === 2) set(ix, iy, iz, C.CHROME); else { set(ix, iy, iz, C.TLENS); set(ix - s, iy, iz, C.TAIL); } }
        if (full && !KF && j === 4 && Math.abs(kf) <= 1) { if (kf) set(ix, iy, iz, C.CHROME); else { set(ix, iy, iz, C.LENS); set(ix - s, iy, iz, C.LENSG); } }
      } }
    // Untere Hutze hinter der Tür: steht vor, nach vorn offen, innen drei Voxel tief
    const zi = (z) => Math.floor((z + K.PAD) / r + 1e-6);
    let base = 0; for (let iy = 0; iy < GY; iy++) if (J(iy) >= 7 && J(iy) <= 12) for (let iz = zi(1.5); iz < zi(1.76); iz++) { const ix = outer(iy, iz, s); if (ix >= 0) base = Math.max(base, Math.abs(ix - m + 0.5)); }
    const bx = Math.round(m - 0.5 + s * base);                      // äußerste Lage der Flanke
    for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j < 7 || j > 12) continue; for (let iz = zi(1.5); iz < zi(1.76); iz++) { const e = zi(1.76) - 1 - iz, edge = j === 7 || j === 12; 
      let q = bx; while (q !== m && !reg[I(q, iy, iz)]) { set(q, iy, iz, upper); q -= s; }
      if (!(edge && (e === 0 || iz === zi(1.5)))) set(bx + s, iy, iz, upper);
      if (!edge && e < 3) { set(bx, iy, iz, 0); set(bx - s, iy, iz, C.INTAKE); }
      if (!edge && e === 3) set(bx, iy, iz, C.INTAKE); } }
    // Obere Hutze an der C-Säule: wächst hinter der Tür aus dem Blech, hinten offen (hohl, eine Lage Außenwand)
    for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j < 19 || j > 23) continue;
      const ref = outer(iy, zi(1.62), s), end = 1.13 - (j - 19) * 0.035; if (ref < 0) continue;
      for (let iz = zi(end); iz < zi(1.6); iz++) { const z = Zp(iz), ix = outer(iy, iz, s), lim = ref + (z < 1.5 && j < 23 ? s : 0); if (ix < 0) continue;
        const open = j > 19 && j < 23 && z < end + 0.17;
        const a = (lim - ix) * s > 5 ? lim - 5 * s : ix, wall = z < end + 0.17 + r;                         // nie quer über die Heckscheibe
        for (let q = a === ix ? ix + s : a; (lim - q) * s >= 0; q += s) set(q, iy, iz, j > 19 && j < 23 && wall && q !== lim ? (open ? 0 : C.INTAKE) : upper);
        if (open) set(a, iy, iz, C.INTAKE); } }
  }

  // Einzelne Dellen in der Flanke schließen (Stufen von Kotflügel, Säule und Hutze treffen dort aufeinander)
  for (let n = 0; n < 2; n++) for (const s of [1, -1]) for (let iy = 1; iy < GY - 1; iy++) if (J(iy) >= 13 && J(iy) <= 23) for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); if (z < 0.4 || z > 1.7) continue; const ix = outer(iy, iz, s); if (ix < 0 || (reg[I(ix, iy, iz)] !== 1 && reg[I(ix, iy, iz)] !== 2)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, c]) => reg[I(ix + s, iy + a, iz + c)]).length > 2) set(ix + s, iy, iz, upper); }

  // Fugengrund der Haube: über den Radhäusern ist das Blech nur eine Lage dick, dort kommt eine zweite darunter
  for (let iz = 1; iz < GZ - 1; iz++) if (Zp(iz) > 3.15 && Zp(iz) < 4.62) for (let ix = 2; ix < GX - 2; ix++) { const x = X(ix), z = Zp(iz), lid = (a, c) => K.inLid(Math.abs(a), c);
    if (lid(x, z) || ![-2, -1, 0, 1, 2].some((a) => [-2, -1, 0, 1, 2].some((c) => lid(x + a * r, z + c * r)))) continue;
    const q = top(ix, iz); for (const d of [1, 2]) if (q > 2 && !reg[I(ix, q - d, iz)] && Y(q - d) > 0.585) reg[I(ix, q - d, iz)] = 1; }

  // --- Haube: zwei breite Hutzen vorn (nach vorn offen), Entlüftung vor der Scheibe ---
  if (!K.st.hoodStyle && !K.st.noHood) { const q0 = Math.floor(16 * V / r + 1e-6), ze = Math.floor((4.43 + K.PAD) / r + 1e-6);
    for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c < 1 || c > 11) continue;
      for (let iz = ze - Math.round(0.7 / r); iz < ze; iz++) { const q = top(ix, iz); if (reg[I(ix, q, iz)] !== 1) continue; for (let i = q + 1; i <= q0; i++) set(ix, i, iz, upper); }
      if (full && c > 1 && c < 11) for (let d = 1; d <= 4; d++) { for (const q of [q0 - 1]) set(ix, q, ze - d, d === 4 ? C.INTAKE : 0); if (reg[I(ix, q0 - 2, ze - d)] === 1 || !reg[I(ix, q0 - 2, ze - d)]) set(ix, q0 - 2, ze - d, C.INTAKE); } } }
  if (!K.bay && !K.st.hoodStyle && !K.st.noHood && full) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 3.36 || z > 3.56) continue;
    for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c < 4 || c > 10) continue; const iy = top(ix, iz); if (reg[I(ix, iy, iz)] !== 1 || !reg[I(ix, iy - 1, iz)]) continue;
      if (iz % 2) { set(ix, iy, iz, 0); set(ix, iy - 1, iz, C.INTAKE); } } }
}

// Heckbürzel: letzte Kante des Kofferraumdeckels, ein Voxel hoch, läuft außen in die Kotflügel aus
function wing({ put, r, upper }) {
  for (let x = r / 4; x < 0.77; x += r / 2) for (let z = 0.05; z < 0.2; z += r / 2) { if (z > 0.17 - 0.06 * (x / 0.79) ** 2) continue; for (const y of [0.688, 0.729]) { put(x, y, z, upper); put(-x, y, z, upper); } }
}

// Eckiger Chromspiegel auf der Tür, Glas nach hinten vertieft
function mirror({ put, r, C }) {
  const two = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let x = 0.812; x < 0.93; x += r / 2) for (let y = 0.77; y < 0.83; y += r / 2) for (let z = 2.52; z < 2.62; z += r / 2) two(x, y, z, z < 2.54 && x > 0.834 ? C.LENSG : C.CHROME);
  for (let y = 0.69; y < 0.76; y += r / 2) for (const x of [0.81, 0.83]) two(x, y, 2.56, C.CHROME);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), Türgriffe, Embleme, Wischer
function grooves(K) {
  const { g, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF } = K, pput = (x, y, z, id) => { const ix = Math.floor(x / r + GX / 2 + 1e-6), iy = Math.floor(y / r + 1e-6), iz = Math.floor((z + PAD) / r + 1e-6); if (ix >= 0 && iy >= 0 && iz >= 0 && ix < GX && iy < GY && iz < GZ) g.set(ix, iy, iz, id); };
  const { outer, sideLines, lidGroove, groove } = grooveTools({ ...K, F: r, pput });
  // Säulen zwei Lagen dick, damit die nach innen geneigten Stufen zusammenhängen
  for (const s of [1, -1]) for (let iy = Math.floor(0.69 / r); Y(iy) < 1.1; iy++) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 0.7 || z > 3.1) continue;
    const ix = outer(iy, iz, s), id = ix >= 0 && Math.abs(X(ix)) < 0.84 ? g.get(ix, iy, iz) : 0; if (id && id !== C.GLASS && !g.get(ix - s, iy, iz)) g.set(ix - s, iy, iz, z < 1.7 ? C.TRIM : id); }
  sideLines([[[3.04, 0.67], [3.04, 0.146], [1.86, 0.146], [1.81, 0.2], [1.81, 0.67]]], [[-9, -9], [-9, -9.1]], 0.69);
  for (const s of [1, -1]) { const iy = Math.floor(0.605 / r); for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.88 || z > 2.07) continue; const ix = outer(iy, iz, s); if (ix < 0) continue;
      groove(outer(iy - 1, iz, s), iy - 1, iz, [-s, 0, 0], () => true); g.set(ix + s, iy, iz, C.CHROME); }                  // Türgriff über seiner Mulde
    for (const [j, a] of [[10, 0], [11, 0]]) { const iz = Math.floor((3.22 + PAD) / r) + a, ix = outer(j, iz, s); if (ix > 0) g.set(ix + s, j, iz, C.CHROME); } }   // Cobra am Kotflügel
  // Front- und Heckscheibe: ringsum ein Voxel Chrom, wo das Glas ans Blech stößt
  { const L = []; for (let iz = 1; iz < GZ - 1; iz++) for (let iy = 16; iy < GY - 1; iy++) for (let ix = 1; ix < GX - 1; ix++) { if (g.get(ix, iy, iz) !== C.GLASS) continue; const z = Zp(iz), ax = Math.abs(X(ix)), k = DOME * (ax / 0.75) ** 2, y = Y(iy), fr = z + k > 2.6 && !(ax > 0.6 && inPoly(DLO, z, y)), re = z < 1.6 && ax < 0.6; if (!fr && !re) { if (ax < 0.6 || !inPoly(DLO, z, y)) continue; const t = X(ix) > 0 ? 1 : -1;   // Seitenscheibe: Chromleiste auf dem Blech ringsum
        for (const [c, e] of [[1, 0], [-1, 0], [0, -1]]) { const q = outer(iy + c, iz + e, t); if (q > 0 && Math.abs(q - ix) < 3 && g.get(q, iy + c, iz + e) === K.upper) L.push([q, iy + c, iz + e]); } continue; }
      const s = X(ix) > 0 ? 1 : -1; if ([[s, 0, 0], [0, 1, 0], [0, 0, fr ? -1 : 1], [s, 1, 0], [s, 0, fr ? -1 : 1], ...(re ? [[0, 0, -1], [0, -1, 0]] : [])].some(([a, c, e]) => { const q = g.get(ix + a, iy + c, iz + e); return q === K.upper || (c > 0 && q === C.TRIM && y > 1); })) L.push([ix, iy, iz]); }
    for (const q of L) g.set(...q, C.CHROME); }
  lidGroove(); lidGroove('rear');
  const top = (ix, iz) => { let q = GY - 1; while (q > 0 && !g.get(ix, q, iz)) q--; return q; };
  if (!K.lidOpen) for (const s of [1, -1]) { const ix = Math.floor(s * 0.5 / r + GX / 2), iz = Math.floor((4.46 + PAD) / r), q = top(ix, iz); if (q > 8) g.set(ix, q + 1, iz, C.CHROME); }   // Haubenverschlüsse
  // Wischer liegen flach unten in der Scheibe
  const wipe = (xa, za, xb, zb) => { for (let i = 0; i <= 60; i++) { const ix = Math.floor((xa + (xb - xa) * i / 60) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 60 + PAD) / r), q = top(ix, iz); if (q > 0 && g.get(ix, q, iz) === C.GLASS) g.set(ix, q, iz, C.HEATER); } };
  wipe(0.5, 3.04, 0.02, 3.12); wipe(-0.06, 3.12, -0.5, 3.04);
}

export const GT500_FORM = { cabin, details, wing, mirror, grooves };
