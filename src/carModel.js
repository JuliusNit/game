// Autos aus feinen Voxeln: Karosserie wird aus Form-Profilen (Meter) erzeugt und
// in beliebiger Auflösung voxelisiert – Spielerauto 0,0625 m (16 Voxel pro Meter),
// Verkehr/Polizei 0,125 m. Mehrere Karosserien (Autohaus), Tuning ändert die Optik.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { beamTexture } from './effects.js';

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
};

const C = { PAINT: 1, TRIM: 2, GLASS: 3, HEAD: 4, TAIL: 5, GRILLE: 6, CHROME: 7, WHITE: 8, BLUE: 9, RED: 10,
  TIRE: 11, RIM: 12, HUB: 13, PAINT2: 14, BLINK: 15, PLATE: 16, INTERIOR: 17, TAIL2: 18, CARBON: 19,
  GAP: 20, DISC: 21, CALIPER: 22, LED: 23, NEON: 24, TIRE2: 25, LENS: 26, PLATETXT: 27, REVERSE: 28 };

function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function topAt(b, z) {
  const [z0, , , z3] = b.cab;
  let t;
  if (z >= z3) { const u = (z - z3) / (b.L - z3); t = b.belt + (b.hoodF - b.belt) * Math.pow(u, 1.4); }
  else if (z <= z0) t = b.deck;
  else t = lerp(b.deck, b.belt, (z - z0) / (z3 - z0));
  const dn = b.L - z; if (dn < 0.12) t -= (0.12 - dn) ** 2 / 0.12 * 0.9;
  if (z < 0.1) t -= (0.1 - z) ** 2 / 0.1 * 1.1;
  return t;
}
function roofAt(b, z) {
  const [z0, z1, z2, z3] = b.cab;
  if (z < z0 || z > z3) return -1;
  const base = topAt(b, z);
  if (z < z1) { const u = (z - z0) / (z1 - z0); return lerp(base, b.roof, Math.sqrt(u) * 0.35 + u * 0.65); }
  if (z > z2) { const u = (z - z2) / (z3 - z2); return lerp(b.roof, base, u * 0.85 + u * u * 0.15); }
  const m = (z1 + z2) / 2, h = (z2 - z1) / 2;
  return b.roof - 0.035 * ((z - m) / h) ** 2;
}
function planHW(b, z) {
  let hw = b.W / 2;
  const de = Math.min(z, b.L - z), rc = b.rc;
  if (de < rc) hw -= rc - Math.sqrt(Math.max(0, rc * rc - (rc - de) ** 2));
  return hw;
}

