// Einfacher Stadtverkehr: Autos fahren auf den Fahrspuren des Straßenrasters
// und biegen an Kreuzungen zufällig ab (kinematisch, ohne volle Physik).
import { ROADS } from './world.js';
import { buildCarModel } from './carModel.js';
import { computeStats, defaultState } from './tuning.js';

const LANE = 2;
const COLORS = [0xd8d8d0, 0x2b2f36, 0x6b7c8f, 0x8a2b2b, 0x2d5a8a, 0xc9a24a, 0x3d6b46, 0xe0e0e0, 0x704a8a, 0xb0b4b8];
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// Spurpunkt: auf Straße (axis, R) in Richtung dir bei Längskoordinate s
function lanePoint(axis, R, dir, s) {
  // Rechtsverkehr: in +x-Richtung liegt die rechte Spur bei z = R + LANE
  if (axis === 'x') return { x: s, z: R + dir * LANE };
  return { x: R - dir * LANE, z: s };
}

export class Traffic {
  constructor(scene, world, count = 14) {
    this.scene = scene; this.world = world; this.cars = [];
    const base = computeStats(defaultState());
    for (let i = 0; i < count; i++) {
      const st = { ...base, paint: COLORS[i % COLORS.length], rideHeight: 0.22, wide: false, lip: false, skirts: false, wing: false, scoop: false, turbo: false };
      const model = buildCarModel(st, { traffic: true });
      scene.add(model.group);
      const axis = i % 2 ? 'x' : 'z';
      const R = ROADS[(i * 3) % ROADS.length];
      const dir = i % 4 < 2 ? 1 : -1;
      const s = 50 + ((i * 37) % 150);
      const c = { model, axis, R, dir, speed: 0, max: 8 + (i % 4) * 1.3, wait: 0, wheel: 0 };
      const p = lanePoint(axis, R, dir, s);
      c.x = p.x; c.z = p.z; c.y = world.topAt(c.x, c.z);
      c.heading = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
      this.planNext(c, s);
      this.cars.push(c);
    }
  }

  // nächste Kreuzung bestimmen und Wegpunkte (Einfahrt, Ausfahrt) planen
  planNext(c, s) {
    const ahead = ROADS.filter((r) => (r - s) * c.dir > 5.5).sort((a, b) => (a - b) * c.dir);
    if (!ahead.length) { // Ende der Straße: umdrehen auf Gegenspur
      c.dir *= -1;
      const p = lanePoint(c.axis, c.R, c.dir, s);
      c.path = [p];
      c.after = () => this.planNext(c, s);
      return;
    }
    const I = ahead[0];
    const entry = lanePoint(c.axis, c.R, c.dir, I - c.dir * 6);
    // Optionen: geradeaus (wenn es weitergeht), links/rechts
    const opts = [];
    if (ROADS.some((r) => (r - I) * c.dir > 5)) opts.push('straight', 'straight');
    for (const d2 of [1, -1]) if (ROADS.some((r) => (r - c.R) * d2 > 5)) opts.push(d2);
    const ch = opts[Math.floor(Math.random() * opts.length)];
    if (ch === 'straight' || ch === undefined) {
      const exit = lanePoint(c.axis, c.R, c.dir, I + c.dir * 6);
      c.path = [entry, exit];
      c.after = () => this.planNext(c, I + c.dir * 6);
    } else {
      const naxis = c.axis === 'x' ? 'z' : 'x';
      const exit = lanePoint(naxis, I, ch, c.R + ch * 6);
      const mid = lanePoint(naxis, I, ch, c.R);
      const midIn = lanePoint(c.axis, c.R, c.dir, I);
      c.path = [entry, { x: (midIn.x + mid.x) / 2, z: (midIn.z + mid.z) / 2 }, exit];
      c.after = () => { c.axis = naxis; c.R = I; c.dir = ch; this.planNext(c, naxis === 'x' ? exit.x : exit.z); };
    }
  }

  update(dt, player, night) {
    for (const c of this.cars) {
      if (!c.path.length) c.after();
      const tgt = c.path[0];
      const dx = tgt.x - c.x, dz = tgt.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.2) { c.path.shift(); continue; }
      // vor Hindernissen (Spieler, andere Autos) bremsen
      const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
      let blocked = false;
      const check = (ox, oz, r) => {
        const rx = ox - c.x, rz = oz - c.z;
        const along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
        if (along > 0 && along < r && side < 2.2) blocked = true;
      };
      check(player.x, player.z, 9);
      for (const o of this.cars) if (o !== c) check(o.x, o.z, 7);
      if (c.wait > 0) { c.wait -= dt; blocked = true; }
      const target = blocked ? 0 : c.max * (c.path.length > 1 && d < 8 ? 0.6 : 1);
      c.speed += Math.max(-12 * dt, Math.min(4 * dt, target - c.speed));
      const want = Math.atan2(dx, dz);
      c.heading += wrap(want - c.heading) * Math.min(1, dt * 5);
      c.x += Math.sin(c.heading) * c.speed * dt;
      c.z += Math.cos(c.heading) * c.speed * dt;
      const ty = this.world.topAt(c.x, c.z);
      if (ty < c.y + 1.1) c.y += (ty - c.y) * Math.min(1, dt * 10);
      c.wheel += c.speed * dt / 0.4375;
      const m = c.model;
      m.group.position.set(c.x, c.y, c.z);
      m.group.rotation.set(0, c.heading, 0);
      for (const w of m.wheels) w.spin.rotation.x = c.wheel;
      m.beam.visible = night;
    }
  }

  // einfache Kollision mit dem Spieler: Spieler wird abgestoßen, Verkehr hält kurz an
  collide(player, onHit) {
    for (const c of this.cars) {
      const dx = player.x - c.x, dz = player.z - c.z, d = Math.hypot(dx, dz);
      if (d < 2.7 && d > 0.01) {
        const nx = dx / d, nz = dz / d;
        player.x += nx * (2.7 - d); player.z += nz * (2.7 - d);
        const s = Math.sin(player.heading), co = Math.cos(player.heading);
        let wx = player.vx * s + player.vy * co, wz = player.vx * co - player.vy * s;
        const rel = wx * nx + wz * nz;
        if (rel < 0) {
          wx -= nx * rel * 1.5; wz -= nz * rel * 1.5;
          player.vx = wx * s + wz * co; player.vy = wx * co - wz * s;
          c.wait = 2.5; c.speed = 0;
          onHit(-rel);
        }
      }
    }
  }
}
