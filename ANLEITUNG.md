# Jahresplaner: Einrichtung (ca. 10 Minuten)

Statische PWA auf GitHub Pages, Daten in Supabase (Projekt **wochenkorb**, eigene Tabellen mit Präfix `jp_`).
Kein Build-Schritt, keine Dependencies zur Laufzeit außer den mitgelieferten Dateien.

## 1. Datenbank (einmalig)

1. Supabase Dashboard → Projekt **wochenkorb** → **SQL Editor** → New query
2. Inhalt von `supabase/schema.sql` einfügen → **Run**
3. Erwartet: "Success. No rows returned". Das Skript ist idempotent, ein zweiter Lauf schadet nicht.

Es legt nur `jp_*`-Tabellen und `jp_*`-Funktionen an und fasst keine bestehende wochenkorb-Tabelle an.

## 2. Auth-Einstellungen

Supabase → **Authentication → URL Configuration → Redirect URLs** → hinzufügen:

```
https://griesshammersteven-collab.github.io/jahresplaner/
```

Damit landen die Bestätigungs-Mail und "Passwort vergessen" wieder in der App statt auf der wochenkorb-Seite.

## 3. GitHub Pages

Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, Ordner `/ (root)` → Save.
Nach ca. 1 Minute läuft die App unter der URL oben.

> GitHub Pages bei **privaten** Repos geht nur mit GitHub Pro. Das Repo enthält keine Geheimnisse
> (nur den Publishable Key, der Schutz liegt in der Row Level Security), öffentlich ist also okay.

## 4. Aufs Handy

- **iPhone:** Link in Safari öffnen → Teilen → *Zum Home-Bildschirm*
- **Android:** Link in Chrome öffnen → Menü → *App installieren*

## 5. Zu zweit

1. Du: Konto erstellen → Haushalt anlegen → Zahnrad → Code kopieren
2. Partnerin: eigenes Konto erstellen → Code eingeben → Beitreten
3. Geteilt werden nur **Budget** und **Paar-Challenges**. Tage, Widgets, eigene Challenges und Design bleiben privat.

## Updates ausrollen

Nach Änderungen an Dateien in `sw.js` die `VERSION` hochzählen (`jp-v1` → `jp-v2`), sonst halten installierte Apps die alte Version im Cache.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Markup, CSP, Login- und Haushalts-Screen |
| `style.css` | Designs (8 Farbschemata), Glas-Look, selbst gehostete Manrope |
| `app.js` | Planer-Logik: Widgets, Budget, Challenges, Jahr |
| `store.js` | Sync-Schicht: Dokumente ↔ Supabase-Tabellen, Realtime + Polling |
| `config.js` | Supabase-URL + Publishable Key |
| `sw.js` | Offline-Cache der App-Shell (Supabase-Anfragen nie gecacht) |
| `supabase/schema.sql` | Tabellen, RLS, RPCs für Haushalt anlegen/beitreten |
