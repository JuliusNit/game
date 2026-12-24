// Toyota Supra A80 nach Fotos (Julius, 2026-12-24): Form in Metern aus Seiten- und Frontfoto ausgemessen
// (Höhen ab Unterkante Karosserie, z = 0 Heck … 4,52 Bug). Die Karosserie bleibt in 24 Voxel/m; Leuchten, Embleme,
// Kennzeichen, Kühler und die Füllung der Blechfugen sind Einsätze in 48 Voxel/m wie die Felgen.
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
};
const CLAMP = (v, a, b) => (v < a ? a : v > b ? b : v);
const F = 1 / 48;
const DIG = { S: ['111', '100', '111', '001', '111'], U: ['101', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'], R: ['110', '101', '110', '101', '101'], A: ['010', '101', '111', '101', '101'] };

// Seitenscheibe (Fensterlinie im Seitenfoto) als Vieleck [z, y]
const DLO = [[1.29, 0.825], [1.36, 0.9], [1.5, 0.985], [1.68, 1.03], [1.9, 1.045], [2.1, 1.025], [2.28, 0.975], [2.5, 0.875], [2.74, 0.745], [2.72, 0.735], [1.7, 0.755], [1.4, 0.77]];
const inPoly = (P, z, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && z < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const segD = (P, z, y, closed) => { let m = 9; for (let i = closed ? 0 : 1; i < P.length; i++) { const [a, b] = P[(i + P.length - 1) % P.length], [d, e] = P[i]; const L2 = (d - a) ** 2 + (e - b) ** 2, t = CLAMP(((z - a) * (d - a) + (y - b) * (e - b)) / L2, 0, 1); m = Math.min(m, Math.hypot(z - a - t * (d - a), y - b - t * (e - b))); } return m; };

// Farbe der Kabine: Seitenscheiben mit schwarzer Dichtung und B-Säule, Front- und Heckscheibe, Dach, A-/C-Säulen in Wagenfarbe
export function supraCabin(C, { ax, y, z, hwc, eS, eT, top, r, roofId, upper }) {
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

// Einsätze und echte Vertiefungen. K = Werkzeuge aus carModel (Raster reg, Farben C, pput = Feinvoxel 48/m)
export function supraDetails(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, b, KF, KR, sideKit, upper, pput, st } = K;
  const W2 = b.W / 2, solid = (v) => v === 1 || v >= 100;
  const front = (ix, iy) => { for (let iz = GZ - 1; iz > GZ / 2; iz--) if (solid(reg[I(ix, iy, iz)])) return iz; return -1; };
  const back = (ix, iy) => { for (let iz = 0; iz < GZ / 2; iz++) if (solid(reg[I(ix, iy, iz)])) return iz; return -1; };
  const cellX = (x) => Math.floor(x / r + GX / 2 + 1e-6), cellY = (y) => Math.floor(y / r + 1e-6);
  // Außenfläche vor dem Aushöhlen merken (Meter), stetig zwischen den Voxeln interpoliert
  const mapF = new Float64Array(GX * GY).fill(NaN), mapB = new Float64Array(GX * GY).fill(NaN);
  const NY = Math.min(GY, Math.ceil(0.95 / r));
  for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < GX; ix++) {
    const f = front(ix, iy), k = back(ix, iy); if (f >= 0) mapF[ix + GX * iy] = Zp(f) + r / 2; if (k >= 0) mapB[ix + GX * iy] = Zp(k) - r / 2;
  }
  const surf = (M, x, y) => {
    const u = x / r + GX / 2 - 0.5, v = y / r - 0.5, i = Math.floor(u), j = Math.floor(v); let s = 0, w = 0;
    for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = M[CLAMP(i + a, 0, GX - 1) + GX * CLAMP(j + c, 0, NY - 1)], k = (a ? u - i : 1 - u + i) * (c ? v - j : 1 - v + j); if (!Number.isNaN(q)) { s += q * k; w += k; } }
    return w > 0 ? s / w : NaN;
  };
  // Vertiefung: mask(ax, y) → Tiefe in Metern; Rückwand in Farbe id, Innenwände dunkel, vorn optional Glas
  const sink = (M, mask, id, glass, wall = C.INTAKE) => {
    const s = M === mapF ? -1 : 1, cells = [];
    for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < GX; ix++) {
      const d = mask(Math.abs(X(ix)), Y(iy)); if (!d) continue;
      const f = M === mapF ? front(ix, iy) : back(ix, iy); if (f < 0) continue;
      cells.push([ix, iy, f, Math.max(1, Math.round(d / r))]);
    }
    const has = new Set(cells.map(([a, c]) => a + ',' + c));
    for (const [ix, iy, f, n] of cells) {
      for (let k = 0; k < n; k++) reg[I(ix, iy, f + s * k)] = 0;
      reg[I(ix, iy, f + s * n)] = 100 + id;
      if (glass) reg[I(ix, iy, f)] = 100 + C.LENS;
    }
    for (const [ix, iy, f, n] of cells) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (has.has(ix + a + ',' + (iy + c)) || iy + c < 0) continue;
      const g = M === mapF ? front(ix + a, iy + c) : back(ix + a, iy + c);
      for (let k = 1; k <= n; k++) { const q = I(ix + a, iy + c, f + s * k); if (reg[q] === 1 && s * (f + s * k - g) >= 1) reg[q] = 100 + wall; }
    }
    return cells;
  };
  // Feinvoxel-Fläche: fn(ax, y) → [Farbe, Tiefe unter der Außenfläche]; gefüllt bis deep, beide Seiten gleich
  const inlay = (M, x0, x1, y0, y1, fn, deep, S = surf) => {
    const s = M === mapF ? -1 : 1;
    for (let i = Math.floor(x0 / F); i * F < x1; i++) for (let j = Math.floor(y0 / F); j * F < y1; j++) {
      const x = (i + 0.5) * F, y = (j + 0.5) * F, q = fn(x, y); if (!q) continue;
      const z = S(M, x, y); if (Number.isNaN(z)) continue;
      for (let d = q[1]; d < Math.max(deep, q[1] + F * 0.5); d += F) { const id = d === q[1] ? q[0] : q[2] ?? q[0]; pput(x, y, z + s * (d + F / 2), id); pput(-x, y, z + s * (d + F / 2), id); }
    }
  };
  const disc = (x, y, cx, cy) => Math.hypot(x - cx, y - cy);

  // Geglättete Außenfläche (Mittel über ±6 cm) und runder Einsatz auf eigener, ebener Fläche: Achse zeigt nach vorn/hinten
  const smooth = (M, x, y) => { let q = 0, n = 0; for (const d of [-0.06, -0.03, 0, 0.03, 0.06]) { const v = surf(M, Math.max(0, x + d), y); if (!Number.isNaN(v)) { q += v; n++; } } return n ? q / n : NaN; };
  const pot = (M, cx, cy, R, z0, kx, fn, len) => {
    const s = M === mapF ? -1 : 1;
    for (let i = Math.floor((cx - R) / F); i * F < cx + R; i++) for (let j = Math.floor((cy - R) / F); j * F < cy + R; j++) {
      const x = (i + 0.5) * F, y = (j + 0.5) * F, d = disc(x, y, cx, cy); if (d >= R) continue;
      const [id, t] = fn(d, x - cx, y - cy), z = z0 + kx * (x - cx);
      for (let k = t; k < len; k += F) { pput(x, y, z + s * (k + F / 2), id); pput(-x, y, z + s * (k + F / 2), id); }
    }
  };

  // --- Scheinwerfer: dunkles Gehäuse hinter getöntem Glas, drei runde Töpfe (innen großer Reflektor, Mitte Linse, außen klein) ---
  const lampF = (ax, y) => { // Umriss: unten gerade, innen spitz zulaufend, außen rund
    if (ax < 0.333 || ax > 0.79 || y < 0.333 || y > 0.5) return false;
    if (y > 0.42 + (ax - 0.333) * 1.2) return false;
    return !(ax > 0.75 && (y > 0.46 || y < 0.37));
  };
  const HP = [[20 * F, 20 * F, 4 * F], [28 * F, 20 * F, 4 * F], [35 * F, 20 * F, 3 * F]].map(([x, y, R]) => { // Ebene jedes Topfs: knapp hinter dem Glas an seiner Oberkante
    let z = 9; for (let a = 0; a < 6.3; a += 0.4) { const q = surf(mapF, x + R * Math.cos(a) * 0.9, y + R * Math.sin(a) * 0.9); if (q < z) z = q; }
    return [x, y, R, z - 0.05];
  });
  { const cells = [];
    for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)); if (!lampF(ax, Y(iy))) continue; const f = front(ix, iy); if (f < 0) continue;
      let zp = 9; for (const h of HP) if (Math.abs(ax - h[0]) < h[2] + r / 2) zp = Math.min(zp, h[3]);   // Rückwand hinter allen Töpfen dieser Spalte
      cells.push([ix, iy, f, Math.min(f - 2, Math.floor((zp - 0.045 + K.PAD) / r) - 1)]); }
    const has = new Set(cells.map(([a, c]) => a + ',' + c));
    for (const [ix, iy, f, e] of cells) { for (let iz = f; iz > e; iz--) reg[I(ix, iy, iz)] = 0; reg[I(ix, iy, e)] = 100 + C.HOUSING; }
    for (const [ix, iy, f, e] of cells) { reg[I(ix, iy, f)] = 100 + C.LENS;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has.has(ix + a + ',' + (iy + c))) { const g = front(ix + a, iy + c); for (let iz = e; iz < Math.min(f, g); iz++) { const q = I(ix + a, iy + c, iz); if (!reg[q] || reg[q] === 1) reg[q] = 100 + C.HOUSING; } } }
  }
  pot(mapF, ...HP[0], 0, (d, dx) => (d > 0.065 ? [C.CHROME, 0] : d < 0.032 ? [C.LED, 0.012] : Math.floor(Math.abs(dx) / F) % 2 ? [C.LENSG, F * 1.5] : [C.LAMPL, F * 1.5]), 0.05);
  pot(mapF, ...HP[1], 0, (d) => (d > 0.065 ? [C.CHROME, 0] : d > 0.045 ? [C.INTAKE, F * 1.5] : [C.LAMPL, 0.005]), 0.05);
  pot(mapF, ...HP[2], 0, (d) => (d > 0.045 ? [C.CHROME, 0] : d < 0.018 ? [C.LAMPL, F] : [C.LENSG, F]), 0.05);

  if (!KF) {
    // --- Stoßstange: breiter Einlass mit Ladeluftkühler, seitliche Schächte, Blinker darüber, schwarze Lippe mit Schlitzen ---
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let iy = 0; Y(iy) < 0.083; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 3.98) reg[I(ix, iy, iz)] = 100 + C.TRIM;
    const mouth = (ax, y) => (y > 0.085 && y < 0.25 && ax < 0.47 - (y > 0.21 ? 0.03 : 0) ? 0.2 : 0);
    sink(mapF, mouth, C.GRILLE, false);
    inlay(mapF, 0, 0.44, 0.1, 0.235, (x, y) => { const j = Math.floor((y - 0.1) / F); return x > 0.4 ? [C.DISC, 0.12] : x < 0.012 ? [C.HUB, 0.115] : j % 3 === 2 ? null : [C.IC, 0.125 + (j % 3) * 0.01]; }, 0.17);
    sink(mapF, (ax, y) => (y > 0.085 && y < 0.25 && ax > 0.55 && ax < 0.755 ? 0.17 : 0), C.INTAKE, false);
    sink(mapF, (ax, y) => (y > 0.042 && y < 0.083 && ax > 0.56 && ax < 0.74 ? r : 0), C.INTAKE, false);
    // Blinker im Rahmen: orange, außen klar
    const ind = (ax, y) => (y > 0.25 && y < 0.292 && ax > 0.583 && ax < 0.79 ? 2 * r : 0);
    sink(mapF, ind, C.HOUSING, false);
    inlay(mapF, 0.583, 0.792, 0.25, 0.292, (x) => (x < 0.604 || x > 0.771 ? [C.CHROME, -0.016] : x < 0.65 ? [C.LENSG, -0.01] : [C.BLINK, -0.01]), 0.085, smooth);
  }

  // --- Rückleuchten: gemeinsames dunkles Gehäuse je Seite, vier runde Leuchten: Blinker, zweimal Rot, Rückfahrlicht ---
  const TY = 0.708, tailF = (ax, y) => { // Form: langes Oval, außen etwas höher
    const u = (ax - 0.21) / 0.6; if (u < 0 || u > 1) return 0;
    const h = 0.083 * Math.min(1, Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(u - 0.5) - 0.38) ** 2 / 0.0144)) + 0.02);
    return Math.abs(y - TY) < h ? 2 * r : 0;
  };
  sink(mapB, tailF, C.INTAKE, false, C.HOUSING);
  for (const [cx, on, dim] of [[34.5 * F, C.BLINK, C.HUB], [27.5 * F, C.TAIL, C.TAIL2], [20.5 * F, C.TAIL, C.TAIL2], [13.5 * F, C.LENSG, C.HUB]]) {
    const kx = (smooth(mapB, cx + 0.05, TY) - smooth(mapB, cx - 0.05, TY)) / 0.1, z = smooth(mapB, cx, TY) + 0.002;
    pot(mapB, cx, 34.5 * F, 3.4 * F, z, kx, (d) => (on === C.TAIL ? (d > 2.9 * F ? [C.HOUSING, 0] : d < 0.5 * F ? [dim, F] : [on, F]) : d > 2.1 * F ? [dim, 0] : [on, F]), 0.1);
  }

  // --- Heck: Kennzeichenmulde, dritte Bremsleuchte, schwarze Unterseite mit Bogen ---
  const plate = (ax, y) => (y > (KR ? 0.455 : 0.4) && y < 0.585 && ax < 0.3 + (y - 0.4) * 0.5 ? r : 0);
  sink(mapB, plate, upper, false, C.GAP);
  inlay(mapB, 0, 0.23, 0.4, 0.6, (x, y) => (x < 0.229 && y > (KR ? 0.46 : 0.417) && y < (KR ? 0.58 : 0.56) ? [C.PLATE, 0.022] : null), 0.045);
  { // Schrift auf dem Kennzeichen (von hinten gelesen: links = +x)
    const txt = 'SUPRA', y0 = KR ? 0.57 : 0.5425, w = txt.length * 4 - 1;
    for (let c = 0; c < txt.length; c++) for (let q = 0; q < 5; q++) for (let k = 0; k < 3; k++) if (DIG[txt[c]][q][k] === '1') {
      const x = (Math.floor(w / 2) - (c * 4 + k) - 0.5) * F, y = y0 - q * F, z = surf(mapB, Math.abs(x), y); pput(x, y, z + 0.022 + F / 2, C.PLATETXT);
    }
  }
  sink(mapB, (ax, y) => (y > 0.833 && y < 0.875 && ax < 0.167 ? r : 0), C.HOUSING, false, C.GAP);
  inlay(mapB, 0, 0.16, 0.843, 0.866, () => [C.TAIL2, 0.02], 0.045);
  if (!KR) {
    sink(mapB, (ax, y) => (y < 0.205 - 0.25 * Math.max(0, ax - 0.5) - 1.2 * Math.max(0, ax - 0.62) && ax < 0.78 ? 0.085 : 0), C.TRIM, false, C.TRIM);
    // seitliche Rückstrahler
    for (const s of [1, -1]) { const iy = cellY(0.37); for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.3 && Zp(iz) < 0.4) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) { if (reg[I(ix, iy, iz)] === 1) reg[I(ix, iy, iz)] = 100 + C.TAIL2; break; } }
  }

  // --- Embleme (Chrom-Oval) vorn auf der Haube und hinten zwischen den Leuchten: ebene, geneigte Plakette auf dem Blech ---
  const EMB = ['.XXX', 'X.XX', 'X..X', 'X..X', '.XXX'];
  for (const [M, cy, s] of [[mapF, 0.4375, 1], [mapB, 0.75, -1]]) {
    const ky = (surf(M, 0.02, cy + 0.06) - surf(M, 0.02, cy - 0.06)) / 0.12, zc = surf(M, 0.02, cy) + s * 0.024;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) if (EMB[j][3 - i] === 'X') {
      const x = (i + 0.5) * F, y = cy + (2 - j) * F, z = zc + ky * (y - cy);
      for (let k = 0; k < 3; k++) { pput(x, y, z - s * k * F, C.CHROME); pput(-x, y, z - s * k * F, C.CHROME); }
    }
  }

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
export function supraWing({ put, r, upper }) {
  for (let y = 0.78; y < 1.17; y += r / 2) for (let x = r / 2; x < 0.9; x += r / 2) for (let z = 0.1; z < 0.62; z += r / 2) {
    const u = CLAMP((y - 0.8) / 0.3, 0, 1), xo = 0.83 - 0.1 * Math.sqrt(u) - 0.02 * u, za = 0.25 - 0.13 * u ** 0.8, zb = 0.6 - 0.25 * u ** 0.45;
    const blade = 1.125 - 0.075 * (x / 0.72) ** 2;                                       // Blatt leicht gewölbt
    const leg = z > za && z < zb && x < xo && x > xo - 0.075 - 0.05 * (1 - u) ** 2 && y < blade;
    const bl = x < 0.71 && z > 0.12 && z < 0.36 && y < blade + 0.012 && y > blade - 0.045 + (z > 0.3 ? 0.02 : 0);
    if (leg || bl) { put(x, y, z, upper); put(-x, y, z, upper); }
  }
}

