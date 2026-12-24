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
