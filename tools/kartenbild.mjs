// Draufsicht der neuen Welt (Straßen, Rampen, Häuser nach Höhe) als PNG: node tools/kartenbild.mjs bild.png x0 z0 x1 z1 [px/m] [Raster m]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { NeuWelt } from '../src/neuwelt/welt.js';
import { buildHouses } from '../src/neuwelt/haeuser.js';
const [f, X0 = 0, Z0 = 0, X1 = 1280, Z1 = 1280, sc = 1, ras = 0] = process.argv.slice(2).map((v, i) => (i ? +v : v));
const W = new NeuWelt(), N = 1280, hs = buildHouses(W), w = Math.round((X1 - X0) * sc), h = Math.round((Z1 - Z0) * sc), raw = Buffer.alloc((w * 3 + 1) * h);
const put = (x, z, c) => { const i = Math.floor((x - X0) * sc), j = Math.floor((z - Z0) * sc); if (i >= 0 && j >= 0 && i < w && j < h) { const o = j * (w * 3 + 1) + 1 + i * 3; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; } };
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
  const x = X0 + (i + 0.5) / sc, z = Z0 + (j + 0.5) / sc, c = Math.floor(x) + N * Math.floor(z);
  let col = W.wat[c] ? [42, 111, 158] : W.gcnt[c] ? [75, 77, 84] : W.foot[c] ? [180, 175, 165] : hs.pave && !isNaN(hs.pave.yy?.[c]) && hs.pave.yw?.[c] > 0.5 ? [190, 150, 140] : hs.walk[c] ? [210, 205, 195] : [110, 150, 90];
  if (hs.mask[c]) col = [0, [235, 200, 60], [60, 170, 90], [60, 90, 200], [120, 110, 105]][hs.mask[c]];
  if (ras && (Math.floor(x) % ras === 0 || Math.floor(z) % ras === 0)) col = col.map((v) => v * 0.6 + 100);
  put(x, z, col);
}
for (const R of W.roads) for (let i = 0; i < R.n; i++) {
  const e = R.spec.cls === 'highway' ? [240, 140, 30] : R.spec.cls === 'ramp' ? [255, 190, 60] : null;
  if (e) for (let o = -R.half; o <= R.half; o += 0.5 / sc) { if (Math.abs(o) > R.half - 1 || i % 6 < 2) put(R.x[i] - R.tz[i] * o, R.z[i] + R.tx[i] * o, e); } else put(R.x[i], R.z[i], [255, 255, 255]);
}
for (const p of W.piers || []) for (let a = -2; a <= 2; a += 0.3) for (let b = -2; b <= 2; b += 0.3) put(p.R.x[p.k] + a, p.R.z[p.k] + b, [220, 0, 200]);
for (const o of hs.orte) for (let a = -4; a <= 4; a += 0.4) for (let b = -4; b <= 4; b += 0.4) put(o.x + a, o.z + b, [230, 30, 30]);
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(~c >>> 0, b.length + 4); return o; };
const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(JSON.stringify(hs.stats), '\n' + hs.orte.map((o) => `${o.type}${o.size ? '/' + o.size : ''}@${o.x | 0},${o.z | 0}`).join(' '), W.warnings);
