// Drag-Rennen am Drag Club: Tuner hängen mit ihren getunten Autos im Fahrerlager ab, aus den
// Boxen wummert Musik. Im lila Kreis fragt man nach einem Rennen: Gegner wählen, Wette setzen,
// Ladebildschirm, dann stehen beide Autos an der Startlinie. Die Startampel („Christmas Tree“)
// in der Mitte zählt runter (Vorstufe, Stufe, 3× Gelb, Grün). Wer vor Grün Gas gibt: Frühstart,
// Rot, verloren. Gewinner ist, wer zuerst über die Ziellinie fährt (Zeit ab Grün).
// Straßen-Drag (neue Welt, ctx.street): dieselbe Logik auf einer geraden Straße aus dem Strecken-Pool
// (neuwelt/strecken.js, kind 'drag'): Ampel-Mast zwischen den Spuren, Gegner je Stufe, Strecke in beiden
// Richtungen verkehrsfrei, danach 3 neue Angebote (ctx.onDone).
import { geldBlock, geldLauf } from './geldblock.js';
import * as THREE from 'three';
import { DRAG } from './geo.js';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { TREE_LAMPS, TREE_GRID, dragTreeModel } from './dragprops.js';
import { Zielbogen, breite } from './zielbogen.js';
import { NEONS } from './tuning.js';
import { CLASSES, classOf, classBadge, perfIndex, buildMatch } from './klassen.js';

const V = 1 / 16;
const NAMES = ['Kenji', 'Mo', 'Lena', 'Dario', 'Jule', 'Sami', 'Ayla', 'Toni'];
// Drei Gegner mit kleiner, mittlerer und großer Wette; ihre Autos sind so stark wie das des Spielers (gleicher
// Leistungsindex, klassen.js), wer mehr setzt, reagiert am Start schneller. Die Wette steigt mit der Klasse
const TIERS = [
  { bet: 500 },
  { bet: 2500 },
  { bet: 8000 },
];
const betOf = (t) => Math.round(TIERS[t.tier].bet * CLASSES[t.ci].k / 50) * 50;

export class DragRace {
  // ctx: { city, world, player, Car, buildCarModel, buildPerson, animatePerson, computeStats, defaultState, PARTS, PAINTS,
  //        audio, toast, fmt, state, saveState, setDialog(bool), playerStats(), wanted(), resetCamera() }
  constructor(ctx) {
    this.c = ctx;
    this.race = null;
    this.t = 0;
    this.beatT = 0;
    this.street = !!ctx.street;
    if (!this.street) {
      this.spot = { x: 488, z: 97 };          // lila Kreis im Fahrerlager
      // Strecke: Startlinie (Mitte), Richtung, Spuren seitlich (rechts +), Länge bis zur Ziellinie
      this.S = { x: DRAG.cx, z: DRAG.startZ, y: 14, dx: 0, dz: 1, lanes: [DRAG.cx - DRAG.lanes[0], DRAG.cx - DRAG.lanes[1]], tree: 0, len: DRAG.finishZ - DRAG.startZ };
      this.buildHangout();
    }
    this.buildTreeLights();
    if (this.S) this.placeTree();
    this.buildUI();
  }
  // Punkt auf der Strecke: lat Meter rechts der Mitte, s Meter hinter der Startlinie
  pos(lat, s) { const S = this.S; return { x: S.x + S.dx * s - S.dz * lat, z: S.z + S.dz * s + S.dx * lat }; }
  along(car) { const S = this.S; return (car.x - S.x) * S.dx + (car.z - S.z) * S.dz; }
  groundY(x, z) { return this.street ? this.c.world.topAt(x, z, this.S.y + 0.5) : this.c.world.topAt(x, z, -100); }
  get dir() { return Math.atan2(this.S.dx, this.S.dz); }
  // Lenken: 20 m voraus in der eigenen Spur
  laneSteer(car, lat) { const p = this.pos(lat, this.along(car) + 20); return clamp(-wrap(Math.atan2(p.x - car.x, p.z - car.z) - car.heading) * 2.2, -1, 1); }
  placeTree() {
    const p = this.pos(this.S.tree, 6);
    this.treeHolder.position.set(p.x, this.groundY(p.x, p.z), p.z);
    this.treeHolder.rotation.y = this.dir + Math.PI;    // Lampen zeigen zu den Fahrern
  }

