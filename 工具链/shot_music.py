# -*- coding: utf-8 -*-
"""截音乐页三张：榜单 / 全屏播放 / 其它页的播放条"""
import subprocess
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.4.1"
OUT = ROOT / "_shots" / "v34"
TMP = ROOT / "_shots" / "_frame"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
W, H = 390, 844

TPL = """<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#f5f1e7;overflow:hidden}
iframe{display:block;width:%dpx;height:%dpx;border:0;margin:0}</style></head>
<body><iframe id="f" scrolling="no" src="%s"></iframe>
<script>
(function(){
  var f=document.getElementById('f'), done=false, n=0;
  function go(){
    if(done) return; done=true;
    var w=f.contentWindow;
    try{ %s }catch(e){ document.body.insertAdjacentHTML('beforeend',
      '<div style="position:fixed;top:0;left:0;z-index:99999;background:#c00;color:#fff;padding:6px 10px;font-size:12px">JS ERR: '+e.message+'</div>'); }
  }
  /* iframe 可能早就 load 完了，事件会错过；直接轮询等脚本就位 */
  var t=setInterval(function(){
    try{
      if(f.contentWindow && f.contentWindow.ZSB_MUSIC){ clearInterval(t); go(); }
    }catch(e){}
    if(++n>300) clearInterval(t);
  }, 20);
  f.addEventListener('load', function(){ setTimeout(go, 300); });
})();
</script></body></html>"""

# 海屿你 的真实歌词片段（2026-12-07 抓的）
LRC = [
    "[00:00.00] 作词 : Fanko冯思源",
    "[00:01.00] 作曲 : Fanko冯思源",
    "[00:13.47]从不主动示弱",
    "[00:17.73]我们的过去",
    "[00:19.56]分分合合太多",
    "[00:24.09]伤人的话难说",
    "[00:27.27]却觉得很洒脱",
    "[00:30.54]曾经的那些发生过的开心和难过",
    "[00:37.08]就像开败的花",
    "[00:40.77]浪也拍打着沙",
    "[00:42.72]我却对你情有独钟",
    "[00:45.81]我陪你留下",
    "[00:47.10]说最浪漫的话",
]

_LRC_JS = "[" + ",".join('"' + l.replace('"', '\\"') + '"' for l in LRC) + "].join('\\n')"

# 假桥：让网页以为自己在 APK 里，才能截到「刷新榜」和真歌词的排版
FAKE_BRIDGE = """
window.ZsbHttp={get:function(u,cb){setTimeout(function(){
  if(u.indexOf('/lyric')>=0){
    window.__zsbHttp(cb,200,JSON.stringify({lrc:{lyric:%s}}),'');
  }else{
    window.__zsbHttp(cb,200,JSON.stringify({result:{name:'热歌榜',tracks:[]}}),'');
  }
},5);}};
""" % _LRC_JS


def one(name, hash_, js="void 0"):
    src = (SITE / "index.html").as_uri() + hash_
    page = TMP / (name + ".html")
    page.write_text(TPL % (W, H, src, js), "utf-8")
    shot = TMP / (name + ".full.png")
    cmd = [
        str(CHROME), "--headless=new", "--disable-gpu", "--hide-scrollbars",
        "--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required",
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
    one("01-榜单", "#/music")
    one("02-全屏播放", "#/music", FAKE_BRIDGE + "w.ZSB.render(); w.ZSB_MUSIC.playAt(0); w.ZSB_MUSIC.openNP();")
    one("03-播放条", "#/math", FAKE_BRIDGE + "w.ZSB_MUSIC.playAt(0);")
    print("done")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
