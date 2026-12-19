# Vergleich im Widget Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Steven chose native execution). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Pro Widget ein Schalter "Mit <Name> vergleichen"; teilen beide, zeigt das Widget links dich, rechts die andere Person (Prozent vom eigenen Ziel + Kurztext).

**Architecture:** Neue reine Funktion `JPStat.statOf()` in `stat.js` (klassisches Script, auch in Node testbar) berechnet aus Widgets + Tagesdaten die geteilten Werte. `app.js` schreibt sie als Haushalts-Doc `household/main/stat/<uid>_<datum>` (`jp_hh_docs`, `coll='stat'`), liest sie per Jahres-Abo wie `subTx` und zeigt den Vergleichsblock in der Widget-Karte.

**Tech Stack:** Vanilla JS, Supabase (bestehender `store.js`), Playwright-E2E gegen Mock, Node `assert`.

**Spec:** `docs/superpowers/specs/2026-12-19-vergleich-design.md`

## Global Constraints

- Vergleichbare Typen: `water, sleep, move, focus, habit, supps`. Maß und Kurztexte exakt wie Spec-Tabelle.
- Geteilt werden nur `{uid, name, date, w:{<typ>:{p, t}}}`; `p` in [0,1]; keine weiteren Texte.
- Schalter `share: true` im Widget-Objekt, Standard aus.
- Nur `jp_`-Objekte, Schema idempotent in `schema.sql`, per Migration live.
- `sw.js` `VERSION` → `jp-v6`, `stat.js` in `SHELL`.
- UI deutsch, du-Form, keine Gedankenstriche; Zahlen `.dot`.
- Commits mit `git -c user.name=Steven -c user.email=noreply@users.noreply.github.com`, Trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Partner teilt, hat heute aber nichts gespeichert → 0 % "noch nichts eingetragen", nicht "teilt noch nicht" (Task 3 E2E).
2. Schalter aus → Typ verschwindet aus allen eigenen Stat-Docs (Task 3 E2E prüft Mock-DB).
3. Notiz-/Fokus-/Checklisten-Texte nie im Stat (Task 1 Test `keine_texte`).
4. Widget ausgeblendet (`on:false`) → nicht geteilt (Task 1 Test).
5. Wochenwerte zählen Mo bis angezeigter Tag (Task 1 Test).

---

### Task 1: `stat.js` mit Node-Test

**Files:** Create `stat.js`, `tests/stat.test.js`; Modify `index.html` (Script vor `app.js`), `sw.js` (`SHELL`).

**Interfaces:**
- Produces: `window.JPStat = { COMPARABLE: string[], statOf(widgets: Widget[], D: Record<date, day>, k: string): Record<type,{p:number,t:string}> }` (nur Widgets mit `share===true && on!==false`, erster Treffer pro Typ). Node: `module.exports` gleiches Objekt.

- [ ] Test schreiben (`node tests/stat.test.js`, `assert`): water 1250 ml / 3 l → `{p:0.4167…, t:'1,25 von 3 l'}` (p auf 3 Stellen prüfen); sleep 23:00–06:45 Ziel 7,5 → `t:'7:45 von 7:30 h'`, p=1; move Ziel 3, gym Mo+Mi, k=Do → `t:'2 von 3 diese Woche'`; gym am Fr zählt für Do nicht; focus 2 erledigt von 3 → `'2 von 3'`; habit perWeek 7, 4 Tage bis k → `'4 von 7 diese Woche'`; supps 2 von 3 → `'2 von 3'`; `share` fehlt → Typ fehlt; `on:false` → fehlt; `keine_texte`: JSON des Ergebnisses enthält weder Notiz- noch Fokus- noch Supplement-Namen.
- [ ] RED laufen lassen, `stat.js` implementieren (Helfer `wml/hours/fmtH/dec/addDays/dow` lokal kopieren, Kommentar `ponytail: Kopie der Helfer aus app.js`), GREEN.
- [ ] `index.html`/`sw.js` einbinden, `node --check`, Commit.

### Task 2: Schema `coll='stat'`

**Files:** Modify `supabase/schema.sql` (Check-Constraint).
- [ ] Live RED: Insert `coll='stat'` als Mitglied in rolled-back DO-Block → Check-Verletzung.
- [ ] Migration `jp_hh_docs_stat`: Constraint ersetzen (`coll in ('plan','tx','chal','plog','stat')`), `schema.sql` gleich ziehen. Live GREEN (Insert ok, Fremder sieht nichts). Commit.

### Task 3: App: schreiben, lesen, Schalter, Anzeige

**Files:** Modify `app.js`, `style.css`, `tests/e2e/run.js`.

**Interfaces:** Consumes `JPStat` (Task 1), `coll='stat'` (Task 2).
- `H.st: Record<docId, stat>`; `subStat()` analog `subTx` (Jahr von `cur`), aufgerufen wo `subTx()` aufgerufen wird.
- `writeStat(k: string)`: schreibt `household/main/stat/<me>_<k>` mit `{uid:me,name:S.name||'',date:k,w:JPStat.statOf(S.widgets,D,k)}`; leeres `w` → Doc trotzdem schreiben. Debounce 800 ms pro Tag.
- Aufrufe: nach `save('d'+k)` → `writeStat(k)` plus spätere Tage derselben Woche bis heute; nach `save('settings')` → `writeStat(todayK())`; einmal nach erstem Stat-Snapshot → `writeStat(todayK())`. Beim Ausschalten eines Typs: alle eigenen `H.st`-Docs neu schreiben (ohne den Typ).
- `partnerStat(type, k)`: neuestes fremdes Doc entscheidet "teilt"; Rückgabe `{name, p, t}` | `{name, none:true}` (teilt, aber kein Doc für k → p=0, t='noch nichts eingetragen') | `null` (teilt nicht).
- Anzeige im `card()` für `COMPARABLE` + `w.share`: Block `.cmp` mit zwei Spalten (Du | Name), Wasser zwei Mini-Gläser via vorhandenem `glass()`, sonst Balken; Hinweis "<Name> teilt das noch nicht" wenn `null`; `aria-label` "Du 75 %, Stephanie 50 %".
- Schalter in `rCfg` (`data-dsh`) für `COMPARABLE`: Label "Mit <Name> vergleichen" (Name aus neuestem fremden Stat, sonst "Partnerin/Partner"); `draftInput` setzt/entfernt `draft.share`; nach `saveCfg` bei Wechsel auf aus → Ausschalt-Logik.

- [ ] E2E schreiben: Steven und Lisa schalten Wasser-Vergleich an; Steven 2 Gläser, Lisa 1 (je 2 l Ziel) → bei Steven `.card[data-w=water] .cmp` enthält "Du" "50 %" und "Lisa" "25 %", bei Lisa umgekehrt; Lisa hat Schlaf geteilt aber nichts eingetragen → Steven sieht "noch nichts eingetragen"; Steven teilt Fokus, Lisa nicht → "Lisa teilt das noch nicht"; Mock-DB: kein Stat-Doc enthält Notiz-Text; Lisa schaltet Wasser aus → kein Stat-Doc von Lisa enthält `water`, Steven sieht "teilt das noch nicht". Mock: `coll='stat'` funktioniert schon generisch.
- [ ] RED, implementieren (UI mit impeccable-Prinzipien, alle 8 Designs über CSS-Variablen), GREEN, `node --check`, Commit.

### Task 4: Abschluss

- [ ] Fresh-Context-Review (opus) über den Branch, Fixes per TDD, Merge `main`, Push, Pages `jp-v6` prüfen, kurzer Live-Check in Chrome (Schalter sichtbar, keine Konsolenfehler).
