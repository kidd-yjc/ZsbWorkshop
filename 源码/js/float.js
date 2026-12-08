/* ===== v3.10 · 系统悬浮条（APK 专属）=====
   对应原生 StudyFloatService。浏览器里没有 ZsbFloat 桥，整块降级成一句提示。

   v3.7 那版是为音乐做的：显示歌名、歌手、封面、进度。音乐模块在 v3.10 摘掉了，
   但下面这套东西一样能用——原生 overlay、可拖动、吸边、圆角、透明度、实时预览，
   换的只是数据源：

     倒计时  距专升本还有多少天
     专注    番茄钟还剩多少，点一下开始/暂停
     任务    今天几件事做完了几件
     小岸    随机一句，戳一下就换

   原生那边不知道这些是什么，只认 name / label / pct / active 四个字段，
   所以再加一种显示只要改这个文件，不用重打包。
*/
window.ZSB_FLOAT = (function () {
  var K = 'zsb-float';
  var DEF = {
    on: false, alpha: 0.95, scale: 1, dark: true, stick: true, mode: 'float',
    shape: 'capsule', view: 'auto', tapAction: 'toggle', idleHide: false,
    radiusK: 0.62, tint: 'dark'
  };
  var VIEWS = ['auto', 'countdown', 'focus', 'task', 'quote'];
  var cfg = loadCfg();
  var expanded = false;
  var lastSig = '';
  var progAt = 0;
  var qIdx = -1;

  function num(v, d, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) return d;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function loadCfg() {
    var out = {
      on: DEF.on, alpha: DEF.alpha, scale: DEF.scale, stick: DEF.stick, mode: DEF.mode,
      shape: DEF.shape, view: DEF.view, tapAction: DEF.tapAction,
      idleHide: DEF.idleHide, radiusK: DEF.radiusK, tint: DEF.tint
    };
    try {
      var v = JSON.parse(localStorage.getItem(K));
      if (!v || typeof v !== 'object') return out;
      out.on = !!v.on;
      out.alpha = num(v.alpha, DEF.alpha, 0.35, 1);
      out.scale = num(v.scale, DEF.scale, 0.8, 1.6);
      out.stick = v.stick !== false;
      out.mode = (v.mode === 'top') ? 'top' : 'float';
      out.shape = (v.shape === 'card' || v.shape === 'mini') ? v.shape : 'capsule';
      out.view = VIEWS.indexOf(v.view) >= 0 ? v.view : 'auto';
      out.tapAction = (v.tapAction === 'expand') ? 'expand' : 'toggle';
      out.idleHide = v.idleHide === true;
      out.radiusK = num(v.radiusK, DEF.radiusK, 0, 1);
      out.tint = (v.tint === 'light' || v.tint === 'auto') ? v.tint : 'dark';
      out.dark = out.tint !== 'light';
    } catch (e) {}
    return out;
  }

  function saveCfg() {
    try { localStorage.setItem(K, JSON.stringify(cfg)); } catch (e) {}
  }

  function N() { return window.ZsbFloat; }
  function Z() { return window.ZSB; }
  function toast(m) { var z = Z(); if (z && z.toast) z.toast(m); }
  function esc(s) {
    var z = Z();
    return (z && z.esc) ? z.esc(String(s == null ? '' : s)) : String(s == null ? '' : s);
  }

  function avail() {
    try { return !!(N() && N().available && N().available() === '1'); } catch (e) { return false; }
  }
  function can() {
    try { return avail() && N().canDraw() === '1'; } catch (e) { return false; }
  }

  function fmt(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) { var h = Math.floor(m / 60); return h + ':' + (m % 60 < 10 ? '0' : '') + (m % 60); }
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function push(kind, o) {
    if (!avail()) return;
    var s;
    try { s = JSON.stringify(o || {}); } catch (e) { return; }
    try {
      if (kind === 'show') N().show(s);
      else if (kind === 'hide') N().hide();
      else N().update(s);
    } catch (e) {}
  }

  function styleOf() {
    return {
      alpha: cfg.alpha, scale: cfg.scale, dark: cfg.dark, stick: cfg.stick, mode: cfg.mode,
      shape: cfg.shape, tapAction: cfg.tapAction, idleHide: cfg.idleHide,
      radiusK: cfg.radiusK, tint: cfg.tint, view: cfg.view
    };
  }

  /* ---------------- 四种数据源 ---------------- */

  function timerOf() {
    try {
      if (window.ZSB_TIMER && window.ZSB_TIMER.get) return window.ZSB_TIMER.get();
    } catch (e) {}
    /* 没有 ZSB_TIMER（老缓存/别的页面）就退回读盘，至少还能看见「有没有在跑」 */
    try {
      var o = JSON.parse(localStorage.getItem('zsb-timer-run') || '{}');
      if (o && o.running && o.endAt) {
        var left = Math.max(0, Math.ceil((o.endAt - Date.now()) / 1000));
        if (left > 0) return { running: true, left: left, total: o.total || 0, mode: o.mode || 25, kind: o.kind || 'work' };
      }
    } catch (e) {}
    return { running: false, left: 0, total: 0, mode: 25, kind: 'work' };
  }

  function daysLeft() {
    try {
      var z = Z();
      if (z && z.daysTo && z.S && z.S.examDate) {
        var n = z.daysTo(z.S.examDate);
        if (typeof n === 'number' && isFinite(n)) return n;
      }
    } catch (e) {}
    return null;
  }

  function taskOf() {
    try {
      if (window.ZSB_CAPSULE && window.ZSB_CAPSULE.data) return window.ZSB_CAPSULE.data();
    } catch (e) {}
    return { done: 0, total: 6, pct: 0, min: 0, streak: 0 };
  }

  /* 小岸的话：一次抽一句存住，隔一阵才换。每次 sync 都抽会让浮条一直闪。 */
  var qShown = null, qAt = 0;
  function quoteOf() {
    var now = Date.now();
    if (qShown && now - qAt < 45000) return qShown;
    qAt = now;
    var q = null;
    var list = (window.ZSB_QUOTE && window.ZSB_QUOTE.list) || [];
    /* 浮条宽度只够一行，优先挑能整句读完的短语（9~15 字），没有再退回随机 */
    if (list.length) {
      var short = [];
      for (var i = 0; i < list.length; i++) {
        var t = String(list[i].t || '');
        if (t.length >= 7 && t.length <= 11) short.push(list[i]);
      }
      if (short.length) q = short[Math.floor(Math.random() * short.length)];
    }
    try { if (!q && window.ZSB && ZSB.quote) q = ZSB.quote(); } catch (e) {}
    if (!q && list.length) q = list[Math.floor(Math.random() * list.length)];
    qShown = q || { t: '坐下，只做这一件事。', a: '' };
    return qShown;
  }

  /** 当前该显示什么。auto 的规则：番茄在跑就报时间，否则报天数。 */
  function pickView() {
    if (cfg.view !== 'auto') return cfg.view;
    var t = timerOf();
    return t.running ? 'focus' : 'countdown';
  }

  function cur() {
    var v = pickView();
    if (v === 'focus') {
      var t = timerOf();
      var brk = t.kind === 'break';
      return {
        key: 'focus',
        icon: brk ? '☕' : '◷',
        name: fmt(t.left),
        label: (brk ? '休息' : '专注') + ' · ' + (t.mode || 25) + ' 分钟',
        sub: t.running ? '进行中 · 点一下暂停' : '点一下开始',
        pct: t.total > 0 ? Math.min(100, Math.round((1 - t.left / t.total) * 100)) : 0,
        active: !!t.running,
        btn: t.running ? '❚❚' : '▶',
        idle: false
      };
    }
    if (v === 'task') {
      var c = taskOf();
      return {
        key: 'task',
        icon: '✓',
        name: c.done + '/' + c.total,
        label: '今日任务' + (c.min > 0 ? ' · ' + c.min + ' 分' : ''),
        sub: c.done >= c.total && c.total > 0 ? '今天清完了' : '还差 ' + Math.max(0, c.total - c.done) + ' 件',
        pct: c.pct || 0,
        active: false,
        btn: '›',
        idle: false
      };
    }
    if (v === 'quote') {
      var q = quoteOf();
      return {
        key: 'quote',
        icon: '岸',
        name: String(q.t || '').slice(0, 12),
        label: q.a ? '—— ' + q.a : '小岸说',
        sub: '点一下换一句',
        pct: 0,
        active: false,
        btn: '↻',
        idle: false
      };
    }
    var d = daysLeft();
    return {
      key: 'countdown',
      icon: '天',
      name: d === null ? '—' : String(d),
      label: '距专升本',
      sub: (function () {
        try { return Z().S.examDate + ' 开考'; } catch (e) { return ''; }
      })(),
      pct: d === null ? 0 : Math.max(0, Math.min(100, Math.round(100 - d / 400 * 100))),
      active: false,
      btn: '›',
      idle: false
    };
  }

  /** 推当前状态。四个字段任一变了才推，否则切个页都刷一遍原生。 */
  function sync(force) {
    if (!cfg.on || !avail()) return;
    if (!can()) return;
    var c = cur();
    var sig = [c.key, c.name, c.label, c.sub, c.pct, c.active ? 1 : 0,
      cfg.alpha, cfg.scale, cfg.stick, cfg.mode, cfg.shape,
      cfg.tapAction, cfg.idleHide, cfg.radiusK, cfg.tint
    ].join('|');
    if (!force && sig === lastSig) return;
    var first = lastSig === '';
    lastSig = sig;
    var s = styleOf();
    s.name = c.name;
    s.label = c.label;
    s.artist = c.label;   /* 原生还认这个老字段名，顺手给上 */
    s.sub = c.sub;
    s.icon = c.icon;
    s.btn = c.btn || (c.active ? '❚❚' : '>' ) 
    s.pct = c.pct;
    s.playing = c.active;
    s.active = c.active;
    s.idle = c.idle;
    s.view = c.key;
    push(first ? 'show' : 'update', s);
  }

  function syncProgress() {
    if (!cfg.on || !avail() || !expanded) return;
    var now = Date.now();
    if (now - progAt < 2000) return;
    progAt = now;
    var c = cur();
    try { N().progress(c.pct); } catch (e) {}
  }

  /* 番茄在跑的时候每秒刷一次：不刷的话浮条上的时间是不动的。 */
  function tick() {
    if (!cfg.on || !avail() || !can()) return;
    var c = cur();
    if (c.key === 'focus' && c.active) { lastSig = ''; sync(true); }
  }

  function setOn(v) {
    v = !!v;
    if (v && !avail()) { toast('悬浮条只在安卓 App 里生效，浏览器上没有'); return; }
    cfg.on = v;
    saveCfg();
    if (v && !can()) {
      toast('还差一个「显示在其他应用上层」的权限，点下面那个按钮去开');
      paint();
      return;
    }
    if (v) {
      lastSig = '';
      sync(true);
      toast('浮条开了。拖它换位置，点它开始专注');
    } else {
      push('hide', null);
      lastSig = '';
      toast('浮条关了');
    }
    paint();
  }

  /** 原生点了按钮：开始暂停 / 上一个 / 下一个 / 关闭 / 展开收起 / 权限被拒。 */
  function onCmd(cmd, status) {
    if (cmd === 'toggle') {
      var t = timerOf();
      if (t.running) {
        try { ZSB_TIMER.toggle(); } catch (e) {}
      } else {
        /* 没在跑的时候点一下，直接开一轮默认时长的番茄 */
        try {
          if (!window.ZSB_TIMER) throw 0;
          var g = ZSB_TIMER.get();
          if (g.left <= 0) ZSB_TIMER.reset();
          ZSB_TIMER.toggle();
        } catch (e) {
          var z = Z();
          if (z && z.setCur) { location.hash = '#/focus'; toast('去专注页开一轮'); }
        }
      }
      setTimeout(function () { lastSig = ''; sync(true); }, 300);
    } else if (cmd === 'prev' || cmd === 'next') {
      var i = VIEWS.indexOf(cfg.view);
      if (i < 0) i = 0;
      i = cmd === 'next' ? (i + 1) % VIEWS.length : (i - 1 + VIEWS.length) % VIEWS.length;
      cfg.view = VIEWS[i];
      saveCfg();
      lastSig = '';
      sync(true);
      paint();
    } else if (cmd === 'close') {
      cfg.on = false;
      lastSig = '';
      saveCfg();
      paint();
      toast('浮条关了');
    } else if (cmd === 'expand') {
      expanded = true;
      progAt = 0;
      syncProgress();
    } else if (cmd === 'collapse') {
      expanded = false;
    } else if (cmd === 'status') {
      if (status === 'denied') {
        cfg.on = false;
        saveCfg();
        paint();
        toast('没拿到悬浮窗权限，浮层开不了');
      } else if (status === 'nofgs') {
        cfg.on = false;
        saveCfg();
        paint();
        toast('系统不让起前台服务，去设置里给它「自启动」和「省电无限制」');
      }
    }
  }

  /* ---------------- 设置卡片 ---------------- */

  function seg(k, on, label) {
    return '<button class="fl-pill' + (on ? ' on' : '') + '" data-fl="' + k + '">' + label + '</button>';
  }
  function chip(k, on, label) {
    return '<button class="fl-chip' + (on ? ' on' : '') + '" data-fl="' + k + '">' +
      (on ? '✓ ' : '') + label + '</button>';
  }
  function slider(k, min, max, val, label) {
    return '<input type="range" class="fl-range" data-fl="' + k + '" min="' + min + '" max="' + max +
      '" value="' + val + '">' +
      '<span class="fl-v" id="fl-v-' + k + '">' + label + '</span>';
  }

  /* 设置卡顶部的实时预览：纯 CSS 仿一个浮条，改哪项当场变。 */
  function pvHtml() {
    var c = cur();
    var cls = 'fl-preview pv-' + cfg.shape + ' pv-' + cfg.tint;
    var st = '--k:' + cfg.radiusK;
    /* 小球形态只放得下一个数：直接报主数值，比放个图标有用 */
    var body = cfg.shape === 'mini'
      ? '<span class="pv-num">' + esc(c.name) + '</span>'
      : '<span class="pv-ic">' + esc(c.icon) + '</span>' +
        '<span class="pv-txt"><b>' + esc(c.name) + '</b><em>' + esc(c.label) + '</em></span>' +
        '<span class="pv-play">' + esc(c.btn || '▶') + '</span>';
    return '<div class="' + cls + '" style="' + st + '">' + body + '</div>';
  }

  function html() {
    if (!avail()) {
      return '<section class="fl-card fl-off"><div class="fl-head"><b>系统浮条</b>' +
        '<span class="fl-tag">仅 App</span></div>' +
        '<p class="fl-note">装安卓包后，切到微信也能浮在屏幕上看着还剩几天、番茄还剩多久。浏览器里没有这层权限，做不了。</p></section>';
    }
    var ok = can();
    var body = '';
    if (!ok) {
      body = '<p class="fl-note">安卓要求先给「显示在其他应用上层」，不给的话浮层加不上去，会直接失败。</p>' +
        '<button class="btn fl-btn" data-fl="perm">去开权限</button>';
    } else {
      body =
        '<div class="fl-pv-wrap">' + pvHtml() + '<span class="fl-pv-tip">先看长相，改哪项当场变</span></div>' +
        '<div class="fl-sec">显示什么</div>' +
        '<div class="fl-row"><span class="fl-k">内容</span><div class="fl-seg">' +
          seg('view-auto', cfg.view === 'auto', '自动') +
          seg('view-countdown', cfg.view === 'countdown', '天数') +
          seg('view-focus', cfg.view === 'focus', '番茄') +
        '</div></div>' +
        '<div class="fl-row"><span class="fl-k">　</span><div class="fl-seg">' +
          seg('view-task', cfg.view === 'task', '任务') +
          seg('view-quote', cfg.view === 'quote', '小岸') +
        '</div></div>' +
        '<p class="fl-note" style="margin:-2px 0 8px">自动＝番茄在跑就报时间，没跑就报天数。' +
        '浮条上左右两个箭头可以随时换一种。</p>' +

        '<div class="fl-sec">长相</div>' +
        '<div class="fl-row"><span class="fl-k">形状</span><div class="fl-seg">' +
          seg('shape-capsule', cfg.shape === 'capsule', '胶囊') +
          seg('shape-card', cfg.shape === 'card', '卡片') +
          seg('shape-mini', cfg.shape === 'mini', '小球') +
        '</div></div>' +
        '<div class="fl-row"><span class="fl-k">配色</span><div class="fl-seg">' +
          seg('tint-dark', cfg.tint === 'dark', '深色') +
          seg('tint-light', cfg.tint === 'light', '浅色') +
          seg('tint-auto', cfg.tint === 'auto', '跟主题') +
        '</div></div>' +
        '<div class="fl-row' + (cfg.shape === 'card' ? '' : ' fl-dim') + '">' +
          '<span class="fl-k">圆角</span>' +
          slider('radius', 0, 100, Math.round(cfg.radiusK * 100), Math.round(cfg.radiusK * 100) + '%') +
        '</div>' +
        '<div class="fl-row"><span class="fl-k">透明度</span>' +
          slider('alpha', 35, 100, Math.round(cfg.alpha * 100), Math.round(cfg.alpha * 100) + '%') +
        '</div>' +
        '<div class="fl-row"><span class="fl-k">大小</span>' +
          slider('scale', 80, 160, Math.round(cfg.scale * 100), Math.round(cfg.scale * 100) + '%') +
        '</div>' +

        '<div class="fl-sec">怎么用</div>' +
        '<div class="fl-row"><span class="fl-k">位置</span><div class="fl-seg">' +
          seg('pos-float', cfg.mode === 'float', '可拖动') +
          seg('pos-top', cfg.mode === 'top', '贴顶') +
        '</div></div>' +
        '<div class="fl-row"><span class="fl-k">贴边</span><div class="fl-seg">' +
          seg('stick-on', cfg.stick, '吸边') +
          seg('stick-off', !cfg.stick, '随意') +
        '</div></div>' +
        '<div class="fl-row"><span class="fl-k">点一下</span><div class="fl-seg">' +
          seg('tap-expand', cfg.tapAction === 'expand', '展开') +
          seg('tap-toggle', cfg.tapAction === 'toggle', '开始暂停') +
        '</div></div>' +
        '<div class="fl-row"><span class="fl-k">没在跑</span><div class="fl-seg">' +
          seg('idle-hide', cfg.idleHide, '藏起来') +
          seg('idle-show', !cfg.idleHide, '留着') +
        '</div></div>' +

        '<button class="btn fl-btn fl-btn-ghost" data-fl="reset">把浮条挪回默认位置</button>' +
        '<p class="fl-note">「跟主题」是跟着应用当前深浅走，深色界面就深、浅色界面就浅。' +
        '小球形态只留一个圆点，占的地方最小。' +
        '国产 ROM 会杀后台：去系统设置给本应用开「自启动」和「省电无限制」，否则切出去一会儿浮层就没了。</p>';
    }
    return '<section class="fl-card"><div class="fl-head"><b>系统浮条</b>' +
      '<span class="fl-tag">' + (cfg.on ? '已开' : '关着') + '</span>' +
      '<button class="fl-switch' + (cfg.on ? ' on' : '') + '" data-fl="toggle" aria-label="开关浮条"><i></i></button></div>' +
      body + '</section>';
  }

  function bind(root) {
    if (!root) return;
    var i, els;
    els = root.querySelectorAll('[data-fl]');
    for (i = 0; i < els.length; i++) {
      (function (el) {
        var k = el.getAttribute('data-fl');

        if (k === 'alpha' || k === 'scale' || k === 'radius') {
          el.addEventListener('input', function () {
            var v = Number(el.value) / 100;
            if (k === 'alpha') cfg.alpha = num(v, 0.95, 0.35, 1);
            else if (k === 'scale') cfg.scale = num(v, 1, 0.8, 1.6);
            else cfg.radiusK = num(v, 0.62, 0, 1);
            saveCfg();
            var lab = root.querySelector('#fl-v-' + k);
            if (lab) lab.textContent = Math.round(v * 100) + '%';
            lastSig = '';
            sync(true);
          });
          return;
        }

        el.addEventListener('click', function () {
          if (k === 'toggle') { setOn(!cfg.on); return; }
          if (k === 'perm') {
            try { N().requestPerm(); } catch (e) { toast('打不开系统页面，去手机设置里搜「其他应用上层」'); }
            return;
          }
          if (k === 'reset') {
            try { N().resetPos(); } catch (e) {}
            setTimeout(function () {
              lastSig = '';
              sync(true);
              toast('位置归位了');
            }, 320);
            return;
          }

          if (k === 'view-auto') cfg.view = 'auto';
          else if (k === 'view-countdown') cfg.view = 'countdown';
          else if (k === 'view-focus') cfg.view = 'focus';
          else if (k === 'view-task') cfg.view = 'task';
          else if (k === 'view-quote') cfg.view = 'quote';
          else if (k === 'shape-capsule') cfg.shape = 'capsule';
          else if (k === 'shape-card') cfg.shape = 'card';
          else if (k === 'shape-mini') cfg.shape = 'mini';
          else if (k === 'tint-dark') cfg.tint = 'dark';
          else if (k === 'tint-light') cfg.tint = 'light';
          else if (k === 'tint-auto') cfg.tint = 'auto';
          else if (k === 'pos-float') cfg.mode = 'float';
          else if (k === 'pos-top') cfg.mode = 'top';
          else if (k === 'stick-on') cfg.stick = true;
          else if (k === 'stick-off') cfg.stick = false;
          else if (k === 'tap-expand') cfg.tapAction = 'expand';
          else if (k === 'tap-toggle') cfg.tapAction = 'toggle';
          else if (k === 'idle-hide') cfg.idleHide = true;
          else if (k === 'idle-show') cfg.idleHide = false;
          else return;

          /* 跟主题：看当前 html 上挂的是不是暗色 */
          if (cfg.tint === 'auto') {
            var de = document.documentElement;
            var darkOn = de && (de.getAttribute('data-theme') === 'dark' || de.classList.contains('dark'));
            cfg.dark = !!darkOn;
          } else {
            cfg.dark = cfg.tint !== 'light';
          }
          saveCfg();
          lastSig = '';
          sync(true);
          paint();
        });
      })(els[i]);
    }
  }

  function paint() {
    var host = document.getElementById('fl-host');
    if (!host) return;
    host.innerHTML = html();
    bind(host);
  }

  /** 进专注页时拉一次：开关是开着的但服务没起来（刚重装、被杀），补一次 show。 */
  function resume() {
    if (!cfg.on) return;
    if (!avail()) return;
    if (!can()) return;
    lastSig = '';
    sync(true);
  }

  setInterval(tick, 1000);

  return {
    avail: avail,
    can: can,
    on: function () { return cfg.on; },
    setOn: setOn,
    sync: sync,
    syncProgress: syncProgress,
    onCmd: onCmd,
    html: html,
    bind: bind,
    paint: paint,
    resume: resume,
    cfg: function () {
      return {
        on: cfg.on, alpha: cfg.alpha, scale: cfg.scale, dark: cfg.dark,
        stick: cfg.stick, mode: cfg.mode, shape: cfg.shape, view: cfg.view,
        tapAction: cfg.tapAction, idleHide: cfg.idleHide,
        radiusK: cfg.radiusK, tint: cfg.tint
      };
    },
    /* 给测试用：不碰桥也能算出「此刻该显示什么」 */
    _cur: cur
  };
})();
