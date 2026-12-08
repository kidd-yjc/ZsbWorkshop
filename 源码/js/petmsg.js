/* ===== v3.8.0 · 小岸的消息 =====
   要解决的问题：v3.2 的「每日问候」只在打开 App 时弹一下，你不开它就不说话。
   这里让它在后台也能开口——网页算好台词和时间，原生 PetMsgReceiver 按时播。

   分工，别搞混：
   - 文案只在网页这边产生。它手上有 PET_DATA.persona 那 1500 条，也懂早上该说什么。
   - 原生不碰文案，只做「到点弹通知」和「记账」，所以两边不会各写一套挑句子的逻辑。
   - 队列存原生 SharedPreferences（App）/ 本地补写（浏览器），消息页两边都能看。

   浏览器里没有桥，就用「补写」模拟：过去该发的时段，打开时补进本地日志。
   效果和 App 里一致，只是不会真的弹通知。
*/
window.ZSB_PETMSG = (function () {
  var K = 'zsb-petmsg';
  var LOGK = 'zsb-petmsg-log';
  var READK = 'zsb-petmsg-read';
  var DEF = { on: true, times: ['08:00', '12:30', '21:30'] };
  var cfg = load();
  var DAYS = 7;

  /* 三个时段各自的语气池。中午那个没用 persona.day——data-pet.js 里没有这组，
     day 是 scene.js 的场景描述（「白天·书桌」，不是对你说的话），拿来当消息很怪。 */
  var SLOTS = [
    { label: '早上', pools: ['morning', 'praise'] },
    { label: '中午', pools: ['idle', 'praise', 'morning'] },
    { label: '晚上', pools: ['night', 'tired', 'idle'] }
  ];

  function Z() { return window.ZSB; }
  function N() { return window.ZsbPetMsg; }
  function esc(s) {
    var z = Z();
    return (z && z.esc) ? z.esc(String(s == null ? '' : s)) : String(s == null ? '' : s);
  }
  function toast(m) { var z = Z(); if (z && z.toast) z.toast(m); }

  function load() {
    var out = { on: DEF.on, times: DEF.times.slice() };
    try {
      var v = JSON.parse(localStorage.getItem(K));
      if (v && typeof v === 'object') {
        out.on = v.on !== false;
        if (v.times && v.times.length === 3) out.times = v.times.slice();
      }
    } catch (e) {}
    return out;
  }
  function save() {
    try { localStorage.setItem(K, JSON.stringify(cfg)); } catch (e) {}
  }
  function loadLocal(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; }
  }
  function saveLocal(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  function avail() {
    try { return !!(N() && N().available && N().available() === '1'); } catch (e) { return false; }
  }

  /* ---------------- 台词 ---------------- */

  function hash(s) {
    var h = 0, i;
    for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0x7fffffff;
    return h;
  }

  function pickText(slot, dayIdx) {
    var P = (window.PET_DATA && window.PET_DATA.persona) || {};
    var conf = SLOTS[slot] || SLOTS[0];
    var pool = [];
    conf.pools.forEach(function (k) {
      if (P[k] && P[k].length) pool = pool.concat(P[k]);
    });
    if (!pool.length) pool = (P.fallback && P.fallback.length) ? P.fallback : ['……'];
    /* 同一天生成同一批，不然每刷新一次消息就换一句，看起来像抽风 */
    var d = new Date();
    var seed = hash(d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()) + dayIdx * 37 + slot * 11;
    return pool[Math.abs(seed) % pool.length];
  }

  /* ---------------- 时间 ---------------- */

  function atOf(dayOffset, hm) {
    var p = String(hm || '').split(':');
    var h = parseInt(p[0], 10), m = parseInt(p[1], 10);
    if (!isFinite(h) || !isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return 0;
    var x = new Date();
    x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() + dayOffset);
    x.setHours(h, m, 0, 0);
    return x.getTime();
  }

  /** includePast=true 时把今天已经过去的时段也算进去（浏览器补写用）。 */
  function build(days, includePast) {
    var out = [], now = Date.now(), d, s, at;
    for (d = 0; d < days; d++) {
      for (s = 0; s < cfg.times.length && s < SLOTS.length; s++) {
        at = atOf(d, cfg.times[s]);
        if (!at) continue;
        if (!includePast && at <= now + 45000) continue;
        out.push({ at: at, text: pickText(s, d) });
      }
    }
    return out;
  }

  /* ---------------- 原生同步 ---------------- */

  function push() {
    if (!avail()) return false;
    try {
      /* includePast=true 是有意的：新装进来时队列里只有未来的点，消息页会空着等一天。
         把今天已经过去的时段也塞进去，原生那边会按「过期太久不弹」处理，只补一条记录。
         重复塞不会重记，PetMsgReceiver 里有 seen 去重。 */
      return !!N().setQueue(JSON.stringify(build(DAYS, true)), cfg.on);
    } catch (e) { return false; }
  }

  function log() {
    if (avail()) {
      try { return JSON.parse(N().log() || '[]'); } catch (e) {}
    }
    backfillLocal();
    return loadLocal(LOGK, []);
  }

  /** 浏览器里的替身：过去该发的时段，打开时补进日志，跟 App 里原生补记录是一个意思。 */
  function backfillLocal() {
    if (avail()) return;
    var list = loadLocal(LOGK, []);
    if (!Array.isArray(list)) list = [];
    var has = {}, i;
    for (i = 0; i < list.length; i++) has[list[i].at] = 1;
    var q = build(3, true);
    var now = Date.now(), changed = false;
    for (i = 0; i < q.length; i++) {
      if (q[i].at <= now && !has[q[i].at]) {
        list.push({ at: q[i].at, text: q[i].text, skipped: false });
        changed = true;
      }
    }
    if (changed) {
      list.sort(function (a, b) { return a.at - b.at; });
      while (list.length > 60) list.shift();
      saveLocal(LOGK, list);
    }
  }

  function readAt() {
    return Number(loadLocal(READK, 0)) || 0;
  }
  function markRead() {
    var list = log();
    if (!list.length) return;
    var max = 0;
    for (var i = 0; i < list.length; i++) if (list[i].at > max) max = list[i].at;
    saveLocal(READK, max);
  }
  function unread() {
    var list = log(), r = readAt(), n = 0;
    for (var i = 0; i < list.length; i++) {
      if (!list[i].skipped && list[i].at > r) n++;
    }
    return n;
  }

  /* ---------------- 渲染 ---------------- */

  function fmtAt(ts) {
    var d = new Date(ts);
    var now = new Date();
    var hm = d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    if (d.toDateString() === now.toDateString()) return '今天 ' + hm;
    var y = new Date(now.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return '昨天 ' + hm;
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hm;
  }

  function bubble(m) {
    return '<div class="pm-msg' + (m.skipped ? ' pm-missed' : '') + '">' +
      '<div class="pm-av">岸</div>' +
      '<div class="pm-body">' +
      '<div class="pm-bub">' + esc(m.text) + '</div>' +
      '<div class="pm-time">' + fmtAt(m.at) + (m.skipped ? ' · 当时没弹出来' : '') + '</div>' +
      '</div></div>';
  }

  function view() {
    var list = log();
    var un = unread();
    var h = '';

    h += '<section class="page-head"><h1>小岸的消息</h1>' +
      '<p class="lede">' + (un > 0 ? '有 ' + un + ' 条没看' : '都看过了') +
      '。一天三条，早上、中午、晚上各一句。' +
      (avail() ? '关掉 App 也会响。' : '装在安卓包里才会真的推送，网页这边只补记录。') +
      '</p></section>';

    h += '<div class="pm-status' + (cfg.on ? ' on' : '') + '">' +
      '<span class="pm-st-dot"></span>' +
      '<b>' + (cfg.on ? '正在发' : '停着') + '</b>' +
      '<span class="pm-st-txt">' + cfg.times.join(' · ') + '</span>' +
      '</div>';

    h += '<div class="pm-list">';
    if (!list.length) {
      h += '<div class="pm-empty">还没有消息。小岸第一条会在下一个时段到。</div>';
    } else {
      var arr = list.slice().reverse(), i;
      for (i = 0; i < arr.length; i++) h += bubble(arr[i]);
    }
    h += '</div>';

    h += '<section class="pm-set">' +
      '<div class="pm-set-row"><span class="pm-k">发消息</span>' +
      '<button class="fl-switch' + (cfg.on ? ' on' : '') + '" data-pm="toggle" aria-label="开关"><i></i></button></div>' +
      '<div class="pm-set-row"><span class="pm-k">早上</span>' +
      '<input type="time" class="input pm-time" data-pm="t0" value="' + cfg.times[0] + '"></div>' +
      '<div class="pm-set-row"><span class="pm-k">中午</span>' +
      '<input type="time" class="input pm-time" data-pm="t1" value="' + cfg.times[1] + '"></div>' +
      '<div class="pm-set-row"><span class="pm-k">晚上</span>' +
      '<input type="time" class="input pm-time" data-pm="t2" value="' + cfg.times[2] + '"></div>' +
      '<p class="pm-note">时段改了会重排未来 7 天。已经发出去的那些不动。</p>' +
      '<button class="btn pm-clear" data-pm="clear">清空聊天记录</button>' +
      '</section>';

    return h;
  }

  /* ---------------- 交互 ---------------- */

  function bind(root) {
    if (!root) return;
    var i, els;

    /* 进来就算已读。放在 bind 里而不是 view 里，是因为 view 可能被重复调用。 */
    setTimeout(function () { markRead(); }, 600);

    els = root.querySelectorAll('[data-pm]');
    for (i = 0; i < els.length; i++) {
      (function (el) {
        var k = el.getAttribute('data-pm');
        if (k === 'toggle') {
          el.addEventListener('click', function () {
            cfg.on = !cfg.on;
            save();
            push();
            if (!cfg.on) {
              toast('小岸先不说话了。想听的时候再打开');
              if (avail()) { try { N().setQueue('[]', false); } catch (e) {} }
            } else {
              toast('好了，下一条按你设的时间来');
            }
            rerender();
          });
        } else if (k === 't0' || k === 't1' || k === 't2') {
          el.addEventListener('change', function () {
            var idx = Number(k.slice(1));
            if (!/^\d{2}:\d{2}$/.test(el.value)) return;
            cfg.times[idx] = el.value;
            save();
            push();
            toast('时段改了');
            rerender();
          });
        } else if (k === 'clear') {
          el.addEventListener('click', function () {
            if (!window.confirm('清空之后，之前的消息就找不回来了。清吗？')) return;
            if (avail()) { try { N().clearLog(); } catch (e) {} }
            saveLocal(LOGK, []);
            toast('清空了');
            rerender();
          });
        }
      })(els[i]);
    }
  }

  /** 就地重画消息页。找不到容器才退回整页重载——那条路会丢未保存的输入。 */
  function rerender() {
    var box = document.querySelector('.pet-grow');
    if (box) {
      box.innerHTML = view();
      bind(box);
      return;
    }
    try {
      window.dispatchEvent(new Event('hashchange'));
    } catch (e) {
      location.reload();
    }
  }

  /** 进 App / 切回前台时补一次：队列可能因为重装、清理数据变空，重推一遍不亏。 */
  function resume() {
    if (!cfg.on) return;
    if (!avail()) return;
    push();
  }

  return {
    view: view,
    bind: bind,
    unread: unread,
    markRead: markRead,
    resume: resume,
    on: function () { return cfg.on; },
    times: function () { return cfg.times.slice(); },
    avail: avail,
    _build: build,
    _log: log
  };
})();
