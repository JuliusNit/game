// Läden und Garagen der neuen Welt (Julius, 2026-12-17), Voxel mit 24/m (Regel 5).
// • Läden im Erdgeschoss bestehender Häuser (alle Mittelhaus-Stile), das Haus bleibt stehen:
//   Autohaus (Glasfront, Autos im Schauraum, Schriftzug AUTOHAUS), Tuning (offene Rolltore, Auto auf der Hebebühne,
//   Schriftzug TUNING), Immobilienmakler (Schaufenster mit Aushängen, Schreibtische, Schriftzug IMMOBILIEN).
//   ladenOps malt über das fertige Haus (spätere Spannen gewinnen), deshalb unabhängig vom Haus-Stil.
// • Garagen (vorerst nur Optik): Garagenbauten mit offenen/geschlossenen Toren, Autos (normal und Tuner),
//   Reifenstapel; dazu offene Garage eines Einfamilienhauses (schneidet in das kleine Haus hinein).
// planLaden / planGarage rechnen nur Zahlen (Hauptthread → Worker), *Ops malen eine Säule (towerVox in hochhaus.js).
import { PALETTE, T as TX } from '../blocks.js';
import { FONT } from '../pixelfont.js';
import { SIGN, CREAM, IRON, WHITE, ALU, GL1, STONE, WOOD, NEONID } from './mittelhaus.js';

// ---------- Farben (freie IDs der neuen Welt: 94–96, 182, 183, 191, 221–223, 253) ----------
const reg = (id, color, extra = {}) => { PALETTE[id] = { color, ...extra }; return id; };
export const GLAS = reg(94, 0xa9cfe0, { group: 'glas' });            // durchsichtig (welt.js glasMat)
const FLOOR = reg(95, 0xdedcd5, { tile: TX.CONCRETE, jitter: 0.01 });  // heller Fliesenboden (Autohaus)
const TIRE = reg(96, 0x1c1d1f);
const DCON = reg(182, 0x5b5e62, { tile: TX.CONCRETE, jitter: 0.03 });  // Werkstatt-/Garagenboden
const TEAL = reg(183, 0x14897a);                                      // Makler-Schild
const GWALL = reg(221, 0xcdc4b2, { tile: TX.PLASTER, jitter: 0.03 });   // Garagen-Putz
const GROOF = reg(222, 0x5f6265, { tile: TX.CONCRETE });
const GDOOR = reg(223, 0xc4c8cb, { tile: TX.GDOOR });                 // geschlossenes Sektionaltor
const HAZ = reg(253, 0xf2c318, { tile: TX.STRIPES });                 // Warnstreifen an Torkanten
const [RED, YEL, BLUE, ORANGE, GREEN, PINK] = SIGN;
const LIGHT = NEONID(CREAM);                                          // Deckenlicht, nachts leuchtend

const hsh = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const frac = (x) => x - Math.floor(x);
const cl = (x, a, b) => Math.max(a, Math.min(b, x));

let LW = 0.5 / 24, GT = 2 / 24;
export function ortLOD(V) { LW = 0.5 / V; GT = Math.max(2 / 24, 1.01 / V); }

// ---------- Schrift (5×7, pixelfont.js) ----------
function textCol(str, sc, y0, p, s, P, mat) {
  const n = str.length, w = (n * 6 - 1) * p, x = s - (sc - w / 2);
  if (x < 0 || x >= w) return;
  const col = Math.floor(x / p), ci = Math.floor(col / 6), cx = col % 6;
  if (cx === 5) return;
  const g = FONT[str[ci]]; if (!g) return;
  for (let r = 0; r < 7; r++) if (g[r][cx] === '1') P(y0 + (6 - r) * p, y0 + (7 - r) * p, mat);
}
// Schild an der Wand: Grundplatte (0–0,16 m vor der Wand) mit Rand, erhabene Buchstaben (bis 0,24 m)
function signOps(g, ov, s, P) {
  if (!g || ov > 0.24 || s < g.s0 || s > g.s1) return;
  if (ov <= 0.16) {
    if (s - g.s0 < 0.07 || g.s1 - s < 0.07) { P(g.y0, g.y1, g.fg); return; }
    P(g.y0, g.y1, g.bg); P(g.y0, g.y0 + 0.06, g.fg); P(g.y1 - 0.06, g.y1, g.fg);
    return;
  }
  const n = g.text.length, p = Math.min((g.y1 - g.y0 - 0.2) / 7, (g.s1 - g.s0 - 0.4) / (n * 6 - 1));
  textCol(g.text, (g.s0 + g.s1) / 2, (g.y0 + g.y1) / 2 - 3.5 * p, p, s, P, g.fg);
}

