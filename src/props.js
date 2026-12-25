// Feine Deko-Modelle (16 Voxel/m = 0,0625 m, wie die Autos), per Instancing gezeichnet:
// Laternen, Bäume (mit Detailstufen), Büsche, Blumen, Bänke, Klimageräte, Dachaufbauten.
import * as THREE from 'three';
import { VoxGrid, MATERIALS, hash3, geometriesToGroup } from './voxel.js';
import { FONT, textWidth } from './pixelfont.js';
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
pal(42, 0x8c7656, { jitter: 0.08 }); // Palmenstamm
pal(43, 0x6b583e, { jitter: 0.08 }); // Palmenstamm Ringe
pal(44, 0x4c9b34, { jitter: 0.14 }); // Palmwedel (immergrün, ohne Laub-Kachel)
pal(45, 0x357a28, { jitter: 0.14 });
pal(46, 0x6a4a22, { jitter: 0.06 }); // Kokosnuss

// Hilfen für 16-Voxel/m-Modelle: runde Querschnitte
const V16 = 0.0625;
function cyl(g, cx, cz, r, y0, y1, id, rin = -1) {
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (d <= r && d > rin) for (let y = y0; y <= y1; y++) g.set(x, y, z, typeof id === 'function' ? id(x, y, z, d) : id);
  }
}

// Laternen-Geometrie einmal bauen und teilen (auch für die neue Welt)
let lampCache = null;
export function lampGeos() { return lampCache || (lampCache = lampModel()); }

// Laterne (16 Voxel/m): achteckiger Sockel, runder Mast mit Verjüngung, gebogener Ausleger, Leuchtenkopf
function lampModel() {
  const g = new VoxGrid(12, 96, 34);
  const cx = 6, cz = 5;
  cyl(g, cx, cz, 3.4, 0, 1, 2); cyl(g, cx, cz, 2.8, 2, 7, 1); cyl(g, cx, cz, 3.2, 8, 8, 2); // Sockel + Wulst
  cyl(g, cx, cz, 1.6, 9, 60, 1); cyl(g, cx, cz, 1.2, 61, 88, 1);                          // Mast, oben schlanker
  cyl(g, cx, cz, 1.7, 40, 40, 2);                                                           // Schelle
  // Ausleger: Bogen nach +z, dann waagrecht
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; g.box(cx - 1, Math.round(84 + Math.sin(a) * 6), Math.round(cz + 1 + (1 - Math.cos(a)) * 6), cx, Math.round(84 + Math.sin(a) * 6), Math.round(cz + 1 + (1 - Math.cos(a)) * 6), 1); }
  g.box(cx - 1, 90, cz + 7, cx, 90, cz + 20, 1);
  // Leuchtenkopf: flaches Gehäuse, Leuchtfläche unten, Deckel
  g.box(cx - 3, 87, cz + 17, cx + 2, 89, cz + 26, 2); g.box(cx - 2, 90, cz + 18, cx + 1, 90, cz + 25, 2);
  g.box(cx - 2, 86, cz + 18, cx + 1, 86, cz + 25, 3);
  cyl(g, cx, cz, 1.2, 89, 89, 2);
  return g.greedy(PAL, V16, [-cx * V16, 0, -(cz + 0.5) * V16]);
}

