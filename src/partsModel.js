// Voxel-Modelle für Motoren und Tuningteile, in Auto-Auflösung (16 Voxel pro Meter).
// Werden im Motorraum (Haube ab) und auf dem Ausstellungsständer im Tuning-Shop gezeigt.
// Farben nach den echten Serienteilen (siehe ENGINES in cars.js); Lader, Flaschen und Federbeine
// nach echten Vorbildern (Turbo mit Schneckengehäusen, Roots 4-71/6-71/8-71, Nitro 5/10/15 lb).
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { ENGINES } from './cars.js';

const VS = 0.0625;
const P = { BLOCK: 1, COVER: 2, COVER2: 3, TEXT: 4, INTAKE: 5, BOX: 6, STEEL: 7, IRON: 8, TURB: 9, COMP: 10, BELT: 11, PULLEY: 12,
  ALT: 13, FILTER: 14, CHROME: 15, TI1: 16, TI2: 17, IC: 18, HOSE: 19, FAN: 20, GOLD: 21, PAN: 22, GBOX: 23, BLACK: 24, RUBBER: 25,
  SPRING: 26, DAMPER: 27, BAG: 28, NOS: 29, LABEL: 30, RED: 31, CARB: 32, ALU: 33,
  SOOT: 34, WELD: 35, FILTER2: 36, ANOD: 37, BRONZE: 38 };

function palette(col, { stage = 0, spring = 0x6e7378 } = {}) {
  const pal = [];
  const set = (id, color, jitter = 0.04, group) => (pal[id] = { color, jitter, group });
  const polished = stage >= 2;
  set(P.BLOCK, col.block, 0.05);
  set(P.COVER, stage >= 4 ? 0xb3202a : polished ? 0xe6e9ed : col.cover, polished ? 0.02 : 0.04, polished && stage < 4 ? 'chrome' : undefined); // Stage 4: rote Renn-Ventildeckel
  set(P.COVER2, col.cover2, 0.04);
  set(P.TEXT, stage >= 3 ? 0xd4af37 : col.text, 0.02);
  set(P.INTAKE, col.intake, 0.04);
  set(P.BOX, col.box, 0.05);
  set(P.STEEL, 0xb9bdc2, 0.06); set(P.IRON, 0x5d4c42, 0.1);
  set(P.TURB, 0x56504c, 0.1); set(P.COMP, 0xc9cdd2, 0.04);
  set(P.BELT, 0x141414, 0.04); set(P.PULLEY, 0x7d8084, 0.05); set(P.ALT, 0xa4a8ad, 0.05);
  set(P.FILTER, 0xc8102e, 0.06); set(P.CHROME, 0xe1e5ea, 0.03, 'chrome');
  set(P.TI1, 0x4f63b0, 0.08, 'shiny'); set(P.TI2, 0x8a5ca8, 0.08, 'shiny');
  set(P.IC, 0xa0a6ad, 0.06); set(P.HOSE, 0x2e6fd8, 0.04);
  set(P.FAN, col.fan ?? 0xe0a31a, 0.04); set(P.GOLD, 0xd4af37, 0.04, 'shiny');
  set(P.PAN, 0x2a2c30, 0.05); set(P.GBOX, 0x9a9ea3, 0.05); set(P.BLACK, 0x1b1c1f, 0.04); set(P.RUBBER, 0x101010, 0.03);
  set(P.SPRING, spring, 0.03, 'shiny'); set(P.DAMPER, 0x2a2c30, 0.04); set(P.BAG, 0x121212, 0.05);
  set(P.NOS, 0x1d4fb8, 0.02, 'shiny'); set(P.LABEL, 0xeeeeee, 0.02); set(P.RED, 0xd32f2f, 0.04); set(P.CARB, 0xb08d57, 0.05); set(P.ALU, 0xaab0b6, 0.05);
  // Ruß im Rohr, Schweißnaht (leicht angelaufen), dunkle Filterfalte, eloxiertes Blau (Fittings), Bronze-Anlauffarbe
  set(P.SOOT, 0x0b0b0c, 0.02); set(P.WELD, 0x8c7a5e, 0.08); set(P.FILTER2, 0x8e0c20, 0.05); set(P.ANOD, 0x1f6fe0, 0.03, 'shiny'); set(P.BRONZE, 0xa8743a, 0.06, 'shiny');
  return pal;
}

// Teile-Raster: Koordinaten in "Grob-Voxeln" (1/16 m) wie bisher, gespeichert wird aber doppelt so fein
// (32 Voxel/m). set() füllt einen ganzen Grob-Voxel (2×2×2), fset() einen einzelnen feinen Voxel.
// Runde Formen (Zylinder, Scheiben, Schnecken, Rohre) werden fein abgetastet und sind dadurch echt rund.
// poke = Teil darf durch die Motorhaube ragen (Lader), dann bekommt die Haube dort ein Loch.
class FG {
  constructor(sx, sy, sz) { this.sx = sx; this.sy = sy; this.sz = sz; this.f = new VoxGrid(sx * 2, sy * 2, sz * 2); this.poke = 0; this.mask = new Uint8Array(sx * sy * sz * 8); }
  fset(x, y, z, v) {
    x |= 0; y |= 0; z |= 0; const f = this.f;
    if (this.flat) { if (y === 2 || y === 3) return; if (y > 3) y -= 2; }   // Motoren: zweite Ölwannen-Lage weg (flacher, passt unter tiefe Hauben)
    if (x < 0 || y < 0 || z < 0 || x >= f.sx || y >= f.sy || z >= f.sz) return;
    const k = x + f.sx * (y + f.sy * z); f.d[k] = v; this.mask[k] = v ? this.poke : 0;
  }
  set(x, y, z, v) { x = (x | 0) * 2; y = (y | 0) * 2; z = (z | 0) * 2; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) this.fset(x + a, y + b, z + c, v); }
  get(x, y, z) { return this.f.get((x | 0) * 2, (y | 0) * 2, (z | 0) * 2); }
}
// Kreisscheiben fein abgetastet: Achse ax ('x'|'y'|'z'), Grob-Lagen a0..a1, Mitte (cu, cv) in Grob-Zellen.
// fn(d, ang, fa) liefert die Farbe (0 = nichts, -1 = leeren); d in Grob-Voxeln.
function fineDisc(g, ax, a0, a1, cu, cv, R, fn) {
  const n = Math.ceil(R + 1), lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  for (let fa = lo * 2; fa <= hi * 2 + 1; fa++) for (let fu = (cu - n) * 2; fu <= (cu + n) * 2 + 1; fu++) for (let fv = (cv - n) * 2; fv <= (cv + n) * 2 + 1; fv++) {
    const du = (fu + 0.5) / 2 - (cu + 0.5), dv = (fv + 0.5) / 2 - (cv + 0.5), d = Math.hypot(du, dv);
    if (d > R + 0.01) continue;
    let v = fn(d, Math.atan2(du, dv), fa); if (!v) continue; if (v < 0) v = 0;
    if (ax === 'x') g.fset(fa, fu, fv, v); else if (ax === 'y') g.fset(fu, fa, fv, v); else g.fset(fu, fv, fa, v);
  }
}
const cylR = (r) => Math.max(0.5, Math.sqrt(r * r + r * 0.6));
// Zylinder entlang der x-Achse (Turbolader, Riemenscheiben quer)
function cylX(g, cx, cy, cz, r, x0, x1, id) { fineDisc(g, 'x', x0, x1, cy, cz, cylR(r), () => id); }
function cylZ(g, cx, cy, r, z0, z1, id) { fineDisc(g, 'z', z0, z1, cx, cy, cylR(r), () => id); }
function cylY(g, cx, cz, r, y0, y1, id) { fineDisc(g, 'y', y0, y1, cx, cz, cylR(r), () => id); }
// Scheibe quer zur x-Achse (Radius darf krumm sein) und Schnecke (Spirale außen über 3/4 Umfang)
function discX(g, x, cy, cz, R, id) { fineDisc(g, 'x', x, x, cy, cz, Math.sqrt(R * R + 0.4), () => id); }
function voluteX(g, x, cy, cz, R, id) {
  fineDisc(g, 'x', x, x, cy, cz, R + 1.7, (d, ang) => { const a = (ang + Math.PI * 2) % (Math.PI * 2); return d > R && d <= R + 0.4 + a / (Math.PI * 2) * 1.2 && a > 0.3 ? id : 0; }); // Schnecke wird nach außen dicker
}

// Turbolader (Achse quer): Turbinengehäuse aus Guss mit Schnecke + Krümmerflansch, Lagergehäuse,
// Alu-Verdichter mit Schnecke, Ansaugstutzen, Druckrohr nach oben. size 1 = klein … 4 = riesig.
// opt.bov = Blow-off-Ventil, opt.wg = externes Wastegate
function turbo(g, x, y, z, size, side = 1, opt = {}) {
  size = size === true ? 3 : size || 1;
  const rT = [0, 1.15, 1.45, 1.85, 2.35][size], rC = rT + 0.5; // echte Größen (T25 ≈ 13 cm Gehäuse … T42 ≈ 30 cm)
  const X = (k) => x + side * k;
  discX(g, X(0), y, z, rT, P.TURB); discX(g, X(1), y, z, rT, P.TURB); voluteX(g, X(0), y, z, rT, P.TURB); voluteX(g, X(1), y, z, rT, P.TURB);
  for (let k = 1; k <= 2; k++) for (let dz = -1; dz <= 1; dz++) g.set(X(0) - side, y - Math.ceil(rT) - k + 1, z + dz, P.IRON); // Flansch zum Krümmer
  discX(g, X(2), y, z, 1, P.STEEL); g.set(X(2), y - 2, z, P.GOLD);              // Lagergehäuse + Ölrücklauf
  const c0 = size >= 3 ? 3 : 3;
  discX(g, X(c0), y, z, rC, P.COMP); discX(g, X(c0 + 1), y, z, rC - 0.6, P.COMP); voluteX(g, X(c0), y, z, rC, P.COMP);
  // Ansaugstutzen (offen) mit Gummirand
  // Ansaugstutzen offen: vorne hohl, dahinter sieht man das Verdichterrad (Schaufeln hell/dunkel)
  const ri = Math.max(0.6, rC - 2);
  for (let k = 2; k <= 3; k++) discX(g, X(c0 + k), y, z, rC - 1.1, P.COMP);
  fineDisc(g, 'x', X(c0 + 3), X(c0 + 3), y, z, ri + 0.4, () => -1);                 // vorne offen
  // Verdichterrad: 7 gebogene Schaufeln (fein), Mutter in der Mitte, dunkle Zwischenräume
  fineDisc(g, 'x', X(c0 + 2), X(c0 + 2), y, z, ri + 0.4, (d, a) => (d < 0.4 ? P.CHROME : Math.cos(7 * (a + d * 0.9)) > -0.1 ? P.ALU : P.SOOT));
  // Druckrohr tangential nach oben (Alu-Guss), oben schwarze Gummimuffe
  const top = y + Math.ceil(rC) + 1;
  for (let yy = y + 1; yy <= top + 1; yy++) g.set(X(c0), yy, z - Math.ceil(rC) + 1, yy > top - 1 ? P.RUBBER : P.COMP);
  // Downpipe aus der Turbinenmitte nach außen/unten
  for (let k = 1; k <= 2; k++) g.set(X(-k), y, z, P.STEEL);
  for (let k = 1; k <= 2; k++) g.set(X(-2), y - k, z, P.STEEL);
  if (opt.bov) { g.set(X(c0), top + 2, z - Math.ceil(rC) + 2, P.CHROME); g.set(X(c0), top + 3, z - Math.ceil(rC) + 2, P.CHROME); }
  if (opt.wg) { for (let k = 0; k <= 2; k++) g.set(X(-1), y + Math.ceil(rT) + k, z + 1, k === 2 ? P.GOLD : P.STEEL); g.set(X(-1), y + Math.ceil(rT) + 3, z + 1, P.CHROME); }
  else { // internes Wastegate: Druckdose (schwarz, goldener Deckel) am Verdichter, Stellstange zur Turbine
    const za = z + Math.ceil(rC) + 1;
    fineDisc(g, 'x', X(c0 + 1), X(c0 + 1), y - 1, za - 0.5, 0.8, (d, a, fa) => (fa % 2 === (side > 0 ? 0 : 1) ? (d < 0.4 ? P.GOLD : P.BLACK) : 0)); // kleine runde Dose (≈ 8 cm)
    for (let k = 0; k < c0; k++) g.fset(X(k) * 2 + 1, (y - 1) * 2 + 1, za * 2, P.STEEL);
  }
  // Ölzulauf oben (Stahlflex mit blauem Fitting), Ölrücklauf unten, Schelle am Druckrohr
  for (let yy = (y + 1) * 2; yy <= (y + Math.ceil(rT) + 2) * 2; yy++) g.fset(X(2) * 2 + 1, yy, z * 2 + 1, yy <= (y + 1) * 2 + 1 ? P.GOLD : yy % 2 ? P.STEEL : P.CHROME);
  for (let yy = (y - Math.ceil(rT) - 1) * 2; yy <= (y - 1) * 2; yy++) g.fset(X(2) * 2 + 1, yy, z * 2, P.BLACK);
  g.set(X(c0), top - 1, z - Math.ceil(rC) + 1, P.CHROME);
  return top;
}

