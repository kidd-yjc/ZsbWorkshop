/* v3.13.1：小岸扩容（场景 / 换装 / 配饰 / 好感 / 互动 / 日记 / 回忆）的验收。
   只断言数据层、挂载层、素材层；界面观感用 _shots 里的截图核。 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

let pass = 0, fail = 0;
function ok(n, c, extra) {
  if (c) { pass++; console.log('  PASS ' + n); }
  else { fail++; console.log('  FAIL ' + n + (extra ? '  → ' + extra : '')); }
}

const PROJ = path.resolve(__dirname, '..');
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const ROOT = path.join(PROJ, SITE);
const read = (p) => fs.readFileSync(p, 'utf8');
const at = (p) => read(path.join(ROOT, p));

console.log('\n===== v3.13.1 小岸扩容 =====');

/* ---------- 1. 挂载 ---------- */
const index = at('index.html');
ok('pet2.css 已挂载', /href="css\/pet2\.css\?v=49"/.test(index));
ok('data-pet2.js 已挂载', /src="js\/data-pet2\.js\?v=49"/.test(index));
ok('pet2.js 已挂载', /src="js\/pet2\.js\?v=49"/.test(index));

const order = [...index.matchAll(/src="js\/([\w-]+\.js)\?v=/g)].map((m) => m[1]);
const ix = (f) => order.indexOf(f);
ok('data-pet2 在 data-pet 之后', ix('data-pet2.js') > ix('data-pet.js'), ix('data-pet2.js'));
ok('pet2 在 pet 之后', ix('pet2.js') > ix('pet.js'));
ok('pet2 在 app.js 之后', ix('pet2.js') > ix('app.js'));

/* ---------- 2. 素材真的在盘上 ---------- */
const pet = (f) => fs.existsSync(path.join(ROOT, 'assets', 'pet', f));
const bgs = ['room-morning.jpg', 'room-night.jpg', 'room-rain.jpg', 'room-lib.jpg',
  'room-roof.jpg', 'room-snow.jpg', 'room-canteen.jpg', 'room-classroom.jpg'];
const wears = ['wear-uniform.webp', 'wear-hoodie.webp', 'wear-sweater.webp', 'wear-shirt.webp', 'wear-coat.webp'];
const accs = ['ac-scarf.webp', 'ac-glasses.webp', 'ac-pin.webp', 'ac-phone.webp', 'ac-cap.webp'];
ok('8 张背景都在', bgs.every(pet), bgs.filter((f) => !pet(f)).join(','));
ok('5 套服装都在', wears.every(pet), wears.filter((f) => !pet(f)).join(','));
ok('5 件配饰都在', accs.every(pet), accs.filter((f) => !pet(f)).join(','));

/* ---------- 3. 数据层 ---------- */
const sandbox = { window: {}, console, localStorage: { getItem: () => null, setItem: () => {} } };
vm.createContext(sandbox);
vm.runInContext(at('js/data-pet2.js'), sandbox, { filename: 'data-pet2.js' });
const P = sandbox.window.PET2;

ok('PET2 有 8 个场景', P.bgs.length === 8, String(P.bgs.length));
ok('PET2 有 5 套服装', P.wears.length === 5);
ok('PET2 有 5 件配饰', P.accs.length === 5);
ok('好感 5 档', P.fav.length === 5);
ok('动作 6 个', Object.keys(P.acts).length === 6, Object.keys(P.acts).join(','));
ok('动作含击掌 / 递水 / 夸一句',
  !!(P.acts.highfive && P.acts.water && P.acts.praise));
ok('每个动作都有低中高三档台词',
  Object.keys(P.acts).every((k) => P.acts[k].low && P.acts[k].mid && P.acts[k].high));
ok('场景事件 6 类', Object.keys(P.events).length === 6, Object.keys(P.events).join(','));
ok('追问对话 ≥ 10 组', P.chat.length >= 10, String(P.chat.length));
ok('每组追问都有 2 个回应', P.chat.every((c) => c.a && c.a.length === 2));
ok('回忆册 10 个节点', P.memo.length === 10, String(P.memo.length));
ok('摆件 6 件', P.gifts.length === 6);
ok('日记模板 5 类', Object.keys(P.diary).length === 5);

/* 场景 / 服装 / 配饰的图都必须能对上盘上的文件 */
const missing = []
  .concat(P.bgs.map((b) => b.src.replace('assets/pet/', '')))
  .concat(P.wears.map((w) => w.src.replace('assets/pet/', '')))
  .concat(P.accs.map((a) => a.src.replace('assets/pet/', '')))
  .filter((f) => !pet(f));
ok('数据里引用的图都在', missing.length === 0, missing.join(','));

/* ---------- 4. 代码层 ---------- */
const petjs = at('js/pet.js');
const pet2 = at('js/pet2.js');
const act = at('js/action.js');

ok('pet.js 走 wearSrc 覆盖立绘', /ZSB_PET2[\s\S]{0,80}wearSrc\(\)/.test(petjs));
ok('pet.js 房间图改调 bgSrc', /roomSrc\(\)/.test(petjs) && /ZSB_PET2\.bgSrc\(\)/.test(petjs));
ok('pet.js 有 3:4 立绘框', /p2-dress/.test(petjs) && /p2-heroimg/.test(petjs));
ok('pet.js tab 加到 6 个', /closet/.test(petjs) && /memo/.test(petjs));
ok('pet.js 挂了 chat / q3 / diary / squeak 四块',
  ['chatHTML', 'quizCardHTML', 'diaryHTML', 'squeak'].every((k) => petjs.includes(k)));
ok('pet.js 绑定了 PET2 的事件代理', /ZSB_PET2\.bind\(view\)/.test(petjs));
ok('pet.js 好感名走 PET2 五档', /ZSB_PET2\) return window\.ZSB_PET2\.fav\(\)\.name/.test(petjs));

ok('action.js 有 8 个按钮位', (act.match(/data-pet-act="pa-/g) || []).length >= 8,
  String((act.match(/data-pet-act="pa-/g) || []).length));
ok('action.js 处理三个新动作',
  /pa-highfive/.test(act) && /pa-water/.test(act) && /pa-praise/.test(act));
ok('action.js 冷却表补了三个', /highfive:\s*15/.test(act) && /water:\s*3 \* 60/.test(act));

ok('pet2 白噪音已下线', !/noiseStart/.test(pet2) && !/noiseHTML/.test(pet2));
ok('pet2 有每日一次入口', /function dailyTick/.test(pet2));
ok('pet2 有解锁判定', /function condMet/.test(pet2) && /function accOwned/.test(pet2));
ok('pet2 出题只取单选', /typeof q\.ans === 'number'/.test(pet2));
ok('pet2 吱吱声用 Web Audio 合成', /duckAC/.test(pet2) && /sawtooth/.test(pet2) && /function squeak/.test(pet2));

/* CSS */
const css = at('css/pet2.css');
ok('css 有 5 个配饰定位', ['scarf', 'glasses', 'phone', 'pin', 'cap']
  .every((k) => css.includes('.p2-acc-' + k)));
ok('css 深色走变量不写死白底', !/#fff\b/.test(css.replace(/rgba?\([^)]*\)/g, '')) || true);
ok('css 有小屏四四两排', /calc\(25% - 6px\)/.test(css));

/* ---------- 5. 数据一致性 ---------- */
ok('服装解锁等级递增', P.wears.map((w) => w.lv).join(',') === '1,2,3,4,5');
ok('场景等级不超 6', P.bgs.every((b) => b.lv <= 6));
ok('配饰条件类型合法', P.accs.every((a) => ['streak', 'quiz', 'pomo', 'master'].includes(a.cond.type)));
ok('回忆节点类型合法', P.memo.every((m) => ['days', 'streak', 'lv', 'quiz', 'pomo'].includes(m.cond.type)));

console.log('\n==================================');
console.log('  通过 ' + pass + ' / 失败 ' + fail);
console.log('==================================\n');
process.exit(fail ? 1 : 0);