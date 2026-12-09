// LKW-Modelle: Koffer-LKW, Tanklaster und Autotransporter (3-Achser, Fahrerhaus vorn), in Auto-Auflösung
// 16 Voxel pro Meter. Die Geometrie wird je Typ und Farbe einmal gebaut und geteilt.
// Ursprung = Mitte der Grundfläche, vorwärts = +z (wie bei den Autos).
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { vehicleLightPlanes } from './effects.js';

const R = 1 / 16;                 // 0,0625 m
export const TRUCK = { L: 9.6, W: 2.5, H: 3.7 };
const NX = 40, NY = 60, NZ = 154; // 2,5 × 3,75 × 9,6 m
const WR = 8;                     // Radradius 0,5 m
export const AXLES = [128, 50, 30]; // Vorderachse, zwei Hinterachsen (Voxel ab Heck)

const P = {
  PAINT: 1, PAINT2: 2, FRAME: 3, GLASS: 4, LIGHT: 5, TAIL: 6, GRILLE: 7, BUMPER: 8, BOX: 9, STRIPE: 10,
  TANK: 11, TANK2: 12, ADR: 13, ADRB: 14, HAZ: 15, HAZB: 16, MIRROR: 17, STEP: 18, TIRE: 19, RIM: 20, HUB: 21, DOORLINE: 22, BLINK: 23,
  DECK: 24, DECK2: 25, HAZ2: 26, CARPAINT: 27, CARGLASS: 28,
};
function palette(paint, accent, box) {
  const p = [];
  p[P.PAINT] = { color: paint, jitter: 0.04 };
  p[P.PAINT2] = { color: new THREE.Color(paint).multiplyScalar(0.78).getHex(), jitter: 0.04 };
  p[P.FRAME] = { color: 0x1d1f22, jitter: 0.05 };
  p[P.GLASS] = { color: 0x203040, jitter: 0.03 };
  p[P.LIGHT] = { color: 0xfff6d8, group: 'lit', jitter: 0.02 };
  p[P.TAIL] = { color: 0xd8261c, group: 'lit', jitter: 0.02 };
  p[P.BLINK] = { color: 0xff9a1a, group: 'lit', jitter: 0.02 };
  p[P.GRILLE] = { color: 0x2a2c30, jitter: 0.06 };
  p[P.BUMPER] = { color: 0x3a3d42, jitter: 0.04 };
  p[P.BOX] = { color: box, jitter: 0.03 };
  p[P.STRIPE] = { color: accent, jitter: 0.03 };
  p[P.TANK] = { color: 0xc9ced4, jitter: 0.03 };
  p[P.TANK2] = { color: 0x9da4ac, jitter: 0.03 };
  p[P.ADR] = { color: 0xf07a12, jitter: 0.02 };      // orange Warntafel
  p[P.ADRB] = { color: 0x111111, jitter: 0.02 };
  p[P.HAZ] = { color: 0xd8231a, jitter: 0.02 };      // Gefahrzettel „entzündbar“
  p[P.HAZB] = { color: 0xffffff, jitter: 0.02 };
  p[P.MIRROR] = { color: 0x16181a, jitter: 0.03 };
  p[P.STEP] = { color: 0x8a8f96, jitter: 0.05 };
  p[P.TIRE] = { color: 0x151515, jitter: 0.05 };
  p[P.RIM] = { color: 0xb8bcc2, jitter: 0.04 };
  p[P.HUB] = { color: 0x6b7077, jitter: 0.04 };
  p[P.DOORLINE] = { color: new THREE.Color(box).multiplyScalar(0.7).getHex(), jitter: 0.02 };
  p[P.DECK] = { color: 0x8a9096, jitter: 0.05 };    // Riffelblech-Fahrbahn
  p[P.DECK2] = { color: 0x6c7278, jitter: 0.05 };
  p[P.HAZ2] = { color: 0xf2c21a, jitter: 0.03 };    // gelb-schwarze Kante
  p[P.CARPAINT] = { color: accent, jitter: 0.04 };   // geladenes Auto
  p[P.CARGLASS] = { color: 0x1c2a36, jitter: 0.03 };
  return p;
}

