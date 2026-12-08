# -*- coding: utf-8 -*-
"""把 assets/icon.svg 渲染成 iOS / Android 需要的 PNG 图标（v2.1.0）
   原因：iOS 的 apple-touch-icon 不支持 SVG，加了等于没加；安卓部分启动器同样只认 PNG。
   依赖只用 Pillow，字体优先找系统里的中文字体，找不到就退回默认字体。
   用法：python _tools/make_icons.py
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets')
S = 512  # 画布尺寸，与 icon.svg 的 viewBox 一致

BG = '#211f1b'
INK = '#f5f1e7'
ACCENT = '#9c3b2b'

FONT_CANDIDATES = [
    r'C:\Windows\Fonts\simsun.ttc',
    r'C:\Windows\Fonts\simhei.ttf',
    r'C:\Windows\Fonts\msyh.ttc',
    r'C:\Windows\Fonts\msyhbd.ttc',
    r'C:\Windows\Fonts\Deng.ttf',
]

def find_font():
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            return p
    return None

def rounded_bg():
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=108, fill=BG)
    # 内描边
    d.rounded_rectangle([24, 24, S - 25, S - 25], radius=88, outline=ACCENT, width=6)
    return img

def draw_text(img, text, size, center_y, fill, font_path, spacing=0):
    d = ImageDraw.Draw(img)
    font = ImageFont.truetype(font_path, size) if font_path else ImageFont.load_default()
    if spacing:
        # 手动排字距（Pillow 不支持 letter-spacing）
        widths = [d.textlength(ch, font=font) for ch in text]
        total = sum(widths) + spacing * (len(text) - 1)
        x = (S - total) / 2
        for ch, w in zip(text, widths):
            d.text((x, center_y), ch, font=font, fill=fill, anchor='lm')
            x += w + spacing
    else:
        d.text((S / 2, center_y), text, font=font, fill=fill, anchor='mm')

def render_any(font_path, size_zh, size_latin):
    img = rounded_bg()
    draw_text(img, '升', size_zh, S * 0.5, INK, font_path)
    draw_text(img, 'ZSB', size_latin, S * 0.80, ACCENT, font_path, spacing=10)
    return img

def render_maskable(font_path):
    """安卓 maskable：内容要缩进到安全区（72%~80%），所以画布不圆角、元素缩小。"""
    img = Image.new('RGBA', (S, S), BG)
    small = render_small(font_path, 0.78)
    return Image.alpha_composite(img, small)

def render_small(font_path, scale):
    inner = render_any(font_path, int(300 * scale), int(46 * scale))
    # 去掉外圈圆角透明部分带来的偏移：直接把缩放后的内容居中贴回
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    w = int(S * scale)
    resized = inner.resize((w, w), Image.LANCZOS)
    img.paste(resized, ((S - w) // 2, (S - w) // 2), resized)
    return img

def main():
    font_path = find_font()
    if not font_path:
        print('[warn] 没找到中文字体，「升」字会用默认字体渲染，可能显示成方块')
    base = render_any(font_path, 300, 46)
    targets = [
        ('icon-512.png', base),
        ('icon-192.png', base.resize((192, 192), Image.LANCZOS)),
        ('icon-180.png', base.resize((180, 180), Image.LANCZOS)),   # iOS 主屏
        ('icon-maskable-512.png', render_maskable(font_path)),
    ]
    for name, im in targets:
        p = os.path.join(OUT, name)
        im.save(p)
        print('written', p, im.size)

if __name__ == '__main__':
    main()
