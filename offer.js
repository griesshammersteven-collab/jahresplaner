/* Jahresplaner Angebotsrechner: reine Rechenlogik (Summen, Nummern, Nachfassen, Umsatz).
   Angebot: {status:'draft'|'sent'|'won'|'lost', year, seq, sent, decided, follow, valid, items:[{qty, price}], discount %, tax 19|7|0}.
   Gerundet wird pro Position auf Cent, MwSt auf die Nettosumme nach Rabatt. */
(function (g) {
  'use strict';
  const r2 = (x) => Math.round((+x + Number.EPSILON) * 100) / 100;
  const nz = (x) => (isFinite(+x) ? +x : 0);

  const lineTotal = (it) => r2(nz(it?.qty) * nz(it?.price));
  function totals(o) {
    const net = r2((o?.items || []).reduce((s, it) => s + lineTotal(it), 0));
    const disc = r2(net * nz(o?.discount) / 100), netAfter = r2(net - disc);
    const tax = r2(netAfter * nz(o?.tax) / 100);
    return { net, disc, netAfter, tax, gross: r2(netAfter + tax) };
  }
  const materialPrice = (cost, markup) => r2(nz(cost) * (1 + nz(markup) / 100));
  /** last = {year, seq}: höchste je vergebene Nummer (auch gelöschte), damit keine Nummer zweimal rausgeht. */
  function nextNo(offers, year, last) {
    const seq = Math.max(0, last?.year === year ? nz(last.seq) : 0, ...(offers || []).filter((o) => o?.year === year).map((o) => nz(o.seq))) + 1;
    return { no: 'A-' + year + '-' + String(seq).padStart(3, '0'), seq };
  }
  const followDue = (offers, today) => (offers || []).filter((o) => o?.status === 'sent' && o.follow && o.follow <= today)
    .sort((a, b) => (a.follow < b.follow ? -1 : a.follow > b.follow ? 1 : 0));
  function monthRevenue(offers, ym) {
    const won = (offers || []).filter((o) => o?.status === 'won' && o.decided?.startsWith(ym + '-'));
    return { sum: r2(won.reduce((s, o) => s + totals(o).netAfter, 0)), n: won.length };
  }
  const countByDay = (offers, k) => ({
    offers: (offers || []).filter((o) => o?.sent === k && o.status !== 'draft').length,
    orders: (offers || []).filter((o) => o?.status === 'won' && o.decided === k).length,
  });
  const expired = (o, today) => o?.status === 'sent' && !!o.valid && o.valid < today;

  const api = { lineTotal, totals, materialPrice, nextNo, followDue, monthRevenue, countByDay, expired };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.JPOffer = api;
})(typeof window !== 'undefined' ? window : globalThis);
