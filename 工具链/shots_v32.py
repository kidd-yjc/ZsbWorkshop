# -*- coding: utf-8 -*-
"""用 Chrome headless 给关键页面拍图，输出到 _shots/v32/。"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.4.1"
OUT = ROOT / "_shots" / "v32"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")

PAGES = [
    ("01-小屋", "#/pet"),
    ("02-复盘", "#/pet/diary"),
    ("03-提醒", "#/pet/remind"),
    ("04-主观题", "#/pro"),
    ("05-小测", "#/quiz"),
    ("06-单词", "#/en"),
]


def shot(name, hash_):
    url = (SITE / "index.html").as_uri() + hash_
    dst = OUT / (name + ".png")
    cmd = [
        str(CHROME), "--headless=new", "--disable-gpu", "--hide-scrollbars",
        "--force-device-scale-factor=1", "--window-size=390,844",
        "--virtual-time-budget=6000", "--run-all-compositor-stages-before-draw",
        "--no-first-run", "--no-default-browser-check", "--incognito",
        "--user-data-dir=" + str(ROOT / "_shots" / "_profile"),
        "--screenshot=" + str(dst), url,
    ]
    r = subprocess.run(cmd, capture_output=True, timeout=90)
    ok = dst.exists() and dst.stat().st_size > 2000
    print(("  ok  " if ok else "  FAIL") + " " + name + "  " + (str(dst.stat().st_size) if dst.exists() else "0"))
    return ok


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    if not CHROME.exists():
        print("找不到 Chrome：" + str(CHROME))
        return 1
    bad = 0
    for n, h in PAGES:
        if not shot(n, h):
            bad += 1
    print("完成，失败 %d 张" % bad)
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
