// Prozedurale Voxel-Welt (640 × 640 m):
// Stadt in der Mitte (vierspurige Hauptstraßen + normales Raster), Fluss mit Brücken,
// Highway-Ring mit Auffahrten, Wüste im Westen (Driftplatz), Berge mit Wald und
// Serpentinen im Osten, Bahnstrecke im Norden.
import * as THREE from 'three';
import { hash3, meshVoxels, geometriesToGroup } from './voxel.js';

export const N = 640;      // Weltgröße in Voxeln (1 Voxel = 1 m)
export const H = 72;       // max. Höhe
export const GROUND = 8;   // Straßenniveau (Oberkante)
// Stadtraster: Außenring und Mittelachsen sind vierspurig (halbe Breite 7 m)
const ROAD_HALVES = [7, 4, 4, 7, 4, 4, 7];
export const ROADS = [194, 237, 277, 320, 363, 403, 446];
export const ROADW = {}; ROADS.forEach((r, i) => (ROADW[r] = ROAD_HALVES[i]));
export const halfOf = (r) => ROADW[r] ?? 4;
export const CITY0 = ROADS[0], CITY1 = ROADS[ROADS.length - 1];
export const CMIN = CITY0 - 7, CMAX = CITY1 + 7;
export const CX = 320;
export const HW_Y = GROUND + 3;   // Highway liegt auf einem Damm

export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, ASPHALT: 4, LINE: 5, SIDEWALK: 6, WATER: 7, SAND: 8,
  WALL1: 9, WALL2: 10, WALL3: 11, WALL4: 12, WALL5: 13, WALL6: 14, WINDOW: 15, ROOF: 16,
  WOOD: 17, LEAVES: 18, BRIDGE: 19, RAIL: 20, SNOW: 21, GDOOR: 22, SIGN_BANK: 23, SIGN_SHOP: 24,
  SIGN_GARAGE: 25, LAMP: 26, POLE: 27, LEAVES2: 28, SIGN_DECO: 29, ROCK: 30, WINDOW_DARK: 31,
  LINE_W: 32, GUARD: 33, GRAVEL: 34, REDROCK: 35, INVIS: 36, SIGN_CAR: 37, DRYGRASS: 38, CONCRETE: 39,
};

export const PALETTE = [];
const P = (id, color, extra = {}) => (PALETTE[id] = { color, ...extra });
P(B.GRASS, 0x5fa83b, { jitter: 0.1, tile: 1 });
P(B.DIRT, 0x8a5a33, { jitter: 0.08, tile: 2 });
P(B.STONE, 0x8b8f94, { jitter: 0.08, tile: 3 });
P(B.ASPHALT, 0x3a3d42, { jitter: 0.04, tile: 4 });
P(B.LINE, 0xe8d36a, { jitter: 0.05, tile: 5 });
P(B.LINE_W, 0xe9ebe6, { jitter: 0.03, tile: 5 });
P(B.SIDEWALK, 0xa9a59c, { jitter: 0.04, tile: 6 });
P(B.WATER, 0x2f7fc4, { group: 'water', jitter: 0.12 });
P(B.SAND, 0xd8c48a, { jitter: 0.06, tile: 8 });
P(B.WALL1, 0xc9b79c, { tile: 10, jitter: 0.04 }); P(B.WALL2, 0xb5654a, { tile: 9, jitter: 0.04 }); P(B.WALL3, 0x8fa3b3, { tile: 11, jitter: 0.03 });
P(B.WALL4, 0xe0dccf, { tile: 10, jitter: 0.04 }); P(B.WALL5, 0x8a6a5a, { tile: 9, jitter: 0.04 }); P(B.WALL6, 0xd9a35b, { tile: 11, jitter: 0.03 });
P(B.WINDOW, 0x6fa4c9, { group: 'lit', jitter: 0, tile: 40 });
P(B.WINDOW_DARK, 0x34495e, { jitter: 0, tile: 41 });
P(B.ROOF, 0x55585c, { jitter: 0.06, tile: 13 });
P(B.WOOD, 0x6b4a2b, { hidden: true });
P(B.INVIS, 0x000000, { hidden: true });
P(B.LEAVES, 0x3f8a2e, { jitter: 0.22, tile: 31 });
P(B.LEAVES2, 0x2f6e2a, { jitter: 0.22, tile: 31 });
P(B.BRIDGE, 0x9a948a, { jitter: 0.04, tile: 16 });
P(B.CONCRETE, 0xb3b0a8, { jitter: 0.03, tile: 16 });
P(B.RAIL, 0xc0392b, { jitter: 0.03, tile: 20 });
P(B.GUARD, 0xc4c8cc, { jitter: 0.02, tile: 22 });
P(B.GRAVEL, 0x7a7067, { jitter: 0.12, tile: 21 });
P(B.SNOW, 0xf2f4f5, { jitter: 0.03, tile: 19 });
P(B.GDOOR, 0x7d7f82, { jitter: 0.02, tile: 17 });
P(B.SIGN_BANK, 0x27ae60, { group: 'glow', jitter: 0.05 });
P(B.SIGN_SHOP, 0xe74c3c, { group: 'glow', jitter: 0.05 });
P(B.SIGN_GARAGE, 0xf39c12, { group: 'glow', jitter: 0.05 });
P(B.SIGN_CAR, 0x9b59b6, { group: 'glow', jitter: 0.05 });
P(B.LAMP, 0xfff1b8, { hidden: true });
P(B.POLE, 0x4a4d52, { hidden: true });
P(B.SIGN_DECO, 0x3498db, { group: 'glow', jitter: 0.05 });
P(B.ROCK, 0x6f6a64, { jitter: 0.1, tile: 18 });
P(B.REDROCK, 0xb5653a, { jitter: 0.1, tile: 18 });
P(B.DRYGRASS, 0xb7a45a, { jitter: 0.12, tile: 1 });

// --- Rauschen ---
function vnoise(x, z, seed) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash3(xi, seed, zi), b = hash3(xi + 1, seed, zi);
  const c = hash3(xi, seed, zi + 1), d = hash3(xi + 1, seed, zi + 1);
  const u = s(xf), v = s(zf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) {
  return vnoise(x / 48, z / 48, 1) * 0.6 + vnoise(x / 20, z / 20, 2) * 0.3 + vnoise(x / 8, z / 8, 3) * 0.1;
}
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

export function riverX(z) {
  return 341.5 + 6 * Math.sin(z * 0.035) + 2.5 * Math.sin(z * 0.11 + 1.3);
}
export function railZ(x) {
  return 90 + 10 * Math.sin(x * 0.011);
}