// Turbo längs eingebaut (Achse nach vorn, Ansaugung zeigt zum Kühler): spiegelt x und z um den Turbo-Mittelpunkt
function turboL(g, x, y, z, size, opt) {
  const px = 2 * x, pz = 2 * z;
  const q = { get poke() { return g.poke; }, set poke(v) { g.poke = v; },
    fset(fx, fy, fz, v) { g.fset(px + (fz - pz), fy, pz + (fx - px), v); },
    set(a, b, c, v) { a = (a | 0) * 2; b = (b | 0) * 2; c = (c | 0) * 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) q.fset(a + i, b + j, c + k, v); } };
  return turbo(q, x, y, z, size, 1, opt);
}

// Roots-Lader fein (32 Voxel/m): Alu-Adapterplatte, Chrom-Gehäuse mit gerundeten Kanten, Seitenrippen und
// Schraubenreihen, vorn Deckel, Antriebsnase, Riemenscheibe mit Riemen. Oben je Größe:
// 4-71 schwarze Hutze, 6-71 Chrom-Hutze mit zwei Drosselklappen, 8-71 zwei Vergaser mit je vier offenen Bohrungen.
// Hutzen und Vergaser sind echt hohl: Wand 1 Voxel, man schaut in einen Schacht, unten dunkel der Laderzugang.
// vorn: 0 = Hutze zeigt zur Riemenseite (+z), ±1 = Motor sitzt quer, Hutze um 90° nach ±x gedreht (im Auto: Fahrtrichtung), 2 = Heckmotor, Hutze zeigt nach −z
function roots(g, cx, y, z0, len, kind = 'r671', belt = true, vorn = 0) {
  const hw = kind === 'r871' ? 4 : 3, cxF = 2 * cx + 1;
  const xa = 2 * (cx - hw), xb = 2 * (cx + hw) + 1, ya = 2 * y, za = 2 * z0, zb = 2 * (z0 + len) - 1, yT = ya + 7;
  fb(g, xa - 1, ya, za, xb + 1, ya, zb, P.ALU);                                                   // Adapterplatte
  for (let z = za + 1; z <= zb - 1; z++) for (let yy = ya + 1; yy <= yT; yy++) for (let x = xa; x <= xb; x++) {
    const e = Math.min(x - xa, xb - x);
    if ((yy === yT && e < 2) || (yy === yT - 1 && e < 1)) continue;                              // gerundete Oberkanten
    g.fset(x, yy, z, yy === yT && (e === 2 || e === 3) && (z - za) % 3 === 1 ? P.STEEL : P.CHROME); // Schraubenreihen oben
  }
  for (let z = za + 1; z <= zb - 1; z++) for (const yy of [ya + 2, ya + 4]) { g.fset(xa - 1, yy, z, P.CHROME); g.fset(xb + 1, yy, z, P.CHROME); } // Seitenrippen
  fb(g, xa + 1, ya + 1, zb, xb - 1, yT - 1, zb, P.ALU);                                         // Frontdeckel
  const cyP = ya + 4;
  fcyl(g, 'z', zb + 1, zb + 2, cxF, cyP, 1.6, P.ALU);                                           // Antriebsnase
  fcyl(g, 'z', zb + 3, zb + 4, cxF, cyP, 3.2, pulleyFn(3.2));                                  // Riemenscheibe
  if (belt) for (const sx of [-2.7, 2.7]) ftube(g, [[cxF + sx, cyP, zb + 3.5], [cxF + sx * 0.6, cyP - 10, zb + 3.5]], 0.6, P.BELT);
  const zc = (za + zb + 1) / 2, yS = yT + 1;
  if (kind === 'r871') {
    for (const dz of [-4, 4]) {                                                                 // zwei Vierfach-Vergaser
      const z1 = Math.round(zc + dz);
      fb(g, cxF - 4, yS, z1 - 4, cxF + 3, yS, z1 + 3, P.ALU);                                   // Flansch
      fb(g, cxF - 3, yS + 1, z1 - 3, cxF + 2, yS + 4, z1 + 2, P.CARB);                          // Gehäuse
      fb(g, cxF + 3, yS + 2, z1 - 1, cxF + 3, yS + 3, z1, P.CHROME);                            // Gestänge-Hebel
      for (const bx of [-1.5, 1.5]) for (const bz of [-1.5, 1.5])                               // vier offene Bohrungen mit Chromrand
        fcyl(g, 'y', yS + 1, yS + 5, cxF - 0.5 + bx, z1 - 0.5 + bz, 1.25, (d, a, yy) => (yy === yS + 5 ? (d > 0.55 ? P.CHROME : 0) : d < 0.85 ? (yy === yS + 1 ? P.SOOT : -1) : 0));
    }
    for (let z = Math.round(zc - 4); z <= Math.round(zc + 4); z++) g.fset(cxF + 4, yS + 3, z, P.STEEL); // Verbindungsstange
    return;
  }
  // Hutze: Boden = Laderzugang (dunkel), Wand 1 Voxel, vorn offen mit Unterlippe, Oberseite steigt nach vorn
  const big = kind === 'r671', hS = big ? 5 : 3, Ls = big ? 10 : 7, hB = big ? 5 : 4, hF = big ? 9 : 6;
  const zs0 = Math.round(zc - Ls / 2), zs1 = zs0 + Ls, shell = big ? P.CHROME : P.BLACK;
  // (Breite a um die Mitte, Länge z) → Raster; bei Quermotor liegt die Länge auf x
  const zq = Math.round(zc), xq = cxF - Math.round(Ls / 2) - zs0;
  const hp = !vorn ? (a, yy, z, id) => g.fset(cxF + a, yy, z, id) : vorn === 2 ? (a, yy, z, id) => g.fset(cxF + a, yy, zs0 + zs1 - z, id) : (a, yy, z, id) => g.fset(vorn > 0 ? xq + z : 2 * cxF - 1 - xq - z, yy, zq + a, id);
  for (let z = zs0 - 1; z <= zs1; z++) for (let a = -hS - 1; a <= hS; a++) hp(a, yS, z, P.ALU);    // Fußflansch
  for (let z = zs0; z <= zs1; z++) {
    const h = Math.round(hB + (hF - hB) * (z - zs0) / Ls);
    for (let yy = yS; yy <= yS + h; yy++) for (let a = -hS; a <= hS - 1; a++) {
      const side = a === -hS || a === hS - 1, roof = yy === yS + h, back = z === zs0, front = z === zs1;
      let id = 0;
      if (side || roof || back) id = front ? P.CHROME : shell;
      else if (front) id = yy <= yS + 2 ? P.CHROME : 0;                                         // Unterlippe, darüber offen
      else if (yy === yS) id = P.SOOT;                                                          // tief unten: Zugang zum Lader
      else if (big && Math.abs((yy - yS - 3) - (z - (zs0 + zs1) / 2) * 0.7) < 0.5 && a !== -1 && a !== 0) id = P.ALU; // zwei schräge Drosselklappen
      if (id) hp(a, yy, z, id);
    }
  }
}
// Schraubenlader fein: schwarzes Gehäuse mit Längsrippen, Schriftzug, vorn Riemenscheibe, hinten Drosselklappe mit offener Bohrung
// (vorn = ±1: Motor quer, die Drosselklappe sitzt seitlich am Gehäuse und zeigt nach ±x = Fahrtrichtung)
function screw(g, cx, y, z0, len, vorn = 0) {
  if (vorn === 2) vorn = 0; // Heckmotor: die Klappe hinten am Lader zeigt schon in Fahrtrichtung
  const cxF = 2 * cx + 1, xa = cxF - 6, xb = cxF + 5, ya = 2 * y, za = 2 * z0, zb = 2 * (z0 + len) - 1;
  for (let z = za; z <= zb; z++) for (let yy = ya; yy <= ya + 5; yy++) for (let x = xa; x <= xb; x++) {
    const e = Math.min(x - xa, xb - x);
    if ((yy === ya + 5 && e < 2) || (yy === ya + 4 && e < 1)) continue;
    g.fset(x, yy, z, yy >= ya + 4 && (x - xa) % 2 === 1 && z > za + 1 && z < zb - 1 ? P.ALU : P.BLACK); // Längsrippen oben
  }
  fb(g, cxF - 1, ya + 5, za + 4, cxF, ya + 5, za + 11, P.TEXT);                                // Schriftzug
  fcyl(g, 'z', zb + 1, zb + 2, cxF, ya + 2, 1.3, P.ALU);
  fcyl(g, 'z', zb + 3, zb + 4, cxF, ya + 2, 2.2, pulleyFn(2.2));
  // Drosselklappe hinten: Alu-Rohr, Wand 1 Voxel, innen hohl, tief drin die Klappe (Stahl) vor dunklem Schacht
  const ka = vorn > 0 ? xb + 4 : vorn < 0 ? xa - 4 : za - 4, ki = vorn > 0 ? xb + 1 : vorn < 0 ? xa - 1 : za - 1; // Mündung, Gehäuseseite
  if (vorn < 0) g.poke = 0; // Mittelmotor: die Klappe zeigt zur Heckscheibe und darf nicht hindurchragen
  fcyl(g, vorn ? 'x' : 'z', ka, ki, vorn ? ya + 3 : cxF, vorn ? Math.round((za + zb) / 2) : ya + 3, 2.6, (d, a, k) => (d >= 1.6 ? (k === ka ? P.CHROME : P.ALU) : k === ki ? (Math.abs(Math.cos(a)) * d < 0.6 ? P.STEEL : P.SOOT) : -1));
}
// Zentrifugal-Lader vorn am Motor (Achse längs): Schneckengehäuse, vorn offener Ansaugmund mit Verdichterrad in der Tiefe,
// Getriebe, Riemenscheibe, Druckrohr aus Alu mit schwarzen Gummimuffen
// vorn = ±1 (Motor quer): Rohrbogen auf dem Ansaugmund, Öffnung zeigt nach ±x = Fahrtrichtung
// vorn = 2 (Heckmotor): Lader umgedreht eingebaut, Ansaugmund nach −z, Riemenscheibe nach +z; das Druckrohr bleibt
function centri(g0, x, y, z, vorn = 0) {
  const g = vorn !== 2 ? g0 : { fset: (a, b, c, v) => g0.fset(a, b, 4 * z + 3 - c, v), set: (a, b, c, v) => g0.set(a, b, 2 * z + 1 - c, v) };
  fineDisc(g, 'z', z, z + 1, x, y, 3.7, (d, ang) => { const a = (ang + Math.PI * 2) % (Math.PI * 2); return d <= 2.2 || (d <= 2.6 + a / 6 && a > 0.4) ? P.COMP : 0; });
  fineDisc(g, 'z', z + 1, z + 1, x, y, 1.3, (d, a, fa) => (fa === 2 * (z + 1) + 1 ? (d < 0.35 ? P.CHROME : Math.cos(6 * (a + d)) > 0 ? P.ALU : P.SOOT) : 0));
  fineDisc(g, 'z', z + 2, z + 3, x, y, 2.1, (d, a, fa) => (d >= 1.45 ? (fa === 2 * (z + 3) + 1 ? P.CHROME : P.COMP) : -1)); // Ansaugmund: Rohr, innen hohl
  if (vorn === 1 || vorn === -1) {
    const cx = 2 * x + 1, cy = 2 * y + 1, zm = 2 * z + 11, xe = vorn > 0 ? cx + 4 : cx - 8;     // Bogenmitte, Zelle der Mündung (vorn kurz: Kühler)
    fcyl(g, 'z', zm - 3, zm + 1, cx, cy, 3.6, P.ALU);
    fcyl(g, 'x', vorn > 0 ? cx - 2 : cx + 1, xe, cy, zm, 3.6, (d, a, k) => (d >= 2.5 ? (k === xe ? P.CHROME : P.ALU) : Math.abs(k - xe) > 3 ? P.SOOT : -1)); // innen hohl, tief drin dunkel
  }
  cylZ(g, x, y, 1, z - 2, z - 1, P.ALU);           // Getriebegehäuse
  cylZ(g, x, y, 1, z - 3, z - 3, P.PULLEY);        // Riemenscheibe hinten am Getriebe
  for (let yy = y - 4; yy <= y - 1; yy++) g.set(x, yy, z - 3, P.BELT);
  const px = 2 * x + 5, py = 2 * y + 7, pz = 2 * z + 1;
  if (vorn === 2) fb(g0, 2 * x - 2, 6, 2 * z + 2, 2 * x + 1, 2 * y - 1, 2 * z + 4, P.ALU); // Halter vom Zylinderkopf zum Getriebegehäuse
  ftube(g0, [[px, 2 * y + 4, pz], [px, py, pz], [px, py, pz - 12]], 1.2, (i, t) => ((i === 0 && t < 0.2) || (i === 1 && t > 0.85) ? P.RUBBER : P.ALU));
}

