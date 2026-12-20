// Laden-Innenräume (Bank, Tuning-Shop, Autohaus, Waffenladen, Möbelhaus) und die Spielfigur.
// Alles in 16 Voxel pro Meter (0,0625 m) – exakt die Auflösung des Spielerautos.
// Raum: x −6..6 m, z −5..5 m (Rückwand hinten bei z = −5, vorne offen), Boden bei y = 0.
// Gitter-Indizes: ix = (x + 6)·16, iz = (z + 5)·16, iy = y·16 + 1 (iy 0 = Bodenplatte).
// Rückwand x/z 0..3 (Innenseite z = −4,75 m), Seitenwände x 0..3 und 188..191, Decke iy 93..96.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup, hash3 } from './voxel.js';
import { FONT } from './pixelfont.js';

const F = 1 / 16;
const GX = 192, GY = 97, GZ = 160;
const OFF = [-6, -F, -5];
const WI = 4, WX0 = 4, WX1 = GX - 5, CY = 93; // Innenkanten: Rückwand z, Seitenwände x, Decke y

// ---------- Palette mit Namen ----------
function makePalette() {
  const pal = [null];
  const ids = {};
  const c = (name, color, extra = {}) => { if (ids[name]) return ids[name]; ids[name] = pal.length; pal.push({ color, jitter: 0.04, ...extra }); return ids[name]; };
  return { pal, c };
}


// ---------- Bau-Werkzeuge (alle Koordinaten in Gitter-Indizes) ----------
function tools(g) {
  const B = (x0, y0, z0, x1, y1, z1, id) => g.box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), id);
  const S = (x, y, z, id) => g.set(x, y, z, id);
  const E = (x, y, z) => g.get(x, y, z);
  // Zylinder (Mittelpunkte dürfen halbzahlig sein); rin = Innenradius für Ringe
  const cylY = (cx, cz, r, y0, y1, id, rin = -1) => {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      if (d <= r && d > rin) for (let y = y0; y <= y1; y++) S(x, y, z, typeof id === 'function' ? id(x, y, z, d) : id);
    }
  };
  const cylX = (cy, cz, r, x0, x1, id, rin = -1) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
      const d = Math.hypot(y + 0.5 - cy, z + 0.5 - cz);
      if (d <= r && d > rin) for (let x = x0; x <= x1; x++) S(x, y, z, typeof id === 'function' ? id(x, y, z, d) : id);
    }
  };
  const cylZ = (cx, cy, r, z0, z1, id, rin = -1) => {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r && d > rin) for (let z = z0; z <= z1; z++) S(x, y, z, typeof id === 'function' ? id(x, y, z, d) : id);
    }
  };
  // Linie zwischen zwei Punkten (Dicke 1 Voxel)
  const line = (a, b, id) => {
    const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]))) + 1;
    for (let i = 0; i <= n; i++) { const t = i / n; S(Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t), id); }
  };
  // Ellipsoid
  const ell = (cx, cy, cz, rx, ry, rz, id) => {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
      const q = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2;
      if (q <= 1) S(x, y, z, typeof id === 'function' ? id(x, y, z, q) : id);
    }
  };
  // Schrift auf einer Wand: face 'z' = Buchstaben stehen in der x-y-Ebene, erhaben nach +z;
  // face 'x+' / 'x−' = auf der linken/rechten Seitenwand. (x, y) = linke obere Ecke.
  const text = (str, x, y, z, s, id, depth = 1, face = 'z') => {
    let cx = 0;
    for (const ch of str) {
      const m = FONT[ch] || FONT[' '];
      for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) if (m[r][col] === '1') {
        for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) for (let d = 0; d < depth; d++) {
          const u = cx + col * s + a, v = y - r * s - b;
          if (face === 'z') S(x + u, v, z + d, id);
          else if (face === 'x+') S(z + d, v, x - u, id);  // linke Wand (zeigt nach +x): x = Start in z, z = Wand-x, Lesefluss nach −z
          else S(z - d, v, x + u, id);                     // rechte Wand (zeigt nach −x): Lesefluss nach +z
        }
      }
      cx += 6 * s;
    }
  };
  return { B, S, E, cylY, cylX, cylZ, line, ell, text };
}

// ---------- Wiederkehrende Möbel und Deko ----------
function decor(g, T, c) {
  const { B, S, cylY, cylZ, cylX, ell, line } = T;
  const leaf = [c('leaf1', 0x2f7a2a, { jitter: 0.14 }), c('leaf2', 0x3f9a35, { jitter: 0.14 }), c('leaf3', 0x24602a, { jitter: 0.12 })];
  const stem = c('stem', 0x4d6b2a, { jitter: 0.08 });
  const potC = c('pot', 0xa0522d, { jitter: 0.06 }), potD = c('potDark', 0x7e3f22, { jitter: 0.05 }), soil = c('soil', 0x3a2a1c, { jitter: 0.12 });
  // Topfpflanze: Terrakotta-Topf mit Rand, Erde, Stängel mit Blättern (Seed = Form)
  const plant = (cx, cz, seed = 1, h = 26) => {
    const r = 5;
    cylY(cx, cz, r, 1, 9, (x, y, z, d) => (d > r - 1.2 ? potC : soil), -1);
    cylY(cx, cz, r - 1.2, 1, 9, soil);
    cylY(cx, cz, r + 1, 10, 11, potD, r - 0.6);
    cylY(cx, cz, r, 1, 1, potD); // Fuß
    const n = 7 + Math.floor(hash3(seed, 1, 2) * 4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash3(seed, i, 3) * 1.2;
      const len = 6 + hash3(seed, i, 4) * 7;
      const top = 14 + hash3(seed, i, 5) * (h - 14);
      const ex = cx + Math.cos(a) * len, ez = cz + Math.sin(a) * len;
      line([cx, 10, cz], [ex, top, ez], stem);
      // Blatt: flaches, länglich ausgerichtetes Ellipsoid am Ende
      const lx = ex + Math.cos(a) * 2.5, lz = ez + Math.sin(a) * 2.5;
      ell(lx, top + 1, lz, 3.2, 1.6, 3.2, (x, y, z, q) => leaf[Math.floor(hash3(x * 3 + seed, y, z) * 3)]);
    }
    ell(cx, h - 2, cz, 3, 3, 3, leaf[0]);
  };
  // Deckenleuchte: Alu-Rahmen, eingelassenes Leuchtfeld (iy 92 Rahmen, Leuchtfeld in der Decke)
  const alu = c('alu', 0xb9bec4, { jitter: 0.03 }), lamp = c('lamp', 0xfff3d6, { group: 'glow', jitter: 0.01 });
  const ceilingLight = (x0, z0, w = 16, d = 8) => {
    B(x0 - 1, CY - 1, z0 - 1, x0 + w, CY - 1, z0 + d, alu);
    B(x0, CY - 1, z0, x0 + w - 1, CY, z0 + d - 1, 0);
    B(x0, CY, z0, x0 + w - 1, CY, z0 + d - 1, lamp);
    for (let x = x0 + 3; x < x0 + w - 1; x += 4) B(x, CY - 1, z0, x, CY - 1, z0 + d - 1, alu); // Raster
  };
  // Absperrpfosten (Chrom) mit Kordel zwischen zwei Pfosten
  const chrome = c('chrome', 0xd0d5db, { jitter: 0.03 }), chromeD = c('chromeD', 0x8f959c, { jitter: 0.03 });
  const post = (x, z) => { cylY(x + 0.5, z + 0.5, 3.6, 1, 1, chromeD); cylY(x + 0.5, z + 0.5, 1.2, 2, 15, chrome); cylY(x + 0.5, z + 0.5, 1.8, 16, 17, chrome); };
  const rope = (x0, x1, z, id) => { for (let x = x0 + 2; x <= x1 - 2; x++) { const t = (x - x0) / (x1 - x0); S(x, Math.round(15 - Math.sin(t * Math.PI) * 4), z, id); } };
  // Reifen, Achse entlang z (stehend, zur Kamera); Profil-Rillen 3D
  const rub = c('rubber', 0x1b1b1c, { jitter: 0.05 }), rubD = c('rubberD', 0x0f0f10, { jitter: 0.03 }), rimC = c('rimSilver', 0xc4c8ce, { jitter: 0.03 }), rimD = c('rimDark', 0x55595e, { jitter: 0.03 });
  const tireZ = (cx, cy, z0, R = 5.4, w = 4, rimCol = rimC) => {
    cylZ(cx, cy, R, z0, z0 + w - 1, (x, y, z, d) => {
      if (d > R - 0.9) { const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx); return (Math.floor((a + Math.PI) / (Math.PI * 2) * 22) + (z - z0 > w / 2 - 1 ? 1 : 0)) % 2 ? rub : rubD; }
      if (d > R * 0.66) return rub;
      return rimCol;
    });
    cylZ(cx, cy, R * 0.66, z0 + w - 1, z0 + w - 1, (x, y, z, d) => { // Felgenstern vorn, leicht vertieft
      if (d < 1.2) return rimD;
      const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
      return Math.abs(Math.sin(a * 2.5)) < 0.45 || d > R * 0.66 - 0.8 ? rimCol : 0;
    });
  };
  // Reifen liegend (Achse y)
  const tireY = (cx, cz, y0, R = 5.4, h = 4) => {
    cylY(cx, cz, R, y0, y0 + h - 1, (x, y, z, d) => (d > R - 0.9 && (y - y0) % 2 === 1 ? rubD : rub), R * 0.6);
  };
  // Stuhl (Kunstleder), Lehne zeigt nach −z/+z
  const chair = (x, z, col, back = -1) => {
    const leg = c('chairLeg', 0x2a2c30, { jitter: 0.03 });
    for (const [dx, dz] of [[0, 0], [6, 0], [0, 6], [6, 6]]) B(x + dx, 1, z + dz, x + dx, 7, z + dz, leg);
    B(x, 8, z, x + 6, 8, z + 6, leg); B(x, 9, z, x + 6, 9, z + 6, col);
    const bz = back < 0 ? z : z + 6;
    B(x, 10, bz, x + 6, 17, bz, col); B(x + 1, 18, bz, x + 5, 18, bz, col);
  };
  // Bildschirm mit Standfuß, Bildschirm zeigt nach +z (face 1) oder −z (face −1)
  const black = c('black', 0x16171a, { jitter: 0.03 }), screen = c('screen', 0x6fb7ff, { group: 'glow', jitter: 0.04 });
  const monitor = (x, y, z, face = 1, w = 8, h = 5) => {
    B(x + w / 2 - 2, y, z, x + w / 2 + 1, y, z + 2, black); B(x + w / 2 - 1, y + 1, z + 1, x + w / 2, y + 2, z + 1, black);
    B(x, y + 3, z + 1, x + w - 1, y + 3 + h, z + 1, black);
    B(x + 1, y + 4, z + 1 + face, x + w - 2, y + 2 + h, z + 1 + face, face > 0 ? screen : black);
  };
  return { plant, ceilingLight, post, rope, tireZ, tireY, chair, monitor, ids: { alu, lamp, chrome, chromeD, rub, rubD, rimC, rimD, black, screen } };
}

