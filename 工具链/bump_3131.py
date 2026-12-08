import json
import os

ROOT = r'C:\Users\ASUS\Desktop\四川专升本'
SITE = os.path.join(ROOT, '升本工坊-v3.5.0')
OLDV, NEWV = '3.13.0', '3.13.1'
OLDR, NEWR = '?v=48', '?v=49'
OLDSW, NEWSW = 'zsb-v48', 'zsb-v49'

p = os.path.join(SITE, 'index.html')
t = open(p, encoding='utf-8').read()
print('index 版本', t.count(OLDV), '处，资源号', t.count(OLDR), '处')
t = t.replace(OLDV, NEWV).replace(OLDR, NEWR)
open(p, 'w', encoding='utf-8', newline='').write(t)
print('index 残留旧资源号', t.count(OLDR))

p = os.path.join(SITE, 'sw.js')
t = open(p, encoding='utf-8').read()
t = t.replace(OLDSW, NEWSW).replace('?v=48', '?v=49')
open(p, 'w', encoding='utf-8', newline='').write(t)
print('sw', NEWSW in t, '残留', t.count(OLDSW))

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
d['notes'] = ('v3.13.1 修三件事：'
              '① 答题时的小黄鸭「吱」声去掉了（点小岸捏一下的声音还在，答题和聊选项都不再响）；'
              '② 函数画板以前输 2x 会直接报英文 Invalid or unexpected token、线也不画了，'
              '现在乘号可以省：2x、3(x+1)、(x+1)(x-1)、2sin(x) 都认；'
              '写 y=kx+b 或 ax^2+bx+c 时下面会冒出 k/a/b/c/m/n 系数滑杆，拖着就能看图像怎么变，'
              '不用改公式；报错文案也换成中文并告诉你怎么改。'
              '③ 顺手说明：Excel 题里的 =A1*$B$1 不是乱码，$ 是绝对引用符号。')
json.dump(d, open(p, 'w', encoding='utf-8', newline=''), ensure_ascii=False, indent=2)
print('update.json', d['version'])

p = os.path.join(ROOT, '_tools', 'pack_zip.py')
t = open(p, encoding='utf-8').read().replace('VER = "3.13.0"', 'VER = "3.13.1"')
open(p, 'w', encoding='utf-8', newline='').write(t)
print('pack_zip', 'VER = "3.13.1"' in t)

n = 0
for fn in os.listdir(os.path.join(ROOT, '_tools')):
    if not fn.endswith('.js'):
        continue
    p = os.path.join(ROOT, '_tools', fn)
    t = open(p, encoding='utf-8').read()
    o = t
    t = t.replace('3\\.13\\.0', '3\\.13\\.1').replace(OLDV, NEWV)
    t = t.replace('\\?v=48', '\\?v=49').replace(OLDR, NEWR)
    t = t.replace(OLDSW, NEWSW)
    if t != o:
        open(p, 'w', encoding='utf-8', newline='').write(t)
        n += 1
        print('  smoke 同步:', fn)
print('同步脚本数', n)