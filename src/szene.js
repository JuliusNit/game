// Szene-Autos: ein fester Kreis getunter Autos mit Fahrer-Namen und Unterboden-Neon.
// Dieselben Autos fahren in den Verfolgungsjagden (traffic.js) vor der Polizei weg und stehen
// (früher auch) an den Treffpunkten der Straßenrennen; dort stehen jetzt die Gegner des Rennens (streetrace.js).
// Jedes Mitglied ist immer nur an einer Stelle (busy); sein Modell wird einmal gebaut und wiederverwendet.
import { buildCarModel } from './carModel.js';
import { computeStats, defaultState, PARTS, PAINTS, NEONS } from './tuning.js';

const NAMES = ['Kenji', 'Dario', 'Lena', 'Viktor', 'Sami', 'Ayla', 'Niko', 'Jade', 'Rafa', 'Mika', 'Tess', 'Omar'];
const CARS = ['s14', 'rx7', 'mustang', 'supra', 'r34', 'nsx', 'p964', 'e24'];
const PERF = ['engine', 'intake', 'turbo', 'exhaust', 'gearbox', 'tires'];
const LOOK = ['front', 'side', 'rear', 'fender', 'wing', 'rims', 'hood'];
const N = 11;

function build(i) {
  const s = defaultState();
  s.car = CARS[(i * 5 + Math.floor(Math.random() * 3)) % CARS.length]; s.cars = [s.car];
  const pick = (key, lo) => { const it = PARTS[key]?.items; if (!it) return 0; return Math.min(it.length - 1, Math.round((it.length - 1) * (lo + Math.random() * (1 - lo)))); };
  for (const k of PERF) s.installed[k] = pick(k, 0.7);
  for (const k of LOOK) if (PARTS[k]) s.installed[k] = pick(k, 0.6);
  s.installed.suspension = pick('suspension', 0.7);
  s.installed.lights = PARTS.lights.items.findIndex((l) => l.underglow);   // LED + Unterboden-Neon
  s.neon = i % NEONS.length;
  s.paint = 1 + Math.floor(Math.random() * (PAINTS.length - 1));
  s.rimColor = Math.floor(Math.random() * 4);
  const st = computeStats(s);
  if (!st.carName) st.carName = s.car;
  return st;
}

let pool = null;
export function szene() {
  if (!pool) pool = Array.from({ length: N }, (_, i) => ({ id: i, name: NAMES[i % NAMES.length], stats: build(i), busy: null, model: null }));
  return pool;
}
// n freie Mitglieder nehmen (zufällig), als busy = where markieren
export function takeSzene(n, where) {
  const free = szene().filter((m) => !m.busy);
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  const out = free.slice(0, n);
  for (const m of out) m.busy = where;
  return out;
}
export function freeSzene(list) { for (const m of list) { m.busy = null; if (m.model) m.model.group.visible = false; } }
// Modell einmal bauen (ohne Punktlichter fürs Neon: nur der Lichtschein am Boden, spart Leistung)
export function szeneModel(m, scene) {
  if (!m.model) { m.model = buildCarModel(m.stats, { glowLight: false, res: 1 / 16 }); // Szene-Autos in Welt-Feinheit (16/m): ~2 statt ~9 MB je Auto
    m.model.headlight.clear(); scene.add(m.model.group);
    // ohne Punktlicht: Schein größer und etwas höher (bei 3 cm verschwindet er im Gehweg)
    if (m.model.underglow) { m.model.underglow.plane.scale.set(2.1, 1.45, 1); m.model.underglow.plane.position.y = 0.08; } }
  return m.model;
}
