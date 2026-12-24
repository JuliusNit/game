// Porsche 911 Turbo S (964) nach Fotos (Julius, 2026-12-24): Seitenlinie am weißen Seitenfoto ausgemessen (Radstand 2,272 m = Maßstab,
// Kameraabstand herausgerechnet). Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,25 Bug.
// Alles in 24 Voxel/m; nur Tuningteile (32) und Räder (48) sind feiner.
import { CLAMP, inPoly, segD, formTools, lampLayers } from './formTools.js';

const V = 1 / 24, DOME = 0.17;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
const PR = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (z - a) / (c - a); } return P[P.length - 1][1]; };
const S01 = (a, b, t) => { const u = CLAMP((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

// Mittellinie von oben: Heckleuchten, Motordeckel, Heckscheibe, Haube, Stoßstange
const TOP = [[0, 0.335], [0.09, 0.34], [0.1, 0.462], [0.2, 0.49], [0.33, 0.55], [0.5, 0.65], [0.72, 0.775], [0.9, 0.755], [1.1, 0.735], [1.6, 0.7], [2.5, 0.7], [2.86, 0.745], [3.2, 0.71], [3.5, 0.64], [3.8, 0.535], [4.0, 0.455], [4.08, 0.42], [4.14, 0.4], [4.165, 0.335]];
const RIDGE = [[2.75, 0.72], [3.1, 0.735], [3.41, 0.715], [3.72, 0.68], [3.86, 0.66], [4.01, 0.42], [4.1, 0.38]];   // Oberkante der vorderen Kotflügel

export const P964 = {
  form: 'p964', fugeWand: true, vox24: true, archTight: true, wellArc: true, noFall: true, lidWing: true, wingGap: true, name: 'Porsche 911 Turbo S', L: 4.25, W: 1.72, rOH: 1.08, belt: 0.7, deck: 0.76, hoodF: 0.42, cab: [0.72, 1.35, 2.3, 2.86], roof: 1.175, rc: 0.3,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.45, x1: 0.78, top: 0.667, bot: 0.375 }, rim: 'cup', rimColor: 0xb9bec5, caliper: 0xc8141c, tips: 'single', tipSet: [[[0.5, 0.062]], [1, -1]], tipOwn: true, tipY: 0.0625, tipEnd: 0.3, spoiler: 'form', bay: 'rear', strutTop: 0.5, lens: 0xd6e0e6, tailLens: 0x8a1216, glass: 0x27323a, seat: 0x2a2a2d,
  archTrim: 0, sill: 0.02, round: 0.13, rbot: 0.05, crown: 0, cornerBoost: 0.06, dome: DOME, rcF: 0.34, roofCrown: 0.045, endR: 0.1, endRr: 0.1, hoodNose: 0.02, frontRecess: true,
  // Türen schmal, davor und dahinter breite Hüften; über den Rädern kommt die Turbo-Verbreiterung (6 cm) dazu
  plan: [[0, 0.8], [0.45, 0.85], [1.1, 0.86], [1.5, 0.82], [1.8, 0.79], [2.8, 0.785], [3.1, 0.8], [3.6, 0.82], [4.275, 0.8]],
  flank: (z, y) => {
    if ((z > 3.6 || z < 0.74) && y > 0.3334) return y < 0.375 && z > 3.6 ? 0.07 : 0.04;              // Karosserie sitzt hinter den Stoßstangen
    return y > 0.4 ? 0.05 * ((y - 0.4) / 0.3) ** 2 : 0;
  },
  hood: (ax, z) => {
    if (z > 2.75) return -Math.max(0, PR(RIDGE, z) - PR(TOP, z)) * S01(0.44, 0.53, ax);
    if (z < 1.9 && ax > 0.42) return 0.13 * ((ax - 0.42) / 0.42) ** 2 * (1 - S01(1.2, 1.9, z)) * S01(0.09, 0.3, z);   // Heck fällt zu den Kotflügeln rund ab
    return 0;
  },
  noseIn: [[0, 3 * V], [0.0416, 3 * V], [0.0417, V], [0.125, V], [0.1251, 0], [0.3333, 0], [0.3334, 3 * V], [0.4166, 3 * V], [0.5, 0.17], [0.7, 0.3]],
  tailIn: [[0, 3 * V], [0.0416, 3 * V], [0.0417, V], [0.125, V], [0.1251, 0], [0.3333, 0], [0.3334, 2 * V], [0.4583, 2 * V], [0.4584, 3 * V], [0.6, 3 * V]],
  bow: (ax) => 0.2 * (ax / 0.8) ** 2, bowR: (ax) => 0.17 * (ax / 0.8) ** 2,   // Bug und Heck von oben gesehen rund
  lid: [[0, 0.56], [0.14, 0.56], [0.72, 0.5], [2.9, 0.62], [3.6, 0.46], [3.95, 0.38], [4.17, 0.36]],
  topProf: TOP,
  roofProf: [[0.72, 0.785], [1.03, 0.935], [1.31, 1.07], [1.52, 1.13], [1.8, 1.165], [2.02, 1.175], [2.2, 1.165], [2.33, 1.13], [2.86, 0.745]],
  cabProf: [[0, 0.905], [0.3, 0.87], [0.6, 0.79], [0.8, 0.71], [0.9, 0.65], [0.97, 0.56], [1, 0.46]],
  tailC: [0.6, 0.4],
};

// Seitenfenster [z, y]: Dreiecksfenster, Türscheibe, hintere Seitenscheibe mit dem runden Bogen
const DLO = [[2.52, 0.71], [2.2, 1.02], [2.0, 1.045], [1.7, 1.025], [1.5, 0.98], [1.3, 0.91], [1.14, 0.835], [1.08, 0.775], [1.12, 0.735], [1.6, 0.71]];
function cabin(C, { ax, y, z, hwc, eT, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2, zr = z - k * 0.45;
  if (ax > hwc - 0.1 && z > 1.0 && z < 2.6) {
    if (inPoly(DLO, z, y)) return segD(DLO, z, y, true) < r * 0.55 || Math.abs(z - 1.62 - (0.72 - y) * 0.25) < r * 0.55 || Math.abs(z - 2.3 + (y - 0.72) * 0.35) < r * 0.5 ? C.TRIM : C.GLASS;
    if (z < 2.45 && z > 1.3) return upper;
  }
  if (z + k > 2.36) return ax < hwc - 0.05 && y < 1.12 ? (ax > hwc - 0.05 - r || y < top + 0.03 || y > 1.12 - r ? C.TRIM : C.GLASS) : upper;
  const e = hwc - 0.1;
  if (zr < 1.29 && ax < e && y > top) return ax > e - r || zr > 1.29 - r || y < top + 0.035 ? C.TRIM : C.GLASS;   // Heckscheibe mit Dichtung
  return eT || y > 1.08 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, pput, st, PAD } = K, { mapF, mapB, front, back, sink } = formTools(K);
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, izOf = (z) => Math.floor((z + PAD) / r + 1e-6);
  // Vertiefung: fn(Spalte, Zeile, x) → [Farbe der Rückwand, Tiefe in Voxeln]
  const pocket = (M, fn, wall = C.INTAKE) => { const s = M === mapF ? -1 : 1, cells = sink(M, (ax, y) => (fn(col(ax), col(y), ax)?.[1] || 0) * V, C.INTAKE, false, wall);
    for (const [ix, iy, f, n] of cells) { const q = fn(col(X(ix)), J(iy), X(ix)); reg[I(ix, iy, f + s * n)] = q[0] ? 100 + q[0] : 1; } return cells; };

  // --- Rundscheinwerfer: Topf in Wagenfarbe steht aus dem Kotflügel, darin bündiges Klarglas, Hohlraum, Chromschüssel und Birne ---
  const faceZ = (y) => 4.0 - (y - 0.396) * 0.6;
  for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
    const y = Y(iy), dx = (Math.abs(X(ix)) - 14.5 * V) / V, dy = (y - 12.5 * V) / V, d = Math.hypot(dx, dy); if (d > 3.3) continue;
    const f = izOf(faceZ(y)), set = (k, id) => { reg[I(ix, iy, f + k)] = id ? 100 + id : 0; };
    for (let k = 1; k < 8; k++) if (reg[I(ix, iy, f + k)] === 1) set(k, 0);
    if (d > 2.3) { for (let k = 0; k > -7; k--) if (k > -4 || !reg[I(ix, iy, f + k)]) set(k, upper); continue; }
    set(-4, C.HOUSING); set(-3, C.CHROME);
    if (d > 1.5) { set(0, C.LENS); set(-1, 0); set(-2, C.CHROME); }                                       // Rand der Schüssel
    else { set(0, C.LENS); set(-1, d < 0.6 ? C.LED : 0); set(-2, d < 1.2 ? C.LAMPL : 0); }      // Birne vor dem Reflektor
  }

  // --- Schwarze Gummifuge zwischen Stoßstange und Karosserie ---
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const seam = (j0, zone) => { const c = []; for (let iy = 1; iy < GY - 1; iy++) if (J(iy) === j0) for (let iz = 1; iz < GZ - 1; iz++) if (zone(Zp(iz))) for (let ix = 1; ix < GX - 1; ix++) if (reg[I(ix, iy, iz)] === 1 && N4.some(([a, e]) => !reg[I(ix + a, iy, iz + e)])) c.push(I(ix, iy, iz)); for (const i of c) reg[i] = 100 + C.TRIM; };
  if (!KF) { seam(8, (z) => z > 3.7); for (let iz = izOf(3.6); iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) for (let iy = 0; J(iy) < 1; iy++) if (reg[I(ix, iy, iz)] === 1) reg[I(ix, iy, iz)] = 100 + C.TRIM; }   // unten schwarze Lippe

  if (!KF) {
    // Blinker orange um die Ecke, daneben das weiße Standlicht: beides hinter Glas
    const lamp = lampLayers(K, V), eck = (c, z) => z > 3.93 && c >= 11;
    lamp(5, 6, eck, 3, (l, c) => { const amber = c >= 14; return l === 0 ? (amber ? C.BLENS : C.LENS) : l === 1 ? (amber ? C.BLINK : c === 12 ? C.LAMPL : C.CHROME) : upper; });
    // Zwei schmale Lufteinlässe mit Gitter unter dem Kennzeichen
    pocket(mapF, (c, j) => ((j === 1 || j === 3) && c <= (j === 3 ? 11 : 10) ? [C.GRILLE, 3] : null));
    if (full) { const f = front(GX / 2, 5);
      for (let ix = 0; ix < GX; ix++) if (col(X(ix)) <= 5) for (const iy of [4, 5, 6]) { const n = Math.floor(X(ix) / V + 1e-6);
        for (let q = f; q > f - 3; q--) if (!reg[I(ix, iy, q)]) reg[I(ix, iy, q)] = 1;
        reg[I(ix, iy, f + 1)] = 100 + (iy === 5 && '01101101101'[n + 5] === '1' && col(X(ix)) < 5 ? C.PLATETXT : C.PLATE); } }
  }

  // --- Heckleuchten: durchgehendes rotes Band, außen die Leuchten um die Ecke, in der Mitte die Blende ---
  lampLayers(K, V)(8, 10, (c, z, j) => z < 0.37 - 0.045 * (j - 8), 3, (l, c, j) => {
    if (c === 8) return l ? C.GAP : 0;                                                            // Trennfuge
    if (c < 8) return l === 0 ? C.TLENS : l === 1 ? (j === 9 && c < 7 && c % 2 === 0 ? C.TAIL : C.TAIL2) : upper;   // Blende, Schriftzug angedeutet
    return l === 0 ? C.TLENS : l === 1 ? (j === 9 || c % 4 === 0 ? C.TAIL2 : C.TAIL) : upper; });

  // Serie: ein ovales, hohles Endrohr je Seite
  if (!st.exhaust) for (let i = 10; i < 14; i++) for (let j = 0; j < 3; j++) { const mid = i === 11 || i === 12; if (!mid && j !== 1) continue;
    for (let z = 0.035; z < 0.4; z += V) if (!(mid && j === 1) || z > 0.16) for (const s of [1, -1]) pput(s * (i + 0.5) * V, (j + 0.5) * V, z, mid && j === 1 ? C.INTAKE : C.CHROME); }
  if (!KR) {
    // Kennzeichenmulde und Ausschnitte für die beiden Endrohre
    pocket(mapB, (c, j, x) => (j >= 4 && j <= 6 && c <= 6 ? (c === 6 ? [C.TRIM, 1] : [j === 5 && '1101101011'[4 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 1]) : !st.exhaust && j <= 3 && c >= 9 && c <= 14 ? [C.INTAKE, 4] : null), C.TRIM);
    for (let iz = 0; Zp(iz) < 0.6; iz++) for (let ix = 0; ix < GX; ix++) for (let iy = 0; J(iy) < 1; iy++) if (reg[I(ix, iy, iz)] === 1) reg[I(ix, iy, iz)] = 100 + C.TRIM;
  }

  // Ablage hinter den Sitzen (verdeckt Radhäuser und Federbeine unter der Heckscheibe)
  { const sh = Math.floor(16.5 * V / r); for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.7 && Zp(iz) < 1.4) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.7 && reg[I(ix, sh, iz)] && reg[I(ix, sh + 1, iz)] && reg[I(ix, sh + 2, iz)] && [1, -1].every((s) => reg[I(ix + s, sh, iz)])) reg[I(ix, sh, iz)] = 100 + C.TRIM; }

  // --- Lufteinlass im hinteren Kotflügel: die Mulde läuft in der Türebene gerade nach hinten, während die Hüfte nach außen
  // wächst (dadurch nach hinten immer tiefer), am Ende die offene schwarze Mündung ---
  if (!K.plain) for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) {
    const z = Zp(iz), dy = (Y(iy) - 0.5) / V; if (z < 1.36 || z > 1.6 || Math.abs(dy) > (z > 1.54 ? 0.6 : 1.6)) continue;
    const mouth = z < 1.45, bed = mouth ? 14.6 * V : 18.6 * V;
    for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) { const i = I(ix, iy, iz); if (!reg[i]) continue; if (reg[i] !== 1) break;
      if (Math.abs(X(ix)) > bed) { reg[i] = 0; if (mouth) for (const [a, c] of [[1, 0], [-1, 0], [0, -1]]) { const q = I(ix, iy + a, iz + c); if (reg[q] === 1 && Math.abs(X(ix)) < 0.8 && (!a || Math.abs(dy + a) > 1.6)) reg[q] = 100 + C.INTAKE; } continue; }
      reg[i] = mouth ? 100 + C.INTAKE : 1; break; }
  }
}

