# Sport-Reiter (Hometrainer)

Stand: 19.12.2026 · Status: Entwurf zur Freigabe
Persönliche Vorgaben der Nutzer (Gesundheit, Umfang) stehen **nicht** hier, sondern lokal in `HANDOFF.local.md`. Dieses Dokument beschreibt nur, wie die App mit solchen Angaben umgeht.

## Warum

Beide wollen 2027 wieder trainieren, zuhause und ohne Geräte: Rücken stärken, Körperfett verlieren, Kraft aufbauen. Die App soll einen passenden Plan machen und durch jede Einheit führen, wie bekannte Trainings-Apps (Programme in Wochen, geführter Player, Anpassung nach Feedback), aber privat, offline und im eigenen Design.

## Ziele

- Neuer Reiter **Sport** (`#sport`) in Bottom-Nav und Sidebar, Icon passend zum bestehenden Set.
- **Setup pro Person** beim ersten Öffnen (später im Reiter änderbar):
  1. Ziele (Mehrfachauswahl): Rücken stärken, Fett verlieren, Kraft aufbauen
  2. Fitness: Einsteiger, etwas Erfahrung, regelmäßig aktiv
  3. Tage pro Woche: 2 bis 5, und Minuten pro Einheit: 20, 30, 45
  4. Rücken-Beschwerden (Mehrfachauswahl): keine, Bandscheibe, unterer Rücken (chronisch), Nacken/oberer Rücken
  5. Hinweis-Bildschirm zur Sicherheit, muss bestätigt werden (siehe Sicherheit)
- **Plan pro Person:** 8 Wochen, danach neuer Zyklus. Pro Woche so viele Einheiten wie Tage gewählt. Jede Einheit: Aufwärmen (Mobilisation, ca. 4 Min), Hauptteil, Abkühlen/Dehnen (ca. 3 Min). Gesamtdauer ≈ gewählte Minuten.
- **Übungs-Mix nach Zielen:**
  - Rücken: Stabilisation und Mobilisation (z.B. Bird Dog, Dead Bug, Seitstütz, Beckenheben, Wandengel, Katze-Kuh, Kindhaltung, Hüftbeuger-Dehnung)
  - Fett verlieren: Intervallblöcke (Arbeit/Pause), gelenkschonende Varianten zuerst (z.B. Schattenboxen, Kniehebelauf im Gehen, Hampelmann ohne Sprung, Ausfallschritt im Wechsel), Sprünge erst, wenn erlaubt
  - Kraft: Körpergewicht mit Stufen (Liegestütz Wand → schräg → Knie → voll, Kniebeugen, Ausfallschritte rückwärts, Wandsitzen, Unterarmstütz, Dips am Stuhl, Wadenheben)
- **Geführter Player:** Vollbild, große Zahl/Ring.
  - Zeitübungen: Countdown; Wiederholungsübungen: Zahl + Button "Fertig".
  - Pause zwischen Übungen mit Vorschau "Als Nächstes".
  - Animierte **Strichfigur** pro Übung (selbst gezeichnet, SVG) und 2 bis 3 kurze Tipps.
  - **Deutsche Sprachansage** (Übungsname, "Seite wechseln", "Halbzeit", "Geschafft") und **Pieps** bei den letzten 3 Sekunden; stumm schaltbar (Einstellung merkt sich die App).
  - Bildschirm bleibt an (Wake Lock, wo unterstützt).
  - Pause, Weiter, Zurück, Übung überspringen, Training beenden.
- **Nach der Einheit:** Zusammenfassung (Dauer, Übungen) und Frage "Zu leicht / Passt / Zu schwer". Das passt die nächsten Einheiten an (Wiederholungen/Sekunden ± 10 %, in Grenzen).
- **Verbindung zur App:** Eine fertige Einheit hakt das **Training-Widget** des Tages ab (`gym: true`, Einheit "Hometrainer", Minuten). Dadurch zählt sie in Wochenziel, Streak, Heatmap und im Vergleich.
- **Wochenkarte** oben im Sport-Reiter: "Diese Woche 2 von 3". Teilen beide das Training-Widget im Vergleich, zeigt sie auch die andere Person (z.B. "Lisa 1 von 3"), über die vorhandenen `stat`-Werte.
- **Verlauf:** Liste der letzten Einheiten (Datum, Dauer, Bewertung).

