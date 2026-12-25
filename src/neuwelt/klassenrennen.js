// Straßenrennen der neuen Welt, sechs je Leistungsklasse (ci 0 = D … 5 = S+, klassen.js), dazu unten Rundenrennen.
// Lange Rennen laufen vor allem über vierspurige Straßen (Julius, 2026-12-25); klassen.mjs misst den Anteil (breit).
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
// Gemessen mit scripts/strecken/messen-feld.mjs: unter 700 m 4, unter 1000 m 6, unter 1400 m 8, unter 1800 m 10, sonst 12; ab 65° Kurve je 100 m zwei weniger.
// Rundenrennen (Julius, 2026-12-25: 4 bis 8) nach der Länge einer Runde: unter 400 m 4, unter 800 m 6, sonst 8
export const TEILNEHMER = {
  d1: 6, d2: 4, d3: 4, d4: 6, d5: 4, d6: 4,
  c1: 8, c2: 6, c3: 4, c4: 6, c5: 4, c6: 4,
  b1: 10, b2: 8, b3: 6, b4: 8, b5: 8, b6: 4,
  a1: 12, a2: 8, a3: 8, a4: 8, a5: 8, a6: 10,
  s1: 10, s2: 10, s3: 12, s4: 12, s5: 12, s6: 10,
  p1: 12, p2: 12, p3: 12, p4: 12, p5: 8, p6: 12,
  dr1: 4, dr2: 6, cr1: 6, cr2: 6, br1: 6, br2: 8, ar1: 8, ar2: 8, sr1: 8, sr2: 8, pr1: 8, pr2: 8,
};

