// Autos aus feinen Voxeln: Karosserie wird aus Form-Profilen (Meter) erzeugt und
// in beliebiger Auflösung voxelisiert – Spielerauto 0,0625 m (16 Voxel pro Meter),
// Verkehr/Polizei 0,125 m. Mehrere Karosserien (Autohaus), Tuning ändert die Optik.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { vehicleLightPlanes } from './effects.js';
import { buildEngineModel } from './partsModel.js';

export const VS = 0.0625;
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
  f150: { name: 'Ford F-150', L: 5.0, W: 2.0, rOH: 1.08, belt: 0.98, deck: 0.98, hoodF: 0.94, cab: [2.1, 2.16, 3.08, 3.5], roof: 1.56, rc: 0.1, head: 'rect', tail: 'vert', grille: 'f150', bed: [0.06, 2.04], rim: 'steel', tips: 'single', bay: 'front' },
  mx5: { name: 'Mazda MX-5', L: 3.97, W: 1.675, rOH: 0.86, belt: 0.62, deck: 0.64, hoodF: 0.46, cab: [1.0, 1.3, 1.95, 2.45], roof: 1.1, rc: 0.3, head: 'popup', tail: 'oval', grille: 'mouth', softTop: true, rim: 'five', tips: 'single', bay: 'front' },
  w201: { name: 'Mercedes 190 E', L: 4.42, W: 1.68, rOH: 1.0, belt: 0.72, deck: 0.76, hoodF: 0.62, cab: [0.95, 1.4, 2.55, 3.12], roof: 1.25, rc: 0.16, lamp: { grid: ['BGGGGGGG', 'BRRRLLRH', 'BRRRLLRH'], xo: 0.06, top: 0.51 }, head: 'rect', tail: 'rect', grille: 'merc', doors: 4, rim: 'holes', tips: 'single', bay: 'front' },
  e24: { name: 'BMW E24', L: 4.75, W: 1.725, rOH: 1.14, belt: 0.7, deck: 0.74, hoodF: 0.7, cab: [1.05, 1.55, 2.6, 3.22], roof: 1.21, rc: 0.18, head: 'round2', tail: 'rect', grille: 'kidney', rim: 'mesh', tips: 'dual1', bay: 'front' },
  mustang: { name: 'Ford Mustang', L: 4.67, W: 1.8, rOH: 1.1, belt: 0.72, deck: 0.74, hoodF: 0.7, cab: [0.42, 1.65, 2.42, 3.06], roof: 1.15, rc: 0.14, head: 'round', tail: 'tri3', grille: 'mustang', rim: 'steel', tips: 'dual', spoiler: 'duck', bay: 'front' },
  s14: { name: 'Nissan Silvia S14', L: 4.5, W: 1.73, rOH: 1.05, belt: 0.66, deck: 0.7, hoodF: 0.54, cab: [0.85, 1.35, 2.45, 3.1], roof: 1.16, rc: 0.24, lamp: { grid: ['BBGGGG..', '.LLLHRRG', '...HHRRR'], xo: 0.08, top: 0.445 }, head: 'slim', tail: 'rect', grille: 'slot', rim: 'five', tips: 'single', spoiler: 'duck', bay: 'front' },
  rx7: { name: 'Mazda RX-7', L: 4.28, W: 1.76, rOH: 0.95, belt: 0.6, deck: 0.66, hoodF: 0.44, cab: [0.75, 1.3, 2.22, 2.95], roof: 1.1, rc: 0.3, head: 'popup', tail: 'round', grille: 'mouth', rim: 'five', tips: 'dual1', spoiler: 'duck', bay: 'front' },
  p964: { name: 'Porsche 964', L: 4.25, W: 1.652, rOH: 1.0, belt: 0.68, deck: 0.7, deckR: 0.5, hoodF: 0.38, crown: -0.1, topProf: [[0, 0.44], [0.05, 0.55], [0.18, 0.6], [0.36, 0.65], [0.72, 0.7], [2.88, 0.68], [3.6, 0.6], [3.9, 0.55], [4.0, 0.48], [4.1, 0.38], [4.18, 0.31], [4.25, 0.26]], cab: [0.72, 1.18, 2.2, 2.88], roof: 1.19, rc: 0.3, lamp: { grid: ['.RR.', 'RLLR', 'RLLR', '.RR.'], xo: 0.115, top: 0.62, pod: 1, dome: 1.2 }, head: 'frog', tail: 'bar', grille: 'none', rim: 'five', tips: 'dual1', bay: 'rear' },
  nsx: { name: 'Honda NSX', L: 4.43, W: 1.81, rOH: 1.12, belt: 0.6, deck: 0.72, hoodF: 0.42, cab: [1.0, 1.6, 2.3, 2.92], roof: 1.05, rc: 0.3, head: 'popup', tail: 'bar', grille: 'none', intakes: 'side', rim: 'mesh', tips: 'dual1', bay: 'mid' },
  r34: { name: 'Nissan Skyline R34', L: 4.6, W: 1.785, rOH: 1.05, belt: 0.72, deck: 0.76, hoodF: 0.62, cab: [0.95, 1.4, 2.5, 3.15], roof: 1.22, rc: 0.14, lamp: { grid: ['GGGGGGGG', 'HLLHRRRH', 'HLLHRR..'], xo: 0.08, top: 0.51 }, head: 'r34', tail: 'round', grille: 'mesh', rim: 'five', tips: 'single', spoiler: 'pedestal', bay: 'front' },
  supra: { name: 'Toyota Supra', L: 4.52, W: 1.81, rOH: 0.97, belt: 0.74, deck: 0.96, hoodF: 0.5, cab: [0.8, 1.42, 2.37, 3.1], roof: 1.18, rc: 0.42, head: 'supraF', frontRecess: true, lamp: { grid: ['..GGGGG.', '.GLLHLL.', '.GLLHLL.'], xo: 0.13, top: 0.5975 }, tail: 'supra', grille: 'mouth', rim: 'five', tips: 'single', spoiler: 'hoop', bay: 'front', darkLens: true, glass: 0x4c555d, rimColor: 0xcfc3ad, archTrim: 0, tumble: 0.5, sill: 0.11, round: 0.2, crown: 0.07, endR: 0.13, endPow: 1.6, endRr: 0.14, headY: 0.41, cornerBoost: 0.26, dome: 0.28, rcF: 0.66, sideLine: true,
    topProf: [[0, 0.42], [0.05, 0.66], [0.2, 0.88], [0.5, 0.95], [0.8, 0.96], [1.05, 0.86], [1.35, 0.75], [3.1, 0.75], [3.6, 0.71], [4.05, 0.68], [4.35, 0.66], [4.47, 0.645], [4.52, 0.625]],
    roofProf: [[0.8, 0.96], [1.0, 1.05], [1.2, 1.11], [1.42, 1.15], [1.65, 1.17], [1.9, 1.18], [2.15, 1.17], [2.37, 1.145], [2.6, 1.1], [2.85, 0.98], [3.1, 0.76]], roofCrown: 0.08 },
};