// ---- Feine Bau-Helfer (Koordinaten in feinen Zellen, 32 Voxel/m; Mitten als stetige Werte) ----
function fb(g, x0, y0, z0, x1, y1, z1, id) { for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g.fset(x, y, z, id); }
// Zylinder entlang ax über die Zellen a0..a1, Mitte (cu, cv), Radius R. id: Farbe oder fn(d, ang, a) (0 = nichts, -1 = leeren)
function fcyl(g, ax, a0, a1, cu, cv, R, id) {
  const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  for (let a = lo; a <= hi; a++) for (let u = Math.floor(cu - R - 1); u <= Math.ceil(cu + R); u++) for (let v = Math.floor(cv - R - 1); v <= Math.ceil(cv + R); v++) {
    const du = u + 0.5 - cu, dv = v + 0.5 - cv, d = Math.hypot(du, dv); if (d > R) continue;
    let c = typeof id === 'function' ? id(d, Math.atan2(du, dv), a) : id; if (!c) continue; if (c < 0) c = 0;
    if (ax === 'x') g.fset(a, u, v, c); else if (ax === 'y') g.fset(u, a, v, c); else g.fset(u, v, a, c);
  }
}
// Rohr entlang Punkten [x, y, z] (stetig), Radius R; id: Farbe oder fn(Abschnitt, t)
function ftube(g, pts, R, id) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 2));
    for (let k = 0; k <= n; k++) {
      const t = k / n, px = ax + (bx - ax) * t, py = ay + (by - ay) * t, pz = az + (bz - az) * t, c = typeof id === 'function' ? id(i, t) : id;
      for (let x = Math.floor(px - R); x <= Math.ceil(px + R); x++) for (let y = Math.floor(py - R); y <= Math.ceil(py + R); y++) for (let z = Math.floor(pz - R); z <= Math.ceil(pz + R); z++)
        if (Math.hypot(x + 0.5 - px, y + 0.5 - py, z + 0.5 - pz) <= R) g.fset(x, y, z, c);
    }
  }
}
// Krümmerrohr-Farbe: Serie Guss, Fächer Edelstahl, am Kopf golden/bronze angelaufen
const hdrCol = (stage) => (i, t) => (stage < 2 ? P.IRON : i === 0 ? (t < 0.5 ? P.GOLD : P.BRONZE) : i === 1 ? P.TI1 : P.STEEL);
// Riemenscheibe (Achse z): Rillen im Rand, dunkler Steg, Nabe mit Schraube
const pulleyFn = (rOut) => (d, ang, a) => (d < 0.9 ? P.CHROME : d > rOut - 0.9 ? (a % 2 ? P.PULLEY : P.ALU) : d > 1.4 && Math.cos(ang * 3) > 0.88 ? P.SOOT : P.ALU);
// Lichtmaschine: Gehäuse mit Lüftungsschlitzen, Riemenscheibe vorn
function alternator(g, cx, cy, za, zb, R) {
  fcyl(g, 'z', za, zb - 1, cx, cy, R, (d, ang, a) => (d > R - 1 && a > za && a < zb - 1 && Math.cos(ang * 6) > 0.5 ? P.BLACK : P.ALT));
  fcyl(g, 'z', zb, zb, cx, cy, Math.max(1.2, R * 0.45), pulleyFn(Math.max(1.2, R * 0.45)));
  fb(g, Math.round(cx + R - 1), Math.round(cy - R) - 1, za + 1, Math.round(cx + R), Math.round(cy - R), za + 2, P.ALT); // Halter
}
// Riemenantrieb vorn: Riemen zwischen den Scheiben (Mitten), dann die Scheiben darüber
function beltDrive(g, z, pulleys) {
  for (let i = 0; i < pulleys.length; i++) { const a = pulleys[i], b = pulleys[(i + 1) % pulleys.length]; ftube(g, [[a[0], a[1], z + 0.5], [b[0], b[1], z + 0.5]], 0.55, P.BELT); }
  for (const [x, y, R] of pulleys) fcyl(g, 'z', z, z, x, y, R, pulleyFn(R));
}

// Reihenmotor (n Zylinder) längs: z = Kurbelwelle (vorne = +z), x quer, y hoch. Fein gebaut: Ölwanne mit Kühlrippen,
// Block mit Schürze und Verstärkungsrippen, Kopfdichtung, Nockenwellendeckel (DOHC: zwei Buckel + Zündspulen in der
// Mitte, sonst ein runder Deckel mit Rippen), gebogene Ansaugrohre in den Sammler mit Drosselklappe, Einspritzleiste,
// Einzelrohr-Krümmer, Steuerdeckel mit Nockenwellen-Buckeln, Schwingungsdämpfer, Lichtmaschine, Servopumpe, Klima,
// Ölfilter, Peilstab, Motorlager, Getriebeflansch hinten.
function inline(g, eng, o) {
  const n = { I6: 6, I5: 5 }[eng.layout] || 4, L = n * 2 + 3, cx = 10; // cx 10: Ansaugseite (Sammler, Luftkasten, Filter) liegt links noch im Raster
  const z0 = 3, z1 = z0 + L - 1, C = 2 * cx + 1, Z0 = 2 * z0, Z1 = 2 * z1 + 1, Zm = (Z0 + Z1 + 1) / 2;
  const cyl = (i) => 2 * (z0 + 2 + i * 2) + 1;
  const dohc = !eng.tall && !['m102', 'm30'].includes(o.id);
  // Ölwanne (flach gelegt: feine Lagen 2–3 entfallen) mit Längsrippen unten
  for (let z = Z0 + 2; z <= Z1 - 2; z++) for (let x = C - 5; x <= C + 4; x++) { g.fset(x, 1, z, P.PAN); g.fset(x, 0, z, (x - C) % 3 === 0 ? P.BLACK : P.PAN); }
  // Block: Schürze schmaler, oben breiter, außen senkrechte Rippen
  fb(g, C - 6, 4, Z0, C + 5, 7, Z1, P.BLOCK);
  fb(g, C - 7, 8, Z0, C + 6, 11, Z1, P.BLOCK);
  for (let z = Z0 + 2; z <= Z1 - 2; z += 4) for (let y = 5; y <= 11; y++) { g.fset(C - 8 + (y < 8 ? 1 : 0), y, z, P.BLOCK); g.fset(C + 7 - (y < 8 ? 1 : 0), y, z, P.BLOCK); }
  fb(g, C - 7, 12, Z0, C + 6, 12, Z1, P.STEEL);                       // Kopfdichtung
  fb(g, C - 7, 13, Z0, C + 6, 13, Z1, P.BLOCK);                        // Zylinderkopf
  // Nockenwellendeckel
  fb(g, C - 7, 14, Z0, C + 6, 15, Z1, P.COVER);
  for (let z = Z0 + 1; z <= Z1 - 1; z += 3) { g.fset(C - 7, 15, z, P.CHROME); g.fset(C + 6, 15, z, P.CHROME); } // Deckelschrauben
  if (dohc) {
    for (const [a, b] of [[C - 6, C - 2], [C + 1, C + 5]]) {                                   // zwei Nockenwellen-Buckel
      fb(g, a, 16, Z0, b, 17, Z1, P.COVER); fb(g, a + 1, 18, Z0 + 1, b - 1, 18, Z1 - 1, P.COVER);
    }
    fb(g, C - 1, 16, Z0, C, 16, Z1, P.COVER2);                                                  // Kerzenschacht
    for (let i = 0; i < n; i++) { const c = cyl(i);                                             // Zündspulen
      fb(g, C - 2, 17, c - 2, C + 1, 18, c + 1, P.COVER2); fb(g, C - 1, 19, c - 2, C, 19, c, P.BLACK); g.fset(C + 1, 18, c + 1, P.BLACK); }
    for (let z = Z0 + 4; z <= Math.min(Z1 - 6, Z0 + 18); z++) if (z % 3 !== 2) fb(g, C - 5, 19, z, C - 3, 19, z, P.TEXT); // Schriftzug
    fcyl(g, 'y', 19, 19, C + 3, Z1 - 5, 1.7, (d) => (d < 0.8 ? P.BLACK : P.GOLD));             // Öldeckel
  } else {
    fb(g, C - 6, 16, Z0, C + 5, 17, Z1, P.COVER); fb(g, C - 5, 18, Z0 + 1, C + 4, 18, Z1 - 1, P.COVER);
    for (let z = Z0 + 3; z <= Z1 - 3; z += 3) fb(g, C - 4, 19, z, C + 3, 19, z, P.COVER);      // Querrippen
    for (let z = Z0 + 5; z <= Z0 + 12; z++) if (z % 3 !== 1) g.fset(C, 19, z, P.TEXT);
    fcyl(g, 'y', 19, 19, C - 3, Z1 - 4, 1.7, (d) => (d < 0.8 ? P.BLACK : P.GOLD));
  }
  // Ansaugseite (−x)
  if (eng.itb) {   // RB26: sechs Einzeldrosseln, Sammler darüber
    for (let i = 0; i < n; i++) { const c = cyl(i);
      ftube(g, [[C - 7, 13.5, c], [C - 10, 14, c]], 1.4, P.INTAKE);
      fcyl(g, 'x', C - 12, C - 11, 14, c, 1.7, (d, a, k) => (k === C - 12 && d < 1 ? P.BLACK : P.ALU)); }
    fcyl(g, 'z', Z0 + 2, Z1 - 2, C - 12.5, 17.5, 2.4, P.INTAKE);
    fcyl(g, 'z', Z1 - 1, Z1 + 1, C - 12.5, 17.5, 2, (d) => (d < 1.2 ? P.BLACK : P.COMP));
  } else {
    for (let i = 0; i < n; i++) { const c = cyl(i);                                              // gebogene Ansaugrohre
      ftube(g, [[C - 7, 13.5, c], [C - 10, 12.5, c], [C - 12.5, 13.5, c], [C - 12.5, 15.5, c]], 1.3, P.INTAKE); }
    fcyl(g, 'z', Z0 + 2, Z1 - 2, C - 12.5, 16.5, 2.8, P.INTAKE);                                // Sammler
    fcyl(g, 'z', Z1 - 1, Z1 + 1, C - 12.5, 16.5, 2.2, (d, a, k) => (k === Z1 + 1 && d < 1.4 ? P.BLACK : P.ALU)); // Drosselklappe
    fb(g, C - 15, 15, Z1 - 1, C - 15, 16, Z1, P.BLACK);                                         // Gaszug-Hebel
    ftube(g, [[C - 8.5, 15.5, Z0 + 3], [C - 8.5, 15.5, Z1 - 3]], 0.7, P.STEEL);                 // Einspritzleiste
    for (let i = 0; i < n; i++) g.fset(C - 9, 14, Math.floor(cyl(i)), P.BLACK);                 // Einspritzdüsen
  }
  // Ölfilter, Peilstab, Motorlager
  fcyl(g, 'x', C - 11, C - 8, 8, Zm, 2.3, (d, a, k) => (k === C - 9 ? P.LABEL : k === C - 11 ? P.BLACK : P.HOSE));
  ftube(g, [[C - 8, 9, Z1 - 5], [C - 9.5, 17.5, Z1 - 5]], 0.55, P.STEEL); fb(g, C - 10, 18, Z1 - 6, C - 9, 18, Z1 - 5, P.GOLD);
  for (const x of [C - 9, C + 7]) fb(g, x, 8, Zm + 3, x + 1, 9, Zm + 5, P.RUBBER);
  // Abgasseite (+x): Einzelrohre in den Sammler (Serie Guss, ab Stage 2 Edelstahl-Fächer)
  for (let i = 0; i < n; i++) { const c = cyl(i);
    ftube(g, [[C + 6.5, 13, c], [C + 8.5, 12, c], [C + 9, 9.5, c * 0.75 + (Z0 + 4) * 0.25]], 1.2, hdrCol(o.stage)); }
  fcyl(g, 'z', Z0 + 2, Z1 - 3, C + 9, 8, 1.7, o.stage >= 2 ? P.STEEL : P.IRON);
  g.fset(C + 10, 9, Zm, P.CHROME);                                                              // Lambdasonde
  // Steuerdeckel vorn (Buckel über den Nockenwellen-Rädern), Antrieb
  const tc = dohc ? P.BLACK : P.BLOCK;
  for (let y = 5; y <= 18; y++) for (let x = C - 6; x <= C + 5; x++) {
    const inBody = y <= 14 && x >= C - 5 && x <= C + 4, hump = dohc ? Math.min(Math.hypot(x + 0.5 - (C - 3.5), y + 0.5 - 15), Math.hypot(x + 0.5 - (C + 3.5), y + 0.5 - 15)) < 3.4 : Math.hypot(x + 0.5 - C, y + 0.5 - 14.5) < 4.2;
    if (inBody || hump) { g.fset(x, y, Z1 + 1, tc); if (!(y % 4 === 0 && inBody)) g.fset(x, y, Z1 + 2, tc); }
  }
  beltDrive(g, Z1 + 3, [[C, 7, 3.8], [C - 8.5, 8, 2.2], [C - 8, 15, 1.6], [C + 8, 15, 1.4], [C + 1, 12.5, 1.8]]);
  fcyl(g, 'z', Z1 - 4, Z1 + 2, C - 8.5, 8, 2.6, (d, a, k) => (k >= Z1 + 1 && d < 1.2 ? P.CHROME : P.ALU));   // Klimakompressor
  fcyl(g, 'z', Z1 - 2, Z1 + 2, C - 8, 15, 1.9, P.ALU);                                                       // Servopumpe
  alternator(g, C + 8, 15, Z1 - 5, Z1 + 3, 2.6);
  // Getriebeflansch hinten
  fcyl(g, 'z', Z0 - 1, Z0 - 1, C, 9, 7.6, (d, ang) => (d > 6.8 && Math.cos(ang * 8) > 0.85 ? P.CHROME : P.BLOCK));
  // Serien-Turbos
  const t = eng.turbos;
  if (t >= 1 && !o.noStockTurbo) { turboL(g, cx + 5, 6, z0 + 1, false); if (t >= 2) turboL(g, cx + 5, 6, z0 + 8, false); }
  return { cx, z0, z1, top: 9, intakeX: cx - 6, exX: cx + 6 };
}