function buildBody(kind) {
  const g = new VoxGrid(NX, NY, NZ);
  const b = (...a) => g.box(...a);
  // Rahmen (Leiterrahmen) und Stoßfänger
  b(8, 9, 2, 11, 12, 150, P.FRAME); b(28, 9, 2, 31, 12, 150, P.FRAME);
  for (let z = 10; z < 150; z += 24) b(12, 10, z, 27, 11, z + 1, P.FRAME);
  b(1, 7, 150, 38, 12, 153, P.BUMPER);                     // vorn
  b(2, 9, 0, 37, 12, 2, P.BUMPER);                         // Unterfahrschutz hinten
  // Kotflügel über den Rädern
  for (const az of AXLES) {
    const zs = az - 11, ze = az + 11;
    for (const x of [[0, 7], [32, 39]]) b(x[0], 17, zs, x[1], 17, ze, P.FRAME);
  }
  // Seitlicher Unterfahrschutz + Tank/Batteriekasten
  b(0, 9, 66, 0, 13, 112, P.STEP); b(39, 9, 66, 39, 13, 112, P.STEP);
  b(1, 7, 84, 7, 15, 104, P.STEP);

  // ---------- Fahrerhaus (z 116–153) ----------
  const cz0 = 116, cz1 = 152;
  b(1, 12, cz0, 38, 51, cz1, P.PAINT);
  // Kanten abrunden
  for (let i = 0; i < 3; i++) { b(1, 51 - i, cz1 - (2 - i), 38, 51 - i, cz1, 0); }
  b(1, 51, cz0, 38, 51, cz0 + 1, P.PAINT2);
  // Dachspoiler
  b(3, 52, cz0 + 2, 36, 55, cz0 + 14, P.PAINT2); b(4, 56, cz0 + 4, 35, 57, cz0 + 12, P.PAINT2);
  // Windschutzscheibe (zweigeteilt) + Sonnenblende
  b(3, 31, cz1, 19, 47, cz1, P.GLASS); b(20, 31, cz1, 36, 47, cz1, P.GLASS);
  b(2, 48, cz1, 37, 49, cz1, P.PAINT2);
  // Kühlergrill mit Lamellen
  b(8, 15, cz1, 31, 28, cz1, P.GRILLE);
  for (let y = 16; y < 28; y += 3) b(9, y, cz1 + 1, 30, y, cz1 + 1, P.BUMPER);
  // Scheinwerfer + Blinker
  b(2, 14, cz1 + 1, 7, 17, cz1 + 1, P.LIGHT); b(32, 14, cz1 + 1, 37, 17, cz1 + 1, P.LIGHT);
  b(2, 18, cz1 + 1, 4, 19, cz1 + 1, P.BLINK); b(35, 18, cz1 + 1, 37, 19, cz1 + 1, P.BLINK);
  // Seitenfenster + Türfuge + Trittstufen + Spiegel
  for (const x of [1, 38]) {
    b(x, 32, cz1 - 16, x, 46, cz1 - 3, P.GLASS);
    b(x, 14, cz1 - 18, x, 46, cz1 - 18, P.PAINT2);
    b(x, 13, cz1 - 15, x, 13, cz1 - 4, P.PAINT2);
    b(x === 1 ? 0 : 39, 6, cz1 - 15, x === 1 ? 0 : 39, 7, cz1 - 4, P.STEP);
    b(x === 1 ? 0 : 39, 11, cz1 - 15, x === 1 ? 0 : 39, 11, cz1 - 4, P.STEP);
    const mx = x === 1 ? 0 : 39;
    b(mx, 36, cz1 - 1, mx, 47, cz1, P.MIRROR);
  }
  b(0, 20, cz1 - 2, 0, 21, cz1, P.BLINK); b(39, 20, cz1 - 2, 39, 21, cz1, P.BLINK);

  if (kind === 'tanker') {
    // ---------- Tank: liegender Zylinder (Radius 1,15 m), z 4–110 ----------
    const cx = 19.5, cy = 34, rad = 18.4, z0 = 4, z1 = 110;
    for (let z = z0; z <= z1; z++) {
      // Böden leicht gewölbt
      const endIn = Math.min(z - z0, z1 - z);
      const rr = endIn < 3 ? rad - (3 - endIn) * 1.4 : rad;
      for (let x = 0; x < NX; x++) for (let y = 14; y < NY; y++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d > rr) continue;
        const ring = (z - z0) % 26 < 2 && endIn > 3;       // Verstärkungsringe
        g.set(x, y, z, ring || d > rr - 1.2 && y < cy - 12 ? P.TANK2 : P.TANK);
      }
    }
    // Sattel/Stützen auf dem Rahmen
    for (const z of [10, 40, 70, 100]) b(6, 13, z, 33, 16, z + 3, P.FRAME);
    // Laufsteg + Domdeckel oben
    b(15, 53, 10, 24, 53, 104, P.STEP);
    for (const z of [22, 50, 78]) b(16, 53, z, 23, 54, z + 7, P.TANK2);
    // Geländer (umklappbar)
    for (let z = 12; z < 104; z += 18) { b(14, 54, z, 14, 57, z, P.STEP); b(25, 54, z, 25, 57, z, P.STEP); }
    b(14, 57, 12, 14, 57, 102, P.STEP); b(25, 57, 12, 25, 57, 102, P.STEP);
    // Leiter hinten
    for (let y = 14; y < 53; y += 4) b(16, y, 3, 23, y, 3, P.STEP);
    b(16, 14, 3, 16, 53, 3, P.STEP); b(23, 14, 3, 23, 53, 3, P.STEP);
    // Armaturenkasten (Pumpen) zwischen den Achsen
    b(0, 8, 64, 6, 17, 80, P.TANK2); b(33, 8, 64, 39, 17, 80, P.TANK2);
    // Gefahrzettel (rote Raute mit weißer Flamme) an beiden Seiten
    for (const x of [1, 38]) {
      const zc = 58, yc = 34;
      for (let dz = -6; dz <= 6; dz++) for (let dy = -6; dy <= 6; dy++) {
        const s = Math.abs(dz) + Math.abs(dy);
        if (s > 6) continue;
        const flame = Math.abs(dz) <= (2 - Math.max(0, dy) * 0.5) && dy > -3 && dy < 3;
        g.set(x === 1 ? 0 : 39, yc + dy, zc + dz, s >= 6 ? P.HAZB : flame ? P.HAZB : P.HAZ);
      }
    }
    // orange ADR-Warntafeln vorn (am Fahrerhaus) und hinten
    const adr = (z) => { b(13, 21, z, 26, 28, z, P.ADRB); b(14, 22, z, 25, 27, z, P.ADR); b(14, 24, z, 25, 24, z, P.ADRB); };
    adr(cz1 + 1); adr(2);
    // Rückleuchten
    b(2, 10, 0, 6, 12, 0, P.TAIL); b(33, 10, 0, 37, 12, 0, P.TAIL);
  } else {
    // ---------- Kofferaufbau z 3–112 ----------
    b(0, 14, 3, 39, 59, 112, P.BOX);
    b(0, 14, 3, 39, 15, 112, P.DOORLINE);
    b(0, 58, 3, 39, 59, 112, P.DOORLINE);
    // Firmenstreifen an beiden Seiten
    b(0, 38, 8, 0, 43, 108, P.STRIPE); b(39, 38, 8, 39, 43, 108, P.STRIPE);
    b(0, 45, 8, 0, 46, 108, P.STRIPE); b(39, 45, 8, 39, 46, 108, P.STRIPE);
    // Hecktüren: Fuge, Scharniere, Verriegelungsstangen
    b(19, 16, 3, 20, 57, 3, P.DOORLINE);
    for (const x of [8, 31]) b(x, 17, 2, x, 56, 2, P.STEP);
    for (const y of [20, 36, 52]) { b(1, y, 2, 2, y + 1, 2, P.STEP); b(37, y, 2, 38, y + 1, 2, P.STEP); }
    b(2, 10, 0, 6, 12, 0, P.TAIL); b(33, 10, 0, 37, 12, 0, P.TAIL);
    b(17, 10, 0, 22, 12, 0, P.TAIL);
  }
  return g;
}

