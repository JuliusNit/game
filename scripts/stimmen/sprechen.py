"""Spricht alle Zeilen aus src/story/zeilen.json mit Qwen3-TTS (natürliche Stimmen, läuft lokal auf der Grafikkarte).
  pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu126 ; pip install qwen-tts==0.1.1
  python scripts/stimmen/sprechen.py vorlagen <Ordner> [voss,du]   Stimmen neu entwerfen (Modell VoiceDesign), je Stimmung 6 Versuche
  python scripts/stimmen/sprechen.py zeilen <Ordner> [v01,p01]     Zeilen sprechen (Modell Base), je Zeile 3 Versuche
  python scripts/stimmen/sprechen.py einzeln <Ordner> [p01]        Sätze mit eigener Regie („einzeln“ in regie.json): mehr Gefühl, aber
                                                                    jeder Versuch klingt etwas anders, danach per Gehör/Ähnlichkeit wählen
  scripts/stimmen/pruefen.ps1 -Wav <Ordner>                        Spracherkennung als Gegenprobe
  python scripts/stimmen/sprechen.py waehlen <Ordner> <Ziel>       bester Versuch je Zeile -> <Ziel>/<id>.wav
  danach: powershell -ExecutionPolicy Bypass -File scripts/stimmen/mp3.ps1 -Wav <Ziel>
Die Stimmen sind frei erfunden (nur aus der Beschreibung in regie.json, keine echte Person). Die gewählten Vorlagen liegen
in scripts/stimmen/vorlagen/, damit neue Zeilen immer gleich klingen. Radio- und Funkklang macht erst das Spiel (funk.js)."""
import difflib, json, pathlib, re, sys
import numpy as np, soundfile as sf

hier = pathlib.Path(__file__).parent
J = json.loads((hier.parents[1] / 'src/story/zeilen.json').read_text('utf8'))
R = json.loads((hier / 'regie.json').read_text('utf8'))
VOR = hier / 'vorlagen'
MODELL = 'Qwen/Qwen3-TTS-12Hz-1.7B-'

def lade(art):
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.manual_seed(7)
    return Qwen3TTSModel.from_pretrained(MODELL + art, device_map='cuda:0', dtype=torch.bfloat16)

def stimmung(id, wer):
    return R['zeilen'].get(id) or next(iter(R['figuren'][wer]['stimmungen']))

def schneide(a, sr):
    """Stille vorn/hinten weg, gleiche Lautheit für alle Zeilen"""
    laut = np.flatnonzero(np.abs(a) > 0.02 * np.abs(a).max())
    a = a[max(0, laut[0] - int(sr * .03)):laut[-1] + int(sr * .12)].copy()
    n = int(sr * .01); a[:n] *= np.linspace(0, 1, n); a[-n * 4:] *= np.linspace(1, 0, n * 4)
    grenze = 0.1 * np.abs(a).max()
    return a * min(0.95 / np.abs(a).max(), 0.16 / np.sqrt(np.mean(a[np.abs(a) > grenze] ** 2)))

def sprich(id):
    """Satz mit fester Aussprache der Namen (nur für die Sprachausgabe, Untertitel bleiben)"""
    t = J['zeilen'][id][1]
    for a, b in R['aussprache'].items(): t = re.sub(rf'\b{a}\b', b, t)
    return t

def wort(t): return re.sub(r'[^a-zäöüß ]', '', t.lower().replace('-', ' ')).split()
def treffer(soll, ist):
    a, b = ''.join(wort(soll)), ''.join(wort(ist))
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()

def vorlagen(ziel, nur):
    m = lade('VoiceDesign')
    for wer, F in R['figuren'].items():
        if nur and wer not in nur: continue
        for st, (text, ton) in F['stimmungen'].items():
            w, sr = m.generate_voice_design(text=[text] * 6, language=['German'] * 6, instruct=[f"{F['stimme']} {ton}"] * 6)
            for i, a in enumerate(w): sf.write(ziel / f'{wer}-{st}-{i}.wav', schneide(a, sr), sr)
            print(wer, st, [f'{len(a) / sr:.1f}' for a in w], flush=True)

