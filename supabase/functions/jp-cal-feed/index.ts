// jp-cal-feed: persönlicher Kalender-Abo-Link (webcal) mit allen eigenen und gemeinsamen App-Terminen.
// verify_jwt = false, Zugang nur über das geheime Token (jp_cal_feeds). Falsches Token: 404 ohne Hinweis.
// cal.js ist eine Kopie der App-Datei (tests/cal.test.js prüft, dass beide gleich sind).
import { createClient } from 'npm:@supabase/supabase-js@2';
import './cal.js';

const C = (globalThis as any).JPCal;
const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
const db = createClient(Deno.env.get('SUPABASE_URL')!, keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const must = <T>(r: { data: T; error: any }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
const nf = () => new Response('Not found', { status: 404 });

Deno.serve(async (req) => {
  const t = new URL(req.url).searchParams.get('t') || '';
  if (!/^[0-9a-f]{64}$/.test(t)) return nf();
  try {
    const f = must(await db.from('jp_cal_feeds').select('user_id').eq('token', t).maybeSingle()) as any;
    if (!f) return nf();
    const uid = f.user_id;
    const own = must(await db.from('jp_user_docs').select('id,data').eq('user_id', uid).like('id', 'e%')) as any[];
    const mem = must(await db.from('jp_members').select('household_id').eq('user_id', uid)) as any[];
    const shared = mem.length ? must(await db.from('jp_hh_docs').select('id,data').in('household_id', mem.map((m) => m.household_id)).eq('coll', 'cal')) as any[] : [];
    const seen = new Set<string>(), events: any[] = [];
    for (const e of [...own.map((r) => ({ ...r.data, id: r.id.slice(1) })), ...shared.map((r) => ({ ...r.data, id: r.id }))]) if (!seen.has(e.id)) { seen.add(e.id); events.push(e); }
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    return new Response(C.toICS(events, 'Jahresplaner', stamp), {
      headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=900', 'content-disposition': 'inline; filename="jahresplaner.ics"' },
    });
  } catch (e: any) {
    console.error('feed', e?.message);
    return new Response('Fehler', { status: 500 });
  }
});
