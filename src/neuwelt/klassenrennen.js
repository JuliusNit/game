// Straßenrennen der neuen Welt, sechs je Leistungsklasse (ci 0 = D … 5 = S+, klassen.js).
// Julius, 2026-12-23: keine Geraden mehr, sondern durch die Häuserblocks und Tunnel; kein leicht/mittel/schwer,
// sondern Gegner der eigenen Klasse. Wegpunkte stehen auf Kreuzungen (layout.js ROADS), dazwischen verbindet die Navi;
// auf dem Plateau (Straßen über der Galerie 31) mit Höhe 21. laps = Runden (Ende muss am Anfang liegen).
// opp = Fahrer aus FAHRER (gegner.js); der erste ist der Favorit.
const HWY = (a, b) => ({ hw: [a, b] });
const R = (i) => ({ ramp: i });
const RAMP = R;
const P = 21;   // Plateau-Höhe

const race = (ci, id, name, desc, opp, wp, o = {}) => ({ id: 'k-' + id, kind: 'street', ci, name, desc, opp, wp, n: TEILNEHMER[id], ...o });

// Teilnehmer samt Spieler (Julius, 2026-12-23: 4 bis 12, immer gerade): lange Strecken viele, kurze und sehr kurvige wenige.
// Gemessen mit scripts/strecken/messen-feld.mjs: unter 700 m 4, unter 1000 m 6, unter 1400 m 8, unter 1800 m 10, sonst 12; ab 65° Kurve je 100 m zwei weniger
export const TEILNEHMER = {
  d1: 6, d2: 4, d3: 4, d4: 6, d5: 4, d6: 4,
  c1: 8, c2: 6, c3: 4, c4: 6, c5: 4, c6: 4,
  b1: 10, b2: 8, b3: 10, b4: 8, b5: 8, b6: 4,
  a1: 12, a2: 10, a3: 8, a4: 8, a5: 10, a6: 8,
  s1: 8, s2: 12, s3: 10, s4: 12, s5: 10, s6: 10,
  p1: 12, p2: 12, p3: 12, p4: 12, p5: 12, p6: 12,
};

