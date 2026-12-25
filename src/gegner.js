// Gegner im Straßenrennen (Julius, 2026-12-23): fahren mit echter Fahrphysik (car.js), aber nicht alle auf der
// Ideallinie. Jeder hat eine eigene Spur und einen eigenen Stil und reagiert auf den Spieler: Tür zumachen,
// Windschatten und Ausscheren, Platz lassen oder drängeln, Kurven anbremsen oder querstellen.
// Das Tempo passt sich an den Spieler an: vorn wird nicht davongefahren, hinten wird aufgeholt – bis auf die
// normale Fahrleistung des Autos bzw. etwas darüber (nie Fernsteuerung, immer Gas/Bremse/Lenkung).
import { speedProfile } from './rennlinie.js';

// spur: Lieblingsspur −1 links … 1 rechts der Ideallinie · schlenker: wie unruhig · block: macht die Tür zu 0–1
// druck: wie dicht er neben dir fährt 0–1 · drift: Anteil der engen Kurven quer · koennen: Kurventempo
export const FAHRER = {
  ben:   { name: 'Ben',    stil: 'Anfänger, fährt weite Bögen', spur: 0.5, schlenker: 0.6, block: 0.2, druck: 0.2, drift: 0.25, koennen: 0.97 },
  mira:  { name: 'Mira',   stil: 'sauber, lässt dir Platz', spur: -0.1, schlenker: 0.2, block: 0.2, druck: 0.1, drift: 0.2, koennen: 1.0 },
  yuki:  { name: 'Yuki',   stil: 'driftet durch jede Gasse', spur: 0.3, schlenker: 0.5, block: 0.3, druck: 0.4, drift: 0.95, koennen: 0.99 },
  lars:  { name: 'Lars',   stil: 'macht innen die Tür zu', spur: -0.3, schlenker: 0.2, block: 0.9, druck: 0.4, drift: 0.2, koennen: 0.98 },
  nina:  { name: 'Nina',   stil: 'bremst spät, sticht innen rein', spur: 0.1, schlenker: 0.3, block: 0.4, druck: 0.6, drift: 0.4, koennen: 1.01 },
  emre:  { name: 'Emre',   stil: 'Drängler, fährt Tür an Tür', spur: -0.5, schlenker: 0.4, block: 0.5, druck: 0.95, drift: 0.3, koennen: 0.98 },
  kaya:  { name: 'Kaya',   stil: 'driftet gern und viel', spur: 0.4, schlenker: 0.4, block: 0.3, druck: 0.3, drift: 0.9, koennen: 1.0 },
  jonas: { name: 'Jonas',  stil: 'bleibt dir im Windschatten', spur: 0, schlenker: 0.2, block: 0.3, druck: 0.5, drift: 0.3, koennen: 1.0 },
  tarek: { name: 'Tarek',  stil: 'Blocker, lässt keinen vorbei', spur: 0.2, schlenker: 0.2, block: 1, druck: 0.6, drift: 0.3, koennen: 0.98 },
  zoe:   { name: 'Zoe',    stil: 'schnell in engen Ecken', spur: -0.2, schlenker: 0.3, block: 0.4, druck: 0.3, drift: 0.6, koennen: 1.01 },
  rico:  { name: 'Rico',   stil: 'spät auf der Bremse, oft quer', spur: 0.3, schlenker: 0.3, block: 0.5, druck: 0.6, drift: 0.75, koennen: 1.01 },
  ilka:  { name: 'Ilka',   stil: 'ruhig und fehlerfrei', spur: 0, schlenker: 0.1, block: 0.5, druck: 0.2, drift: 0.2, koennen: 1.02 },
  vik:   { name: 'Viktor', stil: 'Blocker mit Ellenbogen', spur: -0.3, schlenker: 0.2, block: 0.95, druck: 0.9, drift: 0.35, koennen: 1.0 },
  jade:  { name: 'Jade',   stil: 'Driftkönigin', spur: 0.4, schlenker: 0.4, block: 0.4, druck: 0.4, drift: 1, koennen: 1.02 },
  dante: { name: 'Dante',  stil: 'sticht in jede Lücke', spur: -0.4, schlenker: 0.5, block: 0.6, druck: 0.85, drift: 0.6, koennen: 1.02 },
  suki:  { name: 'Suki',   stil: 'quer rein, gerade raus', spur: 0.2, schlenker: 0.3, block: 0.5, druck: 0.5, drift: 0.9, koennen: 1.02 },
  nyx:   { name: 'Nyx',    stil: 'liest deine Linie und macht zu', spur: 0, schlenker: 0.2, block: 1, druck: 0.7, drift: 0.6, koennen: 1.03 },
  kenji: { name: 'Kenji',  stil: 'alter Hase, driftet im Windschatten', spur: 0.1, schlenker: 0.2, block: 0.6, druck: 0.5, drift: 0.85, koennen: 1.03 },
};

