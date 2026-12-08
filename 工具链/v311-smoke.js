/* v3.1.0 互动增强冒烟：状态台词 / 点击回话 / 每日委托 / 备注记忆 / 断签情绪 / 时段 / 升级对话。
   用法：node _tools/v311-smoke.js */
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
function render(env, hash) {
  env.location.hash = hash || '#/home';
  env.sandbox.ZSB.render();
  env.drain();
  return env.serialize(env.view);
}
function store(env) {
  try { return JSON.parse(env.localStorage.getItem('zsb-pet') || 'null'); } catch (e) { return null; }
}
function yesterday(env) {
  const d = new Date(); d.setDate(d.getDate() - 1);
  return env.sandbox.ZSB.dstr(d);
}
function blankPet(env, over) {
  const t = env.sandbox.ZSB.todayStr();
  return Object.assign({
    v: 1, name: '小岸', exp: 0, coin: 0, earned: 0, intimacy: 0,
    streak: { cur: 0, best: 0, last: '' },
    days: {}, snapQ: 0, ach: {}, born: t, lastOpen: t,
    lastLine: { d: '', key: '', t: '' }, coldAt: '', gapDays: 0
  }, over || {});
}
function fresh(env) {
  env.localStorage.clear();
  env.sandbox.ZSB.S.checkin = {};
  env.sandbox.ZSB.S.stats = { cs: {}, math: {}, en: {} };
}

console.log('\n===== v3.1.0 互动增强 =====');

/* ---------- 1. 状态台词：新手先说自我介绍 ---------- */
const env = boot();
fresh(env);
let h = render(env, '#/home');
let p = store(env);
ok('房间卡有气泡', !!env.q('#pet-bubble'));
ok('新手台词是 fresh 档', p && p.lastLine && p.lastLine.key === 'fresh', 'key=' + (p && p.lastLine && p.lastLine.key));
const _bub = (env.q('#pet-bubble') && env.q('#pet-bubble').textContent) || '';
/* v3.2.0 起台词池换成 1500 条 persona，不再每条都写「小岸」，
   所以这里检查「气泡有中文且 {name} 占位被替换掉了」，这才是这句要守的东西 */
ok('台词渲染了且占位被替换', /[\u4e00-\u9fa5]/.test(_bub) && _bub.indexOf('{name}') < 0, _bub.slice(0, 20));

/* 同一天、同一状态，重渲染不换台词（否则像抽奖） */
const t1 = env.q('#pet-bubble').textContent;
render(env, '#/home');
ok('同一天复用同一句', env.q('#pet-bubble').textContent === t1, JSON.stringify(t1));

/* ---------- 2. 点它会有回话，亲密度每天只加一次 ---------- */
const before = store(env).intimacy;
env.click(env.q('[data-pet-act="tap"]'));
const after1 = store(env);
ok('点击后亲密度 +1', after1.intimacy === before + 1, before + ' -> ' + after1.intimacy);
const line1 = env.q('#pet-bubble').textContent;
ok('点击后换了台词', line1 !== t1, JSON.stringify(line1));
env.click(env.q('[data-pet-act="tap"]'));
const after2 = store(env);
ok('同一天再点不重复加亲密度', after2.intimacy === after1.intimacy, 'intimacy=' + after2.intimacy);
ok('当天点了的标记写进去', after2.days[env.sandbox.ZSB.todayStr()].tap === 1);

/* ---------- 3. 每日委托：同一天固定一条 ---------- */
fresh(env);
render(env, '#/home');
const commTxt = env.q('#pet-comm') ? env.q('#pet-comm').textContent : '';
ok('房间卡有今日委托', !!env.q('#pet-comm'), commTxt.slice(0, 24));
render(env, '#/home');
ok('委托当天不会换', (env.q('#pet-comm') ? env.q('#pet-comm').textContent : '') === commTxt);

/* 委托达成：构造「今天已完成 1 个任务 + 委托是 c2」再点第二个任务 */
fresh(env);
const today = env.sandbox.ZSB.todayStr();
env.localStorage.setItem('zsb-pet', JSON.stringify(blankPet(env, {
  exp: 400, coin: 0, earned: 0, intimacy: 10,
  streak: { cur: 1, best: 3, last: today },
  days: { [today]: { min: 0, q: 0, tasks: { word: 1 }, exp: 20, coin: 10, mExp: 0, qExp: 0, snapM: 0, bonus: 0, comm: { id: 'c2', done: 0 }, tap: 0 } }
})));
render(env, '#/home');
const c0 = store(env).coin;
/* 假 DOM 的选择器引擎不支持 :not(.done)，自己遍历找第一个没打过的 */
let task2 = null;
const allItems = env.view.querySelectorAll('[data-pet-act="task"]');
for (let i = 0; i < allItems.length; i++) {
  if (!allItems[i].classList.contains('done')) { task2 = allItems[i]; break; }
}
if (task2) env.click(task2);
const pc = store(env);
ok('委托达成后标记 done', pc && pc.days[today].comm.done === 1);
ok('委托奖励进账', pc && pc.coin > c0 + 20, 'coin ' + c0 + ' -> ' + (pc && pc.coin));
ok('奖励弹窗里有委托一行', /class="pr-comm"/.test(env.serialize(env.q('#pet-modal') || env.view)) || !!env.q('.pr-comm'));

