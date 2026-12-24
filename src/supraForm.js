// Toyota Supra A80 nach Fotos (Julius, 2026-12-24): Form in Metern aus Seiten- und Frontfoto ausgemessen
// (Höhen ab Unterkante Karosserie, z = 0 Heck … 4,52 Bug). Alles liegt im Karosserie-Raster mit 24 Voxeln/m, auch
// Leuchten, Embleme, Kennzeichen, Kühler und Blechfugen (Julius: nur Tuningteile sind feiner).
import { CLAMP, inPoly, segD, formTools } from './formTools.js';

export const SUPRA = {
  form: 'supra', archTight: true, name: 'Toyota Supra', L: 4.52, W: 1.81, rOH: 0.97, belt: 0.72, deck: 0.87, hoodF: 0.5, cab: [0.8, 1.42, 2.36, 3.1], roof: 1.13, rc: 0.4,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.333, x1: 0.79, top: 0.5, bot: 0.333 }, rim: 'five', tips: 'single', spoiler: 'hoop', bay: 'front', darkLens: true, glass: 0x39424a, rimColor: 0xc4c8ce,
  archTrim: 0, tumble: 0.5, sill: 0.02, round: 0.1, crown: 0.05, cornerBoost: 0.12, dome: 0.24, rcF: 0.6, roofCrown: 0.06, endR: 0.06, endRr: 0.14, frontRecess: true,
  // halbe Breite über die Länge: Taille an den Türen, breite Kotflügel
  plan: [[0, 0.905], [1.35, 0.905], [1.75, 0.875], [2.2, 0.862], [2.7, 0.862], [3.05, 0.885], [3.3, 0.905], [4.52, 0.905]],
  // Querschnitt der Flanke: eingezogen über der Breite (oben zur Schulter, unten zum Schweller)
  sect: [[0, 0.02], [0.1, 0.015], [0.16, 0], [0.5, 0], [0.62, 0.022], [0.72, 0.06], [0.9, 0.12]],
  noseIn: [[0, 0], [0.083, 0], [0.09, 0.035], [0.27, 0.035], [0.34, 0.06], [0.5, 0.1]],
  tailIn: [[0, 0.16], [0.08, 0.09], [0.17, 0.04], [0.21, 0], [0.29, 0], [0.33, 0.04], [0.58, 0.05], [0.62, 0.085], [0.79, 0.15], [0.83, 0.17], [0.9, 0.17]],
  // Motorhaube: läuft zwischen den Scheinwerfern bis zur Stoßstange
  lid: [[3.1, 0.7], [3.6, 0.67], [3.95, 0.6], [4.12, 0.48], [4.2, 0.31], [4.52, 0.29]], hoodNose: 0.0,
  topProf: [[0, 0.875], [0.5, 0.87], [0.9, 0.83], [1.3, 0.76], [1.65, 0.735], [2.6, 0.72], [3.1, 0.72], [3.52, 0.7], [3.8, 0.655], [4.0, 0.605], [4.21, 0.52], [4.36, 0.44], [4.46, 0.37], [4.52, 0.31]],
  roofProf: [[0.5, 0.86], [0.8, 0.94], [1.1, 1.02], [1.42, 1.085], [1.65, 1.115], [1.93, 1.125], [2.15, 1.115], [2.36, 1.08], [2.6, 0.965], [2.85, 0.84], [3.1, 0.715]],
  tailC: [0.53, 0.71],
  lampCell: (ax, y, z) => z > 3.95 && ax > 0.333 && ax < 0.79 && y > 0.333 && y < 0.5,   // gehört zum Scheinwerfer, bleibt bei offener Haube stehen
};
// Seitenscheibe (Fensterlinie im Seitenfoto) als Vieleck [z, y]
const DLO = [[1.29, 0.825], [1.36, 0.9], [1.5, 0.985], [1.68, 1.03], [1.9, 1.045], [2.1, 1.025], [2.28, 0.975], [2.5, 0.875], [2.74, 0.745], [2.72, 0.735], [1.7, 0.755], [1.4, 0.77]];

