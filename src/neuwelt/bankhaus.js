// Bankhaus (Julius, 2026-12-11): ein hohes Bürogebäude im Stil der Gründerzeit/Beaux-Arts (heller Kalkstein,
// Bossen-Sockel mit Rundbogenfenstern, regelmäßiges Fensterraster, Gurtgesimse, schweres Kranzgesims mit Zahnschnitt,
// Attika mit Schriftzug, Säulenportal) füllt den ganzen Baublock nordöstlich von Kreisel 4/5.
// Echte Voxel mit 24/m wie Gelände und Bauwerke (Regel 5), gröber nur als Detailstufe in der Ferne.
//
// Grundriss = Schnitt von Halbebenen: Nord-, Ost-, Südkante, Bogen um den Kreisel (Fassade folgt der Kreiselstraße)
// und abgeschrägte Ecken. Eingang (Säulenportal, Schriftzug) an der Südseite zum Boulevard 4. Pro Säule: Abstand d zur Fassade (innen positiv), welche Fassade, Lage s entlang der Fassade.
// Daraus Spannen (Stein, Glas, Luft) von unten nach oben: Vorsprünge (Gesimse, Lisenen) gelten, wenn d ≥ −Vorsprung.
import { B } from '../blocks.js';
import { FONT } from '../pixelfont.js';
import * as L from './layout.js';

const RC = [484, 700];       // Mitte von Kreisel 4/5
const R0 = 40.0;              // Bogenfassade (Gehweg-Außenkante 39,6 m + 0,4 m)
const ZN = 662.6, XE = 551.4, ZS = 685.4;
const YB = L.G + 0.15;        // Erdgeschoss-Boden (Gehweghöhe)
const OUT = 1.3;              // weitester Vorsprung (Kranzgesims)

// --- Höhen (m über YB) ---
const BASE_TOP = 9.0, BELT_TOP = 10.0, FLOOR = 3.5, NFL = 10;
const SHAFT_TOP = BELT_TOP + NFL * FLOOR;      // 45,0
const CORN_TOP = SHAFT_TOP + 1.8;              // 46,8
const ROOF = 48.6, ATTIC_TOP = 49.3;
const PH_D = 7.5, PH_TOP = 52.6;               // Technikgeschoss auf dem Dach (Abstand zur Fassade, Oberkante)
export const BANKHAUS_TOP = YB + PH_TOP;

