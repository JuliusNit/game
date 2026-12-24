// Garage anpassen (Julius, 2026-12-23): Leiste wie beim Tuning (Boden, Wand, Beleuchtung, Interieur, Werkstatt), Objekte im
// gepunkteten Raster verschieben (rastet ein), Drehen (R), Haken = platzieren, X = ins Lager. Gekauft wird erst beim Haken.
import * as THREE from 'three';
import { ANPASSEN, itemById, familien, farbenVon, chipFarbe } from './garagenKatalog.js';
import { Raster, rechteck, hit } from './garagenRaster.js';
import { itemModell } from './garagenModelle.js';
import { buildStage } from './lift.js';
import { DECOR, lagerPlus } from './tuning.js';
import { icon } from './icons.js';

const $ = (id) => document.getElementById(id);

export class Anpassen {
  // o: { garage, renderer, state, g() = Daten der aktuellen Garage, save, neuBauen, spend, canAfford, fmt, toast, audio, render, panel(tab) }
  constructor(o) {
    Object.assign(this, o); this.offen = false; this.kat = this.sub = null; this.wahl = null; this.zug = null; this.bilder = new Map();
    const el = $('gv-hand');
    el.innerHTML = `<button class="pxbtn" id="gh-dreh" title="Drehen (R)">${icon('drehen')}</button><div><button class="pxbtn" id="gh-x" title="Ins Lager">${icon('kreuz')}</button><button class="pxbtn" id="gh-ok" title="Platzieren (Enter)">${icon('haken')}</button></div>`;
    $('gh-dreh').addEventListener('click', () => this.drehe()); $('gh-ok').addEventListener('click', () => this.platziere()); $('gh-x').addEventListener('click', () => this.insLager());
  }
  get hand() { return this.garage.edit; }

  start() { this.offen = false; this.kat = this.sub = this.wahl = null; }
  beenden() { this.abbrechen(true); if (this.probe) { this.probe = false; this.neuBauen(); } this.start(); }

  // neue Garage auspacken und aufräumen: was nicht (mehr) passt, kommt ins Lager
  auspacken(R, g) {
    if (!g) return 0;
    const gut = [], r = new Raster(R, gut, g.slots, g.orte ||= []); let weg = 0;
    // früher war die Bühne eine Ausbaustufe des Stellplatzes: jetzt ein eigenes Objekt darauf
    g.slots.forEach((lv, i) => { if (i && lv >= 2) { g.slots[i] = 1; const s = r.platz(i); if (s) g.items.push(r.raste('buehne3', s.x, s.z, s.r)); } });
    // erst die Bühnen (am Tor beginnend), dann der Rest in alter Reihenfolge
    const rang = (p) => (itemById(p.id).kind !== 'buehne' ? 1e6 : (r.aufPlatz(p) ? 1e3 : 0) + Math.hypot(p.x, p.z));
    for (const p of [...g.items].sort((a, b) => rang(a) - rang(b))) if (r.pruefe(p, gut)) { lagerPlus(this.state, p.id); weg++; } else gut.push(p);
    for (const id of g.neu || []) {
      const p = itemById(id).kind === 'buehne' && r.buehnen.length ? null : r.suche(id);
      if (p) gut.push(p); else lagerPlus(this.state, id);
    }
    delete g.neu; g.items = gut;
    return weg;
  }
  // Wohin mit dem nächsten Stellplatz? Platz des Gebäudes, sonst eine freie Stelle, null = nichts frei
  neuerPlatz(R, g) {
    const i = g.slots.length, r = new Raster(R, g.items, [...g.slots, 0], g.orte), s = new Raster(R, [], [...g.slots, 0]).platz(i); if (!s) return null;
    r.ohne = i; const p = { id: 'stellplatz', i, x: s.x, z: s.z, r: s.r };
    return r.pruefe(p) ? r.suche('stellplatz') : p;
  }
  // aus dem Menü „Stellplätze“: Platz i in die Hand nehmen
  platzSchieben(i) {
    this.start(); this.offen = true; this.garage.dekoZiel(); this.garage.setView('deko');
    const { x, z, r } = this.garage.raster.platz(i); this.greife({ id: 'stellplatz', i, x, z, r });
  }