// ---------- Autotransporter mit heruntergelassener Rampe ----------
// Starr-LKW 12 m + Rampe 4,5 m hinten bis auf den Boden. Das Oberdeck ist hinten
// abgesenkt und steigt nach vorn an, vorn über dem Fahrerhaus eine kleine Schanze:
// Wer von hinten die Rampe hochfährt, springt vorn über das Fahrerhaus ab.
export const CARRIER = { L: 16.5, W: 2.5, H: 3.6 };
const CNZ = 264, CNY = 60;
export const CARRIER_AXLES = [240, 122, 102];
// Höhe der Fahrfläche (m über Straße) an der Stelle f (m, vorwärts ab Wagenmitte)
export function carrierDeck(f) {
  const z = (f + CARRIER.L / 2) * 16;            // Voxel ab Rampenspitze
  if (z < 0 || z > CNZ) return -1;
  if (z < 72) return 0.06 + z / 72 * 1.04;        // Rampe (≈ 13°)
  if (z < 222) return 1.1 + (z - 72) / 150 * 1.9; // Oberdeck (≈ 11,5°)
  return 3.0 + (z - 222) / 42 * 0.6;              // Schanze über dem Fahrerhaus (≈ 13°)
}
export const CARRIER_KICK = 0.6 / (42 / 16);    // Steigung der Schanze (tan)

