// node tests/cal.test.js  (Kalender: Wiederholungen, Monatsraster, Erinnerung, ICS aus cal.js)
const assert = require('assert');
const C = require('../cal.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const ev = (p) => ({ id: 'e1', title: 'Termin', date: '2027-03-22', allDay: false, start: '09:00', end: '10:00', rep: 'none', ...p });
const dates = (occ) => occ.map((o) => o.date);

t('einmalig im Fenster', () => {
  assert.deepStrictEqual(dates(C.occurrences([ev()], '2027-03-01', '2027-03-31')), ['2027-03-22']);
  assert.deepStrictEqual(C.occurrences([ev()], '2027-04-01', '2027-04-30'), []);
});
t('wöchentlich über die Sommerzeit-Umstellung', () => {
  const o = C.occurrences([ev({ rep: 'weekly' })], '2027-03-20', '2027-04-10');
  assert.deepStrictEqual(dates(o), ['2027-03-22', '2027-03-29', '2027-04-05']);
  assert.ok(o.every((x) => x.ev.start === '09:00'));
});
t('wöchentlich mit until', () => assert.deepStrictEqual(dates(C.occurrences([ev({ rep: 'weekly', until: '2027-03-29' })], '2027-03-01', '2027-05-01')), ['2027-03-22', '2027-03-29']));
t('täglich', () => assert.deepStrictEqual(dates(C.occurrences([ev({ rep: 'daily', date: '2027-01-30' })], '2027-02-01', '2027-02-03')), ['2027-02-01', '2027-02-02', '2027-02-03']));
t('monatlich am 31. fällt in kurzen Monaten aus', () => assert.deepStrictEqual(
  dates(C.occurrences([ev({ rep: 'monthly', date: '2027-01-31' })], '2027-01-01', '2027-05-31')), ['2027-01-31', '2027-03-31', '2027-05-31']));
t('jährlich am 29.02. nur in Schaltjahren', () => assert.deepStrictEqual(
  dates(C.occurrences([ev({ rep: 'yearly', date: '2024-02-29', allDay: true })], '2024-01-01', '2028-12-31')), ['2024-02-29', '2028-02-29']));
t('Sortierung: ganztägig zuerst, dann Uhrzeit', () => {
  const occ = C.occurrences([ev({ id: 'a', start: '14:00' }), ev({ id: 'b', allDay: true, start: null }), ev({ id: 'c', start: '08:30' })], '2027-03-22', '2027-03-22');
  assert.deepStrictEqual(C.dayList(occ, '2027-03-22').map((o) => o.ev.id), ['b', 'c', 'a']);
});
t('monthGrid ab Montag', () => {
  const g = C.monthGrid('2026-11'); // 1.11.2026 ist ein Sonntag
  assert.strictEqual(g[0][0], '2026-10-26'); assert.strictEqual(g[0][6], '2026-11-01');
  assert.ok(g.every((w) => w.length === 7)); assert.strictEqual(g[g.length - 1][6] >= '2026-11-30', true);
});
t('reminderAt', () => {
  assert.strictEqual(C.reminderAt(ev({ remind: 15 }), '2027-03-22'), '2027-03-22 08:45');
  assert.strictEqual(C.reminderAt(ev({ remind: 1440, start: '00:30' }), '2027-03-22'), '2027-03-21 00:30');
  assert.strictEqual(C.reminderAt(ev({ remind: 60, start: '00:30' }), '2027-03-01'), '2027-02-28 23:30');
  assert.strictEqual(C.reminderAt(ev({ allDay: true, remind: 1440 }), '2027-03-22'), '2027-03-21 18:00');
  assert.strictEqual(C.reminderAt(ev({ allDay: true, remind: 60 }), '2027-03-22'), '2027-03-22 08:00');
  assert.strictEqual(C.reminderAt(ev({}), '2027-03-22'), null);
});
t('toICS', () => {
  const s = C.toICS([ev({ title: 'Elternabend, Raum 3; bitte\npünktlich', loc: 'Schule', rep: 'weekly', until: '2027-06-30' }),
    ev({ id: 'e2', allDay: true, start: null, end: null, title: 'Urlaub ' + 'x'.repeat(120) })], 'Jahresplaner', '20261219T120000Z');
  assert.ok(s.startsWith('BEGIN:VCALENDAR\r\n') && s.endsWith('END:VCALENDAR\r\n'));
  assert.ok(s.includes('BEGIN:VTIMEZONE\r\nTZID:Europe/Berlin'));
  assert.ok(s.includes('DTSTART;TZID=Europe/Berlin:20270322T090000') && s.includes('DTEND;TZID=Europe/Berlin:20270322T100000'));
  assert.ok(s.includes('RRULE:FREQ=WEEKLY;UNTIL=20270630T215959Z')); // 23:59:59 Sommerzeit = 21:59:59 UTC
  assert.ok(s.includes('SUMMARY:Elternabend\\, Raum 3\\; bitte\\npünktlich'));
  assert.ok(s.includes('DTSTART;VALUE=DATE:20270322') && s.includes('DTEND;VALUE=DATE:20270323'));
  for (const line of s.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, 'zu lang: ' + line);
  assert.ok(s.includes('UID:e1@jahresplaner') && s.includes('DTSTAMP:20261219T120000Z'));
});
t('toICS: UNTIL im Winter, einzelnes CR', () => {
  const s = C.toICS([ev({ rep: 'daily', until: '2027-01-15', title: 'a\rb' })], 'J', '20261219T120000Z');
  assert.ok(s.includes('UNTIL=20270115T225959Z')); assert.ok(!/[^\n]\r[^\n]/.test(s.replace(/\r\n/g, '\n')) && s.includes('SUMMARY:a\\nb'));
});
t('Kopie in der Edge Function ist aktuell', () => { const fs = require('fs'), r = (f) => fs.readFileSync(require('path').join(__dirname, '..', f), 'utf8').replace(/\r/g, ''); assert.strictEqual(r('supabase/functions/jp-cal-feed/cal.js'), r('cal.js')); });
console.log(n + ' Tests ok');
