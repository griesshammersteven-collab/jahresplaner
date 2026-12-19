import { assertEquals } from 'jsr:@std/assert@1';
import { DEFAULT_TITLES, due, eventReminders, pickNew, reminder, weekDays, type Ctx, type Widget } from './rules.ts';

const SAT = '2026-12-19', MON = '2026-12-14', UID = 'u1';
const ctx = (p: Partial<Ctx> = {}): Ctx => ({ today: SAT, day: {}, week: {}, chals: [], plogs: [], uid: UID, ...p });
const w = (type: string, cfg: any, p: Partial<Widget> = {}): Widget => ({ id: type, type, cfg, ...p });
const body = (x: { body: string } | null) => x?.body ?? null;

Deno.test('water: Liter offen', () => {
  assertEquals(body(reminder(w('water', { goalL: 2, glass: 250, items: [] }), ctx({ day: { wml: 1250 } }))), 'Noch 0,75 l bis zu deinen 2 l.');
});
Deno.test('water: Ziel erreicht', () => {
  assertEquals(reminder(w('water', { goalL: 2, glass: 250, items: [] }), ctx({ day: { wml: 2000 } })), null);
});
Deno.test('water: Checkliste offen', () => {
  const r = reminder(w('water', { goalL: 2, glass: 250, items: [{ k: 'g', t: 'Gemüse zum Mittag' }] }), ctx({ day: { wml: 2000, checks: {} } }));
  assertEquals(body(r), 'Noch offen: Gemüse zum Mittag');
});
Deno.test('sleep: nicht eingetragen / erreicht', () => {
  const s = w('sleep', { goal: 7.5, items: [] });
  assertEquals(body(reminder(s, ctx())), 'Schlaf noch nicht eingetragen.');
  assertEquals(reminder(s, ctx({ day: { bed: '23:00', wake: '07:00' } })), null);
});
Deno.test('move: Trainingstag offen, Ruhetag, erledigt', () => {
  const m = w('move', { days: [5], items: [] });
  assertEquals(body(reminder(m, ctx())), 'Training steht heute noch aus.');
  assertEquals(reminder(m, ctx({ today: MON })), null);
  assertEquals(reminder(m, ctx({ day: { gym: true } })), null);
});
Deno.test('focus: 2 von 3 offen', () => {
  const r = reminder(w('focus', { n: 3 }), ctx({ day: { focus: [{ t: 'a', done: true }, { t: 'b' }, { t: '' }] } }));
  assertEquals(body(r), '2 von 3 Fokus-Aufgaben offen.');
});
Deno.test('habit: Wochenziel erreicht / nicht erreicht', () => {
  const h = w('habit', { name: 'Deep Work 25 Min', perWeek: 3 });
  const wk3 = { '2026-12-14': { habit: true }, '2026-12-15': { habit: true }, '2026-12-16': { habit: true } };
  assertEquals(reminder(h, ctx({ week: wk3 })), null);
  assertEquals(body(reminder(h, ctx({ week: { '2026-12-14': { habit: true } } }))), 'Deep Work 25 Min: heute noch nicht abgehakt.');
});
Deno.test('supps: einer offen', () => {
  const r = reminder(w('supps', { items: [{ k: 'Vitamin D', t: 'Vitamin D' }, { k: 'Omega 3', t: 'Omega 3' }] }), ctx({ day: { supps: { 'Vitamin D': true } } }));
  assertEquals(body(r), 'Noch offen: Omega 3');
});
Deno.test('check: maximal 3 Punkte', () => {
  const items = ['A', 'B', 'C', 'D', 'E'].map((t) => ({ k: t, t }));
  assertEquals(body(reminder(w('check', { items }), ctx())), 'Noch offen: A, B, C und 2 weitere');
});
Deno.test('counter: Rest bis Ziel', () => {
  const r = reminder(w('counter', { goal: 20, step: 5, unit: 'Seiten' }, { id: 'x' }), ctx({ day: { c: { x: 15 } } }));
  assertEquals(body(r), 'Noch 5 von 20 Seiten.');
});
Deno.test('paar: Haken fehlt / gesetzt / Challenge vorbei', () => {
  const p = w('paar', {});
  const c = { id: 'c1', title: '14 Tage kein Handy beim Essen', start: SAT, len: 14 };
  assertEquals(body(reminder(p, ctx({ chals: [c] }))), "Paar-Challenge: dein Haken für ‚14 Tage kein Handy beim Essen' fehlt noch.");
  assertEquals(reminder(p, ctx({ chals: [c], plogs: [{ chal: 'c1', uid: UID, log: { [SAT]: true } }] })), null);
  assertEquals(reminder(p, ctx({ chals: [{ ...c, start: '2026-11-29' }] })), null);
});
Deno.test('skip_off_and_unset', () => {
  for (const t of ['note', 'budget', 'streak']) assertEquals(reminder(w(t, {}), ctx()), null);
  assertEquals(reminder(w('water', { goalL: 2, items: [] }, { on: false }), ctx()), null);
  assertEquals(due(undefined, 1200), false);
});
Deno.test('due: 10-Minuten-Fenster', () => {
  assertEquals(due('20:00', 1200), true);
  assertEquals(due('20:00', 1209), true);
  assertEquals(due('20:00', 1210), false);
  assertEquals(due('20:00', 1199), false);
});
Deno.test('title: Standardtitel und eigener Titel', () => {
  assertEquals(reminder(w('water', { goalL: 2, items: [] }, { title: '' }), ctx())?.title, DEFAULT_TITLES.water);
  assertEquals(DEFAULT_TITLES.water, 'Wasser & Essen');
  assertEquals(reminder(w('water', { goalL: 2, items: [] }, { title: 'Trinken' }), ctx())?.title, 'Trinken');
});
Deno.test('dedupe: nur neu eingetragene Widgets senden', () => {
  assertEquals(pickNew(['a', 'b'], ['b']), ['b']);
  assertEquals(pickNew(['a'], []), []);
});
Deno.test('weekDays: Montag bis heute', () => {
  assertEquals(weekDays('2026-12-19'), ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']);
  assertEquals(weekDays('2026-12-14'), ['2026-12-14']);
});
Deno.test('kaputte Daten werfen nicht', () => {
  assertEquals(reminder(w('paar', {}), ctx({ chals: [{ id: 'x', title: 'ohne Start', len: 7 }] })), null);
  assertEquals(reminder(w('check', { items: 'kein Array' }), ctx()), null);
  assertEquals(reminder(w('supps', { items: null }), ctx()), null);
  assertEquals(body(reminder(w('water', { goalL: 2, items: { x: 1 } }), ctx({ day: { wml: 2000 } }))), null);
});
Deno.test('Handwerk: Nachfassen nur mit Anzahl, Stunden', () => {
  const of = [{ status: 'sent', follow: SAT, customer: { name: 'Müller' } }, { status: 'sent', follow: SAT, customer: { name: 'Schmidt' } },
    { status: 'won', follow: SAT }, { status: 'sent', follow: '2999-01-01' }];
  const r = reminder(w('offers', {}), ctx({ offers: of } as any));
  assertEquals(body(r), 'Noch 2 Angebote heute nachfassen.');
  assertEquals(r?.title, 'Angebote & Nachfassen');
  assertEquals(body(reminder(w('offers', {}), ctx({ offers: [of[0]] } as any))), 'Noch 1 Angebot heute nachfassen.');
  assertEquals(reminder(w('offers', {}), ctx({ offers: [] } as any)), null);
  assertEquals(body(reminder(w('hours', { goal: 40 }), ctx({ day: { c: { hours: 5.5 } } }))), 'Noch 2,5 von 8 Stunden.');
});
Deno.test('Vertrieb: Rest bis Tagesziel, nichts bei erreicht', () => {
  const units: Record<string, string> = { calls: 'Anrufen', appts: 'Terminen', deals: 'Abschlüssen', refs: 'Empfehlungen' };
  const titles: Record<string, string> = { calls: 'Anrufe', appts: 'Termine', deals: 'Abschlüsse', refs: 'Empfehlungen' };
  for (const t of Object.keys(units)) {
    const r = reminder(w(t, { goal: 20 }, { id: t }), ctx({ day: { c: { [t]: 12 } } }));
    assertEquals(body(r), `Noch 8 von 20 ${units[t]}.`);
    assertEquals(r?.title, titles[t]);
    assertEquals(reminder(w(t, { goal: 20 }, { id: t }), ctx({ day: { c: { [t]: 20 } } })), null);
  }
});
Deno.test('Termine: Erinnerung im Fenster, Dedupe-ID, Text, Link zum Tag', () => {
  const e = { id: 'k1', title: 'Elternabend', date: SAT, allDay: false, start: '19:00', end: '20:30', loc: 'Schule', rep: 'none', remind: 60 };
  const r = eventReminders([e], SAT, 18 * 60 + 3);
  assertEquals(r, [{ id: 'ev:k1:' + SAT, title: 'Elternabend', body: 'Heute 19:00 Uhr · Schule', url: './#d=' + SAT }]);
  assertEquals(eventReminders([e], SAT, 17 * 60 + 55), []);            // zu früh
  assertEquals(eventReminders([e], SAT, 18 * 60 + 11), []);            // Fenster (10 Min) vorbei
  assertEquals(eventReminders([{ ...e, remind: null }], SAT, 18 * 60 + 3), []);
  assertEquals(eventReminders([{ ...e, date: '2026-12-18' }], SAT, 18 * 60 + 3), []); // vergangen
});
Deno.test('Termine: 1 Tag vorher, ganztägig, wöchentlich', () => {
  const e = { id: 'k2', title: 'Zahnarzt', date: '2026-12-20', allDay: false, start: '08:00', rep: 'none', remind: 1440 };
  assertEquals(eventReminders([e], SAT, 8 * 60)[0]?.body, 'Morgen 08:00 Uhr');
  const g = { id: 'k3', title: 'Urlaub', date: '2026-12-20', allDay: true, rep: 'none', remind: 1440 };
  assertEquals(eventReminders([g], SAT, 18 * 60 + 2)[0]?.body, 'Morgen ganztägig');
  const wk = { id: 'k4', title: 'Training', date: '2026-12-05', allDay: false, start: '10:00', rep: 'weekly', remind: 15 };
  assertEquals(eventReminders([wk], SAT, 9 * 60 + 45)[0]?.id, 'ev:k4:' + SAT);
  assertEquals(eventReminders([{ ...wk, until: '2026-12-12' }], SAT, 9 * 60 + 45), []);
});