// --- Fassaden: d(x, z) innen positiv, s(x, z) entlang der Fassade ---
const half = (px, pz, nx, nz) => {       // Gerade durch P mit Innen-Normale n
  const tx = -nz, tz = nx;
  return { d: (x, z) => (x - px) * nx + (z - pz) * nz, s: (x, z) => (x - px) * tx + (z - pz) * tz };
};
const nrm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
const arcPt = (z) => [RC[0] + Math.sqrt(R0 * R0 - (z - RC[1]) ** 2), z];
const FACES = [
  { name: 'N', ...half(0, ZN, 0, 1) },
  { name: 'O', ...half(XE, 0, -1, 0) },
  { name: 'S', ...half(0, ZS, 0, -1) },
  { name: 'Bogen', arc: true, d: (x, z) => Math.hypot(x - RC[0], z - RC[1]) - R0, s: (x, z) => R0 * Math.atan2(z - RC[1], x - RC[0]) },
];
// abgeschrägte Ecken: Ecke P, Innen-Winkelhalbierende u, Abstand c
const chamfer = (name, P, n1, n2, c) => {
  const u = nrm(n1[0] + n2[0], n1[1] + n2[1]);
  const h = half(P[0] + u[0] * c, P[1] + u[1] * c, u[0], u[1]);
  FACES.push({ name, ...h });
};
{
  const pNA = [RC[0] + Math.sqrt(R0 * R0 - (ZN - RC[1]) ** 2), ZN], pSA = arcPt(ZS);
  chamfer('NO', [XE, ZN], [0, 1], [-1, 0], 1.8);
  chamfer('SO', [XE, ZS], [0, -1], [-1, 0], 1.8);
  chamfer('SB', pSA, [0, -1], nrm(pSA[0] - RC[0], pSA[1] - RC[1]), 1.8);
  chamfer('Spitze', pNA, [0, 1], nrm(pNA[0] - RC[0], pNA[1] - RC[1]), 11.5);   // spitze Nordwestecke: 4 m schmale Stirnseite
}
let RES_F = 0;
function dist(x, z) {
  let d = 1e9, f = 0;
  for (let i = 0; i < FACES.length; i++) { const v = FACES[i].d(x, z); if (v < d) { d = v; f = i; } }
  RES_F = f; return d;
}
// Länge jeder Fassade: Randpunkte abtasten
const BB = [490, 650, 556, 692];
for (const F of FACES) { F.s0 = 1e9; F.s1 = -1e9; }
for (let z = BB[1]; z <= BB[3]; z += 0.05) for (let x = BB[0]; x <= BB[2]; x += 0.05) {
  const d = dist(x, z); if (Math.abs(d) > 0.03) continue;
  const F = FACES[RES_F], s = F.s(x, z); if (s < F.s0) F.s0 = s; if (s > F.s1) F.s1 = s;
}
// Achsen (Fensterachsen) je Fassade
for (const F of FACES) {
  F.L = F.s1 - F.s0;
  F.narrow = F.L < 6.5;
  if (F.narrow) { F.cp = 0; F.nb = 1; F.bw = F.L; }
  else { F.cp = 1.6; F.nb = Math.max(1, Math.round((F.L - 2 * F.cp) / 3.0)); F.bw = (F.L - 2 * F.cp) / F.nb; }
}
const PF = FACES[2];                          // Portal an der Südseite (Boulevard 4)
const S_MID = (PF.s0 + PF.s1) / 2;
// Portal genau über den mittleren Fensterachsen (3 bei ungerader, 4 bei gerader Achszahl), Rand endet im Pfeiler:
// die Nachbarfenster bleiben ganz (Julius, 2026-12-11)
const PORT = (PF.nb % 2 ? 1.5 : 2) * PF.bw - 0.25, PORT_D = 1.9, PORT_H = 8.4;
const CS = (PORT - 0.6) * 2 / 3;                           // 4 Säulen gleichmäßig
const COLS = [-1.5 * CS, -0.5 * CS, 0.5 * CS, 1.5 * CS];
const DOORS = [-CS, 0, CS];
// Schriftzug in der Attika über dem Portal
const TEXT = 'BANK', PX = 0.24;
const TW = (TEXT.length * 6 - 1) * PX;

const TREE_R = 0.85;
export const BANKHAUS_TREE_Y = YB - 0.08;
// Block-Umriss (Gehweg-Außenkante), 2 m nach außen unter den Gehweg erweitert (2,5 cm tiefer, die glatte Gehwegfläche liegt oben), damit nirgends Gras durchschaut
const LOT = L.BANKHAUS.poly;
function inLot(x, z) {
  let ins = false, dm = 1e9;
  for (let i = 0, j = LOT.length - 1; i < LOT.length; j = i++) {
    const a = LOT[i], b = LOT[j];
    if ((a[1] > z) !== (b[1] > z) && x < a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) ins = !ins;
    const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)));
    dm = Math.min(dm, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t));
  }
  return ins || dm < 2.0;
}
export const bankhausBox = [BB[0] - 2, BB[1] - 2, BB[2] + 2, BB[3] + 2];

