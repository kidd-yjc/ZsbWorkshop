/* v3.2.0 主观题冒烟：三类题型渲染 / 展开答案 / 自评存储 / 翻页。
   用法：node _tools/v320-pro.js */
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

console.log('\n===== v3.2.0 主观题 =====');

const env = boot();
env.localStorage.clear();

/* ---------- 1. 数学 ---------- */
render(env, '#/pro');
ok('数学卡片渲染', !!env.q('.pro-card'));
ok('有手写板', !!env.document.getElementById('pro-canvas'));
ok('有对答案按钮', !!env.q('[data-pro="reveal"]'));
ok('答案默认收起', env.q('.pro-ans').hidden === true || env.serialize(env.q('.pro-ans')).indexOf('hidden') >= 0);

env.click(env.q('[data-pro="reveal"]'));
ok('点开后答案可见', !!env.q('.pro-ans') && !env.q('.pro-ans').hidden);
ok('答案里有步骤', env.document.querySelectorAll('.pro-steps li').length >= 3);
ok('答案里有最终答案', !!(env.q('.pro-final') && (env.q('.pro-final').textContent || '').length > 2));

/* 自评 */
env.click(env.q('[data-pro="mark"]'));
const marks = JSON.parse(env.localStorage.getItem('zsb-pro') || '{}');
const firstId = env.q('.pro-card').getAttribute('data-id');
ok('自评写进了 zsb-pro', !!marks[firstId], 'id=' + firstId + ' v=' + marks[firstId]);

/* 翻页 */
render(env, '#/pro');
const idxBefore = env.q('.pro-idx').textContent;
env.click(env.q('[data-pro="next"]'));
env.drain();
const idxAfter = env.q('.pro-idx').textContent;
ok('下一题能翻', idxBefore !== idxAfter, idxBefore + ' → ' + idxAfter);
env.click(env.q('[data-pro="prev"]'));
env.drain();
ok('上一题能回', env.q('.pro-idx').textContent === idxBefore);

/* ---------- 2. 计算机 ---------- */
render(env, '#/pro/cs');
ok('计算机卡片渲染', !!env.q('.pro-card'));
ok('有作答框', !!env.document.getElementById('pro-text'));
ok('题库有踩分点', env.sandbox.PRO_DATA.cs[0].points.length >= 4);
env.click(env.q('[data-pro="reveal"]'));
ok('踩分点展开', env.document.querySelectorAll('.pro-points li').length >= 4);

/* ---------- 3. 英语四类 ---------- */
const en = env.sandbox.PRO_DATA.en;
const types = {};
en.forEach(x => { types[x.type] = (types[x.type] || 0) + 1; });
ok('英语有选词填空', types.cloze >= 4, 'n=' + types.cloze);
ok('英语有短文改错', types.proof >= 4, 'n=' + types.proof);
ok('英语有翻译', types.trans >= 8, 'n=' + types.trans);

render(env, '#/pro/en');
ok('英语第一题渲染', !!env.q('.pro-card'));
ok('选词填空有下拉', env.document.querySelectorAll('[data-pro="blank"]').length >= 4);
ok('选词填空有词库', !!env.q('.pro-bank'));
env.click(env.q('[data-pro="reveal"]'));
ok('选词填空能看答案', !!(env.q('.pro-ref') && env.serialize(env.q('.pro-ans')).indexOf('正确顺序') >= 0));

/* 跳到改错题 */
const proofIdx = en.findIndex(x => x.type === 'proof');
env.sandbox.ZSB_PRO.onAct('next', {});
for (let i = 0; i < proofIdx; i++) env.sandbox.ZSB_PRO.onAct('next', {});
env.sandbox.ZSB.render();
env.drain();
ok('短文改错渲染', !!env.q('.pro-passage'));
env.click(env.q('[data-pro="reveal"]'));
ok('改错能列出改法', env.document.querySelectorAll('.pro-edits li').length === 3);
ok('改法有原因', (env.serialize(env.q('.pro-edits')) || '').length > 60);

/* ---------- 4. 数据完整性 ---------- */
const P = env.sandbox.PRO_DATA;
ok('数学 12 题', P.math.length === 12, 'n=' + P.math.length);
ok('计算机 12 题', P.cs.length === 12, 'n=' + P.cs.length);
ok('英语 16 题', P.en.length === 16, 'n=' + P.en.length);
const noStep = P.math.filter(x => !x.steps || x.steps.length < 2).length;
ok('每题都有至少两步', noStep === 0, '缺步骤 ' + noStep);
/* 改错题的答案是 edits（逐处 from/to），不是 ans 字段 */
const allQ = P.math.concat(P.cs, P.en);
const noAns = allQ.filter(x => !(x.ans || (x.edits && x.edits.length))).length;
ok('每题都有答案', noAns === 0, '缺答案 ' + noAns);
const noCh = allQ.filter(x => !x.ch).length;
ok('每题都挂了章节', noCh === 0, '缺章节 ' + noCh);

console.log('\n' + (bad ? 'FAIL ' + bad + ' / ' + total : '全部通过 ' + total + ' 项'));
process.exit(bad ? 1 : 0);
