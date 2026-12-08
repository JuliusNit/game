// Belebte Welt: Gleise + Zug + Bahnübergang, Ampeln, Fußgänger, Kakteen.
import * as THREE from 'three';
import { VoxGrid, MATERIALS, hash3, geometriesToGroup } from './voxel.js';
import { GROUND, CLS } from './geo.js';
import { buildPerson, animatePerson } from './interior.js';
import { boxContact, resolve, carBody, writeCar, knock } from './physics.js';

const FINE = 0.125;
const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, ...extra });
pal(1, 0x5a4636, { jitter: 0.12 });  // Schwelle Holz
pal(2, 0x9aa0a6, { jitter: 0.04 });  // Schiene
pal(3, 0x2c2f33, { jitter: 0.04 });  // Ampel Gehäuse / Mast
pal(4, 0x3b8f3a, { jitter: 0.1 });   // Kaktus
pal(5, 0x2f7330, { jitter: 0.1 });
pal(6, 0xe8d36a, { jitter: 0.05 });  // Kaktusblüte
pal(7, 0xd0d3d6, { jitter: 0.03 });  // Schranke weiß
pal(8, 0xc0392b, { jitter: 0.03 });  // Schranke rot
pal(9, 0xffd23f, { jitter: 0.03 });  // Warnschild

function instanced(scene, geos, count, shadow = true) {
  const out = [];
  for (const k of Object.keys(geos)) {
    const m = new THREE.InstancedMesh(geos[k], MATERIALS[k], Math.max(1, count));
    m.castShadow = shadow && k !== 'glow'; m.receiveShadow = true; m.count = count;
    m.frustumCulled = false;
    scene.add(m); out.push(m);
  }
  return out;
}
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
const mtx = (x, y, z, r) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, r), one);

// Punkt auf Pfad bei Bogenlänge s
export function pathAt(path, s) {
  const pts = path.pts;
  let lo = 0, hi = pts.length - 1;
  if (s <= 0) return pts[0];
  if (s >= pts[hi].s) return pts[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s < s) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], t = (s - a.s) / Math.max(1e-6, b.s - a.s);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, tx: a.tx, tz: a.tz, nx: a.nx, nz: a.nz, s };
}

function trackModel() {
  // 2 m Gleisstück: 3 Schwellen + 2 Schienen (Spur 1,435 m)
  const g = new VoxGrid(22, 2, 16);
  for (const z of [1, 6, 11]) g.box(0, 0, z, 21, 0, z + 2, 1);
  for (const x of [5, 16]) g.box(x, 1, 0, x, 1, 15, 2);
  return g.greedy(PAL, FINE, [-11 * FINE, 0, -8 * FINE]);
}
function cactusModel(v) {
  const h = 18 + v * 6;
  const g = new VoxGrid(14, h + 2, 6);
  g.box(5, 0, 1, 8, h, 4, 4);
  for (let y = 0; y <= h; y += 2) g.set(6, y, 0, 5);
  const arm = (x0, dir, y0, len) => {
    for (let i = 0; i < 4; i++) g.box(x0 + dir * i, y0, 2, x0 + dir * i, y0 + 2, 3, 4);
    const ax = x0 + dir * 3; g.box(Math.min(ax, ax + dir), y0, 2, Math.max(ax, ax + dir), y0 + len, 3, 5);
  };
  arm(9, 1, 7 + v, 7); if (v !== 1) arm(4, -1, 10 - v, 6);
  g.set(6, h + 1, 2, 6); g.set(7, h + 1, 3, 6);
  return g.mesh(PAL, FINE, [-7 * FINE, 0, -3 * FINE]);
}
function lightPoleModel() {
  const g = new VoxGrid(6, 34, 6);
  g.box(2, 0, 2, 3, 33, 3, 3);        // Mast
  g.box(1, 24, 3, 4, 33, 5, 3);       // Gehäuse (zeigt nach +z)
  return g.mesh(PAL, FINE, [-3 * FINE, 0, -3 * FINE]);
}

