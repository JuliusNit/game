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
  // Druckrohr tangential nach oben, Silikonschlauch blau
  const top = y + Math.ceil(rC) + 1;
  for (let yy = y + 1; yy <= top + 1; yy++) g.set(X(c0), yy, z - Math.ceil(rC) + 1, yy > top - 1 ? P.HOSE : P.COMP);
  // Downpipe aus der Turbinenmitte nach außen/unten
  for (let k = 1; k <= 2; k++) g.set(X(-k), y, z, P.STEEL);
  for (let k = 1; k <= 2; k++) g.set(X(-2), y - k, z, P.STEEL);
  if (opt.bov) { g.set(X(c0), top + 2, z - Math.ceil(rC) + 2, P.CHROME); g.set(X(c0), top + 3, z - Math.ceil(rC) + 2, P.CHROME); }
  if (opt.wg) { for (let k = 0; k <= 2; k++) g.set(X(-1), y + Math.ceil(rT) + k, z + 1, k === 2 ? P.GOLD : P.STEEL); g.set(X(-1), y + Math.ceil(rT) + 3, z + 1, P.CHROME); }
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

// Roots-Lader: Gehäuse mit Rippen, Riemenscheibe vorn; Hutze je Größe (4-71 klein … 8-71 mit Vergasern)
function roots(g, cx, y, z0, len, kind = 'r671') {
  const hw = kind === 'r871' ? 4 : 3;
  for (let z = z0; z < z0 + len; z++) for (let x = cx - hw; x <= cx + hw; x++) for (let yy = y; yy <= y + 3; yy++) g.set(x, yy, z, P.CHROME);
  for (let z = z0 + 1; z < z0 + len - 1; z += 2) for (let x = cx - hw; x <= cx + hw; x++) g.set(x, y + 3, z, P.STEEL); // Rippen
  cylZ(g, cx, y + 2, 2, z0 + len, z0 + len, P.PULLEY);
  for (let yy = y - 4; yy <= y + 2; yy++) g.set(cx, yy, z0 + len + 1, P.BELT);
  const zm = z0 + Math.floor(len / 2);
  if (kind === 'r871') {
    for (const dz of [-2, 2]) { for (let yy = y + 4; yy <= y + 5; yy++) for (let x = cx - 1; x <= cx + 1; x++) for (let z = zm + dz - 1; z <= zm + dz + 1; z++) g.set(x, yy, z, P.CARB); }
    for (let x = cx - hw; x <= cx + hw; x++) for (let yy = y + 6; yy <= y + 9; yy++) for (let z = zm - 3; z <= zm + 3; z++) {
      const front = z === zm + 3 && Math.abs(x - cx) < hw && yy > y + 6 && yy < y + 9;
      g.set(x, yy, z, front ? ((x + yy) % 2 ? P.BLACK : P.CHROME) : P.CHROME);
    }
  } else {
    const h = kind === 'r471' ? 2 : 4, w = kind === 'r471' ? 1 : 2;
    for (let x = cx - w; x <= cx + w; x++) for (let z = zm - 2; z <= zm + 2; z++) { const ht = y + 3 + Math.round(h * (0.55 + 0.45 * (z - zm + 2) / 4)); for (let yy = y + 4; yy <= ht; yy++) {
      const open = z === zm + 2 && Math.abs(x - cx) < w && yy > y + 4 && yy < ht;
      g.set(x, yy, z, open ? (kind === 'r671' && yy % 2 ? P.CHROME : P.RUBBER) : yy === ht ? P.CHROME : P.BLACK);
    } }
  }
}
// Schraubenlader: flacher, langer Kasten auf dem Motor mit Riemenscheiben-Nase vorn
function screw(g, cx, y, z0, len) {
  for (let z = z0; z < z0 + len; z++) for (let x = cx - 3; x <= cx + 3; x++) for (let yy = y; yy <= y + 2; yy++) {
    if (yy === y + 2 && Math.abs(x - cx) === 3) continue;
    g.set(x, yy, z, yy === y + 2 && (z - z0) % 3 === 1 ? P.ALU : P.BLACK);
  }
  for (let z = z0 + 2; z <= z0 + 5; z++) g.set(cx, y + 3, z, P.TEXT);
  for (let z = z0 + len; z <= z0 + len + 1; z++) g.set(cx, y + 1, z, P.ALU);
  cylZ(g, cx, y + 1, 1, z0 + len + 2, z0 + len + 2, P.PULLEY);
}
// Zentrifugal-Lader vorn am Motor (Achse längs), Riemen, Druckrohr nach oben
function centri(g, x, y, z) {
  // Schneckengehäuse fein (Spirale), vorn der Ansaugmund mit Verdichterrad
  fineDisc(g, 'z', z, z + 1, x, y, 3.7, (d, ang) => { const a = (ang + Math.PI * 2) % (Math.PI * 2); return d <= 2.2 || (d <= 2.6 + a / 6 && a > 0.4) ? P.COMP : 0; });
  fineDisc(g, 'z', z + 1, z + 1, x, y, 1.3, (d, a, fa) => (fa === 2 * (z + 1) + 1 ? (d < 0.35 ? P.CHROME : Math.cos(6 * (a + d)) > 0 ? P.ALU : P.SOOT) : 0));
  cylZ(g, x, y, 1, z - 2, z - 1, P.ALU);           // Getriebegehäuse
  cylZ(g, x, y, 1, z - 3, z - 3, P.PULLEY);        // Riemenscheibe hinten am Getriebe
  for (let yy = y - 4; yy <= y - 1; yy++) g.set(x, yy, z - 3, P.BELT);
  for (let yy = y + 3; yy <= y + 5; yy++) g.set(x + 2, yy, z, P.HOSE);
  for (let zz = z - 6; zz <= z; zz++) g.set(x + 2, y + 5, zz, P.HOSE);
}

