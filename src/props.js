// Feine Deko-Modelle (0,125 m Voxel, wie die Autos), per Instancing gezeichnet:
// Laternen, Bäume (mit Detailstufen), Büsche, Blumen, Bänke, Klimageräte, Dachaufbauten.
import * as THREE from 'three';
import { VoxGrid, MATERIALS, hash3 } from './voxel.js';
import { GROUND } from './world.js';

const FINE = 0.125;

// Instanced-Gruppe aus Geometrien (eine InstancedMesh je Materialgruppe)
export class Instanced {
  constructor(scene, geos, capacity, { shadow = true } = {}) {
    this.meshes = [];
    for (const k of Object.keys(geos)) {
      const m = new THREE.InstancedMesh(geos[k], MATERIALS[k], Math.max(1, capacity));
      m.castShadow = shadow && k !== 'glow';
      m.receiveShadow = k !== 'glow';
      m.count = 0;
      m.frustumCulled = false;
      scene.add(m);
      this.meshes.push(m);
    }
  }
  set(matrices) {
    for (const m of this.meshes) {
      m.count = matrices.length;
      matrices.forEach((mt, i) => m.setMatrixAt(i, mt));
      m.instanceMatrix.needsUpdate = true;
    }
  }
}
const mtx = (x, y, z, rotY = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(s, s, s));

// ---------- Modelle ----------
const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, ...extra });
pal(1, 0x34373c, { jitter: 0.05 });  // Laternenmast
pal(2, 0x22252a, { jitter: 0.05 });  // Gehäuse
pal(3, 0xfff1b8, { group: 'lit', jitter: 0 }); // Leuchte
pal(4, 0x5b3d24, { jitter: 0.12 });  // Rinde
pal(5, 0x6e4a2c, { jitter: 0.12 });
pal(6, 0x3f8a2e, { jitter: 0.18, tile: 30 });  // Blätter (Kachel 30 = Laub, siehe seasons)
pal(7, 0x2f6e2a, { jitter: 0.18, tile: 30 });
pal(20, 0x2f6e2a, { jitter: 0.18, tile: 31 }); // Tannennadeln (immergrün)
pal(8, 0x5aa83a, { jitter: 0.18, tile: 30 });
pal(9, 0xe74c3c, { jitter: 0.05, tile: 32 });  // Blüten
pal(10, 0xf1c40f, { jitter: 0.05, tile: 32 });
pal(11, 0xecf0f1, { jitter: 0.05, tile: 32 });
pal(12, 0x8e44ad, { jitter: 0.05, tile: 32 });
pal(13, 0x7a5230, { jitter: 0.08 }); // Holz Bank
pal(14, 0xb8bcc2, { jitter: 0.05 }); // Metall hell
pal(15, 0x6b6f75, { jitter: 0.05 }); // Metall dunkel
pal(16, 0x1d1f22, { jitter: 0.05 }); // Gitter
pal(17, 0x2e7d32, { jitter: 0.08 }); // Mülleimer grün
pal(18, 0xc0392b, { jitter: 0.04 }); // Hydrant rot
pal(19, 0xd65a5a, { jitter: 0.05 }); // Antennen-Licht

function lampModel() {
  const g = new VoxGrid(10, 46, 16);
  g.box(2, 0, 0, 5, 1, 3, 1);            // Sockel
  g.box(3, 2, 1, 4, 43, 2, 1);           // Mast
  g.box(3, 42, 3, 4, 43, 12, 1);         // Ausleger
  g.box(2, 40, 10, 5, 41, 14, 2);        // Leuchtengehäuse
  g.box(3, 39, 11, 4, 39, 13, 3);        // Leuchtfläche
  g.set(3, 44, 1, 1); g.set(4, 44, 2, 1);
  return g.mesh(PAL, FINE, [-4 * FINE, 0, -1.5 * FINE]);
}