// Palmen (16 Voxel/m) für die Strandpromenade: leicht geneigter Stamm mit Ringen, 9 hängende Wedel mit Fiedern, Kokosnüsse.
// Fuß in der Mitte des Gitters bei (0, 0, 0); zwei Varianten (Höhe, Neigung).
// stufe 0 = 16 Voxel/m, 1 = 8/m, 2 = 4/m (Ferne)
const palmCache = [];
export function palmGeos(v = 0, stufe = 0) { return palmCache[v + 2 * stufe] || (palmCache[v + 2 * stufe] = palmModel(v, stufe)); }
// Gitter um Faktor f vergröbern: Zelle gefüllt ab min Voxeln, Farbe = häufigste
function vergroebern(g, f, min) {
  const o = new VoxGrid(Math.ceil(g.sx / f), Math.ceil(g.sy / f), Math.ceil(g.sz / f)), n = new Uint8Array(256);
  for (let z = 0; z < o.sz; z++) for (let y = 0; y < o.sy; y++) for (let x = 0; x < o.sx; x++) {
    n.fill(0); let sum = 0, best = 0;
    for (let c = 0; c < f; c++) for (let b = 0; b < f; b++) for (let a = 0; a < f; a++) {
      const v = g.get(x * f + a, y * f + b, z * f + c); if (!v) continue;
      sum++; if (++n[v] > n[best] || !best) best = v;
    }
    if (sum >= min) o.set(x, y, z, best);
  }
  return o;
}
function palmModel(v, stufe = 0) {
  const H = v ? 124 : 108, lean = v ? 14 : 9, Lf = 50, S = 2 * (Lf + lean + 8), c = S / 2;
  const g = new VoxGrid(S, H + 24, S);
  const at = (y) => c + lean * (y / H) ** 2;          // Stamm-Mitte (Neigung nach +x)
  for (let y = 0; y <= H; y++) {
    const ring = y % 6 === 0, r = (y < 6 ? 3.6 - y * 0.15 : 2.8 - 0.6 * y / H) + (ring ? 0.45 : 0);
    cyl(g, at(y), c, r, y, y, ring ? 43 : 42);
  }
  const tx = at(H), ty = H + 2;
  cyl(g, tx, c, 3.2, H - 2, H + 3, 43);                // Kronenansatz
  for (const [dx, dz, dy] of [[3, 2, -3], [-3, 2, -4], [1, -4, -3], [-2, -2, -5]]) {
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x * x + y * y + z * z <= 2) g.set(tx + dx + x, ty + dy + y, c + dz + z, 46);
  }
  const NF = 9;
  for (let k = 0; k < NF; k++) {
    const a = (k + hash3(k, v, 3) * 0.4) / NF * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const len = Lf * (0.85 + hash3(k, v, 5) * 0.2), up = 0.55 + hash3(k, v, 7) * 0.25;
    for (let s = 0; s <= len; s += 0.5) {
      const t = s / len, rr = s * 0.92, yy = ty + len * (up * t - 1.05 * t * t);
      const px = tx + ca * rr, pz = c + sa * rr;
      g.set(px, yy, pz, 45);
      const w = Math.round(9 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (t < 0.08 ? 0 : 1));
      if (Math.round(s * 2) % 2) continue;
      for (const sg of [-1, 1]) for (let q = 1; q <= w; q++) {   // Fiedern quer zum Wedel, nach außen hängend
        const lx = px - sa * sg * q * 0.8 + ca * q * 0.35, lz = pz + ca * sg * q * 0.8 + sa * q * 0.35;
        g.set(lx, yy - q * 0.45, lz, hash3(k * 31 + q, Math.round(s), sg) < 0.5 ? 44 : 45);
      }
    }
  }
  if (stufe) { const f = 2 ** stufe; return vergroebern(g, f, stufe === 1 ? 2 : 6).greedy(PAL, V16 * f, [-c * V16, 0, -c * V16]); }
  return g.greedy(PAL, V16, [-c * V16, 0, -c * V16]);
}

// Laubbaum (16 Voxel/m) für die neue Welt (Baum auf dem Gehweg am Bankhaus)
const treeCache = [];
export function treeGeos(v = 0) { return treeCache[v] || (treeCache[v] = treeModel(v, V16)); }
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

