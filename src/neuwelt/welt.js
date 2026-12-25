// Neue Welt (1280 × 1280 m) aus layout.js: Gelände, Meer, Hafenbecken, Fluss, Straßen mit Brücken,
// Tunnel und Galerie, Highway auf Stelzen mit Anschlüssen, Bahn-Viadukt. Noch ohne Häuser und Deko.
// Aufbau: einmal globale 2D-Raster (Höhe, Wasser, Straßenflächen), dann jede 32-m-Kachel erst bei
// Bedarf als Voxel (Gelände, Brücken, Tunnelwände) plus glatte Straßenbänder (Streaming).
import * as THREE from 'three';
import { hash3, MATERIALS } from '../voxel.js';
import { Cols } from './vox.js';
import { B, PALETTE } from '../blocks.js';
import * as L from './layout.js';
import { lampGeos, palmGeos, treeGeos } from '../props.js';
import { hafenTeile, hafenVox } from './hafen.js';
import { bankhausVox, BANKHAUS_TREE_Y } from './bankhaus.js';
import { towerVox } from './hochhaus.js';
import { riverwalkVox, riverwalkLamps } from './promenade.js';
import { fuzoAt, fuzoBelag, fuzoVox, fuzoLampen, platzBelag, PLATZ } from './fussgaengerzone.js';

const { SIZE: N, H, G, WATER_Y, HWY, RAIL_EL } = L;
export const CH = 32;
const NC = N / CH;
const STEP = 0.5;
const RF = 7, RW = 3;       // Eckenradius Fahrbahn / Gehweg-Außenkante an Einmündungen
const VX = 24;               // Voxel pro Meter (Gelände und Bauwerke)
const SEG = 2;              // Flächenraster: Straßenstücke à 1 m
// runde Vereinigung zweier Abstandsfelder (Ecken mit Radius r ausgerundet)
const ru = (a, b, r) => Math.max(r, Math.min(a, b)) - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0));
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function coastX(z) {
  const C = L.COAST;
  for (let i = 1; i < C.length; i++) if (z <= C[i][0]) return lerp(C[i - 1][1], C[i][1], (z - C[i - 1][0]) / (C[i][0] - C[i - 1][0]));
  return C[C.length - 1][1];
}
// Abstand zur Fluss-Mittellinie und halbe Breite dort
function polyDist(P, x, z) {
  let best = 1e18, bh = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1];
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = (x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2;
    if (d < best) { best = d; bh = a[2] + (b[2] - a[2]) * t; }
  }
  return [Math.sqrt(best), bh];
}
// Kanal-V: Wasser in der Mitte, natürliche Böschung bis aufs Stadtniveau
function channel(d, half) {
  if (d < half) return { h: Math.max(1, WATER_Y - 1 - 6 * (1 - (d / half) ** 2)), water: true };
  if (d < half + L.BANK) return { h: WATER_Y + (G - WATER_Y) * smooth(half, half + L.BANK, d), water: false };
  return null;
}

// ---------- Pfade: Ecken runden, gleichmäßig abtasten ----------
function fillet(pts, rad, closed) {
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1], P = pts[i], C = pts[i + 1];
    const r = Array.isArray(rad) ? rad[i] || 0 : rad || 0;
    const l1 = Math.hypot(P[0] - A[0], P[1] - A[1]), l2 = Math.hypot(C[0] - P[0], C[1] - P[1]);
    const u1 = [(P[0] - A[0]) / l1, (P[1] - A[1]) / l1], u2 = [(C[0] - P[0]) / l2, (C[1] - P[1]) / l2];
    const th = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
    if (r <= 0 || th < 0.01) { out.push(P.slice()); continue; }
    let t = Math.min(r * Math.tan(th / 2), 0.45 * l1, 0.45 * l2);
    const re = t / Math.tan(th / 2), cr = u1[0] * u2[1] - u1[1] * u2[0], sg = cr > 0 ? 1 : -1;
    const T1 = [P[0] - u1[0] * t, P[1] - u1[1] * t];
    const c = [T1[0] - u1[1] * re * sg, T1[1] + u1[0] * re * sg];
    const a1 = Math.atan2(T1[1] - c[1], T1[0] - c[0]), k = Math.max(2, Math.ceil(re * th / 0.5));
    for (let j = 0; j <= k; j++) { const a = a1 + sg * th * j / k; out.push([c[0] + Math.cos(a) * re, c[1] + Math.sin(a) * re]); }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
// gleichmäßig alle STEP m; trägt eine dritte Koordinate (Höhe) linear mit
function resample(pts) {
  const xs = [], zs = [], ys = [], hasY = pts[0].length > 2;
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 1e-6) continue;
    let t = carry;
    for (; t < d; t += STEP) { const f = t / d; xs.push(a[0] + (b[0] - a[0]) * f); zs.push(a[1] + (b[1] - a[1]) * f); if (hasY) ys.push(a[2] + (b[2] - a[2]) * f); }
    carry = t - d;
  }
  const e = pts[pts.length - 1]; xs.push(e[0]); zs.push(e[1]); if (hasY) ys.push(e[2]);
  return { xs, zs, ys: hasY ? ys : null };
}

// ---------- Mesh-Puffer für Straßenbänder ----------
// Flächennormale aus allen Kanten (Newell): bleibt richtig, wenn beim Zuschneiden an der Bordsteinkante zwei Eckpunkte
// zusammenfallen (vorher aus den ersten drei Punkten → Normale 0, Fläche zeigte nach unten = Rasenquadrat im Gehweg)
function newell(v) {
  const n = [0, 0, 0];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return n;
}
class Buf {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.tile = []; this.idx = []; this.c = new THREE.Color(); }
  quad(v, want, id, shade = 1) {
    let n = newell(v);
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { v = [v[0], v[3], v[2], v[1]]; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    const p = PALETTE[id]; this.c.setHex(p.color);
    const base = this.pos.length / 3;
    for (const q of v) { this.pos.push(q[0], q[1], q[2]); this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.col.push(this.c.r * shade, this.c.g * shade, this.c.b * shade); this.tile.push(p.tile || 0); }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // konvexes Vieleck (Fächer)
  poly(v, want, id, shade = 1) {
    if (v.length === 4) return this.quad(v, want, id, shade);
    let n = newell(v);
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { v = v.slice().reverse(); n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(n[0], n[1], n[2]) || 1, p = PALETTE[id]; this.c.setHex(p.color);
    const base = this.pos.length / 3;
    for (const q of v) { this.pos.push(q[0], q[1], q[2]); this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.col.push(this.c.r * shade, this.c.g * shade, this.c.b * shade); this.tile.push(p.tile || 0); }
    for (let k = 1; k < v.length - 1; k++) this.idx.push(base, base + k, base + k + 1);
  }
  // senkrechtes Prisma aus einem konvexen Grundriss [[x, z], …] mit Deckel
  prism(ring, y0, y1, id, shade = 1) {
    if (y1 - y0 < 0.01) return;
    let cx = 0, cz = 0; for (const p of ring) { cx += p[0]; cz += p[1]; } cx /= ring.length; cz /= ring.length;
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k], b = ring[(k + 1) % ring.length];
      this.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz], id, shade);
    }
    this.poly(ring.map((p) => [p[0], y1, p[1]]), [0, 1, 0], id, shade);
  }
  data() {
    if (!this.pos.length) return null;
    // Kompakt (Speicher fürs Handy): Normalen als Int8, Farben als Uint8 (beide normiert), Kachel-Nr. als Uint8,
    // Indizes als Uint16 wenn möglich – statt 40 nur noch 19 Byte pro Ecke
    const n = this.nor, c = this.col, nor = new Int8Array(n.length), col = new Uint8Array(c.length);
    for (let i = 0; i < n.length; i++) nor[i] = Math.round(Math.max(-1, Math.min(1, n[i])) * 127);
    for (let i = 0; i < c.length; i++) col[i] = Math.round(Math.max(0, Math.min(1, c[i])) * 255);
    const idx = this.pos.length / 3 < 65536 ? new Uint16Array(this.idx) : new Uint32Array(this.idx);
    return { pos: new Float32Array(this.pos), nor, col, tile: new Uint8Array(this.tile), idx };
  }
}
function freeArr() { this.array = null; }
function disposeG(g) { g.traverse((o) => o.geometry && !o.userData.shared && o.geometry.dispose()); }
function geoFrom(d) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3, d.nor instanceof Int8Array));
  g.setAttribute('color', new THREE.BufferAttribute(d.col, 3, d.col instanceof Uint8Array));
  g.setAttribute('tile', new THREE.BufferAttribute(d.tile, 1));
  g.setIndex(new THREE.BufferAttribute(d.idx, 1));
  g.computeBoundingSphere();
  // Nach dem Hochladen auf die Grafikkarte braucht niemand die Zahlen im Hauptspeicher mehr (keine Strahltests auf Kacheln)
  for (const a of Object.values(g.attributes)) a.onUpload(freeArr);
  g.index.onUpload(freeArr);
  return g;
}

const STYLE = {
  stone: { thick: 1.2, sp: 16, arch: true, slab: B.SANDSTONE, wall: B.SANDSTONE },
  stoneBig: { thick: 1.6, sp: 28, arch: true, slab: B.SANDSTONE, wall: B.SANDSTONE },
  brick: { thick: 1.2, sp: 12, arch: true, slab: B.WALL2, wall: B.WALL2 },
  beam: { thick: 1.2, sp: 22, arch: false, slab: B.BRIDGE, wall: B.GUARD },
  concrete: { thick: 1.5, sp: 30, arch: false, slab: B.BRIDGE, wall: B.GUARD },
  // Bahn: Beton-Hohlkasten auf einem mittigen Rundpfeiler, über Wasser stählerne Fachwerkbrücke auf gemauerten Pfeilern
  rail: { thick: 1.8, sp: 26, arch: false, rail: true, slab: B.CONCRETE, wall: B.CONCRETE },
};

// eigene Materialien für Straßenflächen (Tiefenversatz gegen Flimmern mit dem Gelände)
let RMc = null;
function roadMats() {
  if (RMc) return RMc;
  const mk = (f, u) => {
    const m = MATERIALS.solid.clone();
    m.onBeforeCompile = MATERIALS.solid.onBeforeCompile; m.customProgramCacheKey = MATERIALS.solid.customProgramCacheKey;
    m.polygonOffset = true; m.polygonOffsetFactor = f; m.polygonOffsetUnits = u; return m;
  };
  return (RMc = { surf: mk(-1, -2), mark: mk(-2, -6) });
}

