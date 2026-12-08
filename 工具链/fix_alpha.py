# -*- coding: utf-8 -*-
"""v3.12.0 补丁：把生成图里的「假透明」背景真正去掉。

问题：image_gen 返回的 ac-scarf / ac-phone / ac-pin / sp-shirt / sp-uniform
是 RGB 图（白底或黑底），prep 脚本直接缩放进 600×600 / 900×1200 画布，
叠到房间里就是一块方块。

做法：从四边泛洪填充（而不是全图阈值），这样白衣服身上的白色不会被抠穿。
只依赖 Pillow，纯 Python BFS，图不大，几秒一张。
"""
import os
from collections import deque
from PIL import Image

SRC = os.path.join('_backup', 'petsrc')
OUT = os.path.join('升本工坊-v3.5.0', 'assets', 'pet')

TOL = 30        # 单通道差阈值
FEATHER = 1.2   # 边缘羽化像素


def bg_color(im):
    """取四边像素的中位数当背景色"""
    w, h = im.size
    px = im.load()
    vals = []
    step = max(1, w // 80)
    for x in range(0, w, step):
        vals.append(px[x, 0])
        vals.append(px[x, h - 1])
    for y in range(0, h, step):
        vals.append(px[0, y])
        vals.append(px[w - 1, y])
    rs = sorted(v[0] for v in vals)
    gs = sorted(v[1] for v in vals)
    bs = sorted(v[2] for v in vals)
    m = len(rs) // 2
    return (rs[m], gs[m], bs[m])


def cut_out(im):
    """从边界泛洪，把与背景色相近且连通的区域设成全透明"""
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    br, bg_, bb = bg_color(im)

    def near(c):
        return (abs(c[0] - br) <= TOL and abs(c[1] - bg_) <= TOL and abs(c[2] - bb) <= TOL)

    seen = bytearray(w * h)
    q = deque()

    # 所有边界像素入队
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
            if 0 <= nx < w and 0 <= ny < h:
                i = ny * w + nx
                if not seen[i]:
                    seen[i] = 1
                    if near(px[nx, ny]):
                        q.append((nx, ny))

    # 落 alpha
    for y in range(h):
        base = y * w
        for x in range(w):
            if seen[base + x]:
                p = px[x, y]
                px[x, y] = (p[0], p[1], p[2], 0)
    return im


def place(im, target, bottom=False):
    """裁到内容框，等比缩放着放进 target，acc 居中 / 服装贴底"""
    bbox = im.getbbox()
    if not bbox:
        return im
    im = im.crop(bbox)
    tw, th = target
    margin = 0.02 if bottom else 0.06
    box_w = tw * (1 - margin * 2)
    box_h = th * (1 - margin * 2)
    r = min(box_w / im.width, box_h / im.height)
    nw, nh = max(1, int(im.width * r)), max(1, int(im.height * r))
    im = im.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    x = (tw - nw) // 2
    y = th - nh - int(th * margin) if bottom else (th - nh) // 2
    canvas.alpha_composite(im, (x, max(0, y)))
    return canvas


JOBS = [
    ('ac-scarf.png',   'ac-scarf.webp',   (600, 600),  False),
    ('ac-phone.png',   'ac-phone.webp',   (600, 600),  False),
    ('ac-pin.png',     'ac-pin.webp',     (600, 600),  False),
    ('ac-glasses.png', 'ac-glasses.webp', (600, 600),  False),
    ('ac-pick.png',    'ac-pick.webp',    (600, 600),  False),
    ('sp-shirt.png',   'wear-shirt.webp', (900, 1200), True),
    ('sp-uniform.png', 'wear-uniform.webp', (900, 1200), True),
    ('sp-sweater.png', 'wear-sweater.webp', (900, 1200), True),
    ('sp-hoodie.png',  'wear-hoodie.webp', (900, 1200), True),
    ('sp-coat.png',    'wear-coat.webp',  (900, 1200), True),
]

for src_name, out_name, size, bottom in JOBS:
    sp = os.path.join(SRC, src_name)
    if not os.path.exists(sp):
        print('SKIP 缺源图', src_name)
        continue
    im = Image.open(sp)
    already = im.mode == 'RGBA' and im.split()[3].getextrema()[0] == 0
    out = cut_out(im) if not already else im.convert('RGBA')
    out = place(out, size, bottom)
    dp = os.path.join(OUT, out_name)
    out.save(dp, 'WEBP', quality=88, method=6)
    a = out.split()[3]
    zero = sum(1 for v in list(a.get_flattened_data() if hasattr(a, 'get_flattened_data') else a.getdata()) if v < 10)
    print('%-18s -> %-20s %s 透明占比 %.0f%% %dKB' % (
        src_name, out_name, size, 100.0 * zero / (size[0] * size[1]),
        os.path.getsize(dp) // 1024))