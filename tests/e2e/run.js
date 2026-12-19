const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'out') + '/';
fs.mkdirSync(OUT, { recursive: true });
const MOCK = fs.readFileSync(path.join(__dirname, 'mock-supabase.js'), 'utf8');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';

// ---------- Node-seitiger Fake-Server mit RLS-Logik ----------
const DB = { users: {}, sess: {}, hh: {}, mem: {}, tm: {}, ud: {}, hd: {}, ps: {} }; // mem: Haushalt, tm: Firma (kind firm)
let n = 0; const id = () => 'u' + (++n).toString().padStart(4, '0') + '-0000-0000-0000-000000000000';
const pages = [];
const memberOf = (uid) => DB.mem[uid] || null;
function pass(row, filters) {
  for (const [c, op, v] of filters) {
    const x = c.startsWith('data->>') ? row.data?.[c.slice(7)] : row[c];
    if (op === 'eq' && x !== v) return false;
    if (op === 'gte' && !(x >= v)) return false;
    if (op === 'lte' && !(x <= v)) return false;
    if (op === 'gt' && !(x > v)) return false;
    if (op === 'lt' && !(x < v)) return false;
  }
  return true;
}
const rt = (from, payload) => { for (const p of pages) if (p !== from) p.evaluate((pl) => window.__rt && window.__rt(pl), payload).catch(() => {}); };
const stats = { queries: 0, denied: 0, statWrites: 0 };
async function handle(src, op, a) {
  const tab = a?.tab || src.tab;
  const uid = DB.sess[tab] || null;
  if (op === 'getSession') return uid ? { user: { id: uid, email: DB.users[uid].email } } : null;
  if (op === 'signUp') {
    if (Object.values(DB.users).some((u) => u.email === a.email)) return { data: {}, error: { message: 'User already registered' } };
    const u = id(); DB.users[u] = { email: a.email, pw: a.password }; DB.sess[tab] = u;
    return { data: { user: { id: u, email: a.email }, session: { user: { id: u } } }, error: null };
  }
  if (op === 'signIn') {
    const e = Object.entries(DB.users).find(([, u]) => u.email === a.email && u.pw === a.password);
    if (!e) return { data: {}, error: { message: 'Invalid login credentials' } };
    DB.sess[tab] = e[0]; return { data: { user: { id: e[0], email: a.email } }, error: null };
  }
  if (op === 'signOut') { delete DB.sess[tab]; return { error: null }; }
  if (!uid) return { data: null, error: { code: '42501', message: 'not authenticated' } };
  if (op === 'rpc') {
    const { name, args } = a;
    const my = () => { const h = memberOf(uid); return h ? [{ ...DB.hh[h], members: Object.values(DB.mem).filter((x) => x === h).length }] : []; };
    if (name === 'jp_my_household') return { data: my(), error: null };
    if (name === 'jp_create_household') {
      if (memberOf(uid)) return { data: null, error: { message: 'already_member' } };
      const h = 'h' + (++n), code = 'AB12-CD34-' + (1000 + n);
      DB.hh[h] = { id: h, name: args.p_name, join_code: code }; DB.mem[uid] = h; return { data: my(), error: null };
    }
    if (name === 'jp_join_household') {
      if (memberOf(uid)) return { data: null, error: { message: 'already_member' } };
      const h = Object.values(DB.hh).find((x) => x.kind !== 'firm' && x.join_code === String(args.p_code).trim().toUpperCase());
      if (!h) return { data: null, error: { message: 'bad_code' } };
      DB.mem[uid] = h.id; return { data: my(), error: null };
    }
    if (name === 'jp_stat_drop') { let n = 0; for (const r of Object.values(DB.hd)) if (r.coll === 'stat' && r.data?.uid === uid && r.data.w?.[args.p_type]) { delete r.data.w[args.p_type]; n++; rt(src.page, { table: 'jp_hh_docs', new: r }); } return { data: n, error: null }; }
    const myT = () => { const h = DB.tm[uid]; return h ? [{ ...DB.hh[h], members: Object.values(DB.tm).filter((x) => x === h).length }] : []; };
    if (name === 'jp_my_team') return { data: myT(), error: null };
    if (name === 'jp_cal_feed_token' || name === 'jp_cal_feed_rotate') return { data: name === 'jp_cal_feed_rotate' ? 'tok456' : 'tok123', error: null };
    if (name === 'jp_create_team') {
      if (DB.tm[uid]) return { data: null, error: { message: 'already_member' } };
      const h = 'f' + (++n), code = 'FI12-RM34-' + (1000 + n);
      DB.hh[h] = { id: h, name: args.p_name, join_code: code, kind: 'firm' }; DB.tm[uid] = h; return { data: myT(), error: null };
    }
    if (name === 'jp_join_team') {
      if (DB.tm[uid]) return { data: null, error: { message: 'already_member' } };
      const h = Object.values(DB.hh).find((x) => x.kind === 'firm' && x.join_code === String(args.p_code).trim().toUpperCase());
      if (!h) return { data: null, error: { message: 'bad_code' } };
      DB.tm[uid] = h.id; return { data: myT(), error: null };
    }
    if (name === 'jp_leave_team') { delete DB.tm[uid]; return { data: null, error: null }; }
    if (name === 'jp_new_join_code') { const h = memberOf(uid); DB.hh[h].join_code = 'NEW0-CODE-' + (++n); return { data: DB.hh[h].join_code, error: null }; }
    return { data: null, error: { message: 'unknown rpc ' + name } };
  }
  if (op === 'fn') { // Edge Functions im Mock: jp-ics liefert einen festen Termin für heute
    stats.fn = (stats.fn || 0) + 1;
    if (a.name === 'jp-ics') { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return { data: { events: [{ title: 'Feiertag aus Google', date: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), allDay: true, start: null, end: null, loc: '' }] }, error: null }; }
    return { data: null, error: { message: 'unknown fn' } };
  }
  if (op === 'query') {
    stats.queries++;
    const t = a.table;
    if (t === 'jp_user_docs') {
      const scoped = a.filters.find(([c]) => c === 'user_id');
      const owner = a.op === 'upsert' ? a.row.user_id : scoped?.[2];
      if (owner !== uid) { stats.denied++; if (a.op !== 'select') return { error: { code: '42501', message: 'rls' } }; return { data: [], error: null }; }
      if (a.op === 'select') return { data: Object.values(DB.ud).filter((r) => r.user_id === uid && pass(r, a.filters)).map((r) => ({ id: r.id, data: r.data })), error: null };
      if (a.op === 'upsert' && DB.failUd) return { error: { message: 'offline' } }; // Test: Server nicht erreichbar
      if (a.op === 'upsert') { if (a.row.user_id !== uid) return { error: { code: '42501' } }; DB.ud[uid + '/' + a.row.id] = { ...a.row }; rt(src.page, { table: t, new: a.row }); return { error: null }; }
      if (a.op === 'delete') { for (const k in DB.ud) if (pass(DB.ud[k], a.filters)) delete DB.ud[k]; return { error: null }; }
    }
    if (t === 'jp_hh_docs') {
      const h = memberOf(uid), scoped = a.filters.find(([c]) => c === 'household_id');
      const target = a.op === 'upsert' ? a.row.household_id : scoped?.[2];
      if (!target || (target !== h && target !== DB.tm[uid])) { stats.denied++; return a.op === 'select' ? { data: [], error: null } : { error: { code: '42501', message: 'rls' } }; }
      if (a.op === 'select') { if (target === DB.tm[uid] && a.filters.some(([c, , v]) => c === 'coll' && v === 'stat')) DB.lastStatQuery = JSON.stringify(a.filters.filter(([c]) => c.startsWith('data'))); return { data: Object.values(DB.hd).filter((r) => pass(r, a.filters)).map((r) => ({ id: r.id, data: r.data })), error: null }; }
      if (a.op === 'upsert') { if (a.row.coll === 'stat') stats.statWrites++; const r = { ...a.row, updated_by: uid }; DB.hd[[r.household_id, r.coll, r.id].join('/')] = r; rt(src.page, { table: t, new: r }); return { error: null }; }
      if (a.op === 'delete') { for (const k in DB.hd) if (pass(DB.hd[k], a.filters)) { const old = DB.hd[k]; delete DB.hd[k]; rt(src.page, { table: t, old }); } return { error: null }; }
    }
    if (t === 'jp_push_subs') {
      if (a.op === 'upsert') { if (a.row.user_id && a.row.user_id !== uid) return { error: { code: '42501' } }; DB.ps[a.row.endpoint] = { ...a.row, user_id: uid }; return { error: null }; }
      if (a.op === 'delete') { for (const k in DB.ps) if (DB.ps[k].user_id === uid && pass(DB.ps[k], a.filters)) delete DB.ps[k]; return { error: null }; }
      if (a.op === 'select') return { data: Object.values(DB.ps).filter((r) => r.user_id === uid && pass(r, a.filters)), error: null };
    }
  }
  return { data: null, error: { message: 'unsupported ' + op } };
}

