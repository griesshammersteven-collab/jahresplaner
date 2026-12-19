// ponytail: Kopie von wScore() (app.js) plus Paar-Challenges und Gewohnheits-Wochenziel.
// Ändert sich dort, wann ein Widget "erledigt" ist, hier nachziehen.

export type Widget = { id: string; type: string; on?: boolean; title?: string; remind?: string; cfg: any };
export type Ctx = { today: string; day: any; week: Record<string, any>; chals: any[]; plogs: any[]; uid: string; offers?: any[] };
type Msg = { title: string; body: string };

export const DEFAULT_TITLES: Record<string, string> = {
  sleep: 'Schlaf', water: 'Wasser & Essen', move: 'Training', paar: 'Paar-Challenges', focus: 'Top Fokus',
  habit: 'Gewohnheit der Woche', supps: 'Supplements', check: 'Checkliste', counter: 'Zähler',
  calls: 'Anrufe', appts: 'Termine', deals: 'Abschlüsse', refs: 'Empfehlungen',
  hours: 'Arbeitsstunden', offers: 'Angebote & Nachfassen', ffocus: 'Fokus',
};
const FIRM_UNIT: Record<string, string> = { calls: 'Anrufen', appts: 'Terminen', deals: 'Abschlüssen', refs: 'Empfehlungen' };

const parse = (k: string) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const diff = (a: string, b: string) => Math.round((parse(b) - parse(a)) / 864e5);
const dow = (k: string) => (new Date(parse(k)).getUTCDay() + 6) % 7;
const hours = (d: any) => {
  if (!d?.bed || !d?.wake) return 0;
  const m = (t: string) => { const [h, mi] = t.split(':').map(Number); return h * 60 + mi; };
  return ((m(d.wake) - m(d.bed) + 1440) % 1440) / 60;
};
const wml = (d: any) => d?.wml ?? ((d?.water || 0) * 250);
const num = (x: number) => x.toLocaleString('de-DE', { maximumFractionDigits: 2 });
const list = (t: string[]) => 'Noch offen: ' + (t.length > 3 ? t.slice(0, 3).join(', ') + ` und ${t.length - 3} weitere` : t.join(', '));
const openChecks = (items: any[] | undefined, d: any) => (items || []).filter((i) => !d.checks?.[i.k]).map((i) => i.t);

function text(w: Widget, c: Ctx): string | null {
  const cfg = w.cfg || {}, d = c.day || {};
  switch (w.type) {
    case 'water': {
      const g = (cfg.goalL || 0) * 1000, ml = wml(d);
      if (ml < g) return `Noch ${num((g - ml) / 1000)} l bis zu deinen ${num(cfg.goalL)} l.`;
      const o = openChecks(cfg.items, d); return o.length ? list(o) : null;
    }
    case 'sleep': {
      if (!d.bed || !d.wake) return 'Schlaf noch nicht eingetragen.';
      if (hours(d) < cfg.goal - .01) return 'Schlafziel heute nicht erreicht.';
      const o = openChecks(cfg.items, d); return o.length ? list(o) : null;
    }
    case 'move': {
      const tday = !cfg.days?.length || cfg.days.includes(dow(c.today));
      if (tday && !d.gym) return 'Training steht heute noch aus.';
      const o = openChecks(cfg.items, d); return o.length ? list(o) : null;
    }
    case 'focus': {
      const n = cfg.n || 3, done = (d.focus || []).slice(0, n).filter((x: any) => x?.t && x.done).length;
      return done < n ? `${n - done} von ${n} Fokus-Aufgaben offen.` : null;
    }
    case 'habit': {
      if (d.habit) return null;
      const week = Object.entries(c.week || {}).filter(([k, v]) => diff(k, c.today) >= 0 && diff(k, c.today) <= dow(c.today) && v?.habit).length;
      return week >= (cfg.perWeek || 7) ? null : `${cfg.name || DEFAULT_TITLES.habit}: heute noch nicht abgehakt.`;
    }
    case 'supps': {
      const o = (cfg.items || []).filter((i: any) => !d.supps?.[i.k]).map((i: any) => i.t);
      return o.length ? list(o) : null;
    }
    case 'check': { const o = openChecks(cfg.items, d); return o.length ? list(o) : null; }
    case 'counter': {
      const v = d.c?.[w.id] || 0, g = cfg.goal || 1;
      return v < g ? `Noch ${num(g - v)} von ${num(g)} ${cfg.unit || ''}.`.replace(' .', '.') : null;
    }
    case 'calls': case 'appts': case 'deals': case 'refs': { // Firmen-Modus, wie counter
      const v = d.c?.[w.id] || 0, g = cfg.goal || 1;
      return v < g ? `Noch ${num(g - v)} von ${num(g)} ${FIRM_UNIT[w.type]}.` : null;
    }
    case 'hours': { // Handwerk: Tagesziel = Wochenziel / 5
      const v = d.c?.[w.id] || 0, g = (cfg.goal || 40) / 5;
      return v < g ? `Noch ${num(g - v)} von ${num(g)} Stunden.` : null;
    }
    case 'offers': { // nur die Anzahl, keine Kundennamen (Sperrbildschirm)
      const n = (c.offers || []).filter((o) => o?.status === 'sent' && o.follow && o.follow <= c.today).length;
      return n ? `Noch ${n} ${n === 1 ? 'Angebot' : 'Angebote'} heute nachfassen.` : null;
    }
    case 'ffocus': {
      const n = cfg.n || 3, done = (d.ffocus || []).slice(0, n).filter((x: any) => x?.t && x.done).length;
      return done < n ? `${n - done} von ${n} Fokus-Aufgaben offen.` : null;
    }
    case 'paar': {
      const open = c.chals.filter((ch) => { const n = diff(ch.start, c.today); return n >= 0 && n < ch.len; })
        .filter((ch) => !c.plogs.find((p) => p?.chal === ch.id && p.uid === c.uid)?.log?.[c.today])
        .map((ch) => `‚${ch.title}'`);
      return open.length ? `Paar-Challenge: dein Haken für ${open.join(', ')} fehlt noch.` : null;
    }
    default: return null;
  }
}

