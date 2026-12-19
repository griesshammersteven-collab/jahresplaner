# Vergleich im Widget: Steven und Stephanie

Stand: 19.12.2026 · Status: Entwurf zur Freigabe

## Warum

Steven und Stephanie wollen sich gegenseitig motivieren: In einem Widget sehen, wie weit beide heute sind. Stevens Bild: "im Wasserglas links ich, rechts Stephanie".

## Ziele

- Im Zahnrad jedes vergleichbaren Widgets ein Schalter **"Mit Partnerin/Partner vergleichen"** (Text nutzt den Namen der anderen Person, z.B. "Mit Stephanie vergleichen"). Standard: **aus**.
- Haben **beide** den Schalter beim selben Widget-Typ an, zeigt das Widget unter dem eigenen Inhalt einen Vergleich: **links du, rechts die andere Person**, jeweils Name, Fortschritt in **Prozent vom eigenen Ziel** und der echte Wert klein darunter (z.B. "2,25 von 3 l").
- Beim Wasser-Widget sind es zwei kleine Gläser nebeneinander (Füllhöhe = Prozent). Bei den anderen Typen zwei Fortschrittsbalken oder Ringe im bestehenden Design.
- Der Vergleich gilt für den Tag, der gerade angezeigt wird (auch beim Blättern zu früheren Tagen).
- Änderungen der anderen Person kommen live an (bestehender Realtime-Sync).

## Nicht-Ziele

- Vergleich für eigene Checklisten, Zähler, Notiz, Budget, Streak, Paar-Challenges (Paar ist schon gemeinsam).
- Ranglisten, Punkte, Siegeranzeige.
- Vergleich mit mehr als einer Person (Haushalt kann bis 6 haben; angezeigt wird die erste andere Person, die teilt).


## Anti-Ziele

- Texte landen beim Partner: Notiz, Fokus-Aufgaben, Namen von Checklisten-Punkten oder Supplements. Geteilt werden **nur Zahlen** und ein fertiger Kurztext aus Zahlen ("3 von 5", "2,25 von 3 l").
- Irgendetwas wird geteilt, solange der eigene Schalter aus ist.
- Die privaten Tagesdaten (`jp_user_docs`) werden für den Partner lesbar gemacht.

## Randbedingungen

- Statische PWA ohne Build, Vanilla JS, bestehende Muster in `app.js`/`store.js` nutzen.
- Supabase-Projekt wochenkorb, nur `jp_`-Objekte; Schema idempotent in `supabase/schema.sql` nachziehen und per Migration anwenden.
- `sw.js` `VERSION` hochzählen.
- UI-Texte deutsch, du-Form, keine Gedankenstriche; Zahlen mit Klasse `.dot` (Manrope tabular-nums). Mobile-first.
- Für Gestaltung die Design-Skills aus Stevens globaler CLAUDE.md nutzen (impeccable/taste), passend zum bestehenden Glas-Look und allen 8 Designs.

## Was entschieden ist

### Vergleichbare Widgets und ihr Maß (Claudes Entscheidung)

Verglichen wird die Hauptgröße des Widgets, Checklisten innerhalb der Widgets zählen nicht mit.

| Typ | Prozent | Kurztext |
|---|---|---|
| `water` | getrunken / Tagesziel | "2,25 von 3 l" |
| `sleep` | Schlafstunden / Schlafziel | "6:45 von 7:30 h" |
| `move` | Einheiten diese Woche / Ziel pro Woche | "2 von 3 diese Woche" |
| `focus` | erledigte / Anzahl Fokus-Aufgaben | "2 von 3" |
| `habit` | Tage diese Woche / Ziel pro Woche | "4 von 7 diese Woche" |
| `supps` | genommene / alle Supplements | "2 von 3" |

Prozent wird auf 0 bis 100 % begrenzt. Vergleich nach **Widget-Typ**, nicht nach Widget-ID.

### Datenfluss

