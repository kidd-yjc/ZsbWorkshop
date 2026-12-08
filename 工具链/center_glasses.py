# -*- coding: utf-8 -*-
"""把眼镜素材「按镜框的视觉中心」重新居中。

问题根源：生成图在 600×600 画布里是偏的——镜框实际只占 y 115~298，
视觉中心在画布 33.7% 高处，比画布中心高了 16%。CSS 用 top 摆的是画布中心，
于是镜框实际落点比设定值高了 5%，再叠上角色头部本来有一点点歪，
右眼镜片就滑到眼睛下面去了。
处理：按 alpha>40 的镜框范围裁切 → 缩到画布 86% → 居中，
之后 top/left 给什么就是镜框中心在哪，不再需要手工补偏移。
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, '升本工坊-v3.5.0', 'assets', 'pet', 'ac-glasses.webp')

im = Image.open(P).convert('RGBA')
w, h = im.size
px = im.load()
xs, ys = [], []
for y in range(h):
    for x in range(w):
        if px[x, y][3] > 40:
            xs.append(x)
            ys.append(y)
box = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
print('镜框实际范围', box, '尺寸', box[2] - box[0], 'x', box[3] - box[1])
sub = im.crop(box)
fill = 0.86
r = min(w * fill / sub.width, h * fill / sub.height)
sub = sub.resize((max(1, int(sub.width * r)), max(1, int(sub.height * r))), Image.LANCZOS)
canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
canvas.alpha_composite(sub, ((w - sub.width) // 2, (h - sub.height) // 2))
canvas.save(P, 'WEBP', quality=90, method=6)

# 复核：左右两片镜片的重心、整框中心
px = canvas.load()
def cen(x0, x1):
    sx = sy = n = 0
    for y in range(h):
        for x in range(x0, x1):
            r_, g_, b_, a_ = px[x, y]
            if a_ > 140 and r_ < 130 and g_ < 130 and b_ < 140:
                sx += x; sy += y; n += 1
    return sx / n, sy / n, n
L = cen(0, w // 2)
R = cen(w // 2, w)
print('左镜 (%.0f,%.0f)  右镜 (%.0f,%.0f)' % (L[0], L[1], R[0], R[1]))
print('整框中心 (%.1f%%, %.1f%%)  两镜间距占画布 %.1f%%' % (
    100 * (L[0] + R[0]) / 2 / w, 100 * (L[1] + R[1]) / 2 / h, 100 * (R[0] - L[0]) / w))
print('大小 %dKB' % (os.path.getsize(P) // 1024))