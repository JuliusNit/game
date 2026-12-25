// Autos aus feinen Voxeln: Karosserie wird aus Form-Profilen (Meter) erzeugt und
// in beliebiger Auflösung voxelisiert – Spielerauto 0,0625 m (16 Voxel pro Meter),
// Verkehr/Polizei 0,125 m. Mehrere Karosserien (Autohaus), Tuning ändert die Optik.
import * as THREE from 'three';
import { haubeVon } from './hauben.js';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { vehicleLightPlanes } from './effects.js';
import { prepareEngine, nitroBottleMesh, strutMesh, gearboxMesh, wishboneMesh } from './partsModel.js';
import { ENGINES } from './cars.js';
import { SUPRA, SUPRA_FORM } from './supraForm.js';
import { NSX, NSX_FORM } from './nsxForm.js';
import { RX7, RX7_FORM } from './rx7Form.js';
import { MX5, MX5_FORM } from './mx5Form.js';
import { W201, W201_FORM } from './w201Form.js';
import { P964, P964_FORM } from './p964Form.js';
import { R34, R34_FORM } from './r34Form.js';
import { E24, E24_FORM } from './e24Form.js';
import { GT500, GT500_FORM } from './gt500Form.js';
import { F150, F150_FORM } from './f150Form.js';
import { SX180, SX180_FORM } from './sx180Form.js';
import { DELTA, DELTA_FORM } from './deltaForm.js';
import { QUATTRO, QUATTRO_FORM } from './quattroForm.js';
import { C5, C5_FORM } from './c5Form.js';
import { IMPREZA, IMPREZA_FORM } from './imprezaForm.js';
import { buildWing, LACK_WINGS } from './wings.js';
import { S14, s14Cabin, s14Details, s14Grooves, s14Wing, s14Mirror } from './s14Form.js';

export const VS = 1 / 24; // Spielerautos: 24 Voxel pro Meter (Karosserie, Bodykit, Spoiler …)
export const WHEEL_R = 0.4375;
export const WHEELBASE = 2.625;

// Karosserie-Formen (Meter). cab = [Heckscheibe unten, Dach hinten, Dach vorn, Frontscheibe unten]
export const BODY = {
  kompakt: { name: 'Kompakt', L: 4.05, W: 1.72, rOH: 0.6, belt: 0.72, deck: 0.74, hoodF: 0.6, cab: [0.16, 0.42, 2.3, 3.02], roof: 1.34, rc: 0.32, head: 'round', tail: 'rect', grille: 'slats' },
  coupe: { name: 'Sport-Coupé', L: 4.35, W: 1.76, rOH: 0.78, belt: 0.64, deck: 0.66, hoodF: 0.5, cab: [0.62, 1.4, 2.42, 3.12], roof: 1.17, rc: 0.28, head: 'slim', tail: 'round', grille: 'mesh' },
  muscle: { name: 'Muscle Car', L: 4.7, W: 1.88, rOH: 0.92, belt: 0.76, deck: 0.76, hoodF: 0.74, cab: [0.9, 1.75, 2.62, 3.22], roof: 1.22, rc: 0.16, head: 'round2', tail: 'bar', grille: 'black' },
  super: { name: 'Supersportler', L: 4.5, W: 1.96, rOH: 1.08, belt: 0.6, deck: 0.74, hoodF: 0.36, cab: [1.25, 1.8, 2.45, 3.32], roof: 1.08, rc: 0.3, head: 'blade', tail: 'bar', grille: 'none', intakes: true },
  pickup: { name: 'Pickup', L: 4.9, W: 1.9, rOH: 1.1, belt: 0.98, deck: 0.98, hoodF: 0.92, cab: [1.95, 2.05, 3.05, 3.5], roof: 1.68, rc: 0.15, head: 'rect', tail: 'vert', grille: 'big', bed: [0.08, 1.92] },
  limo: { name: 'Limousine', L: 4.6, W: 1.78, rOH: 0.95, belt: 0.74, deck: 0.76, hoodF: 0.64, cab: [0.98, 1.42, 2.62, 3.28], roof: 1.34, rc: 0.3, head: 'rect', tail: 'rect', grille: 'slats', doors: 4 },
  kombi: { name: 'Kombi', L: 4.6, W: 1.78, rOH: 0.95, belt: 0.74, deck: 0.76, hoodF: 0.64, cab: [0.1, 0.28, 2.62, 3.28], roof: 1.36, rc: 0.24, head: 'rect', tail: 'vert', grille: 'slats', doors: 4 },
  van: { name: 'Transporter', L: 4.7, W: 1.86, rOH: 0.85, belt: 0.86, deck: 0.86, hoodF: 0.8, cab: [0.04, 0.12, 3.25, 3.85], roof: 1.85, rc: 0.25, head: 'rect', tail: 'vert', grille: 'slats', doors: 4 },
  // --- echte Autos (Maße nach Vorbild, Meter; Höhen ab Unterkante Karosserie) ---
  f150: F150, // nach Fotos ausgemessen, eigene Datei
  mx5: MX5, // nach Fotos ausgemessen, eigene Datei
  w201: W201, // nach Fotos ausgemessen, eigene Datei
  e24: E24, // nach Fotos ausgemessen, eigene Datei
  mustang: GT500, // nach Fotos ausgemessen, eigene Datei
  sx180: SX180, // nach Fotos ausgemessen, eigene Datei
  delta: DELTA, // nach Fotos und Zeichnung ausgemessen, eigene Datei
  quattro: QUATTRO, // nach Fotos ausgemessen, eigene Datei
  s14: S14, // nach Fotos ausgemessen, eigene Datei
  rx7: RX7, // nach Fotos ausgemessen, eigene Datei
  p964: P964, // nach Fotos ausgemessen, eigene Datei
  nsx: NSX, // nach Fotos ausgemessen, eigene Datei
  r34: R34, // nach Fotos ausgemessen, eigene Datei
  supra: SUPRA, // nach Fotos ausgemessen, eigene Datei
  c5: C5, // nach Fotos ausgemessen, eigene Datei
  impreza: IMPREZA, // nach Fotos ausgemessen, eigene Datei
};

// Bodykit-Sets (Julius 2026-12-09): ganze Sätze aus Front, Schwellern, Heck, Kotflügeln und Flügel, die sich in der
// FORM unterscheiden, nicht nur in der Breite. Front- und Heckstoßstange werden neu geformt:
//   prof   = Vorstand (m) über die Höhe t (0 = unten, 1 = Oberkante Stoßstange); Stufen im Profil = Lippen/Kanten
//   corner = Ecken von oben gesehen: 'round' (Radius rc), 'chamfer' (45°-Fase ch), 'square'
//   rb     = Rundung der Unterkante, lip = unterste Lage in Carbon/Schwarz (+ Endplatten)
//   holes  = echte Öffnungen: u = |x| / halbe Breite, t = Höhe, d = Tiefe (m), back = was hinten sitzt,
//            round 0..1 (eckig..oval), vb/hb = senkrechte/waagrechte Lamellen (jede n-te Spalte/Zeile bleibt stehen)
// side: Schweller-Querschnitt ('round', 'box', 'step', 'plate'), out = wie weit er raussteht, vent = Lufteinlass vor
// dem Hinterrad; gills = Kiemen hinter dem Vorderrad; flare/box/bolt = Kotflügel; wing = Flügel, wenn keiner gewählt ist.
// Autos mit eigener Form-Datei (b.form): Kabinenfarben, Einsätze/Vertiefungen, Fugen, Serienflügel, Spiegel
const FORMS = {
  supra: SUPRA_FORM, r34: R34_FORM, nsx: NSX_FORM, rx7: RX7_FORM, mx5: MX5_FORM, e24: E24_FORM, w201: W201_FORM, f150: F150_FORM, gt500: GT500_FORM, p964: P964_FORM, c5: C5_FORM, sx180: SX180_FORM, delta: DELTA_FORM,
  quattro: QUATTRO_FORM,
  impreza: IMPREZA_FORM,
  s14: { cabin: s14Cabin, details: s14Details, grooves: s14Grooves, wing: s14Wing, mirror: s14Mirror },
};
export const KIT_SETS = {
  street: {
    front: { prof: [[0, 0.0], [0.1, 0.05], [0.45, 0.075], [0.8, 0.05], [1, 0]], corner: 'round', rc: 0.36, rb: 0.12,
      holes: [{ u: [0, 0.4], t: [0.18, 0.7], d: 0.12, back: 'mesh', round: 0.6 }, { u: [0.6, 0.76], t: [0.34, 0.74], d: 0.05, back: 'fog', round: 1 }] },
    side: { h: 0.17, out: 0.045, shape: 'round' },
    rear: { prof: [[0, 0.0], [0.12, 0.05], [0.5, 0.07], [1, 0.0]], corner: 'round', rc: 0.34, rb: 0.12,
      holes: [{ u: [0, 0.26], t: [0.12, 0.3], d: 0.05, back: 'dark', round: 0.6 }], tipCut: 0.02 },
    flare: 0.03, wing: 'duck',
  },
  origin: {
    front: { prof: [[0, 0.1], [0.1, 0.1], [0.13, 0.03], [0.55, 0.05], [0.6, 0.02], [1, 0]], corner: 'chamfer', ch: 0.26, rb: 0.03,
      holes: [{ u: [0, 0.42], t: [0.16, 0.8], d: 0.2, back: 'ic', round: 0 }, { u: [0.56, 0.84], t: [0.18, 0.66], d: 0.14, back: 'mesh', round: 0 }] },
    side: { h: 0.19, out: 0.065, shape: 'box' },
    rear: { prof: [[0, 0.09], [0.1, 0.09], [0.13, 0.05], [1, 0.0]], corner: 'chamfer', ch: 0.24, rb: 0.03,
      holes: [{ u: [0.64, 0.82], t: [0.2, 0.6], d: 0.1, back: 'dark', vb: 2 }], tipCut: 0.035, tipBox: true },
    flare: 0.05, wing: 'gt',
  },
  veil: {
    front: { prof: [[0, 0.03], [0.12, 0.14], [0.5, 0.16], [0.85, 0.09], [1, 0.0]], corner: 'round', rc: 0.5, rb: 0.16,
      holes: [{ u: [0.5, 0.84], t: [0.1, 0.76], d: 0.22, back: 'dark', round: 0.75, vb: 3 }, { u: [0, 0.36], t: [0.1, 0.34], d: 0.12, back: 'mesh', round: 0.8 }] },
    side: { h: 0.24, out: 0.085, shape: 'round', vent: { y: [0.09, 0.4], d: 0.14, len: 0.34, vb: 0 } },
    gills: 4,
    rear: { prof: [[0, 0.04], [0.15, 0.15], [0.6, 0.15], [1, 0.02]], corner: 'round', rc: 0.46, rb: 0.15,
      holes: [{ u: [0.62, 0.9], t: [0.22, 0.75], d: 0.16, back: 'dark', round: 0.75, vb: 3 }], diff: { u: 0.42, h: 0.1, fins: 3, ext: 0.02, id: 'carbon' }, tipCut: 0.03 },
    flare: 0.08, wing: 'swan',
  },
  rocket: {
    front: { prof: [[0, 0.17], [0.1, 0.17], [0.13, 0.02], [1, 0]], corner: 'square', rc: 0.12, rb: 0.04, lip: { t: 0.1, id: 'trim' },
      holes: [{ u: [0, 0.48], t: [0.2, 0.78], d: 0.16, back: 'mesh', round: 0.2 }, { u: [0.64, 0.8], t: [0.22, 0.66], d: 0.1, back: 'dark', round: 0.2 }] },
    side: { h: 0.05, out: 0.12, shape: 'plate', id: 'trim' },
    rear: { prof: [[0, 0.0], [0.3, 0.02], [1, 0]], corner: 'square', rc: 0.12, rb: 0.04,
      diff: { u: 0.62, h: 0.17, fins: 4, ext: 0.16, id: 'trim' }, tipCut: 0.03 },
    flare: 0.11, bolt: true, box: true, wing: 'duck',
  },
  silhouette: {
    front: { prof: [[0, 0.34], [0.1, 0.34], [0.13, 0.12], [0.5, 0.07], [1, 0.0]], corner: 'chamfer', ch: 0.3, rb: 0.02, lip: { t: 0.1, id: 'carbon', end: 0.14 },
      holes: [{ u: [0.08, 0.44], t: [0.2, 0.86], d: 0.22, back: 'mesh', round: 0 }, { u: [0.54, 0.82], t: [0.2, 0.8], d: 0.22, back: 'mesh', round: 0 }] },
    side: { h: 0.28, out: 0.13, shape: 'box', vent: { y: [0.06, 0.24], d: 0.18, len: 0.4, vb: 0 } },
    rear: { prof: [[0, 0.26], [0.1, 0.26], [0.13, 0.06], [1, 0.0]], corner: 'chamfer', ch: 0.28, rb: 0.02, lip: { t: 0.1, id: 'carbon' },
      holes: [{ u: [0, 0.86], t: [0.2, 0.78], d: 0.18, back: 'mesh', round: 0 }], diff: { u: 0.7, h: 0.24, fins: 5, ext: 0.26, id: 'carbon' }, tipCut: 0.03 },
    flare: 0.11, box: true, wing: 'drift',
  },
  kuhl: {
    front: { prof: [[0, 0.13], [0.1, 0.13], [0.13, 0.05], [0.42, 0.07], [0.45, 0.02], [0.75, 0.05], [1, 0]], corner: 'chamfer', ch: 0.2, rb: 0.03, lip: { t: 0.1, id: 'carbon' },
      holes: [{ u: [0, 0.42], t: [0.14, 0.62], d: 0.16, back: 'dark', hb: 2 }, { u: [0.55, 0.63], t: [0.14, 0.86], d: 0.18, back: 'dark' }, { u: [0.69, 0.77], t: [0.14, 0.86], d: 0.18, back: 'dark' }] },
    side: { h: 0.2, out: 0.075, shape: 'step', id2: 'carbon' },
    gills: 3,
    rear: { prof: [[0, 0.12], [0.1, 0.12], [0.13, 0.04], [0.5, 0.06], [1, 0]], corner: 'chamfer', ch: 0.2, rb: 0.03, lip: { t: 0.1, id: 'carbon' },
      holes: [{ u: [0.5, 0.82], t: [0.2, 0.62], d: 0.12, back: 'dark', hb: 2 }], tipCut: 0.035, tipBox: true },
    flare: 0.08, wing: 'gt',
  },
};

const C = { PAINT: 1, TRIM: 2, GLASS: 3, HEAD: 4, TAIL: 5, GRILLE: 6, CHROME: 7, WHITE: 8, BLUE: 9, RED: 10,
  TIRE: 11, RIM: 12, HUB: 13, PAINT2: 14, BLINK: 15, PLATE: 16, INTERIOR: 17, TAIL2: 18, CARBON: 19, SEAT: 40, DASH: 41, HOUSING: 42, INTAKE: 43, LENSG: 44,
  GAP: 20, DISC: 21, CALIPER: 22, LED: 23, NEON: 24, TIRE2: 25, LENS: 26, PLATETXT: 27, REVERSE: 28, TITAN: 29, TITAN2: 30, CANVAS: 31,
  SPRING: 45, AIRBAG: 46, IC: 47, LIV: 48, LIV2: 49, BOTTLE: 50, LABEL: 51, GOLD: 52, HEATER: 53, CARBON2: 54, DAMPER: 55, BLOWER: 56, FILTER: 57, HOSE: 58, TURBC: 59, TURBH: 60, LAMPL: 61, CALS: 62, CALT: 63, TIRELET: 64, TLENS: 65, BLENS: 66, PINK: 67 };

function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Stückweise lineares Profil [[z, y], ...]
function prof(P, z) {
  if (z <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [za, ya] = P[i - 1], [zb, yb] = P[i]; return ya + (yb - ya) * (z - za) / (zb - za); }
  return P[P.length - 1][1];
}
function topAt(b, z) {
  const [z0, , , z3] = b.cab;
  if (b.topProf) return prof(b.topProf, z);
  let t;
  if (z >= z3) { const u = (z - z3) / (b.L - z3); t = b.belt + (b.hoodF - b.belt) * Math.pow(u, 1.4); }
  else if (z <= z0) t = b.deckR !== undefined ? lerp(b.deckR, b.deck, Math.sqrt(z / z0)) : b.deck;
  else t = lerp(b.deck, b.belt, (z - z0) / (z3 - z0));
  const dn = b.L - z; if (dn < 0.12) t -= (0.12 - dn) ** 2 / 0.12 * 0.9;
  if (z < 0.1) t -= (0.1 - z) ** 2 / 0.1 * 1.1;
  return t;
}
function roofAt(b, z) {
  const [z0, z1, z2, z3] = b.cab;
  if (b.form && z >= b.roofProf[0][0] && z <= z3) return prof(b.roofProf, z);
  if (z < z0 || z > z3) return -1;
  if (b.roofProf) return prof(b.roofProf, z);
  const base = topAt(b, z), rEdge = b.roof - 0.035; // Dachkante = Höhe der Dachmitte an z1/z2 (stetig, sonst fehlt dort eine Reihe)
  if (z < z1) { const u = (z - z0) / (z1 - z0); return lerp(base, rEdge, Math.sqrt(u) * 0.35 + u * 0.65); }
  if (z > z2) { const u = (z - z2) / (z3 - z2); return lerp(rEdge, base, u * 0.85 + u * u * 0.15); }
  const m = (z1 + z2) / 2, h = (z2 - z1) / 2;
  return b.roof - 0.035 * ((z - m) / h) ** 2;
}
function planHW(b, z, boost = 0) {
  let hw = b.plan ? prof(b.plan, z) : b.W / 2;
  const de = Math.min(z, b.L - z), rc = (z > b.L / 2 && b.rcF ? b.rcF : b.rc) + boost;
  if (de < rc) hw -= rc - Math.sqrt(Math.max(0, rc * rc - (rc - de) ** 2));
  return hw;
}

