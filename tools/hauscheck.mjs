// Prüft die mittelhohen Häuserzeilen der neuen Welt auf Lücken zur Straße: node tools/hauscheck.mjs [bild.png x0 z0 x1 z1 [px/m]]
// Statt x0 z0 x1 z1 geht auch eine Liste „mitten=x,z;x,z …“ (je 64 × 64 m, Raster mit 4 Spalten).
// Läuft jede Blockkante der mittleren Zone ab: Steht höchstens 3 m hinter der Baulinie kein Haus, ist dort eine Lücke.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { serialize, deserialize } from 'node:v8';
import { deflateSync } from 'node:zlib';
import { NeuWelt } from '../src/neuwelt/welt.js';
import { buildHouses } from '../src/neuwelt/haeuser.js';
// HAUS_CACHE=datei: fertiges Gelände zwischenspeichern (nur solange welt.js/layout.js gleich bleiben)
const T0 = performance.now(), CF = process.env.HAUS_CACHE; let W;
if (CF && existsSync(CF)) W = Object.assign(Object.create(NeuWelt.prototype), deserialize(readFileSync(CF)));
if (process.argv[2]) {
  W = new NeuWelt();
  if (CF) { const o = {}; for (const [k, v] of Object.entries(W)) try { serialize(v); o[k] = v; } catch { /* Funktionen, Meshes */ } writeFileSync(CF, serialize(o)); }
}
const T1 = performance.now(); W.hausTest = true;
const hs = buildHouses(W); console.log('Zeit Gelände', Math.round(T1 - T0), 'Häuser', Math.round(performance.now() - T1));
const { F, lab, blocks: bls, dA, yards, ZONE, drives } = W.hausTest, N = 1280;
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// Häuser in 0,25-m-Zellen rastern (kleine Fugen sichtbar); id je Haus
const S = 4, M = N * S, hm = new Uint16Array(M * M); let nh = 0, over = 0;
const blocks = {}; for (const b of bls) blocks[b.id] = b;
const houses = hs.footprints.filter(([, v]) => v >= 1 && v <= 3);
for (const [q, v] of houses) {
  nh++; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (let j = Math.floor(z0 * S); j <= z1 * S; j++) for (let i = Math.floor(x0 * S); i <= x1 * S; i++) if (i >= 0 && j >= 0 && i < M && j < M && inside(q, (i + 0.5) / S, (j + 0.5) / S)) { if (hm[i + M * j]) over++; hm[i + M * j] = nh; }
}
// Lücken: Zellen im Streifen Baulinie+0,6 … +3 m, die an der Straße liegen und in keinem Haus; zusammenhängend je Block
const free = new Uint8Array(N * N), list = [];
const D = (c) => { const x = c % N, z = (c / N) | 0; let n = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (!hm[x * S + i + M * (z * S + j)]) n++; return n > 8; };
let edge = 0;
for (let c = N; c < N * N - N; c++) {
  const b = lab[c]; if (b < 0 || blocks[b].maxF < 7) continue; const z = blocks[b].zone; if (z !== 'mid') continue;
  if (F[c] < 1.6 || F[c] >= 2.8 || dA[c] > 3.8) continue; edge++;
  const dq = drives.get(b); if (dq && inside(dq, c % N + 0.5, ((c / N) | 0) + 0.5)) continue;   // gewollte Hofeinfahrt
  if (D(c)) free[c] = 1;
}
const seen = new Uint8Array(N * N);
for (let c = 0; c < N * N; c++) if (free[c] && !seen[c]) {
  const st = [c]; seen[c] = 1; let n = 0, x0 = N, x1 = 0, z0 = N, z1 = 0;
  while (st.length) { const k = st.pop(), x = k % N, z = (k / N) | 0; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = k + i + N * j; if (free[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
  const len = Math.hypot(x1 - x0 + 1, z1 - z0 + 1); if (n >= 2) list.push({ b: lab[c], zone: blocks[lab[c]].zone, len: +len.toFixed(1), x: (x0 + x1) >> 1, z: (z0 + z1) >> 1 });
}
const nb = new Set(bls.filter((b) => b.maxF >= 7 && b.zone === 'mid').map((b) => b.id));
const hist = {}; for (const g of list) { const k = g.len < 3 ? '<3' : g.len < 6 ? '3-6' : g.len < 10 ? '6-10' : g.len < 20 ? '10-20' : '>20'; hist[k] = (hist[k] || 0) + 1; }
const st = hs.stats; console.log('Häuser', st.houses, 'hoch', st.high, 'mittel', st.mid, 'klein', st.low, 'Höfe', st.hoefe, 'Reihengaragen', st.reihengaragen, 'Treffen', st.treffen, 'Orte', hs.orte.length); console.log('Blöcke', nb.size, 'Lücken', list.length, JSON.stringify(hist), 'Überlappung m²', (over / S / S).toFixed(1));
if (process.env.HOCH) writeFileSync(process.env.HOCH, houses.filter(([, v]) => v === 3).map(([q]) => q.flat().map((v) => v.toFixed(2)).join()).sort().join('\n') + '\nBANK ' + JSON.stringify(hs.bankLoops));
// Blöcke nach Nummer (blocknummern.js)
const per = {}; for (const g of list) (per[g.b] ||= []).push(g); 
const nper = {}; for (const id of nb) { const k = (per[id] || []).length; nper[k] = (nper[k] || 0) + 1; } console.log('Lücken je Block', JSON.stringify(nper)); console.log('Hofeinfahrten', drives.size, [...drives].map(([id, q]) => { const y = yards.find((v) => v.id === id); return `${q[0].map((v) => v | 0)} Straße ${W.th[W.c(q[0][0], q[0][1])].toFixed(1)} Hof ${y?.y.toFixed(1)}`; }).join('; '), '| genutzte Höfe:', yards.filter((y) => y.used).map((y) => `${y.cx | 0},${y.cz | 0}${drives.has(y.id) ? 'E' : ''}`).join(' '), '| Garagen', hs.orte.filter((o) => o.type === 'garage').map((o) => `${o.size}@${o.x | 0},${o.z | 0}`).join(' '));
for (const [b, g] of Object.entries(per)) console.log(b, blocks[b].zone, blocks[b].n + 'm²', yards.find((y) => y.id === +b)?.used ? 'Hof genutzt' : '', g.map((q) => `${q.len}@${q.x},${q.z}`).join(' '));
if (process.argv[2]) {
  const f = process.argv[2], mit = process.argv[3]?.startsWith('mitten=') ? process.argv[3].slice(7).split(';').map((v) => v.split(',').map(Number)) : null;
  const [X0, Z0, X1, Z1, sc = 4] = mit ? [0, 0, 64 * Math.min(4, mit.length), 64 * Math.ceil(mit.length / 4), 5] : process.argv.slice(3).map(Number), w = Math.round((X1 - X0) * sc), h = Math.round((Z1 - Z0) * sc), raw = Buffer.alloc((w * 3 + 1) * h);
  const ln = new Set(); for (const [a, b, c] of W.hausFront || []) for (const [p, q] of [[a, b], [a, c]]) for (let t = 0; t <= 1; t += 0.01) ln.add(Math.floor((p[0] + (q[0] - p[0]) * t) * S) + M * Math.floor((p[1] + (q[1] - p[1]) * t) * S));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let x = X0 + (i + 0.5) / sc, z = Z0 + (j + 0.5) / sc; if (mit) { const m = mit[(x >> 6) + 4 * (z >> 6)]; if (!m || x % 64 < 0.5 || z % 64 < 0.5) continue; x = m[0] - 32 + x % 64; z = m[1] - 32 + z % 64; }
    const c = Math.floor(x) + N * Math.floor(z), id = hm[Math.floor(x * S) + M * Math.floor(z * S)];
    let col = dA[c] < -3 ? [70, 70, 75] : dA[c] < 0 ? [120, 120, 125] : lab[c] >= 0 ? [205, 200, 185] : [110, 150, 90];
    if (id) { const v = houses[id - 1][1], k = 0.65 + 0.35 * ((id * 7 % 10) / 10); col = (v === 3 ? [60, 90, 200] : v === 2 ? [60, 170, 90] : [220, 190, 80]).map((a) => a * k); }
    else if (free[c]) col = [230, 40, 40];
    if (mit && ln.has(Math.floor(x * S) + M * Math.floor(z * S))) col = [255, 255, 0];
    const o = j * (w * 3 + 1) + 1 + i * 3; raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2];
  }
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(~c >>> 0, b.length + 4); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
