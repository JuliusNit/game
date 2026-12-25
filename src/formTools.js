// Gemeinsame Werkzeuge für Autos mit eigener Form-Datei (supraForm.js, r34Form.js): echte Vertiefungen im
// Karosserie-Raster (24 Voxel/m), feine Einsätze, Leuchtentöpfe und Blechfugen in 48 Voxel/m.
export const CLAMP = (v, a, b) => (v < a ? a : v > b ? b : v);
export const F = 1 / 48;
const F48 = F;
export const DIG = { S: ['111', '100', '111', '001', '111'], U: ['101', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'], R: ['110', '101', '110', '101', '101'], A: ['010', '101', '111', '101', '101'], 3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'] };
export const inPoly = (P, z, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && z < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
export const segD = (P, z, y, closed) => { let m = 9; for (let i = closed ? 0 : 1; i < P.length; i++) { const [a, b] = P[(i + P.length - 1) % P.length], [d, e] = P[i]; const L2 = (d - a) ** 2 + (e - b) ** 2, t = CLAMP(((z - a) * (d - a) + (y - b) * (e - b)) / L2, 0, 1); m = Math.min(m, Math.hypot(z - a - t * (d - a), y - b - t * (e - b))); } return m; };

// K = Werkzeuge aus carModel (Raster reg, Farben C, pput = Feinvoxel 48/m)
export function formTools(K) {
  const F = K.F ?? F48;   // Kantenlänge der Einsätze (R34: 1/24, Tuningteile bleiben feiner)
  const { reg, I, X, Y, Zp, GX, GY, GZ, r, C, b, pput } = K;
  const solid = (v) => v === 1 || v >= 100;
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
  // Scheinwerfer: dunkles Gehäuse hinter Glas, darin runde Töpfe pots = [[x, y, Radius], …]. Gibt je Topf [x, y, R, z] zurück.
  const lampBox = (lampF, pots, glassGap = 0.05) => {
    const HP = pots.map(([x, y, R]) => { // Ebene jedes Topfs: knapp hinter dem Glas an seiner Oberkante
    let z = 9; for (let a = 0; a < 6.3; a += 0.4) { const q = surf(mapF, x + R * Math.cos(a) * 0.9, y + R * Math.sin(a) * 0.9); if (q < z) z = q; }
      return [x, y, R, z - glassGap];
    });
    const cells = [];
    for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < GX; ix++) { const ax = Math.abs(X(ix)); if (!lampF(ax, Y(iy))) continue; const f = front(ix, iy); if (f < 0) continue;
      let zp = 9; for (const h of HP) if (Math.abs(ax - h[0]) < h[2] + r / 2) zp = Math.min(zp, h[3]);   // Rückwand hinter allen Töpfen dieser Spalte
      cells.push([ix, iy, f, Math.min(f - 2, Math.floor((zp - 0.045 + K.PAD) / r) - 1)]); }
    const has = new Set(cells.map(([a, c]) => a + ',' + c));
    for (const [ix, iy, f, e] of cells) { for (let iz = f; iz > e; iz--) reg[I(ix, iy, iz)] = 0; reg[I(ix, iy, e)] = 100 + C.HOUSING; }
    for (const [ix, iy, f, e] of cells) { reg[I(ix, iy, f)] = 100 + C.LENS;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has.has(ix + a + ',' + (iy + c))) { const g = front(ix + a, iy + c); for (let iz = e; iz < Math.min(f, g); iz++) { const q = I(ix + a, iy + c, iz); if (!reg[q] || reg[q] === 1) reg[q] = 100 + C.HOUSING; } } }
    return HP;
  };
  return { front, back, cellX, cellY, mapF, mapB, NY, surf, sink, inlay, disc, smooth, pot, lampBox };
}