// ---------- Autos ----------
// c: { x, z, hx, hz (Fahrtrichtung), y (Boden relativ zum Objekt), col, tuner, rim, stripe, lift }
export function carOps(c, x, z, P) {
  const dx = x - c.x, dz = z - c.z;
  if (Math.abs(dx) > 2.8 || Math.abs(dz) > 2.8) return;
  const a = dx * c.hx + dz * c.hz, b = -dx * c.hz + dz * c.hx, aa = Math.abs(a), ab = Math.abs(b), y = c.y;
  if (c.lift) {   // Hebebühne: vier gelbe Säulen, Tragarme unter dem Auto
    if (Math.abs(aa - 1.55) < 0.14 && Math.abs(ab - 1.3) < 0.14) { P(0, y + 0.55, YEL); return; }
    if (Math.abs(aa - 0.95) < 0.09 && ab < 1.3) P(y - 0.12, y, IRON);
  }
  const HL = c.tuner ? 2.2 : 2.15, HW = 0.88;
  if (c.tuner && a < -HL + 0.25 && a > -HL - 0.12 && ab < 0.86) P(y + 1.0, y + 1.07, c.wing);   // Heckflügel (steht hinten über)
  if (aa > HL || ab > HW) return;
  const ex = Math.max(0, aa - (HL - 0.35)), ez = Math.max(0, ab - (HW - 0.35));
  if (Math.hypot(ex, ez) > 0.35) return;
  const clr = c.tuner ? 0.1 : 0.2, hood = c.tuner ? 0.76 : 0.82, roof = c.tuner ? 1.24 : 1.36, R = c.tuner ? 0.33 : 0.32;
  // Kabine: Frontscheibe schräg, Dach, Heckscheibe
  let top = hood, glass = 0;
  if (ab < 0.76 && a > -1.2 && a < 0.95) {
    if (a > 0.35) { top = roof - (a - 0.35) / 0.6 * (roof - hood); glass = 1; }
    else if (a < -0.8) { top = roof - (-0.8 - a) / 0.4 * (roof - hood - 0.04); glass = 1; }
    else top = roof;
  }
  P(y + clr, y + top, c.col);
  if (top > hood + 0.02) {
    if (glass) P(y + hood, y + top - 0.02, GL1);
    else if (ab > 0.68 && Math.abs(a + 0.22) > 0.07) P(y + hood + 0.04, y + roof - 0.07, GL1);   // Seitenfenster, B-Säule
  }
  if (c.stripe && ab < 0.15) P(y + top - 0.03, y + top, c.stripe);                                  // Rallyestreifen
  if (aa > HL - 0.07) {
    if (ab > 0.42 && ab < 0.78) P(y + 0.55, y + 0.68, a > 0 ? CREAM : RED);                          // Scheinwerfer, Rücklichter
    if (a > 0 && ab < 0.36) P(y + 0.36, y + 0.56, IRON);                                             // Kühlergrill
  }
  if (c.tuner && ab > 0.83 && aa < 1.0) P(y + 0.06, y + 0.2, IRON);                                  // Seitenschweller
  if (c.tuner && aa > HL - 0.3 && aa < HL - 0.05 && ab < 0.86 && a < 0) {                          // Flügelstützen
    if (Math.abs(ab - 0.5) < 0.05) P(y + hood, y + 1.0, IRON);
  }
  // Räder mit Radhaus
  for (const ax of [1.35, -1.3]) {
    const da = a - ax;
    if (Math.abs(da) < R + 0.07 && ab > 0.55) {
      const yc = y + R, ha = Math.sqrt(Math.max(0, (R + 0.07) ** 2 - da * da));
      P(y + 0.001, yc + ha, 0);
      if (Math.abs(da) < R && ab > 0.6) {
        const h = Math.sqrt(R * R - da * da);
        P(yc - h, yc + h, TIRE);
        const rr = R * 0.62;
        if (ab > HW - 0.07 && Math.abs(da) < rr) { const hr = Math.sqrt(rr * rr - da * da); P(yc - hr, yc + hr, c.rim); if (Math.abs(da) < 0.05) P(yc - 0.05, yc + 0.05, IRON); }
      }
    }
  }
}
// Auto-Farben: normale Autos gedeckt, Tuner bunt mit Flügel, Streifen und farbigen Felgen
export function makeCar(x, z, hx, hz, y, seed, tuner) {
  const h = (k) => hsh(seed, k, 4711);
  const col = tuner ? [RED, YEL, BLUE, ORANGE, GREEN, PINK, WHITE, IRON][Math.floor(h(1) * 8)] : [WHITE, ALU, IRON, GL1, BLUE, WHITE, ALU, RED][Math.floor(h(1) * 8)];
  const c = { x, z, hx, hz, y, col, tuner: tuner ? 1 : 0, rim: ALU };
  if (tuner) {
    c.rim = [YEL, WHITE, IRON, ALU][Math.floor(h(2) * 4)];
    c.wing = col === IRON ? RED : IRON;
    if (h(3) < 0.55) c.stripe = col === WHITE ? BLUE : col === YEL || col === ORANGE ? IRON : WHITE;
  }
  return c;
}