// V-Motor (V6/V8/V10/V12): Block wird nach oben breiter, zwei schräge Zylinderbänke mit eigenen Ventildeckeln
// (klassischer V8: Längsrippen + Entlüfterkappe, moderne: Zündspulen), Ansaugbrücke mit Kanälen im V, Drosselklappe
// bzw. Chrom-Luftfilter auf dem Vergaser, Krümmer außen unten, großer Riemenantrieb vorn.
function vee(g, eng, o) {
  const n = { V6: 3, V8: 4, V10: 5, V12: 6 }[eng.layout] || 3, L = n * 2 + 4, cx = 7;
  const z0 = 3, z1 = z0 + L - 1, C = 2 * cx + 1, Z0 = 2 * z0, Z1 = 2 * z1 + 1, Zm = (Z0 + Z1 + 1) / 2;
  const cyl = (i) => 2 * (z0 + 2 + i * 2) + 1;
  const S = (s, x) => (s > 0 ? x : 2 * C - 1 - x);   // Spiegeln an der Mitte
  const classic = eng.id === 'ford428';
  for (let z = Z0 + 2; z <= Z1 - 2; z++) for (let x = C - 5; x <= C + 4; x++) { g.fset(x, 1, z, P.PAN); g.fset(x, 0, z, (x - C) % 3 === 0 ? P.BLACK : P.PAN); }
  for (let y = 4; y <= 11; y++) { const w = 6 + Math.floor((y - 4) / 2); fb(g, C - w, y, Z0, C + w - 1, y, Z1, P.BLOCK); }
  for (const s of [-1, 1]) {
    for (let z = Z0 + 2; z <= Z1 - 2; z += 4) for (let y = 6; y <= 11; y++) g.fset(S(s, C + 6 + Math.floor((y - 4) / 2)), y, z, P.BLOCK); // Rippen
    for (let z = Z0; z <= Z1; z++) {
      for (let y = 12; y <= 13; y++) for (let x = C + 5 + (y - 12); x <= C + 10 + (y - 12); x++) g.fset(S(s, x), y, z, y === 12 ? P.STEEL : P.BLOCK); // Dichtung + Kopf
      const rows = [[14, 7, 13], [15, 7, 14], [16, 8, 14], [17, 9, 13]];                                                       // Ventildeckel, gerundet
      for (const [y, a, b] of rows) for (let x = C + a; x <= C + b; x++) g.fset(S(s, x), y, z, P.COVER);
    }
    for (let z = Z0 + 1; z <= Z1 - 1; z += 3) g.fset(S(s, C + 13), 15, z, P.CHROME);
    if (classic) { for (let z = Z0 + 2; z <= Z1 - 2; z += 3) for (let x = C + 9; x <= C + 12; x++) g.fset(S(s, x), 18, z, P.COVER);
      fcyl(g, 'y', 18, 19, S(s, C + 11) + 0.5, Z1 - 3, 1.6, P.CHROME); }                                                     // Entlüfter
    else for (let i = 0; i < n; i++) { const c = cyl(i); for (let x = C + 10; x <= C + 11; x++) for (let z = c - 2; z <= c + 1; z++) { g.fset(S(s, x), 18, z, P.COVER2); } g.fset(S(s, C + 11), 19, c - 1, P.BLACK); }
    for (let z = Z0 + 4; z <= Z0 + 11; z++) if (z % 3 !== 2) g.fset(S(s, C + 10), 17, z, P.TEXT);
    // Krümmer außen unten
    for (let i = 0; i < n; i++) { const c = cyl(i); ftube(g, [[S(s, C + 10) + 0.5, 11, c], [S(s, C + 13) + 0.5, 10, c], [S(s, C + 14) + 0.5, 8, c * 0.8 + Zm * 0.2]], 1.2, hdrCol(o.stage)); }
    fcyl(g, 'z', Z0 + 2, Z1 - 2, S(s, C + 14) + 0.5, 7.5, 1.6, o.stage >= 2 ? P.STEEL : P.IRON);
  }
  // Ansaugbrücke im V: Kanäle zu jedem Zylinder, Sammler oben
  for (let i = 0; i < n; i++) { const c = cyl(i); for (const s of [-1, 1]) ftube(g, [[S(s, C + 6) + 0.5, 13, c + (s > 0 ? 1 : -1)], [C, 15.5, c]], 1.3, P.INTAKE); }
  fb(g, C - 4, 12, Z0 + 1, C + 3, 16, Z1 - 1, P.INTAKE);
  fb(g, C - 3, 17, Z0 + 2, C + 2, 17, Z1 - 2, P.INTAKE);
  if (eng.layout === 'V6') for (let z = Z0 + 4; z <= Z0 + 12; z++) if (z % 3 !== 1) g.fset(C, 18, z, P.TEXT);
  if (eng.col.aircleaner && o.intake === 'box') {   // Vergaser + Chrom-Luftfilter mit Flügelmutter
    fcyl(g, 'y', 17, 17, C, Zm, 2.6, P.CARB);
    fcyl(g, 'y', 18, 20, C, Zm, 8.2, (d, a, y) => (y === 19 && d > 7.2 ? P.FILTER : P.CHROME));
    fcyl(g, 'y', 21, 21, C, Zm, 1.2, P.CHROME); fb(g, C - 2, 22, Math.floor(Zm), C + 1, 22, Math.floor(Zm), P.CHROME);
  } else fcyl(g, 'z', Z1 - 1, Z1 + 2, C, 15, 2.6, (d, a, k) => (k === Z1 + 2 && d < 1.6 ? P.BLACK : P.COMP)); // Drosselklappe
  // Steuerdeckel + Riemenantrieb
  fb(g, C - 8, 4, Z1 + 1, C + 7, 13, Z1 + 2, P.BLOCK);
  beltDrive(g, Z1 + 3, [[C, 6.5, 4.2], [C - 10, 9, 2.4], [C - 6, 16, 1.4], [C + 10, 15, 1.4], [C, 13, 2.6]]);
  fcyl(g, 'z', Z1 - 4, Z1 + 2, C - 10, 9, 2.8, (d, a, k) => (k >= Z1 + 1 && d < 1.2 ? P.CHROME : P.ALU));
  alternator(g, C + 10, 15, Z1 - 5, Z1 + 3, 2.8);
  fcyl(g, 'z', Z0 - 1, Z0 - 1, C, 8, 8.5, (d, ang) => (d > 7.6 && Math.cos(ang * 8) > 0.85 ? P.CHROME : P.BLOCK));
  return { cx, z0, z1, top: 10, intakeX: cx, exX: cx + 8 };
}

// Boxer-Sechszylinder (Porsche M64): flaches Kurbelgehäuse, je Seite drei liegende Zylinder mit feinen Kühlrippen,
// Köpfe + Ventildeckel außen, Ansaugrohre steigen zum Resonanz-Sammler oben, stehendes Gebläse vorn mit Lichtmaschine
// in der Nabe, Wärmetauscher unten.
function boxer(g, eng, o) {
  const cx = 8, z0 = 3, z1 = z0 + 9, C = 2 * cx + 1, Z0 = 2 * z0, Z1 = 2 * z1 + 1;
  const S = (s, x) => (s > 0 ? x : 2 * C - 1 - x);
  const cz = [Z0 + 3.5, Z0 + 10.5, Z0 + 17.5];
  fb(g, C - 5, 0, Z0, C + 4, 11, Z1, P.BLOCK);
  for (let z = Z0 + 1; z <= Z1 - 1; z += 3) for (let y = 4; y <= 11; y++) { g.fset(C - 6, y, z, P.BLOCK); g.fset(C + 5, y, z, P.BLOCK); }
  for (const s of [-1, 1]) {
    for (const c of cz) for (let x = C + 5; x <= C + 10; x++) fcyl(g, 'x', S(s, x), S(s, x), 6.5, c, x % 2 ? 3.6 : 2.8, x % 2 ? P.COMP : P.BLOCK); // Kühlrippen
    for (let z = Z0; z <= Z1; z++) for (let y = 2; y <= 11; y++) { g.fset(S(s, C + 11), y, z, P.BLOCK); g.fset(S(s, C + 12), y, z, P.BLOCK); g.fset(S(s, C + 13), y, z, y > 2 && y < 11 ? P.COVER : 0); }
    for (let z = Z0 + 1; z <= Z1 - 1; z += 3) g.fset(S(s, C + 14), 6, z, P.CHROME);
    for (const c of cz) ftube(g, [[S(s, C + 11) + 0.5, 11, c], [S(s, C + 9) + 0.5, 14, c], [S(s, C + 4) + 0.5, 16, c]], 1.3, P.INTAKE);
    fcyl(g, 'z', Z0, Z1, S(s, C + 8) + 0.5, 1.2, 1.6, o.stage >= 2 ? P.STEEL : P.IRON);                                       // Wärmetauscher
  }
  fcyl(g, 'z', Z0 + 2, Z1 - 4, C, 16, 3, P.INTAKE);                                                                          // Sammler
  for (let z = Z0 + 4; z <= Z0 + 10; z++) if (z % 3 !== 2) g.fset(C, 19, z, P.TEXT);
  // Gebläse vorn: Gehäuse, Laufrad, Lichtmaschine in der Mitte, Riemen zur Kurbelwelle
  fcyl(g, 'z', Z1 - 3, Z1 + 1, C, 14, 7.5, (d, ang, a) => (a === Z1 + 1 && d < 5.6 ? (d < 2 ? P.ALT : Math.cos(ang * 9 + d * 0.5) > 0.1 ? P.FAN : P.SOOT) : P.COVER));
  fcyl(g, 'z', Z1 + 2, Z1 + 2, C, 14, 1.6, pulleyFn(1.6));
  ftube(g, [[C, 14, Z1 + 2.5], [C, 5, Z1 + 2.5]], 0.6, P.BELT);
  fcyl(g, 'z', Z1 + 1, Z1 + 2, C, 4.5, 3, pulleyFn(3));
  return { cx, z0, z1: z1 + 1, top: 10, intakeX: cx - 3, exX: cx + 8 };
}

