// Lauf-Kamera in der Garage: ein Schritt mit Kollision. Rein rechnerisch, ohne Three.js.
export const LAUF_R = 0.2;   // Abstand der Kamera zu Hindernissen in m

// Steckt der Punkt (mit Abstand r) im gedrehten Rechteck { x, z, rot, hx, hz }?
export function steckt(h, x, z, r = LAUF_R) {
  const dx = x - h.x, dz = z - h.z, c = Math.cos(h.rot), s = Math.sin(h.rot);
  return Math.abs(dx * c - dz * s) < h.hx + r && Math.abs(dx * s + dz * c) < h.hz + r;
}
// Von (x, z) um (dx, dz) gehen, an Wänden box = [x0, z0, x1, z1] und Hindernissen entlanggleiten → [x, z].
// Hindernisse, in denen man schon steckt (Start aus der Übersicht über einem Möbel), halten nicht fest.
export function laufSchritt(x, z, dx, dz, box, list) {
  const zu = list.filter((h) => !steckt(h, x, z)), n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
  const kl = (v, a, b, alt) => Math.max(Math.min(a, alt), Math.min(Math.max(b, alt), v));
  for (let i = 0; i < n; i++) {
    const nx = kl(x + dx / n, box[0], box[2], x), nz = kl(z + dz / n, box[1], box[3], z), frei = (a, b) => !zu.some((h) => steckt(h, a, b));
    if (frei(nx, nz)) { x = nx; z = nz; } else if (frei(nx, z)) x = nx; else if (frei(x, nz)) z = nz;
  }
  return [x, z];
}
