# Push-Erinnerungen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pro Widget eine Erinnerungs-Uhrzeit; ist das Widget zu der Zeit nicht erledigt, bekommt die Person eine Web-Push-Nachricht.

**Architecture:** Uhrzeit liegt als `remind: "HH:MM"` im Widget-Objekt in `settings` (bestehender Sync). Geräte melden ihre Push-Subscription in `jp_push_subs`. `pg_cron` ruft alle 5 Minuten die Edge Function `jp-remind`, die fällige Widgets mit den aus `wScore()` übertragenen Regeln prüft, per `jp_push_sent` dedupliziert und per Web Push (VAPID) sendet.

**Tech Stack:** Vanilla-JS-PWA (kein Build), Supabase Postgres + RLS, pg_cron, pg_net, Vault, Supabase Edge Functions (Deno 2, `npm:web-push@3`, `npm:@supabase/supabase-js@2`), Playwright-E2E gegen Mock.

**Spec:** `docs/superpowers/specs/2026-12-19-push-erinnerungen-design.md`

## Global Constraints

- Supabase-Projekt `lmzwbbmwnlbcmbymnxus` (wochenkorb). Nur `jp_`-Objekte anlegen/ändern; `plans`, `profiles` und Projekt lagerbuddy nie anfassen.
- Kein `service_role`-/`sb_secret_`-Key, kein VAPID-Private-Key, kein Cron-Secret im Repo oder Frontend. VAPID-Public-Key darf in `config.js`.
- VAPID-Subject: `https://griesshammersteven-collab.github.io/jahresplaner/`.
- Zeitzone fest `Europe/Berlin`. Woche Mo bis So (`dow`: Mo=0).
- Schema-Änderungen idempotent in `supabase/schema.sql` nachziehen und per `apply_migration` anwenden.
- `sw.js`: `VERSION` von `jp-v3` auf `jp-v4`.
- UI-Texte deutsch, du-Form, keine Gedankenstriche (—).
- Git-Commits: `git -c user.name=Steven -c user.email=noreply@users.noreply.github.com commit …`, Trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Keine Berechtigungsabfrage ohne Tipp auf "Auf diesem Gerät erlauben".

## Review Focus

1. Widget erledigt, aber zweiter Cron-Lauf im Fenster → keine zweite Nachricht (Dedupe über `jp_push_sent`, Task 3 Step 1 Test `dedupe`).
2. Widget `on:false` oder ohne `remind` → nie Nachricht (Task 1 Test `skip_off_and_unset`).
3. Abgelaufene Subscription (404/410) → wird gelöscht, Lauf bricht nicht ab (Task 3, manueller Lauf mit Fake-Endpoint).
4. App im iOS-Safari-Tab ohne Installation → kein Fehler, Hinweistext statt Button (Task 4 Step "unsupported").
5. Logout auf einem Gerät → dieses Gerät bekommt keine Pushes mehr (Task 4 Test im E2E: `jp_push_subs`-Zeile weg).

---

### Task 1: Erledigt-Regeln als Deno-Modul

**Files:**
- Create: `supabase/functions/jp-remind/rules.ts`
- Test: `supabase/functions/jp-remind/rules_test.ts`

**Interfaces:**
- Produces:
  - `type Widget = { id: string; type: string; on?: boolean; title?: string; remind?: string; cfg: any }`
  - `type Ctx = { today: string; day: any; week: Record<string, any>; chals: any[]; plogs: any[]; uid: string }` (`day` = Daten von `d<today>` oder `{}`; `week` = Map Datum→Tagesdaten Mo bis heute; `chals`/`plogs` = `data` der `jp_hh_docs` mit `coll` `chal`/`plog`)
  - `export function reminder(w: Widget, ctx: Ctx): { title: string; body: string } | null` — `null` = erledigt oder keine Erinnerung für diesen Typ
  - `export function due(remind: string | undefined, nowMin: number, windowMin = 10): boolean` — `remind` "HH:MM" in Minuten `m`; true wenn `nowMin - windowMin < m <= nowMin`
  - `export const DEFAULT_TITLES: Record<string,string>` (aus `WT[*].t` in `app.js`)

