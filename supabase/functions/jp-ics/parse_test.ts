import { assertEquals } from 'jsr:@std/assert@1';
import { parseIcs } from './parse.ts';

const ICS = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Test//DE',
  'BEGIN:VTIMEZONE', 'TZID:Europe/Berlin',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
  'BEGIN:VEVENT', 'UID:w1', 'SUMMARY:Yoga', 'LOCATION:Studio\\, Raum 2', 'DTSTART;TZID=Europe/Berlin:20270322T090000', 'DTEND;TZID=Europe/Berlin:20270322T100000',
  'RRULE:FREQ=WEEKLY;COUNT=4', 'EXDATE;TZID=Europe/Berlin:20270405T090000', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:u1', 'SUMMARY:Flug', 'DTSTART:20270323T060000Z', 'DTEND:20270323T080000Z', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:a1', 'SUMMARY:Feiertag', 'DTSTART;VALUE=DATE:20270405', 'DTEND;VALUE=DATE:20270406', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:old', 'SUMMARY:Alt', 'DTSTART;VALUE=DATE:20200101', 'END:VEVENT',
  'END:VCALENDAR', ''].join('\r\n');

Deno.test('parseIcs: Wiederholung mit Ausnahme, Sommerzeit, UTC, ganztägig, Fenster', () => {
  const r = parseIcs(ICS, '2027-03-20', '2027-04-30');
  assertEquals(r.filter((e) => e.title === 'Yoga').map((e) => e.date + ' ' + e.start), ['2027-03-22 09:00', '2027-03-29 09:00', '2027-04-12 09:00']);
  assertEquals(r.find((e) => e.title === 'Yoga')?.loc, 'Studio, Raum 2');
  assertEquals(r.find((e) => e.title === 'Flug'), { title: 'Flug', date: '2027-03-23', allDay: false, start: '07:00', end: '09:00', loc: '' });
  assertEquals(r.find((e) => e.title === 'Feiertag'), { title: 'Feiertag', date: '2027-04-05', allDay: true, start: null, end: null, loc: '' });
  assertEquals(r.some((e) => e.title === 'Alt'), false);
});
const cal = (ev: string[]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//T//DE', ...ev, 'END:VCALENDAR', ''].join('\r\n');
Deno.test('parseIcs: alte tägliche Serie (seit 2019) erscheint im Fenster', () => {
  const r = parseIcs(cal(['BEGIN:VEVENT', 'UID:d1', 'SUMMARY:Daily', 'DTSTART:20190101T080000Z', 'DTEND:20190101T083000Z', 'RRULE:FREQ=DAILY', 'END:VEVENT']), '2026-12-28', '2027-01-03');
  assertEquals(r.length, 7);
});
Deno.test('parseIcs: Ausnahme gehört nur zur eigenen Serie (UID)', () => {
  const r = parseIcs(cal(['BEGIN:VEVENT', 'UID:A', 'SUMMARY:SerieA', 'DTSTART:20261228T090000Z', 'RRULE:FREQ=WEEKLY', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:B', 'SUMMARY:SerieB', 'DTSTART:20261228T090000Z', 'RRULE:FREQ=WEEKLY', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:B', 'SUMMARY:SerieB-moved', 'RECURRENCE-ID:20270104T090000Z', 'DTSTART:20270104T140000Z', 'END:VEVENT']), '2027-01-04', '2027-01-04');
  assertEquals(r.map((e) => e.start + ' ' + e.title).sort(), ['10:00 SerieA', '15:00 SerieB-moved']);
});
Deno.test('parseIcs: großer Kalender (5000 Termine, 1000 Ausnahmen) bleibt schnell', () => {
  const E: string[] = [];
  for (let i = 0; i < 5000; i++) E.push('BEGIN:VEVENT', 'UID:s' + i, 'SUMMARY:S' + i, 'DTSTART:2015' + String(1 + i % 12).padStart(2, '0') + '10T100000Z', 'END:VEVENT');
  for (let i = 0; i < 1000; i++) E.push('BEGIN:VEVENT', 'UID:x' + i, 'SUMMARY:X', 'RECURRENCE-ID:2016' + String(1 + i % 12).padStart(2, '0') + String(1 + i % 28).padStart(2, '0') + 'T100000Z', 'DTSTART:20160101T100000Z', 'END:VEVENT');
  const t0 = performance.now(); parseIcs(cal(E), '2026-12-28', '2027-01-10');
  const ms = performance.now() - t0;
  if (ms > 1500) throw new Error('zu langsam: ' + Math.round(ms) + ' ms');
});
Deno.test('parseIcs: kaputte Datei wirft nicht, liefert leer', () => assertEquals(parseIcs('kein ics', '2027-01-01', '2027-02-01'), []));
