/* 校验小测题库：题量分布、答案下标、选项数、重复题干、id 重复。
   用法： node _tools/check_quiz.js */
const fs = require('fs');
const path = require('path');

const BASE = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
const sandbox = {};
new Function('window', fs.readFileSync(path.join(BASE, SITE, 'js', 'data-quiz.js'), 'utf8'))(sandbox);

const Q = sandbox.QUIZ_DATA || [];
const ids = new Set();
const qs = new Set();
let bad = 0;

Q.forEach((q, i) => {
  const p = [];
  if (!q.id) p.push('缺 id');
  if (!['cs', 'math', 'en'].includes(q.sub)) p.push('sub 不合法：' + q.sub);
  if (ids.has(q.id)) p.push('id 重复：' + q.id); else ids.add(q.id);
  if (!q.q) p.push('缺题干');
  if (qs.has(q.q)) p.push('题干重复'); else qs.add(q.q);
  if (!Array.isArray(q.opts) || q.opts.length !== 4) p.push('选项数不是 4');
  if (!(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < 4)) p.push('答案下标越界：' + q.ans);
  if (!q.exp) p.push('缺解析');
  if (p.length) { bad++; console.log('✗ 第 ' + (i + 1) + ' 条 ' + q.id + '：' + p.join('；')); }
});

const c = { cs: 0, math: 0, en: 0 };
Q.forEach((q) => { c[q.sub] = (c[q.sub] || 0) + 1; });
console.log('\n共 ' + Q.length + ' 题：计算机 ' + c.cs + ' / 高数 ' + c.math + ' / 英语 ' + c.en);
console.log('id 唯一 ' + ids.size + '，题干唯一 ' + qs.size + '，异常 ' + bad + ' 条');
process.exitCode = bad ? 1 : 0;