## Nicht-Ziele

- Videos, fremde Bilder oder Inhalte anderer Apps.
- Geräte, Hanteln, Bänder.
- Kalorien, Ernährungspläne, Puls, Wearables.
- Freie Übungs-Editoren oder eigene Pläne zusammenklicken (später möglich).
- Soziales über die Wochenkarte hinaus.
- Medizinische Beratung oder Diagnose.

## Anti-Ziele

- Ein Plan enthält eine Übung, die laut Rücken-Angabe ausgeschlossen ist.
- Versprechen wie "Bauchfett gezielt wegtrainieren". Die App sagt ehrlich: Fett sinkt insgesamt durch Training und Ernährung; Bauchübungen stärken die Mitte.
- Training startet ohne bestätigten Sicherheitshinweis.
- Gesundheitsangaben landen im Haushalt oder beim Partner. Sie bleiben in den privaten `settings`.

## Sicherheit (verbindlich)

- Hinweis-Bildschirm vor dem ersten Training (und nach Änderung der Rücken-Angaben): "Die App ersetzt keine ärztliche Beratung. Bei Rücken-Beschwerden stimm den Plan vorher mit Ärztin/Arzt oder Physiotherapie ab. Bei Schmerz die Übung sofort abbrechen." Dazu die Warnzeichen, bei denen man sofort ärztliche Hilfe braucht (Taubheit im Gesäß-/Genitalbereich, Probleme mit Blase oder Darm, zunehmende Schwäche im Bein, Fieber, Schmerz nach Sturz).
- Bei Rücken-Übungen im Player klein: "Schmerz? Übung abbrechen."
- **Ausschluss-Regeln** über Tags an jeder Übung:

| Angabe | Ausgeschlossen (Tags) |
|---|---|
| jede Rücken-Beschwerde | `jump` in Woche 1 bis 4, `twist-load` (Rotation unter Last) |
| Bandscheibe | `flexion-load` (Crunch, Sit-up, Klappmesser), `prone-extension` (Superman, Rückenheben), `jump` im ganzen Zyklus, `spine-load` (z.B. Burpee) |
| unterer Rücken (chronisch) | `flexion-load`, `prone-extension`, `spine-load` |
| Nacken/oberer Rücken | `neck-load` (z.B. Pike-Liegestütz, Kopfstand-nahe Positionen), `overhead-load` |
| Einsteiger | `jump` in Woche 1 bis 2, Stufe 3-Übungen |

Ersatz statt Lücke: Fällt eine Übung weg, nimmt der Plan eine erlaubte Übung mit gleichem Ziel (z.B. Dead Bug statt Crunch).

## Was entschieden ist

- **Daten:** privat in `settings.sport` (`{ goals[], level, days, minutes, back[], ack: datum, adj: Zahl, muted, startedAt }`) und pro Tag im Tagesdokument `d<datum>.sport` (`{ done: true, min, rating, session }`), zusätzlich `gym/unit/min` wie heute beim Training. Keine neuen Tabellen, kein neuer Haushalts-Typ.
- **Übungen und Animationen:** statische Datei `sport-data.js` (klassisches Script, `window.JPSport`), offline im Service Worker. Jede Übung: `id, name, ziel, stufe, modus ('zeit'|'wdh'), standard, seiten (bool), tipps[2-3], tags[], posen[2-3]`. Eine Pose ist eine kleine Liste von Gelenkpunkten einer Strichfigur; der Player blendet zwischen den Posen hin und her (SVG, CSS-Variablen für Farbe, respektiert `prefers-reduced-motion`: dann Standbild).
- **Plan-Generator:** reine Funktion (testbar wie `stat.js`), deterministisch aus Setup + Woche + Einheit-Nummer + `adj`. Wochen 1 bis 3 steigen, Woche 4 leichter, Wochen 5 bis 7 steigen, Woche 8 leichter. Einsteiger beginnen mit kürzeren Arbeitsphasen (z.B. 30 s Arbeit / 30 s Pause), andere mit 40/20.
- **Sprache/Pieps:** Web Speech API (`de-DE`) und Web Audio, beides ohne Netz; fehlt die Stimme, nur Pieps.
- **Ton der Texte:** motivierend, kurz, du-Form, keine Gedankenstriche.

