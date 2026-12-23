// Strecken-Pool für Straßenrennen (grün) und Drift-Strecken (lila).
// Auf der Karte stehen immer nur 3 Angebote; wer eins zu Ende fährt, bekommt 3 neue (siehe StreetRaces.reroll).
// Strecken sind Wegpunkte [x, z, y?] (y = 23 für Punkte auf dem Stelzen-Highway); die Navi verbindet sie
// über das Straßennetz. Länge bestimmt Klasse (kurz/mittel/lang) und Geld.
import { resampleOpen } from './driftcourse.js';

const HW = 23;   // Highway-Fahrbahn (geo.js HWY)
// Highway-Stück von (x0, z0) nach (x1, z1) auf der Richtungsfahrbahn (rechts), genau nach der Highway-Linie;
// die Navi kommt die Rampe am Hafen nicht hoch und hält auf dem Highway keine Fahrbahn
const HWY = (x0, z0, x1, z1) => ({ hw: [[x0, z0], [x1, z1]] });
// Auf-/Abfahrt (world.ramps): 0 Ausf. West→Süd · 1 Ausf. Ost→Kleeblatt · 2 Auff. Südwest→West · 3 Auff. Trompete→Ost
// · 4 Ausf. Ost→Zubringer Südwest · 5 Ausf. West→Wüstenpiste
const RAMP = (i) => ({ ramp: i });

