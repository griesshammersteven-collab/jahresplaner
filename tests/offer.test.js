// node tests/offer.test.js  (Angebotsrechner: Summen, Nummern, Nachfassen, Umsatz aus offer.js)
const assert = require('assert');
const O = require('../offer.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('lineTotal', () => assert.strictEqual(O.lineTotal({ qty: 3, price: 33.33 }), 99.99));
t('totals 19 %', () => assert.deepStrictEqual(O.totals({ items: [{ qty: 3, price: 33.33 }], discount: 0, tax: 19 }),
  { net: 99.99, disc: 0, netAfter: 99.99, tax: 19, gross: 118.99 }));
t('totals Rabatt und 7 %', () => assert.deepStrictEqual(O.totals({ items: [{ qty: 1, price: 200 }], discount: 12.5, tax: 7 }),
  { net: 200, disc: 25, netAfter: 175, tax: 12.25, gross: 187.25 }));
t('totals § 19', () => {
  const r = O.totals({ items: [{ qty: 2, price: 10.5 }], discount: 0, tax: 0 });
  assert.strictEqual(r.tax, 0); assert.strictEqual(r.gross, r.netAfter); assert.strictEqual(r.gross, 21);
});
t('totals Beispiel Steckdose', () => assert.strictEqual(O.totals({ items: [{ qty: 3, price: 45 }, { qty: 2, price: 55 }], tax: 19 }).gross, 291.55));
t('totals leer und kaputt', () => assert.deepStrictEqual(O.totals({ items: [{ qty: 'x', price: null }] }), { net: 0, disc: 0, netAfter: 0, tax: 0, gross: 0 }));
t('materialPrice', () => { assert.strictEqual(O.materialPrice(80, 15), 92); assert.strictEqual(O.materialPrice(9.99, 15), 11.49); });
t('nextNo', () => {
  const L = [{ year: 2026, seq: 1 }, { year: 2026, seq: 2 }, { year: 2027, seq: 1 }];
  assert.deepStrictEqual(O.nextNo(L, 2027), { no: 'A-2027-002', seq: 2 });
  assert.deepStrictEqual(O.nextNo(L, 2028), { no: 'A-2028-001', seq: 1 });
});
t('followDue', () => {
  const L = [{ id: 'a', status: 'sent', follow: '2027-01-05' }, { id: 'b', status: 'sent', follow: '2027-01-03' },
    { id: 'c', status: 'won', follow: '2027-01-01' }, { id: 'd', status: 'sent', follow: '2027-01-09' }, { id: 'e', status: 'sent' }];
  assert.deepStrictEqual(O.followDue(L, '2027-01-05').map((x) => x.id), ['b', 'a']);
});
t('monthRevenue', () => {
  const L = [{ status: 'won', decided: '2027-01-10', items: [{ qty: 1, price: 100 }], discount: 10, tax: 19 },
    { status: 'won', decided: '2027-02-01', items: [{ qty: 1, price: 999 }] }, { status: 'sent', items: [{ qty: 1, price: 50 }] },
    { status: 'lost', decided: '2027-01-11', items: [{ qty: 1, price: 70 }] }];
  assert.deepStrictEqual(O.monthRevenue(L, '2027-01'), { sum: 90, n: 1 });
});
t('countByDay und Zurücksetzen', () => {
  const a = { status: 'won', sent: '2027-01-05', decided: '2027-01-05' };
  assert.deepStrictEqual(O.countByDay([a, { status: 'sent', sent: '2027-01-05' }], '2027-01-05'), { offers: 2, orders: 1 });
  assert.deepStrictEqual(O.countByDay([{ ...a, status: 'draft', sent: null, decided: null }], '2027-01-05'), { offers: 0, orders: 0 });
});
t('expired', () => {
  assert.strictEqual(O.expired({ status: 'sent', valid: '2027-01-04' }, '2027-01-05'), true);
  assert.strictEqual(O.expired({ status: 'won', valid: '2027-01-04' }, '2027-01-05'), false);
});
t('nextNo vergibt gelöschte Nummern nicht neu', () => {
  assert.deepStrictEqual(O.nextNo([{ year: 2027, seq: 1 }], 2027, { year: 2027, seq: 5 }), { no: 'A-2027-006', seq: 6 });
  assert.deepStrictEqual(O.nextNo([], 2028, { year: 2027, seq: 5 }), { no: 'A-2028-001', seq: 1 });
});
console.log(n + ' Tests ok');
