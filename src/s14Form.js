// Nissan Silvia S14 (Kouki) nach Fotos (Julius, 2026-12-24): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,5 Bug.
// Alles in 24 Voxel/m (Julius, 2026-12-24), auch Leuchten, Grill, Kennzeichen und Fugen; nur Tuningteile sind feiner.
import { inPoly, segD, formTools } from './formTools.js';

export const S14 = {
  form: 's14', archTight: true, name: 'Nissan Silvia S14', L: 4.5, W: 1.73, rOH: 1.05, belt: 0.72, deck: 0.75, hoodF: 0.5, cab: [0.7, 1.4, 2.42, 3.08], roof: 1.165, rc: 0.4,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.25, x1: 0.84, top: 0.5, bot: 0.375 }, rim: 'five', tips: 'single', spoiler: 'form', bay: 'front', lens: 0xaebbc6, glass: 0x26343c,
  archTrim: 0, sill: 0.02, round: 0.09, crown: 0.05, cornerBoost: 0.1, dome: 0.2, rcF: 0.62, roofCrown: 0.05, endR: 0.06, endRr: 0.1, frontRecess: true,
  // halbe Kabinenbreite über die Höhe (0 = Gürtellinie, 1 = Dach), Anteil der Wagenbreite
  cabProf: [[0, 0.915], [0.3, 0.85], [0.6, 0.775], [0.8, 0.71], [0.9, 0.655], [0.97, 0.57], [1, 0.45]],
  plan: [[0, 0.865], [1.5, 0.865], [1.8, 0.845], [2.7, 0.845], [3.05, 0.865], [4.5, 0.865]],
  sect: [[0, 0], [0.12, 0], [0.16, 0.012], [0.5, 0.012], [0.6, 0.016], [0.625, 0.045], [0.72, 0.06], [0.9, 0.1]],   // Lichtkante auf Höhe des Türgriffs
  noseIn: [[0, 0.02], [0.05, 0], [0.083, 0], [0.09, 0.04], [0.25, 0.03], [0.26, 0], [0.37, 0], [0.38, 0.045], [0.46, 0.075], [0.5, 0.11], [0.56, 0.2]],
  tailIn: [[0, 0.14], [0.08, 0.085], [0.17, 0.035], [0.25, 0], [0.45, 0], [0.49, 0.02], [0.5, 0.05], [0.665, 0.05], [0.7, 0.075], [0.74, 0.1], [0.9, 0.12]],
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

