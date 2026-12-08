/* v2.3 新功能冒烟：专注页自定义时长、AI 面板三个视图、AI 出卷判分与错题回收。
   用法：node _tools/v230-smoke.js
   AI 出卷的联网请求在假 DOM 里没有 fetch，测试用 ZSB_AI 的内部钩子直接塞一份
   "模型返回"的 JSON 走解析 + 判分链路，验的是我们自己的代码，不是模型。 */
const { boot } = require('./_harness');
const { sandbox, document, location, drain } = boot();
const view = document.getElementById('view');
const fails = [];
function check(name, cond, extra){
  if(cond) console.log('  ok   ' + name);
  else { fails.push(name); console.log('  FAIL ' + name + (extra ? ('  ← ' + extra) : '')); }
}
function go(h){ location.hash = h; sandbox.ZSB.render(); drain(); }
function ls(k){ return sandbox.localStorage.getItem(k); }

/* ---------- 1. 专注页 ---------- */
go('#/focus');
check('专注页渲染出计时卡', !!view.querySelector('.timer-card'));
check('专注页有 4 个预设时长', view.querySelectorAll('.tm').length >= 5, '实际 ' + view.querySelectorAll('.tm').length);
check('默认 25 分钟选中', /25:00/.test(view.querySelector('#t-num').textContent), view.querySelector('#t-num').textContent);

/* 自定义时长：50 分钟（v3.0 起改成「＋」展开 #tc-form，老版本是常显的 #custom-add） */
let addForm = view.querySelector('#custom-add');
if(!addForm){
  const t = view.querySelector('[data-act="tcustom-toggle"]');
  if(t){ t.click(); drain(); }
  addForm = view.querySelector('#tc-form');
}
const minInput = addForm.querySelector('#custom-min') || addForm.querySelector('#tc-min');
minInput.value = '50';
addForm.dispatchEvent({ type:'submit', target:addForm });
drain();
check('加自定义时长后计时器切到 50 分钟', /50:00/.test(view.querySelector('#t-num').textContent),
  view.querySelector('#t-num').textContent);
const saved = JSON.parse(ls('zsb-timer') || '{}');
check('自定义时长写进 zsb-timer', Array.isArray(saved.custom) && saved.custom.indexOf(50) >= 0, JSON.stringify(saved));
check('自定义时长出现在按钮里', view.querySelectorAll('.tm').length >= 6);

/* 重绘后仍在 */
go('#/home'); go('#/focus');
check('重绘后自定义时长还在', /50:00/.test(view.querySelector('#t-num').textContent));

/* 休息模式 */
const brk = view.querySelector('[data-act="tmbreak"]');
brk.click(); drain();
check('点休息切到 5 分钟', /05:00/.test(view.querySelector('#t-num').textContent), view.querySelector('#t-num').textContent);
check('休息模式加了 is-break 类', view.querySelector('.timer-card').classList.contains('is-break'));

/* 删除自定义：默认自带 [50,90] 两个，删掉 50 之后应该只剩 1 个，且 zsb-timer 里没有 50 */
const beforeDel = view.querySelectorAll('.custom-chip').length;
const del = view.querySelector('[data-act="tdel"]');
if(del){ del.click(); drain(); }
const afterDel = view.querySelectorAll('.custom-chip').length;
check('删除自定义时长后 chip 少一个', afterDel === beforeDel - 1, beforeDel + ' → ' + afterDel);
check('被删的时长从 zsb-timer 里消失',
  (JSON.parse(ls('zsb-timer') || '{}').custom || []).indexOf(50) < 0, ls('zsb-timer'));

/* 越界保护 */
const f2 = view.querySelector('#tc-form') || view.querySelector('#custom-add');
const min2 = f2.querySelector('#tc-min') || f2.querySelector('#custom-min');
min2.value = '999';
f2.dispatchEvent({ type:'submit', target:f2 });
drain();
check('超过 180 分钟的输入不被接受', (JSON.parse(ls('zsb-timer') || '{}').custom || []).every(n => n <= 180));

/* ---------- 2. AI 面板 ---------- */
sandbox.ZSB_AI_OPEN(false);
drain();
const panel = document.querySelector('.ai-panel');
check('AI 面板能打开', !!panel && panel.classList.contains('on'));
check('默认是 chat 视图', !panel.querySelector('#ai-chat').hidden && panel.querySelector('#ai-set').hidden);
check('chat 里有 5 个快捷按钮', panel.querySelectorAll('.ai-qbtn').length === 5);
check('空态里有「去设置接口」', !!panel.querySelector('.ai-empty-tip [data-act="aiset"]'));

/* 切到设置 */
panel.querySelector('[data-act="aiset"]').click(); drain();
check('切到设置视图', !panel.querySelector('#ai-set').hidden && panel.querySelector('#ai-chat').hidden);
check('设置页有 6 个服务商', panel.querySelectorAll('.prov').length === 6);
check('设置页有密钥输入框', !!panel.querySelector('#ai-key'));
check('设置页有显示/隐藏按钮', !!panel.querySelector('[data-act="aishow"]'));

/* 服务商切换 */
const prov2 = panel.querySelectorAll('.prov')[1];
prov2.click(); drain();
check('点服务商后 base 填成通义', /dashscope/.test(panel.querySelector('#ai-base').value),
  panel.querySelector('#ai-base').value);
check('点服务商后模型填成 qwen-plus', panel.querySelector('#ai-model-in').value === 'qwen-plus');

