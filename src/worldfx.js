// Belebte Welt: Gleise + Zug + Bahnübergang, Ampeln, Fußgänger, Kakteen.
import * as THREE from 'three';
import { VoxGrid, MATERIALS, hash3, geometriesToGroup } from './voxel.js';
import { GROUND, CLS } from './geo.js';
import { buildPerson, animatePerson } from './interior.js';
import { boxContact, resolve, carBody, writeCar, knock } from './physics.js';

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
pal(10, 0xe8e0c0, { jitter: 0.03 }); // Kaktus-Stacheln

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

const V16 = 1 / 16; // Auflösung des Spielerautos
// runde Querschnitte: stehend (y), liegend entlang x
function cylY(g, cx, cz, r, y0, y1, id) { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) g.box(x, y0, z, x, y1, z, id); }
function cylX(g, cy, cz, r, x0, x1, id) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if (Math.hypot(y + 0.5 - cy, z + 0.5 - cz) <= r) g.box(x0, y, z, x1, y, z, id); }

function trackModel() {
  // 2 m Gleisstück (16 Voxel/m): 3 Schwellen mit Rippenplatten + 2 Schienen im Profil (Fuß, Steg, Kopf)
  const g = new VoxGrid(44, 5, 32);
  for (const z of [2, 13, 24]) { g.box(0, 0, z, 43, 1, z + 4, 1); for (const x of [8, 31]) g.box(x, 2, z + 1, x + 4, 2, z + 3, 2); }
  for (const x of [9, 32]) { g.box(x, 2, 0, x + 2, 2, 31, 2); g.box(x + 1, 3, 0, x + 1, 3, 31, 2); g.box(x, 4, 0, x + 2, 4, 31, 2); }
  return g.greedy(PAL, V16, [-22 * V16, 0, -16 * V16]);
}
function cactusModel(v) {
  // Säulenkaktus: runder Stamm mit Rippen, zwei gebogene Arme, Stacheln, Blüte (16 Voxel/m)
  const h = (18 + v * 6) * 2;
  const g = new VoxGrid(28, h + 4, 12);
  const rib = (x, y, z, cx, cz) => (Math.floor((Math.atan2(z + 0.5 - cz, x + 0.5 - cx) + Math.PI) / (Math.PI * 2) * 10) % 2 ? 4 : 5);
  for (let y = 0; y <= h; y++) { const r = y > h - 3 ? 3.4 - (y - h + 3) * 0.8 : 3.4; for (let x = 10; x < 18; x++) for (let z = 2; z < 10; z++) if (Math.hypot(x + 0.5 - 14, z + 0.5 - 6) <= r) g.set(x, y, z, rib(x, y, z, 14, 6)); }
  const arm = (dir, y0, len) => {
    for (let i = 0; i <= 6; i++) cylX(g, y0, 6, 2.3, dir > 0 ? 17 + i : 10 - i, dir > 0 ? 17 + i : 10 - i, 4); // waagrecht raus
    const ax = dir > 0 ? 22 : 5;
    cylY(g, ax + 0.5, 6, 2.3, y0, y0 + len, 5); cylY(g, ax + 0.5, 6, 1.6, y0 + len + 1, y0 + len + 1, 5);
  };
  arm(1, 14 + v * 2, 14); if (v !== 1) arm(-1, 20 - v * 2, 12);
  for (let y = 2; y < h; y += 3) for (const [x, z] of [[14, 2], [10, 6], [17, 6], [14, 9]]) if (hash3(x, y, v) < 0.5) g.set(x + (x < 14 ? -1 : x > 14 ? 1 : 0), y, z + (z < 6 ? -1 : z > 6 ? 1 : 0), 10); // Stacheln
  g.box(13, h + 1, 5, 14, h + 2, 6, 6);
  return g.mesh(PAL, V16, [-14 * V16, 0, -6 * V16]);
}
function lightPoleModel() {
  // Ampelmast (16 Voxel/m): Fuß, runder Mast, Gehäuse mit Blende (Rand gelb), drei Schuten über den Lampen
  const g = new VoxGrid(16, 70, 14);
  cylY(g, 8, 4, 2.6, 0, 1, 3); cylY(g, 8, 4, 1.6, 2, 69, 3);    // Mast-Mitte = Ursprung
  g.box(4, 48, 5, 11, 68, 9, 3);                                  // Gehäuse, Front bei z = 10 → 0,375 m (dort sitzen die Lampen)
  g.box(2, 46, 4, 13, 69, 4, 9); g.box(3, 47, 4, 12, 68, 4, 3);  // Blende mit gelbem Rand
  for (const y of [66, 60, 54]) { g.box(5, y, 10, 10, y, 12, 3); g.box(5, y - 4, 10, 5, y, 11, 3); g.box(10, y - 4, 10, 10, y, 11, 3); } // Schuten
  return g.mesh(PAL, V16, [-8 * V16, 0, -4 * V16]);
}