const GRIP = 0.62;      // Anteil der Reifenhaftung, den ein Fahrer mit koennen 1 in Kurven nutzt
const INNEN = 0.6, INNEN_QUER = 1.5;   // Abstand (m) zur Bande an der Innenecke
const OEFFNEN = 0.6;   // wie früh ein Drift vor der Innenbande aufgeht
const VMIN = 0.8, VMAX = 1.1;   // Grenzen der Tempo-Anpassung
// Härte je Klasse D … S+ (Julius, 2026-12-23: jede Klasse schwerer als die davor). 0 = zahm, 1 = gnadenlos:
// mehr Kurventempo, der Favorit will weiter vorn sein, wartet weniger, wird am Schluss weniger nervös, macht weniger Fehler
export const HART = [0.12, 0.24, 0.4, 0.5, 0.62, 0.9];

// Fahrerfeld eines Rennens: die Hauptgegner opp zuerst, dann weitere Fahrer, die zur Klasse passen (FAHRER steht von zahm nach stark)
export function fahrerfeld(opp, n, ci) {
  const K = Object.keys(FAHRER), mitte = 1.5 + ci * 3;
  const rest = K.filter((id) => !opp.includes(id)).sort((a, b) => Math.abs(K.indexOf(a) - mitte) - Math.abs(K.indexOf(b) - mitte));
  return [...opp, ...rest].slice(0, n);
}
// Startplatz k (0 = ganz vorn) von n: Zweierreihen, 9 m Abstand; der letzte steht 5 m nach dem Streckenanfang rechts
export function startplatz(line, k, n) {
  const i = Math.min(line.pts.length - 1, 5 + 9 * (Math.ceil(n / 2) - 1 - (k >> 1))), q = line.pts[i];
  const half = (q.wl + q.wr) / 2, l = (q.wr - q.wl) / 2 + (k % 2 ? 1 : -1) * Math.min(half > 7 ? 3.6 : half > 5 ? 1.75 : 1.5, half);   // vierspurig: Spurmitte; Boulevard: links und rechts vom Mittelstreifen
  return { i, x: q.x - q.dz * l, z: q.z + q.dx * l, h: Math.atan2(q.dx, q.dz), y: q.y };
}

// Platz des Spielers in der Aufstellung: zu viert ganz hinten, in großen Feldern mittendrin (12 Autos: Platz 7), sonst kommt er nie nach vorn
export const spielerPlatz = (n) => (n <= 4 ? n - 1 : n >> 1);

export class Gegner {
  // rang 0 = Favorit (will vorn sein), 1, 2 dahinter, ab 3 das Mittelfeld hinter dem Spieler; form = Anpassung an die letzten Ergebnisse des Spielers (0,94–1,05)
  constructor(car, art, line, rang, form = 1, ci = 0, feld = 4) {   // feld = Teilnehmer: je mehr, desto näher bleibt die Spitze am Spieler
    const h = HART[ci];
    Object.assign(this, { car, art, line, rang, form, h, feld });
    const mu = this.mu = Math.min(car.st.muF, car.st.muR);
    this.prof = speedProfile(line, 9.81 * mu * (GRIP + 0.035 * Math.min(h, 0.6)) * art.koennen, 6 + 0.5 * h);
    this.idx = 0; this.s = 0; this.lat = 0; this.off = 0;   // Fortschritt, seitliche Lage
    this.want = null;                                         // gewünschte seitliche Lage (läuft weich nach)
    this.t = Math.random() * 20;
    this.pace = 1; this.stuck = 0; this.rev = 0; this.lost = 0; this.done = null;
    this.react = 0.15 + Math.random() * 0.35;
    this.turn = 0; this.driftOn = null; this.tap = 0; this.drifts = 0; this.side = 0; this.sideT = 0; this.blockT = 0; this.blockLat = 0;
    this.torque0 = car.st.torque;
  }
  // Fortschritt: nächster Punkt der Linie (nur vorwärts in einem Fenster), Lage quer dazu
  locate(win = 40) { track(this, this.line, this.car.x, this.car.z, win); }

