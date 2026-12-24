// Ford F-150 „Dentside“ (1976, kurze Ladefläche) nach Fotos (Julius, 2026-12-24): Seitenlinie am Seitenfoto ausgemessen (Radstand = Maßstab).
// Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Stoßstange hinten … 5,0 Stoßstange vorn. Alles in 24 Voxel/m; nur Tuningteile sind feiner.
import { inPoly, segD, formTools, lampLayers } from './formTools.js';

const V = 1 / 24, L = 5.0, DOME = 0.07;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
const BED = [0.2, 2.2], GAPZ = [2.2, 2.26];              // Ladefläche innen, Spalt zwischen Ladefläche und Kabine

export const F150 = {
  form: 'f150', vox24: true, wellArc: true, noFall: true, fugeWand: true, name: 'Ford F-150', L, W: 1.91, rOH: 1.17, belt: 1.0, deck: 1.0, hoodF: 0.93, cab: [2.27, 2.36, 3.2, 3.62], roof: 1.55, rc: 0.05, rcF: 0.06,
  head: 'f150', tail: 'f150', grille: 'none', lamp: { x0: 0, x1: 1.0, top: 0.875, bot: 0.4167 }, rim: 'steel', tips: 'single', tipZ: 0.1, tipEnd: 0.5, mufZ: 0.45, mufDark: true, bay: 'front', lens: 0xc6d2da, tailLens: 0x8a1216, glass: 0x27323a, seat: 0x2b2826,
  archTrim: 0, round: 0.05, crown: 0, cornerBoost: 0, rbot: 0.03, endR: 0.1, endRr: 0.1, hoodNose: 0.07, dome: DOME, roofCrown: 0.035,
  lipMax: 0.69,                                          // über den Radläufen läuft die Seitenrille ungestört durch
  lampCell: (ax, y, z) => z > 4.57 && y > 0.12 && (z > 4.84 || y < (ax > 0.46 ? 0.875 : 0.9166)), frontRecess: true, lidClean: true,
  plan: [[0, 1.0], [L, 1.0]],
  // Flanke: unten eingezogen, Hauptfläche, die typische Seitenrille („Dentside“), Schulter
  sect: [[0, 0.042], [0.2916, 0.042], [0.2917, 0], [0.7083, 0], [0.7084, 0.042], [0.8333, 0.042], [0.8334, 0], [1.2, 0]],
  cabProf: [[0, 0.95], [0.3, 0.915], [0.7, 0.855], [0.85, 0.825], [0.93, 0.78], [1, 0.68]],
  noseIn: [[0, 0.24], [0.2083, 0.24], [0.2084, 0], [0.375, 0], [0.3751, 0.12], [0.9166, 0.12], [0.9167, 0.15], [1, 0.2]],
  tailIn: [[0, 0.3], [0.2083, 0.3], [0.2084, 0], [0.375, 0], [0.3751, 0.12], [0.9583, 0.12], [0.9584, 0.16], [1.1, 0.16]],
  tailKit: [[0, 0.12], [0.2083, 0.12], [0.2084, 0], [0.375, 0], [0.3751, 0.12], [0.9583, 0.12], [0.9584, 0.16], [1.1, 0.16]],     // unter Heck-Bodykit und Diffusor bis unten geschlossen
  tailDiff: [[0, 0.02], [0.2083, 0.02], [0.2084, 0], [0.375, 0], [0.3751, 0.12], [0.9583, 0.12], [0.9584, 0.16], [1.1, 0.16]],
  bow: () => 0,
  hood: (ax, z) => (z > 3.72 && ax > 0.46 ? 0.0417 : 0),   // Haubenmitte steht mit zwei Längsknicken vor
  lid: [[0, 0.83], [3.6, 0.83], [L, 0.83]],
  topProf: [[0, 1.0], [3.62, 1.0], [3.7, 0.99], [4.36, 0.99], [4.4, 0.95], [L, 0.95]],
  roofProf: [[2.27, 1.0], [2.36, 1.47], [2.41, 1.53], [2.5, 1.55], [3.1, 1.55], [3.19, 1.525], [3.26, 1.43], [3.62, 1.0]],
  // Ladefläche: 2 Voxel Wand, oben eingerollter Rand, Ecksäulen hinten für die Rückleuchten
  bed: BED,
  bedCut: (ax, y, z, r) => r > 0.05 ? z > 0.12 + r * 1.2 && ax < 0.95 - r * 1.3 : ax < (y > 0.955 ? 0.87 : z < 0.33 ? 0.79 : 0.915),
  tailC: [0.9, 0.62], wingZ: -0.08,
};

