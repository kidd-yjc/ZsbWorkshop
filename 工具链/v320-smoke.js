/* v3.2.0 时间感冒烟：简报 / 复盘 / 月历 / 周报 / 提醒 / 安静时段 / 危机兜底。
   用法：node _tools/v320-smoke.js */
'use strict';
const { boot } = require('./_harness');

let bad = 0, total = 0;
function ok(name, cond, extra) {
  total++;
  if (cond) console.log('  ok   ' + name + (extra ? '  ' + extra : ''));
  else { bad++; console.log('  FAIL ' + name + (extra ? '  ' + extra : '')); }
}
function render(env, hash) {
  env.location.hash = hash || '#/home';
  env.sandbox.ZSB.render();
  env.drain();
  return env.serialize(env.view);
}
function store(env) {
  try { return JSON.parse(env.localStorage.getItem('zsb-pet') || 'null'); } catch (e) { return null; }
}

console.log('\n===== v3.2.0 时间感 =====');

const env = boot();
env.localStorage.clear();
env.sandbox.ZSB.S.checkin = {};

/* ---------- 1. 每日简报 ---------- */
render(env, '#/home');
const strip = env.q('.br-strip');
ok('首页有简报条', !!strip);
ok('简报含倒计时', /距考试|考试日期没设/.test(strip ? strip.textContent : ''));
ok('简报三个事实位', env.document.querySelectorAll('.br-facts span').length === 3);
ok('简报有一句话', !!(env.q('.br-text') && (env.q('.br-text').textContent || '').length > 4));
/* 小屋页走的是 viewPet 自己拼的路径，不是 homeHtml()。
   曾经简报只加在 homeHtml() 里，总览页有、小屋页没有，这条专门盯它。 */
render(env, '#/pet');
ok('小屋页也有简报条', !!env.q('.br-strip'));
render(env, '#/home');

/* ---------- 2. 复盘页 ---------- */
render(env, '#/pet/diary');
/* v3.8.0 加了「消息」页签，所以这里从「正好三个」改成「这三个必须在」。
   写死数量的话，以后每加一个 tab 都要回来改一次，没意义。 */
ok('三个页签都在', (function () {
  var names = [];
  var tabs = env.document.querySelectorAll('.pet-tab');
  for (var i = 0; i < tabs.length; i++) names.push((tabs[i].textContent || '').trim());
  return names.indexOf('小屋') >= 0 && names.indexOf('复盘') >= 0 && names.indexOf('提醒') >= 0;
})());
ok('复盘页签高亮', !!env.q('.pet-tab.on[data-pet-tab="diary"]'));
ok('月历表头 7 列', env.document.querySelectorAll('.dg-cal .dow').length === 7);
ok('月历有格子', env.document.querySelectorAll('.dg-cal .cell').length >= 28);
ok('周视图在', !!env.q('.dg-week'));
ok('复盘入口卡在', !!env.q('[data-dg="open"]'));
env.click(env.q('[data-dg="open"]'));
ok('全屏写作页打开', !!env.q('#dg-write'));

/* 选两项学习 + 选心情 */
const chips = env.document.querySelectorAll('[data-dg="learn"]');
ok('学习项至少 6 个', chips.length >= 6, 'n=' + chips.length);
if (chips[0]) env.click(chips[0]);
if (chips[1]) env.click(chips[1]);
const mood = env.document.querySelectorAll('[data-dg="mood"]')[3];
ok('心情 4 档', env.document.querySelectorAll('[data-dg="mood"]').length === 4);
if (mood) env.click(mood);

/* 填两句并保存 */
const sEl = env.document.getElementById('dg-stuck');
const nEl = env.document.getElementById('dg-next');
ok('输入框存在', !!sEl && !!nEl);
if (sEl) sEl.value = '定积分换元总漏 dx';
if (nEl) nEl.value = '把错题本第三章过一遍';
const saveBtn = env.q('[data-dg="save"]');
ok('保存按钮在', !!saveBtn);
if (saveBtn) env.click(saveBtn);
env.drain();

