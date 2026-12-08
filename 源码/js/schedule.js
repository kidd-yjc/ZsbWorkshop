/* =========================================================
   主动日程（v3.6.0）
   她不只是等你点开才说话。这里管三件事：

   1) 每天第一次进小屋，她先说一句 —— 当天说过就不再重复
   2) 连续坐了 45 分钟，提醒起身 —— 45 分钟内只提醒一次
   3) 断签 3 天以上，留一张便条 —— 当天一张

   状态存在 P.sched（greet / rise / note 三个时间戳）。
   ⚠ pet.js 的 load() 是白名单重建，新字段不列进去就会丢，
     所以那边必须同步加 sched，否则每次刷新都会重新打招呼。

   展示用右下角浮层，不占页面布局 ——
   小屋页一屏要塞下「简报 + 立绘 + 动作条」，再挤一条横条就把动作条顶出去了。
   ========================================================= */
(function (global) {
  'use strict';

  var SIT_MS = 45 * 60 * 1000;   /* 多久算坐久了 */
  var AUTO_HIDE = 9000;          /* 浮层自动收起 */

  function D() { return global.PET_DATA || {}; }
  function pet() {
    return (global.ZSB_PET && global.ZSB_PET.get) ? global.ZSB_PET.get() : null;
  }
  function save() {
    if (global.ZSB_PET && global.ZSB_PET.save) global.ZSB_PET.save();
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function hour() { return new Date().getHours(); }
  function pick(a) {
    return (a && a.length) ? a[Math.floor(Math.random() * a.length)] : '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* 安静时段内不主动弹，跟提醒页的设置共用一份数据 */
  function quietNow() {
    var p = pet();
    if (!p || !p.quiet || p.quiet.on === false) return false;
    var s = p.quiet.start, e = p.quiet.end;
    if (!/^\d\d:\d\d$/.test(s || '') || !/^\d\d:\d\d$/.test(e || '')) return false;
    var d = new Date();
    var t = d.getHours() * 60 + d.getMinutes();
    var a = Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
    var b = Number(e.slice(0, 2)) * 60 + Number(e.slice(3, 5));
    if (a === b) return false;
    return a < b ? (t >= a && t < b) : (t >= a || t < b);
  }

  /* ---------- 三件事 ---------- */

  function chkNote() {
    var p = pet();
    if (!p) return null;
    if ((Number(p.gap) || 0) < 3) return null;
    var t = today();
    p.sched = p.sched || {};
    if (p.sched.note === t) return null;
    p.sched.note = t;
    save();
    return {
      kind: 'note',
      title: '桌上压着一张纸条',
      text: pick((D().persona || {}).gap3) || '书还翻在上次那页，你回来接着看就行。'
    };
  }

  function chkGreet() {
    var p = pet();
    if (!p) return null;
    if (quietNow()) return null;
    var t = today();
    p.sched = p.sched || {};
    if (p.sched.greet === t) return null;
    p.sched.greet = t;
    save();
    var persona = D().persona || {};
    var h = hour();
    var key = h < 10 ? 'morning' : (h >= 23 || h < 5 ? 'night' : 'greet');
    return {
      kind: 'greet',
      title: '小岸',
      text: String(pick(persona[key]) || '来了。今天也一起吧。').replace(/\{name\}/g, p.name || '小岸')
    };
  }

  function chkRise() {
    var p = pet();
    if (!p || quietNow()) return null;
    var now = Date.now();
    var KEY = 'zsb-sit-start';
    var start = 0;
    try { start = Number(global.localStorage.getItem(KEY) || 0); } catch (e) { start = 0; }
    if (!start || now - start > SIT_MS * 8) {
      /* 第一次进来，或者这条记录已经太旧（换了一天/关过页面），重新计时 */
      try { global.localStorage.setItem(KEY, String(now)); } catch (e) {}
      return null;
    }
    if (now - start < SIT_MS) return null;
    p.sched = p.sched || {};
    if (p.sched.rise && now - Number(p.sched.rise) < SIT_MS) return null;
    p.sched.rise = now;
    save();
    return {
      kind: 'rise',
      title: '坐了挺久了',
      text: pick((D().persona || {}).tired) || '站起来走两步吧，就两分钟。'
    };
  }

  /* ---------- 浮层 ---------- */

  var hideTimer = null;

  function close(el) {
    if (!el || !el.parentNode) return;
    if (el.className.indexOf('out') < 0) el.className += ' out';
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 260);
  }

  function show(msg) {
    if (!document.body || !msg) return;
    try {
      var old = document.getElementById('sh-note');
      if (old && old.parentNode) old.parentNode.removeChild(old);

      var el = document.createElement('div');
      el.className = 'sh-note sh-' + msg.kind;
      el.id = 'sh-note';
      el.innerHTML =
        '<div class="sh-av">🐰</div>' +
        '<div class="sh-txt"><b>' + esc(msg.title) + '</b><span>' + esc(msg.text) + '</span></div>' +
        '<button class="sh-x" type="button" aria-label="关掉">×</button>';
      document.body.appendChild(el);

      var x = el.querySelector('.sh-x');
      if (x && x.addEventListener) {
        x.addEventListener('click', function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          close(el);
        });
      }
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { close(el); }, AUTO_HIDE);
    } catch (e) {
      /* 假 DOM / 老 WebView 里没有 createElement 之类，静默跳过，别把页面带崩 */
    }
  }

  /* ---------- 对外 ---------- */

  function check(opts) {
    var silent = !!(opts && opts.silent);
    var msg = chkNote() || chkGreet() || chkRise();
    if (msg && !silent) show(msg);
    return msg;
  }

  global.ZSB_SCHED = {
    check: check,
    quietNow: quietNow,
    /* 调试用：手动重置，方便反复看效果 */
    reset: function () {
      var p = pet();
      if (!p) return;
      p.sched = {};
      save();
      try { global.localStorage.removeItem('zsb-sit-start'); } catch (e) {}
    }
  };
})(window);
