/* v3.0 新功能冒烟：单词例句 / 例句小测 / 语法例句与专项题 / 高数例题精讲 / 计算机真实场景。
   用法：ZSB_SITE="升本工坊-v3.0.0" node _tools/v300-smoke.js */
const { boot } = require('./_harness');
const { sandbox, document, location, drain } = boot();
const view = document.getElementById('view');
const fails = [];
function check(name, cond, extra){
  if(cond) console.log('  ok   ' + name);
  else { fails.push(name); console.log('  FAIL ' + name + (extra ? ('  ← ' + extra) : '')); }
}
function go(h){ location.hash = h; sandbox.ZSB.render(); drain(); }
const W = sandbox.window;

/* ---------- 0. 数据形状 ---------- */
const ENX = W.EN_EX || {};
const words = Object.keys(ENX.words || {});
check('data-extra.js 挂上了 EN_EX', !!W.EN_EX);
check('EN_EX.words 非空', words.length > 0, words.length + ' 个词');
const w0 = ENX.words[words[0]];
check('每个词至少 4 条例句', words.every(k => (ENX.words[k].sents || []).length >= 4),
  '最少 ' + Math.min(...words.map(k => (ENX.words[k].sents || []).length)));
check('每条例句都有 en + cn',
  words.every(k => ENX.words[k].sents.every(s => s.en && s.cn)));
check('每个词至少 4 道小测', words.every(k => (ENX.words[k].qs || []).length >= 4),
  '最少 ' + Math.min(...words.map(k => (ENX.words[k].qs || []).length)));
check('小测每题 4 个选项 + 数字答案',
  words.every(k => ENX.words[k].qs.every(q => Array.isArray(q.opts) && q.opts.length === 4 && typeof q.ans === 'number')));
check('小测答案下标在 0–3 之间',
  words.every(k => ENX.words[k].qs.every(q => q.ans >= 0 && q.ans < 4)));
const gr = Object.keys(ENX.grammar || {});
check('EN_EX.grammar 有 8 个专题', gr.length === 8, gr.length);
check('每个语法专题 8 句例句', gr.every(k => ENX.grammar[k].examples.length === 8));
check('每个语法专题 6 道专项题', gr.every(k => ENX.grammar[k].qs.length === 6));
const MX = W.MATH_EX || {};
const mk = Object.keys(MX);
check('MATH_EX 有 10 章', mk.length === 10, mk.length);
check('每章 5 道例题', mk.every(k => MX[k].length === 5), mk.map(k => MX[k].length).join(','));
check('例题带 problem/steps/answer',
  mk.every(k => MX[k].every(e => e.problem && Array.isArray(e.steps) && e.steps.length && e.answer)));
const CX = W.CS_EX || {};
const ck = Object.keys(CX);
check('CS_EX 有 7 章', ck.length === 7, ck.length);
check('每章 4 条场景', ck.every(k => CX[k].length === 4), ck.map(k => CX[k].length).join(','));
check('场景带 case/steps/takeaway',
  ck.every(k => CX[k].every(e => e.title && e.case && e.steps.length && e.takeaway)));
check('wdrill.js 挂上了 ZSB_DRILL', !!W.ZSB_DRILL && typeof W.ZSB_DRILL.open === 'function');