// ---------------------------------------------------------------------------
export function buildCarModel(st, { police = false, traffic = false, res } = {}) {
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
  pal[C.GLASS] = { color: 0x1d3349, jitter: 0.06 };
  pal[C.INTERIOR] = { color: 0x2a2420, jitter: 0.1 };
  pal[C.HEAD] = { color: police || traffic ? 0xfff3d6 : st.light.color, group: 'glow', jitter: 0 };
  pal[C.LED] = { color: 0xf4f8ff, group: 'glow', jitter: 0 };
  pal[C.LENS] = { color: 0xb9c2cc, jitter: 0.03 };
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
  pal[C.RIM] = { color: st.wide ? 0xd4af37 : st.rimColor ?? (st.lip ? 0x34373c : 0xc2c7cf), jitter: 0.04 };
  pal[C.HUB] = { color: 0x55595f, jitter: 0.05 };
  pal[C.DISC] = { color: 0x7d8084, jitter: 0.08 };
  pal[C.CALIPER] = { color: st.caliper ?? 0xd32f2f, jitter: 0.04 };
  pal[C.NEON] = { color: st.neon ?? 0x00e5ff, group: 'glow', jitter: 0 };

  const upper = police ? C.WHITE : C.PAINT;
  const [z0, z1, z2, z3] = b.cab;
  const WB = WHEELBASE, zR = b.rOH, zF = b.rOH + WB;
  const rideH = st.rideHeight ?? 0.22;
  const yc = WHEEL_R - rideH;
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

  const archD = (z, y) => Math.min(Math.hypot(z - zR, y - yc), Math.hypot(z - zF, y - yc));
  for (let iz = 0; iz < GZ; iz++) {
    const z = Zp(iz);
    if (z < 0 || z > b.L) continue;
    const top = topAt(b, z), roof = roofAt(b, z), hw0 = planHW(b, z);
    for (let iy = 0; iy < GY; iy++) {
      const y = Y(iy);
      const bottom = (z < 0.1 || z > b.L - 0.1) ? 0.06 : 0;
      for (let ix = 0; ix < GX; ix++) {
        const x = X(ix), ax = Math.abs(x);
        let v = 0;
        const ad = archD(z, y);
        let hw = hw0;
        if (wide && ad < WHEEL_R + 0.28 && y > yc - 0.12) hw += flare * clamp((WHEEL_R + 0.28 - ad) / 0.08, 0, 1);
        if (y > top - 0.1) hw -= (y - (top - 0.1)) * 0.9;
        if (y < 0.12) hw -= (0.12 - y) * 0.7;
        if (y >= bottom && y <= top && ax <= hw) v = 1;
        else if (roof > 0 && y > top && y <= roof) {
          const hwc = hw0 - 0.1 - (y - top) * 0.3 - (z > z2 ? (z - z2) * 0.05 : 0);
          if (ax <= hwc) v = 2;
        }
        if (v && ad < WHEEL_R + 0.07 && ax > 0.5) v = 0;  // Radhäuser
        if (v === 1 && b.bed && z > b.bed[0] && z < b.bed[1] && y > 0.5 && ax < hw0 - 0.07) v = 0; // Ladefläche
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
  if (st.skirts) boxM(planHW(b, b.L / 2) + flare - 0.03, planHW(b, b.L / 2) + flare + 0.04, 0, 0.11, zR + WHEEL_R + 0.12, zF - WHEEL_R - 0.12, C.CARBON);
  const deckTop = topAt(b, 0.25);
  if (st.wing) {
    boxM(0.4, 0.4 + r, deckTop, deckTop + 0.28, 0.16, 0.26, C.CARBON);
    boxM(0, b.W / 2 - 0.08, deckTop + 0.28, deckTop + 0.32, 0.02, 0.36, C.CARBON);
    boxM(b.W / 2 - 0.09, b.W / 2 - 0.05, deckTop + 0.16, deckTop + 0.4, 0.0, 0.4, upper);
  } else if (!police && !traffic && !b.bed) {
    boxM(0, b.W / 2 - 0.16, deckTop, deckTop + 0.05, 0.03, 0.12, C.PAINT2);
  }
  if (st.scoop) {
    const zs = z3 + 0.3;
    for (let z = zs; z < zs + 0.62; z += r) { const t = topAt(b, z); boxM(0, 0.26, t, t + 0.07 + (z - zs) * 0.06, z, z, upper); }
    boxM(0, 0.2, topAt(b, zs + 0.62), topAt(b, zs + 0.62) + 0.09, zs + 0.62, zs + 0.64, C.GRILLE);
  }
  // Auspuff (rund, mit dunklem Rohr innen)
  const tips = st.cyl === 8 ? [[0.42, 0.055], [0.56, 0.055]] : st.turbo ? [[0.5, 0.065]] : [[0.5, 0.045]];
  for (const [tx, tr] of tips) {
    const sides = st.cyl === 8 || st.turbo ? [1, -1] : [1];
    for (const s of sides) for (let y = 0.05; y < 0.3; y += r) for (let x = -tr - r; x <= tr + r; x += r) {
      const d = Math.hypot(x, y - 0.13);
      if (d > tr + 0.005) continue;
      for (let z = -0.09; z < 0.06; z += r) put(s * tx + x, y, z, d > tr - r * 1.1 || !fine ? C.CHROME : C.TRIM);
    }
  }
  if (police) { boxM(0.35, 0.42, 0.1, 0.5, b.L + 0.02, b.L + 0.1, C.TRIM); boxM(0, 0.42, 0.42, 0.48, b.L + 0.02, b.L + 0.1, C.TRIM); }

  // --- Farben/Details nach Lage und Sichtbarkeit ---
  const g = new VoxGrid(GX, GY, GZ);
  const hl = b.hoodF - 0.09;
  const tl = b.deck - 0.07;
  const W2 = b.W / 2;
  const inCircle = (ax, y, cx, cy, rr) => Math.hypot(ax - cx, y - cy) < rr;
  const headAt = (ax, y) => {
    switch (b.head) {
      case 'round': { const d = Math.hypot(ax - (W2 - 0.3), y - (hl - 0.11)); return d < 0.03 ? C.LED : d < 0.075 ? C.HEAD : d < 0.1 ? C.CHROME : 0; }
      case 'round2': { for (const cx of [W2 - 0.23, W2 - 0.44]) { const d = Math.hypot(ax - cx, y - (hl - 0.12)); if (d < 0.025) return C.LED; if (d < 0.065) return C.HEAD; if (d < 0.085) return C.CHROME; } return 0; }
      case 'slim': return ax > W2 - 0.48 && ax < W2 - 0.1 && y > hl - 0.1 && y < hl - 0.02 ? (y < hl - 0.08 ? C.LED : inCircle(ax, y, W2 - 0.22, hl - 0.06, 0.035) ? C.LED : C.HEAD) : 0;
      case 'blade': return ax > W2 - 0.56 && ax < W2 - 0.08 && y > hl - 0.08 && y < hl - 0.01 ? (y < hl - 0.055 ? C.LED : C.HEAD) : 0;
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
      default: return ax < W2 - 0.48 && y > hl - 0.17 && y < hl - 0.04 ? pat : 0;
    }
  };

  for (let iz = 0; iz < GZ; iz++) for (let iy = 0; iy < GY; iy++) for (let ix = 0; ix < GX; ix++) {
    const v = reg[I(ix, iy, iz)];
    if (!v) continue;
    if (v >= 100) { g.set(ix, iy, iz, v - 100); continue; }
    const x = X(ix), y = Y(iy), z = Zp(iz), ax = Math.abs(x);
    const eF = !R(ix, iy, iz + 1), eB = !R(ix, iy, iz - 1), eT = !R(ix, iy + 1, iz);
    const eS = !R(ix + 1, iy, iz) || !R(ix - 1, iy, iz);
    const exposed = eF || eB || eT || eS || !R(ix, iy - 1, iz);
    if (!exposed) { g.set(ix, iy, iz, v === 2 ? C.INTERIOR : C.TRIM); continue; }
    const top = topAt(b, z);
    let id = upper;
    if (v === 1) {
      id = y > 0.42 || !police ? upper : C.PAINT;
      if (police && eS && y < top - 0.05 && z > doorR - 0.05 && z < doorF + 0.02) id = C.WHITE;
      const ad = archD(z, y);
      if (ad < WHEEL_R + 0.07 + r * 1.6 && ax > 0.5 && !eT) id = C.TRIM;
      if (y < 0.1 && eS) id = C.TRIM;
      // Front
      if (z > b.L - 0.24 && (eF || eT)) {
        const h = headAt(ax, y); const gr = grilleAt(ax, y, ix, iy);
        if (h) id = h; else if (gr) id = gr;
        else if (y < 0.2 && y > 0.05 && ax < W2 - 0.2 && eF) id = st.turbo && fine && iy % 2 ? C.CHROME : C.GRILLE;
        else if (eF && ax < 0.26 && y > 0.21 && y < 0.33 && !b.intakes) id = fine && (ix * 7 + iy * 3) % 5 === 0 && ax < 0.22 && y > 0.23 && y < 0.31 ? C.PLATETXT : C.PLATE;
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
        if (z > b.L - 0.42 && z < b.L - 0.34 && Math.abs(y - (hl - 0.12)) < r) id = C.BLINK;
        if (x > 0 && z > zR + 0.48 && z < zR + 0.62 && y > top - 0.22 && y < top - 0.08 && (Math.abs(z - zR - 0.48) < r || Math.abs(z - zR - 0.62) < r || Math.abs(y - top + 0.22) < r || Math.abs(y - top + 0.08) < r)) id = C.GAP;
        if (b.intakes && z > zR + 0.32 && z < zR + 0.85 && y > 0.25 && y < top - 0.12 && ((iy + iz) % 2 || z < zR + 0.38)) id = C.GRILLE;
      }
      if (st.underglow && !police && !traffic && y < r * 1.5 && eS) id = C.NEON;
      if (eT && fine) {
        if (Math.abs(z - (z3 + 0.07)) < r * 0.6) id = C.GAP;
        if (z > z3 && z < z3 + 0.05) id = C.TRIM;
        if (Math.abs(z - (z0 - 0.06)) < r * 0.6 && !b.bed && z0 > 0.3) id = C.GAP;
        if (b.bed && z < b.bed[1] + 0.02 && z > b.bed[0] - 0.02 && y < 0.55) id = C.TRIM;
      }
    } else {
      const roof = roofAt(b, z), hwc = planHW(b, z) - 0.1 - (y - top) * 0.3;
      const onRoof = y > roof - r * 1.2 && z > z1 - 0.02 && z < z2 + 0.02;
      id = C.GLASS;
      if (onRoof && eT) id = st.blackRoof ? C.TRIM : upper;
      else if (z > z2 && !eS) id = ax > hwc - 0.08 ? upper : y < top + 0.05 ? C.TRIM : C.GLASS;
      else if (z < z1 && !eS) id = ax > hwc - 0.12 ? upper : C.GLASS;
      else if (eS) {
        if (y > roof - 0.07) id = upper;
        else if (y < top + 0.05) id = b.head === 'round2' ? C.CHROME : C.TRIM;
        else if (Math.abs(z - bPillar) < 0.05) id = C.TRIM;
        else if (z < z1 + 0.12 || z > z3 - 0.06) id = upper;
        else id = C.GLASS;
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
  body.add(geometriesToGroup(g.mesh(pal, r, offset), { receiveShadow: false }));

  // --- Räder: Reifen mit Profil, Felge je Tuning, Bremsscheibe + Sattel dahinter ---
  const rimStyle = st.rim || 'steel';
  const wheelGeo = (outerSide) => {
    const n = Math.ceil(WHEEL_R * 2 / r), w = Math.max(2, Math.round(tireW / r));
    const wg = new VoxGrid(w, n, n);
    const c = n / 2;
    const rimR = 0.29, lip = 0.255;
    for (let iy = 0; iy < n; iy++) for (let iz = 0; iz < n; iz++) {
      const dy = (iy + 0.5 - c) * r, dz = (iz + 0.5 - c) * r;
      const d = Math.hypot(dy, dz);
      if (d > WHEEL_R) continue;
      const ang = Math.atan2(dy, dz);
      for (let ix = 0; ix < w; ix++) {
        const outer = outerSide ? ix === w - 1 : ix === 0;
        const second = outerSide ? ix === w - 2 : ix === 1;
        let id = C.TIRE;
        if (d > WHEEL_R - r * 1.05) id = Math.floor((ang + Math.PI) * 18 / Math.PI) % 2 ? C.TIRE : C.TIRE2;
        else if (d < rimR) {
          if (outer) {
            let face = 0;
            if (rimStyle === 'steel') face = d < 0.07 ? C.CHROME : (d > 0.16 && d < 0.2 && Math.floor((ang + Math.PI) * 6 / Math.PI) % 2 === 0) ? 0 : C.RIM;
            else if (rimStyle === 'five') { const a = ((ang + Math.PI) * 5 / (2 * Math.PI)) % 1; face = d < 0.06 ? C.HUB : d > rimR - 0.035 ? C.RIM : (a < 0.24 || a > 0.9) ? C.RIM : 0; }
            else if (rimStyle === 'mesh') { const a = ((ang + Math.PI) * 10 / (2 * Math.PI)) % 1; const k = ((ang + Math.PI) * 10 / (2 * Math.PI) + d * 9) % 1; face = d < 0.06 ? C.HUB : d > rimR - 0.035 ? C.RIM : (a < 0.18 || k < 0.15) ? C.RIM : 0; }
            else if (rimStyle === 'deep') { const a = ((ang + Math.PI) * 6 / (2 * Math.PI)) % 1; face = d > lip - 0.02 ? C.CHROME : d < 0.06 ? C.HUB : a < 0.22 ? C.TRIM : 0; }
            id = face;
            if (!id) continue;
          } else if (second) {
            const calip = d > 0.12 && d < 0.24 && ang > 0.5 && ang < 1.5;
            id = calip ? C.CALIPER : d < 0.22 ? C.DISC : C.TRIM;
          } else id = C.TRIM;
        } else if (outer && d < rimR + 0.04) id = C.TIRE2;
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
    pivot.position.set(side * wheelX, WHEEL_R, wz - zc);
    const spin = geometriesToGroup(side > 0 ? geoL : geoR, { receiveShadow: false });
    pivot.add(spin);
    group.add(pivot);
    wheels.push({ pivot, spin, front });
  }

  let headlight;
  if (!traffic) {
    headlight = new THREE.SpotLight(police ? 0xfff3d6 : st.light.color, police ? 60 : st.light.intensity, police ? 60 : st.light.range, 0.55, 0.6, 1.2);
    headlight.position.set(0, 0.6, b.L - zc - 0.1);
    headlight.target.position.set(0, -0.6, b.L - zc + 12);
    body.add(headlight, headlight.target);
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

  const beamMat = new THREE.MeshBasicMaterial({ map: beamTexture(), color: police || traffic ? 0xfff3d6 : st.light.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(5, 14), beamMat);
  beam.rotation.set(-Math.PI / 2, 0, Math.PI); beam.position.set(0, 0.05, b.L - zc + 7);
  beam.visible = false;
  group.add(beam);

  return { group, body, wheels, headlight, underglow, lightbar, beam, dims: { L: b.L, W: b.W, rear: -zc, front: b.L - zc } };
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
