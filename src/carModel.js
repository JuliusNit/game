// Baut das Auto aus feinen Voxeln (0,125 m). Optik hängt vom Tuning ab.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { beamTexture } from './effects.js';

export const VS = 0.125;          // Voxelgröße Auto
export const WHEEL_R = 0.4375;    // Radius (3,5 Voxel)
const REAR_Z = 8, FRONT_Z = 29;   // Achsen (in Voxel-Koordinaten)
export const WHEELBASE = (FRONT_Z - REAR_Z) * VS; // 2,625 m
const GX = 18, GY = 14, GZ = 38;
const Z_CENTER = (REAR_Z + FRONT_Z) / 2;

const C = { PAINT: 1, TRIM: 2, GLASS: 3, HEAD: 4, TAIL: 5, GRILLE: 6, CHROME: 7, WHITE: 8, BLUE: 9, RED: 10,
  TIRE: 11, RIM: 12, HUB: 13, PAINT2: 14, BLINK: 15, PLATE: 16, INTERIOR: 17, TAIL2: 18, CARBON: 19 };

function shade(hex, f) {
  const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex();
}

export function buildCarModel(st, { police = false, traffic = false } = {}) {
  const paint = police ? 0x15171a : st.paint;
  const pal = [];
  pal[C.PAINT] = { color: paint, jitter: 0.03 };
  pal[C.PAINT2] = { color: shade(paint, 0.72), jitter: 0.03 };
  pal[C.TRIM] = { color: 0x1b1d20, jitter: 0.05 };
  pal[C.CARBON] = { color: 0x24262a, jitter: 0.14 };
  pal[C.GLASS] = { color: 0x1c3046, jitter: 0.08 };
  pal[C.INTERIOR] = { color: 0x2a2420, jitter: 0.1 };
  pal[C.HEAD] = { color: police || traffic ? 0xfff3d6 : st.light.color, group: 'glow', jitter: 0 };
  pal[C.TAIL] = { color: 0xd01818, group: 'glow', jitter: 0 };
  pal[C.TAIL2] = { color: 0x8a1010, jitter: 0.05 };
  pal[C.BLINK] = { color: 0xff9a1f, group: 'glow', jitter: 0 };
  pal[C.GRILLE] = { color: 0x0e0f10, jitter: 0.06 };
  pal[C.CHROME] = { color: 0xc4c8ce, jitter: 0.05 };
  pal[C.WHITE] = { color: 0xf2f2f2, jitter: 0.03 };
  pal[C.PLATE] = { color: 0xe8e8e0, jitter: 0.02 };
  pal[C.BLUE] = { color: 0x1e6bff, group: 'glow', jitter: 0 };
  pal[C.RED] = { color: 0xff2020, group: 'glow', jitter: 0 };
  pal[C.TIRE] = { color: 0x161616, jitter: 0.06 };
  pal[C.RIM] = { color: st.wide ? 0xd4af37 : st.lip ? 0x3a3d42 : 0xb4bac2, jitter: 0.05 };
  pal[C.HUB] = { color: 0x55595f, jitter: 0.05 };

  const g = new VoxGrid(GX, GY, GZ);
  const upper = police ? C.WHITE : C.PAINT;
  const X0 = 1, X1 = 16;
  const wcY = WHEEL_R / VS - st.rideHeight / VS; // Radmitte im Karosserie-Gitter
  const archDist = (y, z) => Math.min(...[REAR_Z, FRONT_Z].map((wz) => Math.hypot(z + 0.5 - wz, y + 0.5 - wcY)));

  // Unterbau mit abfallender Motorhaube und Heck
  for (let z = 1; z <= 36; z++) {
    let top = 5;
    if (z >= 31) top = 5 - Math.floor((z - 30) / 2.5);
    if (z <= 3) top = 4;
    for (let x = X0; x <= X1; x++) for (let y = 1; y <= top; y++) {
      const edgeX = x === X0 || x === X1;
      if (edgeX && y === top && (z <= 2 || z >= 35)) continue;
      if ((z === 1 || z === 36) && edgeX && y >= top - 1) continue;
      g.set(x, y, z, y >= 4 ? upper : C.PAINT);
    }
  }
  // Radhäuser
  for (let x = X0; x <= X1; x++) for (let y = 0; y < 9; y++) for (let z = 0; z < GZ; z++) {
    if (archDist(y, z) < (x <= X0 + 2 || x >= X1 - 2 ? 4.3 : 3.9)) g.set(x, y, z, 0);
  }
  // Sicke, Türfugen, Griffe
  for (let z = 5; z <= 32; z++) for (const x of [X0, X1]) if (g.get(x, 3, z)) g.set(x, 3, z, C.PAINT2);
  for (const z of [13, 22]) for (let y = 2; y <= 5; y++) for (const x of [X0, X1]) if (g.get(x, y, z)) g.set(x, y, z, C.TRIM);
  for (const z of [15, 20]) { g.set(X0, 5, z, C.CHROME); g.set(X1, 5, z, C.CHROME); }

  // Kabine mit schrägen Scheiben
  const cabTop = (z) => ({ 11: 7, 12: 8, 13: 9, 14: 10, 23: 10, 24: 9, 25: 8, 26: 7 }[z] ?? (z > 14 && z < 23 ? 11 : 0));
  for (let z = 11; z <= 26; z++) {
    const ct = cabTop(z);
    for (let x = 2; x <= 15; x++) for (let y = 6; y < ct; y++) {
      let id = C.INTERIOR;
      const side = x === 2 || x === 15;
      const topRow = y === ct - 1;
      if (z >= 23 || z <= 14) id = side ? upper : C.GLASS;
      else if (topRow) id = upper;
      else if (side) id = z === 18 || z === 19 ? upper : C.GLASS;
      if (side && topRow) id = upper;
      g.set(x, y, z, id);
    }
  }
  // Spiegel
  g.box(0, 6, 23, 1, 6, 23, upper); g.box(16, 6, 23, 17, 6, 23, upper);
  // Front
  const fz = 36;
  g.box(2, 3, fz, 4, 3, fz, C.HEAD); g.box(13, 3, fz, 15, 3, fz, C.HEAD);
  g.set(2, 2, fz, C.BLINK); g.set(15, 2, fz, C.BLINK);
  g.box(6, 2, fz, 11, 3, fz, C.GRILLE);
  g.box(X0, 1, fz, X1, 1, fz, C.TRIM);
  g.box(7, 1, fz + 1, 10, 1, fz + 1, C.PLATE);
  // Heck
  g.box(1, 3, 1, 4, 3, 1, C.TAIL); g.box(13, 3, 1, 16, 3, 1, C.TAIL);
  g.box(5, 3, 1, 12, 3, 1, C.TAIL2);
  g.box(7, 2, 0, 10, 2, 0, C.PLATE);
  g.box(X0, 1, 1, X1, 1, 1, C.TRIM);

  // Tuning-Optik
  if (st.scoop) { g.box(6, 5, 26, 11, 5, 30, C.TRIM); g.box(7, 5, 30, 10, 5, 30, C.GRILLE); }
  if (st.lip) { g.box(X0, 0, 34, X1, 0, 37, C.CARBON); g.box(X0, 0, 1, X1, 0, 2, C.CARBON); }
  if (st.skirts) for (const x of [0, 17]) g.box(x, 0, 12, x, 1, 24, C.CARBON);
  if (st.wide) {
    for (const x of [0, 17]) for (let y = 1; y < 9; y++) for (let z = 0; z < GZ; z++) {
      const d = archDist(y, z);
      if (d > 4.3 && d < 5.6 && y + 0.5 > wcY - 1) g.set(x, y, z, C.PAINT);
    }
  }
  if (st.wing) {
    g.box(3, 5, 3, 3, 7, 3, C.CARBON); g.box(14, 5, 3, 14, 7, 3, C.CARBON);
    g.box(1, 8, 1, 16, 8, 4, C.CARBON);
    g.box(1, 7, 1, 1, 9, 4, upper); g.box(16, 7, 1, 16, 9, 4, upper);
  } else if (!police && !traffic) {
    g.box(3, 5, 1, 14, 5, 2, C.PAINT2);
  }
  // Auspuff
  g.set(3, 1, 0, C.CHROME); g.set(4, 1, 0, C.CHROME);
  if (st.turbo || st.cyl === 8) { g.set(13, 1, 0, C.CHROME); g.set(14, 1, 0, C.CHROME); }
  if (police) {
    for (let z = 12; z <= 24; z++) for (let y = 2; y <= 5; y++) for (const x of [X0, X1]) {
      const v = g.get(x, y, z); if (v && v !== C.TRIM && v !== C.CHROME) g.set(x, y, z, C.WHITE);
    }
  }

  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = st.rideHeight;
  group.add(body);
  const offset = [-GX / 2 * VS, 0, -Z_CENTER * VS];
  body.add(geometriesToGroup(g.mesh(pal, VS, offset), { receiveShadow: false }));

  // Räder: runde Reifen + Felge mit Speichen
  const wheelGeo = (outerX) => {
    const wg = new VoxGrid(3, 7, 7);
    for (let y = 0; y < 7; y++) for (let z = 0; z < 7; z++) {
      const r = Math.hypot(y - 3, z - 3);
      if (r > 3.45) continue;
      for (let x = 0; x < 3; x++) {
        let id = C.TIRE;
        if (x === outerX && r < 2.3) {
          const spoke = y === 3 || z === 3 || Math.abs(y - 3) === Math.abs(z - 3);
          id = r < 0.8 ? C.HUB : spoke || r > 1.8 ? C.RIM : C.TRIM;
        }
        wg.set(x, y, z, id);
      }
    }
    return wg.mesh(pal, VS, [-1.5 * VS, -3.5 * VS, -3.5 * VS]);
  };
  const geoL = wheelGeo(2), geoR = wheelGeo(0);
  const wheels = [];
  const wheelX = st.wide ? 1.0 : 0.86;
  for (const [wz, front] of [[FRONT_Z, true], [REAR_Z, false]]) for (const side of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * wheelX, WHEEL_R, (wz - Z_CENTER) * VS);
    const spin = geometriesToGroup(side > 0 ? geoL : geoR, { receiveShadow: false });
    pivot.add(spin);
    group.add(pivot);
    wheels.push({ pivot, spin, front });
  }

  // Lichter (Verkehr bekommt keine echten Lichtquellen – spart Leistung)
  let headlight;
  if (!traffic) {
    headlight = new THREE.SpotLight(police ? 0xfff3d6 : st.light.color, police ? 60 : st.light.intensity, police ? 60 : st.light.range, 0.55, 0.6, 1.2);
    headlight.position.set(0, 0.6, 2.3);
    headlight.target.position.set(0, -0.6, 14);
    body.add(headlight, headlight.target);
  } else headlight = new THREE.Object3D();

  let underglow = null;
  if (!police && !traffic && st.underglow) {
    const mat = new THREE.MeshBasicMaterial({ color: st.neon, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.4), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0.04;
    group.add(plane);
    const pl = new THREE.PointLight(st.neon, 8, 6, 1.5);
    pl.position.y = 0.15;
    group.add(pl);
    underglow = { plane, light: pl };
  }

  let lightbar = null;
  if (police) {
    const lb = new VoxGrid(GX, GY, GZ); lb.box(4, 11, 17, 7, 11, 18, C.BLUE);
    const lr = new VoxGrid(GX, GY, GZ); lr.box(10, 11, 17, 13, 11, 18, C.RED);
    const base = new VoxGrid(GX, GY, GZ); base.box(8, 11, 17, 9, 11, 18, C.TRIM);
    const blue = geometriesToGroup(lb.mesh(pal, VS, offset), { castShadow: false });
    const red = geometriesToGroup(lr.mesh(pal, VS, offset), { castShadow: false });
    body.add(blue, red, geometriesToGroup(base.mesh(pal, VS, offset)));
    lightbar = { blue, red };
  }

  // Lichtkegel auf der Straße (nachts sichtbar)
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTexture(), color: police || traffic ? 0xfff3d6 : st.light.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(5, 14), beamMat);
  beam.rotation.set(-Math.PI / 2, 0, Math.PI); beam.position.set(0, 0.05, 9.2);
  beam.visible = false;
  group.add(beam);

  return { group, body, wheels, headlight, underglow, lightbar, beam };
}
