// Verkehr auf dem Straßengraphen: Autos fahren auf den Spuren ihrer Straßenklasse
// (Boulevard/Allee zwei Spuren je Richtung), biegen an Kreuzungen auf Bézier-Bögen ab,
// umrunden Kreisverkehre gegen den Uhrzeigersinn, halten an roten Ampeln und wenden in
// Sackgassen. Highway-Autos fahren auf dem Stelzen-Highway und wenden im Tunnel.
import { N, CLS, pathAt } from './geo.js';
import { buildCarModel } from './carModel.js';
import { computeStats, defaultState } from './tuning.js';
import { boxContact, resolve, carBody, writeCar, knock } from './physics.js';

const TMASS = 1300; // kg, typisches Stadtauto

const COLORS = [0xd8d8d0, 0x2b2f36, 0x6b7c8f, 0x8a2b2b, 0x2d5a8a, 0xc9a24a, 0x3d6b46, 0xe0e0e0, 0x704a8a, 0xb0b4b8, 0x1e1e1e, 0xb8c4cc];
const BODIES = ['kompakt', 'limo', 'kompakt', 'van', 'kombi', 'limo'];
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const HW_LANES = [1.85, 5.5];
const STOP_BACK = 6.6; // Wagenmitte bis Knotenrand beim Halten (Zebra 3,4 m + Haltelinie + halbe Wagenlänge)

// Polylinie mit Bogenlängen
function poly(pts) {
  let s = 0;
  pts[0].s = 0;
  for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); pts[i].s = s; }
  return { pts, len: s };
}
function polyAt(P, u) {
  const p = P.pts;
  if (u <= 0) return p[0];
  if (u >= P.len) return p[p.length - 1];
  let lo = 0, hi = p.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].s < u) lo = m; else hi = m; }
  const a = p[lo], b = p[hi], t = (u - a.s) / Math.max(1e-6, b.s - a.s);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t };
}
function bezier(p0, c, p1, n = 10) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
    out.push({ x: a * p0.x + b * c.x + d * p1.x, z: a * p0.z + b * c.z + d * p1.z, y: p0.y + (p1.y - p0.y) * t });
  }
  return out;
}

export class Traffic {
  constructor(scene, world, count = 30, hwCount = 14, lights = null) {
    this.scene = scene; this.world = world; this.cars = []; this.lights = lights;
    this.graph = world.graph;
    const base = computeStats(defaultState());
    const mk = (i) => {
      const st = { ...base, paint: COLORS[i % COLORS.length], rideHeight: 0.22, wide: false, lip: false, skirts: false, wing: false, scoop: false, turbo: false, body: BODIES[i % BODIES.length] };
      const model = buildCarModel(st, { traffic: true });
      scene.add(model.group);
      return model;
    };
    // Stadtautos: nach Länge verteilt auf Kanten (keine Feldwege im Gebirge bevorzugt)
    const edges = this.graph.edges.filter((e) => e.len > 20);
    const tot = edges.reduce((a, e) => a + e.len, 0);
    for (let i = 0; i < count; i++) {
      let r = ((i + 0.5) / count) * tot, e = edges[0];
      for (const q of edges) { if (r < q.len) { e = q; break; } r -= q.len; }
      const dir = i % 2 ? 1 : -1;
      const c = { model: mk(i), mode: 'city', speed: 0, max: 9 + (i % 4) * 1.4, wait: 0, wheel: 0, y: 0 };
      this.enterEdge(c, e, dir, Math.floor(Math.random() * CLS[e.cls].lanes.length), Math.min(0.9, Math.max(0.1, r / e.len)));
      const p = polyAt(c.P, c.u), q = polyAt(c.P, c.u + 1);
      c.x = p.x; c.z = p.z; c.y = p.y; c.heading = Math.atan2(q.x - p.x, q.z - p.z);
      this.cars.push(c);
    }
    const hw = world.hwPath;
    // sichtbarer Bereich des Highways (zwischen den Tunnelportalen)
    let a = 0; while (a < hw.len && !world.deckAt(pathAt(hw, a).x, pathAt(hw, a).z)) a += 2;
    let b = hw.len; while (b > 0 && !world.deckAt(pathAt(hw, b).x, pathAt(hw, b).z)) b -= 2;
    this.hwA = a; this.hwB = b;
    for (let i = 0; i < hwCount; i++) {
      const dir = i % 2 ? 1 : -1;
      const lane = HW_LANES[(i >> 1) % 2];
      const c = { model: mk(i + 5), mode: 'hw', dir, lane, s: a + ((i + 0.5) / hwCount) * (b - a), speed: 20, max: lane > 3 ? 22 + (i % 3) * 2 : 27 + (i % 3) * 2, wait: 0, wheel: 0 };
      const p = pathAt(hw, c.s);
      c.x = p.x + p.nx * lane * dir; c.z = p.z + p.nz * lane * dir; c.y = p.y; c.heading = Math.atan2(p.tx * dir, p.tz * dir);
      this.cars.push(c);
    }
  }