/* 显示明文 */
panel.querySelector('[data-act="aishow"]').click(); drain();
check('点「显示」后密钥框变 text', panel.querySelector('#ai-key').type === 'text');

/* 填 Key 并保存 */
panel.querySelector('#ai-key').value = 'sk-test-123';
panel.querySelector('[data-act="aisave"]').click(); drain();
const ai = JSON.parse(ls('zsb-ai') || '{}');
check('保存后 zsb-ai 里存了 Key', ai.key === 'sk-test-123', JSON.stringify(ai));
check('保存后回到 chat 视图', !panel.querySelector('#ai-chat').hidden);
check('保存后模型标签显示模型名', panel.querySelector('#ai-model').textContent === 'qwen-plus',
  panel.querySelector('#ai-model').textContent);

/* ---------- 3. AI 出卷 ---------- */
sandbox.ZSB_AI_PAPER('math');
drain();
check('出卷视图打开', !panel.querySelector('#ai-drill').hidden);
check('出卷页有科目 chips', panel.querySelectorAll('[data-act="drsub"]').length === 3);
check('出卷页有题量选择', panel.querySelectorAll('[data-act="drn"]').length === 3);

/* 用内部钩子喂一份模型返回，验证解析 + 判分 + 错题回收 */
const FAKE = {
  title: '高数 · 极限专项',
  qs: [
    { q:'$\\lim_{x\\to 0}\\frac{\\sin x}{x}$ 等于？', opts:['0','1','$\\infty$','不存在'], ans:1, why:'重要极限，等于 1。' },
    { q:'$f(x)=x^3$ 在 $x=1$ 处的导数是？', opts:['1','2','3','0'], ans:2, why:'$f\'(x)=3x^2$，代入得 3。' },
    { q:'下列哪个是奇函数？', opts:['$x^2$','$\\cos x$','$x^3$','$|x|$'], ans:2, why:'$f(-x)=-f(x)$ 的是奇函数。' }
  ]
};
check('出卷解析钩子存在', typeof sandbox.ZSB_AI_FEED === 'function');
if(sandbox.ZSB_AI_FEED){ sandbox.ZSB_AI_FEED(FAKE); drain(); }

const pqs = panel.querySelectorAll('.pq');
check('卷面渲染出 3 道题', pqs.length === 3, '实际 ' + pqs.length);
check('每道题 4 个选项', pqs.length === 3 && pqs[0].querySelectorAll('.pq-opt').length === 4);

/* 选错一题：第 1 题选 0（正确是 1） */
pqs[0].querySelectorAll('.pq-opt')[0].click(); drain();
check('选中后选项加 on 类', panel.querySelectorAll('.pq')[0].querySelectorAll('.pq-opt')[0].classList.contains('on'));

/* 未答完时交卷应被拦住 */
const before = panel.querySelectorAll('.pq.err').length;
panel.querySelector('[data-act="drsubmit"]').click(); drain();
check('没答完交卷不生效', panel.querySelectorAll('.pq.err').length === before);

/* 答完剩下两题（第 2 题选 3 错，第 3 题选 2 对） */
pqs[1].querySelectorAll('.pq-opt')[3].click(); drain();
pqs[2].querySelectorAll('.pq-opt')[2].click(); drain();
panel.querySelector('[data-act="drsubmit"]').click(); drain();
check('交卷后出现判分结果', !!panel.querySelector('.paper-score'));
check('两错一对得 33 分', panel.querySelector('.paper-score').textContent === '33',
  panel.querySelector('.paper-score') && panel.querySelector('.paper-score').textContent);
check('答错的题标红', panel.querySelectorAll('.pq.err').length === 2);
check('答对的题标绿', panel.querySelectorAll('.pq.ok').length === 1);
check('有解析块', panel.querySelectorAll('.pq-why').length === 3);

/* 错题自动进错题本 */
const mist = sandbox.ZSB.S.mistakes.filter(m => /^ai/.test(m.id));
check('两道错题自动记进错题本', mist.length === 2, '实际 ' + mist.length);
if(mist.length){
  check('记进去的错题带正确答案', !!mist[0].ans && mist[0].ans.length > 1, mist[0].ans);
  check('记进去的错题 box=0', mist[0].box === 0);
}

/* 重做 */
panel.querySelector('[data-act="drretry"]').click(); drain();
check('重做后清掉判分', !panel.querySelector('.paper-score') && panel.querySelectorAll('.pq.ok,.pq.err').length === 0);

/* 宽松 JSON 解析：模型带代码围栏也要能吃下 */
go('#/home');
const papers = [
  '```json\n{"title":"t","qs":[{"q":"1+1=?","opts":["1","2"],"ans":1,"why":"2"}]}\n```',
  '好的，这是题目：\n{"title":"t","qs":[{"q":"1+1=?","opts":["1","2"],"ans":"B","why":"2"}]}\n希望有帮助'
];
papers.forEach(function(raw, i){
  var ok = true;
  try{ sandbox.ZSB_AI_FEED_RAW(raw); }catch(e){ ok = false; }
  drain();
  check('宽松解析能吃掉第 ' + (i + 1) + ' 种脏返回', ok);
});

console.log('');
if(fails.length){ console.log('失败 ' + fails.length + ' 项：\n  - ' + fails.join('\n  - ')); process.exit(1); }
else console.log('v2.3 新功能全部通过');
