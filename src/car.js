// Fahrphysik: Einspur-Modell mit Reifen-Schräglauf, Traktionskreis,
// Handbremse, Hinterradantrieb, Schaltgetriebe (automatisch), Turbo.
import { WHEEL_R, WHEELBASE } from './carModel.js';
import { GROUND } from './geo.js';

import { resolve, CAR_HW, CAR_HL } from './physics.js';

const G = 9.81;
// Umriss für die Wandkollision: Ecken, Bug/Heck-Mitte, Seiten (vorn/Mitte/hinten)
const HULL = [[CAR_HW, CAR_HL], [-CAR_HW, CAR_HL], [CAR_HW, -CAR_HL], [-CAR_HW, -CAR_HL], [0, CAR_HL + 0.1], [0, -CAR_HL - 0.1],
  [CAR_HW + 0.05, 0], [-CAR_HW - 0.05, 0], [CAR_HW, 1.15], [-CAR_HW, 1.15], [CAR_HW, -1.15], [-CAR_HW, -1.15]];
// Rennachse (st.raceAxle): ab 10 m/s wächst der Seitenhalt, voll ab 30 m/s. Hinten mehr als vorn (Heck bleibt ruhig],
// steifere Führung = kleinerer Schräglauf. f/r = Haftung quer vorn/hinten, c = Schräglaufsteife. Nicht im Drift, längs unverändert.
export const RACE_AXLE = { f: 0.16, r: 0.26, c: 0.6 };
export const raceRamp = (st, vx) => (st.raceAxle || 0) * Math.max(0, Math.min(1, (vx - 10) / 20));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// Reifenkurve: linear bis zum Haftmaximum, danach Abfall auf Gleitreibung
function tire(alpha, C, cap, slide) {
  const peak = cap / C;
  const a = Math.abs(alpha);
  if (a <= peak) return -C * alpha;
  const k = Math.min(1, (a - peak) / 0.3);
  return -Math.sign(alpha) * cap * (1 - (1 - slide) * k);
}

export class Car {
  constructor(stats, world) {
    this.world = world;
    this.setStats(stats);
    this.reset(0, 0, 0);
  }
  setStats(st) {
    if (!this.st || this.st.nitroCap !== st.nitroCap) this.nitroLeft = st.nitroCap || 0; // neue Flasche = voll
    this.st = st;
    this.m = st.mass;
    this.L = st.wb || WHEELBASE;
    this.wr = st.wheelR || WHEEL_R;
    this.b = st.frontBias * this.L;   // Schwerpunkt -> Hinterachse
    this.a = this.L - this.b;         // Schwerpunkt -> Vorderachse
    this.Iz = this.m * 1.7;
  }
  reset(x, z, heading, y) {
    this.x = x; this.z = z; this.heading = heading;
    this.y = y ?? (this.world ? this.world.topAt(x, z, -100) : 0);
    this.vx = 0; this.vy = 0; this.w = 0; this.vY = 0;
    this.gear = 0; this.rpm = 900; this.boost = 0; this.shiftT = 0;
    this.steerAngle = 0; this.ax = 0; this.ay = 0;
    this.wheelspin = false; this.slipR = 0; this.slipF = 0; this.beta = 0;
    this.roll = 0; this.pitch = 0; this.slope = 0; this.wheelRot = 0;
    this.impact = 0; this.reverse = false; this.airborne = false; this.inWater = false;
    this.nitroLeft = this.st.nitroCap || 0; this.nitroOn = false; this.purge = 0;
    this.throttle = 0; this.driftMode = false; this.driftT = 0; this.offT = 0; this.backfire = 0; this.lastThrottle = 0;
  }
  get speed() { return Math.hypot(this.vx, this.vy); }
  get kmh() { return Math.abs(this.vx) * 3.6; }
  get gearLabel() { return this.reverse ? 'R' : this.shiftT > 0 ? '-' : String(this.gear + 1); }

