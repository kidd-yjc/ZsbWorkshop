/* 给 js/data-quiz.js 的每道题补一个 ch（章节）字段，热力图要按章节统计正确率。
   章节名沿用 data-exam.js 里已经在用的中文名，两边能对上。
   跑法：node _tools/add_quiz_ch.js [--dry] */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, SITE, 'js', 'data-quiz.js');
const DRY = process.argv.includes('--dry');

const CS = {
  A: '一、计算机基础知识',
  B: '二、计算机软硬件基础',
  C: '三、办公自动化',
  D: '四、网络与信息安全',
  E: '五、算法与程序设计',
  F: '六、数据库技术',
  G: '七、计算机新技术'
};
const MA = {
  A: '一、函数、极限与连续',
  B: '二、一元函数微分学',
  C: '三、导数的应用',
  D: '四、不定积分',
  E: '五、定积分及其应用',
  F: '六、微分方程',
  G: '七、向量代数与空间解析几何',
  H: '八、多元函数微分学',
  I: '九、二重积分',
  J: '十、无穷级数'
};

/* 逐题指定，比关键词猜可靠。键是题号，值是上面那张表里的字母。 */
const MAP = {
  q01:'A', q02:'A', q03:'B', q04:'A', q05:'C', q06:'C', q07:'C', q08:'D',
  q09:'D', q10:'E', q11:'F', q12:'G',
  q31:'A', q32:'A', q33:'A', q34:'A', q35:'A', q36:'A',
  q37:'B', q38:'B', q39:'B', q40:'B', q41:'B', q42:'B', q43:'B',
  q44:'C', q45:'C', q46:'C', q47:'C', q48:'C', q60:'C',
  q49:'D', q50:'D', q51:'D', q52:'D', q53:'D', q54:'D', q55:'D', q56:'D',
  q57:'F', q58:'E', q59:'E',

  q13:'A', q14:'A', q15:'B', q16:'D', q17:'E', q18:'E', q19:'F', q20:'J', q21:'I',
  q61:'A', q62:'A', q63:'A', q64:'A', q65:'A',
  q66:'B', q67:'B', q68:'B', q69:'B', q70:'B',
  q71:'D', q72:'D', q73:'D',
  q74:'E', q75:'E', q76:'E', q77:'E',
  q78:'C', q79:'C', q80:'C', q81:'C', q89:'C',
  q82:'F', q83:'F',
  q84:'H', q85:'H',
  q86:'I',
  q87:'J', q88:'J'
};

const EN = {
  q22:'时态语态', q23:'时态语态', q24:'非谓语动词', q25:'定语从句', q26:'名词性从句',
  q27:'虚拟语气', q28:'倒装', q29:'主谓一致', q30:'非谓语动词',
  q90:'时态语态', q91:'时态语态', q92:'虚拟语气', q93:'定语从句', q94:'非谓语动词',
  q95:'倒装', q96:'主谓一致', q97:'比较结构', q98:'介词搭配',
  q99:'词汇辨析', q100:'词汇辨析', q101:'词汇辨析', q102:'词汇辨析',
  q103:'固定搭配', q104:'固定搭配', q105:'固定搭配', q106:'固定搭配',
  q107:'词形变化', q108:'词形变化', q109:'词形变化',
  q110:'冠词与限定词', q111:'情态动词', q112:'反意疑问句', q113:'状语从句',
  q114:'名词性从句', q115:'强调句', q116:'时态语态', q117:'定语从句',
  q118:'虚拟语气', q119:'倒装'
};

function pick(q) {
  const id = String(q.id || '');
  if (q.sub === 'cs') return CS[MAP[id]] || '';
  if (q.sub === 'math') return MA[MAP[id]] || '';
  return EN[id] || '';
}

const src = fs.readFileSync(FILE, 'utf8');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(src, ctx);
const list = ctx.window.QUIZ_DATA || [];

const missing = [];
list.forEach(q => {
  q.ch = pick(q);
  if (!q.ch) missing.push(q.id + ' ' + String(q.q).slice(0, 30));
});

if (missing.length) {
  console.error('这些题没分到章节，先补 MAP：\n  ' + missing.join('\n  '));
  process.exitCode = 1;
  if (DRY) process.exit(1);
}

const bySub = { cs: 0, math: 0, en: 0 };
const lines = list.map(q => {
  bySub[q.sub] = (bySub[q.sub] || 0) + 1;
  const o = {
    id: q.id, sub: q.sub, ch: q.ch, q: q.q, opts: q.opts, ans: q.ans, exp: q.exp
  };
  return JSON.stringify(o).replace(/^\{/, '{').replace(/\}$/, '}') + ',';
});

const head = '/* ===== 小测题库：' + list.length + ' 道（计算机 ' + bySub.cs + ' / 高数 ' + bySub.math +
  ' / 英语 ' + bySub.en + '）=====\n' +
  '   字段：id / sub / ch(章节，报告页热力图按这个统计) / q / opts[4] / ans(下标) / exp\n' +
  '   v2.4 起每题都带 ch；章节名与 data-exam.js 里的一致，统计时能直接合并。\n' +
  '*/\n';

const out = head + 'window.QUIZ_DATA = [\n' + lines.join('\n') + '\n];\n';

if (DRY) {
  console.log('dry: ' + list.length + ' 题，缺章节 ' + missing.length + ' 道');
} else {
  fs.writeFileSync(FILE, out, 'utf8');
  console.log('已写回 ' + FILE);
  console.log('共 ' + list.length + ' 题：计算机 ' + bySub.cs + ' / 高数 ' + bySub.math + ' / 英语 ' + bySub.en);
  const uniq = {};
  list.forEach(q => { uniq[q.sub + '|' + q.ch] = (uniq[q.sub + '|' + q.ch] || 0) + 1; });
  Object.keys(uniq).sort().forEach(k => console.log('  ' + k.replace('|', ' · ') + ' × ' + uniq[k]));
}
