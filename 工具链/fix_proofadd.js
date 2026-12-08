/* 修正版：把 pf\d+ 的 id 作为捕获组传进回调 */
const fs = require('fs');
const path = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\_tools\\proof_add2.js';
let src = fs.readFileSync(path, 'utf8');
src = src.replace(
  "t = t.replace(/(\\{ id: \"(pf\\d+)\",[\\s\\S]*?lines: \\[)([\\s\\S]*?)(\\n      \\] \\})/g, (m, head, body, tail, id) => {",
  "t = t.replace(/(\\{ id: \"(pf\\d+)\",[\\s\\S]*?lines: \\[)([\\s\\S]*?)(\\n      \\] \\})/g, (m, head, id, body, tail) => {"
);
fs.writeFileSync(path, src, 'utf8');
console.log('已修正回调参数顺序');