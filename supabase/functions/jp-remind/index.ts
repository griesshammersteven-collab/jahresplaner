// jp-remind: wird von pg_cron alle 5 Minuten aufgerufen. Prüft fällige Widget-Erinnerungen
// und schickt Web-Push an die Geräte der Person. Schlüssel liegen im Supabase Vault (rpc jp_push_config).
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { due, eventReminders, pickNew, reminder, weekDays, type Widget } from './rules.ts';

const SUBJECT = 'https://griesshammersteven-collab.github.io/jahresplaner/';
const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
const db = createClient(Deno.env.get('SUPABASE_URL')!, keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } });

function berlinNow(): { today: string; nowMin: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { today: `${p.year}-${p.month}-${p.day}`, nowMin: +p.hour * 60 + +p.minute };
}
const must = <T>(r: { data: T; error: any }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

Deno.serve(async (req) => {
  const cfg = must(await db.rpc('jp_push_config')) as Record<string, string>;
  if (!cfg?.jp_cron_secret || req.headers.get('x-jp-secret') !== cfg.jp_cron_secret) return new Response('unauthorized', { status: 401 });
  webpush.setVapidDetails(SUBJECT, cfg.jp_vapid_public, cfg.jp_vapid_private);

  let { today, nowMin } = berlinNow();
  const at = (await req.json().catch(() => ({})))?.at;
  if (typeof at === 'string' && /^\d{2}:\d{2}$/.test(at)) nowMin = +at.slice(0, 2) * 60 + +at.slice(3);
  const out = { now: `${String(Math.floor(nowMin / 60)).padStart(2, '0')}:${String(nowMin % 60).padStart(2, '0')}`, users: 0, due: 0, sent: 0, gone: 0, errors: 0 };

  const subs = must(await db.from('jp_push_subs').select('endpoint,user_id,p256dh,auth')) as any[];
  const users = [...new Set(subs.map((s) => s.user_id))];
  out.users = users.length;
  const settings = users.length ? must(await db.from('jp_user_docs').select('user_id,data').eq('id', 'settings').in('user_id', users)) as any[] : [];

  for (const { user_id: uid, data: S } of settings) try {
    const br = (w: any) => w.br || (['calls', 'appts', 'deals', 'refs'].includes(w.type) ? 'sales' : ['hours', 'offers', 'revenue', 'ffocus'].includes(w.type) ? 'craft' : null);
    const widgets = ((S?.widgets || []) as Widget[]).filter((w: any) => w.on !== false && (w.m !== 'f' || (S?.firm?.on && (!br(w) || br(w) === (S.firm.branch || 'sales')))) && due(w.remind, nowMin));
    // Termine (Kalender): eigener Durchlauf, unabhängig von den Widget-Uhrzeiten. Nur Termine mit Erinnerung laden.
    const mem = must(await db.from('jp_members').select('household_id').eq('user_id', uid)) as any[];
    const own = must(await db.from('jp_user_docs').select('id,data').eq('user_id', uid).like('id', 'e%').not('data->>remind', 'is', null)) as any[];
    const shared = mem.length ? must(await db.from('jp_hh_docs').select('id,data').in('household_id', mem.map((m) => m.household_id)).eq('coll', 'cal').not('data->>remind', 'is', null)) as any[] : [];
    const evMsgs = eventReminders([...own.map((r) => ({ ...r.data, id: r.id.slice(1) })), ...shared.map((r) => ({ ...r.data, id: r.id }))], today, nowMin);
    if (!widgets.length && !evMsgs.length) continue;
    const days = weekDays(today);
    const docs = must(await db.from('jp_user_docs').select('id,data').eq('user_id', uid).in('id', days.map((d) => 'd' + d))) as any[];
    const week = Object.fromEntries(docs.map((d) => [d.id.slice(1), d.data]));
    let chals: any[] = [], plogs: any[] = [];
    if (widgets.some((w) => w.type === 'paar')) {
      const m = must(await db.from('jp_members').select('household_id').eq('user_id', uid).eq('kind', 'home').maybeSingle()) as any;
      if (m) {
        const hd = must(await db.from('jp_hh_docs').select('coll,id,data').eq('household_id', m.household_id).in('coll', ['chal', 'plog'])) as any[];
        chals = hd.filter((x) => x.coll === 'chal').map((x) => ({ ...x.data, id: x.id }));
        plogs = hd.filter((x) => x.coll === 'plog').map((x) => x.data);
      }
    }
    // Angebote (Branche Handwerk) nur laden, wenn das Nachfass-Widget fällig ist. Die Nachricht nennt nur die Anzahl.
    const offers = widgets.some((w) => w.type === 'offers')
      ? (must(await db.from('jp_user_docs').select('data').eq('user_id', uid).like('id', 'o%')) as any[]).map((r) => r.data) : [];
    const ctx = { today, day: week[today] || {}, week, chals, plogs, uid, offers };
    const msgs = new Map<string, any>(widgets.map((w) => [w.id, reminder(w, ctx)] as const).filter(([, m]) => m));
    for (const e of evMsgs) msgs.set(e.id, { title: e.title, body: e.body, url: e.url });
    out.due += msgs.size;
    if (!msgs.size) continue;
    const ins = must(await db.from('jp_push_sent').upsert([...msgs.keys()].map((id) => ({ user_id: uid, widget_id: id, day: today })),
      { onConflict: 'user_id,widget_id,day', ignoreDuplicates: true }).select('widget_id')) as any[];
    for (const id of pickNew([...msgs.keys()], ins.map((r) => r.widget_id))) {
      const m = msgs.get(id)!, payload = JSON.stringify({ url: './#heute', ...m, tag: id });
      for (const s of subs.filter((s) => s.user_id === uid)) {
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600, timeout: 10000 }); out.sent++; }
        catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) { await db.from('jp_push_subs').delete().eq('endpoint', s.endpoint); out.gone++; }
          else { out.errors++; console.error('push', e?.statusCode, e?.body || e?.message); }
        }
      }
    }
  } catch (e: any) { out.errors++; console.error('user', uid, e?.message); } // ein kaputter Datensatz stoppt nicht den Lauf für alle
  const cut = new Date(Date.parse(today) - 7 * 864e5).toISOString().slice(0, 10);
  await db.from('jp_push_sent').delete().lt('day', cut);
  return Response.json(out);
});
