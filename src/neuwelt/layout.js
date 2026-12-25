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
  ramp: { half: 5, walk: 0, edge: true },
  boulevard: { half: 10, walk: 4, median: 1.6, lanes: [5.1] },
  avenue: { half: 7, walk: 3.5, lanes: [3.5], center: 'double' },
  gallery: { half: 5.5, walk: 1.5, lanes: [-1.8, 1.8] },          // 31: 3 Spuren
  street: { half: 4.5, walk: 3, center: 'dash' },
  lane: { half: 3.5, walk: 2.5, center: 'dash' },
  promenade: { half: 4.5, walk: 8, center: 'dash' },               // Strandpromenade: breiter Gehweg mit Palmen (Meerseite), Café-Fläche vor den Häusern
  country: { half: 4, walk: 0, center: 'dash', shoulder: true },
  ring: { half: 5.5, walk: 3 },
  rail: { half: 2.5, walk: 0, rail: true },
};

// ---------- Wasser ----------
// Küstenlinie: Meer westlich von coastX(z)
export const COAST = [[0, 132], [150, 130], [300, 128], [405, 125], [540, 118], [640, 112], [760, 105], [860, 95], [940, 78], [1010, 55], [1080, 25], [1140, 0], [1280, -60]];
export function coastX(z) {   // x der Wasserlinie bei z
  const C = COAST;
  for (let i = 1; i < C.length; i++) if (z <= C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * (z - C[i - 1][0]) / (C[i][0] - C[i - 1][0]);
  return C[C.length - 1][1];
}
// Hafenbecken (Industriebecken mit Betonkaimauern), nach Westen offen zum Meer
export const BASIN = { x0: 118, x1: 215, z0: 405, z1: 530 };
export const HARBOR = [[100, 365], [200, 285], [252, 285], [252, 614], [100, 614]];   // Kaiflächen (Julius' grüne Linien), Süden bis an die Küstenstraße
// Kaimauer zum Meer (Julius, 2026-12-23): Hafenboden eben bis zur geraden Mauer an der Wasserlinie, keine Böschung.
// Je Stück: Mauer bei x0 von z0 bis z1; am Nord- und Südende Stirnmauern zum Strand
export const KAI = [{ x0: 125, z0: 345, z1: 405 }, { x0: 114, z0: 530, z1: 616 }];
export const inKai = (x, z) => KAI.some((K) => x >= K.x0 && x < 150 && z >= K.z0 && z < K.z1);
export function inHarbor(x, z) {
  let inside = false;
  for (let i = 0, j = HARBOR.length - 1; i < HARBOR.length; j = i++) {
    const [xi, zi] = HARBOR[i], [xj, zj] = HARBOR[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
// Fluss: Mittellinie mit halber Breite [x, z, half] – natürliches Kanal-V
export const RIVER = [[200, 488, 22], [260, 482, 20], [340, 474, 18], [420, 470, 18], [500, 474, 17], [580, 480, 17], [660, 486, 17], [740, 492, 17], [820, 496, 16], [900, 498, 16], [980, 495, 16], [1060, 489, 15], [1140, 484, 15], [1220, 480, 15], [1290, 478, 15]];
export const BRANCH = [[770, 490, 14], [776, 560, 14], [772, 650, 14], [766, 760, 14], [778, 880, 14], [800, 990, 14], [828, 1100, 14], [856, 1180, 14], [892, 1290, 14]];
export const BANK = 10;
// Flusspromenade (Julius, 2026-12-11) zwischen Brücke 11 und Brücke 5 am Nordufer: ebene Fußgängerzone auf
// Galerie-Höhe vom Galerie-Rand bis zu einer geraden Kaimauer (zq), am Ende je eine Treppe hoch auf die Brücke
export const RIVERWALK = { x0: 309, x1: 470, z0: 435, zq: 452,
  stairs: [{ road: '11', xTop: 309, dir: 1 }, { road: '5', xTop: 469.5, dir: -1 }], sz0: 435.3 };   // sz0: Nordrand der Treppen (ganze Breite)
export const inRiverwalk = (x, z) => x >= RIVERWALK.x0 && x < RIVERWALK.x1 && z >= RIVERWALK.z0 && z < RIVERWALK.zq;           // Böschungsbreite neben dem Wasser

// Erhöhte Stadt zwischen 14 und 31 (Galerie 31 läuft darunter am Fluss entlang): flache Oberseite,
// ringsum sanft auslaufend (smootherstep), nur über der Galerie eine harte Kante zum Fluss.
// Um Kreisel 7/5 bleibt eine ebene Mulde, damit der Kreisel nicht schief liegt.
export const PLATEAU = { x0: 262, x1: 545, z0: 350, z1: 433, west: 26, east: 55, north: 74, south: 33, galX0: 255, galX1: 515 };
const sm5 = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * t * (t * (t * 6 - 15) + 10); };
export function plateauAt(x, z) {
  const P = PLATEAU;
  const fx = x < P.x0 ? sm5(P.x0 - P.west, P.x0, x) : x > P.x1 ? sm5(P.x1 + P.east, P.x1, x) : 1;
  const fn = sm5(P.z0 - P.north, P.z0, z);
  const fs = x >= P.galX0 && x <= P.galX1 ? (z <= P.z1 ? 1 : 0) : sm5(P.z1, P.z1 - P.south, z);
  const k = Math.hypot(x - 484, z - 268), fk = sm5(40, 78, k);
  return fx * fn * fs * fk;
}

// Felder im Südosten (zwischen den Landstraßen) und Land außerhalb der Stadt
// Feste Zonen (Julius, 2026-12-17): Blöcke werden an den Rechteck-Grenzen geteilt.
// 'mid' = Mittelhäuser, 'gewStr' = Gewerbehof bis an die Straße (kein Häuserstreifen, Zaun direkt am Gehweg)
export const ZONEN = [
  { zone: 'mid', x0: 720, z0: 330, x1: 802, z1: 455 },      // Block zwischen Straße 13, N330, Uferstraße Nord: westlich der Linie
  { zone: 'gewStr', x0: 802, z0: 330, x1: 893, z1: 455 },   // östlich davon bis Gasse G7, beidseits Allee 16/10 (Grenzen = Straßenmitten)
];
export function zoneAt(x, z) { for (let i = 0; i < ZONEN.length; i++) { const Q = ZONEN[i]; if (x >= Q.x0 && x < Q.x1 && z >= Q.z0 && z < Q.z1) return i; } return -1; }
// Flussufer unter dem Highway (Julius, 2026-12-25): hier keine Asphaltstreifen mit Stellplätzen zwischen Gehweg und Böschung
export const UFER_FREI = [{ x0: 900, z0: 455, x1: 1010, z1: 532 }];
// Südost-Viertel (Julius, 2026-12-23): bis an Landstraße 33 Stadt statt Felder
const inSuedost = (x, z) => x > 800 && x <= 1185 && z > 960 && z < 1100 - Math.max(0, x - 1000) * 0.55;
export const inFarm = (x, z) => ((x > 800 && z > 960) || z > 1115 || x > 1185) && !inSuedost(x, z);

// ---------- Straßen ----------
// pts: Eckpunkte; r: Eckenradius; style: Brückenart (stone, stoneBig, beam, concrete, brick);
// deck: Fahrbahnhöhe auf Brücken; span: Bogenweite; open: Seite der offenen Galerie (+1 = links der Fahrtrichtung … siehe welt.js); lattice: rotes Stahl-Fachwerkgeländer statt Schutzwand (nur Balkenbrücken)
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

// Wohnviertel mit mittelgroßen Häusern (Julius, 2026-12-17): Blöcke mit Mitte in diesen Rechtecken [x0, z0, x1, z1]
// werden geschlossene Mittelhaus-Zeilen (Zone 'mid'), auch nahe am Highway; kein Gewerbehof
// dazu das Südost-Viertel (Julius, 2026-12-23) südlich der Straße 21 und beidseits der Bahn an Allee 37
export const MIDZONE = [[360, 810, 484, 940], [835, 880, 1190, 1100], [1118, 712, 1190, 880]];
// Südost-Viertel: große Blöcke bekommen innen Wohngassen mit Häusern statt eines leeren Hofs
export const inNeuSuedost = (x, z) => MIDZONE.slice(1).some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
export const inGassenZone = (x, z) => x > 835 && x < 1190 && z > 880 && z < 1100;
export const inMidZone = (x, z) => MIDZONE.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);

// Fußgängerzone (Julius, 2026-12-25; fussgaengerzone.js): zwei lange Plätze zwischen Gasse 11 und Straße 29 ohne Häuser,
// getrennt nur durch Boulevard 12 (Gasse 10 und S760 enden hier beidseits). Rechteck je Platz = Innenkante der Gehwege [x0, z0, x1, z1]
export const FUZO = [[351, 618, 382, 686], [351, 715, 382, 799]];
export const inFuzo = (x, z) => FUZO.some(([x0, z0, x1, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1);

export const ROADS = [
  // Highway (orange): kommt im Norden herein, läuft östlich herunter, im Süden nach Westen und verlässt die Karte im Südwesten
  S('H', 'Highway', 'highway', [[705, -20], [955, 300], [955, 940], [255, 940], [118, 1300]], { r: [0, 150, 120, 120, 0], style: 'concrete', fixedY: HWY }),

  // Boulevards (rot) – nur sie haben Auffahrten auf den Highway
  S('5n', 'Boulevard 17', 'boulevard', [[484, 0], [484, 268]]),
  S('5', 'Boulevard 5', 'boulevard', [[484, 268], [484, 700]], { style: 'stoneBig', deck: PLAT + 1, span: 28 }),
  S('7', 'Boulevard 7', 'boulevard', [[484, 268], [790, 101], [824.3, 74.2]]),
  S('12', 'Boulevard 12', 'boulevard', [[228, 700], [484, 700]]),
  S('4', 'Boulevard 4', 'boulevard', [[484, 700], [642, 700]]),
  S('8', 'Boulevard 8', 'boulevard', [[642, 700], [1170, 700]]),
  S('6', 'Boulevard 6', 'boulevard', [[228, 700], [228, 1100]]),       // gerade weiter bis Straße 20 (Julius, 2026-12-25)
  S('6o', 'Boulevard 6', 'boulevard', [[228, 850], [360, 850], [360, 987.5]]),
  S('19', 'Boulevard 19/26', 'boulevard', [[642, 700], [642, 1170]]),

  // Alleen (gelb)
  S('16', 'Allee 16', 'avenue', [[484, 170], [602, 170], [831, 423]], { r: 18, tunnel: true }),
  S('10', 'Allee 10', 'avenue', [[831, 423], [831, 700]]),
  S('9', 'Allee 9', 'avenue', [[228, 810], [484, 810], [484, 700]]),

  // Galerie 31: 3 Spuren unter der erhöhten Stadt, zum Fluss hin offen
  S('31', 'Galerie 31', 'gallery', [[228, 428], [300, 428], [484, 428], [515, 437]], { fixedY: G, open: 1 }),
  S('31d', 'Dach 31', 'avenue', [[298, 420], [484, 420]]),            // Straße auf dem Galeriedach, Südkante wie vorher bei z 430,5
  S('NB', 'Uferstraße Nord', 'street', bankLine(515, 1170, -1, 22)),
  S('SB', 'Uferstraße Süd', 'avenue', bankLine(228, 1170, 1, 25)),   // breit statt Häuserzeile zwischen Straße und Fluss (Julius, 2026-12-12): Stadtseite bleibt bei 35,5 m
  S('32', 'Straße 32', 'street', [[560, 425], [560, 535]]),        // gerade (quer) über den Fluss

  // Hafen
  S('HO', 'Hafenstraße', 'street', [[228, 370], [228, 700]], { span: 12 }),
  S('HN', 'Kai Nord', 'street', [[150, 370], [228, 370]]),
  // Kai Süd entfällt (Julius, 2026-12-11): Hafenfläche reicht vom Becken bis an die Küstenstraße
  S('KS', 'Küstenstraße', 'street', [[228, 625], [167, 625], [160, 700], [125, 880], [66, 1060], [45, 1100], [95, 1100]], { r: [0, 24, 90, 90, 90, 20, 0] }),   // läuft in einer Kurve in Straße 20 (vorher spitze Ecke ohne Gehweg)   // beginnt an der Hafenstraße (vorher Gasse G13)

  // Nordwesten
  // Strandpromenade (Julius, 2026-12-11) statt Straße 18 und der Häuserzeile am Strand: Palmen auf der Meerseite,
  // auf der Stadtseite Platz für Café-Tische vor den Häusern; ab Straße 14 normale Straße zum Kai Nord
  S('PR', 'Strandpromenade', 'promenade', [[164, 0], [161, 268]]),
  S('18', 'Straße 18', 'street', [[161, 268], [161, 370]]),
  S('11', 'Straße 11', 'avenue', [[298, 0], [298, 700]], { deck: PLAT + 1, span: 18 }),   // vierspurig bis Boulevard 12, ebenso 14, Dach 31 und N330 (Julius, 2026-12-23)
  S('11s', 'Straße 11', 'street', [[298, 700], [298, 810]]),
  S('N390', 'Plateaustraße', 'street', [[390, 75], [390, 423]]),
  S('N390n', '', 'street', [[390, 0], [390, 75]]),
  S('14', 'Straße 14', 'avenue', [[161, 268], [484, 268]]),
  S('N75', '', 'street', [[163.2, 75], [390, 75]]),
  S('N75b', '', 'street', [[390, 75], [484, 75]]),
  S('D2', 'Diagonale', 'street', [[161.5, 220], [484, 100]]),
  S('N220', '', 'street', [[161.5, 220], [484, 220]]),

  // Norden Mitte / Nordosten
  S('N64', '', 'street', [[484, 64], [640, 64]]),
  S('N560', '', 'street', [[560, 0], [560, 446]]),
  S('N640', '', 'street', [[640, 64], [640, 240]]),   // bis an N240 verlängert (Julius, 2026-12-11; vorher Stummel bis z 200)
  S('13', 'Straße 13', 'street', [[720, 64], [720, 700]]),
  S('N240', '', 'street', [[568, 240], [720, 240]]),
  S('N330', '', 'avenue', [[560, 330], [1170, 330]]),
  S('23', 'Straße 23', 'street', [[930, 0], [1060, 110], [1060, 240], [1170, 240], [1170, 700]], { r: 40 }),
  S('N1060', '', 'street', [[1060, 203], [1060, 456]]),   // bis in die Kurve der Straße 23 (vorher 30 m Lücke)

  // Süden Mitte
  S('25', 'Straße 25', 'street', [[298, 610], [831, 610]]),
  S('S560', '', 'street', [[560, 520], [560, 875]]),
  S('29', 'Straße 29', 'street', [[390, 610], [390, 810]]),
  S('S760', '', 'street', [[228, 760], [344, 760]]),                 // dazwischen Fußgängerzone (Julius, 2026-12-25)
  S('S760o', '', 'street', [[390, 760], [642, 760]]),
  S('21', 'Straße 21', 'street', [[480, 875], [1060, 875]], { style: 'beam', lattice: true }),
  S('22', 'Straße 22', 'street', [[1060, 520], [1060, 875]]),
  S('S620', '', 'street', [[1060, 620], [1170, 620]]),
  S('15', 'Straße 15', 'street', [[131, 850], [228, 850]]),
  S('W700', '', 'street', [[160, 700], [228, 700]]),

  // Süden (unterhalb des Highways)
  S('6s', 'Straße 6 Süd', 'street', [[390, 1045], [390, 1100]]),
  S('30', 'Straße 30', 'street', [[480, 875], [480, 1100]]),
  // Wohnviertel statt Gewerbehof zwischen Allee 9, Boulevard 6, Straße 30 und Highway (Julius, 2026-12-17):
  // Straße 21 nach Westen bis Boulevard 6 verlängert, dazu eine Querstraße von Allee 9 nach Süden
  S('21w', 'Straße 21', 'street', [[360, 875], [480, 875]]),
  S('S422', '', 'street', [[422, 810], [422, 875]]),
  S('28', 'Straße 28', 'street', [[745, 875], [745, 1100]]),
  S('S1045', '', 'street', [[228, 1045], [642, 1045]]),               // nach Westen bis Boulevard 6 (Julius, 2026-12-25)
  // neue Alleen im Südwesten (Julius' grüne Linien, 2026-12-25): Küstenstraße – Boulevard 6 – Auffahrt Trompete 6, dazu quer nach Süden
  S('39', 'Allee 39', 'avenue', [[94, 973], [360, 973]]),
  S('40', 'Allee 40', 'avenue', [[160, 973], [160, 1100]]),
  S('13s', 'Straße 13', 'street', [[720, 700], [745, 875]]),          // verbindet Straße 13 mit Straße 28
  S('20', 'Straße 20/27', 'street', [[95, 1100], [766, 1100]]),

  // Gassen zwischen den großen Straßen (Blöcke bleiben mindestens 2 × 2 Häuser groß)
  S('G1', 'Gasse', 'lane', [[235, 0], [235, 268]]),
  S('G3', 'Gasse', 'lane', [[298, 345], [484, 345]]),
  S('G4', 'Gasse', 'lane', [[484, 380], [560, 380]]),
  S('G5', 'Gasse', 'lane', [[560, 400], [720, 400]]),
  S('G6', 'Gasse', 'lane', [[680, 330], [680, 446]]),
  S('G7', 'Gasse', 'lane', [[893, 330], [893, 458]]),
  S('G8', 'Gasse', 'lane', [[1115, 240], [1115, 456]]),
  S('G9', 'Gasse', 'lane', [[1060, 395], [1170, 395]]),
  S('G10', 'Gasse', 'lane', [[298, 655], [344, 655]]),               // dazwischen Fußgängerzone (Julius, 2026-12-25)
  S('G10o', 'Gasse', 'lane', [[390, 655], [720, 655]]),
  S('G11', 'Gasse', 'lane', [[344, 610], [344, 810]]),
  S('G12', 'Gasse', 'lane', [[142, 790], [228, 790]]),

  S('G14', 'Gasse', 'lane', [[1115, 620], [1115, 875]]),

  // zwischen 13 und Highway (auch gebogen)
  S('F1', 'Bogen Ost', 'street', [[720, 195], [800, 195], [880, 265], [880, 330]], { r: 55 }),
  S('F2', 'Gasse', 'lane', [[765, 121], [765, 330]]),
  S('F3', '', 'street', [[720, 275], [880, 275]]),
  S('F4', '', 'street', [[960, 175], [1060, 175]]),
  S('F5', 'Straße am Arm', 'street', [[831, 540], [1060, 540]]),
  S('F6', 'Gasse', 'lane', [[866, 459.15], [905, 502], [905, 540]], { r: 30, ufer: true }),   // mündet schräg in die Uferstraße Nord (Julius, 2026-12-25; vorher 50 m als eigene Spur daneben bis Allee 10)
  S('F7', 'Gasse', 'lane', [[1000, 330], [1000, 456]]),
  S('F8', '', 'street', [[890, 700], [890, 875]]),

  // Südost-Viertel (Julius' grüne Linien, 2026-12-23): vierspurige Alleen zwischen Straße 21, Kreisel 8/23 und Landstraße 33
  S('35', 'Allee 35', 'avenue', [[890, 875], [890, 1100]]),
  S('36', 'Allee 36', 'avenue', [[995, 875], [995, 1100]]),
  S('22s', 'Allee 22', 'avenue', [[1060, 875], [1060, 980]]),
  S('37', 'Allee 37', 'avenue', [[1170, 700], [1170, 1006.5]]),
  S('21o', 'Allee 21', 'avenue', [[1060, 875], [1170, 875]]),
  S('38', 'Allee 38', 'avenue', [[890, 992], [945, 976], [1060, 980], [1110, 1039.5]], { r: [0, 60, 30, 0] }),

  // Landstraßen (rund) mit Feldern dazwischen
  S('33', 'Landstraße 33', 'country', [[766, 1100], [1000, 1100], [1300, 935]], { r: [0, 90, 0], style: 'beam', lattice: true }),
  S('34', 'Landstraße 34', 'country', [[1110, 1040], [1300, 1290]]),

  // Bahn (lila): vom Hafen hoch, erhöht durch die Stadt, ab Straße 22 ebenerdig nach Osten
  S('B', 'Bahn', 'rail', [[128, 392], [205, 392], [205, 255], [620, 255], [620, 740], [680, 805], [1300, 805]], { r: 40, style: 'rail' }),
];

// Kreisverkehre (Mittelpunkt, Radius der Fahrbahnmitte)
export const RINGS = [
  { id: 'K6', name: 'Kreisel Nordwest', x: 390, z: 75, r: 14 },
  { id: 'K1', name: 'Kreisel 7/5', x: 484, z: 268, r: 24 },
  { id: 'K2', name: 'Kreisel 4/5', x: 484, z: 700, r: 30 },
  { id: 'K3', name: 'Kreisel 4/19', x: 642, z: 700, r: 24 },
  { id: 'K4', name: 'Kreisel 6/12', x: 228, z: 700, r: 20 },
  { id: 'K5', name: 'Kreisel 8/23', x: 1170, z: 700, r: 18 },
];

// Bankhaus (Julius, 2026-12-11): ein hohes Gebäude füllt den ganzen Baublock nordöstlich von Kreisel 4/5
// Umriss = Gehweg-Außenkante des Blocks (aus haeuser.js bankLoops); freie Fläche wird Gehweg, an der Nordwestspitze ein Baum
export const BANKHAUS = {
  at: [540, 672], tree: [504.6, 664.3],
  poly: [[500.5, 662.2], [499.9, 662.5], [500.5, 664.2], [502.5, 664.8], [504.5, 666.8], [505.5, 666.8], [514.2, 674.5], [514.4, 675.5], [517.2, 678.5],
    [517.2, 679.5], [518.2, 680.5], [519.5, 683.5], [522.5, 685.7], [549.5, 685.8], [551.6, 684.5], [551.8, 663.5], [550.5, 662.2]],
};

// Highway-Anschlüsse (nur Boulevards), rund zum Driften mit breiten Rampen. Je Teil:
// [Art, dd, sg] – loop = Schleife (270°), outer = äußere Rampe; dd = Richtung entlang des Highways
// (+1 = in Laufrichtung Nord→Süd→West), sg = Seite (+1 = Highway-Normale n = (-tz, tx)). R = Schleifenradius.
export const INTERCHANGES = [
  { name: 'Trompete 7', at: [790, 101], R: 26, trumpet: 1 },
  { name: 'Kleeblatt 8', at: [955, 700], R: 26, parts: [['loop', -1, 1], ['outer', -1, 1], ['loop', -1, -1], ['outer', -1, -1]] },
  { name: 'Kleeblatt 26', at: [642, 940], R: 28, parts: [['loop', -1, -1], ['outer', -1, -1], ['loop', 1, -1]] },
  { name: 'Trompete 6', at: [360, 944], R: 26, trumpet: -1 },
];

// Sprungpunkte für die Flug-Ansicht: [Name, Kamera x,y,z, Blickziel x,y,z]
export const VIEWS = [
  ['Überblick', 560, 230, 860, 560, 14, 560],
  ['Brücke 5', 540, 30, 560, 484, 16, 470],
  ['Galerie 31', 400, 12, 500, 400, 16, 428],
  ['Dach 31', 350, 30, 400, 420, 21, 430],
  ['Tunnel 16', 560, 30, 120, 680, 10, 250],
  ['Hafen', 330, 90, 470, 180, 10, 440],
  ['Containerkran', 135, 38, 475, 162, 28, 405],
  ['Container', 226, 22, 562, 202, 15, 590],
  ['Kleeblatt 26', 560, 80, 1110, 642, 16, 980],
  ['Kleeblatt 8', 1070, 80, 560, 955, 16, 650],
  ['Trompete 6', 470, 90, 830, 360, 16, 925],
  ['Trompete 7', 700, 110, 230, 820, 16, 110],
  ['Plateau', 390, 70, 200, 400, 18, 380],
  ['Kreisel 7/5', 430, 50, 360, 484, 14, 290],
  ['Bahn am Fluss', 680, 30, 560, 620, 20, 470],
  ['Seitenarm', 860, 40, 860, 770, 10, 760],
  ['Fußgängerzone', 410, 60, 800, 366, 14, 715],
  ['Südost-Viertel', 1030, 110, 1160, 1030, 14, 960],
  ['Felder', 1000, 80, 1250, 1050, 14, 1050],
];
