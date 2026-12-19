/* Jahresplaner: Werte für den Vergleich mit der Partnerin / dem Partner.
   Geteilt werden nur Zahlen und ein Kurztext aus Zahlen, nie Notizen, Aufgaben oder Namen von Punkten.
   ponytail: Kopie der Helfer aus app.js (wml, hours, fmtH, dec, Datum); bei Änderungen dort hier nachziehen. */
(function (g) {
  'use strict';
  const COMPARABLE = ['water', 'sleep', 'move', 'focus', 'habit', 'supps'];
  const pad = (n) => String(n).padStart(2, '0');
  const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
  const dow = (k) => (parse(k).getDay() + 6) % 7;
  const dec = (n) => String(+(+n).toFixed(2)).replace('.', ',');
  const wml = (d) => d?.wml ?? ((d?.water || 0) * 250);
  const hours = (d) => {
    if (!d?.bed || !d?.wake) return 0;
    const m = (t) => { const [h, mi] = t.split(':').map(Number); return h * 60 + mi; };
    return ((m(d.wake) - m(d.bed) + 1440) % 1440) / 60;
  };
  const fmtH = (h) => Math.floor(h) + ':' + pad(Math.round((h % 1) * 60));
  const clamp = (x) => (isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
  const weekCount = (D, k, f) => { let n = 0; for (let i = 0; i <= dow(k); i++) if (f(D[addDays(k, i - dow(k))])) n++; return n; };

  function one(w, D, k) {
    const c = w.cfg || {}, d = D[k] || {};
    switch (w.type) {
      case 'water': { const ml = wml(d), g = (c.goalL || 0) * 1000; return { p: clamp(ml / g), t: `${dec(ml / 1000)} von ${dec(c.goalL || 0)} l` }; }
      case 'sleep': { const h = hours(d); return { p: clamp(h / c.goal), t: `${h ? fmtH(h) : '0:00'} von ${fmtH(c.goal || 0)} h` }; }
      case 'move': { const n = weekCount(D, k, (x) => x?.gym), g = c.perWeek || 1; return { p: clamp(n / g), t: `${n} von ${g} diese Woche` }; }
      case 'focus': { const n = c.n || 3, done = (d.focus || []).slice(0, n).filter((x) => x?.t && x.done).length; return { p: clamp(done / n), t: `${done} von ${n}` }; }
      case 'habit': { const n = weekCount(D, k, (x) => x?.habit), g = c.perWeek || 7; return { p: clamp(n / g), t: `${n} von ${g} diese Woche` }; }
      case 'supps': { const it = Array.isArray(c.items) ? c.items : [], n = it.filter((i) => d.supps?.[i.k]).length; return { p: it.length ? clamp(n / it.length) : 0, t: `${n} von ${it.length}` }; }
    }
    return null;
  }

  /** Geteilte Werte eines Tages: nur Widgets mit share und sichtbar, pro Typ das erste. */
  function statOf(widgets, D, k) {
    const out = {};
    for (const w of widgets || []) {
      if (!w || w.m === 'f' || w.share !== true || w.on === false || !COMPARABLE.includes(w.type) || out[w.type]) continue;
      const v = one(w, D || {}, k);
      if (v) out[w.type] = v;
    }
    return out;
  }

  /* Firmen-Modus: Aktivität fürs Team. Nur Zählwerte, nie Beträge oder Sparten. */
  const FIRM = ['calls', 'appts', 'deals', 'refs', 'hours', 'offers', 'orders'];
  /* Handwerk: Stunden (Tagesziel = Wochenziel / 5), verschickte Angebote und gewonnene Aufträge des Tages.
     ponytail: countByDay ist eine Kopie aus offer.js, bei Änderungen dort nachziehen. */
  const countByDay = (offers, k) => ({ offers: (offers || []).filter((o) => o?.sent === k && o.status !== 'draft').length,
    orders: (offers || []).filter((o) => o?.status === 'won' && o.decided === k).length });
  function firmStatOf(widgets, D, k, offers) {
    const out = {}, d = (D || {})[k] || {}, cnt = countByDay(offers, k);
    for (const w of widgets || []) {
      if (!w || w.m !== 'f' || w.on === false || out[w.type]) continue;
      if (['calls', 'appts', 'deals', 'refs'].includes(w.type)) {
        const n = +(d.c?.[w.id]) || 0, g = w.cfg?.goal || 1;
        out[w.type] = { n, p: clamp(n / g), t: `${n} von ${g}`, g };
      } else if (w.type === 'hours') {
        const n = +(d.c?.[w.id]) || 0, g = +((w.cfg?.goal || 40) / 5).toFixed(2);
        out.hours = { n, p: clamp(n / g), t: `${dec(n)} von ${dec(g)} h`, g };
      } else if (w.type === 'offers') out.offers = { n: cnt.offers, p: clamp(cnt.offers), t: `${cnt.offers}`, g: 1 };
      else if (w.type === 'revenue') out.orders = { n: cnt.orders, p: clamp(cnt.orders), t: `${cnt.orders}`, g: 1 };
    }
    return out;
  }
  /** Wochensumme (Mo bis So) einer Kennzahl aus Stat-Docs {uid,date,w}; Prozent gegen 5 Arbeitstage. */
  function weekOf(stats, uid, kpi, k, goal) {
    const mon = addDays(k, -dow(k)), sun = addDays(mon, 6);
    let n = 0;
    for (const x of Object.values(stats || {})) if (x?.uid === uid && x.date >= mon && x.date <= sun) n += +(x.w?.[kpi]?.n) || 0;
    return { n, p: clamp(n / ((goal || 1) * 5)) };
  }

  const api = { COMPARABLE, statOf, FIRM, firmStatOf, weekOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.JPStat = api;
})(typeof window !== 'undefined' ? window : globalThis);
