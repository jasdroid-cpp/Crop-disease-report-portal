import json
import math
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
CLIPS = os.path.join(ROOT, "clips")
os.makedirs(CLIPS, exist_ok=True)

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
W, H, FPS = 1920, 1080, 30
FDIR = "C:/Windows/Fonts/"
F_BOLD = FDIR + "segoeuib.ttf"
F_BLACK = FDIR + "ariblk.ttf"
F_REG = FDIR + "segoeui.ttf"

with open(os.path.join(ROOT, "timing.json"), encoding="utf-8") as f:
    TIMING = json.load(f)
SCENES = TIMING["scenes"]
OVERLAP = TIMING["overlap"]
TOTAL = TIMING["total"]

# palette
GREEN = (46, 125, 50)
GREEN_D = (22, 85, 38)
LIME = (150, 225, 120)
ORANGE = (232, 126, 22)
ORANGE_D = (150, 70, 5)
BLUE = (35, 115, 200)
TEAL = (0, 150, 160)
GOLD = (255, 205, 60)
PURPLE = (122, 72, 175)
PINK = (214, 60, 130)
NAVY = (10, 24, 35)
WHITE = (255, 255, 255)

_fonts = {}


def font(path, size):
    key = (path, size)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(path, size)
    return _fonts[key]


def text_size(text, fnt):
    d = ImageDraw.Draw(Image.new("RGBA", (4, 4)))
    b = d.textbbox((0, 0), text, font=fnt)
    return b[2] - b[0], b[3] - b[1]


def make_glow(color, peak=95, size=96):
    yy, xx = np.mgrid[0:size, 0:size]
    r = np.sqrt((xx - size / 2 + 0.5) ** 2 + (yy - size / 2 + 0.5) ** 2) / (size / 2)
    a = np.clip(1 - r, 0, 1) ** 2 * peak
    arr = np.zeros((size, size, 4), dtype=np.uint8)
    arr[..., 0] = color[0]
    arr[..., 1] = color[1]
    arr[..., 2] = color[2]
    arr[..., 3] = a.astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


GLOWS = [
    make_glow((255, 245, 200), 100),
    make_glow((255, 215, 110), 85),
    make_glow((180, 255, 170), 75),
]


def sprite_alpha(sp, a):
    if a >= 0.999:
        return sp
    sp = sp.copy()
    sp.putalpha(sp.getchannel("A").point(lambda v: int(v * a)))
    return sp


def ease_out_cubic(p):
    return 1 - (1 - p) ** 3


def ease_out_back(p):
    c1 = 1.70158
    c3 = c1 + 1
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2


# ----------------------------------------------------------------------------
# Sprite builders (all sprites are RGBA with symmetric PAD so center is content center)
# ----------------------------------------------------------------------------
PAD = 14


