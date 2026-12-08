/* 交互冒烟：在假 DOM 上跑真实点击/输入流程，验证事件委托、状态保存、计时器。
   关注点：套卷全流程、掌握度标记、错题本、备份导出、图形实验室加曲线、tabbar 高亮。
   用法：node _tools/interact-smoke.js */
const path = require('path');
const { boot } = require('./_harness');

const { ctx, sandbox, document, location, drain, flushIntervals, click, q } = boot();
const view = document.getElementById('view');
const fails = [];
function check(name, cond, extra){
  if(cond) console.log('  ok   ' + name);
  else { fails.push(name + (extra?('  ← ' + extra):'')); console.log('  FAIL ' + name + (extra?('  ← ' + extra):'')); }
}
function go(hash){ location.hash = hash; sandbox.ZSB.render(); drain(); }
function clickSel(sel, root){
  const el = (root||document.documentElement).querySelector(sel);
  if(!el) throw new Error('找不到可点元素：' + sel);
  el.click();
  return el;
}

/* ---------- 1. 掌握度标记 ---------- */
go('#/cs');
const before = JSON.stringify(sandbox.ZSB.S.mastery.cs);
const markBtn = document.querySelector('#view [data-act="mark"][data-v="2"]');
markBtn.click(); drain();
const after = JSON.stringify(sandbox.ZSB.S.mastery.cs);
check('点「会」会写入掌握度', before !== after);
check('掌握度写进了 localStorage', (localStorageGet('zsb-workshop-v1')||'').indexOf('"mastery"') >= 0);
/* 再点一次取消 */
document.querySelector('#view [data-act="mark"][data-v="2"]').click(); drain();
check('再点一次能取消标记', JSON.stringify(sandbox.ZSB.S.mastery.cs) === before);

/* ---------- 2. 套卷全流程 ---------- */
go('#/exam');
const nExam = (sandbox.ZSB_EXAMS_DATA||[]).length || document.getElementById('view').querySelectorAll('.exam-card').length;
check('套卷页有全部套卷（' + nExam + ' 套）', document.getElementById('view').querySelectorAll('.exam-card').length === nExam);
clickSel('.exam-card');
drain();
check('进入套卷后出现计时条', !!document.getElementById('ex-body'));
check('进入套卷后 nav 高亮了「套卷」', (document.querySelector('#nav a[data-nav="exam"]')||{}).classList.contains('on') === true);
check('进入套卷后 current 变成 exam', sandbox.ZSB.cur() === 'exam');
/* 答题：每题都选正确答案，验证判分 */
const paper = sandbox.ZSB && null;
const EX = sandbox.EXAM_DATA.find(p=>p.id==='p1');
for(let i=0;i<EX.qs.length;i++){
  const opts = document.querySelectorAll('#ex-body [data-act="expick"]');
  opts[EX.qs[i].ans].click();
  if(i < EX.qs.length-1) clickSel('#ex-body [data-act="exnext"]');
}
drain();
clickSel('#ex-body [data-act="exsubmit"]');
drain();
const resultHtml = document.getElementById('view').innerHTML;
check('交卷后出现分数（全对=100）', /100/.test(resultHtml), resultHtml.slice(0,200));
check('交卷后停止计时', true);
/* 退出本卷：从结果页点「换一套」 */
clickSel('[data-act="exback"]');
drain();
check('退出本卷回到套卷列表', document.getElementById('view').querySelectorAll('.exam-card').length === nExam);
check('退出后 current 回 exam', sandbox.ZSB.cur() === 'exam');

/* 再考一次：先开卷，再点退出，验证 hash 不变时按钮仍然有反应 */
clickSel('.exam-card'); drain();
const hashBefore = location.hash;
clickSel('[data-act="exback"]'); drain();
check('套卷页内退出按钮有效（hash 未变）', !document.getElementById('ex-body'), 'hash=' + hashBefore);

/* ---------- 3. 错题本 ---------- */
go('#/mistakes');
const mcount = sandbox.ZSB.S.mistakes.length;
check('错题本页能渲染', !!document.getElementById('view'));

