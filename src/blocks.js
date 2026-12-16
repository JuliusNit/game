// Block-Arten der Welt und ihre Farben/Kacheln. Fassaden-Blöcke (Wandmaterial × Element,
// z. B. „Ziegel rot + Fenster“) werden bei Bedarf angelegt, damit Fenster, Türen und
// Schaufenster die Wandfarbe und das Wandmuster rundherum übernehmen.
export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, ASPHALT: 4, LINE: 5, SIDEWALK: 6, WATER: 7, SAND: 8,
  WALL1: 9, WALL2: 10, WALL3: 11, WALL4: 12, WALL5: 13, WALL6: 14, WINDOW: 15, ROOF: 16,
  WOOD: 17, LEAVES: 18, BRIDGE: 19, RAIL: 20, SNOW: 21, GDOOR: 22, SIGN_BANK: 23, SIGN_SHOP: 24,
  SIGN_GARAGE: 25, LAMP: 26, POLE: 27, LEAVES2: 28, SIGN_DECO: 29, ROCK: 30, WINDOW_DARK: 31,
  LINE_W: 32, GUARD: 33, GRAVEL: 34, REDROCK: 35, INVIS: 36, SIGN_CAR: 37, DRYGRASS: 38, CONCRETE: 39,
  QUAY: 40, COBBLE: 41, PLAZA: 42, STEEL: 43, MEDIAN: 44, CURB: 45, SANDSTONE: 46, PARKING: 47, DARKROCK: 48,
  TOWER: 49, HEDGE: 50, GRAVELPATH: 51, SIGN_GUN: 52,
  CONT_RED: 53, CONT_BLUE: 54, CONT_GREEN: 55, CONT_ORANGE: 56, CONT_WHITE: 57, CONT_YELLOW: 58, CONT_DARK: 59,
  CRANE: 60, CRANE_W: 61, CABIN: 62, FENCE: 63,
  BANK_STONE: 64, BANK_RUST: 65, BANK_TRIM: 66, BANK_GLASS: 67, BANK_FRAME: 68, BANK_GOLD: 69, BANK_GRANITE: 70, TRUSS: 71,   // ab 72 vergibt facadeId() Fassaden-IDs (bis 223), 146–183 Lagerhallen/Gewerbe der neuen Welt (neuwelt/lagerhalle.js), 184–223 mittelhohe Häuser der neuen Welt (neuwelt/mittelhaus.js, überschneidet sich mit facadeId – alte und neue Welt laufen nie zusammen), 224–253 Hochhäuser der neuen Welt (neuwelt/hochhaus.js), 128–141 nachts beleuchtete Fenster der neuen Welt (hochhaus.js, mittelhaus.js), 97–99, 112–119, 123–127, 142–145 kleine Häuser der neuen Welt (neuwelt/kleinhaus.js)
};

// Kacheln: < 64 = Grau-Muster (moduliert die Blockfarbe), Overlay o → tile + 64·o
export const T = {
  GRASS: 1, DIRT: 2, COBBLE: 3, ASPHALT: 4, LINE: 5, SIDEWALK: 6, SAND: 8, BRICK: 9, PLASTER: 10,
  PANEL: 11, ROOF: 13, PLANKS: 14, LEAVES: 15, CONCRETE: 16, GDOOR: 17, ROCK: 18, SNOW: 19, STRIPES: 20,
  GRAVEL: 21, GUARD: 22, ASHLAR: 23, GLASSPANEL: 24, QUAY: 25, PLAZA: 26, STEEL: 27, ROOFTILE: 28, DUNE: 29,
  FOLIAGE: 30, PINE: 31, FLOWER: 32, PARKING: 33, BRICK2: 34, SLATE: 35,
};
export const O = {
  WIN: 1, TALL_LO: 2, TALL_HI: 3, DOOR_LO: 4, DOOR_HI: 5, SHOP: 6, CURTAIN: 7, BAND: 8,
  LOFT: 9, HOUSE: 10, GARAGE: 11, RIBBON: 12, SHOP_HI: 13, ARCH_HI: 14, DARK: 16, // DARK = + 16: dunkle Scheiben
};

