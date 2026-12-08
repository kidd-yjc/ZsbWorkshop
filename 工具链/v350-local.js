/* v3.5.0 本地音乐：文件名解析、页签、曲库增删、队列隔离、本地歌词 */
'use strict';
const { boot } = require('./_harness');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

console.log('\n===== v3.5.0 本地音乐 =====');

const env = boot();
const W = env.sandbox;
const MU = W.ZSB_MUSIC;
const ML = W.ZSB_LOCAL;

/* ---------- A. 模块与降级 ---------- */
/* v3.11.2 起音乐模块下线，index.html 不再加载 music.js / music-local.js。
   文件还在磁盘上，但不加载就测不了——这组用例自动让位。 */
if (!MU || !ML) {
  console.log('  音乐模块已下线（v3.11.2），这组用例跳过');
  console.log('\n跳过');
  process.exit(0);
}
ok('本地音乐模块已加载', !!ML);
ok('播放内核已加载', !!MU);
ok('假环境没有 indexedDB', ML.hasIDB() === false);

/* ---------- B. 文件名解析 ---------- */
const p1 = ML.parseName('周杰伦 - 晴天.mp3');
ok('“歌手 - 歌名”拆开：歌手', p1.artist === '周杰伦');
ok('“歌手 - 歌名”拆开：歌名', p1.title === '晴天');

const p2 = ML.parseName('demo.mp3');
ok('没有横线就整段当歌名', p2.title === 'demo');
ok('没有歌手时落回「本地音乐」', p2.artist === '本地音乐');

const p3 = ML.parseName('群星 - A - B.flac');
ok('多个横线只切第一个', p3.artist === '群星' && p3.title === 'A - B');

const p4 = ML.parseName('Song.Name.Two.m4a');
ok('扩展名只去最后一截', p4.title === 'Song.Name.Two');

/* ---------- C. 文件分流 ---------- */
const fakeFiles = [
  { name: 'a.mp3' }, { name: 'a.lrc' },
  { name: 'b.FLAC' }, { name: 'B.lrc' },
  { name: 'note.txt' }
];
const pk = ML.pickFiles(fakeFiles);
ok('挑出 2 个音频', pk.audio.length === 2);
ok('扩展名大小写不敏感', pk.audio[1].name === 'b.FLAC');
ok('.lrc 按小写基名归档', !!pk.lrc['a'] && !!pk.lrc['b'] && pk.lrc['b'].name === 'B.lrc');
ok('无关文件被丢掉', pk.lrc['note'] === undefined);

/* ---------- D. 页面：三个页签 ---------- */
MU.view(env.view);
/* 注意：假 DOM 里 innerHTML 只返回「被显式赋值过」的字符串，
   由父级 innerHTML 解析出来的节点读 innerHTML 是空的。数元素一律走 querySelectorAll。 */
ok('渲染出三个页签', env.document.querySelectorAll('.mu-tab').length === 3);
ok('页签带 rank', env.view.innerHTML.indexOf('data-t="rank"') >= 0);
ok('页签带 like', env.view.innerHTML.indexOf('data-t="like"') >= 0);
ok('页签带 local', env.view.innerHTML.indexOf('data-t="local"') >= 0);

MU.onAct({ mu: 'tab', t: 'local' });
const emptyBox = env.document.querySelector('.ml-empty');
ok('切到本地页出现空态', !!emptyBox);
ok('空态里有添加按钮', env.view.innerHTML.indexOf('data-mu="add"') >= 0);
ok('空态文案提到 lrc', env.view.innerHTML.indexOf('.lrc') >= 0);

/* ---------- E. 曲库增删 ---------- */
const LRC_A = '[00:00.00]第一句\n[00:05.00]第二句\n[00:10.00]第三句';
const localSongs = [
  { id: 'local:t1', kind: 'local', n: '晴天', a: '周杰伦', al: '', p: '', d: 269, src: 'blob:mock/1', lrc: LRC_A, size: 5242880 },
  { id: 'local:t2', kind: 'local', n: '稻香', a: '周杰伦', al: '', p: '', d: 223, src: 'blob:mock/2', lrc: '', size: 4194304 }
];
MU.addLocal(localSongs);
ok('本地曲库多了 2 首', MU.localList().length === 2);
ok('总曲库仍含榜单歌', MU.songs().length === 200 + 2);

ok('本地列表渲染出 2 行', env.document.querySelectorAll('.mu-row').length === 2);
ok('本地行带删除键', env.document.querySelectorAll('[data-mu="del"]').length === 2);
ok('无封面用音符占位', env.document.querySelectorAll('.mu-cov-ph').length === 2);

