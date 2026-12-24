// Mazda RX-7 FD nach Fotos (Julius, 2026-12-24): Form in Metern, Höhen ab Unterkante Karosserie, z = 0 Heck … 4,28 Bug.
// Alles in 24 Voxel/m, auch Leuchten, Fugen und Einlässe; nur Tuningteile (auch die Leuchte im Klappscheinwerfer) sind feiner.
import { CLAMP, inPoly, segD, formTools } from './formTools.js';

const V = 1 / 24, DOME = 0.26;
const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);   // Voxel-Nummer ab Fahrzeugmitte bzw. ab Unterkante
// Klappscheinwerfer: Deckel zwischen Haube und Kotflügel, Scharnier an der Hinterkante (z auf dem Raster ab −0,34)
const POP = { c0: 10, c1: 17, z0: 97 * V - 0.34, z1: 105 * V - 0.34, ang: 0.45 };
const inPop = (c, z) => c >= POP.c0 && c <= POP.c1 && z > POP.z0 && z < POP.z1;

export const RX7 = {
  form: 'rx7', popup: true, fugeWand: true, vox24: true, archTight: true, wellArc: true, name: 'Mazda RX-7', L: 4.28, W: 1.76, rOH: 0.93, belt: 0.7, deck: 0.76, hoodF: 0.44, cab: [0.45, 1.4, 2.25, 2.95], roof: 1.1, rc: 0.42,
  head: 'none', tail: 'none', grille: 'none', lamp: { x0: 0.458, x1: 0.8, top: 0.4167, bot: 0.3333 }, rim: 'five', tips: 'single', tipSet: [[[0.5, 0.08]], [-1]], spoiler: 'form', bay: 'front', lens: 0xc6d2da, tailLens: 0x3a1013, glass: 0x27323a, seat: 0x2a2523,
  archTrim: 0, sill: 0.02, round: 0.1, crown: 0.045, cornerBoost: 0.12, dome: DOME, rcF: 0.72, roofCrown: 0.045, endR: 0.1, endRr: 0.1, hoodNose: 0.1, frontRecess: true,
  // Grundriss: Taille an den Türen, breite Hüften hinten
  plan: [[0, 0.87], [0.9, 0.88], [1.4, 0.868], [1.9, 0.845], [2.6, 0.845], [3.0, 0.862], [3.4, 0.875], [4.28, 0.865]],
  sect: [[0, 0.035], [0.12, 0.015], [0.22, 0], [0.44, 0], [0.56, 0.018], [0.66, 0.05], [0.78, 0.1], [0.9, 0.14]],
  cabProf: [[0, 0.9], [0.3, 0.83], [0.6, 0.745], [0.8, 0.665], [0.9, 0.6], [0.97, 0.5], [1, 0.38]],
  noseIn: [[0, 0.045], [0.0833, 0.045], [0.0834, 0.07], [0.12, 0.05], [0.25, 0.01], [0.3, 0], [0.35, 0.01], [0.4167, 0.045], [0.46, 0.1], [0.5, 0.18], [0.56, 0.32]],
  tailIn: [[0, 0.14], [0.08, 0.085], [0.16, 0.035], [0.24, 0.005], [0.3, 0], [0.42, 0], [0.47, 0.02], [0.5, 0.05], [0.58, 0.075], [0.7, 0.085], [0.76, 0.11], [0.82, 0.15]],
  lid: [[0.1, 0.62], [0.5, 0.62], [2.95, 0.68], [3.3, 0.6], [3.69, 0.41], [4.28, 0.41]],
  topProf: [[0, 0.73], [0.1, 0.752], [0.35, 0.768], [0.75, 0.775], [1.1, 0.762], [1.6, 0.728], [2.2, 0.705], [2.95, 0.695], [3.3, 0.648], [3.6, 0.6], [3.9, 0.538], [4.1, 0.475], [4.2, 0.425], [4.28, 0.36]],
  roofProf: [[0.42, 0.768], [0.6, 0.82], [0.8, 0.885], [1.0, 0.945], [1.2, 1.0], [1.4, 1.045], [1.6, 1.08], [1.8, 1.097], [2.0, 1.1], [2.15, 1.088], [2.3, 1.045], [2.5, 0.95], [2.75, 0.815], [2.95, 0.695]],
  // Vordere Kotflügel wölben sich über die Haube, dazwischen läuft eine flache Senke zur Nase
  hood: (ax, z) => { if (z < 2.95) return 0; const k = CLAMP((z - 2.95) / 0.3, 0, 1) * CLAMP((4.1 - z) / 0.5, 0, 1), u = CLAMP((ax - 0.42) / 0.16, 0, 1); return -0.048 * k * u * u * (3 - 2 * u); },
  tailC: [0.62, 0.66], mufZ: 0.3,
};