// ---------------------------------------------------------------------------
const INTAKE_SHIFT = new Map(); // Versatz der Ansaugteile je Auto/Motor/Filter (Suche ist teuer)
const ENG_MOUNT = new Map();   // feste Motor-Einbauhöhe je Auto (Cache)
// Tönung (Stufe 0–4 = 0/25/50/75/100 %) und farbige Folie auf Leuchten: Deckkraft wie MATERIALS.glassT1–T4 in voxel.js
const TINT_A = [0, 0.45, 0.65, 0.84, 0.93], TINT_DARK = 0x08090b, FILM_LVL = 2;
const mixHex = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
export function buildCarModel(st, opts = {}) {
  const { police = false, traffic = false, res, _grid = false, showcase = false, glowLight = true } = opts;
  // hinge: Haube als eigenes, aufklappbares Teil (Garage). Motorraum ist dann ausgeschnitten, die Haube deckt ihn zu.
  const hinge = !!opts.hinge && !st.noHood && !police && !traffic;
  const hoodOpen = opts.hoodOpen || hinge;
  const b = BODY[st.body] || BODY.kompakt;
  const r = res || (police || traffic ? 0.125 : VS);
  const fine = r < 0.1;
  const paint = opts.swat ? 0x15171a : police ? 0x1b2a4a : st.paint;
  const pal = [];
  // Lackart: eigenes Material (Glanz) je Finish; Matt = stumpfer und etwas dunkler
  const fin = police || traffic ? 'solid' : st.finish || 'solid';
  const fGroup = fin === 'matte' ? 'solid' : fin;
  const pc = fin === 'matte' ? shade(paint, 0.82) : fin === 'chrome' ? shade(paint, 1.15) : paint;
  pal[C.PAINT] = { color: pc, jitter: fin === 'matte' ? 0.012 : fin === 'shiny' || fin === 'pearl' ? 0.045 : 0.025, group: fGroup };
  pal[C.PAINT2] = { color: shade(pc, 0.78), jitter: 0.03, group: fGroup };
  pal[C.LIV] = { color: fin === 'matte' ? shade(st.accent ?? 0xf2f2f2, 0.85) : st.accent ?? 0xf2f2f2, jitter: 0.02, group: fGroup };
  pal[C.LIV2] = { color: st.livery === 'flames' ? 0xffc21a : 0x16181b, jitter: 0.02, group: fGroup };
  pal[C.SPRING] = { color: st.springColor ?? 0x6e7378, jitter: 0.03, group: 'shiny' };
  pal[C.DAMPER] = { color: 0x2a2c30, jitter: 0.04 };
  pal[C.AIRBAG] = { color: 0x121212, jitter: 0.05 };
  pal[C.IC] = { color: 0x9aa1a8, jitter: 0.07 };
  pal[C.BOTTLE] = { color: 0x1d4fb8, jitter: 0.02, group: 'shiny' };   // Nitro-Flasche (blau)
  pal[C.LABEL] = { color: 0xeeeeee, jitter: 0.02 };
  pal[C.GOLD] = { color: 0xd8a640, jitter: 0.05, group: 'shiny' };
  pal[C.HEATER] = { color: 0x141414, jitter: 0.04 };
  pal[C.CARBON2] = { color: 0x3a3d42, jitter: 0.12 };
  pal[C.BLOWER] = { color: 0xd9dde2, jitter: 0.03, group: 'chrome' };
  pal[C.FILTER] = { color: 0xc8102e, jitter: 0.06 };
  pal[C.HOSE] = { color: 0x2e6fd8, jitter: 0.04 };
  pal[C.TURBC] = { color: 0xc3c7cc, jitter: 0.04 };   // Verdichtergehäuse Alu
  pal[C.TURBH] = { color: 0x5b4a40, jitter: 0.1 };    // Turbinengehäuse Guss (angelaufen)
  pal[C.GAP] = { color: shade(paint, 0.42), jitter: 0.02 };
  pal[C.TRIM] = { color: 0x1b1d20, jitter: 0.05 };
  pal[C.CARBON] = { color: 0x26282c, jitter: 0.16 };
  const winT = police || traffic ? 0 : st.tint || 0;   // Scheibentönung: 100 % = schwarz und undurchsichtig
  pal[C.GLASS] = winT ? { color: winT === 4 ? TINT_DARK : mixHex(b.glass ?? 0x1d3349, TINT_DARK, 0.4 + winT * 0.18), jitter: 0.02, group: winT === 4 ? 'shiny' : 'glassT' + winT }
    : { color: b.glass ?? 0x1d3349, jitter: 0.06, group: 'glass' };
  pal[C.HOUSING] = { color: 0x333438, jitter: 0.04 };
  pal[C.LENSG] = { color: 0xa2a3a5, jitter: 0.03 }; // Scheinwerferlinse hellgrau wie Vorlage
  pal[C.INTAKE] = { color: 0x1d1e20, jitter: 0.05 };
  pal[C.SEAT] = { color: b.seat ?? 0x4a3f38, jitter: 0.08 };
  pal[C.DASH] = { color: 0x2e3034, jitter: 0.05 };
  pal[C.INTERIOR] = { color: b.seat ?? 0x3b332d, jitter: 0.1 };
  // Lampen-Pixel leuchten selbst in der Farbe der eingebauten Lampe (Halogen gelblich, Xenon kalt weiß)
  const lampPix = police || traffic ? 0xfff3d6 : st.light.pix ?? st.light.color;
  pal[C.HEAD] = { color: lampPix, group: 'lamp', jitter: 0 };
  pal[C.LAMPL] = { color: lampPix, group: 'lamp', jitter: 0 };                       // Linse im Scheinwerfer-Raster
  pal[C.LED] = { color: new THREE.Color(lampPix).lerp(new THREE.Color(0xffffff), 0.45).getHex(), group: 'lamp', jitter: 0 }; // heller Kern
  pal[C.LENS] = { color: b.lens ?? (b.lamp ? 0x4a5058 : b.darkLens ? 0xb4bec8 : 0xd6dee6), jitter: 0.02, group: 'glass' }; // Scheinwerferglas, durchsichtig
  pal[C.TLENS] = { color: b.tailLens ?? 0x7a0f12, jitter: 0.02, group: 'glass' };   // Rückleuchtenglas, durchsichtig
  pal[C.BLENS] = { color: 0xe07a10, jitter: 0.02, group: 'glass' };                 // oranges Blinkerglas, durchsichtig
  pal[C.TAIL] = { color: 0xd8141a, group: 'lamp', jitter: 0 };
  pal[C.TAIL2] = { color: 0x7a0f12, jitter: 0.05 };
  pal[C.REVERSE] = { color: 0xe8e8e8, jitter: 0.02 };
  pal[C.BLINK] = { color: 0xff9a1f, group: 'lamp', jitter: 0 };
  pal[C.PINK] = { color: 0xd0206e, jitter: 0.03 };                                  // Subaru-Emblem der STi-Modelle
  pal[C.GRILLE] = { color: 0x0e0f10, jitter: 0.06 };
  pal[C.CHROME] = { color: 0xc8ccd2, jitter: 0.06, group: police || traffic ? undefined : 'chrome' };
  pal[C.WHITE] = { color: opts.swat ? 0x2a2d32 : 0xf2f2f2, jitter: 0.03 };
  pal[C.PLATE] = { color: 0xeeeee6, jitter: 0.02 };
  pal[C.PLATETXT] = { color: 0x22252a, jitter: 0.02 };
  pal[C.BLUE] = { color: 0x1e6bff, group: 'glow', jitter: 0 };
  pal[C.RED] = { color: 0xff2020, group: 'glow', jitter: 0 };
  // Reifen je Sorte: Drift ganz schwarz ohne Muster, Serie mit Profil + grauem Ring, Sport mit weißer, Semislick mit farbiger Flankenschrift (wählbar, ab Werk gelb)
  const tLook = police || traffic ? 'serie' : st.tireLook || 'serie';
  pal[C.TIRE] = { color: tLook === 'drift' ? 0x090909 : tLook === 'semi' ? 0x1c1c1d : 0x151515, jitter: tLook === 'drift' ? 0.02 : 0.05 };
  pal[C.TIRE2] = { color: tLook === 'drift' ? 0x090909 : tLook === 'sport' ? 0x232323 : 0x2a2a2a, jitter: tLook === 'drift' ? 0.02 : 0.05 };
  pal[C.TIRELET] = { color: tLook === 'semi' ? st.tireColor ?? 0xf2c014 : 0xdcdcdc, jitter: 0.03 };
  pal[C.RIM] = { color: st.rimColor ?? b.rimColor ?? 0xc2c7cf, jitter: 0.04, group: st.rimChrome ? 'chrome' : undefined };
  pal[C.HUB] = { color: 0x55595f, jitter: 0.05 };
  pal[C.DISC] = { color: 0x7d8084, jitter: 0.08 };
  pal[C.CALIPER] = { color: 0xd32f2f, jitter: 0.04 };                                // rote Kleinteile (Batteriepol, Etiketten)
  const calCol = police || traffic ? 0x5e6266 : (st.brakeKind || st.caliperSet ? null : b.caliper) ?? st.caliper ?? 0x5e6266;
  pal[C.CALS] = { color: calCol, jitter: 0.03 };                                      // Bremssattel (Tuning-Farbe)
  pal[C.CALT] = { color: new THREE.Color(calCol).getHSL({}).l > 0.6 ? 0x1b1d20 : 0xf2f2f2, jitter: 0 }; // Schriftzug auf dem Sattel
  pal[C.NEON] = { color: st.neon ?? 0x00e5ff, group: 'glow', jitter: 0 };
  pal[C.TITAN] = { color: 0x4f63b0, jitter: 0.08 };
  pal[C.TITAN2] = { color: 0x8a5ca8, jitter: 0.08 };
  pal[C.CANVAS] = { color: 0x1e1f22, jitter: 0.07 };

  const WR = st.wheelR || WHEEL_R;
  const upper = police ? C.WHITE : C.PAINT;
  const [z0, z1, z2, z3] = b.cab;
  const WB = st.wb || WHEELBASE, zR = b.rOH, zF = b.rOH + WB;
  const rideH = st.rideHeight ?? 0.22;
  const MIN_CLEAR = 0.03;                     // kleinster Abstand Karosserie/Unterboden zum Boden (Räder sind das Niedrigste)
  // Karosserie wird immer gleich gebaut (Radhäuser für das tiefste Fahrwerk, rideBase); das Fahrwerk
  // verschiebt nur die Räder. Ohne rideBase (Verkehr, Polizei) wie bisher: Radhaus um die echte Radlage.
  const rideRef = st.rideBase ?? rideH;
  const yc = WR - rideRef;
  const AIR = st.rideBase != null ? 0.04 : 0.09; // Platz im Radhaus über dem Reifen bei rideRef (2,5 cm Wanken/Nicken + Profil)
  // Radlauf: sichtbare Öffnung in Serienform (Serienhöhe, 3 cm Luft). Beim Tieferlegen taucht der Reifen unter den
  // Kotflügel: dahinter (innen von der Reifen-Außenkante) ist das Radhaus bis zum tiefsten Fahrwerk samt Wanken/Nicken
  // frei, außen bleibt die Haut stehen. Damit der eingelenkte Reifen nie durch die Haut schaut, begrenzt steerVis den
  // sichtbaren Lenkeinschlag (wie bei echten tiefen Autos).
  const ycS = WR - (st.rideStock ?? rideRef);
  const flare = police || traffic ? 0 : st.flare || 0;   // Kotflügel-Verbreiterung je Seite
  const wide = flare > 0;
  const tireW = st.tireW || 0.24;
  const cell = (v) => Math.floor(v / r + 1e-6); // Zellindex mit Toleranz (1/24 ist als Kommazahl nicht exakt)
  const PAD = 0.34 + (st.wingStyle === 'rahmen' || opts._weit ? Math.ceil(0.25 / r) * r : 0);   // Rahmen-Flügel ragt weiter nach hinten; // Platz vor/hinter der Karosserie für Splitter, Auspuff-Kanone, Hochrohre, Diffusor
  const GX = Math.ceil((b.W + 0.62) / r / 2) * 2, GY = Math.ceil((b.roof + 0.55) / r), GZ = Math.ceil((b.L + PAD * 2) / r);
  const X = (ix) => (ix + 0.5) * r - GX * r / 2;
  const Y = (iy) => (iy + 0.5) * r;
  const Zp = (iz) => (iz + 0.5) * r - PAD;
  const doorF = z3 - 0.04, doorR = b.doors === 4 ? (z1 + z2) / 2 - 0.1 : Math.max(z1 + 0.15, z3 - 1.15), door2 = b.doors === 4 ? z1 + 0.06 : -9;
  const bPillar = b.doors === 4 ? (z1 + z2) / 2 - 0.1 : z1 + 0.18;

  // Bodykit-Teile: Sets und alte Einzelteile. Alles, was am Radlauf ankommt (Kotflügel, Stoßstange, Schweller), läuft dort
  // in dieselbe Kante: Kotflügelkante lipW. lipK = 1 am Radlauf … 0 dort, wo das Teil seine eigene Form hat. Dadurch sind
  // alle Teile in jeder Mischung (auch mit Serienteilen) bündig, ohne dass sie voneinander wissen müssen.
  const kit = !police && !traffic;
  const kset = (id) => (kit && fine && id ? KIT_SETS[id] : null);
  const KF = kset(st.kitFront), KR = kset(st.kitRear), KSd = kset(st.kitSide), KFe = kset(st.kitFender);
  const sideKit = KSd ? KSd.side : kit && st.side ? { h: 0.125, out: 0.035, shape: 'box', id: st.side === 'carbon' ? 'carbon' : null } : null;
  const smooth = (a, b2, t) => { const u = clamp((t - a) / (b2 - a), 0, 1); return u * u * (3 - 2 * u); };
  const rnd = (rb, y) => (y < rb ? rb - Math.sqrt(Math.max(0, rb * rb - (rb - y) ** 2)) : 0);   // Rundung der Unterkante
  const lipK = (z, y) => {
    const dz = Math.min(Math.abs(z - zF), Math.abs(z - zR)), dy = Math.max(0, y - yc);            // unter der Achse senkrecht nach unten
    if (st.flareBox) return clamp((WR + 0.3 - Math.max(dz, dy * 1.25)) / 0.13, 0, 1);             // kantige Backe mit Fase
    const d = Math.hypot(dz, dy) - WR;
    return st.boltOn ? clamp((0.37 - d) / 0.13, 0, 1) : 1 - smooth(0.09, 0.36, d);
  };
  // Neu geformter Abschnitt (vor dem Vorderrad / zwischen den Rädern / hinter dem Hinterrad)?
  const kitZone = (z) => !!(z > zF ? KF : z < zR ? KR : sideKit);
  // Region pro Voxel: 1 Unterbau, 2 Kabine, >=100 direkte Farbe (Anbauteile)
  const reg = new Int16Array(GX * GY * GZ);
  const I = (ix, iy, iz) => ix + GX * (iy + GY * iz);
  const inG = (ix, iy, iz) => ix >= 0 && iy >= 0 && iz >= 0 && ix < GX && iy < GY && iz < GZ;
  const R = (ix, iy, iz) => (inG(ix, iy, iz) ? reg[I(ix, iy, iz)] : 0);

  // Motorraum (nur bei offener Haube ausgeschnitten): vorne, Mitte (hinter der Kabine) oder Heck
  const bayKind = b.bay || 'front';
  const bay = (hoodOpen || st.noHood) && !police && !traffic ? (bayKind === 'front' ? [z3 + 0.12, b.L] : bayKind === 'mid' ? [0.3, z0 - 0.02] : [0, z0 - 0.04]) : null;
  // Echte Haube / Motordeckel (Draufsicht): liegt zwischen den Kotflügeln (Fuge innen an der Kotflügel-Oberkante),
  // hinten an der Scheibenfuge, vorne vor der Nasenrundung (Bug, Grill und Scheinwerfer bleiben Karosserie),
  // bei Klappscheinwerfern zwischen den Deckeln. kind: 'front' = Fronthaube, 'rear'/'mid' = Motordeckel hinten.
  const lidHW = (z) => { if (b.lid) return prof(b.lid, z); let h = planHW(b, z, b.cornerBoost ?? 0.22) - (b.hoodSide ?? 0.15); if (b.head === 'popup' && z > b.L - 0.66) h = Math.min(h, b.W / 2 - 0.5); return h; };
  const haube = b.form ? haubeVon(b.form) : null;   // echter Umriss: biegt sich um die Scheibe, Klappscheinwerfer ausgeschnitten
  const inLid = (ax, z, kind = 'front') => kind === 'front' && haube ? haube.innen(ax, z) : ax < lidHW(z) && (kind === 'front'
    ? z > z3 + 0.07 + r * 0.5 && z < b.L - (b.endR ?? 0.1) - (b.hoodNose ?? 0.03)
    : z < z0 - 0.06 - r * 0.5 && z > (kind === 'mid' ? 0.3 : (b.endRr ?? b.endR ?? 0.1) + 0.04));
  const trunkKind = bayKind === 'front' ? 'rear' : 'front';
  // Geschlossene Haube mit Lader, der nicht drunter passt: echter Motor wird eingepasst, nur was durch die Haube ragt bleibt
  // (gleich wie in der Garage), die Haube bekommt dort ein Loch
  const pokeOnly = !bay && !police && !traffic && !opts._grid && !opts._noPoke && !st.noHood && !!(st.compKind || st.turboKind === 't42');                                 // Kofferraumdeckel gegenüber vom Motor
  const lidSkin = (ax, y, z) => y > topAt(b, z) - (b.crown ?? 0.035) * (ax / (b.W / 2)) ** 2 - 2 * r - 0.015; // so dick wie Haube/Deckel
  const archD = (z, y) => Math.min(Math.hypot(z - zR, y - yc), Math.hypot(z - zF, y - yc) - 0.035); // vorn 3,5 cm mehr: Reifen schwenkt beim Lenken aus
  const archDS = (z, y) => Math.min(Math.hypot(z - zR, y - ycS), Math.hypot(z - zF, y - ycS));
  const AIRS = police || traffic ? AIR : 0.03;
  const faceX = b.W / 2 + flare - 0.03;   // Reifen-Außenkante ohne Spurplatten: die Karosserie richtet sich nie nach der Spur
  // Spurplatten schieben nur die Räder raus. Steht der Reifen dadurch in der Außenhaut, ist der Radlauf genau um den
  // Reifen herum freigeschnitten (4 cm Luft bei der echten Fahrhöhe), sonst käme er durch den Kotflügel.
  const cutOut = !police && !traffic && (st.track || 0) > 0.012 && (b.archTight || rideH < (st.rideStock ?? rideH) - 0.004), ycN = WR - rideH; // ab Serienhöhe reicht der normale Radlauf (außer beim engen Supra)
  const cutEdge = (z, y) => (cutOut ? Math.min(Math.hypot(z - zR, y - ycN), Math.hypot(z - zF, y - ycN) - 0.035) - WR - 0.04 : 9);
  const lipW = faceX + 0.06, RB_LIP = 0.05;                                            // Kotflügelkante (deckt den Reifen), Rundung unten
  const archEdge = (z, y) => archDS(z, y) - WR - AIRS;                                 // < 0: sichtbare Radlauf-Öffnung
  const inArch = (ax, hwOut, z, y) => ax > 0.5 && (archEdge(z, y) < 0 || (ax < faceX + 0.01 && archD(z, y) < WR + AIR) || cutEdge(z, y) < 0);
  const noseP = b.noseKit && (KF || st.front || flare > 0) ? b.noseKit : b.noseIn;   // Bugprofil je nach Schürze
  // Eigene Form: hinter den Scheinwerfern folgt die Motorraumwand der zurücklaufenden Nase, sonst schneidet sie ins Lampengehäuse
  const lampWall = (ax, y) => { if (!b.form || !b.lamp || y < b.lamp.bot - 0.05 || y > b.lamp.top + 0.05 || ax < b.lamp.x0 - 0.05) return 0;
    const R0 = b.rcF, c = clamp(ax - (b.W / 2 - R0), 0, R0); return R0 - Math.sqrt(R0 * R0 - c * c) + prof(noseP, y) + 0.1; };
  const tailP = b.tailKit && (KR || st.rear) ? b.tailKit : b.tailDiff && st.rear && !KR ? b.tailDiff : b.tailIn;   // Heckprofil je nach Schürze
  for (let iz = 0; iz < GZ; iz++) {
    const z = Zp(iz);
    if (z < 0 || z > b.L) continue;
    const top = topAt(b, z), roof = roofAt(b, z), hw0 = planHW(b, z), W2b = b.W / 2;
    for (let iy = 0; iy < GY; iy++) {
      const y = Y(iy);
      const bottom = (z < 0.1 || z > b.L - 0.1) ? 0.06 : 0;
      // Rundung in allen Achsen: Stoßfänger oben/unten eingezogen, Ecken oben/unten runder
      const ym = 0.3, sy = clamp(y > ym ? (y - ym) / Math.max(0.1, top - ym) : (ym - y) / ym, 0, 1);
      const eR = z > b.L / 2 ? (b.endR ?? 0.1) : (b.endRr ?? b.endR ?? 0.1);
      const inset = z > b.L / 2 && b.endPow ? eR * sy ** b.endPow : eR * (1 - Math.sqrt(1 - sy * sy)); // endPow: gleichmäßig gewölbte Front statt Wulst
      const endCut = b.noseIn ? z < prof(tailP, y) || z > b.L - prof(noseP, y) : z < inset || z > b.L - inset;
      const hwY = planHW(b, z, (b.cornerBoost ?? 0.22) * sy * sy);
      for (let ix = 0; ix < GX; ix++) {
        const x = X(ix), ax = Math.abs(x);
        let v = 0;
        const ad = archD(z, y);
        let hw = hwY;
        // Kotflügel-Buckel (vorne/hinten außen höher als die Haubenmitte)
        let topX = top;
        if (b.form && !b.noFall && z > 3.7) { const R0 = b.rcF, c = clamp(ax - (b.W / 2 - R0), 0, R0); topX = topAt(b, Math.min(b.L, z + 0.5 * (R0 - Math.sqrt(R0 * R0 - c * c)) * clamp((z - 3.7) / 0.4, 0, 1))); } // Haube fällt an den Ecken mit der Nase ab
        if (b.sect) hw -= prof(b.sect, y); else if (b.flank) hw -= b.flank(z, y);
        if (b.hood) topX -= b.hood(ax, z);
        if (z > z3 || z < z0) topX -= (b.crown ?? 0.035) * (ax / W2b) ** 2;
        { // Kotflügel decken die Räder immer ab
          const dzW = Math.min(Math.abs(z - zF), Math.abs(z - zR));
          const fz = clamp((WR + 0.22 - dzW) / 0.14, 0, 1), sx = clamp((ax - (W2b - 0.58)) / 0.14, 0, 1);
          // oberste Kotflügel-Lage ganz über dem Reifen (auch ganz tief + Wanken); bei runder Schulter so hoch, dass die
          // Rundung an der Reifenoberkante noch außerhalb der Reifenflanke liegt (sonst schaut der Reifen seitlich heraus)
          const rs = b.round || 0.14, need = Math.max(yc + WR + AIR + r, yc + WR + 0.05 + rs - Math.sqrt(rs * rs - (rs - 0.028) ** 2)); // 0,028 = 6 cm Überstand − Voxel-Raster
          if (b.wellArc) { // nur so hoch, wie der Reifen es braucht: Kotflügel folgt dem Rad als Bogen statt als Kasten
            const R0 = need - yc + 0.01, dA = Math.max(0, dzW - 0.06), arc = dA < R0 ? yc + Math.sqrt(R0 * R0 - dA * dA) : 0; if (topX < arc) topX += (arc - topX) * sx;
          } else if (topX < need) topX += (need - topX) * fz * sx;
        }
        if (b.fenders) {
          const side = clamp((ax - (W2b - 0.62)) / 0.28, 0, 1);
          if (z > z3 + 0.05) topX += b.fenders * side - 0.02 * (1 - side);
          else if (z < z0 + 0.1) topX += b.fenders * 0.7 * side;
        }
        const lk = kit && !(b.lipMax && !wide && y > b.lipMax) ? lipK(z, y) : 0;
        if (kit) { if (y <= topX && lipW > hw) hw = lerp(hw, lipW, lk); } else { // Kotflügel decken die Reifen auch seitlich ab: über dem Rad nie schmaler als Reifen-Außenkante + 2 cm.
          // Vor der Schulter-Rundung, damit der Kotflügel über dem Rad genauso rund ausläuft wie der Rest (keine Ecke)
          const dzW = Math.min(Math.abs(z - zF), Math.abs(z - zR)), tOut = faceX + 0.06;
          if (dzW < WR + 0.08 && y > yc - 0.05 && y <= topX) hw = Math.max(hw, tOut);
        }
        if (b.round) { // runde Schultern und Unterkante
          const rr = b.round;
          if (y > topX - rr) hw -= rr - Math.sqrt(Math.max(0, rr * rr - (y - (topX - rr)) ** 2));
        } else { const rr = 0.14; if (y > topX - rr) hw -= rr - Math.sqrt(Math.max(0, rr * rr - (y - (topX - rr)) ** 2)); } // runde Schulter (keine Kante)
        { const rb = kit ? lerp(b.rbot ?? 0.17, RB_LIP, lk) : 0.17; if (y < rb) hw -= rb - Math.sqrt(Math.max(0, rb * rb - (rb - y) ** 2)); } // runde Unterkante
        if (y >= bottom && y <= topX && ax <= hw && !endCut && !(b.bow && z > b.L / 2 && z > b.L - prof(noseP, y) - b.bow(ax)) && !(b.bowR && z < b.L / 2 && z < prof(tailP, y) + b.bowR(ax))) v = 1;
        else if (b.dome && roof > 0 && y > topX) {
          const m = (z1 + z2) / 2, k = b.dome * (ax / 0.75) ** 2;
          const zl = z > m ? Math.max(m, z + k) : Math.min(m, z - k * (b.form ? 0.45 : 1));
          const rl = zl > z3 || zl < (b.form ? b.roofProf[0][0] : z0) ? -1 : roofAt(b, zl) - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2;
          const t = (y - top) / Math.max(0.05, b.roof - top);
          const hwc = b.cabW ? b.cabW(y, top, hw0, z) : b.cabProf ? hw0 * prof(b.cabProf, t) : (hw0 - 0.1) * (1 - 0.28 * t) * Math.sqrt(Math.max(0, 1 - t ** 4));
          if (y <= rl && ax <= hwc) v = 2;
        } else if (roof > 0 && y > topX && y <= roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2) {
          const hwc = hw0 - 0.1 - (y - top) * (b.tumble ?? 0.3) - (z > z2 ? (z - z2) * 0.05 : 0);
          if (ax <= hwc) v = 2;
        }
        if (v && inArch(ax, hw, z, y) && !(y > yc && (v === 2 || y + r > topX))) v = 0;  // Radhäuser (9 cm Luft, Federweg 2,5 cm); oberste Lage über dem Rad bleibt als Kotflügel
        if (v === 1 && b.bed && z > b.bed[0] && z < b.bed[1] && y > 0.5 && (b.bedCut ? b.bedCut(ax, y, z, r) : ax < hw0 - 0.07) && !(ad < WR + AIR + Math.max(0.07, r * 1.1) && ax > 0.4)) v = 0; // Ladefläche (Radkästen bleiben stehen)
        // Haube ab: Motorraum folgt der Karosserieform (Wand 1-2 Voxel), Radhäuser bleiben geschlossen, Bug/Heck bleiben ganz
        if (v === 1 && bay && z > bay[0] && z < bay[1] && ax < hw - 0.09
          && (bayKind !== 'front' || z < (b.noseKit ? b.L - prof(noseP, Math.max(y, 0.21)) - b.bow(ax) - (y > 0.29 && y < 0.62 ? 0.33 : 0.2) : b.L - inset - 0.17 - lampWall(ax, y))) && (bayKind !== 'rear' || z > (b.bowR ? prof(tailP, y) + b.bowR(ax) : inset) + 0.17)) {
          const zA = bayKind === 'front' ? zF : zR;                          // Achse im Motorraum
          const wellX = hw - 0.4;                                              // Innenkante Radhaus
          const tower = Math.hypot(ax - (hw - 0.34), (z - zA) * 1.1) < 0.12 && y < topX - 0.05 - Math.max(0, Math.hypot(ax - (hw - 0.34), z - zA) - 0.06) * 0.8;
          const tub = ad < WR + AIR + 0.04 && ax > wellX - Math.max(0, ad - WR) * 0.6; // runde Radhausschale
          const apron = ax > wellX - 0.06 && y < topX - 0.1 && y > yc + WR - 0.05 && Math.abs(z - zA) < WR + 0.35; // Federbein-Blech
          const floor = y <= 0.12 + Math.max(0, ax - (hw - 0.5)) * 0.4;        // Boden mit runder Kante
          const lip = y > topX - 2 * r - 0.015 && !inLid(ax, z, bayKind);  // Kotflügel-/Bugkante neben der Haube bleibt
          if (floor) v = 100 + C.TRIM;
          else if (!(tower || tub || apron || lip)) v = 0;
        }
        if (v) reg[I(ix, iy, iz)] = v;
      }
    }
  }
  const put = (x, y, z, id) => { const ix = cell(x + GX * r / 2), iy = cell(y), iz = cell(z + PAD); if (inG(ix, iy, iz)) reg[I(ix, iy, iz)] = 100 + id; };
  // Eigenständige Teile am Auto (Endrohre, Nitro-Flaschen, Federbeine) in Teile-Auflösung 32 Voxel/m – genau wie im
  // Laden und im Hologramm (Regel 5). Bei groben Detailstufen (LOD) bleiben sie im Karosserie-Raster.
  const partMeshes = [];   // fertige Teile-Modelle aus partsModel (gleich wie im Hologramm): [mesh, x, y, z]
  const FR = 1 / 32, fineV = new Map(), fineU = new Map(); let fineUy = 0; // fineU: Unterboden-Auspuff mit eigener Raster-Unterkante
  const fput = (x, y, z, id) => { fineV.set(Math.floor(x / FR) + ',' + Math.floor(y / FR) + ',' + Math.floor(z / FR), id); };
  // Dünne Auspuffrohre (Hochrohre, Zoomies) in 48 Voxel/m wie die Felgen: nur so ist ein Ø-6-cm-Rohr innen hohl (Julius, 2026-12-18)
  const FP = 1 / 48, fineP = new Map(), pput = (x, y, z, id) => { fineP.set(Math.floor(x / FP) + ',' + Math.floor(y / FP) + ',' + Math.floor(z / FP), id); };
  // Einsätze der Supra (Leuchten, Fugenfüllung) in 48 Voxel/m, genau auf dem Karosserie-Raster (z ab −PAD)
  // b.vox24 (NSX): Einsätze im Karosserie-Raster statt 48 (Julius, 2026-12-24)
  const LP = b.vox24 ? r : FP, fineL = new Map(), lput = (x, y, z, id) => { fineL.set(Math.floor(x / LP + 1e-6) + ',' + Math.floor(y / LP + 1e-6) + ',' + Math.floor((z + PAD) / LP + 1e-6), id); };
  const tS = fine ? FR : r, tput = fine ? fput : put;
  const cellsIn = (a, b2) => { const out = []; for (let i = Math.floor(a / tS); (i + 0.5) * tS < b2; i++) out.push((i + 0.5) * tS); return out; };
  const boxM = (xa, xb, ya, yb, za, zb, id, sym = true) => {
    for (let z = za; z <= zb + 1e-6; z += r) for (let y = ya; y <= yb + 1e-6; y += r) for (let x = xa; x <= xb + 1e-6; x += r) { put(x, y, z, id); if (sym) put(-x - 1e-4, y, z, id); }
  };

  // Spiegel
  if (b.form) FORMS[b.form].mirror({ put, r, upper, C }); else { const hwm = planHW(b, z3) - 0.06; boxM(hwm, hwm + 0.14, topAt(b, z3) + 0.05, topAt(b, z3) + 0.15, z3 - 0.2, z3 - 0.1, upper); }
  // Wie boxM, Farbe je Voxel aus fn(x, y, z) (z. B. Carbon-Muster)
  const fillM = (xa, xb, ya, yb, za, zb, fn, sym = true) => {
    for (let z = za; z <= zb + 1e-6; z += r) for (let y = ya; y <= yb + 1e-6; y += r) for (let x = xa; x <= xb + 1e-6; x += r) { const id = fn(x, y, z); if (!id) continue; put(x, y, z, id); if (sym) put(-x - 1e-4, y, z, id); }
  };
  const carbon = (x, y, z) => ((cell(x) + cell(z) + cell(y)) % 2 ? C.CARBON : C.CARBON2);
  // --- Bodykit-Einzelteile (Frontschürze, Schweller, Heckschürze, Flügel) ---
  const W2k = b.W / 2;
  // --- Bodykit-Set: Stoßstangen vorn/hinten neu geformt, Schweller, echte Öffnungen (siehe KIT_SETS) ---
  // Teile verschiedener Sets lassen sich mischen: Front, Schweller, Heck, Kotflügel (Kiemen) je eigenes Set
  const KS = KF || KR || KSd || KFe;
  const kitId = (s, x, y, z) => (s === 'carbon' ? carbon(x, y, z) : s === 'trim' ? C.TRIM : 0);
  const cornerCut = (F, ax, t) => {
    const c = Math.max(0, W2k - ax), rc0 = b.rcF ?? b.rc;
    const rnd = (rc) => (c < rc ? rc - Math.sqrt(Math.max(0, rc * rc - (rc - c) ** 2)) : 0);
    const k = F.corner === 'chamfer' ? Math.max(0, F.ch - c) : rnd(F.corner === 'square' ? 0.07 : F.rc);
    return Math.min(b.cutMax ?? 9, lerp(k, rnd(rc0), smooth(0.72, 1, t)));   // cutMax: kurze Überhänge (Delta), sonst reicht die Eckrundung bis in den Radlauf
  };
  const lampBot = b.lamp ? b.lamp.bot ?? b.lamp.top - b.lamp.grid.length * 0.0625 : 9;
  const yTF = clamp(b.lamp ? lampBot + 0.03 : b.hoodF - 0.14, 0.24, 0.45); // Oberkante Stoßstange vorn (unter den Scheinwerfern)
  const yTR = clamp(b.deck - 0.27, 0.22, 0.45);             // hinten: bis unter die Rückleuchten
  // Scheinwerfer bleiben unangetastet: über ihrer Unterkante formt das Set nur die Mitte und die Ecken außen
  const lampCol = (ax) => b.lamp && b.lamp.x0 ? ax > b.lamp.x0 - 0.02 && ax < b.lamp.x1 + 0.02 : b.lamp && ax <= b.W / 2 - b.lamp.xo + 0.02 && ax >= b.W / 2 - b.lamp.xo - b.lamp.grid[0].length * 0.0625 - 0.02;
  let kitNoseF = b.L, kitNoseR = 0;   // Lage der Serien-Nase/des Hecks über der Stoßstange (Bezug der Sets)
  if (KS) {
    // Stoßstange neu formen. Nur Zellen der alten Stoßstange und Luft VOR der alten Front werden gefüllt,
    // der offene Motorraum dahinter bleibt offen.
    const rebuild = (F, rearSide) => {
      const yT = rearSide ? yTR : yTF;
      // Jedes Auto anders: die Stoßstange setzt an der Serien-Nase/dem Serien-Heck dieses Autos an. Bezug ist die
      // Außenkante der Karosserie direkt über der Stoßstange (je Spalte); oben läuft das Set genau dort hinein.
      let iyT = cell(yT); if (Y(iyT) < yT) iyT++;
      const zBase = new Float64Array(GX).fill(NaN), hullE = new Float64Array(GZ).fill(NaN); // hullE: Außenkante der Karosserie direkt über der Stoßstange
      for (let iz = 0; iz < GZ; iz++) for (let ix = GX - 1; ix >= GX / 2; ix--) if (reg[I(ix, iyT, iz)]) { hullE[iz] = X(ix) + r / 2; break; }
      for (let ix = 0; ix < GX; ix++) {
        if (rearSide) { for (let iz = 0; iz < GZ / 2; iz++) if (reg[I(ix, iyT, iz)]) { zBase[ix] = Zp(iz) - r / 2; break; } }
        else for (let iz = GZ - 1; iz > GZ / 2; iz--) if (reg[I(ix, iyT, iz)]) { zBase[ix] = Zp(iz) + r / 2; break; }
      }
      const mid = zBase[GX / 2], nose = Number.isNaN(mid) ? (rearSide ? 0 : b.L) : mid; // wie weit die Serien-Nase vorn/hinten liegt
      if (rearSide) kitNoseR = nose; else kitNoseF = nose;
      for (let ix = 0; ix < GX; ix++) for (let iy = 0; iy < GY; iy++) {
        const y = Y(iy); if (y >= yT) continue;
        const ax = Math.abs(X(ix)), t = y / yT;
        if (!rearSide && y > lampBot - 0.03 && lampCol(ax)) continue;
        // äußerste alte Karosseriezelle dieser Spalte
        let edge = -1;
        if (rearSide) { for (let iz = 0; iz < GZ / 2; iz++) if (reg[I(ix, iy, iz)]) { edge = iz; break; } }
        else for (let iz = GZ - 1; iz > GZ / 2; iz--) if (reg[I(ix, iy, iz)]) { edge = iz; break; }
        // über der Scheinwerfer-Unterkante läuft die Stoßstange bündig in die Serien-Nase aus (kein Balken zwischen den Lampen)
        const ext = prof(F.prof, t) * (!rearSide && b.lamp ? 1 - smooth(lampBot - 0.04, lampBot + 0.02, y) : 1), cut = cornerCut(F, ax, t);
        const face = (axC, cutC) => {
          const kitFace = rearSide ? nose - ext + cutC : nose + ext - cutC, zb = zBase[cell(axC + GX * r / 2)];
          return Number.isNaN(zb) ? kitFace : lerp(kitFace, zb, smooth(0.7, 1, t));
        };
        const zFace0 = face(ax, cut), eKit = W2k - rnd(F.rb, y), eLip = lipW - rnd(RB_LIP, y), kT = smooth(0.6, 1, t);
        for (let iz = 0; iz < GZ; iz++) {
          const z = Zp(iz);
          if (rearSide ? z > zR : z < zF) continue;                         // bis in den Radlauf
          const v = reg[I(ix, iy, iz)];
          if (v >= 100) continue;
          const outside = edge < 0 || (rearSide ? iz < edge : iz > edge);
          if (!v && !outside && ax < W2k - 0.085) continue;               // Hohlraum/Motorraum bleibt
          let e = lerp(eKit, eLip, lipK(z, y));                           // Seite: am Radlauf die Kotflügelkante
          if (!Number.isNaN(hullE[iz])) e = lerp(e, hullE[iz], kT);       // oben bündig in die Karosserie
          const over = Math.max(0, e - eKit), zFace = over > 0.01 ? face(ax - over, cornerCut(F, ax - over, t)) : zFace0;
          const solid = (rearSide ? z >= zFace : z <= zFace) && ax <= e && !inArch(ax, e, z, y);
          if (!solid) { if (v === 1) reg[I(ix, iy, iz)] = 0; continue; }
          const lipId = F.lip && t <= F.lip.t ? kitId(F.lip.id, X(ix), y, z) : 0;
          reg[I(ix, iy, iz)] = lipId ? 100 + lipId : 1;
        }
      }
      if (F.lip && F.lip.end && !opts._noBore) { // senkrechte Endplatten am Splitter (sitzen an seiner Außenkante)
        const xe = W2k - 0.08, ze = kitNoseF + prof(F.prof, 0) - cornerCut(F, xe, 0);
        for (let z = b.L - 0.24; z <= ze; z += r) boxM(xe - 0.03, xe, 0, F.lip.end, z, z, C.CARBON);
      }
    };
    if (KF) rebuild(KF.front, false);
    if (KR) rebuild(KR.rear, true);
  }
  // Schweller: Querschnitt je Set, voll von Radlauf zu Radlauf; an beiden Enden läuft er in die Kotflügelkante
  {
    const S = sideKit;
    if (S) {
      for (let iz0 = 0; iz0 < GZ; iz0++) for (let iy0 = 0; Y(iy0) < S.h; iy0++) {
        const z = Zp(iz0), y = Y(iy0); if (z < zR || z > zF) continue;
        const t = iy0 * r / S.h, hw0 = planHW(b, z);
        let o = S.out;
        if (S.shape === 'round') o = S.out * Math.sin(Math.PI * (0.18 + 0.72 * t)) - 0.01 * (1 - t);
        else if (S.shape === 'box') o = t > 0.8 ? S.out * (1 - (t - 0.8) / 0.2 * 0.8) : S.out;
        else if (S.shape === 'step') o = t < 0.3 ? S.out : t > 0.85 ? S.out * 0.25 : S.out * 0.6;
        const id2 = S.shape === 'step' && t < 0.3 && S.id2 ? S.id2 : S.id;
        const e = lerp(hw0 + o, lipW - rnd(RB_LIP, y), lipK(z, y));
        for (let ix = 0; ix < GX; ix++) {
          const x = X(ix), ax = Math.abs(x), iy = iy0, iz = iz0;
          if (ax < W2k - 0.19 || ax > e || inArch(ax, e, z, y) || reg[I(ix, iy, iz)] >= 100) continue;
          const id = kitId(id2, x, y, z);
          reg[I(ix, iy, iz)] = id ? 100 + id : 1;
        }
      }
    }
  }
  // Echte Öffnungen bohren: dir F/B = von vorn/hinten, L/R = von der Seite. test(p, q) liefert
  // { d (m), back (Farbe) } oder null. Wände der Öffnung werden dunkel (Schatten), Lamellen bleiben stehen.
  const bore = (dir, test) => {
    const N0 = dir === 'F' || dir === 'B' ? GX : GZ, K = dir === 'F' || dir === 'B' ? GZ : GX;
    const cell = (p, q, k) => (dir === 'F' ? [p, q, GZ - 1 - k] : dir === 'B' ? [p, q, k] : dir === 'L' ? [GX - 1 - k, q, p] : [k, q, p]);
    const get = (p, q, k) => { const [a, bq, c] = cell(p, q, k); return inG(a, bq, c) ? reg[I(a, bq, c)] : -1; };
    const set = (p, q, k, v) => { const [a, bq, c] = cell(p, q, k); if (inG(a, bq, c)) reg[I(a, bq, c)] = v; };
    const done = new Map(), hollow = new Set(), key3 = (p, q, k) => (p * GY + q) * 1024 + k;
    for (let p = 0; p < N0; p++) for (let q = 0; q < GY; q++) {
      const o = test(p, q); if (!o) continue;
      let k0 = -1;
      for (let k = 0; k < K / 2; k++) { const v = get(p, q, k); if (v) { if (v === 1) k0 = k; break; } }
      if (k0 < 0) continue;
      const d = Math.max(1, Math.round(o.d / r));
      for (let k = k0; k < k0 + d; k++) { set(p, q, k, 0); hollow.add(key3(p, q, k)); }
      set(p, q, k0 + d, 100 + o.back(p, q));
      done.set(p + ',' + q, [k0, d]);
    }
    // Alle Innenflächen der Öffnung dunkel. Zellen, die selbst Außenhaut sind (davor freie Luft), bleiben lackiert:
    // so haben Rand und Lamellen auch an schrägen Ecken eine durchgehende Kante ohne Farbreste im Loch.
    for (const [key, [k0, d]] of done) {
      const [p, q] = key.split(',').map(Number);
      for (const [dp, dq] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = k0; k < k0 + d; k++) {
        const a = p + dp, c = q + dq; if (get(a, c, k) !== 1) continue;
        if (get(a, c, k - 1) === 0 && !hollow.has(key3(a, c, k - 1))) continue;
        set(a, c, k, 100 + (k - k0 <= 1 ? C.HOUSING : C.INTAKE));
      }
    }
  };
  const backFn = (kind) => (p, q) => (kind === 'ic' ? (st.turboKind ? (q % 2 ? C.IC : C.GRILLE) : (p + q) % 2 ? C.GRILLE : C.TRIM)
    : kind === 'mesh' ? ((p + q) % 2 ? C.GRILLE : C.TRIM) : kind === 'fog' ? C.LED : C.INTAKE);
  const holeTest = (holes, yT) => (ix, iy) => {
    const x = X(ix), u = Math.abs(x) / W2k, t = Y(iy) / yT;
    for (const h of holes) {
      const uc = (h.u[0] + h.u[1]) / 2, hu = (h.u[1] - h.u[0]) / 2, tc = (h.t[0] + h.t[1]) / 2, ht = (h.t[1] - h.t[0]) / 2;
      const cu = h.u[0] === 0 ? u / h.u[1] : (u - uc) / hu, ct = (t - tc) / ht;
      const pw = 2 + (1 - (h.round ?? 0)) * 10;
      if (Math.abs(cu) ** pw + Math.abs(ct) ** pw > 1) continue;
      const col = cell(Math.abs(x)), row = iy;
      if (h.vb && col % h.vb === h.vb - 1) return null;   // senkrechte Lamelle bleibt stehen
      if (h.hb && row % h.hb === h.hb - 1) return null;   // waagrechte Lamelle
      if (h.back === 'fog') return { d: h.d, back: Math.hypot(cu, ct) < 0.55 ? () => C.LED : () => C.HOUSING };
      return { d: h.d, back: backFn(h.back) };
    }
    return null;
  };
  if (KS && !opts._noBore) {
    if (KF && KF.front.holes) bore('F', holeTest(KF.front.holes, yTF));
    if (KR && KR.rear.holes) bore('B', holeTest(KR.rear.holes, yTR));
    // Diffusor: unten mittig ausgehöhlt, Finnen und Bodenplatte stehen nach hinten raus
    const D = KR && KR.rear.diff;
    if (D) {
      bore('B', (ix, iy) => (Math.abs(X(ix)) < W2k * D.u && Y(iy) < D.h && Y(iy) > 0.04 ? { d: 0.12, back: () => C.INTAKE } : null));
      const zf = kitNoseR - prof(KR.rear.prof, 0.1) - D.ext;
      fillM(0, W2k * D.u, 0, 0.04, zf, 0.3, (x, y, z) => kitId(D.id, x, y, z));
      for (let i = 0; i < D.fins; i++) {
        const fx = (i + 0.5) / D.fins * W2k * D.u;
        for (let z = zf; z <= 0.3; z += r) { const h = Math.min(D.h, 0.05 + (z - zf) * 0.9); boxM(fx, fx, 0.04, h, z, z, D.id === 'trim' ? C.TRIM : C.CARBON); }
      }
    }
    // Lufteinlass im Schweller vor dem Hinterrad und Kiemen hinter dem Vorderrad (von der Seite gebohrt)
    const V = KSd && KSd.side.vent, zv0 = zR + WR + AIR + 0.1;   // Kante am Radlauf bleibt stehen
    const sideTest = (fn) => (iz, iy) => fn(Zp(iz), Y(iy));
    for (const dir of ['L', 'R']) {
      if (V) bore(dir, sideTest((z, y) => (z > zv0 && z < zv0 + V.len && y > V.y[0] && y < V.y[1] - (z - zv0) * 0.25 ? { d: V.d, back: () => C.INTAKE } : null)));
      if (KFe && KFe.gills) {
        const zg1 = zF - WR - AIR - 0.1, zg0 = zg1 - KFe.gills * 2 * r * 1.5;
        bore(dir, sideTest((z, y) => { const iz = cell(z + PAD); return z > zg0 && z < zg1 && iz % 3 !== 0 && y > 0.3 && y < topAt(b, z) - 0.12 - (zg1 - z) * 0.3 ? { d: 0.08, back: () => C.INTAKE } : null; }));
      }
    }
  }
  if (kit && st.front) {
    // Lippe/Splitter folgt der Stoßstange (Umriss knapp darüber gemessen) und reicht seitlich bündig bis an den Radlauf
    const ext = { rubber: 0.03, splitter: 0.07, drift: 0.07, attack: 0.15 }[st.front] ?? 0.03, zCol = new Float64Array(GX).fill(-9);
    for (let ix = 0; ix < GX; ix++) for (let iy = 2; iy <= 4; iy++) for (let iz = GZ - 1; Zp(iz) > zF; iz--) if (reg[I(ix, iy, iz)]) { zCol[ix] = Math.max(zCol[ix], Zp(iz)); break; }
    for (let ix = 0; ix < GX; ix++) for (let iz = 0; iz < GZ; iz++) {
      const x = X(ix), ax = Math.abs(x), z = Zp(iz); if (z < zF || z > zCol[ix] + ext) continue;
      for (let iy = 0; Y(iy) < 0.06; iy++) if (!inArch(ax, lipW, z, Y(iy)) && (ax > W2k - 0.4 || z > b.L - 0.35)) reg[I(ix, iy, iz)] = 100 + (st.front === 'rubber' ? C.TRIM : carbon(x, Y(iy), z));
    }
    if (st.front === 'attack' && !opts._noBore) {
      { const xe = W2k - 0.1, zc = zCol[cell(xe + GX * r / 2)]; for (let z = zc - 0.1; z <= zc + ext; z += r) boxM(xe, xe, 0.05, 0.12, z, z, C.CARBON); } // Endplatten auf der Splitterkante
      for (let x = 0.3; x < W2k - 0.1; x += 0.3) boxM(x, x, 0.05, 0.08, b.L - 0.3, b.L - 0.12, C.TRIM); // Halter
      // Canards: zwei Flügelchen je Ecke, sitzen außen an der Stoßstange
      for (const [y0, len] of [[0.16, 0.12], [0.27, 0.09]]) for (let z = b.L - 0.3; z <= b.L - 0.12; z += r) {
        const hwz = planHW(b, z, 0.08);
        boxM(hwz - 0.06, hwz + len * (1 - (b.L - 0.12 - z) / 0.36), y0, y0 + 0.02, z, z, C.CARBON);
      }
    }
    if (st.front === 'drift') { // roter Abschlepphaken rechts unten (Schlaufe steht 8 cm vor)
      const hx = 0.42, hy = 0.12, hz = b.L - 0.06;
      for (let z = hz; z <= hz + 0.1; z += r) for (const dy of [0, 0.0625]) put(-hx, hy + dy, z, C.CALIPER);
      put(-hx, hy + 0.125, hz + 0.1, C.CALIPER); put(-hx, hy - 0.0625, hz + 0.1, C.CALIPER);
    }
  }
  if (kit && st.side) {
    if (st.side === 'carbon' && !opts._noBore) for (const zz of [zR + WR + 0.1, zR + WR + 0.1 + r]) fillM(lipW - 0.04, lipW + 0.05, 0, 0.16, zz, zz, () => C.CARBON); // Winglet vor dem Hinterrad
  }
  if (kit && st.rear) {
    const race = st.rear === 'race', zEnd = race ? -0.2 : -0.06;
    fillM(0, W2k - 0.24, 0, 0.05, zEnd, 0.4, carbon);                                   // Diffusorboden
    const fins = st.exhaust === 'center' ? [0.2, 0.32] : [0.06, 0.2, 0.32];
    for (const fx of fins) for (let z = zEnd; z <= 0.14; z += r) { const h = (race ? 0.2 : 0.12) * Math.min(1, (0.16 - z) / 0.12); boxM(fx, fx, 0.05, Math.max(0.06, h), z, z, C.CARBON); }
  }
  const deckTop = b.wingY ?? (b.bed ? topAt(b, 0.03) : topAt(b, 0.25)); // Steilheck: Dachkante
  const inBed = !!b.bed && kit && ['gt', 'swan', 'drift'].includes(st.wingStyle);   // Pickup: Flügel stehen auf dem Boden der Ladefläche
  const wz = inBed ? 4 / 24 : b.wingZ ?? (b.bed ? -0.16 : 0);           // Pickup: Flügel auf der Heckklappe
  const ws = kit ? st.wingStyle || null : null, wingStay = new Set(), wingLid = new Set();   // wingStay: Flügel-Zellen, die beim Öffnen von Deckel/Haube stehen bleiben (Rahmen-Flügel, Mittelmotor: Füße hinter dem Motordeckel); wingLid: Flügel auf dem Motordeckel (964), klappt ganz mit
  const wingOwn = ws === 'rahmen' || (bayKind === 'mid' && !police && !traffic) ? wingStay : ws && b.lidWing ? wingLid : null, vorWing = wingOwn && reg.slice();
  const cl3 = (x, y, z) => [cell(x + GX * r / 2), cell(y), cell(z + PAD)];
  const newWing = () => { const lack = LACK_WINGS.includes(ws), lz = b.bed ? 0 : b.wingZ ?? (b.lidWing ? 6 / 24 : 0);
    for (const p of buildWing(ws, { paint: upper, pickup: !!b.bed, steep: !!b.lidWing, kf: b.hatch || b.bed ? 14 : bayKind === 'mid' ? 6 : Math.max(5, Math.min(14, Math.floor((z0 - 0.12 - lz) * 24) - 1)), put, at: (x, y, z) => { const q = cl3(x, y, z); return inG(...q) && !!reg[I(...q)]; }, deckTop, half: W2k, z0: b.bed || b.hatch ? 0.6 : bayKind === 'mid' ? 0.42 : z0, bed: !!b.bed && ws !== 'rahmen', wz: lack ? lz : b.bed && ws !== 'rahmen' ? 7 / 24 : wz, C, pad: PAD, id: (x, y, z) => { const q = cl3(x, y, z); return inG(...q) ? reg[I(...q)] - 100 : 0; } })) wingOwn?.add(I(...cl3(...p))); };
  let legY = deckTop - 0.06; if (inBed) { const at = (y) => reg[I(cell(0.4 + GX * r / 2), cell(y), cell(b.bed[0] + 0.25 + PAD))]; legY = deckTop - 0.2; while (legY > 0.2 && !at(legY)) legY -= r; legY += r; }   // Unterkante der Stützen
  const legFoot = (x, za, zb) => { if (inBed) boxM(x - r, x + 2 * r, legY, legY, za - r, zb + r, C.TRIM); };
  if (!ws && b.spoiler === 'duck') {
    const dz = b.bed ? 0 : wz; boxM(0, b.W / 2 - 0.14, deckTop - 0.02, deckTop + 0.06, dz + 0.02, dz + 0.12, upper);
  } else if (ws === 'gt' || (!ws && st.wing)) {
    legFoot(0.38, 0.14 + wz, 0.24 + wz); boxM(0.38, 0.38 + r, legY, deckTop + 0.27, 0.14 + wz, 0.24 + wz, C.TRIM);     // Stützen
    fillM(0, W2k - 0.06, deckTop + 0.27, deckTop + 0.31, -0.02 + wz, 0.3 + wz, carbon);   // Blatt
    fillM(W2k - 0.07, W2k - 0.03, deckTop + 0.14, deckTop + 0.38, -0.04 + wz, 0.34 + wz, () => upper); // Endplatten
  } else if (ws === 'swan') {
    // Schwanenhals: Stütze steigt vor dem Blatt auf, biegt nach hinten und hält das Blatt von oben
    legFoot(0.36, 0.27 + wz, 0.33 + wz); boxM(0.36, 0.36 + r, legY, deckTop + 0.44, 0.27 + wz, 0.33 + wz, C.TRIM);
    boxM(0.36, 0.36 + r, deckTop + 0.4, deckTop + 0.44, 0.1 + wz, 0.33 + wz, C.TRIM);
    boxM(0.36, 0.36 + r, deckTop + 0.34, deckTop + 0.44, 0.1 + wz, 0.16 + wz, C.TRIM);
    fillM(0, W2k - 0.05, deckTop + 0.3, deckTop + 0.34, -0.06 + wz, 0.3 + wz, carbon);
    fillM(W2k - 0.06, W2k - 0.02, deckTop + 0.2, deckTop + 0.42, -0.08 + wz, 0.34 + wz, () => upper);
  } else if (ws === 'drift') {
    legFoot(0.4, 0.12 + wz, 0.2 + wz); boxM(0.4, 0.4 + r, legY, deckTop + 0.56, 0.12 + wz, 0.2 + wz, C.TRIM);
    fillM(0, W2k - 0.04, deckTop + 0.38, deckTop + 0.42, -0.04 + wz, 0.26 + wz, carbon);
    fillM(0, W2k - 0.04, deckTop + 0.54, deckTop + 0.58, -0.1 + wz, 0.22 + wz, carbon);
    fillM(W2k - 0.05, W2k - 0.01, deckTop + 0.3, deckTop + 0.66, -0.12 + wz, 0.3 + wz, () => upper);
  } else if (ws) {
    // neue Flügel (wings.js): kommen erst nach den Karosserie-Details dran, siehe newWing() unten
  } else if (b.form) {
    if (b.form !== 'r34' || (!traffic && !police)) FORMS[b.form].wing({ put, pput: lput, r, C, upper });
  } else if (b.spoiler === 'pedestal') {
    boxM(0.42, 0.42 + r, deckTop, deckTop + 0.14, 0.08, 0.2, upper);
    boxM(0, b.W / 2 - 0.1, deckTop + 0.14, deckTop + 0.18, 0.02, 0.26, upper);
    boxM(b.W / 2 - 0.12, b.W / 2 - 0.08, deckTop + 0.08, deckTop + 0.24, 0.0, 0.26, upper);
  } else if (!police && !traffic && !b.bed && !b.rim) {
    boxM(0, b.W / 2 - 0.16, deckTop, deckTop + 0.05, 0.03, 0.12, C.PAINT2);
  }
  if (wingOwn) for (let k = 0; k < reg.length; k++) if (reg[k] >= 100 && reg[k] !== vorWing[k]) wingOwn.add(k);
  // Heckmotor (964): Flügel sitzt auf dem Motordeckel – ohne Deckel ist auch er weg, sonst klappt er mit auf
  const onLidWing = (y, z) => !!b.lidWing && z < z0 - 0.02 && y > topAt(b, Math.max(0.12, z)) - r * 2.6 && y > 0.5;
  if (st.noHood && b.lidWing) for (let iz = 0; Zp(iz) < z0; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] >= 100 && !wingStay.has(I(ix, iy, iz)) && (wingLid.has(I(ix, iy, iz)) || onLidWing(Y(iy), Zp(iz)))) reg[I(ix, iy, iz)] = 0;
  // Echte Vertiefungen in der Front (Scheinwerfergehäuse, Lufteinlässe): ausgehöhlt statt aufgemalt
  const lampOn = !!b.lamp && !police && !traffic;
  const keep = [];   // Zellen fertiger Bauteile (Scheinwerfer R34), die der Motorraum nicht überschreiben darf
  if (b.form && !police && !traffic) {
  FORMS[b.form].details({ F: b.vox24 ? LP : undefined, keep, inLid, bay, reg, I, X, Y, Zp, GX, GY, GZ, r, C, b, KF, KR, KFe, sideKit, upper, pput: lput, st, PAD, archEdge, plain: opts._noBore });
  // Fugengrund der Haube: über den Radhäusern ist das Blech nur eine Lage dick, ohne zweite Lage würde die Fuge dort unterbrochen
  if (haube) for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const ax = Math.abs(X(ix)), z = Zp(iz);
    if (z < z3 - 0.5 || inLid(ax, z) || !(inLid(ax - r, z) || inLid(ax + r, z) || inLid(ax, z - r) || inLid(ax, z + r))) continue;
    let iy = GY - 1; while (iy > 2 && !reg[I(ix, iy, iz)]) iy--; if (iy > 2 && reg[I(ix, iy, iz)] === 1 && !reg[I(ix, iy - 1, iz)]) reg[I(ix, iy - 1, iz)] = 1; }
  } else if (lampOn) {
    // Scheinwerfer Voxel für Voxel als Raster (b.lamp.grid, Spalte 0 = außen, Zeile 0 = oben), echt eingelassen:
    //   G Glas vor dunklem Gehäuse, H dunkles Gehäuse, L Linse (hellgrau, steht vor), R Chrom-Reflektor,
    //   B Blinker, . Karosserie
    const V = 0.0625, lp = b.lamp, GRID = lp.grid, NC = GRID[0].length, NR = GRID.length;
    const xo = b.W / 2 - lp.xo, yt = lp.top;   // Außenkante, Oberkante Zeile 0
    const CELL = { G: [0.125, C.HOUSING], H: [0.125, C.HOUSING], L: [0.0625, C.LAMPL], R: [0.125, C.CHROME], B: [0.0625, C.BLINK] };
    const recess = (ax, y) => {
      const col = Math.floor((xo - ax) / V), row = Math.floor((yt - y) / V);
      if (col >= 0 && col < NC && row >= 0 && row < NR && GRID[row][col] !== '.') { const [d, back] = CELL[GRID[row][col]]; return { d, glass: true, back, lens: false, bulge: lp.dome && Math.hypot(col + 0.5 - NC / 2, row + 0.5 - NR / 2) < lp.dome }; }
      if (b.frontRecess && !KF) { // Supra: breiter Einlass und kleine Öffnung außen
        const xi = b.W / 2 - 0.13;
        if (ax < xi - 6 * V && y > 0.125 && y < 0.25) return { d: 0.19, back: C.INTAKE };
        if (ax < xi - 3 * V && ax > xi - 4 * V && y > 0.125 && y < 0.25) return { d: 0.19, back: C.INTAKE };
      }
      return null;
    };
    const frontOf = (ix, iy) => { for (let iz = GZ - 1; iz > GZ / 2; iz--) { const v = reg[I(ix, iy, iz)]; if (v === 1 || v >= 100) return iz; } return -1; };
    const walls = [];
    // Gemeinsame Rückwand je Spalte: alle Zeilen enden auf derselben Ebene, sonst stehen
    // einzelne Karosserie-Voxel frei im Gehäuse (gekrümmte Front)
    const zMin = new Array(GX).fill(1e9);
    for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const q = recess(Math.abs(X(ix)), Y(iy)); if (q && q.glass) { const f = frontOf(ix, iy); if (f >= 0) zMin[ix] = Math.min(zMin[ix], f); } }
    if (lp.pod) {
      // Vorstehender Rundscheinwerfer (964): Topf in Wagenfarbe ragt aus dem Kotflügel, vorne Reflektor/Linse
      // hinter gewölbtem Glas, kein dunkler Rahmen
      // Frontebene des Scheinwerfers = Karosserie auf Höhe der Lampenmitte (+ pod Voxel vorstehend)
      let zP = 0;
      for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) if (recess(Math.abs(X(ix)), Y(iy)) && Math.abs(Y(iy) - (lp.top - GRID.length * V / 2)) < V) zP = Math.max(zP, frontOf(ix, iy));
      zP += lp.pod;
      for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
        const q = recess(Math.abs(X(ix)), Y(iy)); if (!q) continue;
        const izF = frontOf(ix, iy); if (izF < 0 || izF > zP) continue;   // Kotflügel davor: bleibt Karosserie
        for (let iz = izF; iz < zP - 1; iz++) reg[I(ix, iy, iz)] = reg[I(ix, iy, iz)] || 1;
        reg[I(ix, iy, zP - 1)] = 100 + q.back;
        reg[I(ix, iy, zP)] = 100 + C.LENS;
        if (q.bulge) reg[I(ix, iy, zP + 1)] = 100 + C.LENS;
      }
    } else
    for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
      const ax = Math.abs(X(ix)), y = Y(iy), q = recess(ax, y);
      if (!q) continue;
      const izF = frontOf(ix, iy); if (izF < 0) continue;
      const zB = q.glass && !lp.perCell ? zMin[ix] - Math.round(q.d / r) : izF - Math.round(q.d / r);
      const nd = izF - zB;
      for (let k = 0; k < nd; k++) reg[I(ix, iy, izF - k)] = 0;
      reg[I(ix, iy, izF - nd)] = 100 + (q.lens ? C.LENSG : q.back);
      if (q.lens) reg[I(ix, iy, izF - nd + 1)] = 100 + C.LENSG;               // Linse steht 1 Voxel aus dem Gehäuseboden
      if (q.glass) reg[I(ix, iy, izF)] = 100 + C.LENS;                        // durchgehende Glasscheibe bündig vorne
      if (q.bulge && izF + 1 < GZ && !reg[I(ix, iy, izF + 1)]) reg[I(ix, iy, izF + 1)] = 100 + C.LENS; // gewölbtes Glas (964)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!recess(Math.abs(X(ix + dx)), Y(iy + dy))) walls.push([ix + dx, iy + dy, izF - nd + 1, izF - 1, ix, iy, izF, q.back]);
    }
    // Innenwände der Vertiefungen: je tiefer, desto dunkler (Schatten)
    for (const [wx, wy, z0w, z1w, cx, cy, izF, back] of walls) for (let iz = z0w; iz <= z1w; iz++) if (inG(wx, wy, iz) && reg[I(wx, wy, iz)] && !reg[I(cx, cy, iz)] && reg[I(wx, wy, iz + 1)] && (wy < cy || (inG(wx, wy + 1, iz) && reg[I(wx, wy + 1, iz)]))) {
      const v = reg[I(wx, wy, iz)], deep = izF - iz;
      if (v === 1 || v === 100 + C.TRIM || v === 100 + C.HOUSING) reg[I(wx, wy, iz)] = 100 + (back !== C.INTAKE ? (deep >= 2 ? C.INTAKE : C.HOUSING) : deep >= 1 ? C.INTAKE : C.GAP);
    }
  }
  // Neue Flügel erst jetzt: Leuchten, Schriftzüge und Kennzeichen sitzen am Blech statt am Flügel, Lochplatten stehen dahinter. 964 ohne Deckel: Flügel fehlt mit
  if ([...LACK_WINGS, 'bogen', 'alu', 'clubsport', 'rahmen'].includes(ws) && !(st.noHood && b.lidWing && ws !== 'rahmen')) newWing();
  // Motorraum-Details (nur ohne Haube sichtbar): Kühler, Spritzwand, Bremskraftverstärker, Batterie, Behälter
  if (bay) {
    const sideZ = (zz) => topAt(b, zz);
    if (bayKind === 'front') {
      // Kühler, Schlossträger und Lüfter kommen erst nach dem Einpassen des Motors (Kühler rückt bei langen Motoren vor)
      const zb = bay[0] + 0.02, tw = sideZ(zb + 0.1);
      boxM(0, b.wandW ?? planHW(b, zb) - 0.12, tw - 0.22, tw - 0.02, zb, zb + 0.06, C.TRIM, true); // Spritzwand-Dämmung
      for (let a = 0; a < Math.PI * 2; a += 0.2) for (let rr = 0; rr <= 0.1; rr += r * 0.8) // Bremskraftverstärker (Fahrerseite)
        boxM(0.42 + Math.cos(a) * rr, 0.42 + Math.cos(a) * rr, tw - 0.2 + Math.sin(a) * rr, tw - 0.2 + Math.sin(a) * rr, zb + 0.06, zb + 0.16, C.TRIM, false);
      boxM(0.38, 0.46, tw - 0.24, tw - 0.16, zb + 0.16, zb + 0.3, C.CHROME, false); // Hauptbremszylinder
      const zt = b.L - 0.72, tt = sideZ(zt);
      boxM(-0.62, -0.4, tt - 0.32, tt - 0.12, zt, zt + 0.2, C.TRIM, false);       // Batterie
      boxM(-0.6, -0.56, tt - 0.12, tt - 0.09, zt + 0.02, zt + 0.06, C.CALIPER, false);
      boxM(-0.46, -0.42, tt - 0.12, tt - 0.09, zt + 0.02, zt + 0.06, C.TRIM, false);
      boxM(0.42, 0.56, tt - 0.3, tt - 0.12, zt, zt + 0.14, C.PLATE, false);       // Kühlwasser-Ausgleichsbehälter
      boxM(0.47, 0.51, tt - 0.12, tt - 0.09, zt + 0.05, zt + 0.09, C.TRIM, false);
      boxM(0.4, 0.5, tt - 0.32, tt - 0.16, zt + 0.22, zt + 0.32, C.WHITE, false);  // Scheibenwasser
      boxM(0.43, 0.47, tt - 0.16, tt - 0.13, zt + 0.25, zt + 0.29, C.TITAN, false);
    } else {
      const zw = bayKind === 'mid' ? bay[1] - 0.04 : bay[1] - 0.02, tw = sideZ(zw);
      boxM(0, Math.min(planHW(b, zw) - 0.12, b.lidWing ? lidHW(zw) : 9), 0.14, tw - 0.03, zw - 0.05, zw, C.TRIM, true); // Trennwand zum Innenraum
    }
  }
  // ---------- Tuning-Optik am Auto ----------
  const engL = (ENGINES[st.engineId] || {}).layout || 'I4';
  // Oberstes Karosserie-Voxel einer Spalte (für Schlitze/Hutzen auf der Haube)
  const topCell = (ix, iz) => { for (let iy = GY - 1; iy >= 0; iy--) if (reg[I(ix, iy, iz)] === 1) return iy; return -1; };
  const IXc = (x) => cell(x + GX * r / 2), IZc = (z) => cell(z + PAD);
  // A) Echte Öffnungen vorn: Ladeluftkühler hinter der Stoßstange (Tuning-Turbo) bzw. Drift-Schürze
  if (kit && !KF && !b.frontRecess && (st.turboKind || st.front === 'drift')) {
    const ic = !!st.turboKind, drift = st.front === 'drift';
    const hole = (ax, y) => {
      if (y > 0.07 && y < (b.grille === 'mouth' ? 0.26 : 0.2) && ax < W2k - (drift ? 0.36 : 0.3)) return [3, ic ? 'ic' : 'mesh'];
      if (drift && y > 0.08 && y < 0.2 && ax > W2k - 0.3 && ax < W2k - 0.16) return [2, 'mesh'];
      return null;
    };
    const carved = new Set(), walls = [];
    for (let iy = 1; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
      const q = hole(Math.abs(X(ix)), Y(iy)); if (!q) continue;
      let izF = -1;
      for (let iz = GZ - 1; iz > GZ / 2; iz--) { const v = reg[I(ix, iy, iz)]; if (v === 1) { izF = iz; break; } if (v) break; }
      if (izF < 0) continue;
      const [d, kind] = q;
      for (let k = 0; k < d; k++) reg[I(ix, iy, izF - k)] = 0;
      reg[I(ix, iy, izF - d)] = 100 + (kind === 'ic' ? (iy % 2 ? C.IC : C.GRILLE) : ((ix + iy) % 2 ? C.GRILLE : C.TRIM));
      carved.add(ix + ',' + iy); walls.push([ix, iy, izF - d + 1, izF]);
    }
    for (const [ix, iy, za, zb] of walls) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (carved.has(ix + dx + ',' + (iy + dy))) continue;
      for (let iz = za; iz <= zb; iz++) if (inG(ix + dx, iy + dy, iz) && reg[I(ix + dx, iy + dy, iz)] === 1) reg[I(ix + dx, iy + dy, iz)] = 100 + C.INTAKE;
    }
  }
  // B) Haube: Kiemen (echte Schlitze) und Ram-Air-Hutze
  const hoodBay = bayKind === 'front' && !bay;
  if (kit && st.hoodStyle === 'vents' && hoodBay) {
    for (let z = z3 + 0.36; z <= Math.min(b.L - 0.45, z3 + 0.7); z += r * 2) for (let ax = 0.14; ax <= 0.44; ax += r) for (const sx of [1, -1]) {
      const ix = IXc(sx * ax), iz = IZc(z), iy = topCell(ix, iz);
      if (iy < 2) continue;
      reg[I(ix, iy, iz)] = 0; reg[I(ix, iy - 1, iz)] = 100 + C.GRILLE;
    }
  }
  if (kit && st.hoodStyle === 'scoop' && hoodBay) {
    const za = z3 + 0.22, zb = Math.min(b.L - 0.32, z3 + 0.66);
    for (let z = za; z <= zb; z += r) {
      const t = topAt(b, z), h = 0.05 + 0.07 * (z - za) / (zb - za), front = z > zb - r;
      for (let x = 0; x <= 0.24; x += r) for (let y = t - 0.06; y <= t + h; y += r) {
        const open = front && x < 0.17 && y > t && y < t + h - r;
        put(x, y, z, open ? C.GRILLE : upper); put(-x - 1e-4, y, z, open ? C.GRILLE : upper);
      }
      if (front) for (let x = 0; x < 0.17; x += r) for (let y = t; y < t + h - r; y += r) { put(x, y, z - r, C.GRILLE); put(-x - 1e-4, y, z - r, C.GRILLE); }
    }
  }
  // Weitere Haubenformen: Lufteinlässe (Cowl-Induction, NACA, Doppelhutze) und Luftauslässe (GT-Entlüfter)
  const hz0 = z3 + 0.12, hz1 = b.L - 0.32;                                         // Haubenbereich (vorn bis Schlossträger)
  const carve = (x, z, depth, bottomId) => {                                         // Haubenhaut an (x, z) um depth Voxel vertiefen
    const ix = IXc(x), iz = IZc(z), iy = topCell(ix, iz); if (iy < 3 || !inLid(Math.abs(X(ix)), Zp(iz))) return;
    for (let k = 0; k < depth; k++) reg[I(ix, iy - k, iz)] = 0;
    reg[I(ix, iy - depth, iz)] = 100 + bottomId;
  };
  if (kit && st.hoodStyle === 'cowl' && hoodBay) {
    // Cowl-Induction: Buckel in der Mitte, steigt zur Scheibe hin an, hinten offen (saugt Luft vor der Scheibe an)
    const za = hz0, zb = Math.min(hz1, za + 0.75), hw = 0.32;
    for (let z = za; z <= zb; z += r) {
      const u = 1 - (z - za) / (zb - za), t = topAt(b, z);                           // u = 1 an der Scheibe
      const hMax = 0.03 + 0.06 * Math.min(1, u * 1.6) * (z < zb - 0.08 ? 1 : (zb - z) / 0.08 + 0.2);
      for (let x = r / 2; x <= hw; x += r) {
        const h = hMax * (1 - (x / hw) ** 4);
        for (let y = t - r; y <= t + h; y += r) {
          const open = z < za + r * 1.5 && x < hw - 0.07 && y > t && y < t + h - r;
          put(x, y, z, open ? C.GRILLE : upper); put(-x - 1e-4, y, z, open ? C.GRILLE : upper);
        }
      }
    }
  }
  if (kit && st.hoodStyle === 'naca' && hoodBay) {
    // Zwei NACA-Einlässe: vorn schmal und flach, nach hinten breiter und tiefer, hinten die dunkle Öffnung
    const za = z3 + 0.3, zb = Math.min(hz1 - 0.05, za + 0.42);
    for (const sx of [1, -1]) for (let z = za; z <= zb; z += r) {
      const u = (zb - z) / (zb - za);                                                // 0 vorn … 1 hinten
      const w = 0.025 + 0.085 * u * u, depth = 1 + Math.round(u * 2);
      for (let x = -w; x <= w; x += r) carve(sx * 0.27 + x, z, depth, u > 0.92 ? C.GRILLE : C.TRIM);
    }
  }
  if (kit && st.hoodStyle === 'gt' && hoodBay) {
    // GT-Entlüfter: großes Lamellenfeld in der Mitte (Schlitze mit erhabenen Stegen) + seitliche Kiemen über den Rädern
    const za = Math.max(hz0 + 0.2, zF - 0.25), zb = Math.min(hz1 - 0.04, za + 0.34);
    let row = 0;
    for (let z = zb; z >= za; z -= r, row++) for (let x = -0.3; x <= 0.3; x += r) {
      if (Math.abs(x) > 0.3 - r * 0.5) continue;
      if (row % 3 === 0) { const ix = IXc(x), iz = IZc(z), iy = topCell(ix, iz); if (iy > 2) reg[I(ix, iy + 1, iz)] = 100 + C.TRIM; } // Steg
      else carve(x, z, 2, C.GRILLE);
    }
    for (const sx of [1, -1]) for (let z = zF - 0.18; z <= zF + 0.18; z += r * 2) for (let ax = 0.5; ax <= 0.62; ax += r) carve(sx * ax, z, 1, C.GRILLE);
  }
  if (kit && st.hoodStyle === 'dual' && hoodBay) {
    // Doppelhutze: zwei kleine, vorn offene Hutzen links und rechts
    const za = z3 + 0.3, zb = Math.min(hz1 - 0.04, za + 0.36);
    for (const sx of [1, -1]) for (let z = za; z <= zb; z += r) {
      const t = topAt(b, z), h = 0.06 + 0.06 * (z - za) / (zb - za), front = z > zb - r;
      for (let x = -0.1 + r / 2; x <= 0.1; x += r) for (let y = t - r; y <= t + h; y += r) {
        const open = front && Math.abs(x) < 0.07 && y > t && y < t + h - r;
        put(sx * 0.3 + x, y, z, open ? C.GRILLE : upper);
      }
      if (front) for (let x = -0.065; x <= 0.065; x += r) for (let y = t; y < t + h - r; y += r) put(sx * 0.3 + x, y, z - r, C.GRILLE);
    }
  }
  // Wo der Motor sitzt (für Lader und Zoomies durch Haube/Motordeckel)
  const engZ = bayKind === 'front' ? [z3 + 0.25, b.L - 0.4] : bayKind === 'mid' ? [0.4, z0 - 0.12] : [0.25, z0 - 0.2];
  const engC = (engZ[0] + engZ[1]) / 2;
  const surf = (za, zb) => { let m = 9; for (let z = za; z <= zb; z += r) m = Math.min(m, topAt(b, z)); return m; };
  // C) Roots-Lader schaut aus der Haube: Gehäuse mit Rippen, Riemenscheibe, Hutze (Maße nach 4-71/6-71/8-71)
  const roots = { r471: [0.34, 0.22, 0.1, 0.14], r671: [0.44, 0.26, 0.13, 0.2], r871: [0.5, 0.28, 0.15, 0.22] }[kit && !bay && !pokeOnly && !opts._noPoke ? st.compKind : ''];
  if (roots) {
    const [len, w, ch, hh] = roots, za = engC - len / 2, zb = engC + len / 2, base = surf(za, zb), tMax = Math.max(topAt(b, za), topAt(b, zb));
    const top = tMax + ch;
    fillM(0, w / 2, base - 0.06, top, za, zb, (x, y, z) => (y > top - r && cell(z) % 2 ? C.CHROME : C.BLOWER));
    for (let y = base; y <= top - 0.05; y += r) for (let x = 0; x <= 0.05; x += r) { put(x, y, zb + r, C.TRIM); put(-x - 1e-4, y, zb + r, C.TRIM); } // Riemen
    fillM(0, 0.07, top - 0.12, top - 0.02, zb + r, zb + r, (x, y) => (Math.hypot(x, y - (top - 0.07)) < 0.06 ? C.CHROME : 0)); // Riemenscheibe
    if (st.compKind === 'r871') {
      // zwei Vergaser + Bugcatcher-Hutze mit Gitter vorn
      for (const cz of [engC - 0.1, engC + 0.1]) fillM(0, 0.08, top, top + 0.1, cz - 0.07, cz + 0.07, () => C.CHROME);
      const ha = engC - 0.16, hb = engC + 0.16;
      fillM(0, w / 2, top + 0.1, top + 0.1 + hh, ha, hb, (x, y, z) => (z > hb - r && x < w / 2 - r && y > top + 0.1 + r && y < top + 0.1 + hh - r ? ((cell(x) + cell(y)) % 2 ? C.GRILLE : C.CHROME) : C.BLOWER));
    } else {
      // Hutze: nach vorn offen, Klappen (Butterfly) beim 6-71
      const ha = engC - len * 0.32, hb = engC + len * 0.32, hw = w * 0.4;
      fillM(0, hw, top, top + hh, ha, hb, (x, y, z) => {
        const ht = top + hh * (0.55 + 0.45 * (z - ha) / (hb - ha));
        if (y > ht) return 0;
        if (z > hb - r && x < hw - r && y > top + r && y < ht - r) return st.compKind === 'r671' && cell(y) % 2 ? C.CHROME : C.GRILLE;
        return y > ht - r ? C.CHROME : C.TRIM;
      });
    }
  }
  // D) Riesen-Turbo schaut durch ein Loch in der Haube (Verdichter mit rotem Pilzfilter nach vorn)
  if (kit && !bay && !pokeOnly && !opts._noPoke && st.turboKind === 't42' && bayKind === 'front') {
    const tz = engC, t = topAt(b, tz), tx = 0.3, cy = t + 0.02, R = 0.12;
    fillM(tx - 0.18, tx + 0.18, t - 0.04, t + 0.01, tz - 0.18, tz + 0.18, (x, y, z) => { const d = Math.hypot(x - tx, z - tz); return d < R + 0.05 && d > R - 0.01 ? C.GAP : 0; }, false);
    fillM(tx - 0.08, tx + 0.08, t - 0.08, cy + R, tz - R, tz + R, (x, y, z) => (Math.hypot(y - cy, z - tz) < R ? (Math.abs(x - tx) < 0.03 ? C.TURBC : C.CHROME) : 0), false);
    for (let z = tz; z <= tz + 0.3; z += r) fillM(tx - 0.05, tx + 0.05, cy - 0.05, cy + 0.05, z, z, (x, y) => (Math.hypot(x - tx, y - cy) < (z > tz + 0.18 ? 0.065 : 0.045) ? (z > tz + 0.18 ? ((cell(z) % 2) ? C.FILTER : C.CHROME) : C.CHROME) : 0), false);
  }
  // E) Auspuff: Serie je Auto (b.tips) oder Tuning-Anlage (st.exhaust)
  const tipStyle = st.exhaust || b.tips || (st.cyl === 8 ? 'v8' : st.turbo ? 'turbo' : 'single');
  // Außenradien wie im Hologramm (partsModel, TIP_R): groß genug, dass das Rohr bei 32 Voxel/m rund und hohl ist
  const tipSet = !st.exhaust && b.tipSet ? b.tipSet : { single: [[[0.5, 0.08]], [1]], dual1: [[[0.36, 0.08], [0.56, 0.08]], [1]], dual: [[[0.5, 0.062]], [1, -1]], titan: [[[0.48, 0.11]], [1]],
    quad: [[[0.36, 0.062], [0.56, 0.062]], [1, -1]], cannon: [[[0.45, 0.1]], [1]], center: [[[0.1, 0.062]], [1, -1]],
    v8: [[[0.36, 0.09], [0.56, 0.09]], [1, -1]], turbo: [[[0.5, 0.1]], [1, -1]], side: [[], []], stack: [[], []], zoomies: [[], []] }[tipStyle] || [[[0.5, 0.08]], [1]];
  const tipYm = (!st.exhaust && b.tipY) || 0.13, tipY = fine ? Math.round(tipYm / FR) * FR : tipYm, snapT = (v) => (fine ? Math.round(v / FR) * FR : v); // Mitte auf Voxelgrenze: Kreis symmetrisch
  const tipZ0 = (b.tipZ ?? 0) + (tipStyle === 'cannon' ? -0.15 : -0.09) - (KR ? Math.max(0, prof(KR.rear.prof, tipYm / yTR) - kitNoseR) : 0);
  if (KR && KR.rear.tipCut) for (const [tx, tr] of tipSet[0]) for (const sd of tipSet[1]) { // Ausschnitt in der Stoßstange um jedes Endrohr
    const c = KR.rear.tipCut;
    bore('B', (ix, iy) => { const dx = X(ix) - sd * tx, dy = Y(iy) - tipYm; return (KR.rear.tipBox ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy)) < tr + c ? { d: 0.14, back: () => C.INTAKE } : null; });
  }
  // Endrohre wie im Hologramm: Wand 1 Voxel, polierter Rand an der Öffnung, Rohr, Spannschelle, innen hohl mit Ruß in der Tiefe
  const serieTip = tipStyle === 'single' || tipStyle === 'dual1';
  if (!b.tipOwn || st.exhaust) for (const [tx0, tr] of tipSet[0]) for (const sd of tipSet[1]) { const tx = snapT(tx0); for (const y of cellsIn(tipY - tr, tipY + tr)) for (const x of cellsIn(sd * tx - tr, sd * tx + tr)) {
    const d = Math.hypot(x - sd * tx, y - tipY);
    if (d > tr + 0.004) continue;
    // Wand ohne Diagonal-Lücken: hohl nur, wenn alle vier Nachbarn noch im Rohr liegen (sonst sieht man schräg durch die Wand aufs Auto)
    const inR = (a, c) => Math.hypot(a - sd * tx, c - tipY) <= tr + 0.004;
    const wall = d > tr - tS * 1.05 || !fine || !inR(x + tS, y) || !inR(x - tS, y) || !inR(x, y + tS) || !inR(x, y - tS);
    for (const z of cellsIn(tipZ0, b.tipEnd ?? 0.06)) {
      const k = Math.floor((z - tipZ0) / tS + 1e-6);                  // Lage ab der Öffnung
      if (!wall) { if (k >= 4) tput(x, y, z, C.TRIM); continue; }     // innen hohl, Ruß ab der 5. Lage
      let id = k === 0 ? (serieTip ? C.DISC : C.CHROME) : k === 4 ? C.HUB : serieTip ? C.DISC : C.CHROME;
      if (tipStyle === 'cannon') id = k === 0 ? C.GOLD : z < tipZ0 + 0.07 ? C.GOLD : z < tipZ0 + 0.15 ? C.TITAN2 : C.TITAN; // angelaufenes Titan: gold → lila → blau
      if (tipStyle === 'titan') id = k === 0 ? C.CHROME : z < -0.03 ? C.TITAN2 : C.TITAN;
      tput(x, y, z, id);
    }
  } }
  // Rundes, hohles Rohr von p0 nach p1 (Teile-Auflösung): Wand 1 Voxel, Farbe je Lage col(u, Rand), offenes Ende mit Ruß.
  // Rohrenden (Auslässe) merken für die Fehlzündungs-Flamme im Spiel.
  const exOut = [];
  const tubeSeg = (p0, p1, R, col, open = true, hr = R - tS * 1.5, S = tS, tp = tput) => {
    const cellsIn = (a, b2) => { const out = []; for (let i = Math.floor(a / S); (i + 0.5) * S < b2; i++) out.push((i + 0.5) * S); return out; };
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], L = Math.hypot(dx, dy, dz), ux = dx / L, uy = dy / L, uz = dz / L;
    const lo = (k) => Math.min(p0[k], p1[k]) - R - S, hi = (k) => Math.max(p0[k], p1[k]) + R + S;
    for (const x of cellsIn(lo(0), hi(0))) for (const y of cellsIn(lo(1), hi(1))) for (const z of cellsIn(lo(2), hi(2))) {
      const qx = x - p0[0], qy = y - p0[1], qz = z - p0[2], t = qx * ux + qy * uy + qz * uz;
      if (t < 0 || t > L) continue;
      const d = Math.hypot(qx - t * ux, qy - t * uy, qz - t * uz);
      if (d > R + 0.004) continue;
      if (d < hr && fine) { if (!open) tp(x, y, z, col(t / L, false)); else if (t < L - 4 * S) tp(x, y, z, C.TRIM); continue; } // offen: innen hohl, Ruß in der Tiefe; zu: voll (kein Schwarz an Knicken)
      tp(x, y, z, col(t / L, t > L - S));
    }
    if (open) exOut.push([p1[0], p1[1], p1[2], ux, uy, uz]);
  };
  for (const [tx0] of tipSet[0]) for (const sd of tipSet[1]) exOut.push([sd * snapT(tx0), tipY, tipZ0, 0, 0, -1]);
  // Dünne Stahlrohre (3 × 3 Voxel in 48/m = Ø 6 cm, innen 1 Voxel hohl), achsparallel mit sauberem Knick
  const PS = fine ? FP : tS, ptp = fine ? pput : tput, vc = (v) => (Math.floor(v / PS) + 0.5) * PS, TR = 0.024; // ohne Eckvoxel: Querschnitt wie ein Plus, wirkt runder
  if (tipStyle === 'side') { // Straight Pipe: kommt vor dem rechten Hinterrad unter dem Schweller schräg nach außen/hinten raus
    const zs = vc(zR + WR + 0.36), yS = vc(0.125), R = 0.03, yU = Math.max(-2 * r, MIN_CLEAR - rideRef); // R 0,03: auch schräg ohne Lücken
    let xo = planHW(b, zs) + flare * 0.7;             // Außenkante der Karosserie (mit Schweller/Bodykit) an der Stelle messen
    for (let iz = cell(zs - 0.06 + PAD); iz <= cell(zs + 0.06 + PAD); iz++) for (let iy = cell(yS - R); iy <= cell(yS + R); iy++) for (let ix = GX - 1; ix >= 0; ix--)
      if (inG(ix, iy, iz) && reg[I(ix, iy, iz)]) { xo = Math.max(xo, X(ix) + r / 2); break; }
    tubeSeg([planHW(b, zs) - 0.2, yS, zs], [xo - 0.06, yS, zs], R, () => C.CHROME, false, 0.01, PS, ptp); tubeSeg([planHW(b, zs) - 0.2, yU + R, zs], [planHW(b, zs) - 0.2, yS + R, zs], R, () => C.CHROME, false, 0.01, PS, ptp);   // Bogen vom Unterboden-Rohr hoch
    { const xd = vc(xo - 0.1); tubeSeg([xd, yS, zs], [xd + 0.18, yS, zs - 0.18], R, () => C.CHROME, true, 0.016, PS, ptp); } // diagonal, Achse durch Voxelmitten: Loch sichtbar
  }
  const steel = (u, e) => (e ? C.CHROME : C.CHROME);
  if (tipStyle === 'stack') { // Hochrohre: unter der Stoßstange nach hinten, Knick, dann schräg nach hinten hoch übers Heck
    const yTop = vc(deckTop + (st.exStack ?? 0.3)), yb = vc(0.09), zs = vc(tipZ0 + 0.01);
    for (const sx of [1, -1]) { const x = vc(sx * 0.5);
      if (st.exStackFlat) { tubeSeg([x, yb, 0.12], [x, yb, zs - 0.14], TR, steel, true, 0.01, PS, ptp); continue; } // waagerecht nach hinten raus
      tubeSeg([x, yb, 0.12], [x, yb, zs - TR], TR, () => C.CHROME, false, 0.01, PS, ptp);
      for (const y of [yb + 0.05]) for (const dx of [-2, -1, 0, 1, 2]) for (const dz of [-2, -1, 0, 1, 2]) if (Math.abs(dx) === 2 || Math.abs(dz) === 2) if (Math.hypot(dx, dz) < 2.6) ptp(x + dx * PS, y, zs + dz * PS, C.HUB); // Schelle
      const lean = 0.24 * Math.min(1.3, (yTop - yb) / 0.95);   // gleiche Neigung bei jeder Länge
      tubeSeg([x, yb - TR, zs], [x, yTop, zs - lean], TR, steel, true, 0.01, PS, ptp);
    }
  }
  if (tipStyle === 'zoomies' && !opts._noPoke) {
    // Je Zylinder ein Rohr: senkrecht durch die Haube, dann Knick nach außen, offen mit Ruß. Haube hat je Rohr ein Loch.
    const nPer = engL === 'I6' ? 6 : engL === 'I5' ? 5 : engL === 'V8' ? 4 : engL === 'V6' || engL === 'B6' ? 3 : engL === 'ROT' || engL === 'B4' ? 2 : 4;
    const sides = engL === 'V8' || engL === 'V6' || engL === 'B6' || engL === 'B4' ? [1, -1] : [1];
    const span = Math.min(engZ[1] - engZ[0] - 0.1, nPer * 0.12);
    for (const sx of sides) for (let i = 0; i < nPer; i++) {
      // Zoomies in Teile-Auflösung 32 Voxel/m (Julius): 3 × 3 Voxel, Mitte hohl
      const v32 = (v) => (Math.floor(v / tS) + 0.5) * tS, ZR = fine ? 0.036 : r * 0.6;
      const pz = v32(engC - span / 2 + (i + 0.5) * span / nPer), t = topAt(b, pz), x = v32(sx * 0.26), yc = v32(t + 0.12);
      tubeSeg([x, t - 0.14, pz], [x, yc, pz], ZR, () => C.CHROME, false, 0.01);
      tubeSeg([x, yc, pz], [x + sx * 0.1, yc, pz], ZR, steel, true, 0.01);
      if (!bay) fillM(x - 0.1, x + 0.1, t - 0.05, t, pz - 0.1, pz + 0.1, (xx, y, z) => (Math.max(Math.abs(xx - x), Math.abs(z - pz)) < ZR + 0.025 ? C.GAP : 0), false);
    }
  }
  // F) Nitro-Flaschen: Pickup auf der Ladefläche, sonst im Kofferraum (in Garage/Laden mit offenem Deckel)
  const bottles = kit && st.nitroBottles ? st.nitroBottles : null;
  let nitroAt = null;   // Mitte der Nitro-Flaschen (Karosserie-Koordinaten, vor zc)
  let trunkTr = null;   // Kofferraum-Bereich (für den aufklappbaren Deckel)
  let trunkAt = null;   // Ladeboden-Mitte (x, y, z), Seite (-1 = hinten, 1 = vorn), Ladefläche? – für Lieferungen (story/lieferung.js)
  if ((bottles && (b.bed || showcase)) || (opts.kofferraum && kit)) {
    const [lb, cnt] = bottles ? bottles[0] : [0, 0];
    const D = lb <= 5 ? 0.133 : 0.178, LB = lb <= 5 ? 0.42 : lb <= 10 ? 0.53 : 0.68;
    let zc0, floorT;
    if (b.bed) { zc0 = b.bed[1] - 0.32; floorT = 0.5; }
    else {
      // Kofferraum gegenüber vom Motor; Deckel ab, Boden + Wände bleiben
      const tr = bayKind === 'front' ? [0.16, z0 - 0.08] : [z3 + 0.16, b.L - 0.22];
      const trW = (z) => Math.min(planHW(b, z) - 0.09, b.lidWing ? lidHW(z) : 9);   // 964: Kofferraum nur so breit wie die Haube
      zc0 = (tr[0] + tr[1]) / 2; floorT = topAt(b, zc0) - 0.36; trunkTr = tr;
      for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < tr[0] || z > tr[1]) continue; const hwz = trW(z);
        for (let iy = 0; iy < GY; iy++) { const y = Y(iy); if (y <= floorT) continue; for (let ix = 0; ix < GX; ix++) if (reg[I(ix, iy, iz)] === 1 && Math.abs(X(ix)) < hwz && !(lidSkin(Math.abs(X(ix)), y, z) && !inLid(Math.abs(X(ix)), z, trunkKind))) reg[I(ix, iy, iz)] = 0; } }
      for (let iz = 0; iz < GZ; iz++) { const z = Zp(iz); if (z < tr[0] || z > tr[1]) continue; for (let ix = 0; ix < GX; ix++) { if (Math.abs(X(ix)) >= trW(z)) continue; for (let iy = GY - 1; iy >= 0; iy--) if (Y(iy) <= floorT && reg[I(ix, iy, iz)]) { reg[I(ix, iy, iz)] = 100 + C.TRIM; break; } } } // Teppich: oberste verbliebene Lage
    }
    trunkAt = [0, floorT, zc0, !b.bed && bayKind !== 'front' ? 1 : -1, !!b.bed];
    // Flaschen aus derselben Bau-Funktion wie im Hologramm (partsModel.nitroBottleMesh), stehen auf dem Boden
    for (let k = 0; k < cnt; k++) partMeshes.push([nitroBottleMesh(lb, st.nitroHeater), 0, floorT, zc0 + (cnt === 2 ? (k - 0.5) * (D + 0.06) : 0)]);
    if (bottles) nitroAt = [0, floorT + D * 0.6, zc0];   // Blickpunkt für die Garagen-Kamera
  }
  // G) Federn/Federbeine in den Radhäusern (Farbe je Fahrwerk), Luftbälge beim Luftfahrwerk
  if (kit && fine) {
    const tW = tireW, wX = W2k + flare - 0.03 - tW / 2;
    for (const [az, cam] of [[zF, st.camberF || 0], [zR, st.camberR || 0]]) {
      const inner = wX - tW / 2 - 0.04 - Math.abs(Math.sin(cam)) * WR * 1.1, yW = WR - (st.rideStock ?? rideH); // feste Lage (Serienhöhe): Fahrhöhe und Spurplatten bewegen nur die Räder
      const yA = yW + 0.08, yB = yc + WR + AIR + 0.04;
      const cxS = inner - 0.06, czS = az - r / 2;
      // Federbein aus derselben Bau-Funktion wie im Hologramm (partsModel.strutMesh); oben nie durch Haube/Kotflügel
      const yTop = Math.min(yB - (b.bedCut && az === zR ? 0.06 : 0), topAt(b, czS) - 3 * r, b.strutTop ?? 9) - (b.strutLow ?? 0);   // Pickup: Radkasten auf der Ladefläche bleibt zu
      if (yTop - yA < 0.12) continue;
      const so = { air: st.airRide, adj: st.susAdj, stiff: st.susStiff, spring: st.springColor };
      for (const sx of [cxS, -cxS]) partMeshes.push([strutMesh(so, yTop - yA), sx, b.strutLow ? Math.min(yA, yTop - 11 / 32) : yA, czS]); // Mindesthöhe 10 Zellen + Bolzen: flache Kotflügel senken das ganze Bein
      // Rennachse: rote Querlenker unten und oben (um das Federbein herum), gleiche Bau-Funktion wie im Hologramm
      if (st.raceAxle) for (const s of [1, -1]) for (const up of [0, 1]) partMeshes.push([wishboneMesh(0.3, s, !!up), s * (inner + 0.03), yW + (up ? 0.12 : -0.08), czS]);
    }
  }
  if (police) { boxM(0.35, 0.42, 0.1, 0.5, b.L + 0.02, b.L + 0.1, C.TRIM); boxM(0, 0.42, 0.42, 0.48, b.L + 0.02, b.L + 0.1, C.TRIM); }

  // --- Motor in den Motorraum einpassen (Motorteile 32 Voxel/m). Regeln: nichts ragt durch Haube, Seitenwand
  // oder in die Reifen. Lader (poke) dürfen durch die Haube, dort bekommt die Haube ein Loch. Was sonst nicht
  // passt, wird innen abgeschnitten. Motorraum-Einbauten (Domlager, Batterie, Behälter …) weichen dem Motor.
  let engFit = null;
  const hoodHole = new Set();
  if ((bay || pokeOnly) && !_grid) {
    const bayZ = bay || (bayKind === 'front' ? [z3 + 0.12, b.L] : bayKind === 'mid' ? [0.3, z0 - 0.02] : [0, z0 - 0.04]);
    const front = bayKind === 'front', rot = b.quer ? -Math.PI / 2 : bayKind === 'mid' ? Math.PI / 2 : bayKind === 'rear' ? Math.PI : 0;
    const eOpt = { stage: st.engineStage, turboKind: st.turboKind, compKind: st.compKind, intake: st.intake, vorn: bayKind === 'rear' && !b.quer ? 2 : -Math.round(Math.sin(rot)) }; // vorn: Fahrtrichtung auf der x-Achse des Motors (Quermotor) oder 2 = −z (Heckmotor), dahin zeigt der Lader-Einlass
    let em = prepareEngine(st.engineId, eOpt);
    const cs = Math.round(Math.cos(rot)), sn = Math.round(Math.sin(rot));
    const eb = front ? [bayZ[0] - (b.quer ? 0.26 : 0.2), b.L - 0.43] : bayKind === 'rear' ? [0.3, bayZ[1]] : bayZ; // vorn darf der Motor ein Stück unter das Windlauf-Blech
    const lenZ = rot ? em.size.x : em.size.z;
    const hoodT = st.noHood ? 0.01 : 2 * r + 0.015;                            // Haube 2 Auto-Voxel dick + Luft
    const hoodIn = (x, z) => topAt(b, z) - (z > z3 || z < z0 ? (b.crown ?? 0.035) * (x / (b.W / 2)) ** 2 : 0) - hoodT;
    const tW = tireW, wX = W2k + flare - 0.03 - tW / 2, tireIn = wX - tW / 2 - (front ? 0.11 : 0.06); // vorn: Lenkeinschlag
    // Fahrwerk bewegt nur die Räder: der Motor richtet sich nach der festen Karosserie (tiefstes Fahrwerk) und
    // hält Abstand zum ganzen Radweg, damit er bei jeder Fahrwerkshöhe gleich sitzt.
    const yWb = WR - rideRef + 0.03, yWa = yWb - 0.25;
    const zA = front ? zF : zR;
    const sideIn = (z) => planHW(b, z) - 0.1;
    const inTire = (x, y, z) => Math.abs(x) > tireIn && Math.hypot(z - zA, y - Math.min(Math.max(y, Math.min(yWa, yWb)), Math.max(yWa, yWb))) < WR + 0.06;
    const floorY = MIN_CLEAR - rideRef + 0.005;                               // Unterkante Motor: ≥ 3 cm über der Straße beim tiefsten Fahrwerk
    // Einbauhöhe je Auto fest: alle Motoren (Serie und Swaps) sitzen gleich hoch, so hoch, dass der höchste
    // noch unter die Haube passt. Fahrwerk und Motorwahl ändern sie nicht. Was dabei unter die Bodenlinie käme
    // (Ölwanne, von oben nicht sichtbar), wird unten abgeschnitten.
    const mkey = [st.carId, st.noHood ? 1 : 0, WB.toFixed(3), bayKind].join('|');
    let mountY = ENG_MOUNT.get(mkey);
    if (mountY === undefined) {
      mountY = 0.2;
      for (const id of new Set([st.stockEngine || st.engineId, st.engineId, ...(st.swapIds || [])])) {
        if (!ENGINES[id]) continue;
        const m = prepareEngine(id, {}), lz = rot ? m.size.x : m.size.z;
        const a = eb[0] + lz / 2 + 0.02, c = Math.max(a, eb[1] - lz / 2);
        let room = -9;
        for (let i = 0; i <= 8; i++) {
          const zm = a + (c - a) * i / 8; let e = 9;
          m.each((x, y, z, poke) => { if (poke) return; const cx = x * cs + z * sn, cz = -x * sn + z * cs + zm; e = Math.min(e, hoodIn(cx, cz) - y - 0.5 * m.res); });
          room = Math.max(room, e);
        }
        mountY = Math.min(mountY, room);
      }
      ENG_MOUNT.set(mkey, mountY);
    }
    // Lage längs: alle Stellen im Motorraum durchprobieren, die mit dem wenigsten Abschneiden gewinnt
    // (bei Gleichstand möglichst weit zur Spritzwand = Frontmittelmotor wie bei echten Sportwagen)
    const zLo = eb[0] + lenZ / 2 + 0.02, zHi = Math.max(zLo, eb[1] - lenZ / 2);
    const fitAt = (zm, dx = 0, em_ = em) => {
      const em = em_;
      const toC = (x, z) => [x * cs + z * sn + dx, -x * sn + z * cs + zm];
      let e = 9;
      em.each((x, y, z, poke) => { if (poke && !st.noHood) return; const [cx, cz] = toC(x, z); e = Math.min(e, hoodIn(cx, cz) - y - 0.5 * em.res); });
      const want = e; e = mountY;
      let bad = 0;
      em.each((x, y, z, poke) => { const [cx, cz] = toC(x, z), cy = y + e; if ((!poke && !st.noHood && cy > hoodIn(cx, cz)) || Math.abs(cx) > sideIn(cz) || inTire(cx, cy, cz) || (front && cz > b.L - 0.27)) bad++; });
      return { zm, dx, ey: e, want, bad };
    };
    let best = null;
    const steps = Math.max(1, Math.round((zHi - zLo) / 0.04));
    for (let i = 0; i <= steps; i++) {
      const f = fitAt(zLo + (zHi - zLo) * (front ? i / steps : 1 - i / steps));
      if (!best || f.bad < best.bad - 20) best = f;
    }
    // Quer: großer Turbo auf einer Seite? Motor bis 8 cm zur anderen Seite schieben, wenn das weniger abschneidet
    for (const dx of [0.04, -0.04, 0.08, -0.08]) { const f = fitAt(best.zm, dx); if (f.bad < best.bad - 40) best = f; }
    // Luftkasten/Filter würden im Rad, vor dem Kühler oder in der Haube stecken? Dann nach hinten, innen, oben rücken
    // (wie beim echten Einbau), statt sie halb abzuschneiden. Trompeten sitzen fest auf dem Kopf.
    if (st.intake && st.intake !== 'itb' && best.bad > 0) {
      const key = [mkey, st.engineId, st.engineStage, st.turboKind, st.compKind, st.intake, best.zm.toFixed(3), best.dx].join('|');
      let sh = INTAKE_SHIFT.get(key);
      if (sh === undefined) {
        sh = null; let lo = best.bad;
        for (const dz of st.intake === 'cold' ? [0, -6, -12, -18, -24, -30, -36] : [0, -6, -12, -18, -24]) for (const dx of [0, 6]) for (const dy of st.intake === 'cold' ? [0, 4, 8] : [0, 4]) {
          if (!dz && !dx && !dy) continue;
          const f = fitAt(best.zm, best.dx, prepareEngine(st.engineId, { ...eOpt, intakeShift: [dx, dy, dz] }));
          if (f.bad < lo - 4) { lo = f.bad; sh = [dx, dy, dz]; }
        }
        INTAKE_SHIFT.set(key, sh);
      }
      if (sh) { em = prepareEngine(st.engineId, { ...eOpt, intakeShift: sh }); best = fitAt(best.zm, best.dx); }
    }
    // Trompeten stoßen an die Haube? Dann kürzer bauen statt oben abschneiden (ganze Trichter mit Rand bleiben sichtbar)
    if (st.intake === 'itb' && best.bad > 0) {
      const key = [mkey, st.engineId, st.engineStage, st.turboKind, st.compKind, 'itb', best.zm.toFixed(3), best.dx].join('|');
      let tr = INTAKE_SHIFT.get(key);
      if (tr === undefined) {
        tr = 0; let lo = best.bad;
        for (const k of [2, 4, 6]) { const f = fitAt(best.zm, best.dx, prepareEngine(st.engineId, { ...eOpt, itbTrim: k })); if (f.bad < lo - 4) { lo = f.bad; tr = k; } }
        INTAKE_SHIFT.set(key, tr);
      }
      if (tr) { em = prepareEngine(st.engineId, { ...eOpt, itbTrim: tr }); best = fitAt(best.zm, best.dx); }
    }
    const zMid = best.zm, dxE = best.dx, ey = best.ey, eyWant = best.want;
    const toCar = (x, z) => [x * cs + z * sn + dxE, -x * sn + z * cs + zMid];
    // Abschneiden, was nicht passt; Loch-Stellen für die Haube sammeln
    let zFront = -9;
    const occ = new Map(), cut = { bottom: 0, top: 0, side: 0, tire: 0, front: 0, poke: 0, n: 0, byId: {} };
    em.each((x, y, z, poke, k, vid) => {
      const [cx, cz] = toCar(x, z), cy = y + ey;
      const over = !st.noHood && cy > hoodIn(cx, cz);
      cut.n++;
      const why = over && !poke ? 'top' : cy - 0.5 * em.res < floorY ? 'bottom' : Math.abs(cx) > sideIn(cz) ? 'side' : inTire(cx, cy, cz) ? 'tire' : front && cz > b.L - 0.27 ? 'front' : null;
      if (why) { cut[why]++; (cut.byId[vid] ??= {})[why] = (cut.byId[vid][why] || 0) + 1; em.drop(k); return; } // byId: welche Teile (Farbe) wo abgeschnitten (Prüfansicht)
      if (pokeOnly && !over) { em.drop(k); return; }                       // Haube zu: nur was durchschaut
      if (over) cut.poke++;
      if (cz > zFront) zFront = cz;
      const ix = cell(cx + GX * r / 2), iy = cell(cy), iz = cell(cz + PAD);
      if (over) { for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) hoodHole.add((ix + a) + ',' + (iz + c)); }
      const key = ix + ',' + iz, lo = occ.get(key);
      if (lo === undefined || iy < lo) occ.set(key, iy);
    });
    // Motor hat Vorrang: Einbauten in seinen Spalten (ab Motor-Unterkante) weichen; Außenhaut und Haube bleiben
    if (pokeOnly) for (const key of hoodHole) {                              // Loch in der geschlossenen Haube, Boden dunkel
      const [ix, iz] = key.split(',').map(Number), t = topAt(b, Zp(iz));
      if (!inLid(Math.abs(X(ix)), Zp(iz), bayKind)) continue;
      for (let iy = GY - 1; iy >= 0; iy--) { const k = I(ix, iy, iz); if (Y(iy) < t - 4 * r) break; if (reg[k] && reg[k] < 100) reg[k] = Y(iy) > t - 3 * r ? 0 : 100 + C.TRIM; }
    }
    if (!pokeOnly) for (const [key, lo] of occ) {
      const [ix, iz] = key.split(',').map(Number), z = Zp(iz), x = X(ix);
      if (Math.abs(x) > sideIn(z) - r) continue;
      for (let iy = lo; iy < GY; iy++) { if (Y(iy) > topAt(b, z) - 2 * r) break; const k = I(ix, iy, iz); if (reg[k]) reg[k] = 0; }
    }
    engFit = { em, ey, zMid, dx: dxE, rot, cut, ey0: eyWant, zFront };
  }
  if (bay && bayKind === 'front') {
    // Kühler sitzt 30 cm hinter der Front; ragt ein langer Motor weiter vor, rückt er bis 20 cm an die Front
    const zr = Math.min(b.L - 0.2, Math.max(b.L - 0.3, (engFit ? engFit.zFront : 0) + 0.075)), tr = topAt(b, zr) - 0.06, hwr = planHW(b, zr) - 0.24;
    boxM(0, hwr, 0.16, tr - 0.06, zr - 0.06, zr, C.GRILLE);          // Kühlernetz
    boxM(0, hwr, tr - 0.06, tr, zr - 0.08, zr + 0.02, upper);          // Schlossträger in Wagenfarbe
    if (!engFit || engFit.zFront < zr - 0.13) boxM(0, 0.24, 0.2, tr - 0.1, zr - 0.12, zr - 0.07, C.TRIM); // Lüfterzarge (nur wenn Platz)
  }

  // --- Farben/Details nach Lage und Sichtbarkeit ---
  // Anbauteile in Wagenfarbe (Bürzel, Hutzen …) sitzen auf der Karosserie auf: 1–2 Zellen Luft darunter (gewölbtes
  // Heckende) werden aufgefüllt, sonst sieht man eine fehlende Reihe. Nur breite Teile, dünne Endplatten bleiben frei.
  for (let iz = 0; iz < GZ; iz++) for (let iy = 3; iy < GY; iy++) for (let ix = 1; ix < GX - 1; ix++) {
    const v = reg[I(ix, iy, iz)];
    if (b.wingGap && Zp(iz) < 0.5) continue;   // 190 E: Luft unter dem Spoiler bleibt
    if (v !== 100 + upper || reg[I(ix, iy - 1, iz)] || reg[I(ix - 1, iy, iz)] !== v || reg[I(ix + 1, iy, iz)] !== v) continue;
    let k = 1; while (k <= 3 && !reg[I(ix, iy - k, iz)]) k++;
    const below = reg[I(ix, iy - k, iz)];
    if (k <= 3 && (below === 1 || below === v)) for (let j = 1; j < k; j++) reg[I(ix, iy - j, iz)] = v;
  }
  const g = new VoxGrid(GX, GY, GZ);
  const hl = b.hoodF - 0.09;
  const tl = b.deck - 0.07;
  const W2 = b.W / 2;
  // Folien/Designs auf Lackflächen (Akzentfarbe = C.LIV, zweite Farbe = C.LIV2)
  const DIG = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'],
    5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'] };
  const raceNo = String(((st.carId || 'x').split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 89) + 10);
  const hash3 = (a, b2, c) => { const h = Math.sin(a * 127.1 + b2 * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); };
  const liveryAt = (x, y, z, v, eT, eS, eF, eB, top) => {
    const ax = Math.abs(x), L = st.livery;
    if (!L) return 0;
    if (L === 'stripes') return (eT || eF || eB) && ax > 0.0625 && ax < 0.3125 ? C.LIV : 0;
    if (L === 'side') return v === 1 && eS && !eT && y > top * 0.42 && y < top * 0.42 + 0.11 && z > 0.25 && z < b.L - 0.3 ? C.LIV : 0;
    if (L === 'twotone') return v === 1 && !eT && y < top * 0.5 ? C.LIV : 0;
    if (L === 'camo') { const h = hash3(Math.floor(x / 0.25), Math.floor(y / 0.25), Math.floor(z / 0.25)); return h < 0.4 ? 0 : h < 0.75 ? C.LIV : C.LIV2; }
    if (L === 'checker') return v === 1 && y > top - 0.2 && inLid(ax, z) ? ((Math.floor(x / 0.125) + Math.floor(z / 0.125)) % 2 ? C.LIV2 : C.LABEL) : 0;
    if (L === 'carbonroof') return v === 2 && eT && z > z1 - 0.02 && z < z2 + 0.02 ? ((cell(x) + cell(z)) % 2 ? C.CARBON : C.CARBON2) : 0;
    if (L === 'flames') {
      // Flammenzungen laufen von der Front nach hinten: außen Akzentfarbe, innen Gelb
      if (v === 1 && eS && !eT && z > b.L * 0.38) {
        const u = (z - b.L * 0.38) / (b.L * 0.62), tong = 0.5 + 0.5 * Math.sin(z * 23) * Math.cos(z * 7.3);
        const amp = (0.07 + 0.24 * u) * (0.45 + 0.55 * tong), d = Math.abs(y - top * 0.56);
        return d < amp * 0.5 ? C.LIV2 : d < amp ? C.LIV : 0;
      }
      if (v === 1 && eT && z > z3 + 0.06) {
        const len = 0.22 + 0.5 * (0.5 + 0.5 * Math.sin(ax * 19 + 0.6)), back = b.L - z;
        return back < len * 0.55 ? C.LIV2 : back < len ? C.LIV : 0;
      }
      return 0;
    }
    if (L === 'number' && v === 1 && eS && !eT) {
      const zd = (doorR + doorF) / 2, yd = top * 0.52, d = Math.hypot(z - zd, y - yd);
      if (d > 0.25) return 0;
      // Ziffern 3×5 Voxel, auf beiden Seiten lesbar (rechts von außen gesehen = −z bzw. +z)
      const col = Math.round(((x > 0 ? zd - z : z - zd)) / r + 3.5), row = Math.round((yd - y) / r + 2);
      if (row >= 0 && row < 5 && col >= 0 && col < 7 && col !== 3) {
        const dg = DIG[raceNo[col < 3 ? 0 : 1]], cc = col < 3 ? col : col - 4;
        if (dg[row][cc] === '1') return C.LIV2;
      }
      return C.LABEL;
    }
    return 0;
  };
  const inCircle = (ax, y, cx, cy, rr) => Math.hypot(ax - cx, y - cy) < rr;
  const headAt = (ax, y) => {
    if (lampOn) return 0;
    switch (b.head) {
      case 'round': { const d = Math.hypot(ax - (W2 - 0.3), y - (hl - 0.11)); return d < 0.03 ? C.LED : d < 0.075 ? C.HEAD : d < 0.1 ? C.CHROME : 0; }
      case 'round2': { for (const cx of [W2 - 0.23, W2 - 0.44]) { const d = Math.hypot(ax - cx, y - (hl - 0.12)); if (d < 0.025) return C.LED; if (d < 0.065) return C.HEAD; if (d < 0.085) return C.CHROME; } return 0; }
      case 'slim': return ax > W2 - 0.48 && ax < W2 - 0.1 && y > hl - 0.1 && y < hl - 0.02 ? (y < hl - 0.08 ? C.LED : inCircle(ax, y, W2 - 0.22, hl - 0.06, 0.035) ? C.LED : C.HEAD) : 0;
      case 'blade': return ax > W2 - 0.56 && ax < W2 - 0.08 && y > hl - 0.08 && y < hl - 0.01 ? (y < hl - 0.055 ? C.LED : C.HEAD) : 0;
      case 'popup': return ax > W2 - 0.42 && ax < W2 - 0.12 && y > hl - 0.2 && y < hl - 0.15 ? (ax > W2 - 0.2 ? C.BLINK : C.LENS) : 0;
      case 'none': return 0;
      case 'f150': return !police && !traffic ? 0 : y > 0.42 && y < 0.88 && ax < 0.96 ? (y > 0.7 ? (ax > 0.68 ? C.BLINK : C.GRILLE) : ax > 0.7 ? C.HEAD : C.GRILLE) : 0;   // Polizei/Verkehr: grobe Leuchten
      case 'supraF': { // eingelassenes dunkles Gehäuse mit zwei runden Linsen nebeneinander (Fenrate-Vorbild)
        const yc0 = hl - 0.01, x0 = W2 - 0.68, x1 = W2 - 0.14;
        if (!(ax > x0 && ax < x1 && y > yc0 - 0.08 && y < yc0 + 0.07)) return 0;
        if (ax > x1 - 0.08 && y < yc0 - 0.04 + (ax - (x1 - 0.08)) * 0.6) return 0; // äußere Ecke rund
        for (const cx of [W2 - 0.52, W2 - 0.33]) { const d = Math.hypot(ax - cx, y - yc0); if (d < 0.028) return C.HEAD; if (d < 0.068) return C.CHROME; }
        return C.TRIM;
      }
      case 'tri': {
        if (!(ax > W2 - 0.5 && ax < W2 - 0.07 && y > hl - 0.12 && y < hl - 0.02)) return 0;
        for (const cx of [W2 - 0.15, W2 - 0.27, W2 - 0.39]) if (Math.hypot(ax - cx, y - (hl - 0.07)) < 0.04) return cx === W2 - 0.15 ? C.LED : C.HEAD;
        return C.LENS;
      }
      case 'frog': { const d = Math.hypot(ax - (W2 - 0.3), y - (hl + 0.02)); return d < 0.035 ? C.LED : d < 0.09 ? C.HEAD : d < 0.11 ? C.CHROME : 0; }
      case 'r34': {
        if (!(ax < W2 - 0.08 && y > hl - 0.14 && y < hl - 0.03 && ax > W2 - 0.52 + (hl - 0.03 - y) * 1.6)) return 0;
        return Math.hypot(ax - (W2 - 0.2), y - (hl - 0.085)) < 0.04 || Math.hypot(ax - (W2 - 0.34), y - (hl - 0.085)) < 0.035 ? C.LED : C.HEAD;
      }
      case 'rect': default: {
        if (ax > W2 - 0.44 && ax < W2 - 0.1 && y > hl - 0.18 && y < hl - 0.03) {
          if (inCircle(ax, y, W2 - 0.2, hl - 0.1, 0.05) || inCircle(ax, y, W2 - 0.34, hl - 0.1, 0.045)) return C.LED;
          if (y < hl - 0.15) return C.LED;
          return C.HEAD;
        }
        return 0;
      }
    }
  };
  const tailSum = [0, 0, 0, 0];
  const tailAt = (ax, y) => {
    switch (b.tail) {
      case 'round': { for (const cx of [W2 - 0.2, W2 - 0.4]) { const d = Math.hypot(ax - cx, y - (tl - 0.1)); if (d < 0.065) return C.TAIL; if (d < 0.065 + r * 1.05) return C.TRIM; } return 0; }
      case 'bar': if (y > tl - 0.12 && y < tl - 0.03 && ax < W2 - 0.05) return ax < 0.3 ? C.TAIL2 : (fine && Math.floor(ax / 0.0625) % 4 === 0 ? C.TAIL2 : C.TAIL); return 0;
      case 'tri3': {
        if (!(ax > W2 - 0.5 && ax < W2 - 0.1 && y > tl - 0.17 && y < tl - 0.02)) return 0;
        const u = (ax - (W2 - 0.5)) / 0.4 * 3; return u % 1 < Math.max(0.22, r * 1.05 / 0.4 * 3) || y < tl - 0.15 || y > tl - 0.04 ? C.CHROME : C.TAIL;
      }
      case 'supra': // rote Leuchten außen, schwarze Blende dazwischen
        if (y > tl - 0.13 && y < tl - 0.02 && ax < W2 - 0.08) return ax > W2 - 0.52 ? (ax > W2 - 0.2 && y < tl - 0.08 ? C.BLINK : C.TAIL) : C.TRIM;
        return 0;
      case 'none': return 0;
      case 'f150': return !police && !traffic ? 0 : ax > 0.86 && y > 0.5 && y < 0.82 ? (y < 0.6 ? C.REVERSE : C.TAIL) : 0;
      case 'round1': { const d = Math.hypot(ax - (W2 - 0.32), y - (tl - 0.1)); return d < 0.05 ? C.REVERSE : d < 0.11 ? C.TAIL : d < 0.11 + r * 1.05 ? C.TRIM : 0; }
      case 'oval': { const e = ((ax - (W2 - 0.3)) / 0.2) ** 2 + ((y - (tl - 0.1)) / 0.075) ** 2; return e < 1 ? (ax > W2 - 0.2 ? C.BLINK : ax < W2 - 0.4 ? C.REVERSE : C.TAIL) : 0; }
      case 'vert': if (ax > W2 - 0.16 && ax < W2 - 0.02 && y > 0.32 && y < tl - 0.02) return y < 0.45 ? C.REVERSE : C.TAIL; return 0;
      case 'rect': default: if (ax > W2 - 0.46 && ax < W2 - 0.04 && y > tl - 0.16 && y < tl - 0.03) return ax < W2 - 0.36 ? C.REVERSE : y > tl - 0.08 ? C.TAIL : C.TAIL2; return 0;
    }
  };
  const grilleAt = (ax, y, ix, iy) => {
    const pat = fine ? (b.grille === 'mesh' ? ((ix + iy) % 2 ? C.GRILLE : C.TRIM) : (iy % 2 ? C.GRILLE : C.CHROME)) : C.GRILLE;
    switch (b.grille) {
      case 'black': return ax < W2 - 0.1 && y > hl - 0.22 && y < hl - 0.01 ? (y > hl - 0.04 || y < hl - 0.2 ? C.CHROME : C.GRILLE) : 0;
      case 'big': return ax < W2 - 0.46 && y > hl - 0.3 && y < hl - 0.03 ? (ax > W2 - 0.52 ? C.CHROME : pat) : 0;
      case 'none': return 0;
      case 'mouth': return 0;
      case 'slot': return ax < W2 - 0.52 && y > hl - 0.09 && y < hl - 0.03 ? C.GRILLE : 0;
      case 'f150': return ax < W2 - 0.48 && y > hl - 0.3 && y < hl - 0.02 ? (ax > W2 - 0.54 || y > hl - 0.05 || y < hl - 0.27 || iy % 3 === 0 ? C.CHROME : C.GRILLE) : 0;
      case 'merc': if (ax < 0.24 && y > hl - 0.24 && y < hl + 0.02) return ax > 0.2 || y > hl - 0.02 || y < hl - 0.22 ? C.CHROME : (iy % 2 ? C.GRILLE : C.CHROME); return ax < W2 - 0.48 && y > hl - 0.16 && y < hl - 0.06 ? C.GRILLE : 0;
      case 'kidney': if (ax > 0.03 && ax < 0.2 && y > hl - 0.24 && y < hl - 0.01) return ax < 0.05 || ax > 0.18 || y > hl - 0.03 || y < hl - 0.22 ? C.CHROME : (ix % 2 ? C.GRILLE : C.TRIM); return ax < W2 - 0.1 && y > hl - 0.2 && y < hl - 0.04 ? C.GRILLE : 0;
      case 'mustang': if (ax < 0.09 && Math.abs(y - (hl - 0.13)) < 0.05) return C.CHROME; return ax < W2 - 0.08 && y > hl - 0.25 && y < hl - 0.02 ? (y > hl - 0.04 || y < hl - 0.23 || ax > W2 - 0.11 ? C.CHROME : C.GRILLE) : 0;
      default: return ax < W2 - 0.48 && y > hl - 0.17 && y < hl - 0.04 ? pat : 0;
    }
  };

  // z, an dem die Frontscheibe (Mitte) die Höhe y erreicht
  const wsZ = (y) => { let lo = z2, hi = z3; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (roofAt(b, m) > y) lo = m; else hi = m; } return lo; };
  // Innenraum: Bereich unter Dach/Scheiben, der ausgehöhlt wird
  const floorY = Math.max(0.24, yc - 0.02), mid = (z1 + z2) / 2;
  const cabinIn = (ax, y, z, v) => (!b.bed || b.form) && z > (b.hatch && v === 2 ? 0.1 : z0 + 0.05) && z < z3 && y > floorY && (v === 2 || (y > floorY && ax < planHW(b, z) - 0.12 && z > z0 + 0.1 && z < z3 - 0.06));
  const seatZ = b.seatZ ?? z1 - 0.05 + Math.min(0.35, (z2 - z1) * 0.25); // Vorderkante der Rückenlehne
  const interiorAt = (x, y, z) => {
    const ax = Math.abs(x);
    // Vordersitze
    if (ax > 0.16 && ax < 0.6) {
      if (z > seatZ && z < seatZ + 0.5 && y < floorY + 0.16) return C.SEAT;               // Sitzfläche
      if (z > seatZ - 0.12 && z < seatZ && y < floorY + 0.62 + (z - seatZ) * 0.5) return C.SEAT; // Lehne
      if (z > seatZ - 0.12 && z < seatZ - 0.02 && y > floorY + 0.5 && y < floorY + 0.74 && ax > 0.26 && ax < 0.5) return C.SEAT; // Kopfstütze
    }
    if (b.rearSeat && ax < 0.64) {                                                        // Rückbank mit Kopfstützen
      if (z > z1 + 0.08 && z < z1 + 0.5 && y < floorY + 0.16) return C.SEAT;
      if (z > z1 && z < z1 + 0.13 && y < floorY + 0.54) return C.SEAT;
      if (z > z1 && z < z1 + 0.09 && y < floorY + 0.68 && ax > 0.26 && ax < 0.5) return C.SEAT;
    }
    if (ax < 0.1 && z > seatZ && z < z3 - 0.2 && y < floorY + 0.2) return C.DASH; // Mittelkonsole
    // Armaturenbrett unter der Windschutzscheibe
    const dz = Math.max(z2, z3 - 0.38);
    if (z > dz && y < topAt(b, z) + 0.08 && y > topAt(b, z) - 0.22) return C.DASH;
    // Lenkrad (Fahrer links = +x)
    const sz = dz - 0.06;
    if (Math.abs(z - sz) <= r * 0.5) { const d = Math.hypot(x - 0.38, y - (topAt(b, z) + 0.02)); if (d < 0.17 && d > 0.17 - r * 1.2 || d < 0.04 || (d < 0.17 && Math.abs(y - (topAt(b, z) + 0.02)) < r * 0.6)) return C.TRIM; }
    if (z > sz && z < dz + r && Math.abs(x - 0.38) < r * 0.6 && Math.abs(y - (topAt(b, z) + 0.02)) < r * 1.1) return C.TRIM;   // Lenksäule
    return 0;
  };
  for (const [k, v] of keep) reg[k] = v;
  for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
    const v = reg[I(ix, iy, iz)];
    if (!v) continue;
    if (v >= 100) { g.set(ix, iy, iz, v - 100); continue; }
    const x = X(ix), y = Y(iy), z = Zp(iz), ax = Math.abs(x);
    const eF = !R(ix, iy, iz + 1), eB = !R(ix, iy, iz - 1), eT = !R(ix, iy + 1, iz);
    const eS = !R(ix + 1, iy, iz) || !R(ix - 1, iy, iz);
    const exposed = eF || eB || eT || eS || !R(ix, iy - 1, iz);
    if (!exposed) {
      // Innenraum hohl (Scheiben sind durchsichtig): Sitze, Armaturenbrett, Lenkrad
      if (cabinIn(ax, y, z, v)) { const id = interiorAt(x, y, z); if (id) g.set(ix, iy, iz, id); continue; }
      g.set(ix, iy, iz, v === 2 || (z > z0 && z < z3 && y < floorY + r && ax < planHW(b, z) - 0.12) ? C.INTERIOR : C.TRIM); continue;
    }
    const top = topAt(b, z);
    let id = upper;
    if (v === 1) {
      id = y > 0.42 || !police ? upper : C.PAINT;
      if (police && eS && y < top - 0.05 && z > doorR - 0.05 && z < doorF + 0.02) id = C.WHITE;
      if (Math.min(archEdge(z, y), cutEdge(z, y)) < r * (b.archTrim ?? 1.6) && ax > 0.5 && !(eT && (!kit || y > yc))) id = C.TRIM;
      const onShell = ax < planHW(b, z) + r * 1.5 || (kit && !st.boltOn && lipK(z, y) > 0 && !(sideKit && y < sideKit.h));   // Außenhaut der Serienkarosserie (nicht Schweller/Backen vom Bodykit)
      if (kit && ax > 0.5 && ax < faceX + 0.01 && archD(z, y) < WR + AIR + r * 1.6 && !(eT && y > yc)
        && [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, d]) => !R(ix + a, iy + c, iz + d) && inArch(Math.abs(X(ix + a)), 0, Zp(iz + d), Y(iy + c)))) id = C.TRIM;   // Radhaus innen immer dunkel
      // Schwarzes Schwellerband nur an Serien-Abschnitten, dort durchgehend bis zum Radlauf; Kit-Teile sind ganz lackiert
      if (y < (b.archTrim === 0 ? 0.04 : 0.1) && eS && (kit ? !kitZone(z) && !(b.archTrim === 0 && lipK(z, y) > 0.02) : onShell)) id = C.TRIM;
      // Front
      if (z > b.L - 0.24 && (eF || eT)) {
        const h = headAt(ax, y); const gr = grilleAt(ax, y, ix, iy);
        if (h) id = h; else if (gr) id = gr;
        else if (b.sideVent && !KF && eF && ((y > 0.1 && y < 0.24 && ax < W2 - 0.44) || (y > 0.1 && y < 0.27 && ax > W2 - 0.38 && ax < W2 - 0.31))) id = C.GRILLE; // Supra: breiter Einlass + kleine Öffnung außen
        else if (b.sideVent) { /* sonst Wagenfarbe */ }
        else if (!b.frontRecess && !KF && y < (b.grille === 'mouth' ? 0.3 : 0.2) && y > 0.05 && ax < W2 - (b.grille === 'mouth' ? 0.32 : 0.2) && eF) id = C.GRILLE;
        else if (eF && !KF && ax < 0.26 && y > 0.21 && y < 0.33 && !b.intakes && !b.frontRecess) id = fine && (ix * 7 + iy * 3) % 5 === 0 && ax < 0.22 && y > 0.23 && y < 0.31 ? C.PLATETXT : C.PLATE;
        if (b.intakes && !KF && eF && y < hl - 0.12 && y > 0.06 && ax > 0.25 && ax < W2 - 0.15) id = C.GRILLE;
      }
      // Heck
      if (z < (b.bedCut ? 0.23 : 0.22) && (eB || eT) && !(eT && z > 0.12)) {
        const tt = tailAt(ax, y);
        if (tt) id = tt;
        if (tt === C.TAIL && eB) { tailSum[0] += ax; tailSum[1] += y; tailSum[2] += z; tailSum[3]++; } // Mitte der Rückleuchte (für die Lichtquellen)
        else if (!b.form && eB && ax < 0.27 && y > tl - 0.33 && y < tl - 0.19) id = fine && (ix * 5 + iy * 3) % 4 === 0 && ax < 0.23 && y > tl - 0.31 && y < tl - 0.21 ? C.PLATETXT : C.PLATE;
        else if (eB && y < 0.2 && ax < W2 - 0.1 && b.intakes && !KR) id = C.GRILLE;
      }
      // Seite
      if (eS && !eT && fine && onShell && !b.form) {
        if (Math.abs(z - doorF) <= r * 0.5 && y > 0.1 && y < top - 0.02) id = C.GAP;
        if (Math.abs(z - doorR) <= r * 0.5 && y > 0.1 && y < top - 0.02) id = C.GAP;
        if (Math.abs(z - door2) <= r * 0.5 && y > 0.1 && y < top - 0.02) id = C.GAP;
        if (Math.abs(y - (top - 0.13)) <= r * 0.5 && z > doorR + 0.05 && z < doorR + 0.2) id = C.CHROME;
        if (b.doors === 4 && Math.abs(y - (top - 0.13)) <= r * 0.5 && z > door2 + 0.05 && z < door2 + 0.2) id = C.CHROME;
        if (z > b.L - 0.42 && z < b.L - 0.34 && Math.abs(y - (hl - 0.12)) < r && !lampOn) id = C.BLINK;
        if (x > 0 && z > zR + 0.48 && z < zR + 0.62 && y > top - 0.22 && y < top - 0.08 && (Math.abs(z - zR - 0.48) < r || Math.abs(z - zR - 0.62) < r || Math.abs(y - top + 0.22) < r || Math.abs(y - top + 0.08) < r)) id = C.GAP;
        if (b.intakes && z > zR + 0.32 && z < zR + 0.85 && y > 0.25 && y < top - 0.12 && ((iy + iz) % 2 || z < zR + 0.38)) id = C.GRILLE;
      }
      if (st.underglow && !police && !traffic && y < r * 1.5 && eS) id = C.NEON;
      if (eT && b.hoodLens && z > b.L - 0.42 && ax > W2 - 0.5 && ax < W2 - 0.1 && (b.L - z) > (ax - (W2 - 0.5)) * 0.35 + 0.08) id = C.LENS; // Supra: Scheinwerfer ziehen sich auf die Haube
      if (eT && fine && b.head === 'popup' && z > b.L - 0.62 && z < b.L - 0.16 && ax > W2 - 0.48 && ax < W2 - 0.1 && (z < b.L - 0.58 || z > b.L - 0.2 || ax < W2 - 0.44 || ax > W2 - 0.14)) id = C.GAP;
      if (eT && fine && !b.form) {
        if (Math.abs(z - (z3 + 0.07)) <= r * 0.5 && ax < lidHW(z) + r) id = C.GAP;
        if (id === upper && !inLid(ax, z) && (inLid(ax - r, z) || inLid(ax, z - r) || inLid(ax, z + r))) id = C.GAP;      // Haubenfuge
        if ((bayKind !== 'front' || (!b.bed && z0 > 0.3)) && id === upper && !inLid(ax, z, bayKind === 'front' ? 'rear' : bayKind) && (inLid(ax - r, z, bayKind === 'front' ? 'rear' : bayKind) || inLid(ax, z + r, bayKind === 'front' ? 'rear' : bayKind) || inLid(ax, z - r, bayKind === 'front' ? 'rear' : bayKind))) id = C.GAP; // Motordeckel-Fuge
        if (z > z3 && z < z3 + 0.05 && !b.darkLens) id = C.TRIM;
        if (Math.abs(z - (z0 - 0.06)) <= r * 0.5 && !b.bed && z0 > 0.3 && ax < lidHW(z) + r) id = C.GAP;
        if (b.bed && z < b.bed[1] + 0.02 && z > b.bed[0] - 0.02 && y < 0.55) id = C.TRIM;
      }
    } else {
      const roof = roofAt(b, z);
      let hwc = planHW(b, z) - 0.1 - (y - top) * (b.tumble ?? 0.3);
      if (b.dome) { const t = (y - top) / Math.max(0.05, b.roof - top); hwc = b.cabW ? b.cabW(y, top, planHW(b, z), z) + 0.04 : (b.cabProf ? planHW(b, z) * prof(b.cabProf, t) : (planHW(b, z) - 0.1) * (1 - 0.28 * t) * Math.sqrt(Math.max(0, 1 - t ** 4))) + 0.04; }
      const onRoof = y > roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2 - r * 1.2 && z > z1 - 0.02 && z < z2 + 0.02;
      id = C.GLASS;
      const eSw = eS && ax > hwc - 0.14; // echte Seitenfläche (nicht nur Stufe der Wölbung)
      if (b.form) id = FORMS[b.form].cabin(C, { ax, y, z, hwc: hwc - 0.04, eS, eT, top, r, roofId: st.blackRoof ? C.TRIM : upper, upper });
      else if (b.dome && eT && y > roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2 - 0.1 && z > z1 - 0.1 && z < z2 + 0.08) id = st.blackRoof ? C.TRIM : upper;
      else if (b.dome && !(eS && ax > hwc - 0.16 && z > z1 - 0.05 && z < z3)) id = z > z2 - 0.05 ? (ax > hwc * 0.74 ? upper : C.GLASS) : z < z1 ? (ax > hwc - 0.14 ? upper : C.GLASS) : y > roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2 - 0.1 ? upper : C.GLASS;
      else if (onRoof && eT) id = st.blackRoof ? C.TRIM : upper;
      else if (z > z2 && !eSw) id = ax > hwc - 0.08 ? upper : y < top + 0.05 ? C.TRIM : C.GLASS;
      else if (z < z1 && !eSw) id = ax > hwc - 0.12 ? upper : C.GLASS;
      else if (eSw || (eS && z >= z1 && z <= z2)) {
        if (y > roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2 - 0.07) id = upper;
        else if (y < top + (b.sill ?? 0.05)) id = b.sill ? upper : b.head === 'round2' ? C.CHROME : C.TRIM;
        else if (Math.abs(z - bPillar) < 0.05) id = C.TRIM;
        else if (z < z1 + 0.12 || z > z3 - 0.06) id = upper;
        else if (b.dome && z > wsZ(y) - 0.11) id = upper; // A-Säule entlang der Frontscheibe
        else id = C.GLASS;
      }
      if (b.softTop && !police && !traffic) { // Stoffverdeck: Dach, C-Säule und Rand dunkel, kleine Heckscheibe
        if ((onRoof && eT) || (eS && (y > roof - 0.07 || z < z1 + 0.12)) || (z < z1 && !eS && (ax > hwc - 0.2 || y < top + 0.08 || y > roof - 0.1))) id = C.CANVAS;
      }
      if (st.sunroof && eT && z > (z1 + z2) / 2 - 0.25 && z < (z1 + z2) / 2 + 0.25 && ax < 0.4) id = C.GLASS;
    }
    if (kit && fine) {
      // Verschraubte Overfender: schwarzer Kunststoff außerhalb der Original-Karosserie, Nieten im Bogen
      if (v === 1 && st.boltOn && ax > planHW(b, z) + (archEdge(z, y) < r * 1.6 ? -0.1 : 0.012)) {   // am Radlauf auch die Innenkante
        const zA = Math.abs(z - zF) < Math.abs(z - zR) ? zF : zR;
        const dy = Math.max(0, y - yc), ad = st.flareBox ? Math.max(Math.abs(z - zA), dy * 1.25) : Math.hypot(z - zA, dy);
        if (lipK(z, y) > 0.08) {
          id = C.TRIM;
          const ang = st.flareBox ? (Math.abs(z - zA) > (y - yc) * 1.25 ? y * 3 : z * 3) : y < yc ? (yc - y) * 3 : Math.atan2(y - yc, z - zA);
          const r0 = st.flareBox ? WR + AIR + 0.03 : WR + AIR + 0.06, r1 = st.flareBox ? WR + AIR + 0.09 : WR + AIR + 0.13;
          if (eS && ad > r0 && ad < r1 && ((ang / 0.32) % 1 + 1) % 1 < 0.34) id = C.DISC;
        }
      }
      if (id === upper) id = liveryAt(x, y, z, v, eT, eS, eF, eB, top) || id;
      if (v === 1 && st.hoodStyle === 'carbon' && eT && inLid(ax, z) && id === upper) id = (ix + iz) % 2 ? C.CARBON : C.CARBON2;
    }
    g.set(ix, iy, iz, id);
  }

  // Klappscheinwerfer (b.popup: NSX, RX-7): skin = Deckel eingeklappt (Karosseriehaut), unit = Kasten mit Leuchte in ausgeklappter Stellung
  const pop = b.popup && fine && !police && !traffic ? { skin: new Map(), unit: new Map(), lamp: new Map() } : null;
  if (b.form && !police && !traffic) FORMS[b.form].grooves({ b, fein: pput, F: b.vox24 ? LP : undefined, pop, upper, light: st.underglow ? 'led' : st.light.intensity > 60 ? 'xenon' : 'halogen', sideKit, g, reg, I, X, Y, Zp, GX, GY, GZ, PAD, r, C, KF, KR, inLid, pput: lput, lidOpen: !!bay, bodyIds: new Set([upper, C.LIV, C.LIV2, C.LABEL, C.CARBON, C.CARBON2]) });
  // Keine schwebenden Einzel-Voxel: hat ein Voxel keinen Flächennachbarn (z. B. Glas auf gewölbter Front, Stufen an
  // der A-Säule), wird die Lücke zum nächsten Voxel in Achsrichtung (bis 2 Zellen) mit seiner Farbe geschlossen, sonst fällt es weg.
  {
    const D6 = [[0, 0, -1], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 1, 0]];
    for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
      const v = g.get(ix, iy, iz); if (!v) continue;
      if (D6.some(([a, b2, c]) => g.get(ix + a, iy + b2, iz + c))) continue;
      let ok = false;
      for (const [a, b2, c] of D6) { if (g.get(ix + 2 * a, iy + 2 * b2, iz + 2 * c) || g.get(ix + 3 * a, iy + 3 * b2, iz + 3 * c)) { g.set(ix + a, iy + b2, iz + c, v); if (!g.get(ix + 2 * a, iy + 2 * b2, iz + 2 * c)) g.set(ix + 2 * a, iy + 2 * b2, iz + 2 * c, v); ok = true; break; } }
      if (!ok) g.set(ix, iy, iz, 0);
    }
  }
  { // Feine Einsätze, die in einem Karosserie-Voxel stecken, weglassen (sonst flimmern deckungsgleiche Flächen)
    const q = LP / r;
    for (const k of [...fineL.keys()]) { const [a, c, e] = k.split(','), v = g.get(Math.floor((+a + 0.5) * q) + GX / 2, Math.floor((+c + 0.5) * q), Math.floor((+e + 0.5) * q)); if (v && v !== C.LENS && v !== C.GLASS) fineL.delete(k); }
  }
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = rideH;
  group.add(body);
  const zc = zR + WB / 2;
  const offset = [-GX / 2 * r, 0, -PAD - zc];
  const fineMesh = (fm, yo, FR, zo = 0) => {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const pts = [];
    for (const [k, id] of fm) { const [a, b2, c] = k.split(',').map(Number); pts.push(a, b2, c, id); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b2); y1 = Math.max(y1, b2); z0 = Math.min(z0, c); z1 = Math.max(z1, c); }
    const fg = new VoxGrid(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1);
    for (let i = 0; i < pts.length; i += 4) fg.set(pts[i] - x0, pts[i + 1] - y0, pts[i + 2] - z0, pts[i + 3]);
    return geometriesToGroup(fg.mesh(pal, FR, [x0 * FR, yo + y0 * FR, z0 * FR + zo - zc]), { receiveShadow: false });
  };
  const popLamp = (s) => { const m = fineMesh(pop.lamp, pop.lampY, FR, pop.lampZ); m.position.x = s * pop.lampX + (pop.lampDx || 0); return m; };   // Leuchte im Klappscheinwerfer (32 Voxel/m)
  // Hinter Scheinwerferglas: Hohlraum, dahinter Chrom-Reflektor mit runden Leuchtmitteln
  if (!lampOn) {
    const lensList = [];
    for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) if (g.get(ix, iy, iz) === C.LENS) lensList.push([ix, iy, iz]);
    const isLens = (x, y, z) => inG(x, y, z) && g.get(x, y, z) === C.LENS;
    const lamp = (a, c) => Math.hypot(((a % 0.12) + 0.12) % 0.12 - 0.06, ((c % 0.12) + 0.12) % 0.12 - 0.06) < 0.042;
    for (const [ix, iy, iz] of lensList) {
      const front = iz > GZ / 2;
      const d = !R(ix, iy + 1, iz) ? [0, -1, 0] : !R(ix, iy, iz + (front ? 1 : -1)) ? [0, 0, front ? -1 : 1] : [X(ix) > 0 ? -1 : 1, 0, 0];
      for (let k = 1; k <= 2; k++) {
        const jx = ix + d[0] * k, jy = iy + d[1] * k, jz = iz + d[2] * k;
        if (!inG(jx, jy, jz) || isLens(jx, jy, jz)) continue;
        const n = g.get(jx, jy, jz);
        if (n !== C.TRIM && n !== upper && n !== C.INTERIOR && n !== C.LENS) break;
        const ax = Math.abs(X(jx)), on = d[1] ? lamp(ax, Zp(jz)) : d[2] ? false : lamp(Zp(jz), Y(jy));
        g.set(jx, jy, jz, k === 1 ? (on ? C.HEAD : 0) : (on ? C.HEAD : C.CHROME));
      }
    }
  }
  // Leuchten tönen / Folie: Leuchten-Voxel vorn und hinten bekommen eigene Farben. Glas wird dunkler und dichter; Lampen ohne
  // Glas davor werden selbst abgedunkelt, damit es bei jedem Auto gleich wirkt.
  // Vor der Raster-Ausgabe (_grid), weil Haube und Kofferraumdeckel in der Garage daraus gebaut werden.
  const headT = police || traffic ? 0 : st.headTint || 0, tailT = police || traffic ? 0 : st.tailTint || 0, film = police || traffic ? null : st.headFilm ?? null;
  if (headT || tailT || film != null) {
    const GL = [C.LENS, C.TLENS, C.BLENS], IDS = [...GL, C.HEAD, C.LAMPL, C.LED, C.LENSG, C.TAIL, C.TAIL2, C.REVERSE, C.BLINK, C.PLATE, C.CHROME, C.GOLD];   // die letzten drei nur dort, wo sie zur Leuchte gehören (siehe refl)
    const isGl = (v) => GL.includes(v);
    const mk = (base, t, f) => { if (!t && f == null) return;
      const lvl = Math.max(t, f != null ? FILM_LVL : 0), tone = f == null ? TINT_DARK : mixHex(f, TINT_DARK, t * 0.23);
      IDS.forEach((id, i) => { const p = pal[id];
        pal[base + i] = isGl(id) ? { ...p, color: f != null ? tone : mixHex(p.color, tone, 0.4 + t * 0.15), group: 'glassT' + lvl } : { ...p, color: mixHex(p.color, tone, f != null ? 0.85 : TINT_A[lvl]) }; }); };
    mk(160, headT, film); mk(180, tailT, null);
    // Alle Voxel eines Rasters umfärben. Außenluft wird vom Rand her geflutet: Nur Lampen-Voxel, die sie berühren, werden selbst
    // dunkler; was hinter Glas liegt, dunkelt schon das Glas ab.
    const refl = (v, x, front, lamp) => (v === C.GOLD ? b.form === 'w201' && !front : (v !== C.PLATE && v !== C.CHROME) || lamp || (front && b.form === 'nsx' && Math.abs(x) * r > 0.35));
    const recolor = (parts, zOf, lamp = false) => {   // parts = [{ list: [x, y, z, id, …], set(x, y, z, id) }], alle im selben Raster
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const { list } of parts) for (let i = 0; i < list.length; i += 4) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], list[i + d] - 1); hi[d] = Math.max(hi[d], list[i + d] + 1); }
      const nx = hi[0] - lo[0] + 1, ny = hi[1] - lo[1] + 1, nz = hi[2] - lo[2] + 1, at = (x, y, z) => x - lo[0] + nx * (y - lo[1] + ny * (z - lo[2]));
      const cell = new Uint8Array(nx * ny * nz), D = [1, -1, nx, -nx, nx * ny, -nx * ny];   // 1 = voll, 2 = Außenluft
      for (const { list } of parts) for (let i = 0; i < list.length; i += 4) cell[at(list[i], list[i + 1], list[i + 2])] = 1;
      const st2 = [0]; cell[0] = 2;
      while (st2.length) { const q = st2.pop(); for (const d of D) { const n = q + d; if (n >= 0 && n < cell.length && !cell[n]) { cell[n] = 2; st2.push(n); } } }
      for (const { list, set } of parts) for (let i = 0; i < list.length; i += 4) {
        const v = list[i + 3], k = IDS.indexOf(v); if (k < 0) continue;
        const zm = zOf(list[i + 2]), base = zm > b.L - 0.95 ? 160 : zm < 0.8 ? 180 : 0;
        if (!base || !pal[base] || !refl(v, list[i], base === 160, lamp)) continue;
        const q = at(list[i], list[i + 1], list[i + 2]);
        if (isGl(v) || D.some((d) => cell[q + d] === 2)) set(list[i], list[i + 1], list[i + 2], base + k);
      }
    };
    const ofMap = (m) => { const list = []; for (const [k, v] of m) list.push(...k.split(',').map(Number), v); return { list, set: (x, y, z, v) => m.set(x + ',' + y + ',' + z, v) }; };
    const gl = []; for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const v = g.get(ix, iy, iz); if (v) gl.push(ix - GX / 2, iy, iz, v); }
    const gp = { list: gl, set: (x, y, z, v) => g.set(x + GX / 2, y, z, v) }, zg = (e) => (e + 0.5) * r - PAD, zl = (e) => (e + 0.5) * LP - PAD;
    if (LP === r) recolor([gp, ofMap(fineL)], zg); else { recolor([gp], zg); if (fineL.size) recolor([ofMap(fineL)], zl); }
    if (pop) { for (const m of [pop.skin, pop.unit]) if (m.size) recolor([ofMap(m)], zl); if (pop.lamp.size) recolor([ofMap(pop.lamp)], () => b.L, true); }
  }
  // Licht wird durch Folie gefärbt und durch Tönung schwächer
  const headK = 1 - headT * 0.15, tailK = 1 - tailT * 0.17;
  const headCol = film == null ? st.light?.color : mixHex(st.light.color, film, 0.75);
  if (_grid) return { g, reg, wingLid, m: { tail: (y) => (b.tailKit ? prof(tailP, y) + r : 0), nose: (y) => (b.noseKit && noseP === b.noseIn && prof(noseP, y) > 0.2 ? b.L - prof(noseP, y) - 0.35 : b.L), GX, GY, GZ, r, PAD, yc, WR, L: b.L, lampBot, archEdge, open: (z, y) => Math.min(archEdge(z, y), cutEdge(z, y)) < 0.01 } };
  // Nur ausgewählte Voxel (Hologramm, z. B. Scheinwerfer): opts._pick(id, x, y, z, b) entscheidet je Voxel
  if (opts._pick) {
    let n = 0;
    for (const k of [...fineL.keys()]) { const [a, c, e] = k.split(',').map((q) => (+q + 0.5) * LP); if (!opts._pick(fineL.get(k), a, c, e - PAD, b)) fineL.delete(k); }
    for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const v = g.get(ix, iy, iz); if (!v) continue; if (opts._pick(v, X(ix), Y(iy), Zp(iz), b)) n++; else g.set(ix, iy, iz, 0); }
    if (n <= 4) return null;
    const pg = geometriesToGroup(g.mesh(pal, r, offset, true, [0.38, 0.6, 0.8, 1.0]), { receiveShadow: false });
    if (pop) for (const [k, id] of pop.unit) if (+k.split(',')[0] >= 0) fineL.set(k, id);   // Klappscheinwerfer ausgeklappt zeigen
    if (pop) pg.add(popLamp(1));
    if (fineL.size) pg.add(fineMesh(fineL, 0, LP, -PAD));   // Leuchteneinsätze (48 Voxel/m)
    return pg;
  }
  // Nur ein Karosserie-Teil (Hologramm): alles weg, was beim Vergleichs-Auto gleich ist
  if (opts._diff) {
    let n = 0;
    for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { const v = g.get(ix, iy, iz); if (!v) continue; if (v === opts._diff.get(ix, iy, iz)) g.set(ix, iy, iz, 0); else n++; }
    return n ? geometriesToGroup(g.mesh(pal, r, offset, true, [0.38, 0.6, 0.8, 1.0]), { receiveShadow: false }) : null;
  }
  // Aufklappbare Haube: Außenhaut des geschlossenen Autos über dem Motorraum (+ 1 Lage darunter) wird ein eigenes Teil mit Scharnier an der Kabinenseite
  let hood = null;
  if ((hinge || st.noHood) && bay) {
    const cl = buildCarModel(st.noHood ? { ...st, noHood: false } : st, { res: r, _grid: true, _noPoke: true });
    const hg = new VoxGrid(GX, GY, GZ), CR = (ix, iy, iz) => (inG(ix, iy, iz) ? cl.reg[I(ix, iy, iz)] : 0);
    let n = 0;
    // Haube = nur das Blech: je Spalte das oberste Voxel des geschlossenen Autos. An Stufen reicht es bis zur tieferen Nachbarspalte, damit keine Lücken bleiben.
    const LAMPE = new Set([C.LENS, C.LENSG, C.LAMPL, C.LED, C.BLINK, C.BLENS, C.REVERSE, C.HOUSING, C.CHROME, C.TAIL, C.TLENS]);   // Scheinwerfer bleiben am Auto
    const topC = new Int16Array(GX * GZ).fill(-1), blech = new Uint8Array(GX * GZ), unten = new Int16Array(GX * GZ);
    for (let iz = 0; iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) for (let iy = GY - 1; iy >= 0; iy--) { const k = I(ix, iy, iz);
      if (!cl.g.get(ix, iy, iz) || wingStay.has(k) || cl.wingLid.has(k) || (cl.reg[k] >= 100 && onLidWing(Y(iy), Zp(iz)))) continue;   // Flügel auf dem Deckel zählt nicht als Deckelhaut
      topC[ix + iz * GX] = iy;
      if (inLid(Math.abs(X(ix)), Zp(iz), bayKind) && cl.reg[k] !== 2 && !LAMPE.has(cl.reg[k] - 100) && !(bayKind === 'front' && Zp(iz) > b.L - 0.3 && [C.TRIM, C.GRILLE, C.INTAKE].includes(cl.reg[k] - 100)) && !wingStay.has(k) && !b.lampCell?.(Math.abs(X(ix)), Y(iy), Zp(iz))) blech[ix + iz * GX] = 1;
      break; }
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const q = ix + iz * GX, t = topC[q]; if (!blech[q]) continue;
      let lo = t; for (const [a, c] of D4) { const m = q + a + c * GX; if (blech[m] && t - topC[m] <= 6) lo = Math.min(lo, topC[m]); }
      for (let iy = t - 1; iy >= lo; iy--) if (LAMPE.has(cl.reg[I(ix, iy, iz)] - 100)) { lo = iy + 1; break; }
      const haut = cl.g.get(ix, t, iz);
      for (let iy = t + 1; iy < GY; iy++) if (reg[I(ix, iy, iz)] !== 2 && !wingStay.has(I(ix, iy, iz)) && !(b.lidWing && onLidWing(Y(iy), Zp(iz)))) g.set(ix, iy, iz, 0);
      for (let iy = lo; iy <= t; iy++) { const id = cl.g.get(ix, iy, iz); g.set(ix, iy, iz, 0); if (id && !hoodHole.has(ix + ',' + iz)) { hg.set(ix, iy, iz, iy < t && (iy === lo || id === C.PAINT || id === C.PAINT2) ? haut : id); n++; } }
      unten[q] = lo;
      // Darunter: Blech der Karosserie lackiert; über den Rädern (dort war nur eine Lage) bleibt eine Radhausschale
      if (lo > 1) { const k = I(ix, lo - 1, iz);
        if (reg[k] === 1 || (reg[k] && cl.reg[k] === 1 && bayKind === 'front' && Zp(iz) < bay[0])) g.set(ix, lo - 1, iz, C.PAINT2); else if (!reg[k] && !cl.reg[k] && Math.abs(X(ix)) > 0.4) g.set(ix, lo - 1, iz, C.TRIM); }
    }
    // Einzelne Voxel, die unter der Haube frei in der Luft hingen, weg
    for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const q = ix + iz * GX, iy = unten[q] - 1; if (!blech[q] || iy < 1 || !g.get(ix, iy, iz)) continue;
      if (!g.get(ix + 1, iy, iz) && !g.get(ix - 1, iy, iz) && !g.get(ix, iy - 1, iz) && !g.get(ix, iy, iz + 1) && !g.get(ix, iy, iz - 1)) g.set(ix, iy, iz, 0); }
    // Kühlergrill an der Haube (Mercedes) klappt mit hoch
    const grill = bayKind === 'front' && haube?.grill ? (ix, iy, iz) => haube.grill(Math.abs(X(ix)), Y(iy), Zp(iz)) : null;
    if (grill) for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { if (!grill(ix, iy, iz) || hg.get(ix, iy, iz)) continue;
      const id = cl.reg[I(ix, iy, iz)] !== 1 && cl.g.get(ix, iy, iz); if (id) { g.set(ix, iy, iz, 0); hg.set(ix, iy, iz, id); n++; } }
    // Rand neben der Haube (Fuge und Kante der Kotflügel) genau wie geschlossen
    const rand = new Set();
    for (let iz = 1; iz < GZ - 1; iz++) for (let ix = 1; ix < GX - 1; ix++) { const q = ix + iz * GX, t = topC[q]; if (t < 3 || blech[q] || !D4.some(([a, c]) => blech[q + a + c * GX])) continue;
      for (let iy = t - 1; iy <= t + 1; iy++) { const k = I(ix, iy, iz); if (cl.reg[k] === 2 || grill?.(ix, iy, iz)) continue; g.set(ix, iy, iz, cl.g.get(ix, iy, iz)); rand.add(k); } }
    // Rest der Karosserie wie beim geschlossenen Auto (Scheinwerfer, Kanten bleiben exakt gleich); nur neu freigelegte Zellen (Motorraum-Wände) und Anbauteile aus dem offenen Bau
    const cut = (ix, iy, iz) => inG(ix, iy, iz) && cl.reg[I(ix, iy, iz)] && !(reg[I(ix, iy, iz)] && reg[I(ix, iy, iz)] < 100);
    const rille = (ix, iy, iz) => inG(ix, iy, iz) && cl.reg[I(ix, iy, iz)] === 1 && !cl.g.get(ix, iy, iz);
    for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
      const k = I(ix, iy, iz), v = reg[k], q = ix + iz * GX;
      if (rand.has(k) || hg.get(ix, iy, iz) || (blech[q] && iy >= unten[q] - 1) || grill?.(ix, iy, iz)) continue;
      const lampe = b.lampCell?.(Math.abs(X(ix)), Y(iy), Zp(iz));
      if (v >= 100 && !cl.reg[k] && Y(iy) > topAt(b, Zp(iz)) - 3 * r && !hoodHole.has(ix + ',' + iz)) { g.set(ix, iy, iz, 0); continue; } // Motorraum-Teile, die über die geschlossene Haube ragen
      if (cl.reg[k] && !v && lampe) { g.set(ix, iy, iz, cl.g.get(ix, iy, iz)); continue; } // Scheinwerfer vollständig wie geschlossen
      if (v && !cl.reg[k] && lampe) { g.set(ix, iy, iz, 0); continue; } // bei geschlossener Haube ist hier Luft (z. B. Frontträger im Scheinwerfer)
      if (!v || !cl.reg[k]) continue;
      const shown = !CR(ix + 1, iy, iz) || !CR(ix - 1, iy, iz) || !CR(ix, iy + 1, iz) || !CR(ix, iy - 1, iz) || !CR(ix, iy, iz + 1) || !CR(ix, iy, iz - 1);   // beim geschlossenen Auto von außen sichtbar
      if (v >= 100) { if (shown || cl.reg[k] >= 100 || (b.fugeWand && (rille(ix, iy, iz) || rille(ix, iy + 1, iz)))) g.set(ix, iy, iz, cl.g.get(ix, iy, iz)); continue; } // Anbauteile wie Leuchten: wie geschlossen
      const fresh = cut(ix + 1, iy, iz) || cut(ix - 1, iy, iz) || cut(ix, iy + 1, iz) || cut(ix, iy - 1, iz) || cut(ix, iy, iz + 1) || cut(ix, iy, iz - 1);
      if (!fresh || shown) g.set(ix, iy, iz, cl.g.get(ix, iy, iz));
    }
    if (b.lidWing) for (let iz = 0; Zp(iz) < z0; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) if (cl.reg[I(ix, iy, iz)] >= 100 && !wingStay.has(I(ix, iy, iz)) && cl.g.get(ix, iy, iz) && onLidWing(Y(iy), Zp(iz))) { hg.set(ix, iy, iz, cl.g.get(ix, iy, iz)); g.set(ix, iy, iz, 0); }
    // Flügel auf dem Motordeckel ganz vom geschlossenen Auto nehmen: über dem ausgeschnittenen Motorraum finden seine Füße kein Blech und stünden woanders
    if (b.lidWing) { for (const k of wingLid) if (!cl.reg[k]) g.d[k] = 0; for (const k of cl.wingLid) if (cl.g.d[k]) { hg.d[k] = cl.g.d[k]; g.d[k] = 0; } }
    if (n) { // Nichts darf schweben: lose Reste der Haube gehen an die Karosserie, lose Reste der Karosserie (Kanten über den Scheinwerfern) an die Haube – je nachdem, woran sie hängen
      const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], izB = bayKind === 'front' ? Math.floor(GZ / 2) : 0, izE = bayKind === 'front' ? GZ : Math.ceil(GZ / 2);
      const parts = (G) => { const seen = new Uint8Array(GX * GY * GZ), out = [];
        for (let iz = izB; iz < izE; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) { if (!G.get(ix, iy, iz) || seen[I(ix, iy, iz)]) continue;
          const q = [[ix, iy, iz]]; seen[I(ix, iy, iz)] = 1;
          for (let i = 0; i < q.length; i++) for (const [a, c, d] of D) { const x = q[i][0] + a, y = q[i][1] + c, w = q[i][2] + d; if (inG(x, y, w) && w >= izB && w < izE && G.get(x, y, w) && !seen[I(x, y, w)]) { seen[I(x, y, w)] = 1; q.push([x, y, w]); } }
          out.push(q); }
        return out.sort((a, c) => c.length - a.length).slice(1); };
      const touch = (G, q) => q.some(([x, y, w]) => D.some(([a, c, d]) => inG(x + a, y + c, w + d) && G.get(x + a, y + c, w + d)));
      for (let pass = 0; pass < 4; pass++) {
        let moved = 0;
        for (const q of parts(hg)) { if ((pass && !touch(g, q)) || (b.lidWing && (q.length > 40 || (q.length > 14 && q.some(([x, y, w]) => cl.wingLid.has(I(x, y, w))))))) continue;   // 964: Deckelhaut und Flügel sind beides große Stücke des Deckels
          for (const [x, y, w] of q) { g.set(x, y, w, cl.g.get(x, y, w) || hg.get(x, y, w)); hg.set(x, y, w, 0); } moved++; }
        for (const q of parts(g)) { if (q.length > 14 || !q.every(([x, y, w]) => cl.reg[I(x, y, w)] && Y(y) > topAt(b, Zp(w)) - 0.25)) continue;
          const t = touch(hg, q) && !q.every(([x, y, w]) => blech[x + w * GX] && y < unten[x + w * GX]); if (!t && pass < 3) continue;
          for (const [x, y, w] of q) { if (t) hg.set(x, y, w, g.get(x, y, w)); g.set(x, y, w, 0); } moved++; }
        if (!moved && pass < 3) pass = 2;
      }
    }
    if (n) {
      if (opts._haube) return { hg, g, cl, reg, C, m: { GX, GY, GZ, r, PAD, L: b.L } };   // tools/haubecheck.mjs
      // Scharnier an den hinteren Ecken (Motordeckel: vordere Kante), damit beim Öffnen nichts in die Karosserie taucht
      const front = bayKind === 'front'; let zh = front ? 99 : -99, yh = 0;
      for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) if (hg.get(ix, iy, iz) && !(b.lidWing && onLidWing(Y(iy), Zp(iz)))) { const z = Zp(iz); if (front ? z < zh : z > zh) { zh = z; yh = 0; } if (z === zh) yh = Math.max(yh, Y(iy)); }
      const pivot = new THREE.Group();
      pivot.position.set(0, yh, zh - zc);
      const m = geometriesToGroup(hg.mesh(pal, r, offset, true, [0.38, 0.6, 0.8, 1.0]), { receiveShadow: false });
      m.position.set(0, -pivot.position.y, -pivot.position.z);
      pivot.add(m); if (!st.noHood) body.add(pivot);
      if (!st.noHood) hood = { pivot, dir: front ? -1 : 1, max: front ? 1.15 : 1.0, set(t) { pivot.rotation.x = this.dir * this.max * t; } };
    }
  }
  // Aufklappbarer Kofferraumdeckel (Garage, Nitro eingebaut): Außenhaut des geschlossenen Autos über dem Kofferraum
  // samt Flügel/Spoiler darauf wird ein eigenes Teil mit Scharnier an der Kabinenseite
  let trunk = null;
  if ((hinge || opts.kofferraum) && trunkTr) {
    const cl = buildCarModel({ ...st, nitroBottles: null }, { res: r, _grid: true, _noPoke: true });
    const tg = new VoxGrid(GX, GY, GZ);
    let n = 0;
    for (let iz = 0; iz < GZ; iz++) {
      const z = Zp(iz); if (z < trunkTr[0] - 0.4 || z > trunkTr[1] + r) continue;
      const inT = z >= trunkTr[0] - r, t = topAt(b, Math.max(z, trunkTr[0]));
      for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
        const y = Y(iy), cur = g.get(ix, iy, iz), id = cl.g.get(ix, iy, iz);
        if (inT && !cur && id && y > t - 2.5 * r && inLid(Math.abs(X(ix)), z, trunkKind)) { tg.set(ix, iy, iz, id); n++; }                            // Deckel-Haut
        else if (cur && !wingStay.has(I(ix, iy, iz)) && y > t - 0.5 * r && (bayKind === 'front' || inLid(Math.abs(X(ix)), z, trunkKind))) { tg.set(ix, iy, iz, cur); g.set(ix, iy, iz, 0); }                  // ganzer Flügel/Spoiler auf dem Deckel
      }
    }
    if (n) {
      const rearTrunk = bayKind === 'front', zh = rearTrunk ? trunkTr[1] : trunkTr[0];
      const pivot = new THREE.Group();
      pivot.position.set(0, b.hatch ? b.hatch.y : topAt(b, zh) + r, (b.hatch ? b.hatch.z : zh) - zc);
      const m = geometriesToGroup(tg.mesh(pal, r, offset, true, [0.38, 0.6, 0.8, 1.0]), { receiveShadow: false });
      m.position.set(0, -pivot.position.y, -pivot.position.z);
      pivot.add(m); body.add(pivot);
      trunk = { pivot, dir: rearTrunk ? 1 : -1, max: 1.1, set(t) { pivot.rotation.x = this.dir * this.max * t; } };
    }
  }
  body.add(geometriesToGroup(g.mesh(pal, r, offset, true, [0.38, 0.6, 0.8, 1.0]), { receiveShadow: false })); // kräftigere Schatten in Ecken/Vertiefungen
  if (engFit) {
    // Motor im Motorraum (eingepasst, siehe oben)
    const eg = engFit.em.finish();
    eg.rotation.y = engFit.rot;
    eg.position.set(engFit.dx, engFit.ey, engFit.zMid - zc);
    body.add(eg); group.userData.engFit = { ey: engFit.ey, eyWant: engFit.ey0, cut: engFit.cut };
  }

  // --- Unterboden (sieht man auf der Hebebühne): Ölwanne, Getriebe, Kardanwelle, Differenzial, Tank, Auspuff je Anlage ---
  if (!police && !traffic && fine) {
    const ug = new VoxGrid(GX, 2, GZ);
    const ix = (x) => cell(x + GX * r / 2), iz = (z) => cell(z + PAD);
    const ub = (xa, xb, za, zb, ya, yb, id, sym = true) => { for (let a = ix(xa); a <= ix(xb); a++) for (let c = iz(za); c <= iz(zb); c++) for (let y = ya; y <= yb; y++) { ug.set(a, y, c, id); if (sym) ug.set(ix(-X(a)), y, c, id); } };
    const front = bayKind === 'front';
    const zEng = front ? zF + 0.15 : bayKind === 'rear' ? zR - 0.45 : zR + 0.55;  // Mitte Ölwanne
    // Unterboden-Teile in 32 Voxel/m: eigenes Fein-Raster mit Unterkante genau auf yB (gleiche Bodenfreiheit wie vorher).
    // Sichtbar ist nur die Unterseite; nach oben wird bei yB + hU + 1 Voxel abgeschnitten (darüber ist Karosserie).
    const yB = Math.max(-2 * r, MIN_CLEAR - rideRef), hU = 2 * r, yTopU = yB + hU + FR;
    const cellsY = (a, b2) => { const out = []; for (let i = Math.floor((a - yB) / FR + 1e-6); yB + (i + 0.5) * FR < Math.min(b2, yTopU); i++) out.push(yB + (i + 0.5) * FR); return out; };
    const fputU = (x, y, z, id) => fineU.set(Math.floor(x / FR) + ',' + Math.floor((y - yB) / FR) + ',' + Math.floor(z / FR), id); fineUy = yB;
    const boxU = (xa, xb, za, zb, ya, yb, fn, sym = true) => { for (const z of cellsIn(za, zb)) for (const y of cellsY(ya, yb)) for (const x of cellsIn(xa, xb)) { const id = fn(x, y, z); if (!id) continue; fputU(x, y, z, id); if (sym) fputU(-x, y, z, id); } };
    const cylU = (x0, x1, yc, zc, R, fn) => { for (const x of cellsIn(x0, x1)) for (const y of cellsY(yc - R, yc + R)) for (const z of cellsIn(zc - R, zc + R)) { const d = Math.hypot(y - yc, z - zc); if (d <= R) { const id = fn(x, d); if (id) fputU(x, y, z, id); } } }; // Zylinder quer (Achse x)
    const tubeU = (z0, z1, xc, yc, R, fn) => { for (const z of cellsIn(z0, z1)) for (const y of cellsY(yc - R, yc + R)) for (const x of cellsIn(xc - R, xc + R)) { const d = Math.hypot(y - yc, x - xc); if (d <= R) { const id = fn(z, d); if (id) fputU(x, y, z, id); } } };  // Achse z
    if (!engFit) {                                                                   // mit eingebautem Motor zeigt dessen eigene Ölwanne
      boxU(0, 0.22, zEng - 0.22, zEng + 0.22, yB, yB + hU, (x, y, z) => (y < yB + FR && Math.floor(z / FR) % 2 ? C.DISC : C.HOUSING)); // Ölwanne mit Kühlrippen
      boxU(0, 0.04, zEng + 0.22, zEng + 0.28, yB + FR, yB + 2 * FR, () => C.CHROME, false); // Ablassschraube
    }
    // Getriebe: dieselbe Bau-Funktion wie im Hologramm (partsModel.gearboxMesh), Glocke zum Motor, nur die Unterseite schaut raus
    const gbx = front ? [zF - 0.75, zEng - 0.23] : [zR - 0.1, zR + 0.25];
    const gb = gearboxMesh(gbx[1] - gbx[0], { clip: hU + FR, n: st.ratios?.length, lsd: 0 });
    if (bayKind === 'rear') gb.rotation.y = Math.PI;
    partMeshes.push([gb, 0, yB, (gbx[0] + gbx[1]) / 2]);
    if (front) {
      tubeU(zR + 0.3, zF - 0.76, 0, yB + 0.035, 0.035, (z) => (Math.abs(z - (zR + 0.3)) < 0.04 || Math.abs(z - (zF - 0.76)) < 0.04 ? C.CHROME : Math.abs(z - (zR + zF - 0.46) / 2) < 0.03 ? C.HOUSING : C.TRIM)); // Kardanwelle mit Gelenken und Mittellager
      // Differenzial: runder Deckel mit Schraubenkranz, Achsrohre zu den Rädern
      tubeU(zR - 0.1, zR + 0.26, 0, yB + 0.1, 0.1, (z, d) => (z < zR - 0.07 ? (d > 0.075 && Math.floor(d * 100) % 2 ? C.CHROME : C.HOUSING) : z > zR + 0.22 ? C.HOUSING : d > 0.09 && Math.floor(z / FR) % 2 ? C.DISC : C.HOUSING));
      for (const s of [1, -1]) cylU(s > 0 ? 0.1 : -0.55, s > 0 ? 0.55 : -0.1, yB + 0.035, zR + 0.05, 0.03, () => C.TRIM);
      // Tank: Kunststoffwanne mit zwei Spannbändern und Rippen
      boxU(0.3, 0.56, zR + 0.35, zR + 0.85, yB + FR, yB + hU, (x, y, z) => (Math.abs(z - (zR + 0.47)) < FR || Math.abs(z - (zR + 0.73)) < FR ? C.DISC : y < yB + 2 * FR && Math.floor(x / FR) % 3 === 0 ? C.HOUSING : C.TRIM));
    } else {
      boxU(0.25, 0.55, zF - 0.1, zF + 0.4, yB + FR, yB + hU, (x, y, z) => (Math.abs(z - zF) < FR || Math.abs(z - (zF + 0.3)) < FR ? C.DISC : y < yB + 2 * FR && Math.floor(x / FR) % 3 === 0 ? C.HOUSING : C.TRIM)); // Tank vorn
    }
    // Auspuff: Krümmer-Rohr → Kat → Endtopf, je nach Anlage – in Teile-Auflösung 32 Voxel/m wie im Hologramm
    // (runde Rohre mit Schweißnähten, ab Stage angelaufen, ovale Töpfe mit Endkappen, Naht und Etikett).
    // Alles bleibt in der alten Unterboden-Höhe (ugY … ugY + 2 Voxel), damit die Bodenfreiheit gleich bleibt.
    const pipe0 = st.exhaust || 'serie'; // neue Anlagen auf die Unterboden-Bauarten abbilden; Zoomies haben keine Leitung nach hinten
    const pipe = pipe0 === 'cannon' ? 'titan' : pipe0 === 'quad' ? 'dual' : pipe0 === 'center' || pipe0 === 'stack' ? 'single' : pipe0;
    const serie = pipe === 'serie', PR = 0.034;
    const xp = 0.32, zA = front ? zEng - 0.05 : zEng + 0.3, zEnd = b.mufZ ?? 0.12;
    const hot = (z) => { const u = Math.abs(z - zA); return serie ? null : u < 0.1 ? C.GOLD : u < 0.2 ? C.TITAN2 : u < 0.32 ? C.TITAN : null; }; // am Krümmer angelaufen
    const pcol = (z) => (Math.abs(((z + 10) % 0.6) - 0.3) < FR * 0.6 ? C.HUB : hot(z) || (pipe === 'titan' ? (Math.floor(z / 0.19) % 2 ? C.TITAN : C.TITAN2) : serie ? C.DISC : C.CHROME));
    const tubeZ = (x, za, zb) => { const yc = yB + PR; for (const z of cellsIn(Math.min(za, zb), Math.max(za, zb))) { const id = pcol(z);
      for (const y of cellsY(yc - PR, yc + PR)) for (const xx of cellsIn(x - PR, x + PR)) if (Math.hypot(xx - x, y - yc) <= PR + 0.002) fputU(xx, y, z, id); } };
    const tubeX = (xa, xb, z) => { const yc = yB + PR; for (const x of cellsIn(xa, xb)) for (const y of cellsY(yc - PR, yc + PR)) for (const zz of cellsIn(z - PR, z + PR)) if (Math.hypot(zz - z, y - yc) <= PR + 0.002) fputU(x, y, zz, serie ? C.DISC : C.CHROME); };
    const pot = (xc, za, zb, rx, mant, cap, label = !serie) => { const ry = hU / 2, yc = yB + ry;   // ovaler Topf
      for (const z of cellsIn(za, zb)) { const endc = z < za + FR || z > zb - FR;
        for (const y of cellsY(yc - ry, yc + ry)) for (const x of cellsIn(xc - rx, xc + rx)) { const e = Math.hypot((x - xc) / rx, (y - yc) / ry); if (e > 1) continue;
          let id = endc ? cap : mant;
          if (!endc && Math.abs(x - xc) < FR * 0.6 && y > yc + ry * 0.6) id = C.HUB;                                             // Naht oben
          if (label && !endc && e > 0.75 && Math.abs(y - yc) < ry * 0.5 && Math.abs(z - (za + zb) / 2) < (zb - za) * 0.25) id = Math.abs(z - (za + zb) / 2) < FR ? C.RED : C.LABEL; // Etikett
          fputU(x, y, z, id); } } };
    const mufM = pipe === 'titan' ? C.TITAN : serie ? (b.mufDark ? C.HOUSING : C.DISC) : C.CHROME, mufC = pipe === 'titan' ? C.TITAN2 : serie ? C.HOUSING : C.HUB;
    if (pipe === 'zoomies') { /* Rohre gehen direkt vom Krümmer durch die Haube */ }
    else if (front) {
      tubeZ(xp, zR + 0.9, zA);
      if (pipe !== 'side') {
        pot(xp, zF - 1.05, zF - 0.75, 0.08, serie ? C.HOUSING : C.CHROME, C.HUB, false);                                  // Kat
        if (serie) { pot(0.37, zEnd, zEnd + 0.38, 0.25, mufM, mufC); pot(-0.37, zEnd, zEnd + 0.38, 0.25, mufM, mufC, false); tubeZ(xp, zEnd + 0.38, zR + 0.9); } // großer Endtopf
        else if (pipe === 'dual') { tubeZ(-xp, zEnd + 0.26, zR + 0.9); tubeZ(xp, zEnd + 0.26, zR + 0.9); pot(0.32, zEnd, zEnd + 0.26, 0.1, mufM, mufC); pot(-0.32, zEnd, zEnd + 0.26, 0.1, mufM, mufC); } // zwei Töpfe
        else { tubeZ(xp, zEnd + 0.3, zR + 0.9); pot(0.32, zEnd, zEnd + 0.3, 0.12, mufM, mufC); pot(-0.32, zEnd, zEnd + 0.3, 0.12, mufM, mufC); } // ein Topf (Titan bei der Kanone)
      } else { const zs = zR + WR + 0.36; tubeZ(xp, zs, zR + 0.9); tubeX(xp, planHW(b, zs) - 0.15, zs); }
    } else {
      // Heck-/Mittelmotor: kurzer Weg vom Motor zum Topf hinter der Hinterachse
      pot(0.35, zEnd, zEnd + 0.3, 0.25, mufM, mufC); pot(-0.35, zEnd, zEnd + 0.3, 0.25, mufM, mufC, false);
      tubeZ(xp, zEnd + 0.3, zA);
    }
    // Regel (Julius): nichts am Auto darf an den Boden, die Räder sind immer das Niedrigste.
    // Unterboden-Teile hängen höchstens bis 3 cm über dem Boden, bei tiefem Fahrwerk rücken sie in den Wagenboden hoch.
    const ugY = Math.max(-2 * r, MIN_CLEAR - rideRef);   // feste Lage an der Karosserie, das Fahrwerk bewegt nur die Räder
    body.add(geometriesToGroup(ug.mesh(pal, r, [offset[0], ugY, offset[2]]), { receiveShadow: false }));
  }
  for (const [m, x, y, z] of partMeshes) { m.position.set(x, y, z - zc); body.add(m); }
  for (const [fm, yo, fr, zo] of [[fineV, 0, 1 / 32], [fineU, fineUy, 1 / 32], [fineP, 0, FP], [fineL, 0, LP, -PAD]]) if (fm.size) body.add(fineMesh(fm, yo, fr, zo)); // Teile in 32 Voxel/m, dünne Rohre und Leuchten 48

  // --- Räder: Reifen mit Profil, Felge je Tuning, Bremsscheibe + Sattel dahinter ---
  const rimStyle = st.rim || b.rim || 'steel';
  // Felgenbilder: a = Winkel ab oben (0 = Speiche zeigt nach oben), dadurch links/rechts spiegelgleich.
  // sp = Speiche mit fester Breite wm (Meter) bei N Speichen. Rückgabe [Außenlage, tiefere Lage (null = Bremse)].
  const sp = (a, dd, N, wm) => Math.cos(N * a) > Math.cos(Math.min(Math.PI * 0.95, N * wm / (2 * Math.max(dd, 0.04))));
  const RIM = {
    steel: (dd, a) => [dd < 0.07 ? C.CHROME : dd > 0.15 && dd < 0.2 && Math.cos(6 * a) > 0.2 ? 0 : C.RIM, null],
    five: (dd, a, R) => [dd < 0.06 ? C.HUB : dd > R - 0.035 || sp(a, dd, 5, 0.075) ? C.RIM : 0, null],
    daisy: (dd, a, R) => [dd < 0.02 ? C.HUB : dd < 0.092 || dd > R - 0.035 || sp(a, dd, 7, 0.062) ? C.RIM : 0, null],   // MX-5 NA: sieben runde Speichen, große Nabenkappe
    // Lancia Delta Evoluzione: Kranz aus 16 schmalen Speichen, glatte Schüssel mit fünf Schrauben, roter Nabendeckel
    delta: (dd, a, R) => [dd < 0.024 ? C.CALIPER : Math.abs(dd - 0.058) < 0.012 && Math.cos(5 * a) < -0.6 ? C.HUB : dd < 0.092 || dd > R - 0.03 || sp(a, dd, 16, 0.024) ? C.RIM : 0, null],
    // 180SX Typ II: sieben breite Speichen, dazwischen tropfenförmige Löcher, vier Radmuttern
    sx7: (dd, a, R) => { const w = 2 * Math.PI / 7, q = ((a % w) + w) % w - w / 2, u = (dd - 0.185) / 0.062, v = dd * q / (0.05 + (dd - 0.185) * 0.25);
      return [u * u + v * v < 1 ? 0 : dd < 0.03 || (Math.abs(dd - 0.074) < 0.016 && Math.cos(4 * a) < -0.75) ? C.HUB : C.RIM, null]; },
    // Sport Quattro (Ronal): 15 schmale Speichen bis dicht an den breiten Rand, fünf Radmuttern, schwarze Nabenkappe
    ronal15: (dd, a, R) => [dd < 0.034 || (Math.abs(dd - 0.068) < 0.014 && Math.cos(5 * a) < -0.6) ? C.HUB : dd < 0.098 || dd > R - 0.045 || sp(a, dd, 15, 0.034) ? C.RIM : 0, null],
    six: (dd, a, R) => [dd < 0.03 ? C.CHROME : dd < 0.065 ? C.HUB : dd > R - 0.03 || sp(a, dd, 6, 0.085) ? C.RIM : 0, null],
    y10: (dd, a, R) => [dd < 0.06 ? C.HUB : dd > R - 0.03 || (dd < 0.15 ? sp(a, dd, 5, 0.085) : sp(a, dd, 10, 0.045)) ? C.RIM : 0, null],
    multi: (dd, a, R) => [dd < 0.05 ? C.HUB : dd < 0.085 ? C.CHROME : dd > R - 0.03 || sp(a, dd, 12, 0.035) ? C.RIM : 0, null],
    mesh: (dd, a, R) => [dd < 0.06 ? C.HUB : dd > R - 0.035 ? C.CHROME : sp(a, dd, 10, 0.04) || Math.abs(dd - 0.17) < 0.025 ? C.RIM : 0, null],
    holes: (dd, a, R) => [dd < 0.06 ? C.CHROME : dd > R - 0.03 ? C.RIM : Math.abs(dd - 0.19) < 0.04 && Math.cos(8 * a) > 0.2 ? 0 : C.RIM, null],
    shelby: (dd, a, R) => [dd < 0.045 ? C.CHROME : dd < 0.075 ? C.HUB : dd > R - 0.045 || sp(a, dd, 10, 0.034) ? C.RIM : 0, null],   // GT500 1968: zehn schmale Speichen, breiter Rand
    // Corvette Z06: fünf Paare schmaler Speichen, die nach außen leicht auseinanderlaufen; große Nabe mit Emblem
    z06: (dd, a, R) => { const w = 2 * Math.PI / 5, q = ((a + w / 2) % w + w) % w - w / 2, u = dd * Math.cos(q), v = Math.abs(dd * Math.sin(q));
      return [dd < 0.022 ? C.CALIPER : Math.abs(dd - 0.055) < 0.012 && Math.cos(5 * a) < -0.55 ? C.HUB : dd < 0.075 || dd > R - 0.032 || Math.abs(v - 0.03 - u * 0.12) < 0.0185 ? C.RIM : 0, null]; },
    // Impreza 22B (BBS): acht Speichen, die sich zum Rand gabeln, große Nabe mit fünf Muttern
    bbs22: (dd, a, R) => { const w = Math.PI / 4, q = ((a + w / 2) % w + w) % w - w / 2, off = Math.max(0, (dd - 0.09) / (R - 0.09)) ** 0.7 * w * 0.32;
      return [dd < 0.025 ? C.PINK : Math.abs(dd - 0.07) < 0.018 && Math.cos(5 * a) > 0.6 ? C.HUB : dd < 0.1 || dd > R - 0.03 || Math.abs(Math.abs(q) - off) * dd < 0.017 ? C.RIM : 0, null]; },
    gulli: (dd, a, R) => [dd < 0.045 ? C.HUB : dd > R - 0.03 ? C.CHROME : dd > 0.185 && dd < 0.235 && Math.cos(12 * a) < 0 ? 0 : C.RIM, null],   // 190 E 2.3-16: Kranz aus Löchern
    // Porsche Cup (964 Turbo S), dreiteilig: polierter Rand mit Schraubenkranz, Stern mit fünf runden Fenstern sitzt tiefer
    cup: (dd, a, R, lip) => { if (dd > lip - 0.02) return [C.CHROME, null]; if (dd > lip - 0.045) return [Math.cos(20 * a) > 0.5 ? C.HUB : C.CHROME, null];
      const w = 2 * Math.PI / 5, q = ((a % w) + w) % w - w / 2, u = dd * Math.cos(q) - 0.152, v = dd * Math.sin(q), n = ((a % w) + w * 1.5) % w - w / 2;
      return [0, dd < 0.026 ? C.GOLD : Math.hypot(dd * Math.cos(n) - 0.066, dd * Math.sin(n)) < 0.013 ? C.HUB : (u / 0.066) ** 2 + (v / (0.058 + u * 0.3)) ** 2 < 1 ? null : C.RIM]; },
    dish: (dd, a, R) => [dd < 0.05 ? C.HUB : dd > R - 0.04 ? C.RIM : dd > 0.1 && dd < 0.23 && Math.cos(12 * a) > 0.35 ? 0 : C.RIM, null],
    aero: (dd) => [dd < 0.045 ? C.HUB : C.CHROME, null],
    // Deep Dish / dreiteilig: polierter Außenring außen, Speichenstern eine Lage tiefer (echt vertieft)
    deep: (dd, a, R, lip) => dd > lip - 0.02 ? [C.CHROME, null] : [0, dd < 0.06 ? C.HUB : sp(a, dd, 6, 0.07) ? C.RIM : null],
    split: (dd, a, R, lip) => dd > lip - 0.02 ? [C.CHROME, null] : dd > lip - 0.06 ? [Math.cos(16 * a) > 0.55 ? C.CHROME : C.TRIM, null] : [0, dd < 0.06 ? C.CHROME : sp(a, dd, 8, 0.05) ? C.RIM : null],
  };
  const rimFn = RIM[rimStyle] || RIM.steel;
  // Ausnahme von der 16-Voxel-Regel (Julius, 2026-12-08): Räder der Spielerautos 3× feiner (48 Voxel/m), damit Felgen
  // feine, symmetrische Speichen haben können. Verkehr/Polizei bleiben grob. Tiefe der Felgenfront bleibt 1 Auto-Voxel.
  const rOuter = r, rW = opts.rimRes || (fine && !police && !traffic ? 1 / 48 : r);
  // Bremse je Tuning: Sattel (r0..r1 vom Radmittelpunkt, Bogenlänge span), Scheibe (Radius disc), Scheibenbild
  const BRK = [
    { r0: 0.15, r1: 0.215, span: 0.55, disc: 0.2, logo: false, face: 'plain' },    // Serie: 1-Kolben-Schwimmsattel
    { r0: 0.135, r1: 0.235, span: 0.8, disc: 0.215, logo: true, face: 'plain' },   // Sport: 4 Kolben
    { r0: 0.125, r1: 0.25, span: 1.05, disc: 0.23, logo: true, face: 'slot' },     // Rennsport: 6 Kolben, geschlitzt
    { r0: 0.12, r1: 0.262, span: 1.3, disc: 0.245, logo: true, face: 'drill' },    // Big Brake Kit: 8 Kolben, gelocht
  ][police || traffic ? 0 : st.brakeKind || 0];
  const CAL_A = 1.0;                                                     // Sattel sitzt oben vorn und dreht nicht mit
  const wheelW = Math.max(2, Math.round(tireW / rW)), wheelK = Math.max(1, Math.round(rOuter / rW));
  const coarse = wheelW < 6 * wheelK;                                    // grobe Räder (Verkehr/Polizei): einfache Bauweise
  const wheelGeo = (outerSide, part = 'spin') => {                       // part 'cal' = nur der Bremssattel
    const r = rW;
    const n = Math.ceil(WR * 2 / r), w = wheelW;
    const wg = new VoxGrid(w, n, n);
    const c = n / 2;
    const rimR = 0.29, lip = 0.255, q = WHEEL_R / WR; // Felgenmaße auf Rad 0,4375 bezogen
    const px = r * q;                                                    // ein Rad-Voxel in Felgenmaß
    for (let iy = 0; iy < n; iy++) for (let iz = 0; iz < n; iz++) {
      const dy = (iy + 0.5 - c) * r, dz = (iz + 0.5 - c) * r;
      const d = Math.hypot(dy, dz);
      if (d > WR) continue;
      const ang = Math.atan2(dy, dz);
      for (let ix = 0; ix < w; ix++) {
        const dep = (outerSide ? w - 1 - ix : ix) * r;                 // Abstand von der Außenseite
        const outer = dep < rOuter - 1e-6, second = !outer && dep < 2 * rOuter - 1e-6;
        const li = Math.floor(dep / rOuter + 1e-6);                    // Lage in Auto-Voxeln von außen
        const dd = d * q;
        if (part === 'cal') {                                          // Bremssattel: Lage 2 vor der Scheibe, Brücke um den Scheibenrand
          const da = Math.abs(ang - CAL_A), hs = BRK.span / 2;
          if (dd < BRK.r0 || dd > BRK.r1 || da > hs) continue;
          if ((da * dd > (hs * dd) - px) && (dd < BRK.r0 + px || dd > BRK.r1 - px)) continue; // runde Ecken
          let id = 0;
          if (li === 2) id = BRK.logo && outer === false && dep < 2 * rOuter + r - 1e-6 && Math.abs(dd - (BRK.r0 + BRK.r1) / 2) < px * 0.75 && da < hs * 0.55 && Math.floor(da * dd / px) % 3 !== 2 ? C.CALT : C.CALS;
          else if ((li === 3 || li === 4) && dd > BRK.disc + 0.012) id = C.CALS;
          if (id) wg.set(ix, iy, iz, id);
          continue;
        }
        let id = C.TIRE;
        if (!coarse && d > WR - r && (ix === 0 || ix === w - 1)) continue; // Schulter abgerundet (äußerste Pixelreihe weg)
        if (d > WR - rOuter * 1.05) {                                  // Lauffläche
          if (tLook === 'serie') id = Math.floor((ang + Math.PI) * 18 / Math.PI) % 2 ? C.TIRE : C.TIRE2;
          else if (tLook === 'sport') id = Math.floor((ang + Math.PI) * 30 / Math.PI + ix * 0.5) % 2 ? C.TIRE : C.TIRE2;
          else if (tLook === 'semi') id = ix === Math.floor(w / 3) || ix === Math.floor(2 * w / 3) ? C.TIRE2 : C.TIRE; // zwei Längsrillen
        } else if (dd < rimR && coarse) {
          const [face, deep] = rimFn(dd, Math.atan2(dz, dy), rimR, lip);
          if (outer) {
            id = face;
            if (!id) continue;
          } else if (second && deep) id = deep;
          else if (second) {
            const calip = dd > 0.12 && dd < 0.24 && ang > 0.5 && ang < 1.5;
            id = calip ? C.CALS : dd < 0.22 ? C.DISC : C.TRIM;
          } else id = C.TRIM;
        } else if (dd < rimR) {
          const edge = dd > rimR - px;                                 // äußerster Felgenring
          if (li === 0) {
            const [face] = rimFn(dd, Math.atan2(dz, dy), rimR, lip);
            if (!face) continue;
            if (edge && dep < r - 1e-6) continue;                      // Felgenrand einen Pixel nach innen versetzt
            id = face;
          } else if (edge) id = C.RIM;                                 // Felgenbett innen
          else if (li === 1) { const [, deep] = rimFn(dd, Math.atan2(dz, dy), rimR, lip); if (!deep) continue; id = deep; }
          else if (li === 3 && dd < BRK.disc) {                        // Bremsscheibe (dreht mit)
            id = dd < 0.075 ? C.HUB : C.DISC;
            if (dd > 0.11 && dd < BRK.disc - 0.015) {
              if (BRK.face === 'slot' && (((ang * 6 / Math.PI + dd * 12) % 1) + 1) % 1 < 0.12) id = C.TRIM;
              if (BRK.face === 'drill' && Math.abs(Math.cos(ang * 9 + (dd > 0.17 ? 0.35 : 0))) > 0.93 && (Math.abs(dd - 0.14) < px || Math.abs(dd - 0.2) < px)) id = C.TRIM;
            }
          } else if (dd < 0.07) id = C.HUB;                            // Nabe
          else if (li >= 5) id = C.TRIM;                               // Ankerblech hinten
          else continue;
        } else if (outer && tLook === 'serie' && dd < rimR + 0.04) id = C.TIRE2;
        else if (outer && (tLook === 'sport' || tLook === 'semi') && dep < r - 1e-6 && dd > 0.335 && dd < 0.385) {
          const a = Math.atan2(dz, dy);                                // Flankenschrift oben und unten
          if (Math.abs(Math.cos(a)) > 0.72) {
            const col = Math.floor((a + Math.PI) * dd / px), row = Math.floor((dd - 0.335) / px);
            if (col % 4 !== 3 && (col * 7 + row * 3) % 5 !== 0) id = C.TIRELET;
          }
        }
        wg.set(ix, iy, iz, id);
      }
    }
    return wg.mesh(pal, r, [-w / 2 * r, -c * r, -c * r]);
  };
  const geoL = wheelGeo(true), geoR = wheelGeo(false);
  const calL = coarse ? null : wheelGeo(true, 'cal'), calR = coarse ? null : wheelGeo(false, 'cal');
  const wheels = [];
  const wheelX = W2 + flare - 0.03 - tireW / 2 + (police || traffic ? 0 : st.track || 0); // Spurplatten schieben die Räder raus
  for (const [wz, front] of [[zF, true], [zR, false]]) for (const side of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * wheelX, WR, wz - zc);
    pivot.rotation.z = -(front ? st.camberF || 0 : st.camberR || 0) * side; // negativer Sturz: Rad oben nach innen
    const spin = geometriesToGroup(side > 0 ? geoL : geoR, { receiveShadow: false });
    pivot.add(spin);
    group.add(pivot);
    let cal = null;                                                       // Bremssattel hängt am Achsschenkel: lenkt mit, dreht nicht mit
    if (calL) { cal = geometriesToGroup(side > 0 ? calL : calR, { receiveShadow: false }); pivot.add(cal); }
    wheels.push({ pivot, spin, front, cal });
  }
  // Größter sichtbarer Lenkeinschlag: der Vorderreifen (echte Reifen-Voxel) darf bei keiner Karosserie-Neigung wie im
  // Spiel (car.js: Wanken + Nicken zusammen ≤ 2,5 cm an der Radecke) durch die Außenhaut stoßen. Tiefe Autos lenken
  // sichtbar weniger ein, sonst schaut der Reifen durch den Kotflügel.
  let steerVis = 0.7;
  if (!police && !traffic) {
    const hwb = (st.wb || 2.5) / 2, tilts = [[0, 0]];
    for (const f of [0, 0.5, 1]) for (const sr of [-1, 1]) for (const sp of [-1, 1]) tilts.push([sp * 0.025 * (1 - f) / hwb, sr * 0.025 * f / 0.78]);
    const fr = wheels.filter((w) => w.front), pts = [], v = new THREE.Vector3(), M = new THREE.Matrix4();
    for (const w of fr) {
      const ps = [];
      w.spin.updateMatrixWorld(true); M.copy(w.spin.matrixWorld).invert();
      w.spin.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, mo = new THREE.Matrix4().multiplyMatrices(w.spin.matrix, M).multiply(o.matrixWorld);
        for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(mo); if (v.x * Math.sign(w.pivot.position.x) > 0) ps.push(v.x, v.y, v.z); } });
      pts.push([w, ps]);
    }
    const by = body.position.y, baseSet = new Set(), q = new THREE.Quaternion(), E = new THREE.Euler();
    const hits = (a, rec) => {
      let n = 0;
      for (const [w, ps] of pts) { E.set(0, a, w.pivot.rotation.z); q.setFromEuler(E);
        for (const [pt, rl] of tilts) { const cp = Math.cos(pt), sp = Math.sin(pt), cr = Math.cos(rl), sr = Math.sin(rl);
          for (let i = 0; i < ps.length; i += 3) {
            v.set(ps[i], ps[i + 1], ps[i + 2]).applyQuaternion(q).add(w.pivot.position); v.y -= by;
            const y1 = v.y * cp + v.z * sp, z = -v.y * sp + v.z * cp, x = v.x * cr + y1 * sr, y = -v.x * sr + y1 * cr;
            const ix = cell(x + GX * r / 2), iy = cell(y), iz = cell(z + zc + PAD), sg = Math.sign(x);
            if (iy < 1 || !inG(ix, iy, iz) || g.get(ix, iy, iz)) continue;          // in einem Voxel: verdeckt
            const inw = g.get(ix - sg, iy, iz), bel = g.get(ix, iy - 1, iz);
            // durch die Haut nach außen bzw. oben durch den Kotflügel gestoßen: sichtbar
            if ((inw && inw !== 2 && g.get(ix - sg, iy + 1, iz)) || (y > w.pivot.position.y - by + 0.15 && bel && bel !== 2 && g.get(ix, iy - 2, iz))) {
              n++;
            }
          } } }
      return n;
    };
    const base = hits(0);                                        // ohne Lenken (sollte 0 sein, sonst Rasterkante)
    while (steerVis > 0 && hits(steerVis) > base) steerVis = Math.max(0, steerVis - 0.05);
    if (base) console.warn("Reifen sichtbar ohne Lenken", st.car, base);
  }

  // Licht: zwei Scheinwerfer an den Leuchten (leicht nach außen), hinten rotes Licht
  const hx = b.W / 2 - 0.34, front = b.L - zc, rear = -zc;
  let headlight;
  if (!traffic) {
    headlight = new THREE.Group();
    const col = police ? 0xfff3d6 : headCol, inten = (police ? 60 : st.light.intensity) * 1.3 * headK, range = police ? 60 : st.light.range;
    for (const s of [-1, 1]) {
      const sp = new THREE.SpotLight(col, inten, range, 0.3, 0.4, 1.2);
      sp.position.set(s * hx, 0.6, front - 0.1);
      sp.target.position.set(s * (hx + 1.1), -0.6, front + 10);
      headlight.add(sp); body.add(sp.target);
    }
    if (!police) { // Spieler: zwei rote Rücklichter (je Rückleuchte eine Quelle) färben Boden und Wand hinter dem Auto
      if (b.tailC) { tailSum[0] = b.tailC[0]; tailSum[1] = b.tailC[1]; tailSum[2] = 0.08; tailSum[3] = 1; }
      const n = tailSum[3], tx = n ? tailSum[0] / n : b.W / 2 - 0.25, ty = n ? tailSum[1] / n : b.deck - 0.15, tz = Math.min(n ? tailSum[2] / n - zc : rear, rear + 0.04); // nie im Auto (rundes Heck)
      const tails = [];
      for (const s of [-1, 1]) {
        const tl = new THREE.PointLight(0xff2a1a, 1.1 * tailK, 5, 1.8);
        tl.position.set(s * tx, ty, tz - 0.08);   // direkt vor der Leuchte: zwei Lichtflecken statt roter Heckwand
        headlight.add(tl); tails.push(tl);
      }
      headlight.userData.tail = { set intensity(v) { for (const l of tails) l.intensity = v / 2 * tailK; }, lights: tails };
    }
    body.add(headlight);
  } else headlight = new THREE.Object3D();

  // Klappscheinwerfer: set(0) = bündig in der Haube, set(1) = ausgeklappt; dreht um die Hinterkante. Licht kommt nur ausgeklappt.
  let popup = null;
  if (pop && pop.unit.size) {
    const closed = fineMesh(pop.skin, 0, LP, -PAD), pivot = new THREE.Group(), u = fineMesh(pop.unit, 0, LP, -PAD);
    pivot.position.set(0, pop.yh, pop.zh - zc); u.position.set(0, -pop.yh, zc - pop.zh); u.add(popLamp(1), popLamp(-1)); pivot.add(u); body.add(closed, pivot);
    const spots = headlight.children.filter((l) => l.isSpotLight).map((l) => [l, l.intensity]);
    popup = { t: -1, stand: 0, set(t) {
      if (t === this.t) return; this.t = t;
      closed.visible = t <= 0; pivot.visible = t > 0; pivot.rotation.x = pop.ang * (1 - t);
      for (const [l, i] of spots) l.intensity = i * Math.max(0, t * 2 - 1);
    },
    zu(dt, on) { this.set(clamp(this.t + (on ? dt : -dt) / 0.55, 0, 1)); },   // ein Bild weiter Richtung auf/zu
    // Fährt das Auto, klappen sie aus; steht es länger als 2 s, wieder ein. Nachts bleiben sie oben (sonst stünde man im Dunkeln).
    fahrt(speed, licht) {
      const now = performance.now(), dt = Math.min(0.2, (now - (this.last ?? now)) / 1000); this.last = now;
      this.stand = Math.abs(speed) > 0.8 ? 0 : this.stand + dt;
      if (licht || !this.stand) this.on = true; else if (this.stand > 2) this.on = false;
      this.zu(dt, this.on);
    } };
    popup.set(opts.popup ? 1 : 0);
  }

  // Unterbodenbeleuchtung: Lichtschein der Leuchtröhren auf dem Boden + Schein an den Flanken + LED-Leisten + echtes Licht.
  // Stufe st.glowLvl: 0 = nur zwei Röhren an den Schwellern, 1 = rundum (Spieler), 2 = rundum und kräftiger (Gegner S/S+)
  let underglow = null;
  if (!police && !traffic && st.underglow) {
    const lvl = st.glowLvl ?? 1, gw = b.W + 2 * (st.flare || 0), M = 1.3;   // M = Rand, bis zu dem der Schein ausläuft
    const glowMat = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide });
    const mat = glowMat(underglowTexture(gw, b.L, M, st.neon, lvl));
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(gw + 2 * M, b.L + 2 * M), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, glowLight ? 0.03 : 0.06, b.L / 2 - zc);   // Gegner etwas höher, sonst verschwindet er im Gehweg
    plane.renderOrder = 2;
    group.add(plane);
    // Schein, den der Boden an Schweller und Stoßstangen zurückwirft: dicht vor dem Blech, nach oben auslaufend
    const mat2 = glowMat(flankTexture(st.neon)), hh = [0.26, 0.32, 0.4][lvl];
    const wall = (len, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, hh), mat2); m.position.set(x, 0.05 + hh / 2, z); m.rotation.y = ry; m.renderOrder = 2; group.add(m); };
    for (const s of [-1, 1]) {
      wall(b.L * 0.92, s * (gw / 2 + 0.03), b.L / 2 - zc, s * Math.PI / 2);
      if (lvl) wall(gw * 0.9, 0, b.L / 2 - zc + s * (b.L / 2 + 0.12), s > 0 ? 0 : Math.PI);
    }
    const lights = [];
    for (const zz of glowLight ? [zF - zc - 0.4, zR - zc + 0.4] : []) {
      const pl = new THREE.PointLight(st.neon, 5, 5, 1.6);
      pl.position.set(0, 0.12, zz);
      group.add(pl); lights.push(pl);
    }
    // Helligkeit der Scheine (0–1), z. B. tags schwächer
    const setGlow = (v) => { mat.opacity = v; mat2.opacity = v * 0.5; };
    setGlow(0.9);
    underglow = { plane, lights, lvl, setGlow, light: { set intensity(v) { for (const l of lights) l.intensity = v / 2; } } };
  }

  let lightbar = null;
  if (police) {
    const mz = (z1 + z2) / 2, ry = b.roof;
    const mk = (fn) => { const lg = new VoxGrid(GX, GY + 3, GZ); for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY + 3; iy++) for (let ix = 0; ix < GX; ix++) { const id = fn(X(ix), Y(iy), Zp(iz)); if (id) lg.set(ix, iy, iz, id); } return geometriesToGroup(lg.mesh(pal, r, offset), { castShadow: false }); };
    const inBar = (x, y, z) => Math.abs(z - mz) < 0.12 && y > ry - 0.02 && y < ry + 0.13 && Math.abs(x) < 0.55;
    const blue = mk((x, y, z) => inBar(x, y, z) && x < -0.08 ? C.BLUE : 0);
    const red = mk((x, y, z) => inBar(x, y, z) && x > 0.08 ? C.RED : 0);
    const base = mk((x, y, z) => inBar(x, y, z) && Math.abs(x) <= 0.08 ? C.TRIM : 0);
    body.add(blue, red, base);
    lightbar = { blue, red };
  }

  // Lichtkegel am Boden nur beim Verkehr (Spieler und Polizei haben echte Scheinwerfer), Rücklicht-Schein bei allen
  const beam = vehicleLightPlanes({ hx, front, rear, color: police || traffic ? 0xfff3d6 : headCol, beamOpacity: traffic ? 0.3 : 0.16 * headK });
  beam.userData.tailMat.opacity *= tailK;
  beam.visible = false;
  group.add(beam);

  return { group, body, hood, trunk, popup, wheels, steerVis, headlight, underglow, lightbar, beam, tailMat: beam.userData.tailMat, tailK, tailLight: headlight.userData?.tail, exOut: exOut.map(([x, y, z, ...d]) => [x, y + rideH, z - zc, ...d]), nitroAt: nitroAt && [nitroAt[0], nitroAt[1], nitroAt[2] - zc], trunkAt: trunkAt && [trunkAt[0], trunkAt[1], trunkAt[2] - zc, trunkAt[3], trunkAt[4]], dims: { L: b.L, W: b.W, rear: -zc, front: b.L - zc } };
}

