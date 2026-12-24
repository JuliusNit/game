// Nissan Silvia S14 (Kouki) nach Fotos (Julius, 2026-12-24): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,5 Bug.
// Karosserie 24 Voxel/m; Leuchten, Grill, Kennzeichen, Embleme und Fugenfüllung 48 Voxel/m (Werkzeuge: formTools.js).
import { F, inPoly, segD, formTools, grooveTools } from './formTools.js';

export const S14 = {
  form: 's14', archTight: true, name: 'Nissan Silvia S14', L: 4.5, W: 1.73, rOH: 1.05, belt: 0.72, deck: 0.75, hoodF: 0.5, cab: [0.7, 1.4, 2.42, 3.08], roof: 1.165, rc: 0.4,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.25, x1: 0.84, top: 0.5, bot: 0.375 }, rim: 'five', tips: 'single', spoiler: 'form', bay: 'front', lens: 0xaebbc6, glass: 0x26343c,
  archTrim: 0, sill: 0.02, round: 0.09, crown: 0.05, cornerBoost: 0.1, dome: 0.2, rcF: 0.62, roofCrown: 0.05, endR: 0.06, endRr: 0.1, frontRecess: true,
  // halbe Kabinenbreite über die Höhe (0 = Gürtellinie, 1 = Dach), Anteil der Wagenbreite
  cabProf: [[0, 0.915], [0.3, 0.85], [0.6, 0.775], [0.8, 0.71], [0.9, 0.655], [0.97, 0.57], [1, 0.45]],
  plan: [[0, 0.865], [1.5, 0.865], [1.8, 0.845], [2.7, 0.845], [3.05, 0.865], [4.5, 0.865]],
  sect: [[0, 0], [0.12, 0], [0.16, 0.012], [0.5, 0.012], [0.6, 0.016], [0.625, 0.045], [0.72, 0.06], [0.9, 0.1]],   // Lichtkante auf Höhe des Türgriffs
  noseIn: [[0, 0.02], [0.05, 0], [0.083, 0], [0.09, 0.04], [0.25, 0.03], [0.26, 0], [0.37, 0], [0.38, 0.045], [0.46, 0.075], [0.5, 0.11], [0.56, 0.2]],
  tailIn: [[0, 0.14], [0.08, 0.085], [0.17, 0.035], [0.25, 0], [0.45, 0], [0.49, 0.02], [0.5, 0.05], [0.66, 0.05], [0.7, 0.075], [0.74, 0.1], [0.9, 0.12]],
  lid: [[0.05, 0.655], [0.68, 0.655], [3.08, 0.7], [3.9, 0.66], [4.15, 0.615], [4.25, 0.57], [4.32, 0.47], [4.36, 0.32], [4.5, 0.29]], hoodNose: 0.06,
  topProf: [[0, 0.715], [0.12, 0.735], [0.5, 0.752], [0.9, 0.76], [1.6, 0.752], [2.6, 0.73], [3.08, 0.715], [3.45, 0.69], [3.8, 0.635], [4.05, 0.58], [4.25, 0.53], [4.4, 0.48], [4.5, 0.43]],
  roofProf: [[0.62, 0.75], [0.8, 0.835], [1.0, 0.925], [1.2, 1.005], [1.4, 1.07], [1.6, 1.12], [1.8, 1.15], [2.0, 1.163], [2.2, 1.155], [2.42, 1.115], [2.6, 1.02], [2.8, 0.895], [3.08, 0.715]],
  tailC: [0.55, 0.56],
};

// Seitenscheiben als ein Fensterband mit runder Spitze hinten, [z, y]
const DLO = [[1.1, 0.8], [1.18, 0.855], [1.38, 0.94], [1.6, 1.02], [1.8, 1.07], [2.15, 1.07], [2.32, 1.01], [2.5, 0.905], [2.68, 0.79], [2.74, 0.75], [2.0, 0.755], [1.3, 0.77], [1.12, 0.775]];

