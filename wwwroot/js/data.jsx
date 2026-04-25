// data.jsx — shared data model, i18n, palette, formatters
// Exports everything to window.* so other Babel scripts can use it.

const I18N = {
  de: {
    // app
    app_title: 'Stationsmonitor',
    app_subtitle: 'Pflegestation 2 · Haus Lindenhof',
    // metrics
    temp: 'Raumtemperatur',
    humidity: 'Luftfeuchtigkeit',
    intake: 'Trinkmenge',
    target: 'Tagessoll',
    last_update: 'aktualisiert',
    // status
    ok: 'OK',
    warn: 'Achtung',
    crit: 'Alarm',
    acknowledged: 'Quittiert',
    // actions
    search: 'Bewohner suchen',
    filter_all: 'Alle',
    filter_floor: 'Etage',
    filter_status: 'Status',
    acknowledge: 'Alarm quittieren',
    acknowledged_short: 'quittiert',
    add_intake: 'Trinkmenge nachtragen',
    add_note: 'Notiz hinzufügen',
    edit_thresholds: 'Schwellwerte',
    save: 'Speichern',
    cancel: 'Abbrechen',
    close: 'Schließen',
    // detail
    overview: 'Übersicht',
    trends: '7-Tage-Trend',
    notes: 'Notizen',
    thresholds: 'Schwellwerte',
    resident: 'Bewohner',
    room: 'Zimmer',
    floor: 'Etage',
    age: 'Alter',
    intake_today: 'Trinkmenge heute',
    intake_avg: 'Ø 7 Tage',
    no_alarms: 'Keine offenen Alarme',
    n_alarms: (n) => `${n} offene${n === 1 ? 'r' : ''} Alarm${n === 1 ? '' : 'e'}`,
    of: 'von',
    ml: 'ml',
    // misc
    night: 'Nacht',
    day: 'Tag',
    add: 'Hinzufügen',
    note_placeholder: 'Beobachtung notieren …',
    write: 'Eintragen',
    target_intake: 'Tagessoll Trinken',
    temp_range: 'Temperatur Komfortbereich',
    humidity_range: 'Luftfeuchtigkeit Komfortbereich',
    triage: 'Triage',
    rooms: 'Räume',
    grid: 'Raster',
    // floor labels
    bath: 'Bad',
    common: 'Aufenthalt',
    nurse: 'Stationszimmer',
    corridor: 'Flur',
  },
  en: {
    app_title: 'Ward Monitor',
    app_subtitle: 'Ward 2 · Lindenhof Care Home',
    temp: 'Room temperature',
    humidity: 'Humidity',
    intake: 'Fluid intake',
    target: 'Daily target',
    last_update: 'updated',
    ok: 'OK',
    warn: 'Warning',
    crit: 'Alert',
    acknowledged: 'Acknowledged',
    search: 'Search resident',
    filter_all: 'All',
    filter_floor: 'Floor',
    filter_status: 'Status',
    acknowledge: 'Acknowledge alert',
    acknowledged_short: 'ack.',
    add_intake: 'Log intake',
    add_note: 'Add note',
    edit_thresholds: 'Thresholds',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    overview: 'Overview',
    trends: '7-day trend',
    notes: 'Notes',
    thresholds: 'Thresholds',
    resident: 'Resident',
    room: 'Room',
    floor: 'Floor',
    age: 'Age',
    intake_today: 'Intake today',
    intake_avg: '7-day avg',
    no_alarms: 'No open alerts',
    n_alarms: (n) => `${n} open alert${n === 1 ? '' : 's'}`,
    of: 'of',
    ml: 'ml',
    night: 'Night',
    day: 'Day',
    add: 'Add',
    note_placeholder: 'Log observation …',
    write: 'Save',
    target_intake: 'Daily intake target',
    temp_range: 'Temperature comfort range',
    humidity_range: 'Humidity comfort range',
    triage: 'Triage',
    rooms: 'Rooms',
    grid: 'Grid',
    bath: 'Bath',
    common: 'Lounge',
    nurse: 'Nurse station',
    corridor: 'Corridor',
  },
};

// Status helpers --------------------------------------------------------------
// Defaults match the user's request: temperature, humidity, fluid intake.
const DEFAULTS = {
  tempMin: 20,
  tempMax: 24,
  humMin: 40,
  humMax: 60,
  intakeTarget: 1500, // ml
};

function tempStatus(t, th = DEFAULTS) {
  if (t < th.tempMin - 2 || t > th.tempMax + 2) return 'crit';
  if (t < th.tempMin || t > th.tempMax) return 'warn';
  return 'ok';
}
function humStatus(h, th = DEFAULTS) {
  if (h < th.humMin - 10 || h > th.humMax + 10) return 'crit';
  if (h < th.humMin || h > th.humMax) return 'warn';
  return 'ok';
}
function intakeStatus(intake, target = DEFAULTS.intakeTarget, hour = 14) {
  // expected progress: linear from 7:00 to 19:00
  const expectedFrac = Math.max(0, Math.min(1, (hour - 7) / 12));
  const expected = target * expectedFrac;
  const ratio = intake / Math.max(1, expected);
  if (ratio < 0.5) return 'crit';
  if (ratio < 0.8) return 'warn';
  return 'ok';
}
function worstStatus(...s) {
  if (s.includes('crit')) return 'crit';
  if (s.includes('warn')) return 'warn';
  return 'ok';
}

