/* 把 KaTeX 0.16.11 的运行时文件抓到 assets/katex/ 下，供离线使用。
   用法： node _tools/fetch_katex.js [站点目录]
   只抓 css / js / 字体，不抓文档与源码。 */
const https = require('https');
const fs = require('fs');
const path = require('path');

const BASE_DIR = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
const SITE_ROOT = path.resolve(BASE_DIR, SITE);
const OUT = path.join(SITE_ROOT, 'assets', 'katex');

const REMOTE = 'https://fastly.jsdelivr.net/npm/katex@0.16.11/dist/';

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return get(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode + ' ' + url));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

function save(rel, buf) {
  const dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  console.log('  ' + rel + '  ' + buf.length + ' B');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  console.log('下载核心文件…');
  const css = await get(REMOTE + 'katex.min.css');
  save('katex.min.css', css);
  save('katex.min.js', await get(REMOTE + 'katex.min.js'));
  save('auto-render.min.js', await get(REMOTE + 'contrib/auto-render.min.js'));

  // 从 css 里抽出所有 url(fonts/xxx) 引用
  const text = css.toString('utf8');
  const fonts = new Set();
  const re = /url\((fonts\/[^)]+?)\)/g;
  let m;
  while ((m = re.exec(text))) {
    let f = m[1].replace(/['"]/g, '');
    if (!/\.(woff2|woff|ttf)$/.test(f)) continue;
    fonts.add(f);
  }
  console.log('字体共 ' + fonts.size + ' 个，开始下载…');
  for (const f of fonts) {
    try {
      save(f, await get(REMOTE + f));
    } catch (e) {
      console.log('  !! 跳过 ' + f + '：' + e.message);
    }
  }
  console.log('完成，输出目录：' + OUT);
})().catch((e) => {
  console.error('失败：' + e.message);
  process.exitCode = 1;
});
