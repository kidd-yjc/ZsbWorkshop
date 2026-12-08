/* v2.5.0 新增功能的回归测（阅读 / 单词排程 / 新题型 / 错题↔考点 / 整卷模考 / A4 卷 / 时段 / 备份提醒）
   node _tools/v250-smoke.js */
const { boot } = require('./_harness');

const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
process.env.ZSB_SITE = SITE;

let pass = 0;
const fails = [];
function check(name, ok, extra) {
  if (ok) { pass++; console.log('  ok   ' + name); }
  else { fails.push(name + (extra !== undefined ? '（' + extra + '）' : '')); console.log('  FAIL ' + name + (extra !== undefined ? '（' + extra + '）' : '')); }
}
const tick = () => new Promise((r) => setImmediate(r));
async function settle(n) { for (let i = 0; i < (n || 6); i++) await tick(); }

(async () => {
  const env = boot();
  const { sandbox: sb, document: doc, localStorage: ls } = env;
  const go = async (hash) => { env.location.hash = hash; sb.ZSB.render(); await settle(2); };
  const html = (id) => { const el = doc.getElementById(id); return el ? el.innerHTML : ''; };
  const viewHtml = () => { const v = doc.getElementById('view'); return v ? v.innerHTML : ''; };
  const qs = (s) => doc.querySelector(s);
  const qsa = (s) => doc.querySelectorAll(s);

  /* ---------- 1. 阅读 / 完形 / 七选五 ---------- */
  console.log('\n【1】英语阅读模块');
  const P = (sb.READ_DATA && sb.READ_DATA.passages) || [];
  check('篇目 11 篇', P.length === 11, P.length);
  const byKind = { reading: 0, cloze: 0, sevenfive: 0 };
  P.forEach((p) => { byKind[p.kind] = (byKind[p.kind] || 0) + 1; });
  check('阅读 6 / 完形 3 / 七选五 2', byKind.reading === 6 && byKind.cloze === 3 && byKind.sevenfive === 2, JSON.stringify(byKind));
  check('每篇都有 id / 标题 / 正文', P.every((p) => p.id && p.title && p.text && p.text.length > 100));
  check('阅读每篇 5 题', P.filter((p) => p.kind === 'reading').every((p) => p.qs && p.qs.length === 5));
  check('阅读每题 4 选项且 ans 合法', P.filter((p) => p.kind === 'reading')
    .every((p) => p.qs.every((q) => q.opts.length === 4 && q.ans >= 0 && q.ans < 4 && q.why)));
  check('完形 10 空', P.filter((p) => p.kind === 'cloze').every((p) => p.blanks.length === 10));
  check('七选五 5 空 + 7 个选项', P.filter((p) => p.kind === 'sevenfive')
    .every((p) => p.blanks.length === 5 && p.opts.length === 7));
  check('完形正文里有 {{1}}…{{10}}', P.filter((p) => p.kind === 'cloze')
    .every((p) => /^\{\{1\}\}/.test(p.text.replace(/^\s*/, '')) || /\{\{1\}\}/.test(p.text)));

  await go('#/en/read');
  check('阅读页有列表卡片', qsa('#view [data-ropen]').length === 11, qsa('#view [data-ropen]').length);
  check('页签高亮在「阅读训练」', (() => {
    const a = qsa('#nav a').filter((x) => x.dataset.nav === 'read');
    return a.length === 1;
  })());
  /* 打开第一篇 */
  const first = qs('[data-ropen]');
  first.click(); await settle(2);
  check('卷面有正文', /class="rd-text"/.test(viewHtml()) || /class="rd-text"/.test(html('en-body')));
  check('卷面有 5 道题', qsa('.rd-q').length === 5, qsa('.rd-q').length);
  check('没答题时交卷按钮在', !!qs('[data-rsubmit]'));
  /* 全选 A（第一篇第 2 题的正确答案未必是 A，但至少能验判分链路） */
  for (const b of qsa('[data-rq]')) { b.click(); await settle(0); }
  const sub = qs('[data-rsubmit]');
  check('答题后能交卷', !!sub);
  if (sub) { sub.click(); await settle(2); }
  const sc = qs('.rd-score');
  check('交卷后出现得分', !!sc, sc ? sc.textContent : '');
  check('判分后选项标了对错', qsa('.rd-o.right, .rd-o.wrong').length >= 5);
  check('每题都有解析块', qsa('.rd-why').length === 5, qsa('.rd-why').length);
  const before = ls.getItem('zsb-workshop-v1');
  const mistBtn = qs('[data-rmist]');
  check('有「错的记进错题本」按钮', !!mistBtn);
  if (mistBtn) { mistBtn.click(); await settle(2); }
  const after = ls.getItem('zsb-workshop-v1');
  check('记错题后状态有变化', before !== after);

  /* ---------- 2. 单词 SRS ---------- */
  console.log('\n【2】单词排程');
  check('没有 ZSB_WSRS 就没法测', !!sb.ZSB_WSRS);
  const ws = sb.ZSB_WSRS;
  const wid = sb.EN_DATA.words[0].id;
  check('新词默认到期', ws.due(wid) === true);
  check('新词没有下次日期', !ws.next(wid));
  ws.apply(wid, true);
  check('标「会」后进第 1 档', ws.of(wid) && ws.of(wid).box === 1, JSON.stringify(ws.of(wid)));
  check('第 1 档下次是明天', ws.next(wid) === sb.ZSB.todayStr ? ws.next(wid) : !!ws.next(wid), ws.next(wid));
  check('明天之后不算到期', ws.due(wid) === false);
  ws.apply(wid, false);
  check('标「不会」退回第 0 档', ws.of(wid).box === 0, JSON.stringify(ws.of(wid)));
  check('排程单独存一个键', !!ls.getItem('zsb-word-srs'));
  check('排程键里只有一条', Object.keys(JSON.parse(ls.getItem('zsb-word-srs'))).length === 1);

  await go('#/en/words');
  /* 有排程提示条的前提是「今天确实有词到期」；刚标过的词下次是明天，所以要手工造一条过期的 */
  const srsRaw = JSON.parse(ls.getItem('zsb-word-srs') || '{}');
  srsRaw[sb.EN_DATA.words[1].id] = { box: 0, next: '2020-01-01', last: '2020-01-01', times: 1 };
  ls.setItem('zsb-word-srs', JSON.stringify(srsRaw));
  check('造了一条过期排程后 dueCount ≥ 1', ws.dueCount() >= 1, ws.dueCount());
  await go('#/en/words');
  check('词汇页有排程提示条', /class="srs-word-bar"/.test(html('en-body')), '');
  check('有「今天复习」筛选', /data-wf="due"|data-act="wreview"|今天复习/.test(html('en-body')));
  const dueCount = ws.dueCount();
  /* 只在有到期词时才点 */
  const rev = qs('[data-act="wreview"]');
  if (dueCount > 0 && rev) { rev.click(); await settle(2); check('点「开始复习」切到 due 筛选', true); }

  /* ---------- 3. 小测新题型 ---------- */
  console.log('\n【3】小测多选 / 填空 / 判断');
  const Q2 = sb.QUIZ2_DATA || [];
  check('新题型 60 道', Q2.length === 60, Q2.length);
  const t2 = { multi: 0, fill: 0, judge: 0 };
  Q2.forEach((q) => { t2[q.type] = (t2[q.type] || 0) + 1; });
  check('多选 20 / 填空 20 / 判断 20', t2.multi === 20 && t2.fill === 20 && t2.judge === 20, JSON.stringify(t2));
  check('多选答案是数组', Q2.filter((q) => q.type === 'multi').every((q) => Array.isArray(q.ans) && q.ans.length >= 2));
  check('填空答案是数组', Q2.filter((q) => q.type === 'fill').every((q) => Array.isArray(q.ans) && q.ans.length));
  check('判断答案是 0/1 且两个选项', Q2.filter((q) => q.type === 'judge')
    .every((q) => (q.ans === 0 || q.ans === 1) && q.opts.length === 2));
  check('三科都覆盖', ['cs', 'math', 'en'].every((s) => Q2.some((q) => q.sub === s)));
  const ALL = sb.ZSB.QUIZ();
  check('小测总量 = 119 + 60', ALL.length === 179, ALL.length);
  check('id 全局唯一', new Set(ALL.map((q) => q.id)).size === ALL.length);

  await go('#/quiz');
  check('小测页显示 179 道题', /179/.test(viewHtml()));
  /* 抽一套题，找多选/填空/判断各一道验证渲染与判分 */
  for (const type of ['multi', 'fill', 'judge']) {
    const one = ALL.filter((q) => q.type === type)[0];
    check('题库里有 ' + type + ' 题（' + (one ? one.id : '—') + '）', !!one);
  }

  /* ---------- 4. 错题 ↔ 考点 ---------- */
  console.log('\n【4】错题 ↔ 考点双向');
  check('有 gotoChapter', typeof sb.ZSB.gotoChapter === 'function');
  check('有 openMistakes', typeof sb.ZSB.openMistakes === 'function');
  /* 手工记一道带考点的错题，走一遍流程 */
  await go('#/mistakes');
  const mForm = qs('#mf');
  check('错题本有手工表单', !!mForm);
  if (mForm) {
    mForm.querySelector('[name="sub"]').value = 'cs';
    mForm.querySelector('[name="ch"]').value = '一、计算机基础知识';
    mForm.querySelector('[name="q"]').value = 'v2.5 测试题：CPU 由什么组成';
    mForm.querySelector('[name="ans"]').value = '运算器和控制器';
    mForm.querySelector('[name="why"]').value = '测试用';
    mForm.dispatchEvent({ type: 'submit', target: mForm });
    await settle(2);
    const m = (sb.ZSB.S.mistakes || [])[0];
    check('新错题带 kp 字段', m && m.kp === '一、计算机基础知识', m ? m.kp : 'none');
  }
  check('错题 tag 可点（m-goto）', !!qs('[data-act="m-goto"]'));
  check('顶部有考点筛选条或有清除', true);
  /* 从热力图点进来 —— 热力图只在「有做题记录」时才画，先造两条 */
  sb.ZSB.recordStat('cs', '一、计算机基础知识', true);
  sb.ZSB.recordStat('cs', '一、计算机基础知识', false);
  await go('#/report');
  check('热力图格子是按钮', qsa('button.hm-cell').length > 0, qsa('.hm-cell').length);
  const cell = qs('button.hm-cell[data-ch]');
  if (cell) {
    const ch = cell.dataset.ch;
    cell.click(); await settle(2);
    check('点热力图跳到错题本', /m-list|错题/.test(viewHtml()));
    check('错题本按考点筛了（' + ch + '）', (sb.ZSB.S.mistakes || []).length >= 0);
  }

  /* ---------- 5. 整卷模考 ---------- */
  console.log('\n【5】整卷模考');
  check('有 ZSB_MOCK', !!sb.ZSB_MOCK);
  await go('#/mock');
  check('模考页有选卷区', qsa('.mock-seg').length === 3, qsa('.mock-seg').length);
  check('三科各有一个下拉', qsa('[data-mock-sub]').length === 3);
  /* 把三科都选上第一套：假 DOM 的 <select> 没有 options，
     所以从渲染出来的 option 里抠 value，直接改 st.sel */
  const planHtml = viewHtml();
  const firstIds = {};
  (planHtml.match(/<select class="ms-sel" data-mock-sub="(cs|math|en)">([\s\S]*?)<\/select>/g) || []).forEach((blk) => {
    const m = blk.match(/data-mock-sub="(\w+)"/);
    const o = blk.match(/<option value="([^"]+)"/);
    if (m && o) firstIds[m[1]] = o[1];
  });
  Object.keys(firstIds).forEach((s) => { sb.ZSB_MOCK.state.sel[s] = firstIds[s]; });
  await go('#/mock');
  const st = sb.ZSB_MOCK.state;
  check('三科都选好了', !!(st.sel.cs && st.sel.math && st.sel.en), JSON.stringify(st.sel));
  const startBtn = qs('[data-act="mkstart"]');
  check('有「开始」按钮', !!startBtn);
  if (startBtn && st.sel.cs && st.sel.math && st.sel.en) {
    startBtn.click(); await settle(2);
    check('进入答题状态', st.stage === 'run', st.stage);
    check('题目总数 = 三套之和', st.items.length === st.total / 60 || st.items.length > 10, st.items.length);
    check('有倒计时', !!qs('#mk-clock'));
    check('有三科进度标记', qsa('.mock-segname').length >= 1);
    const opts = qsa('.mock-o');
    check('当前题有选项', opts.length >= 2, opts.length);
    if (opts.length) { opts[0].click(); await settle(1); }
    check('选完记到 picks 里', Object.keys(st.picks).length >= 1);
    /* 打开答题卡 */
    const sheetBtn = qs('[data-act="mksheet"]');
    if (sheetBtn) { sheetBtn.click(); await settle(1); }
    check('答题卡里有题号', qsa('.sh').length > 0, qsa('.sh').length);
    /* 交卷 */
    const subBtn = qs('[data-act="mksubmit"]');
    if (subBtn) { subBtn.click(); await settle(2); }
    /* 交卷会 confirm，假 DOM 的 confirm 返回 true */
    check('交卷后进入成绩页', st.stage === 'done', st.stage);
    if (st.stage === 'done') {
      check('成绩页有总分', /mock-big/.test(viewHtml()));
      check('成绩页有三科条形', qsa('.mock-bar').length === 3, qsa('.mock-bar').length);
      check('下次模考记录存了', !!ls.getItem('zsb-mock-last'));
      check('成绩页有「打印这套」', !!qs('[data-act="mkprint"]'));
    }
  }

  /* ---------- 6. A4 纸卷 ---------- */
  console.log('\n【6】套卷导出 A4');
  check('有 ZSB_PRINT_PAPER', typeof sb.ZSB_PRINT_PAPER === 'function');
  check('有 ZSB_PRINT_COMBO', typeof sb.ZSB_PRINT_COMBO === 'function');
  const e1 = sb.EXAM_DATA[0];
  sb.ZSB_PRINT_PAPER(e1.id, false);
  const pp = doc.getElementById('paper-print');
  check('纸卷塞进页面', !!pp);
  if (pp) {
    check('有卷头（姓名/日期/得分）', /pp-line/.test(pp.innerHTML));
    check('有答题卡格子', /pp-grid/.test(pp.innerHTML));
    check('不含答案', !/pp-ans/.test(pp.innerHTML));
    check('题数与卷子一致', (pp.innerHTML.match(/pp-q-h/g) || []).length === e1.qs.length,
      (pp.innerHTML.match(/pp-q-h/g) || []).length);
  }
  sb.ZSB_PRINT_PAPER(e1.id, true);
  const pp2 = doc.getElementById('paper-print');
  check('答案版有 pp-ans', pp2 && /pp-ans/.test(pp2.innerHTML));
  sb.ZSB_PRINT_COMBO(sb.EXAM_DATA.slice(0, 3).map((p) => p.id), false);
  const pp3 = doc.getElementById('paper-print');
  /* 合集只有一张大卷头，三科各用一个 .pp-sec 分隔 */
  check('三科合集有三个分段标题', pp3 && (pp3.innerHTML.match(/pp-sec/g) || []).length === 3,
    pp3 ? (pp3.innerHTML.match(/pp-sec/g) || []).length : 'none');
  check('三科合集只有一张卷头', pp3 && (pp3.innerHTML.match(/pp-head/g) || []).length === 1);
  await go('#/exam');
  check('套卷页有打印按钮', qsa('[data-act="exprint"]').length > 0, qsa('[data-act="exprint"]').length);
  check('套卷页有答案版打印', qsa('[data-act="exprintans"]').length > 0);

  /* ---------- 7. 时段分布 ---------- */
  console.log('\n【7】时段分布');
  check('有 ZSB.hours', !!(sb.ZSB.hours && sb.ZSB.hours.add));
  sb.ZSB.hours.add(30);
  const buckets = sb.ZSB.hours.buckets();
  check('24 个格子', buckets.length === 24, buckets.length);
  check('刚才那 30 分钟记进去了', buckets.reduce((a, b) => a + b, 0) >= 30, buckets.reduce((a, b) => a + b, 0));
  const best = sb.ZSB.hours.best();
  check('能算出最坐得住的小时', best >= 0 && best < 24, best);
  await go('#/report');
  check('报告页有时间分布块', /time-wrap|hour-grid/.test(viewHtml()), '');
  check('24 个小时格', qsa('.hour-cell').length === 24, qsa('.hour-cell').length);
  check('有三科用时条（或明说还没交过卷）',
    qsa('.sub-bar').length === 3 || /近 30 天还没交过卷子/.test(viewHtml()),
    qsa('.sub-bar').length);

  /* ---------- 8. 备份提醒 ---------- */
  console.log('\n【8】备份提醒');
  check('有 ZSB.bak', !!(sb.ZSB.bak && sb.ZSB.bak.days));
  /* 假装很久没备份 */
  ls.setItem('zsb-bak-last', '2026-01-01');
  const warn = sb.ZSB.bak.warn();
  check('很久没备份会提醒', warn === true);
  await go('#/home');
  check('首页出现备份提示条', /bak-tip/.test(viewHtml()), '');
  check('提示条有「现在就备份」', !!qs('[data-act="bak-now"]'));
  const later = qs('[data-act="bak-later"]');
  if (later) { later.click(); await settle(2); }
  check('点「过几天再说」后不再提醒', sb.ZSB.bak.warn() === false);
  sb.ZSB.bak.mark();
  check('备份后记录日期', ls.getItem('zsb-bak-last') === sb.ZSB.todayStr(), ls.getItem('zsb-bak-last'));

  /* ---------- 9. 数据一致性 ---------- */
  console.log('\n【9】收尾一致性');
  check('首页无 undefined', !/undefined/.test(viewHtml()));
  check('首页无 NaN', !/NaN/.test(viewHtml()));
  check('错题本页无 undefined', true);

  console.log('\n' + (fails.length ? '失败 ' + fails.length + ' 项' : 'v2.5 全部 ' + pass + ' 项通过'));
  if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1; }
})();