// ---------- Läden ----------
const SHOP = {
  autohaus: { text: 'AUTOHAUS', W: 15, bg: IRON, fg: LIGHT, floor: FLOOR, frame: ALU },
  tuning: { text: 'TUNING', W: 11, bg: RED, fg: LIGHT, floor: DCON, frame: IRON },
  makler: { text: 'IMMOBILIEN', W: 10, bg: TEAL, fg: LIGHT, floor: WOOD, frame: IRON },
};
export const LADEN_MIN = { autohaus: 11, tuning: 8.5, makler: 9 };
// T: Haus (E: Kanten mit Innen-Normale), ei: Straßenkante; liefert Laden (an T.laden) samt Kreis-Punkt
export function planLaden(T, ei, kind, seed) {
  const e = T.E[ei], K = SHOP[kind];
  let dep = 0; for (const f of T.E) dep = Math.max(dep, (f.px - e.px) * e.nx + (f.pz - e.pz) * e.nz);
  const W = Math.min(e.L - 1.4, K.W), s0 = (e.L - W) / 2, s1 = s0 + W, sc = (s0 + s1) / 2, D = Math.min(9, dep - 2.5);
  const S = { kind, L: e.L, px: e.px, pz: e.pz, tx: e.tx, tz: e.tz, nx: e.nx, nz: e.nz, s0, s1, D, floor: K.floor, frame: K.frame, cars: [], gates: [] };
  S.flip = e.tx * -e.nz + e.tz * e.nx < 0;
  S.sign = { text: K.text, bg: K.bg, fg: K.fg, s0: s0 + 0.15, s1: s1 - 0.15, y0: 3.35, y1: 4.4 };
  const at = (s, v) => [e.px + e.tx * s + e.nx * v, e.pz + e.tz * s + e.nz * v];
  let door = sc;
  if (kind === 'autohaus') {
    const nc = cl(Math.floor(W / 4.8), 1, 3);
    for (let k = 0; k < nc; k++) {
      const s = s0 + (k + 0.5) * W / nc, an = (k % 2 ? -1 : 1) * 0.45, p = at(s, D / 2 + 0.2);
      const hx = e.tx * Math.cos(an) + e.nx * Math.sin(an), hz = e.tz * Math.cos(an) + e.nz * Math.sin(an);
      const podium = nc % 2 === 1 && k === (nc - 1) / 2;
      S.cars.push(makeCar(p[0], p[1], hx, hz, podium ? 0.1 : 0, seed * 7 + k, k === 1 || hsh(seed, k, 3) < 0.3));
      if (podium) S.pod = { x: p[0], z: p[1] };
    }
    S.door = [sc - 1.0, sc + 1.0];
  } else if (kind === 'tuning') {
    const two = W >= 8.5, gw = two ? Math.min(3.3, W * 0.4) : Math.min(3.4, W - 1.4);
    const cs = two ? [s0 + W * 0.28, s0 + W * 0.72] : [sc];
    cs.forEach((c, k) => {
      S.gates.push([c - gw / 2, c + gw / 2]);
      if (k === 0 && D >= 5.4) { const p = at(c, 2.9); const car = makeCar(p[0], p[1], e.nx, e.nz, 1.6, seed * 7 + k, true); car.lift = 1; S.cars.push(car); }
      else if (D >= 5.0) { const p = at(c, 2.7); S.cars.push(makeCar(p[0], p[1], -e.nx, -e.nz, 0, seed * 7 + k, true)); }
    });
    door = cs[0];
  } else {
    S.door = [sc - 0.55, sc + 0.55];
  }
  const r = at(door, -2.0);
  S.ring = { x: r[0], z: r[1] };
  return S;
}

