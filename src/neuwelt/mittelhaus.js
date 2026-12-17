// Mittelhohe Häuser der neuen Welt (Julius, 2026-12-11): die mittelgrünen Platzhalter (11–24 m) werden echte
// Voxel-Häuser mit 24 Voxeln/m (Regel 5), gröber nur als Detailstufe in der Ferne.
// Drei Vorbilder, in Vierteln, die ineinander verschwimmen:
//  • NY Backstein: rote Ziegel, Fenster mit hellen Stürzen und Sohlbänken, gestuftes Kranzgesims mit Zahnschnitt,
//    schwarze Feuertreppen an der Straßenseite (Gitterrost-Podeste je Stockwerk, Geländer, Zickzack-Treppen,
//    Fallleiter unten, Steigleiter aufs Dach), Läden mit Markisen, Wassertanks auf dem Dach.
//  • Tokio Neon: helle Fliesen- und Putzfassaden mit Fensterbändern, senkrechte Leuchtschilder (Fahnen) an den
//    Hausecken mit Schriftzeichen, flache Werbetafeln vor den Stockwerken, bunte Ladenblenden, Dach-Reklame.
//  • Loft (Backstein-Fabrik): Ziegel mit Lisenen zwischen den Achsen, hohe Fenster mit Segmentbögen und
//    Sprossenraster, dunkles Blechgesims, Steinsockel, Kugellampen am Erdgeschoss.
// Wie bei den Hochhäusern ist jeder Stil ein Zahlenvektor mit zwei Mittelpunkten im Stadtring; jedes Haus mischt die
// Stile nach Abstand (verzerrtes Feld) plus eigenem Zuschlag. Im Übergang entstehen Mischformen: Backstein mit
// Leuchtschildern, Lofts mit Feuertreppen, Fliesenhaus mit Gesims …
//
// planMid (Hauptthread) rechnet nur Zahlen (geht per postMessage an die Worker), midOps malt eine Säule (towerVox).
import { PALETTE, T as TX } from '../blocks.js';

const LOB = 4.0;
const CEN = [540, 600];
const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const lerp = (a, b, t) => a + (b - a) * t;
const frac = (x) => x - Math.floor(x);

// ---------- Farben (feste IDs 184–223; überschneiden sich mit facadeId der alten Welt, die nie zusammen mit der neuen Welt läuft) ----------
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
let nid = 192;
const reg = (cols, extra) => cols.map((c) => { const k = nid++; PALETTE[k] = { color: c, ...extra }; return k; });
const BRICK_C = [0x8f3b2a, 0x9e4630, 0xab5a3c, 0x7b3326, 0x663a2e, 0xb4673f, 0x5a2a22];
const ID_BR = reg(BRICK_C, { tile: TX.BRICK, jitter: 0.04 });
const TILE_C = [0xdedad0, 0xc8c5bd, 0xe6dcc4, 0x9da1a4, 0x62666b];
const ID_TI = reg(TILE_C, { tile: TX.CONCRETE });
const [STONE, CORN] = reg([0xe2dacb, 0x4f5355], { tile: TX.CONCRETE });
const [IRON, WHITE, ALU] = reg([0x232527, 0xe9e6dc, 0x9aa0a5], {});
const [GL1, GL2] = reg([0x2a3238, 0x5a6e7e], {});
// beleuchtet (nachts selbstleuchtend, welt.js winMat), feste IDs 140–141: nur vereinzelte Fenster (Julius, 2026-12-11)
const LITM = (() => { const s = nid; nid = 140; const ids = reg([0x2a3238, 0x5a6e7e], { group: 'win' }); nid = s; return new Map([[GL1, ids[0]], [GL2, ids[1]]]); })();
const litM = (on, id) => (on ? LITM.get(id) ?? id : id);
const [ROOF] = reg([0x6f7173], { tile: TX.CONCRETE });
const [WOOD] = reg([0x6e5038], { tile: TX.PLANKS });
const SIGN = reg([0xd8262e, 0xf2c318, 0x1f5fbf, 0xf07a1a, 0x22a24a, 0xe5508c], {});
const [CREAM, AWNG] = reg([0xf7f3e6, 0x2f4a3a], {});
// Putz-Altbau (Julius, 2026-12-16): Pastellputz je Farbe hell (Wand) und etwas dunkler (Bänder, Ladenblende),
// feste IDs 100–111 (in der neuen Welt frei; die alte Welt nutzt sie für facadeId, läuft aber nie zusammen)
const PUTZ_C = [0xe7b8a3, 0xe3cfa6, 0xd08a45, 0xcfc9bd, 0xe6d28e, 0xb8cbb0];
const ID_PZ = (() => {
  const s = nid; nid = 100;
  const a = reg(PUTZ_C, { tile: TX.PLASTER, jitter: 0.02 }), b = reg(PUTZ_C.map((c) => { const r = rgb(c).map((v) => Math.round(v * 0.84)); return (r[0] << 16) | (r[1] << 8) | r[2]; }), { tile: TX.PLASTER, jitter: 0.02 });
  nid = s; return [a, b];
})();
// Leuchtfarben (Neon): gleiche Farbe wie bei Tag, nachts selbstleuchtend (eigenes Mesh, welt.js NEON)
nid = 184;
const NEONMAP = new Map([...SIGN, CREAM].map((id) => [id, reg([PALETTE[id].color], { group: 'neon' })[0]]));
const N = (id) => NEONMAP.get(id) ?? id;
// Leuchtart je Schild (Julius, 2026-12-11, wie auf den Fotos): 0 nur die Schrift leuchtet (dunkler Grund),
// 1 Grund und Schrift leuchten, 2 nur der Grund leuchtet (Schrift dunkel bzw. farbig unbeleuchtet)
const glowMode = (seed) => Math.floor(hsh(seed, 1, 77) * 3);
function glowBlade(b) {
  const m = glowMode(b.seed), txt = b.c3 === IRON || b.c3 === CREAM ? (b.c2 === CREAM ? b.c1 : CREAM) : b.c3;
  if (m === 0) { b.c2 = IRON; b.c3 = N(txt === b.c1 ? CREAM : txt); if (hsh(b.seed, 2, 77) < 0.5) b.c3 = N(b.c1); }
  else if (m === 1) { b.c1 = N(b.c1); b.c2 = N(b.c2); b.c3 = N(b.c3 === IRON ? (b.c2 === N(CREAM) ? b.c1 : CREAM) : b.c3); }
  else { b.c2 = N(b.c2); b.c3 = b.c2 === N(CREAM) ? b.c1 : IRON; }
}
// Tafel: c1 Grund, c2 Schrift und Rand
function glowPanel(p) {
  const m = glowMode(p.seed);
  if (m === 0) { p.c2 = N(p.c2 === IRON || p.c2 === CREAM ? p.c1 : p.c2); p.c1 = IRON; }
  else if (m === 1) { p.c1 = N(p.c1); p.c2 = N(p.c2 === IRON ? CREAM : p.c2); }
  else { p.c1 = N(p.c1); p.c2 = p.c2 === CREAM ? IRON : p.c2; }
}
const near = (cols, ids, c) => {
  let best = 0, bd = 1e18;
  for (let i = 0; i < cols.length; i++) { const r = rgb(cols[i]), d = (r[0] - c[0]) ** 2 + (r[1] - c[1]) ** 2 + (r[2] - c[2]) ** 2; if (d < bd) { bd = d; best = i; } }
  return ids[best];
};

