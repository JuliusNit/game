// Straßenrennen (grüne Kreise) und Drift-Wertung (lila Kreise).
// Straßenrennen: im Kreis anhalten, Gegner-Gruppe wählen (2–3 Gegner, Einsatz), Ladebildschirm,
// alle Autos stehen in der Startaufstellung, Countdown, dann quer durch die Stadt zum Ziel (Zielflagge
// + Navi-Route). Gegner fahren die Route mit Kurven-Tempo (bremsen vor Kurven), Platzierung live.
// Drift-Strecke: Pylonen-Parcours auf dem Driftplatz bzw. Runden im Sternplatz-Kreisel (siehe driftcourse.js),
// Tore der Reihe nach, Punkte aus Tempo × Winkel × Kette minus Abzüge, Zeitbonus, Medaille, Bestwert.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { buildMarkerIcon } from './markericon.js';
import { COURSES, buildCourse, locate, ConeField, buildGateLine } from './driftcourse.js';
import { takeSzene, freeSzene, szeneModel } from './szene.js';
import { POOL, buildRoute, buildTour, lenClass, tourLimit, tourNeed } from './racepool.js';
import { CLASSES, classOf, classBadge, buildInClass } from './klassen.js';

const NAMES = ['Rico', 'Yuki', 'Nina', 'Emre', 'Lars', 'Kaya', 'Jonas', 'Mira', 'Tarek', 'Zoe', 'Ben', 'Ilka'];
const TIERS = [
// Stufe = Können der Fahrer (Kurvengrip, Gas) und Höhe des Einsatzes; die Autos sind immer in der Leistungsklasse
// des Spielers (klassen.js), Einsatz und Preisgeld steigen mit der Klasse (CLASSES[].k)
  { label: 'Locker', opp: 2, bet: 400, grip: 7.0, thr: 0.9, prize: 0.8 },
  { label: 'Ernst', opp: 3, bet: 2000, grip: 8.2, thr: 1, prize: 2 },
  { label: 'Profi', opp: 3, bet: 6000, grip: 9.2, thr: 1, prize: 4.5 },
];
const PERF = ['engine', 'intake', 'turbo', 'exhaust', 'gearbox', 'tires'];
const LOOK = ['front', 'side', 'rear', 'fender', 'wing', 'rims'];
const PEN = { cone: 300, gate: 600, off: 400, time: 60 };  // Drift-Strecke: Abzüge und Zeitbonus je Sekunde
const MEDALS = [['Gold', 0xf1c40f, 1500], ['Silber', 0xc8ccd2, 600], ['Bronze', 0xcd7f32, 200]];

export class StreetRaces {
  // ctx: { city, world, nav, traffic, player, Car, buildCarModel, computeStats, defaultState, PARTS, PAINTS, audio, toast, fmt,
  //        state, saveState, setDialog(bool), playerStats(), wanted(), resetCamera(), addMarker(m), removeMarker(m) }
  constructor(ctx) {
    this.c = ctx;
    this.pool = ctx.pool || POOL;   // Strecken-Pool: alte Welt racepool.js, neue Welt neuwelt/strecken.js
    this.race = null;   // Straßenrennen
    this.drift = null;  // Drift-Wertung
    this.offerMarks = [];
    this.buildUI();
  }