export function s14Details(K) {
  const { reg, I, X, Zp, GX, GZ, r, C, KF, KR } = K;
  const { front, back, mapF, mapB, sink, lampBox } = formTools(K);
  const col = (ix) => Math.floor(Math.abs(X(ix)) / r + 1e-6);              // Spalte ab Fahrzeugmitte, 0 = innen
  // Spalten/Zeilen durchgehen: fn(c, iy, ix) → [Farbe, Tiefe in Voxeln] füllt von dort bis zur nächsten Wand
  const fill = (rear, c0, c1, y0, y1, fn) => { const s = rear ? 1 : -1;
    for (let iy = y0; iy <= y1; iy++) for (let ix = 0; ix < GX; ix++) { const c = col(ix); if (c < c0 || c > c1) continue; const q = fn(c, iy, ix); if (!q) continue;
      const f = q[2] ?? (rear ? back(ix, iy) : front(ix, iy)); if (f < 0) continue;
      for (let k = q[1], n = 0; n < 8; k++, n++) { const i = I(ix, iy, f + s * k); if (reg[i] && n) break; reg[i] = 100 + q[0]; } } };
  // Leuchtenschale: färbt die äußerste Karosserie-Schicht, auch um die Ecke. fn(Spalte, ax, z, Zeile) → Farbe
  const shell = (y0, y1, zTest, fn) => { const cells = [];
    for (let iy = y0; iy <= y1; iy++) for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); if (!zTest(z)) continue; for (let ix = 1; ix < GX - 1; ix++) {
      if (reg[I(ix, iy, iz)] !== 1 || (reg[I(ix, iy, iz + (z > 2 ? 1 : -1))] && reg[I(ix + (X(ix) > 0 ? 1 : -1), iy, iz)])) continue;
      const id = fn(col(ix), Math.abs(X(ix)), z, iy); if (id) cells.push([I(ix, iy, iz), id]); } }
    for (const [i, id] of cells) reg[i] = 100 + id; };
  // Lage der Außenfläche in der Mitte (Zeile iy), bevor etwas ausgehöhlt wird
  const noseZ = front(GX / 2, 7), tailZ = back(GX / 2, 8);

  // --- Scheinwerfer hinter Glas (Zeile 9-11): Reflektor, Projektorlinse, Steg, Eckleuchte ---
  const lampF = (ax, y) => ax > 0.25 && ax < 0.85 && y > 0.375 && y < Math.min(0.5, 0.462 + Math.max(0, ax - 0.33));
  lampBox(lampF, [[0.34, 0.4375, 0.05], [0.44, 0.4375, 0.05], [0.552, 0.4375, 0.06], [0.68, 0.4375, 0.05], [0.76, 0.4375, 0.05]], 0.042);
  fill(false, 6, 20, 9, 11, (c, iy, ix) => { const f = front(ix, iy); if (f < 0 || reg[I(ix, iy, f)] !== 100 + C.LENS) return null;
    if (c <= 10) return iy === 10 && (c === 8 || c === 9) ? [C.LED, 2] : [c === 10 || iy === 9 ? C.CHROME : C.REVERSE, 2];
    if (c <= 14) return c === 12 || c === 13 ? [iy === 10 ? C.LED : C.LAMPL, 1] : [iy === 10 ? C.CHROME : C.INTAKE, 1];
    return c === 15 ? [C.HOUSING, 1] : [c % 2 ? C.LENSG : C.REVERSE, 1]; });
  // Eckleuchte läuft um die Ecke: Seitenfläche Klarglas statt Gehäusewand
  for (let iy = 9; iy < 12; iy++) for (let iz = 0; iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) { const q = I(ix, iy, iz), sx = X(ix) > 0 ? 1 : -1; if (Zp(iz) > 3.9 && reg[q] === 100 + C.HOUSING && !reg[I(ix + sx, iy, iz)] && Math.abs(X(ix)) > 0.8) reg[q] = 100 + (iz % 2 ? C.LENSG : C.REVERSE); }

  // --- Grill: zwei Voxel tief, Gitter dahinter ---
  { const at = new Map(); for (let iy = 9; iy < 11; iy++) for (let ix = 0; ix < GX; ix++) at.set(ix + ',' + iy, front(ix, iy));
    sink(mapF, (ax, y) => (ax < 0.25 && y > 0.375 && y < 0.458 ? 2 * r : 0), C.GRILLE, false);
    fill(false, 0, 5, 9, 10, (c, iy, ix) => ((ix + iy) % 2 || c === 5 ? [C.HUB, 1, at.get(ix + ',' + iy)] : null)); }
  shell(11, 11, (z) => z > 4.2, (c) => (c === 0 ? C.CHROME : 0));                                     // Wappen auf der Haubenkante

  if (!KF) {
    // --- Stoßstange: tiefer Einlass mit Gitter und Streben, Nebelscheinwerfer in Taschen, Blinker um die Ecke ---
    const at = new Map(); for (let iy = 2; iy < 6; iy++) for (let ix = 0; ix < GX; ix++) at.set(ix + ',' + iy, front(ix, iy));
    const f0 = (ix, iy) => at.get(ix + ',' + iy);
    shell(4, 5, (z) => z > 4.02, (c, ax, z) => (c < 12 ? 0 : c === 12 || z < 4.06 ? C.HOUSING : C.BLINK));
    sink(mapF, (ax, y) => (y > 0.083 && y < 0.25 && ax < 0.333 ? 4 * r : 0), C.GRILLE, false);
    fill(false, 0, 7, 2, 5, (c, iy, ix) => (c === 6 ? [C.TRIM, 1, f0(ix, iy)] : (ix + iy) % 2 ? [C.HOUSING, 3, f0(ix, iy)] : null));
    sink(mapF, (ax, y) => (y > 0.083 && y < 0.25 && ax > 0.375 && ax < 0.5 ? 2 * r : 0), C.INTAKE, false);
    fill(false, 9, 10, 3, 4, (c, iy, ix) => [c === 9 ? C.LENSG : C.REVERSE, 1, f0(ix, iy)]);
    fill(false, 0, 5, 3, 5, (c, iy) => [c === 5 ? C.TRIM : iy === 4 && c !== 1 && c !== 4 ? C.PLATETXT : C.PLATE, 0, noseZ]);     // Kennzeichen im Halter
  }

  // --- Rückleuchten (Zeile 12-15): schwarzes Band, Leuchten zwei Voxel hoch, um die Ecke herum ---
  shell(12, 15, (z) => z < 0.36, (c, ax, z, iy) => {
    if (iy === 12 || iy === 15) return C.HOUSING;
    if (ax > 0.667) return z < 0.2 ? C.BLINK : z < 0.24 ? C.HOUSING : z < 0.32 ? C.TAIL2 : C.HOUSING;
    if (c === 0) return C.CHROME;                                                                     // Emblem
    if (c === 5 || c === 6) return C.REVERSE;
    return (c >= 8 && c <= 10) || (c >= 12 && c <= 14) ? C.TAIL : C.HOUSING;
  });
  // Blenden zwischen den Leuchten einen Voxel vertieft: die Gläser stehen plastisch davor
  for (let iy = 13; iy < 15; iy++) for (let ix = 0; ix < GX; ix++) { const c = col(ix); if (!((c >= 1 && c <= 4) || c === 7 || c === 11 || c === 15)) continue;
    const f = back(ix, iy); if (f < 0 || reg[I(ix, iy, f)] !== 100 + C.HOUSING) continue; reg[I(ix, iy, f)] = 0; reg[I(ix, iy, f + 1)] = 100 + C.INTAKE; }

  // --- Heckstoßstange: schwarze Mulde mit Kennzeichen und Rückstrahlern ---
  if (!KR) {
    sink(mapB, (ax, y) => ((y > 0.25 && y < 0.375 && ax < 0.46) || (y > 0.125 && y < 0.375 && ax < 0.29) ? r : 0), C.TRIM, false, C.TRIM);
    fill(true, 8, 9, 7, 7, () => [C.TAIL2, 0, tailZ]);
    sink(mapB, (ax, y) => (y < 0.083 && ax < 0.7 ? 2 * r : 0), C.TRIM, false, C.TRIM);
    fill(true, 0, 4, 4, 7, (c, iy) => [(iy === 5 || iy === 6) && c !== 1 && c !== 4 ? C.PLATETXT : C.PLATE, 0, tailZ]);
  } else shell(7, 9, (z) => z < 0.4, (c, ax, z, iy) => (c < 5 ? (iy === 8 && c !== 1 && c !== 4 ? C.PLATETXT : C.PLATE) : 0));
  sink(mapB, (ax, y) => (y > 0.667 && y < 0.708 && ax < 0.167 ? r : 0), C.TAIL2, false, C.GAP);       // dritte Bremsleuchte
  // Seitenblinker im Kotflügel
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 2.98 || z > 3.07) continue;
    for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, 10, iz)]) { reg[I(ix, 10, iz)] = 100 + C.BLINK; break; } }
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

