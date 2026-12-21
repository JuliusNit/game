// Immobilien (Julius, 2026-12-20): Startgarage, Haus mit Garage, Alte Fabrik, Modernes Lagerhaus.
// Jede Immobilie hat einen eigenen Innenausbau (Wände, Fenster, Türen, Boden) in 24 Voxeln/m.
// Derselbe Ausbau wird in der Garage (garage.js, Wände links/hinten/rechts) und als drehbares
// Modell beim Immobilienmakler (Boden + 4 Wände, die zwei Wände zur Kamera fehlen) verwendet.
// Innenraum wie die Garage: x −6..6 m, z −4..6,5 m (Rückwand mit Rolltor bei z = −4), Höhe 4,5 m.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';

export const IMMO = [
  { id: 'start', size: 'start', name: 'Startgarage', price: 0, year: 1974, area: '125 m²', where: 'Hinterhof in der Altstadt',
    desc: 'Deine erste Garage: Backstein, Rolltor, eine Hebebühne. Klein, aber deins.' },
  { id: 'haus', size: 'haus', name: 'Haus mit Garage', price: 180000, year: 1998, area: '1 Stellplatz + Wohnhaus', where: 'Wohngebiet',
    desc: 'Einfamilienhaus mit angebauter Garage. Fenster zum Garten, Tür direkt ins Haus, verputzte Wände.' },
  { id: 'fabrik', size: 'lager', name: 'Alte Lagerhalle', price: 420000, year: 1911, area: 'Werkhalle, bis 16 Stellplätze', where: 'Fabrikgelände',
    desc: 'Backstein-Werkhalle von 1911. Hohe Stahlfenster mit Bogen, genietete Träger, alter Industrieboden.' },
  { id: 'lager', size: 'halle', name: 'Modernes Lagerhaus', price: 950000, year: 2024, area: 'Halle, bis 12 Stellplätze', where: 'Gewerbegebiet an der Autobahn',
    desc: 'Neues Lagerhaus: Betonsockel, helle Paneelwände, Lichtband unter der Decke, Epoxidboden mit Sicherheitslinien.' },
];
export const immoById = (id) => IMMO.find((m) => m.id === id) || IMMO[0];
export const immoBySize = (size) => IMMO.find((m) => m.size === size) || IMMO[0];

const VPM = 24, F = 1 / VPM;
export const ROOM = { x0: -6, x1: 6, z0: -4, z1: 6.5, h: 4.5 };
const GATE_W = 3.0, GATE_H = 2.75;

