/* 升本工坊 · Service Worker
   策略：HTML 走网络优先（保证更新能拿到），本地静态资源走缓存优先，
   CDN（KaTeX / 字体 / B 站）一律不拦。断网时仍可打开已缓存页面。

   v6（v2.2.0）：KaTeX 改为本地托管，SHELL 里补上 assets/katex/ 的 css、js 与 woff2 字体。
   原来 CDN 断网时高数公式全部退化，现在离线也能正常渲染。
   注意：字体有 20 个，逐个 add 而不是 addAll，个别字体 404 不会拖垮整次安装。

   v19（v3.1.0）：新增学习小屋（pet.css / data-pet.js / pet.js / assets/pet/）。
   顺手补上 data-mathtype.js —— v2.4 起 index.html 就引了它，但一直没进预缓存，
   首访即断网时「题型与例题」会缺数据。

   v20（v3.1.0 互动版）：小屋加状态台词、每日委托、备注记忆、时段调色。
   只改了 pet.js / data-pet.js / pet.css，文件清单不变，换版本号是为了让老缓存失效。

   v21（v3.2.0 时间感）：新增每日简报、复盘（diary.js）、定时提醒（remind.js）与 v32.css。 */
const VERSION = 'zsb-v49';
const CACHE = VERSION;
const SHELL = [
  './',
  './index.html',
  './css/style.css',
  './css/app-mobile.css',
  './css/v23.css',
  './css/v25.css',
  './css/v30.css',
  './css/pet.css',
  './css/v32.css',
  './css/capsule.css',
  './css/scene.css',
  './css/v36.css',
  './css/float.css',
  './css/petmsg.css',
  './js/data-cs.js',
  './js/data-math.js',
  './js/data-mathtype.js',
  './js/data-en.js',
  './js/data-quiz.js',
  './js/data-quiz2.js',
  './js/data-video.js',
  './js/data-exam.js',
  './js/data-read.js',
  './js/data-example.js',
  './js/data-extra.js',
  './js/data-pet.js',
  './js/data-quote.js',
  './js/diary.js',
  './js/data-pro.js',
  './js/proseq.js',
  './js/remind.js',
  './js/ainight.js',
  './js/capsule.js',
  './js/sync.js',
  './js/video.js',
  './js/app.js',
  './js/wdrill.js',
  './js/read.js',
  './js/mock.js',
  './js/export-paper.js',
  './js/features.js',
  './js/exam.js',
  './js/plot.js',
  './js/ai-default.js',
  './js/ai.js',
  './js/topic-video.js',
  './js/example.js',
  './js/real.js',
  './js/update.js',
  './js/update-default.js',
  './js/scene.js',
  './js/float.js',
  './js/petmsg.js',
  './js/action.js',
  './js/schedule.js',
  './js/memo.js',
  './js/pet.js',
  './css/daily.css',
  './css/entype.css',
  './css/pet2.css',
  './css/v313.css',
  './js/daily.js',
  './js/data-cs2.js',
  './js/data-cs3.js',
  './js/data-en2.js',
  './js/data-en3.js',
  './js/data-en4.js',
  './js/data-en5.js',
  './js/data-entype.js',
  './js/data-entype10.js',
  './js/data-entype11.js',
  './js/data-entype12.js',
  './js/data-entype13.js',
  './js/data-entype2.js',
  './js/data-entype3.js',
  './js/data-entype4.js',
  './js/data-entype5.js',
  './js/data-entype6.js',
  './js/data-entype7.js',
  './js/data-entype8.js',
  './js/data-entype9.js',
  './js/data-math2.js',
  './js/data-math3.js',
  './js/data-math4.js',
  './js/data-pet2.js',
  './js/data-read2.js',
  './js/data-read3.js',
  './js/entype.js',
  './js/pet2.js',
  './manifest.json',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-180.png',
  './assets/icon-maskable-512.png',
  './assets/pet/room.jpg',
  './assets/pet/form1.webp',
  './assets/pet/form2.webp',
  './assets/pet/form3.webp',
  './assets/pet/me.webp',
  /* KaTeX 本地化（v2.2.0）：核心三个文件 + 20 个 woff2 字体。
     字体也要预缓存——不缓存的话断网首次打开高数页会用系统字体顶替，
     积分号、根号、希腊字母全部错形。 */
  './assets/katex/katex.min.css',
  './assets/katex/katex.min.js',
  './assets/katex/auto-render.min.js',
  './assets/katex/fonts/KaTeX_AMS-Regular.woff2',
  './assets/katex/fonts/KaTeX_Caligraphic-Bold.woff2',
  './assets/katex/fonts/KaTeX_Caligraphic-Regular.woff2',
  './assets/katex/fonts/KaTeX_Fraktur-Bold.woff2',
  './assets/katex/fonts/KaTeX_Fraktur-Regular.woff2',
  './assets/katex/fonts/KaTeX_Main-Bold.woff2',
  './assets/katex/fonts/KaTeX_Main-BoldItalic.woff2',
  './assets/katex/fonts/KaTeX_Main-Italic.woff2',
  './assets/katex/fonts/KaTeX_Main-Regular.woff2',
  './assets/katex/fonts/KaTeX_Math-BoldItalic.woff2',
  './assets/katex/fonts/KaTeX_Math-Italic.woff2',
  './assets/katex/fonts/KaTeX_SansSerif-Bold.woff2',
  './assets/katex/fonts/KaTeX_SansSerif-Italic.woff2',
  './assets/katex/fonts/KaTeX_SansSerif-Regular.woff2',
  './assets/katex/fonts/KaTeX_Script-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size1-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size2-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size3-Regular.woff2',
  './assets/katex/fonts/KaTeX_Size4-Regular.woff2',
  './assets/katex/fonts/KaTeX_Typewriter-Regular.woff2'
];

/* 离线兜底页：当 HTML 没缓存过、又断网时返回，避免白屏 */
function offline() {
  return new Response(
    '<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>离线</title>' +
    '<body style="font:16px/1.8 system-ui,sans-serif;padding:48px 24px;max-width:520px;margin:auto;color:#333">' +
    '<h1 style="font-size:20px">现在是离线状态</h1>' +
    '<p>这个页面还没被缓存过。连上网络再打开一次，之后断网也能用。</p>' +
    '<p style="color:#888;font-size:14px">已经缓存过的总览、三科章节，断网后仍然能打开。</p>' +
    '</body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

self.addEventListener('install', e => {
  /* 逐个 add：addAll 是「全成功才算成功」，只要有一个文件 404 整次安装就失败，
     SW 永远装不上、离线彻底失效。改成逐个 add 并各自吞掉错误。 */
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // CDN / B 站不接管

  const isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  if (isHTML) {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() =>
          caches.match(req, {ignoreSearch:true})
            .then(r => r || caches.match('./index.html', {ignoreSearch:true}))
            .then(r => r || offline())
        )
    );
    return;
  }

  e.respondWith(
    /* ignoreSearch：index.html 里引的是 app.js?v=8 这种带版本号的地址，
       而 SHELL 预缓存的是不带 ?v 的地址，不忽略查询串就永远命不中预缓存。 */
    caches.match(req, {ignoreSearch:true}).then(hit => {
      if (hit) return hit;
      return fetch(req)
        .then(res => {
          // 只缓存成功的同源响应，别把 404 / 500 存进去
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => offline());
    })
  );
});