// Um die Ecke gezogene Leuchten (RX-7, E24). Zeilen und Spalten zählen in V (1/24 m), auch bei gröberen Detailstufen.
export function lampLayers({ reg, I, X, Y, Zp, GX, GY, GZ, C, upper }, V = 1 / 24) {
  const col = (x) => Math.floor(Math.abs(x) / V + 1e-6), J = (iy) => col(Y(iy)), body = (i) => reg[i] === 1;
  // Leuchte als eigenes Bauteil in der Karosserie: alle Karosserie-Voxel der Zone werden nach Schichten von außen sortiert
  // (auch um die Ecke) und ersetzt. fn(Schicht, Spalte, Zeile, z, x) → Farbe, 0 = Luft; Schicht 0 = Glas, bündig mit dem Blech.
  // Was an die Leuchte grenzt, bleibt Wagenfarbe (kein schwarzer Rand).
  return (j0, j1, zone, depth, fn) => {
    const all = new Map();
    for (let iy = 1; iy < GY - 1; iy++) { if (J(iy) < j0 || J(iy) > j1) continue;
      let cur = []; const seen = new Map();
      for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const i = I(ix, iy, iz); if (body(i) && zone(col(X(ix)), Zp(iz), J(iy)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => !reg[I(ix + a, iy, iz + c)])) { seen.set(i, 0); cur.push([ix, iz]); } }
      for (let l = 0; l < depth; l++) { const nx = [];
        for (const [ix, iz] of cur) { all.set(I(ix, iy, iz), [l, ix, iy, iz]); if (l + 1 < depth) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = I(ix + a, iy, iz + c); if (body(i) && !seen.has(i)) { seen.set(i, 1); nx.push([ix + a, iz + c]); } } }
        cur = nx; }
    }
    for (const [i, q] of all) if (!q[0] && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => all.get(I(q[1] + a, q[2], q[3] + c))?.[0] === 1)) q[0] = 1;   // zu dünnes Blech: kein Glas ohne Leuchtkörper
    for (const [i, [l, ix, iy, iz]] of all) { const id = fn(l, col(X(ix)), J(iy), Zp(iz)); reg[i] = id ? 100 + id : 0; }
    for (const [, [, ix, iy, iz]] of all) for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const i = I(ix + a, iy + c, iz + e); if (body(i)) reg[i] = 100 + upper; }
  };
}

// Werkzeuge für echte Rillen: die Karosserie-Voxel auf der Linie werden herausgenommen und in 48 Voxel/m bis auf einen
// 2 cm schmalen Spalt wieder gefüllt (in der Farbe, die dort lag – auch mit Folie). Läuft nach dem Färben auf dem Raster g.
export function grooveTools(K) {
  const F = K.F ?? F48;
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, inLid, pput, bodyIds, lidOpen } = K;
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
    done.add(key); g.set(ix, iy, iz, 0); if (!K.F || reg[I(jx, jy, jz)] === 1) g.set(jx, jy, jz, back);   // R34: Leuchten hinter der Fuge nicht überfärben
    for (const [x, y, z] of fill) pput(x, y, z, id);
  };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const HW = F * 0.56;
  // Fugen auf der Flanke: LINES = [[z, y], …], closedRight = geschlossenes Vieleck nur rechts (Tankdeckel)
  const sideLines = (LINES, TANK, yMax = 0.78) => {
  for (const s of [1, -1]) for (let iz = 0; iz < GZ; iz++) for (let iy = 1; Y(iy) < yMax; iy++) {
    const y = Y(iy), z = Zp(iz), near = (P, c) => segD(P, z, y, c) < r;
    const L = LINES.filter((P) => near(P)), T = s < 0 && near(TANK, true); if (!L.length && !T) continue;
    const ix = outer(iy, iz, s); if (ix < 0 || Math.abs(X(ix)) < 0.5) continue;
    groove(ix, iy, iz, [-s, 0, 0], (x, yy, zz) => L.some((P) => segD(P, zz, yy) < HW) || (T && segD(TANK, zz, yy, true) < HW));
  }
  };
  // Haube: Fuge rundum (nur wenn sie zu ist)
  const lidGroove = (kind = 'front') => {
  const lidAt = (x, z, k) => inLid(Math.abs(x), z, kind);
  if (!lidOpen) for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) {
    const x = X(ix), z = Zp(iz); if (lidAt(x, z) || !(lidAt(x + r, z) || lidAt(x - r, z) || lidAt(x, z + r) || lidAt(x, z - r))) continue;
    for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) {
      const cl = (a) => X(Math.floor(a / r + GX / 2 + 1e-6)), cz = (a) => Zp(Math.floor((a + PAD) / r + 1e-6));
      groove(ix, iy, iz, [0, -1, 0], (xx, yy, zz) => [[F, 0], [-F, 0], [0, F], [0, -F]].some(([a, c]) => lidAt(cl(xx + a), cz(zz + c)))); break; }
  }
  };
  const frontal = (y0, x1, s) => { const iy = Math.floor(y0 / r); for (let ix = 0; ix < GX; ix++) if (Math.abs(X(ix)) < x1) {
    let iz = s > 0 ? GZ - 1 : 0; while (iz > 0 && iz < GZ && !g.get(ix, iy, iz)) iz -= s; if (iz <= 0 && s > 0) continue;
    groove(ix, iy, iz, [0, 0, -s], (x, y) => y - iy * r < F); } };
  // Fugen auf Bug (s = 1) oder Heck (s = -1): LINES = [[ax, y], …]
  const faceLines = (LINES, s) => { for (let iy = 1; Y(iy) < 0.9; iy++) for (let ix = 0; ix < GX; ix++) {
    const ax = Math.abs(X(ix)), y = Y(iy), L = LINES.filter((P) => segD(P, ax, y) < r); if (!L.length) continue;
    let iz = s > 0 ? GZ - 1 : 0; while (iz > 0 && iz < GZ && !g.get(ix, iy, iz)) iz -= s; if (iz <= 0 && s > 0) continue; if (iz >= GZ) continue;
    groove(ix, iy, iz, [0, 0, -s], (x, yy) => L.some((P) => segD(P, Math.abs(x), yy) < HW)); } };
  // Wischer, 1 Feinvoxel über der Oberfläche
  const topY = (x, z) => { const ix = Math.floor(x / r + GX / 2), iz = Math.floor((z + PAD) / r); for (let iy = GY - 1; iy > 0; iy--) if (g.get(ix, iy, iz)) return (iy + 1) * r; return -1; };
  const arm = (xa, za, xb, zb) => { const n = Math.ceil(Math.hypot(xb - xa, zb - za) / F * 1.5); let py = null; for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n, z = za + (zb - za) * i / n, y = topY(x, z); if (y < 0) continue;
    for (let yy = Math.min(y, py ?? y); yy <= Math.max(y, py ?? y) + 1e-6; yy += F) pput(x, yy + F / 2, z, C.HEATER); py = y; } };
  return { N, HW, outer, groove, sideLines, lidGroove, faceLines, frontal, topY, arm };
}

