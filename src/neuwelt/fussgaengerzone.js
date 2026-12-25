// Fußgängerzone Südstadt (Julius, 2026-12-25): zwei lange Plätze zwischen Gasse 11 und Straße 29 ohne Häuser,
// getrennt durch Boulevard 12. Von Nord nach Süd: Café, Baumplatz | Brunnenplatz, Markt. Ohne Poller: Autos kommen hinein. Alles in 24 Voxeln/m.
// Die Lage steht fest (layout.js FUZO), darum rechnet jeder Worker sie selbst aus. Hier entstehen Pflaster, Möbel,
// Bäume und Laternen, die Hindernisse für die Kollision (spiel.js), die Wege der Fußgänger und die Farben der Karte.
import { B, PALETTE } from '../blocks.js';
import { hash3 } from '../voxel.js';
import { FONT, textWidth } from '../pixelfont.js';
import * as L from './layout.js';
import { PLATZ, inPlatz, platzTeile, platzBaum, platzLampen, platzBelag, tischOps } from './cafeplatz.js';   // Café-Platz Oststadt: gleiche Bauteile

const Y0 = L.G + 0.12;                 // Pflasterhöhe wie der Boden der Häuserblöcke (welt.js terrainVox)
const reg = (id, color, extra = {}) => { PALETTE[id] = { color, ...extra }; return id; };
const WASSER = reg(191, 0x4fa3cf, { jitter: 0.06 }), HOLZ = reg(254, 0x9a6a3c, { jitter: 0.05 }), LICHT = reg(255, 0xffd890, { group: 'neon' });
const STEIN = B.SANDSTONE, KANTE = B.CURB, EISEN = B.CONT_DARK, STAHL = B.FENCE, WEISS = B.CONT_WHITE, ERDE = B.DIRT, GRUEN = B.HEDGE, STRAHL = 94;   // 94: Glas (orte.js)
const BUNT = [B.CONT_RED, B.CONT_BLUE, B.CONT_YELLOW, B.CONT_GREEN], BLUETEN = [B.CONT_RED, B.CONT_YELLOW, B.CONT_WHITE, B.CONT_ORANGE];
const WARE = [B.CONT_RED, B.CONT_ORANGE, B.CONT_YELLOW, B.CONT_GREEN];