// Boxer-Vierzylinder (Subaru EJ22 Turbo), wassergekühlt: flacher Block, je Seite ein breiter Kopf mit zwei Zylindern und schwarzem
// Ventildeckel, rote Ansaugbrücke mit vier Armen, darüber hinten der Ladeluftkühler unter der Haubenhutze, Zahnriemendeckel vorn.
function flat4(g, eng, o) {
  const cx = 8, z0 = 3, z1 = z0 + 8, C = 2 * cx + 1, Z0 = 2 * z0, Z1 = 2 * z1 + 1, Zm = (Z0 + Z1 + 1) / 2;
  const S = (s, x) => (s > 0 ? x : 2 * C - 1 - x), box = (s, xa, xb, ya, yb, za, zb, id) => fb(g, Math.min(S(s, xa), S(s, xb)), ya, za, Math.max(S(s, xa), S(s, xb)), yb, zb, id);
  const cz = [Z0 + 4.5, Z1 - 3.5];
  fb(g, C - 5, 1, Z0 + 1, C + 4, 1, Z1 - 2, P.PAN); for (let z = Z0 + 2; z <= Z1 - 3; z++) for (let x = C - 5; x <= C + 4; x += 3) g.fset(x, 0, z, P.BLACK);   // Ölwanne
  fb(g, C - 5, 2, Z0, C + 4, 10, Z1, P.BLOCK);
  for (let z = Z0 + 2; z <= Z1 - 2; z += 4) fb(g, C - 5, 11, z, C + 4, 11, z, P.BLOCK);          // Rippen oben auf dem Gehäuse
  for (const s of [-1, 1]) {
    box(s, C + 5, C + 7, 3, 9, Z0 + 1, Z1 - 1, P.BLOCK);                                         // Zylinderbank
    box(s, C + 8, C + 8, 2, 10, Z0, Z1, P.STEEL);                                                // Kopfdichtung
    box(s, C + 9, C + 11, 2, 10, Z0, Z1, P.BLOCK);                                               // Zylinderkopf
    box(s, C + 12, C + 12, 2, 10, Z0, Z1, P.COVER); box(s, C + 13, C + 13, 3, 9, Z0 + 1, Z1 - 1, P.COVER);   // Ventildeckel
    for (let z = Z0 + 2; z <= Z1 - 2; z += 4) for (const y of [3, 9]) g.fset(S(s, C + 13), y, z, P.CHROME);
    for (const c of cz) {
      fcyl(g, 'x', S(s, C + 13), S(s, C + 14), 6, c, 1.8, (d) => (d < 0.8 ? P.CHROME : P.BLACK));  // Zündspulen
      ftube(g, [[S(s, C + 10) + 0.5, 10.5, c], [S(s, C + 9) + 0.5, 13, c], [S(s, C + 4) + 0.5, 14.5, c * 0.7 + Zm * 0.3 + 1]], 1.35, P.INTAKE);   // Ansaugarme
      ftube(g, [[S(s, C + 9) + 0.5, 2, c], [S(s, C + 8) + 0.5, 0.8, c], [S(s, C + 6) + 0.5, 0.8, Zm]], 1.1, hdrCol(o.stage));                      // Krümmer unten
    }
    ftube(g, [[S(s, C + 8) + 0.5, 12, Z0 + 3], [S(s, C + 8) + 0.5, 12, Z1 - 3]], 0.6, P.STEEL);  // Einspritzleiste
  }
  fb(g, C - 4, 13, Zm - 4, C + 3, 15, Zm + 6, P.INTAKE); fb(g, C - 3, 16, Zm - 3, C + 2, 16, Zm + 5, P.INTAKE);   // Sammler
  fcyl(g, 'z', Zm + 7, Zm + 8, C, 14.5, 1.9, (d, a, k) => (k === Zm + 8 && d < 1.1 ? P.BLACK : P.ALU));         // Drosselklappe
  const tmic = !o.noStockTurbo && !o.comp;
  if (tmic) { // Ladeluftkühler: Netz mit Lamellen zwischen zwei Endkästen, Schriftzug
    const za = Z0 - 3, zb = Z0 + 5; for (let z = za; z <= zb; z++) for (let x = C - 9; x <= C + 8; x++) for (let y = 14; y <= 17; y++) { const end = x < C - 6 || x > C + 5; if (end && (z === za || z === zb) && y === 17) continue;
      g.fset(x, y, z, end ? P.COVER2 : y === 17 ? (x % 2 ? P.ALU : P.SOOT) : (z === za || z === zb) && y % 2 ? P.SOOT : P.ALU); }
    ftube(g, [[C + 7.5, 14, Z0 + 1], [C + 7.5, 11.5, Z0 - 1]], 1.4, P.RUBBER);
    turboL(g, cx + 5, 5, z0 - 1, false);
  } else for (let z = 0; z < 7; z++) if (z % 3 !== 2) g.fset(C, 17, Math.floor(Zm) + z - 2, P.TEXT);
  // Zahnriemendeckel über beide Köpfe, davor der Riementrieb
  for (let x = C - 12; x <= C + 11; x++) for (let y = 2; y <= 10; y++) { const u = Math.abs(x + 0.5 - C), e = u < 7 ? 0 : Math.hypot(u - 7, y + 0.5 - 6.5); if (e > 4.6) continue; g.fset(x, y, Z1 + 1, P.BLACK); if (e < 3.6 && y > 2 && y < 10) g.fset(x, y, Z1 + 2, P.BLACK); }
  beltDrive(g, Z1 + 3, [[C, 5, 3.4], [C - 6, 13, 1.6], [C + 6, 13, 1.6]]);
  alternator(g, C + 6, 13, Z1 - 3, Z1 + 3, 2.4);
  fcyl(g, 'z', Z1 - 2, Z1 + 2, C - 6, 13, 2.2, P.ALU);                                            // Servopumpe
  fcyl(g, 'z', Z0 - 1, Z0 - 1, C, 6.5, 6.4, (d, ang) => (d > 5.6 && Math.cos(ang * 8) > 0.85 ? P.CHROME : P.BLOCK));
  return { cx, z0, z1: z1 + 1, top: 8, intakeX: cx - 3, exX: cx + 7 };
}

// Wankelmotor (13B-REW): Scheiben-Stapel aus Gehäusen (Alu) und Zwischenplatten (Guss) mit Zugankern, großer
// Ansaugkrümmer oben mit Kanälen je Scheibe, Exzenterwellen-Scheibe vorn, Register-Biturbo.
function rotary(g, eng, o) {
  const cx = 8, z0 = 3, z1 = z0 + 7, C = 2 * cx + 1, Z0 = 2 * z0, Z1 = 2 * z1 + 1;
  const layer = (z) => { const k = z - Z0; return k < 2 || (k >= 7 && k < 9) || k >= 14 ? P.COVER2 : P.BLOCK; };
  for (let z = Z0; z <= Z1; z++) for (let y = 1; y <= 14; y++) for (let x = C - 7; x <= C + 6; x++) {
    const e = Math.hypot((x + 0.5 - C) / 7.2, (y + 0.5 - 7.5) / 6.6); if (e > 1) continue;
    g.fset(x, y, z, layer(z) === P.COVER2 && e > 0.86 && (x + y) % 4 === 0 ? P.CHROME : layer(z));
  }
  for (let z = Z0 + 2; z <= Z1 - 2; z++) for (let x = C - 4; x <= C + 3; x++) g.fset(x, 0, z, P.PAN);
  fcyl(g, 'z', Z0 - 1, Z1 + 2, C - 2.5, 16.5, 3, (d, a, k) => (d > 2.4 && k % 4 === 0 ? P.COVER2 : P.COVER)); // oberer Ansaugkrümmer (rund, Gussrippen)
  for (const zc of [Z0 + 4.5, Z0 + 11.5]) ftube(g, [[C - 2.5, 14, zc], [C - 1, 12, zc]], 1.6, P.COVER);           // Stutzen in die Scheiben
  for (let z = Z0; z <= Z0 + 8; z++) if (z % 3 !== 2) g.fset(C - 3, 19, z, P.TEXT);
  for (const zc of [Z0 + 4.5, Z0 + 11.5]) for (const dz of [-1.5, 1.5]) ftube(g, [[C - 7, 9, zc + dz], [C - 9.5, 12, zc + dz], [C - 6, 15, zc + dz]], 1.2, P.INTAKE);
  fcyl(g, 'z', Z1 + 3, Z1 + 4, C - 3, 16.5, 2, (d, a, k) => (k === Z1 + 4 && d < 1.2 ? P.BLACK : P.ALU));    // Drosselklappe
  for (const zc of [Z0 + 4.5, Z0 + 11.5]) ftube(g, [[C + 6, 5, zc], [C + 8.5, 5, zc], [C + 9, 4, Z0 + 3]], 1.4, hdrCol(o.stage));
  beltDrive(g, Z1 + 1, [[C, 5, 3.4], [C + 7, 15, 1.4], [C - 1, 12.5, 2]]);
  alternator(g, C + 7, 15, Z1 - 4, Z1 + 1, 2.4);
  if (!o.noStockTurbo) { turboL(g, cx + 4, 5, z0 - 1, false); turboL(g, cx + 4, 5, z0 + 5, false); } // Register-Biturbo
  return { cx, z0, z1, top: 9, intakeX: cx - 4, exX: cx + 5 };
}

// Luftfilter/Ansaugung am Motor (info = Lage von Ansaugseite, Oberkante, Front)
// Pilzfilter (fein): Achse ax ('x' oder 'z'), von der Kappe a0 zum Gummihals a1; kegelig, 16 Falten, Chrom-Schelle, Deckel mit Logo
function coneFilter(g, ax, a0, a1, cu, cv, Rb) {
  const st = a1 > a0 ? 1 : -1, n = Math.abs(a1 - a0);
  for (let k = 0; k <= n; k++) {
    const a = a0 + st * k, u = k / n, neck = k >= n - 1, R = neck ? Rb * 0.52 : Rb - u * Rb * 0.28;
    fcyl(g, ax, a, a, cu, cv, R, (d, ang) => (neck ? (k === n - 1 ? P.CHROME : P.RUBBER) : k === 0 ? (d < 1.2 ? P.BLACK : d < 1.9 ? P.CHROME : P.BLACK)
      : d > R - 1.2 ? (Math.cos(ang * 16) > 0 ? P.FILTER : P.FILTER2) : P.FILTER2));
  }
}
function intakeParts(g, eng, info, kind) {
  const L = eng.layout, fz = info.z1 - 1, ix = info.intakeX, top = info.top;
  if (eng.col.aircleaner && kind === 'box') return;
  if (L === 'B6' && kind === 'box') return;                                                     // Boxer: Serie = Sammler + Gebläse, kein Kasten
  if (kind === 'itb') {
    // Ansaugtrompeten: je Zylinder ein Chrom-Trichter, echt hohl (Wand 1 Voxel), oben ausgestellt mit Rand,
    // unten im Schacht die dunkle Drosselklappe; darunter die Alu-Drosselkörper-Leiste mit Gestänge
    const n = L === 'I6' ? 6 : L === 'I5' ? 5 : L === 'V12' ? 12 : L === 'V10' ? 10 : L === 'V8' ? 8 : L === 'V6' ? 6 : L === 'ROT' ? 2 : 4;
    const C6 = info.cx * 2 + 1;                                                                   // Boxer: je Bank drei Trompeten über den Ansaugrohren
    const rows = L === 'B6' || L === 'B4' ? [2 * C6 - 1 - (C6 + 9), C6 + 9] : (L === 'V8' || L === 'V6' ? [info.cx - 1, info.cx + 1] : [ix + 1]).map((xr) => xr * 2 + 1);
    const per = Math.ceil(n / rows.length), y0 = (top - 2) * 2, y1 = (top + 1) * 2 + 1 - (info.itbTrim || 0); // itbTrim: kürzer unter flachen Hauben
    const zOf = (i) => (L === 'B6' ? Math.round(info.z0 * 2 + 3.5 + i * 7) : L === 'B4' ? info.z0 * 2 + 4 + i * 10 : (info.z0 + 2 + i * 2) * 2 + 1);
    for (const cxF of rows) {
      const zA = zOf(0) - 1, zB = zOf(per - 1) + 1;
      fb(g, cxF - 2, y0 - 2, zA - 1, cxF + 1, y0 - 1, zB, P.ALU);                              // Drosselkörper-Leiste
      for (let z = zA - 1; z <= zB; z++) g.fset(cxF + 2, y0 - 1, z, P.STEEL);                    // Gestänge
      for (let i = 0; i < per; i++) {
        const czF = zOf(i);
        for (let yy = y0; yy <= y1; yy++) {
          const R = 2.0;                                                                          // Bohrung 2×2, Trichter getrennt (Ecken frei)
          fcyl(g, 'y', yy, yy, cxF, czF, R, (d) => (d >= R - 1 ? (yy === y1 ? P.CHROME : yy === y0 ? P.ALU : P.CHROME) : yy === y0 ? P.SOOT : -1));
        }
      }
    }
    return;
  }
  if (kind === 'cone' || kind === 'cold') {
    if (kind === 'cold') {
      // Kaltluft: blaues Rohr mit schwarzen Silikonmuffen, im Bogen nach vorn unten, Pilzfilter ganz vorn
      const zE = Math.min(23, info.z1 + 6) * 2 + 1, px = (ix - 2) * 2 + 1, py = (top - 2) * 2 + 1;
      ftube(g, [[ix * 2 - 1, py, fz * 2 + 1], [px, py, fz * 2 + 3], [px, py - 2, zE - 9]], 1.5, (i, t) => ((i === 0 && t < 0.35) || (i === 1 && t > 0.85) ? P.RUBBER : P.ANOD)); // blau eloxiert (wie in der Beschreibung)
      coneFilter(g, 'z', zE, zE - 6, px, py - 2, 3.4);
      return;
    }
    // Pilzfilter direkt an der Drosselklappe
    coneFilter(g, 'x', (ix - 4) * 2, (ix - 1) * 2 + 1, (top - 2) * 2 + 1, fz * 2 + 1, 5);
    return;
  }
  if (eng.col.pancake) { cylY(g, ix - 1, fz - 2, 3, top - 1, top, P.BOX); g.set(ix - 1, top + 1, fz - 2, P.CHROME); return; }
  // Luftkasten (Serie) bzw. mit Sport-Tauschfilter: schwarzer Kunststoffkasten, Unterteil + Deckel mit Rippen,
  // vier Spannklammern, Ansaugschnorchel nach vorn (echt hohl, hinten dunkel). Tauschfilter: rote Falten in der Trennfuge.
  const xa = (ix - 4) * 2, xb = (ix - 1) * 2 + 1, ya = (top - 4) * 2, yb = (top - 1) * 2 + 1, za = (fz - 1) * 2, zb = (fz + 2) * 2 + 1, ym = ya + 4;
  for (let z = za; z <= zb; z++) for (let yy = ya; yy <= yb; yy++) for (let x = xa; x <= xb; x++) {
    const e = Math.min(x - xa, xb - x, z - za, zb - z);
    if (yy === yb && e < 1) continue;                                                           // Deckelkante gerundet
    let id = P.BOX;
    if (yy === ym) id = kind === 'panel' ? ((x + z) % 2 ? P.FILTER : P.FILTER2) : P.BLACK;      // Trennfuge / Filterrand
    else if (yy > ym && yy < yb && Math.min(x - xa, xb - x, z - za, zb - z) === 0) id = P.BLACK; // Deckelrand abgesetzt
    g.fset(x, yy, z, id);
  }
  for (let z = za + 2; z <= zb - 2; z++) for (let x = xa + 2; x <= xb - 2; x += 2) g.fset(x, yb + 1, z, P.BOX);   // Versteifungsrippen auf dem Deckel
  for (const x of [xa - 1, xb + 1]) for (const z of [za + 2, zb - 2]) for (let yy = ym - 1; yy <= ym + 1; yy++) g.fset(x, yy, z, P.STEEL); // Spannklammern
  // Schnorchel: rechteckiges Rohr nach vorn, Wand 1 Voxel, innen offen bis in den Kasten (dunkel)
  const sx0 = xa + 1, sx1 = xa + 5, sy0 = ya + 1, sy1 = ya + 4;
  for (let z = zb + 1; z <= zb + 5; z++) for (let yy = sy0; yy <= sy1; yy++) for (let x = sx0; x <= sx1; x++) {
    const wall = x === sx0 || x === sx1 || yy === sy0 || yy === sy1;
    if (wall) g.fset(x, yy, z, z === zb + 5 ? P.BLACK : P.BOX);
  }
  for (let yy = sy0 + 1; yy < sy1; yy++) for (let x = sx0 + 1; x < sx1; x++) g.fset(x, yy, zb, P.SOOT);
}

