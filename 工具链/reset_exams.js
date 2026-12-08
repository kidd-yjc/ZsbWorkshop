/* 把 data-exam.js 回退到只有 p1–p3 的状态（删掉 p4 及其后所有内容），
   便于重新跑 add_exams.js。用法： node _tools/reset_exams.js */
const fs = require('fs');
const path = require('path');

const BASE = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
const FILE = path.resolve(BASE, SITE, 'js', 'data-exam.js');

let s = fs.readFileSync(FILE, 'utf8');
const pos = s.indexOf("id:'p4'");
if (pos < 0) {
  console.log('没有 p4，已是干净状态（' + s.length + ' 字节）');
  process.exit(0);
}
const brace = s.lastIndexOf('{', pos);
let head = s.slice(0, brace).replace(/[\s,]+$/, '');
head += '\n];\n';
fs.writeFileSync(FILE, head);
console.log('已回退到 p1–p3，' + head.length + ' 字节');
