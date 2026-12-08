/* 把 _gen/out 下分批写好的内容合并成站点用的 js/data-extra.js
   用法：node _tools/build_extra.js
   输入（有哪个读哪个，没有就跳过）：
     _gen/out/gold.json      { w01:{sents,qs}, ... }        单词例句/小测
     _gen/out/g0*.json       同上，分批
     _gen/out/words_*.json   同上
     _gen/out/grammar_ex.json{ g1:{examples,qs}, ... }       语法例句/练习
     _gen/out/math_ex.json   { m1:[{title,problem,steps,answer,tip}] }
     _gen/out/cs_ex.json     { "一、计算机基础知识":[{title,case,steps,takeaway}] }
   输出：升本工坊-v3.0.0/js/data-extra.js
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_gen', 'out');
const DEST = path.join(ROOT, '升本工坊-v3.0.0', 'js', 'data-extra.js');

function readJSON(f) {
  try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); }
  catch (e) { console.warn('跳过 ' + f + '：' + e.message); return null; }
}

const files = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter(f => f.endsWith('.json')) : [];

const words = {};
const grammar = {};
let math = null;
let cs = null;

const wordFiles = files.filter(f => /^(gold|g\d+|words_[a-z0-9]+)\.json$/.test(f)).sort();
wordFiles.forEach(f => {
  const d = readJSON(f); if (!d) return;
  Object.keys(d).forEach(id => {
    const v = d[id];
    if (!v || !Array.isArray(v.sents) || !Array.isArray(v.qs)) return;
    if (words[id]) return;                       // 先写的优先，后来的不覆盖
    if (!v.sents.length || !v.qs.length) return;
    words[id] = { sents: v.sents, qs: v.qs };
  });
});

const g = readJSON('grammar_ex.json');
if (g) Object.keys(g).forEach(k => {
  const v = g[k];
  if (v && Array.isArray(v.examples) && Array.isArray(v.qs)) grammar[k] = { examples: v.examples, qs: v.qs };
});

math = readJSON('math_ex.json');
cs = readJSON('cs_ex.json');

const nS = Object.values(words).reduce((s, v) => s + v.sents.length, 0);
const nQ = Object.values(words).reduce((s, v) => s + v.qs.length, 0);

const banner =
`/* 自动生成，不要手改。源文件在 _gen/out/，改完跑 node _tools/build_extra.js 重新生成。
   当前规模：单词 ${Object.keys(words).length} 个（例句 ${nS} 条 / 小测 ${nQ} 道）、
   语法 ${Object.keys(grammar).length} 个专题、数学 ${math ? Object.keys(math).length : 0} 章例题、计算机 ${cs ? Object.keys(cs).length : 0} 章实例。 */
`;

const body =
banner +
'window.EN_EX = ' + JSON.stringify({ words: words, grammar: grammar }, null, 0) + ';\n' +
'window.MATH_EX = ' + JSON.stringify(math || {}, null, 0) + ';\n' +
'window.CS_EX = ' + JSON.stringify(cs || {}, null, 0) + ';\n';

fs.writeFileSync(DEST, body, 'utf8');
console.log('写出 ' + path.relative(ROOT, DEST));
console.log('单词 ' + Object.keys(words).length + ' 个 / 例句 ' + nS + ' 条 / 小测 ' + nQ + ' 道');
console.log('语法 ' + Object.keys(grammar).length + ' 个专题；数学 ' + (math ? Object.keys(math).length : 0) + ' 章；计算机 ' + (cs ? Object.keys(cs).length : 0) + ' 章');
console.log('文件大小 ' + (body.length / 1024).toFixed(1) + ' KB');