export function s14Cabin(C, { ax, y, z, hwc, eT, top, r, roofId, upper }) {
  if (ax > hwc - 0.1 && z > 1.0 && z < 2.88) {
    if (inPoly(DLO, z, y)) return Math.abs(z - 1.66) < r * 0.8 ? C.TRIM : C.GLASS;
    if (y < 0.8 && z > 1.1 && segD(DLO, z, y, true) < r * 0.6) return C.TRIM;     // schwarze Dichtung unten
    return z > 1.4 && z < 2.4 && y > 1.06 ? roofId : upper;
  }
  if (z > 2.36) { const e = hwc - 0.05; return ax < e ? (y < top + 0.03 ? C.TRIM : C.GLASS) : upper; }
  if (z < 1.42) {                                                          // Heckscheibe: breit, oben gerundet, dunkler Rand
    const e = Math.min(hwc - 0.12, 0.6), u = Math.min(e - ax, (1.34 - 0.2 * (ax / 0.65) ** 2 - z) * 0.9, z - 0.66);
    return u > r ? C.GLASS : u > 0 ? C.TRIM : upper;
  }
  return eT || y > 1.04 ? roofId : upper;
}

const FONT = { S: ['111', '100', '111', '001', '111'], I: ['1', '1', '1', '1', '1'], L: ['100', '100', '100', '100', '111'], V: ['101', '101', '101', '101', '010'], A: ['010', '101', '111', '101', '101'], 1: ['01', '11', '01', '01', '01'], 4: ['101', '101', '111', '001', '001'] };