  // ---------------------------------------------------------------- Strecken-Pool, 3 Angebote
  // Strecke eines Pool-Eintrags vorbereiten (einmal): Navi-Route, Länge, Startpunkt, Geld
  prep(p) {
    if (p.ready !== undefined) return p.ready;
    const { world, nav } = this.c;
    p.ready = false;
    if (p.kind === 'drag') { if (!this.prepDrag(p)) return false; }
    else if (p.course) p.len = p.len || 440;
    else if (p.ring) {
      const rb = (world.rounds || []).find((r) => r.name === p.ring);
      if (!rb) return false;
      const cx = rb.x ?? rb.cx, cz = rb.z ?? rb.cz;
      const near = world.roadPoints.map((q) => ({ q, d: Math.hypot(q.x - cx, q.z - cz) })).filter((o) => o.d > rb.rOut + 11 && o.d < rb.rOut + 29).sort((a, b) => a.d - b.d)[0];
      if (!near) return false;
      Object.assign(p, { x: near.q.x, z: near.q.z, rb, cx, cz });
      const laps = p.laps || COURSES.ring.laps;
      p.len = Math.round(Math.PI * (rb.rIn + rb.rOut) * laps);
      const k = Math.min(1.6, (rb.rIn + rb.rOut) / 30);   // große Kreisel: mehr Punkte möglich
      p.need = [7000, 4500, 2000].map((v) => Math.round(v * k * laps / 3 / 100) * 100);
    } else {
      const r = buildRoute(nav, p.wp, world);
      if (!r) { console.warn('Strecke geht nicht:', p.id); return false; }
      p.route = r;
      p.len = Math.round(routeLen(r));
      if (p.kind === 'drift') p.need = tourNeed(p.len, PEN.time);
      // Marker: ein Stück auf der Strecke, rechte Fahrbahnhälfte
      const st = this.startFrame(r, p.kind === 'street' ? 12 : 4);
      Object.assign(p, { x: st.x, z: st.z, y: st.y });
    }
    p.cls = lenClass(p.len);
    p.ready = true;
    return true;
  }
  // Straßen-Drag (neue Welt): gerade Strecke ab a in Richtung dir, Spuren nach Fahrbahnbreite, geprüft auf Fahrbahn
  // samt Bremsweg (beide Spuren, keine Stufe, kein Hindernis); p.strip geht an DragRace
  prepDrag(p) {
    const { world } = this.c;
    const [ax, az] = p.a, L0 = Math.hypot(...p.dir), dx = p.dir[0] / L0, dz = p.dir[1] / L0;
    const y = world.topAt(ax, az, 14.5);
    const at = (lat, s) => ({ x: ax + dx * s - dz * lat, z: az + dz * s + dx * lat });
    // Fahrbahn rechts der Mitte: schmalste Stelle der Strecke (Einmündungen machen sie stellenweise breiter)
    let wr = 1e9;
    for (let s = 0; s <= p.len; s += 15) { const x = ax + dx * s, z = az + dz * s; wr = Math.min(wr, this.gateAt([{ x, z, y }, { x: x + dx * 10, z: z + dz * 10, y }], 0, false).wr); }
    const g = { wr };
    // breite Straße: beide Autos rechts der Mitte; schmal: Spieler links (Gegenfahrbahn, verkehrsfrei), Gegner rechts
    const lanes = g.wr >= 6.4 ? [g.wr - 5, g.wr - 1.7] : [-1.75, 1.75];
    // Bremsweg hinter dem Ziel: gemessen ~210 m aus 240 km/h (Viertelmeile), ~150 m aus 200 km/h (Achtelmeile)
    const brake = p.brake || (p.len > 300 ? 230 : 170);
    const S = { x: ax, z: az, y, dx, dz, lanes, tree: 0, len: p.len, brake };
    // Ampel-Mast 6 m hinter der Startlinie auf dem Gehweg rechts; ohne Gehweg (Brücke) am rechten Fahrbahnrand
    const wr6 = this.gateAt([{ x: ax + dx * 6, z: az + dz * 6, y }, { x: ax + dx * 16, z: az + dz * 16, y }], 0, false).wr;
    const side = at(wr6 + 0.9, 6), ts = world.topAt(side.x, side.z, y + 3);
    S.tree = !world.isRoad(side.x, side.z, ts + 0.3) && Math.abs(ts - y - 0.15) < 0.3 ? wr6 + 0.9 : Math.max(lanes[1] + 2, wr6 - 0.8);   // Ampel-Mast rechts am Fahrbahnrand (Gehweg)
    for (let s = -12; s <= p.len + brake; s += 1) for (const lat of [lanes[0] - 1, lanes[0], lanes[0] + 1, lanes[1] - 1, lanes[1], lanes[1] + 1]) {
      const q = at(lat, s), t = world.topAt(q.x, q.z, y + 0.5);
      if (!world.isRoad(q.x, q.z, t + 0.3) || Math.abs(t - y) > 0.6) { console.warn('Drag-Strecke nicht frei:', p.id, s, lat.toFixed(1), q.x.toFixed(1), q.z.toFixed(1), t.toFixed(2)); return false; }
    }
    p.strip = S;
    p.route = []; for (let s = 0; s <= p.len; s += 3) p.route.push({ ...at(0, s), y });
    const st = at(lanes[0], -14);
    Object.assign(p, { x: st.x, z: st.z, y });
    return true;
  }
  // Geld eines Angebots (für die Karte): höchstens möglicher Gewinn (Sieg gegen „Profi“ bzw. Gold-Medaille)
  money(p) {
    if (p.kind === 'drag') return Math.round(8000 * CLASSES[this.myClass()].k / 50) * 50;   // Wette gegen „Profi“ (dragrace.js)
    if (p.kind === 'street') { const T = TIERS[2]; return this.prize(p, T) + this.bet(p, T) * T.opp; }
    return Math.floor(p.need[0] / 20) + this.medalPay(p, 0);
  }
  // Einsatz wächst mit der Streckenlänge (700 m = Grundeinsatz, 0,6- bis 2-fach)
  bet(p, T, ci = this.myClass()) { return Math.round(T.bet * CLASSES[ci].k * Math.max(0.6, Math.min(2, p.len / 700)) / 50) * 50; }
  prize(p, T, ci = this.myClass()) { return Math.round(p.len * T.prize * CLASSES[ci].k / 50) * 50; }
  // Leistungsklasse des Spieler-Autos (0 = D … 5 = S+)
  myClass() { return classOf(this.c.playerStats()); }
  medalPay(p, mi) { return Math.round(MEDALS[mi][2] * Math.max(0.6, p.len / 400) / 50) * 50; }
  // Punkt bei Strecken-Meter s, seitlich lat Meter rechts der Mitte (Fahrtrichtung aus der Route)
  startFrame(r, s, lat = null) {
    const { world } = this.c;
    let acc = 0, i = 1;
    while (i < r.length - 1 && acc + Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z) < s) { acc += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); i++; }
    const g = this.gateAt(r, i, false);
    const o = lat ?? Math.min(g.wr * 0.5, 3);
    const x = g.x + g.rx * o, z = g.z + g.rz * o;
    return { x, z, y: world.topAt(x, z, g.y + 0.5), h: Math.atan2(g.dx, g.dz), g, i };
  }
  // 3 Angebote aus dem Pool: mind. ein Rennen und eine Drift-Strecke, möglichst kurz/mittel/lang gemischt,
  // nichts, was gerade erst dran war
  pickOffers(exclude = []) {
    const recent = this.c.state.raceRecent || [];
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let cand = shuffle(this.pool.filter((p) => !exclude.includes(p.id) && this.prep(p)));
    const fresh = cand.filter((p) => !recent.includes(p.id));
    if (fresh.length >= 3) cand = [...fresh, ...cand.filter((p) => recent.includes(p.id))];
    const out = [];
    const take = (f) => { const p = cand.find((q) => !out.includes(q) && f(q)); if (p) out.push(p); };
    // erstes Angebot: etwa jedes dritte Mal ein Drag-Rennen (gerade Straße), sonst ein Straßenrennen
    if (Math.random() < 0.35) take((p) => p.kind === 'drag');
    take((p) => p.kind === 'street');
    take((p) => p.kind === 'drift' && p.cls !== out[0]?.cls);
    take((p) => !out.some((q) => q.cls === p.cls));
    while (out.length < 3 && out.length < cand.length) take(() => true);
    return out;
  }
  // Angebote aus dem Spielstand holen (oder neu würfeln) und die Kartenmarker setzen
  initOffers() {
    const { state, saveState } = this.c;
    let ids = (state.raceOffers || []).filter((id) => { const p = this.pool.find((q) => q.id === id); return p && this.prep(p); });
    if (ids.length !== 3) { ids = this.pickOffers().map((p) => p.id); state.raceOffers = ids; saveState(state); }
    this.setMarkers(ids);
  }
  setMarkers(ids) {
    for (const m of this.offerMarks) this.c.removeMarker(m);
    this.offerMarks = ids.map((id) => {
      const p = this.pool.find((q) => q.id === id);
      const km = p.len >= 1000 ? (p.len / 1000).toFixed(1).replace('.', ',') + ' km' : p.len + ' m';
      return this.c.addMarker({ kind: p.kind, x: p.x, z: p.z, y: p.y, color: { street: 0x2ecc71, drag: 0xff8c1a }[p.kind] ?? 0xb06bff, spot: p,
        label: [p.name, `${{ street: 'Rennen', drag: 'Drag' }[p.kind] || 'Drift'} · ${km} · bis ${this.c.fmt(this.money(p))}`], preview: p.route ? p.route.filter((_, i) => i % 3 === 0) : null });
    });
  }
  // Strecke p unter die drei Angebote nehmen (Vorschlag von Voss, story/begleiter.js): ersetzt eins derselben Art
  anbieten(p) {
    const { state, saveState } = this.c, ids = [...(state.raceOffers || [])];
    if (ids.includes(p.id)) return;
    const i = ids.findIndex((id) => this.pool.find((q) => q.id === id)?.kind === p.kind);
    ids[i < 0 ? ids.length - 1 : i] = p.id;
    state.raceOffers = ids; saveState(state); this.setMarkers(ids);
  }
  // nach einer zu Ende gefahrenen Strecke: drei neue Angebote
  reroll(done) {
    const { state, saveState } = this.c;
    state.raceRecent = [done.id, ...(state.raceRecent || []).filter((id) => id !== done.id)].slice(0, 6);
    const ids = this.pickOffers([...(state.raceOffers || []), done.id]).map((p) => p.id);
    state.raceOffers = ids;
    saveState(state);
    this.setMarkers(ids);
    this.c.toast('Neue Strecken auf der Karte!', '#2ecc71');
  }

  // ---------------------------------------------------------------- Oberfläche
  buildUI() {
    const mk = (id, cls, html = '') => { const el = document.createElement('div'); el.id = id; el.className = cls; el.innerHTML = html; document.body.appendChild(el); return el; };
    this.el = mk('race-ui', 'hidden');
    this.load = mk('race-load', 'hidden', '<div class="logo" id="race-logo"></div><div id="race-load-t"></div><div class="drag-bar"><i></i></div>');
    this.hud = mk('race-hud', 'hidden');
  }
  show(html) { this.el.innerHTML = html; this.el.classList.remove('hidden'); this.c.setDialog(true); }
  hide() { this.el.classList.add('hidden'); this.c.setDialog(false); }
  loading(logo, text, color, then) {
    this.load.querySelector('#race-logo').innerHTML = logo;
    this.load.querySelector('#race-load-t').textContent = text;
    this.load.style.setProperty('--acc', color);
    this.load.classList.remove('hidden');
    this.c.setDialog(true);
    const bar = this.load.querySelector('.drag-bar i');
    bar.style.transition = 'none'; bar.style.width = '0%';
    requestAnimationFrame(() => { bar.style.transition = 'width 1.6s linear'; bar.style.width = '100%'; });
    this.c.audio.beep(440, 0.08);
    setTimeout(() => { then(); this.load.classList.add('hidden'); this.c.setDialog(false); this.c.resetCamera(); }, 1700);
  }
  offer(m) {
    if (this.active) return;
    if (this.c.wanted() > 0) { this.c.toast('Mit der Polizei im Nacken fährt hier keiner gegen dich!', '#e74c3c'); return; }
    if (m.kind === 'street') this.offerStreet(m.spot); else this.offerDrift(m.spot);
  }

  // ---------------------------------------------------------------- Straßenrennen
  offerStreet(spot) {
    const { state, fmt } = this.c;
    // Gegner-Gruppen einmal je Besuch auswürfeln
    // (neu, wenn das eigene Auto inzwischen in einer anderen Klasse ist): alle Gegner in der Klasse des Spielers
    const ci = this.myClass();
    if (!spot.groups || spot.groupsT < performance.now() - 120000 || spot.groupsCls !== ci) {
      spot.groupsT = performance.now(); spot.groupsCls = ci;
      let ni = Math.floor(Math.random() * NAMES.length);
      spot.groups = TIERS.map((T, tier) => ({ T: { ...T, bet: this.bet(spot, T, ci), tier, ci }, opp: Array.from({ length: T.opp }, () => ({ name: NAMES[ni++ % NAMES.length], stats: buildInClass(ci, tier) })) }));
    }
    // Szene-Autos am Treffpunkt sind die Profis, aber nur wenn alle in derselben Klasse fahren
    if (spot.meet && spot.meet.members.every((m) => classOf(m.stats) === ci)) spot.groups[2].opp = spot.meet.members.map((m) => ({ name: m.name, stats: m.stats }));
    const rows = spot.groups.map((g, i) => {
      const can = state.infinite || state.money >= g.T.bet;
      return `<button class="drag-opp${can ? '' : ' off'}" data-i="${i}"${can ? '' : ' disabled'}>
        <span class="tier t${i}">${g.T.label}</span> ${g.opp.length + 1} Autos · Klasse ${classBadge(ci)}<br>
        ${g.opp.map((o) => `<b>${o.name}</b> ${o.stats.carName}`).join(' · ')}<br>
        Einsatz: <b>${fmt(g.T.bet)}</b> · Sieg: +${fmt(g.T.bet * g.opp.length + this.prize(spot, g.T, ci))}</button>`;
    }).join('');
    this.show(`<div class="drag-box race-green"><div class="drag-title">STRASSENRENNEN</div>
      <div class="drag-sub"><b>${spot.name}</b> · ${spot.len} m · ${spot.cls}<br>${spot.desc}</div>
      <div class="drag-sub">Dein Auto: ${this.c.playerStats().carName} · Klasse ${classBadge(ci)} – du fährst nur gegen Autos deiner Klasse.</div>
      <div class="drag-sub">Durch die Checkpoints zur Zielflagge. Wer zuerst ankommt, kassiert alle Einsätze und das Preisgeld (je länger die Strecke, desto mehr). Platz 2 bekommt seinen Einsatz zurück.</div>
      ${rows}<button class="big alt" id="race-no">Lieber nicht</button></div>`);
    this.el.querySelectorAll('.drag-opp').forEach((b) => b.addEventListener('click', () => { this.hide(); this.startStreet(spot, spot.groups[+b.dataset.i]); spot.groups = null; }));
    this.el.querySelector('#race-no').addEventListener('click', () => this.hide());
  }
  startStreet(spot, grp) {
    const { world, Car, buildCarModel, city, player } = this.c;
    this.loading('STREET<span>RACE</span>', `${grp.opp.map((o) => o.name).join(', ')} und du · Einsatz ${this.c.fmt(grp.T.bet)}`, '#2ecc71', () => {
      // Startaufstellung auf der festen Strecke: zwei Reihen (12 m und 4 m nach Streckenanfang), rechte Fahrbahnhälfte;
      // ist die zu schmal, steht die innere Spalte auf der Gegenfahrbahn
      const g0 = this.startFrame(spot.route, 12).g, wr = g0.wr;
      // vom rechten Bordstein aus gemessen (Mittelstreifen breiter Straßen liegt in der Mitte)
      const l2 = Math.max(1.4, wr - 1.9), l1 = l2 - 2.8;
      const slot = (row, lane) => { const f = this.startFrame(spot.route, row ? 4 : 12, lane ? l2 : l1); return f; };
      const route = spot.route.slice(this.startFrame(spot.route, 12).i), cum = cumLen(route);
      const prof = speedProfile(route, cum, grp.T.grip);
      // Startaufstellung: Spieler hinten links, Gegner davor/daneben
      const slots = [slot(0, 0), slot(0, 1), slot(1, 1), slot(1, 0)];   // Spieler: hinten, rechte Spalte
      const ps = slots[3];
      this.closeMeet(spot); spot.meetTry = 1;   // die Szene-Autos stellen sich zum Start auf (bzw. schauen nicht mehr zu)
      player.reset(ps.x, ps.z, ps.h, ps.y + 0.3);
      const racers = grp.opp.map((o, i) => {
        const s = slots[i];
        const car = new Car(o.stats, world);
        car.reset(s.x, s.z, s.h, s.y + 0.3);
        const model = buildCarModel(o.stats, { glowLight: false });
        city.add(model.group);
        car.syncModel(model);
        return { ...o, car, model, idx: 0, s: 0, stuck: 0, rev: 0, lost: 0, done: null, react: 0.15 + Math.random() * 0.35 };
      });
      // Checkpoints: Linie quer über die Fahrbahn (Bordstein bis Bordstein) mit Flagge an jedem Ende, etwa alle 120 m;
      // die letzte ist das Ziel; der Reihe nach durchfahren
      const total = cum[cum.length - 1], cps = [];
      const nCp = Math.max(1, Math.round(total / 120));
      for (let k = 1; k <= nCp; k++) {
        let i = 0; while (i < route.length - 1 && cum[i] < total * k / nCp) i++;
        if (k === nCp) i = route.length - 1;
        cps.push(this.gateAt(route, i, k === nCp));
      }
      const flag = cps[cps.length - 1];
      this.race = { spot, T: grp.T, route, cum, prof, total, racers, flag, cps, cp: 0, phase: 'count', clock: 0, me: { idx: 0, s: 0, done: null, scanT: 0 }, last: -1 };
      this.c.traffic.setClear(route); // Route in Rennrichtung verkehrsfrei, Gegenverkehr bleibt
      this.showCp();
      this.hud.classList.remove('hidden');
      this.hud.innerHTML = 'Countdown …';
    });
  }
  // Checkpoint-Tor an Routenpunkt i: Fahrtrichtung aus der Route, Fahrbahnbreite seitlich abtasten
  // (nur Fahrbahn, Mittelstreifen bis 3 m wird überbrückt; Gehweg und Häuser zählen nicht)
  gateAt(route, i, last) {
    const { world } = this.c;
    const a = route[Math.max(0, i - 3)], b = route[Math.min(route.length - 1, i + 3)];
    let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const rx = -dz, rz = dx;                                  // rechts in Fahrtrichtung
    const c = route[i], y = world.topAt(c.x, c.z, (c.y ?? 14) + 0.5);
    const reach = (sgn) => {
      let edge = 0, gap = 0;
      for (let t = 0.25; t < 18; t += 0.25) {
        if (world.isRoad(c.x + rx * t * sgn, c.z + rz * t * sgn, y)) { edge = t; gap = 0; } else if ((gap += 0.25) > 3) break;
      }
      return edge + 0.15;
    };
    const wl = reach(-1), wr = reach(1);
    return { i, x: c.x, z: c.z, y, dx, dz, rx, rz, wl, wr, last };
  }
  buildGate(g, col = 0x2ecc71) {
    const grp = new THREE.Group();
    const W = Math.max(8, Math.round((g.wl + g.wr) * 16)), D = 8;
    const vg = new VoxGrid(W, 1, D);
    const pal = [, { color: col, group: 'glow', jitter: 0 }, { color: 0xf2f2f2, group: 'glow', jitter: 0 }];
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) vg.set(x, 0, z, g.last ? (((x >> 2) + (z >> 2)) % 2 ? 2 : 1) : 1);
    const line = geometriesToGroup(vg.mesh(pal, 1 / 16, [-g.wl, 0, -D / 32]), { castShadow: false });
    line.position.y = 0.02;
    grp.add(line);
    // Flaggen: Mast genau an der Fahrbahnkante, Tuch zeigt über die Straße, Vorderseite zum Fahrer
    const face = Math.atan2(-g.dx, -g.dz);
    for (const side of [-1, 1]) {
      const f = buildMarkerIcon(this.c.flagArt, col);
      const edge = side < 0 ? -g.wl : g.wr;
      f.position.set(edge - side * 0.72, 1, 0);
      f.rotation.y = side < 0 ? 0 : Math.PI;
      grp.add(f);
    }
    grp.position.set(g.x, g.y, g.z);
    grp.rotation.y = face;                                 // lokales +x = rechts in Fahrtrichtung, +z zum Fahrer
    return grp;
  }
  // nur der nächste und übernächste Checkpoint stehen (Linie mit Flaggen), auf der Karte als Flaggen-Symbol
  showCp() {
    const R = this.race;
    for (const [k, c] of R.cps.entries()) {
      const want = k >= R.cp && k <= R.cp + 1;
      if (want && !c.mesh) { c.mesh = this.buildGate(c); this.c.city.add(c.mesh); c.m = this.c.addMarker({ kind: 'checkpoint', x: c.x, z: c.z, y: c.y, color: 0x2ecc71, mapOnly: true }); }
      if (!want && c.mesh) { this.c.city.remove(c.mesh); c.mesh = null; this.c.removeMarker(c.m); c.m = null; }
    }
  }
  // Fortschritt auf der Route (Index des nächsten Punkts, nur vorwärts in einem Fenster)
  progress(o, x, z, win) {
    const R = this.race, r = R.route;
    let bi = o.idx, bd = 1e9;
    for (let i = Math.max(0, o.idx - 6); i < Math.min(r.length, o.idx + win); i++) { const d = (r[i].x - x) ** 2 + (r[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    o.idx = bi; o.s = R.cum[bi]; o.off = Math.sqrt(bd);
  }
  driveNpc(o, dt) {
    const R = this.race, r = R.route, c = o.car;
    this.progress(o, c.x, c.z, 40);
    if (o.done != null) { c.update(dt, halt(c)); return; }
    // Ziel vorausschauend auf der Route
    const look = o.s + 6 + c.speed * 0.45;
    let k = o.idx; while (k < r.length - 1 && R.cum[k] < look) k++;
    const desired = Math.atan2(r[k].x - c.x, r[k].z - c.z);
    const diff = wrap(desired - c.heading);
    let inp = { throttle: R.T.thr, brake: 0, handbrake: false, steer: clamp(-diff * 2.4, -1, 1) };
    // Kurventempo: Profil ein Stück voraus
    let j = o.idx; while (j < r.length - 1 && R.cum[j] < o.s + 4) j++;
    const vt = R.prof[j];
    if (c.speed > vt + 0.8) { inp.throttle = 0; inp.brake = clamp((c.speed - vt) / 4, 0.3, 1); }
    else if (c.speed > vt - 1.5) inp.throttle *= 0.5;
    if (Math.abs(diff) > 1.4) inp.throttle = Math.min(inp.throttle, 0.4);
    // Gummiband: weit vor dem Spieler etwas Gas weg
    if (o.s - R.me.s > 90) inp.throttle *= 0.8;
    // festgefahren: zurücksetzen, notfalls auf die Route stellen
    if (c.speed < 1.5 && o.rev <= 0) o.stuck += dt; else o.stuck = 0;
    if (o.stuck > 1.2) { o.rev = 1.1; o.stuck = 0; o.lost++; }
    if (o.rev > 0) { o.rev -= dt; inp = { throttle: 0, brake: 1, handbrake: false, steer: clamp(diff * 2, -1, 1) }; }
    if (o.off > 22 || o.lost > 3) this.respawn(o);
    c.update(dt, inp);
  }
  respawn(o) {
    const R = this.race, r = R.route, i = Math.max(0, o.idx - 2), n = r[Math.min(r.length - 1, i + 3)];
    o.car.reset(r[i].x, r[i].z, Math.atan2(n.x - r[i].x, n.z - r[i].z), this.c.world.topAt(r[i].x, r[i].z, (r[i].y ?? 14) + 0.5) + 0.3);
    o.lost = 0; o.stuck = 0; o.rev = 0;
  }
  updateStreet(dt) {
    const R = this.race, { player, audio, traffic } = this.c;
    R.clock += dt;
    const hold = (c) => { c.vx = 0; c.vy = 0; c.w = 0; };
    if (R.phase === 'count') {
      const k = Math.floor(R.clock);
      if (k !== R.last) { R.last = k; if (k < 3) { this.hud.innerHTML = `<span class="big">${3 - k}</span>`; audio.beep(700, 0.08, 0.1); } }
      if (R.clock >= 3) { R.phase = 'go'; R.go = R.clock; this.hud.innerHTML = '<span class="big">LOS!</span>'; audio.beep(1400, 0.25, 0.12); }
      for (const o of R.racers) { hold(o.car); o.car.update(dt, { throttle: 0, brake: 0, handbrake: false, steer: 0 }); o.car.syncModel(o.model); }
      return;
    }
    const el = R.clock - R.go;
    for (const o of R.racers) {
      if (el < o.react) hold(o.car), o.car.update(dt, { throttle: 0, brake: 0, handbrake: false, steer: 0 });
      else this.driveNpc(o, dt);
      traffic.collide(o.car);
      o.car.syncModel(o.model);
      if (o.done == null && (o.idx >= R.route.length - 2 || Math.hypot(o.car.x - R.flag.x, o.car.z - R.flag.z) < 8)) o.done = el;
    }
    // Spieler: Fortschritt (größeres Fenster, Abkürzungen zählen)
    const me = R.me;
    me.scanT -= dt;
    if (me.scanT <= 0) { me.scanT = 0.2; this.progress(me, player.x, player.z, 120); }
    const cp = R.cps[R.cp];
    const along = cp ? (player.x - cp.x) * cp.dx + (player.z - cp.z) * cp.dz : 0, across = cp ? (player.x - cp.x) * cp.rx + (player.z - cp.z) * cp.rz : 0;
    if (me.done == null && cp && along > -1 && along < 6 && across > -cp.wl - 1.5 && across < cp.wr + 1.5 && Math.abs(player.y - cp.y) < 5) {
      R.cp++;
      if (cp.last) { me.done = el; me.idx = R.route.length - 1; me.s = R.total; audio.beep(1320, 0.2); }
      else { audio.beep(1050, 0.08, 0.1); this.c.toast(`Checkpoint ${R.cp}/${R.cps.length - 1}`, '#2ecc71'); }
      this.showCp();
    }
    const order = this.order();
    const pos = order.findIndex((o) => o === me) + 1;
    const dist = Math.max(0, Math.round(R.total - me.s));
    if (el > 0.8 || R.phase !== 'go') this.hud.innerHTML = me.done != null ? `Im Ziel! Platz ${pos}/${order.length}` :
      `<span class="pos">${pos}<small>/${order.length}</small></span> ${fmtT(el)} s · noch ${dist} m`;
    const allDone = R.racers.every((o) => o.done != null);
    if (me.done != null && (allDone || el - me.done > 12)) this.finishStreet();
    else if (me.done == null && (allDone && el - Math.max(...R.racers.map((o) => o.done)) > 25 || el > 300)) this.finishStreet();
  }
  order() {
    const R = this.race, all = [R.me, ...R.racers];
    return all.sort((a, b) => (a.done != null) !== (b.done != null) ? (a.done != null ? -1 : 1) : a.done != null ? a.done - b.done : b.s - a.s);
  }
  finishStreet() {
    const R = this.race, { state, saveState, fmt, audio } = this.c;
    const order = this.order(), pos = order.indexOf(R.me) + 1, bet = R.T.bet, n = R.racers.length;
    const prize = this.prize(R.spot, R.T, R.T.ci);
    const gain = pos === 1 ? bet * n + prize : pos === 2 ? 0 : -bet;
    if (!state.infinite) state.money += gain;
    if (pos === 1) state.rep = Math.min(100, (state.rep || 0) + 1 + R.T.tier + (R.spot.cls === 'lang' ? 1 : 0));
    saveState(state);
    const rows = order.map((o, i) => `<tr${o === R.me ? ' class="me"' : ''}><td>${i + 1}.</td><td>${o === R.me ? 'Du' : o.name}</td><td>${o === R.me ? this.c.playerStats().carName : o.stats.carName}</td><td>${o.done != null ? fmtT(o.done) : 'nicht im Ziel'}</td></tr>`).join('');
    this.hud.classList.add('hidden');
    this.show(`<div class="drag-box race-green"><div class="drag-title ${pos === 1 ? 'win' : 'lose'}">${pos === 1 ? 'SIEG!' : `PLATZ ${pos}`}</div>
      <table class="drag-tab"><tr><th></th><th>Fahrer</th><th>Auto</th><th>Zeit</th></tr>${rows}</table>
      <div class="drag-sub">${gain > 0 ? '+' + fmt(gain) + ` (davon Preisgeld ${fmt(prize)})` : gain < 0 ? '−' + fmt(-gain) : 'Einsatz zurück'}${state.infinite ? ' (Testmodus: Geld bleibt gleich)' : ''} · ${R.spot.name} ${Math.round(R.total)} m</div>
      <button class="big" id="race-ok">Weiter</button></div>`);
    this.el.querySelector('#race-ok').addEventListener('click', () => {
      this.hide();
      // Illegales Rennen: die Polizei hat es mitbekommen
      if (this.c.wanted() < 2) { this.c.setWanted(2); this.c.toast('Die Polizei hat das Rennen bemerkt! ★★', '#e74c3c'); }
    });
    if (pos === 1) { audio.cash?.(); audio.beep(880, 0.12); setTimeout(() => audio.beep(1320, 0.2), 140); } else audio.beep(220, 0.3, 0.12, 'square');
    this.c.melde?.(pos === 1 ? 'sieg' : 'niederlage');
    const spot = R.spot, arrived = R.me.done != null;
    this.cleanupStreet();
    if (arrived) this.reroll(spot);   // Strecke geschafft: drei neue Angebote
  }
  cleanupStreet() {
    const R = this.race;
    if (!R) return;
    for (const o of R.racers) this.c.city.remove(o.model.group);
    for (const c of R.cps) if (c.mesh) { this.c.city.remove(c.mesh); c.mesh = null; this.c.removeMarker(c.m); c.m = null; }
    this.c.traffic.setClear(null);
    this.hud.classList.add('hidden');
    this.race = null;
  }

  // ---------------------------------------------------------------- Drift-Strecke
  // Pylonen-Parcours (Driftplatz) bzw. Kreisel-Runden: Tore der Reihe nach, Drift-Punkte nur auf der Strecke,
  // Abzug für umgefahrene Pylonen, verpasste Tore und Verlassen der Strecke, Zeitbonus fürs schnelle Ankommen.
  offerDrift(spot) {
    const { state, fmt } = this.c;
    const best = (state.driftBest || {})[spot.name] || 0;
    const C = spot.route ? { laps: 1, limit: tourLimit(spot.len) } : spot.ring ? { ...COURSES.ring, laps: spot.laps || COURSES.ring.laps } : spot.def || COURSES[spot.course];
    const what = spot.route ? `Straßen-Drift · ${spot.len} m · ${spot.cls}` : `${spot.ring ? 'Kreisel' : 'Pylonen-Parcours'} · ${C.laps} Runden`;
    this.show(`<div class="drag-box race-purple"><div class="drag-title">DRIFT-STRECKE</div>
      <div class="drag-sub"><b>${spot.name}</b> · ${what} · ${C.limit} s${spot.desc ? '<br>' + spot.desc : ''}</div>
      <div class="drag-sub">Durch die lila Tore der Reihe nach${spot.route ? ', auf der Fahrbahn bleiben' : ''}. Punkte = Tempo × Driftwinkel × Kette, nur auf der Strecke. Anstoßen: Kette weg.</div>
      <div class="drag-sub">Abzug: Pylone −${PEN.cone} · Tor verpasst −${PEN.gate} · Strecke verlassen −${PEN.off} · Bonus: ${PEN.time} je übrige Sekunde</div>
      <table class="drag-tab"><tr><th>Medaille</th><th>Punkte</th><th>Bonus</th></tr>
      ${MEDALS.map((m, i) => `<tr><td style="color:#${m[1].toString(16)}">${m[0]}</td><td>${spot.need[i].toLocaleString('de-DE')}</td><td>+${fmt(this.medalPay(spot, i))}</td></tr>`).join('')}</table>
      <div class="drag-sub">Dazu 1 € je 20 Punkte · Dein Bestwert: ${Math.floor(best).toLocaleString('de-DE')}</div>
      <button class="big" id="drift-go">Los geht's</button><button class="big alt" id="race-no">Lieber nicht</button></div>`);
    this.el.querySelector('#drift-go').addEventListener('click', () => { this.hide(); this.startDrift(spot); });
    this.el.querySelector('#race-no').addEventListener('click', () => this.hide());
  }
  startDrift(spot) {
    const { player, world, city } = this.c;
    this.loading('DRIFT<span>STRECKE</span>', `${spot.name} · ${spot.route ? 'Straßen-Drift ' + spot.len + ' m' : spot.ring ? 'Kreisel-Runden' : 'Pylonen-Parcours'}`, '#b06bff', () => {
      let C;
      if (spot.route) {
        // Straßen-Drift: Start am Streckenanfang, Tore als lila Linie über die ganze Fahrbahn mit Fahnen
        C = buildTour(spot.route, world);
        const st = this.startFrame(C.route, 0);
        player.reset(st.x, st.z, st.h, st.y + 0.3);
        for (const g of C.gates) { Object.assign(g, this.gateAt(C.route, g.i, g.last)); g.mesh = this.buildGate(g, 0xb06bff); g.mesh.visible = false; city.add(g.mesh); }
      } else {
        C = buildCourse(spot.ring ? { ...spot, ring: spot.rb } : { ...spot, name: spot.course }, world);
        if (spot.laps) C.laps = spot.laps;
        // Start 6 m vor dem ersten Punkt, in Fahrtrichtung
        const p = C.route[C.n - 6];
        player.reset(p.x, p.z, Math.atan2(p.tx, p.tz), p.y + 0.3);
        for (const g of C.gates) { g.mesh = buildGateLine(g, C.w + 0.5); g.mesh.visible = false; city.add(g.mesh); }
      }
      const field = new ConeField(C.cones, city);
      this.drift = { spot, C, field, phase: 'count', clock: 0, last: -1, total: 0, chain: 0, combo: 1, idle: 0, best: 0, out: 0, chains: 0,
        s: C.open ? 0 : -6, gate: 0, lap: 0, pen: { cone: 0, gate: 0, off: 0 }, wasOff: false, px: player.x, pz: player.z };
      this.c.traffic.setClear(C.open ? C.route : [...C.route, C.route[0]]);   // Strecke in Fahrtrichtung verkehrsfrei
      this.showGates();
      this.hud.classList.remove('hidden');
    });
  }
  // nächstes und übernächstes Tor zeigen (lila Linie)
  showGates() {
    const D = this.drift, G = D.C.gates;
    for (const g of G) g.mesh.visible = false;
    for (let k = D.gate; k < D.gate + 2 && k < G.length * D.C.laps; k++) G[k % G.length].mesh.visible = true;
  }
  bank(lost) {
    const D = this.drift;
    if (D.chain > 0) {
      if (lost) { this.c.toast('Angestoßen! Kette weg', '#e67e22'); this.c.audio.beep(200, 0.2, 0.1, 'square'); }
      else { D.total += D.chain; D.best = Math.max(D.best, D.chain); D.chains++; if (D.chain > 800) this.c.audio.beep(990, 0.08, 0.08); }
    }
    D.chain = 0; D.combo = 1; D.idle = 0;
  }
  penalty(kind, text) {
    const D = this.drift;
    D.pen[kind]++;
    this.c.toast(`${text} −${PEN[kind]}`, '#e67e22');
    this.c.audio.beep(260, 0.15, 0.08, 'square');
  }
  updateDrift(dt) {
    const D = this.drift, C = D.C, { player, audio } = this.c;
    D.clock += dt;
    if (D.phase === 'count') {
      const k = Math.floor(D.clock);
      if (k !== D.last) { D.last = k; if (k < 3) { this.hud.innerHTML = `<span class="big">${3 - k}</span>`; audio.beep(700, 0.08, 0.1); } }
      player.vx = 0; player.vy = 0; player.w = 0;
      D.px = player.x; D.pz = player.z;
      if (D.clock >= 3) { D.phase = 'go'; D.go = D.clock; audio.beep(1400, 0.25, 0.12); }
      return;
    }
    const left = C.limit - (D.clock - D.go);
    // Lage auf der Strecke, Tore der Reihe nach
    const L = locate(C, D.s, player.x, player.z);
    const lim = C.w + 1.0;                                   // Fahrzeugmitte bis 1 m über den Rand: noch auf der Strecke
    // Straßen-Drift: auf der Fahrbahn (gleiche Ebene) und nicht weit weg von der Strecke
    const on = C.open ? L.d < 26 && (Math.abs(L.off) < 3 || this.c.world.isRoad(player.x, player.z, player.y + 0.5)) : Math.abs(L.off) <= lim;
    D.s = Math.max(D.s, L.s);
    const nG = C.gates.length;
    while (D.gate < nG * C.laps) {
      const g = C.gates[D.gate % nG], gs = Math.floor(D.gate / nG) * C.n + g.i;
      if (D.s < gs) break;
      if (on) audio.beep(1180, 0.06, 0.07); else this.penalty('gate', 'Tor verpasst');
      D.gate++;
      if (D.gate % nG === 0 && D.gate < nG * C.laps) { this.c.toast(`Runde ${D.gate / nG + 1} von ${C.laps}`, '#b06bff'); audio.beep(1500, 0.1, 0.1); }
      this.showGates();
    }
    // Strecke verlassen: Kette weg, Abzug einmal je Ausflug, nach 5 s Schluss
    if (on) { D.out = 0; D.wasOff = false; } else {
      D.out += dt;
      if (!D.wasOff && D.out > 0.4) { D.wasOff = true; if (D.chain > 0) this.bank(false); this.penalty('off', 'Strecke verlassen'); }
    }
    // Pylonen
    const vx = (player.x - D.px) / Math.max(dt, 1e-3), vz = (player.z - D.pz) / Math.max(dt, 1e-3);
    D.px = player.x; D.pz = player.z;
    const hits = D.field.collide(player, vx, vz, dt);
    for (let h = 0; h < hits; h++) this.penalty('cone', 'Pylone umgefahren');
    if (on && player.drifting && !player.airborne) {
      D.idle = 0;
      D.chain += player.speed * Math.abs(player.beta) * dt * 9 * D.combo;
      D.combo = Math.min(5, D.combo + dt * 0.25);
    } else if (D.chain > 0) { D.idle += dt; if (D.idle > 1.3) this.bank(false); }
    if (player.impact > 3 && D.chain > 0) this.bank(true);
    const deg = Math.round(Math.abs(player.beta || 0) * 57.3);
    const lap = Math.min(C.laps, Math.floor(D.gate / nG) + 1);
    this.hud.innerHTML = `<span class="pos">${Math.floor(this.driftScore()).toLocaleString('de-DE')}</span> ${fmtT(Math.max(0, left)).replace(/,\d+$/, '')} s · ${C.laps > 1 ? `Runde ${lap}/${C.laps} · ` : ''}Tor ${D.gate % nG + 1}/${nG}<br>` +
      (D.chain > 0 ? `<small>Kette ${Math.floor(D.chain).toLocaleString('de-DE')} ×${D.combo.toFixed(1)} · ${deg}°</small>` : on ? '<small>Driften!</small>' : `<small class="warn">Zurück auf die Strecke! ${Math.max(0, 5 - D.out).toFixed(0)}</small>`);
    if (D.gate >= nG * C.laps) this.finishDrift(null, true);
    else if (left <= 0 || D.out > 5) this.finishDrift(D.out > 5 ? 'Strecke verlassen' : 'Zeit abgelaufen');
  }
  driftScore() {
    const D = this.drift, P = D.pen;
    return Math.max(0, D.total + D.chain - P.cone * PEN.cone - P.gate * PEN.gate - P.off * PEN.off);
  }
  finishDrift(why, done) {
    const D = this.drift, { state, saveState, fmt, audio } = this.c;
    if (D.chain > 0) this.bank(false);
    const bonus = done ? Math.floor(Math.max(0, D.C.limit - (D.clock - D.go)) * PEN.time) : 0;
    const sc = Math.floor(this.driftScore() + bonus), sp = D.spot, P = D.pen;
    const mi = done ? sp.need.findIndex((n) => sc >= n) : -1;   // Medaille nur, wenn alle Runden geschafft
    const medal = mi >= 0 ? MEDALS[mi] : null;
    const pay = Math.floor(sc / 20) + (medal ? this.medalPay(sp, mi) : 0);
    state.driftBest = state.driftBest || {};
    const rec = done && sc > (state.driftBest[sp.name] || 0);
    if (rec) state.driftBest[sp.name] = sc;
    if (!state.infinite) state.money += pay;
    if (medal) state.rep = Math.min(100, (state.rep || 0) + 3 - mi);
    saveState(state);
    this.hud.classList.add('hidden');
    const t = D.clock - D.go;
    this.show(`<div class="drag-box race-purple"><div class="drag-title ${medal ? 'win' : 'lose'}"${medal ? ` style="color:#${medal[1].toString(16)}"` : ''}>${medal ? medal[0].toUpperCase() + '!' : 'KEINE MEDAILLE'}</div>
      ${why ? `<div class="drag-sub">${why}</div>` : ''}
      <table class="drag-tab"><tr><td>Drift-Punkte</td><td>${Math.floor(D.total).toLocaleString('de-DE')}</td></tr>
      <tr><td>Pylonen (${P.cone}) · Tore (${P.gate}) · Ausflüge (${P.off})</td><td>−${(P.cone * PEN.cone + P.gate * PEN.gate + P.off * PEN.off).toLocaleString('de-DE')}</td></tr>
      ${done ? `<tr><td>Zeit ${fmtT(t)} s · Bonus</td><td>+${bonus.toLocaleString('de-DE')}</td></tr>` : ''}
      <tr><td><b>Gesamt</b></td><td><b>${sc.toLocaleString('de-DE')}</b>${rec ? ' (neuer Bestwert!)' : ''}</td></tr>
      <tr><td>Beste Kette</td><td>${Math.floor(D.best).toLocaleString('de-DE')}</td></tr>
      <tr><td>Geld</td><td>+${fmt(pay)}${state.infinite ? ' (Testmodus)' : ''}</td></tr></table>
      <button class="big" id="race-ok">Weiter</button></div>`);
    this.el.querySelector('#race-ok').addEventListener('click', () => this.hide());
    if (medal) { audio.cash?.(); audio.beep(880, 0.12); } else audio.beep(220, 0.3, 0.12, 'square');
    if (medal) this.c.melde?.('medaille');
    this.last = { score: sc, bonus, pen: { ...P }, total: Math.floor(D.total), time: t, done: !!done, why };
    this.cleanupDrift();
    if (done) this.reroll(sp);   // Strecke geschafft: drei neue Angebote
  }
  cleanupDrift() {
    const D = this.drift;
    if (!D) return;
    if (D.field) D.field.dispose();
    for (const g of D.C?.gates || []) if (g.mesh) { this.c.city.remove(g.mesh); g.mesh = null; }
    this.c.traffic.setClear(null);
    this.drift = null;
  }

  // ---------------------------------------------------------------- Rahmen
  // Eingabe: im Countdown steht das Auto
  input(inp) {
    if ((this.race && this.race.phase === 'count') || (this.drift && this.drift.phase === 'count')) {
      const P = this.c.player; P.vx = 0; P.vy = 0; P.w = 0; P.driftMode = false;
      return { throttle: 0, brake: 0, handbrake: false, steer: 0 };
    }
    return inp;
  }
  // ---------------------------------------------------------------- Treffpunkte
  // An jedem grünen Rennen-Kreis in der Nähe stehen 3 Szene-Autos (szene.js) mit Neon auf dem Gehweg.
  // Es sind dieselben Autos, die sonst vor der Polizei flüchten; gegen sie fährt man in der Gruppe „Profi“.
  updateMeets(dt) {
    this.meetT = (this.meetT || 0) - dt;
    if (this.meetT > 0) return;
    this.meetT = 0.5;
    const P = this.c.player;
    for (const p of this.pool) {
      if (!p.meet && !p.meetTry) continue;
      if (!this.offerMarks.some((m) => m.spot === p) || Math.hypot(p.x - P.x, p.z - P.z) > 200) { this.closeMeet(p); p.meetTry = 0; }
    }
    if (this.race) return;
    for (const m of this.offerMarks) {
      const p = m.spot;
      if (p.kind === 'street' && p.route && !p.meet && !p.meetTry && Math.hypot(p.x - P.x, p.z - P.z) < 150) this.openMeet(p);
    }
  }
  openMeet(p) {
    p.meetTry = 1;
    const slots = this.meetSlots(p, 3);
    const mem = takeSzene(slots.length, 'meet');
    if (!mem.length) return;
    p.meet = { members: mem, cars: mem.map((m, k) => this.c.traffic.addParked(szeneModel(m, this.c.city), slots[k].x, slots[k].y, slots[k].z, slots[k].h)) };
  }
  closeMeet(p) {
    if (!p.meet) return;
    for (const c of p.meet.cars) this.c.traffic.removeParked(c);
    freeSzene(p.meet.members);
    p.meet = null;
  }
  // Parkplätze auf dem Gehweg neben der Strecke, ab 20 m hinter dem Kreis (vor der Startaufstellung frei);
  // geprüft: kein Fahrbahnstück, eben, Bordsteinhöhe, nichts im Weg
  meetSlots(p, n) {
    const { world } = this.c, out = [];
    for (let s = 20; s < 80 && out.length < n; s += 3) {
      const f = this.startFrame(p.route, s), g = f.g;
      for (const side of [1, -1]) {
        const lat = side > 0 ? g.wr + 1.25 : -(g.wl + 1.25);
        const x = g.x + g.rx * lat, z = g.z + g.rz * lat, y = world.topAt(x, z, g.y + 1);
        if (y - g.y < -0.05 || y - g.y > 0.45) continue;
        let ok = true;
        for (let a = -2.4; a <= 2.4 && ok; a += 0.6) for (const l of [-1, 0, 1]) {
          const qx = x + g.dx * a + g.rx * l, qz = z + g.dz * a + g.rz * l;
          if (world.isRoad(qx, qz, y + 0.3) || Math.abs(world.topAt(qx, qz, y + 1.5) - y) > 0.12) { ok = false; break; }
        }
        if (!ok || out.some((o) => Math.hypot(o.x - x, o.z - z) < 6.2)) continue;
        out.push({ x, y, z, h: f.h });
        if (out.length >= n) break;
      }
    }
    return out;
  }
  update(dt) {
    this.updateMeets(dt);
    if (this.race) this.updateStreet(dt);
    if (this.drift) this.updateDrift(dt);
  }
  cars() { return this.race ? this.race.racers.map((o) => o.car) : []; }
  navTarget() { return this.race ? this.race.flag : null; }
  // Für Minimap/Karte/Straßenpunkte: Rennstrecke ab der Position des Spielers (grün) oder die nächsten Meter der Drift-Strecke (lila)
  mapLine() {
    if (this.race) return { pts: this.race.route, from: Math.max(0, this.race.me.idx - 2), color: '#2ecc71' };
    if (this.drift) {
      // die nächsten 60 m der Strecke als lila Punkte
      const D = this.drift, C = D.C, pts = [], i0 = Math.max(0, Math.floor(D.s));
      for (let k = 0; k < 60; k++) { if (C.open && i0 + k >= C.n) break; pts.push(C.route[(i0 + k) % C.n]); }
      return { pts, from: 0, color: '#b06bff' };
    }
    return null;
  }
  get active() { return !!(this.race || this.drift); }
  get drifting() { return !!this.drift; }
  cleanup() { this.cleanupStreet(); this.cleanupDrift(); this.hud.classList.add('hidden'); }
}

function routeLen(r) { let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); return L; }
function cumLen(r) { const c = [0]; for (let i = 1; i < r.length; i++) c.push(c[i - 1] + Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z)); return c; }
// Kurventempo je Routenpunkt: Radius aus der Richtungsänderung über ±6 m, v = √(a·R), dann rückwärts Bremswege einrechnen
function speedProfile(r, cum, grip) {
  const n = r.length, v = new Array(n).fill(60);
  const at = (s) => { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; } return r[hi]; };
  for (let i = 0; i < n; i++) {
    const a = at(cum[i] - 6), b = r[i], c = at(cum[i] + 6);
    const h1 = Math.atan2(b.x - a.x, b.z - a.z), h2 = Math.atan2(c.x - b.x, c.z - b.z);
    const th = Math.abs(wrap(h2 - h1));
    const R = th > 0.02 ? 6 / th : 1e4;
    v[i] = Math.min(60, Math.sqrt(grip * R));
  }
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 8 * (cum[i + 1] - cum[i])));
  return v;
}
function halt(c) { return c.speed > 0.5 ? { throttle: 0, brake: 1, handbrake: false, steer: 0 } : { throttle: 0, brake: 0, handbrake: false, steer: 0 }; }
function fmtT(s) { const m = Math.floor(s / 60), r = s - m * 60; return (m ? m + ':' + (r < 10 ? '0' : '') : '') + r.toFixed(1).replace('.', ','); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
