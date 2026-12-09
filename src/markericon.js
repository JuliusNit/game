// Schwebendes Pixel-Symbol über einem Marker-Kreis (16 Voxel/m): nur das Kartensymbol (16×16 Kunst-Pixel,
// je 2×2 Voxel, 2 Voxel tief) in genau der Farbe des Bodenrings, leuchtend, ohne Hintergrund und ohne Kontur
// (Julius, 2026-12-09). Vorderseite = +z; main.js dreht das Symbol zur Kamera.
import { VoxGrid, geometriesToGroup } from './voxel.js';

const V = 1 / 16;
export function buildMarkerIcon(art, color) {
  const n = art.length, S = n * 2;
  const g = new VoxGrid(S, S, 2);
  const pal = [, { color, group: 'glow', jitter: 0 }];
  for (let ay = 0; ay < n; ay++) for (let ax = 0; ax < n; ax++) {
    if (art[ay][ax] !== '#') continue;
    for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let z = 0; z < 2; z++) g.set(ax * 2 + dx, S - 1 - (ay * 2 + dy), z, 1); // Kunst-Zeile 0 = oben
  }
  return geometriesToGroup(g.mesh(pal, V, [-S / 2 * V, -S / 2 * V, -V]), { castShadow: false });
}
