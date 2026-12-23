// Strecken-Pool der neuen Welt (1280 m, layout.js): Straßenrennen (grün) und Drift-Strecken (lila).
// Gleiches Format wie racepool.js der alten Welt: Wegpunkte [x, z, y?], die die Navi über das Straßennetz verbindet,
// dazu feste Stücke auf dem Highway (HWY) und über die Rampen der Trompeten/Kleeblätter (RAMP).
// Auf der Karte stehen immer nur 3 Angebote (StreetRaces.pickOffers).
//
// Rampen (world.ramps, Reihenfolge aus welt.js): Highway-Richtung „Nord/Ost“ (Trompete 6 → Kleeblatt 26 →
// Kleeblatt 8 → Trompete 7) hat Auf- und Abfahrten an jedem Knoten, die Gegenrichtung nur am Kleeblatt 8:
//  0 Trompete 7 auf (Richtung Norden, Kartenrand)  · 1 Trompete 7 ab → Boulevard 7
//  2 Kleeblatt 8 auf (Richtung Süden)               · 3 Kleeblatt 8 ab (aus Norden)
//  4 Kleeblatt 8 ab (aus Süden) → Boulevard 8 West  · 5 Kleeblatt 8 auf (Richtung Norden) ← Boulevard 8 Ost
//  6 Kleeblatt 26 ab → Boulevard 19 Nord            · 7 Kleeblatt 26 auf ← Boulevard 19 Süd
//  8 Kleeblatt 26 auf ← Boulevard 19 Nord           · 9 Trompete 6 ab (aus Südwesten) → Boulevard 6
// 10 Trompete 6 auf ← Boulevard 6
import { KLASSENRENNEN } from './klassenrennen.js';
const HWY = (a, b) => ({ hw: [a, b] });   // Highway-Stück, Enden [x, z] oder R(i) = Anschluss der Rampe i
const R = (i) => ({ ramp: i });
const RAMP = (i) => ({ ramp: i });

// Pylonen-Parcours in den Containergassen des Hafens (Containerinseln: hafen.js STACKS, je 12,2 × 7,9 m;
// Gassen quer 11–12 m, längs 10 m). Ecken sind abgerundet, damit die Spline nicht in die Container ausbeult.
function rounded(P, r = 5) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length];
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ua = [(b[0] - a[0]) / la, (b[1] - a[1]) / la], uc = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const p = [b[0] - ua[0] * r, b[1] - ua[1] * r], q = [b[0] + uc[0] * r, b[1] + uc[1] * r];
    out.push(p, [(p[0] + q[0] + b[0]) / 3, (p[1] + q[1] + b[1]) / 3], q);
  }
  return out;
}
// Medaillen (POOL unten): Zeitbonus fürs bloße Durchfahren (~35 s, also ~75 s × 60) liegt unter Bronze
export const HAFEN_COURSE = {
  w: 3.5, laps: 2, limit: 110, gateEvery: 24,
  // Ostseite hoch, durch die Gassen nach Westen (Haken um die mittlere Inselreihe), Westseite runter, Südgasse zurück
  pts: rounded([[214, 604], [214, 553.6], [190.4, 553.6], [190.4, 573], [168.2, 573], [168.2, 553.6], [144.5, 553.6], [144.5, 610], [205, 610]]),
  pivots: [],
  bounds: { x0: 136, z0: 536, x1: 220, z1: 616 },
};

