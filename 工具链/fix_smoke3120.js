const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\_tools\\v3120-smoke.js';
let t = fs.readFileSync(p, 'utf8');
t = t.replace(/ok\('pet\.js 挂了 chat \/ q3 \/ diary \/ noise 四块',[\s\S]{0,30}\['chatHTML', 'quizCardHTML', 'diaryHTML', 'noiseHTML'\]/,
  "ok('pet.js 挂了 chat / q3 / diary / squeak 四块',\n  ['chatHTML', 'quizCardHTML', 'diaryHTML', 'squeak']");
fs.writeFileSync(p, t, 'utf8');
const lines = t.split('\n').slice(80, 100);
lines.forEach((l, i) => console.log((81 + i) + ': ' + l));