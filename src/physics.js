// Stoßphysik für Starrkörper in der Ebene (x/z) — Autos, Verkehr, Zug, Wände.
// Jeder Körper ist ein gedrehter Kasten (OBB). Bei Berührung wird der Kontaktpunkt
// bestimmt und ein Stoßimpuls berechnet, der Masse, Trägheitsmoment (Drehung!),
// Stoßzahl e (wie elastisch) und Reibung μ berücksichtigt. Impuls und Drehimpuls
// bleiben dabei erhalten: ein schweres Auto schiebt ein leichtes weg, ein Treffer
// am Heck dreht das Auto, ein Zug (Masse ∞) ist nicht aufzuhalten.
//
// Konventionen: Kurs h, vorwärts = (sin h, cos h), quer = (cos h, −sin h).
// Gierrate w (dh/dt): ein Punkt mit Abstand r = (rx, rz) zum Schwerpunkt bewegt sich
// mit v + w·(rz, −rx). Drehmoment eines Impulses P an r: ΔL = rz·Px − rx·Pz.

export const CAR_HW = 0.95; // halbe Breite (m)
export const CAR_HL = 2.3;  // halbe Länge (m)
const cross = (rx, rz, px, pz) => rz * px - rx * pz;

function corners(b) {
  const s = Math.sin(b.h), c = Math.cos(b.h);
  const fx = s * b.hl, fz = c * b.hl, qx = c * b.hw, qz = -s * b.hw;
  return [
    [b.x + fx + qx, b.z + fz + qz], [b.x + fx - qx, b.z + fz - qz],
    [b.x - fx + qx, b.z - fz + qz], [b.x - fx - qx, b.z - fz - qz],
  ];
}
function axes(b) {
  const s = Math.sin(b.h), c = Math.cos(b.h);
  return [[s, c, b.hl], [c, -s, b.hw]];
}
function inside(b, px, pz, pad = 1e-3) {
  const s = Math.sin(b.h), c = Math.cos(b.h), dx = px - b.x, dz = pz - b.z;
  return Math.abs(dx * s + dz * c) <= b.hl + pad && Math.abs(dx * c - dz * s) <= b.hw + pad;
}

// Trennende-Achsen-Test zweier Kästen. Ergebnis: Normale n (von A nach B),
// Eindringtiefe und Kontaktpunkt — oder null, wenn sie sich nicht berühren.
export function boxContact(A, B) {
  let best = null;
  const dx = B.x - A.x, dz = B.z - A.z;
  for (const [ax, az] of [...axes(A), ...axes(B)]) {
    const rA = axes(A).reduce((s, [ux, uz, e]) => s + Math.abs(ux * ax + uz * az) * e, 0);
    const rB = axes(B).reduce((s, [ux, uz, e]) => s + Math.abs(ux * ax + uz * az) * e, 0);
    const dist = dx * ax + dz * az;
    const depth = rA + rB - Math.abs(dist);
    if (depth <= 0) return null;
    if (!best || depth < best.depth) {
      const sg = dist < 0 ? -1 : 1;
      best = { nx: ax * sg, nz: az * sg, depth };
    }
  }
  // Kontaktpunkt: Ecken, die im anderen Kasten stecken (gemittelt)
  const pts = [];
  for (const p of corners(B)) if (inside(A, p[0], p[1], best.depth + 0.02)) pts.push(p);
  for (const p of corners(A)) if (inside(B, p[0], p[1], best.depth + 0.02)) pts.push(p);
  let px, pz;
  if (pts.length) {
    px = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    pz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  } else { px = (A.x + B.x) / 2; pz = (A.z + B.z) / 2; }
  best.px = px; best.pz = pz;
  return best;
}

