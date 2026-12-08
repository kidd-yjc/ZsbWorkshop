# -*- coding: utf-8 -*-
"""v3.12.1：重做两件配饰。
   ① 黑框眼镜原来是一副「产品照」，带镜腿、镜片有白雾反光，叠在脸上像贴在额头上；
      重画成正面无镜腿、镜片全透明的圆框，缩到很小也干净。
   ② 吉他拨片在兔子身上无论怎么摆都像个褐色小片悬在铅笔旁（用户原话「手旁边一个眼镜」），
      换成学士帽——它本来就该在头上，放大缩小都成立。
   下载 → 去背（如果需要）→ 压到 600×600 → 落盘。"""
import os
import urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_backup', 'petsrc')
OUT = os.path.join(ROOT, '升本工坊-v3.5.0', 'assets', 'pet')

JOBS = [
    ('https://aka.doubaocdn.com/s/hvYoYtvVQe', 'ac-glasses-v2.png', 'ac-glasses.webp'),
    ('https://aka.doubaocdn.com/s/RC7yVUo6kn', 'ac-cap.png', 'ac-cap.webp'),
]


def cut_if_needed(im):
    """生成图本来就带 alpha，只把「整块不透明」的情况兜一下"""
    im = im.convert('RGBA')
    a = im.split()[3]
    lo = a.getextrema()[0]
    if lo > 8:                      # 没有真透明像素 = 假透明，交给 fix_alpha 的逻辑
        from collections import deque
        w, h = im.size
        px = im.load()
        # 取四边中位色当底色
        vals = [px[x, 0] for x in range(0, w, max(1, w // 60))] + \
               [px[x, h - 1] for x in range(0, w, max(1, w // 60))]
        br = sorted(v[0] for v in vals)[len(vals) // 2]
        bg_ = sorted(v[1] for v in vals)[len(vals) // 2]
        bb = sorted(v[2] for v in vals)[len(vals) // 2]
        near = lambda c: abs(c[0] - br) <= 30 and abs(c[1] - bg_) <= 30 and abs(c[2] - bb) <= 30
        seen = bytearray(w * h)
        q = deque()
        for x in range(w):
            for y in (0, h - 1):
                if not seen[y * w + x] and near(px[x, y]):
                    seen[y * w + x] = 1
                    q.append((x, y))
        for y in range(h):
            for x in (0, w - 1):
                if not seen[y * w + x] and near(px[x, y]):
                    seen[y * w + x] = 1
                    q.append((x, y))
        while q:
            x, y = q.popleft()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                    seen[ny * w + nx] = 1
                    if near(px[nx, ny]):
                        q.append((nx, ny))
        for y in range(h):
            base = y * w
            for x in range(w):
                if seen[base + x]:
                    p = px[x, y]
                    px[x, y] = (p[0], p[1], p[2], 0)
    return im


def place(im, size=600, margin=0.06):
    bbox = im.getbbox()
    im = im.crop(bbox)
    box_w = size * (1 - margin * 2)
    box_h = size * (1 - margin * 2)
    r = min(box_w / im.width, box_h / im.height)
    im = im.resize((max(1, int(im.width * r)), max(1, int(im.height * r))), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return canvas


os.makedirs(SRC, exist_ok=True)
for url, src_name, out_name in JOBS:
    sp = os.path.join(SRC, src_name)
    if not os.path.exists(sp):
        print('下载', src_name)
        urllib.request.urlretrieve(url, sp)
    im = cut_if_needed(Image.open(sp))
    out = place(im)
    dp = os.path.join(OUT, out_name)
    out.save(dp, 'WEBP', quality=88, method=6)
    print('%-16s -> %-16s %dKB  内容框 %s' % (
        src_name, out_name, os.path.getsize(dp) // 1024, out.getbbox()))