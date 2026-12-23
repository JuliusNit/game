// Garagen-Katalog (Julius, 2026-12-23): alles, was man kaufen und im Raster aufstellen kann.
// Nur Daten und Regeln (kein Three.js). Modelle: garagenModelle.js, Raster/Belegung: garagenRaster.js.
// kind: 'boden' (steht auf dem Boden), 'teppich' (liegt, darf unter Möbeln und Auto liegen), 'wand', 'buehne'
// w × d = belegte Kacheln (1 × 1 m), h = Höhe in m; Wand: w × h in Wand-Kacheln (0,5 × 0,5 m)

export const WAND = 0.5;             // Kachel an der Wand (m)

const STOFFE = [['grau', 'Stoff grau', 1], ['leder', 'Leder schwarz', 2.2], ['rot', 'Leder rot', 2.4]];
export const ITEMS = [];
const add = (kat, sub, list) => { for (const x of list) ITEMS.push({ kat, sub, kind: 'boden', w: 1, d: 1, h: 1, ...x }); };

add('boden', 'teppiche', [
  { id: 'teppich_perser', name: 'Perserteppich', w: 3, d: 2, price: 450 },
  { id: 'teppich_rund', name: 'Runder Teppich', w: 2, d: 2, price: 220 },
  { id: 'teppich_grau', name: 'Hochflor grau', w: 3, d: 2, price: 300 },
  { id: 'teppich_ziel', name: 'Zielflaggen-Läufer', w: 1, d: 3, price: 180 },
  { id: 'teppich_gummi', name: 'Werkstattmatte', w: 2, d: 1, price: 90 },
].map((x) => ({ ...x, kind: 'teppich', h: 0.04 })));

add('wand', 'poster', [
  { id: 'poster1', name: 'Poster Rot', w: 2, h: 3, price: 60 }, { id: 'poster2', name: 'Poster Nacht', w: 2, h: 3, price: 60 },
  { id: 'poster3', name: 'Poster Grün', w: 2, h: 3, price: 60 }, { id: 'poster4', name: 'Poster Retro', w: 2, h: 3, price: 60 },
  { id: 'flagge', name: 'Zielflagge', w: 3, h: 2, price: 120 },
].map((x) => ({ ...x, kind: 'wand' })));
add('wand', 'wanddeko', [
  { id: 'neon_drift', name: 'Neonschild DRIFT', w: 4, h: 2, price: 650, licht: 0xff2bd6 },
  { id: 'uhr', name: 'Werkstatt-Uhr', w: 1, h: 1, price: 70 },
  { id: 'felgenwand', name: 'Felge an der Wand', w: 2, h: 2, price: 240 },
  { id: 'loescher', name: 'Feuerlöscher', w: 1, h: 2, price: 80 },
].map((x) => ({ ...x, kind: 'wand' })));

add('licht', 'stehlampen', [
  { id: 'lampe_schirm', name: 'Stehlampe Schirm', h: 1.7, price: 140, licht: 0xffcf8a },
  { id: 'lampe_bogen', name: 'Bogenlampe', h: 2.0, price: 320, licht: 0xffe2b0 },
  { id: 'lampe_led', name: 'LED-Säule', h: 1.6, price: 380, licht: 0x37d8ff },
  { id: 'lampe_bau', name: 'Baustrahler', h: 1.8, price: 160, licht: 0xfff6dc },
]);
add('licht', 'wandlampen', [
  { id: 'wandlampe', name: 'Wandlampe', w: 1, h: 1, price: 90, licht: 0xffcf8a },
  { id: 'wandroehre', name: 'Leuchtröhre', w: 3, h: 1, price: 150, licht: 0xeaf4ff },
].map((x) => ({ ...x, kind: 'wand' })));

add('interieur', 'sofas', STOFFE.flatMap(([f, n, k]) => [
  { id: 'sofa_mitte_' + f, name: 'Sofa gerade', price: 180 * k }, { id: 'sofa_links_' + f, name: 'Sofa Ende links', price: 210 * k },
  { id: 'sofa_rechts_' + f, name: 'Sofa Ende rechts', price: 210 * k }, { id: 'sofa_ecke_' + f, name: 'Sofa Ecke', price: 230 * k },
  { id: 'sofa_hocker_' + f, name: 'Hocker', h: 0.5, price: 110 * k },
].map((x) => ({ h: 0.9, ...x, price: Math.round(x.price / 10) * 10, desc: n, sofa: true, farbe: f }))).concat([{ id: 'couch_alt', name: 'Alte Couch', w: 2, h: 0.9, price: 250 }]));
add('interieur', 'tische', [
  { id: 'tisch_holz', name: 'Sofatisch Holz', h: 0.5, price: 120 }, { id: 'tisch_lang', name: 'Sofatisch lang', w: 2, h: 0.5, price: 220 },
  { id: 'tisch_reifen', name: 'Reifen-Tisch', h: 0.5, price: 160 }, { id: 'tisch_motor', name: 'V8-Glastisch', h: 0.6, price: 900 },
]);
add('interieur', 'fitness', [
  { id: 'hantelbank', name: 'Hantelbank', w: 1, d: 2, h: 1.15, price: 350 }, { id: 'rack', name: 'Kniebeugenständer', w: 3, h: 2.15, price: 800 },
  { id: 'boxsack', name: 'Boxsack', h: 2.2, price: 420 },
]);
add('interieur', 'deko', [
  { id: 'kuehlschrank', name: 'Kühlschrank', h: 1.8, price: 400 }, { id: 'fernseher', name: 'Fernseher + Board', w: 2, h: 1.4, price: 850 },
  { id: 'automat', name: 'Spielautomat', h: 1.85, price: 1200 }, { id: 'pflanze', name: 'Pflanze', h: 1.4, price: 60 },
]);