// Blechfugen im Karosserie-Raster (ein Voxel breit und tief) für Autos ganz in 24 Voxel/m. skip(x, z) = Fläche ohne Haubenfuge (Klappscheinwerfer)
export function seamTools(K, skip = () => false) {
  const { g, reg, I, X, Zp, Y, GX, GY, GZ, PAD, r, C, b, bodyIds } = K;
  const zc = (z) => Zp(Math.floor((z + PAD) / r + 1e-6)), yc = (y) => Y(Math.floor(y / r + 1e-6)), done = new Set();
  // Durch eine Rille freigelegtes Inneres (schwarz) bekommt die Farbe des Fugengrunds, sonst sieht jede Stufe wie ein Loch aus
  const walls = (ix, iy, iz, id) => { for (const [a, c, e] of [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = [ix + a, iy + c, iz + e], v = g.get(...n); if (reg[I(...n)] === 1 && (v === C.TRIM || v === C.INTERIOR)) g.set(...n, id); } };
  const groove = (ix, iy, iz, d, back = C.GAP, force) => { const k = I(ix, iy, iz); if (done.has(k) || reg[k] !== 1 || !bodyIds.has(g.get(ix, iy, iz))) return;
    const j = [ix + d[0], iy + d[1], iz + d[2]], b = g.get(...j); if ((!b && !force) || b === C.GLASS || done.has(I(...j))) return;   // force: über dem Radhaus ist das Blech nur eine Lage dick, der Fugengrund kommt neu dazu
    done.add(k); g.set(ix, iy, iz, 0); g.set(...j, back); walls(ix, iy, iz, back); };
  const outer = (iy, iz, s) => { for (let ix = s > 0 ? GX - 1 : 0; ix !== GX / 2; ix -= s) if (g.get(ix, iy, iz)) return ix; return -1; };
  const topOf = (ix, iz) => { for (let iy = GY - 1; iy > 1; iy--) if (g.get(ix, iy, iz)) return iy; return -1; };
  const rim = (lid, z0, z1) => { for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz); if (z < z0 || z > z1 || lid(x, z) || (z1 < b.L - 0.08 && skip(x, z)) || !(lid(x + r, z) || lid(x - r, z) || lid(x, z + r) || lid(x, z - r))) continue;
    const iy = topOf(ix, iz); if (iy > 0) groove(ix, iy, iz, [0, -1, 0], C.PAINT2, true); } };   // Fugengrund in dunklerer Wagenfarbe: Rille, kein schwarzes Loch
  const arm = (xa, za, xb, zb) => { for (let i = 0; i <= 40; i++) { const ix = Math.floor((xa + (xb - xa) * i / 40) / r + GX / 2), iz = Math.floor((za + (zb - za) * i / 40 + PAD) / r), iy = topOf(ix, iz); if (iy > 0 && g.get(ix, iy, iz) === C.GLASS) g.set(ix, iy, iz, C.HEATER); } };
  return { zc, yc, groove, walls, outer, topOf, rim, arm };
}

