# Firmen-Modus "Vertrieb & Beratung": Design

Stand 19.12.2026. Gewählt im Gespräch: Konzept "Vertrieb & Beratung", als **Modus im Jahresplaner**, ein Konto kann **Haushalt und Firma gleichzeitig** haben, umschaltbar. Im Team wird **Aktivität geteilt, kein Geld**. **Jeder setzt seine Ziele selbst**, dazu gibt es ein gemeinsames Team-Wochenziel. **Provision pro Abschluss**, mit Betrag und Sparte.

## Wozu

Wer im Vertrieb oder in der Beratung arbeitet (Vermögensberatung, Versicherung), lebt von der Aktivität: Anrufe führen zu Terminen, Termine zu Abschlüssen, Abschlüsse zu Empfehlungen. Der Jahresplaner zählt schon Gewohnheiten, Ziele und Streaks. Der Firmen-Modus macht daraus einen Aktivitäts-Tracker für den Arbeitstag. Dazu kommen die eigene Provisionsübersicht und ein Team, das sich gegenseitig anspornt, ohne dass jemand das Einkommen der anderen sieht.

Erfolg: Man tippt morgens auf "Firma" und sieht sofort, wie viele Anrufe und Termine heute fehlen, wo man beim Monatsziel steht und wer im Team diese Woche vorne liegt.

## Ziele

1. **Umschalter Privat / Firma** im Kopf der App. Er erscheint, sobald der Firmen-Modus eingeschaltet ist (Einstellungen, auch ohne Team nutzbar). Privat bleibt alles wie heute.
2. **Vier Vertriebs-Widgets** mit selbst gesetztem Tagesziel: Anrufe, Termine, Abschlüsse, Empfehlungen. Bedienung wie der Zähler: Tipp = +1, Minus zum Korrigieren.
3. **Abschluss erfassen:** Beim +1 auf "Abschlüsse" öffnet sich ein kleines Blatt mit Betrag (optional) und Sparte. "Überspringen" zählt nur den Abschluss.
4. **Reiter "Provision"** ersetzt im Firmen-Modus den Reiter "Budget": Monatsziel mit Fortschritt, Summe, Verteilung nach Sparte, Liste der Abschlüsse im Monat (löschbar, z.B. bei Storno), Quoten der letzten 30 Tage (Termine pro Anruf, Abschlüsse pro Termin).
5. **Team ("Firma")** anlegen oder per Code beitreten, wie beim Haushalt. Im Team:
   - **Rangliste** der Woche pro Kennzahl (Anrufe, Termine, Abschlüsse, Empfehlungen), mit absoluten Zahlen und Prozent vom eigenen Ziel.
   - **Team-Wochenziel:** eine Kennzahl plus Zielwert, z.B. "20 Termine". Jedes Mitglied darf es ändern. Fortschritt ist die Summe aller Mitglieder.
6. **Heute, Score-Ring, Jahr-Heatmap und Push-Erinnerungen** folgen dem aktiven Modus. Im Firmen-Modus zählen nur die Firmen-Widgets. Erinnerungen funktionieren für die Vertriebs-Widgets wie für alle anderen.

## Nicht-Ziele

- **Kein CRM.** Keine Kundennamen, Kontakte, Notizen zu Kunden oder Freitext an Abschlüssen. Gespeichert werden nur Zahl, Betrag und Sparte. Das CRM ist ein eigenes Projekt (`docs/crm-stil-prompt.md`).
- Keine Teamleiter-Rolle, keine Rechte-Stufen.
- Keine Provisionen im Team, auch nicht als Summe oder Rang.
- Keine Team-Challenges in Version 1 (Paar-Challenges bleiben im Haushalt).
- Kein Export, keine Abrechnungs-Importe.

## Anti-Ziele (das wäre ein Fehlschlag, auch wenn es technisch läuft)

- Ein Kollege kann irgendwie einen Provisionsbetrag eines anderen sehen, auch über die Datenbank, Realtime oder den Cache.
- Der private Haushalt verändert sich: Die Partnerin sieht Firmen-Widgets, oder Haushalt-Code, Beitritt und Verlassen verhalten sich anders als heute.
- Der Wechsel Privat / Firma dauert spürbar oder verliert Eingaben.

## Entscheidungen zum Wie

### Datenmodell (Supabase, Projekt wochenkorb, nur `jp_`-Tabellen)

