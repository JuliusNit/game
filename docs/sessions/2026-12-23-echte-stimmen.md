# 2026-12-23 – Natürliche Stimmen, Voss ist eine Frau

## Gewünscht
- Stimmen sollen echt klingen. Voss = Frau. Du = relativ junge Männerstimme.
- Nach Hörproben: weniger „KI“; Voss wärmer, tiefer, nicht corny, am Anfang nicht gelangweilt; ab und zu leichte Radioverzerrung, aber kein Rauschen. Gewählt: Probe 3.
- Du: höher als im zweiten Versuch, neugieriger und aufgebrachter statt genervt, dabei realistisch; am Ende in zwei Schritten tiefer (zusammen gut anderthalb Halbtöne).
- Danach: mehr Gefühl, aber nicht gespielt; Namen immer gleich, Voss = „Woss“; beim zweiten „Milo!“ nach dem Unfall schreien.

## Umgesetzt
- Alle 72 Sätze von Intro und Begleiter neu mit Qwen3-TTS 1.7B (lokal), Texte in lockerer Alltagssprache. Milo und die Krähe ebenfalls neu.
- `scripts/stimmen/regie.json` = Stimmbeschreibung, Stimmung und Regie je Satz; `vorlagen/` = feste Stimmvorlagen; `sprechen.py`, `pruefen.ps1`, `mp3.ps1` = Ablauf (Anleitung oben in `sprechen.py`).
- `src/story/funk.js`: Radio fast sauber, keine Dauerverzerrung, kein Rauschen, dafür kurze Empfangsstörungen (`stoerung`, etwa in jedem zweiten Satz). Funk von Milo/Krähen klarer.

## Gelernt
- Eine Beschreibung ergibt bei jedem Satz eine andere Person. Durchgehend gleich klingt es nur, wenn ein langer Satz am Stück als Vorlage dient und alles davon nachgesprochen wird; Gefühl kommt über eine Vorlage je Stimmung.
- Werbe- und Sprecherwörter in der Beschreibung („Studio“, „Moderatorin“) klingen nach KI, „wie in einer Sprachnachricht“ nicht.
- 8-GB-Karte: höchstens 6 Sätze auf einmal.
- Dicke Regie („schwört Rache“, „Stimme überschlägt sich“) klingt geschauspielert; „wie heimlich mitgeschnitten, Gefühl kommt nur leicht durch“ klingt echt.
- Gefühl je Satz: Satz mit „einzeln“ entwerfen, dann mit Base nachsprechen und `ref_spk_embedding` durch das der Hauptvorlage ersetzen, `temperature` 0.7. Direkt aus „einzeln“ klingt jeder Satz nach einer anderen Person.
- Windows-MP3 bei 24 kHz bleibt immer bei 48 kbit/s und verzerrt die Höhen, deshalb 48 kHz und 96 kbit/s.

## Offen
- Liefer-Zeilen: erledigt, siehe `2026-12-23-lieferungen.md`.