// Reihenmotor (n Zylinder) längs: z = Kurbelwelle (vorne = +z), x quer, y hoch
function inline(g, eng, o) {
  const n = eng.layout === 'I6' ? 6 : 4, L = n * 2 + 3, W = 7, cx = 6;
  const z0 = 3, z1 = z0 + L - 1;
  const c = eng.col;
  // Ölwanne, Block, Kopf
  for (let z = z0 + 1; z <= z1 - 1; z++) for (let x = cx - 2; x <= cx + 2; x++) for (let y = 0; y <= 1; y++) g.set(x, y, z, P.PAN);
  for (let z = z0; z <= z1; z++) for (let x = cx - 3; x <= cx + 3; x++) for (let y = 2; y <= 5; y++) g.set(x, y, z, P.BLOCK);
  for (let z = z0; z <= z1; z++) for (let x = cx - 3; x <= cx + 3; x++) g.set(x, 6, z, P.BLOCK);
  // Ventildeckel: DOHC = zwei Deckel mit Zündkerzen-Kanal, OHV/SOHC = einer
  const dohc = !eng.tall && !['m102', 'm30'].includes(o.id);
  for (let z = z0; z <= z1; z++) for (let x = cx - 3; x <= cx + 3; x++) for (let y = 7; y <= 8; y++) {
    let id = P.COVER;
    if (dohc && x === cx && y === 8) id = P.COVER2;
    if (y === 8 && (x === cx - 3 || x === cx + 3)) continue;
    g.set(x, y, z, id);
  }
  // Deckelschrauben (fein) an beiden Rändern
  for (let z = z0 + 1; z <= z1 - 1; z += 2) for (const x of [cx - 3, cx + 3]) g.fset(x * 2 + (x < cx ? 1 : 0), 15, z * 2 + 1, P.CHROME);
  // Schriftzug/Akzent auf dem Deckel
  for (let z = z0 + 2; z <= z0 + 2 + Math.min(5, L - 5); z++) g.set(dohc ? cx - 2 : cx - 1, 9, z, P.TEXT);
  if (dohc) for (let i = 0; i < n; i++) g.set(cx, 9, z0 + 2 + i * 2, P.COVER2); // Zündspulen
  if (!dohc) for (let z = z0 + 1; z <= z1 - 1; z += 2) g.set(cx, 9, z, P.COVER); // Rippen
  // Ansaugseite (links, -x): Sammler + Kanäle bzw. Einzeldrosseln (RB26)
  for (let i = 0; i < n; i++) { const zz = z0 + 2 + i * 2; for (let y = 5; y <= 7; y++) g.set(cx - 4, y, zz, P.INTAKE); if (eng.itb) { g.set(cx - 5, 7, zz, P.CHROME); g.set(cx - 5, 8, zz, P.COMP); } }
  for (let z = z0 + 1; z <= z1 - 1; z++) for (let y = 6; y <= 8; y++) for (let x = cx - 7; x <= cx - 5; x++) if (!eng.itb || y === 6) g.set(x, y, z, P.INTAKE);
  if (!eng.itb) for (let z = z0 + 2; z <= z1 - 2; z += 3) g.set(cx - 6, 9, z, P.TEXT === 0 ? P.INTAKE : P.INTAKE);
  // Abgasseite (rechts, +x): Krümmer (Gusseisen) bzw. Edelstahl-Fächer (Stage 2)
  const hdr = o.stage >= 2 ? P.STEEL : P.IRON;
  for (let i = 0; i < n; i++) { const zz = z0 + 2 + i * 2; g.set(cx + 4, 5, zz, hdr); g.set(cx + 5, 4, zz, hdr); g.set(cx + 5, 3, zz, hdr); }
  for (let z = z0 + 1; z <= z1 - 1; z++) g.set(cx + 5, 2, z, hdr);
  // Riementrieb vorne: Steuerdeckel, Riemenscheiben, Lichtmaschine
  for (let x = cx - 3; x <= cx + 3; x++) for (let y = 2; y <= 8; y++) g.set(x, y, z1 + 1, P.COVER2 === P.COVER ? P.BLOCK : P.BLOCK);
  cylZ(g, cx, 3, 2, z1 + 2, z1 + 2, P.PULLEY); g.set(cx, 3, z1 + 3, P.BELT);
  cylZ(g, cx + 4, 7, 1, z1 - 1, z1 + 1, P.ALT); g.set(cx + 4, 7, z1 + 2, P.PULLEY);
  for (let y = 4; y <= 6; y++) g.set(cx + 2, y, z1 + 2, P.BELT);
  // Serien-Turbos
  const t = eng.turbos;
  if (t >= 1 && !o.noStockTurbo) { turboL(g, cx + 5, 6, z0 + 1, false); if (t >= 2) turboL(g, cx + 5, 6, z0 + 8, false); } // Serien-Turbo(s) hinten am Krümmer, längs
  return { cx, z0, z1, top: 9, intakeX: cx - 6, exX: cx + 6 };
}

