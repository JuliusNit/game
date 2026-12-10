// Neue Karte (Julius' Skizze vom 2026-12-10, 1280 × 1280 m): Küste im Westen, Hafenbecken,
// Fluss von Ost nach West mit Seitenarm nach Süden, Stadt mit Straßenhierarchie, Highway auf Stelzen,
// Bahn erhöht durch die Stadt, Felder im Südosten. Nur Wasser, Hafen und Straßen – noch keine Häuser.
// Koordinaten in Metern: x nach Osten, z nach Süden. Winkel bewusst rechtwinklig begradigt.

export const SIZE = 1280;
export const H = 48;              // Weltgröße in der Höhe (Blöcke)
export const G = 14;              // Stadtniveau (Oberkante Straße)
export const WATER_Y = 8;         // Wasseroberfläche
export const PLAT = G + 7;        // erhöhte Stadt über der Galerie 31
export const HWY = G + 11;        // Fahrbahn des Highways
export const RAIL_EL = G + 8;     // Gleis auf dem Viadukt

// Straßenklassen: halbe Fahrbahnbreite, Gehweg, Mittelstreifen, Linien
export const CLS = {
  highway: { half: 11, walk: 0, barrier: true, lanes: [5.8], edge: true },
  ramp: { half: 4, walk: 0, edge: true },
  boulevard: { half: 10, walk: 4, median: 1.6, lanes: [5.1] },
  avenue: { half: 7, walk: 3.5, lanes: [3.5], center: 'double' },
  gallery: { half: 5.5, walk: 1.5, lanes: [-1.8, 1.8] },          // 31: 3 Spuren
  street: { half: 4.5, walk: 3, center: 'dash' },
  lane: { half: 3.5, walk: 2.5, center: 'dash' },
  country: { half: 4, walk: 0, center: 'dash', shoulder: true },
  ring: { half: 5.5, walk: 3 },
  rail: { half: 2.5, walk: 0, rail: true },
};

// ---------- Wasser ----------
// Küstenlinie: Meer westlich von coastX(z)
export const COAST = [[0, 132], [150, 130], [300, 128], [405, 125], [540, 118], [640, 112], [760, 105], [860, 95], [940, 78], [1010, 55], [1080, 25], [1140, 0], [1280, -60]];
// Hafenbecken (Industriebecken mit Betonkaimauern), nach Westen offen zum Meer
export const BASIN = { x0: 118, x1: 215, z0: 405, z1: 530 };
export const HARBOR = { x0: 118, x1: 228, z0: 365, z1: 565 };   // Kaiflächen rund ums Becken
// Fluss: Mittellinie mit halber Breite [x, z, half] – natürliches Kanal-V
export const RIVER = [[200, 488, 22], [260, 482, 20], [340, 474, 18], [420, 470, 18], [500, 474, 17], [580, 480, 17], [660, 486, 17], [740, 492, 17], [820, 496, 16], [900, 498, 16], [980, 495, 16], [1060, 489, 15], [1140, 484, 15], [1220, 480, 15], [1290, 478, 15]];
export const BRANCH = [[770, 490, 14], [776, 560, 14], [772, 650, 14], [766, 760, 14], [778, 880, 14], [800, 990, 14], [828, 1100, 14], [856, 1180, 14], [892, 1290, 14]];
export const BANK = 10;           // Böschungsbreite neben dem Wasser

// Erhöhte Stadt zwischen 14 und 31 (Galerie 31 läuft darunter am Fluss entlang)
export const PLATEAU = { x0: 286, x1: 500, zRise0: 320, zRise1: 385, z1: 433, edge: 10 };

// Felder im Südosten (zwischen den Landstraßen) und Land außerhalb der Stadt
export const inFarm = (x, z) => (x > 800 && z > 960) || z > 1115 || x > 1185;

// ---------- Straßen ----------
// pts: Eckpunkte; r: Eckenradius; style: Brückenart (stone, stoneBig, beam, concrete, brick);
// deck: Fahrbahnhöhe auf Brücken; span: Bogenweite; open: Seite der offenen Galerie (+1 = links der Fahrtrichtung … siehe welt.js)
const S = (id, name, cls, pts, o = {}) => ({ id, name, cls, pts, ...o });