  // ---------- Leiste ----------
  titel() {
    const e = this.hand; if (e) return e.grund ? e.grund : e.it.name + (e.it.farbe ? ' · ' + e.it.desc : '') + (this.quelle === 'kauf' ? ' · ' + this.fmt(e.it.price) : '');
    const k = ANPASSEN.find((c) => c.id === this.kat), s = k?.subs.find((q) => q[0] === this.sub);
    if (s?.[0] === 'buehnen') { const r = this.garage.raster; return `Hebebühnen · ${r.buehnen.length} von ${r.maxBuehnen}`; }
    return s ? s[1] : k ? k.name : this.offen ? 'Garage anpassen' : 'Garage';
  }
  leiste() {
    if (this.hand) return this.farbfelder();
    if (!this.offen) return [['autos', 'auto', 'Autos'], ['anpassen', 'sofa', 'Anpassen'], ['platz', 'garage', 'Stellplätze']].map(([a, ic, n]) => `<button class="pxbtn tile" data-ga="${a}">${icon(ic)}${n}</button>`).join('');
    const k = ANPASSEN.find((c) => c.id === this.kat), s = k?.subs.find((q) => q[0] === this.sub);
    if (!k) return ANPASSEN.map((c) => `<button class="pxbtn tile" data-gk="${c.id}">${icon(c.icon)}${c.name}</button>`).join('');
    if (!s) return k.subs.map(([id, n, ic]) => `<button class="pxbtn tile" data-gs="${id}">${icon(ic)}${n}</button>`).join('');
    if (s[3] === 'deko') return DECOR[s[0]].items.map((it, i) => {
      const own = this.state.decorOwned[s[0]].includes(i), inst = this.state.decor[s[0]] === i, w = this.wahl === i;
      return `<button class="pxbtn tile txt ${inst ? 'inst' : ''} ${w ? 'sel' : ''}" data-gd="${i}">${it.chip != null ? `<i class="belag" style="background:${chipFarbe(it)}"></i>` : icon(s[2])}<span>${it.name}</span><span class="pr">${inst ? 'DRIN' : own ? 'GEKAUFT' : w ? 'KAUFEN ' + this.fmt(it.price) : this.fmt(it.price)}</span></button>`;
    }).join('');
    const da = new Set(this.g().items.map((p) => itemById(p.id).fam)), L = this.state.lager || {};
    return familien(s[0]).map((x) => {
      const alle = farbenVon(x.id), n = alle.reduce((a, q) => a + (L[q.id] || 0), 0); if (!L[x.id]) x = alle.find((q) => L[q.id]) || x;
      return `<button class="pxbtn tile txt bild ${da.has(x.fam) ? 'inst' : ''}" data-gi="${x.id}">${this.img(x.id)}<span>${x.stufe ? 'Stufe ' + x.stufe + ': ' : ''}${x.name}${alle.length > 1 ? `<br>${alle.length} ${x.bildChip ? 'Motive' : 'Farben'}` : ''}</span><span class="pr">${n ? n + '× IM LAGER' : this.fmt(x.price)}</span></button>`;
    }).join('');
  }
  klick(b) {
    const d = b.dataset;
    if (d.ga === 'anpassen') { this.offen = true; this.garage.dekoZiel(); this.garage.setView('deko'); this.render(); return; }
    if (d.ga) { this.panel(d.ga === 'autos' ? 'car' : 'platz'); return; }
    if (d.gk) { this.kat = d.gk; this.render(); return; }
    if (d.gs) { this.sub = d.gs; this.wahl = null; this.render(); $('gv-bar').scrollLeft = 0; return; }
    if (d.gd != null) { this.belag(+d.gd); return; }
    if (d.gi) this.neu(d.gi);
    if (d.gf) this.faerbe(d.gf);
  }
  // Belag für den ganzen Raum: erstes Tippen zeigt ihn (gekaufte sind sofort drin), zweites Tippen kauft
  belag(i) {
    const k = this.sub, own = this.state.decorOwned[k].includes(i), it = DECOR[k].items[i];
    if (!own && this.wahl !== i) { this.wahl = i; this.probe = true; this.neuBauen({ [k]: i }); this.render(); return; }
    if (!own) { if (!this.spend(it.price)) { this.toast('Zu wenig Geld', '#e74c3c'); return; } this.state.decorOwned[k].push(i); this.audio.cash(); }
    else this.audio.partSwap('decor');
    this.state.decor[k] = i; this.wahl = null; this.probe = false; this.save(); this.neuBauen(); this.render();
  }