// Motor als Voxel-Modell inkl. Lader, Ansaugung und Stage-Teilen. Ursprung: Mitte unten.
export function buildEngineModel(id, opts = {}) {
  const e = prepareEngine(id, opts);
  return { group: e.finish(), size: e.size };
}
// Wie buildEngineModel, aber in zwei Schritten: erst bauen und vermessen (size, each), dann einzelne
// Voxel entfernen (drop, z. B. was durch Haube/Karosserie/Reifen ragen würde) und erst dann vernetzen (finish).
// each(fn): fn(x, y, z, poke, k) mit x/y/z in Metern relativ zum Ursprung (Mitte unten), k = Index für drop.
export function prepareEngine(id, { stage = 0, turboKind = null, compKind = null, intake = null, intakeShift = null, itbTrim = 0, vorn = 0 } = {}) {
  const eng = { ...ENGINES[id], id };
  const g = new FG(28, 20, 26);
  g.flat = true;
  const ik = intake || (stage >= 1 ? 'cone' : 'box');
  const o = { stage, id, intake: ik, noStockTurbo: !!turboKind, comp: !!compKind };
  const L = eng.layout;
  const info = L === 'V8' || L === 'V6' || L === 'V10' || L === 'V12' ? vee(g, eng, o) : L === 'B6' ? boxer(g, eng, o) : L === 'B4' ? flat4(g, eng, o) : L === 'ROT' ? rotary(g, eng, o) : inline(g, eng, o);
  // intakeShift [dx, dy, dz] (feine Voxel): Kasten/Filter versetzt, damit sie im Auto nicht im Rad oder Kühler stecken
  const gi = intakeShift ? Object.assign(Object.create(g), { fset: (x, y, z, v) => g.fset(x + intakeShift[0], y + intakeShift[1], z + intakeShift[2], v) }) : g;
  intakeParts(gi, eng, { ...info, itbTrim }, ik);
  // Tuning-Turbos: Größe nach Stufe, Biturbo = zwei mittlere; Ladeluftrohr nach vorn
  const size = { t25: 1, t28: 2, t35: 3, t42: 4, twin: 2 }[turboKind];
  if (size) {
    // längs, hinten am Krümmer und hoch (neben den Vorderrädern ist kein Platz); der T42 sitzt ganz oben und schaut durch die Haube
    const zs = turboKind === 'twin' ? [info.z0 + 1, info.z0 + 8] : [info.z0 + 1];
    const big = turboKind === 't42';
    g.poke = big ? 1 : 0;
    for (const z of zs) turboL(g, info.exX - (big ? 2 : 1), big ? info.top + 1 : 6, z, size, { bov: size >= 2, wg: size >= 3 });
    if (big) for (let y = 4; y <= info.top - 2; y++) cylY(g, info.exX - 2, info.z0 + 1, 1, y, y, y < 6 ? P.GOLD : y < 8 ? P.BRONZE : P.TI1); // Steigrohr vom Krümmer hoch zum Turbo, angelaufen
    g.poke = 0;
  }
  // Kompressoren (Roots/Schraube sitzen oben auf dem Motor und dürfen durch die Haube ragen)
  const len = Math.max(6, info.z1 - info.z0 - 1);
  g.poke = 1;
  if (compKind === 'r471' || compKind === 'r671' || compKind === 'r871') roots(g, info.cx, info.top, info.z0 + 1, compKind === 'r471' ? Math.max(5, len - 3) : compKind === 'r671' ? len : len + 1, compKind, true, vorn);
  else if (compKind === 'screw') screw(g, info.cx, info.top, info.z0 + 1, len, vorn);
  g.poke = 0;
  if (compKind === 'centri') centri(g, info.exX - 1, vorn === 2 ? 7 : 4, info.z1 - 2, vorn); // Heckmotor: über dem Zylinderkopf, damit der Mund frei ansaugt; sonst vorn seitlich unten am Block (wie echte Kits), nicht vor dem Kühler
  const pal = palette(eng.col, { stage });
  return finishFine(g, pal, 12, 13, info.cx + 0.5); // Motorblock mittig (nicht die Hüllbox), damit Lader mittig sitzen
}

// Feines Teile-Raster vermessen, auf Mitte unten setzen; drop/finish wie bei prepareEngine beschrieben
const H = VS / 2;
function finishFine(g, pal, ox, oz, centerX = null) {
  const f = g.f;
  let x0 = 1e9, x1 = -1, y1 = -1, z0 = 1e9, z1 = -1;
  for (let z = 0; z < f.sz; z++) for (let y = 0; y < f.sy; y++) for (let x = 0; x < f.sx; x++) if (f.d[x + f.sx * (y + f.sy * z)]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const offX = centerX != null ? -centerX * VS : -((x0 + x1 + 1) / 2) * H, offZ = -((z0 + z1 + 1) / 2) * H;
  return {
    size: { x: 2 * Math.max(Math.abs(x0 * H + offX), Math.abs((x1 + 1) * H + offX)), y: (y1 + 1) * H, z: (z1 - z0 + 1) * H },
    res: H,
    each(fn) {
      for (let z = z0; z <= z1; z++) for (let y = 0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const k = x + f.sx * (y + f.sy * z); if (!f.d[k]) continue;
        fn((x + 0.5) * H + offX, (y + 0.5) * H, (z + 0.5) * H + offZ, g.mask[k], k, f.d[k]);
      }
    },
    drop(k) { f.d[k] = 0; },
    finish() {
      const inner = geometriesToGroup(f.mesh(pal, H, [-ox * VS, 0, -oz * VS]), { receiveShadow: false });
      inner.position.set(offX + ox * VS, 0, offZ + oz * VS);
      const group = new THREE.Group(); group.add(inner); return group;
    },
  };
}

// Nitro-Flasche liegend (Achse x): blau, weißes Etikett mit rotem Streifen, Schellen, Ventil
// Nitro-Flasche fein (32 Voxel/m), Achse x, Mitte (cx, cy, cz) in Fein-Zellen (Zellgrenzen), Boden bei y = 0:
// gewölbte Böden, Etikett mit rotem Streifen, zwei Halteschellen mit Füßen, Heizmanschette, Ventil mit rotem Handrad,
// Manometer und Leitung. Gleiche Maße wie im Kofferraum: 13/18 cm Ø, 42/53/68 cm lang.
function nosBottle(g, cx, cy, cz, lb, heater) {
  const R = (lb <= 5 ? 0.133 : 0.178) / 2 / H, LB = (lb <= 5 ? 0.42 : lb <= 10 ? 0.53 : 0.68) / H, hl = LB / 2;
  for (let x = Math.floor(cx - hl); x < cx + hl; x++) for (let y = Math.floor(cy - R - 1); y <= cy + R; y++) for (let z = Math.floor(cz - R - 1); z <= cz + R; z++) {
    const px = x + 0.5 - cx, d = Math.hypot(y + 0.5 - cy, z + 0.5 - cz), e = Math.abs(px) - (hl - R * 0.6);
    const Rr = e > 0 ? Math.sqrt(Math.max(0, R * R - (e / 0.6) ** 2)) : R;                      // gewölbte Böden
    if (d > Rr + 0.1) continue;
    let id = P.NOS;
    if (Math.abs(px + 0.6) < 2) id = Math.abs(y + 0.5 - cy) < 0.7 ? P.RED : P.LABEL;            // Etikett mit rotem Streifen
    if (Math.abs(Math.abs(px) - hl * 0.6) < 0.5 && d > Rr - 1) id = P.BLACK;                     // Halteschellen
    if (heater && Math.abs(px + hl * 0.44) < 1.6) id = Math.abs(z + 0.5 - cz) < 0.7 && y + 0.5 > cy ? P.RED : P.BLACK; // Heizmanschette
    g.fset(x, y, z, id);
  }
  for (const sx of [-hl * 0.6, hl * 0.6]) for (let y = 0; y < cy - R + 0.5; y++) for (const dz of [-1, 0]) g.fset(Math.floor(cx + sx), y, Math.floor(cz) + dz, P.BLACK); // Schellenfüße
  const xe = Math.floor(cx + hl), yc = Math.floor(cy), zc = Math.floor(cz);
  for (let x = xe; x <= xe + 2; x++) for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) g.fset(x, yc + a, zc + b, x === xe ? P.STEEL : P.CHROME); // Hals + Ventilkörper
  for (let a = -3; a <= 2; a++) for (let b = -3; b <= 2; b++) if (Math.hypot(a + 0.5, b + 0.5) < 2.6) g.fset(xe + 1 + a, yc + 2, zc + b, Math.hypot(a + 0.5, b + 0.5) < 1 ? P.CHROME : P.RED); // rotes Handrad oben
  g.fset(xe + 1, yc + 1, zc, P.CHROME); g.fset(xe + 1, yc + 1, zc - 1, P.CHROME);
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [-1, 1], [0, -1], [1, -1], [2, 0], [2, 1], [0, 2], [1, 2]]) g.fset(xe + a, yc + b - 1, zc + 2, a >= 0 && a <= 1 && b >= 0 && b <= 1 ? P.LABEL : P.BLACK); // Manometer
  for (let x = xe + 3; x <= xe + 5; x++) g.fset(x, yc, zc, P.CHROME);                            // Leitung
  if (heater) { g.fset(Math.floor(cx - hl * 0.44), Math.floor(cy + R) + 1, zc, P.RED); for (let y = 0; y < cy; y++) g.fset(Math.floor(cx - hl * 0.44), y, Math.floor(cz - R) - 1, P.BLACK); } // LED + Kabel
}