// Bodenplatte mit Muster (1 Pixel = 1 Voxel = 0,0625 m)
function floorPattern(g, fn) { for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) g.set(x, 0, z, fn(x, z)); }
// Wände: fn(a, y, side) mit a = Lauf entlang der Wand, side 'b' (hinten), 'l', 'r'; Decke mit id ceil
function wallPattern(g, fn, ceil) {
  for (let y = 1; y < CY; y++) {
    for (let x = 0; x < GX; x++) for (let z = 0; z < WI; z++) g.set(x, y, z, fn(x, y, 'b', WI - 1 - z));
    for (let z = WI; z < GZ; z++) for (let d = 0; d < 4; d++) { g.set(d, y, z, fn(z, y, 'l', 3 - d)); g.set(GX - 1 - d, y, z, fn(z, y, 'r', 3 - d)); }
  }
  for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) for (let y = CY; y < GY; y++) g.set(x, y, z, ceil);
}
// Sockelleiste (erhaben, 1 Voxel vor der Wand) und optional Abschlussleiste
function skirting(T, id, h = 4, rail = 0, railId = id) {
  const { B } = T;
  B(WX0, 1, WI, WX1, h, WI, id); B(WX0, 1, WI, WX0, h, GZ - 1, id); B(WX1, 1, WI, WX1, h, GZ - 1, id);
  if (rail) { B(WX0, rail, WI, WX1, rail + 1, WI, railId); B(WX0, rail, WI, WX0, rail + 1, GZ - 1, railId); B(WX1, rail, WI, WX1, rail + 1, GZ - 1, railId); }
}

