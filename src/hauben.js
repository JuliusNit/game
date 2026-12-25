// Umrisse der Motorhauben (Draufsicht) nach Fotos der echten Hauben und Julius' Skizzen (2026-12-25).
// seite = [halbe Breite, z] von der Nasenmitte bis zur hinteren Ecke, hinten = [z in der Mitte, um so viel laufen die Ecken zurück]:
// die Hinterkante biegt sich um die Windschutzscheibe. Klappscheinwerfer sind eckig ausgeschnitten.
// vorn = [z in der Mitte, Rücklauf, bei halber Breite]: gebogene Vorderkante, wenn die Nase davor am Auto bleibt.
// grill(ax, y, z) = Kühlergrill, der an der Haube sitzt und mit hochklappt.
const V = 1 / 24, P = (n) => n * V - 0.34;   // z der Voxelkante n (Raster beginnt bei −0,34)
const FORM = {
  f150: { seite: [[0.83, 4.70], [0.83, 3.5]], hinten: [3.70, 0.13] },
  mx5: { seite: [[0.326, P(98)], [0.326, P(90)], [0.7, P(90)], [0.71, 3.2], [0.67, 2.7]], hinten: [2.575, 0.2] },
  w201: { seite: [[0.28, 4.32], [0.6, 4.24], [0.67, 4.15], [0.7, 3.95], [0.715, 3.2]], hinten: [3.2, 0.17], grill: (ax, y, z) => ax < 7 * V && y > 9 * V && y < (ax < V ? 18 : 15) * V && z > 4.1 },
  e24: { vorn: [4.53, 0, 1], seite: [[0.2, 4.65], [0.62, 4.52], [0.7, 4.38], [0.74, 4.0], [0.74, 3.4]], hinten: [3.375, 0.12] },
  gt500: { seite: [[0.54, 4.46], [0.66, 4.35], [0.74, 4.0], [0.77, 3.3]], hinten: [3.285, 0.16] },
  sx180: { seite: [[0.326, 4.17], [0.326, P(102)], [0.67, P(102)], [0.725, 3.7], [0.73, 3.3], [0.7, 3.0]], hinten: [3.11, 0.2] },
  s14: { seite: [[0.29, 4.38], [0.32, 4.36], [0.47, 4.32], [0.57, 4.25], [0.67, 4.13], [0.73, 3.9], [0.75, 3.4], [0.72, 3.0]], hinten: [3.165, 0.24] },
  rx7: { seite: [[0.41, 4.08], [0.41, P(97)], [0.7, P(97)], [0.74, 3.4], [0.74, 3.1], [0.71, 2.8]], hinten: [3.0, 0.25] },
  p964: { seite: [[0.36, 4.13], [0.38, 3.95], [0.46, 3.6], [0.62, 2.95], [0.64, 2.8]], hinten: [2.915, 0.12] },
  nsx: { seite: [[0.368, 4.2], [0.368, 3.83], [0.72, 3.83], [0.76, 3.5], [0.75, 3.0]], hinten: [3.285, 0.28] },
  r34: { seite: [[0.385, 4.46], [0.4, 4.42], [0.56, 4.3], [0.67, 4.2], [0.75, 4.05], [0.77, 3.8], [0.77, 3.2], [0.74, 2.95]], hinten: [3.08, 0.15] },
  supra: { vorn: [4.15, 0.05, 0.39], seite: [[0.39, 4.46], [0.39, 4.19], [0.48, 4.12], [0.7, 3.98], [0.77, 3.8], [0.78, 3.2], [0.75, 2.9]], hinten: [3.165, 0.28] },
  c5: { seite: [[0.368, 4.225], [0.368, P(102)], [0.74, P(102)], [0.78, 3.6], [0.79, 3.2], [0.76, 2.75]], hinten: [3.075, 0.33] },
  delta: { seite: [[0.6, 3.76], [0.69, 3.7], [0.715, 3.4]], hinten: [2.915, 0.12] },
  impreza: { seite: [[0.3, 4.21], [0.34, 4.16], [0.46, 4.12], [0.5, 4.08], [0.54, 4.03], [0.62, 3.99], [0.7, 3.95], [0.74, 3.8], [0.75, 3.2]], hinten: [3.165, 0.2] },
  quattro: { seite: [[0.56, 3.97], [0.68, 3.9], [0.73, 3.6], [0.74, 3.2]], hinten: [2.915, 0.13] },
};

// Liegt (ax, z) auf der Haube? null = Auto ohne eigenen Umriss
export function haubeVon(form) {
  const F = FORM[form]; if (!F) return null;
  const S = F.seite, xE = S[S.length - 1][0], [zm, dz] = F.hinten;
  const innen = (ax, z) => { // Breite je z: Polygonzug von vorn nach hinten (Stufen erlaubt)
    if (z > S[0][1] || (F.vorn && z > F.vorn[0] - F.vorn[1] * (ax / F.vorn[2]) ** 2)) return false;
    let w = xE; for (let i = 1; i < S.length; i++) if (z > S[i][1]) { const [xa, za] = S[i - 1], [xb, zb] = S[i]; w = za === zb ? xb : xa + (xb - xa) * (za - z) / (za - zb); break; }
    return ax < w && z > zm - dz * (ax / xE) ** 2; };
  return { innen, grill: F.grill || null };
}
