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
function roots(g, cx, y, z0, len, kind = 'r671', belt = true) {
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
  fb(g, cxF - hS - 1, yS, zs0 - 1, cxF + hS, yS, zs1, P.ALU);                                   // Fußflansch
  for (let z = zs0; z <= zs1; z++) {
    const h = Math.round(hB + (hF - hB) * (z - zs0) / Ls);
    for (let yy = yS; yy <= yS + h; yy++) for (let x = cxF - hS; x <= cxF + hS - 1; x++) {
      const side = x === cxF - hS || x === cxF + hS - 1, roof = yy === yS + h, back = z === zs0, front = z === zs1;
      let id = 0;
      if (side || roof || back) id = front ? P.CHROME : shell;
      else if (front) id = yy <= yS + 2 ? P.CHROME : 0;                                         // Unterlippe, darüber offen
      else if (yy === yS) id = P.SOOT;                                                          // tief unten: Zugang zum Lader
      else if (big && Math.abs((yy - yS - 3) - (z - (zs0 + zs1) / 2) * 0.7) < 0.5 && x !== cxF - 1 && x !== cxF) id = P.ALU; // zwei schräge Drosselklappen
      if (id) g.fset(x, yy, z, id);
    }
  }
}
// Schraubenlader fein: schwarzes Gehäuse mit Längsrippen, Schriftzug, vorn Riemenscheibe, hinten Drosselklappe mit offener Bohrung
function screw(g, cx, y, z0, len) {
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
  fcyl(g, 'z', za - 4, za - 1, cxF, ya + 3, 2.6, (d, a, k) => (d >= 1.6 ? (k === za - 4 ? P.CHROME : P.ALU) : k === za - 1 ? (Math.abs(Math.cos(a)) * d < 0.6 ? P.STEEL : P.SOOT) : -1));
}
// Zentrifugal-Lader vorn am Motor (Achse längs): Schneckengehäuse, vorn offener Ansaugmund mit Verdichterrad in der Tiefe,
// Getriebe, Riemenscheibe, Druckrohr aus Alu mit schwarzen Gummimuffen
function centri(g, x, y, z) {
  fineDisc(g, 'z', z, z + 1, x, y, 3.7, (d, ang) => { const a = (ang + Math.PI * 2) % (Math.PI * 2); return d <= 2.2 || (d <= 2.6 + a / 6 && a > 0.4) ? P.COMP : 0; });
  fineDisc(g, 'z', z + 1, z + 1, x, y, 1.3, (d, a, fa) => (fa === 2 * (z + 1) + 1 ? (d < 0.35 ? P.CHROME : Math.cos(6 * (a + d)) > 0 ? P.ALU : P.SOOT) : 0));
  fineDisc(g, 'z', z + 2, z + 3, x, y, 2.1, (d, a, fa) => (d >= 1.45 ? (fa === 2 * (z + 3) + 1 ? P.CHROME : P.COMP) : -1)); // Ansaugmund: Rohr, innen hohl
  cylZ(g, x, y, 1, z - 2, z - 1, P.ALU);           // Getriebegehäuse
  cylZ(g, x, y, 1, z - 3, z - 3, P.PULLEY);        // Riemenscheibe hinten am Getriebe
  for (let yy = y - 4; yy <= y - 1; yy++) g.set(x, yy, z - 3, P.BELT);
  const px = 2 * x + 5, py = 2 * y + 7, pz = 2 * z + 1;
  ftube(g, [[px, 2 * y + 4, pz], [px, py, pz], [px, py, pz - 12]], 1.2, (i, t) => ((i === 0 && t < 0.2) || (i === 1 && t > 0.85) ? P.RUBBER : P.ALU));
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
  const n = eng.layout === 'I6' ? 6 : 4, L = n * 2 + 3, cx = 6;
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
  const classic = eng.id === 'ford289';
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

// Wankelmotor (13B-REW): Scheiben-Stapel aus Gehäusen (Alu) und Zwischenplatten (Guss) mit Zugankern, großer
// Ansaugkrümmer oben mit Kanälen je Scheibe, Exzenterwellen-Scheibe vorn, Register-Biturbo.
function rotary(g, eng, o) {
  const cx = 6, z0 = 3, z1 = z0 + 7, C = 2 * cx + 1, Z0 = 2 * z0, Z1 = 2 * z1 + 1;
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
  if (L === 'B6' || (eng.col.aircleaner && kind === 'box')) return;
  if (kind === 'itb') {
    // Ansaugtrompeten: je Zylinder ein Chrom-Trichter, echt hohl (Wand 1 Voxel), oben ausgestellt mit Rand,
    // unten im Schacht die dunkle Drosselklappe; darunter die Alu-Drosselkörper-Leiste mit Gestänge
    const n = L === 'I6' ? 6 : L === 'V12' ? 12 : L === 'V10' ? 10 : L === 'V8' ? 8 : L === 'V6' ? 6 : L === 'ROT' ? 2 : 4;
    const rows = L === 'V8' || L === 'V6' ? [info.cx - 1, info.cx + 1] : [ix + 1];
    const per = Math.ceil(n / rows.length), y0 = (top - 2) * 2, y1 = (top + 1) * 2 + 1;
    for (const xr of rows) {
      const cxF = xr * 2 + 1, zA = (info.z0 + 2) * 2, zB = (info.z0 + 2 + (per - 1) * 2) * 2 + 2;
      fb(g, cxF - 2, y0 - 2, zA - 1, cxF + 1, y0 - 1, zB, P.ALU);                              // Drosselkörper-Leiste
      for (let z = zA - 1; z <= zB; z++) g.fset(cxF + 2, y0 - 1, z, P.STEEL);                    // Gestänge
      for (let i = 0; i < per; i++) {
        const czF = (info.z0 + 2 + i * 2) * 2 + 1;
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
      // Kaltluft: poliertes Alu-Rohr mit schwarzen Silikonmuffen, im Bogen nach vorn unten, Pilzfilter ganz vorn
      const zE = Math.min(23, info.z1 + 6) * 2 + 1, px = (ix - 2) * 2 + 1, py = (top - 2) * 2 + 1;
      ftube(g, [[ix * 2 - 1, py, fz * 2 + 1], [px, py, fz * 2 + 3], [px, py - 2, zE - 9]], 1.5, (i, t) => ((i === 0 && t < 0.35) || (i === 1 && t > 0.85) ? P.RUBBER : P.ALU));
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
export function prepareEngine(id, { stage = 0, turboKind = null, compKind = null, intake = null } = {}) {
  const eng = { ...ENGINES[id], id };
  const g = new FG(24, 20, 26);
  g.flat = true;
  const ik = intake || (stage >= 1 ? 'cone' : 'box');
  const o = { stage, id, intake: ik, noStockTurbo: !!turboKind };
  const L = eng.layout;
  const info = L === 'V8' || L === 'V6' || L === 'V10' || L === 'V12' ? vee(g, eng, o) : L === 'B6' ? boxer(g, eng, o) : L === 'ROT' ? rotary(g, eng, o) : inline(g, eng, o);
  intakeParts(g, eng, info, ik);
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
  if (compKind === 'r471' || compKind === 'r671' || compKind === 'r871') roots(g, info.cx, info.top, info.z0 + 1, compKind === 'r471' ? Math.max(5, len - 3) : compKind === 'r671' ? len : len + 1, compKind);
  else if (compKind === 'screw') screw(g, info.cx, info.top, info.z0 + 1, len);
  g.poke = 0;
  if (compKind === 'centri') centri(g, info.exX - 1, 4, info.z1 - 2); // vorn seitlich unten am Block (wie echte Kits), nicht vor dem Kühler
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
        fn((x + 0.5) * H + offX, (y + 0.5) * H, (z + 0.5) * H + offZ, g.mask[k], k);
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
function nosBottle(g, cx, cy, cz, lb, heater) {
  const R = lb <= 5 ? 1.05 : 1.42, len = lb <= 5 ? 7 : lb <= 10 ? 8 : 11; // 13/18 cm Ø, 42/53/68 cm lang
  const x0 = cx - Math.floor(len / 2);
  for (let i = 0; i < len; i++) {
    const end = i === 0 || i === len - 1;
    discX(g, x0 + i, cy, cz, end ? R - 0.5 : R, P.NOS);
    const mid = Math.floor(len / 2);
    if (i === mid - 1 || i === mid) discX(g, x0 + i, cy, cz, R, P.LABEL);              // weißes Etikett, 2 Lagen breit
    if (i === mid + 1) discX(g, x0 + i, cy, cz, R, P.RED);                             // roter Streifen daneben
    if (heater && (i === 2 || i === 3)) discX(g, x0 + i, cy, cz, R + 0.3, P.BLACK);   // Heizmanschette
    if (i === 1 || i === len - 2) discX(g, x0 + i, cy, cz, R + 0.35, P.BLACK);       // Halteschellen
  }
  const Ri = Math.round(R), xe = x0 + len;
  if (heater) { g.set(x0 + 2, cy + Ri + 1, cz, P.RED); for (let y = 0; y <= cy; y++) g.set(x0 + 3, y, cz - Ri - 1, P.BLACK); } // Kontroll-LED + Kabel
  g.set(xe, cy, cz, P.STEEL);                                                         // Flaschenhals
  g.set(xe + 1, cy, cz, P.CHROME); g.set(xe + 1, cy + 1, cz, P.CHROME);               // Ventilkörper
  for (const [dx, dz] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) g.set(xe + 1 + dx, cy + 2, cz + dz, P.RED); // Handrad oben
  g.set(xe + 1, cy, cz + 1, P.LABEL); g.set(xe + 1, cy, cz + 2, P.BLACK);             // Manometer (weißes Ziffernblatt, schwarzer Rand)
  g.set(xe + 2, cy, cz, P.ANOD);                                                      // blauer Anschluss
  for (let y = cy; y >= 1; y--) g.set(xe + 3, y, cz, y % 2 ? P.STEEL : P.CHROME);    // Stahlflex-Leitung nach unten
  for (const i of [1, len - 2]) { for (let y = 0; y < cy - Math.ceil(R); y++) g.set(x0 + i, y, cz, P.BLACK); g.set(x0 + i, 0, cz + 1, P.CHROME); g.set(x0 + i, 0, cz - 1, P.CHROME); } // Halter + Schrauben
}

// Einzelteile für den Ausstellungsständer im Laden
export function buildPartModel(kind, item, st) {
  if (kind === 'engine') return buildEngineModel(item.swap || st.engineId, { stage: item.stage || 0, intake: st.intake }).group;
  const g = new FG(24, 18, 24);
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
    const [lb, n] = item.bottles[0];
    for (let k = 0; k < n; k++) nosBottle(g, 12, 3, n === 2 ? 8 + k * 6 : 11, lb, item.heater);
    if (item.purge) for (let x = 4; x <= 9; x++) g.set(x, 1, 18, P.CHROME);
  } else if (kind === 'suspension') {
    // Federbein: Dämpfer + Feder in Teilefarbe bzw. Luftbalg
    pal = palette(ENGINES.jz2.col, { spring: item.spring ?? 0x6e7378 });
    for (const cx of [7, 17]) {
      // Dämpferkörper: Serie schwarz, Gewinde mit Gewindehülse (Alu/Stahl gestreift) und farbigem Körper
      const dBody = item.adj ? P.ANOD : P.DAMPER; // blau eloxiert, hebt sich von jeder Federfarbe ab
      cylY(g, cx, 12, 1, 1, 13, dBody);
      if (item.adj) for (let y = 2; y <= 7; y++) cylY(g, cx, 12, 1, y, y, y % 2 ? P.ALU : P.STEEL);
      g.set(cx, 0, 12, P.CHROME); g.set(cx, 0, 11, P.CHROME); g.set(cx, 0, 13, P.CHROME); // Auge unten mit Bolzen
      if (item.air) { cylY(g, cx, 12, 2, 1, 6, P.CHROME); for (let y = 7; y <= 13; y++) cylY(g, cx, 12, y % 3 === 0 ? 2 : 3, y, y, P.BAG); g.set(cx + 3, 13, 12, P.ANOD); g.set(cx + 4, 13, 12, P.BLACK); } // Luftanschluss
      else for (let y = 4; y <= 13; y++) if (y % 2) cylY(g, cx, 12, 2, y, y, P.SPRING);
      if (!item.air) cylY(g, cx, 12, 2, 3, 3, item.adj ? P.RED : P.STEEL);                   // unterer Federteller
      g.set(cx, 14, 12, P.RUBBER);                                                           // Anschlagpuffer
      cylY(g, cx, 12, 3, 14, 14, item.stiff ? P.GOLD : P.STEEL);                            // Domlager (Gewinde: Stellrad)
      for (const [a, b] of [[2, 0], [-1, 2], [-1, -2]]) g.set(cx + a, 15, 12 + b, P.CHROME); // drei Stehbolzen
      if (item.stiff) g.set(cx, 15, 12, P.RED);                                               // Härte-Stellrad oben
    }
  } else if (kind === 'arms') {
    if (!item.camber && item.lock === 1) return null;
    for (let x = 3; x <= 20; x++) g.set(x, 4, 12, P.BLACK);                       // Querlenker
    for (const x of [3, 20]) { cylZ(g, x, 4, 1, 11, 13, P.CHROME); }               // Gelenke
    if (item.camber) for (let x = 5; x <= 18; x++) g.set(x, 8, 12, x % 2 ? P.CHROME : P.GOLD); // verstellbare Sturzstrebe (Gewinde)
    if (item.lock > 1) { for (let y = 3; y <= 10; y++) g.set(21, y, 12, P.RED); for (let z = 12; z <= 16; z++) g.set(21, 6, z, P.RED); } // Achsschenkel mit langem Lenkhebel
    if (item.wb) for (let z = 4; z <= 20; z++) g.set(12, 2, z, z % 2 ? P.CHROME : P.HOSE); // Zugstrebe (Radstand)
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
    if (pipe === 'dual') { tip(9, 1.52, () => P.CHROME); tip(15, 1.52, () => P.CHROME); for (let x = 9; x <= 15; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'quad') { for (const x of [5, 9, 15, 19]) tip(x, 1.36, () => P.CHROME); for (let x = 5; x <= 19; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'center') { tip(10, 1.44, () => P.CHROME, 1, 3, P.ALU); tip(14, 1.44, () => P.CHROME, 1, 3, P.ALU); for (let x = 10; x <= 14; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'cannon') tip(12, 1.92, (z) => (z <= 1 ? P.GOLD : z <= 2 ? P.TI2 : P.TI1), 0, 4, P.GOLD);
    else if (pipe === 'side') {
      // Knick nach außen, offenes Rohr seitlich, Ende blau angelaufen
      for (let x = 12; x <= 17; x++) crossZ(x, 4, 4, P.STEEL); crossZ(12, 4, 5, P.WELD);
      for (let x = 18; x <= 20; x++) ringX(x, 4, 4, 1, x === 20 ? P.TI1 : x === 19 ? P.TI2 : P.STEEL); g.set(18, 4, 4, P.SOOT);
    } else if (pipe === 'stack') {
      // Zwei Rohre steigen schräg nach oben, oben offen und blau angelaufen
      for (let x = 9; x <= 15; x++) crossZ(x, 4, 4, P.STEEL);
      for (const x of [9, 15]) for (let k = 0; k <= 12; k++) {
        const y = 4 + k, z = 4 - Math.floor(k / 3), top = k >= 11, col = k >= 10 ? P.TI1 : k >= 8 ? P.TI2 : P.CHROME;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (top || Math.abs(a) + Math.abs(b) < 2) g.set(x + a, y, z + b, col);
        g.set(x, y, z, top ? (k === 11 ? P.SOOT : 0) : col);
      }
    } else if (pipe === 'zoomies') {
      // Zylinderkopf-Flansch mit Schrauben, vier kurze Rohre schräg nach oben, offen mit Ruß
      for (let z = 4; z <= 17; z++) for (let x = 6; x <= 8; x++) g.set(x, 1, z, P.IRON);
      for (let z = 4; z <= 17; z += 3) g.set(7, 2, z, P.CHROME);
      for (let i = 0; i < 4; i++) for (let k = 0; k <= 6; k++) {
        const z = 6 + i * 3, col = k <= 1 ? P.GOLD : k <= 3 ? P.BRONZE : P.TI1;
        if (k < 6) { g.set(8 + k, 2 + k, z, col); g.set(8 + k, 3 + k, z, col); g.set(8 + k, 2 + k, z - 1, col); g.set(8 + k, 2 + k, z + 1, col); }
        else { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(8 + k, 2 + k + a, z + b, P.TI1); g.set(8 + k, 2 + k, z, P.SOOT); }
      }
    } else tip(12, 1.28, () => P.STEEL, 1, 3, P.STEEL);
  } else if (kind === 'gearbox') {
    for (let z = 4; z <= 18; z++) for (let x = 8; x <= 16; x++) for (let y = 2; y <= 9; y++) {
      const r = z < 8 ? 4.5 : 3.2;
      if (Math.hypot(x - 12, y - 5.5) <= r) g.set(x, y, z, (z % 4 === 0) ? P.ALT : P.GBOX);
    }
    // Schraubenkranz an der Kupplungsglocke, Ablassschraube, Schaltmanschette + Knauf
    for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; g.set(Math.round(12 + Math.cos(t) * 4.6), Math.round(5.5 + Math.sin(t) * 4.6), 3, P.CHROME); }
    g.set(12, 1, 12, P.GOLD);
    for (let x = 11; x <= 13; x++) for (let z = 13; z <= 15; z++) g.set(x, 10, z, P.RUBBER);
    for (let y = 11; y <= 14; y++) g.set(12, y, 14, P.CHROME);
    if (item.n === 6) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(12 + a, 15, 14 + b, P.FILTER); g.set(12, 16, 14, P.FILTER); } // sequenziell: roter Kugelknauf
    else { g.set(12, 15, 14, P.BLACK); g.set(12, 16, 14, P.LABEL); }                                  // schwarzer Knauf mit Schaltschema
    if (item.lsd) for (let z = 19; z <= 21; z++) cylZ(g, 12, 5, 2, z, z, item.lsd > 1 ? P.RED : P.ALT); // Sperrdifferenzial
  } else return null;
  return geometriesToGroup(g.f.mesh(pal, H, [-12 * VS, 0, -12 * VS]), { receiveShadow: false });
}
