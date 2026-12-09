// Feine Fahrbahnmarkierungen statt 1-m-Blöcke: dünne Linien (12–15 cm), gestrichelte
// Spurlinien, doppelte Mittellinie, Zebrastreifen, Haltelinien, Bordsteinkanten, Gullydeckel,
// Asphaltflicken, Parkplatzlinien und die Driftkreise. Alles in einem Mesh, knapp über der Fahrbahn.
import * as THREE from 'three';
import { N, CLS, GROUND, DRAG, pathAt } from './geo.js';
import { hash3 } from './voxel.js';

const WHITE = 0xe9ebe6, YELLOW = 0xe8c64a, CURB = 0xc4c0b6, GUTTER = 0x2e3033, DARK = 0x26282b, PATCH = 0x37393d, RED = 0xc0392b;

export class RoadMarks {
  constructor(scene, world) {
    this.world = world;
    this.pos = []; this.col = []; this.idx = [];
    const G = world.graph;
    for (const e of G.edges) { this.own = e.road.stamp ? e.road.stamp.id : 0; this.edge(e); this.own = 0; }
    for (const n of G.nodes) if (n.lights) this.crossings(n);
    for (const rb of world.rounds) this.roundabout(rb);
    this.highway();
    this.pads();
    for (const L of world.parkings || []) this.parking(L);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(this.pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setIndex(new THREE.Uint32BufferAttribute(this.idx, 1));
    geo.computeBoundingSphere();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }
  y(x, z, ref) { return this.world.topAt(x, z, ref) + 0.02; }
  quad(a, b, c, d, color, ref) {
    const base = this.pos.length / 3, cl = new THREE.Color(color);
    for (const p of [a, b, c, d]) { this.pos.push(p[0], this.y(p[0], p[1], ref), p[1]); this.col.push(cl.r, cl.g, cl.b); }
    this.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  // Streifen entlang eines Pfads (lateral lat, Breite w), optional gestrichelt
  strip(path, lat, w, s0, s1, color, dash = 0, gap = 0, ref = GROUND + 0.4, phase = 0) {
    if (s1 - s0 < 0.3) return;
    const step = 1;
    let s = s0;
    while (s < s1 - 0.05) {
      let e;
      if (dash) {
        const k = (s - phase) % (dash + gap);
        const kk = k < 0 ? k + dash + gap : k;
        // Mindestschritt 1 mm: sonst bleibt s bei Rundungsfehlern stehen (Endlosschleife)
        if (kk >= dash - 1e-3) { s += Math.max(1e-3, dash + gap - kk); continue; }
        e = Math.min(s1, s + Math.min(step, dash - kk));
      } else e = Math.min(s1, s + step);
      const p = pathAt(path, s), q = pathAt(path, e);
      const l0 = lat - w / 2, l1 = lat + w / 2;
      // nicht auf die Fahrbahn einer anderen Straße malen (spitze Einmündungen, Zubringer)
      if (this.own && this.foreign((p.x + q.x) / 2 + p.nx * lat, (p.z + q.z) / 2 + p.nz * lat)) { s = e; continue; }
      const ry = ref === null ? p.y + 0.4 : ref;
      this.quad([p.x + p.nx * l0, p.z + p.nz * l0], [q.x + q.nx * l0, q.z + q.nz * l0], [q.x + q.nx * l1, q.z + q.nz * l1], [p.x + p.nx * l1, p.z + p.nz * l1], color, ry);
      s = e;
    }
  }
  foreign(x, z) {
    const W = this.world, xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N || !W.pid) return false;
    const c = xi + N * zi, pd = W.pid[c];
    return W.road[c] && pd !== 0 && pd !== this.own && !W.junction[c];
  }
  box(cx, cz, ux, uz, len, wid, color, ref = GROUND + 0.4) {
    const vx = -uz, vz = ux, a = len / 2, b = wid / 2;
    this.quad([cx - ux * a - vx * b, cz - uz * a - vz * b], [cx + ux * a - vx * b, cz + uz * a - vz * b], [cx + ux * a + vx * b, cz + uz * a + vz * b], [cx - ux * a + vx * b, cz - uz * a + vz * b], color, ref);
  }

  edge(e) {
    const P = e.path, L = P.len, h = e.half;
    const s0 = e.a.clear, s1 = L - e.b.clear;
    const zA = e.a.lights ? 4.4 : 0, zB = e.b.lights ? 4.4 : 0;
    const ref = e.cls === 'country' ? null : GROUND + 0.4;
    const m0 = s0 + zA, m1 = s1 - zB;
    // Bordstein + Rinne (ganze Länge bis in die Kreuzung, aber nicht hinein)
    if (e.cls !== 'country') for (const sd of [1, -1]) {
      this.strip(P, sd * (h - 0.12), 0.24, s0 - 0.5, s1 + 0.5, CURB, 0, 0, ref);
      this.strip(P, sd * (h - 0.36), 0.22, s0, s1, GUTTER, 0, 0, ref);
    }
    if (e.cls === 'boulevard') {
      const md = CLS.boulevard.median;
      for (const sd of [1, -1]) {
        this.strip(P, sd * (md + 0.1), 0.2, m0, m1, CURB, 0, 0, ref);
        this.strip(P, sd * 5.05, 0.13, m0 + 1, m1, WHITE, 3, 6, ref, s0);
        this.strip(P, sd * 8.45, 0.13, m0, m1, WHITE, 0, 0, ref);
      }
    } else if (e.cls === 'avenue') {
      this.strip(P, 0.13, 0.12, m0, m1, YELLOW, 0, 0, ref);
      this.strip(P, -0.13, 0.12, m0, m1, YELLOW, 0, 0, ref);
      for (const sd of [1, -1]) { this.strip(P, sd * 3.5, 0.13, m0 + 1, m1, WHITE, 3, 6, ref, s0); this.strip(P, sd * 6.55, 0.13, m0, m1, WHITE, 0, 0, ref); }
    } else if (e.cls === 'street') {
      this.strip(P, 0, 0.12, m0 + 1, m1 - 1, WHITE, 3, 6, ref, s0);
    } else if (e.cls === 'country') {
      this.strip(P, 0, 0.13, m0 + 1, m1 - 1, YELLOW, 4, 5, ref);
      for (const sd of [1, -1]) this.strip(P, sd * (h - 0.35), 0.13, m0, m1, WHITE, 0, 0, ref);
    }
    // Gullydeckel, Rinnen-Einläufe, Flicken
    for (let s = s0 + 7; s < s1 - 5; s += 19) {
      const p = pathAt(P, s), r = hash3(Math.floor(p.x), 3, Math.floor(p.z));
      const lanes = CLS[e.cls].lanes;
      const lat = lanes[Math.floor(r * lanes.length)] * (r < 0.5 ? 1 : -1);
      const ry = ref === null ? p.y + 0.4 : ref;
      if (r < 0.7) this.box(p.x + p.nx * lat, p.z + p.nz * lat, p.tx, p.tz, 0.62, 0.62, DARK, ry);
      for (const sd of [1, -1]) this.box(p.x + p.nx * sd * (h - 0.42), p.z + p.nz * sd * (h - 0.42), p.tx, p.tz, 0.55, 0.32, DARK, ry);
      if (r > 0.55) { const q = pathAt(P, s + 6); const pl = (r - 0.5) * 6 - 1.5; this.box(q.x + q.nx * pl, q.z + q.nz * pl, q.tx, q.tz, 1.6 + r * 2, 0.9 + r, PATCH, ry); }
    }
  }
  // Zebrastreifen + Haltelinie an jeder Ampel-Zufahrt
  crossings(n) {
    for (const { e, end } of n.edges) {
      const P = e.path, L = P.len, h = e.half;
      const d0 = n.clear;
      const sz = end === 1 ? L - d0 - 3.4 : d0 + 0.4; // Zebra 3 m breit
      const pz = pathAt(P, sz + 1.5);
      for (let l = -h + 0.9; l <= h - 0.9; l += 1.0) {
        if (e.cls === 'boulevard' && Math.abs(l) < CLS.boulevard.median) continue;
        this.box(pz.x + pz.nx * l, pz.z + pz.nz * l, pz.tx, pz.tz, 3, 0.5, WHITE);
      }
      // Haltelinie für die ankommende Richtung (rechte Seite in Fahrtrichtung)
      const sl = end === 1 ? L - d0 - 4.2 : d0 + 4.2;
      const ps = pathAt(P, sl), sd = end === 1 ? 1 : -1;
      const inner = e.cls === 'boulevard' ? CLS.boulevard.median + 0.2 : 0.3;
      const mid = sd * (inner + h - 0.5) / 2, wid = h - 0.5 - inner;
      this.box(ps.x + ps.nx * mid, ps.z + ps.nz * mid, ps.nx, ps.nz, wid, 0.4, WHITE);
    }
  }
  roundabout(rb) {
    const P = rb.path;
    this.strip(P, -(rb.rOut - rb.rIn) / 2 + 0.25, 0.16, 0, P.len, WHITE);
    this.strip(P, (rb.rOut - rb.rIn) / 2 - 0.25, 0.15, 0, P.len, WHITE, 2, 1.5);
    if (rb.rOut - rb.rIn > 6) this.strip(P, 0, 0.12, 0, P.len, WHITE, 3, 4);
    this.strip(P, -(rb.rOut - rb.rIn) / 2 - 0.1, 0.25, 0, P.len, CURB);
  }
  highway() {
    const ref = null;
    const hw = this.world.hwPath;
    const sOk = (s) => { const p = pathAt(hw, s); return this.world.deckAt(p.x, p.z); };
    let a = 0; while (a < hw.len && !sOk(a)) a += 1;
    let b = hw.len; while (b > 0 && !sOk(b)) b -= 1;
    this.strip(hw, 0.14, 0.13, a, b, YELLOW, 0, 0, ref);
    this.strip(hw, -0.14, 0.13, a, b, YELLOW, 0, 0, ref);
    for (const sd of [1, -1]) {
      this.strip(hw, sd * 3.65, 0.15, a, b, WHITE, 6, 12, ref);
      // Randlinie; entlang Verzögerungs-/Beschleunigungsstreifen als unterbrochener Breitstrich
      const iv = this.world.ramps.filter((r) => r.dir === sd).map((r) => [Math.min(r.hwA, r.hwG), Math.max(r.hwA, r.hwG)]).sort((p, q) => p[0] - q[0]);
      let cur = a;
      for (const [u, v] of iv) {
        const u2 = Math.max(cur, u), v2 = Math.min(b, v);
        if (v2 <= u2) continue;
        this.strip(hw, sd * 7.3, 0.15, cur, u2, WHITE, 0, 0, ref);
        this.strip(hw, sd * 7.45, 0.3, u2, v2, WHITE, 3, 3, ref);
        cur = v2;
      }
      this.strip(hw, sd * 7.3, 0.15, cur, b, WHITE, 0, 0, ref);
    }
    // Rampen (einspurig): Rand außen durchgehend, innen erst ab der Trenninsel
    for (const r of this.world.ramps) {
      const on = (t) => { const p = pathAt(r, t); return this.world.deckAt(p.x, p.z); };
      let e0 = 0; while (e0 < r.len && !on(e0)) e0 += 1;
      let e1 = r.len; while (e1 > 0 && !on(e1)) e1 -= 1;
      const g = r.sGoreArc;
      this.strip(r, 2.7, 0.15, e0, e1, WHITE, 0, 0, ref);
      if (r.exit) this.strip(r, -2.7, 0.15, Math.max(e0, g + 2), e1, WHITE, 0, 0, ref);
      else this.strip(r, -2.7, 0.15, e0, Math.min(e1, g - 2), WHITE, 0, 0, ref);
    }
  }
  pads() {
    const circle = (cx, cz, r, w, color, dashed, y) => {
      const n = Math.ceil(r * 2 * Math.PI / 0.8);
      for (let i = 0; i < n; i++) {
        if (dashed && i % 2) color = color === RED ? WHITE : RED;
        const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
        const p = (a, rr) => [cx + Math.cos(a) * rr, cz + Math.sin(a) * rr];
        this.quad(p(a0, r - w / 2), p(a0, r + w / 2), p(a1, r + w / 2), p(a1, r - w / 2), color, y); // Umlaufsinn nach oben (sonst Rückseite = dunkel)
      }
    };
    // Drag-Strecke: Rand- und Mittellinie, Start- und Ziellinie, Abstandsmarken alle 50 m
    const D = DRAG;
    for (const x of [D.x0 + 0.8, D.x1 - 0.8]) this.box(x, (D.z0 + D.z1) / 2, 0, 1, D.z1 - D.z0 - 4, 0.2, WHITE);
    // rot-weiße Randstreifen vor den Reifenwänden (je 1 m)
    for (let z = D.z0; z < D.z1 - 2; z++) for (const x of [D.x0 + 0.3, D.x1 - 0.3]) this.box(x, z + 0.5, 0, 1, 1, 0.5, z % 2 ? RED : WHITE);
    this.box(D.cx, (D.startZ + D.z1) / 2, 0, 1, D.z1 - D.startZ - 6, 0.25, YELLOW);
    for (const [z, w] of [[D.startZ, 0.6], [D.finishZ, 0.6]]) this.box(D.cx, z, 1, 0, D.x1 - D.x0 - 1.6, w, WHITE);
    for (let z = D.startZ + 50; z < D.finishZ; z += 50) for (const x of D.lanes) this.box(x, z, 1, 0, 1.2, 0.3, WHITE);
    for (let z = D.finishZ + 4; z < D.z1 - 6; z += 4) this.box(D.cx, z, 1, 0, D.x1 - D.x0 - 3, 0.15, z % 8 ? WHITE : RED);
    const dp = this.world.driftPad;
    circle(dp.x - 20, dp.z, 12, 0.25, WHITE, false, GROUND + 0.4);
    circle(dp.x + 20, dp.z, 12, 0.25, WHITE, false, GROUND + 0.4);
    circle(dp.x, dp.z, 31, 0.5, RED, true, GROUND + 0.4);
    const sm = this.world.summit;
    if (sm) circle(sm.x, sm.z, 10, 0.25, WHITE, false, sm.y + 0.4);
  }
  parking(L) {
    const alongX = L.x1 - L.x0 >= L.z1 - L.z0;
    if (alongX) {
      for (let x = L.x0 + 1; x < L.x1 - 1; x += 2.6) for (const z of [L.z0 + 2.5, L.z1 - 2.5]) this.box(x, z, 0, 1, 5, 0.12, WHITE);
    } else {
      for (let z = L.z0 + 1; z < L.z1 - 1; z += 2.6) for (const x of [L.x0 + 2.5, L.x1 - 2.5]) this.box(x, z, 1, 0, 5, 0.12, WHITE);
    }
  }
}
