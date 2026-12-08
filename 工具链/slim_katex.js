/* 精简本地 KaTeX 资源：CSS 只保留 woff2 字体引用，删掉 woff/ttf 回落文件。
   理由：woff2 已被 2016 年以后的所有 WebView / Safari / Chrome 支持，
   站点定位是手机 + 现代浏览器，保留三套字体白占 876KB。
   用法： node _tools/slim_katex.js */
const fs = require('fs');
const path = require('path');

const BASE_DIR = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
const DIR = path.resolve(BASE_DIR, SITE, 'assets', 'katex');
const CSS = path.join(DIR, 'katex.min.css');

let css = fs.readFileSync(CSS, 'utf8');
const before = css.length;

// 把 ",url(fonts/X.woff) format("woff"),url(fonts/X.ttf) format("truetype")" 整段删掉
css = css.replace(/,\s*url\(fonts\/[A-Za-z0-9_-]+\.woff\)\s*format\("woff"\),\s*url\(fonts\/[A-Za-z0-9_-]+\.ttf\)\s*format\("truetype"\)/g, '');
// 兜底：万一个别条目顺序不同，单独清理裸的 woff / ttf 引用
css = css.replace(/,\s*url\(fonts\/[A-Za-z0-9_-]+\.(woff|ttf)\)\s*format\("(woff|truetype)"\)/g, '');

fs.writeFileSync(CSS, css);
console.log('katex.min.css: ' + before + ' -> ' + css.length + ' 字节');

const fontsDir = path.join(DIR, 'fonts');
let removed = 0, kept = 0, freed = 0;
for (const f of fs.readdirSync(fontsDir)) {
  if (/\.(woff|ttf)$/i.test(f)) {
    freed += fs.statSync(path.join(fontsDir, f)).size;
    fs.unlinkSync(path.join(fontsDir, f));
    removed++;
  } else {
    kept++;
  }
}
console.log('字体：保留 ' + kept + ' 个 woff2，删除 ' + removed + ' 个 woff/ttf，释放 ' + Math.round(freed / 1024) + ' KB');

// 校验：CSS 里不能再出现 woff/ttf 引用
const left = css.match(/url\(fonts\/[^)]+\.(woff|ttf)\)/g);
if (left) {
  console.log('!! CSS 里仍有未清理的引用：' + left.join(', '));
  process.exitCode = 1;
} else {
  console.log('校验通过：CSS 内字体引用已全部为 woff2。');
}
