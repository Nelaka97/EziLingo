"""Records every Latvian word and sentence with the open "Aivars" voice (CC0).

pip install "sherpa-onnx<2" numpy   (ffmpeg must be on the PATH)
Download and unpack vits-piper-lv_LV-aivars-medium.tar.bz2 from
https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models
python tools/build-audio.py path/to/vits-piper-lv_LV-aivars-medium

Each lesson becomes one pack: 4 bytes header length, a JSON header
{text: [offset, length]}, then the mp3 clips one after another.
"""
import json, re, struct, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL = Path(sys.argv[1]) if len(sys.argv) > 1 else None
OUT = ROOT / "public/audio"

def strip(s): return re.sub(r"[\[\]]", "", s)

ONES = "nulle viens divi trīs četri pieci seši septiņi astoņi deviņi desmit vienpadsmit divpadsmit trīspadsmit četrpadsmit piecpadsmit sešpadsmit septiņpadsmit astoņpadsmit deviņpadsmit".split()
FEM = {1: "viena", 2: "divas", 3: "trīs", 4: "četras", 5: "piecas", 6: "sešas", 7: "septiņas", 8: "astoņas", 9: "deviņas"}
TENS = ["", "", "divdesmit", "trīsdesmit", "četrdesmit", "piecdesmit", "sešdesmit", "septiņdesmit", "astoņdesmit", "deviņdesmit"]

def number(n, fem=False):
    if n == 100: return "simts"
    if n < 20: return FEM[n] if fem and n in FEM else ONES[n]
    t, o = divmod(n, 10)
    return TENS[t] + (" " + (FEM[o] if fem else ONES[o]) if o else "")

def clock(h, m):
    if m == 0: return number(h)
    if m == 30: return "pus" + number(h % 12 + 1)
    return f"{number(h)} un {number(m, True)} minūtes"

def packs():
    load = lambda n: json.loads((ROOT / f"src/data/{n}.json").read_text())
    p = {}
    for w in load("words"):
        L = p.setdefault("w-" + w["topic"], [])
        L += [w["lv"], w["ex"]]
    for g in load("grammar"):
        L = p.setdefault(g["id"], [])
        L += [strip(e["lv"]) for part in g["parts"] for e in part["examples"]]
        L += [re.sub(r"^\d+:\d+ = ", "", re.sub(r" \((jūs|tu)\)$", "", q["text"])).replace("___", q["answer"]) for q in g["questions"]]
    for d in load("dialogues"): p[d["id"]] = [l["lv"] for l in d["lines"]]
    p["numbers"] = [number(n) for n in range(101)]
    p["clock"] = [clock(h, m) for h in range(1, 13) for m in range(0, 60, 5)]
    p["alphabet"] = "ā č ē ģ ī ķ ļ ņ š ū ž".split()
    return {k: list(dict.fromkeys(v)) for k, v in p.items()}

def make(item):
    import numpy as np, sherpa_onnx as so
    global TTS
    if "TTS" not in globals():
        v = so.OfflineTtsVitsModelConfig(model=str(next(MODEL.glob("*.onnx"))), tokens=str(MODEL / "tokens.txt"),
            data_dir=str(MODEL / "espeak-ng-data"), noise_scale=0.45, noise_scale_w=0.5, length_scale=1.12)
        TTS = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=v, num_threads=1)))
    name, texts = item
    head, body = {}, b""
    for t in texts:
        spoken = t if t[-1] in ".!?" else t + "."
        a = TTS.generate(spoken, sid=0, speed=1.0)
        x = np.array(a.samples, dtype=np.float32)
        loud = np.where(np.abs(x) > 0.012)[0]
        if len(loud): x = x[max(0, loud[0] - 900): loud[-1] + 2600]
        x = np.concatenate([np.zeros(700, np.float32), x * (0.89 / max(1e-4, np.abs(x).max())), np.zeros(700, np.float32)])
        mp3 = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(a.sample_rate), "-ac", "1", "-i", "-",
            "-c:a", "libmp3lame", "-b:a", "40k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"], input=x.tobytes(), capture_output=True, check=True).stdout
        head[t] = [len(body), len(mp3)]
        body += mp3
    h = json.dumps(head, ensure_ascii=False, separators=(",", ":")).encode()
    (OUT / f"{name}.bin").write_bytes(struct.pack("<I", len(h)) + h + body)
    return name, len(texts), len(body)

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    only = set(sys.argv[2:])
    items = [(k, v) for k, v in packs().items() if not only or k in only]
    n = size = 0
    with ProcessPoolExecutor(4) as ex:
        for name, c, s in ex.map(make, items): n += c; size += s
    print(f"{len(items)} packs, {n} clips, {size/1e6:.1f} MB")