- [ ] **Step 1: Tests schreiben** (`Deno.test`, `assertEquals` aus `jsr:@std/assert`), je ein offener und ein erledigter Fall:
  - `water`: cfg `{goalL:2, glass:250, items:[]}`, `day {wml:1250}` → body `"Noch 0,75 l bis zu deinen 2 l."`; `day {wml:2000}` → `null`
  - `water` Checkliste: `items:[{k:'g',t:'Gemüse zum Mittag'}]`, `day {wml:2000, checks:{}}` → body `"Noch offen: Gemüse zum Mittag"`
  - `sleep`: cfg `{goal:7.5, items:[]}`, `day {}` → `"Schlaf noch nicht eingetragen."`; `day {bed:'23:00', wake:'07:00'}` → `null`
  - `move`: cfg `{days:[5], items:[]}` mit `today` = Samstag (`dow`=5), `day {}` → `"Training steht heute noch aus."`; gleicher cfg an einem Montag → `null`; `day {gym:true}` am Samstag → `null`
  - `focus`: cfg `{n:3}`, `day {focus:[{t:'a',done:true},{t:'b'},{t:''}]}` → `"2 von 3 Fokus-Aufgaben offen."`
  - `habit`: cfg `{name:'Deep Work 25 Min', perWeek:3}`, `day {}`, `week` mit 3 Tagen `habit:true` → `null`; mit 1 Tag → `"Deep Work 25 Min: heute noch nicht abgehakt."`
  - `supps`: items Vitamin D/Omega 3, `day {supps:{'Vitamin D':true}}` → `"Noch offen: Omega 3"`
  - `check`: 5 offene Punkte A..E → `"Noch offen: A, B, C und 2 weitere"`
  - `counter`: cfg `{goal:20, unit:'Seiten'}`, `w.id='x'`, `day {c:{x:15}}` → `"Noch 5 von 20 Seiten."`
  - `paar`: `chals [{id:'c1', title:'14 Tage kein Handy beim Essen', start:today, len:14}]`, `plogs []` → `"Paar-Challenge: dein Haken für ‚14 Tage kein Handy beim Essen' fehlt noch."`; mit `plogs [{chal:'c1', uid, log:{[today]:true}}]` → `null`; Challenge mit `start` vor 20 Tagen, `len 14` → `null`
  - `skip_off_and_unset`: `note`, `budget`, `streak` → `null`; `due(undefined, 1200)` → false
  - `due('20:00', 1200)` true, `due('20:00', 1209)` true, `due('20:00', 1210)` false, `due('20:00', 1199)` false
  - `title`: Widget mit `title:''` → `title` = `DEFAULT_TITLES[type]` (`water` → "Wasser & Essen")

- [ ] **Step 2: Test laufen lassen, muss scheitern**
  Run: `deno test supabase/functions/jp-remind/rules_test.ts`
  Expected: FAIL (Modul fehlt)

- [ ] **Step 3: `rules.ts` implementieren.** Regeln exakt wie `wScore()` (`app.js:141-153`) plus `paar`/`habit`-Wochenziel aus der Spec. Hilfsfunktionen `hours`, `wml`, `dow`, `addDays`, `diff` aus `app.js:7-11,137-139` übernehmen. Liter mit Komma und ohne unnötige Nullen (`0,75`, `2`). Kopfkommentar: `// ponytail: Kopie von wScore() in app.js; bei Änderungen dort hier nachziehen.`

- [ ] **Step 4: Tests grün**
  Run: `deno test supabase/functions/jp-remind/rules_test.ts` → alle PASS

- [ ] **Step 5: Commit** `rules.ts`, `rules_test.ts` ("Push-Erinnerungen: Erledigt-Regeln für den Server")

### Task 2: Tabellen, RLS, Extensions

**Files:**
- Modify: `supabase/schema.sql` (am Ende anhängen)
- Modify: `tests/rls-test.sql`

**Interfaces:**
- Produces:
  - `public.jp_push_subs (endpoint text primary key, user_id uuid not null references auth.users on delete cascade default auth.uid(), p256dh text not null, auth text not null, ua text, created_at timestamptz default now())`, RLS: Policy `jp_push_subs_own` `for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())`
  - `public.jp_push_sent (user_id uuid not null references auth.users on delete cascade, widget_id text not null, day date not null, primary key (user_id, widget_id, day))`, RLS an, **keine** Policy, `revoke all … from anon, authenticated`
  - Extensions `pg_cron`, `pg_net` (`create extension if not exists`)

