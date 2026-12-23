// Spielbares Intro (Julius, 2026-12-23): Anfahrt im leicht getunten 190 E mit der Radiostimme Voss, Start neben dem
// Freund Milo, Tutorial-Rennen vom Strand durch die Galerie 31 und über den Fluss zwischen die Hochhäuser; dort rammen die Krähen Milo in eine Hauswand, dann dich. Ohnmacht, Flackern,
// Voss hat dich aufgenommen, danach die Wahl zwischen zwei Autos (vorhandene Startauto-Wahl in der Garage).
// Im Tutorial fährt man selbst; Freund und Gang hängen per Gummiband am Spieler, damit man sie immer sieht. Ab dem
// Unfall läuft alles auf der Schiene (schiene.js) mit fester Kameraführung.
import * as THREE from 'three';
import { buildRoute } from '../racepool.js';
import { setBurnt } from '../trucks.js';
import { Schiene, clamp, lerp, weich } from './schiene.js';
import { ZEILEN } from './funk.js';

const WEG = [[372, 75], [300, 75], [180, 75], [162, 110], [161, 268], [161, 362], [200, 370], [228, 380], [228, 420], [250, 428], [300, 428], [484, 428], [515, 437],
  [560, 430], [560, 480], [560, 535], [560, 610], [560, 700], [560, 760], [560, 870]];
// Orte auf der Strecke (Weltpunkte; Streckenmeter rechnet start() aus): Startlinie an der Strandpromenade, Ecke am Kai,
// Galerie 31, Brücke (Straße 32), Hochhäuser; hinter "wand" steht links kein Haus mehr für Milos Unfall
const ORTE = { start: [162, 118], kai: [163, 367], gal: [240, 428], galEnde: [500, 431], bruecke: [560, 452], hoch: [560, 536], wand: [560, 692], ende: [560, 850] };
const UHR = 16.75, UHR_STADT = 16.3;       // Uhrzeit im Intro: Abendsonne über dem Meer, heller zwischen den Hochhäusern
const SPUR = 2.25;                       // halber Abstand der beiden Autos nebeneinander

const auto = (car, paint, inst = {}, extra = {}) => ({ car, paint, inst, extra });
export const BENZ = auto('w201', 9, { engine: 1, suspension: 2, rims: 1, exhaust: 1, front: 1, wing: 1, lights: 1 });
const MILO = auto('s14', 8, { engine: 1, suspension: 2, rims: 3, exhaust: 1, front: 2, side: 1, wing: 2, lights: 3 }, { neon: 2 });
const KRAEHEN = [auto('mustang', 2, { engine: 2, suspension: 2, rims: 4, exhaust: 5, front: 2, hood: 4, lights: 3 }, { neon: 3 }), auto('r34', 2, { engine: 2, suspension: 2, rims: 3, exhaust: 1, front: 2, wing: 2, lights: 3 }, { neon: 3 })];

