/* Jahresplaner Firmen-Modus: Abschlüsse, Provision und Quoten. Reine Funktionen, Eingaben bleiben unverändert.
   Tagesdoc: c{widgetId} = Anzahl Abschlüsse, deals = [{a: Betrag €, s: Sparte, ts}]. Es gilt c >= deals.length. */
(function (g) {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
  const copy = (day, wid) => { const d = { ...(day || {}) }; d.c = { ...(d.c || {}) }; d.c[wid] = +d.c[wid] || 0; d.deals = [...(d.deals || [])]; return d; };

  function addDeal(day, wid, deal) {
    const d = copy(day, wid); d.c[wid]++;
    if (deal) d.deals.push({ a: +deal.a || 0, s: deal.s || '', ts: deal.ts || Date.now() });
    return d;
  }
  function removeDeal(day, wid, ts) {
    const d = copy(day, wid), i = d.deals.findIndex((x) => x.ts === ts);
    if (i < 0) return d;
    d.deals.splice(i, 1); d.c[wid] = Math.max(0, d.c[wid] - 1);
    return d;
  }
  function dealsAfterMinus(day, wid) {
    const d = copy(day, wid); d.c[wid] = Math.max(0, d.c[wid] - 1);
    if (d.deals.length > d.c[wid]) { const j = d.deals.reduce((b, x, i, l) => (x.ts > l[b].ts ? i : b), 0); d.deals.splice(j, 1); }
    return d;
  }
  /** Abschlüsse eines Monats (YYYY-MM), neueste zuerst. */
  function monthDeals(D, ym) {
    const out = [];
    for (const [date, d] of Object.entries(D || {})) if (date.startsWith(ym + '-')) for (const x of d?.deals || []) out.push({ date, ...x });
    return out.sort((a, b) => (b.date === a.date ? b.ts - a.ts : b.date < a.date ? -1 : 1));
  }
  function provOf(D, ym) {
    const r = { sum: 0, n: 0, bySp: {} };
    for (const x of monthDeals(D, ym)) { r.sum += x.a; r.n++; r.bySp[x.s] = (r.bySp[x.s] || 0) + x.a; }
    return r;
  }
  /** Quoten der letzten 30 Tage bis heute. ids = Widget-IDs {calls, appts, deals}. */
  function quotas(D, today, ids) {
    const s = { calls: 0, appts: 0, deals: 0 };
    for (let i = 0; i < 30; i++) { const c = D?.[addDays(today, -i)]?.c || {}; for (const k in s) s[k] += +c[ids[k]] || 0; }
    return { apptPerCall: s.calls ? s.appts / s.calls : null, dealPerAppt: s.appts ? s.deals / s.appts : null };
  }

  const api = { addDeal, removeDeal, dealsAfterMinus, monthDeals, provOf, quotas };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.JPFirm = api;
})(typeof window !== 'undefined' ? window : globalThis);
