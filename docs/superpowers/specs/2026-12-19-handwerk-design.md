# Branche "Handwerk & Einzelunternehmer" mit Angebotsrechner: Design

Stand 19.12.2026. Baut auf dem Firmen-Modus auf (`2026-12-19-vertrieb-design.md`, live seit f0eeb8d).

Gewählt im Gespräch:
- Die Variante ist eine **Branche im Firmen-Modus**. Der Umschalter bleibt Privat / Firma.
- Widgets: **Angebote & Nachfassen, Arbeitsstunden, Umsatz & Aufträge, Fokus & Büro-Checkliste**.
- Der Rechner kann **Positionen und Kalkulation, PDF mit Briefkopf, Status und Nachfassen, einen Leistungskatalog**.
- Angebote mit Kundendaten sind **nur für die Person selbst** sichtbar.

## Wozu

Kleine Handwerksbetriebe und Einzelunternehmer (Elektriker, Maler, Fotograf, Coach) schreiben Angebote oft abends in Word oder auf Papier und vergessen nachzufassen. In der App gehen Angebot und Tagesplanung zusammen:
- Das Angebot ist in zwei Minuten auf dem Handy kalkuliert und als PDF beim Kunden.
- Die App erinnert ans Nachfassen.
- Die angenommenen Angebote ergeben den Umsatz des Monats.

Erfolg: Ein Elektriker erstellt nach dem Vor-Ort-Termin im Auto ein Angebot aus seinem Leistungskatalog und schickt das PDF per WhatsApp. Drei Tage später erinnert ihn die App ans Nachfassen. Wenn der Kunde zusagt, steht der Betrag im Monatsumsatz.

## Ziele

1. **Branche wählen** in den Einstellungen (Firma-Bereich): "Vertrieb & Beratung" oder "Handwerk & Einzelunternehmer". Die Branche bestimmt die Firmen-Widgets und den zweiten Reiter (Provision bzw. Angebote). Ein Wechsel löscht nichts.
2. **Widgets der Branche Handwerk:**
   - **Angebote & Nachfassen:** Zahl offener Angebote und Liste der heute fälligen Nachfass-Termine mit Tipp "Nachgefasst" (neues Datum +3 Tage oder Status setzen).
   - **Arbeitsstunden:** Stunden des Tages in 0,25-h-Schritten, dazu Wochensumme und Wochenziel.
   - **Umsatz & Aufträge:** angenommene Angebote im Monat (netto) gegen das Monatsziel, dazu die Zahl der Aufträge.
   - **Fokus:** wie der private, aber mit eigenen Daten.
   - **Büro-Checkliste:** eine `check`-Liste mit Vorschlägen wie Rechnungen schreiben, Material bestellen, Rückrufe.
3. **Reiter "Angebote"** (ersetzt im Handwerk "Provision"):
   - Liste mit Filter nach Status: Entwurf, verschickt, angenommen, abgelehnt. Jede Zeile zeigt Nummer, Kunde, Betrag und das nächste Nachfass-Datum.
   - Editor für neue Angebote und Bearbeiten.
   - Leistungskatalog.
   - Briefkopf.
4. **Angebotsrechner (Editor):**
   - **Kunde:** Name, Anschrift, optional E-Mail und Telefon.
   - **Positionen:** Bezeichnung, Menge, Einheit (Stk, h, m, m², pauschal), Einzelpreis netto. Typ "Lohn", "Material" oder "Sonstiges".
   - **Kalkulationshilfen:** Lohn-Positionen bekommen den Standard-Stundensatz aus dem Briefkopf, Material einen Aufschlag in % auf den Einkaufspreis, Anfahrt als Pauschale per Knopf.
   - **Rabatt** in % auf die Nettosumme.
   - **Steuer:** 19 %, 7 % oder Kleinunternehmer nach § 19 UStG (dann keine MwSt, dafür der Pflichthinweis auf dem PDF).
   - **Live-Summe:** netto, MwSt, brutto.
   - **Angebotsnummer** automatisch, Format `A-JJJJ-NNN`, pro Person und Jahr fortlaufend.
   - **Weitere Felder:** Gültig bis (Standard 30 Tage), Einleitungs- und Schlusstext mit Vorlage.
   - **Positionen aus dem Leistungskatalog** einfügen. Eine Position aus einem Angebot lässt sich in den Katalog übernehmen.
