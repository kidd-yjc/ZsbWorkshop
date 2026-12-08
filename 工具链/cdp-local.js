/* v3.5 本地音乐的真实浏览器验证：CDP 驱动 Chrome，跑完「加歌 → 落 IDB → 刷新 → 读回」。
   用法：node _tools/cdp-local.js
   输出：_shots/v35/01-本地页.png 与两段 EVAL 结果 */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9347;
const ROOT = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const URL_BASE = 'file:///' + path.join(ROOT, SITE, 'index.html').replace(/\\/g, '/');
const OUTDIR = path.join(ROOT, '_shots', 'v35');

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
      let b = '';
      r.on('data', c => b += c);
      r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } });
    }).on('error', rej);
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 阶段 A：加两首（一首带 lrc），并直接翻 IndexedDB 看有没有落盘 */
const STAGE_A = `(async () => {
  const out = { hasIDB: !!window.indexedDB, volatile: ZSB_LOCAL.isVolatile(), before: ZSB_MUSIC.localList().length };
  const a1 = new File([new Uint8Array(2048)], '测试歌手 - 测试歌.mp3', { type: 'audio/mpeg' });
  const l1 = new File(['[00:01.00]第一句\\n[00:03.00]第二句'], '测试歌手 - 测试歌.lrc', { type: 'text/plain' });
  const a2 = new File([new Uint8Array(4096)], '另一首.mp3', { type: 'audio/mpeg' });
  out.added = await ZSB_LOCAL.addFiles([a1, l1, a2]);
  out.after = ZSB_MUSIC.localList().length;
  const s = ZSB_MUSIC.localList()[0];
  if (s) { out.title = s.n; out.artist = s.a; out.srcPrefix = String(s.src).slice(0, 10); out.lrcLines = ZSB_MUSIC.parseLrc(s.lrc).length; }
  const db = await new Promise((res, rej) => { const q = indexedDB.open('zsb-local-music', 1); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const recs = await new Promise((res, rej) => { const t = db.transaction('songs', 'readonly'); const g = t.objectStore('songs').getAll(); g.onsuccess = () => res(g.result); g.onerror = () => rej(g.error); });
  out.idbCount = recs.length;
  out.idbTitles = recs.map(r => r.title);
  out.idbBlobSizes = recs.map(r => r.blob && r.blob.size);
  out.idbLrcLens = recs.map(r => String(r.lrc || '').length);
  out.rows = document.querySelectorAll('.mu-row').length;
  return out;
})()`;

/* 阶段 B：刷新之后，只看它自己从 IndexedDB 读回来了什么 */
const STAGE_B = `(async () => {
  await new Promise(r => setTimeout(r, 1200));
  const out = { afterReload: ZSB_MUSIC.localList().length };
  const list = ZSB_MUSIC.localList();
  out.titles = list.map(s => s.n);
  out.artists = list.map(s => s.a);
  out.srcPrefix = list.map(s => String(s.src).slice(0, 10));
  out.lrcLines = list.map(s => ZSB_MUSIC.parseLrc(s.lrc).length);
  out.rows = document.querySelectorAll('.mu-row').length;
  out.emptyShown = !!document.querySelector('.ml-empty');
  out.firstRowText = (document.querySelector('.mu-row') || {}).textContent || '';
  /* 点第一首，确认能走播放链路 */
  const first = document.querySelector('.mu-row');
  if (first) first.click();
  await new Promise(r => setTimeout(r, 300));
  out.curIsLocal = ZSB_MUSIC.cur() >= 0 && ZSB_MUSIC.songs()[ZSB_MUSIC.cur()].kind === 'local';
  out.audioSrc = String((ZSB_MUSIC._audio() || {}).src || '').slice(0, 10);
  return out;
})()`;

(async () => {
  fs.mkdirSync(OUTDIR, { recursive: true });
  const profile = path.join(os.tmpdir(), 'zsb-cdp-local-' + Date.now());
  const chrome = spawn(EXE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--allow-file-access-from-files',
    '--remote-debugging-port=' + PORT, '--window-size=390,844',
    '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 40; i++) {
    try { targets = await get('/json/list'); if (targets && targets.length) break; } catch (e) {}
    await sleep(250);
  }
  if (!targets || !targets.length) { console.log('no target'); chrome.kill(); process.exit(1); }

  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  let id = 0;
  const waiters = {};
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && waiters[msg.id]) { waiters[msg.id](msg); delete waiters[msg.id]; }
  });
  const send = (method, params) => new Promise(res => {
    const mid = ++id;
    waiters[mid] = res;
    ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
  });
  await new Promise(r => ws.addEventListener('open', r));

  async function evalJS(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    return r.result && r.result.result ? r.result.result.value : null;
  }

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  async function shot(name) {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    if (r.result && r.result.data) {
      const p = path.join(OUTDIR, name);
      fs.writeFileSync(p, Buffer.from(r.result.data, 'base64'));
      console.log('SHOT: ' + p);
    } else {
      console.log('SHOT FAILED: ' + name);
    }
  }

  await send('Page.navigate', { url: URL_BASE + '#/music/local' });
  await sleep(2200);
  await shot('01-本地空态.png');

  console.log('A = ' + JSON.stringify(await evalJS(STAGE_A), null, 1));

  await send('Page.reload');
  await sleep(2600);

  console.log('B = ' + JSON.stringify(await evalJS(STAGE_B), null, 1));
  await sleep(600);
  await shot('02-本地列表.png');

  /* 点开第一首的全屏页，看歌词有没有跟着走 */
  const C = await evalJS(`(async () => {
    const first = document.querySelector('.mu-row');
    if (first) first.click();
    await new Promise(r => setTimeout(r, 500));
    ZSB_MUSIC.openNP();
    await new Promise(r => setTimeout(r, 700));
    return {
      cur: ZSB_MUSIC.cur(),
      npOn: !!document.querySelector('.mu-np.on'),
      lyrLines: document.querySelectorAll('.mu-lyr-line').length,
      npName: (document.querySelector('.mu-np-nm') || {}).textContent || ''
    };
  })()`);
  console.log('C = ' + JSON.stringify(C, null, 1));
  await sleep(2600);            /* 等 toast 自己消失，别糊在图上 */
  await shot('03-全屏播放.png');

  ws.close();
  chrome.kill();
  await sleep(300);
  process.exit(0);
})().catch(e => { console.log('ERR ' + e.message); process.exit(1); });
