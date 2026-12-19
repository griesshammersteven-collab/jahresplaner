# Push-Erinnerungen pro Widget

Stand: 19.12.2026 · Status: Entwurf zur Freigabe

## Warum

Steven und seine Frau merken abends gegen 20 Uhr, dass z.B. das Wasser-Ziel noch nicht voll ist. Die App soll vorher von sich aus erinnern: eine Push-Nachricht aufs Handy, wenn ein Widget zur eingestellten Uhrzeit noch nicht erledigt ist.

## Ziele

- Jedes Widget mit messbarem "erledigt" bekommt im Widget-Zahnrad ein Feld **"Erinnerung um"** (Uhrzeit, leer = aus). **Eine** Uhrzeit pro Widget (Steven: "eine reicht").
- Zur Uhrzeit prüft der Server den heutigen Stand. Nicht erledigt → eine Push-Nachricht mit konkretem Text. Erledigt → nichts.
- Höchstens eine Erinnerung pro Widget und Tag.
- Tipp auf die Nachricht öffnet die App auf `#heute`.
- Funktioniert für jedes Konto unabhängig; jede Person stellt ihre eigenen Zeiten ein (Widgets liegen schon heute pro Person in `settings`).

## Nicht-Ziele

- Mehrere Uhrzeiten pro Widget, Wochentags-Pläne, "Snooze".
- Lob-/Erfolgsnachrichten.
- Erinnerungen für Notiz, Budget, Streak (dort gibt es kein "erledigt").
- Benachrichtigungen an die Partnerin über die eigenen Aktionen.
- Andere Zeitzonen als Europe/Berlin.
- E-Mail/SMS als Fallback.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Nachrichten, obwohl das Widget erledigt ist, oder doppelte Nachrichten.
- Irgendein Eingriff in die wochenkorb-Tabellen (`plans`, `profiles`) oder in das Projekt lagerbuddy.
- Ein `service_role`-/`sb_secret_`-Key oder der VAPID-Private-Key im Repo oder Frontend.
- Ungefragte Berechtigungsabfrage beim App-Start.

## Randbedingungen

- Statische PWA ohne Build-Schritt auf GitHub Pages; CSP `script-src 'self'`, `connect-src` nur `*.supabase.co`.
- Supabase-Projekt **wochenkorb** (`lmzwbbmwnlbcmbymnxus`), Free Tier. Alles Neue mit Präfix `jp_`. Schema-Änderungen in `supabase/schema.sql` nachziehen (idempotent) und per Migration anwenden.
- iPhone: Web Push nur, wenn die App über Teilen → "Zum Home-Bildschirm" installiert ist (iOS 16.4+). Im normalen Safari-Tab gibt es kein `PushManager`.
- Service Worker: bei jedem Release `VERSION` in `sw.js` hochzählen.
- UI-Texte deutsch, du-Form, keine Gedankenstriche.

## Was entschieden ist

### Bedienung
- **Gerät freischalten:** Im Zahnrad-Menü "Design & Profil" unter "Haushalt & Konto" ein Bereich "Erinnerungen" mit Button **"Auf diesem Gerät erlauben"**. Erst dieser Tipp fragt die Push-Berechtigung ab (iOS verlangt eine Nutzeraktion). Danach Status "Aktiv auf diesem Gerät" plus Button "Ausschalten".
  - Läuft die App auf iOS im Browser statt installiert: Hinweistext "Auf dem iPhone gehen Erinnerungen nur, wenn du den Planer über Teilen → Zum Home-Bildschirm installierst."
  - Berechtigung verweigert: Hinweis, dass man sie in den Systemeinstellungen wieder erlauben muss.
- **Uhrzeit pro Widget:** neues Feld im Widget-Zahnrad, `<input type="time">`, Label "Erinnerung um (leer = keine)". Nur bei Widgets aus der Tabelle unten. Ist noch kein Gerät freigeschaltet, steht darunter ein kurzer Hinweis mit Verweis auf den Button.

### Wann gilt ein Widget als "nicht erledigt"
Grundlage ist die bestehende Score-Logik `wScore()` in `app.js`: Ein Widget ist offen, wenn eines seiner Score-Teile < 1 ist. Paar-Challenges kommen zusätzlich dazu.

