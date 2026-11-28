# Original sound for intro.html (5s): a shutter click on every cut, a low thump on each
# timeline photo, and a soft airy swell under the caption. Made from numpy, nothing sampled.
#   python3 video/intro_audio.py  -> video/intro-audio.wav
import numpy as np, wave, os
SR = 44100; DUR = 5.0
rng = np.random.default_rng(3)
out = np.zeros(int(SR * DUR))
def add(sig, t, gain):
    i = int(t * SR); out[i:i + len(sig)] += gain * sig[: len(out) - i]
def click():  # shutter: two tiny noise bursts 18ms apart
    n = int(0.012 * SR); env = np.exp(-np.linspace(0, 9, n))
    a = rng.standard_normal(n) * env; b = rng.standard_normal(n) * env * 0.6
    s = np.zeros(int(0.04 * SR)); s[:n] += a; s[int(0.018 * SR):int(0.018 * SR) + n] += b
    return np.convolve(s, [1, -0.9], "same")  # brighten
def thump():
    n = int(0.18 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (90 - 200 * t) * t) * np.exp(-t * 22)
for k in range(10): add(click(), 0.0 + k * 0.1, 0.55)
for k in range(10): add(click(), 1.05 + k * 0.095, 0.4)
for k in range(10): add(thump(), 2.0 + k * 0.12, 0.7); add(click(), 2.0 + k * 0.12, 0.35)
# swell: filtered noise + a soft chord, 3.2s -> end
n = int(1.8 * SR); t = np.arange(n) / SR
pad = sum(np.sin(2 * np.pi * f * t) for f in (110, 164.8, 220, 329.6)) / 4
air = np.convolve(rng.standard_normal(n), np.ones(40) / 40, "same")
env = np.minimum(1, t / 0.6) * np.minimum(1, (1.8 - t) / 0.5)
add((pad * 0.5 + air * 0.6) * env, 3.2, 0.35)
out /= max(1e-9, np.abs(out).max()) / 0.85
pcm = (np.repeat(out[:, None], 2, 1) * 32767).astype("<i2")
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "intro-audio.wav")
w = wave.open(p, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
print("wrote", p)