// V-Motor (V6/V8/V10/V12): zwei Zylinderbänke, Ansaugspinne in der Mitte
function vee(g, eng, o) {
  const n = { V6: 3, V8: 4, V10: 5, V12: 6 }[eng.layout] || 3, L = n * 2 + 4, cx = 7;
  const z0 = 3, z1 = z0 + L - 1;
  for (let z = z0 + 1; z <= z1 - 1; z++) for (let x = cx - 2; x <= cx + 2; x++) for (let y = 0; y <= 1; y++) g.set(x, y, z, P.PAN);
  for (let z = z0; z <= z1; z++) for (let y = 2; y <= 5; y++) { const w = 2 + (y - 2); for (let x = cx - w - 1; x <= cx + w + 1; x++) g.set(x, y, z, P.BLOCK); }
  // Bänke + Ventildeckel schräg außen
  for (const s of [-1, 1]) for (let z = z0; z <= z1; z++) {
    for (let k = 0; k < 3; k++) { g.set(cx + s * (4 + k), 6, z, P.BLOCK); g.set(cx + s * (4 + k), 7, z, P.COVER); g.set(cx + s * (5 + k), 8, z, k < 2 ? P.COVER : 0); }
    if ((z - z0) % 3 === 1) g.set(cx + s * 6, 9, z, eng.id === 'ls3' ? P.COVER2 : P.COVER);
  }
  for (const s of [-1, 1]) for (let z = z0 + 2; z <= z0 + 4; z++) g.set(cx + s * 5, 9, z, P.TEXT);
  // Ansaugbrücke
  for (let z = z0 + 1; z <= z1 - 1; z++) for (let x = cx - 2; x <= cx + 2; x++) for (let y = 6; y <= 8; y++) g.set(x, y, z, P.INTAKE);
  // Luftfilter: Chrom-Teller (Vergaser-V8) oder Drosselklappe vorne
  if (eng.col.aircleaner && o.intake === 'box') { cylY(g, cx, z0 + Math.floor(L / 2), 4, 9, 10, P.CHROME); cylY(g, cx, z0 + Math.floor(L / 2), 1, 11, 11, P.CHROME); }
  else for (let x = cx - 1; x <= cx + 1; x++) for (let y = 7; y <= 9; y++) g.set(x, y, z1 + 1, P.COMP);
  if (eng.layout === 'V6') for (let z = z0 + 1; z <= z1 - 1; z++) for (let x = cx - 2; x <= cx + 2; x++) g.set(x, 9, z, (z - z0) % 4 === 1 && Math.abs(x - cx) < 2 ? P.TEXT : P.INTAKE);
  // Krümmer unten außen
  const hdr = o.stage >= 2 ? P.STEEL : P.IRON;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const zz = z0 + 2 + i * 2; g.set(cx + s * 7, 5, zz, hdr); g.set(cx + s * 7, 4, zz, hdr); }
  // Riementrieb
  for (let x = cx - 4; x <= cx + 4; x++) for (let y = 2; y <= 6; y++) g.set(x, y, z1 + 1, P.BLOCK);
  cylZ(g, cx, 3, 2, z1 + 2, z1 + 2, P.PULLEY); cylZ(g, cx, 7, 1, z1 + 2, z1 + 2, P.PULLEY);
  cylZ(g, cx + 5, 7, 1, z1 - 1, z1 + 1, P.ALT);
  for (let y = 4; y <= 6; y++) g.set(cx, y, z1 + 3, P.BELT);
  return { cx, z0, z1, top: 10, intakeX: cx, exX: cx + 8 };
}