function shopFront(S, v, s, y, P) {
  const fw = Math.max(0.05, LW), H = 3.2;
  if (S.kind === 'tuning') {
    const g = S.gates.find((q) => s >= q[0] && s <= q[1]);
    if (g) {
      if (v < 0.25 && (s - g[0] < 0.14 || g[1] - s < 0.14)) P(0, 2.85, HAZ);
      if (v < 0.25) P(2.85, H, IRON);
      else if (v < 0.6) P(2.85, 3.18, ALU);   // aufgerolltes Tor
      return;
    }
    if (v < 0.25) { P(0, H, IRON); P(2.9, 3.0, YEL); }
    return;
  }
  // Glasfront: Pfosten, Sockel- und Kopfrahmen, Tür
  const pitch = S.kind === 'autohaus' ? 2.3 : 1.6, W = S.s1 - S.s0, nk = Math.max(1, Math.round(W / pitch)), pw = W / nk;
  const r = s - S.s0, post = Math.abs(r - Math.round(r / pw) * pw) < fw || (S.door && (Math.abs(s - S.door[0]) < fw || Math.abs(s - S.door[1]) < fw || Math.abs(s - (S.door[0] + S.door[1]) / 2) < fw * 0.6));
  if (v < 0.1) { if (post) P(0, H, S.frame); return; }
  if (v >= 0.1 + GT) {
    // Aushänge (Makler): weiße Tafeln mit Haus-Bild hinter dem Glas
    if (S.kind === 'makler' && v < 0.4 + GT && v >= 0.4 && !(S.door && s > S.door[0] - 0.2 && s < S.door[1] + 0.2)) {
      const bx = r - (Math.floor(r / pw) + 0.5) * pw, ax = Math.abs(bx);
      if (ax < 0.38) {
        P(1.0, 2.05, WHITE);
        if (ax < 0.3) P(1.12, 1.16, IRON);
        if (ax < 0.2) P(1.28, 1.58, [GREEN, BLUE, ORANGE][Math.floor(frac(r / pw / 3) * 3)]);
        if (ax < 0.3) P(1.58, 1.58 + (0.3 - ax) * 0.9, RED);
        if (ax < 0.05) P(1.33, 1.45, WHITE);
      }
    }
    return;
  }
  if (post) { P(0, H, S.frame); return; }
  P(0, 0.12, S.frame); P(H - 0.15, H, S.frame);
  P(0.12, H - 0.15, GLAS);
  if (S.door && s > S.door[0] && s < S.door[1] && Math.abs(Math.abs(s - (S.door[0] + S.door[1]) / 2) - 0.12) < fw) P(0.95, 1.85, ALU);   // Türgriffe
}