// ---------- Gleise ----------
export class Railway {
  constructor(scene, world) {
    const path = world.railPath;
    const mats = [];
    for (let s = 1; s < path.len; s += 2) {
      const p = pathAt(path, s);
      if (p.x < 1 || p.x > 639) continue;
      mats.push(mtx(p.x, world.topAt(p.x, p.z, -100) - (world.isRoad(p.x, p.z, -100) ? 0.12 : 0), p.z, Math.atan2(p.tx, p.tz)));
    }
    const ms = instanced(scene, trackModel(), mats.length, false);
    for (const m of ms) { mats.forEach((mt, i) => m.setMatrixAt(i, mt)); m.instanceMatrix.needsUpdate = true; }
  }
}

// ---------- Zug ----------
function buildTrain() {
  const pl = [];
  const P2 = (id, c, e = {}) => (pl[id] = { color: c, ...e });
  P2(1, 0xc0392b, { jitter: 0.04 }); P2(2, 0x2b2f36, { jitter: 0.04 }); P2(3, 0x9fc6e0, { jitter: 0.02, group: 'lit' });
  P2(4, 0xe9e4d8, { jitter: 0.03 }); P2(5, 0x1d1f22, { jitter: 0.04 }); P2(6, 0xfff3b0, { group: 'glow' }); P2(7, 0x7f8c8d, { jitter: 0.05 });
  const S = 0.25;
  const car = (loco) => {
    const L = loco ? 56 : 64, W = 12, Hh = 16;
    const g = new VoxGrid(W, Hh, L);
    g.box(1, 0, 4, W - 2, 2, 9, 5); g.box(1, 0, L - 10, W - 2, 2, L - 5, 5);  // Drehgestelle
    for (const z of [5, 8, L - 9, L - 6]) { g.box(0, 0, z, 0, 1, z + 1, 7); g.box(W - 1, 0, z, W - 1, 1, z + 1, 7); }
    g.box(0, 3, 0, W - 1, 3, L - 1, 2);           // Rahmen
    g.box(0, 4, 0, W - 1, Hh - 3, L - 1, loco ? 1 : 4);
    g.box(1, Hh - 2, 1, W - 2, Hh - 2, L - 2, 7);  // Dach
    g.box(0, 6, 0, W - 1, 6, L - 1, loco ? 4 : 1); // Zierstreifen
    // Fenster
    for (let z = 4; z < L - 4; z += 5) { g.box(0, 9, z, 0, 11, z + 2, 3); g.box(W - 1, 9, z, W - 1, 11, z + 2, 3); }
    if (loco) { g.box(2, 8, L - 1, W - 3, 11, L - 1, 3); g.box(2, 5, L - 1, 3, 5, L - 1, 6); g.box(W - 4, 5, L - 1, W - 3, 5, L - 1, 6); }
    return { geo: g.mesh(pl, S, [-W / 2 * S, 0.35, -L / 2 * S]), len: L * S };
  };
  return { loco: car(true), wagon: car(false) };
}

