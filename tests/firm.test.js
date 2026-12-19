// node tests/firm.test.js  (Abschlüsse, Provision, Quoten aus firm.js)
const assert = require('assert');
const F = require('../firm.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const W = 'deals';

t('addDeal ohne Betrag', () => {
  const d = F.addDeal({}, W, null);
  assert.strictEqual(d.c[W], 1); assert.deepStrictEqual(d.deals || [], []);
});
t('addDeal mit Betrag, removeDeal', () => {
  let d = F.addDeal({}, W, { a: 500, s: 'av', ts: 1 });
  d = F.addDeal(d, W, { a: 250, s: 'sach', ts: 2 });
  assert.strictEqual(d.c[W], 2); assert.strictEqual(d.deals.length, 2);
  d = F.removeDeal(d, W, 1);
  assert.strictEqual(d.c[W], 1); assert.deepStrictEqual(d.deals.map((x) => x.ts), [2]);
});
t('removeDeal unbekannt ändert nichts', () => {
  const d = F.removeDeal({ c: { [W]: 1 }, deals: [{ a: 1, s: 'x', ts: 5 }] }, W, 9);
  assert.strictEqual(d.c[W], 1); assert.strictEqual(d.deals.length, 1);
});
t('dealsAfterMinus entfernt jüngsten', () => {
  const d = F.dealsAfterMinus({ c: { [W]: 2 }, deals: [{ a: 1, s: 'x', ts: 1 }, { a: 2, s: 'y', ts: 2 }] }, W);
  assert.strictEqual(d.c[W], 1); assert.deepStrictEqual(d.deals.map((x) => x.ts), [1]);
});
t('dealsAfterMinus lässt Liste, wenn Zähler größer', () => {
  const d = F.dealsAfterMinus({ c: { [W]: 3 }, deals: [{ a: 1, s: 'x', ts: 1 }] }, W);
  assert.strictEqual(d.c[W], 2); assert.strictEqual(d.deals.length, 1);
});
t('dealsAfterMinus nicht unter 0', () => assert.strictEqual(F.dealsAfterMinus({}, W).c[W], 0));
t('Eingabe bleibt unverändert', () => {
  const a = { c: { [W]: 1 }, deals: [{ a: 1, s: 'x', ts: 1 }] }, j = JSON.stringify(a);
  F.addDeal(a, W, { a: 2, s: 'y', ts: 2 }); F.removeDeal(a, W, 1); F.dealsAfterMinus(a, W);
  assert.strictEqual(JSON.stringify(a), j);
});
t('monthDeals und provOf', () => {
  const D = { '2027-01-04': { deals: [{ a: 500, s: 'av', ts: 1 }] }, '2027-01-20': { deals: [{ a: 250, s: 'sach', ts: 2 }] },
    '2027-02-01': { deals: [{ a: 999, s: 'av', ts: 3 }] } };
  assert.deepStrictEqual(F.monthDeals(D, '2027-01').map((x) => x.date), ['2027-01-20', '2027-01-04']);
  assert.deepStrictEqual(F.provOf(D, '2027-01'), { sum: 750, n: 2, bySp: { av: 500, sach: 250 } });
});
t('quotas über 30 Tage', () => {
  const ids = { calls: 'calls', appts: 'appts', deals: 'deals' };
  const D = { '2027-01-10': { c: { calls: 40, appts: 8, deals: 2 } }, '2026-11-01': { c: { calls: 100, appts: 0 } } };
  assert.deepStrictEqual(F.quotas(D, '2027-01-20', ids), { apptPerCall: 0.2, dealPerAppt: 0.25 });
  assert.deepStrictEqual(F.quotas({}, '2027-01-20', ids), { apptPerCall: null, dealPerAppt: null });
});
console.log(n + ' Tests ok');