export function ladenOps(S, x, z, P) {
  const dx = x - S.px, dz = z - S.pz, v = dx * S.nx + dz * S.nz, s = dx * S.tx + dz * S.tz;
  if (v < 0 && v > -0.3 && s > 0 && s < S.L) P(2.95, 3.75, 0);   // alte Ladenblende des Hauses über die ganze Front weg
  if (s < S.s0 - 0.25 || s > S.s1 + 0.25 || v < -1.3 || v > S.D + 0.25) return;
  const H = 3.2, ins = s >= S.s0 && s <= S.s1;
  if (v < 0) {
    if (ins) P(0.03, 3.34, 0);   // Markisen, Lampen, Leitern, Ladenblenden des Hauses weg
    signOps(S.sign, -v, S.flip ? S.L - s : s, P);
    return;
  }
  if (!ins || v > S.D) { P(0, H + 0.12, v < 0.3 ? S.frame : WHITE); return; }   // Laibung, Innenwände
  P(-0.06, 0, S.floor); P(0, H, 0); P(H, H + 0.12, WHITE);
  if (v > 0.8 && v < S.D - 0.3 && frac((v - 0.8) / 2.4) < 0.07 && s > S.s0 + 0.5 && s < S.s1 - 0.5) P(H - 0.05, H, LIGHT);
  const W = S.s1 - S.s0, sc = (S.s0 + S.s1) / 2;
  if (S.kind === 'autohaus') {
    if (S.pod && Math.hypot(x - S.pod.x, z - S.pod.z) < 2.6) P(0, 0.1, ALU);
    if (v > S.D - 1.4 && v < S.D - 0.7 && Math.abs(s - sc) < 1.3) { P(0, 1.05, WHITE); P(1.05, 1.1, IRON); }   // Theke
  } else if (S.kind === 'tuning') {
    if (v > S.D - 0.6 && s > S.s0 + 0.4 && s < S.s0 + Math.min(4, W * 0.4)) {                               // Werkzeugwagen
      P(0, 1.0, RED); P(0.98, 1.04, IRON);
      if (v < S.D - 0.55) { P(0.32, 0.35, IRON); P(0.64, 0.67, IRON); }
    }
    const tx = S.s1 - 0.8, tv = S.D - 0.8;
    if (Math.hypot(s - tx, v - tv) < 0.34) P(0, 0.9, TIRE);                                                    // Reifenstapel
    if (Math.hypot(s - tx + 0.75, v - tv) < 0.34) P(0, 0.45, TIRE);
  } else {
    for (const k of [-1, 1]) {   // Schreibtische mit Stuhl
      const ds = s - (sc + k * W / 4), dv = v - S.D * 0.55;
      if (Math.abs(ds) < 0.8 && Math.abs(dv) < 0.4) { P(0.7, 0.76, WHITE); if (Math.abs(ds) > 0.72 && Math.abs(dv) > 0.32) P(0, 0.7, IRON); }
      if (Math.abs(ds) < 0.25 && Math.abs(dv - 0.75) < 0.25) { P(0.4, 0.47, IRON); if (dv > 0.92) P(0.47, 0.95, IRON); if (Math.abs(ds) < 0.05 && Math.abs(dv - 0.75) < 0.05) P(0, 0.4, IRON); }
    }
  }
  for (const c of S.cars) carOps(c, x, z, P);
  if (v < 0.75) shopFront(S, v, s, 0, P);
}

