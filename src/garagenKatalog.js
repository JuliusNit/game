// Garagen-Katalog (Julius, 2026-12-23): alles, was man kaufen und im Raster aufstellen kann.
// Nur Daten und Regeln (kein Three.js). Modelle: garagenModelle.js, Raster/Belegung: garagenRaster.js.
// kind: 'boden' (steht auf dem Boden), 'teppich' (liegt, darf unter Möbeln und Auto liegen), 'wand', 'buehne'
// w × d = belegte Kacheln (1 × 1 m), h = Höhe in m; Wand: w × h in Wand-Kacheln (0,5 × 0,5 m)

export const WAND = 0.5;             // Kachel an der Wand (m)

// ---------- Farben ----------
// Schlüssel: [Name, Farbe, leuchtet?]. Ein Objekt gibt es in mehreren Farben (= eigene id je Farbe, gleiche Familie „fam“)
export const FARBEN = {
  grau: ['Grau', 0x6d737b], hellgrau: ['Hellgrau', 0xa9a6a0], leder: ['Schwarz', 0x242427], weiss: ['Weiß', 0xe4e2dc], beige: ['Beige', 0xc2ab86], cognac: ['Cognac', 0xa35a2a], braun: ['Braun', 0x6b4630],
  rot: ['Rot', 0x9c2626], weinrot: ['Weinrot', 0x641a26], orange: ['Orange', 0xd9702a], gelb: ['Gelb', 0xe0ac2b], gruen: ['Grün', 0x2f6b3c], oliv: ['Oliv', 0x6f7440], mint: ['Mint', 0x8cc7a8], tuerkis: ['Türkis', 0x1f8f8a],
  hellblau: ['Hellblau', 0x78a7cf], blau: ['Blau', 0x2f5d9e], navy: ['Navy', 0x1f2f4d], lila: ['Lila', 0x6a3f8f], rosa: ['Rosa', 0xd98aa5],
  eiche: ['Eiche', 0xb98a52], nuss: ['Nussbaum', 0x5e3e24], holz: ['Holz', 0x7a5230], kirsche: ['Kirsche', 0x8a4025], ebenholz: ['Ebenholz', 0x2b211b], weissholz: ['Holz weiß', 0xd8d4c9],
  marmor: ['Marmor weiß', 0xdcdcda], marmorschwarz: ['Marmor schwarz', 0x2a2c30], beton: ['Beton', 0x8b8d8e], chrom: ['Chrom', 0xb4babf], gold: ['Messing', 0xc79a4b], kupfer: ['Kupfer', 0xb0673c],
  warm: ['Warmweiß', 0xffcf8a, 1], kalt: ['Kaltweiß', 0xeaf4ff, 1], cyan: ['Cyan', 0x37d8ff, 1], pink: ['Pink', 0xff2bd6, 1], lrot: ['Rotlicht', 0xff3b30, 1], lgruen: ['Grünlicht', 0x4dff6a, 1], lorange: ['Orangelicht', 0xff9a2b, 1], llila: ['Violett', 0x9b5cff, 1], lblau: ['Blaulicht', 0x3f7fff, 1], lgelb: ['Gelblicht', 0xffe14d, 1],
};
const STOFF = ['grau', 'hellgrau', 'leder', 'weiss', 'beige', 'cognac', 'braun', 'rot', 'weinrot', 'orange', 'gelb', 'gruen', 'oliv', 'mint', 'tuerkis', 'hellblau', 'blau', 'navy', 'lila', 'rosa'];
const LACK = ['rot', 'orange', 'gelb', 'gruen', 'mint', 'tuerkis', 'blau', 'navy', 'lila', 'rosa', 'leder', 'grau', 'weiss'];
const HOLZ = ['holz', 'eiche', 'nuss', 'kirsche', 'ebenholz', 'weissholz'];
const PLATTE = [...HOLZ, 'marmor', 'marmorschwarz', 'beton'];
const METALL = ['chrom', 'leder', 'gold', 'kupfer', 'weiss'];
const LICHT = ['cyan', 'pink', 'warm', 'kalt', 'lrot', 'lorange', 'lgelb', 'lgruen', 'lblau', 'llila'];

export const ITEMS = [];
// Eine Familie: b = gemeinsame Daten, farben = Schlüssel aus FARBEN. std = Farbe, die die schlichte id b.id behält (alte Spielstände);
// ohne std heißt jede Farbe b.id + '_' + Schlüssel. b.m = Modell (sonst b.id), b.um = { Palettennummer: 0 Farbe | 1 heller | 2 dunkler }
const fam = (kat, sub, b, farben = [''], std = farben[0]) => {
  for (const f of [...new Set([std, ...farben])].filter((x) => x != null)) {
    const F = FARBEN[f];
    ITEMS.push({ kat, sub, kind: 'boden', w: 1, d: 1, h: 1, m: b.id, ...b, id: f === std ? b.id : b.id + '_' + f, fam: b.id, farbe: f || null, desc: b.desc || F?.[0] || '', ...(b.licht === true ? { licht: F[1] } : {}) });
  }
};

