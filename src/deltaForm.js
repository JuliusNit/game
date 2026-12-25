// Lancia Delta HF Integrale Evoluzione (1991) nach Fotos und Maßzeichnung (Julius, 2026-12-25): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 3,9 Bug.
// Seitenlinie aus Seitenfoto und Zeichnung gemessen (Radstand 2,48 m = Maßstab). Alles in 24 Voxel/m, nur Tuningteile sind feiner.
import { CLAMP, inPoly, segD, formTools, lampLayers, seamTools, pocketTool, closeSheet } from './formTools.js';

const V = 1 / 24, DOME = 0.08;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
const pw = (P, t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (t - a) / (c - a); } return P[P.length - 1][1]; };
// Ausgestellte Kotflügel: Überstand über die Türhaut längs (Draufsicht) und Verlauf über die Höhe (Kante bei 0,54, darüber schräg auf die Schulter)
const FLARE = [[0, 0.015], [0.2, 0.055], [0.45, 0.075], [0.85, 0.07], [1.2, 0.045], [1.5, 0], [2.66, 0], [2.72, 0.03], [2.9, 0.07], [3.15, 0.085], [3.4, 0.08], [3.6, 0.055], [3.8, 0.02], [3.9, 0]];
const FLY = [[0, 0.35], [0.12, 0.6], [0.4, 0.95], [0.53, 1], [0.61, 0]];
const SIDE = [[0, 0.03], [0.08, 0.012], [0.16, 0], [0.38, -0.004], [0.55, 0.004], [0.625, 0.012], [0.7, 0.035]];   // Türhaut, oben leicht eingezogen
const BULGE = [[2.85, 0.6], [3.1, 0.52], [3.4, 0.45], [3.8, 0.39]];   // halbe Breite des Haubenbuckels

export const DELTA = {
  form: 'delta', fugeWand: true, vox24: true, archTight: true, wellArc: true, noFall: true, wingGap: true, rearSeat: true, name: 'Lancia Delta HF Integrale', L: 3.9, W: 1.72, rOH: 0.64, belt: 0.71, deck: 0.68, hoodF: 0.6, cab: [0.7, 0.85, 2.17, 2.79], roof: 1.21, rc: 0.1, doors: 4,
  // Steilheck: Kabine reicht bis ans Heck; Klappe mit Scharnier an der Dachkante; Zubehör-Flügel stehen auf dem Dach
  hatch: { z: 0.7, y: 1.14 }, wingZ: 0.62, wingY: 1.155, seatZ: 1.62, quer: true, lidClean: true,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.333, x1: 0.71, top: 0.5833, bot: 0.4167 }, rim: 'delta', rimColor: 0xd3d7dc, tips: 'single', tipSet: [[[0.58, 0.062]], [1]], tipY: 0.125, tipZ: 0.03, tipEnd: 0.3, spoiler: 'form', bay: 'front', lens: 0xd2dade, tailLens: 0x8a1014, glass: 0x27323a, seat: 0x4c4740,
  archTrim: 0, rbot: 0.05, sill: 0.02, round: 0.05, crown: 0, cornerBoost: 0.02, dome: DOME, rcF: 0.1, roofCrown: 0.045, endR: 0.1, endRr: 0.1, hoodNose: 0.02, cutMax: 0.16, lipMax: 0.54,
  lampCell: (ax, y, z) => y > 0.37 && y < 0.584 && z > 3.5, frontRecess: true,
  plan: [[0, 0.76], [0.3, 0.78], [0.9, 0.79], [2.9, 0.79], [3.4, 0.775], [3.9, 0.765]],
  flank: (z, y) => pw(SIDE, y) - pw(FLARE, z) * pw(FLY, y),
  hood: (ax, z) => (z > 2.79 ? 0.062 * CLAMP((3.8 - z) / 0.35, 0, 1) * CLAMP((ax - pw(BULGE, z)) / 0.09, 0, 1) : 0),
  cabProf: [[0, 0.955], [0.84, 0.705], [0.91, 0.655], [0.97, 0.56], [1, 0.42]],
  // Stoßstange (bis 0,417) steht rundum vor, darüber Grill und Leuchten bzw. die senkrechte Heckklappe
  noseIn: [[0, 0.5], [0.0416, 0.5], [0.0417, 0.1], [0.12, 0.075], [0.25, 0.015], [0.29, 0], [0.4166, 0], [0.4168, 0.085], [0.5832, 0.1], [0.625, 0.125], [0.68, 0.3], [0.77, 0.9]],
  tailIn: [[0, 0.5], [0.0833, 0.5], [0.0834, 0.045], [0.285, 0.04], [0.292, 0], [0.4166, 0], [0.4168, 0.06], [0.72, 0.06], [0.8, 0.12]],
  tailKit: [[0, 0.12], [0.0833, 0.08], [0.2, 0.035], [0.29, 0], [0.4166, 0], [0.4168, 0.06], [0.72, 0.06], [0.8, 0.12]],
  bow: (ax) => 0.065 * (ax / 0.72) ** 2, bowR: (ax) => 0.06 * Math.max(0, (ax - 0.4) / 0.4) ** 2,
  lid: [[0, 0.62], [0.7, 0.62], [2.8, 0.69], [3.9, 0.69]],
  topProf: [[0, 0.7], [0.06, 0.71], [2.8, 0.712], [2.81, 0.757], [2.95, 0.763], [3.175, 0.76], [3.34, 0.743], [3.5, 0.712], [3.6, 0.688], [3.73, 0.65], [3.8, 0.62], [3.9, 0.6]],
  roofProf: [[0.06, 0.715], [0.24, 0.835], [0.57, 1.03], [0.7, 1.105], [0.72, 1.16], [0.8, 1.2], [0.86, 1.212], [2.06, 1.212], [2.14, 1.17], [2.2, 1.13], [2.79, 0.757]],
  tailC: [0.64, 0.5], mufZ: 0.18,
};

