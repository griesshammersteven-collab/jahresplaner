// Prüft einen iCal-Link, bevor jp-ics ihn abruft: nur https, nur bekannte Kalender-Anbieter, kein Port, keine Zugangsdaten.
const HOSTS = [/^calendar\.google\.com$/, /^([a-z0-9-]+\.)*icloud\.com$/, /^outlook\.office365\.com$/, /^outlook\.live\.com$/];

export function checkUrl(raw: string): string {
  let u: URL;
  try { u = new URL(String(raw || '').trim().replace(/^webcal:\/\//i, 'https://')); } catch { throw new Error('bad_url'); }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) throw new Error('bad_url');
  if (!HOSTS.some((h) => h.test(u.hostname.toLowerCase()))) throw new Error('bad_host');
  return u.toString();
}

/** Zeitpunkt als Berliner Wanduhr {date: YYYY-MM-DD, time: HH:MM}. */
export function toWall(d: Date): { date: string; time: string } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