- **Firma = Haushalt mit `kind = 'firm'`.** `jp_households` bekommt eine Spalte `kind text not null default 'home' check (kind in ('home','firm'))`. `jp_members` bekommt dieselbe Spalte (denormalisiert, per Trigger oder RPC aus dem Haushalt gesetzt). Der eindeutige Index wird von `(user_id)` auf `(user_id, kind)` umgestellt: eine Person hat höchstens einen Haushalt und eine Firma.
- **Bestehende RPCs behalten ihre Signatur, ihr Inneres wird angepasst:** Jede Abfrage und jedes Löschen auf `jp_members` in `jp_create_household`, `jp_join_household` (Beitritt nur zu `home`-Codes), `jp_my_household`, `jp_new_join_code` und `jp_leave_household` bekommt `kind = 'home'`. Ohne das würde `jp_leave_household` auch die Firma verlassen, und `jp_my_household` liefert zwei Zeilen. Die Signaturen werden nicht erweitert, weil Postgres sonst eine Überladung anlegt.
- **Edge Function `jp-remind/index.ts`:** Die Mitgliedschafts-Abfrage für `paar`-Widgets (`maybeSingle()` auf `jp_members`) braucht `.eq('kind','home')`. Sonst wirft sie bei zwei Mitgliedschaften einen Fehler und private Paar-Erinnerungen fallen aus.
- **Ein Haushalt bleibt Pflicht** (auch einer mit nur einer Person). Das Gate bleibt, wie es ist. Die Firma kommt optional dazu.
- **Neue RPCs für die Firma:** `jp_create_team(p_name)`, `jp_join_team(p_code)`, `jp_my_team()`, `jp_new_team_code()`, `jp_leave_team()`. Sie spiegeln die Haushalts-RPCs. Ein Code aus `jp_join_team` trifft nur `firm`-Haushalte und umgekehrt. **Max. 20 Mitglieder** pro Firma (meine Wahl; Haushalt bleibt bei 6).
- **Geteilte Firmendaten liegen in `jp_hh_docs`** mit `household_id = <Firma>`. RLS (`jp_is_member`) gilt unverändert. Erlaubte `coll` um `'goal'` erweitern. Verwendet werden:
  - `stat/<uid>_<datum>`: wie heute, `{uid, name, date, w:{calls|appts|deals|refs:{n, p, t}}}`. `n` ist die absolute Tageszahl, `p` der Anteil am eigenen Tagesziel, `t` ein Kurztext nur aus Zahlen. **Nie Beträge.**
  - **Wochenwert** = Summe der Tages-`n` von Montag bis Sonntag. Prozent der Woche = Summe / (aktuelles Tagesziel × 5), denn Vertrieb rechnet in Arbeitstagen. Die Rangliste sortiert nach der Summe.
  - `goal/week`: `{kpi, target}`. Es gilt dauerhaft, bis jemand es ändert. Bei gleichzeitigen Änderungen gewinnt die letzte. `updated_by` setzt der Trigger.
- **Strikte Trennung der Stats:** Der Haushalts-Stat (`household/main/stat` im Haushalts-Store) enthält nur private Widgets (ohne `m:'f'`). Der Firmen-Stat im Firmen-Store enthält nur die vier Vertriebs-Typen. `writeStat`, `statHook` und `unshare` bekommen dafür eine Modus-Weiche. Die Partnerin sieht nie Firmenzahlen, Kollegen nie private.
- **Private Daten bleiben in `jp_user_docs`:**
  - Settings: `firm: {on, goal (Monatsziel in €), sparten:[{k,t}]}`. Die Firmen-Widgets stehen in derselben `widgets[]`-Liste wie die privaten, mit dem Feld `m: 'f'`. Fehlt `m`, ist ein Widget privat. So sieht die Edge Function `jp-remind` die Firmen-Widgets ohne Umbau des Lesepfads.
  - Tagesdoc `d<YYYY-MM-DD>`: Zähler unter `c{widgetId}` wie beim Zähler-Widget. Abschlüsse zusätzlich als `deals: [{a, s, ts}]` (Betrag in €, Sparte, Zeitstempel). Die Anzahl Abschlüsse ist `c{id}`. Ein Abschluss ohne Betrag erhöht nur den Zähler. Es gilt immer: Zähler ≥ Anzahl `deals`. Wird ein Abschluss aus der Provisionsliste gelöscht, sinkt auch der Zähler. Fällt der Zähler per Minus unter die Anzahl `deals`, wird der jüngste Eintrag entfernt. Vorher gibt es eine Rückfrage per Zwei-Tipp, wie beim Löschen von Buchungen.
- **Standard-Sparten** (editierbar): Altersvorsorge, Vermögensaufbau, Sachversicherung, Kranken & Leben, Baufinanzierung, Sonstiges.

### Client