// Leuchte im Klappscheinwerfer: 6 × 4 Voxel, je Licht-Tuning anders → [Farbe, Tiefe]
const leuchte6 = (C) => (i, j, light) => { const mid = (i === 2 || i === 3) && (j === 1 || j === 2);
  if (light === 'led') return j % 2 ? [C.INTAKE, 1] : [C.LED, 0];
  if (light === 'xenon') return mid ? [C.LED, 0] : [(i + j) % 2 ? C.CHROME : C.LAMPL, 1];
  return mid ? [C.LED, 0] : [i % 2 ? C.LAMPL : C.LENSG, 1]; };

// Klappscheinwerfer (RX-7, MX-5): Deckel aus der Karosserie gelöst, Schacht darunter, Kasten mit Leuchte in ausgeklappter Stellung.
// POP = { c0, c1 (Spalten), z0, z1, ang }; H = Höhe des Kastens in Voxeln, rise = Voxel, um die der Deckel nach vorn ansteigt, NX × NY = Leuchte in 1/32 m, sideId = Farbe der Seiten
export function popLids(K, POP, walls, { H = 5, rise = 0, NX = 6, NY = 4, leuchte = leuchte6(K.C), sideId } = {}) {
  const { g, reg, I, X, Zp, GX, GY, PAD, r, C, bodyIds, pop, light, upper } = K, col = (x) => Math.floor(Math.abs(x) * 24 + 1e-6);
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
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const q = leuchte(i, j, light); if (!q) continue; const [id, d] = q; for (let k = d; k < 2; k++) pop.lamp.set((i - Math.floor(NX / 2)) + ',' + j + ',' + (1 - k), id); }
  pop.lampDx = NX % 2 ? -1 / 64 : 0; pop.lampX = (POP.c0 + POP.c1 + 1) / 2 * r; pop.lampY = yh - (H - 1 - rise) * r; pop.lampZ = zh + (nz - 2) * r - 2 / 32 - 0.012;
  for (const s of [1, -1]) for (let i = 0; i < nx; i++) for (let c = 1; c < nz - 1; c++) {
    const x = s * (POP.c0 + 1.5 + i) * r, z = zh + (c + 0.5) * r, id = ids.get(Math.floor(x / r + GX / 2 + 1e-6) + ',' + (iz0 + c)) || upper, side = i === 0 || i === nx - 1, k = nz - 3 - c;
    const u = Math.round(rise * c / (nz - 2)), set = (q, v) => unit.set(key(x, yh + (u - q - 0.5) * r, z), v);
    set(0, id); if (rise) set(1, side ? sideId ?? id : C.HOUSING); if (k < 0) continue;
    for (let q = 1; q < H + u - rise; q++) if (side) set(q, sideId ?? id); else if (k === 2 || (k < 2 && q === H + u - rise - 1)) set(q, C.HOUSING);
  }
  pop.yh = yh; pop.zh = zh; pop.ang = POP.ang;
}

// Einlass: fn(Spalte, Zeile, x) → [Farbe der Rückwand (0 = Wagenfarbe), Tiefe in Voxeln]; Kante in Wagenfarbe, innen dunkel. T = formTools(K)
export function pocketTool({ reg, I, X, Y, C }, { mapF, sink }, V = 1 / 24) {
  const col = (x) => Math.floor(Math.abs(x) / V + 1e-6);
  return (M, fn, wall = C.INTAKE) => { const s = M === mapF ? -1 : 1;
    for (const [ix, iy, f, n] of sink(M, (ax, y) => (fn(col(ax), col(y), ax)?.[1] || 0) * V, C.INTAKE, false, wall)) { const q = fn(col(X(ix)), col(Y(iy)), X(ix)); reg[I(ix, iy, f + s * n)] = q[0] ? 100 + q[0] : 1; } };
}