// Türscheibe [z, y]: vorn entlang der A-Säule, davor das Ausstellfenster
const DF = [[3.43, 1.04], [3.12, 1.4], [2.5, 1.4], [2.5, 1.04]];
function cabin(C, q) { const id = cabinId(C, q); return id === C.CHROME && q.r > 0.07 ? q.upper : id; }   // grobe Ferne: Zierrahmen in Wagenfarbe
function cabinId(C, { ax, y, z, hwc, eT, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.09 && z > 2.45 && z < 3.5) {
    if (inPoly(DF, z, y)) return Math.abs(z - 3.02) < r * 0.51 ? C.CHROME : y < 1.05 ? C.TRIM : C.GLASS;   // Steg des Ausstellfensters
    if (y > 1.4 && y < 1.45 && z < 3.24) return C.CHROME;                                               // Regenrinne
  }
  if (z + k > (y > 1.37 ? 3.17 : 3.235)) { const e = hwc - 0.1; if (ax < e && y < 1.43) return ax > e - r || y < top + 0.03 || y > 1.43 - r ? C.CHROME : C.GLASS; return upper; }
  if (z - k * 0.45 < 2.42 && y > top && !(eT && y > 1.5)) { const e = hwc - 0.1;                       // Heckscheibe mit Chromrahmen
    if (ax < e && y > 1.04 && y < 1.417) return ax > e - r || y < 1.04 + r || y > 1.417 - r ? C.CHROME : C.GLASS; return upper; }
  return eT || y > 1.45 ? roofId : upper;
}

