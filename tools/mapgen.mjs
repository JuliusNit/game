// Erzeugt eine Draufsicht-Karte der Welt als PNG (docs/karte.png) mit 50-m-Raster,
// damit Julius Orte (Drag-Strecke, Baumarkt …) einzeichnen kann.
// Aufruf: node tools/mapgen.mjs
import { writeFileSync } from 'fs';
import { deflateSync } from 'zlib';
import { World, N, H, PALETTE, B } from '../src/world.js';
import { ROUNDABOUTS } from '../src/citygen.js';

const w = new World();
const S = 2, M = 40;                // 2 px pro Meter, Rand für Beschriftung
const W = N * S + M * 2;
const img = new Uint8Array(W * W * 3).fill(255);
const px = (x, y, r, g, b, a = 1) => {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= W) return;
  const i = (y * W + x) * 3;
  img[i] = img[i] * (1 - a) + r * a; img[i + 1] = img[i + 1] * (1 - a) + g * a; img[i + 2] = img[i + 2] * (1 - a) + b * a;
};
const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
  let y = H - 1, id = 0;
  for (; y >= 0; y--) { id = w.get(x, y, z); if (id && id !== B.INVIS) break; }
  let c = PALETTE[id]?.color ?? 0x888888;
  let [r, g, b] = hex(c);
  if (w.deckF && w.deckF[x + N * z] >= 0) { r = 90; g = 92; b = 98; }    // Highway
  const ground = w.top[x + N * z];
  const shade = Math.max(0.55, Math.min(1.25, 0.75 + (y - 14) * 0.012));
  const isBld = y > 16 && !w.road[x + N * z] && !(w.deckF && w.deckF[x + N * z] >= 0) && x > 130 && x < 510 && z > 130 && z < 510;
  if (isBld) { r = r * 0.8 + 40; g = g * 0.8 + 30; b = b * 0.8 + 30; }
  for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) px(M + x * S + dx, M + z * S + dy, Math.min(255, r * shade), Math.min(255, g * shade), Math.min(255, b * shade));
}

// 3x5-Pixelschrift
const F = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001001010010', '8': '111101111101111', '9': '111101111001111',
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', ' ': '000000000000000', '-': '000000111000000', 'Ü': '101000101101111', 'Ä': '101010111101101', 'Ö': '101010101101010',
};
const text = (s, x0, y0, sc = 2, col = [0, 0, 0], bg = null) => {
  s = s.toUpperCase();
  if (bg) for (let y = -2; y < 5 * sc + 2; y++) for (let x = -2; x < s.length * 4 * sc; x++) px(x0 + x, y0 + y, ...bg, 0.85);
  [...s].forEach((ch, k) => { const f = F[ch] || F[' ']; for (let i = 0; i < 15; i++) if (f[i] === '1') for (let a = 0; a < sc; a++) for (let b2 = 0; b2 < sc; b2++) px(x0 + k * 4 * sc + (i % 3) * sc + a, y0 + ((i / 3) | 0) * sc + b2, ...col); });
};

// Raster alle 50 m, beschriftet
for (let m = 0; m <= N; m += 50) {
  const p = M + m * S;
  for (let t = M; t < M + N * S; t++) { px(p, t, 255, 255, 255, 0.45); px(t, p, 255, 255, 255, 0.45); }
  text(String(m), p - 6, M - 16, 2); text(String(m), p - 6, M + N * S + 6, 2);
  text(String(m), 2, p - 5, 2); text(String(m), M + N * S + 4, p - 5, 2);
}
// Planquadrate A..M / 1..13 in die Mitte jeder Zelle (klein)
const cols = 'ABCDEFGHIJKLM';
for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) text(cols[i] + (j + 1), M + i * 100 + 4, M + j * 100 + 4, 1, [255, 255, 255]);

// Orte
const label = (s, x, z, col) => {
  const cx = Math.round(M + x * S), cy = Math.round(M + z * S);
  for (let a = -6; a <= 6; a++) for (let b2 = -6; b2 <= 6; b2++) if (a * a + b2 * b2 <= 36) px(cx + a, cy + b2, ...col);
  text(s, cx + 9, cy - 5, 2, [255, 255, 255], [20, 20, 20]);
};
const names = { garage: 'Garage', bank: 'Bank', tuning: 'Tuning', moebel: 'Möbel', autohaus: 'Autohaus', waffen: 'Waffen' };
for (const p of w.places) label(names[p.type] || p.type, p.x, p.z, [240, 60, 60]);
for (const r of ROUNDABOUTS) label(r.name, r.x, r.z, [60, 160, 240]);
for (const [n, x, z] of [['Driftplatz', 71, 300], ['Bahnhof', 205, 70], ['Drag-Strecke', 555, 200], ['Drag Club', 475, 60], ['Baumarkt', 120, 365], ['Zuschauer-P', 599, 120]]) label(n, x, z, [160, 60, 240]);
text('N', W - 30, 6, 3, [200, 0, 0]);

// PNG schreiben
const raw = Buffer.alloc((W * 3 + 1) * W);
for (let y = 0; y < W; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(img.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1); }
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(W, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync('docs/karte.png', Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('docs/karte.png', W, 'px; Orte:', w.places.map((p) => p.type + '@' + Math.round(p.x) + ',' + Math.round(p.z)).join(' '));
