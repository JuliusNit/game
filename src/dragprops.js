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
pal(16, 0x3a3c40); // Reifen-Lauffläche
pal(17, 0x1d2b4a); pal(18, 0xf2f2f2, { jitter: 0 }); // Schild, Schrift
pal(60, 0xa9a69c, { jitter: 0.05 }); pal(61, 0x8e8b82, { jitter: 0.05 }); // Beton, Fuge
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

// Startampel („Christmas Tree“) 1,9 × 5,6 m: Mast, je Spur eine Lampenreihe mit runden Linsen und Blenden,
// darüber Vorstufen- und Stufen-Birnchen und die Schilder „PRE STAGE“ / „STAGE“. Front = +z.
// TREE_LAMPS: Lage jeder Linse (Voxel-Zellen), damit dragrace.js die leuchtenden Linsen genau darüberlegt.
const TX = 15, TNX = 30, TNZ = 8;
const GLYPH = {
  P: ['###', '#.#', '###', '#..', '#..'], R: ['###', '#.#', '##.', '#.#', '#.#'], E: ['###', '#..', '##.', '#..', '###'],
  S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'], A: ['.#.', '#.#', '###', '#.#', '#.#'], G: ['###', '#..', '#.#', '#.#', '###'],
};
export const TREE_LAMPS = [];
(() => {
  const disc = (cx, cy) => { const c = []; for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (dx * dx + dy * dy <= 5) c.push([cx + dx, cy + dy]); return c; };
  const bulbs = (cx, y) => [[cx - 2, y], [cx - 1, y], [cx - 2, y + 1], [cx - 1, y + 1], [cx + 1, y], [cx + 2, y], [cx + 1, y + 1], [cx + 2, y + 1]];
  [TX - 7, TX + 6].forEach((cx, col) => {
    TREE_LAMPS.push({ key: 'red', col, cells: disc(cx, 24), lit: 0xff2a1a, dim: 9 });
    TREE_LAMPS.push({ key: 'green', col, cells: disc(cx, 31), lit: 0x3dff5a, dim: 8 });
    [52, 45, 38].forEach((y, i) => TREE_LAMPS.push({ key: 'amber' + i, col, cells: disc(cx, y), lit: 0xffb11a, dim: 7 }));
    TREE_LAMPS.push({ key: 'stage', col, cells: bulbs(cx, 60), lit: 0xfff4c2, dim: 10 });
    TREE_LAMPS.push({ key: 'pre', col, cells: bulbs(cx, 73), lit: 0xfff4c2, dim: 10 });
  });
})();
export const TREE_GRID = { X: TX, NX: TNX, NZ: TNZ, LENS_Z: 5 };
// Ampel-Mast („Christmas Tree“), auch für Straßen-Drags (dragrace.js)
export function dragTreeModel() { return treeModel(); }
function treeModel() {
  const g = new VoxGrid(TNX, 90, TNZ), X = TX;
  g.box(X - 5, 0, 1, X + 4, 1, 6, 6);                    // Fußplatte
  g.box(X - 1, 2, 3, X, 88, 4, 4);                       // Mast 2 × 2
  for (const cx of [X - 7, X + 6]) {
    g.box(cx - 3, 20, 3, cx + 3, 56, 4, 6);              // Lampengehäuse
    g.box(Math.min(cx + 3, X - 1), 22, 3, Math.max(cx - 3, X), 23, 4, 4); // Arme zum Mast
    g.box(Math.min(cx + 3, X - 1), 54, 3, Math.max(cx - 3, X), 55, 4, 4);
    g.box(cx - 3, 59, 3, cx + 3, 62, 4, 6);              // Stufen-Birnchen-Platte
    g.box(cx - 3, 72, 3, cx + 3, 75, 4, 6);              // Vorstufen-Birnchen-Platte
  }
  for (const L of TREE_LAMPS) {
    for (const [x, y] of L.cells) g.set(x, y, 5, L.dim);
    if (L.key !== 'pre' && L.key !== 'stage') { const cx = L.cells[0][0] + 2, cy = L.cells[0][1] + 1; g.box(cx - 2, cy + 3, 5, cx + 2, cy + 3, 6, 6); g.box(cx - 3, cy - 3, 4, cx + 3, cy + 3, 4, 6); } // Blende oben, Ring
  }
  // Schilder: dunkelblau mit weißer Schrift, Schrift steht 1 Voxel vor (von vorn lesbar)
  const board = (y0, h) => g.box(X - 11, y0, 4, X + 10, y0 + h - 1, 5, 17);
  const text = (str, y0) => {
    const w = str.length * 4 - 1, left = X - Math.floor(w / 2); // nach der Drehung um π liest man von vorn in +x-Richtung
    [...str].forEach((ch, i) => GLYPH[ch].forEach((row, r) => [...row].forEach((c, k) => { if (c === '#') g.set(left + i * 4 + k, y0 + 4 - r, 6, 18); })));
  };
  board(64, 7); text('STAGE', 65);
  board(77, 13); text('PRE', 84); text('STAGE', 78);
  return g.mesh(PAL, V, [-X * V, 0, -4 * V]);
}
// Reifenwand-Abschnitt 2 m: drei Stapel à 5 liegenden Reifen (Ø 0,62 m), Blick egal
function tireWallModel() {
  const g = new VoxGrid(11, 15, 32);
  for (const cz of [5.5, 16, 26.5]) for (let t = 0; t < 5; t++) for (let x = 0; x < 11; x++) for (let z = 0; z < 32; z++) {
    const d = Math.hypot(x + 0.5 - 5.5, z + 0.5 - cz);
    if (d < 5.3 && d > 2.2) for (let y = t * 3; y < t * 3 + 3; y++) g.set(x, y, z, y === t * 3 + 1 && d > 4.4 ? 16 : 2);
  }
  return g.greedy(PAL, V, [-5.5 * V, 0, -16 * V]);
}
// Mittel-Trennwand 2 m: Betonschutzwand (unten 0,62 m breit, oben 0,25 m, 0,81 m hoch)
function dividerModel() {
  const g = new VoxGrid(10, 13, 32);
  for (let y = 0; y < 13; y++) { const half = y < 3 ? 5 : y < 6 ? 5 - (y - 2) * 0.8 : 2; for (let x = 0; x < 10; x++) if (Math.abs(x + 0.5 - 5) <= half) for (let z = 0; z < 32; z++) g.set(x, y, z, z === 0 || z === 31 ? 61 : 60); }
  return g.greedy(PAL, V, [-5 * V, 0, -16 * V]);
}
// Leitplanke 2 m: Pfosten + gewelltes Band (Schutzplanke)
function guardrailModel() {
  const g = new VoxGrid(6, 13, 32);
  g.box(2, 0, 15, 3, 11, 16, 4);                         // Pfosten
  for (const x of [0, 5]) for (let y = 6; y < 11; y++) for (let z = 0; z < 32; z++) g.set(x, y, z, y === 8 ? 4 : 5);
  g.box(1, 7, 15, 4, 9, 16, 4);                          // Abstandhalter
  return g.greedy(PAL, V, [-3 * V, 0, -16 * V]);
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
    put(tireWallModel(), (D.tireWall || []).map((s) => mtx(s.x, 14, s.z, 0)));
    put(dividerModel(), (D.divider || []).map((s) => mtx(s.x, 14, s.z, 0)));
    put(guardrailModel(), (D.rail || []).map((s) => mtx(s.x, 14, s.z, 0)));
    for (let k = 0; k < 3; k++) put(palletModel(k), (D.pallets || []).filter((p) => p.k === k).map((p) => mtx(p.x, 14, p.z, 0)));
  }
}
