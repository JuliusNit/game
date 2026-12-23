// Modelle der Garagen-Objekte (garagenKatalog.js) in 24 Voxeln/m und echten Metermaßen (Julius, 2026-12-23).
// Boden-Objekte: Mitte der belegten Kacheln = Ursprung, Rücken nach −z. Wand-Objekte: Wand bei z = 0, ragen nach +z, x mittig, Unterkante y = 0.
import * as THREE from 'three';
import { VoxGrid, meshVoxels, geometriesToGroup, hash3 } from './voxel.js';
import { itemById, WAND } from './garagenKatalog.js';

export const VPM = 24, F = 1 / VPM;             // 24 Voxel/m wie die Karosserie

export function makePalette(neon) {
  const pal = [];
  const set = (id, color, extra = {}) => (pal[id] = { color, ...extra });
  set(1, 0x8e4b36, { jitter: 0.1 }); set(26, 0x7a3f2e, { jitter: 0.1 }); set(27, 0xa05a40, { jitter: 0.1 }); // Backstein
  set(2, 0x6b6660, { jitter: 0.05 }); // Fuge
  set(3, 0x9a9a96, { jitter: 0.06 }); // Putz
  set(4, 0xe9e9e6, { jitter: 0.03 }); // weiß
  set(5, 0xc0392b, { jitter: 0.03 }); // Rennstreifen
  set(6, 0x7b7d7f, { jitter: 0.1 });  // Beton
  set(7, 0x55575a, { jitter: 0.08 }); // Riss / Flecken
  set(8, 0xd5d5d0, { jitter: 0.04 }); set(9, 0xa9aaa6, { jitter: 0.04 }); // Fliesen
  set(10, 0x6a7078, { jitter: 0.02 }); set(11, 0xf1c40f, { jitter: 0.02 }); // Epoxid + Linie
  set(12, 0x111111, { jitter: 0.02 }); set(13, 0xf5f5f5, { jitter: 0.02 }); // Schachbrett
  set(14, 0xfff3c4, { group: 'glow', jitter: 0 }); // Lampe
  set(15, neon, { group: 'glow', jitter: 0 });     // RGB-Streifen
  set(16, 0x7a5230, { jitter: 0.08 }); set(29, 0x5e3e24, { jitter: 0.08 }); // Holz hell / dunkel
  set(17, 0x9da3a8, { jitter: 0.05 }); // Metall
  set(39, 0x55595e, { jitter: 0.05 }); // Metall dunkel
  set(18, 0xb22222, { jitter: 0.04 }); // rot lackiert
  set(19, 0x6b4630, { jitter: 0.08 }); set(40, 0x5a3b28, { jitter: 0.08 }); // alte Couch
  set(20, 0x1d1d1f, { jitter: 0.04 }); set(41, 0x2c2c30, { jitter: 0.04 }); // Leder
  set(21, 0x2b2b2b, { jitter: 0.05 }); // Gummi/Reifen
  set(22, 0x3355aa, { jitter: 0.05 }); // Bank-Polster
  set(23, 0x8a1c1c, { jitter: 0.05 }); // Boxsack
  set(42, 0xe8a33a, { jitter: 0.03 }); // Gelb (Griffe, Radstopper)
  set(43, 0x2a5d8f, { jitter: 0.05 }); // blaues Fass
  set(44, 0xdddddd, { jitter: 0.02 }); // Tasse / Manometer
  set(45, 0x1a1a1a, { jitter: 0.02 }); // Lochwand-Loch / Kabel
  [0xe74c3c, 0xf39c12, 0x2ecc71, 0x3498db, 0x9b59b6, 0xecf0f1, 0x1abc9c, 0x111111].forEach((c, i) => set(30 + i, c, { jitter: 0.02 }));
  // Sofabezüge (Korpus / Kissen), Laub, Teppiche, Lacke, Leuchtfarben
  set(46, 0x6d737b, { jitter: 0.07 }); set(47, 0x828992, { jitter: 0.07 }); set(48, 0x8f2323, { jitter: 0.04 }); set(49, 0xa93030, { jitter: 0.04 });
  set(50, 0x3f7d3a, { jitter: 0.15 }); set(51, 0x2f6330, { jitter: 0.15 }); set(52, 0x7c1f24, { jitter: 0.08 }); set(53, 0xc79a4b, { jitter: 0.08 }); set(54, 0x1f2f4d, { jitter: 0.08 });
  set(55, 0xa9a6a0, { jitter: 0.12 }); set(56, 0xe07a28, { jitter: 0.03 }); set(57, 0x2f6fb5, { jitter: 0.03 }); set(58, 0xdfe7ea, { jitter: 0.02 });
  set(59, 0x37d8ff, { group: 'glow', jitter: 0 }); set(60, 0xff2bd6, { group: 'glow', jitter: 0 }); set(61, 0xc65a35, { jitter: 0.06 }); set(62, 0x3f7fd0, { group: 'glow', jitter: 0 });
  return pal;
}

// Kleines Voxel-Gitter in Metern: Quader, stehende/liegende Zylinder. box = [x0, y0, z0, x1, y1, z1] (Bereich in m)
export function voxBox(box) {
  const [x0, y0, z0, x1, y1, z1] = box, OX = x0 - F, OY = y0, OZ = z0 - F;
  const nx = Math.ceil((x1 - x0) * VPM) + 3, ny = Math.ceil((y1 - y0) * VPM) + 2, nz = Math.ceil((z1 - z0) * VPM) + 3;
  const g = new VoxGrid(nx, ny, nz);
  const I = (m, o) => Math.round((m - o) * VPM);
  const mb = (a0, b0, c0, a1, b1, c1, v) => {                          // Quader [a0,a1) × [b0,b1) × [c0,c1)
    const xa = I(Math.min(a0, a1), OX), xb = Math.max(xa, I(Math.max(a0, a1), OX) - 1);
    const ya = I(Math.min(b0, b1), OY), yb = Math.max(ya, I(Math.max(b0, b1), OY) - 1);
    const za = I(Math.min(c0, c1), OZ), zb = Math.max(za, I(Math.max(c0, c1), OZ) - 1);
    g.box(xa, ya, za, xb, yb, zb, v);
  };
  const cylY = (cx, cz, r, ya0, ya1, v, rin = -1) => {                 // stehender Zylinder (optional Ring)
    const ya = I(ya0, OY), yb = Math.max(ya, I(ya1, OY) - 1);
    for (let x = I(cx - r, OX) - 1; x <= I(cx + r, OX) + 1; x++) for (let z = I(cz - r, OZ) - 1; z <= I(cz + r, OZ) + 1; z++) {
      const dd = Math.hypot((x + 0.5) / VPM + OX - cx, (z + 0.5) / VPM + OZ - cz);
      if (dd <= r && dd > rin) for (let y = ya; y <= yb; y++) g.set(x, y, z, v);
    }
  };
  const cylX = (cy, cz, r, xa0, xa1, v, rin = -1) => {                 // liegender Zylinder entlang x
    const xa = I(xa0, OX), xb = Math.max(xa, I(xa1, OX) - 1);
    for (let y = I(cy - r, OY) - 1; y <= I(cy + r, OY) + 1; y++) for (let z = I(cz - r, OZ) - 1; z <= I(cz + r, OZ) + 1; z++) {
      const dd = Math.hypot((y + 0.5) / VPM + OY - cy, (z + 0.5) / VPM + OZ - cz);
      if (dd <= r && dd > rin) for (let x = xa; x <= xb; x++) g.set(x, y, z, v);
    }
  };
  const mesh = (pal) => geometriesToGroup(meshVoxels({ x0: 0, y0: 0, z0: 0, x1: nx, y1: ny, z1: nz, get: (x, y, z) => g.get(x, y, z), palette: pal, scale: F, offset: [OX, OY, OZ] }), { castShadow: false });
  return { g, I, OX, OY, OZ, mb, cylY, cylX, mesh };
}