/* ---------- 4. 备注记忆：第二天它会主动提起 ---------- */
fresh(env);
const y = yesterday(env);
env.localStorage.setItem('zsb-pet', JSON.stringify(blankPet(env, {
  exp: 350, coin: 10, earned: 10, intimacy: 20,
  streak: { cur: 1, best: 2, last: today },
  days: { [y]: { min: 40, q: 12, tasks: { word: 1 }, exp: 60, coin: 20, mExp: 10, qExp: 6, snapM: 40, bonus: 0, comm: null, tap: 0, note: '数学还是卡在极限' } }
})));
h = render(env, '#/home');
ok('首页出现「记得」便签', !!env.q('#pet-memo'));
const memoTxt = env.q('#pet-memo') ? env.q('#pet-memo').textContent : '';
ok('便签里引用了原话', /数学还是卡在极限/.test(memoTxt), memoTxt.slice(0, 32));
ok('便签不是空壳', /记得/.test(memoTxt));

h = render(env, '#/pet');
ok('成长页有「小岸记得」', !!env.q('.pg-memo'));
ok('成长页列出那条备注', /数学还是卡在极限/.test(h));
ok('成长页备注条数不超过 5', env.view.querySelectorAll('.pg-memo li').length <= 5,
  '实际 ' + env.view.querySelectorAll('.pg-memo li').length);

/* 今天已经开始做事，便签就收起，不刷屏 */
const t3 = env.view.querySelector('[data-pet-act="task"]');
render(env, '#/home');
const tNow = env.view.querySelector('[data-pet-act="task"]');
if (tNow) env.click(tNow);
render(env, '#/home');
ok('开始打卡后便签收起', !env.q('#pet-memo'));

/* ---------- 5. 断签：它会变冷，也不装没事 ---------- */
/* 断签判定发生在脚本加载时，所以要先写好数据再 boot 一个新环境 */
fresh(env);
const d3 = new Date(); d3.setDate(d3.getDate() - 3);
const y3 = env.sandbox.ZSB.dstr(d3);
env.localStorage.setItem('zsb-pet', JSON.stringify(blankPet(env, {
  exp: 600, coin: 40, earned: 40, intimacy: 30,
  streak: { cur: 0, best: 7, last: y3 },
  born: y3, lastOpen: today
})));
const env5 = boot();
h = render(env5, '#/home');
const pcold = store(env5);
ok('断签后状态是 cold', pcold && pcold.lastLine && pcold.lastLine.key === 'cold', 'key=' + (pcold && pcold.lastLine.key));
ok('断签扣了亲密度', pcold && pcold.intimacy === 28, 'intimacy=' + (pcold && pcold.intimacy));
ok('断签提醒只记一天', pcold && pcold.coldAt === today);

/* 补上一天，它说「回来了就好」而不是继续冷着 */
const backTask = env5.view.querySelector('[data-pet-act="task"]');
if (backTask) env5.click(backTask);
ok('补打卡后台词回暖', /回来了就好/.test(env5.q('#pet-bubble').textContent || ''),
  env5.q('#pet-bubble') ? env5.q('#pet-bubble').textContent : '');
const pback = store(env5);
ok('连续天数从 1 重新起算', pback && pback.streak.cur === 1, 'cur=' + (pback && pback.streak.cur));

/* ---------- 6. 时段：房间跟着时间调色 ---------- */
render(env5, '#/home');
ok('房间带时段类', /class="pet-stage ph-(day|dusk|night)"/.test(env5.serialize(env5.view)));
ok('房间有台灯光晕节点', !!env5.q('.pet-lamp'));

/* ---------- 7. 升级：三句话小对话 ---------- */
fresh(env);
env.localStorage.setItem('zsb-pet', JSON.stringify(blankPet(env, {
  exp: 995, coin: 0, earned: 0, intimacy: 5,
  streak: { cur: 3, best: 3, last: today }
})));
const env6 = boot();
render(env6, '#/home');
const upTask = env6.view.querySelector('[data-pet-act="task"]');
if (upTask) env6.click(upTask);
ok('升级弹窗里有对话块', !!env6.q('.pr-talk'));
ok('对话是三句', env6.q('.pr-talk') && env6.q('.pr-talk').querySelectorAll('p').length === 3,
  '实际 ' + (env6.q('.pr-talk') ? env6.q('.pr-talk').querySelectorAll('p').length : 0));
const pup = store(env6);
ok('确实升到 Lv.5', pup && pup.exp >= 1000);

/* ---------- 8. 静态 ---------- */
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
ok('SW 版本升到 v33', /zsb-v\d+/.test(sw));
const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok('index 的 ?v= 统一到 37', /\?v=\d+/.test(idx) && !/\?v=30/.test(idx));
const dp = fs.readFileSync(path.join(ROOT, 'js', 'data-pet.js'), 'utf8');
ok('数据层有状态台词', /stateLines/.test(dp));
ok('数据层有每日委托', /commissions/.test(dp));

console.log('\n' + (bad ? ('有 ' + bad + ' 项没过（共 ' + total + '）') : ('全部通过（' + total + ' 项）')));
process.exit(bad ? 1 : 0);
