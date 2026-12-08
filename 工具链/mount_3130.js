/* 把 v3.13.1 新增的数据脚本挂进 index.html（挂在各自基座之后，防止顺序敏感问题） */
const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\index.html';
let t = fs.readFileSync(p, 'utf8');

function after(anchor, files) {
  if (t.includes(files[0])) { console.log('已存在，跳过:', files[0]); return; }
  const line = '<script src="' + anchor + '"></script>';
  const idx = t.indexOf(line);
  if (idx < 0) { console.log('找不到锚点:', anchor); return; }
  const ins = files.map(f => '\n<script src="js/' + f + '?v=49"></script>').join('');
  t = t.slice(0, idx + line.length) + ins + t.slice(idx + line.length);
  console.log('已挂在', anchor, '之后:', files.join(', '));
}

after('js/data-read.js?v=49', ['data-read2.js', 'data-read3.js']);
after('js/data-en2.js?v=49', ['data-en3.js', 'data-en4.js', 'data-en5.js']);
after('js/data-entype.js?v=49', [
  'data-entype2.js', 'data-entype3.js', 'data-entype4.js', 'data-entype5.js',
  'data-entype6.js', 'data-entype7.js', 'data-entype8.js', 'data-entype9.js',
  'data-entype10.js', 'data-entype11.js', 'data-entype12.js', 'data-entype13.js'
]);

fs.writeFileSync(p, t, 'utf8');
console.log('脚本总数', (t.match(/<script src="js\//g) || []).length);