// Biome
export const desertW = (x) => smooth(175, 115, x);
const mountW = (x) => smooth(478, 525, x);

// --- Pfade (Highway, Landstraßen, Bahn) ---
// ctrl: [{x,z,y}], Catmull-Rom in xz, Höhe linear. Ergebnis: dichte Stützpunkte mit Tangente.
export function buildPath(ctrl, closed = false, step = 0.5) {
  const n = ctrl.length;
  const at = (i) => closed ? ctrl[(i + n) % n] : ctrl[Math.max(0, Math.min(n - 1, i))];
  const pts = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const len = Math.hypot(p2.x - p1.x, p2.z - p1.z);
    const k = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push({ x: cr(p0.x, p1.x, p2.x, p3.x), z: cr(p0.z, p1.z, p2.z, p3.z), y: lerp(p1.y, p2.y, t) });
    }
  }
  if (!closed) { const l = ctrl[n - 1]; pts.push({ x: l.x, z: l.z, y: l.y }); }
  let s = 0;
  const L = pts.length;
  for (let i = 0; i < L; i++) {
    const pa = closed ? pts[(i - 1 + L) % L] : pts[Math.max(0, i - 1)];
    const pb = closed ? pts[(i + 1) % L] : pts[Math.min(L - 1, i + 1)];
    let tx = pb.x - pa.x, tz = pb.z - pa.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const p = pts[i];
    p.tx = tx; p.tz = tz; p.nx = -tz; p.nz = tx; // n = rechte Seite in Fahrtrichtung
    if (i > 0) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    p.s = s;
  }
  return { pts, closed, len: s + (closed ? Math.hypot(pts[0].x - pts[L - 1].x, pts[0].z - pts[L - 1].z) : 0) };
}

// Highway: „Squircle“ um die Stadt (gerade Seiten, weite Kurven), mit leichtem Schwung
function highwayCtrl() {
  const A = 172, p = 6, M = 160, out = [];
  for (let i = 0; i < M; i++) {
    const u = i / M, th = u * Math.PI * 2;
    const c = Math.cos(th), s = Math.sin(th);
    const x = A * Math.sign(c) * Math.abs(c) ** (2 / p), z = A * Math.sign(s) * Math.abs(s) ** (2 / p);
    let nx = Math.sign(x) * Math.abs(x / A) ** (p - 1), nz = Math.sign(z) * Math.abs(z / A) ** (p - 1);
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const wob = 6 * Math.sin(u * Math.PI * 2 * 8 + 0.6);
    out.push({ x: CX + x + nx * wob, z: CX + z + nz * wob, y: HW_Y });
  }
  return out;
}

export class World {
  constructor() {
    this.d = new Uint8Array(N * H * N);
    this.top = new Int16Array(N * N);      // Oberkante (fahrbare Höhe)
    this.water = new Uint8Array(N * N);    // 1 = Wassersäule
    this.road = new Uint8Array(N * N);     // 1 = Straße/Brücke
    this.places = [];
    this.lamps = []; this.barriers = []; this.trees = []; this.cacti = []; this.buildings = []; this.parks = []; this.blocks = [];
    this.generate();
  }
  idx(x, y, z) { return x + N * (y + H * z); }
  get(x, y, z) {
    if (x < 0 || z < 0 || x >= N || z >= N || y < 0 || y >= H) return 0;
    return this.d[x + N * (y + H * z)];
  }
  set(x, y, z, v) {
    if (x < 0 || z < 0 || x >= N || z >= N || y < 0 || y >= H) return;
    this.d[x + N * (y + H * z)] = v;
  }
  column(x, z, h, topId, subId = B.DIRT) {
    for (let y = 0; y < h; y++) this.set(x, y, z, y === h - 1 ? topId : y > h - 4 ? subId : B.STONE);
  }
  // Straße des Stadtrasters an (x,z)?
  cityRoad(x, z) {
    if (x < CMIN || x >= CMAX || z < CMIN || z >= CMAX) return null;
    for (const r of ROADS) { const h = ROADW[r]; if (z >= r - h && z < r + h) return { axis: 'x', r }; }
    for (const r of ROADS) { const h = ROADW[r]; if (x >= r - h && x < r + h) return { axis: 'z', r }; }
    return null;
  }

  baseHeight(x, z) {
    const dx = Math.max(CMIN - x, 0, x - CMAX), dz = Math.max(CMIN - z, 0, z - CMAX);
    const dCity = Math.hypot(dx, dz);
    const f = fbm(x, z);
    const meadow = GROUND + smooth(4, 40, dCity) * f * 6;
    const hills = GROUND + 1 + f * 20 + vnoise(x / 90, z / 90, 21) * 10;
    const dune = Math.abs(Math.sin(x * 0.08 + z * 0.03 + vnoise(x / 30, z / 30, 8) * 4)) * vnoise(x / 26, z / 26, 9) * 5;
    const mesaN = vnoise(x / 42, z / 42, 11);
    const desert = GROUND + 1 + dune + 16 * smooth(0.72, 0.76, mesaN);
    const g = Math.exp(-(((x - 600) ** 2) + ((z - 330) ** 2)) / (2 * 75 * 75));
    const mEnv = smooth(100, 170, z) * smooth(610, 540, z);
    const mount = GROUND + 4 + Math.max(0, x - 485) * 0.12 + (30 * g + f * 10) * mEnv + f * 6;
    let o = hills;
    o = lerp(o, desert, desertW(x));
    o = lerp(o, mount, mountW(x));
    return lerp(meadow, o, smooth(28, 70, dCity));
  }

  generate() {
    const rng = (a, b, c) => hash3(a, b, c);
    const NN = N * N;
    const hArr = new Float32Array(NN);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) hArr[x + N * z] = this.baseHeight(x, z);