## Entscheidungen nach Builder-Check (Claudes Entscheidung, zu prüfen)

- **Plan rückt mit erledigten Einheiten vor, nicht mit dem Kalender.** Woche = (erledigte Einheiten im Zyklus) / Tage pro Woche. Eine Pause (Urlaub, Krankheit) bricht den Plan nicht, es geht dort weiter, wo man aufgehört hat. `settings.sport.done` zählt die Einheiten im Zyklus.
- **Ein Wochenziel:** Das Setup setzt `perWeek` des Training-Widgets auf die gewählten Tage pro Woche. Wochenkarte, Widget und Vergleich zeigen damit dasselbe Ziel.
- **Training-Widget:** Beim Setup kommt die Einheit "Hometrainer" in die Einheiten-Liste des Widgets, falls sie fehlt. Fertige Einheit: `gym: true`; steht schon ein Training an dem Tag, bleibt die vorhandene Einheit, die Minuten werden addiert. "Rückgängig" im Widget löscht auch `d.sport`. Zwei Einheiten an einem Tag zählen im Plan doppelt, in der Woche als ein Trainingstag. Ist das Widget ausgeblendet oder gelöscht, wird trotzdem `gym` im Tagesdokument gesetzt.
- **Wochenkarte zählt Trainingstage (`gym`)**, genau wie Widget und Vergleich; der Verlauf listet nur Einheiten aus dem Sport-Reiter (`d.sport`).
- **Sicherheitshinweis:** `ack` speichert Datum und die bestätigten Rücken-Angaben. Weichen die aktuellen Angaben ab (auch auf einem anderen Gerät), gilt der Hinweis als nicht bestätigt und muss vor dem nächsten Training neu bestätigt werden.
- **Zu wenig Übungen nach Ausschlüssen:** Bleiben für ein Ziel weniger als 5 Übungen, baut der Plan mit weniger Abwechslung (Wiederholung erlaubter Übungen) und zeigt im Setup einmal: "Wegen deiner Rücken-Angaben ist die Auswahl kleiner." Kein Ziel wird stillschweigend gestrichen.
- **Technik:** `#sport` in Routing und Navigation; `sport-data.js` in den Service Worker, `VERSION` hochzählen; Timer im Player über Zeitstempel (nicht über Zählen von Intervallen), damit Hintergrund und Sperrbildschirm die Zeit nicht verfälschen.

## Dem Builder überlassen

- Genaue Übungsauswahl (ca. 30 Übungen) und Standardwerte im Rahmen oben, Posen-Daten der Strichfigur.
- Aufteilung der Einheiten-Typen pro Woche je nach Zielen.
- Gestaltung von Setup, Player und Wochenkarte im bestehenden Glas-Look, mit den Design-Skills aus Stevens globaler CLAUDE.md, mobile-first.

## Prüfung

- Plan-Generator-Tests: keine ausgeschlossene Übung bei jeder Rücken-Kombination über alle 8 Wochen; Dauer jeder Einheit innerhalb ±15 % der gewählten Minuten; Woche 4 leichter als Woche 3; `adj` verändert Wiederholungen/Sekunden in Grenzen.
- E2E: Setup durchklicken, Sicherheitshinweis muss bestätigt werden, Einheit im Player durchlaufen (Zeit vorspulen), Bewertung speichern, Training-Widget ist abgehakt, Wochenkarte zählt.
- Sichtprüfung auf dem iPhone (installiert): Sprachansage, Pieps, Bildschirm bleibt an.
