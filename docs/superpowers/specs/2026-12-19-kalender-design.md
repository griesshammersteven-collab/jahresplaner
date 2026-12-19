# Kalender-Widget: Design

Stand 19.12.2026. Gewählt im Gespräch:
- **Funktionen:** eigene Termine eintragen, Monatsübersicht, Google- oder iPhone-Kalender anzeigen, App-Termine im iPhone-Kalender.
- **Sichtbarkeit:** pro Termin wählbar ("nur ich" oder "gemeinsam").
- **Erinnerung:** Push vorher.

## Wozu

Termine sind heute der eine Teil des Tages, den die App nicht kennt. Das Widget bringt sie auf "Heute":
- was heute und in den nächsten Tagen ansteht,
- gemeinsame Termine mit der Partnerin (Haushalt) bzw. dem Team (Firma),
- dazu der bestehende Google- oder iPhone-Kalender, ohne alles doppelt einzutragen.

Erfolg: Ihr tragt "Elternabend Do 19 Uhr" einmal als gemeinsam ein. Beide sehen es im Widget, beide bekommen 1 Stunde vorher eine Push-Nachricht, und auf Wunsch steht es auch im iPhone-Kalender.

## Ziele (Bau-Reihenfolge)

### Stufe 1: Termine in der App

1. **Widget "Kalender"** (Typ `cal`), in Privat und Firma hinzufügbar.
   - Oben eine **Monatsübersicht** mit Punkten an Tagen mit Terminen. Ein Tipp auf einen Tag wählt ihn aus.
   - Darunter die **Termine des gewählten Tages** (Standard: der Tag, der in der App gerade aktiv ist) und eine kurze Vorschau "Nächste Termine" (bis 5, die nächsten 14 Tage).
   - Ein Knopf "+ Termin".
2. **Termin anlegen und bearbeiten** im Dialog:
   - Titel, Datum, ganztägig ja/nein, Beginn und Ende (Uhrzeit), Ort (optional).
   - **Wiederholung:** keine, täglich, wöchentlich, monatlich, jährlich, optional "bis".
   - **Erinnerung:** keine, 15 Min, 1 Std, 1 Tag vorher (ganztägig: am Vortag 18:00 bzw. am Tag 8:00).
   - **Sichtbarkeit:** "Nur ich" oder "Gemeinsam". Im Privat-Modus heißt "gemeinsam" mit dem Haushalt, im Firmen-Modus mit der Firma. Ohne Haushalt bzw. Firma gibt es nur "Nur ich".
   - Löschen mit Zwei-Tipp-Rückfrage. Bei Wiederholungen kein "nur dieses Vorkommen" in Version 1: Gelöscht wird die ganze Reihe, das Bearbeiten gilt für alle.
3. **Push-Erinnerung** über die bestehende Funktion `jp-remind`. Gemeinsame Termine erinnern jede Person, die den Termin sieht und Push eingeschaltet hat.
4. **Farben nach Quelle:** eigene Termine Akzentfarbe, gemeinsame Zweitfarbe (`--water`), importierte grau.

### Stufe 2: Google- oder iPhone-Kalender anzeigen (nur lesen)

5. Im Widget-Zahnrad: **"Kalender verbinden"**. Dort fügt man den **geheimen iCal-Link** ein (Google: Einstellungen > Kalender > "Privatadresse im iCal-Format"; iCloud: Kalender teilen > "Öffentlicher Kalender"). Mehrere Links sind möglich, jeder mit eigenem Namen.
6. Die Edge Function **`jp-ics`** holt den Link (CORS-Proxy), wertet ihn mit `npm:ical.js` aus und gibt die Vorkommen im Fenster −7 bis +60 Tage als JSON zurück. Wiederholungen, Ausnahmen und Zeitzonen übernimmt `ical.js` (`RecurExpansion`).
7. Der Client cacht das Ergebnis pro Link lokal. Er lädt neu beim Öffnen der App, wenn das letzte Laden länger als 30 Minuten her ist, und auf Knopfdruck. Importierte Termine sind nur für die Person sichtbar, werden nie in die Datenbank geschrieben und lösen keine Push-Nachricht aus.

