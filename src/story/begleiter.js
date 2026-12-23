// Radio-Begleiter: Voss meldet sich beim freien Fahren. Er schlägt je nach Stufe (Ruf) passende Rennen vor und
// markiert sie, kommentiert Siege, Polizei, Drifts, Sprünge, Wetter und Tageszeit und erzählt zwischendurch.
// Stufen nach Ruf (state.rep, +1 bis +5 je Sieg): 0 kurze Rennen, 1 mittlere, 2 lange, 3 alles („für Milo“).
const STUFEN = [8, 25, 55];
const LAENGE = [['kurz', 'mittel'], ['mittel', 'kurz'], ['lang', 'mittel'], ['lang', 'mittel']];
const wahl = (a) => a[Math.floor(Math.random() * a.length)];
// Ereignis: [Zeilen, Wichtigkeit, Sperrzeit in s bis zum nächsten Mal]
const EREIGNIS = {
  sieg: [['sieg1', 'sieg2', 'sieg3'], 2, 0], niederlage: [['verl1', 'verl2'], 2, 0], medaille: [['medaille'], 2, 0],
  polizei: [['polizei1'], 3, 90], polizeiViel: [['polizei2'], 3, 90], entkommen: [['weg1', 'weg2'], 2, 30], verhaftet: [['fest'], 2, 0],
  drift: [['drift1'], 1, 240], sprung: [['sprung'], 1, 180], geld: [['geld'], 1, 300],
  nacht: [['nacht'], 0, 600], morgen: [['morgen'], 0, 600], regen: [['regen'], 0, 600], schnee: [['schnee'], 0, 900],
};

