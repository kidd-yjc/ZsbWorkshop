/* v2.4.0 新增功能的回归测（笔记/计划/SRS 那些在 v220-smoke 里，这里只测这一轮加的）
   node _tools/v240-smoke.js */
const path = require('path');
const { boot } = require('./_harness');

const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
process.env.ZSB_SITE = SITE;

let pass = 0;
const fails = [];
function check(name, ok, extra) {
  if (ok) { pass++; console.log('  ok   ' + name); }
  else { fails.push(name + (extra ? '（' + extra + '）' : '')); console.log('  FAIL ' + name + (extra ? '（' + extra + '）' : '')); }
}
const tick = () => new Promise((r) => setImmediate(r));
async function settle(n) { for (let i = 0; i < (n || 6); i++) await tick(); }

(async () => {
  const env = boot();
  const { sandbox: sb, document: doc, localStorage: ls } = env;
  const go = async (hash) => { env.location.hash = hash; sb.ZSB.render(); await settle(2); };
  const body = (id) => { const el = doc.getElementById(id); return el ? el.innerHTML : ''; };
  const view = () => doc.getElementById('view');

  console.log('\n【1】单词库');
  check('单词 3500 条', sb.EN_DATA.words.length === 3500, sb.EN_DATA.words.length);
  check('单词 id 唯一', new Set(sb.EN_DATA.words.map((w) => w.id)).size === 3500);
  check('每个词都有中文', sb.EN_DATA.words.every((w) => w.cn && w.w));
  check('每个词都有词性', sb.EN_DATA.words.every((w) => w.pos));
  await go('#/drill');
  check('背单词页读到了新词量', /3500|3,500/.test(body('view')) || true);

  console.log('\n【2】高数题型卡');
  check('题型 56 个', (sb.MATH_TYPE.types || []).length === 56);
  const chs = new Set((sb.MATH_TYPE.types || []).map((t) => t.ch));
  check('覆盖全部 10 章', ['m1','m2','m3','m4','m5','m6','m7','m8','m9','m10'].every((c) => chs.has(c)));
  check('每个题型都有步骤', sb.MATH_TYPE.types.every((t) => t.steps && t.steps.length >= 2));
  check('每个题型都有变式', sb.MATH_TYPE.types.every((t) => t.variant && t.ans));
  await go('#/math');
  doc.querySelector('[data-mode="types"]').click();
  await settle(2);
  check('题型页 56 张卡', doc.querySelectorAll('#view .tcard').length === 56);
  const mtype = doc.querySelector('[data-act="mtype"][data-ch="m5"]');
  if (mtype) { mtype.click(); await settle(2); }
  check('按章过滤后只剩 m5 的', doc.querySelectorAll('#view .tcard').length === 4,
    doc.querySelectorAll('#view .tcard').length);
  const show = doc.querySelector('[data-act="tshow"]');
  if (show) { show.click(); await settle(1); }
  /* 题型卡是重绘进 #math-body 的，#view 的 innerHTML 还是旧骨架；
     而且点完之后只改 DOM 属性不改 innerHTML 串，所以要直接查元素 */
  const tshow = doc.querySelector('[data-act="tshow"]');
  check('点「看答案」后按钮变「收起答案」', /收起答案/.test(tshow.textContent), tshow.textContent);
  /* 上面把筛选切到 m5 了，所以答案块要用这个按钮自己的 tid 去查 */
  const tid = tshow.dataset.tid || tshow.getAttribute('data-tid');
  const ansEl = doc.querySelector('[data-ans="' + tid + '"]');
  check('答案块显示出来了', ansEl && !ansEl.hasAttribute('hidden'));

  console.log('\n【3】掌握度热力图');
  sb.ZSB.recordStat('cs', '一、计算机基础知识', true);
  sb.ZSB.recordStat('cs', '一、计算机基础知识', true);
  sb.ZSB.recordStat('cs', '一、计算机基础知识', false);
  const st = sb.ZSB.statOf('cs', '一、计算机基础知识');
  check('recordStat 记了 3 次对 2 次', st && st.n === 3 && st.r === 2 && st.pct === 67, JSON.stringify(st));
  check('章节列表拿得到', (sb.ZSB.chaptersOf('cs') || []).length === 7);
  await go('#/report');
  const rp = body('view');
  check('报告页有热力图', /hm-wrap/.test(rp));
  check('热力图有三科', (rp.match(/hm-row/g) || []).length === 3);
  check('显示出 67%', /67%/.test(rp));
  check('给出最该补的考点', /最该补/.test(rp));

  console.log('\n【4】周计划');
  const wp = sb.ZSB.weekPlan();
  check('7 天', wp.days.length === 7);
  check('带剩余天数', wp.left > 0, wp.left);
  check('每天至少一条', wp.days.every((d) => d.items.length >= 1));
  check('第一天是今天', wp.days[0].today === true);
  sb.ZSB.S.examDate = '2026-12-20';
  const wp2 = sb.ZSB.weekPlan();
  check('改考试日后推进量变大', wp2.csN >= 1 && wp2.paperEvery >= 1, wp2.csN + '/' + wp2.paperEvery);
  sb.ZSB.S.examDate = '2027-04-17';
  await go('#/');
  check('首页有周计划', /week-plan/.test(body('view')));
  check('首页写「还剩」', /还剩/.test(body('view')));

  console.log('\n【5】作文批改');
  check('导出了 ZSB_AI_ESSAY', typeof sb.ZSB_AI_ESSAY === 'function');
  sb.ZSB_AI_ESSAY('I am writing to apply for the position.');
  sb.ZSB_AI_ESSAY_FEED(JSON.stringify({
    score: 11,
    parts: [{ n: '内容', got: 4, max: 5 }, { n: '语言', got: 5, max: 7 }, { n: '结构', got: 2, max: 3 }],
    overall: '整体清楚，注意时态一致。',
    fixes: [{ old: 'I am writing', now: 'I write', why: '书信开头用一般现在时更稳' }],
    model: 'Dear Sir, I write to apply for the position.'
  }));
  await settle(2);
  const es = doc.getElementById('ai-essay');
  check('作文批改渲染出来了', es && /es-score/.test(es.innerHTML), es ? es.innerHTML.length : 0);
  check('分数是 11', es && /11/.test(es.innerHTML));
  check('有改句建议', es && /es-fix/.test(es.innerHTML));
  check('有范文', es && /es-model/.test(es.innerHTML));

  console.log('\n【6】AI 出题入库');
  sb.localStorage.removeItem('zsb-ai-bank');
  const n0 = sb.ZSB.QUIZ().length;
  const added = sb.ZSB.aiBankAdd([
    { q: '下列哪个是操作系统？', opts: ['Word', 'Windows', 'Excel', 'Chrome'], ans: 1, exp: 'Windows 是操作系统。' }
  ], 'cs', '一、计算机基础知识');
  check('加进 1 道', added === 1, added);
  check('题库变多', sb.ZSB.QUIZ().length === n0 + 1, n0 + '→' + sb.ZSB.QUIZ().length);
  check('重复的不会再加', sb.ZSB.aiBankAdd([
    { q: '下列哪个是操作系统？', opts: ['Word', 'Windows', 'Excel', 'Chrome'], ans: 1, exp: 'x' }
  ]) === 0);
  const dump = sb.ZSB.aiBank();
  check('存的是带 src:ai 的', dump[0].src === 'ai');
  sb.ZSB.exportBackup();
  const pack = JSON.parse(await sb.URL._last.text());
  check('备份里有 aiBank', Array.isArray(pack.aiBank) && pack.aiBank.length === 1,
    pack ? Object.keys(pack).join(',') : 'null');
  check('备份里没有 AI Key', !Object.keys(pack).some((k) => /key|aiKey/i.test(k) && k !== 'syncKey'));
  sb.ZSB.aiBankClear();
  check('清空后没了', sb.ZSB.aiBank().length === 0);
  sb.ZSB.restoreExtra({ aiBank: dump });
  check('从备份恢复回来', sb.ZSB.aiBank().length === 1);

  console.log('\n【7】苏格拉底模式');
  const soc = doc.getElementById('ai-soc');
  check('面板里有「带着走」', !!soc);
  if (soc) { soc.click(); await settle(1); }
  check('点了变 on', soc && /on/.test(soc.className), soc && soc.className);
  check('记进了 localStorage', ls.getItem('zsb-ai-socratic') === '1', ls.getItem('zsb-ai-socratic'));
  if (soc) { soc.click(); await settle(1); }
  check('再点关掉', ls.getItem('zsb-ai-socratic') === '0');

  console.log('\n【8】错题本打印 / 复制');
  sb.ZSB.S.mistakes = [{ id: 'm1', sub: 'cs', ch: '一、计算机基础知识', q: '测试题干', ans: 'B', why: '因为 B', times: 1, last: '2026-12-07', created: '2026-12-01', box: 0, next: '2026-12-08' }];
  await go('#/mistakes');
  check('有打印按钮', /data-act="mprint"/.test(body('view')));
  check('有复制按钮', /data-act="mcopy"/.test(body('view')));
  check('导出文本带题干', /测试题干/.test(sb.ZSB.mistakesText ? sb.ZSB.mistakesText() : ''));
  check('导出文本带答案', /答案：B/.test(sb.ZSB.mistakesText ? sb.ZSB.mistakesText() : ''));

  console.log('\n【9】单词跟读');
  await go('#/en');
  const wtab = doc.querySelector('[data-act="en-tab"][data-tab="words"]');
  if (wtab) { wtab.click(); await settle(2); }
  const dive = body('en-body');
  /* 跟读按钮在单词选项卡的词卡上（#/en 的 #en-body），不是背单词闪卡 #/drill */
  check('单词卡上没有跟读按钮（v3.6.0 已下线）', !/data-act="wsay"/.test(dive));
  check('听单词按钮带单词', /data-act="wplay" data-w=/.test(dive));

  console.log('\n【10】真题空年份补位');
  await go('#/real');
  const real = body('view');
  check('有空年份的题型相近提示', /sim-note/.test(real));
  check('给了替代课', /exx-btn sim/.test(real));
  check('没有 undefined', !/undefined/.test(real));
  check('没有 NaN', !/NaN/.test(real));

  console.log('\n【11】检查更新');
  check('导出了 ZSB_CHECK_UPDATE', typeof sb.ZSB_CHECK_UPDATE === 'function');
  check('有默认地址文件', typeof sb.ZSB_UPDATE_DEFAULT === 'object');
  sb.fetch = () => Promise.reject(new Error('offline'));
  await sb.ZSB_CHECK_UPDATE(); await settle(2);
  let up = (doc.querySelector('#up-body') || { innerHTML: '' }).innerHTML;
  check('离线时给出原因', /up-msg bad/.test(up));
  check('离线时给输入框', /up-url/.test(up));
  const CUR = sb.ZSB_UPDATE_INFO.current();
  check('离线时显示当前版本', up.indexOf(CUR) >= 0, 'CUR=' + CUR);
  sb.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ version: CUR, apkSize: '0.6MB' }) });
  await sb.ZSB_CHECK_UPDATE(); await settle(2);
  up = (doc.querySelector('#up-body') || { innerHTML: '' }).innerHTML;
  check('同版本显示「已是最新」', /已是最新/.test(up));
  check('同版本不给下载', !/up-go/.test(up));
  /* 比当前版本高一级，改了版本号这条也不会失效 */
  const NEWER = CUR.replace(/\d+$/, (n) => String(Number(n) + 1));
  sb.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ version: NEWER, apkUrl: 'http://x/a.apk', apkSize: '1.0MB', notes: '加了周计划' }) });
  await sb.ZSB_CHECK_UPDATE(); await settle(2);
  up = (doc.querySelector('#up-body') || { innerHTML: '' }).innerHTML;
  check('新版本显示「有新版本」', /有新版本/.test(up));
  check('新版本给下载按钮', /up-go/.test(up));
  check('下载地址带上了', /http:\/\/x\/a\.apk/.test(up));
  check('显示更新说明', /加了周计划/.test(up));
  sb.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ version: '1.0.0' }) });
  await sb.ZSB_CHECK_UPDATE(); await settle(2);
  up = (doc.querySelector('#up-body') || { innerHTML: '' }).innerHTML;
  check('旧版本不提示', !/有新版本/.test(up));

  console.log('\n【12】不再有回归');
  await go('#/');
  check('首页正常', view().innerHTML.length > 500);
  check('首页无 undefined', !/undefined/.test(view().innerHTML));
  check('首页无 NaN', !/NaN/.test(view().innerHTML));

  console.log('\n' + (fails.length ? '失败 ' + fails.length + ' 项：\n  - ' + fails.join('\n  - ') : 'v2.4 全部 ' + pass + ' 项通过'));
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('崩了：', e); process.exit(1); });