### Stufe 3: App-Termine im iPhone- oder Google-Kalender

8. Im Widget-Zahnrad: **"In anderen Kalender übernehmen"** zeigt einen persönlichen Abo-Link `webcal://…/functions/v1/jp-cal-feed?t=<token>` mit den Knöpfen Kopieren, Teilen und "Neuen Link erzeugen" (der alte wird ungültig).
9. Die Edge Function **`jp-cal-feed`** (ohne JWT, nur Token) liefert eine ICS-Datei mit allen eigenen und gemeinsamen Terminen der Person (Haushalt und Firma). Wiederholungen gehen als `RRULE`, die Zeitzone ist `Europe/Berlin` mit `VTIMEZONE`. Importierte Termine aus Stufe 2 sind nicht dabei, damit keine Schleife entsteht.
10. Hinweis im Dialog: Wie oft das iPhone den Link neu lädt, bestimmt das iPhone (meist 15 Min bis 1 Std).

## Nicht-Ziele

- Kein Schreiben in Google oder iCloud (kein OAuth). Import ist nur lesend, Export nur per Abo-Link.
- Keine Einladungen oder Zusagen, keine Teilnehmerlisten.
- Keine Wochen- oder Tagesansicht als eigener Reiter in Version 1. Alles passiert im Widget.
- Keine Ausnahmen bei Wiederholungen ("nur dieses Vorkommen ändern") in Version 1.

## Anti-Ziele

- Ein privater Termin erscheint bei der Partnerin oder im Team, oder ein Firmen-Termin im Haushalt.
- Der geheime iCal-Link landet in einer geteilten Tabelle, im Log oder in einer Push-Nachricht.
- `jp-ics` lässt sich als offener Proxy missbrauchen (beliebige URLs, interne Adressen).
- Termine verschieben sich um eine Stunde (Sommerzeit) oder erscheinen am falschen Tag.

## Entscheidungen zum Wie

### Daten

- **Termin:** `{id, title, date: 'YYYY-MM-DD', allDay, start: 'HH:MM'|null, end: 'HH:MM'|null, loc, rep: 'none'|'daily'|'weekly'|'monthly'|'yearly', until: 'YYYY-MM-DD'|null, remind: null|15|60|1440, by, ts}`. Alle Zeiten sind Ortszeit Europe/Berlin (Wanduhr), wie im Rest der App.
- **Privat:** `jp_user_docs`, ein Doc pro Termin mit ID `e<id>` (RLS: nur die Person).
- **Gemeinsam:** `jp_hh_docs` mit `coll = 'cal'`, id = Termin-ID. Im Haushalt mit der Haushalts-ID, in der Firma mit der Firmen-ID (zweiter Store `tdb`). Die Firmen-ID ist `household_id`, es kommt keine neue Tabelle dazu.
- **Schema:** Die `coll`-Whitelist um `'cal'` erweitern, an **beiden** Stellen in `schema.sql` (`create table` und `add constraint`). Live geht das per Migration.
- **iCal-Links (Stufe 2):** in `settings.calSrc = [{id, name, url}]`. Privat, nie geteilt.
- **Abo-Token (Stufe 3):** neue Tabelle `jp_cal_feeds (user_id pk, token unique, created_at)`. RLS ist an, es gibt keine Policy für Nutzer. Zugriff nur über die RPCs:
  - `jp_cal_feed_token()` (security definer): legt ein Token an oder liefert das vorhandene.
  - `jp_cal_feed_rotate()`: erzeugt ein neues Token.

  Das Token hat 32 Byte Zufall (hex). Die Edge Function liest mit dem Service-Key.

### Client