// Seitenscheibe mit runder Hinterkante, dahinter die schmale schwarze Blende mit dem Türgriff, [z, y]
const DLO = [[2.7, 0.715], [2.4, 0.89], [2.18, 1.0], [1.95, 1.045], [1.7, 1.045], [1.5, 0.99], [1.38, 0.9], [1.35, 0.8], [1.4, 0.745], [2.0, 0.725]];
function cabin(C, { ax, y, z, hwc, eT, top, r, roofId, upper }) {
  const k = DOME * (ax / 0.75) ** 2;
  if (ax > hwc - 0.1 && z > 1.3 && z < 2.75 && inPoly(DLO, z, y)) return z < 1.49 && y < 0.93 ? C.TRIM : C.GLASS;
  if (z + k > 2.36) return ax < hwc - 0.05 ? (y < top + 0.03 ? C.TRIM : C.GLASS) : upper;
  const zr = z - k * 0.45, e = Math.min(hwc - 0.09, 0.64);                                       // große Heckscheibe, Ecken rund
  if (zr < 1.32 && z > 0.4 && ax < e) { const c = Math.max(0, ax - e + 0.2), v = Math.max(0, zr - 1.12); if (Math.hypot(c, v) < 0.2) return C.GLASS; }
  return eT || y > 1.04 ? roofId : upper;
}