    // --- Pfade stempeln ---
    const kind = new Uint8Array(NN);        // 0 nichts, 1 Straße, 2 Highway, 4 Platz, 5 Bahn
    const roadY = new Int16Array(NN);
    const roadF = new Float32Array(NN);   // exakte (ungerundete) Fahrbahnhöhe für schräge Straßen
    this.roadF = roadF;
    const lat = new Float32Array(NN), along = new Float32Array(NN).fill(99), sArr = new Float32Array(NN);
    const pid = new Uint8Array(NN);
    const blendT = new Float32Array(NN).fill(9), blendY = new Float32Array(NN);
    const edgeY = new Int16Array(NN).fill(-1), edgeG = new Uint8Array(NN), edgeA = new Float32Array(NN); // edgeA: Winkel zur Straße hin
    const paths = [];
    this.paths = paths;
    const stamp = (path, o) => {
      const id = paths.length + 1;
      paths.push({ ...o, path, id });
      const { half, blend = 10, k = 1, guard = 0 } = o;
      for (const p of path.pts) {
        for (let off = -(half + blend); off <= half + blend; off += 0.5) {
          const cx = Math.floor(p.x + p.nx * off), cz = Math.floor(p.z + p.nz * off);
          if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue;
          const c = cx + N * cz;
          const a = Math.abs(off);
          if (a <= half) {
            const ex = cx + 0.5 - p.x, ez = cz + 0.5 - p.z;
            const al = Math.abs(ex * p.tx + ez * p.tz);
            if (kind[c] === 5 && k !== 5) { kind[c] = k; roadY[c] = Math.round(p.y); roadF[c] = p.y; pid[c] = 255; }
            else if (kind[c] && pid[c] !== id) { pid[c] = 255; } // Überlappung (Kreuzung)
            else if (!kind[c] || al < along[c]) {
              kind[c] = k; roadY[c] = Math.round(p.y); roadF[c] = p.y; pid[c] = id;
              lat[c] = ex * p.nx + ez * p.nz; along[c] = al; sArr[c] = p.s;
            }
            blendT[c] = 0; blendY[c] = p.y;
          } else {
            const t = (a - half) / blend;
            if (a <= half + 1.25 && guard) { const yy = Math.round(p.y); if (yy > edgeY[c]) { edgeY[c] = yy; edgeG[c] = guard; const sg = off > 0 ? -1 : 1; edgeA[c] = Math.atan2(sg * p.nx, sg * p.nz); } }
            if (t < blendT[c]) { blendT[c] = t; blendY[c] = p.y; }
          }
        }
      }
      return path;
    };

    // Bahn zuerst (Straßen überschreiben den Schotter an Bahnübergängen)
    const railCtrl = [];
    for (let x = -20; x <= N + 20; x += 20) railCtrl.push({ x, z: railZ(x), y: GROUND + 1 + Math.max(0, x - 495) * 0.06 });
    this.railPath = stamp(buildPath(railCtrl), { half: 2.5, blend: 8, k: 5 });

    const hw = buildPath(highwayCtrl(), true);
    this.hwPath = hw;
    const cross = (fn) => { let best = null, bd = 1e9; for (const p of hw.pts) { const d = fn(p); if (d < bd) { bd = d; best = p; } } return best; };
    const hE = cross((p) => p.x > CX ? Math.abs(p.z - CX) : 1e9);
    const hW = cross((p) => p.x < CX ? Math.abs(p.z - CX) : 1e9);
    const hN = cross((p) => p.z < CX ? Math.abs(p.x - CX) : 1e9);
    const hS = cross((p) => p.z > CX ? Math.abs(p.x - CX) : 1e9);
    const G = GROUND;

    // Zubringer (vierspurig, mit Rampe auf den Damm)
    const conn = [];
    conn.push([{ x: CMAX - 2, z: CX, y: G }, { x: hE.x - 32, z: CX, y: G }, { x: hE.x - 12, z: CX, y: HW_Y }, { x: hE.x + 12, z: CX, y: HW_Y }, { x: hE.x + 22, z: CX, y: HW_Y }]);
    conn.push([{ x: CMIN + 2, z: CX, y: G }, { x: hW.x + 32, z: CX, y: G }, { x: hW.x + 12, z: CX, y: HW_Y }, { x: hW.x - 12, z: CX, y: HW_Y }, { x: hW.x - 34, z: CX, y: G + 2 }, { x: 128, z: CX, y: G + 2 }]);
    const rzN = railZ(CX);
    conn.push([{ x: CX, z: CMIN + 2, y: G }, { x: CX, z: hN.z + 32, y: G }, { x: CX, z: hN.z + 12, y: HW_Y }, { x: CX, z: hN.z - 12, y: HW_Y }, { x: CX, z: hN.z - 32, y: G + 1 }, { x: CX, z: rzN, y: G + 1 }, { x: CX, z: 52, y: G + 1 }]);
    conn.push([{ x: CX, z: CMAX - 2, y: G }, { x: CX, z: hS.z - 32, y: G }, { x: CX, z: hS.z - 12, y: HW_Y }, { x: CX, z: hS.z + 12, y: HW_Y }, { x: CX, z: hS.z + 22, y: HW_Y }]);
    this.connPaths = conn.map((c) => stamp(buildPath(c), { half: 7, blend: 9, k: 1, mark: 'wide', guard: 2 }));
    this.railCrossing = { x: CX, z: rzN };

