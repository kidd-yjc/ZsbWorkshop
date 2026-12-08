/* v3.13.1 日记改成全屏写作页后，v320-smoke 的复盘用例要跟着改：
   原来直接断言 .dg-form / 5 档心情，现在要先点「写日记」进写作页，心情是 4 档。 */
const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\_tools\\v320-smoke.js';
let t = fs.readFileSync(p, 'utf8');

const oldBlock = `ok('复盘表单在', !!env.q('.dg-form'));
ok('月历表头 7 列', env.document.querySelectorAll('.dg-cal .dow').length === 7);
ok('月历有格子', env.document.querySelectorAll('.dg-cal .cell').length >= 28);
ok('周视图在', !!env.q('.dg-week'));

/* 选两项学习 + 选心情 */
const chips = env.document.querySelectorAll('[data-dg="learn"]');
ok('学习项至少 6 个', chips.length >= 6, 'n=' + chips.length);
if (chips[0]) env.click(chips[0]);
if (chips[1]) env.click(chips[1]);
const mood = env.document.querySelectorAll('[data-dg="mood"]')[3];
ok('心情 5 档', env.document.querySelectorAll('[data-dg="mood"]').length === 5);
if (mood) env.click(mood);`;

const newBlock = `ok('月历表头 7 列', env.document.querySelectorAll('.dg-cal .dow').length === 7);
ok('月历有格子', env.document.querySelectorAll('.dg-cal .cell').length >= 28);
ok('周视图在', !!env.q('.dg-week'));
ok('复盘入口卡在', !!env.q('[data-dg="open"]'));
env.click(env.q('[data-dg="open"]'));
ok('全屏写作页打开', !!env.q('.dgw'));

/* 选两项学习 + 选心情 */
const chips = env.document.querySelectorAll('[data-dg="learn"]');
ok('学习项至少 6 个', chips.length >= 6, 'n=' + chips.length);
if (chips[0]) env.click(chips[0]);
if (chips[1]) env.click(chips[1]);
const mood = env.document.querySelectorAll('[data-dg="mood"]')[3];
ok('心情 4 档', env.document.querySelectorAll('[data-dg="mood"]').length === 4);
if (mood) env.click(mood);`;

if (!t.includes(oldBlock)) { console.log('!! 第一段未命中'); }
t = t.replace(oldBlock, newBlock);

const oldBack = `render(env, '#/pet');
render(env, '#/pet/diary');
ok('重进复盘页仍显示原文', /定积分换元总漏 dx/.test(env.serialize(env.view)));
/* 假 DOM 的 input.value 恒为空（只有 textarea 会从文本回退），所以看 value 属性 */
const back = env.document.getElementById('dg-stuck');
ok('重进输入框回填', !!back && back.getAttribute('value') === '定积分换元总漏 dx',
  back ? String(back.getAttribute('value')) : 'none');`;

const newBack = `render(env, '#/pet');
render(env, '#/pet/diary');
ok('重进能看到这一天的卡', !!env.q('[data-dg="open"]'));
env.click(env.q('[data-dg="open"]'));
const back = env.document.getElementById('dg-stuck');
ok('重进输入框回填', !!back && back.getAttribute('value') === '定积分换元总漏 dx',
  back ? String(back.getAttribute('value')) : 'none');`;

if (!t.includes(oldBack)) { console.log('!! 第二段未命中'); }
t = t.replace(oldBack, newBack);

const oldCrisis = `const sEl2 = env.document.getElementById('dg-stuck');
const nEl2 = env.document.getElementById('dg-next');`;
const newCrisis = `const sEl2 = env.document.getElementById('dg-stuck') || env.document.getElementById('dg-stuck');
const nEl2 = env.document.getElementById('dg-next');`;
t = t.replace(oldCrisis, newCrisis);

fs.writeFileSync(p, t, 'utf8');
console.log('已改写 v320-smoke 日记段');