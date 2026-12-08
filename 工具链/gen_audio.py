# -*- coding: utf-8 -*-
"""单词读音音频管线（edge-tts → assets/audio/<word>.mp3）

为什么要它：Android WebView 不实现 Web Speech API，网页版在部分浏览器也没有英文语音。
APK 已经走原生 TTS 桥解决，这个管线是给「网页版 + 离线 + 发音稳定」兜底的。

用法：
    python _tools/gen_audio.py --limit 300        # 只做前 300 个词（默认，约 3MB）
    python _tools/gen_audio.py --all              # 全量 3500 个（约 35MB，慎用）
    python _tools/gen_audio.py --words academic assess   # 指定几个词，调试用
    python _tools/gen_audio.py --rebuild          # 忽略已存在的文件重新生成

特性：
    - 跳过已存在的 mp3，可断点续传
    - 4 路并发，失败自动重试 2 次
    - 生成清单 assets/audio/index.json，站点可以据此判断哪些词有离线音频
"""
import argparse
import asyncio
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "升本工坊-v3.1.0"
EN_JS = SITE / "js" / "data-en.js"
OUT = SITE / "assets" / "audio"

VOICE = "en-US-AriaNeural"
CONCURRENCY = 4
RETRY = 2


def read_words():
    src = EN_JS.read_text("utf-8")
    head = src.index("words:[")
    tail = src.index("],\n\ngrammar:[")
    body = src[head + len("words:["):tail]
    out = []
    for line in body.split("\n"):
        m = re.search(r'"w":"([^"]+)"', line)
        if m:
            out.append(m.group(1))
    return out


async def one(word: str, sem: asyncio.Semaphore, rebuild: bool) -> tuple:
    dst = OUT / (word.lower() + ".mp3")
    if dst.exists() and not rebuild and dst.stat().st_size > 800:
        return (word, "skip", 0)
    async with sem:
        for attempt in range(RETRY + 1):
            try:
                proc = await asyncio.create_subprocess_exec(
                    sys.executable, "-m", "edge_tts",
                    "--text", word, "--voice", VOICE,
                    "--write-media", str(dst),
                    stdout=asyncio.subprocess.DEVNULL,
                    stderr=asyncio.subprocess.PIPE,
                )
                _, err = await proc.communicate()
                if proc.returncode == 0 and dst.exists() and dst.stat().st_size > 800:
                    return (word, "ok", dst.stat().st_size)
                if dst.exists():
                    dst.unlink()
            except Exception as e:
                err = str(e).encode()
            await asyncio.sleep(0.8 * (attempt + 1))
        return (word, "fail", 0)


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=300)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--words", nargs="*")
    ap.add_argument("--rebuild", action="store_true")
    a = ap.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    words = read_words()
    if a.words:
        words = a.words
    elif not a.all:
        words = words[: a.limit]

    print("待处理 %d 个词，输出 %s" % (len(words), OUT))
    sem = asyncio.Semaphore(CONCURRENCY)
    ok = skip = fail = 0
    total_bytes = 0
    fail_list = []

    tasks = [one(w, sem, a.rebuild) for w in words]
    for i, coro in enumerate(asyncio.as_completed(tasks), 1):
        w, st, size = await coro
        if st == "ok":
            ok += 1
            total_bytes += size
        elif st == "skip":
            skip += 1
        else:
            fail += 1
            fail_list.append(w)
        if i % 25 == 0 or i == len(words):
            print("  %d/%d  新增 %d  跳过 %d  失败 %d" % (i, len(words), ok, skip, fail))

    # 清单：站点据此判断哪些词有离线音频
    have = sorted(p.stem for p in OUT.glob("*.mp3"))
    (OUT / "index.json").write_text(
        json.dumps({"voice": VOICE, "count": len(have), "words": have}, ensure_ascii=False),
        "utf-8",
    )
    print("\n完成：新增 %d，跳过 %d，失败 %d，新增体积 %.1f MB"
          % (ok, skip, fail, total_bytes / 1024 / 1024))
    print("清单里有 %d 个词" % len(have))
    if fail_list:
        print("失败的词（可重跑，会自动跳过已成功的）：")
        print("  " + " ".join(fail_list[:40]))


if __name__ == "__main__":
    asyncio.run(main())
