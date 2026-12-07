// Verkehr: Stadtautos fahren auf den Spuren des Rasters (vierspurige Achsen: zwei Spuren
// je Richtung), halten an roten Ampeln und biegen zufällig ab. Highway-Autos fahren den Ring.
import { ROADS, ROADW } from './world.js';
import { buildCarModel } from './carModel.js';
import { computeStats, defaultState } from './tuning.js';
import { pathAt } from './worldfx.js';

const COLORS = [0xd8d8d0, 0x2b2f36, 0x6b7c8f, 0x8a2b2b, 0x2d5a8a, 0xc9a24a, 0x3d6b46, 0xe0e0e0, 0x704a8a, 0xb0b4b8, 0x1e1e1e, 0xb8c4cc];
const BODIES = ['kompakt', 'limo', 'kompakt', 'van', 'kombi', 'limo'];
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// Spurversatz (rechts): normale Straßen 2 m, vierspurige 1,75 m (innen) oder 5,25 m (außen)
const laneOff = (R, lane) => ROADW[R] === 7 ? (lane ? 5.2 : 1.8) : 2;
function lanePoint(axis, R, dir, s, lane) {
  const o = laneOff(R, lane);
  if (axis === 'x') return { x: s, z: R + dir * o };
  return { x: R - dir * o, z: s };
}

export class Traffic {
  constructor(scene, world, count = 30, hwCount = 14, lights = null) {
    this.scene = scene; this.world = world; this.cars = []; this.lights = lights;
    const base = computeStats(defaultState());
    const mk = (i) => {
      const st = { ...base, paint: COLORS[i % COLORS.length], rideHeight: 0.22, wide: false, lip: false, skirts: false, wing: false, scoop: false, turbo: false, body: BODIES[i % BODIES.length] };
      const model = buildCarModel(st, { traffic: true });
      scene.add(model.group);
      return model;
    };
    for (let i = 0; i < count; i++) {
      const model = mk(i);
      const axis = i % 2 ? 'x' : 'z';
      const R = ROADS[(i * 3) % ROADS.length];
      const dir = i % 4 < 2 ? 1 : -1;
      const lane = ROADW[R] === 7 ? i % 2 : 0;
      const s = ROADS[0] + 10 + ((i * 37) % (ROADS[ROADS.length - 1] - ROADS[0] - 20));
      const c = { model, mode: 'grid', axis, R, dir, lane, speed: 0, max: 8 + (i % 4) * 1.3, wait: 0, wheel: 0 };
      const p = lanePoint(axis, R, dir, s, lane);
      c.x = p.x; c.z = p.z; c.y = world.topAt(c.x, c.z);
      c.heading = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
      this.planNext(c, s);
      this.cars.push(c);
    }
    const hw = world.hwPath;
    for (let i = 0; i < hwCount; i++) {
      const model = mk(i + 5);
      const dir = i % 2 ? 1 : -1;
      const lane = (i >> 1) % 2 ? 5.4 : 1.9;
      const c = { model, mode: 'hw', dir, off: lane * dir, s: (i / hwCount) * hw.len, speed: 20, max: lane > 3 ? 21 + (i % 3) * 2 : 26 + (i % 3) * 2, wait: 0, wheel: 0 };
      const p = pathAt(hw, c.s);
      c.x = p.x + p.nx * c.off; c.z = p.z + p.nz * c.off; c.y = p.y; c.heading = Math.atan2(p.tx * dir, p.tz * dir);
      this.cars.push(c);
    }
  }

  // nächste Kreuzung bestimmen und Wegpunkte (Halt, Einfahrt, Ausfahrt) planen
  planNext(c, s) {
    const ahead = ROADS.filter((r) => (r - s) * c.dir > ROADW[r] + 1.5).sort((a, b) => (a - b) * c.dir);
    c.stop = null;
    if (!ahead.length) {
      c.dir *= -1;
      c.path = [lanePoint(c.axis, c.R, c.dir, s, c.lane)];
      c.after = () => this.planNext(c, s);
      return;
    }
    const I = ahead[0], hI = ROADW[I];
    const entry = lanePoint(c.axis, c.R, c.dir, I - c.dir * (hI + 2), c.lane);
    const opts = [];
    if (ROADS.some((r) => (r - I) * c.dir > 5)) opts.push('straight', 'straight');
    for (const d2 of [1, -1]) if (ROADS.some((r) => (r - c.R) * d2 > 5)) opts.push(d2);
    let ch = opts[Math.floor(Math.random() * opts.length)];
    // äußere Spur biegt nicht links ab, innere nicht rechts (grob)
    const inter = this.world.intersections.find((it) => (c.axis === 'x' ? it.x === I && it.z === c.R : it.x === c.R && it.z === I));
    c.stop = { p: entry, inter, axis: c.axis };
    if (ch === 'straight' || ch === undefined) {
      const exit = lanePoint(c.axis, c.R, c.dir, I + c.dir * (hI + 2), c.lane);
      c.path = [entry, exit];
      c.after = () => this.planNext(c, I + c.dir * (hI + 2));
    } else {
      const naxis = c.axis === 'x' ? 'z' : 'x';
      const nlane = ROADW[I] === 7 ? (ch === c.dir ? 1 : 0) : 0;
      const hR = ROADW[c.R];
      const exit = lanePoint(naxis, I, ch, c.R + ch * (hR + 2), nlane);
      const mid = lanePoint(naxis, I, ch, c.R, nlane);
      const midIn = lanePoint(c.axis, c.R, c.dir, I, c.lane);
      c.path = [entry, { x: (midIn.x + mid.x) / 2, z: (midIn.z + mid.z) / 2 }, exit];
      c.after = () => { c.axis = naxis; c.R = I; c.dir = ch; c.lane = nlane; this.planNext(c, naxis === 'x' ? exit.x : exit.z); };
    }
  }

