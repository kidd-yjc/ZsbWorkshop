import json
import os

ROOT = r'C:\Users\ASUS\Desktop\四川专升本'
SITE = os.path.join(ROOT, '升本工坊-v3.5.0')
OLDV, NEWV = '3.12.1', '3.12.2'
OLDR, NEWR = '?v=45', '?v=46'
OLDSW, NEWSW = 'zsb-v45', 'zsb-v46'

p = os.path.join(SITE, 'index.html')
t = open(p, encoding='utf-8').read()
print('index 版本替换', t.count(OLDV), '处，资源号', t.count(OLDR), '处')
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
d['apkSize'] = '6.73MB'
d['notes'] = ('v3.12.2 眼镜戴歪了，修。上一版把镜片重新画干净了，但素材在画布里是偏的——'
              '600×600 的画布，镜框实际只占上面一半，视觉中心在画布 33.7% 高处，'
              '而 CSS 摆的是画布中心，于是镜框实际落点比设定值高了约 5%；'
              '再叠上小岸头部本来就有一点点歪（两只眼睛不在同一水平线上，差 11px），'
              '右眼镜片就滑到眼睛下面去了，看着就是「眼镜没戴在眼睛上」。'
              '这次按镜框的视觉中心重新居中素材，再用像素量出两只眼睛的真实坐标'
              '（左眼 41.0%/33.7%，右眼 59.6%/30.1%），镜框中心钉在两眼连线中点上，'
              '并按眼线倾角把眼镜转了 7 度，两片镜片现在正好套住眼珠。')
json.dump(d, open(p, 'w', encoding='utf-8', newline=''), ensure_ascii=False, indent=2)

p = os.path.join(ROOT, '_tools', 'pack_zip.py')
t = open(p, encoding='utf-8').read().replace('VER = "3.12.1"', 'VER = "3.12.2"')
open(p, 'w', encoding='utf-8', newline='').write(t)
print('pack_zip', 'VER = "3.12.2"' in t)

for fn in os.listdir(os.path.join(ROOT, '_tools')):
    if not fn.endswith('.js'):
        continue
    p = os.path.join(ROOT, '_tools', fn)
    t = open(p, encoding='utf-8').read()
    o = t
    t = t.replace('3\\.12\\.1', '3\\.12\\.2').replace(OLDV, NEWV)
    t = t.replace('\\?v=45', '\\?v=46').replace(OLDR, NEWR)
    t = t.replace(OLDSW, NEWSW)
    if t != o:
        open(p, 'w', encoding='utf-8', newline='').write(t)
        print('  smoke 同步:', fn)