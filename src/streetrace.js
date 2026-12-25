// Straßenrennen (grüne Kreise) und Drift-Wertung (lila Kreise).
// Straßenrennen: feste Rennen je Leistungsklasse (neuwelt/klassenrennen.js), man fährt gegen Fahrer mit eigenem Stil
// (gegner.js) in Autos, die zum eigenen passen. Ladebildschirm, Startaufstellung, Countdown, dann durch die
// Checkpoints zum Ziel (Zielflagge + Navi-Route), Platzierung live.
// Drift-Strecke: Pylonen-Parcours auf dem Driftplatz bzw. Runden im Sternplatz-Kreisel (siehe driftcourse.js),
// Tore der Reihe nach, Punkte aus Tempo × Winkel × Kette minus Abzüge, Zeitbonus, Medaille, Bestwert.
import { geldBlock, geldLauf } from './geldblock.js';
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from './voxel.js';
import { buildMarkerIcon } from './markericon.js';
import { COURSES, buildCourse, locate, ConeField, buildGateLine } from './driftcourse.js';
import { buildLine } from './rennlinie.js';
import { Rennbarriere } from './rennbarriere.js';
import { Zielbogen, breite, fuss, mastImWeg } from './zielbogen.js';
import { Gegner, FAHRER, track, fahrerfeld, startplatz, spielerPlatz } from './gegner.js';
import { POOL, buildRoute, buildTour, lenClass, tourLimit, tourNeed } from './racepool.js';
import { NEONS } from './tuning.js';
import { CLASSES, classOfIndex, classBadge, perfIndex, buildMatch } from './klassen.js';

const BET = 1500, PRIZE = 1.6;   // Einsatz (700 m, mal Klasse) und Preisgeld je Meter (mal Klasse)
const VERLEGT = ['a1', 'a2', 'a6', 's1', 's2', 's3', 's4', 's5', 's6', 'p1', 'p2', 'p3', 'p4', 'p6'];
const PEN = { cone: 300, gate: 600, off: 400, time: 60 };  // Drift-Strecke: Abzüge und Zeitbonus je Sekunde
const MEDALS = [['Gold', 0xf1c40f, 1500], ['Silber', 0xc8ccd2, 600], ['Bronze', 0xcd7f32, 200]];

export class StreetRaces {
  // ctx: { city, world, nav, traffic, player, Car, buildCarModel, computeStats, defaultState, PARTS, PAINTS, audio, toast, fmt,
  //        state, saveState, lights, setDialog(bool), stoss(v), playerStats(), wanted(), resetCamera(), addMarker(m), removeMarker(m) }
  constructor(ctx) {
    this.c = ctx;
    this.pool = ctx.pool || POOL;   // Strecken-Pool: alte Welt racepool.js, neue Welt neuwelt/strecken.js
    this.race = null;   // Straßenrennen
    this.drift = null;  // Drift-Wertung
    this.offerMarks = [];
    // verlegte Strecken (2026-12-25): alte Bestzeiten einmalig löschen
    if (ctx.state.raceStand !== 2) { for (const id of VERLEGT) if (ctx.state.raceBest) delete ctx.state.raceBest['k-' + id]; ctx.state.raceStand = 2; }
    this.buildUI();
  }

