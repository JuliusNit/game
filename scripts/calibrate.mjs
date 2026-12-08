// Stimmt pro Auto Wirkungsgrad (eff) und Luftwiderstand (cd) so ab, dass das Serienauto
// in der Spielphysik die echten 0–100- und Spitzenwerte trifft. Ausgabe: CAL-Tabelle für src/cars.js
// Aufruf: node scripts/calibrate.mjs
import { CARS, CAL } from '../src/cars.js';
import { computeStats, defaultState } from '../src/tuning.js';
import { measure } from '../src/perf.js';
const out = {};
for (const c of CARS) {
  let eff = 0.9, cd = 0.42;
  let m;
  for (let i = 0; i < 14; i++) {
    CAL[c.id] = { eff, cd };
    m = measure(computeStats({ ...defaultState(), car: c.id, cars: [c.id] }));
    eff = Math.min(1.6, Math.max(0.4, eff * Math.pow(m.t100 / c.real.t100, 0.9)));
    cd = Math.max(0.1, cd * Math.pow(m.top / c.real.top, 2.6));
  }
  out[c.id] = { eff: +eff.toFixed(3), cd: +cd.toFixed(3) };
  console.error(c.id.padEnd(8), 'Spiel', m.t100.toFixed(2), 's', m.top, 'km/h  echt', c.real.t100, c.real.top);
}
console.log(JSON.stringify(out));
