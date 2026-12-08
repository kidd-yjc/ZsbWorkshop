/* 盘点英语数据：题型、条数、阅读篇数、句型与模板 */
const fs = require('fs');
const path = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\';

function load(file, globalName) {
  const src = fs.readFileSync(path + file, 'utf8');
  const sandbox = { window: {} };
  try {
    new Function('window', src)(sandbox.window);
  } catch (e) {
    return { err: e.message };
  }
  return sandbox.window[globalName];
}

const T = load('data-entype.js', 'EN_TYPE');
if (T && !T.err) {
  console.log('=== EN_TYPE 题型 ===');
  Object.keys(T).forEach(k => {
    const arr = T[k];
    console.log(k, Array.isArray(arr) ? arr.length : typeof arr);
  });
} else {
  console.log('EN_TYPE 读取失败', T);
}

for (const [f, g] of [['data-extra.js', 'EN_EX'], ['data-en.js', 'EN_WORDS'], ['data-read.js', 'EN_READ'], ['data-example.js', 'EN_EXAMPLE'], ['data-quiz.js', 'QUIZ']]) {
  const v = load(f, g);
  if (!v) { console.log(f, '-> 无 ' + g); continue; }
  if (v.err) { console.log(f, 'err', v.err); continue; }
  const keys = Object.keys(v);
  console.log('=== ' + f + ' / ' + g + ' keys=' + keys.length);
  keys.slice(0, 10).forEach(k => {
    const val = v[k];
    console.log('   ', k, Array.isArray(val) ? 'arr[' + val.length + ']' : typeof val);
  });
}