    // Serpentine (Ost): vom Highway den Berg hinauf
    const sx0 = hE.x + 20;
    const serp = [{ x: sx0, z: CX }, { x: sx0 + 8, z: CX - 6 }, { x: sx0 + 10, z: CX - 40 }, { x: sx0 + 6, z: 262 }, { x: sx0 + 12, z: 246 }, { x: sx0 + 22, z: 246 },
      { x: sx0 + 28, z: 262 }, { x: sx0 + 24, z: 300 }, { x: sx0 + 30, z: 340 }, { x: sx0 + 26, z: 384 }, { x: sx0 + 32, z: 400 }, { x: sx0 + 42, z: 400 },
      { x: sx0 + 48, z: 384 }, { x: sx0 + 44, z: 340 }, { x: sx0 + 50, z: 300 }, { x: sx0 + 46, z: 262 }, { x: sx0 + 52, z: 246 }, { x: sx0 + 62, z: 246 },
      { x: sx0 + 68, z: 262 }, { x: sx0 + 70, z: 300 }, { x: 598, z: 318 }];
    const SUMMIT = G + 34;
    const heights = (pts, y0, y1) => {
      let tot = 0; for (let i = 1; i < pts.length; i++) tot += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      let acc = 0; pts[0].y = y0;
      for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); pts[i].y = lerp(y0, y1, acc / tot); }
    };
    heights(serp, HW_Y, SUMMIT);
    this.serpPath = stamp(buildPath(serp), { half: 4.5, blend: 7, k: 1, mark: 'serp', guard: 1 });
    this.summit = { x: 604, z: 330, y: SUMMIT };
    // Abfahrt nach Süden (Touge) zurück zum Highway
    const hSE = cross((p) => Math.hypot(p.x - 500, p.z - 470));
    const tg = [{ x: 604, z: 342 }, { x: 618, z: 372 }, { x: 600, z: 400 }, { x: 622, z: 430 }, { x: 604, z: 462 }, { x: 578, z: 478 }, { x: 560, z: 500 }, { x: 532, z: 512 }, { x: 512, z: 498 },
      { x: hSE.x + 8, z: hSE.z + 8 }, { x: hSE.x, z: hSE.z }];
    heights(tg, SUMMIT, HW_Y);
    this.tougePath = stamp(buildPath(tg), { half: 4.5, blend: 7, k: 1, mark: 'serp', guard: 1 });

    // Highway (nach den Zubringern)
    stamp(hw, { half: 9, blend: 12, k: 2, mark: 'hw', guard: 2 });
    // Auffahrten: geschwungene Rampen zwischen Zubringer und Highway (Stadtseite)
    const jn = [[hE, -1, 0], [hW, 1, 0], [hN, 0, 1], [hS, 0, -1]];
    for (const [J, ax, az] of jn) {
      const i0 = hw.pts.indexOf(J);
      for (const sgn of [-1, 1]) {
        const Q = hw.pts[(i0 + sgn * 90 + hw.pts.length) % hw.pts.length]; // ~45 m entlang
        const toC = { x: CX - Q.x, z: CX - Q.z }; const tl = Math.hypot(toC.x, toC.z);
        const Bp = { x: Q.x + toC.x / tl * 6.5, z: Q.z + toC.z / tl * 6.5, y: HW_Y };
        const lx = Q.x - J.x, lz = Q.z - J.z; // seitliche Richtung
        const A0 = { x: J.x + ax * 48, z: J.z + az * 48, y: G };
        const A = { x: J.x + ax * 36 + lx * 0.16, z: J.z + az * 36 + lz * 0.16, y: G };
        const Mp = { x: J.x + ax * 22 + lx * 0.55, z: J.z + az * 22 + lz * 0.55, y: (G + HW_Y) / 2 + 0.6 };
        stamp(buildPath([A0, A, Mp, Bp]), { half: 3.5, blend: 6, k: 1, mark: 'ramp', guard: 1 });
      }
    }

    // Plätze: Driftplatz (Wüste), Gipfel, Bahnhof
    const pads = [];
    const pad = (x0, z0, x1, z1, y, circle) => {
      pads.push({ x0, z0, x1, z1, y, circle });
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (let z = Math.floor(z0) - 12; z < z1 + 12; z++) for (let x = Math.floor(x0) - 12; x < x1 + 12; x++) {
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z;
        let dist;
        if (circle) dist = Math.max(0, Math.hypot(x + 0.5 - cx, z + 0.5 - cz) - (x1 - x0) / 2);
        else dist = Math.hypot(Math.max(x0 - x - 0.5, 0, x + 0.5 - x1), Math.max(z0 - z - 0.5, 0, z + 0.5 - z1));
        if (dist === 0) { if (kind[c] !== 2) { kind[c] = 4; roadY[c] = y; roadF[c] = y; pid[c] = 254; } blendT[c] = 0; blendY[c] = y; }
        else { const t = dist / 12; if (t < blendT[c]) { blendT[c] = t; blendY[c] = y; } }
      }
    };
    pad(36, 282, 130, 358, G + 2, false);
    this.driftPad = { x: 83, z: 320 };
    pad(586, 312, 622, 348, SUMMIT, true);
    pad(300, 40, 340, 58, G + 1, false);
    this.pads = pads;

    // --- Säulen schreiben ---
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const c = x + N * z;
        let h = hArr[c];
        const rdx = Math.abs(x + 0.5 - riverX(z));
        h = lerp(GROUND - 1, h, smooth(8, 26, rdx));       // Flusstal
        const inCity = x >= CMIN && x < CMAX && z >= CMIN && z < CMAX;
        if (inCity) h = GROUND;
        if (blendT[c] < 1) h = lerp(blendY[c], h, smooth(0, 1, blendT[c]));
        const edge = Math.min(x, z, N - 1 - x, N - 1 - z);
        if (edge < 5) h = Math.max(h, GROUND + 26 - edge * 2);
        h = Math.max(1, Math.min(H - 6, Math.round(h)));
        const cr = this.cityRoad(x, z);
        let k = kind[c];
        let ry = roadY[c];
        if (cr && (!k || k === 5)) { k = 1; ry = GROUND; roadF[c] = GROUND; pid[c] = 253; }
        const riverCell = rdx < 6;
        const riverBed = () => {
          const bed = GROUND - 4;
          this.column(x, z, bed, B.SAND, B.SAND);
          for (let y = bed; y < GROUND - 1; y++) this.set(x, y, z, B.WATER);
        };
        if (k && k !== 5) {
          this.road[c] = 1;
          if (riverCell) {
            riverBed();
            for (let y = ry - 2; y < ry; y++) this.set(x, y, z, y === ry - 1 ? B.ASPHALT : B.BRIDGE);
            if (ry - 2 > GROUND - 1 && (x % 8 < 2) && (z % 8 < 2)) for (let y = GROUND - 1; y < ry - 2; y++) this.set(x, y, z, B.CONCRETE); // Pfeiler
            this.top[c] = ry;
            continue;
          }
          this.column(x, z, ry, B.ASPHALT, ry > GROUND ? B.CONCRETE : B.DIRT);
          this.top[c] = ry;
          continue;
        }
        if (k === 5) {
          if (riverCell) { riverBed(); this.set(x, roadY[c] - 1, z, B.BRIDGE); this.set(x, roadY[c] - 2, z, B.BRIDGE); }
          else this.column(x, z, roadY[c], B.GRAVEL, B.GRAVEL);
          this.top[c] = roadY[c];
          continue;
        }
        if (riverCell) { riverBed(); this.water[c] = 1; this.top[c] = GROUND - 4; continue; }
        let top = B.GRASS;
        const dw = desertW(x);
        const slope = Math.abs(hArr[Math.min(NN - 1, c + 1)] - hArr[Math.max(0, c - 1)]) + Math.abs(hArr[Math.min(NN - 1, c + N)] - hArr[Math.max(0, c - N)]);
        if (rdx < 9 && h <= GROUND) top = B.SAND;
        else if (dw > 0.55 + vnoise(x / 10, z / 10, 4) * 0.2) top = slope > 3 || h > GROUND + 9 ? B.REDROCK : B.SAND;
        else if (dw > 0.25) top = B.DRYGRASS;
        else if (h > GROUND + 40) top = B.SNOW;
        else if (slope > 4.5 || edge < 5) top = B.ROCK;
        const sub = top === B.SAND ? B.SAND : top === B.REDROCK ? B.REDROCK : top === B.ROCK ? B.ROCK : B.DIRT;
        this.column(x, z, h, top, sub);
        this.top[c] = h;
      }
    }

    // --- Markierungen auf Pfaden ---
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = x + N * z;
      if (!this.road[c] || pid[c] >= 253) continue;
      const Pp = paths[pid[c] - 1]; if (!Pp) continue;
      const y = this.top[c] - 1;
      if (this.get(x, y, z) !== B.ASPHALT) continue;
      const al = Math.abs(lat[c]), s = sArr[c];
      let m = 0;
      if (Pp.mark === 'hw') {
        if (al < 0.5) m = B.LINE;
        else if (Math.abs(al - 3.6) < 0.4 && s % 9 < 4.5) m = B.LINE_W;
        else if (Math.abs(al - 7.4) < 0.5) m = B.LINE_W;
      } else if (Pp.mark === 'wide') {
        if (al < 0.5) m = B.LINE;
        else if (Math.abs(al - 3.5) < 0.5 && s % 6 < 3) m = B.LINE_W;
      } else if (Pp.mark === 'serp') {
        if (al < 0.5 && s % 5 < 2.5) m = B.LINE;
        else if (Math.abs(al - 3.9) < 0.5) m = B.LINE_W;
      }
      if (m) this.set(x, y, z, m);
    }
    // Stadtstraßen: Mittellinien, Spurlinien, Zebrastreifen
    const nearI = (t, pad2) => ROADS.some((q) => Math.abs(t + 0.5 - q) < ROADW[q] + pad2);
    for (const r of ROADS) {
      const h = ROADW[r];
      for (let t = CMIN; t < CMAX; t++) {
        for (const ax of ['x', 'z']) {
          const mark = (b, id) => {
            const xx = ax === 'x' ? t : b, zz = ax === 'x' ? b : t;
            if (this.get(xx, GROUND - 1, zz) === B.ASPHALT && !this.water[xx + N * zz]) this.set(xx, GROUND - 1, zz, id);
          };
          if (nearI(t, 0)) continue;
          if (nearI(t, 3)) { for (let b = r - h + 1; b < r + h - 1; b++) if ((b & 1) === 0) mark(b, B.LINE_W); continue; }
          if (nearI(t, 4)) continue;
          if (h === 4) { if ((t % 6) < 3) mark(r, B.LINE); }
          else { mark(r - 1, B.LINE); mark(r, B.LINE); if ((t % 6) < 3) { mark(r - 4, B.LINE_W); mark(r + 3, B.LINE_W); } }
        }
      }
    }
    // Driftplatz-Kreise
    {
      const pd = pads[0];
      for (const [cx, cz, r] of [[58, 320, 13], [108, 320, 13], [83, 320, 30]]) {
        for (let a = 0; a < Math.PI * 2; a += 0.01) {
          const x = Math.floor(cx + Math.cos(a) * r), z = Math.floor(cz + Math.sin(a) * r);
          if (this.get(x, pd.y - 1, z) === B.ASPHALT) this.set(x, pd.y - 1, z, r < 20 ? B.LINE_W : (Math.floor(a * 12) % 2 ? B.RAIL : B.LINE_W));
        }
      }
    }

    // --- Leitplanken / Brückengeländer ---
    const isRoadAt = (x, z) => x >= 0 && z >= 0 && x < N && z < N && this.road[x + N * z];
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const c = x + N * z;
      if (this.road[c] || kind[c] === 5) continue;
      let gy = -1;
      if (edgeY[c] >= 0) {
        const ey = edgeY[c];
        if (edgeG[c] === 2 || this.top[c] < ey - 1.5 || this.water[c]) gy = ey;
      }
      if (this.water[c] && gy < 0) {
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n2 = c + dx + N * dz; if (this.road[n2] && !this.water[n2]) gy = Math.max(gy, this.top[n2]); }
      }
      if (gy < 0) continue;
      // Lücke, wenn auf zwei gegenüberliegenden Seiten Straße liegt (Einmündung)
      if ((isRoadAt(x + 1, z) && isRoadAt(x - 1, z)) || (isRoadAt(x, z + 1) && isRoadAt(x, z - 1))) continue;
      const wasWater = this.water[c];
      if (wasWater) { this.water[c] = 0; this.set(x, gy - 1, z, B.BRIDGE); }
      else for (let y = this.top[c]; y < gy; y++) this.set(x, y, z, B.CONCRETE);
      // Sichtbar ist nur das feine Modell (src/barriers.js); die Blöcke bleiben als Kollision
      this.set(x, gy, z, B.INVIS);
      this.set(x, gy + 1, z, B.INVIS);
      let ang = edgeA[c];
      if (edgeY[c] < 0) { // Richtung zur Straße aus den Nachbarn
        let rx = 0, rz = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if ((dx || dz) && isRoadAt(x + dx, z + dz)) { rx += dx; rz += dz; }
        ang = Math.atan2(rx, rz);
      }
      this.barriers.push({ x: x + 0.5, y: gy, z: z + 0.5, ang, type: wasWater ? 'bridge' : edgeG[c] === 2 ? 'wall' : 'beam' });
      this.top[c] = gy + 2;
    }

    // --- Häuserblöcke ---
    const special = [
      { type: 'garage', bx: 2, bz: 2, lot: 0 },
      { type: 'bank', bx: 4, bz: 1, lot: 1 },
      { type: 'tuning', bx: 1, bz: 3, lot: 3 },
      { type: 'moebel', bx: 4, bz: 3, lot: 2 },
      { type: 'autohaus', bx: 2, bz: 4, lot: 0 },
      { type: 'bank', bx: 1, bz: 5, lot: 1 },
      { type: 'tuning', bx: 5, bz: 4, lot: 1 },
    ];
    for (let bz = 0; bz < ROADS.length - 1; bz++) {
      for (let bx = 0; bx < ROADS.length - 1; bx++) {
        const x0 = ROADS[bx] + ROADW[ROADS[bx]], x1 = ROADS[bx + 1] - ROADW[ROADS[bx + 1]];
        const z0 = ROADS[bz] + ROADW[ROADS[bz]], z1 = ROADS[bz + 1] - ROADW[ROADS[bz + 1]];
        this.blocks.push({ x0, z0, x1, z1 });
        for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
          if (x < x0 + 2 || x >= x1 - 2 || z < z0 + 2 || z >= z1 - 2) {
            if (this.top[x + N * z] === GROUND && !this.water[x + N * z]) this.set(x, GROUND - 1, z, B.SIDEWALK);
          }
        }
        const isPark = rng(bx, 77, bz) < 0.16;
        const lots = [[x0 + 2, z0 + 2], [x0 + 16, z0 + 2], [x0 + 2, z0 + 16], [x0 + 16, z0 + 16]];
        lots.forEach(([lx, lz], li) => {
          const sp = special.find((s) => s.bx === bx && s.bz === bz && s.lot === li);
          let nearRiver = false;
          for (let z = lz; z < lz + 14; z += 2) if (Math.abs(lx + 7 - riverX(z)) < 18) nearRiver = true;
          if (sp && !nearRiver) { this.buildSpecial(sp.type, lx, lz, bx, bz, li); return; }
          if (isPark || nearRiver) { this.buildPark(lx, lz); return; }
          this.buildHouse(lx, lz, bx, bz, li);
        });
      }
    }
    // Bahnsteig am Bahnhof
    for (let x = 300; x < 344; x++) {
      const rz = Math.floor(railZ(x));
      for (let z = rz + 4; z < rz + 8; z++) { const c = x + N * z; if (this.road[c]) continue; for (let y = this.top[c]; y < GROUND + 2; y++) this.set(x, y, z, B.SIDEWALK); }
    }

    // --- Laternen ---
    for (const r of ROADS) {
      const h = ROADW[r];
      for (let t = CMIN + 4; t < CMAX - 4; t += 14) {
        this.lamp(t, r - h - 1, 0, true);
        this.lamp(r + h, t, -Math.PI / 2, true);
      }
    }
    for (const Pp of paths) {
      if (Pp.k === 5 || Pp.mark === 'ramp') continue;
      const every = Pp.k === 2 ? 30 : 36;
      let next = 10;
      for (const p of Pp.path.pts) {
        if (p.s < next) continue;
        next += every;
        const sides = Pp.k === 2 ? [1, -1] : [(Math.floor(p.s / every) % 2) ? 1 : -1];
        for (const side of sides) {
          const off = Pp.half + 2.4;
          const x = Math.floor(p.x + p.nx * off * side), z = Math.floor(p.z + p.nz * off * side);
          this.lamp(x, z, Math.atan2(-p.nx * side, -p.nz * side), false);
        }
      }
    }

    // --- Bäume, Kakteen ---
    for (let i = 0; i < 9000; i++) {
      const x = 6 + Math.floor(rng(i, 5, 9) * (N - 12)), z = 6 + Math.floor(rng(i, 6, 3) * (N - 12));
      const c = x + N * z;
      const inCity = x > CMIN - 4 && x < CMAX + 4 && z > CMIN - 4 && z < CMAX + 4;
      if (inCity || this.road[c] || this.water[c] || kind[c] === 5) continue;
      if (this.isRoadCellNear(x, z, 4) || blendT[c] < 0.35) continue;
      const blk = this.get(x, this.top[c] - 1, z);
      if (blk === B.ROCK || blk === B.SNOW || blk === B.GRAVEL || blk === B.REDROCK || blk === B.CONCRETE || blk === B.GUARD || blk === B.INVIS || blk === B.POLE || blk === B.LAMP) continue;
      if (Math.abs(x - riverX(z)) < 10) continue;
      const dw = desertW(x);
      if (blk === B.SAND || dw > 0.6) {
        if (rng(i, 8, 8) < 0.07) this.cactus(x, z, i);
        continue;
      }
      const forest = vnoise(x / 40, z / 40, 31);
      const mw = mountW(x);
      const dens = mw * 0.85 + (forest > 0.5 ? 0.5 : 0.08) * (1 - mw) * (1 - dw);
      if (rng(i, 9, 9) > dens) continue;
      this.tree(x, z, i);
    }

    // Oberkanten neu berechnen
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      if (this.water[x + N * z]) continue;
      for (let y = H - 1; y >= 0; y--) {
        const b = this.get(x, y, z);
        if (b && b !== B.WATER) { this.top[x + N * z] = y + 1; break; }
      }
    }

    this.intersections = [];
    for (const a of ROADS) for (const b of ROADS) this.intersections.push({ x: a, z: b, hx: ROADW[a], hz: ROADW[b] });

    this.roadPoints = [];
    for (const a of ROADS) for (const b of ROADS) {
      this.roadPoints.push({ x: a, z: b });
      if (b + 20 < CMAX) { this.roadPoints.push({ x: a, z: b + 20 }); this.roadPoints.push({ x: b + 20, z: a }); }
    }
    this.roadPoints = this.roadPoints.filter((p) => this.isRoad(p.x, p.z) && !this.isWater(p.x, p.z));
    this.farPoints = [];
    for (let i = 0; i < hw.pts.length; i += 90) { const p = hw.pts[i]; this.farPoints.push({ x: p.x + p.nx * 3.5, z: p.z + p.nz * 3.5 }); }
    this.farPoints.push({ x: 83, z: 300 }, { x: 604, z: 330 }, { x: 320, z: 50 });
    this.farPoints = this.farPoints.filter((p) => this.isRoad(p.x, p.z) && !this.isWater(p.x, p.z));
    this.buildRoadSlopes();
  }

  // Schräge Fahrbahn statt 1-m-Stufen: Jede Gitterecke bekommt den Mittelwert der exakten
  // Höhen der angrenzenden Straßenzellen. Zellen, deren Ecken nicht alle auf Blockhöhe liegen,
  // werden als schräges Viereck gezeichnet (oberste Blöcke entfernt, darunter bleibt alles).
  // topAt() interpoliert auf diesen Zellen bilinear, das Auto rollt also glatt hoch und runter.
  buildRoadSlopes() {
    const N1 = N + 1;
    const cH = new Float32Array(N1 * N1);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      let sum = 0, n = 0;
      for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) {
        const x = i + dx, z = j + dz;
        if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const c = x + N * z;
        if (this.road[c]) { sum += this.roadF[c]; n++; }
      }
      cH[i + N1 * j] = n ? sum / n : -1;
    }
    this.cornerH = cH;
    this.slopeCell = new Uint8Array(N * N);
    this.slopeTop = new Uint8Array(N * N);
    this.slopeInfo = [];
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = x + N * z;
      if (!this.road[c]) continue;
      const t = this.top[c];
      const h = [cH[x + N1 * z], cH[x + 1 + N1 * z], cH[x + N1 * (z + 1)], cH[x + 1 + N1 * (z + 1)]];
      if (h.every((v) => Math.abs(v - t) < 0.02)) continue;
      // Nur Straßen, deren Oberkante wirklich die Fahrbahn ist (nichts drauf gebaut)
      const topId = this.get(x, t - 1, z);
      if (topId !== B.ASPHALT && topId !== B.LINE && topId !== B.LINE_W && topId !== B.RAIL) continue;
      const fl = Math.floor(Math.min(...h) - 0.001);
      for (let y = fl; y < t; y++) this.set(x, y, z, 0);
      const subId = this.get(x, fl - 1, z) || B.CONCRETE;
      this.slopeCell[c] = 1;
      this.slopeTop[c] = topId;
      this.slopeInfo.push({ x, z, h, fl, topId, subId });
    }
  }

  // Mesh der schrägen Fahrbahnzellen (gleiche Attribute wie der Voxel-Mesher → gleiche Pixel-Texturen)
  buildSlopeMesh() {
    const pos = [], nor = [], colr = [], tile = [], idx = [];
    const col = new THREE.Color();
    const quad = (v, n, id, x, y, z) => {
      const p = PALETTE[id] || PALETTE[B.ASPHALT];
      const j = p.jitter ?? 0.07;
      const sh = 1 - j / 2 + hash3(x, y, z) * j;
      col.setHex(p.color);
      const base = pos.length / 3;
      for (const q of v) { pos.push(q[0], q[1], q[2]); nor.push(n[0], n[1], n[2]); colr.push(col.r * sh, col.g * sh, col.b * sh); tile.push(p.tile || 0); }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    for (const S of this.slopeInfo) {
      const { x, z, h, fl, topId, subId } = S;
      const [h00, h10, h01, h11] = h;
      // Normale aus den Diagonalen (00→11) × (01→10)
      const ax = 1, ay = h11 - h00, az = 1, bx = 1, by = h10 - h01, bz = -1;
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      quad([[x, h01, z + 1], [x + 1, h11, z + 1], [x + 1, h10, z], [x, h00, z]], [nx, ny, nz], topId, x, fl, z);
      // Seitenschürzen zu Nachbarn ohne Straße, damit keine Lücken unter der Kante sichtbar sind
      const edges = [
        [1, 0, [[x + 1, h11, z + 1], [x + 1, h10, z]], [1, 0, 0]],
        [-1, 0, [[x, h00, z], [x, h01, z + 1]], [-1, 0, 0]],
        [0, 1, [[x, h01, z + 1], [x + 1, h11, z + 1]], [0, 0, 1]],
        [0, -1, [[x + 1, h10, z], [x, h00, z]], [0, 0, -1]],
      ];
      for (const [dx, dz, e, n] of edges) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < N && zz < N && this.slopeCell[xx + N * zz]) continue;
        if (Math.max(e[0][1], e[1][1]) <= fl + 0.01) continue;
        quad([[e[0][0], fl, e[0][2]], [e[1][0], fl, e[1][2]], e[1], e[0]], n, subId, x, fl, z);
      }
    }
    if (!pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    geo.setAttribute('tile', new THREE.Float32BufferAttribute(tile, 1));
    geo.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    return geo;
  }

  isRoadCellNear(x, z, r) {
    for (let dz = -r; dz <= r; dz += r) for (let dx = -r; dx <= r; dx += r) {
      const xx = x + dx, zz = z + dz;
      if (xx >= 0 && zz >= 0 && xx < N && zz < N && this.road[xx + N * zz]) return true;
    }
    return false;
  }

  lamp(x, z, rot, cityLamp) {
    if (x < 0 || z < 0 || x >= N || z >= N) return;
    const c = x + N * z;
    if (this.road[c] || this.water[c]) return;
    const by = this.top[c];
    if (cityLamp && by !== GROUND) return;
    const b = this.get(x, by - 1, z);
    if (b === B.GUARD || b === B.RAIL || b === B.INVIS || b === B.GRAVEL) return;
    for (let y = by; y < by + 5; y++) this.set(x, y, z, B.POLE);
    this.set(x, by + 5, z, B.LAMP);
    this.lamps.push({ x: x + 0.5, y: by + 5, by, z: z + 0.5, rot, city: cityLamp, hx: x + 0.5 + Math.sin(rot) * 1.3, hz: z + 0.5 + Math.cos(rot) * 1.3 });
  }

  tree(x, z, seed) {
    const h0 = this.top[x + N * z];
    const th = 3 + Math.floor(hash3(seed, 1, 1) * 3);
    for (let y = 0; y < th + 2; y++) this.set(x, h0 + y, z, B.WOOD);
    this.trees.push({ x: x + 0.5, y: h0, z: z + 0.5, seed, scale: 0.85 + hash3(seed, 3, 3) * 0.4, pine: mountW(x) > 0.5 && hash3(seed, 4, 4) < 0.7 });
  }
  cactus(x, z, seed) {
    const h0 = this.top[x + N * z];
    for (let y = 0; y < 3; y++) this.set(x, h0 + y, z, B.WOOD);
    this.cacti.push({ x: x + 0.5, y: h0, z: z + 0.5, seed });
  }

  buildPark(lx, lz) {
    this.parks.push({ lx, lz });
    for (let x = lx; x < lx + 14; x++) for (let z = lz; z < lz + 14; z++) {
      if (this.top[x + N * z] === GROUND && this.get(x, GROUND - 1, z) !== B.SIDEWALK && !this.water[x + N * z]) this.set(x, GROUND - 1, z, B.GRASS);
    }
    const s = lx * 31 + lz;
    for (let i = 0; i < 3; i++) {
      const x = lx + 2 + Math.floor(hash3(s, i, 4) * 10), z = lz + 2 + Math.floor(hash3(s, i, 5) * 10);
      if (this.top[x + N * z] === GROUND && !this.water[x + N * z]) this.tree(x, z, s + i);
    }
  }

  buildHouse(lx, lz, bx, bz, li) {
    const s = bx * 17 + bz * 131 + li * 7;
    const w = 9 + Math.floor(hash3(s, 1, 0) * 5);
    const d = 9 + Math.floor(hash3(s, 2, 0) * 5);
    const cx = (bx + 0.5) / 6 - 0.5, cz = (bz + 0.5) / 6 - 0.5;
    const centrality = 1 - Math.min(1, Math.hypot(cx, cz) * 1.6);
    const h = 6 + Math.floor(hash3(s, 3, 0) * 10 + centrality * 32 * hash3(s, 4, 0));
    const wall = B.WALL1 + Math.floor(hash3(s, 5, 0) * 6);
    const ox = lx + Math.floor((14 - w) / 2), oz = lz + Math.floor((14 - d) / 2);
    this.buildings.push({ ox, oz, w, d, h, s });
    for (let x = ox; x < ox + w; x++) for (let z = oz; z < oz + d; z++) {
      const edgeX = x === ox || x === ox + w - 1, edgeZ = z === oz || z === oz + d - 1;
      for (let y = GROUND; y < GROUND + h; y++) {
        let id = wall;
        const fy = (y - GROUND) % 4;
        const onFace = edgeX || edgeZ;
        const along = edgeX && !edgeZ ? z - oz : x - ox;
        if (onFace && !(edgeX && edgeZ) && y > GROUND && fy >= 1 && fy <= 2 && along % 3 !== 0) {
          id = hash3(x, y, z) < 0.45 ? B.WINDOW : B.WINDOW_DARK;
        }
        this.set(x, y, z, id);
      }
      this.set(x, GROUND + h, z, edgeX || edgeZ ? wall : B.ROOF);
    }
    if (h > 14 && hash3(s, 6, 0) < 0.6) {
      for (let x = ox + 2; x < ox + 5; x++) for (let z = oz + 2; z < oz + 5; z++) for (let y = GROUND + h; y < GROUND + h + 2; y++) this.set(x, y, z, B.STONE);
    }
  }

  buildSpecial(type, lx, lz, bx, bz, li) {
    const cfg = {
      garage: { wall: B.WALL2, sign: B.SIGN_GARAGE, h: 6, w: 12, d: 11, name: 'Deine Garage' },
      bank: { wall: B.WALL4, sign: B.SIGN_BANK, h: 12, w: 12, d: 12, name: 'Bank' },
      tuning: { wall: B.WALL5, sign: B.SIGN_SHOP, h: 7, w: 13, d: 12, name: 'Tuning-Shop' },
      moebel: { wall: B.WALL3, sign: B.SIGN_DECO, h: 8, w: 12, d: 12, name: 'Möbelhaus' },
      autohaus: { wall: B.WALL4, sign: B.SIGN_CAR, h: 7, w: 13, d: 12, name: 'Autohaus' },
    }[type];
    const doorSouth = li < 2;
    const ox = lx + Math.floor((14 - cfg.w) / 2);
    const oz = doorSouth ? lz : lz + 14 - cfg.d;
    for (let x = ox; x < ox + cfg.w; x++) for (let z = oz; z < oz + cfg.d; z++) {
      for (let y = GROUND; y < GROUND + cfg.h; y++) this.set(x, y, z, cfg.wall);
      this.set(x, GROUND + cfg.h, z, B.ROOF);
    }
    const fz = doorSouth ? oz : oz + cfg.d - 1;
    const dir = doorSouth ? -1 : 1;
    const doorW = type === 'garage' ? 6 : 4;
    const dx0 = ox + Math.floor((cfg.w - doorW) / 2);
    for (let x = dx0; x < dx0 + doorW; x++) for (let y = GROUND; y < GROUND + (type === 'garage' ? 4 : 3); y++) this.set(x, y, fz, type === 'garage' ? B.GDOOR : B.WINDOW_DARK);
    for (let x = ox + 1; x < ox + cfg.w - 1; x++) this.set(x, GROUND + cfg.h - 1, fz + dir, cfg.sign);
    if (type !== 'garage') {
      const wh = type === 'autohaus' ? 4 : 2;
      for (let x = ox + 1; x < ox + cfg.w - 1; x++) if (x < dx0 - 1 || x > dx0 + doorW) {
        for (let y = GROUND + 1; y <= GROUND + wh; y++) this.set(x, y, fz, B.WINDOW);
      }
    }
    const roadZ = doorSouth ? ROADS[bz] : ROADS[bz + 1];
    const off = Math.max(1.5, ROADW[roadZ] - 2.5);
    this.places.push({ type, name: cfg.name, x: dx0 + doorW / 2, z: roadZ + (doorSouth ? off : -off), door: { x: dx0 + doorW / 2, z: fz } });
  }

  topAt(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return 999;
    const c = xi + N * zi;
    if (this.slopeCell && this.slopeCell[c]) { // schräge Fahrbahn: bilinear zwischen den Ecken
      const N1 = N + 1, cH = this.cornerH, u = x - xi, v = z - zi;
      const a = cH[xi + N1 * zi], b = cH[xi + 1 + N1 * zi], d = cH[xi + N1 * (zi + 1)], e = cH[xi + 1 + N1 * (zi + 1)];
      return (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
    }
    return this.top[c];
  }
  isWater(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    return this.water[xi + N * zi] === 1;
  }
  isRoad(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return false;
    return this.road[xi + N * zi] === 1;
  }

  buildMeshes() {
    const group = new THREE.Group();
    const CH = 32;
    for (let cz = 0; cz < N; cz += CH) for (let cx = 0; cx < N; cx += CH) {
      let maxY = 0, minY = H;
      for (let z = Math.max(0, cz - 1); z < Math.min(N, cz + CH + 1); z++) for (let x = Math.max(0, cx - 1); x < Math.min(N, cx + CH + 1); x++) {
        const t = this.top[x + N * z];
        if (z >= cz && z < cz + CH && x >= cx && x < cx + CH) maxY = Math.max(maxY, t + 1);
        minY = Math.min(minY, t);
      }
      const geos = meshVoxels({ x0: cx, y0: Math.max(0, minY - 3), z0: cz, x1: cx + CH, y1: Math.min(H, maxY + 1), z1: cz + CH,
        get: (x, y, z) => this.get(x, y, z), palette: PALETTE });
      group.add(geometriesToGroup(geos));
    }
    const sg = this.buildSlopeMesh();
    if (sg) group.add(geometriesToGroup({ solid: sg }));
    return group;
  }

  minimapCanvas() {
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(N, N);
    const col = new THREE.Color();
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const t = this.top[x + N * z];
      let id = 0;
      if (this.water[x + N * z]) id = B.WATER;
      else if (this.slopeCell[x + N * z]) id = this.slopeTop[x + N * z];
      else for (let y = Math.min(H - 1, t); y >= 0 && !id; y--) { id = this.get(x, y, z); if (PALETTE[id]?.hidden) id = 0; }
      col.setHex(PALETTE[id]?.color ?? 0);
      const shade = this.water[x + N * z] ? 1 : 0.75 + Math.min(0.45, (t - GROUND) * 0.01);
      const i = (x + N * z) * 4;
      img.data[i] = Math.min(255, col.r * 255 * shade); img.data[i + 1] = Math.min(255, col.g * 255 * shade); img.data[i + 2] = Math.min(255, col.b * 255 * shade); img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
}
