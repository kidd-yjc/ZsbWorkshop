# -*- coding: utf-8 -*-
"""把 ECDICT 里的高频英语词补进 data-en.js，补到 3500 词。

数据源：skywind3000/ECDICT 的 ecdict.csv（含音标、中文释义、考试标签、词频）
用法：python _tools/add_en_words.py [目标词数]

只做三件事：
  1) 取 tag 含高频考试标签的词，去掉 data-en.js 里已有的
  2) 按词频（frq 越小越高频）挑够差额，再按字母序排
  3) 追加进 words 数组，id 接着 wNN 往后编

不生成搭配（col）——ECDICT 没有可靠的搭配字段，编出来的不如留空。
音标写进新字段 ph，词卡上显示成 /.../。
"""
import csv
import re
import sys
from pathlib import Path

csv.field_size_limit(10 ** 7)

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.1.0"
TARGET = SITE / "js" / "data-en.js"
ECD = Path(r"C:\Users\ASUS\AppData\Local\Temp\ecdict.csv")
TARGET_N = int(sys.argv[1]) if len(sys.argv) > 1 else 3500


def q(s: str) -> str:
    s = (s or "").strip().replace("\\", "\\\\").replace('"', '\\"')
    return '"' + s + '"'


def clean_trans(t: str) -> str:
    """取第一个词性的释义，去掉 [网] [医] 这类标签，截断到 26 字。

    ECDICT 的 translation 里换行是字面的反斜杠 + n（两个字符），
    不是真正的换行符，所以先替换再切第一行，否则会把整段释义带进来。
    """
    t = (t or "").replace("\\n", "\n")
    line = t.split("\n")[0]
    line = re.sub(r"\[[^\]]*\]", "", line).strip()
    line = re.sub(r"\s+", " ", line)
    line = re.sub(r"^[a-z]+\.\s*", "", line)
    return line[:26].rstrip("；;，, ")


POS_MAP = {"a.": "adj.", "ad.": "adv.", "n.": "n.", "v.": "v.", "vt.": "vt.", "vi.": "vi."}


def pos_of(t: str) -> str:
    head = (t or "").replace("\\n", "\n").split("\n")[0].strip()
    m = re.match(r"^([a-z]+\.)", head)
    if not m:
        return ""
    return POS_MAP.get(m.group(1), m.group(1))


def main() -> None:
    if not ECD.exists():
        print("缺 ecdict.csv，先下载：" + str(ECD))
        return
    src = TARGET.read_text("utf-8")
    head = src.index("words:[")
    tail = src.index("],\n\ngrammar:[")
    body = src[head + len("words:["):tail]
    items = re.findall(r'\{"id":"w\d+"[^\n]*?\}', body)

    have = set()
    max_id = 0
    for it in items:
        m = re.search(r'"id":"w(\d+)"', it)
        if m:
            max_id = max(max_id, int(m.group(1)))
        m = re.search(r'"w":"([^"]*)"', it)
        if m:
            have.add(m.group(1).lower())

    print("现有 %d 词，最大 id w%d" % (len(items), max_id))
    need = max(0, TARGET_N - len(items))
    if need <= 0:
        print("已经够了，不用补")
        return

    cand = []
    seen = set()
    with open(ECD, encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            w = (r.get("word") or "").strip()
            if not re.fullmatch(r"[a-z]{2,}", w):
                continue
            # ECDICT tag 字段值 cet4 为数据源自带的高频词标签；升本英语词表沿用这批高频词
            if "cet4" not in (r.get("tag") or ""):
                continue
            if w in have or w in seen:
                continue
            tr = r.get("translation") or ""
            cn = clean_trans(tr)
            if not cn:
                continue
            seen.add(w)
            try:
                frq = int(r.get("frq") or 0)
            except ValueError:
                frq = 0
            cand.append({
                "w": w,
                "pos": pos_of(tr),
                "cn": cn,
                "ph": (r.get("phonetic") or "").strip(),
                "frq": frq if frq > 0 else 10 ** 6,
            })

    print("ECDICT 里可用新词 %d 个，要补 %d 个" % (len(cand), need))
    cand.sort(key=lambda x: (x["frq"], x["w"]))
    picked = cand[:need]
    picked.sort(key=lambda x: x["w"])

    new_items = []
    for i, c in enumerate(picked):
        nid = max_id + 1 + i
        ph = "/" + c["ph"] + "/" if c["ph"] else ""
        new_items.append(
            '{"id":"w%d","w":%s,"pos":%s,"cn":%s,"col":"","ph":%s}'
            % (nid, q(c["w"]), q(c["pos"]), q(c["cn"]), q(ph))
        )

    block = "\n" + ",\n".join(items + new_items) + "\n"
    out = src[:head + len("words:[")] + block + src[tail:]
    TARGET.write_text(out, "utf-8", newline="\r\n")

    print("新增 %d 条，现在共 %d 词" % (len(new_items), len(items) + len(new_items)))
    print("样例：")
    for x in new_items[:3] + new_items[-3:]:
        print("  " + x)


if __name__ == "__main__":
    main()
