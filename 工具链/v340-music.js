/* v3.4 音乐播放器 冒烟 */
'use strict';
const { boot } = require('./_harness');
const fs = require('fs');
const path = require('path');
const SITE = path.join(__dirname, '..', process.env.ZSB_SITE || '升本工坊-v3.5.0');

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name); }
}

console.log('\n===== v3.4 音乐 =====');
const env = boot();
const W = env.sandbox, D = W.document;

/* 1. 数据 */
const M = W.MUSIC_DATA;
/* v3.11.2 起音乐模块下线，index.html 不再加载 data-music.js。
   文件还在磁盘上，但不加载就测不了——这组用例自动让位，别一直红着。 */
if (!M) {
  console.log('  音乐模块已下线（v3.11.2），这组用例跳过');
  console.log('\n跳过');
  process.exit(0);
}
ok('MUSIC_DATA 已加载', !!M);
ok('榜单曲目 >= 100 首', !!(M && M.songs && M.songs.length >= 100));
const s0 = M.songs[0];
ok('曲目字段完整（id/名/歌手/封面/时长）', !!(s0.id && s0.n && s0.a && s0.p && s0.d));
ok('封面走 https（避免混合内容）', /^https:/.test(s0.p));
ok('有抓取日期', !!M.updated);

/* 2. 模块 */
ok('ZSB_MUSIC 已导出', !!W.ZSB_MUSIC);
const MU = W.ZSB_MUSIC;
ok('暴露播放控制', !!(MU.playAt && MU.toggle && MU.next && MU.prev));
ok('曲库长度对得上', MU.songs().length === M.songs.length);

/* 3. 路由 */
ok('ROUTES.music 已注册', !!(W.ZSB && W.ZSB.ROUTES && W.ZSB.ROUTES.music));

/* 4. 页面渲染 */
W.location.hash = '#/music';
W.ZSB.render();
const html = env.view.innerHTML || '';
ok('渲染出页头', html.indexOf('音乐') >= 0);
ok('渲染出工具条搜索框', html.indexOf('mu-q') >= 0);
ok('渲染出榜单行', html.indexOf('mu-row') >= 0);
ok('首屏只渲染 50 行（不一次糊 200 条）', (html.match(/data-mu="play"/g) || []).length === 50);
ok('行里有收藏按钮', html.indexOf('data-mu="like"') >= 0);
ok('有加载更多', html.indexOf('data-mu="more"') >= 0);

/* 5. 播放条 */
MU.playAt(0);
const bar = D.getElementById('mu-bar');
ok('播放条已挂到 body', !!bar);
ok('播放条显示歌名', bar && bar.innerHTML.indexOf(M.songs[0].n) >= 0);
ok('播放条有进度槽', bar && bar.innerHTML.indexOf('mu-bar-prog') >= 0);
ok('播放条可见（on 类）', bar && /(^|\s)on(\s|$)/.test(bar.className));

/* 6. 直链拼接规则 */
const src = MU._audio() && MU._audio().src;
ok('audio.src 指向 outer/url', /music\.163\.com\/song\/media\/outer\/url\?id=\d+\.mp3/.test(src || ''));

/* 7. 收藏往返 */
MU.onAct({ mu: 'like', id: String(M.songs[0].id) });
ok('收藏后 likes 里有这 id', MU.likes().indexOf(String(M.songs[0].id)) >= 0);
MU.onAct({ mu: 'like', id: String(M.songs[0].id) });
ok('再点一次取消收藏', MU.likes().indexOf(String(M.songs[0].id)) < 0);

/* 8. 全屏播放页 */
MU.openNP();
const np = D.getElementById('mu-np');
ok('全屏页已挂', !!np);
ok('全屏页有转盘封面', np && np.innerHTML.indexOf('mu-disc') >= 0);
ok('全屏页有进度条', np && np.innerHTML.indexOf('mu-np-seek') >= 0);
ok('全屏页有歌词区', np && np.innerHTML.indexOf('mu-lyr') >= 0);
ok('网页版明确降级（不假装有词）', np && np.innerHTML.indexOf('要 APK 版才能取') >= 0);
MU.closeNP();
ok('能收起全屏页', np && np.className.indexOf('on') < 0);

/* 9. 静态资源接线 */
const idx = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
ok('index 引了 data-music.js', /js\/data-music\.js/.test(idx));
ok('index 引了 music.js', /js\/music\.js/.test(idx));
ok('index 引了 music.css', /css\/music\.css/.test(idx));
ok('导航有音乐入口', /data-nav="music"/.test(idx));
ok('缓存版本到 v33', /\?v=\d+/.test(idx) && !/\?v=30/.test(idx));

console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
process.exit(fail ? 1 : 0);
