// Große Karte: Kasten direkt neben dem angetippten Symbol (Rennen mit Klasse, Geld, Teilnehmern und Autos, Garagen, Läden,
// Aufträge) und rechts die Schalter zum Ein- und Ausblenden der Symbole. Zeichnet nur; Handeln übernimmt main.js über ctx.
import { classBadge } from './klassen.js';

// [Kennung, Name, Symbol, passt der Marker?]
export const GRUPPEN = [
  ['street', 'Straßenrennen', 'street', (m) => m.kind === 'street'],
  ['drag', 'Drag-Rennen', 'drag', (m) => m.kind === 'drag'],
  ['drift', 'Drift-Strecken', 'drift', (m) => m.kind === 'drift'],
  ['fremd', 'Rennen anderer Klassen', 'street', (m) => !!m.fremd],
  ['garage', 'Garagen', 'garage', (m) => m.kind === 'garage'],
  ['tuning', 'Tuning-Shops', 'tuning', (m) => m.kind === 'tuning'],
  ['autohaus', 'Autohäuser', 'autohaus', (m) => m.kind === 'autohaus'],
  ['makler', 'Immobilienmakler', 'makler', (m) => m.kind === 'makler'],
  ['jobs', 'Aufträge', 'legal', (m) => m.kind === 'legal' || m.kind === 'crime'],
];
const LINIEN = 'linien';   // Schalter für die Verläufe aller Rennen (kartenLinien.js)
const ORTE = {
  tuning: 'Teile, Lack und Felgen für dein Auto.', autohaus: 'Neue Autos ansehen und kaufen.', makler: 'Häuser und Garagen kaufen.', voss: 'Hier geht deine Lieferung für Voss weiter.',
  legal: 'Eine Lieferung abholen und zum Ziel bringen.', crime: 'Heiße Ware für die Mafia: mehr Geld, aber illegal.',
};
const NAMEN = { tuning: 'Tuning-Shop', autohaus: 'Autohaus', makler: 'Immobilienmakler', legal: 'Lieferauftrag', crime: 'Mafia-Auftrag', garage: 'Garage', voss: 'Lieferung für Voss', drag: 'Drag Club', bank: 'Bank', moebel: 'Möbelhaus', waffen: 'Waffenladen' };
const ART = { street: 'Straßenrennen', drag: 'Drag-Rennen', drift: 'Drift-Strecke' };

