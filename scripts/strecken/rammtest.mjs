// Hält die Bande? node --import ./scripts/strecken/hook.mjs scripts/strecken/rammtest.mjs [id|ci]
// Schießt Autos von der Streckenseite mit 15–50 m/s in verschiedenen Winkeln auf jedes dritte Banden-Element
// und zählt, wie oft ein Auto auf der anderen Seite landet.
import { SpielWelt } from '../../src/neuwelt/spiel.js';
import { Nav } from '../../src/nav.js';
import { KLASSENRENNEN } from '../../src/neuwelt/klassenrennen.js';
import { buildRoute } from '../../src/racepool.js';
import { buildLine } from '../../src/rennlinie.js';
import { Rennbarriere } from '../../src/rennbarriere.js';
import { buildMatch } from '../../src/klassen.js';
import { Car } from '../../src/car.js';
const w = new SpielWelt(), nav = new Nav(w), only = process.argv[2], dt = 1 / 60; let schuss = 0, durch = 0;
for (const p of KLASSENRENNEN) {
  if (only && p.id !== only && +only !== p.ci) continue;
  const B = new Rennbarriere(buildLine(buildRoute(nav, p.wp, w, p.laps), w), w), car = new Car(buildMatch(p.ci, 80), w), bad = []; let n = 0;
  B.items.wall.forEach((q, k) => {
    if (k % 3 || q.alt.length) return;
    const L = Math.hypot(q.nx, q.nz) || 1, nx = q.nx / L, nz = q.nz / L, v = [15, 30, 50][(k / 3) % 3], a = [0, 0.7, -0.7, 1.2][(k / 3) % 4];
    const x = q.x - nx * 5, z = q.z - nz * 5, h = Math.atan2(nx, nz) + a, y = w.topAt(x, z, q.y + 0.5);
    if (Math.abs(y - q.y) > 0.5) return;   // Haus oder Böschung statt freier Anlauf
    car.reset(x, z, h, y); if (car.hits(x, z, h)) return;
    car.vx = v; car.bandeVor = null; n++;
    // nur bis zum Vorbeirutschen am Element und seinen Nachbarn
    let vor = { x, z }, idx = q.i;   // Streckenmeter läuft mit wie im Rennen
    for (let t = 0; t < 1; t += dt) {
      car.update(dt, { throttle: 1, brake: 0, steer: 0 }); B.dist(car.x, car.z, idx - 6, idx + 6, car.y); if (B.j >= 0) idx = B.j; B.collide(car, idx - B.E);
      const s = B.items.wall.find((o) => { if (o.kette !== q.kette) return false;   // Mitte des Autos quert ein Element?
        const l = Math.hypot(o.nx, o.nz) || 1, f = (c) => ((c.x - o.x) * o.nx + (c.z - o.z) * o.nz) / l, t1 = f(vor), t2 = f(car); if (t1 * t2 >= 0) return false;
        const u = t1 / (t1 - t2), cx = vor.x + (car.x - vor.x) * u, cz = vor.z + (car.z - vor.z) * u; return Math.hypot(cx - o.x, cz - o.z) < l / 2; });
      if (s) { bad.push(`${s.i}@${s.x.toFixed(0)},${s.z.toFixed(0)}${s.quer ? 'q' : ''}`); break; }
      vor = { x: car.x, z: car.z };
    }
  });
  schuss += n; durch += bad.length; console.log(p.id, 'Schüsse', n, 'durch', bad.length, bad.slice(0, 5).join(' '));
}
console.log('Summe', schuss, 'durch', durch);