// Lichtschein am Boden, aus den Röhren gerechnet: Helligkeit fällt mit dem Abstand zur nächsten Röhre ab (Röhre 14 cm
// über dem Boden), direkt darunter etwas heller, außen in der Neonfarbe auslaufend. Einmal je Autogröße, Farbe und Stufe.
const ugTex = new Map();
function neonPixel(d, i, rgb, a) {
  const hot = clamp((a - 0.8) / 0.4, 0, 1) * 0.35;
  for (let k = 0; k < 3; k++) d[i + k] = Math.round(255 * (rgb[k] + (1 - rgb[k]) * hot));
  d[i + 3] = Math.round(clamp(a, 0, 1) * 255);
}
const rgbOf = (hex) => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
function canvasTex(w, h, fill) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) fill(img.data, (x + w * y) * 4, (x + 0.5) / w, (y + 0.5) / h);
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function underglowTexture(W, L, M, neon, lvl) {
  const key = [W.toFixed(2), L.toFixed(2), neon, lvl].join();
  if (ugTex.has(key)) return ugTex.get(key);
  const rgb = rgbOf(neon ?? 0x00e5ff), HX = W / 2 - 0.1, HZ = L / 2 - 0.15, h2 = 0.14 * 0.14, pow = [0.75, 0.9, 1.15][lvl];
  const tube = (dx, dz) => { const d2 = dx * dx + dz * dz; return 0.75 * h2 / (d2 + h2) + 0.6 * Math.exp(-Math.sqrt(d2) * 1.9); };
  const t = canvasTex(80, 160, (d, i, u, v) => {
    const x = Math.abs((u - 0.5) * (W + 2 * M)), z = Math.abs((v - 0.5) * (L + 2 * M));
    const side = L / 2 - 0.75;                                   // Seitenröhren enden vor den Stoßstangen
    let a = tube(x - HX, Math.max(0, z - side)) + 0.35 * tube(x + HX, Math.max(0, z - side));
    if (lvl) a = Math.max(a, tube(Math.max(0, x - HX + 0.1), z - HZ)) + 0.15 * Math.min(a, 1);
    // zum Rand der Fläche weich auf null
    const ex = (W / 2 + M - x) / 0.7, ez = (L / 2 + M - z) / 0.7;
    neonPixel(d, i, rgb, a * pow * clamp(ex, 0, 1) * clamp(ez, 0, 1));
  });
  ugTex.set(key, t);
  return t;
}
// Schein an der Flanke: unten hell, nach oben und zu den Enden auslaufend
function flankTexture(neon) {
  const key = 'f' + neon;
  if (!ugTex.has(key)) {
    const rgb = rgbOf(neon ?? 0x00e5ff);
    ugTex.set(key, canvasTex(64, 32, (d, i, u, v) => neonPixel(d, i, rgb, 0.8 * v * v * Math.min(1, Math.min(u, 1 - u) * 7))));
  }
  return ugTex.get(key);
}

