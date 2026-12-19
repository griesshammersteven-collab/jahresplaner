// ICS auslesen mit ical.js: Wiederholungen, Ausnahmen (EXDATE, RECURRENCE-ID) und Zeitzonen übernimmt die Bibliothek.
// Ergebnis: Vorkommen im Fenster [from, to] als Berliner Wanduhr.
import ICAL from 'npm:ical.js@2.1.0';
import { toWall } from './url.ts';

export type Occ = { title: string; date: string; allDay: boolean; start: string | null; end: string | null; loc: string };

export function parseIcs(text: string, from: string, to: string, max = 2000): Occ[] {
  let comp: any;
  try { comp = new ICAL.Component(ICAL.parse(text)); } catch { return []; }
  for (const tz of comp.getAllSubcomponents('vtimezone')) { try { ICAL.TimezoneService.register(tz); } catch { /* ungültige Zone: UTC */ } }
  const out: Occ[] = [], endLimit = to + 'T23:59';
  const push = (title: string, loc: string, s: any, e: any) => {
    if (s.isDate) {
      const d = s.toString().slice(0, 10);
      if (d >= from && d <= to) out.push({ title, date: d, allDay: true, start: null, end: null, loc });
      return;
    }
    const a = toWall(s.toJSDate()), b = e ? toWall(e.toJSDate()) : null;
    if (a.date >= from && a.date <= to) out.push({ title, date: a.date, allDay: false, start: a.time, end: b && b.date === a.date ? b.time : null, loc });
  };
  for (const ve of comp.getAllSubcomponents('vevent')) {
    try {
      const ev = new ICAL.Event(ve);
      if (ev.isRecurrenceException()) continue; // wird über getOccurrenceDetails der Hauptserie geliefert
      const title = String(ev.summary || 'Termin'), loc = String(ev.location || '');
      if (!ev.isRecurring()) { push(title, loc, ev.startDate, ev.endDate); continue; }
      const it = ev.iterator();
      for (let n = 0, next; (next = it.next()) && n < max; n++) {
        if (next.toString().slice(0, 10) > to) break;
        const det = ev.getOccurrenceDetails(next);
        if (det.startDate.toString() > endLimit && det.startDate.toString().slice(0, 10) > to) break;
        push(String(det.item?.summary || title), String(det.item?.location || loc), det.startDate, det.endDate);
      }
    } catch { /* kaputter Termin: überspringen */ }
  }
  return out.sort((x, y) => (x.date + (x.start || '') < y.date + (y.start || '') ? -1 : 1)).slice(0, max);
}