// Hebebühnen: stufe 1–5. raum = nötige Deckenhöhe (m), hub = Höhe der Auflage oben (m)
add('werkstatt', 'buehnen', [
  { id: 'buehne1', name: 'Wagenheber + Böcke', stufe: 1, w: 3, d: 6, hub: 0.45, raum: 2.1, price: 300, desc: 'Passt auch in niedrige Garagen.' },
  { id: 'buehne2', name: 'Scherenbühne', stufe: 2, w: 3, d: 6, hub: 0.9, raum: 2.7, price: 2200, desc: 'Schmal, hebt das Auto auf Hüfthöhe.' },
  { id: 'buehne3', name: 'Zwei-Säulen-Bühne', stufe: 3, w: 4, d: 6, hub: 1.35, raum: 3.4, price: 6500, desc: 'Räder und Unterboden frei.' },
  { id: 'buehne4', name: 'Vier-Säulen-Bühne', stufe: 4, w: 4, d: 6, hub: 1.5, raum: 3.4, price: 12000, desc: 'Auto steht auf Fahrschienen, für schwere Umbauten.' },
  { id: 'buehne5', name: 'Unterflur-Stempelbühne', stufe: 5, w: 3, d: 6, hub: 1.7, raum: 3.5, price: 24000, desc: 'Fährt aus dem Boden, keine Säulen im Weg.' },
].map((x) => ({ ...x, kind: 'buehne', h: x.stufe === 3 || x.stufe === 4 ? 3.3 : 0.2 })));
add('werkstatt', 'werkzeug', [
  { id: 'werkbank', name: 'Werkbank', w: 2, h: 1.05, price: 250 },
  { id: 'wagen', name: 'Werkzeugwagen', h: 1, price: 900 },
  { id: 'kompressor', name: 'Kompressor', h: 0.7, price: 1100 },
  { id: 'schweissgeraet', name: 'Schweißgerät', h: 1.4, price: 1600 },
  { id: 'presse', name: 'Werkstattpresse', h: 1.75, price: 1400 },
  { id: 'reifenmaschine', name: 'Reifenmaschine', h: 1.7, price: 1900 },
  { id: 'getriebeheber', name: 'Getriebeheber', h: 1.3, price: 1500 },
  { id: 'motorkran', name: 'Motorkran', w: 1, d: 2, h: 1.8, price: 2400 },
  { id: 'reifenstapel', name: 'Reifenstapel', h: 0.85, price: 120 },
  { id: 'fass', name: 'Ölfass', h: 0.9, price: 80 },
]);
add('werkstatt', 'wandwerkzeug', [
  { id: 'lochwand', name: 'Werkzeugwand', w: 4, h: 2, price: 700 },
  { id: 'schluessel', name: 'Schlüsselleiste', w: 2, h: 1, price: 150 },
  { id: 'schlauch', name: 'Schlauchtrommel', w: 1, h: 1, price: 220 },
].map((x) => ({ ...x, kind: 'wand' })));

const BY = new Map(ITEMS.map((x) => [x.id, x]));
export const itemById = (id) => BY.get(id);

// Leiste „Anpassen“: Kategorie → Unterkategorien. deko = Belag für den ganzen Raum (DECOR in tuning.js), sonst Objekte aus ITEMS
export const ANPASSEN = [
  { id: 'boden', name: 'Boden', icon: 'boden', subs: [['floor', 'Bodenbelag', 'boden', 'deko'], ['teppiche', 'Teppiche', 'teppich']] },
  { id: 'wand', name: 'Wand', icon: 'wand', subs: [['walls', 'Verkleidung', 'wand', 'deko'], ['poster', 'Poster', 'poster'], ['wanddeko', 'Wanddeko', 'uhr']] },
  { id: 'licht', name: 'Beleuchtung', icon: 'lampe', subs: [['light', 'Deckenlicht', 'lights', 'deko'], ['stehlampen', 'Stehlampen', 'lampe'], ['wandlampen', 'Wandlampen', 'lights']] },
  { id: 'interieur', name: 'Interieur', icon: 'sofa', subs: [['sofas', 'Sofas', 'sofa'], ['tische', 'Tische', 'tisch'], ['fitness', 'Fitness', 'hantel'], ['deko', 'Deko', 'pflanze']] },
  { id: 'werkstatt', name: 'Werkstatt', icon: 'tune', subs: [['buehnen', 'Hebebühnen', 'buehne'], ['werkzeug', 'Werkzeug', 'tune'], ['wandwerkzeug', 'Wandwerkzeug', 'wand']] },
];