export class Train {
  constructor(scene, world) {
    this.world = world; this.path = world.railPath;
    const models = buildTrain();
    this.cars = [];
    const n = 4;
    let off = 0;
    for (let i = 0; i < n; i++) {
      const m = i === 0 ? models.loco : models.wagon;
      const g = geometriesToGroup(m.geo);
      scene.add(g);
      this.cars.push({ g, len: m.len, off });
      off += m.len + 0.8;
    }
    this.total = off;
    this.s = 40; this.dir = 1; this.speed = 0; this.wait = 0; this.maxSpeed = 19;
    this.crossing = world.railCrossing;
    // Bahnübergang: Schranken
    // Schranke über eine ganze Boulevard-Richtungsfahrbahn (9 m)
    const AL = 72;
    const sb = new VoxGrid(2, 2, AL);
    sb.box(0, 0, 0, 1, 1, AL - 1, 7); for (let z = 0; z < AL; z += 8) sb.box(0, 0, z, 1, 1, z + 3, 8);
    const post = new VoxGrid(4, 10, 4); post.box(1, 0, 1, 2, 9, 2, 3); post.box(0, 7, 0, 3, 9, 0, 9);
    const geoArm = sb.mesh(PAL, FINE, [-FINE, -FINE, 0]);
    const geoPost = post.mesh(PAL, FINE, [-2 * FINE, 0, -2 * FINE]);
    this.barriers = [];
    const c = this.crossing;
    if (c) {
      const post = CLS.boulevard.half + 1.2;
      for (const [side, dz] of [[-1, -5], [1, 5]]) {
        const base = new THREE.Group();
        base.position.set(c.x + side * post, world.topAt(c.x + side * post, c.z + dz, -100), c.z + dz);
        base.add(geometriesToGroup(geoPost));
        const pivot = new THREE.Group(); pivot.position.set(0, 1.0, 0);
        pivot.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        const hinge = new THREE.Group(); pivot.add(hinge);
        hinge.add(geometriesToGroup(geoArm));
        base.add(pivot);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.1), new THREE.MeshBasicMaterial({ color: 0x330000 }));
        lamp.position.set(0, 1.05, dz < 0 ? -0.3 : 0.3); base.add(lamp);
        scene.add(base);
        this.barriers.push({ hinge, lamp, ang: 0 });
      }
    }
  }
  update(dt, t) {
    const L = this.path.len;
    if (this.wait > 0) { this.wait -= dt; this.speed = 0; }
    else {
      this.speed += (this.maxSpeed - this.speed) * Math.min(1, dt * 0.3);
      this.s += this.dir * this.speed * dt;
      if (this.dir > 0 && this.s > L + 30) { this.dir = -1; this.wait = 12; }
      if (this.dir < 0 && this.s < -this.total - 30) { this.dir = 1; this.wait = 12; }
    }
    // Wagen: Lok immer vorn in Fahrtrichtung
    this.boxes = [];
    for (const c of this.cars) {
      const sc = this.s - this.dir * (c.off + c.len / 2);
      const a = pathAt(this.path, sc + c.len * 0.35), b = pathAt(this.path, sc - c.len * 0.35);
      const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = (a.y + b.y) / 2;
      let h = Math.atan2(a.x - b.x, a.z - b.z);
      if (this.dir < 0) h += Math.PI;
      c.g.position.set(x, y, z);
      c.g.rotation.set(0, h, 0);
      c.g.visible = sc > -5 && sc < L + 5;
      this.boxes.push({ x, z, y, h, len: c.len });
    }
    // Schranken schließen, wenn der Zug nahe ist
    if (this.crossing) {
      const near = this.boxes.some((b) => Math.abs(b.x - this.crossing.x) < 120 + b.len);
      for (const br of this.barriers) {
        br.ang += ((near ? 0 : 1.45) - br.ang) * Math.min(1, dt * 2);
        br.hinge.rotation.x = -br.ang;
        br.lamp.material.color.setHex(near && Math.floor(t * 3) % 2 ? 0xff2a1a : 0x330000);
      }
      this.closed = near;
    }
  }
  // Kollision mit Auto (Spieler/Polizei)
  // Der Zug hat praktisch unendliche Masse: er wird nicht gebremst, das Auto bekommt
  // den vollen Stoß am Kontaktpunkt (wird mitgerissen und dreht sich).
  collide(car, onHit) {
    let hit = false;
    for (const b of this.boxes || []) {
      if (car.y > b.y + 4 || Math.abs(car.x - b.x) > b.len / 2 + 5 || Math.abs(car.z - b.z) > b.len / 2 + 5) continue;
      const T = { x: b.x, z: b.z, h: b.h, hw: 1.5, hl: b.len / 2, m: Infinity, I: Infinity,
        vx: Math.sin(b.h) * this.speed, vz: Math.cos(b.h) * this.speed, w: 0 };
      const A = carBody(car);
      const ct = boxContact(T, A);
      if (!ct) continue;
      const v0x = A.vx, v0z = A.vz;
      const j = resolve(T, A, ct, 0.2, 0.6);
      writeCar(car, A);
      if (j > 0) {
        const dv = Math.hypot(A.vx - v0x, A.vz - v0z);
        knock(car, dv);
        if (dv > 2) { hit = true; onHit && onHit(dv); }
      }
    }
    return hit;
  }
}