const today = env.sandbox.ZSB.todayStr();
const p1 = store(env);
ok('复盘写进了 zsb-pet.diary', !!(p1 && p1.diary && p1.diary[today]), 'date=' + today);
const rec = p1 && p1.diary && p1.diary[today];
ok('学到两项', !!(rec && rec.learn && rec.learn.length === 2), rec ? 'learn=' + rec.learn.join(',') : '');
ok('心情存下来了', !!(rec && rec.mood === 4), 'mood=' + (rec && rec.mood));
ok('卡点原文在', !!(rec && rec.stuck === '定积分换元总漏 dx'));
ok('明天第一件事在', !!(rec && rec.next === '把错题本第三章过一遍'));
ok('有角色回应', !!(rec && rec.reply && rec.reply.length > 3), rec ? rec.reply.slice(0, 24) : '');

/* 月历上今天该有小点 */
ok('今天格子上有记录点', !!env.q('.dg-cal .cell.today.has .dot'));

/* 重进能读出来 */
render(env, '#/pet');
render(env, '#/pet/diary');
ok('重进能看到这一天的卡', !!env.q('[data-dg="open"]'));
env.click(env.q('[data-dg="open"]'));
const back = env.document.getElementById('dg-stuck');
ok('重进输入框回填', !!back && back.getAttribute('value') === '定积分换元总漏 dx',
  back ? String(back.getAttribute('value')) : 'none');

/* ---------- 3. 危机兜底 ---------- */
const sEl2 = env.document.getElementById('dg-stuck') || env.document.getElementById('dg-stuck');
const nEl2 = env.document.getElementById('dg-next');
if (sEl2) sEl2.value = '不想活了，撑不下去';
if (nEl2) nEl2.value = '';
const save2 = env.q('[data-dg="save"]');
if (save2) env.click(save2);
ok('出现求助卡', !!env.q('.dg-crisis'));
ok('求助卡带热线', /96111|12356/.test(env.serialize(env.q('.dg-crisis') || env.document.body)));
const p2 = store(env);
ok('危机文本没写进复盘', !!(p2 && p2.diary && p2.diary[today] && p2.diary[today].stuck === '定积分换元总漏 dx'),
  'stuck=' + (p2 && p2.diary && p2.diary[today] ? p2.diary[today].stuck : ''));
const closeBtn = env.q('[data-dg="crisisClose"]');
if (closeBtn) env.click(closeBtn);
ok('求助卡能关掉', !env.q('.dg-crisis'));

/* ---------- 4. 提醒页 ---------- */
render(env, '#/pet/remind');
ok('提醒页签高亮', !!env.q('.pet-tab.on[data-pet-tab="remind"]'));
let p3 = store(env);
ok('默认三条提醒', !!(p3 && Array.isArray(p3.remind) && p3.remind.length === 3), 'n=' + (p3 && p3.remind ? p3.remind.length : 0));
ok('三条都渲染出来', env.document.querySelectorAll('.rm-row').length === 3);

/* 关掉第一条 */
const sw = env.q('[data-rm="toggle"]');
ok('开关在', !!sw);
if (sw) env.click(sw);
p3 = store(env);
ok('开关写进存储', !!(p3 && p3.remind[0] && p3.remind[0].on === false));

/* 加一条自定义 */
const tEl = env.document.getElementById('rm-title');
const aEl = env.document.getElementById('rm-at');
ok('加提醒表单在', !!tEl && !!aEl);
if (tEl) tEl.value = '做一套数学卷';
if (aEl) aEl.value = '20:15';
const addBtn = env.q('[data-rm="add"]');
if (addBtn) env.click(addBtn);
p3 = store(env);
ok('自定义提醒加上了', !!(p3 && p3.remind.length === 4), 'n=' + (p3 && p3.remind.length));
ok('自定义提醒的标题对', !!(p3 && p3.remind[3] && p3.remind[3].title === '做一套数学卷'));
ok('自定义提醒的时间对', !!(p3 && p3.remind[3] && p3.remind[3].at === '20:15'));

