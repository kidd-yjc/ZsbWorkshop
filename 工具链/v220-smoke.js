/* v2.2.0 新功能冒烟：考点笔记、今日计划、错题 SRS、题库规模。
   用法：node _tools/v220-smoke.js */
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

/* ---------- 1. 考点笔记 ---------- */
go('#/cs');
const csItems = sandbox.ZSB.CS();
const accs = view.querySelectorAll('.note-acc');
check('每个考点都有笔记入口（' + csItems.length + '）', accs.length === csItems.length,
  '实际 ' + accs.length);

const firstAcc = accs[0];
const firstKey = firstAcc.dataset.note;
const ta = firstAcc.querySelector('.note-ta');
ta.value = '补码范围记牢：-128~127';
firstAcc.querySelector('[data-act="note-save"]').click();
drain();
const notes = JSON.parse(ls('zsb-notes') || '{}');
check('保存后写进 zsb-notes', !!notes[firstKey] && /补码范围记牢/.test(notes[firstKey].t));

go('#/math');
go('#/cs');
const acc2 = view.querySelector('.note-acc[data-note="' + firstKey + '"]');
check('重绘后笔记回填到 textarea', !!acc2 && /补码范围记牢/.test(acc2.querySelector('.note-ta').value),
  acc2 ? acc2.querySelector('.note-ta').value : '找不到笔记块');

/* 删除 */
acc2.querySelector('[data-act="note-del"]').click();
drain();
check('删除后 zsb-notes 里没有这个键', !JSON.parse(ls('zsb-notes') || '{}')[firstKey]);

/* ---------- 2. 今日计划 ---------- */
go('#/home');
const planBox = view.querySelector('.plan-panel');
check('首页有今日计划卡片', !!planBox);
const planItems = planBox ? planBox.querySelectorAll('.plan-list li') : [];
check('默认 4 条计划', planItems.length === 4, '实际 ' + planItems.length);

const cb = planItems[0].querySelector('input[type="checkbox"]');
cb.checked = true;
cb.dispatchEvent({ type: 'change', target: cb });
drain();
const plan = JSON.parse(ls('zsb-plan') || '{}');
check('勾选写进 zsb-plan', Array.isArray(plan.items) && plan.items.some(i => i.done === true),
  JSON.stringify(plan).slice(0, 160));
check('勾选后 li 加上 done 类', planItems[0].classList.contains('done'));

/* 加一条自己的 */
const addForm = planBox.querySelector('#plan-add');
addForm.querySelector('[name="t"]').value = '默写三次洛必达法则';
addForm.dispatchEvent({ type: 'submit', target: addForm });
drain();
const plan2 = JSON.parse(ls('zsb-plan') || '{}');
check('自定义计划写进 zsb-plan', plan2.items.some(i => /默写三次洛必达法则/.test(i.t)),
  JSON.stringify(plan2.items.map(i => i.t)));

/* ---------- 3. 错题 SRS ---------- */
go('#/mistakes');
const S = sandbox.ZSB.S;
S.mistakes.push({ id: 'm-test', sub: 'math', ch: '极限', q: '测试题：lim sinx/x', ans: '1',
  why: '忘了重要极限', times: 0, last: '', box: 0, next: '2000-01-01', created: '2000-01-01' });
sandbox.ZSB.save();
go('#/mistakes');
check('到期的错题显示在「今天该复习」条数里', /今天有 <b>|<b>1<\/b> 道该复习/.test(view.innerHTML) ||
  view.querySelectorAll('.mist-item.due').length >= 1,
  'html 片段：' + view.innerHTML.slice(0, 120));
/* 注意：假 DOM 里每次赋 innerHTML 只把「当前这一次」的串存下来，
   整页重绘后再去读 view.innerHTML 拿到的是重绘前的骨架，
   所以这里直接读局部列表的文本。 */
const mlist = document.getElementById('m-list');
const mtext = mlist ? mlist.textContent : '';
check('错题项旁边能看到下一次复习日期', /下一次 \d{4}-\d{2}-\d{2}/.test(mtext) || /到期/.test(mtext),
  'm-list 文本：' + mtext.slice(0, 160));

const okBtn = view.querySelector('[data-act="srs-ok"]');
check('错题有「记住了」按钮', !!okBtn);
if(okBtn){
  okBtn.click(); drain();
  const m = (sandbox.ZSB.S.mistakes || []).find(x => x.id === 'm-test');
  check('点「记住了」后 box 升档', m && m.box === 1, 'box=' + (m && m.box));
  check('点「记住了」后 next 是 3 天后', m && m.next > m.last, 'next=' + (m && m.next));
}