// Palette ab Nummer 50 (garage.js nutzt 1–45)
export const SHELL_PAL = {
  50: { color: 0x8e4b36, jitter: 0.1 }, 51: { color: 0x7a3f2e, jitter: 0.1 }, 52: { color: 0xa05a40, jitter: 0.1 }, 53: { color: 0x6b6660, jitter: 0.05 }, // Backstein Startgarage + Fuge
  54: { color: 0x6e3a2a, jitter: 0.1 }, 55: { color: 0x5e3024, jitter: 0.1 }, 56: { color: 0x7c4632, jitter: 0.1 }, 57: { color: 0x3e2a22, jitter: 0.08 }, // alter Backstein, Ruß
  58: { color: 0x4f4a44, jitter: 0.05 },  // Fuge alt
  59: { color: 0x5d6b5f, jitter: 0.06 },  // alter Ölfarben-Sockel (graugrün)
  60: { color: 0x3a3d40, jitter: 0.04 },  // Stahl dunkel (Fensterprofile, Sturz)
  61: { color: 0xb3ccd6, group: 'glow', jitter: 0.03 }, // Glas (Tageslicht)
  62: { color: 0x8fa5ad, group: 'glow', jitter: 0.03 }, // Glas trüb (alte Scheiben)
  63: { color: 0xe8e4dc, jitter: 0.02 },  // Putz weiß
  64: { color: 0x8a8a86, jitter: 0.03 },  // Sockel grau
  65: { color: 0xf7f7f5, jitter: 0.01 },  // Kunststoff-Fensterrahmen weiß
  66: { color: 0x8a5a34, jitter: 0.05 },  // Holztür
  67: { color: 0x6b4428, jitter: 0.04 },  // Holztür Kassette dunkel
  68: { color: 0xd4af37, jitter: 0.03 },  // Messing (Türgriff)
  69: { color: 0xa7a6a1, jitter: 0.04 },  // Beton Stufe / Fensterbank
  70: { color: 0xb4b6b8, jitter: 0.03 },  // Betonsockel Lagerhaus
  71: { color: 0x9a9da0, jitter: 0.02 },  // Fuge Betonsockel
  72: { color: 0xdfe3e7, jitter: 0.015 }, // Sandwichpaneel
  73: { color: 0xd2d7dc, jitter: 0.015 }, // Paneel-Sicke
  74: { color: 0xaab0b7, jitter: 0.02 },  // Paneelfuge
  75: { color: 0x9aa1a8, jitter: 0.02 },  // Alu-Profil
  76: { color: 0xd8ecff, group: 'glow', jitter: 0.02 }, // Lichtband
  77: { color: 0x8b9096, jitter: 0.03 },  // Stahltür
  78: { color: 0x19c46a, group: 'glow', jitter: 0 },  // Notausgang-Schild grün
  79: { color: 0xf4f4f4, group: 'glow', jitter: 0 },  // Notausgang-Schild weiß
  80: { color: 0x4a4d52, jitter: 0.03 },  // Rolltor
  81: { color: 0x3b3e42, jitter: 0.03 },  // Rolltor-Lamellenfuge
  82: { color: 0x7b7d7f, jitter: 0.1 },   // Beton Boden
  83: { color: 0x55575a, jitter: 0.08 },  // Bodenfuge
  84: { color: 0x9c9d99, jitter: 0.04 },  // Estrich hell (Haus)
  85: { color: 0x6c6a66, jitter: 0.12 },  // Industrieboden alt
  86: { color: 0x57544f, jitter: 0.1 },   // Flicken
  87: { color: 0x8f959b, jitter: 0.02 },  // Epoxid grau
  88: { color: 0xf1c40f, jitter: 0.02 },  // gelbe Linie
  89: { color: 0xe9e7e2, jitter: 0.02 },  // Decke weiß (Haus)
  90: { color: 0xffffff, jitter: 0.01 },  // Lichtschalter
};

const brick = (u, h, c0, c1, c2, fuge, seed) => {
  const yy = Math.floor(h * VPM), a = Math.floor((u + 20) * VPM), row = Math.floor(yy / 3);
  if (yy % 3 === 2) return fuge;                       // Lagerfuge
  const sh = row % 2 ? 3 : 0;
  if ((a + sh) % 6 === 5) return fuge;                  // Stoßfuge
  const n = hash3(Math.floor((a + sh) / 6), row, seed);
  return n < 0.33 ? c0 : n < 0.66 ? c1 : c2;
};
const gateCell = (h) => (Math.floor(h * VPM) % 5 === 4 ? 81 : 80); // Rolltor-Lamellen 21 cm

// Fabrikfenster: Rechteck mit Segmentbogen oben, Stahlsprossen 40 cm
const FAB_WIN = { l: [-1.2, 3.2], r: [-1.2, 3.2], b: [-4.2, 4.2], f: [] };
const FAB_HW = { l: 1.0, r: 1.0, b: 0.8, f: 1 }, FAB_Y0 = 1.5, FAB_Y1 = 3.6, FAB_RISE = 0.22;
function fabWin(side, u, h) {
  for (const c of FAB_WIN[side]) {
    const hw = FAB_HW[side], du = u - c;
    if (Math.abs(du) > hw + 0.15) continue;
    const top = FAB_Y1 + FAB_RISE * (1 - (du / hw) ** 2);
    if (Math.abs(du) < hw && h >= FAB_Y0 && h < top) {
      const edge = Math.abs(du) > hw - 2 * F || h < FAB_Y0 + 2 * F || h > top - 2 * F;
      const mu = ((du + hw) % 0.4 + 0.4) % 0.4, mh = (h - FAB_Y0) % 0.4;
      return edge || mu < F * 1.01 || mh < F * 1.01 ? 'steel' : 'glass';
    }
    if (Math.abs(du) < hw + 0.12 && h >= top && h < top + 0.25) return 'arch';   // Rollschicht über dem Bogen
    if (Math.abs(du) < hw + 0.12 && h >= FAB_Y0 - 0.12 && h < FAB_Y0) return 'sill';
  }
  return null;
}

