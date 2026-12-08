/* v3.3 学习胶囊 + 搜索历史 冒烟 */
'use strict';
const { boot } = require('./_harness');
let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name); }
}

console.log('\n===== v3.3 学习胶囊 / 搜索历史 =====');
const env = boot();
const W = env.sandbox, D = W.document;

/* 1. 模块在 */
ok('ZSB_CAPSULE 已导出', !!W.ZSB_CAPSULE);
const C = W.ZSB_CAPSULE;
ok('capsule.js 暴露 data/line/setOpen', !!(C && C.data && C.line && C.setOpen));

/* 2. 外壳已挂（先切到会显示的页，总览页是故意不渲染的） */
const wrap = D.getElementById('cap-wrap');
ok('cap-wrap 已插入', !!wrap);
W.location.hash = '#/en';
C.paint();
ok('折叠态渲染出 cap-pill', !!(wrap && wrap.innerHTML.indexOf('cap-pill') >= 0));

/* 3. 数据 */
W.location.hash = '#/math';
C.paint();
const d = C.data();
ok('data 有今日分钟', typeof d.min === 'number');
ok('data 有任务分母', d.total >= 1);
ok('data 有考试倒计时', typeof d.left === 'number' && d.left > 0);
ok('进度百分比在 0–100', d.pct >= 0 && d.pct <= 100);

/* 4. 路由决定显隐：总览/小屋藏，其它页显示 */
W.location.hash = '#/home'; C.paint();
ok('总览页隐藏胶囊', wrap.style.display === 'none');
W.location.hash = '#/pet'; C.paint();
ok('小屋页隐藏胶囊', wrap.style.display === 'none');
W.location.hash = '#/en'; C.paint();
ok('英语页显示胶囊', wrap.style.display !== 'none');

/* 5. 展开 / 收起 */
C.setOpen(true);
ok('展开后带 open 类', wrap.className.indexOf('open') >= 0);
ok('展开面板有四格', wrap.innerHTML.indexOf('cap-cell') >= 0);
ok('展开面板有快捷入口', wrap.innerHTML.indexOf('去打卡') >= 0 && wrap.innerHTML.indexOf('写复盘') >= 0);
C.setOpen(false);
ok('收起后无 open 类', wrap.className.indexOf('open') < 0);

/* 6. 文案随状态变 */
const mk = (o) => Object.assign({ d: 'x', min: 0, done: 0, total: 6, pct: 0, streak: 0, wrong: 0, left: 100, wrote: false }, o);
ok('全清时给收工话术', /停/.test(C.line(mk({ done: 6 }))));
ok('零基础时催开工', /还没开始/.test(C.line(mk({}))));
ok('有错题时提错题', /错了/.test(C.line(mk({ min: 40, done: 2, wrong: 3 }))));
ok('七天以上提连续', /7/.test(C.line(mk({ min: 40, done: 2, streak: 7 }))));
ok('临近考试提倒计时', /还有/.test(C.line(mk({ min: 40, done: 2, left: 20 }))));

/* 7. 搜索历史：源码级 + 运行时键位 */
const fs = require('fs');
const path = require('path');
const SITE = path.join(__dirname, '..', process.env.ZSB_SITE || '升本工坊-v3.5.0');
const feats = fs.readFileSync(path.join(SITE, 'js', 'features.js'), 'utf8');
ok('features 有搜索历史键', /zsb-search-hist/.test(feats));
ok('features 空态渲染历史', /histHtml\(\)/.test(feats));
ok('features 点结果时记历史', /pushHist\(inputEl && inputEl\.value\)/.test(feats));
ok('features 有清空入口', /data-hist-clear/.test(feats));
ok('features 有常搜兜底', /HOT\s*=\s*\[/.test(feats));

/* 8. 样式已挂 */
const idx = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
ok('index 引了 capsule.css', /css\/capsule\.css/.test(idx));
ok('index 引了 capsule.js', /js\/capsule\.js/.test(idx));
ok('缓存版本到 v33', /\?v=\d+/.test(idx) && !/\?v=30/.test(idx));

console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
process.exit(fail ? 1 : 0);
