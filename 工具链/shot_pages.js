/* 用无头 Chrome 给关键页面截图：node _tools/shot_pages.js */
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SITE = process.env.ZSB_SITE || '升本工坊-v3.0.0';
const OUT = path.join(ROOT, '_shots');
if(!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const pages = process.argv.slice(2);
const list = pages.length ? pages : [
  ['en-words', '#/en/words', 1400],
  ['en-grammar', '#/en/grammar', 1500],
  ['math', '#/math', 1600],
  ['cs', '#/cs', 1500],
  ['focus', '#/focus', 900],
];
list.forEach(([name, hash, h]) => {
  const url = 'file:///' + path.join(ROOT, SITE, 'index.html').replace(/\\/g, '/') + hash;
  const png = path.join(OUT, name + '.png');
  /* 每次用新的临时 profile：上一次 Chrome 没退干净时会锁住旧目录，
     截图就静默失败（文件不存在），排查半天。 */
  const prof = path.join(OUT, '_cprof-' + process.pid + '-' + name);
  execFileSync(CHROME, ['--headless=new','--disable-gpu','--hide-scrollbars',
    '--user-data-dir=' + prof,
    '--virtual-time-budget=5000','--window-size=1280,' + h,
    '--screenshot=' + png, url], { stdio: 'ignore' });
  console.log(name, fs.statSync(png).size);
});
