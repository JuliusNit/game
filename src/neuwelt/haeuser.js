// Platzhalter-Häuser für die neue Welt (Julius, 2026-12-11): keine Voxel-Häuser, sondern glatte grüne
// Blöcke, die sich genau der Form des Baublocks anpassen (Eckhäuser eckig, an schrägen Straßen auch
// dreieckig). Farbe nach Höhe: dunkelgrün hoch, mittelgrün mittel, hellgrün klein.
// Zonen: Mitte hoch, außen mittel/niedrig, neben dem Highway niedrig, auf dem Land Höfe mit Scheune und Windmühle.
//
// Ablauf: Abstandsfeld zur Straßenkante (je Zelle 1 m) → Baublöcke (zusammenhängende Flächen) →
// Konturen per Marching Squares → Saatpunkte entlang der Blockkante (Ecken bekommen eigene) →
// jedes Haus = Voronoi-Zelle ∩ Randstreifen, Umriss wieder per Marching Squares (gerade Trennwände,
// Straßenseite folgt der Straße) → Prisma mit flachem Dach.
import * as THREE from 'three';
import * as L from './layout.js';
import { B } from '../blocks.js';

const N = L.SIZE, G = L.G;
export const HCOL = { high: 0x1f5a2c, mid: 0x3f9b4a, low: 0x9edc8e };
const colOf = (h) => (h >= 26 ? HCOL.high : h >= 11 ? HCOL.mid : HCOL.low);
const CENTER = [540, 600];
// Zonen: Tiefe des Randstreifens D, Grundstücksbreite W, Abstand zur Gehwegkante, Lücke zwischen Häusern
const ZONE = {
  high: { D: 20, W: 26, set: 0.4, gap: 0.3 },
  mid: { D: 14, W: 16, set: 0.4, gap: 0.3 },
  low: { D: 11, W: 13, set: 3, gap: 3.5 },
};
const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ru = (a, b, r) => Math.max(r, Math.min(a, b)) - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0));

// zweiseitige Abstands-Relaxation (Chamfer 1 / √2), nur nach unten
function chamfer(d, w, h) {
  const s = Math.SQRT2;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const c = x + w * z; let v = d[c];
    if (x) v = Math.min(v, d[c - 1] + 1);
    if (z) { v = Math.min(v, d[c - w] + 1); if (x) v = Math.min(v, d[c - w - 1] + s); if (x < w - 1) v = Math.min(v, d[c - w + 1] + s); }
    d[c] = v;
  }
  for (let z = h - 1; z >= 0; z--) for (let x = w - 1; x >= 0; x--) {
    const c = x + w * z; let v = d[c];
    if (x < w - 1) v = Math.min(v, d[c + 1] + 1);
    if (z < h - 1) { v = Math.min(v, d[c + w] + 1); if (x < w - 1) v = Math.min(v, d[c + w + 1] + s); if (x) v = Math.min(v, d[c + w - 1] + s); }
    d[c] = v;
  }
}

