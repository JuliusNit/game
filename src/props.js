// Feine Deko-Modelle (0,125 m Voxel, wie die Autos), per Instancing gezeichnet:
// Laternen, Bäume (mit Detailstufen), Büsche, Blumen, Bänke, Klimageräte, Dachaufbauten.
import * as THREE from 'three';
import { VoxGrid, MATERIALS, hash3 } from './voxel.js';
import { GROUND } from './geo.js';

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
  return g.greedy(PAL, FINE, [-4 * FINE, 0, -1.5 * FINE]);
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

// ---------- Fassadendetails (0,0625 m wie das Spielerauto) ----------
// Lokale Lage: +Z zeigt von der Wand nach außen, X entlang der Wand, y = 0 an der Ankerhöhe.
const F16 = 0.0625;
pal(21, 0xd9d0bd, { jitter: 0.04 }); // Stuck hell
pal(22, 0xbfb59f, { jitter: 0.04 }); // Stuck Schatten
pal(23, 0x24272b, { jitter: 0.03 }); // Schmiedeeisen
pal(24, 0x9ea3a8, { jitter: 0.03 }); // Beton Balkon
pal(25, 0x7d8388, { jitter: 0.03 });
pal(26, 0xc7ccd1, { jitter: 0.02 }); // Aluminium
pal(27, 0x9fd3e8, { jitter: 0.02 }); // Glas
pal(28, 0x8a5a36, { jitter: 0.1 });  // Holz Tank
pal(29, 0x5c3b22, { jitter: 0.08 });
pal(30, 0xf3f3ef, { jitter: 0.02 }); // weiß
const AWN = [0xc0392b, 0x2e7d32, 0x1f5fa8, 0xe67e22, 0x7b1f3a];
AWN.forEach((c, i) => pal(31 + i, c, { jitter: 0.03 }));
const SIGN = [0xd63031, 0x0984e3, 0x00a37a, 0xfdcb6e, 0x6c5ce7];
SIGN.forEach((c, i) => pal(36 + i, c, { jitter: 0.02 }));
pal(41, 0xfff6d8, { group: 'lit', jitter: 0 }); // Leuchtschrift

const fine = (g, cx, y0 = 0) => g.greedy(PAL, F16, [-cx * F16, y0 * F16, 0]);

