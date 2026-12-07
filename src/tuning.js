// Tuning-Teile, Garagen-Einrichtung, Spielstand (localStorage)

export const PARTS = {
  engine: {
    name: 'Motor', items: [
      { name: 'Serie R4 1.6', price: 0, tool: 1, torque: 165, maxRpm: 6800, cyl: 4, desc: 'Brav und sparsam.' },
      { name: 'Stage 1', price: 1200, tool: 1, torque: 200, maxRpm: 7200, cyl: 4, desc: 'Chip + offene Ansaugung.' },
      { name: 'Stage 2', price: 3500, tool: 2, torque: 245, maxRpm: 7900, cyl: 4, desc: 'Scharfe Nockenwellen, dreht hoch.' },
      { name: 'V8-Swap 5.0', price: 12000, tool: 3, torque: 430, maxRpm: 7000, cyl: 8, mass: 120, scoop: true, desc: 'Brutal. Schwerer Vorderwagen.' },
    ],
  },
  gearbox: {
    name: 'Getriebe', items: [
      { name: '4-Gang Serie', price: 0, tool: 1, ratios: [3.4, 2.0, 1.35, 1.0], final: 3.9, shift: 0.38, desc: 'Lange Gänge, langsames Schalten.' },
      { name: '5-Gang Sport', price: 1500, tool: 1, ratios: [3.2, 2.15, 1.55, 1.2, 0.95], final: 3.9, shift: 0.22, desc: 'Kürzer abgestuft.' },
      { name: '6-Gang Sequenziell', price: 5000, tool: 2, ratios: [3.0, 2.25, 1.75, 1.4, 1.15, 0.95], final: 4.1, shift: 0.07, desc: 'Blitzschnelle Gangwechsel.' },
    ],
  },
  turbo: {
    name: 'Turbo', items: [
      { name: 'Kein Turbo', price: 0, tool: 1, boost: 0, lag: 0, desc: 'Saugmotor.' },
      { name: 'Kleiner Turbo', price: 2500, tool: 2, boost: 0.35, lag: 0.45, desc: 'Spricht schnell an.' },
      { name: 'Großer Turbo', price: 7000, tool: 3, boost: 0.85, lag: 1.3, desc: 'Turboloch, dann Tritt ins Kreuz.' },
    ],
  },
  suspension: {
    name: 'Federung', items: [
      { name: 'Serienfahrwerk', price: 0, tool: 1, height: 0.26, roll: 1.0, grip: 1.0, desc: 'Weich, viel Wanken.' },
      { name: 'Sportfahrwerk', price: 1000, tool: 1, height: 0.17, roll: 0.55, grip: 1.05, desc: 'Tiefer und straffer.' },
      { name: 'Gewindefahrwerk', price: 3000, tool: 2, height: 0.08, roll: 0.28, grip: 1.1, desc: 'Ganz tief, kaum Wanken.' },
    ],
  },
  tires: {
    name: 'Reifen', items: [
      { name: 'Serienreifen', price: 0, tool: 1, front: 0.95, rear: 0.95, desc: 'Ausgewogen.' },
      { name: 'Sportreifen', price: 800, tool: 1, front: 1.12, rear: 1.12, desc: 'Mehr Grip überall.' },
      { name: 'Drift-Reifen', price: 900, tool: 1, front: 1.12, rear: 0.86, desc: 'Vorne Grip, hinten rutschig.' },
      { name: 'Semislicks', price: 4000, tool: 3, front: 1.3, rear: 1.28, desc: 'Kleben am Asphalt.' },
    ],
  },
  lights: {
    name: 'Beleuchtung', items: [
      { name: 'Halogen', price: 0, tool: 1, color: 0xffd9a0, intensity: 40, range: 45, underglow: false, desc: 'Gelbliches Funzellicht.' },
      { name: 'Xenon', price: 600, tool: 1, color: 0xdfeaff, intensity: 90, range: 80, underglow: false, desc: 'Hell und kalt.' },
      { name: 'LED + Unterboden-Neon', price: 1500, tool: 2, color: 0xf4f8ff, intensity: 120, range: 95, underglow: true, desc: 'Neon unterm Auto (Farbe unter Lack wählbar).' },
    ],
  },
  bodykit: {
    name: 'Bodykit', items: [
      { name: 'Serie', price: 0, tool: 1, grip: 1.0, drag: 1.0, desc: 'Original-Karosserie.' },
      { name: 'Street-Kit', price: 1800, tool: 1, grip: 1.03, drag: 0.93, lip: true, skirts: true, desc: 'Frontlippe + Seitenschweller.' },
      { name: 'Drift-Widebody', price: 6000, tool: 2, grip: 1.1, drag: 0.97, lip: true, skirts: true, wide: true, wing: true, desc: 'Breite Backen + Heckflügel.' },
    ],
  },
};

export const PAINTS = [
  { name: 'Rot', color: 0xc0392b, price: 0 },
  { name: 'Weiß', color: 0xecf0f1, price: 300 },
  { name: 'Schwarz', color: 0x22262b, price: 300 },
  { name: 'Gelb', color: 0xf1c40f, price: 400 },
  { name: 'Orange', color: 0xe67e22, price: 400 },
  { name: 'Grün', color: 0x27ae60, price: 400 },
  { name: 'Blau', color: 0x2e6fd8, price: 400 },
  { name: 'Lila', color: 0x8e44ad, price: 500 },
  { name: 'Mintgrün', color: 0x7fe0c2, price: 600 },
];
export const NEONS = [0x00e5ff, 0xff2bd6, 0x39ff14, 0xff3b1f, 0x8a5cff];