export function s14Details(K) {
  const { reg, I, X, Y, Zp, GX, GZ, r, C, KF, KR, pput } = K;
  const { mapF, mapB, surf, sink, inlay, smooth, pot, lampBox } = formTools(K);
  // Kennzeichenschrift: dir 1 = vorn, -1 = hinten; y0 Unterkante des Schilds, off Tiefe des Schilds, yS Höhe der Bezugsfläche
  const plateText = (M, txt, y0, dir, off, yS) => { const w = [...txt].reduce((n, c) => n + FONT[c][0].length + 1, -1); let u = 0;
    for (const c of txt) { FONT[c].forEach((row, q) => [...row].forEach((v, k) => { if (v !== '1') return;
      const x = dir * (u + k - Math.floor(w / 2) + 0.5) * F, y = y0 + (5.5 - q) * F; pput(x, y, surf(M, 0.02, yS || y) - dir * (off - F / 2), C.PLATETXT); })); u += FONT[c][0].length + 1; } };
  // Leuchtenschale: die äußerste Karosserie-Schicht (auch um die Ecke) wird durch Feinvoxel ersetzt. fn(ax, z, j) → Farbe
  const shell = (iy0, iy1, zTest, fn) => { const cells = [];
    for (let iy = iy0; iy < iy1; iy++) for (let iz = 1; iz < GZ - 1; iz++) { if (!zTest(Zp(iz))) continue; for (let ix = 1; ix < GX - 1; ix++) {
      if (reg[I(ix, iy, iz)] !== 1) continue; const o = Zp(iz) > 2 ? 1 : -1, sx = X(ix) > 0 ? 1 : -1, eZ = !reg[I(ix, iy, iz + o)], eX = !reg[I(ix + sx, iy, iz)];
      if ((eZ || eX) && fn(Math.abs(X(ix)), Zp(iz), 1)) cells.push([ix, iy, iz, o, sx]); } }
    for (const [ix, iy, iz, o, sx] of cells) { reg[I(ix, iy, iz)] = 0;
      for (const q of [I(ix, iy, iz - o), I(ix - sx, iy, iz)]) if (reg[q] === 1) reg[q] = 100 + C.HOUSING;
      for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) for (let e = 0; e < 2; e++) { const dx = (a - 0.5) * F, dz = (e - 0.5) * F, q = fn(Math.abs(X(ix) + dx), Zp(iz) + dz, (iy - iy0) * 2 + c);
        if (q) pput(X(ix) + dx, Y(iy) + (c - 0.5) * F, Zp(iz) + dz, q); } } };

  // --- Scheinwerfer: flach, nach außen höher; innen Reflektor mit Riffelglas, Projektorlinse, außen die abgesetzte Eckleuchte ---
  const lampF = (ax, y) => ax > 0.25 && ax < 0.85 && y > 0.375 && y < Math.min(0.5, 0.45 + (ax - 0.25) * 0.35) - (ax > 0.835 ? 0.03 : 0);
  const y0 = 0.4375, HP = lampBox(lampF, [[0.34, y0, 0.05], [0.44, y0, 0.05], [0.552, y0, 0.0625], [0.68, y0, 0.05], [0.76, y0, 0.05]], 0.042);
  // Eckleuchte läuft um die Ecke: ihre Seitenfläche ist Klarglas statt Gehäusewand
  for (let iy = 9; iy < 12; iy++) for (let iz = 0; iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) { const q = I(ix, iy, iz), sx = X(ix) > 0 ? 1 : -1; if (Zp(iz) > 3.9 && reg[q] === 100 + C.HOUSING && !reg[I(ix + sx, iy, iz)] && Math.abs(X(ix)) > 0.8) reg[q] = 100 + (iz % 2 ? C.LENSG : C.REVERSE); }
  // Ebene der Einsätze: knapp hinter dem Glas an seiner Oberkante, folgt der Rundung der Nase
  const top = (ax) => 0.45 + (Math.min(ax, 0.39) - 0.25) * 0.35;
  const face = (M, x) => smooth(M, x, Math.min(0.49, top(x)));
  inlay(mapF, 0.255, 0.485, 0.377, 0.5, (x, y) => { if (y > top(x)) return null;
    const j = Math.round((y - 0.375) / F - 0.5), i = Math.floor(x / F), rim = x < 0.275 || x > 0.468 || j === 0 || y > top(x) - F;
    return rim ? [C.CHROME, 0.044] : Math.hypot(x - 0.385, y - y0) < 0.03 ? [C.LED, 0.075] : [i % 2 ? C.LENSG : C.REVERSE, 0.065]; }, 0.1, face);
  pot(mapF, ...HP[2], -0.1, (d) => (d > 0.052 ? [C.CHROME, 0] : d > 0.034 ? [C.INTAKE, F] : d > 0.02 ? [C.LAMPL, F * 0.5] : [C.LED, 0]), 0.06);
  inlay(mapF, 0.622, 0.645, 0.377, 0.5, () => [C.HOUSING, 0.02], 0.12, face);                      // Steg zur Eckleuchte
  inlay(mapF, 0.646, 0.84, 0.377, 0.5, (x, y) => { const j = Math.floor((y - 0.375) / F), i = Math.floor(x / F);
    return j === 0 || j === 5 ? [C.CHROME, 0.044] : [i % 2 ? C.REVERSE : C.LENSG, 0.055]; }, 0.1, face);

  // --- Grill: dunkler Rahmen, dahinter Rautengitter ---
  sink(mapF, (ax, y) => (ax < 0.25 && y > 0.375 && y < 0.458 ? 2 * r : 0), C.GRILLE, false);
  inlay(mapF, 0, 0.25, 0.375, 0.458, (x, y) => { const j = Math.floor((y - 0.375) / F + 1e-6), i = Math.floor(x / F);
    return j === 0 || j === 3 || x > 0.23 ? [C.HUB, 0.004] : (i + j) % 2 ? [C.HUB, 0.03] : null; }, 0.05);

  if (!KF) {
    // --- Stoßstange: tiefer Einlass mit Gitter und Streben, Nebelscheinwerfer und Blinker in eigenen Taschen, Lippe ---
    sink(mapF, (ax, y) => (y > 0.083 && y < 0.25 && ax < 0.335 ? 0.17 : 0), C.GRILLE, false);
    inlay(mapF, 0, 0.33, 0.085, 0.25, (x, y) => { const i = Math.floor(x / F), j = Math.floor((y - 0.0835) / F);
      return x > 0.27 && x < 0.292 ? [C.TRIM, 0.045] : j === 3 ? [C.TRIM, 0.06] : (i + j) % 2 ? [C.HOUSING, 0.125] : null; }, 0.15);
    sink(mapF, (ax, y) => (y > 0.083 && y < 0.25 && ax > 0.375 && ax < 0.5 ? 2 * r : 0), C.INTAKE, false);
    inlay(mapF, 0.385, 0.49, 0.104, 0.21, (x, y) => { const e = x < 0.396 || x > 0.479 || y < 0.125 || y > 0.1875; return e ? [C.HOUSING, 0.02] : [Math.floor(x / F) % 2 ? C.REVERSE : C.LENSG, 0.035]; }, 0.08);
    shell(4, 6, (z) => z > 4.02, (ax, z, j) => (ax < 0.5 ? null : j === 0 || ax < 0.52 || z < 4.05 ? C.HOUSING : C.BLINK));
    // Kennzeichen vorn: Halter und Schild
    inlay(mapF, 0, 0.187, 0.1042, 0.2915, (x, y) => (x > 0.1667 || y < 0.125 || y > 0.2708 ? [C.TRIM, -0.012] : [C.PLATE, -0.012]), 0.05, (M) => surf(M, 0.02, 0.3));
    plateText(mapF, 'S14', 0.125, 1, -0.012, 0.3);
  }

  // --- Rückleuchten: durchgehendes schwarzes Band; je Seite Rückfahrlicht, zweimal Rot, Blinker, um die Ecke Rot ---
  shell(12, 15, (z) => z < 0.36, (ax, z, j) => {
    const H = C.HOUSING, rib = j === 2; if (j === 0 || j === 5) return H;                 // Rahmen oben und unten, Querriffel im Glas
    if (ax > 0.667) return z < 0.2 ? (ax < 0.688 ? H : C.BLINK) : z < 0.222 ? H : z < 0.325 ? C.TAIL2 : H;
    if (ax > 0.208 && ax < 0.292) return rib ? C.LENSG : C.REVERSE;
    if (ax > 0.4583 && ax < 0.4792) return C.INTAKE;                                          // Fuge der Heckklappe
    return ax > 0.3125 && ax < 0.6458 ? (rib ? C.CALIPER : C.TAIL) : H;
  });
  // Emblem: Chromring mit Balken
  { const zc = surf(mapB, 0.02, 0.5) - F * 0.5; for (let i = 0; i < 3; i++) for (let j = -2; j < 2; j++) { const x = (i + 0.5) * F, y = 0.5625 + (j + 0.5) * F, out = i === 2 ? (j === -1 || j === 0) : (j === -2 || j === 1); if (out && !(i === 2 && Math.abs(j + 0.5) > 1)) for (const s of [1, -1]) { for (let k = 0; k < 4; k++) pput(s * x, y, zc + (k + 0.5) * F, C.CHROME); } } }

  // --- Heckstoßstange: schwarze Mulde mit Kennzeichen, Rückstrahlern links und rechts, Unterkante mit Ausschnitt ---
  if (!KR) {
    sink(mapB, (ax, y) => ((y > 0.25 && y < 0.375 && ax < 0.46) || (y > 0.125 && y < 0.375 && ax < 0.3) ? r : 0), C.TRIM, false, C.TRIM);
    inlay(mapB, 0.312, 0.44, 0.27, 0.355, (x, y) => (y < 0.292 || y > 0.333 ? null : [C.TAIL2, 0.012]), 0.05);
    sink(mapB, (ax, y) => (y < 0.083 && ax < 0.7 ? 2 * r : 0), C.TRIM, false, C.TRIM);
  }
  const p0 = KR ? 0.292 : 0.1875;
  inlay(mapB, 0, 0.23, p0, p0 + 7 * F, (x) => (x < 0.229 ? [C.PLATE, KR ? -F : 0.02] : null), 0.045, (M, x, y) => surf(M, 0.02, KR ? y : 0.3));
  plateText(mapB, 'SILVIA', p0, -1, KR ? -F : 0.02, KR ? 0 : 0.3);
  // dritte Bremsleuchte in der Kante der Heckklappe
  sink(mapB, (ax, y) => (y > 0.667 && y < 0.708 && ax < 0.167 ? r : 0), C.HOUSING, false, C.GAP);
  inlay(mapB, 0, 0.16, 0.667, 0.708, () => [C.TAIL2, 0.008], 0.05);
  // Silvia-Wappen auf der Haube
  { const y = 0.479, z = surf(mapF, 0.02, 0.44) + 0.005; for (const [i, j] of [[0, 1], [1, 1], [0, 0], [1, 0], [0, -1]]) for (const s of [1, -1]) for (let k = 0; k < 4; k++) pput(s * (i + 0.5) * F, y + j * F, z - k * F, i ? C.CHROME : C.HUB); }
  // Seitenblinker im Kotflügel
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 2.98 || z > 3.07) continue; const iy = Math.floor(0.44 / r);
    for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { for (let e = 0; e < 2; e++) pput(X(ix) + s * (r / 2 + F / 2), (iy + 0.5) * r - F / 2, Zp(iz) + (e - 0.5) * F, C.BLINK); break; } }
}

