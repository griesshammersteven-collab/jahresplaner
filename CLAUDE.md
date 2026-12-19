# Projekt: Jahresplaner (PWA für Steven und seine Frau)

Persönlicher Jahresplaner als installierbare Web-App: Tages-Widgets (Schlaf, Wasser, Training, Fokus, Gewohnheit, Streak, Supplements, Notiz, eigene Checklisten und Zähler), Haushaltsbudget, eigene Challenges mit Joker-System, Paar-Challenges, Jahres-Heatmap, 8 Designs.
Nutzung privat zu zweit: jede Person hat ein eigenes Konto, beide teilen sich einen "Haushalt".

## Stand (19.12.2026)

**Fertig und getestet:**
- Repo public auf GitHub, Pages live: https://griesshammersteven-collab.github.io/jahresplaner/ (deployt automatisch aus `main` / root)
- E2E-Test gegen Supabase-Mock: 19/19 grün (`tests/e2e/run.js`)
- RLS-Test auf lokalem Postgres 16: Fremde sehen nichts, anon darf nichts (`tests/rls-test.sql`)
- **Supabase live eingerichtet** im Projekt `wochenkorb`: `supabase/schema.sql` ist ausgeführt, Tabellen, RLS, RPCs und Realtime-Publikation per SQL verifiziert. Danach separat angewendet: Migration `jp_revoke_internal_funcs` (ist auch in schema.sql nachgezogen).
- Redirect-URL `…/jahresplaner/` in Supabase eingetragen (exakt, ohne `**`)
- **Live-Test gegen echtes Supabase bestanden (19.12.):** Registrierung + Bestätigungs-Mail zurück in die App, Login, Haushalt, Beitritt per Code (zweites Konto auf iPhone Safari), Upsert (Insert und Update), `data->>date` gte/lte-Filter, Realtime (< 1 s, auch zwischen zwei Nutzern), Paar-Challenge anlegen/abhaken/beenden
- Gefixt beim Live-Test: Hinweis bei Registrierung mit schon vorhandener E-Mail (Supabase schickt dann keine Mail, liefert User ohne `identities`); Paar-Challenge beenden löscht jetzt die Logs aller Mitglieder
- Git-Autor lokal nicht konfiguriert: committen mit `git -c user.name=Steven -c user.email=noreply@users.noreply.github.com commit …`

**Offen:**
1. Aufs Handy installieren (iPhone Safari → Teilen → Zum Home-Bildschirm), mit Frau einrichten.
2. Push-Erinnerungen: live und auf dem iPhone abgenommen (19.12., Apple-Push, Lauf 16:15 → sent=1). Tipp auf die Nachricht öffnet "Heute" (geprüft). Bewusst aufgeschobene Kleinigkeiten aus dem Review: 23:56 bis 23:59 feuert nie, keine Wiederholung bei Sendefehlern, "Aktiv"-Status kann veralten, 403-Geräte werden nicht gelöscht. Spec/Plan in `docs/superpowers/`.

3. **Sport-Reiter (Hometrainer)**: live. Persönliche Vorgaben (Gesundheit, Umfang) stehen nur in `HANDOFF.local.md`, nie ins öffentliche Repo.
4. **Firmen-Modus "Vertrieb & Beratung"** (19.12.): Umschalter Privat/Firma, Zähler Anrufe/Termine/Abschlüsse/Empfehlungen, Reiter Provision (privat), Firma per Code mit Rangliste und Team-Wochenziel. DB-Migration `jp_firm_mode` und jp-remind v3 sind live. Spec/Plan: `docs/superpowers/*/2026-12-19-vertrieb*`.
5. **Branche "Handwerk & Einzelunternehmer"** im Firmen-Modus: Stunden, Nachfassen, Umsatz, Firmen-Fokus, Büro-Checkliste, Reiter Angebote mit Angebotsrechner (Positionen, Katalog, Briefkopf mit Logo, PDF über den Druckdialog). Spec/Plan: `docs/superpowers/*/2026-12-19-handwerk*`.
6. **Kalender-Widget**: Monatsübersicht, Termine privat/Haushalt/Firma, Wiederholung, Push vorher, Import per geheimem iCal-Link (Edge Function `jp-ics`), Export als Abo-Link (`jp-cal-feed`). Spec/Plan: `docs/superpowers/*/2026-12-19-kalender*`.