// ======================================================================
export function buildRoom(kind) {
  const { pal, c } = makePalette();
  const g = new VoxGrid(GX, GY, GZ);
  const T = tools(g);
  const D = decor(g, T, c);
  const { B, S, E, cylY, cylX, cylZ, ell, text, line } = T;
  const staff = []; // Personal: { pos, rotY, look }
  const lights = [];

  const ceilD = c('ceiling', 0x2a2d31, { jitter: 0.04 });
  const ceilingLights = () => { for (let x = 28; x < GX - 30; x += 40) for (const z of [30, 78, 126]) D.ceilingLight(x, z); };

  if (kind === 'bank') {
    const m1 = c('marble1', 0xe9e4d8, { jitter: 0.03 }), m2 = c('marble2', 0xb9b4a8, { jitter: 0.03 }), vein = c('vein', 0x9b968c, { jitter: 0.03 }), grout = c('grout', 0x8d8a82, { jitter: 0.02 });
    const wallC = c('cream', 0xe8dcc0, { jitter: 0.025 }), woodD = c('woodD', 0x5e3a20, { jitter: 0.05 }), woodL = c('woodL', 0x8a5a34, { jitter: 0.05 });
    const brass = c('brass', 0xd4af37, { jitter: 0.04 }), glass = c('glass', 0xbfe3ff, { group: 'glass', jitter: 0.02 });
    const steel = c('steel', 0x9da3a8, { jitter: 0.04 }), steelD = c('steelD', 0x5e6368, { jitter: 0.04 }), green = c('logo', 0x27ae60, { group: 'glow', jitter: 0 });
    const red = c('rope', 0xb0242a, { jitter: 0.05 }), paper = c('paper', 0xf3f1ea, { jitter: 0.02 });
    // Marmorplatten 50 cm mit Fuge, Adern als Linien in der Platte
    floorPattern(g, (x, z) => {
      if (x % 8 === 0 || z % 8 === 0) return grout;
      const t = ((x >> 3) + (z >> 3)) % 2;
      const v = Math.abs(Math.sin((x + z * 0.6) * 0.35 + hash3(x >> 3, 0, z >> 3) * 6) + Math.sin(z * 0.2 + x * 0.05) * 0.5) < 0.08;
      return v ? vein : t ? m1 : m2;
    });
    // Wand: Holzvertäfelung bis 1,25 m (Kassetten erhaben), darüber Putz
    wallPattern(g, (a, y, side, d) => (y <= 20 ? woodD : wallC), ceilD);
    for (const side of ['b', 'l', 'r']) {
      const len = side === 'b' ? [WX0, WX1] : [WI, GZ - 1];
      for (let a = len[0] + 2; a + 14 <= len[1]; a += 16) {
        // Kassette: Rahmen 1 Voxel erhaben
        for (let y = 5; y <= 17; y++) for (let k = a; k <= a + 13; k++) {
          const edge = y === 5 || y === 17 || k === a || k === a + 13;
          if (!edge) continue;
          if (side === 'b') S(k, y, WI, woodL); else if (side === 'l') S(WX0, y, k, woodL); else S(WX1, y, k, woodL);
        }
      }
    }
    skirting(T, woodD, 3, 20, woodL);
    ceilingLights();
    // Schalter: Holzkorpus mit Kassetten, Marmorplatte, Glaswand mit Messingrahmen
    const cz0 = 56, cz1 = 67;
    B(16, 1, cz0, 175, 16, cz1, woodD);
    B(16, 1, cz1, 175, 2, cz1, 0); B(16, 1, cz1 - 1, 175, 2, cz1 - 1, c('kick', 0x221a14, { jitter: 0.02 })); // Sockel zurückgesetzt
    for (let x = 18; x + 12 <= 174; x += 16) for (let y = 4; y <= 14; y++) for (let k = x; k <= x + 12; k++) if (y === 4 || y === 14 || k === x || k === x + 12) S(k, y, cz1 + 1, woodL);
    B(15, 17, cz0 - 1, 176, 18, cz1 + 2, m1); B(15, 18, cz1 + 2, 176, 18, cz1 + 2, m2); // Platte mit Kante
    const gz = 61;
    for (let x = 16; x <= 175; x++) for (let y = 19; y <= 44; y++) S(x, y, gz, glass);
    for (let x = 16; x <= 176; x += 32) { B(x, 19, gz - 1, Math.min(x + 1, 175), 46, gz + 1, brass); }
    B(16, 45, gz - 1, 175, 46, gz + 1, brass);
    // je Schalter: Sprechöffnung (Lochkreis im Glas), Durchreiche-Mulde, Nummernschild
    for (let w = 0; w < 5; w++) {
      const xm = 32 + w * 32;
      for (let a = 0; a < 12; a++) { const an = a / 12 * Math.PI * 2; S(Math.round(xm + Math.cos(an) * 3), Math.round(30 + Math.sin(an) * 3), gz, 0); }
      B(xm - 5, 18, gz - 2, xm + 4, 18, gz + 3, 0); B(xm - 5, 17, gz - 2, xm + 4, 17, gz + 3, steel); // Mulde unter dem Glas
      D.monitor(xm - 4, 19, gz - 7, -1);
      B(xm + 3, 19, gz - 6, xm + 6, 19, gz - 4, paper); // Formulare
    }
    // Tresortür rund (Rückwand rechts): Rahmen, Ringe, Riegelbolzen, Handrad mit Speichen, Scharnier
    const vx = 146, vy = 42;
    cylZ(vx, vy, 32, WI, WI + 1, steelD, 0);
    cylZ(vx, vy, 29, WI + 1, WI + 3, (x, y, z, d) => (d > 27.5 ? steelD : d > 26 ? steel : (Math.floor(d) % 6 === 0 ? steelD : steel)));
    for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2; cylZ(vx + Math.cos(an) * 24, vy + Math.sin(an) * 24, 1.6, WI + 4, WI + 4, c('bolt', 0xe0e4e8, { jitter: 0.02 })); }
    cylZ(vx, vy, 6, WI + 4, WI + 5, steelD); cylZ(vx, vy, 2.5, WI + 6, WI + 8, brass);
    for (let i = 0; i < 4; i++) { const an = i / 4 * Math.PI * 2 + 0.4; for (let r = 3; r <= 14; r++) { S(Math.round(vx + Math.cos(an) * r), Math.round(vy + Math.sin(an) * r), WI + 7, steel); } cylZ(vx + Math.cos(an) * 14.5, vy + Math.sin(an) * 14.5, 1.6, WI + 6, WI + 8, brass); }
    cylZ(vx, vy, 15, WI + 7, WI + 7, steel, 13.6);
    B(vx - 36, vy - 18, WI, vx - 33, vy - 8, WI + 4, steelD); B(vx - 36, vy + 8, WI, vx - 33, vy + 18, WI + 4, steelD); // Scharniere
    // Logo: grün leuchtendes „€ BANK“ in 3D-Buchstaben auf der Rückwand
    text('€', 22, 82, WI, 2, brass, 2);
    text('BANK', 38, 82, WI, 3, green, 2);
    // Wanduhr links oben
    cylZ(146, 84, 7, WI, WI + 1, paper); cylZ(146, 84, 7.5, WI, WI + 2, brass, 6.6);
    line([146, 84, WI + 2], [146, 89, WI + 2], c('hand', 0x111111, { jitter: 0 })); line([146, 84, WI + 2], [150, 82, WI + 2], c('hand', 0x111111)); for (let i = 0; i < 12; i++) S(Math.round(146 + Math.cos(i * Math.PI / 6) * 5.5), Math.round(84 + Math.sin(i * Math.PI / 6) * 5.5), WI + 2, c('hand', 0x111111));
    // Geldautomat an der linken Wand (Bildschirm nach +x)
    const ax = WX0 + 1, az0 = 92;
    B(ax, 1, az0, ax + 11, 34, az0 + 18, steelD);
    B(ax + 12, 1, az0, ax + 12, 3, az0 + 18, c('kick', 0x221a14));
    B(ax + 12, 4, az0 + 1, ax + 12, 34, az0 + 17, steel);
    B(ax + 12, 22, az0 + 4, ax + 12, 30, az0 + 14, 0); B(ax + 11, 22, az0 + 4, ax + 11, 30, az0 + 14, c('atmScreen', 0x3fbf7f, { group: 'glow', jitter: 0.03 })); // Bildschirm vertieft
    B(ax + 12, 31, az0 + 4, ax + 14, 33, az0 + 14, steelD); // Blende über dem Bildschirm
    B(ax + 12, 18, az0 + 3, ax + 15, 18, az0 + 15, steelD); // Ablage
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) S(ax + 13, 15 - r * 1, az0 + 7 + k * 2, r === 3 && k === 2 ? green : paper); // Tastatur, Tasten einzeln
    B(ax + 13, 12, az0 + 5, ax + 13, 16, az0 + 5, steelD);
    B(ax + 12, 20, az0 + 13, ax + 13, 20, az0 + 15, 0); S(ax + 12, 20, az0 + 14, c('slot', 0x111111, { jitter: 0 })); // Kartenschlitz
    B(ax + 12, 9, az0 + 5, ax + 12, 10, az0 + 13, c('slot', 0x111111)); // Geldausgabe
    B(ax, 35, az0, ax + 12, 38, az0 + 18, steelD); B(ax + 13, 35, az0 + 1, ax + 13, 38, az0 + 17, green); // Leuchtschild oben
    // Absperrung mit Kordel
    for (const x of [42, 74, 106]) D.post(x, 98);
    D.rope(42, 74, 98, red); D.rope(74, 106, 98, red);
    // Wartebank vorne links
    B(14, 1, 132, 15, 7, 146, steelD); B(40, 1, 132, 41, 7, 146, steelD);
    B(14, 8, 132, 41, 8, 146, woodL); B(14, 9, 145, 41, 16, 146, woodL); B(14, 9, 144, 41, 9, 144, woodD);
    D.plant(12, 14, 3); D.plant(176, 140, 7); D.plant(12, 78, 11);
    staff.push({ pos: [-1.0, 0, -2.2], rotY: 0, look: { shirt: 0xf0f0f0, pants: 0x1d2433, hair: 0x5a3a22, tie: 0x1d4f9a } });
  } else if (kind === 'tuning') {
    const epo = c('epoxy', 0x23262b, { jitter: 0.03 }), fl1 = c('flake1', 0x3a3e45, { jitter: 0.03 }), fl2 = c('flake2', 0x16181b, { jitter: 0.02 }), yel = c('yellow', 0xf1c40f, { jitter: 0.03 });
    const panel = c('panel', 0x3a3d42, { jitter: 0.03 }), rib = c('rib', 0x9097a0, { jitter: 0.03 }), ribD = c('ribD', 0x6f757d, { jitter: 0.03 }), neon = c('neonRed', 0xff3b3b, { group: 'glow', jitter: 0 });
    const steel = c('steel', 0x9da3a8, { jitter: 0.04 }), steelD = c('steelD', 0x4a4e54, { jitter: 0.04 }), orange = c('orange', 0xe67e22, { jitter: 0.04 }), blue = c('blue', 0x2e6fd8, { jitter: 0.04 });
    const red = c('red', 0xc0392b, { jitter: 0.04 }), white = c('white', 0xeeeeee, { jitter: 0.02 }), brass = c('gold', 0xd4af37, { jitter: 0.04 }), cardboard = c('carton', 0xb5875a, { jitter: 0.06 });
    // Epoxidboden mit Einstreu-Flocken, gelbe Arbeitsbereich-Linie, Warnstreifen
    floorPattern(g, (x, z) => {
      const line = (x >= 18 && x <= 19) || (x >= 112 && x <= 113) || (z >= 40 && z <= 41) || (z >= 136 && z <= 137);
      if (line && x >= 18 && x <= 113 && z >= 40 && z <= 137) return yel;
      const h = hash3(x, 7, z);
      return h < 0.06 ? fl1 : h > 0.95 ? fl2 : epo;
    });
    // Wände: unten dunkle Paneele mit Fugen, roter Neonstreifen, oben Trapezblech mit echten Sicken
    wallPattern(g, (a, y, side, d) => (y <= 36 ? (a % 32 === 0 ? steelD : panel) : y <= 38 ? steelD : ((a % 8) < 2 ? ribD : rib)), ceilD);
    for (const side of ['b', 'l', 'r']) for (let y = 39; y < CY; y++) {
      const len = side === 'b' ? GX : GZ;
      for (let a = 0; a < len; a++) if (a % 8 >= 3 && a % 8 <= 5) { if (side === 'b' && a >= WX0 && a <= WX1) S(a, y, WI, rib); else if (side === 'l' && a >= WI) S(WX0, y, a, rib); else if (side === 'r' && a >= WI) S(WX1, y, a, rib); }
    }
    B(WX0, 37, WI, WX1, 37, WI, neon); B(WX0, 37, WI, WX0, 37, GZ - 1, neon); B(WX1, 37, WI, WX1, 37, GZ - 1, neon);
    skirting(T, steelD, 2);
    ceilingLights();
    // Schwerlastregal an der Rückwand: Lochpfosten, Traversen, Fachböden aus Gitter
    const sz0 = WI + 1, sz1 = WI + 18;
    const levels = [4, 25, 46, 67];
    for (const x of [8, 52, 96, 140, 182]) {
      B(x, 1, sz0, x + 1, 70, sz0 + 1, blue); B(x, 1, sz1 - 1, x + 1, 70, sz1, blue);
      for (let y = 3; y < 70; y += 3) { S(x, y, sz0 + 1, 0); S(x, y, sz1 - 1, 0); } // Lochung (echt offen)
      for (let y = 6; y < 60; y += 21) line([x, y, sz0 + 2], [x, y + 12, sz1 - 2], blue); // Diagonalstreben
    }
    for (const y of levels) {
      B(8, y, sz0, 183, y + 1, sz0, orange); B(8, y, sz1, 183, y + 1, sz1, orange); // Traversen
      for (let x = 10; x < 182; x++) for (let z = sz0 + 1; z < sz1; z++) if (x % 3 === 0 || z % 3 === 0) S(x, y + 1, z, steel); // Gitterrost
    }
    // Fach 1 (unten): Reifen stehend in Reihen
    for (let x = 16; x < 50; x += 12) { D.tireZ(x, levels[0] + 7.5, sz0 + 3, 5.4, 4); D.tireZ(x + 6, levels[0] + 7.5, sz0 + 9, 5.4, 4); }
    for (let x = 60; x < 92; x += 12) { D.tireZ(x, levels[0] + 7.5, sz0 + 3, 5.4, 4); D.tireZ(x + 6, levels[0] + 7.5, sz0 + 9, 5.4, 4); }
    // Felgen (verschiedene Farben) im Fach 2
    const rimCols = [D.ids.rimC, brass, c('rimBlack', 0x2a2c30, { jitter: 0.03 }), D.ids.rimC, c('rimBronze', 0x8c6a3a, { jitter: 0.04 })];
    for (let i = 0; i < 6; i++) {
      const cx = 16 + i * 13, cy = levels[1] + 9;
      cylZ(cx, cy, 7, sz0 + 6, sz0 + 8, (x, y, z, d) => (d > 6 ? rimCols[i % 5] : d < 1.6 ? D.ids.rimD : (Math.abs(Math.sin(Math.atan2(y + 0.5 - cy, x + 0.5 - cx) * 2.5)) < 0.42 ? rimCols[i % 5] : 0)));
      cylZ(cx, cy, 7, sz0 + 4, sz0 + 5, rimCols[i % 5], 5.6);
    }
    // Kartons mit Teilen (Aufdruck-Streifen) im Fach 1 rechts und Fach 3
    const box = (x, y, z, w, h, d, col) => { B(x, y, z, x + w - 1, y + h - 1, z + d - 1, cardboard); B(x, y + h - 3, z + d - 1, x + w - 1, y + h - 3, z + d - 1, col); B(x + 1, y + 2, z + d, x + 3, y + 3, z + d, white); B(x + w / 2 - 1 | 0, y + h - 1, z, x + w / 2 | 0, y + h - 1, z + d - 1, c('tape', 0xd9c48a, { jitter: 0.03 })); };
    for (let i = 0; i < 7; i++) box(100 + i * 11, levels[0] + 2, sz0 + 3, 10, 10 + (i % 3) * 2, 12, [red, blue, orange][i % 3]);
    for (let i = 0; i < 8; i++) box(12 + i * 10, levels[2] + 2, sz0 + 4, 9, 8 + (i % 2) * 4, 10, [blue, red, yel][i % 3]);
    // Turbolader (Schnecke + Verdichter + Flansch) im Fach 2 rechts
    for (let i = 0; i < 5; i++) {
      const tx = 104 + i * 15, ty = levels[1] + 8, tz = sz0 + 7;
      cylZ(tx, ty, 5, tz, tz + 3, (x, y, z, d) => (d < 1.5 ? steelD : steel));
      cylZ(tx, ty, 4.5, tz + 4, tz + 6, c('cast', 0x6b6f74, { jitter: 0.06 })); // Abgasseite Guss
      B(tx + 3, ty - 2, tz + 1, tx + 7, ty + 2, tz + 2, steel); B(tx + 7, ty - 3, tz, tx + 7, ty + 3, tz + 3, steelD); // Auslass + Flansch
    }
    // Auspuffanlagen (Rohre mit Endrohren) im Fach 3 rechts
    for (let i = 0; i < 3; i++) {
      const y = levels[2] + 4 + i * 5;
      cylX(y, sz0 + 8, 1.6, 100, 160, steel);
      cylX(y, sz0 + 8, 3, 140, 156, c('muffler', 0xb0b6bc, { jitter: 0.03 }));
      cylX(y, sz0 + 8, 2.2, 161, 168, i === 1 ? c('titan', 0x6a5acd, { jitter: 0.05 }) : steel, 1.2);
    }
    // oberstes Fach: Ölkanister
    for (let i = 0; i < 18; i++) { const x = 12 + i * 9; B(x, levels[3] + 2, sz0 + 6, x + 5, levels[3] + 7, sz0 + 10, [c('oil1', 0x1a5fb4, { jitter: 0.03 }), c('oil2', 0xd03030, { jitter: 0.03 }), c('oil3', 0x2c2c2c, { jitter: 0.03 })][i % 3]); B(x + 1, levels[3] + 8, sz0 + 7, x + 2, levels[3] + 9, sz0 + 8, black()); B(x, levels[3] + 4, sz0 + 11, x + 5, levels[3] + 5, sz0 + 11, white); }
    function black() { return D.ids.black; }
    // Neon-Schriftzug „TUNING“ über dem Regal
    text('TUNING', 61, 92, WI, 2, neon, 1);
    // Theke rechts mit Kasse, Bildschirm, Katalog und Zündkerzen-Display
    const tx0 = 144, tx1 = 187, tz0 = 96, tz1 = 111;
    B(tx0, 1, tz0, tx1, 16, tz1, panel);
    for (let x = tx0; x <= tx1; x++) S(x, 8, tz1 + 1, red), S(x, 9, tz1 + 1, red); // roter Streifen erhaben
    B(tx0 - 1, 17, tz0 - 1, tx1, 17, tz1 + 2, steel);
    B(tx0, 1, tz1, tx1, 2, tz1, c('kick', 0x111214, { jitter: 0.02 }));
    D.monitor(150, 18, 100, 1);
    B(158, 18, 104, 165, 18, 108, D.ids.black); for (let x = 158; x <= 165; x += 2) for (let z = 104; z <= 107; z += 2) S(x, 19, z, c('key', 0x4a4d52, { jitter: 0.02 })); // Tastatur mit Tasten
    B(170, 18, 102, 179, 21, 109, D.ids.black); B(171, 22, 103, 178, 26, 104, D.ids.black); B(172, 23, 105, 177, 25, 105, c('lcd', 0x7dff9a, { group: 'glow', jitter: 0 })); // Kasse
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) S(172 + k * 2, 22, 107 + j, white);
    B(180, 18, 104, 185, 19, 109, red); B(180, 20, 104, 185, 20, 109, white); // Katalog
    // Werkzeugwagen und Reifenstapel vorne links
    // (rechts vorn, damit nichts das Auto im Arbeitsbereich verdeckt)
    const wx = 114, wz = 126;
    B(wx, 2, wz, wx + 18, 20, wz + 10, red); for (let y = 5; y <= 18; y += 4) { B(wx, y, wz + 11, wx + 18, y, wz + 11, D.ids.black); B(wx + 6, y + 2, wz + 11, wx + 12, y + 2, wz + 12, steel); }
    for (const [x, z] of [[wx, wz], [wx + 18, wz], [wx, wz + 10], [wx + 18, wz + 10]]) cylY(x + 0.5, z + 0.5, 1.2, 1, 1, D.ids.black);
    B(wx - 1, 21, wz - 1, wx + 19, 21, wz + 11, D.ids.black);
    for (let i = 0; i < 5; i++) D.tireY(12, 34, 1 + i * 4);   // Reifenstapel hinten links neben dem Regal
    for (let i = 0; i < 3; i++) D.tireY(12, 46, 1 + i * 4);
    // Druckluft-Kompressor an der rechten Wand
    cylX(10, 60, 8, 168, 186, c('comp', 0xc0392b, { jitter: 0.03 }));
    B(170, 1, 54, 172, 3, 66, D.ids.black); B(182, 1, 54, 184, 3, 66, D.ids.black);
    B(172, 19, 56, 182, 26, 64, D.ids.black); cylZ(186, 22, 2, 52, 52, white);
    // Poster an der linken Wand (Rahmen erhaben)
    for (const [z0, cols] of [[60, [red, white, D.ids.black]], [96, [blue, yel, white]]]) {
      B(WX0 + 1, 44, z0, WX0 + 1, 70, z0 + 20, D.ids.black);
      for (let y = 45; y < 70; y++) for (let z = z0 + 1; z < z0 + 20; z++) S(WX0 + 2, y, z, cols[(Math.floor(y / 6) + Math.floor(z / 7)) % 3]);
    }
    D.plant(178, 146, 5);
    staff.push({ pos: [4.6, 0, 0.6], rotY: 0, look: { shirt: 0x3a3d42, pants: 0x1f3a5f, hair: 0x2a1a10, overall: true } });
  } else if (kind === 'autohaus') {
    const t1 = c('tile1', 0xf4efe6, { jitter: 0.02 }), t2 = c('tile2', 0xe7e2d8, { jitter: 0.02 }), grout = c('grout', 0xb8b3a8, { jitter: 0.02 });
    const wall = c('wallW', 0xf4efe6, { jitter: 0.02 }), dark = c('darkPanel', 0x2a2d31, { jitter: 0.03 }), win = c('winGlass', 0x2c3e50, { jitter: 0.03 }), winHi = c('winHi', 0x3d566e, { jitter: 0.03 });
    const turn = c('turn', 0x23262b, { jitter: 0.03 }), led = c('led', 0xdff1ff, { group: 'glow', jitter: 0 }), purple = c('purple', 0x8e44ad, { group: 'glow', jitter: 0 }), neon = c('neonRed', 0xff3b3b, { group: 'glow', jitter: 0 });
    const desk = c('desk', 0xf4f4f4, { jitter: 0.02 }), deskD = c('deskD', 0x3c3f44, { jitter: 0.03 }), leather = c('leather', 0x1d1d1f, { jitter: 0.03 });
    // Großformat-Fliesen 1 m mit Fuge
    floorPattern(g, (x, z) => (x % 16 === 0 || z % 16 === 0 ? grout : ((x >> 4) + (z >> 4)) % 2 ? t1 : t2));
    // Wände weiß, Rückwand: Glasfront mit Pfosten (3D), Sockel
    wallPattern(g, (a, y, side, d) => (side === 'b' && y >= 4 && y <= 60 && a > 10 && a < GX - 11 ? (d === 0 ? win : dark) : y <= 3 ? dark : wall), ceilD);
    for (let x = 11; x < GX - 11; x++) for (let y = 4; y <= 60; y++) if ((x + y) % 23 < 2 && (x % 32) > 4) S(x, y, WI - 1, winHi); // Spiegelung im Glas (diagonal)
    for (let x = 10; x <= GX - 11; x += 32) B(x, 1, WI, x + 2, 62, WI + 1, deskD); // Pfosten
    B(10, 61, WI, GX - 11, 63, WI + 1, deskD); B(10, 30, WI, GX - 11, 30, WI, deskD); // Riegel
    skirting(T, dark, 3);
    ceilingLights();
    // Drehteller: dunkler Sockel, Chromring, LED-Fuge, Plattform 0,25 m hoch mit Rillen
    const tx = 72, tz = 80, R = 38;
    cylY(tx, tz, R, 1, 3, (x, y, z, d) => (d > R - 1 ? D.ids.chrome : d > R - 2 && y === 2 ? led : turn));
    cylY(tx, tz, R - 2, 4, 4, (x, y, z, d) => (Math.floor(d) % 6 === 0 ? c('turnRing', 0x33373d, { jitter: 0.02 }) : turn));
    // Logo-Wand: Neon-Rahmen + „AUTO“
    for (let x = 116; x <= 178; x++) for (const y of [68, 86]) if (x % 2 === 0) S(x, y, WI, neon);
    for (let y = 68; y <= 86; y++) for (const x of [116, 178]) if (y % 2 === 0) S(x, y, WI, neon);
    text('AUTO', 124, 83, WI, 2, purple, 2);
    // Verkaufstisch mit Bildschirm, zwei Kundenstühle, Prospektständer
    B(144, 1, 96, 187, 2, 112, deskD);
    B(144, 3, 96, 187, 14, 112, desk); B(144, 3, 112, 187, 14, 112, desk);
    B(143, 15, 95, 188, 15, 113, deskD);
    D.monitor(156, 16, 100, 1); B(166, 16, 104, 172, 16, 108, D.ids.black);
    for (let i = 0; i < 4; i++) B(175 + i * 3, 16, 104, 176 + i * 3, 16 + 3 + (i % 2), 108, [c('br1', 0xc0392b), c('br2', 0x2e6fd8), c('br3', 0xf1c40f), c('br4', 0x27ae60)][i]); // Prospekte stehend
    D.chair(150, 120, leather, 1); D.chair(166, 120, leather, 1);
    // Prospektständer links
    B(14, 1, 120, 26, 1, 130, deskD); B(19, 2, 125, 21, 30, 126, D.ids.chrome);
    for (let r = 0; r < 4; r++) { B(14, 10 + r * 6, 124, 26, 10 + r * 6, 127, D.ids.chrome); for (let k = 0; k < 3; k++) B(15 + k * 4, 11 + r * 6, 126, 17 + k * 4, 15 + r * 6, 126, [c('br1', 0xc0392b), c('br2', 0x2e6fd8), c('br3', 0xf1c40f)][(k + r) % 3]); }
    // Reifen auf Präsentationsständern
    for (const x of [160, 172]) { B(x - 3, 1, 10, x + 3, 1, 16, D.ids.chrome); D.tireZ(x, 8, 11, 5.4, 4); }
    D.plant(10, 140, 2); D.plant(12, 16, 9); D.plant(178, 144, 4);
    staff.push({ pos: [4.4, 0, 0.6], rotY: 0, look: { shirt: 0x2c3e50, pants: 0x22262b, hair: 0x111111, tie: 0xc0392b } });
  } else if (kind === 'waffen') {
    const t1 = c('slate1', 0x2a2c30, { jitter: 0.04 }), t2 = c('slate2', 0x3a3d42, { jitter: 0.04 }), grout = c('grout', 0x1a1b1e, { jitter: 0.02 });
    const peg = c('peg', 0x4b4f45, { jitter: 0.04 }), hole = c('hole', 0x1a1b17, { jitter: 0.02 }), conc = c('concrete', 0x9a9a96, { jitter: 0.07 }), concD = c('concreteD', 0x7f7f7b, { jitter: 0.06 });
    const steel = c('steel', 0x9da3a8, { jitter: 0.04 }), steelD = c('steelD', 0x5e6368, { jitter: 0.04 }), red = c('red', 0xc0392b, { jitter: 0.03 }), neon = c('neonRed', 0xff3b3b, { group: 'glow', jitter: 0 });
    const wood = c('woodD', 0x6b4426, { jitter: 0.05 }), woodL = c('woodL', 0x8a5a34, { jitter: 0.05 }), felt = c('felt', 0x1f3a2a, { jitter: 0.05 }), paper = c('paper', 0xe8e2d0, { jitter: 0.03 });
    const ammo = [c('ammoG', 0x3c5a2a, { jitter: 0.05 }), c('ammoY', 0xf1c40f, { jitter: 0.03 }), c('ammoR', 0xa93226, { jitter: 0.04 }), c('ammoB', 0x2c3e50, { jitter: 0.04 })];
    floorPattern(g, (x, z) => (x % 8 === 0 || z % 8 === 0 ? grout : ((x >> 3) + (z >> 3)) % 2 ? t1 : t2));
    // Wände: hinten Lochwand (echte Löcher, dahinter dunkel), seitlich Sichtbeton mit Schalungsfugen, rote Linie
    wallPattern(g, (a, y, side, d) => {
      if (side === 'b') return y > 76 ? concD : y >= 74 ? red : d === 0 ? ((a % 3 === 1 && y % 3 === 1) ? 0 : peg) : hole;
      if (y >= 22 && y <= 23) return red;
      if (y < 22) return steelD;
      return (a % 40 === 0 || (y - 24) % 24 === 0) ? concD : (hash3(a, y, 3) < 0.02 ? concD : conc);
    }, ceilD);
    // Schalungsanker als kleine Vertiefungen
    for (let z = 20; z < GZ; z += 20) for (let y = 36; y < CY; y += 24) { S(WX0 - 1 + 1, y, z, 0); S(WX1, y, z, 0); }
    skirting(T, steelD, 2);
    ceilingLights();
    // Tresen quer: Holzfront mit Kassetten, Filzauflage, Stahlrahmen-Vitrine für Kurzwaffen
    const cx0 = 32, cx1 = 143, cz0 = 76, cz1 = 91;
    B(cx0, 1, cz0, cx1, 15, cz1, wood);
    for (let x = cx0 + 2; x + 12 <= cx1; x += 16) for (let y = 3; y <= 13; y++) for (let k = x; k <= x + 12; k++) if (y === 3 || y === 13 || k === x || k === x + 12) S(k, y, cz1 + 1, woodL);
    B(cx0, 1, cz1, cx1, 1, cz1, 0);
    B(cx0 - 1, 16, cz0 - 1, cx1 + 1, 16, cz1 + 1, woodL);
    B(44, 16, cz0 + 1, 91, 16, cz1 - 1, felt); B(43, 17, cz0, 92, 17, cz1, steel); B(44, 17, cz0 + 1, 91, 17, cz1 - 1, 0); // Filz in Stahlrahmen
    // Kasse
    B(116, 17, 80, 127, 22, 87, D.ids.black); B(117, 23, 81, 126, 27, 82, D.ids.black); B(118, 24, 83, 125, 26, 83, c('lcd', 0x27ae60, { group: 'glow', jitter: 0 }));
    for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) S(118 + k * 2, 23, 84 + j * 2, c('key', 0x6b6f74, { jitter: 0.02 }));
    // Schießscheibe an der Lochwand (Papier 1 Voxel vor der Wand, Ringe gedruckt, Mitte rot)
    const sx = 156, sy = 58;
    for (let x = sx - 18; x <= sx + 18; x++) for (let y = sy - 20; y <= sy + 18; y++) {
      const d = Math.hypot(x + 0.5 - sx, y + 0.5 - sy);
      S(x, y, WI, d < 2.5 ? red : d < 17 ? (Math.floor(d / 2.8) % 2 ? D.ids.black : paper) : paper);
    }
    for (const x of [sx - 17, sx + 17]) S(x, sy + 17, WI + 1, steel); // Klammern
    // Munitionsregal an der linken Wand mit einzelnen Schachteln
    for (const y of [9, 25, 41, 57]) B(WX0, y, 24, WX0 + 11, y, 67, steelD);
    for (const z of [24, 67]) B(WX0, 1, z, WX0 + 11, 58, z, steelD);
    for (const y of [10, 26, 42]) for (let z = 26, i = 0; z < 65; z += 4, i++) { const h = 3 + (i % 3); const col = ammo[(i + (y >> 4)) % 4]; B(WX0 + 2, y, z, WX0 + 8, y + h, z + 2, col); B(WX0 + 9, y + 1, z, WX0 + 9, y + 1, z + 2, paper); }
    // Neon „WAFFEN“
    text('WAFFEN', 48, 90, WI, 2, neon, 1);
    // Fußmatte (Rippen 3D) und Pflanze
    for (let x = 144; x <= 176; x++) for (let z = 132; z <= 152; z++) S(x, 1, z, (z % 2 ? c('mat', 0x2a2a2a, { jitter: 0.03 }) : c('matD', 0x1a1a1a, { jitter: 0.02 })));
    D.plant(176, 98, 6);
  } else { // moebel
    const p1 = c('parq1', 0xb98a5a, { jitter: 0.04 }), p2 = c('parq2', 0xa77848, { jitter: 0.04 }), p3 = c('parq3', 0xc89a68, { jitter: 0.04 }), joint = c('joint', 0x8a6238, { jitter: 0.03 });
    const wall = c('warm', 0xf4efe6, { jitter: 0.02 }), wood = c('woodD', 0x6b4426, { jitter: 0.05 }), woodL = c('woodL', 0x8a5a34, { jitter: 0.05 }), oak = c('oak', 0xc9a06a, { jitter: 0.05 });
    const sofa = c('sofa', 0x7f8c8d, { jitter: 0.04 }), sofaD = c('sofaD', 0x6c7778, { jitter: 0.04 }), petrol = c('petrol', 0x16a085, { jitter: 0.04 }), petrolD = c('petrolD', 0x12876f, { jitter: 0.04 });
    const rugC = c('rug', 0x8e44ad, { jitter: 0.04 }), rugD = c('rugD', 0x6d3486, { jitter: 0.04 }), rugL = c('rugL', 0xc39bd3, { jitter: 0.04 }), shade = c('shade', 0xfff1b8, { group: 'glow', jitter: 0 });
    const lila = c('lila', 0x6d4c8a, { jitter: 0.05 }), linen = c('linen', 0xeee8dc, { jitter: 0.03 }), yel = c('yellow', 0xf1c40f, { jitter: 0.03 }), red = c('red', 0xc0392b, { jitter: 0.03 }), blue = c('blue', 0x2e6fd8, { jitter: 0.04 });
    // Parkett: Dielen 12,5 cm breit, 1–1,5 m lang, versetzte Stöße
    floorPattern(g, (x, z) => {
      const row = x >> 1;                              // Diele 2 Voxel = 12,5 cm breit
      const off = Math.floor(hash3(row, 2, 3) * 24);
      const seg = Math.floor((z + off) / 22);          // 1,4 m lang, Stöße versetzt
      if ((z + off) % 22 === 0) return joint;
      const h = hash3(row, seg, 5);
      return h < 0.33 ? p1 : h < 0.66 ? p2 : p3;
    });
    wallPattern(g, () => wall, ceilD);
    skirting(T, woodL, 3);
    ceilingLights();
    // Teppich mit Rand und Muster, Fransen
    B(24, 1, 56, 91, 1, 107, rugC);
    for (let x = 24; x <= 91; x++) for (let z = 56; z <= 107; z++) { if (x < 27 || x > 88 || z < 59 || z > 104) S(x, 1, z, rugD); else if ((x + z) % 12 === 0 || (x - z + 200) % 12 === 0) S(x, 1, z, rugL); }
    for (let x = 24; x <= 91; x += 2) { S(x, 1, 108, linen); S(x, 1, 55, linen); }
    // Sofa: Holzfüße, Sockel, 3 Sitzkissen mit Fugen, 3 Rückenkissen, gerundete Armlehnen, zwei Zierkissen
    const sx0 = 24, sx1 = 91, sz0 = 32, sz1 = 49;
    for (const [x, z] of [[sx0 + 1, sz0 + 1], [sx1 - 2, sz0 + 1], [sx0 + 1, sz1 - 2], [sx1 - 2, sz1 - 2]]) B(x, 1, z, x + 1, 2, z + 1, wood);
    B(sx0, 3, sz0, sx1, 6, sz1, sofaD);
    for (let i = 0; i < 3; i++) { const x0 = sx0 + 6 + i * 19; B(x0, 7, sz0 + 6, x0 + 17, 9, sz1, sofa); }
    for (let i = 0; i < 3; i++) { const x0 = sx0 + 6 + i * 19; B(x0, 7, sz0, x0 + 17, 21, sz0 + 5, sofa); B(x0, 22, sz0 + 1, x0 + 17, 22, sz0 + 4, sofa); }
    for (const x0 of [sx0, sx1 - 5]) { B(x0, 7, sz0, x0 + 5, 13, sz1, sofaD); B(x0 + 1, 14, sz0, x0 + 4, 14, sz1, sofaD); }
    ell(sx0 + 12, 13, sz0 + 8, 4.5, 4, 1.8, yel); ell(sx1 - 12, 13, sz0 + 8, 4.5, 4, 1.8, red);
    // Couchtisch: Eiche, Beine, Ablage unten mit Zeitschriften
    const cx0 = 40, cx1 = 75, cz0 = 68, cz1 = 87;
    for (const [x, z] of [[cx0, cz0], [cx1 - 1, cz0], [cx0, cz1 - 1], [cx1 - 1, cz1 - 1]]) B(x, 1, z, x + 1, 6, z + 1, oak);
    B(cx0, 3, cz0, cx1, 3, cz1, oak); B(cx0 - 1, 7, cz0 - 1, cx1 + 1, 7, cz1 + 1, oak);
    B(cx0 + 4, 4, cz0 + 4, cx0 + 11, 4, cz0 + 13, red); B(cx0 + 5, 5, cz0 + 5, cx0 + 12, 5, cz0 + 14, blue);
    cylY(64, 78, 2.5, 8, 12, c('vase', 0x2c8d8d, { jitter: 0.03 }), 1.2); ell(64, 14, 78, 2.5, 2, 2.5, c('leaf1', 0x2f7a2a, { jitter: 0.14 }));
    // Sessel petrol
    const ax0 = 104, ax1 = 127, az0 = 40, az1 = 61;
    for (const [x, z] of [[ax0 + 1, az0 + 1], [ax1 - 2, az0 + 1], [ax0 + 1, az1 - 2], [ax1 - 2, az1 - 2]]) B(x, 1, z, x + 1, 3, z + 1, wood);
    B(ax0, 4, az0, ax1, 7, az1, petrolD); B(ax0 + 4, 8, az0 + 5, ax1 - 4, 10, az1, petrol);
    B(ax0, 8, az0, ax1, 22, az0 + 4, petrol); for (const x0 of [ax0, ax1 - 3]) B(x0, 8, az0, x0 + 3, 14, az1, petrolD);
    // Stehlampe: Fuß, Stab, Schirm leuchtend
    cylY(140.5, 44.5, 4, 1, 1, wood); cylY(140.5, 44.5, 0.8, 2, 40, c('brass', 0xd4af37, { jitter: 0.04 })); cylY(140.5, 44.5, 6, 41, 50, shade, 4.6); cylY(140.5, 44.5, 4.6, 50, 50, shade);
    // Bücherregal an der Rückwand rechts: Korpus, Böden, Bücher einzeln mit Höhen, Vasen
    const bx0 = 150, bx1 = 187;
    B(bx0, 1, WI, bx0 + 1, 40, WI + 9, wood); B(bx1 - 1, 1, WI, bx1, 40, WI + 9, wood); B(bx0, 1, WI, bx1, 40, WI, wood);
    for (const y of [1, 12, 23, 34, 40]) B(bx0, y, WI, bx1, y, WI + 9, wood);
    const bookCols = [red, blue, yel, c('bookG', 0x27ae60, { jitter: 0.03 }), c('bookB', 0x5d4037, { jitter: 0.03 }), linen, lila];
    for (const y of [2, 13, 24]) for (let x = bx0 + 2; x < bx1 - 1; x++) {
      if (hash3(x, y, 8) < 0.12) continue;
      const h = 6 + Math.floor(hash3(x, y, 9) * 4);
      B(x, y, WI + 2, x, y + h, WI + 8, bookCols[Math.floor(hash3(x >> 1, y, 10) * bookCols.length)]);
    }
    cylY(160, WI + 5, 2.4, 35, 39, c('vase', 0x2c8d8d)); cylY(176, WI + 5, 2, 35, 38, red);
    // Bett hinten links: Kopfteil gepolstert, Rahmen, Matratze, Kissen, Decke
    const bdx0 = 16, bdx1 = 83, bdz0 = WI, bdz1 = 27;
    B(bdx0, 1, bdz0, bdx1, 4, bdz1, wood);
    B(bdx0 + 1, 5, bdz0 + 2, bdx1 - 1, 8, bdz1, linen);
    B(bdx0, 5, bdz0, bdx1, 22, bdz0 + 1, lila); for (let x = bdx0 + 4; x < bdx1; x += 8) for (let y = 9; y < 22; y += 6) S(x, y, bdz0 + 2, c('button', 0x4d3462, { jitter: 0 })); // Knöpfe
    B(bdx0 + 4, 9, bdz0 + 3, bdx0 + 30, 11, bdz0 + 8, linen); B(bdx1 - 30, 9, bdz0 + 3, bdx1 - 4, 11, bdz0 + 8, linen);
    B(bdx0 + 1, 9, bdz0 + 11, bdx1 - 1, 9, bdz1, lila); B(bdx0, 5, bdz1 + 1, bdx1, 8, bdz1 + 1, lila);
    // Preisschilder auf kleinen Ständern
    for (const [x, z] of [[56, 52], [116, 66], [48, 30]]) { S(x, 1, z, D.ids.black); B(x, 2, z, x, 10, z, D.ids.chrome); B(x - 2, 11, z, x + 2, 13, z, yel); }
    // Theke mit Kasse
    B(144, 1, 104, 187, 15, 119, woodL); B(143, 16, 103, 188, 16, 120, oak);
    for (let x = 146; x + 10 <= 186; x += 12) for (let y = 3; y <= 13; y++) for (let k = x; k <= x + 10; k++) if (y === 3 || y === 13 || k === x || k === x + 10) S(k, y, 120, wood);
    D.monitor(160, 17, 108, 1);
    // Bilderrahmen an der linken Wand
    for (const [z0, col] of [[70, blue], [104, c('art', 0xe67e22, { jitter: 0.12 })]]) {
      B(WX0 + 1, 34, z0, WX0 + 1, 58, z0 + 22, oak);
      for (let y = 36; y <= 56; y++) for (let z = z0 + 2; z <= z0 + 20; z++) S(WX0 + 2, y, z, hash3(y >> 2, z >> 2, 1) < 0.5 ? col : linen);
    }
    D.plant(10, 140, 1); D.plant(108, 12, 8);
    staff.push({ pos: [4.6, 0, 1.0], rotY: 0, look: { shirt: 0xc0392b, pants: 0x3b3f46, hair: 0xb07a3a } });
  }
  const room = geometriesToGroup(g.mesh(pal, F, OFF), { castShadow: false });
  room.name = 'room';
  return { room, staff };
}