  // ---------------------------------------------------------------- Tuner-Treff
  // Gegner-Auto, so stark wie das des Spielers
  // (große Wette: Auto etwas stärker) mit Unterboden-Licht in wechselnder Farbe
  randomBuild(tier) { const st = this.c.playerStats(); this.glow = (this.glow ?? Math.floor(Math.random() * NEONS.length)) + 1; return buildMatch(classOf(st), perfIndex(st) + tier * 1.5 - 1, { spread: 1, glow: this.glow }); }
  // Fahrerlager-Auto neu aufbauen, wenn der Spieler inzwischen in einer anderen Klasse fährt
  reclass(t, ci) {
    if (t.ci === ci) return;
    t.ci = ci; t.stats = this.randomBuild(t.tier); t.et = null;
    const { city, buildCarModel } = this.c;
    city.remove(t.model.group);
    t.model = buildCarModel(t.stats, { glowLight: false });
    t.model.group.position.set(t.home.x, t.home.y, t.home.z);
    t.model.group.rotation.y = Math.PI;
    if (t.model.headlight) t.model.headlight.visible = false;
    if (t.model.beam) t.model.beam.visible = false;
    city.add(t.model.group);
  }
  buildHangout() {
    const { city, world, buildCarModel, buildPerson } = this.c;
    this.tuners = [];
    // fünf Autos nebeneinander, Nase zur Halle; Stufen gemischt
    const tiers = [0, 1, 2, 1, 0];
    tiers.forEach((tier, i) => {
      const stats = this.randomBuild(tier);
      const model = buildCarModel(stats, { glowLight: false });
      const x = 503 + i * 4.2, z = 93;
      const y = world.topAt(x, z, -100);
      model.group.position.set(x, y, z);
      model.group.rotation.y = Math.PI;
      if (model.headlight) model.headlight.visible = false;
      if (model.beam) model.beam.visible = false;
      city.add(model.group);
      // Besitzer steht vor seinem Auto
      const look = { shirt: [0x1d1f22, 0xe74c3c, 0x2e6fd8, 0xecf0f1, 0x8e44ad][i], pants: [0x2b2f36, 0x34495e, 0x1d1f22][i % 3], hair: [0x111111, 0x6b4a2b, 0x2a1d14, 0xc9a46a, 0x3b2a1a][i], skin: [0xe0ac7e, 0xc68a5e, 0x8d5a3b, 0xf0c8a0, 0xa8714a][i], cap: i % 2 ? 0x1d1f22 : null };
      const person = buildPerson(look);
      const px = x + (i % 2 ? 0.6 : -0.6), pz = z - 3.3;
      person.position.set(px, world.topAt(px, pz, -100), pz);
      person.rotation.y = i % 2 ? 0.4 : -0.3;
      person.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      city.add(person);
      this.tuners.push({ tier, ci: classOf(stats), stats, model, home: { x, y, z }, person, name: NAMES[i], dance: i % 2 === 0, et: null });
    });
    // ein paar Zuschauer, die zur Musik nicken
    this.crowd = [];
    for (let i = 0; i < 4; i++) {
      const p = buildPerson({ shirt: [0xf1c40f, 0x27ae60, 0xe67e22, 0x1d1f22][i], hair: [0x2a1d14, 0x111111, 0x8a8a8a, 0x6b4a2b][i], skin: [0xd9a072, 0xe0ac7e, 0x8d5a3b, 0xf0c8a0][i] });
      const x = 494 + i * 1.3, z = 86 + (i % 2) * 1.2;
      p.position.set(x, world.topAt(x, z, -100), z);
      p.rotation.y = 2.3 + i * 0.4;
      city.add(p);
      this.crowd.push(p);
    }
  }
  // Fahrzeit über die Strecke im Kopf vorrechnen (gleiche Physik wie im Rennen)
  simulate(stats) {
    const { Car, world } = this.c;
    const car = new Car(stats, world);
    const lane = this.S.lanes[1], p = this.pos(lane, -2.4);
    car.reset(p.x, p.z, this.dir, this.groundY(p.x, p.z));
    const dt = 1 / 60;
    for (let i = 0; i < 40 * 60; i++) {
      car.update(dt, { throttle: 1, brake: 0, handbrake: false, steer: this.laneSteer(car, lane) });
      if (this.along(car) + 2.3 >= this.S.len) return (i + 1) * dt;
    }
    return 40;
  }

