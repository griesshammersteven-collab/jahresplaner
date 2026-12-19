// node tests/stat.test.js  (prüft die geteilten Vergleichswerte aus stat.js)
const assert = require('assert');
const { statOf, COMPARABLE, FIRM, firmStatOf, weekOf } = require('../stat.js');
const w = (type, cfg, p = {}) => ({ id: type, type, on: true, share: true, cfg, ...p });
const r3 = (x) => Math.round(x * 1000) / 1000;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('comparable', () => assert.deepStrictEqual(COMPARABLE, ['water', 'sleep', 'move', 'focus', 'habit', 'supps']));
t('water', () => {
  const s = statOf([w('water', { goalL: 3, glass: 250, items: [] })], { '2026-12-17': { wml: 1250 } }, '2026-12-17');
  assert.strictEqual(r3(s.water.p), 0.417); assert.strictEqual(s.water.t, '1,25 von 3 l');
});
t('water ueber Ziel', () => {
  const s = statOf([w('water', { goalL: 2, items: [] })], { '2026-12-17': { wml: 2500 } }, '2026-12-17');
  assert.strictEqual(s.water.p, 1); assert.strictEqual(s.water.t, '2,5 von 2 l');
});
t('sleep', () => {
  const s = statOf([w('sleep', { goal: 7.5, items: [] })], { '2026-12-17': { bed: '23:00', wake: '06:45' } }, '2026-12-17');
  assert.strictEqual(s.sleep.p, 1); assert.strictEqual(s.sleep.t, '7:45 von 7:30 h');
});
t('move Woche bis Tag', () => { // 14.12. = Mo, 16.12. = Mi, 17.12. = Do, 18.12. = Fr
  const D = { '2026-12-14': { gym: true }, '2026-12-16': { gym: true }, '2026-12-18': { gym: true } };
  const s = statOf([w('move', { perWeek: 3, days: [], units: [], items: [] })], D, '2026-12-17');
  assert.strictEqual(s.move.t, '2 von 3 diese Woche'); assert.strictEqual(r3(s.move.p), 0.667);
});
t('focus', () => {
  const s = statOf([w('focus', { n: 3 })], { '2026-12-17': { focus: [{ t: 'Geheim A', done: true }, { t: 'Geheim B', done: true }, { t: 'C' }] } }, '2026-12-17');
  assert.strictEqual(s.focus.t, '2 von 3');
});
t('habit', () => {
  const D = { '2026-12-14': { habit: true }, '2026-12-15': { habit: true }, '2026-12-16': { habit: true }, '2026-12-17': { habit: true } };
  const s = statOf([w('habit', { name: 'Deep Work', perWeek: 7 })], D, '2026-12-17');
  assert.strictEqual(s.habit.t, '4 von 7 diese Woche');
});
t('supps', () => {
  const items = [{ k: 'Vitamin D', t: 'Vitamin D' }, { k: 'Omega 3', t: 'Omega 3' }, { k: 'Zink', t: 'Zink' }];
  const s = statOf([w('supps', { items })], { '2026-12-17': { supps: { 'Vitamin D': true, Zink: true } } }, '2026-12-17');
  assert.strictEqual(s.supps.t, '2 von 3');
});
t('nur geteilte und sichtbare', () => {
  const s = statOf([w('water', { goalL: 2 }, { share: false }), w('sleep', { goal: 8 }, { on: false }), w('focus', { n: 3 }, { share: undefined })], {}, '2026-12-17');
  assert.deepStrictEqual(s, {});
});
t('keine_texte', () => {
  const items = [{ k: 'Vitamin D', t: 'Vitamin D' }];
  const D = { '2026-12-17': { note: 'Privat!', focus: [{ t: 'Geheim A' }], supps: {}, checks: {} } };
  const s = statOf([w('focus', { n: 3 }), w('supps', { items }), w('water', { goalL: 2, items: [{ k: 'g', t: 'Gemüse' }] })], D, '2026-12-17');
  const j = JSON.stringify(s);
  for (const x of ['Privat', 'Geheim', 'Vitamin', 'Gemüse']) assert.ok(!j.includes(x), x);
});
t('ohne Tagesdaten', () => {
  const s = statOf([w('water', { goalL: 2 })], {}, '2026-12-17');
  assert.deepStrictEqual(s.water, { p: 0, t: '0 von 2 l' });
});
t('firm_typen', () => assert.deepStrictEqual(FIRM, ['calls', 'appts', 'deals', 'refs', 'hours', 'offers', 'orders']));
t('firmStatOf_calls', () => {
  const s = firmStatOf([w('calls', { goal: 20 }, { m: 'f', share: undefined })], { '2027-01-04': { c: { calls: 14 } } }, '2027-01-04');
  assert.deepStrictEqual(s.calls, { n: 14, p: 0.7, t: '14 von 20', g: 20 });
});
t('firmStatOf_keine_betraege', () => {
  const D = { '2027-01-04': { c: { deals: 1 }, deals: [{ a: 543, s: 'av', ts: 1 }] } };
  const s = firmStatOf([w('deals', { goal: 1 }, { m: 'f' }), w('water', { goalL: 2 }, { m: 'f' })], D, '2027-01-04');
  const j = JSON.stringify(s);
  assert.ok(!j.includes('543') && !j.includes('av') && !s.water, j);
  assert.strictEqual(s.deals.n, 1);
});
t('firmStatOf_nur_firma', () => assert.deepStrictEqual(firmStatOf([w('calls', { goal: 5 })], {}, '2027-01-04'), {}));
t('statOf_ignoriert_firma', () => assert.deepStrictEqual(statOf([w('water', { goalL: 2 }, { m: 'f' })], {}, '2027-01-04'), {}));
t('weekOf', () => {
  const st = { a: { uid: 'u', date: '2027-01-04', w: { appts: { n: 5 } } }, b: { uid: 'u', date: '2027-01-05', w: { appts: { n: 7 } } },
    c: { uid: 'u', date: '2027-01-06', w: { appts: { n: 3 } } }, d: { uid: 'x', date: '2027-01-06', w: { appts: { n: 9 } } },
    e: { uid: 'u', date: '2027-01-03', w: { appts: { n: 9 } } } };
  assert.deepStrictEqual(weekOf(st, 'u', 'appts', '2027-01-06', 4), { n: 15, p: 0.75 });
});
t('handwerk_stunden', () => {
  const s = firmStatOf([w('hours', { goal: 40 }, { m: 'f' })], { '2027-01-04': { c: { hours: 6.5 } } }, '2027-01-04');
  assert.deepStrictEqual(s.hours, { n: 6.5, p: 6.5 / 8, t: '6,5 von 8 h', g: 8 });
});
t('handwerk_angebote_ohne_kundendaten', () => {
  const of = [{ id: 'x', status: 'won', sent: '2027-01-04', decided: '2027-01-04', customer: { name: 'Müller' }, items: [{ t: 'Steckdose', qty: 1, price: 500 }] }];
  const ws = [w('offers', {}, { m: 'f' }), w('revenue', { goal: 5000 }, { m: 'f' })];
  const s = firmStatOf(ws, {}, '2027-01-04', of), j = JSON.stringify(s);
  assert.strictEqual(s.offers.n, 1); assert.strictEqual(s.orders.n, 1);
  for (const x of ['Müller', '500', 'Steckdose', '5000']) assert.ok(!j.includes(x), x + ' in ' + j);
  const s2 = firmStatOf(ws, {}, '2027-01-04', [{ ...of[0], status: 'draft', sent: null, decided: null }]);
  assert.strictEqual(s2.offers.n, 0); assert.strictEqual(s2.orders.n, 0);
});
t('handwerk_ohne_widget_keine_zahlen', () => assert.deepStrictEqual(firmStatOf([], {}, '2027-01-04', [{ status: 'sent', sent: '2027-01-04' }]), {}));
console.log(n + ' Tests ok');