5. **PDF mit Briefkopf:**
   - Druckansicht (A4) mit Logo, Firmenname, Anschrift, Kontakt, Steuernummer oder USt-IdNr., Bankverbindung, Kundenanschrift, Nummer, Datum, Gültigkeit, Positionstabelle, Summen und Texten.
   - "Als PDF teilen" öffnet den Druckdialog des Systems. Auf iPhone und Android lässt sich das Ergebnis dort als PDF sichern oder teilen.
6. **Status und Nachfassen:**
   - Status setzen per Tipp.
   - "Verschickt" setzt automatisch ein Nachfass-Datum (+3 Tage, änderbar).
   - Die Push-Erinnerung des Widgets "Angebote & Nachfassen" (Uhrzeit wie bei allen Widgets) nennt die Zahl der heute fälligen Angebote.
7. **Team in der Branche Handwerk:**
   - Rangliste und Wochenziel wie im Vertrieb, aber mit den Kennzahlen **Arbeitsstunden, verschickte Angebote, gewonnene Aufträge**.
   - Nur Zählwerte, nie Beträge, Kundennamen oder Positionen.

## Nicht-Ziele

- **Keine Rechnungen**, keine Buchhaltung, kein DATEV- oder XRechnungs-Export. Ein Angebot ist kein steuerliches Dokument.
- Keine Angebote, die das Team gemeinsam bearbeitet (Kundendaten bleiben privat).
- Kein Versand aus der App heraus (kein eigener Mailserver). Geteilt wird über das Teilen-Menü des Systems.
- Keine Material-Datenbank von Großhändlern, keine Online-Unterschrift des Kunden.

## Anti-Ziele

- Kundendaten (Name, Adresse, Positionen, Beträge) landen in irgendeiner Team-Tabelle oder im Haushalt.
- Das PDF sieht unprofessionell aus. Ein Handwerker würde es so nicht an Kunden schicken: abgeschnittene Tabelle, falsche Summen, fehlender § 19-Hinweis.
- Rundungsfehler bei den Summen. Gerundet wird pro Position auf Cent, die MwSt auf die Nettosumme.

## Entscheidungen zum Wie

### Daten (alles in `jp_user_docs`, RLS: nur die Person selbst)

- **`settings.firm`** bekommt:
  - `branch: 'sales' | 'craft'` (Standard `'sales'`, damit sich für bestehende Nutzer nichts ändert)
  - `biz: {name, street, zip, city, phone, mail, web, taxId, iban, bank, rate (Stundensatz netto), markup (Material-Aufschlag %), travel (Anfahrt-Pauschale), tax: 19|7|0, intro, outro, validDays, followDays}`
  - `goalRev` (Umsatzziel pro Monat), `goalHours` (Wochenstunden)
- **Angebote** als eigene Docs `o<id>`:
  - Inhalt: `{id, no, year, seq, status: 'draft'|'sent'|'won'|'lost', created, sent, decided, follow, valid, customer:{name, street, zip, city, mail, phone}, items:[{t, qty, unit, price, kind:'labor'|'material'|'other', cost?}], discount, tax, intro, outro}`
  - Pro Angebot ein Doc, damit Sync und Konflikte pro Angebot laufen.
  - Die vorhandene Pfad-Regel `^[A-Za-z0-9_:.-]{1,64}$` passt.
- **Leistungskatalog** als Doc `katalog`: `{items:[{id, t, unit, price, kind}]}`.
- **Logo** als Doc `logo`: `{data: 'data:image/...'}`, beim Hochladen per Canvas auf max. 400 px Breite verkleinert und als JPEG oder PNG **unter 40 KB** gespeichert. Grund: Der User-Snapshot lädt bei jedem Refresh (Realtime, alle 30 s) alle Docs der Person neu. Die CSP erlaubt `img-src data:`.
- **Tagesdoc:**
  - Arbeitsstunden als `c{widgetId}` in Viertelstunden-Schritten (Zahl in Stunden).
  - Firmen-Fokus als `ffocus[]` (eigenes Feld, damit private Aufgaben nicht im Betrieb erscheinen).
  - Die Büro-Checkliste nutzt `checks` mit eigenen Item-Keys (`uid()`), es gibt keine Kollision mit privaten Punkten.