  // Prüfpunkte am Fahrzeugumriss [quer, längs], die in einem Block stecken
  hitPoints(x, z, th) {
    const w = this.world;
    const s = Math.sin(th), c = Math.cos(th);
    const out = [];
    for (const p of HULL) {
      const [l, f] = p;
      // Welt: vorwärts=(s,c), links=(c,-s)
      const px = x + f * s + l * c, pz = z + f * c - l * s;
      if (w.topAt(px, pz, this.y) > this.y + 1.1) out.push(p);
    }
    return out;
  }
  hits(x, z, th) { return this.hitPoints(x, z, th).length > 0; }

  torqueAt(rpm) {
    const x = rpm / this.st.maxRpm;
    const k = (x - 0.65) / 0.65;
    return this.st.torque * (0.62 + 0.38 * Math.max(0, 1 - k * k));
  }

  update(dt, inp) {
    const st = this.st;
    this.impact = 0;
    const throttle = clamp(inp.throttle || 0, 0, 1);
    const brake = clamp(inp.brake || 0, 0, 1);
    this.throttle = throttle;

    // Rückwärtsgang-Logik: Bremse bei Stillstand = rückwärts
    if (brake > 0.1 && this.vx < 0.8 && throttle < 0.1) this.reverse = true;
    if (throttle > 0.1 && this.vx > -0.8) this.reverse = false;

    // --- Motor / Getriebe ---
    const ratios = st.ratios;
    const wheelRpm = Math.abs(this.vx) / this.wr * 60 / (2 * Math.PI);
    let rpmWheel = wheelRpm * (this.reverse ? 3.2 : ratios[this.gear]) * st.final;
    if (!this.reverse && this.shiftT <= 0) {
      if (rpmWheel > st.maxRpm * 0.95 && this.gear < ratios.length - 1) { this.gear++; this.shiftT = st.shiftTime; this.shifted = 'up'; }
      else if (this.gear > 0 && rpmWheel < st.maxRpm * 0.42) { this.gear--; this.shiftT = st.shiftTime * 0.6; this.shifted = 'down'; }
    }
    if (this.shiftT > 0) this.shiftT -= dt;
    rpmWheel = wheelRpm * (this.reverse ? 3.2 : ratios[this.gear]) * st.final;
    // Kupplung schleift im 1. Gang
    let rpmTarget = Math.max(rpmWheel, 900 + ((this.gear === 0 || this.reverse) ? (throttle + (this.reverse ? brake : 0)) * Math.min(3200, st.maxRpm * 0.6) : 0));
    if (this.wheelspin || (inp.handbrake && throttle > 0.2)) rpmTarget = Math.max(rpmTarget, st.maxRpm * (0.7 + 0.28 * throttle));
    this.rpm += (rpmTarget - this.rpm) * Math.min(1, dt * 12);
    this.rpm = clamp(this.rpm, 850, st.maxRpm);
    // Turbo
    if (st.boost > 0) {
      const target = throttle > 0.5 && this.rpm > st.maxRpm * 0.4 ? st.boost : 0;
      const rate = target > this.boost ? dt / st.lag : dt / 0.12;
      this.prevBoost = this.boost;
      this.boost += (target - this.boost) * Math.min(1, rate);
    }
    // Kompressor: Verdränger (Roots/Schraube) = Druck ab Standgas, Zentrifugal = steigt mit der Drehzahl
    const cb = st.cBoost ? st.cBoost * (st.cKind === 'centri' ? Math.min(1, (this.rpm / st.maxRpm) ** 2 * 1.15) : Math.min(1, 0.55 + this.rpm / st.maxRpm)) : 0;
    this.cboostNow = cb;
    // Nitro: nur mit Gas und ab 2500 U/min, leert die Flasche; füllt sich langsam wieder auf (Arcade)
    this.nitroOn = !!(inp.nitro && st.nitroShot > 0 && this.nitroLeft > 0 && throttle > 0.3 && this.rpm > 2500 && !this.reverse);
    if (this.nitroOn) this.nitroLeft = Math.max(0, this.nitroLeft - dt);
    else if (st.nitroCap) this.nitroLeft = Math.min(st.nitroCap, this.nitroLeft + dt * st.nitroCap / 45);
    if (inp.nitro && !this.nitroPrev && st.nitroPurge) this.purge = 0.6; // Spülventil: weiße Wolke vorn
    this.nitroPrev = !!inp.nitro; this.purge = Math.max(0, this.purge - dt);
    const limiter = this.rpm >= st.maxRpm - 20;
    let T = this.torqueAt(this.rpm) * (1 + this.boost + cb + (this.nitroOn ? st.nitroShot : 0));
    let Fd = 0;
    if (this.shiftT <= 0 && !limiter) {
      if (this.reverse) Fd = -T * 3.2 * st.final * (st.eff || 0.9) / this.wr * brake * 0.6;
      else Fd = T * ratios[this.gear] * st.final * (st.eff || 0.9) / this.wr * throttle;
    }

    // --- Lenkung ---
    const spd = this.speed;
    this.beta = spd > 2 ? Math.atan2(this.vy, Math.abs(this.vx)) : 0;
    const lock = st.steerLock || 1; // Lenkwinkel-Kit: mehr Einschlag
    const maxSteer = clamp((0.6 - clamp(spd / 40, 0, 1) * 0.3) * Math.sqrt(lock) + Math.abs(this.beta) * 1.0, 0.26, 0.7 * lock);
    const steerIn = clamp(inp.steer || 0, -1, 1);
    let steerTarget = -steerIn * maxSteer;
    if (!this.driftMode && this.vx > 10) {
      // Lenkhilfe bei Tempo: Vorderräder nur so weit einschlagen, wie die Reifen Seitenhalt
      // aufbauen (knapp über dem Haftmaximum). Mehr Einschlag würde nur schieben (Untersteuern).
      // Grip der Vorderreifen (Reifen, Fahrwerk, Abtrieb) bestimmt so, wie scharf das Auto einlenkt.
      const vAlignF = Math.atan2(this.vy + this.a * this.w, this.vx);
      const dfF = 1 + (st.dfF || 0) * this.vx * this.vx / (G * this.m * this.b / this.L);
      // In der Stadt (unter 20 m/s) darf man weiter einschlagen und das Auto enger um die Ecke schieben
      // Rutschiges Heck (Drift-Reifen) = etwas weniger Einschlag, damit es nicht sofort ausbricht
      const ra = raceRamp(st, this.vx);
      const peak = st.muF * dfF * (1 + RACE_AXLE.f * ra) / (10 * (1 + RACE_AXLE.c * ra)) * 1.25 * Math.sqrt(lock) * Math.sqrt(Math.min(1, st.muR / st.muF)) * (1 + clamp((20 - this.vx) / 10, 0, 1) * 1.5);
      // Nur Einschlag wegnehmen, nie selbst gegenlenken (sonst schaukelt sich das Heck auf)
      steerTarget = clamp(steerTarget, Math.min(0, vAlignF - peak), Math.max(0, vAlignF + peak));
    }
    if (this.driftMode && this.vx > 3) {
      // Im Drift lenkt man gegen: Vorderräder zeigen in Fahrtrichtung, die Eingabe
      // lenkt von dort aus etwas ein (enger) oder weiter gegen (Drift öffnen)
      const vAlign = Math.atan2(this.vy + this.a * this.w, this.vx);
      steerTarget = clamp(vAlign * 0.92 - steerIn * 0.2 * lock, -0.75 * lock, 0.75 * lock);
    }
    this.steerAngle += (steerTarget - this.steerAngle) * Math.min(1, dt * 22);

    // --- Drift-Zustand ---
    // Driften startet NUR über inp.handbrake (= Bremspedal ganz oben, Drift-Zone): einmal antippen
    // (+ lenken) = Drift. Sonst fährt das Auto normal mit Grip (Traktions-/Stabilitätshilfe).
    const absB = Math.abs(this.beta);
    if (inp.handbrake && !this.hbPrev) this.hbArm = 0.45; // Tipp merkt sich kurz, falls erst danach gelenkt wird
    this.hbPrev = !!inp.handbrake;
    this.hbArm = Math.max(0, (this.hbArm || 0) - dt);
    if (!this.driftMode && this.hbArm > 0 && spd > 6 && !this.airborne && Math.abs(steerIn) > 0.15) {
      // Lenken nach rechts dreht die Nase nach rechts → β > 0
      this.driftMode = true; this.driftT = 0; this.offT = 0; this.hbArm = 0;
      this.driftDir = absB > 0.12 ? Math.sign(this.beta) : Math.sign(steerIn);
    }
    if (this.driftMode && absB > 0.15) this.driftDir = Math.sign(this.beta);
    if (this.driftMode) {
      this.driftT += dt;
      this.offT = throttle < 0.1 && !inp.handbrake ? this.offT + dt : 0;
      // Lenkrad gerade oder gegen die Driftrichtung = Drift aussteuern: Winkel läuft zurück, dann Grip
      const relIn = steerIn * (this.driftDir || 1);
      this.straightT = relIn < 0.15 && this.driftT > 0.3 ? (this.straightT || 0) + dt : 0;
      // Ende: zu langsam, in der Luft, Auto wieder gerade, gerade gelenkt, Gas weg oder Fußbremse
      if (spd < 5 || this.airborne || (absB < 0.1 && this.driftT > 0.5) || (this.straightT > 0.2 && absB < 0.22) || this.straightT > 0.7 || this.offT > 0.6 || brake > 0.1) { this.driftMode = false; this.driftT = 0; this.straightT = 0; }
    }
    // Fehlzündung beim Gaswegnehmen bei hoher Drehzahl
    if (this.lastThrottle > 0.5 && throttle < 0.1 && this.rpm > st.maxRpm * 0.7) this.backfire = 0.25;
    this.backfire = Math.max(0, this.backfire - dt);
    this.lastThrottle = throttle;

    // --- Boden ---
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    const w = this.world;
    // surf: befahrbare Fahrzeuge (Autotransporter-Rampe), liefert Höhe oder -Infinity
    let surfTop = -Infinity;
    const sample = (f) => {
      const px = this.x + f * Math.sin(this.heading), pz = this.z + f * Math.cos(this.heading);
      let t = w.topAt(px, pz, this.y);
      if (this.surf) { const e = this.surf(px, pz, this.y); if (e > t) { t = e; surfTop = Math.max(surfTop, e); } }
      return t <= this.y + 1.1 ? t : -1;
    };
    const tF = sample(1.4), tR = sample(-1.4), tC = sample(0);
    // Am Hang liegt die Wagenmitte zwischen Vorder- und Hinterachse (sonst schwebt das Auto); an Kanten und Böschungen zählt der höchste Punkt
    const ramp = tF >= 0 && tR >= 0 && Math.abs(tF - tR) < 0.95; // bis 34 %, steiler ist keine Straße
    const groundY = ramp ? Math.max((tF + tR) / 2, tC) : Math.max(tF, tR, tC, -50);
    // Steigung unter dem Auto: die Höhe wächst beim Fahren sofort mit (unten in den Teilschritten). Nur nachgezogen
    // hinkte sie bei Tempo > 1 m hinterher, dann galt die Straße vor dem Auto als Wand.
    let climb = 0, rolling = false;
    this.onSurf = surfTop > -Infinity && surfTop >= groundY - 0.01 && this.y <= groundY + 0.35;
    if (groundY >= this.y - 0.05) {
      this.y += (groundY - this.y) * Math.min(1, dt * 14);
      this.vY = 0;
      this.airborne = false;
      rolling = ramp;
      if (ramp) climb = Math.max(0, (tF - tR) / 2.8);
    } else {
      this.vY -= G * dt;
      this.y += this.vY * dt;
      if (this.y <= groundY) { this.y = groundY; this.vY = 0; }
      this.airborne = this.y > groundY + 0.35;
    }
    if (tF >= 0 && tR >= 0) this.slope += (Math.atan2(tF - tR, 2.8) - this.slope) * Math.min(1, dt * 8);
    this.inWater = w.isWater(this.x, this.z) && this.y < GROUND - 1.2;

    // --- Integration in Teilschritten ---
    const N = Math.max(4, Math.ceil(spd * dt / 0.7)), h = dt / N; // wenig Bilder + hohes Tempo: höchstens 0,7 m je Schritt
    const m = this.m, a = this.a, b = this.b;
    let axAcc = 0, ayAcc = 0;
    for (let i = 0; i < N; i++) {
      const transfer = clamp(m * this.ax * 0.5 / this.L, -m * G * 0.25, m * G * 0.25);
      // Abtrieb wächst mit v²: Grundabtrieb jedes Autos + Splitter/Schweller vorn, Flügel/Diffusor hinten
      const v2 = this.airborne ? 0 : this.vx * this.vx;
      const Nf = m * G * b / this.L - transfer + (st.dfF || 0) * v2;
      const Nr = m * G * a / this.L + transfer + (st.dfR || 0) * v2;
      const ra = this.driftMode || inp.handbrake ? 0 : raceRamp(st, this.vx), kC = 1 + RACE_AXLE.c * ra;
      const Cf = 10 * Nf * kC, Cr = 11 * Nr * kC;
      const d = this.steerAngle;
      const grip = this.airborne ? 0.05 : 1;
      // Vorderrad
      const vfx = this.vx, vfy = this.vy + a * this.w;
      const cd = Math.cos(d), sd = Math.sin(d);
      const longF = vfx * cd + vfy * sd, latF = -vfx * sd + vfy * cd;
      const aF = Math.atan2(latF, Math.max(Math.abs(longF), 1.2));
      const capF = st.muF * Nf * grip * (1 + RACE_AXLE.f * ra);
      const FyF = tire(aF, Cf, capF * 1.04, 0.9);
      // Hinterrad
      const latR = this.vy - b * this.w;
      const aR = Math.atan2(latR, Math.max(Math.abs(this.vx), 1.2));
      const capR = st.muR * Nr * grip;
      let FxR = 0, FyR = 0;
      this.wheelspin = false; this.spinAmt = 0;   // spinAmt 0..1: wie stark die Hinterräder durchdrehen (Rauch)
      // Rutschender Reifen: Reibkraft wirkt genau gegen die Rutschrichtung der Aufstandsfläche
      // (Gleitreibung ≈ 0,9 × Haftgrenze). sx = Rad-Umfangsschlupf längs, sy = quer.
      const slideForce = (sx, sy, F) => {
        const sm = Math.hypot(sx, sy);
        const k = F * Math.min(1, sm / 0.8) / Math.max(1e-3, sm);
        FxR = -sx * k; FyR = -sy * k;
      };
      if (inp.handbrake && Math.abs(this.vx) > 0.5) {
        // Handbremse blockiert die Hinterräder: sie rutschen, Heck verliert Seitenhalt
        slideForce(this.vx, latR, capR * 0.85);
        FxR = Math.sign(FxR) * Math.min(Math.abs(FxR), Math.abs(this.vx) * m / h * 0.5);
      } else if (this.driftMode && this.vx > 2) {
        // Drift: Hinterräder drehen mit Gas durch. Die Reibkraft zeigt dann schräg nach vorn
        // (in Fahrzeug-Längsrichtung) → schiebt das Auto um die Kurve statt es zu bremsen.
        const power = clamp(Fd / Math.max(1, capR), 0.35, 1.6);
        const spin = throttle * power * 9 + 0.6; // Umfangsgeschwindigkeit über vx (m/s)
        const sy = latR;
        if (Math.abs(sy) < 0.6 && throttle < 0.2) { FxR = Fd; FyR = tire(aR, Cr, capR, 0.95); }
        else { slideForce(-spin, sy, capR * 0.92); this.wheelspin = throttle > 0.3; this.spinAmt = this.wheelspin ? clamp(throttle * power, 0, 1) : 0; }
      } else {
        // Normal fahren: Traktionskontrolle ab Stadttempo, Reifen bleiben in der Haftung
        const capLong = capR * 1.35; // Reifen übertragen längs mehr Kraft als quer
        let usage = Math.abs(Fd) / Math.max(1, capLong);
        if (usage > 1 && spd < 8) { this.wheelspin = true; this.spinAmt = clamp(0.2 + (usage - 1) / 0.45, 0, 1) /* schwache Autos: etwas Grundrauch */; FxR = Math.sign(Fd) * capLong * 0.92; usage = 1.3; }
        else { FxR = Math.sign(Fd) * Math.min(Math.abs(Fd), capLong * 0.9); usage = Math.min(usage, 0.9); }
        // Burnout (Gas + Bremse im Stand): Vorderbremse hält, Hinterräder drehen durch – auch schwache Autos etwas
        if (throttle > 0.7 && brake > 0.5 && spd < 3) { this.wheelspin = true; this.spinAmt = Math.max(this.spinAmt, 0.25); }
        const u = usage * 0.7;
        FyR = tire(aR, Cr, capR * (1 + RACE_AXLE.r * ra) * Math.sqrt(Math.max(0.2, 1 - u * u)), 0.95);
      }
      // Bremse (Fußbremse wenn vorwärts rollend und nicht Rückwärtsgang)
      let Fb = 0;
      if (brake > 0 && !this.reverse) Fb = -Math.sign(this.vx) * Math.min(m * G * 0.95 * brake * grip * (st.brakeF || 1), Math.abs(this.vx) * m / h);
      if (throttle > 0 && this.vx < -0.5) Fb = Math.min(m * G * 0.9 * throttle, Math.abs(this.vx) * m / h);
      // Widerstände
      const drag = -st.drag * this.vx * Math.abs(this.vx) - Math.sign(this.vx) * Math.min(Math.abs(this.vx) * m / h, m * 0.12 * (throttle > 0 ? 1 : 2.2));
      const slopeF = -m * G * Math.sin(this.slope) * 0.6;
      const Fx = FxR - FyF * sd + Fb + drag + slopeF;
      const Fy = FyF * cd + FyR - 0.3 * this.vy * Math.abs(this.vy);
      const ax = Fx / m, ay = Fy / m;
      // Nur die echten Kräfte: die Mitdrehung des Fahrzeug-Koordinatensystems passiert unten
      // beim Umrechnen Welt ↔ Auto (früher doppelt gerechnet → Scheinkraft zog nach außen/hinten).
      this.vx += ax * h;
      this.vy += ay * h;
      let dw = (a * FyF * cd - b * FyR) / this.Iz;
      this.w += dw * h;
      this.w -= this.w * 0.2 * h;
      const be = Math.atan2(this.vy, Math.max(0.5, Math.abs(this.vx)));
      if (this.driftMode && this.vx > 4) {
        // Driftwinkel folgt Gas + Lenkung: reinlenken = mehr Winkel, gegenlenken = weniger
        const dir = this.driftDir || 1;
        const rel = steerIn * dir;
        // Mehr Lenkeinschlag erlaubt größere Driftwinkel; die Sperre hält beide Hinterräder gleichmäßig am Durchdrehen
        const lk = st.steerLock || 1;
        // Reinlenken hält den Drift (mehr Lenkung = mehr Winkel); gerade/gegenlenken = Winkel läuft auf 0
        const into = clamp((rel - 0.15) / 0.85, 0, 1);
        const target = rel < 0.15 ? dir * 0.04 : dir * clamp(0.2 + throttle * (0.14 + 0.03 * (st.lsd || 0)) + into * 0.38 * lk, 0.1, 0.75 + (lk - 1) * 0.45);
        // dβ/dt = ωv − ω  →  ω so wählen, dass β zum Zielwinkel läuft
        const vAng = this.heading + be;
        let wv = this.prevVAng === undefined ? this.w : (vAng - this.prevVAng) / h;
        if (Math.abs(wv) > 6) wv = this.w;
        this.wvS = (this.wvS ?? wv) + (wv - (this.wvS ?? wv)) * 0.15;
        const wDesired = this.wvS - 3.0 * (target - be);
        this.w += (wDesired - this.w) * Math.min(1, 7 * h);
        this.prevVAng = vAng;
      } else {
        this.prevVAng = undefined;
        // Stabilitätshilfe (ESP): ohne Drift-Modus wird das Heck wieder eingefangen
        const lim = inp.handbrake ? 0.75 : 0.07 - 0.03 * ra;
        if (Math.abs(this.vx) > 4 && Math.abs(be) > lim) this.w += (be - Math.sign(be) * lim) * (inp.handbrake ? 9 : 5 + 30 * Math.max(0, Math.abs(be) - 0.15)) * h * Math.sign(this.vx); // weiter quer = kräftiger einfangen
      }
      axAcc += ax; ayAcc += ay;
      this.slipF = aF; this.slipR = aR;

      // Stillstand
      if (Math.abs(this.vx) < 0.15 && Math.abs(this.vy) < 0.3 && throttle === 0 && !(this.reverse && brake > 0)) {
        this.vx *= 0.8; this.vy *= 0.8; this.w *= 0.8;
      }

      // Bewegung in der Welt
      const th = this.heading;
      const sn = Math.sin(th), cs = Math.cos(th);
      let wx = this.vx * sn + this.vy * cs;
      let wz = this.vx * cs - this.vy * sn;
      // Wand/Gebäude: Stoß am echten Kontaktpunkt (Ecke/Seite), Wand hat Masse ∞.
      // Trifft nur eine Ecke, entsteht ein Drehmoment → das Auto dreht sich weg.
      if (!this.hits(this.x, this.z, th)) {
        for (let it = 0; it < 3; it++) {
          const nTh = th + this.w * h, nx = this.x + wx * h, nz = this.z + wz * h;
          const pen = this.hitPoints(nx, nz, nTh);
          if (!pen.length) break;
          const body = { x: this.x, z: this.z, m: this.m, I: this.Iz, vx: wx, vz: wz, w: this.w };
          const wall = { x: 0, z: 0, m: Infinity, I: Infinity, vx: 0, vz: 0, w: 0 };
          const v0x = wx, v0z = wz;
          for (const [l, f] of pen) {
            // Kontaktpunkt in der aktuellen Lage, Normale aus dem Blockraster (Wände sind achsparallel)
            const px = this.x + f * sn + l * cs, pz = this.z + f * cs - l * sn;
            const qx = nx + f * Math.sin(nTh) + l * Math.cos(nTh), qz = nz + f * Math.cos(nTh) - l * Math.sin(nTh);
            const ddx = qx - px, ddz = qz - pz;
            const bx = this.world.topAt(px + ddx, pz, this.y) > this.y + 1.1, bz = this.world.topAt(px, pz + ddz, this.y) > this.y + 1.1;
            let n0x = 0, n0z = 0;
            if (bx && !bz) n0x = -Math.sign(ddx);
            else if (bz && !bx) n0z = -Math.sign(ddz);
            else if (Math.abs(ddx) > Math.abs(ddz)) n0x = -Math.sign(ddx); else n0z = -Math.sign(ddz);
            if (!n0x && !n0z) continue;
            // Normale zeigt von der Wand (A) zum Auto (B)
            resolve(wall, body, { nx: n0x, nz: n0z, px, pz, depth: 0 }, 0.25, 0.45, false);
          }
          wx = body.vx; wz = body.vz; this.w = body.w;
          this.impact = Math.max(this.impact, Math.hypot(wx - v0x, wz - v0z));
        }
        const nTh = th + this.w * h, nx = this.x + wx * h, nz = this.z + wz * h;
        if (!this.hits(nx, nz, nTh)) { this.x = nx; this.z = nz; this.heading = nTh; }
        else if (!this.hits(nx, nz, th)) { this.x = nx; this.z = nz; this.w = 0; }
        // sonst: an Ort und Stelle bleiben, die neue Geschwindigkeit zeigt schon von der Wand weg
      } else {
        // steckt schon fest (z. B. nach Teleport): frei bewegen lassen
        this.heading = th + this.w * h; this.x += wx * h; this.z += wz * h;
      }
      if (this.impact > 3) { this.driftMode = false; this.driftT = 0; }
      if (rolling && this.vx > 0) {
        this.y += this.vx * climb * h;
        // schnell: bis zu 1 m je Teilschritt, da beginnt der Hang mitten im Bild → Steigung neu lesen
        if (this.vx > 25) { const f = sample(1.4), q = sample(-1.4); if (f >= 0 && q >= 0 && Math.abs(f - q) < 0.95) climb = Math.max(0, (f - q) / 2.8); }
      }
      const sn2 = Math.sin(this.heading), cs2 = Math.cos(this.heading);
      this.vx = wx * sn2 + wz * cs2;
      this.vy = wx * cs2 - wz * sn2;
    }
    this.ax = axAcc / N; this.ay = ayAcc / N;
    this.wheelRot += this.vx * dt / this.wr;
    // Optik: Wanken/Nicken je nach Fahrwerk
    // Wanken/Nicken nur so weit, dass die Räder nie durch Kotflügel/Radlauf schauen:
    // Radlauf hat 9 cm Luft über dem Reifen, davon höchstens 2,5 cm für die Bewegung
    const rollMax = Math.min(0.14, 0.025 / 0.78), pitchMax = Math.min(0.08, 0.025 / ((st.wb || 2.5) / 2));
    const rollT = clamp(this.ay * 0.012 * st.roll + (this.driftMode ? -Math.sign(this.beta) * 0.035 : 0), -rollMax, rollMax);
    const pitchT = clamp(-this.ax * 0.008 * st.roll, -pitchMax, pitchMax);
    this.roll += (rollT - this.roll) * Math.min(1, dt * 6);
    this.pitch += (pitchT - this.pitch) * Math.min(1, dt * 6);
    // Wanken + Nicken zusammen höchstens 2,5 cm an der Radecke (sonst addieren sie sich und der Reifen stößt durch den Kotflügel)
    { const hw = (st.wb || 2.5) / 2, mv = Math.abs(this.roll) * 0.78 + Math.abs(this.pitch) * hw; if (mv > 0.025) { const k = 0.025 / mv; this.roll *= k; this.pitch *= k; } }
    this.drifting = spd > 7 && Math.abs(this.beta) > 0.22 && !this.airborne;
  }

  syncModel(model) {
    model.group.position.set(this.x, this.y, this.z);
    model.group.rotation.set(0, this.heading, 0);
    model.body.rotation.set(this.pitch, 0, this.roll);
    model.group.rotateX(-this.slope);
    model.popup?.fahrt(Math.hypot(this.vx, this.vy || 0), model.headlight.visible); // Klappscheinwerfer (NSX): beim Fahren und nachts oben
    for (const wh of model.wheels) {
      wh.spin.rotation.x = (this.wheelspin || (this.driftMode && this.throttle > 0.3)) && !wh.front ? this.wheelRot * 2.5 : this.wheelRot;
      if (wh.front) wh.pivot.rotation.y = Math.max(-(model.steerVis ?? 9), Math.min(model.steerVis ?? 9, this.steerAngle)); // tiefe Autos: sichtbarer Einschlag begrenzt
    }
  }
}
