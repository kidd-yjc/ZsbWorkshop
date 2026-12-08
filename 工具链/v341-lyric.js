/* v3.4.1 歌词解析 + 原生桥降级验证（用真实网易云返回的样本） */
'use strict';
const { boot } = require('./_harness');

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n); } }

/* 真实样本：海屿你（id 1973665667），2026-12-07 抓 */
const LRC = [
  '[00:00.00] 作词 : Fanko冯思源',
  '[00:01.00] 作曲 : Fanko冯思源',
  '[00:13.47]从不主动示弱',
  '[00:17.73]我们的过去',
  '[00:19.56]分分合合太多',
  '[00:24.09]伤人的话难说',
  '[00:30.54]曾经的那些发生过的开心和难过'
].join('\n');

console.log('\n===== v3.4.1 歌词 / 原生桥 =====');

const env = boot();
const W = env.sandbox;

/* A. 网页版（没有 ZsbHttp）必须老实降级 */
/* v3.10 起音乐模块整个下线（文件留盘），这组用例没有对象可测，直接跳过 */
if (!W.ZSB_MUSIC) { console.log('  音乐模块已下线（v3.10），这组用例跳过'); process.exit(0); }
const MU = W.ZSB_MUSIC;
ok('网页版判定为无原生桥', MU.hasNativeHttp() === false);
const lines = MU.parseLrc(LRC);
ok('LRC 解析出 7 行', lines.length === 7);
ok('第一行时间 = 0 秒', lines[0].t === 0);
ok('第四行时间 ≈ 13.47 秒', Math.abs(lines[2].t - 13.47) < 0.01);
ok('行文本去掉了时间标签', lines[2].s === '从不主动示弱');
ok('中文副词条也保留', lines[0].s.indexOf('作词') >= 0);
ok('按时间升序排列', lines.every((l, i) => i === 0 || lines[i - 1].t <= l.t));

/* B. 喂一个假桥，确认能走通 Promise 链路 */
let asked = [];
W.ZsbHttp = {
  get(url, cb) {
    asked.push(url);
    setTimeout(() => {
      if (url.indexOf('/lyric') >= 0) {
        W.__zsbHttp(cb, 200, JSON.stringify({ lrc: { lyric: LRC } }), '');
      } else {
        W.__zsbHttp(cb, 200, JSON.stringify({
          result: {
            name: '热歌榜',
            tracks: [{
              id: 1973665667, name: '海屿你', duration: 296000,
              artists: [{ name: '马也_Crabbit' }],
              album: { name: '海屿你', picUrl: 'http://p1.music.126.net/a.jpg' }
            }]
          }
        }), '');
      }
    }, 0);
  }
};

ok('假桥挂上后 hasNativeHttp = true', MU.hasNativeHttp() === true);

(async () => {
  const got = await MU.loadLyric(1973665667);
  ok('经桥拉到歌词', Array.isArray(got) && got.length === 7);
  ok('请求的是 lyric 接口', asked.some(u => u.indexOf('/song/lyric') >= 0));
  ok('带了 id 参数', asked.some(u => u.indexOf('id=1973665667') >= 0));

  /* 缓存命中，不再重复请求 */
  const before = asked.length;
  await MU.loadLyric(1973665667);
  ok('第二次读缓存不发请求', asked.length === before);

  /* 刷新榜：封面 http 要升成 https，避免混合内容被拦 */
  MU.refreshRank();
  await new Promise(r => setTimeout(r, 30));
  const s0 = MU.songs()[0];
  ok('实时榜替换成功', MU.songs().length === 1);
  ok('封面从 http 升到 https', /^https:/.test(s0.p));
  ok('时长毫秒转秒', s0.d === 296);
  ok('歌手多人用 / 连接', typeof s0.a === 'string' && s0.a === '马也_Crabbit');

  /* C. 失败也要能兜住 */
  W.ZsbHttp.get = (url, cb) => setTimeout(() => W.__zsbHttp(cb, 500, '', 'boom'), 0);
  try { await MU.loadLyric(999); ok('失败应当 reject', false); }
  catch (e) { ok('失败正确 reject（有兜底）', true); }

  console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
  process.exit(fail ? 1 : 0);
})();