// Hologramm eines Karosserie-Teils (Front, Schweller, Heck, Kotflügel, Flügel): die Voxel, in denen sich das Auto mit
// dem Teil (stA) vom Auto ohne das Teil (stB) unterscheidet – also genau das Teil, in derselben Auflösung wie am Auto.
// Licht-Hologramm: die linke vordere Ecke des Autos (Scheinwerfer mit Glas, Stoßstange, Kotflügel, bei Unterboden-Neon
// das vordere Stück der Leiste) – genau die Voxel vom Auto (24 Voxel/m)
export function buildCarLampModel(st) {
  return buildCarModel(st, { _noPoke: true, _pick: (v, x, y, z, b) => x > 0.05 && z > b.L - 0.6 && y > 0.02 });
}
// Hologramme der Tönung: Scheiben = ganze Kabine, Rückleuchten = linke hintere Ecke
export function buildCarTintModel(st, k) {
  if (k === 'tint') return buildCarModel(st, { _noPoke: true, _pick: (v, x, y, z, b) => z > b.cab[0] - 0.1 && z < b.cab[3] + 0.1 && y > b.belt });
  if (k === 'tailTint') return buildCarModel(st, { _noPoke: true, _pick: (v, x, y, z) => x > 0.05 && z < 0.5 && y > 0.02 });
  return buildCarLampModel(st);
}
export function buildCarPartModel(stA, stB) {
  const B = buildCarModel(stB, { _grid: true, _noPoke: true, _weit: stA.wingStyle === 'rahmen' });   // gleiches Raster wie stA
  return buildCarModel(stA, { _noPoke: true, _diff: B.g });
}