// ---------- Was ein Tuningteil braucht: Bühnen-Stufe + Werkzeug in EINER Garage aufgestellt ----------
// it.tool (1–3 in tuning.js) = wie anspruchsvoll das Teil ist
const REGEL = {
  engine: { 2: [1, 'wagen', 'lochwand'], 3: [3, 'wagen', 'presse'] },
  intake: { 2: [0, 'wagen'], 3: [0, 'wagen', 'lochwand'] },
  turbo: { 2: [2, 'wagen'], 3: [3, 'wagen', 'schweissgeraet'] },
  nitro: { 2: [0, 'kompressor'], 3: [0, 'kompressor', 'schweissgeraet'] },
  exhaust: { 2: [2, 'schweissgeraet'], 3: [3, 'schweissgeraet'] },
  gearbox: { 2: [3, 'getriebeheber'], 3: [5, 'getriebeheber'] },
  suspension: { 2: [2, 'presse'], 3: [3, 'presse'] },
  arms: { 2: [3, 'presse'], 3: [4, 'presse'] },
  tires: { 2: [1, 'reifenmaschine'], 3: [1, 'reifenmaschine'] },
  rims: { 2: [1, 'reifenmaschine'], 3: [1, 'reifenmaschine'] },
  brakes: { 2: [1, 'wagen'], 3: [2, 'wagen', 'kompressor'] },
};
const SONST = { 2: [0, 'kompressor'], 3: [0, 'kompressor', 'lochwand'] };
export function bedarf(k, it) {
  const t = it?.tool || 1; if (t < 2) return { stufe: 0, werkzeug: [] };
  if (it.swap) return { stufe: 4, werkzeug: ['motorkran', 'wagen'] };
  const [stufe, ...werkzeug] = (REGEL[k] || SONST)[Math.min(3, t)];
  return { stufe: it.boost >= 0.7 || it.cboost >= 0.6 ? 5 : stufe, werkzeug };
}
// aufgestellt + noch nicht ausgepackt (g.neu, Garage seit dem Update nicht betreten)
const stehtIn = (g) => [...(g?.items || []).map((p) => p.id), ...(g?.neu || [])];
export const buehnenStufe = (g) => Math.max(0, ...stehtIn(g).map((id) => itemById(id)?.stufe || 0));
// was in Garage g für das Teil fehlt (leere Liste = alles da)
export function fehltIn(g, k, it) {
  const b = bedarf(k, it), da = new Set(stehtIn(g)), out = [];
  if (b.stufe && buehnenStufe(g) < b.stufe) out.push('Bühne Stufe ' + b.stufe);
  for (const id of b.werkzeug) if (!da.has(id)) out.push(itemById(id).name);
  return out;
}
export function bedarfText(k, it) { const b = bedarf(k, it); return [b.stufe ? 'Bühne Stufe ' + b.stufe : '', ...b.werkzeug.map((id) => itemById(id).name)].filter(Boolean).join(', '); }

// Alte Einrichtung (Stufen je Kategorie) → Objekte. Der Raum ist beim Laden noch nicht bekannt: g.neu = beim nächsten Betreten
// automatisch aufstellen, was nicht passt, kommt ins Lager (state.lager)
export function altZuNeu(decor = {}, owned = {}, buehne = true) {
  const top = (k) => Math.max(decor[k] || 0, ...(owned[k] || [0])), neu = [buehne ? 'buehne3' : 'buehne1', 'werkbank'], lager = [];
  const t = top('tool');
  if (t >= 1) neu.push('lochwand', 'wagen');
  if (t >= 1) lager.push('reifenmaschine', 'schweissgeraet');
  if (t >= 2) { neu.push('kompressor', 'reifenstapel', 'fass'); lager.push('presse', 'getriebeheber', 'motorkran', 'buehne5'); }
  if (decor.poster >= 1) neu.push('poster1');
  if (decor.poster >= 2) neu.push('poster2', 'poster3', 'poster4'); else if (top('poster') >= 2) lager.push('poster2', 'poster3', 'poster4');
  if (decor.sofa === 1) neu.push('couch_alt'); else if (top('sofa') >= 1) lager.push('couch_alt');
  const leder = ['sofa_links_leder', 'sofa_rechts_leder', 'tisch_lang'];
  if (decor.sofa === 2) neu.push(...leder); else if (top('sofa') >= 2) lager.push(...leder);
  if (decor.gym >= 1) neu.push('hantelbank'); else if (top('gym') >= 1) lager.push('hantelbank');
  if (decor.gym >= 2) neu.push('rack', 'boxsack'); else if (top('gym') >= 2) lager.push('rack', 'boxsack');
  return { neu, lager };
}
