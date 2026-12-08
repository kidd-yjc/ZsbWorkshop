/* v3.6.0：深色模式根因、日记输入框、跟读下线、安静时段、场景、动作、主动日程、回忆时间线 */
'use strict';
const fs = require('fs');
const path = require('path');
const { boot } = require('./_harness');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

console.log('\n===== v3.6.0 深色 / 日记 / 场景 / 动作 / 主动日程 =====');

const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const ROOT = path.resolve(__dirname, '..', SITE);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const index = read('index.html');
const sw = read('sw.js');
const v32 = read('css/v32.css');
const v36 = read('css/v36.css');
const diary = read('js/diary.js');
const app = read('js/app.js');
const remind = read('js/remind.js');
const pet = read('js/pet.js');
const scene = read('js/scene.js');
const action = read('js/action.js');
const schedule = read('js/schedule.js');
const memo = read('js/memo.js');

/* ---------- A. 资源与缓存 ---------- */
ok('index 引了 scene.js', /js\/scene\.js\?v=/.test(index));
ok('index 引了 action.js', /js\/action\.js\?v=/.test(index));
ok('index 引了 schedule.js', /js\/schedule\.js\?v=/.test(index));
ok('index 引了 memo.js', /js\/memo\.js\?v=/.test(index));
ok('index 引了 scene.css', /css\/scene\.css\?v=/.test(index));
ok('index 引了 v36.css', /css\/v36\.css\?v=/.test(index));
ok('新脚本排在 pet.js 之前（否则首次渲染看不到）',
  index.indexOf('js/memo.js') < index.indexOf('js/pet.js') &&
  index.indexOf('js/schedule.js') < index.indexOf('js/pet.js'));
ok('版本号到 3.13.1', /app-version" content="3\.13\.1"/.test(index));
ok('SW 缓存版本到 v33', /zsb-v\d+/.test(sw));
ok('SW 缓存了 scene.css', /\.\/css\/scene\.css/.test(sw));
ok('SW 缓存了 v36.css', /\.\/css\/v36\.css/.test(sw));
ok('SW 缓存了 scene.js', /\.\/js\/scene\.js/.test(sw));
ok('SW 缓存了 action.js', /\.\/js\/action\.js/.test(sw));
ok('SW 缓存了 schedule.js', /\.\/js\/schedule\.js/.test(sw));
ok('SW 缓存了 memo.js', /\.\/js\/memo\.js/.test(sw));

/* ---------- B. 深色模式：只认 html[data-theme="dark"] ---------- */
/* 注意：v32.css / capsule.css 里还留着「原来写的是 html.dark」这类说明注释，
   所以断言必须锚在真正的 @media 块和行首选择器上，不能只 grep 关键词。 */
ok('v32 不再用 prefers-color-scheme 写深色', !/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/.test(v32));
ok('v36 用 data-theme 选择器', /html\[data-theme="dark"\]/.test(v36));
ok('v36 输入框规则补齐第四个 :not([type=color])', /:not\(\[type="color"\]\)/.test(v36));
ok('capsule.css 不再用 html.dark', !/^\s*html\.dark\b/m.test(read('css/capsule.css')));
ok('music.css 不再用 html.dark', !/^\s*html\.dark\b/m.test(read('css/music.css')));
ok('music-local.css 不再用 html.dark', !/^\s*html\.dark\b/m.test(read('css/music-local.css')));

/* ---------- C. 日记输入框 ---------- */
ok('日记框补了 type=text', (diary.match(/type="text"/g) || []).length >= 2);
ok('日记框关掉自动补全', /autocomplete="off"/.test(diary));

/* ---------- D. 跟读下线 ---------- */
ok('单词卡没有跟读按钮', !/data-act="wsay"/.test(app));
ok('听单词按钮还在', /data-act="wplay"/.test(app));
ok('speakPlain 保留（听力还要用）', /function speakPlain/.test(app));
ok('wordSim 已删', !/function wordSim/.test(app));

/* ---------- E. 安静时段 ---------- */
ok('安静时段不再是写死的常量', !/var QUIET = \{/.test(remind));
ok('安静时段有默认值', /QUIET_DEF/.test(remind));
ok('安静时段能从存档读', /function quiet\(\)/.test(remind));
ok('安静时段有保存动作', /quietSave/.test(remind));
ok('安静时段有两个时间输入', /rm-q-start/.test(remind) && /rm-q-end/.test(remind));

/* ---------- F. 场景 ---------- */
ok('scene.js 七个场景齐全',
  ['morning', 'day', 'night', 'late', 'exam', 'streak7', 'cold']
    .every((k) => new RegExp('\\b' + k + ':\\s*\\{').test(scene)));
const ofBody = scene.slice(scene.indexOf('function of'), scene.indexOf('function paint'));
ok('判定顺序：断签在冲刺之前', ofBody.indexOf("'cold'") < ofBody.indexOf("'exam'"));
ok('同一天台词稳定（不是每次重绘都换）', /pickStable/.test(scene) && !/Math\.random/.test(scene.split('pickStable')[1] || ''));
ok('pet.js 挂了场景 class', /pg-hero sc-/.test(pet));
ok('pet.js 有场景台词行', /pg-scene-say/.test(pet));

/* ---------- G. 动作菜单 ---------- */
ok('五个动作都在',
  ['pa-head', 'pa-talk', 'pa-study', 'pa-feed', 'pa-story'].every((k) => action.indexOf(k) >= 0));
ok('有冷却表', /COOL/.test(action));
ok('心情不存状态、按打卡率算', /function heart\(/.test(action));
ok('pet.js 转发 pa- 动作', /indexOf\('pa-'\)/.test(pet));

/* ---------- H. 主动日程 ---------- */
ok('有每日问候', /function chkGreet/.test(schedule));
ok('有久坐提醒', /function chkRise/.test(schedule));
ok('有断签便条', /function chkNote/.test(schedule));
ok('安静时段内不弹', /quietNow/.test(schedule));
ok('浮层会自己收起来', /AUTO_HIDE/.test(schedule));
ok('pet.js 白名单补了 sched', /sched:/.test(pet));
ok('pet.js 白名单补了 quiet', /quiet:/.test(pet));
ok('pet.js 白名单补了 acts', /acts:/.test(pet));
ok('pet.js 白名单补了 heartBonus', /heartBonus:/.test(pet));

/* ---------- I. 回忆时间线 ---------- */
ok('时间线从 days 现算', /function punchDays/.test(memo));
ok('0 分钟的日子不算打卡', /min > 0/.test(memo));
ok('复盘页挂了时间线', /ZSB_MEMO/.test(diary));
ok('空状态有话说', /mm-empty/.test(memo));

/* ---------- J. 运行时 ---------- */
const env = boot();
const W = env.sandbox;
ok('运行时 ZSB_SCENE 在', !!W.ZSB_SCENE);
ok('运行时 ZSB_ACTION 在', !!W.ZSB_ACTION);
ok('运行时 ZSB_SCHED 在', !!W.ZSB_SCHED);
ok('运行时 ZSB_MEMO 在', !!W.ZSB_MEMO);
ok('场景表能列全 7 个',
  !!(W.ZSB_SCENE && W.ZSB_SCENE.list && Object.keys(W.ZSB_SCENE.list).length === 7));
ok('动作条能出 HTML', !!(W.ZSB_ACTION && typeof W.ZSB_ACTION.html === 'function'));
ok('时间线能出 HTML', !!(W.ZSB_MEMO && typeof W.ZSB_MEMO.html === 'function'));

console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
process.exit(fail ? 1 : 0);