export const POOL = [
  // Straßenrennen: sechs je Leistungsklasse, durch Häuserblocks und Tunnel (klassenrennen.js)
  ...KLASSENRENNEN,

  // ---------------- Drag-Rennen auf gerader Straße (dragrace.js, oranges Ampel-Symbol): Start a (Straßenmitte),
  // Richtung dir, Länge len (Viertelmeile 402 m, Achtelmeile 201 m); dahinter muss die Straße zum Bremsen gerade und
  // frei weitergehen (StreetRaces.prepDrag prüft 230 bzw. 170 m)
  { id: 'n-drag-20', kind: 'drag', name: 'Viertelmeile Süd', desc: 'Straße 20 schnurgerade nach Osten', a: [125, 1100], dir: [1, 0], len: 402 },
  { id: 'n-drag-21', kind: 'drag', name: 'Fachwerk-Drag', desc: 'Straße 21 über die Fachwerkbrücke', a: [380, 875], dir: [1, 0], len: 402 },
  { id: 'n-drag-25', kind: 'drag', name: 'Achtelmeile Mitte', desc: 'Straße 25 quer durch die Südstadt', a: [305, 610], dir: [1, 0], len: 201 },
  { id: 'n-drag-13', kind: 'drag', name: 'Brücken-Drag', desc: 'Straße 13 nach Süden, Ziel auf der Flussbrücke', a: [720, 290], dir: [0, 1], len: 201 },
  { id: 'n-drag-8', kind: 'drag', name: 'Kleeblatt-Achtel', desc: 'Boulevard 8 unter dem Kleeblatt 8 durch', a: [760, 700], dir: [1, 0], len: 201 },
  { id: 'n-drag-19', kind: 'drag', name: 'Highway-Unterführung', desc: 'Boulevard 19 nach Süden unter dem Highway durch', a: [642, 745], dir: [0, 1], len: 201 },
  { id: 'n-drag-760', kind: 'drag', name: 'Achtelmeile West', desc: 'Die lange Gerade zwischen Hafenstraße und Boulevard 19', a: [250, 760], dir: [1, 0], len: 201 },

  // ---------------- Drift-Strecken auf der Straße
  { id: 'n-d-trompete', kind: 'drift', name: 'Trompete 6', desc: 'Die Schleife der Trompete 6 hoch, kurz Highway und am Kleeblatt 26 wieder runter',
    wp: [[360, 895], RAMP(10), HWY(R(10), R(6)), RAMP(6), [642, 820]] },
  { id: 'n-d-klee26', kind: 'drift', name: 'Kleeblatt 26', desc: 'Kleeblatt-Schleife hoch, Highway bis Kleeblatt 8 und dessen Schleife runter',
    wp: [[642, 800], RAMP(8), HWY(R(8), R(4)), RAMP(4), [850, 700]] },
  { id: 'n-d-klee8', kind: 'drift', name: 'Kleeblatt bis Trompete', desc: 'Kleeblatt 8 hoch, Highway nach Norden, Trompete 7 runter',
    wp: [[1130, 700], RAMP(5), HWY(R(5), R(1)), RAMP(1), [760, 115]] },
  { id: 'n-d-tunnel', kind: 'drift', name: 'Tunnelkurve', desc: 'Rein in den Tunnel der Allee 16, die Kurve unter der Erde und weiter nach Südosten',
    wp: [[484, 120], [484, 170], [602, 170], [720, 300]] },
  { id: 'n-d-bogen', kind: 'drift', name: 'Bogen Ost', desc: 'Der weite Bogen zwischen Straße 13 und Highway',
    wp: [[722, 195], [880, 270], [880, 330], [790, 330]] },
  { id: 'n-d-küste', kind: 'drift', name: 'Küstenkurven', desc: 'Die lang gezogenen Kurven der Küstenstraße bis zur Straße 20',
    wp: [[228, 600], [228, 625], [157, 717], [129, 859], [86, 998], [95, 1100], [200, 1100]] },
  { id: 'n-d-land', kind: 'drift', name: 'Feldkurve', desc: 'Straße 20 in die weite Kurve der Landstraße 33',
    wp: [[600, 1100], [766, 1100], [1000, 1100], [1262, 956]] },
  { id: 'n-d-23', kind: 'drift', name: 'Straße 23', desc: 'Vier Ecken der Straße 23 im Nordosten',
    wp: [[940, 10], [1060, 150], [1170, 280], [1170, 400]] },
  { id: 'n-d-galerie', kind: 'drift', name: 'Galerie-Drift', desc: 'Durch die Galerie 31 und die Kurve an die Uferstraße',
    wp: [[228, 395], [228, 428], [515, 437], [620, 447]] },
  // Pylonen-Parcours bzw. Kreisel-Runden (driftcourse.js)
  { id: 'n-d-hafen', kind: 'drift', name: 'Containergassen', course: 'Containergassen', def: HAFEN_COURSE, x: 214, z: 612, need: [11500, 7800, 5600], len: 564 },
  { id: 'n-d-k1', kind: 'drift', name: 'Kreisel 7/5', ring: 'Kreisel 7/5' },
  { id: 'n-d-k2', kind: 'drift', name: 'Kreisel 4/5', ring: 'Kreisel 4/5' },
  { id: 'n-d-k3', kind: 'drift', name: 'Kreisel 4/19', ring: 'Kreisel 4/19' },
  { id: 'n-d-k4', kind: 'drift', name: 'Kreisel 6/12', ring: 'Kreisel 6/12', laps: 4 },
  { id: 'n-d-k5', kind: 'drift', name: 'Kreisel 8/23', ring: 'Kreisel 8/23', laps: 4 },
  { id: 'n-d-k6', kind: 'drift', name: 'Kreisel Nordwest', ring: 'Kreisel Nordwest', laps: 5 },
];
