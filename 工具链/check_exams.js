/* 校验套卷数据：题量、答案下标、重复题干、每题字段完整性。
   用法： node _tools/check_exams.js */
const fs = require('fs');
const path = require('path');

const BASE = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
const sandbox = {};
new Function('window', fs.readFileSync(path.join(BASE, SITE, 'js', 'data-exam.js'), 'utf8'))(sandbox);

const E = sandbox.EXAM_DATA || [];
let bad = 0;
let total = 0;
const seen = new Map();

E.forEach((p) => {
  const problems = [];
  if (!p.id || !p.sub || !p.title) problems.push('缺 id/sub/title');
  if (!Array.isArray(p.qs) || !p.qs.length) problems.push('没有题目');
  if (!Number.isFinite(p.total) || p.total <= 0) problems.push('满分不合法');
  (p.qs || []).forEach((q, i) => {
    total++;
    if (!q.q) problems.push('第' + (i + 1) + '题缺题干');
    if (!Array.isArray(q.opts) || q.opts.length < 2) problems.push('第' + (i + 1) + '题选项不足');
    if (!(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < (q.opts || []).length))
      problems.push('第' + (i + 1) + '题答案下标越界：' + q.ans);
    if (!q.exp) problems.push('第' + (i + 1) + '题缺解析');
    if (q.tf === true && (q.opts || []).length !== 2) problems.push('第' + (i + 1) + '题标了 tf 但不是两个选项');
    if (q.tf === undefined && (q.opts || []).length === 2) problems.push('第' + (i + 1) + '题像判断题却没标 tf');
    if (seen.has(q.q)) problems.push('题干与 ' + seen.get(q.q) + ' 重复');
    else seen.set(q.q, p.id + '#' + (i + 1));
  });
  const counts = {};
  (p.qs || []).forEach((q) => { counts[q.ch] = (counts[q.ch] || 0) + 1; });
  console.log(
    (problems.length ? '✗ ' : '✓ ') + p.id + ' ' + p.sub + '  ' + (p.qs || []).length + ' 题/' + p.total + ' 分  ' +
    Object.keys(counts).length + ' 个章节'
  );
  if (problems.length) { bad++; problems.forEach((x) => console.log('    - ' + x)); }
});

console.log('\n共 ' + E.length + ' 套 ' + total + ' 题；有问题的卷：' + bad + ' 套');
process.exitCode = bad ? 1 : 0;