// ---- Gemeinsame Teile: Auto und Hologramm bauen mit derselben Funktion (Regel: Hologramm = Auto) ----
const meshFG = (g, pal, ox, oy, oz) => geometriesToGroup(g.f.mesh(pal, H, [ox, oy, oz]), { receiveShadow: false });
// Nitro-Flasche liegend (Achse x), Ursprung: Boden unter der Flaschenmitte
export function nitroBottleMesh(lb, heater) {
  const R = (lb <= 5 ? 0.133 : 0.178) / 2 / H, cx = 14, cz = 6, cy = R + 1.3, g = new FG(17, 7, 6);
  nosBottle(g, cx, cy, cz, lb, heater);
  return meshFG(g, palette(ENGINES.jz2.col), -cx * H, 0, -cz * H);
}
// Federbein stehend, Höhe hM (Meter), Ursprung: unten Mitte. o: { air, adj, stiff, spring }
export function strutMesh(o, hM) {
  const h = Math.max(10, Math.round(hM / H)), c = 4, g = new FG(4, Math.ceil(h / 2) + 2, 4);
  strut(g, c, c, 0, h, o);
  return meshFG(g, palette(ENGINES.jz2.col, { spring: o.spring ?? 0x6e7378 }), -c * H, 0, -c * H);
}
// Federbein in Fein-Zellen: Auge mit Bolzen, Dämpfer (Gewinde: blau mit Alu/Stahl-Hülse), Kolbenstange,
// Federteller, Schraubenfeder in Teilefarbe bzw. Luftbalg mit Ringen, Domlager mit Stehbolzen (Härte-Rad rot)
function strut(g, cu, cv, y0, h, o) {
  const y1 = y0 + h - 1, at = (u) => y0 + Math.round(u * (h - 1));
  fcyl(g, 'y', y0, y0 + 1, cu, cv, 1.2, P.CHROME);                                              // Auge
  fcyl(g, 'x', cu - 2, cu + 1, y0 + 1, cv, 0.6, P.STEEL);                                      // Bolzen
  fcyl(g, 'y', y0 + 2, at(0.55), cu, cv, 1.25, o.adj ? P.ANOD : P.DAMPER);                      // Dämpferkörper
  if (o.adj) for (let y = y0 + 3; y <= at(0.35); y++) fcyl(g, 'y', y, y, cu, cv, 1.5, y % 2 ? P.ALU : P.STEEL); // Gewindehülse
  fcyl(g, 'y', at(0.55) + 1, y1 - 2, cu, cv, 0.6, P.CHROME);                                   // Kolbenstange
  if (o.air) {
    for (let y = at(0.45); y <= y1 - 2; y++) fcyl(g, 'y', y, y, cu, cv, (y - at(0.45)) % 3 === 0 ? 2.0 : 2.4, (y - at(0.45)) % 3 === 0 ? P.BLACK : P.BAG);
    fb(g, cu + 2, y1 - 3, cv - 1, cu + 3, y1 - 3, cv, P.ANOD);                                  // Luftanschluss
  } else {
    const yp = at(0.12);
    fcyl(g, 'y', yp, yp, cu, cv, 2.5, o.adj ? P.RED : P.STEEL);                                 // unterer Federteller
    fcyl(g, 'y', yp + 1, y1 - 2, cu, cv, 2.2, (d, ang, y) => (d >= 1.5 && ((ang / (2 * Math.PI) + 1) + (y - yp) / 4.5) % 1 < 0.5 ? P.SPRING : 0));
  }
  fcyl(g, 'y', y1 - 1, y1, cu, cv, 2.5, o.stiff ? P.GOLD : P.STEEL);                            // Domlager
  for (const a of [0, 2.1, 4.2]) g.fset(Math.floor(cu + Math.cos(a) * 1.8), y1 + 1, Math.floor(cv + Math.sin(a) * 1.8), P.CHROME); // Stehbolzen
  if (o.stiff) g.fset(cu, y1 + 1, cv, P.RED);                                                   // Härte-Stellrad
}

// Rennachse: ein Querlenker (32 Voxel/m), Ursprung: Radträger-Seite außen Mitte, Länge lenM nach innen (−x · side).
// Rotes Rohr-Dreieck mit Uniball-Gelenken aus Chrom; weit = Platz für das Federbein zwischen den Rohren (oberer Lenker)
function wishbone(g, xo, dir, y, cz, len, weit) {
  const xi = xo - dir * len, w = weit ? 4 : 5.5, xk = xo - dir * 2;
  for (const s of [-1, 1]) {
    ftube(g, weit ? [[xk, y, cz + s * 0.5], [xk, y, cz + s * w], [xi, y, cz + s * w]] : [[xk, y, cz + s * 0.5], [xi, y, cz + s * w]], 0.95, P.RED);
    ftube(g, [[xi, y, cz + s * w], [xi + dir * 1, y, cz + s * w]], 1.15, P.CHROME);
  }
  if (!weit) ftube(g, [[xo - dir * len * 0.6, y, cz - w * 0.55], [xo - dir * len * 0.6, y, cz + w * 0.55]], 0.8, P.RED);   // Querstrebe
  ftube(g, [[xk + dir * 0.6, y, cz], [xo - dir * 0.5, y, cz]], 1.15, P.CHROME);
}
export function wishboneMesh(lenM, side, weit) {
  const len = Math.max(5, Math.round(lenM / H)), n = Math.ceil(len / 2) + 2, g = new FG(n, 2, 8), xo = side > 0 ? n * 2 - 2 : 2;
  wishbone(g, xo, side, 2, 8, len, weit);
  const m = meshFG(g, palette(ENGINES.jz2.col), -xo * H, -2 * H, -8 * H); m.name = 'querlenker'; return m;
}
// Ganze Rennachse fürs Hologramm: Hilfsrahmen, je Seite zwei Querlenker, Radträger mit Radnabe, Spurstange, Stabilisator
function raceAxle(g) {
  const C = 24, cz = 24;
  for (const s of [-1, 1]) {
    fb(g, s < 0 ? C - 8 : C + 6, 5, cz - 7, s < 0 ? C - 7 : C + 7, 16, cz - 5, P.ALU); fb(g, s < 0 ? C - 8 : C + 6, 5, cz + 4, s < 0 ? C - 7 : C + 7, 16, cz + 6, P.ALU);
    fb(g, s < 0 ? C - 8 : C + 6, 5, cz - 4, s < 0 ? C - 7 : C + 7, 6, cz + 3, P.ALU); fb(g, s < 0 ? C - 8 : C + 6, 15, cz - 4, s < 0 ? C - 7 : C + 7, 16, cz + 3, P.ALU);
    const xo = C + s * 20;
    wishbone(g, xo, s, 6, cz, 12, false); wishbone(g, xo, s, 15.5, cz, 12, true);
    fb(g, s < 0 ? xo - 2 : xo, 4, cz - 2, s < 0 ? xo - 1 : xo + 1, 17, cz + 1, P.ALU);                                        // Radträger
    fcyl(g, 'x', s < 0 ? xo - 3 : xo, s < 0 ? xo - 1 : xo + 2, 11, cz, 3.6, P.STEEL);                                       // Radlager
    fcyl(g, 'x', s < 0 ? xo - 4 : xo + 3, s < 0 ? xo - 4 : xo + 3, 11, cz, 3.6, (d, a) => (d > 1.6 && d < 3.1 && Math.cos(a * 4) > 0.6 ? P.CHROME : d < 1.2 ? P.GOLD : P.IRON)); // Nabe mit Radbolzen
    ftube(g, [[C + s * 8, 11, cz - 6], [xo - s * 1, 11, cz - 6]], 0.75, P.CHROME); ftube(g, [[xo, 11, cz - 6], [xo, 11, cz - 2]], 0.95, P.STEEL);   // Spurstange + Lenkhebel
    ftube(g, [[C + s * 9, 19, cz + 10], [C + s * 13, 19, cz + 10], [C + s * 13, 19, cz + 4]], 0.95, P.ANOD);                   // Stabilisator-Arm
    ftube(g, [[C + s * 13, 18, cz + 4.5], [C + s * 13, 7, cz + 4]], 0.7, P.CHROME);                                          // Koppelstange zum unteren Lenker
    fb(g, s < 0 ? C - 8 : C + 6, 17, cz + 4, s < 0 ? C - 7 : C + 7, 20, cz + 11, P.BLACK);                                    // Stabi-Lager am Rahmen
  }
  ftube(g, [[C - 9, 19, cz + 10], [C + 9, 19, cz + 10]], 0.95, P.ANOD);                                                       // Stabilisator
  for (const z of [cz - 7, cz + 4]) fb(g, C - 6, 5, z, C + 5, 7, z + 2, P.ALU);                                                // Rahmen-Traversen
  fb(g, C - 8, 9, cz - 7, C + 7, 11, cz - 5, P.PAN);                                                                          // Lenkgetriebe
}

// Getriebe liegend (Achse z, Glocke vorn = +z), Länge lenM, Ursprung: unten Mitte. o: { n (Gänge), lsd, clip (nur bis zu dieser Höhe in m, fürs Auto) }
export function gearboxMesh(lenM, o = {}) {
  const L = Math.max(8, Math.round(lenM / H)), cu = 6, cv = 5, z0 = 3, g = new FG(6, 12, Math.ceil(L / 2) + 4);
  gearbox(g, cu, cv, z0, L, o);
  // Auto: Unterkante = Gehäuse-Unterseite (Glocke unten flach), oben bei clip abschneiden (darüber ist Karosserie)
  const yb = o.clip != null ? 2 : 0;
  if (o.clip != null) { const f = g.f, yMax = yb + Math.round(o.clip / H); for (let z = 0; z < f.sz; z++) for (let y = 0; y < f.sy; y++) if (y < yb || y >= yMax) for (let x = 0; x < f.sx; x++) f.d[x + f.sx * (y + f.sy * z)] = 0; }
  return meshFG(g, palette(ENGINES.jz2.col), -cu * H, -yb * H, -(z0 + L / 2) * H);
}
// Getriebe in Fein-Zellen: Kupplungsglocke mit Schraubenkranz, Gehäuse mit Rippen, Ölablass, Endgehäuse mit Abtriebsflansch,
// Schaltmanschette + Knauf oben (sequenziell: roter Kugelknauf), optional Sperrdifferenzial hinten
function gearbox(g, cu, cv, z0, L, o) {
  for (let k = 0; k < L; k++) {
    const u = k / (L - 1), z = z0 + k, bell = u > 0.68, R = bell ? 4.5 - (1 - u) * 1.5 : u > 0.22 ? 3.4 : 2.3;
    const rib = !bell && u > 0.22 && k % 4 === 0;
    fcyl(g, 'z', z, z, cu, cv, R + (rib ? 0.5 : 0), (d, ang) => (k === L - 1 && d > R - 1.2 && Math.cos(ang * 8) > 0.85 ? P.CHROME : rib ? P.ALT : P.GBOX));
  }
  fcyl(g, 'z', z0 - 2, z0 - 1, cu, cv, 1.6, (d) => (d < 0.6 ? P.STEEL : P.CHROME));            // Abtriebsflansch
  const zm = z0 + Math.round(L * 0.45);
  g.fset(Math.floor(cu), 2, zm, P.GOLD); g.fset(Math.floor(cu) - 1, 2, zm, P.GOLD);                  // Ölablassschraube (Unterseite)
  if (o.clip == null) {
    fcyl(g, 'y', Math.ceil(cv + 3.4), Math.ceil(cv + 3.4) + 1, cu, zm, 1.6, P.RUBBER);       // Schaltmanschette
    fcyl(g, 'y', Math.ceil(cv + 3.4) + 2, Math.ceil(cv + 3.4) + 6, cu, zm, 0.75, P.CHROME);  // Hebel (2×2)
    const yk = Math.ceil(cv + 3.4) + 7;
    if (o.n === 6) fcyl(g, 'y', yk, yk + 2, cu, zm, 1.3, P.FILTER); else { fcyl(g, 'y', yk, yk + 1, cu, zm, 1.2, P.BLACK); fcyl(g, 'y', yk + 2, yk + 2, cu, zm, 0.8, P.LABEL); }
    if (o.lsd) { fcyl(g, 'z', z0 - 8, z0 - 3, cu, cv, 3.6, (d, a, z) => (z === z0 - 8 && d > 2.6 && Math.cos(a * 8) > 0.8 ? P.CHROME : o.lsd > 1 ? P.RED : P.ALT)); }
  }
}

