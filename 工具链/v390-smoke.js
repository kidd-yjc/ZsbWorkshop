/* v3.9.0：小岸的励志语录池 + 软去重。
   语录是死数据，可以直接数；软去重是活的，得真抽几十次才知道
   是不是变成了按目录念。 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

console.log('\n===== v3.9.0 励志语录 / 软去重 =====');

const PROJ = path.resolve(__dirname, '..');
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const ROOT = path.join(PROJ, SITE);
const at = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const index = at('index.html');
const sw = at('sw.js');
const action = at('js/action.js');
const pet = at('js/pet.js');

/* action.js 只认 window / localStorage / document，其余交给 vm 自己的内置对象 */
function sandbox() {
  const store = {};
  const ctx = {
    window: {},
    document: { getElementById: function () { return null; } },
    localStorage: {
      getItem: function (k) { return (k in store) ? store[k] : null; },
      setItem: function (k, v) { store[k] = String(v); },
      removeItem: function (k) { delete store[k]; }
    }
  };
  ctx.window.ZSB = { toast: function () {} };
  ctx.window.PET_DATA = { persona: {}, lines: {}, defaultName: '小岸' };
  ctx.window.ZSB_PET = {
    get: function () { return { name: '小岸', acts: {}, coin: 999, exp: 0, heartBonus: 0, days: {} }; },
    save: function () {}
  };
  vm.createContext(ctx);
  vm.runInContext(at('js/data-quote.js'), ctx, { filename: 'data-quote.js' });
  vm.runInContext(at('js/action.js'), ctx, { filename: 'action.js' });
  return ctx;
}

/* ---------- A. 资源挂载 ---------- */
ok('index 引了 data-quote.js', /js\/data-quote\.js\?v=\d+/.test(index));
ok('data-quote.js 排在 action.js 之前', index.indexOf('js/data-quote.js') < index.indexOf('js/action.js'));
ok('sw 预缓存 data-quote.js', /'\.\/js\/data-quote\.js'/.test(sw));
ok('版本到 3.13.1', /app-version" content="3\.13\.1"/.test(index));

/* ---------- B. 语录数据 ---------- */
const box = sandbox();
const Q = box.window.ZSB_QUOTE && box.window.ZSB_QUOTE.list;
ok('ZSB_QUOTE.list 存在', Array.isArray(Q));
ok('正好 200 条', !!Q && Q.length === 200);

const texts = (Q || []).map(function (q) { return q.t; });
ok('每条都有 t 字段', (Q || []).every(function (q) { return typeof q.t === 'string'; }));
ok('没有空台词或过短的', texts.every(function (t) { return typeof t === 'string' && t.trim().length > 3; }));
ok('200 条互不重复', new Set(texts).size === (Q || []).length);

const signed = (Q || []).filter(function (q) { return q.a && q.a.trim(); }).length;
ok('带署名的数量在合理区间（50~120）', signed >= 50 && signed <= 120);
ok('以「」出现的句子没被预先包引号', texts.every(function (t) { return t.indexOf('「') < 0; }));

/* ---------- C. 软去重 ---------- */
const A = box.window.ZSB_ACTION;
ok('导出了 fresh', typeof A.fresh === 'function');
ok('导出了 quote', typeof A.quote === 'function');

/* 窗口 22：前 22 次必然互不相同 —— 这就是「重复概率降低」的可感知部分 */
const first = [];
let d22 = 0;
for (let i = 0; i < 22; i++) {
  const q = A.quote();
  if (first.indexOf(q.t) >= 0) d22++;
  first.push(q.t);
}
ok('连抽 22 次互不相同（窗口边界）', d22 === 0);

/* 再抽 38 次：允许重遇旧句，但重复次数要明显低于朴素随机。
   朴素随机 60 次抽 200 条，期望重复约 8~9 次；软去重应该压到 5 以内。 */
const seen = {};
first.forEach(function (t) { seen[t] = 1; });
let dup = 0;
for (let i = 0; i < 38; i++) {
  const q = A.quote();
  if (!q) continue;
  if (seen[q.t]) dup++;
  seen[q.t] = 1;
}
ok('后 38 次的回头率明显低于朴素随机（≤5）', dup <= 5);
console.log('       实测：60 次里重复 ' + dup + ' 次，不同句子 ' + Object.keys(seen).length + ' 条');

/* 4 条小池子：窗口收到 1，不该连续两次一样 */
const small = [{ t: 'a' }, { t: 'b' }, { t: 'c' }, { t: 'd' }];
let adj = 0, prev = null;
for (let i = 0; i < 40; i++) {
  const x = A.fresh(small, 'smallpool');
  if (prev && x.t === prev) adj++;
  prev = x.t;
}
ok('4 条池子不会连续撞同一句', adj === 0);

/* 只有一条的池子不能返回 null，否则界面会空着 */
ok('只有 1 条的池子也能返回', A.fresh([{ t: 'only' }], 'tiny') !== null);
ok('空池子返回 null 而不是报错', A.fresh([], 'empty') === null);

/* 允许重复：池子抽满一圈后必须还能继续出句，不能卡死 */
const ring = [{ t: 'p' }, { t: 'q' }];
let ringOk = true;
for (let i = 0; i < 12; i++) if (!A.fresh(ring, 'ring')) ringOk = false;
ok('两三条的小池子抽十几轮不卡死', ringOk);

/* ---------- D. 接线 ---------- */
ok('pa-talk 走混合池', /fresh\(talkPool\(\), 'talk'\)/.test(action));
ok('talkPool 合并 persona.tap 与语录', /persona\.tap/.test(action) && /quotes\(\)/.test(action));
ok('say 支持署名参数', /function say\(t, by\)/.test(action));
ok('署名包了独立 span', /<span class="say-by">/.test(action));
ok('署名也走 HTML 转义', /esc\(by\)/.test(action));
ok('scene.css 有 say-by 弱化样式', /\.pg-scene-say \.say-by/.test(at('css/scene.css')));
ok('房间卡 tapLine 接了 quote', /ZSB_ACTION\.quote/.test(pet));
ok('tapLine 给励志留了六成份额', /Math\.random\(\) < 0\.6/.test(pet));
ok('tapLine 仍在说明 4/4/4 那个老问题', /4\/4\/4/.test(pet));

console.log('\n' + (fail ? '有 ' + fail + ' 项没过（共 ' + (pass + fail) + '）' : '全部通过（' + pass + ' 项）'));
process.exit(fail ? 1 : 0);