- [ ] **Step 1: RLS-Test erweitern** in `tests/rls-test.sql` im vorhandenen Stil: Nutzer A legt Subscription an; Nutzer B sieht sie nicht und kann sie nicht löschen; A kann `jp_push_sent` weder lesen noch schreiben (Fehler erwartet); anon sieht nichts.
- [ ] **Step 2:** Lokal laufen lassen, falls Postgres da ist: `psql -f tests/rls-prelude.sql && psql -f supabase/schema.sql && psql -f tests/rls-test.sql` → neue Prüfungen scheitern vor Step 3. Ohne lokales Postgres: Step überspringen und im Bericht sagen.
- [ ] **Step 3:** SQL in `schema.sql` ergänzen (idempotent: `if not exists`, `drop policy if exists`).
- [ ] **Step 4:** Lokal grün (wenn möglich), dann live: `apply_migration` Name `jp_push`, nur der neue Block. Prüfen per `execute_sql`: beide Tabellen existieren, `relrowsecurity = true`, `pg_extension` enthält `pg_cron`, `pg_net`, Tabellen `plans`/`profiles` unverändert (`select count(*)` vorher/nachher gleich).
- [ ] **Step 5: Commit** ("Push-Erinnerungen: Tabellen und RLS")

### Task 3: Edge Function `jp-remind` + Schlüssel

**Files:**
- Create: `supabase/functions/jp-remind/index.ts`
- Create: `tools/make-vapid.js` (Node-Stdlib, gibt `{publicKey, privateKey}` base64url aus; P-256 per `crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})`, Public als 65-Byte-uncompressed, Private als 32-Byte `d`)
- Modify: `config.js` (Feld `vapid: '<publicKey>'`)
- Test: `supabase/functions/jp-remind/rules_test.ts` (Dedupe-Test ergänzen)

**Interfaces:**
- Consumes: `reminder`, `due`, `DEFAULT_TITLES` aus Task 1; Tabellen aus Task 2.
- Produces: `POST /functions/v1/jp-remind`, Header `x-jp-secret: <JP_CRON_SECRET>`, Body egal; Antwort JSON `{ now: "HH:MM", users: number, due: number, sent: number, gone: number, errors: number }`. Optionaler Body `{ "at": "HH:MM" }` überschreibt die Uhrzeit (nur für manuelle Tests). Function-Secrets: `VAPID_PUBLIC`, `VAPID_PRIVATE`, `VAPID_SUBJECT`, `JP_CRON_SECRET`.
- Payload an den Service Worker: `{ title, body, tag: widgetId, url: './#heute' }`.

- [ ] **Step 1: Dedupe-Test** in `rules_test.ts`: `export function pickNew(dueIds: string[], inserted: string[]): string[]` aus `rules.ts` gibt nur IDs zurück, deren Insert in `jp_push_sent` neu war (`pickNew(['a','b'],['b'])` → `['b']`). Erst FAIL, dann in `rules.ts` implementieren, dann PASS.
- [ ] **Step 2: Schlüssel erzeugen** mit `node tools/make-vapid.js > <scratchpad>/vapid.json` (Datei nicht ins Repo). `JP_CRON_SECRET` = 32 Zufallsbytes hex. Public Key in `config.js`. Private Key und Secret nie in Chat-Antworten an Steven ausgeben.
- [ ] **Step 3: `index.ts` implementieren:**
  1. Header `x-jp-secret` mit `Deno.env.get('JP_CRON_SECRET')` vergleichen, sonst 401.
  2. Admin-Client `createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)` (beide sind in Edge Functions automatisch gesetzt).
  3. Jetzt in Europe/Berlin per `Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',…})` → `today` (`YYYY-MM-DD`) und `nowMin`.
  4. `user_id`s aus `jp_push_subs` (distinct) → `settings` dieser Nutzer aus `jp_user_docs` → je Nutzer Widgets mit `on!==false && due(w.remind, nowMin)`.
  5. Nur für Nutzer mit fälligen Widgets: `d<Mo..heute>` aus `jp_user_docs` (eine Abfrage `id in (...)`), Haushalt aus `jp_members`, bei `paar` `chal`/`plog` aus `jp_hh_docs`.
  6. `reminder()` je fälligem Widget; für Treffer `insert into jp_push_sent … on conflict do nothing returning widget_id` → `pickNew`.
  7. `webpush.setVapidDetails(subject, pub, priv)`; `sendNotification({endpoint, keys:{p256dh, auth}}, JSON.stringify(payload), {TTL: 3600})` an alle Subscriptions der Person; `statusCode` 404/410 → Subscription löschen (`gone++`), andere Fehler `errors++`, Lauf geht weiter.
  8. `delete from jp_push_sent where day < today - 7`.
