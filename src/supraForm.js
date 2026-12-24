// Toyota Supra A80 nach Fotos (Julius, 2026-12-24): Form in Metern aus Seiten- und Frontfoto ausgemessen
// (Höhen ab Unterkante Karosserie, z = 0 Heck … 4,52 Bug). Die Karosserie bleibt in 24 Voxel/m; Leuchten, Embleme,
// Kennzeichen, Kühler und die Füllung der Blechfugen sind Einsätze in 48 Voxel/m wie die Felgen.
import { F, DIG, CLAMP, inPoly, segD, formTools, grooveTools } from './formTools.js';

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

// Einsätze und echte Vertiefungen. K = Werkzeuge aus carModel (Raster reg, Farben C, pput = Feinvoxel 48/m)
function supraDetails(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, pput } = K;
  const { cellY, mapF, mapB, surf, sink, inlay, smooth, pot, lampBox } = formTools(K);
  // --- Scheinwerfer: dunkles Gehäuse hinter getöntem Glas, drei runde Töpfe (innen großer Reflektor, Mitte Linse, außen klein) ---
  const lampF = (ax, y) => { // Umriss: unten gerade, innen spitz zulaufend, außen rund
    if (ax < 0.333 || ax > 0.79 || y < 0.333 || y > 0.5) return false;
    if (y > 0.42 + (ax - 0.333) * 1.2) return false;
    return !(ax > 0.75 && (y > 0.46 || y < 0.37));
  };
  const HP = lampBox(lampF, [[20 * F, 20 * F, 4 * F], [28 * F, 20 * F, 4 * F], [35 * F, 20 * F, 3 * F]]);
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
  const EMB = ['.XX', 'X.X', 'X.X', '.XX'];
  for (const [M, cy, s] of [[mapF, 0.4375, 1], [mapB, 0.75, -1]]) {
    const ky = (surf(M, 0.02, cy + 0.06) - surf(M, 0.02, cy - 0.06)) / 0.12, zc = surf(M, 0.02, cy) + s * 0.024;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) if (EMB[j][2 - i] === 'X') {
      const x = (i + 0.5) * F, y = cy + (1.5 - j) * F, z = zc + ky * (y - cy);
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

// Blechfugen als echte Rillen (siehe grooveTools)
function supraGrooves(K) {
  const { g, Zp, GZ, X, PAD, r, C, KF, KR, pput } = K;
  const { N, outer, groove, sideLines, lidGroove, frontal, arm } = grooveTools(K);
  // Seite: Türfuge, Schwellerkante, Kotflügel-/Stoßstangenfugen, Tankdeckel nur rechts
  const LINES = [
    [[1.6079, 0.76], [1.6079, 0.605], [1.5663, 0.56], [1.5663, 0.375]], [[1.84, 0.1354], [2.8579, 0.1354], [2.8579, 0.76]],
    [[1.4, 0.385], [1.56, 0.385]],
    ...(KR ? [] : [[[0.23, 0.17], [0.23, 0.74]]]), ...(KF ? [] : [[[3.9, 0.33], [4.0, 0.345], [4.3, 0.345]]]),
  ];
  const TANK = [[0.43, 0.54], [0.43, 0.67], [0.6, 0.67], [0.6, 0.54]];
  sideLines(LINES, TANK);
  // Türgriff: Schlitz unter dem Griff, Griff in Wagenfarbe 1 Feinvoxel erhaben, hinten das Schloss
  for (const s of [1, -1]) { const iy = Math.floor(0.52 / r); for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < 1.65 || z > 1.89) continue; const ix = outer(iy, iz, s); if (ix < 0) continue;
    const id = g.get(ix, iy, iz); groove(ix, iy, iz, [-s, 0, 0], (x, y) => y - iy * r < F);
    for (let e = 0; e < N; e++) pput(X(ix) + s * (r / 2 + F / 2), iy * r + r - F / 2, iz * r - PAD + (e + 0.5) * F, z < 1.69 ? C.CHROME : id); } }
  lidGroove();
  if (!KF) frontal(0.354, 0.333, 1);
  frontal(0.645, 0.21, -1);          // Heckklappe zwischen den Rückleuchten
  arm(0.52, 2.99, -0.04, 2.95); arm(-0.1, 3.05, -0.6, 2.9);
  arm(0, 0.6, -0.32, 0.7);
}

export const SUPRA_FORM = { cabin: supraCabin, details: supraDetails, wing: supraWing, mirror: supraMirror, grooves: supraGrooves };