export class Begleiter {
  // c: { funk, state, save, races, fmt, frei(), lage(): { wanted, foot, tod, wetter, speed }, wegpunkt(x, z) → bool, hatWegpunkt() }
  constructor(c) {
    this.c = c; this.sperre = {}; this.vorschlagT = 45; this.plauschT = 150; this.wart = []; this.zuletzt = {};
    this.alt = { wanted: 0, nacht: null, wetter: null };
  }
  get stufe() { return STUFEN.filter((r) => (this.c.state.rep || 0) >= r).length; }
  // Ereignis melden (von main.js, streetrace.js, dragrace.js)
  melde(name) {
    const E = EREIGNIS[name]; if (!E || this.c.state.starterPending) return;
    if (['sieg', 'niederlage', 'medaille'].includes(name)) this.c.state.story.rennen = (this.c.state.story.rennen || 0) + 1; // zählt für die Lieferungen
    if ((this.sperre[name] || 0) > 0) return;
    if (this.wart.some((w) => w.name === name)) return;
    this.sperre[name] = E[2];
    if (name === 'entkommen' || name === 'verhaftet') this.wart = this.wart.filter((w) => !w.name.startsWith('polizei'));
    this.wart.push({ name, p: E[1], t: 12 });
  }
  zeile(name) { const L = EREIGNIS[name][0]; let z = wahl(L); if (L.length > 1) while (z === this.zuletzt[name]) z = wahl(L); this.zuletzt[name] = z; return z; }
  // erste Fahrt nach dem Intro
  async ersteFahrt() {
    const { funk, state, save } = this.c;
    state.story.funk = true; save();
    this.vorschlagT = 100;
    const p = this.strecke('street');
    await funk.say('v12', { info: p ? this.info(p) : '' }); await funk.say('p11'); await funk.say('v13');
  }
  info(p) { return `▸ ${p.name} · ${{ street: 'Rennen', drag: 'Drag' }[p.kind] || 'Drift'} · ${p.len} m · bis ${this.c.fmt(this.c.races.money(p))}`; }
  // passende Strecke zur Stufe finden, auf die Karte setzen und Route dorthin legen
  strecke(kind) {
    const { races, state, wegpunkt } = this.c, st = this.stufe, recent = state.raceRecent || [];
    // Straßenrennen gibt es je Leistungsklasse (p.ci): nur die der eigenen Klasse, noch nicht gewonnene zuerst.
    // Strecken vorbereiten kostet Rechenzeit (Navi-Wege), deshalb höchstens drei anschauen
    const ci = races.myClass(), wins = state.raceWins || {}, pool = [];
    const cand = races.pool.filter((p) => p.kind === kind && (p.ci == null || p.ci === ci) && !recent.includes(p.id) && p.id !== state.story.strecke)
      .map((p) => ({ p, r: Math.random() + (wins[p.id] ? 1 : 0) })).sort((x, y) => x.r - y.r);
    for (const { p } of cand) { if (pool.length >= 3) break; if (races.prep(p)) pool.push(p); }
    let L = []; for (const k of LAENGE[st]) if (!L.length) L = pool.filter((p) => p.cls === k);
    if (!L.length) L = pool; if (!L.length) return null;
    const P = this.c.ort();
    const p = L.map((q) => ({ q, d: Math.hypot(q.x - P.x, q.z - P.z) + Math.random() * 250 })).sort((a, b) => a.d - b.d)[0].q;
    state.story.strecke = p.id; races.anbieten(p);
    return wegpunkt(p.x, p.z, p.y) ? p : null;
  }
  vorschlag() {
    const st = this.stufe, n = this.c.state.story.vorschlaege = (this.c.state.story.vorschlaege || 0) + 1;
    const kind = n % 4 === 3 ? 'drift' : n % 4 === 0 ? 'drag' : 'street';
    const p = this.strecke(kind); if (!p) return;
    this.c.save();
    this.c.funk.say(kind === 'drift' ? 's_drift' : kind === 'drag' ? 's_drag' : `s${st}${n % 2 ? 'a' : 'b'}`, { info: this.info(p), nach: 2.5 });
  }
  update(dt) {
    const c = this.c, S = c.state.story;
    if (!S || c.state.starterPending) return;
    for (const k in this.sperre) this.sperre[k] -= dt;
    const L = c.lage(), A = this.alt;
    if (L.wanted > 0 && A.wanted === 0) this.melde('polizei'); else if (L.wanted >= 3 && A.wanted < 3) this.melde('polizeiViel');
    A.wanted = L.wanted;
    if (A.nacht !== null && L.nacht !== A.nacht) this.melde(L.nacht ? 'nacht' : 'morgen');
    A.nacht = L.nacht;
    if (A.wetter !== null && L.wetter !== A.wetter && L.wetter) this.melde(L.wetter);
    A.wetter = L.wetter;
    for (const w of this.wart) w.t -= dt;
    this.wart = this.wart.filter((w) => w.t > 0);
    if (!c.frei() || c.funk.busy) return;
    if (!S.funk) { this.warteFahrt = (this.warteFahrt || 0) + dt; if (this.warteFahrt > 2.5) this.ersteFahrt(); return; }
    if (this.wart.length) {
      const w = this.wart.sort((a, b) => b.p - a.p)[0]; this.wart.splice(this.wart.indexOf(w), 1);
      c.funk.say(this.zeile(w.name)); this.vorschlagT = Math.max(this.vorschlagT, 20); return;
    }
    if (L.wanted > 0 || L.foot) return;
    const st = this.stufe;
    if (st > (S.stufe || 0)) { S.stufe = st; c.save(); c.funk.say('auf' + st); this.vorschlagT = 12; return; }
    this.vorschlagT -= dt; this.plauschT -= dt;
    if (this.vorschlagT <= 0) { this.vorschlagT = 130 + Math.random() * 60; if (!c.hatWegpunkt() && !c.arbeit()) this.vorschlag(); return; }
    if (this.plauschT <= 0) { this.plauschT = 200 + Math.random() * 120; const i = S.plausch = ((S.plausch || 0) % 4) + 1; c.funk.say('plausch' + i); }
  }
}