function treeModel(variant, res) {
  // Maße in Metern, wird in Auflösung res voxelisiert
  const R = Math.round(2.6 / res), Hh = Math.round(7.5 / res);
  const S = R * 2 + 2;
  const g = new VoxGrid(S, Hh + 2, S);
  const c = S / 2;
  const trunkH = (variant === 2 ? 3.2 : 2.4) / res;
  const tr = Math.max(1, 0.2 / res);
  for (let y = 0; y < trunkH + 0.8 / res; y++) {
    const flare = y < 0.3 / res ? tr * 1.8 : tr;
    for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) if (Math.hypot(x + 0.5 - c, z + 0.5 - c) < flare) g.set(x, y, z, hash3(x, y, z) < 0.3 ? 5 : 4);
  }
  // Krone aus mehreren Kugeln
  const blobs = variant === 0
    ? [[0, 3.8, 0, 1.9], [0.9, 3.3, 0.4, 1.3], [-0.8, 3.4, -0.5, 1.3], [0.2, 4.9, -0.2, 1.3]]
    : variant === 1
      ? [[0, 3.2, 0, 1.6], [0, 4.4, 0, 1.25], [0, 5.4, 0, 0.85], [0, 6.2, 0, 0.45]] // Tanne-artig
      : [[0, 4.6, 0, 2.2], [1.1, 4.1, 0.6, 1.3], [-1.1, 4.0, 0.3, 1.2], [0.3, 4.2, -1.1, 1.3]];
  const leafA = variant === 1 ? 20 : 6, leafB = variant === 1 ? 20 : variant === 2 ? 8 : 7;
  for (const [bx, by, bz, br] of blobs) {
    const cx = c + bx / res, cy = by / res, cz = c + bz / res, rr = br / res;
    for (let x = Math.floor(cx - rr); x <= cx + rr; x++) for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let z = Math.floor(cz - rr); z <= cz + rr; z++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * (variant === 1 ? 1.4 : 1.1), z + 0.5 - cz);
      const n = hash3(x * 3 + variant, y * 7, z * 5);
      if (d < rr - (n < 0.18 ? 1 : 0)) g.set(x, y, z, n < 0.45 ? leafA : leafB);
    }
  }
  return g.mesh(PAL, res, [-c * res, 0, -c * res], res < 0.3);
}

function bushModel(seed) {
  const g = new VoxGrid(14, 9, 14);
  for (let x = 0; x < 14; x++) for (let y = 0; y < 9; y++) for (let z = 0; z < 14; z++) {
    const d = Math.hypot(x - 6.5, (y - 2) * 1.3, z - 6.5);
    const n = hash3(x + seed, y, z);
    if (d < 6 - n * 1.5 && y >= 0) g.set(x, y, z, n < 0.5 ? 6 : 8);
    if (d < 6.2 && d > 5 && n > 0.93 && y > 2) g.set(x, y, z, 9 + (seed % 4));
  }
  return g.mesh(PAL, FINE, [-7 * FINE, 0, -7 * FINE]);
}
function flowerModel() {
  const g = new VoxGrid(8, 4, 8);
  for (let i = 0; i < 8; i++) {
    const x = Math.floor(hash3(i, 1, 2) * 8), z = Math.floor(hash3(i, 3, 4) * 8);
    g.set(x, 0, z, 8); g.set(x, 1, z, 8); g.set(x, 2, z, 9 + (i % 4));
  }
  return g.mesh(PAL, FINE, [-4 * FINE, 0, -4 * FINE]);
}
function benchModel() {
  const g = new VoxGrid(14, 8, 5);
  g.box(1, 0, 1, 1, 3, 3, 15); g.box(12, 0, 1, 12, 3, 3, 15);
  g.box(0, 3, 0, 13, 3, 3, 13); g.box(0, 4, 4, 13, 7, 4, 13);
  return g.mesh(PAL, FINE, [-7 * FINE, 0, -2.5 * FINE]);
}
function binModel() {
  const g = new VoxGrid(4, 7, 4);
  g.box(0, 0, 0, 3, 5, 3, 17); g.box(0, 6, 0, 3, 6, 3, 15); g.box(1, 1, 0, 2, 4, 0, 15);
  return g.mesh(PAL, FINE, [-2 * FINE, 0, -2 * FINE]);
}
function hydrantModel() {
  const g = new VoxGrid(4, 6, 4);
  g.box(1, 0, 1, 2, 4, 2, 18); g.box(0, 2, 1, 3, 2, 2, 18); g.box(1, 5, 1, 2, 5, 2, 14);
  return g.mesh(PAL, FINE, [-2 * FINE, 0, -2 * FINE]);
}
function acModel() {
  const g = new VoxGrid(8, 6, 4);
  g.box(0, 0, 0, 7, 5, 3, 14);
  for (let x = 1; x < 7; x++) for (let y = 1; y < 5; y++) if ((x + y) % 2) g.set(x, y, 3, 16);
  return g.mesh(PAL, FINE, [-4 * FINE, 0, 0]);
}
function roofVentModel() {
  const g = new VoxGrid(10, 10, 10);
  g.box(1, 0, 1, 8, 3, 8, 15); g.box(2, 4, 2, 7, 4, 7, 16);
  g.box(8, 0, 8, 8, 9, 8, 14); g.set(8, 9, 8, 19);
  return g.mesh(PAL, FINE, [-5 * FINE, 0, -5 * FINE]);
}

export class Props {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    // Laternen
    const lamps = world.lamps || [];
    new Instanced(scene, lampModel(), lamps.length).set(lamps.map((l) => mtx(l.x, l.by ?? GROUND, l.z, l.rot)));

