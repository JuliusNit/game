// Verkehr auf dem Straßengraphen: Autos fahren auf den Spuren ihrer Straßenklasse
// (Boulevard/Allee zwei Spuren je Richtung), biegen an Kreuzungen auf Bézier-Bögen ab,
// umrunden Kreisverkehre gegen den Uhrzeigersinn, halten an roten Ampeln und wenden in
// Sackgassen. Highway-Autos fahren auf dem Stelzen-Highway und wenden im Tunnel.
import { N, CLS, pathAt } from './geo.js';
import { buildCarModel } from './carModel.js';
import { computeStats, defaultState, PARTS, PAINTS } from './tuning.js';
import { boxContact, resolve, carBody, writeCar, knock, rayBox } from './physics.js';
import { buildTruckModel, setBurnt, carrierDeck } from './trucks.js';
import { takeSzene, freeSzene, szeneModel } from './szene.js';

const TMASS = 1300; // kg, typisches Stadtauto
const CARRIER_STEP = 0.3; // m: so hoch darf die Rampe unter dem Wagenboden sein, ohne zu blockieren
// LKW: Koffer-LKW 12 t, Tanklaster beladen 24 t (3-Achser, ~16 000 l)
const TRUCK_MASS = { truck: 12000, tanker: 24000, carrier: 16000 };
export const TANKER_CRASH = 50 / 3.6; // ab 50 km/h Aufprallgeschwindigkeit explodiert der Tank
export const TANKER_HP = 3;           // Treffer, bis der Tank zündet
const TRUCK_COLORS = [[0xd8d8d0, 0x2d5a8a, 0xf0f0ea], [0x8a2b2b, 0xc9a24a, 0xe8e4da], [0x2b2f36, 0xd83a2a, 0xf2f2f2], [0x2d5a8a, 0xf0b020, 0xdcdcd4], [0xe0e0e0, 0x3d6b46, 0xf4f4ee]];

const COLORS = [0xd8d8d0, 0x2b2f36, 0x6b7c8f, 0x8a2b2b, 0x2d5a8a, 0xc9a24a, 0x3d6b46, 0xe0e0e0, 0x704a8a, 0xb0b4b8, 0x1e1e1e, 0xb8c4cc];
const BODIES = ['kompakt', 'limo', 'kompakt', 'van', 'kombi', 'limo'];
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const HW_LANES = [1.85, 5.5];
// Verfolgungsjagden: 2–3 getunte Szene-Autos (szene.js) mit Streifenwagen dahinter, schnell und driftend
// Selten (Julius, 2026-12-25): höchstens eine zur gleichen Zeit, dazwischen Minuten Ruhe
const CHASES = 1;
const JAGD_ERSTE = [90, 180], JAGD_PAUSE = [240, 480]; // Sekunden bis zur ersten Jagd / zwischen zwei Jagden
const zwischen = ([a, b]) => a + Math.random() * (b - a);
let tieId = 0;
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

// Verkehrsauto kopieren, ohne die Formen neu zu bauen: Kopie teilt Geometrie und Material mit dem Vorbild
// (spart pro Auto ~1,2 MB und die Bauzeit). Eigene Objekte für Räder, Licht usw., damit jedes Auto sich selbst bewegt.
function cloneModel(m) {
  const ud = [];
  m.group.traverse((o) => { ud.push(o.userData); o.userData = {}; }); // userData nicht per JSON kopieren (enthält Materialien)
  const group = m.group.clone();
  const a = [], b = [];
  m.group.traverse((o) => a.push(o)); group.traverse((o) => b.push(o));
  a.forEach((o, i) => { o.userData = ud[i]; b[i].userData = { ...ud[i] }; });
  const map = new Map(a.map((o, i) => [o, b[i]]));
  const R = (o) => (o && map.get(o)) || o;
  const out = { ...m, group, body: R(m.body), hood: R(m.hood), trunk: R(m.trunk), headlight: R(m.headlight), lightbar: R(m.lightbar), beam: R(m.beam),
    wheels: m.wheels.map((w) => ({ ...w, pivot: R(w.pivot), spin: R(w.spin) })) };
  if (m.underglow) {
    const lights = m.underglow.lights.map(R);
    out.underglow = { ...m.underglow, plane: R(m.underglow.plane), lights, light: { set intensity(v) { for (const l of lights) l.intensity = v / 2; } } };
  }
  return out;
}

