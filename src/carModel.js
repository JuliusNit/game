// Baut das Auto aus kleinen Voxeln (0,25 m). Optik hängt vom Tuning ab.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';

export const VS = 0.25;           // Voxelgröße Auto
export const WHEEL_R = 0.375;     // Radius (1,5 Voxel)
export const WHEELBASE = 11 * VS; // 2,75 m
const GX = 10, GY = 8, GZ = 20;
const REAR_Z = 4.5, FRONT_Z = 15.5;

const C = { PAINT: 1, TRIM: 2, GLASS: 3, HEAD: 4, TAIL: 5, GRILLE: 6, CHROME: 7, WHITE: 8, BLUE: 9, RED: 10, TIRE: 11, RIM: 12 };

export function buildCarModel(st, { police = false } = {}) {
  const pal = [];
  pal[C.PAINT] = { color: police ? 0x15171a : st.paint, jitter: 0.04 };
  pal[C.TRIM] = { color: 0x1b1d20, jitter: 0.05 };
  pal[C.GLASS] = { color: 0x1f3347, jitter: 0.06 };
  pal[C.HEAD] = { color: police ? 0xfff3d6 : st.light.color, group: 'glow', jitter: 0 };
  pal[C.TAIL] = { color: 0xd01818, group: 'glow', jitter: 0 };
  pal[C.GRILLE] = { color: 0x0e0f10, jitter: 0.05 };
  pal[C.CHROME] = { color: 0xb8bcc2, jitter: 0.05 };
  pal[C.WHITE] = { color: 0xf2f2f2, jitter: 0.03 };
  pal[C.BLUE] = { color: 0x1e6bff, group: 'glow', jitter: 0 };
  pal[C.RED] = { color: 0xff2020, group: 'glow', jitter: 0 };
  pal[C.TIRE] = { color: 0x151515, jitter: 0.08 };
  pal[C.RIM] = { color: st.wide ? 0xd4af37 : 0xaab0b8, jitter: 0.04 };

  const g = new VoxGrid(GX, GY, GZ);
  const upper = police ? C.WHITE : C.PAINT;
  // Unterbau
  g.box(1, 0, 1, 8, 1, 18, C.PAINT);
  g.box(1, 2, 1, 8, 2, 18, upper);
  // Radhäuser ausschneiden
  for (const wz of [REAR_Z, FRONT_Z]) for (const x of [1, 8]) g.box(x, 0, wz - 1.5, x, 1, wz + 1.5, 0);
  // Front: Scheinwerfer + Grill
  g.box(3, 1, 18, 6, 1, 18, C.GRILLE);
  g.box(1, 1, 18, 2, 1, 18, C.HEAD); g.box(7, 1, 18, 8, 1, 18, C.HEAD);
  // Heck: Rückleuchten
  g.box(1, 2, 1, 2, 2, 1, C.TAIL); g.box(7, 2, 1, 8, 2, 1, C.TAIL);
  g.box(3, 1, 1, 6, 1, 1, C.TRIM);
  // Kabine
  g.box(2, 3, 5, 7, 4, 11, upper);
  g.box(3, 3, 11, 6, 4, 11, C.GLASS);  // Frontscheibe
  g.box(3, 3, 5, 6, 4, 5, C.GLASS);    // Heckscheibe
  g.box(2, 3, 6, 2, 4, 10, C.GLASS); g.box(7, 3, 6, 7, 4, 10, C.GLASS); // Seitenscheiben
  g.set(2, 3, 8, upper); g.set(2, 4, 8, upper); g.set(7, 3, 8, upper); g.set(7, 4, 8, upper); // B-Säule
  g.box(2, 5, 6, 7, 5, 10, upper);     // Dach
  if (police) {
    g.box(1, 1, 7, 1, 2, 11, C.WHITE); g.box(8, 1, 7, 8, 2, 11, C.WHITE);
  }
  // Tuning-Optik
  if (st.scoop) g.box(4, 3, 13, 5, 3, 15, C.TRIM);
  if (st.lip) g.box(1, 0, 19, 8, 0, 19, C.TRIM);
  if (st.skirts) { g.box(0, 0, 7, 0, 0, 12, C.TRIM); g.box(9, 0, 7, 9, 0, 12, C.TRIM); }
  if (st.wide) {
    for (const wz of [REAR_Z, FRONT_Z]) for (const x of [0, 9]) {
      g.box(x, 2, wz - 2.5, x, 2, wz + 2.5, C.PAINT);
      g.set(x, 1, wz - 2.5, C.PAINT); g.set(x, 1, wz + 2.5, C.PAINT);
    }
  }
  if (st.wing) {
    g.set(2, 3, 2, C.TRIM); g.set(7, 3, 2, C.TRIM);
    g.box(1, 4, 1, 8, 4, 2, C.TRIM);
    g.box(1, 5, 1, 1, 5, 2, C.PAINT); g.box(8, 5, 1, 8, 5, 2, C.PAINT);
  }
  // Auspuff
  g.set(2, 0, 0, C.CHROME);
  if (st.turbo || st.cyl === 8) g.set(7, 0, 0, C.CHROME);

  const group = new THREE.Group();          // Position = Boden unter Fahrzeugmitte
  const body = new THREE.Group();           // wankt/nickt
  body.position.y = st.rideHeight;
  group.add(body);
  const offset = [-GX / 2 * VS, 0, -GZ / 2 * VS];
  const bodyMesh = geometriesToGroup(g.mesh(pal, VS, offset), { receiveShadow: false });
  body.add(bodyMesh);

  // Räder
  const wg = new VoxGrid(2, 3, 3);
  wg.box(0, 0, 0, 1, 2, 2, C.TIRE);
  const wheelGeoL = wg.mesh(pal, VS, [-VS, -1.5 * VS, -1.5 * VS]);
  const wheels = [];
  const wheelX = (st.wide ? 4.5 : 4) * VS;
  for (const [wz, front] of [[FRONT_Z, true], [REAR_Z, false]]) for (const side of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * wheelX, WHEEL_R, (wz - GZ / 2) * VS);
    const spin = geometriesToGroup(wheelGeoL, { receiveShadow: false });
    // Felge
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.06, VS * 1.2, VS * 1.2), new THREE.MeshLambertMaterial({ color: pal[C.RIM].color }));
    rim.position.x = side * (VS + 0.01);
    spin.add(rim);
    pivot.add(spin);
    group.add(pivot);
    wheels.push({ pivot, spin, front });
  }

  // Lichter
  const headlight = new THREE.SpotLight(police ? 0xfff3d6 : st.light.color, police ? 60 : st.light.intensity, police ? 60 : st.light.range, 0.55, 0.6, 1.2);
  headlight.position.set(0, 0.7, 2.4);
  headlight.target.position.set(0, -0.5, 14);
  body.add(headlight, headlight.target);

  let underglow = null;
  if (!police && st.underglow) {
    const mat = new THREE.MeshBasicMaterial({ color: st.neon, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), mat);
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
    const lb = new VoxGrid(GX, GY, GZ);
    lb.box(2, 6, 8, 3, 6, 8, C.BLUE);
    const lr = new VoxGrid(GX, GY, GZ);
    lr.box(6, 6, 8, 7, 6, 8, C.RED);
    const blue = geometriesToGroup(lb.mesh(pal, VS, offset), { castShadow: false });
    const red = geometriesToGroup(lr.mesh(pal, VS, offset), { castShadow: false });
    body.add(blue, red);
    lightbar = { blue, red };
  }

  return { group, body, wheels, headlight, underglow, lightbar };
}
