// 用本机 Chrome 无头截屏，检查页面观感。用法：
//   node _tools/shot.js <路由hash> <输出png> [宽] [高]
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SITE = process.env.ZSB_SITE || '升本工坊-v3.0.0';
const root = path.resolve(__dirname, '..', SITE);
const hash = process.argv[2] || '#/home';
const out = path.resolve(__dirname, '..', '_shots', process.argv[3] || 'shot.png');
const W = process.argv[4] || '1280', H = process.argv[5] || '900';
fs.mkdirSync(path.dirname(out), { recursive: true });
const url = 'file:///' + root.replace(/\\/g, '/') + '/index.html' + hash;
execFileSync(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--virtual-time-budget=4000',
  '--window-size=' + W + ',' + H,
  '--screenshot=' + out,
  '--allow-file-access-from-files',
  url
], { stdio: 'pipe', timeout: 90000 });
console.log('OK', out, fs.existsSync(out) ? fs.statSync(out).size : 0);