// Spiegel: Fuß an der Tür, gerundetes Gehäuse in Wagenfarbe, Spiegelglas nach hinten
export function supraMirror({ put, r, upper, C }) {
  for (let y = 0.7; y < 0.9; y += r / 2) for (let x = 0.78; x < 1.02; x += r / 2) for (let z = 2.5; z < 2.74; z += r / 2) {
    const e = Math.max(0, Math.abs(x - 0.915) - 0.06) ** 2 + Math.max(0, Math.abs(y - 0.81) - 0.03) ** 2, back = z < 2.56 + r;
    if (e < 0.0026 && z > 2.56 && z < 2.7) { const id = back && e < 0.0002 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.74; x < 0.88; x += r / 2) for (const z of [2.62, 2.66]) { put(x, 0.73, z, C.TRIM); put(-x, 0.73, z, C.TRIM); }
}

// Blechfugen als echte Rillen: die Karosserie-Voxel auf der Linie werden herausgenommen und in 48 Voxel/m bis auf einen
// 2 cm schmalen Spalt wieder gefüllt (in der Farbe, die dort lag – auch mit Folie). Läuft nach dem Färben auf dem Raster g.
export function supraGrooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, pput, bodyIds, lidOpen } = K;
  const N = Math.round(r / F), done = new Set();
  // Rille: Zelle (ix,iy,iz), Richtung nach innen d, cut(x, y, z) = Fein-Zelle liegt im Spalt
  const groove = (ix, iy, iz, d, cut, back = C.GAP) => {
    const key = ix + ',' + iy + ',' + iz; if (done.has(key)) return;
    const id = g.get(ix, iy, iz); if (reg[I(ix, iy, iz)] !== 1 || !bodyIds.has(id)) return;
    const jx = ix + d[0], jy = iy + d[1], jz = iz + d[2], beh = g.get(jx, jy, jz); if (!beh || beh === C.GLASS) return;
    const fill = []; let any = false;
    for (let a = 0; a < N; a++) for (let c = 0; c < N; c++) for (let e = 0; e < N; e++) {
      const x = X(ix) - r / 2 + (a + 0.5) * F, y = iy * r + (c + 0.5) * F, z = iz * r - PAD + (e + 0.5) * F;
      if (cut(x, y, z)) any = true; else fill.push([x, y, z]);
    }
    if (!any) return;
    done.add(key); g.set(ix, iy, iz, 0); g.set(jx, jy, jz, back);
    for (const [x, y, z] of fill) pput(x, y, z, id);
  };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const HW = F * 0.56;
  // Seite: Türfuge, Schwellerkante, Kotflügel-/Stoßstangenfugen, Tankdeckel nur rechts
  const LINES = [
    [[1.6079, 0.76], [1.6079, 0.605], [1.5663, 0.56], [1.5663, 0.375]], [[1.84, 0.1354], [2.8579, 0.1354], [2.8579, 0.76]],
    [[1.4, 0.385], [1.56, 0.385]],
    ...(KR ? [] : [[[0.23, 0.17], [0.23, 0.74]]]), ...(KF ? [] : [[[3.9, 0.33], [4.0, 0.345], [4.3, 0.345]]]),
  ];
  const TANK = [[0.43, 0.54], [0.43, 0.67], [0.6, 0.67], [0.6, 0.54]];
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.78; iy++) {
    const y = Y(iy), z = Zp(iz), near = (P, c) => segD(P, z, y, c) < r;
    const L = LINES.filter((P) => near(P)), T = s < 0 && near(TANK, true); if (!L.length && !T) continue;
    const ix = outer(iy, iz, s); if (ix < 0 || Math.abs(X(ix)) < 0.5) continue;
    groove(ix, iy, iz, [-s, 0, 0], (x, yy, zz) => L.some((P) => segD(P, zz, yy) < HW) || (T && segD(TANK, zz, yy, true) < HW));
  }
  // Türgriff: Schlitz unter dem Griff, Griff in Wagenfarbe 1 Feinvoxel erhaben, hinten das Schloss
  for (const s of [1, -1]) { const iy = Math.floor(0.52 / r); for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.65 || z > 1.89) continue; const ix = outer(iy, iz, s); if (ix < 0) continue;
    const id = g.get(ix, iy, iz); groove(ix, iy, iz, [-s, 0, 0], (x, y) => y - iy * r < F);
    for (let e = 0; e < N; e++) pput(X(ix) + s * (r / 2 + F / 2), iy * r + r - F / 2, iz * r - PAD + (e + 0.5) * F, z < 1.69 ? C.CHROME : id); } }
  // Haube: Fuge rundum (nur wenn sie zu ist), dazu Stoßstangenkante unter der Haube
  const lidAt = (x, z, k) => inLid(Math.abs(x), z, k);
  if (!lidOpen) for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) {
    const x = X(ix), z = Zp(iz); if (lidAt(x, z) || !(lidAt(x + r, z) || lidAt(x - r, z) || lidAt(x, z + r) || lidAt(x, z - r))) continue;
    for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) {
      const cl = (a) => X(Math.floor(a / r + GX / 2 + 1e-6)), cz = (a) => Zp(Math.floor((a + PAD) / r + 1e-6));
      groove(ix, iy, iz, [0, -1, 0], (xx, yy, zz) => [[F, 0], [-F, 0], [0, F], [0, -F]].some(([a, c]) => lidAt(cl(xx + a), cz(zz + c)))); break; }
  }
  const frontal = (y0, x1, s) => { const iy = Math.floor(y0 / r); for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < x1) {
    let iz = s > 0 ? GZ - 1 : 0; while (iz > 0 && iz < GZ && !g.get(ix, iy, iz)) iz -= s; if (iz <= 0 && s > 0) continue;
    groove(ix, iy, iz, [0, 0, -s], (x, y) => y - iy * r < F); } };
  if (!KF) frontal(0.354, 0.333, 1);
  frontal(0.645, 0.21, -1);          // Heckklappe zwischen den Rückleuchten
  // Wischer vorn und hinten, 1 Feinvoxel über der Oberfläche
  const topY = (x, z) => { const ix = Math.floor(x / r + GX / 2), iz = Math.floor((z + PAD) / r); for (let iy = GY - 1; iy > 0; iy--) if (g.get(ix, iy, iz)) return (iy + 1) * r; return -1; };
  const arm = (xa, za, xb, zb) => { const n = Math.ceil(Math.hypot(xb - xa, zb - za) / F * 1.5); let py = null; for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n, z = za + (zb - za) * i / n, y = topY(x, z); if (y < 0) continue;
    for (let yy = Math.min(y, py ?? y); yy <= Math.max(y, py ?? y) + 1e-6; yy += F) pput(x, yy + F / 2, z, C.HEATER); py = y; } };
  arm(0.52, 2.99, -0.04, 2.95); arm(-0.1, 3.05, -0.6, 2.9);
  arm(0, 0.6, -0.32, 0.7);
}