export const PALETTE = [];
const P = (id, color, extra = {}) => (PALETTE[id] = { color, ...extra });
P(B.GRASS, 0x5fa83b, { jitter: 0.1, tile: T.GRASS });
P(B.DIRT, 0x8a5a33, { jitter: 0.08, tile: T.DIRT });
P(B.STONE, 0x8b8f94, { jitter: 0.08, tile: T.ROCK });
P(B.ASPHALT, 0x45474b, { jitter: 0.03, tile: T.ASPHALT });
P(B.LINE, 0xe8d36a, { jitter: 0.05, tile: T.LINE });
P(B.LINE_W, 0xe9ebe6, { jitter: 0.03, tile: T.LINE });
P(B.SIDEWALK, 0xb3aea4, { jitter: 0.03, tile: T.SIDEWALK });
P(B.WATER, 0x2a6f9e, { group: 'water', jitter: 0.1 });
P(B.SAND, 0xdcc48c, { jitter: 0.05, tile: T.DUNE });
P(B.WALL1, 0xc9b79c, { tile: T.PLASTER, jitter: 0.04 }); P(B.WALL2, 0xb5654a, { tile: T.BRICK, jitter: 0.04 }); P(B.WALL3, 0x8fa3b3, { tile: T.PANEL, jitter: 0.03 });
P(B.WALL4, 0xe0dccf, { tile: T.PLASTER, jitter: 0.04 }); P(B.WALL5, 0x8a6a5a, { tile: T.BRICK, jitter: 0.04 }); P(B.WALL6, 0xd9a35b, { tile: T.PANEL, jitter: 0.03 });
P(B.WINDOW, 0xe0dccf, { group: 'lit', jitter: 0, tile: T.PLASTER + 64 * O.SHOP });
P(B.WINDOW_DARK, 0xe0dccf, { jitter: 0, tile: T.PLASTER + 64 * (O.SHOP + O.DARK) });
P(B.ROOF, 0x5d6064, { jitter: 0.05, tile: T.ROOF });
P(B.WOOD, 0x6b4a2b, { hidden: true });
P(B.INVIS, 0x000000, { hidden: true });
P(B.LEAVES, 0x3f8a2e, { jitter: 0.22, tile: T.PINE });
P(B.LEAVES2, 0x2f6e2a, { jitter: 0.22, tile: T.PINE });
P(B.BRIDGE, 0x9a948a, { jitter: 0.03, tile: T.CONCRETE });
P(B.CONCRETE, 0xb3b0a8, { jitter: 0.03, tile: T.CONCRETE });
P(B.RAIL, 0xc0392b, { jitter: 0.03, tile: T.STRIPES });
P(B.GUARD, 0xc4c8cc, { jitter: 0.02, tile: T.GUARD });
P(B.GRAVEL, 0x7a7067, { jitter: 0.1, tile: T.GRAVEL });
P(B.SNOW, 0xf2f4f5, { jitter: 0.03, tile: T.SNOW });
P(B.GDOOR, 0x7d7f82, { jitter: 0.02, tile: T.GDOOR });
P(B.SIGN_BANK, 0x27ae60, { group: 'glow', jitter: 0.05 });
P(B.SIGN_SHOP, 0xe74c3c, { group: 'glow', jitter: 0.05 });
P(B.SIGN_GARAGE, 0xf39c12, { group: 'glow', jitter: 0.05 });
P(B.SIGN_CAR, 0x9b59b6, { group: 'glow', jitter: 0.05 });
P(B.SIGN_GUN, 0x9acd32, { group: 'glow', jitter: 0.05 });
P(B.LAMP, 0xfff1b8, { hidden: true });
P(B.POLE, 0x4a4d52, { hidden: true });
P(B.SIGN_DECO, 0x3498db, { group: 'glow', jitter: 0.05 });
P(B.ROCK, 0x8a6f5c, { jitter: 0.08, tile: T.ROCK });
P(B.REDROCK, 0xb86a40, { jitter: 0.08, tile: T.ROCK });
P(B.DARKROCK, 0x7d4b33, { jitter: 0.08, tile: T.ROCK });
P(B.DRYGRASS, 0xb7a45a, { jitter: 0.1, tile: T.GRASS });
P(B.QUAY, 0x8e8a80, { jitter: 0.03, tile: T.QUAY });
P(B.COBBLE, 0x9a948c, { jitter: 0.04, tile: T.COBBLE });
P(B.PLAZA, 0xc9c0ad, { jitter: 0.03, tile: T.PLAZA });
P(B.STEEL, 0x8f9aa3, { jitter: 0.02, tile: T.STEEL });
P(B.MEDIAN, 0x5a9a3a, { jitter: 0.08, tile: T.GRASS });
P(B.CURB, 0xb8b4aa, { jitter: 0.02, tile: T.CONCRETE });
P(B.SANDSTONE, 0xcdb48a, { jitter: 0.03, tile: T.ASHLAR });
P(B.PARKING, 0x4b4d50, { jitter: 0.03, tile: T.PARKING });
P(B.TOWER, 0xd7d3ca, { jitter: 0.02, tile: T.CONCRETE });
P(B.HEDGE, 0x3d7a2c, { jitter: 0.15, tile: T.FOLIAGE });
P(B.GRAVELPATH, 0xc2b294, { jitter: 0.06, tile: T.GRAVEL });
// Hafen (neue Welt): Container, Containerbrücke, Zaun
P(B.CONT_RED, 0xa8372b); P(B.CONT_BLUE, 0x2f5f9e); P(B.CONT_GREEN, 0x3f7a45); P(B.CONT_ORANGE, 0xd9782a);
P(B.CONT_WHITE, 0xd8d6cf); P(B.CONT_YELLOW, 0xe3b52b); P(B.CONT_DARK, 0x3a3d40);
// Bankhaus (neue Welt): heller Kalkstein, Bossen-Sockel, Gesimse, dunkles Glas, Bronze-Rahmen, Goldschrift
P(B.BANK_STONE, 0xd6c9ad, { tile: T.CONCRETE }); P(B.BANK_RUST, 0xc8b998, { tile: T.ASHLAR }); P(B.BANK_TRIM, 0xe4dac4, { tile: T.CONCRETE });
P(B.BANK_GLASS, 0x4f6373); P(B.BANK_FRAME, 0x4e4234); P(B.BANK_GOLD, 0xd2a93a); P(B.BANK_GRANITE, 0x7a746a, { tile: T.ASHLAR });
P(B.TRUSS, 0x51575c, { jitter: 0.07, tile: T.STEEL });   // Fachwerk der Bahnbrücke (dunkles Stahlgrau)
P(B.CRANE, 0x3c7cc4); P(B.CRANE_W, 0xe6e6e1); P(B.CABIN, 0x2b3946); P(B.FENCE, 0x9aa3a8);

