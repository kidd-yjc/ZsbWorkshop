# -*- coding: utf-8 -*-
"""把 _tools/_words.txt 里的词条追加进 升本工坊/js/data-en.js 的 words 数组。

文件格式（每行一条，| 分隔）：
    w|pos|cn|col

- 已有同名单词自动跳过（幂等，可以反复跑）
- id 从现有最大 wNN 往后接
- 输出统一成 {id:"wNN",w:"...",pos:"...",cn:"...",col:"..."}
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SITE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "升本工坊-v2.3.0"
TARGET = SITE / "js" / "data-en.js"
SRC = HERE / "_words.txt"


def q(s: str) -> str:
    s = (s or "").strip().replace("\\", "\\\\").replace('"', '\\"')
    return '"' + s + '"'


def main() -> None:
    src = TARGET.read_text("utf-8")
    head = src.index("words:[")
    tail = src.index("],\n\ngrammar:[")
    body = src[head + len("words:["):tail]

    existing = re.findall(r'\{id:"w(\d+)",w:"([^"]*)"', body)
    have = {w for _, w in existing}
    nxt = max([int(i) for i, _ in existing] or [0]) + 1

    added, skipped = [], 0
    for line in SRC.read_text("utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split("|")
        if len(parts) < 4:
            print("跳过格式不对的行：", line)
            continue
        w, pos, cn = parts[0].strip(), parts[1].strip(), parts[2].strip()
        col = parts[3].strip()
        if not w or w.lower() in have:
            skipped += 1
            continue
        have.add(w.lower())
        added.append(
            '{id:"w%02d",w:%s,pos:%s,cn:%s,col:%s},'
            % (nxt, q(w), q(pos), q(cn), q(col))
        )
        nxt += 1

    if not added:
        print("没有新词，跳过 %d 条" % skipped)
        return

    # 原数组最后一条没有逗号，追加时先补一个逗号；最后一条也不要逗号
    # 统一重排整个数组：每条一行、之间逗号、最后一条不带逗号
    items = re.findall(r'\{id:"w\d+"[^\n]*\}', body)
    items += [a.rstrip(",") for a in added]
    block = "\n" + ",\n".join(items) + "\n"
    new = src[:head + len("words:[")] + block + src[tail:]
    TARGET.write_text(new, "utf-8", newline="\r\n")
    print("新增 %d 条，跳过 %d 条，现在共 %d 词"
          % (len(added), skipped, len(existing) + len(added)))


if __name__ == "__main__":
    main()
