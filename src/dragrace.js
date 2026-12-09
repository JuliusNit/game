// Drag-Rennen am Drag Club: Tuner hängen mit ihren getunten Autos im Fahrerlager ab, aus den
// Boxen wummert Musik. Im lila Kreis fragt man nach einem Rennen: Gegner wählen, Wette setzen,
// Ladebildschirm, dann stehen beide Autos an der Startlinie. Die Startampel („Christmas Tree“)
// in der Mitte zählt runter (Vorstufe, Stufe, 3× Gelb, Grün). Wer vor Grün Gas gibt: Frühstart,
// Rot, verloren. Gewinner ist, wer zuerst über die Ziellinie fährt (Zeit ab Grün).
import * as THREE from 'three';
import { DRAG } from './geo.js';
import { VoxGrid } from './voxel.js';
import { TREE_LAMPS, TREE_GRID } from './dragprops.js';

const V = 1 / 16;
const NAMES = ['Kenji', 'Mo', 'Lena', 'Dario', 'Jule', 'Sami', 'Ayla', 'Toni'];
// Gegner je Stufe: Autos, Teile-Anteil, Wette
const TIERS = [
  { label: 'Locker', cars: ['mx5', 'w201', 's14', 'e24'], parts: 0.08, bet: 500 },
  { label: 'Ernst', cars: ['s14', 'rx7', 'mustang', 'e24', 'p964'], parts: 0.6, bet: 2500 },
  { label: 'Profi', cars: ['supra', 'r34', 'nsx', 'p964'], parts: 1, bet: 8000 },
];
const PERF = ['engine', 'intake', 'turbo', 'exhaust', 'gearbox', 'tires'];
const LOOK = ['kit', 'front', 'side', 'rear', 'fender', 'wing', 'rims'];

export class DragRace {
  // ctx: { city, world, player, Car, buildCarModel, buildPerson, animatePerson, computeStats, defaultState, PARTS, PAINTS,
  //        audio, toast, fmt, state, saveState, setDialog(bool), playerStats(), wanted(), resetCamera() }
  constructor(ctx) {
    this.c = ctx;
    this.race = null;
    this.t = 0;
    this.beatT = 0;
    this.spot = { x: 488, z: 97 };          // lila Kreis im Fahrerlager
    this.buildHangout();
    this.buildTreeLights();
    this.buildUI();
  }

