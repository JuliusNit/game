// Vergleicht alle Achsen in schnellen Kurven (echte Fahrphysik, leere Ebene): node tools/achsencheck.mjs [auto …]
// Tempo wird gehalten, volle Lenkung. Seitenhalt (g) aus der Bahnkrümmung, max. Schwimmwinkel (ab 0,22 = Drift).
import { Car } from '../src/car.js';
import { computeStats, defaultState, PARTS, CARS } from '../src/tuning.js';
const FLAT = { topAt: () => 0, isWater: () => false }, dt = 1 / 60;
const run = (st, v, thr) => {
  const c = new Car(st, FLAT); c.reset(0, 0, 0, 0); c.vx = v; c.gear = st.ratios.length - 1;
  let a0 = 0, d = 0, b = 0;
  for (let i = 0; i < 240; i++) {
    c.update(dt, { throttle: thr ?? (c.vx < v ? 0.6 : 0.2), brake: 0, handbrake: false, steer: Math.min(1, i * dt / 0.58) });
    b = Math.max(b, Math.abs(c.beta)); if (i === 119) a0 = c.heading + c.beta; if (i >= 120) d += c.speed * dt;
  }
  const w = Math.abs(c.heading + c.beta - a0) / 2; return [w * (d / 2) / 9.81, b];
};
const cars = process.argv.slice(2).length ? process.argv.slice(2) : CARS.map((c) => c.id);
let schlecht = 0;
for (const car of cars) {
  const row = PARTS.arms.items.map((_, i) => { const s = defaultState(); s.car = car; s.cars = [car]; s.installed.arms = i; const st = computeStats(s);
    return [15, 25, 35, 45].map((v) => run(st, v)).concat([run(st, 35, 1)]); });
  const best = [1, 2, 3, 4].every((k) => row.slice(0, -1).every((r) => row.at(-1)[k][0] > r[k][0] && row.at(-1)[k][1] < r[k][1])); if (!best) schlecht++;
  console.log(car.padEnd(10), best ? 'Rennachse vorn' : 'NICHT BESTE', [0, 4, 5].map((i) => `${i}: ` + row[i].map(([g, b]) => `${g.toFixed(2)}g/${b.toFixed(2)}`).join(' ')).join(' | '));
}
console.log(schlecht ? schlecht + ' Autos, bei denen die Rennachse nicht vorn liegt' : 'Rennachse überall am besten ab 25 m/s'); process.exit(schlecht ? 1 : 0);