export class Intro {
  // c: { city, world, nav, races, traffic, fx, audio, funk, clock, camera, controls, Car, buildCarModel, computeStats, defaultState,
  //      player(), model(), touch(), carView(), setCar(state|null), enter(), warm(), smoke(), fertig() }
  constructor(c) {
    this.c = c; this.active = false; this.zeit = 1; this.warte = [];
    const mk = (id, html = '') => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
    this.black = mk('st-black');
    this.radio = mk('st-radio', '<div class="r-box"><div class="r-freq">101,1</div><div class="r-wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="r-knob"></div></div><div class="r-t">Tippen, um das Radio einzuschalten</div>');
    this.bars = mk('st-kino');
    this.tip = mk('st-tipp');
    this.count = mk('st-count');
    this.skip = mk('st-skip', 'Überspringen');
    this.skip.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.skip.classList.contains('frage')) { this.skip.classList.add('frage'); this.skip.textContent = 'Intro ganz überspringen? Nochmal tippen'; this.skipT = 4; return; }
      this.garage(true);
    });
    this.radio.addEventListener('click', () => { if (this.anschalten) { const f = this.anschalten; this.anschalten = null; f(); } });
    for (const e of [this.black, this.bars]) e.addEventListener('click', () => { if (this.reden) c.funk.next(); });
    window.addEventListener('keydown', (e) => { if (!this.active || (e.code !== 'Enter' && e.code !== 'Space')) return; if (this.anschalten) this.radio.click(); else if (this.reden) c.funk.next(); });
    this.zeige();
  }
  zeige(o = {}) {
    this.ui = { black: 0, radio: false, kino: false, skip: false, ...this.ui, ...o };
    this.black.style.opacity = this.ui.black; this.black.classList.toggle('an', this.ui.black > 0.5);
    this.radio.classList.toggle('an', this.ui.radio); this.bars.classList.toggle('an', this.ui.kino);
    this.skip.classList.toggle('an', this.ui.skip);
    document.body.classList.toggle('kino', this.ui.kino || this.ui.black > 0.5);
    document.body.classList.toggle('story', this.active);
  }
  // Ablauf-Helfer: alle Wartezeiten laufen über update(dt); beim Überspringen werden sie einfach verworfen
  wait(t) { return new Promise((ok) => this.warte.push({ t, ok })); }
  until(f) { return new Promise((ok) => this.warte.push({ f, ok })); }
  say(id, o) { return this.c.funk.say(id, o); }

  mkAuto(a) {
    const { computeStats, defaultState } = this.c, s = defaultState();
    Object.assign(s, { car: a.car, cars: [a.car], paint: a.paint, starterPending: false }, a.extra);
    for (const [k, i] of Object.entries(a.inst)) s.installed[k] = i;
    return { state: s, stats: computeStats(s) };
  }
  npc(a) {
    const { Car, buildCarModel, world, city } = this.c, { stats } = this.mkAuto(a);
    const car = new Car(stats, world), model = buildCarModel(stats, { glowLight: false });
    model.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    model.group.visible = false; city.add(model.group);
    return { car, model, s: 0, lat: 0, v: 0, yaw: 0, y: null, tot: false };
  }
  // Auto auf die Schiene setzen (Stellung, Räder, Modell)
  setz(o, dt) {
    const p = this.S.at(o.s, o.lat), c = o.car;
    c.x = p.x; c.z = p.z; o.y = o.y == null || Math.abs(o.y - p.y) > 1.5 ? p.y : lerp(o.y, p.y, Math.min(1, dt * 12)); c.y = o.y;
    c.heading = p.h + o.yaw; c.vx = o.v; c.vy = 0; c.w = 0; c.slope = 0; c.airborne = false;
    c.wheelRot += o.v * dt / c.wr;
    if (o.model) { o.model.group.visible = true; c.syncModel(o.model); }
  }

  async start() {
    const c = this.c, funk = c.funk;
    const lauf = this.lauf = (this.lauf || 0) + 1;   // übersprungen: Rest dieses Ablaufs verwerfen
    this.active = true; this.reden = false; this.zeit = 1; this.phase = 'aus';
    this.ui = {}; this.zeige({ black: 1, radio: true });
    if (!this.S) {
      const r = buildRoute(c.nav, WEG, c.world);
      this.S = new Schiene(r, c.races, c.world); this.route = r;
      this.M = {}; for (const [k, [x, z]] of Object.entries(ORTE)) this.M[k] = Math.round(this.S.find(x, z, 0, 1e9).s);
    }
    await new Promise((ok) => { this.anschalten = ok; });
    c.audio.start(); c.audio.beep(1250, 0.05, 0.08); funk.init(); funk.setRuhe(0.25);
    this.radio.classList.add('laeuft'); this.radio.querySelector('.r-t').textContent = 'Nachtfunk';
    const laden = funk.load(Object.keys(ZEILEN).filter((k) => /^(v|p|m|k)\d|^t_/.test(k)));
    this.tag = c.clock.minutes; this.altZeit = null;
    c.setCar(this.mkAuto(BENZ).state);
    c.enter(this.S.at(40, SPUR));
    c.traffic.setClear(this.route, true);
    this.ich = { car: c.player(), model: null, s: 40, lat: SPUR, v: 0, yaw: 0, y: null };
    this.milo = this.npc(MILO); this.kr = KRAEHEN.map((k) => this.npc(k));
    this.phase = 'schiene';
    this.auto = [this.ich]; this.setz(this.ich, 0); c.warm();
    await Promise.race([laden, this.wait(4)]);
    if (lauf !== this.lauf || !this.active) return;
    await this.wait(0.5);
    this.anfahrt();
  }

  // ---------------------------------------------------------------- Anfahrt: Kamerafahrten, Voss stellt sich vor
  async anfahrt() {
    this.fahre = (dt) => { this.ich.v = Math.min(9.2, this.ich.v + dt * 4); this.ich.s = Math.min(this.M.start - 14, this.ich.s + this.ich.v * dt); };
    this.ich.v = 8;
    const I = this.ich;
    const shots = [
      () => this.nah(I, 7, 2.6, 1.0, 0, 0.7, 44),              // schräg von vorn
      () => this.nah(I, -2.9, 1.75, 0.5, 5, 0.55, 58),         // tief am Hinterrad entlang
      () => this.drohne(I, 11, 7, 2.5, 0.16, 46),              // Drohne kreist
      () => this.fest(I, 26, 4.6, 0.9, 0.7, 34),               // vom Gehweg: Auto kommt und fährt vorbei
      () => this.nah(I, 0.4, 5.4, 1.1, 0.4, 0.7, 48),          // Seite
      () => this.drohne(I, 15, 5, 0.9, -0.1, 50),              // Einbiegen an den Strand, Meer im Hintergrund
    ].map((f) => { let g; return () => { g ||= f(); return typeof g === 'function' ? g() : f(); }; });
    let k = 0, T = 0; this.shot = shots[0];
    this.schnitt = (dt) => { T += dt; if (T > 3.4 && k < shots.length - 1) { T = 0; k++; this.shot = shots[k]; this.camNeu = true; } };
    this.zeige({ radio: false, kino: true, skip: true });
    await this.wait(0.1); this.zeige({ black: 0 });
    this.reden = true;
    for (const id of ['v01', 'p01', 'v02', 'p02', 'v03', 'p03']) await this.say(id);
    this.zeige({ black: 1 }); await this.wait(0.5);
    this.aufstellung();
  }

  // ---------------------------------------------------------------- Startlinie: Milo links neben dir, Krähen dahinter
  async aufstellung() {
    const { c, ich, milo, kr } = this;
    this.fahre = this.schnitt = null;
    Object.assign(ich, { s: this.M.start, lat: SPUR, v: 0, y: null }); Object.assign(milo, { s: this.M.start, lat: -SPUR, v: 0 });
    Object.assign(kr[0], { s: this.M.start - 8.5, lat: -SPUR, v: 0 }); Object.assign(kr[1], { s: this.M.start - 8.5, lat: SPUR, v: 0 });
    this.auto = [ich, milo, ...kr]; for (const o of this.auto) this.setz(o, 0);
    c.warm();
    const mitte = (s, lat, h, zs, zl, zh, fov) => { const a = this.S.at(this.M.start + s, lat), b = this.S.at(this.M.start + zs, zl); return { p: [a.x, a.y + h, a.z], l: [b.x, b.y + zh, b.z], fov }; };
    const T0 = this.uhr = { t: 0 };
    const bild = {
      beide: () => mitte(9 - T0.t * 0.12, 1.2 + T0.t * 0.15, 1.1, 0, 0, 0.7, 46),
      milo: () => mitte(3.4, 0.2, 1.25, 0, -SPUR, 0.8, 50),
      du: () => mitte(4.2, 5.6, 1.0, -0.5, 0.4, 0.7, 46),
      gang: () => mitte(-2.6, 0.1, 1.2, -8.5, 0, 0.8, 58),
    };
    const zeig = (n) => { this.shot = bild[n]; T0.t = 0; this.camNeu = true; };
    zeig('beide'); await this.wait(0.3); this.zeige({ black: 0 });
    await this.say('m01'); zeig('milo'); await this.say('p04'); await this.say('m02');
    zeig('gang'); await this.say('p05'); await this.say('m03');
    zeig('du'); await this.say('v04');
    this.rennen();
  }

  // ---------------------------------------------------------------- Tutorial-Rennen: man fährt selbst
  async rennen() {
    const { c, ich, milo, kr } = this, P = c.player();
    this.reden = false; this.phase = 'halt';
    P.reset(P.x, P.z, this.S.at(this.M.start, SPUR).h, P.y);
    c.funk.setRuhe(0.8);
    const bilder = { 3: () => this.nah(ich, 0.2, 1.9, 0.45, 3.2, 0.5, 52, milo), 2: () => this.nah(milo, 5.6, -1.6, 0.7, 0, 0.7, 40), 1: this.drohne(ich, 10, 5.5, 3.14, 0, 52) };
    for (const n of [3, 2, 1]) { this.shot = bilder[n]; this.camNeu = true; if (n === 1) this.zeige({ kino: false }); this.zahl(n); c.audio.beep(700, 0.08, 0.1); await this.wait(0.9); }
    this.shot = null; this.zahl('LOS!'); c.audio.beep(1400, 0.25, 0.12);
    this.phase = 'frei'; this.ab = 0; this.ziel = { milo: 13, kr: [-13, -19] }; this.raus = 0;
    ich.s = this.M.start;
    this.wait(1).then(() => this.zahl(''));
    const M = this.M;
    const sek = (f, n) => { let t = 0; return () => { if (f()) t += this.dt; return t >= n; }; };
    let li = false, re = false; const view0 = {};
    const I = c.controls;
    const lernen = async () => {
      await this.schritt('t_gas', 'gas', sek(() => I.throttle > 0.4 && P.speed > 7, 1.2), 25);
      await this.schritt('t_lenk', 'lenk', () => { if (I.steer > 0.2) re = true; if (I.steer < -0.2) li = true; return li && re; }, 9);
      await this.say('t_gut2');
      // Bremsen vor der Ecke am Kai, Drift durch die beiden Ecken in die Galerie
      await this.bis(M.kai - 75);
      await this.schritt('t_brems', 'brems', sek(() => I.brake > 0.1 || I.handbrake, 0.35), 7);
      this.ziel.kr = [-40, -47];
      await this.bis(M.kai + 6);
      await this.schritt('t_drift', 'drift', sek(() => P.driftMode || (I.handbrake && P.speed > 5), 0.12), 8);
      // Galerie: kurze Zeitlupe vom Fluss aus durch die Säulen, dann Kamera-Knopf
      await this.bis(M.gal + 105);   // ab hier ist die Galerie zum Fluss offen
      this.say('m04');
      await this.kinoFahrt(this.fest(ich, 20, 13, 1.7, 0.8, 44, true), 2.6, 0.5);
      view0.v = c.carView();
      await this.schritt('t_kamera', 'kamera', () => c.carView() !== view0.v, 6);
      if (ich.s < M.galEnde - 130) await this.say('t_frei');
      this.ziel.milo = 15; this.ziel.kr = [-16, -24];
      await this.bis(M.galEnde - 75);
      await this.say('v05'); await this.bis(M.bruecke + 10);
    };
    // Wer sehr schnell ist, hört nicht alles: der Unfall beginnt spätestens auf der Brücke
    await Promise.race([lernen(), this.bis(M.bruecke + 35)]);
    this.warte.length = 0; document.querySelectorAll('.st-puls').forEach((e) => e.classList.remove('st-puls'));
    c.funk.clear();
    this.unfall();
  }
  bis(s) { return this.until(() => this.ich.s >= s); }
  // kurze Kamerafahrt mitten im Rennen: Auto fährt so lange von allein auf der Schiene weiter
  async kinoFahrt(shot, sek, zeit) {
    const { c, ich, milo, kr } = this;
    this.aufSchiene(); ich.v = Math.max(ich.v, 15);
    this.fahre = (dt) => {
      ich.s += ich.v * dt; ich.lat += clamp(1.8 - ich.lat, -2 * dt, 2 * dt); ich.yaw += clamp(-ich.yaw, -2 * dt, 2 * dt);
      milo.v += clamp(ich.v + (ich.s + 9 - milo.s) - milo.v, -12 * dt, 12 * dt); milo.s += milo.v * dt;
      for (const [i, o] of kr.entries()) { o.v = ich.v; o.s = Math.min(o.s + o.v * dt, ich.s - 12 - i * 8); }
    };
    this.zeige({ kino: true }); this.shot = shot; this.camNeu = true; this.zeit = zeit;
    await this.wait(sek);
    const P = c.player();
    P.reset(P.x, P.z, this.S.at(ich.s).h + ich.yaw, P.y); P.vx = ich.v;
    this.fahre = null; this.shot = null; this.zeit = 1; this.phase = 'frei'; this.zeige({ kino: false }); c.camNeu();
  }
  // Übergang vom selbst Fahren auf die Schiene, ohne Sprung
  aufSchiene() {
    const { S, ich, milo, kr } = this, P = this.c.player(), f = S.find(P.x, P.z, ich.s), h0 = S.at(f.s).h;
    Object.assign(ich, { s: f.s, lat: f.lat, yaw: Math.atan2(Math.sin(P.heading - h0), Math.cos(P.heading - h0)), y: P.y, v: P.vx });
    this.phase = 'schiene'; this.auto = [ich, milo, ...kr];
  }
  zahl(t) { this.count.textContent = t; this.count.classList.toggle('an', t !== ''); }
  // ein Lernschritt: Voss sagt es, Tafel zeigt die Taste, fertig sobald man es macht (oder nach max Sekunden)
  async schritt(id, art, fertig, max) {
    const t = this.c.touch();
    const TXT = {
      gas: ['GAS', t ? 'Grünes Pedal links halten. Weiter oben = mehr Gas' : 'W oder Pfeil hoch halten'],
      lenk: ['LENKEN', t ? 'Lenkrad rechts mit dem Daumen drehen' : 'A und D oder Pfeil links und rechts'],
      brems: ['BREMSE', t ? 'Rotes Pedal antippen. Im Stand fährt es rückwärts' : 'S oder Pfeil runter. Im Stand fährt es rückwärts'],
      kamera: ['KAMERA', t ? 'Kamera-Knopf oben links antippen' : 'Taste V oder den Knopf oben links'],
      drift: ['DRIFT', t ? 'Ganz oben auf die Bremse tippen (Warnstreifen) und einlenken' : 'Leertaste antippen und einlenken'],
    }[art];
    const EL = { gas: 'btn-gas', lenk: 'wheel-zone', brems: 'btn-brake', kamera: 'b-cam', drift: 'btn-brake' }[art];
    const spr = this.say(id);
    this.tip.innerHTML = `<b>${TXT[0]}</b><span>${TXT[1]}</span>`; this.tip.className = 'an';
    const el = document.getElementById(EL); el?.classList.add('st-puls');
    let T = 0;
    await this.until(() => { T += this.dt; return fertig() || T > max; });
    el?.classList.remove('st-puls'); this.tip.classList.add('ok');
    this.c.audio.beep(1180, 0.08, 0.08);
    this.wait(0.7).then(() => { if (this.tip.classList.contains('ok')) this.tip.className = ''; });
    await spr;
  }
  // Gummiband: Milo bleibt vor, die Krähen bleiben hinter dem Spieler
  band(dt) {
    const { ich, milo, kr } = this, P = this.c.player();
    const f = this.S.find(P.x, P.z, ich.s); ich.s = f.s; ich.lat = f.lat; ich.v = P.speed;
    this.ab += dt;
    const folge = (o, gap, lat) => {
      const z = ich.s + gap, v = clamp(P.vx + (z - o.s) * 0.7, 0, 52);
      o.v += clamp(v - o.v, -16 * dt, (this.ab < 4 ? 6.5 : 11) * dt); o.s += o.v * dt;
      o.lat += clamp(lat - o.lat, -2.2 * dt, 2.2 * dt);
      const nah = Math.abs(o.lat - ich.lat) < 2.05;   // nie ineinander
      if (nah && gap > 0 && o.s < ich.s + 5.2 && this.ab > 1.5) { o.s = ich.s + 5.2; o.v = Math.max(o.v, P.vx); }
      if (gap < 0 && o.s > ich.s - 5.4) { o.s = ich.s - 5.4; o.v = Math.min(o.v, Math.max(0, P.vx)); }
      this.setz(o, dt);
    };
    folge(milo, this.ziel.milo, -1.6); kr.forEach((o, i) => folge(o, this.ziel.kr[i], i ? 1.6 : -1.6));
    // von der Strecke abgekommen (Strand, Wasser, Seitenstraße): zurück auf die Straße
    this.raus = Math.abs(f.lat) > 9 || f.d > 14 ? this.raus + dt : 0;
    // Gas, aber es geht nicht vorwärts (hängt an einer Wand)
    this.fest0 = this.ab > 4 && P.speed < 2 && this.c.controls.throttle > 0.3 ? (this.fest0 || 0) + dt : 0;
    if (this.raus > 2 || this.fest0 > 2.5 || P.inWater) { const p = this.S.at(ich.s, SPUR); P.reset(p.x, p.z, p.h, p.y + 0.2); P.vx = 8; P.inWater = false; this.raus = this.fest0 = 0; this.c.camNeu(); }
  }

  // ---------------------------------------------------------------- Unfall: Krähe rammt Milo in die Wand, dann dich
  async unfall() {
    const { c, S, ich, milo, kr } = this, P = c.player();
    // Wand mit genug Anlauf für die beiden Sätze davor (~6 s) und genug Straße danach
    const v0 = clamp(P.vx, 20, 26);
    const W = S.wand(ich.s + v0 * 6.2 + 26, this.M.wand) || { s: ich.s + v0 * 6.2 + 26, lat: -9 };
    this.W = W; this.weg = [S.at(W.s - 6, W.lat)];
    this.aufSchiene();
    this.zeige({ kino: true }); this.tip.className = ''; c.funk.setRuhe(0.3);
    const A = { t: 0, ram: false }; this.akt = A;
    const v = clamp((W.s - 20 - (ich.s + 17)) / 6.2, 17, 34);   // Milo ist nach ~6,2 s an der Rammstelle
    const zu = (o, k, z, r) => { o[k] += clamp(z - o[k], -r, r); };
    // Phase 1: Milo 17 m vor dir links, Krähe 1 zieht rechts neben ihn, Krähe 2 bleibt hinter dir
    this.fahre = (dt) => {
      A.t += dt;
      ich.v += clamp(v - ich.v, -9 * dt, 9 * dt); ich.s += ich.v * dt;
      zu(ich, 'yaw', 0, dt * 0.8); zu(ich, 'lat', 1.9, dt * 2);
      const m = clamp(v + (ich.s + 17 - milo.s) * 1.2, 5, 44); milo.v += clamp(m - milo.v, -14 * dt, 14 * dt); milo.s += milo.v * dt; zu(milo, 'lat', -2.1, dt * 1.6);
      // Krähe 1 überholt dich ganz links, setzt sich dann rechts neben Milo
      const k = kr[0], vorbei = k.s > ich.s + 7, z = milo.s - 0.6;
      const kv = clamp(milo.v + (z - k.s) * 1.3, 5, 48); k.v += clamp(kv - k.v, -20 * dt, 24 * dt); k.s += k.v * dt;
      zu(k, 'lat', vorbei ? 0.5 + Math.sin(A.t * 5) * 0.12 : -2.2, dt * 3.2);
      const q = kr[1]; q.v += clamp(ich.v + (ich.s - 15 - q.s) - q.v, -14 * dt, 14 * dt); q.s += q.v * dt; zu(q, 'lat', 1.4, dt * 2);
    };
    const bild = (f, z) => { this.shot = f; this.camNeu = true; if (z) this.zeit = z; };
    // Brücke: Kamera steht am Geländer, alle vier rasen vorbei
    bild(this.fest(milo, 34, 4.4, 0.8, 0.8, 42));
    await this.say('m05');
    bild(() => this.nah(milo, 5.2, 5.6, 1.5, -1.5, 0.7, 52, kr[0]));
    this.say('k01');
    await this.until(() => milo.s >= W.s - 52 || A.t > 7);
    bild(this.drohne(milo, 9, 15, 2.9, 0.12, 50));   // von oben: Krähe direkt neben Milo
    await this.until(() => milo.s >= W.s - 21 || A.t > 9);
    // Rammstoß: Zeitlupe nah von vorn auf beide Autos, Milo wird quer über den Gehweg in die Hauswand gedrückt
    const s0 = milo.s, l0 = milo.lat, lE = W.lat + 1.55, vM = Math.max(18, milo.v); this.wrack = null;
    bild(() => this.nah(milo, 6.4, 1.5, 0.9, 0, 0.7, 42, kr[0]), 0.16); c.audio.burst(0.35, 260, 0.55); c.audio.burst(1.2, 70, 0.5); this.say('m06');
    const fk = (o1, o2) => { const a = o1.car, b = o2.car; for (let i = 0; i < 2; i++) c.fx.spark((a.x + b.x) / 2, a.y + 0.6, (a.z + b.z) / 2, true); }; fk(milo, kr[0]);
    let u = 0;
    this.fahre = (dt) => {
      A.t += dt; ich.v += clamp(11 - ich.v, -7 * dt, 7 * dt); ich.s += ich.v * dt; zu(ich, 'lat', 2.3, dt * 2);
      const k = kr[0]; k.s += k.v * dt; k.v = Math.min(36, k.v + 6 * dt); zu(k, 'lat', u < 0.45 ? -1.4 : 0.8, dt * 5);
      k.yaw = u < 0.35 ? 0.16 : lerp(k.yaw, 0, Math.min(1, dt * 5));
      const q = kr[1]; q.v = clamp(ich.v + (ich.s - 15 - q.s), 0, 30); q.s += q.v * dt;
      if (this.wrack) return;
      u += dt * vM / (W.s - s0); const e = Math.min(1, u);
      milo.s = lerp(s0, W.s, e); milo.lat = lerp(l0, lE, e * e); milo.v = vM * (1 - e * 0.3); milo.yaw = weich(e * 1.4) * 0.95 + Math.sin(e * 9) * 0.06;
      if (Math.random() < 0.4) c.smoke(milo.car.x, milo.car.y + 0.3, milo.car.z);
      if (u < 0.25 && Math.random() < 0.5) fk(milo, k);
      if (e >= 1) { this.wrack = true; milo.v = 0; this.setz(milo, 0); this.knall(milo); }
    };
    await this.wait(1.3);
    bild(() => this.hinter(ich, milo, 8.5, 3.2, 0.45), 0.5);         // von hinten: Milo schleudert vor dir weg
    await this.until(() => u > 0.55);
    // Kamera an der Hauswand: Milo kommt direkt auf sie zu, Einschlag und Explosion fast eingefroren
    const wort = (s, lat, h) => { const p = S.at(s, lat); return [p.x, p.y + h, p.z]; };
    const auf = (p, o, vh, fov, frei) => () => ({ p, l: [o.car.x, o.car.y + vh, o.car.z], fov, frei });
    bild(auf(wort(W.s + 11, W.lat + 3, 1.1), milo, 1.0, 46), 0.25);
    await this.until(() => this.wrack);
    this.zeit = 0.1; await this.wait(0.5); this.zeit = 0.24; await this.wait(1.4);
    // zweite Explosion von oben, dritte aus deiner Sicht
    c.fx.blast(milo.car.x, milo.car.y + 0.5, milo.car.z, 0.5, 0.15); c.fx.flashT = 0.45; c.audio.burst(1.4, 70, 0.9); this.ruck = 1.2;
    bild(auf(wort(W.s - 9, 5.5, 11), milo, 1.5, 50, true), 0.16); await this.wait(1.7);
    c.fx.blast(milo.car.x, milo.car.y + 0.5, milo.car.z, 0.45, 0.15); c.fx.flashT = 0.45; c.audio.burst(1.0, 120, 0.7); this.ruck = 0.8;
    bild(() => this.hinter(ich, milo, 7.5, 2.6, 0.9), 0.3); await this.wait(1.6);
    // du fährst am brennenden Wrack vorbei
    c.funk.setRuhe(0.05);
    this.fahre = (dt) => {
      A.t += dt; ich.v += clamp(15 - ich.v, -6 * dt, 6 * dt); ich.s += ich.v * dt; zu(ich, 'lat', 2.3, dt * 2);
      const k = kr[0]; k.v = 32; k.s += k.v * dt; if (k.s > ich.s + 140) k.model.group.visible = false; k.yaw = 0;
      const q = kr[1]; q.v = clamp(ich.v + (ich.s - 13 - q.s) * 1, 0, 30); q.s += q.v * dt; zu(q, 'lat', 2.0, dt * 2);
    };
    // von der rechten Seite, das Feuer hinter dir im Bild, leichte Zeitlupe
    bild(() => this.nah(ich, 1.5, 5.2, 1.2, -0.5, 0.9, 54), 0.55);
    await this.say('p07');
    // Krähe 2 rammt dich
    bild(() => this.nah(kr[1], -5.5, -3.4, 2.3, 9, 0.8, 58, ich), 1);
    const q = kr[1];
    this.fahre = (dt) => {
      ich.v += clamp(17 - ich.v, -6 * dt, 6 * dt); ich.s += ich.v * dt;
      q.v = Math.min(q.v + 9 * dt, 17 + (ich.s - 4.9 - q.s) * 1.1 + 2); q.s += q.v * dt; zu(q, 'lat', 2.6, dt * 2);
    };
    await this.say('k02', { nach: 0 });
    await this.until(() => q.s >= ich.s - 5.0);
    // Aufprall am Heck: nah und fast eingefroren
    bild(() => this.nah(ich, -2.6, 4.6, 0.8, -2.6, 0.6, 44), 0.14); c.audio.burst(0.5, 180, 0.8); c.audio.burst(1.2, 70, 0.5); this.ruck = 1; fk(ich, q); fk(ich, q);
    let w = 0;
    const Z = S.wand(ich.s + 17, this.M.ende) || { s: ich.s + 22, lat: -10 }, a0 = ich.s, b0 = ich.lat, bE = Z.lat + 1.55; this.weg.push(S.at(Z.s - 6, Z.lat));
    this.fahre = (dt) => {
      w = Math.min(1, w + dt * 19 / (Z.s - a0)); ich.v = 19 * (1 - w * 0.3); ich.s = lerp(a0, Z.s, w); ich.lat = lerp(b0, bE, w * w); ich.yaw = weich(w * 1.4) * 1.0 + Math.sin(w * 9) * 0.07;
      if (Math.random() < 0.35) c.smoke(ich.car.x, ich.car.y + 0.3, ich.car.z);
      q.v = Math.min(34, q.v + 8 * dt); q.s += q.v * dt; zu(q, 'lat', 2.4, dt * 6);
    };
    await this.wait(1.1);
    bild(this.drohne(ich, 9.5, 4.5, 2.6, 0.35, 56), 0.5);
    await this.until(() => w > 0.55);
    bild(auf(wort(Z.s + 9.5, Z.lat + 3, 0.9), ich, 0.9, 46), 0.25);
    await this.until(() => w >= 1);
    this.fahre = null; ich.v = 0;
    for (let i = 0; i < 4; i++) c.fx.spark(ich.car.x + Math.sin(ich.car.heading) * 2, ich.car.y + 0.7, ich.car.z + Math.cos(ich.car.heading) * 2, true);
    c.audio.burst(0.7, 110, 1); c.audio.burst(0.3, 900, 0.5); this.ruck = 1.5; this.zeit = 0.1;
    await this.wait(0.8);
    // letzter Blick aus dem Wrack zurück auf Milos brennendes Auto, schief
    const m = milo.car; this.nachbild = () => { const p = S.at(ich.s - 3.5, ich.lat + 3.6); return { p: [p.x, p.y + 0.9, p.z], l: [m.x, m.y + 1.6, m.z], fov: 30, roll: 0.22 }; };
    this.ohnmacht();
  }
  knall(o) {
    const { fx, audio } = this.c, k = o.car;
    fx.blast(k.x, k.y, k.z, 0.8, 0.12); fx.flashT = 0.6;   // wenig Rauch, gedämpfter Blitz: in der Zeitlupe soll man das Feuer sehen
    setBurnt(o.model, true); o.tot = true;
    audio.burst(1.2, 90, 1.0); audio.burst(0.5, 380, 0.7); audio.burst(1.8, 55, 0.9); this.ruck = 2;
  }

  // ---------------------------------------------------------------- Ohnmacht: hell, dunkel, hell, schwarz; dann Voss
  async ohnmacht() {
    const { c } = this, B = this.black;
    this.zeit = 0.25; c.funk.setRuhe(0);
    B.classList.add('weiss'); this.zeige({ black: 1 }); await this.wait(0.12);
    B.classList.remove('weiss'); this.shot = this.nachbild; this.camNeu = true;
    // Augen fallen zu: jedes Mal dunkler, dazwischen nochmal kurz hell
    for (const [z, t] of [[0.25, 0.5], [0.8, 0.45], [0.35, 0.5], [0.92, 0.5], [0.6, 0.4], [1, 0.9]]) { this.black.style.transitionDuration = t + 's'; this.zeige({ black: z }); await this.wait(t); }
    this.black.style.transitionDuration = '';
    this.zeit = 1; this.phase = 'dunkel'; this.shot = null; this.aufraeumen();
    this.zeige({ kino: false }); B.classList.add('flacker'); this.herz = 0;
    await this.wait(3);
    this.reden = true;
    for (const id of ['v07', 'p08', 'v08', 'p09', 'v09', 'p10', 'v10']) await this.say(id, { nach: 0.5 });
    this.reden = false; this.herz = null;
    B.classList.remove('flacker');
    this.garage(false);
  }
  aufraeumen() {
    const { c } = this;
    for (const o of [this.milo, ...(this.kr || [])]) if (o) { if (o.tot) setBurnt(o.model, false); c.city.remove(o.model.group); }
    this.weg = null; this.milo = null; this.kr = null; this.auto = []; this.fahre = this.schnitt = null;
    c.traffic.setClear(null);
    c.fx.burning.length = 0;
  }
  // Ende (oder übersprungen): Spieluhr auf den nächsten Morgen, Garage mit den zwei Autos von Voss
  garage(sprung) {
    const { c } = this;
    c.funk.clear(); this.warte.length = 0; this.reden = false; this.herz = null; this.anschalten = null;
    this.aufraeumen();
    this.phase = 'aus'; this.shot = null; this.zeit = 1; this.active = false;
    this.black.className = ''; this.tip.className = ''; this.zahl(''); document.querySelectorAll('.st-puls').forEach((e) => e.classList.remove('st-puls'));
    this.skip.classList.remove('frage'); this.skip.textContent = 'Überspringen';
    c.funk.setRuhe(1); c.clock.skipToHour(8);
    c.setCar(null);
    c.fertig(sprung);
    this.zeige({ black: 0, kino: false, skip: false, radio: false });
  }

  // ---------------------------------------------------------------- Kamera
  // Kamera relativ zum Auto: vor/seit/hoch (m), Blickpunkt vs voraus und hoch vh; mit = zweites Auto, das auch ins Bild soll
  nah(o, vor, seit, hoch, vs, vh, fov, mit = null) {
    const h = this.S.at(o.s).h, k = o.car, s = Math.sin(h), c = Math.cos(h);
    let lx = k.x + s * vs, lz = k.z + c * vs; if (mit) { lx = (lx + mit.car.x) / 2; lz = (lz + mit.car.z) / 2; }
    return { p: [k.x + s * vor - c * seit, k.y + hoch, k.z + c * vor + s * seit], l: [lx, k.y + vh, lz], fov };
  }
  // hinter dir, Blick auf das andere Auto vor dir (dein Auto unten im Bild)
  hinter(o, ziel, d, hoch, w = 0.55) {
    const h = this.S.at(o.s).h, k = o.car, z = ziel.car;
    return { p: [k.x - Math.sin(h) * d - Math.cos(h) * 1.1, k.y + hoch, k.z - Math.cos(h) * d + Math.sin(h) * 1.1], l: [lerp(k.x, z.x, 1 - w * 0.3), k.y + 1, lerp(k.z, z.z, 1 - w * 0.3)], fov: 56 };
  }
  // feste Kamera am Straßenrand (steht vor Meter vor dem Auto, lat neben der Mitte) schaut dem Auto nach
  fest(o, vor, lat, hoch, vh, fov, frei = false) {
    let p = null;
    return () => { p ||= (() => { const y = this.S.at(o.s + vor).y, q = this.S.at(o.s + vor, lat); return [q.x, y + hoch, q.z]; })(); return { p, l: [o.car.x, o.car.y + vh, o.car.z], fov, frei }; };
  }
  // Drohne: kreist ums Auto (a0 = Winkel zur Fahrtrichtung, 0 = vorn, da = Drehung je Sekunde)
  drohne(o, rad, hoch, a0, da, fov) {
    let t0 = null;
    return () => { t0 ??= this.kt; const a = this.S.at(o.s).h + a0 + da * (this.kt - t0), k = o.car; return { p: [k.x + Math.sin(a) * rad, k.y + hoch, k.z + Math.cos(a) * rad], l: [k.x, k.y + 0.7, k.z], fov }; };
  }
  // Fußgänger ausblenden, die direkt vor der Kamera oder da stehen, wo gleich ein Auto in die Wand fährt
  leute(peds) {
    if (!this.active) return;
    const cam = this.c.camera.position, weg = this.weg || [];
    for (const { g, e } of peds) g.visible = !!e && !(this.shot && Math.hypot(g.position.x - cam.x, g.position.z - cam.z) < 7) && !weg.some((w) => Math.hypot(g.position.x - w.x, g.position.z - w.z) < 24);
  }
  kamera(dt) {
    if (!this.shot) return false;
    this.kt = (this.kt || 0) + dt / (this.zeit || 1);
    const cam = this.c.camera, S = this.shot(), w = this.c.world, [x, , z] = S.p;
    let y = S.p[1]; const top = w.topAt(x, z, y); if (top + 0.5 > y) y = top + 0.5;
    // steht etwas zwischen Auto und Kamera (Pfosten, Hausecke): Kamera davor holen
    let f0 = 1; if (!S.frei) for (let k = 3; k <= 24; k++) { const q = k / 24, qx = lerp(S.l[0], x, q), qz = lerp(S.l[2], z, q), qy = lerp(S.l[1] + 0.3, y, q); if (w.topAt(qx, qz, qy) > qy) { f0 = Math.max(0.45, (k - 1.5) / 24); break; } }
    const K = this.kam ||= { p: new THREE.Vector3(), l: new THREE.Vector3() };
    const L = new THREE.Vector3(...S.l), P = new THREE.Vector3(x, y, z).sub(L).multiplyScalar(f0).add(L);
    if (this.camNeu) { K.p.copy(P); K.l.copy(L); this.camNeu = false; }
    else { const f = 1 - Math.exp(-dt / (this.zeit || 1) * 14); K.p.lerp(P, f); K.l.lerp(L, f); }
    cam.position.copy(K.p);
    if (this.ruck > 0) { this.ruck = Math.max(0, this.ruck - dt * 2); cam.position.x += (Math.random() - 0.5) * this.ruck * 0.3; cam.position.y += (Math.random() - 0.5) * this.ruck * 0.3; }
    cam.lookAt(K.l); if (S.roll) cam.rotateZ(S.roll);
    if (Math.abs(cam.fov - S.fov) > 0.05) { cam.fov = S.fov; cam.updateProjectionMatrix(); }
    return true;
  }

  // ---------------------------------------------------------------- Bildtakt
  // Eingabe: Auf der Schiene und im Countdown lenkt niemand
  get lenkt() { return this.active && this.phase !== 'frei'; }
  // Tempo im Tutorial abgeregelt (~100 km/h), damit das Drehbuch mitkommt
  gas(inp) { if (this.active && this.phase === 'frei' && this.c.player().vx > 28) inp.throttle = Math.min(inp.throttle, 0.12); return inp; }
  // Bewegung (Spielzeit, auch Zeitlupe); true = Spielerauto wird hier bewegt, die Fahrphysik setzt aus
  bewege(dt) {
    if (!this.active) return false;
    if (this.phase === 'frei') { this.band(dt); return false; }
    if (this.phase === 'schiene') {
      if (this.uhr) this.uhr.t += dt;
      this.fahre?.(dt); this.schnitt?.(dt);
      for (const o of this.auto) if (!o.tot) this.setz(o, dt);
      const P = this.c.player(), v = Math.abs(this.ich.v);
      P.gear = v < 9 ? 1 : v < 17 ? 2 : 3; P.rpm = 1000 + v * [0, 190, 150, 118][P.gear]; P.throttle = v > 1 ? 0.45 : 0; P.steerAngle = 0; P.impact = 0; P.driftMode = P.drifting = P.wheelspin = false;
      return true;
    }
    return this.phase !== 'halt';
  }
  // Am Strand tiefe Abendsonne; während der Galerie wird es etwas früher, sonst liegt die Häuserschlucht im Dunkeln
  uhrzeit() { const M = this.M; return M && this.ich ? lerp(UHR, UHR_STADT, weich((this.ich.s - M.gal) / (M.galEnde - M.gal))) : UHR; }
  // echte Zeit: Ablauf, Uhr, Herzschlag
  update(dt) {
    if (!this.active) return;
    this.dt = dt;
    const M = this.c.clock, tag = Math.floor(M.minutes / 1440) * 1440;
    if (this.phase !== 'aus') M.minutes = tag + this.uhrzeit() * 60;
    if (this.skipT > 0 && (this.skipT -= dt) <= 0) { this.skip.classList.remove('frage'); this.skip.textContent = 'Überspringen'; }
    if (this.herz != null) { const a = this.herz; this.herz += dt; const p = 1.15; for (const o of [0, 0.28]) if (Math.floor((a - o) / p) !== Math.floor((this.herz - o) / p)) this.c.audio.beep(o ? 46 : 54, 0.13, o ? 0.22 : 0.32, 'sine'); }
    for (const w of [...this.warte]) {
      const fertig = w.f ? w.f() : (w.t -= dt) <= 0;
      if (fertig) { const i = this.warte.indexOf(w); if (i >= 0) this.warte.splice(i, 1); w.ok(); }
    }
  }
}
