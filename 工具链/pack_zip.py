# -*- coding: utf-8 -*-
"""把站点打成可分发的 zip：外层目录名跟站点目录一致。"""
import os
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.5.0"
OUT = ROOT / "dist"
VER = "3.13.1"
NAME = "升本工坊-v%s.zip" % VER

SKIP_DIR = {"node_modules", ".git", "__pycache__", "dist"}
SKIP_EXT = {".bak", ".tmp", ".log", ".zip", ".apk"}


def main():
    OUT.mkdir(exist_ok=True)
    dst = OUT / NAME
    n = 0
    total = 0
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for base, dirs, files in os.walk(SITE):
            dirs[:] = [d for d in dirs if d not in SKIP_DIR]
            for f in files:
                p = Path(base) / f
                if p.suffix.lower() in SKIP_EXT:
                    continue
                rel = p.relative_to(SITE)
                arc = "升本工坊-v%s/%s" % (VER, rel.as_posix())
                z.write(p, arc)
                n += 1
                total += p.stat().st_size
    mb = dst.stat().st_size / 1024 / 1024
    print("打包 %d 个文件，原始 %.1f MB，压缩后 %.2f MB" % (n, total / 1024 / 1024, mb))
    print(dst)
    return dst


if __name__ == "__main__":
    main()