// Zelle einer Wand: side b/f/l/r, u = Lage entlang der Wand (x bei b/f, z bei l/r) in m,
// h = Höhe in m, d = 0 innere / 1 äußere Voxel-Schicht. 0 = leer (Fensterleibung, Öffnung).
export function shellWall(style, side, u, h, d) {
  const inGate = side === 'b' && Math.abs(u) < GATE_W / 2 && h < GATE_H;
  if (inGate) return d === 1 ? gateCell(h) : 0;
  if (style === 'start') return brick(u, h, 50, 51, 52, 53, 5);
  if (style === 'haus') {
    if (side === 'l' && u > 0.4 && u < 1.8 && h > 1.1 && h < 2.3) {        // Fenster zum Garten, Kunststoffrahmen, Mittelpfosten
      const fr = u < 0.4 + 3 * F || u > 1.8 - 3 * F || h < 1.1 + 3 * F || h > 2.3 - 3 * F || Math.abs(u - 1.1) < F;
      return fr ? (d === 0 ? 65 : 65) : d === 1 ? 61 : 0;
    }
    if (side === 'r' && u > -2.5 && u < -1.6 && h < 2.05) {                  // Tür ins Haus (Holz, drei Kassetten)
      const pu = u - -2.5, ph = h, inPanel = pu > 0.12 && pu < 0.78 && ((ph > 0.15 && ph < 0.75) || (ph > 0.9 && ph < 1.4) || (ph > 1.55 && ph < 1.9));
      return d === 0 && inPanel ? 67 : 66;
    }
    return h < 0.1 ? 64 : 63;
  }
  if (style === 'fabrik') {
    const w = side === 'f' ? null : fabWin(side, u, h);
    if (w === 'glass') return d === 1 ? (hash3(Math.floor((u + 20) / 0.4), Math.floor(h / 0.4), 7) < 0.25 ? 62 : 61) : 0;
    if (w === 'steel') return d === 1 ? 60 : 0;
    if (w === 'arch') { const a = Math.floor((u + 20) * VPM); return a % 3 === 2 ? 58 : hash3(a, 1, 3) < 0.5 ? 55 : 57; }
    if (w === 'sill') return 69;
    if (side === 'b' && Math.abs(u) < GATE_W / 2 + 0.25 && h >= GATE_H && h < GATE_H + 0.2) return 60; // Stahlsturz über dem Tor
    if (h < 1.2) {                                                          // alter Ölfarben-Sockel, abgeplatzt
      if (h > 1.2 - F) return 60;
      // abgeplatzte Farbe: wenige kleine Stellen (ca. 12 × 8 cm), Backstein schaut durch
      return hash3(Math.floor((u + 20) * 8), Math.floor(h * 12), 11) < 0.045 ? brick(u, h, 54, 55, 56, 58, 9) : 59;
    }
    const soot = h > 3.0 && hash3(Math.floor((u + 20) * VPM), Math.floor(h * VPM), 2) < (h - 3.0) / 2.2;
    return soot ? 57 : brick(u, h, 54, 55, 56, 58, 9);
  }
  // lager
  if (h >= 3.3 && h < 3.9 && side !== 'f') {                                 // Lichtband
    const mul = ((u + 20) % 1.5) < 2 * F;
    return h < 3.3 + F || h >= 3.9 - F || mul ? 75 : d === 1 ? 76 : 0;
  }
  if (side === 'l' && u > 4.5 && u < 5.5 && h < 2.1) return 77;              // Notausgang (Stahltür)
  if (h < 1.2) return h >= 1.2 - F || ((u + 20) % 3) < F ? 71 : 70;           // Betonsockel mit Fugen
  const hp = (h - 1.2) % 1.0;
  if (hp < F) return 74;                                                     // Paneelfuge
  return ((u + 20) % 0.25) < F ? 73 : 72;                                     // Sicken
}