// Seitenscheiben (schwarze Rahmen dazwischen) und kleines Dreiecksfenster hinten, [z, y]
const DF = [[2.48, 0.72], [2.03, 1.07], [1.65, 1.085], [1.7, 0.72]], DR = [[1.55, 0.72], [1.52, 1.085], [1.03, 1.075], [1.03, 0.72]], DQ = [[0.97, 0.72], [0.97, 1.04], [0.72, 0.72]];
// Schwarzer Bereich der Fensterrahmen: Türen samt Regenleiste unter dem Dach
const RAHMEN = [[2.62, 0.7], [2.05, 1.125], [0.95, 1.125], [0.94, 1.08], [0.64, 0.7]];
function cabin(C, { ax, y, z, hwc, eT, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2, side = ax > hwc - 0.09;
  if (side && z > 0.6 && z < 2.7) {
    if (inPoly(DF, z, y) || inPoly(DR, z, y) || inPoly(DQ, z, y)) return C.GLASS;
    if (inPoly(RAHMEN, z, y)) return C.TRIM;
  }
  if (z + k > 2.15) return ax < hwc - 0.05 && y < 1.13 ? (y < 0.79 ? C.TRIM : C.GLASS) : upper;                                    // Frontscheibe, A-Säulen in Wagenfarbe
  if (z < 0.72) { const e = pw([[0.79, 0.54], [1.07, 0.4]], y);                                                                     // Heckscheibe mit schwarzer Dichtung in der Klappe
    return y > 0.79 && y < 1.09 && ax < e ? (ax > e - r || y < 0.83 || y > 1.05 ? C.TRIM : C.GLASS) : upper; }
  return eT || y > 1.12 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, upper } = K, T = formTools(K), { mapF, mapB, front, back } = T;
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6;
  const lamp = lampLayers(K, V), pocket = pocketTool(K, T);
  closeSheet(K, 14.5 * V, 2.7, 3.75, 0.5);
  // Außenhaut der Kotflügel über den Rädern schließen: das Radhaus für das tiefste Fahrwerk schneidet sonst durch die schräge Schulter.
  // Nur oberhalb des ganz eingetauchten Reifens, innen bleibt alles frei
  const WR = K.st.wheelR || 0.3, yMin = 2 * WR - (K.st.rideBase ?? K.st.rideHeight ?? 0.14) + 0.03;
  for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); if (Math.min(Math.abs(z - DELTA.rOH), Math.abs(z - DELTA.rOH - (K.st.wb || 2.48))) > 0.62) continue;
    for (const s of [1, -1]) for (let iy = 1; iy < GY - 1; iy++) { const y = Y(iy); if (y < yMin - r / 2 || y > 0.7) continue;
      const hw = pw(DELTA.plan, z) - DELTA.flank(z, y), ix = s > 0 ? Math.floor((hw - r / 2) / r + GX / 2 + 1e-6) : GX - 1 - Math.floor((hw - r / 2) / r + GX / 2 + 1e-6);
      if (z > 3.7 || z < 0.1) continue;
      let q = ix + s, frei = true; for (; q > 0 && q < GX - 1; q += s) if (reg[I(q, iy, iz)]) frei = false;
      if (frei) for (const d of [0, 1]) if (!reg[I(ix - s * d, iy, iz)]) reg[I(ix - s * d, iy, iz)] = 1; } }
  const each = (fn) => { for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) fn(ix, iy, col(X(ix)), J(iy)); };

  // --- Bug: Leuchtenkasten mit vier Rundscheinwerfern und Lancia-Grill, alles vertieft ---
  const F0 = new Map(); each((ix, iy, c, j) => { if (j < 16) F0.set(ix + ',' + iy, front(ix, iy)); });
  const fz = (ix, iy) => F0.get(ix + ',' + iy) ?? -1;
  const LAMPS = [[8, 11], [13, 16]];                                                                                       // innen Fernlicht, außen Abblendlicht
  each((ix, iy, c, j) => { if (j < 10 || j > 13 || c > 16) return;
    const mid = Math.floor(10 * V / r + 0.5), out = c > 12 ? 16 : c > 7 ? Math.max(c, 11) : c, base = Math.min(fz(ix, mid), fz(ix, iy), fz(GX / 2 + out, mid), fz(GX / 2 + out, iy)); if (base < 0) return;
    const set = (d, id) => { reg[I(ix, iy, base - d)] = id ? 100 + id : 0; };
    for (let iz = base + 1; iz <= fz(ix, iy); iz++) reg[I(ix, iy, iz)] = 0;
    for (let d = 0; d < 4; d++) set(d, 0);
    set(4, C.INTAKE);
    if (c <= 7) {                                                                                                          // Grill: Chromrahmen, Mittelsteg, Gitter dahinter
      if (c === 7 || j === 10 || j === 13) { set(0, C.CHROME); set(1, C.CHROME); set(2, C.HOUSING); set(3, C.HOUSING); }
      else if (c === 0) { set(1, C.CHROME); set(2, C.CHROME); set(3, C.HOUSING); }
      else { set(3, (c + j) % 2 ? C.HUB : C.GRILLE); if (c === 4) set(2, C.GRILLE); }
      return; }
    const [a, b] = LAMPS[c > 12 ? 1 : 0], eck = c === 12 || (c === a || c === b) && (j === 10 || j === 13), kern = c > a && c < b && (j === 11 || j === 12);
    if (eck) { set(1, C.HOUSING); set(2, C.HOUSING); set(3, C.HOUSING); return; }                                          // Halteblech zwischen den runden Leuchten, zurückgesetzt
    set(0, C.LENS); set(4, C.CHROME);                                                                                      // Glas, Hohlraum, Reflektorschale
    if (kern) set(3, C.LAMPL); else { set(3, C.CHROME); set(2, C.CHROME); }
    if (kern && c === a + 1 && j === 12) set(2, C.LED); });
  if (full) {
    const p = (ix, iy, d, id) => { const f = Math.min(fz(ix, 10), fz(ix, iy)); reg[I(ix, iy, f - d)] = 100 + id; };
    for (const ix of [GX / 2 - 1, GX / 2]) { p(ix, 13, -1, C.CHROME); p(ix, 12, -1, C.HOSE); p(ix, 12, 0, C.CHROME); }       // Lancia-Schild oben in der Mitte
    for (const c of [5, 6]) p(GX / 2 + c, 11, 2, c === 5 ? C.GOLD : C.BLENS);                                              // HF-Plakette im Grill
  }
  if (!KF) {
    // Kühleröffnung mit Streben, seitlich Gitterschächte, unten Einlass mit Lamelle
    pocket(mapF, (c, j) => {
      if (j >= 6 && j <= 8 && c <= 7) return [c % 3 === 2 ? C.HUB : C.IC, 4];
      if (j >= 7 && j <= 8 && c >= 9 && c <= 13) return [(c + j) % 2 ? C.HOUSING : C.GRILLE, 2];
      if (j >= 2 && j <= 4 && c <= 9) return c === 3 || c === 7 ? null : j === 3 ? [0, 1] : [C.INTAKE, 4];
      if (j >= 2 && j <= 4 && c >= 11 && c <= 13) return [C.CHROME, 3];
      return null; });
    if (full) each((ix, iy, c, j) => { const f = fz(ix, iy); if (f < 0) return;
      if (j >= 6 && j <= 8 && c === 4) reg[I(ix, iy, f - 2)] = 100 + C.TRIM;                                               // Streben vor dem Ladeluftkühler
      if (j >= 2 && j <= 4 && c >= 11 && c <= 13) { reg[I(ix, iy, f - 1)] = 100 + C.LENS; if (j === 3 && c === 12) reg[I(ix, iy, f - 2)] = 100 + C.LAMPL; } });   // Nebelscheinwerfer hinter Glas
    // Blinker um die Ecke: oranges Glas, dahinter Hohlraum mit Birne
    lamp(7, 8, (c, z) => z > 3.66 && c >= 14 && c <= 20, 3, (l, c, j, z) => (l === 0 || z < 3.73 ? C.BLENS : l === 1 ? (c === 16 ? C.BLINK : 0) : C.BLINK));
  }
  // Seitenblinker hinter dem Vorderrad (nur wo der Kotflügel ihn trägt)
  lamp(14, 14, (c, z) => c > 14 && z > 2.83 && z < 2.88, 2, (l) => (l ? C.BLINK : C.BLENS));

  // --- Heckleuchten: unten rot, Mitte orange, oben Rückfahrlicht (innen) und Rot, um die Ecke gezogen ---
  lamp(10, 16, (c, z, j) => z < 0.24 && c >= (j < 13 ? 13 : 14), 3, (l, c, j, z) => {
    const art = j <= 12 ? 0 : j <= 14 ? 1 : c <= 15 ? 2 : 0;
    if (l === 0) return [C.TLENS, C.BLENS, C.LENS][art];
    if (l === 1 && z < 0.13) return 0;                                                                                                 // Hohlraum hinter dem Glas
    return [C.TAIL, C.BLINK, C.REVERSE][art]; });
  // Kennzeichenmulde in der Klappe, seitlich graue Reflektoren; Griffmulde darunter
  pocket(mapB, (c, j, x) => {
    if (j >= 13 && j <= 16 && c <= 8) return j === 16 ? [C.HOUSING, 2] : c === 7 ? [C.LENSG, 1] : c > 5 ? [0, 2] : [j === 14 && c < 5 && '1011011011'[4 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 1];
    return j === 11 && c <= 1 ? [C.INTAKE, 2] : null; }, upper);
  if (full) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)), q = back(ix, 11); if (q >= 0 && c >= 8 && c <= 11) reg[I(ix, 11, q)] = 100 + (X(ix) > 0 ? C.TRIM : c === 8 || c === 11 ? C.HOSE : C.WHITE); }   // Schilder „Lancia“ links, „integrale“ rechts
  if (!KR) pocket(mapB, (c, j) => (j === 4 && c <= 1 ? [C.TAIL2, 1] : null), upper);                                       // Nebelschlussleuchte in der Stoßstange
  if (!KR && !K.st.exhaust && !K.st.rear) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) for (let iz = 0; Zp(iz) < 0.3; iz++) if (reg[I(ix, iy, iz)] === 1 && Math.hypot(X(ix) - 0.58, Math.max(0, Y(iy) - 0.125)) < 0.1 && Y(iy) < 0.25) reg[I(ix, iy, iz)] = 0;   // Ausschnitt um das Endrohr
}

