const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '升本工坊-v3.5.0');
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const list = [...index.matchAll(/src="js\/([\w-]+\.js)\?v=/g)].map(m => m[1]).filter(f => f.startsWith('data-'));
console.log('load', list.join(','));
const ctx = { window: {}, console, localStorage: { getItem: () => null, setItem: () => {} } };
ctx.window.window = ctx.window; ctx.window.localStorage = ctx.localStorage; vm.createContext(ctx);
list.forEach(f => {
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f }); }
  catch (e) { console.log('!! ' + f + ': ' + e.message); }
});
const W = ctx.window;
console.log('MATH_TYPE', (W.MATH_TYPE && W.MATH_TYPE.types || []).length);
const by = {}; (W.MATH_TYPE && W.MATH_TYPE.types || []).forEach(t => by[t.ch] = (by[t.ch] || 0) + 1);
console.log('by ch', JSON.stringify(by));
console.log('grammar[0]', JSON.stringify((W.EN_DATA.grammar || [])[0]).slice(0, 240));
console.log('grammar names', (W.EN_DATA.grammar || []).map(g => g.name || g.t || g.title).join('|'));
console.log('seven[0]', JSON.stringify((W.EN_TYPE.seven || [])[0]).slice(0, 420));
console.log('cloze[0]', JSON.stringify((W.EN_TYPE.cloze || [])[0]).slice(0, 300));
console.log('proof[0]', JSON.stringify((W.EN_TYPE.proof || [])[0]).slice(0, 300));
console.log('bank[0]', JSON.stringify((W.EN_TYPE.bank || [])[0]).slice(0, 300));
console.log('write[0]', JSON.stringify((W.EN_TYPE.write || [])[0]).slice(0, 300));
console.log('Q', (W.QUIZ_DATA || []).length, 'Q2', (W.QUIZ2_DATA || []).length);
console.log('bad sample', JSON.stringify((W.QUIZ_DATA || []).filter(q => typeof q.ans !== 'number').slice(0, 3)).slice(0, 400));
