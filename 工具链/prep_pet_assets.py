import os
from pathlib import Path
from PIL import Image

ROOT = Path(r"C:\Users\ASUS\Desktop\四川专升本")
SRC = ROOT / "_backup" / "petsrc"
DST = ROOT / "升本工坊-v3.5.0" / "assets" / "pet"
DST.mkdir(parents=True, exist_ok=True)

bgs = ["bg-morning", "bg-night", "bg-rain", "bg-lib", "bg-roof", "bg-snow", "bg-canteen", "bg-classroom"]
sps = ["sp-uniform", "sp-hoodie", "sp-sweater", "sp-shirt", "sp-coat"]

for name in bgs:
    p = SRC / (name + ".png")
    im = Image.open(p).convert("RGB")
    # 裁到 16:9 再缩到 1600x900，避免拉伸
    w, h = im.size
    tw, th = 16, 9
    if w / h > tw / th:
        nw = int(h * tw / th)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = int(w * th / tw)
        im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im = im.resize((1600, 900), Image.LANCZOS)
    out = DST / (name.replace("bg-", "room-") + ".jpg")
    im.save(out, "JPEG", quality=82, optimize=True, progressive=True)
    print(out.name, round(out.stat().st_size / 1024), "KB")

for name in sps:
    p = SRC / (name + ".png")
    im = Image.open(p).convert("RGBA")
    # 收一下透明边，让不同服装的脚底对齐更稳
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    w, h = im.size
    scale = min(900 / w, 1200 / h)
    im = im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
    canvas = Image.new("RGBA", (900, 1200), (0, 0, 0, 0))
    canvas.paste(im, ((900 - im.width) // 2, 1200 - im.height))
    out = DST / (name.replace("sp-", "wear-") + ".webp")
    canvas.save(out, "WEBP", quality=88, method=6)
    print(out.name, round(out.stat().st_size / 1024), "KB")

# 原来的 room.jpg 留作默认，另存一份 1600x900 的规范尺寸
p = DST / "room.jpg"
im = Image.open(p).convert("RGB").resize((1600, 900), Image.LANCZOS)
im.save(p, "JPEG", quality=82, optimize=True, progressive=True)
print("room.jpg", round(p.stat().st_size / 1024), "KB")