def base_sprite(w, h, radius, fill, outline=None, outline_w=0, shadow=0.30):
    img = Image.new("RGBA", (w + PAD * 2, h + PAD * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if shadow > 0:
        d.rounded_rectangle(
            (PAD + 5, PAD + 7, PAD + w + 5, PAD + h + 7),
            radius=radius,
            fill=(0, 0, 0, int(255 * shadow)),
        )
    d.rounded_rectangle(
        (PAD, PAD, PAD + w, PAD + h), radius=radius, fill=fill, outline=outline, width=outline_w
    )
    return img, d


def make_pill(text, size=34, fg=WHITE, bg=GREEN, border=None, font_path=F_BOLD, padx=26, pady=13, radius=22, shadow=0.3):
    fnt = font(font_path, size)
    tw, th = text_size(text, fnt)
    w, h = tw + padx * 2, th + pady * 2
    img, d = base_sprite(w, h, radius, bg, outline=border, outline_w=3 if border else 0, shadow=shadow)
    d.text((PAD + w / 2, PAD + h / 2 - 2), text, font=fnt, fill=fg, anchor="mm")
    return img


def make_card(name, lines, accent, width, height, name_size=42, line_size=25, bg=(12, 28, 42, 225), name_color=WHITE, line_color=(235, 245, 235)):
    img, d = base_sprite(width, height, 18, bg, outline=accent, outline_w=4, shadow=0.35)
    # accent left bar
    d.rounded_rectangle((PAD + 6, PAD + 10, PAD + 16, PAD + height - 10), radius=5, fill=accent)
    d.text((PAD + 32, PAD + 14), name, font=font(F_BOLD, name_size), fill=name_color)
    # underline accent
    nw, nh = text_size(name, font(F_BOLD, name_size))
    yy = PAD + 14 + nh + 12
    d.line((PAD + 32, yy, PAD + width - 20, yy), fill=(255, 255, 255, 55), width=2)
    for i, ln in enumerate(lines):
        d.text((PAD + 32, yy + 10 + i * (line_size + 8)), ln, font=font(F_REG, line_size), fill=line_color)
    return img


def make_header(num, title, color, width_hint=0):
    fnt = font(F_BOLD, 40)
    nf = font(F_BLACK, 40)
    tw, th = text_size(title, fnt)
    nw, _ = text_size(num, nf)
    w = nw + 28 + tw + 52
    h = 82
    img, d = base_sprite(w, h, 41, (12, 28, 42, 215), outline=color, outline_w=4, shadow=0.35)
    # badge circle
    d.ellipse((PAD + 8, PAD + 8, PAD + 72, PAD + 72), fill=color)
    d.text((PAD + 40, PAD + 38), num, font=nf, fill=WHITE, anchor="mm")
    d.text((PAD + 88, PAD + h / 2 - 2), title, font=fnt, fill=WHITE, anchor="lm")
    return img


def make_title_band():
    w, h = W, 132
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    # vertical gradient dark green
    for y in range(h):
        a = int(215 * (1 - (y / h) ** 2.2) + 30)
        arr[y, :, 0] = 8
        arr[y, :, 1] = 46
        arr[y, :, 2] = 28
        arr[y, :, 3] = min(235, a)
    img = Image.fromarray(arr, "RGBA")
    d = ImageDraw.Draw(img)
    # fit a single-line title inside the free sky above the turban
    text1, text2 = "TYPES OF FERTILIZERS", "IN AGRICULTURE"
    size = 64
    while size > 30:
        fnt = font(F_BLACK, size)
        w1 = text_size(text1 + " ", fnt)[0]
        w2 = text_size(text2, fnt)[0]
        if w1 + w2 <= 1680:
            break
        size -= 2
    fnt = font(F_BLACK, size)
    w1 = text_size(text1 + " ", fnt)[0]
    w2 = text_size(text2, fnt)[0]
    x0 = (W - (w1 + w2)) / 2
    y = 40
    d.text((x0 + 2, y + 4), text1, font=fnt, fill=(0, 0, 0, 150), anchor="lm")
    d.text((x0 + w1 + 2, y + 4), text2, font=fnt, fill=(0, 0, 0, 150), anchor="lm")
    d.text((x0, y), text1, font=fnt, fill=WHITE, anchor="lm")
    d.text((x0 + w1, y), text2, font=fnt, fill=GOLD, anchor="lm")
    d.rounded_rectangle((W / 2 - 160, 86, W / 2 + 160, 92), radius=3, fill=LIME)
    return img


def make_subtitle(text):
    fnt = font(F_BOLD, 40)
    tw, th = text_size(text, fnt)
    maxw = 1700
    lines = [text]
    if tw > maxw:
        words = text.split()
        lines, cur = [], ""
        for wd in words:
            test = (cur + " " + wd).strip()
            if text_size(test, fnt)[0] > maxw and cur:
                lines.append(cur)
                cur = wd
            else:
                cur = test
        if cur:
            lines.append(cur)
    lw = max(text_size(ln, fnt)[0] for ln in lines)
    lh = th + 12
    w = lw + 56
    h = lh * len(lines) + 26
    img = Image.new("RGBA", (w + 12, h + 12), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((8, 9, w + 8, h + 9), radius=18, fill=(0, 0, 0, 120))
    d.rounded_rectangle((2, 2, w + 2, h + 2), radius=18, fill=(8, 26, 20, 215), outline=(255, 255, 255, 70), width=2)
    for i, ln in enumerate(lines):
        d.text((w / 2 + 2, 16 + i * lh + th / 2), ln, font=fnt, fill=WHITE, anchor="mm", stroke_width=1, stroke_fill=(0, 0, 0, 200))
    return img


def make_closing_card():
    fnts = [font(F_BLACK, 64), font(F_BLACK, 64), font(F_BLACK, 64)]
    texts = ["Use the Right Fertilizer,", "Grow Healthy Crops,", "Build a Better Future!"]
    cols = [GOLD, LIME, WHITE]
    widths = [text_size(t, f)[0] for t, f in zip(texts, fnts)]
    w = max(widths) + 110
    h = 3 * 92 + 78
    img, d = base_sprite(w, h, 34, (8, 40, 28, 215), outline=GOLD, outline_w=5, shadow=0.4)
    d.text((PAD + w / 2, PAD + 38), "TYPES OF FERTILIZERS", font=font(F_BOLD, 26), fill=(200, 240, 200), anchor="mm")
    d.line((PAD + 120, PAD + 66, PAD + w - 120, PAD + 66), fill=(255, 255, 255, 70), width=2)
    lines = []
    for i, (tx, f, c) in enumerate(zip(texts, fnts, cols)):
        y = PAD + 78 + i * 92 + 40
        d.text((PAD + w / 2, y), tx, font=f, fill=c, anchor="mm", stroke_width=2, stroke_fill=(0, 0, 0, 160))
        lines.append((PAD + w / 2, y))
    return img, lines


# ----------------------------------------------------------------------------
# Scene-specific labels
# ----------------------------------------------------------------------------
def word_time(scene, chunk_idx, needle, speed=1.0):
    ch = scene["chunks"][chunk_idx]
    low = ch["text"].lower()
    i = low.find(needle.lower())
    if i < 0:
        i = 0
    frac = i / max(1, len(ch["text"]))
    return ch["start"] + frac * ch["dur"] * speed


def build_overlays(sid, sc):
    """Return list of dicts: sprite, cx, cy, t0, mode, name"""
    items = []
    chunks = sc["chunks"]

    if sid == "s01_title":
        band = make_title_band()
        items.append(dict(sp=band, cx=W / 2, cy=H / 2, t0=0.15, mode="slide_down", name="band"))

    elif sid == "s02_what":
        c1 = make_pill("Adds nutrients to the soil", 34, fg=GREEN_D, bg=(255, 255, 255, 232), border=GREEN)
        c2 = make_pill("Strong, green & healthy plants", 34, fg=(160, 80, 0), bg=(255, 250, 235, 235), border=ORANGE)
        items.append(dict(sp=c1, cx=410, cy=82, t0=chunks[0]["start"], mode="slide_up", name="c1"))
        items.append(dict(sp=c2, cx=1510, cy=82, t0=chunks[1]["start"] + 0.5, mode="slide_up", name="c2"))

    elif sid == "s03_organic":
        items.append(dict(sp=make_header("1", "Organic Fertilizers", GREEN), cx=0, cy=0, t0=0.25, mode="header", name="hdr"))
        labels = [
            ("Compost", 350, GREEN, "compost,"),
            ("Vermicompost", 748, (120, 82, 45), "vermicompost"),
            ("Farmyard Manure", 1175, (150, 100, 30), "farmyard"),
            ("Bone Meal", 1535, (90, 90, 110), "bone meal"),
        ]
        for txt, cx, col, key in labels:
            t0 = word_time(sc, 2, key, 0.55)
            sp = make_pill(txt, 32, fg=WHITE, bg=(12, 28, 42, 225), border=col, padx=22, pady=12)
            items.append(dict(sp=sp, cx=cx, cy=812, t0=t0, mode="pop", name=txt))

    elif sid == "s04_organic_soil":
        items.append(dict(sp=make_header("1", "Organic Fertilizers", GREEN), cx=0, cy=0, t0=0.25, mode="header", name="hdr"))
        c1 = make_pill("Slow nutrient release", 34, fg=WHITE, bg=(46, 125, 50, 235), border=LIME)
        c2 = make_pill("Improves soil health & soil life", 34, fg=WHITE, bg=(46, 125, 50, 235), border=LIME)
        items.append(dict(sp=c1, cx=800, cy=80, t0=chunks[0]["start"] + 0.8, mode="slide_up", name="c1"))
        items.append(dict(sp=c2, cx=820, cy=165, t0=chunks[1]["start"] + 0.8, mode="slide_up", name="c2"))

    elif sid == "s05_chemical_bags":
        items.append(dict(sp=make_header("2", "Chemical Fertilizers", ORANGE), cx=0, cy=0, t0=0.25, mode="header", name="hdr"))
        # bag labels placed on blank white label areas of the bags
        bags = [
            ("UREA", 0.238, 0.556, BLUE, "urea"),
            ("DAP", 0.420, 0.562, ORANGE_D, "dap"),
            ("MOP", 0.604, 0.566, GREEN_D, "mop"),
            ("NPK", 0.787, 0.570, (170, 110, 0), "npk"),
        ]
        for name, u, v, col, key in bags:
            t0 = word_time(sc, 2, key, 0.55)
            f = font(F_BLACK, 52)
            tw, th = text_size(name, f)
            w, h = tw + 30, th + 22
            sp, d = base_sprite(w, h, 10, (255, 255, 250, 248), outline=col, outline_w=4, shadow=0.15)
            d.text((PAD + w / 2, PAD + h / 2 - 3), name, font=f, fill=col, anchor="mm")
            items.append(dict(sp=sp, uv=(u, v), cx=0, cy=0, t0=t0, mode="pop", name=name))

    elif sid == "s06_chemical_nutrients":
        items.append(dict(sp=make_header("2", "Chemical Fertilizers", ORANGE), cx=0, cy=0, t0=0.25, mode="header", name="hdr"))
        cards = [
            ("UREA", ["Nitrogen (N)", "Helps leaves grow green"], BLUE),
            ("DAP", ["Nitrogen + Phosphorus", "Supports roots & early growth"], ORANGE),
            ("MOP", ["Potassium (K)", "Helps resist disease"], (60, 155, 70)),
            ("NPK", ["Nitrogen + Phosphorus + Potassium", "Balanced plant growth"], (205, 150, 10)),
        ]
        cw, chh = 440, 160
        xs = [48 + cw / 2 + i * (cw + 20) for i in range(4)]
        for i, (nm, lines, col) in enumerate(cards):
            sp = make_card(nm, lines, col, cw, chh, name_size=38, line_size=23)
            items.append(dict(sp=sp, cx=xs[i], cy=826, t0=chunks[i]["start"], mode="slide_up", name=nm))

    elif sid == "s07_biofertilizers":
        items.append(dict(sp=make_header("3", "Biofertilizers", TEAL), cx=0, cy=0, t0=0.25, mode="header", name="hdr"))
        c1 = make_pill("Beneficial microorganisms", 34, fg=WHITE, bg=(0, 125, 135, 235), border=(160, 240, 245))
        c2 = make_pill("Make nutrients available to plants", 34, fg=(0, 80, 90), bg=(235, 255, 250, 235), border=TEAL)
        c3 = make_pill("Improve soil fertility naturally", 32, fg=WHITE, bg=(0, 125, 135, 235), border=(160, 240, 245))
        items.append(dict(sp=c1, cx=1400, cy=84, t0=chunks[1]["start"] + 0.9, mode="slide_up", name="c1"))
        items.append(dict(sp=c2, cx=820, cy=172, t0=chunks[1]["start"] + 2.0, mode="slide_up", name="c2"))
        items.append(dict(sp=c3, cx=380, cy=838, t0=chunks[2]["start"], mode="pop", name="c3"))

    elif sid == "s08_bio_examples":
        items.append(dict(sp=make_header("3", "Biofertilizers — Examples", TEAL), cx=0, cy=0, t0=0.25, mode="header", name="hdr"))
        cards = [
            ("Rhizobium", ["Fixes nitrogen in", "roots of pulses"], (90, 140, 240)),
            ("Azotobacter", ["Fixes nitrogen", "in the soil"], (70, 180, 100)),
            ("Azospirillum", ["Supports", "root growth"], (240, 150, 50)),
            ("Mycorrhiza", ["Fungus helps roots", "absorb water & nutrients"], (210, 90, 180)),
        ]
        cw, chh = 440, 160
        xs = [48 + cw / 2 + i * (cw + 20) for i in range(4)]
        for i, (nm, lines, col) in enumerate(cards):
            sp = make_card(nm, lines, col, cw, chh, name_size=38, line_size=23)
            items.append(dict(sp=sp, cx=xs[i], cy=826, t0=chunks[i]["start"], mode="slide_up", name=nm))

    elif sid == "s09_compare":
        headers = [
            ("ORGANIC", 437, GREEN, chunks[0]["start"], ["Compost • Vermicompost", "Farmyard manure • Bone meal"]),
            ("CHEMICAL", 890, ORANGE, chunks[1]["start"], ["Urea • DAP", "MOP • NPK"]),
            ("BIOFERTILIZERS", 1320, TEAL, chunks[2]["start"], ["Rhizobium • Azotobacter", "Azospirillum • Mycorrhiza"]),
        ]
        for nm, cx, col, t0, lines in headers:
            sp = make_pill(nm, 38, fg=WHITE, bg=col, border=WHITE, padx=26, pady=10, radius=16)
            items.append(dict(sp=sp, cx=cx, cy=225, t0=t0, mode="pop", name=nm))
            card = make_card(nm.title(), lines, col, 500, 142, name_size=28, line_size=23, bg=(10, 24, 35, 225))
            items.append(dict(sp=card, cx=cx, cy=820, t0=t0 + 0.15, mode="slide_up", name=nm + "_card"))

    elif sid == "s10_healthy_farm":
        card, lines = make_closing_card()
        items.append(dict(sp=card, cx=W / 2, cy=212, t0=0.35, mode="slide_up", name="card"))

    return items


# ----------------------------------------------------------------------------
# Camera presets
# ----------------------------------------------------------------------------
CAMERA = {
    "s01_title": (1.03, 1.13, 0.50, 0.50, 0.50, 0.47),
    "s02_what": (1.15, 1.05, 0.50, 0.50, 0.52, 0.54),
    "s03_organic": (1.12, 1.08, 0.468, 0.532, 0.50, 0.50),
    "s04_organic_soil": (1.04, 1.15, 0.50, 0.50, 0.50, 0.56),
    "s05_chemical_bags": (1.07, 1.14, 0.478, 0.522, 0.50, 0.53),
    "s06_chemical_nutrients": (1.06, 1.17, 0.50, 0.50, 0.50, 0.55),
    "s07_biofertilizers": (1.16, 1.05, 0.50, 0.50, 0.50, 0.52),
    "s08_bio_examples": (1.12, 1.12, 0.52, 0.48, 0.50, 0.50),
    "s09_compare": (1.03, 1.11, 0.492, 0.508, 0.48, 0.52),
    "s10_healthy_farm": (1.13, 1.03, 0.50, 0.50, 0.50, 0.512),
}


def make_particles(seed, n=26):
    rng = np.random.default_rng(seed)
    parts = []
    for _ in range(n):
        parts.append(
            dict(
                x=rng.uniform(0, 1),
                y=rng.uniform(0, 1),
                g=int(rng.integers(0, 3)),
                sp=rng.uniform(0.018, 0.05),
                amp=rng.uniform(25, 70),
                ph=rng.uniform(0, 6.28),
                fr=rng.uniform(0.35, 0.9),
                size=rng.uniform(0.5, 1.35),
            )
        )
    return parts


def paste_center(frame, sp, cx, cy, alpha=1.0, scale=1.0, zoom_anchor=None):
    if alpha < 0.999:
        sp = sprite_alpha(sp, alpha)
    if scale != 1.0:
        w, h = sp.size
        nw, nh = max(1, int(w * scale)), max(1, int(h * scale))
        sp = sp.resize((nw, nh), Image.BILINEAR)
    x = int(round(cx - sp.size[0] / 2))
    y = int(round(cy - sp.size[1] / 2))
    frame.paste(sp, (x, y), sp)


def render_scene(sc_idx):
    sc = SCENES[sc_idx]
    sid = sc["id"]
    dur = sc["dur"]
    nframes = int(round(dur * FPS))
    img = Image.open(os.path.join(RAW, sc["image"])).convert("RGB")
    bw, bh = int(W * 1.4), int(H * 1.4)
    base = ImageOps.fit(img, (bw, bh), method=Image.LANCZOS, centering=(0.5, 0.5))
    z0, z1, cx0, cx1, cy0, cy1 = CAMERA[sid]
    overlays = build_overlays(sid, sc)
    parts = make_particles(100 + sc_idx * 7)

    # subtitles sprites
    subs = []
    for ch in sc["chunks"]:
        sp = make_subtitle(ch["text"])
        subs.append((ch["start"] - 0.06, ch["start"] + ch["dur"] + 0.16, sp))

    out = os.path.join(CLIPS, f"scene_{sc_idx:02d}_{sid}.mp4")
    cmd = [
        FFMPEG, "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", "-an",
        out,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    global_start = sc["start"]

    for fi in range(nframes):
        t = fi / FPS
        p = t / max(dur, 1e-6)
        e = p * p * (3 - 2 * p)
        z = z0 + (z1 - z0) * e
        cx_frac = cx0 + (cx1 - cx0) * e
        cy_frac = cy0 + (cy1 - cy0) * e
        # gentle sway
        cx_frac += 0.004 * math.sin(t * 0.55 + sc_idx)
        cy_frac += 0.003 * math.sin(t * 0.42 + sc_idx * 2)
        crop_w = bw / z
        crop_h = bh / z
        center_x = bw * cx_frac
        center_y = bh * cy_frac
        x0 = min(max(center_x - crop_w / 2, 0.0), bw - crop_w)
        y0 = min(max(center_y - crop_h / 2, 0.0), bh - crop_h)
        sx = crop_w / W
        sy = crop_h / H
        frame = base.transform((W, H), Image.AFFINE, (sx, 0, x0, 0, sy, y0), resample=Image.BICUBIC)

        # floating particles
        for pt in parts:
            px = (pt["x"] * W + t * 16 * (1 if pt["g"] != 2 else -1) + math.sin(t * pt["fr"] + pt["ph"]) * pt["amp"]) % (W + 80) - 40
            py = (pt["y"] * H - t * pt["sp"] * H) % (H + 80) - 40
            g = GLOWS[pt["g"]]
            size = int(96 * pt["size"])
            gs = g if size == 96 else g.resize((size, size), Image.BILINEAR)
            frame.paste(gs, (int(px - size / 2), int(py - size / 2)), gs)

        # overlays
        for it in overlays:
            t0 = it["t0"]
            if t < t0:
                continue
            mode = it["mode"]
            sp = it["sp"]
            cx, cy = it["cx"], it["cy"]
            if "uv" in it:
                u, v = it["uv"]
                cx = (u * bw - x0) * (W / crop_w)
                cy = (v * bh - y0) * (H / crop_h)
            if mode == "header":
                pr = min(1.0, (t - t0) / 0.45)
                ex = -260 * (1 - ease_out_cubic(pr))
                paste_center(frame, sp, 44 + sp.size[0] / 2 + ex, 52 + sp.size[1] / 2, alpha=min(1, pr * 2.2))
            elif mode == "slide_down":
                pr = min(1.0, (t - t0) / 0.55)
                ey = -40 * (1 - ease_out_cubic(pr))
                # band sprite is full width; cx=W/2, cy=H/2 => top at cy - h/2
                paste_center(frame, sp, W / 2, sp.size[1] / 2 + ey, alpha=min(1, pr * 2.5))
            elif mode == "slide_up":
                pr = min(1.0, (t - t0) / 0.45)
                dy = 42 * (1 - ease_out_cubic(pr))
                paste_center(frame, sp, cx, cy + dy, alpha=min(1, pr * 2.2))
            elif mode == "pop":
                pr = min(1.0, (t - t0) / 0.40)
                scale = 0.65 + 0.35 * ease_out_back(pr)
                paste_center(frame, sp, cx, cy, alpha=min(1, pr * 2.5), scale=scale)

        # special staggered closing lines (scene 10)
        if sid == "s10_healthy_farm":
            # card already draws all lines; add gentle shimmer? keep simple
            pass

        # subtitles
        for st, en, sp in subs:
            if st <= t <= en:
                a = min(1.0, (t - st) / 0.10)
                cx = W / 2
                cy = H - 58 - sp.size[1] / 2 + 6
                paste_center(frame, sp, cx, cy, alpha=a)

        # progress bar
        d = ImageDraw.Draw(frame)
        d.rectangle((0, H - 6, W, H), fill=(255, 255, 255, 70))
        prog = min(1.0, max(0.0, (global_start + t) / TOTAL))
        d.rectangle((0, H - 6, int(W * prog), H), fill=(255, 215, 70))

        proc.stdin.write(frame.tobytes())

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed for {sid}")
    return {"idx": sc_idx, "path": out, "frames": nframes, "dur": nframes / FPS}


def write_srt():
    lines = []
    n = 0
    for sc in SCENES:
        for ch in sc["chunks"]:
            n += 1
            st = ch["start_global"]
            en = min(TOTAL, ch["end_global"] + 0.1)

            def ts(x):
                h = int(x // 3600)
                m = int((x % 3600) // 60)
                s = int(x % 60)
                ms = int(round((x - int(x)) * 1000))
                return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

            lines.append(f"{n}\n{ts(st)} --> {ts(en)}\n{ch['text']}\n")
    with open(os.path.join(ROOT, "types-of-fertilizers.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def finalize(results):
    results = sorted(results, key=lambda r: r["idx"])
    inputs = []
    for r in results:
        inputs += ["-i", r["path"]]
    inputs += ["-i", os.path.join(ROOT, "audio", "voiceover.wav")]
    inputs += ["-i", os.path.join(ROOT, "audio", "music.wav")]

    transitions = ["fade", "smoothleft", "fade", "smoothright", "fade", "smoothleft", "fade", "smoothright", "fade"]
    fc = []
    prev = "[0:v]"
    offset = results[0]["dur"] - OVERLAP
    for i in range(1, len(results)):
        outl = f"[v{i}]" if i < len(results) - 1 else "[vout]"
        fc.append(f"{prev}[{i}:v]xfade=transition={transitions[i - 1]}:duration={OVERLAP}:offset={offset:.3f}{outl}")
        prev = outl
        offset += results[i]["dur"] - OVERLAP
    vi = len(results)
    mi = len(results) + 1
    fc.append(f"[{vi}:a]volume=1.0[vo]")
    fc.append(f"[{mi}:a]volume=0.26[mu]")
    fc.append("[vo][mu]amix=inputs=2:duration=first:dropout_transition=0,alimiter=limit=0.95[aout]")

    out = os.path.join(ROOT, "types-of-fertilizers.mp4")
    cmd = [
        FFMPEG, "-y", "-loglevel", "warning",
        *inputs,
        "-filter_complex", ";".join(fc),
        "-map", "[vout]", "-map", "[aout]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "44100",
        "-movflags", "+faststart", "-shortest",
        "-metadata", "title=Types of Fertilizers in Agriculture",
        "-metadata", "comment=Educational 3D cartoon animation. Voices and visuals generated for KrishiMitra.",
        out,
    ]
    print("running final mux...", flush=True)
    subprocess.run(cmd, check=True)
    print("final video:", out, flush=True)
    return out


if __name__ == "__main__":
    write_srt()
    only = None
    if len(sys.argv) > 1:
        only = int(sys.argv[1])
    if only is not None:
        res = [render_scene(only)]
        print(res)
        sys.exit(0)
    print("rendering", len(SCENES), "scenes...", flush=True)
    with ProcessPoolExecutor(max_workers=5) as ex:
        results = []
        for r in ex.map(render_scene, range(len(SCENES))):
            print("done", r["path"], r["frames"], flush=True)
            results.append(r)
    finalize(results)