function corniceModel(k) {
  if (k === 1) { // Büro: schlanke Alu-Attika
    const g = new VoxGrid(16, 5, 3);
    g.box(0, 0, 0, 15, 4, 1, 26); g.box(0, 4, 0, 15, 4, 2, 25);
    return fine(g, 8, -5);
  }
  const g = new VoxGrid(16, 12, 8); // Altbau: Kranzgesims mit Zahnschnitt
  g.box(0, 9, 0, 15, 11, 7, 21);
  g.box(0, 7, 0, 15, 8, 5, 22);
  g.box(0, 5, 0, 15, 6, 3, 21);
  for (let x = 0; x < 16; x += 3) g.box(x, 3, 0, x + 1, 4, 2, 21); // Zahnschnitt
  g.box(0, 0, 0, 15, 1, 1, 22);
  return fine(g, 8, -12);
}
function balconyModel(k) {
  if (k === 1) { // Plattenbau: Betonbalkon mit Brüstungsplatte
    const g = new VoxGrid(34, 17, 20);
    g.box(0, 0, 0, 33, 2, 19, 24);
    g.box(0, 3, 18, 33, 15, 19, 25);
    g.box(0, 3, 0, 1, 15, 19, 24); g.box(32, 3, 0, 33, 15, 19, 24);
    g.box(2, 13, 18, 31, 13, 19, 30);
    return fine(g, 17);
  }
  const g = new VoxGrid(24, 18, 13); // Altbau: Steinplatte auf Konsolen, Schmiedeeisengitter
  g.box(0, 0, 0, 23, 1, 12, 21);
  for (const x of [2, 20]) for (let i = 0; i < 6; i++) g.box(x, -i - 1 + 0, 0, x + 1, -i - 1, 5 - i, 22);
  g.box(0, 16, 12, 23, 17, 12, 23); g.box(0, 16, 0, 0, 17, 12, 23); g.box(23, 16, 0, 23, 17, 12, 23);
  for (let x = 0; x < 24; x += 2) g.box(x, 2, 12, x, 15, 12, 23);
  for (let z = 0; z < 12; z += 2) { g.box(0, 2, z, 0, 15, z, 23); g.box(23, 2, z, 23, 15, z, 23); }
  for (let x = 4; x < 20; x += 4) { g.set(x + 1, 9, 12, 23); g.set(x + 1, 8, 12, 23); g.set(x - 1, 9, 12, 23); g.set(x - 1, 8, 12, 23); } // Schnörkel
  g.box(0, 6, 12, 23, 6, 12, 23);
  return fine(g, 12);
}
function balconyConsoles() { // Konsolen liegen unter y=0 → eigenes Gitter mit Versatz
  const g = new VoxGrid(24, 7, 7);
  for (const x of [2, 20]) for (let i = 0; i < 6; i++) g.box(x, 6 - i, 0, x + 1, 6 - i, 5 - i, 22);
  return fine(g, 12, -7);
}
function awningModel(k) {
  const g = new VoxGrid(16, 14, 18);
  const c = 31 + k;
  for (let z = 0; z < 16; z++) {
    const y = 13 - Math.floor(z * 0.55);
    for (let x = 0; x < 16; x++) g.set(x, y, z, (x >> 2) & 1 ? 30 : c);
  }
  for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) {
    const yy = 13 - Math.floor(15 * 0.55) - y;
    if (!(y === 3 && x % 4 === 2)) g.set(x, yy, 16, (x >> 2) & 1 ? 30 : c); // Volant mit Zacken
  }
  g.box(0, 13, 0, 15, 13, 0, 23);
  return fine(g, 8, -13);
}
function canopyModel(k) {
  if (k === 1) { // Büro: großes Glasvordach mit Stahlträgern
    const g = new VoxGrid(64, 6, 32);
    g.box(0, 3, 0, 63, 3, 31, 27);
    g.box(0, 4, 0, 63, 5, 1, 26); g.box(0, 4, 30, 63, 5, 31, 26);
    for (let x = 0; x < 64; x += 15) g.box(x, 2, 0, x + 1, 5, 31, 26);
    g.box(0, 0, 0, 63, 1, 0, 26);
    return fine(g, 32);
  }
  const g = new VoxGrid(36, 8, 16); // Altbau: Zinkblech-Vordach mit Konsolen
  g.box(0, 6, 0, 35, 7, 15, 26);
  g.box(0, 5, 14, 35, 5, 15, 25);
  for (const x of [1, 34]) for (let i = 0; i < 6; i++) g.set(x, 5 - i, Math.max(0, 10 - i * 2), 23);
  for (const x of [1, 34]) for (let z = 0; z < 12; z++) g.set(x, 5 - Math.floor(z / 2), z, 23);
  return fine(g, 18);
}
function tankModel() {
  const g = new VoxGrid(36, 72, 36);
  const c = 18;
  for (const [lx, lz] of [[6, 6], [29, 6], [6, 29], [29, 29]]) g.box(lx, 0, lz, lx + 1, 30, lz + 1, 23);
  for (let y = 10; y < 12; y++) for (let i = 6; i < 30; i++) { g.set(i, y, 6, 23); g.set(i, y, 29, 23); g.set(6, y, i, 23); g.set(29, y, i, 23); }
  for (let y = 31; y < 64; y++) for (let x = 0; x < 36; x++) for (let z = 0; z < 36; z++) {
    const d = Math.hypot(x + 0.5 - c, z + 0.5 - c);
    if (d < 16 && d > 14.5) g.set(x, y, z, (y - 31) % 11 === 0 ? 23 : (Math.floor(Math.atan2(z - c, x - c) * 10) & 1 ? 28 : 29));
    if (y === 31 && d < 16) g.set(x, y, z, 29);
  }
  for (let y = 64; y < 72; y++) for (let x = 0; x < 36; x++) for (let z = 0; z < 36; z++) if (Math.hypot(x + 0.5 - c, z + 0.5 - c) < 16 - (y - 64) * 2) g.set(x, y, z, 29);
  return g.greedy(PAL, F16, [-c * F16, 0, -c * F16]);
}
function antennaModel() { // 1 m hoch, wird in y skaliert
  const g = new VoxGrid(6, 16, 6);
  g.box(2, 0, 2, 3, 15, 3, 15);
  for (let y = 2; y < 16; y += 4) { g.box(0, y, 2, 5, y, 3, 14); }
  return g.greedy(PAL, F16, [-3 * F16, 0, -3 * F16]);
}
function antennaBase() {
  const g = new VoxGrid(16, 3, 16);
  g.box(2, 0, 2, 13, 2, 13, 15);
  g.box(7, 2, 7, 8, 2, 8, 19);
  return g.greedy(PAL, F16, [-8 * F16, 0, -8 * F16]);
}
function signModel(k) {
  const W = 64, H = 14;
  const g = new VoxGrid(W, H, 3);
  g.box(0, 0, 0, W - 1, H - 1, 1, 36 + k);
  g.box(0, 0, 2, W - 1, 0, 2, 23); g.box(0, H - 1, 2, W - 1, H - 1, 2, 23);
  // Pixel-Schriftzug (Platzhalter-Buchstaben aus Zufallsmuster, 3×5 je Zeichen)
  let x = 6;
  for (let ch = 0; ch < 12 && x < W - 6; ch++) {
    for (let cy = 0; cy < 7; cy++) for (let cx = 0; cx < 3; cx++) {
      const on = cx === 0 || hash3(ch + k * 13, cy, cx) < 0.45 || (cy === 0 && cx < 2) || (cy === 6 && hash3(ch, k, 3) < 0.5);
      if (on) g.set(x + cx, 3 + cy, 2, 41);
    }
    x += 5;
  }
  return fine(g, W / 2, -H);
}