export const POOL = [
  // ---------------- Straßenrennen
  { id: 'hw-west', kind: 'street', name: 'Vom Hafen in die Wüste', desc: 'Hafenplatz, Highway-Anschluss, auf dem Highway nach Westen, Ausfahrt Wüstenpiste bis zum Driftplatz',
    wp: [[531, 402], HWY(531, 414, 140, 529), RAMP(5), [70, 340]] },
  { id: 'hw-ost', kind: 'street', name: 'Highway Ost', desc: 'Ring Süd, Zubringer Südwest, durch die Trompete auf den Highway und Vollgas nach Osten bis hinunter zum Hafenplatz',
    wp: [[205, 440], [205, 490], [248, 500], RAMP(3), HWY(316, 557, 531, 414), [531, 400], [440, 395], [372, 395]] },
  { id: 'hw-trompete', kind: 'street', name: 'Kleeblatt-Rennen', desc: 'Trompete hoch, Kleeblatt runter, Ostachse zum Hafenplatz und über die große Hafenbrücke',
    wp: [[248, 500], RAMP(3), RAMP(1), [372, 490], [420, 490], [420, 395], [205, 395]] },
  { id: 'ring', kind: 'street', name: 'Ringrunde', desc: 'Einmal um die ganze Stadt auf dem Ring',
    wp: [[205, 150], [490, 150], [490, 490], [150, 490], [150, 150], [200, 150]] },
  { id: 'hafenbrücke', kind: 'street', name: 'Hafenbrücke', desc: 'Den Hafenboulevard entlang über die große Brücke und durch den Hafenplatz-Kreisel',
    wp: [[110, 395], [300, 395], [420, 395], [600, 395]] },
  { id: 'bahnhof', kind: 'street', name: 'Bahnhof-Express', desc: 'Vom Bahnhof die Westachse hinunter, über den Sternplatz bis zum Ring Süd',
    wp: [[205, 90], [205, 490]] },
  { id: 'brückenallee', kind: 'street', name: 'Brücken-Sprint', desc: 'Kurz und schnell: die Brückenallee quer über den Fluss',
    wp: [[150, 230], [490, 230]] },
  { id: 'dragclub', kind: 'street', name: 'Drag-Club-Abfahrt', desc: 'Vom Drag Club runter in die Stadt, Ring Ost und ins Ostviertel',
    wp: [[460, 102], [460, 190], [490, 230], [490, 395], [576, 395], [576, 480]] },
  { id: 'nordschleife', kind: 'street', name: 'Nordschleife', desc: 'Vom Bahnhof über den Ring Nord hoch zum Drag Club',
    wp: [[205, 90], [205, 150], [460, 150], [460, 102]] },
  { id: 'brückenduell', kind: 'street', name: 'Brückenduell', desc: 'Über beide Brücken: Brückenallee, Ostufer, Hafenboulevard, Westufer',
    wp: [[150, 230], [330, 230], [330, 300], [330, 390], [270, 395], [270, 300], [270, 240], [205, 230], [205, 190]] },
  { id: 'westviertel', kind: 'street', name: 'Westviertel-Hatz', desc: 'Enge Ecken im Westen: Gassen, Sternplatz, Diagonale',
    wp: [[150, 440], [248, 440], [248, 345], [205, 345], [205, 300], [166, 343], [150, 345], [150, 265], [205, 265]] },
  { id: 'marathon', kind: 'street', name: 'Stadt-Marathon', desc: 'Die große Tour: Highway, Wüstenpiste, Driftplatz, Sternplatz, Brückenallee, Ostachse bis zum Hafen',
    wp: [[531, 402], HWY(531, 414, 140, 529), RAMP(5), [70, 340], [96, 300], [205, 300], [260, 230], [420, 230], [420, 380]] },
  { id: 'highway-runde', kind: 'street', name: 'Große Highway-Runde', desc: 'Hafen, Highway West, Wüstenpiste, Driftplatz, Sternplatz, Westachse, Trompete, Highway Ost zurück zum Hafen',
    wp: [[531, 402], HWY(531, 414, 140, 529), RAMP(5), [70, 340], [96, 300], [205, 300], [205, 490], [248, 500], RAMP(3), HWY(316, 557, 531, 414), [531, 400], [576, 395]] },
  { id: 'brunnen-wüste', kind: 'street', name: 'Brunnen bis Wüste', desc: 'Vom Brunnenkreisel durchs Ostviertel zum Hafen, auf den Highway und die Wüstenpiste hoch bis zum Driftplatz',
    wp: [[460, 300], [460, 395], [531, 395], HWY(531, 414, 140, 529), RAMP(5), [70, 340], [96, 300]] },
  { id: 'ost-west', kind: 'street', name: 'Quer durch', desc: 'Vom Drag Club über den Ring, die Brückenallee über den Fluss, Westachse, Diagonale bis zum Baumarkt',
    wp: [[460, 102], [460, 150], [490, 180], [490, 230], [205, 230], [205, 300], [166, 343], [150, 345], [150, 395], [110, 395]] },
  { id: 'ostachse', kind: 'street', name: 'Ostachse runter', desc: 'Vom Ring Nord die Ostachse hinunter über den Hafenplatz bis zum Ring Süd',
    wp: [[420, 150], [420, 490]] },
  { id: 'hafen-süd', kind: 'street', name: 'Hafen–Süd', desc: 'Vom Hafenplatz den Highway rauf und an der Kleeblatt-Ausfahrt wieder runter in die Stadt',
    wp: [[440, 395], [531, 400], HWY(531, 414, 488, 516), RAMP(0), [372, 500], [300, 490]] },

  // ---------------- Drift-Strecken auf der Straße
  { id: 'd-kleeblatt', kind: 'drift', name: 'Doppelschleife', desc: 'Trompete hoch, Highway, Kleeblatt-Schleife runter – zwei 270°-Kurven',
    wp: [[248, 500], RAMP(3), RAMP(1), [372, 500]] },
  { id: 'd-piste', kind: 'drift', name: 'Wüstenpiste', desc: 'Vom Highway runter in die Serpentinen der Wüstenpiste bis zum Driftplatz',
    wp: [HWY(300, 551, 140, 529), RAMP(5), [70, 340]] },
  { id: 'd-ufer', kind: 'drift', name: 'Uferkurven', desc: 'Das geschwungene Westufer am Hafenbecken runter, über die Brücke, das Ostufer hoch',
    wp: [[275, 160], [270, 390], [330, 395], [330, 160]] },
  { id: 'd-ringecken', kind: 'drift', name: 'Ringecken', desc: 'Zwei weite Ecken des Rings: Nordost und Südost',
    wp: [[300, 150], [490, 150], [490, 490], [330, 490]] },
  { id: 'd-abfahrt', kind: 'drift', name: 'Highway-Abfahrt', desc: 'Den Highway-Anschluss hoch, Bogen nach Westen, Ausfahrt Süd und rein in die Stadt',
    wp: [[531, 402], HWY(531, 414, 488, 516), RAMP(0), [372, 500], [300, 490]] },
  { id: 'd-diagonale', kind: 'drift', name: 'Diagonale', desc: 'Ring-Kurve, Diagonale, halb um den Sternplatz und die Diagonale Nord hoch',
    wp: [[150, 380], [150, 345], [205, 300], [260, 230], [420, 230], [460, 275]] },
  { id: 'd-zickzack', kind: 'drift', name: 'Ecken-Slalom', desc: 'Lauter 90°-Ecken im Ostviertel, dazwischen der Brunnenkreisel',
    wp: [[372, 190], [460, 190], [460, 275], [372, 275], [372, 335], [460, 335], [460, 440], [372, 440]] },
  { id: 'd-ring', kind: 'drift', name: 'Ring-Drift', desc: 'Einmal um die Stadt: vier weite Ring-Ecken, dazwischen lange Geraden zum Anlauf nehmen',
    wp: [[205, 150], [490, 150], [490, 490], [150, 490], [150, 150], [200, 150]] },
  { id: 'd-südschleifen', kind: 'drift', name: 'Südschleifen', desc: 'Trompete, Kleeblatt, dann Ring-Ecke Südost und den Hafenboulevard mit Kreisel bis zur Brücke',
    wp: [[248, 500], RAMP(3), RAMP(1), [372, 490], [490, 490], [490, 395], [420, 395], [330, 395]] },
  // Kurse mit Pylonen bzw. Kreisel-Runden (driftcourse.js)
  { id: 'd-driftplatz', kind: 'drift', name: 'Driftplatz', course: 'Driftplatz', x: 104, z: 300, cx: 71, cz: 300, need: [11000, 7000, 3500], len: 440 },
  { id: 'd-sternplatz', kind: 'drift', name: 'Sternplatz-Kreisel', ring: 'Sternplatz' },
  { id: 'd-hafenplatz', kind: 'drift', name: 'Hafenplatz-Kreisel', ring: 'Hafenplatz' },
  { id: 'd-brunnen', kind: 'drift', name: 'Brunnenkreisel', ring: 'Brunnenkreisel', laps: 4 },
];

