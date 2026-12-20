// Zwei-Säulen-Hebebühne in 24 Voxeln/m (wie die Garage): Säulen fest, Schlitten fährt hoch, vier Tragarme schwenken unter das Auto.
// setHeight(h): Oberkante der Gummiteller in m. setSwing(s): 0 = Arme eingeklappt (Auto kann durchfahren), 1 = unter dem Auto.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';

const V = 1 / 24;
const PAL = [, { color: 0x2f5d9e, jitter: 0.03 }, { color: 0x8d949b, jitter: 0.04 }, { color: 0x2b2e33, jitter: 0.04 }, { color: 0xd9b22b, jitter: 0.03 }, { color: 0x1c1d20, jitter: 0.02 }];
const mesh = (g, off) => geometriesToGroup(g.mesh(PAL, V, off), { castShadow: true });

export function buildLift(W, { padZ = 1.0, height = 3.3 } = {}) {
  const group = new THREE.Group();
  const half = Math.ceil((W / 2 + 0.42) / V);               // Säulen-Innenkante in Voxeln von der Mitte
  const ny = Math.ceil(height / V);
  // Säulen (fest)
  const sg = new VoxGrid(half * 2 + 9, ny, 18), cz = 9;
  for (const sx of [-1, 1]) {
    const px0 = sx < 0 ? 0 : half * 2;
    sg.box(px0, 0, cz - 7, px0 + 8, 1, cz + 7, 3);              // Fußplatte 37 × 62 cm
    sg.box(px0 + 2, 2, cz - 3, px0 + 6, ny - 2, cz + 2, 1);      // Säule 21 × 25 cm
    sg.box(px0, ny - 1, cz - 4, px0 + 8, ny - 1, cz + 3, 1);     // Kopf
    sg.box(px0 + 3, 2, cz + 3, px0 + 5, ny - 2, cz + 3, 2);      // Führung (Stahl)
    sg.box(sx < 0 ? px0 + 8 : px0 - 1, 2, cz - 2, sx < 0 ? px0 + 9 : px0, 3, cz, 4); // gelbe Warnkante
  }
  group.add(mesh(sg, [-(half + 4.5) * V, 0, -cz * V]));
  // Schlitten + Arme je Seite (fahren hoch)
  const carriage = new THREE.Group(); group.add(carriage);
  const arms = [];
  const xs = (half - 3) * V;                                     // Drehpunkt der Arme an der Säulen-Innenseite
  for (const sx of [-1, 1]) {
    const cg = new VoxGrid(9, 6, 9);
    cg.box(0, 0, 0, 8, 5, 8, 2);
    const c = mesh(cg, [-4.5 * V, -6 * V, -4.5 * V]); c.position.x = sx * (half + 0.75) * V; carriage.add(c);
    for (const dz of [-1, 1]) {
      const tx = sx * (W / 2 - 0.22), tz = dz * padZ;            // Gummiteller unter dem Schweller
      const len = Math.hypot(tx - sx * xs, tz), n = Math.round(len / V);
      const ag = new VoxGrid(n + 2, 4, 5);
      ag.box(0, 0, 0, n + 1, 2, 4, 2);                           // Arm 12 × 21 cm
      ag.box(n - 2, 3, 0, n + 1, 3, 4, 5);                       // Gummiteller oben
      const pivot = new THREE.Group(); pivot.position.set(sx * xs, 0, 0);
      const m = mesh(ag, [-V, -4 * V, -2.5 * V]); pivot.add(m); carriage.add(pivot);
      const inYaw = Math.atan2(-tz, tx - sx * xs);               // Richtung zum Teller (lokale +x)
      const outYaw = Math.atan2(-dz, 0);                         // eingeklappt: parallel zum Auto, nach vorn/hinten
      arms.push({ pivot, inYaw, outYaw });
    }
  }
  const api = {
    group, W,
    setHeight(h) { carriage.position.y = h; },
    setSwing(s) { for (const a of arms) a.pivot.rotation.y = a.outYaw + (a.inYaw - a.outYaw) * s; },
  };
  api.setHeight(0.15); api.setSwing(1);
  return api;
}