// Serienspoiler: flacher Bogen auf der Heckklappe, in der Mitte mit Luft darunter, außen läuft er auf das Blech aus
export function s14Wing({ put, r, upper }) {
  for (let x = r / 2; x < 0.7; x += r / 2) for (let z = -0.02; z < 0.4; z += r / 2) {
    const u = x / 0.7, y1 = 0.825 - 0.065 * u ** 3, c = Math.max(0, x - 0.365), lean = 0.52 - Math.sqrt(0.25 - c * c);     // Hinterkante folgt dem Heck
    if (z < lean || z > lean + 0.19 - 0.05 * u) continue;
    const y0 = u > 0.78 ? 0.72 : y1 - r * 0.4;
    for (let y = y0; y <= y1; y += r / 2) { put(x, y, z, upper); put(-x, y, z, upper); }
  }
}

// Spiegel: schwarzer Fuß im Fensterdreieck, rundes Gehäuse in Wagenfarbe, Glas nach hinten
export function s14Mirror({ put, r, upper, C }) {
  for (let y = 0.72; y < 0.92; y += r / 2) for (let x = 0.8; x < 1.04; x += r / 2) for (let z = 2.6; z < 2.8; z += r / 2) {
    const e = Math.max(0, Math.abs(x - 0.915) - 0.05 + Math.max(0, z - 2.68) * 0.5) ** 2 + Math.max(0, Math.abs(y - 0.8333) - 0.01 + Math.max(0, z - 2.68) * 0.3) ** 2;
    if (e < 0.002 && z > 2.62 && z < 2.77) { const id = z < 2.62 + r && e < 0.0003 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.74; x < 0.88; x += r / 2) for (const z of [2.7, 2.74]) for (const s of [1, -1]) put(s * x, 0.77, z, C.TRIM);
}

const f0 = (k) => (k + 0.5) * F, zf = (z) => (Math.floor((z + 0.34) / F) + 0.5) * F - 0.34, yf = (y) => f0(Math.floor(y / F));
export function s14Grooves(K) {
  const { g, Zp, GX, GY, GZ, X, PAD, r, C, KF, KR, pput } = K;
  const { N, outer, groove, sideLines, lidGroove, arm } = grooveTools(K);
  const dF = zf(2.88), dR = zf(1.66), sill = yf(0.135), bF = yf(0.36), bR = yf(0.43);
  sideLines([
    [[dR, 0.8], [dR, sill], [dF, sill], [dF, 0.76]],                             // Tür
    [[dR, sill], [1.45, sill]], [[dF, sill], [3.2, sill]],                                           // Schwellerkante
    ...(KR ? [] : [[[0.1, bR], [0.7, bR]]]), ...(KF ? [] : [[[3.95, bF], [4.4, bF]]]),              // Stoßstangenfugen
  ], [[zf(0.6), yf(0.52)], [zf(0.6), yf(0.66)], [zf(0.78), yf(0.66)], [zf(0.78), yf(0.52)]], 0.8);
  // Türgriff: Mulde, darüber die Klappe 1 Feinvoxel erhaben, hinten das Schloss
  for (const s of [1, -1]) { const iy = Math.floor(0.6 / r); for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.74 || z > 1.95) continue; const ix = outer(iy, iz, s); if (ix < 0) continue;
    const id = g.get(ix, iy, iz); groove(ix, iy, iz, [-s, 0, 0], (x, y) => y - iy * r < F);
    for (let e = 0; e < N; e++) pput(X(ix) + s * (r / 2 + F / 2), iy * r + r - F / 2, iz * r - PAD + (e + 0.5) * F, z < 1.78 ? C.CHROME : id); } }
  lidGroove();
  // Heckklappe: Fuge außen und vor der Heckscheibe
  const lid = (x, z) => Math.abs(x) < 0.655 && z < 0.6;
  for (let iz = 1; iz < GZ; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (z < 0.05 || z > 0.7 || lid(x, z) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z - r))) continue;
    for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) { const cx = (a) => X(Math.floor(a / r + GX / 2 + 1e-6)), cz = (a) => Zp(Math.floor((a + PAD) / r + 1e-6));
      groove(ix, iy, iz, [0, -1, 0], (xx, yy, zz) => [[F, 0], [-F, 0], [0, -F]].some(([a, c]) => lid(cx(xx + a), cz(zz + c)))); break; } }
  arm(0.55, 2.98, -0.05, 2.93); arm(-0.1, 3.03, -0.62, 2.9);                                      // Scheibenwischer
  arm(0, 0.72, -0.34, 0.8);
}
