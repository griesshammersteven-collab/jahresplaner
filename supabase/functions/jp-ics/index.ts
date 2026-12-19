// jp-ics: liest einen geheimen iCal-Link (Google, iCloud, Outlook) für das Kalender-Widget. Nur lesen, nichts wird gespeichert.
// verify_jwt = true: nur angemeldete Nutzer. Die URL wird nie geloggt.
import { parseIcs } from './parse.ts';
import { checkUrl, toWall } from './url.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const MAX = 5 * 1024 * 1024;
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: CORS });
const addDays = (k: string, n: number) => new Date(Date.parse(k + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

async function fetchIcs(url: string): Promise<string> {
  let u = checkUrl(url);
  for (let hop = 0; hop < 4; hop++) { // Weiterleitungen selbst folgen, jede wird geprüft
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { accept: 'text/calendar, text/plain, */*' } });
    if (r.status >= 300 && r.status < 400) { const loc = r.headers.get('location'); if (!loc) throw new Error('bad_redirect'); u = checkUrl(new URL(loc, u).toString()); continue; }
    if (!r.ok) throw new Error('http_' + r.status);
    if (+(r.headers.get('content-length') || 0) > MAX) throw new Error('too_big');
    const reader = r.body!.getReader(), parts: Uint8Array[] = []; let n = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > MAX) { reader.cancel(); throw new Error('too_big'); } parts.push(value); }
    const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    return new TextDecoder().decode(all);
  }
  throw new Error('too_many_redirects');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const { url } = await req.json().catch(() => ({}));
  const today = toWall(new Date()).date;
  try {
    const text = await fetchIcs(String(url || ''));
    if (!/BEGIN:VCALENDAR/i.test(text)) return json({ error: 'not_ics' }, 422);
    return json({ events: parseIcs(text, addDays(today, -7), addDays(today, 60)) });
  } catch (e: any) {
    const code = String(e?.message || 'error');
    return json({ error: /^(bad_url|bad_host|bad_redirect|too_big|too_many_redirects|http_\d+)$/.test(code) ? code : 'fetch_failed' }, 400);
  }
});