const STREIFEN = 3; // Streifenwagen auf Patrouille
export class Traffic {
  constructor(scene, world, count = 30, hwCount = 14, lights = null, trucks = { hw: 8, city: 4 }) {
    this.scene = scene; this.world = world; this.cars = []; this.lights = lights;
    this.graph = world.graph;
    const base = computeStats(defaultState());
    const modelCache = new Map();
    const mk = (i) => {
      const st = { ...base, paint: COLORS[i % COLORS.length], rideHeight: 0.22, wide: false, lip: false, skirts: false, wing: false, scoop: false, turbo: false, body: BODIES[i % BODIES.length] };
      // gleiche Karosserie + Farbe nur einmal bauen, danach kopieren
      const key = (i % COLORS.length) + '|' + st.body, src = modelCache.get(key);
      const model = src ? cloneModel(src) : buildCarModel(st, { traffic: true });
      if (!src) modelCache.set(key, model);
      model.st = st;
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
      const lane = (world.hwLanes || HW_LANES)[(i >> 1) % 2];
      const c = { model: mk(i + 5), mode: 'hw', dir, lane, s: a + ((i + 0.5) / hwCount) * (b - a), speed: 20, max: lane > 3 ? 22 + (i % 3) * 2 : 27 + (i % 3) * 2, wait: 0, wheel: 0 };
      const p = pathAt(hw, c.s);
      c.x = p.x + p.nx * lane * dir; c.z = p.z + p.nz * lane * dir; c.y = p.y; c.heading = Math.atan2(p.tx * dir, p.tz * dir);
      this.cars.push(c);
    }
    // LKW: vor allem auf dem Highway (rechte, langsame Spur), je ein Drittel Koffer-LKW,
    // Tanklaster und Autotransporter (Rampe hinten unten: Sprungschanze für den Spieler)
    const mkTruck = (i) => {
      const kind = i % 3 === 1 ? 'tanker' : i % 3 === 2 ? 'carrier' : 'truck';
      const [paint, accent, box] = TRUCK_COLORS[i % TRUCK_COLORS.length];
      const model = buildTruckModel(kind, { paint, accent, box });
      scene.add(model.group);
      return { model, kind, mass: TRUCK_MASS[kind], hl: model.dims.L / 2, hp: kind === 'tanker' ? TANKER_HP : Infinity };
    };
    for (let i = 0; i < trucks.hw; i++) {
      const dir = i % 2 ? 1 : -1;
      const lane = (world.hwLanes || HW_LANES)[1];
      const c = { ...mkTruck(i), mode: 'hw', dir, lane, s: a + ((i + 0.25) / trucks.hw) * (b - a), speed: 18, max: 21 + (i % 3) * 0.8, wait: 0, wheel: 0 };
      const p = pathAt(hw, c.s);
      c.x = p.x + p.nx * lane * dir; c.z = p.z + p.nz * lane * dir; c.y = p.y; c.heading = Math.atan2(p.tx * dir, p.tz * dir);
      this.cars.push(c);
    }
    const big = edges.filter((e) => CLS[e.cls].lanes.length > 1 || e.cls !== 'country');
    for (let i = 0; i < trucks.city; i++) {
      const e = big[Math.floor(Math.random() * big.length)];
      const c = { ...mkTruck(i + 2), mode: 'city', speed: 0, max: 8, wait: 0, wheel: 0, y: 0 };
      this.enterEdge(c, e, i % 2 ? 1 : -1, 0, 0.5);
      const p = polyAt(c.P, c.u), q = polyAt(c.P, c.u + 1);
      c.x = p.x; c.z = p.z; c.y = p.y; c.heading = Math.atan2(q.x - p.x, q.z - p.z);
      this.cars.push(c);
    }
    this.chases = [];
    for (let i = 0; i < CHASES; i++) this.addChase(i);
    this.streifen = []; this.streifeNah = 1;
    for (let i = 0; i < STREIFEN; i++) this.addStreife(i);
  }

  // ---------- Polizeistreife: fährt ohne Blaulicht im normalen Verkehr mit (Lieferungen: story/lieferung.js) ----------
  addStreife(i) {
    const st = { ...computeStats(defaultState()), body: 'limo', wheelR: undefined, wb: undefined, rideHeight: 0.2, exhaust: null, scoop: false };
    const model = buildCarModel(st, { police: true }); model.headlight.clear(); this.scene.add(model.group);
    model.st = st; model.opts = { police: true };
    const c = { model, mode: 'city', speed: 0, max: 10.5, wait: 0, wheel: 0, y: 0, streife: true, flash: 0, fernT: 5 + i * 15 };
    const E = this.graph.edges.filter((e) => e.len > 30 && e.cls !== 'country');
    this.enterEdge(c, E[Math.floor((i + 0.5) / STREIFEN * E.length)], i % 2 ? 1 : -1, 0, 0.5);
    this.setzStreife(c); this.streifen.push(c); this.cars.push(c);
  }
  setzStreife(c) {
    const p = polyAt(c.P, c.u), q = polyAt(c.P, c.u + 1);
    c.x = p.x; c.z = p.z; c.y = c.yT = p.y; c.heading = Math.atan2(q.x - p.x, q.z - p.z); c.knock = null; c.wait = 0; c.speed = 8;
  }
  // Weit weg vom Spieler: nach einer Weile in seiner Nähe (außer Sichtweite) wieder auftauchen, damit man ab und zu einer
  // begegnet. streifeNah < 1 = öfter (während einer Lieferung). fern = diese Streife sofort abseits neu einsetzen
  updateStreifen(dt, player, fern = null) {
    for (const c of fern ? [fern] : this.streifen) {
      if (!fern) {
        if (c.hidden || Math.hypot(c.x - player.x, c.z - player.z) < 280) continue;
        c.fernT -= dt; if (c.fernT > 0) continue;
      }
      c.fernT = (20 + Math.random() * 40) * this.streifeNah;
      const lo = fern ? 250 : 120, hi = fern ? 600 : 230, E = this.graph.edges.filter((e) => e.len > 30 && e.cls !== 'country');
      for (let k = 0; k < 60; k++) {
        const e = E[Math.floor(Math.random() * E.length)], m = pathAt(e.path, e.len / 2), d = Math.hypot(m.x - player.x, m.z - player.z), dir = Math.random() < 0.5 ? 1 : -1;
        if (d < lo || d > hi || (this.clear && this.onRoute(m.x, m.z, m.y, Math.atan2(m.tx * dir, m.tz * dir)))) continue;
        if (this.cars.some((o) => o !== c && !o.hidden && Math.hypot(o.x - m.x, o.z - m.z) < 14)) continue;
        this.enterEdge(c, e, dir, 0, 0.5); this.setzStreife(c); break;
      }
    }
  }

