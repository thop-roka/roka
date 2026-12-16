"""Βάζει αριθμημένα βελάκια στα screenshots του οδηγού και τα σώζει ως WebP.

    python3 scripts/guide/annotate.py <φάκελος με τα PNG και shots.json> public/guide/img

Οι θέσεις των κουμπιών έρχονται από το shots.json (shoot.mjs).
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ACCENT = (232, 89, 12)
WHITE = (255, 255, 255)
ARROW = 64  # μήκος βέλους σε CSS px
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def arrow_points(m, side, s, size):
    """Αρχή και τέλος του βέλους (σε pixels εικόνας), με αλλαγή πλευράς αν βγαίνει έξω."""
    x, y, w, h = m["x"] * s, m["y"] * s, m["w"] * s, m["h"] * s
    cx, cy, gap, length = x + w / 2, y + h / 2, 8 * s, ARROW * s
    options = {
        "left": ((x - gap - length, cy), (x - gap, cy)),
        "right": ((x + w + gap + length, cy), (x + w + gap, cy)),
        "up": ((cx, y - gap - length), (cx, y - gap)),
        "down": ((cx, y + h + gap + length), (cx, y + h + gap)),
    }
    margin = 26 * s
    order = [side] + [o for o in ("up", "down", "left", "right") if o != side]
    for o in order:
        (sx, sy), end = options[o]
        if margin <= sx <= size[0] - margin and margin <= sy <= size[1] - margin:
            return (sx, sy), end, o
    return options[side][0], options[side][1], side


def draw_arrow(d, start, end, s):
    (sx, sy), (ex, ey) = start, end
    head = 15 * s
    dx, dy = ex - sx, ey - sy
    norm = max((dx * dx + dy * dy) ** 0.5, 1)
    ux, uy = dx / norm, dy / norm
    base = (ex - ux * head, ey - uy * head)
    left = (base[0] - uy * head * 0.6, base[1] + ux * head * 0.6)
    right = (base[0] + uy * head * 0.6, base[1] - ux * head * 0.6)
    for width, color in ((9 * s, WHITE), (5 * s, ACCENT)):
        d.line([start, base], fill=color, width=width)
    d.polygon([(ex + ux * 2 * s, ey + uy * 2 * s), left, right], fill=WHITE)
    d.polygon([end, left, right], fill=ACCENT)


def annotate(src: Path, dst: Path):
    meta = json.loads((src / "shots.json").read_text())
    s = meta["scale"]
    font = ImageFont.truetype(FONT, 17 * s)
    dst.mkdir(parents=True, exist_ok=True)
    for shot in meta["shots"]:
        img = Image.open(src / f"{shot['name']}.png").convert("RGB")
        d = ImageDraw.Draw(img)
        for m in shot["marks"]:
            pad = 5 * s
            box = [m["x"] * s - pad, m["y"] * s - pad, (m["x"] + m["w"]) * s + pad, (m["y"] + m["h"]) * s + pad]
            d.rounded_rectangle(box, radius=14 * s, outline=WHITE, width=7 * s)
            d.rounded_rectangle(box, radius=14 * s, outline=ACCENT, width=4 * s)
        for m in shot["marks"]:
            if m["side"] == "badge":
                # Πλαίσιο με αριθμό στη γωνία, χωρίς βέλος (για φαρδιά κουμπιά).
                start = (max(m["x"] * s - 4 * s, 18 * s), m["y"] * s - 4 * s)
            else:
                start, end, _ = arrow_points(m, m["side"], s, img.size)
                draw_arrow(d, start, end, s)
            r = 17 * s
            d.ellipse([start[0] - r, start[1] - r, start[0] + r, start[1] + r], fill=ACCENT, outline=WHITE, width=3 * s)
            d.text(start, str(m["n"]), font=font, fill=WHITE, anchor="mm")
        if shot["crop"]:
            y0, y1 = shot["crop"]
            img = img.crop((0, y0 * s, img.width, y1 * s))
        img.save(dst / f"{shot['name']}.webp", "WEBP", quality=80, method=6)
        print("✓", shot["name"])


if __name__ == "__main__":
    annotate(Path(sys.argv[1]), Path(sys.argv[2]))
