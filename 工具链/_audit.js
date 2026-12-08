/* 审计：三科到底有多少章、多少考点、多少题 */
const fs = require('fs'), vm = require('vm'), path = require('path');
const SITE = path.join(__dirname, '..', process.env.ZSB_SITE || '升本工坊-v3.5.0');
const ctx = { window: {}, console };
ctx.window.window = ctx.window;
vm.createContext(ctx);
function load(f) {
  const p = path.join(SITE, 'js', f);
  if (!fs.existsSync(p)) return null;
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f }); return true; }
  catch (e) { console.log('  !! ' + f + ' 加载失败 ' + e.message); return null; }
}
['data-math.js', 'data-mathtype.js', 'data-example.js', 'data-cs.js', 'data-pro.js',
 'data-quiz.js', 'data-quiz2.js', 'data-exam.js', 'data-extra.js', 'data-en.js', 'data-read.js'].forEach(load);

const W = ctx.window;
const line = s => console.log('\n' + '='.repeat(60) + '\n' + s);

line('数学');
const M = W.MATH_DATA || { chapters: [] };
console.log('章节数 ' + M.chapters.length);
M.chapters.forEach(c => {
  const pts = (c.points || c.topics || []).length;
  console.log('  ' + c.id + ' ' + c.name + '  考点 ' + pts);
});
const MT = W.MATH_TYPE || {};
const mtKeys = Object.keys(MT).filter(k => k !== 'chapters');
if (MT.chapters) {
  console.log('题型卡章节 ' + MT.chapters.length);
  MT.chapters.forEach(c => console.log('  ' + (c.ch || c.id) + '  ' + (c.name || '') + '  题型 ' + (c.types || c.items || []).length));
}

line('计算机');
const CS = W.CS_DATA || [];
const byCh = {};
CS.forEach(x => { byCh[x.ch] = (byCh[x.ch] || 0) + 1; });
console.log('条目数 ' + CS.length + '  章节 ' + Object.keys(byCh).length);
Object.keys(byCh).forEach(k => console.log('  ' + k + '  ' + byCh[k]));

line('题库');
function countQuiz(name, arr) {
  if (!Array.isArray(arr)) { console.log(name + ' 无'); return; }
  const d = {};
  arr.forEach(q => { d[q.sub || '?'] = (d[q.sub || '?'] || 0) + 1; });
  console.log(name + ' 共 ' + arr.length + '  ' + JSON.stringify(d));
}
countQuiz('QUIZ', W.QUIZ_DATA);
countQuiz('QUIZ2', W.QUIZ2_DATA);
countQuiz('EXAM', W.EXAM_DATA || W.EXAM_BANK);
countQuiz('PRO', W.PRO_DATA || W.PRO);
countQuiz('EXTRA_QUIZ', W.EXTRA_QUIZ);
console.log('EXTRA 结构: ' + Object.keys(W).filter(k => /EXTRA|GEN/i.test(k)).join(','));

line('英语');
const E = W.EN_DATA || {};
console.log('顶层键 ' + Object.keys(E).join(','));
['words', 'grammar', 'reading', 'cloze', 'translate', 'writing', 'banked', 'correction'].forEach(k => {
  if (Array.isArray(E[k])) console.log('  ' + k + ' ' + E[k].length);
  else if (E[k]) console.log('  ' + k + ' ' + (typeof E[k]));
});
