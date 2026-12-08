/* v3.13.1：音乐下线 + 浮条改报备考。
   v3.7~v3.9.1 那条浮条是为播放器做的：封面、歌名、进度、播放键。
   音乐页摘掉以后，同一套原生 overlay（可拖动、吸边、圆角、透明度、实时预览）
   换了数据源接着用：天数 / 番茄 / 任务 / 小岸。

   这个脚本只锁两件事：音乐真的摘干净了、浮条的数据通道一路通到底。
   真机上长什么样还得装机看——Node 里没有 WindowManager。 */
'use strict';
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

console.log('\n===== v3.13.1 音乐下线 + 浮条改用途 =====');

const PROJ = path.resolve(__dirname, '..');
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const ROOT = path.join(PROJ, SITE);
const TPL = path.join(PROJ, '控制台', 'apk-template');
const at = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const read = (p) => fs.readFileSync(p, 'utf8');

const index = at('index.html');
const sw = at('sw.js');
const app = at('js/app.js');
const fea = at('js/features.js');
const fl = at('js/float.js');
const flCss = at('css/float.css');
const svc = read(path.join(TPL, 'src', 'StudyFloatService.java'));
const ma = read(path.join(TPL, 'src', 'MainActivity.java'));
const tpl = read(path.join(TPL, 'AndroidManifest.xml.tpl'));