export function reminder(w: Widget, c: Ctx): Msg | null {
  if (w.on === false) return null;
  let body: string | null;
  try { body = text(w, c); } catch { return null; } // kaputte Widget-/Challenge-Daten: keine Erinnerung statt Abbruch des ganzen Laufs
  return body ? { title: w.title || DEFAULT_TITLES[w.type] || 'Jahresplaner', body } : null;
}

export function due(remind: string | undefined, nowMin: number, windowMin = 10): boolean {
  if (!remind || !/^\d{1,2}:\d{2}$/.test(remind)) return false;
  const [h, m] = remind.split(':').map(Number), t = h * 60 + m;
  return nowMin - windowMin < t && t <= nowMin;
}

/** Nur Widgets senden, deren Zeile in jp_push_sent bei diesem Lauf neu angelegt wurde. */
export function pickNew(dueIds: string[], inserted: string[]): string[] {
  const s = new Set(inserted);
  return dueIds.filter((id) => s.has(id));
}

/** Tage von Montag bis heute (YYYY-MM-DD), für das Wochenziel der Gewohnheit. */
export function weekDays(today: string): string[] {
  const t = parse(today), n = dow(today);
  return Array.from({ length: n + 1 }, (_, i) => new Date(t - (n - i) * 864e5).toISOString().slice(0, 10));
}

/* ---------- Termine (Kalender-Widget). ponytail: occurrences/reminderAt sind eine Kopie aus cal.js ---------- */
const pad2 = (n: number) => String(n).padStart(2, '0');
const keyOf = (t: number) => { const d = new Date(t); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); };
const addD = (k: string, n: number) => keyOf(parse(k) + n * 864e5);
const dimOf = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const minsOf = (hm: string) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + m; };

export function occurrences(events: any[], from: string, to: string): { ev: any; date: string }[] {
  const out: { ev: any; date: string }[] = [];
  for (const ev of events || []) {
    if (!ev?.date || !/^\d{4}-\d{2}-\d{2}$/.test(ev.date)) continue;
    const end = ev.until && ev.until < to ? ev.until : to, push = (k: string) => { if (k >= from && k <= end && k >= ev.date) out.push({ ev, date: k }); };
    const rep = ev.rep || 'none';
    if (rep === 'none') push(ev.date);
    else if (rep === 'daily' || rep === 'weekly') {
      const step = rep === 'daily' ? 1 : 7, d0 = diff(ev.date, from);
      for (let k = addD(ev.date, d0 > 0 ? Math.ceil(d0 / step) * step : 0); k <= end; k = addD(k, step)) push(k);
    } else {
      const [y0, m0, d] = ev.date.split('-').map(Number), ye = +end.slice(0, 4);
      if (rep === 'monthly') for (let y = Math.max(y0, +from.slice(0, 4)), m = y === y0 ? m0 : 1; y <= ye; m === 12 ? (m = 1, y++) : m++) {
        if (d <= dimOf(y, m)) push(y + '-' + pad2(m) + '-' + pad2(d));
      }
      if (rep === 'yearly') for (let y = Math.max(y0, +from.slice(0, 4)); y <= ye; y++) if (d <= dimOf(y, m0)) push(y + '-' + pad2(m0) + '-' + pad2(d));
    }
  }
  return out;
}
export function reminderAt(ev: any, date: string): string | null {
  if (!ev?.remind) return null;
  if (ev.allDay) return ev.remind >= 1440 ? addD(date, -1) + ' 18:00' : date + ' 08:00';
  const t = minsOf(ev.start) - ev.remind, dd = Math.floor(t / 1440), r = t - dd * 1440;
  return addD(date, dd) + ' ' + pad2(Math.floor(r / 60)) + ':' + pad2(r % 60);
}
/** Fällige Termin-Erinnerungen: Zeitpunkt heute im Fenster (nowMin - win, nowMin]. id dient als Dedupe-Schlüssel. */
export function eventReminders(events: any[], today: string, nowMin: number, win = 10) {
  const out: { id: string; title: string; body: string; url: string }[] = [];
  for (const { ev, date } of occurrences(events, today, addD(today, 1))) {
    const at = reminderAt(ev, date);
    if (!at || at.slice(0, 10) !== today) continue;
    const m = minsOf(at.slice(11));
    if (!(nowMin - win < m && m <= nowMin)) continue;
    const when = (date === today ? 'Heute' : 'Morgen') + (ev.allDay ? ' ganztägig' : ' ' + ev.start + ' Uhr');
    out.push({ id: 'ev:' + ev.id + ':' + date, title: ev.title || 'Termin', body: when + (ev.loc ? ' · ' + ev.loc : ''), url: './#d=' + date });
  }
  return out;
}
