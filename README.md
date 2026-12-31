# Kronfeste

Kostenloses Burg- und Kampfspiel im Browser, ohne Werbung und ohne Käufe. Spielen: https://kronfeste.vui.cool

## Aufbau

- `quelle/` enthält das Spiel: `index.html`, `spiel.js` (Logik, Grafik, Ton), `online.js` (Konto, Spielstand, Highscore), `config.js` (Supabase-Projekt, Impressum), `version.js` (Versionsnummer).
- `bauen.py` baut daraus die fertige Seite in `public/`. Nur dieser Ordner wird veröffentlicht.
- `datenbank.sql` legt Tabellen und Funktionen in Supabase an.

## Betrieb (SQL Editor)

- Fehlermeldungen lesen: `select m.am, s.nick, m.text, m.info from kf.meldung m left join kf.spieler s on s.id=m.spieler where not erledigt order by am desc;`
- Tägliche Sicherung: `kf.sicherung`, zurückholen mit `select kf.wiederherstellen(datum)` oder für ein Konto mit `select kf.wiederherstellen(datum, nickname)`.

## Ändern und veröffentlichen

1. Dateien in `quelle/` ändern und die Nummer in `quelle/version.js` hochzählen. Offene Spiele bekommen dann einen Hinweis.
2. `python3 bauen.py` ausführen und alles einchecken.

## Selbst betreiben

1. Ein eigenes Supabase-Projekt anlegen und `datenbank.sql` im SQL Editor ausführen.
2. In `quelle/config.js` Adresse, öffentlichen Schlüssel (`sb_publishable_…`) und eigene Impressumsangaben eintragen, in `quelle/_headers` die Supabase-Adresse unter `connect-src`. Nie den geheimen Schlüssel verwenden.
3. `bauen.py` ausführen und den Ordner `public` bei einem Anbieter für statische Seiten hochladen, zum Beispiel Cloudflare Pages.

Die Schriften Lilita One und Nunito stehen unter der SIL Open Font License, siehe `public/schrift/`.

## Lizenz

MIT, siehe `LICENSE`.