// Synthetic resident dataset --------------------------------------------------
// Deterministic — same data on every render. Times are "now" in the demo.
const NAMES = [
  ['Anna', 'Berger', 'f'], ['Hilde', 'Vogel', 'f'], ['Klaus', 'Weber', 'm'], ['Erika', 'Sommer', 'f'],
  ['Heinz', 'Lang', 'm'], ['Gertrud', 'Pohl', 'f'], ['Margot', 'Engel', 'f'], ['Friedrich', 'Adam', 'm'],
  ['Ursula', 'Dietz', 'f'], ['Werner', 'Maier', 'm'], ['Ilse', 'Klein', 'f'], ['Otto', 'Frank', 'm'],
  ['Martha', 'Lutz', 'f'], ['Helmut', 'Stein', 'm'], ['Ruth', 'Kraus', 'f'], ['Walter', 'Bach', 'm'],
];

// Cheap deterministic PRNG so the dataset is stable across reloads.
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildResidents() {
  const rand = mulberry32(42);
  const now = new Date();
  const hour = 14; // demo "current" hour
  return NAMES.slice(0, 12).map((n, i) => {
    const floor = i < 8 ? 1 : 2;
    const roomNum = (floor === 1 ? 100 : 200) + (i % 8) + 1;
    const age = 72 + Math.floor(rand() * 22);
    // Skew some rooms warm/dry, some intake low — so we get a real triage feel.
    const tempBase = 21 + (rand() - 0.4) * 4;
    const humBase = 48 + (rand() - 0.5) * 28;
    const target = 1500;
    const intake = Math.round(target * (0.25 + rand() * 0.85));
    const lastDrink = new Date(now.getTime() - Math.floor(rand() * 240) * 60 * 1000);
    // 7-day series for trends
    const tempSeries = Array.from({ length: 7 * 24 }, (_, k) => {
      const day = Math.floor(k / 24);
      const drift = Math.sin(k / 6) * 0.6 + (rand() - 0.5) * 0.5 + day * 0.05;
      return +(tempBase + drift).toFixed(1);
    });
    const humSeries = Array.from({ length: 7 * 24 }, (_, k) => {
      const drift = Math.cos(k / 5) * 4 + (rand() - 0.5) * 3;
      return +Math.max(20, Math.min(85, humBase + drift)).toFixed(0);
    });
    const intakeSeries = Array.from({ length: 7 }, (_, d) => {
      const ratio = d === 6 ? intake / target : 0.5 + rand() * 0.7;
      return Math.round(target * ratio);
    });
    const notes = i % 5 === 0
      ? [{
          when: new Date(now.getTime() - 86400000 * (1 + Math.floor(rand() * 3))),
          who: 'S. Köhler',
          text: i % 2 ? 'Müde, weniger getrunken nach dem Mittag.' : 'Klagt über Wärme im Zimmer; Fenster geöffnet.',
        }]
      : [];

    return {
      id: `r${i + 1}`,
      first: n[0],
      last: n[1],
      gender: n[2],
      age,
      floor,
      room: String(roomNum),
      temp: +tempBase.toFixed(1),
      humidity: Math.round(humBase),
      intake,
      target,
      lastDrink,
      hour,
      tempSeries,
      humSeries,
      intakeSeries,
      notes,
      thresholds: { ...DEFAULTS, intakeTarget: target },
      acknowledged: { temp: false, humidity: false, intake: false },
    };
  });
}

function residentStatus(r) {
  const ts = r.acknowledged.temp ? 'ok' : tempStatus(r.temp, r.thresholds);
  const hs = r.acknowledged.humidity ? 'ok' : humStatus(r.humidity, r.thresholds);
  const is = r.acknowledged.intake ? 'ok' : intakeStatus(r.intake, r.thresholds.intakeTarget, r.hour);
  return { temp: ts, humidity: hs, intake: is, overall: worstStatus(ts, hs, is) };
}

// Formatters ------------------------------------------------------------------
function fmtTime(d, locale = 'de') {
  return d.toLocaleTimeString(locale === 'de' ? 'de-DE' : 'en-GB', {
    hour: '2-digit', minute: '2-digit',
  });
}
function fmtMinAgo(d, now = new Date(), t) {
  const m = Math.max(0, Math.round((now - d) / 60000));
  if (m < 60) return t.locale === 'de' ? `vor ${m} Min` : `${m} min ago`;
  const h = Math.floor(m / 60);
  return t.locale === 'de' ? `vor ${h} Std` : `${h} h ago`;
}

Object.assign(window, {
  I18N, DEFAULTS,
  tempStatus, humStatus, intakeStatus, worstStatus,
  buildResidents, residentStatus,
  fmtTime, fmtMinAgo,
});
