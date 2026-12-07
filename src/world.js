// Prozedurale Voxel-Welt: Stadt mit Straßenraster, Gelände mit Hügeln,
// Fluss mit Brücken, Bäume, Laternen und besondere Gebäude (Garage, Bank, Läden).
import * as THREE from 'three';
import { hash3, meshVoxels, geometriesToGroup } from './voxel.js';

export const N = 256;      // Weltgröße in Voxeln (1 Voxel = 1 m)
export const H = 56;       // max. Höhe
export const GROUND = 8;   // Straßenniveau (Oberkante)
const CITY0 = 48, CITY1 = 208, GRID = 40, ROAD_HALF = 4;
export const ROADS = [48, 88, 128, 168, 208];

export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, ASPHALT: 4, LINE: 5, SIDEWALK: 6, WATER: 7, SAND: 8,
  WALL1: 9, WALL2: 10, WALL3: 11, WALL4: 12, WALL5: 13, WALL6: 14, WINDOW: 15, ROOF: 16,
  WOOD: 17, LEAVES: 18, BRIDGE: 19, RAIL: 20, SNOW: 21, GDOOR: 22, SIGN_BANK: 23, SIGN_SHOP: 24,
  SIGN_GARAGE: 25, LAMP: 26, POLE: 27, LEAVES2: 28, SIGN_DECO: 29, ROCK: 30, WINDOW_DARK: 31,
};

export const PALETTE = [];
const P = (id, color, extra = {}) => (PALETTE[id] = { color, ...extra });
P(B.GRASS, 0x5fa83b, { jitter: 0.1, tile: 1 });
P(B.DIRT, 0x8a5a33, { jitter: 0.08, tile: 2 });
P(B.STONE, 0x8b8f94, { jitter: 0.08, tile: 3 });
P(B.ASPHALT, 0x3a3d42, { jitter: 0.04, tile: 4 });
P(B.LINE, 0xe8d36a, { jitter: 0.05, tile: 5 });
P(B.SIDEWALK, 0xa9a59c, { jitter: 0.04, tile: 6 });
P(B.WATER, 0x2f7fc4, { group: 'water', jitter: 0.12 });
P(B.SAND, 0xd8c48a, { jitter: 0.06, tile: 8 });
P(B.WALL1, 0xc9b79c, { tile: 10, jitter: 0.04 }); P(B.WALL2, 0xb5654a, { tile: 9, jitter: 0.04 }); P(B.WALL3, 0x8fa3b3, { tile: 11, jitter: 0.03 });
P(B.WALL4, 0xe0dccf, { tile: 10, jitter: 0.04 }); P(B.WALL5, 0x8a6a5a, { tile: 9, jitter: 0.04 }); P(B.WALL6, 0xd9a35b, { tile: 11, jitter: 0.03 });
P(B.WINDOW, 0x6fa4c9, { group: 'lit', jitter: 0, tile: 40 });
P(B.WINDOW_DARK, 0x34495e, { jitter: 0, tile: 41 });
P(B.ROOF, 0x55585c, { jitter: 0.06, tile: 13 });
P(B.WOOD, 0x6b4a2b, { hidden: true });
P(B.LEAVES, 0x3f8a2e, { jitter: 0.22 });
P(B.LEAVES2, 0x2f6e2a, { jitter: 0.22 });
P(B.BRIDGE, 0x9a948a, { jitter: 0.04, tile: 16 });
P(B.RAIL, 0xc0392b, { jitter: 0.03, tile: 20 });
P(B.SNOW, 0xf2f4f5, { jitter: 0.03, tile: 19 });
P(B.GDOOR, 0x7d7f82, { jitter: 0.02, tile: 17 });
P(B.SIGN_BANK, 0x27ae60, { group: 'glow', jitter: 0.05 });
P(B.SIGN_SHOP, 0xe74c3c, { group: 'glow', jitter: 0.05 });
P(B.SIGN_GARAGE, 0xf39c12, { group: 'glow', jitter: 0.05 });
P(B.LAMP, 0xfff1b8, { hidden: true });
P(B.POLE, 0x4a4d52, { hidden: true });
P(B.SIGN_DECO, 0x3498db, { group: 'glow', jitter: 0.05 });
P(B.ROCK, 0x6f6a64, { jitter: 0.1, tile: 18 });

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

export function riverX(z) {
  return 148 + 6 * Math.sin(z * 0.035) + 2.5 * Math.sin(z * 0.11 + 1.3);
}

function roadDist(v) { // Abstand zur nächsten Straßenmitte (1D)
  let d = 1e9;
  for (const r of ROADS) d = Math.min(d, Math.abs(v + 0.5 - r));
  return d;
}

