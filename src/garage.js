// Garage: feste Kamera in der echten Garage aus der Welt (Julius, 2026-12-20). Jede Garage sieht innen aus wie ihr
// Gebäude: Wände, Tore, Decke und die Umgebung kommen aus den Welt-Kacheln (24 Voxel/m, gleicher Code wie draußen),
// darüber die Einrichtung dieser Garage (Möbel, Boden, Wandverkleidung, Licht), Stellplätze, Hebebühnen und die Autos.
// Raum-Koordinaten (garagenTypen.js): x quer, z vom Tor ins Gebäude, Arbeitsplatz bei x = 0, z = CAR_Z.
// Die Kamera bleibt immer im Raum (keine Wand wird weggeschnitten); in kleinen Garagen rückt sie näher und nimmt mehr Weitwinkel.
// Möbel in 24 Voxeln/m und echten Metermaßen; sie suchen sich freie Wandplätze (Stellplätze, Tore, Pfeiler frei).
import * as THREE from 'three';
import { VoxGrid, meshVoxels, geometriesToGroup, hash3 } from './voxel.js';
import { NEONS } from './tuning.js';
import { buildLift } from './lift.js';
import { CAR_Z } from './garagenTypen.js';

const VPM = 24, F = 1 / VPM;                    // 24 Voxel/m wie die Karosserie
const WHEEL_YAW = 0.55;   // Felgen-Ansicht: Kamera so weit vor der Felgenachse (weiter links im Bild, man sieht auch die Front)
const LIFT_H = 1.35;                            // Höhe der hochgefahrenen Bühne

// Ersatz, falls die Garage keinen Raum aus der Welt hat (alte Welt): Raum wie früher, 12 × 10,75 × 4,5 m
const FALLBACK = { size: 'start', X0: -6, X1: 6, Z0: -4, Z1: 6.5, H: 4.5, doors: [{ x0: -1.5, x1: 1.5, h: 2.75, lift: true }], slots: [{ x: 0, z: CAR_Z, rot: 0 }], obst: [], wins: [], hebebuehnen: 1, plaetze: 1 };

function makePalette(neon) {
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
  set(10, 0x2c2f33, { jitter: 0.02 }); set(11, 0xf1c40f, { jitter: 0.02 }); // Epoxid + Linie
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
  return pal;
}