// Kotflügel über dem Rad: Säulen, die zwischen Reifenfreigang und Schulterrundung ganz weggefallen sind, wieder schließen (mindestens Höhe yMin).
// Danach der Fugengrund der Haube (z0 … z1, über yLid): über den Radhäusern ist das Blech nur eine Lage dick, dort kommt eine zweite darunter.
export function closeSheet(K, yMin, z0, z1, yLid, V = 1 / 24) {
  const { reg, I, X, Y, Zp, GX, GY, GZ, r } = K, J = (iy) => Math.floor(Y(iy) / V + 1e-6);
  const top = (ix, iz) => { let q = GY - 1; while (q > 0 && !reg[I(ix, q, iz)]) q--; return J(q) > 8 ? q : 0; };
  for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) if (!top(ix, iz)) { const n = [top(ix - 1, iz), top(ix + 1, iz), top(ix, iz - 1), top(ix, iz + 1)]; if (n.every(Boolean)) reg[I(ix, Math.max(Math.round(yMin / r - 0.5), Math.min(...n)), iz)] = 1; }
  const lid = (x, z) => K.inLid(Math.abs(x), z);
  for (let iz = 1; iz < GZ - 1; iz++) if (Zp(iz) > z0 && Zp(iz) < z1) for (let ix = 1; ix < GX - 1; ix++) { const x = X(ix), z = Zp(iz);
    if (lid(x, z) || ![-2, -1, 0, 1, 2].some((a) => [-2, -1, 0, 1, 2].some((c) => lid(x + a * r, z + c * r)))) continue;   // 2 Voxel breit, damit der Grund an der Karosserie hängt
    const q = top(ix, iz); for (const d of [1, 2]) if (q > 2 && !reg[I(ix, q - d, iz)] && Y(q - d) > yLid) reg[I(ix, q - d, iz)] = 1; }
}

// Von den Fugen angeschnittenes Innenblech, das man von oben oder außen sieht: Wagenfarbe statt schwarzer Flecken (nicht zwischen z0 und z1 = Kabine, nur über yMin)
export function innenblech(K, POP, { z0, z1, yMin }, V = 1 / 24) {
  const { g, reg, I, X, Y, Zp, GX, GY, GZ, C } = K, col = (x) => Math.floor(Math.abs(x) / V + 1e-6);
  const frei = (ix, iy, iz, a, c, e = 0) => { do { ix += a; iy += c; iz += e; if (ix < 0 || ix >= GX || iy >= GY || iz < 0 || iz >= GZ) return true; } while (!g.get(ix, iy, iz)); return false; };
  const schacht = (ix, iz) => { const c = col(X(ix)), z = Zp(iz); return c > POP.c0 && c < POP.c1 && z > POP.z0 + V && z < POP.z1 - V; };
  const rille = (ix, iy, iz) => !schacht(ix, iz) && [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, d]) => reg[I(ix + a, iy + c, iz + d)] === 1 && !g.get(ix + a, iy + c, iz + d) && !schacht(ix + a, iz + d));   // Wände der Fugen
  const sicht = (ix, iy, iz) => !g.get(ix, iy, iz) && !schacht(ix, iz) && (frei(ix, iy, iz, 0, 1) || frei(ix, iy, iz, X(ix) > 0 ? 1 : -1, 0) || frei(ix, iy, iz, 0, 0, 1) || frei(ix, iy, iz, 0, 0, -1));   // Luft, in die man von außen hineinsieht
  for (let iz = 1; iz < GZ - 1; iz++) { const z = Zp(iz); if (z > z0 && z < z1) continue; for (let iy = 0; iy < GY; iy++) if (Y(iy) > yMin) for (let ix = 0; ix < GX; ix++) { const v = g.get(ix, iy, iz);
    if (reg[I(ix, iy, iz)] === 1 && (v === C.TRIM || v === C.INTERIOR) && (rille(ix, iy, iz) || [[0, 1, 0], [X(ix) > 0 ? 1 : -1, 0, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, d]) => sicht(ix + a, iy + c, iz + d)))) g.set(ix, iy, iz, C.PAINT2); } }
}