// Spannen einer Säule ausrechnen; ops: [y0, y1, Material] in m über YB, spätere überschreiben frühere
function columnOps(x, z, V, ops) {
  ops.length = 0;
  const d = dist(x, z); if (d < -OUT) return;
  const F = FACES[RES_F], s = F.s(x, z), t = s - F.s0;
  const P = (a, b, m) => ops.push(a, b, m);
  const px = 1 / V;
  // Lage in der Fassade: Eck-Lisene oder Achse (u = Abstand zur Achsmitte)
  let corner = false, u = 0, bay = 0;
  if (F.narrow) u = t - F.L / 2;
  else if (t < F.cp || t > F.L - F.cp) corner = true;
  else { const q = (t - F.cp) / F.bw; bay = Math.min(F.nb - 1, Math.floor(q)); u = (q - bay - 0.5) * F.bw; }
  const au = Math.abs(u);
  const inW = (w) => !corner && au < w / 2;
  const portal = F === PF && Math.abs(s - S_MID) < PORT;
  const proj = (p) => d >= -p - 1e-6;
  const wb = Math.min(2.2, F.bw - 0.9);                                         // Bogenfenster im Sockel
  const ww = F.narrow ? Math.min(1.1, F.L - 1.6) : Math.min(1.25, F.bw - 1.0);   // Fenster im Schaft
  const hasW = ww > 0.5 && inW(ww);
  const groove = (y0, y1, step) => { for (let y = y0; y < y1 - 0.1; y += step) P(y, y + 2 * px, 0); };

  // ---------- Kern und Wand ----------
  if (d >= 0) {
    if (d > 0.6 && !(portal && d < PORT_D + 0.2)) {
      P(-1, ROOF, B.BANK_STONE); P(ROOF - px, ROOF, B.ROOF);
      if (d > PH_D) { P(ROOF, PH_TOP, B.BANK_STONE); P(PH_TOP - px, PH_TOP, B.ROOF); }
      else if (d > PH_D - 0.25) P(PH_TOP - 0.5, PH_TOP - 0.2, B.BANK_TRIM);   // Gesims am Technikgeschoss
      return;
    }
    P(-1, ATTIC_TOP, B.BANK_STONE);
    P(-1, 0.6, B.BANK_GRANITE);
    P(0.6, BASE_TOP, B.BANK_RUST);
  }
  // ---------- Vorsprünge ----------
  if (proj(0.12)) P(-1, 0.6, B.BANK_GRANITE);                                   // Sockel
  const pierB = !F.narrow && !portal && (corner || !inW(wb + 0.5));           // Bossen-Pfeiler im Sockel
  if (pierB && proj(0.15)) P(0.6, BASE_TOP, B.BANK_RUST);
  // Gurtgesims über dem Sockel
  if (proj(0.08)) P(BASE_TOP, BASE_TOP + 0.15, B.BANK_TRIM);
  if (proj(0.2)) P(BASE_TOP + 0.15, BASE_TOP + 0.45, B.BANK_TRIM);
  if (proj(0.45)) P(BASE_TOP + 0.45, BASE_TOP + 0.8, B.BANK_TRIM);
  if (proj(0.3)) P(BASE_TOP + 0.8, BELT_TOP, B.BANK_TRIM);
  // Eck-Lisenen über den ganzen Schaft, Pilaster zwischen den Achsen der beiden Obergeschosse
  const topZone = BELT_TOP + 8 * FLOOR;
  if (corner && proj(0.15)) P(BELT_TOP, SHAFT_TOP, B.BANK_STONE);
  if (!corner && !F.narrow && au > F.bw / 2 - 0.3 && proj(0.12)) P(topZone + 0.4, SHAFT_TOP, B.BANK_STONE);
  // Bänder
  if (proj(0.1)) P(BELT_TOP + 2 * FLOOR - 0.1, BELT_TOP + 2 * FLOOR + 0.2, B.BANK_TRIM);
  if (proj(0.16)) P(topZone - 0.1, topZone + 0.4, B.BANK_TRIM);
  // Kranzgesims mit Zahnschnitt
  const K = SHAFT_TOP;
  if (proj(0.12)) P(K, K + 0.3, B.BANK_TRIM);
  if (proj(0.3)) P(K + 0.3, K + 0.7, B.BANK_STONE);
  const dent = ((s % 0.32) + 0.32) % 0.32 < 0.16;
  if (proj(dent ? 0.55 : 0.38)) P(K + 0.7, K + 1.0, B.BANK_TRIM);
  if (proj(1.2)) P(K + 1.0, K + 1.55, B.BANK_TRIM);
  if (proj(0.95)) P(K + 1.55, CORN_TOP, B.BANK_TRIM);
  // Attika: Abdeckplatte
  if (proj(0.15)) P(ATTIC_TOP - 0.3, ATTIC_TOP, B.BANK_TRIM);

  if (d < 0) {
    // Bossenfugen an der Vorderseite der Pfeiler und Eck-Lisenen
    if (d < -0.15 + px) {
      if (pierB) groove(1.2, BASE_TOP, 0.6);
      if (corner) groove(BELT_TOP + 0.7, SHAFT_TOP, 0.7);
    }
    // Fensterbänke (stehen vor)
    if (hasW && au < ww / 2 + 0.08 && d >= -0.07) for (let f = 0; f < NFL; f++) {
      const y = BELT_TOP + f * FLOOR + 0.9; P(y - 0.12, y, B.BANK_TRIM);
    }
    if (portal && d >= -0.6) P(-1, 0.15, B.BANK_GRANITE);      // Stufe vor dem Portal
    return;
  }
  if (F.narrow && d < px) groove(1.2, BASE_TOP, 0.6);

  // ---------- Öffnungen (Laibung Luft, dahinter Glas) ----------
  const glassD = (rec) => d >= rec && d < rec + 2 * px;
  const hole = (y0, y1, rec) => { if (d < rec) P(y0, y1, 0); else if (d < rec + 2 * px) P(y0, y1, B.BANK_GLASS); };
  // Sockel: hohe Rundbogenfenster (Erdgeschoss) mit Schlussstein, darüber Mezzanin
  if (!portal && !F.narrow && inW(wb)) {
    const r = wb / 2, ys = 4.8, top = ys + Math.sqrt(Math.max(0, r * r - u * u));
    hole(1.0, top, 0.35);
    if (glassD(0.35)) { P(ys - 0.08, ys, B.BANK_FRAME); if (au < 0.04) P(1.0, top, B.BANK_FRAME); }
    if (au < 0.22 && d < 0.35) P(top - 0.1, ys + r + 0.35, B.BANK_TRIM);
  }
  if (!portal && !F.narrow && inW(Math.min(1.4, F.bw - 1.2))) { hole(6.0, 8.0, 0.3); if (au < 0.04 && glassD(0.3)) P(6.0, 8.0, B.BANK_FRAME); }
  // Schaft: Fenster je Geschoss, oberstes mit Rundbogen
  if (hasW) for (let f = 0; f < NFL; f++) {
    const y0 = BELT_TOP + f * FLOOR + 0.9;
    let y1 = y0 + 2.1;
    if (f === NFL - 1) { const r = ww / 2; y1 = y0 + 2.15 - r + Math.sqrt(Math.max(0, r * r - u * u)); }
    hole(y0, y1, 0.25);
    if (glassD(0.25)) { if (au < 0.04) P(y0, y1, B.BANK_FRAME); P(y0 + 1.45, y0 + 1.53, B.BANK_FRAME); }
  }
  // Attika: kleine Fenster je Achse (nicht hinter dem Schriftzug)
  const sign = F === PF && Math.abs(s - u - S_MID) < TW / 2 + 0.6;   // ganze Achsen weglassen, kein Fenster halb
  if (!sign && !F.narrow && inW(0.8)) hole(CORN_TOP + 0.45, CORN_TOP + 1.3, 0.2);
  // Portal: tiefe Vorhalle, Säulen, drei Türen mit Oberlicht
  if (portal) {
    if (d < PORT_D) { P(-1, 0.3, B.BANK_GRANITE); P(0.3, PORT_H, 0); }
    else if (d < PORT_D + 0.15) {
      const ds = s - S_MID, door = DOORS.find((c) => Math.abs(ds - c) < 0.85);
      if (door !== undefined) {
        P(0.3, 7.4, B.BANK_FRAME);
        if (d < PORT_D + 0.1) { P(0.45, 4.0, B.BANK_GLASS); P(4.4, 7.25, B.BANK_GLASS); if (Math.abs(ds - door) < 0.04) P(0.3, 4.4, B.BANK_FRAME); }
      }
    }
    portalCols(d, s, P);
  }
}

