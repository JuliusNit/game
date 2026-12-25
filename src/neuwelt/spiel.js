// Neue Welt im Spiel (Julius, 2026-12-18: „mach die neue Map die echte Map des Spiels“).
// Hülle um NeuWelt + Häuser mit der Schnittstelle der alten World (world.js), die Auto, Verkehr, Navi,
// Polizei, Fußgänger und Minikarte erwarten:
//   topAt(x, z, y)  Fahrfläche unter einem Auto in Höhe y (Boden, Brücken/Highway, Tunnel; Häuser/Pfeiler als Wände)
//   isRoad, isWater, deckAt, graph (Straßennetz am Boden), hwPath (Highway), roadPoints, places, lamps, minimapCanvas
// Kollision aus Rastern mit 1 m: Boden (Gelände, Straßen, Höfe) bilinear, Hindernisse (Häuser, Pfeiler) als Säulen,
// darüber bis zu 4 Ebenen je Zelle (Brückendecks, Highway, Rampen, Tunnel und Einschnitte) samt Geländer.
import * as THREE from 'three';
import { NeuWelt, DekoFeld } from './welt.js';
import { buildHouses } from './haeuser.js';
import * as L from './layout.js';
import { riverwalkStep, riverwalkTops } from './promenade.js';
import { fuzoWaende, fuzoWege } from './fussgaengerzone.js';
import { PLATZ, F0, inViereck } from './cafeplatz.js';
import { hallStep } from './lagerhalle.js';
import { buildGraph } from '../citygen.js';
import { finishPath, pathAt, slicePath, CLS as OLDCLS } from '../geo.js';
import { hash3 } from '../voxel.js';
import { Karte } from './karte.js';
import { GAR_TYPES } from '../garagenTypen.js';
import { PALETTE } from '../blocks.js';
import WeltWorker from './worker.js?worker&inline';

const N = L.SIZE, G = L.G, K = 4;
const HALL_PROBE = [[0, 0.6], [-7, 0.1], [7, 0.1], [-14, 0.1], [14, 0.1]];   // [Abstand m, Gewicht] für tunnelAt
// Klassen der neuen Welt → Klassen des Verkehrs (geo.js CLS: Spuren, Rang)
const TRAFFIC_CLS = { boulevard: 'boulevard', avenue: 'avenue', gallery: 'avenue', street: 'street', promenade: 'street', lane: 'lane', country: 'country' };
const RAIL_H = 1.2;      // Geländer/Schutzwand über dem Deck
const UNDER = 1.5;       // ein Deck zählt erst, wenn das Auto höchstens so weit darunter ist