const C = { PAINT: 1, TRIM: 2, GLASS: 3, HEAD: 4, TAIL: 5, GRILLE: 6, CHROME: 7, WHITE: 8, BLUE: 9, RED: 10,
  TIRE: 11, RIM: 12, HUB: 13, PAINT2: 14, BLINK: 15, PLATE: 16, INTERIOR: 17, TAIL2: 18, CARBON: 19, SEAT: 40, DASH: 41, HOUSING: 42, INTAKE: 43, LENSG: 44,
  GAP: 20, DISC: 21, CALIPER: 22, LED: 23, NEON: 24, TIRE2: 25, LENS: 26, PLATETXT: 27, REVERSE: 28, TITAN: 29, TITAN2: 30, CANVAS: 31 };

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
  if (z < z0 || z > z3) return -1;
  if (b.roofProf) return prof(b.roofProf, z);
  const base = topAt(b, z);
  if (z < z1) { const u = (z - z0) / (z1 - z0); return lerp(base, b.roof, Math.sqrt(u) * 0.35 + u * 0.65); }
  if (z > z2) { const u = (z - z2) / (z3 - z2); return lerp(b.roof, base, u * 0.85 + u * u * 0.15); }
  const m = (z1 + z2) / 2, h = (z2 - z1) / 2;
  return b.roof - 0.035 * ((z - m) / h) ** 2;
}
function planHW(b, z, boost = 0) {
  let hw = b.W / 2;
  const de = Math.min(z, b.L - z), rc = (z > b.L / 2 && b.rcF ? b.rcF : b.rc) + boost;
  if (de < rc) hw -= rc - Math.sqrt(Math.max(0, rc * rc - (rc - de) ** 2));
  return hw;
}