export class World {
  constructor() {
    this.d = new Uint8Array(N * H * N);
    this.top = new Int16Array(N * N);      // Oberkante (fahrbare Höhe)
    this.water = new Uint8Array(N * N);    // 1 = Wassersäule
    this.road = new Uint8Array(N * N);     // 1 = Straße/Brücke
    this.places = [];                      // besondere Orte (Garage, Bank, Läden)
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
  isRoadCell(x, z) {
    const inX = ROADS.some((r) => x >= r - ROAD_HALF && x < r + ROAD_HALF);
    const inZ = ROADS.some((r) => z >= r - ROAD_HALF && z < r + ROAD_HALF);
    return inX || inZ;
  }

  generate() {
    const rng = (a, b, c) => hash3(a, b, c);
    // 1) Gelände + Straßen + Fluss
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const dx = Math.max(CITY0 - 6 - x, 0, x - (CITY1 + 6));
        const dz = Math.max(CITY0 - 6 - z, 0, z - (CITY1 + 6));
        const dCity = Math.hypot(dx, dz);
        let h = GROUND + smooth(0, 36, dCity) * (4 + fbm(x, z) * 30);
        // Straßen schneiden flach durchs Gelände
        const rd = Math.min(roadDist(x), roadDist(z));
        if (rd > ROAD_HALF) h = GROUND + (h - GROUND) * smooth(ROAD_HALF, ROAD_HALF + 10, rd);
        // Rand der Welt: Felswand
        const edge = Math.min(x, z, N - 1 - x, N - 1 - z);
        if (edge < 4) h = Math.max(h, GROUND + 20 - edge * 2);
        h = Math.round(h);
        const road = this.isRoadCell(x, z);
        const rdx = Math.abs(x + 0.5 - riverX(z));
        let top = B.GRASS;
        if (h > GROUND + 22) top = B.SNOW;
        else if (h > GROUND + 14) top = B.ROCK;

        if (rdx < 9 && !road) {
          // Flussbett
          if (rdx < 6) {
            const bed = GROUND - 4;
            this.column(x, z, bed, B.SAND, B.SAND);
            for (let y = bed; y < GROUND - 1; y++) this.set(x, y, z, B.WATER);
            this.water[x + N * z] = 1;
            this.top[x + N * z] = bed;
            continue;
          }
          h = GROUND - (rdx < 7.5 ? 2 : 1);
          top = B.SAND;
        }
        if (road) {
          if (rdx < 6) {
            // Brücke über den Fluss
            const bed = GROUND - 4;
            this.column(x, z, bed, B.SAND, B.SAND);
            for (let y = bed; y < GROUND - 1; y++) this.set(x, y, z, B.WATER);
            this.set(x, GROUND - 1, z, B.BRIDGE);
            this.set(x, GROUND - 2, z, B.BRIDGE);
            this.top[x + N * z] = GROUND;
            this.road[x + N * z] = 1;
            
            continue;
          }
          h = GROUND;
          top = B.ASPHALT;
          this.road[x + N * z] = 1;
        }
        this.column(x, z, h, top);
        this.top[x + N * z] = h;
      }
    }
    // Straßenmarkierungen + Brückengeländer
    for (const r of ROADS) {
      for (let t = 0; t < N; t++) {
        // Mittellinie nur außerhalb von Kreuzungen
        if (!ROADS.some((q) => Math.abs(t + 0.5 - q) < ROAD_HALF + 1) && (t % 6) < 3) {
          if (this.get(t, GROUND - 1, r) === B.ASPHALT) this.set(t, GROUND - 1, r, B.LINE);
          if (this.get(r, GROUND - 1, t) === B.ASPHALT) this.set(r, GROUND - 1, t, B.LINE);
        }
        // Geländer an Brücken (Ost-West-Straßen kreuzen den Fluss)
        if (Math.abs(t + 0.5 - riverX(r)) < 7) {
          for (const zz of [r - ROAD_HALF - 1, r + ROAD_HALF]) {
            if (this.top[t + N * zz] < GROUND) {
              this.set(t, GROUND - 1, zz, B.BRIDGE);
              this.set(t, GROUND, zz, B.RAIL);
              this.set(t, GROUND + 1, zz, B.RAIL);
              this.top[t + N * zz] = GROUND + 2;
              this.water[t + N * zz] = 0;
            }
          }
        }
      }
    }

