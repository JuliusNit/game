// Garagen-Arten (Julius, 2026-12-20): jede Garage sieht innen aus wie ihr Gebäude in der Welt.
// haeuser.js baut die Gebäude und legt für jede kaufbare Garage einen Raum an (Maße in Raum-Koordinaten):
//   x quer zur Torwand (von innen zur Torwand geschaut nach rechts), z vom Tor ins Gebäude, y über dem Boden.
//   Der Arbeitsplatz (Hebebühne) steht bei x = 0, z = CAR_Z, das Tor dazu in der Torwand bei z = Z0.
// Stellplatz 0 ist immer der Arbeitsplatz. Weitere Stellplätze kauft man in der Garage und baut sie aus.

export const CAR_Z = 0.3;            // Mitte Radstand des Autos auf der Bühne
export const WALL_GAP = 3.6;         // Torwand (innen) bis Automitte

export const GAR_TYPES = {
  start: { name: 'Startgarage', price: 0 },
  haus: { name: 'Haus mit Garage', price: 180000 },   // Preise wie beim Immobilienmakler
  hof: { name: 'Hof-Garage', price: 260000 },
  halle: { name: 'Modernes Lagerhaus', price: 950000 },
  lager: { name: 'Alte Lagerhalle', price: 420000 },
};

// Stellplatz i (ab 1) freischalten, Ausbau-Stufen eines Stellplatzes
export const slotPrice = (i) => 1500 + 1500 * i;
export const SLOT_LEVELS = [
  { name: 'Stellplatz', desc: 'Leerer Platz, nur Beton' },
  { name: 'Ausgebaut', desc: 'Markierung, Radstopper, Wandlampe', price: 1800 },
  { name: 'Hebebühne', desc: 'Eigene Hebebühne für das Auto', price: 6500 },
];

// Gebäude-Rahmen → Raum-Koordinaten. o: Ecke der Front, t: entlang der Front, n: nach innen (Front bei w = 0),
// liftU: Mitte des Arbeitsplatz-Tors, wIn: Innenseite der Frontwand. Liefert Umrechnung (u, w) → (x, z).
export function garFrame(o, t, n, liftU, wIn) {
  const sg = t[0] * n[1] - t[1] * n[0] >= 0 ? 1 : -1;   // Raum-x = sg · (u − liftU)
  const wc = wIn + WALL_GAP;
  const cx = o[0] + t[0] * liftU + n[0] * wc, cz = o[1] + t[1] * liftU + n[1] * wc;
  return { sg, cx, cz, nx: n[0], nz: n[1], X: (u) => sg * (u - liftU), Z: (w) => w - wc + CAR_Z };
}
// Tor mit dem größten Raum-x (ganz rechts von innen): rechts davon nur die Endwand, die Kamera-Ansichten liegen auf +x
export function pickLiftDoor(t, n, centers) {
  const sg = t[0] * n[1] - t[1] * n[0] >= 0 ? 1 : -1;
  let best = 0; centers.forEach((c, i) => { if (sg * c > sg * centers[best]) best = i; });
  return best;
}