  // Tempo an den Spieler anpassen. me = { s, done }, total = Streckenlänge
  adapt(dt, me, total) {
    const h = this.h;
    const gap = this.s - me.s;
    this.druckVon = gap > 0 && gap < 25;   // der Spieler hängt direkt hinten dran

    // jeder hat einen Wunschabstand, der langsam schwankt: mal zieht er vorbei, mal lässt er abreißen
    // im letzten Drittel werden die Vorderen nervös: der Vorsprung schmilzt, der Spieler kommt heran
    const nerv = this.nerv = Math.max(0, Math.min(1, (this.s / total - 0.6) / 0.25));
    const wish = (this.rang < 2 ? [7 + 18 * h, 10 * h][this.rang] : -9 + 8 * h - (this.rang - 2) * (7 - 3 * h)) - (this.feld - 4) * 0.9 - nerv * 16 * (1 - h) + Math.sin(this.t * 0.23 + this.rang * 2) * 9;
    let p = 1;
    const mitte = this.rang > 2;   // Mittelfeld: lässt den Spieler deutlicher vorbei, sonst hängt er in großen Feldern fest
    if (gap > wish) p = 1 - Math.min(mitte ? 0.24 : 0.2 - 0.1 * h + (this.feld - 4) * 0.008, (gap - wish) * (mitte ? 0.009 : 0.006));         // vorn: früher bremsen, Gas lupfen
    else p = 1 + Math.min(0.1, (wish - gap) * 0.003);                    // hinten: mehr riskieren
    // Schluss: der Führende darf sich nicht mehr absetzen, wer hinten liegt, holt nicht mehr künstlich auf
    if (total - this.s < 220) p = Math.min(p, 0.97 + 0.06 * h);
    p = Math.max(VMIN, Math.min(VMAX, p)) * this.form;
    this.pace += (p - this.pace) * Math.min(1, dt * 0.8);
  }

