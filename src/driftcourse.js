// Drift-Strecken: Pylonen-Parcours (Driftplatz) und Kreisel-Runden (Sternplatz).
// Die Strecke ist eine geschlossene Linie (1 m Abstand) mit halber Breite w. Pylonen stehen an beiden
// Rändern, Tore (lila Pylonen + lila Linie) müssen der Reihe nach durchfahren werden.
// Pylonen sind echte Voxel (16 je Meter): 9×9 Grundplatte, Kegel 11 Voxel hoch mit zwei weißen Bändern.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';

const VOX = 1 / 16;

// Catmull-Rom durch geschlossene Wegpunkte, gleichmäßig neu abgetastet (Schritt ~1 m)
export function closedSpline(P, step = 1) {
  const dense = [];
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let t = 0; t < 1; t += 0.05) {
      const t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  return resample(dense, step, true);
}
function resample(pts, step, closed) {
  const src = closed ? [...pts, pts[0]] : pts;
  const out = [{ ...src[0] }];
  let carry = 0;
  for (let i = 1; i < src.length; i++) {
    const a = src[i - 1], b = src[i], L = Math.hypot(b.x - a.x, b.z - a.z);
    let s = step - carry;
    while (s <= L) { out.push({ x: a.x + (b.x - a.x) * s / L, z: a.z + (b.z - a.z) * s / L }); s += step; }
    carry = L - (s - step);
  }
  if (closed && Math.hypot(out[out.length - 1].x - out[0].x, out[out.length - 1].z - out[0].z) < step * 0.5) out.pop();
  return out;
}

// Strecken-Definitionen
// offene Strecke (Navi-Route) im festen Abstand, Höhe wird mitgeführt
export function resampleOpen(pts, step = 1) {
  const out = [{ x: pts[0].x, z: pts[0].z, y: pts[0].y }];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (L < 1e-6) continue;
    let s = step - carry;
    while (s <= L) { const t = s / L; out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: (a.y ?? 14) + ((b.y ?? 14) - (a.y ?? 14)) * t }); s += step; }
    carry = L - (s - step);
  }
  return out;
}

export const COURSES = {
  // Driftplatz (x 31–111, z 263–337): Start Ost → Slalom (3 Pylonen) → Haarnadel West → Donut (360°) → Haarnadel Ost
  Driftplatz: {
    w: 3.5, laps: 2, limit: 100, gateEvery: 22,
    pts: [[91, 289.5], [80, 293.2], [66, 284.8], [53, 293.4], [44, 293.6], [38.9, 296.4], [36, 303], [38.9, 310.1], [46, 313],
      [62, 312.5], [74, 312], [82, 316], [83, 324], [74, 330], [65.5, 325.5], [66, 316], [76, 311.5],
      [90, 312], [100.1, 308.6], [103.5, 300.5], [100.1, 292.4]],
    pivots: [[80, 289], [66, 289], [53.5, 288.3], [74, 321]],   // Slalom-Pylonen und Donut-Mitte
    bounds: { x0: 32, z0: 264, x1: 110, z1: 336 },
  },
  // Sternplatz-Kreisel: 3 Runden auf dem Ring, in Fahrtrichtung des Verkehrs
  ring: { laps: 3, limit: 75, gateEvery: 16 },
};