// Marching Squares: val[w*h] am Gitter (i, j) = Welt (ox+i+0.5, oz+j+0.5); Rand muss ≤ 0 sein. Liefert Schleifen [[x,z]…].
function march(val, w, h, ox, oz) {
  const pts = new Map(), segs = [];
  const P = (id) => {
    let p = pts.get(id); if (p) return id;
    const k = id >> 1, i = k % w, j = (k / w) | 0;
    const a = val[k], b = id & 1 ? val[k + w] : val[k + 1], t = a / (a - b);
    p = id & 1 ? [ox + i + 0.5, oz + j + 0.5 + t] : [ox + i + 0.5 + t, oz + j + 0.5];
    pts.set(id, p); return id;
  };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const k = i + w * j, a = val[k], b = val[k + 1], c = val[k + 1 + w], d = val[k + w];
    const cs = (a > 0) | ((b > 0) << 1) | ((c > 0) << 2) | ((d > 0) << 3);
    if (cs === 0 || cs === 15) continue;
    const e0 = 2 * k, e1 = 2 * (k + 1) + 1, e2 = 2 * (k + w), e3 = 2 * k + 1;
    const ctr = a + b + c + d > 0;
    const S = (p, q) => segs.push([P(p), P(q)]);
    switch (cs) {
      case 1: case 14: S(e3, e0); break;
      case 2: case 13: S(e0, e1); break;
      case 3: case 12: S(e3, e1); break;
      case 4: case 11: S(e1, e2); break;
      case 6: case 9: S(e0, e2); break;
      case 7: case 8: S(e3, e2); break;
      case 5: if (ctr) { S(e0, e1); S(e2, e3); } else { S(e3, e0); S(e1, e2); } break;
      case 10: if (ctr) { S(e3, e0); S(e1, e2); } else { S(e0, e1); S(e2, e3); } break;
    }
  }
  const adj = new Map();
  segs.forEach((s, n) => { for (const e of s) { const l = adj.get(e); if (l) l.push(n); else adj.set(e, [n]); } });
  const used = new Uint8Array(segs.length), loops = [];
  for (let s0 = 0; s0 < segs.length; s0++) {
    if (used[s0]) continue;
    const loop = []; let s = s0, from = segs[s0][0];
    while (!used[s]) {
      used[s] = 1; loop.push(pts.get(from));
      const to = segs[s][0] === from ? segs[s][1] : segs[s][0];
      from = to; const nx = adj.get(to).find((q) => !used[q]);
      if (nx == null) break; s = nx;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return a / 2; };
function inside(p, x, z) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}
// Douglas-Peucker für geschlossene Schleifen (gerade Kanten aus vielen Punkten → wenige Ecken)
function simplify(p, eps) {
  if (p.length < 5) return p;
  let far = 0, fd = 0;
  for (let i = 1; i < p.length; i++) { const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const keep = new Uint8Array(p.length); keep[0] = keep[far] = 1;
  const rec = (a, b) => {
    const A = p[a], Bp = p[b % p.length], dx = Bp[0] - A[0], dz = Bp[1] - A[1], l = Math.hypot(dx, dz) || 1e-9;
    let m = -1, md = eps;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - A[0]) * dz - (p[i][1] - A[1]) * dx) / l; if (d > md) { md = d; m = i; } }
    if (m >= 0) { keep[m] = 1; rec(a, m); rec(m, b); }
  };
  rec(0, far); rec(far, p.length);
  return p.filter((_, i) => keep[i]);
}

// Geometrie-Puffer je Kachel
class GBuf {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.c = new THREE.Color(); }
  tri(a, b, c, n, col) {
    // Umlaufsinn passend zur Normale (Vorderseite)
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) { const t = b; b = c; c = t; }
    this.c.setHex(col); for (const v of [a, b, c]) { this.pos.push(v[0], v[1], v[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(this.c.r, this.c.g, this.c.b); } }
  // Prisma aus Grundriss (Außenring + Löcher) von y0 bis y1, optional Satteldach (ridge: Richtung [dx,dz], Höhe)
  prism(outer, holes, y0, y1, col) {
    const roofC = new THREE.Color(col).multiplyScalar(1.12).getHex(), wallC = col;
    for (const ring of [outer, ...holes]) {
      // Außenseite: beim Außenring nach außen, beim Loch ins Loch hinein
      let sg = 1;
      {
        const a = ring[0], b = ring[1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        const inn = inside(ring, (a[0] + b[0]) / 2 + dz / l * 0.02, (a[1] + b[1]) / 2 - dx / l * 0.02);
        if ((ring === outer) === inn) sg = -1;
      }
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 1e-4) continue;
        const n = [sg * dz / l, 0, -sg * dx / l];
        const A0 = [a[0], y0, a[1]], B0 = [b[0], y0, b[1]], A1 = [a[0], y1, a[1]], B1 = [b[0], y1, b[1]];
        this.tri(A0, B0, B1, n, wallC); this.tri(A0, B1, A1, n, wallC);
      }
    }
    const v2 = (r) => r.map((p) => new THREE.Vector2(p[0], p[1]));
    const all = [outer, ...holes].flat();
    for (const t of THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2))) {
      const [a, b, c] = t.map((k) => all[k]);
      this.tri([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [0, 1, 0], roofC);
    }
  }
  // gedrehter Quader (Mitte x,z; Länge entlang t, Breite quer)
  box(x, z, t, len, wid, y0, y1, col) {
    const [tx, tz] = t, nx = -tz, nz = tx, a = len / 2, b = wid / 2;
    const ring = [[x - tx * a - nx * b, z - tz * a - nz * b], [x + tx * a - nx * b, z + tz * a - nz * b], [x + tx * a + nx * b, z + tz * a + nz * b], [x - tx * a + nx * b, z - tz * a + nz * b]];
    if (area(ring) > 0) ring.reverse();
    this.prism(ring, [], y0, y1, col);
  }
  // Satteldach über einem Quader: Giebel quer zu t
  gable(x, z, t, len, wid, y0, ridge, col) {
    const [tx, tz] = t, nx = -tz, nz = tx, a = len / 2, b = wid / 2, c = new THREE.Color(col).multiplyScalar(1.12).getHex();
    const P = (s, q, y) => [x + tx * s + nx * q, y, z + tz * s + nz * q];
    const ctr = [x, y0 + ridge / 3, z];
    const f = (p, q, r) => {
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((k) => k / l);
      if ((p[0] - ctr[0]) * n[0] + (p[1] - ctr[1]) * n[1] + (p[2] - ctr[2]) * n[2] < 0) n = n.map((k) => -k);
      this.tri(p, q, r, n, c);
    };
    const yr = y0 + ridge;
    f(P(-a, -b, y0), P(a, -b, y0), P(a, 0, yr)); f(P(-a, -b, y0), P(a, 0, yr), P(-a, 0, yr));
    f(P(-a, b, y0), P(a, 0, yr), P(a, b, y0)); f(P(-a, b, y0), P(-a, 0, yr), P(a, 0, yr));
    f(P(-a, -b, y0), P(-a, 0, yr), P(-a, b, y0)); f(P(a, -b, y0), P(a, b, y0), P(a, 0, yr));
  }
}