**Später / optional:**
- **KI-Coach** (Steven: "erst ohne, später nach"). Code ist schon da (`runCoach` in app.js, Tab ausgeblendet, `sample=null`). Plan: Supabase Edge Function mit Anthropic-API-Key als Secret, die den Prompt annimmt; Client ruft sie mit dem User-JWT auf. Dann `sample` auf diese Funktion mappen, Nav-Link `#coach` und `'coach'` in `route()` wieder rein. Aktuelles Modell nehmen.
- Datenübernahme aus dem alten Claude-Artifact (siehe unten), falls dort schon echte Daten liegen.
- Im Claude-Artifact ist noch die Pixel-Schrift DotGothic16 drin (hier in der PWA schon ersetzt).

## Architektur

Statische PWA, **kein Build-Schritt**, keine Runtime-Dependencies außer den mitgelieferten Dateien.

| Datei | Zweck |
|---|---|
| `index.html` | Markup, CSP, Login-/Haushalts-Screen (`#gate`) |
| `style.css` | Design-Tokens als CSS-Variablen, 8 Designs, Glas-Look, Manrope selbst gehostet (`fonts/`) |
| `app.js` | Gesamte Planer-Logik + Konto/Haushalt/Sync-Bootstrap (unten in der Datei) |
| `store.js` | `JPStore.makeDb(sb, uid, householdId)`: Firestore-artige API (`doc/collection/where/onSnapshot/set/delete`) auf Supabase |
| `config.js` | Supabase-URL + **Publishable Key** (öffentlich, darf ins Repo) |
| `sw.js` | Service Worker, network-first, cached App-Shell. **Bei jedem Release `VERSION` hochzählen** (`jp-v1` → `jp-v2`) |
| `vendor/supabase.js` | supabase-js 2.120.1 UMD, vendored (CSP `script-src 'self'`) |
| `supabase/schema.sql` | Komplettes DB-Schema, idempotent |
| `tests/` | E2E (Playwright + Supabase-Mock) und RLS-Tests |
| `tools/make-icons.js` | Rendert `icons/*.png` aus `icons/icon.svg` |
| `tools/make-vapid.js` | Erzeugt ein VAPID-Schlüsselpaar (Public → `config.js`, Private nur in den Vault) |
| `cal.js` | Kalender: `occurrences` (Wiederholungen), `monthGrid`, `reminderAt`, `toICS`. Kopie in `supabase/functions/jp-cal-feed/cal.js` (Test prüft Gleichheit), Termin-Logik auch in `jp-remind/rules.ts`. Test: `node tests/cal.test.js` |
| `offer.js` | Angebotsrechner: `totals` (Cent-Rundung, MwSt auf Netto nach Rabatt), `nextNo`, `followDue`, `monthRevenue`, `countByDay`. Test: `node tests/offer.test.js` |
| `firm.js` | Firmen-Modus: Abschlüsse (`addDeal/removeDeal/dealsAfterMinus`), Provision (`provOf/monthDeals`), Quoten. Test: `node tests/firm.test.js` |
| `supabase/functions/jp-remind/` | Edge Function für Push-Erinnerungen. `rules.ts` = Kopie von `wScore()` aus app.js, bei Änderungen dort nachziehen. Test: `deno test supabase/functions/jp-remind/rules_test.ts` |

**Herkunft:** `app.js`/`index.html`/`style.css` wurden per Skript aus einem Claude-Artifact (Single-File, `window.claude` db API) generiert. **Ab jetzt sind die Dateien hier die Quelle der Wahrheit**, direkt bearbeiten.

### Datenmodell

Pfade der App → Tabellen (Mapping in `store.js`):

