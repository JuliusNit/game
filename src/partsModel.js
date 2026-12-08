// Voxel-Modelle für Motoren und Tuningteile, in Auto-Auflösung (16 Voxel pro Meter).
// Werden im Motorraum (Haube offen in der Garage/im Laden) und auf dem Ausstellungsständer
// im Tuning-Shop gezeigt. Farben nach den echten Serienteilen (siehe ENGINES in cars.js).
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { ENGINES } from './cars.js';

const VS = 0.0625;
const P = { BLOCK: 1, COVER: 2, COVER2: 3, TEXT: 4, INTAKE: 5, BOX: 6, STEEL: 7, IRON: 8, TURB: 9, COMP: 10, BELT: 11, PULLEY: 12,
  ALT: 13, FILTER: 14, CHROME: 15, TI1: 16, TI2: 17, IC: 18, HOSE: 19, FAN: 20, GOLD: 21, PAN: 22, GBOX: 23, BLACK: 24, RUBBER: 25 };

function palette(col, polished) {
  const pal = [];
  const set = (id, color, jitter = 0.04) => (pal[id] = { color, jitter });
  set(P.BLOCK, col.block, 0.05);
  set(P.COVER, polished ? 0xe6e9ed : col.cover, polished ? 0.02 : 0.04);
  set(P.COVER2, col.cover2, 0.04);
  set(P.TEXT, col.text, 0.02);
  set(P.INTAKE, col.intake, 0.04);
  set(P.BOX, col.box, 0.05);
  set(P.STEEL, 0xb9bdc2, 0.06); set(P.IRON, 0x5d4c42, 0.1);
  set(P.TURB, 0x5a5d61, 0.08); set(P.COMP, 0xc9cdd2, 0.04);
  set(P.BELT, 0x141414, 0.04); set(P.PULLEY, 0x7d8084, 0.05); set(P.ALT, 0xa4a8ad, 0.05);
  set(P.FILTER, 0xc8102e, 0.06); set(P.CHROME, 0xe1e5ea, 0.03);
  set(P.TI1, 0x4f63b0, 0.08); set(P.TI2, 0x8a5ca8, 0.08);
  set(P.IC, 0xa0a6ad, 0.06); set(P.HOSE, 0x2e6fd8, 0.04);
  set(P.FAN, col.fan ?? 0xe0a31a, 0.04); set(P.GOLD, 0xd4af37, 0.04);
  set(P.PAN, 0x2a2c30, 0.05); set(P.GBOX, 0x9a9ea3, 0.05); set(P.BLACK, 0x1b1c1f, 0.04); set(P.RUBBER, 0x101010, 0.03);
  return pal;
}