// Turbo-Heckflügel („Entenbürzel-Tablett“): Fuß wächst aus dem Motordeckel, darauf das nach hinten breiter werdende Blatt
// mit hochgezogener Kante hinten und an den Seiten, innen vertieft mit Kühlschlitzen
const WZ0 = -0.03, WZ1 = 0.68, REAR = (x) => -0.02 + 0.2 * (x / 0.65) ** 2;   // Hinterkante von oben gesehen rund
const wingHW = (z) => { const w = PR([[0, 0.67], [0.2, 0.67], [0.36, 0.6], [0.5, 0.52], [0.6, 0.46], [0.68, 0.4]], z), e = CLAMP((0.1 - z) / 0.13, 0, 1); return w - 0.09 * (1 - Math.sqrt(1 - e * e)); };
function wing({ put, r, upper, C }) {
  const two = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); }, h = r / 2, lay = (k) => 0.75 + (k - 0.5) * r;   // Lage 0 = Blattoberkante
  for (let x = h; x < 0.7; x += r) for (let i = 0; WZ0 + i * r < WZ1; i++) {
    const z = (Math.floor(WZ0 / r) + 0.5 + i) * r + (r - 0.34 % r) % r, w = wingHW(z), ze = REAR(x); if (x > w || z < ze) continue;
    const side = w - x < r * 1.5, back = z < ze + r * 1.5, slots = x < 0.38 && z > 0.3 && z < 0.62;
    if (z > ze + r * 2.5) two(x, lay(-1), z, upper);                                                   // Hinterkante läuft dünn aus
    if (!slots) two(x, lay(0), z, upper); else { const bar = Math.round(z / r - 0.5) % 2 === 0; if (bar) two(x, lay(0), z, upper); else two(x, lay(-1), z, C.INTAKE); }
    if (back) two(x, lay(1), z, upper);                              // hochgezogene Hinterkante
    if (side && z < 0.45) two(x, lay(1), z, upper);
    // Fuß: unten schmal, zur Blattunterseite hin nach außen und hinten ausgestellt
    for (let k = -2; lay(k) > 0.5; k--) { const t = CLAMP((0.75 - lay(k)) / 0.2, 0, 1), zb = Math.max(ze, 0) + 0.16 + 0.17 * t, hw = Math.min(w - r * 0.6, 0.53 - 0.06 * Math.sqrt(t));
      if (z > zb && x < hw && lay(k) > PR(TOP, z) - 2.2 * r) two(x, lay(k), z, upper); }
  }
}