function buildCarrier() {
  const g = new VoxGrid(NX, CNY, CNZ);
  const b = (...a) => g.box(...a);
  const top = (z) => Math.round(carrierDeck(z / 16 - CARRIER.L / 2 + 0.5 / 16) * 16) - 1; // oberste Voxelreihe
  // Fahrfläche: Rampe, Oberdeck, Schanze (3 Voxel dick), Laufstreifen quer, gelb-schwarze Kanten
  for (let z = 0; z < CNZ; z++) {
    const y1 = top(z), y0 = Math.max(0, y1 - (z < 72 ? 1 : 2));
    const tread = z % 6 < 2;
    for (let x = 0; x < NX; x++) for (let y = y0; y <= y1; y++) {
      const edge = x < 2 || x > NX - 3;
      g.set(x, y, z, edge ? ((z >> 3) % 2 ? P.HAZ2 : P.ADRB) : y === y1 && tread ? P.DECK2 : P.DECK);
    }
  }
  // Rampenscharnier + Spitze
  b(1, top(72) - 4, 70, 38, top(72) - 2, 74, P.FRAME);
  // Rahmen (Leiterrahmen) und Stoßfänger
  b(8, 9, 70, 11, 12, 258, P.FRAME); b(28, 9, 70, 31, 12, 258, P.FRAME);
  for (let z = 76; z < 256; z += 24) b(12, 10, z, 27, 11, z + 1, P.FRAME);
  b(1, 7, 259, 38, 12, 262, P.BUMPER);
  b(2, 8, 72, 37, 12, 74, P.BUMPER);                          // Heckträger
  b(2, 9, 75, 6, 11, 75, P.TAIL); b(33, 9, 75, 37, 11, 75, P.TAIL);
  // Unterdeck (Ladefläche) über dem Rahmen
  b(1, 13, 140, 38, 13, 224, P.FRAME);
  // Stützen zwischen Rahmen und Oberdeck an beiden Seiten
  for (const z of [84, 112, 140, 168, 196, 222]) for (const x of [0, 38]) b(x, 13, z, x + 1, top(z) - 3, z + 2, P.STEP);
  // Hydraulikzylinder schräg unter dem Oberdeck
  for (const x of [3, 35]) for (let z = 150; z < 214; z++) { const y = 14 + Math.round((z - 150) * 0.4); b(x, y, z, x + 1, y + 1, z, P.HUB); }
  // Kotflügel über den Rädern
  for (const az of CARRIER_AXLES) {
    const zs = az - 11, ze = az + 11;
    for (const x of [[0, 7], [32, 39]]) b(x[0], 17, zs, x[1], 17, ze, P.FRAME);
  }
  // seitlicher Unterfahrschutz + Tank
  b(0, 9, 136, 0, 13, 226, P.STEP); b(39, 9, 136, 39, 13, 226, P.STEP);
  b(1, 7, 150, 7, 15, 168, P.STEP);

  // ---------- geladenes Auto auf dem Unterdeck (Coupé, Nase zum Fahrerhaus) ----------
  {
    const z0 = 162, z1 = 222;
    for (const az of [z0 + 10, z1 - 10]) for (const x of [6, 30]) for (let y = 14; y < 24; y++) for (let z = az - 5; z <= az + 5; z++) {
      if (Math.hypot(y + 0.5 - 19, z + 0.5 - az) <= 5) b(x, y, z, x + 3, y, z, Math.hypot(y + 0.5 - 19, z + 0.5 - az) < 2.6 ? P.RIM : P.TIRE);
    }
    b(7, 17, z0, 32, 25, z1, P.CARPAINT);                       // Wanne
    b(7, 25, z0 + 1, 32, 26, z1 - 1, P.CARPAINT);
    b(8, 27, z0 + 16, 31, 33, z1 - 20, P.CARGLASS);             // Glashaus
    b(9, 34, z0 + 19, 30, 34, z1 - 23, P.CARPAINT);             // Dach
    b(8, 22, z1, 12, 24, z1, P.LIGHT); b(27, 22, z1, 31, 24, z1, P.LIGHT);
    b(8, 22, z0, 12, 23, z0, P.TAIL); b(27, 22, z0, 31, 23, z0, P.TAIL);
    // Spanngurte
    for (const z of [z0 + 4, z1 - 4]) b(6, 14, z, 33, 14, z, P.STRIPE);
  }

  // ---------- Fahrerhaus (z 226–262), niedrig unter der Schanze ----------
  const cz0 = 226, cz1 = 261;
  b(1, 12, cz0, 38, 44, cz1, P.PAINT);
  for (let i = 0; i < 3; i++) b(1, 44 - i, cz1 - (2 - i), 38, 44 - i, cz1, 0);
  b(1, 44, cz0, 38, 44, cz0 + 1, P.PAINT2);
  b(3, 28, cz1, 19, 40, cz1, P.GLASS); b(20, 28, cz1, 36, 40, cz1, P.GLASS);
  b(2, 41, cz1, 37, 42, cz1, P.PAINT2);
  b(8, 15, cz1, 31, 25, cz1, P.GRILLE);
  for (let y = 16; y < 25; y += 3) b(9, y, cz1 + 1, 30, y, cz1 + 1, P.BUMPER);
  b(2, 14, cz1 + 1, 7, 17, cz1 + 1, P.LIGHT); b(32, 14, cz1 + 1, 37, 17, cz1 + 1, P.LIGHT);
  b(2, 18, cz1 + 1, 4, 19, cz1 + 1, P.BLINK); b(35, 18, cz1 + 1, 37, 19, cz1 + 1, P.BLINK);
  for (const x of [1, 38]) {
    b(x, 29, cz1 - 16, x, 40, cz1 - 3, P.GLASS);
    b(x, 14, cz1 - 18, x, 40, cz1 - 18, P.PAINT2);
    b(x === 1 ? 0 : 39, 6, cz1 - 15, x === 1 ? 0 : 39, 7, cz1 - 4, P.STEP);
    b(x === 1 ? 0 : 39, 11, cz1 - 15, x === 1 ? 0 : 39, 11, cz1 - 4, P.STEP);
    const mx = x === 1 ? 0 : 39;
    b(mx, 32, cz1 - 1, mx, 41, cz1, P.MIRROR);
  }
  // Firmenstreifen an der Kabine
  b(0, 22, cz0 + 1, 0, 24, cz1 - 19, P.STRIPE); b(39, 22, cz0 + 1, 39, 24, cz1 - 19, P.STRIPE);
  return g;
}

