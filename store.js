/* Jahresplaner: kleiner Dokument-Store auf Supabase.
   Bildet die Pfade der App auf zwei Tabellen ab:
     data/users/<uid>/<id>        -> jp_user_docs (user_id, id)
     household/main               -> jp_hh_docs (household_id, 'plan', 'main')
     household/main/<coll>/<id>   -> jp_hh_docs (household_id, coll, id)
   Snapshots kommen beim Abonnieren, bei Realtime-Events, beim Zurückkehren in die App und alle 30 s. */
(function () {
  'use strict';
  const UT = 'jp_user_docs', HT = 'jp_hh_docs';

  // opts.userDocs === false: nur die Haushalts-/Firmen-Docs hören (zweite Instanz für die Firma)
  function makeDb(sb, uid, hh, opts = {}) {
    const subs = new Set();
    let chan = null, poll = null, timer = null;
    const dirty = new Set();

    function where(path) {
      const p = path.split('/');
      if (p[0] === 'data' && p[1] === 'users') return { t: UT, id: p[3] };
      if (p[0] === 'household') return p.length <= 2 ? { t: HT, coll: 'plan', id: 'main' } : { t: HT, coll: p[2], id: p[3] };
      throw new Error('Unbekannter Pfad: ' + path);
    }
    const scope = (q, w) => (w.t === UT ? q.eq('user_id', uid) : q.eq('household_id', hh).eq('coll', w.coll));
    const err = (e) => {
      const c = e?.code === '42501' || e?.status === 401 || e?.status === 403 ? 'invalid_argument' : 'unavailable';
      return Object.assign(new Error(e?.message || 'Sync-Fehler'), { code: c, cause: e });
    };

    async function run(s) {
      let q = scope(sb.from(s.w.t).select('id,data'), s.w);
      if (s.kind === 'doc') q = q.eq('id', s.w.id);
      for (const [f, op, v] of s.filters) {
        const col = 'data->>' + f;
        q = op === '>=' ? q.gte(col, v) : op === '<=' ? q.lte(col, v) : op === '==' ? q.eq(col, v) : op === '>' ? q.gt(col, v) : q.lt(col, v);
      }
      const { data, error } = await q.limit(5000);
      if (!s.live) return;
      if (error) { s.onErr?.(err(error)); return; }
      const meta = { fromCache: false, hasPendingWrites: false };
      if (s.kind === 'doc') {
        const row = data[0];
        s.cb({ id: s.w.id, exists: !!row, data: () => row?.data, metadata: meta });
      } else {
        s.cb({ docs: data.map((r) => ({ id: r.id, data: () => r.data })), size: data.length, metadata: meta });
      }
    }

    function refresh(table, coll) {
      for (const s of subs) if (!table || (s.w.t === table && (!coll || s.w.coll === coll))) dirty.add(s);
      clearTimeout(timer);
      timer = setTimeout(() => { const l = [...dirty]; dirty.clear(); l.forEach(run); }, 250);
    }

    function subscribe(s) {
      s.live = true; subs.add(s); run(s); ensureLive();
      return () => { s.live = false; subs.delete(s); };
    }

    function ensureLive() {
      if (chan) return;
      chan = sb.channel('jp-' + uid + '-' + hh)
        .on('postgres_changes', { event: '*', schema: 'public', table: HT, filter: 'household_id=eq.' + hh },
          (p) => refresh(HT, (p.new && p.new.coll) || (p.old && p.old.coll)));
      if (opts.userDocs !== false) chan = chan.on('postgres_changes', { event: '*', schema: 'public', table: UT, filter: 'user_id=eq.' + uid },
          () => refresh(UT));
      chan = chan.subscribe((st) => { if (st === 'SUBSCRIBED') refresh(); });
      poll = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 30000);
      document.addEventListener('visibilitychange', onVis);
      addEventListener('online', onVis);
    }
    function onVis() { if (document.visibilityState === 'visible') refresh(); }

    function docRef(path) {
      const w = where(path);
      return {
        id: w.id,
        async set(data) {
          const row = w.t === UT ? { user_id: uid, id: w.id, data } : { household_id: hh, coll: w.coll, id: w.id, data };
          const { error } = await sb.from(w.t).upsert(row);
          if (error) throw err(error);
        },
        async delete() {
          const { error } = await scope(sb.from(w.t).delete(), w).eq('id', w.id);
          if (error) throw err(error);
        },
        onSnapshot(cb, onErr) { return subscribe({ kind: 'doc', w, filters: [], cb, onErr }); },
      };
    }

    function collRef(path, filters = []) {
      const w = where(path + '/x');
      return {
        doc: (id) => docRef(path + '/' + id),
        where: (f, op, v) => collRef(path, [...filters, [f, op, v]]),
        onSnapshot(cb, onErr) { return subscribe({ kind: 'col', w, filters, cb, onErr }); },
      };
    }

    function close() {
      subs.forEach((s) => (s.live = false)); subs.clear();
      clearInterval(poll); clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('online', onVis);
      if (chan) sb.removeChannel(chan);
      chan = null;
    }

    return { doc: docRef, collection: (p) => collRef(p), refresh, close };
  }

  window.JPStore = { makeDb };
})();