export class SpielWelt {
  constructor() {
    const W = this.W = new NeuWelt();
    // Jeder Worker hält eine eigene Kopie der Weltdaten (~100 MB) – auf dem Handy daher nur einer
    const touch = matchMedia('(pointer: coarse)').matches;
    W.initWorkers(() => new WeltWorker(), touch ? 1 : Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)));
    if (touch) W.lodAb = [40, 100];   // Handy: Detailstufen 8/m und 4/m früher (Julius, 2026-12-25), sonst ab 64 und 160 m
    const hs = this.hs = buildHouses(W);
    W.house = hs.mask; W.setTowers(hs.towers, hs.walk, hs.pave);
    this.N = N; this.G = G; this.neu = true;
    this.rounds = []; this.barriers = []; this.trees = []; this.cacti = []; this.buildings = []; this.parkSpots = [];
    this.monuments = []; this.details = {}; this.parkings = []; this.piers = [];
    // Gleis für den Zug (Mittellinie mit Höhe je Abtastpunkt)
    const B = W.roads.find((R) => R.cls.rail);
    this.railPath = finishPath(Array.from({ length: B.n }, (_, i) => ({ x: B.x[i], z: B.z[i], y: B.y[i] })).filter((p) => p.x < N - 2 && p.z < N - 2), false);   // nur bis zum Kartenrand
    this.collision();
    this.network();
    this.spots();
    this.placesFrom(hs.orte);
    this.lamps = W.lamps.filter((l) => !l.k).map((l) => ({ x: l.x, z: l.z, y: l.y + 5, by: l.y, rot: l.rot, city: true, hx: l.x + Math.sin(l.rot) * 1.3, hz: l.z + Math.cos(l.rot) * 1.3 }));
  }

  // ---------- Kollisionsraster ----------
  collision() {
    const W = this.W, NN = N * N;
    const gnd = this.gnd = new Float32Array(NN), obst = this.obst = new Float32Array(NN).fill(-1e9);
    const road = this.road = new Uint8Array(NN), water = this.water = new Uint8Array(NN);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = x + N * z;
      water[c] = W.wat[c];
      if (W.gcnt[c]) { gnd[c] = W.gy[c]; road[c] = 1; continue; }
      const p = W.paveAt(c, x + 0.5, z + 0.5);
      gnd[c] = !isNaN(p) ? p : W.yardH(x + 0.5, z + 0.5, W.th[c]) + ((W.foot[c] || W.pave?.wide[c]) && !W.wat[c] ? 0.15 : L.inFuzo(x + 0.5, z + 0.5) ? 0.12 : 0);   // Gehweg: Bordstein 15 cm
      if (!isNaN(p)) road[c] = 1;
    }
    // Häuser als Wände: Grundrisse auf einem 0,5-m-Raster (Mittelpunkt-Test), dazu das Bankhaus
    const F = this.fine = new Uint8Array(4 * NN), N2 = 2 * N;
    const fill = (q, v = 1) => {   // v: 1 = Haus (Wand 30 m hoch), sonst Höhe in 0,1 m
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      for (let j = Math.max(0, Math.floor(z0 * 2)); j <= Math.min(N2 - 1, Math.floor(z1 * 2)); j++) {
        const pz = (j + 0.5) / 2;
        for (let i = Math.max(0, Math.floor(x0 * 2)); i <= Math.min(N2 - 1, Math.floor(x1 * 2)); i++) {
          const px = (i + 0.5) / 2; let ins = false;
          for (let a = 0, b = q.length - 1; a < q.length; b = a++) if ((q[a][1] > pz) !== (q[b][1] > pz) && px < (q[b][0] - q[a][0]) * (pz - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0]) ins = !ins;
          if (ins) F[i + N2 * j] = v;
        }
      }
    };
    for (const [q, v] of this.hs.footprints || []) if (v >= 1 && v <= 3) fill(q);
    for (const T of this.hs.towers) {
      if (T.E) fill(T.E.map((e) => [e.px, e.pz]));   // Mittelhäuser und Hochhäuser: Umriss aus den Kanten
      if (Array.isArray(T.gar)) for (const g of T.gar) {             // Garagenbauten: Rechteck o + t·L + n·D (Seite von n nach dem Hüllquader)
        const [x0, z0, x1, z1] = T.bb, inb = (p) => p[0] > x0 - 0.6 && p[0] < x1 + 0.6 && p[1] > z0 - 0.6 && p[1] < z1 + 0.6;
        for (const sg of [1, -1]) {
          const q = [[0, 0], [g.L, 0], [g.L, g.D * sg], [0, g.D * sg]].map(([a, b]) => [g.o[0] + g.t[0] * a + g.n[0] * b, g.o[1] + g.t[1] * a + g.n[1] * b]);
          if (q.every(inb)) { fill(q); break; }
        }
      }
    }
    const cafe = this.hs.cafe;   // Café-Platz: Raum im Haus begehbar, Theke und Tische fest
    if (cafe) { for (const q of cafe.frei) fill(q, 0); for (const [q, h] of cafe.fest) fill(q, h >= 30 ? 1 : Math.round(h * 10)); this.gaeste = cafe.leute;
      // Bodenhöhe: Pflaster des Platzes, Holzboden im Café
      for (let z = Math.floor(PLATZ[1]); z < PLATZ[3]; z++) for (let x = Math.floor(PLATZ[0]) - 8; x < PLATZ[2]; x++) {
        const drin = inViereck(cafe.frei[0], x + 0.5, z + 0.5); if (drin || x + 0.5 > PLATZ[0]) gnd[x + N * z] = cafe.y + (drin ? F0 : 0.125);
      }
    }
    fill(L.BANKHAUS.poly);
    for (const [q, h] of fuzoWaende()) fill(q, Math.round(h * 10));   // Fußgängerzone: Bänke, Brunnen, Stände
    // Container im Hafen (unterste Lage) als Wände, damit die Containergassen echte Gassen sind
    for (const h of W.hafen || []) if (h.t === 'cont' && h.y0 < G + 1) { const [x0, z0, x1, z1] = h.bb; fill([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); }
    // Ebenen: Decks, Tunnel, Einschnitte
    const dy = this.dy = new Float32Array(NN * K).fill(NaN), dk = this.dk = new Uint8Array(NN * K);   // dk: 1 Deck, 3 offener Einschnitt, 4 überdeckter Tunnel
    this.halfOpen = new Uint8Array(NN);   // Galerie: überdeckt, aber eine Seite offen (weniger Hall)
    const put = (c, y, kind) => {
      const o = c * K;
      for (let q = 0; q < K; q++) {
        const e = dy[o + q];
        if (isNaN(e)) { dy[o + q] = y; dk[o + q] = kind; return; }
        const near = Math.abs(e - y) < (kind === 2 || dk[o + q] === 2 ? 1.6 : 0.6);
        if (!near) continue;
        if (kind === 2) return;                                   // Geländer nie über eine Fläche
        if (dk[o + q] === 2) { dy[o + q] = y; dk[o + q] = kind; return; }
        if (y > e) dy[o + q] = y;
        return;
      }
    };
    const dw = this.deckWeg = new Uint8Array(NN);   // Decks/Tunnel: Bit 1 Gehweg, Bit 2 Fahrbahn
    const raster = (pass) => {
      for (const R of W.roads) {
        if (R.cls.rail || !R.type) continue;
        const sides = R.half + R.walk;
        for (let i = 0; i < R.n; i++) {
          const t = R.type[i]; if (t === 0 || (pass === 2 && t !== 1)) continue;
          const nx = -R.tz[i], nz = R.tx[i], y = R.y[i];
          const Wd = t === -1 ? (R.cov[i] ? R.half + 1.5 : sides) : sides;
          if (pass === 0) {
            for (let off = -Wd + 0.1; off <= Wd - 0.1 + 1e-3; off += 0.4) {
              const x = Math.floor(R.x[i] + nx * off), z = Math.floor(R.z[i] + nz * off);
              if (x < 0 || z < 0 || x >= N || z >= N) continue;
              put(x + N * z, y, t === -1 ? (R.cov[i] ? 4 : 3) : 1);
              dw[x + N * z] |= Math.abs(off) > R.half ? 1 : 2;
              if (t === -1 && R.spec.open) this.halfOpen[x + N * z] = 1;
            }
          } else if (pass === 1) {
            if (t !== 1) continue;
            // Brüstung/Schutzwand an der Deckkante (letzter halber Meter), auf dem 0,5-m-Raster
            for (const sg of [-1, 1]) {
              // liegt daneben (bis 2,5 m) ein anderes Deck auf gleicher Höhe (Einfädelstreifen neben dem Highway)?
              // Dann keine Brüstung, sondern die Lücke mit Fahrbahn füllen.
              let join = 0;
              for (let a = Wd + 1.3; a <= Wd + 2.5 && !join; a += 0.4) {
                const x = Math.floor(R.x[i] + nx * a * sg), z = Math.floor(R.z[i] + nz * a * sg);
                if (x < 0 || z < 0 || x >= N || z >= N) continue;
                const o = (x + N * z) * K;
                for (let k = 0; k < K; k++) { const e = dy[o + k]; if (isNaN(e)) break; if (dk[o + k] === 1 && Math.abs(e - y) < 1.5) { join = a; break; } }
              }
              if (join) {
                for (let a = Wd; a <= join; a += 0.4) {
                  const x = Math.floor(R.x[i] + nx * a * sg), z = Math.floor(R.z[i] + nz * a * sg);
                  if (x >= 0 && z >= 0 && x < N && z < N) put(x + N * z, y, 1);
                }
                continue;
              }
              for (let a = Wd + 0.05; a <= Wd + 0.46; a += 0.2) for (const da of [0, 0.25]) {
                const x = Math.floor((R.x[i] + R.tx[i] * da + nx * a * sg) * 2), z = Math.floor((R.z[i] + R.tz[i] * da + nz * a * sg) * 2);
                if (x < 0 || z < 0 || x >= 2 * N || z >= 2 * N) continue;
                { rail[x + 2 * N * z] = Math.round(y * 10) + 1; railOwn[x + 2 * N * z] = R.idx + 1; }
              }
            }
            // Mittelschutzwand des Highways
            if (R.cls.barrier) for (let a = -0.3; a <= 0.31; a += 0.2) for (const da of [0, 0.25]) {
              const x = Math.floor((R.x[i] + R.tx[i] * da + nx * a) * 2), z = Math.floor((R.z[i] + R.tz[i] * da + nz * a) * 2);
              if (x >= 0 && z >= 0 && x < 2 * N && z < 2 * N) { rail[x + 2 * N * z] = Math.round(y * 10) + 1; railOwn[x + 2 * N * z] = R.idx + 1; }
            }
          } else {
            // wo eine andere Fahrbahn anschließt (Rampe in den Highway, Brücke an Brücke): keine Brüstung
            for (let off = -Wd + 0.6; off <= Wd - 0.6 + 1e-3; off += 0.25) {
              const x = Math.floor((R.x[i] + nx * off) * 2), z = Math.floor((R.z[i] + nz * off) * 2);
              if (x < 0 || z < 0 || x >= 2 * N || z >= 2 * N) continue;
              const k = x + 2 * N * z; if (rail[k] && railOwn[k] !== R.idx + 1 && Math.abs((rail[k] - 1) / 10 - y) < 1.5) rail[k] = 0;
            }
          }
        }
      }
    };
    const rail = this.rail = new Uint16Array(4 * NN), railOwn = new Uint16Array(4 * NN);   // Brüstung: Deckhöhe·10 + 1 je 0,5-m-Zelle
    raster(0); raster(1); raster(2);
    // Treppen der Flusspromenade: oben ist die Brückenbrüstung offen (wie im Bild)
    for (const s of riverwalkTops(W)) for (let j = Math.ceil(s.z0 * 2); j < s.z1 * 2 - 1; j++) for (let i = Math.floor((s.x - 1.5) * 2); i < (s.x + 1.5) * 2; i++) rail[i + 2 * N * j] = 0;
    // Laderampen der Lagerhallen: Zelle → Halle (für fussAt)
    this.docks = new Map();
    for (const T of this.hs.towers) if (T.t === 'hall') {
      const [x0, z0, x1, z1] = T.bb;
      for (let z = Math.floor(z0); z <= z1; z++) for (let x = Math.floor(x0); x <= x1; x++) {
        let hit = false; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) if (hallStep(T, x + a, z + b) !== null) hit = true;
        if (hit) this.docks.set(x + N * z, T);
      }
    }
    // Pfeiler unter Decks
    for (const p of W.piers || []) {
      const R = p.R, k = p.k, top = R.y[k] - 1, r = p.cols ? 1.2 : (p.w || 2) / 2;
      for (const o of p.cols || [0]) for (let dz = -Math.ceil(r); dz <= Math.ceil(r); dz++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        const px = R.x[k] - R.tz[k] * o, pz = R.z[k] + R.tx[k] * o, x = Math.floor(px + dx), z = Math.floor(pz + dz);   // Portalpfeiler: zwei Stützen neben der Straße
        if (x < 0 || z < 0 || x >= N || z >= N || Math.hypot(x + 0.5 - px, z + 0.5 - pz) > r + 0.2) continue;
        const c = x + N * z; obst[c] = Math.max(obst[c], top);
      }
    }
    // Highway/Rampen/hohe Brücken für das Navi (Ebene 1) wie in der alten Welt: deckF ≥ 0 = Deckhöhe
    this.deckF = new Float32Array(NN).fill(-1); this.deckRail = new Uint8Array(NN);
    for (let c = 0; c < NN; c++) {
      const o = c * K;
      for (let q = 0; q < K; q++) {
        const e = dy[o + q]; if (isNaN(e)) break;
        if (dk[o + q] === 1 && e > gnd[c] + 2.5) { this.deckF[c] = Math.max(this.deckF[c], e); this.deckRail[c] = 0; }
        // überdeckter Tunnel tief unter dem Gelände: für das Navi eigene Ebene (sonst „fährt“ die Route oben durch
        // die Häuser über dem Tunnel bzw. springt an Kreuzungen in den Tunnel); Übergang an den Portalen
        else if (dk[o + q] === 4 && e < gnd[c] - 2.5) { if (this.deckF[c] < 0) this.deckF[c] = e; }
        else road[c] = 1;
      }
    }
  }
  groundAt(x, z) {
    const fx = x - 0.5, fz = z - 0.5, i = Math.max(0, Math.min(N - 2, Math.floor(fx))), j = Math.max(0, Math.min(N - 2, Math.floor(fz)));
    const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j)), g = this.gnd, c = i + N * j;
    // keine Mischung über Stufen (Bordsteine, Mauern): Nachbarn mit > 0,6 m Abstand zählen wie die eigene Zelle
    const me = g[Math.floor(x) + N * Math.floor(z)];
    const a = Math.abs(g[c] - me) > 0.6 ? me : g[c], b = Math.abs(g[c + 1] - me) > 0.6 ? me : g[c + 1];
    const d = Math.abs(g[c + N] - me) > 0.6 ? me : g[c + N], e = Math.abs(g[c + N + 1] - me) > 0.6 ? me : g[c + N + 1];
    return (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
  }
  // Deckhöhe an (x, z) nahe der Ebene y0 (bilinear über Nachbarzellen derselben Ebene)
  deckSurf(x, z, y0) {
    const fx = x - 0.5, fz = z - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    let s = 0, w = 0;
    for (let q = 0; q < 4; q++) {
      const xi = i + (q & 1), zi = j + (q >> 1); if (xi < 0 || zi < 0 || xi >= N || zi >= N) continue;
      const o = (xi + N * zi) * K, wt = ((q & 1) ? u : 1 - u) * ((q >> 1) ? v : 1 - v);
      for (let k = 0; k < K; k++) {
        const e = this.dy[o + k]; if (isNaN(e)) break;
        if (this.dk[o + k] !== 2 && Math.abs(e - y0) < 0.6) { s += e * wt; w += wt; break; }
      }
    }
    return w > 0.05 ? s / w : y0;
  }
  // Fläche für Figuren: wie topAt, dazu die Laderampen samt Treppe (für Autos bleiben sie eine Wand)
  fussAt(x, z, y) {
    const T = this.docks.get(Math.floor(x) + N * Math.floor(z));
    if (T) { const h = hallStep(T, x, z); if (h !== null) return isNaN(h) ? this.groundAt(x, z) : h; }
    return this.topAt(x, z, y);
  }
  // Höchste Kamerahöhe für jemanden im Café (unter Türsturz und Markise), sonst Infinity
  kameraMax(x, z) { const c = this.hs.cafe; return c && c.frei.some((q) => inViereck(q, x, z)) ? c.y + 1.95 : Infinity; }
  // Boden g samt Haus oder Hindernis an (x, z)
  wandAt(x, z, g, c) {
    const f = this.fine[Math.floor(x * 2) + 2 * N * Math.floor(z * 2)];
    return f ? g + (f === 1 ? 30 : f / 10) : Math.max(g, this.obst[c]);
  }
  // Fläche unter einem Auto in Höhe y; ohne y die oberste, mit sehr kleinem y die unterste
  topAt(x, z, y) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return 999;
    const st = riverwalkStep(this.W, x, z);   // Promenaden-Treppe (massiv; das kurze Stück auf der Brücke nur von oben)
    if (st && (st.u >= 0 || y === undefined || st.y - UNDER <= y)) return st.y + (st.rail ? RAIL_H : 0);
    const c = xi + N * zi, g = this.groundAt(x, z), gs = this.wandAt(x, z, g, c);
    const o = c * K;
    // offener Einschnitt in dieser Zelle: dort gibt es kein Gelände darüber
    let open = false; for (let k = 0; k < K; k++) { if (isNaN(this.dy[o + k])) break; if (this.dk[o + k] === 3) open = true; }
    let best = -1e9, low = open ? 1e9 : gs;
    if (!open && (y === undefined || g - UNDER <= y)) best = gs;
    for (let k = 0; k < K; k++) {
      const e = this.dy[o + k]; if (isNaN(e)) break;
      const kind = this.dk[o + k], s = kind === 2 ? e + RAIL_H : this.deckSurf(x, z, e);
      if (kind !== 2 && s < low) low = s;
      if (y === undefined || e - UNDER <= y) { if (s > best) best = s; }
    }
    const rh = this.railAt(x, z, y);
    if (rh > best) best = rh;
    return best > -1e8 ? best : low;
  }
  // Ebene unter dem Auto: −1 Boden, sonst Index der Deck-Ebene
  layerAt(c, x, z, y) {
    const o = c * K; let open = false; for (let k = 0; k < K; k++) { if (isNaN(this.dy[o + k])) break; if (this.dk[o + k] === 3) open = true; }
    const g = this.groundAt(x, z); let best = !open && (y === undefined || g - UNDER <= y) ? this.wandAt(x, z, g, c) : -1e9, L = -1;
    for (let k = 0; k < K; k++) {
      const e = this.dy[o + k]; if (isNaN(e)) break;
      if ((y === undefined || e - UNDER <= y) && (this.dk[o + k] === 2 ? e + RAIL_H : e) > best) { best = this.dk[o + k] === 2 ? e + RAIL_H : e; L = k; }
    }
    return L;
  }
  // Oberkante der Brüstung an (x, z) für ein Auto in Höhe y (−1e9 = keine)
  railAt(x, z, y) {
    const rh = this.rail[Math.floor(x * 2) + 2 * N * Math.floor(z * 2)]; if (!rh) return -1e9;
    const e = (rh - 1) / 10;
    return y === undefined || (e - UNDER <= y && y < e + 3) ? e + RAIL_H : -1e9;
  }
  isWater(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    return this.water[xi + N * zi] === 1;
  }
  isRoad(x, z, y) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    if (this.railAt(x, z, y) > -1e8) return false;
    const c = xi + N * zi, Lr = this.layerAt(c, x, z, y);
    if (Lr >= 0) return this.dk[c * K + Lr] !== 2;
    return this.W.gcnt[c] > 0;
  }
  // Gehweg auf Brücke, Rampe oder im Tunnel (zählt für isRoad mit zur Straße)
  deckGehweg(x, z, y) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    const c = xi + N * zi;
    return this.deckWeg[c] === 1 && this.layerAt(c, x, z, y) >= 0;
  }
  deckAt(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    const o = (xi + N * zi) * K;
    for (let k = 0; k < K; k++) { const e = this.dy[o + k]; if (isNaN(e)) break; if (this.dk[o + k] === 1) return true; }
    return false;
  }
  // Wie sehr steckt man akustisch im Tunnel? 0 = draußen, 1 = ganz drin; Galerie (eine Seite offen) 0,6.
  // Tastet auch 7 und 14 m vor und hinter dem Auto ab, damit der Hall am Portal weich kommt und geht.
  tunnelAt(x, z, y, heading) {
    const s = Math.sin(heading), c = Math.cos(heading);
    let sum = 0;
    for (const [d, w] of HALL_PROBE) {
      const xi = Math.floor(x + s * d), zi = Math.floor(z + c * d);
      if (xi < 0 || zi < 0 || xi >= N || zi >= N) continue;
      const cell = xi + N * zi, o = cell * K;
      for (let k = 0; k < K; k++) {
        const e = this.dy[o + k]; if (isNaN(e)) break;
        if (this.dk[o + k] === 4 && y > e - 2 && y < e + 5) { sum += w * (this.halfOpen[cell] ? 0.6 : 1); break; }
      }
    }
    return sum;
  }
  get() { return 0; }

  // ---------- Straßennetz ----------
  network() {
    const W = this.W, roads = [];
    const ptsOf = (R, i0 = 0, i1 = R.n - 1) => { const pts = []; for (let i = i0; i <= i1; i++) pts.push({ x: R.x[i], z: R.z[i], y: R.y[i] }); return pts; };
    for (const R of W.roads) {
      const cls = TRAFFIC_CLS[R.spec.cls]; if (!cls || R.closed || R.n < 4) continue;
      // hohe Brücken (Deck über Gelände) bleiben im Netz, der Verkehr fährt drüber
      roads.push({ path: finishPath(ptsOf(R)), cls, half: OLDCLS[cls].half, src: R });
    }
    for (const k of L.RINGS) {
      const R = W.roads.find((q) => q.closed && q.spec.id === k.id);
      const pts = []; for (let i = 0; i < R.n; i += 2) pts.push({ x: R.x[i], z: R.z[i], y: R.y ? R.y[i] : G });
      this.rounds.push({ x: k.x, z: k.z, rIn: k.r - L.CLS.ring.half, rOut: k.r + L.CLS.ring.half, name: k.name, path: finishPath(pts, true) });
    }
    const graph = this.graph = buildGraph(roads, this.rounds);
    // wie world.js: Teilpfade je Kante, Arm-Winkel, Knotengröße an spitzen Einmündungen, Ampelphasen
    for (const e of graph.edges) e.path = slicePath(e.road.path, e.s0, e.s1);
    for (const n of graph.nodes) {
      for (const x of n.edges) {
        const P = x.e.path, p = x.end === 0 ? pathAt(P, Math.min(P.len, n.clear + 2)) : pathAt(P, Math.max(0, P.len - n.clear - 2));
        x.ang = Math.atan2(p.x - n.x, p.z - n.z);
      }
      if (n.type !== 'round') for (let i = 0; i < n.edges.length; i++) for (let j = i + 1; j < n.edges.length; j++) {
        let d = Math.abs(n.edges[i].ang - n.edges[j].ang) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d;
        if (d < 0.15 || d >= Math.PI / 2) continue;
        n.clear = Math.max(n.clear, Math.min(24, (n.edges[i].e.half + n.edges[j].e.half) / Math.sin(d) + 1));
      }
      const a0 = n.edges.length ? n.edges[0].ang : 0;
      for (const x of n.edges) x.phase = Math.abs(Math.cos(x.ang - a0)) > 0.7 ? 0 : 1;
      n.off = hash3(Math.floor(n.x), 5, Math.floor(n.z)) * 18;
    }
    // Highway (Mittellinie, beide Richtungen) für den Highway-Verkehr
    const H = W.roads.find((R) => R.spec.id === 'H');
    if (H) { this.hwPath = finishPath(ptsOf(H)); this.hwLanes = [2.9, 8.2]; }
    // Auf-/Abfahrten (Trompeten, Kleeblätter) für Rennstrecken (racepool.js): Punkte in Fahrtrichtung,
    // auf = Boden → Highway, dir = befahrene Highway-Richtung (+1 = mit wachsendem s, rechte Fahrbahn +n), hw = Anschluss am Highway
    this.ramps = [];
    if (H) for (const R of W.roads) {
      if (R.spec.cls !== 'ramp') continue;
      const hi = R.y[R.n - 1] > R.y[0] ? R.n - 1 : 0, sg = hi ? -1 : 1;
      const tx = R.x[hi] - R.x[hi + sg * 6], tz = R.z[hi] - R.z[hi + sg * 6];
      let p = null, bd = 1e9; for (const q of this.hwPath.pts) { const d = (q.x - R.x[hi]) ** 2 + (q.z - R.z[hi]) ** 2; if (d < bd) { bd = d; p = q; } }
      const dir = Math.sign((R.x[hi] - p.x) * p.nx + (R.z[hi] - p.z) * p.nz), auf = Math.sign(tx * p.tx + tz * p.tz) === dir;
      const pts = ptsOf(R); if (auf !== (hi === R.n - 1)) pts.reverse();
      this.ramps.push({ name: R.spec.name, auf, dir, pts, hw: [R.x[hi], R.z[hi]] });
    }
  }
  spots() {
    // Wege der Fußgängerzone für worldfx.js Pedestrians: wie Gehwegkanten, beidseits 1 m neben der Mittellinie
    this.fussWege = fuzoWege().map((pts) => { const path = finishPath(pts.map(([x, z]) => ({ x, z, y: G })), false); return { cls: 'fuzo', path, len: path.len, half: -0.25, a: { clear: 0 }, b: { clear: 0 } }; });
    const g = this.graph;
    this.roadPoints = [];
    for (const e of g.edges) {
      const Lh = e.path.len;
      for (let s = e.a.clear + 6; s < Lh - e.b.clear - 6; s += 28) {
        const p = pathAt(e.path, s), o = OLDCLS[e.cls].lanes[0];
        const q = { x: p.x + p.nx * o, z: p.z + p.nz * o, y: p.y, h: Math.atan2(p.tx, p.tz) };
        if (this.isRoad(q.x, q.z, q.y + 0.3) && !this.isWater(q.x, q.z) && Math.abs(this.topAt(q.x, q.z, q.y + 0.3) - q.y) < 0.5) { q.y = this.topAt(q.x, q.z, q.y + 0.3); this.roadPoints.push(q); }
      }
    }
    this.farPoints = [];
    if (this.hwPath) for (let s = 60; s < this.hwPath.len - 60; s += 120) { const p = pathAt(this.hwPath, s); this.farPoints.push({ x: p.x + p.nx * 2.9, z: p.z + p.nz * 2.9, y: p.y }); }
  }
  // Orte aus orte.js: Startgarage = Spielergarage, Tuning, Autohaus, Immobilienmakler
  placesFrom(orte) {
    this.places = [];
    const door = (o) => {
      // Tür: nächste Straßenstelle (Fußweg von der Garage zum Auto)
      let best = null, bd = 1e9;
      for (let a = 0; a < 16; a++) for (let r = 2; r <= 10; r += 2) {
        const x = o.x + Math.cos(a / 16 * Math.PI * 2) * r, z = o.z + Math.sin(a / 16 * Math.PI * 2) * r;
        if (this.topAt(x, z, o.y + 0.5) - o.y < 0.4 && r < bd) { bd = r; best = { x, z }; }
      }
      return best || { x: o.x, z: o.z + 1 };
    };
    const start = orte.find((o) => o.start);
    if (start) this.places.push({ type: 'garage', gid: 'start', name: 'Startgarage', x: start.x, z: start.z, y: start.y, door: door(start), room: start.room });
    // weitere Garagen (Haus, Hof-Garage, Große Garage, Alte Lagerhalle): kaufbar (main.js syncGarages), Kennung = Art + Nummer
    const nk = {};
    for (const o of orte) if (o.type === 'garage' && !o.start) {
      const k = nk[o.size] = (nk[o.size] || 0) + 1;
      this.places.push({ type: 'garage', gid: o.size + k, size: o.size, name: (GAR_TYPES[o.size]?.name || o.name) + (orte.filter((q) => q.size === o.size).length > 1 ? ' ' + k : ''), x: o.x, z: o.z, y: o.y, door: door(o), extra: true, room: o.room });
    }
    for (const o of orte) if (o.type === 'tuning' || o.type === 'autohaus' || o.type === 'makler') this.places.push({ type: o.type, name: o.name, x: o.x, z: o.z, y: o.y, door: door(o) });
  }

  // ---------- Darstellung ----------
  buildMeshes() {
    this.group = new THREE.Group();
    this.chunkGroup = new THREE.Group(); this.group.add(this.chunkGroup);
    this.deko = new DekoFeld(this.group, this.W);
    this.group.add(this.hs.group);
    return this.group;
  }
  updateStreaming(x, z, r, budgetMs = 4) {
    // erstes Bild: nur der Nahbereich sofort (Hauptthread), alles Weitere bauen die Worker
    if (budgetMs === Infinity) { this.W.updateStreaming(this.chunkGroup, x, z, 70, 1e9); budgetMs = 4; }
    return this.W.updateStreaming(this.chunkGroup, x, z, Math.min(r, 520), budgetMs);
  }
  // vor dem Zeichnen: Laternen, Bäume und Tunnellichter im Blickfeld einsammeln
  sicht(camera, schatten) { this.deko.sicht(this.W.chunks, camera, schatten); }
  preload(x, z) { if (this.chunkGroup) this.W.updateStreaming(this.chunkGroup, x, z, 260, 2); }
  // Kartenbild mit mehreren Pixeln je Meter (karte.js); wird immer mit Zielgröße N × N gezeichnet
  minimapCanvas() { return (this.karte = new Karte(this.W, N, G)).canvas; }
}
export { PALETTE };
