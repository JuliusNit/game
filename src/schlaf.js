// Schlafen (Julius, 2026-12-23): nach 24 Stunden Spielzeit (Tag und Nacht, 20 echte Minuten) muss man einmal in die Garage
// und kurz schlafen. Müde = keine Rennen, Aufträge und Lieferungen, die Augen fallen zu; wer nach 28 Stunden immer noch
// fährt, schläft ein und wacht in der Garage auf.
const WARN = 22 * 60, MUEDE = 24 * 60, UMFALLEN = 28 * 60, DAUER = 8 * 60, AB = 4 * 60;

export class Schlaf {
  // c: { state, clock, save, toast, funk, regie (intro: zeige), frei(), stadt(), garage(), wegpunkt(), heil(), sperre() }
  constructor(c) {
    this.c = c; this.aktiv = false; this.warte = [];
    const mk = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
    this.lid = mk('muede', ''); this.zzz = mk('zzz', '<b>Z</b><b>Z</b><b>Z</b><span></span>');
    c.state.schlaf ??= c.clock.minutes;
  }
  get wach() { return this.c.clock.minutes - this.c.state.schlaf; }
  get muede() { return !this.c.state.starterPending && this.wach >= MUEDE; }
  neu() { this.c.state.schlaf = this.c.clock.minutes; this.warn = this.voll = false; }
  wait(t) { return new Promise((ok) => this.warte.push({ t, ok })); }
  // Schlafen in der Garage: Bild dunkel, 8 Stunden vergehen
  async schlafen(umgefallen = false) {
    if (this.aktiv) return;
    const { c } = this;
    if (this.wach < AB) { c.toast('Du bist noch gar nicht müde', '#f39c12'); return; }
    this.aktiv = true;
    c.regie.zeige({ black: 1 }); await this.wait(0.6);
    if (umgefallen) c.garage();
    c.clock.advance(DAUER); c.heil();
    c.state.naechte = (c.state.naechte || 0) + 1; this.neu(); c.state.time = c.clock.minutes; c.save();
    this.zzz.querySelector('span').textContent = `${umgefallen ? 'Am Steuer eingeschlafen. ' : ''}8 Stunden später, ${c.clock.snapshot().time} Uhr`;
    this.zzz.classList.add('an'); await this.wait(2.8);
    this.zzz.classList.remove('an'); c.regie.zeige({ black: 0 });
    this.aktiv = false;
    c.funk.say('m_auf');
  }
  update(dt) {
    for (const w of [...this.warte]) if ((w.t -= dt) <= 0) { this.warte.splice(this.warte.indexOf(w), 1); w.ok(); }
    const { c } = this, m = this.muede && c.stadt() && !this.aktiv;
    if (this.lidAn !== m) { this.lidAn = m; this.lid.classList.toggle('an', m); }
    if (this.aktiv || c.state.starterPending || !c.stadt() || !c.frei()) return;
    if (this.wach >= UMFALLEN) { this.schlafen(true); return; }
    if (c.funk.busy) return;
    if (this.wach >= MUEDE && !this.voll) { this.voll = this.warn = true; c.funk.say('m_voll', { info: '▸ Fahr in deine Garage und schlafe' }); c.wegpunkt(); }
    else if (this.wach >= WARN && !this.warn) { this.warn = true; c.funk.say('m_warn'); }
  }
}
