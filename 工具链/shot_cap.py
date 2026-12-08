# -*- coding: utf-8 -*-
"""截学习胶囊：折叠态 + 展开态（iframe 固定 390×844，避开 --window-size 的最小宽度问题）"""
import subprocess
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.4.1"
OUT = ROOT / "_shots" / "v33"
TMP = ROOT / "_shots" / "_frame"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
W, H = 390, 844

TPL = """<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#f5f1e7;overflow:hidden}
iframe{display:block;width:%dpx;height:%dpx;border:0;margin:0}</style></head>
<body><iframe id="f" scrolling="no" src="%s"></iframe>
<script>
document.getElementById('f').onload=function(){
  var w=this.contentWindow;
  try{
    %s
  }catch(e){document.title='ERR '+e.message}
};
</script></body></html>"""


def one(name, hash_, js="void 0"):
    src = (SITE / "index.html").as_uri() + hash_
    page = TMP / (name + ".html")
    page.write_text(TPL % (W, H, src, js), "utf-8")
    shot = TMP / (name + ".full.png")
    cmd = [
        str(CHROME), "--headless=new", "--disable-gpu", "--hide-scrollbars",
        "--allow-file-access-from-files",
        "--window-size=%d,%d" % (W + 40, H + 40),
        "--virtual-time-budget=9000", "--run-all-compositor-stages-before-draw",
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
    one("01-胶囊-折叠", "#/math")
    one("02-胶囊-展开", "#/math", "w.ZSB_CAPSULE.setOpen(true)")
    one("03-搜索", "#/math", "var b=w.document.getElementById('btn-search');if(b)b.click()")
    print("done")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