// Buchstaben 3×3 (oben zuerst)
const ABC = { F: ['111', '110', '100'], O: ['111', '101', '111'], R: ['110', '111', '101'], D: ['110', '101', '110'] };
const letter = (n, row) => { for (const [s, k] of [[-14, 'F'], [-6, 'O'], [3, 'R'], [11, 'D']]) if (n >= s && n < s + 3) return ABC[k][row][n - s] === '1'; return false; };
const plateTxt = (n, row) => ['1011011', '1101011'][row]?.[n + 3] === '1';

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, st, sideKit, upper } = K, { front, back } = formTools(K), lamp = lampLayers(K);
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, B = 100 + upper, num = (ix) => Math.floor(X(ix) / V + 1e-6);
  const noKit = !KF && !KR && !sideKit && !st.front && !st.rear && !st.kitFender;

  // --- Unterkante: Blech endet wie beim echten Pickup höher, darunter nur der dunkle Rahmen in der Mitte ---
  if (noKit) for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j > 2) break;
    for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); 
      for (let ix = 0; ix < GX; ix++) { const i = I(ix, iy, iz); if (reg[i] !== 1) continue; reg[i] = Math.abs(X(ix)) < 0.58 && z > 0.3 && z < 4.7 ? 100 + C.TRIM : 0; } } }
  // Blechlippe rund um die Radläufe steht einen Voxel vor
  if (full && !st.flare && !st.kitFender && !sideKit && !KF && !KR) { const add = []; for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) { const y = Y(iy), z = Zp(iz); if (J(iy) < 3 || J(iy) > 14 || !K.archEdge) continue; const e = K.archEdge(z, y); if (e < 0 || e > 0.05) continue;
    for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] === 1 && col(X(ix)) >= 22) add.push([ix, iy, iz, s]); break; } }
    for (const [ix, iy, iz, s] of add) for (let c = col(X(ix)) + 1; c <= 24; c++) reg[I(s > 0 ? GX / 2 + c : GX / 2 - 1 - c, iy, iz)] = 1; }

  // --- Front: Zelle für Zelle nach Schichten von außen (0 = Luft, −1 = Karosserie) ---
  const CH = C.CHROME, AR = C.DISC, BL = C.GRILLE;
  const face = (c, j, n) => {
    if (c > 22) return null;
    if (j === 20 || j === 16) return [CH, CH, -1];                                                      // Chromleisten
    if (j >= 17) {                                                                                      // Band mit FORD, außen Standlicht/Blinker hinter Klarglas
      if (c <= 15) return letter(n, 19 - j) ? [0, CH, BL, -1] : [0, 0, BL, -1];
      if (c === 16) return [CH, CH, CH, CH, -1];
      return [C.LENS, 0, j === 18 && (c === 19 || c === 20) ? C.BLINK : 0, CH, -1];
    }
    if (c >= 17) {                                                                                      // runder Scheinwerfer in der silbernen Blende
      const d = Math.hypot(c + 0.5 - 20, j + 0.5 - 13);
      if (d >= 3) return [0, C.HUB, -1];
      if (d >= 2 && d < 2.2) return [C.LENS, CH, CH, CH, -1];
      if (d >= 2) return [CH, CH, CH, CH, -1];
      return [C.LENS, 0, d < 1 ? C.LED : 0, C.LAMPL, CH];
    }
    if (c === 16 || c === 0) return [0, AR, AR, -1];                                                    // silberne Stege
    if (c === 1 || c === 15 || j === 10) return [CH, CH, CH, CH, -1];                                   // Chromrahmen der beiden Grillhälften
    return [0, j === 12 || j === 14 || c % 4 === 1 ? AR : 0, j % 2 ? 0 : BL, BL, -1];                   // Gitter, dahinter dunkel
  };
  { let F = 0; for (let ix = 0; ix < GX; ix++) for (let iy = 0; iy < GY; iy++) if (J(iy) >= 10 && J(iy) <= 20) F = Math.max(F, front(ix, iy));
    for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j < 10 || j > 20) continue; for (let ix = 0; ix < GX; ix++) {
      const q = face(col(X(ix)), j, num(ix)); if (!q) continue;
      for (let l = 0; l < 6; l++) { const v = q[Math.min(l, q.length - 1)]; reg[I(ix, iy, F - l)] = v < 0 ? B : v ? 100 + v : 0; } } } }

  // --- Stoßstangen: eigene Chromteile, mit gerundeten Kanten, vorn um die Ecke gezogen ---
  const bumper = (s) => { const zE = s > 0 ? L : 0, iE = (d) => Math.floor((zE - s * (d + 0.5) * r + 0.34) / r + 1e-6);
    for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j < 5 || j > 8) continue;
      for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c > 23) continue;
        const plate = c <= 3, rim = (j === 5 || j === 8) && !plate, d0 = (rim ? 1 : 0) + (c === 23 ? 1 : 0), dN = Math.round((c >= 22 ? (s > 0 ? 0.31 : 0.16) : 0.13) / r);
        for (let d = 0; d < d0; d++) reg[I(ix, iy, iE(d))] = 0;
        for (let d = d0; d < dN; d++) reg[I(ix, iy, iE(d))] = 100 + CH;
        if (plate && full) { const n = s > 0 ? num(ix) : -1 - num(ix); reg[I(ix, iy, iE(0))] = 100 + (j === 6 && n > -4 && n < 3 && plateTxt(n, 0) ? C.PLATETXT : C.PLATE); } } } };
  if (!KF) bumper(1);
  if (!KR) bumper(-1);

  // --- Heckklappe: oben glatte Rolle, schwarzes Band im Chromrahmen, vertieftes Feld mit FORD-Schild ---
  const gate = (c, j, n) => {
    if (c > 20 || j < 10 || j > 20) return null;
    if (c === 20) return [0, -1];                                                                       // Fuge zur Ladewand
    if (j === 20 || j === 17 || j === 10) return [CH, -1];
    if (j >= 18) return c <= 1 ? [j === 18 ? CH : 0, CH, -1] : c === 19 ? [CH, -1] : [0, BL, -1];        // Band, in der Mitte der Griff mit Mulde
    if (c <= 17 && j >= 11 && j <= 15) { if (c === 17 || j === 11 || j === 15) return [CH, -1]; return letter(-1 - n, 14 - j) ? [C.TRIM, AR, -1] : [0, AR, -1]; }
    return [0, -1];
  };
  let G = GZ; for (let ix = 0; ix < GX; ix++) for (let iy = 0; iy < GY; iy++) if (J(iy) >= 11 && J(iy) <= 20) { const q = back(ix, iy); if (q >= 0) G = Math.min(G, q); }
  for (let iy = 0; iy < GY; iy++) { const j = J(iy); for (let ix = 0; ix < GX; ix++) { const q = gate(col(X(ix)), j, num(ix)); if (!q) continue;
    for (let l = 0; l < 2 + (q.length > 2); l++) { const v = q[Math.min(l, q.length - 1)]; reg[I(ix, iy, G + l)] = v < 0 ? B : v ? 100 + v : 0; } } }

  // --- Rückleuchten: hochkant, um die Ecke, im Chromrahmen; Rot, unten das weiße Rückfahrlicht ---
  for (let iy = 0; iy < GY; iy++) if (J(iy) >= 12 && J(iy) <= 19) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c < 21 || c > 23) continue; for (let iz = G; Zp(iz) < Zp(G) + 0.15; iz++) reg[I(ix, iy, iz)] = 1; }   // voller Block
  lamp(12, 19, (c, z) => z < Zp(G) + 0.13 && c >= 21, 3, (l, c, j, z) => {
    if (j === 12 || j === 19 || c === 21 && l < 2 || z > Zp(G) + 0.1) return CH;
    const rev = j <= 14;
    return l === 0 ? (rev ? C.LENS : C.TLENS) : l === 1 ? (rev ? C.REVERSE : C.TAIL) : CH; });

  // --- Seitenrille: Zierleiste aus Chrom steht darin, vorn orange, hinten rote Begrenzungsleuchte ---
  const side = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) return ix; return -1; };
  for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 0.3 || z > 4.8) continue; const amb = z > 4.62, red = z < 0.5;
    for (let iy = 0; iy < GY; iy++) { const j = J(iy); if (j < 17 || j > 19) continue;
      for (const s of [1, -1]) { const ix = side(iy, iz, s); if (ix < 0 || reg[I(ix, iy, iz)] !== 1 || (full ? col(X(ix)) !== 22 : reg[I(ix, iy + 1, iz)] && !reg[I(ix + s, iy + 1, iz)])) continue;
        if (amb || red) { const edge = j !== 18 || z < 0.34 || (red && z > 0.46) || z > 4.76 || (amb && z < 4.66);
          reg[I(ix + s, iy, iz)] = 100 + (edge ? CH : red ? C.TLENS : C.BLENS); if (!edge) reg[I(ix, iy, iz)] = 100 + (red ? C.TAIL : C.BLINK); }
        else if (j === 18) reg[I(ix + s, iy, iz)] = 100 + CH; } }
    // untere Zierleiste zwischen und neben den Radläufen
    if (!sideKit && !KF && !KR && z > 0.3 && z < 4.6) for (let iy = 0; iy < GY; iy++) if (J(iy) === 7) for (const s of [1, -1]) { const ix = side(iy, iz, s); if (ix >= 0 && reg[I(ix, iy, iz)] === 1 && col(X(ix)) === 23) reg[I(ix, iy, iz)] = 100 + CH; } }

  // --- Ladefläche: Boden mit echten Längsrillen; Spalt zwischen Ladefläche und Kabine ---
  for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < BED[0] || z > GAPZ[0]) continue; for (let ix = 0; ix < GX; ix++) {
    if (Math.abs(X(ix)) > 0.9) continue; let iy = GY - 1; while (iy > 0 && !reg[I(ix, iy, iz)]) iy--; if (Y(iy) > 0.52 || Y(iy) < 0.4 || reg[I(ix, iy, iz)] !== 1) continue;
    if (full && col(X(ix)) % 3 === 1 && z > 0.25) { reg[I(ix, iy, iz)] = 0; reg[I(ix, iy - 1, iz)] = B; } } }
  for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < GAPZ[0] || z > GAPZ[1]) continue; for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const i = I(ix, iy, iz), j = J(iy);
    if (!reg[i] || j < 3 || (sideKit && Y(iy) < sideKit.h + r)) continue;
    if (j >= 14 && Y(iy) < 1.01) reg[i] = 0; else if (col(X(ix)) >= 22 && j < 14) { reg[i] = 0; } else if (col(X(ix)) === 21) reg[i] = 100 + C.GAP; } }
  // Ladeleuchte hinten am Dach
  if (full) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c > 2) continue; const iy = Math.floor(1.46 / r), q = back(ix, iy); let iz = 0; while (iz < GZ && !reg[I(ix, iy, iz)]) iz++; if (iz < GZ && iz > 0) reg[I(ix, iy, iz - 1)] = 100 + (c === 2 ? CH : C.LENS), reg[I(ix, iy, iz)] = 100 + CH; }
}

