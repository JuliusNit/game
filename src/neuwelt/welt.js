// Neue Welt (1280 × 1280 m) aus layout.js: Gelände, Meer, Hafenbecken, Fluss, Straßen mit Brücken,
// Tunnel und Galerie, Highway auf Stelzen mit Anschlüssen, Bahn-Viadukt. Noch ohne Häuser und Deko.
// Aufbau: einmal globale 2D-Raster (Höhe, Wasser, Straßenflächen), dann jede 32-m-Kachel erst bei
// Bedarf als Voxel (Gelände, Brücken, Tunnelwände) plus glatte Straßenbänder (Streaming).
import * as THREE from 'three';
import { hash3, meshVoxels, geometriesToGroup, MATERIALS } from '../voxel.js';
import { B, PALETTE } from '../blocks.js';
import * as L from './layout.js';

const { SIZE: N, H, G, WATER_Y, HWY, RAIL_EL } = L;
export const CH = 32;
const NC = N / CH;
const STEP = 0.5;
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function coastX(z) {
  const C = L.COAST;
  for (let i = 1; i < C.length; i++) if (z <= C[i][0]) return lerp(C[i - 1][1], C[i][1], (z - C[i - 1][0]) / (C[i][0] - C[i - 1][0]));
  return C[C.length - 1][1];
}
// Abstand zur Fluss-Mittellinie und halbe Breite dort
function polyDist(P, x, z) {
  let best = 1e18, bh = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1];
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = (x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2;
    if (d < best) { best = d; bh = a[2] + (b[2] - a[2]) * t; }
  }
  return [Math.sqrt(best), bh];
}
// Kanal-V: Wasser in der Mitte, natürliche Böschung bis aufs Stadtniveau
function channel(d, half) {
  if (d < half) return { h: Math.max(1, WATER_Y - 1 - 6 * (1 - (d / half) ** 2)), water: true };
  if (d < half + L.BANK) return { h: WATER_Y + (G - WATER_Y) * smooth(half, half + L.BANK, d), water: false };
  return null;
}

// ---------- Pfade: Ecken runden, gleichmäßig abtasten ----------
function fillet(pts, rad, closed) {
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1], P = pts[i], C = pts[i + 1];
    const r = Array.isArray(rad) ? rad[i] || 0 : rad || 0;
    const l1 = Math.hypot(P[0] - A[0], P[1] - A[1]), l2 = Math.hypot(C[0] - P[0], C[1] - P[1]);
    const u1 = [(P[0] - A[0]) / l1, (P[1] - A[1]) / l1], u2 = [(C[0] - P[0]) / l2, (C[1] - P[1]) / l2];
    const th = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
    if (r <= 0 || th < 0.01) { out.push(P.slice()); continue; }
    let t = Math.min(r * Math.tan(th / 2), 0.45 * l1, 0.45 * l2);
    const re = t / Math.tan(th / 2), cr = u1[0] * u2[1] - u1[1] * u2[0], sg = cr > 0 ? 1 : -1;
    const T1 = [P[0] - u1[0] * t, P[1] - u1[1] * t];
    const c = [T1[0] - u1[1] * re * sg, T1[1] + u1[0] * re * sg];
    const a1 = Math.atan2(T1[1] - c[1], T1[0] - c[0]), k = Math.max(2, Math.ceil(re * th / 0.5));
    for (let j = 0; j <= k; j++) { const a = a1 + sg * th * j / k; out.push([c[0] + Math.cos(a) * re, c[1] + Math.sin(a) * re]); }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
// gleichmäßig alle STEP m; trägt eine dritte Koordinate (Höhe) linear mit
function resample(pts) {
  const xs = [], zs = [], ys = [], hasY = pts[0].length > 2;
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 1e-6) continue;
    let t = carry;
    for (; t < d; t += STEP) { const f = t / d; xs.push(a[0] + (b[0] - a[0]) * f); zs.push(a[1] + (b[1] - a[1]) * f); if (hasY) ys.push(a[2] + (b[2] - a[2]) * f); }
    carry = t - d;
  }
  const e = pts[pts.length - 1]; xs.push(e[0]); zs.push(e[1]); if (hasY) ys.push(e[2]);
  return { xs, zs, ys: hasY ? ys : null };
}