// ---------- Plan ----------
// Teile: { t Art, x, z, r Blickrichtung in Vierteldrehungen (0 = +z), k Farbe, w/d Maße }
const plan = [];
const add = (t, x, z, r = 0, o = {}) => plan.push({ t, x, z, r, ...o });
const wege = [], lampen = [], baeume = [];
// Abschnitte [x0, z0, x1, z1, Nordkante offen, Südkante offen]; an offenen Kanten geht der Platz ohne Straße weiter
const TEILE = [[351, 618, 382, 649, 0, 1], [351, 662, 382, 686, 1, 0], [351, 715, 382, 752, 0, 1], [351, 768, 382, 799, 1, 0]];
for (const [q, [x0, z0, x1, z1, offenN, offenS]] of TEILE.entries()) {
  const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  // Randstreifen: Bäume in Kübeln, dazwischen Bänke mit Blick auf den Platz; die Mitte jeder Seite bleibt als Eingang frei
  const rand = (x, z) => { add('kuebel', x, z); baeume.push([x, z]); };
  for (const sg of [-1, 1]) {
    const zr = sg < 0 ? z0 + 1.6 : z1 - 1.6, xr = sg < 0 ? x0 + 1.6 : x1 - 1.6, rz = sg < 0 ? 0 : 2, rx = sg < 0 ? 1 : 3;
    for (const e of [-1, 1]) {
      rand(xr, zm + e * D * 0.3);
      if (!(sg < 0 ? offenN : offenS)) { rand(xm + e * W * 0.36, zr); add('bank', xm + e * W * 0.24, zr, rz); lampen.push([xm + e * W * 0.15, zr, rz]); }
      if (D > 30) add('bank', xr, zm + e * D * 0.17, rx);
    }
    if (!(sg < 0 ? offenN : offenS)) add('eimer', xm + sg * W * 0.3, zr);
  }
  // Spazierweg rund um die Mitte (Fußgänger gehen je 1 m links oder rechts davon)
  const i = 4.1;
  for (const [a, b] of [[[x0 + i, z0 + i], [x1 - i, z0 + i]], [[x1 - i, z0 + i], [x1 - i, z1 - i]], [[x1 - i, z1 - i], [x0 + i, z1 - i]], [[x0 + i, z1 - i], [x0 + i, z0 + i]]]) wege.push([a, b]);
  if (offenS) {   // wo früher die Straße war: Beete, Bäume und Bänke in der Mitte, Wege und Randbäume laufen durch
    const zs = (z1 + TEILE[q + 1][1]) / 2;
    for (const e of [-1, 1]) {
      add('beet', xm + e * 4.5, zs, 0, { w: 4.4, d: 2.2 }); rand(xm + e * 8.6, zs);
      add('bank', xm + e * 4.5, zs - 1.7, 2); add('bank', xm + e * 4.5, zs + 1.7, 0);
      lampen.push([xm + e * 1.4, zs, e < 0 ? 0 : 2]);
      rand(e < 0 ? x0 + 1.6 : x1 - 1.6, zs);
      const x = e < 0 ? x0 + i : x1 - i; wege.push([[x, z1 - i], [x, TEILE[q + 1][1] + i]]);
    }
  }
  if (q === 0) {
    add('pavillon', xm, z0 + 7.6, 0);
    for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) if (j < 2 || k % 3) add('cafe', xm - 7.8 + k * 5.2, z0 + 14.4 + j * 5, 0, { k: (j + k) % 4 });
  } else if (q === 1) {
    for (const dx of [-7, 0, 7]) { add('rondell', xm + dx, zm); baeume.push([xm + dx, zm]); }
    for (const dx of [-3.5, 3.5]) for (const sg of [-1, 1]) add('beet', xm + dx, zm + sg * 4.2, 0, { w: 2.6, d: 1.4 });
  } else if (q === 2) {
    add('brunnen', xm, zm);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add('beet', xm + sx * 7, zm + sz * 10.2, 0, { w: 6, d: 2.2 });
    for (const sg of [-1, 1]) { add('bank', xm + sg * 8.6, zm, sg < 0 ? 1 : 3); add('bank', xm, zm + sg * 8.6, sg < 0 ? 0 : 2); }
  } else {
    for (let k = 0; k < 4; k++) { add('stand', xm - 7.8 + k * 5.2, z0 + 7, 0, { k }); add('stand', xm - 7.8 + k * 5.2, z1 - 7, 2, { k: k + 2 }); }
    add('uhr', xm, zm);
    for (const sg of [-1, 1]) { add('rondell', xm + sg * 7, zm); baeume.push([xm + sg * 7, zm]); }
  }
}

for (const t of platzTeile) plan.push({ ...t });
baeume.push(platzBaum); for (const [x, z, a] of platzLampen) lampen.push([x, z, a / 2]);