export const CLASSES = [['kurz', 0, 520], ['mittel', 520, 1000], ['lang', 1000, 1e9]];
export const lenClass = (L) => CLASSES.find((c) => L >= c[1] && L < c[2])[0];

// Wegpunkte über die Navi zu einer durchgehenden Strecke verbinden (null, wenn ein Stück nicht geht)
// laps > 1: die Runde wird mehrfach aneinandergehängt (erster und letzter Wegpunkt liegen nah beieinander)
export function buildRoute(nav, wp, world, laps = 1) {
  if (laps > 1) {
    const one = buildRoute(nav, wp, world);
    return one && Array.from({ length: laps }, () => one).flat();
  }
  const near = (pts, x, z) => { let b = 0, bd = 1e9; for (const [i, p] of pts.entries()) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  // feste Stücke (Highway, Rampen) als Punktlisten; alles andere sind Navi-Ziele
  const piece = (w) => {
    if (w.ramp !== undefined) { const r = world.ramps[w.ramp]; return r ? r.pts.filter((_, i) => i % 2 === 0).map((p) => ({ x: p.x, z: p.z, y: p.y })) : null; }
    // Enden als [x, z] oder { ramp: i } (Anschlusspunkt dieser Rampe am Highway, neue Welt)
    const end = (e) => (Array.isArray(e) ? e : world.ramps[e.ramp]?.hw);
    const e0 = end(w.hw[0]), e1 = end(w.hw[1]);
    if (!e0 || !e1) return null;
    const H = world.hwPath.pts, i0 = near(H, ...e0), i1 = near(H, ...e1), d = i1 >= i0 ? 1 : -1, o = [];
    // +s: rechte Fahrbahnhälfte = +n; −s = −n (alte Welt: +s nach Westen). Mitte der Richtungsfahrbahn
    const lat = world.hwLanes ? (world.hwLanes[0] + world.hwLanes[1]) / 2 : 4;
    for (let i = i0; d > 0 ? i <= i1 : i >= i1; i += 2 * d) { const p = H[i]; o.push({ x: p.x + p.nx * lat * d, z: p.z + p.nz * lat * d, y: p.y }); }
    return o;
  };
  let out = [];
  for (const w of wp) {
    if (Array.isArray(w)) {
      if (!out.length) { out = [{ x: w[0], z: w[1], y: w[2] ?? 14 }]; continue; }
      const a = out[out.length - 1], r = nav.route(a.x, a.z, w[0], w[1], a.y ?? 14, w[2] ?? 14);
      if (!r || r.length < 2) return null;
      out = out.concat(r.slice(1));
    } else {
      let P = piece(w);
      if (!P || P.length < 2) return null;
      const a = out[out.length - 1];
      // schließt nahtlos an (z. B. Auffahrt geht in Ausfahrt über): erst ab dem Punkt neben dem bisherigen Ende
      if (a) { const k = near(P, a.x, a.z); if (k > 0 && Math.hypot(P[k].x - a.x, P[k].z - a.z) < 6 && Math.abs(P[k].y - (a.y ?? 14)) < 1.5) P = P.slice(k + 1); }
      if (a && Math.hypot(a.x - P[0].x, a.z - P[0].z) > 6) {
        const r = nav.route(a.x, a.z, P[0].x, P[0].z, a.y ?? 14, P[0].y);
        if (!r || r.length < 2) return null;
        out = out.concat(r.slice(1, -1));
      }
      out = out.concat(P);
    }
  }
  // Kehren (Navi fährt über einen Wegpunkt hinaus und wieder zurück) herausschneiden:
  // an der Kehre das weiteste Punktpaar davor/danach suchen, das nah beieinander liegt, und das Stück dazwischen entfernen
  const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) + (Math.abs((p.y ?? 14) - (q.y ?? 14)) > 1.5 ? 99 : 0);
  for (let pass = 0; pass < 30; pass++) {
    let cut = false;
    for (let i = 3; i < out.length - 3 && !cut; i++) {
      const a = out[i - 3], b = out[i], c = out[i + 3];
      const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z;
      if (ux * vx + uz * vz >= -0.5 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) continue;
      let best = null;
      for (let p = i - 1; p >= Math.max(0, i - 45); p--) for (let q = i + 1; q <= Math.min(out.length - 1, i + 45); q++) {
        if (dist(out[p], out[q]) < 5 && (!best || q - p > best[1] - best[0])) best = [p, q];
      }
      if (best) { out.splice(best[0] + 1, best[1] - best[0] - 1); cut = true; }
    }
    if (!cut) break;
  }
  return out;
}

