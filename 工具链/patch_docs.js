/* 把文档里「覆盖多少词」这类数字改成真实值。可重复跑（幂等）。
   用法：node _tools/sync_doc_counts.js --write && node _tools/patch_docs.js
   只改「覆盖率」表述，不动「词库本身 1822 词」这种真话。 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, '升本工坊-v3.0.0');
const c = JSON.parse(fs.readFileSync(path.join(__dirname, '_doc_counts.json'), 'utf8'));
const total = 1822;
const pct = (c.nW / total * 100).toFixed(0);
const rest = total - c.nW;
/* 全部补齐时「剩 0 词先给中文与搭配」读起来别扭，换一句话 */
const coverTail = rest > 0
  ? `覆盖 ${pct}%，剩 ${rest} 词先给中文与搭配`
  : `全量覆盖，1822 个词都能点开读例句、点开练题`;

const edits = [
  {
    file: 'README.md',
    from: /英语词库 1822 词，其中 [\d,]+ ?(?:个高频)?词配了 4 条例句 \+ 4 道小测（[^）]*）、/,
    to: `英语词库 1822 词，其中 ${c.nW} 词配了 4 条例句 + 4 道小测（词卡展开即读、点开即练；${coverTail}）、`,
  },
  {
    file: 'docs/功能清单.md',
    from: /\| 英语单词例句 \| 每词 4 条（[^）]*） \|/,
    to: `| 英语单词例句 | 每词 4 条（覆盖 ${c.nW} 词，共 ${c.nS} 条） |`,
  },
  {
    file: 'docs/功能清单.md',
    from: /\| 英语单词小测 \| 每词 4 道（[^）]*） \|/,
    to: `| 英语单词小测 | 每词 4 道（共 ${c.nQ} 道） |`,
  },
  {
    file: 'docs/更新日志.md',
    from: /英语 [\d,]+ 个高频词从「一个词 \+ 一条中文」变成「4 条例句 \+ 4 道小测」/,
    to: `英语 ${c.nW} 个高频词从「一个词 + 一条中文」变成「4 条例句 + 4 道小测」`,
  },
];

let n = 0;
for (const e of edits) {
  const p = path.join(SITE, e.file);
  let t = fs.readFileSync(p, 'utf8');
  if (!e.from.test(t)) { console.log('跳过（没匹配到）：' + e.file); continue; }
  t = t.replace(e.from, e.to);
  fs.writeFileSync(p, t, 'utf8');
  n++;
  console.log('改好 ' + e.file);
}
console.log('共改 ' + n + ' 处；当前覆盖 ' + c.nW + '/' + total + '（' + pct + '%），例句 ' + c.nS + ' 条、小测 ' + c.nQ + ' 道');
