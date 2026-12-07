// Voxel-Mesher: baut aus einem Block-Gitter eine BufferGeometry mit
// Flächen-Culling, Vertex-Farben (leichtes Rauschen für den Pixel-Look)
// und einfacher Ambient Occlusion an den Ecken.
import * as THREE from 'three';

export function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

// Flächen: Normale + 4 Ecken (gegen den Uhrzeigersinn von außen gesehen)
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
const AO_CURVE = [0.5, 0.68, 0.84, 1.0];

/**
 * palette[id] = { color: 0xRRGGBB, group?: 'solid'|'water'|'glow'|'lit', jitter?: number }
 * get(x,y,z) liefert die Block-ID (0 = leer). Koordinaten außerhalb dürfen 0 liefern.
 * Gibt { solid, water, glow, lit } BufferGeometries zurück (fehlende = null).
 */
export function meshVoxels({ x0 = 0, y0 = 0, z0 = 0, x1, y1, z1, get, palette, scale = 1, offset = [0, 0, 0], ao = true }) {
  const groups = {};
  const col = new THREE.Color();
  const isOpaque = (id) => id !== 0 && !palette[id].hidden && (palette[id].group || 'solid') !== 'water';

  for (let x = x0; x < x1; x++) {
    for (let z = z0; z < z1; z++) {
      for (let y = y0; y < y1; y++) {
        const id = get(x, y, z);
        if (!id) continue;
        const p = palette[id];
        if (p.hidden) continue; // nur Kollision, wird separat (fein) dargestellt
        const g = p.group || 'solid';
        for (let f = 0; f < 6; f++) {
          const F = FACES[f];
          const nid = get(x + F.n[0], y + F.n[1], z + F.n[2]);
          if (g === 'water') {
            if (nid && !palette[nid].hidden) continue; // Wasser nur zur Luft hin zeichnen
          } else if (isOpaque(nid)) continue;

          let G = groups[g];
          if (!G) G = groups[g] = { pos: [], nor: [], colr: [], idx: [], tile: [] };
          const base = G.pos.length / 3;
          const j = p.jitter ?? 0.07;
          const shade = 1 - j / 2 + hash3(x, y, z) * j;
          col.setHex(p.color);
          const aos = [];
          for (let k = 0; k < 4; k++) {
            const c = F.c[k];
            G.pos.push((x + c[0]) * scale + offset[0], (y + c[1]) * scale + offset[1], (z + c[2]) * scale + offset[2]);
            G.nor.push(F.n[0], F.n[1], F.n[2]);
            G.tile.push(p.tile || 0);
            let a = 3;
            if (ao && g !== 'water' && g !== 'glow') {
              // Nachbarn in der Ebene der Fläche prüfen
              const d = [0, 0, 0];
              const axes = [];
              for (let ax = 0; ax < 3; ax++) if (F.n[ax] === 0) axes.push(ax);
              const bx = x + F.n[0], by = y + F.n[1], bz = z + F.n[2];
              const s = axes.map((ax) => (c[ax] ? 1 : -1));
              d[0] = d[1] = d[2] = 0; d[axes[0]] = s[0];
              const s1 = isOpaque(get(bx + d[0], by + d[1], bz + d[2])) ? 1 : 0;
              d[0] = d[1] = d[2] = 0; d[axes[1]] = s[1];
              const s2 = isOpaque(get(bx + d[0], by + d[1], bz + d[2])) ? 1 : 0;
              d[0] = d[1] = d[2] = 0; d[axes[0]] = s[0]; d[axes[1]] = s[1];
              const cc = isOpaque(get(bx + d[0], by + d[1], bz + d[2])) ? 1 : 0;
              a = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
            }
            aos.push(a);
            const m = shade * AO_CURVE[a];
            G.colr.push(col.r * m, col.g * m, col.b * m);
          }
          if (aos[0] + aos[2] < aos[1] + aos[3]) {
            G.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          } else {
            G.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
          }
        }
      }
    }
  }

  const out = {};
  for (const k of Object.keys(groups)) {
    const G = groups[k];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(G.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(G.colr, 3));
    geo.setAttribute('tile', new THREE.Float32BufferAttribute(G.tile, 1));
    geo.setIndex(G.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(G.idx, 1) : new THREE.Uint16BufferAttribute(G.idx, 1));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    out[k] = geo;
  }
  return out;
}

// Gemeinsame Materialien
export const MATERIALS = {
  solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
  water: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.78 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  // "lit" = Fenster/Laternen: tagsüber normal, nachts leuchtend (emissive wird umgeschaltet)
  lit: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 }),
};

export function geometriesToGroup(geos, { castShadow = true, receiveShadow = true } = {}) {
  const g = new THREE.Group();
  for (const k of Object.keys(geos)) {
    const mesh = new THREE.Mesh(geos[k], MATERIALS[k]);
    mesh.castShadow = castShadow && k !== 'water' && k !== 'glow';
    mesh.receiveShadow = receiveShadow && k !== 'glow';
    g.add(mesh);
  }
  return g;
}

// Kleines Hilfsgitter für Modelle (Autos, Möbel)
export class VoxGrid {
  constructor(sx, sy, sz) {
    this.sx = sx; this.sy = sy; this.sz = sz;
    this.d = new Uint8Array(sx * sy * sz);
  }
  set(x, y, z, v) {
    x |= 0; y |= 0; z |= 0;
    if (x < 0 || y < 0 || z < 0 || x >= this.sx || y >= this.sy || z >= this.sz) return;
    this.d[x + this.sx * (y + this.sy * z)] = v;
  }
  get(x, y, z) {
    if (x < 0 || y < 0 || z < 0 || x >= this.sx || y >= this.sy || z >= this.sz) return 0;
    return this.d[x + this.sx * (y + this.sy * z)];
  }
  box(xa, ya, za, xb, yb, zb, v) {
    for (let x = xa; x <= xb; x++) for (let y = ya; y <= yb; y++) for (let z = za; z <= zb; z++) this.set(x, y, z, v);
  }
  mesh(palette, scale, offset, ao = true) {
    return meshVoxels({ x1: this.sx, y1: this.sy, z1: this.sz, get: (x, y, z) => this.get(x, y, z), palette, scale, offset, ao });
  }
}
