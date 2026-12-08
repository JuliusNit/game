// Feine Teile (16 Voxel/m) für Drag-Strecke und Baumarkt: Sitzschalen mit Publikum,
// Startampel („Christmas Tree“), Musikboxen, Flutlichtmasten, Reifenstapel, Paletten mit Ware.
// Die Plätze legt dragstrip.js fest (world.dragDetails), gezeichnet wird per Instancing.
import * as THREE from 'three';
import { VoxGrid } from './voxel.js';
import { Instanced } from './props.js';

const V = 0.0625;
const mtx = (x, y, z, rotY = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(1, 1, 1));

const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, jitter: 0.04, ...extra });
pal(1, 0xb8322a);              // Sitzschale rot
pal(2, 0x2b2d31);              // Fuß / Gummi
pal(3, 0x1b1c1f, { jitter: 0.02 }); // Augen, Schuhe
pal(4, 0x6b6f75); pal(5, 0x9aa0a6); pal(6, 0x34373c); // Metall dunkel/hell, Gehäuse
pal(7, 0x7a5a10, { jitter: 0 }); pal(8, 0x1e6b2a, { jitter: 0 }); pal(9, 0x6b1e1e, { jitter: 0 }); pal(10, 0xb9b7a8, { jitter: 0 }); // Ampel aus
pal(11, 0xfff1b8, { group: 'lit', jitter: 0 }); // Flutlicht
pal(12, 0x8a6a42, { jitter: 0.1 }); pal(13, 0xa07a4a, { jitter: 0.1 }); // Holz
pal(14, 0x9a9890, { jitter: 0.06 }); // Zementsack
pal(15, 0xa9573f, { jitter: 0.08 }); // Ziegel
pal(16, 0x7d8086); // Felgenring
// Menschen: Haut, Haare, Oberteile, Hosen
const SKIN = [0xe0ac7e, 0xc68a5e, 0x8d5a3b, 0xf0c8a0, 0xa8714a, 0xd9a072];
const HAIR = [0x2a1d14, 0x6b4a2b, 0x111111, 0xc9a46a, 0x3b2a1a, 0x8a8a8a];
const SHIRT = [0x2e6fd8, 0xe74c3c, 0xf1c40f, 0x27ae60, 0xecf0f1, 0x8e44ad, 0x1d1f22, 0xe67e22];
const PANTS = [0x2b2f36, 0x34495e, 0x5d4a36, 0x1d1f22, 0x4a5a7a];
for (let i = 0; i < 6; i++) pal(20 + i, SKIN[i], { jitter: 0.03 });
for (let i = 0; i < 6; i++) pal(30 + i, HAIR[i], { jitter: 0.05 });
for (let i = 0; i < 8; i++) pal(40 + i, SHIRT[i], { jitter: 0.04 });
for (let i = 0; i < 5; i++) pal(50 + i, PANTS[i], { jitter: 0.04 });

// Sitzschale (+ Person, wenn k > 0). Ursprung: Mitte der Sitzfläche am Boden der Reihe, Blick +z.
function seatModel(k) {
  const g = new VoxGrid(12, 30, 18), X = 6, Z = 6;
  const B = (x0, y0, z0, x1, y1, z1, v) => g.box(x0 + X, y0, z0 + Z, x1 + X, y1, z1 + Z, v);
  B(-1, 0, -1, 0, 5, 0, 2);             // Fuß
  B(-4, 6, -4, 3, 7, 3, 1);             // Sitz
  B(-4, 7, -5, 3, 14, -5, 1);           // Lehne
  B(-4, 7, -4, -4, 8, 3, 1); B(3, 7, -4, 3, 8, 3, 1); // Wangen
  if (!k) return g.mesh(PAL, V, [-X * V, 0, -Z * V]);
  const skin = 20 + (k * 5) % 6, hair = 30 + (k * 7) % 6, shirt = 40 + (k * 3) % 8, pants = 50 + (k * 2) % 5;
  const cheer = k % 3 === 0;
  B(-3, 0, 7, -2, 1, 9, 3); B(1, 0, 7, 2, 1, 9, 3);             // Schuhe
  B(-3, 2, 7, -2, 7, 8, pants); B(1, 2, 7, 2, 7, 8, pants);      // Unterschenkel
  B(-3, 8, -2, -1, 10, 8, pants); B(0, 8, -2, 2, 10, 8, pants);  // Oberschenkel
  B(-3, 10, -4, 2, 19, -1, shirt);                               // Oberkörper
  B(-1, 20, -3, 0, 20, -2, skin);                                // Hals
  B(-2, 21, -4, 1, 25, -1, skin);                                // Kopf
  g.set(-2 + X, 23, -1 + Z, 3); g.set(1 + X, 23, -1 + Z, 3);     // Augen
  B(-2, 26, -4, 1, 26, -1, hair); B(-2, 22, -4, 1, 25, -4, hair); // Haare
  if (cheer) { B(-4, 14, -3, -4, 27, -2, shirt); B(3, 14, -3, 3, 27, -2, shirt); B(-4, 28, -3, -4, 29, -2, skin); B(3, 28, -3, 3, 29, -2, skin); }
  else { B(-4, 12, -3, -4, 18, -2, shirt); B(3, 12, -3, 3, 18, -2, shirt); B(-4, 11, -2, -4, 12, 3, shirt); B(3, 11, -2, 3, 12, 3, shirt); B(-4, 11, 4, -4, 12, 5, skin); B(3, 11, 4, 3, 12, 5, skin); }
  return g.mesh(PAL, V, [-X * V, 0, -Z * V]);
}