// Gekaufter Stellplatz: lässt sich wie ein Objekt verschieben ({ id, i = Nummer, x, z, r }), steht aber in keiner Liste
ITEMS.push({ kat: '', sub: '', kind: 'platz', id: 'stellplatz', fam: 'stellplatz', m: '', name: 'Stellplatz', w: 3, d: 6, h: 0.1, price: 0, farbe: null, desc: '' });

// ---------- Boden ----------
const tep = (b, farben, std) => fam('boden', 'teppiche', { kind: 'teppich', h: 0.04, ...b }, farben, std);
const PERSER = ['weinrot', 'blau', 'gruen', 'leder', 'cognac', 'lila', 'beige'];
tep({ id: 'teppich_perser_s', m: 'perser', name: 'Perser klein', w: 2, d: 1, price: 180 }, PERSER);
tep({ id: 'teppich_perser', m: 'perser', name: 'Perserteppich', w: 3, d: 2, price: 450 }, PERSER);
tep({ id: 'teppich_perser_l', m: 'perser', name: 'Perser groß', w: 4, d: 3, price: 900 }, PERSER);
tep({ id: 'teppich_rund_s', m: 'rund', name: 'Rund klein', price: 90 }, STOFF, 'blau');
tep({ id: 'teppich_rund', m: 'rund', name: 'Runder Teppich', w: 2, d: 2, price: 220 }, STOFF, 'blau');
tep({ id: 'teppich_rund_l', m: 'rund', name: 'Rund groß', w: 3, d: 3, price: 420 }, STOFF, 'blau');
tep({ id: 'teppich_grau_s', m: 'flor', name: 'Hochflor klein', w: 2, d: 1, price: 120 }, STOFF, 'hellgrau');
tep({ id: 'teppich_grau', m: 'flor', name: 'Hochflor', w: 3, d: 2, price: 300 }, STOFF, 'hellgrau');
tep({ id: 'teppich_grau_l', m: 'flor', name: 'Hochflor groß', w: 4, d: 3, price: 620 }, STOFF, 'hellgrau');
tep({ id: 'teppich_streifen', m: 'streifen', name: 'Streifen', w: 3, d: 2, price: 260 }, STOFF, 'orange');
tep({ id: 'teppich_rauten', m: 'rauten', name: 'Rauten', w: 3, d: 2, price: 320 }, STOFF, 'weiss');
tep({ id: 'teppich_retro', m: 'retro', name: 'Retro-Bögen', w: 3, d: 2, price: 380 }, ['orange', 'tuerkis', 'lila', 'rot', 'gruen']);
tep({ id: 'teppich_ziel', m: 'ziel', name: 'Zielflaggen-Läufer', w: 1, d: 3, price: 180 }, ['rot', 'gelb', 'blau', 'gruen', 'lila']);
tep({ id: 'teppich_ziel_l', m: 'ziel', name: 'Zielflagge groß', w: 3, d: 2, price: 340 }, ['rot', 'gelb', 'blau', 'gruen', 'lila']);
tep({ id: 'teppich_strasse', m: 'strasse', name: 'Straßen-Teppich', w: 3, d: 2, price: 240, desc: 'Rundkurs zum Spielen' });
tep({ id: 'teppich_felge', m: 'felge', name: 'Felgen-Teppich', w: 2, d: 2, price: 260 }, METALL);
tep({ id: 'teppich_gummi', m: 'gummi', name: 'Werkstattmatte', w: 2, d: 1, price: 90 }, ['gelb', 'rot', 'blau', 'leder']);
tep({ id: 'teppich_gummi_l', m: 'gummi', name: 'Werkstattmatte groß', w: 3, d: 2, price: 210 }, ['gelb', 'rot', 'blau', 'leder']);

