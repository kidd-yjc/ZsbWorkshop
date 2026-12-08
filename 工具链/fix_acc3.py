# -*- coding: utf-8 -*-
"""配饰换图（第二轮）：围巾、耳机重画。
这两张生成回来是「白底假透明」，且都有被物体包住的白色空洞
（围巾的领口洞、耳机头梁与耳罩之间的空当），四边泛洪填不到，
所以加第二遍：找「仍然接近纯白、且面积够大」的孤立连通块，一起抠掉。"""
import os
import urllib.request
from collections import deque
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_backup', 'petsrc')
OUT = os.path.join(ROOT, '升本工坊-v3.5.0', 'assets', 'pet')

JOBS = [
    ('https://aka.doubaocdn.com/s/6S2BUwuH7u', 'ac-scarf-v2.png', 'ac-scarf.webp'),
    ('https://aka.doubaocdn.com/s/sDJwi1BuOg', 'ac-phone-v2.png', 'ac-phone.webp'),
]

TOL_EDGE = 16     # 从四边泛洪的容差（只吃背景白）
TOL_HOLE = 7      # 空洞判定更严：必须很白
HOLE_MIN = 150    # 空洞最小面积（px）


def near(c, br, bg_, bb, tol):
    return abs(c[0] - br) <= tol and abs(c[1] - bg_) <= tol and abs(c[2] - bb) <= tol


def cut(im):
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    a = im.split()[3]
    if a.getextrema()[0] < 8:
        return im      # 本来就是真透明

    # 取边框一圈的中位色当底色
    vals = [px[x, 0] for x in range(0, w, max(1, w // 80))] + \
           [px[x, h - 1] for x in range(0, w, max(1, w // 80))] + \
           [px[0, y] for y in range(0, h, max(1, h // 80))] + \
           [px[w - 1, y] for y in range(0, h, max(1, h // 80))]
    br = sorted(v[0] for v in vals)[len(vals) // 2]
    bg_ = sorted(v[1] for v in vals)[len(vals) // 2]
    bb = sorted(v[2] for v in vals)[len(vals) // 2]
    print('  底色', (br, bg_, bb))

    cleared = bytearray(w * h)
    q = deque()

    def push(x, y):
        if 0 <= x < w and 0 <= y < h and not cleared[y * w + x] and near(px[x, y], br, bg_, bb, TOL_EDGE):
            cleared[y * w + x] = 1
            q.append((x, y))

    for x in range(w):
        push(x, 0); push(x, h - 1)
    for y in range(h):
        push(0, y); push(w - 1, y)
    while q:
        x, y = q.popleft()
        push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1)

    # 第二遍：孤立的纯白大块（被物体包住）
    seen = bytearray(w * h)
    for sy in range(0, h, 3):
        for sx in range(0, w, 3):
            i0 = sy * w + sx
            if cleared[i0] or seen[i0]:
                continue
            if not near(px[sx, sy], br, bg_, bb, TOL_HOLE):
                continue
            comp = []
            dq = deque([(sx, sy)])
            seen[i0] = 1
            while dq:
                x, y = dq.popleft()
                comp.append((x, y))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        j = ny * w + nx
                        if not seen[j] and not cleared[j] and near(px[nx, ny], br, bg_, bb, TOL_HOLE):
                            seen[j] = 1
                            dq.append((nx, ny))
            if len(comp) >= HOLE_MIN:
                for x, y in comp:
                    cleared[y * w + x] = 1

    for y in range(h):
        base = y * w
        for x in range(w):
            if cleared[base + x]:
                p = px[x, y]
                px[x, y] = (p[0], p[1], p[2], 0)
    # 边缘去白边：alpha 落 0 之前把残留的浅白像素压掉
    for y in range(h - 1):
        for x in range(w - 1):
            if px[x, y][3] > 0:
                nb = 0
                for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                    if 0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 0:
                        nb += 1
                if nb >= 2:
                    p = px[x, y]
                    if p[0] > 236 and p[1] > 236 and p[2] > 236:
                        px[x, y] = (p[0], p[1], p[2], 90)
    return im


def place(im, size=600, margin=0.05):
    b = im.getbbox()
    im = im.crop(b)
    r = min(size * (1 - margin * 2) / im.width, size * (1 - margin * 2) / im.height)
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
    print(src_name)
    im = cut(Image.open(sp))
    out = place(im)
    dp = os.path.join(OUT, out_name)
    out.save(dp, 'WEBP', quality=88, method=6)
    print('  -> %s %dKB bbox=%s' % (out_name, os.path.getsize(dp) // 1024, out.getbbox()))

# 棋盘底预览，人工核对抠图
for out_name in ('ac-scarf.webp', 'ac-phone.webp'):
    im = Image.open(os.path.join(OUT, out_name)).convert('RGBA')
    s = 40
    bgc = Image.new('RGB', (600, 600), (255, 255, 255))
    pxb = bgc.load()
    for y in range(600):
        for x in range(600):
            if ((x // s) + (y // s)) % 2 == 0:
                pxb[x, y] = (222, 226, 232)
    bgc.paste(im, (0, 0), im)
    bgc.save(os.path.join(ROOT, '_shots', '_chk_' + out_name.replace('.webp', '.png')))
print('预览已出')