- Neue Datei **`cal.js`** (`window.JPCal`, Node-testbar). Reine Funktionen:
  - `occurrences(events, from, to) → [{ev, date}]`: Wiederholungen aufgelöst. Monatlich am 31. fällt in kürzeren Monaten aus, jährlich am 29.02. nur in Schaltjahren, wie bei Google.
  - `dayList(occ, k)` sortiert ganztägig zuerst, dann nach Beginn.
  - `monthGrid(ym)`: Wochen ab Montag.
  - `reminderAt(ev, date) → 'YYYY-MM-DD HH:MM'|null`
  - `toICS(events, name)` für Stufe 3, damit die Feed-Function dieselbe Logik nutzt (als Kopie in der Function, wie bei `rules.ts`).
- **Termine laden:**
  - privat aus dem User-Snapshot (Zweig für `e*` in eine Map `EV`, entfernte über einen `seenE`-Abgleich wie bei den Angeboten). `body()`/`ref()` kennen `e<id>`. `EV` kommt in den Cache `jp1:<uid>`, damit Termine offline sichtbar bleiben,
  - gemeinsam aus `household/main/cal` (Haushalt-Store) und `household/main/cal` im Firmen-Store, wenn eine Firma existiert.

  Das Widget zeigt alles zusammen, egal ob Privat- oder Firmen-Modus. Es ist ein Kalender für die ganze Person.
  - Haushalt (`db`) und Firma (`tdb`) bekommen je ein eigenes Abo auf `household/main/cal` (Maps `H.cal` und `H.fcal`, beide im Cache). Das Firmen-Abo wird in `connectTeam` geschlossen und neu angelegt, wie das Abo auf `goal`.
  - Die Abos haben keinen Datumsfilter. Gemeinsame Termine sind wenige, ein Filter wäre bei Wiederholungen falsch.
- **Speichern:**
  - privat mit `save('e'+id)` (pend/busy-Guards),
  - gemeinsam per `db`/`tdb.doc('household/main/cal/'+id).set()`.

  Wechselt die Sichtbarkeit, wird **erst am neuen Ort gespeichert und danach** am alten gelöscht. Bei einem Fehler entsteht höchstens ein Duplikat, nie ein Verlust.
- **Dialog** `#calDlg` (eigener `<dialog>`, gleicher Look wie das Widget-Zahnrad). Der Scroll-Lock existiert bereits.
- **Widget-Zahnrad** mit den Bereichen "Kalender verbinden" (Stufe 2) und "In anderen Kalender übernehmen" (Stufe 3).

### Edge Functions

- **`jp-remind` erweitern:**
  - **Umbau:** Die Schleife bricht heute ab (`continue`), wenn kein Widget fällig ist. Termin-Erinnerungen bekommen einen eigenen Durchlauf pro Person, unabhängig von den Widgets.
  - Lädt pro Person mit Push-Abo nur Termine **mit `remind`**:
    - eigene: `e*` mit `data->>remind` nicht null,
    - gemeinsame: `cal`-Docs mit `remind` aller Mitgliedschaften aus `jp_members` (`kind` home **und** firm).
  - Termine, die vor heute − 1 Tag geendet haben und sich nicht wiederholen (bzw. deren `until` vorbei ist), werden übersprungen.
  - Prüft, ob `reminderAt` eines Vorkommens im 10-Minuten-Fenster liegt.
  - Dedupe über `jp_push_sent` mit `widget_id = 'ev:'+id+':'+date`.
  - Termin-IDs sind kurz (`uid()`, 8 Zeichen), damit `widget_id` und `tag` handlich bleiben.
  - Push-Text: Titel, Uhrzeit, gegebenenfalls Ort. Der Titel steht bewusst drin, auch bei gemeinsamen Terminen: Es geht nur an Personen, die den Termin ohnehin sehen.
  - **Tipp auf die Nachricht:** Der Payload bekommt `url: './#d=YYYY-MM-DD'`. `sw.js` nimmt heute bei gesetztem `tag` immer `./#w=<tag>` und muss bei Tags mit `ev:` die `url` aus dem Payload übernehmen. `route()` lernt `#d=<datum>`: `cur` auf das Datum setzen, Heute zeigen, zum Kalender-Widget springen. `sw.js` VERSION hochzählen.
