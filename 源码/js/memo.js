/* =========================================================
   回忆时间线（v3.6.0）
   把「你已经走了多远」摊开给人看。

   数据全部从 P.days / P.streak / P.diary 现算，不新增存储字段 ——
   pet.js 的 load() 是白名单重建，少列一个字段就会在下次刷新时丢掉，
   能不碰就不碰。
   ========================================================= */
(function (global) {
  'use strict';

  function pet() {
    return (global.ZSB_PET && global.ZSB_PET.get) ? global.ZSB_PET.get() : null;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function today() {
    var d = new Date(), p2 = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function fmt(k) {
    var a = String(k || '').split('-');
    if (a.length !== 3) return k || '';
    return a[0] + '.' + Number(a[1]) + '.' + Number(a[2]);
  }
  function diffDays(a, b) {
    var t1 = new Date(String(a).replace(/-/g, '/') + ' 00:00:00').getTime();
    var t2 = new Date(String(b).replace(/-/g, '/') + ' 00:00:00').getTime();
    if (!isFinite(t1) || !isFinite(t2)) return 0;
    return Math.round((t2 - t1) / 86400000);
  }

  /* 只算真正「有动静」的日子：学了分钟，或者勾了任务。
     P.days 里只要打开过一次就会建条目，那些 0 分钟的不算打卡。 */
  function punchDays(p) {
    var out = [];
    Object.keys(p.days || {}).forEach(function (k) {
      var d = p.days[k] || {};
      var min = Number(d.min) || 0;
      var t = 0;
      if (d.tasks && typeof d.tasks === 'object') {
        Object.keys(d.tasks).forEach(function (x) { if (d.tasks[x]) t++; });
      }
      if (min > 0 || t > 0) out.push(k);
    });
    return out.sort();
  }

  function node(n) {
    return '<li>' +
      (n.d ? '<b>' + esc(fmt(n.d)) + '</b>' : '<b class="mm-none">—</b>') +
      '<em>' + esc(n.t) + '</em>' +
      (n.s ? '<span>' + esc(n.s) + '</span>' : '') +
    '</li>';
  }

  function html() {
    var p = pet();
    if (!p) return '';
    var ks = punchDays(p);
    var L = [];

    if (!ks.length) {
      return '<div class="panel pg-panel mm">' +
        '<div class="panel-head"><h2>这一路</h2><span class="hint">还没开始</span></div>' +
        '<p class="mm-empty">这里还空着。<br>等你来第一天，我就把它记下来。</p>' +
      '</div>';
    }

    L.push({ d: ks[0], t: '第一次打卡', s: '那天你可能只是随手点了一下，我记住了。' });
    if (ks.length >= 7) L.push({ d: ks[6], t: '第 7 次打卡', s: '一周。书已经开始翻出折角。' });
    if (ks.length >= 30) L.push({ d: ks[29], t: '第 30 次打卡', s: '一个月。这已经不是「随便试试」了。' });
    if (ks.length >= 100) L.push({ d: ks[99], t: '第 100 次打卡', s: '一百次。你比你以为的稳。' });

    if (p.streak && Number(p.streak.best) >= 3) {
      L.push({ d: '', t: '最长连着 ' + Number(p.streak.best) + ' 天', s: '中间肯定有想放弃的时候。' });
    }

    var last = ks[ks.length - 1];
    var since = diffDays(last, today());
    if (ks.length >= 2) {
      L.push({
        d: last,
        t: '最近一次打卡',
        s: since <= 0 ? '就是今天。' : (since === 1 ? '是昨天的事。' : ('已经是 ' + since + ' 天前了。'))
      });
    }

    var dk = Object.keys(p.diary || {}).sort();
    if (dk.length) {
      L.push({ d: dk[dk.length - 1], t: '留下 ' + dk.length + ' 篇复盘', s: '最近一篇是这天写的。' });
    }

    /* 新的在上面，最近发生过的事更该被先看见 */
    L.reverse();

    var head = '<div class="panel-head"><h2>这一路</h2><span class="hint">' +
      ks.length + ' 次打卡</span></div>';

    return '<div class="panel pg-panel mm">' + head +
      '<ol class="mm-list">' + L.map(node).join('') + '</ol>' +
    '</div>';
  }

  global.ZSB_MEMO = { html: html, punchDays: punchDays };
})(window);
