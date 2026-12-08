/* ===== v3.3 · 学习胶囊 =====
   参考「音乐岛」的灵动岛：平时折叠成一颗药丸只报账，点开滑出四格。
   数据全部现算，不新增存储；展开态只记一个 localStorage 开关。
   和音乐岛的区别：那边是 WebGL 液态玻璃 + 音频波形，这边用 CSS 玻璃 + 进度环，
   因为备考站主要跑在低端安卓上，363KB 的 WebGL 库不值。
*/
window.ZSB_CAPSULE = (function () {
  var OPEN_KEY = 'zsb-cap-open';
  var root = null, wrap = null, pill = null, scrim = null;
  var open = false;

  function Z() { return window.ZSB; }
  function esc(s) { return (Z() && Z().esc) ? Z().esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function today() { return (Z() && Z().todayStr) ? Z().todayStr() : new Date().toISOString().slice(0, 10); }
  function pet() { return (window.ZSB_PET && window.ZSB_PET.get()) || null; }

  /* ---------- 今天的账 ---------- */
  function data() {
    var z = Z(), p = pet(), d = today();
    var tasks = (window.PET_DATA && window.PET_DATA.tasks) || [];
    var total = tasks.length || 6;
    var day = (p && p.days && p.days[d]) || {};
    var done = Object.keys(day.tasks || {}).length;
    var min = Number(day.min) || 0;
    var streak = 0;
    if (p && p.streak) {
      streak = (typeof p.streak === 'number') ? p.streak : (Number(p.streak.cur) || 0);
    }
    var wrong = 0;
    try {
      var ms = (z && z.S && z.S.mistakes) || [];
      ms.forEach(function (m) { if (m && m.last === d) wrong++; });
    } catch (e) {}
    var left = null;
    try {
      if (z && z.daysTo && z.S && z.S.examDate) left = z.daysTo(z.S.examDate);
    } catch (e) {}
    var rec = (p && p.diary && p.diary[d]) || null;
    return {
      d: d, min: min, done: done, total: total,
      pct: Math.min(100, Math.round(done / Math.max(1, total) * 100)),
      streak: streak, wrong: wrong,
      left: (typeof left === 'number' && isFinite(left)) ? left : null,
      wrote: !!(rec && (rec.learn || rec.stuck || rec.next))
    };
  }

  function line(c) {
    if (c.done >= c.total && c.total > 0) return '今天六件事全清了，可以停。';
    if (c.min === 0 && c.done === 0) return '还没开始。先做二十分钟，别定计划。';
    if (c.wrong > 0) return '今天错了 <b>' + c.wrong + '</b> 道，睡前把它们过一遍。';
    if (c.left !== null && c.left >= 0 && c.left <= 30) return '还有 <b>' + c.left + '</b> 天，别开新章，回头啃错题。';
    if (c.streak >= 7) return '连着 <b>' + c.streak + '</b> 天了，别在第 ' + (c.streak + 1) + ' 天断。';
    if (!c.wrote) return '做了事但没写复盘，现在补三句还来得及。';
    return '进度在走，不用加码，按今天这个量再来一天。';
  }

  /* ---------- 渲染 ---------- */
  function pillHtml(c) {
    var h = '<button type="button" class="cap-pill' + (c.pct >= 100 ? ' done' : '') +
      (c.done < c.total && new Date().getHours() >= 20 ? ' breath' : '') +
      '" data-cap="toggle" aria-expanded="' + (open ? 'true' : 'false') + '">';
    h += '<span class="cap-ring" style="--p:' + c.pct + '"><i>' + c.pct + '</i></span>';
    h += '<span class="cap-txt"><b>今日 ' + c.min + ' 分</b><em>' + c.done + '/' + c.total + ' 任务' +
      (c.streak > 0 ? ' · 连 ' + c.streak + ' 天' : '') + '</em></span>';
    h += '<svg class="cap-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    h += '</button>';
    return h;
  }

  function panelHtml(c) {
    var h = '<div class="cap-panel" role="dialog" aria-label="今日简报">';
    h += '<div class="cap-head"><b>今天</b><span>' + c.d + '</span></div>';
    h += '<div class="cap-grid">';
    h += '<div class="cap-cell"><b>' + c.min + '</b><span>分钟</span></div>';
    h += '<div class="cap-cell"><b>' + c.done + '/' + c.total + '</b><span>任务</span></div>';
    h += '<div class="cap-cell"><b>' + c.streak + '</b><span>连续天</span></div>';
    h += '<div class="cap-cell' + (c.wrong > 0 ? ' warn' : '') + '"><b>' + c.wrong + '</b><span>今日错题</span></div>';
    h += '</div>';
    h += '<p class="cap-line">' + line(c) + (c.left !== null ? '　距考试 <b>' + c.left + '</b> 天。' : '') + '</p>';
    h += '<div class="cap-acts">';
    h += '<a class="btn" href="#/pet">去打卡</a>';
    h += '<a class="btn ghost" href="#/pet/diary">写复盘</a>';
    h += '<a class="btn ghost" href="#/focus">专注</a>';
    h += '</div>';
    h += '</div>';
    return h;
  }

  /* 总览和小屋本来就有完整简报，胶囊在那儿只是重复一遍数字，所以藏起来。
     其它 15 个页面才是它该出现的地方：刷题时抬头就能看见今天的账。 */
  function shouldShow() {
    var h = '';
    try { h = String(location.hash || ''); } catch (e) {}
    if (!h || h === '#' || h === '#/' || /^#\/home\b/.test(h)) return false;
    if (/^#\/pet(\/|$)/.test(h)) return false;
    return true;
  }

  function paint() {
    if (!wrap) return;
    if (!shouldShow()) {
      wrap.style.display = 'none';
      if (scrim) scrim.className = 'cap-scrim';
      open = false;
      return;
    }
    wrap.style.display = '';
    var c = data();
    var html = pillHtml(c) + (open ? panelHtml(c) : '');
    /* 只换内容，不重建外壳，避免每帧丢焦点 */
    wrap.innerHTML = html;
    wrap.className = 'cap-wrap' + (open ? ' open' : '');
    if (scrim) scrim.className = 'cap-scrim' + (open ? ' on' : '');
  }

  function setOpen(v) {
    open = !!v;
    try { localStorage.setItem(OPEN_KEY, open ? '1' : '0'); } catch (e) {}
    paint();
  }

  function mount() {
    if (document.getElementById('cap-wrap')) return;
    var host = document.getElementById('view');
    if (!host || !host.parentNode) return;

    scrim = document.createElement('div');
    scrim.className = 'cap-scrim';
    scrim.setAttribute('data-cap', 'scrim');
    document.body.appendChild(scrim);

    wrap = document.createElement('div');
    wrap.className = 'cap-wrap';
    wrap.id = 'cap-wrap';
    host.parentNode.insertBefore(wrap, host);

    paint();

    document.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== document) {
        var a = t.getAttribute && t.getAttribute('data-cap');
        if (a === 'toggle') { setOpen(!open); return; }
        if (a === 'scrim') { setOpen(false); return; }
        t = t.parentNode;
      }
      /* 点面板里的链接要收起 */
      if (open && e.target && e.target.closest && e.target.closest('.cap-panel a')) setOpen(false);
    }, false);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) setOpen(false);
    }, false);

    /* 滚过一屏就收一点边距，让它更像贴在顶上 */
    var onScroll = function () {
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (wrap) wrap.className = 'cap-wrap' + (open ? ' open' : '') + (y > 40 ? ' scrolled' : '');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', function () {
      if (!shouldShow() && open) open = false;
      paint();
      onScroll();
    });
    onScroll();
  }

  /* 路由切换/打卡后刷新数字 */
  function refresh() { if (wrap) paint(); }

  function init() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { mount(); });
    } else {
      mount();
    }
    try { open = localStorage.getItem(OPEN_KEY) === '1'; } catch (e) {}
    setInterval(refresh, 30000);
    return true;
  }

  init();

  return {
    mount: mount,
    paint: refresh,
    data: data,
    line: line,
    setOpen: setOpen,
    isOpen: function () { return open; },
    _wrap: function () { return wrap; }
  };
})();