- **Schalter** liegt im Widget-Objekt in `settings.widgets[]` als `share: true` (fehlend = aus).
- **Geteilter Tageswert:** neues Dokument im Haushalt, Pfad `household/main/stat/<uid>_<YYYY-MM-DD>` → Tabelle `jp_hh_docs`, `coll = 'stat'`. Inhalt:
  `{ uid, name, date, w: { water: { p: 0.75, t: "2,25 von 3 l" }, … } }`
  Nur Typen mit `share: true` stehen in `w`. Kein Text außer `name` und den Kurztexten.
- **Schreiben:** Jedes Mal, wenn ein Tagesdokument `d<datum>` oder `settings` gespeichert wird, berechnet die App den Stat für diesen Tag neu und schreibt ihn (gleiche Debounce-/Guard-Logik wie bei anderen Haushalts-Docs). Wird ein Schalter ausgeschaltet, verschwindet der Typ aus allen eigenen Stat-Dokumenten (siehe unten).
- **Lesen:** Abo auf `household/main/stat` mit Filter `date` im angezeigten Jahr (Muster wie `subTx`). Vergleich zeigen, wenn eigenes Widget `share: true` **und** ein fremder Stat für den angezeigten Tag diesen Typ enthält.
- **Schema:** Check-Constraint von `jp_hh_docs.coll` um `'stat'` erweitern. RLS bleibt (Haushaltsmitglieder lesen/schreiben). Realtime läuft schon über `jp_hh_docs`.
- **Ohne Haushalt / offline:** kein Vergleich, kein Fehler.

### Darstellung

- Vergleichsblock unten im Widget-Karte, kompakt (Handy zuerst): zwei Spalten, links "Du", rechts der Name der anderen Person.
- Wasser: zwei kleine Gläser mit Füllstand. Andere Typen: zwei schmale Balken oder Ringe, im Akzent des aktiven Designs; die andere Person in einer zweiten, ruhigeren Farbe.
- Hat nur die eigene Seite den Schalter an: kleiner Hinweis "Stephanie teilt das noch nicht" (einmal pro Widget, dezent).
- Barrierefreiheit: Vergleich hat einen Textersatz ("Du 75 %, Stephanie 50 %").

## Entscheidungen nach Builder-Check (Claudes Entscheidung, von Steven zu prüfen)

- **Noch nichts eingetragen:** Die App schreibt den Stat für heute auch einmal beim Start und nach dem ersten Sync, nicht nur beim Speichern. "Teilt" wird am **neuesten** Stat-Dokument der anderen Person entschieden (egal welcher Tag). Teilt sie den Typ, hat aber für den angezeigten Tag keinen Stat, steht sie bei **0 %** mit "noch nichts eingetragen". Der Hinweis "teilt das noch nicht" kommt nur, wenn ihr neuester Stat den Typ nicht enthält.
- **Wochenwerte (`move`, `habit`):** Der Stat eines Tages zählt **Montag bis zu diesem Tag**. Beim Speichern eines Tages werden die Stats dieses Tages und der späteren Tage derselben Woche bis heute neu geschrieben (höchstens 7).
- **Ausschalten:** Schaltet jemand den Vergleich für einen Typ aus, entfernt die App diesen Typ aus **allen eigenen** Stat-Dokumenten (nicht nur heute). So ist nach dem Ausschalten wirklich nichts mehr davon sichtbar. Der Punkt "vergangene Tage bleiben" unter Nicht-Ziele entfällt damit.

## Dem Builder überlassen

- Genaue Gestaltung der Gläser/Balken im Rahmen oben.
- Wo genau die Stat-Berechnung im Code sitzt (bestehende Helfer wie `wml`, `hours`, `fmtH` wiederverwenden).

## Prüfung

- E2E (Mock, zwei Browser): beide schalten Wasser-Vergleich an, Steven trinkt 2 Gläser, Lisa 1 → bei beiden erscheint der Vergleich mit richtigen Prozenten, live. Schaltet Lisa aus, verschwindet der Vergleich bei Steven. Notiz/Fokus-Texte stehen nie im `stat`-Dokument.
- RLS: `stat` für Fremde unsichtbar (bestehende Regel, kurz live gegenprüfen).