  // ---------------------------------------------------------------- Tuner-Treff
  randomBuild(tier, k) {
    const { computeStats, defaultState, PARTS, PAINTS } = this.c;
    const T = TIERS[tier];
    const s = defaultState();
    s.car = T.cars[(k * 7 + tier * 3 + Math.floor(Math.random() * 97)) % T.cars.length];
    s.cars = [s.car];
    const pick = (key, frac) => { const n = PARTS[key].items.length; return Math.min(n - 1, Math.round((n - 1) * frac * (0.6 + Math.random() * 0.4))); };
    for (const key of PERF) s.installed[key] = pick(key, T.parts);
    for (const key of LOOK) s.installed[key] = pick(key, 0.4 + T.parts * 0.6);
    s.installed.suspension = pick('suspension', 0.5 + T.parts * 0.5);
    s.paint = 1 + Math.floor(Math.random() * (PAINTS.length - 1));
    s.rimColor = Math.floor(Math.random() * 4);
    return computeStats(s);
  }
  buildHangout() {
    const { city, world, buildCarModel, buildPerson } = this.c;
    this.tuners = [];
    // fünf Autos nebeneinander, Nase zur Halle; Stufen gemischt
    const tiers = [0, 1, 2, 1, 0];
    tiers.forEach((tier, i) => {
      const stats = this.randomBuild(tier, i);
      const model = buildCarModel(stats);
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
      this.tuners.push({ tier, stats, model, home: { x, y, z }, person, name: NAMES[i], dance: i % 2 === 0, et: null });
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
    const lane = DRAG.lanes[1];
    car.reset(lane, DRAG.startZ - 2.4, 0, world.topAt(lane, DRAG.startZ, -100));
    const dt = 1 / 60;
    for (let i = 0; i < 40 * 60; i++) {
      car.update(dt, { throttle: 1, brake: 0, handbrake: false, steer: clamp(-wrap(Math.atan2(lane - car.x, 20) - car.heading) * 2.2, -1, 1) });
      if (car.z + 2.3 >= DRAG.finishZ) return (i + 1) * dt;
    }
    return 40;
  }

  // ---------------------------------------------------------------- Startampel-Lichter
  // Leuchtende Linsen genau über den Linsen des Modells (dragprops.js, TREE_LAMPS); col 0/1 = linke/rechte Lampenreihe
  buildTreeLights() {
    const { X, LENS_Z } = TREE_GRID;
    const holder = new THREE.Group();
    holder.position.set(DRAG.cx, 14, DRAG.startZ + 6);
    holder.rotation.y = Math.PI;                       // wie das Modell: Lampen zeigen zu den Fahrern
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
  // Im lila Kreis: Gegner und Wette wählen
  offer() {
    const { state, fmt, wanted, playerStats } = this.c;
    if (this.race) return;
    if (wanted() > 0) { this.c.toast('Mit der Polizei im Nacken fährt hier keiner gegen dich!', '#e74c3c'); return; }
    if (this.myEt == null || this.myStats !== playerStats()) { this.myStats = playerStats(); this.myEt = this.simulate(this.myStats); }
    const opts = [0, 1, 2].map((tier) => this.tuners.find((t) => t.tier === tier));
    for (const t of opts) if (t.et == null) t.et = this.simulate(t.stats);
    const rows = opts.map((t, i) => {
      const T = TIERS[t.tier];
      const can = state.infinite || state.money >= T.bet;
      return `<button class="drag-opp${can ? '' : ' off'}" data-i="${i}"${can ? '' : ' disabled'}>
        <b>${t.name}</b> <span class="tier t${t.tier}">${T.label}</span><br>
        ${t.stats.carName} · Bestzeit ca. ${t.et.toFixed(2).replace('.', ',')} s<br>
        Wette: <b>${fmt(T.bet)}</b></button>`;
    }).join('');
    this.show(`<div class="drag-box"><div class="drag-title">DRAG CLUB</div>
      <div class="drag-sub">Dein Auto: ${this.myStats.carName} · ca. ${this.myEt.toFixed(2).replace('.', ',')} s auf 201 m</div>
      ${rows}
      <button class="big alt" id="drag-no">Lieber nicht</button></div>`);
    this.el.querySelectorAll('.drag-opp').forEach((b) => b.addEventListener('click', () => { this.hide(); this.start(opts[+b.dataset.i]); }));
    this.el.querySelector('#drag-no').addEventListener('click', () => this.hide());
  }

  // ---------------------------------------------------------------- Rennen
  start(t) {
    const { Car, world, player, audio } = this.c;
    const T = TIERS[t.tier];
    // Ladebildschirm
    this.load.querySelector('#drag-load-t').textContent = `${t.name} (${t.stats.carName}) gegen dich · Wette ${this.c.fmt(T.bet)}`;
    this.load.classList.remove('hidden');
    this.c.setDialog(true);
    const bar = this.load.querySelector('.drag-bar i');
    bar.style.transition = 'none'; bar.style.width = '0%';
    requestAnimationFrame(() => { bar.style.transition = 'width 1.6s linear'; bar.style.width = '100%'; });
    audio.beep(440, 0.08);
    // Startpunkt bei der Crew merken: nach dem Rennen (Sieg, Niederlage, Frühstart) geht es dorthin zurück
    this.home = { x: player.x, z: player.z, y: player.y, h: player.heading };
    setTimeout(() => {
      // Spieler links, Gegner rechts an die Startlinie
      const lp = DRAG.lanes[0], lo = DRAG.lanes[1], z0 = DRAG.startZ - 2.4;
      player.reset(lp, z0, 0, world.topAt(lp, DRAG.startZ, -100));
      const npc = new Car(t.stats, world);
      npc.reset(lo, z0, 0, world.topAt(lo, DRAG.startZ, -100));
      this.race = { t, T, npc, phase: 'stage', clock: 0, amberAt: 1.6 + Math.random() * 0.8, react: 0.16 + (2 - t.tier) * 0.08 + Math.random() * 0.12,
        green: null, my: null, their: null, myTrap: 0, theirTrap: 0, myReact: null, jump: false };
      t.person.visible = false;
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
    const d = Math.hypot(player.x - 484, player.z - 70);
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
    for (const tu of this.tuners) {
      const P = tu.person.userData.parts;
      if (tu.dance) { P.armL.rotation.x = -0.3 - bob * 0.25; P.armR.rotation.x = -0.3 + bob * 0.25; }
      else { P.armL.rotation.z = -0.15; P.armR.rotation.x = -0.6; }
      tu.person.position.y = world.topAt(tu.person.position.x, tu.person.position.z, -100) + Math.max(0, bob) * 0.03;
    }
    this.crowd.forEach((p, i) => { const P = p.userData.parts; P.armR.rotation.x = i % 2 ? -2.6 - bob * 0.3 : -0.2; P.armL.rotation.x = -0.2 + bob * 0.15; });

    const R = this.race;
    if (!R) return;
    R.clock += dt;
    const npc = R.npc, lo = DRAG.lanes[1];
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
    const steer = clamp(-wrap(Math.atan2(lo - npc.x, 20) - npc.heading) * 2.2, -1, 1);
    if (!thr && R.their == null) { npc.vx = 0; npc.vy = 0; npc.w = 0; }
    npc.update(dt, R.their != null ? { throttle: 0, brake: 0.6, handbrake: false, steer } : { throttle: thr, brake: 0, handbrake: false, steer });
    npc.syncModel(R.t.model);
    if (R.green != null) {
      const el = R.clock - R.green;
      if (R.myReact == null && player.speed > 0.5) R.myReact = el;
      if (R.my == null && player.z + 2.3 >= DRAG.finishZ) { R.my = el; R.myTrap = player.kmh; }
      if (R.their == null && npc.z + 2.3 >= DRAG.finishZ) { R.their = el; R.theirTrap = npc.kmh; }
      if (R.phase === 'go') this.hud.textContent = el < 0.7 ? 'LOS!' : `${el.toFixed(2).replace('.', ',')} s · ${Math.round(player.kmh)} km/h`;
      if (R.phase === 'go' && ((R.my != null && R.their != null) || el > 30 || (R.my != null && el - R.my > 4) || (R.their != null && el - R.their > 8))) this.finish();
    }
    if (R.phase === 'done') {
      R.doneT -= dt;
      if (R.doneT <= 0) this.cleanup(true);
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
    if (win) state.rep = Math.min(100, (state.rep || 0) + 1 + R.t.tier);
    saveState(state);
    const f = (x) => (x == null ? '–' : x.toFixed(3).replace('.', ',') + ' s');
    this.hud.classList.add('hidden');
    this.show(`<div class="drag-box"><div class="drag-title ${win ? 'win' : 'lose'}">${win ? 'GEWONNEN!' : 'VERLOREN'}</div>
      ${why ? `<div class="drag-sub">${why}</div>` : ''}
      <table class="drag-tab"><tr><th></th><th>Du</th><th>${R.t.name}</th></tr>
      <tr><td>Zeit 201 m</td><td>${f(R.my)}</td><td>${f(R.their)}</td></tr>
      <tr><td>Reaktion</td><td>${f(R.myReact)}</td><td>${f(R.react)}</td></tr>
      <tr><td>Endtempo</td><td>${R.my != null ? Math.round(R.myTrap) + ' km/h' : '–'}</td><td>${R.their != null ? Math.round(R.theirTrap) + ' km/h' : '–'}</td></tr></table>
      <div class="drag-sub">${win ? '+' : '−'}${fmt(bet)}${state.infinite ? ' (Testmodus: Geld bleibt gleich)' : ''}</div>
      <button class="big" id="drag-ok">Weiter</button></div>`);
    this.el.querySelector('#drag-ok').addEventListener('click', () => { this.hide(); this.cleanup(true); });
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
    t.model.group.position.set(t.home.x, t.home.y, t.home.z);
    t.model.group.rotation.set(0, Math.PI, 0);
    t.model.body.rotation.set(0, 0, 0);
    t.person.visible = true;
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