  // ---------- Verfolgungsjagd: Kolonne aus 2–3 Szene-Autos + Streifenwagen ----------
  addChase(i) {
    const cs = { ...computeStats(defaultState()), body: 'limo', wheelR: undefined, wb: undefined, rideHeight: 0.2, exhaust: null, scoop: false };
    const pm = buildCarModel(cs, { police: true }); pm.headlight.clear(); this.scene.add(pm.group);
    pm.st = cs; pm.opts = { police: true }; // nah: feines Modell wie die übrigen Verkehrsautos (updateLod)
    const n = i % 2 ? 2 : 3, racers = [];
    for (let k = 0; k < n; k++) {
      const r = { model: null, mode: 'city', speed: 0, max: (k ? 34 : 27 + Math.random() * 3), wait: 0, wheel: 0, y: 0, racer: true, x: 0, z: 0, heading: 0, trail: [], lead: racers[k - 1] || null, uid: 'ch' + i + k };
      racers.push(r);
    }
    const p = { model: pm, mode: 'city', speed: 0, max: 34, wait: 0, wheel: 0, y: 0, cop: true, x: 0, z: 0, heading: 0, lead: racers[n - 1], flash: i * 0.5, uid: 'cp' + i };
    const ch = { racers, p, all: [...racers, p], members: [], pause: zwischen(JAGD_ERSTE) }; // pause > 0: keine Jagd unterwegs
    for (const c of ch.all) c.chase = ch;
    pm.group.visible = false;
    this.chases.push(ch);
  }
  startChase(ch, player) {
    if (!this.assignChase(ch)) { ch.pause = 20; return; } // zu viele Szene-Autos an Treffpunkten: später nochmal
    ch.pause = 0;
    for (const c of ch.all) c.hidden = false;
    this.cars.push(...ch.all);
    this.spawnChase(ch, player);
  }
  // Jagd ist außer Sicht: Autos weg, Szene-Autos wieder frei, Pause bis zur nächsten
  endChase(ch) {
    for (const c of ch.all) { c.hidden = true; c.sliding = false; c.knock = null; this.place(c, 0, false); }
    this.cars = this.cars.filter((c) => c.chase !== ch);
    freeSzene(ch.members); ch.members = [];
    ch.pause = zwischen(JAGD_PAUSE);
  }
  // Szene-Autos der Kolonne (neu) auswählen: beim Neu-Einsetzen wechseln die Fahrer, damit man
  // die Autos von den Treffpunkten auch mal auf der Flucht sieht
  assignChase(ch) {
    const fresh = takeSzene(ch.racers.length, 'chase');
    if (fresh.length < ch.racers.length) { freeSzene(fresh); return ch.members.length > 0; }
    freeSzene(ch.members);
    for (const m of fresh) m.busy = 'chase';
    ch.members = fresh;
    ch.racers.forEach((r, k) => { r.member = fresh[k % fresh.length]; r.model = szeneModel(r.member, this.scene); });
    return true;
  }
  // Kolonne auf eine lange Stadtstraße setzen, Raser vorne, Polizei dahinter (in Sichtweite, aber nicht direkt beim Spieler)
  spawnChase(ch, player) {
    const edges = this.graph.edges.filter((e) => e.len > 60 && e.cls !== 'country');
    let e, dir;
    for (let k = 0; k < 60; k++) {
      e = edges[Math.floor(Math.random() * edges.length)]; dir = Math.random() < 0.5 ? 1 : -1;
      const m = pathAt(e.path, e.len / 2);
      if (this.clear && this.onRoute(m.x, m.z, m.y, Math.atan2(m.tx * dir, m.tz * dir))) continue;
      if (!player) break;
      // keine Autos auf dem Stück, wo die Kolonne eingesetzt wird
      const q = pathAt(e.path, dir > 0 ? e.len * 0.6 : e.len * 0.4);
      if (this.cars.some((o) => o.chase !== ch && Math.hypot(o.x - q.x, o.z - q.z) < 30)) continue;
      const d = Math.hypot(m.x - player.x, m.z - player.z);
      if (d > 90 && d < 220) break;
    }
    if (player) this.assignChase(ch);
    ch.all.forEach((c, k) => {
      this.enterEdge(c, e, dir, 0, 0);
      c.u = Math.max(0, c.P.len * 0.85 - k * 10);
      const a = polyAt(c.P, c.u), b = polyAt(c.P, c.u + 1);
      c.x = a.x; c.z = a.z; c.y = a.y; c.yT = a.y; c.heading = Math.atan2(b.x - a.x, b.z - a.z);
      c.knock = null; c.wait = 0; c.speed = 18; c.slip = 0; c.lost = false;
      if (c.trail) c.trail = [];
    });
    ch.farT = 0;
  }
  updateChases(dt, player) {
    for (const ch of this.chases) {
      if (ch.pause > 0) { ch.pause -= dt; if (ch.pause <= 0) this.startChase(ch, player); continue; }
      const dmin = Math.min(...ch.all.map((c) => Math.hypot(c.x - player.x, c.z - player.z)));
      let split = false;
      for (const c of ch.all) if (c.lost || (c.lead && Math.hypot(c.lead.x - c.x, c.lead.z - c.z) > 80)) split = true;
      // weit weg (lange nicht zu sehen) oder auseinandergerissen: Jagd ist vorbei
      ch.farT = dmin > 260 ? ch.farT + dt : 0;
      if ((split && dmin > 90) || ch.farT > 20) this.endChase(ch);
    }
  }
  // Geparkte Autos (Treffpunkte der Straßenrennen): stehen still, man kann sie anschieben
  addParked(model, x, y, z, heading) {
    const c = { model, parked: true, mode: 'city', x, y, z, yT: null, heading, speed: 0, wait: 0, wheel: 0, hl: model.dims ? model.dims.L / 2 : 2.3 };
    model.group.visible = true;
    this.cars.push(c);
    return c;
  }
  removeParked(c) { const i = this.cars.indexOf(c); if (i >= 0) this.cars.splice(i, 1); }
  junctionBusy(c) {
    const n = c.stop.node, R = (n.clear || 8) + 4, pair = c.chase;
    return this.cars.some((o) => o.chase !== pair && !o.parked && !o.hidden && Math.hypot(o.x - n.x, o.z - n.z) < R && (o.speed > 0.5 || !o.onEdge));
  }
  // Sirene der Streifenwagen: 0..1 je nach Abstand zum Spieler
  sirenNear(player) {
    let v = 0;
    for (const { p, pause } of this.chases) if (!(pause > 0) && !p.hidden) v = Math.max(v, 1 - Math.hypot(p.x - player.x, p.z - player.z) / 90);
    return Math.max(0, v) * 0.8;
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
    // Rennen: nicht in Rennrichtung auf die Route abbiegen
    if (this.clear) {
      const free = opts.filter((x) => {
        const d = x.end === 0 ? 1 : -1, s0 = d > 0 ? Math.min(x.e.len / 2, n.clear + 4) : Math.max(x.e.len / 2, x.e.len - n.clear - 4);
        const p = pathAt(x.e.path, s0);
        return !this.onRoute(p.x, p.z, p.y, Math.atan2(p.tx * d, p.tz * d));
      });
      if (free.length) opts = free;
      const weiter = opts.filter((x) => !this.gesperrt(x.end === 0 ? x.e.b : x.e.a));
      if (weiter.length) opts = weiter;
    }
    let nx = null, nlane = 0;
    // Streifenwagen nimmt an jeder Kreuzung denselben Weg wie sein Raser
    if (c.lead) {
      const k = c.lead.trail.findIndex((t) => t.node === n);
      if (k >= 0) { ({ nx, nlane } = c.lead.trail[k]); c.lead.trail.splice(0, k + 1); } else c.lost = true;
    }
    if (!nx) { nx = opts[Math.floor(Math.random() * opts.length)]; nlane = Math.floor(Math.random() * CLS[nx.e.cls].lanes.length); }
    if (c.racer) { c.trail.push({ node: n, nx, nlane }); if (c.trail.length > 12) c.trail.shift(); }
    const ndir = nx.end === 0 ? 1 : -1; // vom Knoten weg
    const lanes = CLS[nx.e.cls].lanes;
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
    const look = c.mode === 'hw' ? 18 : 11;
    const check = (o) => {
      if (Math.abs(o.y - c.y) > 3 || o.onTruck === c) return; // Spieler auf der eigenen Rampe
      const rx = o.x - c.x, rz = o.z - c.z;
      // Abstand auf Pkw-Länge umrechnen: lange LKW (eigener oder vorausfahrender) brauchen mehr Platz
      const lenK = ((o.hl ?? 2.3) - 2.3) + ((c.hl ?? 2.3) - 2.3), wid = 1.9 + ((o.hl ?? 2.3) > 3 || (c.hl ?? 2.3) > 3 ? 0.4 : 0);
      const along = rx * fx + rz * fz - lenK, side = Math.abs(rx * fz - rz * fx);
      if (!(along > -2 && along < look && side < wid)) return;
      // Sehen sich zwei Autos gegenseitig „vorn“ (sich kreuzende oder zusammenlaufende Bögen in der Kreuzung),
      // wartet nur das, das wirklich weiter hinten ist – sonst stehen beide für immer (Knäuel)
      if (o.heading !== undefined && o !== player) {
        const ox = Math.sin(o.heading), oz = Math.cos(o.heading);
        const back = -(rx * ox + rz * oz) - lenK, oside = Math.abs(rx * oz - rz * ox);
        if (back > -2 && back < look && oside < wid) {
          c.tid ??= ++tieId; o.tid ??= ++tieId;
          if (along < back || (along === back && c.tid < o.tid)) return; // ich bin weiter vorn: ich fahre
        }
      }
      gap = Math.min(gap, Math.max(0, along));
    };
    check(player);
    c.gapP = gap; gap = Infinity; // Abstand zum Spieler getrennt merken (fürs Hupen)
    if (!(c.ghost > 0)) for (const o of this.cars) if (o !== c && !(c.chase && o.chase === c.chase) && !o.hidden && Math.abs(o.x - c.x) < 30 && Math.abs(o.z - c.z) < 30) check(o);
    c.gapO = gap;
    return Math.min(gap, c.gapP);
  }