// Zylinder entlang der x-Achse (Turbolader, Riemenscheiben quer)
function cylX(g, cx, cy, cz, r, x0, x1, id) { for (let x = x0; x <= x1; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (y * y + z * z <= r * r + r * 0.6) g.set(x, cy + y, cz + z, id); }
function cylZ(g, cx, cy, r, z0, z1, id) { for (let z = z0; z <= z1; z++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) g.set(cx + x, cy + y, z, id); }
function cylY(g, cx, cz, r, y0, y1, id) { for (let y = y0; y <= y1; y++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + r * 0.6) g.set(cx + x, y, cz + z, id); }

// Turbolader: Abgasseite (Gusseisen, dunkel) + Verdichter (Alu hell) quer liegend
function turbo(g, x, y, z, big, side) {
  const r = big ? 3 : 2;
  cylX(g, 0, y, z, r, x, x + side * 0 + 1, P.TURB);
  const xc = x + side * (r + 1);
  cylX(g, 0, y, z, r, Math.min(xc, xc + side), Math.max(xc, xc + side), P.COMP);
  g.set(xc, y + r + 1, z, P.COMP); g.set(xc, y + r + 2, z, P.HOSE); // Ladeluftschlauch
  for (let k = 0; k < 2; k++) g.set(x, y - r - 1 - k, z, P.STEEL);   // Downpipe
}

// Kompressor (Roots) mit Riemen und Ansaughutze
function roots(g, cx, y, z0, len) {
  for (let z = z0; z < z0 + len; z++) for (let x = cx - 3; x <= cx + 3; x++) for (let yy = y; yy <= y + 3; yy++) g.set(x, yy, z, (yy === y + 3 && (x - cx) % 2 === 0) ? P.CHROME : P.CHROME);
  for (let z = z0 + 1; z < z0 + len - 1; z += 2) for (let x = cx - 3; x <= cx + 3; x++) g.set(x, y + 3, z, P.STEEL); // Rippen
  for (let x = cx - 2; x <= cx + 2; x++) for (let yy = y + 4; yy <= y + 6; yy++) for (let z = z0 + 2; z < z0 + len - 2; z++) g.set(x, yy, z, yy === y + 6 ? P.BLACK : P.COVER2); // Hutze
  for (let x = cx - 2; x <= cx + 2; x++) for (let z = z0 + 3; z < z0 + len - 3; z++) g.set(x, y + 6, z, P.RUBBER); // Öffnung
  cylZ(g, cx, y + 2, 2, z0 + len, z0 + len, P.PULLEY);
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
  if (t >= 1 && !o.noStockTurbo) { turbo(g, cx + 6, 5, z0 + Math.floor(L * 0.55), false, 1); if (t >= 2) turbo(g, cx + 6, 5, z0 + Math.floor(L * 0.2), false, 1); }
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
  if (eng.col.aircleaner && o.stage < 1) { cylY(g, cx, z0 + Math.floor(L / 2), 4, 9, 10, P.CHROME); cylY(g, cx, z0 + Math.floor(L / 2), 1, 11, 11, P.CHROME); }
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
  for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = cx - 3; x <= cx + 1; x++) for (let y = 7; y <= 9; y++) g.set(x, y, z, P.COVER);
  for (let z = z0; z <= z0 + 4; z++) g.set(cx - 1, 10, z, P.TEXT);
  for (let y = 4; y <= 8; y++) g.set(cx - 4, y, z0 + 2, P.INTAKE);
  cylZ(g, cx, 3, 2, z1 + 1, z1 + 1, P.PULLEY); cylZ(g, cx + 3, 7, 1, z1 - 1, z1 + 1, P.ALT);
  const hdr = o.stage >= 2 ? P.STEEL : P.IRON;
  for (let z = z0 + 1; z <= z1 - 1; z++) g.set(cx + 4, 3, z, hdr);
  if (!o.noStockTurbo) { turbo(g, cx + 5, 5, z0 + 2, false, 1); turbo(g, cx + 5, 5, z0 + 5, false, 1); }
  return { cx, z0, z1, top: 10, intakeX: cx - 4, exX: cx + 5 };
}

