/* ===== 检查更新（v2.4）=====
   站点自己不知道外面发了什么版本，所以这里是「去问一个地址」的模型：
     1) 由控制台/静态服务器提供的 update.json（同目录）
     2) localStorage 里存的自定义地址（zsb-update-url）
     3) 构建时写进 js/update-default.js 的地址（打 APK 时控制台会填成电脑的局域网地址）
   查到的版本比自己新，就弹一张卡：写给什么、多大、去哪儿下。
   全程只发一个 GET，不上传任何东西。 */
(function () {
  'use strict';

  var URLKEY = 'zsb-update-url';
  var CUR = (function () {
    var m = document.querySelector('meta[name="app-version"]');
    return (m && m.getAttribute('content')) || '0.0.0';
  })();

  function ver2num(v) {
    var p = String(v || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    while (p.length < 3) p.push(0);
    return p[0] * 10000 + p[1] * 100 + p[2];
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function candidates() {
    var out = [];
    var custom = '';
    try { custom = (localStorage.getItem(URLKEY) || '').trim(); } catch (e) {}
    if (custom) out.push(custom);
    var d = window.ZSB_UPDATE_DEFAULT;
    if (d && d.url) out.push(String(d.url));
    /* 同一目录下的 update.json：用 file:// 打开时这条路走不通，会被 catch 掉 */
    try {
      out.push(new URL('update.json', location.href).href);
    } catch (e) {
      /* 老一些的 WebView 没有完整的 URL，就自己拼一个同目录地址 */
      var h = String(location.href || '').replace(/[?#].*$/, '');
      out.push(h.replace(/[^/]*$/, '') + 'update.json');
    }
    /* 去掉重复 */
    return out.filter(function (u, i) { return out.indexOf(u) === i; });
  }

  function tryFetch(url, timeout) {
    return new Promise(function (resolve) {
      var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
      var t = setTimeout(function () { if (ctl) ctl.abort(); resolve(null); }, timeout || 6000);
      fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { clearTimeout(t); resolve(j || null); })
        .catch(function () { clearTimeout(t); resolve(null); });
    });
  }

  function check() {
    var list = candidates();
    var i = 0;
    function next() {
      if (i >= list.length) return Promise.resolve(null);
      var u = list[i++];
      return tryFetch(u).then(function (j) {
        if (j && j.version) { j._from = u; return j; }
        return next();
      });
    }
    return next();
  }

  /* ---------------- 一张卡，不占路由 ---------------- */
  var mask, box;

  function build() {
    mask = document.createElement('div');
    mask.className = 'up-mask';
    box = document.createElement('div');
    box.className = 'up-box';
    box.innerHTML =
      '<div class="up-head"><b>检查更新</b><button class="up-x" type="button">关闭</button></div>' +
      '<div class="up-body" id="up-body"><div class="up-wait">正在问最新版本…</div></div>';
    document.body.appendChild(mask);
    document.body.appendChild(box);
    mask.addEventListener('click', close);
    box.querySelector('.up-x').addEventListener('click', close);
  }

  function open(html) {
    if (!box) build();
    box.querySelector('#up-body').innerHTML = html;
    mask.classList.add('on');
    box.classList.add('on');
  }

  function close() {
    if (!box) return;
    mask.classList.remove('on');
    box.classList.remove('on');
  }

  function panel(info) {
    var cur = CUR;
    var head = '<div class="up-row"><span>当前版本</span><b>' + esc(cur) + '</b></div>';

    if (!info) {
      return open(head +
        '<div class="up-msg bad">没连上。可能的原因：<br>' +
        '· 手机和电脑不在同一个 WiFi；<br>' +
        '· 电脑上的控制台没开；<br>' +
        '· 用 file:// 双击打开时没法问网络，需要填一个地址。</div>' +
        '<div class="up-tip">在下面填一个能访问到的 update.json 地址再试：</div>' +
        '<div class="up-form"><input id="up-url" placeholder="http://192.168.1.5:18821/api/update">' +
        '<button class="btn primary" id="up-retry" type="button">再试一次</button></div>' +
        '<div class="up-note">试过的地址：' + candidates().map(esc).join('<br>') + '</div>');
    }

    var newer = ver2num(info.version) > ver2num(cur);
    var same = ver2num(info.version) === ver2num(cur);
    var rows = '<div class="up-row"><span>最新版本</span><b>' + esc(info.version) + '</b>' +
      (newer ? '<i class="up-badge">有新版本</i>' : (same ? '<i class="up-badge ok">已是最新</i>' : '')) + '</div>';
    if (info.date) rows += '<div class="up-row"><span>发布时间</span><b>' + esc(info.date) + '</b></div>';
    if (info.apkSize) rows += '<div class="up-row"><span>安装包</span><b>' + esc(info.apkSize) + '</b></div>';
    if (info.notes) rows += '<div class="up-notes">' + String(info.notes).split('\n').map(function (l) {
      return l.trim() ? '<div>· ' + esc(l.trim()) + '</div>' : '';
    }).join('') + '</div>';

    var act = '';
    if (newer && info.apkUrl) {
      act = '<a class="btn primary up-go" href="' + esc(info.apkUrl) + '" target="_blank" rel="noopener">下载新版安装包</a>' +
        '<div class="up-note">下载完点一下安装。安卓会问「是否允许安装未知来源」，允许这一次就行。</div>';
    } else if (newer) {
      act = '<div class="up-note">这台设备上没有可直接下载的包，去电脑上的控制台「打 APK」重新打一份。</div>';
    }

    return open(head + rows + act +
      '<div class="up-note">来自 ' + esc(info._from || '') + '</div>');
  }

  function bindOnce() {
    if (bindOnce.done) return;
    bindOnce.done = true;
    box.addEventListener('click', function (e) {
      var t = e.target.closest('[id]');
      if (!t) return;
      if (t.id === 'up-retry') {
        var inp = box.querySelector('#up-url');
        if (inp && inp.value.trim()) {
          try { localStorage.setItem(URLKEY, inp.value.trim()); } catch (e2) {}
        }
        open('<div class="up-wait">正在问最新版本…</div>');
        check().then(panel);
      }
    });
  }

  window.ZSB_CHECK_UPDATE = function (silent) {
    if (!box) build();
    bindOnce();
    if (!silent) open('<div class="up-wait">正在问最新版本…</div>');
    return check().then(function (info) {
      if (silent) {
        if (info && ver2num(info.version) > ver2num(CUR)) {
          try {
            if (localStorage.getItem('zsb-update-notified') !== info.version) {
              localStorage.setItem('zsb-update-notified', info.version);
              if (window.ZSB && window.ZSB.toast) {
                window.ZSB.toast('有新版 ' + info.version + '，在「更多」里点「检查更新」看看');
              }
            }
          } catch (e) {}
        }
        return info;
      }
      panel(info);
      return info;
    });
  };

  window.ZSB_UPDATE_INFO = { current: function () { return CUR; } };
})();