// Boxer-Sechszylinder (Porsche 964): flach, breit, Gebläse oben vorne
function boxer(g, eng, o) {
  const cx = 8, z0 = 3, z1 = z0 + 9;
  for (let z = z0; z <= z1; z++) for (let x = cx - 2; x <= cx + 2; x++) for (let y = 0; y <= 4; y++) g.set(x, y, z, P.BLOCK);
  for (const s of [-1, 1]) for (let z = z0; z <= z1; z++) {
    for (let k = 3; k <= 6; k++) for (let y = 1; y <= 4; y++) g.set(cx + s * k, y, z, (z - z0) % 3 === 0 ? P.BLOCK : P.COMP); // Zylinder mit Kühlrippen
    for (let y = 1; y <= 4; y++) g.set(cx + s * 7, y, z, P.COVER);
  }
  for (const s of [-1, 1]) for (let z = z0 + 1; z <= z1 - 1; z += 3) for (let k = 2; k <= 5; k++) g.set(cx + s * k, 5, z, P.INTAKE); // Ansaugrohre
  for (let z = z0 + 1; z <= z1 - 1; z++) for (let x = cx - 1; x <= cx + 1; x++) for (let y = 5; y <= 7; y++) g.set(x, y, z, P.INTAKE);
  // Gebläsegehäuse (stehendes Rad) vorne
  for (let x = cx - 4; x <= cx + 4; x++) for (let y = 4; y <= 10; y++) for (let z = z1 - 1; z <= z1 + 1; z++) {
    const d = Math.hypot(x - cx, y - 7);
    if (d <= 4) g.set(x, y, z, z === z1 + 1 && d < 2.6 ? P.FAN : P.COVER);
  }
  g.set(cx, 7, z1 + 2, P.PULLEY); g.set(cx, 6, z1 + 2, P.BELT); g.set(cx, 5, z1 + 2, P.BELT);
  for (let z = z0 + 2; z <= z0 + 4; z++) g.set(cx, 8, z, P.TEXT);
  // Krümmer + Wärmetauscher unten
  const hdr = o.stage >= 2 ? P.STEEL : P.IRON;
  for (const s of [-1, 1]) for (let z = z0; z <= z1; z++) g.set(cx + s * 5, 0, z, hdr);
  return { cx, z0, z1: z1 + 1, top: 10, intakeX: cx - 3, exX: cx + 8 };
}

