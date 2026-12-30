# Kronfeste

Kostenloses Burg- und Kampfspiel im Browser, ohne Werbung und ohne Käufe.

## Aufbau

- `public/` wird veröffentlicht, alles andere nicht.
- `public/index.html` und `public/spiel.js` sind das ganze Spiel, ohne Framework und ohne Build-Schritt.
- `public/online.js` kümmert sich um Registrierung, Spielstand und Highscore.
- `public/config.js` enthält die Adresse und den öffentlichen Schlüssel des Supabase-Projekts sowie die Angaben fürs Impressum.
- `public/version.js` enthält die Versionsnummer. Bei jeder Veröffentlichung hochzählen, dann bekommen offene Spiele einen Hinweis.
- `datenbank.sql` legt Tabellen und Funktionen in Supabase an.

## Selbst betreiben

1. Ein eigenes Supabase-Projekt anlegen und `datenbank.sql` im SQL Editor ausführen.
2. In `public/config.js` Adresse, öffentlichen Schlüssel (`sb_publishable_…`) und eigene Impressumsangaben eintragen. Nie den geheimen Schlüssel verwenden. In `public/_headers` die eigene Supabase-Adresse unter `connect-src` eintragen.
3. Den Ordner `public` bei einem Anbieter für statische Seiten hochladen, zum Beispiel Cloudflare Pages.

Die Schriften Lilita One und Nunito stehen unter der SIL Open Font License, siehe `public/schrift/`.

## Lizenz

MIT, siehe `LICENSE`.