// ---------- Bauteile: Säule an (u quer, w nach vorn) ----------
// P(y0, y1, Material); H = halbe Voxelbreite: dünne Teile bleiben auch in groben Fernstufen eine Säule breit
let H = 1 / 48;
const an = (v, h) => Math.abs(v) <= Math.max(h, H);
const beetTop = (x, z, y, P) => {
  const h = hash3(Math.floor(x * 8), 7, Math.floor(z * 8));
  P(y - 0.2, y, ERDE);
  if (h < 0.3) { P(y, y + 0.14, GRUEN); P(y + 0.14, y + 0.24, BLUETEN[Math.floor(hash3(Math.floor(x * 1.4), 3, Math.floor(z * 1.4)) * 4) & 3]); } else P(y, y + 0.08 + h * 0.1, GRUEN);
};
const TEIL = {
  eimer: { r: 0.3, h: 1.2, f(u, w, P) {
    const d = Math.hypot(u, w); if (d > 0.27) return;
    if (d < 0.22) { P(0.08, 0.85, d > 0.17 ? GRUEN_LACK : EISEN); if (d < 0.17) P(0.6, 0.85, 0); } else P(0.78, 0.86, STAHL);
    if (d < 0.1) P(0, 0.1, EISEN);
  } },
  bank: { r: 1, h: 1.2, bw: 1.9, bd: 0.6, f(u, w, P) {
    if (Math.abs(u) > 0.95 || w < -0.3 || w > 0.28) return;
    const bein = an(Math.abs(u) - 0.72, 0.04);
    if (bein) { if (w < -0.2) P(0, 0.88, EISEN); else P(0.36, 0.42, EISEN); if (w > 0.16 && w < 0.24) P(0, 0.4, EISEN); }
    if (w > -0.2) { if ((w + 0.2) % 0.125 < 0.085) P(0.42, 0.47, HOLZ); }          // Latten der Sitzfläche
    else if (w > -0.25) { P(0.55, 0.65, HOLZ); P(0.7, 0.8, HOLZ); P(0.84, 0.92, HOLZ); }   // Lehne
  } },
  kuebel: { r: 0.95, h: 1.2, bw: 1.8, bd: 1.8, f(u, w, P, x, z) {
    const m = Math.max(Math.abs(u), Math.abs(w)); if (m > 0.9) return;
    if (m > 0.76) { P(0, 0.42, STEIN); P(0.42, 0.5, KANTE); } else { P(0, 0.3, STEIN); beetTop(x, z, 0.42, P); }
  } },
  rondell: { r: 2.1, h: 1.2, f(u, w, P, x, z) {   // großer runder Kübel mit umlaufender Holzbank
    const d = Math.hypot(u, w); if (d > 2.05) return;
    if (d < 1.3) { P(0, 0.3, STEIN); beetTop(x, z, 0.5, P); return; }
    if (d < 1.5) { P(0, 0.56, STEIN); P(0.56, 0.62, KANTE); return; }
    const a = (Math.atan2(w, u) / (Math.PI * 2) + 1) * 10 % 1;
    if (a < 0.05) P(0, 0.42, EISEN);
    if (d > 1.54 && (d - 1.54) % 0.13 < 0.09) P(0.42, 0.47, HOLZ);
  } },
  beet: { r: 3.2, h: 1.2, f(u, w, P, x, z, T) {
    const m = Math.max(Math.abs(u) - T.w / 2, Math.abs(w) - T.d / 2); if (m > 0) return;
    if (m > -0.14) { P(0, 0.34, STEIN); P(0.34, 0.4, KANTE); } else { P(0, 0.2, STEIN); beetTop(x, z, 0.32, P); }
  } },
  brunnen: { r: 4.8, h: 1.2, f(u, w, P) {
    const d = Math.hypot(u, w); if (d > 4.7) return;
    if (d > 4.25) { P(0, 0.15, STEIN); return; }                                   // Stufe
    if (d > 3.8) { P(0, 0.5, STEIN); if (d > 3.75) P(0.5, 0.6, KANTE); return; }   // Beckenrand
    P(0, 0.1, STEIN); P(0.1, 0.38, WASSER);
    const a = Math.atan2(w, u), seg = (n, b) => { const k = a / (Math.PI * 2) * n, f = Math.abs(k - Math.round(k)) / n * Math.PI * 2 * d; return f < Math.max(b, H); };
    if (d < 0.75) P(0.1, 0.7, STEIN); if (d < 0.6) P(0.7, 1.5, STEIN);
    if (d < 1.7) { P(1.45 + 0.3 * (d / 1.7) ** 2, 1.9, STEIN); if (d > 1.52) P(1.9, 2, KANTE); else P(1.86, 1.95, WASSER); }
    else if (d < 1.8 && seg(16, 0.06)) P(0.38, 1.95, STRAHL);                          // Wasser fällt aus der großen Schale
    if (d < 0.28) P(1.9, 2.9, STEIN);
    if (d < 0.8) { P(2.8 + 0.18 * (d / 0.8) ** 2, 3.08, STEIN); if (d > 0.68) P(3.08, 3.14, KANTE); else P(3.06, 3.11, WASSER); }
    else if (d < 0.88 && seg(8, 0.05)) P(1.95, 3.1, STRAHL);
    if (d < 0.12) P(3.1, 3.4, STEIN); if (d < 0.08) P(3.4, 4.1, STRAHL);
    if (d > 2 && d < 3.5 && seg(12, 0.05)) { const t = (d - 2) / 1.5, y = 0.4 + 4.4 * t * (1 - t); P(Math.max(0.38, y - 0.09), y + 0.05, STRAHL); }   // Bogenstrahlen zur Mitte
  } },
  cafe: { r: 1.6, h: 1.2, hr: 1.05, f(u, w, P, x, z, T) {
    const d = Math.hypot(u, w);
    if (d < 1.55) { const y = 2.62 - d * 0.3, s = Math.floor((Math.atan2(w, u) / Math.PI + 1) * 4 + 1e-6) % 2; P(y - 0.07, y, s ? WEISS : BUNT[T.k]); if (d > 1.47) P(y - 0.2, y, s ? WEISS : BUNT[T.k]); }
    if (d < Math.max(0.035, H)) P(0, 2.72, HOLZ);
    if (d < 0.42) P(0.71, 0.76, WEISS); if (d < 0.26) P(0, 0.06, EISEN); if (d < 0.05) P(0, 0.71, EISEN);
    // vier Stühle: s quer, v nach außen
    const [s, v] = Math.abs(u) > Math.abs(w) ? [w, Math.abs(u)] : [u, Math.abs(w)];
    if (Math.abs(s) > 0.21 || v < 0.55 || v > 0.99) return;
    P(0.42, 0.47, HOLZ);
    if (Math.abs(s) > 0.16 && (v < 0.6 || v > 0.93)) P(0, 0.42, EISEN);
    if (v > 0.93) { if (Math.abs(s) > 0.16) P(0.47, 0.92, EISEN); else { P(0.6, 0.7, HOLZ); P(0.78, 0.9, HOLZ); } }
  } },
  tisch: { r: 1.6, h: 1.2, hr: 1.05, f(u, w, P, x, z, T) {   // Café-Platz: Tisch mit Tassen, Schirm nur bei T.schirm
    if (T.schirm) TEIL.cafe.f(u, w, P, x, z, T);
    tischOps(u, w, T.g, H, P);
  } },
  hecke: { r: 1.4, h: 2.3, f(u, w, P, x, z, T) {
    const m = Math.max(Math.abs(u) - T.w / 2, Math.abs(w) - T.d / 2); if (m > 0) return;
    P(0, 0.4, STEIN); if (m > -0.1) { P(0.4, 0.46, KANTE); return; }
    if (m > -0.15 && hash3(Math.floor(x * 12), 4, Math.floor(z * 12)) < 0.4) { P(0.4, 0.46, ERDE); return; }   // buschiger Rand
    const yt = 2.1 + 0.2 * hash3(Math.floor(x * 8), 9, Math.floor(z * 8));
    for (let y = 0.4; y < yt; y += 0.125) P(y, Math.min(yt, y + 0.125), hash3(Math.floor(x * 8), Math.round(y * 8), Math.floor(z * 8)) < 0.3 ? B.CONT_GREEN : GRUEN);
  } },
  stand: { r: 2.2, h: 2.6, bw: 2.9, bd: 1.9, f(u, w, P, x, z, T) {
    const a = Math.abs(u); if (a > 1.6 || w < -1.1 || w > 1.45) return;
    const y = 2.62 - (w + 1.1) * 0.17, m = Math.floor((u + 1.6) / 0.4) % 2 ? WEISS : BUNT[T.k % 4];
    P(y - 0.07, y, m); if (w > 1.38 && w <= 1.45) P(y - 0.26, y, m);                    // Markise mit Blende vorn
    if (a > 1.5) return;
    if (an(a - 1.42, 0.04) && (an(w + 0.92, 0.04) || an(w - 0.9, 0.04))) P(0, y - 0.07, HOLZ);
    if (w < -0.88 && w > -0.96) P(0.5, 1.5, HOLZ);                                     // Rückwand
    if (a > 1.38) return;
    const kiste = (v0, v1, yb) => {   // Holzkisten mit Obst und Gemüse
      const n = Math.floor((u + 1.38) / 0.552), s = (u + 1.38) - n * 0.552, rand = s < 0.05 || s > 0.5 || w < v0 + 0.05 || w > v1 - 0.05;
      P(yb, yb + (rand ? 0.17 : 0.08), HOLZ);
      if (!rand) P(yb + 0.08, yb + 0.15 + 0.08 * hash3(Math.floor(x * 9), n, Math.floor(z * 9)), WARE[(n + T.k * 3 + (v0 > 0.5 ? 1 : 0)) % 4]);
    };
    if (w > 0.1 && w < 0.88) { P(0.76, 0.82, HOLZ); if (w > 0.8 || a > 1.3) P(0, 0.76, HOLZ); if (w < 0.48) kiste(0.1, 0.48, 0.82); else kiste(0.5, 0.88, 0.82); }
  } },
  uhr: { r: 0.7, h: 4.2, hr: 0.35, f(u, w, P) {
    const a = Math.abs(u), b = Math.abs(w), m = Math.max(a, b); if (m > 0.62) return;
    if (m < 0.4) P(0, 0.35, STEIN); if (m < 0.28) P(0.35, 0.55, STEIN);
    if (Math.hypot(u, w) < 0.1) P(0.55, 3.1, EISEN); if (Math.hypot(u, w) < 0.16) { P(1.1, 1.18, B.BANK_GOLD); P(2.7, 2.78, B.BANK_GOLD); }
    if (m < 0.5) P(3.1, 4.1, EISEN);
    if (m < 0.58) P(4.1, 4.2, EISEN); if (m < 0.36) P(4.2, 4.32, EISEN); if (m < 0.08) P(4.32, 4.6, B.BANK_GOLD);
    // vier Zifferblätter (leuchten nachts), Zeiger auf zehn nach zehn
    const s = a > b ? (u > 0 ? -w : w) : (w > 0 ? u : -u);
    if (m >= 0.5 && m < 0.545 && Math.abs(s) < 0.42) { const h = Math.sqrt(0.42 * 0.42 - s * s); P(3.6 - h, 3.6 + h, LICHT); }
    if (m >= 0.545 && m < 0.59) {
      if (s <= 0.02 && s > -0.2) P(3.58 - s * 0.6, 3.64 - s * 0.6, EISEN);
      if (s >= -0.02 && s < 0.3) P(3.58 + s * 0.6, 3.64 + s * 0.6, EISEN);
      const h = 0.42 * 0.42 - s * s; if (h > 0) { const y = Math.sqrt(h); P(3.6 + y - 0.05, 3.6 + y, EISEN); P(3.6 - y, 3.6 - y + 0.05, EISEN); }
    }
  } },
  pavillon: { r: 4, h: 3.3, bw: 5.4, bd: 3.4, f(u, w, P) {   // Café: Verkaufsfenster und Glastür nach vorn, innen Theke und Licht
    const a = Math.abs(u);
    if (a < 3 && w > -2 && w < 2) { P(3, 3.18, EISEN); if (a > 2.9 || Math.abs(w) > 1.9) P(3.18, 3.28, EISEN); }   // Flachdach mit Rand
    if (a < 2.6 && w >= 1.7 && w < 3) { const y = 2.85 - (w - 1.7) * 0.36, m = Math.floor((u + 2.6) / 0.4) % 2 ? WEISS : B.CONT_GREEN; P(y - 0.07, y, m); if (w > 2.93) P(y - 0.24, y, m); }
    if (w > 1.82 && w < 1.98 && a < 2) {                                                // Schrift CAFE über dem Dachrand
      const px = 0.125, n = Math.floor((u + textWidth('CAFE') * px / 2) / px), g = FONT['CAFE'[Math.floor(n / 6)]];
      if (n >= 0 && g && n % 6 < 5) for (let r = 0; r < 7; r++) if (g[r][n % 6] === '1') P(3.36 + (6 - r) * px, 3.36 + (7 - r) * px, LICHT);
      P(3.28, 3.36, EISEN);
    }
    if (a > 2.7 || Math.abs(w) > 1.7) return;
    const aussen = a > 2.55 || Math.abs(w) > 1.55;
    P(0, 0.08, STEIN);
    if (!aussen) {
      P(2.9, 3, LICHT);
      if (u < 1.2 && w > 0.75) { P(0.08, 1, HOLZ); P(1, 1.06, WEISS); }                  // Theke
      if (w < -1.2) { P(0.08, 0.9, EISEN); P(0.9, 0.95, WEISS); if (w < -1.38) for (const y of [1.4, 1.85]) { P(y, y + 0.05, HOLZ); const n = Math.floor((u + 3) / 0.15); if (n % 2) P(y + 0.05, y + 0.2 + 0.1 * hash3(n, 2, y > 1.5 ? 1 : 0), BUNT[n * 7 % 4]); } }
      if (u > -0.9 && u < -0.3 && w < -1.2 && w > -1.38) P(0.95, 1.35, STAHL);             // Kaffeemaschine
      return;
    }
    P(0, 0.3, STEIN); P(0.3, 3, B.CONT_GREEN);
    if (w > 1.55) {
      if (u > -2.3 && u < 1) { const rahmen = u < -2.22 || u > 0.92; P(1, 2.45, rahmen ? HOLZ : 0); P(1, 1.06, HOLZ); }
      if (u > 1.35 && u < 2.35) { const rahmen = u < 1.43 || u > 2.27; P(0.08, 2.4, rahmen ? HOLZ : STRAHL); if (!rahmen) { P(0.08, 0.3, HOLZ); P(2.32, 2.4, HOLZ); } if (u > 2.12 && u < 2.18) P(1, 1.3, STAHL); }
    } else if (a > 2.55 && w > -1 && w < 1) { const rahmen = w < -0.92 || w > 0.92 || an(w, 0.03); P(1, 2.3, rahmen ? HOLZ : STRAHL); }
  } },
};
const GRUEN_LACK = B.CONT_GREEN;
for (const T of plan) T.bb = [T.x - TEIL[T.t].r, T.z - TEIL[T.t].r, T.x + TEIL[T.t].r, T.z + TEIL[T.t].r];

