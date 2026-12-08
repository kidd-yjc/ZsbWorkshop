/* 把 index.html 里引用、但 sw.js SHELL 清单没收录的 js/css/assets 补进预缓存。
   只在文件真实存在时才加，避免 addAll 因一个错路径整次安装失败。 */
const fs = require('fs');
const path = require('path');

const SITE = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0';
const idx = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');

const refs = new Set();
for (const m of idx.matchAll(/(?:src|href)="((?:js|css|assets)\/[^"?]+)(?:\?[^"]*)?"/g)) refs.add(m[1]);

let sw = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8');
const listed = new Set();
for (const m of sw.matchAll(/\.\/((?:js|css|assets)\/[^'"]+)/g)) listed.add(m[1]);

const missing = [...refs].filter(f => !listed.has(f) && fs.existsSync(path.join(SITE, f))).sort();
console.log('index 引用', refs.size, '个；sw 已列', listed.size, '个；待补', missing.length);
missing.forEach(f => console.log('  +', f));

if (!missing.length) process.exit(0);

const ins = missing.map(f => "  './" + f + "',").join('\n') + '\n';
const anchor = "  './manifest.json',";
if (!sw.includes(anchor)) { console.log('找不到插入锚点'); process.exit(1); }
sw = sw.replace(anchor, ins + anchor);
fs.writeFileSync(path.join(SITE, 'sw.js'), sw, 'utf8');
console.log('已写入 sw.js');