  // ---------------------------------------------------------------- Startampel-Lichter
  // Leuchtende Linsen genau über den Linsen des Modells (dragprops.js, TREE_LAMPS); col 0/1 = linke/rechte Lampenreihe
  buildTreeLights() {
    const { X, LENS_Z } = TREE_GRID;
    const holder = this.treeHolder = new THREE.Group();
    // Straßen-Drag: der Ampel-Mast selbst kommt mit (am Drag Club steht er fest, dragprops.js)
    if (this.street) { holder.add(geometriesToGroup(dragTreeModel())); holder.visible = false; }
    this.c.city.add(holder);
    this.lampMeshes = TREE_LAMPS.map((L) => {
      const g = new VoxGrid(X * 2, 90, 1);
      for (const [x, y] of L.cells) g.set(x, y, 0, 1);
      const geos = g.mesh([null, { color: 0xffffff, jitter: 0 }], V, [-X * V, 0, (LENS_Z - 4) * V + 0.004], false);
      const m = new THREE.Mesh(Object.values(geos)[0], new THREE.MeshBasicMaterial({ color: L.lit }));
      m.visible = false;
      holder.add(m);
      return { ...L, m };
    });
  }
  // st: { pre, stage, amber (-1 oder 0..2), green, red, redCol (nur diese Reihe rot) }
  setLamps(st) {
    for (const L of this.lampMeshes) {
      let on = false;
      if (L.key === 'pre') on = st.pre;
      else if (L.key === 'stage') on = st.stage;
      else if (L.key.startsWith('amber')) on = st.amber === +L.key[5];
      else if (L.key === 'green') on = st.green;
      else if (L.key === 'red') on = st.red && (st.redCol == null || st.redCol === L.col);
      L.m.visible = on;
    }
  }