// Startampel: Mast, Gehäuse, je Spur Vorstufe/Stufe (weiß), 3 × Gelb, Grün, Rot. Blick +z.
function treeModel() {
  const g = new VoxGrid(26, 64, 8), X = 13;
  g.box(X - 4, 0, 2, X + 3, 1, 5, 6);                  // Fußplatte
  g.box(X - 1, 2, 3, X, 30, 4, 4);                     // Mast
  g.box(X - 11, 30, 2, X + 10, 62, 5, 6);              // Gehäuse
  for (const cx of [X - 6, X + 5]) {
    const lamp = (y, h, v) => { g.box(cx - 2, y, 6, cx + 1, y + h - 1, 6, v); g.box(cx - 3, y + h, 6, cx + 2, y + h, 7, 2); };
    lamp(58, 2, 10); lamp(55, 2, 10);                  // Vorstufe, Stufe
    lamp(49, 4, 7); lamp(44, 4, 7); lamp(39, 4, 7);    // Gelb
    lamp(34, 4, 8);                                    // Grün
    g.box(cx - 2, 31, 6, cx + 1, 32, 6, 9);            // Rot (Frühstart)
  }
  return g.mesh(PAL, V, [-X * V, 0, -4 * V]);
}
// Musikbox 1 × 1,6 m: Gehäuse, zwei runde Lautsprecher, Hochtöner. Blick +z.
function speakerModel() {
  const g = new VoxGrid(16, 26, 12);
  g.box(0, 0, 0, 15, 25, 10, 6);
  const cone = (cx, cy, r) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 26; y++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < r) g.set(x, y, 11, d < r * 0.35 ? 5 : d > r - 1 ? 5 : 2); } };
  cone(8, 7, 6); cone(8, 17, 4.5); cone(8, 23.5, 1.8);
  return g.mesh(PAL, V, [-8 * V, 0, -6 * V]);
}
// Flutlichtmast 16 m: Mast, Laufsteg, 2 × 4 Strahler zur Bahn (+z)
function floodModel() {
  const g = new VoxGrid(44, 262, 12), X = 22;
  g.box(X - 3, 0, 3, X + 2, 2, 8, 4);
  g.box(X - 1, 3, 5, X, 236, 6, 4);
  g.box(X - 20, 236, 4, X + 19, 237, 9, 6);           // Laufsteg
  g.box(X - 20, 238, 4, X + 19, 261, 5, 4);           // Rahmen
  for (let i = 0; i < 4; i++) for (const y of [240, 251]) { const x0 = X - 19 + i * 10; g.box(x0, y, 6, x0 + 7, y + 8, 8, 6); g.box(x0 + 1, y + 1, 9, x0 + 6, y + 7, 9, 11); }
  return g.mesh(PAL, V, [-X * V, 0, -6 * V]);
}
// Reifenstapel: 4 Stapel à 3 Reifen in einer 1-m-Zelle
function tiresModel() {
  const g = new VoxGrid(16, 13, 16);
  for (const [cx, cz] of [[4, 4], [12, 4], [4, 12], [12, 12]]) for (let t = 0; t < 3; t++) for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (d < 3.8 && d > 1.6) for (let y = t * 4; y < t * 4 + 4; y++) g.set(x, y, z, y === t * 4 + 3 && d < 2.6 ? 16 : 2);
  }
  return g.mesh(PAL, V, [-8 * V, 0, -8 * V]);
}
// Palette 1,2 × 0,8 m mit Ware: 0 Zementsäcke, 1 Bretter, 2 Ziegel
function palletModel(k) {
  const g = new VoxGrid(20, 22, 14);
  g.box(0, 0, 0, 19, 0, 13, 12); for (const x of [0, 9, 18]) g.box(x, 1, 0, x + 1, 1, 13, 13); g.box(0, 2, 0, 19, 2, 13, 12);
  if (k === 0) for (let l = 0; l < 4; l++) for (let i = 0; i < 2; i++) g.box(1 + i * 9 + (l % 2), 3 + l * 3, 1, 8 + i * 9 + (l % 2), 5 + l * 3, 12, 14);
  else if (k === 1) for (let l = 0; l < 8; l++) g.box(0, 3 + l * 2, 1 + (l % 2), 19, 4 + l * 2, 12 + (l % 2) - 1, l % 2 ? 12 : 13);
  else for (let l = 0; l < 6; l++) for (let i = 0; i < 4; i++) g.box(i * 5, 3 + l * 3, 1, i * 5 + 3, 4 + l * 3, 12, 15);
  return g.mesh(PAL, V, [-10 * V, 0, -7 * V]);
}

export class DragProps {
  constructor(scene, world) {
    const D = world.dragDetails;
    if (!D) return;
    const put = (geo, mats) => { if (mats.length) new Instanced(scene, geo, mats.length).set(mats); };
    for (let k = 0; k <= 6; k++) put(seatModel(k), D.seats.filter((s) => s.k === k).map((s) => mtx(s.x, s.y, s.z, s.ang)));
    if (D.tree) put(treeModel(), [mtx(D.tree.x, 14, D.tree.z, D.tree.ang)]);
    put(speakerModel(), D.speakers.map((s) => mtx(s.x, 14, s.z, s.ang)));
    put(floodModel(), D.floods.map((s) => mtx(s.x, 14, s.z, s.ang)));
    put(tiresModel(), D.tires.map((s) => mtx(s.x, 14, s.z, 0)));
    for (let k = 0; k < 3; k++) put(palletModel(k), (D.pallets || []).filter((p) => p.k === k).map((p) => mtx(p.x, 14, p.z, 0)));
  }
}
