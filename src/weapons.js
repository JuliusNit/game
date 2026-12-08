// Waffen: Werte + Voxel-Modelle in Auto-Auflösung (16 Voxel pro Meter = 0,0625 m).
// Modelle als Seitenansicht (ASCII, 1 Zeichen = 1 Voxel), Lauf zeigt nach +x, oben = +y.
// Dicke in z: 1 Voxel (Raketenwerfer 2).
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';

export const VOX = 1 / 16;

// dmg = Treffer am Tanklaster (3 = sofort hoch), rate = Sekunden zwischen Schüssen,
// spread = Streuung (rad), pellets = Schrote je Schuss, blast = Explosion am Einschlag,
// mag = Schuss pro Magazin, reload = Nachladezeit (s), pack/packPrice = Munition im Laden
export const WEAPONS = [
  { id: 'pistole', name: 'Pistole', price: 0, dmg: 1, rate: 0.32, range: 90, spread: 0.025, pellets: 1, mag: 12, reload: 1.2, pack: 24, packPrice: 60, desc: 'Klein, leicht, immer dabei. Gratis zum Start.' },
  { id: 'revolver', name: 'Revolver', price: 1500, dmg: 2, rate: 0.6, range: 110, spread: 0.012, pellets: 1, mag: 6, reload: 1.8, pack: 18, packPrice: 90, desc: 'Sechs Schuss, jeder zählt doppelt.' },
  { id: 'mp', name: 'Maschinenpistole', price: 3500, dmg: 1, rate: 0.07, range: 75, spread: 0.06, pellets: 1, mag: 30, reload: 1.6, pack: 60, packPrice: 150, desc: 'Sehr schnelles Dauerfeuer, streut stark.' },
  { id: 'schrot', name: 'Schrotflinte', price: 4500, dmg: 1, rate: 0.85, range: 40, spread: 0.13, pellets: 7, mag: 6, reload: 2.4, pack: 12, packPrice: 120, desc: 'Sieben Schrote pro Schuss. Nah verheerend, weit schwach.' },
  { id: 'sturm', name: 'Sturmgewehr', scope: 3, price: 8000, dmg: 1, rate: 0.1, range: 160, spread: 0.018, pellets: 1, mag: 30, reload: 1.8, pack: 60, packPrice: 220, desc: 'Schnell und genau auch auf Entfernung.' },
  { id: 'sniper', name: 'Scharfschützengewehr', scope: 7, price: 12000, dmg: 3, rate: 1.3, range: 320, spread: 0, pellets: 1, mag: 5, reload: 2.2, pack: 10, packPrice: 300, desc: 'Ein Schuss, ein Tanklaster. Reicht 320 m weit.' },
  { id: 'rpg', name: 'Raketenwerfer', price: 25000, dmg: 3, rate: 1.8, range: 220, spread: 0.004, pellets: 1, blast: true, mag: 1, reload: 2.5, pack: 3, packPrice: 1500, desc: 'Rakete explodiert beim Einschlag und schleudert alles weg.' },
];
export const weaponById = (id) => WEAPONS.find((w) => w.id === id) || WEAPONS[0];

const PAL = [];
PAL[1] = { color: 0x24262a, jitter: 0.04 };  // M Metall dunkel
PAL[2] = { color: 0x7d838b, jitter: 0.04 };  // S Stahl hell
PAL[3] = { color: 0x7a4a26, jitter: 0.07 };  // W Holz
PAL[4] = { color: 0x141517, jitter: 0.03 };  // B Kunststoff schwarz
PAL[5] = { color: 0x56603a, jitter: 0.06 };  // O Oliv
PAL[6] = { color: 0xb08d5a, jitter: 0.05 };  // T Sand
PAL[7] = { color: 0x3a6fd0, jitter: 0.02 };  // L Linse (Zielfernrohr)
PAL[8] = { color: 0xc23a2a, jitter: 0.03 };  // R Rot (Raketenspitze)
PAL[9] = { color: 0xd4af37, jitter: 0.04 };  // G Messing
const CH = { M: 1, S: 2, W: 3, B: 4, O: 5, T: 6, L: 7, R: 8, G: 9 };

// Seitenansichten, oberste Zeile zuerst. Länge in Zeichen × 0,0625 m = echte Länge
const ART = {
  // 0,25 m
  pistole: [
    'SSSS',
    'BMM.',
    'B...',
  ],
  // 0,31 m
  revolver: [
    '.SSSSS',
    'WGMSS.',
    'W.....',
  ],
  // 0,56 m
  mp: [
    '...MMMMMM',
    'BBBMMMMMS',
    '...BM.M..',
    '....M.M..',
    '......M..',
  ],
  // 1,06 m
  schrot: [
    '.....MMMSSSSSSSSS',
    'WWWWMMMWWWWWSSSS.',
    '..WWW.M..........',
  ],
  // 0,94 m
  sturm: [
    '.......MM.......',
    'OOO.MMMMMMMOOSSS',
    'OOOOMMMMMMMOO...',
    '.....M.MM.......',
    '.......MM.......',
    '........M.......',
  ],
  // 1,25 m
  sniper: [
    '......MLMMMML.......',
    '.......M...M........',
    'TTTTTMMMMMMMMSSSSSSS',
    'TTTT..TMM...........',
    '.......M............',
  ],
  // 1,19 m, Rohr 2 Voxel dick
  rpg: [
    '.......MM.........R.',
    'OOOOOOOOOOOOOOOOOMRR',
    'OOOOOOOOOOOOOOOOOMRR',
    '......BM.B........R.',
    '......B..B..........',
  ],
};
const THICK = { rpg: 2, sniper: 1, sturm: 1, schrot: 1, mp: 1, pistole: 1, revolver: 1 };

const cache = {};
// Modell der Waffe, Ursprung = Griff (hinten unten), Lauf nach +x
export function buildWeaponModel(id) {
  if (!cache[id]) {
    const art = ART[id];
    const L = art[0].length, H = art.length, D = THICK[id] || 1;
    const g = new VoxGrid(L, H, D);
    art.forEach((row, r) => [...row].forEach((ch, x) => {
      const v = CH[ch];
      if (v) for (let z = 0; z < D; z++) g.set(x, H - 1 - r, z, v);
    }));
    cache[id] = { geos: g.mesh(PAL, VOX, [0, 0, -D * VOX / 2]), L: L * VOX, H: H * VOX };
  }
  const c = cache[id];
  const grp = geometriesToGroup(c.geos);
  const outer = new THREE.Group();
  outer.add(grp);
  outer.userData = { id, L: c.L, H: c.H };
  return outer;
}