// ---------- Wand ----------
const wand = (sub, b, farben, std) => fam('wand', sub, { kind: 'wand', ...b }, farben, std);
[['poster1', 'Auto Lila', 0xa05bc0], ['poster2', 'Auto Rot', 0xe74c3c], ['poster3', 'Auto Orange', 0xf39c12], ['poster4', 'Auto Grün', 0x1abc9c]].forEach(([id, n, chip]) => ITEMS.push({ kat: 'wand', sub: 'poster', kind: 'wand', w: 2, d: 1, h: 3, m: id, id, fam: 'poster1', farbe: id, chip, name: 'Poster Auto', desc: n, price: 60 }));
const PF = ['orange', 'lila', 'tuerkis', 'rot', 'blau', 'gruen', 'rosa', 'leder'];
for (const [k, n] of [['sonne', 'Sonnenuntergang'], ['berg', 'Passstraße'], ['stadt', 'Skyline'], ['kolben', 'Kolben'], ['turbo', 'Turbolader'], ['spur', 'Driftspuren']]) {
  wand('poster', { id: 'poster_' + k, m: 'motiv', motiv: k, name: 'Poster ' + n, w: 2, h: 3, price: 60 }, PF);
  wand('poster', { id: 'poster_' + k + '_l', m: 'motiv', motiv: k, name: n + ' XL', w: 4, h: 3, price: 160 }, PF);
}
const FLAGGEN = [['ziel', 'Zielflagge'], ['de', 'Deutschland'], ['it', 'Italien'], ['fr', 'Frankreich'], ['jp', 'Japan'], ['se', 'Schweden'], ['es', 'Spanien'], ['at', 'Österreich'], ['pl', 'Polen']];
for (const [id, name, w, h, price] of [['flagge', 'Flagge', 3, 2, 120], ['flagge_l', 'Flagge groß', 5, 3, 240]]) for (const [f, n] of FLAGGEN) ITEMS.push({ kat: 'wand', sub: 'poster', kind: 'wand', w, d: 1, h, m: 'flagge', id: f === 'ziel' ? id : id + '_' + f, fam: id, farbe: f, bildChip: true, name, desc: n, price });

for (const [t, w, price] of [['DRIFT', 4, 650], ['RACE', 4, 600], ['TURBO', 4, 650], ['GARAGE', 5, 750], ['OPEN', 4, 550]]) wand('neon', { id: 'neon_' + t.toLowerCase(), m: 'neon', text: t, name: 'Neon ' + t, w, h: 2, price, licht: true }, LICHT, 'pink');
wand('neon', { id: 'neon_drift_l', m: 'neon', text: 'DRIFT', name: 'Neon DRIFT groß', w: 6, h: 3, price: 1200, licht: true }, LICHT, 'pink');
wand('neon', { id: 'neon_blitz', m: 'neonform', form: 'blitz', name: 'Neon Blitz', w: 2, h: 3, price: 420, licht: true }, LICHT, 'lgelb');
wand('neon', { id: 'neon_herz', m: 'neonform', form: 'herz', name: 'Neon Herz', w: 2, h: 2, price: 380, licht: true }, LICHT, 'lrot');
wand('neon', { id: 'neon_auto', m: 'neonform', form: 'auto', name: 'Neon Auto', w: 4, h: 2, price: 700, licht: true }, LICHT, 'cyan');
wand('wanddeko', { id: 'uhr', name: 'Werkstatt-Uhr', w: 1, h: 1, price: 70 }, LACK);
wand('wanddeko', { id: 'uhr_l', m: 'uhr', name: 'Bahnhofsuhr', w: 2, h: 2, price: 190 }, LACK, 'leder');
const FELGE = ['chrom', 'leder', 'gold', 'kupfer', 'weiss', 'rot', 'blau', 'gruen'];
wand('wanddeko', { id: 'felgenwand', m: 'felge5', name: 'Felge 5 Speichen', w: 2, h: 2, price: 240 }, FELGE);
wand('wanddeko', { id: 'felgenwand_kreuz', m: 'felge5', arme: 10, name: 'Felge Kreuzspeiche', w: 2, h: 2, price: 280 }, FELGE);
wand('wanddeko', { id: 'felgenwand_turbo', m: 'felge5', arme: 0, name: 'Turbofan-Felge', w: 2, h: 2, price: 320 }, FELGE, 'weiss');
wand('wanddeko', { id: 'wandregal', name: 'Wandregal Pokale', w: 2, h: 1, price: 180 }, HOLZ);
wand('wanddeko', { id: 'wandregal_l', m: 'wandregal', name: 'Wandregal lang', w: 4, h: 1, price: 320 }, HOLZ);
wand('wanddeko', { id: 'spiegel', name: 'Spiegel', w: 1, h: 2, price: 110 }, METALL, 'gold');
wand('wanddeko', { id: 'loescher', name: 'Feuerlöscher', w: 1, h: 2, price: 80 });