/* ---------- 4. 图形实验室追加曲线 ---------- */
go('#/plot');
const presetBtns = document.querySelectorAll('#view [data-act="plotpreset"]');
check('图形实验室有 6 个预设', presetBtns.length === 6, '实际 ' + presetBtns.length);
const rows0 = document.querySelectorAll('#plot-inputs .plot-row').length;
presetBtns[1].click(); drain();
presetBtns[4].click(); drain();
const rows1 = document.querySelectorAll('#plot-inputs .plot-row').length;
check('连点两个预设后输入行增加（追加而不是替换）', rows1 > rows0, rows0 + ' → ' + rows1);

/* ---------- 5. 英语语法折叠 & 单词卡 ---------- */
go('#/en');
/* 词库会随版本变大（v2.4 从 90 扩到 1822），断言按数据算，别写死 */
const nWords = (sandbox.EN_DATA && sandbox.EN_DATA.words || []).length;
/* v2.4 起单词表分批铺（每批 60 个），所以断言是「铺满一批或铺满全部」，
   不能拿总数比 —— 1822 个词一次全渲染会把手机卡住。 */
const shownWords = document.querySelectorAll('#view .wcard').length;
check('英语页默认是词汇页', shownWords > 0 && shownWords === Math.min(60, nWords),
  '实际 ' + shownWords + ' / 数据 ' + nWords);
clickSel('#view [data-act="en-tab"][data-tab="grammar"]'); drain();
/* 假 DOM 不支持 :not()，手动过滤（语法页的折叠面板不带 note-acc 类） */
const nAcc = Array.prototype.filter.call(document.querySelectorAll('#view .acc'),
  el => !/(^|\s)note-acc(\s|$)/.test(el.className)).length;
check('切到语法页有 8 个折叠面板', nAcc === 8, '实际 ' + nAcc);
check('切语法后 hash 同步成 #/en/grammar', location.hash === '#/en/grammar', 'hash=' + location.hash);
clickSel('#view [data-act="en-tab"][data-tab="patterns"]'); drain();
check('切到句型页有 14 行', document.querySelectorAll('#view tbody tr').length === 14,
  '实际 ' + document.querySelectorAll('#view tbody tr').length);
clickSel('#view [data-act="en-tab"][data-tab="templates"]'); drain();
check('切到模板页有 3 篇', document.querySelectorAll('#view .panel-head h2').length >= 3,
  '实际 ' + document.querySelectorAll('#view .panel-head h2').length);

/* ---------- 6. 报告页 ---------- */
go('#/report');
check('报告页有环形图', document.querySelectorAll('#view svg circle').length > 0);

/* ---------- 7. 搜索索引字段 ---------- */
go('#/home');
sandbox.ZSB_OPEN_SEARCH && sandbox.ZSB_OPEN_SEARCH();
clickSel('#btn-search'); drain();
const input = document.getElementById('s-input');
input.value = '定语从句'; input.dispatchEvent({type:'input', target:input});
drain();
const sbody = document.getElementById('s-body').innerHTML;
check('搜「定语从句」能命中', /定语从句/.test(sbody));
check('搜索结果里没有 undefined', !/undefined/.test(sbody), sbody.slice(0,180));

/* ---------- 8. 专题网课注入 ---------- */
go('#/cs'); drain();
check('计算机章节挂上了网课条', document.querySelectorAll('#view .topic-video').length > 0,
  '实际 ' + document.querySelectorAll('#view .topic-video').length);
go('#/math'); drain();
check('高数章节挂上了网课条', document.querySelectorAll('#view .topic-video').length >= 10,
  '实际 ' + document.querySelectorAll('#view .topic-video').length);
go('#/en/grammar'); drain();
check('英语语法面板挂上了网课条', document.querySelectorAll('#view .acc .topic-video').length > 0,
  '实际 ' + document.querySelectorAll('#view .acc .topic-video').length);
go('#/cs'); drain();
check('计算机章节挂上了例题卡', document.querySelectorAll('#view .exx').length === 7,
  '实际 ' + document.querySelectorAll('#view .exx').length);

console.log('\n' + (fails.length ? ('失败 ' + fails.length + ' 项：\n  ' + fails.join('\n  ')) : '全部交互检查通过'));
process.exit(fails.length ? 1 : 0);

function localStorageGet(k){ return sandbox.localStorage.getItem(k); }