- [ ] **Step 4: Deploy + Secrets:** `deploy_edge_function` Name `jp-remind`, Dateien `index.ts` + `rules.ts`, `verify_jwt: false`. Secrets per `create_edge_function_secret` setzen. (Vor dem Deploy per Context7 prüfen, ob `npm:web-push@3` in Supabase Edge läuft; Fallback `jsr:@negrel/webpush`.)
- [ ] **Step 5: Manuell prüfen:** per `execute_sql` `select net.http_post(url:='https://lmzwbbmwnlbcmbymnxus.supabase.co/functions/v1/jp-remind', headers:=jsonb_build_object('x-jp-secret', '<secret>','content-type','application/json'), body:='{"at":"20:00"}')` und Antwort aus `net._http_response` lesen → Status 200, JSON wie oben, `errors = 0`. Ohne Header → 401. Mit einer Test-Subscription auf Endpoint `https://fcm.googleapis.com/fcm/send/invalid` → `gone >= 1` oder `errors >= 1`, Lauf 200. Test-Subscription danach löschen.
- [ ] **Step 6: Commit** `index.ts`, `rules.ts`, `rules_test.ts`, `tools/make-vapid.js`, `config.js` ("Push-Erinnerungen: Edge Function jp-remind")

### Task 4: Client (Service Worker, Freischalten, Uhrzeit-Feld, Logout)

**Files:**
- Modify: `sw.js` (`VERSION = 'jp-v4'`, `push`- und `notificationclick`-Handler)
- Modify: `app.js` (`rCfg`/`draftInput` Uhrzeit-Feld, neuer Bereich in `rHousehold`, `logout`)
- Modify: `tests/e2e/mock-supabase.js`, `tests/e2e/run.js` (Mock-Tabelle `jp_push_subs`, neue Checks)

**Interfaces:**
- Consumes: `JP_CONFIG.vapid` (Task 3), Tabelle `jp_push_subs` (Task 2), Payload-Format (Task 3).
- Produces in `app.js`:
  - `const REMINDABLE = ['water','sleep','move','focus','habit','supps','check','counter','paar']`
  - `async function pushOn(): Promise<void>` — `Notification.requestPermission()`, `reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey: <vapid als Uint8Array>})`, upsert `{endpoint, p256dh, auth, ua: navigator.userAgent.slice(0,120)}` in `jp_push_subs`
  - `async function pushOff(): Promise<void>` — Zeile per `endpoint` löschen, `subscription.unsubscribe()`
  - `function pushState(): 'unsupported' | 'ios-browser' | 'denied' | 'on' | 'off'`