// ---------- Pflaster ----------
const RAND = 3.5;   // Flächen reichen unter den glatten Gehweg
export function fuzoAt(x, z) { return L.FUZO.findIndex(([x0, z0, x1, z1]) => x > x0 - RAND && x < x1 + RAND && z > z0 - RAND && z < z1 + RAND); }
export { inPlatz, platzBelag, PLATZ };
export function fuzoBelag(q, x, z) {
  const [x0, z0, x1, z1] = L.FUZO[q], e = Math.min(x - x0, x1 - x, z - z0, z1 - z), xm = (x0 + x1) / 2, zm = q === 1 ? 733.5 : (z0 + z1) / 2;   // Muster des Südplatzes um den Brunnen
  if (e < 0.75) return B.COBBLE;                                                         // Band an der Bordkante
  if (e > 2.85 && e < 3.05) return B.COBBLE;                                             // Kante zwischen Möbelstreifen und Weg
  const d = Math.hypot(x - xm, z - zm);
  if (q === 1 && d < 8) return d > 7.5 || (d > 5.6 && d < 5.9) ? B.COBBLE : STEIN;       // Ringe um den Brunnen
  if (e > 5.3 && (Math.abs((x - xm) % 5.2) < 0.1 || Math.abs((z - zm) % 5.2) < 0.1)) return B.COBBLE;
  return B.PLAZA;
}