// Wandmaterialien für Häuser
export const WALLS = [
  { name: 'Putz creme', color: 0xe3d5b5, tile: T.PLASTER },
  { name: 'Putz ocker', color: 0xd6a45e, tile: T.PLASTER },
  { name: 'Putz rosa', color: 0xd9a296, tile: T.PLASTER },
  { name: 'Putz hellblau', color: 0xaebfcc, tile: T.PLASTER },
  { name: 'Putz weiß', color: 0xece8de, tile: T.PLASTER },
  { name: 'Putz mint', color: 0xb2cbb0, tile: T.PLASTER },
  { name: 'Ziegel rot', color: 0xa9573f, tile: T.BRICK },
  { name: 'Ziegel dunkel', color: 0x6f3d2e, tile: T.BRICK2 },
  { name: 'Ziegel gelb', color: 0xcfae70, tile: T.BRICK },
  { name: 'Betonplatte', color: 0xb9b5ab, tile: T.PANEL },
  { name: 'Sandstein', color: 0xcdb48a, tile: T.ASHLAR },
  { name: 'Glas blau', color: 0x5f7f97, tile: T.GLASSPANEL },
  { name: 'Granit dunkel', color: 0x55585e, tile: T.ASHLAR },
  { name: 'Putz grau', color: 0xa09f98, tile: T.PLASTER },
  { name: 'Glas grün', color: 0x5d8a83, tile: T.GLASSPANEL },
  { name: 'Putz terrakotta', color: 0xc07a52, tile: T.PLASTER },
];
// Fassaden-Element → Overlay und ob es nachts leuchten kann
const ELEM = {
  wall: [0, false], win: [O.WIN, true], winD: [O.WIN + O.DARK, false],
  tallLo: [O.TALL_LO, true], tallLoD: [O.TALL_LO + O.DARK, false], tallHi: [O.TALL_HI, true], tallHiD: [O.TALL_HI + O.DARK, false],
  doorLo: [O.DOOR_LO, false], doorHi: [O.DOOR_HI, false], shop: [O.SHOP, true], shopHi: [O.SHOP_HI, true], shopD: [O.SHOP + O.DARK, false],
  curtain: [O.CURTAIN, true], curtainD: [O.CURTAIN + O.DARK, false], band: [O.BAND, false],
  loft: [O.LOFT, true], loftD: [O.LOFT + O.DARK, false], house: [O.HOUSE, true], houseD: [O.HOUSE + O.DARK, false],
  garage: [O.GARAGE, false], ribbon: [O.RIBBON, true], ribbonD: [O.RIBBON + O.DARK, false], archHi: [O.ARCH_HI, false],
};
const reg = new Map();
let nextId = 72;
export function facadeId(w, e) {
  const key = w * 64 + Object.keys(ELEM).indexOf(e);
  if (reg.has(key)) return reg.get(key);
  if (nextId > 223) return reg.get(w * 64) ?? B.WALL1;
  const W = WALLS[w], [ov, lit] = ELEM[e];
  const id = nextId++;
  PALETTE[id] = { color: W.color, tile: W.tile + 64 * ov, jitter: ov ? 0.015 : 0.035, ...(lit ? { group: 'lit' } : {}) };
  reg.set(key, id);
  return id;
}
