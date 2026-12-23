// Lieferungen für Voss (Julius, 2026-12-23): „Eine Hand wäscht die andere.“ Nach ein paar Tagen, Rennen und Umbauten ruft
// Voss an und will auch etwas haben, danach alle 2–3 Tage. Ablauf: Anruf beim Fahren → Punkt auf der Karte (Lagerhalle
// oder Einfamilienhaus) → Szene: jemand kommt raus, gibt dir ein Paket (Kofferraum) oder ein Auto → auf Zeit zum Ziel →
// Szene: Übergabe, Geld (mehr als für ein Rennen). Unterwegs wird man nervös; Streifen werden misstrauisch, wenn man in
// ihrer Nähe über 150 km/h fährt oder irgendwo reinkracht: erst folgt eine langsam, bei zu viel Mist jagen sie einen,
// und abliefern geht erst wieder, wenn sie abgeschüttelt sind. Kamera, Balken und Schwarzblende kommen aus intro.js.
import * as THREE from 'three';
import { VoxGrid, geometriesToGroup } from '../voxel.js';
import { pathAt } from '../geo.js';

const TAG = 1440, SCHNELL = 150, SEHWEITE = 75;     // Spielminuten je Tag, km/h, m
const wahl = (a) => a[Math.floor(Math.random() * a.length)];
const mische = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const LEUTE = [{ shirt: 0x2a2c30, pants: 0x1d1f22, hair: 0x111111, cap: 0x3a2a22 }, { shirt: 0x5a4632, pants: 0x2b2f36, hair: 0x7a4b2a, beard: 0x5a3a22 },
  { shirt: 0x3b4a3a, pants: 0x34383f, hair: 0xb0b0b0, skin: 0xc68642 }, { shirt: 0x6b2f2f, pants: 0x22252b, hair: 0x2a1d14, skin: 0x8d5524, cap: 0x1d1f22 }];
// Autos, die überführt werden: [Auto, Lack, Teile]
const WAGEN = [['r34', 5, { rims: 3, suspension: 2, exhaust: 1 }], ['p964', 3, { rims: 2, suspension: 1 }], ['nsx', 4, { rims: 4, suspension: 1 }], ['supra', 1, { rims: 3, exhaust: 1, wing: 2 }], ['e24', 2, { rims: 2, suspension: 2 }]];
const NERVOES = ['p_nerv1', 'p_nerv2', 'l_ruhig1', 'p_nerv3', 'p_nerv4', 'l_ruhig2'];

// Paket: Karton mit Klebeband und Aufkleber, 24 Voxel/m, 42 × 29 × 33 cm
function bauPaket() {
  const g = new VoxGrid(10, 7, 8), pal = [null, { color: 0xa9793f, jitter: 0.06 }, { color: 0xd8c08a, jitter: 0.03 }, { color: 0xeeeae0, jitter: 0.02 }, { color: 0x22252a, jitter: 0 }, { color: 0xc0392b, jitter: 0 }];
  g.box(0, 0, 0, 9, 6, 7, 1); g.box(4, 6, 0, 5, 6, 7, 2);
  for (const z of [0, 7]) g.box(4, 3, z, 5, 6, z, 2);
  for (const [z, s] of [[7, 1], [0, -1]]) { const x = s > 0 ? 6 : 1; g.box(x, 1, z, x + 2, 2, z, 3); g.set(x, 1, z, 4); g.set(x + 1, 1, z, 4); g.set(x + 2, 2, z, 5); }
  return geometriesToGroup(g.mesh(pal, 1 / 24, [-5 / 24, 0, -4 / 24]));
}

export class Lieferung {
  // c: siehe initStory() in main.js
  constructor(c) {
    this.c = c; this.phase = 'aus'; this.warte = []; this.offen = []; this.leute = []; this.ruheT = 25; this.verdacht = 0; this.lauf = 0;
    const mk = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
    this.auge = mk('verdacht', '<b>VERDACHT</b><i><u></u></i>'); this.balken = this.auge.querySelector('u');
    this.skip = mk('lf-skip', 'Überspringen');
    this.skip.addEventListener('click', (e) => { e.stopPropagation(); this.eilig(); });
    const weiter = () => { if (this.szene) c.funk.next(); };
    c.regie.bars.addEventListener('click', weiter);
    window.addEventListener('keydown', (e) => { if (this.szene && (e.code === 'Enter' || e.code === 'Space')) weiter(); });
  }
  get S() { return (this.c.state.story.lief ||= { n: 0, naechste: 0, angerufen: false }); }
  get aktiv() { return this.phase !== 'aus'; }
  get faehrt() { return this.phase === 'fahrt'; }            // Ware an Bord, Uhr läuft
  get szene() { return this.phase === 'holen' || this.phase === 'geben'; }
  get ziel() { return this.marker; }

  // ---------------------------------------------------------------- Ablauf-Helfer (laufen über update)
  wait(t) { return this.eil ? Promise.resolve() : new Promise((ok) => this.warte.push({ t, ok })); }
  until(f) { return new Promise((ok) => this.warte.push({ f, ok })); }
  say(id, o) { if (this.eil) return Promise.resolve(); return new Promise((ok) => { this.offen.push(ok); this.c.funk.say(id, o).then(ok); }); }
  eilig() { if (!this.szene || this.eil) return; this.eil = true; this.c.regie.zeige({ black: 1 }); this.c.funk.clear(); for (const ok of this.offen.splice(0)) ok(); }