// Neon-Schilder (mittelhaus.js): Leuchtstärke für alle Kacheln, 0 bei Tag, ~1 nachts
export const NEON = { value: 0 };
let NMc = null;
function neonMat() {
  if (NMc) return NMc;
  const m = MATERIALS.solid.clone();
  m.onBeforeCompile = (sh, r) => {
    MATERIALS.solid.onBeforeCompile(sh, r);
    sh.uniforms.uNeon = NEON;
    sh.fragmentShader = 'uniform float uNeon;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += vColor.rgb * uNeon;');
  };
  m.customProgramCacheKey = () => 'neuwelt-neon';
  return (NMc = m);
}
// Beleuchtete Fenster (Julius, 2026-12-11): bei Tag normales Glas, nachts warmes Innenlicht (Stärke = NEON),
// leicht verschieden je Glasfarbe. Welche Fenster leuchten, entscheiden hochhaus.js / mittelhaus.js.
let WMc = null;
function winMat() {
  if (WMc) return WMc;
  const m = MATERIALS.solid.clone();
  m.onBeforeCompile = (sh, r) => {
    MATERIALS.solid.onBeforeCompile(sh, r);
    sh.uniforms.uNeon = NEON;
    sh.fragmentShader = 'uniform float uNeon;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += mix(vec3(1.0, 0.72, 0.4), vec3(1.0, 0.92, 0.78), fract(dot(vColor.rgb, vec3(7.3, 3.1, 5.7)))) * 0.85 * uNeon;');
  };
  m.customProgramCacheKey = () => 'neuwelt-win';
  return (WMc = m);
}
// Glas der Läden (orte.js): durchsichtig, man sieht die Autos im Schauraum (Julius, 2026-12-17)
let GLc = null;
function glasMat() {
  if (GLc) return GLc;
  const m = MATERIALS.solid.clone();
  m.onBeforeCompile = (sh, r) => MATERIALS.solid.onBeforeCompile(sh, r);
  m.transparent = true; m.opacity = 0.3; m.depthWrite = false;
  m.customProgramCacheKey = () => 'neuwelt-glas';
  return (GLc = m);
}
// Lichtkegel und Lichtfleck der Straßenlaternen: nur nachts sichtbar (additiv, Stärke = NEON)
let LGc = null;
function lampLight() {
  if (LGc) return LGc;
  const HEAD = [-0.03, 5.38, 1.0];   // Leuchtfläche der Laterne (props.js lampModel) relativ zum Fuß
  const pool = new THREE.CircleGeometry(6.5, 32).rotateX(-Math.PI / 2).translate(HEAD[0], 0.04, HEAD[2]);
  const cone = new THREE.CylinderGeometry(0.28, 3.2, HEAD[1], 24, 1, true).translate(HEAD[0], HEAD[1] / 2, HEAD[2]);
  const vs = 'varying vec3 vP; void main(){ vP = position; vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * p; }';
  const mk = (fs) => new THREE.ShaderMaterial({ uniforms: { uNeon: NEON }, vertexShader: vs, fragmentShader: 'uniform float uNeon; varying vec3 vP;\n' + fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const c = 'vec3(1.0, 0.78, 0.45)';
  const poolM = mk(`void main(){ float d = length(vP.xz - vec2(${HEAD[0]}, ${HEAD[2]})) / 6.5; float a = pow(max(0.0, 1.0 - d), 1.8) * 0.55 * uNeon; if (a < 0.003) discard; gl_FragColor = vec4(${c} * a, 1.0); }`);
  const coneM = mk(`void main(){ float t = 1.0 - vP.y / ${HEAD[1]}; float a = (0.015 + 0.06 * (1.0 - t) * (1.0 - t)) * uNeon; if (a < 0.002) discard; gl_FragColor = vec4(${c} * a, 1.0); }`);
  coneM.side = THREE.DoubleSide;
  return (LGc = { pool: [pool, poolM], cone: [cone, coneM] });
}

// Tunnelbeleuchtung (Julius, 2026-12-12): Leuchtbänder an der Decke leuchten immer (nachts heller),
// darunter ein Lichtfeld auf Fahrbahn und Gehweg (additiv). Eigene Farbe 120, eigenes Mesh.
const TLAMP = 120;
// rotes Stahl-Fachwerkgeländer mancher Brücken (eigene Farbe 121)
const LATTICE = 121;
PALETTE[LATTICE] = { color: 0x7e1f1b, jitter: 0.05, tile: PALETTE[B.STEEL].tile };
// dunkles Gusseisen (schwarzgrün) für die Stabgeländer der Bogenbrücken (eigene Farbe 122)
const IRON = 122;
PALETTE[IRON] = { color: 0x1f2a25, jitter: 0.04, tile: PALETTE[B.STEEL].tile };
PALETTE[TLAMP] = { color: 0xfff2d6, group: 'tun' };
let TMc = null;
function tunMat() {
  if (TMc) return TMc;
  const m = MATERIALS.solid.clone();
  m.onBeforeCompile = (sh, r) => {
    MATERIALS.solid.onBeforeCompile(sh, r);
    sh.uniforms.uNeon = NEON;
    sh.fragmentShader = 'uniform float uNeon;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += vColor.rgb * (0.8 + 0.4 * uNeon);');
  };
  m.customProgramCacheKey = () => 'neuwelt-tun';
  return (TMc = m);
}
// Lichtfeld unter einer Tunnellampe: 1 m breit (per Instanz auf Tunnelbreite skaliert), 8 m lang (Lampenabstand),
// dazu ein Lichtschein auf beiden Tunnelwänden (bei x = ±0,5, also an der Wand)
let TLc = null;
function tunLight() {
  if (TLc) return TLc;
  const geo = new THREE.PlaneGeometry(1, 8.4).rotateX(-Math.PI / 2);
  const wall = (sg) => new THREE.PlaneGeometry(8.4, 4.9).rotateY(sg * Math.PI / 2).translate(sg * 0.5, 2.45, 0);
  const vs = 'varying vec2 vU; void main(){ vU = uv; vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * p; }';
  const wallM = new THREE.ShaderMaterial({
    uniforms: { uNeon: NEON }, vertexShader: vs, side: THREE.DoubleSide,
    fragmentShader: 'uniform float uNeon; varying vec2 vU; void main(){ float z = abs(vU.x - 0.5) * 2.0, h = vU.y;'
      + ' float a = (0.35 + 0.65 * h) * (0.6 + 0.4 * (1.0 - z * z)) * smoothstep(1.0, 0.85, z) * smoothstep(1.0, 0.92, h) * (0.10 + 0.12 * uNeon); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { uNeon: NEON },
    vertexShader: vs,
    fragmentShader: 'uniform float uNeon; varying vec2 vU; void main(){ float x = abs(vU.x - 0.5) * 2.0, z = abs(vU.y - 0.5) * 2.0;'
      + ' float a = (1.0 - 0.45 * x * x) * (0.55 + 0.45 * (1.0 - z * z)) * smoothstep(1.0, 0.85, z) * (0.16 + 0.14 * uNeon); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  });
  return (TLc = [[geo, mat, 0], [wall(1), wallM, 1], [wall(-1), wallM, -1]]);
}

// ---------- Laternen, Palmen, Bäume, Tunnellichter ----------
// Arten: 0 Laterne, 1/2 Palme, 3 Laubbaum, 4–6 Lichtfelder der Tunnellampen (Boden, zwei Wände);
// 7/8 und 9/10: Palmen in 8 und 4 Voxeln/m für mittlere und ferne Kacheln (eine Palme in 16/m hat rund 21.000 Dreiecke)
const ARTEN = 7, FELDER = 11;
// Meshes einer Art: [Geometrie, Material, wirft Schatten, nur nachts, Leuchtfläche ohne Schatten]
function artTeile(art) {
  const stufe = art > 6 ? (art - 5) >> 1 : 0; if (stufe) art = 1 + (art - 7) % 2;
  if (art > 3) { const [geo, mat] = tunLight()[art - 4]; return [[geo, mat, false, false, true]]; }
  const geos = art === 3 ? treeGeos(0) : art ? palmGeos(art - 1, stufe) : lampGeos();
  const T = Object.keys(geos).map((k) => [geos[k], MATERIALS[k], k !== 'glow', false, false]);
  if (art === 0) for (const [geo, mat] of Object.values(lampLight())) T.push([geo, mat, false, true, true]);
  return T;
}
function artMesh([geo, mat, wirft, nacht, licht], attr, n) {
  const m = new THREE.InstancedMesh(geo, mat, 0);
  m.instanceMatrix = attr; m.count = n;
  m.userData.shared = true; m.userData.nacht = nacht; m.castShadow = wirft; m.receiveShadow = !licht; if (licht) m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}
// Lampenliste einer Kachel → je Art ein Feld mit Matrizen (oder null). tl: [x, y, z, Drehung, Breite, offene Seite] je Tunnellampe
function dekoFelder({ lamps = [], tl = [] }) {
  const F = Array.from({ length: ARTEN }, () => []), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  for (const l of lamps) F[l.k || 0].push(...M.compose(P.set(l.x, l.y, l.z), Q.setFromAxisAngle(Y, l.rot), S).elements);
  for (let o = 0; o < tl.length; o += 6) for (let k = 0; k < 3; k++) {
    const wl = [0, 1, -1][k], h = wl && tl[o + 5] === -wl ? 0 : 1;   // Galerie: offene Seite ohne Wandschein
    F[4 + k].push(...M.compose(P.set(tl[o], tl[o + 1], tl[o + 2]), Q.setFromAxisAngle(Y, tl[o + 3]), S.set(tl[o + 4], h, h)).elements);
  }
  return F.map((f) => f.length ? new Float32Array(f) : null);
}
function dekoGruppe(g, F) {
  F.forEach((f, art) => { if (f) { const attr = new THREE.InstancedBufferAttribute(f, 16); for (const T of artTeile(art)) g.add(artMesh(T, attr, f.length / 16)); } });
}
// Deko der ganzen Stadt: je Art nur ein Zeichenaufruf pro Mesh statt einer je Kachel; nur Kacheln im Blickfeld.
// Lichtkegel der Laternen werden am Tag gar nicht erst gezeichnet.
const dkF = new THREE.Frustum(), dkM = new THREE.Matrix4(), dkB = new THREE.Box3();
export class DekoFeld {
  constructor(group, W) { this.group = group; this.W = W; this.arten = Array(FELDER).fill(null); this.alt = []; this.altS = []; }
  sicht(chunks, camera, schatten) {
    camera.updateMatrixWorld();
    dkF.setFromProjectionMatrix(dkM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const c = camera.position, L = [], S = [], [nah, fern] = this.W.lodAb;
    for (const r of chunks.values()) {
      if (!r.g) continue;
      if (!r.deko) {
        const F = r.deko = dekoFelder(r.g.userData.deko); let y0 = 1e9, y1 = -1e9;
        for (const f of F) if (f) for (let o = 13; o < f.length; o += 16) { y0 = Math.min(y0, f[o]); y1 = Math.max(y1, f[o]); }
        F.leer = y1 < y0; F.y0 = y0 - 1; F.y1 = y1 + 12;
      }
      const F = r.deko; if (F.leer) continue;
      dkB.min.set(r.cx - 7, F.y0, r.cz - 7); dkB.max.set(r.cx + CH + 7, F.y1, r.cz + CH + 7);   // 7 m Rand: Kronen und Lichtflecke ragen über die Kachel
      // mit Schatten bleiben nahe Kacheln auch hinter der Kamera drin (Schatten fällt ins Bild)
      if (dkF.intersectsBox(dkB) || (schatten && dkB.distanceToPoint(c) < 70)) {
        const d = Math.hypot(Math.max(r.cx - c.x, 0, c.x - r.cx - CH), Math.max(r.cz - c.z, 0, c.z - r.cz - CH));
        L.push(F); S.push(d <= nah ? 0 : d <= fern ? 1 : 2);
      }
    }
    const nachts = NEON.value > 0.004;
    if (L.length !== this.alt.length || L.some((F, i) => F !== this.alt[i] || S[i] !== this.altS[i])) {
      this.alt = L; this.altS = S;
      for (let art = 0; art < FELDER; art++) {
        const palme = art === 1 || art === 2 || art > 6, q = art > 6 ? 1 + (art - 7) % 2 : art, s = art > 6 ? (art - 5) >> 1 : 0;
        this.fuelle(art, L.map((F, i) => !palme || S[i] === s ? F[q] : null));
      }
    }
    for (const A of this.arten) if (A) for (const m of A.meshes) m.visible = m.count > 0 && (nachts || !m.userData.nacht);
  }
  fuelle(art, L) {
    let n = 0; for (const f of L) if (f) n += f.length;
    let A = this.arten[art];
    if (!A) { if (!n) return; A = this.arten[art] = { attr: null, meshes: null }; }
    if (!A.attr || A.attr.array.length < n) {
      A.attr = new THREE.InstancedBufferAttribute(new Float32Array(Math.ceil(n / 16 * 1.5 + 16) * 16), 16); A.attr.setUsage(THREE.DynamicDrawUsage);
      if (!A.meshes) { A.meshes = artTeile(art).map((T) => artMesh(T, A.attr, 0)); this.group.add(...A.meshes); }
      for (const m of A.meshes) m.instanceMatrix = A.attr;
    }
    let o = 0; for (const f of L) if (f) { A.attr.array.set(f, o); o += f.length; }
    A.attr.clearUpdateRanges(); if (n) { A.attr.addUpdateRange(0, n); A.attr.needsUpdate = true; }
    for (const m of A.meshes) m.count = n / 16;
  }
}

export class NeuWelt {
  constructor() {
    const t0 = performance.now();
    this.terrain();
    this.buildRoads();
    this.heights();
    this.harmonize();
    this.stamp();
    this.supports();
    this.lampSpots(); riverwalkLamps(this); fuzoLampen(this);
    this.hafen = hafenTeile(this);
    this.buckets();
    this.check();
    this.chunks = new Map();
    this.lodAb = [64, 160];   // ab hier 8/m und 4/m (spiel.js: Handy früher)
    this.genMs = Math.round(performance.now() - t0);
  }

  // ---------- Gelände ohne Straßen ----------
  terrain() {
    const NN = N * N;
    this.base = new Float32Array(NN); this.land = new Float32Array(NN);
    this.wat = new Uint8Array(NN); this.surf = new Uint8Array(NN); this.quay = new Uint8Array(NN);
    const P = L.PLATEAU, Bs = L.BASIN;
    for (let z = 0; z < N; z++) {
      const cxz = coastX(z + 0.5);
      for (let x = 0; x < N; x++) {
        const c = x + N * z, px = x + 0.5, pz = z + 0.5;
        let h = G, surf = B.GRASS, water = false;
        // erhöhte Stadt über der Galerie
        if (pz > P.z0 - P.north && pz < P.z1 + 1 && px > P.x0 - P.west && px < P.x1 + P.east) h = G + (L.PLAT - G) * L.plateauAt(px, pz);
        // Felder
        if (L.inFarm(px, pz)) {
          const fx = Math.floor(px / 56), fz = Math.floor(pz / 42), k = hash3(fx, 7, fz);
          if (px % 56 < 2 || pz % 42 < 2) surf = B.GRAVELPATH;
          else if (k < 0.35) surf = x % 3 === 0 ? B.GRASS : B.DIRT;
          else if (k < 0.7) surf = B.DRYGRASS;
          else surf = z % 4 < 2 ? B.DIRT : B.DRYGRASS;
        }
        const land = h;
        // Küste: Meer und Strand
        const dc = px - cxz;
        if (dc < 0) { h = Math.max(1, WATER_Y - 1 - Math.min(6, -dc * 0.15)); water = true; surf = B.SAND; }
        else if (dc < 20) { h = Math.min(h, lerp(WATER_Y - 0.4, G, smooth(0, 20, dc))); surf = B.SAND; }
        // Hafenbecken mit Kaimauern
        const inB = px >= Bs.x0 && px < Bs.x1 && pz >= Bs.z0 && pz < Bs.z1;
        if (inB) { h = 2; water = true; surf = B.GRAVEL; }
        else if (L.inKai(px, pz)) { h = G; water = false; surf = B.CONCRETE; }             // Hafen am Meer: eben bis zur Kaimauer
        else if (!water && dc >= 20 && L.inHarbor(px, pz)) surf = B.CONCRETE;   // Hafen: Betonboden (Strandstreifen daneben bleibt Sand)
        // Fluss und Seitenarm (Kanal-V)
        const city = !L.inFarm(px, pz);   // in der Stadt Böschung, Uferstreifen und Grund grau (Julius, 2026-12-12), draußen Gras/Erde
        if (!inB && pz > 380 && pz < 600 && px > 190) {
          const [d, hf] = polyDist(L.RIVER, px, pz); const ch = channel(d, hf);
          if (ch && ch.h < h) { h = ch.h; if (ch.water) water = true; surf = ch.water ? (city ? B.STONE : B.GRAVEL) : city ? B.QUAY : h < G - 2.5 ? B.DIRT : surf; }
          else if (city && d < hf + 15 && (surf === B.GRASS || surf === B.DRYGRASS || surf === B.DIRT)) surf = B.QUAY;
        }
        if (px > 720 && px < 960 && pz > 470) {
          const [d, hf] = polyDist(L.BRANCH, px, pz); const ch = channel(d, hf);
          if (ch && ch.h < h) { h = ch.h; if (ch.water) water = true; surf = ch.water ? (city ? B.STONE : B.GRAVEL) : city ? B.QUAY : h < G - 2.5 ? B.DIRT : surf; }
          else if (city && d < hf + 15 && (surf === B.GRASS || surf === B.DRYGRASS || surf === B.DIRT)) surf = B.QUAY;
        }
        // Flusspromenade: eben auf Stadtniveau bis zur geraden Kaimauer, davor Wasser statt Böschung
        if (L.inRiverwalk(px, pz)) { h = G; water = false; surf = B.PLAZA; }
        else if (px >= L.RIVERWALK.x0 && px < L.RIVERWALK.x1 && pz >= L.RIVERWALK.zq && pz < L.RIVERWALK.zq + 12 && h > WATER_Y - 2) { h = WATER_Y - 2; water = true; surf = B.GRAVEL; }
        this.base[c] = h; this.land[c] = dc < 20 && !L.inKai(px, pz) ? Math.min(land, h) : land; this.wat[c] = water ? 1 : 0; this.surf[c] = surf;
      }
    }
    // Promenade: Kaikante und Stirnwände ganz aus Kaistein
    { const R = L.RIVERWALK;
      for (let z = R.z0; z < R.zq; z++) for (let x = R.x0; x < R.x1; x++) if (z === R.zq - 1 || x === R.x0 || x === R.x1 - 1) this.quay[x + N * z] = 1; }
    // Kaimauer zum Meer samt Stirnmauern: Randzellen ganz aus Kaistein
    for (const K of L.KAI) for (let z = K.z0; z < K.z1; z++) for (let x = K.x0; x < 150; x++) {
      const c = x + N * z;
      if ([c - 1, c + 1, c - N, c + N].some((d) => this.base[d] < G - 0.1)) this.quay[c] = 1;
    }
    // Kaimauern: Land direkt am Becken ganz aus Beton
    for (let z = Bs.z0 - 1; z <= Bs.z1; z++) for (let x = Bs.x0; x <= Bs.x1; x++) {
      const c = x + N * z;
      if (!this.wat[c] && (this.wat[c + 1] || this.wat[c - 1] || this.wat[c + N] || this.wat[c - N]) && x > coastX(z) + 1) this.quay[c] = 1;
    }
  }

  // ---------- Straßen: Pfade, Einrasten, Kreisel, Rampen ----------
  makeRoad(spec, pts, extra = {}) {
    const cls = L.CLS[spec.cls];
    return { spec, cls, half: cls.half, walk: cls.walk, pts, closed: false, ...extra };
  }
  path(R) {
    const f = R.pts[0].length > 2 ? R.pts : fillet(R.pts, R.spec.r ?? (R.spec.cls === 'country' ? 60 : R.spec.cls === 'rail' ? 40 : R.spec.cls === 'boulevard' ? 14 : 8));
    const { xs, zs, ys } = resample(f);
    R.x = Float32Array.from(xs); R.z = Float32Array.from(zs); R.fy = ys ? Float32Array.from(ys) : null;
    this.tangents(R);
  }
  tangents(R) {
    const n = R.x.length; R.n = n; R.tx = new Float32Array(n); R.tz = new Float32Array(n); R.s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = R.closed ? (i - 1 + n) % n : Math.max(0, i - 1), b = R.closed ? (i + 1) % n : Math.min(n - 1, i + 1);
      const dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a], l = Math.hypot(dx, dz) || 1;
      R.tx[i] = dx / l; R.tz[i] = dz / l;
      if (i) R.s[i] = R.s[i - 1] + Math.hypot(R.x[i] - R.x[i - 1], R.z[i] - R.z[i - 1]);
    }
  }
  nearest(R, x, z) { let bi = 0, bd = 1e18; for (let i = 0; i < R.n; i++) { const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return [bi, Math.sqrt(bd)]; }

  buildRoads() {
    const roads = L.ROADS.map((s) => this.makeRoad(s, s.pts.map((p) => p.slice())));
    for (const R of roads) this.path(R);
    // Enden von Straßen auf die nächste Kreuzung mit einer anderen Straße setzen (±25 m auf der Linie)
    const ground = roads.filter((R) => !['highway', 'rail'].includes(R.spec.cls));
    const atRing = (p) => L.RINGS.some((k) => Math.hypot(p[0] - k.x, p[1] - k.z) < 3);
    for (const R of ground) {
      if (!['street', 'avenue', 'country', 'promenade'].includes(R.spec.cls)) continue;
      let moved = false;
      for (const end of [0, 1]) {
        const P = R.pts, e = end ? P[P.length - 1] : P[0], o = end ? P[P.length - 2] : P[1];
        if (atRing(e)) continue;
        const dl = Math.hypot(e[0] - o[0], e[1] - o[1]), d = [(e[0] - o[0]) / dl, (e[1] - o[1]) / dl];
        const a = [e[0] - d[0] * 25, e[1] - d[1] * 25], b = [e[0] + d[0] * 25, e[1] + d[1] * 25];
        let best = null, bt = 1e9;
        for (const Q of ground) {
          if (Q === R) continue;
          for (let i = 1; i < Q.n; i++) {
            const hit = segX(a, b, [Q.x[i - 1], Q.z[i - 1]], [Q.x[i], Q.z[i]]);
            if (hit && Math.abs(hit.t * 50 - 25) < bt) { bt = Math.abs(hit.t * 50 - 25); best = hit.p; }
          }
        }
        if (best && bt > 0.05) { e[0] = best[0]; e[1] = best[1]; moved = true; }
      }
      if (moved) this.path(R);
    }
    // an Kreiseln kürzen: Straßen enden auf der Kreisel-Fahrbahnmitte
    for (const R of roads) for (const k of L.RINGS) {
      for (const end of [0, 1]) {
        const i = end ? R.n - 1 : 0;
        if (Math.hypot(R.x[i] - k.x, R.z[i] - k.z) > 3) continue;
        let a = 0, b = R.n;
        if (end) { b = R.n; while (b > 2 && Math.hypot(R.x[b - 1] - k.x, R.z[b - 1] - k.z) < k.r) b--; }
        else { while (a < R.n - 2 && Math.hypot(R.x[a] - k.x, R.z[a] - k.z) < k.r) a++; }
        R.x = R.x.slice(a, b); R.z = R.z.slice(a, b); if (R.fy) R.fy = R.fy.slice(a, b);
        this.tangents(R);
      }
    }
    // Kreisel als geschlossene Ringe
    for (const k of L.RINGS) {
      const R = this.makeRoad({ id: k.id, name: k.name, cls: 'ring' }, [], { closed: true });
      const n = Math.round(2 * Math.PI * k.r / STEP), xs = [], zs = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; xs.push(k.x + Math.cos(a) * k.r); zs.push(k.z + Math.sin(a) * k.r); }
      R.x = Float32Array.from(xs); R.z = Float32Array.from(zs); R.fy = null; this.tangents(R);
      roads.push(R);
    }
    // Highway-Anschlüsse: Kleeblatt-Schleifen (270°) und äußere Rampen, breit und rund zum Driften
    const Hw = roads.find((R) => R.spec.id === 'H');
    const blvd = roads.filter((R) => R.spec.cls === 'boulevard');
    // HM: Rampe endet ganz in der Highway-Fahrbahn (Einfädelstreifen statt stumpfem Ende), Übergang über TP m
    const DH = 17.5, DB = 19.5, HM = 6, BM = 9, TP = 75;
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
    for (const ic of L.INTERCHANGES) {
      const [hi] = this.nearest(Hw, ic.at[0], ic.at[1]);
      const O = [Hw.x[hi], Hw.z[hi]], t = [Hw.tx[hi], Hw.tz[hi]], n = [-t[1], t[0]];
      let Bv = blvd[0], bi = 0, bd = 1e9;
      for (const Q of blvd) { const [i, d] = this.nearest(Q, O[0], O[1]); if (d < bd) { bd = d; Bv = Q; bi = i; } }
      let w = [Bv.tx[bi], Bv.tz[bi]]; if (dot(w, n) < 0) w = [-w[0], -w[1]];
      let m = [-w[1], w[0]]; if (dot(m, t) < 0) m = [-m[0], -m[1]];
      const R = ic.R, det = n[0] * m[1] - n[1] * m[0];
      // Ortskoordinaten (a entlang, b quer) auf dem echten Highway-Verlauf: Rampen folgen auch seiner Kurve
      const hwAt = (a, b, sa, sb) => {
        // stetig zwischen zwei Highway-Punkten (gerundeter Index macht die Rampe zackig: verdrehte Fahrbahnstücke, Lücken)
        const f = Math.max(0, Math.min(Hw.n - 1.001, hi + sa * a / STEP)), i = Math.floor(f), u = f - i, i2 = i + 1;
        const x = Hw.x[i] + (Hw.x[i2] - Hw.x[i]) * u, z = Hw.z[i] + (Hw.z[i2] - Hw.z[i]) * u;
        let tx = Hw.tx[i] + (Hw.tx[i2] - Hw.tx[i]) * u, tz = Hw.tz[i] + (Hw.tz[i2] - Hw.tz[i]) * u; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        return [x - tz * sb * b, z + tx * sb * b];
      };
      const solve = (p, q) => [O[0] + (p * m[1] - q * n[1]) / det, O[1] + (n[0] * q - m[0] * p) / det]; // (X-O)·n = p, (X-O)·m = q
      if (ic.trumpet) {
        // Trompete: Boulevard endet unter dem Highway in einer Gabel; Schleife (270°) zur einen Richtung,
        // äußere Rampe in großem Bogen um die Schleife herum zur anderen. Ortskoordinaten a (entlang Highway), b (zur Glocke hin).
        const far = Math.hypot(Bv.x[0] - O[0], Bv.z[0] - O[1]) > Math.hypot(Bv.x[Bv.n - 1] - O[0], Bv.z[Bv.n - 1] - O[1]) ? 0 : Bv.n - 1;
        const sf = dot([Bv.x[far] - O[0], Bv.z[far] - O[1]], n) > 0 ? -1 : 1, su = ic.trumpet;
        const W = (a, b) => hwAt(a, b, su, sf);
        const ca = R + 5, cb = DH + R, Ro = R + 14, r1 = R - 4;
        const mk = (P2, yAt) => {
          let acc = 0; const L3 = P2.map((p, i) => { if (i) acc += Math.hypot(p[0] - P2[i - 1][0], p[1] - P2[i - 1][1]); return [p, acc]; });
          const pts = L3.map(([p, s2]) => { const q = W(p[0], p[1]); return [q[0], q[1], yAt(s2, acc)]; });
          const Rr = this.makeRoad({ id: 'R' + roads.length, name: ic.name, cls: 'ramp', style: 'concrete' }, pts);
          this.path(Rr); roads.push(Rr);
        };
        // Schleife
        const A = [], arcL = 1.5 * Math.PI * R;
        for (let u = 0; u <= arcL; u += 1) { const th = Math.PI - u / R; A.push([ca + R * Math.cos(th), cb + R * Math.sin(th)]); }
        for (let a = ca - 1; a >= -30 - TP; a -= 1) A.push([a, DH - (DH - HM) * smooth(-30, -30 - TP, a)]);
        mk(A, (s2) => G + (HWY - G) * smooth(0, arcL, s2));
        // äußere Rampe
        const Bp = [];
        for (let th = Math.PI; th >= 0; th -= 1 / Ro) Bp.push([ca + Ro * Math.cos(th), cb + Ro * Math.sin(th)]);
        for (let b = cb - 1; b > DH + r1; b -= 1) Bp.push([ca + Ro, b]);
        for (let th = Math.PI; th <= 1.5 * Math.PI; th += 1 / r1) Bp.push([ca + Ro + r1 + r1 * Math.cos(th), DH + r1 + r1 * Math.sin(th)]);
        const a0 = ca + Ro + r1;
        for (let a = a0 + 1; a <= a0 + 35 + TP; a += 1) Bp.push([a, DH - (DH - HM) * smooth(a0 + 35, a0 + 35 + TP, a)]);
        let climb = 0; for (let i = 1; i < Bp.length && Bp[i][0] < a0 + 0.5; i++) climb += Math.hypot(Bp[i][0] - Bp[i - 1][0], Bp[i][1] - Bp[i - 1][1]);
        mk(Bp, (s2) => G + (HWY - G) * smooth(0, climb, s2));
        continue;
      }
      const has = (k, su, sv) => ic.parts.some((p) => p[0] === k && p[1] === su && p[2] === sv);
      for (const [kind, su, sv] of ic.parts) {
        const P3 = [];
        const add = (p, y) => P3.push([p[0], p[1], y]);
        if (kind === 'loop') {
          const C = solve(sv * (DH + R), su * (DB + R)), X = solve(sv * DH, su * DB);
          const T1 = [C[0] - sv * R * n[0], C[1] - sv * R * n[1]], T2 = [C[0] - su * R * m[0], C[1] - su * R * m[1]];
          const ang = (p) => Math.atan2(p[1] - C[1], p[0] - C[0]), md = (v) => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          const a1 = ang(T1), a2 = ang(T2), d = md(a2 - a1);
          const sg = md(ang(X) - a1) < d ? -1 : 1, sweep = sg > 0 ? d : 2 * Math.PI - d;
          const tan = (a) => [-Math.sin(a) * sg, Math.cos(a) * sg];
          const t1 = tan(a1), t2 = tan(a1 + sg * sweep);
          const p1 = has('loop', -su, sv), p2 = false;   // jede Schleife mündet selbst in den Boulevard
          const len1 = Math.abs(dot([T1[0] - O[0], T1[1] - O[1]], t)) + (p1 ? DB + R : TP);
          const toO = dot([O[0] - T2[0], O[1] - T2[1]], t2), term = Math.hypot(Bv.x[0] - O[0], Bv.z[0] - O[1]) < 30 || Math.hypot(Bv.x[Bv.n - 1] - O[0], Bv.z[Bv.n - 1] - O[1]) < 30;
          const len2 = term ? toO - DH - 6 : toO + (p2 ? DH + R : 40);
          for (let u = len1; u > 0; u -= 1) {
            // zwei Schleifen auf einer Seite: gemeinsamer Verflechtungsstreifen in der Highway-Fahrbahn
            const k = (DH - HM) * (p1 ? Math.min(smooth(8, 8 + 45, u), smooth(len1 - 8, len1 - 53, u)) : smooth(len1 - TP, len1, u));
            add([T1[0] - t1[0] * u - sv * n[0] * k, T1[1] - t1[1] * u - sv * n[1] * k], HWY);
          }
          const arcL = R * sweep;
          for (let u = 0; u <= arcL; u += 1) { const a = a1 + sg * u / R; add([C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R], HWY - (HWY - G) * smooth(0, arcL, u)); }
          for (let u = 1; u <= len2; u += 1) {
            const k = p2 ? 0 : (DB - BM) * smooth(len2 - 35, len2, u);
            add([T2[0] + t2[0] * u - su * m[0] * k, T2[1] + t2[1] * u - su * m[1] * k], G);
          }
        } else {
          // äußere Rampe: am Highway entlang, enge Kurve weg, große Kurve um die Schleife herum, dann zum Boulevard
          const ea = [su * t[0], su * t[1]], eb = [sv * n[0], sv * n[1]];
          const W = (a, b) => hwAt(a, b, su, sv);
          const Cw = solve(sv * (DH + R), su * (DB + R)), ca = dot([Cw[0] - O[0], Cw[1] - O[1]], ea), cb = dot([Cw[0] - O[0], Cw[1] - O[1]], eb);
          const Ro = R + 14, r1 = R - 4, Lx = ca + Ro;
          const pts = [];
          for (let a = Lx + r1 + TP + 30; a > Lx + r1; a -= 1) pts.push([a, DH]);
          for (let th = -Math.PI / 2; th >= -Math.PI; th -= 1 / r1) pts.push([Lx + r1 + Math.cos(th) * r1, DH + r1 + Math.sin(th) * r1]);
          for (let b = DH + r1; b < cb; b += 1) pts.push([Lx, b]);
          for (let th = 0; th <= Math.PI / 2; th += 1 / Ro) pts.push([ca + Math.cos(th) * Ro, cb + Math.sin(th) * Ro]);
          const bE = cb + Ro, em = dot(ea, m), aEnd = (su * 6 - bE * dot(eb, m)) / em;
          for (let a = ca - 1; a > aEnd; a -= 1) pts.push([a, bE]);
          let sacc = 0; const sK = TP + 30, ws = pts.map((p, i) => { if (i) sacc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [p, sacc]; });
          for (const [p, sv2] of ws) {
            const k = (DH - HM) * (1 - smooth(0, TP, sv2));
            const q = W(p[0], p[1] - k);
            add(q, sv2 <= sK ? HWY : HWY - (HWY - G) * smooth(sK, sacc - 15, sv2));
          }
        }
        const Rr = this.makeRoad({ id: 'R' + roads.length, name: ic.name, cls: 'ramp', style: 'concrete' }, P3);
        this.path(Rr); roads.push(Rr);
      }
    }
    // Rampen-Enden am Boden bis in die Fahrbahn der Zielstraße verlängern (sonst enden sie im Gras)
    const tgt = roads.filter((R) => !['highway', 'rail', 'ramp'].includes(R.spec.cls));
    for (const R of roads) {
      if (R.spec.cls !== 'ramp' || !R.fy) continue;
      for (const end of [0, 1]) {
        const e = end ? R.n - 1 : 0;
        if (R.fy[e] > G + 0.01) continue;
        let Q = null, bd = 1e9;
        for (const T of tgt) { const [, d] = this.nearest(T, R.x[e], R.z[e]); if (d - T.half < bd) { bd = d - T.half; Q = T; } }
        if (!Q || bd < -2.5) continue;
        const s = end ? 1 : -1, add = [];
        let px = R.x[e], pz = R.z[e], dx = R.tx[e] * s, dz = R.tz[e] * s;
        for (let k = 0; k < 80; k++) {
          const [qj, d] = this.nearest(Q, px, pz); if (d - Q.half < -2.5) break;
          const qx = Q.x[qj] - px, qz = Q.z[qj] - pz, ql = Math.hypot(qx, qz) || 1;
          dx += (qx / ql - dx) * 0.08; dz += (qz / ql - dz) * 0.08;
          const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl; px += dx * STEP; pz += dz * STEP; add.push([px, pz]);
        }
        const cat = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
        const ax = add.map((p) => p[0]), az = add.map((p) => p[1]), ay = new Float32Array(add.length).fill(G);
        if (end) { R.x = cat(R.x, ax); R.z = cat(R.z, az); R.fy = cat(R.fy, ay); }
        else { R.x = cat(ax.reverse(), R.x); R.z = cat(az.reverse(), R.z); R.fy = cat(ay, R.fy); }
        this.tangents(R);
      }
    }
    roads.forEach((R, i) => (R.idx = i));
    this.roads = roads;
    // Knick-Stöße (Julius, 2026-12-17): enden genau zwei Straßen am selben Punkt und läuft keine dritte hindurch, bekommt
    // das Ende eine runde Kappe statt eines flachen Schnitts – sonst bleibt außen im Knick ein Keil ohne Fahrbahn (Rasen).
    // Endet eine Straße mitten in einer anderen (Einmündung), bleibt es flach, sonst beult der Gegenbord aus.
    for (const R of roads) {
      R.jA = R.jB = false; R.jm = [];
      if (R.closed || ['highway', 'rail', 'ramp'].includes(R.spec.cls)) continue;
      for (const e of [0, 1]) {
        const k = e ? R.n - 1 : 0, x = R.x[k], z = R.z[k];
        if (L.RINGS.some((r) => Math.hypot(x - r.x, z - r.z) < r.r + 6)) continue;
        let mates = 0, other = false, mate = -1;
        for (const Q of roads) {
          if (Q === R || Q.closed || Q.spec.cls === 'rail') continue;
          const [, d] = this.nearest(Q, x, z); if (d > Q.half + R.half) continue;
          if (Math.min(Math.hypot(Q.x[0] - x, Q.z[0] - z), Math.hypot(Q.x[Q.n - 1] - x, Q.z[Q.n - 1] - z)) < 1.5 && Q.spec.cls !== 'highway' && Q.spec.cls !== 'ramp') { mates++; mate = Q.idx; } else other = true;
        }
        if (mates === 1 && !other) { R[e ? 'jB' : 'jA'] = true; R.jm.push(mate); }
      }
    }
  }

  // ---------- Höhen: Boden folgen, Brücken übers Wasser, feste Profile ----------
  heights() {
    for (const R of this.roads) {
      const n = R.n, y = new Float32Array(n), sp = R.spec;
      const cell = (i) => Math.max(0, Math.min(N - 1, Math.floor(R.x[i]))) + N * Math.max(0, Math.min(N - 1, Math.floor(R.z[i])));
      if (R.fy) y.set(R.fy);
      else if (sp.fixedY != null) y.fill(sp.fixedY);
      else if (sp.cls === 'rail') {
        const at = (x, z) => this.nearest(R, x, z)[0];
        // Anstieg erst nördlich der Straße Kai Nord (z 370, bis z 362), sonst beginnt die Rampe auf der Fahrbahn
        // ab x 860 gleichmäßig (~4,4 %) hinunter: über F8 (x 890) genug Luft, unter dem Highway (x 955) durch
        const a = at(205, 357), b = at(205, 284), c = at(860, 805), d = at(1040, 805);
        for (let i = 0; i < n; i++) y[i] = i < b ? lerp(G, RAIL_EL, smooth(a, b, i)) : i < c ? RAIL_EL : lerp(RAIL_EL, G, Math.min(1, (i - c) / (d - c)));
      } else if (sp.tunnel) {
        // hinter N560 mit 10 % hinab, ab dem Knick (602,170) ganz im Tunnel (8 m tief), am Ende 10 % hinauf zur 10
        const L = R.s[n - 1], kn = R.s[this.nearest(R, 602, 170)[0]];
        const cl = (v) => Math.max(0, Math.min(1, v));
        for (let i = 0; i < n; i++) y[i] = G - 8 * Math.min(cl((R.s[i] - (kn - 36)) / 80), cl((L - 10 - R.s[i]) / 80));
      } else {
        for (let i = 0; i < n; i++) y[i] = this.land[cell(i)];
        // Brücken: wo die Straße über Wasser oder die Böschung führt
        const deck = sp.deck ?? G, ramp = Math.round(Math.max(10, (deck - G) / 0.09) / STEP), ext = 8;
        const wet = new Uint8Array(n);
        for (let i = 0; i < n; i++) wet[i] = this.base[cell(i)] < G - 1.5 ? 1 : 0;
        const by = new Float32Array(n);
        for (let i = 0; i < n; i++) if (wet[i]) for (let k = -ramp - ext; k <= ramp + ext; k++) {
          const j = i + k; if (j < 0 || j >= n) continue;
          const v = deck - (deck - G) * Math.max(0, Math.abs(k) - ext) / ramp;
          if (v > by[j]) by[j] = v;
        }
        for (let i = 0; i < n; i++) y[i] = Math.max(y[i], by[i]);
      }
      // glätten (nicht bei festen Höhen)
      if (sp.fixedY == null && !R.closed) {
        const w = 12, s = new Float32Array(n);
        for (let i = 0; i < n; i++) { let a = 0, k = 0; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { a += y[j]; k++; } s[i] = a / k; }
        y.set(s);
      }
      R.y = y;
      // Art je Abtastpunkt: 0 Boden, 1 Brücke/Hochstraße, -1 Tunnel
      R.type = new Int8Array(n);
      for (let i = 0; i < n; i++) { const h = y[i] - this.base[cell(i)]; R.type[i] = h < -2 ? -1 : h >= (R.cls.rail ? 0.3 : 2.5) ? 1 : 0; }
      R.style = STYLE[sp.style || (['highway', 'ramp'].includes(sp.cls) ? 'concrete' : sp.cls === 'rail' ? 'brick' : 'stone')];
      if (sp.span) R.style = { ...R.style, sp: sp.span };
      // Geländer-Variante (Julius, 2026-12-16): manche Brücken mit rotem Stahl-Fachwerkgeländer statt Schutzwand/Brüstung
      R.lattice = !!sp.lattice && !R.style.rail && !R.style.arch;
    }
  }

  // ---------- Höhen an Kreuzungen angleichen ----------
  // Straßen nach Rang: trifft eine Straße auf eine schon gesetzte (ranghöhere) Bodenstraße, übernimmt sie dort
  // deren Höhe und läuft über 15 m weich in ihr eigenes Profil zurück. So stoßen Fahrbahnen ohne Stufe aneinander.
  harmonize() {
    const pr = { boulevard: 0, ring: 1, avenue: 2, gallery: 3, street: 4, promenade: 4, lane: 5, country: 6, ramp: 7 };
    const list = this.roads.filter((R) => pr[R.spec.cls] != null).sort((a, b) => pr[a.spec.cls] - pr[b.spec.cls]);
    const hm = new Float32Array(N * N).fill(NaN), ho = new Uint16Array(N * N), LB = 30;
    for (const R of list) {
      const n = R.n, own = R.idx + 1;
      if (R.spec.fixedY == null) {
        const dv = new Float32Array(n).fill(NaN);
        for (let i = 0; i < n; i++) {
          if (R.type[i] !== 0) continue;
          const c = this.c(R.x[i], R.z[i]);
          if (!isNaN(hm[c]) && ho[c] !== own) dv[i] = hm[c] - R.y[i];
        }
        const near = new Float32Array(n), dist = new Float32Array(n).fill(1e9);
        let li = -1;
        for (let i = 0; i < n; i++) { if (!isNaN(dv[i])) li = i; if (li >= 0) { dist[i] = i - li; near[i] = dv[li]; } }
        li = -1;
        for (let i = n - 1; i >= 0; i--) { if (!isNaN(dv[i])) li = i; if (li >= 0 && li - i < dist[i]) { dist[i] = li - i; near[i] = dv[li]; } }
        for (let i = 0; i < n; i++) if (dist[i] <= LB) R.y[i] += near[i] * (1 - smooth(0, LB, dist[i]));
      }
      for (let i = 0; i < n; i++) {
        if (R.type[i] !== 0) continue;
        for (let off = -R.half; off <= R.half; off += 0.5) {
          const c = this.c(R.x[i] - R.tz[i] * off, R.z[i] + R.tx[i] * off);
          if (isNaN(hm[c])) { hm[c] = R.y[i]; ho[c] = own; }
        }
      }
    }
    for (const R of this.roads) for (let i = 0; i < R.n; i++) {
      const h = R.y[i] - this.base[this.c(R.x[i], R.z[i])];
      // Tunnelrampen schon ab 0,6 m Tiefe als Einschnitt mit Stützmauern (Julius, 2026-12-18: vorher Erdböschung mit Rasenstufen)
      R.type[i] = h < (R.spec.tunnel ? -0.6 : -2) ? -1 : h >= (R.cls.rail ? 0.3 : 2.5) ? 1 : 0;   // Bahn: schon kleine Steigung als gemauerte Rampe (kein Erdhügel mit schwebendem Gleis)
    }
    // bündige Brücken: Deck auf Höhe der anschließenden Straße – Fahrbahn läuft ohne Naht durch (Bodenraster deckt sie mit ab)
    for (const R of this.roads) {
      R.flat = new Uint8Array(R.n);
      for (let i = 0; i < R.n;) {
        if (R.type[i] !== 1) { i++; continue; }
        let j = i; while (j + 1 < R.n && R.type[j + 1] === 1) j++;
        const a = Math.max(0, i - 1), b = Math.min(R.n - 1, j + 1);
        let ok = R.type[a] === 0 && R.type[b] === 0 && Math.abs(R.y[a] - R.y[b]) < 0.3;
        for (let k = i; ok && k <= j; k++) if (Math.abs(R.y[k] - R.y[a]) > 0.3) ok = false;
        if (ok) R.flat.fill(1, i, j + 1);
        i = j + 1;
      }
      // Tunnel und Einschnitte ebenso: Fahrbahn und Gehweg macht das Bodenraster, ohne Naht an den Portalen
      // Überdeckte Stücke (Decke, ≥ 6 m Überdeckung) bekommen ein eigenes Raster (Ebene 1), damit sich ihre Höhe
      // nicht mit Straßen darüber mischt.
      R.cov = new Uint8Array(R.n);
      if (!R.cls.rail) for (let i = 0; i < R.n; i++) if (R.type[i] === -1) {
        R.flat[i] = 1;
        R.cov[i] = this.base[this.c(R.x[i], R.z[i])] - Math.floor(R.y[i] + 1e-3) >= 6 ? 1 : 0;
      }
    }
  }

  // ---------- Straßen ins Gelände stempeln, Flächenraster ----------
  stamp() {
    const NN = N * N;
    this.th = this.base.slice();
    this.gid = new Uint16Array(NN); this.gcnt = new Uint8Array(NN); this.gy = new Float32Array(NN);
    this.did = new Uint16Array(NN); this.dcnt = new Uint8Array(NN); this.foot = new Uint8Array(NN);
    this.dyLo = new Float32Array(NN).fill(1e9); this.dyLoId = new Uint16Array(NN); this.dyD = new Float32Array(NN);   // tiefstes Brückendeck je Zelle
    const done = new Uint8Array(NN);
    this.rwc = new Uint8Array(NN); for (const K of L.KAI) for (let z = K.z0; z < K.z1; z++) this.rwc.fill(1, K.x0 + N * z, 150 + N * z);   // angehobene Rampe / aufgefüllte Lücke: Kante ohne Geländeglättung (Mauer statt Schräge)
    for (const R of this.roads) {
      const id = R.idx + 1, W = R.half + R.walk, isRamp = R.spec.cls === 'ramp';
      R.rw = isRamp ? new Float32Array(R.n) : null;
      for (let i = 0; i < R.n; i++) {
        const t = R.type[i], y = R.y[i], nx = -R.tz[i], nz = R.tx[i];
        if (t === -1) continue;
        const lift = t === 0 ? Math.max(0, y - this.land[this.c(R.x[i], R.z[i])]) : 0;
        // Rampe über dem Gelände: Stützmauer statt Erdböschung (Julius, 2026-12-18: Böschung mit Rasenflecken und Spitzen)
        if (isRamp && t === 0 && lift > 0.05) R.rw[i] = lift;
        // Tunnelstraße vor dem Einschnitt (tiefer als das Gelände): keine Erdböschung, daneben bleibt der Boden eben
        const blend = t === 0 && !(R.spec.tunnel && y < this.land[this.c(R.x[i], R.z[i])] - 0.05) && !(isRamp && lift > 0.05) ? 3 + lift * 1.5 : 0;
        for (let off = -(W + blend); off <= W + blend; off += 0.5) {
          const x = Math.floor(R.x[i] + nx * off), z = Math.floor(R.z[i] + nz * off);
          if (x < 0 || z < 0 || x >= N || z >= N) continue;
          const c = x + N * z, a = Math.abs(off);
          if (t === 1) {
            if (a <= R.half) { if (this.did[c] !== id) { this.dcnt[c]++; this.did[c] = id; } this.dyD[c] = y; }
            if (a <= W + 0.5 && y < this.dyLo[c]) { this.dyLo[c] = y; this.dyLoId[c] = id; }
            continue;
          }
          if (a <= W) {
            if (!this.wat[c]) { this.th[c] = y; done[c] = 1; if (isRamp && lift > 0.05) this.rwc[c] = 1; }
            this.foot[c] = 1;
            if (a <= R.half) { if (this.gid[c] !== id) { this.gcnt[c]++; this.gid[c] = id; } this.gy[c] = y; }
          } else if (!done[c] && !this.wat[c]) {
            const k = smooth(0, 1, (a - W) / blend);
            this.th[c] = lerp(y, this.th[c], k);
          }
        }
      }
    }
    // schräger Brückenkopf (spec.ufer): die Böschung daneben ausgleichen, sonst stehen Zacken, wo die Straße schräg übers Ufer läuft
    for (const R of this.roads) if (R.spec.ufer) {
      const near = new Set();
      const i = R.type.indexOf(1);   // nur der erste Brückenkopf (Anfang der Straße)
      if (i > 0) for (let dz = -16; dz <= 16; dz++) for (let dx = -16; dx <= 16; dx++) {
        const c = this.c(R.x[i] + dx, R.z[i] + dz);
        if (Math.hypot(dx, dz) <= 16 && !this.foot[c] && !this.wat[c]) near.add(c);
      }
      for (let q = 0; q < 40; q++) for (const c of near) this.th[c] = Math.max(this.base[c], (this.th[c - 1] + this.th[c + 1] + this.th[c - N] + this.th[c + N]) / 4);
    }
    // schmale Lücken (≤ 9 m) zwischen zwei angehobenen Fahrbahnen (parallele Rampen): auffüllen statt V-Rinne mit Schotter
    const fill = new Float32Array(NN).fill(NaN), D = [[1, 0], [0, 1], [1, 1], [1, -1]];
    const side = (x, z, dx, dz, h0) => {
      for (let q = 1; q <= 8; q++) {
        const X = x + dx * q, Z = z + dz * q; if (X < 0 || Z < 0 || X >= N || Z >= N) return null;
        const c = X + N * Z; if (this.foot[c]) return this.rwc[c] && this.th[c] > h0 + 0.3 ? [this.th[c], q * Math.hypot(dx, dz)] : null;
      }
      return null;
    };
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const c = x + N * z; if (this.foot[c] || this.wat[c]) continue;
      const h0 = this.th[c];
      for (const [dx, dz] of D) {
        const a = side(x, z, dx, dz, h0); if (!a) continue;
        const b = side(x, z, -dx, -dz, h0); if (!b || a[1] + b[1] > 10) continue;
        const v = Math.min(a[0], b[0]); if (!(fill[c] >= v)) fill[c] = v;
      }
    }
    for (let c = 0; c < NN; c++) if (!isNaN(fill[c])) { this.th[c] = fill[c]; this.surf[c] = B.CONCRETE; this.rwc[c] = 1; }
  }
  c(x, z) { return Math.max(0, Math.min(N - 1, Math.floor(x))) + N * Math.max(0, Math.min(N - 1, Math.floor(z))); }

  // ---------- Pfeiler, Bögen ----------
  supports() {
    this.piers = [];
    for (const R of this.roads) {
      R.under = new Float32Array(R.n);
      const st = R.style, W = R.half + R.walk, own = R.idx + 1;
      for (let i = 0; i < R.n; i++) R.under[i] = R.y[i] - st.thick;
      const pw = st.arch ? Math.max(2.5, st.sp * 0.15) : 3.6;
      let i = 0;
      while (i < R.n) {
        if (R.type[i] !== 1) { i++; continue; }
        let j = i; while (j + 1 < R.n && R.type[j + 1] === 1) j++;
        if (st.rail) { this.railSupports(R, i, j, W); i = j + 1; continue; }
        // Pfeiler im Abstand sp, nicht auf Straßen, Gehwegen oder tieferen Brücken darunter
        const sup = [i], spn = Math.round(st.sp / STEP);
        for (let k = i + spn; k < j - spn * 0.4; k += spn) {
          let kk = -1;
          for (const dk of [0, -4, 4, -8, 8, -12, 12]) if (k + dk > i + 8 && k + dk < j - 8 && !this.pierBlocked(R, k + dk, W, pw)) { kk = k + dk; break; }
          let cols = null;
          if (kk < 0 && R.spec.cls === 'highway') for (const dk of [0, -4, 4, -8, 8, -12, 12, -16, 16, -20, 20, -24, 24]) if (k + dk > i + 8 && k + dk < j - 8 && (cols = this.portalCols(R, k + dk))) { kk = k + dk; break; }
          if (kk < 0 || (cols && kk - sup[sup.length - 1] < spn * 0.6)) continue;
          sup.push(kk);
          this.piers.push(cols ? { R, k: kk, w: pw, cols } : { R, k: kk, w: pw });
        }
        sup.push(j);
        if (st.arch) {
          // Bögen spannen von Pfeilerfläche zu Pfeilerfläche; an Land beginnen sie über dem Boden (Pfeiler sichtbar)
          const ph = Math.round(pw / 2 / STEP);
          for (let q = 1; q < sup.length; q++) {
            const a = sup[q - 1], b = sup[q];
            let aa = a + (q > 1 ? ph : 0), bb = b - (q < sup.length - 1 ? ph : 0);
            const bAt = (k) => this.base[this.c(R.x[k], R.z[k])];
            const ga = bAt(a), gb = bAt(b), low = Math.min(ga, gb);
            // Endbögen am Ufer: Bogen setzt an der Wasserlinie an, darüber festes Widerlager bis in die Böschung (keine Erde unterm Bogen)
            const wetA = q === 1 && low < G - 1.5, wetB = q === sup.length - 1 && low < G - 1.5;
            if (wetA) while (aa < bb - 8 && bAt(aa) > WATER_Y + 0.2) aa++;
            if (wetB) while (bb > aa + 8 && bAt(bb) > WATER_Y + 0.2) bb--;
            const Lh = Math.max(1, (bb - aa) * STEP / 2), mid = (aa + bb) / 2;
            const crown0 = Math.min(R.y[a], R.y[b]) - st.thick;
            const spring = low < G - 1.5 ? Math.max(WATER_Y + 0.5, low) : low + Math.max(1.2, (crown0 - low) * 0.3);
            // sauberer Kreisbogen: Halbkreis (Stich = halbe Weite), bei wenig Höhe flacher Segmentbogen; darunter senkrechte Pfeiler
            let cTop = 1e9; for (let k = aa; k <= bb; k++) cTop = Math.min(cTop, R.y[k] - st.thick - 0.7);
            const rise = Math.min(Lh, cTop - spring), rad = rise > 0.1 ? (Lh * Lh + rise * rise) / (2 * rise) : 1, cy = cTop - rad, sl = cTop - rise;
            for (let k = a; k <= b; k++) {
              const crown = R.y[k] - st.thick, d = Math.abs(k - mid) * STEP;
              let un = crown - spring < 2 ? this.base[this.c(R.x[k], R.z[k])] : d >= Lh ? sl : cy + Math.sqrt(Math.max(0, rad * rad - d * d));
              if ((wetA && k < aa) || (wetB && k > bb)) un = Math.min(crown, bAt(k) - 0.5);                              // Widerlager
              // über Straßen und tieferen Brücken genug Durchfahrtshöhe lassen
              for (let off = -W; off <= W; off += 1) {
                const c = this.c(R.x[k] - R.tz[k] * off, R.z[k] + R.tx[k] * off);
                if (this.foot[c] && this.gcnt[c]) un = Math.max(un, Math.min(crown, this.gy[c] + 4.7));
                if (this.dyLoId[c] && this.dyLoId[c] !== own && this.dyLo[c] < R.y[k] - 3) un = Math.max(un, Math.min(crown, this.dyLo[c] + 5.2));
              }
              R.under[k] = Math.min(crown, un);
            }
          }
        }
        i = j + 1;
      }
    }
  }
  // Bahn: über Wasser (Fluss, Seitenarm samt Böschung) Fachwerk-Felder bis ~42 m zwischen gemauerten Pfeilern,
  // sonst Beton-Hohlkasten mit Rundpfeilern in gleichmäßigem Abstand (~sp). R.spans: [k Anfang, k Ende] je Fachwerk-Feld.
  railSupports(R, i, j, W) {
    const bAt = (k) => this.base[this.c(R.x[k], R.z[k])], spn = R.style.sp;
    if (!R.tr) { R.tr = new Uint8Array(R.n); R.spans = []; }
    const runs = [];
    for (let k = i; k <= j; k++) if (bAt(k) < G - 1.5) { const r = runs[runs.length - 1]; if (r && k - r[1] < 24) r[1] = k; else runs.push([k, k]); }
    const fix = [i];
    for (const [a0, b0] of runs) {
      let a = a0, b = b0;
      while (a < b && this.pierBlocked(R, a, W, 3)) a++;
      while (b > a && this.pierBlocked(R, b, W, 3)) b--;
      if ((b - a) * STEP < 12) continue;
      const ns = Math.max(1, Math.ceil((b - a) * STEP / 42)), ks = [];
      for (let q = 0; q <= ns; q++) ks.push(Math.round(a + (b - a) * q / ns));
      for (let q = 0; q < ns; q++) { R.spans.push([ks[q], ks[q + 1]]); for (let k = ks[q]; k <= ks[q + 1]; k++) R.tr[k] = 1; }
      for (const k of ks) this.piers.push({ R, k, w: 3, mason: true });
      fix.push(a, b);
    }
    fix.push(j);
    for (let q = 0; q + 1 < fix.length; q += 2) {
      // möglichst gleichmäßig (~sp); liegt der Wunschpunkt auf einer Straße, den nächsten freien Punkt davor oder dahinter nehmen
      const p0 = fix[q], p1 = fix[q + 1], st = Math.round(spn / STEP), ok = (k) => !this.pierBlocked(R, k, 1.4, 2.4);
      let cur = p0;
      while (p1 - cur > st * 1.25) {
        const left = p1 - cur, want = cur + Math.round(left / Math.max(1, Math.round(left / st)));
        let kk = -1;
        for (let d = 0; d < left && kk < 0; d += 2) { if (want - d > cur + 12 && ok(want - d)) kk = want - d; else if (want + d < p1 - 12 && ok(want + d)) kk = want + d; }
        if (kk < 0) break;
        this.piers.push({ R, k: kk, w: 2.2 }); cur = kk;
      }
    }
  }
  // Mittelstreifen nur abseits von Einmündungen und in Stücken ab 6 m (sonst bleibt zwischen zwei Einmündungen ein Grasfleck auf der Kreuzung)
  medianOk(R, i) {
    const m = R.cls.median, ok = (k) => k >= 0 && k < R.n && (R.type[k] === -1 || [0, -m - 1, m + 1].every((o) => { const c = this.c(R.x[k] - R.tz[k] * o, R.z[k] + R.tx[k] * o); return (R.type[k] === 1 ? this.dcnt[c] : this.gcnt[c]) < 2; }));
    if (!ok(i)) return false;
    const min = 6 / STEP; let n = 1;
    for (let k = i - 1; n < min && ok(k); k--) n++;
    for (let k = i + 1; n < min && ok(k); k++) n++;
    return n >= min;
  }
  // Portalpfeiler (Julius, 2026-12-25): läuft eine Straße schräg unter dem Highway, stehen die Stützen links und rechts
  // neben Fahrbahn und Gehweg, der Querträger spannt darüber. Liefert die beiden Stützen (quer zum Highway) oder null.
  portalCols(R, k) {
    const free = (o) => {
      for (let a = -2; a <= 2; a += 0.5) for (let b = -2; b <= 2; b += 0.5) {
        const c = this.c(R.x[k] + R.tx[k] * a - R.tz[k] * (o + b), R.z[k] + R.tz[k] * a + R.tx[k] * (o + b));
        if (this.foot[c] || this.gcnt[c] || this.wat[c] || (this.dyLoId[c] && this.dyLoId[c] !== R.idx + 1 && this.dyLo[c] < R.y[k] - 1)) return false;
      }
      return true;
    };
    const out = [];
    const o0 = R.half - 3.5;
    for (const s of [-1, 1]) {   // nächster freier Platz zur üblichen Stelle: nach außen bis 24 m, nach innen bis 1,5 m vor die Mitte
      let best = null;
      for (let d = 0; best == null && o0 + d <= 24; d += 0.5) { if (free(s * (o0 + d))) best = s * (o0 + d); else if (o0 - d >= 1.5 && free(s * (o0 - d))) best = s * (o0 - d); }
      if (best == null) return null;
      out.push(best);
    }
    const w = out[1] - out[0]; return w >= 8 && w <= 38 ? out : null;
  }
  pierBlocked(R, k, W, w) {
    const own = R.idx + 1, h = Math.ceil(w / 2 / STEP) + 2;
    for (let al = -h; al <= h; al += 1) for (let off = -W - 0.5; off <= W + 0.5; off += 0.5) {
      const i = Math.max(0, Math.min(R.n - 1, k + al));
      const c = this.c(R.x[i] - R.tz[i] * off, R.z[i] + R.tx[i] * off);
      if (this.foot[c] && this.gid[c] !== own) return true;
      // eigene Fahrbahn tief darunter (Kleeblatt-Schleife unterquert sich selbst): kein Pfeiler in die untere Spur
      if (this.gcnt[c] && this.gid[c] === own && this.gy[c] < R.y[k] - 2.5) return true;
      if (this.dyLoId[c] && this.dyLoId[c] !== own && this.dyLo[c] < R.y[k] - 1) return true;
    }
    return false;
  }
  girders(R) {
    const g = Math.max(2, Math.round(2 * R.half / 3.2)), a = -R.half + 1.2, b = R.half - 1.2;
    return Array.from({ length: g }, (_, q) => a + (b - a) * q / (g - 1));
  }

  // ---------- Laternen: an Straßen mit Gehweg, nicht an Highway, Rampen, Landstraßen ----------
  lampSpots() {
    this.lamps = [];
    const use = { boulevard: 22, avenue: 24, street: 26, lane: 26, promenade: 24 };
    for (const R of this.roads) {
      const sp = use[R.spec.cls]; if (!sp) continue;
      const own = R.idx + 1, both = R.spec.cls === 'boulevard' || R.spec.cls === 'avenue';
      let side = 1;
      for (let s = 9; s < R.s[R.n - 1] - 9; s += both ? sp : sp / 2) {
        let i = Math.min(R.n - 1, Math.round(s / STEP)); while (i < R.n - 1 && R.s[i] < s) i++;
        side = -side;
        if (R.type[i] === -1) continue;
        for (const sg of both ? [-1, 1] : [side]) {
          const off = sg * (R.half + 0.7), x = R.x[i] - R.tz[i] * off, z = R.z[i] + R.tx[i] * off;
          if (!this.lampFree(x, z, own, R.type[i], R.y[i])) continue;
          this.lamps.push({ x, z, y: R.y[i] + 0.15, rot: Math.atan2(R.tz[i] * sg, -R.tx[i] * sg) });
        }
      }
      // Strandpromenade: Palmenreihe auf dem breiten Gehweg der Meerseite, 2 m vor der Außenkante
      if (R.spec.cls === 'promenade') {
        const sg = R.tz[R.n >> 1] > 0 ? 1 : -1;   // Seite mit kleinerem x = Meer (Küste im Westen)
        for (let s = 6, q = 0; s < R.s[R.n - 1] - 6; s += 11, q++) {
          let i = Math.min(R.n - 1, Math.round(s / STEP)); while (i < R.n - 1 && R.s[i] < s) i++;
          if (R.type[i] === -1) continue;
          const off = sg * (R.half + R.walk - 2), x = R.x[i] - R.tz[i] * off, z = R.z[i] + R.tx[i] * off;
          if (!this.lampFree(x, z, own, R.type[i], R.y[i])) continue;
          this.lamps.push({ x, z, y: R.y[i] + 0.15, rot: hash3(q, 11, 7) * 6.283, k: 1 + (q % 2) });
        }
      }
    }
    this.lamps.push({ x: L.BANKHAUS.tree[0], z: L.BANKHAUS.tree[1], y: BANKHAUS_TREE_Y, rot: 0.7, k: 3 });   // Baum am Bankhaus
  }
  lampFree(x, z, own, t, y) {
    for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) {
      if (dx * dx + dz * dz > 64) continue;
      const c = this.c(x + dx, z + dz);
      if (t === 0 && this.gcnt[c] && (this.gid[c] !== own || this.gcnt[c] > 1)) return false;   // Einmündung/Kreuzung
      if (t === 1 && this.dcnt[c] > 1) return false;
      if (dx * dx + dz * dz <= 4 && this.dyLoId[c] && this.dyLoId[c] !== own && this.dyLo[c] > y) return false;   // unter einer Brücke
    }
    return t === 1 || this.foot[this.c(x, z)] === 1;
  }

  // ---------- Kachel-Zuordnung ----------
  buckets() {
    this.sb = new Map(); this.pb = new Map(); this.vb = new Map(); this.rb = new Map(); this.gb = new Map(); this.lb = new Map(); this.hb = new Map();
    const put = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(v); };
    const reg = (m, x0, z0, x1, z1, v) => {
      for (let j = Math.max(0, Math.floor((z0 - 1) / CH)); j <= Math.min(NC - 1, Math.floor((z1 + 1) / CH)); j++)
        for (let i = Math.max(0, Math.floor((x0 - 1) / CH)); i <= Math.min(NC - 1, Math.floor((x1 + 1) / CH)); i++) put(m, i + NC * j, v);
    };
    const one = (m, x, z, v) => { const ci = Math.floor(x / CH), cj = Math.floor(z / CH); if (ci >= 0 && cj >= 0 && ci < NC && cj < NC) put(m, ci + NC * cj, v); };
    for (const R of this.roads) {
      const reach = R.half + R.walk + 3, sr = R.half + R.walk + RF + 1.5;
      for (let i = 0; i < R.n; i++) {
        if (R.type[i] === -1) reg(this.sb, R.x[i] - reach, R.z[i] - reach, R.x[i] + reach, R.z[i] + reach, i * 4096 + R.idx);
        if (i % 2 === 0 && (i < R.n - 1 || R.closed)) one(this.rb, R.x[i], R.z[i], i * 4096 + R.idx);
        if (i % 2 === 0 && (R.type[i] !== 0 || (R.rw && (R.rw[i] || R.rw[Math.min(R.n - 1, i + 2)]))) && (i < R.n - 1 || R.closed)) { const r = R.half + R.walk + 5; reg(this.vb, R.x[i] - r, R.z[i] - r, R.x[i] + r, R.z[i] + r, i * 4096 + R.idx); }
        // Flächenraster: Bodenstücke à SEG Abtastpunkte
        if (!R.cls.rail && i % SEG === 0 && (R.type[i] === 0 || R.flat[i]) && (i < R.n - 1 || R.closed)) {
          const j = R.closed ? (i + SEG) % R.n : Math.min(R.n - 1, i + SEG);
          reg(this.gb, Math.min(R.x[i], R.x[j]) - sr, Math.min(R.z[i], R.z[j]) - sr, Math.max(R.x[i], R.x[j]) + sr, Math.max(R.z[i], R.z[j]) + sr, i * 4096 + R.idx);
        }
      }
    }
    for (const p of this.piers) one(this.pb, p.R.x[p.k], p.R.z[p.k], p);
    for (const l of this.lamps) one(this.lb, l.x, l.z, l);
    for (const h of this.hafen) reg(this.hb, h.bb[0] + 1, h.bb[1] + 1, h.bb[2] - 1, h.bb[3] - 1, h);
  }

  // ---------- Prüfung: Durchfahrtshöhe unter Brücken (über Straßen und über tieferen Brücken) ----------
  check() {
    this.warnings = [];
    const seen = new Set();
    const warn = (R, other, cl, i) => {
      const key = R.spec.id + '/' + other.spec.id;
      if (!seen.has(key)) { seen.add(key); this.warnings.push(`${R.spec.name || R.spec.id} über ${other.spec.name || other.spec.id}: ${cl.toFixed(1)} m bei ${R.x[i] | 0},${R.z[i] | 0}`); }
    };
    for (const R of this.roads) for (let i = 0; i < R.n; i += 4) {
      const c = this.c(R.x[i], R.z[i]);
      // Bodenstraße quer über einem offenen Tunnel-Einschnitt
      if (R.type[i] === -1 && this.base[c] - Math.floor(R.y[i] + 1e-3) < 6 && this.gcnt[c] && this.gid[c] !== R.idx + 1) { const o = this.roads[this.gid[c] - 1], key = o.spec.id + "/" + R.spec.id; if (!seen.has(key)) { seen.add(key); this.warnings.push(`${o.spec.name || o.spec.id} quer über offenen Einschnitt ${R.spec.name}: ${(this.base[c] - R.y[i]).toFixed(1)} m tief bei ${R.x[i] | 0},${R.z[i] | 0}`); } }
      if (R.type[i] !== 1) continue;
      if (this.gcnt[c] && this.gid[c] !== R.idx + 1) {
        const cl = R.under[i] - this.gy[c], other = this.roads[this.gid[c] - 1];
        if (cl < 4.2 && R.y[i] - this.gy[c] > 2.5) warn(R, other, cl, i);
      }
      const lo = this.dyLo[c], id = this.dyLoId[c];
      if (id && id !== R.idx + 1 && R.y[i] - lo > 1.5) {
        const other = this.roads[id - 1], cl = R.under[i] - lo;
        if (cl < (other.cls.rail ? 5 : 4.2)) warn(R, other, cl, i);
      }
    }
  }

  // ---------- eine Kachel bauen ----------
  // chunkData läuft auch im Worker (nur Zahlenfelder), chunkGroup macht daraus Three-Objekte
  chunkData(ci, cj, V = VX) {
    const buf = new Buf(), sbuf = new Buf(), mbuf = new Buf(), wbuf = new Buf(), nbuf = new Buf(), lbuf = new Buf(), tbuf = new Buf(), gbuf = new Buf();
    const F = this.fields(ci, cj), F1 = this.fields(ci, cj, 1);
    const T = this.terrainGrid(ci, cj, F);
    const C = new Cols(ci * CH - 1 / V, cj * CH - 1 / V, CH * V + 2, V);
    T.strip = this.stripGrid(ci, cj, F, T);
    this.terrainVox(C, wbuf, ci, cj, T, F);
    this.structures(C, ci, cj);
    bankhausVox(C);
    fuzoVox(C);                                        // Fußgängerzone: Möbel, Brunnen, Markt
    if (this.tw) towerVox(C, this.tw.get(ci + NC * cj));
    C.mesh(buf, nbuf, lbuf, tbuf, gbuf);
    if (F) this.surface(sbuf, ci, cj, F, T);
    if (T.strip) this.strip(sbuf, ci, cj, F, T.strip);
    if (F1) this.surface(sbuf, ci, cj, F1, T);
    this.ribbons(buf, ci, cj, mbuf);
    const lamps = (this.lb.get(ci + NC * cj) || []).map((l) => ({ x: l.x, y: l.y, z: l.z, rot: l.rot, k: l.k || 0 }));
    return { ci, cj, V, b: [buf.data(), sbuf.data(), mbuf.data(), wbuf.data(), nbuf.data(), lbuf.data(), tbuf.data(), gbuf.data()], lamps, tl: C.tl || [] };
  }
  // deko = false (Stadt): Laternen, Bäume und Tunnellichter zeichnet DekoFeld für alle Kacheln zusammen
  chunkGroup(d, deko = true) {
    const g = new THREE.Group();
    // Straßenflächen und Markierungen mit Tiefenversatz: liegen sie fast auf Höhe des Rasens, gewinnen trotzdem sie
    const RMt = roadMats(), mats = [MATERIALS.solid, RMt.surf, RMt.mark, MATERIALS.water, neonMat(), winMat(), tunMat(), glasMat()];
    d.b.forEach((b, q) => {
      if (!b) return;
      const m = new THREE.Mesh(geoFrom(b), mats[q]); m.receiveShadow = true; m.castShadow = q === 0 || q === 4 || q === 5; g.add(m);
    });
    if (deko) dekoGruppe(g, dekoFelder(d)); else g.userData.deko = { lamps: d.lamps, tl: d.tl };
    return g;
  }
  // Kopie einer Stadt-Kachel (Garage) mit eigenen Laternen und Bäumen
  kopie(g) { const c = g.clone(); if (g.userData.deko) dekoGruppe(c, dekoFelder(g.userData.deko)); return c; }
  buildChunk(ci, cj, V = VX) { return this.chunkGroup(this.chunkData(ci, cj, V)); }

  // ---------- Gelände fein (Höhen in 1/24 m) ----------
  // Jede 1-m-Zelle hat eigene Eckhöhen: gemittelt mit den Nachbarzellen, die höchstens 2,5 m abweichen
  // (sanfte Hänge ohne Stufen); bei größerem Sprung (Kaimauer, Galerie-Kante) bleibt eine senkrechte Wand.
  // Unter Fahrbahn und Gehweg liegt das Gelände knapp unter der Fläche (nicht unter bündigen Brücken). Tunnel-Einschnitte sind Löcher.
  terrainGrid(ci, cj, F) {
    const cx = ci * CH, cz = cj * CH, P = CH + 2, x0 = cx - 1, z0 = cz - 1, GW = CH + 3;
    const h = new Float32Array(P * P * 4), hole = new Uint8Array(P * P), keep = new Uint8Array(P * P), ceil = new Float32Array(P * P).fill(-1e9), floor = new Float32Array(P * P).fill(1e9);
    const th = (x, z) => this.th[Math.max(0, Math.min(N - 1, x)) + N * Math.max(0, Math.min(N - 1, z))];
    const Q24 = (v) => Math.round(v * 24) / 24;
    // Tunnel: offene Einschnitte als Loch, überdeckte Stellen mit Deckenhöhe (Wände darunter enden dort)
    for (const v of this.sb.get(ci + NC * cj) || []) {
      const R = this.roads[v % 4096], i = (v / 4096) | 0;
      if (R.type[i] !== -1) continue;
      const fl = Math.floor(R.y[i] + 1e-3), covered = this.base[this.c(R.x[i], R.z[i])] - fl >= 6, Wt = !covered && R.spec.tunnel ? R.half + R.walk : R.half + 1.5;   // offener Einschnitt einer Tunnelstraße: Gehweg in voller Breite
      // über überdeckten Stücken bleibt das Gelände bis 3 m neben die Wand stehen (das Straßenraster darf es nicht absenken)
      if (covered) for (let off = -(Wt + 3); off <= Wt + 3; off += 0.5) {
        const x = Math.floor(R.x[i] - R.tz[i] * off) - x0, z = Math.floor(R.z[i] + R.tx[i] * off) - z0;
        if (x >= 0 && z >= 0 && x < P && z < P) keep[x + P * z] = 1;
      }
      for (let off = -(Wt + 1); off <= Wt + 1; off += 0.5) {
        const x = Math.floor(R.x[i] - R.tz[i] * off) - x0, z = Math.floor(R.z[i] + R.tx[i] * off) - z0;
        if (x < 0 || z < 0 || x >= P || z >= P) continue;
        if (covered) { ceil[x + P * z] = Math.max(ceil[x + P * z], R.y[i] + 5); floor[x + P * z] = Math.min(floor[x + P * z], R.y[i]); } else hole[x + P * z] = 1;
      }
    }
    for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) {
      const wx = x0 + x, wz = z0 + z, me = th(wx, wz);
      for (let k = 0; k < 4; k++) {
        const dx = k === 1 || k === 2 ? 1 : 0, dz = k >= 2 ? 1 : 0, X = wx + dx, Z = wz + dz;
        let s = 0, n = 0;
        const rm = this.rwc[this.c(wx, wz)];
        for (const [ax, az] of [[X - 1, Z - 1], [X, Z - 1], [X - 1, Z], [X, Z]]) { const t = th(ax, az); if (Math.abs(t - me) <= 2.5 && !(Math.abs(t - me) > 0.3 && this.rwc[this.c(ax, az)] !== rm)) { s += t; n++; } }
        let v = Q24(s / n);
        if (F) {
          const gk = (X - x0) + GW * (Z - z0), w = F.Wf[gk], hh = F.Hh[gk];
          if (!isNaN(hh) && w <= 0.3 && !F.Bf[gk] && !(keep[x + P * z] && hh < v - 1)) v = w <= 0 ? Math.floor((hh - 0.04) * 24) / 24 : Math.min(v, Math.floor((hh - 0.04) * 24) / 24);
        }
        // unter der Galerie-/Tunneldecke (offene Seite): Boden auf Fahrbahnhöhe statt Böschung
        if (ceil[x + P * z] > -1e8 && me < ceil[x + P * z] - 0.5) v = Math.floor((floor[x + P * z] - 0.05) * 24) / 24;
        h[(x + P * z) * 4 + k] = v;
      }
    }
    // Höhe an einem Punkt (bilinear in seiner Zelle)
    const at = (px, pz) => {
      const x = Math.floor(px) - x0, z = Math.floor(pz) - z0;
      if (x < 0 || z < 0 || x >= P || z >= P) return -1;
      const o = (x + P * z) * 4, u = px - Math.floor(px), w = pz - Math.floor(pz);
      return (h[o] * (1 - u) + h[o + 1] * u) * (1 - w) + (h[o + 3] * (1 - u) + h[o + 2] * u) * w;
    };
    return { h, hole, keep, ceil, P, x0, z0, at };
  }
  // Breiter Gehweg (Julius, 2026-12-23): der Streifen zwischen Gehwegkante und eingerückten Häusern (haeuser.js pv.wide) ist
  // dieselbe glatte Fläche wie der Gehweg. Höhe je 1-m-Punkt: an der Gehwegkante Straßenhöhe, 1,5 m weiter Geländehöhe.
  stripGrid(ci, cj, F, T) {
    const wd = this.pave && this.pave.wide; if (!wd) return null;
    const GW = CH + 3, x0 = ci * CH - 1, z0 = cj * CH - 1;
    let any = false;
    for (let z = Math.max(0, z0); z < Math.min(N, z0 + GW) && !any; z++) for (let x = Math.max(0, x0); x < Math.min(N, x0 + GW); x++) if (wd[x + N * z]) { any = true; break; }
    if (!any) return null;
    const Y = new Float32Array(GW * GW);
    for (let j = 0; j < GW; j++) for (let i = 0; i < GW; i++) {
      const k = i + GW * j, px = x0 + i, pz = z0 + j, t = this.yardH(px, pz, T.at(Math.min(px, x0 + T.P - 0.001), Math.min(pz, z0 + T.P - 0.001)));
      let y = t;
      if (F && !isNaN(F.Hh[k]) && Math.abs(F.Hh[k] - t) < 1.2) y += (F.Hh[k] - t) * (1 - Math.max(0, Math.min(1, F.Wf[k] / 1.5)));
      Y[k] = y + 0.15;
    }
    return Y;
  }
  strip(buf, ci, cj, F, Y) {
    const wd = this.pave.wide, GW = CH + 3, x0 = ci * CH - 1, z0 = cj * CH - 1, UP = [0, 1, 0];
    for (let gz = 1; gz <= CH; gz++) for (let gx = 1; gx <= CH; gx++) {
      const X = x0 + gx, Z = z0 + gz; if (X < 0 || Z < 0 || X >= N || Z >= N || !wd[X + N * Z] || !isNaN(this.pave.full[X + N * Z]) || this.pave.part.has(X + N * Z)) continue;
      const k = gx + GW * gz, w = (q) => (F ? Math.min(F.Wf[q], 9) : 9);
      let P = [[X, Z, w(k), Y[k]], [X + 1, Z, w(k + 1), Y[k + 1]], [X + 1, Z + 1, w(k + 1 + GW), Y[k + 1 + GW]], [X, Z + 1, w(k + GW), Y[k + GW]]];
      if (P.every((p) => p[2] <= 0)) continue;
      if (P.some((p) => p[2] < 0)) P = clipF(P, 2, -1).out;   // bis genau an die Gehwegkante
      if (P.length >= 3) buf.poly(P.map((p) => [p[0], p[3], p[1]]), UP, B.SIDEWALK);
    }
  }
  // Gelände als 24er-Voxelsäulen; Wasser als Fläche
  // Rand zur Straße je Voxelsäule aus dem Feld (nicht nur an den 1-m-Ecken): unter Gehweg/Fahrbahn bleibt das
  // Gelände darunter, daneben knapp unter der Bordsteinoberkante. So ist die Kante so glatt wie die Straßenfläche.
  terrainVox(C, wbuf, ci, cj, T, F) {
    const { n, V } = C, UPn = [0, 1, 0], GW = CH + 3;
    const fz = L.FUZO.some(([a, b, c, d]) => a - 4 < (ci + 1) * CH && c + 4 > ci * CH && b - 4 < (cj + 1) * CH && d + 4 > cj * CH);
    const cp = PLATZ[0] < (ci + 1) * CH && PLATZ[2] > ci * CH && PLATZ[1] < (cj + 1) * CH && PLATZ[3] > cj * CH;
    const edgeCap = (px, pz) => {
      if (!F) return 1e9;
      const fx = px - T.x0, fz = pz - T.z0, gx = Math.floor(fx), gz = Math.floor(fz);
      if (gx < 0 || gz < 0 || gx >= GW - 1 || gz >= GW - 1) return 1e9;
      const kp = gx < T.P && gz < T.P && T.keep[gx + T.P * gz];   // über der Tunneldecke bleibt das Gelände
      const u = fx - gx, w = fz - gz, k = gx + GW * gz, K = [k, k + 1, k + 1 + GW, k + GW], wt = [(1 - u) * (1 - w), u * (1 - w), u * w, (1 - u) * w];
      let wf = 0, hs = 0, hw = 0;
      for (let q = 0; q < 4; q++) {
        const a = F.Wf[K[q]]; if (a > 1e8) return 1e9;
        wf += a * wt[q];
        const h = F.Hh[K[q]]; if (!isNaN(h)) { hs += h * wt[q]; hw += wt[q]; }
      }
      if (!hw || wf > 2) return 1e9;
      const hh = hs / hw;
      if (kp && hh < T.at(px, pz) - 1) return 1e9;   // Tunnel tief darunter: Gelände bleibt
      return wf <= 0 ? hh - 0.06 : hh + 0.1 + wf * 0.4;
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const px = C.x0 + (i + 0.5) / V, pz = C.z0 + (j + 0.5) / V;
      if (px < 0 || pz < 0 || px >= N || pz >= N) continue;
      const c = Math.floor(px) + N * Math.floor(pz), k = i + n * j;
      const edge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
      const lift = this.walk && this.walk[c] ? 0.12 : 0;   // Häuserblock: Boden auf Gehweghöhe
      const ay = this.paveAt(c, px, pz);                   // Asphalt der Gewerbehöfe/Gassen (haeuser.js pave): eben auf Hofhöhe
      C.top[k] = Math.max(1, Math.min(Math.round((isNaN(ay) ? this.yardH(px, pz, T.at(px, pz)) + lift : ay) * V), Math.floor(edgeCap(px, pz) * V)) - (edge ? Math.round(0.5 * V) : 0));
      if (T.strip && this.pave.wide[c] && isNaN(ay) && !this.pave.part.has(c)) {   // unter dem breiten Gehweg: Gelände knapp darunter
        const fx = px - T.x0, fz = pz - T.z0, gx = Math.floor(fx), gz = Math.floor(fz), u = fx - gx, w = fz - gz, q = gx + GW * gz, S = T.strip;
        C.top[k] = Math.max(1, Math.min(C.top[k], Math.floor(((S[q] * (1 - u) + S[q + 1] * u) * (1 - w) + (S[q + GW] * (1 - u) + S[q + GW + 1] * u) * w - 0.04) * V)));
      }
      C.surf[k] = this.quay[c] ? B.QUAY : isNaN(ay) ? this.surf[c] : this.paveLine(c, px, pz) ? B.LINE_W : B.ASPHALT;
      if (fz && lift) { const q = fuzoAt(px, pz); if (q >= 0) C.surf[k] = fuzoBelag(q, px, pz); }   // Pflaster der Fußgängerzone
      if (cp && lift) { const m = platzBelag(px, pz); if (m >= 0) C.surf[k] = m; }   // Café-Platz (cafeplatz.js)
    }
    const cx = ci * CH, cz = cj * CH;
    for (let z = cz; z < cz + CH; z++) for (let x = cx; x < cx + CH; x++) {
      const o = ((x - T.x0) + T.P * (z - T.z0)) * 4, h = T.h;
      if (this.wat[x + N * z] || Math.min(h[o], h[o + 1], h[o + 2], h[o + 3]) < WATER_Y - 0.02) wbuf.quad([[x, WATER_Y, z], [x + 1, WATER_Y, z], [x + 1, WATER_Y, z + 1], [x, WATER_Y, z + 1]], UPn, B.WATER);
    }
  }

  // ---------- Straßenflächen (Boden): Raster mit runden Ecken ----------
  // Je Straße ein Abstandsfeld (Abstand zur Fahrbahnkante); Fahrbahnen werden mit Radius RF rund vereinigt,
  // Gehwege mit RW. Gitter 1 m, Ränder per Clipping auf das Feld (glatte Kurven), Höhe von der nächsten Straße.
  fields(ci, cj, layer = 0) {
    const x0 = ci * CH - 1, z0 = cj * CH - 1, GW = CH + 3;
    const segs = this.gb.get(ci + NC * cj); if (!segs) return null;
    const NG = GW * GW;
    const Ur = new Int16Array(NG).fill(-1);   // Straße, die U hier bestimmt (Knick-Partner werden hart verbunden)
    const U = new Float32Array(NG).fill(1e9), Wf = new Float32Array(NG).fill(1e9), Fb = new Float32Array(NG).fill(1e9), Hh = new Float32Array(NG).fill(NaN);
    const fi = new Float32Array(NG), hi = new Float32Array(NG), fb = new Uint8Array(NG), Bf = new Uint8Array(NG), fw = new Float32Array(NG);
    const Hs = new Float32Array(NG), Hw = new Float32Array(NG), LV = 1.5;   // LV: ab diesem Höhenunterschied getrennte Ebenen (Kreuzungen über-/untereinander sind ≥ 4 m)
    const byRoad = new Map();
    // Ebene 0: Boden, Brücken, offene Einschnitte; Ebene 1: überdeckte Tunnelstücke. Jeder Rasterpunkt gehört zur Ebene
    // des nächsten Stücks seiner Straße (so ist die Naht am Portal auch in Kurven eine saubere Linie).
    for (const v of segs) { const R = this.roads[v % 4096]; let a = byRoad.get(R); if (!a) byRoad.set(R, (a = [])); a.push((v / 4096) | 0); }
    for (const [R, list] of byRoad) if (!list.some((i) => R.cov[i] === layer)) byRoad.delete(R);
    if (!byRoad.size) return null;
    const fl = new Uint8Array(NG), Own = new Uint8Array(NG);
    const fc = new Uint8Array(NG), Cap = new Uint8Array(NG);   // runde Kappe an einem Knick-Stoß: dort hart vereinigen (sonst beult die Rundung aus)
    // zweite Höhe je Punkt: nächste Straße, die > 0,5 m höher/tiefer liegt (für Zellen, in denen sich Ebenen treffen)
    const F2 = new Float32Array(NG).fill(1e9), W2 = new Float32Array(NG).fill(1e9), H2 = new Float32Array(NG).fill(NaN), Wa = new Float32Array(NG);
    for (const [R, list] of byRoad) {
      fi.fill(1e9); fc.fill(0);
      const reach = R.half + R.walk + RF + 1.5, n = R.n, open = !R.closed;
      // Richtung an den Enden aus den letzten Abtastpunkten (tx/tz kann am Ende 0 sein)
      const sx = R.x[0], sz = R.z[0], stx = R.x[Math.min(n - 1, 2)] - sx, stz = R.z[Math.min(n - 1, 2)] - sz;
      const ex = R.x[n - 1], ez = R.z[n - 1], etx = ex - R.x[Math.max(0, n - 3)], etz = ez - R.z[Math.max(0, n - 3)];
      const nE = Math.ceil((2 * reach) / (Math.hypot(R.x[Math.min(n - 1, 1)] - sx, R.z[Math.min(n - 1, 1)] - sz) || 0.5)) + SEG;   // Abtastpunkte nahe den Enden
      for (const i of list) {
        const j = R.closed ? (i + SEG) % n : Math.min(n - 1, i + SEG);
        if (j === i) continue;
        const ax = R.x[i], az = R.z[i], dx = R.x[j] - ax, dz = R.z[j] - az, L2 = dx * dx + dz * dz || 1e-9;
        const prev = R.closed ? (i - 1 + n) % n : i - 1;
        const solid = (q) => R.type[q] !== 0 && !R.flat[q], br = R.flat[i] || R.flat[j];
        // flach enden, wo Brücke/Tunnel anschließt, und an offenen Straßenenden: eine runde Kappe in der Mitte der
        // Querstraße würde über die Eckenrundung die gegenüberliegende Kante ausbeulen
        const cutA = prev < 0 ? !R.closed && !R.jA : solid(prev), cutB = solid(j) || (!R.closed && j === n - 1 && !R.jB);
        const gx0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - reach - x0)), gx1 = Math.min(GW - 1, Math.ceil(Math.max(ax, ax + dx) + reach - x0));
        const gz0 = Math.max(0, Math.floor(Math.min(az, az + dz) - reach - z0)), gz1 = Math.min(GW - 1, Math.ceil(Math.max(az, az + dz) + reach - z0));
        for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) {
          const px = x0 + gx - ax, pz = z0 + gz - az;
          let t = (px * dx + pz * dz) / L2;
          const cap = (t <= 1e-6 && prev < 0 && R.jA) || (t >= 1 - 1e-6 && j === n - 1 && !R.closed && R.jB) ? 1 : 0;   // auch genau auf dem Stoßpunkt
          if (t < 0) { if (cutA) continue; t = 0; } else if (t > 1) { if (cutB) continue; t = 1; }
          // nichts hinter den Straßenenden – nur für Stücke nahe am Ende prüfen: eine Straße, die in einer Kurve zurückläuft
          // (Küstenstraße endet nach Osten), lag sonst auf langer Strecke „hinter“ ihrem eigenen Ende und verlor die Fläche
          if (open && ((!R.jA && i < nE && ((x0 + gx - sx) * stx + (z0 + gz - sz) * stz) < 0) || (!R.jB && j > n - 1 - nE && ((x0 + gx - ex) * etx + (z0 + gz - ez) * etz) > 0))) continue;
          const d = Math.hypot(px - dx * t, pz - dz * t) - R.half, k = gx + GW * gz;
          if (d < fi[k]) { const q = Math.round(i + (j - i) * t); fi[k] = d; hi[k] = R.y[i] + (R.y[j] - R.y[i]) * t; fb[k] = br && R.flat[q] && R.type[q] === 1 ? 1 : 0; fw[k] = R.type[q] === -1 && (R.cov[q] || !R.spec.tunnel) ? 1.5 : R.walk; fl[k] = R.cov[i]; fc[k] = cap; }
        }
      }
      // eine Rasterzelle Überlappung an der Naht, damit zwischen den Ebenen kein Spalt bleibt
      const mine = (k) => fi[k] < 1e8 && fl[k] === layer;
      for (let k = 0; k < NG; k++) {
        const f = fi[k]; if (f > 1e8) continue;
        if (fl[k] !== layer) { const gx = k % GW; if (!((gx > 0 && mine(k - 1)) || (gx < GW - 1 && mine(k + 1)) || (k >= GW && mine(k - GW)) || (k < NG - GW && mine(k + GW)) ||
          (gx > 0 && k >= GW && mine(k - GW - 1)) || (gx < GW - 1 && k >= GW && mine(k - GW + 1)) || (gx > 0 && k < NG - GW && mine(k + GW - 1)) || (gx < GW - 1 && k < NG - GW && mine(k + GW + 1)))) {
          // gehört zur anderen Ebene: nur als zweite Höhe merken (falls sich hier eine Straße darüber kreuzt)
          if (f < F2[k] && (isNaN(Hh[k]) || Math.abs(Hh[k] - hi[k]) > LV)) { F2[k] = f; H2[k] = hi[k]; W2[k] = f - fw[k]; }
          continue;
        } } else Own[k] = 1;
        // nur Straßen auf gleicher Höhe rund verbinden; sonst bleiben sie getrennt
        // Knick-Partner (zwei Straßen, die nur aneinander anschließen) sind eine Straße: Innenecke ohne Rundung (sonst Stufe in der Bordkante)
        const mate = Ur[k] >= 0 && R.jm && R.jm.includes(Ur[k]);
        const same = isNaN(Hh[k]) || Math.abs(hi[k] - Hh[k]) < LV, soft = same && !fc[k] && !Cap[k] && !mate;
        if (f < U[k]) Ur[k] = R.idx;
        U[k] = soft ? ru(U[k], f, RF) : Math.min(U[k], f);
        Wf[k] = Math.min(U[k], soft ? ru(Wf[k], f - fw[k], RW) : Math.min(Wf[k], f - fw[k]));
        if (fc[k]) Cap[k] = 1;   // im Tunnel 1,5 m Gehweg bis zur Wand
        if (f < Fb[k]) {
          if (!isNaN(Hh[k]) && Math.abs(Hh[k] - hi[k]) > LV && Fb[k] < F2[k]) { F2[k] = Fb[k]; H2[k] = Hh[k]; W2[k] = Wa[k]; }
          if (!same) { Hs[k] = 0; Hw[k] = 0; }
          Fb[k] = f; Hh[k] = hi[k]; Bf[k] = fb[k]; Wa[k] = f - fw[k];
        } else if (Math.abs(Hh[k] - hi[k]) > LV && f < F2[k]) { F2[k] = f; H2[k] = hi[k]; W2[k] = f - fw[k]; }
        // Höhe in Ecken weich aus den Straßen derselben Ebene mischen (keine Stufe zwischen zwei Gehwegen)
        if (same) { const wg = 1 / (Math.max(f, 0) + 0.3) ** 3; Hs[k] += hi[k] * wg; Hw[k] += wg; }
      }
    }
    // Kreisel-Inseln exakt rund: einmündende Straßen enden in der Ringmitte, ihre Enden dürfen die Insel nicht anknabbern
    const ring = L.CLS.ring;
    for (const kr of L.RINGS) {
      const ri = kr.r - ring.half;
      if (kr.x + ri < x0 || kr.x - ri > x0 + GW || kr.z + ri < z0 || kr.z - ri > z0 + GW) continue;
      for (let gz = 0; gz < GW; gz++) for (let gx = 0; gx < GW; gx++) {
        const d = Math.hypot(x0 + gx - kr.x, z0 + gz - kr.z), k = gx + GW * gz;
        if (d > ri + RF + 2) continue;
        U[k] = Math.max(U[k], ri - d);
        Wf[k] = Math.max(Wf[k], ri - ring.walk - d);
      }
    }
    // Gassen/Zufahrten der Höfe gehen bis auf die Fahrbahn (Julius, 2026-12-18): im Gehweg wird die Gassenfläche Fahrbahn,
    // an ihren Seiten entsteht ein gerader Bordstein (haeuser.js pv.lanes)
    const LN = layer === 0 && this.pave && this.pave.lanes;
    if (LN) for (const q of LN) {
      let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9, cx = 0, cz = 0;
      for (const p of q) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); bz0 = Math.min(bz0, p[1]); bz1 = Math.max(bz1, p[1]); cx += p[0] / q.length; cz += p[1] / q.length; }
      if (bx1 < x0 - 1 || bx0 > x0 + GW + 1 || bz1 < z0 - 1 || bz0 > z0 + GW + 1) continue;
      const E = q.map((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if ((cx - a[0]) * nx + (cz - a[1]) * nz > 0) { nx = -nx; nz = -nz; } return [a[0], a[1], nx, nz]; });
      for (let gz = Math.max(0, Math.floor(bz0 - z0) - 2); gz <= Math.min(GW - 1, Math.ceil(bz1 - z0) + 2); gz++) for (let gx = Math.max(0, Math.floor(bx0 - x0) - 2); gx <= Math.min(GW - 1, Math.ceil(bx1 - x0) + 2); gx++) {
        const k = gx + GW * gz; if (U[k] > 1e8 || isNaN(Hh[k]) || Wf[k] > 2) continue;
        const px = x0 + gx, pz = z0 + gz;
        let dl = -1e9; for (const e of E) dl = Math.max(dl, (px - e[0]) * e[2] + (pz - e[1]) * e[3]);
        const v = Math.max(dl, Wf[k] - 0.6);
        if (v < U[k]) { U[k] = v; Wf[k] = Math.min(Wf[k], v); }
      }
    }
    for (let k = 0; k < NG; k++) if (Hw[k] > 0) Hh[k] = Hs[k] / Hw[k];
    return { U, Wf, Hh, Bf, Own, F2, W2, H2 };
  }
  surface(buf, ci, cj, F, T) {
    const { U, Wf, Hh, Bf, Own, F2, W2, H2 } = F, x0 = ci * CH - 1, z0 = cj * CH - 1, GW = CH + 3;
    const AS = 0.02, SW = 0.15, UP = [0, 1, 0];
    const flat = (poly, dy, id) => buf.poly(poly.map((p) => [p[0], p[4] + dy, p[1]]), UP, id);
    const wall = (p, q, d0, d1, id, want) => buf.quad([[p[0], p[4] + d0, p[1]], [q[0], q[4] + d0, q[1]], [q[0], q[4] + d1, q[1]], [p[0], p[4] + d1, p[1]]], want, id);
    const edgeDown = (p, q, d, want) => {
      const tb = T.at((p[0] + q[0]) / 2 - want[0] * 0.05, (p[1] + q[1]) / 2 - want[2] * 0.05);
      if (tb < 0 || Math.min(p[4], q[4]) + d - tb < 0.03) return;
      // nicht in einen Tunnel oder eine Galerie darunter hineinhängen
      const cx = Math.floor((p[0] + q[0]) / 2) - T.x0, cz = Math.floor((p[1] + q[1]) / 2) - T.z0;
      if (cx >= 0 && cz >= 0 && cx < T.P && cz < T.P && T.keep[cx + T.P * cz] && Math.min(p[4], q[4]) - tb > 1) return;
      buf.quad([[p[0], p[4] + d, p[1]], [q[0], q[4] + d, q[1]], [q[0], tb, q[1]], [p[0], tb, p[1]]], want, B.CURB);
    };
    // eine Zelle aus vier Ecken [u, w, h] zeichnen
    const cell = (X, Z, u4, w4, h4, onBr) => {
      const sq = [[X, Z, u4[0], w4[0], h4[0]], [X + 1, Z, u4[1], w4[1], h4[1]], [X + 1, Z + 1, u4[2], w4[2], h4[2]], [X, Z + 1, u4[3], w4[3], h4[3]]];
      const umax = Math.max(...u4), umin = Math.min(...u4), wmax = Math.max(...w4);
      if (Math.min(...w4) > 0) return;
      if (umax <= 0) { flat(sq, AS, B.ASPHALT); return; }
      if (umin > 0 && wmax <= 0) { flat(sq, SW, B.SIDEWALK); return; }
      const gu = [(u4[1] - u4[0] + u4[2] - u4[3]) / 2, 0, (u4[3] - u4[0] + u4[2] - u4[1]) / 2];
      const gw = [(w4[1] - w4[0] + w4[2] - w4[3]) / 2, 0, (w4[3] - w4[0] + w4[2] - w4[1]) / 2];
      const A = clipF(sq, 2, 1);
      if (A.out.length >= 3) flat(A.out, AS, B.ASPHALT);
      for (const [p, q] of A.cuts) {
        if ((p[3] + q[3]) / 2 < -0.05) wall(p, q, AS, SW, B.CURB, [-gu[0], 0, -gu[2]]);   // Bordstein
        else if (!onBr) edgeDown(p, q, AS, gu);                                                       // Fahrbahnrand ohne Gehweg
      }
      const S1 = clipF(sq, 2, -1);
      if (S1.out.length >= 3) {
        const S2 = clipF(S1.out, 3, 1);
        if (S2.out.length >= 3) flat(S2.out, SW, B.SIDEWALK);
        for (const [p, q] of S2.cuts) if (!onBr) edgeDown(p, q, SW, gw);                               // Gehweg-Außenkante
      }
    };
    const u4 = [0, 0, 0, 0], w4 = [0, 0, 0, 0], h4 = [0, 0, 0, 0], hs = [0, 0, 0, 0];
    for (let gz = 1; gz <= CH; gz++) for (let gx = 1; gx <= CH; gx++) {
      const k = gx + GW * gz, K = [k, k + 1, k + 1 + GW, k + GW];
      let wmin = 1e9, hsum = 0, hn = 0, hlo = 1e9, hhi = -1e9;
      for (let q = 0; q < 4; q++) {
        const w = Wf[K[q]], h = Hh[K[q]];
        if (w < wmin) wmin = w;
        if (!isNaN(h)) { hsum += h; hn++; if (h < hlo) hlo = h; if (h > hhi) hhi = h; }
      }
      if (wmin > 0 || !hn || !(Own[K[0]] || Own[K[1]] || Own[K[2]] || Own[K[3]])) continue;   // ganz in der anderen Ebene
      const onBr = Bf[K[0]] || Bf[K[1]] || Bf[K[2]] || Bf[K[3]];   // bündige Brücke: Ränder nicht bis zum Wasser hinunterziehen
      for (let q = 0; q < 4; q++) hs[q] = isNaN(Hh[K[q]]) ? hsum / hn : Hh[K[q]];
      const X = x0 + gx, Z = z0 + gz;
      if (hhi - hlo <= 0.5) { for (let q = 0; q < 4; q++) { u4[q] = U[K[q]]; w4[q] = Wf[K[q]]; } cell(X, Z, u4, w4, hs, onBr); continue; }
      // Ecken in verschiedener Höhe (Tunnel unter einer Straße): je Höhe getrennt zeichnen, nie schräg verbinden
      const lv = hs.slice().sort((a, b) => a - b), groups = [[lv[0]]];
      for (let q = 1; q < 4; q++) { if (lv[q] - lv[q - 1] > 0.5) groups.push([]); groups[groups.length - 1].push(lv[q]); }
      for (const g of groups) {
        // Ecken der anderen Höhe: aus den Ecken dieser Gruppe fortgesetzt (die Fläche läuft dort einfach weiter)
        const lo = g[0] - 1e-4, hi = g[g.length - 1] + 1e-4, inG = (q) => hs[q] >= lo && hs[q] <= hi;
        if (![0, 1, 2, 3].some((q) => inG(q) && Own[K[q]])) continue;   // diese Höhe zeichnet die andere Ebene
        for (let q = 0; q < 4; q++) if (inG(q)) { u4[q] = U[K[q]]; w4[q] = Wf[K[q]]; h4[q] = hs[q]; }
        for (let q = 0; q < 4; q++) {
          if (inG(q)) continue;
          const h2 = H2[K[q]];
          if (h2 >= lo - 0.5 && h2 <= hi + 0.5) { u4[q] = F2[K[q]]; w4[q] = W2[K[q]]; h4[q] = h2; continue; }   // diese Straße reicht auch dorthin
          const a = (q + 1) % 4, b = (q + 3) % 4, d = (q + 2) % 4;
          if (inG(a) && inG(b) && inG(d)) { u4[q] = u4[a] + u4[b] - u4[d]; w4[q] = w4[a] + w4[b] - w4[d]; h4[q] = h4[a] + h4[b] - h4[d]; continue; }
          const c = inG(a) ? a : inG(b) ? b : d;
          u4[q] = U[K[c]]; w4[q] = Wf[K[c]]; h4[q] = hs[c];
        }
        cell(X, Z, u4, w4, h4, onBr);
      }
    }
  }

  // ---------- Straßenbänder einer Kachel (Markierungen; Fahrbahn auf Brücken und in Tunneln) ----------
  ribbons(buf, ci, cj, mbuf) {
    const list = this.rb.get(ci + NC * cj); if (!list) return;
    const UP = [0, 1, 0];
    for (const v of list) {
      const R = this.roads[v % 4096], i = (v / 4096) | 0, j = R.closed ? (i + 2) % R.n : Math.min(R.n - 1, i + 2);
      if (j === i) continue;
      const t = R.type[i], cls = R.cls, own = R.idx + 1;
      const yA = R.y[i], yB = R.y[j];
      const P = (k, off, dy) => [R.x[k] - R.tz[k] * off, (k === i ? yA : yB) + dy, R.z[k] + R.tx[k] * off];
      const band = (a, b, dy, id, shade) => buf.quad([P(i, a, dy), P(i, b, dy), P(j, b, dy), P(j, a, dy)], UP, id, shade);
      const wall = (off, d0, d1, id, out) => buf.quad([P(i, off, d0), P(j, off, d0), P(j, off, d1), P(i, off, d1)], [-R.tz[i] * out, 0, R.tx[i] * out], id);
      const cellAt = (off) => this.c(R.x[i] - R.tz[i] * off, R.z[i] + R.tx[i] * off);
      const cnt = (off) => { const c = cellAt(off); return t === 1 ? this.dcnt[c] : t === 0 ? this.gcnt[c] : 1; };
      const other = (off) => { const c = cellAt(off); return t === 1 ? this.dcnt[c] && this.did[c] !== own && Math.abs(this.dyD[c] - R.y[i]) < 1.5 : t === 0 ? this.gcnt[c] && this.gid[c] !== own : false; };
      const sMid = R.s[i];
      if (cls.rail) {
        band(-2.3, 2.3, 0.02, B.GRAVEL, 1);
        for (let q = 0; q < 2; q++) { const o = q * 1; const k0 = i, k1 = j; buf.quad([lerpP(P(k0, -1.3, 0.12), P(k1, -1.3, 0.12), o * 0.5 + 0.1), lerpP(P(k0, 1.3, 0.12), P(k1, 1.3, 0.12), o * 0.5 + 0.1), lerpP(P(k0, 1.3, 0.12), P(k1, 1.3, 0.12), o * 0.5 + 0.35), lerpP(P(k0, -1.3, 0.12), P(k1, -1.3, 0.12), o * 0.5 + 0.35)], UP, B.WOOD); }
        for (const r of [-0.72, 0.72]) { band(r - 0.05, r + 0.05, 0.28, B.STEEL, 1); wall(r - 0.05, 0.12, 0.28, B.STEEL, -1); wall(r + 0.05, 0.12, 0.28, B.STEEL, 1); }
        continue;
      }
      const gr = t === 0 || R.flat[i];   // Boden oder bündige Brücke: Fahrbahn und Gehweg macht surface()
      if (!gr) band(-R.half, R.half, 0.02, B.ASPHALT, 1);
      // Markierungen
      const dash = sMid % 6 < 3;
      const mark = (off, w, id, dashed) => { if ((!dashed || dash) && (cnt(off) < 2 || R.spec.cls === 'highway')) mbuf.quad([P(i, off - w, 0.035), P(i, off + w, 0.035), P(j, off + w, 0.035), P(j, off - w, 0.035)], UP, id); };
      if (cls.center === 'dash') mark(0, 0.08, B.LINE_W, true);
      if (cls.center === 'double') { mark(-0.16, 0.06, B.LINE, false); mark(0.16, 0.06, B.LINE, false); }
      if (R.spec.cls === 'gallery') { mark(-1.83, 0.08, B.LINE, false); mark(1.83, 0.08, B.LINE_W, true); }
      if (cls.lanes && R.spec.cls !== 'gallery') for (const l of cls.lanes) { mark(l, 0.08, B.LINE_W, true); mark(-l, 0.08, B.LINE_W, true); }
      if (cls.edge) { for (const e of [R.half - 0.4, -R.half + 0.4]) mark(e, 0.08, B.LINE_W, cnt(e) >= 2);   // an Einfädelstreifen gestrichelt
        if (cls.barrier) { mark(1.0, 0.08, B.LINE_W, false); mark(-1.0, 0.08, B.LINE_W, false); } }
      if (cls.barrier) { band(-0.4, 0.4, 0.9, B.CONCRETE, 1); wall(-0.4, 0.02, 0.9, B.CONCRETE, -1); wall(0.4, 0.02, 0.9, B.CONCRETE, 1); }
      if (cls.median && this.medianOk(R, i)) { band(-cls.median, cls.median, 0.15, B.MEDIAN, 1); wall(-cls.median, 0.02, 0.15, B.CURB, -1); wall(cls.median, 0.02, 0.15, B.CURB, 1); }
      if (gr) continue;
      // Gehwege mit Bordstein (Brücke, Tunnel)
      const walk = t === -1 ? 1.5 : R.walk;
      if (walk > 0) for (const sg of [-1, 1]) {
        if (other(sg * (R.half + walk / 2))) continue;
        band(sg * R.half, sg * (R.half + walk), 0.15, B.SIDEWALK, 1);
        wall(sg * R.half, 0.02, 0.15, B.CURB, -sg);
      }
    }
  }

  // ---------- Bauwerke als 24er-Voxel: Brücken, Tunnel/Galerien, Portale, Pfeiler ----------
  structures(C, ci, cj) {
    const V = C.V, U = (m) => Math.round(m * V), UP = (m) => Math.floor((m + 0.005) * V);
    const segs = this.vb.get(ci + NC * cj) || [];
    const byRoad = new Map();
    for (const v of segs) { const R = this.roads[v % 4096]; let a = byRoad.get(R); if (!a) byRoad.set(R, (a = [])); a.push((v / 4096) | 0); }
    const NN = C.n * C.n, best = new Float32Array(NN), mark = new Int32Array(NN), bseg = new Int32Array(NN), bt = new Float32Array(NN), bo = new Float32Array(NN);
    const portals = [], lateTun = [], tlSeen = new Set();
    for (const [R, list] of byRoad) {
      const st = R.style, W = R.half + R.walk, E = W + 0.5, Wt = R.half + 1.5;
      const Wo = R.spec.tunnel ? W : Wt;   // offener Einschnitt einer Tunnelstraße: Mauer an der Gehweg-Außenkante (Julius, 2026-12-18)
      const reach = Math.max(E + 0.3, Wt + 1.7, Wo + 1.7), touched = [], tag = R.idx + 1;
      const cellAt = (k, off) => this.c(R.x[k] - R.tz[k] * off, R.z[k] + R.tx[k] * off);
      const cov = (k) => this.base[this.c(R.x[k], R.z[k])] - Math.floor(R.y[k] + 1e-3) >= 6;
      const info = [], gs = st.arch ? [] : this.girders(R);
      for (const i of list) {
        const j = R.closed ? (i + 2) % R.n : Math.min(R.n - 1, i + 2);
        if (j === i) continue;
        const own = R.idx + 1, t = R.type[i];
        const other = (s) => [W + 0.4, W + 1.0, W + 1.6].some((o) => { const c = cellAt(i, s * o); return !!(this.dcnt[c] && this.did[c] !== own && Math.abs(this.dyD[c] - R.y[i]) < 0.6); });
        info[i] = ({ j, t, oth: t === 1 ? [other(-1), other(1)] : null, ci: t === -1 ? cov(i) : false, cj: t === -1 ? cov(j) : false });
        if (t === -1 && cov(i) !== cov(j)) portals.push({ R, k: cov(i) ? i : j, sg: cov(i) ? 1 : -1 });
        const ax = R.x[i], az = R.z[i], dx = R.x[j] - ax, dz = R.z[j] - az, L = Math.hypot(dx, dz) || 1e-9, ux = dx / L, uz = dz / L, nx = -R.tz[i], nz = R.tx[i];
        // nur zur gleichen Bauart hin überlappen (an Brücken-/Tunnelenden glatt abschneiden)
        const pi = R.closed ? (i - 2 + R.n) % R.n : i - 2;
        const ea = pi >= 0 && R.type[pi] === t ? 0.4 : 0, eb = R.type[j] === t && (R.closed || j < R.n - 1) ? 0.4 : 0;
        const poly = [[ax - ux * ea + nx * reach, az - uz * ea + nz * reach], [ax + dx + ux * eb + nx * reach, az + dz + uz * eb + nz * reach],
          [ax + dx + ux * eb - nx * reach, az + dz + uz * eb - nz * reach], [ax - ux * ea - nx * reach, az - uz * ea - nz * reach]];
        C.scan(poly, (k, px, pz) => {
          // nächstes Stück nach echtem Abstand (in Kurven liegt eine Säule sonst im Streifen eines Nachbarstücks als Wand)
          const qx = px - ax, qz = pz - az, a = (qx * ux + qz * uz) / L, ex = a < 0 ? -a * L : a > 1 ? (a - 1) * L : 0, ov = qx * nx + qz * nz, sc = ex * ex + ov * ov;
          if (mark[k] === tag) { if (sc >= best[k]) return; } else { mark[k] = tag; touched.push(k); }
          best[k] = sc; bseg[k] = i; bt[k] = Math.min(1, Math.max(0, a)); bo[k] = qx * nx + qz * nz;
        });
      }
      for (const k of touched) {
        const i = bseg[k], f = info[i], j = f.j, t = bt[k], off = bo[k], a = Math.abs(off), s = off < 0 ? 0 : 1;
        const y = R.y[i] + (R.y[j] - R.y[i]) * t;
        if (f.t === 0) {
          // Stützmauer der Rampe: Außenkante, vom Gelände bis 0,9 m über die Fahrbahn (wächst mit der Höhe)
          if (!R.rw || a <= W || a > W + 1) continue;
          const lf = R.rw[i] + (R.rw[j] - R.rw[i]) * t; if (lf <= 0.05) continue;
          const c = this.c(C.x0 + ((k % C.n) + 0.5) / V, C.z0 + (((k / C.n) | 0) + 0.5) / V);
          if (this.gcnt[c] && this.gid[c] !== R.idx + 1) continue;
          C.add(k, U(y - lf - 0.6), U(y + 0.9 * Math.min(1, lf / 1.2)), B.CONCRETE);
          continue;
        }
        if (f.t === 1 && st.rail) { this.railVox(C, k, R, i, j, t, a, off, y, U, UP); continue; }
        if (f.t === 1) {
          const u = st.arch ? R.under[i] + (R.under[j] - R.under[i]) * t : y - st.thick, b = y - st.thick, top = UP(y);
          if (a <= W || (f.oth[s] && a <= E + 1.2)) {
            // unter dem Asphaltband einen Voxel tiefer: sonst blitzt die Platte in Kurven/Steigungen durch (Dreiecks-Interpolation)
            C.add(k, U(u), R.flat[i] ? top : top - 1, st.slab);
            for (const go of gs) if (Math.abs(off - go) <= 0.3) C.add(k, U(b - 0.9), U(b), st.slab);
            continue;
          }
          if (f.oth[s]) continue;
          if (R.lattice) {
            // Fachwerkgeländer: niedrige Kappe (Brüstungsrest bzw. Schrammbord), darauf am Außenrand das Geländer
            const cap = 0.25;
            if (a <= E) {
              C.add(k, U(a > E - 0.6 ? b - 0.35 : b), top, st.slab);                                 // Randbalken
              C.add(k, top, U(y + cap), B.GUARD);                                                    // Kappe
            }
            if (a > E - 0.2 && a <= E - 0.08) this.latticeVox(C, k, R.s[i] + (R.s[j] - R.s[i]) * t, y + cap, U);
            continue;
          }
          if (st.arch && !R.cls.rail) {
            // Bogenbrücke (Julius, 2026-12-16): Sandstein-Sockelmauer mit Abdeckplatte, Steinpfeiler alle 6 m,
            // dazwischen schwarzgrünes Gusseisen-Stabgeländer (Untergurt, Handlauf, Zwischenholm, Stäbe)
            const sAt = R.s[i] + (R.s[j] - R.s[i]) * t, l = Math.abs((((sAt + 3) % 6) + 6) % 6 - 3);
            if (a <= E) C.add(k, U(u), top, st.slab);
            if (l <= 0.3) {                                                                              // Pfeiler mit Deckstein
              if (a > E - 0.5 && a <= E + 0.05) C.add(k, top, U(y + 1.15), st.wall);
              if (l <= 0.36 && a > E - 0.56 && a <= E + 0.11) C.add(k, U(y + 1.15), U(y + 1.27), st.wall);
            } else {
              if (a > E - 0.45 && a <= E) C.add(k, top, U(y + 0.45), st.wall);                           // Sockelmauer
              if (a > E - 0.5 && a <= E + 0.1) C.add(k, U(y + 0.45), U(y + 0.55), st.wall);              // Abdeckplatte
              if (a > E - 0.3 && a <= E - 0.17) {
                C.add(k, U(y + 0.55), U(y + 0.6), IRON);                                                  // Untergurt
                C.add(k, U(y + 0.93), U(y + 0.96), IRON);                                                 // Zwischenholm
                C.add(k, U(y + 1.05), U(y + 1.12), IRON);                                                 // Handlauf
                if ((((sAt % 0.15) + 0.15) % 0.15) < 0.045) C.add(k, U(y + 0.6), U(y + 1.05), IRON);   // Stäbe
              }
            }
            if (a > E && a <= E + 0.2) C.add(k, U(b - 0.05), U(b + 0.3), st.slab);                     // Gesims
            if (a > E && a <= E + 0.14 && u < b - 0.6) C.add(k, U(u), U(Math.min(u + 0.75, b - 0.05)), st.slab);   // Bogenring
          } else if (st.arch) {
            const pt = R.cls.rail ? 0.8 : 1.05;
            if (a <= E) { C.add(k, U(u), top, st.slab); C.add(k, top, U(y + pt - 0.14), st.wall); }
            if (a <= E + 0.1) C.add(k, U(y + pt - 0.14), U(y + pt), st.wall);                       // Abdeckplatte
            if (a > E && a <= E + 0.2) C.add(k, U(b - 0.05), U(b + 0.3), st.slab);                   // Gesims
            if (a > E && a <= E + 0.14 && u < b - 0.6) C.add(k, U(u), U(Math.min(u + 0.75, b - 0.05)), st.slab);   // Bogenring
          } else if (a <= E) {
            C.add(k, U(a > E - 0.6 ? b - 0.35 : b), top, st.slab);                                   // Randbalken
            const g = a - W, h = g < 0.18 ? 0.15 + g / 0.18 * 0.19 : g < 0.25 ? 0.34 + (g - 0.18) / 0.07 * 0.58 : 0.92;
            C.add(k, top, U(y + h), B.GUARD);                                                          // Schutzwand
          }
          continue;
        }
        // Tunnel / Galerie
        const covd = t < 0.5 ? f.ci : f.cj, yF = UP(y), cU = U(y + 5), cT = Math.max(cU + 1, Math.min(U(y + 5.5), U(this.base[this.c(R.x[i], R.z[i])]))), sAt = R.s[i] + (R.s[j] - R.s[i]) * t, sg = s ? 1 : -1;
        if (a <= (covd ? Wt : Wo)) {
          // Fahrraum: zum Schluss noch einmal (lateTun), damit kein Brückenbogen oder Pfeiler von oben hineinragt
          const ops = [[yF, covd ? cU : 8000, 0], [yF - U(0.5), yF, B.CONCRETE]];
          if (covd) {
            ops.push([cU, cT, B.CONCRETE]);   // Decke höchstens bis Bodenhöhe (sonst Stufen im Platz vor dem Portal)
            const sm = ((sAt % 8) + 8) % 8;
            if (a <= 0.3 && sm < 2.5) ops.push([cU - 2, cU + 1, TLAMP]);   // Leuchtband 0,6 × 2,5 m, ragt 2 Voxel unter die Decke
            // Lichtfeld je Lampe einmal (in der Kachel, in der die Lampenmitte liegt)
            const sc = Math.floor(sAt / 8) * 8 + 1.25, key = R.idx * 100000 + Math.floor(sAt / 8);
            if (!tlSeen.has(key) && Math.abs(sc - sAt) < 1.5) {
              const L2 = R.s[j] - R.s[i] || 1e-9, tt = Math.min(1, Math.max(0, (sc - R.s[i]) / L2));
              const lx = R.x[i] + (R.x[j] - R.x[i]) * tt, lz = R.z[i] + (R.z[j] - R.z[i]) * tt;
              if (Math.floor(lx / CH) === ci && Math.floor(lz / CH) === cj) {
                tlSeen.add(key);
                (C.tl || (C.tl = [])).push(lx, yF / V + 0.03, lz, Math.atan2(R.tx[i], R.tz[i]), 2 * Wt, R.spec.open || 0);
              }
            }
          }
          for (const o of ops) C.add(k, o[0], o[1], o[2]);
          if (covd) lateTun.push(k, ops);
          continue;
        }
        if (R.spec.open === sg && covd) {                                                              // Galerie: zur Seite offen
          if (a <= Wt + 1) { C.add(k, yF, cU, 0); C.add(k, yF - U(0.5), yF, B.CONCRETE); C.add(k, cU, U(y + 5.5), B.CONCRETE); }
          if (a > Wt + 0.6 && a <= Wt + 1) C.add(k, U(y + 4.4), U(y + 6.4), B.CONCRETE);
          const m = ((sAt % 9) + 9) % 9;
          if (a >= Wt + 0.1 && a <= Wt + 0.9 && (m < 0.4 || m > 8.6)) C.add(k, U(y - 0.2), cU, B.CONCRETE);
          continue;
        }
        if (covd) { if (a <= Wt + 0.5) C.add(k, yF - U(0.5), cT, B.CONCRETE); }
        else if (R.spec.tunnel) {
          // Stützmauer: oben bündig mit dem Boden (1,6 m Betonstreifen), außen an der Gehwegkante eine schmale Brüstung
          // Brüstung wächst mit der Tiefe (am Anfang des Einschnitts kein Klotz)
          if (a <= Wo + 1.6) { const bs = this.base[this.c(R.x[i], R.z[i])], ph = 0.9 * Math.max(0, Math.min(1, (bs - y - 0.6) / 1.4)); C.add(k, yF - U(0.5), U(a <= Wo + 0.3 ? bs + ph : bs), B.CONCRETE); }
        }
        else if (a <= Wt + 1.6) {
          const bs = this.base[this.c(R.x[i], R.z[i])];
          C.add(k, yF - U(0.5), U(Math.max(y + 1, bs + 0.9)), B.CONCRETE);                            // Wand mit Abdeckung
        }
      }
    }
    // Portale: Stirnwand über der Einfahrt
    for (const { R, k, sg } of portals) {
      // Unterkante folgt der höchsten Fahrbahn unter der Stirnwand (Rampe vor dem Portal)
      let yb = R.y[k]; for (let q = 1; q <= 4; q++) { const kq = k + sg * q; if (kq >= 0 && kq < R.n) yb = Math.max(yb, R.y[kq]); }
      const Wt = R.half + 1.5, y = R.y[k], top = Math.max(y + 6.2, Math.floor(this.base[this.c(R.x[k], R.z[k])] + 1e-3) + 0.9);
      const tx = R.tx[k] * sg, tz = R.tz[k] * sg, nx = -R.tz[k], nz = R.tx[k], ox = R.x[k], oz = R.z[k], w = Math.max(Wt, R.spec.tunnel ? R.half + R.walk : 0) + 1.6, d = 1.5;
      C.scan([[ox - nx * w, oz - nz * w], [ox + tx * d - nx * w, oz + tz * d - nz * w], [ox + tx * d + nx * w, oz + tz * d + nz * w], [ox + nx * w, oz + nz * w]],
        (kk) => C.add(kk, U(yb + 5), U(top), B.CONCRETE));
    }
    // Pfeiler (auch die aus Nachbarkacheln, die hereinragen)
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= NC || jj >= NC) continue;
      for (const p of this.pb.get(ii + NC * jj) || []) this.pierVox(C, p, U);
    }
    for (let q = 0; q < lateTun.length; q += 2) for (const o of lateTun[q + 1]) C.add(lateTun[q], o[0], o[1], o[2]);
    hafenVox(C, this.hb.get(ci + NC * cj) || [], U);   // Hafen: Container, Kran, Zaun
    riverwalkVox(C, this, U);                          // Flusspromenade: Treppen zu den Brücken, Geländer
  }

  // Bahn-Brücke, eine Voxelsäule im Abstand a (off mit Vorzeichen) zur Gleismitte, y = Gleishöhe.
  // Beton (Vorbild Neubaustrecke): Platte mit Kragarmen, Hohlkasten mit schrägen Stegen, Randkappe, Stahlgeländer;
  // flach über dem Boden massiv bis in den Boden (Rampe). Über Wasser: Fachwerk (Vorbild Hamburger Elbbrücke)
  // mit Untergurt, Obergurt, schrägen Endpfosten, Pfosten mit eckigen Knotenblechen, Querriegeln, X-Verband oben, Portalriegel an den Enden.
  railVox(C, k, R, i, j, t, a, off, y, U, UP) {
    const st = R.style, E = R.half + 0.5, top = UP(y), sAt = R.s[i] + (R.s[j] - R.s[i]) * t, inner = R.flat[i] ? top : top - 1;
    const gC = this.th[this.c(R.x[i], R.z[i])];
    let sp = null;
    if (R.tr && (R.tr[i] || R.tr[j])) for (const S of R.spans) if (sAt >= R.s[S[0]] - 0.01 && sAt <= R.s[S[1]] + 0.01) { sp = S; break; }
    if (sp) {
      const TP = E + 0.3, tw = 0.3, Ht = 7, T = B.TRUSS;
      const u = sAt - R.s[sp[0]] - 0.2, Ls = R.s[sp[1]] - R.s[sp[0]] - 0.4;
      if (a <= TP - tw) C.add(k, U(y - 0.9), inner, T);                                          // Fahrbahntrog
      if (u < 0 || u > Ls) return;                                                                // Fuge über dem Pfeiler
      // Trapez-Fachwerk: Endpfosten schräg (unten an der Pfeilerkante, oben ein Feld weiter innen), Obergurt dazwischen;
      // Pfosten nach unten breiter, Ecken der Öffnungen mit geraden Knotenblechen (eckig)
      const np = Math.max(3, Math.round(Ls / 3.6)), p = Ls / np, m = Math.round(u / p), du = Math.abs(u - m * p);
      const ue = Math.min(u, Ls - u), yb = y + 0.6, yt = y + Ht - 0.7, Hf = y + Ht - yb;
      const band = (lo, hi) => { const h0 = Math.max(lo, yb + Hf * (ue - 0.5) / p), h1 = Math.min(hi, yb + Hf * (ue + 0.5) / p); return h1 > h0 ? [h0, h1] : null; };
      if (Math.abs(a - TP) <= tw) {
        C.add(k, U(y - 1.2), U(yb), T);                                                           // Untergurt
        if (ue >= p - 0.35) C.add(k, U(yt), U(y + Ht), T);                                        // Obergurt
        const ep = band(yb, y + Ht); if (ep) C.add(k, U(ep[0]), U(ep[1]), T);                     // schräger Endpfosten
        if (m >= 1 && m <= np - 1) {
          const e = du - 0.3;                                                                       // Pfosten oben 0,6 m, unten 1,1 m
          if (e <= 0.25) C.add(k, U(yb), U(e <= 0 ? yt : yt - (yt - yb) * e / 0.25), T);
          if (e > 0 && e < 0.8) C.add(k, U(yt - (0.8 - e)), U(yt), T);                             // Knotenblech oben
          if (e > 0 && e < 0.5) C.add(k, U(yb), U(yb + (0.5 - e)), T);                             // Knotenblech unten
        }
      }
      if (a < TP - tw) {
        const pr = band(y + Ht - 1.7, y + Ht - 0.1);
        if (pr && ue < p + 0.5) C.add(k, U(pr[0]), U(pr[1]), T);                                   // Portalriegel in der Endpfosten-Ebene
        else if (ue < p - 0.3) { /* unter dem schrägen Ende offen */ }
        else if (du <= 0.22) C.add(k, U(y + Ht - 0.5), U(y + Ht - 0.1), T);                      // Querriegel oben
        else {
          const v = u - Math.floor(u / p) * p, sl = Math.hypot(1, 2 * TP / p) * 0.18, oL = -TP + 2 * TP * v / p;
          if (Math.abs(off - oL) <= sl || Math.abs(off + oL) <= sl) C.add(k, U(y + Ht - 0.42), U(y + Ht - 0.18), T);   // X-Verband
        }
      }
      return;
    }
    const low = y - st.thick - gC < 2.5;
    const d = low ? (a <= E ? 99 : -1) : a <= 1.5 ? st.thick : a <= 2.1 ? 0.55 + (2.1 - a) / 0.6 * (st.thick - 0.55) : a <= E - 0.3 ? 0.5 : a <= E ? 0.85 : -1;
    if (d < 0) return;
    C.add(k, U(low ? Math.min(gC, y - 0.5) - 0.5 : y - d), inner, st.slab);                      // Platte, Hohlkasten
    if (a > E - 0.3) C.add(k, inner, U(y + 0.35), st.wall);                                        // Randkappe
    if (a > E - 0.22 && a <= E - 0.08) {                                                           // Geländer: Pfosten alle 2 m, zwei Holme
      if (((sAt % 2) + 2) % 2 < 0.1) C.add(k, U(y + 0.35), U(y + 1.1), B.STEEL);
      C.add(k, U(y + 0.65), U(y + 0.72), B.STEEL); C.add(k, U(y + 1.03), U(y + 1.1), B.STEEL);
    }
  }

  // Rotes Stahl-Fachwerkgeländer (Vorbild: Foto von Julius, 2026-12-16), eine Voxelsäule an der Länge sAt, Fuß bei y0:
  // Untergurt, Handlauf, Pfosten alle 1,8 m, dazwischen je zwei Felder mit gekreuzten Diagonalen (X)
  latticeVox(C, k, sAt, y0, U) {
    const P = 0.9, H = 1.0, g = 0.08, L0 = y0 + g, L1 = y0 + H - g;
    const v = ((sAt % P) + P) % P, w = ((sAt % (2 * P)) + 2 * P) % (2 * P);
    C.add(k, U(y0), U(L0), LATTICE);                                                               // Untergurt
    C.add(k, U(L1), U(y0 + H), LATTICE);                                                           // Handlauf
    if (w < 0.09 || v < 0.04 || v > P - 0.04) { C.add(k, U(L0), U(L1), LATTICE); return; }       // Pfosten / Knoten
    const dh = (L1 - L0) * v / P, hv = 0.045 * Math.hypot(1, (L1 - L0) / P);
    for (const h of [L0 + dh, L1 - dh]) C.add(k, U(Math.max(L0, h - hv)), U(Math.min(L1, h + hv)), LATTICE);   // Diagonalen
  }

  // Pfeiler. Stein/Ziegel: Sockel, Pfeiler mit Wellenbrechern im Wasser, Kämpfergesims.
  // Beton: Fundament, achteckige Stützen, Hammerkopf-Querträger, Lager unter den Längsträgern.
  pierVox(C, p, U) {
    const R = p.R, k = p.k, st = R.style, ox = R.x[k], oz = R.z[k], tx = R.tx[k], tz = R.tz[k], nx = -R.tz[k], nz = R.tx[k];
    const c = this.c(ox, oz), g = this.th[c], wet = this.wat[c], y0 = g - 1.5, W = R.half + R.walk, E = W + 0.5;
    const area = (A, O, fn) => C.scan([[ox - tx * A - nx * O, oz - tz * A - nz * O], [ox + tx * A - nx * O, oz + tz * A - nz * O], [ox + tx * A + nx * O, oz + tz * A + nz * O], [ox - tx * A + nx * O, oz - tz * A + nz * O]],
      (kk, px, pz) => { const qx = px - ox, qz = pz - oz; fn(kk, qx * tx + qz * tz, qx * nx + qz * nz); });
    if (st.rail) {
      if (p.mason) {
        // gemauerter Pfeiler unter den Fachwerk-Enden: Sockel, Schaft mit Wellenbrechern quer zum Gleis, Gesims, Auflager
        const hw = p.w / 2, Eo = E + 0.9, top = R.y[k] - 1.4, TP = E + 0.3;
        const inside = (a, o, e) => Math.abs(a) <= hw + e && Math.abs(o) <= Eo + e + (wet ? hw + e - Math.abs(a) : 0);
        area(hw + 0.4, Eo + hw + 0.4, (kk, a, o) => {
          if (inside(a, o, 0.35)) C.add(kk, U(y0), U((wet ? WATER_Y : g) + 0.6), B.SANDSTONE);   // Sockel
          if (inside(a, o, 0)) C.add(kk, U(y0), U(top - 0.35), B.SANDSTONE);                     // Schaft
          if (inside(a, o, 0.15)) C.add(kk, U(top - 0.35), U(top), B.SANDSTONE);                 // Gesims
          if (Math.abs(a) <= hw - 0.3 && Math.abs(Math.abs(o) - TP) <= 0.45) C.add(kk, U(top), U(top + 0.2), B.STEEL);   // Lager
        });
        return;
      }
      // Rundpfeiler mittig unter dem Hohlkasten, oben flaches Stahllager
      const ub = R.y[k] - st.thick;
      if (ub - g < 2.5) return;
      area(1.2, 1.2, (kk, a, o) => {
        const r2 = a * a + o * o;
        if (r2 <= 1.1 * 1.1) C.add(kk, U(y0), U(ub - 0.12), B.CONCRETE);
        if (r2 <= 0.8 * 0.8) C.add(kk, U(ub - 0.12), U(ub), B.STEEL);
      });
      return;
    }
    if (st.arch) {
      if (R.under[k] < g + 0.3 && !wet) return;
      const hw = p.w / 2, top = Math.max(R.under[k] + 0.35, g + 0.8);
      const inside = (a, o, e) => Math.abs(a) <= hw + e && Math.abs(o) <= E + e + (wet ? hw + e - Math.abs(a) : 0);
      area(hw + 0.4, E + hw + 0.4, (kk, a, o) => {
        if (inside(a, o, 0.35)) C.add(kk, U(y0), U((wet ? WATER_Y : g) + 0.6), st.slab);          // Sockel
        if (inside(a, o, 0)) C.add(kk, U(y0), U(top - 0.3), st.slab);                              // Pfeiler
        if (inside(a, o, 0.15)) C.add(kk, U(top - 0.3), U(top), st.slab);                          // Kämpfergesims
      });
    } else {
      const capT = R.y[k] - st.thick - 1.05, cols = p.cols || (R.half > 6 ? [-(R.half - 3.5), R.half - 3.5] : [0]), low = p.cols ? 2.2 : 1.4, rc = (R.half > 6 ? 0.9 : 1.1) * Math.cos(Math.PI / 8);
      const span = Math.max(...cols.map(Math.abs)), o0 = p.cols ? cols[0] : -span, o1 = p.cols ? cols[1] : span, hw = R.half - 0.6, gs = this.girders(R);
      const tall = capT - low > g + 0.3;
      area(1.9, Math.max(span + 1.9, hw + 0.1), (kk, a, o) => {
        const A = Math.abs(a);
        if (tall) {
          if (A <= 1.8 && (p.cols ? cols.some((co) => Math.abs(o - co) <= 1.8) : Math.abs(o) <= span + 1.8)) C.add(kk, U(y0), U(g + 0.3), B.CONCRETE);     // Fundament
          for (const co of cols) { const q = Math.abs(o - co); if (Math.max(A, q) <= rc && (A + q) / Math.SQRT2 <= rc) C.add(kk, U(g + 0.3), U(capT - low + 0.1), B.CONCRETE); }   // Stütze
        }
        if (A <= (p.cols ? 0.95 : 0.75) && o >= o0 - 1.3 && o <= o1 + 1.3) C.add(kk, U(Math.max(g, capT - low)), U(capT - 0.6), B.CONCRETE);   // Querträger unten
        if (A <= 1.0 && Math.abs(o) <= hw) C.add(kk, U(Math.max(g, capT - 0.6)), U(capT), B.CONCRETE);                // Querträger oben
        if (A <= 0.4) for (const go of gs) if (Math.abs(o - go) <= 0.4) C.add(kk, U(capT), U(capT + 0.15), B.STEEL);   // Lager
      });
    }
  }

  // ---------- Streaming ----------
  // Detailstufen: nah 24 Voxel/m, Mitte 8, fern 4 (Regel 5: gröber nur in der Ferne).
  // Mit Workern (initWorkers) bauen Hintergrund-Threads; ohne (oder budgetMs ≥ 1e8, z. B. für Prüfbilder) baut der Hauptthread.
  // Hochhäuser (planTower in haeuser.js): je Kachel merken, an die Worker schicken, gebaute Kacheln neu bauen
  // walk: Zellen der Häuserblöcke, deren Boden Gehweg wird (3 cm unter der glatten Gehwegfläche)
  setTowers(list, walk, pave) {
    this.pave = pave || null;
    if (walk) { this.walk = walk; for (let c = 0; c < walk.length; c++) if (walk[c] && !this.wat[c]) this.surf[c] = B.SIDEWALK; }
    this.lb = new Map();   // Lampen/Palmen neu einsortieren (haeuser.js setzt Palmen an den Küstenstreifen)
    for (const l of this.lamps) { const ci = Math.floor(l.x / CH), cj = Math.floor(l.z / CH); if (ci < 0 || cj < 0 || ci >= NC || cj >= NC) continue; const k = ci + NC * cj; let a = this.lb.get(k); if (!a) this.lb.set(k, (a = [])); a.push(l); }
    this.towers = list; this.tw = new Map();
    for (const T of list) {
      const [x0, z0, x1, z1] = T.bb;
      for (let j = Math.max(0, Math.floor(z0 / CH)); j <= Math.min(NC - 1, Math.floor(z1 / CH)); j++)
        for (let i = Math.max(0, Math.floor(x0 / CH)); i <= Math.min(NC - 1, Math.floor(x1 / CH)); i++) {
          const k = i + NC * j; let a = this.tw.get(k); if (!a) this.tw.set(k, (a = [])); a.push(T);
        }
    }
    if (this.pool) for (const w of this.pool) w.postMessage({ towers: list, walk, pave });
    if (this.chunks) for (const c of this.chunks.values()) { c.V = 0; c.req = 0; }
  }
  // Höhe der Asphaltfläche an einem Punkt (NaN = keine)
  paveAt(c, px, pz) {
    const P = this.pave; if (!P) return NaN;
    const f = P.full[c]; if (!isNaN(f)) return f;
    const a = P.part.get(c); if (!a) return NaN;
    const inq = (q) => { let ins = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > pz) !== (q[j][1] > pz) && px < (q[j][0] - q[i][0]) * (pz - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) ins = !ins; return ins; };
    for (const id of a) {
      const p = P.polys[id];
      let ins = inq(p.q);
      if (p.h) for (const h of p.h) if (inq(h)) ins = !ins;   // h: weitere Umrisse, gerade/ungerade (Löcher der Parkplätze unter dem Highway)
      if (ins) return p.y;
    }
    return NaN;
  }
  // weiße Linie auf dem Asphalt (Parkplätze, haeuser.js hwPark)
  paveLine(c, px, pz) {
    const P = this.pave, a = P && P.ln && P.ln.get(c); if (!a) return false;
    for (const id of a) {
      const q = P.lq[id]; let ins = false;
      for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > pz) !== (q[j][1] > pz) && px < (q[j][0] - q[i][0]) * (pz - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) ins = !ins;
      if (ins) return true;
    }
    return false;
  }
  // Hinterhöfe eben (Julius, 2026-12-17): je Zelle Hofhöhe yy und Gewicht yw (1 im Hof, zur Straße hin 0 = Rampe in den
  // Hauslücken); bilinear zwischen den Zellmitten, damit Rampen glatt sind und keine Stufen je Meter entstehen
  yardH(px, pz, t) {
    const P = this.pave; if (!P || !P.yy) return t;
    const fx = px - 0.5, fz = pz - 0.5, gx = Math.floor(fx), gz = Math.floor(fz), u = fx - gx, v = fz - gz;
    if (gx < 0 || gz < 0 || gx >= N - 1 || gz >= N - 1) return t;
    const c = gx + N * gz, K = [c, c + 1, c + N, c + N + 1], wt = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    let w = 0, Y = NaN;
    for (let q = 0; q < 4; q++) { const y = P.yy[K[q]]; if (!isNaN(y)) { Y = y; w += P.yw[K[q]] * wt[q]; } }
    return isNaN(Y) ? t : t + (Y - t) * w;
  }
  initWorkers(make, count) {
    // Fällt ein Worker aus (z. B. von der Seite verboten), baut wieder der Hauptthread
    const fail = () => { if (!this.pool) return; for (const w of this.pool) w.terminate(); this.pool = null; for (const c of this.chunks.values()) c.req = 0; };
    try {
      this.pool = [];
      for (let q = 0; q < count; q++) {
        const wk = make(); wk.busy = false;
        wk.onmessage = (e) => { wk.busy = false; const t0 = performance.now(); this.applyChunk(e.data); window.__mess?.add('Kachel', performance.now() - t0); };
        wk.onerror = fail;
        this.pool.push(wk);
      }
    } catch (e) { this.pool = null; }
  }
  applyChunk(d) {
    const key = d.ci + NC * d.cj, rec = this.chunks.get(key);
    if (!rec || !this.group) return;
    if (rec.g) { this.group.remove(rec.g); disposeG(rec.g); }
    rec.g = this.chunkGroup(d, false); rec.deko = null; rec.V = d.V; if (rec.req === d.V) rec.req = 0;
    this.group.add(rec.g);
  }
  updateStreaming(group, x, z, r, budgetMs = 6) {
    this.group = group;
    const keep = r + 48, need = [];
    const [nah, fern] = this.lodAb, lod = (dd) => dd <= nah ? VX : dd <= fern ? 8 : 4;
    const d = (cx, cz) => Math.hypot(Math.max(cx - x, 0, x - cx - CH), Math.max(cz - z, 0, z - cz - CH));
    for (const [k, c] of this.chunks) if (d(c.cx, c.cz) > keep) {
      if (c.g) { group.remove(c.g); disposeG(c.g); }
      this.chunks.delete(k);
    }
    const i0 = Math.max(0, Math.floor((x - r) / CH)), i1 = Math.min(NC - 1, Math.floor((x + r) / CH));
    const j0 = Math.max(0, Math.floor((z - r) / CH)), j1 = Math.min(NC - 1, Math.floor((z + r) / CH));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dd = d(i * CH, j * CH); if (dd > r) continue;
      const rec = this.chunks.get(i + NC * j), V = lod(dd);
      if (!rec || (rec.V !== V && rec.req !== V)) need.push([dd + (rec && rec.g ? 200 : 0), i, j, V]);
    }
    need.sort((a, b) => a[0] - b[0]);
    const sync = budgetMs >= 1e8 || !this.pool;
    const t0 = performance.now(); let n = 0;
    for (const [dd, i, j, V] of need) {
      const key = i + NC * j;
      let rec = this.chunks.get(key);
      if (!rec) this.chunks.set(key, (rec = { cx: i * CH, cz: j * CH, g: null, V: 0, req: 0 }));
      if (sync) {
        if (!(budgetMs >= 1e8) && n && performance.now() - t0 > budgetMs) break;
        rec.req = V; this.applyChunk(this.chunkData(i, j, V)); n++;
      } else {
        const wk = this.pool.find((w) => !w.busy); if (!wk) break;
        wk.busy = true; rec.req = V; wk.postMessage({ ci: i, cj: j, V }); n++;
      }
    }
    let todo = 0; for (const c of this.chunks.values()) if (c.req) todo++;
    return need.length - n + todo;
  }

  // Draufsicht (2 m pro Pixel) für die Minikarte
  minimap() {
    const S = N / 2, img = new Uint8ClampedArray(S * S * 4);
    for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
      const c = x * 2 + N * z * 2, o = (x + S * z) * 4;
      let col = PALETTE[this.surf[c]]?.color ?? 0x5fa83b;
      if (this.wat[c]) col = 0x2a6f9e;
      if (this.foot[c]) col = 0xb3aea4;
      if (this.gcnt[c]) col = 0x55575c;
      if (this.dcnt[c]) col = 0x3a3c40;
      const hm = this.house && (this.house[c] || this.house[c + 1] || this.house[c + N] || this.house[c + N + 1]);
      if (hm) col = [0, 0x9edc8e, 0x3f9b4a, 0x1f5a2c, 0x4d4f54][hm];
      const sh = 0.85 + (this.th[c] - G) * 0.02;
      img[o] = ((col >> 16) & 255) * sh; img[o + 1] = ((col >> 8) & 255) * sh; img[o + 2] = (col & 255) * sh; img[o + 3] = 255;
    }
    return { w: S, h: S, data: img };
  }
}

// Polygon (Ecken [x, z, U, W, h]) auf die Seite Feld[idx]·sg ≤ 0 beschneiden; liefert auch die Schnittkanten
function clipF(poly, idx, sg) {
  const out = [], cuts = [], n = poly.length;
  let exitP = null, firstEnter = null;
  for (let q = 0; q < n; q++) {
    const A = poly[q], Bv = poly[(q + 1) % n], a = A[idx] * sg, b = Bv[idx] * sg, inA = a <= 0, inB = b <= 0;
    if (inA !== inB) {
      const t = a / (a - b), I = A.map((v, r) => v + (Bv[r] - v) * t);
      I[idx] = 0; out.push(I);
      if (inA) exitP = I;
      else if (exitP) { cuts.push([exitP, I]); exitP = null; } else firstEnter = I;
    }
    if (inB) out.push(Bv);
  }
  if (exitP && firstEnter) cuts.push([exitP, firstEnter]);
  return { out, cuts };
}
function segX(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, p: [a[0] + r[0] * t, a[1] + r[1] * t] };
}
function lerpP(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
