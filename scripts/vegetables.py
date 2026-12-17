# Κόβει τα ζωγραφιστά λαχανικά από το λευκό φόντο και τα σώζει για την εφαρμογή.
#   python3 scripts/vegetables.py design/vegetables src/assets/vegetables
#
# Διάφανο γίνεται μόνο το λευκό που ακουμπά την άκρη της εικόνας: οι λάμψεις πάνω στα λαχανικά μένουν.
# Στο περίγραμμα το λευκό αφαιρείται από το χρώμα, για να μη μένει άσπρη γραμμή γύρω γύρω.
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

WHITE = 236  # από εδώ και πάνω θεωρείται φόντο
EDGE = 5  # πλάτος (px, μονός αριθμός) του μαλακού περιγράμματος
PAD = 4

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

for file in sorted(src.glob('*-original.png')):
    im = Image.open(file).convert('RGB')
    r, g, b = im.split()
    darkest = ImageChops.darker(ImageChops.darker(r, g), b)
    mask = darkest.point(lambda v: 0 if v >= WHITE else 255)
    ImageDraw.floodfill(mask, (0, 0), 128)
    solid = mask.point(lambda v: 0 if v == 128 else 255)
    # Σκόρπιες πινελιές μακριά από το λαχανικό φεύγουν.
    body = solid.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(7))
    inner = solid.filter(ImageFilter.MinFilter(EDGE))

    art = Image.new('RGBA', im.size)
    px, dst = im.load(), art.load()
    inside, near = inner.load(), body.load()
    for y in range(im.height):
        for x in range(im.width):
            if inside[x, y]:
                dst[x, y] = (*px[x, y], 255)
            elif near[x, y]:
                c = px[x, y]
                a = 255 - min(c)
                if a > 8:
                    dst[x, y] = (*(255 - (255 - v) * 255 // a for v in c), a)

    x0, y0, x1, y1 = art.getchannel('A').getbbox()
    art = art.crop((x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD))
    name = file.name.replace('-original.png', '.webp')
    art.save(out / name, 'WEBP', quality=88, alpha_quality=100, method=6)
    print(name, art.size)