  // ---------- Objekt in der Hand ----------
  neu(id) {
    const it = itemById(id), n = this.state.lager?.[id] || 0, G = this.garage;
    if (!n && !this.canAfford(it.price)) { this.toast('Zu wenig Geld', '#e74c3c'); return; }
    this.herkunft = this.tausch = null;
    // alle Bühnen-Plätze der Garage belegt: die neue tauscht die am Tor
    const r0 = G.raster, voll = it.kind === 'buehne' && r0.buehnen.length >= r0.maxBuehnen, alt = voll && (r0.arbeit() || r0.buehnen[0]);
    if (alt) { this.tausch = alt; if (r0.maxBuehnen > 1) this.toast(`Alle ${r0.maxBuehnen} Bühnen stehen schon: getauscht wird die am Tor`, '#f39c12'); }
    if (alt) G.raster.items = this.g().items.filter((p) => p !== alt);
    let p = alt && !G.raster.pruefe({ ...alt, id }) ? { ...alt, id } : G.raster.suche(id, null, G.raster.items, (q) => G.imBild(q));
    if (!p) {
      p = G.mitteImBild(id);
      const grund = G.raster.pruefe(p); this.toast(grund === 'Decke zu niedrig' ? 'Decke zu niedrig für diese Bühne' : G.raster.suche(id) ? 'Hier ist kein Platz frei: verschieben oder Ansicht drehen' : 'Kein freier Platz: erst etwas wegräumen', '#f39c12');
    }
    this.inHand(p);
  }
  // aufgestelltes Objekt antippen = wieder in die Hand
  greife(p) {
    this.herkunft = p; this.tausch = null;
    const platz = p.id === 'stellplatz', mit = platz ? this.garage.raster.buehnen.find((q) => this.garage.raster.aufPlatz(q) === p.i) : null;   // Bühne auf dem Platz wandert mit
    this.garage.raster.items = this.g().items.filter((q) => q !== p && q !== mit);
    if (mit) this.garage.setLift();
    for (const m of this.garage.objekte.children) if (m.userData.p === p) { this.garage.objekte.remove(m); break; }
    this.inHand(p, mit);
  }
  // Die Kamera bleibt dabei stehen (Julius, 2026-12-24); drehen und zoomen nur von Hand
  inHand(p, mit) { this.garage.nimm(p, mit); if (!this.garage.frei) this.garage.setView('deko'); this.audio.partSwap('decor'); this.render(); }
  // Woher kommt das Objekt in der Hand? Aufgestellt und unverändert = kostet nichts, sonst Lager oder Kauf
  get quelle() { const e = this.hand; return !e ? null : this.herkunft?.id === e.id ? 'raum' : this.state.lager?.[e.id] ? 'lager' : 'kauf'; }
  // Farbfelder: dasselbe Objekt an derselben Stelle in anderer Farbe
  farbfelder() {
    const e = this.hand, l = farbenVon(e.id); if (l.length < 2) return '';
    return l.map((x) => { const n = this.state.lager?.[x.id]; return `<button class="pxbtn farbe ${x.id === e.id ? 'sel' : ''}" data-gf="${x.id}" title="${x.desc}">${x.bildChip ? this.img(x.id) : `<i style="background:${chipFarbe(x)}"></i>`}${n ? `<b>${n}</b>` : ''}</button>`; }).join('');
  }
  faerbe(id) {
    const e = this.hand, bar = $('gv-bar'), s = bar.scrollLeft; if (!e || e.id === id) return;
    this.garage.nimm({ ...e.p, id }); this.audio.partSwap('decor'); this.render(); bar.scrollLeft = s;
  }
  drehe() { if (this.garage.drehe()) this.render(); }
  platziere() {
    const e = this.hand; if (!e) return;
    if (e.grund) { this.toast(e.grund, '#e74c3c'); return; }
    const war = this.herkunft, neu = !war || war.id !== e.id;
    if (this.quelle === 'kauf') { if (!this.spend(e.it.price)) { this.toast('Zu wenig Geld', '#e74c3c'); return; } this.audio.cash(); }
    else if (this.quelle === 'lager') lagerPlus(this.state, e.id, -1);
    if (war && neu) lagerPlus(this.state, war.id);   // umgefärbt: die alte Farbe wandert ins Lager
    const g = this.g();
    if (e.it.kind === 'platz') {
      (g.orte ||= [])[e.p.i] = { x: e.p.x, z: e.p.z, r: e.p.r };
      g.items = [...this.garage.raster.items]; if (e.mit) { const r = new Raster(this.garage.R, [], g.slots, g.orte); g.items.push(r.raste(e.mit.id, e.p.x, e.p.z, e.p.r)); }
    } else {
      if (this.tausch) lagerPlus(this.state, this.tausch.id);
      g.items = [...this.garage.raster.items, { ...e.p }];
    }
    this.audio.partSwap('decor'); this.fertig(e.it);
  }
  insLager() {
    const e = this.hand; if (!e) return;
    if (!this.herkunft || e.it.kind === 'platz') { this.abbrechen(); return; }
    const g = this.g(); g.items = this.garage.raster.items; lagerPlus(this.state, this.herkunft.id);
    this.audio.partSwap('decor'); this.toast(`${itemById(this.herkunft.id).name} ins Lager gelegt`, '#f39c12'); this.fertig(e.it);
  }
  // alles bleibt, wie es war
  abbrechen(still = false) {
    if (!this.hand) return false;
    this.garage.lege(); this.garage.raster.items = this.g()?.items || []; this.garage.setObjekte(); this.garage.parkLage(); this.zug = null;
    if (!still) this.render();
    return true;
  }
  fertig(it) {
    this.garage.lege(); this.zug = null; const g = this.g();
    const umbau = it.kind === 'buehne' || it.kind === 'platz';
    if (umbau) { const n = this.auspacken(this.garage.R, g); if (n) this.toast(`${n} ${n === 1 ? 'Sache stand' : 'Sachen standen'} im Weg: jetzt im Lager`, '#f39c12'); }
    this.save();
    if (umbau || it.licht) this.neuBauen(); else { this.garage.raster.items = g.items; this.garage.setObjekte(); }
    this.render();
  }