    // 2) Häuserblöcke
    const special = [
      { type: 'garage', bx: 1, bz: 1, lot: 0 },
      { type: 'bank', bx: 3, bz: 0, lot: 1 },
      { type: 'tuning', bx: 0, bz: 2, lot: 3 },
      { type: 'moebel', bx: 3, bz: 2, lot: 2 },
      { type: 'bank', bx: 1, bz: 3, lot: 1 },
    ];
    for (let bz = 0; bz < ROADS.length - 1; bz++) {
      for (let bx = 0; bx < ROADS.length - 1; bx++) {
        const x0 = ROADS[bx] + ROAD_HALF, x1 = ROADS[bx + 1] - ROAD_HALF;
        const z0 = ROADS[bz] + ROAD_HALF, z1 = ROADS[bz + 1] - ROAD_HALF;
        // Gehweg
        for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
          if (x < x0 + 2 || x >= x1 - 2 || z < z0 + 2 || z >= z1 - 2) {
            if (this.top[x + N * z] === GROUND && !this.water[x + N * z]) this.set(x, GROUND - 1, z, B.SIDEWALK);
          }
        }
        const isPark = rng(bx, 77, bz) < 0.18;
        // 4 Grundstücke je Block
        const lots = [[x0 + 2, z0 + 2], [x0 + 16, z0 + 2], [x0 + 2, z0 + 16], [x0 + 16, z0 + 16]];
        lots.forEach(([lx, lz], li) => {
          const sp = special.find((s) => s.bx === bx && s.bz === bz && s.lot === li);
          // Fluss in der Nähe? -> Park
          let nearRiver = false;
          for (let z = lz; z < lz + 14; z += 2) if (Math.abs(lx + 7 - riverX(z)) < 18) nearRiver = true;
          if (sp && !nearRiver) { this.buildSpecial(sp.type, lx, lz, bx, bz, li); return; }
          if (isPark || nearRiver) { this.buildPark(lx, lz); return; }
          this.buildHouse(lx, lz, bx, bz, li);
        });
      }
    }

    // 3) Laternen entlang der Straßen
    for (const r of ROADS) {
      for (let t = 4; t < N - 4; t += 14) {
        this.lamp(t, r - ROAD_HALF - 1, 0);
        this.lamp(r + ROAD_HALF, t, -Math.PI / 2);
      }
    }
    // 4) Bäume auf den Hügeln
    for (let i = 0; i < 900; i++) {
      const x = Math.floor(rng(i, 5, 9) * N), z = Math.floor(rng(i, 6, 3) * N);
      const inCity = x > CITY0 - 4 && x < CITY1 + 4 && z > CITY0 - 4 && z < CITY1 + 4;
      if (inCity || this.road[x + N * z] || this.water[x + N * z]) continue;
      if (this.isRoadCellNear(x, z, 3)) continue;
      const h = this.top[x + N * z];
      if (h > GROUND + 20 || h < GROUND) continue;
      this.tree(x, z, i);
    }
    // Oberkanten neu berechnen (inkl. Häuser, Bäume, Laternen)
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      if (this.water[x + N * z]) continue;
      for (let y = H - 1; y >= 0; y--) {
        const b = this.get(x, y, z);
        if (b && b !== B.WATER) { this.top[x + N * z] = y + 1; break; }
      }
    }
    // Liste von Straßenpunkten für Spawns/Ziele
    this.roadPoints = [];
    for (const a of ROADS) for (const b of ROADS) {
      this.roadPoints.push({ x: a, z: b });
      if (b + 20 < 230) { this.roadPoints.push({ x: a, z: b + 20 }); this.roadPoints.push({ x: b + 20, z: a }); }
    }
    this.roadPoints = this.roadPoints.filter((p) => this.road[Math.floor(p.x) + N * Math.floor(p.z)] && !this.water[Math.floor(p.x) + N * Math.floor(p.z)]);
  }

  isRoadCellNear(x, z, r) {
    for (let dz = -r; dz <= r; dz += r) for (let dx = -r; dx <= r; dx += r) {
      const xx = x + dx, zz = z + dz;
      if (xx >= 0 && zz >= 0 && xx < N && zz < N && this.road[xx + N * zz]) return true;
    }
    return false;
  }

  lamp(x, z, rot) {
    if (x < 0 || z < 0 || x >= N || z >= N) return;
    if (this.road[x + N * z] || this.water[x + N * z]) return;
    if (this.top[x + N * z] !== GROUND) return;
    for (let y = GROUND; y < GROUND + 5; y++) this.set(x, y, z, B.POLE);
    this.set(x, GROUND + 5, z, B.LAMP);
    (this.lamps ||= []).push({ x: x + 0.5, y: GROUND + 5, z: z + 0.5, rot, hx: x + 0.5 + Math.sin(rot) * 1.3, hz: z + 0.5 + Math.cos(rot) * 1.3 });
  }

  tree(x, z, seed) {
    const h0 = this.top[x + N * z];
    const th = 3 + Math.floor(hash3(seed, 1, 1) * 3);
    // nur der Stamm zählt für die Kollision, das Modell wird fein (0,125 m) dargestellt
    for (let y = 0; y < th + 2; y++) this.set(x, h0 + y, z, B.WOOD);
    (this.trees ||= []).push({ x: x + 0.5, y: h0, z: z + 0.5, seed, scale: 0.85 + hash3(seed, 3, 3) * 0.4 });
  }

  buildPark(lx, lz) {
    (this.parks ||= []).push({ lx, lz });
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
    const cx = (bx + 0.5) / 4 - 0.5, cz = (bz + 0.5) / 4 - 0.5;
    const centrality = 1 - Math.min(1, Math.hypot(cx, cz) * 1.6);
    const h = 6 + Math.floor(hash3(s, 3, 0) * 10 + centrality * 30 * hash3(s, 4, 0));
    const wall = B.WALL1 + Math.floor(hash3(s, 5, 0) * 6);
    const ox = lx + Math.floor((14 - w) / 2), oz = lz + Math.floor((14 - d) / 2);
    (this.buildings ||= []).push({ ox, oz, w, d, h, s });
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
      // Dach + Brüstung
      this.set(x, GROUND + h, z, edgeX || edgeZ ? wall : B.ROOF);
      if (edgeX || edgeZ) this.set(x, GROUND + h, z, wall);
    }
    // Dachaufbau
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
    }[type];
    // Tür zeigt zur nächsten Straße: wähle Seite (Süd = z klein) wenn Grundstück oben im Block liegt
    const doorSouth = li < 2; // Grundstücke 0,1 liegen an der Straße mit kleinerem z
    const ox = lx + Math.floor((14 - cfg.w) / 2);
    const oz = doorSouth ? lz : lz + 14 - cfg.d;
    for (let x = ox; x < ox + cfg.w; x++) for (let z = oz; z < oz + cfg.d; z++) {
      for (let y = GROUND; y < GROUND + cfg.h; y++) this.set(x, y, z, cfg.wall);
      this.set(x, GROUND + cfg.h, z, B.ROOF);
    }
    const fz = doorSouth ? oz : oz + cfg.d - 1;
    const dir = doorSouth ? -1 : 1;
    // Tor / Tür + Schild
    const doorW = type === 'garage' ? 6 : 4;
    const dx0 = ox + Math.floor((cfg.w - doorW) / 2);
    for (let x = dx0; x < dx0 + doorW; x++) for (let y = GROUND; y < GROUND + (type === 'garage' ? 4 : 3); y++) this.set(x, y, fz, type === 'garage' ? B.GDOOR : B.WINDOW_DARK);
    for (let x = ox + 1; x < ox + cfg.w - 1; x++) this.set(x, GROUND + cfg.h - 1, fz + dir, cfg.sign);
    // Fenster
    if (type !== 'garage') {
      for (let x = ox + 1; x < ox + cfg.w - 1; x++) if (x < dx0 - 1 || x > dx0 + doorW) {
        this.set(x, GROUND + 1, fz, B.WINDOW); this.set(x, GROUND + 2, fz, B.WINDOW);
      }
    }
    // Eingangsmarker liegt auf der Straße vor der Tür
    const roadZ = doorSouth ? ROADS[bz] : ROADS[bz + 1];
    this.places.push({ type, name: cfg.name, x: dx0 + doorW / 2, z: roadZ + (doorSouth ? 1.5 : -1.5), door: { x: dx0 + doorW / 2, z: fz } });
  }

  // Höhe der Oberkante an Weltposition (Meter)
  topAt(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= N || zi >= N) return 999;
    return this.top[xi + N * zi];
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
      let maxY = 0;
      for (let z = cz; z < cz + CH; z++) for (let x = cx; x < cx + CH; x++) maxY = Math.max(maxY, this.top[x + N * z] + 1);
      const geos = meshVoxels({ x0: cx, y0: 0, z0: cz, x1: cx + CH, y1: Math.min(H, maxY + 1), z1: cz + CH,
        get: (x, y, z) => this.get(x, y, z), palette: PALETTE });
      const g = geometriesToGroup(geos);
      group.add(g);
    }
    return group;
  }

  // Minikarte als Canvas (Draufsicht)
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
      else for (let y = Math.min(H - 1, t); y >= 0 && !id; y--) id = this.get(x, y, z);
      col.setHex(PALETTE[id]?.color ?? 0);
      const shade = this.water[x + N * z] ? 1 : 0.75 + Math.min(0.4, (t - GROUND) * 0.012);
      const i = (x + N * z) * 4;
      img.data[i] = col.r * 255 * shade; img.data[i + 1] = col.g * 255 * shade; img.data[i + 2] = col.b * 255 * shade; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
}