  // ---------------------------------------------------------------- Strecken-Pool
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
      const r = buildRoute(nav, p.wp, world, p.laps);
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
  // Geld eines Angebots (für die Karte): höchstens möglicher Gewinn (Sieg bzw. Gold-Medaille)
  money(p) {
    if (p.kind === 'drag') return Math.round(8000 * CLASSES[this.myClass()].k / 50) * 50;   // größte Wette (dragrace.js)
    if (p.kind === 'street') return this.prize(p) + this.bet(p) * (this.teilnehmer(p) - 1);
    return Math.floor(p.need[0] / 20) + this.medalPay(p, 0);
  }
  // Teilnehmer samt Spieler: 4 bis 12, immer gerade (neue Welt: TEILNEHMER in klassenrennen.js, sonst nach Länge)
  teilnehmer(p) { return p.n || Math.max(4, Math.min(12, 2 * Math.round(p.len / 330))); }
  // Einsatz wächst mit der Streckenlänge (700 m = Grundeinsatz, 0,6- bis 2-fach); bei mehr Teilnehmern zahlt jeder weniger,
  // der Topf bleibt gleich (wie mit drei Gegnern)
  bet(p) { return Math.round(BET * CLASSES[p.ci ?? this.myClass()].k * Math.max(0.6, Math.min(2, p.len / 700)) * 3 / (this.teilnehmer(p) - 1) / 10) * 10; }
  prize(p) { return Math.round(p.len * PRIZE * CLASSES[p.ci ?? this.myClass()].k / 50) * 50; }
  // Leistungsindex und -klasse des Spieler-Autos (0 = D … 5 = S+)
  myIndex() { const st = this.c.playerStats(); if (this.piOf !== st) { this.piOf = st; this.pi = perfIndex(st); } return this.pi; }
  myClass() { return classOfIndex(this.myIndex()); }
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
  // Alle Strecken stehen auf der Karte (Julius, 2026-12-23). Kreise in der Welt gibt es nur für Rennen, die das eigene
  // Auto fahren darf; Rennen anderer Klassen sind blasse Kartensymbole. Strecken vorbereiten kostet Rechenzeit
  // (Navi-Wege), deshalb eine nach der anderen nebenbei (schritt), die der eigenen Klasse zuerst.
  initOffers() {
    const ci = this.offerCls = this.myClass();
    this.offen = [...this.pool].sort((a, b) => this.fremd(a, ci) - this.fremd(b, ci));
  }
  fremd(p, ci = this.myClass()) { return p.ci != null && p.ci !== ci; }
  // bis zu ms Millisekunden lang Strecken vorbereiten und auf die Karte setzen; true, wenn etwas dazukam
  schritt(ms) {
    if (!this.offen?.length) return false;
    const t0 = performance.now();
    do this.marke(this.offen.shift()); while (this.offen.length && performance.now() - t0 < ms);
    return true;
  }
  marke(p) {
    if (this.offerMarks.some((m) => m.spot === p) || !this.prep(p)) return;
    const fremd = this.fremd(p);
    this.offerMarks.push(this.c.addMarker({ kind: p.kind, x: p.x, z: p.z, y: p.y, color: { street: 0x2ecc71, drag: 0xff8c1a }[p.kind] ?? 0xb06bff, spot: p, fremd, mapOnly: fremd,
      preview: p.route ? p.route.slice(0, p.route.length / (p.laps || 1)).filter((_, i) => i % 3 === 0) : null }));
  }
  // anderes Auto oder Tuning in eine andere Klasse: andere Rennen werden befahrbar
  checkClass() {
    const ci = this.myClass();
    if (ci === this.offerCls || this.active) return;
    this.offerCls = ci;
    for (const m of this.offerMarks) m.fremd = m.mapOnly = this.fremd(m.spot, ci);
    for (const m of this.offerMarks) if (m.mapOnly) m.mesh.visible = false;
    this.c.toast(`Du fährst jetzt Rennen der Klasse ${CLASSES[ci].id}`, '#2ecc71');
  }
  // Vorschlag von Voss (story/begleiter.js): sicher auf der Karte
  anbieten(p) { this.marke(p); }
  // nach einer zu Ende gefahrenen Strecke: merken, damit Voss nicht gleich dieselbe vorschlägt
  reroll(done) {
    const { state, saveState } = this.c;
    state.raceRecent = [done.id, ...(state.raceRecent || []).filter((id) => id !== done.id)].slice(0, 6);
    saveState(state);
  }
  // Daten für die Info-Karte auf der großen Karte (karteSeite.js); Drag-Rennen: dragrace.js karte()
  karte(p) {
    const ci = this.myClass();
    if (p.kind === 'street') return { meine: ci, einsatz: this.bet(p), gewinn: this.bet(p) * (this.teilnehmer(p) - 1) + this.prize(p), n: this.teilnehmer(p), autos: this.fremd(p, ci) ? '' : autoListe(this.rivals(p)) };
    return { meine: ci, einsatz: 0, gewinn: this.medalPay(p, 0) };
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
  // schritte: Arbeit, die hinter dem Ladebild Stück für Stück läuft (je ein Schritt pro Bild), then kommt danach
  loading(logo, text, color, then, schritte = []) {
    this.load.querySelector('#race-logo').innerHTML = logo;
    this.load.querySelector('#race-load-t').textContent = text;
    this.load.style.setProperty('--acc', color);
    this.load.classList.remove('hidden');
    this.c.setDialog(true);
    const bar = this.load.querySelector('.drag-bar i');
    bar.style.transition = 'none'; bar.style.width = '0%';
    requestAnimationFrame(() => { bar.style.transition = 'width 1.6s linear'; bar.style.width = '100%'; });
    this.c.audio.beep(440, 0.08);
    const t0 = performance.now(), weiter = () => {
      if (schritte.length) { schritte.shift()(); setTimeout(weiter, 30); return; }
      setTimeout(() => { then(); this.load.classList.add('hidden'); this.c.setDialog(false); this.c.resetCamera(); }, Math.max(0, 1700 - (performance.now() - t0)));
    };
    setTimeout(weiter, 60);
  }
  offer(m) {
    if (this.active) return;
    if (this.c.wanted() > 0) { this.c.toast('Mit der Polizei im Nacken fährt hier keiner gegen dich!', '#e74c3c'); return; }
    if (m.kind === 'street') this.offerStreet(m.spot); else this.offerDrift(m.spot);
  }

  // ---------------------------------------------------------------- Straßenrennen
  // Gegner eines Rennens: feste Fahrer, Autos passend zum eigenen (gleicher Leistungsindex); der Favorit fährt dein Modell.
  // Bleiben stehen, bis sich das eigene Auto ändert
  rivals(p) {
    const x = this.myIndex(), ci = this.myClass(), car = this.c.state.car;
    if (p.riv && Math.abs(p.rivX - x) < 1 && p.rivCar === car) return p.riv;
    const n = this.teilnehmer(p) - 1, k = Object.keys(FAHRER);
    p.feld ||= fahrerfeld(p.opp || [0, 1, 2].map((i) => k[(Math.floor(p.len) * 7 + i * 5) % k.length]), n, ci);
    p.rivX = x; p.rivCar = car;
    const glow = Math.floor(Math.random() * NEONS.length);   // jeder Gegner eine andere Neonfarbe
    const oft = {};   // gemischtes Feld: nicht zehnmal dasselbe Auto
    p.riv = p.feld.map((id, i) => {
      const stats = buildMatch(ci, x, { car: i === 0 ? car : null, glow: glow + i, oft: i ? oft : null });
      oft[stats.carId] = (oft[stats.carId] || 0) + 1;
      return { id, name: FAHRER[id].name, art: FAHRER[id], stats };
    });
    return p.riv;
  }
  offerStreet(spot) {
    const { state, fmt } = this.c;
    const ci = this.myClass(), riv = this.rivals(spot), bet = this.bet(spot), can = state.infinite || state.money >= bet;
    const wins = state.raceWins || {}, best = (state.raceBest || {})[spot.id];
    const mine = this.pool.filter((p) => p.kind === 'street' && p.ci === ci), won = mine.filter((p) => wins[p.id]).length;
    this.show(`<div class="drag-box race-green"><div class="drag-title">${spot.laps > 1 ? 'RUNDENRENNEN' : 'STRASSENRENNEN'}</div>
      <div class="drag-sub">${classBadge(ci)} <b>${spot.name}</b> · ${spot.len} m${spot.laps > 1 ? ` · ${spot.laps} Runden` : ''}<br>${spot.desc}</div>
      <div class="drag-sub"><b>${riv.length + 1} Teilnehmer</b><br>${autoListe(riv)}</div>
      <div class="drag-sub">Alle Autos sind so stark wie deins (${this.c.playerStats().carName}). ${spot.laps > 1 ? `${spot.laps} Runden durch die Checkpoints` : 'Durch die Checkpoints ins Ziel'}: Platz 1 kassiert alles, Platz 2 bekommt den Einsatz zurück.</div>
      <div class="drag-sub">Einsatz <b>${fmt(bet)}</b> · Sieg <b>+${fmt(bet * riv.length + this.prize(spot))}</b>${best ? ` · Bestzeit ${fmtT(best)} s` : ''}${mine.length ? `<br>Klasse ${CLASSES[ci].id}: ${won} von ${mine.length} Rennen gewonnen${wins[spot.id] ? ' (dieses schon)' : ''}` : ''}</div>
      <button class="big" id="race-go"${can ? '' : ' disabled'}>${can ? 'Rennen fahren' : 'Zu wenig Geld'}</button><button class="big alt" id="race-no">Lieber nicht</button></div>`);
    this.el.querySelector('#race-go').addEventListener('click', () => { this.hide(); this.startStreet(spot); });
    this.el.querySelector('#race-no').addEventListener('click', () => this.hide());
  }
  startStreet(spot) {
    const { world, Car, buildCarModel, city, player, state } = this.c;
    const riv = this.rivals(spot), bet = this.bet(spot), modelle = [];
    // Autos hinter dem Ladebild einzeln bauen; Mittelfeld gröber: schneller fertig, weniger Dreiecke
    const bauen = riv.map((o, i) => () => { const m = modelle[i] = buildCarModel({ ...o.stats }, { glowLight: false, ...(i > 2 && { res: 1 / 16 }) }); darkGlow(m); });
    this.loading(spot.laps > 1 ? 'RUNDEN<span>RENNEN</span>' : 'STREET<span>RACE</span>', `${riv.length + 1} Autos am Start ·${spot.laps > 1 ? ` ${spot.laps} Runden ·` : ''} Einsatz ${this.c.fmt(bet)}`, '#2ecc71', () => {
      const line = spot.line ||= buildLine(spot.route, world);
      // Startaufstellung in Zweierreihen, der Favorit vorn, der Spieler hinten bzw. in großen Feldern mittendrin
      const N = riv.length + 1, mein = spielerPlatz(N), slot = (k) => { const q = startplatz(line, k, N); q.y = world.topAt(q.x, q.z, q.y + 0.5); return q; }, ps = slot(mein);
      this.closeMeet(spot); spot.meetTry = 1;   // die Gegner stellen sich zum Start auf (bzw. schauen nicht mehr zu)
      player.reset(ps.x, ps.z, ps.h, ps.y + 0.3);
      const racers = riv.map((o, i) => {
        const s = slot(i < mein ? i : i + 1), stats = { ...o.stats };
        const car = new Car(stats, world);
        car.reset(s.x, s.z, s.h, s.y + 0.3);
        const model = modelle[i];
        city.add(model.group);
        car.syncModel(model);
        return Object.assign(new Gegner(car, o.art, line, i, state.raceForm || 1, spot.ci ?? this.myClass(), N), { name: o.name, stats, model, idx: s.i, s: line.cum[s.i] });
      });
      // Checkpoints: Linie quer über die Fahrbahn (Bordstein bis Bordstein) mit Flagge an jedem Ende, etwa alle 120 m;
      // die letzte ist das Ziel; der Reihe nach durchfahren
      const route = line.mid, total = line.total, n = route.length, cps = [];
      // Rundenrennen: jede Runde gleich viele Tore, das letzte jeder Runde steht unter dem Zielbogen
      const laps = spot.laps || 1, ziel = this.zielTor(route, line), proRunde = Math.max(1, Math.round(total / laps / 120)), nCp = proRunde * laps;
      const nah = (i0) => { let b = i0, bd = 1e9; for (let j = Math.max(0, i0 - 40); j < Math.min(n, i0 + 40); j++) { const d = Math.hypot(route[j].x - ziel.x, route[j].z - ziel.z); if (d < bd) { bd = d; b = j; } } return b; };
      const ende = Array.from({ length: laps + 1 }, (_, l) => (l === laps ? ziel.i : l ? nah(Math.round(ziel.i - (laps - l) * n / laps)) : 0));
      for (let k = 1; k <= nCp; k++) {
        const l = Math.floor((k - 1) / proRunde), q = k - l * proRunde;
        if (q === proRunde && k < nCp) { cps.push({ ...ziel, i: ende[l + 1], last: false, runde: l + 2 }); continue; }
        let i = Math.min(n - 1, Math.round(ende[l] + (ende[l + 1] - ende[l]) * q / proRunde));
        // Zwischentore nicht mitten in eine Ecke: geradeste Stelle ±25 m
        if (k < nCp) { let bi = i, bk = 9; for (let j = Math.max(25, i - 25); j < Math.min(n - 8, i + 25); j++) { const c = Math.abs(line.k[j]) + Math.abs(j - i) * 1e-4; if (c < bk) { bk = c; bi = j; } } i = bi; }
        cps.push(k === nCp ? ziel : this.gateAt(route, i, false));
      }
      // Tore enden an der Bande
      for (const g of cps) { g.wl = Math.min(g.wl, line.al[g.i]); g.wr = Math.min(g.wr, line.ar[g.i]); }
      const flag = cps[cps.length - 1], bogen = new Zielbogen(flag, world, city);
      const wall = (spot.wall ||= new Rennbarriere(line, world)).build(city);
      wall.show(0);
      // Fußgänger bleiben draußen, Ampeln mitten auf der Strecke verschwinden solange
      world.gesperrt = (x, z, y) => { const i = (this.race?.me.idx || 0) + wall.E; return wall.dist(x, z, i - 80, i + 260, y) < 0.6 || wall.nah(x, z, i - wall.E) || bogen.nah(x, z); };
      this.c.lights?.ausblenden((h) => wall.dist(h.x, h.z, 0, wall.M.length, h.y) < 0.3);
      this.race = { start: ps, on: ps.i, spot, bet, wall, bogen, laps, lap: 1, lapT: 0, bestLap: null, ci: this.myClass(), line, route, total, racers, flag, cps, cp: 0, phase: 'count', clock: 0, me: { me: true, car: player, idx: ps.i, s: line.cum[ps.i], lat: 0, off: 0, done: null, drift: 0 }, last: -1, near: [], nearT: 0 };
      // abgesperrte Strecke: gar kein Verkehr, Autos in den Seitenstraßen warten vor den Reifen
      this.c.traffic.setClear(laps > 1 ? route.slice(0, ende[1] + 30) : route, 'sperre');
      this.showCp();
      this.hud.classList.remove('hidden');
      this.hud.innerHTML = 'Countdown …';
    }, bauen);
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
  // Ziel des Straßenrennens: Ende der Strecke, bis 8 m davor, falls dort eine Laterne im Zielbogen stünde
  zielTor(route, line) {
    const { world } = this.c, n = route.length; let first = null;
    for (let i = n - 1; i >= n - 9; i--) {
      const g = this.gateAt(route, i, true), [wl, wr] = breite(world, route.slice(0, i + 1));
      g.wl = Math.min(wl, line.al[i]); g.wr = Math.min(wr, line.ar[i]); first ||= g;
      const l = fuss(world, g, -1, g.wl), r = fuss(world, g, 1, g.wr);
      if (l.frei && r.frei && !mastImWeg(world, g, l.o, r.o)) return g;
    }
    return first;
  }
  buildGate(g, col = 0x2ecc71) {
    const grp = new THREE.Group();
    if (g.last || g.runde) return grp;   // am Ziel steht der Zielbogen (zielbogen.js)
    const W = Math.max(8, Math.round((g.wl + g.wr) * 16)), D = 8;
    const vg = new VoxGrid(W, 1, D);
    const pal = [, { color: col, group: 'glow', jitter: 0 }];
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) vg.set(x, 0, z, 1);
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
  updateStreet(dt) {
    const R = this.race, { player, audio, traffic } = this.c;
    R.clock += dt;
    const line = R.line, me = R.me; me.car = player;
    const hold = (c) => { c.vx = 0; c.vy = 0; c.w = 0; };
    if (R.phase === 'count') {
      const k = Math.floor(R.clock);
      if (k !== R.last) { R.last = k; if (k < 3) { this.hud.innerHTML = `<span class="big">${3 - k}</span>`; audio.beep(700, 0.08, 0.1); } }
      if (R.clock >= 3) { R.phase = 'go'; R.go = R.clock; this.hud.innerHTML = '<span class="big">LOS!</span>'; audio.beep(1400, 0.25, 0.12); }
      for (const o of R.racers) { hold(o.car); o.car.update(dt, { throttle: 0, brake: 0, handbrake: false, steer: 0 }); o.car.syncModel(o.model); }
      return;
    }
    const el = R.clock - R.go;
    // Fortschritt aller Autos auf der Strecke (Spieler mit größerem Fenster, Abkürzungen zählen)
    if (me.done == null) track(me, line, player.x, player.z, 60);
    // letzte Stelle auf der Fahrbahn merken: dorthin geht es beim Zurücksetzen (resetPos)
    const q = line.mid[me.idx], qx = player.x - q.x, qz = player.z - q.z, quer = qz * q.dx - qx * q.dz;
    if (!player.airborne && !player.inWater && Math.abs(player.y - q.y) < 2 && Math.abs(qx * q.dx + qz * q.dz) < 4 && quer > -line.al[me.idx] && quer < line.ar[me.idx]) R.on = me.idx;
    const stoss = Math.max(R.wall.collide(player, me.idx), R.bogen.collide(player)); R.wall.show(me.idx);
    if (stoss > 2) this.c.stoss?.(stoss);
    for (const o of R.racers) o.locate();
    // Autos des Verkehrs in Streckennähe (nicht jedes Bild alle durchsuchen)
    if ((R.nearT -= dt) <= 0) { R.nearT = 0.3; R.near = traffic.cars.filter((q) => !q.hidden && R.racers.some((o) => Math.abs(q.x - o.car.x) < 80 && Math.abs(q.z - o.car.z) < 80)); }
    // driftet der Spieler viel, stellen sich auch die Gegner öfter quer
    me.drift += ((player.drifting ? 1 : 0) - me.drift) * dt * 0.05;
    const field = [me, ...R.racers.filter((o) => !o.weg)];
    for (const o of R.racers) {
      if (o.weg) continue;
      // hinter dem Ziel ist nur Platz für wenige Autos: in großen Feldern fahren die Fertigen weg, sonst versperren sie dem Spieler das Ziel
      if (o.done != null && el - o.done > 2.5 && (R.racers.length > 3 || R.laps > 1)) { o.weg = true; o.model.group.visible = false; continue; }
      if (el < o.react) hold(o.car), o.car.update(dt, { throttle: 0, brake: 0, handbrake: false, steer: 0 });
      else {
        o.copy = me.drift * 1.5;
        o.adapt(dt, me, R.total);
        o.car.update(dt, o.drive(dt, field.filter((q) => q !== o), R.near));
        // neu auf die Strecke nur, wenn es der Spieler nicht direkt vor der Nase sieht
        if (o.needsReset && (Math.hypot(o.car.x - player.x, o.car.z - player.z) > 25 || o.lost > 5)) o.resetToLine();
      }
      traffic.collide(o.car);
      R.wall.collide(o.car, o.idx); R.bogen.collide(o.car);
      o.car.syncModel(o.model);
      if (o.done == null && o.idx >= R.flag.i - 2) o.done = el;
    }
    const cp = R.cps[R.cp];
    const along = cp ? (player.x - cp.x) * cp.dx + (player.z - cp.z) * cp.dz : 0, across = cp ? (player.x - cp.x) * cp.rx + (player.z - cp.z) * cp.rz : 0;
    if (me.done == null && cp && along > -1 && along < 6 && across > -cp.wl - 1.5 && across < cp.wr + 1.5 && Math.abs(player.y - cp.y) < 5) {
      R.cp++;
      if (R.laps > 1 && (cp.last || cp.runde)) {   // eine Runde voll
        const t = el - R.lapT; R.lapT = el; R.bestLap = Math.min(R.bestLap ?? t, t);
        if (cp.runde) { R.lap = cp.runde; audio.beep(1500, 0.12, 0.1); this.c.toast(`${R.lap === R.laps ? 'Letzte Runde!' : `Runde ${R.lap} von ${R.laps}`} · Rundenzeit ${fmtT(t)} s`, '#2ecc71'); }
      }
      if (cp.last) { me.done = el; me.idx = R.route.length - 1; me.s = R.total + 1; audio.beep(1320, 0.2); }
      else if (!cp.runde) { audio.beep(1050, 0.08, 0.1); this.c.toast(R.laps > 1 ? `Checkpoint ${(R.cp - 1) % (R.cps.length / R.laps) + 1}/${R.cps.length / R.laps - 1}` : `Checkpoint ${R.cp}/${R.cps.length - 1}`, '#2ecc71'); }
      this.showCp();
    }
    const order = this.order();
    const pos = order.findIndex((o) => o === me) + 1;
    const dist = Math.max(0, Math.round(R.total - me.s));
    if (el > 0.8 || R.phase !== 'go') this.hud.innerHTML = me.done != null ? `Im Ziel! Platz ${pos}/${order.length}` :
      `<span class="pos">${pos}<small>/${order.length}</small></span> ${R.laps > 1 ? `Runde ${R.lap}/${R.laps} · ` : ''}${fmtT(el)} s · noch ${dist} m`;
    const allDone = R.racers.every((o) => o.done != null);
    if (me.done != null && (allDone || el - me.done > 12)) this.finishStreet();
    else if (me.done == null && (allDone && el - Math.max(...R.racers.map((o) => o.done)) > 25 || el > Math.max(300, R.total / 7))) this.finishStreet();
  }
  // Zurücksetzen (Taste R, Pause-Menü, Wasser) während Rennen/Drift: auf die Strecke, wo das Auto sie verlassen hat,
  // in Fahrtrichtung. Nie hinter ein verpasstes Tor und nicht in ein anderes Auto. null = kein Rennen
  resetPos() {
    const { player, world } = this.c, R = this.race, D = this.drift;
    if (R) {
      if (R.phase === 'count') return { ...R.start, y: R.start.y + 0.3 };
      const P = R.line.pts, cp = R.cps[R.cp];
      let i = Math.max(0, cp ? Math.min(R.on, cp.i - 6) : R.on);
      const voll = (q) => R.racers.some((o) => !o.weg && Math.hypot(o.car.x - q.x, o.car.z - q.z) < 5.5);
      for (let k = i; k >= Math.max(0, i - 40); k--) if (!voll(P[k])) { i = k; break; }
      const q = P[i];
      R.on = i; player.bandeVor = null;
      if (R.me.done == null) { R.me.idx = i; track(R.me, R.line, q.x, q.z, 0); }
      return { x: q.x, z: q.z, y: world.topAt(q.x, q.z, q.y + 0.6) + 0.3, h: Math.atan2(q.dx, q.dz) };
    }
    if (D) {
      const C = D.C, at = (s) => C.route[((s % C.n) + C.n) % C.n];
      let s = Math.round(D.on);
      const voll = (p) => C.cones.some((c) => !c.hit && Math.hypot(c.x - p.x, c.z - p.z) < 2.8);
      for (let k = s; k >= Math.max(C.open ? 0 : -6, s - 20); k--) if (!voll(at(k))) { s = k; break; }
      const p = at(s);
      D.s = D.on = s; D.px = p.x; D.pz = p.z; D.out = 0; D.wasOff = false; D.chain = 0; D.combo = 1; D.idle = 0;
      return { x: p.x, z: p.z, y: world.topAt(p.x, p.z, (p.y ?? 14) + 0.6) + 0.3, h: Math.atan2(p.tx, p.tz) };
    }
    return null;
  }
  order() {
    const R = this.race, all = [R.me, ...R.racers];
    return all.sort((a, b) => (a.done != null) !== (b.done != null) ? (a.done != null ? -1 : 1) : a.done != null ? a.done - b.done : b.s - a.s);
  }
  finishStreet() {
    const R = this.race, { state, saveState, fmt, audio } = this.c;
    const order = this.order(), pos = order.indexOf(R.me) + 1, bet = R.bet, n = R.racers.length;
    const prize = this.prize(R.spot);
    const gain = pos === 1 ? bet * n + prize : pos === 2 ? 0 : -bet;
    if (!state.infinite) state.money += gain;
    if (pos === 1) state.rep = Math.min(100, (state.rep || 0) + 2 + (R.spot.cls === 'lang' ? 1 : 0));
    // die Gegner stellen sich auf dich ein: nach Siegen etwas schneller, nach Niederlagen etwas zahmer
    state.raceForm = Math.max(0.96, Math.min(1.04, (state.raceForm || 1) + (pos === 1 ? 0.01 : pos === 2 ? -0.004 : -0.012)));
    if (pos === 1) state.raceWins = { ...state.raceWins, [R.spot.id]: (state.raceWins?.[R.spot.id] || 0) + 1 };
    const prev = state.raceBest?.[R.spot.id], rec = R.me.done != null && (!prev || R.me.done < prev);
    if (rec) state.raceBest = { ...state.raceBest, [R.spot.id]: +R.me.done.toFixed(2) };
    saveState(state);
    const rows = order.map((o, i) => `<tr${o === R.me ? ' class="me"' : ''}><td>${i + 1}.</td><td>${o === R.me ? 'Du' : o.name}</td><td>${o === R.me ? this.c.playerStats().carName : o.stats.carName}</td><td>${o.done != null ? fmtT(o.done) : 'nicht im Ziel'}</td></tr>`).join('');
    this.hud.classList.add('hidden');
    this.show(`<div class="drag-box race-green"><div class="drag-title ${pos === 1 ? 'win' : 'lose'}">${pos === 1 ? 'SIEG!' : `PLATZ ${pos}`}</div>
      <table class="drag-tab${order.length > 6 ? ' viele' : ''}"><tr><th></th><th>Fahrer</th><th>Auto</th><th>Zeit</th></tr>${rows}</table>
      ${geldBlock(state, fmt, gain, pos === 1 ? [['Einsätze', bet * n], ['Preisgeld', prize]] : [])}
      <div class="drag-sub">${R.spot.name} ${Math.round(R.total)} m${R.bestLap != null ? ` · beste Runde ${fmtT(R.bestLap)} s` : ''}${rec && prev ? ' · neue Bestzeit!' : ''}</div>
      <button class="big" id="race-ok">Weiter</button></div>`);
    geldLauf(this.el, fmt);
    this.el.querySelector('#race-ok').addEventListener('click', () => {
      this.hide();
      // Illegales Rennen: die Polizei hat es mitbekommen
      if (this.c.wanted() < 2) { this.c.setWanted(2); this.c.toast('Die Polizei hat das Rennen bemerkt! ★★', '#e74c3c'); }
    });
    if (pos === 1) { audio.cash?.(); audio.beep(880, 0.12); setTimeout(() => audio.beep(1320, 0.2), 140); } else audio.beep(220, 0.3, 0.12, 'square');
    this.c.melde?.(pos === 1 ? 'sieg' : 'niederlage');
    const spot = R.spot, arrived = R.me.done != null;
    this.cleanupStreet();
    if (arrived) this.reroll(spot);
  }
  cleanupStreet() {
    const R = this.race;
    if (!R) return;
    for (const o of R.racers) this.dropModel(o.model);
    R.wall.dispose(); R.bogen.dispose(); this.c.world.gesperrt = null; this.c.lights?.ausblenden();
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
      let C, bogen = null;
      if (spot.route) {
        // Straßen-Drift: Start am Streckenanfang, Tore als lila Linie über die ganze Fahrbahn mit Fahnen
        C = buildTour(spot.route, world);
        const st = this.startFrame(C.route, 0);
        player.reset(st.x, st.z, st.h, st.y + 0.3);
        for (const g of C.gates) { Object.assign(g, this.gateAt(C.route, g.i, g.last)); g.mesh = this.buildGate(g, 0xb06bff); g.mesh.visible = false; city.add(g.mesh); }
        const z = C.gates[C.gates.length - 1]; [z.wl, z.wr] = breite(world, C.route.slice(0, z.i + 1));
        bogen = new Zielbogen(z, world, city);
      } else {
        C = buildCourse(spot.ring ? { ...spot, ring: spot.rb } : { ...spot, name: spot.course }, world);
        if (spot.laps) C.laps = spot.laps;
        // Start 6 m vor dem ersten Punkt, in Fahrtrichtung
        const p = C.route[C.n - 6];
        player.reset(p.x, p.z, Math.atan2(p.tx, p.tz), p.y + 0.3);
        for (const g of C.gates) { g.mesh = buildGateLine(g, C.w + 0.5); g.mesh.visible = false; city.add(g.mesh); }
      }
      const field = new ConeField(C.cones, city);
      this.drift = { spot, C, field, bogen, phase: 'count', clock: 0, last: -1, total: 0, chain: 0, combo: 1, idle: 0, best: 0, out: 0, chains: 0,
        s: C.open ? 0 : -6, on: C.open ? 0 : -6, gate: 0, lap: 0, pen: { cone: 0, gate: 0, off: 0 }, wasOff: false, px: player.x, pz: player.z };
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
    if (Math.abs(L.off) <= (C.open ? 9 : lim) && L.d < 10 && !player.airborne && !player.inWater) D.on = L.s;   // letzte Stelle auf der Strecke (resetPos)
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
    const hits = D.field.collide(player, vx, vz, dt), stoss = D.bogen?.collide(player) || 0;
    if (stoss > 2) this.c.stoss?.(stoss);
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
      <tr><td>Beste Kette</td><td>${Math.floor(D.best).toLocaleString('de-DE')}</td></tr></table>
      ${geldBlock(state, fmt, pay, [['Punkte', Math.floor(sc / 20)], ['Medaille', medal ? this.medalPay(sp, mi) : 0]])}
      <button class="big" id="race-ok">Weiter</button></div>`);
    geldLauf(this.el, fmt);
    this.el.querySelector('#race-ok').addEventListener('click', () => this.hide());
    if (medal) { audio.cash?.(); audio.beep(880, 0.12); } else audio.beep(220, 0.3, 0.12, 'square');
    if (medal) this.c.melde?.('medaille');
    this.last = { score: sc, bonus, pen: { ...P }, total: Math.floor(D.total), time: t, done: !!done, why };
    this.cleanupDrift();
    if (done) this.reroll(sp);
  }
  cleanupDrift() {
    const D = this.drift;
    if (!D) return;
    if (D.field) D.field.dispose();
    D.bogen?.dispose();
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
  // An jedem grünen Rennen-Kreis in der Nähe stehen die Autos der Gegner dieses Rennens mit Neon auf dem Gehweg.
  updateMeets(dt) {
    this.meetT = (this.meetT || 0) - dt;
    if (this.meetT > 0) return;
    this.meetT = 0.5;
    this.checkClass();
    const P = this.c.player;
    for (const p of this.pool) {
      if (!p.meet && !p.meetTry) continue;
      if (!this.offerMarks.some((m) => m.spot === p) || (p.meet && p.meet.riv !== p.riv) || Math.hypot(p.x - P.x, p.z - P.z) > 200) { this.closeMeet(p); p.meetTry = 0; }
    }
    if (this.race) return;
    // nur am nächsten Rennen der eigenen Klasse (mehrere Starts liegen dicht beieinander, jeder Treff sind 3 Autos)
    const nah = this.offerMarks.filter((m) => m.kind === 'street' && !m.fremd && m.spot.route).map((m) => ({ p: m.spot, d: Math.hypot(m.x - P.x, m.z - P.z) })).sort((a, b) => a.d - b.d)[0];
    if (!nah || nah.d > 150 || nah.p.meet || nah.p.meetTry) return;
    for (const p of this.pool) if (p !== nah.p && (p.meet || p.meetTry)) { this.closeMeet(p); p.meetTry = 0; }
    this.openMeet(nah.p);
  }
  openMeet(p) {
    p.meetTry = 1;
    const slots = this.meetSlots(p, 3), riv = this.rivals(p).slice(0, slots.length);
    if (!riv.length) return;
    p.meet = { riv: p.riv, models: riv.map((o) => { const m = this.c.buildCarModel(o.stats, { glowLight: false, res: 1 / 16 }); darkGlow(m); this.c.city.add(m.group); return m; }) };
    p.meet.cars = p.meet.models.map((m, k) => this.c.traffic.addParked(m, slots[k].x, slots[k].y, slots[k].z, slots[k].h));
  }
  closeMeet(p) {
    if (!p.meet) return;
    for (const c of p.meet.cars) this.c.traffic.removeParked(c);
    for (const m of p.meet.models) this.dropModel(m);
    p.meet = null;
  }
  // Modell aus der Welt nehmen und seinen Grafikspeicher freigeben
  dropModel(m) { this.c.city.remove(m.group); m.group.traverse((o) => o.geometry?.dispose()); }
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
  update(dt, night = true) {
    this.updateMeets(dt);
    // Unterboden-Licht der Gegner: tags schwächer; in S/S+ pulsiert es, jedes Auto für sich
    this.glowT = (this.glowT || 0) + dt;
    const glow = (m, i) => m.underglow?.setGlow((night ? 0.95 : 0.65) * (m.underglow.lvl > 1 ? 0.86 + 0.14 * Math.sin(this.glowT * 4 + i * 2) : 1));
    if (this.race) this.race.racers.forEach((o, i) => glow(o.model, i));
    for (const m of this.offerMarks) m.spot?.meet?.models.forEach(glow);
    if (this.race) this.updateStreet(dt);
    if (this.drift) this.updateDrift(dt);
  }
  cars() { return this.race ? this.race.racers.filter((o) => !o.weg).map((o) => o.car) : []; }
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
// Gegner-Autos ohne echte Scheinwerfer-Lichter (Leistung)
function darkGlow(m) {
  m.headlight?.clear(); if (m.headlight) m.headlight.visible = false;
}
// „2× Ford F-150, Mazda MX-5“
function autoListe(riv) {
  const n = new Map(); for (const o of riv) n.set(o.stats.carName, (n.get(o.stats.carName) || 0) + 1);
  return [...n].map(([a, k]) => (k > 1 ? k + '× ' : '') + a).join(', ');
}
function fmtT(s) { const m = Math.floor(s / 60), r = s - m * 60; return (m ? m + ':' + (r < 10 ? '0' : '') : '') + r.toFixed(1).replace('.', ','); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
