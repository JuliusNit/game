// Zielbogen: schwarz-weiß karierter Bogen über der Ziellinie (Straßenrennen, Straßen-Drift, Drag), 24 Voxel/m.
// Die Füße stehen neben der Fahrbahn, dazwischen eine schwarz-weiße Ziellinie quer über die Straße.
import * as THREE from 'three';
import { VoxGrid, MATERIALS } from './voxel.js';
import { resolve, carBody, writeCar, knock } from './physics.js';
import { masten } from './rennbarriere.js';

const V = 24, DICK = 1, TIEF = 1, KARO = 0.5;   // Voxel/m, Dicke und Tiefe des Bogens, Kantenlänge der Karos
const BEIN = 2.4, UNTER = 0.5;                  // gerades Stück der Füße, Stück im Boden (Bordstein, Gefälle)
const WEIT = 8, MAX = 11.5;                     // ab dieser Breite je Seite vermutlich Kreuzung; größte Breite je Seite
const LINIE = 2;                                // Tiefe der Ziellinie
const WEISS = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.22 });   // auch nachts gut zu sehen
const PAL = [, { color: 0xf4f4f4, group: 'weiss', jitter: 0.02 }, { color: 0x141416, jitter: 0.02 }];

// Breite der Fahrbahn links/rechts am letzten Punkt der Strecke (pts mit x, z, y); Gehwege auf Brücken zählen nicht mit.
// Endet die Strecke in einer Kreuzung oder Einmündung, gilt die Breite kurz davor.
export function breite(world, pts) {
  const n = pts.length, mess = (i) => {
    const c = pts[i], a = pts[Math.max(0, i - 3)], b = pts[Math.min(n - 1, i + 3)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
    const y = world.topAt(c.x, c.z, (c.y ?? 14) + 0.5);
    return [-1, 1].map((sg) => {
      let e = 1;
      for (let t = 0.25, gap = 0; t < 18; t += 0.25) { const x = c.x - dz * t * sg, z = c.z + dx * t * sg; if (world.isRoad(x, z, y) && !world.deckGehweg?.(x, z, y + 0.3)) { e = t; gap = 0; } else if ((gap += 0.25) > 3) break; }
      return e + 0.15;
    });
  };
  const w = mess(n - 1);
  for (let i = n - 2; i >= Math.max(3, n - 13); i--) { const q = mess(i); for (const k of [0, 1]) if (w[k] > WEIT) w[k] = Math.max(2.5, Math.min(w[k], q[k])); }
  return w.map((v) => Math.min(v, MAX));
}
// steht zwischen den Füßen ein Mast (Laterne, Ampel) im Weg des Bogens?
export const mastImWeg = (world, g, l, r) => masten(world).some((p) => {
  const dx = p.x - g.x, dz = p.z - g.z; if (Math.abs(dx) > 30 || Math.abs(dz) > 30 || Math.abs(p.y - g.y) > 3) return false;
  const q = dx * g.rx + dz * g.rz; return q > -l && q < r && Math.abs(dx * g.dx + dz * g.dz) < 1;
});
// Platz für den Fuß neben der Fahrbahn: ab w Meter neben der Mitte nach außen, frei von Häusern, Laternen und Ampeln
export function fuss(world, g, sg, w) {
  const H = DICK / 2, at = (o, t) => [g.x + g.rx * o * sg + g.dx * t, g.z + g.rz * o * sg + g.dz * t];
  const nah = masten(world).filter((p) => Math.hypot(p.x - g.x, p.z - g.z) < 30 && Math.abs(p.y - g.y) < 3);
  const frei = (o) => {
    for (const q of [-H, 0, H]) for (const t of [-H, 0, H]) { const [x, z] = at(o + q, t); if (Math.abs(world.topAt(x, z, g.y + 6) - g.y) > UNTER - 0.1) return false; }
    return nah.every((p) => { const dx = p.x - g.x, dz = p.z - g.z; return Math.abs((dx * g.rx + dz * g.rz) * sg - o) > H + 0.2 || Math.abs(dx * g.dx + dz * g.dz) > H + 0.2; });
  };
  for (let d = 0; d <= 3; d += 0.1) if (frei(w + H + 0.25 + d)) return { o: w + H + 0.25 + d, frei: true };
  for (let d = 0.1; d <= 2; d += 0.1) if (frei(w + H + 0.25 - d)) return { o: w + H + 0.25 - d, frei: true };   // enge Gasse: Fuß am Rand auf der Fahrbahn
  return { o: w + H + 0.25, frei: false };
}

// Bogen mit Fußabstand sp (Mitte bis Mitte), lokal x quer zur Straße, Mitte = 0, y = 0 Fahrbahn
function form(sp) {
  const a = sp / 2, b = Math.max(2.6, Math.min(5, a * 0.6)), P = [];
  for (let y = -UNTER; y < BEIN; y += 0.02) P.push([-a, y]);
  for (let k = 0; k <= 1200; k++) { const t = Math.PI * (1 - k / 1200); P.push([a * Math.cos(t), BEIN + b * Math.sin(t)]); }
  for (let y = BEIN; y > -UNTER; y -= 0.02) P.push([a, y]);
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum[cum.length - 1], n = Math.round(L / KARO / 2) * 2 + 1, cell = L / n;   // ungerade Zahl: beide Seiten spiegelgleich
  const W = Math.ceil((sp + DICK) * V) + 2, Hh = Math.ceil((UNTER + BEIN + b + DICK / 2) * V) + 2, D = TIEF * V;
  const G = new VoxGrid(W, Hh, D), S = Math.ceil(L * V * 3), R = DICK * V * 2;
  for (let k = 0, i = 1; k <= S; k++) {
    const s = L * k / S; while (i < P.length - 1 && cum[i] < s) i++;
    const A = P[i - 1], B = P[i], d = cum[i] - cum[i - 1] || 1, f = Math.min(1, (s - cum[i - 1]) / d), tx = (B[0] - A[0]) / d, ty = (B[1] - A[1]) / d;
    const x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, c = Math.min(n - 1, Math.floor(s / cell));
    for (let q = 0; q < R; q++) {
      const r = (q + 0.5) / R * DICK - DICK / 2, u = Math.floor((x - ty * r) * V + W / 2), v = Math.floor((y + tx * r + UNTER) * V), kr = c + (r > 0 ? 1 : 0);
      if (G.get(u, v, 0)) continue;
      for (let z = 0; z < D; z++) G.set(u, v, z, (kr + (z >= D / 2 ? 1 : 0)) % 2 ? 2 : 1);
    }
  }
  return G.greedy(PAL, 1 / V, [-W / 2 / V, -UNTER, -TIEF / 2]);
}
const mesh = (geos, schatten) => Object.entries(geos).map(([k, geo]) => { const m = new THREE.Mesh(geo, k === 'weiss' ? WEISS : MATERIALS[k]); m.castShadow = schatten; m.receiveShadow = true; return m; });

export class Zielbogen {
  // g: Tor aus gateAt (Punkt, Fahrtrichtung, Breite links/rechts)
  constructor(g, world, scene) {
    this.g = g; this.scene = scene;
    const l = this.l = fuss(world, g, -1, g.wl), r = this.r = fuss(world, g, 1, g.wr);
    this.beine = [-l.o, r.o].map((o) => ({ x: g.x + g.rx * o, z: g.z + g.rz * o }));
    const grp = this.group = new THREE.Group(), bogen = new THREE.Group();
    bogen.add(...mesh(form(l.o + r.o), true)); bogen.position.x = (r.o - l.o) / 2;
    // Ziellinie: Karos quer über die Fahrbahn
    const W = Math.round((g.wl + g.wr) * 16), D = LINIE * 16, c = KARO * 16, vg = new VoxGrid(W, 1, D);
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) vg.set(x, 0, z, (Math.floor(x / c) + Math.floor(z / c)) % 2 ? 2 : 1);
    this.linie = new THREE.Group(); this.linie.add(...mesh(vg.greedy(PAL, 1 / 16, [-g.wl, 0, -LINIE / 2]), false));
    // folgt dem Gefälle der Straße
    const hoehe = (t) => world.topAt(g.x + g.dx * t, g.z + g.dz * t, g.y + 0.5), va = hoehe(1.5), hi = hoehe(-1.5);
    this.linie.position.y = Math.max(0, (va + hi) / 2 - g.y) + 0.02;
    if (Math.abs(va - hi) < 0.8) this.linie.rotation.x = Math.atan2(va - hi, 3);
    grp.add(bogen, this.linie);
    grp.position.set(g.x, g.y, g.z);
    grp.rotation.y = Math.atan2(-g.dx, -g.dz);   // lokales +x = rechts in Fahrtrichtung, +z zum Fahrer
    scene.add(grp);
  }
  // Fußgänger laufen nicht durch die Füße
  nah(x, z) { return this.beine.some((b) => Math.hypot(b.x - x, b.z - z) < 1.1); }
  // Auto stößt an die Füße (rund gerechnet); gibt die Stärke des Stoßes zurück
  collide(car) {
    if (Math.abs(car.y - this.g.y) > 4) return 0;
    let hit = 0;
    for (const p of this.beine) {
      if (Math.abs(p.x - car.x) > 5 || Math.abs(p.z - car.z) > 5) continue;
      const B = carBody(car), s = Math.sin(B.h), c = Math.cos(B.h), dx = p.x - B.x, dz = p.z - B.z;
      const f = dx * s + dz * c, q = dx * c - dz * s, cf = Math.max(-B.hl, Math.min(B.hl, f)), cq = Math.max(-B.hw, Math.min(B.hw, q));
      let ef = cf - f, eq = cq - q, d = Math.hypot(ef, eq), tief;   // vom Fuß zum nächsten Punkt des Autos
      if (d > DICK * 0.55) continue;
      if (d > 1e-4) { ef /= d; eq /= d; tief = DICK * 0.55 - d; }
      else if (B.hl - Math.abs(f) < B.hw - Math.abs(q)) { ef = -Math.sign(f) || -1; eq = 0; tief = B.hl - Math.abs(f) + DICK * 0.55; }
      else { ef = 0; eq = -Math.sign(q) || -1; tief = B.hw - Math.abs(q) + DICK * 0.55; }
      const nx = s * ef + c * eq, nz = c * ef - s * eq, vx = B.vx, vz = B.vz;
      resolve({ x: p.x, z: p.z, m: Infinity, I: Infinity, vx: 0, vz: 0, w: 0 }, B, { nx, nz, depth: 0, px: B.x + s * cf + c * cq, pz: B.z + c * cf - s * cq }, 0.15, 0.2, false);
      B.x += nx * tief; B.z += nz * tief;
      writeCar(car, B);
      hit = Math.max(hit, Math.hypot(B.vx - vx, B.vz - vz));
    }
    if (hit > 0.5) knock(car, hit);
    return hit;
  }
  dispose() { this.scene.remove(this.group); this.group.traverse((o) => o.isMesh && o.geometry.dispose()); }
}