// Wankelmotor (13B-REW): kompakt, zwei Scheiben-Gehäuse, großer Ansaugkrümmer oben
function rotary(g, eng, o) {
  const cx = 6, z0 = 3, z1 = z0 + 7;
  for (let z = z0; z <= z1; z++) for (let x = cx - 3; x <= cx + 3; x++) for (let y = 1; y <= 6; y++) {
    const layer = (z - z0) % 4 === 0 ? P.COVER2 : P.BLOCK;
    if (Math.hypot((x - cx) / 3.6, (y - 3.5) / 3.2) <= 1) g.set(x, y, z, layer);
  }
  for (let z = z0 + 1; z <= z1 - 1; z++) for (let x = cx - 2; x <= cx + 2; x++) g.set(x, 0, z, P.PAN);
  for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = cx - 3; x <= cx + 1; x++) for (let y = 7; y <= 8; y++) g.set(x, y, z, P.COVER);
  for (let z = z0; z <= z0 + 4; z++) g.set(cx - 1, 9, z, P.TEXT);
  for (let y = 4; y <= 8; y++) g.set(cx - 4, y, z0 + 2, P.INTAKE);
  cylZ(g, cx, 3, 2, z1 + 1, z1 + 1, P.PULLEY); cylZ(g, cx + 3, 7, 1, z1 - 1, z1 + 1, P.ALT);
  const hdr = o.stage >= 2 ? P.STEEL : P.IRON;
  for (let z = z0 + 1; z <= z1 - 1; z++) g.set(cx + 4, 3, z, hdr);
  if (!o.noStockTurbo) { turboL(g, cx + 4, 5, z0 - 1, false); turboL(g, cx + 4, 5, z0 + 5, false); } // Register-Biturbo
  return { cx, z0, z1, top: 9, intakeX: cx - 4, exX: cx + 5 };
}

