/* v3.9.1 真浏览器体检：CDP 驱动 Chrome，加载站点，收集运行时报错，
   并模拟 ZsbFloat 桥验证悬浮条前端配置链路。
   用法：node _tools/_probe391.js */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9351;
const ROOT = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v3.5.0';
const URL_BASE = 'file:///' + path.join(ROOT, SITE, 'index.html').replace(/\\/g, '/');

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

(async () => {
  const profile = path.join(os.tmpdir(), 'zsb-p391-' + Date.now());
  const chrome = spawn(EXE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--allow-file-access-from-files',
    '--remote-debugging-port=' + PORT, '--window-size=430,932',
    '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 60; i++) {
    try { targets = await get('/json/list'); if (targets && targets.length) break; } catch (e) {}
    await sleep(250);
  }
  if (!targets || !targets.length) { console.log('no target'); chrome.kill(); process.exit(1); }

  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  let id = 0;
  const waiters = {};
  const events = [];
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && waiters[msg.id]) { waiters[msg.id](msg); delete waiters[msg.id]; }
    else if (msg.method) events.push(msg);
  });
  const send = (method, params) => new Promise(res => {
    const mid = ++id;
    waiters[mid] = res;
    ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
  });
  await new Promise(r => ws.addEventListener('open', r));

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 430, height: 932, deviceScaleFactor: 2, mobile: true
  });

  const problems = [];
  const origMsg = ws.onmessage;
  await send('Page.navigate', { url: URL_BASE + '#/music' });
  await sleep(3500);

  function collect() {
    for (const e of events) {
      if (e.method === 'Runtime.exceptionThrown') {
        const d = e.params.exceptionDetails;
        problems.push('EXC ' + (d.exception && d.exception.description || d.text).split('\n').slice(0, 3).join(' | '));
      } else if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') {
        problems.push('CONSOLE ' + e.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 200));
      } else if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') {
        problems.push('LOG ' + e.params.entry.text.slice(0, 200));
      }
    }
    events.length = 0;
  }
  collect();

  const evalJS = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result && r.result.exceptionDetails) {
      return { __err: r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description };
    }
    return r.result && r.result.result ? r.result.result.value : null;
  };

  const out = {};
  out.version = await evalJS('document.querySelector("meta[name=app-version]").content');
  out.globals = await evalJS('({ZSB:!!window.ZSB,ZSB_MUSIC:!!window.ZSB_MUSIC,ZSB_FLOAT:!!window.ZSB_FLOAT,ZsbFloat:!!window.ZsbFloat})');
  out.musicRoute = await evalJS('document.getElementById("view").innerHTML.length');
  out.floatCardInBrowser = await evalJS('(function(){var h=document.getElementById("view").innerHTML;return {hasCard:/系统悬浮条/.test(h),onlyApp:/仅 App/.test(h)}})()');

  // 模拟桥：available=1, canDraw=1，看设置卡能不能出来
  out.bridge = await evalJS(`(function(){
    var calls=[];
    window.ZsbFloat={
      available:function(){return '1';},
      canDraw:function(){return '1';},
      show:function(s){calls.push(['show',s]);},
      update:function(s){calls.push(['update',s]);},
      hide:function(){calls.push(['hide']);},
      progress:function(p){calls.push(['progress',p]);},
      requestPerm:function(){calls.push(['perm']);},
      resetPos:function(){calls.push(['reset']);}
    };
    var f=window.ZSB_FLOAT;
    f.paint();
    var host=document.getElementById('fl-host');
    var html=host?host.innerHTML:'';
    return {painted:!!host,len:html.length,hasPreview:/fl-preview/.test(html),calls:calls.length};
  })()`);

  // 打开开关，验证 push 的 payload 字段齐全
  out.toggle = await evalJS(`(function(){
    var f=window.ZSB_FLOAT;
    f.setOn(true);
    var calls=window.__calls||[];
    return {on:f.on(),html:document.getElementById('fl-host').innerHTML.length};
  })()`);

  out.payload = await evalJS(`(function(){
    var got=null;
    var old=window.ZsbFloat;
    window.ZsbFloat={available:function(){return '1';},canDraw:function(){return '1';},
      show:function(s){got=s;},update:function(s){got=s;},hide:function(){},progress:function(){},
      requestPerm:function(){},resetPos:function(){}};
    window.ZSB_FLOAT.cfg; // noop
    window.ZSB_FLOAT.sync(true);
    window.ZsbFloat=old;
    if(!got) return {none:true};
    var o=JSON.parse(got);
    return {keys:Object.keys(o).sort(),shape:o.shape,tint:o.tint,tapAction:o.tapAction,idleHide:o.idleHide,radiusK:o.radiusK,name:o.name};
  })()`);

  // 三个形状的预览是否真的换类名
  out.shapes = await evalJS(`(function(){
    var f=window.ZSB_FLOAT, res={};
    ['capsule','card','mini'].forEach(function(s){
      var host=document.getElementById('fl-host');
      var btn=host.querySelector('[data-fl="shape-'+s+'"]');
      if(btn) btn.click();
      var pv=document.getElementById('fl-host').querySelector('.fl-preview');
      res[s]=pv?pv.className:null;
    });
    return res;
  })()`);

  collect();
  out.problems = problems.slice(0, 12);
  out.problemCount = problems.length;

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const outdir = path.join(ROOT, '_shots', 'v391');
  fs.mkdirSync(outdir, { recursive: true });
  if (shot.result && shot.result.data) {
    fs.writeFileSync(path.join(outdir, 'probe-music.png'), Buffer.from(shot.result.data, 'base64'));
  }

  console.log(JSON.stringify(out, null, 2));
  ws.close();
  chrome.kill();
  await sleep(300);
  process.exit(0);
})().catch(e => { console.log('ERR ' + e.message + '\n' + e.stack); process.exit(1); });
