/* v3.8.0：系统悬浮条（音乐岛形态）。
   分两块验：
   A. 前端——资源挂上没、降级对不对、钩子接没接；
   B. 原生——清单三件权限 + service 声明 + 类里那几个必须存在的调用。
   真机上「浮在微信上面」这一步没法在 Node 里验，只能编译期兜住。 */
'use strict';
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

console.log('\n===== v3.8.0 系统悬浮条 =====');

const PROJ = path.resolve(__dirname, '..');
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const ROOT = path.join(PROJ, SITE);
const TPL = path.join(PROJ, '控制台', 'apk-template');
const read = (p) => fs.readFileSync(p, 'utf8');
const at = (p) => read(path.join(ROOT, p));

const index = at('index.html');
const sw = at('sw.js');
const manifest = at('manifest.json');
const update = at('update.json');
const floatJs = at('js/float.js');
const floatCss = at('css/float.css');
const music = at('js/music.js');

/* ---------- A1. 资源与缓存 ---------- */
ok('index 引了 float.css', /css\/float\.css\?v=\d+/.test(index));
ok('index 引了 float.js', /js\/float\.js\?v=\d+/.test(index));
ok('float.js 挂在页面里', index.indexOf('js/float.js') > 0);
ok('sw 版本到 zsb-v\d+', /const VERSION = 'zsb-v\d+'/.test(sw));
ok('sw 预缓存了 float.css', /'\.\/css\/float\.css'/.test(sw));
ok('sw 预缓存了 float.js', /'\.\/js\/float\.js'/.test(sw));