  // ---------- Finger / Maus ----------
  norm(e) { return [e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2]; }
  runter(e) {
    if (!this.offen) return false;
    const [x, y] = this.norm(e); this.tipp = { x: e.clientX, y: e.clientY, weit: false };
    const h = this.hand; if (!h || !this.garage.trifft(x, y, true)) return false;
    const wand = h.it.kind === 'wand', z = this.garage.zeiger(x, y, wand), kl = (v) => Math.max(-3, Math.min(3, v));
    // Griff: Abstand Finger → Mitte merken, damit nichts springt
    this.zug = { id: e.pointerId, dx: 0, dy: 0 };
    if (z && !wand) { this.zug.dx = kl(h.p.x - z.x); this.zug.dy = kl(h.p.z - z.z); }
    if (z && wand && z.wall === h.p.wall) { this.zug.dx = h.p.a - z.a; this.zug.dy = h.p.y + h.it.h * 0.25 - z.y; }
    return true;
  }
  bewegt(e) {
    if (!this.zug || this.zug.id !== e.pointerId) return false;
    const h = this.hand; if (!h) return false;
    const [x, y] = this.norm(e); this.garage.ziehe(this.garage.zeiger(x, y, h.it.kind === 'wand'), this.zug.dx, this.zug.dy);
    const t = this.titel(); if ($('gv-title').textContent !== t) $('gv-title').textContent = t;
    $('gv').classList.toggle('stop', !!h.grund);
    return true;
  }
  // Antippen mit leichtem Wackeln: Ansicht noch nicht drehen
  wackelt(e) {
    const t = this.tipp; if (!this.offen || !t || t.weit) return false;
    t.weit = Math.hypot(e.clientX - t.x, e.clientY - t.y) > 8; return !t.weit;
  }
  hoch(e) {
    const war = this.zug; this.zug = null; if (war) return;
    if (!this.offen || this.hand || !this.tipp || Math.hypot(e.clientX - this.tipp.x, e.clientY - this.tipp.y) > 8) return;
    const p = this.garage.trifft(...this.norm(e)); if (p) this.greife(p);
  }
  taste(code) {
    if (!this.hand) return false;
    if (code === 'KeyR') this.drehe(); else if (code === 'Enter') this.platziere(); else if (code === 'Delete' || code === 'Backspace') this.insLager(); else if (code === 'Escape') this.abbrechen(); else return false;
    return true;
  }
  // Knöpfe rechts neben dem Objekt halten
  update() {
    const el = $('gv-hand'), e = this.hand; el.classList.toggle('hidden', !e); if (!e) return;
    const [a, b] = this.garage.box(e.p), v = new THREE.Vector3(), W = window.innerWidth, H = window.innerHeight; let r = -1, t = 9, lo = -9;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.x : a.x, i & 2 ? b.y : a.y, i & 4 ? b.z : a.z).project(this.garage.camera); if (v.z > 1) continue; r = Math.max(r, v.x); t = Math.min(t, -v.y); lo = Math.max(lo, -v.y); }
    const bw = el.offsetWidth || 130, bh = el.offsetHeight || 130;
    const x = Math.max(8, Math.min(W - bw - 10, (r + 1) / 2 * W + 14)), y = Math.max(76, Math.min(H - bh - 78, ((t + lo) / 2 + 1) / 2 * H - bh / 2));
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    $('gh-dreh').style.visibility = e.it.kind === 'wand' ? 'hidden' : 'visible'; $('gh-ok').classList.toggle('zu', !!e.grund);
  }

  // ---------- Vorschaubild eines Objekts ----------
  // sofort, wenn schon fotografiert; sonst nachladen (2 je Bild), damit lange Listen sofort aufgehen
  img(id, cls = '') {
    if (this.bilder.has(id)) return `<img class="${cls}" src="${this.bilder.get(id)}" alt="">`;
    if (!this.laedt) { this.laedt = true; setTimeout(() => this.nachladen(), 0); }
    return `<img class="${cls}" data-bild="${id}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="">`;
  }
  nachladen() {
    const l = [...document.querySelectorAll('img[data-bild]')]; if (!l.length) { this.laedt = false; return; }
    for (const m of l.slice(0, 2)) { m.src = this.bild(m.dataset.bild); delete m.dataset.bild; m.removeAttribute('data-bild'); }
    setTimeout(() => this.nachladen(), 16);
  }
  bild(id) {
    if (this.bilder.has(id)) return this.bilder.get(id);
    const N = 96, it = itemById(id), sc = new THREE.Scene(), R = this.renderer; let m;
    if (it.kind === 'buehne') { const L = buildStage(it, 1.8, 4); L.setHeight(L.max * 0.7); m = L.group; } else m = itemModell(id);
    sc.add(m, new THREE.AmbientLight(0xffffff, 1.5)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 3); sc.add(d);
    const bb = new THREE.Box3().setFromObject(m); if (it.kind === 'buehne') bb.min.y = 0;
    const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()).length() * 0.52;
    const cam = new THREE.OrthographicCamera(-s, s, s, -s, 0.1, 60), v = it.kind === 'wand' ? [0.35, 0.25, 1] : it.kind === 'teppich' ? [0.5, 1.6, 1] : [0.8, 0.75, 1];
    cam.position.set(c.x + v[0] * 12, c.y + v[1] * 12, c.z + v[2] * 12); cam.lookAt(c);
    const rt = new THREE.WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), col = new THREE.Color(), al = R.getClearAlpha(); R.getClearColor(col);
    if (it.kind === 'buehne') R.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.001)];
    R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px);
    R.setRenderTarget(null); R.setClearColor(col, al); R.clippingPlanes = []; rt.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, q = ((N - 1 - j) * N + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = 255 * Math.pow(px[q + k] / 255, 1 / 2.2); im.data[o + 3] = px[q + 3]; }
    x.putImageData(im, 0, 0); const u = cv.toDataURL(); this.bilder.set(id, u); return u;
  }
}