// ---------- Licht ----------
const lampe = (b, farben, std) => fam('licht', 'stehlampen', b, farben, std);
const SCHIRM = ['warm', 'kalt', 'lrot', 'lorange', 'lgruen', 'lblau', 'llila'];
lampe({ id: 'lampe_schirm', name: 'Stehlampe Schirm', h: 1.7, price: 140, licht: true }, SCHIRM);
lampe({ id: 'lampe_schirm_s', m: 'lampe_schirm', name: 'Schirmlampe klein', h: 1.0, price: 90, licht: true }, SCHIRM);
lampe({ id: 'lampe_dreibein', name: 'Dreibein-Lampe', h: 1.6, price: 260, licht: 0xffcf8a }, HOLZ, 'eiche');
lampe({ id: 'lampe_bogen', name: 'Bogenlampe', h: 2.0, price: 320, licht: 0xffe2b0 }, METALL);
lampe({ id: 'lampe_kugel_s', m: 'lampe_kugel', name: 'Kugelleuchte klein', h: 0.5, price: 110, licht: true }, LICHT, 'warm');
lampe({ id: 'lampe_kugel', name: 'Kugelleuchte groß', h: 0.85, price: 220, licht: true }, LICHT, 'warm');
lampe({ id: 'lampe_led', name: 'LED-Säule', h: 1.6, price: 380, licht: true }, LICHT);
lampe({ id: 'lampe_led_s', m: 'lampe_led', name: 'LED-Säule klein', h: 0.9, price: 220, licht: true }, LICHT);
lampe({ id: 'lampe_lava', name: 'Lavalampe XXL', h: 1.2, price: 290, licht: true }, LICHT, 'lorange');
lampe({ id: 'lampe_bau', name: 'Baustrahler', h: 1.8, price: 160, licht: 0xfff6dc, um: { 42: 0 } }, ['gelb', 'rot', 'orange', 'blau', 'gruen', 'leder']);
const wl = (b, farben, std) => fam('licht', 'wandlampen', { kind: 'wand', ...b }, farben, std);
wl({ id: 'wandlampe', name: 'Wandlampe', w: 1, h: 1, price: 90, licht: 0xffcf8a, um: { 39: 0 } }, ['grau', ...METALL, 'rot', 'gruen']);
wl({ id: 'wandroehre_s', m: 'wandroehre', name: 'Leuchtröhre kurz', w: 2, h: 1, price: 100, licht: true }, LICHT, 'kalt');
wl({ id: 'wandroehre', name: 'Leuchtröhre', w: 3, h: 1, price: 150, licht: true }, LICHT, 'kalt');
wl({ id: 'wandroehre_l', m: 'wandroehre', name: 'Leuchtröhre lang', w: 5, h: 1, price: 240, licht: true }, LICHT, 'kalt');
wl({ id: 'wandring', name: 'LED-Ring', w: 2, h: 2, price: 260, licht: true }, LICHT);
wl({ id: 'wandring_l', m: 'wandring', name: 'LED-Ring groß', w: 3, h: 3, price: 420, licht: true }, LICHT);

// ---------- Interieur ----------
// Sofas: drei Designs, jedes als Einzelteile (1 × 1 m, nahtlos) und als fertiges Sofa
for (const [stil, sub, n, pre, k] of [['modern', 'sofas', 'Sofa', 'sofa_', 1], ['lounge', 'lounge', 'Lounge', 'lounge_', 1.5], ['chester', 'chester', 'Chesterfield', 'chester_', 2.4]]) {
  const p = (x) => Math.round(x * k / 10) * 10, s = (b) => fam('interieur', sub, { m: 'sofa', stil, h: 0.9, ...b }, STOFF, stil === 'modern' ? null : undefined);
  for (const [art, name, price] of [['mitte', 'gerade', 180], ['links', 'Ende links', 210], ['rechts', 'Ende rechts', 210], ['ecke', 'Ecke', 230], ['hocker', 'Hocker', 110]]) s({ id: pre + art, art, name: n + ' ' + name, price: p(price), sofa: true, ...(art === 'hocker' ? { h: 0.5 } : {}) });
  s({ id: pre + 'liege', art: 'liege', name: n + ' Liege', d: 2, price: p(380) });
  s({ id: pre + 'sessel', art: 'sessel', name: n + ' Sessel', price: p(260) });
  s({ id: pre + 'zwei', art: 'fertig', name: n + ' Zweisitzer', w: 2, price: p(440) });
  s({ id: pre + 'drei', art: 'fertig', name: n + ' Dreisitzer', w: 3, price: p(620) });
}
const sitz = (b, farben, std) => fam('interieur', 'stuehle', b, farben, std);
sitz({ id: 'couch_alt', name: 'Alte Couch', w: 2, h: 0.9, price: 250, um: { 19: 0, 40: 2 } }, STOFF, 'braun');
sitz({ id: 'ohrensessel', name: 'Ohrensessel', h: 1.1, price: 380 }, STOFF, 'gruen');
sitz({ id: 'sitzsack', name: 'Sitzsack', h: 0.8, price: 120 }, STOFF, 'rot');
sitz({ id: 'rennsitz', name: 'Rennsitz-Sessel', h: 1.15, price: 540 }, STOFF, 'rot');
sitz({ id: 'buerostuhl', name: 'Gaming-Stuhl', h: 1.3, price: 320 }, STOFF, 'rot');
sitz({ id: 'stuhl', name: 'Holzstuhl', h: 0.9, price: 70 }, HOLZ);
sitz({ id: 'stuhl_polster', name: 'Polsterstuhl', h: 0.9, price: 110 }, STOFF, 'tuerkis');
sitz({ id: 'barhocker', name: 'Barhocker', h: 0.8, price: 90 }, STOFF, 'rot');
sitz({ id: 'rollhocker', name: 'Werkstatt-Rollhocker', h: 0.5, price: 80 }, STOFF, 'leder');