- **Umsatz und Aufträge** werden aus den Angeboten gerechnet: Status `won`, `decided` im Monat, Nettosumme nach Rabatt. Es wird nichts doppelt gespeichert.
- **Ziele ohne Team:** `goalRev` (Monat) und `goalHours` (Woche) liegen in `settings.firm` und wirken immer, auch für Einzelunternehmer ohne Firma. Team-Wochenziel und Rangliste erscheinen nur mit Team, wie im Vertrieb.
- **Laden im Client:** Die Verzweigung im User-Snapshot (`connect()`) bekommt Zweige für `o*` (in eine neue Map `O`), `katalog` und `logo`. `body()` und `ref()` kennen `o<id>`, damit `save('o'+id)` mit den bestehenden `pend`/`busy`-Guards arbeitet. Gelöschte Angebote: Doc löschen und aus `O` entfernen. Der Snapshot entfernt `o*`-Einträge, die nicht mehr kommen, wie bei `plog`.
- **Team-Stats** (Branche Handwerk): `firmStatOf` lernt die Typen:
  - `hours`: Tagesstunden
  - `offers`: am Tag verschickte Angebote
  - `orders`: am Tag gewonnene Aufträge

  Die Werte sind nur `{n,p,t,g}`, alles Anzahlen bzw. Stunden. Das Umsatzziel und Beträge erscheinen nie im Team.
  - Für `offers` und `orders` bekommt `firmStatOf(widgets, D, k, offers)` die Angebotsliste als vierten, optionalen Parameter. `offers` = Angebote mit `sent` am Tag k, `orders` = Status `won` mit `decided` am Tag k. Beide sind aus dem aktuellen Stand gerechnet: Wird ein Status zurückgesetzt, sinkt die Zahl dieses Tages.
  - Nach jedem Speichern eines Angebots werden die Stat-Docs der betroffenen Tage neu geschrieben (alte und neue `sent`- bzw. `decided`-Daten). Auch vergangene Tage dieser Woche ändern sich damit rückwirkend, das ist gewollt.

### Client

- Neue Datei **`offer.js`** (`window.JPOffer`, Node-testbar). Reine Funktionen:
  - `lineTotal(item)`
  - `totals(offer)`: `{net, discount, netAfter, tax, gross}` in Cent-genauer Rundung
  - `nextNo(offers, year)`
  - `materialPrice(cost, markup)`
  - `followDue(offers, today)`
  - `monthRevenue(offers, ym)`
  - `countByDay(offers, field, k)`
- Neue Widget-Typen mit Branche: `hours`, `offers` (Angebote & Nachfassen), `revenue` (Umsatz & Aufträge), `ffocus` (Fokus Firma). Jeder Typ braucht einen Eintrag in `WT`, `wScore` und `rules.ts`.
  - Score: `hours` ist Stunden / Tagesanteil des Wochenziels (Wochenziel / 5). `offers` ist erledigt, wenn heute nichts mehr nachzufassen ist. `revenue` und `ffocus` (wie `focus`) zählen wie gewohnt bzw. gar nicht (`revenue` mit `sc:false`).
  - `ffocus` bekommt eigene Handler neben den `focus`-Handlern (Eingabe, Haken, Coach-Info). Dazu ein `check` mit `m:'f'` und Büro-Vorschlägen.
- `modeW()` filtert im Firmen-Modus zusätzlich nach Branche:
  - Vertriebs-Typen (`calls`, `appts`, `deals`, `refs`) nur bei `sales`.
  - Handwerk-Typen nur bei `craft`.
  - `counter`, `check` und `ffocus` mit `m:'f'` in beiden Branchen.