  // others: [{ s, lat, car, me }] alle anderen im Rennen; cars: Verkehr [{ x, z, y, heading, speed, hl }]
  drive(dt, others, cars) {
    const h = this.h;
    const L = this.line, P = L.pts, n = P.length, c = this.car, A = this.art;
    this.t += dt;
    if (this.done != null) return c.speed > 0.5 ? { throttle: 0, brake: 1, handbrake: false, steer: this.steerTo(this.lat * 0.5, 14).st } : IDLE;
    const v = c.speed, i = this.idx;
    const lim = (a, b) => { let l = 9, r = 9; for (let j = Math.min(n - 1, i + a); j <= Math.min(n - 1, i + b); j += 2) { l = Math.min(l, P[j].wl); r = Math.min(r, P[j].wr); } return [-l, r]; };
    const [lo, hi] = lim(0, 6 + Math.round(v * 0.7));
    const kNow = Math.abs(L.k[Math.min(n - 1, i + Math.round(v * 0.6))]);

    // 1. eigene Spur: auf der Geraden deutlich neben der Ideallinie, in Kurven näher dran
    const mine = A.spur * 2.2 + Math.sin(this.t * 0.5 + this.rang * 2.1) * A.schlenker * 1.3;
    let want = mine * (kNow > 0.03 ? 0.45 : 1);

    // 2. die anderen
    let ahead = null, brakeFor = 99;
    this.sideT -= dt; this.blockT -= dt;
    for (const o of others) {
      if (Math.abs(o.car.y - c.y) > 3) continue;
      const g = o.s - this.s, dl = o.lat - this.lat, ov = o.car.speed;
      // jemand direkt vor mir: ausscheren, auf die Seite mit mehr Platz (kurz festlegen, nicht hin und her)
      if (g > 3.5 && g < 7 + Math.max(0, v - ov) * 1.8 + v * 0.25 && (!ahead || g < ahead.g)) ahead = { g, o, ov };
      // hinter mir und nah dran: Tür zumachen – auf die Linie des Spielers, aber nur ein Schwenk alle 2 s
      if (o.me && g < -4.5 && g > -20 && A.block > 0.05) {
        if (this.blockT <= 0) { this.blockT = 1.2 + (1 - A.block) * 2; this.blockLat = o.lat; }
        want += (this.blockLat - want) * A.block * (this.rang > 2 ? 0.3 : 1) * (1 - (this.nerv || 0) * 0.5) * (kNow > 0.03 ? 0.6 : 0.9);
      }
      // nebeneinander: Platz lassen; Drängler kommen bis auf wenige Zentimeter heran
      if (Math.abs(g) <= 4.8) {
        const room = 2.75 - A.druck * (o.me ? 0.75 : 0.3), sg = Math.abs(dl) > 0.05 ? Math.sign(dl) : (this.rang % 2 ? 1 : -1);
        const edge = o.lat - sg * room;
        want = sg > 0 ? Math.min(want, edge) : Math.max(want, edge);
        if (A.druck > 0.5 && o.me && Math.abs(dl) < 5) want += (edge - want) * (A.druck - 0.3);
        ahead = null;
      }
    }
    if (ahead) {
      if (this.sideT <= 0) {
        const left = ahead.o.lat - lo, right = hi - ahead.o.lat;
        // die Kurveninnenseite ist ein bisschen verlockender
        const kk = L.k[Math.min(n - 1, i + 25)] || 0;
        this.side = right + kk * 40 > left ? 1 : -1; this.sideT = 1.4;
      }
      const tgt = ahead.o.lat + this.side * 2.6;
      if (tgt > lo - 0.6 && tgt < hi + 0.6) want = tgt;
      // passt nicht daneben (enge Gasse): dahinter bleiben statt auffahren
      if (Math.abs(this.lat - ahead.o.lat) < 2.1 && ahead.g < 7 + Math.max(0, v - ahead.ov) * 1.1) brakeFor = Math.min(brakeFor, ahead.ov + (ahead.g - 5.6) * 0.8);
    }

    // 3. Verkehr: ausweichen, zur Not bremsen
    const pt = P[i];
    for (const q of cars) {
      const rx = q.x - c.x, rz = q.z - c.z;
      if (q.hidden || rx * rx + rz * rz > 3600 || Math.abs(q.y - c.y) > 2.5) continue;
      const g = rx * pt.dx + rz * pt.dz;
      if (g < 1 || g > 14 + v * 1.4) continue;
      // Lage quer zur Linie dort, wo das Auto steht
      const j = nearIdx(P, i, Math.min(n - 1, i + Math.round(g * 1.5) + 6), q.x, q.z), pj = P[j];
      const ql = -(q.x - pj.x) * pj.dz + (q.z - pj.z) * pj.dx;
      if (ql < -pj.wl - 2.2 || ql > pj.wr + 2.2) continue;
      const qv = q.speed * (Math.sin(q.heading) * pj.dx + Math.cos(q.heading) * pj.dz);
      const need = 2.5;
      if (Math.abs(want - ql) < need) {
        const a = ql - need, b = ql + need, okA = a >= -pj.wl - 0.4, okB = b <= pj.wr + 0.4;
        if (okA && (!okB || Math.abs(a - this.lat) < Math.abs(b - this.lat))) want = a; else if (okB) want = b;
        else if (Math.abs(this.lat - ql) < 2.2) brakeFor = Math.min(brakeFor, Math.max(0, qv) + Math.max(0, g - 7) * 0.5);
      }
      if (Math.abs(this.lat - ql) < 2.0 && g < (v - qv) * 0.75 + 5) brakeFor = Math.min(brakeFor, Math.max(3, qv + g * 0.55));
    }

    const tf = this.fehler && L.turns[this.turn];
    if (tf && L.cum[tf.i0] - this.s < 18) want = tf.sg > 0 ? lo : hi;
    // Bande an der Innenecke: Abstand lassen, quer deutlich mehr (die Nase zeigt nach innen)
    const tn = L.turns[this.turn];
    let il = lo, ih = hi;
    if (tn && L.cum[tn.i0] - this.s < 6 + v * 0.8 && tn.R < 30) { const e = this.driftOn || this.plan ? INNEN_QUER : INNEN; if (tn.sg > 0) ih = Math.max(lo + 0.3, hi - e); else il = Math.min(hi - 0.3, lo + e); }
    want = Math.max(il, Math.min(ih, want));
    if (this.want === null) this.want = this.lat;
    const rate = (1.2 + v * 0.11) * dt;
    this.want += Math.max(-rate, Math.min(rate, want - this.want));

    // 4. Tempo
    let j = i; while (j < n - 1 && L.cum[j] < this.s + 2 + v * 0.12) j++;
    let vt = this.prof[j] * Math.min(1.03 + 0.02 * h, this.pace);   // aufholen vor allem auf der Geraden, nicht mit unmöglichem Kurventempo
    // außerhalb der Ideallinie ist die Innenbahn enger
    if (tf && L.cum[tf.i0] - this.s < 10) vt *= 0.86;
    vt = Math.min(vt, brakeFor);
    const thrMax = this.pace < 1 ? Math.max(0.55, 1 - (1 - this.pace) * 2) : 1;
    let throttle = v > vt + 0.5 ? 0 : v > vt - 1.5 ? 0.55 : thrMax, brake = v > vt + 1 ? Math.min(1, Math.max(0.25, (v - vt) / 4)) : 0;
    // hinten liegend etwas mehr Druck (höchstens +14 % Drehmoment), damit man nie allein fährt
    c.st.torque = this.torque0 * (this.pace > 1.02 ? 1 + (this.pace - 1.02) * 1.75 : 1);

    // 5. Drift in engen Kurven: anstechen mit der Handbremse, mit Gas halten, zum Ausgang gerade stellen
    const T = L.turns; while (this.turn < T.length && T[this.turn].i1 < i - 2) { this.turn++; this.plan = undefined; this.fehler = false; }
    const tu = T[this.turn];
    if (tu && this.plan === undefined) this.plan = Math.abs(tu.ang) > 0.9 && tu.R < 28 && P[tu.i0].wl + P[tu.i0].wr > 4.1 && P[tu.i1].wl + P[tu.i1].wr > 4.1 && Math.random() < A.drift + (this.copy || 0);
    // (nicht auf schmalen Rampen zwischen Leitwänden)
    // unter Druck kurz vor Schluss: verbremst sich mal und wird nach außen getragen – innen ist Platz
    if (tu && this.plan !== undefined && this.turnSeen !== tu) { this.turnSeen = tu; if (this.nerv > 0.15 && this.druckVon && Math.random() < 0.4 * (1 - 0.85 * h)) { this.fehler = true; this.plan = false; } }
    let hb = false, steer;
    // in engen Kurven näher vor das Auto zielen, sonst schneidet es nach innen in die Leitwand
    const kk = Math.max(Math.abs(L.k[i]), Math.abs(L.k[Math.min(n - 1, i + 6)]));
    const { st, diff } = this.steerTo(this.want, Math.max(4.5, Math.min(5 + v * 0.42, Math.sqrt(2.4 / Math.max(1e-3, kk)) + v * 0.08)));
    // Gas kostet hinten Seitenhalt: je mehr Haftung die Kurve schon braucht, desto weniger Gas (starke Autos)
    throttle *= Math.max(0.25, 1 - 0.8 * Math.min(1, kk * v * v / (9.81 * this.mu)));
    steer = st;
    if (tu && this.plan && !this.driftOn && v > 7.5 && v < vt + 5 && L.cum[tu.i0] - this.s < 1 + v * 0.18 && i < tu.i1 - 5) { this.driftOn = tu; this.tap = 0.2; this.plan = false; this.drifts++; }
    if (this.driftOn) {
      const D = this.driftOn, left = L.cum[D.i1] - this.s;
      this.tap -= dt;
      hb = this.tap > 0;
      // Fahrtrichtung (nicht Nase) auf die Linie lenken: reinlenken = enger, lösen = weiter
      const e = -diff * D.sg;                            // > 0: Kurve muss enger werden
      let rel = hb ? 1 : Math.max(left > 5 ? 0.45 : -0.4, Math.min(1, 0.8 + e * 1.2));
      // Bande an der Innenecke: Drift öffnen, bevor die Nase hängen bleibt
      const room = D.sg > 0 ? P[i].wr - this.lat : P[i].wl + this.lat;
      if (room < 1.6) rel = Math.min(rel, Math.max(-0.5, (room - 0.4) * OEFFNEN));
      if (left > 2 && !(this.tap < -0.5 && !c.driftMode) && this.off < 7) {
        steer = D.sg * rel; brake = 0;
        throttle = v > vt + 2.5 ? 0.35 : 1;
      } else this.driftOn = null;
    }
    if (this.off > 7 && v > 9) { throttle = 0; brake = 0.7; }   // aus der Kurve getragen: erst langsam werden
    if (Math.abs(diff) > 1.4) throttle = Math.min(throttle, 0.4);

    // 6. festgefahren: zurücksetzen, sonst neu auf die Strecke
    if (v < 1.5 && this.rev <= 0) this.stuck += dt; else this.stuck = 0;
    if (this.stuck > 1.2) { this.rev = 1.1; this.stuck = 0; this.lost++; }
    // kommt nicht voran (kreiselt, hängt in einem Hof): nach 5 s neu auf die Strecke
    if (this.s > (this.bestS ?? -1) + 6) { this.bestS = this.s; this.bestT = this.t; }
    if (this.t - this.bestT > 5) { this.lost = 9; this.bestT = this.t; }
    if (v > 10) this.lost = Math.max(0, this.lost - dt * 0.3);
    if (this.rev > 0) { this.rev -= dt; return { throttle: 0, brake: 1, handbrake: false, steer: clamp(diff * 2) }; }
    return { throttle, brake, handbrake: hb, steer: clamp(steer) };
  }
  // Lenkung zu einem Punkt `look` Meter voraus, lat Meter neben der Ideallinie
  steerTo(lat, look) {
    const L = this.line, P = L.pts, c = this.car;
    let k = this.idx; while (k < P.length - 1 && L.cum[k] < this.s + look) k++;
    const q = P[k], x = q.x - q.dz * lat, z = q.z + q.dx * lat;
    const course = c.heading + (c.vx > 3 ? c.beta : 0);   // Fahrtrichtung
    const diff = wrap(Math.atan2(x - c.x, z - c.z) - course);
    return { diff, st: clamp(-diff * 2.6 + c.w * 0.12) };
  }
  get needsReset() { return this.done == null && (this.off > 16 || this.lost > 2.5); }
  resetToLine() {
    const P = this.line.pts, q = P[Math.max(0, this.idx - 1)];
    this.car.reset(q.x, q.z, Math.atan2(q.dx, q.dz), q.y + 0.3);
    this.lost = 0; this.stuck = 0; this.rev = 0; this.want = 0; this.driftOn = null;
  }
  // Leistung wieder auf Serie (das Auto kann nach dem Rennen weiter benutzt werden)
  release() { this.car.st.torque = this.torque0; }
}

// Fortschritt eines Autos (auch des Spielers) auf der Linie: o.idx, o.s, o.lat (rechts +), o.off (Abstand)
export function track(o, line, x, z, win) {
  const P = line.pts, bi = nearIdx(P, Math.max(0, o.idx - 8), Math.min(P.length - 1, o.idx + win), x, z), q = P[bi];
  const f = (x - q.x) * q.dx + (z - q.z) * q.dz;
  o.idx = bi; o.s = line.cum[bi] + Math.max(-1, Math.min(1, f));
  o.lat = -(x - q.x) * q.dz + (z - q.z) * q.dx; o.off = Math.hypot(x - q.x, z - q.z);
}
function nearIdx(P, a, b, x, z) { let bi = a, bd = 1e9; for (let i = a; i <= b; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; }
const IDLE = { throttle: 0, brake: 0, handbrake: false, steer: 0 };
const clamp = (v) => Math.max(-1, Math.min(1, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