// Zeitlimit einer Straßen-Drift-Strecke (Sekunden) und Medaillen-Grenzen: Punkte je Meter plus der Zeitbonus,
// den man schon ohne Driften mit ~16 m/s bekäme (sonst gäbe es Bronze fürs bloße Durchfahren)
export const tourLimit = (len) => Math.round(len / 11 + 12);
export const tourNeed = (len, timeBonus) => [7, 4.2, 2].map((f) => Math.round((len * f + Math.max(0, tourLimit(len) - len / 16) * timeBonus) / 100) * 100);

export function routeLen(r) { let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); return L; }

// Drift-Strecke auf der Straße: offene Strecke im 1-m-Raster mit Toren etwa alle 45 m (letztes = Ziel)
export function buildTour(route, world) {
  const pts = resampleOpen(route);
  const n = pts.length;
  for (const [i, p] of pts.entries()) {
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(n - 1, i + 2)];
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    p.tx = (b.x - a.x) / L; p.tz = (b.z - a.z) / L; p.s = i;
    p.y = world.topAt(p.x, p.z, (p.y ?? 14) + 0.5);
  }
  const nG = Math.max(3, Math.round(n / 45)), gates = [];
  for (let k = 1; k <= nG; k++) gates.push({ i: k === nG ? n - 5 : Math.round(k * (n - 5) / nG), k, last: k === nG });
  return { route: pts, n, w: 4, laps: 1, open: true, limit: tourLimit(n), gates, cones: [] };
}