- Beim ersten Wechsel auf `craft` werden die Handwerk-Widgets angelegt.
- Reiter **`#angebote`** (Nav-Eintrag "Angebote", Icon Dokument). Er ersetzt im Firmen-Modus bei `craft` den Eintrag "Provision".
- **Editor:** eigene Ansicht innerhalb des Reiters (`#angebote/<id>`), kein Dialog, weil auf dem Handy viel getippt wird. Die Summenleiste bleibt unten fixiert sichtbar. Gespeichert wird automatisch mit Debounce, wie bei den Tagesdaten.
  - Wichtig: `render()` wird beim Tippen verschoben (`typing()`-Guard). Die Live-Summe und die Zeilensummen werden deshalb **direkt per DOM** aktualisiert, nicht über `render()`. Neu gezeichnet wird der Editor nur bei strukturellen Änderungen (Position hinzufügen oder entfernen, Status) oder wenn kein Feld fokussiert ist.
  - Ein Snapshot von einem anderen Gerät überschreibt ein Angebot nicht, solange es lokal `pend`/`busy` ist.
- **PDF:** eine versteckte `<section id="print">`, die beim Drucken als einzige sichtbar ist (`@media print`, A4, schwarz auf weiß, unabhängig vom App-Design). Dazu `window.print()`. Es kommt keine PDF-Bibliothek dazu.
- **Erinnerung:** `rules.ts` lernt `offers` ("2 Angebote heute nachfassen."). Die Nachricht nennt **nur die Anzahl**, keine Namen oder Beträge, weil sie auf dem Sperrbildschirm steht. Dafür lädt `index.ts` die Angebote der Person (`id like 'o%'`), nur wenn ein fälliges `offers`-Widget existiert. Wie bisher geht höchstens eine Erinnerung pro Widget und Tag raus (`jp_push_sent`).
- **Nachfassen:** Die Buttons am fälligen Angebot sind "Nachgefasst" (follow + `followDays`, beliebig oft), "Angenommen" und "Abgelehnt". Ein Angebot nach Ablauf der Gültigkeit bleibt "verschickt" und wird in der Liste als "abgelaufen" markiert.
- Texte deutsch, du-Form, keine Gedankenstriche. Beträge mit `eur()`, Mengen mit Komma.

### Tests

- `tests/offer.test.js`:
  - Summen mit Rundung (z.B. 3 × 33,33 €, Rabatt 5 %, 19 %)
  - § 19 ohne MwSt
  - Material-Aufschlag
  - Nummernfolge über den Jahreswechsel
  - fällige Nachfass-Termine
  - Monatsumsatz nur `won`
- `tests/stat.test.js`: Handwerk-Typen ohne Beträge oder Kundennamen.
- `rules_test.ts`: Nachfass-Erinnerung.
- E2E:
  - Branche wechseln, Widgets wechseln.
  - Angebot aus dem Katalog erstellen, Summe prüfen, PDF-Ansicht enthält Briefkopf, Positionen und § 19-Hinweis.
  - Status verschickt setzt das Nachfass-Datum, das Widget zeigt es am Fälligkeitstag.
  - Angenommen ergibt Umsatz im Widget.
  - Team-Doc enthält weder Kundennamen noch Beträge.
  - Bestehende Abläufe bleiben grün.

## Dem Bauenden überlassen

Layout des Editors, Animationen, Formulierung der Vorlagetexte, Platzierung des Katalog-Pickers, Aufteilung von app.js (eigene Datei für Render-Code der Angebote erlaubt).

## Meine Entscheidungen (bitte prüfen)

- **PDF über den Druckdialog** statt einer PDF-Bibliothek. Funktioniert auf iPhone ("Teilen" im Druckdialog), Android und Desktop ohne zusätzlichen Code. Nachteil: Das PDF entsteht im Systemdialog, nicht mit einem Tipp.
- **Nachfassen Standard +3 Tage**, **Gültigkeit 30 Tage**, Nummern `A-2027-001`.
- **Fokus in der Firma mit eigenem Feld** (`ffocus`). Notiz gibt es in der Firma nicht.
- **Team-Kennzahlen im Handwerk:** Stunden, verschickte Angebote, gewonnene Aufträge.
- **Push zum Nachfassen nennt nur die Anzahl**, keine Namen (Sperrbildschirm).
- **Ziele für Stunden und Umsatz** liegen privat in den Einstellungen und funktionieren ohne Team.
- **Logo höchstens 40 KB**, damit der Sync schlank bleibt.
