import json
import os
import re

ROOT = r'C:\Users\ASUS\Desktop\四川专升本'
SITE = os.path.join(ROOT, '升本工坊-v3.5.0')
OLDV, NEWV = '3.12.0', '3.12.1'
OLDR, NEWR = '?v=44', '?v=45'
OLDSW, NEWSW = 'zsb-v44', 'zsb-v45'

# 1) 站点：index / sw / manifest
p = os.path.join(SITE, 'index.html')
t = open(p, encoding='utf-8').read()
n1 = t.count(OLDV)
t = t.replace(OLDV, NEWV).replace(OLDR, NEWR)
open(p, 'w', encoding='utf-8', newline='').write(t)
print('index.html: 版本 %d 处，资源号 %d 处' % (n1, t.count(NEWR)))

p = os.path.join(SITE, 'sw.js')
t = open(p, encoding='utf-8').read()
t = t.replace(OLDSW, NEWSW)
open(p, 'w', encoding='utf-8', newline='').write(t)
print('sw.js:', NEWSW in t)

p = os.path.join(SITE, 'manifest.json')
t = open(p, encoding='utf-8').read().replace(OLDV, NEWV)
open(p, 'w', encoding='utf-8', newline='').write(t)
print('manifest:', NEWV in t)

# 2) update.json
p = os.path.join(SITE, 'update.json')
d = json.load(open(p, encoding='utf-8'))
d['version'] = NEWV
d['date'] = '2026-12-08'
d['apkName'] = '升本工坊-v%s.apk' % NEWV
d['apkUrl'] = ('http://192.168.1.29:18821/dl/%E5%8D%87%E6%9C%AC%E5%B7%A5%E5%9D%8A-v'
               + NEWV + '.apk')
d['apkSize'] = '6.70MB'
d['notes'] = ('v3.12.1 小岸穿戴修整：黑框眼镜重画——原来是一张商品图（镜腿往两边张开、镜片有白雾），'
              '缩小后架上脸就变成一道横杠压在额头上；换成正面平视、无镜腿、镜片全透明的圆框，'
              '按像素对齐了眼线（立绘框 38.5% 高处），眼珠正好落在镜片里。'
              '「吉他拨片」换成「学士帽」——拨片这种小物件在兔子身上没有落点，原来挂在铅笔旁边，'
              '看着像手边悬着一块褐色小片；学士帽戴在头顶天然贴合，解锁条件不变（任意一科掌握度过半），'
              '老存档里已解锁的拨片自动迁到学士帽。'
              '顺带重画「针织围巾」（原来是一团盘起来的线圈压在手背上，现在是围在脖子上的领口加两条垂下的围巾尾巴）'
              '和「头戴耳机」（原来是 3/4 侧透视，一大一小扣在脸上；改成正面左右对称、头梁压住头顶）。'
              '配饰定位全部改成「按图形中心对齐」，五个部件的坐标重新按立绘实测调过，深色模式下同样成立。')
json.dump(d, open(p, 'w', encoding='utf-8', newline=''), ensure_ascii=False, indent=2)
print('update.json ok')

# 3) pack_zip.py
p = os.path.join(ROOT, '_tools', 'pack_zip.py')
t = open(p, encoding='utf-8').read().replace('VER = "3.12.0"', 'VER = "3.12.1"')
open(p, 'w', encoding='utf-8', newline='').write(t)
print('pack_zip:', 'VER = "3.12.1"' in t)

# 4) 回归脚本里的版本断言
for fn in os.listdir(os.path.join(ROOT, '_tools')):
    if not fn.endswith('.js'):
        continue
    p = os.path.join(ROOT, '_tools', fn)
    t = open(p, encoding='utf-8').read()
    o = t
    t = t.replace('3\\.12\\.0', '3\\.12\\.1').replace(OLDV, NEWV)
    t = t.replace('\\?v=44', '\\?v=45').replace(OLDR, NEWR)
    t = t.replace(OLDSW, NEWSW)
    if t != o:
        open(p, 'w', encoding='utf-8', newline='').write(t)
        print('  smoke 已同步:', fn)

# 5) v3120-smoke 的配饰清单
p = os.path.join(ROOT, '_tools', 'v3120-smoke.js')
t = open(p, encoding='utf-8').read()
t = t.replace("['ac-scarf.webp', 'ac-glasses.webp', 'ac-pin.webp', 'ac-phone.webp', 'ac-pick.webp']",
              "['ac-scarf.webp', 'ac-glasses.webp', 'ac-pin.webp', 'ac-phone.webp', 'ac-cap.webp']")
t = t.replace("['scarf', 'glasses', 'phone', 'pin', 'pick']", "['scarf', 'glasses', 'phone', 'pin', 'cap']")
open(p, 'w', encoding='utf-8', newline='').write(t)
print('v3120-smoke 配饰清单已改')