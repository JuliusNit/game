// Belebte Grünflächen (16 Voxel/m): Springbrunnen groß und klein, Café-Tische mit Stühlen und
// Sonnenschirm, Kiosk mit Markise, Schaukel und Rutsche. Die Plätze legt die Stadtplanung in
// world.parkSpots fest (kind: fountain, fountainS, cafe, kiosk, swing, slide).
import * as THREE from 'three';
import { VoxGrid } from './voxel.js';
import { Instanced } from './props.js';
import { GROUND } from './geo.js';

const V = 0.0625;
const mtx = (x, y, z, rotY = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(1, 1, 1));
const PAL = [];
const pal = (id, color, extra = {}) => (PAL[id] = { color, jitter: 0.04, ...extra });
pal(1, 0xc9c2b2, { jitter: 0.06 });           // Naturstein hell
pal(2, 0xa79f8f, { jitter: 0.06 });           // Naturstein dunkel
pal(3, 0x3f8fc4, { group: 'water', jitter: 0.08 }); // Wasser
pal(4, 0xbfe6ff, { jitter: 0.05 });           // Gischt
pal(5, 0x2b2d31); pal(6, 0x8a8f96); pal(7, 0xdadde0); // Metall dunkel, mittel, hell
pal(8, 0x7a5230, { jitter: 0.08 });           // Holz
pal(9, 0xecf0f1); pal(10, 0xc0392b); pal(11, 0x27ae60); pal(12, 0x2e6fd8); pal(13, 0xf1c40f); // Schirm-/Markisenfarben
pal(14, 0x2f6e4a, { jitter: 0.04 });          // Kiosk grün
pal(15, 0x9fc6e0, { group: 'lit', jitter: 0 }); // Scheibe
pal(16, 0xd35400);                             // Rutsche
const disc = (g, cx, cz, r0, r1, y0, y1, v) => {
  for (let x = Math.floor(cx - r1); x <= Math.ceil(cx + r1); x++) for (let z = Math.floor(cz - r1); z <= Math.ceil(cz + r1); z++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (d < r1 && d >= r0) for (let y = y0; y <= y1; y++) g.set(x, y, z, v);
  }
};

