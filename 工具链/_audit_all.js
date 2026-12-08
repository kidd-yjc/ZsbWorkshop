const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '升本工坊-v3.5.0');
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const list = [...index.matchAll(/src="js\/([\w-]+\.js)\?v=/g)].map(m => m[1]).filter(f => f.startsWith('data-'));
const ctx = { window: {}, console, localStorage: { getItem: () => null, setItem: () => {} } };
ctx.window.window = ctx.window; ctx.window.localStorage = ctx.localStorage; vm.createContext(ctx);
list.forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f }); } catch (e) { console.log('!! ' + f + ' ' + e.message); } });
const W = ctx.window;
const Q = (W.QUIZ_DATA || []).concat(W.QUIZ2_DATA || []);

console.log('题库总 ' + Q.length + '（QUIZ ' + (W.QUIZ_DATA || []).length + ' + 主观/其他 ' + (W.QUIZ2_DATA || []).length + '）');

console.log('\n== 计算机 ==');
const CS = W.CS_DATA || [];
const csQ = Q.filter(q => q.sub === 'cs');
const csMods = ['一、计算机基础知识', '二、计算机软硬件基础', '三、办公自动化', '四、网络与信息安全', '五、算法与程序设计', '六、数据库技术', '七、计算机新技术'];
csMods.forEach(m => {
  const kp = CS.filter(c => c.ch === m).length;
  const n = csQ.filter(q => q.ch === m).length;
  console.log(`  ${m}  考点 ${kp}  题 ${n}`);
});
console.log('  合计 考点 ' + CS.length + ' / 题 ' + csQ.length);
console.log('  办公自动化考点：' + CS.filter(c => c.ch === '三、办公自动化').map(c => c.title).join('、'));

console.log('\n== 数学 ==');
const MCH = ['一、函数、极限与连续', '二、一元函数微分学', '三、导数的应用', '四、不定积分', '五、定积分及其应用', '六、微分方程', '七、向量代数与空间解析几何', '八、多元函数微分学', '九、二重积分', '十、无穷级数', '十一、行列式', '十二、矩阵', '十三、向量组的线性相关性', '十四、线性方程组'];
const MK = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'm13', 'm14'];
const mQ = Q.filter(q => q.sub === 'math');
const TY = (W.MATH_TYPE && W.MATH_TYPE.types) || [];
const MX = W.MATH_EX || {};
MCH.forEach((name, i) => {
  const n = mQ.filter(q => q.ch === name).length;
  const t = TY.filter(t => t.ch === MK[i]).length;
  const ex = (MX[MK[i]] || []).length;
  console.log(`  ${name}  题 ${n}  题型卡 ${t}  例题 ${ex}`);
});
const oldCh = [...new Set(mQ.filter(q => !MCH.includes(q.ch)).map(q => q.ch))];
console.log('  合计 题 ' + mQ.length + ' / 题型卡 ' + TY.length + ' / 公式卡 ' + (W.MATH_DATA.formulas || []).length);
console.log('  章名不在考纲内的：' + (oldCh.length ? oldCh.join('、') : '无'));

console.log('\n== 英语 ==');
const EN = W.EN_DATA || {};
const enQ = Q.filter(q => q.sub === 'en');
const byCh = {};
enQ.forEach(q => byCh[q.ch] = (byCh[q.ch] || 0) + 1);
console.log('  题 ' + enQ.length + '：' + Object.keys(byCh).map(k => k + ' ' + byCh[k]).join('｜'));
console.log('  词汇 ' + (EN.words || []).length + ' / 语法 ' + (EN.grammar || []).length + ' / 句型 ' + (EN.patterns || []).length + ' / 作文模板 ' + (EN.templates || []).length);
console.log('  阅读篇目 ' + (W.READ_DATA || []).length);
const RD = W.READ_DATA || [];
const hasQ = RD.filter(r => (r.qs || []).length || (r.q || []).length);
console.log('  阅读带题的 ' + hasQ.length + ' / ' + RD.length);
const ET = W.EN_TYPE || {};
console.log('  题型专练：完形 ' + (ET.cloze || []).length + ' 篇 / 选句 ' + (ET.seven || []).length + ' / 对话 ' + (ET.dialog || []).length + ' / 改错 ' + (ET.proof || []).length + ' / 选词 ' + (ET.bank || []).length + ' / 写作 ' + (ET.write || []).length);
(EN.grammar || []).forEach(g => console.log('    语法·' + g.title + ' 要点 ' + (g.points || []).length + (g.ex ? ' 例 ' + g.ex.length : '')));

console.log('\n== 主观题 / 套卷 ==');
const PRO = W.PRO_DATA || W.PROBLEMS || {};
console.log('  data-pro 键：' + Object.keys(PRO).join(','));
const EXAM = W.EXAM_DATA || W.EXAM || {};
console.log('  data-exam 键：' + Object.keys(EXAM).join(','));
console.log('  data-example 键：' + Object.keys(W.EXAMPLE_DATA || {}).join(','));
