/* 今日三题（v3.11.2）
   首页最上面一张硬性卡：计算机、数学、英语各抽一道，当天固定、次日自动换。
   答完记进统计和错题本（走 app.js 的 recordStat / S.mistakes），不是自己另存一份。
   周日额外给一条「本周错题重测」入口。 */
(function () {
  var KEY = 'zsb-daily3';
  var SUBN = { cs: '计算机', math: '数学', en: '英语' };

  function ymd(d) {
    var m = d.getMonth() + 1, dd = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (dd < 10 ? '0' + dd : dd);
  }
  function tomorrow() {
    var d = new Date(); d.setDate(d.getDate() + 1);
    return ymd(d);
  }
  var TODAY = ymd(new Date());

  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function pool(sub) {
    var all = (window.QUIZ_DATA || []).concat(window.QUIZ2_DATA || []);
    return all.filter(function (q) {
      return q.sub === sub && Array.isArray(q.opts) && q.opts.length === 4
        && typeof q.ans === 'number' && (!q.type || q.type === 'single');
    });
  }
  function build() {
    var out = [];
    ['cs', 'math', 'en'].forEach(function (s) {
      var p = pool(s);
      if (!p.length) return;
      var q = p[hash(TODAY + s) % p.length];
      out.push({ id: q.id, sub: q.sub, ch: q.ch || '', q: q.q, opts: q.opts.slice(), ans: q.ans, exp: q.exp || '' });
    });
    return { date: TODAY, picks: out, got: {} };
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o && o.date === TODAY && Array.isArray(o.picks) && o.picks.length) {
        o.got = o.got || {};
        return o;
      }
    } catch (e) {}
    return null;
  }
  function store(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }

  function logWrong(q, pick) {
    try {
      if (window.recordStat) window.recordStat(q.sub, q.ch, false);
      if (typeof S === 'object' && Array.isArray(S.mistakes)) {
        var id = 'd' + TODAY.replace(/-/g, '') + q.id;
        if (!S.mistakes.some(function (m) { return m.id === id; })) {
          S.mistakes.unshift({
            id: id, sub: q.sub, ch: q.ch || '', q: q.q,
            ans: q.opts[q.ans], why: q.exp || '',
            times: 0, last: TODAY, box: 0, next: tomorrow()
          });
        }
        if (typeof save === 'function') save();
      }
    } catch (e) {}
  }
  function logRight(q) {
    try { if (window.recordStat) window.recordStat(q.sub, q.ch, true); if (typeof save === 'function') save(); } catch (e) {}
  }

  function card(q, i, db) {
    var got = db.got[q.id];
    var answered = typeof got === 'number';
    var opts = q.opts.map(function (o, k) {
      var cls = 'daily-opt';
      if (answered) {
        if (k === q.ans) cls += ' ok';
        else if (k === got) cls += ' bad';
      }
      return '<button class="' + cls + '" type="button" data-q="' + i + '" data-k="' + k + '"'
        + (answered ? ' disabled' : '') + '>' + String.fromCharCode(65 + k) + '. ' + o + '</button>';
    }).join('');
    var fb = '';
    if (answered) {
      var right = got === q.ans;
      fb = '<p class="daily-fb ' + (right ? 'ok' : 'bad') + '">'
        + (right ? '对了' : '错了，正确答案 ' + String.fromCharCode(65 + q.ans))
        + '</p>'
        + (q.exp ? '<p class="daily-exp">' + q.exp + '</p>' : '');
    }
    return '<article class="daily-q">'
      + '<div class="daily-qh"><span class="daily-tag">' + (SUBN[q.sub] || q.sub) + '</span>'
      + '<span class="daily-ch">' + (q.ch || '') + '</span></div>'
      + '<p class="daily-stem">' + q.q + '</p>'
      + '<div class="daily-opts">' + opts + '</div>' + fb + '</article>';
  }

  function paint(host) {
    if (!host) return;
    var db = load() || build();
    store(db);
    var done = db.picks.filter(function (q) { return typeof db.got[q.id] === 'number'; }).length;
    var right = db.picks.filter(function (q) { return db.got[q.id] === q.ans; }).length;
    var allDone = done === db.picks.length;
    var isSun = new Date().getDay() === 0;

    var head = '<div class="panel-head"><h2>今日三题</h2>'
      + '<span class="hint">三科各一道 · 今天的题明天自动换</span></div>'
      + '<div class="daily-bar"><div>已答 <b>' + done + '</b> / ' + db.picks.length
      + (done ? '　对 <b>' + right + '</b> 道' : '')
      + '</div>' + (allDone ? '<span class="daily-done">今天这组做完了</span>' : '<span class="hint">选一个，立刻判</span>') + '</div>';

    var sun = isSun
      ? '<div class="daily-sun">周日了，把这周错的题重测一遍再收工'
        + '<button class="btn sm" type="button" data-act="daily-srs">去错题本</button></div>'
      : '';

    host.innerHTML = '<section class="panel daily-panel">' + head
      + db.picks.map(function (q, i) { return card(q, i, db); }).join('')
      + sun + '</section>';

    /* 小岸小屋会把自己插到 #view 最前面，这里再抢一次第一，保证一进首页就是题 */
    var pv = host.parentNode;
    if (pv && pv.firstChild && pv.firstChild !== host) pv.insertBefore(host, pv.firstChild);

    host.querySelectorAll('.daily-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.q, k = +b.dataset.k;
        var q = db.picks[i];
        if (!q || typeof db.got[q.id] === 'number') return;
        db.got[q.id] = k;
        store(db);
        if (k === q.ans) logRight(q); else logWrong(q, k);
        paint(host);
      });
    });
    var srs = host.querySelector('[data-act="daily-srs"]');
    if (srs) srs.addEventListener('click', function () {
      var exist = document.querySelector('[data-act="srs-start"]');
      if (exist) { exist.click(); return; }
      location.hash = '#/mistakes';
    });
  }

  window.ZSB_DAILY = { paint: paint, today: TODAY };
})();
