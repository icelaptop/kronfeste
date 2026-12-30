# Kronfeste

Kostenloses Burg- und Kampfspiel im Browser, ohne Werbung und ohne Käufe.

## Aufbau

- `index.html` ist das ganze Spiel (Logik, Grafik, Ton), ohne Framework und ohne Build-Schritt.
- `online.js` kümmert sich um Registrierung, Spielstand und Highscore.
- `config.js` enthält die Adresse und den öffentlichen Schlüssel des Supabase-Projekts sowie die Angaben fürs Impressum.
- `datenbank.sql` legt Tabellen und Funktionen in Supabase an.

## Selbst betreiben

1. Ein eigenes Supabase-Projekt anlegen und `datenbank.sql` im SQL Editor ausführen.
2. In `config.js` Adresse, öffentlichen Schlüssel (`sb_publishable_…`) und eigene Impressumsangaben eintragen. Nie den geheimen Schlüssel verwenden.
3. Den Ordner bei einem Anbieter für statische Seiten hochladen, zum Beispiel Cloudflare Pages.

Die Schriften Lilita One und Nunito stehen unter der SIL Open Font License, siehe `schrift/`.

## Lizenz

MIT, siehe `LICENSE`.