// ======================================================================
// Spielfigur in 24 Voxel/m (E = 1/24 m): 1,79 m groß (mit Mütze 1,83 m). Gesicht mit Nase, Augen, Brauen, Ohren;
// Hemd mit Knopfleiste und Brusttasche, Gürtel, Schuhe. Maße und Drehpunkte wie bisher (Hüfte 0,75 m, Schulter 1,35 m).
// Teile legL/legR/armL/armR drehen um Hüfte/Schulter (rotation.x), Blickrichtung +z.
export function buildPerson({ shirt = 0x2e6fd8, pants = 0x2b2f36, hair = 0x3b2a1a, skin = 0xe0ac7e, shoes = 0x1b1b1d, tie = null, overall = false, beard = null, cap = null } = {}) {
  const E = 1 / 24;
  const pal = [null];
  const P = (color, jitter = 0.03) => (pal.push({ color, jitter }), pal.length - 1);
  const dark = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
  const SK = P(skin, 0.02), SKD = P(dark(skin, 0.82), 0.02), SH = P(shirt, 0.04), SHD = P(dark(shirt, 0.8), 0.03);
  const PA = P(overall ? shirt : pants, 0.04), PAD = P(dark(overall ? shirt : pants, 0.8), 0.03), HA = P(hair, 0.06), EYE = P(0x15161a, 0), WH = P(0xf2f2f2, 0);
  const MO = P(0x9a5a4a, 0.02), BE = P(0x1a1a1a, 0.02), BU = P(0xc9a227, 0), SO = P(shoes, 0.03), SOD = P(dark(shoes, 0.6), 0.02);
  const TI = tie != null ? P(tie, 0.03) : SH;
  // Rumpf + Kopf: x 0..9 (10 breit = 0,42 m), z 0..5 (6 tief = 0,25 m), Gesicht zeigt nach +z
  const b = new VoxGrid(14, 46, 12);
  const box = (x0, y0, z0, x1, y1, z1, v) => b.box(x0 + 2, y0, z0 + 2, x1 + 2, y1, z1 + 2, v);
  const set = (x, y, z, v) => b.set(x + 2, y, z + 2, v);
  box(0, 18, 0, 9, 20, 5, PA);                                   // Hüfte (Hose)
  box(0, 21, 0, 9, 21, 5, overall ? PA : BE);                    // Gürtel
  if (!overall) { set(4, 21, 6, BU); set(5, 21, 6, BU); }        // Schnalle
  box(0, 22, 0, 9, 32, 5, SH);                                   // Oberkörper
  set(0, 32, 0, 0); set(9, 32, 0, 0); set(0, 32, 5, 0); set(9, 32, 5, 0); // runde Schultern
  if (overall) {                                                 // Latz und Träger
    box(2, 22, 5, 7, 28, 5, PA); box(2, 29, 5, 2, 32, 5, PA); box(7, 29, 5, 7, 32, 5, PA);
    box(2, 29, 0, 2, 32, 0, PA); box(7, 29, 0, 7, 32, 0, PA); set(2, 28, 6, BU); set(7, 28, 6, BU);
  }
  box(3, 32, 5, 6, 32, 5, SHD);                                  // Kragen-Ausschnitt
  set(3, 32, 6, SH); set(6, 32, 6, SH); set(3, 31, 6, SH); set(6, 31, 6, SH); // Kragenspitzen
  if (tie != null) { box(4, 23, 6, 5, 30, 6, TI); box(4, 31, 6, 5, 31, 6, TI); box(4, 32, 5, 5, 32, 5, TI); }
  else if (!overall) { box(4, 22, 5, 4, 31, 5, SHD); for (let y = 24; y <= 30; y += 3) set(5, y, 5, WH); } // Knopfleiste
  if (!overall) box(6, 28, 5, 8, 28, 5, SHD);                    // Brusttasche
  box(3, 33, 1, 6, 33, 4, SK);                                   // Hals
  // Kopf x 2..7 (0,25 m), y 34..41, z 0..6
  box(2, 34, 0, 7, 41, 6, SK);
  set(2, 34, 6, 0); set(7, 34, 6, 0); set(2, 34, 0, 0); set(7, 34, 0, 0); // Kinn/Kiefer
  set(3, 37, 6, EYE); set(6, 37, 6, EYE); set(2, 37, 6, WH); set(7, 37, 6, WH); // Augen
  box(4, 36, 7, 5, 37, 7, SKD);                                  // Nase steht vor
  box(4, 35, 6, 5, 35, 6, MO);                                   // Mund
  box(1, 36, 2, 1, 37, 3, SKD); box(8, 36, 2, 8, 37, 3, SKD);    // Ohren
  // Haare: Oberkopf, Hinterkopf, Schläfen, Pony, Augenbrauen
  box(2, 42, 0, 7, 42, 6, HA); box(2, 35, -1, 7, 41, -1, HA);
  box(2, 39, 0, 2, 41, 4, HA); box(7, 39, 0, 7, 41, 4, HA); box(2, 38, 0, 2, 38, 2, HA); box(7, 38, 0, 7, 38, 2, HA);
  box(2, 41, 6, 7, 41, 6, HA); box(2, 39, 6, 3, 39, 6, HA); box(6, 39, 6, 7, 39, 6, HA);
  if (beard != null) {                                           // Vollbart, Mund bleibt frei
    const BD = P(beard, 0.07);
    box(2, 34, 3, 2, 37, 5, BD); box(7, 34, 3, 7, 37, 5, BD); box(3, 34, 6, 6, 34, 6, BD);
    set(3, 35, 6, BD); set(6, 35, 6, BD); box(3, 36, 6, 6, 36, 6, BD); box(3, 33, 4, 6, 33, 6, BD);
  }
  if (cap != null) {                                             // Mütze mit Schirm
    const CP = P(cap, 0.04), CD = P(dark(cap, 0.7), 0.04);
    box(2, 42, -1, 7, 43, 6, CP); box(1, 41, 0, 1, 42, 5, CP); box(8, 41, 0, 8, 42, 5, CP); box(2, 41, -1, 7, 41, -1, CP);
    box(2, 42, 7, 7, 42, 8, CD);
  }
  const g = new THREE.Group();
  g.add(geometriesToGroup(b.mesh(pal, E, [-7 * E, 0, -5 * E])));
  // Bein: 4 breit, 5 tief, 18 hoch (0,75 m); Schuh 3 hoch und 2 Voxel länger nach vorn, Sohle dunkler
  const leg = new VoxGrid(4, 18, 7);
  leg.box(0, 3, 0, 3, 17, 4, PA); leg.box(0, 3, 0, 3, 3, 4, PAD); leg.box(0, 10, 4, 3, 10, 4, PAD);
  leg.box(0, 0, 0, 3, 2, 5, SO); leg.box(0, 0, 6, 3, 1, 6, SO); leg.box(0, 0, 0, 3, 0, 6, SOD);
  // Arm: 3 breit, 4 tief, 15 lang (0,625 m); Ärmel oben, Unterarm Haut, Hand mit Daumen
  const arm = new VoxGrid(3, 15, 5);
  arm.box(0, 8, 0, 2, 14, 3, SH); arm.box(0, 8, 0, 2, 8, 3, SHD); arm.box(0, 3, 0, 2, 7, 2, SK);
  arm.box(0, 0, 0, 2, 2, 2, SK); arm.box(1, 1, 3, 1, 2, 3, SK); arm.box(0, 0, 0, 2, 0, 2, SKD);
  const parts = {};
  for (const [name, grid, x, y, h] of [
    ['legL', leg, -5 * E, 18 * E, 18], ['legR', leg, 1 * E, 18 * E, 18],
    ['armL', arm, -8 * E, 32.5 * E, 15], ['armR', arm, 5 * E, 32.5 * E, 15],
  ]) {
    const p = new THREE.Group(); p.position.set(x, y, 0);
    p.add(geometriesToGroup(grid.mesh(pal, E, [0, -h * E, -3 * E])));
    g.add(p); parts[name] = p;
  }
  g.userData.parts = parts;
  return g;
}
