const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\';
function load(f, g) { const w = {}; new Function('window', fs.readFileSync(p + f, 'utf8'))(w); return w[g]; }
const R = load('data-read.js', 'READ_DATA');
const rd = R.passages.filter(x => x.kind === 'reading');
const o = rd[0];
console.log('reading 字段', Object.keys(o));
console.log('题数', o.qs ? o.qs.length : 'n/a');
console.log(JSON.stringify(o.qs ? o.qs[0] : null, null, 1));
console.log('\n--- 各 passage kind 统计 ---');
const k = {};
R.passages.forEach(x => { k[x.kind] = (k[x.kind] || 0) + 1; });
console.log(k);
console.log('\n--- cloze/sevenfive 第一条字段 ---');
const c = R.passages.find(x => x.kind === 'cloze');
const s = R.passages.find(x => x.kind === 'sevenfive');
console.log('cloze', Object.keys(c || {}), (c && c.qs && c.qs.length));
console.log('sevenfive', Object.keys(s || {}), (s && s.qs && s.qs.length), JSON.stringify((s && s.qs[0]) || {}).slice(0, 300));