| App-Pfad | Tabelle | Inhalt |
|---|---|---|
| `data/users/<uid>/settings` | `jp_user_docs (user_id, id)` | Name, Design, Blur, Widgets[], eigene Challenges |
| `data/users/<uid>/d<YYYY-MM-DD>` | `jp_user_docs` | Tagesdaten: bed, wake, wml, checks, supps, focus[], gym, unit, min, habit, c{widgetId}, note |
| `household/main` | `jp_hh_docs (household_id, 'plan', 'main')` | Monatsplan: income[], fixed[], save, cats[] |
| `household/main/tx/<id>` | `jp_hh_docs coll='tx'` | Buchung {amt, cat, note, date, ts, by} |
| `household/main/chal/<id>` | `jp_hh_docs coll='chal'` | Paar-Challenge {title, len, lv, start, by} |
| `household/main/plog/<chal>_<uid>` | `jp_hh_docs coll='plog'` | Abhak-Log pro Person {chal, uid, name, log{date:true}} |
| `household/main/stat/<uid>_<datum>` | `jp_hh_docs coll='stat'` | Vergleichswerte {uid, name, date, w:{typ:{p,t}}}, nur Typen mit `share:true` im Widget, nur Zahlen. Berechnung in `stat.js` (Test: `node tests/stat.test.js`). Ausschalten: RPC `jp_stat_drop(p_type)` |
| Firma: `household/main/stat/<uid>_<datum>` | `jp_hh_docs` mit `household_id` = Firma | Team-Werte {uid, name, date, w:{calls\|appts\|deals\|refs:{n,p,t,g}}}, nur Zählwerte, nie Beträge (`firmStatOf` in stat.js) |
| Firma: `household/main/goal/week` | `jp_hh_docs coll='goal'` | Team-Wochenziel {kpi, target}, jedes Mitglied darf ändern |

- Privat: alles in `jp_user_docs` (RLS `user_id = auth.uid()`)
- Geteilt: `jp_hh_docs` (RLS `jp_is_member(household_id)`), `updated_by` setzt ein Trigger
- Haushalt nur per RPC: `jp_create_household(p_name)`, `jp_join_household(p_code)`, `jp_my_household()`, `jp_new_join_code()`, `jp_leave_household()`. Eine Person = ein Haushalt, max. 6 Mitglieder, Join-Code 48 Bit (`XXXX-XXXX-XXXX`)
- Firma = Zeile in `jp_households` mit `kind='firm'` (Haushalt: `'home'`, FK `(household_id, kind)` sichert die Art der Mitgliedschaft). RPCs `jp_create_team`, `jp_join_team`, `jp_my_team`, `jp_new_team_code`, `jp_leave_team`, max. 20 Mitglieder. Beide teilen sich die internen `jp_g_*`-Funktionen (für Nutzer gesperrt). Eine Person = höchstens ein Haushalt + eine Firma
- Firmen-Modus im Client: `settings.firm = {on, goal, sparten[]}`, Firmen-Widgets in `widgets[]` mit `m:'f'`, Abschlüsse im Tagesdoc als `deals:[{a,s,ts}]` (privat). Aktiver Modus pro Gerät in `localStorage['jp-mode']`. Zweiter Store `makeDb(sb, uid, teamId, {userDocs:false})`
- Branche: `settings.firm.branch` = `'sales'` (Standard) oder `'craft'`. Widgets mit `br` (im WT-Typ oder am Widget) erscheinen nur in ihrer Branche. Handwerk: `settings.firm.biz` (Briefkopf, Stundensatz, Aufschlag, Anfahrt, Steuer, Gültigkeit, Nachfassen, Texte), Angebote als private Docs `o<id>`, Leistungskatalog `katalog`, Logo `logo` (≤ 40 KB, weil der User-Snapshot alle Docs lädt), Firmen-Fokus im Tagesdoc als `ffocus[]`. Team-Stats Handwerk: `hours`, `offers`, `orders` (nur Anzahlen)
- Kalender: private Termine `jp_user_docs` `e<id>`, gemeinsame `jp_hh_docs coll='cal'` (Haushalt bzw. Firma), iCal-Links privat in `settings.calSrc`, Import nur lokal (`localStorage['jp-ics:<uid>']`). Abo-Token in `jp_cal_feeds` (nur RPC `jp_cal_feed_token`/`jp_cal_feed_rotate`, Function liest mit Service-Key). Push-Tag `ev:<id>:<datum>` öffnet `#d=<datum>`. `jp-ics` nur Google/iCloud/Outlook (Allowlist), Tests lokal mit `deno test --node-modules-dir=auto supabase/functions/jp-ics/`
- Push-Erinnerungen: Uhrzeit pro Widget als `remind: "HH:MM"` in `settings.widgets[]`. Geräte in `jp_push_subs` (RLS: nur eigene), schon gesendete in `jp_push_sent` (nur Server). `pg_cron`-Job `jp-remind` ruft alle 5 Min die Edge Function (Header `x-jp-secret`), Zeitzone Europe/Berlin, 10-Min-Fenster. Schlüssel im Vault (`jp_vapid_public`, `jp_vapid_private`, `jp_cron_secret`), gelesen über `jp_push_config()` (nur service_role). Gerät-Marker im Client: `localStorage['jp-push-ep']`. **Notbremse:** `select cron.unschedule('jp-remind');` Manuell testen: POST mit Secret und Body `{"at":"20:00"}`.
- Sync: Snapshot beim Abonnieren, bei Realtime-Event (debounced 250 ms), bei `visibilitychange`/`online`, sonst Poll alle 30 s
- Lokaler Cache: `localStorage['jp1:<uid>']` = {S, D, M, H, HHI}, `jp1:last` = letzte uid. Logout löscht alle `jp1:*`-Keys
- Auth-Session: `localStorage['jp-auth']` (eigener storageKey, kollidiert nicht mit LagerBuddy auf demselben github.io-Origin)
- Schreib-Logik in app.js: `save(id)` mit Debounce 500 ms, `pend/busy/again/ver`-Guards gegen Überschreiben durch Snapshots