  blockedAhead(c, player) {
    const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
    let blocked = false;
    // vom Spieler blockiert -> nach einer Weile hupen
    { const rx = player.x - c.x, rz = player.z - c.z, al = rx * fx + rz * fz, sd = Math.abs(rx * fz - rz * fx);
      if (al > 0 && al < 9 && sd < 2) { c.honkT = (c.honkT || 0) + this.dt; if (c.honkT > 2.5) { c.honkT = -5; this.onHonk && this.onHonk(c); } } else if (c.honkT > 0) c.honkT = 0; }
    const check = (ox, oz, r) => {
      const rx = ox - c.x, rz = oz - c.z;
      const along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
      if (along > 0 && along < r && side < 2.0) blocked = true;
    };
    const look = c.mode === 'hw' ? 16 : 9;
    check(player.x, player.z, look);
    for (const o of this.cars) if (o !== c && Math.abs(o.x - c.x) < 30 && Math.abs(o.z - c.z) < 30) check(o.x, o.z, look - 2);
    return blocked;
  }

  update(dt, player, night) {
    this.dt = dt;
    for (const c of this.cars) {
      if (c.mode === 'hw') { this.updateHw(c, dt, player, night); continue; }
      if (!c.path.length) c.after();
      const tgt = c.path[0];
      const dx = tgt.x - c.x, dz = tgt.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.2) { if (c.stop && tgt === c.stop.p) c.stop = null; c.path.shift(); continue; }
      let blocked = this.blockedAhead(c, player);
      if (c.wait > 0) { c.wait -= dt; blocked = true; }
      let target = blocked ? 0 : c.max * (c.path.length > 1 && d < 8 ? 0.6 : 1);
      // Ampel: vor der Haltelinie bei Rot/Gelb stehen bleiben
      if (c.stop && this.lights && c.stop.inter) {
        const st = this.lights.state(c.stop.inter, c.stop.axis);
        const ds = Math.hypot(c.stop.p.x - c.x, c.stop.p.z - c.z);
        if (st !== 'g' && !(st === 'y' && ds < 6)) target = Math.min(target, Math.max(0, (ds - 1.5) * 0.9));
      }
      c.speed += Math.max(-12 * dt, Math.min(4 * dt, target - c.speed));
      const want = Math.atan2(dx, dz);
      c.heading += wrap(want - c.heading) * Math.min(1, dt * 5);
      c.x += Math.sin(c.heading) * c.speed * dt;
      c.z += Math.cos(c.heading) * c.speed * dt;
      this.place(c, dt, night);
    }
  }

  updateHw(c, dt, player, night) {
    const hw = this.world.hwPath;
    const blocked = this.blockedAhead(c, player);
    const target = blocked ? 0 : c.max;
    c.speed += Math.max(-14 * dt, Math.min(3 * dt, target - c.speed));
    c.s = (c.s + c.dir * c.speed * dt + hw.len) % hw.len;
    const p = pathAt(hw, c.s);
    const tx = p.x + p.nx * c.off, tz = p.z + p.nz * c.off;
    const want = Math.atan2(p.tx * c.dir, p.tz * c.dir);
    c.heading += wrap(want - c.heading) * Math.min(1, dt * 6);
    c.x += (tx - c.x) * Math.min(1, dt * 8); c.z += (tz - c.z) * Math.min(1, dt * 8);
    this.place(c, dt, night);
  }

  place(c, dt, night) {
    const ty = this.world.topAt(c.x, c.z);
    if (ty < c.y + 1.1) c.y += (ty - c.y) * Math.min(1, dt * 10);
    c.wheel += c.speed * dt / 0.4375;
    const m = c.model;
    m.group.position.set(c.x, c.y, c.z);
    m.group.rotation.set(0, c.heading, 0);
    for (const w of m.wheels) w.spin.rotation.x = c.wheel;
    m.beam.visible = night;
    if (m.headlight) m.headlight.visible = false;
  }

  // Kollision mit dem Spieler: Spieler wird abgestoßen, Verkehr hält kurz an
  collide(player, onHit) {
    for (const c of this.cars) {
      const dx = player.x - c.x, dz = player.z - c.z, d = Math.hypot(dx, dz);
      if (d < 2.7 && d > 0.01 && Math.abs(player.y - c.y) < 2) {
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
