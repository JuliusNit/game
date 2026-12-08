// Cut Pixabay recordings into seamless mono WAV loops / one-shots for the game.
// node extract.mjs <pxDir> <outDir>
import { MPEGDecoder } from 'mpg123-decoder';
import fs from 'fs'; import path from 'path';
const [dir, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const dec = new MPEGDecoder(); await dec.ready;

// name, file, start, end, loop?, outRate
const JOBS = [
  ['i4_low', 'i6_import_dyno.mp3', 14.8, 18.2, true, 22050],
  ['i4_high', 'i6_import_dyno.mp3', 11.45, 12.4, true, 22050],
  ['i6_low', 'i6_m52_e36.mp3', 12.0, 13.05, true, 22050],
  ['i6_high', 'i6_m52_e36.mp3', 31.0, 33.3, true, 22050],
  ['v8_low', 'v8_mustang85.mp3', 4.0, 7.0, true, 22050],
  ['v8_high', 'v8_f458.mp3', 11.5, 12.3, true, 22050],
  ['v10_low', 'v10_lambo_idle_rev.mp3', 20.75, 22.15, true, 22050],
  ['v10_mid', 'v10_mean_lambo.mp3', 6.6, 9.9, true, 22050],
  ['v10_high', 'v10_lambo_rev.mp3', 2.6, 4.4, true, 22050],
  ['v12_low', 'v12_612.mp3', 9.45, 10.4, true, 22050],
  ['v12_high', 'v12_612.mp3', 13.75, 14.7, true, 22050],
  ['turbo_whistle', 'turbo_loop.mp3', 0.05, 1.05, true, 44100],
  ['turbo_flutter', 'turbo_flutter.mp3', 1.15, 3.2, false, 44100],
  ['pop1', 'bf_backfire.mp3', 0.0, 0.7, false, 32000],
  ['pop2', 'bf_breezy.mp3', 0.3, 1.3, false, 32000],
];
const XF = 0.08; // loop crossfade seconds

function load(f) {
  const r = dec.decode(fs.readFileSync(path.join(dir, f)));
  const ch = r.channelData, n = ch[0].length, m = new Float32Array(n);
  for (const c of ch) for (let i = 0; i < n; i++) m[i] += c[i] / ch.length;
  return { x: m, sr: r.sampleRate };
}
function resample(x, from, to) {
  if (from === to) return x;
  // simple low-pass (moving average) when downsampling, then linear interpolation
  let y = x;
  if (to < from) { const k = Math.max(1, Math.round(from / to)); y = new Float32Array(x.length); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= k) s -= x[i - k]; y[i] = s / Math.min(i + 1, k); } }
  const n = Math.floor(x.length * to / from), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = i * from / to, a = Math.floor(p), f = p - a; o[i] = (y[a] || 0) * (1 - f) + (y[a + 1] || 0) * f; }
  return o;
}
function wav(samples, sr) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return b;
}
const cache = {};
for (const [name, f, st, en, loop, rate] of JOBS) {
  if (!cache[f]) { await dec.reset(); cache[f] = load(f); }
  const { x, sr } = cache[f];
  const a = Math.floor(st * sr), b = Math.floor(en * sr), xf = Math.floor(XF * sr);
  let seg;
  if (loop) {
    // take [a, b + xf); fade the tail (b..b+xf) into the head (a..a+xf) -> seamless loop of length b-a
    const n = b - a; seg = new Float32Array(n);
    for (let i = 0; i < n; i++) seg[i] = x[a + i];
    for (let i = 0; i < xf; i++) { const w = i / xf; seg[i] = x[a + i] * w + (x[b + i] || 0) * (1 - w); }
  } else {
    seg = x.slice(a, b);
    const fi = Math.floor(0.004 * sr), fo = Math.floor(0.08 * sr);
    for (let i = 0; i < fi; i++) seg[i] *= i / fi;
    for (let i = 0; i < fo; i++) seg[seg.length - 1 - i] *= i / fo;
  }
  // remove DC, normalise: loops to RMS -18 dBFS, one-shots to peak -1 dBFS
  let m = 0; for (const v of seg) m += v; m /= seg.length; for (let i = 0; i < seg.length; i++) seg[i] -= m;
  let rms = 0, pk = 0; for (const v of seg) { rms += v * v; pk = Math.max(pk, Math.abs(v)); } rms = Math.sqrt(rms / seg.length);
  let g = loop ? 0.126 / rms : 0.89 / pk; if (pk * g > 0.97) g = 0.97 / pk;
  for (let i = 0; i < seg.length; i++) seg[i] *= g;
  const o = resample(seg, sr, rate);
  fs.writeFileSync(path.join(out, name + '.wav'), wav(o, rate));
  console.log(name, (o.length / rate).toFixed(2) + 's', Math.round(o.length * 2 / 1024) + 'KB', 'gain', g.toFixed(2));
}
dec.free();