| Typ | Offen, wenn | Beispieltext (Titel = Widget-Titel bzw. Standardtitel) |
|---|---|---|
| `water` | Liter-Ziel nicht erreicht oder Checkliste offen | "Noch 0,75 l bis zu deinen 2 l." bzw. "Noch offen: Gemüse zum Mittag" |
| `sleep` | Schlafziel nicht erreicht/nicht eingetragen oder Checkliste offen | "Schlaf noch nicht eingetragen." |
| `move` | heute Trainingstag (oder schon begonnen) und nicht erledigt, oder Checkliste offen | "Training steht heute noch aus." |
| `focus` | nicht alle Fokus-Aufgaben erledigt | "2 von 3 Fokus-Aufgaben offen." |
| `habit` | heute nicht abgehakt | "Deep Work 25 Min: heute noch nicht abgehakt." |
| `supps` | nicht alle genommen | "Noch offen: Vitamin D, Omega 3" |
| `check` | Punkte offen | "Noch offen: …" (max. 3 Punkte, dann "und 2 weitere") |
| `counter` | Tagesziel nicht erreicht | "Noch 5 von 20 Seiten." |
| `paar` | eigene Person hat heute bei mindestens einer laufenden Paar-Challenge nicht abgehakt | "Paar-Challenge: dein Haken für ‚14 Tage kein Handy beim Essen' fehlt noch." |

Nachrichten-Titel: Widget-Titel (z.B. "Wasser & Essen"). Mehrere fällige Widgets zur selben Zeit → je eine eigene Nachricht (Tag = Widget-ID, damit sie sich nicht gegenseitig ersetzen).

### Technik (Claudes Entscheidung)
- **Standard Web Push mit VAPID.** Kein Drittanbieter.
- **Neue Tabellen** (RLS an):
  - `jp_push_subs (endpoint text pk, user_id uuid → auth.users on delete cascade, p256dh text, auth text, ua text, created_at)`. RLS: eingeloggte Nutzer dürfen nur eigene Zeilen anlegen/sehen/löschen.
  - `jp_push_sent (user_id, widget_id, day date, pk über alle drei)`. Kein Zugriff für `authenticated`/`anon`, nur die Server-Funktion schreibt.
- **Speicherung der Uhrzeit:** im Widget-Objekt in `settings.widgets[]` als `remind: "HH:MM"` oder fehlend. Kein neues Tabellenfeld nötig, Sync läuft wie bisher.
- **Edge Function `jp-remind`** (Deno/TypeScript):
  1. Aufruf nur mit geheimem Header (Shared Secret aus Vault/Function-Secret); `verify_jwt` aus.
  2. Jetzt in Europe/Berlin bestimmen; fällig sind Widgets mit `remind` im Fenster `(jetzt - 10 min, jetzt]` (doppelt so lang wie der Cron-Takt, damit ein verspäteter Lauf nichts verpasst; Doppelte verhindert `jp_push_sent`).
  3. Für Nutzer mit mindestens einer Subscription: `settings` und `d<heute>` aus `jp_user_docs` lesen, für `paar` zusätzlich `chal`/`plog` des Haushalts aus `jp_hh_docs`.
  4. Offene Widgets nach der Tabelle oben bestimmen. Vor dem Senden Zeile in `jp_push_sent` per `insert … on conflict do nothing` anlegen; nur wenn eingefügt, senden (verhindert Doppelte auch bei überlappenden Läufen).
  5. Push an alle Subscriptions der Person. Antwort 404/410 → Subscription löschen.
  - Die Erledigt-Regeln werden aus `wScore()` nach TypeScript übertragen (kleine Kopie, ~30 Zeilen) mit Kommentar-Verweis auf `app.js`, damit beide gleich bleiben.
