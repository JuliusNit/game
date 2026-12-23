"""Spricht alle Zeilen aus src/story/zeilen.json mit Piper (freie Sprachausgabe, läuft lokal) als WAV.
  pip install piper-tts   (1.9.2; Lizenz GPL, nur Werkzeug, steckt nicht im Spiel)
  python scripts/stimmen/sprechen.py <Modellordner> <WAV-Ordner> [v01,p01]
  danach: powershell -ExecutionPolicy Bypass -File scripts/stimmen/mp3.ps1 -Wav <WAV-Ordner>
Modellordner: karlsson.onnx (low), thorsten.onnx (high), thorsten_emotional.onnx (medium), je mit .onnx.json,
aus huggingface.co/rhasspy/piper-voices (de_DE).
Je Figur: "faktor" verschiebt Tonhöhe und Klangfarbe (WAV mit anderer Abtastrate), "tempo" = Sprechtempo, "art" =
Gefühl (nur thorsten_emotional; je Zeile als dritter Wert). Funk- und Radioklang macht erst das Spiel (funk.js)."""
import json, pathlib, sys, wave
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

modelle, ziel = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
nur = sys.argv[3].split(',') if len(sys.argv) > 3 else None
ziel.mkdir(parents=True, exist_ok=True)
J = json.loads((pathlib.Path(__file__).parents[2] / 'src/story/zeilen.json').read_text('utf8'))
geladen = {}

def lade(name):
    v = PiperVoice.load(modelle / f'{name}.onnx')
    if '\u0327' not in v.config.phoneme_id_map:
        # ältere Modelle kennen den ich-Laut nur als ein Zeichen (ç), Piper liefert c + Häkchen: sonst klingt „ich“ wie „ik“
        roh = v.phonemize
        v.phonemize = lambda text: [list(''.join(x).replace('c\u0327', 'ç')) for x in roh(text)]
    return v

for id, z in J['zeilen'].items():
    if nur and id not in nur: continue
    f = J['figuren'][z[0]]; art = z[2] if len(z) > 2 else f.get('art')
    name = 'thorsten_emotional' if art else f['stimme']
    v = geladen.get(name) or geladen.setdefault(name, lade(name))
    cfg = SynthesisConfig(speaker_id=v.config.speaker_id_map[art] if art else None, length_scale=f['faktor'] / f['tempo'])
    teile, sr = [], 0
    for c in v.synthesize(z[1], cfg):
        sr = c.sample_rate; teile += [c.audio_float_array, np.zeros(int(sr * 0.16), np.float32)]
    a = np.concatenate(teile[:-1])
    laut = np.flatnonzero(np.abs(a) > 0.012); a = a[max(0, laut[0] - 300):laut[-1] + 1500]
    # gleiche Lautheit für alle Zeilen (Effektivwert der gesprochenen Teile), Spitzen bei 0.95
    a = a * min(0.95 / np.abs(a).max(), 0.16 / np.sqrt(np.mean(a[np.abs(a) > 0.02] ** 2)))
    with wave.open(str(ziel / f'{id}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(int(sr * f['faktor'])); w.writeframes((a * 32767).astype('<i2').tobytes())
    print(f"{id} {name}/{art or '-'} {len(a) / sr / f['faktor']:.1f}s", flush=True)