function details(K) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, KF, KR, sideKit, upper, plain } = K, { mapF, mapB, front, back, sink } = formTools(K);
  // Zeilen und Spalten zählen immer in 24 Voxel/m, auch bei gröberen Detailstufen (Gegner in der Ferne: 16/m)
  const J = (iy) => col(Y(iy)), full = Math.abs(r - V) < 1e-6, body = (i) => reg[i] === 1;
  // Leuchte als eigenes Bauteil in der Karosserie: alle Karosserie-Voxel der Zone werden nach Schichten von außen sortiert
  // (auch um die Ecke) und ersetzt. fn(Schicht, Spalte, Zeile, z, x) → Farbe, 0 = Luft; Schicht 0 = Glas, bündig mit dem Blech.
  // Was an die Leuchte grenzt, bleibt Wagenfarbe (kein schwarzer Rand).
  const lamp = (j0, j1, zone, depth, fn) => {
    const all = new Map();
    for (let iy = 1; iy < GY - 1; iy++) { if (J(iy) < j0 || J(iy) > j1) continue;
      let cur = []; const seen = new Map();
      for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const i = I(ix, iy, iz); if (body(i) && zone(col(X(ix)), Zp(iz)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => !reg[I(ix + a, iy, iz + c)])) { seen.set(i, 0); cur.push([ix, iz]); } }
      for (let l = 0; l < depth; l++) { const nx = [];
        for (const [ix, iz] of cur) { all.set(I(ix, iy, iz), [l, ix, iy, iz]); if (l + 1 < depth) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = I(ix + a, iy, iz + c); if (body(i) && !seen.has(i)) { seen.set(i, 1); nx.push([ix + a, iz + c]); } } }
        cur = nx; }
    }
    for (const [i, q] of all) if (!q[0] && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => all.get(I(q[1] + a, q[2], q[3] + c))?.[0] === 1)) q[0] = 1;   // zu dünnes Blech: kein Glas ohne Leuchtkörper
    for (const [i, [l, ix, iy, iz]] of all) { const id = fn(l, col(X(ix)), J(iy), Zp(iz)); reg[i] = id ? 100 + id : 0; }
    for (const [, [, ix, iy, iz]] of all) for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const i = I(ix + a, iy + c, iz + e); if (body(i)) reg[i] = 100 + upper; }
  };
  // Einlass: fn(Spalte, Zeile, x) → [Farbe der Rückwand, Tiefe in Voxeln]; Kante in Wagenfarbe, innen dunkel
  const pocket = (M, fn, wall = C.INTAKE) => { const s = M === mapF ? -1 : 1;
    for (const [ix, iy, f, n] of sink(M, (ax, y) => (fn(col(ax), col(y), ax)?.[1] || 0) * V, C.INTAKE, false, wall)) { const q = fn(col(X(ix)), J(iy), X(ix)); reg[I(ix, iy, f + s * n)] = q[0] ? 100 + q[0] : 1; } };

  // Kotflügel über dem Rad: Säulen, die zwischen Reifenfreigang und Schulterrundung ganz weggefallen sind, wieder schließen
  const top = (ix, iz) => { let q = GY - 1; while (q > 0 && !reg[I(ix, q, iz)]) q--; return J(q) > 8 ? q : 0; };
  for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) if (!top(ix, iz)) { const n = [top(ix - 1, iz), top(ix + 1, iz), top(ix, iz - 1), top(ix, iz + 1)]; if (n.every(Boolean)) reg[I(ix, Math.max(Math.round(14.5 * V / r - 0.5), Math.min(...n)), iz)] = 1; }

  // Fugengrund der Haube: über den Radhäusern ist das Blech nur eine Lage dick, dort kommt eine zweite darunter (auch bei offener Haube)
  const lid = (x, z) => K.inLid(Math.abs(x), z);
  for (let iz = 1; iz < GZ - 1; iz++) if (Zp(iz) > 2.9 && Zp(iz) < 4.19) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz);
    if (lid(x, z) || ![-2, -1, 0, 1, 2].some((a) => [-2, -1, 0, 1, 2].some((c) => lid(x + a * r, z + c * r)))) continue;   // 2 Voxel breit, damit der Grund an der Karosserie hängt
    const q = top(ix, iz); for (const d of [1, 2]) if (q > 2 && !reg[I(ix, q - d, iz)] && Y(q - d) > 0.58) reg[I(ix, q - d, iz)] = 1; }

  if (!KF) {
    const f0 = new Map(); for (let iy = 3; iy < 8; iy++) for (let ix = 0; ix < GX; ix++) f0.set(ix + ',' + iy, front(ix, iy));
    // Kühlermaul in der Mitte: 5 Voxel tief, hinten der Kühler mit Lamellen; außen die Schächte für Bremsen und Ölkühler
    pocket(mapF, (c, j) => {
      if (c <= 9 && j >= 3 && j <= 6) return c === 9 && (j === 3 || j === 6) ? null : [c % 2 ? C.IC : C.HUB, 5];
      return c >= 12 && c <= 16 && j >= 3 && j <= 4 ? [(c + j) % 2 ? C.HUB : C.INTAKE, 3] : null; });
    // Nebelscheinwerfer: runde Töpfe im Maul, 2 × 2 Voxel, Glas vor dem Reflektor
    if (full) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c !== 6 && c !== 7) continue; for (const iy of [4, 5]) { const f = f0.get(ix + ',' + iy);
      reg[I(ix, iy, f - 1)] = 100 + C.LENS; reg[I(ix, iy, f - 2)] = 100 + (iy === 5 ? C.LED : C.LAMPL); reg[I(ix, iy, f - 3)] = 100 + C.CHROME; reg[I(ix, iy, f - 4)] = 100 + C.HOUSING; } }
    // Schwarze Unterlippe
    for (let iz = Math.floor(GZ * 0.6); iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) for (let iy = 0; iy < 1; iy++) if (reg[I(ix, iy, iz)] === 1 && Zp(iz) > 3.75) reg[I(ix, iy, iz)] = 100 + C.TRIM;
  }
  // Blinker und Standlicht: Klarglas, dahinter Hohlraum mit Birne vor hellem Reflektor; außen orange
  lamp(8, 9, (c, z) => z > 3.9 && c >= 11 && c <= 18, 3, (l, c, j) => {
    if (l === 0) return C.LENS;
    if (l === 2) return c >= 14 ? C.BLINK : C.CHROME;
    return c >= 14 ? C.BLINK : c === 13 || c === 12 ? (j === 8 ? C.LED : C.LAMPL) : C.REVERSE; });
  // Seitenleuchte im Stoßfänger vor dem Vorderrad (orange), hinten rot: Glas vor Leuchtkörper
  if (!KF) lamp(8, 8, (c, z) => c > 17 && z > 3.78 && z < 3.88, 2, (l) => (l ? C.BLINK : C.LENS));
  if (!KR) lamp(8, 8, (c, z) => c > 17 && z > 0.3 && z < 0.44, 2, (l) => (l ? C.TAIL : C.TLENS));

  // --- Heck: rauchige Leuchten mit je zwei runden Lampen, um die Ecke gezogen; dazwischen die vertiefte schwarze Blende ---
  const ring = (c, j, c0) => c >= c0 && c <= c0 + 3 && !((c === c0 || c === c0 + 3) && (j === 14 || j === 17));
  lamp(14, 17, (c, z) => z < 0.33 && c >= 10, 3, (l, c, j, z) => {
    if (l === 0) return C.TLENS;
    const on = ring(c, j, 11) || (ring(c, j, 16) && z < 0.36);
    return l === 1 ? (on ? C.TAIL : 0) : on ? C.TAIL : C.TAIL2; });                    // runde Lampen stehen einen Voxel vor dem Gehäuse
  pocket(mapB, (c, j) => (c < 10 && j >= 16 && j <= 17 ? [C.TRIM, 1] : null), C.TRIM);
  if (full) { const f = back(GX / 2, 14); for (const ix of [GX / 2 - 1, GX / 2]) reg[I(ix, 14, f - 1)] = 100 + C.CHROME; }          // Emblem steht vor dem Blech
  // Kofferraumabdeckung unter der Heckscheibe (verdeckt Radhäuser und Federbeine)
  const sh = Math.floor(17.5 * V / r);
  for (let iz = 0; iz < GZ; iz++) if (Zp(iz) > 0.45 && Zp(iz) < 1.3) for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < 0.7 && reg[I(ix, sh, iz)]) { let q = sh + 1; while (reg[I(ix, q, iz)]) q++; if (q > sh + 2) reg[I(ix, sh, iz)] = 100 + C.TRIM; }
  if (!KR) {
    // Leuchten in der Stoßstange: innen Rückfahrlicht, außen rot
    lamp(8, 9, (c, z) => z < 0.3 && c >= 10 && c <= 16, 2, (l, c) => (c <= 11 ? (l ? C.REVERSE : C.LENS) : l ? C.TAIL : C.TLENS));
    // Kennzeichen in seiner Mulde
    pocket(mapB, (c, j, x) => (c <= 5 && j >= 5 && j <= 8 ? [c === 5 ? 0 : (j === 6 || j === 7) && '1101101011'[4 - Math.floor(x / V + 1e-6)] === '1' ? C.PLATETXT : C.PLATE, 1] : null), upper);
    // Schwarze Schürze, unten zurückgesetzt
    pocket(mapB, (c, j) => (j <= 2 && c <= 15 ? [C.TRIM, 2] : null), C.TRIM);
  }

  // --- Luftauslass hinter dem Vorderrad: vorn 3 Voxel tief und schwarz, nach hinten läuft die Mulde in Wagenfarbe aus ---
  if (!sideKit && !plain) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; iy < GY; iy++) {
    const j = J(iy); if (j < 3 || j > 8) continue;
    const z = Zp(iz) - (j - 5.5) * 0.008, n = z > 2.945 || z < 2.78 ? 0 : z > 2.86 ? 3 : z > 2.82 ? 2 : 1; if (!n || ((j === 3 || j === 8) && n < 2)) continue;
    for (const s of [1, -1]) for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (reg[I(ix, iy, iz)]) {
      if (reg[I(ix, iy, iz)] !== 1) break;
      for (let k = 0; k < n; k++) reg[I(ix - s * k, iy, iz)] = 0;
      reg[I(ix - s * n, iy, iz)] = n === 3 ? 100 + C.INTAKE : 1; break; }
  }
}