const tisch = (b, farben, std) => fam('interieur', 'tische', { h: 0.5, ...b }, farben, std);
tisch({ id: 'tisch_holz', m: 'klassik', name: 'Holztisch', price: 120 }, PLATTE);
tisch({ id: 'tisch_lang', m: 'klassik', name: 'Holztisch lang', w: 2, price: 220 }, PLATTE, 'nuss');
tisch({ id: 'tisch_gross', m: 'klassik', name: 'Holztisch groß', w: 2, d: 2, price: 360 }, PLATTE, 'nuss');
tisch({ id: 'tisch_rund', m: 'rundtisch', name: 'Rundtisch', price: 140 }, PLATTE, 'marmor');
tisch({ id: 'tisch_rund_l', m: 'rundtisch', name: 'Rundtisch groß', w: 2, d: 2, price: 340 }, PLATTE, 'marmor');
tisch({ id: 'tisch_industrie', m: 'industrie', name: 'Industrie-Tisch', price: 170 }, PLATTE, 'eiche');
tisch({ id: 'tisch_industrie_l', m: 'industrie', name: 'Industrie-Tisch lang', w: 2, price: 290 }, PLATTE, 'eiche');
tisch({ id: 'tisch_glas', m: 'glastisch', name: 'Glastisch', price: 190 }, METALL);
tisch({ id: 'tisch_glas_l', m: 'glastisch', name: 'Glastisch lang', w: 2, price: 330 }, METALL);
tisch({ id: 'tisch_palette', m: 'palette', name: 'Paletten-Tisch', price: 60 }, [...HOLZ, ...LACK], 'eiche');
tisch({ id: 'tisch_palette_l', m: 'palette', name: 'Paletten-Tisch lang', w: 2, price: 100 }, [...HOLZ, ...LACK], 'eiche');
tisch({ id: 'tisch_block', m: 'blocktisch', name: 'Würfeltisch', price: 150 }, [...LACK, 'beton', 'marmor', 'marmorschwarz'], 'beton');
tisch({ id: 'tisch_block_l', m: 'blocktisch', name: 'Blocktisch lang', w: 2, price: 260 }, [...LACK, 'beton', 'marmor', 'marmorschwarz'], 'beton');
tisch({ id: 'tisch_stamm', m: 'stamm', name: 'Baumstamm-Tisch', price: 160 }, HOLZ, 'eiche');
tisch({ id: 'tisch_niere', m: 'niere', name: 'Nierentisch', w: 2, price: 240 }, [...HOLZ, ...LACK], 'mint');
tisch({ id: 'tisch_reifen', name: 'Reifen-Tisch', price: 160, um: { 58: 0 } }, ['weiss', ...HOLZ, ...LACK], 'weiss');
tisch({ id: 'tisch_motor', name: 'V8-Glastisch', h: 0.6, price: 900, um: { 18: 0 } }, LACK);
const hoch = (b, farben, std) => fam('interieur', 'esstische', { h: 0.8, ...b }, farben, std);
hoch({ id: 'ess_klassik', m: 'klassik', name: 'Esstisch', w: 2, price: 320 }, PLATTE, 'eiche');
hoch({ id: 'ess_klassik_l', m: 'klassik', name: 'Esstisch lang', w: 3, price: 480 }, PLATTE, 'eiche');
hoch({ id: 'ess_industrie', m: 'industrie', name: 'Industrie-Esstisch', w: 2, price: 380 }, PLATTE, 'nuss');
hoch({ id: 'ess_industrie_l', m: 'industrie', name: 'Industrie-Tafel', w: 4, price: 720 }, PLATTE, 'nuss');
hoch({ id: 'ess_rund', m: 'rundtisch', name: 'Runder Esstisch', w: 2, d: 2, price: 420 }, PLATTE, 'eiche');
hoch({ id: 'bistro', m: 'rundtisch', name: 'Stehtisch', h: 1.1, price: 160 }, [...PLATTE, ...LACK], 'ebenholz');
hoch({ id: 'schreibtisch', name: 'Schreibtisch + PC', w: 2, h: 1.3, price: 950 }, [...HOLZ, 'leder', 'weiss'], 'ebenholz');
hoch({ id: 'theke', name: 'Theke', w: 2, h: 1.3, price: 600 }, [...HOLZ, ...LACK], 'nuss');
hoch({ id: 'theke_l', m: 'theke', name: 'Theke lang', w: 3, h: 1.3, price: 850 }, [...HOLZ, ...LACK], 'nuss');