  // Hupen wie im echten Leben, nur wenn der Spieler das Auto provoziert:
  // 1) er steht vor ihm im Weg, obwohl es fahren könnte (grün, frei, kein Stau), länger als 2,5 s;
  // 2) er schneidet es: taucht dicht davor auf und das Auto muss scharf bremsen;
  // 3) er rammt es (siehe collide). Rote Ampel, Stau oder normales Hinterherfahren lösen nichts aus.
  // free = Tempo, das das Auto ohne den Spieler fahren würde.
  honkCheck(c, player, free) {
    c.honkCd = Math.max(0, (c.honkCd || 0) - this.dt);
    const inWay = c.gapP < Infinity && c.gapP <= c.gapO;
    if (inWay && c.gapP < 8 && free > 4 && Math.abs(player.vx) < 1.5) {
      c.honkT = (c.honkT || 0) + this.dt;
      if (c.honkT > 2.5) { c.honkT = 0; this.honk(c, 6); }
    } else c.honkT = 0;
    const along = player.vx * Math.cos(player.heading - c.heading);
    if (inWay && c.gapP < 5 && c.speed > 6 && c.speed - along > 3) this.honk(c, 8);
  }
  honk(c, cd) {
    if (c.honkCd > 0 || c.dead) return;
    c.honkCd = cd;
    this.onHonk && this.onHonk(c);
  }

