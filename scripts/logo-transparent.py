# Κάνει διάφανο το λευκό φόντο του logo και το κόβει γύρω από τα γράμματα.
#   python3 scripts/logo-transparent.py design/logo-roka-original.png design/logo-roka.png
#   python3 scripts/logo-transparent.py design/logo-roka-original.png src/assets/logo-roka.webp 720
import sys
from collections import deque
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
W, H = im.size
px = im.load()
white = bytearray(W * H)
for y in range(H):
    for x in range(W):
        r, g, b, _ = px[x, y]
        if min(r, g, b) >= 225:
            white[y * W + x] = 1
seen = bytearray(W * H)
clear = bytearray(W * H)
for start in range(W * H):
    if not white[start] or seen[start]:
        continue
    comp = []
    q = deque([start]); seen[start] = 1; border = False
    while q:
        i = q.popleft(); comp.append(i)
        x, y = i % W, i // W
        if x == 0 or y == 0 or x == W - 1 or y == H - 1:
            border = True
        for j in (i - 1 if x > 0 else -1, i + 1 if x < W - 1 else -1, i - W if y > 0 else -1, i + W if y < H - 1 else -1):
            if j >= 0 and white[j] and not seen[j]:
                seen[j] = 1; q.append(j)
    # Φόντο: ό,τι αγγίζει την άκρη ή είναι μεγάλη τρύπα (μέσα στα γράμματα). Οι μικρές λάμψεις μένουν.
    if border or len(comp) > 400:
        for i in comp:
            clear[i] = 1
for i in range(W * H):
    if clear[i]:
        x, y = i % W, i // W
        px[x, y] = (255, 255, 255, 0)
bbox = im.getchannel('A').getbbox()
pad = 6
im = im.crop((bbox[0] - pad, bbox[1] - pad, bbox[2] + pad, bbox[3] + pad))
w = int(sys.argv[3]) if len(sys.argv) > 3 else im.width
im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
im.save(out, "WEBP", quality=90, alpha_quality=100, method=6) if out.endswith(".webp") else im.save(out, optimize=True)
print(im.size)
