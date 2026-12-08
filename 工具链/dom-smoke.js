/* 路由冒烟：不需要真浏览器，用假 DOM 把每条 hash 路由渲染一遍，检查抛错 / undefined / 空页面。
   用法：node _tools/dom-smoke.js */
'use strict';
const { boot } = require('./_harness');

const env = boot();
const { sandbox, document, location, drain, serialize } = env;
const view = document.getElementById('view');

const ROUTES = ['home','cs','math','en','mistakes','exam','real','quiz','video',
                'topics','plot','report','drill','focus','read','mock','en/read'];
const results = [];

for (const r of ROUTES) {
  try {
    location.hash = '#/' + r;
    sandbox.ZSB.render();
    drain();
    const html = serialize(view);
    const problems = [];
    if (html.length < 200) problems.push('渲染内容过短(' + html.length + ')');
    if (/undefined/.test(html)) problems.push('页面里出现 undefined');
    if (/\bNaN\b/.test(html)) problems.push('页面里出现 NaN');
    results.push({ r, ok: problems.length === 0, len: html.length, problems });
  } catch (e) {
    results.push({ r, ok: false, err: e.message, stack: String(e.stack).split('\n').slice(0, 4).join(' | ') });
  }
}

console.log('\n===== 路由冒烟 =====');
let bad = 0;
for (const x of results) {
  if (x.ok) {
    console.log('  ok   ' + x.r.padEnd(9) + '  ' + x.len + ' 字符');
  } else {
    bad++;
    console.log('  FAIL ' + x.r.padEnd(9) + '  ' + (x.err || x.problems.join('; ')));
    if (x.stack) console.log('        ' + x.stack);
  }
}
console.log(bad ? ('\n有 ' + bad + ' 个路由有问题') : '\n全部路由渲染通过');
process.exit(bad ? 1 : 0);