// Luftfilter/Ansaugung am Motor (info = Lage von Ansaugseite, Oberkante, Front)
function intakeParts(g, eng, info, kind) {
  const L = eng.layout, fz = info.z1 - 1, ix = info.intakeX, top = info.top;
  if (L === 'B6' || (eng.col.aircleaner && kind === 'box')) return;
  if (kind === 'itb') {
    // Ansaugtrompeten: pro Zylinder ein Chrom-Trichter, oben offen
    const n = L === 'I6' ? 6 : L === 'V12' ? 12 : L === 'V10' ? 10 : L === 'V8' ? 8 : L === 'V6' ? 6 : L === 'ROT' ? 2 : 4;
    const rows = L === 'V8' || L === 'V6' ? [info.cx - 1, info.cx + 1] : [ix + 1];
    const per = Math.ceil(n / rows.length);
    for (const xr of rows) for (let i = 0; i < per; i++) { const zz = info.z0 + 2 + i * 2; for (let y = top - 2; y <= top + 1; y++) g.set(xr, y, zz, y === top + 1 ? P.RUBBER : P.CHROME); g.set(xr, top + 1, zz + 1, P.CHROME); }
    return;
  }
  if (kind === 'cone' || kind === 'cold') {
    if (kind === 'cold') { // blaues Rohr nach vorn in die Stoßstange, Filter ganz vorn
      for (let z = fz; z <= Math.min(23, info.z1 + 5); z++) g.set(ix - 2, top - 2, z, P.HOSE);
      cylZ(g, ix - 2, top - 2, 1, Math.min(21, info.z1 + 4), Math.min(23, info.z1 + 6), P.FILTER);
      g.set(ix - 2, top - 2, Math.min(23, info.z1 + 6), P.CHROME);
      return;
    }
    // Pilzfilter: Falten abwechselnd hell/dunkel rot, Chrom-Schelle am Anschluss, Deckel mit Logo
    for (let x = ix - 3; x <= ix - 1; x++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a, b); if (d > 2.6) continue;
      g.set(x, top - 2 + a, fz + b, x === ix - 1 && d > 1.6 ? P.CHROME : (Math.round((Math.atan2(a, b) + Math.PI) / (Math.PI / 4))) % 2 ? P.FILTER : P.FILTER2); }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) g.set(ix - 4, top - 2 + a, fz + b, a === 0 && b === 0 ? P.BLACK : P.CHROME);
    return;
  }
  if (eng.col.pancake) { cylY(g, ix - 1, fz - 2, 3, top - 1, top, P.BOX); g.set(ix - 1, top + 1, fz - 2, P.CHROME); return; }
  for (let x = ix - 4; x <= ix - 1; x++) for (let y = top - 4; y <= top - 1; y++) for (let z = fz - 1; z <= fz + 2; z++) g.set(x, y, z, kind === 'panel' && y === top - 1 && (x === ix - 4 || x === ix - 1 || z === fz - 1 || z === fz + 2) ? P.FILTER : P.BOX);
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
  if (kind === 'turbo') {
    if (!item.turbo) { if (st.stockTurbos) turbo(g, 9, 6, 12, 1, 1); else return null; }
    else {
      const size = { t25: 1, t28: 2, t35: 3, t42: 4, twin: 2 }[item.turbo];
      if (item.turbo === 'twin') { turbo(g, 8, 6, 7, 2, 1, { bov: true }); turbo(g, 8, 6, 17, 2, 1, { bov: true }); }
      else turbo(g, 8, 7, 12, size, 1, { bov: size >= 2, wg: size >= 3 });
      // Ladeluftkühler dahinter (Netz aus Lamellen)
      const w = 4 + size * 3;
      for (let x = 12 - w; x <= 12 + w; x++) for (let y = 12; y <= 16; y++) g.set(x, y, 2, (y % 2) ? P.IC : P.STEEL);
    }
  } else if (kind === 'compressor') {
    if (!item.comp) return null;
    if (item.comp === 'centri') centri(g, 12, 7, 12);
    else if (item.comp === 'screw') screw(g, 12, 3, 5, 12);
    else roots(g, 12, 3, 5, item.comp === 'r471' ? 9 : item.comp === 'r671' ? 12 : 13, item.comp);
  } else if (kind === 'intake') {
    const fake = { layout: 'I4', col: { ...ENGINES.jz2.col } };
    const info = { cx: 14, z0: 4, z1: 14, top: 9, intakeX: 14, exX: 20 };
    for (let z = 4; z <= 14; z++) for (let y = 5; y <= 7; y++) g.set(16, y, z, P.INTAKE); // Sammler als Anschluss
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
    const ringZ = (x, y, z, r, id) => fineDisc(g, 'z', z, z, x, y, r + 0.65, (d) => (d >= r - 0.1 ? id : 0));
    const ringX = (x, y, z, r, id) => fineDisc(g, 'x', x, x, y, z, r + 0.65, (d) => (d >= r - 0.1 ? id : 0));
    const crossZ = (x, y, z, id) => fineDisc(g, 'z', z, z, x, y, 1.3, () => id);
    const sootZ = (x, y, z, r) => fineDisc(g, 'z', z, z, x, y, r - 0.1, () => P.SOOT);
    // Endrohr: Körper, polierter Rand außen, Spannschelle innen, Ruß im Rohr
    const tip = (x, r, col, zA = 1, zB = 3, rim = P.CHROME) => { for (let z = zA; z <= zB; z++) ringZ(x, 4, z, r, z === zA ? rim : z === zB ? P.STEEL : col(z)); sootZ(x, 4, zB, r); };
    const bodyC = pipe === 'cannon' ? (z) => (z % 5 < 2 ? P.TI2 : P.TI1) : serie ? () => P.IRON : () => P.STEEL;
    if (pipe !== 'zoomies') {
      // Hauptrohr mit Schweißnähten, am Krümmer-Ende angelaufen (Gold → Bronze → Blau)
      for (let z = 5; z <= 20; z++) crossZ(12, 4, z, z === 6 || z === 15 ? P.WELD : !serie && z === 20 ? P.GOLD : !serie && z === 19 ? P.BRONZE : !serie && z === 18 ? P.TI1 : bodyC(z));
      // Flansch mit Loch und vier Schrauben
      for (let x = 10; x <= 14; x++) for (let y = 2; y <= 6; y++) g.set(x, y, 21, P.IRON);
      g.set(12, 4, 21, P.SOOT);
      for (const [x, y] of [[10, 2], [14, 2], [10, 6], [14, 6]]) g.set(x, y, 22, P.CHROME);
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
    if (pipe === 'dual') { tip(9, 1, () => P.CHROME); tip(15, 1, () => P.CHROME); for (let x = 9; x <= 15; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'quad') { for (const x of [5, 9, 15, 19]) tip(x, 1, () => P.CHROME); for (let x = 5; x <= 19; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'center') { tip(10, 1, () => P.CHROME, 1, 3, P.ALU); tip(14, 1, () => P.CHROME, 1, 3, P.ALU); for (let x = 10; x <= 14; x++) crossZ(x, 4, 4, P.STEEL); }
    else if (pipe === 'cannon') tip(12, 2, (z) => (z <= 1 ? P.BRONZE : z <= 2 ? P.TI2 : P.TI1), 0, 4, P.GOLD);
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
    } else tip(12, 1, () => P.STEEL, 1, 3, P.STEEL);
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