// Farbe der Kabine: Seitenscheiben mit schwarzer Dichtung und B-Säule, Front- und Heckscheibe, Dach, A-/C-Säulen in Wagenfarbe
function supraCabin(C, { ax, y, z, hwc, eS, eT, top, r, roofId, upper }) {
  if (ax > hwc - 0.1 && z > 1.2 && z < 2.82) {
    const inn = inPoly(DLO, z, y);
    if (inn) return Math.abs(z - 1.66) < r * 0.55 ? C.TRIM : C.GLASS;
    if (y < 0.78 && segD(DLO, z, y, true) < r * 0.6) return C.TRIM;
    return z > 1.42 && z < 2.36 && y > 1.03 ? roofId : upper;
  }
  if (z > 2.3) { const e = hwc - 0.055; return ax < e ? (y < top + 0.03 ? C.TRIM : C.GLASS) : upper; }
  if (z < 1.42) { // Heckscheibe: oben gerundet, dunkle Dichtung rundum
    const e = Math.min(hwc - 0.1, 0.66), u = Math.min(e - ax, (1.4 - 0.24 * (ax / 0.7) ** 2 - z) * 0.9, z - 0.5);
    return u > r * 0.9 ? C.GLASS : u > 0 ? C.TRIM : upper;
  }
  return eT || y > 1 ? roofId : upper;
}