export function buildCourse(spot, world) {
  let route, D;
  if (spot.ring) {
    const rb = spot.ring;
    D = { ...COURSES.ring, w: (rb.rOut - rb.rIn) / 2, pivots: [] };
    route = resample(rb.path.pts.map((p) => ({ x: p.x, z: p.z })), 1, true);
    // Start am Kreiselpunkt, der dem lila Kreis am nächsten liegt
    let bi = 0, bd = 1e9;
    for (const [i, p] of route.entries()) { const d = Math.hypot(p.x - spot.x, p.z - spot.z); if (d < bd) { bd = d; bi = i; } }
    route = [...route.slice(bi), ...route.slice(0, bi)];
  } else {
    D = spot.def || COURSES[spot.name];   // eigener Parcours (neue Welt: strecken.js) oder einer der alten
    route = closedSpline(D.pts.map(([x, z]) => ({ x, z })));
  }
  const n = route.length;
  for (const [i, p] of route.entries()) {
    const a = route[(i - 1 + n) % n], b = route[(i + 1) % n];
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    p.tx = (b.x - a.x) / L; p.tz = (b.z - a.z) / L; p.s = i;
    p.y = world.topAt(p.x, p.z, -100);
  }
  const w = D.w;
  // kürzester Abstand eines Punkts zur ganzen Strecke
  const distAll = (x, z) => { let m = 1e9; for (const p of route) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); };
  const inB = (x, z) => !D.bounds || (x > D.bounds.x0 && x < D.bounds.x1 && z > D.bounds.z0 && z < D.bounds.z1);
  // Tore: gleichmäßig verteilt, das erste kurz hinter dem Start
  const nG = Math.max(3, Math.round(n / D.gateEvery));
  const gates = [];
  for (let k = 0; k < nG; k++) {
    const i = Math.round(4 + k * n / nG) % n, p = route[i];
    gates.push({ i, x: p.x, z: p.z, y: p.y, dx: p.tx, dz: p.tz, rx: -p.tz, rz: p.tx, k });
  }
  // Pylonen: Rand alle 6 m (nicht, wo ein anderer Streckenteil liegt), Tor-Pylonen lila, Slalom-/Donut-Pylonen
  const cones = [];
  const off = w + 0.5;
  const add = (x, z, purple, pivot) => {
    if (!inB(x, z)) return;
    if (!pivot && distAll(x, z) < off - 0.2) return;             // liegt auf einem anderen Streckenteil
    if (cones.some((c) => Math.hypot(c.x - x, c.z - z) < 2.2)) return;
    cones.push({ x, z, y: world.topAt(x, z, -100), purple });
  };
  for (const g of gates) for (const sd of [-1, 1]) add(g.x + g.rx * off * sd, g.z + g.rz * off * sd, true);
  for (const [x, z] of D.pivots) add(x, z, false, true);
  for (let i = 0; i < n; i += 6) {
    const p = route[i];
    for (const sd of [-1, 1]) {
      const x = p.x - p.tz * off * sd, z = p.z + p.tx * off * sd;
      add(x, z, false);
    }
  }
  return { route, n, w, laps: D.laps, limit: D.limit, gates, cones };
}

// Lage zur Strecke: Index des nächsten Punkts im Fenster [s-6, s+25] und seitlicher Abstand (rechts +)
export function locate(C, sAbs, x, z) {
  let best = sAbs, bd = 1e9;
  for (let d = -6; d <= 25; d++) {
    const s = sAbs + d;
    if (C.open && (s < 0 || s > C.n - 1)) continue;
    const p = C.route[((Math.round(s) % C.n) + C.n) % C.n];
    const dd = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (dd < bd) { bd = dd; best = Math.round(s); }
  }
  const p = C.route[((best % C.n) + C.n) % C.n];
  const ax = x - p.x, az = z - p.z;
  const along = ax * p.tx + az * p.tz;
  return { s: best + Math.max(-0.5, Math.min(0.5, along)), off: ax * -p.tz + az * p.tx, d: Math.sqrt(bd) };
}

// ---------------------------------------------------------------- Modelle
let coneGeo = null;
function coneGeometry(purple) {
  coneGeo = coneGeo || {};
  if (coneGeo[purple]) return coneGeo[purple];
  const S = 9, H = 12, vg = new VoxGrid(S, H, S);
  const pal = [, { color: 0x2a2a2a, jitter: 0.03 }, { color: purple ? 0xa35cf0 : 0xff6a13, jitter: 0.03 }, { color: 0xf2f2f2, jitter: 0.02 }];
  for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) vg.set(x, 0, z, 1);  // Grundplatte 9×9×1
  for (let y = 1; y < H; y++) {
    const r = 3.4 - (y - 1) * 0.27;                                            // Kegel verjüngt sich
    const band = y === 4 || y === 5 || y === 8;
    for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) if (Math.hypot(x - 4, z - 4) <= r) vg.set(x, y, z, band ? 3 : 2);
  }
  const g = vg.mesh(pal, VOX, [-4.5 * VOX, 0, -4.5 * VOX]);
  coneGeo[purple] = g.solid;
  return g.solid;
}

