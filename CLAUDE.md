# Regeln für dieses Repo (Voxel Drift City)

Diese Regeln gelten für jede Claude-Session auf diesem Repo. Antworte Julius auf Deutsch.

1. **Session-Zusammenfassung:** Am Ende jeder Session eine Zusammenfassung als Datei unter `docs/sessions/JJJJ-MM-TT-thema.md` anlegen (was gewünscht war, was umgesetzt wurde, was offen ist), damit andere Sessions darauf aufbauen können.
2. **Kernidee pflegen:** `docs/kernidee.md` enthält die Kernidee des Spiels und wird nach jeder Session aktualisiert und angepasst.
3. **Änderungen in der README:** Jede Änderung wird in `README.md` im Abschnitt „Änderungen“ eingetragen (neueste oben, mit Datum, kurze Stichpunkte).
4. **Alles landet auf `main`:** Fertige Änderungen werden auf den Haupt-Branch `main` gebracht (Arbeits-Branch nach `main` mergen), damit Julius' lokaler Clone immer den aktuellen Stand hat.

## Technik in Kürze
- Vite + Three.js, alles prozedural (Voxel), Sounds per WebAudio, Spielstand in localStorage.
- `npm run dev` zum Testen, `npm run build:single` erzeugt eine einzelne HTML-Datei in `dist-single/`.
- Aufbau der Dateien: siehe Tabelle in `README.md`.