  // ---------------------------------------------------------------- Oberfläche
  buildUI() {
    const el = document.createElement('div');
    el.id = 'drag-ui';
    el.className = 'hidden';
    document.body.appendChild(el);
    this.el = el;
    const ld = document.createElement('div');
    ld.id = 'drag-load';
    ld.className = 'hidden';
    ld.innerHTML = '<div class="logo">DRAG<span>RACE</span></div><div id="drag-load-t"></div><div class="drag-bar"><i></i></div>';
    document.body.appendChild(ld);
    this.load = ld;
    const hud = document.createElement('div');
    hud.id = 'drag-hud';
    hud.className = 'hidden';
    document.body.appendChild(hud);
    this.hud = hud;
  }
  show(html) {
    this.el.innerHTML = html;
    this.el.classList.remove('hidden');
    this.c.setDialog(true);
  }
  hide() {
    this.el.classList.add('hidden');
    this.c.setDialog(false);
  }
  // Gegner und Zeiten für eine Strecke (Start-Dialog und Info-Karte der großen Karte)
  waehle(spot) {
    const { playerStats } = this.c, ci = classOf(playerStats());   // nur Gegner derselben Leistungsklasse
    if (this.street) {
      this.spot = spot; this.S = spot.strip;
      // je Strecke drei Gegner, neu ausgewürfelt nach 2 Minuten
      if (!spot.tuners || spot.tunersT < performance.now() - 120000 || spot.tunersCls !== perfIndex(playerStats())) {
        spot.tunersT = performance.now(); spot.tunersCls = perfIndex(playerStats());
        let ni = Math.floor(Math.random() * NAMES.length);
        spot.tuners = [0, 1, 2].map((tier) => ({ tier, ci, stats: this.randomBuild(tier), name: NAMES[ni++ % NAMES.length], et: null }));
      }
    }
    if (this.myEt == null || this.myStats !== playerStats() || this.myS !== this.S) { this.myStats = playerStats(); this.myS = this.S; this.myEt = this.simulate(this.myStats); }
    const opts = this.street ? spot.tuners : [0, 1, 2].map((tier) => this.tuners.find((t) => t.tier === tier));
    if (!this.street) for (const t of opts) this.reclass(t, ci);
    for (const t of opts) if (t.et == null) t.et = this.simulate(t.stats);
    return { opts, ci };
  }
  karte(spot) {
    const { opts, ci } = this.waehle(spot), w = opts.map(betOf);
    return { meine: ci, einsatz: Math.min(...w), bis: Math.max(...w), gewinn: Math.max(...w), n: 2, autos: [...new Set(opts.map((t) => t.stats.carName))].join(' oder ') };
  }
  // Im lila Kreis: Gegner und Wette wählen
  offer(spot) {
    const { state, fmt, wanted } = this.c;
    if (this.race) return;
    if (wanted() > 0) { this.c.toast('Mit der Polizei im Nacken fährt hier keiner gegen dich!', '#e74c3c'); return; }
    if (this.street && !spot) return;
    const { opts, ci } = this.waehle(spot);
    const rows = opts.map((t, i) => {
      const bet = betOf(t);
      const can = state.infinite || state.money >= bet;
      return `<button class="drag-opp${can ? '' : ' off'}" data-i="${i}"${can ? '' : ' disabled'}>${this.c.avatar ? `<img class="ava" src="${this.c.avatar(t.name)}" alt="">` : ''}
        <b>${t.name}</b> ${classBadge(t.ci)}<br>
        ${t.stats.carName} · Bestzeit ca. ${t.et.toFixed(2).replace('.', ',')} s<br>
        Wette: <b>${fmt(bet)}</b></button>`;
    }).join('');
    const L = Math.round(this.S.len);
    this.show(`<div class="drag-box"><div class="drag-title">${this.street ? 'STRASSEN-DRAG' : 'DRAG CLUB'}</div>
      ${this.street ? `<div class="drag-sub"><b>${spot.name}</b> · ${L} m geradeaus<br>${spot.desc}</div>` : ''}
      <div class="drag-sub">Dein Auto: ${this.myStats.carName} · Klasse ${classBadge(ci)} · ca. ${this.myEt.toFixed(2).replace('.', ',')} s auf ${L} m</div>
      ${rows}
      <button class="big alt" id="drag-no">Lieber nicht</button></div>`);
    this.el.querySelectorAll('.drag-opp').forEach((b) => b.addEventListener('click', () => { this.hide(); this.start(opts[+b.dataset.i]); }));
    this.el.querySelector('#drag-no').addEventListener('click', () => this.hide());
  }