  // ---------- Stadt: Kante befahren ----------
  // dir = +1: von a nach b (rechte Spur = +n), dir = -1: von b nach a
  lanePt(e, s, off) {
    const p = pathAt(e.path, s);
    return { x: p.x + p.nx * off, z: p.z + p.nz * off, y: p.y ?? 0, tx: p.tx, tz: p.tz };
  }
  enterEdge(c, e, dir, lane, frac = 0) {
    const lanes = CLS[e.cls].lanes;
    lane = Math.min(lane, lanes.length - 1);
    const off = lanes[lane] * dir;
    const A = dir > 0 ? e.a : e.b, B = dir > 0 ? e.b : e.a;
    const s0 = Math.min(e.len / 2 - 0.5, A.clear), s1 = Math.max(e.len / 2 + 0.5, e.len - B.clear);
    const pts = [];
    const n = Math.max(2, Math.ceil((s1 - s0) / 2));
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = dir > 0 ? s0 + (s1 - s0) * t : e.len - (s0 + (s1 - s0) * t);
      pts.push(this.lanePt(e, s, off));
    }
    c.e = e; c.dir = dir; c.lane = lane; c.node = B;
    c.P = poly(pts); c.u = c.P.len * frac;
    c.onEdge = true;
    // Ampel an der Zielkreuzung?
    const arm = B.edges.find((x) => x.e === e && x.end === (dir > 0 ? 1 : 0));
    c.stop = B.lights && arm ? { node: B, phase: arm.phase ?? 0, u: Math.max(0, c.P.len - STOP_BACK) } : null;
  }
  // Übergang durch den Knoten zur nächsten Kante
  crossNode(c) {
    const n = c.node, from = c.e;
    const fromEnd = c.dir > 0 ? 1 : 0;
    let opts = n.edges.filter((x) => !(x.e === from && x.end === fromEnd));
    if (!opts.length) opts = n.edges;
    // keine Feldwege ins Gebirge, wenn es Alternativen gibt (Stadt bleibt belebt)
    const city = opts.filter((x) => x.e.cls !== 'country');
    if (city.length) opts = city;
    const nx = opts[Math.floor(Math.random() * opts.length)];
    const ndir = nx.end === 0 ? 1 : -1; // vom Knoten weg
    const lanes = CLS[nx.e.cls].lanes;
    const nlane = Math.floor(Math.random() * lanes.length);
    const p0 = polyAt(c.P, c.P.len);
    const last = c.P.pts[c.P.pts.length - 2] || c.P.pts[0];
    const t0x = p0.x - last.x, t0z = p0.z - last.z, l0 = Math.hypot(t0x, t0z) || 1;
    // Startpunkt der neuen Kante
    const e = nx.e;
    const sStart = ndir > 0 ? Math.min(e.len / 2 - 0.5, n.clear) : Math.max(e.len / 2 + 0.5, e.len - n.clear);
    const p1 = this.lanePt(e, sStart, lanes[nlane] * ndir);
    const t1x = p1.tx * ndir, t1z = p1.tz * ndir;
    let pts;
    if (n.type === 'round') {
      // Kreisverkehr: rein, gegen den Uhrzeigersinn auf der Kreisbahn, raus
      const R = n.round.path.pts, L = R.length;
      const near = (x, z) => { let bi = 0, bd = 1e9; R.forEach((q, i) => { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
      const step = Math.max(1, Math.round(L / 64));
      let i0 = (near(p0.x, p0.z) + 3 * step) % L;
      const i1 = (near(p1.x, p1.z) - 3 * step + L) % L;
      pts = [p0];
      let k = 0;
      for (let i = i0; k < L; i = (i + step) % L, k += step) {
        pts.push({ x: R[i].x, z: R[i].z, y: p0.y });
        if (((i1 - i + L) % L) < step) break;
      }
      pts.push(p1);
    } else if (opts.length === 1 && nx.e === from) {
      // Wenden in der Sackgasse
      const ahead = { x: p0.x + t0x / l0 * 6, z: p0.z + t0z / l0 * 6, y: p0.y };
      pts = [...bezier(p0, ahead, { x: (ahead.x + p1.x) / 2 + t0x / l0 * 2, z: (ahead.z + p1.z) / 2 + t0z / l0 * 2, y: p0.y }, 6), ...bezier({ x: (ahead.x + p1.x) / 2 + t0x / l0 * 2, z: (ahead.z + p1.z) / 2 + t0z / l0 * 2, y: p0.y }, { x: p1.x - t1x * 6, z: p1.z - t1z * 6, y: p0.y }, p1, 6).slice(1)];
    } else {
      // Schnittpunkt der beiden Tangenten als Kontrollpunkt
      const ax = t0x / l0, az = t0z / l0;
      const den = ax * t1z - az * t1x;
      let C;
      if (Math.abs(den) < 0.15) C = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 };
      else {
        const k = ((p1.x - p0.x) * t1z - (p1.z - p0.z) * t1x) / den;
        C = { x: p0.x + ax * k, z: p0.z + az * k };
        if (k < 0 || k > 40) C = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 };
      }
      pts = bezier(p0, C, p1, 12);
    }
    c.P = poly(pts); c.u = 0; c.onEdge = false; c.stop = null;
    c.next = { e, dir: ndir, lane: nlane };
  }

  blockedAhead(c, player) {
    const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
    let gap = Infinity;
    // vom Spieler blockiert -> nach einer Weile hupen
    { const rx = player.x - c.x, rz = player.z - c.z, al = rx * fx + rz * fz, sd = Math.abs(rx * fz - rz * fx);
      if (Math.abs(player.y - c.y) < 3 && al > 0 && al < 9 && sd < 2) { c.honkT = (c.honkT || 0) + this.dt; if (c.honkT > 2.5) { c.honkT = -5; this.onHonk && this.onHonk(c); } } else if (c.honkT > 0) c.honkT = 0; }
    const look = c.mode === 'hw' ? 18 : 11;
    const check = (o) => {
      if (Math.abs(o.y - c.y) > 3) return;
      const rx = o.x - c.x, rz = o.z - c.z;
      const along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
      if (along > 0 && along < look && side < 1.9) gap = Math.min(gap, along);
    };
    check(player);
    for (const o of this.cars) if (o !== c && !o.hidden && Math.abs(o.x - c.x) < 30 && Math.abs(o.z - c.z) < 30) check(o);
    return gap;
  }

  update(dt, player, night) {
    this.dt = dt;
    for (const c of this.cars) {
      if (this.knocked(c, dt)) { this.place(c, dt, night); continue; }
      if (c.mode === 'hw') { this.updateHw(c, dt, player, night); continue; }
      const gap = this.blockedAhead(c, player);
      let target = c.max;
      if (gap < Infinity) target = Math.min(target, Math.max(0, (gap - 5.5) * 1.2));
      if (c.wait > 0) { c.wait -= dt; target = 0; }
      if (!c.onEdge) target = Math.min(target, 7); // im Knoten langsam abbiegen
      else if (c.P.len - c.u < 14) target = Math.min(target, 7 + (c.P.len - c.u) * 0.4);
      // Ampel: vor der Haltelinie bei Rot/Gelb stehen bleiben
      if (c.stop && this.lights) {
        const st = this.lights.state(c.stop.node, c.stop.phase);
        const ds = c.stop.u - c.u;
        if (ds > -0.5 && st !== 'g' && !(st === 'y' && ds < 5)) target = Math.min(target, Math.max(0, ds * 0.9));
      }
      c.speed += Math.max(-12 * dt, Math.min(4 * dt, target - c.speed));
      c.u += c.speed * dt;
      if (c.u >= c.P.len) {
        const rest = c.u - c.P.len;
        if (c.onEdge) this.crossNode(c);
        else this.enterEdge(c, c.next.e, c.next.dir, c.next.lane);
        c.u = Math.min(rest, c.P.len);
      }
      const p = polyAt(c.P, c.u), q = polyAt(c.P, c.u + 1.5);
      c.x = p.x; c.z = p.z;
      if (Math.hypot(q.x - p.x, q.z - p.z) > 0.05) c.heading += wrap(Math.atan2(q.x - p.x, q.z - p.z) - c.heading) * Math.min(1, dt * 10);
      c.yT = p.y;
      this.place(c, dt, night);
    }
  }

  updateHw(c, dt, player, night) {
    const hw = this.world.hwPath;
    const gap = this.blockedAhead(c, player);
    const target = gap < Infinity ? Math.max(0, (gap - 8) * 1.5) : c.max;
    c.speed += Math.max(-14 * dt, Math.min(3 * dt, target - c.speed));
    c.s += c.dir * c.speed * dt;
    // im Tunnel unsichtbar wenden (Auto „fährt aus der Welt und kommt zurück“)
    const lo = Math.max(1, this.hwA - 40), hi = Math.min(hw.len - 1, this.hwB + 40);
    if ((c.s >= hi && c.dir > 0) || (c.s <= lo && c.dir < 0)) { c.dir *= -1; c.speed = c.max * 0.8; }
    c.s = Math.max(lo, Math.min(hi, c.s));
    const p = pathAt(hw, c.s);
    const off = c.lane * c.dir;
    const tx = p.x + p.nx * off, tz = p.z + p.nz * off;
    const want = Math.atan2(p.tx * c.dir, p.tz * c.dir);
    c.hidden = c.s < this.hwA - 25 || c.s > this.hwB + 25 || tx < 1 || tz < 1 || tx > N - 1 || tz > N - 1;
    if (c.hidden) { c.heading = want; c.x = tx; c.z = tz; }
    else {
      c.heading += wrap(want - c.heading) * Math.min(1, dt * 6);
      c.x += (tx - c.x) * Math.min(1, dt * 8); c.z += (tz - c.z) * Math.min(1, dt * 8);
    }
    c.yT = p.y;
    this.place(c, dt, night);
  }

  place(c, dt, night) {
    if (c.yT !== undefined && c.yT !== null && !c.knock) c.y += (c.yT - c.y) * Math.min(1, dt * 10);
    else { const ty = this.world.topAt(c.x, c.z, c.y + 0.5); if (ty < c.y + 1.1) c.y += (ty - c.y) * Math.min(1, dt * 10); }
    c.wheel += c.speed * dt / 0.4375;
    const m = c.model;
    m.group.visible = !c.hidden;
    m.group.position.set(c.x, c.y, c.z);
    m.group.rotation.set(0, c.heading, 0);
    for (const w of m.wheels) w.spin.rotation.x = c.wheel;
    m.beam.visible = night && !c.hidden;
    if (m.headlight) m.headlight.visible = false;
  }

  // Nach einem Stoß rutscht das Verkehrsauto frei weiter (Reifen bremsen mit ≈ μ·g),
  // dreht sich aus und fährt erst danach zurück auf seine Spur.
  knocked(c, dt) {
    const k = c.knock;
    if (!k) return false;
    const v = Math.hypot(k.vx, k.vz);
    const dec = 7.5 * dt;
    if (v > dec) { k.vx -= k.vx / v * dec; k.vz -= k.vz / v * dec; } else { k.vx = 0; k.vz = 0; }
    k.w -= Math.sign(k.w) * Math.min(Math.abs(k.w), 4 * dt);
    const nx = c.x + k.vx * dt, nz = c.z + k.vz * dt;
    if (this.world.topAt(nx, nz, c.y + 0.5) > c.y + 1.1) { k.vx *= -0.2; k.vz *= -0.2; k.w *= 0.5; } // gegen eine Wand gerutscht
    else { c.x = nx; c.z = nz; }
    c.heading += k.w * dt;
    c.speed = Math.max(0, k.vx * Math.sin(c.heading) + k.vz * Math.cos(c.heading));
    if (!k.vx && !k.vz && !k.w) {
      c.knock = null; c.speed = 0; c.wait = Math.max(c.wait, 2.5);
      if (c.mode === 'hw') {
        // Position auf dem Highway dort wieder aufnehmen, wo das Auto jetzt steht
        const hw = this.world.hwPath; let best = Infinity;
        for (let s = 0; s < hw.len; s += 2) { const p = pathAt(hw, s); const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < best) { best = d; c.s = s; } }
      } else {
        // zurück auf die nächste Stelle der aktuellen Bahn
        let best = Infinity, bu = c.u;
        for (const p of c.P.pts) { const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < best) { best = d; bu = p.s; } }
        c.u = bu;
      }
    }
    return true;
  }

  // Zusammenstoß eines Fahrzeugs (Spieler/Polizei) mit dem Verkehr: echter Stoß mit Massen,
  // Kontaktpunkt und Drehimpuls (Physik in src/physics.js)
  collide(car, onHit, massScale = 1) {
    for (const c of this.cars) {
      if (c.hidden || Math.abs(car.x - c.x) > 6 || Math.abs(car.z - c.z) > 6 || Math.abs(car.y - c.y) > 2) continue;
      const A = carBody(car);
      A.m *= massScale; A.I *= massScale; // robuste Autos (Pickup) zählen schwerer
      const d = c.model.dims || { W: 1.9, L: 4.5 };
      const k = c.knock;
      const B = { x: c.x, z: c.z, h: c.heading, hw: d.W / 2, hl: d.L / 2, m: TMASS, I: TMASS * 1.7,
        vx: k ? k.vx : Math.sin(c.heading) * c.speed, vz: k ? k.vz : Math.cos(c.heading) * c.speed, w: k ? k.w : 0 };
      const ct = boxContact(A, B);
      if (!ct) continue;
      const v0x = A.vx, v0z = A.vz;
      const j = resolve(A, B, ct, 0.3, 0.5);
      writeCar(car, A);
      c.x = B.x; c.z = B.z;
      if (j > 0) {
        const dv = Math.hypot(A.vx - v0x, A.vz - v0z);
        knock(car, dv);
        c.knock = { vx: B.vx, vz: B.vz, w: B.w };
        onHit && onHit(dv);
      }
    }
  }
}