// Stoßimpuls zwischen A und B am Kontakt c (Normale von A nach B).
// Körper: { m, I, vx, vz, w, x, z } — m/I = Infinity für unbewegliche Dinge (Wand, Zug).
// Ändert Geschwindigkeiten (und mit separate=true die Lage). Rückgabe: Normalimpuls j (N·s).
export function resolve(A, B, c, e = 0.3, mu = 0.5, separate = true) {
  const iA = 1 / A.m, iB = 1 / B.m, iIA = 1 / A.I, iIB = 1 / B.I;
  const rAx = c.px - A.x, rAz = c.pz - A.z, rBx = c.px - B.x, rBz = c.pz - B.z;
  const vAx = A.vx + A.w * rAz, vAz = A.vz - A.w * rAx;
  const vBx = B.vx + B.w * rBz, vBz = B.vz - B.w * rBx;
  const rvx = vBx - vAx, rvz = vBz - vAz;
  const vn = rvx * c.nx + rvz * c.nz;
  let j = 0;
  if (vn < 0) {
    const cA = cross(rAx, rAz, c.nx, c.nz), cB = cross(rBx, rBz, c.nx, c.nz);
    const K = iA + iB + cA * cA * iIA + cB * cB * iIB;
    // bei sehr kleinem Aufprall kein Abprallen (sonst Zittern)
    const ee = Math.abs(vn) < 1 ? 0 : e;
    j = -(1 + ee) * vn / K;
    apply(A, B, c.nx * j, c.nz * j, rAx, rAz, rBx, rBz);
    // Reibung entlang der Berührfläche (Coulomb: höchstens μ·j)
    let tx = rvx - vn * c.nx, tz = rvz - vn * c.nz;
    const tl = Math.hypot(tx, tz);
    if (tl > 1e-4) {
      tx /= tl; tz /= tl;
      const tA = cross(rAx, rAz, tx, tz), tB = cross(rBx, rBz, tx, tz);
      const Kt = iA + iB + tA * tA * iIA + tB * tB * iIB;
      const jt = Math.max(-mu * j, -tl / Kt);
      apply(A, B, tx * jt, tz * jt, rAx, rAz, rBx, rBz);
    }
  }
  if (separate && c.depth > 0.005) {
    // Überlappung im Verhältnis der inversen Massen auflösen
    const tot = iA + iB;
    if (tot > 0) {
      const k = (c.depth - 0.005) / tot;
      A.x -= c.nx * k * iA; A.z -= c.nz * k * iA;
      B.x += c.nx * k * iB; B.z += c.nz * k * iB;
    }
  }
  return j;
}
function apply(A, B, Px, Pz, rAx, rAz, rBx, rBz) {
  if (A.m < Infinity) { A.vx -= Px / A.m; A.vz -= Pz / A.m; A.w -= cross(rAx, rAz, Px, Pz) / A.I; }
  if (B.m < Infinity) { B.vx += Px / B.m; B.vz += Pz / B.m; B.w += cross(rBx, rBz, Px, Pz) / B.I; }
}

// --- Adapter für die Car-Klasse (Geschwindigkeit im Fahrzeugsystem) ---
export function carBody(car) {
  const s = Math.sin(car.heading), c = Math.cos(car.heading);
  return {
    x: car.x, z: car.z, h: car.heading, hw: car.hw || CAR_HW, hl: car.hl || CAR_HL, m: car.m, I: car.Iz,
    vx: car.vx * s + car.vy * c, vz: car.vx * c - car.vy * s, w: car.w,
  };
}
export function writeCar(car, b) {
  const s = Math.sin(car.heading), c = Math.cos(car.heading);
  car.x = b.x; car.z = b.z; car.w = b.w;
  car.vx = b.vx * s + b.vz * c;
  car.vy = b.vx * c - b.vz * s;
}
// Ein harter Stoß bringt das Auto aus dem kontrollierten Drift
export function knock(car, dv) {
  car.impact = Math.max(car.impact || 0, dv);
  if (dv > 3) { car.driftMode = false; car.driftT = 0; }
}

// Strahl gegen gedrehten Kasten im Grundriss (Slab-Test). Rückgabe: Eintrittsabstand t oder Infinity.
export function rayBox(x, z, dx, dz, maxT, bx, bz, h, hl, hw) {
  const s = Math.sin(h), co = Math.cos(h), rx = x - bx, rz = z - bz;
  const of = rx * s + rz * co, oq = rx * co - rz * s, df = dx * s + dz * co, dq = dx * co - dz * s;
  let t0 = 0, t1 = maxT;
  for (const [o, dd, e] of [[of, df, hl], [oq, dq, hw]]) {
    if (Math.abs(dd) < 1e-9) { if (Math.abs(o) > e) return Infinity; continue; }
    let a = (-e - o) / dd, b = (e - o) / dd;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
  }
  return t0 <= t1 ? t0 : Infinity;
}