// Garagen-Einrichtung: Stufe 0 = nichts/Start
export const DECOR = {
  tool: { name: 'Werkstatt-Werkzeug', items: [
    { name: 'Alte Werkbank', price: 0, desc: 'Werkzeugstufe 1' },
    { name: 'Werkzeugwagen + Wand', price: 2500, desc: 'Werkzeugstufe 2 – schaltet bessere Teile frei' },
    { name: 'Hebebühne + Kompressor', price: 8000, desc: 'Werkzeugstufe 3 – alle Teile' },
  ] },
  walls: { name: 'Wände', items: [
    { name: 'Roher Backstein', price: 0 }, { name: 'Verputzt', price: 600 }, { name: 'Weiß + Rennstreifen', price: 1500 },
  ] },
  floor: { name: 'Boden', items: [
    { name: 'Rissiger Beton', price: 0 }, { name: 'Fliesen', price: 800 }, { name: 'Epoxid', price: 1800 }, { name: 'Schachbrett', price: 2500 },
  ] },
  light: { name: 'Beleuchtung', items: [
    { name: 'Eine Glühbirne', price: 0 }, { name: 'Neonröhren', price: 700 }, { name: 'LED + RGB-Streifen', price: 2200 },
  ] },
  poster: { name: 'Poster', items: [
    { name: 'Keine', price: 0 }, { name: 'Ein Poster', price: 150 }, { name: 'Poster-Wand', price: 600 },
  ] },
  sofa: { name: 'Sofa-Ecke', items: [
    { name: 'Leer', price: 0 }, { name: 'Alte Couch', price: 400 }, { name: 'Ledersofa + Tisch', price: 2000 },
  ] },
  gym: { name: 'Gym-Ecke', items: [
    { name: 'Leer', price: 0 }, { name: 'Hantelbank', price: 500 }, { name: 'Rack + Boxsack', price: 1800 },
  ] },
};

const SAVE_KEY = 'voxeldrift-save-v1';

export function defaultState() {
  const owned = {}, installed = {};
  for (const k of Object.keys(PARTS)) { owned[k] = [0]; installed[k] = 0; }
  const decor = {}, decorOwned = {};
  for (const k of Object.keys(DECOR)) { decor[k] = 0; decorOwned[k] = [0]; }
  return { money: 2000, bank: 0, rep: 0, owned, installed, paint: 0, paintsOwned: [0], neon: 0, decor, decorOwned, night: false, quality: 'auto' };
}

let memoryStore = null;
export function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { s = memoryStore; }
  const d = defaultState();
  if (!s) return d;
  // fehlende Felder ergänzen (neue Versionen)
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  for (const k of Object.keys(d.owned)) { if (!s.owned[k]) s.owned[k] = [0]; if (s.installed[k] === undefined) s.installed[k] = 0; }
  for (const k of Object.keys(d.decor)) { if (s.decor[k] === undefined) s.decor[k] = 0; if (!s.decorOwned[k]) s.decorOwned[k] = [0]; }
  return s;
}
export function saveState(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { memoryStore = JSON.parse(JSON.stringify(s)); }
}
export function toolLevel(s) { return s.decor.tool + 1; }

// Aus installierten Teilen Fahrwerte berechnen
export function computeStats(s) {
  const I = (k) => PARTS[k].items[s.installed[k]];
  const e = I('engine'), g = I('gearbox'), t = I('turbo'), su = I('suspension'), ti = I('tires'), l = I('lights'), bk = I('bodykit');
  const mass = 1150 + (e.mass || 0) + (bk.wide ? 25 : 0);
  return {
    mass,
    torque: e.torque, maxRpm: e.maxRpm, cyl: e.cyl, scoop: !!e.scoop,
    ratios: g.ratios, final: g.final * 1.17, shiftTime: g.shift,
    boost: t.boost, lag: t.lag, turbo: t.boost > 0,
    rideHeight: su.height, roll: su.roll,
    muF: ti.front * su.grip * bk.grip, muR: ti.rear * su.grip * bk.grip,
    drag: 0.42 * bk.drag,
    light: l, underglow: l.underglow,
    lip: !!bk.lip, skirts: !!bk.skirts, wide: !!bk.wide, wing: !!bk.wing,
    frontBias: e.mass ? 0.58 : 0.53,
    paint: PAINTS[s.paint].color, neon: NEONS[s.neon],
  };
}

// grobe Kennzahlen für die Anzeige
export function displayStats(st) {
  const peakHp = Math.round((st.torque * (1 + st.boost * 0.8)) * (st.maxRpm * 0.85) / 7121);
  const topGear = st.ratios[st.ratios.length - 1];
  const vGear = (st.maxRpm * 2 * Math.PI / 60) * 0.32 / (topGear * st.final);
  const vDrag = Math.cbrt((peakHp * 745.7 * 0.8) / st.drag);
  const top = Math.round(Math.min(vGear, vDrag) * 3.6);
  return {
    PS: Math.round(peakHp * 1.014),
    'Gewicht': st.mass + ' kg',
    'Grip v/h': st.muF.toFixed(2) + ' / ' + st.muR.toFixed(2),
    'Spitze ca.': top + ' km/h',
    'Schaltzeit': Math.round(st.shiftTime * 1000) + ' ms',
  };
}

export function repTitle(rep) {
  if (rep <= -60) return 'Pate der Unterwelt';
  if (rep <= -30) return 'Gangster';
  if (rep <= -10) return 'Kleinganove';
  if (rep < 10) return 'Niemand';
  if (rep < 30) return 'Ehrlicher Fahrer';
  if (rep < 60) return 'Geschäftsmann';
  return 'Stadtlegende';
}