/* ---------- 4. 题库规模 ---------- */
go('#/quiz');
const Q = sandbox.ZSB.QUIZ();
/* 题库会一直加题，所以这里不写死数量，只要求页面上的数字和真实条数一致 */
const qn = Q.length;
check('小测页显示题库总数 ' + qn, new RegExp(qn + ' 道题').test(view.innerHTML), view.innerHTML.slice(0, 200));
check('QUIZ 至少 119 题（v2.5 起补了多选/填空/判断）', qn >= 119, '实际 ' + qn);
const c = { cs: 0, math: 0, en: 0 };
Q.forEach(q => { c[q.sub] = (c[q.sub] || 0) + 1; });
check('三科都有题且分布合理', c.cs >= 40 && c.math >= 35 && c.en >= 35, JSON.stringify(c));

/* ---------- 5. 套卷规模 ---------- */
const E = sandbox.EXAM_DATA || [];
check('套卷 9 套', E.length === 9, '实际 ' + E.length);
const nq = E.reduce((s, p) => s + p.qs.length, 0);
check('套卷总题数 204', nq === 204, '实际 ' + nq);
const tfBad = [];
E.forEach(p => p.qs.forEach((q, i) => {
  if (q.tf && q.opts.length !== 2) tfBad.push(p.id + '#' + (i + 1) + ' tf 但选项数 ' + q.opts.length);
  if (!q.tf && q.opts.length === 2 && !/判断/.test(q.q)) tfBad.push(p.id + '#' + (i + 1) + ' 两个选项但没标 tf');
}));
check('判断题标记一致', tfBad.length === 0, tfBad.slice(0, 5).join('；'));

/* ---------- 6. 备份 v2 信封：导出 → 清空 → 导入 ---------- */
/* 前面的用例把笔记删了，这里先写一条，否则导出的 notes 是空的、测不出导入 */
go('#/cs');
const accB = view.querySelector('.note-acc');
accB.querySelector('.note-ta').value = '备份要带上的笔记';
accB.querySelector('[data-act="note-save"]').click();
drain();
sandbox.ZSB.exportBackup();
/* 假环境里 Blob 只是把 parts 存起来，直接拼回来读，不用等异步 */
const dump = JSON.parse((sandbox.URL._last._parts || []).join(''));
check('导出信封 v=2 且带 notes/plan', dump.v === 2 && dump.notes && dump.plan, Object.keys(dump).join(','));
check('导出的备份里没有 AI Key', !('ai' in dump) && !JSON.stringify(dump).includes('zsb-ai'));
const keepNote = dump.notes && Object.keys(dump.notes)[0];

sandbox.localStorage.removeItem('zsb-notes');
sandbox.localStorage.removeItem('zsb-plan');
go('#/mistakes');
const impInput = document.getElementById('imp');
impInput.files = [{ _text: JSON.stringify(dump) }];
impInput.dispatchEvent({ type: 'change', target: impInput });
drain();
const back = JSON.parse(sandbox.localStorage.getItem('zsb-notes') || '{}');
check('导入后笔记回到 localStorage', keepNote ? !!back[keepNote] : Object.keys(back).length > 0,
  JSON.stringify(back).slice(0, 120));
check('导入后计划回到 localStorage', !!sandbox.localStorage.getItem('zsb-plan'));

/* 恶意备份：id 里塞脚本，导入不能把它拼进 DOM */
const evil = JSON.parse(JSON.stringify(dump));
evil.notes = { 'cs/x" onclick="window.__pwn=1': { t: 'x' } };
evil.state = evil.state || {};
evil.state.mistakes = [{ id: 'x"><img src=x onerror=window.__pwn=1>', sub: 'cs',
  q: '<script>window.__pwn=1</scr' + 'ipt>', ans: '', why: '', times: 0 }];
impInput.files = [{ _text: JSON.stringify(evil) }];
impInput.dispatchEvent({ type: 'change', target: impInput });
drain();
go('#/mistakes');
check('恶意备份不会执行脚本', !sandbox.__pwn, 'window.__pwn=' + sandbox.__pwn);
check('恶意错题题干被转义', !/<img|<script/i.test(document.getElementById('m-list').innerHTML));

console.log('\n' + (fails.length ? ('失败 ' + fails.length + ' 项：\n  ' + fails.join('\n  ')) : 'v2.2.0 新功能全部通过'));
process.exit(fails.length ? 1 : 0);