// ---------- Gleise ----------
export class Railway {
  constructor(scene, world) {
    const path = world.railPath;
    const mats = [];
    for (let s = 1; s < path.len; s += 2) {
      const p = pathAt(path, s);
      if (p.x < 1 || p.x > 639) continue;
      // auf Damm und Viadukt liegt das Gleis auf der Trassenhöhe, am Boden auf dem Gelände
      const y = world.isRoad(p.x, p.z, -100) && p.y < GROUND + 2 ? world.topAt(p.x, p.z, -100) - 0.12 : p.y;
      mats.push(mtx(p.x, y, p.z, Math.atan2(p.tx, p.tz)));
    }
    const ms = instanced(scene, trackModel(), mats.length, false);
    for (const m of ms) { mats.forEach((mt, i) => m.setMatrixAt(i, mt)); m.instanceMatrix.needsUpdate = true; }
  }
}

// ---------- Zug ----------
export function buildTrain() {
  // Lok und Wagen in 16 Voxel/m: Drehgestelle mit runden Rädern, Puffer, eingelassene Fenster mit Rahmen,
  // Türen mit Griffen, Dachlüfter, bei der Lok Stromabnehmer, Führerstandsfenster und Scheinwerfer.
  const pl = [];
  const P2 = (id, c, e = {}) => (pl[id] = { color: c, ...e });
  P2(1, 0xc0392b, { jitter: 0.03 }); P2(2, 0x2b2f36, { jitter: 0.03 }); P2(3, 0x9fc6e0, { jitter: 0.02, group: 'lit' });
  P2(4, 0xe9e4d8, { jitter: 0.02 }); P2(5, 0x1d1f22, { jitter: 0.03 }); P2(6, 0xfff3b0, { group: 'glow' }); P2(7, 0x7f8c8d, { jitter: 0.04 });
  P2(8, 0xb7bcc2, { jitter: 0.03 }); P2(9, 0x4a4e54, { jitter: 0.03 }); P2(10, 0xd0d5db, { jitter: 0.02 });
  const S = V16;
  const car = (loco) => {
    const L = loco ? 224 : 256, W = 48, Hh = 64;
    const g = new VoxGrid(W, Hh, L);
    const body = loco ? 1 : 4, stripe = loco ? 4 : 1;
    // Drehgestelle: Rahmen + je 2 Achsen mit runden Rädern auf beiden Seiten
    for (const zc of [28, L - 28]) {
      g.box(4, 2, zc - 18, W - 5, 9, zc + 18, 5);
      for (const dz of [-11, 11]) for (const x of [2, 3, W - 4, W - 3]) for (let y = 0; y < 14; y++) for (let z = zc + dz - 7; z <= zc + dz + 7; z++) {
        const d = Math.hypot(y + 0.5 - 7, z + 0.5 - (zc + dz)); if (d < 7) g.set(x, y, z, d < 2 ? 8 : d > 6 ? 9 : 7);
      }
    }
    g.box(0, 12, 4, W - 1, 13, L - 5, 2);                         // Rahmen
    g.box(0, 14, 4, W - 1, Hh - 6, L - 5, body);                  // Kasten
    g.box(0, 22, 4, W - 1, 23, L - 5, stripe);                    // Zierstreifen
    // Dach gewölbt
    for (let y = Hh - 5; y < Hh; y++) { const inset = (y - (Hh - 5)) * 2 + 1; g.box(inset, y, 5, W - 1 - inset, y, L - 6, 7); }
    // Fenster: 2 Voxel tief eingelassen, Rahmen schwarz, Glas leuchtend (nachts)
    const win = (z0, z1, y0, y1) => { for (const [xo, xi] of [[0, 1], [W - 1, W - 2]]) { g.box(xo, y0, z0, xo, y1, z1, 0); g.box(xi, y0, z0, xi, y1, z1, 3); g.box(xo, y0 - 1, z0 - 1, xo, y0 - 1, z1 + 1, 5); g.box(xo, y1 + 1, z0 - 1, xo, y1 + 1, z1 + 1, 5); } };
    const door = (z0) => { for (const x of [0, W - 1]) { g.box(x, 14, z0, x, 50, z0 + 13, 9); g.box(x, 16, z0 + 1, x, 48, z0 + 12, body); g.box(x, 34, z0 + 2, x, 46, z0 + 5, 3); g.box(x, 34, z0 + 8, x, 46, z0 + 11, 3); g.box(x + (x ? 1 : -1), 28, z0 + 6, x + (x ? 1 : -1), 31, z0 + 7, 10); } };
    if (loco) {
      for (let z = 40; z < L - 40; z += 22) win(z, z + 12, 34, 44);
      // Führerstände beide Enden: große Frontscheibe, Scheinwerfer, Puffer
      for (const [zf, dir] of [[L - 5, 1], [4, -1]]) {
        g.box(6, 36, zf, W - 7, 50, zf, 0); g.box(6, 36, zf - dir, W - 7, 50, zf - dir, 3); g.box(5, 35, zf, W - 6, 35, zf, 5); g.box(5, 51, zf, W - 6, 51, zf, 5);
        g.box(6, 22, zf, 11, 25, zf, 6); g.box(W - 12, 22, zf, W - 7, 25, zf, 6);
        win(dir > 0 ? L - 24 : 10, dir > 0 ? L - 12 : 22, 36, 48);
      }
      // Stromabnehmer: Sockel, Scherenarme, Schleifleiste
      g.box(16, Hh - 1, 90, 31, Hh - 1, 110, 9);
      for (let i = 0; i < 12; i++) { g.box(22, Hh - 1 + i, 100 - i, 25, Hh - 1 + i, 100 - i, 9); g.box(22, Hh - 1 + i, 100 + i, 25, Hh - 1 + i, 100 + i, 9); }
      g.box(10, Hh + 11 - 1, 98, W - 11, Hh + 11 - 1, 102, 8);
    } else {
      for (let z = 30; z < L - 30; z += 20) if (Math.abs(z + 6 - L / 2) > 20) win(z, z + 13, 32, 46);
      door(L / 2 - 7); door(10); door(L - 24);
      for (let z = 40; z < L - 40; z += 48) g.box(16, Hh - 1, z, W - 17, Hh, z + 12, 9); // Dachlüfter
      g.box(14, 16, 2, W - 15, Hh - 8, 3, 9); g.box(14, 16, L - 4, W - 15, Hh - 8, L - 3, 9); // Übergang (Faltenbalg)
    }
    // Puffer + Kupplung an beiden Enden
    for (const [z0, z1] of [[0, 3], [L - 4, L - 1]]) for (const cx of [8, W - 8]) for (let x = cx - 3; x < cx + 3; x++) for (let y = 14; y < 20; y++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - 17) <= 3) g.box(x, y, z0, x, y, z1, z0 ? (z1 === L - 1 ? 8 : 9) : 8);
    g.box(W / 2 - 2, 15, 0, W / 2 + 1, 18, 3, 9); g.box(W / 2 - 2, 15, L - 4, W / 2 + 1, 18, L - 1, 9); // Kupplung
    return { geo: g.greedy(pl, S, [-W / 2 * S, 0.35, -L / 2 * S]), len: L * S };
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
    const AL = 144; // 16 Voxel/m: Schrankenbaum rot-weiß, Mast mit Andreaskreuz
    const sb = new VoxGrid(4, 4, AL);
    sb.box(0, 0, 0, 3, 3, AL - 1, 7); for (let z = 0; z < AL; z += 16) sb.box(0, 0, z, 3, 3, z + 7, 8);
    sb.box(1, 0, AL - 1, 2, 3, AL - 1, 3);
    const post = new VoxGrid(20, 26, 8);
    cylY(post, 10, 4, 2.2, 0, 1, 3); cylY(post, 10, 4, 1.4, 2, 20, 3);
    for (let i = 0; i < 18; i++) for (const [x, y] of [[1 + i, 7 + i * 0.95], [18 - i, 7 + i * 0.95]]) post.box(x, Math.round(y), 0, x, Math.round(y) + 1, 0, (i >> 2) % 2 ? 7 : 8); // Andreaskreuz
    const geoArm = sb.mesh(PAL, V16, [-2 * V16, -2 * V16, 0]);
    const geoPost = post.mesh(PAL, V16, [-10 * V16, 0, -4 * V16]);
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
      if (car.y > b.y + 4 || car.y < b.y - 3 || Math.abs(car.x - b.x) > b.len / 2 + 5 || Math.abs(car.z - b.z) > b.len / 2 + 5) continue;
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
// Plätze der Ampelmasten auf dem Gehweg (auch für die Absperrung der Rennen, rennbarriere.js)
export function ampelPlaetze(world) {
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
    return heads;
}
export class TrafficLights {
  constructor(scene, world) {
    this.world = world;
    const heads = this.heads = ampelPlaetze(world);
    this.poles = instanced(scene, lightPoleModel(), heads.length); this.poles.forEach((m) => { heads.forEach((h, i) => m.setMatrixAt(i, mtx(h.x, h.y, h.z, h.rot))); m.instanceMatrix.needsUpdate = true; });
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
  // Masten ausblenden, für die weg(Mast) gilt (Rennen: steht einer mitten auf der Strecke); ohne weg alle zeigen
  ausblenden(weg = null) {
    this.heads.forEach((h, i) => {
      const w = !!weg && weg(h); if (w === !!h.weg) return; h.weg = w;
      const setz = (m, k) => { const e = m.instanceMatrix.array, o = k * 16; if (w) { (h.alt ||= new Map()).set(m.uuid + k, e.slice(o, o + 16)); e.fill(0, o, o + 16); } else e.set(h.alt.get(m.uuid + k), o); m.instanceMatrix.needsUpdate = true; };
      for (const m of this.poles) setz(m, i);
      for (let k = 0; k < 3; k++) setz(this.lamps, i * 3 + k);
    });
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
    if (this.world.gesperrt && this.world.gesperrt(x, z, y)) return null;   // abgesperrte Rennstrecke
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
