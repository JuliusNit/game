// Spieluhr: Uhrzeit, Tageszeiten, Jahreszeiten und Sonnenstand.
// Reine Logik ohne Grafik. 0 Spielminuten = Frühlingsanfang, Tag 1, 00:00.

export const MINUTES_PER_DAY = 1440;
export const SEASONS = [
  { id: 'spring', name: 'Frühling', icon: '🌸' },
  { id: 'summer', name: 'Sommer', icon: '☀️' },
  { id: 'autumn', name: 'Herbst', icon: '🍂' },
  { id: 'winter', name: 'Winter', icon: '❄️' },
];

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export class GameClock {
  /**
   * @param {object} o
   * @param {number} o.minutes        Startzeit in Spielminuten
   * @param {number} o.speed          Spielminuten pro echter Sekunde (1,2 = ein Tag dauert 20 Minuten)
   * @param {number} o.daysPerSeason  Spieltage je Jahreszeit
   */
  constructor({ minutes = 8 * 60, speed = 1.2, daysPerSeason = 3 } = {}) {
    this.minutes = minutes;
    this.speed = speed;
    this.daysPerSeason = daysPerSeason;
    this.listeners = {};
    this.last = this.snapshot();
  }

  /** Events: 'day', 'season', 'year'. */
  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, now, prev) { for (const fn of this.listeners[evt] || []) fn(now, prev); }

  update(dt) { return this.advance(dt * this.speed); }

  advance(min) {
    this.minutes = Math.max(0, this.minutes + min);
    const now = this.snapshot(), prev = this.last;
    this.last = now;
    if (now.day !== prev.day) this.emit('day', now, prev);
    if (now.seasonIndex !== prev.seasonIndex || now.year !== prev.year) this.emit('season', now, prev);
    if (now.year !== prev.year) this.emit('year', now, prev);
    return now;
  }

  /** Vorspulen bis zur nächsten angegebenen Uhrzeit (Stunde, gebrochen). */
  skipToHour(h) {
    const cur = this.minutes % MINUTES_PER_DAY;
    let d = h * 60 - cur;
    if (d <= 0) d += MINUTES_PER_DAY;
    return this.advance(d);
  }

  /** Springt an den Anfang der nächsten Jahreszeit (gleiche Uhrzeit). */
  skipSeason() {
    const day = Math.floor(this.minutes / MINUTES_PER_DAY);
    const next = (Math.floor(day / this.daysPerSeason) + 1) * this.daysPerSeason;
    return this.advance((next - day) * MINUTES_PER_DAY);
  }

  snapshot() {
    const day = Math.floor(this.minutes / MINUTES_PER_DAY);
    const minuteOfDay = this.minutes - day * MINUTES_PER_DAY;
    const hour = minuteOfDay / 60;
    const dpy = this.daysPerSeason * 4;
    const dayOfYear = day % dpy;
    const seasonIndex = Math.floor(dayOfYear / this.daysPerSeason);
    // 0..1 über das Jahr, 0 = Frühlingsanfang, 0.25 Sommer, 0.5 Herbst, 0.75 Winter
    const yearProgress = (dayOfYear + minuteOfDay / MINUTES_PER_DAY) / dpy;

    // Tageslänge: 16 h Mitte Sommer, 12 h Mitte Frühling/Herbst, 8 h Mitte Winter
    const seasonal = Math.sin(2 * Math.PI * (yearProgress - 0.125));
    const daylight = 12 + 4 * seasonal;
    const sunrise = 12 - daylight / 2, sunset = 12 + daylight / 2;
    const isDay = hour >= sunrise && hour <= sunset;
    // arc: 0..1 Weg des sichtbaren Gestirns (tags Sonne, nachts Mond) von Ost nach West
    const arc = isDay ? (hour - sunrise) / daylight : ((hour - sunset + 24) % 24) / (24 - daylight);
    const sunHeight = isDay ? Math.sin(Math.PI * arc) : -Math.sin(Math.PI * arc); // +1 Mittag, -1 Mitternacht
    const light = smoothstep(-0.22, 0.28, sunHeight); // 0 Nacht … 1 voller Tag

    let phase;
    if (hour < sunrise - 1 || hour >= sunset + 1) phase = 'Nacht';
    else if (hour < sunrise + 0.5) phase = 'Morgendämmerung';
    else if (hour < 11) phase = 'Morgen';
    else if (hour < 14) phase = 'Mittag';
    else if (hour < sunset - 1.5) phase = 'Nachmittag';
    else if (hour < sunset) phase = 'Abend';
    else phase = 'Abenddämmerung';

    const hh = Math.floor(hour), mm = Math.floor(minuteOfDay % 60);
    return {
      day, hour, hh, mm,
      time: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      dayOfYear, dayOfSeason: (dayOfYear % this.daysPerSeason) + 1,
      year: Math.floor(day / dpy) + 1,
      seasonIndex, season: SEASONS[seasonIndex], yearProgress,
      daylight, sunrise, sunset, isDay, arc, sunHeight, light, phase,
      sunElevation: 0.62 + 0.3 * seasonal, // flache Wintersonne, hohe Sommersonne
    };
  }
}