// Pylonen als zwei InstancedMeshes (orange, lila); umgefahrene fliegen und bleiben liegen
export class ConeField {
  constructor(cones, parent) {
    this.cones = cones;
    this.parent = parent;
    this.meshes = [false, true].map((purple) => {
      const list = cones.filter((c) => !!c.purple === purple);
      const m = new THREE.InstancedMesh(coneGeometry(purple), new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, list.length));
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      list.forEach((c, i) => { c.mesh = m; c.ii = i; });
      m.count = list.length;
      parent.add(m);
      return m;
    });
    this.o = new THREE.Object3D();
    for (const c of cones) { c.hit = false; c.fly = null; c.rx = 0; c.rz = 0; c.ry = Math.random() * 6.28; c.py = c.y; this.write(c); }
    for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;
  }
  write(c) {
    this.o.position.set(c.x, c.py, c.z);
    this.o.rotation.set(c.rx, c.ry, c.rz);
    this.o.updateMatrix();
    c.mesh.setMatrixAt(c.ii, this.o.matrix);
    c.mesh.instanceMatrix.needsUpdate = true;
  }
  // Auto (Mitte, Kurs, Geschwindigkeit) gegen stehende Pylonen; gibt die Zahl neu umgefahrener zurück
  collide(car, vx, vz, dt) {
    let hits = 0;
    const s = Math.sin(car.heading), c = Math.cos(car.heading);
    for (const k of this.cones) {
      if (k.fly) { this.fly(k, dt); continue; }
      if (k.hit) continue;
      const dx = k.x - car.x, dz = k.z - car.z;
      if (dx * dx + dz * dz > 9) continue;
      const f = dx * s + dz * c, l = dx * c - dz * s;          // vorwärts / links im Auto
      if (Math.abs(f) < 2.3 && Math.abs(l) < 1.12) {
        k.hit = true; hits++;
        let sp = Math.hypot(vx, vz);
        if (sp > 25) { vx *= 25 / sp; vz *= 25 / sp; sp = 25; }   // Sprünge (Neustart, Teleport) nicht als Tempo werten
        k.fly = { vx: vx * 0.6 + (dx / (Math.hypot(dx, dz) || 1)) * 2, vy: 2 + sp * 0.12, vz: vz * 0.6 + (dz / (Math.hypot(dx, dz) || 1)) * 2, spin: 6 + sp * 0.4, t: 0 };
      }
    }
    return hits;
  }
  fly(k, dt) {
    const F = k.fly;
    F.t += dt; F.vy -= 9.8 * dt;
    k.x += F.vx * dt; k.z += F.vz * dt; k.py += F.vy * dt;
    k.rx += F.spin * dt;
    if (k.py <= k.y && F.vy < 0) {
      k.py = k.y + 0.27; F.vy = Math.abs(F.vy) * 0.25; F.vx *= 0.5; F.vz *= 0.5; F.spin *= 0.5;
      if (Math.hypot(F.vx, F.vz) < 0.8 || F.t > 3) { k.fly = null; k.rx = Math.PI / 2 + 0.28; k.ry = Math.atan2(F.vx, F.vz); k.rz = 0; }
    }
    this.write(k);
  }
  dispose() { for (const m of this.meshes) { this.parent.remove(m); m.material.dispose(); m.dispose(); } }
}

// Tor-Linie (lila, 1 Voxel hoch, 0,5 m tief) quer über die Strecke
export function buildGateLine(g, w) {
  const W = Math.round(w * 2 * 16), D = 8, vg = new VoxGrid(W, 1, D);
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) vg.set(x, 0, z, ((x >> 3) + (z >> 3)) % 2 ? 2 : 1);
  const pal = [, { color: 0xb06bff, group: 'glow', jitter: 0 }, { color: 0xe9dbff, group: 'glow', jitter: 0 }];
  const grp = geometriesToGroup(vg.mesh(pal, VOX, [-w, 0, -D / 32]), { castShadow: false });
  grp.position.set(g.x, g.y + 0.02, g.z);
  grp.rotation.y = Math.atan2(-g.dx, -g.dz);
  return grp;
}