- **Deploy:** `jp-ics` mit `verify_jwt: true` (der Client ruft sie mit `sb.functions.invoke`, das JWT geht automatisch mit), `jp-cal-feed` mit `verify_jwt: false` und Service-Key wie `jp-remind`. Die CSP (`connect-src https://*.supabase.co`) deckt beide ab.
- **`jp-ics`** (verify_jwt = true, nur angemeldete Nutzer):
  - Body `{url}`, nur `https://` (`webcal://` wird umgeschrieben).
  - **Host-Allowlist:** `calendar.google.com`, `*.icloud.com`, `outlook.office365.com`, `outlook.live.com`.
  - Timeout 10 s, max. 5 MB, keine Weiterleitungen auf andere Hosts.
  - Antwort `{events:[{title, date, allDay, start, end, loc}]}` im Fenster −7 bis +60 Tage, Zeiten nach Europe/Berlin umgerechnet.
  - Die URL wird nicht geloggt.
- **`jp-cal-feed`** (verify_jwt = false):
  - `?t=token` → Person bestimmen → Termine wie oben → `text/calendar`.
  - Ein falsches Token gibt 404 zurück, ohne Hinweis.
  - `Cache-Control: max-age=900`.

### Tests

- `tests/cal.test.js`:
  - Wiederholungen (wöchentlich über die Sommerzeit-Umstellung, monatlich am 31., jährlich am 29.02., `until`)
  - `reminderAt` (15 Min, 1 Tag, ganztägig)
  - `monthGrid` (Monat, der am Sonntag beginnt)
  - `toICS` (RRULE, VTIMEZONE, Escaping von Komma, Semikolon und Zeilenumbruch, Zeilen ≤ 75 Oktette)
- `rules_test.ts`: Termin-Erinnerung im Fenster, Dedupe-ID, nichts für vergangene Termine.
- RLS (PGlite): `coll 'cal'` erlaubt, Fremde sehen keine `cal`-Docs, `jp_cal_feeds` ist für Nutzer weder lesbar noch schreibbar, die RPCs liefern nur das eigene Token.
- E2E:
  - privaten Termin anlegen: die Partnerin sieht ihn nicht;
  - gemeinsamen Termin anlegen: die Partnerin sieht ihn live;
  - einen Firmen-Termin sieht der Kollege, die Partnerin nicht;
  - die Monatsübersicht zeigt einen Punkt;
  - Wiederholung wöchentlich erscheint nächste Woche;
  - Löschen;
  - Import mit gemocktem `jp-ics`: Termine erscheinen grau, nichts landet in der DB.
- **Live-Prüfung Stufe 2/3:** `jp-ics` mit einer öffentlichen Test-ICS (z.B. deutsche Feiertage von Google) und `jp-cal-feed` per `curl` (gültiges ICS, `webcal`-Abo am iPhone durch Steven).

## Dem Bauenden überlassen

Layout und Animation der Monatsübersicht, Texte der Leer-Zustände, Farbe der Tagespunkte, ob die Termin-Logik in `app.js` oder einer eigenen UI-Datei steht.

## Meine Entscheidungen (bitte prüfen)

- **Ein Kalender für alles:** Das Widget zeigt private, Haushalts-, Firmen- und importierte Termine zusammen, in beiden Modi. "Gemeinsam" richtet sich nach dem Modus, in dem du den Termin anlegst.
- **Wiederholungen ohne Einzel-Ausnahmen** in Version 1.
- **Erinnerung bei gemeinsamen Terminen** geht an alle, die ihn sehen. Die Push-Nachricht nennt den Titel.
- **Import nur lesend**, wird nicht gespeichert, keine Push-Nachrichten für importierte Termine.
- **Export als persönlicher Abo-Link**, den du jederzeit ungültig machen kannst.