// ---------- Stile ----------
const pol = (r, deg) => [CEN[0] + r * Math.cos(deg * Math.PI / 180), CEN[1] + r * Math.sin(deg * Math.PI / 180)];
// brick Ziegelanteil, fe Feuertreppen, sign Schilder, pil Lisenen, arch Bogenfenster, ww Fensterbreite (Anteil der Achse),
// wh Fensterhöhe (Anteil des Geschosses), FL Geschosshöhe, bw Achsbreite, cor Gesims, lint Stürze/Sohlbänke, tank Wassertank,
// awn Markisen, lamp Kugellampen, bal Eisenbalkone (Putz-Altbau)
const MS = [
  { name: 'NY Backstein', at: [pol(300, 25), pol(330, 205)], bc: 0x93402c,
    brick: 1, fe: 0.88, sign: 0.1, pil: 0, arch: 0.04, ww: 0.56, wh: 0.55, FL: 3.2, bw: 1.55, cor: 0.92, lint: 0.95, tank: 0.5, awn: 0.5, lamp: 0, bal: 0 },
  { name: 'Tokio Neon', at: [pol(310, 105), pol(320, 285)], bc: 0x663a2e,
    brick: 0.06, fe: 0, sign: 1, pil: 0, arch: 0, ww: 0.84, wh: 0.5, FL: 3.4, bw: 2.0, cor: 0.03, lint: 0, tank: 0, awn: 0.08, lamp: 0, bal: 0 },
  { name: 'Loft', at: [pol(330, 155), pol(310, 335)], bc: 0xa65033,
    brick: 1, fe: 0.2, sign: 0.05, pil: 0.95, arch: 0.9, ww: 0.6, wh: 0.64, FL: 3.8, bw: 2.3, cor: 0.85, lint: 0.1, tank: 0.25, awn: 0, lamp: 0.85, bal: 0 },
  // Putz-Altbau (Julius, 2026-12-16): zwischen Brooklyn und Loft, nie bei Tokio. Pastellputz, schmale hohe Fenster mit
  // weißen Faschen (Sturz und Sohlbank), Stockwerksbänder, Kranzgesims, schwarze Eisenbalkone, gestreifte Markisen.
  { name: 'Altbau Putz', at: [pol(320, 180), pol(320, 0)], bc: 0x9e4630,
    brick: 0, fe: 0, sign: 0, pil: 0, arch: 0, ww: 0.42, wh: 0.62, FL: 3.3, bw: 1.5, cor: 1, lint: 1, tank: 0, awn: 0.9, lamp: 0, bal: 0.5 },
];
const NUM = ['brick', 'fe', 'sign', 'pil', 'arch', 'ww', 'wh', 'FL', 'bw', 'cor', 'lint', 'tank', 'awn', 'lamp', 'bal'];
const SIG = 150, JIT = 1.3;
const warp = (x, z) => [x + 38 * Math.sin(z * 0.012 + 1.3) + 18 * Math.sin((x + z) * 0.023), z + 38 * Math.sin(x * 0.011 + 0.4) + 18 * Math.cos((x - z) * 0.019)];
export function midStyleAt(x, z, jit = null) {
  const [wx, wz] = warp(x, z);
  const lg = MS.map((S, i) => Math.log(S.at.reduce((a, p) => a + Math.exp(-((wx - p[0]) ** 2 + (wz - p[1]) ** 2) / (SIG * SIG)), 1e-30)) + (jit ? jit[i] : 0));
  const mx = Math.max(...lg), w = lg.map((v) => Math.exp(v - mx)), sw = w.reduce((a, b) => a + b, 0);
  const o = { w: w.map((v) => v / sw), bc: [0, 0, 0] };
  for (const k of NUM) o[k] = 0;
  MS.forEach((S, i) => { const f = w[i] / sw; for (const k of NUM) o[k] += S[k] * f; const c = rgb(S.bc); for (let j = 0; j < 3; j++) o.bc[j] += c[j] * f; });
  return o;
}

// Schriftzeichen: 3×3 Zellen, mindestens 4 gesetzt
const glyph = (seed, k) => { let g = (hsh(seed, k, 17) * 512) | 0, n = 0; for (let i = 0; i < 9; i++) n += (g >> i) & 1; if (n < 4) g |= 0x0ba; return g; };