// Dachspoiler der Evoluzione: angestelltes Blatt hinter der Dachkante, außen Wangen bis auf die Heckklappe, darunter Luft
function wing({ put, r, upper }) {
  const set = (x, y, z) => { put(x, y, z, upper); put(-x, y, z, upper); };
  for (let x = r / 2; x < 0.56; x += r / 2) for (let z = 0.5; z < 0.76; z += r / 2) {
    const y = 1.18 + Math.max(0, 0.7 - z) * 0.42 - 0.045 * (x / 0.75) ** 2;
    set(x, y, z);
    if (x > 0.52) for (let q = y; q > 0.96; q -= r / 2) if (z > 0.52 + (y - q) * 0.35) set(x, q, z);
  }
}

// Eckiger Spiegel in Wagenfarbe auf schwarzem Fuß, Glas nach hinten vertieft
function mirror({ put, r, C, upper }) {
  const two = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let x = 0.8; x < 0.97; x += r / 2) for (let y = 0.71; y < 0.83; y += r / 2) for (let z = 2.38; z < 2.51; z += r / 2) {
    if (z > 2.46 && (x > 0.94 || y > 0.8)) continue;
    two(x, y, z, z < 2.41 && x > 0.835 && x < 0.94 && y > 0.75 && y < 0.79 ? C.CHROME : upper); }
  for (let x = 0.68; x < 0.83; x += r / 2) for (const y of [0.735, 0.77]) for (const z of [2.44, 2.48]) two(x, y, z, C.TRIM);
}

