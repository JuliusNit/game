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
// Normalen (Int8), Farben (Uint8) und Kachel-Nr. (Uint8) kompakt speichern: spart gut die Hälfte Speicher.
// Farben über 1 (Leuchten) bleiben Float32, damit nichts gekappt wird.
function setPacked(geo, G) {
  const n = G.nor, c = G.colr, t = G.tile;
  const nor = new Int8Array(n.length);
  for (let i = 0; i < n.length; i++) nor[i] = Math.round(Math.max(-1, Math.min(1, n[i])) * 127);
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  let cmax = 0; for (let i = 0; i < c.length; i++) if (c[i] > cmax) cmax = c[i];
  if (cmax <= 1.02) {
    const col = new Uint8Array(c.length);
    for (let i = 0; i < c.length; i++) col[i] = Math.round(Math.max(0, Math.min(1, c[i])) * 255);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  } else geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  let tInt = true; for (let i = 0; i < t.length; i++) if (t[i] !== (t[i] & 255)) { tInt = false; break; }
  geo.setAttribute('tile', tInt ? new THREE.BufferAttribute(new Uint8Array(t), 1) : new THREE.Float32BufferAttribute(t, 1));
}

const isGlass = (g) => !!g && g.startsWith('glass'); // 'glass' und die getönten Stufen 'glassT1'–'glassT4'
export function meshVoxels({ x0 = 0, y0 = 0, z0 = 0, x1, y1, z1, get, palette, scale = 1, offset = [0, 0, 0], ao = true, aoCurve = AO_CURVE }) {
  const groups = {};
  const col = new THREE.Color();
  const isOpaque = (id) => id !== 0 && !palette[id].hidden && (palette[id].group || 'solid') !== 'water' && !isGlass(palette[id].group);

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
          } else if (isGlass(g)) {
            if (nid && !palette[nid].hidden) continue; // Glas nur zur Luft hin (durchsichtig)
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
            if (ao && g !== 'water' && g !== 'glow' && g !== 'lamp' && !isGlass(g)) {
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
            const m = shade * aoCurve[a];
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
    setPacked(geo, G);
    geo.setIndex(G.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(G.idx, 1) : new THREE.Uint16BufferAttribute(G.idx, 1));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    out[k] = geo;
  }
  return out;
}