// Was aus der Wand in den Raum ragt (Fensterbänke, Türrahmen, Klinke, Stufe, Schild).
// box(side, x0, y0, z0, x1, y1, z1, id) in Metern (Raumkoordinaten).
export function shellExtras(style, box) {
  const { x0, x1, z0 } = ROOM;
  if (style === 'haus') {
    box('l', x0, 1.04, 0.32, x0 + 0.2, 1.1, 1.88, 69);                       // Fensterbank innen
    box('r', x1 - 0.06, 0, -2.62, x1, 2.17, -2.5, 65); box('r', x1 - 0.06, 0, -1.6, x1, 2.17, -1.48, 65); // Türzarge
    box('r', x1 - 0.06, 2.05, -2.62, x1, 2.17, -1.48, 65);
    box('r', x1 - 0.1, 1.0, -1.78, x1, 1.04, -1.66, 68); box('r', x1 - 0.1, 0.96, -1.72, x1 - 0.06, 1.04, -1.66, 68); // Klinke
    box('r', x1 - 0.4, 0, -2.75, x1, 0.17, -1.35, 69);                       // Stufe vor der Tür
    box('r', x1 - 0.03, 1.0, -1.32, x1, 1.12, -1.24, 90);                    // Lichtschalter
  } else if (style === 'fabrik') {
    for (const s of ['l', 'r']) for (const c of FAB_WIN[s]) {                 // Fensterbank Beton
      const x = s === 'l' ? x0 : x1 - 0.18;
      box(s, x, FAB_Y0 - 0.06, c - 1.1, x + 0.18, FAB_Y0, c + 1.1, 69);
    }
    for (const c of FAB_WIN.b) box('b', c - 0.9, FAB_Y0 - 0.06, z0, c + 0.9, FAB_Y0, z0 + 0.18, 69);
  } else if (style === 'lager') {
    box('l', x0, 0, 4.42, x0 + 0.06, 2.16, 4.5, 75); box('l', x0, 0, 5.5, x0 + 0.06, 2.16, 5.58, 75); box('l', x0, 2.1, 4.42, x0 + 0.06, 2.16, 5.58, 75); // Zarge
    box('l', x0, 0.98, 5.3, x0 + 0.12, 1.06, 5.42, 60);                       // Panikstange-Griff
    box('l', x0, 2.3, 4.7, x0 + 0.06, 2.55, 5.3, 78);                         // Notausgang-Schild grün
    box('l', x0 + 0.06, 2.36, 4.88, x0 + 0.07, 2.49, 5.12, 79);               // weißes Männchen-Feld
  }
}

// Boden fürs Modell (die Garage hat ihren eigenen Boden aus der Einrichtung)
export function shellFloor(style, x, z) {
  if (style === 'haus') return ((x + 6) % 3 < F || (z + 4) % 3 < F) ? 83 : 84;
  if (style === 'fabrik') return hash3(Math.floor((x + 6) * 1.5), 0, Math.floor((z + 4) * 1.5)) < 0.18 ? 86 : 85;
  if (style === 'lager') return (Math.abs(Math.abs(x) - 5.0) < 0.06 || Math.abs(z + 3.0) < 0.06) ? 88 : 87;
  return ((x + 6) % 4 < F || (z + 4) % 4 < F) ? 83 : 82;
}

