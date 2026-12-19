/* Jahresplaner Kalender: reine Logik für Termine (Wiederholungen, Monatsraster, Erinnerung, ICS-Export).
   Termin: {id, title, date:'YYYY-MM-DD', allDay, start:'HH:MM', end:'HH:MM', loc, rep:'none'|'daily'|'weekly'|'monthly'|'yearly', until, remind:null|15|60|1440}.
   Zeiten sind Wanduhr Europe/Berlin. Gerechnet wird mit UTC-Tagen, damit die Sommerzeit nichts verschiebt.
   ponytail: occurrences/reminderAt sind in die Edge Functions (jp-remind, jp-cal-feed) kopiert, bei Änderungen dort nachziehen. */
(function (g) {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  const ms = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const key = (t) => { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  const addDays = (k, n) => key(ms(k) + n * 864e5);
  const diff = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
  const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m: 1..12
  const mins = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + m; };

  /** Vorkommen aller Termine im Zeitraum [from, to] (inklusive), sortiert. */
  function occurrences(events, from, to) {
    const out = [];
    for (const ev of events || []) {
      if (!ev?.date || !/^\d{4}-\d{2}-\d{2}$/.test(ev.date)) continue;
      const end = ev.until && ev.until < to ? ev.until : to, push = (k) => { if (k >= from && k <= end && k >= ev.date) out.push({ ev, date: k }); };
      const rep = ev.rep || 'none';
      if (rep === 'none') push(ev.date);
      else if (rep === 'daily' || rep === 'weekly') {
        const step = rep === 'daily' ? 1 : 7, d0 = diff(ev.date, from);
        for (let k = addDays(ev.date, d0 > 0 ? Math.ceil(d0 / step) * step : 0); k <= end; k = addDays(k, step)) push(k);
      } else {
        const [y0, m0, d] = ev.date.split('-').map(Number), [ye] = end.split('-').map(Number);
        if (rep === 'monthly') for (let y = Math.max(y0, +from.slice(0, 4)), m = y === y0 ? m0 : 1; y <= ye; m === 12 ? (m = 1, y++) : m++) {
          if (d <= dim(y, m)) push(y + '-' + pad(m) + '-' + pad(d));
        }
        if (rep === 'yearly') for (let y = Math.max(y0, +from.slice(0, 4)); y <= ye; y++) if (d <= dim(y, m0)) push(y + '-' + pad(m0) + '-' + pad(d));
      }
    }
    const t = (o) => (o.ev.allDay ? -1 : mins(o.ev.start));
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : t(a) - t(b)));
  }
  const dayList = (occ, k) => (occ || []).filter((o) => o.date === k);

  /** Wochen (Mo bis So) eines Monats YYYY-MM, mit Tagen aus Nachbarmonaten. */
  function monthGrid(ym) {
    const first = ym + '-01', w = (new Date(ms(first)).getUTCDay() + 6) % 7, [y, m] = ym.split('-').map(Number);
    const last = ym + '-' + pad(dim(y, m)), weeks = [];
    for (let k = addDays(first, -w); k <= last; k = addDays(k, 7)) weeks.push([...Array(7)].map((_, i) => addDays(k, i)));
    return weeks;
  }

  /** Zeitpunkt der Erinnerung 'YYYY-MM-DD HH:MM' (Wanduhr) oder null. Ganztägig: 1 Tag vorher 18:00, sonst am Tag 8:00. */
  function reminderAt(ev, date) {
    if (!ev?.remind) return null;
    if (ev.allDay) return ev.remind >= 1440 ? addDays(date, -1) + ' 18:00' : date + ' 08:00';
    const t = mins(ev.start) - ev.remind, dd = Math.floor(t / 1440), r = t - dd * 1440;
    return addDays(date, dd) + ' ' + pad(Math.floor(r / 60)) + ':' + pad(r % 60);
  }

  const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
  const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const bytes = (s) => (enc ? enc.encode(s).length : Buffer.byteLength(s, 'utf8'));
  function fold(line) { // RFC 5545: Zeilen höchstens 75 Oktette, Fortsetzung mit Leerzeichen
    const out = []; let cur = '', lim = 75;
    for (const ch of line) { if (bytes(cur + ch) > lim) { out.push(cur); cur = ' '; lim = 75; } cur += ch; }
    out.push(cur); return out.join('\r\n');
  }
  const ics = (k) => k.replace(/-/g, '');
  const lastSun = (y, m) => { const d = dim(y, m); return y + '-' + pad(m) + '-' + pad(d - new Date(Date.UTC(y, m - 1, d)).getUTCDay()); };
  const cest = (k) => { const y = +k.slice(0, 4); return k >= lastSun(y, 3) && k < lastSun(y, 10); }; // Sommerzeit Europe/Berlin
  // UNTIL bei DTSTART mit TZID muss UTC sein: 23:59:59 Berliner Zeit am letzten Tag
  const untilUtc = (k) => ics(k) + (cest(k) ? 'T215959Z' : 'T225959Z');
  const TZ = ['BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST',
    'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0200',
    'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE'];

  /** ICS-Datei (Kalender-Abo). stamp: DTSTAMP im Format YYYYMMDDTHHMMSSZ. */
  function toICS(events, name, stamp) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jahresplaner//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + esc(name), 'X-WR-TIMEZONE:Europe/Berlin', ...TZ];
    for (const ev of events || []) {
      if (!ev?.date || !ev.id) continue;
      L.push('BEGIN:VEVENT', 'UID:' + ev.id + '@jahresplaner', 'DTSTAMP:' + stamp, 'SUMMARY:' + esc(ev.title || 'Termin'));
      if (ev.loc) L.push('LOCATION:' + esc(ev.loc));
      if (ev.allDay) L.push('DTSTART;VALUE=DATE:' + ics(ev.date), 'DTEND;VALUE=DATE:' + ics(addDays(ev.date, 1)));
      else {
        const s = mins(ev.start), e0 = ev.end ? mins(ev.end) : s + 60, e = e0 > s ? e0 : s + 60, ed = addDays(ev.date, Math.floor(e / 1440)), em = e % 1440;
        L.push('DTSTART;TZID=Europe/Berlin:' + ics(ev.date) + 'T' + pad(Math.floor(s / 60)) + pad(s % 60) + '00',
          'DTEND;TZID=Europe/Berlin:' + ics(ed) + 'T' + pad(Math.floor(em / 60)) + pad(em % 60) + '00');
      }
      const F = { daily: 'DAILY', weekly: 'WEEKLY', monthly: 'MONTHLY', yearly: 'YEARLY' }[ev.rep];
      if (F) L.push('RRULE:FREQ=' + F + (ev.until ? ';UNTIL=' + ics(ev.until) + (ev.allDay ? '' : untilUtc(ev.until).slice(8)) : ''));
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  const api = { occurrences, dayList, monthGrid, reminderAt, toICS, addDays };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.JPCal = api;
})(typeof window !== 'undefined' ? window : globalThis);