export class Props {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    // Laternen
    const lamps = world.lamps || [];
    new Instanced(scene, lampModel(), lamps.length).set(lamps.map((l) => mtx(l.x, l.by ?? GROUND, l.z, l.rot)));

    // Bäume mit drei Detailstufen
    this.trees = (world.trees || []).map((t) => ({ ...t, v: t.pine ? 1 : Math.floor(hash3(t.seed, 9, 9) * 3) }));
    this.treeNear = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, FINE), this.trees.filter((t) => t.v === v).length));
    this.treeMid = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, 0.25), this.trees.filter((t) => t.v === v).length));
    this.treeFar = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, 0.5), this.trees.filter((t) => t.v === v).length, { shadow: false }));
    this.lodT = 0;

    // Parks: Büsche, Blumen, Bänke (Plätze legt die Stadtplanung fest)
    const bushes = [], flowers = [], benches = [];
    for (const p of world.parkSpots || []) {
      const s = Math.floor(p.x * 7 + p.z * 13);
      if (p.kind === 'bush') bushes.push(mtx(p.x, GROUND, p.z, p.rot, 0.7 + hash3(s, 1, 4) * 0.6));
      else if (p.kind === 'flower') flowers.push(mtx(p.x, GROUND, p.z, p.rot));
      else benches.push(mtx(p.x, GROUND, p.z, p.rot));
    }
    new Instanced(scene, bushModel(1), bushes.length).set(bushes);
    new Instanced(scene, flowerModel(), flowers.length, { shadow: false }).set(flowers);
    new Instanced(scene, benchModel(), benches.length).set(benches);

    // Gehweg: Mülleimer + Hydranten entlang der Bordsteinkante neben Laternen
    const bins = [], hyd = [];
    const freeWalk = (x, z) => world.topAt(x, z, GROUND) === GROUND && !world.isRoad(x, z, GROUND) && !world.get(Math.floor(x), GROUND, Math.floor(z));
    lamps.forEach((l, i) => {
      if (!l.city) return;
      const ax = Math.cos(l.rot), az = -Math.sin(l.rot); // entlang der Straße
      const bx = l.x + ax * 1.6, bz = l.z + az * 1.6, hx = l.x - ax * 2.2, hz = l.z - az * 2.2;
      if (i % 3 === 0 && freeWalk(bx, bz)) bins.push(mtx(bx, GROUND, bz, l.rot));
      if (i % 5 === 2 && freeWalk(hx, hz)) hyd.push(mtx(hx, GROUND, hz, 0));
    });
    new Instanced(scene, binModel(), bins.length).set(bins);
    new Instanced(scene, hydrantModel(), hyd.length).set(hyd);

    // Klimageräte an Seiten- und Rückwänden (nicht an Altbau-Straßenfassaden), Lüfter auf Flachdächern
    const acs = [], vents = [];
    for (const b of world.buildings || []) {
      if (b.type === 'house' || b.type === 'special' || b.type === 'parking') continue;
      const fh = b.fh || 3.2;
      const n = Math.floor(hash3(b.s, 11, 1) * (b.type === 'platte' ? 6 : 3));
      for (let i = 0; i < n; i++) {
        const side = Math.floor(hash3(b.s, i, 12) * 4);
        const len = side < 2 ? b.w : b.d;
        if (len < 4) continue;
        const along = 1 + Math.floor(hash3(b.s, i, 13) * (len - 2));
        const level = 1 + Math.floor(hash3(b.s, i, 14) * Math.max(1, (b.F || 3) - 1));
        const y = GROUND + level * fh - 0.45;
        if (y > GROUND + b.h - 1.5) continue;
        let x, z, r;
        if (side === 0) { x = b.ox + along + 0.5; z = b.oz; r = Math.PI; }
        else if (side === 1) { x = b.ox + along + 0.5; z = b.oz + b.d; r = 0; }
        else if (side === 2) { x = b.ox; z = b.oz + along + 0.5; r = -Math.PI / 2; }
        else { x = b.ox + b.w; z = b.oz + along + 0.5; r = Math.PI / 2; }
        const ox = x + Math.sin(r) * 0.6, oz = z + Math.cos(r) * 0.6;
        if (world.get(Math.floor(ox), Math.floor(y), Math.floor(oz))) continue; // Nachbarhaus
        if (world.isRoad(ox, oz, GROUND) && b.type === 'altbau') continue;
        acs.push(mtx(x, y, z, r));
      }
      if (b.flatRoof && hash3(b.s, 15, 1) < 0.7) vents.push(mtx(b.ox + b.w * 0.7, GROUND + b.h, b.oz + b.d * 0.35, hash3(b.s, 16, 1) * 3));
    }
    new Instanced(scene, acModel(), acs.length).set(acs);
    new Instanced(scene, roofVentModel(), vents.length).set(vents);

    // Fassadendetails der Stadtplanung
    const D = world.details || {};
    const along = (d, off) => (Math.abs(Math.sin(d.ang)) < 0.5 ? [d.x + off, d.z] : [d.x, d.z + off]);
    const byK = (list, kinds, fn) => kinds.map((k) => list.filter((d) => (d.k | 0) === k).map(fn));
    const put = (geo, mats, opt) => { if (mats.length) new Instanced(scene, geo, mats.length, opt).set(mats); };
    const cor = byK(D.cornice || [], [0, 1], (d) => { const [x, z] = along(d, 0.5); return mtx(x, d.y, z, d.ang); });
    put(corniceModel(0), cor[0]); put(corniceModel(1), cor[1]);
    const bal = byK(D.balcony || [], [0, 1], (d) => { const [x, z] = d.k ? [d.x, d.z] : along(d, 0.5); return mtx(x, d.y, z, d.ang); });
    put(balconyModel(0), bal[0]); put(balconyConsoles(), bal[0]); put(balconyModel(1), bal[1]);
    const awn = byK(D.awning || [], [0, 1, 2, 3, 4], (d) => mtx(d.x, d.y, d.z, d.ang));
    awn.forEach((m, k) => put(awningModel(k), m));
    const can = byK(D.canopy || [], [0, 1], (d) => mtx(d.x, d.y, d.z, d.ang));
    put(canopyModel(0), can[0]); put(canopyModel(1), can[1]);
    put(tankModel(), (D.tank || []).map((d) => mtx(d.x, d.y, d.z, 0)));
    const ant = D.antenna || [];
    put(antennaBase(), ant.map((d) => mtx(d.x, d.y, d.z, 0)));
    put(antennaModel(), ant.map((d) => new THREE.Matrix4().compose(new THREE.Vector3(d.x, d.y + 0.18, d.z), new THREE.Quaternion(), new THREE.Vector3(1, d.h, 1))));
    const sg = byK(D.sign || [], [0, 1, 2, 3, 4], (d) => { const [x, z] = along(d, 0.5); return mtx(x, d.y, z, d.ang); });
    sg.forEach((m, k) => put(signModel(k), m, { shadow: false }));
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