/* ---------- 1. 单词卡：例句 + 例句小测 ---------- */
go('#/en/words');
const cards = view.querySelectorAll('.wcard');
check('单词页渲染出词卡', cards.length > 0, cards.length);
/* 挑一个确实写了例句的词打开 */
const withEx = words.filter(k => ENX.words[k].sents.length);
const target = withEx[0];
let card = view.querySelector('.wcard[data-id="' + target + '"]');
if(!card){
  /* 不在前 60 个里就按「再看 60 个」翻页找，最多翻 40 页 */
  for(let i = 0; i < 40 && !card; i++){
    const more = view.querySelector('[data-act="wmore"]');
    if(!more) break;
    more.click(); drain();
    card = view.querySelector('.wcard[data-id="' + target + '"]');
  }
}
check('找到目标词卡', !!card, target);
if(card){
  card.click(); drain();
  const open = view.querySelector('.wcard.open[data-id="' + target + '"]');
  check('点一下能翻面', !!open);
}
const exRows = view.querySelectorAll('.w-ex-row');
check('词卡里有例句', exRows.length > 0, exRows.length);
check('例句带朗读按钮', view.querySelectorAll('.w-ex-play').length > 0);
check('例句带中文', view.querySelectorAll('.w-ex-cn').length > 0);
const drillBtn = view.querySelector('.w-drill[data-act="wdrill"]');
check('有「练这个词」按钮', !!drillBtn);
if(drillBtn){
  drillBtn.click(); drain();
  const mask = document.querySelector('.drill-mask.on');
  check('点开后弹出小测', !!mask, mask ? mask.className : 'null');
  if(mask){
    const opts = mask.querySelectorAll('.drill-opt');
    check('小测渲染出选项', opts.length === 4, opts.length);
    if(opts.length === 4){
      opts[0].click(); drain();
      const res = mask.querySelector('.drill-why');
      check('选完给判分', !!res, res ? res.className : 'null');
      const okOpt = mask.querySelector('.drill-opt.ok');
      check('正确选项标绿', !!okOpt);
    }
    const close = mask.querySelector('.drill-x');
    if(close){ close.click(); drain(); }
  }
}

/* ---------- 2. 语法：例句 + 专项小测 ---------- */
go('#/en/grammar');
const gItems = view.querySelectorAll('.g-ex-item');
check('语法页渲染出例句', gItems.length > 0, gItems.length);
check('例句有朗读按钮', view.querySelectorAll('.g-ex-play').length > 0);
check('例句有中文翻译', view.querySelectorAll('.g-ex-cn').length > 0);
const gBtn = view.querySelector('[data-act="gdrill"]');
check('有语法专项小测按钮', !!gBtn);
if(gBtn){
  gBtn.click(); drain();
  const mask = document.querySelector('.drill-mask.on');
  check('语法小测弹层出现', !!mask);
  const close = mask && mask.querySelector('.drill-x');
  if(close){ close.click(); drain(); }
}

/* ---------- 3. 高数：例题精讲 ---------- */
go('#/math/types');
check('题型页渲染出题型卡', view.querySelectorAll('.tcard').length > 0, view.querySelectorAll('.tcard').length);
go('#/math');
const mex = view.querySelectorAll('.mex');
check('高数页有例题精讲块', mex.length > 0, mex.length);
check('例题有题面', view.querySelectorAll('.mex-q').length > 0);
check('例题有「看解答」折叠', view.querySelectorAll('.mex-d').length > 0);
check('折叠里有步骤', view.querySelectorAll('.msteps li').length > 0);
check('例题给了答案', view.querySelectorAll('.mex-a').length > 0);
const mexD = view.querySelector('.mex-d');
if(mexD){
  mexD.setAttribute('open', '');
  check('展开解答后步骤可见', mexD.querySelectorAll('.msteps li').length >= 2);
}

/* ---------- 4. 计算机：真实场景 ---------- */
go('#/cs');
const cex = view.querySelectorAll('.cex');
check('计算机页有场景块', cex.length > 0, cex.length);
check('场景有分步', view.querySelectorAll('.csteps li').length > 0);
check('场景有「落到考点」', view.querySelectorAll('.cex-tk').length > 0);
check('每章都铺了场景块', view.querySelectorAll('.cex-wrap').length === ck.length,
  view.querySelectorAll('.cex-wrap').length + ' vs ' + ck.length);
check('每个场景块 4 条', cex.length === ck.length * 4, cex.length + ' vs ' + ck.length * 4);

console.log('');
if(fails.length){ console.log('v3.0 冒烟有 ' + fails.length + ' 项失败：' + fails.join(' / ')); process.exit(1); }
else console.log('v3.0 新功能全部通过');
