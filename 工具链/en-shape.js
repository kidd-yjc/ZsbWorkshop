const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\';
const src = fs.readFileSync(p + 'data-entype.js', 'utf8');
const w = {};
new Function('window', src)(w);
const T = w.EN_TYPE;
['seven', 'dialog', 'proof', 'bank', 'write'].forEach(k => {
  const a = T[k];
  console.log('\n===== ' + k + ' (共' + a.length + ') 第一条 =====');
  console.log(JSON.stringify(a[0], null, 1).slice(0, 1200));
});