// ---------- Modell für den Makler: Boden + 4 Wände als eigene Teile (Wände zur Kamera werden ausgeblendet) ----------
const PART_BOX = {
  floor: [ROOM.x0 - 2 * F, -2 * F, ROOM.z0 - 2 * F, ROOM.x1 + 2 * F, 0, ROOM.z1 + 2 * F],
  b: [ROOM.x0 - 2 * F, 0, ROOM.z0 - 2 * F, ROOM.x1 + 2 * F, ROOM.h, ROOM.z0 + 0.5],
  f: [ROOM.x0 - 2 * F, 0, ROOM.z1 - 0.5, ROOM.x1 + 2 * F, ROOM.h, ROOM.z1 + 2 * F],
  l: [ROOM.x0 - 2 * F, 0, ROOM.z0, ROOM.x0 + 0.5, ROOM.h, ROOM.z1],
  r: [ROOM.x1 - 0.5, 0, ROOM.z0, ROOM.x1 + 2 * F, ROOM.h, ROOM.z1],
};
export const PART_NORMAL = { b: [0, -1], f: [0, 1], l: [-1, 0], r: [1, 0] }; // Außen-Normale (x, z)
const modelCache = {};
export function buildImmoModel(style) {
  if (modelCache[style]) return modelCache[style];
  const pal = [null]; for (const [k, v] of Object.entries(SHELL_PAL)) pal[k] = v;
  const grids = {};
  for (const [k, [ax, ay, az, bx, by, bz]] of Object.entries(PART_BOX)) {
    grids[k] = { g: new VoxGrid(Math.round((bx - ax) * VPM), Math.round((by - ay) * VPM), Math.round((bz - az) * VPM)), o: [ax, ay, az] };
  }
  const I = (m, o) => Math.round((m - o) * VPM);
  const box = (k, x0, y0, z0, x1, y1, z1, v) => {
    const { g, o } = grids[k];
    const xa = I(Math.min(x0, x1), o[0]), xb = Math.max(xa, I(Math.max(x0, x1), o[0]) - 1);
    const ya = I(Math.min(y0, y1), o[1]), yb = Math.max(ya, I(Math.max(y0, y1), o[1]) - 1);
    const za = I(Math.min(z0, z1), o[2]), zb = Math.max(za, I(Math.max(z0, z1), o[2]) - 1);
    g.box(xa, ya, za, xb, yb, zb, v);
  };
  // Boden
  { const { g, o } = grids.floor; for (let x = 0; x < g.sx; x++) for (let z = 0; z < g.sz; z++) { const id = shellFloor(style, o[0] + (x + 0.5) * F, o[2] + (z + 0.5) * F); g.set(x, 0, z, id); g.set(x, 1, z, id); } }
  // Wände (2 Voxel dick, außerhalb der Innenkante)
  for (const s of ['b', 'f', 'l', 'r']) {
    const { g, o } = grids[s];
    const ny = Math.round(ROOM.h * VPM);
    if (s === 'b' || s === 'f') {
      const zi = I(s === 'b' ? ROOM.z0 - F : ROOM.z1, o[2]), zo = I(s === 'b' ? ROOM.z0 - 2 * F : ROOM.z1 + F, o[2]);
      for (let x = 0; x < g.sx; x++) for (let y = 0; y < ny; y++) {
        const u = o[0] + (x + 0.5) * F, h = (y + 0.5) * F;
        g.set(x, y, zi, shellWall(style, s, u, h, 0)); g.set(x, y, zo, shellWall(style, s, u, h, 1));
      }
    } else {
      const xi = I(s === 'l' ? ROOM.x0 - F : ROOM.x1, o[0]), xo = I(s === 'l' ? ROOM.x0 - 2 * F : ROOM.x1 + F, o[0]);
      for (let z = 0; z < g.sz; z++) for (let y = 0; y < ny; y++) {
        const u = o[2] + (z + 0.5) * F, h = (y + 0.5) * F;
        g.set(xi, y, z, shellWall(style, s, u, h, 0)); g.set(xo, y, z, shellWall(style, s, u, h, 1));
      }
    }
  }
  shellExtras(style, box);
  const group = new THREE.Group(), parts = {};
  for (const [k, { g, o }] of Object.entries(grids)) {
    const m = geometriesToGroup(g.mesh(pal, F, o));
    group.add(m); parts[k] = m;
  }
  return (modelCache[style] = { group, parts });
}