// ---------- Planung (Hauptthread) ----------
// q: Viereck (Kante 0 = Straßenfront), yb Erdgeschossboden, yg tiefster Geländepunkt, ht Wunschhöhe,
// info[i] = { open, ct, street } je Kante (ct = Oberkante des Nachbarhauses, street = liegt an der Straße)
export function planMid(q0, yb, yg, ht, hid, info) {
  const qi = [], inf = [];
  q0.forEach((p, i) => { const nx = q0[(i + 1) % q0.length]; if (Math.hypot(nx[0] - p[0], nx[1] - p[1]) > 0.05) { qi.push(p); inf.push(info ? info[i] : null); } });
  const n = qi.length;
  let cx = 0, cz = 0; for (const p of qi) { cx += p[0] / n; cz += p[1] / n; }
  const E = qi.map((a, i) => {
    const b = qi[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L;
    let nx = -tz, nz = tx; if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
    const I = inf[i], open = I ? (I.open ? 1 : 0) : 1;
    return { px: a[0], pz: a[1], tx, tz, nx, nz, L, open, street: open && I && I.street ? 1 : 0, ct: I && !I.open ? I.ct - yb : -1e9 };
  });
  let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9;
  for (const p of qi) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); bz0 = Math.min(bz0, p[1]); bz1 = Math.max(bz1, p[1]); }
  const h = (k) => hsh(hid, k, 91);
  const J = MS.map((S, i) => JIT * (hsh(hid, i, 511) - 0.5) * 2), P = midStyleAt(cx, cz, J);
  // Leitstil für Entscheidungen ohne Zwischenwert (Rahmenfarbe, Gesimsform), nach Gewicht gewürfelt
  let dom = 0, dv = -1; P.w.forEach((w, i) => { const v = w * (0.6 + 0.8 * h(3 + i)); if (v > dv) { dv = v; dom = i; } });
  // Weniger Backstein (Julius, 2026-12-17): gut die Hälfte der NY- und Loft-Häuser wird Putz-Altbau
  if ((dom === 0 || dom === 2) && h(40) < 0.55) { dom = 3; P.bal = Math.max(P.bal, 0.45); P.awn = Math.max(P.awn, 0.6); P.cor = Math.max(P.cor, 0.9); P.lint = 1; P.ww = Math.min(P.ww, 0.48); }
  const FL = P.FL, nF = Math.max(2, Math.round((ht - LOB - 0.6) / FL)), H = LOB + nF * FL;
  const pz = dom === 3, brick = dom !== 1 && !pz, arch = brick && h(9) < P.arch, pil = brick && h(8) < (arch ? Math.max(P.pil, 0.8) : P.pil), lint = pz || (!arch && h(12) < P.lint);
  // Stile klar getrennt (Julius, 2026-12-11): Tokio immer Fliesen mit Leuchtschildern, NY und Loft immer Backstein ohne Schilder, Feuertreppen nur NY
  const sigP = dom === 1 ? Math.max(P.sign, 0.7) : 0, feP = dom === 0 ? Math.max(P.fe, 0.7) : 0;
  const T = { mid: 1, id: hid, yb, yg, cx, cz, E, H, nF, FL, t0: [E[0].tx, E[0].tz], n0: [E[0].nx, E[0].nz], pil: pil ? 1 : 0, lint: lint ? 1 : 0 };
  T.w = P.w; T.style = MS[dom].name;
  if (brick) {
    const c = P.bc.map((v, k) => v + (h(20 + k) - 0.5) * 60);
    T.wall = near(BRICK_C, ID_BR, c); T.wall2 = near(BRICK_C, ID_BR, c.map((v) => v * 0.72));
    if (T.wall2 === T.wall) T.wall2 = ID_BR[6];
  } else { T.wall = ID_TI[Math.floor(h(2) * ID_TI.length)]; T.wall2 = T.wall; }
  T.base = brick ? STONE : T.wall;
  T.par = brick ? 0.55 : 0.85;
  T.coping = brick ? (lint || dom === 0 ? STONE : null) : ALU;
  T.cp = h(10) < P.cor ? (dom === 2 ? 0.35 : 0.6) : 0; T.ck = dom === 2 ? 1 : 0;
  T.cornMat = dom === 2 || h(13) < 0.55 ? CORN : STONE;
  T.trim = STONE;
  T.rec = lint ? 0.14 : pil ? 0.2 : 0.09;
  T.mull = pil || arch ? 1 : brick ? 0 : 2;
  T.frame = !brick ? ALU : dom === 0 && h(14) < 0.65 ? WHITE : IRON;
  T.gmix = brick ? 0.2 : 0.55;
  T.wh = FL * P.wh; T.sill = (FL - T.wh) * 0.5;
  T.shop = pil ? 0 : 1; T.shopGlass = brick ? GL1 : GL2; T.doorMat = brick ? WOOD : ALU;
  T.fascia = brick ? (h(15) < 0.5 ? AWNG : IRON) : SIGN[Math.floor(h(16) * SIGN.length)];
  T.ftext = !brick || h(17) < sigP ? (brick ? STONE : CREAM) : 0;
  if (pz) {
    const k = Math.floor(h(2) * PUTZ_C.length);
    T.wall = ID_PZ[0][k]; T.wall2 = ID_PZ[1][k]; T.base = STONE; T.par = 0.45; T.coping = null;
    T.cp = 0.6; T.ck = 0; T.cornMat = h(13) < 0.5 ? WHITE : T.wall2; T.trim = WHITE; T.rec = 0.16; T.mull = 3; T.frame = WHITE;
    T.gmix = 0.35; T.shopGlass = GL1; T.doorMat = WOOD; T.fascia = T.wall2; T.ftext = 0; T.putz = 1;
  }
  const lamp = pil && h(18) < P.lamp;
  const bw = P.bw;
  T.arch = arch ? 1 : 0;
  const pick = (k) => SIGN[Math.floor(h(k) * SIGN.length)];
  T.ed = E.map((e, i) => {
    if (e.L < 2.6) return null;
    const cm = pil ? 0.5 : 0.6, nb = Math.max(1, Math.round((e.L - 2 * cm) / bw)), b = (e.L - 2 * cm) / nb;
    const ww = Math.max(0.6, Math.min(b * P.ww, b - (pil ? 0.75 : 0.32)));
    const shop = e.street && T.shop;
    const rows = [];
    if (e.open && !shop) rows.push(pil ? [0.9, LOB - 0.75] : [1.0, LOB - 0.9]);
    for (let f = 0; f < nF; f++) { const y0 = LOB + f * FL + T.sill; if (y0 >= e.ct + 0.4) rows.push([y0, y0 + T.wh, f]); }
    const r = { ei: i, cm, nb, bw: b, ww, rows, shop, fe: [], bl: [], pan: [], awn: null, bal: [], lamps: lamp && e.street };
    if (!e.street) return r;
    // Eisenbalkone (Putz-Altbau): vor einer oder zwei Achsen, ab dem 2. Obergeschoss, Fenster dahinter wird Balkontür
    if (pz && nb >= 2) for (let k = 0; k < nb; k++) {
      if (h(130 + i * 29 + k) >= P.bal * 0.55) continue;
      const span = k + 1 < nb && h(131 + i * 29 + k) < 0.45 ? 2 : 1;
      for (let f = 1; f < nF; f++) if (h(132 + i * 29 + k * 3 + f * 7) < 0.5) r.bal.push({ k, span, f, s0: cm + k * b + 0.1, s1: cm + (k + span) * b - 0.1 });
      k += span;
    }
    // Feuertreppen über 2–3 Achsen (Podeste mindestens 2,7 m lang)
    if (h(30 + i) < feP) {
      const span = Math.max(2, Math.ceil(2.9 / b));
      if (nb >= span) {
        const starts = nb >= span * 2 + 3 ? [1, nb - 1 - span] : [Math.floor((nb - span) / 2)];
        for (const k of starts) { const sa = cm + k * b + 0.1, sb = cm + (k + span) * b - 0.1; r.fe.push({ sa, sb, Ls: Math.min(sb - sa - 0.6, FL * 0.9) }); }
      }
    }
    const hitFe = (s0, s1) => r.fe.some((f) => s1 > f.sa - 0.3 && s0 < f.sb + 0.3);
    // senkrechte Leuchtschilder an den Hausecken
    for (const end of [0, 1]) {
      if (e.L < 4.5 || h(40 + i * 4 + end) >= sigP * 0.85) continue;
      const s = end ? e.L - 0.45 : 0.45;
      if (hitFe(s - 0.2, s + 0.2)) continue;
      const f0 = Math.floor(h(41 + i * 4 + end) * 1.6), y0 = LOB + f0 * FL + 0.3;
      const y1 = H + T.par + (T.cp ? -1.1 : h(42 + i * 4 + end) * 1.8 - 0.3);
      if (y1 - y0 < 3) continue;
      const c1 = pick(43 + i * 4 + end), c2 = h(60 + i * 3 + end) < 0.55 ? CREAM : pick(61 + i * 3 + end);
      r.bl.push({ s, y0, y1, c1, c2: c2 === c1 ? CREAM : c2, c3: c2 === CREAM ? (h(62 + i) < 0.5 ? IRON : c1) : CREAM, seed: hid * 7 + i * 2 + end });
    }
    for (let k = 1; k < nb && r.bl.length < 4; k++) {
      if (h(100 + i * 23 + k) >= sigP * 0.32) continue;
      const s = cm + k * b;
      if (hitFe(s - 0.2, s + 0.2) || r.bl.some((B) => Math.abs(B.s - s) < 1.4)) continue;
      const f0 = Math.floor(h(101 + i * 23 + k) * 2), y0 = LOB + f0 * FL + 0.3, y1 = Math.min(H - 0.4, y0 + 3 + h(102 + i * 23 + k) * (H - y0));
      if (y1 - y0 < 2.6) continue;
      const c1 = pick(103 + i * 23 + k), c2 = h(104 + i * 23 + k) < 0.5 ? CREAM : pick(105 + i * 23 + k);
      r.bl.push({ s, y0, y1, c1, c2: c2 === c1 ? CREAM : c2, c3: c2 === CREAM ? c1 : CREAM, seed: hid * 7 + i * 41 + k * 3 });
    }
    // flache Werbetafeln vor einzelnen Stockwerken
    for (let f = 0; f < nF; f++) {
      if (h(80 + i * 13 + f) >= sigP * 0.8) continue;
      const span = 1 + Math.floor(h(81 + i * 13 + f) * Math.min(3, nb)), b0 = Math.floor(h(82 + i * 13 + f) * (nb - span + 1));
      const s0 = cm + b0 * b + 0.08, s1 = cm + (b0 + span) * b - 0.08;
      if (hitFe(s0, s1) || r.bl.some((B) => B.s > s0 - 0.25 && B.s < s1 + 0.25 && B.y1 > LOB + f * FL && B.y0 < LOB + (f + 1) * FL)) continue;
      const y0 = LOB + f * FL + 0.25, c1 = pick(83 + i * 13 + f);
      r.pan.push({ s0, s1, y0, y1: y0 + FL - 0.5, c1, c2: h(84 + i * 13 + f) < 0.6 ? CREAM : c1 === SIGN[1] ? IRON : SIGN[1], seed: hid * 31 + i * 11 + f });
    }
    // Markisen über den Läden (nicht unter der Fallleiter)
    if (shop && P.awn > 0.02) {
      const ac = (pz ? [SIGN[0], AWNG, SIGN[4], SIGN[0], SIGN[2]] : [AWNG, SIGN[0], IRON, SIGN[2], AWNG])[Math.floor(h(90 + i) * 5)];
      r.awn = Array.from({ length: nb }, (_, k) => (h(91 + i * 17 + k) < P.awn && !hitFe(cm + k * b, cm + (k + 1) * b) ? ac : 0));
    }
    return r;
  });
  // Dach: Treppenhaus-Aufbau, Klimageräte (Tokio), Wassertank (NY), Dach-Reklame (Tokio)
  const loc = (a, b) => [cx + T.t0[0] * a + T.n0[0] * b, cz + T.t0[1] * a + T.n0[1] * b];
  const inQ = (a, b, m) => { const [x, z] = loc(a, b); return E.every((e) => (x - e.px) * e.nx + (z - e.pz) * e.nz >= m); };
  let ex = 0;
  T.box = [];
  const tryBox = (w, d, ht2, mat, tries, k0) => {
    for (let t = 0; t < tries; t++) {
      const a = (h(k0 + t) - 0.5) * 16, b = (h(k0 + 40 + t) - 0.5) * 14, g = [a - w / 2, a + w / 2, b - d / 2, b + d / 2, ht2, mat];
      if (![[g[0], g[2]], [g[1], g[2]], [g[1], g[3]], [g[0], g[3]]].every(([u, v]) => inQ(u, v, 1.2))) continue;
      if (T.box.some((o) => !(g[1] < o[0] - 0.8 || g[0] > o[1] + 0.8 || g[3] < o[2] - 0.8 || g[2] > o[3] + 0.8))) continue;
      T.box.push(g); ex = Math.max(ex, ht2); return g;
    }
    return null;
  };
  tryBox(2.4, 2.6, 2.6, T.wall, 20, 200);
  if (dom === 1) for (let k = 0; k < 2 + Math.floor(h(5) * 3); k++) tryBox(1.0, 0.7, 0.8, ALU, 12, 300 + k * 20);
  if (h(6) < P.tank && h(97) < 0.4) {   // 60 % weniger Wassertanks (Julius, 2026-12-16)
    for (let t = 0; t < 20; t++) {
      const a = (h(400 + t) - 0.5) * 14, b = (h(440 + t) - 0.5) * 12, r = 1.25;
      if (![[a - r, b - r], [a + r, b - r], [a + r, b + r], [a - r, b + r]].every(([u, v]) => inQ(u, v, 1.0))) continue;
      if (T.box.some((o) => !(a + r < o[0] - 0.5 || a - r > o[1] + 0.5 || b + r < o[2] - 0.5 || b - r > o[3] + 0.5))) continue;
      T.tank = { a, b, r }; ex = Math.max(ex, 5.4); break;
    }
  }
  if (!T.tank && sigP > 0.45 && h(7) < sigP * 0.5) {
    let bi = -1; E.forEach((e, i) => { if (e.street && e.L > 6 && (bi < 0 || e.L > E[bi].L)) bi = i; });
    if (bi >= 0) {
      const hb = 2.2 + h(8) * 1.8;
      T.rb = { e: bi, s0: 1.0, s1: E[bi].L - 1.0, y0: H + 0.9, y1: H + 0.9 + hb, c1: pick(9), c2: CREAM, seed: hid * 13 + 5 };
      ex = Math.max(ex, 0.9 + hb);
    }
  }
  // Leuchtarten verteilen: Fahnen, Tafeln, Dach-Reklame, bunte Ladenblenden (Tokio)
  for (const r of T.ed) if (r) { for (const b of r.bl) glowBlade(b); for (const p of r.pan) glowPanel(p); }
  if (T.rb) glowPanel(T.rb);
  if (!brick && T.ftext) { const p = { c1: T.fascia, c2: T.ftext, seed: hid * 17 + 3 }; glowPanel(p); T.fascia = p.c1; T.ftext = p.c2; }
  T.ymax = H + Math.max(T.par + 1.6, ex) + 1;   // relativ zu yb (Leiter, Schilder, Tank)
  T.bb = [bx0 - 1.5, bz0 - 1.5, bx1 + 1.5, bz1 + 1.5];
  return T;
}