// Kleines Voxel-Gitter in Metern: Quader, stehende/liegende Zylinder. box = [x0, y0, z0, x1, y1, z1] (Bereich in m)
function voxBox(box) {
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

// ---------- Möbel ----------
// In den Maßen der früheren 12-m-Garage gezeichnet (Werte in m). piv = Bezugspunkt auf der Wand + Normale ins Zimmer,
// A = Länge entlang der Wand, B = Tiefe in den Raum. Beim Aufstellen wird das Stück an eine freie Wand gedreht.
function furniture(d) {
  const L = [];
  // Werkbank 2,0 × 0,7 m (Arbeitshöhe 0,9 m), ab Werkzeugstufe 2 mit Lochwand und Werkzeug
  L.push({ key: 'tool', A: 2.2, B: 0.8, walls: 'LGBR', box: [-6, 0, -3.6, -5.2, 2.1, -1.4], piv: [-6, -2.5, 1, 0], draw(P) {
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
    if (d.tool >= 1) {
      // Lochwand 2,0 × 1,0 m über der Werkbank, Löcher im 8-cm-Raster
      const { g, I, OX, OY, OZ } = P, lx = I(BX0, OX), ly0 = I(1.05, OY), ly1 = I(2.05, OY) - 1, lz0 = I(BZ0, OZ), lz1 = I(BZ1, OZ) - 1;
      for (let y = ly0; y <= ly1; y++) for (let z = lz0; z <= lz1; z++) g.set(lx, y, z, (y - ly0) % 2 === 1 && (z - lz0) % 2 === 1 ? 45 : 16);
      const tx = BX0 + 1 / VPM, tx1 = tx + 1 / VPM;                     // Werkzeug hängt 1 Voxel vor der Wand
      for (let i = 0; i < 6; i++) {                                     // Schraubenschlüssel 12–27 cm, nach Größe
        const z = -3.35 + i * 0.09, len = 0.12 + i * 0.03;
        mb(tx, 1.9 - len, z, tx1, 1.9, z + 0.04, 17);
        mb(tx, 1.86 - len, z - 0.02, tx1, 1.9 - len, z + 0.06, 17);
      }
      mb(tx, 1.45, -2.78, tx1, 1.78, -2.74, 29); mb(tx, 1.78, -2.84, tx1, 1.84, -2.68, 39); // Hammer
      mb(tx, 1.55, -2.5, tx1, 1.67, -2.05, 17); mb(tx, 1.53, -2.05, tx1, 1.71, -1.93, 29);  // Säge
      mb(tx, 1.3, -1.85, tx1, 1.5, -1.81, 42); mb(tx, 1.5, -1.87, tx1, 1.54, -1.79, 39);    // Zange
    }
  } });
  if (d.tool >= 1) L.push({ key: 'tool', A: 0.95, B: 0.55, walls: 'GLBR', box: [-4.75, 0, -4, -3.85, 1.0, -3.5], piv: [-4.25, -4, 0, 1], draw({ mb }) {
    // Werkzeugwagen 70 × 45 × 100 cm: Schubladen, Griffe, Deckel, Schiebebügel, Lenkrollen
    const WX0 = -4.6, WX1 = -3.9, WZ0 = -3.95, WZ1 = WZ0 + 0.45;
    mb(WX0, 0.12, WZ0, WX1, 0.95, WZ1, 18);
    for (let k = 0; k < 5; k++) { const y = 0.16 + k * 0.16; mb(WX0, y + 0.12, WZ1, WX1, y + 0.16, WZ1 + 0.01, 39); mb(WX0 + 0.2, y + 0.06, WZ1, WX1 - 0.2, y + 0.1, WZ1 + 0.04, 17); }
    mb(WX0, 0.95, WZ0, WX1, 0.99, WZ1, 17);
    mb(WX0 - 0.08, 0.75, WZ0 + 0.08, WX0 - 0.04, 0.99, WZ1 - 0.08, 17); mb(WX0 - 0.04, 0.95, WZ0 + 0.08, WX0, 0.99, WZ1 - 0.08, 17);
    for (const x of [WX0 + 0.03, WX1 - 0.09]) for (const z of [WZ0 + 0.03, WZ1 - 0.09]) { mb(x, 0, z, x + 0.06, 0.08, z + 0.06, 21); mb(x + 0.01, 0.08, z + 0.01, x + 0.05, 0.12, z + 0.05, 39); }
  } });
  if (d.tool >= 2) {
    L.push({ key: 'tool', A: 0.9, B: 0.6, walls: 'GLBR', box: [4.55, 0, -4, 5.35, 0.65, -3.4], piv: [4.95, -4, 0, 1], draw({ mb, cylX }) {
      // Kompressor 50 l: liegender Kessel Ø 36 cm × 70 cm, Motor, Manometer, Räder
      const KZ = -3.65;
      cylX(0.27, KZ, 0.18, 4.6, 5.3, 18);
      mb(4.7, 0.45, KZ - 0.12, 5.0, 0.62, KZ + 0.1, 39); mb(5.0, 0.48, KZ - 0.08, 5.12, 0.58, KZ + 0.06, 17);
      mb(5.16, 0.45, KZ + 0.04, 5.24, 0.53, KZ + 0.08, 44);
      for (const x of [4.62, 5.22]) { cylX(0.08, KZ - 0.14, 0.08, x, x + 0.04, 21); cylX(0.08, KZ + 0.14, 0.08, x, x + 0.04, 21); }
    } });
    L.push({ key: 'tool', A: 0.75, B: 0.75, walls: 'GLBR', box: [3.25, 0, -3.9, 3.95, 0.85, -3.2], piv: [3.6, -4, 0, 1], draw({ cylY }) {
      // Reifenstapel: 4 Reifen Ø 63 cm, 20 cm breit, gerundete Flanken
      for (let i = 0; i < 4; i++) { const y = i * 0.2; cylY(3.6, -3.55, 0.315, y + 0.04, y + 0.16, 21, 0.2); cylY(3.6, -3.55, 0.29, y, y + 0.2, 21, 0.21); }
    } });
    L.push({ key: 'tool', A: 0.7, B: 0.7, walls: 'RLGB', box: [5.3, 0, -2.75, 6, 0.95, -2.05], piv: [6, -2.4, -1, 0], draw({ cylY }) {
      // Ölfass 200 l: Ø 58 cm, 88 cm hoch, zwei Rollsicken
      const FX = 5.65, FZ = -2.4;
      cylY(FX, FZ, 0.29, 0, 0.88, 43); cylY(FX, FZ, 0.29, 0.86, 0.9, 39);
      for (const y of [0.29, 0.59]) cylY(FX, FZ, 0.3, y, y + 0.04, 39);
    } });
  }
  const SX1 = 6;
  if (d.sofa === 1) L.push({ key: 'sofa', A: 2.1, B: 0.95, walls: 'BLRG', box: [5.05, 0, 1.95, 6, 0.9, 4.05], piv: [6, 3.0, -1, 0], draw({ mb }) {
    // alte Dreisitzer-Couch 2,0 m: Sitzhöhe 45 cm, Rückenlehne 85 cm, 90 cm tief
    const z0 = 2.0, z1 = 4.0;
    for (const x of [SX1 - 0.85, SX1 - 0.1]) for (const z of [z0 + 0.05, z1 - 0.1]) mb(x, 0, z, x + 0.05, 0.1, z + 0.05, 29);
    mb(SX1 - 0.9, 0.1, z0 + 0.16, SX1, 0.37, z1 - 0.16, 19);
    for (let k = 0; k < 3; k++) { const a = z0 + 0.16 + k * 0.56; mb(SX1 - 0.9, 0.37, a + 0.02, SX1 - 0.22, 0.46, a + 0.54, 40); }
    mb(SX1 - 0.22, 0.37, z0 + 0.16, SX1, 0.85, z1 - 0.16, 19);
    for (let k = 0; k < 3; k++) { const a = z0 + 0.16 + k * 0.56; mb(SX1 - 0.34, 0.46, a + 0.03, SX1 - 0.22, 0.8, a + 0.53, 40); }
    for (const a of [z0, z1 - 0.16]) mb(SX1 - 0.9, 0.1, a, SX1, 0.62, a + 0.16, 40);
  } });
  if (d.sofa === 2) L.push({ key: 'sofa', A: 2.3, B: 2.0, walls: 'BLRG', box: [4.0, 0, 1.75, 6, 0.95, 4.05], piv: [6, 2.9, -1, 0], draw({ mb, cylY }) {
    // Ledersofa 2,2 m + Couchtisch 110 × 60 cm
    const z0 = 1.8, z1 = 4.0;
    for (const x of [SX1 - 0.88, SX1 - 0.1]) for (const z of [z0 + 0.05, z1 - 0.1]) mb(x, 0, z, x + 0.05, 0.12, z + 0.05, 17);
    mb(SX1 - 0.95, 0.12, z0 + 0.18, SX1, 0.38, z1 - 0.18, 20);
    for (let k = 0; k < 3; k++) { const a = z0 + 0.18 + k * 0.613; mb(SX1 - 0.95, 0.38, a + 0.02, SX1 - 0.25, 0.47, a + 0.6, 41); }
    mb(SX1 - 0.25, 0.38, z0 + 0.18, SX1, 0.9, z1 - 0.18, 20);
    for (const y of [0.55, 0.67, 0.79]) mb(SX1 - 0.29, y, z0 + 0.2, SX1 - 0.25, y + 0.04, z1 - 0.2, 41);
    for (const a of [z0, z1 - 0.18]) mb(SX1 - 0.95, 0.12, a, SX1, 0.64, a + 0.18, 20);
    const tx0 = SX1 - 1.95, tz0 = 2.35;
    mb(tx0, 0.42, tz0, tx0 + 0.6, 0.46, tz0 + 1.1, 29);
    for (const x of [tx0 + 0.03, tx0 + 0.53]) for (const z of [tz0 + 0.03, tz0 + 1.03]) mb(x, 0, z, x + 0.04, 0.42, z + 0.04, 39);
    cylY(tx0 + 0.18, tz0 + 0.25, 0.045, 0.46, 0.56, 44);
    mb(tx0 + 0.3, 0.46, tz0 + 0.6, tx0 + 0.51, 0.5, tz0 + 0.9, 32);
  } });
  if (d.gym >= 1) L.push({ key: 'gym', A: 3.6, B: 1.6, walls: 'LBRG', box: [-6, 0, 2.75, -4.2, 0.5, 6.35], piv: [-6, 4.55, 1, 0], draw({ mb, cylX }) {
    // Flachbank 1,2 m × 30 cm, 45 cm hoch, zwei Kurzhanteln 35 cm, Matte 1,8 × 0,6 m
    mb(-5.2, 0.38, 2.8, -4.9, 0.46, 4.0, 22);
    for (const z of [2.9, 3.84]) { mb(-5.08, 0, z, -5.02, 0.38, z + 0.06, 39); mb(-5.25, 0, z, -4.85, 0.04, z + 0.06, 39); }
    for (const z of [3.1, 3.45]) { const x = -4.6; mb(x, 0.06, z - 0.02, x + 0.35, 0.1, z + 0.02, 39); for (const e of [x, x + 0.29]) cylX(0.085, z, 0.085, e, e + 0.06, 21); }
    mb(-6, 0, 4.5, -5.4, 0.04, 6.3, 21);
  } });
  if (d.gym >= 2) {
    L.push({ key: 'gym', A: 2.4, B: 0.8, walls: 'GLBR', box: [-5.75, 0, 0.65, -3.45, 2.15, 1.4], piv: [-4.6, 0.65, 0, 1], draw({ mb, cylX }) {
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
    } });
    L.push({ key: 'gym', A: 0.7, B: 0.7, walls: 'LGBR', box: [-3.25, 0, 4.55, -2.75, 2.45, 5.25], piv: [-3, 4.55, 0, 1], draw({ mb, cylY }) {
      // Boxsack Ø 35 cm, 1,2 m, an Kette und Wandgalgen (2,4 m hoch, 45 cm Ausladung)
      cylY(-3.0, 5.0, 0.175, 0.7, 1.9, 23);
      cylY(-3.0, 5.0, 0.175, 1.86, 1.9, 20); cylY(-3.0, 5.0, 0.175, 0.7, 0.74, 20);
      mb(-3.02, 1.9, 4.98, -2.98, 2.32, 5.02, 39);                      // Kette
      mb(-3.04, 2.32, 4.55, -2.96, 2.4, 5.06, 39);                      // Galgen-Arm
      mb(-3.1, 2.0, 4.55, -2.9, 2.44, 4.59, 39);                        // Wandplatte
      mb(-3.02, 2.06, 4.59, -2.98, 2.1, 4.9, 39);                       // Strebe
    } });
  }
  return L;
}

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
function pixelTex(w, h, fn, pal) {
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

export class Garage {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d0f12);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 160);
    this.camera.position.set(0, 4.6, 10.5);
    this.camera.lookAt(0, 1.2, 0);
    this.room = null;            // Einrichtung (wird bei jeder Änderung neu gebaut)
    this.worldG = null;          // Welt-Kacheln der Garage (nur beim Wechsel der Garage neu)
    this.tileCache = new Map();  // Garage → { g, todo } (vorgebaut beim Heranfahren)
    // Boden draußen, ohne Schnitt gezeichnet: wo das Puppenhaus Wände wegschneidet, sieht man Boden statt Himmel darunter
    this.bg = new THREE.Scene();
    this.bgGround = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7d7a72 }));
    this.bgGround.position.y = -0.06; this.bg.add(this.bgGround);
    this.R = FALLBACK;
    this.lights = new THREE.Group();
    this.scene.add(this.lights);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    this.carSlot = new THREE.Group();
    this.scene.add(this.carSlot);
    this.parked = new THREE.Group();
    this.scene.add(this.parked);
    this.time = 0;
    this.clip = [];
    this.noRoom = new Set();     // Deko, die in dieser Garage keinen Platz findet (Hinweis im Menü)
    this.slotLifts = [];
    this.model = null; this.lift = null; this.anim = null;
    this.carZ = CAR_Z; this.liftE = 0; this.liftT = 0; this.swingE = 1; this.hoodE = 0; this.hoodT = 0; this.trunkE = 0; this.trunkT = 0; this.gateE = 0; this.shiftE = 0; this.shiftT = 0; this.upE = 0; this.upT = 0; this.steerE = 1;
    this.view = 'home'; this.uYaw = this.uYawT = 0; this.uPitch = this.uPitchT = 0; this.uZoom = this.uZoomT = 1;
    const p0 = this.viewPose('home'); this.camPos = p0.pos.clone(); this.camLook = p0.look.clone();
    this.sky = new THREE.PointLight(0xffd6a0, 70, 18, 1.2); this.scene.add(this.sky);
    this.buildGate();
  }

  get hasLift() { return (this.R.hebebuehnen ?? 1) > 0; }

  // Garage wechseln: Raum aus der Welt holen (Kacheln in 24 Voxel/m, dieselben Gebäude wie draußen)
  // W: NeuWelt (welt.js) mit buildChunk; room: aus haeuser.js (garagenTypen.js)
  setPlace(key, room, W) {
    if (this.placeKey === key && (this.worldG || !room)) return false;
    this.placeKey = key;
    if (this.worldG) { this.scene.remove(this.worldG); this.worldG = null; }
    this.R = room || FALLBACK;
    this.buildGate();
    if (this.lift && !this.hasLift) { this.lift.group.removeFromParent(); this.lift = null; }
    if (!room || !W || !W.buildChunk) return true;
    const e = this.tiles(key, room, W, Infinity);
    this.worldG = e.g; this.scene.add(e.g);
    return true;
  }

  // Im Hintergrund vorbauen (eine Kachel pro Aufruf), wenn man sich einer Garage nähert
  prewarm(key, room, W) {
    if (!room || !W || !W.buildChunk) return;
    const e = this.tileCache.get(key);
    if (e && !e.todo.length) return;
    this.tiles(key, room, W, 0);
  }

  // Welt-Kacheln einer Garage (zwischengespeichert, max. 4 Garagen)
  tiles(key, room, W, budget) {
    let e = this.tileCache.get(key);
    if (!e) {
      e = this.newTiles(room);
      this.tileCache.set(key, e);
      for (const [k, o] of this.tileCache) {
        if (this.tileCache.size <= 4) break;
        if (k === key || o.g === this.worldG) continue;
        o.g.traverse((m) => m.geometry && !m.userData.shared && m.geometry.dispose()); this.tileCache.delete(k);
      }
    }
    // schon gebaute Welt-Kacheln in voller Auflösung einfach kopieren (Geometrie geteilt, kostet fast nichts)
    if (e.todo.length && W.chunks) {
      const have = new Map();
      for (const c of W.chunks.values()) if (c.g && c.V === VPM) have.set(c.cx + ',' + c.cz, c.g);
      e.todo = e.todo.filter(([i, j]) => {
        const src = have.get(i * 32 + ',' + j * 32); if (!src) return true;
        const c = src.clone(); c.traverse((o) => { o.castShadow = false; o.receiveShadow = false; o.userData.shared = true; }); e.g.add(c); return false;
      });
    }
    while (e.todo.length && budget-- > 0) {
      const [i, j] = e.todo.shift();
      try { const c = W.buildChunk(i, j, VPM); c.traverse((o) => { o.castShadow = false; o.receiveShadow = false; }); e.g.add(c); } catch (err) { console.warn('Garage: Kachel', i, j, err); }
    }
    return e;
  }

  // Makler-Modell: dasselbe Gebäude grob (8 Voxel/m, Detailstufe – im Modell 1:30 kleiner als ein Pixel), zwischengespeichert
  modelOf(key, room, W) {
    this.modelCache ||= new Map();
    let g = this.modelCache.get(key);
    if (!g) {
      const e = this.newTiles(room); g = e.g;
      const have = new Map();
      if (W.chunks) for (const c of W.chunks.values()) if (c.g && (c.V === 8 || c.V === VPM)) have.set(c.cx + ',' + c.cz, c.g);
      for (const [i, j] of e.todo) {
        const src = have.get(i * 32 + ',' + j * 32);
        try { const c = src ? src.clone() : W.buildChunk(i, j, 8); c.traverse((o) => { o.castShadow = false; o.receiveShadow = false; }); g.add(c); } catch (err) { console.warn('Modell: Kachel', i, j, err); }
      }
      this.modelCache.set(key, g);
    }
    return g.clone();
  }

  newTiles(R) {
    const rx = R.nz, rz = -R.nx, nx = R.nx, nz = R.nz;
    // Welt → Raum: x = (P − C)·r, z = (P − C)·n + CAR_Z, y = P.y − Boden
    const M = new THREE.Matrix4().set(
      rx, 0, rz, -(R.cx * rx + R.cz * rz),
      0, 1, 0, -R.y,
      nx, 0, nz, -(R.cx * nx + R.cz * nz) + CAR_Z,
      0, 0, 0, 1);
    const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(M);
    // Kacheln über dem Raum, vor dem Tor 14 m mehr (Blick hinaus)
    const toW = (x, z) => [R.cx + x * rx + (z - CAR_Z) * nx, R.cz + x * rz + (z - CAR_Z) * nz];
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of [[R.X0 - 3, R.Z0 - 14], [R.X1 + 3, R.Z0 - 14], [R.X0 - 3, R.Z1 + 3], [R.X1 + 3, R.Z1 + 3]]) { const p = toW(x, z); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const CH = 32, todo = [];
    for (let j = Math.floor(z0 / CH); j <= Math.floor(z1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) todo.push([i, j]);
    return { g, todo };
  }

  // Einrichtung dieser Garage (state.decor) und Stellplätze (opt.slots = Ausbaustufen) bauen
  build(state, opt = {}) {
    if (this.room) { this.scene.remove(this.room); this.room.traverse((o) => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); }
    this.lights.clear();
    const R = this.R, d = state.decor, neon = NEONS[state.neon];
    const pal = makePalette(neon);
    const root = new THREE.Group(); this.room = root; this.scene.add(root);
    this.bg.background = new THREE.Color(opt.night ? 0x0b0e16 : 0x9cc3e4);
    this.scene.background = null;   // Himmel kommt aus this.bg (sonst löscht der zweite Durchgang den Boden wieder)
    this.bgGround.material.color.setHex(opt.night ? 0x1c1d22 : 0x7d7a72);
    const gs = opt.slots || [0];
    const W = R.X1 - R.X0, Dp = R.Z1 - R.Z0;

    // --- belegte Flächen: Stellplätze, Fahrweg vom Tor, Hebebühne, Kamera-Bereich, Pfeiler, Tore ---
    const occ = [];
    const carRect = (s, m = 0.35) => {
      const hl = 2.95 + m, hw = 1.05 + m, c = Math.abs(Math.cos(s.rot)), sn = Math.abs(Math.sin(s.rot));
      const ax = c * hw + sn * hl, az = sn * hw + c * hl; return [s.x - ax, s.z - az, s.x + ax, s.z + az];
    };
    R.slots.forEach((s, i) => { occ.push(carRect(s, i === 0 ? 0.5 : 0.35)); if (s.rot === 0 && s.z - 3 > R.Z0) { const r = carRect(s); occ.push([r[0], R.Z0, r[2], r[1]]); } });
    occ.push([-2.1, CAR_Z - 3.4, 2.1, CAR_Z + 3.4]);                 // Hebebühne (Säulen 1,8 m neben der Mitte)
    occ.push([-1.2, CAR_Z + 3.2, 6.5, CAR_Z + 9.5], [1.8, CAR_Z - 3.6, 6.5, CAR_Z + 9.5]); // Kamera-Bereich (Ansichten von rechts vorn)
    for (const o of R.obst) occ.push(o);
    for (const dr of R.doors) occ.push([dr.x0 - 0.1, R.Z0 - 0.1, dr.x1 + 0.1, R.Z0 + 1.2]);
    const hit = (a, b) => a[0] < b[2] - 1e-6 && a[2] > b[0] + 1e-6 && a[1] < b[3] - 1e-6 && a[3] > b[1] + 1e-6;
    const free = (r) => r[0] >= R.X0 - 1e-3 && r[2] <= R.X1 + 1e-3 && r[1] >= R.Z0 - 1e-3 && r[3] <= R.Z1 + 1e-3 && !occ.some((o) => hit(o, r));
    // Wände: Punkt auf der Wand bei Position a, Normale ins Zimmer
    const WALLS = {
      L: { n: [1, 0], at: (a) => [R.X0, a], lo: R.Z0, hi: R.Z1, rect: (a, A, B) => [R.X0, a - A / 2, R.X0 + B, a + A / 2] },
      R: { n: [-1, 0], at: (a) => [R.X1, a], lo: R.Z0, hi: R.Z1, rect: (a, A, B) => [R.X1 - B, a - A / 2, R.X1, a + A / 2] },
      G: { n: [0, 1], at: (a) => [a, R.Z0], lo: R.X0, hi: R.X1, rect: (a, A, B) => [a - A / 2, R.Z0, a + A / 2, R.Z0 + B] },
      B: { n: [0, -1], at: (a) => [a, R.Z1], lo: R.X0, hi: R.X1, rect: (a, A, B) => [a - A / 2, R.Z1 - B, a + A / 2, R.Z1] },
    };
    // freien Platz suchen: Wände in der Reihenfolge des Stücks, möglichst nah am Arbeitsplatz (dort schaut die Kamera hin)
    const spot = (A, B, walls) => {
      let best = null;
      for (const wk of walls) {
        const Wl = WALLS[wk];
        for (let a = Wl.lo + A / 2; a <= Wl.hi - A / 2 + 1e-6; a += 0.25) {
          const r = Wl.rect(a, A, B); if (!free(r)) continue;
          const p = Wl.at(a), dist = Math.hypot(p[0] + 1.5, p[1] - CAR_Z) + walls.indexOf(wk) * 3;
          if (!best || dist < best.dist) best = { wk, a, r, dist };
        }
      }
      return best;
    };
    this.noRoom = new Set();
    for (const it of furniture(d)) {
      const s = spot(it.A, it.B, it.walls);
      if (!s) { this.noRoom.add(it.key); continue; }
      occ.push(s.r);
      const vb = voxBox(it.box); it.draw(vb);
      const inner = vb.mesh(pal), [px, pz, pnx, pnz] = it.piv, Wl = WALLS[s.wk];
      inner.position.set(-px, 0, -pz);
      const grp = new THREE.Group(); grp.add(inner);
      grp.rotation.y = Math.atan2(Wl.n[0], Wl.n[1]) - Math.atan2(pnx, pnz);
      const p = Wl.at(s.a); grp.position.set(p[0], 0, p[1]);
      root.add(grp);
    }

    // --- Poster: auf freier Wand (keine Tore, Fenster, Pfeiler), Unterkante 1,35 m ---
    if (d.poster >= 1) {
      const used = [], nP = d.poster >= 2 ? 4 : 1;
      const blocked = (wk, a0, a1) => (wk === 'G' && R.doors.some((dr) => a1 > dr.x0 - 0.2 && a0 < dr.x1 + 0.2))
        || R.wins.some((w) => w.wall === wk && w.y0 < 2.6 && a1 > w.a0 - 0.15 && a0 < w.a1 + 0.15)
        || used.some((u) => u.wk === wk && a1 > u.a0 - 0.5 && a0 < u.a1 + 0.5)
        || ((wk === 'L' || wk === 'R') && R.obst.some((o) => (wk === 'L' ? o[0] <= R.X0 + 0.01 : o[2] >= R.X1 - 0.01) && a1 > o[1] - 0.1 && a0 < o[3] + 0.1));
      for (let k = 0; k < nP; k++) {
        let best = null;
        for (const wk of ['G', 'L', 'B']) {
          const Wl = WALLS[wk];
          for (let a = Wl.lo + 0.6; a <= Wl.hi - 0.6; a += 0.2) {
            if (blocked(wk, a - 0.42, a + 0.42)) continue;
            const p = Wl.at(a), dist = Math.hypot(p[0] + 1, p[1] - CAR_Z) + (wk === 'B' ? 4 : 0);
            if (!best || dist < best.dist) best = { wk, a, dist };
          }
        }
        if (!best) break;
        used.push({ wk: best.wk, a0: best.a - 0.42, a1: best.a + 0.42 });
        const Wl = WALLS[best.wk], grp = new THREE.Group(); grp.add(posterPiece(pal, [3, 7, 11, 19][k]));
        grp.rotation.y = Math.atan2(Wl.n[0], Wl.n[1]) - Math.PI / 2;
        const p = Wl.at(best.a); grp.position.set(p[0] + Wl.n[0] * 0.003, 1.35, p[1] + Wl.n[1] * 0.003); root.add(grp);
      }
    }

    // --- Boden (Stufe 0 = Boden des Gebäudes): eine Lage über dem Rohboden, 24 px/m ---
    if (d.floor >= 1) {
      const pw = Math.round(W * VPM), ph = Math.round(Dp * VPM);
      const lines = R.slots.filter((s, k) => k < gs.length).map((s) => carRect(s, 0.25));
      const tex = pixelTex(pw, ph, (i, j) => {
        const x = R.X0 + (i + 0.5) / VPM, z = R.Z0 + (j + 0.5) / VPM;
        if (d.floor === 1) return (i % 18 === 0 || j % 18 === 0) ? 9 : 8;                                  // Fliesen 75 cm mit Fuge
        if (d.floor === 2) return lines.some((r) => (Math.abs(x - r[0]) < 0.06 || Math.abs(x - r[2]) < 0.06) && z > r[1] && z < r[3]) ? 11 : 10; // Epoxid, gelbe Linien an den Plätzen
        return (Math.floor((x - R.X0) * 2) + Math.floor((z - R.Z0) * 2)) % 2 ? 12 : 13;                    // Schachbrett 50 cm
      }, pal);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), new THREE.MeshLambertMaterial({ map: tex }));
      m.rotation.x = -Math.PI / 2; m.position.set((R.X0 + R.X1) / 2, F, (R.Z0 + R.Z1) / 2); root.add(m);
    }
    // --- Wandverkleidung (Stufe 0 = Wand des Gebäudes): eine Lage vor den Wänden, bis unter die Fenster, Tore frei ---
    if (d.walls >= 1) {
      const panel = (wk, len, a0) => {
        const wins = R.wins.filter((w) => w.wall === wk), hT = Math.min(R.H, wins.length ? Math.min(...wins.map((w) => w.y0)) - 0.05 : R.H);
        const pw = Math.round(len * VPM), ph = Math.round(hT * VPM);
        if (pw < 2 || ph < 2) return;
        const tex = pixelTex(pw, ph, (i, jj) => {
          const j = ph - 1 - jj, a = a0 + (i + 0.5) / VPM, h = (j + 0.5) / VPM;
          if (wk === 'G' && R.doors.some((dr) => a > dr.x0 && a < dr.x1 && h < dr.h + 0.05)) return 0;
          if (d.walls === 1) return hash3(i >> 1, j >> 1, 9) < 0.08 ? 7 : 3;                               // Putz mit Flecken
          if (h >= 1.6 && h < 1.85) return 5;                                                               // Rennstreifen
          if ((h >= 1.5 && h < 1.55) || (h >= 1.9 && h < 1.95)) return 20;
          if (h < 0.17) return 39;                                                                          // Sockelleiste
          return 4;
        }, pal);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(len, hT), new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5 }));
        const Wl = WALLS[wk], p = Wl.at(a0 + len / 2);
        m.position.set(p[0] + Wl.n[0] * F, hT / 2, p[1] + Wl.n[1] * F);
        m.rotation.y = Math.atan2(Wl.n[0], Wl.n[1]);
        if (wk === 'L' || wk === 'B') m.scale.x = -1;   // dort läuft die Bildbreite gegen die Wand-Richtung
        root.add(m);
      };
      panel('G', W, R.X0); panel('B', W, R.X0); panel('L', Dp, R.Z0); panel('R', Dp, R.Z0);
    }

    // --- Stellplätze: Ausgebaut = gelbe Linien + Radstopper, Hebebühne = eigene Bühne ---
    this.slotLifts = [];
    gs.forEach((lv, i) => {
      const s = R.slots[i]; if (!s || i === 0) return;
      if (lv >= 1) {
        const vb = voxBox([-1.5, 0, -3.1, 1.5, 0.2, 3.1]);
        for (const sx of [-1.4, 1.32]) vb.mb(sx, 0, -3.0, sx + 0.08, F, 3.0, 11);                        // gelbe Seitenlinien 8 cm
        for (const sx of [-0.75, 0.45]) { vb.mb(sx, 0, 2.15, sx + 0.3, 0.1, 2.3, 21); vb.mb(sx + 0.04, 0.06, 2.15, sx + 0.12, 0.1, 2.3, 42); vb.mb(sx + 0.18, 0.06, 2.15, sx + 0.26, 0.1, 2.3, 42); } // Radstopper 30 cm
        const grp = vb.mesh(pal); grp.rotation.y = s.rot; grp.position.set(s.x, 0, s.z); root.add(grp);
      }
      if (lv >= 2) { const L = buildLift(1.85); L.group.rotation.y = s.rot; L.group.position.set(s.x, 0, s.z); L.setHeight(0.1); L.setSwing(1); root.add(L.group); this.slotLifts[i] = L; }
    });

    // --- Licht: Leuchten über dem Raum verteilt (in hohen Hallen an langen Seilen), Punktlichter am Arbeitsplatz ---
    const hang = Math.min(R.H, 4.4), low = hang < 3;
    const cable = (x, z, y) => { if (R.H - y > 0.02) { const vb = voxBox([x - 0.03, y, z - 0.03, x + 0.03, R.H, z + 0.03]); vb.mb(x - 0.02, y, z - 0.02, x + 0.02, R.H, z + 0.02, 45); root.add(vb.mesh(pal)); } };
    const big = W * Dp > 200, sp = big ? 6 : 3;
    const grid = (sx, sz) => { const out = [], nx = Math.max(1, Math.round(W / sx)), nz = Math.max(1, Math.round(Dp / sz)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) out.push([R.X0 + (i + 0.5) * W / nx, R.Z0 + (k + 0.5) * Dp / nz]); return out; };
    if (d.light === 0) {                                                // nackte Glühbirnen an der Strippe
      const pts = big ? grid(8, 8) : [[-1.2, CAR_Z + 0.7]];
      for (const [x, z] of pts) { const y = hang - (low ? 0.3 : 0.79), vb = voxBox([x - 0.07, y - 0.15, z - 0.07, x + 0.07, y + 0.1, z + 0.07]); vb.mb(x - 0.06, y, z - 0.06, x + 0.06, y + 0.08, z + 0.06, 39); vb.mb(x - 0.06, y - 0.12, z - 0.06, x + 0.06, y, z + 0.06, 14); root.add(vb.mesh(pal)); cable(x, z, y + 0.08); }
      const p = new THREE.PointLight(0xffd59a, big ? 30 : 14, big ? 30 : 18, 1.4); p.position.set(-1.2, hang - 0.6, CAR_Z + 0.7); this.lights.add(p);
      const p2 = new THREE.PointLight(0xffd59a, 6, 12, 1.4); p2.position.set(1.5, hang - 0.9, CAR_Z + 3.2); this.lights.add(p2);
    } else if (d.light === 1) {                                         // Leuchtstoff-Wannen 1,5 m an Seilen
      for (const [xc, z] of grid(sp + 0.2, sp)) {
        const x0 = xc - 0.75, y = hang - (low ? 0.12 : 0.4), vb = voxBox([x0, y - 0.06, z - 0.1, x0 + 1.5, y + 0.14, z + 0.1]);
        vb.mb(x0, y + 0.04, z - 0.08, x0 + 1.5, y + 0.12, z + 0.08, 17); vb.mb(x0 + 0.04, y, z - 0.04, x0 + 1.46, y + 0.04, z + 0.04, 14);
        root.add(vb.mesh(pal)); cable(x0 + 0.2, z, y + 0.12); cable(x0 + 1.28, z, y + 0.12);
      }
      const p = new THREE.PointLight(0xf2f7ff, big ? 40 : 26, big ? 30 : 22, 1.2); p.position.set(0, hang - 0.3, CAR_Z + 0.7); this.lights.add(p);
      const p2 = new THREE.PointLight(0xf2f7ff, 12, 18, 1.2); p2.position.set(0, hang - 0.3, CAR_Z - 3.5); this.lights.add(p2);
    } else {                                                            // LED-Panels 62 × 62 cm + RGB-Streifen über dem Sockel
      for (const [x, z] of grid(sp - 0.5, sp)) {
        const y = hang, vb = voxBox([x - 0.32, y - 0.06, z - 0.32, x + 0.32, y, z + 0.32]);
        vb.mb(x - 0.31, y - 0.04, z - 0.31, x + 0.31, y, z + 0.31, 39); vb.mb(x - 0.27, y - 0.05, z - 0.27, x + 0.27, y - 0.04, z + 0.27, 14);
        root.add(vb.mesh(pal)); if (R.H > hang + 0.05) { cable(x - 0.25, z, y); cable(x + 0.25, z, y); }
      }
      const strip = (wk, len, a0) => { const Wl = WALLS[wk], m = new THREE.Mesh(new THREE.BoxGeometry(len, F, F), new THREE.MeshBasicMaterial({ color: neon })), p = Wl.at(a0 + len / 2); m.position.set(p[0] + Wl.n[0] * F * 1.5, 0.17 + F / 2, p[1] + Wl.n[1] * F * 1.5); m.rotation.y = Math.atan2(Wl.n[0], Wl.n[1]); root.add(m); };
      strip('L', Dp, R.Z0); strip('R', Dp, R.Z0); strip('B', W, R.X0);
      const xs = [R.X0, ...R.doors.flatMap((dr) => [dr.x0, dr.x1]).sort((p, q) => p - q), R.X1];
      for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.1) strip('G', xs[i + 1] - xs[i], xs[i]);
      const p = new THREE.PointLight(0xffffff, big ? 50 : 34, big ? 34 : 24, 1.1); p.position.set(0, hang - 0.2, CAR_Z + 0.7); this.lights.add(p);
      const p2 = new THREE.PointLight(neon, 10, 12, 1.5); p2.position.set(0, 0.6, CAR_Z - 2.3); this.lights.add(p2);
    }
    this.lights.add(new THREE.HemisphereLight(0xffffff, 0x444444, d.light === 0 ? 0.3 : 0.55));
    this.sky.position.set(0, 3.4, R.Z0 - 5); this.sky.intensity = opt.night ? 12 : 70;
  }

  // geparkte Autos (Modelle aus main.js): list = [{ model, slot }]
  setParked(list) {
    for (const c of [...this.parked.children]) this.parked.remove(c);
    for (const { model, slot } of list) {
      const s = this.R.slots[slot]; if (!s) continue;
      const g = model.group, c = (model.dims.front + model.dims.rear) / 2;
      g.rotation.set(0, s.rot, 0); model.body.rotation.set(0, 0, 0);
      g.position.set(s.x - Math.sin(s.rot) * c, this.slotLifts[slot] ? 0.02 : 0, s.z - Math.cos(s.rot) * c);
      if (model.hood) model.hood.set(0);
      this.parked.add(g);
    }
  }

  // ---------- Rolltor, Hebebühne, Auto, Kamera ----------
  buildGate() {
    // Rolltor im Arbeitsplatz-Tor (Größe des Tors), Lamellen 12,5 cm in 24 Voxeln/m, rollt nach oben in den Wickelkasten
    for (const o of [this.gate, this.gateFix]) if (o) { this.scene.remove(o); o.traverse((q) => q.geometry?.dispose()); }
    const R = this.R, dr = R.doors.find((q) => q.lift) || R.doors[0];
    const GW = dr.x1 - dr.x0, GH = dr.h, cx = (dr.x0 + dr.x1) / 2;
    const nx = Math.round(GW * VPM), ny = Math.round(GH * VPM), g = new VoxGrid(nx, ny, 5);
    const pal = [, { color: 0x4a4d52, jitter: 0.03 }, { color: 0x9da3a8, jitter: 0.05 }, { color: 0xe8a33a, jitter: 0.03 }, { color: 0x1a1a1a, jitter: 0.02 }, { color: 0x55595e, jitter: 0.04 }];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { g.set(x, y, 1, 1); g.set(x, y, 2, 1); if (y % 3 === 0) g.set(x, y, 3, 2); }
    const hc = nx >> 1;
    for (let x = hc - 4; x <= hc + 3; x++) g.set(x, 22, 3, 3); g.set(hc - 4, 21, 3, 3); g.set(hc + 3, 21, 3, 3); // Griff 33 cm auf 0,9 m
    g.set(hc + 6, 19, 3, 4); g.set(hc + 6, 20, 3, 2);                                                         // Schloss
    this.gate = new THREE.Group(); this.gate.position.set(cx, GH, 0);
    const m = geometriesToGroup(g.mesh(pal, F, [-GW / 2, 0, R.Z0 + F]), { castShadow: false }); m.position.y = -GH;
    this.gate.add(m);
    // Wickelkasten (25 × 30 cm) und Führungsschienen innen vor der Torwand
    const f = new VoxGrid(nx + 6, 8, 8);
    f.box(0, 0, 0, nx + 5, 7, 7, 5);
    const rails = new VoxGrid(nx + 6, ny, 2);
    rails.box(0, 0, 0, 1, ny - 1, 1, 5); rails.box(nx + 4, 0, 0, nx + 5, ny - 1, 1, 5);
    const fix = new THREE.Group();
    fix.add(geometriesToGroup(f.mesh(pal, F, [-GW / 2 - 3 * F, GH, R.Z0 + F]), { castShadow: false }), geometriesToGroup(rails.mesh(pal, F, [-GW / 2 - 3 * F, 0, R.Z0 + 4 * F]), { castShadow: false }));
    fix.position.x = cx;
    this.gateFix = fix;
    this.scene.add(this.gate, fix);
  }

  setCar(model) {
    if (this.model) this.model.group.removeFromParent();
    this.model = model;
    if (!model) return;
    this.carSlot.add(model.group);
    if (this.hasLift && (!this.lift || Math.abs(this.lift.W - model.dims.W) > 0.01)) {
      if (this.lift) this.lift.group.removeFromParent();
      this.lift = buildLift(model.dims.W);
      this.lift.group.position.z = CAR_Z;
      this.scene.add(this.lift.group);
    }
    if (!this.hasLift && this.lift) { this.lift.group.removeFromParent(); this.lift = null; }
    if (model.hood) model.hood.set(this.hoodE);
    if (model.trunk) model.trunk.set(this.trunkE);
    this.place();
  }

  // Auto auf die Bühne setzen: Teller heben die Karosserie an der Unterkante an (ohne Bühne: steht auf dem Boden)
  place() {
    const m = this.model; if (!m) return;
    const rideH = m.body.position.y, low = Math.min(0.12, rideH - 0.02), h = this.lift ? low + (LIFT_H - low) * this.liftE : 0;
    if (this.lift) { this.lift.setHeight(h); this.lift.setSwing(this.swingE); }
    m.group.position.set(0, Math.max(0, h - rideH), this.carZ - (m.dims.front + m.dims.rear) / 2);
    m.group.rotation.set(0, 0, 0); m.body.rotation.set(0, 0, 0); // immer gerade (keine Fahrtrichtung/Neigung aus der Stadt)
  }

  // Kamera-Ansichten relativ zum Auto
  // focus: Kamera zielt auf das echte Teil im gebauten Auto ('wheel', 'nitro', 'exhaust'), sonst feste Ansicht
  setView(name, focus = null) { if (name !== this.view || focus !== this.focus) { this.uYawT = 0; this.uPitchT = 0; this.uZoomT = 1; } this.view = name; this.focus = focus; }
  focusPose() {
    const m = this.model; if (!m || !this.focus) return null;
    m.group.updateMatrixWorld(true);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    if (this.focus === 'wheel' || this.focus === 'fender') {
      const w = m.wheels.filter((x) => x.front).sort((a, b) => b.pivot.position.x - a.pivot.position.x)[0]; if (!w) return null;
      const c = w.pivot.getWorldPosition(V3(0, 0, 0)), q = w.pivot.getWorldQuaternion(new THREE.Quaternion());
      const n = V3(1, 0, 0).applyQuaternion(q); n.y = 0; n.normalize();
      const a = Math.atan2(n.z, n.x) + WHEEL_YAW, far = this.focus === 'fender' ? 2.3 : 1.45;
      return { pos: V3(c.x + Math.cos(a) * far, c.y + 0.16 * far, c.z + Math.sin(a) * far), look: c };
    }
    if (this.focus === 'nitro') {
      if (!m.nitroAt) return null;
      const c = m.body.localToWorld(V3(...m.nitroAt)), back = Math.sign(c.z - CAR_Z) || -1;
      return { pos: V3(c.x + 0.9, c.y + 2.0, c.z + back * 1.25), look: c };
    }
    if (this.focus === 'exhaust') {
      const t = m.exOut; if (!t || !t.length) return null;
      const c = V3(0, 0, 0), d = V3(0, 0, 0);
      for (const [x, y, z, ux, uy, uz] of t) { c.add(V3(x, y, z)); d.add(V3(ux, uy, uz)); }
      c.multiplyScalar(1 / t.length); d.normalize();
      let spread = 0; for (const [x, y, z] of t) spread = Math.max(spread, c.distanceTo(V3(x, y, z)));
      const end = Math.sign(c.z) || -1, off = V3(d.x + 0.65, c.y > 0.7 ? 0.8 : 0.45, d.z * 0.6 + 0.8 * end).normalize();
      if (d.y > 0.6) c.y -= 0.25;
      const far = Math.min(3.4, 1.9 + spread * 1.2);
      const look = m.group.localToWorld(c.clone());
      return { pos: look.clone().addScaledVector(off, far), look };
    }
    return null;
  }
  orbitBy(dx, dy) { this.uYawT -= dx * 0.008; this.uPitchT = Math.max(-0.5, Math.min(0.9, this.uPitchT + dy * 0.005)); }
  zoomBy(f) { this.uZoomT = Math.max(0.45, Math.min(1.8, this.uZoomT * f)); }
  viewPose(name) {
    const m = this.model, H = this.lift ? Math.max(0, (LIFT_H - (m ? m.body.position.y : 0.2)) * this.liftE) : 0;
    const d = m ? m.dims : { L: 4.4, W: 1.8, front: 2.2, rear: -2.2 }, fz = CAR_Z + (d.front - d.rear) / 2, rz = CAR_Z - (d.front - d.rear) / 2;
    const rearEngine = m && m.hood && m.hood.dir > 0;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const fp = name === this.view && this.focusPose(); if (fp) return fp;
    switch (name) {
      // Übersicht aus der Ecke vor dem Auto (rechts, oben), in großen Hallen wie früher; want: Bildausschnitt wie aus 6,5 m
      case 'home': { const R = this.R; return { pos: V3(Math.min(3.4, R.X1 - 0.35), Math.min(2.6, R.H - 0.35), Math.min(7.2, R.Z1 - 0.35)), look: V3(-0.2, 0.8, CAR_Z), want: 6.5 }; }
      case 'over': return { pos: V3(3.7, H + 1.8, CAR_Z + 4.5), look: V3(0, H + 0.5, CAR_Z) };
      case 'engine': return rearEngine
        ? { pos: V3(0.9, H + 2.5, rz - 2.3), look: V3(0, H + 0.5, rz + 0.9) }
        : { pos: V3(0.9, H + 2.5, fz + 2.3), look: V3(0, H + 0.5, fz - 0.9) };
      case 'front': return { pos: V3(1.7, H + 1.3, fz + 3.4), look: V3(0, H + 0.5, fz - 0.3) };
      case 'wheel': return { pos: V3(d.W / 2 + 1.7, H + 0.55, fz + 0.55), look: V3(d.W / 2 - 0.1, H + 0.36, fz - 1.05) };
      case 'side': return { pos: V3(5.2, H + 0.7, CAR_Z), look: V3(0, H + 0.4, CAR_Z) };
      case 'under': return { pos: V3(3.1, 0.45, CAR_Z + 4.0), look: V3(0, H + 0.1, CAR_Z) };
      case 'trunk': return rearEngine
        ? { pos: V3(0.9, H + 2.4, fz + 1.4), look: V3(0, H + 0.7, fz - 0.7) }
        : { pos: V3(0.9, H + 2.4, rz - 1.4), look: V3(0, H + 0.7, rz + 0.7) };
      case 'rear': return { pos: V3(2.3, Math.max(0.5, H - 0.25), rz - 1.45), look: V3(0, H + 0.15, rz + 0.7) };
      default: return this.viewPose('home');
    }
  }

  // Kamerafahrt mit gedämpfter Feder (weich an, weich aus); Position läuft auf einem Bogen ums Auto, nie quer hindurch
  glide(p, dt) {
    if (!this.cv) this.cv = { a: 0, r: 0, y: 0 };
    const v = this.cv, T = 0.42, om = 2 / T, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const damp = (cur, tgt, key) => { const ch = cur - tgt, tmp = (v[key] + om * ch) * dt; v[key] = (v[key] - om * tmp) * ex; return tgt + (ch + tmp) * ex; };
    const cyl = (q) => [Math.atan2(q.x, q.z - CAR_Z), Math.hypot(q.x, q.z - CAR_Z)];
    let [a0, r0] = cyl(this.camPos); const [a1, r1] = cyl(p.pos);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const a = damp(a0, a0 + da, 'a'), r = Math.max(1.2, damp(r0, r1, 'r')), y = damp(this.camPos.y, p.pos.y, 'y');
    this.camPos.set(Math.sin(a) * r, y, CAR_Z + Math.cos(a) * r);
    for (const c of ['x', 'y', 'z']) { const key = 'l' + c; v[key] = v[key] || 0; this.camLook[c] = damp(this.camLook[c], p.look[c], key); }
  }
  // Einfahren (Ladebild): Tor auf, Auto fährt vorwärts auf den Arbeitsplatz, Tor zu
  // Räder stehen dabei gerade (kein Einschlag); erst auf dem Stand schlagen sie zur Schau ein
  playEnter(done) { this.anim = { kind: 'enter', t: 0, done }; this.carZ = this.R.Z0 - 6; this.liftE = 0; this.liftT = 0; this.swingE = 0; this.gateE = 1; this.steerE = 0; this.view = 'home'; if (this.model) for (const w of this.model.wheels) if (w.front) w.pivot.rotation.y = 0; }
  // Ohne Animation direkt auf den Stand (Spielstart, Neustart nach Tod): nie draußen vor dem Tor stehen lassen
  parkNow() { this.anim = null; this.carZ = CAR_Z; this.liftE = 0; this.liftT = 0; this.swingE = 1; this.gateE = 0; this.steerE = 1; this.place(); }
  // Rausfahren: Arme weg, Tor auf, Auto rollt rückwärts raus
  playLeave(done) { this.anim = { kind: 'leave', t: 0, done }; this.liftT = 0; this.hoodT = 0; this.trunkT = 0; this.view = 'home'; }
  skipAnim() { if (!this.anim) return; this.anim.t = 99; }

  // Innenraum mit Abstand zu Wänden, Boden und Decke: [x0, y0, z0, x1, y1, z1]
  innerBox() {
    const R = this.R, m = 0.3;
    return [R.X0 + m, 0.25, R.Z0 + m, R.X1 - m, Math.max(0.6, R.H - 0.3), R.Z1 - m];
  }
  // Kamera auf der Linie Blickpunkt → Kamera so weit heranholen, dass sie im Raum bleibt; liefert die neue Armlänge
  keepInside(look, pos) {
    const B = this.innerBox(), L = [look.x, look.y, look.z], P = [pos.x, pos.y, pos.z];
    for (let i = 0; i < 3; i++) L[i] = Math.max(B[i], Math.min(B[i + 3], L[i]));
    let t = 1;
    for (let i = 0; i < 3; i++) {
      const d = P[i] - L[i]; if (Math.abs(d) < 1e-6) continue;
      t = Math.min(t, Math.max(0, ((d > 0 ? B[i + 3] : B[i]) - L[i]) / d));
    }
    pos.set(L[0] + (P[0] - L[0]) * t, L[1] + (P[1] - L[1]) * t, L[2] + (P[2] - L[2]) * t);
    return pos.distanceTo(look);
  }
  // Früher Puppenhaus-Schnitt; die Kamera steht jetzt immer drinnen, also nichts wegschneiden
  updateClip() { this.clip.length = 0; return this.clip; }

  update(dt) {
    this.time += dt;
    if (!this.lift) this.liftT = 0;
    const k = 1 - Math.exp(-dt * 3.2), ease = (x) => x * x * (3 - 2 * x), cl = (x) => Math.max(0, Math.min(1, x));
    const a = this.anim, zOut = this.R.Z0 - 6;
    if (a) {
      a.t += dt;
      let roll = 0;
      if (a.kind === 'enter') {
        const T = a.t;
        this.gateE = T < 2.9 ? 1 : 1 - ease(cl((T - 2.9) / 1.1));
        const u = ease(cl((T - 0.3) / 2.6)), z = zOut + (CAR_Z - zOut) * u;
        roll = z - this.carZ; this.carZ = z;
        this.swingE = ease(cl((T - 3.3) / 0.8));
        if (T > 4.3) { this.carZ = CAR_Z; this.anim = null; this.swingE = 1; this.gateE = 0; a.done && a.done(); }
      } else {
        const T = a.t;
        const down = this.liftE > 0.01;
        if (down) { this.liftE = Math.max(0, this.liftE - dt * 0.9); a.t = 0; }
        else {
          this.swingE = 1 - ease(cl(T / 0.7));
          this.gateE = ease(cl((T - 0.5) / 1.1));
          const u = ease(cl((T - 1.4) / 2.4)), z = CAR_Z + (zOut - CAR_Z) * u;
          roll = z - this.carZ; this.carZ = z;
          if (T > 3.9) { this.anim = null; a.done && a.done(); }
        }
      }
      if (this.model && roll) for (const w of this.model.wheels) w.spin.rotation.x += roll / 0.33;
      if (this.anim && this.anim.kind === 'leave') this.steerE = Math.max(0, this.steerE - dt * 2.5);
    } else {
      this.liftE += (this.liftT - this.liftE) * Math.min(1, dt * 0.9) + Math.sign(this.liftT - this.liftE) * Math.min(Math.abs(this.liftT - this.liftE), dt * 0.25);
    }
    // Lenkeinschlag der Vorderräder: beim Fahren gerade, erst auf dem Stand zur Schau eingeschlagen
    if (this.model) {
      if (!this.anim || (this.anim.kind === 'enter' && this.carZ >= CAR_Z - 0.01)) this.steerE = Math.min(1, this.steerE + dt * 1.2);
      this.stSign = (this.stSign ?? 1) + (((this.focus === 'wheel' || this.focus === 'fender') && this.view === 'wheel' ? -1 : 1) - (this.stSign ?? 1)) * Math.min(1, dt * 3);
      const st = Math.min(0.35, this.model.steerVis ?? 0.35) * ease(cl(this.steerE)) * this.stSign;
      for (const w of this.model.wheels) if (w.front) w.pivot.rotation.y = st;
    }
    this.hoodE += (this.hoodT - this.hoodE) * Math.min(1, dt * 2.5);
    if (this.model?.hood) this.model.hood.set(ease(cl(this.hoodE)));
    this.trunkE += (this.trunkT - this.trunkE) * Math.min(1, dt * 2.5);   // Kofferraum (Nitro)
    if (this.model?.trunk) this.model.trunk.set(ease(cl(this.trunkE)));
    if (this.gate) this.gate.scale.y = Math.max(0.02, 1 - this.gateE * 0.98);
    this.place();
    // Kamera gleitet weich zur gewünschten Ansicht, nie Sprünge
    const p = this.viewPose(this.view);
    this.uYaw += (this.uYawT - this.uYaw) * k * 2; this.uPitch += (this.uPitchT - this.uPitch) * k * 2; this.uZoom += (this.uZoomT - this.uZoom) * k * 2;
    if (Math.abs(this.uYaw) > 1e-4 || Math.abs(this.uPitch) > 1e-4 || Math.abs(this.uZoom - 1) > 1e-4) {
      const v = p.pos.clone().sub(p.look), d = v.length() * this.uZoom;
      const yaw = Math.atan2(v.x, v.z) + this.uYaw, pit = Math.max(-0.35, Math.min(1.35, Math.asin(Math.max(-1, Math.min(1, v.y / v.length()))) + this.uPitch));
      p.pos.set(p.look.x + Math.sin(yaw) * Math.cos(pit) * d, Math.max(0.25, p.look.y + Math.sin(pit) * d), p.look.z + Math.cos(yaw) * Math.cos(pit) * d);
    }
    // Kamera bleibt im Raum (Julius, 2026-12-21): der Arm wird an der Wand kürzer, dafür mehr Weitwinkel
    // Ist auf dieser Seite zu wenig Platz (enge Garage), auf die gespiegelte Seite gehen (nicht bei Teile-Ansichten/Drehen)
    const want = p.want ?? p.pos.distanceTo(p.look);
    const orig = p.pos.clone(); let arm = this.keepInside(p.look, p.pos);
    if (!this.focus && this.view !== 'home' && Math.abs(this.uYaw) < 0.05 && arm < want * 0.8) {
      const alt = orig; alt.x = 2 * p.look.x - alt.x;
      const arm2 = this.keepInside(p.look, alt);
      // nicht, wenn dort ein geparktes Auto zwischen Kamera und Auto steht
      const lo = Math.min(p.look.x, alt.x) + 0.3, hi = Math.max(p.look.x, alt.x) - 0.3;
      const blocked = this.parked.children.some((g) => g.position.x + 1.1 > lo && g.position.x - 1.1 < hi && Math.abs(g.position.z - p.look.z) < 3);
      if (arm2 > arm * 1.15 && !blocked) { p.pos.copy(alt); arm = arm2; }
    }
    this.glide(p, dt);
    const B = this.innerBox();
    this.camPos.set(Math.max(B[0], Math.min(B[3], this.camPos.x)), Math.max(B[1], Math.min(B[4], this.camPos.y)), Math.max(B[2], Math.min(B[5], this.camPos.z)));
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    const fovT = Math.max(50, Math.min(78, 2 * Math.atan(Math.tan(25 * Math.PI / 180) * want / Math.max(0.5, arm)) * 180 / Math.PI));
    if (Math.abs(this.camera.fov - fovT) > 0.05) { this.camera.fov += (fovT - this.camera.fov) * Math.min(1, k * 2); this.camera.updateProjectionMatrix(); }
    // Bild nach rechts versetzen, damit das Auto links steht und rechts Platz fürs Hologramm ist
    this.shiftE += (this.shiftT - this.shiftE) * k;
    const W = this.vw || 1280, Hh = this.vh || 720;
    this.upE += (this.upT - this.upE) * k; // Startauto-Wahl: Leiste unten, Bild nach oben schieben
    if (this.shiftE > 0.002 || this.upE > 0.002) this.camera.setViewOffset(W, Hh, W * 0.17 * this.shiftE, Hh * 0.2 * this.upE, W, Hh); else this.camera.clearViewOffset();
    this.updateClip();
  }
}