// Fluss-Uferstraßen folgen der Kontur
function riverAt(x) {
  for (let i = 1; i < RIVER.length; i++) {
    const a = RIVER[i - 1], b = RIVER[i];
    if (x <= b[0]) { const t = (x - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  }
  return [RIVER[RIVER.length - 1][1], RIVER[RIVER.length - 1][2]];
}
const bankLine = (x0, x1, side, off) => {
  const pts = [];
  for (let x = x0; x <= x1 + 0.1; x += 30) { const [c, h] = riverAt(Math.min(x, x1)); pts.push([Math.min(x, x1), c + side * (h + off)]); }
  if (pts[pts.length - 1][0] !== x1) { const [c, h] = riverAt(x1); pts.push([x1, c + side * (h + off)]); }
  return pts;
};

export const ROADS = [
  // Highway (orange): kommt im Norden herein, läuft östlich herunter, im Süden nach Westen und verlässt die Karte im Südwesten
  S('H', 'Highway', 'highway', [[705, -20], [955, 300], [955, 940], [255, 940], [118, 1300]], { r: [0, 150, 120, 120, 0], style: 'concrete', fixedY: HWY }),

  // Boulevards (rot) – nur sie haben Auffahrten auf den Highway
  S('5n', 'Boulevard 17', 'boulevard', [[484, 0], [484, 290]]),
  S('5', 'Boulevard 5', 'boulevard', [[484, 290], [484, 700]], { style: 'stoneBig', deck: PLAT, span: 28 }),
  S('7', 'Boulevard 7', 'boulevard', [[484, 290], [790, 101], [850, 64]]),
  S('12', 'Boulevard 12', 'boulevard', [[228, 700], [484, 700]]),
  S('4', 'Boulevard 4', 'boulevard', [[484, 700], [642, 700]]),
  S('8', 'Boulevard 8', 'boulevard', [[642, 700], [1170, 700]]),
  S('6', 'Boulevard 6', 'boulevard', [[228, 700], [228, 860], [312, 944]]),
  S('19', 'Boulevard 19/26', 'boulevard', [[642, 700], [642, 1170]]),

  // Alleen (gelb)
  S('16', 'Allee 16', 'avenue', [[484, 170], [602, 170], [831, 423]], { r: 18, tunnel: true }),
  S('10', 'Allee 10', 'avenue', [[831, 423], [831, 700]]),
  S('9', 'Allee 9', 'avenue', [[228, 810], [484, 810], [484, 700]]),

  // Galerie 31: 3 Spuren unter der erhöhten Stadt, zum Fluss hin offen
  S('31', 'Galerie 31', 'gallery', [[228, 428], [300, 428], [484, 428], [515, 437]], { fixedY: G, open: 1 }),
  S('31d', 'Dach 31', 'street', [[298, 423], [484, 423]]),            // Straße auf dem Galeriedach
  S('NB', 'Uferstraße Nord', 'street', bankLine(515, 1170, -1, 22)),
  S('SB', 'Uferstraße Süd', 'street', bankLine(228, 1170, 1, 26)),
  S('32', 'Straße 32', 'street', [[560, 440], [645, 530]]),

  // Hafen
  S('HO', 'Hafenstraße', 'street', [[228, 370], [228, 700]], { deck: G + 1, span: 12 }),
  S('HN', 'Kai Nord', 'street', [[150, 370], [228, 370]]),
  S('HS', 'Kai Süd', 'street', [[140, 560], [228, 560]]),
  S('KS', 'Küstenstraße', 'street', [[172, 560], [160, 700], [125, 880], [66, 1060], [45, 1100]], { r: 90 }),

  // Nordwesten
  S('18', 'Straße 18', 'street', [[172, 0], [172, 370]]),
  S('11', 'Straße 11', 'street', [[298, 0], [298, 810]], { deck: PLAT, span: 18 }),
  S('N390', 'Plateaustraße', 'street', [[390, 0], [390, 428]]),
  S('14', 'Straße 14', 'street', [[172, 290], [484, 290]]),
  S('N75', '', 'street', [[172, 75], [484, 75]]),
  S('N150', '', 'street', [[172, 150], [484, 150]]),
  S('N220', '', 'street', [[172, 220], [484, 220]]),

  // Norden Mitte / Nordosten
  S('N64', '', 'street', [[484, 64], [850, 64]]),
  S('N560', '', 'street', [[560, 0], [560, 446]]),
  S('N640', '', 'street', [[640, 64], [640, 200]]),
  S('13', 'Straße 13', 'street', [[720, 64], [720, 700]]),
  S('N240', '', 'street', [[568, 240], [720, 240]]),
  S('N330', '', 'street', [[560, 330], [1170, 330]]),
  S('23', 'Straße 23', 'street', [[850, 64], [1060, 240], [1170, 240], [1170, 700]]),
  S('N1060', '', 'street', [[1060, 240], [1060, 456]]),

  // Süden Mitte
  S('25', 'Straße 25', 'street', [[298, 610], [831, 610]]),
  S('S560', '', 'street', [[560, 520], [560, 875]]),
  S('29', 'Straße 29', 'street', [[390, 610], [390, 875]]),
  S('S760', '', 'street', [[228, 760], [642, 760]]),
  S('21', 'Straße 21', 'street', [[243, 875], [1060, 875]], { style: 'beam' }),
  S('22', 'Straße 22', 'street', [[1060, 520], [1060, 875]]),
  S('S620', '', 'street', [[1060, 620], [1170, 620]]),
  S('15', 'Straße 15', 'street', [[125, 880], [248, 880]]),
  S('W700', '', 'street', [[160, 700], [228, 700]]),

  // Süden (unterhalb des Highways)
  S('6s', 'Straße 6 Süd', 'street', [[312, 944], [390, 1022], [390, 1100]]),
  S('30', 'Straße 30', 'street', [[480, 875], [480, 1100]]),
  S('28', 'Straße 28', 'street', [[745, 875], [745, 1100]]),
  S('S1020', '', 'street', [[390, 1022], [642, 1022]]),
  S('20', 'Straße 20/27', 'street', [[45, 1100], [766, 1100]]),

  // Landstraßen (rund) mit Feldern dazwischen
  S('33', 'Landstraße 33', 'country', [[766, 1100], [1000, 1100], [1300, 935]], { r: [0, 90, 0], style: 'beam' }),
  S('34', 'Landstraße 34', 'country', [[1110, 1040], [1300, 1290]]),

  // Bahn (lila): vom Hafen hoch, erhöht durch die Stadt, ab Straße 22 ebenerdig nach Osten
  S('B', 'Bahn', 'rail', [[140, 392], [245, 392], [245, 255], [620, 255], [620, 740], [680, 805], [1300, 805]], { r: 40, style: 'brick' }),
];

// Kreisverkehre (Mittelpunkt, Radius der Fahrbahnmitte)
export const RINGS = [
  { id: 'K1', name: 'Kreisel 7/5', x: 484, z: 290, r: 24 },
  { id: 'K2', name: 'Kreisel 4/5', x: 484, z: 700, r: 30 },
  { id: 'K3', name: 'Kreisel 4/19', x: 642, z: 700, r: 24 },
  { id: 'K4', name: 'Kreisel 6/12', x: 228, z: 700, r: 20 },
  { id: 'K5', name: 'Kreisel 8/23', x: 1170, z: 700, r: 18 },
];

// Highway-Anschlüsse (nur Boulevards): Rampen neben dem Highway; side = Seite (±1 der Highway-Normalen),
// dir = Richtung entlang des Highways (+1 = in Laufrichtung Nord→Süd→West). Normale n = (-tz, tx).
export const RAMP_LEN = 130, RAMP_OFF = 18;
export const RAMPS = [
  { at: [790, 101], side: 1, dir: 1 }, { at: [790, 101], side: -1, dir: 1 },        // Boulevard 7
  { at: [955, 700], side: 1, dir: -1 }, { at: [955, 700], side: -1, dir: -1 },      // Boulevard 8
  { at: [642, 940], side: 1, dir: 1 }, { at: [642, 940], side: -1, dir: -1 },       // Boulevard 19/26 (Nordwest, Südost)
  { at: [312, 944], side: 1, dir: -1 }, { at: [312, 944], side: 1, dir: 1 },        // Boulevard 6 (beide auf der Nordseite)
];

// Sprungpunkte für die Flug-Ansicht: [Name, Kamera x,y,z, Blickziel x,y,z]
export const VIEWS = [
  ['Überblick', 560, 230, 860, 560, 14, 560],
  ['Brücke 5', 540, 30, 560, 484, 16, 470],
  ['Galerie 31', 400, 12, 500, 400, 16, 428],
  ['Dach 31', 350, 30, 400, 420, 21, 430],
  ['Tunnel 16', 560, 30, 120, 680, 10, 250],
  ['Hafen', 300, 60, 600, 170, 8, 460],
  ['Anschluss 26', 560, 60, 1040, 642, 20, 940],
  ['Anschluss 8', 1040, 50, 760, 955, 20, 650],
  ['Kreisel 7/5', 430, 50, 360, 484, 14, 290],
  ['Bahn am Fluss', 680, 30, 560, 620, 20, 470],
  ['Seitenarm', 860, 40, 860, 770, 10, 760],
  ['Felder', 1000, 80, 1250, 1050, 14, 1050],
];
