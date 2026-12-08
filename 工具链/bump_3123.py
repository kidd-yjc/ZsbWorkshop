import json
import os

ROOT = r'C:\Users\ASUS\Desktop\四川专升本'
SITE = os.path.join(ROOT, '升本工坊-v3.5.0')
OLDV, NEWV = '3.12.2', '3.12.3'
OLDR, NEWR = '?v=46', '?v=47'
OLDSW, NEWSW = 'zsb-v46', 'zsb-v47'

p = os.path.join(SITE, 'index.html')
t = open(p, encoding='utf-8').read()
print('index 版本', t.count(OLDV), '处，资源号', t.count(OLDR), '处')
t = t.replace(OLDV, NEWV).replace(OLDR, NEWR)
open(p, 'w', encoding='utf-8', newline='').write(t)

p = os.path.join(SITE, 'sw.js')
t = open(p, encoding='utf-8').read().replace(OLDSW, NEWSW)
open(p, 'w', encoding='utf-8', newline='').write(t)
print('sw', NEWSW in t)

p = os.path.join(SITE, 'manifest.json')
t = open(p, encoding='utf-8').read().replace(OLDV, NEWV)
open(p, 'w', encoding='utf-8', newline='').write(t)
print('manifest', NEWV in t)

p = os.path.join(SITE, 'update.json')
d = json.load(open(p, encoding='utf-8'))
d['version'] = NEWV
d['date'] = '2026-12-08'
d['apkName'] = '升本工坊-v' + NEWV + '.apk'
d['apkUrl'] = ('http://192.168.1.29:18821/dl/%E5%8D%87%E6%9C%AC%E5%B7%A5%E5%9D%8A-v'
               + NEWV + '.apk')
d['apkSize'] = '6.74MB'
d['notes'] = ('v3.12.3 眼镜真的戴在眼睛上了。三处根因一起修：'
              '① 素材在 600 画布里是偏的，镜框只占上面一半，视觉中心在画布 33.7% 高处，'
              '按画布中心摆会整体偏高；已按镜框范围重新居中，现在摆哪就是哪。'
              '② 小岸的头本身是歪的——右眼比左眼高 11 像素，眼镜平着放，'
              '左眼镜片就套在眼珠上方、右眼镜片滑到眼睛底下；'
              '已按两眼连线（左眼 41.0%/33.7%，右眼 59.6%/30.1%）反向转了 14.5 度，两片镜片同时套住眼珠，'
              '并用像素复核，两粒眼珠距镜片中心不到 1 像素。'
              '③ 配饰图原来靠 height:auto 撑开，图还没解码时高度是 0，'
              'translate(-50%,-50%) 的纵向位移也就没了，首屏会出现配饰整体下滑半个身位的跳动；'
              '已给配饰加 aspect-ratio:1/1 定死正方形占位，装好首次打开也不会错位。'
              '顺带把围巾和耳机按新基准重新落位（围巾回到脖子下、耳机缩到耳侧不再糊住脸）。')
json.dump(d, open(p, 'w', encoding='utf-8', newline=''), ensure_ascii=False, indent=2)

p = os.path.join(ROOT, '_tools', 'pack_zip.py')
t = open(p, encoding='utf-8').read().replace('VER = "3.12.2"', 'VER = "3.12.3"')
open(p, 'w', encoding='utf-8', newline='').write(t)
print('pack_zip', 'VER = "3.12.3"' in t)

for fn in os.listdir(os.path.join(ROOT, '_tools')):
    if not fn.endswith('.js'):
        continue
    p = os.path.join(ROOT, '_tools', fn)
    t = open(p, encoding='utf-8').read()
    o = t
    t = t.replace('3\\.12\\.2', '3\\.12\\.3').replace(OLDV, NEWV)
    t = t.replace('\\?v=46', '\\?v=47').replace(OLDR, NEWR)
    t = t.replace(OLDSW, NEWSW)
    if t != o:
        open(p, 'w', encoding='utf-8', newline='').write(t)
        print('  smoke 同步:', fn)