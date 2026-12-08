/* 统计站点三科内容量：单词 / 语法 / 公式卡 / 题型 / 例题 / 考点 / 小测 / 套卷 / 例句。
   用法：node _tools/_stat_content.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = process.env.ZSB_SITE || '升本工坊-v3.1.0';
const ROOT = path.join(__dirname, '..', SITE);
const ctx = { window: {}, console: console };
vm.createContext(ctx);

const files = ['data-cs.js', 'data-math.js', 'data-mathtype.js', 'data-en.js', 'data-quiz.js',
  'data-quiz2.js', 'data-read.js', 'data-exam.js', 'data-example.js', 'data-extra.js'];
for (const f of files) {
  const p = path.join(ROOT, 'js', f);
  if (!fs.existsSync(p)) { console.log('缺文件', f); continue; }
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f }); }
  catch (e) { console.log('解析失败', f, e.message); }
}
const W = ctx.window;
const arr = x => Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.values(x) : []);
const pick = (...names) => { for (const n of names) if (W[n]) return W[n]; return null; };

const CS = pick('CS', 'CS_DATA');
const MATH = pick('MATH', 'MATH_DATA');
const MT = pick('MATH_TYPE', 'MATHTYPE');
const EN = pick('EN', 'EN_DATA');
const Q1 = pick('QUIZ', 'QUIZ_DATA');
const Q2 = pick('QUIZ2', 'QUIZ2_DATA');
const READ = pick('READ_DATA');
const EXAM = pick('EXAM', 'EXAM_DATA');
const EX = pick('EN_EX');

console.log('===== 站点', SITE, '=====');
console.log('window 数据键：', Object.keys(W).filter(k => /^[A-Z_]+$/.test(k)).join(', '));

/* 计算机 */
if (CS) {
  const list = arr(CS);
  console.log('\n[计算机] 章节数', list.length);
  let pts = 0;
  list.forEach(c => {
    const ps = arr(c.points || c.ps || []).length || arr(c.items || []).length;
    pts += ps;
    console.log('  ', c.name || c.title || c.id, '考点', ps);
  });
  console.log('  考点合计', pts);
}

/* 数学 */
if (MATH) {
  const list = arr(MATH);
  console.log('\n[高数] 章节/分组数', list.length);
  let cards = 0;
  list.forEach(c => {
    const n = arr(c.items || c.cards || c.formulas || []).length;
    cards += n || (Array.isArray(c) ? c.length : 0);
    console.log('  ', c.name || c.title || c.id, '公式卡', n || (Array.isArray(c) ? c.length : 0));
  });
  console.log('  公式卡合计', cards);
}
if (MT) {
  const list = arr(MT);
  console.log('[高数] 题型卡', list.length);
  const byCh = {};
  list.forEach(t => { const k = t.ch || t.chapter || t.grp || '未分组'; byCh[k] = (byCh[k] || 0) + 1; });
  console.log('  ', Object.entries(byCh).map(([k, v]) => k + ':' + v).join(' / '));
}

/* 英语 */
if (EN) {
  const words = arr(EN.words || EN.byId || []);
  console.log('\n[英语] 单词', words.length);
  const g = arr(EN.grammar || []);
  console.log('[英语] 语法专题', g.length, g.map(x => x.name || x.id).join(' / ').slice(0, 200));
  console.log('[英语] 句型', arr(EN.patterns || []).length, ' 作文模板', arr(EN.templates || []).length);
}

/* 题库 */
function quizStat(q, label) {
  const list = arr(q);
  if (!list.length) return;
  const by = {};
  list.forEach(x => { const s = x.sub || x.subject || '?'; by[s] = (by[s] || 0) + 1; });
  console.log(label, list.length, JSON.stringify(by));
}
if (Q1) quizStat(Q1, '\n[小测·单选]');
if (Q2) quizStat(Q2, '[小测·多选填空判断]');
if (READ) console.log('[阅读/完形/七选五]', arr(READ).length);
if (EXAM) {
  const list = arr(EXAM);
  console.log('[套卷]', list.length, '套');
  let n = 0;
  list.forEach(p => {
    const qs = arr(p.qs || p.questions || p.items || []);
    n += qs.length;
    console.log('  ', p.title || p.id, qs.length, '题');
  });
  console.log('  套卷总题数', n);
}

/* 扩充内容 */
if (EX) {
  const words = EX.words || {};
  const ids = Object.keys(words);
  let sents = 0, qs = 0;
  ids.forEach(k => { sents += arr(words[k].sents || []).length; qs += arr(words[k].qs || []).length; });
  console.log('\n[v3.0 扩充] 有例句的词', ids.length, '例句', sents, '词小测', qs);
  console.log('  高数例题组', Object.keys(EX.math || EX.MATH_EX || {}).length,
    '计算机场景组', Object.keys(EX.cs || EX.CS_EX || {}).length);
}