// Serie: kein Flügel
function wing() {}

// Verchromter Spiegel am Bügel: hochkant, Glas nach hinten vertieft
function mirror({ put, r, C }) {
  const two = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); }, v = (n) => (n + 0.5) * V;
  for (let c = 25; c <= 28; c++) for (let j = 24; j <= 29; j++) for (let k = 0; k < 2; k++) {
    const rim = c === 25 || c === 28 || j === 24 || j === 29; if ((c === 25 || c === 28) && (j === 24 || j === 29)) continue;
    two(v(c), v(j), 3.24 + k * r, k === 0 && !rim ? 0 : rim ? C.CHROME : C.LENSG); }
  for (let c = 25; c <= 28; c++) for (let j = 25; j <= 28; j++) two(v(c), v(j), 3.24 + 2 * r, C.CHROME);        // Rücken
  for (let c = 21; c <= 25; c++) two(v(c), v(26), 3.24 + r, C.CHROME);                                       // oberer Arm
  for (const [c, j] of [[24, 20], [24, 21], [24, 22], [25, 22], [25, 23], [25, 24]]) two(v(c), v(j), 3.24 + r, C.CHROME);   // Strebe zur Tür
}

// Fugen als echte Rillen (ein Voxel breit und tief), Türgriffe, Tankdeckel, Wischer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, inLid, lidOpen, bodyIds, sideKit } = K;
  const zc = (z) => Zp(Math.floor((z + PAD) / r + 1e-6)), yc = (y) => Y(Math.floor(y / r + 1e-6)), done = new Set(), full = Math.abs(r - V) < 1e-6;
  const walls = (ix, iy, iz, id) => { for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = [ix + a, iy + c, iz + e], v = g.get(...n); if (reg[I(...n)] === 1 && (v === C.TRIM || v === C.INTERIOR)) g.set(...n, id); } };
  const groove = (ix, iy, iz, d, back = C.GAP) => { const k = I(ix, iy, iz); if (done.has(k) || reg[k] !== 1 || !bodyIds.has(g.get(ix, iy, iz))) return;
    const j = [ix + d[0], iy + d[1], iz + d[2]], b = g.get(...j); if (b === C.GLASS || done.has(I(...j))) return;
    done.add(k); g.set(ix, iy, iz, 0); g.set(...j, back); walls(ix, iy, iz, back); };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) { const v = g.get(ix, iy, iz); if (v && Math.abs(X(ix)) < 1.04) return ix; } return -1; };
  const topOf = (ix, iz) => { for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) return iy; return -1; };
  const zA = zc(3.46), zB = zc(2.42), lo = yc(sideKit ? sideKit.h + r : 0.18);
  const LINES = [[[zA, 0.99], [zA, lo]], [[zB, 0.99], [zB, lo]], [[zB, lo], [zA, lo]]];                       // Tür
  const TANK = [[zc(2.0), yc(0.5)], [zc(2.0), yc(0.66)], [zc(2.16), yc(0.66)], [zc(2.16), yc(0.5)]];          // Tankdeckel links
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 1.0; iy++) { const y = Y(iy), z = Zp(iz);
    if (!LINES.some((P) => segD(P, z, y) < r * 0.45) && !(s > 0 && segD(TANK, z, y, true) < r * 0.45)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0]); }
  // Türgriff: Chrombügel steht vor, darunter die Mulde
  if (full) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const iz = Math.floor((2.5 + PAD) / r) + i, ix = outer(21, iz, s), q = outer(20, iz, s); if (ix < 0 || q < 0) continue;
    g.set(ix + s, 21, iz, C.CHROME); if (i > 0 && i < 4 && reg[I(q, 20, iz)] === 1) { g.set(q, 20, iz, 0); g.set(q - s, 20, iz, C.TRIM); } }
  // Haubenfuge
  const lid = (x, z) => inLid(Math.abs(x), z);
  if (!lidOpen) for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (z < 3.6 || lid(x, z) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z + r) || lid(x, z - r))) continue;
    const iy = topOf(ix, iz); if (iy > 0) groove(ix, iy, iz, [0, -1, 0]); }
  // Zwei Wischer, flach auf der Scheibe
  const arm = (xa, za, xb, zb) => { for (let i = 0; i <= 60; i++) { const ix = Math.floor((xa + (xb - xa) * i / 60) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 60 + PAD) / r), iy = topOf(ix, iz); if (iy > 0 && g.get(ix, iy, iz) === C.GLASS) g.set(ix, iy, iz, C.HEATER); } };
  arm(0.12, 3.6, 0.62, 3.47); arm(-0.62, 3.58, -0.12, 3.47);
}

export const F150_FORM = { cabin, details, wing, mirror, grooves };
