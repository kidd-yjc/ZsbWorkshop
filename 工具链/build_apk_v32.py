# -*- coding: utf-8 -*-
"""打 v3.2.0 的 APK。直接调控制台里的 build_apk，不再另写一套编译流程。"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CTRL = ROOT / "控制台"
sys.path.insert(0, str(CTRL))

import apkbuild  # noqa: E402

SITE = ROOT / "升本工坊-v3.5.0"


def main():
    r = apkbuild.build_apk(
        SITE,
        {"package": "cn.zsb.workshop", "profile": "zsb", "min_sdk": 23, "target_sdk": 34},
        log=lambda m: print("  " + str(m), flush=True),
    )
    print("-" * 50)
    print("ok =", r.get("ok"), "|", r.get("msg", ""))
    if r.get("apk"):
        p = Path(r["apk"])
        print("apk =", p, "%.2f MB" % (p.stat().st_size / 1024 / 1024))
    if not r.get("ok"):
        for line in (r.get("lines") or [])[-25:]:
            print(line)
    return 0 if r.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