const fit = (b, farben, std) => fam('interieur', 'fitness', b, farben, std);
fit({ id: 'hantelbank', name: 'Hantelbank', d: 2, h: 1.15, price: 350, um: { 22: 0 } }, STOFF, 'blau');
fit({ id: 'rack', name: 'Kniebeugenständer', w: 3, h: 2.15, price: 800, um: { 17: 0 } }, ['chrom', ...LACK]);
fit({ id: 'boxsack', name: 'Boxsack', h: 2.2, price: 420, um: { 23: 0 } }, STOFF, 'rot');
fit({ id: 'hantelregal', name: 'Hantelregal', w: 2, h: 0.9, price: 480 }, LACK, 'leder');
fit({ id: 'laufband', name: 'Laufband', d: 2, h: 1.4, price: 1100 }, LACK, 'leder');
const spiel = (b, farben, std) => fam('interieur', 'spiele', b, farben, std);
spiel({ id: 'automat', name: 'Spielautomat', h: 1.85, price: 1200, um: { 57: 0 } }, LACK, 'blau');
spiel({ id: 'billard', name: 'Billardtisch', w: 3, d: 2, h: 0.95, price: 2400 }, ['gruen', 'blau', 'rot', 'lila', 'leder', 'tuerkis']);
spiel({ id: 'kicker', name: 'Tischkicker', w: 2, h: 1, price: 750 }, [...HOLZ, ...LACK], 'nuss');
spiel({ id: 'musikbox', name: 'Jukebox', h: 1.6, price: 1800 }, LACK);
const deko = (b, farben, std) => fam('interieur', 'deko', b, farben, std);
deko({ id: 'kuehlschrank', name: 'Kühlschrank', h: 1.8, price: 400, um: { 18: 0 } }, LACK);
deko({ id: 'kuehlschrank_s', m: 'minibar', name: 'Minibar', h: 0.9, price: 210 }, LACK);
deko({ id: 'fernseher', m: 'fernseher', name: 'Fernseher + Board', w: 2, h: 1.4, price: 850, um: { 29: 2, 16: 0 } }, [...HOLZ, 'leder', 'weiss']);
deko({ id: 'fernseher_l', m: 'kino', name: 'Großbild-Fernseher', w: 3, h: 1.8, price: 1900 }, [...HOLZ, 'leder', 'weiss'], 'ebenholz');
deko({ id: 'regal', name: 'Regal', h: 1.9, price: 190 }, [...HOLZ, 'leder', 'weiss']);
deko({ id: 'regal_l', m: 'regal', name: 'Regal breit', w: 2, h: 1.9, price: 340 }, [...HOLZ, 'leder', 'weiss']);
deko({ id: 'regal_s', m: 'regal', name: 'Sideboard', w: 2, h: 0.8, price: 220 }, [...HOLZ, 'leder', 'weiss']);
deko({ id: 'pflanze', name: 'Palme', h: 1.2, price: 60, um: { 61: 0 } }, ['kupfer', ...LACK]);
deko({ id: 'kaktus', name: 'Kaktus', h: 1.3, price: 70 }, ['kupfer', ...LACK]);
deko({ id: 'busch', name: 'Zimmerbusch', h: 0.9, price: 50 }, ['kupfer', ...LACK], 'weiss');

