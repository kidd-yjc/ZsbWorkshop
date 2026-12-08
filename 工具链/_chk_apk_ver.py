# -*- coding: utf-8 -*-
"""体检一份 APK：版本号、缓存号、关键文件在不在。

默认挑 dist/ 里版本号最大的那份；也可以 `python _tools/_chk_apk_ver.py 路径`。
以前这里写死了 dist\\升本工坊-v3.6.0.apk，后来每打一版都跑出同一份旧结论。
"""
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def ver_key(p: Path):
    m = re.search(r"v(\d+)\.(\d+)\.(\d+)", p.name)
    return tuple(int(x) for x in m.groups()) if m else (0, 0, 0)


def pick() -> Path:
    if len(sys.argv) > 1:
        return Path(sys.argv[1])
    cands = sorted((ROOT / "dist").glob("*.apk"), key=ver_key)
    if not cands:
        sys.exit("dist/ 里没有 apk")
    return cands[-1]


def main():
    apk = pick()
    print("APK =", apk)
    z = zipfile.ZipFile(apk)
    names = z.namelist()

    def read(name):
        return z.read(name).decode("utf-8", "ignore") if name in names else ""

    idx = read("assets/index.html")
    sw = read("assets/sw.js")
    upd = read("assets/update.json")

    m = re.search(r'name="app-version"\s+content="([\d.]+)"', idx)
    print("app-version =", m.group(1) if m else "没找到")
    m2 = re.search(r"VERSION\s*=\s*'([^']+)'", sw)
    print("sw VERSION  =", m2.group(1) if m2 else "没找到")

    vs = sorted(set(re.findall(r"\?v=(\d+)", idx)), key=int)
    print("index ?v=   =", ",".join(vs) if vs else "没有缓存号")

    # 关键脚本是否真打进包里（以前漏过 petmsg / data-quote 这类新文件）
    refs = re.findall(r'(?:src|href)="((?:js|css)/[^"?]+)', idx)
    missing = [r for r in refs if "assets/" + r not in names]
    print("引用 %d 个本地资源，缺 %d 个" % (len(refs), len(missing)))
    for r in missing[:10]:
        print("  缺:", r)

    if upd:
        import json
        d = json.loads(upd)
        print("update.json = v%s / %s / %s" % (d.get("version"), d.get("apkName"), d.get("apkSize")))
    print("文件数 =", len(names))


if __name__ == "__main__":
    main()
