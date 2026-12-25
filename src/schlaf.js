// Tageswechsel (Julius, 2026-12-23): Kein Schlafknopf. Der neue Tag beginnt um 8 Uhr, sobald man aus der Garage wieder
// rausfährt. Hat man an dem Tag noch nichts gemacht, wird erst gefragt. Nach 24 Stunden Spielzeit (20 echte Minuten) ist man
// müde: keine Rennen, Aufträge und Lieferungen, bis man in der Garage war; nach 28 Stunden schläft man am Steuer ein.
const WARN = 22 * 60, MUEDE = 24 * 60, UMFALLEN = 28 * 60, TAG = 1440, MORGEN = 8 * 60;
const MIN_NACHT = 2 * 60;   // so lange dauert eine Nacht mindestens, sonst geht es erst am Morgen darauf weiter
const UNTERWEGS = 4 * 60;   // so lange unterwegs zählt auch ohne Rennen oder Auftrag als „etwas gemacht“

export class Schlaf {
  // c: { state, clock, save, toast, funk, regie (intro: zeige), frei(), stadt(), garage(), wegpunkt(), heil(), beschaeftigt() }
  constructor(c) {
    this.c = c; this.aktiv = false; this.warte = [];
    const mk = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
    this.lid = mk('muede', ''); this.zzz = mk('zzz', '<b>Z</b><b>Z</b><b>Z</b><span></span>');
    this.box = mk('tag-frage', '<div class="drag-box"><div class="drag-title">NEUER TAG?</div><div class="drag-sub">Du hast heute noch nichts gemacht. Bist du sicher, dass du direkt wieder in den nächsten Tag starten willst?</div>'
      + '<button class="big" data-a="ja">Ja, nächster Tag</button><button class="big alt" data-a="nein">Nein, heute weiterfahren</button><button class="big alt" data-a="bleib">In der Garage bleiben</button></div>');
    this.box.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) this.antwort?.(b.dataset.a); });
    c.state.schlaf ??= c.clock.minutes;
    c.state.tag ??= { neu: true, getan: false, besitz: this.besitz() };
  }
  get wach() { return this.c.clock.minutes - this.c.state.schlaf; }
  get muede() { return !this.c.state.starterPending && this.wach >= MUEDE; }
  // Kurzform von allem, was man kaufen oder umbauen kann: ändert sie sich, hat man heute etwas gemacht
  besitz() {
    const s = this.c.state, t = JSON.stringify([s.installed, s.owned, s.paint, s.finish, s.livery, s.accent, s.rimColor, s.caliperColor, s.tireColor, s.tint, s.headTint, s.headFilm, s.tailTint, s.neon, s.tune, s.car, s.cars, s.garages, s.homes, s.char]);
    let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
    return h;
  }
  get getan() { const t = this.c.state.tag; return t.getan || this.wach >= UNTERWEGS || t.besitz !== this.besitz(); }
  // Ein Tag beginnt. neu = man steht noch in der Garage, das erste Rausfahren kostet keinen weiteren Tag
  neu() { this.c.state.schlaf = this.c.clock.minutes; this.c.state.tag = { neu: true, getan: false, besitz: this.besitz() }; this.warn = this.voll = false; }
  wait(t) { return new Promise((ok) => this.warte.push({ t, ok })); }
  // Rausfahren: weiter() lässt das Auto aus der Garage fahren, vorher beginnt (nach Rückfrage) der neue Tag
  async raus(weiter) {
    if (this.aktiv) return;
    const { c } = this, t = c.state.tag;
    if (!t.neu) {
      const a = this.getan ? 'ja' : await this.frage();
      if (a === 'bleib') return;
      if (a === 'ja') await this.neuerTag();
    }
    c.state.tag.neu = false; c.save();
    weiter();
  }
  async frage() {
    this.aktiv = true; this.box.classList.add('an');
    const a = await new Promise((ok) => { this.antwort = ok; });
    this.antwort = null; this.box.classList.remove('an'); this.aktiv = false;
    return a;
  }
  // Bild dunkel, es wird 8 Uhr früh
  async neuerTag(umgefallen = false) {
    if (this.aktiv) return;
    const { c } = this;
    this.aktiv = true;
    c.regie.zeige({ black: 1 }); await this.wait(0.6);
    if (umgefallen) c.garage();
    let d = (MORGEN - c.clock.minutes % TAG + TAG) % TAG; if (d < MIN_NACHT) d += TAG;
    c.clock.advance(d); c.heil();
    c.state.naechte = (c.state.naechte || 0) + 1; this.neu(); c.state.time = c.clock.minutes; c.save();
    this.zzz.querySelector('span').textContent = `${umgefallen ? 'Am Steuer eingeschlafen. ' : ''}Ein neuer Tag, ${c.clock.snapshot().time} Uhr`;
    this.zzz.classList.add('an'); await this.wait(2.8);
    this.zzz.classList.remove('an'); c.regie.zeige({ black: 0 });
    this.aktiv = false;
    c.funk.say('m_auf');
  }
  update(dt) {
    for (const w of [...this.warte]) if ((w.t -= dt) <= 0) { this.warte.splice(this.warte.indexOf(w), 1); w.ok(); }
    const { c } = this, m = this.muede && c.stadt() && !this.aktiv;
    if (this.lidAn !== m) { this.lidAn = m; this.lid.classList.toggle('an', m); }
    if (!c.state.tag.getan && c.stadt() && c.beschaeftigt()) c.state.tag.getan = true;
    if (this.aktiv || c.state.starterPending || !c.stadt() || !c.frei()) return;
    if (this.wach >= UMFALLEN) { this.neuerTag(true); return; }
    if (c.funk.busy) return;
    if (this.wach >= MUEDE && !this.voll) { this.voll = this.warn = true; c.funk.say('m_voll', { info: '▸ Fahr in deine Garage, danach beginnt ein neuer Tag' }); c.wegpunkt(); }
    else if (this.wach >= WARN && !this.warn) { this.warn = true; c.funk.say('m_warn'); }
  }
}