export const KLASSENRENNEN = [
  // ---------------- D: kurz und eckig, viele Gassen
  race(0, 'd1', 'Südstadt-Karree', 'Zwei Runden um die Häuserblocks der Südstadt', ['ben', 'mira'],
    [[298, 655], [298, 610], [390, 610], [390, 700], [344, 700], [344, 760], [298, 760], [298, 660]], { laps: 2 }),
  race(0, 'd2', 'Gassen-Zickzack', 'Durch die engen Gassen im Nordwesten, Ecke an Ecke', ['yuki', 'ben', 'lars'],
    [[235, 20], [235, 75], [298, 75], [298, 220], [235, 220], [235, 268], [390, 268], [390, 330]]),
  race(0, 'd3', 'Plateau-Haken', 'Hoch auf die erhöhte Stadt, über das Galeriedach und durch die Gasse zurück', ['nina', 'mira', 'emre'],
    [[330, 268], [390, 268], [390, 345, P], [298, 345, P], [298, 423, P], [390, 423, P], [390, 268], [298, 268], [298, 235]]),
  race(0, 'd4', 'Nordgassen', 'Vom Boulevard 17 im Zickzack bis in die Gasse 5', ['lars', 'yuki'],
    [[500, 64], [640, 64], [640, 240], [560, 240], [560, 330], [680, 330], [680, 400], [600, 400]]),
  race(0, 'd5', 'Westkarree', 'Küstengasse, Boulevard 6 und die Höfe rund um die Allee 9', ['emre', 'nina'],
    [[228, 740], [228, 790], [142, 790], [133, 850], [228, 850], [360, 850], [360, 875], [422, 875], [422, 810], [390, 810], [390, 700], [344, 700], [344, 640]]),
  race(0, 'd6', 'Oststadt-Gassen', 'Gassen und kurze Ecken im Osten', ['mira', 'lars', 'ben'],
    [[1000, 345], [1000, 440], [1060, 450], [1060, 395], [1115, 395], [1115, 300], [1115, 246], [1158, 252], [1170, 320]]),

  // ---------------- C
  race(1, 'c1', 'Tunnelblitz', 'Um den Block, rein in den Tunnel der Allee 16, am anderen Ende über den Fluss und durch die Gasse', ['kaya', 'yuki', 'jonas'],
    [[660, 240], [640, 240], [640, 64], [560, 64], [560, 170], [602, 170], [831, 423], [831, 458], [866, 459], [905, 502], [905, 540], [1060, 540], [1060, 600]]),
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
  race(3, 'a1', 'Zwei Tunnel', 'Galerie 31, Nordstadt, Tunnel Allee 16, dann breit über Allee 10 und Boulevard 8 bis in den Osten', ['vik', 'rico', 'ilka'],
    [[228, 640], [228, 428], [515, 437], [560, 440], [560, 170], [602, 170], [831, 423], [831, 700], [1170, 700], [1170, 850]]),
  race(3, 'a2', 'Kleeblatt-Haken', 'Boulevard 19 hoch, unter dem Kleeblatt 8 durch und im Haken über die Alleen im Südosten', ['jade', 'kaya', 'vik'],
    [[642, 1060], [642, 700], [890, 700], [890, 990], [1060, 980], [1060, 875], [1170, 875], [1170, 730]]),
  race(3, 'a3', 'Fachwerk-Hatz', 'Boulevard 19, Straße 28, Fachwerkbrücke und durch die Südstadt hoch', ['ilka', 'jade'],
    [[642, 900], [642, 1100], [745, 1100], [745, 875], [560, 875], [560, 760], [390, 760], [390, 610], [470, 610]]),
  race(3, 'a4', 'Altstadt-Labyrinth', 'Gassen, Plateau, Kreisel, Diagonale – kaum eine Gerade', ['rico', 'vik', 'jade'],
    [[235, 20], [235, 220], [298, 220], [298, 345, P], [390, 345, P], [390, 268], [484, 268], [484, 170], [560, 170], [560, 64], [484, 64], [484, 75], [390, 75], [390, 200]]),
  race(3, 'a5', 'Ostrunde', 'Zwei Runden: Straße 22, Boulevard 8, Allee 10 und Straße am Arm', ['jade', 'ilka', 'zoe'],
    [[900, 540], [1060, 540], [1060, 620], [1115, 620], [1115, 700], [890, 700], [831, 700], [831, 540], [895, 540]], { laps: 2 }),
  race(3, 'a6', 'Drei Brücken', 'Straße 11, Boulevard 5 und Allee 10: dreimal vierspurig über den Fluss', ['vik', 'jonas', 'rico'],
    [[298, 680], [298, 520, 20], [298, 420, P], [298, 268], [460, 268], [484, 300, P], [484, 520, 20], [484, 640], [642, 700], [831, 700], [831, 445]]),

  // ---------------- S
  race(4, 's1', 'Trompete und Blocks', 'Boulevard 6, Trompete 6 hoch, Kleeblatt-Schleife runter und über die Boulevards an den Fluss', ['dante', 'vik', 'jade'],
    [[228, 740], [228, 850], [360, 850], [360, 895], RAMP(10), HWY(R(10), R(6)), RAMP(6), [642, 820], [642, 700], [831, 700], [831, 540], [1050, 535]]),
  race(4, 's2', 'Highway ins Loch', 'Kleeblatt 26 hoch, Highway, Kleeblatt 8 runter, rückwärts durch den Tunnel und den Boulevard 17 hoch', ['suki', 'rico', 'dante'],
    [[642, 1100], RAMP(7), HWY(R(7), R(4)), RAMP(4), [831, 700], [831, 423], [602, 170], [484, 170], [484, 40]]),
  race(4, 's3', 'Nordrampe', 'Allee 37, Kleeblatt-Schleife, Highway, Trompete 7 runter und über Boulevard 7 quer durch den Norden', ['vik', 'suki', 'ilka'],
    [[1170, 860], [1170, 730], RAMP(5), HWY(R(5), R(1)), RAMP(1), [720, 139], [505, 257], [460, 268], [298, 268], [298, 60]]),
  race(4, 's4', 'Quer durch alles', 'Von der Küste über die Boulevards, am Südufer entlang und hoch in den Nordosten', ['jade', 'dante', 'suki'],
    [[110, 973], [228, 973], [228, 715], [484, 700], [642, 700], [831, 700], [831, 540], [1170, 530], [1170, 330], [1010, 330]]),
  race(4, 's5', 'Doppeltunnel', 'Tunnel Allee 16 runter, am Südufer zurück, Galerie 31 und hoch aufs Plateau', ['suki', 'jade', 'vik'],
    [[484, 40], [484, 170], [602, 170], [831, 423], [831, 540], [560, 531], [560, 440], [515, 437], [228, 428], [228, 370], [161, 370], [161, 268], [298, 268], [298, 420, P], [465, 420, P]]),
  race(4, 's6', 'Küste und Alleen', 'Die Küstenstraße runter, dann im Zickzack über die Alleen bis zum Boulevard 19', ['dante', 'suki', 'rico'],
    [[228, 560], [228, 625], [157, 717], [129, 859], [97, 973], [360, 973], [360, 850], [228, 850], [228, 810], [484, 810], [484, 715], [642, 700], [642, 860]]),

  // ---------------- S+
  race(5, 'p1', 'Alles unter der Erde', 'Straße 11, Galerie 31, Tunnel Allee 16, unter dem Kleeblatt durch bis in die Alleen im Südosten', ['nyx', 'dante', 'suki'],
    [[298, 60], [298, 268], [161, 268], [161, 370], [228, 370], [228, 428], [515, 437], [560, 440], [560, 170], [602, 170], [831, 423], [831, 700], [1170, 700], [1170, 875], [1060, 875], [1060, 965]]),
  race(5, 'p2', 'Zwei Schleifen', 'Boulevard 6, Trompete 6 hoch, Highway, Kleeblatt 8 runter, am Südufer nach Osten und die Straße 23 hoch', ['kenji', 'suki', 'jade'],
    [[228, 1050], [228, 850], [360, 850], [360, 895], RAMP(10), HWY(R(10), R(4)), RAMP(4), [831, 700], [831, 540], [1170, 530], [1170, 330], [1010, 330]]),
  race(5, 'p3', 'Ostwand', 'Vom Norden über Plateau und Boulevards in den Osten und einmal durch alle neuen Alleen', ['nyx', 'kenji', 'vik'],
    [[298, 200], [298, 420, P], [298, 520, 20], [298, 690], [484, 700], [642, 700], [831, 700], [831, 540], [1170, 530], [1170, 690], [1170, 875], [1060, 875], [1060, 980], [890, 990], [890, 1085]]),
  race(5, 'p4', 'Kleeblatt-Jagd', 'Alleen im Südosten, Highway nach Norden, Boulevard 7 und mit Vollgas durch den Tunnel über den Fluss', ['dante', 'nyx', 'kenji'],
    [[1060, 965], [1060, 875], [1170, 875], [1170, 730], RAMP(5), HWY(R(5), R(1)), RAMP(1), [720, 139], [505, 257], [484, 170], [602, 170], [831, 423], [831, 660]]),
  race(5, 'p5', 'Innenstadt-Grand-Prix', 'Zwei große Runden: Plateau, beide Flussbrücken, Südstadt und Gassen', ['kenji', 'nyx', 'dante'],
    [[400, 345, P], [298, 345, P], [298, 610], [390, 610], [390, 655], [560, 655], [560, 380], [484, 380, P], [484, 345, P], [405, 345, P]], { laps: 2 }),
  race(5, 'p6', 'Stadt-Marathon', 'Straße 11 über das Plateau, die Boulevards runter, Highway, Kleeblatt 8 und durch den Tunnel ins Ziel', ['nyx', 'kenji', 'suki'],
    [[298, 60], [298, 420, P], [298, 520, 20], [298, 690], [484, 700], [642, 700], [642, 1100], RAMP(7), HWY(R(7), R(4)), RAMP(4), [831, 700], [831, 423], [602, 170], [484, 170], [484, 40]]),

  // ---------------- Rundenrennen (Julius, 2026-12-25): zwei je Klasse, 2 bis 4 Runden je nach Länge, 4 bis 8 Autos, fast nur vierspurig
  race(0, 'dr1', 'Alleen-Karree', 'Vier schnelle Runden um den kleinen Block an der Küste', ['mira', 'ben'],
    [[228, 1030], [228, 980], [160, 973], [160, 1095], [222, 1100], [228, 1036]], { laps: 4 }),
  race(0, 'dr2', 'Trompeten-Runde', 'Vier Ecken um den Wohnblock an der Trompete 6', ['lars', 'nina'],
    [[300, 850], [360, 850], [360, 973], [228, 973], [228, 850], [295, 850]], { laps: 3 }),
  race(1, 'cr1', 'Plateau-Runde', 'Hoch aufs Plateau, über das Galeriedach und durch den Kreisel 7/5 zurück', ['zoe', 'kaya'],
    [[380, 268], [298, 268], [298, 420, P], [484, 420, P], [484, 300, P], [460, 268], [385, 268]], { laps: 3 }),
  race(1, 'cr2', 'Südost-Ring', 'Um die neuen Blocks zwischen Allee 35 und Allee 22', ['jonas', 'tarek'],
    [[995, 980], [1060, 980], [1060, 875], [890, 875], [890, 990], [990, 980]], { laps: 3 }),
  race(2, 'br1', 'Doppelkreisel', 'Boulevard 12 und Allee 9, an jedem Ende ein großer Kreisel', ['ilka', 'rico'],
    [[350, 700], [470, 700], [484, 715], [484, 810], [228, 810], [228, 715], [345, 700]], { laps: 3 }),
  race(2, 'br2', 'Nordstadt-Runde', 'Boulevard 7, Straße 13 und die Allee am Tunnel, mit dem Kreisel 7/5 mittendrin', ['kaya', 'zoe'],
    [[640, 330], [560, 330], [560, 170], [484, 170], [484, 245], [505, 257], [720, 139], [720, 330], [645, 330]], { laps: 2 }),
  race(3, 'ar1', 'Westacht', 'Eine Acht: um die Trompete und um den Küstenblock, die Strecke kreuzt sich selbst', ['jade', 'vik'],
    [[228, 920], [228, 850], [360, 850], [360, 973], [160, 973], [160, 1100], [228, 1100], [228, 926]], { laps: 3 }),
  race(3, 'ar2', 'Uferrunde', 'Uferstraße Süd, Allee 10 und Boulevard 8 mit dem Kreisel 4/19', ['vik', 'ilka'],
    [[620, 522], [831, 540], [831, 700], [642, 700], [560, 700], [560, 531], [614, 522]], { laps: 3 }),
  race(4, 'sr1', 'Zwei Brücken', 'Straße 11 und Boulevard 5: zweimal je Runde über Fluss und Plateau', ['dante', 'suki'],
    [[298, 350, P], [298, 520, 20], [298, 690], [484, 700], [484, 640], [484, 520, 20], [484, 300, P], [460, 268], [298, 268], [298, 344, P]], { laps: 2 }),
  race(4, 'sr2', 'Ostschleife', 'Boulevard 8 unter dem Kleeblatt durch, Südufer und der Kreisel 8/23', ['suki', 'vik'],
    [[900, 700], [831, 700], [831, 540], [1060, 535], [1170, 530], [1170, 690], [905, 700]], { laps: 3 }),
  race(5, 'pr1', 'Große Tunnelrunde', 'Tunnel Allee 16, Allee 10, Boulevards und über Boulevard 5 zurück: alles vierspurig', ['nyx', 'kenji'],
    [[831, 600], [831, 690], [642, 700], [484, 700], [484, 640], [484, 520, 20], [484, 300, P], [484, 240], [484, 170], [602, 170], [831, 423], [831, 594]], { laps: 2 }),
  race(5, 'pr2', 'Alleen-Grand-Prix', 'Südufer, Kreisel 8/23 und durch alle neuen Alleen im Südosten', ['kenji', 'dante'],
    [[1000, 535], [1170, 530], [1170, 690], [1170, 875], [1060, 875], [1060, 980], [890, 990], [890, 875], [890, 700], [831, 700], [831, 540], [994, 535]], { laps: 2 }),
];
