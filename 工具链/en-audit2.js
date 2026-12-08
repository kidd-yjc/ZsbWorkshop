const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\';

function load(file, g) {
  const w = {};
  try { new Function('window', fs.readFileSync(p + file, 'utf8'))(w); } catch (e) { return { err: e.message }; }
  return w[g];
}

const R = load('data-read.js', 'READ_DATA');
console.log('READ_DATA keys', Object.keys(R));
Object.keys(R).forEach(k => {
  const v = R[k];
  if (Array.isArray(v)) console.log('  ', k, v.length, JSON.stringify(v[0] || {}).slice(0, 300));
  else console.log('  ', k, typeof v);
});

const E = load('data-en.js', 'EN_DATA');
console.log('\nEN_DATA keys', Object.keys(E).slice(0, 12));
Object.keys(E).slice(0, 12).forEach(k => {
  const v = E[k];
  console.log('  ', k, Array.isArray(v) ? 'arr[' + v.length + ']' : typeof v);
});

const EX = load('data-example.js', 'EXAMPLE_DATA');
console.log('\nEXAMPLE_DATA len', Array.isArray(EX) ? EX.length : typeof EX);
console.log(JSON.stringify(EX && EX[0]).slice(0, 400));