// Einsätze und echte Vertiefungen, alles im Karosserie-Raster (24 Voxel/m). K = Werkzeuge aus carModel (Raster reg, Farben C)
function supraDetails(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper } = K;
  const { cellY, front, back, mapF, mapB, NY, sink } = formTools(K);
  const col = (ix) => Math.floor(Math.abs(X(ix)) / r + 1e-6);   // Spalte ab Fahrzeugmitte, 0 = innen
  const ring = (c, iy, c0, y0) => { const a = Math.abs(c - c0 - 1.5), b = Math.abs(iy - y0 - 1.5); return a > 2 || b > 2 || (a > 1 && b > 1) ? 0 : a < 1 && b < 1 ? 2 : 1; };   // rund aus 4 × 4 Voxeln: 1 Rand, 2 Mitte
  // --- Scheinwerfer: dunkles Gehäuse hinter Glas, drei runde Töpfe (Zeile 8-11), Leuchtmittel je 1 Voxel tiefer als der Chromring ---
  { const lampF = (ax, y) => { // Umriss: unten gerade, innen spitz zulaufend, außen rund
      if (ax < 0.333 || ax > 0.79 || y < 0.333 || y > 0.5) return false;
      if (y > 0.42 + (ax - 0.333) * 1.2) return false;
      return !(ax > 0.75 && (y > 0.46 || y < 0.37));
    };
    const pot = (c, iy) => (c < 12 ? [0, ring(c, iy, 8, 8)] : c < 16 ? [1, ring(c, iy, 12, 8)] : [2, c === 17 && (iy === 9 || iy === 10) ? 2 : c === 17 || iy === 9 || iy === 10 ? 1 : 0]);
    const cells = [], plane = [GZ, GZ, GZ];
    for (let iy = 8; iy < 12; iy++) for (let ix = 0; ix < GX; ix++) { if (!lampF(Math.abs(X(ix)), Y(iy))) continue; const f = front(ix, iy); if (f < 0) continue;
      const [n, k] = pot(col(ix), iy); if (k) plane[n] = Math.min(plane[n], f - 1); cells.push([ix, iy, f, n, k]); }
    const has = new Set(cells.map(([a, c]) => a + ',' + c));
    for (const q of cells) { const [ix, iy, f, n] = q, e = q[5] = Math.min(f - 2, plane[n] - 3); for (let iz = f; iz > e; iz--) reg[I(ix, iy, iz)] = 0; reg[I(ix, iy, e)] = 100 + C.HOUSING; }
    for (const [ix, iy, f, n, k, e] of cells) { reg[I(ix, iy, f)] = 100 + C.LENS;
      if (k) for (let iz = plane[n] - k + 1; iz > e; iz--) reg[I(ix, iy, iz)] = 100 + (k === 1 ? C.CHROME : n === 0 ? C.LED : C.LAMPL);
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has.has(ix + a + ',' + (iy + c))) { const g = front(ix + a, iy + c); for (let iz = e; iz < Math.min(f, g); iz++) { const q = I(ix + a, iy + c, iz); if (!reg[q] || reg[q] === 1) reg[q] = 100 + C.HOUSING; } } }
  }

  if (!KF) {
    // --- Stoßstange: breiter Einlass mit Ladeluftkühler, seitliche Schächte, Blinker darüber, schwarze Lippe mit Schlitzen ---
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let iy = 0; Y(iy) < 0.083; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 3.98) reg[I(ix, iy, iz)] = 100 + C.TRIM;
    // Kühler: Rohre stehen 2 Voxel vor dem dunklen Netz, außen die Endkästen
    for (const [ix, iy, f, n] of sink(mapF, (ax, y) => (y > 0.085 && y < 0.25 && ax < 0.47 - (y > 0.21 ? 0.03 : 0) ? 0.2 : 0), C.GRILLE, false)) { const c = col(ix); if (c < 10 && iy % 2 === 0) continue;
      if (c < 11) for (let k = 3; k < n; k++) reg[I(ix, iy, f - k)] = 100 + (c === 10 ? C.DISC : C.IC); }
    sink(mapF, (ax, y) => (y > 0.085 && y < 0.25 && ax > 0.55 && ax < 0.755 ? 0.17 : 0), C.INTAKE, false);
    sink(mapF, (ax, y) => (y > 0.042 && y < 0.083 && ax > 0.56 && ax < 0.74 ? r : 0), C.INTAKE, false);
    // Blinker 1 Voxel eingelassen: orange, innen klar
    for (const [ix, iy, f, n] of sink(mapF, (ax, y) => (y > 0.25 && y < 0.292 && ax > 0.583 && ax < 0.79 ? r : 0), C.BLINK, false, C.HOUSING)) if (col(ix) < 15) reg[I(ix, iy, f - n)] = 100 + C.LENSG;
  }

  // --- Rückleuchten: dunkles Gehäuse 2 Voxel tief, darin vier runde Leuchten 1 Voxel tief: Blinker, zweimal Rot, Rückfahrlicht ---
  for (const [ix, iy, f] of sink(mapB, (ax, y) => (y > 0.625 && y < 0.79 && ax > 0.125 && ax < 0.79 && !(ax > 0.75 && (y < 0.66 || y > 0.76)) ? 2 * r : 0), C.INTAKE, false, C.HOUSING)) {
    const n = Math.floor((col(ix) - 3) / 4), k = ring(col(ix), iy, 4 * n + 3, 15); if (!k) continue;
    reg[I(ix, iy, f + 1)] = 100 + (n === 0 ? (k === 2 ? C.REVERSE : C.LENSG) : n === 3 ? C.BLINK : k === 2 ? C.TAIL2 : C.TAIL);
  }

  // --- Heck: Kennzeichenmulde, dritte Bremsleuchte, schwarze Unterseite mit Bogen ---
  for (const [ix, iy, f, n] of sink(mapB, (ax, y) => (y > (KR ? 0.455 : 0.4) && y < 0.585 && ax < 0.3 + (y - 0.4) * 0.5 ? r : 0), upper, false, C.GAP)) { const c = col(ix);
    if (c < 6 && iy > 9 && iy < 13) reg[I(ix, iy, f + n)] = 100 + (iy === 11 && c < 5 && c !== 2 ? C.PLATETXT : C.PLATE); }
  sink(mapB, (ax, y) => (y > 0.833 && y < 0.875 && ax < 0.167 ? r : 0), C.TAIL2, false, C.GAP);
  if (!KR) {
    sink(mapB, (ax, y) => (y < 0.205 - 0.25 * Math.max(0, ax - 0.5) - 1.2 * Math.max(0, ax - 0.62) && ax < 0.78 ? 0.085 : 0), C.TRIM, false, C.TRIM);
    // seitliche Rückstrahler
    for (const s of [1, -1]) { const iy = cellY(0.37); for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.3 && Zp(iz) < 0.4) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] === 1) reg[I(ix, iy, iz)] = 100 + C.TAIL2; break; } }
  }

  // --- Embleme (Chrom, 2 × 2 Voxel) vorn auf der Nase und hinten zwischen den Leuchten ---
  for (const [find, y0] of [[front, 10], [back, 17]]) for (let iy = y0; iy < y0 + 2; iy++) for (const ix of [GX / 2 - 1, GX / 2]) { const f = find(ix, iy); if (f >= 0) reg[I(ix, iy, f)] = 100 + C.CHROME; }

  // --- Lufteinlass vor dem Hinterrad: hinten tief und dunkel, läuft nach vorn flach in die Tür aus ---
  if (!sideKit && !K.plain) for (let iz = 0; iz < GZ; iz++) {
    const z = Zp(iz); if (z < 1.46 || z > 1.82) continue;
    const u = (z - 1.46) / 0.36, hi = 0.36 - 0.17 * u ** 1.5, lo = 0.145, n = Math.round((0.15 * (1 - u) + 0.02) / r);
    for (let iy = 0; iy < GY; iy++) { const y = Y(iy); if (y < lo || y > hi) continue;
      const edge = y > hi - r || (u < 0.12 && y < lo + r), m = edge ? Math.min(1, n) : n; if (!m) continue;
      for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) {
        for (let k = 0; k < m; k++) reg[I(ix - s * k, iy, iz)] = 0;
        reg[I(ix - s * m, iy, iz)] = m >= 3 ? 100 + C.INTAKE : m === 2 ? 100 + C.GAP : 1; break;
      } }
  }
}