// Greedy-Mesher für feine Modelle: gleiche, benachbarte Flächen werden zu Rechtecken
// zusammengefasst (gleiche Auflösung, aber nur einen Bruchteil der Dreiecke). Ohne AO;
// die Farbvariation (jitter) gilt je Rechteck statt je Voxel.
export function meshGreedy({ sx, sy, sz, get, palette, scale = 1, offset = [0, 0, 0] }) {
  const groups = {};
  const dims = [sx, sy, sz];
  const col = new THREE.Color();
  const solid = (id) => id !== 0 && !palette[id].hidden;
  for (let d = 0; d < 3; d++) {
    const u = (d + 1) % 3, v = (d + 2) % 3;
    const x = [0, 0, 0], q = [0, 0, 0]; q[d] = 1;
    const W = dims[u], Hh = dims[v];
    const mask = new Int32Array(W * Hh);
    for (x[d] = -1; x[d] < dims[d];) {
      let n = 0;
      for (x[v] = 0; x[v] < Hh; x[v]++) for (x[u] = 0; x[u] < W; x[u]++) {
        const a = x[d] >= 0 ? get(x[0], x[1], x[2]) : 0;
        const b = x[d] < dims[d] - 1 ? get(x[0] + q[0], x[1] + q[1], x[2] + q[2]) : 0;
        const sa = solid(a), sb = solid(b);
        mask[n++] = sa && !sb ? a : sb && !sa ? -b : 0;
      }
      x[d]++;
      n = 0;
      for (let j = 0; j < Hh; j++) for (let i = 0; i < W;) {
        const c = mask[n];
        if (!c) { i++; n++; continue; }
        let w = 1; while (i + w < W && mask[n + w] === c) w++;
        let h = 1;
        outer: for (; j + h < Hh; h++) for (let k = 0; k < w; k++) if (mask[n + k + h * W] !== c) break outer;
        const id = Math.abs(c), p = palette[id], g = p.group || 'solid';
        let G = groups[g];
        if (!G) G = groups[g] = { pos: [], nor: [], colr: [], idx: [], tile: [] };
        const base = G.pos.length / 3;
        const P0 = [0, 0, 0]; P0[d] = x[d]; P0[u] = i; P0[v] = j;
        const du = [0, 0, 0], dv = [0, 0, 0]; du[u] = w; dv[v] = h;
        const corners = [P0, [P0[0] + du[0], P0[1] + du[1], P0[2] + du[2]], [P0[0] + du[0] + dv[0], P0[1] + du[1] + dv[1], P0[2] + du[2] + dv[2]], [P0[0] + dv[0], P0[1] + dv[1], P0[2] + dv[2]]];
        const j0 = p.jitter ?? 0.07;
        const shade = 1 - j0 / 2 + hash3(x[d] * 7 + (c > 0 ? 1 : 0), i * 3 + d, j * 5) * j0;
        col.setHex(p.color);
        for (const cr of corners) {
          G.pos.push(cr[0] * scale + offset[0], cr[1] * scale + offset[1], cr[2] * scale + offset[2]);
          G.nor.push(c > 0 ? q[0] : -q[0], c > 0 ? q[1] : -q[1], c > 0 ? q[2] : -q[2]);
          G.colr.push(col.r * shade, col.g * shade, col.b * shade);
          G.tile.push(p.tile || 0);
        }
        if (c > 0) G.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else G.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        for (let l = 0; l < h; l++) for (let k = 0; k < w; k++) mask[n + k + l * W] = 0;
        i += w; n += w;
      }
    }
  }
  const out = {};
  for (const k of Object.keys(groups)) {
    const G = groups[k];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
    setPacked(geo, G);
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
  // Autolampen: leuchten selbst in ihrer Lichtfarbe, ohne Tonemapping (sonst wirken sie stumpf)
  lamp: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  // "lit" = Fenster/Laternen: tagsüber normal, nachts leuchtend (emissive wird umgeschaltet)
  lit: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 }),
  // Autoscheiben: durchsichtig, Innenraum sichtbar
  glass: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false }),
  // getöntes Glas (25/50/75 %, T4 = 100 % auf Leuchten: Licht schimmert noch durch), Deckkraft auch in carModel.js (TINT_A)
  ...Object.fromEntries([0.45, 0.65, 0.84, 0.93].map((opacity, i) => ['glassT' + (i + 1), new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, shininess: 60, specular: 0x3a3a3a })])),
  // Autolacke und Chromteile mit Glanzlicht (Tuning: Metallic, Perleffekt, Candy, Chrom-Folie)
  shiny: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x5a5a5a }),
  pearl: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 45, specular: 0x6f7fb8 }),
  candy: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0x8a8a8a }),
  chrome: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: 0xd8d8d8 }),
};

export function geometriesToGroup(geos, { castShadow = true, receiveShadow = true } = {}) {
  const g = new THREE.Group();
  for (const k of Object.keys(geos)) {
    const mesh = new THREE.Mesh(geos[k], MATERIALS[k]);
    mesh.castShadow = castShadow && k !== 'water' && k !== 'glow' && k !== 'lamp' && !isGlass(k);
    mesh.receiveShadow = receiveShadow && k !== 'glow' && k !== 'lamp';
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
  greedy(palette, scale, offset) {
    return meshGreedy({ sx: this.sx, sy: this.sy, sz: this.sz, get: (x, y, z) => this.get(x, y, z), palette, scale, offset });
  }
  mesh(palette, scale, offset, ao = true, aoCurve) {
    return meshVoxels({ x1: this.sx, y1: this.sy, z1: this.sz, get: (x, y, z) => this.get(x, y, z), palette, scale, offset, ao, aoCurve });
  }
}