// Motor als Voxel-Modell inkl. Lader und Stage-Teilen. Ursprung: Mitte unten.
export function buildEngineModel(id, { stage = 0, turboKind = null } = {}) {
  const eng = { ...ENGINES[id], id };
  const g = new VoxGrid(24, 16, 24);
  const o = { stage, id, noStockTurbo: !!turboKind && turboKind !== 'roots' };
  const L = eng.layout;
  const info = L === 'V8' || L === 'V6' || L === 'V10' || L === 'V12' ? vee(g, eng, o) : L === 'B6' ? boxer(g, eng, o) : L === 'ROT' ? rotary(g, eng, o) : inline(g, eng, o);
  // Luftfilter: Serie = Kasten vorne links, Stage 1+ = roter offener Sportfilter
  const fz = info.z1 - 1;
  if (L !== 'B6' && !(eng.col.aircleaner && stage < 1)) {
    if (stage >= 1) { cylX(g, 0, info.top - 2, fz, 2, info.intakeX - 3, info.intakeX - 1, P.FILTER); g.set(info.intakeX - 4, info.top - 2, fz, P.CHROME); }
    else if (eng.col.pancake) { cylY(g, info.intakeX - 1, fz - 2, 3, info.top - 1, info.top, P.BOX); g.set(info.intakeX - 1, info.top + 1, fz - 2, P.CHROME); }
    else for (let x = info.intakeX - 4; x <= info.intakeX - 1; x++) for (let y = info.top - 4; y <= info.top - 1; y++) for (let z = fz - 1; z <= fz + 2; z++) g.set(x, y, z, P.BOX);
  }
  // Tuning-Lader
  if (turboKind === 'small' || turboKind === 'big') {
    const big = turboKind === 'big';
    turbo(g, info.exX + 1, 5, info.z0 + Math.floor((info.z1 - info.z0) / 2), big, 1);
    for (let z = info.z0; z <= info.z1 + 2; z++) g.set(info.exX + 1, info.top - 1, z, P.HOSE); // Ladeluftrohr nach vorn
  } else if (turboKind === 'roots') {
    roots(g, info.cx, info.top, info.z0 + 1, Math.max(6, info.z1 - info.z0 - 1));
  }
  const pal = palette(eng.col, stage >= 2);
  const mesh = geometriesToGroup(g.mesh(pal, VS, [-12 * VS, 0, -12 * VS]), { receiveShadow: false });
  // tatsächliche Ausdehnung bestimmen
  let x0 = 99, x1 = -1, y1 = -1, z0 = 99, z1 = -1;
  for (let x = 0; x < 24; x++) for (let y = 0; y < 16; y++) for (let z = 0; z < 24; z++) if (g.get(x, y, z)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const inner = new THREE.Group();
  inner.add(mesh);
  inner.position.set(-((x0 + x1 + 1) / 2 - 12) * VS, 0, -((z0 + z1 + 1) / 2 - 12) * VS);
  const group = new THREE.Group();
  group.add(inner);
  return { group, size: { x: (x1 - x0 + 1) * VS, y: (y1 + 1) * VS, z: (z1 - z0 + 1) * VS } };
}

// Einzelteile für den Ausstellungsständer im Laden
export function buildPartModel(kind, item, st) {
  if (kind === 'engine') return buildEngineModel(item.swap || st.engineId, { stage: item.stage || 0 }).group;
  const g = new VoxGrid(24, 16, 24);
  const pal = palette(ENGINES.jz2.col, false);
  if (kind === 'turbo') {
    if (!item.turbo) { if (st.stockTurbos) turbo(g, 9, 6, 12, false, 1); else return null; }
    else if (item.turbo === 'roots') roots(g, 12, 2, 8, 9);
    else {
      const big = item.turbo === 'big';
      turbo(g, 9, 7, 12, big, 1);
      // Ladeluftkühler daneben
      for (let x = 2; x <= 20; x++) for (let y = 10; y <= 14; y++) g.set(x, y, 4, (x + y) % 2 ? P.IC : P.STEEL);
    }
  } else if (kind === 'exhaust') {
    const pipe = item.pipe || 'serie';
    const tube = pipe === 'titan' ? (z) => (z % 5 < 2 ? P.TI2 : P.TI1) : () => (pipe === 'serie' ? P.IRON : P.STEEL);
    for (let z = 2; z <= 21; z++) g.set(12, 4, z, tube(z));
    if (pipe !== 'side') for (let z = 6; z <= 12; z++) for (let x = 9; x <= 15; x++) for (let y = 2; y <= 6; y++) if (Math.hypot((x - 12) / 3.4, (y - 4) / 2.4) <= 1) g.set(x, y, z, pipe === 'serie' ? P.PAN : pipe === 'titan' ? P.TI1 : P.STEEL);
    const tip = (x, r, id) => { for (let y = -r; y <= r; y++) for (let xx = -r; xx <= r; xx++) if (xx * xx + y * y <= r * r + 0.5) for (let z = 1; z <= 2; z++) g.set(x + xx, 4 + y, z, xx * xx + y * y >= (r - 1) * (r - 1) || z === 2 ? id : P.RUBBER); };
    if (pipe === 'dual') { tip(9, 1, P.CHROME); tip(15, 1, P.CHROME); for (let x = 9; x <= 15; x++) g.set(x, 4, 3, P.STEEL); }
    else if (pipe === 'titan') tip(12, 2, P.TI2);
    else if (pipe === 'side') { for (let x = 12; x <= 18; x++) g.set(x, 4, 21, P.STEEL); tip(12, 1, P.STEEL); }
    else tip(12, 1, P.STEEL);
  } else if (kind === 'gearbox') {
    for (let z = 4; z <= 18; z++) for (let x = 8; x <= 16; x++) for (let y = 2; y <= 9; y++) {
      const r = z < 8 ? 4.5 : 3.2;
      if (Math.hypot(x - 12, y - 5.5) <= r) g.set(x, y, z, (z % 4 === 0) ? P.ALT : P.GBOX);
    }
    for (let y = 10; y <= 14; y++) g.set(12, y, 14, P.CHROME);
    g.set(12, 15, 14, item.n === 6 ? P.FILTER : P.BLACK);
  } else return null;
  return geometriesToGroup(g.mesh(pal, VS, [-12 * VS, 0, -12 * VS]), { receiveShadow: false });
}