// ---------- Werkstatt ----------
// Hebebühnen: stufe 1–5. raum = nötige Deckenhöhe (m), hub = Höhe der Auflage oben (m)
for (const [b, std] of [
  [{ id: 'buehne1', name: 'Wagenheber + Böcke', stufe: 1, w: 3, d: 6, hub: 0.45, raum: 2.1, price: 300, desc: 'Passt auch in niedrige Garagen.' }, 'rot'],
  [{ id: 'buehne2', name: 'Scherenbühne', stufe: 2, w: 3, d: 6, hub: 0.9, raum: 2.7, price: 2200, desc: 'Schmal, hebt das Auto auf Hüfthöhe.' }, null],
  [{ id: 'buehne3', name: 'Zwei-Säulen-Bühne', stufe: 3, w: 4, d: 6, hub: 1.35, raum: 3.4, price: 6500, desc: 'Räder und Unterboden frei.' }, 'blau'],
  [{ id: 'buehne4', name: 'Vier-Säulen-Bühne', stufe: 4, w: 4, d: 6, hub: 1.5, raum: 3.4, price: 12000, desc: 'Auto steht auf Fahrschienen, für schwere Umbauten.' }, 'blau'],
  [{ id: 'buehne5', name: 'Unterflur-Stempelbühne', stufe: 5, w: 3, d: 6, hub: 1.7, raum: 3.5, price: 24000, desc: 'Fährt aus dem Boden, keine Säulen im Weg.' }, null],
]) fam('werkstatt', 'buehnen', { ...b, kind: 'buehne', h: b.stufe === 3 || b.stufe === 4 ? 3.3 : 0.2 }, LACK, std || 'blau');
const wz = (b, farben, std) => fam('werkstatt', 'werkzeug', b, farben, std);
wz({ id: 'werkbank', name: 'Werkbank', w: 2, h: 1.05, price: 250, um: { 16: 0, 29: 2 } }, HOLZ);
wz({ id: 'werkbank_l', m: 'werkbank_l', als: 'werkbank', name: 'Werkbank mit Schränken', w: 3, h: 1.15, price: 520 }, LACK);
wz({ id: 'wagen', name: 'Werkzeugwagen', h: 1, price: 900, um: { 18: 0 } }, LACK);
wz({ id: 'wagen_l', m: 'wagen_l', als: 'wagen', name: 'Werkzeugwagen XL', w: 2, h: 1.05, price: 1700 }, LACK);
wz({ id: 'kompressor', name: 'Kompressor', h: 0.7, price: 1100, um: { 18: 0 } }, LACK);
wz({ id: 'kompressor_l', als: 'kompressor', name: 'Standkompressor', h: 1.8, price: 1900 }, LACK, 'blau');
wz({ id: 'schweissgeraet', name: 'Schweißgerät', h: 1.4, price: 1600, um: { 57: 0 } }, LACK, 'blau');
wz({ id: 'presse', name: 'Werkstattpresse', h: 1.75, price: 1400, um: { 57: 0 } }, LACK, 'blau');
wz({ id: 'reifenmaschine', name: 'Reifenmaschine', h: 1.7, price: 1900, um: { 18: 0 } }, LACK);
wz({ id: 'getriebeheber', name: 'Getriebeheber', h: 1.3, price: 1500, um: { 18: 0 } }, LACK);
wz({ id: 'motorkran', name: 'Motorkran', d: 2, h: 1.8, price: 2400, um: { 42: 0 } }, LACK, 'gelb');
wz({ id: 'reifenstapel', name: 'Reifenstapel', h: 0.85, price: 120 });
wz({ id: 'reifenregal', name: 'Reifenregal', w: 2, h: 1.7, price: 420 }, LACK, 'blau');
wz({ id: 'fass', name: 'Ölfass', h: 0.9, price: 80, um: { 43: 0 } }, LACK, 'blau');
const ww = (b, farben, std) => fam('werkstatt', 'wandwerkzeug', { kind: 'wand', ...b }, farben, std);
ww({ id: 'lochwand', name: 'Werkzeugwand', w: 4, h: 2, price: 700, um: { 16: 0, 29: 2 } }, [...HOLZ, ...LACK]);
ww({ id: 'schluessel', name: 'Schlüsselleiste', w: 2, h: 1, price: 150, um: { 29: 0 } }, [...HOLZ, ...LACK], 'nuss');
ww({ id: 'schlauch', name: 'Schlauchtrommel', w: 1, h: 1, price: 220, um: { 56: 0 } }, LACK, 'orange');
ww({ id: 'hangschrank', name: 'Hängeschrank', w: 2, h: 1, price: 160 }, LACK);
ww({ id: 'hangschrank_l', m: 'hangschrank', name: 'Hängeschrank lang', w: 4, h: 1, price: 290 }, LACK);

const FAM = new Map();
for (const x of ITEMS) { if (!FAM.has(x.fam)) FAM.set(x.fam, []); FAM.get(x.fam).push(x); x.name = x.name.trim(); }
// alle Farben eines Objekts (gleiches Design, gleiche Größe) und die erste je Familie
export const farbenVon = (id) => FAM.get(itemById(id).fam);
export const familien = (sub) => [...FAM.values()].map((l) => l[0]).filter((x) => x.sub === sub);
export const chipFarbe = (x) => '#' + (x.chip ?? FARBEN[x.farbe]?.[1] ?? 0x888888).toString(16).padStart(6, '0');

