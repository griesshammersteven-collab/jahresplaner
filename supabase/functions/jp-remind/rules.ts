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