// ---------- Mesh-Puffer für Straßenbänder ----------
class Buf {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.tile = []; this.idx = []; this.c = new THREE.Color(); }
  quad(v, want, id, shade = 1) {
    const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { v = [v[0], v[3], v[2], v[1]]; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    const p = PALETTE[id]; this.c.setHex(p.color);
    const base = this.pos.length / 3;
    for (const q of v) { this.pos.push(q[0], q[1], q[2]); this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.col.push(this.c.r * shade, this.c.g * shade, this.c.b * shade); this.tile.push(p.tile || 0); }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometry() {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('tile', new THREE.Float32BufferAttribute(this.tile, 1));
    g.setIndex(new THREE.Uint32BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

const STYLE = {
  stone: { thick: 1.2, sp: 16, arch: true, slab: B.SANDSTONE, wall: B.SANDSTONE },
  stoneBig: { thick: 1.6, sp: 28, arch: true, slab: B.SANDSTONE, wall: B.SANDSTONE },
  brick: { thick: 1.2, sp: 12, arch: true, slab: B.WALL2, wall: B.WALL2 },
  beam: { thick: 1.2, sp: 22, arch: false, slab: B.BRIDGE, wall: B.GUARD },
  concrete: { thick: 1.5, sp: 30, arch: false, slab: B.BRIDGE, wall: B.GUARD },
};

export class NeuWelt {
  constructor() {
    const t0 = performance.now();
    this.terrain();
    this.buildRoads();
    this.heights();
    this.stamp();
    this.supports();
    this.buckets();
    this.check();
    this.chunks = new Map();
    this.genMs = Math.round(performance.now() - t0);
  }

  // ---------- Gelände ohne Straßen ----------
  terrain() {
    const NN = N * N;
    this.base = new Float32Array(NN); this.land = new Float32Array(NN);
    this.wat = new Uint8Array(NN); this.surf = new Uint8Array(NN); this.quay = new Uint8Array(NN);
    const P = L.PLATEAU, Bs = L.BASIN;
    for (let z = 0; z < N; z++) {
      const cxz = coastX(z + 0.5);
      for (let x = 0; x < N; x++) {
        const c = x + N * z, px = x + 0.5, pz = z + 0.5;
        let h = G, surf = B.GRASS, water = false;
        // erhöhte Stadt über der Galerie
        if (pz > P.z0 - P.north && pz < P.z1 + 1 && px > P.x0 - P.west && px < P.x1 + P.east) h = G + (L.PLAT - G) * L.plateauAt(px, pz);
        // Felder
        if (L.inFarm(px, pz)) {
          const fx = Math.floor(px / 56), fz = Math.floor(pz / 42), k = hash3(fx, 7, fz);
          if (px % 56 < 2 || pz % 42 < 2) surf = B.GRAVELPATH;
          else if (k < 0.35) surf = x % 3 === 0 ? B.GRASS : B.DIRT;
          else if (k < 0.7) surf = B.DRYGRASS;
          else surf = z % 4 < 2 ? B.DIRT : B.DRYGRASS;
        }
        const land = h;
        // Küste: Meer und Strand
        const dc = px - cxz;
        if (dc < 0) { h = Math.max(1, WATER_Y - 1 - Math.min(6, -dc * 0.15)); water = true; surf = B.SAND; }
        else if (dc < 20) { h = Math.min(h, lerp(WATER_Y - 0.4, G, smooth(0, 20, dc))); surf = B.SAND; }
        // Hafenbecken mit Kaimauern
        const inB = px >= Bs.x0 && px < Bs.x1 && pz >= Bs.z0 && pz < Bs.z1;
        if (inB) { h = 2; water = true; surf = B.GRAVEL; }
        else if (!water && L.inHarbor(px, pz)) surf = B.PLAZA;
        // Fluss und Seitenarm (Kanal-V)
        if (!inB && pz > 380 && pz < 600 && px > 190) {
          const [d, hf] = polyDist(L.RIVER, px, pz); const ch = channel(d, hf);
          if (ch && ch.h < h) { h = ch.h; if (ch.water) water = true; surf = ch.water ? B.GRAVEL : h < G - 2.5 ? B.DIRT : surf; }
        }
        if (px > 720 && px < 960 && pz > 470) {
          const [d, hf] = polyDist(L.BRANCH, px, pz); const ch = channel(d, hf);
          if (ch && ch.h < h) { h = ch.h; if (ch.water) water = true; surf = ch.water ? B.GRAVEL : h < G - 2.5 ? B.DIRT : surf; }
        }
        this.base[c] = h; this.land[c] = dc < 20 ? Math.min(land, h) : land; this.wat[c] = water ? 1 : 0; this.surf[c] = surf;
      }
    }
    // Kaimauern: Land direkt am Becken ganz aus Beton
    for (let z = Bs.z0 - 1; z <= Bs.z1; z++) for (let x = Bs.x0; x <= Bs.x1; x++) {
      const c = x + N * z;
      if (!this.wat[c] && (this.wat[c + 1] || this.wat[c - 1] || this.wat[c + N] || this.wat[c - N]) && x > coastX(z) + 1) this.quay[c] = 1;
    }
  }

  // ---------- Straßen: Pfade, Einrasten, Kreisel, Rampen ----------
  makeRoad(spec, pts, extra = {}) {
    const cls = L.CLS[spec.cls];
    return { spec, cls, half: cls.half, walk: cls.walk, pts, closed: false, ...extra };
  }
  path(R) {
    const f = R.pts[0].length > 2 ? R.pts : fillet(R.pts, R.spec.r ?? (R.spec.cls === 'country' ? 60 : R.spec.cls === 'rail' ? 40 : R.spec.cls === 'boulevard' ? 14 : 8));
    const { xs, zs, ys } = resample(f);
    R.x = Float32Array.from(xs); R.z = Float32Array.from(zs); R.fy = ys ? Float32Array.from(ys) : null;
    this.tangents(R);
  }
  tangents(R) {
    const n = R.x.length; R.n = n; R.tx = new Float32Array(n); R.tz = new Float32Array(n); R.s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = R.closed ? (i - 1 + n) % n : Math.max(0, i - 1), b = R.closed ? (i + 1) % n : Math.min(n - 1, i + 1);
      const dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a], l = Math.hypot(dx, dz) || 1;
      R.tx[i] = dx / l; R.tz[i] = dz / l;
      if (i) R.s[i] = R.s[i - 1] + Math.hypot(R.x[i] - R.x[i - 1], R.z[i] - R.z[i - 1]);
    }
  }
  nearest(R, x, z) { let bi = 0, bd = 1e18; for (let i = 0; i < R.n; i++) { const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return [bi, Math.sqrt(bd)]; }

  buildRoads() {
    const roads = L.ROADS.map((s) => this.makeRoad(s, s.pts.map((p) => p.slice())));
    for (const R of roads) this.path(R);
    // Enden von Straßen auf die nächste Kreuzung mit einer anderen Straße setzen (±25 m auf der Linie)
    const ground = roads.filter((R) => !['highway', 'rail'].includes(R.spec.cls));
    const atRing = (p) => L.RINGS.some((k) => Math.hypot(p[0] - k.x, p[1] - k.z) < 3);
    for (const R of ground) {
      if (!['street', 'avenue', 'country'].includes(R.spec.cls)) continue;
      let moved = false;
      for (const end of [0, 1]) {
        const P = R.pts, e = end ? P[P.length - 1] : P[0], o = end ? P[P.length - 2] : P[1];
        if (atRing(e)) continue;
        const dl = Math.hypot(e[0] - o[0], e[1] - o[1]), d = [(e[0] - o[0]) / dl, (e[1] - o[1]) / dl];
        const a = [e[0] - d[0] * 25, e[1] - d[1] * 25], b = [e[0] + d[0] * 25, e[1] + d[1] * 25];
        let best = null, bt = 1e9;
        for (const Q of ground) {
          if (Q === R) continue;
          for (let i = 1; i < Q.n; i++) {
            const hit = segX(a, b, [Q.x[i - 1], Q.z[i - 1]], [Q.x[i], Q.z[i]]);
            if (hit && Math.abs(hit.t * 50 - 25) < bt) { bt = Math.abs(hit.t * 50 - 25); best = hit.p; }
          }
        }
        if (best && bt > 0.05) { e[0] = best[0]; e[1] = best[1]; moved = true; }
      }
      if (moved) this.path(R);
    }
    // an Kreiseln kürzen: Straßen enden auf der Kreisel-Fahrbahnmitte
    for (const R of roads) for (const k of L.RINGS) {
      for (const end of [0, 1]) {
        const i = end ? R.n - 1 : 0;
        if (Math.hypot(R.x[i] - k.x, R.z[i] - k.z) > 3) continue;
        let a = 0, b = R.n;
        if (end) { b = R.n; while (b > 2 && Math.hypot(R.x[b - 1] - k.x, R.z[b - 1] - k.z) < k.r) b--; }
        else { while (a < R.n - 2 && Math.hypot(R.x[a] - k.x, R.z[a] - k.z) < k.r) a++; }
        R.x = R.x.slice(a, b); R.z = R.z.slice(a, b); if (R.fy) R.fy = R.fy.slice(a, b);
        this.tangents(R);
      }
    }
    // Kreisel als geschlossene Ringe
    for (const k of L.RINGS) {
      const R = this.makeRoad({ id: k.id, name: k.name, cls: 'ring' }, [], { closed: true });
      const n = Math.round(2 * Math.PI * k.r / STEP), xs = [], zs = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; xs.push(k.x + Math.cos(a) * k.r); zs.push(k.z + Math.sin(a) * k.r); }
      R.x = Float32Array.from(xs); R.z = Float32Array.from(zs); R.fy = null; this.tangents(R);
      roads.push(R);
    }
    // Highway-Anschlüsse: Kleeblatt-Schleifen (270°) und äußere Rampen, breit und rund zum Driften
    const Hw = roads.find((R) => R.spec.id === 'H');
    const blvd = roads.filter((R) => R.spec.cls === 'boulevard');
    const DH = 17.5, DB = 19.5, HM = 12, BM = 9;
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
    for (const ic of L.INTERCHANGES) {
      const [hi] = this.nearest(Hw, ic.at[0], ic.at[1]);
      const O = [Hw.x[hi], Hw.z[hi]], t = [Hw.tx[hi], Hw.tz[hi]], n = [-t[1], t[0]];
      let Bv = blvd[0], bi = 0, bd = 1e9;
      for (const Q of blvd) { const [i, d] = this.nearest(Q, O[0], O[1]); if (d < bd) { bd = d; Bv = Q; bi = i; } }
      let w = [Bv.tx[bi], Bv.tz[bi]]; if (dot(w, n) < 0) w = [-w[0], -w[1]];
      let m = [-w[1], w[0]]; if (dot(m, t) < 0) m = [-m[0], -m[1]];
      const R = ic.R, det = n[0] * m[1] - n[1] * m[0];
      const solve = (p, q) => [O[0] + (p * m[1] - q * n[1]) / det, O[1] + (n[0] * q - m[0] * p) / det]; // (X-O)·n = p, (X-O)·m = q
      if (ic.trumpet) {
        // Trompete: Boulevard endet unter dem Highway in einer Gabel; Schleife (270°) zur einen Richtung,
        // äußere Rampe in großem Bogen um die Schleife herum zur anderen. Ortskoordinaten a (entlang Highway), b (zur Glocke hin).
        const far = Math.hypot(Bv.x[0] - O[0], Bv.z[0] - O[1]) > Math.hypot(Bv.x[Bv.n - 1] - O[0], Bv.z[Bv.n - 1] - O[1]) ? 0 : Bv.n - 1;
        const sf = dot([Bv.x[far] - O[0], Bv.z[far] - O[1]], n) > 0 ? -1 : 1, su = ic.trumpet;
        const W = (a, b) => [O[0] + a * su * t[0] + b * sf * n[0], O[1] + a * su * t[1] + b * sf * n[1]];
        const ca = R + 5, cb = DH + R, Ro = R + 14, r1 = R - 4;
        const mk = (P2, yAt) => {
          let acc = 0; const L3 = P2.map((p, i) => { if (i) acc += Math.hypot(p[0] - P2[i - 1][0], p[1] - P2[i - 1][1]); return [p, acc]; });
          const pts = L3.map(([p, s2]) => { const q = W(p[0], p[1]); return [q[0], q[1], yAt(s2, acc)]; });
          const Rr = this.makeRoad({ id: 'R' + roads.length, name: ic.name, cls: 'ramp', style: 'concrete' }, pts);
          this.path(Rr); roads.push(Rr);
        };
        // Schleife
        const A = [], arcL = 1.5 * Math.PI * R;
        for (let u = 0; u <= arcL; u += 1) { const th = Math.PI - u / R; A.push([ca + R * Math.cos(th), cb + R * Math.sin(th)]); }
        for (let a = ca - 1; a >= -70; a -= 1) A.push([a, DH - (DH - HM) * smooth(-30, -70, a)]);
        mk(A, (s2) => G + (HWY - G) * smooth(0, arcL, s2));
        // äußere Rampe
        const Bp = [];
        for (let th = Math.PI; th >= 0; th -= 1 / Ro) Bp.push([ca + Ro * Math.cos(th), cb + Ro * Math.sin(th)]);
        for (let b = cb - 1; b > DH + r1; b -= 1) Bp.push([ca + Ro, b]);
        for (let th = Math.PI; th <= 1.5 * Math.PI; th += 1 / r1) Bp.push([ca + Ro + r1 + r1 * Math.cos(th), DH + r1 + r1 * Math.sin(th)]);
        const a0 = ca + Ro + r1;
        for (let a = a0 + 1; a <= a0 + 75; a += 1) Bp.push([a, DH - (DH - HM) * smooth(a0 + 35, a0 + 75, a)]);
        let climb = 0; for (let i = 1; i < Bp.length && Bp[i][0] < a0 + 0.5; i++) climb += Math.hypot(Bp[i][0] - Bp[i - 1][0], Bp[i][1] - Bp[i - 1][1]);
        mk(Bp, (s2) => G + (HWY - G) * smooth(0, climb, s2));
        continue;
      }
      const has = (k, su, sv) => ic.parts.some((p) => p[0] === k && p[1] === su && p[2] === sv);
      for (const [kind, su, sv] of ic.parts) {
        const P3 = [];
        const add = (p, y) => P3.push([p[0], p[1], y]);
        if (kind === 'loop') {
          const C = solve(sv * (DH + R), su * (DB + R)), X = solve(sv * DH, su * DB);
          const T1 = [C[0] - sv * R * n[0], C[1] - sv * R * n[1]], T2 = [C[0] - su * R * m[0], C[1] - su * R * m[1]];
          const ang = (p) => Math.atan2(p[1] - C[1], p[0] - C[0]), md = (v) => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          const a1 = ang(T1), a2 = ang(T2), d = md(a2 - a1);
          const sg = md(ang(X) - a1) < d ? -1 : 1, sweep = sg > 0 ? d : 2 * Math.PI - d;
          const tan = (a) => [-Math.sin(a) * sg, Math.cos(a) * sg];
          const t1 = tan(a1), t2 = tan(a1 + sg * sweep);
          const p1 = has('loop', -su, sv), p2 = has('loop', su, -sv);
          const len1 = Math.abs(dot([T1[0] - O[0], T1[1] - O[1]], t)) + (p1 ? DB + R : 40);
          const toO = dot([O[0] - T2[0], O[1] - T2[1]], t2), term = Math.hypot(Bv.x[0] - O[0], Bv.z[0] - O[1]) < 30 || Math.hypot(Bv.x[Bv.n - 1] - O[0], Bv.z[Bv.n - 1] - O[1]) < 30;
          const len2 = term ? toO - DH - 6 : toO + (p2 ? DH + R : 40);
          for (let u = len1; u > 0; u -= 1) {
            const k = p1 ? 0 : (DH - HM) * smooth(len1 - 40, len1, u);
            add([T1[0] - t1[0] * u - sv * n[0] * k, T1[1] - t1[1] * u - sv * n[1] * k], HWY);
          }
          const arcL = R * sweep;
          for (let u = 0; u <= arcL; u += 1) { const a = a1 + sg * u / R; add([C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R], HWY - (HWY - G) * smooth(0, arcL, u)); }
          for (let u = 1; u <= len2; u += 1) {
            const k = p2 ? 0 : (DB - BM) * smooth(len2 - 35, len2, u);
            add([T2[0] + t2[0] * u - su * m[0] * k, T2[1] + t2[1] * u - su * m[1] * k], G);
          }
        } else {
          // äußere Rampe: am Highway entlang, enge Kurve weg, große Kurve um die Schleife herum, dann zum Boulevard
          const ea = [su * t[0], su * t[1]], eb = [sv * n[0], sv * n[1]];
          const W = (a, b) => [O[0] + a * ea[0] + b * eb[0], O[1] + a * ea[1] + b * eb[1]];
          const Cw = solve(sv * (DH + R), su * (DB + R)), ca = dot([Cw[0] - O[0], Cw[1] - O[1]], ea), cb = dot([Cw[0] - O[0], Cw[1] - O[1]], eb);
          const Ro = R + 14, r1 = R - 4, Lx = ca + Ro;
          const pts = [];
          for (let a = Lx + r1 + 80; a > Lx + r1; a -= 1) pts.push([a, DH]);
          for (let th = -Math.PI / 2; th >= -Math.PI; th -= 1 / r1) pts.push([Lx + r1 + Math.cos(th) * r1, DH + r1 + Math.sin(th) * r1]);
          for (let b = DH + r1; b < cb; b += 1) pts.push([Lx, b]);
          for (let th = 0; th <= Math.PI / 2; th += 1 / Ro) pts.push([ca + Math.cos(th) * Ro, cb + Math.sin(th) * Ro]);
          const bE = cb + Ro, em = dot(ea, m), aEnd = (su * 14 - bE * dot(eb, m)) / em;
          for (let a = ca - 1; a > aEnd; a -= 1) pts.push([a, bE]);
          let sacc = 0; const sK = 80, ws = pts.map((p, i) => { if (i) sacc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [p, sacc]; });
          for (const [p, sv2] of ws) {
            const k = (DH - HM) * (1 - smooth(0, 40, sv2));
            const q = W(p[0], p[1] - k);
            add(q, sv2 <= sK ? HWY : HWY - (HWY - G) * smooth(sK, sacc - 15, sv2));
          }
        }
        const Rr = this.makeRoad({ id: 'R' + roads.length, name: ic.name, cls: 'ramp', style: 'concrete' }, P3);
        this.path(Rr); roads.push(Rr);
      }
    }
    roads.forEach((R, i) => (R.idx = i));
    this.roads = roads;
  }

  // ---------- Höhen: Boden folgen, Brücken übers Wasser, feste Profile ----------
  heights() {
    for (const R of this.roads) {
      const n = R.n, y = new Float32Array(n), sp = R.spec;
      const cell = (i) => Math.max(0, Math.min(N - 1, Math.floor(R.x[i]))) + N * Math.max(0, Math.min(N - 1, Math.floor(R.z[i])));
      if (R.fy) y.set(R.fy);
      else if (sp.fixedY != null) y.fill(sp.fixedY);
      else if (sp.cls === 'rail') {
        const at = (x, z) => this.nearest(R, x, z)[0];
        const a = at(205, 382), b = at(205, 300), c = at(760, 805), d = at(1060, 805);
        for (let i = 0; i < n; i++) y[i] = i < b ? lerp(G, RAIL_EL, smooth(a, b, i)) : i < c ? RAIL_EL : lerp(RAIL_EL, G, smooth(c, d, i));
      } else if (sp.tunnel) {
        const sb = this.nearest(R, 602, 170)[0];
        for (let i = 0; i < n; i++) y[i] = G - (G - 6) * smooth(sb + 20, sb + 180, i) * smooth(n - 1, n - 181, i);
      } else {
        for (let i = 0; i < n; i++) y[i] = this.land[cell(i)];
        // Brücken: wo die Straße über Wasser oder die Böschung führt
        const deck = sp.deck ?? G + 1, ramp = Math.round(Math.max(10, (deck - G) / 0.09) / STEP), ext = 8;
        const wet = new Uint8Array(n);
        for (let i = 0; i < n; i++) wet[i] = this.base[cell(i)] < G - 1.5 ? 1 : 0;
        const by = new Float32Array(n);
        for (let i = 0; i < n; i++) if (wet[i]) for (let k = -ramp - ext; k <= ramp + ext; k++) {
          const j = i + k; if (j < 0 || j >= n) continue;
          const v = deck - (deck - G) * Math.max(0, Math.abs(k) - ext) / ramp;
          if (v > by[j]) by[j] = v;
        }
        for (let i = 0; i < n; i++) y[i] = Math.max(y[i], by[i]);
      }
      // glätten (nicht bei festen Höhen)
      if (sp.fixedY == null && !R.closed) {
        const w = 12, s = new Float32Array(n);
        for (let i = 0; i < n; i++) { let a = 0, k = 0; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { a += y[j]; k++; } s[i] = a / k; }
        y.set(s);
      }
      R.y = y;
      // Art je Abtastpunkt: 0 Boden, 1 Brücke/Hochstraße, -1 Tunnel
      R.type = new Int8Array(n);
      for (let i = 0; i < n; i++) { const h = y[i] - this.base[cell(i)]; R.type[i] = h < -2 ? -1 : h >= 2.5 ? 1 : 0; }
      R.style = STYLE[sp.style || (['highway', 'ramp'].includes(sp.cls) ? 'concrete' : sp.cls === 'rail' ? 'brick' : 'stone')];
      if (sp.span) R.style = { ...R.style, sp: sp.span };
    }
  }

  // ---------- Straßen ins Gelände stempeln, Flächenraster ----------
  stamp() {
    const NN = N * N;
    this.th = this.base.slice();
    this.gid = new Uint16Array(NN); this.gcnt = new Uint8Array(NN); this.gy = new Float32Array(NN);
    this.did = new Uint16Array(NN); this.dcnt = new Uint8Array(NN); this.foot = new Uint8Array(NN);
    const done = new Uint8Array(NN);
    for (const R of this.roads) {
      const id = R.idx + 1, W = R.half + R.walk;
      for (let i = 0; i < R.n; i++) {
        const t = R.type[i], y = R.y[i], nx = -R.tz[i], nz = R.tx[i];
        if (t === -1) continue;
        const lift = t === 0 ? Math.max(0, y - this.land[this.c(R.x[i], R.z[i])]) : 0;
        const blend = t === 0 ? 3 + lift * 1.5 : 0;
        for (let off = -(W + blend); off <= W + blend; off += 0.5) {
          const x = Math.floor(R.x[i] + nx * off), z = Math.floor(R.z[i] + nz * off);
          if (x < 0 || z < 0 || x >= N || z >= N) continue;
          const c = x + N * z, a = Math.abs(off);
          if (t === 1) {
            if (a <= R.half) { if (this.did[c] !== id) { this.dcnt[c]++; this.did[c] = id; } }
            continue;
          }
          if (a <= W) {
            if (!this.wat[c]) { this.th[c] = y; done[c] = 1; }
            this.foot[c] = 1;
            if (a <= R.half) { if (this.gid[c] !== id) { this.gcnt[c]++; this.gid[c] = id; } this.gy[c] = y; }
          } else if (!done[c] && !this.wat[c]) {
            const k = smooth(0, 1, (a - W) / blend);
            this.th[c] = lerp(y, this.th[c], k);
          }
        }
      }
    }
  }
  c(x, z) { return Math.max(0, Math.min(N - 1, Math.floor(x))) + N * Math.max(0, Math.min(N - 1, Math.floor(z))); }

  // ---------- Pfeiler, Bögen ----------
  supports() {
    this.piers = [];
    for (const R of this.roads) {
      R.under = new Float32Array(R.n);
      const st = R.style, W = R.half + R.walk;
      for (let i = 0; i < R.n; i++) R.under[i] = R.y[i] - st.thick;
      let i = 0;
      while (i < R.n) {
        if (R.type[i] !== 1) { i++; continue; }
        let j = i; while (j + 1 < R.n && R.type[j + 1] === 1) j++;
        // Pfeiler im Abstand sp, nicht auf Straßen darunter
        const sup = [i], spn = Math.round(st.sp / STEP);
        for (let k = i + spn; k < j - spn * 0.4; k += spn) {
          if (this.pierBlocked(R, k, W)) continue;
          sup.push(k);
          this.addPier(R, k);
        }
        sup.push(j);
        if (st.arch) {
          for (let q = 1; q < sup.length; q++) {
            const a = sup[q - 1], b = sup[q], Lh = (b - a) * STEP / 2, mid = (a + b) / 2;
            const spring = Math.max(WATER_Y + 0.5, Math.min(this.base[this.c(R.x[a], R.z[a])], this.base[this.c(R.x[b], R.z[b])]));
            for (let k = a; k <= b; k++) {
              const crown = R.y[k] - st.thick, u = (k - mid) * STEP / Lh;
              let un = crown - spring < 2 ? this.base[this.c(R.x[k], R.z[k])] : spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - u * u));
              const c = this.c(R.x[k], R.z[k]);
              if (this.foot[c] && this.gcnt[c]) un = Math.max(un, Math.min(crown, this.gy[c] + 4.7));
              R.under[k] = Math.min(crown, un);
            }
          }
        }
        i = j + 1;
      }
    }
  }
  pierBlocked(R, k, W) {
    for (let al = -3; al <= 3; al += 1) for (let off = -W; off <= W; off += 1) {
      const i = Math.max(0, Math.min(R.n - 1, k + al * 2));
      const c = this.c(R.x[i] - R.tz[i] * off, R.z[i] + R.tx[i] * off);
      if (this.foot[c] && this.gid[c] !== R.idx + 1) return true;
    }
    return false;
  }
  addPier(R, k) {
    const st = R.style, W = R.half + R.walk, yTop = R.y[k] - st.thick;
    if (st.arch) this.piers.push({ R, k, w: Math.max(2.5, st.sp * 0.15), lat: [[-W - 0.5, W + 0.5]], y0: 0, y1: yTop, mat: st.slab });
    else {
      const cols = R.half > 6 ? [-(R.half - 3.5), R.half - 3.5] : [0];
      this.piers.push({ R, k, w: 2.4, lat: cols.map((c) => [c - 1.2, c + 1.2]), y0: 0, y1: yTop - 1.2, mat: B.CONCRETE });
      this.piers.push({ R, k, w: 2, lat: [[-R.half + 0.5, R.half - 0.5]], y0: yTop - 1.2, y1: yTop, mat: B.CONCRETE });
    }
  }

  // ---------- Kachel-Zuordnung ----------
  buckets() {
    this.sb = new Map(); this.pb = new Map(); this.rb = new Map();
    const put = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(v); };
    const reg = (m, x0, z0, x1, z1, v) => {
      for (let j = Math.max(0, Math.floor((z0 - 1) / CH)); j <= Math.min(NC - 1, Math.floor((z1 + 1) / CH)); j++)
        for (let i = Math.max(0, Math.floor((x0 - 1) / CH)); i <= Math.min(NC - 1, Math.floor((x1 + 1) / CH)); i++) put(m, i + NC * j, v);
    };
    for (const R of this.roads) {
      const reach = R.half + R.walk + 3;
      for (let i = 0; i < R.n; i++) {
        if (R.type[i] !== 0) reg(this.sb, R.x[i] - reach, R.z[i] - reach, R.x[i] + reach, R.z[i] + reach, i * 4096 + R.idx);
        if (i % 2 === 0 && (i < R.n - 1 || R.closed)) {
          const ci = Math.floor(R.x[i] / CH), cj = Math.floor(R.z[i] / CH);
          if (ci >= 0 && cj >= 0 && ci < NC && cj < NC) put(this.rb, ci + NC * cj, i * 4096 + R.idx);
        }
      }
    }
    for (const p of this.piers) {
      const r = Math.max(...p.lat.map((l) => Math.max(Math.abs(l[0]), Math.abs(l[1])))) + p.w;
      reg(this.pb, p.R.x[p.k] - r, p.R.z[p.k] - r, p.R.x[p.k] + r, p.R.z[p.k] + r, p);
    }
  }

  // ---------- Prüfung: Durchfahrtshöhe unter Brücken ----------
  check() {
    this.warnings = [];
    const seen = new Set();
    for (const R of this.roads) for (let i = 0; i < R.n; i += 4) {
      if (R.type[i] !== 1) continue;
      const c = this.c(R.x[i], R.z[i]);
      if (!this.gcnt[c] || this.gid[c] === R.idx + 1) continue;
      const cl = R.under[i] - this.gy[c];
      const other = this.roads[this.gid[c] - 1];
      if (cl < 4.2 && R.y[i] - this.gy[c] > 2.5) {
        const key = R.spec.id + '/' + other.spec.id;
        if (!seen.has(key)) { seen.add(key); this.warnings.push(`${R.spec.name || R.spec.id} über ${other.spec.name || other.spec.id}: ${cl.toFixed(1)} m bei ${R.x[i] | 0},${R.z[i] | 0}`); }
      }
    }
  }

  // ---------- eine Kachel bauen ----------
  buildChunk(ci, cj) {
    const cx = ci * CH, cz = cj * CH, P = CH + 2, ox = cx - 1, oz = cz - 1;
    const vox = new Uint8Array(P * H * P);
    const set = (x, y, z, v) => { if (x < ox || z < oz || x >= ox + P || z >= oz + P || y < 0 || y >= H) return; vox[(x - ox) + P * (y + H * (z - oz))] = v; };
    for (let z = oz; z < oz + P; z++) for (let x = ox; x < ox + P; x++) {
      if (x < 0 || z < 0 || x >= N || z >= N) continue;
      const c = x + N * z, top = Math.max(1, Math.floor(this.th[c] + 1e-3)), base = (x - ox) + P * H * (z - oz);
      if (this.quay[c]) { for (let y = 0; y < top; y++) vox[base + P * y] = B.QUAY; continue; }
      const s = this.surf[c];
      for (let y = 0; y < top; y++) vox[base + P * y] = y === top - 1 ? s : y > top - 4 && s !== B.SAND && s !== B.PLAZA ? B.DIRT : B.STONE;
      if (this.wat[c]) for (let y = top; y < WATER_Y; y++) vox[base + P * y] = B.WATER;
    }
    for (const v of this.sb.get(ci + NC * cj) || []) this.stampStruct(set, this.roads[v % 4096], (v / 4096) | 0);
    for (const p of this.pb.get(ci + NC * cj) || []) this.stampPier(set, p);
    const get = (x, y, z) => { if (y < 0) return B.STONE; if (y >= H || x < ox || z < oz || x >= ox + P || z >= oz + P) return 0; return vox[(x - ox) + P * (y + H * (z - oz))]; };
    const g = geometriesToGroup(meshVoxels({ x0: cx, y0: 0, z0: cz, x1: cx + CH, y1: H, z1: cz + CH, get, palette: PALETTE }));
    const rg = this.ribbons(ci, cj);
    if (rg) { const m = new THREE.Mesh(rg, MATERIALS.solid); m.receiveShadow = true; m.castShadow = true; g.add(m); }
    return g;
  }

  stampStruct(set, R, i) {
    const t = R.type[i], x0 = R.x[i], z0 = R.z[i], nx = -R.tz[i], nz = R.tx[i], y = R.y[i], st = R.style;
    const fl = Math.floor(y + 1e-3);
    if (t === 1) {
      const W = R.half + R.walk, slabBot = Math.floor(y - st.thick), un = Math.ceil(R.under[i]);
      for (let off = -(W + 1); off <= W + 1; off += 0.5) {
        const x = Math.floor(x0 + nx * off), z = Math.floor(z0 + nz * off), a = Math.abs(off);
        if (st.arch) for (let yy = un; yy < slabBot; yy++) set(x, yy, z, st.slab);
        for (let yy = slabBot; yy < fl; yy++) set(x, yy, z, st.slab);
        if (a > W) {
          const c = this.c(x, z);
          if (this.dcnt[c] && this.did[c] !== R.idx + 1) continue;   // Einmündung einer Rampe: keine Brüstung
          set(x, fl, z, st.wall);
        }
      }
    } else if (t === -1) {
      const tb = this.base[this.c(x0, z0)], covered = tb - fl >= 7, Wt = R.half + 1.5;
      const pillar = (R.s[i] % 9) < 1.2;
      for (let off = -(Wt + 1); off <= Wt + 1; off += 0.5) {
        const x = Math.floor(x0 + nx * off), z = Math.floor(z0 + nz * off), a = Math.abs(off);
        const open = R.spec.open && Math.sign(off) === R.spec.open;
        if (a <= Wt || (open && covered)) {
          set(x, fl - 1, z, B.CONCRETE);
          const solid = a > Wt && pillar;
          for (let yy = fl; yy <= (covered ? fl + 5 : H - 1); yy++) set(x, yy, z, solid ? B.CONCRETE : 0);
          if (covered) set(x, fl + 6, z, B.CONCRETE);
        } else if (!open) {
          for (let yy = fl - 1; yy <= (covered ? fl + 6 : Math.floor(tb)); yy++) set(x, yy, z, B.CONCRETE);
        }
      }
    }
  }
  stampPier(set, p) {
    const R = p.R, k = p.k, nx = -R.tz[k], nz = R.tx[k];
    for (let al = -p.w / 2; al <= p.w / 2; al += 0.5) {
      const i = Math.max(0, Math.min(R.n - 1, k + Math.round(al / STEP)));
      for (const [lo, hi] of p.lat) for (let off = lo; off <= hi; off += 0.5) {
        const x = Math.floor(R.x[i] + nx * off), z = Math.floor(R.z[i] + nz * off);
        for (let y = p.y0; y < Math.floor(p.y1); y++) set(x, y, z, p.mat);
      }
    }
  }

  // ---------- Straßenbänder einer Kachel ----------
  ribbons(ci, cj) {
    const list = this.rb.get(ci + NC * cj); if (!list) return null;
    const buf = new Buf(), UP = [0, 1, 0];
    for (const v of list) {
      const R = this.roads[v % 4096], i = (v / 4096) | 0, j = R.closed ? (i + 2) % R.n : Math.min(R.n - 1, i + 2);
      if (j === i) continue;
      const t = R.type[i], cls = R.cls, own = R.idx + 1;
      const yA = R.y[i], yB = R.y[j];
      const P = (k, off, dy) => [R.x[k] - R.tz[k] * off, (k === i ? yA : yB) + dy, R.z[k] + R.tx[k] * off];
      const band = (a, b, dy, id, shade) => buf.quad([P(i, a, dy), P(i, b, dy), P(j, b, dy), P(j, a, dy)], UP, id, shade);
      const wall = (off, d0, d1, id, out) => buf.quad([P(i, off, d0), P(j, off, d0), P(j, off, d1), P(i, off, d1)], [-R.tz[i] * out, 0, R.tx[i] * out], id);
      const cellAt = (off) => this.c(R.x[i] - R.tz[i] * off, R.z[i] + R.tx[i] * off);
      const cnt = (off) => { const c = cellAt(off); return t === 1 ? this.dcnt[c] : t === 0 ? this.gcnt[c] : 1; };
      const other = (off) => { const c = cellAt(off); return t === 1 ? this.dcnt[c] && this.did[c] !== own : t === 0 ? this.gcnt[c] && this.gid[c] !== own : false; };
      const sMid = R.s[i];
      if (cls.rail) {
        band(-2.3, 2.3, 0.02, B.GRAVEL, 1);
        for (let q = 0; q < 2; q++) { const o = q * 1; const k0 = i, k1 = j; buf.quad([lerpP(P(k0, -1.3, 0.12), P(k1, -1.3, 0.12), o * 0.5 + 0.1), lerpP(P(k0, 1.3, 0.12), P(k1, 1.3, 0.12), o * 0.5 + 0.1), lerpP(P(k0, 1.3, 0.12), P(k1, 1.3, 0.12), o * 0.5 + 0.35), lerpP(P(k0, -1.3, 0.12), P(k1, -1.3, 0.12), o * 0.5 + 0.35)], UP, B.WOOD); }
        for (const r of [-0.72, 0.72]) { band(r - 0.05, r + 0.05, 0.28, B.STEEL, 1); wall(r - 0.05, 0.12, 0.28, B.STEEL, -1); wall(r + 0.05, 0.12, 0.28, B.STEEL, 1); }
        continue;
      }
      band(-R.half, R.half, 0.02, B.ASPHALT, 1);
      // Markierungen
      const dash = sMid % 6 < 3;
      const mark = (off, w, id, dashed) => { if ((!dashed || dash) && cnt(off) < 2) band(off - w, off + w, 0.035, id, 1); };
      if (cls.center === 'dash') mark(0, 0.08, B.LINE_W, true);
      if (cls.center === 'double') { mark(-0.16, 0.06, B.LINE, false); mark(0.16, 0.06, B.LINE, false); }
      if (R.spec.cls === 'gallery') { mark(-1.83, 0.08, B.LINE, false); mark(1.83, 0.08, B.LINE_W, true); }
      if (cls.lanes && R.spec.cls !== 'gallery') for (const l of cls.lanes) { mark(l, 0.08, B.LINE_W, true); mark(-l, 0.08, B.LINE_W, true); }
      if (cls.edge) { mark(R.half - 0.4, 0.08, B.LINE_W, false); mark(-R.half + 0.4, 0.08, B.LINE_W, false); if (cls.barrier) { mark(1.0, 0.08, B.LINE_W, false); mark(-1.0, 0.08, B.LINE_W, false); } }
      if (cls.barrier) { band(-0.4, 0.4, 0.9, B.CONCRETE, 1); wall(-0.4, 0.02, 0.9, B.CONCRETE, -1); wall(0.4, 0.02, 0.9, B.CONCRETE, 1); }
      if (cls.median && cnt(0) < 2) { band(-cls.median, cls.median, 0.15, B.MEDIAN, 1); wall(-cls.median, 0.02, 0.15, B.CURB, -1); wall(cls.median, 0.02, 0.15, B.CURB, 1); }
      // Gehwege mit Bordstein
      const walk = t === -1 ? 1.5 : R.walk;
      if (walk > 0) for (const sg of [-1, 1]) {
        if (other(sg * (R.half + walk / 2))) continue;
        band(sg * R.half, sg * (R.half + walk), 0.15, B.SIDEWALK, 1);
        wall(sg * R.half, 0.02, 0.15, B.CURB, -sg);
      }
      // Kante zum Gelände (Fahrbahn liegt höher als der Voxelboden darunter)
      if (t === 0) {
        const W = R.half + walk, d = Math.max(yA - Math.floor(yA + 1e-3), yB - Math.floor(yB + 1e-3));
        if (d > 0.04) for (const sg of [-1, 1]) if (!other(sg * (W + 0.5)) && !this.foot[cellAt(sg * (W + 0.7))]) buf.quad([P(i, sg * W, walk ? 0.15 : 0.02), P(j, sg * W, walk ? 0.15 : 0.02), [R.x[j] - R.tz[j] * sg * W, Math.floor(yB + 1e-3), R.z[j] + R.tx[j] * sg * W], [R.x[i] - R.tz[i] * sg * W, Math.floor(yA + 1e-3), R.z[i] + R.tx[i] * sg * W]], [-R.tz[i] * sg, 0, R.tx[i] * sg], B.CURB);
      }
    }
    return buf.geometry();
  }

  // ---------- Streaming ----------
  updateStreaming(group, x, z, r, budgetMs = 6) {
    const keep = r + 48, need = [];
    const d = (cx, cz) => Math.hypot(Math.max(cx - x, 0, x - cx - CH), Math.max(cz - z, 0, z - cz - CH));
    for (const [k, c] of this.chunks) if (d(c.cx, c.cz) > keep) {
      group.remove(c.g); c.g.traverse((o) => o.geometry && o.geometry.dispose()); this.chunks.delete(k);
    }
    const i0 = Math.max(0, Math.floor((x - r) / CH)), i1 = Math.min(NC - 1, Math.floor((x + r) / CH));
    const j0 = Math.max(0, Math.floor((z - r) / CH)), j1 = Math.min(NC - 1, Math.floor((z + r) / CH));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dd = d(i * CH, j * CH);
      if (dd <= r && !this.chunks.has(i + NC * j)) need.push([dd, i, j]);
    }
    need.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now(); let n = 0;
    for (const [dd, i, j] of need) {
      if (dd > 64 && n && performance.now() - t0 > budgetMs) break;
      const g = this.buildChunk(i, j); group.add(g); this.chunks.set(i + NC * j, { cx: i * CH, cz: j * CH, g }); n++;
    }
    return need.length - n;
  }

  // Draufsicht (2 m pro Pixel) für die Minikarte
  minimap() {
    const S = N / 2, img = new Uint8ClampedArray(S * S * 4);
    for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
      const c = x * 2 + N * z * 2, o = (x + S * z) * 4;
      let col = PALETTE[this.surf[c]]?.color ?? 0x5fa83b;
      if (this.wat[c]) col = 0x2a6f9e;
      if (this.foot[c]) col = 0xb3aea4;
      if (this.gcnt[c]) col = 0x55575c;
      if (this.dcnt[c]) col = 0x3a3c40;
      const sh = 0.85 + (this.th[c] - G) * 0.02;
      img[o] = ((col >> 16) & 255) * sh; img[o + 1] = ((col >> 8) & 255) * sh; img[o + 2] = (col & 255) * sh; img[o + 3] = 255;
    }
    return { w: S, h: S, data: img };
  }
}

function segX(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, p: [a[0] + r[0] * t, a[1] + r[1] * t] };
}
function lerpP(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