export function buildHouses(W) {
  const t0 = performance.now(), NN = N * N;
  // 1) Abstand zur Straßen-Außenkante (Gehweg), die zwei nächsten Straßen getrennt (für runde Ecken)
  const dA = new Float32Array(NN).fill(99), dB = new Float32Array(NN).fill(99), iA = new Int16Array(NN).fill(-1);
  const dH = new Float32Array(NN).fill(999);   // Abstand zum Highway / zu Rampen (Zonen)
  const MAXD = 44;
  for (const R of W.roads) {
    const hw = R.spec.cls === 'highway' || R.spec.cls === 'ramp';
    const Wd = R.half + R.walk + (R.type && R.spec.cls !== 'ring' ? 0 : 0);
    for (let i = 0; i < R.n; i++) {
      if (R.type[i] === -1) continue;
      const elev = R.type[i] === 1 && !R.flat?.[i];
      const Wi = Wd + (elev ? 2 : 0), nx = -R.tz[i], nz = R.tx[i], lim = Wi + MAXD;
      for (let off = -lim; off <= lim; off += 0.5) {
        const x = Math.floor(R.x[i] + nx * off), z = Math.floor(R.z[i] + nz * off);
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z, d = Math.abs(off) - Wi;
        if (hw && Math.abs(off) < dH[c]) dH[c] = Math.abs(off);
        if (iA[c] === R.idx) { if (d < dA[c]) dA[c] = d; }
        else if (d < dA[c]) { dB[c] = dA[c]; dA[c] = d; iA[c] = R.idx; }
        else if (d < dB[c]) dB[c] = d;
      }
    }
  }
  chamfer(dA, N, N); chamfer(dH, N, N);
  // 2) nicht bebaubar: Wasser, Hafengelände (Container), Kai, Strand, unter Brücken/Hochstraßen, Böschungen, Kreisel-Inseln, Kartenrand
  const bad = new Float32Array(NN);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const c = x + N * z;
    let b = W.wat[c] || W.quay[c] || W.surf[c] === B.SAND || W.dyLo[c] < 1e8 || W.foot[c] || W.th[c] < G - 1.2 || L.inHarbor(x + 0.5, z + 0.5) || x < 3 || z < 3 || x > N - 4 || z > N - 4;
    if (!b && x > 0 && z > 0 && x < N - 1 && z < N - 1) b = Math.abs(W.th[c + 1] - W.th[c - 1]) + Math.abs(W.th[c + N] - W.th[c - N]) > 1.4;
    bad[c] = b ? 0 : 999;
  }
  for (const k of L.RINGS) for (let z = Math.floor(k.z - k.r); z <= k.z + k.r; z++) for (let x = Math.floor(k.x - k.r); x <= k.x + k.r; x++) if (Math.hypot(x + 0.5 - k.x, z + 0.5 - k.z) < k.r) bad[x + N * z] = 0;
  chamfer(bad, N, N);
  // Feld F: > 0 bebaubar; Ecken an Kreuzungen rund (Radius 4)
  const F = new Float32Array(NN);
  for (let c = 0; c < NN; c++) {
    const r = dA[c] < 0 ? dA[c] : ru(dA[c], dB[c], 4);
    F[c] = Math.min(r, bad[c] - 0.7, dH[c] < 30 ? dH[c] - 30 : 99);   // Highway/Rampen: 30 m frei (Anschlussstellen)
  }
  // 3) Baublöcke = zusammenhängende Flächen F > 0
  const lab = new Int32Array(NN).fill(-1), blocks = [], stack = [];
  for (let s = 0; s < NN; s++) {
    if (lab[s] >= 0 || F[s] <= 0) continue;
    const id = blocks.length, bl = { id, x0: N, z0: N, x1: 0, z1: 0, n: 0, sx: 0, sz: 0, maxF: 0, farm: 0, hw: 999 };
    lab[s] = id; stack.push(s);
    while (stack.length) {
      const c = stack.pop(), x = c % N, z = (c / N) | 0;
      bl.n++; bl.sx += x; bl.sz += z; bl.maxF = Math.max(bl.maxF, F[c]); bl.hw = Math.min(bl.hw, dH[c]);
      if (L.inFarm(x, z)) bl.farm++;
      if (x < bl.x0) bl.x0 = x; if (x > bl.x1) bl.x1 = x; if (z < bl.z0) bl.z0 = z; if (z > bl.z1) bl.z1 = z;
      for (const n of [c - 1, c + 1, c - N, c + N]) if (n >= 0 && n < NN && lab[n] < 0 && F[n] > 0) { lab[n] = id; stack.push(n); }
    }
    blocks.push(bl);
  }
  // Kacheln à 128 m (Sichtbarkeit)
  const T = 128, NT = N / T, tiles = new Map();
  const buf = (x, z) => { const k = Math.max(0, Math.min(NT - 1, Math.floor(x / T))) + NT * Math.max(0, Math.min(NT - 1, Math.floor(z / T))); let b = tiles.get(k); if (!b) tiles.set(k, (b = new GBuf())); return b; };
  const mask = new Uint8Array(NN);   // für die Minikarte: 1 klein, 2 mittel, 3 hoch
  const markMask = (cells, h) => { const v = h >= 26 ? 3 : h >= 11 ? 2 : 1; for (const c of cells) mask[c] = v; };
  const stats = { blocks: 0, houses: 0, high: 0, mid: 0, low: 0, farms: 0 };
  const thAt = (x, z) => W.th[W.c(x, z)];

  // Feld-Ausschnitt eines Blocks (Rand 2 Zellen, außen negativ)
  const window = (bl) => {
    const ox = bl.x0 - 2, oz = bl.z0 - 2, w = bl.x1 - bl.x0 + 5, h = bl.z1 - bl.z0 + 5;
    return { ox, oz, w, h };
  };
  const grad = (x, z) => {
    const c = W.c(x, z);
    const gx = F[Math.min(NN - 1, c + 1)] - F[Math.max(0, c - 1)], gz = F[Math.min(NN - 1, c + N)] - F[Math.max(0, c - N)], l = Math.hypot(gx, gz) || 1;
    return [gx / l, gz / l];
  };

  for (const bl of blocks) {
    if (bl.n < 80) continue;
    const { ox, oz, w, h } = window(bl);
    const fv = new Float32Array(w * h).fill(-1);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = ox + i, z = oz + j; if (x < 0 || z < 0 || x >= N || z >= N) continue;
      const c = x + N * z; if (lab[c] === bl.id) fv[i + w * j] = F[c];
      else if (i > 0 && j > 0 && i < w - 1 && j < h - 1) fv[i + w * j] = Math.min(-0.01, F[c]);
    }
    const loops = march(fv, w, h, ox, oz).filter((l) => Math.abs(area(l)) > 20);
    if (!loops.length) continue;
    const cx = bl.sx / bl.n, cz = bl.sz / bl.n;
    if (bl.farm > bl.n * 0.5) { farm(bl, loops); continue; }
    stats.blocks++;
    // Zone
    const r = Math.hypot(cx - CENTER[0], cz - CENTER[1]) + (hsh(bl.id, 3) - 0.5) * 90;
    let zone = r < 210 ? 'high' : r < 430 ? 'mid' : 'low';
    if (bl.hw < 70) zone = 'low';                         // neben der Autobahn niedrig
    else if (bl.hw < 140 && zone === 'high') zone = 'mid';
    const Z = ZONE[zone], full = bl.maxF < Z.D * 1.35;
    // Saatpunkte entlang der Kontur: Ecken zuerst, dazwischen gleichmäßig
    const seeds = [];
    for (const lp0 of loops) {
      // auf 1 m nachabtasten
      const lp = [];
      for (let i = 0; i < lp0.length; i++) {
        const a = lp0[i], b = lp0[(i + 1) % lp0.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l));
        for (let s = 0; s < k; s++) lp.push([a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k]);
      }
      const n = lp.length, K = 4, ang = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const p = lp[(i - K + n) % n], q = lp[i], s = lp[(i + K) % n];
        const a1 = Math.atan2(q[1] - p[1], q[0] - p[0]), a2 = Math.atan2(s[1] - q[1], s[0] - q[0]);
        let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; ang[i] = Math.abs(d);
      }
      const corners = [];
      for (let i = 0; i < n; i++) if (ang[i] > 0.6 && ang[i] >= ang[(i + 1) % n] && ang[i] > ang[(i - 1 + n) % n] && !corners.some((k) => Math.min(Math.abs(k - i), n - Math.abs(k - i)) < 6)) corners.push(i);
      const inward = (p, dist) => { const g = grad(p[0], p[1]); return [p[0] + g[0] * dist, p[1] + g[1] * dist]; };
      const dIn = full ? Math.min(Z.D, bl.maxF) * 0.5 : Z.D * 0.5;
      const marks = corners.length ? corners : [0];
      for (const ci of corners) {
        // Ecksaat auf der Winkelhalbierenden (dIn·√2 nach innen)
        const p = lp[(ci - K + n) % n], q = lp[ci], s = lp[(ci + K) % n];
        let bx = (p[0] - q[0]) / K + (s[0] - q[0]) / K, bz = (p[1] - q[1]) / K + (s[1] - q[1]) / K; const bl2 = Math.hypot(bx, bz) || 1;
        const g = grad(q[0], q[1]); if (bx * g[0] + bz * g[1] < 0) { bx = -bx; bz = -bz; }
        const dd = dIn * Math.min(1.6, 1 / Math.max(0.35, Math.sin(Math.max(0.3, Math.PI - ang[ci]) / 2)));
        seeds.push([q[0] + bx / bl2 * dd, q[1] + bz / bl2 * dd]);
      }
      for (let m = 0; m < marks.length; m++) {
        const a = marks[m], b = m + 1 < marks.length ? marks[m + 1] : marks[0] + n, Ls = b - a;
        const wl = Z.W * (0.8 + hsh(bl.id, a, 5) * 0.4);
        const k = corners.length ? Math.max(0, Math.round(Ls / wl) - 1) : Math.max(1, Math.round(Ls / wl));
        for (let j = 1; j <= k; j++) {
          const s = a + (corners.length ? j * Ls / (k + 1) : (j - 0.5) * Ls / k) + (hsh(bl.id, a, j) - 0.5) * wl * 0.3;
          seeds.push(inward(lp[Math.round(s) % n], dIn));
        }
      }
    }
    if (!seeds.length) continue;
    // Nachbarn je Saat
    const S = seeds.length, nb = seeds.map((p, i) => {
      const l = [];
      for (let j = 0; j < S; j++) if (j !== i && Math.hypot(seeds[j][0] - p[0], seeds[j][1] - p[1]) < Z.W * 3 + Z.D) l.push(j);
      return l;
    });
    // Zellen zuordnen
    const own = new Int32Array(w * h).fill(-1), cells = seeds.map(() => []), bb = seeds.map(() => [1e9, 1e9, -1e9, -1e9]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (fv[i + w * j] <= 0) continue;
      const x = ox + i + 0.5, z = oz + j + 0.5;
      if (!full && F[(ox + i) + N * (oz + j)] > Z.D) continue;
      let bi = 0, bd = 1e18;
      for (let s = 0; s < S; s++) { const d = (seeds[s][0] - x) ** 2 + (seeds[s][1] - z) ** 2; if (d < bd) { bd = d; bi = s; } }
      own[i + w * j] = bi; cells[bi].push((ox + i) + N * (oz + j));
      const b = bb[bi]; if (i < b[0]) b[0] = i; if (j < b[1]) b[1] = j; if (i > b[2]) b[2] = i; if (j > b[3]) b[3] = j;
    }
    for (let s = 0; s < S; s++) {
      if (cells[s].length < 25) continue;
      const [i0, j0, i1, j1] = bb[s], ow = i1 - i0 + 5, oh = j1 - j0 + 5, oxs = ox + i0 - 2, ozs = oz + j0 - 2;
      const gv = new Float32Array(ow * oh).fill(-1), p = seeds[s];
      for (let j = 1; j < oh - 1; j++) for (let i = 1; i < ow - 1; i++) {
        const x = oxs + i, z = ozs + j; if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z;
        if (lab[c] !== bl.id) { gv[i + ow * j] = Math.min(-0.01, F[c] - Z.set); continue; }
        const px = x + 0.5, pz = z + 0.5;
        let g = F[c] - Z.set;
        if (!full) g = Math.min(g, Z.D - F[c]);
        const di = (p[0] - px) ** 2 + (p[1] - pz) ** 2;
        for (const q of nb[s]) {
          const Q = seeds[q], L2 = Math.hypot(Q[0] - p[0], Q[1] - p[1]) || 1e-6;
          g = Math.min(g, (((Q[0] - px) ** 2 + (Q[1] - pz) ** 2) - di) / (2 * L2) - Z.gap / 2);
        }
        gv[i + ow * j] = g;
      }
      const lps = march(gv, ow, oh, oxs, ozs).map((l) => simplify(l, 0.06)).filter((l) => l.length >= 3);
      if (!lps.length) continue;
      // Höhe
      const u = hsh(bl.id, s, 9), rr = Math.hypot(p[0] - CENTER[0], p[1] - CENTER[1]);
      let ht;
      if (zone === 'high') ht = 26 + Math.round((u * u * 46 + Math.max(0, 1 - rr / 210) * 20) / 3) * 3;
      else if (zone === 'mid') ht = 11 + Math.round(u * 4) * 3.2;
      else ht = 4 + Math.round(u * 2) * 2.5;
      if (zone === 'low' && bl.hw < 70) ht = Math.min(ht, 6.5);
      let y0 = 1e9, y1 = -1e9;
      for (const c of cells[s]) { const t = W.th[c]; if (t < y0) y0 = t; if (t > y1) y1 = t; }
      const B0 = y0 - 0.4, top = y1 + ht, col = colOf(ht), gb = buf(p[0], p[1]);
      // Außenringe und Löcher sortieren
      const outers = [], holes = [];
      for (const l of lps) {
        if (Math.abs(area(l)) < 6) continue;
        const depth = lps.filter((o) => o !== l && inside(o, l[0][0], l[0][1])).length;
        (depth % 2 ? holes : outers).push(l);
      }
      let any = false;
      for (const o of outers) {
        if (area(o) > 0) o.reverse();
        const hs = holes.filter((hl) => inside(o, hl[0][0], hl[0][1])).map((hl) => (area(hl) < 0 ? hl.reverse() : hl));
        gb.prism(o, hs, B0, top, col); any = true;
      }
      if (any) { stats.houses++; stats[ht >= 26 ? 'high' : ht >= 11 ? 'mid' : 'low']++; markMask(cells[s], ht); }
    }
  }

  // Bauernhöfe: Scheune, Wohnhaus, manchmal Windmühle – nahe der Straße, Abstand ~220 m
  function farm(bl, loops) {
    for (const lp of loops) {
      let acc = 110 + hsh(bl.id, 1) * 120;
      for (let i = 0; i < lp.length; i++) {
        const a = lp[i], b = lp[(i + 1) % lp.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        acc -= l; if (acc > 0) continue;
        acc = 200 + hsh(bl.id, i) * 120;
        const t = [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)], g = grad(a[0], a[1]);
        const at = (along, depth) => [a[0] + t[0] * along + g[0] * depth, a[1] + t[1] * along + g[1] * depth];
        const ok = (q, need) => { const c = W.c(q[0], q[1]); return lab[c] === bl.id && F[c] > need; };
        const barn = at(0, 16), house = at(20, 11), mill = at(-24, 14);
        if (!ok(barn, 9) || !ok(house, 6)) { acc = 20; continue; }
        const gb = buf(barn[0], barn[1]), k = hsh(bl.id, i, 2);
        const yb = thAt(barn[0], barn[1]) - 0.3;
        gb.box(barn[0], barn[1], t, 20, 12, yb, yb + 6, HCOL.low); gb.gable(barn[0], barn[1], t, 20, 12, yb + 6, 3.5, HCOL.low);
        const yh = thAt(house[0], house[1]) - 0.3;
        gb.box(house[0], house[1], t, 10, 8, yh, yh + 5, HCOL.low); gb.gable(house[0], house[1], t, 10, 8, yh + 5, 2.5, HCOL.low);
        for (const q of [barn, house]) { const c = W.c(q[0], q[1]); mask[c] = 1; }
        stats.farms++; stats.houses += 2; stats.low += 2;
        if (k < 0.6 && ok(mill, 6)) {
          // Windmühle: achteckiger Turm, Kappe, vier Flügel zur Straße hin
          const ym = thAt(mill[0], mill[1]) - 0.3, oct = [];
          for (let q = 0; q < 8; q++) { const an = -(q + 0.5) / 8 * Math.PI * 2; oct.push([mill[0] + Math.cos(an) * 3.6, mill[1] + Math.sin(an) * 3.6]); }
          if (area(oct) > 0) oct.reverse();
          gb.prism(oct, [], ym, ym + 13, HCOL.mid);
          gb.box(mill[0], mill[1], t, 6, 6, ym + 13, ym + 15, HCOL.mid);
          const hx = mill[0] - g[0] * 3.6, hz = mill[1] - g[1] * 3.6, hy = ym + 13.5, rot = hsh(bl.id, i, 7) * Math.PI;
          for (let q = 0; q < 4; q++) {
            const an = rot + q * Math.PI / 2, cx = Math.cos(an), cy = Math.sin(an);
            // Flügel: flacher Quader in der Ebene quer zur Blickrichtung g
            const mx = hx + t[0] * cx * 5.5, mz = hz + t[1] * cx * 5.5, my = hy + cy * 5.5;
            const P = (s, v) => [mx + t[0] * (cx * s - cy * v), my + (cy * s + cx * v), mz + t[1] * (cx * s - cy * v)];
            const n = [-g[0], 0, -g[1]], c1 = HCOL.mid;
            const A = P(-5, -0.9), Bq = P(5, -0.9), C = P(5, 0.9), D = P(-5, 0.9);
            const m = n.map((v) => -v); gb.tri(A, Bq, C, n, c1); gb.tri(A, C, D, n, c1); gb.tri(A, Bq, C, m, c1); gb.tri(A, C, D, m, c1);
          }
          mask[W.c(mill[0], mill[1])] = 2; stats.houses++; stats.mid++;
        }
      }
    }
  }

  // Meshes
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const group = new THREE.Group(); group.name = 'haeuser';
  for (const [, b] of tiles) {
    if (!b.pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; group.add(m);
  }
  stats.ms = Math.round(performance.now() - t0);
  return { group, mask, stats };
}