function portalCols(d, s, P) {
  const ds = s - S_MID;
  for (const c of COLS) {
    const du = ds - c, dd = d - 0.6;
    if (Math.abs(du) < 0.55 && Math.abs(dd) < 0.55) { P(0.3, 0.8, B.BANK_TRIM); P(7.6, PORT_H, B.BANK_TRIM); }
    if (du * du + dd * dd < 0.4 * 0.4) P(0.8, 7.6, B.BANK_STONE);
    if (Math.abs(du) < 0.5 && Math.abs(dd) < 0.5) P(7.35, 7.6, B.BANK_TRIM);
  }
}

// Goldbuchstaben vor der Attika über dem Portal (eigene Abfrage: d in [-0.1, 0))
function letterOps(d, s, P) {
  if (d >= 0 || d < -0.1) return;
  const ds = s - S_MID + TW / 2;
  if (ds < 0 || ds >= TW) return;
  const col = Math.floor(ds / PX), ch = Math.floor(col / 6), cx = col % 6;
  if (cx === 5) return;
  const g = FONT[TEXT[ch]]; if (!g) return;
  const y0 = CORN_TOP + 0.35;
  const cc = cx;
  for (let r = 0; r < 7; r++) if (g[6 - r][cc] === '1') P(y0 + r * PX, y0 + (r + 1) * PX, B.BANK_GOLD);
}