// Blechfugen als echte Rillen, Haubenschlitze, Türgriffe, Rippen der C-Säule, Tankdeckel, Wischer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, sideKit, bodyIds } = K;
  const { zc, yc, groove, outer, topOf, rim, arm } = seamTools(K), full = Math.abs(r - V) < 1e-6;
  const lo = yc(sideKit ? 0.24 : 0.11), dF = zc(2.67), dB = zc(1.62), bump = yc(0.43);
  const LINES = [[[dF, 0.7], [dF, lo]], [[dB, 0.7], [dB, lo]], [[1.12, lo], [dF, lo]], [[zc(0.66), 0.7], [zc(0.68), 0.45]],
    ...(KR ? [] : [[[0.05, bump], [0.32, bump]]]), ...(KF ? [] : [[[3.44, bump], [3.86, bump]]])];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.72; iy++) { const y = Y(iy), z = Zp(iz);
    if (!LINES.some((P) => segD(P, z, y) < r * 0.5)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0], C.GAP, true); }
  if (full) {
    // Türgriffe: schwarze Mulde, darin steht die Klappe; Tankdeckel links; Luftschlitz und HF-Zeichen hinter dem Vorderrad
    const dip = (s, j, z0, z1, id, n = 1) => { for (let iz = Math.floor((z0 + PAD) / r + 1e-6); Zp(iz) < z1; iz++) { const ix = outer(j, iz, s); if (ix < 0 || reg[I(ix, j, iz)] !== 1) continue; for (let d = 0; d < n; d++) g.set(ix - s * d, j, iz, 0); g.set(ix - s * n, j, iz, id); } };
    for (const s of [1, -1]) {
      for (const z0 of [1.71, 0.76]) { dip(s, 15, z0, z0 + 0.19, C.TRIM); dip(s, 14, z0, z0 + 0.19, C.TRIM); const iz = Math.floor((z0 + PAD) / r + 1e-6); for (const d of [2, 3]) { const q = outer(15, iz + d, s); if (q >= 0) g.set(q + s, 15, iz + d, C.HOUSING); } }
      for (const j of [9, 10, 11]) dip(s, j, 2.73, 2.765, C.INTAKE);
      for (const d of [0, 1]) { const iz = Math.floor((2.83 + PAD) / r + 1e-6) + d, ix = outer(12, iz, s); if (ix >= 0) g.set(ix, 12, iz, d ? C.GOLD : C.CHROME); }
    }
    for (const j of [14, 15]) dip(1, j, 0.335, 0.41, C.TRIM);
    // Rippen der C-Säule: schräge Rille neben dem Dreiecksfenster
    for (const s of [1, -1]) for (const P of [[[0.9, 1.08], [0.545, 0.73]]]) for (let iz = 0; iz < GZ / 2; iz++) for (let iy = 17; iy < 26; iy++) { if (segD(P, Zp(iz), Y(iy)) > r * 0.75) continue;
      const ix = outer(iy, iz, s); if (ix < 0 || !bodyIds.has(g.get(ix, iy, iz)) || reg[I(ix, iy, iz)] !== 2) continue; g.set(ix, iy, iz, 0); for (const q of [ix - s, ix - 2 * s]) if (reg[I(q, iy, iz)]) { g.set(q, iy, iz, C.GAP); break; } }
    // Lüftungsschlitze: breites Feld vor der Scheibe, dazu zwei kleine außen vorn. Echte Schlitze mit Stegen in Wagenfarbe
    const slot = (z0, n, c0, c1, steg) => { const k0 = Math.floor((z0 + PAD) / r + 1e-6); for (let q = 0; q < n; q++) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c < c0 || c > c1 || steg(c)) continue; const iy = topOf(ix, k0 + q * 2); if (iy > 0) groove(ix, iy, k0 + q * 2, [0, -1, 0], C.INTAKE, true); } };
    if (!lidOpen && !K.keineSchlitze) { slot(2.99, 3, 0, 10, (c) => c === 5); slot(3.52, 2, 12, 14, () => false); }
  }
  // Haube, Heckklappe
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.65, 3.8);
  // Fläche unter der Heckscheibe: Hutablage statt Wagenfarbe
  for (let iz = 0; Zp(iz) < 0.72; iz++) for (let iy = 14; iy < 18; iy++) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.62 && reg[I(ix, iy, iz)] === 1 && !reg[I(ix, iy + 1, iz)] === false && reg[I(ix, iy + 1, iz)] === 2 && Zp(iz) > 0.12) g.set(ix, iy, iz, C.TRIM);
  // Säulen und Rahmen der Kabine: treppenförmige Haut hängt nur über Kanten zusammen, dahinter kommt eine zweite Lage
  const fest = (ix, iy, iz) => { const v = g.get(ix, iy, iz); return v && v !== C.GLASS && reg[I(ix, iy, iz)] === 2; }, add = [];
  for (let iz = 1; iz < GZ - 1; iz++) for (let iy = 15; iy < GY - 1; iy++) for (let ix = 1; ix < GX - 1; ix++) { if (reg[I(ix, iy, iz)] !== 2 || g.get(ix, iy, iz)) continue;
    if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].filter(([a, c, d]) => fest(ix + a, iy + c, iz + d)).length > 1) add.push([ix, iy, iz]); }
  for (const q of add) g.set(...q, C.TRIM);
  // Emblem auf der Klappe, Scheibenwischer vorn (zwei) und hinten
  if (full) for (const ix of [GX / 2 - 1, GX / 2]) { let iz = 0; while (iz < GZ / 2 && !g.get(ix, 18, iz)) iz++; g.set(ix, 18, iz, C.CHROME); }
  arm(0.02, 2.75, 0.5, 2.66); arm(-0.45, 2.75, 0.0, 2.66); arm(-0.2, 0.2, 0.3, 0.27);
}

export const DELTA_FORM = { cabin, details, wing, mirror, grooves };