- Neue Widget-Typen `calls`, `appts`, `deals`, `refs` in `WT`, je einmal pro Person, Standardziele 20 / 4 / 1 / 2 pro Tag. Sie verhalten sich wie `counter` (Schritt 1) und sind nur im Firmen-Modus wählbar. Im Firmen-Modus ist daneben nur `counter` erlaubt (eigene Kennzahlen, Daten schon pro Widget getrennt unter `c{id}`). `focus`, `check` und `note` speichern im Tagesdoc nur je ein Feld und würden private Inhalte zeigen, deshalb bleiben sie privat. Beim Einschalten des Modus werden die vier Vertriebs-Widgets mit `m:'f'` angelegt.
- Aktiver Modus pro Gerät in `localStorage['jp-mode']` (`p` / `f`). `score()`, Heute, Jahr und Wochenbalken filtern `S.widgets` nach Modus.
- Ein **zweiter Store** `JPStore.makeDb(sb, uid, teamId)` für die Firma. `store.js` braucht dafür zwei kleine Änderungen:
  - Der Realtime-Kanalname bekommt die Haushalts-ID: `'jp-' + uid + '-' + hh`.
  - Ein Optionsparameter schaltet das Abo auf `jp_user_docs` ab, damit die Firmen-Instanz nur `jp_hh_docs` ihrer Firma hört.

  Die Pfade `household/main/stat|goal/...` funktionieren unverändert. Die `coll`-Whitelist (Check-Constraint) bekommt `'goal'`. Firmen-Stats und Ziel kommen in den lokalen Cache unter eigenen Schlüsseln (z.B. `H.fst`, `H.fgoal`, `TMI` für die Team-Info) im selben `jp1:<uid>`-Eintrag.
- `stat.js` bekommt eine eigene Funktion `firmStatOf(widgets, D, k)` für die vier Typen. Sie teilt ohne `share`-Schalter, weil Aktivität im Team immer sichtbar ist, und gibt nie Beträge zurück. `statOf` ignoriert Widgets mit `m:'f'`.
- **Bekannte Grenze:** RLS prüft den Inhalt der Stat-Docs nicht. Dass keine Beträge geteilt werden, sichert der Client-Code, und der Test pinnt das fest. Ein Mitglied könnte technisch fremde Stat-Docs überschreiben, genau wie heute im Haushalt.
- Der Firmen-Bereich in den Einstellungen folgt dem Haushalts-Block: Name, Mitgliederzahl, Code teilen/kopieren/neu, verlassen, Modus an/aus.
- `supabase/functions/jp-remind/rules.ts` um die vier Typen ergänzen (Kopie der Logik in app.js, wie bisher).

### Darstellung

- Gleiche Designs und Bausteine wie bisher, keine neue Farbe nötig. Der Umschalter ist ein Segment-Schalter aus zwei Chips im Seitenkopf.
- Rangliste als Karte auf Heute (nur mit Team): Reiter pro Kennzahl, Zeilen mit Platz, Name, Zahl, kleiner Fortschrittsbalken. Die eigene Zeile ist hervorgehoben.
- Team-Wochenziel als Karte über der Rangliste, mit großer Zahl und Balken.
- Texte deutsch, du-Form, keine Gedankenstriche.

### Tests (Pflicht, wie im Projekt üblich)

- `tests/stat.test.js`: Vertriebs-Typen liefern `n/p/t`. **Kein Feld mit Betrag**, auch wenn `deals` Beträge enthält.
- `tests/rls-test.sql`:
  - Nicht-Mitglieder sehen keine Firmendaten.
  - Ein Firmen-Code tritt keinem Haushalt bei, ein Haushalts-Code keiner Firma.
  - Haushalt und Firma gleichzeitig sind erlaubt, zwei Firmen nicht.
  - Die bestehenden Haushalts-Tests bleiben grün.
- `rules_test.ts`: Erinnerung für die vier Typen.
- E2E (`tests/e2e/run.js`, Mock erweitern):
  - Modus einschalten, umschalten, Werte bleiben getrennt.
  - Abschluss mit Betrag landet im Provisions-Reiter, Löschen senkt den Zähler.
  - Zwei Nutzer in einer Firma sehen sich in der Rangliste, aber nicht die Beträge.
  - Team-Wochenziel ändern wird beim anderen sichtbar.
  - Die Haushalts-Abläufe von heute bleiben grün.

## Dem Bauenden überlassen

Genaue Platzierung und Animation der Karten, Formulierungen der Leer-Zustände, Aufteilung des Codes (eigene Datei `firm.js` oder in app.js), Migration als eine oder mehrere Migrationen, solange `supabase/schema.sql` idempotent bleibt.

## Meine Entscheidungen (bitte prüfen)

- Max. 20 Mitglieder pro Firma.
- Standardziele 20 Anrufe, 4 Termine, 1 Abschluss, 2 Empfehlungen pro Tag.
- Standard-Sparten wie oben.
- Rangliste nach Wochensumme, nicht nach Prozent vom Ziel.
- Firmen-Modus ist auch ohne Team nutzbar (dann ohne Rangliste und Teamziel). Ein Haushalt bleibt Pflicht.
- Fokus, Checkliste und Notiz gibt es nur privat. Im Firmen-Modus gibt es die vier Kennzahlen plus eigene Zähler.
- Wochen-Prozent rechnet mit 5 Arbeitstagen.
- Minus am Abschluss-Zähler entfernt den jüngsten Provisions-Eintrag, wenn nötig (mit Zwei-Tipp-Rückfrage).
- Team-Wochenziel gilt dauerhaft, die letzte Änderung gewinnt.
- Firma technisch als Haushalt mit `kind = 'firm'` statt eigener Tabellen. Das gibt weniger neuen Code, und RLS und Sync laufen unverändert.
