/* v3.13.1 六类题型统一扩到 20 套，把 v3110-smoke 里写死的旧条数改掉 */
const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\_tools\\v3110-smoke.js';
let t = fs.readFileSync(p, 'utf8');
const map = [
  ["ok('完形填空 4 篇', cnt('cloze') === 4);", "ok('完形填空 20 篇', cnt('cloze') === 20);"],
  ["ok('选句填空 3 篇', cnt('seven') === 3);", "ok('选句填空 20 篇', cnt('seven') === 20);"],
  ["ok('补全对话 5 组', cnt('dialog') === 5);", "ok('补全对话 20 组', cnt('dialog') === 20);"],
  ["ok('短文改错 6 篇', cnt('proof') === 6);", "ok('短文改错 20 篇', cnt('proof') === 20);"],
  ["ok('选词填空 6 篇', cnt('bank') === 6);", "ok('选词填空 20 篇', cnt('bank') === 20);"],
  ["ok('写作 6 题', cnt('write') === 6);", "ok('写作 20 题', cnt('write') === 20);"]
];
let n = 0;
for (const [a, b] of map) { if (t.includes(a)) { t = t.replace(a, b); n++; } else console.log('未命中:', a); }
fs.writeFileSync(p, t, 'utf8');
console.log('改动', n, '条');