// ---------- Garagen ----------
// G: { o (vorne links), t (entlang der Front), n (in die Tiefe), L, D, H, Hd (Torhöhe), doors [{s0, s1, open}],
//      part (Trennwände zwischen den Toren), sign, band (Farbstreifen über den Toren), bench (Werkbank hinten) }
export function planGarage(o, t, n, L, D, H, Hd, doors, extra = {}) {
  const G = { o, t, n, L, D, H, Hd, doors, ...extra };
  G.flip = t[0] * -n[1] + t[1] * n[0] < 0;   // Schrift von vorn gesehen nicht spiegeln
  if (extra.sign) { const hw = Math.min(L / 2 - 0.4, 4.8); G.sign = { text: extra.sign, bg: IRON, fg: LIGHT, s0: L / 2 - hw, s1: L / 2 + hw, y0: Hd + 0.3, y1: H - 0.25 }; }
  if (extra.band) G.band = ORANGE;
  return G;
}
function garOps(G, x, z, P) {
  const dx = x - G.o[0], dz = z - G.o[1], u = dx * G.t[0] + dz * G.t[1], w = dx * G.n[0] + dz * G.n[1];
  if (u < -0.3 || u > G.L + 0.3 || w < -0.3 || w > G.D + 0.3) return;
  const H = G.H, Hd = G.Hd, wt = 0.25, Hp = H + 0.35;
  if (u < 0 || u > G.L || w > G.D || w < 0) {   // Dachüberstand, Schild und Farbband vor der Front
    P(H - 0.18, H, IRON);
    if (w < 0) {
      if (G.sign) signOps(G.sign, -w, G.flip ? G.L - u : u, P);
      if (G.band && -w < 0.12 && u >= 0 && u <= G.L) P(Hd + 0.12, Hd + 0.32, G.band);
    }
    return;
  }
  P(G.yf, 0, STONE);
  const door = w < wt ? G.doors.find((d) => u >= d.s0 && u <= d.s1) : null;
  if (u < wt || u > G.L - wt || w > G.D - wt || (w < wt && !door)) { P(0, Hp, G.wall || GWALL); P(Hp - 0.06, Hp, IRON); return; }
  P(-0.05, 0, DCON);
  P(H - 0.22, H, GROOF);
  if (door) {
    P(Hd, Hp, G.wall || GWALL); P(Hp - 0.06, Hp, IRON);
    if (!door.open && w > 0.08) P(0, Hd, GDOOR);
    if (door.open && w < wt && (u - door.s0 < 0.1 || door.s1 - u < 0.1)) P(0, Hd, ALU);   // Zarge
    return;
  }
  // innen
  if (G.part) for (let k = 1; k < G.doors.length; k++) { const pb = (G.doors[k - 1].s1 + G.doors[k].s0) / 2; if (Math.abs(u - pb) < 0.08) { P(0, H - 0.22, G.wall || GWALL); return; } }
  for (const d of G.doors) if (d.open && u >= d.s0 && u <= d.s1 && w < wt + 0.35) P(Hd, Hd + 0.3, ALU);   // aufgerolltes Tor
  if (G.lit && frac((w - 1) / 2.5) < 0.06 && u > 0.6 && u < G.L - 0.6) P(H - 0.27, H - 0.22, LIGHT);
  if (G.bench && w > G.D - wt - 0.65) {   // Werkbank, Regal, Reifen an der Rückwand
    const k = Math.floor(u / 2.2), f = frac(u / 2.2);
    if (f > 0.08 && f < 0.92) {
      const m = hsh(G.seed || 0, k, 61);
      if (m < 0.4) { P(0, 0.9, WOOD); P(0.9, 0.95, IRON); }
      else if (m < 0.7) { P(0, 1.0, RED); P(0.3, 0.33, IRON); P(0.63, 0.66, IRON); }
      else if (Math.abs(f - 0.5) < 0.18) P(0, 0.88, TIRE);
    }
  }
}
// offene Garage eines Einfamilienhauses: Tor auf, Innenraum frei, Boden (kleinhaus.js Koordinaten u, w)
function roomOps(R, x, z, P) {
  const dx = x - R.o[0], dz = z - R.o[1], u = dx * R.t[0] + dz * R.t[1], w = dx * R.n[0] + dz * R.n[1];
  if (u < R.u0 || u > R.u1 || w < -0.62 || w > R.d - 0.25) return;
  if (w < 0.25) { if (u > R.dc - R.dw / 2 && u < R.dc + R.dw / 2) P(0.1, 2.25, 0); return; }
  if (u < R.u0 + 0.25 || u > R.u1 - 0.25) return;
  P(0.04, 0.1, DCON); P(0.1, 2.3, 0);
  if (frac((w - 1) / 2.5) < 0.08 && w < R.d - 0.6) P(2.25, 2.3, LIGHT);
}

// Deko-Objekt: { deko: 1, yb, yg, ymax, bb, gar: [G], cars: [c], rooms: [R], tires: [[x, z, n]] }
export function dekoOps(T, x, z, P) {
  if (T.rooms) for (const R of T.rooms) roomOps(R, x, z, P);
  if (T.gar) for (const G of T.gar) garOps(G, x, z, P);
  if (T.tires) for (const [tx, tz, n] of T.tires) if (Math.hypot(x - tx, z - tz) < 0.34) P(0, n * 0.22, TIRE);
  if (T.cars) for (const c of T.cars) carOps(c, x, z, P);
}
// Rahmen eines Deko-Objekts aus Punkten (Bounding Box), Höhen relativ zu yb
export function finishDeko(T) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  const add = (x, z, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); };
  let top = 2;
  for (const G of T.gar || []) {
    for (const [u, w] of [[0, 0], [G.L, 0], [G.L, G.D], [0, G.D]]) add(G.o[0] + G.t[0] * u + G.n[0] * w, G.o[1] + G.t[1] * u + G.n[1] * w, 0.8);
    top = Math.max(top, G.H + 0.5 + (G.sign ? 0.3 : 0));
    G.yf = Math.min(-0.3, T.yg - T.yb - 0.3);
  }
  for (const R of T.rooms || []) for (const [u, w] of [[R.u0, -0.7], [R.u1, -0.7], [R.u1, R.d], [R.u0, R.d]]) add(R.o[0] + R.t[0] * u + R.n[0] * w, R.o[1] + R.t[1] * u + R.n[1] * w, 0.2);
  for (const c of T.cars || []) { add(c.x, c.z, 2.5); top = Math.max(top, c.y + 1.6); }
  for (const t of T.tires || []) add(t[0], t[1], 0.5);
  T.bb = [x0, z0, x1, z1]; T.ymax = top + 0.5;
  return T;
}