// ---------- Säule malen (m über yb); P(y0, y1, Material), spätere überschreiben, 0 = Luft ----------
let LW = 0, GT = 0, RT = 0, ST = 0;
export function midLOD(V) { LW = 0.5 / V; GT = Math.max(2 / 24, 1.01 / V); RT = Math.max(0.1, 1.01 / V); ST = Math.max(0.09, 1.01 / V); }

const BAY = { corner: true, bay: -1, u: 0, be: 9 };
function bayAt(ed, s) {
  BAY.corner = true; BAY.bay = -1; BAY.u = 0; BAY.be = 9;
  const r = s - ed.cm;
  if (r < 0 || r > ed.nb * ed.bw) return BAY;
  const b = Math.min(ed.nb - 1, Math.floor(r / ed.bw));
  BAY.corner = false; BAY.bay = b; BAY.u = r - (b + 0.5) * ed.bw; BAY.be = ed.bw / 2 - Math.abs(BAY.u);
  return BAY;
}

// Balkontür (Putz-Altbau): hinter einem Balkon reicht das Fenster bis zum Boden
const balAt = (ed, bay, f) => { for (const q of ed.bal) if (q.f === f && bay >= q.k && bay < q.k + q.span) return true; return false; };
const rowY0 = (T, ed, B, y0, f) => (ed.bal.length && !B.corner && balAt(ed, B.bay, f) ? y0 - T.sill + 0.05 : y0);
// Fenster: Laibung (Luft), Glas mit Rahmen und Sprossen; Bogenfenster oben gewölbt
function winCol(T, ed, B, v, y0, y1, P) {
  const hw = ed.ww / 2, au = Math.abs(B.u);
  if (B.corner || au >= hw || v >= T.rec + GT) return;
  const yt = T.arch ? y1 + Math.min(0.35, hw * 0.4) * (1 - (au / hw) ** 2) : y1;
  if (v < T.rec) { P(y0, yt, 0); return; }
  const fw = Math.max(0.05, LW);
  P(y0, yt, litM(hsh(T.id, B.bay * 13 + ed.ei * 211 + ((y0 * 3) | 0), 921) < 0.14, hsh(T.id, B.bay * 5 + ((y0 * 3) | 0), 3) < T.gmix ? GL2 : GL1));
  if (hw - au < fw) { P(y0, yt, T.frame); return; }
  P(y0, y0 + fw, T.frame); P(yt - fw, yt, T.frame);
  if (T.mull === 0) { const ym = (y0 + y1) / 2; P(ym - fw * 0.6, ym + fw * 0.6, T.frame); }
  else if (T.mull === 1) {
    if (Math.abs(au - hw / 3) < fw / 2) P(y0, yt, T.frame);
    for (let k = 1; k < 4; k++) { const yk = y0 + (y1 - y0) * k / 4; P(yk - fw / 2, yk + fw / 2, T.frame); }
  } else if (T.mull === 2) {
    const nm = Math.max(1, Math.round(ed.ww / 0.9)), pw = ed.ww / nm, r = B.u + hw;
    if (Math.abs(r - Math.round(r / pw) * pw) < fw / 2) P(y0, yt, T.frame);
    const ytr = y1 - 0.45; P(ytr - fw / 2, ytr + fw / 2, T.frame);
  }
  if (T.mull === 3) { if (au < fw / 2) P(y0, yt, T.frame); const ytr = y1 - (y1 - y0) * 0.28; P(ytr - fw / 2, ytr + fw / 2, T.frame); }
}
// Stürze und Sohlbänke (NY), Ziegelbögen über Bogenfenstern (Loft)
function trimOps(T, ed, B, P, out) {
  if (B.corner) return;
  const hw = ed.ww / 2, au = Math.abs(B.u), rise = Math.min(0.35, hw * 0.4);
  for (const [ya, y1, f] of ed.rows) {
    const y0 = rowY0(T, ed, B, ya, f);
    if (T.lint && au < hw + 0.1) { P(y1, y1 + 0.2, T.trim); P(y0 - 0.1, y0, T.trim); }
    if (T.putz && au < hw + 0.1 && au >= hw) P(y0, y1, T.trim);   // seitliche Faschen
    if (!out && T.arch && au < hw + 0.16) { const yb = au < hw ? y1 + rise * (1 - (au / hw) ** 2) : y1; P(yb, yb + 0.26, T.wall2); }
  }
}
// Ladenfront im Erdgeschoss: Schaufenster zwischen Pfeilern, Türen
function shopIn(T, ed, B, v, P) {
  if (B.corner || B.be < 0.2) return;
  const yt = 3.0, rec = 0.3;
  if (v < rec) { P(0.02, yt, 0); return; }
  if (v >= rec + GT) return;
  const fw = Math.max(0.05, LW), door = B.bay % 3 === 1 && Math.abs(B.u) < 0.5;
  P(0.02, yt, door ? T.doorMat : litM(hsh(T.id, B.bay + ed.ei * 211, 923) < 0.45, T.shopGlass));
  if (B.be < 0.2 + fw) P(0.02, yt, T.frame);
  P(0.02, 0.35, T.frame); P(2.35, 2.35 + fw, T.frame);
}

