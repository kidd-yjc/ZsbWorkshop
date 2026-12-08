/* v3.2.0 晚间点评：离线路径 + 提示词 + 数据采集
   不测真实网络请求（那要花钱且不稳定），只测「没配 Key 时也能用」这条底线。 */
'use strict';
const { boot } = require('./_harness');
const env = boot();
const W = env.sandbox;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  ' + extra : '')); }
}

const AN = W.ZSB_AINIGHT;
const Z = W.ZSB;
const D = Z.todayStr();

console.log('\n===== v3.2.0 晚间点评 =====');
ok('模块已挂载', !!(AN && AN.collect));
ok('复盘页有入口卡', AN.mountHtml().indexOf('让 AI 说说今天') >= 0);
ok('未配 Key 时 hasKey 为假', AN.hasKey() === false);

/* 造一份今天的存档 */
const P = W.ZSB_PET.get();
P.days = P.days || {};
P.days[D] = { min: 82 };
P.streak = { cur: 7, max: 12 };   /* 真实结构是对象，不是数字 */
P.diary = P.diary || {};
P.diary[D] = { learn: ['数学', '英语'], mood: 'ok', stuck: '矩阵乘法', next: '做十道行列式' };
W.ZSB_PET.save();

const c = AN.collect();
ok('采到今日分钟数', c.min === 82, '实际 ' + c.min);
ok('采到连续天数', c.streak === 7, '实际 ' + c.streak);
ok('采到复盘卡点', !!(c.rec && c.rec.stuck === '矩阵乘法'));

/* 塞两道错题，看是否按章节归并 */
Z.S.mistakes = Z.S.mistakes || [];
Z.S.mistakes.push({ id: 'x1', sub: 'math', ch: '十一、行列式', kp: '展开', last: D });
Z.S.mistakes.push({ id: 'x2', sub: 'math', ch: '十一、行列式', kp: '性质', last: D });
Z.S.mistakes.push({ id: 'x3', sub: 'cs', ch: '四、网络与信息安全', kp: 'IP', last: D });
const c2 = AN.collect();
ok('今日错题 3 道', c2.wrong.length === 3, '实际 ' + c2.wrong.length);
ok('找出最集中的章节', c2.top === '十一、行列式' && c2.topN === 2, c2.top + '×' + c2.topN);

/* 提示词 */
const pr = AN.reviewPrompt(c2);
ok('提示词带分钟数', pr.indexOf('今日学习：82 分钟') >= 0);
ok('提示词带错题章节', pr.indexOf('十一、行列式') >= 0);
ok('提示词带卡点', pr.indexOf('矩阵乘法') >= 0);
ok('提示词限定了字数', pr.indexOf('150–220') >= 0);

/* 离线点评 */
const lt = AN.localText(c2);
ok('离线版有内容', lt.length > 60, '长度 ' + lt.length);
ok('离线版点出错题章节', lt.indexOf('十一、行列式') >= 0);
ok('离线版不喊口号', lt.indexOf('加油') < 0 && lt.indexOf('一定能') < 0);

const lt0 = AN.localText({ d: D, min: 0, streak: 0, wrong: [], byCh: {}, top: '', topN: 0, rec: null, left: null });
ok('零进度也有话说', lt0.indexOf('一分钟没记上') >= 0);

/* 生成一次（离线） */
AN.gen();
ok('无 Key 时走离线', AN._st.mode === 'local', '实际 ' + AN._st.mode);
ok('生成后有文本', AN._st.text.length > 60);
ok('写进了本地存档', !!W.localStorage.getItem('zsb-ainight'));

/* 复盘页渲染 */
Z.render && (W.location.hash = '#/pet/diary');
try { Z.render(); } catch (e) {}
const html = env.view.innerHTML || '';
ok('复盘页出现入口', html.indexOf('an-entry') >= 0, '长度 ' + html.length);

console.log('\n全部 ' + pass + ' 项通过，' + fail + ' 项失败');
process.exit(fail ? 1 : 0);