// ---------- Bausteine ----------
const frei = (box, draw) => (pal) => { const P = voxBox(box); draw(P); return P.mesh(pal); };
// Stück in den Maßen der früheren 12-m-Garage: piv = Punkt auf der Wand + Normale ins Zimmer, d = belegte Tiefe
const alt = (box, piv, d, draw) => (pal) => {
  const inner = frei(box, draw)(pal), g = new THREE.Group(); inner.position.set(-piv[0], 0, -piv[1]);
  g.add(inner); g.rotation.y = -Math.atan2(piv[2], piv[3]); g.position.z = -d / 2;
  const o = new THREE.Group(); o.add(g); return o;
};
const wandPoster = (seed) => (pal) => { const p = posterPiece(pal, seed), o = new THREE.Group(); p.rotation.y = -Math.PI / 2; p.position.set(0, 0.165, 0.003); o.add(p); return o; };
// flacher Teppich: Farbe je Voxel (i, j), 0 = nichts
const teppich = (w, d, fn) => (pal) => {
  const nx = Math.round(w * VPM), nz = Math.round(d * VPM), g = new VoxGrid(nx, 1, nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.set(i, 0, j, fn(i, j, nx, nz));
  return geometriesToGroup(g.mesh(pal, F, [-w / 2, 0, -d / 2]), { castShadow: false });
};
const rand = (i, j, nx, nz) => Math.min(i, j, nx - 1 - i, nz - 1 - j);
const SCHRIFT = { D: ['##.', '#.#', '#.#', '#.#', '##.'], R: ['##.', '#.#', '##.', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'], F: ['###', '#..', '##.', '#..', '#..'], T: ['###', '.#.', '.#.', '.#.', '.#.'] };

// Sofateil 1 × 1 m: art mitte | links | rechts | ecke | hocker, a = Bezug, b = Kissen, f = Füße. Nahtlos aneinander stellbar
const sofa = (art, a, b, f) => frei([-0.5, 0, -0.5, 0.5, 0.95, 0.5], ({ mb }) => {
  const L = art === 'links' ? 0.17 : 0, R = art === 'rechts' ? 0.17 : 0, E = art === 'ecke' ? 0.25 : 0, H = art === 'hocker';
  for (const x of [-0.46, 0.38]) for (const z of [-0.46, 0.34]) mb(x, 0, z, x + 0.08, 0.125, z + 0.08, f);
  mb(-0.5, 0.125, -0.5, 0.5, 0.375, H ? 0.5 : 0.4584, a);
  mb(-0.5 + L + E + (L ? 0 : 0.0417), 0.375, H ? -0.4584 : -0.25, 0.5 - R - (R ? 0 : 0.0417), 0.4584, 0.4584, b);
  if (H) return;
  mb(-0.5, 0.375, -0.5, 0.5, 0.875, -0.25, a);
  mb(-0.5 + L + E + 0.0417, 0.4584, -0.25, 0.5 - R - 0.0417, 0.7917, -0.1667, b);
  if (E) { mb(-0.5, 0.375, -0.5, -0.25, 0.875, 0.4584, a); mb(-0.25, 0.4584, -0.1667, -0.1667, 0.7917, 0.4167, b); mb(-0.5, 0.125, 0.4584, 0.4584, 0.375, 0.5, a); mb(-0.5, 0.375, 0.4584, -0.25, 0.875, 0.5, a); }
  if (L) mb(-0.5, 0.125, -0.5, -0.5 + L, 0.625, 0.4584, a);
  if (R) mb(0.5 - R, 0.125, -0.5, 0.5, 0.625, 0.4584, a);
});
const tischBeine = (mb, w, d, h, s, c) => { for (const x of [-w / 2, w / 2 - s]) for (const z of [-d / 2, d / 2 - s]) mb(x, 0, z, x + s, h, z + s, c); };

const M = {
  werkbank: alt([-6, 0, -3.6, -5.2, 1.1, -1.4], [-6, -2.5, 1, 0], 1, (P) => {
    const { mb } = P, BX0 = -6, BX1 = -5.3, BZ0 = -3.5, BZ1 = -1.5;
    mb(BX0, 0.86, BZ0, BX1, 0.9, BZ1, 16);                              // Platte 4 cm
    for (const x of [BX0, BX1 - 0.05]) for (const z of [BZ0, BZ1 - 0.05]) mb(x, 0, z, x + 0.05, 0.86, z + 0.05, 39); // Beine 5 × 5 cm
    mb(BX0, 0.14, BZ0, BX1, 0.18, BZ1, 29);                             // Ablage
    mb(BX1 - 0.45, 0.48, BZ1 - 0.8, BX1, 0.86, BZ1 - 0.05, 29);         // Schubladenblock
    for (let k = 0; k < 3; k++) {
      const y0 = 0.5 + k * 0.12;
      mb(BX1, y0 + 0.1, BZ1 - 0.8, BX1 + 0.01, y0 + 0.12, BZ1 - 0.05, 39); // Fuge
      mb(BX1, y0 + 0.04, BZ1 - 0.5, BX1 + 0.04, y0 + 0.08, BZ1 - 0.35, 17); // Griff
    }
    mb(BX1 - 0.2, 0.9, -3.25, BX1 - 0.02, 1.02, -3.05, 39);             // Schraubstock: Körper
    mb(BX1 - 0.02, 0.94, -3.25, BX1 + 0.06, 1.06, -3.05, 39);           // Backen
    mb(BX1 + 0.06, 0.98, -3.32, BX1 + 0.1, 1.02, -2.98, 17);            // Knebel
    mb(BX0 + 0.25, 0.9, -2.62, BX0 + 0.55, 0.94, -2.58, 29);            // Hammer: Stiel 30 cm
    mb(BX0 + 0.5, 0.9, -2.68, BX0 + 0.55, 0.96, -2.54, 18);             //         Kopf
    mb(BX0 + 0.35, 0.9, -2.1, BX0 + 0.39, 0.94, -2.0, 42);              // Schraubendreher: Griff
    mb(BX0 + 0.36, 0.9, -2.0, BX0 + 0.38, 0.92, -1.85, 17);             //                  Klinge
  }),
  wagen: alt([-4.75, 0, -4, -3.85, 1.0, -3.4], [-4.25, -4, 0, 1], 1, ({ mb }) => {
    // Werkzeugwagen 70 × 45 × 100 cm: Schubladen, Griffe, Deckel, Schiebebügel, Lenkrollen
    const WX0 = -4.6, WX1 = -3.9, WZ0 = -3.95, WZ1 = WZ0 + 0.45;
    mb(WX0, 0.12, WZ0, WX1, 0.95, WZ1, 18);
    for (let k = 0; k < 5; k++) { const y = 0.16 + k * 0.16; mb(WX0, y + 0.12, WZ1, WX1, y + 0.16, WZ1 + 0.01, 39); mb(WX0 + 0.2, y + 0.06, WZ1, WX1 - 0.2, y + 0.1, WZ1 + 0.04, 17); }
    mb(WX0, 0.95, WZ0, WX1, 0.99, WZ1, 17);
    mb(WX0 - 0.08, 0.75, WZ0 + 0.08, WX0 - 0.04, 0.99, WZ1 - 0.08, 17); mb(WX0 - 0.04, 0.95, WZ0 + 0.08, WX0, 0.99, WZ1 - 0.08, 17);
    for (const x of [WX0 + 0.03, WX1 - 0.09]) for (const z of [WZ0 + 0.03, WZ1 - 0.09]) { mb(x, 0, z, x + 0.06, 0.08, z + 0.06, 21); mb(x + 0.01, 0.08, z + 0.01, x + 0.05, 0.12, z + 0.05, 39); }
  }),
  kompressor: alt([4.55, 0, -4, 5.35, 0.65, -3.4], [4.95, -4, 0, 1], 1, ({ mb, cylX }) => {
      // Kompressor 50 l: liegender Kessel Ø 36 cm × 70 cm, Motor, Manometer, Räder
      const KZ = -3.65;
      cylX(0.27, KZ, 0.18, 4.6, 5.3, 18);
      mb(4.7, 0.45, KZ - 0.12, 5.0, 0.62, KZ + 0.1, 39); mb(5.0, 0.48, KZ - 0.08, 5.12, 0.58, KZ + 0.06, 17);
      mb(5.16, 0.45, KZ + 0.04, 5.24, 0.53, KZ + 0.08, 44);
      for (const x of [4.62, 5.22]) { cylX(0.08, KZ - 0.14, 0.08, x, x + 0.04, 21); cylX(0.08, KZ + 0.14, 0.08, x, x + 0.04, 21); }
  }),
  reifenstapel: alt([3.25, 0, -3.9, 3.95, 0.85, -3.2], [3.6, -4, 0, 1], 1, ({ cylY }) => {
      // Reifenstapel: 4 Reifen Ø 63 cm, 20 cm breit, gerundete Flanken
      for (let i = 0; i < 4; i++) { const y = i * 0.2; cylY(3.6, -3.55, 0.315, y + 0.04, y + 0.16, 21, 0.2); cylY(3.6, -3.55, 0.29, y, y + 0.2, 21, 0.21); }
  }),
  fass: alt([5.3, 0, -2.75, 6, 0.95, -2.05], [6, -2.4, -1, 0], 1, ({ cylY }) => {
      // Ölfass 200 l: Ø 58 cm, 88 cm hoch, zwei Rollsicken
      const FX = 5.65, FZ = -2.4;
      cylY(FX, FZ, 0.29, 0, 0.88, 43); cylY(FX, FZ, 0.29, 0.86, 0.9, 39);
      for (const y of [0.29, 0.59]) cylY(FX, FZ, 0.3, y, y + 0.04, 39);
  }),
  couch_alt: alt([5.05, 0, 1.95, 6, 0.9, 4.05], [6, 3.0, -1, 0], 1, ({ mb }) => {
    const SX1 = 6;
    // alte Dreisitzer-Couch 2,0 m: Sitzhöhe 45 cm, Rückenlehne 85 cm, 90 cm tief
    const z0 = 2.0, z1 = 4.0;
    for (const x of [SX1 - 0.85, SX1 - 0.1]) for (const z of [z0 + 0.05, z1 - 0.1]) mb(x, 0, z, x + 0.05, 0.1, z + 0.05, 29);
    mb(SX1 - 0.9, 0.1, z0 + 0.16, SX1, 0.37, z1 - 0.16, 19);
    for (let k = 0; k < 3; k++) { const a = z0 + 0.16 + k * 0.56; mb(SX1 - 0.9, 0.37, a + 0.02, SX1 - 0.22, 0.46, a + 0.54, 40); }
    mb(SX1 - 0.22, 0.37, z0 + 0.16, SX1, 0.85, z1 - 0.16, 19);
    for (let k = 0; k < 3; k++) { const a = z0 + 0.16 + k * 0.56; mb(SX1 - 0.34, 0.46, a + 0.03, SX1 - 0.22, 0.8, a + 0.53, 40); }
    for (const a of [z0, z1 - 0.16]) mb(SX1 - 0.9, 0.1, a, SX1, 0.62, a + 0.16, 40);
  }),
  rack: alt([-5.75, 0, 0.65, -3.45, 2.15, 1.4], [-4.6, 0.65, 0, 1], 1, ({ mb, cylX }) => {
      // Kniebeugenständer: Pfosten 2,1 m, 1,2 m auseinander, Langhantel 2,2 m mit Scheiben Ø 45 cm
      const RZ = 1.0;
      for (const x of [-5.24, -4.04]) {
        mb(x, 0, RZ, x + 0.08, 2.1, RZ + 0.08, 17);
        mb(x - 0.06, 0, RZ - 0.3, x + 0.14, 0.04, RZ + 0.38, 39);
        for (let y = 0.5; y < 2.0; y += 0.125) mb(x + 0.02, y, RZ + 0.08, x + 0.06, y + 0.04, RZ + 0.09, 42);
        mb(x, 1.32, RZ + 0.08, x + 0.08, 1.36, RZ + 0.16, 39); mb(x, 1.36, RZ + 0.12, x + 0.08, 1.44, RZ + 0.16, 39);
      }
      cylX(1.39, RZ + 0.12, 0.025, -5.7, -3.5, 39);
      for (const x of [-5.55, -3.71]) cylX(1.39, RZ + 0.12, 0.225, x, x + 0.06, 21);
  }),
  // Teppiche
  teppich_perser: teppich(3, 2, (i, j, nx, nz) => { const r = rand(i, j, nx, nz); if (i === 0 || i === nx - 1) return j % 2 ? 53 : 0; if (r < 3) return 52; if (r < 4) return 53; if (r < 8) return (i + j) % 4 < 2 ? 54 : 53; if (r < 9) return 53;
    const u = Math.abs(i - nx / 2 + 0.5) / 1.5 + Math.abs(j - nz / 2 + 0.5); return u < 5 ? 53 : u < 10 ? 54 : u < 11.5 ? 53 : (i % 8 === 4 && j % 8 === 4) ? 53 : 52; }),
  teppich_rund: teppich(2, 2, (i, j, nx, nz) => { const r = Math.hypot(i - nx / 2 + 0.5, j - nz / 2 + 0.5); return r > 23.6 ? 0 : r > 21 ? 13 : r > 15 ? 57 : r > 13 ? 13 : r > 6 ? 54 : 13; }),
  teppich_grau: teppich(3, 2, (i, j, nx, nz) => (rand(i, j, nx, nz) === 0 && (i + j) % 2 ? 0 : 55)),
  teppich_ziel: teppich(1, 3, (i, j, nx, nz) => (rand(i, 9, nx, 99) < 2 ? 18 : ((i - 2) >> 2) + (j >> 2) & 1 ? 12 : 13)),
  teppich_gummi: teppich(2, 1, (i, j, nx, nz) => (rand(i, j, nx, nz) < 1 ? 42 : i % 3 === 1 && j % 3 === 1 ? 39 : 21)),
  // Wand
  poster1: wandPoster(3), poster2: wandPoster(7), poster3: wandPoster(11), poster4: wandPoster(19),
  flagge: frei([-0.75, 0, 0, 0.75, 1, 0.09], ({ mb, g, I, OX, OY, OZ }) => {
    mb(-0.7, 0.92, 0, 0.7, 0.96, 0.05, 17);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 20; j++) g.set(I(-0.6667, OX) + i, I(0.0834, OY) + j, 1 + (Math.sin(i * 0.5) > 0.4 ? 1 : 0), (i >> 2) + (j >> 2) & 1 ? 12 : 13);
  }),
  neon_drift: frei([-1, 0, 0, 1, 1, 0.13], ({ mb, g, I, OX, OY }) => {
    mb(-0.9167, 0.125, 0, 0.9167, 0.875, 0.0417, 10);
    for (const y of [0.1667, 0.7917]) mb(-0.875, y, 0.0417, 0.875, y + 0.0417, 0.0834, 59);
    for (const x of [-0.875, 0.8333]) mb(x, 0.1667, 0.0417, x + 0.0417, 0.8334, 0.0834, 59);
    'DRIFT'.split('').forEach((ch, n) => SCHRIFT[ch].forEach((row, r) => row.split('').forEach((c, k) => { if (c === '#') { const x = I(-0.7917, OX) + (n * 4 + k) * 2, y = I(0.6667, OY) - r * 2 - 1; g.box(x, y, 3, x + 1, y + 1, 3, 60); } })));
  }),
  uhr: frei([-0.25, 0, 0, 0.25, 0.5, 0.1], ({ g, I, OX, OY }) => {
    const cx = I(0, OX) - 0.5, cy = I(0.25, OY) - 0.5;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 14; j++) { const r = Math.hypot(i - cx, j - cy); if (r < 5.35) { g.set(i, j, 1, 12); if (r > 4.3) g.set(i, j, 2, 18); else g.set(i, j, 2, 13); } }
    for (let k = 0; k < 4; k++) g.set(Math.round(cx), Math.round(cy) + k, 2, 12); for (let k = 0; k < 3; k++) g.set(Math.round(cx) + k, Math.round(cy), 2, 12);
  }),
  felgenwand: frei([-0.5, 0, 0, 0.5, 1, 0.25], ({ g, I, OX, OY }) => {
    const cx = I(0, OX) - 0.5, cy = I(0.5, OY) - 0.5;
    for (let i = 0; i < 27; i++) for (let j = 0; j < 26; j++) {
      const x = i - cx, y = j - cy, r = Math.hypot(x, y); if (r > 9.2) continue;
      if (r > 7.6) for (let z = 1; z <= 5; z++) g.set(i, j, z, 17);
      else { g.set(i, j, 1, 39); const a = ((Math.atan2(y, x) / (2 * Math.PI) * 5) % 1 + 1) % 1; if (r < 2.2 || Math.abs(a - 0.5) * r < 1.1) for (let z = 3; z <= 4; z++) g.set(i, j, z, r < 1.2 ? 18 : 17); }
    }
  }),
  loescher: frei([-0.2, 0, 0, 0.2, 1, 0.3], ({ mb, cylY }) => { mb(-0.125, 0.25, 0, 0.125, 0.7, 0.0417, 39); cylY(0, 0.145, 0.09, 0.17, 0.67, 18); mb(-0.05, 0.67, 0.1, 0.05, 0.75, 0.19, 39); mb(-0.05, 0.75, 0.1, 0.13, 0.79, 0.19, 12); mb(0.09, 0.38, 0.13, 0.13, 0.75, 0.17, 12); mb(-0.07, 0.38, 0.23, 0.07, 0.54, 0.25, 13); }),
  wandlampe: frei([-0.2, 0, 0, 0.2, 0.5, 0.3], ({ mb }) => { mb(-0.08, 0.13, 0, 0.08, 0.38, 0.04, 39); mb(-0.02, 0.17, 0.04, 0.02, 0.21, 0.17, 39); mb(-0.1, 0.21, 0.08, 0.1, 0.42, 0.25, 14); mb(-0.125, 0.42, 0.04, 0.125, 0.46, 0.29, 39); mb(-0.125, 0.17, 0.04, 0.125, 0.21, 0.29, 39); }),
  wandroehre: frei([-0.75, 0, 0, 0.75, 0.5, 0.15], ({ mb }) => { mb(-0.7, 0.21, 0, 0.7, 0.33, 0.04, 17); mb(-0.7, 0.21, 0.04, -0.62, 0.33, 0.12, 39); mb(0.62, 0.21, 0.04, 0.7, 0.33, 0.12, 39); mb(-0.62, 0.25, 0.04, 0.62, 0.29, 0.09, 14); }),
  lochwand: frei([-1, 0, 0, 1, 1, 0.13], ({ mb, g, I, OX, OY }) => {
    const x0 = I(-0.9583, OX), x1 = I(0.9583, OX) - 1, y0 = I(0.0417, OY), y1 = I(0.9583, OY) - 1;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) g.set(x, y, 1, x === x0 || x === x1 || y === y0 || y === y1 ? 29 : (x - x0) % 2 && (y - y0) % 2 ? 45 : 16);
    const z0 = 0.0417, z1 = 0.0834;
    for (let i = 0; i < 6; i++) { const x = -0.8333 + i * 0.125, l = 0.1667 + i * 0.0417; mb(x, 0.8333 - l, z0, x + 0.0417, 0.8333, z1, 17); mb(x - 0.0417, 0.7917, z0, x + 0.0834, 0.8333, z1, 17); mb(x - 0.0417, 0.8333 - l - 0.0417, z0, x + 0.0834, 0.8333 - l, z1, 17); }
    mb(0.0834, 0.4167, z0, 0.125, 0.7917, z1, 16 + 13); mb(0, 0.75, z0, 0.2084, 0.8333, z1, 39);                                 // Hammer
    mb(0.3333, 0.625, z0, 0.75, 0.7917, z1, 17); mb(0.75, 0.5834, z0, 0.875, 0.8333, z1, 29);                                    // Säge
    for (let i = 0; i < 4; i++) { const x = 0.3333 + i * 0.125; mb(x, 0.3333, z0, x + 0.0834, 0.4584, 0.125, [18, 42, 57, 12][i]); mb(x + 0.0209, 0.1667, z0, x + 0.0626, 0.3333, z1, 17); }  // Schraubendreher
    mb(-0.8333, 0.125, z0, -0.7917, 0.375, z1, 18); mb(-0.7084, 0.125, z0, -0.6667, 0.375, z1, 18); mb(-0.7917, 0.3333, z0, -0.7084, 0.5, z1, 39);   // Zange
    mb(-0.5, 0.125, z0, -0.0834, 0.2084, 0.125, 18); mb(-0.4584, 0.2084, z0, -0.125, 0.25, z1, 39);                             // Nussleiste
  }),
  schluessel: frei([-0.5, 0, 0, 0.5, 0.5, 0.13], ({ mb }) => { mb(-0.4584, 0.375, 0, 0.4584, 0.4584, 0.0417, 29); for (let i = 0; i < 7; i++) { const x = -0.4167 + i * 0.125, l = 0.3333 - i * 0.0334; mb(x, 0.4167 - l, 0.0417, x + 0.0417, 0.4167, 0.0834, 17); mb(x - 0.0417, 0.4167 - l - 0.0417, 0.0417, x + 0.0834, 0.4167 - l + 0.0209, 0.0834, 17); } }),
  schlauch: frei([-0.25, 0, 0, 0.25, 0.5, 0.25], ({ g, mb, I, OX, OY }) => { mb(-0.04, 0.04, 0, 0.04, 0.46, 0.04, 39); const cx = I(0, OX) - 0.5, cy = I(0.27, OY) - 0.5; for (let i = 0; i < 15; i++) for (let j = 0; j < 14; j++) { const r = Math.hypot(i - cx, j - cy); if (r < 5.2) { g.set(i, j, 2, 39); g.set(i, j, 5, r < 1.5 ? 39 : r > 4.2 ? 39 : 0); } if (r < 4.6 && r > 1) for (let z = 3; z <= 4; z++) g.set(i, j, z, 56); } mb(0.13, 0, 0.09, 0.17, 0.2, 0.13, 56); }),
  // Lampen
  lampe_schirm: frei([-0.3, 0, -0.3, 0.3, 1.75, 0.3], ({ cylY }) => { cylY(0, 0, 0.17, 0, 0.0417, 39); cylY(0, 0, 0.03, 0.04, 1.35, 53); for (let k = 0; k < 8; k++) cylY(0, 0, 0.25 - k * 0.0125, 1.2917 + k * 0.0417, 1.3334 + k * 0.0417, k === 0 || k === 7 ? 53 : 14, k === 7 ? -1 : 0.16); }),
  lampe_bogen: frei([-0.5, 0, -0.3, 0.5, 2.05, 0.3], ({ g, mb, cylY, I, OX, OY, OZ }) => {
    cylY(-0.3, 0, 0.17, 0, 0.0834, 13); const n = 60;
    for (let i = 0; i <= n; i++) { const t = i / n, x = -0.3 + 0.62 * t * t, y = 0.08 + 1.85 * Math.sin(t * Math.PI * 0.62) / Math.sin(Math.PI / 2); const a = I(x, OX), b = I(y, OY), c = I(0, OZ); g.box(a, b, c - 1, a, b, c, 17); }
    for (let k = 0; k < 4; k++) cylY(0.32, 0, 0.09 + k * 0.025, 1.6667 - k * 0.0417, 1.7084 - k * 0.0417, 17); cylY(0.32, 0, 0.12, 1.5, 1.5417, 14);
  }),
  lampe_led: frei([-0.2, 0, -0.2, 0.2, 1.65, 0.2], ({ mb }) => { mb(-0.1667, 0, -0.1667, 0.1667, 0.0417, 0.1667, 12); mb(-0.0834, 0.0417, -0.0834, 0.0834, 1.5834, 0.0834, 12); mb(-0.0417, 0.0834, 0.0834, 0.0417, 1.5417, 0.125, 59); mb(-0.0417, 0.0834, -0.125, 0.0417, 1.5417, -0.0834, 59); }),
  lampe_bau: frei([-0.45, 0, -0.45, 0.45, 1.85, 0.45], ({ mb, g, I, OX, OY, OZ }) => {
    for (const a of [0.5, 2.6, 4.7]) for (let i = 0; i <= 20; i++) { const t = i / 20, x = I(Math.cos(a) * 0.38 * (1 - t), OX), z = I(Math.sin(a) * 0.38 * (1 - t), OZ), y = I(t * 0.65, OY); g.box(x, y, z, x, y + 1, z, 42); }
    mb(-0.0209, 0.6, -0.0209, 0.0209, 1.5, 0.0209, 39); mb(-0.4167, 1.45, -0.0417, 0.4167, 1.4917, 0, 39);
    for (const x of [-0.4167, 0.0834]) { mb(x, 1.5, -0.0834, x + 0.3333, 1.75, 0.0417, 42); mb(x + 0.0417, 1.5417, 0.0417, x + 0.2917, 1.7084, 0.0834, 14); }
  }),
  // Tische
  tisch_holz: frei([-0.5, 0, -0.5, 0.5, 0.6, 0.5], ({ mb, cylY }) => { tischBeine(mb, 0.75, 0.75, 0.38, 0.0834, 29); mb(-0.4167, 0.375, -0.4167, 0.4167, 0.4167, 0.4167, 16); mb(-0.35, 0.125, -0.35, 0.35, 0.1667, 0.35, 29); cylY(0.17, -0.12, 0.05, 0.4167, 0.5, 44); mb(-0.29, 0.4167, 0, -0.0834, 0.4584, 0.29, 18); }),
  tisch_lang: frei([-1, 0, -0.5, 1, 0.6, 0.5], ({ mb, cylY }) => { tischBeine(mb, 1.6, 0.6, 0.38, 0.0417, 39); mb(-0.8334, 0.375, -0.3334, 0.8334, 0.4167, 0.3334, 29); mb(-0.75, 0.1667, -0.25, 0.75, 0.2084, 0.25, 39); cylY(0.45, 0.05, 0.05, 0.4167, 0.5, 44); mb(-0.4167, 0.4167, -0.17, -0.125, 0.4584, 0.08, 32); mb(-0.375, 0.4584, -0.125, -0.1667, 0.5, 0.04, 33); }),
  tisch_reifen: frei([-0.4, 0, -0.4, 0.4, 0.6, 0.4], ({ cylY, mb }) => { for (const y of [0, 0.2084]) { cylY(0, 0, 0.31, y + 0.0417, y + 0.1667, 21, 0.2); cylY(0, 0, 0.285, y, y + 0.2084, 21, 0.21); } cylY(0, 0, 0.34, 0.4167, 0.4584, 58); mb(-0.17, 0.4584, 0.04, -0.09, 0.5417, 0.12, 18); }),
  tisch_motor: frei([-0.5, 0, -0.5, 0.5, 0.7, 0.5], ({ mb, cylX }) => {
    mb(-0.25, 0, -0.2084, 0.25, 0.125, 0.2084, 39); mb(-0.2917, 0.125, -0.1667, 0.2917, 0.25, 0.1667, 17);                       // Block mit Ölwanne
    for (const s of [-1, 1]) { mb(-0.2917, 0.25, s * 0.0834, 0.2917, 0.375, s * 0.25, 17); mb(-0.25, 0.375, s * 0.125, 0.25, 0.4167, s * 0.25, 18); for (let k = 0; k < 4; k++) mb(-0.25 + k * 0.1334, 0.2084, s * 0.25, -0.2084 + k * 0.1334, 0.2917, s * 0.2917, 39); }
    mb(-0.1667, 0.25, -0.0834, 0.1667, 0.4167, 0.0834, 39); cylX(0.2084, 0, 0.0834, -0.3334, -0.2917, 21);
    for (const x of [-0.375, 0.3334]) for (const z of [-0.375, 0.3334]) mb(x, 0, z, x + 0.0417, 0.4584, z + 0.0417, 17);
    mb(-0.4584, 0.4584, -0.4584, 0.4584, 0.5, 0.4584, 58);
    for (const z of [-0.4584, 0.4167]) mb(-0.4584, 0.4584, z, 0.4584, 0.5, z + 0.0417, 17); for (const x of [-0.4584, 0.4167]) mb(x, 0.4584, -0.4584, x + 0.0417, 0.5, 0.4584, 17);
    mb(-0.2917, 0.4584, -0.2917, 0.2917, 0.5, 0.2917, 0);                                                                       // Sichtöffnung auf den Motor
  }),
  // Fitness
  hantelbank: frei([-0.5, 0, -1, 0.5, 1.15, 1], ({ mb, cylX }) => {
    mb(-0.1667, 0.4167, -0.75, 0.1667, 0.5, 0.5, 22); for (const z of [-0.6667, 0.375]) { mb(-0.0417, 0, z, 0.0417, 0.4167, z + 0.0834, 39); mb(-0.25, 0, z, 0.25, 0.0417, z + 0.0834, 39); }
    for (const x of [-0.375, 0.2917]) { mb(x, 0, -0.875, x + 0.0834, 0.9167, -0.7917, 17); mb(x, 0.9167, -0.875, x + 0.0834, 1, -0.8334, 42); mb(x, 0, -0.9584, x + 0.0834, 0.0417, -0.625, 39); }
    cylX(0.9584, -0.8125, 0.03, -0.5, 0.5, 17); for (const x of [-0.5, 0.4167]) cylX(0.9584, -0.8125, 0.17, x, x + 0.0834, 21);
    for (const z of [0.7, 0.88]) { mb(-0.1, 0.0625, z - 0.02, 0.1, 0.1, z + 0.02, 39); for (const x of [-0.17, 0.09]) cylX(0.085, z, 0.085, x, x + 0.08, 21); }
  }),
  boxsack: frei([-0.5, 0, -0.5, 0.5, 2.25, 0.5], ({ mb, cylY }) => {
    mb(-0.4167, 0, -0.4584, -0.3334, 0.0834, 0.4167, 39); mb(0.3334, 0, -0.4584, 0.4167, 0.0834, 0.4167, 39); mb(-0.4167, 0, -0.4584, 0.4167, 0.0834, -0.375, 39);
    mb(-0.0417, 0.0834, -0.4584, 0.0417, 2.2084, -0.375, 39); mb(-0.0417, 2.125, -0.4584, 0.0417, 2.2084, 0.125, 39); mb(-0.0209, 1.8334, 0.0625, 0.0209, 2.125, 0.1042, 17);
    cylY(0, 0.0834, 0.18, 0.6667, 1.8334, 23); cylY(0, 0.0834, 0.18, 0.6667, 0.7084, 20); cylY(0, 0.0834, 0.18, 1.7917, 1.8334, 20); cylY(0, 0.0834, 0.18, 1.25, 1.3334, 13);
  }),
  // Deko
  kuehlschrank: frei([-0.4, 0, -0.5, 0.4, 1.85, 0.4], ({ mb }) => { mb(-0.3334, 0.0417, -0.4584, 0.3334, 1.7917, 0.2084, 18); mb(-0.3334, 1.2084, 0.2084, 0.3334, 1.7917, 0.25, 18); mb(-0.3334, 0.0834, 0.2084, 0.3334, 1.1667, 0.25, 18); for (const y of [0.75, 1.25]) mb(0.2084, y, 0.25, 0.25, y + 0.3334, 0.2917, 17); mb(-0.25, 1.5417, 0.25, 0, 1.625, 0.2917, 13); mb(-0.2084, 0.9, 0.25, -0.0834, 1.0417, 0.2709, 42); mb(-0.2917, 0, -0.4167, 0.2917, 0.0417, 0.1667, 12); }),
  fernseher: frei([-1, 0, -0.5, 1, 1.45, 0.4], ({ mb }) => {
    mb(-0.9167, 0.0834, -0.4584, 0.9167, 0.4584, 0, 29); mb(-0.875, 0.125, 0, -0.0417, 0.4167, 0.0417, 16); mb(0.0417, 0.125, 0, 0.875, 0.4167, 0.0417, 16); for (const x of [-0.125, 0.0834]) mb(x, 0.25, 0.0417, x + 0.0417, 0.3334, 0.0834, 17);
    for (const x of [-0.875, 0.7917]) for (const z of [-0.4167, -0.0834]) mb(x, 0, z, x + 0.0834, 0.0834, z + 0.0417, 39);
    mb(-0.25, 0.4584, -0.3334, 0.25, 0.5, -0.125, 12); mb(-0.0417, 0.5, -0.25, 0.0417, 0.5834, -0.2084, 12); mb(-0.7084, 0.5834, -0.25, 0.7084, 1.4167, -0.1667, 12); mb(-0.6667, 0.625, -0.1667, 0.6667, 1.375, -0.125, 62);
    mb(-0.6667, 0.625, -0.1667, 0.6667, 0.875, -0.125, 39); mb(-0.0834, 0.625, -0.1667, 0.0834, 0.7084, -0.125, 13); mb(-0.25, 0.75, -0.1667, 0.25, 0.875, -0.125, 18); mb(-0.1667, 0.875, -0.1667, 0.1667, 0.9584, -0.125, 12);   // Rennspiel auf dem Schirm
    mb(0.4167, 0.4584, -0.3334, 0.6667, 0.5417, -0.0834, 12); mb(0.4584, 0.5, -0.0834, 0.5, 0.5209, -0.0625, 59);
  }),
  automat: frei([-0.45, 0, -0.5, 0.45, 1.9, 0.5], ({ mb, cylY }) => {
    for (const x of [-0.375, 0.3334]) { mb(x, 0, -0.4167, x + 0.0417, 1.8334, 0.2084, 57); mb(x, 0, 0.2084, x + 0.0417, 1, 0.375, 57); }
    mb(-0.3334, 0.0417, -0.4167, 0.3334, 0.875, 0.1667, 12); mb(-0.3334, 0.875, -0.4167, 0.3334, 0.9584, 0.375, 12); mb(-0.3334, 0.9584, -0.4167, 0.3334, 1.75, -0.0834, 12);
    mb(-0.2917, 1.0417, -0.0834, 0.2917, 1.5, -0.0417, 62); mb(-0.0417, 1.125, -0.0834, 0.0417, 1.2084, -0.0417, 14); mb(-0.2084, 1.3334, -0.0834, 0.2084, 1.375, -0.0417, 60);
    mb(-0.3334, 1.5834, -0.4167, 0.3334, 1.8334, 0.1667, 12); mb(-0.2917, 1.625, 0.1667, 0.2917, 1.7917, 0.2084, 60);
    cylY(-0.17, 0.2, 0.02, 0.9584, 1.0417, 17); mb(-0.2084, 1.0417, 0.1667, -0.125, 1.125, 0.25, 18); for (const x of [0.04, 0.1667]) mb(x, 0.9584, 0.2084, x + 0.0834, 1, 0.2917, x > 0.1 ? 32 : 42);
    mb(-0.0834, 0.375, 0.1667, 0.0834, 0.5834, 0.2084, 39); mb(-0.0209, 0.4584, 0.2084, 0.0209, 0.5, 0.2292, 42);
  }),
  pflanze: frei([-0.45, 0, -0.45, 0.45, 1.45, 0.45], ({ cylY, g, I, OX, OY, OZ }) => {
    for (let k = 0; k < 8; k++) cylY(0, 0, 0.13 + k * 0.008, k * 0.0417, (k + 1) * 0.0417, 61); cylY(0, 0, 0.15, 0.2917, 0.3334, 29); cylY(0, 0, 0.03, 0.33, 0.75, 29);
    for (let b = 0; b < 11; b++) { const a = b * 2.4, len = 0.3 + hash3(b, 1, 3) * 0.12, h = 0.5 + b * 0.05; for (let i = 0; i <= 16; i++) { const t = i / 16, r = len * t, y = h + 0.42 * t - 0.36 * t * t, w = Math.round(1.6 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08))); const x = I(Math.cos(a) * r, OX), z = I(Math.sin(a) * r, OZ), yy = I(y, OY); g.box(x - (w > 1 ? 1 : 0), yy, z - (w > 1 ? 1 : 0), x + (w ? 1 : 0), yy, z + (w ? 1 : 0), i % 5 === 2 ? 51 : 50); } }
  }),
  // Werkzeug
  schweissgeraet: frei([-0.45, 0, -0.5, 0.45, 1.45, 0.45], ({ mb, cylY, cylX }) => {
    mb(-0.2917, 0.125, -0.4584, 0.2917, 0.1667, 0.375, 39); mb(-0.25, 0.1667, -0.0834, 0.25, 0.7084, 0.3334, 57); mb(-0.25, 0.625, 0.3334, 0.25, 0.7084, 0.375, 12); mb(-0.2084, 0.4584, 0.3334, 0.2084, 0.5834, 0.375, 13);
    for (const x of [-0.125, 0.0834]) mb(x, 0.4584, 0.375, x + 0.0417, 0.5417, 0.4167, 12); mb(-0.125, 0.25, 0.3334, 0.125, 0.375, 0.375, 45);
    cylY(0, -0.27, 0.125, 0.1667, 1.1667, 51); cylY(0, -0.27, 0.08, 1.1667, 1.25, 51); mb(-0.0417, 1.25, -0.3125, 0.0417, 1.3334, -0.2292, 53); mb(-0.125, 0.8334, -0.4167, 0.125, 0.875, -0.125, 39);
    for (const x of [-0.375, 0.2917]) cylX(0.125, -0.3125, 0.125, x, x + 0.0834, 21); for (const x of [-0.25, 0.1667]) cylX(0.0625, 0.29, 0.0625, x, x + 0.0834, 21);
    mb(-0.25, 0.7084, 0.0417, -0.2084, 0.875, 0.0834, 39); mb(0.2084, 0.7084, 0.0417, 0.25, 0.875, 0.0834, 39); mb(-0.25, 0.875, 0.0417, 0.25, 0.9167, 0.0834, 39);
    mb(0.25, 0.375, 0.125, 0.3334, 0.625, 0.25, 21); mb(0.0834, 0.7084, 0.125, 0.2084, 0.75, 0.29, 56);
  }),
  presse: frei([-0.5, 0, -0.45, 0.5, 1.8, 0.45], ({ mb, cylY }) => {
    for (const x of [-0.4167, 0.2917]) { mb(x, 0, -0.0834, x + 0.125, 1.7084, 0.0834, 57); mb(x, 0, -0.375, x + 0.125, 0.0834, 0.375, 57); for (let y = 0.375; y < 1.1; y += 0.1667) mb(x + 0.0417, y, 0.0834, x + 0.0834, y + 0.0417, 0.0877, 45); }
    mb(-0.4167, 1.5834, -0.125, 0.4167, 1.75, 0.125, 57); mb(-0.375, 0.6667, -0.125, 0.375, 0.7917, 0.125, 39); cylY(0, 0, 0.09, 1.2084, 1.5834, 18); cylY(0, 0, 0.05, 0.9584, 1.2084, 17); mb(-0.17, 0.7917, -0.0834, 0.17, 0.8334, 0.0834, 17);
    mb(0.4167, 1.0834, -0.04, 0.4584, 1.2917, 0.0834, 18); mb(0.4167, 1.25, 0.0834, 0.4584, 1.2917, 0.4167, 17); mb(-0.0834, 1.4167, 0.0834, 0.0834, 1.5834, 0.125, 44);
  }),
  reifenmaschine: frei([-0.5, 0, -0.5, 0.5, 1.75, 0.5], ({ mb, cylY }) => {
    mb(-0.3334, 0, -0.25, 0.3334, 0.625, 0.4167, 18); mb(-0.3334, 0, -0.25, 0.3334, 0.0834, 0.4167, 12); cylY(0, 0.0834, 0.25, 0.625, 0.7084, 17); for (const [x, z] of [[-0.2084, 0.04], [0.125, 0.04], [-0.04, -0.125], [-0.04, 0.2084]]) mb(x, 0.7084, z, x + 0.0834, 0.75, z + 0.0834, 39);
    mb(-0.0834, 0, -0.4584, 0.0834, 1.625, -0.2917, 39); mb(-0.0417, 1.5417, -0.2917, 0.0417, 1.625, 0.17, 17); mb(-0.0417, 1, 0.0834, 0.0417, 1.7084, 0.1667, 17); mb(-0.0834, 0.9167, 0.0417, 0.0834, 1, 0.2084, 39);
    cylY(0, 0.0834, 0.31, 0.7917, 0.9167, 21, 0.2); mb(0.3334, 0.125, -0.125, 0.4167, 0.5417, 0.25, 39); mb(0.4167, 0.25, 0, 0.4584, 0.5417, 0.2084, 42); for (const x of [-0.25, -0.0834, 0.0834]) mb(x, 0.0417, 0.4167, x + 0.125, 0.0834, 0.4584, 17);
  }),
  getriebeheber: frei([-0.5, 0, -0.5, 0.5, 1.35, 0.5], ({ mb, cylY }) => {
    mb(-0.4167, 0.0834, -0.0417, 0.4167, 0.1667, 0.0417, 18); mb(-0.0417, 0.0834, -0.4167, 0.0417, 0.1667, 0.4167, 18); for (const [x, z] of [[-0.4167, 0], [0.4167, 0], [0, -0.4167], [0, 0.4167]]) mb(x - 0.0417, 0, z - 0.0417, x + 0.0417, 0.0834, z + 0.0417, 21);
    cylY(0, 0, 0.08, 0.1667, 0.75, 18); cylY(0, 0, 0.045, 0.75, 1, 17); mb(-0.2084, 1, -0.2084, 0.2084, 1.0417, 0.2084, 39); for (const x of [-0.25, 0.1667]) for (const z of [-0.25, 0.1667]) mb(x, 1.0417, z, x + 0.0834, 1.125, z + 0.0834, 42);
    mb(0.0834, 0.25, -0.0209, 0.29, 0.29, 0.0209, 39); mb(0.25, 0.25, -0.0834, 0.29, 0.29, 0.0834, 12); mb(-0.0834, 1.0417, -0.125, 0.0834, 1.25, 0.125, 17); mb(-0.125, 1.0417, -0.1667, 0.125, 1.2084, -0.125, 17);
  }),
  motorkran: frei([-0.5, 0, -1, 0.5, 1.85, 1], ({ mb, g, I, OX, OY, OZ }) => {
    for (const s of [-1, 1]) { mb(s * 0.375, 0.0834, -0.7084, s * 0.4584, 0.1667, 0.75, 42); for (const z of [-0.6667, 0.6667]) mb(s * 0.375, 0, z, s * 0.4584, 0.0834, z + 0.0834, 21); }
    mb(-0.4584, 0.0834, -0.7084, 0.4584, 0.1667, -0.5834, 42); mb(-0.0625, 0.1667, -0.7084, 0.0625, 1.5, -0.5834, 42);
    for (let i = 0; i <= 32; i++) { const z = I(-0.6667 + i * 0.0417, OZ), y = I(1.4584 + i * 0.009, OY); g.box(I(-0.0417, OX), y, z, I(0.0417, OX) - 1, y + 2, z, 42); }
    for (let i = 0; i <= 18; i++) { const t = i / 18, z = I(-0.5417 + t * 0.4, OZ), y = I(0.75 + t * 0.75, OY); g.box(I(-0.0417, OX), y, z, I(0.0417, OX) - 1, y + 1, z, t < 0.55 ? 39 : 17); }
    mb(-0.0209, 1.0834, 0.6, 0.0209, 1.75, 0.6417, 17); mb(-0.0834, 1, 0.5834, 0.0417, 1.0834, 0.6667, 39); mb(-0.0834, 1.0417, 0.5834, -0.0417, 1.125, 0.6667, 39);
  }),
};
for (const [f, a, b, c] of [['grau', 46, 47, 29], ['leder', 20, 41, 17], ['rot', 48, 49, 17]]) for (const art of ['mitte', 'links', 'rechts', 'ecke', 'hocker']) M['sofa_' + art + '_' + f] = sofa(art, a, b, c);