function inner(T, e, ed, v, s, P) {
  const H = T.H, Ht = H + T.par;
  P(T.yg - T.yb - 0.6, 0, T.base);
  P(0, H, T.wall);
  P(H - RT, H, ROOF);
  if (v < 0.3) { P(H, Ht, T.wall); if (T.coping) P(Ht - 0.1, Ht, T.coping); }
  if (!ed || v >= 0.3 + GT) return;
  const B = bayAt(ed, s);
  if (v < ST) {
    if (T.pil && e.open) P(0, 0.6, STONE);
    if (e.open && ed.shop && T.ftext === 0 && !B.corner) P(3.0, 3.75, T.fascia);
    trimOps(T, ed, B, P, false);
  }
  if (ed.shop) shopIn(T, ed, B, v, P);
  for (const [y0, y1, f] of ed.rows) winCol(T, ed, B, v, rowY0(T, ed, B, y0, f), y1, P);
}

// Schriftzug in einer Fläche (Vorderseite: s waagrecht, y senkrecht)
function textOps(s, s0, s1, y0, y1, seed, col, P) {
  const ch = Math.min(0.75, (y1 - y0) * 0.62), cell = ch / 3, pitch = ch * 1.3;
  const nc = Math.floor((s1 - s0 - 0.2 + pitch - ch) / pitch); if (nc < 1) return;
  const sx = (s0 + s1) / 2 - (nc * pitch - (pitch - ch)) / 2, r = s - sx;
  if (r < 0) return;
  const ci = Math.floor(r / pitch); if (ci >= nc) return;
  const lx = r - ci * pitch; if (lx >= ch) return;
  const cx = Math.min(2, Math.floor(lx / cell)), g = glyph(seed, ci), yc = (y0 + y1) / 2 + ch / 2;
  for (let ry = 0; ry < 3; ry++) if ((g >> (ry * 3 + cx)) & 1) P(yc - (ry + 1) * cell, yc - ry * cell, col);
}
// senkrechtes Leuchtschild (Fahne): steht rechtwinklig von der Wand ab, Zeichen untereinander auf beiden Seiten
function bladeOps(b, ov, s, P) {
  if (Math.abs(s - b.s) > 0.17 || ov > 1.25) return;
  if (ov < 0.15) { if (Math.abs(s - b.s) < 0.07) { P(b.y0 + 0.25, b.y0 + 0.4, IRON); P(b.y1 - 0.4, b.y1 - 0.25, IRON); } return; }
  const bu = ov - 0.15;
  P(b.y0, b.y1, b.c1);
  if (bu < 0.1 || bu > 1.0) return;
  P(b.y0 + 0.1, b.y1 - 0.1, b.c2);
  const r = bu - 0.19; if (r < 0 || r >= 0.72) return;
  const cx = Math.min(2, Math.floor(r / 0.24));
  for (let k = 0; ; k++) {
    const yt = b.y1 - 0.22 - k * 0.92; if (yt - 0.72 < b.y0 + 0.15) break;
    const g = glyph(b.seed, k);
    for (let ry = 0; ry < 3; ry++) if ((g >> (ry * 3 + cx)) & 1) P(yt - (ry + 1) * 0.24, yt - ry * 0.24, b.c3);
  }
}
// Feuertreppe: Podeste (Gitterrost) je Obergeschoss, Geländer, Konsolen, Zickzack-Treppen, Fallleiter, Dachleiter
const stT = (f, k, s) => (k % 2 === 0 ? (s - (f.sa + 0.3)) / f.Ls : (f.sb - 0.3 - s) / f.Ls);
function fireEscape(T, f, ov, s, P) {
  const D = 1.0, fw = Math.max(0.045, LW), FL = T.FL, nF = T.nF, Ht = T.H + T.par;
  if (ov > D || s < f.sa || s > f.sb) return;
  const grate = LW > 0.04 || frac(ov / 0.1) < 0.55;
  const edgeS = s - f.sa < fw || f.sb - s < fw, outer = ov > D - fw, inSt = ov >= 0.2 && ov <= 0.85;
  const lad = s >= f.sb - 0.65 && s <= f.sb - 0.15;   // Fallleiter-Schacht
  for (let k = 0; k < nF; k++) {
    const y = LOB + k * FL;
    let hole = false;
    if (inSt) {
      if (k > 0) { const t = stT(f, k - 1, s); if (t > 1 - 2.1 / FL && t <= 1) hole = true; }
      else if (lad && ov >= 0.4 && ov <= 0.8) hole = true;
    }
    if (!hole && grate) P(y - 0.07, y, IRON);
    if (outer || edgeS) {
      P(y + 0.93, y + 0.99, IRON); P(y + 0.47, y + 0.52, IRON);
      const al = outer ? s - f.sa : ov;
      if (frac(al / 0.15) * 0.15 < fw || (outer && edgeS)) P(y, y + 0.99, IRON);
    }
    const bs = Math.min(s - f.sa, f.sb - s);
    if (bs > 0.12 && bs < 0.12 + fw && ov < 0.8) { const yl = y - 0.7 + ov * 0.7 / 0.8; P(yl - 0.06, yl + 0.04, IRON); }
    if (k < nF - 1 && inSt) {
      const t = stT(f, k, s);
      if (t >= 0 && t <= 1) {
        const yl = y + t * FL;
        if (ov < 0.2 + fw || ov > 0.85 - fw) P(yl - 0.17, yl, IRON);
        if (ov > 0.85 - fw) P(yl + 0.86, yl + 0.92, IRON);
        const nT = Math.round(FL / 0.21), j = Math.min(nT - 1, Math.floor(t * nT)), ty = y + (j + 1) * FL / nT;
        P(ty - 0.05, ty, IRON);
      }
    }
  }
  // Fallleiter (endet 2,4 m über dem Gehweg), parallel zur Wand
  if (lad && Math.abs(ov - 0.6) < fw) {
    if (s - (f.sb - 0.65) < fw || f.sb - 0.15 - s < fw) P(2.4, LOB + 0.9, IRON);
    else for (let y = 2.6; y < LOB; y += 0.3) P(y, y + 0.04, IRON);
  }
  // Steigleiter vom obersten Podest über das Gesims aufs Dach
  const yT = LOB + (nF - 1) * FL, l0 = f.sa + 0.2, l1 = f.sa + 0.6;
  if (s >= l0 && s <= l1) {
    const rail = s - l0 < fw || l1 - s < fw;
    if (Math.abs(ov - 0.75) < fw) { if (rail) P(yT, Ht + 0.95, IRON); else for (let y = yT + 0.3; y < Ht + 0.8; y += 0.3) P(y, y + 0.04, IRON); }
    else if (rail && ov < 0.75) P(Ht + 0.9, Ht + 0.95, IRON);
  }
}
function cornice(T, ov, s, Ht, P) {
  const cp = T.cp, m = T.cornMat;
  if (T.ck === 0) {   // NY: gestuft, Zahnschnitt darunter
    const k = ov / cp;
    P(k > 0.66 ? Ht - 0.3 : k > 0.33 ? Ht - 0.5 : Ht - 0.75, Ht, m);
    if (k <= 0.4 && frac(s / 0.3) < 0.5) P(Ht - 0.95, Ht - 0.75, m);
  } else { P(Ht - 0.45, Ht, m); if (ov <= 0.12) P(Ht - 0.9, Ht - 0.45, T.wall); }   // Loft: Blechgesims auf Ziegel-Auskragung
}
function outer(T, e, ed, ie, v, s, P) {
  if (!e.open) return;
  const n = T.E.length, ov = -v, L = e.L, Ht = T.H + T.par;
  const pO = T.E[(ie + n - 1) % n].open, nO = T.E[(ie + 1) % n].open;
  const inS = (m) => s >= (pO ? -m : 0) && s <= (nO ? L + m : L);
  if (T.cp > 0 && ov <= T.cp && inS(T.cp)) cornice(T, ov, s, Ht, P);
  if (T.putz) {   // Gurtgesims über dem Erdgeschoss, schmale Stockwerksbänder
    if (ov <= 0.12 && inS(0.12)) P(LOB - 0.24, LOB - 0.04, T.trim);
    if (ov <= 0.05 && inS(0.05)) for (let f = 1; f < T.nF; f++) P(LOB + f * T.FL - 0.1, LOB + f * T.FL, T.wall2);
  }
  if (!ed) return;
  if (T.pil && ov <= 0.25 && inS(0.25)) P(0, 0.6, STONE);
  if (s < 0 || s > L) { if (T.pil && ov <= 0.2 && inS(0.2)) P(0, Ht - (T.cp ? 0.9 : 0), T.wall); return; }
  const B = bayAt(ed, s);
  if (T.pil && ov <= 0.2 && (B.corner || B.be < 0.25)) P(0.6, Ht - (T.cp ? 0.9 : 0), T.wall);
  if (T.lint && ov <= 0.08) trimOps(T, ed, B, P, true);
  if (!e.street) return;
  if (ed.shop && ov <= 0.15 && !B.corner && T.ftext) { P(3.0, 3.75, T.fascia); textOps(s, ed.cm, L - ed.cm, 3.0, 3.75, T.id * 3 + ie, T.ftext, P); }
  if (ed.awn && !B.corner && ed.awn[B.bay] && B.be > 0.06 && ov <= 1.1) {
    const y = 3.05 - 0.45 * ov / 1.1, c = T.putz && frac((s - ed.cm) / 0.25) < 0.5 ? CREAM : ed.awn[B.bay];
    P(y - 0.08, y, c); if (ov > 1.02) P(y - 0.32, y, c);
  }
  // Eisenbalkone: Bodenplatte, Konsolen, Geländer mit Stäben
  for (const q of ed.bal) if (s >= q.s0 && s <= q.s1 && ov <= 0.85) {
    const y = LOB + q.f * T.FL, fw = Math.max(0.045, LW), D = 0.85;
    P(y - 0.12, y + 0.02, IRON);
    const edgeS = s - q.s0 < fw || q.s1 - s < fw, out = ov > D - fw;
    if (out || edgeS) {
      P(y + 0.94, y + 1.02, IRON); P(y + 0.1, y + 0.16, IRON);
      const al = out ? s - q.s0 : ov;
      if (frac(al / 0.12) * 0.12 < fw || (out && edgeS)) P(y, y + 1.02, IRON);
    }
    if (ov < 0.55 && (Math.abs(s - q.s0 - 0.12) < fw || Math.abs(q.s1 - 0.12 - s) < fw)) { const yl = y - 0.5 + ov * 0.4 / 0.55; P(yl - 0.06, yl + 0.03, IRON); }
  }
  if (ed.lamps) for (let k = 1; k < ed.nb; k += 2) {
    const sk = ed.cm + k * ed.bw, ds = Math.abs(s - sk), fw = Math.max(0.05, LW);
    if (ds < fw && ov < 0.42) P(3.07, 3.13, IRON);
    const d = Math.hypot(ds, ov - 0.52); if (d < 0.17) { const hh = Math.sqrt(0.0289 - d * d); P(3.0 - hh, 3.0 + hh, CREAM); }
  }
  for (const p of ed.pan) if (ov <= 0.22 && s >= p.s0 && s <= p.s1) {
    P(p.y0, p.y1, p.c1); P(p.y0, p.y0 + 0.08, p.c2); P(p.y1 - 0.08, p.y1, p.c2);
    textOps(s, p.s0, p.s1, p.y0 + 0.1, p.y1 - 0.1, p.seed, p.c2, P);
  }
  for (const b of ed.bl) bladeOps(b, ov, s, P);
  for (const f of ed.fe) fireEscape(T, f, ov, s, P);
}
function roofOps(T, x, z, P) {
  const H = T.H, a = (x - T.cx) * T.t0[0] + (z - T.cz) * T.t0[1], b = (x - T.cx) * T.n0[0] + (z - T.cz) * T.n0[1];
  for (const g of T.box) if (a >= g[0] && a <= g[1] && b >= g[2] && b <= g[3]) { P(H, H + g[4], g[5]); P(H + g[4] - RT, H + g[4], ROOF); }
  const tk = T.tank;
  if (tk) {
    const da = a - tk.a, db = b - tk.b, d = Math.hypot(da, db), Hl = H + 1.8, lw = Math.max(0.1, LW);
    for (const [la, lb] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) if (Math.abs(da - la) < lw && Math.abs(db - lb) < lw) P(H, Hl, IRON);
    if (d < tk.r) { P(Hl - 0.12, Hl + 2.6, WOOD); P(Hl - 0.12, Hl, IRON); P(Hl + 0.6, Hl + 0.67, IRON); P(Hl + 1.6, Hl + 1.67, IRON); }
    if (d < tk.r + 0.12) P(Hl + 2.6, Hl + 2.6 + Math.max(RT, (1 - d / (tk.r + 0.12)) * 0.8), IRON);
  }
  const rb = T.rb;
  if (rb) {
    const e = T.E[rb.e], d = (x - e.px) * e.nx + (z - e.pz) * e.nz, s = (x - e.px) * e.tx + (z - e.pz) * e.tz;
    if (d >= 0.6 && d <= 0.85 && s >= rb.s0 && s <= rb.s1) {
      if (frac((s - rb.s0) / 1.6) < 0.1 || rb.s1 - s < 0.16) P(H, rb.y0, IRON);
      P(rb.y0, rb.y1, rb.c1); P(rb.y0, rb.y0 + 0.1, rb.c2); P(rb.y1 - 0.1, rb.y1, rb.c2);
      textOps(s, rb.s0, rb.s1, rb.y0 + 0.15, rb.y1 - 0.15, rb.seed, rb.c2, P);
    }
  }
}

export function midOps(T, x, z, P) {
  const E = T.E, n = E.length;
  let v = 1e9, ie = 0;
  for (let i = 0; i < n; i++) { const e = E[i], d = (x - e.px) * e.nx + (z - e.pz) * e.nz; if (d < v) { v = d; ie = i; } }
  if (v < -1.3) return;
  const e = E[ie], s = (x - e.px) * e.tx + (z - e.pz) * e.tz, ed = T.ed[ie];
  if (v >= 0) { inner(T, e, ed, v, s, P); if (v > 0.25) roofOps(T, x, z, P); }
  else outer(T, e, ed, ie, v, s, P);
}

// für Läden und Garagen (orte.js)
export { SIGN, CREAM, IRON, WHITE, ALU, GL1, GL2, STONE, WOOD, N as NEONID };