// ---------- Ampeln ----------
// Je Ampelkreuzung des Straßengraphen zwei Phasen (Arme in ähnlicher Richtung gemeinsam).
const CYCLE = 18;
export function lightState(node, phase, t) {
  const p = (t + (node.off || 0)) % CYCLE;
  if (phase === 0) return p < 6 ? 'g' : p < 8 ? 'y' : 'r';
  return p >= 9 && p < 15 ? 'g' : p >= 15 && p < 17 ? 'y' : 'r';
}
export class TrafficLights {
  constructor(scene, world) {
    this.world = world;
    const heads = [];
    for (const n of world.graph.nodes) {
      if (!n.lights) continue;
      for (const arm of n.edges) {
        const e = arm.e, P = e.path, L = P.len;
        const dir = arm.end === 1 ? 1 : -1;          // Fahrtrichtung der ankommenden Spur
        const s = arm.end === 1 ? L - n.clear - 4.2 : n.clear + 4.2;
        if (s < 0 || s > L) continue;
        const p = pathAt(P, s);
        const lat = (e.half + 1.0) * dir;
        const px = p.x + p.nx * lat, pz = p.z + p.nz * lat;
        if (world.isRoad(px, pz, GROUND)) continue;
        heads.push({ node: n, phase: arm.phase || 0, x: px, z: pz, y: world.topAt(px, pz, -100), rot: Math.atan2(-p.tx * dir, -p.tz * dir) });
      }
    }
    this.heads = heads;
    instanced(scene, lightPoleModel(), heads.length).forEach((m) => { heads.forEach((h, i) => m.setMatrixAt(i, mtx(h.x, h.y, h.z, h.rot))); m.instanceMatrix.needsUpdate = true; });
    this.lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.28, 0.08), new THREE.MeshBasicMaterial(), Math.max(1, heads.length * 3));
    this.lamps.frustumCulled = false;
    const col = new THREE.Color();
    heads.forEach((h, i) => {
      for (let k = 0; k < 3; k++) {
        const ly = h.y + 3.95 - k * 0.38;
        const fx = Math.sin(h.rot) * 0.36, fz = Math.cos(h.rot) * 0.36;
        this.lamps.setMatrixAt(i * 3 + k, mtx(h.x + fx, ly, h.z + fz, h.rot));
        this.lamps.setColorAt(i * 3 + k, col.setHex(0x222222));
      }
    });
    scene.add(this.lamps);
    this.t = 0;
  }
  state(node, phase) { return lightState(node, phase, this.t); }
  update(dt) {
    this.t += dt;
    if (!this.heads.length) return;
    const col = new THREE.Color();
    const on = [0xff2a1a, 0xffc21a, 0x2aff5a], off = [0x3a0d0b, 0x3a300b, 0x0b3a14];
    this.heads.forEach((h, i) => {
      const st = this.state(h.node, h.phase);
      const idx = st === 'r' ? 0 : st === 'y' ? 1 : 2;
      for (let k = 0; k < 3; k++) this.lamps.setColorAt(i * 3 + k, col.setHex(k === idx ? on[k] : off[k]));
    });
    this.lamps.instanceColor.needsUpdate = true;
  }
}

// ---------- Kakteen ----------
export class Cacti {
  constructor(scene, world) {
    const groups = [0, 1, 2].map((v) => world.cacti.filter((c) => Math.floor(hash3(c.seed, 2, 2) * 3) === v));
    groups.forEach((list, v) => {
      instanced(scene, cactusModel(v), list.length).forEach((m) => { list.forEach((c, i) => m.setMatrixAt(i, mtx(c.x, c.y, c.z, hash3(c.seed, 1, 1) * 6))); m.instanceMatrix.needsUpdate = true; });
    });
  }
}