def zeilen(ziel, nur):
    m = lade('Base'); gruppen = {}
    for id, z in J['zeilen'].items():
        if z[0] not in R['figuren']: print(id, 'ohne Stimme in regie.json:', z[0]); continue
        if not nur or id in nur: gruppen.setdefault((z[0], stimmung(id, z[0])), []).append(id)
    for (wer, st), ids in gruppen.items():
        p = m.create_voice_clone_prompt(ref_audio=str(VOR / f'{wer}-{st}.wav'), ref_text=R['figuren'][wer]['stimmungen'][st][0])
        # Klangfarbe immer von der Hauptstimmung, nur Gefühl und Sprechweise von der Vorlage der Stimmung: bleibt dieselbe Person
        haupt = next(iter(R['figuren'][wer]['stimmungen']))
        p[0].ref_spk_embedding = m.create_voice_clone_prompt(ref_audio=str(VOR / f'{wer}-{haupt}.wav'), x_vector_only_mode=True)[0].ref_spk_embedding
        jobs = [(id, k) for id in ids for k in range(3)]
        jobs.sort(key=lambda j: len(J['zeilen'][j[0]][1]))
        for i in range(0, len(jobs), 6):
            t = jobs[i:i + 6]
            w, sr = m.generate_voice_clone(text=[sprich(id) for id, _ in t], language=['German'] * len(t), voice_clone_prompt=p * len(t))
            for (id, k), a in zip(t, w): sf.write(ziel / f'{id}-{k}.wav', schneide(a, sr), sr)
        print(wer, st, len(ids), flush=True)

def einzeln(ziel, nur):
    m = lade('VoiceDesign'); jobs = [(F, id) for F in R['einzeln'].values() for id in F['zeilen'] if not nur or id in nur for _ in range(5)]
    for i in range(0, len(jobs), 10):
        t = jobs[i:i + 10]
        w, sr = m.generate_voice_design(text=[sprich(id) for _, id in t], language=['German'] * len(t), instruct=[F['stimme'] + ' ' + F['zeilen'][id] for F, id in t])
        for k, ((_, id), a) in enumerate(zip(t, w)): sf.write(ziel / f'{id}-{(i + k) % 5}.wav', schneide(a, sr), sr)

def waehlen(quelle, ziel):
    m = lade('Base')
    def klang(f): return m.create_voice_clone_prompt(ref_audio=str(f), x_vector_only_mode=True)[0].ref_spk_embedding.float().cpu().numpy().ravel()
    B = {f.stem: klang(f) for f in VOR.glob('*.wav')}; mitte_k = np.mean(list(B.values()), 0)
    def gleich(a, b): a, b = a - mitte_k, b - mitte_k; return float(a @ b / np.linalg.norm(a) / np.linalg.norm(b))
    T = {}
    for f in quelle.glob('text*.json'): T.update(json.loads(f.read_text('utf8')))
    for id, z in J['zeilen'].items():
        v = []
        for f in sorted(quelle.glob(f'{id}-?.wav')):
            a, sr = sf.read(f); v.append((treffer(z[1], T.get(f.stem) or ''), len(a) / sr, f, a, sr, gleich(klang(f), B[f"{z[0]}-{next(iter(R['figuren'][z[0]]['stimmungen']))}"])))
        if not v: continue
        mitte = float(np.median([x[1] for x in v]))
        # Verständlichkeit und Ähnlichkeit zur Figur zählen, Ausreißer in der Länge (verschluckt, angehängt) kosten Punkte
        b = max(v, key=lambda x: x[0] + 0.5 * x[5] - 0.5 * abs(x[1] / mitte - 1))
        a, h = b[3], R['figuren'][z[0]].get('hoehe', 1)  # hoehe < 1: Stimme tiefer (minimal langsamer abgespielt)
        if h != 1: import librosa; a = librosa.resample(a, orig_sr=int(b[4] * h), target_sr=b[4])
        sf.write(ziel / f'{id}.wav', np.clip(a, -.98, .98), b[4], subtype='PCM_16')
        print(f"{id:8} {b[0]:.2f} gleich {b[5]:.2f} {b[1]:4.1f}s {len(z[1]) / b[1]:4.1f} Z/s {b[2].stem} | {T.get(b[2].stem)}")

if __name__ == '__main__':
    was, ordner = sys.argv[1], pathlib.Path(sys.argv[2]); ordner.mkdir(parents=True, exist_ok=True)
    if was == 'waehlen': z = pathlib.Path(sys.argv[3]); z.mkdir(parents=True, exist_ok=True); waehlen(ordner, z)
    else: {'vorlagen': vorlagen, 'zeilen': zeilen, 'einzeln': einzeln}[was](ordner, sys.argv[3].split(',') if len(sys.argv) > 3 else None)