// Runder Turbo-Spiegel auf der Tür: Glocke in Wagenfarbe, Glas hinten vertieft, kurzer Fuß
function mirror({ put, r, upper, C }) {
  const two = (x, y, z, id) => { put(x, y, z, id); put(-x, y, z, id); };
  for (let x = 0.8; x < 1.06; x += r / 2) for (let y = 0.66; y < 0.86; y += r / 2) for (let z = 2.36; z < 2.58; z += r / 2) {
    const u = (z - 2.38) / 0.17, R = u < 0 || u > 1 ? 0 : Math.sqrt(1 - u * u * 0.8), e = Math.hypot((x - 0.925) / (0.115 * R || 1e-6), (y - 0.765) / (0.075 * R || 1e-6)); if (e > 1) continue;
    two(x, y, z, z < 2.4 && e < 0.62 ? C.CHROME : upper);
  }
  for (let x = 0.7; x < 0.88; x += r / 2) for (const z of [2.44, 2.48]) for (const y of [0.65, 0.69]) if (y > 0.67 || x < 0.86) two(x, y, z, upper);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief), Griffe, Seitenblinker, Schriftzug, Wappen, Wischer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, inLid, lidOpen, bodyIds, sideKit, KF, KR } = K;
  const zc = (z) => Zp(Math.floor((z + PAD) / r + 1e-6)), done = new Set(), full = Math.abs(r - V) < 1e-6, iz_ = (z) => Math.floor((z + PAD) / r + 1e-6);
  const groove = (ix, iy, iz, d, back = C.GAP) => { const k = I(ix, iy, iz); if (done.has(k) || reg[k] !== 1 || !bodyIds.has(g.get(ix, iy, iz))) return;
    const j = [ix + d[0], iy + d[1], iz + d[2]], b = g.get(...j); if (b === C.GLASS || done.has(I(...j))) return;
    if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, e]) => (a !== d[0] || c !== d[1] || e !== d[2]) && reg[I(ix + a, iy + c, iz + e)] && !g.get(ix + a, iy + c, iz + e) && !done.has(I(ix + a, iy + c, iz + e)))) return;   // nie in den hohlen Innenraum fräsen
    done.add(k); g.set(ix, iy, iz, 0); if (reg[I(...j)] < 100) g.set(...j, back);
    for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = [ix + a, iy + c, iz + e], v = g.get(...n); if (reg[I(...n)] === 1 && (v === C.TRIM || v === C.INTERIOR)) g.set(...n, back); } };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const topOf = (ix, iz) => { for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) return iy; return -1; };
  const lo = sideKit ? 0.27 : 3.5 * V;
  // Tür: vorn oben rund, hinten unten im Bogen um die Hüfte; Schwellerlinie steigt vor dem Hinterrad im Bogen an
  const snap = (L) => L.map((P) => P.map(([z, y]) => [zc(z), Y(Math.floor(y / r + 1e-6))]));
  let LINES = [[[2.62, 0.69], [2.75, 0.65], [2.82, 0.56], [2.84, 0.42], [2.83, lo], [1.98, lo], [1.87, Math.max(lo, 0.2)], [1.76, 0.4], [1.7, 0.55], [1.68, 0.7]]];
  if (!sideKit) LINES.push([[2.98, lo], [1.79, lo], [1.7, 0.17], [1.62, 0.23], [1.54, 0.28], [1.44, 0.29]]);
  LINES = snap(LINES);
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.75; iy++) {
    if (!LINES.some((P) => segD(P, Zp(iz), Y(iy)) < r * 0.5)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5) groove(ix, iy, iz, [-s, 0, 0]); }
  if (full) for (const s of [1, -1]) {
    // Türgriff: schwarzer Bügel steht vor der Griffmulde
    for (let i = 0; i < 5; i++) { const iz = iz_(1.76) + i, ix = outer(13, iz, s); if (ix < 0) continue;
      if (i > 0 && i < 4) for (const iy of [12, 13]) { const q = outer(iy, iz, s); if (reg[I(q, iy, iz)] === 1) { g.set(q, iy, iz, 0); g.set(q - s, iy, iz, K.upper); } }
      g.set(ix + s, 13, iz, C.TRIM); if (i === 0 || i === 4) g.set(ix, 13, iz, C.TRIM); }
    for (const iz of [iz_(2.93), iz_(2.93) + 1]) { const ix = outer(12, iz, s); if (ix >= 0) { g.set(ix, 12, iz, C.HOUSING); g.set(ix + s, 12, iz, C.BLINK); } }   // Seitenblinker steht vor
  }
  // Hauben: Fuge rundum, Tankdeckel oben auf dem linken Kotflügel
  const rim = (lid, z0, z1, back = C.PAINT2) => { for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (z < z0 || z > z1 || lid(x, z) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z + r) || lid(x, z - r))) continue;
    const iy = topOf(ix, iz); if (iy > 0) groove(ix, iy, iz, [0, -1, 0], back); } };
  rim((x, z) => inLid(Math.abs(x), z), 2.88, 4.16);
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z, 'rear'), 0.1, 0.7);
  rim((x, z) => x > 0.6 && x < 0.71 && z > 2.97 && z < 3.1, 2.8, 3.2);
  // Schwarzes Lüftungsgitter vor der Scheibe, eingelassen
  if (full) for (const iz of [iz_(2.9), iz_(2.9) + 1]) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.36) { const iy = topOf(ix, iz); if (reg[I(ix, iy, iz)] === 1) { g.set(ix, iy, iz, 0); g.set(ix, iy - 1, iz, ix % 2 ? C.INTAKE : C.HUB); } }
  // Beim Glätten der Karosserie aufgefüllte Zellen in der Gummifuge wieder schwarz
  if (!KF) for (let iy = 1; iy < GY - 1; iy++) if (col(Y(iy)) === 8) for (let iz = iz_(3.7); iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) if (bodyIds.has(g.get(ix, iy, iz)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => !g.get(ix + a, iy, iz + c))) g.set(ix, iy, iz, C.TRIM);
  // Wappen auf der Haube, Schriftzug „turbo S“ auf dem Heckdeckel
  if (full) for (const ix of [GX / 2 - 1, GX / 2]) { const iz = iz_(4.02), iy = topOf(ix, iz); if (iy > 0) g.set(ix, iy, iz, C.GOLD); }
  // Zwei Wischer, flach auf der Scheibe
  const arm = (xa, za, xb, zb) => { for (let i = 0; i <= 60; i++) { const ix = Math.floor((xa + (xb - xa) * i / 60) / r + GX / 2), iz = iz_(za + (zb - za) * i / 60), iy = topOf(ix, iz); if (iy > 0 && g.get(ix, iy, iz) === C.GLASS) g.set(ix, iy, iz, C.HEATER); } };
  arm(0.12, 2.82, -0.45, 2.68); arm(0.55, 2.7, 0.05, 2.78);
}

export const P964_FORM = { cabin, details, wing, mirror, grooves };