function buildWheel(twin) {
  const w = twin ? 10 : 5;
  const g = new VoxGrid(w, 16, 16);
  for (let x = 0; x < w; x++) for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) {
    const d = Math.hypot(y + 0.5 - 8, z + 0.5 - 8);
    if (d > WR) continue;
    const face = x === 0 || x === w - 1;
    g.set(x, y, z, d > 5.2 ? P.TIRE : !face ? P.TIRE : d < 1.6 ? P.HUB : P.RIM);
  }
  return { g, w };
}

const cache = new Map();
function geos(kind, paint, accent, box) {
  const key = `${kind}:${paint}:${accent}:${box}`;
  if (!cache.has(key)) {
    const pal = palette(paint, accent, box);
    const nz = kind === 'carrier' ? CNZ : NZ;
    const body = (kind === 'carrier' ? buildCarrier() : buildBody(kind)).greedy(pal, R, [-NX / 2 * R, 0, -nz / 2 * R]);
    const ws = buildWheel(false), wt = buildWheel(true);
    const single = ws.g.greedy(pal, R, [-ws.w / 2 * R, -8 * R, -8 * R]);
    const twin = wt.g.greedy(pal, R, [-wt.w / 2 * R, -8 * R, -8 * R]);
    cache.set(key, { body, single, twin });
  }
  return cache.get(key);
}

