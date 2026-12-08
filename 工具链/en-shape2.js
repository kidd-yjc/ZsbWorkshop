const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\';
function load(f, g) { const w = {}; new Function('window', fs.readFileSync(p + f, 'utf8'))(w); return w[g]; }
const E = load('data-en.js', 'EN_DATA');
console.log('patterns[0]', JSON.stringify(E.patterns[0]));
console.log('templates[0]', JSON.stringify(E.templates[0]).slice(0, 600));
console.log('grammar[0]', JSON.stringify(E.grammar[0]).slice(0, 300));
const R = load('data-read.js', 'READ_DATA');
const rd = R.passages.filter(x => x.kind === 'reading');
console.log('\nreading 篇数', rd.length);
console.log(JSON.stringify(rd[0], null, 1).slice(0, 1400));