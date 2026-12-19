# Projekt: Jahresplaner (PWA für Steven und seine Frau)

Persönlicher Jahresplaner als installierbare Web-App: Tages-Widgets (Schlaf, Wasser, Training, Fokus, Gewohnheit, Streak, Supplements, Notiz, eigene Checklisten und Zähler), Haushaltsbudget, eigene Challenges mit Joker-System, Paar-Challenges, Jahres-Heatmap, 8 Designs.
Nutzung privat zu zweit: jede Person hat ein eigenes Konto, beide teilen sich einen "Haushalt".

## Stand (19.12.2026)

**Fertig und getestet:**
- Code komplett, 2 Commits auf `main` (lokal, noch nicht gepusht)
- E2E-Test gegen Supabase-Mock: 19/19 grün (`tests/e2e/run.js`)
- RLS-Test auf lokalem Postgres 16: Fremde sehen nichts, anon darf nichts (`tests/rls-test.sql`)
- **Supabase live eingerichtet** im Projekt `wochenkorb`: `supabase/schema.sql` ist ausgeführt, Tabellen, RLS, RPCs und Realtime-Publikation per SQL verifiziert. Danach separat angewendet: Migration `jp_revoke_internal_funcs` (ist auch in schema.sql nachgezogen).

**Offen, in dieser Reihenfolge:**
1. GitHub-Repo `griesshammersteven-collab/jahresplaner` anlegen bzw. prüfen. Es muss **Public** sein (GitHub Pages bei privaten Repos nur mit Pro). Die Cloud-Session konnte es nicht sehen: entweder privat, nicht angelegt oder Claude-GitHub-App ohne Zugriff.
2. `git remote add origin https://github.com/griesshammersteven-collab/jahresplaner.git && git push -u origin main`
3. GitHub Pages aktivieren: Settings → Pages → Deploy from branch → `main` / root. Ergebnis: https://griesshammersteven-collab.github.io/jahresplaner/
4. Prüfen, ob in Supabase (wochenkorb) unter Authentication → URL Configuration → Redirect URLs die Pages-URL oben eingetragen ist (Steven sagt ja, nicht verifiziert).
5. **Live-Test gegen echtes Supabase**, bisher nur gegen Mock getestet! Ablauf: Konto erstellen → Bestätigungs-Mail → Login → Haushalt anlegen → Code → zweites Konto tritt bei → Buchung und Paar-Challenge in beiden Browsern prüfen. Besonders prüfen:
   - Realtime-Events kommen an (Filter `household_id=eq.<id>` auf `jp_hh_docs`)
   - Filter `data->>date` mit `gte/lte` in PostgREST funktioniert (Budget-Buchungen pro Jahr)
   - Upsert auf zusammengesetzte Primary Keys klappt
   - Landet die Bestätigungs-Mail wieder in der App (detectSessionInUrl, Hash-Routing)?
6. Aufs Handy installieren (iPhone Safari → Teilen → Zum Home-Bildschirm), mit Frau einrichten.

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

- Privat: alles in `jp_user_docs` (RLS `user_id = auth.uid()`)
- Geteilt: `jp_hh_docs` (RLS `jp_is_member(household_id)`), `updated_by` setzt ein Trigger
- Haushalt nur per RPC: `jp_create_household(p_name)`, `jp_join_household(p_code)`, `jp_my_household()`, `jp_new_join_code()`, `jp_leave_household()`. Eine Person = ein Haushalt, max. 6 Mitglieder, Join-Code 48 Bit (`XXXX-XXXX-XXXX`)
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

# RLS auf lokalem Postgres (mit Supabase-Auth-Nachbau)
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
