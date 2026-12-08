# -*- coding: utf-8 -*-
"""手机视口截图：Chrome 的 --window-size 在 headless 下会被最小窗口宽度顶掉，
   截出来的是「宽视口内容裁成 390」，看起来像右侧被切。
   改用 iframe 固定 390×844，再截大图裁出来，得到的才是真机比例。"""
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.4.1"
OUT = ROOT / "_shots" / "v32"
TMP = ROOT / "_shots" / "_frame"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
W, H = 390, 844

PAGES = [
    ("01-小屋", "#/pet"),
    ("02-复盘", "#/pet/diary"),
    ("03-提醒", "#/pet/remind"),
    ("04-主观题", "#/pro"),
    ("05-小测", "#/quiz"),
    ("06-单词", "#/en"),
]

TPL = """<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#f5f1e7;overflow:hidden}
iframe{display:block;width:%dpx;height:%dpx;border:0;margin:0}</style></head>
<body><iframe scrolling="no" src="%s"></iframe></body></html>"""


def one(name, hash_):
    src = (SITE / "index.html").as_uri() + hash_
    page = TMP / (name + ".html")
    page.write_text(TPL % (W, H, src), "utf-8")
    shot = TMP / (name + ".full.png")
    cmd = [
        str(CHROME), "--headless=new", "--disable-gpu", "--hide-scrollbars",
        "--allow-file-access-from-files",
        "--window-size=%d,%d" % (W + 40, H + 40),
        "--virtual-time-budget=7000", "--run-all-compositor-stages-before-draw",
        "--no-first-run", "--no-default-browser-check",
        "--user-data-dir=" + str(TMP / "_profile"),
        "--screenshot=" + str(shot), page.as_uri(),
    ]
    subprocess.run(cmd, capture_output=True, timeout=90)
    if not shot.exists():
        print("  FAIL " + name)
        return False
    im = Image.open(shot)
    im.crop((0, 0, min(W, im.width), min(H, im.height))).save(OUT / (name + ".png"))
    print("  ok   %s  %dx%d" % (name, W, H))
    return True


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)
    bad = 0
    for n, h in PAGES:
        if not one(n, h):
            bad += 1
    print("完成，失败 %d 张" % bad)
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