  // Detailstufe: die nächsten Autos (bis 40 m) bekommen das Modell in 16 Voxel/m wie das Spielerauto,
  // weiter weg bleibt 0,125 m. Pro Durchgang wird höchstens ein feines Modell neu gebaut.
  updateLod(dt, player) {
    this.lodT = (this.lodT || 0) - dt;
    if (this.lodT > 0) return;
    this.lodT = 0.4;
    const near = this.cars.filter((c) => c.model.st && !c.dead).map((c) => ({ c, d: Math.hypot(c.x - player.x, c.z - player.z) }))
      .filter((q) => q.d < 40).sort((a, b) => a.d - b.d).slice(0, 6).map((q) => q.c);
    let built = false;
    for (const c of this.cars) {
      const want = near.includes(c);
      if (want && !c.fine && !built) { c.fine = buildCarModel(c.model.st, { ...(c.model.opts || { traffic: true }), res: 1 / 16 }); c.fine.headlight.clear(); this.scene.add(c.fine.group); built = true; }
      c.fineOn = want && !!c.fine;
      // weit weg: feine Form wieder freigeben (sonst sammeln sich mit der Zeit Dutzende davon an)
      if (c.fine && !want && Math.hypot(c.x - player.x, c.z - player.z) > 90) { this.scene.remove(c.fine.group); c.fine.group.traverse((o) => o.geometry && o.geometry.dispose()); c.fine = null; c.fineOn = false; }
    }
  }

  update(dt, player, night) {
    this.dt = dt; this.player = player;
    this.updateLod(dt, player);
    for (const c of this.cars) {
      if (c.streife && c.hidden) { this.place(c, 0, night); continue; } // verfolgt gerade den Spieler (main.js police)
      if (c.fuse > 0) { c.fuse -= dt; if (c.fuse <= 0) this.explode(c); }
      if (c.dead) { c.deadT -= dt; c.speed = 0; if (c.deadT <= 0) this.respawn(c, player); this.place(c, dt, night); continue; }
      if (this.knocked(c, dt)) { this.place(c, dt, night); continue; }
      if (c.parked) { this.place(c, dt, night); continue; }
      if (this.clear && !c.hidden && this.onRoute(c.x, c.z, c.y, c.heading)) this.relocate(c, player);
      if (c.mode === 'hw') { this.updateHw(c, dt, player, night); continue; }
      this.blockedAhead(c, player);
      let target = c.max;
      if (c.gapO < Infinity) target = Math.min(target, Math.max(0, (c.gapO - 5.5) * 1.2));
      if (c.wait > 0) { c.wait -= dt; target = 0; }
      // Streifenwagen: Abstand zum eigenen Raser direkt halten (auch in Kurven, wo der Blick nach vorn ihn verliert)
      // Kolonne/Streifenwagen: Abstand zum Vordermann direkt halten (auch in Kurven, wo der Blick nach vorn ihn verliert)
      if (c.lead) target = Math.min(target, Math.max(0, (Math.hypot(c.lead.x - c.x, c.lead.z - c.z) - (c.cop ? 10 : 8)) * 2.5));
      // Jagd: Kurven im Drift (siehe slip) deutlich schneller als der normale Verkehr
      const turn = c.lead ? 17 : c.chase ? 15 : 7;
      if (!c.onEdge) target = Math.min(target, turn); // im Knoten langsam abbiegen
      else if (c.P.len - c.u < 20) target = Math.min(target, turn + (c.P.len - c.u) * (c.chase ? 1.1 : 0.4));
      // Ampel: vor der Haltelinie bei Rot/Gelb stehen bleiben. Raser und Polizei fahren bei Rot durch,
      // aber nur, wenn die Kreuzung frei ist (sonst Knäuel mit dem Querverkehr)
      if (c.stop && this.lights && (!c.chase || this.junctionBusy(c))) {
        const st = this.lights.state(c.stop.node, c.stop.phase);
        const ds = c.stop.u - c.u;
        if (ds > -0.5 && st !== 'g' && !(st === 'y' && ds < 5)) target = Math.min(target, Math.max(0, ds * 0.9));
      }
      if (this.zug) target = Math.min(target, this.zug.haltVor(c) * 0.9);   // Bahnübergang geschlossen
      if (c.onEdge && this.gesperrt(c.node)) target = Math.min(target, Math.max(0, (c.P.len - 7 - c.u) * 0.9));
      this.honkCheck(c, player, target);
      if (c.gapP < Infinity) target = Math.min(target, Math.max(0, (c.gapP - 5.5) * 1.2));
      // Raser/Polizei, die im Kreuzungs-Knäuel feststecken, drängeln sich kurz durch
      if (c.chase) {
        c.ghost = Math.max(0, (c.ghost || 0) - dt);
        c.stuckT = c.speed < 0.5 && c.gapO < 8 && c.wait <= 0 ? (c.stuckT || 0) + dt : 0;
        if (c.stuckT > 2.5) { c.ghost = 3; c.stuckT = 0; }
      }
      c.speed += Math.max((c.chase ? -16 : -12) * dt, Math.min((c.lead ? 15 : c.chase ? 12 : 4) * dt, target - c.speed));
      c.u += c.speed * dt;
      if (c.u >= c.P.len) {
        const rest = c.u - c.P.len;
        if (c.onEdge) this.crossNode(c);
        else this.enterEdge(c, c.next.e, c.next.dir, c.next.lane);
        c.u = Math.min(rest, c.P.len);
      }
      const p = polyAt(c.P, c.u), q = polyAt(c.P, c.u + 1.5);
      c.x = p.x; c.z = p.z;
      const h0 = c.heading;
      if (Math.hypot(q.x - p.x, q.z - p.z) > 0.05) c.heading += wrap(Math.atan2(q.x - p.x, q.z - p.z) - c.heading) * Math.min(1, dt * 10);
      // Drift: in Kurven dreht das Heck nach außen, die Nase zeigt weiter in die Kurve (nur Optik, Spur bleibt)
      if (c.chase) {
        const yaw = dt > 0 ? wrap(c.heading - h0) / dt : 0;
        const tgt = Math.max(-0.75, Math.min(0.75, yaw * 0.4 * Math.min(1, c.speed / 12)));
        c.slip = (c.slip || 0) + (tgt - (c.slip || 0)) * Math.min(1, dt * (Math.abs(tgt) > Math.abs(c.slip || 0) ? 6 : 2.5));
        c.sliding = Math.abs(c.slip) > 0.12 && c.speed > 7;
      }
      c.yT = p.y;
      this.place(c, dt, night);
    }
    this.updateChases(dt, player);
    this.updateStreifen(dt, player);
  }

