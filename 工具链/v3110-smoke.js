/* v3.13.1：三科按考纲补齐的验收。
   只做数据层与挂载层的断言，界面已经用 CDP 截图核过。
   ① 计算机办公自动化从 6 考点补到 18、题 167
   ② 数学线代四章有例题、14 章都有题型卡（56 张）、题 128 且无旧章名
   ③ 英语语法 14、六类题型齐全、词 3500、题库 1353 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

console.log('\n===== v3.13.1 三科专题补齐 =====');

const PROJ = path.resolve(__dirname, '..');
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const ROOT = path.join(PROJ, SITE);
const read = (p) => fs.readFileSync(p, 'utf8');
const at = (p) => read(path.join(ROOT, p));

/* ---------- 0. 版本 ---------- */
const index = at('index.html');
ok('版本到 3.13.1', /app-version" content="3\.13\.1"/.test(index));
ok('资源号到 ?v=49', /\?v=49/.test(index) && !/\?v=40/.test(index));
ok('sw 到 zsb-v49', /const VERSION = 'zsb-v49'/.test(at('sw.js')));
ok('manifest 到 3.13.1', /"version": "3\.13\.1"/.test(at('manifest.json')));
ok('update.json 到 3.13.1', /"version": "3\.13\.1"/.test(at('update.json')));

/* ---------- 1. 挂载顺序 ---------- */
const order = [...index.matchAll(/src="js\/([\w-]+\.js)\?v=/g)].map((m) => m[1]);
const ix = (f) => order.indexOf(f);
ok('data-cs2 在 data-quiz2 之后', ix('data-cs2.js') > ix('data-quiz2.js'));
ok('data-math2 在 data-mathtype 之后', ix('data-math2.js') > ix('data-mathtype.js'));
ok('data-math3 在 data-extra 之后', ix('data-math3.js') > ix('data-extra.js'));
ok('data-en2 在 data-en 之后', ix('data-en2.js') > ix('data-en.js'));
ok('data-entype 已挂载', ix('data-entype.js') > 0);
ok('entype.js 在 app.js 之前', ix('entype.js') > 0 && ix('entype.js') < ix('app.js'));
ok('entype.css 已挂载', /href="css\/entype\.css\?v=49"/.test(index));

/* ---------- 2. 数据层（按 index 顺序真加载） ---------- */
const dataFiles = order.filter((f) => f.startsWith('data-'));
const ctx = { window: {}, console, localStorage: { getItem: () => null, setItem: () => {} } };
ctx.window.window = ctx.window; ctx.window.localStorage = ctx.localStorage;
vm.createContext(ctx);
let loadErr = '';
dataFiles.forEach((f) => {
  try { vm.runInContext(read(path.join(ROOT, 'js', f)), ctx, { filename: f }); }
  catch (e) { loadErr += f + ' ' + e.message + '; '; }
});
const W = ctx.window;
ok('数据文件全部可加载', loadErr === '');
if (loadErr) console.log('     ' + loadErr);

const CS = W.CS_DATA || [];
const office = CS.filter((c) => c.ch === '三、办公自动化');
ok('计算机考点 58 个', CS.length === 58);
ok('办公自动化 18 考点', office.length === 18);
ok('办公自动化含 Excel 透视表', office.some((c) => /透视/.test(c.title)));
ok('办公自动化含邮件合并', office.some((c) => /邮件合并/.test(c.title)));
ok('办公自动化含分节分栏', office.some((c) => /分节|分栏/.test(c.title)));

const Q = W.QUIZ_DATA || [];
const QALL = Q.concat(W.QUIZ2_DATA || []);
const csQ = QALL.filter((q) => q.sub === 'cs');
ok('计算机题 179 道', csQ.length === 179);
ok('办公自动化题 60 道', csQ.filter((q) => q.ch === '三、办公自动化').length === 60);

const MCH = ['一、函数、极限与连续', '二、一元函数微分学', '三、导数的应用', '四、不定积分', '五、定积分及其应用',
  '六、微分方程', '七、向量代数与空间解析几何', '八、多元函数微分学', '九、二重积分', '十、无穷级数',
  '十一、行列式', '十二、矩阵', '十三、向量组的线性相关性', '十四、线性方程组'];
const MK = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'm13', 'm14'];
const MX = W.MATH_EX || {};
ok('线代四章都有例题', ['m11', 'm12', 'm13', 'm14'].every((k) => (MX[k] || []).length >= 5));
ok('每章例题都是 5 道', MK.every((k) => (MX[k] || []).length === 5));
const TY = (W.MATH_TYPE && W.MATH_TYPE.types) || [];
ok('题型卡 56 张', TY.length === 56);
ok('14 章每章 4 个题型', MK.every((k) => TY.filter((t) => t.ch === k).length === 4));
ok('题型卡都带步骤与变式', TY.every((t) => (t.steps || []).length >= 2 && t.variant && t.ans));

const mQ = QALL.filter((q) => q.sub === 'math');
ok('数学题 143 道', mQ.length === 143);
ok('数学题全在 14 章名下', mQ.every((q) => MCH.includes(q.ch)));
ok('每章至少 5 题', MCH.every((c) => mQ.filter((q) => q.ch === c).length >= 5));

const EN = W.EN_DATA || {};
ok('词汇 3500', (EN.words || []).length === 3500);
ok('语法 14 专题', (EN.grammar || []).length === 14);
ok('语法含冠词与情态动词', (EN.grammar || []).some((g) => /冠词/.test(g.title))
  && (EN.grammar || []).some((g) => /情态/.test(g.title)));

const ET = W.EN_TYPE || {};
const cnt = (k) => (ET[k] || []).length;
const holes = (t) => Math.max(0, ...((t || '').match(/\{\{\d+\}\}/g) || []).map((x) => +x.replace(/\D/g, '')));
ok('完形填空 20 篇', cnt('cloze') === 20);
ok('选句填空 20 篇', cnt('seven') === 20);
ok('补全对话 20 组', cnt('dialog') === 20);
ok('短文改错 20 篇', cnt('proof') === 20);
ok('选词填空 20 篇', cnt('bank') === 20);
ok('写作 20 题', cnt('write') === 20);
ok('完形每篇 10 空且每空 4 选 1', (ET.cloze || []).every((c) => (c.blanks || []).length === 10 && c.blanks.every((b) => (b.opts || []).length === 4 && b.why)));
ok('选句填空每篇 5 空', (ET.seven || []).every((c) => holes(c.text) === 5 && (c.opts || []).length === 7));
ok('选词填空每篇 6 空、8 词备选', (ET.bank || []).every((c) => holes(c.text) === 6 && (c.bank || []).length === 8 && (c.ans || []).length === 6));
ok('改错每篇 8 处且都有解释', (ET.proof || []).every((c) => (c.lines || []).length === 8 && c.lines.every((l) => l.why)));
ok('对话每组 4 空', (ET.dialog || []).every((c) => (c.blanks || []).length === 4));
ok('写作都带范文和要求', (ET.write || []).every((w) => w.sample && (w.req || []).length >= 3));

ok('全站题库 1380 道', Q.length === 1380);
ok('英语题 1099 道', Q.filter((q) => q.sub === 'en').length === 1099);

/* ---------- 3. 代码层 ---------- */
const app = at('js/app.js');
ok('英语页 6 个 tab', /'type','题型/.test(app));
ok('EN 路由认 type', /'type'/.test(app) && /ZSB_ENTYPE\.paint/.test(app));
ok('英语 tab 可换行', /tabs tabs-wrap/.test(app) && /\.tabs\.tabs-wrap/.test(at('css/entype.css')));
ok('题型渲染器导出 paint', /ZSB_ENTYPE\s*=/.test(at('js/entype.js')));

/* ---------- 3b. 首页今日三题 ---------- */
const order2 = [...index.matchAll(/src="js\/([\w-]+\.js)\?v=/g)].map((m) => m[1]);
ok('daily.js 在 app.js 之后', order2.indexOf('daily.js') > order2.indexOf('app.js'));
ok('daily.css 已挂载', /href="css\/daily\.css\?v=49"/.test(index));
ok('首页有今日三题容器', /id="daily-host"/.test(app) && /ZSB_DAILY\.paint/.test(app));
ok('daily.js 三科各抽一道', /'cs', 'math', 'en'/.test(at('js/daily.js')));
ok('答错进错题本', /mistakes\.unshift/.test(at('js/daily.js')));
ok('答完记统计', /recordStat/.test(at('js/daily.js')));

/* ---------- 4. 题库字段 ---------- */
const ids = Object.create(null);
const bad = [];
Q.forEach((q) => {
  if (ids[q.id]) bad.push('dup ' + q.id); ids[q.id] = 1;
  if (!q.opts || q.opts.length !== 4) bad.push('opts ' + q.id);
  if (typeof q.ans !== 'number' || q.ans < 0 || q.ans > 3) bad.push('ans ' + q.id);
  if (!q.q || !q.exp) bad.push('field ' + q.id);
});
ok('题库字段全合法（id 唯一 / 4 选项 / 答案 / 解析）', bad.length === 0);
if (bad.length) console.log('     ' + bad.slice(0, 8).join(', '));

console.log('\n  ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