  // ---------------------------------------------------------------- Wann ruft Voss an?
  faellig() {
    const { state, clock } = this.c, S = this.S, st = state.story;
    if (S.n > 0) return clock.minutes >= S.naechste;
    const tage = (clock.minutes - (st.start ?? clock.minutes)) / TAG, r = st.rennen || 0, tuning = Object.values(state.installed).some((v) => v > 0);
    if (clock.minutes < S.naechste) return false;
    return (tage >= 2 && r >= 3 && tuning) || (tage >= 4 && r >= 1);
  }
  async anruf(art = null) {
    if (this.aktiv) return;
    const { c } = this, S = this.S, L = ++this.lauf;
    this.art = art || (S.n === 0 ? 'paket' : S.n % 2 ? 'auto' : 'paket');
    const A = this.waehle(c.player(), 180, 650), B = A && this.waehle(A.p1, 420, 1000, A);
    if (!B) { this.ruheT = 20; return; }                       // hier passt gerade nichts: gleich nochmal
    this.phase = 'anruf'; this.A = A; this.B = B; this.lohn = this.berechne(B.weg);
    if (this.art === 'auto') this.wagen = this.mkWagen();
    const info = `▸ ${A.name} · ${c.fmt(this.lohn)}`;
    const punkt = () => { if (this.phase === 'anruf') { c.wegpunktWeg(); this.setz(A.p1); this.phase = 'hin'; if (this.wagen) this.parke(this.wagen, A.p2); } };
    if (S.n === 0 && !S.angerufen) {
      for (const id of ['l01', 'l02', 'l03', 'l04', 'l05', 'l06']) { await c.funk.say(id); if (L !== this.lauf) return; }
      punkt(); S.angerufen = true; c.save();
      await c.funk.say('l07', { info, nach: 1.5 });
    } else { punkt(); await c.funk.say(this.art === 'auto' ? 'l_rufauto' : wahl(['l_ruf1', 'l_ruf2']), { info, nach: 1.5 }); }
  }
  // Mehr als jedes Rennen der eigenen Klasse einbringt, dazu der Weg; Autos sind teurer als Pakete
  berechne(weg) {
    const { races } = this.c, ci = races.myClass();
    const top = Math.max(1000, ...races.pool.filter((p) => p.kind === 'street' && (p.ci == null || p.ci === ci)).map((p) => races.money(p) || 0));
    return Math.round((top * 1.25 + weg) * (this.art === 'auto' ? 1.3 : 1) / 50) * 50;
  }
  setz(p) {
    if (this.marker) this.c.removeMarker(this.marker);
    this.marker = p ? this.c.addMarker({ kind: 'voss', x: p.x, z: p.z, y: p.y, color: 0xffb627 }) : null;
  }

