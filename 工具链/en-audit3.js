/* v3.13.1 英语数据体检：条数 + 结构 + 空号对应 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0';
const ctx = {};
ctx.window = ctx;
vm.createContext(ctx);

const files = ['data-en.js', 'data-read.js', 'data-read2.js', 'data-read3.js', 'data-en2.js', 'data-en3.js', 'data-en4.js', 'data-en5.js',
  'data-entype.js', 'data-entype2.js', 'data-entype3.js', 'data-entype4.js', 'data-entype5.js',
  'data-entype6.js', 'data-entype7.js', 'data-entype8.js', 'data-entype9.js', 'data-entype10.js',
  'data-entype11.js', 'data-entype12.js', 'data-entype13.js'];

for (const f of files) {
  try { vm.runInContext(fs.readFileSync(path.join(SITE, 'js', f), 'utf8'), ctx); }
  catch (e) { console.log('!! 加载失败', f, e.message); }
}

const err = [];
const EN_TYPE = ctx.EN_TYPE || {};
const EN_DATA = ctx.EN_DATA || {};
const RD = ctx.READ_DATA || {};

function need(cond, msg) { if (!cond) err.push(msg); }

/* READ_DATA */
const P = RD.passages || [];
const byKind = {};
P.forEach(p => { byKind[p.kind] = (byKind[p.kind] || 0) + 1; });
console.log('READ_DATA.passages 共', P.length, JSON.stringify(byKind));
const ids = new Set();
P.forEach(p => {
  need(!ids.has(p.id), 'READ id 重复: ' + p.id); ids.add(p.id);
  need(p.title && p.text, 'READ 缺标题或正文: ' + p.id);
  if (p.kind === 'reading') {
    need(p.qs && p.qs.length === 5, 'READ 题目不是 5 题: ' + p.id + ' = ' + (p.qs ? p.qs.length : 0));
    (p.qs || []).forEach((q, i) => {
      need(q.opts && q.opts.length === 4, 'READ 选项不是4个: ' + p.id + ' Q' + (i + 1));
      need(typeof q.ans === 'number' && q.ans >= 0 && q.ans < 4, 'READ ans 越界: ' + p.id + ' Q' + (i + 1));
      need(q.why && q.why.length > 4, 'READ 缺解析: ' + p.id + ' Q' + (i + 1));
    });
  }
});

/* EN_DATA */
console.log('EN_DATA.words', (EN_DATA.words || []).length,
  '| grammar', (EN_DATA.grammar || []).length,
  '| patterns', (EN_DATA.patterns || []).length,
  '| templates', (EN_DATA.templates || []).length);
(EN_DATA.patterns || []).forEach(p => need(p.id && p.cn && p.en, 'PATTERN 字段不全: ' + p.id));
(EN_DATA.templates || []).forEach(p => need(p.id && p.title && p.body && p.note, 'TEMPLATE 字段不全: ' + p.id));
const pid = new Set(); (EN_DATA.patterns || []).forEach(p => { need(!pid.has(p.id), 'PATTERN id 重复 ' + p.id); pid.add(p.id); });
const tid = new Set(); (EN_DATA.templates || []).forEach(p => { need(!tid.has(p.id), 'TEMPLATE id 重复 ' + p.id); tid.add(p.id); });

/* EN_TYPE */
['cloze', 'seven', 'dialog', 'proof', 'bank', 'write'].forEach(k => {
  const arr = EN_TYPE[k] || [];
  console.log('EN_TYPE.' + k, arr.length);
  const seen = new Set();
  arr.forEach(it => {
    need(!seen.has(it.id), k + ' id 重复 ' + it.id); seen.add(it.id);
    if (k === 'cloze') {
      need(it.blanks && it.blanks.length === 10, k + ' 空数不是10 ' + it.id);
      (it.blanks || []).forEach(b => {
        need(b.opts && b.opts.length === 4, k + ' 选项不是4个 ' + it.id + ' #' + b.n);
        need(typeof b.ans === 'number' && b.ans >= 0 && b.ans < 4, k + ' ans 越界 ' + it.id + ' #' + b.n);
        need(it.text.includes('{{' + b.n + '}}'), k + ' 正文缺空号 ' + it.id + ' #' + b.n);
      });
    }
    if (k === 'seven') {
      need(it.opts && it.opts.length === 7, k + ' 选项不是7句 ' + it.id);
      need(it.ans && it.ans.length === 5, k + ' 答案不是5个 ' + it.id);
      for (let i = 1; i <= 5; i++) need(it.text.includes('{{' + i + '}}'), k + ' 正文缺空号 ' + it.id + ' #' + i);
    }
    if (k === 'dialog') {
      need(it.lines && it.lines.length >= 6, k + ' 行数过少 ' + it.id);
      (it.blanks || []).forEach(b => {
        need(b.opts && b.opts.length === 4, k + ' 选项不是4个 ' + it.id + ' #' + b.n);
        need(typeof b.ans === 'number' && b.ans >= 0 && b.ans < 4, k + ' ans 越界 ' + it.id + ' #' + b.n);
        const joined = (it.lines || []).map(l => l.text).join(' ');
        need(joined.includes('{{' + b.n + '}}'), k + ' 对话缺空号 ' + it.id + ' #' + b.n);
      });
    }
    if (k === 'proof') {
      need(it.lines && it.lines.length >= 6, k + ' 行数过少 ' + it.id);
      (it.lines || []).forEach((l, i) => {
        need(l.bad && l.good, k + ' 缺原句或改句 ' + it.id + ' 行' + (i + 1));
        need(l.bad !== l.good, k + ' 原句与改句相同 ' + it.id + ' 行' + (i + 1));
        need(l.why && l.why.length > 3, k + ' 缺解析 ' + it.id + ' 行' + (i + 1));
      });
    }
    if (k === 'bank') {
      need(it.bank && it.bank.length === 8, k + ' 词库不是8词 ' + it.id);
      need(it.ans && it.ans.length === 6, k + ' 答案不是6个 ' + it.id);
      (it.ans || []).forEach(w => need(it.bank.includes(w), k + ' 答案不在词库 ' + it.id + ' -> ' + w));
      for (let i = 1; i <= 6; i++) need(it.text.includes('{{' + i + '}}'), k + ' 正文缺空号 ' + it.id + ' #' + i);
    }
    if (k === 'write') {
      need(it.title && it.cn && it.req && it.sample && it.points, k + ' 字段不全 ' + it.id);
      need(it.req.length >= 3, k + ' 要求少于3条 ' + it.id);
    }
  });
});

console.log('\n---- 问题清单 ----');
if (!err.length) console.log('全部通过 ✔');
else err.forEach(e => console.log('· ' + e));
console.log('问题数', err.length);