export const KLASSENRENNEN = [
  // ---------------- D: kurz und eckig, viele Gassen
  race(0, 'd1', 'Südstadt-Karree', 'Zwei Runden um die Häuserblocks der Südstadt', ['ben', 'mira'],
    [[298, 655], [298, 610], [390, 610], [390, 760], [298, 760], [298, 660]], { laps: 2 }),
  race(0, 'd2', 'Gassen-Zickzack', 'Durch die engen Gassen im Nordwesten, Ecke an Ecke', ['yuki', 'ben', 'lars'],
    [[235, 20], [235, 75], [298, 75], [298, 220], [235, 220], [235, 268], [390, 268], [390, 330]]),
  race(0, 'd3', 'Plateau-Haken', 'Hoch auf die erhöhte Stadt, über das Galeriedach und durch die Gasse zurück', ['nina', 'mira', 'emre'],
    [[330, 268], [390, 268], [390, 345, P], [298, 345, P], [298, 423, P], [390, 423, P], [390, 268], [298, 268], [298, 235]]),
  race(0, 'd4', 'Nordgassen', 'Vom Boulevard 17 im Zickzack bis in die Gasse 5', ['lars', 'yuki'],
    [[500, 64], [640, 64], [640, 240], [560, 240], [560, 330], [680, 330], [680, 400], [600, 400]]),
  race(0, 'd5', 'Westkarree', 'Küstengasse, Boulevard 6 und die Höfe rund um die Allee 9', ['emre', 'nina'],
    [[228, 740], [228, 790], [142, 790], [133, 850], [228, 850], [360, 850], [360, 875], [422, 875], [422, 810], [390, 810], [390, 760], [344, 760], [344, 670]]),
  race(0, 'd6', 'Oststadt-Gassen', 'Gassen und kurze Ecken im Osten', ['mira', 'lars', 'ben'],
    [[1000, 345], [1000, 440], [1060, 450], [1060, 395], [1115, 395], [1115, 300], [1115, 246], [1158, 252], [1170, 320]]),

  // ---------------- C
  race(1, 'c1', 'Tunnelblitz', 'Um den Block, rein in den Tunnel der Allee 16, am anderen Ende über den Fluss und durch die Gasse', ['kaya', 'yuki', 'jonas'],
    [[660, 240], [640, 240], [640, 64], [560, 64], [560, 170], [602, 170], [831, 423], [831, 470], [880, 470], [905, 500], [905, 540], [1060, 540], [1060, 600]]),
  race(1, 'c2', 'Südstadt-Slalom', 'Links, rechts, links durch die Wohnblocks bis zum Highway', ['nina', 'tarek'],
    [[560, 545], [560, 655], [390, 655], [390, 760], [560, 760], [560, 875], [480, 875], [480, 980]]),
  race(1, 'c3', 'Unten durch, oben drüber', 'Durch die Galerie 31 und dann über die Stadt auf ihrem Dach zurück', ['zoe', 'emre', 'kaya'],
    [[161, 300], [161, 370], [228, 370], [228, 428], [515, 437], [560, 440], [560, 380], [484, 380, P], [484, 345, P], [390, 345, P], [390, 268]]),
  race(1, 'c4', 'Flusshaken', 'Gassen, Straße 32 und die Uferstraße Süd', ['jonas', 'mira', 'tarek'],
    [[298, 700], [298, 655], [344, 655], [344, 610], [560, 610], [560, 531], [720, 531], [720, 655], [580, 655]]),
  race(1, 'c5', 'Bogen-Karree', 'Bogen Ost und die Gassen daneben, runter bis ans Nordufer', ['kaya', 'zoe'],
    [[720, 80], [720, 195], [800, 195], [880, 265], [880, 330], [765, 330], [765, 275], [720, 275], [720, 330], [680, 330], [680, 430]]),
  race(1, 'c6', 'Strand und Diagonale', 'Promenade, Gasse, Diagonale, Kreisel Nordwest und zurück', ['tarek', 'jonas', 'nina'],
    [[164, 20], [163, 75], [235, 75], [235, 192], [390, 135], [390, 75], [298, 75], [298, 220], [235, 220], [235, 268], [330, 268]]),

  // ---------------- B
  race(2, 'b1', 'Unter der Stadt', 'Tunnel Allee 16, Nordufer und im Zickzack wieder nach Norden', ['rico', 'zoe', 'kaya'],
    [[484, 40], [484, 170], [602, 170], [831, 423], [720, 449], [720, 330], [560, 330], [560, 240], [640, 240], [640, 64], [560, 64]]),
  race(2, 'b2', 'Hafen–Galerie–Brücke', 'Kai Nord, Galerie 31, Straße 32 über den Fluss und durch die Südstadt', ['ilka', 'jonas', 'tarek'],
    [[161, 290], [161, 370], [228, 370], [228, 428], [515, 437], [560, 445], [560, 610], [390, 610], [390, 790]]),
  race(2, 'b3', 'Blockrunde Süd', 'Zwei Runden um die großen Blocks zwischen Straße 25 und 21', ['rico', 'ilka', 'emre'],
    [[480, 655], [560, 655], [560, 875], [422, 875], [422, 810], [390, 810], [390, 655], [475, 655]], { laps: 2 }),
  race(2, 'b4', 'Nordost-Zacken', 'Straße 23 und die Gassen im Nordosten bis zum Fluss', ['zoe', 'rico'],
    [[960, 25], [1060, 110], [1060, 240], [1115, 240], [1158, 252], [1170, 330], [1060, 330], [1060, 395], [1170, 395], [1170, 450], [1000, 452], [1000, 330], [893, 330], [893, 400]]),
  race(2, 'b5', 'Fluss-Acht', 'Zweimal über den Fluss, um den Seitenarm und durch die Gassen', ['kaya', 'ilka', 'jonas'],
    [[720, 430], [720, 540], [831, 540], [831, 610], [560, 610], [560, 440], [680, 440], [680, 400], [560, 400], [560, 260]]),
  race(2, 'b6', 'Küste und Höfe', 'Küstenstraße, Gasse 12, Boulevard 6 und durchs Wohnviertel', ['tarek', 'rico', 'zoe'],
    [[228, 560], [228, 625], [167, 625], [160, 700], [142, 790], [228, 790], [228, 850], [360, 850], [360, 875], [422, 875], [422, 810], [484, 810], [484, 760], [600, 760]]),

  // ---------------- A
  race(3, 'a1', 'Zwei Tunnel', 'Galerie 31, quer durch die Nordstadt, Tunnel Allee 16, Fluss', ['vik', 'rico', 'ilka'],
    [[161, 290], [161, 370], [228, 370], [228, 428], [515, 437], [560, 440], [560, 330], [720, 330], [720, 240], [560, 240], [560, 170], [602, 170], [831, 423], [831, 540], [1060, 540], [1060, 600]]),
  race(3, 'a2', 'Kleeblatt-Haken', 'Unter dem Kleeblatt 8 durch und um die Ostblocks', ['jade', 'kaya', 'vik'],
    [[740, 610], [831, 610], [831, 700], [890, 700], [890, 875], [1060, 875], [1060, 620], [1170, 620], [1170, 455], [1060, 456], [1060, 330], [1000, 330], [1000, 440]]),
  race(3, 'a3', 'Fachwerk-Hatz', 'Boulevard 19, Straße 28, Fachwerkbrücke und durch die Südstadt hoch', ['ilka', 'jade'],
    [[642, 900], [642, 1100], [745, 1100], [745, 875], [560, 875], [560, 760], [390, 760], [390, 610], [470, 610]]),
  race(3, 'a4', 'Altstadt-Labyrinth', 'Gassen, Plateau, Kreisel, Diagonale – kaum eine Gerade', ['rico', 'vik', 'jade'],
    [[235, 20], [235, 220], [298, 220], [298, 345, P], [390, 345, P], [390, 268], [484, 268], [484, 170], [560, 170], [560, 64], [484, 64], [484, 75], [390, 75], [390, 200]]),
  race(3, 'a5', 'Ostrunde', 'Zwei Runden: Straße 22, Boulevard 8, Allee 10 und Straße am Arm', ['jade', 'ilka', 'zoe'],
    [[900, 540], [1060, 540], [1060, 620], [1115, 620], [1115, 700], [890, 700], [831, 700], [831, 540], [895, 540]], { laps: 2 }),
  race(3, 'a6', 'Drei Brücken', 'Boulevard 5, Straße 32 und Straße 13 über den Fluss, dann durch die Gassen', ['vik', 'jonas', 'rico'],
    [[484, 740], [484, 610], [560, 610], [560, 440], [720, 449], [720, 535], [831, 535], [831, 452], [893, 452], [893, 330], [765, 330], [765, 150]]),

  // ---------------- S
  race(4, 's1', 'Trompete und Blocks', 'Wohnviertel, Trompete 6 hoch, Kleeblatt-Schleife runter und durch die Südstadt', ['dante', 'vik', 'jade'],
    [[560, 760], [484, 760], [484, 810], [422, 810], [422, 875], [360, 875], [360, 895], RAMP(10), HWY(R(10), R(6)), RAMP(6), [642, 820], [642, 760], [560, 760], [560, 610], [640, 610]]),
  race(4, 's2', 'Highway ins Loch', 'Kleeblatt 26 hoch, Highway, Kleeblatt 8 runter und rückwärts durch den Tunnel', ['suki', 'rico', 'dante'],
    [[642, 1100], RAMP(7), HWY(R(7), R(4)), RAMP(4), [831, 700], [831, 423], [602, 170], [560, 170], [560, 330], [680, 330], [680, 400]]),
  race(4, 's3', 'Nordrampe', 'Kleeblatt-Schleife, Highway, Trompete 7 und durch die Gassen am Bogen Ost', ['vik', 'suki', 'ilka'],
    [[1170, 560], [1170, 620], [1115, 620], [1115, 700], RAMP(5), HWY(R(5), R(1)), RAMP(1), [765, 121], [765, 275], [720, 275], [720, 330], [560, 330], [560, 240], [640, 240]]),
  race(4, 's4', 'Quer durch alles', 'Vom Strand über den Kai, die Hafenbrücke, das Südufer und die Oststadt', ['jade', 'dante', 'suki'],
    [[161, 200], [161, 370], [228, 370], [228, 531], [484, 515], [560, 531], [560, 610], [720, 610], [720, 535], [831, 540], [1060, 540], [1060, 620], [1170, 620], [1170, 450], [1060, 456], [1060, 350]]),
  race(4, 's5', 'Doppeltunnel', 'Tunnel Allee 16 runter, am Fluss zurück, Galerie 31, Kai und hoch aufs Plateau', ['suki', 'jade', 'vik'],
    [[484, 40], [484, 170], [602, 170], [831, 423], [720, 449], [560, 440], [515, 437], [228, 428], [228, 370], [161, 370], [161, 268], [298, 268], [298, 345, P], [390, 345, P]]),
  race(4, 's6', 'Küste und Hinterhof', 'Kai Nord, die ganze Küstenstraße und im Haken unter dem Highway durch', ['dante', 'suki', 'rico'],
    [[161, 290], [161, 370], [228, 370], [228, 625], [157, 717], [129, 859], [86, 998], [95, 1100], [390, 1100], [390, 1045], [480, 1045], [480, 875], [422, 875], [422, 810]]),

  // ---------------- S+
  race(5, 'p1', 'Alles unter der Erde', 'Galerie 31, Tunnel Allee 16, unter dem Kleeblatt durch, Ostblocks', ['nyx', 'dante', 'suki'],
    [[161, 200], [161, 370], [228, 370], [228, 428], [515, 437], [560, 440], [560, 170], [602, 170], [831, 423], [831, 700], [890, 700], [890, 875], [1060, 875], [1060, 640]]),
  race(5, 'p2', 'Zwei Schleifen', 'Wohnviertel, Trompete 6 hoch, Highway, Kleeblatt 8 runter, über den Fluss und durch die Ostblocks', ['kenji', 'suki', 'jade'],
    [[560, 760], [484, 760], [484, 810], [422, 810], [422, 875], [360, 875], [360, 895], RAMP(10), HWY(R(10), R(4)), RAMP(4), [831, 700], [831, 540], [831, 452], [893, 452], [893, 330], [1000, 330], [1000, 440]]),
  race(5, 'p3', 'Ostwand', 'Fachwerkbrücke, Ostblocks, über den Fluss und die Straße 23 hoch', ['nyx', 'kenji', 'vik'],
    [[480, 1000], [480, 875], [745, 875], [890, 875], [890, 700], [831, 700], [831, 540], [1060, 540], [1060, 620], [1170, 620], [1170, 395], [1060, 395], [1060, 330], [1170, 330], [1158, 252], [1115, 240], [1060, 240], [1060, 110], [935, 10]]),
  race(5, 'p4', 'Kleeblatt-Jagd', 'Highway nach Norden, Boulevard 7, im Zickzack durch die Nordstadt, Tunnel und über den Fluss', ['dante', 'nyx', 'kenji'],
    [[1060, 600], [1060, 620], [1115, 620], [1115, 700], RAMP(5), HWY(R(5), R(1)), RAMP(1), [720, 139], [720, 275], [720, 330], [560, 330], [560, 170], [602, 170], [831, 423], [831, 540], [1000, 540]]),
  race(5, 'p5', 'Innenstadt-Grand-Prix', 'Zwei große Runden: Plateau, beide Flussbrücken, Südstadt und Gassen', ['kenji', 'nyx', 'dante'],
    [[400, 345, P], [298, 345, P], [298, 610], [390, 610], [390, 655], [560, 655], [560, 380], [484, 380, P], [484, 345, P], [405, 345, P]], { laps: 2 }),
  race(5, 'p6', 'Stadt-Marathon', 'Hafen, Galerie, Südstadt, Kleeblatt 26, Highway, Kleeblatt 8 und durch den Tunnel ins Ziel', ['nyx', 'kenji', 'suki'],
    [[161, 290], [161, 370], [228, 370], [228, 428], [515, 437], [560, 445], [560, 655], [642, 700], [642, 1100], RAMP(7), HWY(R(7), R(4)), RAMP(4), [831, 700], [831, 423], [602, 170], [560, 170], [560, 64]]),
];
