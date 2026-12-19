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
Deno.test('parseIcs: kaputte Datei wirft nicht, liefert leer', () => assertEquals(parseIcs('kein ics', '2027-01-01', '2027-02-01'), []));