  // ---------------------------------------------------------------- Orte: Haustüren und Hallentore mit Platz zum Parken
  orte() {
    if (this.liste) return this.liste;
    const { world } = this.c, out = [], eimer = new Map(), key = (x, z) => Math.floor(x / 32) + ',' + Math.floor(z / 32);
    if (!world.hs) return (this.liste = out);
    for (const e of world.graph.edges) if (e.len > 40) for (let s = e.a.clear + 12; s < e.path.len - e.b.clear - 14; s += 2) { const p = pathAt(e.path, s), k = key(p.x, p.z); if (!eimer.has(k)) eimer.set(k, []); eimer.get(k).push({ e, s, p }); }
    const lampen = world.lamps || [];
    const frei = (x, z, h, y0, tol = 0.3) => {                    // steht ein Auto hier eben und ohne Hindernis?
      const s = Math.sin(h), c = Math.cos(h);
      for (let u = -2.6; u < 2.7; u += 0.65) for (const v of [-1.05, 1.05, 0, -0.55, 0.55]) { const px = x + s * u + c * v, pz = z + c * u - s * v; if (world.isWater(px, pz) || Math.abs(world.topAt(px, pz, y0 + 0.6) - y0) > tol) return false; }
      return !lampen.some((l) => { const dx = l.x - x, dz = l.z - z; return Math.abs(dx * s + dz * c) < 3 && Math.abs(dx * c - dz * s) < 1.5; });
    };
    // Fußweg frei (Zäune, Hecken, Laternen)? Geprüft zu allen Stellen, an denen der Kontakt stehen kann
    const fuss = (a, p, y) => [-2.75, 2.75, 4.6].every((u) => {
      const bx = p.x + Math.sin(p.h) * u - Math.cos(p.h) * 1.5, bz = p.z + Math.cos(p.h) * u + Math.sin(p.h) * 1.5, dx = bx - a.x, dz = bz - a.z, d = Math.hypot(dx, dz);
      for (let r = 0; r <= d; r += 0.1) if (Math.abs(world.topAt(a.x + dx * r / d, a.z + dz * r / d, y + 0.7) - y) > 0.7) return false;
      return !lampen.some((l) => { const k = clamp(((l.x - a.x) * dx + (l.z - a.z) * dz) / (d * d), 0, 1); return Math.hypot(a.x + dx * k - l.x, a.z + dz * k - l.z) < 0.75; });
    });
    for (const T of world.hs.towers) {
      if (T.klein) {
        const m = T.vols.find((v) => v.role === 'main'), q = m?.op[0].find((o) => o.k === 'door'); if (!q) continue;
        const u = (q.s0 + q.s1) / 2, at = (w) => ({ x: T.o[0] + T.tv[0] * u + T.nv[0] * w, z: T.o[1] + T.tv[1] * u + T.nv[1] * w });
        const D = at(m.w0 - 0.45); let best = null, bd = 17 * 17;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of eimer.get(key(D.x + i * 32, D.z + j * 32)) || []) {
          const dx = k.p.x - D.x, dz = k.p.z - D.z, d = dx * dx + dz * dz; if (d < bd && -(dx * T.nv[0] + dz * T.nv[1]) > 4) { bd = d; best = k; }
        }
        if (!best) continue;
        const { e, s, p } = best, sg = Math.sign((D.x - p.x) * p.nx + (D.z - p.z) * p.nz) || 1;   // Haus rechts in Fahrtrichtung
        const parken = (s2) => { const r = pathAt(e.path, s2), h = Math.atan2(r.tx * sg, r.tz * sg);
          for (let lat = e.half + 1.4; lat > e.half - 1.4; lat -= 0.2) { const x = r.x + r.nx * sg * lat, z = r.z + r.nz * sg * lat; if (frei(x, z, h, r.y)) return { x, z, h, y: world.topAt(x, z, r.y + 0.6) }; } return null; };
        const p1 = parken(s + sg * 1.4), p2 = p1 && parken(s + sg * 9); if (!p2) continue;
        if (Math.hypot(p1.x - D.x, p1.z - D.z) < 3.2 || !fuss(at(m.w0 - 1.3), p1, p1.y)) continue;
        out.push({ name: 'Einfamilienhaus', haus: true, D, dy: T.y + 0.45, stufe: 1.1, p1, p2 });
      } else if (T.gew && T.t === 'hall') {
        const q = T.op[3].find((o) => o.k === 'big'); if (!q) continue;
        const w = (q.s0 + q.s1) / 2, v = T.ds ? T.D - w : w, n = T.tv, at = (d, l) => ({ x: T.o[0] + T.tv[0] * (T.L + d) + T.nv[0] * (v + l), z: T.o[1] + T.tv[1] * (T.L + d) + T.nv[1] * (v + l) });
        for (const sg of [1, -1]) {                                // Auto quer vor dem Tor, Haus rechts
          const h = Math.atan2(T.nv[0] * sg, T.nv[1] * sg); if (-Math.cos(h) * -n[0] + Math.sin(h) * -n[1] < 0) continue;
          let ok = null;
          for (const d of [6.5, 7.5, 5.5]) for (const l of [1.4, -2, 4]) { if (ok) break; const a = at(d, l * sg), b = at(d, (l + 7.6) * sg); if (frei(a.x, a.z, h, T.y) && frei(b.x, b.z, h, T.y)) ok = fuss(at(1.2, 0), { ...a, h }, T.y) ? [a, b] : null; }
          if (!ok) continue;
          const mach = (a) => ({ x: a.x, z: a.z, h, y: world.topAt(a.x, a.z, T.y + 0.6) });
          out.push({ name: 'Lagerhalle', D: at(0.5, 0), dy: T.y, stufe: 0, p1: mach(ok[0]), p2: mach(ok[1]) }); break;
        }
      }
    }
    return (this.liste = out);
  }
  // Ort im Abstand lo..hi (Luftlinie), den das Navi erreicht; möglichst die andere Art als beim ersten Ort
  waehle(von, lo, hi, nicht = null) {
    const { nav } = this.c;
    let L = mische(this.orte().filter((o) => { const d = Math.hypot(o.p1.x - von.x, o.p1.z - von.z); return o !== nicht && d > lo && d < hi && o !== this.zuletzt; }));
    L.sort((a, b) => (nicht ? (a.name === nicht.name) - (b.name === nicht.name) : 0));
    if (!nicht && Math.random() < 0.5) { const h = Math.random() < 0.5; L.sort((a, b) => (!!a.haus === h ? 0 : 1) - (!!b.haus === h ? 0 : 1)); }
    for (const o of L.slice(0, 10)) {
      const r = nav.route(von.x, von.z, o.p1.x, o.p1.z, von.y, o.p1.y); if (!r || r.length < 4) continue;
      const e = r[r.length - 2]; if (Math.hypot(e.x - o.p1.x, e.z - o.p1.z) > 9 || Math.abs((e.y ?? o.p1.y) - o.p1.y) > 2) continue;
      let w = 0; for (let i = 1; i < r.length; i++) w += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z);
      o.weg = w; return o;
    }
    return null;
  }

  // ---------------------------------------------------------------- Autos
  mkWagen() {
    const { computeStats, defaultState, state } = this.c, [car, paint, inst] = wahl(WAGEN.filter((w) => w[0] !== state.car)), s = defaultState();
    Object.assign(s, { car, cars: [car], paint, starterPending: false }); Object.assign(s.installed, inst);
    return { state: s, stats: computeStats(s) };
  }
  // Auto als geparktes Verkehrsauto hinstellen (hat Kollision)
  parke(o, p) {
    const { buildCarModel, city, traffic } = this.c;
    if (!o.model) { o.model = buildCarModel(o.stats, { glowLight: false }); o.model.group.traverse((m) => { if (m.isMesh) m.castShadow = true; }); }
    if (!o.model.group.parent) city.add(o.model.group);
    if (!o.steht) o.steht = traffic.addParked(o.model, p.x, p.y, p.z, p.h);
    Object.assign(o.steht, { x: p.x, y: p.y, z: p.z, yT: p.y, heading: p.h, knock: null }); o.wo = p;
  }
  // Kollision weg (gleich fährt man ihn selbst) bzw. ganz weg
  entparke(o, ganz = true) {
    if (!o) return;
    if (o.steht) { this.c.traffic.removeParked(o.steht); o.steht = null; }
    if (ganz && o.model) { o.model.group.removeFromParent(); o.model.group.traverse((m) => m.geometry?.dispose?.()); o.model = null; }
  }

  // ---------------------------------------------------------------- Figuren und Paket
  figur(g, x, z, h, y = null) { const f = { g, x, z, h, y, pfad: [], v: 1.55, t: Math.random() * 5 }; this.c.city.add(g); g.visible = true; g.rotation.set(0, h, 0); this.leute.push(f); this.stell(f); return f; }
  boden(f) { const O = this.ort, d = Math.hypot(f.x - O.D.x, f.z - O.D.z), g = this.c.world.topAt(f.x + (O.p1.x - O.D.x) * 0.02, f.z + (O.p1.z - O.D.z) * 0.02, O.p1.y + 0.7); const b = Math.abs(g - O.p1.y) > 1 ? O.p1.y : g; return O.stufe && d < O.stufe ? O.dy + (b - O.dy) * clamp((d - 0.35) / (O.stufe - 0.35), 0, 1) : b; }
  stell(f) { f.y = this.boden(f); f.g.position.set(f.x, f.y, f.z); }
  geh(f, ...pfad) { f.pfad = pfad.map((p) => ({ ...p })); return this.until(() => !f.pfad.length); }
  schau(f, p) { f.hz = Math.atan2(p.x - f.x, p.z - f.z); }
  trage(f, ja) { f.traegt = ja; if (ja) { f.g.add(this.paket); this.paket.position.set(0, 0.98, 0.33); this.paket.rotation.set(0, 0, 0); } }
  figuren(dt) {
    const { animatePerson } = this.c;
    for (const f of this.leute) {
      f.t += dt; let rest = f.v * dt, laeuft = false;
      if (this.eil && f.pfad.length) { const e = f.pfad[f.pfad.length - 1]; f.x = e.x; f.z = e.z; f.pfad = []; }
      while (f.pfad.length && rest > 0) {
        const p = f.pfad[0], dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz); laeuft = true;
        if (d > 0.05) f.hz = Math.atan2(dx, dz);
        if (d <= rest) { f.x = p.x; f.z = p.z; rest -= d; f.pfad.shift(); } else { f.x += dx / d * rest; f.z += dz / d * rest; rest = 0; }
      }
      if (f.hz != null) { const w = Math.atan2(Math.sin(f.hz - f.h), Math.cos(f.hz - f.h)); f.h += w * Math.min(1, dt * 9); }
      this.stell(f); f.g.rotation.y = f.h; animatePerson(f.g, f.t, laeuft);
      const P = f.g.userData.parts; if (f.traegt) P.armL.rotation.x = P.armR.rotation.x = -1.2; else if (f.arm) P.armR.rotation.x = f.arm;
    }
  }
  abbauen() {
    for (const f of this.leute) { f.g.removeFromParent(); f.g.rotation.set(0, 0, 0); }
    this.leute = []; this.c.waffe(true); this.c.regie.shot = null; this.c.camNeu();
  }
  // Fußgänger ausblenden, die durch die Szene laufen
  passanten(peds) { if (!this.szene || !this.ort) return; const p = this.ort.p1, k = this.c.camera.position; for (const { g } of peds) if (Math.hypot(g.position.x - p.x, g.position.z - p.z) < 14 || Math.hypot(g.position.x - k.x, g.position.z - k.z) < 6) g.visible = false; }

  // ---------------------------------------------------------------- Szenen
  // Bezugspunkte: f = Fahrtrichtung, a = vom Auto zum Haus, K = Platz am Kofferraum
  buehne(O) {
    const p = O.p1, f = [Math.sin(p.h), Math.cos(p.h)], a = [-Math.cos(p.h), Math.sin(p.h)];
    const at = (u, v, b = p) => ({ x: b.x + f[0] * u + a[0] * v, z: b.z + f[1] * u + a[1] * v });
    return { p, f, a, at };
  }
  bild(p, l, fov, frei = false) { const y = this.ort.p1.y; const S = { p: [p.x, y + p.h, p.z], l: [l.x, y + l.h, l.z], fov, frei }; this.c.regie.shot = () => S; this.c.regie.camNeu = true; }
  async start(phase, O) {
    const { c } = this; this.phase = phase; this.ort = O; this.eil = false;
    c.stopp(); c.funk.clear(); this.setz(null);
    c.regie.zeige({ black: 1, kino: true }); this.skip.classList.add('an'); await this.wait(0.45);
    c.player().reset(O.p1.x, O.p1.z, O.p1.h, O.p1.y + 0.02);
    c.waffe(false);
  }
  async ende() {
    const { c } = this;
    c.regie.zeige({ black: 1 }); if (!this.eil) await this.wait(0.4);
    this.abbauen(); this.skip.classList.remove('an');
  }
  frei() { this.eil = false; this.c.regie.zeige({ black: 0, kino: false }); this.c.camNeu(); }

  async holen() {
    const { c } = this, S = this.S, O = this.A, erst = S.n === 0;
    await this.start('holen', O);
    const { p, at } = this.buehne(O), auto = this.art === 'auto', bote = this.bote = this.figur(c.buildPerson(wahl(LEUTE)), O.D.x, O.D.z, 0);
    if (!auto) {
      this.paket = bauPaket();
      const M = c.modell(true), T = M.trunkAt, r = T[3], K = r < 0 ? M.dims.rear - 0.6 : M.dims.front + 0.6;   // K = Stand vor der Klappe
      const ich = this.figur(c.figur(), at(K, 0.35).x, at(K, 0.35).z, 0), da = at(K, 1.45);
      this.schau(ich, O.D); this.schau(bote, da); this.trage(bote, true);
      this.bild({ ...at(K + r * 3.2, -3.4), h: 2.1 }, { x: (O.D.x + p.x) / 2, z: (O.D.z + p.z) / 2, h: 1.0 }, 48); c.regie.zeige({ black: 0 }); this.tuer(0.35);
      const g = this.geh(bote, da); await this.wait(1.6);
      const rede = this.say(erst ? 'b_hol1' : wahl(['b_hol2', 'b_hol3'])); await g; this.schau(bote, ich); this.schau(ich, bote);
      this.bild({ ...at(K + r * 2.7, 1.2), h: 1.65 }, { ...at(K, 0.9), h: 1.1 }, 44); await rede;
      await this.wait(0.3); bote.traegt = false; this.trage(ich, true); c.audio.burst(0.08, 500, 0.12); await this.wait(0.6);
      const jo = erst ? this.say('p_hol1') : null; await this.wait(0.4);
      // Klappe auf, Paket hinein, Klappe zu
      this.bild({ ...at(K + r * 1.9, -1.9), h: 2.15 }, { ...at(K - r * 0.7, 0), h: 0.8 }, 48);
      this.schau(ich, at(K - r, 0.2)); c.audio.liftLatch?.(0.2); await this.dreh(M, 0, 1, 0.6);
      await this.lade(M, true); await this.wait(0.35); await this.dreh(M, 1, 0, 0.35); if (M.trunk) c.audio.burst(0.16, 130, 0.5); await jo;
      // einsteigen
      this.bild({ ...at(6.4, -3.6), h: 1.5 }, { ...at(0, 0.2), h: 0.8 }, 46); this.geh(bote, O.D);
      await this.geh(ich, at(K, -1.45), at(0.1, -1.4)); this.schau(ich, p); this.tuer(); ich.g.visible = false; await this.wait(0.7);
      await this.ende();
      const lade = this.paket; c.modell(false);
      if (T[4]) c.playerModel().body.add(lade); else lade.removeFromParent();   // Ladefläche: Paket bleibt sichtbar
    } else {
      const W = this.wagen; this.parke(W, O.p2);
      const ich = this.figur(c.figur(), at(1.6, -1.45).x, at(1.6, -1.45).z, p.h), bei = at(4.2, 0.5), da = at(4.6, 1.5);
      this.schau(bote, da);
      this.bild({ ...at(-1.2, -6.2), h: 2.5 }, { ...at(4.4, 0.8), h: 0.8 }, 56); c.regie.zeige({ black: 0 }); this.tuer(0.35);
      const g = Promise.all([this.geh(bote, da), this.geh(ich, at(3.1, -1.3), bei)]); await this.wait(1.4);
      const rede = this.say(erst ? 'b_auto1' : wahl(['b_auto1', 'b_auto2'])); await g; this.schau(bote, ich); this.schau(ich, bote);
      this.bild({ ...at(1.5, 2.1), h: 1.65 }, { ...at(4.5, 0.85), h: 1.12 }, 46); await this.wait(1.2); bote.hz = p.h; bote.arm = -1.5; await rede; bote.arm = 0;
      this.bild({ ...at(13.4, -4.4), h: 1.5 }, { ...at(7, 0), h: 0.7 }, 46); this.geh(bote, O.D);
      const q = this.wagen.wo, d2 = this.buehne({ p1: q }).at;
      await this.geh(ich, d2(-2.9, 0), d2(-2.6, -1.5), d2(0.1, -1.45)); this.schau(ich, q); this.tuer(); ich.g.visible = false; await this.wait(0.7);
      await this.ende();
      // Autotausch: das eigene bleibt stehen und wird später zum Ziel gebracht
      this.entparke(W); this.eigen = { stats: c.stats() }; this.parke(this.eigen, p);
      c.setCar(W.state); c.player().reset(q.x, q.z, q.h, q.y + 0.02);
    }
    this.setz(this.B.p1); this.frei(); this.phase = 'fahrt';
    this.zeit = Math.round((this.B.weg / 13 + 40) / 5) * 5; this.verdacht = 0; this.sprT = 22; this.spr = 0; this.knapp = false; this.krachT = 0;
    c.traffic.streifeNah = 0.35; c.save();
    c.funk.say('l_los', { info: `▸ ${this.B.name} · ${Math.round(this.B.weg)} m · ${this.zeit} s`, nach: 1.2 });
    if (erst) { c.funk.say('p_nein'); c.funk.say('l_hand'); }
    if (auto) c.funk.say('p_nerv5');
  }

  async geben() {
    const { c } = this, S = this.S, O = this.B, erst = S.n === 0, L = this.lauf;
    await this.start('geben', O); c.traffic.streifeNah = 1;
    const { p, at } = this.buehne(O), auto = this.art === 'auto', bote = this.bote = this.figur(c.buildPerson(wahl(LEUTE)), O.D.x, O.D.z, 0);
    const satz = auto ? 'b_gibauto' : wahl(erst ? ['b_gib1'] : ['b_gib1', 'b_gib2']);
    if (!auto) {
      const M = c.modell(true), T = M.trunkAt, r = T[3], K = r < 0 ? M.dims.rear - 0.6 : M.dims.front + 0.6;
      this.paket ||= bauPaket(); this.lege(M);
      const ich = this.figur(c.figur(), at(0.1, -1.4).x, at(0.1, -1.4).z, p.h), da = at(K, 1.45); this.schau(bote, da);
      this.bild({ ...at(K + r * 3.4, -3.8), h: 2.1 }, { ...at(K * 0.6, 0.6), h: 0.9 }, 50); c.regie.zeige({ black: 0 }); this.tuer();
      const g = this.geh(bote, da); await this.geh(ich, at(K, -1.45), at(K, 0.1)); this.schau(ich, at(K - r, 0.1)); await this.wait(0.3);
      this.bild({ ...at(K + r * 1.9, -1.9), h: 2.15 }, { ...at(K - r * 0.7, 0), h: 0.8 }, 48);
      c.audio.liftLatch?.(0.2); await this.dreh(M, 0, 1, 0.6); await this.lade(M, false, ich); await this.wait(0.25); await g;
      this.schau(ich, bote); this.schau(bote, ich);
      this.bild({ ...at(K + r * 2.7, 1.2), h: 1.65 }, { ...at(K, 0.9), h: 1.1 }, 44); await this.say('p_gib');
      ich.traegt = false; this.trage(bote, true); c.audio.burst(0.08, 500, 0.12); await this.say(satz); await this.zahle();
      this.dreh(M, 1, 0, 0.35).then(() => { if (M.trunk) c.audio.burst(0.16, 130, 0.5); });
      this.geh(bote, O.D); this.bild({ ...at(6.4, -3.6), h: 1.5 }, { ...at(0, 0.2), h: 0.8 }, 46);
      await this.geh(ich, at(K, -1.45), at(0.1, -1.4)); this.tuer(); ich.g.visible = false; await this.wait(0.6);
      await this.ende(); this.paket = null; c.modell(false);
    } else {
      this.parke(this.eigen, O.p2);
      const ich = this.figur(c.figur(), at(0.1, -1.45).x, at(0.1, -1.45).z, p.h), bei = at(4.0, 0.5), da = at(4.4, 1.5); this.schau(bote, da);
      this.bild({ ...at(-1.2, -6.2), h: 2.5 }, { ...at(4.4, 0.8), h: 0.8 }, 56); c.regie.zeige({ black: 0 }); this.tuer();
      const g = Promise.all([this.geh(bote, da), this.geh(ich, at(3.0, -1.4), bei)]); await this.wait(1); await g; this.schau(ich, bote); this.schau(bote, ich);
      this.bild({ ...at(1.5, 2.1), h: 1.65 }, { ...at(4.4, 0.85), h: 1.12 }, 46); await this.say(satz); await this.zahle();
      this.bild({ ...at(13.4, -4.4), h: 1.5 }, { ...at(7, 0), h: 0.7 }, 46); const q = O.p2, d2 = this.buehne({ p1: q }).at; this.geh(bote, at(1.9, 1.5));
      await this.geh(ich, d2(-2.9, 0), d2(-2.6, -1.5), d2(0.1, -1.45)); this.tuer(); ich.g.visible = false; await this.wait(0.6);
      await this.ende();
      this.entparke(this.eigen); this.eigen = null; c.setCar(null); c.player().reset(q.x, q.z, q.h, q.y + 0.02);
      this.rest = this.wagen; this.wagen = null; this.parke(this.rest, p);          // geliefertes Auto bleibt noch stehen, bis man weg ist
    }
    if (!this.bezahlt) this.buche(); this.bezahlt = false;
    this.zuletzt = this.B; this.A = this.B = null; this.frei(); this.phase = 'aus'; this.ruheT = 30; this.weg();
    if (erst) { await this.wait(1.2); await c.funk.say('p_krass'); if (L === this.lauf) c.funk.say('l_fertig'); } else { if (Math.random() < 0.4) c.funk.say('p_krass'); c.funk.say('l_fertig2'); }
  }
  async zahle() { this.buche(); await this.wait(0.7); }
  buche() {
    const { c } = this, S = this.S; this.bezahlt = true;
    c.state.money += this.lohn; S.n++; S.naechste = c.clock.minutes + (2 + Math.random()) * TAG; c.save(); c.audio.cash(); c.toast(`Geliefert! +${c.fmt(this.lohn)}`, '#2ecc71');
  }
  tuer(v = 0.5) { this.c.audio.burst(0.12, 170, v); this.c.audio.burst(0.05, 900, v * 0.3); }
  dreh(M, a, b, sek) { if (!M.trunk) return Promise.resolve(); let t = 0; return this.until((dt) => { t = this.eil ? sek : t + dt; const k = Math.min(1, t / sek); M.trunk.set(a + (b - a) * k * k * (3 - 2 * k)); return k >= 1; }); }
  lege(M) { const T = M.trunkAt; M.body.add(this.paket); this.paket.position.set(0, T[1] + 0.02, T[2]); this.paket.rotation.set(0, 0, 0); }
  // Paket zwischen Händen und Kofferraum bewegen (kleiner Bogen über die Kante)
  lade(M, rein, ich = this.leute[1]) {
    const pk = this.paket, T = M.trunkAt, von = new THREE.Vector3(), nach = new THREE.Vector3(), V = new THREE.Vector3(); let t = 0;
    M.body.updateWorldMatrix(true, false); ich.g.updateWorldMatrix(true, false);
    const kasten = M.body.localToWorld(new THREE.Vector3(0, T[1] + 0.02, T[2])), hand = ich.g.localToWorld(new THREE.Vector3(0, 0.98, 0.33));
    von.copy(rein ? hand : kasten); nach.copy(rein ? kasten : hand);
    this.c.city.attach(pk); ich.traegt = true;
    return this.until((dt) => {
      t = this.eil ? 1 : Math.min(1, t + dt / 0.75); const k = t * t * (3 - 2 * t);
      V.lerpVectors(von, nach, k); V.y += Math.sin(k * Math.PI) * 0.22; pk.position.copy(V);
      if (t < 1) return false;
      if (rein) { this.lege(M); ich.traegt = false; this.c.audio.burst(0.1, 220, 0.3); } else this.trage(ich, true);
      return true;
    });
  }

  // ---------------------------------------------------------------- Schluss, wenn etwas schiefgeht
  // ohneModell: main.js baut das Spielermodell danach selbst neu (Garage)
  abbruch(ohneModell = false) {
    if (!this.aktiv) return;
    const { c } = this, war = this.wagen && this.eigen; this.lauf++;
    this.warte.length = 0; this.offen.length = 0; this.eil = false; this.skip.classList.remove('an');
    if (this.szene) { this.abbauen(); c.regie.zeige({ black: 0, kino: false }); }
    this.setz(null); this.entparke(this.eigen); this.eigen = null; this.entparke(this.wagen); this.wagen = null;
    this.paket?.removeFromParent(); this.paket = null;
    this.folgeEnde(); this.phase = 'aus'; this.verdacht = 0; this.A = this.B = null; this.ruheT = 60; c.traffic.streifeNah = 1; this.weg();
    if (ohneModell) c.funk.clear();
    if (war) c.setCar(null, ohneModell);
  }
  // verloren (zu spät, erwischt): kurze Schwarzblende, danach sitzt man wieder im eigenen Auto
  async verloren(satz) {
    const { c } = this; this.phase = 'verloren'; this.setz(null);
    if (this.wagen) { c.regie.zeige({ black: 1 }); await this.wait(0.5); }
    this.abbruch(); this.S.naechste = c.clock.minutes + (1 + Math.random()) * TAG; c.save();
    c.regie.zeige({ black: 0 }); c.funk.clear(); c.funk.say(satz);
  }
  geschnappt() { if (this.faehrt) this.verloren('l_fest'); }
  entkommen() { if (this.faehrt) { this.verdacht = 0; this.c.funk.say('l_weg'); } }

  // ---------------------------------------------------------------- Polizei: Verdacht (0..1), dann Jagd
  krach(v) { if (this.faehrt && v > 3.5 && this.krachT <= 0) { this.krachT = 1.2; this.krachNeu = true; } }
  weg() { this.auge.classList.remove('an'); this.verfolger = null; }
  folgeEnde() {
    const { c } = this, V = this.verfolger; if (!V) return; this.verfolger = null;
    V.unit.leaving = true; V.unit.folgt = false; V.c.hidden = false; c.traffic.updateStreifen(0, c.player(), V.c);
  }
  polizei(dt) {
    const { c } = this, P = c.player(), T = c.traffic;
    this.krachT -= dt;
    if (c.game.wanted > 0) {
      if (!this.gejagt) { this.gejagt = true; if (this.verfolger) { this.verfolger.unit.folgt = false; this.verfolger.c.hidden = false; T.updateStreifen(0, P, this.verfolger.c); this.verfolger = null; } c.funk.clear(); c.funk.say('l_jagd'); }
      this.verdacht = 1; this.krachNeu = false; return;
    }
    if (this.gejagt) { this.gejagt = false; this.verdacht = 0; }
    // Wer schaut gerade zu? Die Streife, die einem folgt, oder eine im Verkehr
    this.sichtT = (this.sichtT || 0) - dt;
    if (this.sichtT <= 0) {
      this.sichtT = 0.2; this.sieht = null; let bd = SEHWEITE;
      const V = this.verfolger, K = V ? [{ x: V.unit.car.x, y: V.unit.car.y, z: V.unit.car.z, c: V.c }] : T.streifen.filter((s) => !s.hidden).map((s) => ({ x: s.x, y: s.y, z: s.z, c: s }));
      for (const k of K) { const d = Math.hypot(k.x - P.x, k.z - P.z); if (d < bd && Math.abs(k.y - P.y) < 8 && (d < 14 || c.sicht(k.x, k.y + 1.5, k.z, P.x, P.y + 1.1, P.z))) { bd = d; this.sieht = k.c; } }
    }
    const rast = P.kmh > SCHNELL;
    if (this.sieht && (rast || this.krachNeu)) {
      this.verdacht += this.krachNeu ? 0.4 : dt * 0.3; if (!this.verfolger) this.verdacht = Math.max(this.verdacht, 0.4); this.bravT = 0;
      if (!this.verfolger && this.verdacht < 1) {                  // Streife wird misstrauisch und hängt sich langsam dran
        const s = this.sieht; s.hidden = true; this.verfolger = { c: s, unit: c.einheit('cop', s) }; this.verfolger.unit.folgt = true;
        c.funk.say(Math.random() < 0.5 ? 'p_verdacht' : 'l_verdacht'); if (this.S.n === 0) c.funk.say('l_verdacht');
      }
    } else {
      this.bravT = (this.bravT || 0) + dt;
      if (this.bravT > 3) this.verdacht = Math.max(0, this.verdacht - dt * (this.sieht ? 0.035 : 0.06));
      if (this.sieht && !this.verfolger && !this.gesehen) { this.gesehen = true; if (!c.funk.busy) { c.funk.say('p_streife'); this.sprT = 18; } }
    }
    if (!this.sieht) this.gesehen = false;
    this.krachNeu = false;
    if (this.verdacht >= 1) { if (this.verfolger) this.verfolger.unit.folgt = false; c.setWanted(1); return; }
    const V = this.verfolger;
    if (V && (this.verdacht <= 0 || Math.hypot(V.unit.car.x - P.x, V.unit.car.z - P.z) > 135)) { this.verdacht = 0; this.folgeEnde(); c.funk.say('l_ruhe'); }
  }

  // ---------------------------------------------------------------- Bildtakt
  update(dt) {
    for (const w of [...this.warte]) { const fertig = this.eil && !w.f ? true : w.f ? w.f(dt) : (w.t -= dt) <= 0; if (fertig) { const i = this.warte.indexOf(w); if (i >= 0) { this.warte.splice(i, 1); w.ok(); } } }
    const { c } = this; if (!c.stadt()) return;
    const P = c.player();
    if (this.szene) { this.figuren(dt); return; }
    // stehen gelassene Autos wegräumen bzw. zum Ziel bringen, sobald man sie nicht mehr sieht
    if (this.rest && Math.hypot(this.rest.wo.x - P.x, this.rest.wo.z - P.z) > 150) { this.entparke(this.rest); this.rest = null; }
    if (this.phase === 'aus') {
      if (!c.bereit() || c.funk.busy || P.speed < 5) return;   // nur während der Fahrt
      this.ruheT -= dt; if (this.ruheT > 0) return; this.ruheT = 5;
      if (this.faellig()) this.anruf();
      return;
    }
    const am = this.marker && !c.game.foot && Math.hypot(this.marker.x - P.x, this.marker.z - P.z) < 5 && Math.abs(this.marker.y - P.y) < 3 && P.speed < 9;
    if (this.phase === 'hin') { if (am && c.bereit(true) && c.game.wanted === 0) this.holen(); else if (am && c.game.wanted > 0) this.hinweis('Erst die Polizei abhängen!'); return; }
    if (!this.faehrt) return;
    if (this.eigen && this.eigen.wo !== this.B.p2 && Math.hypot(this.eigen.wo.x - P.x, this.eigen.wo.z - P.z) > 150) this.parke(this.eigen, this.B.p2);
    if (c.game.wanted === 0) this.zeit -= dt;                       // während der Jagd hält Voss den Käufer hin
    this.polizei(dt);
    if (this.zeit <= 0) { this.verloren('l_spaet'); return; }
    if (am) { if (c.game.wanted > 0) this.hinweis('Erst die Polizei abhängen, dann abliefern!'); else if (this.verfolger) this.hinweis('Nicht vor der Streife! Erst abschütteln'); else { this.geben(); return; } }
    // Aufregung: Sprüche und Herzschlag
    this.sprT -= dt;
    if (this.sprT <= 0 && !c.funk.busy && c.game.wanted === 0) { this.sprT = 20 + Math.random() * 14; const s = NERVOES[this.spr++ % NERVOES.length]; if (s !== 'p_nerv3' || this.art === 'paket') c.funk.say(s); }
    if (!this.knapp && this.zeit < 25 && c.game.wanted === 0) { this.knapp = true; if (!c.funk.busy) c.funk.say('l_knapp'); }
    const puls = Math.max(this.verdacht, this.zeit < 25 ? 0.7 : 0.15), takt = 1.05 - puls * 0.45, h0 = this.herz || 0; this.herz = h0 + dt / takt;
    if (this.verdacht > 0 || this.zeit < 25) for (const o of [0, 0.27]) if (Math.floor(h0 - o) !== Math.floor(this.herz - o)) c.audio.beep(o ? 46 : 54, 0.12, (o ? 0.16 : 0.24) * (0.5 + puls * 0.5), 'sine');
    this.auge.classList.toggle('an', this.verdacht > 0 && c.game.wanted === 0); this.balken.style.width = Math.round(this.verdacht * 100) + '%';
  }
  // Auftragszeile und Verdacht rutschen unter den Untertitel, solange jemand redet
  platz(job, unter) {
    job.style.transform = ''; const r = job.getBoundingClientRect(), u = unter ? unter.getBoundingClientRect().bottom + 6 : r.top, d = Math.max(0, u - r.top);
    if (d) job.style.transform = `translateY(${d}px)`; this.auge.style.top = `${(r.height ? r.bottom : 60) + d + 6}px`;
  }
  hinweis(t) { const n = performance.now(); if (n - (this.hinT || 0) < 3500) return; this.hinT = n; this.c.toast(t, '#e74c3c'); }
  get spannung() { return clamp(0.45 + this.verdacht * 0.45 + (this.zeit < 25 ? 0.2 : 0), 0, 1); }
  text() {
    const P = this.c.player(), m = this.marker; if (!m) return null; const d = Math.round(Math.hypot(m.x - P.x, m.z - P.z)), w = this.art === 'auto' ? `🚗 ${this.wagen?.stats.carName || 'Auto'}` : '📦 Paket';
    if (this.phase === 'hin') return `📦 Für Voss: ${this.A.name} · ${d} m`;
    const z = Math.max(0, Math.ceil(this.zeit)); return `${w} · ${d} m · ${this.c.fmt(this.lohn)} · ⏱ ${Math.floor(z / 60)}:${String(z % 60).padStart(2, '0')}`;
  }
}