// Heckflügel: Stützen wachsen breit aus den hinteren Kotflügeln, lehnen nach hinten und innen und gehen im Bogen ins Blatt über
function supraWing({ put, r, upper }) {
  for (let y = 0.78; y < 1.17; y += r / 2) for (let x = r / 2; x < 0.9; x += r / 2) for (let z = 0.1; z < 0.62; z += r / 2) {
    const u = CLAMP((y - 0.8) / 0.3, 0, 1), xo = 0.83 - 0.1 * Math.sqrt(u) - 0.02 * u, za = 0.25 - 0.13 * u ** 0.8, zb = 0.6 - 0.25 * u ** 0.45;
    const blade = 1.125 - 0.075 * (x / 0.72) ** 2;                                       // Blatt leicht gewölbt
    const leg = z > za && z < zb && x < xo && x > xo - 0.075 - 0.05 * (1 - u) ** 2 && y < blade;
    const bl = x < 0.71 && z > 0.12 && z < 0.36 && y < blade + 0.012 && y > blade - 0.045 + (z > 0.3 ? 0.02 : 0);
    if (leg || bl) { put(x, y, z, upper); put(-x, y, z, upper); }
  }
}

// Spiegel: Fuß an der Tür, gerundetes Gehäuse in Wagenfarbe, Spiegelglas nach hinten
function supraMirror({ put, r, upper, C }) {
  for (let y = 0.7; y < 0.9; y += r / 2) for (let x = 0.78; x < 1.02; x += r / 2) for (let z = 2.5; z < 2.74; z += r / 2) {
    const e = Math.max(0, Math.abs(x - 0.915) - 0.06) ** 2 + Math.max(0, Math.abs(y - 0.81) - 0.03) ** 2, back = z < 2.56 + r;
    if (e < 0.0026 && z > 2.56 && z < 2.7) { const id = back && e < 0.0002 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.74; x < 0.88; x += r / 2) for (const z of [2.62, 2.66]) { put(x, 0.73, z, C.TRIM); put(-x, 0.73, z, C.TRIM); }
}

// Blechfugen als echte Rillen: 1 Voxel breit und tief, dahinter dunkler Grund. Läuft nach dem Färben auf dem Raster g.
function supraGrooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, bodyIds } = K;
  const zc = (z) => Zp(Math.floor((z + PAD) / r + 1e-6)), yc = (y) => Y(Math.floor(y / r + 1e-6)), done = new Set();
  const groove = (ix, iy, iz, d) => { const k = I(ix, iy, iz); if (done.has(k) || reg[k] !== 1 || !bodyIds.has(g.get(ix, iy, iz))) return;
    const j = [ix + d[0], iy + d[1], iz + d[2]], b = g.get(...j); if (b === C.GLASS || done.has(I(...j))) return;   // dünnes Blech (dahinter leer) bekommt seinen Grund hier
    done.add(k); g.set(ix, iy, iz, 0); g.set(...j, C.GAP); };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const topOf = (ix, iz) => { for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) return iy; return -1; };
  // Seite: Türfuge, Schwellerkante, Kotflügel-/Stoßstangenfugen, Tankdeckel nur rechts
  const d0 = zc(1.6079), d1 = zc(1.5663), dF = zc(2.8579), sill = yc(0.1354), bR = yc(0.385), bF = yc(0.345), t0 = zc(0.43), t1 = zc(0.6), u0 = yc(0.52), u1 = yc(0.68);
  const LINES = [
    [[d0, 0.76], [d0, yc(0.605)], [d1, yc(0.56)], [d1, bR]], [[1.84, sill], [dF, sill], [dF, 0.76]], [[1.4, bR], [d1, bR]],
    ...(KR ? [] : [[[zc(0.23), 0.17], [zc(0.23), 0.74]]]), ...(KF ? [] : [[[3.9, bF], [4.3, bF]]]),
  ];
  const TANK = [[t0, u0], [t0, u1], [t1, u1], [t1, u0]];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.78; iy++) { const y = Y(iy), z = Zp(iz);
    if (!LINES.some((P) => segD(P, z, y) < r * 0.4) && !(s < 0 && segD(TANK, z, y, true) < r * 0.4)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0]); }
  // Türgriff: Griffmulde, hinten das Schloss
  for (const s of [1, -1]) { const iy = Math.floor(0.52 / r); for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.65 || z > 1.86) continue; const ix = outer(iy, iz, s); if (ix < 0) continue;
    if (z < 1.65 + r) g.set(ix, iy, iz, C.CHROME); else groove(ix, iy, iz, [-s, 0, 0]); } }
  // Haube: Fuge rundum (nur wenn sie zu ist)
  const lid = (x, z) => inLid(Math.abs(x), z);
  if (!lidOpen) for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (lid(x, z) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z + r) || lid(x, z - r))) continue;
    const iy = topOf(ix, iz); if (iy > 7) groove(ix, iy, iz, [0, -1, 0]); }   // die Nasenspitze darunter gehört zur Stoßstange
  // Querfugen: Stoßstange vorn, Heckklappe zwischen den Rückleuchten
  const frontal = (iy, x1, s) => { for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < x1) { let iz = s > 0 ? GZ - 1 : 0; while (iz > 0 - (s < 0) && iz < GZ && !g.get(ix, iy, iz)) iz -= s; if (iz > 0 - (s < 0) && iz < GZ) groove(ix, iy, iz, [0, 0, -s]); } };
  if (!KF) frontal(8, 0.333, 1);
  frontal(15, 0.125, -1);
  // Wischer vorn und hinten: dunkle Linie auf der Scheibe
  const arm = (xa, za, xb, zb) => { for (let i = 0; i <= 40; i++) { const ix = Math.floor((xa + (xb - xa) * i / 40) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 40 + PAD) / r), iy = topOf(ix, iz); if (iy > 0 && g.get(ix, iy, iz) === C.GLASS) g.set(ix, iy, iz, C.HEATER); } };
  arm(0.52, 2.99, -0.04, 2.95); arm(-0.1, 3.05, -0.6, 2.9);
  arm(0, 0.6, -0.32, 0.7);
}

export const SUPRA_FORM = { cabin: supraCabin, details: supraDetails, wing: supraWing, mirror: supraMirror, grooves: supraGrooves };