// Serienspoiler: Bogen über dem Heckdeckel, steht außen auf zwei Füßen, dazwischen frei
function wing({ put, r, upper }) {
  const set = (x, y, z) => { put(x, y, z, upper); put(-x, y, z, upper); };
  for (let x = r / 2; x < 0.8; x += r / 2) for (let z = 0; z < 0.42; z += r / 2) {
    const u = x / 0.8, y1 = 0.915 - 0.07 * u ** 3, c = Math.max(0, x - 0.42), z0 = 0.44 - Math.sqrt(Math.max(0, 0.1764 - c * c)), len = 0.21 + 0.06 * CLAMP((u - 0.6) / 0.3, 0, 1);
    if (z < z0 || z > z0 + len) continue;
    for (let y = y1 - r * (z < z0 + r ? 0.9 : 0.4); y <= y1; y += r / 2) set(x, y, z);
    if (x > 0.6 && x < 0.77 && z > z0 + 0.05) for (let y = 0.7; y < y1; y += r / 2) set(x, y, z);
  }
}

// Runder Spiegel auf kurzem Fuß in Wagenfarbe
function mirror({ put, r, upper, C }) {
  for (let y = 0.68; y < 0.9; y += r / 2) for (let x = 0.8; x < 1.04; x += r / 2) for (let z = 2.4; z < 2.66; z += r / 2) {
    const u = CLAMP((z - 2.46) / 0.16, 0, 1), e = Math.max(0, Math.abs(x - 0.92) - 0.055 + u * 0.035) ** 2 + Math.max(0, Math.abs(y - 0.8125) - 0.025 + u * 0.03) ** 2;
    if (e < 0.0022 && z > 2.45 && z < 2.62) { const id = z < 2.45 + r && e < 0.0004 ? C.CHROME : upper; put(x, y, z, id); put(-x, y, z, id); }
  }
  for (let x = 0.7; x < 0.9; x += r / 2) for (const z of [2.52, 2.56]) for (const s of [1, -1]) put(s * x, 0.75, z, upper);
}