// ---------------------------------------------------------------------------
export function buildCarModel(st, opts = {}) {
  const { police = false, traffic = false, res, _grid = false } = opts;
  // hinge: Haube als eigenes, aufklappbares Teil (Garage). Motorraum ist dann ausgeschnitten, die Haube deckt ihn zu.
  const hinge = !!opts.hinge && !st.noHood && !police && !traffic;
  const hoodOpen = opts.hoodOpen || hinge;
  const b = BODY[st.body] || BODY.kompakt;
  const r = res || (police || traffic ? 0.125 : VS);
  const fine = r < 0.1;
  const paint = police ? 0x1b2a4a : st.paint;
  const pal = [];
  pal[C.PAINT] = { color: paint, jitter: 0.025 };
  pal[C.PAINT2] = { color: shade(paint, 0.78), jitter: 0.03 };
  pal[C.GAP] = { color: shade(paint, 0.42), jitter: 0.02 };
  pal[C.TRIM] = { color: 0x1b1d20, jitter: 0.05 };
  pal[C.CARBON] = { color: 0x26282c, jitter: 0.16 };
  pal[C.GLASS] = { color: b.glass ?? 0x1d3349, jitter: 0.06, group: 'glass' };
  pal[C.HOUSING] = { color: 0x333438, jitter: 0.04 };
  pal[C.LENSG] = { color: 0xa2a3a5, jitter: 0.03 }; // Scheinwerferlinse hellgrau wie Vorlage
  pal[C.INTAKE] = { color: 0x1d1e20, jitter: 0.05 };
  pal[C.SEAT] = { color: 0x4a3f38, jitter: 0.08 };
  pal[C.DASH] = { color: 0x2e3034, jitter: 0.05 };
  pal[C.INTERIOR] = { color: 0x3b332d, jitter: 0.1 };
  pal[C.HEAD] = { color: police || traffic ? 0xfff3d6 : st.light.color, group: 'glow', jitter: 0 };
  pal[C.LED] = { color: 0xf4f8ff, group: 'glow', jitter: 0 };
  pal[C.LENS] = { color: b.lamp ? 0x4a5058 : b.darkLens ? 0xb4bec8 : 0xd6dee6, jitter: 0.02, group: 'glass' }; // Scheinwerferglas, durchsichtig
  pal[C.TAIL] = { color: 0xd8141a, group: 'glow', jitter: 0 };
  pal[C.TAIL2] = { color: 0x7a0f12, jitter: 0.05 };
  pal[C.REVERSE] = { color: 0xe8e8e8, jitter: 0.02 };
  pal[C.BLINK] = { color: 0xff9a1f, group: 'glow', jitter: 0 };
  pal[C.GRILLE] = { color: 0x0e0f10, jitter: 0.06 };
  pal[C.CHROME] = { color: 0xc8ccd2, jitter: 0.06 };
  pal[C.WHITE] = { color: 0xf2f2f2, jitter: 0.03 };
  pal[C.PLATE] = { color: 0xeeeee6, jitter: 0.02 };
  pal[C.PLATETXT] = { color: 0x22252a, jitter: 0.02 };
  pal[C.BLUE] = { color: 0x1e6bff, group: 'glow', jitter: 0 };
  pal[C.RED] = { color: 0xff2020, group: 'glow', jitter: 0 };
  pal[C.TIRE] = { color: 0x151515, jitter: 0.05 };
  pal[C.TIRE2] = { color: 0x2a2a2a, jitter: 0.05 };
  pal[C.RIM] = { color: st.wide ? 0xd4af37 : st.rimColor ?? b.rimColor ?? (st.lip ? 0x34373c : 0xc2c7cf), jitter: 0.04 };
  pal[C.HUB] = { color: 0x55595f, jitter: 0.05 };
  pal[C.DISC] = { color: 0x7d8084, jitter: 0.08 };
  pal[C.CALIPER] = { color: st.caliper ?? 0xd32f2f, jitter: 0.04 };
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
  const AIR = st.rideBase != null ? 0.03 : 0.09; // Luft über dem Reifen bei rideRef
  const wide = !!st.wide;
  const flare = wide ? 0.11 : 0;
  const tireW = wide ? 0.28 : 0.24;
  const PAD = 0.14;
  const GX = Math.ceil((b.W + 0.5) / r / 2) * 2, GY = Math.ceil((b.roof + 0.55) / r), GZ = Math.ceil((b.L + PAD * 2) / r);
  const X = (ix) => (ix + 0.5) * r - GX * r / 2;
  const Y = (iy) => (iy + 0.5) * r;
  const Zp = (iz) => (iz + 0.5) * r - PAD;
  const doorF = z3 - 0.04, doorR = b.doors === 4 ? (z1 + z2) / 2 - 0.1 : Math.max(z1 + 0.15, z3 - 1.15), door2 = b.doors === 4 ? z1 + 0.06 : -9;
  const bPillar = b.doors === 4 ? (z1 + z2) / 2 - 0.1 : z1 + 0.18;

  // Region pro Voxel: 1 Unterbau, 2 Kabine, >=100 direkte Farbe (Anbauteile)
  const reg = new Int16Array(GX * GY * GZ);
  const I = (ix, iy, iz) => ix + GX * (iy + GY * iz);
  const inG = (ix, iy, iz) => ix >= 0 && iy >= 0 && iz >= 0 && ix < GX && iy < GY && iz < GZ;
  const R = (ix, iy, iz) => (inG(ix, iy, iz) ? reg[I(ix, iy, iz)] : 0);

  // Motorraum (nur bei offener Haube ausgeschnitten): vorne, Mitte (hinter der Kabine) oder Heck
  const bayKind = b.bay || 'front';
  const bay = (hoodOpen || st.noHood) && !police && !traffic ? (bayKind === 'front' ? [z3 + 0.12, b.L] : bayKind === 'mid' ? [0.3, z0 - 0.02] : [0, z0 - 0.04]) : null;
  const archD = (z, y) => Math.min(Math.hypot(z - zR, y - yc), Math.hypot(z - zF, y - yc));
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
      const endCut = z < inset || z > b.L - inset;
      const hwY = planHW(b, z, (b.cornerBoost ?? 0.22) * sy * sy);
      for (let ix = 0; ix < GX; ix++) {
        const x = X(ix), ax = Math.abs(x);
        let v = 0;
        const ad = archD(z, y);
        let hw = hwY;
        // Kotflügel-Buckel (vorne/hinten außen höher als die Haubenmitte)
        let topX = top;
        if (z > z3 || z < z0) topX -= (b.crown ?? 0.035) * (ax / W2b) ** 2;
        { // Kotflügel decken die Räder immer ab
          const dzW = Math.min(Math.abs(z - zF), Math.abs(z - zR));
          const fz = clamp((WR + 0.22 - dzW) / 0.14, 0, 1), sx = clamp((ax - (W2b - 0.58)) / 0.14, 0, 1);
          const need = yc + WR + AIR + 0.01;
          if (topX < need) topX += (need - topX) * fz * sx;
        }
        if (b.fenders) {
          const side = clamp((ax - (W2b - 0.62)) / 0.28, 0, 1);
          if (z > z3 + 0.05) topX += b.fenders * side - 0.02 * (1 - side);
          else if (z < z0 + 0.1) topX += b.fenders * 0.7 * side;
        }
        if (wide && ad < WR + 0.28 && y > yc - 0.12) hw += flare * clamp((WR + 0.28 - ad) / 0.08, 0, 1);
        if (b.round) { // runde Schultern und Unterkante
          const rr = b.round;
          if (y > topX - rr) hw -= rr - Math.sqrt(Math.max(0, rr * rr - (y - (topX - rr)) ** 2));
        } else if (y > top - 0.1) hw -= (y - (top - 0.1)) * 0.9;
        { const rb = 0.17; if (y < rb) hw -= rb - Math.sqrt(Math.max(0, rb * rb - (rb - y) ** 2)); } // runde Unterkante
        { // Kotflügel decken die Reifen auch seitlich ab: über dem Rad nie schmaler als Reifen-Außenkante + 2 cm
          const dzW = Math.min(Math.abs(z - zF), Math.abs(z - zR)), tOut = W2b + flare - 0.03 + 0.06;
          if (dzW < WR + 0.08 && y > yc - 0.05 && y <= topX) hw = Math.max(hw, tOut);
        }
        if (y >= bottom && y <= topX && ax <= hw && !endCut) v = 1;
        else if (b.dome && roof > 0 && y > topX) {
          const m = (z1 + z2) / 2, k = b.dome * (ax / 0.75) ** 2;
          const zl = z > m ? Math.max(m, z + k) : Math.min(m, z - k);
          const rl = zl > z3 || zl < z0 ? -1 : roofAt(b, zl) - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2;
          const t = (y - top) / Math.max(0.05, b.roof - top);
          const hwc = (hw0 - 0.1) * (1 - 0.28 * t) * Math.sqrt(Math.max(0, 1 - t ** 4));
          if (y <= rl && ax <= hwc) v = 2;
        } else if (roof > 0 && y > topX && y <= roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2) {
          const hwc = hw0 - 0.1 - (y - top) * (b.tumble ?? 0.3) - (z > z2 ? (z - z2) * 0.05 : 0);
          if (ax <= hwc) v = 2;
        }
        if (v && ad < WR + AIR && ax > 0.5 && !(y > yc && (v === 2 || y + r > topX))) v = 0;  // Radhäuser (9 cm Luft, Federweg 2,5 cm); oberste Lage über dem Rad bleibt als Kotflügel
        if (v === 1 && b.bed && z > b.bed[0] && z < b.bed[1] && y > 0.5 && ax < hw0 - 0.07 && !(ad < WR + AIR + 0.07 && ax > 0.4)) v = 0; // Ladefläche (Radkästen bleiben stehen)
        // Haube ab: Motorraum folgt der Karosserieform (Wand 1-2 Voxel), Radhäuser bleiben geschlossen, Bug/Heck bleiben ganz
        if (v === 1 && bay && z > bay[0] && z < bay[1] && ax < hw - 0.09
          && (bayKind !== 'front' || z < b.L - inset - 0.17) && (bayKind !== 'rear' || z > inset + 0.17)) {
          const zA = bayKind === 'front' ? zF : zR;                          // Achse im Motorraum
          const wellX = hw - 0.4;                                              // Innenkante Radhaus
          const tower = Math.hypot(ax - (hw - 0.34), (z - zA) * 1.1) < 0.12 && y < topX - 0.05 - Math.max(0, Math.hypot(ax - (hw - 0.34), z - zA) - 0.06) * 0.8;
          const tub = ad < WR + AIR + 0.04 && ax > wellX - Math.max(0, ad - WR) * 0.6; // runde Radhausschale
          const apron = ax > wellX - 0.06 && y < topX - 0.1 && y > yc + WR - 0.05 && Math.abs(z - zA) < WR + 0.35; // Federbein-Blech
          const floor = y <= 0.12 + Math.max(0, ax - (hw - 0.5)) * 0.4;        // Boden mit runder Kante
          if (floor) v = 100 + C.TRIM;
          else if (!(tower || tub || apron)) v = 0;
        }
        if (v) reg[I(ix, iy, iz)] = v;
      }
    }
  }
  const put = (x, y, z, id) => { const ix = Math.floor((x + GX * r / 2) / r), iy = Math.floor(y / r), iz = Math.floor((z + PAD) / r); if (inG(ix, iy, iz)) reg[I(ix, iy, iz)] = 100 + id; };
  const boxM = (xa, xb, ya, yb, za, zb, id, sym = true) => {
    for (let z = za; z <= zb + 1e-6; z += r) for (let y = ya; y <= yb + 1e-6; y += r) for (let x = xa; x <= xb + 1e-6; x += r) { put(x, y, z, id); if (sym) put(-x - 1e-4, y, z, id); }
  };

  // Spiegel
  { const hwm = planHW(b, z3) - 0.06; boxM(hwm, hwm + 0.14, topAt(b, z3) + 0.05, topAt(b, z3) + 0.15, z3 - 0.2, z3 - 0.1, upper); }
  // Bodykit
  if (st.lip) {
    boxM(0, b.W / 2 - 0.1, 0, 0.04, b.L - 0.08, b.L + 0.07, C.CARBON);
    for (let x = 0; x < b.W / 2 - 0.2; x += 0.16) boxM(x, x + r * 0.9, 0, 0.1, -0.06, 0.12, C.CARBON);
  }
  if (st.skirts) boxM(planHW(b, b.L / 2) + flare - 0.03, planHW(b, b.L / 2) + flare + 0.04, 0, 0.11, zR + WR + 0.12, zF - WR - 0.12, C.CARBON);
  const deckTop = topAt(b, 0.25);
  if (st.wing) {
    boxM(0.4, 0.4 + r, deckTop, deckTop + 0.28, 0.16, 0.26, C.CARBON);
    boxM(0, b.W / 2 - 0.08, deckTop + 0.28, deckTop + 0.32, 0.02, 0.36, C.CARBON);
    boxM(b.W / 2 - 0.09, b.W / 2 - 0.05, deckTop + 0.16, deckTop + 0.4, 0.0, 0.4, upper);
  } else if (b.spoiler === 'duck') {
    boxM(0, b.W / 2 - 0.14, deckTop, deckTop + 0.06, 0.02, 0.12, upper);
  } else if (b.spoiler === 'hoop') {
    // Supra: Bogen-Heckflügel, Enden laufen seitlich auf den Kofferraumdeckel
    boxM(0, b.W / 2 + 0.02, deckTop + 0.24, deckTop + 0.3, 0.1, 0.42, upper);
    boxM(b.W / 2 - 0.2, b.W / 2 - 0.12, deckTop - 0.04, deckTop + 0.24, 0.2, 0.42, upper);
    boxM(b.W / 2 - 0.04, b.W / 2 + 0.02, deckTop + 0.14, deckTop + 0.3, 0.1, 0.42, upper);
  } else if (b.spoiler === 'pedestal') {
    boxM(0.42, 0.42 + r, deckTop, deckTop + 0.14, 0.08, 0.2, upper);
    boxM(0, b.W / 2 - 0.1, deckTop + 0.14, deckTop + 0.18, 0.02, 0.26, upper);
    boxM(b.W / 2 - 0.12, b.W / 2 - 0.08, deckTop + 0.08, deckTop + 0.24, 0.0, 0.26, upper);
  } else if (!police && !traffic && !b.bed && !b.rim) {
    boxM(0, b.W / 2 - 0.16, deckTop, deckTop + 0.05, 0.03, 0.12, C.PAINT2);
  }
  // Echte Vertiefungen in der Front (Scheinwerfergehäuse, Lufteinlässe): ausgehöhlt statt aufgemalt
  const lampOn = !!b.lamp && !police && !traffic;
  if (lampOn) {
    // Scheinwerfer Voxel für Voxel als Raster (b.lamp.grid, Spalte 0 = außen, Zeile 0 = oben), echt eingelassen:
    //   G Glas vor dunklem Gehäuse, H dunkles Gehäuse, L Linse (hellgrau, steht vor), R Chrom-Reflektor,
    //   B Blinker, . Karosserie
    const V = 0.0625, lp = b.lamp, GRID = lp.grid, NC = GRID[0].length, NR = GRID.length;
    const xo = b.W / 2 - lp.xo, yt = lp.top;   // Außenkante, Oberkante Zeile 0
    const CELL = { G: [0.125, C.HOUSING], H: [0.125, C.HOUSING], L: [0.0625, C.LENSG], R: [0.125, C.CHROME], B: [0.0625, C.BLINK] };
    const recess = (ax, y) => {
      const col = Math.floor((xo - ax) / V), row = Math.floor((yt - y) / V);
      if (col >= 0 && col < NC && row >= 0 && row < NR && GRID[row][col] !== '.') { const [d, back] = CELL[GRID[row][col]]; return { d, glass: true, back, lens: false, bulge: lp.dome && Math.hypot(col + 0.5 - NC / 2, row + 0.5 - NR / 2) < lp.dome }; }
      if (b.frontRecess) { // Supra: breiter Einlass und kleine Öffnung außen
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
  // Motorraum-Details (nur ohne Haube sichtbar): Kühler, Spritzwand, Bremskraftverstärker, Batterie, Behälter
  if (bay) {
    const sideZ = (zz) => topAt(b, zz);
    if (bayKind === 'front') {
      const zr = b.L - 0.3, tr = sideZ(zr) - 0.06, hwr = planHW(b, zr) - 0.24;
      boxM(0, hwr, 0.16, tr - 0.06, zr - 0.06, zr, C.GRILLE);          // Kühlernetz
      boxM(0, hwr, tr - 0.06, tr, zr - 0.08, zr + 0.02, upper);          // Schlossträger in Wagenfarbe
      boxM(0, 0.24, 0.2, tr - 0.1, zr - 0.12, zr - 0.07, C.TRIM);         // Lüfterzarge
      const zb = bay[0] + 0.02, tw = sideZ(zb + 0.1);
      boxM(0, planHW(b, zb) - 0.12, tw - 0.22, tw - 0.02, zb, zb + 0.06, C.TRIM, true); // Spritzwand-Dämmung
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
      boxM(0, planHW(b, zw) - 0.12, 0.14, tw - 0.03, zw - 0.05, zw, C.TRIM, true); // Trennwand zum Innenraum
    }
  }
  if (st.scoop && !bay) {
    // Kompressor schaut aus der Haube: Chrom-Lader mit schwarzer Ansaughutze
    const zs = bayKind === 'front' ? z3 + 0.35 : 0.3, t = topAt(b, zs + 0.25);
    boxM(0, 0.18, t - 0.04, t + 0.12, zs, zs + 0.5, C.CHROME);
    boxM(0, 0.12, t + 0.12, t + 0.22, zs + 0.08, zs + 0.42, C.TRIM);
    boxM(0, 0.08, t + 0.2, t + 0.22, zs + 0.12, zs + 0.38, C.GRILLE);
  }
  // Auspuff: Serie je Auto (b.tips) oder Tuning-Anlage (st.exhaust)
  const tipStyle = st.exhaust || b.tips || (st.cyl === 8 ? 'v8' : st.turbo ? 'turbo' : 'single');
    const tipSet = { single: [[[0.5, 0.04]], [1]], dual1: [[[0.42, 0.035], [0.54, 0.035]], [1]], dual: [[[0.5, 0.05]], [1, -1]], titan: [[[0.48, 0.075]], [1]],
    v8: [[[0.42, 0.055], [0.56, 0.055]], [1, -1]], turbo: [[[0.5, 0.065]], [1, -1]], side: [[], []] }[tipStyle] || [[[0.5, 0.045]], [1]];
  for (const [tx, tr] of tipSet[0]) for (const sd of tipSet[1]) for (let y = 0.05; y < 0.3; y += r) for (let x = -tr - r; x <= tr + r; x += r) {
    const d = Math.hypot(x, y - 0.13);
    if (d > tr + 0.005) continue;
    for (let z = -0.09; z < 0.06; z += r) put(sd * tx + x, y, z, d > tr - r * 1.1 || !fine ? (tipStyle === 'titan' ? (z < -0.03 ? C.TITAN2 : C.TITAN) : C.CHROME) : C.TRIM);
  }
  if (tipStyle === 'side') { // Straight Pipe: Rohr kommt vor dem rechten Hinterrad seitlich raus
    const zs = zR + WR + 0.2, xs = planHW(b, zs) + 0.02;
    for (let x = xs - 0.3; x <= xs + 0.06; x += r) for (let y = 0.07; y <= 0.17; y += r) for (let z = zs - 0.05; z <= zs + 0.05; z += r) put(x, y, z, Math.hypot(y - 0.12, z - zs) < 0.03 && x > xs ? C.TRIM : C.CHROME);
  }
  if (police) { boxM(0.35, 0.42, 0.1, 0.5, b.L + 0.02, b.L + 0.1, C.TRIM); boxM(0, 0.42, 0.42, 0.48, b.L + 0.02, b.L + 0.1, C.TRIM); }

  // --- Farben/Details nach Lage und Sichtbarkeit ---
  const g = new VoxGrid(GX, GY, GZ);
  const hl = b.hoodF - 0.09;
  const tl = b.deck - 0.07;
  const W2 = b.W / 2;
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
  const tailAt = (ax, y) => {
    switch (b.tail) {
      case 'round': { for (const cx of [W2 - 0.2, W2 - 0.4]) { const d = Math.hypot(ax - cx, y - (tl - 0.1)); if (d < 0.065) return C.TAIL; if (d < 0.085) return C.TRIM; } return 0; }
      case 'bar': if (y > tl - 0.12 && y < tl - 0.03 && ax < W2 - 0.05) return ax < 0.3 ? C.TAIL2 : (fine && Math.floor(ax / 0.0625) % 4 === 0 ? C.TAIL2 : C.TAIL); return 0;
      case 'tri3': {
        if (!(ax > W2 - 0.5 && ax < W2 - 0.1 && y > tl - 0.17 && y < tl - 0.02)) return 0;
        const u = (ax - (W2 - 0.5)) / 0.4 * 3; return u % 1 < 0.22 || y < tl - 0.15 || y > tl - 0.04 ? C.CHROME : C.TAIL;
      }
      case 'supra': // rote Leuchten außen, schwarze Blende dazwischen
        if (y > tl - 0.13 && y < tl - 0.02 && ax < W2 - 0.08) return ax > W2 - 0.52 ? (ax > W2 - 0.2 && y < tl - 0.08 ? C.BLINK : C.TAIL) : C.TRIM;
        return 0;
      case 'round1': { const d = Math.hypot(ax - (W2 - 0.32), y - (tl - 0.1)); return d < 0.05 ? C.REVERSE : d < 0.11 ? C.TAIL : d < 0.13 ? C.TRIM : 0; }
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
  const cabinIn = (ax, y, z, v) => !b.bed && z > z0 + 0.05 && z < z3 && y > floorY && (v === 2 || (y > floorY && ax < planHW(b, z) - 0.12 && z > z0 + 0.1 && z < z3 - 0.06));
  const seatZ = z1 - 0.05 + Math.min(0.35, (z2 - z1) * 0.25); // Vorderkante der Rückenlehne
  const interiorAt = (x, y, z) => {
    const ax = Math.abs(x);
    // Vordersitze
    if (ax > 0.16 && ax < 0.6) {
      if (z > seatZ && z < seatZ + 0.5 && y < floorY + 0.16) return C.SEAT;               // Sitzfläche
      if (z > seatZ - 0.12 && z < seatZ && y < floorY + 0.62 + (z - seatZ) * 0.5) return C.SEAT; // Lehne
      if (z > seatZ - 0.12 && z < seatZ - 0.02 && y > floorY + 0.62 && y < floorY + 0.74 && ax > 0.26 && ax < 0.5) return C.SEAT; // Kopfstütze
    }
    if (ax < 0.1 && z > seatZ && z < z3 - 0.2 && y < floorY + 0.2) return C.DASH; // Mittelkonsole
    // Armaturenbrett unter der Windschutzscheibe
    const dz = Math.max(z2, z3 - 0.38);
    if (z > dz && y < topAt(b, z) + 0.08 && y > topAt(b, z) - 0.22) return C.DASH;
    // Lenkrad (Fahrer links = +x)
    const sz = dz - 0.06;
    if (Math.abs(z - sz) < r * 0.6) { const d = Math.hypot(x - 0.38, y - (topAt(b, z) + 0.02)); if (d < 0.17 && d > 0.17 - r * 1.2 || d < 0.04) return C.TRIM; }
    return 0;
  };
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
      const ad = archD(z, y);
      if (ad < WR + AIR + r * (b.archTrim ?? 1.6) && ax > 0.5 && !eT) id = C.TRIM;
      if (y < (b.archTrim === 0 ? 0.04 : 0.1) && eS) id = C.TRIM;
      // Front
      if (z > b.L - 0.24 && (eF || eT)) {
        const h = headAt(ax, y); const gr = grilleAt(ax, y, ix, iy);
        if (h) id = h; else if (gr) id = gr;
        else if (b.sideVent && eF && ((y > 0.1 && y < 0.24 && ax < W2 - 0.44) || (y > 0.1 && y < 0.27 && ax > W2 - 0.38 && ax < W2 - 0.31))) id = C.GRILLE; // Supra: breiter Einlass + kleine Öffnung außen
        else if (b.sideVent) { /* sonst Wagenfarbe */ }
        else if (!b.frontRecess && y < (b.grille === 'mouth' ? 0.3 : 0.2) && y > 0.05 && ax < W2 - (b.grille === 'mouth' ? 0.32 : 0.2) && eF) id = st.turbo && fine && iy % 2 ? C.CHROME : C.GRILLE;
        else if (eF && ax < 0.26 && y > 0.21 && y < 0.33 && !b.intakes && !b.frontRecess) id = fine && (ix * 7 + iy * 3) % 5 === 0 && ax < 0.22 && y > 0.23 && y < 0.31 ? C.PLATETXT : C.PLATE;
        if (b.intakes && eF && y < hl - 0.12 && y > 0.06 && ax > 0.25 && ax < W2 - 0.15) id = C.GRILLE;
      }
      // Heck
      if (z < 0.22 && (eB || eT) && !(eT && z > 0.12)) {
        const tt = tailAt(ax, y);
        if (tt) id = tt;
        else if (eB && ax < 0.27 && y > tl - 0.33 && y < tl - 0.19) id = fine && (ix * 5 + iy * 3) % 4 === 0 && ax < 0.23 && y > tl - 0.31 && y < tl - 0.21 ? C.PLATETXT : C.PLATE;
        else if (eB && y < 0.2 && ax < W2 - 0.1 && b.intakes) id = C.GRILLE;
      }
      // Seite
      if (eS && !eT && fine) {
        if (Math.abs(z - doorF) < r * 0.6 && y > 0.1 && y < top - 0.02) id = C.GAP;
        if (Math.abs(z - doorR) < r * 0.6 && y > 0.1 && y < top - 0.02) id = C.GAP;
        if (Math.abs(z - door2) < r * 0.6 && y > 0.1 && y < top - 0.02) id = C.GAP;
        if (Math.abs(y - (top - 0.13)) < r * 0.6 && z > doorR + 0.05 && z < doorR + 0.2) id = C.CHROME;
        if (b.doors === 4 && Math.abs(y - (top - 0.13)) < r * 0.6 && z > door2 + 0.05 && z < door2 + 0.2) id = C.CHROME;
        if (Math.abs(y - (top - 0.24)) < r * 0.5 && z > 0.2 && z < b.L - 0.2 && id === upper) id = C.PAINT2;
        if (z > b.L - 0.42 && z < b.L - 0.34 && Math.abs(y - (hl - 0.12)) < r && !lampOn) id = C.BLINK;
        if (x > 0 && z > zR + 0.48 && z < zR + 0.62 && y > top - 0.22 && y < top - 0.08 && (Math.abs(z - zR - 0.48) < r || Math.abs(z - zR - 0.62) < r || Math.abs(y - top + 0.22) < r || Math.abs(y - top + 0.08) < r)) id = C.GAP;
        if (b.sideLine && (Math.abs(y - 0.36) < r * 0.6 && z > zR + WR + 0.1 && z < zR + WR + 1.45 || Math.abs(y - 0.42) < r * 0.6 && z > zR + WR + 0.1 && z < zR + WR + 0.2)) id = C.TRIM;
        if (b.intakes && z > zR + 0.32 && z < zR + 0.85 && y > 0.25 && y < top - 0.12 && ((iy + iz) % 2 || z < zR + 0.38)) id = C.GRILLE;
      }
      if (st.underglow && !police && !traffic && y < r * 1.5 && eS) id = C.NEON;
      if (eT && b.hoodLens && z > b.L - 0.42 && ax > W2 - 0.5 && ax < W2 - 0.1 && (b.L - z) > (ax - (W2 - 0.5)) * 0.35 + 0.08) id = C.LENS; // Supra: Scheinwerfer ziehen sich auf die Haube
      if (eT && fine && b.head === 'popup' && z > b.L - 0.62 && z < b.L - 0.16 && ax > W2 - 0.48 && ax < W2 - 0.1 && (z < b.L - 0.58 || z > b.L - 0.2 || ax < W2 - 0.44 || ax > W2 - 0.14)) id = C.GAP;
      if (eT && fine) {
        if (Math.abs(z - (z3 + 0.07)) < r * 0.6) id = C.GAP;
        if (z > z3 && z < z3 + 0.05 && !b.darkLens) id = C.TRIM;
        if (Math.abs(z - (z0 - 0.06)) < r * 0.6 && !b.bed && z0 > 0.3) id = C.GAP;
        if (b.bed && z < b.bed[1] + 0.02 && z > b.bed[0] - 0.02 && y < 0.55) id = C.TRIM;
      }
    } else {
      const roof = roofAt(b, z);
      let hwc = planHW(b, z) - 0.1 - (y - top) * (b.tumble ?? 0.3);
      if (b.dome) { const t = (y - top) / Math.max(0.05, b.roof - top); hwc = (planHW(b, z) - 0.1) * (1 - 0.28 * t) * Math.sqrt(Math.max(0, 1 - t ** 4)) + 0.04; }
      const onRoof = y > roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2 - r * 1.2 && z > z1 - 0.02 && z < z2 + 0.02;
      id = C.GLASS;
      const eSw = eS && ax > hwc - 0.14; // echte Seitenfläche (nicht nur Stufe der Wölbung)
      if (b.dome && eT && y > roof - (b.roofCrown ?? 0.04) * (ax / 0.75) ** 2 - 0.1 && z > z1 - 0.1 && z < z2 + 0.08) id = st.blackRoof ? C.TRIM : upper;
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
    g.set(ix, iy, iz, id);
  }

  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = rideH;
  group.add(body);
  const zc = zR + WB / 2;
  const offset = [-GX / 2 * r, 0, -PAD - zc];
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
  if (_grid) return { g, reg };
  // Aufklappbare Haube: Außenhaut des geschlossenen Autos über dem Motorraum (+ 1 Lage darunter) wird ein eigenes Teil mit Scharnier an der Kabinenseite
  let hood = null;
  if (hinge && bay) {
    const cl = buildCarModel(st, { res: r, _grid: true });
    const hg = new VoxGrid(GX, GY, GZ), CR = (ix, iy, iz) => (inG(ix, iy, iz) ? cl.reg[I(ix, iy, iz)] : 0);
    let n = 0;
    for (let iz = 0; iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) for (let iy = GY - 1; iy >= 0; iy--) {
      const k = I(ix, iy, iz), id = cl.g.get(ix, iy, iz), z = Zp(iz);
      if (!cl.reg[k] || (reg[k] && (reg[k] < 100 || Y(iy) < topAt(b, z) - 2 * r)) || !id || z < bay[0] - r || z > bay[1] + r) continue;
      const exp = !CR(ix, iy + 1, iz) || !CR(ix + 1, iy, iz) || !CR(ix - 1, iy, iz) || !CR(ix, iy, iz + 1) || !CR(ix, iy, iz - 1);
      if (!exp) continue;
      if (CR(ix, iy + 1, iz) && Y(iy) < topAt(b, z) - 0.2) continue;               // nur die Haut oben, nicht die Seitenwände
      hg.set(ix, iy, iz, id); g.set(ix, iy, iz, 0); n++;
      if (iy > 0 && cl.reg[I(ix, iy - 1, iz)] && !(reg[I(ix, iy - 1, iz)] && reg[I(ix, iy - 1, iz)] < 100) && !hg.get(ix, iy - 1, iz)) { hg.set(ix, iy - 1, iz, C.PAINT2); g.set(ix, iy - 1, iz, 0); }
    }
    // Rest der Karosserie wie beim geschlossenen Auto (Scheinwerfer, Kanten bleiben exakt gleich); nur neu freigelegte Zellen (Motorraum-Wände) und Anbauteile aus dem offenen Bau
    const cut = (ix, iy, iz) => inG(ix, iy, iz) && cl.reg[I(ix, iy, iz)] && !(reg[I(ix, iy, iz)] && reg[I(ix, iy, iz)] < 100) && !hg.get(ix, iy, iz);
    for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
      const k = I(ix, iy, iz), v = reg[k];
      if (v >= 100 && !cl.reg[k] && Y(iy) > topAt(b, Zp(iz)) - 3 * r) { g.set(ix, iy, iz, 0); continue; } // Motorraum-Teile, die über die geschlossene Haube ragen
      if (!v || !cl.reg[k] || hg.get(ix, iy, iz)) continue;
      if (v >= 100) { if (cl.reg[k] >= 100) g.set(ix, iy, iz, cl.g.get(ix, iy, iz)); continue; } // Anbauteile wie Leuchten: wie geschlossen
      const fresh = cut(ix + 1, iy, iz) || cut(ix - 1, iy, iz) || cut(ix, iy + 1, iz) || cut(ix, iy - 1, iz) || cut(ix, iy, iz + 1) || cut(ix, iy, iz - 1);
      const shown = !CR(ix + 1, iy, iz) || !CR(ix - 1, iy, iz) || !CR(ix, iy + 1, iz) || !CR(ix, iy - 1, iz) || !CR(ix, iy, iz + 1) || !CR(ix, iy, iz - 1);
      if (!fresh || shown) g.set(ix, iy, iz, cl.g.get(ix, iy, iz));
    }
    if (n) {
      const front = bayKind === 'front', zh = front ? bay[0] : bay[1];
      const pivot = new THREE.Group();
      pivot.position.set(0, topAt(b, zh) + r, zh - zc);
      const m = geometriesToGroup(hg.mesh(pal, r, offset, true, [0.38, 0.6, 0.8, 1.0]), { receiveShadow: false });
      m.position.set(0, -pivot.position.y, -pivot.position.z);
      pivot.add(m); body.add(pivot);
      hood = { pivot, dir: front ? -1 : 1, max: front ? 1.15 : 1.0, set(t) { pivot.rotation.x = this.dir * this.max * t; } };
    }
  }
  body.add(geometriesToGroup(g.mesh(pal, r, offset, true, [0.38, 0.6, 0.8, 1.0]), { receiveShadow: false })); // kräftigere Schatten in Ecken/Vertiefungen
  if (bay) {
    const front = bayKind === 'front';
    // Motor im Motorraum
    const em = buildEngineModel(st.engineId, { stage: st.engineStage, turboKind: st.turboKind });
    let minTop = 9;
    const eb = front ? [bay[0], b.L - 0.3] : bayKind === 'rear' ? [0.3, bay[1]] : bay;
    for (let z = eb[0]; z <= eb[1]; z += r) minTop = Math.min(minTop, topAt(b, z));
    const eg = em.group;
    if (bayKind === 'mid') eg.rotation.y = Math.PI / 2;
    if (bayKind === 'rear') eg.rotation.y = Math.PI;
    const ey = Math.max(-0.2, minTop - em.size.y + (hinge ? -0.14 : bayKind === 'rear' ? 0.1 : 0.02)); // mit Klapphaube: Platz für die 2 Voxel dicke Haube
    eg.position.set(0, ey, (eb[0] + eb[1]) / 2 - zc - (front ? 0.05 : 0));
    body.add(eg);
  }

  // --- Unterboden (sieht man auf der Hebebühne): Ölwanne, Getriebe, Kardanwelle, Differenzial, Tank, Auspuff je Anlage ---
  if (!police && !traffic && fine) {
    const ug = new VoxGrid(GX, 2, GZ);
    const ix = (x) => Math.floor((x + GX * r / 2) / r), iz = (z) => Math.floor((z + PAD) / r);
    const ub = (xa, xb, za, zb, ya, yb, id, sym = true) => { for (let a = ix(xa); a <= ix(xb); a++) for (let c = iz(za); c <= iz(zb); c++) for (let y = ya; y <= yb; y++) { ug.set(a, y, c, id); if (sym) ug.set(ix(-X(a)), y, c, id); } };
    const front = bayKind === 'front';
    const zEng = front ? zF + 0.15 : bayKind === 'rear' ? zR - 0.45 : zR + 0.55;  // Mitte Ölwanne
    ub(0, 0.22, zEng - 0.22, zEng + 0.22, 0, 1, C.HOUSING);                          // Ölwanne
    for (let z = zEng - 0.18; z <= zEng + 0.18; z += 2 * r) ub(0, 0.2, z, z, 0, 0, C.DISC); // Kühlrippen
    ub(0, 0.04, zEng + 0.23, zEng + 0.3, 0, 0, C.CHROME);                            // Ablassschraube
    if (front) {
      ub(0, 0.13, zF - 0.75, zEng - 0.23, 1, 1, C.DISC);                              // Getriebe
      ub(0, 0.0, zR + 0.25, zF - 0.76, 1, 1, C.TRIM, false);                           // Kardanwelle
      ub(0, 0.18, zR - 0.12, zR + 0.24, 0, 1, C.HOUSING);                             // Differenzial
      ub(0.3, 0.56, zR + 0.35, zR + 0.85, 1, 1, C.TRIM);                              // Tank
    } else {
      ub(0, 0.16, zR - 0.1, zR + 0.25, 0, 1, C.DISC);                                 // Getriebe/Differenzial-Block
      ub(0.25, 0.55, zF - 0.1, zF + 0.4, 1, 1, C.TRIM);                               // Tank vorn
    }
    // Auspuff: Krümmer-Rohr → Kat → Mitteltopf → Endtopf, je nach Anlage
    const pipe = st.exhaust || 'serie';
    const col = pipe === 'titan' ? (z) => (Math.floor(z / 0.19) % 2 ? C.TITAN : C.TITAN2) : pipe === 'serie' ? () => C.DISC : () => C.CHROME;
    const run = (x, za, zb) => { for (let z = za; z <= zb; z += r) ub(x, x, z, z, 1, 1, col(z), false); };
    const xp = 0.32, zA = front ? zEng - 0.05 : zEng + 0.3, zEnd = 0.12;
    if (front) {
      run(xp, zR + 0.9, zA);
      if (pipe !== 'side') {
        ub(xp - 0.08, xp + 0.08, zF - 1.05, zF - 0.75, 0, 1, pipe === 'serie' ? C.HOUSING : C.CHROME, false); // Kat
        if (pipe === 'serie') { ub(0.12, 0.62, zEnd, zEnd + 0.38, 0, 1, C.DISC); run(xp, zEnd, zR + 0.9); }        // großer Endtopf
        else if (pipe === 'dual') { run(-xp, zEnd, zR + 0.9); run(xp, zEnd, zR + 0.9); ub(0.22, 0.42, zEnd, zEnd + 0.26, 0, 1, C.CHROME); } // zwei Töpfe
        else { run(xp, zEnd, zR + 0.9); ub(0.2, 0.44, zEnd, zEnd + 0.3, 0, 1, C.TITAN); }                              // Titan-Topf
      } else { const zs = zR + WR + 0.2; run(xp, zs, zR + 0.9); for (let x = xp; x <= planHW(b, zs) - 0.04; x += r) ub(x, x, zs, zs, 1, 1, C.CHROME, false); }
    } else {
      // Heck-/Mittelmotor: kurzer Weg vom Motor zum Topf hinter der Hinterachse
      ub(0.1, 0.6, zEnd, zEnd + 0.3, 0, 1, pipe === 'titan' ? C.TITAN : pipe === 'serie' ? C.HOUSING : C.CHROME);
      run(xp, zEnd + 0.3, zA);
    }
    // Regel (Julius): nichts am Auto darf an den Boden, die Räder sind immer das Niedrigste.
    // Unterboden-Teile hängen höchstens bis 3 cm über dem Boden, bei tiefem Fahrwerk rücken sie in den Wagenboden hoch.
    const ugY = Math.max(-2 * r, MIN_CLEAR - rideH);
    body.add(geometriesToGroup(ug.mesh(pal, r, [offset[0], ugY, offset[2]]), { receiveShadow: false }));
  }

  // --- Räder: Reifen mit Profil, Felge je Tuning, Bremsscheibe + Sattel dahinter ---
  const rimStyle = st.rim || b.rim || 'steel';
  const wheelGeo = (outerSide) => {
    const n = Math.ceil(WR * 2 / r), w = Math.max(2, Math.round(tireW / r));
    const wg = new VoxGrid(w, n, n);
    const c = n / 2;
    const rimR = 0.29, lip = 0.255, q = WHEEL_R / WR; // Felgenmaße auf Rad 0,4375 bezogen
    for (let iy = 0; iy < n; iy++) for (let iz = 0; iz < n; iz++) {
      const dy = (iy + 0.5 - c) * r, dz = (iz + 0.5 - c) * r;
      const d = Math.hypot(dy, dz);
      if (d > WR) continue;
      const ang = Math.atan2(dy, dz);
      for (let ix = 0; ix < w; ix++) {
        const outer = outerSide ? ix === w - 1 : ix === 0;
        const second = outerSide ? ix === w - 2 : ix === 1;
        let id = C.TIRE;
        const dd = d * q;
        if (d > WR - r * 1.05) id = Math.floor((ang + Math.PI) * 18 / Math.PI) % 2 ? C.TIRE : C.TIRE2;
        else if (dd < rimR) {
          if (outer) {
            let face = 0;
            if (rimStyle === 'steel') face = dd < 0.07 ? C.CHROME : (dd > 0.16 && dd < 0.2 && Math.floor((ang + Math.PI) * 6 / Math.PI) % 2 === 0) ? 0 : C.RIM;
            else if (rimStyle === 'five') { const a = ((ang + Math.PI) * 5 / (2 * Math.PI)) % 1; face = dd < 0.06 ? C.HUB : dd > rimR - 0.035 ? C.RIM : (a < 0.24 || a > 0.9) ? C.RIM : 0; }
            else if (rimStyle === 'mesh') { const a = ((ang + Math.PI) * 10 / (2 * Math.PI)) % 1; const k = ((ang + Math.PI) * 10 / (2 * Math.PI) + dd * 9) % 1; face = dd < 0.06 ? C.HUB : dd > rimR - 0.035 ? C.RIM : (a < 0.18 || k < 0.15) ? C.RIM : 0; }
            else if (rimStyle === 'holes') { const a = ((ang + Math.PI) * 15 / (2 * Math.PI)) % 1; face = dd < 0.06 ? C.CHROME : dd > rimR - 0.03 ? C.RIM : (Math.abs(dd - 0.19) < 0.04 && Math.abs(a - 0.5) < 0.25) ? C.TRIM : C.RIM; }
            else if (rimStyle === 'deep') { const a = ((ang + Math.PI) * 6 / (2 * Math.PI)) % 1; face = dd > lip - 0.02 ? C.CHROME : dd < 0.06 ? C.HUB : a < 0.22 ? C.TRIM : 0; }
            id = face;
            if (!id) continue;
          } else if (second) {
            const calip = dd > 0.12 && dd < 0.24 && ang > 0.5 && ang < 1.5;
            id = calip ? C.CALIPER : dd < 0.22 ? C.DISC : C.TRIM;
          } else id = C.TRIM;
        } else if (outer && dd < rimR + 0.04) id = C.TIRE2;
        wg.set(ix, iy, iz, id);
      }
    }
    return wg.mesh(pal, r, [-w / 2 * r, -c * r, -c * r]);
  };
  const geoL = wheelGeo(true), geoR = wheelGeo(false);
  const wheels = [];
  const wheelX = W2 + flare - 0.03 - tireW / 2;
  for (const [wz, front] of [[zF, true], [zR, false]]) for (const side of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * wheelX, WR, wz - zc);
    const spin = geometriesToGroup(side > 0 ? geoL : geoR, { receiveShadow: false });
    pivot.add(spin);
    group.add(pivot);
    wheels.push({ pivot, spin, front });
  }

  // Licht: zwei Scheinwerfer an den Leuchten (leicht nach außen), hinten rotes Licht
  const hx = b.W / 2 - 0.34, front = b.L - zc, rear = -zc;
  let headlight;
  if (!traffic) {
    headlight = new THREE.Group();
    const col = police ? 0xfff3d6 : st.light.color, inten = (police ? 60 : st.light.intensity) * 1.3, range = police ? 60 : st.light.range;
    for (const s of [-1, 1]) {
      const sp = new THREE.SpotLight(col, inten, range, 0.3, 0.4, 1.2);
      sp.position.set(s * hx, 0.6, front - 0.1);
      sp.target.position.set(s * (hx + 1.1), -0.6, front + 10);
      headlight.add(sp); body.add(sp.target);
    }
    if (!police) { // Spieler: rotes Rücklicht färbt Boden und Wand hinter dem Auto
      const tl = new THREE.PointLight(0xff2a1a, 2.2, 6, 1.8);
      tl.position.set(0, 0.55, rear - 0.35);
      headlight.add(tl); headlight.userData.tail = tl;
    }
    body.add(headlight);
  } else headlight = new THREE.Object3D();

  // Unterbodenbeleuchtung: weicher Lichtschein auf dem Boden + LED-Leisten + echtes Licht
  let underglow = null;
  if (!police && !traffic && st.underglow) {
    const mat = new THREE.MeshBasicMaterial({ map: underglowTexture(), color: st.neon, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(b.W + 1.6, b.L + 1.8), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, 0.03, b.L / 2 - zc);
    plane.renderOrder = 2;
    group.add(plane);
    const lights = [];
    for (const zz of [zF - zc - 0.4, zR - zc + 0.4]) {
      const pl = new THREE.PointLight(st.neon, 5, 5, 1.6);
      pl.position.set(0, 0.12, zz);
      group.add(pl); lights.push(pl);
    }
    underglow = { plane, lights, light: { set intensity(v) { for (const l of lights) l.intensity = v / 2; } } };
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
  const beam = vehicleLightPlanes({ hx, front, rear, color: police || traffic ? 0xfff3d6 : st.light.color, beamOpacity: traffic ? 0.3 : 0.16 });
  beam.visible = false;
  group.add(beam);

  return { group, body, hood, wheels, headlight, underglow, lightbar, beam, tailMat: beam.userData.tailMat, tailLight: headlight.userData?.tail, dims: { L: b.L, W: b.W, rear: -zc, front: b.L - zc } };
}

let ugTex = null;
const smoothEdge = (u, v) => { const e = Math.min(u, 1 - u, v, 1 - v); return e < 0.06 ? 1 - e / 0.06 : 0; };
function underglowTexture() {
  if (ugTex) return ugTex;
  const w = 64, h = 128;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const ix0 = 0.25, iz0 = 0.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, v = (y + 0.5) / h;
    const dx = Math.max(ix0 - u, 0, u - (1 - ix0)), dz = Math.max(iz0 - v, 0, v - (1 - iz0)) * 1.25;
    const d = Math.hypot(dx, dz);
    // außen weich auslaufend, unter dem Auto gleichmäßig hell, am Rand am hellsten
    let a = d > 0 ? Math.exp(-d * 15) * (1 - smoothEdge(u, v)) : 0.8 + 0.2 * Math.exp(-Math.min(u - ix0, 1 - ix0 - u) * 30);
    const i = (x + w * y) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
  }
  ctx.putImageData(img, 0, 0);
  ugTex = new THREE.CanvasTexture(cv);
  ugTex.colorSpace = THREE.SRGBColorSpace;
  return ugTex;
}