export class KartenSeite {
  // ctx: { el, box, ort() → { x, y, r } des Symbols im Kartenfenster, state, save(), fmt, symbol(kind) → Bild-Adresse, farbe(spot) → Linienfarbe, rennen(spot) → Daten, markers(), geaendert(), zu(),
  //        hinfahren(m), teleport(m) | null, garage(m) → { besitz, preis } }
  constructor(ctx) {
    this.c = ctx; this.liste = []; this.m = null;
    for (const el of [ctx.el, ctx.box]) el.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) this.klick(b.dataset.k, b.dataset.v); });
  }
  aus() { return (this.c.state.karteAus ||= []); }
  sichtbar(m) { return !GRUPPEN.some(([id, , , f]) => this.aus().includes(id) && f(m)); }
  linien() { return !this.aus().includes(LINIEN); }
  waehle(liste) { this.liste = liste; this.m = liste.length === 1 ? liste[0] : null; this.zeige(); this.c.box.scrollTop = 0; }
  klick(k, v) {
    const { c, m } = this;
    if (k === 'zu') return c.zu();
    if (k === 'weg') { this.liste = []; this.m = null; }
    if (k === 'liste') this.m = null;
    if (k === 'eins') this.m = this.liste[+v];
    if (k === 'filter') {
      const a = this.aus(), i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1);
      this.pruefe();
    }
    if (k === 'alle') { c.state.karteAus = v === '1' ? [] : [...GRUPPEN.map((g) => g[0]), LINIEN]; this.pruefe(); }
    if (k === 'hin') return c.hinfahren(m);
    if (k === 'tele') return c.teleport(m);
    this.zeige();
  }
  pruefe() { this.c.save(); this.liste = this.liste.filter((m) => this.sichtbar(m)); if (this.m && !this.sichtbar(this.m)) this.m = null; if (this.liste.length === 1) this.m = this.liste[0]; }
  name(m) { return m.spot ? m.spot.name : m.name || NAMEN[m.kind] || 'Ort'; }
  zeige() {
    const { c, liste, m } = this;
    let b = '', h = '<button class="mk-zu" data-k="zu">Karte schließen</button><div class="mk-tipp">Symbol antippen für Infos. Straße antippen setzt ein Ziel.</div>';
    if (m) b = m.spot ? this.rennKarte(m) : this.ortKarte(m);
    else if (liste.length) b = `<div class="mk-karte"><div class="mk-kopf"><b>Hier gibt es ${liste.length}</b><button data-k="weg" aria-label="Auswahl schließen">✕</button></div>
      ${liste.map((q, i) => `<button class="mk-eins" data-k="eins" data-v="${i}"><img src="${c.symbol(q.kind)}" alt="">${this.strich(q)}<span>${this.name(q)}</span>${q.spot?.ci != null ? classBadge(q.spot.ci) : ''}</button>`).join('')}</div>`;
    const alle = c.markers(), aus = this.aus();
    h += `<div class="mk-karte"><div class="mk-kopf"><b>Anzeigen</b><span><button data-k="alle" data-v="1">Alle</button><button data-k="alle" data-v="0">Keine</button></span></div><div class="mk-filter">`;
    for (const [id, name, sym, f] of GRUPPEN) {
      const n = alle.filter(f).length; if (!n) continue;
      h += `<button data-k="filter" data-v="${id}" class="${aus.includes(id) ? 'aus' : ''}" aria-pressed="${!aus.includes(id)}"><img src="${c.symbol(sym)}" alt=""><span>${name}</span><i>${n}</i></button>`;
    }
    if (alle.some((q) => q.spot)) h += `<button data-k="filter" data-v="${LINIEN}" class="${this.linien() ? '' : 'aus'}" aria-pressed="${this.linien()}"><i class="mk-bunt"></i><span>Rennlinien</span></button>`;
    c.el.innerHTML = h + '</div></div>';
    c.box.innerHTML = b; c.box.classList.toggle('hidden', !b);
    c.geaendert();   // zeichnet die Karte und setzt danach den Kasten (platz)
  }
  // Kasten neben das Symbol: rechts, sonst links, sonst darüber oder darunter; darf über den Kartenrand ragen, nie aus dem Fenster
  platz() {
    const { box } = this.c, P = this.liste.length && this.c.ort(this.m || this.liste[0]);
    if (!P || box.classList.contains('hidden')) return;
    const W = box.parentElement.clientWidth, H = box.parentElement.clientHeight, R = 8, g = P.r + 4;
    const w = box.offsetWidth, h = box.offsetHeight;
    const mitte = (v, s, S) => Math.max(R, Math.min(S - s - R, v - s / 2));
    let x, y;
    if (P.x + g + w + R <= W) { x = P.x + g; y = mitte(P.y, h, H); }
    else if (P.x - g - w >= R) { x = P.x - g - w; y = mitte(P.y, h, H); }
    else { x = mitte(P.x, w, W); y = P.y - g - h >= R ? P.y - g - h : Math.max(R, Math.min(H - h - R, P.y + g)); }
    box.style.left = Math.round(x) + 'px'; box.style.top = Math.round(y) + 'px';
  }
  // Farbe der Linie auf der Karte
  strich(m) { return m.spot ? `<i class="mk-linie" style="background:${this.c.farbe(m.spot)}"></i>` : ''; }
  kopf(m, unter) {
    return `<div class="mk-kopf"><img src="${this.c.symbol(m.kind)}" alt=""><div><b>${this.name(m)}</b>${this.strich(m)}<small>${unter}</small></div>
      <button data-k="${this.liste.length > 1 ? 'liste' : 'weg'}" aria-label="Zurück">${this.liste.length > 1 ? '‹' : '✕'}</button></div>`;
  }
  rennKarte(m) {
    const { c } = this, p = m.spot, R = c.rennen(p), km = p.len >= 1000 ? (p.len / 1000).toFixed(1).replace('.', ',') + ' km' : p.len + ' m';
    const arm = !c.state.infinite && c.state.money < R.einsatz;
    return `<div class="mk-karte ${m.kind}">` + this.kopf(m, `${m.kind === 'street' && p.laps > 1 ? 'Rundenrennen' : ART[m.kind]} · ${km}${p.laps > 1 ? ` · ${p.laps} Runden` : ''}`)
      + `<div class="mk-klasse${m.fremd ? ' falsch' : ''}"><span>Benötigt</span>${p.ci != null ? classBadge(p.ci) : '<b>alle</b>'}<span class="r">Du</span>${classBadge(R.meine)}</div>
      <div class="mk-geld"><span>Start <b${arm ? ' class="arm"' : ''}>${R.einsatz ? c.fmt(R.einsatz) + (R.bis ? ' bis ' + c.fmt(R.bis) : '') : 'gratis'}</b></span><span>${m.kind === 'drift' ? 'Gold' : 'Sieg'} <b class="plus">+${c.fmt(R.gewinn)}</b></span></div>`
      + (R.n ? `<div class="mk-autos"><b>${R.n} Teilnehmer</b>${R.autos ? '<br>' + R.autos : ''}</div>` : '')
      + '<button class="big" data-k="hin">Hinfahren</button></div>';
  }
  ortKarte(m) {
    const { c } = this, G = m.kind === 'garage' ? c.garage(m) : null;
    let h = '<div class="mk-karte">' + this.kopf(m, G ? (G.besitz ? 'Deine Garage' : `Zu verkaufen${G.preis ? ' · ' + c.fmt(G.preis) : ''}`) : NAMEN[m.kind] || '');
    if (ORTE[m.kind]) h += `<div class="mk-text">${ORTE[m.kind]}</div>`;
    const tele = G && G.besitz && c.state.infinite;
    if (tele) h += '<button class="big" data-k="tele">Hinteleportieren</button>';
    return h + `<button class="big${tele ? ' alt' : ''}" data-k="hin">Hinfahren</button></div>`;
  }
}