// ---------- Voxel einer Kachel ----------
export function fuzoVox(C) {
  const V = C.V, X0 = C.x0, Z0 = C.z0, X1 = X0 + C.n / V, Z1 = Z0 + C.n / V;
  if (fuzoAt((X0 + X1) / 2, (Z0 + Z1) / 2) < 0 && !L.FUZO.some(([a, b, c, d]) => a < X1 + 3 && c > X0 - 3 && b < Z1 + 3 && d > Z0 - 3) && !(PLATZ[0] < X1 + 3 && PLATZ[2] > X0 - 3 && PLATZ[1] < Z1 + 3 && PLATZ[3] > Z0 - 3)) return;
  H = 0.5 / V;
  const yb = Math.round(Y0 * V);
  for (const T of plan) {
    const b = T.bb, D = TEIL[T.t];
    if (b[2] < X0 || b[0] > X1 || b[3] < Z0 || b[1] > Z1) continue;
    const c = [1, 0, -1, 0][T.r], s = [0, 1, 0, -1][T.r];
    let kk = 0;
    const P = (y0, y1, m) => { const a = yb + Math.round(y0 * V); C.add(kk, a, Math.max(a + 1, yb + Math.round(y1 * V)), m); };
    C.scan([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], (k, x, z) => { kk = k; const dx = x - T.x, dz = z - T.z; D.f(dx * c - dz * s, dx * s + dz * c, P, x, z, T); });
  }
}

