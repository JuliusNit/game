// Anteil einer Strecke auf vierspurigen Straßen (Boulevard, Allee, Highway): Straße läuft in Fahrtrichtung und liegt unter dem Punkt
const BREIT = new Set(['boulevard', 'avenue', 'highway']);
export function breitAnteil(line, world) {
  const roads = world.W.roads.filter((R) => BREIT.has(R.spec.cls)); let n = 0;
  for (const m of line.mid) {
    const auf = roads.some((R) => { for (let i = 0; i < R.n; i += 2) { const dx = m.x - R.x[i], dz = m.z - R.z[i]; if (dx > 3 || dx < -3 || dz > 3 || dz < -3) { if (Math.abs(dx) > R.half || Math.abs(dz) > R.half) continue; } if (Math.abs(R.tx[i] * m.dx + R.tz[i] * m.dz) > 0.85 && Math.hypot(dx, dz) <= R.half && (!R.y || Math.abs(R.y[i] - m.y) < 3)) return true; } return false; });
    if (auf) n++;
  }
  return n / line.mid.length;
}
