// Browser-seitiger Fake von supabase-js. Alle Daten liegen in Node (window.__sb Binding).
(function () {
  const call = (op, a) => window.__sb(op, a);
  function builder(table) {
    const st = { table, op: 'select', filters: [], row: null, limit: null };
    const b = {
      select() { st.op = st.op === 'select' ? 'select' : st.op; return b; },
      eq(c, v) { st.filters.push([c, 'eq', v]); return b; },
      gte(c, v) { st.filters.push([c, 'gte', v]); return b; },
      lte(c, v) { st.filters.push([c, 'lte', v]); return b; },
      gt(c, v) { st.filters.push([c, 'gt', v]); return b; },
      lt(c, v) { st.filters.push([c, 'lt', v]); return b; },
      limit(n) { st.limit = n; return b; },
      upsert(row) { st.op = 'upsert'; st.row = row; return b; },
      delete() { st.op = 'delete'; return b; },
      then(res, rej) { return call('query', st).then(res, rej); },
    };
    return b;
  }
  let listeners = [];
  window.supabase = {
    createClient() {
      const auth = {
        async getSession() { const s = await call('getSession', { tab: window.__tab }); return { data: { session: s } }; },
        async signInWithPassword(a) { return call('signIn', { ...a, tab: window.__tab }); },
        async signUp(a) { return call('signUp', { ...a, tab: window.__tab }); },
        async signOut() { return call('signOut', { tab: window.__tab }); },
        async resetPasswordForEmail() { return { error: null }; },
        async updateUser() { return { error: { message: 'nicht im Mock' } }; },
        onAuthStateChange(cb) { listeners.push(cb); return { data: { subscription: { unsubscribe() {} } } }; },
      };
      const chans = [];
      return {
        auth,
        from: (t) => builder(t),
        rpc: (name, args) => call('rpc', { name, args, tab: window.__tab }),
        functions: { invoke: (name, opts) => call('fn', { name, body: opts && opts.body, tab: window.__tab }) },
        channel(name) {
          const ch = { handlers: [], on(_, f, cb) { ch.handlers.push({ f, cb }); return ch; },
            subscribe(cb) { chans.push(ch); window.__rtChans = chans; setTimeout(() => cb && cb('SUBSCRIBED'), 10); return ch; } };
          return ch;
        },
        removeChannel(ch) { const i = chans.indexOf(ch); if (i >= 0) chans.splice(i, 1); },
      };
    },
  };
  window.__rt = (payload) => {
    for (const ch of window.__rtChans || []) for (const h of ch.handlers) if (h.f.table === payload.table) h.cb(payload);
  };
})();