const BY = new Map(ITEMS.map((x) => [x.id, x]));
export const itemById = (id) => BY.get(id);

// Leiste „Anpassen“: Kategorie → Unterkategorien. deko = Belag für den ganzen Raum (DECOR in tuning.js), sonst Objekte aus ITEMS
export const ANPASSEN = [
  { id: 'boden', name: 'Boden', icon: 'boden', subs: [['floor', 'Bodenbelag', 'boden', 'deko'], ['teppiche', 'Teppiche', 'teppich']] },
  { id: 'wand', name: 'Wand', icon: 'wand', subs: [['walls', 'Verkleidung', 'wand', 'deko'], ['poster', 'Poster + Flaggen', 'poster'], ['neon', 'Neonschilder', 'lights'], ['wanddeko', 'Wanddeko', 'uhr']] },
  { id: 'licht', name: 'Beleuchtung', icon: 'lampe', subs: [['light', 'Deckenlicht', 'lights', 'deko'], ['stehlampen', 'Stehlampen', 'lampe'], ['wandlampen', 'Wandlampen', 'lights']] },
  { id: 'interieur', name: 'Interieur', icon: 'sofa', subs: [['sofas', 'Sofa Modern', 'sofa'], ['lounge', 'Sofa Lounge', 'sofa'], ['chester', 'Chesterfield', 'sofa'], ['stuehle', 'Sessel + Stühle', 'sofa'], ['tische', 'Sofatische', 'tisch'], ['esstische', 'Hohe Tische', 'tisch'], ['fitness', 'Fitness', 'hantel'], ['spiele', 'Spiele', 'tisch'], ['deko', 'Deko', 'pflanze']] },
  { id: 'werkstatt', name: 'Werkstatt', icon: 'tune', subs: [['buehnen', 'Hebebühnen', 'buehne'], ['werkzeug', 'Werkzeug', 'tune'], ['wandwerkzeug', 'Wandwerkzeug', 'wand']] },
];

// ---------- Was ein Tuningteil braucht: Bühnen-Stufe + Werkzeug in EINER Garage aufgestellt ----------
// it.tool (1–3 in tuning.js) = wie anspruchsvoll das Teil ist
// Nur fünf Geräte sind nötig (Julius, 2026-12-23): wagen, lochwand, schweissgeraet, reifenmaschine, motorkran. Alles andere ist Deko
const REGEL = {
  engine: { 2: [1, 'wagen', 'lochwand'], 3: [3, 'wagen', 'lochwand'] },
  intake: { 2: [0, 'wagen'], 3: [0, 'wagen', 'lochwand'] },
  turbo: { 2: [2, 'wagen'], 3: [3, 'wagen', 'schweissgeraet'] },
  nitro: { 2: [0, 'wagen'], 3: [0, 'wagen', 'schweissgeraet'] },
  exhaust: { 2: [2, 'schweissgeraet'], 3: [3, 'schweissgeraet'] },
  gearbox: { 2: [3, 'wagen'], 3: [5, 'wagen'] },
  suspension: { 2: [2, 'wagen'], 3: [3, 'wagen'] },
  arms: { 2: [3, 'wagen'], 3: [4, 'wagen'] },
  tires: { 2: [1, 'reifenmaschine'], 3: [1, 'reifenmaschine'] },
  rims: { 2: [1, 'reifenmaschine'], 3: [1, 'reifenmaschine'] },
  brakes: { 2: [1, 'wagen'], 3: [2, 'wagen', 'lochwand'] },
};
const SONST = { 2: [0, 'wagen'], 3: [0, 'wagen', 'lochwand'] };
export function bedarf(k, it) {
  const t = it?.tool || 1; if (t < 2) return { stufe: 0, werkzeug: [] };
  if (it.swap) return { stufe: 4, werkzeug: ['motorkran', 'wagen'] };
  const [stufe, ...werkzeug] = (REGEL[k] || SONST)[Math.min(3, t)];
  return { stufe: it.boost >= 0.7 || it.cboost >= 0.6 ? 5 : stufe, werkzeug };
}
// aufgestellt + noch nicht ausgepackt (g.neu, Garage seit dem Update nicht betreten)
// jede Farbe und Größe zählt wie das Grundgerät (fam bzw. als)
const stehtIn = (g) => [...(g?.items || []).map((p) => p.id), ...(g?.neu || [])].flatMap((id) => { const x = itemById(id); return x ? [id, x.als || x.fam] : []; });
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