- [ ] **Step 1: E2E-Checks schreiben** in `run.js` (nach dem Haushalt-Teil): Wasser-Widget-Zahnrad öffnen → Feld `[data-dr]` existiert, `20:00` eintragen, speichern → nach Reload steht in den `settings`-Daten des Mocks `remind: '20:00'` am Widget `water`. Notiz-Widget-Zahnrad hat **kein** `[data-dr]`. Im Look-Dialog existiert `#pushBox`. Mock: `jp_push_subs` wie `jp_user_docs` per `user_id` scopen; Check: nach Logout ist eine vorher per `page.evaluate` angelegte Zeile des Nutzers weg.
- [ ] **Step 2:** `python -m http.server 8787 --bind 127.0.0.1` im Repo-Root (Hintergrund), `node tests/e2e/run.js` → neue Checks ❌, alte ✅.
- [ ] **Step 3: Implementieren:**
  - `rCfg`: für `REMINDABLE.includes(w.type)` vor der Score-Checkbox `<label class="f">Erinnerung um (leer = keine)<input type="time" step="300" data-dr="1" value="${esc(w.remind||'')}"></label>`; ist `pushState()!=='on'`, darunter `<p class="note">Erinnerungen musst du einmal pro Gerät erlauben: Zahnrad oben rechts.</p>`.
  - `draftInput`: `else if(t.dataset.dr){ if(t.value) draft.remind=t.value; else delete draft.remind }`.
  - `rHousehold`: Bereich `<div id="pushBox">` mit Überschrift "Erinnerungen" und je nach `pushState()`:
    - `unsupported`: "Dieses Gerät kann keine Erinnerungen empfangen."
    - `ios-browser` (iOS, kein `PushManager`, nicht `standalone`): "Auf dem iPhone gehen Erinnerungen nur, wenn du den Planer über Teilen → Zum Home-Bildschirm installierst."
    - `denied`: "Benachrichtigungen sind blockiert. Erlaube sie in den Einstellungen deines Geräts."
    - `off`: Button "Auf diesem Gerät erlauben" → `pushOn()` → neu rendern
    - `on`: "Aktiv auf diesem Gerät" + Button "Ausschalten" → `pushOff()`
    Fehler beim Speichern der Subscription → `setSync('Erinnerungen nicht gespeichert')`.
  - `logout`: vor `signOut` `await pushOff().catch(()=>{})`.
  - `sw.js`: `push` → `e.waitUntil(self.registration.showNotification(p.title, {body:p.body, tag:p.tag, icon:'icons/icon-192.png', badge:'icons/icon-192.png', data:{url:p.url}}))`; `notificationclick` → Notification schließen, unter `clients.matchAll({type:'window', includeUncontrolled:true})` das erste Fenster wählen, dessen URL mit `self.registration.scope` beginnt, dort `navigate(scope + '#heute')` + `focus()`, sonst `clients.openWindow(scope + '#heute')`. `VERSION = 'jp-v4'`.
- [ ] **Step 4:** `node --check app.js && node --check sw.js`, E2E erneut → alle ✅ (alte 19 plus neue).
- [ ] **Step 5: Commit** ("Push-Erinnerungen: Uhrzeit pro Widget und Freischalten pro Gerät")

### Task 5: Zeitplan live + Abnahme

**Files:**
- Modify: `supabase/schema.sql` (Cron-Block als Kommentar-Anleitung, ohne Secret)
- Modify: `CLAUDE.md` (Stand, Architektur-Tabelle: `supabase/functions/jp-remind/`, Tabellen `jp_push_subs`/`jp_push_sent`, Notbremse)

**Interfaces:**
- Consumes: Function aus Task 3, Client aus Task 4.

- [ ] **Step 1:** Per `execute_sql`: `select vault.create_secret('<JP_CRON_SECRET>', 'jp_cron_secret')` (nur wenn noch nicht vorhanden), dann `select cron.schedule('jp-remind', '*/5 * * * *', $$ select net.http_post(url:='https://lmzwbbmwnlbcmbymnxus.supabase.co/functions/v1/jp-remind', headers:=jsonb_build_object('content-type','application/json','x-jp-secret',(select decrypted_secret from vault.decrypted_secrets where name='jp_cron_secret')), body:='{}'::jsonb) $$)`.
- [ ] **Step 2:** Nach 5 bis 10 Minuten: `select status, return_message from cron.job_run_details where jobid=(select jobid from cron.job where jobname='jp-remind') order by start_time desc limit 3` → `succeeded`; letzte Antworten in `net._http_response` → 200, `errors: 0`.
- [ ] **Step 3:** Push, Pages-Build abwarten (`gh api repos/griesshammersteven-collab/jahresplaner/pages/builds/latest` → `built`), `sw.js` live zeigt `jp-v4`.
- [ ] **Step 4: Abnahme mit Steven** (iPhone, App vom Home-Bildschirm): Erinnerungen erlauben → Zeile in `jp_push_subs`; Wasser-Erinnerung auf den nächsten 5-Minuten-Slot → Nachricht kommt, Tipp öffnet `#heute`; danach Wasser voll und neue Uhrzeit → keine Nachricht.
- [ ] **Step 5:** `CLAUDE.md` und `schema.sql`-Anleitung ergänzen, Notbremse dokumentieren: `select cron.unschedule('jp-remind');`. Commit + Push.
