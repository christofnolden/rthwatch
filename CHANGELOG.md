# RTH Watch – Änderungsprotokoll

## 2.3.0 – 04.12.2026

- Das Stationsverzeichnis bietet globales Sammeltracking bei ADS-B Exchange und Airplanes.live für alle geladenen Kategorien. Suche, Filter und Browserfavoriten beeinflussen die Auswahl nicht.
- Beide Sammellinks übernehmen neue ICAO-Zuordnungen beim nächsten Laden der Stationsdaten. Ohne gültige Zuordnungen bleiben die Schaltflächen deaktiviert.

## 2.2.1 – 25.11.2026

- Zeitgesteuerte Forgejo-Läufe verwenden getrennte Workflows mit festen Modi für ICAO, Stationen und Nachholprüfung. Fehlende Cron-Angaben im Ereignis unterbrechen die Moduswahl nicht mehr.
- Pushes, manuelle Läufe und geplante Aufrufe teilen einen Veröffentlichungsworkflow und eine gemeinsame Concurrency-Gruppe. Die Berliner Aktualisierungszeiten bleiben bestehen.
- Identische Snapshots behalten `generatedAt`. Deterministisch sortierte ICAO-Zuordnungen vermeiden zusätzliche Deployment-Commits durch abweichende Schlüsselreihenfolgen.

## 2.2.0 – 24.11.2026

- Datenimport, Tests und statischen Build von GitHub Actions auf Forgejo Actions verlagert; GitHub Pages bleibt Hosting-Ziel.
- `main` als Quellbranch und `gh-pages` als isolierten Deployment- und Snapshot-Branch eingerichtet. Erstveröffentlichung erstellt automatisch einen Orphan Branch, spätere Veröffentlichungen erhalten dessen Historie.
- Wiederherstellung aus validiertem `gh-pages`-Snapshot; bisherige öffentliche Website dient nur während der Erstinitialisierung als Fallback.
- Ressourcenschonende Nachholkontrolle für fehlende oder unvollständige Importe mit persistentem Limit von zwei zusätzlichen Versuchen je Termin und mindestens 60 Minuten Abstand.
- Deployment validiert den Build, prüft den aktuellen `main`-Stand und verweigert konkurrierende Updates; unveränderte Builds erzeugen keinen Commit.
- Forgejo-spezifische Zeitpläne, manuellen `reconcile`-Modus, Dokumentation und lokale Git-Integrationstests ergänzt. Fachliche Parser-, Mapping-, Override-, Favoriten- und Trackinglogik beibehalten.

## 2.1.0 – 27.09.2026

- Kompakte Statistikleiste und platzsparende mobile Dashboard-Darstellung.
- Einzeltracking über ADS-B Exchange und Airplanes.live aus vorhandenen ICAO-Codes; Tabellenzeilen öffnen keine externe Seite mehr.
- Gemeinsames Tracking aller Browserfavoriten mit gültigen, eindeutigen ICAO-Codes, unabhängig von Suche und Filtern.
- Zentrale Prüfung der ICAO-Codes und Tracking-URLs; beide Anbieter öffnen in neuen Tabs.
- Frontend- und Sicherheitstests für Multi-Provider- und Sammeltracking ergänzt.

## 2.0.0 – 27.09.2026

**GitHub Pages Edition und Umbenennung von RotorWatch in RTH Watch.**

- Bestehendes Dark-Mode-Dashboard und mobiles Layout übernommen, neue Projektbezeichnung und relative Asset-/JSON-Pfade.
- Statt `/api/stations` wird die statische Datei `./data/stations.json` geladen. Dadurch sind GitHub-Projektseiten und eigene Domains möglich.
- Automatischer Import per GitHub Actions: ICAO 09:33, Stationsdaten 10:07 / 14:07 / 18:07 (Europe/Berlin).
- Aus der ersten Docker-Version übernommene Stationsparser- und Auswahlregeln; maximal zwei Netzwerkversuche mit 45 s Timeout.
- Datensatz als statisches JSON mit getrennten Roh- und Anzeigeinformationen, ohne SQLite oder Node-Dauerdienst.
- Datenwiederherstellung aus GitHub-Actions-Artefakten, Fallback auf bereits veröffentlichte Pages-JSON; keine laufend generierten Dateien in Git.
- Neue `config/station-overrides.json` zur dauerhaften Korrektur der Maschine pro Stations-ID; bestehende `config/hex-overrides.json` für ICAO-Korrekturen.
- Eindeutige Kennzeichnung manueller Zuordnungen im Dashboard; Warnung bei mehr als 30 Stunden alten Stationsdaten.
- Browserfavoriten auf `rth-watch:favorites:v2` umgestellt, Fallback-Lesen des bisherigen RotorWatch-Schlüssels auf derselben Origin.
- `.gitignore`, automatische Tests, technische Dokumentation und Bereitstellungshinweise ergänzt.

### Bewusste Änderungen

`Dockerfile`, `docker-compose.yml`, `src/server.js`, `src/scheduler.js`, `src/db.js` und das alte SQLite-Verwaltungsskript gehören nicht zur Pages-Edition. Die unveränderte v1-Installation kann separat betrieben werden.

### Offener erster Integrationstest

Der vollständige Abruf **aller** externen Stationsseiten und die Cheerio-abhängigen Tests werden beim ersten GitHub-Actions-Durchlauf durchgeführt. Details: [docs/TESTPROTOKOLL.md](docs/TESTPROTOKOLL.md).
