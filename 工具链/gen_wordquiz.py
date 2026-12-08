# -*- coding: utf-8 -*-
"""按词表批量生成词义选择题，追加进 data-quiz.js。

为什么要它：客观题要「每考点 5-10 题」，光靠手写补不到 1000 道。
词义题是唯一能规模化又不失真的一种——题干和正确项都来自词表本身，
干扰项从其他词的释义里取，长度接近，不会一眼看出答案。

用法：
    python _tools/gen_wordquiz.py 1000

输出：追加到 js/data-quiz.js 的 QUIZ_DATA 末尾，id 从 qw0001 起。
"""
import json
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.1.0"
EN_JS = SITE / "js" / "data-en.js"
QUIZ_JS = SITE / "js" / "data-quiz.js"

N = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
random.seed(20261207)


def q(s: str) -> str:
    s = (s or "").strip().replace("\\", "\\\\").replace('"', '\\"')
    return '"' + s + '"'


def read_words():
    src = EN_JS.read_text("utf-8")
    head = src.index("words:[")
    tail = src.index("],\n\ngrammar:[")
    body = src[head + len("words:["):tail]
    out = []
    for line in body.split("\n"):
        m = re.search(r'"w":"([^"]+)"', line)
        if not m:
            continue
        def g(k):
            mm = re.search(r'"%s":"([^"]*)"' % k, line)
            return mm.group(1) if mm else ""
        out.append({"w": m.group(1), "pos": g("pos"), "cn": g("cn"), "ph": g("ph")})
    return out


def main():
    words = read_words()
    print("词表 %d 个" % len(words))
    pool = [x for x in words if len(x["cn"]) >= 2]
    if not pool:
        print("没有可用词条")
        return

    # 均匀抽：按 id 顺序等距取，保证覆盖全表而不是只取前 1000
    if N >= len(pool):
        targets = pool[:]
    else:
        step = len(pool) / N
        targets = [pool[int(i * step)] for i in range(N)]

    items = []
    used_q = set()
    for i, t in enumerate(targets):
        cand = [
            x["cn"] for x in pool
            if x["w"] != t["w"]
            and x["cn"] != t["cn"]
            and 1 <= abs(len(x["cn"]) - len(t["cn"])) <= 7
        ]
        if len(cand) < 6:
            cand = [x["cn"] for x in pool if x["w"] != t["w"] and x["cn"] != t["cn"]]
        cand = list(dict.fromkeys(cand))
        if len(cand) < 3:
            continue
        distract = random.sample(cand, 3)
        opts = distract + [t["cn"]]
        random.shuffle(opts)
        ans = opts.index(t["cn"])

        stem = '"%s" 的意思是：' % t["w"]
        if stem in used_q:
            continue
        used_q.add(stem)

        exp = "%s %s %s" % (t["w"], t["pos"], t["cn"])
        if t["ph"]:
            exp += "　音标 %s" % t["ph"]

        items.append(
            '{"id":"qw%04d","sub":"en","ch":"词汇","q":%s,"opts":[%s],"ans":%d,"exp":%s}'
            % (i + 1, q(stem), ",".join(q(o) for o in opts), ans, q(exp))
        )

    print("生成 %d 道词义题" % len(items))

    src = QUIZ_JS.read_text("utf-8")
    head = src.index("window.QUIZ_DATA = [")
    tail = src.rindex("];")
    body = src[head + len("window.QUIZ_DATA = ["):tail]
    old = re.findall(r'\{"id":"q\d+"[^\n]*?\}', body)
    print("现有 %d 道" % len(old))

    block = "\n" + ",\n".join(old + items) + "\n"
    out = src[:head + len("window.QUIZ_DATA = [")] + block + src[tail:]
    QUIZ_JS.write_text(out, "utf-8", newline="\r\n")
    print("现在共 %d 道" % (len(old) + len(items)))


if __name__ == "__main__":
    main()