// Blechfugen als echte Rillen (ein Voxel breit und tief) und die Klappscheinwerfer
function grooves(K) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, lidOpen, bodyIds, sideKit, pop, light, upper } = K;
  const zc = (z) => Zp(Math.floor((z + PAD) / r + 1e-6)), yc = (y) => Y(Math.floor(y / r + 1e-6)), done = new Set();
  // Durch eine Rille freigelegtes Inneres (schwarz) bekommt die Farbe des Fugengrunds, sonst sieht jede Stufe wie ein Loch aus
  const walls = (ix, iy, iz, id) => { for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = [ix + a, iy + c, iz + e], v = g.get(...n); if (reg[I(...n)] === 1 && (v === C.TRIM || v === C.INTERIOR)) g.set(...n, id); } };
  const groove = (ix, iy, iz, d, back = C.GAP, force) => { const k = I(ix, iy, iz); if (done.has(k) || reg[k] !== 1 || !bodyIds.has(g.get(ix, iy, iz))) return;
    const j = [ix + d[0], iy + d[1], iz + d[2]], b = g.get(...j); if ((!b && !force) || b === C.GLASS || done.has(I(...j))) return;   // force: über dem Radhaus ist das Blech nur eine Lage dick, der Fugengrund kommt neu dazu
    done.add(k); g.set(ix, iy, iz, 0); g.set(...j, back); walls(ix, iy, iz, back); };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const topOf = (ix, iz) => { for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) return iy; return -1; };
  const dF = zc(2.72), lo = yc(sideKit ? 0.24 : 0.1);
  const LINES = [[[dF, 0.8], [dF, lo], [1.95, lo], [1.76, lo + 0.05], [1.62, 0.28], [1.52, 0.45], [1.46, 0.6], [1.45, 0.7]],      // Tür: hinten im Bogen hoch
    ...(KR ? [] : [[[0.34, yc(0.44)], [0.6, yc(0.44)]]])];                 // Stoßstangenfugen
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < 0.8; iy++) { const y = Y(iy), z = Zp(iz);
    const tz = Math.round(Math.abs(z - zc(0.6)) / r), ty = Math.round(Math.abs(y - yc(0.6)) / r);
    const tank = s > 0 && Math.max(tz, ty) === 2 && tz + ty < 4;                                     // runder Tankdeckel links
    if (!tank && !LINES.some((P) => segD(P, z, y) < r * 0.5)) continue;
    const ix = outer(iy, iz, s); if (ix >= 0 && Math.abs(X(ix)) > 0.5 && !(z > 3 && inPop(col(X(ix)), z))) groove(ix, iy, iz, [-s, 0, 0]); }
  // Haube und Heckklappe
  const rim = (lid, z0, z1) => { for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (z < z0 || z > z1 || lid(x, z) || (z1 < 4.2 && inPop(col(x), z)) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z + r) || lid(x, z - r))) continue;
    const iy = topOf(ix, iz); if (iy > 0) groove(ix, iy, iz, [0, -1, 0], C.PAINT2, true); } };   // Fugengrund in dunklerer Wagenfarbe: Rille, kein schwarzes Loch
  if (!lidOpen) rim((x, z) => inLid(Math.abs(x), z), 2.9, 4.19);
  rim((x) => Math.abs(x) < 0.62, 0.08, 0.5);
  // Emblem auf der Nase, Scheibenwischer flach auf der Scheibe
  const nose = Math.floor((4.14 + PAD) / r); for (const ix of [GX / 2 - 1, GX / 2]) { const iy = topOf(ix, nose); if (iy > 0) g.set(ix, iy, nose, C.CHROME); }
  const arm = (xa, za, xb, zb) => { for (let i = 0; i <= 40; i++) { const ix = Math.floor((xa + (xb - xa) * i / 40) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 40 + PAD) / r), iy = topOf(ix, iz); if (iy > 0 && g.get(ix, iy, iz) === C.GLASS) g.set(ix, iy, iz, C.HEATER); } };
  arm(0.5, 2.8, -0.02, 2.86); arm(-0.08, 2.86, -0.58, 2.74);

  // --- Klappscheinwerfer: Deckel aus der Karosserie gelöst (Spalt rundum), darunter der Schacht ---
  if (Math.abs(r - V) > 1e-6) { rim((x, z) => inPop(col(x), z) && Math.abs(x) > POP.c0 * V + r && Math.abs(x) < (POP.c1 + 1) * V - r && z > POP.z0 + r && z < POP.z1 - r, 3, 4.2); return; }   // grobe Stufe: Deckel nur als Fuge
  if (!pop) return;
  const { skin, unit } = pop, key = (x, y, z) => Math.floor(x / r + 1e-6) + ',' + Math.floor(y / r + 1e-6) + ',' + Math.floor((z + PAD) / r + 1e-6);
  const iz0 = Math.round((POP.z0 + PAD) / r), iz1 = Math.round((POP.z1 + PAD) / r), nz = iz1 - iz0, ids = new Map(), low = (ix, iz) => { let q = GY - 1; while (q > 0 && !reg[I(ix, q, iz)]) q--; return q; };
  // runde Ecken: vorn und außen
  const lid = (c, k) => c > POP.c0 && c < POP.c1 && k > 0 && k < nz - 1 && !((c === POP.c0 + 1 || c === POP.c1 - 1) && k === nz - 2);
  let yh = 0; const dig = [];
  for (let iz = iz0; iz < iz1; iz++) for (let ix = 0; ix < GX; ix++) { const c = col(X(ix)); if (c < POP.c0 || c > POP.c1) continue;
    let iy = GY - 1; while (iy > 0 && !g.get(ix, iy, iz)) iy--; if (iy < 4) continue;
    const k = iz - iz0, corner = (c === POP.c0 || c === POP.c1) && k === nz - 1; if (corner) continue;
    const id = bodyIds.has(g.get(ix, iy, iz)) ? g.get(ix, iy, iz) : upper; ids.set(ix + ',' + iz, id); if (!k) yh = Math.max(yh, (iy + 1) * r);
    const d = CLAMP(iy - Math.min(low(ix, iz + 1), low(ix, iz - 1), low(ix + 1, iz), low(ix - 1, iz)), 1, 2);
    if (lid(c, k)) for (let q = 0; q <= d; q++) skin.set(key(X(ix), (iy - q + 0.5) * r, Zp(iz)), id);
    dig.push([ix, iy, iz, lid(c, k) ? 4 : 0, d]);
  }
  for (const [ix, iy, iz, n, d] of dig) {
    if (!n) { const u = reg[I(ix, iy - 1, iz)]; if (u < 100 || u === 100 + upper) { g.set(ix, iy, iz, 0); g.set(ix, iy - 1, iz, C.PAINT2); walls(ix, iy, iz, C.PAINT2); } continue; }   // nicht in die Blinker darunter schneiden
                     // Spalt rundum: ein Voxel tief, fester Grund
    for (let q = 0; q <= n && iy - q > 2; q++) if (q <= d || [[0, 1], [0, 2], [1, 0], [-1, 0]].every(([a, c]) => reg[I(ix + a, iy - q, iz + c)])) g.set(ix, iy - q, iz, q < n ? 0 : C.INTAKE); }
  // Kasten in ausgeklappter Stellung: Deckel waagrecht, Seiten in Wagenfarbe, vorn die Leuchte (Tuning-Teil, 32 Voxel/m)
  const nx = POP.c1 - POP.c0 - 1, zh = POP.z0;
  const leuchte = (i, j) => { const mid = (i === 2 || i === 3) && (j === 1 || j === 2);
    if (light === 'led') return j % 2 ? [C.INTAKE, 1] : [C.LED, 0];
    if (light === 'xenon') return mid ? [C.LED, 0] : [(i + j) % 2 ? C.CHROME : C.LAMPL, 1];
    return mid ? [C.LED, 0] : [i % 2 ? C.LAMPL : C.LENSG, 1]; };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const [id, d] = leuchte(i, j); for (let k = d; k < 2; k++) pop.lamp.set((i - 3) + ',' + j + ',' + (1 - k), id); }
  pop.lampX = (POP.c0 + POP.c1 + 1) / 2 * r; pop.lampY = yh - 4 * r; pop.lampZ = zh + (nz - 2) * r - 2 / 32 - 0.012;
  for (const s of [1, -1]) for (let i = 0; i < nx; i++) for (let c = 1; c < nz - 1; c++) {
    const x = s * (POP.c0 + 1.5 + i) * r, z = zh + (c + 0.5) * r, id = ids.get(Math.floor(x / r + GX / 2 + 1e-6) + ',' + (iz0 + c)) || upper, side = i === 0 || i === nx - 1, k = nz - 3 - c;
    const set = (q, v) => unit.set(key(x, yh - (q + 0.5) * r, z), v);
    set(0, id); if (k < 0) continue;
    for (let q = 1; q < 5; q++) if (side) set(q, id); else if (k === 2 || (k < 2 && q === 4)) set(q, C.HOUSING);
  }
  pop.yh = yh; pop.zh = zh; pop.ang = POP.ang;
}

export const RX7_FORM = { cabin, details, wing, mirror, grooves };