/* ---------- A2. 版本 ---------- */
ok('manifest.json 到 3.13.1', /"version": "3\.13\.1"/.test(manifest));
ok('update.json 到 3.13.1', /"version": "3\.13\.1"/.test(update));
ok('update.json 指向 v3.13.1 的 apk', /升本工坊-v3\.13\.1\.apk/.test(update));
ok('index 的 app-version 是 3.13.1', /app-version" content="3\.13\.1"/.test(index));

/* ---------- A3. 前端契约 ---------- */
['avail', 'can', 'setOn', 'sync', 'syncProgress', 'onCmd', 'html', 'bind', 'resume'].forEach(function (k) {
  ok('ZSB_FLOAT 导出 ' + k, new RegExp('\\b' + k + ':').test(floatJs));
});
ok('走 ZsbFloat 桥', /window\.ZsbFloat|N\(\)\.available/.test(floatJs));
ok('没桥时降级成「仅 App」', /仅 App/.test(floatJs));
ok('有权限才允许 show', /canDraw\(\) === '1'/.test(floatJs));
ok('音乐页插了 fl-host 容器', /id="fl-host"/.test(music));
ok('music 的 setPlaying 会推 sync', /ZSB_FLOAT\.sync\(\)/.test(music));
ok('music 的 onTime 会推进度', /ZSB_FLOAT\.syncProgress\(\)/.test(music));
ok('进度限频（2 秒一次）', /now - progAt < 2000/.test(floatJs));
ok('原生 close 会回写开关', /cmd === 'close'[\s\S]{0,200}cfg\.on = false/.test(floatJs));
ok('denied/nofgs 两种失败都有提示', /'denied'/.test(floatJs) && /'nofgs'/.test(floatJs));

/* ---------- A4. 样式 ---------- */
/* 注意：float.css 的注释里写着「别再用 html.dark」，所以不能 grep 关键字当断言，
   必须锚在选择器形态上，否则注释自己会把断言顶翻。 */
ok('float.css 深色用 data-theme 不用 html.dark',
  /html\[data-theme="dark"\]/.test(floatCss) && !/html\.dark\s*\{|html\.dark\s+\./.test(floatCss));
ok('float.css 有开关样式', /\.fl-switch\.on/.test(floatCss));
ok('float.css 有滑块样式', /\.fl-range::-webkit-slider-thumb/.test(floatCss));

/* ---------- B1. 清单 ---------- */
const tpl = read(path.join(TPL, 'AndroidManifest.xml.tpl'));
ok('清单有 SYSTEM_ALERT_WINDOW', /android\.permission\.SYSTEM_ALERT_WINDOW/.test(tpl));
ok('清单有 FOREGROUND_SERVICE', /android\.permission\.FOREGROUND_SERVICE"/.test(tpl));
ok('清单有 FOREGROUND_SERVICE_SPECIAL_USE', /FOREGROUND_SERVICE_SPECIAL_USE/.test(tpl));
ok('清单声明了 StudyFloatService', /android:name="\.StudyFloatService"/.test(tpl));
ok('service 带 specialUse 类型', /foregroundServiceType="specialUse"/.test(tpl));
ok('service 不对外暴露', /android:name="\.StudyFloatService"[\s\S]{0,120}android:exported="false"/.test(tpl));

/* ---------- B2. 服务类 ---------- */
const svc = read(path.join(TPL, 'src', 'StudyFloatService.java'));
ok('服务检查 canDrawOverlays', /Settings\.canDrawOverlays/.test(svc));
ok('服务用 TYPE_APPLICATION_OVERLAY', /TYPE_APPLICATION_OVERLAY/.test(svc));
ok('服务带 SPECIAL_USE 前台类型', /FOREGROUND_SERVICE_TYPE_SPECIAL_USE/.test(svc));
ok('服务有 RUNNING 静态标志', /static volatile boolean RUNNING/.test(svc));
ok('先 startForeground 再判权限（否则 8.0 会炸）',
  svc.indexOf('startForegroundCompat()') < svc.indexOf('canOverlay()'));
ok('浮层不可聚焦（否则抢输入法）', /FLAG_NOT_FOCUSABLE/.test(svc));
/* 同理：服务里那句注释「浮层里绝对不能放 EditText」含关键词，
   所以只认真正的构造/声明，不认注释。 */
ok('浮层里没有 EditText', !/new EditText|EditText\s+[a-zA-Z_]\w*\s*[=;]/.test(svc));
ok('支持拖动', /ACTION_MOVE/.test(svc));
ok('松手贴边', /snapToEdge/.test(svc));
ok('位置记忆', /putInt\("x"/.test(svc));
ok('透明度可调', /alpha/.test(svc) && /getFloatExtra\("alpha"/.test(svc));
ok('大小可调', /getFloatExtra\("scale"/.test(svc));
ok('深/浅两套配色', /DK_BG/.test(svc) && /LT_BG/.test(svc));
ok('收起/展开双形态', /toggleExpand/.test(svc) && /applyExpand/.test(svc));
ok('回传广播 ACTION_CMD', /ACTION_CMD/.test(svc));
ok('切后台不自杀，只有划掉才收', /onTaskRemoved/.test(svc));

/* ---------- B3. MainActivity 接线 ---------- */
const ma = read(path.join(TPL, 'src', 'MainActivity.java'));
ok('注入了 ZsbFloat 桥', /addJavascriptInterface\(new FloatBridge\(\), "ZsbFloat"\)/.test(ma));
ok('桥有 available', /public String available\(\)/.test(ma));
ok('桥有 canDraw', /public String canDraw\(\)/.test(ma));
ok('桥有 requestPerm', /public void requestPerm\(\)/.test(ma));
ok('桥有 show/update/hide', /public void show\(/.test(ma) && /public void update\(/.test(ma) && /public void hide\(/.test(ma));
ok('桥有 progress', /public void progress\(int pct\)/.test(ma));
ok('桥有 resetPos', /public void resetPos\(\)/.test(ma));
ok('注册了悬浮条广播', /registerFloatRx/.test(ma));
ok('反注册了（防泄漏）', /unregisterFloatRx/.test(ma) && /onDestroy[\s\S]{0,200}unregisterFloatRx/.test(ma));
ok('Android 14 广播要求 NOT_EXPORTED', /RECEIVER_NOT_EXPORTED/.test(ma));
ok('status 透传给网页', /getStringExtra\("status"\)/.test(ma));
ok('服务在跑就用 startService，省一次前台拉起', /StudyFloatService\.RUNNING/.test(ma));

console.log('\n通过 %d 项，失败 %d 项', pass, fail);
process.exit(fail ? 1 : 0);