  updateHw(c, dt, player, night) {
    const hw = this.world.hwPath;
    const gap = this.blockedAhead(c, player);
    this.honkCheck(c, player, c.gapO < Infinity ? Math.max(0, (c.gapO - 8) * 1.5) : c.max);
    const target = gap < Infinity ? Math.max(0, (gap - 8) * 1.5) : c.max;
    c.speed += Math.max(-14 * dt, Math.min(3 * dt, target - c.speed));
    c.s += c.dir * c.speed * dt;
    // Westende: im Tunnel unsichtbar wenden (Auto „fährt aus der Welt und kommt zurück“).
    // Ostende ebenerdig am Hafenboulevard: dort wenden die Autos nur, wenn der Spieler weit weg
    // ist – sonst warten sie wie an einer Haltelinie.
    const east = hw.sGround !== undefined;
    const lo = east ? hw.sGround + 2 : Math.max(1, this.hwA - 40), hi = Math.min(hw.len - 1, this.hwB + 40);
    if (c.s >= hi && c.dir > 0) { c.dir = -1; c.speed = c.max * 0.8; }
    if (c.s <= lo && c.dir < 0) {
      const e = pathAt(hw, lo);
      if (!east || Math.hypot(player.x - e.x, player.z - e.z) > 80) { c.dir = 1; c.speed = c.max * 0.5; } else c.speed = 0;
    }
    c.s = Math.max(lo, Math.min(hi, c.s));
    const p = pathAt(hw, c.s);
    const off = c.lane * c.dir;
    const tx = p.x + p.nx * off, tz = p.z + p.nz * off;
    const want = Math.atan2(p.tx * c.dir, p.tz * c.dir);
    c.hidden = c.s < this.hwA - 25 || c.s > this.hwB + 25 || tx < 1 || tz < 1 || tx > (this.world.N || N) - 1 || tz > (this.world.N || N) - 1;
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
    c.wheel += c.speed * dt / (c.mass ? 0.5 : 0.4375);
    for (const m of c.fine ? [c.model, c.fine] : [c.model]) {
      const on = !c.hidden && (m === c.fine) === !!c.fineOn;
      m.group.visible = on;
      if (!on) { m.beam.visible = false; continue; }
      m.group.position.set(c.x, c.y, c.z);
      m.group.rotation.set(0, c.heading + (c.slip || 0), 0);
      if (m.underglow) m.underglow.setGlow(night ? 0.95 : 0.55);
      for (const w of m.wheels) w.spin.rotation.x = c.wheel;
      m.beam.visible = night && !c.dead; // Wrack: Licht aus
      if (m.headlight) m.headlight.visible = false;
      if (m.lightbar) { const on = Math.floor(performance.now() / 1000 * 6 + c.flash) % 2 === 0; m.lightbar.blue.visible = on || !!c.streife; m.lightbar.red.visible = !on || !!c.streife; }
    }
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
      } else if (c.P) {
        // zurück auf die nächste Stelle der aktuellen Bahn
        let best = Infinity, bu = c.u;
        for (const p of c.P.pts) { const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < best) { best = d; bu = p.s; } }
        c.u = bu;
      }
    }
    return true;
  }

  // ---------- Tanklaster: Beschuss, Explosion, Wrack ----------
  damage(c, n = 1) {
    if (c.kind !== 'tanker' || c.dead) return false;
    c.hp -= n;
    if (c.hp <= 0) { this.explode(c); return true; }
    return false;
  }
  explode(c) {
    if (c.dead) return;
    c.dead = true; c.deadT = 25; c.fuse = 0; c.knock = null; c.speed = 0; c.hp = 0;
    setBurnt(c.model, true);
    this.shockwave(c.x, c.y, c.z, 22, 18000, 14, c, c.byPlayer);
    this.onExplode && this.onExplode(c);
  }
  // Druckwelle schiebt den umliegenden Verkehr weg (Impuls ~ 1/Masse), Tanklaster im Umkreis
  // igniteR zünden mit (auch für Raketen-Einschläge)
  shockwave(x, y, z, R, power, igniteR, except = null, byPlayer = false) {
    for (const o of this.cars) {
      if (o === except || o.dead || o.hidden || Math.abs(o.y - y) > 6) continue;
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz);
      if (d > R || d < 0.1) continue;
      if (o.kind === 'tanker' && d < igniteR) { if (!(o.fuse > 0)) o.fuse = 0.25 + Math.random() * 0.3; if (byPlayer) o.byPlayer = true; continue; }
      const k = 1 - d / R, dv = power * k / (o.mass ?? TMASS);
      const kn = o.knock || { vx: Math.sin(o.heading) * o.speed, vz: Math.cos(o.heading) * o.speed, w: 0 };
      kn.vx += dx / d * dv; kn.vz += dz / d * dv; kn.w += (Math.random() - 0.5) * dv * 0.4;
      o.knock = kn;
    }
  }
  // ---------- Rennstrecke freihalten ----------
  // Während eines Straßenrennens fährt auf der Route kein Verkehr in Fahrtrichtung des Rennens;
  // Gegenverkehr bleibt. Autos biegen nicht mehr in Rennrichtung auf die Route ein, wer schon drauf
  // ist, wird abseits (> 80 m vom Spieler) neu eingesetzt.
  // beide = true: auch kein Gegen- und Querverkehr (Intro)
  // beide = 'sperre': abgesperrte Rennstrecke, dazu halten Autos in den Seitenstraßen vor der Absperrung an
  setClear(route, beide = false) {
    if (!route) { this.clear = null; return; }
    const G = 16, cells = new Map(), sperre = beide === 'sperre';
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i];
      if (!a || !b) continue;   // null = Lücke zwischen zwei Teilstücken
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      if (L < 0.01) continue;
      const sg = { ax: a.x, az: a.z, tx: (b.x - a.x) / L, tz: (b.z - a.z) / L, L, y: a.y != null && b.y != null ? (a.y + b.y) / 2 : null };
      const r = sperre ? 14 : 10;
      for (let gx = Math.floor((Math.min(a.x, b.x) - r) / G); gx <= Math.floor((Math.max(a.x, b.x) + r) / G); gx++)
        for (let gz = Math.floor((Math.min(a.z, b.z) - r) / G); gz <= Math.floor((Math.max(a.z, b.z) + r) / G); gz++) {
          const k = gx * 4096 + gz; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(sg);
        }
    }
    this.clear = { G, cells, beide, sperre, r2: sperre ? 169 : 81, nodes: new Map() };
    const pl = this.player || { x: route[0].x, z: route[0].z };
    for (const c of this.cars) if (!c.dead && !c.hidden && this.onRoute(c.x, c.z, c.y, c.heading)) this.relocate(c, pl);
  }
  // Liegt (x, z) auf der Route (bis 9 m neben der Linie) und zeigt die Fahrtrichtung h in Rennrichtung?
  onRoute(x, z, y, h) {
    const C = this.clear; if (!C) return false;
    const list = C.cells.get(Math.floor(x / C.G) * 4096 + Math.floor(z / C.G)); if (!list) return false;
    const fx = Math.sin(h), fz = Math.cos(h);
    for (const sg of list) {
      if (y != null && sg.y != null && Math.abs(y - sg.y) > 4) continue; // Brücke/Highway darüber zählt nicht
      const t = Math.max(0, Math.min(sg.L, (x - sg.ax) * sg.tx + (z - sg.az) * sg.tz));
      const dx = x - (sg.ax + sg.tx * t), dz = z - (sg.az + sg.tz * t);
      if (dx * dx + dz * dz < C.r2 && (C.beide || fx * sg.tx + fz * sg.tz > 0.3)) return true;
    }
    return false;
  }
  // Kreuzung liegt auf der abgesperrten Rennstrecke: davor anhalten statt durch die Reifen zu fahren
  gesperrt(n) {
    const C = this.clear; if (!C || !C.sperre) return false;
    let v = C.nodes.get(n);
    if (v === undefined) C.nodes.set(n, v = this.onRoute(n.x, n.z, n.y ?? null, 0));
    return v;
  }
  relocate(c, player) {
    if (c.parked) return;
    if (c.chase) { this.spawnChase(c.chase, player); return; }
    c.knock = null; c.wait = 0;
    if (c.mode === 'hw') { c.dir = -1; c.s = Math.min(this.world.hwPath.len - 1, this.hwB + 35); c.speed = c.max * 0.8; return; }
    c.speed = 0;
    const edges = this.graph.edges.filter((e) => e.len > 30 && e.cls !== 'country');
    for (let i = 0; i < 40; i++) {
      const e = edges[Math.floor(Math.random() * edges.length)], dir = Math.random() < 0.5 ? 1 : -1;
      this.enterEdge(c, e, dir, 0, 0.5);
      const p = polyAt(c.P, c.u), q = polyAt(c.P, c.u + 1);
      c.x = p.x; c.z = p.z; c.y = p.y; c.yT = p.y; c.heading = Math.atan2(q.x - p.x, q.z - p.z);
      if (Math.hypot(p.x - player.x, p.z - player.z) > 80 && !this.onRoute(p.x, p.z, p.y, c.heading)) return;
    }
  }
  respawn(c, player) {
    c.dead = false; c.hp = c.kind === 'tanker' ? TANKER_HP : Infinity; c.knock = null; c.wait = 0; c.byPlayer = false; c.hitBy = null;
    setBurnt(c.model, false);
    if (c.mode === 'hw') {
      // kommt aus dem Tunnel neu
      // kommt im Westen aus dem Tunnel neu
      c.dir = -1; c.s = Math.min(this.world.hwPath.len - 1, this.hwB + 35);
      c.speed = c.max * 0.8;
    } else {
      const edges = this.graph.edges.filter((e) => e.len > 30 && e.cls !== 'country');
      let e = edges[0];
      for (let i = 0; i < 20; i++) { e = edges[Math.floor(Math.random() * edges.length)]; const p = pathAt(e.path, e.len / 2); if (Math.hypot(p.x - player.x, p.z - player.z) > 80) break; }
      this.enterEdge(c, e, 1, 0, 0.5);
      const p = polyAt(c.P, c.u); c.x = p.x; c.z = p.z; c.y = p.y;
    }
  }
  // ---------- Autotransporter: befahrbare Rampe + Oberdeck ----------
  // Ortskoordinaten eines Punkts zum LKW: f vorwärts ab Mitte, q quer
  local(c, x, z) {
    const s = Math.sin(c.heading), co = Math.cos(c.heading), dx = x - c.x, dz = z - c.z;
    return { f: dx * s + dz * co, q: dx * co - dz * s };
  }
  // Höhe der Fahrfläche unter (x, z), wenn höchstens 1,1 m über y – sonst -Infinity
  surfaceAt(x, z, y) {
    let best = -Infinity;
    for (const c of this.cars) {
      if (c.kind !== 'carrier' || c.hidden || c.dead || Math.abs(x - c.x) > 9 || Math.abs(z - c.z) > 9) continue;
      const { f, q } = this.local(c, x, z);
      if (Math.abs(q) > 1.25) continue;
      const h = carrierDeck(f);
      if (h < 0) continue;
      const top = c.y + h;
      if (top <= y + 1.1 && top > best) { best = top; this.surfHit = c; }
    }
    return best;
  }
  // Auto fährt (oder steht) auf der Rampe bzw. dem Deck: dann keine Kasten-Kollision.
  // Maßgeblich ist die Deckhöhe unter der Wagennase – so rollt man von hinten auf die
  // flache Rampenspitze, prallt aber seitlich an den hohen Teilen ab.
  overDeck(c, car) {
    const { f, q } = this.local(c, car.x, car.z);
    if (Math.abs(q) > 1.25 + 0.6) return false;
    const fn = f + Math.cos(car.heading - c.heading) * 2.3;
    const h = carrierDeck(Math.max(-8.25, Math.min(8.25, fn)));
    return car.y + 0.6 >= c.y + h;
  }
  // Geschwindigkeit des LKW in Weltkoordinaten
  velOf(c) {
    const k = c.knock;
    return k ? { x: k.vx, z: k.vz } : { x: Math.sin(c.heading) * c.speed, z: Math.cos(c.heading) * c.speed };
  }

  // Strahl (Schuss) gegen alle Fahrzeuge: nächster Treffer { c, t } oder null.
  // Fahrzeug als Kasten (Grundriss + Höhe), Strahl horizontal in Höhe y.
  raycast(x, y, z, dx, dz, maxT) {
    let best = null;
    for (const c of this.cars) {
      if (c.hidden) continue;
      const d = c.model.dims || { W: 1.9, L: 4.5 }, H = d.H || 1.5;
      if (y < c.y || y > c.y + H) continue;
      const t = rayBox(x, z, dx, dz, maxT, c.x, c.z, c.heading, d.L / 2, d.W / 2);
      if (t < maxT && (!best || t < best.t)) best = { c, t };
    }
    return best;
  }

  // Zusammenstoß eines Fahrzeugs (Spieler/Polizei) mit dem Verkehr: echter Stoß mit Massen,
  // Kontaktpunkt und Drehimpuls (Physik in src/physics.js)
  collide(car, onHit, massScale = 1) {
    for (const c of this.cars) {
      if (c.kind === 'carrier' && this.overDeck(c, car)) continue; // fährt auf Rampe/Deck
      const reach = (c.hl ?? 2.3) + 3.7; // halbe Länge + halbe Spielerlänge + Rand (LKW sind lang)
      if (c.hidden || Math.abs(car.x - c.x) > reach || Math.abs(car.z - c.z) > reach || Math.abs(car.y - c.y) > 2) continue;
      const A = carBody(car);
      A.m *= massScale; A.I *= massScale; // robuste Autos (Pickup) zählen schwerer
      const d = c.model.dims || { W: 1.9, L: 4.5 };
      const k = c.knock;
      const m = c.dead ? Infinity : c.mass ?? TMASS; // Wrack steht fest
      // Autotransporter: Kollisionskasten nur dort, wo das Deck mehr als CARRIER_STEP über dem
      // Wagenboden liegt – die flache Rampe hinten blockiert nie (Optik bleibt unverändert)
      let hl = d.L / 2, off = 0;
      if (c.kind === 'carrier') {
        const rel = car.y - c.y + CARRIER_STEP;
        let fc = -hl;
        while (fc < hl && carrierDeck(fc) <= rel) fc += 0.1;
        if (fc >= hl) continue; // Auto liegt über dem ganzen Wagen
        hl = (d.L / 2 - fc) / 2; off = fc + hl;
      }
      const so = Math.sin(c.heading) * off, co = Math.cos(c.heading) * off;
      const B = { x: c.x + so, z: c.z + co, h: c.heading, hw: d.W / 2, hl, m, I: c.mass ? m * (d.L * d.L + d.W * d.W) / 12 : m * 1.7,
        vx: k ? k.vx : Math.sin(c.heading) * c.speed, vz: k ? k.vz : Math.cos(c.heading) * c.speed, w: k ? k.w : 0 };
      const ct = boxContact(A, B);
      if (!ct) continue;
      const v0x = A.vx, v0z = A.vz;
      const j = resolve(A, B, ct, 0.3, 0.5);
      writeCar(car, A);
      if (c.dead) continue;
      c.x = B.x - so; c.z = B.z - co;
      if (j > 0) {
        const dv = Math.hypot(A.vx - v0x, A.vz - v0z);
        knock(car, dv);
        c.knock = { vx: B.vx, vz: B.vz, w: B.w };
        onHit && onHit(dv);
        if (car === this.player && dv > 1) this.honk(c, 8); // gerammt -> hupt
        // Aufprallgeschwindigkeit (Annäherung am Kontakt) aus dem Stoßimpuls: v = j / ((1+e)·m_red)
        const vClose = j / (1.3 * (A.m * B.m) / (A.m + B.m));
        if (c.kind === 'tanker' && vClose > TANKER_CRASH) { c.hitBy = car; this.explode(c); }
      }
    }
  }
}