async function mkPage(browser, tab) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-DE' });
  const page = await ctx.newPage();
  const src = { tab, page };
  await ctx.exposeBinding('__sb', (_s, op, a) => handle(src, op, a));
  await ctx.addInitScript((t) => { window.__tab = t; }, tab);
  await ctx.route('**/vendor/supabase.js', (r) => r.fulfill({ contentType: 'application/javascript', body: MOCK }));
  const errs = [];
  page.on('pageerror', (e) => errs.push(tab + ' pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(tab + ' console: ' + m.text()); });
  pages.push(page);
  return { page, errs, ctx };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, msg) => { console.log((c ? '✅ ' : '❌ ') + msg); if (!c) process.exitCode = 1; };

(async () => {
  const browser = await chromium.launch();
  const A = await mkPage(browser, 'steven'), B = await mkPage(browser, 'frau');
  let C = { errs: [] };

  // --- Steven: Login-Gate, Konto, Haushalt ---
  await A.page.goto(BASE);
  await A.page.waitForSelector('#gLogin:not([hidden])');
  ok(await A.page.isVisible('#gate'), 'Login-Gate erscheint ohne Session');
  await A.page.screenshot({ path: OUT + 'a1_login.png' });
  await A.page.fill('#gMail', 'steven@example.com'); await A.page.fill('#gPass', 'geheim1234');
  await A.page.click('#gLogin [data-m=signup]');
  await A.page.waitForSelector('#gHH:not([hidden])');
  await A.page.screenshot({ path: OUT + 'a2_household.png' });
  await A.page.fill('#gHName', 'Familie G.');
  await A.page.click('#gHH [data-m=create]');
  await A.page.waitForSelector('#look[open]');
  const code = (await A.page.textContent('#hhCode')).trim();
  ok(/^AB12-CD34-\d+$/.test(code), 'Haushalt angelegt, Code im Dialog: ' + code);
  await A.page.fill('#nameIn', 'Steven'); await wait(700);
  await A.page.screenshot({ path: OUT + 'a3_look.png' });
  await A.page.click('[data-a=lookClose]');
  ok(await A.page.isHidden('#gate'), 'Gate weg nach Haushalt');

  // Schrift-Check
  const ff = await A.page.$eval('#ringVal', (e) => getComputedStyle(e).fontFamily + ' / ' + getComputedStyle(e).fontWeight + ' / ' + getComputedStyle(e).fontVariantNumeric);
  ok(/Manrope/.test(ff) && !/DotGothic/.test(ff), 'Zahlen-Schrift: ' + ff);
  await A.page.screenshot({ path: OUT + 'a4_heute.png', fullPage: false });

  // --- Frau: Konto + Beitritt mit Code in Kleinbuchstaben ---
  await B.page.goto(BASE);
  await B.page.waitForSelector('#gLogin:not([hidden])');
  await B.page.fill('#gMail', 'frau@example.com'); await B.page.fill('#gPass', 'geheim5678');
  await B.page.click('#gLogin [data-m=signup]');
  await B.page.waitForSelector('#gHH:not([hidden])');
  await B.page.fill('#gCode', 'falsch'); await B.page.click('#gHH [data-m=join]'); await wait(200);
  ok((await B.page.textContent('#gMsg')).includes('passt zu keinem'), 'Falscher Code wird abgelehnt');
  await B.page.fill('#gCode', code.toLowerCase()); await B.page.click('#gHH [data-m=join]');
  await B.page.waitForSelector('#gate[hidden]', { state: 'attached' });
  ok(await B.page.isHidden('#gate'), 'Frau ist im Haushalt');
  ok(!!(await B.page.waitForSelector('#look[open]', { timeout: 3000 }).catch(() => null)), 'Nach dem Beitritt fragt die App nach dem Namen (Profil-Dialog offen)');
  await B.page.fill('#nameIn', 'Lisa'); await wait(700); await B.page.click('[data-a=lookClose]');

  // --- Budget: Steven bucht, Frau sieht es live ---
  await A.page.evaluate(() => { location.hash = 'budget'; }); await wait(300);
  await A.page.click('#txCats button >> nth=0').catch(() => {});
  await A.page.fill('#txAmt', '25,50'); await A.page.fill('#txNote', 'Wocheneinkauf');
  await A.page.click('#txForm .btn'); await wait(600);
  await B.page.evaluate(() => { location.hash = 'budget'; }); await wait(600);
  const bl = await B.page.textContent('#txList');
  ok(bl.includes('Wocheneinkauf') && bl.includes('Steven'), 'Frau sieht Stevens Buchung inkl. Name: ' + bl.replace(/\s+/g, ' ').slice(0, 80));
  await B.page.screenshot({ path: OUT + 'b1_budget.png' });
  await B.page.click('#txList [data-a=txRm] >> nth=0'); await wait(300);
  ok((await B.page.textContent('#txList')).includes('Wocheneinkauf') && (await B.page.textContent('#txList')).includes('Wirklich löschen?'), 'Buchung löschen: erst Rückfrage, nicht sofort weg');
  await A.page.evaluate(() => { location.hash = 'plan'; }); await wait(400);
  await A.page.click('[data-a=addIn]'); await wait(200);
  const nIn = await A.page.$$eval('input[data-p=income][data-f=name]', (l) => l.length);
  await A.page.evaluate((i) => { for (const [f, v] of [['name', 'Gehalt'], ['amt', '3.200']]) { const e = document.querySelector(`input[data-p=income][data-i="${i}"][data-f=${f}]`); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }, nIn - 1); await wait(1500);
  const plan = Object.values(DB.hd).find((r) => r.coll === 'plan')?.data;
  ok(plan && plan.income.some((x) => x.amt === 3200), 'Monatsplan: "3.200" wird als 3.200 € gelesen');

  // --- Paar-Challenge: Steven startet, Frau hakt ab, Steven sieht es ---
  await A.page.evaluate(() => { location.hash = 'challenges'; }); await wait(300);
  await A.page.click('#cpCat [data-a=cAdd] >> nth=0'); await wait(600);
  await B.page.evaluate(() => { location.hash = 'challenges'; }); await wait(600);
  ok((await B.page.$$('#cpActive [data-a=cDo]')).length > 0, 'Frau sieht die Paar-Challenge');
  await B.page.click('#cpActive [data-a=cDo] >> nth=0'); await wait(900);
  const ca = await A.page.textContent('#cpActive');
  ok(ca.includes('Lisa') && ca.includes('Heute ✓'), 'Steven sieht Lisas Haken live');
  await A.page.screenshot({ path: OUT + 'a5_paar.png' });

  // --- Vergleich im Widget ---
  const share = async (P, type, on = true) => {
    await P.page.evaluate(() => { location.hash = 'heute'; }); await wait(250);
    await P.page.click(`[data-a=wcfg][data-k=${type}]`); await wait(200);
    if (on) await P.page.check('#wdlg [data-dsh]'); else await P.page.uncheck('#wdlg [data-dsh]');
    await P.page.click('#wdlg [data-a=wsave]'); await wait(700);
  };
  ok(!!(await (async () => { await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(300); await A.page.click('[data-a=wcfg][data-k=water]'); await wait(200); const l = await A.page.textContent('#wdlg'); await A.page.click('#wdlg [data-a=wclose]'); return /Mit .+ vergleichen/.test(l); })()), 'Schalter "Mit … vergleichen" im Wasser-Zahnrad');
  await share(A, 'water'); await share(B, 'water'); await share(B, 'sleep'); await share(A, 'sleep'); await share(A, 'focus');
  await A.page.fill('.card[data-w=note] textarea', 'GeheimNotiz'); await wait(200);
  for (let i = 0; i < 4; i++) { await A.page.click('.card[data-w=water] [data-a=w][data-k="1"]'); await wait(120); }
  for (let i = 0; i < 2; i++) { await B.page.click('.card[data-w=water] [data-a=w][data-k="1"]'); await wait(120); }
  await wait(2500);
  const cmp = async (P, t) => ((await P.page.$(`.card[data-w=${t}] .cmp`)) ? (await P.page.textContent(`.card[data-w=${t}] .cmp`)).replace(/\s+/g, ' ') : '');
  const wA = await cmp(A, 'water'), wB = await cmp(B, 'water');
  ok(/Du.*50 %.*Lisa.*25 %/.test(wA), 'Steven sieht Wasser: Du 50 %, Lisa 25 % (' + wA + ')');
  ok(/Du.*25 %.*Steven.*50 %/.test(wB), 'Lisa sieht Wasser: Du 25 %, Steven 50 % (' + wB + ')');
  ok((await cmp(A, 'focus')).includes('Lisa teilt das noch nicht'), 'Fokus: Lisa teilt nicht → Hinweis');
  await (await A.page.$('.card[data-w=water]')).screenshot({ path: OUT + 'a7_vergleich_wasser.png' });
  await (await A.page.$('.card[data-w=sleep]')).screenshot({ path: OUT + 'a8_vergleich_schlaf.png' });
  await A.page.click('[aria-label="Vorheriger Tag"]'); await wait(500);
  ok((await cmp(A, 'sleep')).includes('noch nichts eingetragen'), 'Gestern: Lisa teilt Schlaf, ohne Eintrag → 0 % noch nichts eingetragen');
  await A.page.evaluate(() => { location.hash = 'heute'; }); await A.page.click('[aria-label="Nächster Tag"]'); await wait(400);
  const sw0 = stats.statWrites;
  await A.page.type('.card[data-w=note] textarea', ' und noch mehr Text', { delay: 40 }); await A.page.evaluate(() => document.activeElement.blur()); await wait(1800);
  ok(stats.statWrites === sw0, 'Notiz tippen schreibt keinen Vergleichswert (' + (stats.statWrites - sw0) + ' Writes)');
  const statDocs = () => Object.values(DB.hd).filter((r) => r.coll === 'stat');
  ok(statDocs().length >= 2 && !statDocs().some((r) => JSON.stringify(r.data).includes('GeheimNotiz')), 'Stat-Docs enthalten keine Notiz-Texte (' + statDocs().length + ' Docs)');
  await share(B, 'water', false); await wait(2500);
  const lisaUid = DB.sess.frau;
  ok(!statDocs().some((r) => r.data.uid === lisaUid && r.data.w && r.data.w.water), 'Lisa ausgeschaltet: Wasser aus allen ihren Stat-Docs entfernt');
  ok((await cmp(A, 'water')).includes('Lisa teilt das noch nicht'), 'Steven sieht danach "Lisa teilt das noch nicht"');

  // --- Sport-Reiter: Setup und Sicherheitshinweis ---
  await A.page.evaluate(() => { location.hash = 'sport'; }); await wait(400);
  ok(await A.page.isVisible('#v-sport.on #spSetup'), 'Sport: Setup erscheint beim ersten Öffnen');
  for (const sel of ['[data-a=spG][data-k=ruecken]', '[data-a=spG][data-k=kraft]', '[data-a=spL][data-k=etwas]', '[data-a=spD][data-k="3"]', '[data-a=spM][data-k="30"]', '[data-a=spB][data-k=bandscheibe]']) { await A.page.click('#spSetup ' + sel); await wait(80); }
  await A.page.click('#spSave'); await wait(500);
  ok(await A.page.isVisible('#spAck') && !(await A.page.$('[data-a=spStart]')), 'Sicherheitshinweis vor dem Training, Start noch nicht möglich');
  await A.page.click('[data-a=spAckOk]'); await wait(500);
  const nxt = (await A.page.textContent('#spNext')).replace(/\s+/g, ' ');
  ok(/Woche 1 von 8/.test(nxt) && !!(await A.page.$('[data-a=spStart]')), 'Nächste Einheit: Woche 1 von 8, Start möglich (' + nxt.slice(0, 60) + ')');
  ok(!/Crunch|Sit-up|Superman|Burpee/.test(nxt), 'Bandscheibe: keine Crunches, Sit-ups, Superman, Burpees im Plan');
  await wait(700);
  const SS = DB.ud[DB.sess.steven + '/settings'].data, mv = SS.widgets.find((w) => w.type === 'move');
  ok(SS.sport && SS.sport.goals.join() === 'ruecken,kraft' && SS.sport.ack && mv.cfg.perWeek === 3 && mv.cfg.units.some((u) => u.k === 'home'), 'Setup gespeichert, Training-Widget: 3 pro Woche, Einheit Hometrainer');
  ok((await A.page.textContent('#spWeek')).includes('von 3'), 'Wochenkarte zeigt Ziel 3 pro Woche');
  await A.page.click('[data-a=spEdit]'); await wait(300);
  await A.page.click('#spSetup [data-a=spB][data-k=hws]'); await A.page.click('#spSave'); await wait(500);
  ok(await A.page.isVisible('#spAck'), 'Rücken-Angaben geändert: Hinweis muss neu bestätigt werden');
  await A.page.click('[data-a=spAckOk]'); await wait(300);

  // --- Sport-Player: Einheit durchspielen (vorgespulte Uhr, ohne Sprachausgabe) ---
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  await A.page.click('.card[data-w=move] [data-a=unit][data-k=kraft]'); await wait(100);
  await A.page.fill('.card[data-w=move] input[data-in=min]', '10'); await wait(100);
  await A.page.evaluate(() => { const r = document.querySelector('.card[data-w=move] input[data-in=gym]'); r.value = 100; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
  await wait(700);
  await A.page.evaluate(() => { location.hash = 'sport'; window.__t = Date.now(); window.__sportNow = () => window.__t; Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); }); await wait(300);
  await A.page.click('[data-a=spStart]'); await wait(300);
  ok(await A.page.isVisible('#sportDlg[open] .fig') && (await A.page.textContent('#spPlayer')).includes('Aufwärmen'), 'Player startet mit Strichfigur und Aufwärmen');
  await A.page.screenshot({ path: OUT + 'a9_player.png' });
  await A.page.click('#spPlayer [data-a=spSkip]'); await wait(200); await A.page.click('#spPlayer [data-a=spBack]'); await wait(200);
  ok((await A.page.textContent('#spPlayer')).includes('1 von '), 'Zurück aus der Pause führt zur vorherigen Übung');
  await A.page.click('#spPlayer [data-a=spQuit]'); await wait(200);
  ok(await A.page.evaluate(() => document.querySelector('#sportDlg').open) && (await A.page.textContent('#spPlayer')).includes('Wirklich beenden?'), 'Training beenden: erst Rückfrage');
  await A.page.keyboard.press('Escape'); await wait(200);
  ok(await A.page.evaluate(() => document.querySelector('#sportDlg').open), 'Escape schließt den Player nicht versehentlich');
  await A.page.click('#spPlayer [data-a=spPause]'); await A.page.evaluate(() => { window.__t += 20 * 60000; }); await A.page.click('#spPlayer [data-a=spSkip]'); await wait(300);
  const left = await A.page.evaluate(() => +document.querySelector('.pl-ring b')?.textContent || 0);
  ok(left <= 60, 'Überspringen in der Pause: Countdown bleibt im Rahmen (' + left + ')');
  await A.page.click('#spPlayer [data-a=spPause]'); await wait(200);
  let chk = 0;
  for (let i = 0; i < 400 && !(await A.page.$('#spSum')); i++) {
    if (await A.page.$('#spPlayer [data-a=spDone]')) {
      if (!chk) { chk = 1;
        await A.page.evaluate(() => { document.querySelector('#spPlayer [data-a=spDone]').dataset.mark = '1'; }); await wait(600);
        ok(await A.page.evaluate(() => !!document.querySelector('#spPlayer [data-a=spDone][data-mark="1"]')), 'Wiederholungsübung: Fertig-Knopf bleibt stabil (kein Dauer-Neuzeichnen)');
        await A.page.click('#spPlayer [data-a=spDone]'); await wait(260);
        ok((await A.page.textContent('#spPlayer')).includes('Pause'), 'Nach "Fertig" kommt die Pause mit Vorschau');
        continue; }
      await A.page.click('#spPlayer [data-a=spDone]'); }
    else await A.page.evaluate(() => { window.__t += 61000; });
    await wait(260);
  }
  ok(!!(await A.page.$('#spSum')), 'Einheit bis zur Zusammenfassung durchgespielt');
  await A.page.click('[data-a=spRate][data-k=schwer]'); await wait(900);
  const tk = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const dd = DB.ud[DB.sess.steven + '/d' + tk]?.data || {}, sp2 = DB.ud[DB.sess.steven + '/settings'].data.sport;
  ok(dd.gym === true && dd.unit === 'kraft' && +dd.min > 10 && +dd.min < 10 + 90 && dd.sport?.done && dd.sport.rating === 'schwer', 'Training abgehakt, Einheit bleibt, Minuten addiert (' + dd.unit + ', ' + dd.min + ' Min)');
  ok(sp2.done === 1 && Math.abs(sp2.adj - 0.9) < 1e-9, 'Plan rückt vor (done=1), zu schwer → leichter (adj ' + sp2.adj + ')');
  ok(!(await A.page.$('#sportDlg[open]')) && (await A.page.textContent('#v-sport')).includes('Min'), 'Player zu, Verlauf zeigt die Einheit');

  // --- Privatsphäre: Tagesdaten getrennt ---
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  const udA = Object.values(DB.ud).filter((r) => r.user_id === DB.sess.steven).map((r) => r.id);
  const udB = Object.values(DB.ud).filter((r) => r.user_id === DB.sess.frau).map((r) => r.id);
  ok(udA.includes('settings') && udB.includes('settings'), 'Beide haben eigene private Settings (A: ' + udA + ' | B: ' + udB + ')');
  ok(DB.ud[DB.sess.steven + '/settings'].data.name === 'Steven' && DB.ud[DB.sess.frau + '/settings'].data.name === 'Lisa', 'Namen privat getrennt gespeichert');
  ok(stats.denied === 0, 'Keine einzige Anfrage lief gegen RLS (denied=' + stats.denied + ', queries=' + stats.queries + ')');

  // --- Erinnerungen: Uhrzeit pro Widget, Freischalten pro Gerät ---
  await A.page.click('[data-a=wcfg][data-k=water]'); await wait(200);
  ok(await A.page.isVisible('#wdlg [data-dr]'), 'Wasser-Widget hat ein Feld "Erinnerung um"');
  const lock = await A.page.evaluate(() => { const y0 = scrollY; window.scrollBy(0, 400); const moved = scrollY !== y0; return { ov: getComputedStyle(document.documentElement).overflow, moved }; });
  ok(lock.ov === 'hidden' && !lock.moved, 'Dialog offen: Hintergrund scrollt nicht mit (' + JSON.stringify(lock) + ')');
  await A.page.fill('#wdlg [data-dr]', '20:00'); await A.page.click('#wdlg [data-a=wsave]'); await wait(800);
  const wa = (DB.ud[DB.sess.steven + '/settings'].data.widgets || []).find((w) => w.id === 'water');
  ok(wa && wa.remind === '20:00', 'Erinnerung 20:00 am Wasser-Widget gespeichert (' + (wa && wa.remind) + ')');
  await A.page.click('[data-a=wcfg][data-k=water]'); await wait(200);
  await A.page.fill('#wdlg [data-dr]', ''); await A.page.click('#wdlg [data-a=wsave]'); await wait(800);
  const wb = DB.ud[DB.sess.steven + '/settings'].data.widgets.find((w) => w.id === 'water');
  ok(!('remind' in wb), 'Leeres Feld entfernt die Erinnerung');
  await A.page.click('[data-a=wcfg][data-k=note]'); await wait(200);
  ok((await A.page.$('#wdlg [data-dr]')) === null, 'Notiz-Widget hat keine Erinnerung');
  await A.page.click('#wdlg [data-a=wclose]');
  // Headless-Chromium kennt nur 'denied'; echter Startzustand auf dem Handy ist 'default'
  await A.page.evaluate(() => Object.defineProperty(Notification, 'permission', { get: () => 'default', configurable: true }));
  await A.page.click('[data-a=look]'); await wait(200);
  ok((await A.page.textContent('#pushBox')).includes('Auf diesem Gerät erlauben'), 'Look-Dialog zeigt "Auf diesem Gerät erlauben"');
  // Gerät hat noch ein Push-Abo vom vorherigen Konto (z.B. Offline-Logout): muss vor dem neuen Abo weg
  await A.page.evaluate(() => {
    window.__unsub = 0;
    const old = { endpoint: 'https://fcm.googleapis.com/fcm/send/alt', unsubscribe: async () => { window.__unsub++; return true; } };
    const neu = { toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/neu', keys: { p256dh: 'p', auth: 'a' } }) };
    let cur = old;
    Notification.requestPermission = async () => 'granted';
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve({ pushManager: {
      getSubscription: async () => cur, subscribe: async () => (cur = neu) } }), getRegistration: async () => undefined } });
  });
  await A.page.click('#pushOn'); await wait(500);
  ok(await A.page.evaluate(() => window.__unsub) === 1, 'Altes Push-Abo eines anderen Kontos wird vorher abgemeldet');
  ok(DB.ps['https://fcm.googleapis.com/fcm/send/neu']?.user_id === DB.sess.steven, 'Neues Gerät in jp_push_subs gespeichert');
  await A.page.evaluate(() => Object.defineProperty(Notification, 'permission', { get: () => 'granted', configurable: true }));
  await A.page.click('[data-a=lookClose]'); await A.page.click('[data-a=look]'); await wait(200);
  ok((await A.page.textContent('#pushBox')).includes('Aktiv auf diesem Gerät'), 'Danach: "Aktiv auf diesem Gerät"');
  await A.page.click('[data-a=lookClose]');
  await B.page.click('[data-a=look]'); await wait(200);
  ok((await B.page.textContent('#pushBox')).includes('blockiert'), 'Blockierte Benachrichtigungen: Hinweis statt Button');
  await B.page.click('[data-a=lookClose]');

  // --- Tipp auf Push-Nachricht: springt zum Widget (offene App und Kaltstart) ---
  await A.page.evaluate(() => { location.hash = 'budget'; }); await wait(300);
  await A.page.evaluate(() => { location.hash = 'w=supps'; }); await wait(800);
  ok(await A.page.evaluate(() => location.hash === '#heute' && !!document.querySelector('.card.flash[data-w="supps"]')), 'Push-Tipp bei offener App: Heute, Supplements hervorgehoben');
  await A.page.goto(BASE + '#w=supps'); await wait(1500);
  ok(await A.page.evaluate(() => { const r = document.querySelector('.card[data-w="supps"]')?.getBoundingClientRect(); return location.hash === '#heute' && r && r.top < innerHeight && r.bottom > 0; }), 'Push-Tipp beim Kaltstart: Supplements im Bild');

  // --- Firmen-Modus: Vertrieb & Beratung ---
  const sA = DB.sess.steven, dA = () => Object.values(DB.ud).filter((r) => r.user_id === sA && /^d\d/.test(r.id)).map((r) => r.data);
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  await A.page.click('[data-a=look]'); await wait(200);
  await A.page.check('#firmOn'); await wait(600);
  await A.page.click('[data-a=lookClose]'); await wait(300);
  ok(await A.page.isVisible('#modeSw'), 'Firmen-Modus an: Umschalter Privat/Firma sichtbar');
  const wIds = () => A.page.$$eval('#tgrid .card[data-w]', (l) => l.map((e) => e.dataset.w));
  const idsF = await wIds();
  ok(['calls', 'appts', 'deals', 'refs'].every((x) => idsF.includes(x)) && !idsF.includes('water'), 'Firma: 4 Vertriebs-Widgets, kein Wasser (' + idsF + ')');
  await A.page.click('.card[data-w=calls] [data-a=cnt][data-d="1"]'); await A.page.click('#modeSw [data-k=p]'); await wait(200);
  const idsP = await wIds();
  ok(idsP.includes('water') && !idsP.includes('calls'), 'Privat: keine Vertriebs-Widgets (' + idsP + ')');
  await A.page.click('#modeSw [data-k=f]'); await wait(900);
  ok((await A.page.textContent('.card[data-w=calls] .big')).trim().startsWith('1'), 'Anrufe +1, sofort umgeschaltet: Wert 1 bleibt');
  ok(dA().some((d) => d.c?.calls === 1), 'Anruf im Tagesdoc gespeichert');
  // Review-Fix: zweiter Tipp auf Speichern, während das Betragsfeld noch den Fokus hat, bucht nicht doppelt
  await A.page.click('[data-a=dPlus][data-k=deals]'); await wait(150);
  await A.page.fill('#dealAmt', '70');
  await A.page.evaluate(() => { document.getElementById('dealAmt').focus(); const b = document.querySelector('[data-a=dSave]'); b.click(); b.click(); });
  await A.page.evaluate(() => document.activeElement.blur()); await wait(900);
  ok(dA().some((d) => d.c?.deals === 1 && d.deals?.length === 1) && !dA().some((d) => 'null' in (d.c || {})), 'Speichern doppelt getippt: nur ein Abschluss (' + JSON.stringify(dA().map((d) => [d.c, d.deals?.length])) + ')');
  await A.page.click('.card[data-w=deals] [data-a=dMinus]'); await wait(100); await A.page.click('.card[data-w=deals] [data-a=dMinus]'); await wait(900);
  ok(dA().some((d) => d.c?.deals === 0 && d.deals?.length === 0), 'Minus mit Rückfrage entfernt den Abschluss wieder');
  await A.page.click('.card[data-w=deals] [data-a=dMinus]'); await wait(150);
  ok(!(await A.page.textContent('.card[data-w=deals]')).includes('löschen?'), 'Minus bei 0 fragt nicht nach Löschen');
  // Score/Jahr zählen nur den aktiven Modus: Firmen-Eintrag an einem leeren Tag ist privat kein getrackter Tag
  const tracked = async () => +(await A.page.$eval('#yStats', (e) => e.querySelectorAll('b')[1].textContent));
  await A.page.click('#modeSw [data-k=p]'); await A.page.evaluate(() => { location.hash = 'jahr'; }); await wait(300);
  const tr0 = await tracked();
  await A.page.click('#modeSw [data-k=f]'); await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  for (let i = 0; i < 10; i++) await A.page.click('[data-a=prev]');
  await A.page.click('.card[data-w=calls] [data-a=cnt][data-d="1"]'); await A.page.click('[data-a=today]'); await wait(700);
  await A.page.click('#modeSw [data-k=p]'); await A.page.evaluate(() => { location.hash = 'jahr'; }); await wait(300);
  ok(await tracked() === tr0, 'Privat: Firmen-Eintrag zählt nicht als getrackter Tag (' + tr0 + ')');
  await A.page.click('#modeSw [data-k=f]'); await wait(200);
  ok(await tracked() >= 1, 'Firma: Jahr zeigt den Firmen-Tag');
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  await A.page.click('[data-a=dPlus][data-k=deals]'); await wait(150);
  await A.page.fill('#dealAmt', '500'); await A.page.click('[data-a=dSp][data-k=av]'); await A.page.click('[data-a=dSave]'); await wait(900);
  ok(dA().some((d) => d.c?.deals === 1 && d.deals?.[0]?.a === 500 && d.deals[0].s === 'av'), 'Abschluss mit 500 € Altersvorsorge gespeichert');
  ok(await A.page.isHidden('nav a[data-v=budget]') && await A.page.isVisible('nav a[data-v=prov]'), 'Navigation: Provision statt Budget');
  await A.page.evaluate(() => { location.hash = 'prov'; }); await wait(300);
  ok((await A.page.textContent('#prHero')).includes('500') && (await A.page.textContent('#prSp')).includes('Altersvorsorge'), 'Provision zeigt 500 € in Altersvorsorge');
  await A.page.screenshot({ path: OUT + 'f1_provision.png' });
  await A.page.click('[data-a=pdRm]'); await wait(100);
  ok((await A.page.textContent('#prList')).includes('Wirklich löschen?'), 'Provision löschen: erst Rückfrage');
  await A.page.click('[data-a=pdRm]'); await wait(900);
  ok(dA().some((d) => d.c?.deals === 0 && d.deals?.length === 0), 'Gelöscht: Abschluss-Zähler wieder 0');
  // Firma anlegen, Kollege tritt bei
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(200);
  await A.page.click('[data-a=look]'); await wait(200);
  await A.page.fill('#tName', 'Vertrieb Süd'); await A.page.click('#tCreate'); await wait(600);
  const fId = DB.tm[sA], fCode = fId && DB.hh[fId].join_code;
  ok(!!fId && DB.mem[sA] && DB.mem[sA] !== fId, 'Firma angelegt, Haushalt bleibt (' + fCode + ')');
  await A.page.click('[data-a=lookClose]');
  C = await mkPage(browser, 'kollege');
  await C.page.goto(BASE); await C.page.waitForSelector('#gLogin:not([hidden])');
  await C.page.fill('#gMail', 'tom@example.com'); await C.page.fill('#gPass', 'geheim1234');
  await C.page.click('#gLogin [data-m=signup]'); await C.page.waitForSelector('#gHH:not([hidden])');
  await C.page.fill('#gHName', 'WG'); await C.page.click('#gHH [data-m=create]'); await C.page.waitForSelector('#look[open]');
  await C.page.fill('#nameIn', 'Tom'); await wait(600);
  await C.page.check('#firmOn'); await wait(300);
  await C.page.fill('#tCode', fCode.toLowerCase()); await C.page.click('#tJoin'); await wait(700);
  ok(DB.tm[DB.sess.kollege] === fId, 'Kollege ist per Code (Kleinbuchstaben) in der Firma');
  await C.page.click('[data-a=lookClose]'); await wait(300);
  for (let i = 0; i < 3; i++) { await C.page.click('.card[data-w=calls] [data-a=cnt][data-d="1"]'); await wait(80); }
  await wait(2500);
  const rk = (await A.page.$$eval('.rank .rk', (l) => l.map((e) => e.querySelector('span').textContent + ' ' + e.querySelectorAll('b')[1].textContent))).join(' | ');
  ok(/Tom 3/.test(rk) && /Du 1/.test(rk) && rk.indexOf('Tom') < rk.indexOf('Du'), 'Rangliste Anrufe: Tom 3 vor Du 1 (' + rk + ')');
  const fDocs = Object.values(DB.hd).filter((r) => r.household_id === fId), fj = JSON.stringify(fDocs);
  ok(fDocs.length >= 2 && !fj.includes('500') && !fj.includes('"a":') && !fj.includes('Altersvorsorge'), 'Firmen-Docs ohne Beträge oder Sparten (' + fDocs.length + ' Docs)');
  const hStat = Object.values(DB.hd).filter((r) => r.household_id === DB.mem[sA] && r.coll === 'stat');
  ok(!hStat.some((r) => ['calls', 'appts', 'deals', 'refs'].some((k) => r.data.w?.[k])), 'Haushalts-Vergleich enthält keine Firmenzahlen');
  await C.page.click('[data-a=tgK][data-k=appts]'); await wait(200);
  await C.page.fill('#tGoal', '20'); await C.page.press('#tGoal', 'Tab'); await wait(1500);
  ok(/\/ 20 Termine/.test((await A.page.textContent('#tgrid')).replace(/\s+/g, ' ')), 'Team-Wochenziel vom Kollegen (20 Termine) bei Steven live');
  { const g = DB.hd[[fId, 'goal', 'week'].join('/')]; g.data = { kpi: 'appts', target: '"><b id="evil">x</b>' }; rt(C.page, { table: 'jp_hh_docs', new: g }); await wait(1200);
    ok(!(await A.page.$('#evil')), 'Wochenziel aus fremder Hand wird nicht als HTML eingefügt');
    g.data = { kpi: 'appts', target: 20 }; rt(C.page, { table: 'jp_hh_docs', new: g }); await wait(1000); }
  { const q = JSON.parse(DB.lastStatQuery || '[]'), lo = q.find((f) => f[1] === 'gte')?.[2], hi = q.find((f) => f[1] === 'lte')?.[2];
    ok(lo && hi && (Date.parse(hi) - Date.parse(lo)) / 864e5 === 6, 'Team-Stats: nur die laufende Woche abgefragt (' + lo + ' bis ' + hi + ')'); }
  await A.page.screenshot({ path: OUT + 'f2_team.png' });
  await B.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  ok(!(await B.page.$('.card[data-w=calls]')) && await B.page.isHidden('#modeSw'), 'Lisa sieht nichts vom Firmen-Modus');
  await A.page.click('#modeSw [data-k=p]'); await wait(200);

  // --- Branche Handwerk & Einzelunternehmer mit Angebotsrechner ---
  const callsBefore = (await (async () => { await A.page.click('#modeSw [data-k=f]'); await wait(300); return A.page.textContent('.card[data-w=calls] .big'); })()).trim();
  await A.page.click('[data-a=look]'); await wait(200);
  await A.page.click('[data-a=branch][data-k=craft]'); await wait(500);
  await A.page.click('[data-a=lookClose]'); await wait(300);
  const idsC = await wIds();
  ok(['hours', 'offers', 'revenue', 'ffocus', 'office'].every((x) => idsC.includes(x)) && !idsC.includes('calls'), 'Handwerk: Stunden, Nachfassen, Umsatz, Fokus, Büro, keine Anrufe (' + idsC + ')');
  ok(await A.page.isVisible('nav a[data-v=angebote]') && await A.page.isHidden('nav a[data-v=prov]') && await A.page.isHidden('nav a[data-v=budget]'), 'Navigation: Angebote statt Provision');
  await A.page.fill('.card[data-w=ffocus] [data-in=ffocus][data-k="0"]', 'Baustelle A'); await A.page.press('.card[data-w=ffocus] [data-in=ffocus][data-k="0"]', 'Tab'); await wait(700);
  await A.page.click('#modeSw [data-k=p]'); await wait(300);
  ok(!(await A.page.$eval('.card[data-w=focus]', (e) => [...e.querySelectorAll('input')].map((i) => i.value).join('|'))).includes('Baustelle'), 'Firmen-Fokus erscheint nicht im privaten Fokus');
  ok(dA().some((d) => d.ffocus?.[0]?.t === 'Baustelle A'), 'Firmen-Fokus im eigenen Feld gespeichert');
  await A.page.click('#modeSw [data-k=f]'); await wait(300);
  await A.page.click('.card[data-w=hours] [data-a=hrs][data-d="1"]'); await wait(800);
  ok(dA().some((d) => d.c?.hours === 1), 'Stunden +1 gespeichert');
  await A.page.evaluate(() => { location.hash = 'angebote'; }); await wait(400);
  await A.page.fill('[data-biz=name]', 'Elektro Steven'); await A.page.press('[data-biz=name]', 'Tab');
  await A.page.click('[data-a=katAdd]'); await wait(200);
  await A.page.fill('[data-kat="0"][data-f=t]', 'Steckdose setzen'); await A.page.fill('[data-kat="0"][data-f=price]', '45'); await A.page.press('[data-kat="0"][data-f=price]', 'Tab'); await wait(800);
  ok(DB.ud[sA + '/katalog']?.data.items?.[0]?.price === 45 && DB.ud[sA + '/settings'].data.firm.biz.name === 'Elektro Steven', 'Katalog-Position und Briefkopf gespeichert');
  await A.page.click('#agBody [data-a=ofNew]'); await wait(500);
  ok(/^#angebote\/\w+/.test(await A.page.evaluate(() => location.hash)), 'Neues Angebot: Editor geöffnet');
  await A.page.fill('[data-of="customer.name"]', 'Familie Müller');
  await A.page.focus('[data-of="customer.name"]'); await A.page.type('[data-of="customer.name"]', ' GbR');
  rt(B.page, { table: 'jp_user_docs', new: {} }); await wait(700);
  ok(await A.page.evaluate(() => document.activeElement?.dataset?.of === 'customer.name' && document.activeElement.value === 'Familie Müller GbR'), 'Tippen im Editor: Fokus und Wert bleiben bei Realtime-Event');
  await A.page.press('[data-of="customer.name"]', 'Tab'); await wait(200);
  // Review-Fix: leere Katalogzeile davor, Picker muss trotzdem die richtige Leistung einfügen
  DB.ud[sA + '/katalog'].data.items.unshift({ id: 'leer', t: '', unit: 'Stk', price: 0, kind: 'other' });
  rt(B.page, { table: 'jp_user_docs', new: {} }); await wait(800);
  await A.page.click('[data-a=ofKat]'); await wait(150); await A.page.click('[data-a=ofPick]:has-text("Steckdose")'); await wait(250);
  ok((await A.page.inputValue('[data-oi="0"][data-f=t]')) === 'Steckdose setzen', 'Katalog-Picker fügt trotz leerer Zeile die richtige Leistung ein');
  await A.page.fill('[data-oi="0"][data-f=qty]', '3'); await A.page.press('[data-oi="0"][data-f=qty]', 'Tab'); await wait(150);
  await A.page.click('[data-a=ofAdd][data-k=labor]'); await wait(250);
  await A.page.fill('[data-oi="1"][data-f=qty]', '2'); await A.page.press('[data-oi="1"][data-f=qty]', 'Tab'); await wait(300);
  ok((await A.page.textContent('#ofSum')).includes('291,55'), 'Live-Summe 291,55 € brutto (' + (await A.page.textContent('#ofSum')).replace(/\s+/g, ' ') + ')');
  await wait(900);
  const ofs = () => Object.values(DB.ud).filter((r) => r.user_id === sA && /^o/.test(r.id)).map((r) => r.data);
  const o0 = () => ofs().find((o) => o.customer?.name === 'Familie Müller GbR');
  ok(o0()?.items?.length === 2 && o0().items[1].price === 55, 'Angebot mit 2 Positionen gespeichert (Lohn mit Stundensatz 55 €)');
  // Review-Fix: tippen und sofort zur Liste, die Eingabe muss trotzdem gespeichert werden, kein Geister-Angebot
  await A.page.fill('[data-of="customer.city"]', 'Musterstadt'); await A.page.click('a.chip[href="#angebote"]'); await wait(900);
  ok(o0()?.customer?.city === 'Musterstadt' && !Object.keys(DB.ud).some((k) => k.endsWith('/onull') || k.endsWith('/oundefined')), 'Tippen und sofort zur Liste: gespeichert, kein leeres Angebot');
  await A.page.evaluate((id) => { location.hash = 'angebote/' + id; }, o0().id); await wait(400);
  await A.page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await A.page.click('[data-a=ofPdf]'); await wait(250);
  const pv = await A.page.textContent('#print');
  ok(await A.page.evaluate(() => window.__printed) === 1 && pv.includes('Elektro Steven') && /A-\d{4}-001/.test(pv) && pv.includes('291,55') && pv.includes('Steckdose setzen') && pv.includes('Familie Müller GbR'), 'PDF-Ansicht: Briefkopf, Kunde, Nummer, Positionen, Summe');
  await A.page.emulateMedia({ media: 'print' }); await A.page.screenshot({ path: OUT + 'h2_pdf.png', fullPage: true });
  ok(await A.page.isHidden('nav') && await A.page.isVisible('#print'), 'Druckansicht zeigt nur das Angebot'); await A.page.emulateMedia({ media: 'screen' });
  await A.page.selectOption('[data-of=tax]', '0'); await wait(300); await A.page.click('[data-a=ofPdf]'); await wait(250);
  const pv2 = await A.page.textContent('#print');
  ok(pv2.includes('Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.') && !pv2.includes('MwSt'), '§ 19: Pflichthinweis, keine MwSt-Zeile');
  await A.page.selectOption('[data-of=tax]', '19'); await wait(300);
  await A.page.screenshot({ path: OUT + 'h1_editor.png' });
  await A.page.click('[data-a=ofSt][data-k=sent]'); await wait(900);
  ok(o0().status === 'sent' && !!o0().sent && o0().follow > o0().sent, 'Verschickt setzt Nachfass-Datum (' + o0().follow + ')');
  const oid = o0().id, tk2 = o0().sent;
  await A.page.fill('[data-of=follow]', tk2); await A.page.press('[data-of=follow]', 'Tab'); await wait(800);
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(400);
  ok((await A.page.textContent('.card[data-w=offers]')).includes('Familie Müller'), 'Nachfassen-Widget zeigt das fällige Angebot');
  await A.page.click('.card[data-w=offers] [data-a=ofFollow]'); await wait(800);
  ok(!(await A.page.textContent('.card[data-w=offers]')).includes('Familie Müller') && o0().follow > tk2, 'Nachgefasst: heute nicht mehr fällig');
  await A.page.evaluate((id) => { location.hash = 'angebote/' + id; }, oid); await wait(400);
  await A.page.click('[data-a=ofSt][data-k=won]'); await wait(300);
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(400);
  ok((await A.page.textContent('.card[data-w=revenue]')).includes('245'), 'Angenommen: Umsatz 245 € im Widget');
  await wait(1800);
  const myStat = () => Object.values(DB.hd).find((r) => r.household_id === fId && r.coll === 'stat' && r.data.uid === sA && r.data.date === tk2);
  ok(myStat()?.data.w.orders?.n === 1 && myStat()?.data.w.offers?.n === 1, 'Team-Doc: 1 verschicktes Angebot, 1 Auftrag (' + JSON.stringify(myStat()?.data.w) + ')');
  const fj2 = JSON.stringify(Object.values(DB.hd).filter((r) => r.household_id === fId));
  ok(!fj2.includes('Müller') && !fj2.includes('245') && !fj2.includes('Steckdose') && !fj2.includes('291'), 'Team-Docs ohne Kundendaten und Beträge');
  await A.page.evaluate((id) => { location.hash = 'angebote/' + id; }, oid); await wait(400);
  await A.page.click('[data-a=ofSt][data-k=draft]'); await wait(1800);
  ok(myStat()?.data.w.orders?.n === 0 && myStat()?.data.w.offers?.n === 0, 'Zurück auf Entwurf: Team-Zahlen sinken auf 0');
  // Review-Fix: gelöschtes Angebot senkt die Team-Zahlen des Tages
  await A.page.click('[data-a=ofSt][data-k=won]'); await wait(1800);
  ok(myStat()?.data.w.orders?.n === 1, 'Wieder angenommen: Team zählt 1 Auftrag');
  await A.page.click('[data-a=ofDel]'); await wait(100); await A.page.click('[data-a=ofDel]'); await wait(1800);
  ok(myStat()?.data.w.orders?.n === 0 && myStat()?.data.w.offers?.n === 0 && !o0(), 'Angebot gelöscht: Team-Zahlen sinken auf 0');
  await A.page.evaluate(() => { location.hash = 'angebote'; }); await wait(300);
  await A.page.click('#agBody [data-a=ofNew]'); await wait(500);
  ok(/A-\d{4}-002/.test(await A.page.textContent('#v-angebote')), 'Zweites Angebot bekommt die Nummer -002');
  await A.page.click('[data-a=look]'); await wait(200);
  await A.page.click('[data-a=branch][data-k=sales]'); await wait(400);
  await A.page.click('[data-a=lookClose]'); await wait(300);
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(400);
  ok(/#prov|#heute/.test(await A.page.evaluate(() => location.hash)) && await A.page.isVisible('nav a[data-v=prov]') && await A.page.isHidden('nav a[data-v=angebote]'), 'Vertrieb: Navigation zeigt wieder Provision');
  const idsS = await wIds();
  const cb2 = (await A.page.textContent('.card[data-w=calls] .big')).trim();
  ok(['calls', 'appts', 'deals', 'refs'].every((x) => idsS.includes(x)) && !idsS.includes('hours') && !idsS.includes('office') && cb2 === callsBefore, 'Zurück auf Vertrieb: Widgets und Werte wie vorher (' + idsS + ' | ' + cb2 + ' vs ' + callsBefore + ')');
  await A.page.click('#modeSw [data-k=p]'); await wait(200);

  // --- Kalender: privat, Haushalt, Firma, Wiederholung, Sichtbarkeit wechseln, Löschen, Sprung zum Tag ---
  const TK = await A.page.evaluate(() => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); });
  const TK7 = await A.page.evaluate((k) => { const [y, m, d] = k.split('-').map(Number), x = new Date(y, m - 1, d + 7), p = (n) => String(n).padStart(2, '0'); return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()); }, TK);
  await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  ok(!!(await A.page.$('.card[data-w=cal]')), 'Kalender-Widget ist da');
  const calNew = async (P, title, start, vis, rep) => {
    await P.page.click('.card[data-w=cal] [data-a=calNew]'); await wait(200);
    await P.page.fill('#cTitle', title); await P.page.fill('#cDate', TK);
    if (start) await P.page.fill('#cStart', start); else await P.page.check('#cAll');
    if (rep) await P.page.selectOption('#cRep', rep);
    if (vis) await P.page.click(`#calDlg [data-a=calVis][data-k=${vis}]`);
    await P.page.click('#calDlg [data-a=calSave]'); await wait(900);
  };
  const calTxt = async (P) => ((await P.page.$('.card[data-w=cal]')) ? await P.page.textContent('.card[data-w=cal]') : '');
  await calNew(A, 'Zahnarzt', '10:00');
  ok(Object.entries(DB.ud).some(([k, r]) => k.startsWith(sA + '/e') && r.data.title === 'Zahnarzt'), 'Privater Termin gespeichert (jp_user_docs e*)');
  ok((await calTxt(A)).includes('Zahnarzt'), 'Widget zeigt den privaten Termin');
  await B.page.evaluate(() => { location.hash = 'heute'; }); await wait(300);
  ok(!!(await B.page.$('.card[data-w=cal]')) && !(await calTxt(B)).includes('Zahnarzt'), 'Lisa sieht den privaten Termin nicht');
  await calNew(A, 'Elternabend', '19:00', 'hh');
  ok(Object.values(DB.hd).some((r) => r.coll === 'cal' && r.household_id === DB.mem[sA] && r.data.title === 'Elternabend'), 'Gemeinsamer Termin im Haushalt gespeichert');
  await wait(600);
  ok((await calTxt(B)).includes('Elternabend'), 'Lisa sieht den gemeinsamen Termin live');
  await calNew(A, 'Teammeeting', '08:30', 'firm');
  await C.page.click('#modeSw [data-k=p]'); await wait(300); await C.page.evaluate(() => { location.hash = 'heute'; }); await wait(600);
  ok((await calTxt(C)).includes('Teammeeting') && !(await calTxt(C)).includes('Elternabend'), 'Kollege sieht den Firmen-Termin, nicht den Haushalts-Termin');
  ok(!(await calTxt(B)).includes('Teammeeting'), 'Lisa sieht den Firmen-Termin nicht');
  ok((await A.page.$$('.card[data-w=cal] .cday.ev')).length >= 1, 'Monatsübersicht zeigt einen Punkt');
  await calNew(A, 'Laufen', '07:00', null, 'weekly');
  ok(((await calTxt(A)).match(/Laufen/g) || []).length >= 2, 'Wöchentlicher Termin auch nächste Woche in "Nächste Termine"');
  await A.page.click('.card[data-w=cal] [data-a=calE]:has-text("Zahnarzt")'); await wait(200);
  await A.page.click('#calDlg [data-a=calVis][data-k=hh]'); await A.page.click('#calDlg [data-a=calSave]'); await wait(1200);
  ok(!Object.entries(DB.ud).some(([k, r]) => k.startsWith(sA + '/e') && r.data.title === 'Zahnarzt') && Object.values(DB.hd).some((r) => r.coll === 'cal' && r.data.title === 'Zahnarzt') && (await calTxt(B)).includes('Zahnarzt'), 'Sichtbarkeit gewechselt: privat weg, gemeinsam da, Lisa sieht ihn');
  await A.page.click('.card[data-w=cal] [data-a=calE]:has-text("Zahnarzt")'); await wait(200);
  await A.page.click('#calDlg [data-a=calVis][data-k=me]'); await A.page.click('#calDlg [data-a=calSave]'); await wait(1200);
  ok(Object.entries(DB.ud).some(([k, r]) => k.startsWith(sA + '/e') && r.data.title === 'Zahnarzt') && !Object.values(DB.hd).some((r) => r.coll === 'cal' && r.data.title === 'Zahnarzt') && !(await calTxt(B)).includes('Zahnarzt'), 'Zurück auf "Nur ich": privat gespeichert, gemeinsam weg');
  DB.failUd = true; await calNew(A, 'Offline-Termin', '12:00'); await wait(300);
  ok((await calTxt(A)).includes('Offline-Termin') && !JSON.stringify(DB.ud).includes('Offline-Termin'), 'Offline angelegt: sichtbar, noch nicht auf dem Server');
  DB.failUd = false; rt(B.page, { table: 'jp_user_docs', new: {} }); await wait(1500);
  ok(JSON.stringify(DB.ud).includes('Offline-Termin') && (await calTxt(A)).includes('Offline-Termin'), 'Wieder online: Termin nachträglich gespeichert, nicht verloren');
  await A.page.click('.card[data-w=cal] [data-a=calE]:has-text("Elternabend")'); await wait(200);
  await A.page.click('#calDlg [data-a=calDel]'); await wait(100); await A.page.click('#calDlg [data-a=calDel]'); await wait(1200);
  ok(!Object.values(DB.hd).some((r) => r.coll === 'cal' && r.data.title === 'Elternabend') && !(await calTxt(B)).includes('Elternabend'), 'Termin gelöscht, auch bei Lisa weg');
  await A.page.evaluate((k) => { location.hash = 'd=' + k; }, TK7); await wait(600);
  ok(!(await A.page.textContent('#date')).startsWith('Heute') && (await A.page.textContent('.card[data-w=cal] .clist')).includes('Laufen'), 'Push-Link #d= öffnet den Tag des Termins');
  await A.page.click('[data-a=today]'); await wait(300);
  // Import (Google/iCloud) und Abo-Link
  await A.page.click('.card[data-w=cal] [data-a=wcfg]'); await wait(200);
  await A.page.fill('#icsName', 'Google'); await A.page.fill('#icsUrl', 'https://calendar.google.com/calendar/ical/x/private-y/basic.ics'); await A.page.click('[data-a=icsAdd]'); await wait(900);
  ok((DB.ud[sA + '/settings'].data.calSrc || [])[0]?.url.includes('calendar.google.com'), 'iCal-Link privat in den Einstellungen gespeichert');
  ok((await A.page.textContent('#wdlg')).includes('1 Termine'), 'Gerät zeigt: 1 Termin importiert');
  await A.page.click('[data-a=feedShow]'); await wait(400);
  ok(/^webcal:\/\/.+\/functions\/v1\/jp-cal-feed\?t=tok123$/.test((await A.page.textContent('#feedLink')).trim()), 'Abo-Link fürs iPhone wird angezeigt');
  await A.page.click('#wdlg [data-a=wclose]'); await wait(300);
  ok((await calTxt(A)).includes('Feiertag aus Google'), 'Importierter Termin erscheint im Widget');
  ok(!JSON.stringify(DB.hd).includes('Feiertag aus Google') && !JSON.stringify(DB.ud).includes('Feiertag aus Google'), 'Import landet nicht in der Datenbank');
  ok(!(await calTxt(B)).includes('Feiertag aus Google'), 'Lisa sieht den Import nicht');
  await A.page.screenshot({ path: OUT + 'k1_kalender.png', fullPage: true });

  // --- Reload: bleibt angemeldet, Daten da ---
  await A.page.reload(); await wait(800);
  ok(await A.page.isHidden('#gate'), 'Nach Reload weiter angemeldet');
  ok((await A.page.textContent('#hi')).includes('Steven'), 'Name nach Reload: ' + (await A.page.textContent('#hi')));

  // --- Logout ---
  DB.ps['https://push.example/steven'] = { endpoint: 'https://push.example/steven', user_id: DB.sess.steven, p256dh: 'k', auth: 's' };
  await A.page.evaluate(() => localStorage.setItem('jp-push-ep', 'https://push.example/steven'));
  await A.page.click('[data-a=look]'); await A.page.click('#hhLogout'); await A.page.waitForSelector('#gLogin:not([hidden])');
  const keys = await A.page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('jp1')));
  ok(keys.length === 0, 'Logout löscht den lokalen Cache (' + keys + ')');
  ok(!DB.ps['https://push.example/steven'], 'Logout meldet dieses Gerät von Erinnerungen ab');
  await A.page.fill('#gMail', 'steven@example.com'); await A.page.fill('#gPass', 'falsch');
  await A.page.click('#gLogin [data-m=login]'); await wait(200);
  ok((await A.page.textContent('#gMsg')).includes('stimmt nicht'), 'Falsches Passwort: ' + (await A.page.textContent('#gMsg')));
  await A.page.fill('#gPass', 'geheim1234'); await A.page.click('#gLogin [data-m=login]'); await wait(900);
  ok(await A.page.isHidden('#gate'), 'Login mit Passwort klappt');
  await A.page.evaluate(() => { location.hash = 'budget'; }); await wait(500);
  ok((await A.page.textContent('#txList')).includes('Wocheneinkauf'), 'Nach Neu-Login kommen die Daten aus der Cloud');

  // Desktop-Ansicht
  await A.page.setViewportSize({ width: 1280, height: 860 }); await A.page.evaluate(() => { location.hash = 'heute'; }); await wait(400);
  await A.page.screenshot({ path: OUT + 'a6_desktop.png' });

  const errs = [...A.errs, ...B.errs, ...C.errs];
  ok(errs.length === 0, 'Keine JS-Fehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close();
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