// Fertiges Modell eines Objekts (Geometrie zwischengespeichert und geteilt, nie freigeben)
const fertig = new Map(); let PAL = null;
export function itemModell(id) {
  if (!M[id]) return new THREE.Group();
  if (!fertig.has(id)) fertig.set(id, M[id](PAL ||= makePalette(0x00e5ff)));
  const g = fertig.get(id).clone(); g.traverse((o) => { o.userData.shared = true; o.castShadow = o.receiveShadow = false; });
  return g;
}
// Größe in m für Greifen und Kamera
export function itemHoehe(id) { const it = itemById(id); return it.kind === 'wand' ? it.h * WAND : it.h; }
export const hatModell = (id) => !!M[id];

// Poster A0 (84 × 117 cm = 20 × 28 Voxel), Auto-Motiv mit Schriftzug und Rahmen, flach an der Wand (Ebene x = 0)
function posterPiece(pal, seed) {
  const W = 20, Hh = 28, g = new VoxGrid(1, Hh, W);
  const bg = 30 + Math.floor(hash3(seed, 1, 1) * 7);
  const car = 30 + ((bg - 30 + 3) % 7), wheel = 37, text = bg === 35 ? 37 : 35;
  const inCar = (a, b) => {
    if (b >= 10 && b <= 15.9 && a >= 4 && a <= 27.9) return !(b >= 15 && (a < 6 || a > 25.9));
    if (b >= 16 && b <= 20.9) { const l = 10 + (b - 16), r = 22.9 - (b - 16) * 0.6; return a >= l && a <= r; }
    return false;
  };
  for (let i = 0; i < W; i++) for (let j = 0; j < Hh; j++) {
    const a = (i + 0.5) / W * 32, b = (j + 0.5) / Hh * 40, ai = Math.floor(a), bi = Math.floor(b);
    let id = bg;
    if (i === 0 || i === W - 1 || j === 0 || j === Hh - 1) id = 37;
    else if (Math.hypot(a - 10, b - 10) < 3.3 || Math.hypot(a - 23, b - 10) < 3.3) id = Math.hypot(a - 10, b - 10) < 1.4 || Math.hypot(a - 23, b - 10) < 1.4 ? 35 : wheel;
    else if (inCar(a, b)) id = (bi === 18 || bi === 19) && a >= 13 && a <= 20.9 ? 35 : car;
    else if (bi === 13 && ai >= 26) id = 31;
    else if (bi === 13 && ai <= 5 && ai >= 4) id = 30;
    else if (b >= 27 && b <= 33.9 && a >= 5 && a <= 26.9 && (ai % 4 !== 3) && hash3(seed, ai, bi >> 1) < 0.62) id = text;
    else if (b >= 4 && b <= 5.9) id = 36 === bg ? 37 : 36;
    else if (bi === 3 && ai % 6 < 3) id = 35;
    else if (b > 22 && hash3(seed, ai, bi) < 0.02) id = 35;
    g.set(0, j, W - 1 - i, id);
  }
  return geometriesToGroup(meshVoxels({ x0: 0, y0: 0, z0: 0, x1: 1, y1: Hh, z1: W, get: (x, y, z) => g.get(x, y, z), palette: pal, scale: F, offset: [0, 0, -W / 2 * F] }), { castShadow: false });
}

// Pixel-Fläche in 24 px/m (eine Voxel-Lage): Farbe je Pixel aus der Palette mit demselben Rauschen wie die Voxel
export function pixelTex(w, h, fn, pal) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), img = cx.createImageData(w, h), D = img.data, c = new THREE.Color();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const id = fn(x, y), o = (x + w * y) * 4;
    if (!id) { D[o + 3] = 0; continue; }
    const p = pal[id]; c.set(p.color);
    const m = 1 + ((hash3(x, y, 7) - 0.5) * 2) * (p.jitter || 0);
    D[o] = Math.min(255, c.r * 255 * m); D[o + 1] = Math.min(255, c.g * 255 * m); D[o + 2] = Math.min(255, c.b * 255 * m); D[o + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