// Bankhaus in eine Kachel malen
export function bankhausVox(C) {
  const V = C.V, x0 = C.x0, z0 = C.z0, n = C.n;
  const bx0 = bankhausBox[0], bz0 = bankhausBox[1], bx1 = bankhausBox[2], bz1 = bankhausBox[3];
  if (x0 + n / V < bx0 || x0 > bx1 || z0 + n / V < bz0 || z0 > bz1) return;
  const ops = [];
  const NY = Math.ceil((PH_TOP + 2) * V), col = new Uint8Array(NY), y00 = Math.round((YB - 1) * V);
  const Y = (m) => Math.max(0, Math.min(NY, Math.round((YB + m) * V) - y00));
  C.scan([[bx0, bz0], [bx1, bz0], [bx1, bz1], [bx0, bz1]], (k, x, z) => {
    columnOps(x, z, V, ops);
    if (FACES[RES_F] === PF) letterOps(dist(x, z), PF.s(x, z), (a, b, m) => ops.push(a, b, m));
    // Restfläche des Blocks: Gehweg (zuerst, das Gebäude malt darüber); um den Baum eine kleine Rasenscheibe mit Einfassung
    const tr = Math.hypot(x - L.BANKHAUS.tree[0], z - L.BANKHAUS.tree[1]);
    if (tr < TREE_R) ops.unshift(-1, -0.08, B.GRASS);
    else if (tr < TREE_R + 0.12) ops.unshift(-1, 0, B.CURB);
    else if (inLot(x, z)) ops.unshift(-1, -0.03, B.SIDEWALK);
    if (!ops.length) return;
    col.fill(255);
    for (let i = 0; i < ops.length; i += 3) { const a = Y(ops[i]), b = Y(ops[i + 1]); if (b > a) col.fill(ops[i + 2], a, b); }
    let a = 0;
    while (a < NY) {
      const m = col[a]; let b = a + 1;
      while (b < NY && col[b] === m) b++;
      if (m !== 255 && m !== 0) C.add(k, y00 + a, y00 + b, m);
      a = b;
    }
  });
}
