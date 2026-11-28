# Grades the intro photos so they all share ONE look (this is what makes the reference video feel premium):
#   crop to the subject (16:9 for full-screen shots), sharpen, black-and-white film tone with deep blacks
#   (colour kept only for space shots, and muted), a slight fisheye on the "history of work" shots.
#   python3 video/intro_grade.py <folder with the raw photos>   -> video/media/intro/*.jpg
# The SHOTS list says, per output file: source file, how to grade it, and where the subject is.
import sys, os, numpy as np
from PIL import Image, ImageFilter, ImageEnhance
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "media", "intro")

#  name,        source file,             kind,   look,    focus x, focus y, zoom (1 = widest 16:9 crop)
SHOTS = [
  ("c01", "new/u-hands.jpg",         "full", "keep",  0.50, 0.50, 1.00),  # Creation of Adam hands, pixel-dithered (founder's, Michelangelo = public domain)
  ("c02", "new/u-tesla.jpg",         "full", "mono",  0.45, 0.32, 1.00),  # Tesla + spiral coil (founder's photo, 1896, public domain)
  ("c03", "photos/08-cut.jpg",       "full", "mono",  0.50, 0.50, 0.85),  # eye
  ("c04", "new/flammarion.jpg",      "full", "mono",  0.50, 0.42, 1.00),  # Flammarion engraving
  ("c05", "photos/02-cut.jpg",       "full", "mono",  0.50, 0.42, 0.85),  # Vitruvian Man
  ("c06", "new/horse.jpg",           "full", "mono",  0.48, 0.50, 1.00),  # Muybridge galloping horse
  ("c07", "new/u-daumier.jpg",       "full", "warm",  0.45, 0.45, 1.00),  # Daumier, a lawyer pleading (1800s, public domain, founder's)
  ("c08", "new/earthrise.jpg",       "full", "space", 0.57, 0.64, 0.70),  # Earthrise (NASA)
  ("c09", "new/u-chess.jpg",         "full", "mono",  0.45, 0.24, 1.00),  # wireframe chess king on equations (founder's; maker unknown, swap if claimed)
  ("c10", "new/brain.jpg",           "full", "mono",  0.50, 0.45, 1.00),  # Gray's Anatomy brain
  ("bg",  "new/u-anatomy.jpg",       "full", "mono",  0.50, 0.22, 1.00),  # collage background (founder's anatomy chart)
  ("k01", "new/bluemarble.jpg",      "chip", "space"),
  ("k02", "new/horsegrid.jpg",       "chip", "mono"),
  ("k03", "new/eniac2.jpg",          "chip", "mono"),
  ("k04", "photos/14-collage.jpg",   "chip", "mono"),
  ("k05", "photos/11-collage.jpg",   "chip", "mono"),
  ("k06", "photos/13-collage.jpg",   "chip", "space"),
  ("k07", "new/switch.jpg",          "chip", "mono"),
  ("k08", "photos/16-collage.jpg",   "chip", "mono"),
  ("k09", "new/astronaut.jpg",       "chip", "space"),
  ("k10", "photos/12-collage.jpg",   "chip", "mono"),
  ("t01", "photos/21-timeline.jpg",  "full", "warm",  0.50, 0.45, 0.90),  # cave painting
  ("t02", "photos/22-timeline.jpg",  "full", "warm",  0.45, 0.55, 0.85),  # Egyptian tomb
  ("t03", "new/u-hypatia.jpg",       "full", "warm",  0.50, 0.41, 1.00),  # Hypatia observing the stars (1800s engraving, public domain, founder's)
  ("t04", "photos/25-timeline.jpg",  "full", "mono",  0.50, 0.50, 1.00),  # 1900s mill
  ("t05", "new/switch2.jpg",         "full", "mono",  0.55, 0.45, 1.00),  # switchboard
  ("t06", "photos/27-timeline.jpg",  "full", "mono",  0.50, 0.50, 1.00),  # 1920s office
  ("t07", "new/eniac.jpg",           "full", "mono",  0.50, 0.50, 1.00),  # ENIAC
  ("t08", "new/apollo_mc.jpg",       "full", "mono",  0.45, 0.45, 1.00),  # Apollo 11 launch control
  ("t09", "new/saturn.jpg",          "full", "mono",  0.52, 0.36, 0.62),  # Saturn V in flight
  ("t10", "photos/30-timeline.jpg",  "full", "mono",  0.55, 0.50, 1.00),  # laptop today
  ("end", "photos/31-end.jpg",       "full", "space", 0.55, 0.45, 0.95),  # Hubble star cluster
]
FISHEYE = {"t01", "t02", "t03", "t04", "t05", "t06", "t07", "t08", "t09", "t10"}

def crop169(im, fx, fy, zoom, nearest=False):
    W, H = im.size; a = 16 / 9
    cw = min(W, H * a) * zoom; ch = cw / a
    x = min(max(fx * W - cw / 2, 0), W - cw); y = min(max(fy * H - ch / 2, 0), H - ch)
    return im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((1920, 1080), Image.NEAREST if nearest else Image.LANCZOS)

def curve(x):  # normalise, then a gentle S-curve, deep (not crushed) blacks
    lo, hi = np.percentile(x, 1), np.percentile(x, 99.3)
    x = np.clip((x - lo) / max(1e-6, hi - lo), 0, 1)
    s = x * x * (3 - 2 * x)
    x = 0.45 * x + 0.55 * s
    return 0.035 + 0.94 * x

def grade(im, look):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
    if look == "mono":     # cool-neutral black and white, like silver prints
        l = curve(lum); out = np.stack([l * 0.985, l * 0.99, l * 1.0], -1)
    elif look == "warm":   # old stone and paint: almost mono, a hint of sepia
        l = curve(lum); out = np.stack([l, l * 0.93, l * 0.82], -1)
        out = 0.75 * out + 0.25 * a * (l / np.maximum(lum, 1e-3))[..., None]
    else:                  # space: keep colour but mute it, same black point
        l = curve(lum); ratio = (l / np.maximum(lum, 1e-3))[..., None]
        c = np.clip(a * ratio, 0, 1); out = 0.72 * c + 0.28 * l[..., None]
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))

def fisheye(im, k=0.18):  # barrel bulge, like the reference's history shots
    a = np.asarray(im); H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = (xx - W / 2) / (W / 2); ny = (yy - H / 2) / (W / 2)
    r2 = nx * nx + ny * ny; f = 1 - k * r2 + 0.04
    sx = np.clip(nx * f * (W / 2) + W / 2, 0, W - 1).astype(np.int32)
    sy = np.clip(ny * f * (W / 2) + H / 2, 0, H - 1).astype(np.int32)
    return Image.fromarray(a[sy, sx])

os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith(".jpg"): os.remove(os.path.join(OUT, f))
for s in SHOTS:
    name, src, kind, look = s[:4]
    im = Image.open(os.path.join(SRC, src)).convert("RGB")
    if kind == "full": im = crop169(im, *s[4:], nearest=(look == "keep"))
    else: im.thumbnail((1000, 1000), Image.LANCZOS)
    if look != "keep":
        im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
        im = grade(im, look)
    if name in FISHEYE: im = fisheye(im)
    im.save(os.path.join(OUT, name + ".jpg"), quality=90)
    print(name, im.size)