- **Zeitplan:** Extensions `pg_cron` und `pg_net` aktivieren (sind im Projekt verfügbar, noch nicht installiert; berühren keine wochenkorb-Tabellen). Job `jp-remind` alle 5 Minuten (`*/5 * * * *`) ruft die Function per `net.http_post` mit dem Secret aus Vault. Uhrzeiten im Widget daher in 5-Minuten-Schritten (`step=300`).
- **Aufräumen:** `jp_push_sent` älter als 7 Tage löscht die Function bei jedem Lauf mit.
- **Client:**
  - `sw.js`: `push`-Handler (`showNotification` mit Titel, Text, Icon `icons/icon-192.png`, `tag`, `data.url`) und `notificationclick` (vorhandenes Fenster fokussieren und auf `#heute` setzen, sonst öffnen).
  - `app.js`: Subscribe/Unsubscribe über `registration.pushManager` mit dem öffentlichen VAPID-Key, Upsert in `jp_push_subs`. Öffentlicher VAPID-Key kommt in `config.js` (ist öffentlich).
  - Logout löscht die Subscription dieses Geräts aus `jp_push_subs` und meldet sie lokal ab.
- **Schlüssel:** VAPID-Schlüsselpaar einmal erzeugen. Public Key → `config.js`, Private Key + Subject (`mailto:` mit Stevens Adresse) → Supabase Function-Secrets. Nicht ins Repo.

## Entscheidungen nach Builder-Check (Claudes Entscheidung, von Steven zu prüfen)

- **Live anwenden:** Claude wendet die Änderungen selbst per Supabase-MCP an (Migration, Extensions, Function deployen, Function-Secrets setzen, Cron-Job), wie bei den bisherigen Schema-Änderungen. Reihenfolge: Tabellen + RLS → Function + Secrets → Test-Aufruf von Hand → erst dann Cron-Job. Rückweg: `cron.unschedule('jp-remind')` stoppt alles sofort; Tabellen können bleiben.
- **VAPID-Subject:** die Pages-URL `https://griesshammersteven-collab.github.io/jahresplaner/` statt einer `mailto:`-Adresse, damit keine private E-Mail an Apple/Google-Push-Dienste geht.
- **Gewohnheit (`habit`):** keine Erinnerung, wenn das Wochenziel (`perWeek`) in dieser Woche (Mo bis So) schon erreicht ist. Die Function liest dafür die `d<datum>`-Docs der laufenden Woche in einer Abfrage.
- **Veraltete Serverdaten:** bekannte Grenze. Hakt jemand offline ab, sieht der Server das erst nach dem nächsten Sync und kann einmal zu viel erinnern. Kein Abgleich im Service Worker (der kommt nicht an den lokalen App-Speicher).
- **Kleinkram:** ausgeschaltete Widgets (`on:false`) erinnern nie. Das Uhrzeit-Feld wird generisch für alle Typen aus der Tabelle eingebaut, auch für `paar` (hat bisher kein Formular). `notificationclick` fokussiert nur Fenster im Jahresplaner-Scope (LagerBuddy teilt sich den github.io-Origin). Eigene Solo-Challenges bekommen keine Erinnerung.

## Dem Builder überlassen

- Exakte Formulierungen der Texte im Rahmen der Beispiele.
- Wie die Subscription-Logik in `app.js` strukturiert wird (bestehende Muster nutzen).
- Web-Push-Bibliothek für Deno (z.B. `npm:web-push`), sofern sie in Supabase Edge Functions läuft; vorher per Context7/Doku prüfen.
- Ob der Vault-Eintrag oder ein Function-Secret das Shared Secret für den Cron-Aufruf hält, Hauptsache nicht im Repo.

## Prüfung

- Mock-E2E (`tests/e2e/run.js`) darf nicht brechen; Uhrzeit-Feld im Widget-Zahnrad speichert und synchronisiert.
- Kleiner Selbsttest für die übertragenen Erledigt-Regeln (assert-basiert, Deno), mit je einem offenen und einem erledigten Fall pro Typ.
- RLS-Test um `jp_push_subs`/`jp_push_sent` erweitern: fremde Subscriptions unsichtbar, `jp_push_sent` für Nutzer nicht lesbar/schreibbar.
- Live: Steven schaltet auf dem iPhone (installiert) frei, setzt Wasser auf eine Uhrzeit in ein paar Minuten, Nachricht kommt; danach Wasser voll, gleiche Uhrzeit am nächsten Slot → keine Nachricht.