// Einzelteile für den Ausstellungsständer im Laden
export function buildPartModel(kind, item, st) {
  if (kind === 'swap') return buildEngineModel(item.swap || st.stockEngine || st.engineId, { stage: st.engineStage || 0, intake: st.intake }).group;
  if (kind === 'engine') return buildEngineModel(st.engineId, { stage: item.stage || 0, intake: st.intake }).group;
  const g = new FG(24, 18, 24);
  // dünne Auspuffrohre (Hochrohre, Zoomies) in 48 Voxel/m wie am Auto: Koordinaten in 1/48 m
  const tg = new VoxGrid(72, 60, 72), tset = (x, y, z, v) => { if (x >= 0 && y >= 0 && z >= 0 && x < 72 && y < 60 && z < 72) tg.set(x, y, z, v); };
  let pal = palette(ENGINES.jz2.col);
  if (kind === 'turbo' && item.comp) {
    if (item.comp === 'centri') centri(g, 12, 7, 12);
    else if (item.comp === 'screw') screw(g, 12, 3, 5, 12);
    else roots(g, 12, 3, 5, item.comp === 'r471' ? 9 : item.comp === 'r671' ? 12 : 13, item.comp, false); // Anzeige ohne Riemen (kein Motor darunter)
  } else if (kind === 'turbo') {
    if (!item.turbo) { if (st.stockTurbos) turbo(g, 9, 6, 12, 1, 1); else return null; }
    else {
      const size = { t25: 1, t28: 2, t35: 3, t42: 4, twin: 2 }[item.turbo];
      if (item.turbo === 'twin') { turbo(g, 8, 6, 7, 2, 1, { bov: true }); turbo(g, 8, 6, 17, 2, 1, { bov: true }); }
      else turbo(g, 8, 7, 12, size, 1, { bov: size >= 2, wg: size >= 3 });
    }
  } else if (kind === 'intake') {
    const fake = { layout: 'I4', col: { ...ENGINES.jz2.col } };
    const info = { cx: 14, z0: 4, z1: 14, top: 9, intakeX: 14, exX: 20 };
    // Anschluss statt Sammler-Klotz: Drosselklappe mit Gummimuffe (Trompeten: Alu-Flanschplatte darunter)
    if (item.intake === 'itb') fb(g, 28, 12, 10, 33, 13, 27, P.ALU);
    else fcyl(g, 'x', 28, 31, 15, 27, 2.4, (d, a, k) => (k === 31 && d < 1.5 ? P.BLACK : k === 28 ? P.RUBBER : P.ALU));
    intakeParts(g, fake, info, item.intake);
  } else if (kind === 'nitro') {
    if (!item.bottles) return null;
    // gleiche Bau-Funktion wie im Kofferraum (nitroBottleMesh), gleicher Abstand bei zwei Flaschen
    const [lb, n] = item.bottles[0], D = lb <= 5 ? 0.133 : 0.178, grp = new THREE.Group();
    for (let k = 0; k < n; k++) { const m = nitroBottleMesh(lb, item.heater); m.position.z = n === 2 ? (k - 0.5) * (D + 0.06) : 0; grp.add(m); }
    return grp;
  } else if (kind === 'suspension') {
    // zwei Federbeine, gleiche Bau-Funktion wie am Auto (strutMesh), Höhe wie im Radhaus
    const grp = new THREE.Group(), o = { air: item.air, adj: !!item.adj, stiff: item.stiff, spring: item.spring };
    for (const x of [-0.16, 0.16]) { const m = strutMesh(o, 0.42); m.position.x = x; grp.add(m); }
    return grp;
  } else if (kind === 'arms') {
    if (!item.camber && item.lock === 1) return null;
    if (item.race) raceAxle(g); else {
    for (let x = 3; x <= 20; x++) g.set(x, 4, 12, P.BLACK);                       // Querlenker
    for (const x of [3, 20]) { cylZ(g, x, 4, 1, 11, 13, P.CHROME); }               // Gelenke
    if (item.camber) for (let x = 5; x <= 18; x++) g.set(x, 8, 12, x % 2 ? P.CHROME : P.GOLD); // verstellbare Sturzstrebe (Gewinde)
    if (item.lock > 1) { for (let y = 3; y <= 10; y++) g.set(21, y, 12, P.RED); for (let z = 12; z <= 16; z++) g.set(21, 6, z, P.RED); } // Achsschenkel mit langem Lenkhebel
    if (item.wb) for (let z = 4; z <= 20; z++) g.set(12, 2, z, z % 2 ? P.CHROME : P.HOSE); // Zugstrebe (Radstand)
    }
  } else if (kind === 'exhaust') {
    const pipe = item.pipe || 'serie', serie = pipe === 'serie';
    // Rohre sind hohl: Ring aus Voxeln, offenes Ende innen mit Ruß in der Tiefe
    const ringX = (x, y, z, r, id) => fineDisc(g, 'x', x, x, y, z, r + 0.65, (d) => (d >= r - 0.1 ? id : 0));
    const crossZ = (x, y, z, id) => fineDisc(g, 'z', z, z, x, y, 1.3, () => id);
    // Endrohr: Körper, polierter Rand außen, Spannschelle innen, Ruß im Rohr
    // Außenradius R in Grob-Voxeln (1/16 m), gleiche Maße wie am Auto (carModel tipSet): Wand 1 Fein-Voxel
    const tip = (x, R, col, zA = 1, zB = 3, rim = P.CHROME) => fineDisc(g, 'z', zA, zB, x, 4, R, (d, a, fa) => {
      const k = fa - zA * 2;                                          // Lage ab der Öffnung
      if (d < R - 0.5) return k >= 4 ? P.SOOT : 0;                    // innen hohl, Ruß in der Tiefe
      return k === 0 ? rim : k === 4 ? P.STEEL : col(fa >> 1);
    });
    const bodyC = pipe === 'cannon' ? (z) => (z % 5 < 2 ? P.TI2 : P.TI1) : serie ? () => P.IRON : () => P.STEEL;
    if (pipe !== 'zoomies') {
      // Hauptrohr mit Schweißnähten, am Krümmer-Ende angelaufen (Gold → Bronze → Blau)
      for (let z = 5; z <= 20; z++) crossZ(12, 4, z, z === 6 || z === 15 ? P.WELD : !serie && z === 20 ? P.GOLD : !serie && z === 19 ? P.BRONZE : !serie && z === 18 ? P.TI1 : bodyC(z));
      // Flansch mit Loch und vier Schrauben
      // Flansch zum Krümmer: rund mit zwei Ohren und Stehbolzen, innen offen (statt der viereckigen Platte)
      fineDisc(g, 'z', 21, 21, 12, 4, 2.0, (d) => (d < 1.1 ? P.SOOT : P.IRON));
      for (const sx of [-1, 1]) { const ex = 25 + sx * 5; fb(g, ex - 1, 8, 42, ex, 9, 43, P.IRON); g.fset(ex - (sx < 0 ? 1 : 0), 9, 44, P.CHROME); }
      // Gummi-Aufhänger mit Haltestange
      for (const z of [5, 17]) { g.set(12, 6, z, P.RUBBER); g.set(12, 7, z, P.STEEL); }
    }
    if (pipe !== 'side' && pipe !== 'zoomies' && pipe !== 'stack') {
      // Topf: ovaler Mantel, Endkappen, Naht oben, Etikett auf beiden Seiten (Serie: rostig, ohne Etikett)
      const mantle = serie ? P.PAN : pipe === 'cannon' ? P.TI1 : P.STEEL, cap = serie ? P.IRON : pipe === 'cannon' ? P.TI2 : P.ALU;
      for (let z = 7; z <= 13; z++) for (let x = 9; x <= 15; x++) for (let y = 2; y <= 6; y++) if (Math.hypot((x - 12) / 3.4, (y - 4) / 2.4) <= 1) g.set(x, y, z, z === 7 || z === 13 ? cap : mantle);
      for (let z = 8; z <= 12; z++) g.set(12, 6, z, P.WELD);
      if (serie) for (const [x, y, z] of [[10, 5, 9], [14, 3, 11], [11, 2, 10], [13, 6, 8]]) g.set(x, y, z, P.IRON);
      else for (const x of [9, 15]) for (let y = 3; y <= 5; y++) for (let z = 9; z <= 11; z++) g.set(x, y, z, y === 4 && z === 10 ? P.RED : P.LABEL);
    }
    if (pipe === 'dual') { tip(9, 0.99, () => P.CHROME); tip(15, 0.99, () => P.CHROME); for (let x = 9; x <= 15; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'quad') { for (const x of [5, 9, 15, 19]) tip(x, 0.99, () => P.CHROME); for (let x = 5; x <= 19; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'center') { tip(10, 0.99, () => P.CHROME, 1, 3, P.ALU); tip(14, 0.99, () => P.CHROME, 1, 3, P.ALU); for (let x = 10; x <= 14; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'cannon') tip(12, 1.6, (z) => (z <= 1 ? P.GOLD : z <= 2 ? P.TI2 : P.TI1), 0, 3, P.GOLD);
    else if (pipe === 'side') {
      // Knick nach außen, Ende schräg nach außen/hinten, offen (normaler Stahl)
      for (let x = 12; x <= 17; x++) crossZ(x, 4, 4, P.STEEL); crossZ(12, 4, 5, P.WELD);
      for (let x = 18; x <= 20; x++) ringX(x, 4, 21 - x, 1, P.STEEL); g.set(18, 4, 3, P.SOOT);
    } else if (pipe === 'stack') {
      // Zwei Rohre steigen schräg nach oben, oben offen und blau angelaufen
      for (let x = 9; x <= 15; x++) crossZ(x, 4, 4, P.STEEL);
      // dünne Rohre wie am Auto: 3 × 3 Voxel in 48/m (Ø 6 cm), senkrecht, Länge je Anlage, oben offen mit Ruß
      if (item.stackFlat) for (const cx of [28, 46]) for (let z = 0; z <= 14; z++) { // waagerecht nach hinten (–z), hinten offen
        for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if ((a || c) && !(a && c)) tset(cx + a, 12 + c, z, P.CHROME);
        tset(cx, 12, z, z < 3 ? 0 : P.SOOT);
      }
      const F = item.stackFlat ? -1 : Math.round((0.45 + (item.stackH ?? 0.3)) * 48);
      const lean = Math.round(0.24 * Math.min(1.3, F / 48 / 0.95) * 48);   // schräg nach hinten wie am Auto
      for (const cx of [28, 46]) for (let f = 0; f <= F; f++) { const y = 12 + f, cz = 13 - Math.round(f / F * lean);
        for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if ((a || c) && !(a && c)) tset(cx + a, y, cz + c, P.CHROME);
        tset(cx, y, cz, f > F - 4 ? 0 : P.SOOT);
        if (f === 5) for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if ((Math.abs(a) === 2 || Math.abs(c) === 2) && Math.hypot(a, c) < 2.6) tset(cx + a, y, cz + c, P.STEEL); // Schelle
      }
    } else if (pipe === 'zoomies') {
      // Zylinderkopf-Flansch mit Schrauben, vier dünne Stahlrohre (3 feine Voxel): senkrecht hoch, Knick nach hinten, offen mit Ruß
      for (let z = 4; z <= 17; z++) for (let x = 6; x <= 8; x++) g.set(x, 1, z, P.IRON);
      for (let z = 4; z <= 17; z += 3) g.set(7, 2, z, P.CHROME);
      for (let i = 0; i < 4; i++) {   // wie am Auto: 3 × 3 Voxel in 32/m, 26 cm senkrecht, Knick, 10 cm nach außen (+x)
        const cz = (6 + i * 3) * 2 + 1, cx = 15, top = 4 + 8;
        for (let y = 4; y <= top + 1; y++) { for (let q = -1; q <= 1; q++) for (let c = -1; c <= 1; c++) if ((q || c) && !(q && c)) g.fset(cx + q, y, cz + c, P.CHROME); g.fset(cx, y, cz, P.CHROME); }
        for (let q = -1; q <= 1; q++) for (let c = -1; c <= 1; c++) if (!(q && c)) g.fset(cx + q, top + 2, cz + c, P.CHROME); // Bogen oben zu
        for (let k = 1; k <= 3; k++) { const x = cx + 1 + k; for (let q = -1; q <= 1; q++) for (let c = -1; c <= 1; c++) if ((q || c) && !(q && c)) g.fset(x, top + q, cz + c, P.CHROME); g.fset(x, top, cz, k >= 2 ? 0 : P.SOOT); }
      }
    } else tip(12, 1.28, () => P.STEEL, 1, 3, P.STEEL);
  } else if (kind === 'gearbox') {
    // gleiche Bau-Funktion wie unter dem Auto (gearboxMesh), hier ganz mit Schaltknauf
    return gearboxMesh(0.62, { n: item.n, lsd: item.lsd });
  } else return null;
  const grp = geometriesToGroup(g.f.mesh(pal, H, [-12 * VS, 0, -12 * VS]), { receiveShadow: false });
  if (tg.d.some((v) => v)) grp.add(geometriesToGroup(tg.mesh(pal, 1 / 48, [-12 * VS, 0, -12 * VS]), { receiveShadow: false }));
  return grp;
}