/* ---------- 5. 安静时段 ---------- */
const R = env.sandbox.ZSB_REMIND;
ok('ZSB_REMIND 导出了', !!R);
function at(hh, mm) { const d = new Date(); d.setHours(hh, mm || 0, 0, 0); return d; }
ok('凌晨 2 点算安静', R.isQuiet(at(2)) === true);
ok('早上 6 点算安静', R.isQuiet(at(6)) === true);
ok('中午 12 点不算安静', R.isQuiet(at(12)) === false);
ok('晚上 22 点不算安静', R.isQuiet(at(22)) === false);

/* ---------- 6. 到点触发 ---------- */
/* 全部关掉，只留一条改成「一分钟前」，模拟到点 */
let p4 = store(env);
p4.remind.forEach(r => { r.on = false; r.last = ''; });
const now = new Date();
const past = new Date(now.getTime() - 60 * 1000);
const hh = String(past.getHours()).padStart(2, '0') + ':' + String(past.getMinutes()).padStart(2, '0');
p4.remind[0].on = true;
p4.remind[0].at = hh;
p4.remind[0].last = '';
env.localStorage.setItem('zsb-pet', JSON.stringify(p4));
render(env, '#/pet/remind');
R.tick(false);
env.drain();
ok('到点弹出了提醒卡', !!env.q('.rm-mask'));
ok('提醒卡有正文', !!(env.q('.rm-body') && (env.q('.rm-body').textContent || '').length > 3));
ok('提醒卡有两个按钮', env.document.querySelectorAll('.rm-btn').length === 2);

/* 点「知道啦」 */
const ack = env.document.querySelectorAll('.rm-btn')[0];
if (ack) env.click(ack);
ok('点完卡片消失', !env.q('.rm-mask'));
const p5 = store(env);
ok('点完记了今天', !!(p5 && p5.remind[0] && p5.remind[0].last === env.sandbox.ZSB.todayStr()));

/* 同一天不再弹 */
R.tick(false);
env.drain();
ok('同一天不重复弹', !env.q('.rm-mask'));

/* ---------- 7. 安静时段内到点不弹，醒来补 ---------- */
let p6 = store(env);
p6.remind.forEach(r => { r.on = false; r.last = ''; });
p6.remind[0].on = true;
p6.remind[0].at = '00:10';
p6.remind[0].last = '';
env.localStorage.setItem('zsb-pet', JSON.stringify(p6));
render(env, '#/pet/remind');
/* 直接把 pending 打开，模拟「昨晚到点但静默」 */
let p7 = store(env);
p7.remind[0].pending = 1;
env.localStorage.setItem('zsb-pet', JSON.stringify(p7));
render(env, '#/pet/remind');   /* 让 pet.js 重新读一次存档 */
R.catchUp();
env.drain();
ok('补漏会弹一次汇总', !!env.q('.rm-mask'));
const catchTxt = (env.q('.rm-body') || {}).textContent || '';
ok('补漏文案提到昨晚', /昨晚|没提醒到/.test(catchTxt), catchTxt.slice(0, 30));

/* ---------- 8. 存档兼容：老档没有 diary / remind 字段 ---------- */
env.localStorage.clear();
env.localStorage.setItem('zsb-pet', JSON.stringify({
  v: 1, name: '小岸', exp: 120, coin: 30, earned: 30, intimacy: 6,
  streak: { cur: 2, best: 2, last: env.sandbox.ZSB.todayStr() },
  days: {}, snapQ: 0, ach: {}, born: '2026-12-01', lastOpen: env.sandbox.ZSB.todayStr(),
  lastLine: { d: '', key: '', t: '' }, coldAt: '', gapDays: 0
}));
render(env, '#/pet/diary');
ok('老档能进复盘页', !!env.q('[data-dg="open"]'));
render(env, '#/pet/remind');
ok('老档自动补出三条提醒', env.document.querySelectorAll('.rm-row').length === 3);
const p8 = store(env);
ok('老档的等级没丢', !!(p8 && p8.exp === 120));

console.log('\n' + (bad ? 'FAIL ' + bad + ' / ' + total : '全部通过 ' + total + ' 项'));
process.exit(bad ? 1 : 0);
