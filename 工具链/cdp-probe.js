/* 临时工具：用 CDP 打开页面，执行一段 JS，再把结果和截图带回来。
   仅在开发本版学习小屋时用，交付前会删掉。
   用法：node _tools/cdp-probe.js <url> <out.png> <width> <height> [jsFile] */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;

function get(path) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, r => {
      let b = '';
      r.on('data', c => b += c);
      r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } });
    }).on('error', rej);
  });
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  const [url, out, w, h, jsFile] = process.argv.slice(2);
  const chrome = spawn(EXE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--allow-file-access-from-files',
    '--remote-debugging-port=' + PORT, '--window-size=' + w + ',' + h,
    '--user-data-dir=' + require('os').tmpdir() + '\\zsb-cdp-' + Date.now(),
    'about:blank'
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

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(w), height: Number(h), deviceScaleFactor: 1, mobile: Number(w) < 600
  });
  await send('Page.navigate', { url });
  await sleep(2600);

  if (jsFile && fs.existsSync(jsFile)) {
    const expr = fs.readFileSync(jsFile, 'utf8');
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    const v = r.result && r.result.result ? r.result.result.value : null;
    console.log('EVAL: ' + JSON.stringify(v));
  }

  /* 等一拍再截：页面里有点击开浮层/淡入动画，立刻截图会截到半透明的中间态 */
  await sleep(600);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  if (shot.result && shot.result.data) {
    fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
    console.log('SHOT: ' + out);
  } else {
    console.log('SHOT FAILED');
  }
  ws.close();
  chrome.kill();
  await sleep(300);
  process.exit(0);
})().catch(e => { console.log('ERR ' + e.message); process.exit(1); });