// Bäume (k 3) und Laternen in die Liste der Welt
export function fuzoLampen(W) {
  for (const [x, z] of baeume) W.lamps.push({ x, z, y: Y0 + 0.4, rot: hash3(Math.floor(x), 5, Math.floor(z)) * 6.283, k: 3 });
  for (const [x, z, r] of lampen) W.lamps.push({ x, z, y: Y0, rot: r * Math.PI / 2 });
}

// ---------- Kollision: [Viereck, Höhe in m] ----------
export function fuzoWaende() {
  const out = [];
  for (const T of plan) {
    const D = TEIL[T.t], h = T.r % 2;
    let a = T.w || D.bw || (D.hr || D.r) * 2, b = T.d || D.bd || (D.hr || D.r) * 2; if (h) [a, b] = [b, a];
    if (T.t === 'brunnen' || T.t === 'rondell' || T.t === 'cafe' || T.t === 'tisch') { out.push([Array.from({ length: 16 }, (_, i) => [T.x + Math.cos(i * Math.PI / 8) * a / 2, T.z + Math.sin(i * Math.PI / 8) * a / 2]), D.h]); continue; }
    out.push([[[T.x - a / 2, T.z - b / 2], [T.x + a / 2, T.z - b / 2], [T.x + a / 2, T.z + b / 2], [T.x - a / 2, T.z + b / 2]], D.h]);
  }
  return out;
}
export const fuzoWege = () => wege;

