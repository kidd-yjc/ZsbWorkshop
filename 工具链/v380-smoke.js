/* v3.8.0：小岸后台推消息 + 消息页 + 悬浮条贴顶模式。
   真机上「关掉 App 也响」和「贴顶居中」这两件事 Node 里验不了，只能把
   链路和参数都锁住，剩下的交给装机。 */
'use strict';
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

console.log('\n===== v3.8.0 小岸消息 / 贴顶灵动岛 =====');

const PROJ = path.resolve(__dirname, '..');
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const ROOT = path.join(PROJ, SITE);
const TPL = path.join(PROJ, '控制台', 'apk-template');
const read = (p) => fs.readFileSync(p, 'utf8');
const at = (p) => read(path.join(ROOT, p));

const index = at('index.html');
const sw = at('sw.js');
const pet = at('js/pet.js');
const pm = at('js/petmsg.js');
const pmCss = at('css/petmsg.css');
const floatJs = at('js/float.js');
const svc = read(path.join(TPL, 'src', 'StudyFloatService.java'));
const pmr = read(path.join(TPL, 'src', 'PetMsgReceiver.java'));
const ma = read(path.join(TPL, 'src', 'MainActivity.java'));
const tpl = read(path.join(TPL, 'AndroidManifest.xml.tpl'));

/* ---------- A. 资源挂载 ---------- */
ok('index 引了 petmsg.css', /css\/petmsg\.css\?v=\d+/.test(index));
ok('index 引了 petmsg.js', /js\/petmsg\.js\?v=\d+/.test(index));
ok('petmsg.js 排在 pet.js 之前', index.indexOf('js/petmsg.js') < index.indexOf('js/pet.js'));
ok('sw 版本到 zsb-v\d+', /const VERSION = 'zsb-v\d+'/.test(sw));
ok('sw 预缓存 petmsg.css', /'\.\/css\/petmsg\.css'/.test(sw));
ok('sw 预缓存 petmsg.js', /'\.\/js\/petmsg\.js'/.test(sw));
ok('版本到 3.13.1', /app-version" content="3\.13\.1"/.test(index));

/* ---------- B. 消息页前端 ---------- */
ok('小屋 tab 里多了「消息」', /id: 'messages'/.test(pet) && /#\/pet\/messages/.test(pet));
ok('消息 tab 有未读红点', /pet-dot/.test(pet) && /ZSB_PETMSG\.unread\(\)/.test(pet));
ok('viewPet 认识 messages 分支', /''messages''|'messages'/.test(pet) && /ZSB_PETMSG\.view\(\)/.test(pet));
['view', 'bind', 'unread', 'markRead', 'resume'].forEach(function (k) {
  ok('ZSB_PETMSG 导出 ' + k, new RegExp('\\b' + k + ':\\s*' + k).test(pm));
});
ok('台词取自 PET_DATA.persona', /PET_DATA\.persona/.test(pm));
/* data-pet.js 里没有 persona.day —— day 是 scene.js 的场景描述，不是对你说的话。
   这条断言就是防止以后有人顺手把 'day' 塞进 pools 又踩一次。 */
ok('没误用不存在的 persona.day', !/pools:\s*\[[^\]]*'day'/.test(pm));
ok('三个时段', /times: \['08:00', '12:30', '21:30'\]/.test(pm));
ok('同一天台词不抖（带日期种子）', /hash\(d\.getFullYear\(\)/.test(pm));
ok('浏览器里有补写兜底', /function backfillLocal/.test(pm));
ok('原生在时走原生日志', /N\(\)\.log\(\)/.test(pm));
ok('队列写入原生', /setQueue\(JSON\.stringify/.test(pm));
ok('清空同时清两边', /N\(\)\.clearLog\(\)/.test(pm) && /saveLocal\(LOGK, \[\]\)/.test(pm));
ok('消息页样式：气泡 / 头像 / 深色', /\.pm-bub/.test(pmCss) && /\.pm-av/.test(pmCss) && /html\[data-theme="dark"\]/.test(pmCss));
ok('未读点样式', /\.pet-dot/.test(pmCss));

/* ---------- C. 原生消息 ---------- */
ok('清单注册了 PetMsgReceiver', /android:name="\.PetMsgReceiver"/.test(tpl));
ok('通知点开进消息页', /#\/pet\/messages/.test(pmr));
ok('按队列排闹钟', /static void scheduleNext/.test(pmr));
ok('过期太久不补弹', /STALE_MS/.test(pmr));
ok('推完记账', /K_LOG/.test(pmr) && /pushLog/.test(pmr));
ok('日志上限 60 条', /LOG_MAX = 60/.test(pmr));
ok('渠道是 DEFAULT 不是 HIGH（一天三条会被人关掉）', /IMPORTANCE_DEFAULT/.test(pmr));
ok('BigText 展开长句', /BigTextStyle/.test(pmr));
ok('网页写队列时按 at 排序', /Collections\.sort/.test(ma));
ok('注入 ZsbPetMsg 桥', /addJavascriptInterface\(new PetMsgBridge\(\), "ZsbPetMsg"\)/.test(ma));
['queue', 'log', 'setQueue', 'clearLog'].forEach(function (k) {
  ok('桥有 ' + k, new RegExp('public \\w+ ' + k + '\\(').test(ma));
});
ok('开机后补排小岸消息', /PetMsgReceiver\.scheduleNext\(ctx\)/.test(ma));

/* ---------- D. 贴顶形态 ---------- */
ok('服务有 mode 字段', /private String mode = "float"/.test(svc));
ok('mode 能存能读', /putString\("mode", mode\)/.test(svc) && /sp\.getString\("mode", "float"\)/.test(svc));
ok('有 isTop 判定', /private boolean isTop\(\)/.test(svc));
ok('贴顶用水平居中', /Gravity\.TOP \| Gravity\.CENTER_HORIZONTAL/.test(svc));
ok('贴顶要读状态栏高度', /statusBarH\(\)/.test(svc) && /status_bar_height/.test(svc));
ok('查不到状态栏高度有兜底', /return dp\(28\)/.test(svc));
ok('贴顶时不许拖', /if \(isTop\(\)\) return true;/.test(svc));
ok('切形态会重排', /切换形态时重设一次定位/.test(svc));
ok('前端有「位置」两个选项', /seg\('pos-float'/.test(floatJs) && /seg\('pos-top'/.test(floatJs));
ok('mode 进了配置签名', /cfg\.stick, cfg\.mode,/.test(floatJs));
ok('mode 透传给原生', /o\.optString\("mode", "float"\)/.test(ma));

console.log('\n通过 %d 项，失败 %d 项', pass, fail);
process.exit(fail ? 1 : 0);
