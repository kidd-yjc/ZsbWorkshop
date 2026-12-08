import os
from pathlib import Path
from PIL import Image

ROOT = Path(r"C:\Users\ASUS\Desktop\四川专升本")
SRC = ROOT / "_backup" / "petsrc"
DST = ROOT / "升本工坊-v3.5.0" / "assets" / "pet"

accs = {
    "ac-scarf": "ac-scarf",
    "ac-glasses": "ac-glasses",
    "ac-pin": "ac-pin",
    "ac-phone": "ac-phone",
    "ac-pick": "ac-pick",
}

for name, out in accs.items():
    p = SRC / (name + ".png")
    im = Image.open(p).convert("RGBA")
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    w, h = im.size
    canvas = Image.new("RGBA", (600, 600), (0, 0, 0, 0))
    scale = min(560 / w, 560 / h)
    im = im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
    canvas.paste(im, ((600 - im.width) // 2, (600 - im.height) // 2))
    o = DST / (out + ".webp")
    canvas.save(o, "WEBP", quality=88, method=6)
    print(o.name, round(o.stat().st_size / 1024), "KB")