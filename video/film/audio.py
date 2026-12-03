"""Builds the film's soundtrack from out/events.json (written by render-film.cjs).
Every sound effect is placed so its MEASURED PEAK lands on its event, then the mix is
loudness-normalised to -14 LUFS.   python3 video/film/audio.py  ->  out/film-audio.wav"""
import json, os, subprocess, wave
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(D, "audio"); O = os.path.join(D, "out")
SR = 48000
def load(name):
    w = wave.open(os.path.join(A, name + ".wav")); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return x.reshape(-1, 2)
def env(x, ms=5):
    m = np.abs(x).mean(1); k = int(SR * ms / 1000); return np.convolve(m, np.ones(k) / k, "same")
def peak(x): return int(np.argmax(env(x)))

NAME = os.environ.get("NAME", "film")  # which film: "film" or e.g. "promo"
SFX = os.environ.get("SFX", "1") != "0"  # SFX=0 -> music only
info = json.load(open(os.path.join(O, "events.json" if NAME == "film" else NAME + "-events.json"))); dur = info["duration"]
n = int(dur * SR) + SR
mix = np.zeros((n, 2), np.float32)

# music: starts 12 beats before its drop
song = load("song"); s0 = int(info["songOffset"] * SR); part = song[s0:s0 + n]
mix[:len(part)] += part * 0.55
fade = int(0.08 * SR); mix[:fade] *= np.linspace(0, 1, fade)[:, None]  # no click where the song is cut in

# single keystrokes cut out of the typing recording (each onset + 90 ms, with a short fade-out)
typing = load("typing"); e = env(typing, 3); th = e.max() * 0.25
on = np.where((e[1:] > th) & (e[:-1] <= th))[0]
on = [o for i, o in enumerate(on) if i == 0 or o - on[i - 1] > SR * 0.06]
keys = []
for o in on[:40]:
    c = typing[max(0, o - int(0.004 * SR)): o + int(0.09 * SR)].copy()
    c *= np.linspace(1, 0, len(c))[:, None] ** 2
    keys.append(c / (np.abs(c).max() + 1e-9))
fx = {"send": (load("send"), 0.9), "whoosh": (load("whoosh"), 0.7), "toss": (load("toss"), 0.6),
      "impact": (load("impact"), 0.9), "swoosh": (load("swoosh"), 0.6), "click": (load("click"), 0.8),
      "success": (load("success"), 0.7), "fill": (load("fill"), 0.75), "sparkle": (load("sparkle"), 0.7)}
# long files: keep only a short lead-in before the peak (the impact's build-up would fight the music)
for name, pre in {"impact": 0.25, "fill": 0.5}.items():
    c, g = fx[name]
    c = c[max(0, peak(c) - int(pre * SR)):].copy()
    ramp = int(0.05 * SR); c[:ramp] *= np.linspace(0, 1, ramp)[:, None]  # no click at the cut
    fx[name] = (c, g)

def place(clip, t, g):
    p = peak(clip); i = int(t * SR) - p
    a = max(0, -i); i = max(0, i); seg = clip[a:a + (n - i)]
    mix[i:i + len(seg)] += seg * g

rng = np.random.default_rng(3)
for ev in (info["events"] if SFX else []):
    if ev["kind"] == "key":
        place(keys[ev["v"] % len(keys)], ev["t"], 0.32 * 10 ** (rng.uniform(-3, 1) / 20))
    else:
        clip, g = fx[ev["kind"]]; place(clip, ev["t"], g * ev.get("g", 1))  # optional per-event loudness

mix = mix[:int(dur * SR)]
mix[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))[:, None]  # soft tail on the end card
raw = os.path.join(O, NAME + "-audio-raw.wav")
with wave.open(raw, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", "loudnorm=I=-14:TP=-1:LRA=11", "-ar", str(SR), os.path.join(O, NAME + "-audio.wav")], check=True)
print("keys cut:", len(keys), "| peaks (ms):", {k: round(peak(c) / SR * 1000) for k, (c, _) in fx.items()})