    // Bäume mit zwei Detailstufen
    this.trees = (world.trees || []).map((t) => ({ ...t, v: t.pine ? 1 : Math.floor(hash3(t.seed, 9, 9) * 3) }));
    this.treeNear = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, FINE), this.trees.filter((t) => t.v === v).length));
    this.treeMid = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, 0.25), this.trees.filter((t) => t.v === v).length));
    this.treeFar = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, 0.5), this.trees.filter((t) => t.v === v).length, { shadow: false }));
    this.lodT = 0;

    // Parks: Büsche, Blumen, Bänke
    const bushes = [], flowers = [], benches = [];
    for (const p of world.parks || []) {
      const s = p.lx * 13 + p.lz;
      for (let i = 0; i < 5; i++) {
        const x = p.lx + 1.5 + hash3(s, i, 1) * 11, z = p.lz + 1.5 + hash3(s, i, 2) * 11;
        if (world.topAt(x, z) === GROUND && !world.isWater(x, z)) bushes.push(mtx(x, GROUND, z, hash3(s, i, 3) * 6, 0.8 + hash3(s, i, 4) * 0.6));
      }
      for (let i = 0; i < 10; i++) {
        const x = p.lx + 1 + hash3(s, i, 5) * 12, z = p.lz + 1 + hash3(s, i, 6) * 12;
        if (world.topAt(x, z) === GROUND && !world.isWater(x, z)) flowers.push(mtx(x, GROUND, z, hash3(s, i, 7) * 6));
      }
      const bx = p.lx + 7, bz = p.lz + 3;
      if (world.topAt(bx, bz) === GROUND) benches.push(mtx(bx, GROUND, bz, 0));
    }
    new Instanced(scene, bushModel(1), bushes.length).set(bushes);
    new Instanced(scene, flowerModel(), flowers.length, { shadow: false }).set(flowers);
    new Instanced(scene, benchModel(), benches.length).set(benches);

    // Gehweg: Mülleimer + Hydranten neben Laternen
    const bins = [], hyd = [];
    lamps.forEach((l, i) => {
      if (!l.city) return;
      const off = l.rot === 0 ? [1.6, 0] : [0, 1.6];
      if (i % 3 === 0) bins.push(mtx(l.x + off[0], GROUND, l.z + off[1], l.rot));
      if (i % 5 === 2) hyd.push(mtx(l.x - off[0], GROUND, l.z - off[1], 0));
    });
    new Instanced(scene, binModel(), bins.length).set(bins);
    new Instanced(scene, hydrantModel(), hyd.length).set(hyd);

    // Gebäude: Klimageräte an Fassaden, Lüfter/Antennen auf Dächern
    const acs = [], vents = [];
    for (const b of world.buildings || []) {
      const n = Math.floor(hash3(b.s, 11, 1) * 4);
      for (let i = 0; i < n; i++) {
        const side = Math.floor(hash3(b.s, i, 12) * 4);
        const along = 1 + Math.floor(hash3(b.s, i, 13) * ((side < 2 ? b.w : b.d) - 2) / 3) * 3; // Spalte ohne Fenster
        const level = 1 + Math.floor(hash3(b.s, i, 14) * Math.max(1, Math.floor(b.h / 4) - 1));
        const y = GROUND + level * 4 + 0.1;
        if (y > GROUND + b.h - 1) continue;
        if (side === 0) acs.push(mtx(b.ox + along + 0.5, y, b.oz, Math.PI));
        if (side === 1) acs.push(mtx(b.ox + along + 0.5, y, b.oz + b.d, 0));
        if (side === 2) acs.push(mtx(b.ox, y, b.oz + along + 0.5, -Math.PI / 2));
        if (side === 3) acs.push(mtx(b.ox + b.w, y, b.oz + along + 0.5, Math.PI / 2));
      }
      if (hash3(b.s, 15, 1) < 0.7) vents.push(mtx(b.ox + b.w * 0.7, GROUND + b.h + 1, b.oz + b.d * 0.35, hash3(b.s, 16, 1) * 3));
    }
    new Instanced(scene, acModel(), acs.length).set(acs);
    new Instanced(scene, roofVentModel(), vents.length).set(vents);
  }

  update(dt, px, pz) {
    this.lodT -= dt;
    if (this.lodT > 0) return;
    this.lodT = 0.4;
    for (let v = 0; v < 3; v++) {
      // Detailstufen: nah 0,125 m (wie Auto), mittel 0,25 m, fern 0,5 m
      const near = [], mid = [], far = [];
      for (const t of this.trees) {
        if (t.v !== v) continue;
        const m = mtx(t.x, t.y, t.z, t.seed, t.scale);
        const d2 = (t.x - px) ** 2 + (t.z - pz) ** 2;
        (d2 < 30 * 30 ? near : d2 < 80 * 80 ? mid : far).push(m);
      }
      this.treeNear[v].set(near); this.treeMid[v].set(mid); this.treeFar[v].set(far);
    }
  }
}