  // ---------------------------------------------------------------- Rennen
  start(t) {
    const { Car, world, player, audio } = this.c;
    const T = { ...TIERS[t.tier], bet: betOf(t) };
    // Ladebildschirm
    this.load.querySelector('#drag-load-t').textContent = `${t.name} (${t.stats.carName}) gegen dich · Wette ${this.c.fmt(T.bet)}`;
    this.load.classList.remove('hidden');
    this.c.setDialog(true);
    const bar = this.load.querySelector('.drag-bar i');
    bar.style.transition = 'none'; bar.style.width = '0%';
    requestAnimationFrame(() => { bar.style.transition = 'width 1.6s linear'; bar.style.width = '100%'; });
    audio.beep(440, 0.08);
    // Startpunkt bei der Crew merken: nach dem Rennen (Sieg, Niederlage, Frühstart) geht es dorthin zurück
    this.home = this.street ? null : { x: player.x, z: player.z, y: player.y, h: player.heading };
    setTimeout(() => {
      // Spieler links, Gegner rechts an die Startlinie
      const [lp, lo] = this.S.lanes, a = this.pos(lp, -2.4), b = this.pos(lo, -2.4);
      player.reset(a.x, a.z, this.dir, this.groundY(a.x, a.z));
      const npc = new Car(t.stats, world);
      npc.reset(b.x, b.z, this.dir, this.groundY(b.x, b.z));
      if (this.street) {
        t.model = this.c.buildCarModel(t.stats, { glowLight: false }); this.c.city.add(t.model.group);
        this.placeTree(); this.treeHolder.visible = true;
        // Strecke samt Bremsweg in beiden Richtungen verkehrsfrei
        const fw = [-30, this.S.len + 160].map((s) => ({ ...this.pos(0, s), y: this.S.y }));
        this.c.traffic.setClear([...fw, ...fw.slice().reverse()]);
        this.clearCorridor();
        // Zielbogen über der Ziellinie (nur während des Rennens)
        const { x, z, dx, dz, y, len } = { ...this.S, ...this.pos(0, this.S.len) }, pts = [];
        for (let s = len - 39; s <= len; s += 3) pts.push({ ...this.pos(0, s), y });
        const [wl, wr] = breite(world, pts);
        this.bogen = new Zielbogen({ x, z, y: world.topAt(x, z, y + 0.5), dx, dz, rx: -dz, rz: dx, wl, wr }, world, this.c.city);
      }
      this.race = { t, T, npc, phase: 'stage', clock: 0, amberAt: 1.6 + Math.random() * 0.8, react: 0.12 + (2 - t.tier) * 0.06 + (5 - t.ci) * 0.02 + Math.random() * 0.08,
        green: null, my: null, their: null, myTrap: 0, theirTrap: 0, myReact: null, jump: false };
      if (t.person) t.person.visible = false;
      this.c.resetCamera();
      this.setLamps({ pre: true, stage: false, amber: -1, green: false, red: false });
      this.load.classList.add('hidden');
      this.c.setDialog(false);
      this.hud.classList.remove('hidden');
      this.hud.textContent = 'Bereit machen … erst bei GRÜN Gas geben!';
    }, 1700);
  }
  // Eingabe des Spielers während des Rennens anpassen (vor Grün: Auto steht mit Handbremse)
  input(inp) {
    const R = this.race;
    if (!R) return inp;
    if (R.phase === 'stage' || R.phase === 'tree') {
      if (R.phase === 'tree' && inp.throttle > 0.2 && !R.jump) this.falseStart();
      // Auto steht an der Linie (keine Handbremse: die würde den Drift auslösen)
      const P = this.c.player; P.vx = 0; P.vy = 0; P.w = 0; P.driftMode = false;
      return { throttle: 0, brake: 0, handbrake: false, steer: 0 };
    }
    if (R.phase === 'done') return inp;
    return inp;
  }
  // Zurücksetzen während des Rennens: eigene Spur, wo das Auto die Strecke verlassen hat, Blick zum Ziel. null = kein Rennen
  resetPos() {
    const R = this.race;
    if (!R) return null;
    const p = this.pos(this.S.lanes[0], R.on ?? -2.4);
    return { x: p.x, z: p.z, y: this.groundY(p.x, p.z), h: this.dir };
  }
  falseStart() {
    const R = this.race;
    R.jump = true;
    this.setLamps({ pre: true, stage: true, amber: -1, green: false, red: true, redCol: 1 });
    this.c.audio.beep(180, 0.4, 0.2, 'square');
    this.finish('Frühstart! Rotlicht – verloren.');
  }
  update(dt, t) {
    this.t += dt;
    const { player, audio, world } = this.c;
    // Musik aus den Boxen am Drag Club: Bass-Schlag und Hi-Hat, leiser mit Abstand
    const d = this.street ? 1e9 : Math.hypot(player.x - 484, player.z - 70);
    if (d < 70) {
      const v = (1 - d / 70) * 0.32;
      this.beatT -= dt;
      if (this.beatT <= 0) {
        this.beatT += 60 / 124 / 2;
        this.beat = (this.beat || 0) + 1;
        if (this.beat % 2 === 0) audio.burst(0.14, 52, v);
        else audio.burst(0.03, 7000, v * 0.25);
        if (this.beat % 8 === 4) audio.burst(0.08, 180, v * 0.5);
      }
    }
    // Tuner und Zuschauer bewegen sich zur Musik
    const bob = Math.sin(this.t * Math.PI * 2 * 124 / 60);
    for (const tu of this.tuners || []) {
      const P = tu.person.userData.parts;
      if (tu.dance) { P.armL.rotation.x = -0.3 - bob * 0.25; P.armR.rotation.x = -0.3 + bob * 0.25; }
      else { P.armL.rotation.z = -0.15; P.armR.rotation.x = -0.6; }
      tu.person.position.y = world.topAt(tu.person.position.x, tu.person.position.z, -100) + Math.max(0, bob) * 0.03;
    }
    (this.crowd || []).forEach((p, i) => { const P = p.userData.parts; P.armR.rotation.x = i % 2 ? -2.6 - bob * 0.3 : -0.2; P.armL.rotation.x = -0.2 + bob * 0.15; });

    const R = this.race;
    if (!R) return;
    R.clock += dt;
    const npc = R.npc, lo = this.S.lanes[1];
    // Ampel: Vorstufe → Stufe → Gelb, Gelb, Gelb → Grün
    if (R.phase === 'stage' && R.clock > 0.7) { R.phase = 'tree'; this.setLamps({ pre: true, stage: true, amber: -1, green: false, red: false }); audio.beep(900, 0.05, 0.08); }
    if (R.phase === 'tree') {
      const k = Math.floor((R.clock - R.amberAt) / 0.5);
      if (k >= 0 && k < 3 && k !== R.lastAmber) { R.lastAmber = k; this.setLamps({ pre: true, stage: true, amber: k, green: false, red: false }); audio.beep(700, 0.06, 0.08); this.hud.textContent = ['3', '2', '1'][k]; }
      if (k >= 3) { R.phase = 'go'; R.green = R.clock; this.setLamps({ pre: true, stage: true, amber: -1, green: true, red: false }); audio.beep(1400, 0.25, 0.12); this.hud.textContent = 'LOS!'; }
    }
    // Gegner: fährt nach seiner Reaktionszeit Vollgas und hält die Spur
    let thr = 0;
    if (R.green != null && R.clock - R.green > R.react && R.their == null) thr = 1;
    const steer = this.laneSteer(npc, lo);
    if (!thr && R.their == null) { npc.vx = 0; npc.vy = 0; npc.w = 0; }
    npc.update(dt, R.their != null ? { throttle: 0, brake: 1, handbrake: false, steer } : { throttle: thr, brake: 0, handbrake: false, steer });
    if (this.street) { this.c.traffic.collide(npc); if ((R.clearT = (R.clearT || 0) - dt) <= 0) { R.clearT = 0.25; this.clearCorridor(); } }
    npc.syncModel(R.t.model);
    const stoss = this.bogen?.collide(player) || 0; if (stoss > 2) this.c.stoss?.(stoss);
    // letzte Stelle auf der Strecke merken (resetPos)
    if (R.green != null && !player.airborne && !player.inWater) {
      const s = this.along(player), m = this.pos(this.S.lanes[0], s);
      if (Math.hypot(player.x - m.x, player.z - m.z) < 8) R.on = Math.max(-2.4, s);
    }
    if (R.green != null) {
      const el = R.clock - R.green;
      if (R.myReact == null && player.speed > 0.5) R.myReact = el;
      if (R.my == null && this.along(player) + 2.3 >= this.S.len) { R.my = el; R.myTrap = player.kmh; }
      if (R.their == null && this.along(npc) + 2.3 >= this.S.len) { R.their = el; R.theirTrap = npc.kmh; }
      if (R.phase === 'go') this.hud.textContent = el < 0.7 ? 'LOS!' : `${el.toFixed(2).replace('.', ',')} s · ${Math.round(player.kmh)} km/h`;
      if (R.phase === 'go' && ((R.my != null && R.their != null) || el > 30 || (R.my != null && el - R.my > 4) || (R.their != null && el - R.their > 8))) this.finish();
    }
    if (R.phase === 'done') {
      R.doneT -= dt;
      if (R.doneT <= 0) this.cleanup(true);
    }
  }
  // Straßen-Drag: kein Verkehr im Korridor über die ganze Straßenbreite (auch Querverkehr an Kreuzungen),
  // von kurz vor dem Start bis hinter den Bremsweg; Autos darin werden woanders ins Netz gesetzt
  clearCorridor() {
    const S = this.S, T = this.c.traffic;
    for (const c of T.cars) {
      if (c.mode !== 'city' || c.dead || c.hidden || Math.abs((c.y ?? S.y) - S.y) > 4) continue;
      const s = (c.x - S.x) * S.dx + (c.z - S.z) * S.dz, lat = (c.z - S.z) * S.dx - (c.x - S.x) * S.dz;
      if (s > -40 && s < S.len + (S.brake || 0) + 40 && Math.abs(lat) < 16) T.relocate(c, this.c.player);
    }
  }
  finish(why) {
    const R = this.race;
    const { state, saveState, fmt, audio } = this.c;
    R.phase = 'done';
    R.doneT = 6;
    const win = !R.jump && R.my != null && (R.their == null || R.my < R.their);
    const bet = R.T.bet;
    if (!state.infinite) state.money += win ? bet : -bet;
    this.c.melde?.(win ? 'sieg' : 'niederlage');
    if (win) state.rep = Math.min(100, (state.rep || 0) + 1 + R.t.tier);
    saveState(state);
    const f = (x) => (x == null ? '–' : x.toFixed(3).replace('.', ',') + ' s');
    this.hud.classList.add('hidden');
    this.show(`<div class="drag-box"><div class="drag-title ${win ? 'win' : 'lose'}">${win ? 'GEWONNEN!' : 'VERLOREN'}</div>
      ${why ? `<div class="drag-sub">${why}</div>` : ''}
      <table class="drag-tab"><tr><th></th><th>Du</th><th>${R.t.name}</th></tr>
      <tr><td>Zeit ${Math.round(this.S.len)} m</td><td>${f(R.my)}</td><td>${f(R.their)}</td></tr>
      <tr><td>Reaktion</td><td>${f(R.myReact)}</td><td>${f(R.react)}</td></tr>
      <tr><td>Endtempo</td><td>${R.my != null ? Math.round(R.myTrap) + ' km/h' : '–'}</td><td>${R.their != null ? Math.round(R.theirTrap) + ' km/h' : '–'}</td></tr></table>
      ${geldBlock(state, fmt, win ? bet : -bet)}
      <button class="big" id="drag-ok">Weiter</button></div>`);
    geldLauf(this.el, fmt);
    this.el.querySelector('#drag-ok').addEventListener('click', () => { this.hide(); this.cleanup(true); });
    // Straßen-Drag: ins Ziel gekommen → 3 neue Angebote auf der Karte
    if (this.street && R.my != null && !R.jump && this.c.onDone) this.c.onDone(this.spot);
    if (win) { audio.beep(880, 0.12); setTimeout(() => audio.beep(1320, 0.2), 140); } else audio.beep(220, 0.3, 0.12, 'square');
  }
  // Gegner fährt zurück auf seinen Platz, Lichter aus; mit back = true steht der Spieler wieder
  // dort, wo er das Rennen bei der Crew angefangen hat
  cleanup(back = false) {
    const R = this.race;
    if (!R) return;
    if (back && this.home) {
      const h = this.home, { player, world } = this.c;
      player.reset(h.x, h.z, h.h, world.topAt(h.x, h.z, h.y + 0.5));
      this.c.resetCamera();
      this.c.backAtCrew && this.c.backAtCrew();
    }
    this.home = null;
    const t = R.t;
    if (this.street) {
      this.c.city.remove(t.model.group); t.model = null;
      this.treeHolder.visible = false;
      this.bogen?.dispose(); this.bogen = null;
      this.c.traffic.setClear(null);
    } else {
      t.model.group.position.set(t.home.x, t.home.y, t.home.z);
      t.model.group.rotation.set(0, Math.PI, 0);
      t.model.body.rotation.set(0, 0, 0);
      t.person.visible = true;
    }
    t.et = null; // nächstes Mal neu rechnen (Teile bleiben gleich, Werte auch)
    this.setLamps({ pre: false, stage: false, amber: -1, green: false, red: false });
    this.hud.classList.add('hidden');
    this.race = null;
  }
  get active() { return !!this.race; }
  // Kamera: vor dem Start tief hinter dem Auto (Ampel ganz im Bild), schwenkt mit dem Tempo nach oben.
  // 1 = ganz tief, 0 = normale Verfolgerkamera
  get camLow() {
    const R = this.race;
    if (!R || R.phase === 'done') return 0;
    if (R.phase !== 'go') return 1;
    return Math.max(0, 1 - this.c.player.speed / 45);
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