function bushModel(seed) { // Busch: dichte Blattmasse mit Löchern, einzelne Blüten (16 Voxel/m)
  const g = new VoxGrid(28, 18, 28);
  for (let x = 0; x < 28; x++) for (let y = 0; y < 18; y++) for (let z = 0; z < 28; z++) {
    const d = Math.hypot(x + 0.5 - 14, (y + 0.5 - 4) * 1.3, z + 0.5 - 14);
    const n = hash3(x + seed, y, z), n2 = hash3(x >> 1, y >> 1, (z >> 1) + seed);
    if (d < 12.5 - n2 * 3 && !(d > 10 && n < 0.25)) g.set(x, y, z, n < 0.45 ? 6 : n < 0.8 ? 8 : 7);
    if (d < 12.6 && d > 10.5 && n > 0.985 && y > 4) g.set(x, y, z, 9 + (seed % 4));
  }
  for (let y = 0; y < 3; y++) g.box(13, y, 13, 14, y, 14, 4); // Stamm unten
  return g.mesh(PAL, V16, [-14 * V16, 0, -14 * V16]);
}
function flowerModel() { // Blumenbeet: Stiele, Blätter, Blüten als Kreuz aus 5 Voxeln
  const g = new VoxGrid(16, 9, 16);
  for (let i = 0; i < 14; i++) {
    const x = 1 + Math.floor(hash3(i, 1, 2) * 14), z = 1 + Math.floor(hash3(i, 3, 4) * 14), h = 4 + Math.floor(hash3(i, 5, 6) * 3);
    g.box(x, 0, z, x, h, z, 7); g.set(x + 1, 2, z, 8); g.set(x - 1, 3, z, 8);
    const c = 9 + (i % 4);
    g.set(x, h + 1, z, 10); g.set(x + 1, h + 1, z, c); g.set(x - 1, h + 1, z, c); g.set(x, h + 1, z + 1, c); g.set(x, h + 1, z - 1, c);
  }
  return g.mesh(PAL, V16, [-8 * V16, 0, -8 * V16]);
}
function benchModel() { // Parkbank 1,75 m: Gusseisen-Wangen, 3 Sitz- und 3 Lehnenlatten mit Fugen
  const g = new VoxGrid(28, 16, 10);
  for (const x of [2, 25]) {
    g.box(x, 0, 1, x, 6, 2, 15); g.box(x, 0, 7, x, 6, 8, 15);         // Beine
    g.box(x, 6, 1, x, 6, 8, 15);                                       // Sitzträger
    for (let y = 7; y <= 15; y++) g.set(x, y, 8 + Math.floor((y - 7) / 5), 15); // Lehnenstütze leicht nach hinten
    g.box(x, 10, 1, x, 10, 7, 15); g.box(x, 7, 1, x, 9, 1, 15);       // Armlehne
  }
  for (const z of [1, 4, 7]) g.box(0, 7, z, 27, 7, z + 1, 13);        // Sitzlatten
  for (const y of [9, 12, 15]) g.box(0, y, 9, 27, y + 1, 9, 13);      // Lehnenlatten
  return g.mesh(PAL, V16, [-14 * V16, 0, -5 * V16]);
}
function binModel() { // Mülleimer rund mit Rippen, Rand, dunkler Öffnung, Pfosten
  const g = new VoxGrid(10, 16, 10);
  cyl(g, 5, 5, 4.2, 1, 12, (x, y, z) => (Math.atan2(z - 4.5, x - 4.5) * 3 | 0) % 2 ? 17 : 17, 3.2);
  cyl(g, 5, 5, 4.6, 12, 13, 15, 3.4); cyl(g, 5, 5, 3.4, 1, 1, 16);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.box(Math.round(4.5 + Math.cos(a) * 4.4), 2, Math.round(4.5 + Math.sin(a) * 4.4), Math.round(4.5 + Math.cos(a) * 4.4), 11, Math.round(4.5 + Math.sin(a) * 4.4), 15); }
  cyl(g, 5, 5, 1.6, 0, 0, 15);
  return g.mesh(PAL, V16, [-5 * V16, 0, -5 * V16]);
}
function hydrantModel() { // Überflurhydrant: Fußflansch, Körper, zwei Abgänge, Haube mit Mutter
  const g = new VoxGrid(10, 14, 10);
  cyl(g, 5, 5, 3.2, 0, 0, 14); cyl(g, 5, 5, 2.2, 1, 10, 18); cyl(g, 5, 5, 2.8, 6, 6, 18);
  cyl(g, 5, 5, 2.6, 11, 11, 18); cyl(g, 5, 5, 1.8, 12, 12, 18); g.box(4, 13, 4, 5, 13, 5, 14);
  g.box(0, 7, 4, 9, 8, 5, 18); g.box(0, 7, 4, 0, 8, 5, 14); g.box(9, 7, 4, 9, 8, 5, 14); // Abgänge mit Kappen
  return g.mesh(PAL, V16, [-5 * V16, 0, -5 * V16]);
}
function acModel() { // Klimagerät: Gehäuse, Lüftungsschlitze, rundes Gebläsegitter, Wandkonsole
  const g = new VoxGrid(16, 12, 9);
  g.box(0, 1, 1, 15, 11, 7, 14);
  for (let y = 3; y < 10; y += 2) g.box(1, y, 8, 5, y, 8, 15);
  for (let x = 6; x < 16; x++) for (let y = 1; y < 12; y++) { const d = Math.hypot(x + 0.5 - 10.5, y + 0.5 - 6); if (d < 4.2) g.set(x, y, 8, d < 1.2 ? 15 : (x + y) % 2 ? 16 : 0); if (d < 4.2 && d > 3.4) g.set(x, y, 8, 15); }
  g.box(1, 0, 0, 2, 0, 8, 15); g.box(13, 0, 0, 14, 0, 8, 15); g.box(1, 0, 0, 2, 4, 0, 15); g.box(13, 0, 0, 14, 4, 0, 15);
  return g.mesh(PAL, V16, [-8 * V16, 0, 0]);
}
function roofVentModel() { // Dachlüfter: Sockel, Lamellen, Haube, Antenne mit Licht
  const g = new VoxGrid(20, 20, 20);
  g.box(2, 0, 2, 17, 2, 17, 15);
  for (let y = 3; y < 8; y++) for (let x = 3; x <= 16; x++) for (let z = 3; z <= 16; z++) if (x === 3 || x === 16 || z === 3 || z === 16) g.set(x, y, z, y % 2 ? 16 : 14);
  g.box(4, 3, 4, 15, 7, 15, 16); g.box(2, 8, 2, 17, 8, 17, 14); g.box(5, 9, 5, 14, 9, 14, 14);
  g.box(17, 0, 17, 17, 18, 17, 14); g.set(17, 19, 17, 19);
  return g.mesh(PAL, V16, [-10 * V16, 0, -10 * V16]);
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

// ---------- Läden: Schaufensterrahmen, Tür, Schild mit 3D-Buchstaben (16 Voxel/m) ----------
// Liegt genau über den Pixel-Texturen der Fassade (Rahmen, Sockel, Kämpfer) und steht 1–2 Voxel vor.
export function storefrontGroup(sf) {
  const W = sf.w * 16, H = (sf.sign.y - sf.y + 1) * 16 + 2, Dp = 6;
  const pl = [];
  const P = (color, extra = {}) => (pl.push({ color, jitter: 0.03, ...extra }), pl.length - 1);
  pl.push(null);
  const FRAME = P(0x46484c), PLINTH = P(0x3c3e42), STONE = P(0xb9b4a8), CHROME = P(0xd0d5db), BOARD = P(0x1d1f22);
  const SC = P(sf.sign.color), GLOW = P(sf.sign.color, { group: 'glow', jitter: 0 }), RAIL = P(0x7d8086), RIB = P(0x9aa0a6);
  const g = new VoxGrid(W, H, Dp);
  const S = (u, y, d, v) => g.set(sf.dir > 0 ? u : W - 1 - u, y, d, v);
  const Bx = (u0, y0, d0, u1, y1, d1, v) => { for (let u = u0; u <= u1; u++) for (let y = y0; y <= y1; y++) for (let d = d0; d <= d1; d++) S(u, y, d, v); };
  const kindAt = new Map(sf.cells.map(([a, yy, k]) => [a + ',' + yy, k]));
  const isGlass = (k) => k === 'shop' || k === 'shopHi';
  for (const [a, yy, k] of sf.cells) {
    const u0 = a * 16, y0 = yy * 16;
    if (isGlass(k)) {
      // Pfosten links/rechts (Textur-Spalte 0 und 15), 2 Voxel tief
      Bx(u0, y0, 0, u0, y0 + 15, 1, FRAME); Bx(u0 + 15, y0, 0, u0 + 15, y0 + 15, 1, FRAME);
      if (k === 'shop' && !isGlass(kindAt.get(a + ',' + (yy - 1)) || '')) { Bx(u0, y0, 0, u0 + 15, y0 + 2, 1, PLINTH); Bx(u0, y0 + 2, 0, u0 + 15, y0 + 2, 2, FRAME); } // Sockel + Sims
      else if (k === 'shop') Bx(u0, y0 + 2, 0, u0 + 15, y0 + 2, 0, FRAME);
      if (k === 'shopHi') { Bx(u0, y0 + 14, 0, u0 + 15, y0 + 15, 1, FRAME); Bx(u0, y0 + 9, 0, u0 + 15, y0 + 9, 0, FRAME); } // Sturz + Kämpfer
    } else if (k === 'archHi') {
      for (let px = 0; px < 16; px++) for (let py = 0; py < 16; py++) { const d = Math.hypot(px - 7.5, py - 15.5); if (d >= 6.5 && d < 8) S(u0 + px, y0 + 15 - py, 0, STONE); }
      Bx(u0 + 7, y0 + 7, 0, u0 + 8, y0 + 9, 1, STONE); // Schlussstein
    } else if (k === 'garage') {
      for (let y = y0; y < y0 + 16; y += 3) Bx(u0, y, 0, u0 + 15, y, 0, RIB);
      Bx(u0, y0, 0, u0, y0 + 15, 1, RAIL); Bx(u0 + 15, y0, 0, u0 + 15, y0 + 15, 1, RAIL);
    } else if (k === 'tallLo') {
      Bx(u0 + 3, y0 + 1, 0, u0 + 12, y0 + 2, 2, STONE); // Fensterbank
      Bx(u0 + 4, y0 + 3, 0, u0 + 4, y0 + 15, 0, STONE); Bx(u0 + 11, y0 + 3, 0, u0 + 11, y0 + 15, 0, STONE);
    } else if (k === 'tallHi') {
      Bx(u0 + 2, y0 + 13, 0, u0 + 13, y0 + 15, 1, STONE); // Verdachung
      Bx(u0 + 4, y0, 0, u0 + 4, y0 + 12, 0, STONE); Bx(u0 + 11, y0, 0, u0 + 11, y0 + 12, 0, STONE);
    }
  }
  // Tür: Mittelstoß der zwei Flügel, senkrechte Chrom-Griffe auf Abstandshaltern
  if (sf.type !== 'garage') {
    const uc = (sf.door[0] + sf.door[1] / 2) * 16;
    Bx(uc - 1, 3, 0, uc, 31, 1, FRAME);
    for (const u of [uc - 4, uc + 3]) { Bx(u, 14, 3, u, 22, 3, CHROME); S(u, 15, 2, CHROME); S(u, 21, 2, CHROME); }
  }
  // Schild: Platte, farbiger Rahmen, leuchtende Buchstaben (2×2 Voxel je Pixel, 1 Voxel erhaben)
  const sy = (sf.sign.y - sf.y) * 16, su0 = sf.sign.a0 * 16, su1 = sf.sign.a1 * 16 - 1;
  Bx(su0, sy, 0, su1, sy + 15, 2, BOARD);
  Bx(su0, sy, 3, su1, sy, 3, SC); Bx(su0, sy + 15, 3, su1, sy + 15, 3, SC); Bx(su0, sy, 3, su0, sy + 15, 3, SC); Bx(su1, sy, 3, su1, sy + 15, 3, SC);
  const str = sf.sign.text, sc = 2, tw = textWidth(str, sc);
  let cx = su0 + Math.floor((su1 - su0 + 1 - tw) / 2);
  for (const ch of str) {
    const m = FONT[ch] || FONT[' '];
    // Leserichtung: bei Tür nach −z ist die Fassade gedreht, also Buchstabenfolge spiegeln
    const U = (u) => (sf.dir > 0 ? u : su0 + su1 - u);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (m[r][c] === '1') for (const k of [0, 1]) Bx(U(cx + c * sc + k), sy + 14 - r * sc - 1, 3, U(cx + c * sc + k), sy + 14 - r * sc, 4, GLOW);
    cx += 6 * sc;
  }
  const grp = geometriesToGroup(g.greedy(pl, F16, [0, 0, 0]));
  grp.position.set(sf.dir > 0 ? sf.x0 : sf.x0 + sf.w, sf.y, sf.z);
  grp.rotation.y = sf.dir > 0 ? 0 : Math.PI;
  return grp;
}

export class Props {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    // Laternen
    const lamps = world.lamps || [];
    new Instanced(scene, lampModel(), lamps.length).set(lamps.map((l) => mtx(l.x, l.by ?? GROUND, l.z, l.rot)));

    // Bäume mit drei Detailstufen
    this.trees = (world.trees || []).map((t) => ({ ...t, v: t.pine ? 1 : Math.floor(hash3(t.seed, 9, 9) * 3) }));
    this.treeNear = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, V16), this.trees.filter((t) => t.v === v).length));
    this.treeNear2 = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, FINE), this.trees.filter((t) => t.v === v).length));
    this.treeMid = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, 0.25), this.trees.filter((t) => t.v === v).length));
    this.treeFar = [0, 1, 2].map((v) => new Instanced(scene, treeModel(v, 0.5), this.trees.filter((t) => t.v === v).length, { shadow: false }));
    this.lodT = 0;

    // Parks: Büsche, Blumen, Bänke (Plätze legt die Stadtplanung fest)
    const bushes = [], flowers = [], benches = [];
    for (const p of world.parkSpots || []) {
      const s = Math.floor(p.x * 7 + p.z * 13);
      if (p.kind === 'bush') bushes.push(mtx(p.x, GROUND, p.z, p.rot, 0.7 + hash3(s, 1, 4) * 0.6));
      else if (p.kind === 'flower') flowers.push(mtx(p.x, GROUND, p.z, p.rot));
      else if (p.kind === 'bench') benches.push(mtx(p.x, GROUND, p.z, p.rot));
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
    for (const sf of D.storefront || []) scene.add(storefrontGroup(sf));
  }

  update(dt, px, pz) {
    this.lodT -= dt;
    if (this.lodT > 0) return;
    this.lodT = 0.4;
    for (let v = 0; v < 3; v++) {
      // Detailstufen: nah 0,0625 m (wie Auto), dann 0,125 m, mittel 0,25 m, fern 0,5 m
      const near = [], near2 = [], mid = [], far = [];
      for (const t of this.trees) {
        if (t.v !== v) continue;
        const m = mtx(t.x, t.y, t.z, t.seed, t.scale);
        const d2 = (t.x - px) ** 2 + (t.z - pz) ** 2;
        (d2 < 18 * 18 ? near : d2 < 35 * 35 ? near2 : d2 < 80 * 80 ? mid : far).push(m);
      }
      this.treeNear[v].set(near); this.treeNear2[v].set(near2); this.treeMid[v].set(mid); this.treeFar[v].set(far);
    }
  }
}
