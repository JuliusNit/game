import { Car } from '../src/car.js';
import { computeStats, defaultState, PARTS } from '../src/tuning.js';
const world = { topAt: () => 0, isWater: () => false };
const parts = JSON.parse(process.argv[2] || '{}');
const s = { ...defaultState(), car: process.argv[3] || defaultState().car };
s.cars = [s.car];
const st = computeStats({ ...s, installed: { ...s.installed, ...parts } });
const dt = 1 / 60;
function mk(v) { const c = new Car(st, world); c.reset(0, 0, 0, 0); c.vx = v; c.gear = st.ratios.length - 1; return c; }
// 1) Lenk-Antwort: konstantes Tempo halten (Gas regeln), volle Lenkung über Lenkrad-Rampe 0.58 s
const out = [];
for (const v of [15, 25, 35, 45]) {
  const c = mk(v); let t = 0, w90 = null, spun = false, ws = 0, a0 = 0, bmax = 0;
  for (let i = 0; i < 240; i++) {
    t += dt; const steer = Math.min(1, t / 0.58);
    const thr = c.vx < v ? 0.6 : 0.2;
    c.update(dt, { throttle: thr, brake: 0, handbrake: false, steer });
    if (Math.abs(c.beta) > 0.35) spun = true;
    bmax = Math.max(bmax, Math.abs(c.beta));
    if (i === 179) a0 = c.heading + c.beta;
  }
  ws = Math.abs(c.heading + c.beta - a0); // Bahnkrümmung: Drehung der Fahrtrichtung in der letzten Sekunde
  const ay = ws * c.speed;
  out.push(`v${v}: gier ${ws.toFixed(3)} rad/s, Radius ${(c.speed / ws).toFixed(0)} m, ay ${(ay / 9.81).toFixed(2)} g, v ${c.speed.toFixed(1)}, beta max ${bmax.toFixed(2)}${spun ? ' DREHER' : ''}`);
}
// 2) Drift: antippen + lenken, 2 s halten, dann Lenkrad gerade (0) mit Vollgas -> wann endet Drift?
for (const endSteer of [0.6, 0, -0.5]) {
  const c = mk(20); c.gear = 2; let t = 0, endT = null;
  for (let i = 0; i < 600; i++) {
    t += dt;
    const hb = t < 0.15, steer = t < 2.2 ? 0.8 : endSteer;
    c.update(dt, { throttle: 1, brake: 0, handbrake: hb, steer });
    if (t > 2.2 && !c.driftMode && endT === null) endT = t - 2.2;
  }
  out.push(`Drift, dann Lenkung ${endSteer} + Vollgas: ${endT === null ? 'driftet nach 7.8 s immer noch' : 'Ende nach ' + endT.toFixed(2) + ' s'}, beta am Ende ${c.beta.toFixed(2)}, v ${c.speed.toFixed(1)}`);
}
console.log(`dfF ${(st.dfF/st.mass*1600/9.81).toFixed(2)} dfR ${(st.dfR/st.mass*1600/9.81).toFixed(2)} muF ${st.muF.toFixed(2)} muR ${st.muR.toFixed(2)}\n` + out.join('\n'));