// Blechfugen als echte Rillen: ein Voxel breit und tief, dahinter dunkler Lack
export function s14Grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, bodyIds } = K;
  const zc = (z) => Zp(Math.floor((z + PAD) / r + 1e-6)), yc = (y) => Y(Math.floor(y / r + 1e-6)), done = new Set();
  const groove = (ix, iy, iz, d, back = C.GAP) => { const k = I(ix, iy, iz); if (done.has(k) || reg[k] !== 1 || !bodyIds.has(g.get(ix, iy, iz))) return;
    const j = [ix + d[0], iy + d[1], iz + d[2]], b = g.get(...j); if (!b || b === C.GLASS || done.has(I(...j))) return;
    done.add(k); g.set(ix, iy, iz, 0); g.set(...j, back); };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const topOf = (ix, iz) => { for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) return iy; return -1; };
  const dF = zc(2.88), dR = zc(1.66), sill = yc(0.135), bF = yc(0.355), bR = yc(0.43);
  const LINES = [[[dR, 0.8], [dR, sill], [dF, sill], [dF, 0.76]], [[dR, sill], [1.45, sill]], [[dF, sill], [3.2, sill]],   // Tür, Schwellerkante
    ...(KR ? [] : [[[0.1, bR], [0.7, bR]]]), ...(KF ? [] : [[[3.95, bF], [4.35, bF]]])];                                   // Stoßstangenfugen
  const t0 = zc(0.58), t1 = zc(0.78), u0 = yc(0.52), u1 = yc(0.68), TANK = [[t0, u0], [t0, u1], [t1, u1], [t1, u0]];        // Tankdeckel nur rechts
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.8; iy++) { const y = Y(iy), z = Zp(iz);
    if (!LINES.some((P) => segD(P, z, y) < r * 0.4) && !(s < 0 && segD(TANK, z, y, true) < r * 0.4)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0]); }
  // Türgriff: Mulde mit Schloss
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.75 || z > 1.95) continue; const ix = outer(14, iz, s); if (ix < 0) continue;
    if (z < 1.79) g.set(ix, 14, iz, C.CHROME); else groove(ix, 14, iz, [-s, 0, 0], C.TRIM); }
  // Haube und Heckklappe
  const rim = (lid, z0, z1) => { for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (z < z0 || z > z1 || lid(x, z) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z + r) || lid(x, z - r))) continue;
    const iy = topOf(ix, iz); if (iy > 0) groove(ix, iy, iz, [0, -1, 0]); } };
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.9, 4.4);
  rim((x, z) => Math.abs(x) < 0.655 && z < 0.6, 0.05, 0.7);
  // Scheibenwischer: dunkle Linie auf der Scheibe
  const arm = (xa, za, xb, zb) => { for (let i = 0; i <= 40; i++) { const ix = Math.floor((xa + (xb - xa) * i / 40) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 40 + PAD) / r), iy = topOf(ix, iz); if (iy > 0 && g.get(ix, iy, iz) === C.GLASS) g.set(ix, iy, iz, C.HEATER); } };
  arm(0.55, 2.98, -0.05, 2.9); arm(-0.1, 2.98, -0.62, 2.84); arm(0, 0.76, -0.34, 0.84);
}