### Supabase

- Projekt **wochenkorb**, ref `lmzwbbmwnlbcmbymnxus`, Region eu-central-1, URL `https://lmzwbbmwnlbcmbymnxus.supabase.co`
- Auth (E-Mail + Passwort) wird **mit der wochenkorb-App geteilt**: Jahresplaner-Konten sind auch wochenkorb-Nutzer. Geprüft: die wochenkorb-Tabellen `plans` und `profiles` sind per RLS auf `user_id = auth.uid()` beschränkt, kein Leck.
- **Niemals** bestehende wochenkorb-Tabellen (`plans`, `profiles`) anfassen. Alles Neue mit Präfix `jp_`.
- **Niemals** einen `service_role`/`sb_secret_`-Key ins Repo oder Frontend.
- Free Tier: max. 2 aktive Projekte. Kein anderes Projekt pausieren oder anlegen, Details in `HANDOFF.local.md`.
- Schema-Änderungen: in `supabase/schema.sql` nachziehen (idempotent halten) und per Migration anwenden.

## Tests

```bash
# E2E: zwei Browser (Steven + Frau) gegen Node-seitigen Supabase-Mock mit RLS-Logik
python3 -m http.server 8787 --bind 127.0.0.1   # im Repo-Root, separates Terminal
npm i -g playwright  # falls nicht vorhanden, plus: npx playwright install chromium
node tests/e2e/run.js                          # Screenshots landen in tests/e2e/out/

# Unit-Tests
node tests/stat.test.js && node tests/firm.test.js && node tests/offer.test.js && node tests/cal.test.js && node tests/sport.test.js

# RLS auf lokalem Postgres (mit Supabase-Auth-Nachbau). Ohne Postgres geht auch PGlite (npm @electric-sql/pglite) mit einem kleinen psql-Ersatz
psql -f tests/rls-prelude.sql && psql -f supabase/schema.sql && psql -f tests/rls-test.sql
```
Der Mock ersetzt `vendor/supabase.js` per Playwright-Route, die Daten liegen in Node und Realtime wird an die jeweils andere Seite gepusht.

## Design-Regeln

- Dunkles Theme, Standard-Akzent Gold `#C9AA22` (Design "gold"), weitere: aurora, ozean, rose, glut, wald, graphit, hell
- Zahlen: Manrope 800 mit `font-variant-numeric: tabular-nums` (Klasse `.dot`). **Keine Pixel-Schrift**, Stevens Frau mag die pixelige Null nicht
- Mobile-first, Bottom-Nav auf dem Handy, Sidebar ab 900 px
- Texte auf Deutsch, du-Form, **keine Gedankenstriche (—) in UI-Texten**

## Lokale Notizen

Persönliche Infos, Links und Kontext, die nicht ins öffentliche Repo gehören, stehen in `HANDOFF.local.md` (per `.gitignore` ausgeschlossen). **Zuerst lesen.**
