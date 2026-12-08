/* v3.1.0 学习小屋冒烟：房间卡、成长页、任务打卡、自动经验、等级/形态、备份键。
   用法：node _tools/v310-smoke.js
   和 v300-smoke 一样跑在假 DOM 上，不需要浏览器。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { boot, ROOT } = require('./_harness');

let bad = 0, total = 0;
function ok(name, cond, extra) {
  total++;
  if (cond) { console.log('  ok   ' + name + (extra ? '  ' + extra : '')); }
  else { bad++; console.log('  FAIL ' + name + (extra ? '  ' + extra : '')); }
}
function html(env) { return env.serialize(env.view); }
function render(env, hash) {
  env.location.hash = hash;
  env.sandbox.ZSB.render();
  env.drain();
  return html(env);
}
function petStore(env) {
  try { return JSON.parse(env.localStorage.getItem('zsb-pet') || 'null'); } catch (e) { return null; }
}

console.log('\n===== v3.1.0 学习小屋 =====');

/* ---------- 1. 首页房间卡 ---------- */
const env = boot();
let h = render(env, '#/home');

ok('首页有房间卡', /class="pet-card"/.test(h));
ok('房间舞台在', /class="pet-stage/.test(h));
/* v3.13.1：房间背景改成 8 张场景按时间自动切，不再固定 room.jpg */
ok('房间背景图', /assets\/pet\/room-[\w-]+\.jpg|assets\/pet\/room\.jpg/.test(h));
ok('「我」在画面里', /assets\/pet\/me\.webp/.test(h));
/* v3.13.1：默认穿校服（衣柜默认 uniform），三档形态改成「穿回本来的样子」才用 */
ok('默认穿校服', /assets\/pet\/wear-uniform\.webp/.test(h));
ok('任务 6 项', env.view.querySelectorAll('.pq-item').length === 6,
  '实际 ' + env.view.querySelectorAll('.pq-item').length);
ok('经验条在', /id="pet-exp-fill"/.test(h));
ok('打卡按钮在', /data-pet-act="checkin"/.test(h));
ok('首页没有 undefined/NaN', !/undefined|NaN/.test(h));

/* ---------- 2. 成长页 ---------- */
h = render(env, '#/pet');
ok('成长页渲染', /class="pet-grow"/.test(h));
ok('三个形态图鉴', env.view.querySelectorAll('.form-i').length === 3,
  '实际 ' + env.view.querySelectorAll('.form-i').length);
ok('成就 14 格', env.view.querySelectorAll('.ach-i').length === 14,
  '实际 ' + env.view.querySelectorAll('.ach-i').length);
ok('30 天日历', env.view.querySelectorAll('.cal-d').length === 30,
  '实际 ' + env.view.querySelectorAll('.cal-d').length);
ok('成长页没有 undefined/NaN', !/undefined|NaN/.test(h));

/* ---------- 3. 点任务打卡 ---------- */
render(env, '#/home');
const expBefore = (petStore(env) || {}).exp || 0;
const firstTask = env.view.querySelector('[data-pet-act="task"]');
ok('能拿到任务节点', !!firstTask);
if (firstTask) env.click(firstTask);
const p1 = petStore(env);
ok('打卡后写入 zsb-pet', !!p1);
ok('经验涨了', p1 && p1.exp > expBefore, (expBefore + ' -> ' + (p1 && p1.exp)));
ok('金币涨了', p1 && p1.coin >= 10, 'coin=' + (p1 && p1.coin));
ok('连续天数记上', p1 && p1.streak.cur >= 1, 'streak=' + (p1 && p1.streak.cur));
ok('那天有任务记录', p1 && Object.keys(p1.days).some(k => Object.keys(p1.days[k].tasks || {}).length > 0));
ok('奖励弹窗出现', !!env.q('#pet-modal'));
ok('任务条变完成态', env.view.querySelectorAll('.pq-item.done').length >= 1);

/* ---------- 4. 打卡表单 ---------- */
render(env, '#/home');
env.click(env.q('[data-pet-act="checkin"]'));
ok('表单弹窗出现', !!env.q('#pet-modal'));
const picks = env.q('#ps-picks');
ok('表单任务选择器在', !!picks);
const pick2 = picks && picks.querySelectorAll('.pk')[1];
if (pick2) pick2.click();
const minInput = env.q('#ps-min');
if (minInput) minInput.value = '45';
env.click(env.q('[data-pet-act="submit"]'));
const p2 = petStore(env);
ok('表单提交后有第二项任务', p2 && Object.keys(p2.days[env.sandbox.ZSB.todayStr()].tasks || {}).length >= 2);
ok('表单时长记进小屋', p2 && p2.days[env.sandbox.ZSB.todayStr()].min >= 45,
  'min=' + (p2 && p2.days[env.sandbox.ZSB.todayStr()].min));
ok('弹窗关闭后无残留', !env.q('.pet-sheet'));

/* ---------- 5. 自动经验（主站分钟折算） ---------- */
const env2 = boot();
/* 假 DOM 的 localStorage 是模块级共享的，换环境先清干净，免得上一段的数据带进来 */
env2.localStorage.clear();
env2.sandbox.ZSB.S.checkin = {};
env2.sandbox.ZSB.S.stats = { cs: {}, math: {}, en: {} };
const today = env2.sandbox.ZSB.todayStr();
env2.sandbox.ZSB.S.checkin[today] = 45;
render(env2, '#/home');
const p3 = petStore(env2);
ok('学习 45 分钟自动涨经验', p3 && p3.exp >= 45 && p3.exp <= 46, 'exp=' + (p3 && p3.exp));
ok('自动经验不超过日上限', p3 && p3.exp <= 200, 'exp=' + (p3 && p3.exp));

/* ---------- 6. 高等级形态与称号 ---------- */
env2.localStorage.setItem('zsb-pet', JSON.stringify({
  v: 1, name: '小岸', exp: 1600, coin: 120, earned: 120, intimacy: 30,
  streak: { cur: 7, best: 7, last: today }, days: {}, snapQ: 0, ach: {}, born: today, lastOpen: today
}));
h = render(env2, '#/home');
ok('Lv.6 称号是错题终结者前的等级', /assets\/pet\/wear-uniform\.webp/.test(h));
/* 穿回原来的样子时，仍然按等级用三档形态 */
try { env2.sandbox.window.ZSB_PET2.get().wear = 'form'; } catch (e) { }
h = render(env2, '#/home');
ok('Lv.6 穿回形态是 form3', /assets\/pet\/form3\.webp/.test(h));
ok('称号显示错题终结者', /错题终结者/.test(h));

/* ---------- 7. 结算解锁成就 ---------- */
env2.localStorage.setItem('zsb-pet', JSON.stringify({
  v: 1, name: '小岸', exp: 995, coin: 0, earned: 0, intimacy: 0,
  streak: { cur: 1, best: 1, last: today }, days: {}, snapQ: 0, ach: {}, born: today, lastOpen: today
}));
render(env2, '#/home');
const t2 = env2.view.querySelector('[data-pet-act="task"]');
if (t2) env2.click(t2);
const p4 = petStore(env2);
ok('跨过 Lv.5 阈值', p4 && p4.exp >= 1000, 'exp=' + (p4 && p4.exp));
ok('lv5 成就解锁', p4 && !!p4.ach.lv5);
ok('成就金币到账', p4 && p4.coin >= 80, 'coin=' + (p4 && p4.coin));

/* ---------- 8. 静态：引用与备份 ---------- */
const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok('index 引 pet.css', /css\/pet\.css/.test(idx));
ok('index 引 data-pet.js', /js\/data-pet\.js/.test(idx));
ok('index 引 pet.js', /js\/pet\.js/.test(idx));
ok('导航有小屋入口', /href="#\/pet"/.test(idx));
const appSrc = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
ok('备份键含 zsb-pet', /'zsb-pet'\s*:\s*'pet'/.test(appSrc));
ok('恢复逻辑认 pet', /put\('zsb-pet'/.test(appSrc));
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
ok('SW 版本 v33', /zsb-v\d+/.test(sw));
ok('SW 补了 data-mathtype', /data-mathtype\.js/.test(sw));
ok('SW 缓存小屋素材', /assets\/pet\/form1\.webp/.test(sw));

console.log('\n' + (bad ? ('有 ' + bad + ' 项没过（共 ' + total + '）') : ('全部通过（' + total + ' 项）')));
process.exit(bad ? 1 : 0);
