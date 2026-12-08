import json
import os

ROOT = r'C:\Users\ASUS\Desktop\四川专升本'
SITE = os.path.join(ROOT, '升本工坊-v3.5.0')
OLDV, NEWV = '3.12.3', '3.13.0'
OLDR, NEWR = '?v=47', '?v=48'
OLDSW, NEWSW = 'zsb-v47', 'zsb-v48'

p = os.path.join(SITE, 'index.html')
t = open(p, encoding='utf-8').read()
print('index 版本', t.count(OLDV), '处，资源号', t.count(OLDR), '处')
t = t.replace(OLDV, NEWV).replace(OLDR, NEWR)
open(p, 'w', encoding='utf-8', newline='').write(t)
print('index 残留旧资源号', t.count(OLDR))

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
d['notes'] = ('v3.13.0 英语一整轮扩完。阅读 6→26 篇（新增 20 篇，每篇 5 题带解析）；'
              '完形 4→20、七选五 3→20、补全对话 5→20、短文改错 6→20、选词填空 6→20、写作 6→20，'
              '六类题型每类都到 20 套，全部配答案与中文解析。'
              '句型 14→214 条（新增 200 条，按开头/图表/观点/让步/因果/建议/书信/描写/对比/结尾十组分类）；'
              '作文模板 3→23 套（新增 20 套，覆盖书信六类、通知、演讲稿、议论文四类、图表、记叙文、说明文、日记等）。'
              '另外这一版修了七件事：'
              '① 小岸出题答对后不再整页刷新跳回顶部，选项就地变色并给出「下一题」，滚动位置不动；'
              '② 「前几天」记录原来七行全是今天，现在按真实日期列出，没写过的日子不再占位；'
              '③ 白噪音整块下线（原来那个是真机静音，等于没有）；'
              '④ 「聊两句」点完不再跳顶，就地更新并保留最近三轮对话痕迹；'
              '⑤ 函数画板横屏改成左输入右图像双栏，刻度精确到两位小数，两条曲线相交会算出交点并标在图上；'
              '⑥ 写日记改成全屏写作页（大输入框、字数、图片、分类、心情、天气），按你给的参考图重做；'
              '⑦ 点小岸会「吱」一声，像捏小黄鸭。')
json.dump(d, open(p, 'w', encoding='utf-8', newline=''), ensure_ascii=False, indent=2)
print('update.json', d['version'])

p = os.path.join(ROOT, '_tools', 'pack_zip.py')
t = open(p, encoding='utf-8').read().replace('VER = "3.12.3"', 'VER = "3.13.0"')
open(p, 'w', encoding='utf-8', newline='').write(t)
print('pack_zip', 'VER = "3.13.0"' in t)

n = 0
for fn in os.listdir(os.path.join(ROOT, '_tools')):
    if not fn.endswith('.js'):
        continue
    p = os.path.join(ROOT, '_tools', fn)
    t = open(p, encoding='utf-8').read()
    o = t
    t = t.replace('3\\.12\\.3', '3\\.13\\.0').replace(OLDV, NEWV)
    t = t.replace('\\?v=47', '\\?v=48').replace(OLDR, NEWR)
    t = t.replace(OLDSW, NEWSW)
    if t != o:
        open(p, 'w', encoding='utf-8', newline='').write(t)
        n += 1
        print('  smoke 同步:', fn)
print('同步脚本数', n)