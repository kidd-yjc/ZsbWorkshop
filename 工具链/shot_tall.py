# -*- coding: utf-8 -*-
"""单页长图：看提醒页整页（含底部的「关掉也能响」面板）。"""
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.4.1"
OUT = ROOT / "_shots" / "v32"
TMP = ROOT / "_shots" / "_frame"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
W, H = 390, 1900

TPL = """<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#f5f1e7;overflow:hidden}
iframe{display:block;width:%dpx;height:%dpx;border:0}</style></head>
<body><iframe scrolling="no" src="%s"></iframe></body></html>"""


def main():
    hash_ = sys.argv[1] if len(sys.argv) > 1 else "#/pet/remind"
    name = sys.argv[2] if len(sys.argv) > 2 else "03-提醒-长图"
    TMP.mkdir(parents=True, exist_ok=True)
    src = (SITE / "index.html").as_uri() + hash_
    page = TMP / "tall.html"
    page.write_text(TPL % (W, H, src), "utf-8")
    shot = TMP / "tall.png"
    cmd = [
        str(CHROME), "--headless=new", "--disable-gpu", "--hide-scrollbars",
        "--allow-file-access-from-files",
        "--window-size=%d,%d" % (W + 60, H + 60),
        "--virtual-time-budget=7000", "--run-all-compositor-stages-before-draw",
        "--no-first-run", "--no-default-browser-check", "--incognito",
        "--user-data-dir=" + str(TMP / "_profile2"),
        "--screenshot=" + str(shot), page.as_uri(),
    ]
    subprocess.run(cmd, capture_output=True, timeout=90)
    im = Image.open(shot)
    im.crop((0, 0, min(W, im.width), min(H, im.height))).save(OUT / (name + ".png"))
    print("ok", OUT / (name + ".png"), im.size)


if __name__ == "__main__":
    main()