/* ---------- A. 版本 ---------- */
ok('版本到 3.13.1', /app-version" content="3\.13\.1"/.test(index));
ok('资源号到 ?v=49', /\?v=49/.test(index) && !/\?v=39/.test(index));
ok('sw 到 zsb-v49', /const VERSION = 'zsb-v49'/.test(sw));

/* ---------- B. 音乐真的摘了 ---------- */
ok('index 不再加载 music.css', !/<link[^>]*href="css\/music\.css/.test(index));
ok('index 不再加载 music-local.css', !/<link[^>]*href="css\/music-local\.css/.test(index));
ok('index 不再加载 data-music.js', !/<script[^>]*src="js\/data-music\.js/.test(index));
ok('index 不再加载 music.js', !/<script[^>]*src="js\/music\.js/.test(index));
ok('index 不再加载 music-local.js', !/<script[^>]*src="js\/music-local\.js/.test(index));
ok('顶部导航没有音乐入口', !/data-nav="music"/.test(index));
ok('更多页清单没有音乐', !/['"]#\/music['"]/.test(fea));
ok('sw 预缓存不含音乐资源', !/music/.test(sw));
ok('老地址 #/music 会被送回首页', /name==='music'[\s\S]{0,60}location\.replace\('#\/home'\)/.test(app));
ok('音乐文件仍留在磁盘上（方便恢复）', fs.existsSync(path.join(ROOT, 'js/music.js')) && fs.existsSync(path.join(ROOT, 'js/data-music.js')));

/* ---------- C. 浮条的数据源 ---------- */
['countdown', 'focus', 'task', 'quote'].forEach(function (v) {
  ok('浮条有 ' + v + ' 这种显示', fl.indexOf("'" + v + "'") >= 0);
});
ok('auto 模式：番茄在跑就报时间', /return t\.running \? 'focus' : 'countdown'/.test(fl));
ok('天数取的是考试日期', /daysTo\(z\.S\.examDate\)/.test(fl));
ok('任务数取自胶囊模块', /ZSB_CAPSULE\.data/.test(fl));
ok('语录走了软去重接口', /ZSB\.quote/.test(fl));
ok('语录不会每次 sync 都换', /now - qAt < 45000/.test(fl));
ok('番茄在跑每秒刷新', /function tick\(\)/.test(fl) && /setInterval\(tick, 1000\)/.test(fl));

/* ---------- D. 计时落盘 ---------- */
ok('有独立的运行态存储键', /TIMER_RUN_KEY\s*=\s*'zsb-timer-run'/.test(app));
ok('存的是 endAt 绝对时间', /endAt:timer\.endAt\|\|0/.test(app));
ok('暂停时结算剩余秒数', /timer\.left=Math\.max\(0,Math\.ceil\(\(timer\.endAt-Date\.now\(\)\)\/1000\)\)/.test(app));
ok('开始/暂停/完成都落盘', (app.match(/saveRun\(\)/g) || []).length >= 4);
ok('重开应用会接着走', /const r=loadRun\(\)/.test(app) && /timer\.endAt=r\.endAt/.test(app));
ok('跑完的不自动续上', /if\(left>0\) return/.test(app));
ok('暴露了只读的 ZSB_TIMER', /window\.ZSB_TIMER/.test(app));

/* ---------- E. 挂载点 ---------- */
ok('专注页有浮条容器', /<div id="fl-host"><\/div>/.test(app));
ok('专注页渲染后会 paint 一次', /flHost\.innerHTML=window\.ZSB_FLOAT\.html\(\)/.test(app));

/* ---------- F. 原生只管显示 ---------- */
ok('类改名成 StudyFloatService', /public class StudyFloatService extends Service/.test(svc));
ok('主数值/标签/副文案/图标四个字段', /private String sName = "", sLabel = "", sSub = "", sIcon = "天"/.test(svc));
ok('idle 标志', /private boolean idle = false/.test(svc));
ok('active 标志', /private boolean active = false/.test(svc));
ok('空的显示占位是破折号', /sName\.length\(\) == 0 \? "—" : sName/.test(svc));
ok('封面代码删干净了', !/ivCover/.test(svc) && !/Bitmap/.test(svc) && !/coverFile/.test(svc));
ok('不再自己开线程下载', !/ExecutorService/.test(svc));
ok('图标位是 TextView', /private TextView tvIcon/.test(svc));
ok('mini 只留一个数', /mini \? View\.GONE : View\.VISIBLE/.test(svc) && /tvName\.setTextSize\(mini \? 11\.5f : 14f\)/.test(svc));
ok('空转隐藏看 idle', /idleHide && idle && it\.hasExtra\("name"\)/.test(svc));
ok('按钮符号由网页决定', /private String sName = "", sLabel = "", sSub = "", sIcon = "天", sBtn/.test(svc));
ok('原生按 sBtn 画按钮', /tvPlay\.setText\(sBtn\.length\(\) == 0 \? "▶" : sBtn\)/.test(svc));
ok('四种模式各有按钮符号', (fl.match(/btn: /g) || []).length >= 4);
ok('前台服务类型不是 mediaPlayback', !/FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK/.test(svc));
ok('34 起用 specialUse', /FOREGROUND_SERVICE_TYPE_SPECIAL_USE/.test(svc));
ok('通知点开回专注页', /open\.putExtra\("route", "#\/focus"\)/.test(svc));

/* ---------- G. 桥接与清单 ---------- */
['label', 'sub', 'icon', 'idle', 'view'].forEach(function (k) {
  ok('MainActivity 传 ' + k, new RegExp('o\\.has\\("' + k + '"\\)').test(ma));
});
ok('Intent 指向新服务', /new Intent\(this, StudyFloatService\.class\)/.test(ma));
ok('清单声明了 StudyFloatService', /android:name="\.StudyFloatService"/.test(tpl));
ok('清单给了 specialUse 类型', /foregroundServiceType="specialUse"/.test(tpl));
ok('清单配了 subtype 说明', /PROPERTY_SPECIAL_USE_FGS_SUBTYPE/.test(tpl));
ok('清单申请了 SPECIAL_USE 权限', /FOREGROUND_SERVICE_SPECIAL_USE/.test(tpl));
ok('清单不再申请 mediaPlayback', !/FOREGROUND_SERVICE_MEDIA_PLAYBACK/.test(tpl));

/* ---------- H. 样式 ---------- */
ok('预览用圆形图标位', /\.pv-ic \{/.test(flCss));
ok('小球里放数字', /\.pv-num \{/.test(flCss));
ok('配色三态里有跟主题', /pv-auto/.test(flCss));

console.log('\n' + (fail ? '有 ' + fail + ' 项没过（共 ' + (pass + fail) + '）' : '全部通过（' + pass + ' 项）'));
process.exit(fail ? 1 : 0);
