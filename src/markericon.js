// Schwebendes Pixel-Symbol über einem Marker-Kreis (16 Voxel/m): runde Scheibe in der Markerfarbe mit
// schwarzem Rand, darauf das Kartensymbol (16×16 Kunst-Pixel, je 2×2 Voxel) weiß leuchtend mit
// schwarzer Kontur, 1 Voxel erhaben. Vorderseite = +z; main.js dreht die Scheibe zur Kamera.
import { VoxGrid, geometriesToGroup } from './voxel.js';

const V = 1 / 16, D = 40, C = D / 2;
export function buildMarkerIcon(art, color) {
  const g = new VoxGrid(D, D, 4);
  const pal = [, { color: scale(color, 0.85), group: 'glow', jitter: 0 }, { color: 0x0b0c0e, jitter: 0 }, { color: 0xffffff, group: 'glow', jitter: 0 }, { color: scale(color, 0.5), jitter: 0.03 }];
  for (let x = 0; x < D; x++) for (let y = 0; y < D; y++) {
    const d = Math.hypot(x + 0.5 - C, y + 0.5 - C);
    if (d > C) continue;
    const rim = d > C - 1.6;
    g.set(x, y, 0, rim ? 2 : 4);
    for (let z = 1; z <= 2; z++) g.set(x, y, z, rim ? 2 : 1);
  }
  const n = art.length, o = (D - n * 2) / 2;
  const on = (ax, ay) => ax >= 0 && ay >= 0 && ax < n && ay < n && art[ay][ax] === '#';
  for (let ay = 0; ay < n; ay++) for (let ax = 0; ax < n; ax++) {
    for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) {
      const x = o + ax * 2 + dx, y = D - 1 - (o + ay * 2 + dy);   // Kunst-Zeile 0 = oben
      if (on(ax, ay)) { g.set(x, y, 3, 3); continue; }
      // Kontur: Voxel direkt neben einem Symbol-Pixel
      const lx = (dx === 0 ? -1 : 1), ly = (dy === 0 ? -1 : 1);
      if (on(ax + lx, ay) || on(ax, ay + ly) || on(ax + lx, ay + ly)) g.set(x, y, 3, 2);
    }
  }
  const grp = geometriesToGroup(g.mesh(pal, V, [-C * V, -C * V, -2 * V]), { castShadow: false });
  return grp;
}
function scale(c, k) { return (Math.round((c >> 16 & 255) * k) << 16) | (Math.round((c >> 8 & 255) * k) << 8) | Math.round((c & 255) * k); }