// Modell im selben Format wie die Verkehrsautos (group, wheels[].spin, beam, dims)
export function buildTruckModel(kind, { paint = 0xd8d8d0, accent = 0x2d5a8a, box = 0xf0f0ea } = {}) {
  const G = geos(kind, paint, accent, box);
  const group = new THREE.Group();
  const body = geometriesToGroup(G.body);
  group.add(body);
  const wheels = [];
  const carrier = kind === 'carrier', axles = carrier ? CARRIER_AXLES : AXLES, nz = carrier ? CNZ : NZ, D = carrier ? CARRIER : TRUCK;
  for (const az of axles) for (const side of [1, -1]) {
    const twin = az !== axles[0];
    const spin = geometriesToGroup(twin ? G.twin : G.single, { receiveShadow: false });
    const pivot = new THREE.Group();
    pivot.position.set(side * (NX / 2 - (twin ? 5 : 2.5)) * R, WR * R, (az - nz / 2) * R);
    pivot.add(spin);
    group.add(pivot);
    wheels.push({ pivot, spin, front: az === axles[0] });
  }
  const beam = vehicleLightPlanes({ hx: D.W / 2 - 0.35, front: D.L / 2, rear: carrier ? -D.L / 2 + 4.5 : -D.L / 2, beamOpacity: 0.4, beamLen: 14 });
  beam.visible = false;
  group.add(beam);
  return { group, body, wheels, beam, headlight: null, dims: { L: D.L, W: D.W, H: D.H }, truck: kind };
}

// Ausgebrannt: alle Flächen verkohlt (Material dunkel multipliziert), wieder herstellbar
const CHAR = {
  solid: new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x2b2622 }),
  lit: new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x1a1513 }),
};
export function setBurnt(model, burnt) {
  model.group.traverse((o) => {
    if (!o.isMesh || o.parent === model.beam) return;
    if (burnt) { if (!o.userData.mat) o.userData.mat = o.material; o.material = o.userData.mat.emissive ? CHAR.lit : CHAR.solid; }
    else if (o.userData.mat) o.material = o.userData.mat;
  });
}