// ---------- Fußgänger ----------
const SHIRTS = [0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0x9b59b6, 0xecf0f1, 0x34495e, 0xe67e22, 0x1abc9c, 0xd35400];
const PANTS = [0x2b2f36, 0x34495e, 0x5d4037, 0x1f3a5f, 0x7f8c8d];
const HAIR = [0x3b2a1a, 0x111111, 0xd9a441, 0x7a4b2a, 0xb0b0b0];
const SKIN = [0xe0ac7e, 0xc68642, 0x8d5524, 0xf1c27d, 0xffdbac];
export class Pedestrians {
  constructor(scene, world, count = 26) {
    this.world = world; this.peds = [];
    for (let i = 0; i < count; i++) {
      const g = buildPerson({ shirt: SHIRTS[i % SHIRTS.length], pants: PANTS[i % PANTS.length], hair: HAIR[(i * 3) % HAIR.length], skin: SKIN[(i * 7) % SKIN.length] });
      g.traverse((o) => { if (o.isMesh) { o.castShadow = false; } });
      scene.add(g);
      this.peds.push({ g, t: Math.random() * 10, speed: 1.1 + Math.random() * 0.7, dodge: 0, dvx: 0, dvz: 0 });
    }
    this.placed = false;
  }
  // Gehweg entlang einer Straßenkante nahe dem Spieler wählen
  place(p, px, pz) {
    const near = this.world.graph.edges.filter((e) => { if (e.cls === 'country' || e.len < 16) return false; const m = pathAt(e.path, e.len / 2); return Math.hypot(m.x - px, m.z - pz) < 90; });
    p.g.visible = false; p.e = null;
    for (let tries = 0; tries < 6 && near.length; tries++) {
      const e = near[Math.floor(Math.random() * near.length)];
      const side = Math.random() < 0.5 ? 1 : -1, s = e.a.clear + 2 + Math.random() * Math.max(1, e.len - e.a.clear - e.b.clear - 4);
      if (!this.walk(e, side, s)) continue;
      p.e = e; p.side = side; p.s = s; p.dir = Math.random() < 0.5 ? 1 : -1; p.g.visible = true;
      return;
    }
  }
  walk(e, side, s) {
    const q = pathAt(e.path, s), lat = (e.half + 1.25) * side;
    const x = q.x + q.nx * lat, z = q.z + q.nz * lat;
    if (this.world.isRoad(x, z, GROUND) || this.world.isWater(x, z)) return null;
    const y = this.world.topAt(x, z, -100);
    if (y > GROUND + 1.2 || y < GROUND - 0.5) return null;
    return { x, z, y, h: Math.atan2(q.tx, q.tz) };
  }
  update(dt, player, inCity) {
    for (const p of this.peds) {
      if (!inCity) { p.g.visible = false; continue; }
      if (!p.e || Math.hypot(p.g.position.x - player.x, p.g.position.z - player.z) > 100) { this.place(p, player.x, player.z); if (!p.e) continue; }
      const e = p.e;
      p.s += p.dir * p.speed * dt;
      p.t += dt;
      let r = this.walk(e, p.side, p.s);
      if (!r || p.s < e.a.clear + 1 || p.s > e.len - e.b.clear - 1) { p.dir *= -1; p.s += p.dir * p.speed * dt * 2; r = this.walk(e, p.side, p.s); if (!r) { p.e = null; p.g.visible = false; continue; } }
      // Ausweichen, wenn ein Auto auf den Gehweg kommt
      const dx = r.x + p.dvx - player.x, dz = r.z + p.dvz - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.5 && player.speed > 2 && Math.abs(player.y - r.y) < 2.5) { const k = (4.5 - dist) * 6 * dt; p.dvx += dx / (dist || 1) * k; p.dvz += dz / (dist || 1) * k; p.dodge = 1.2; }
      p.dodge -= dt;
      if (p.dodge <= 0) { p.dvx *= 1 - Math.min(1, dt * 1.5); p.dvz *= 1 - Math.min(1, dt * 1.5); }
      const x = r.x + p.dvx, z = r.z + p.dvz;
      p.g.position.set(x, r.y, z);
      p.g.rotation.y = p.dodge > 0 ? Math.atan2(dx, dz) : r.h + (p.dir < 0 ? Math.PI : 0);
      animatePerson(p.g, p.t * (p.dodge > 0 ? 1.8 : 1), true);
    }
  }
}