/* 榜单页不能混进本地歌 */
MU.onAct({ mu: 'tab', t: 'rank' });
const rankHost = env.document.getElementById('mu-list');
ok('榜单页不出现本地歌', rankHost.innerHTML.indexOf('晴天') < 0);
ok('榜单页没有删除键', rankHost.innerHTML.indexOf('data-mu="del"') < 0);

/* ---------- F. 播放与队列隔离 ---------- */
MU.onAct({ mu: 'tab', t: 'local' });
const idx0 = MU.songs().findIndex(s => s.id === 'local:t1');
ok('本地歌在曲库里找得到', idx0 >= 0);

MU.playAt(idx0);
ok('当前播的是本地歌', MU.cur() === idx0);
const au = MU._audio();
ok('播放地址用的是 blob', /^blob:/.test(String(au && au.src || '')));
ok('上次播放记的是本地 id', env.localStorage.getItem('zsb-music-cur') === '"local:t1"');

/* 本地队列只有本地歌：下一首应该还在本地 */
MU.next();
const curS = MU.songs()[MU.cur()];
ok('下一首仍是本地歌（队列没串到榜单）', curS && curS.kind === 'local');

/* ---------- G. 本地歌词 ---------- */
(async () => {
  await new Promise(r => setTimeout(r, 20));

  const lines = await MU.loadLyric('local:t1');
  ok('本地歌词解析出 3 行', Array.isArray(lines) && lines.length === 3);
  ok('第三行时间是 10 秒', lines[2] && lines[2].t === 10);
  ok('本地歌词不走网络', lines[2] && lines[2].s === '第三句');

  MU.playAt(idx0);
  MU.openNP();
  const lyrBox = env.document.getElementById('mu-lyr');
  ok('全屏页出现歌词行', !!lyrBox && lyrBox.innerHTML.indexOf('mu-lyr-line') >= 0);
  ok('歌词文本正确', lyrBox.innerHTML.indexOf('第二句') >= 0);

  /* 没配词的本地歌要给明确说法 */
  const idx1 = MU.songs().findIndex(s => s.id === 'local:t2');
  MU.playAt(idx1);
  MU.openNP();
  const box2 = env.document.getElementById('mu-lyr');
  ok('没 lrc 时提示怎么配词', box2.innerHTML.indexOf('.lrc') >= 0);
  MU.closeNP();

  /* ---------- H. 删除 ---------- */
  MU.playAt(idx0);
  MU._dropLocalDirect('local:t1');
  ok('删掉一首后只剩 1 首', MU.localList().length === 1);
  ok('正播的这首被删后播放位清空', MU.cur() === -1);
  ok('剩下的那首还在', MU.localList()[0].id === 'local:t2');

  MU.onAct({ mu: 'tab', t: 'local' });
  ok('列表跟着少一行', env.document.querySelectorAll('.mu-row').length === 1);
  ok('清空按钮还在', env.view.innerHTML.indexOf('data-mu="clear"') >= 0);

  /* ---------- I. 刷榜不能冲掉本地歌 ---------- */
  W.ZsbHttp = {
    get(url, cb) {
      setTimeout(() => {
        W.__zsbHttp(cb, 200, JSON.stringify({
          result: {
            name: '热歌榜',
            tracks: [{ id: 111, name: '新榜歌', duration: 200000, artists: [{ name: 'X' }], album: { name: 'A', picUrl: 'http://p/e.jpg' } }]
          }
        }), '');
      }, 0);
    }
  };
  MU.refreshRank();
  await new Promise(r => setTimeout(r, 30));
  ok('刷榜后在线歌被替换', MU.songs().some(s => s.id === 111));
  ok('刷榜后本地歌还在', MU.localList().length === 1 && MU.localList()[0].id === 'local:t2');
  ok('刷榜后在线只剩 1 首', MU.songs().length === 2);

  /* ---------- J. 搜索过滤本地 ---------- */
  MU.addLocal([{ id: 'local:t3', kind: 'local', n: '安静', a: '周杰伦', al: '', p: '', d: 200, src: 'blob:mock/3', lrc: '', size: 1024 }]);
  MU.onAct({ mu: 'tab', t: 'local' });
  const input = env.document.getElementById('mu-q');
  input.value = '安静';
  env.document.dispatchEvent({ type: 'input', target: input });
  const searched = env.document.querySelectorAll('.mu-row');
  ok('搜「安静」只留一首', searched.length === 1);
  ok('搜到的就是那首', searched.length === 1 && searched[0].textContent.indexOf('安静') >= 0);

  console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
  process.exit(fail ? 1 : 0);
})();
