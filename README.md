# Kronfeste

Kostenloses Burg- und Kampfspiel im Browser, ohne Werbung und ohne Käufe. Spielen: https://kronfeste.vui.cool

## Aufbau

- `quelle/` enthält das Spiel: `index.html`, `spiel.js` (Logik, Grafik, Ton), `online.js` (Konto, Spielstand, Highscore), `config.js` (Supabase-Projekt, Impressum), `version.js` (Versionsnummer).
- `bauen.py` baut daraus die fertige Seite in `public/`. Nur dieser Ordner wird veröffentlicht.
- `datenbank.sql` legt Tabellen und Funktionen in Supabase an.

## Betrieb (SQL Editor)

- Fehlermeldungen lesen: `select m.am, s.nick, m.text, m.info from kf.meldung m left join kf.spieler s on s.id=m.spieler where not erledigt order by am desc;`
- Stündliche Sicherung (48 Stunden, ohne Zugangsdaten): `select kf.wiederherstellen_stunde(zeitpunkt, nickname)`.
- Notfall, alle Spielstände auf einen früheren Zeitpunkt: `select kf.alle_zuruecksetzen(zeitpunkt)`. Der Stand davor wird vorher gesichert.
- Gestrichenes oder abgelehntes Gold: `kf.protokoll`.
- Tägliche Sicherung: `kf.sicherung`, zurückholen mit `select kf.wiederherstellen(datum)` oder für ein Konto mit `select kf.wiederherstellen(datum, nickname)`.

## Ändern und veröffentlichen

1. Dateien in `quelle/` ändern und die Nummer in `quelle/version.js` hochzählen. Offene Spiele bekommen dann einen Hinweis.
2. `python3 bauen.py` ausführen und alles einchecken.

## Verwaltung

`verwaltung.html` zeigt Spieler, Markierungen, Schummelprotokoll, Meldungen und Sicherungen. Zugang hat nur ein Konto, das in `kf.verwalter` steht, zusammen mit einem eigenen Verwaltungspasswort. Vergessen? `update kf.verwalter set pw=null;` und auf der Seite neu festlegen. Handy und Notfallcode verloren? `update kf.verwalter set geheim=null, notfall=null;` schaltet den zweiten Faktor ab.

Gold und Heldenerfahrung gibt es nur für beim Server angemeldete Schlachten, sobald `kf.schalter` für `schlachten` einen vergangenen Zeitpunkt enthält.

## Zweite Datensicherung

`sicherung/worker.js` läuft als Cloudflare Worker, holt jede Nacht die Sicherung, verschlüsselt sie und bewahrt sie 14 Tage auf. Das Passwort (mindestens 24 Zeichen) wird nur in Cloudflare als Geheimnis `PASSWORT` eingetragen, in der Datenbank liegt nur ein Fingerabdruck davon (`kf.zugang`). `sicherung/entschluesseln.html` öffnet eine Kopie lokal im Browser.

## Fehlerhafte Version zurücknehmen

Commits neuer Spielversionen beginnen mit `Version 1.15.0:`, darüber findet das Skript sie wieder. `python3 zurueck.py 1.14.2 1.15.1` stellt den alten Spielcode unter einer neuen, höheren Nummer bereit, damit auch offene Spiele wechseln. Danach prüfen, einchecken und hochladen. Die Datenbank bleibt dabei unverändert.

## Selbst betreiben

1. Ein eigenes Supabase-Projekt anlegen und `datenbank.sql` im SQL Editor ausführen.
2. In `quelle/config.js` Adresse, öffentlichen Schlüssel (`sb_publishable_…`) und eigene Impressumsangaben eintragen, in `quelle/_headers` die Supabase-Adresse unter `connect-src`. Nie den geheimen Schlüssel verwenden.
3. `bauen.py` ausführen und den Ordner `public` bei einem Anbieter für statische Seiten hochladen, zum Beispiel Cloudflare Pages.

Die Schriften Lilita One und Nunito stehen unter der SIL Open Font License, siehe `public/schrift/`.

## Lizenz

MIT, siehe `LICENSE`.