// ---------- Karte ----------
const KF = { cafe: 1.5, tisch: 1.1, stand: 1.6, rondell: 0, kuebel: 0 };
let karte = null;
export function fuzoKarte(x, z) {
  const q = fuzoAt(x, z);
  if (q < 0) { if (!inPlatz(x, z)) return -1; }
  else { const [x0, z0, x1, z1] = L.FUZO[q]; if (x < x0 || x > x1 || z < z0 || z > z1) return -1; }
  if (!karte) {
    karte = [];
    for (const T of plan) {
      if (T.t === 'brunnen') karte.push([T.x, T.z, 4.2, 0x3f8fc4]);
      else if (T.t === 'pavillon') karte.push([T.x, T.z, 2.6, 0x3f7a45]);
      else if (T.t === 'beet') for (let u = -T.w / 2 + 0.7; u <= T.w / 2 - 0.7 + 1e-6; u += 0.6) karte.push([T.x + u, T.z, T.d / 2, 0x5f9a45]);
      else if (KF[T.t]) karte.push([T.x, T.z, KF[T.t] * 0.8, PALETTE[BUNT[T.k % 4]].color]);
    }
    for (const [x, z] of baeume) karte.push([x, z, 2, 0x4f8f3a]);
  }
  for (const [a, b, r, f] of karte) if ((x - a) ** 2 + (z - b) ** 2 < r * r) return f;
  return 0xe6c79c;
}