// ---------- Fassade bis zum Hofboden (Julius, 2026-12-18) ----------
// d: Kante (px, pz, tx, tz, nx innen), L, y (Hofboden relativ zum Erdgeschoss, negativ). Wand und Fensterreihen
// im Raster des Hauses von y bis 0, Fenster mit Laibung, Rahmen und Fensterbank; unten eine Hoftür je Kante.
export function downSpec(T, d) {
  if (T.mid) {
    const ed = T.ed.find((e) => e), bw = ed ? ed.bw : 1.6, ww = ed ? ed.ww : 0.9;
    Object.assign(d, { wall: T.wall, frame: T.frame, glass: T.shopGlass || GL1, trim: T.lint ? T.trim : 0, FL: T.FL, wh: T.wh, bw, ww });
  } else {
    const tr = T.tiers[0];
    Object.assign(d, { wall: tr.stone, frame: tr.frame, glass: tr.glass, trim: 0, FL: 3.4, wh: 2.0, bw: 1.8, ww: 1.2 });
  }
  const nb = Math.max(1, Math.round((d.L - 1.2) / d.bw));
  d.cm = (d.L - nb * d.bw) / 2; d.nb = nb; d.door = Math.floor(nb / 2);
  return d;
}
export function downOps(d, x, z, P) {
  const dx = x - d.px, dz = z - d.pz, v = dx * d.nx + dz * d.nz, s = dx * d.tx + dz * d.tz;
  if (v < -0.12 || v > 0.35 || s < 0 || s > d.L) return;
  if (v < 0) {   // Fensterbänke
    if (!d.trim) return;
    const r = s - d.cm, k = Math.floor(r / d.bw), u = r - (k + 0.5) * d.bw;
    if (k < 0 || k >= d.nb || Math.abs(u) > d.ww / 2 + 0.1) return;
    for (let f = 1; ; f++) { const y0 = -f * d.FL + (d.FL - d.wh) / 2; if (y0 < d.y + 0.4) break; if (k === d.door && y0 < d.y + 2.5) continue; P(y0 - 0.1, y0, d.trim); P(y0 + d.wh, y0 + d.wh + 0.2, d.trim); }
    return;
  }
  P(d.y - 0.3, 0, d.wall);
  const r = s - d.cm, k = Math.floor(r / d.bw), u = r - (k + 0.5) * d.bw, au = Math.abs(u);
  if (k < 0 || k >= d.nb || v > 0.12 + GT) return;
  const fw = Math.max(0.05, LW), hw = d.ww / 2;
  if (k === d.door && au < 0.55) {   // Hoftür unten
    if (v < 0.12) P(d.y, d.y + 2.15, 0);
    else P(d.y, d.y + 2.15, 0.55 - au < fw ? d.frame : WOOD);
  }
  if (au >= hw) return;
  for (let f = 1; ; f++) {
    const y0 = -f * d.FL + (d.FL - d.wh) / 2, y1 = y0 + d.wh;
    if (y0 < d.y + 0.4) break;
    if (k === d.door && y0 < d.y + 2.5) continue;
    if (v < 0.12) { P(y0, y1, 0); continue; }
    P(y0, y1, d.glass);
    if (hw - au < fw || au < fw * 0.6) P(y0, y1, d.frame);
    P(y0, y0 + fw, d.frame); P(y1 - fw, y1, d.frame);
  }
}