// Springbrunnen Ø 5 m: Beckenrand, Wasser, Säule mit Schale, Fontäne
function fountainModel() {
  const g = new VoxGrid(82, 48, 82), C = 41;
  disc(g, C, C, 36, 40, 0, 8, 1); disc(g, C, C, 36, 41, 9, 9, 2);    // Rand mit Abdeckung
  disc(g, C, C, 0, 36, 0, 2, 2); disc(g, C, C, 0, 36, 3, 5, 3);      // Boden, Wasser
  disc(g, C, C, 0, 3.5, 6, 25, 1);                                    // Säule
  disc(g, C, C, 0, 11, 26, 27, 2); disc(g, C, C, 10, 11.5, 28, 29, 1); disc(g, C, C, 0, 10, 28, 28, 3); // Schale
  disc(g, C, C, 0, 2, 29, 36, 1); disc(g, C, C, 0, 3, 37, 38, 2);     // Aufsatz
  disc(g, C, C, 0, 1.2, 39, 44, 4); disc(g, C, C, 0, 2.5, 45, 46, 4); // Fontäne
  for (let a = 0; a < 16; a++) { const x = C + Math.cos(a * Math.PI / 8) * 12.5, z = C + Math.sin(a * Math.PI / 8) * 12.5; for (let y = 6; y < 27; y += 3) g.set(x, y + (a % 2), z, 4); } // Wasserschleier
  return g.mesh(PAL, V, [-C * V, 0, -C * V]);
}
// Kleiner Brunnen Ø 2,4 m für Innenhöfe
function smallFountainModel() {
  const g = new VoxGrid(40, 24, 40), C = 20;
  disc(g, C, C, 16, 19, 0, 6, 1); disc(g, C, C, 0, 16, 0, 1, 2); disc(g, C, C, 0, 16, 2, 3, 3);
  disc(g, C, C, 0, 2, 4, 15, 2); disc(g, C, C, 0, 6, 16, 17, 1); disc(g, C, C, 0, 5, 17, 17, 3); disc(g, C, C, 0, 1, 18, 21, 4);
  return g.mesh(PAL, V, [-C * V, 0, -C * V]);
}
// Café-Tisch rund mit 4 Stühlen und Sonnenschirm (k = Schirmfarbe)
function cafeModel(k) {
  const g = new VoxGrid(48, 40, 48), C = 24, col = [10, 11, 12, 13][k % 4];
  disc(g, C, C, 0, 6.5, 11, 11, 7); disc(g, C, C, 0, 1, 1, 10, 6); disc(g, C, C, 0, 4, 0, 0, 6); // Tisch
  for (const [dx, dz] of [[0, 13], [0, -13], [13, 0], [-13, 0]]) {
    const x = C + dx, z = C + dz, bx = Math.sign(dx), bz = Math.sign(dz);
    g.box(x - 3, 7, z - 3, x + 2, 7, z + 2, 8);                                              // Sitz
    for (const [lx, lz] of [[-3, -3], [2, -3], [-3, 2], [2, 2]]) g.box(x + lx, 0, z + lz, x + lx, 6, z + lz, 5);
    if (bz) g.box(x - 3, 8, z + bz * 3, x + 2, 14, z + bz * 3, 8); else g.box(x + bx * 3, 8, z - 3, x + bx * 3, 14, z + 2, 8); // Lehne außen
  }
  disc(g, C, C, 0, 0.8, 12, 34, 7);                                                          // Schirmstange
  for (let y = 31; y <= 36; y++) { const r = 19 - (y - 31) * 3.2; for (let x = 0; x < 48; x++) for (let z = 0; z < 48; z++) { const d = Math.hypot(x + 0.5 - C, z + 0.5 - C); if (d < r && d >= r - 3.5) g.set(x, y, z, Math.floor((Math.atan2(z - C, x - C) + Math.PI) / (Math.PI / 4)) % 2 ? col : 9); } }
  return g.mesh(PAL, V, [-C * V, 0, -C * V]);
}
// Kiosk 2,5 × 2 m, Blick +z: grünes Häuschen, Verkaufsfenster, gestreifte Markise, Dach
function kioskModel() {
  const g = new VoxGrid(44, 50, 40), X = 22;
  g.box(2, 0, 2, 41, 40, 33, 14);
  g.box(6, 14, 33, 37, 30, 33, 0); g.box(6, 14, 32, 37, 30, 32, 15);   // Fenster
  g.box(4, 12, 34, 39, 13, 37, 8);                                       // Theke
  for (let i = 0; i < 6; i++) for (let x = 2; x <= 41; x++) g.set(x, 32 - i, 34 + i, Math.floor(x / 4) % 2 ? 10 : 9); // Markise
  g.box(0, 41, 0, 43, 43, 35, 5);                                         // Dach
  return g.mesh(PAL, V, [-X * V, 0, -18 * V]);
}
// Schaukel: zwei A-Böcke, Querbalken 2,4 m hoch, zwei Sitze an Ketten
function swingModel() {
  const g = new VoxGrid(56, 42, 30), Z = 15;
  for (const x of [2, 53]) for (let y = 0; y < 39; y++) { const o = Math.round((38 - y) * 0.32); g.box(x, y, Z - 1 - o, x + 1, y, Z - o, 12); g.box(x, y, Z + o, x + 1, y, Z + 1 + o, 12); }
  g.box(2, 38, Z - 1, 54, 40, Z + 1, 6);
  for (const x0 of [12, 34]) { for (const x of [x0, x0 + 9]) g.box(x, 9, Z, x, 37, Z, 7); g.box(x0, 7, Z - 2, x0 + 9, 8, Z + 2, 5); }
  return g.mesh(PAL, V, [-28 * V, 0, -Z * V]);
}
// Rutsche: Leiter, Podest 1,5 m, Rutschbahn
function slideModel() {
  const g = new VoxGrid(20, 38, 70);
  for (const x of [3, 15]) g.box(x, 0, 2, x + 1, 36, 3, 6);
  for (let y = 3; y < 24; y += 4) g.box(3, y, 2, 16, y, 3, 7);
  g.box(2, 24, 2, 17, 25, 18, 8); for (const x of [2, 17]) g.box(x, 26, 2, x, 36, 18, 6);
  for (let z = 18; z < 66; z++) { const y = Math.round(24 - (z - 18) * 0.47); g.box(4, Math.max(1, y), z, 15, Math.max(1, y), z, 16); g.box(3, Math.max(1, y), z, 3, Math.max(1, y) + 2, z, 16); g.box(16, Math.max(1, y), z, 16, Math.max(1, y) + 2, z, 16); }
  return g.mesh(PAL, V, [-10 * V, 0, -35 * V]);
}

export class ParkProps {
  constructor(scene, world) {
    const spots = world.parkSpots || [];
    const put = (geo, kind) => { const m = spots.filter((p) => p.kind === kind).map((p) => mtx(p.x, GROUND, p.z, p.rot)); if (m.length) new Instanced(scene, geo, m.length).set(m); };
    put(fountainModel(), 'fountain'); put(smallFountainModel(), 'fountainS'); put(kioskModel(), 'kiosk'); put(swingModel(), 'swing'); put(slideModel(), 'slide');
    for (let k = 0; k < 4; k++) { const m = spots.filter((p) => p.kind === 'cafe' && (p.k | 0) === k).map((p) => mtx(p.x, GROUND, p.z, p.rot)); if (m.length) new Instanced(scene, cafeModel(k), m.length).set(m); }
  }
}
