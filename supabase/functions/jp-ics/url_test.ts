import { assertEquals, assertThrows } from 'jsr:@std/assert@1';
import { checkUrl, toWall } from './url.ts';

Deno.test('erlaubte Kalender-Hosts, webcal wird https', () => {
  assertEquals(checkUrl('https://calendar.google.com/calendar/ical/abc%40group/private-x/basic.ics'), 'https://calendar.google.com/calendar/ical/abc%40group/private-x/basic.ics');
  assertEquals(checkUrl('webcal://p52-caldav.icloud.com/published/2/xyz'), 'https://p52-caldav.icloud.com/published/2/xyz');
  assertEquals(checkUrl(' https://outlook.office365.com/owa/calendar/a/b/calendar.ics '), 'https://outlook.office365.com/owa/calendar/a/b/calendar.ics');
});
Deno.test('kein offener Proxy', () => {
  for (const u of ['http://calendar.google.com/x.ics', 'https://example.com/x.ics', 'https://calendar.google.com.evil.com/x.ics',
    'https://evilicloud.com/x', 'https://127.0.0.1/x', 'https://user:pw@calendar.google.com/x', 'https://calendar.google.com:8443/x',
    'file:///etc/passwd', 'javascript:alert(1)', '', 'nonsense']) assertThrows(() => checkUrl(u), Error, undefined, u);
});
Deno.test('toWall: UTC nach Berliner Wanduhr, auch über die Sommerzeit', () => {
  assertEquals(toWall(new Date('2027-01-10T08:00:00Z')), { date: '2027-01-10', time: '09:00' });
  assertEquals(toWall(new Date('2027-07-10T08:00:00Z')), { date: '2027-07-10', time: '10:00' });
  assertEquals(toWall(new Date('2027-03-28T23:30:00Z')), { date: '2027-03-29', time: '01:30' });
});
