const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '升本工坊-v3.5.0');
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const list = [...index.matchAll(/src="js\/([\w-]+\.js)\?v=/g)].map(m => m[1]).filter(f => f.startsWith('data-'));
const ctx = { window: {}, console, localStorage: { getItem: () => null, setItem: () => {} } };
ctx.window.window = ctx.window; ctx.window.localStorage = ctx.localStorage; vm.createContext(ctx);
list.forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f }); } catch (e) { console.log('!! ' + f + ' ' + e.message); } });
const W = ctx.window;

console.log('window 上的数据键：');
Object.keys(W).filter(k => /^[A-Z_]+$/.test(k) || /DATA|TYPE|EX|BANK|PRO/.test(k)).forEach(k => {
  const v = W[k];
  const t = Array.isArray(v) ? 'array ' + v.length : typeof v === 'object' ? 'obj{' + Object.keys(v).slice(0, 8).join(',') + '}' : typeof v;
  console.log('  ' + k + ' = ' + t);
});

const RD = W.READ_DATA || W.READS || null;
console.log('\nREAD 原始：', RD ? (Array.isArray(RD) ? 'array ' + RD.length : 'obj ' + JSON.stringify(Object.keys(RD))) : 'null');

const PRO = W.PRO_DATA || W.PROBLEMS || null;
if (PRO) console.log('PRO 结构：', JSON.stringify(Object.keys(PRO)).slice(0, 300));
if (PRO && Array.isArray(PRO)) console.log('PRO 条数 ' + PRO.length);
if (PRO && !Array.isArray(PRO)) Object.keys(PRO).forEach(k => console.log('  ' + k + ' -> ' + (Array.isArray(PRO[k]) ? PRO[k].length + ' 条' : typeof PRO[k])));

const EX = W.EXAM_DATA || W.EXAM || null;
if (EX) console.log('EXAM 结构：', Array.isArray(EX) ? 'array ' + EX.length : JSON.stringify(Object.keys(EX)).slice(0, 300));

const Q = (W.QUIZ_DATA || []).concat(W.QUIZ2_DATA || []);
const schools = {};
Q.forEach(q => {
  const k = q.type || 'single';
  schools[k] = (schools[k] || 0) + 1;
});
console.log('\n题型分布（QUIZ+QUIZ2）：', JSON.stringify(schools));
