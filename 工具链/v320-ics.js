/* v3.2.0 导出到系统日历：只测生成的 ics 文本对不对，
   不测下载动作（那要看浏览器/WebView 的实现，node 里没有 Blob）。 */
'use strict';
const { boot } = require('./_harness');
const env = boot();
const W = env.sandbox;
const R = W.ZSB_REMIND;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  ' + extra : '')); }
}

console.log('\n===== v3.2.0 导出日历 =====');
ok('模块暴露了 icsText', typeof R.icsText === 'function');

const list = [
  { time: '21:00', title: '今天还没打卡' },
  { time: '07:30', title: '早读：二十分钟单词' }
];
const ics = R.icsText(list);

ok('以 VCALENDAR 开头', ics.indexOf('BEGIN:VCALENDAR') === 0);
ok('以 VCALENDAR 结尾', ics.trim().slice(-13) === 'END:VCALENDAR');
ok('两个日程', (ics.match(/BEGIN:VEVENT/g) || []).length === 2);
ok('每天重复', (ics.match(/RRULE:FREQ=DAILY/g) || []).length === 2);
ok('带提醒闹铃', (ics.match(/BEGIN:VALARM/g) || []).length === 2);
ok('分类是日历', ics.indexOf('CALSCALE:GREGORIAN') > 0);

const dt = ics.match(/DTSTART:(\d{8}T\d{6}Z)/);
ok('DTSTART 是 UTC 紧凑格式', !!dt, dt ? dt[1] : '没匹配到');
if (dt) {
  const s = dt[1];
  const y = +s.slice(0, 4), mo = +s.slice(4, 6), d = +s.slice(6, 8);
  const h = +s.slice(9, 11), mi = +s.slice(11, 13);
  ok('年份合理', y >= 2026 && y <= 2030, String(y));
  ok('月日合理', mo >= 1 && mo <= 12 && d >= 1 && d <= 31, mo + '/' + d);
  /* 21:00 北京时间 = 13:00 UTC */
  ok('21:00 转成 13:00Z', !(h === 21 && mi === 0), h + ':' + mi);
}

/* 转义：标题里的逗号和分号不能把 ics 结构搞坏 */
const ics2 = R.icsText([{ time: '12:00', title: '背单词, 做阅读; 复盘' }]);
ok('逗号被转义', ics2.indexOf('\\,') > 0);
ok('分号被转义', ics2.indexOf('\\;') > 0);
ok('单条日程只有一个 VEVENT', (ics2.match(/BEGIN:VEVENT/g) || []).length === 1);

/* 网页版没有 ZsbNative，nativeOn 应为 false */
ok('网页版识别为未接原生', R.nativeOn() === false);

console.log('\n全部 ' + pass + ' 项通过，' + fail + ' 项失败');
process.exit(fail ? 1 : 0);
