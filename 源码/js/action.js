/* 升本工坊 v3.6.0 · 小岸的动作菜单
   ------------------------------------------------------------------
   以前点小岸只有一件事：换一句随机台词。现在给五个动作，每个都有冷却，
   不让人靠猛戳刷亲密度——刷出来的数字没有意义。

     摸头   1 小时一次，心情 +1（上限 20 分）
     聊两句 30 秒一次，抽一句 tap 池的话
     一起学 直接跳专注计时
     投喂   3 小时一次，20 金币换 10 EXP，心情 +3
     睡前故事 21:00–02:00 才出现，6 小时一次

   心情值不单独存：最近七天打卡率占 80 分，互动加成最多 20 分。
   存一个每天要维护的状态太容易跟真实进度脱节，算出来的更诚实。 */
(function () {
  var Z = window.ZSB;
  var D = window.PET_DATA;
  if (!Z || !D) return;

  var COOL = {
    head: 60 * 60 * 1000,
    talk: 30 * 1000,
    feed: 3 * 60 * 60 * 1000,
    story: 6 * 60 * 60 * 1000,
    /* v3.12.0 三个新动作：击掌可以常点，递水夸人隔一会儿再说，别刷 */
    highfive: 15 * 1000,
    water: 3 * 60 * 1000,
    praise: 4 * 60 * 1000
  };
  var FEED_COIN = 20;
  var FEED_EXP = 10;

  function pet() { return window.ZSB_PET ? window.ZSB_PET.get() : null; }
  function save() { if (window.ZSB_PET) window.ZSB_PET.save(); }
  function now() { return Date.now(); }

  /* 说话：优先写进 hero 里那行台词，没有才退 toast
     v3.9.0：第二个参数是署名，名人名言才带，普通的话不画破折号。
     署名单独包一层 span，字号小一号、颜色淡一点——跟正文一样大看着像一句话没说完。 */
  function say(t, by) {
    var txt = String(t || '');
    var esc = (Z && Z.esc) ? Z.esc : function (s) { return String(s); };
    var el = document.getElementById('pg-say');
    if (el) {
      el.innerHTML = '「' + esc(txt) + '」' +
        (by ? '<span class="say-by"> —— ' + esc(by) + '</span>' : '');
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      return;
    }
    var plain = '「' + txt + '」' + (by ? ' —— ' + by : '');
    var b = document.getElementById('pet-bubble');
    if (b) { b.textContent = plain; return; }
    if (Z.toast) Z.toast(plain);
  }

  function acts(p) {
    if (!p.acts || typeof p.acts !== 'object' || Array.isArray(p.acts)) p.acts = {};
    return p.acts;
  }
  function coolLeft(p, k) {
    var last = Number(acts(p)[k]) || 0;
    if (!last) return 0;
    var left = (last + COOL[k]) - now();
    return left > 0 ? left : 0;
  }
  function mark(p, k) { acts(p)[k] = now(); }
  function fmtLeft(ms) {
    var m = Math.ceil(ms / 60000);
    if (m >= 60) return Math.ceil(m / 60) + ' 小时';
    return m + ' 分钟';
  }

  /* ---------------- 台词抽取：软去重 ----------------
     不锁死「永不重复」——那会让顺序变得可预测，像在按目录念。
     只把最近说过的几条剔掉，剩下的全随机；池子大了窗口自然大。 */
  var SAID_K = 'zsb-said-v1';
  var SAID_WIN = 22;

  function saidOf(bucket) {
    try {
      var v = JSON.parse(localStorage.getItem(SAID_K + ':' + bucket) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function markSaid(bucket, t) {
    var a = saidOf(bucket);
    if (a[a.length - 1] === t) return;
    a.push(t);
    while (a.length > SAID_WIN) a.shift();
    try { localStorage.setItem(SAID_K + ':' + bucket, JSON.stringify(a)); } catch (e) {}
  }

  /* pool: [{t,a}] → 一个不带最近几条的随机项；池子小于 4 条时窗口收到 1 */
  function fresh(pool, bucket) {
    if (!pool || !pool.length) return null;
    var b = bucket || 'all';
    var win = Math.min(SAID_WIN, Math.max(0, pool.length - 3));
    var recent = win > 0 ? saidOf(b).slice(-win) : [];
    var avail = [], i;
    for (i = 0; i < pool.length; i++) {
      if (recent.indexOf(pool[i].t) < 0) avail.push(pool[i]);
    }
    if (!avail.length) avail = pool;
    var x = avail[Math.floor(Math.random() * avail.length)];
    markSaid(b, x.t);
    return x;
  }

  /* 200 条励志语录 */
  function quotes() {
    var q = (window.ZSB_QUOTE && window.ZSB_QUOTE.list) || [];
    var out = [];
    for (var i = 0; i < q.length; i++) if (q[i] && q[i].t) out.push(q[i]);
    return out;
  }

  /* 聊两句的总池：小岸的人格台词 + 励志语录，混着说才不腻 */
  function talkPool() {
    var out = [], i;
    var tap = (D.persona && D.persona.tap) || [];
    for (i = 0; i < tap.length; i++) out.push({ t: String(tap[i]), a: '' });
    var q = quotes();
    for (i = 0; i < q.length; i++) out.push(q[i]);
    return out;
  }

  function pick(key) {
    var arr = (D.persona && D.persona[key]) || (D.lines && D.lines[key]) || [];
    if (!arr.length) return '';
    var pool = [], i;
    for (i = 0; i < arr.length; i++) pool.push({ t: String(arr[i]), a: '' });
    var x = fresh(pool, key);
    if (!x) return '';
    var p = pet();
    var nm = (p && p.name) || D.defaultName || '小岸';
    return String(x.t).replace(/\{name\}/g, nm);
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* 最近七天打卡率 × 80 + 互动加成（≤20） */
  function heart() {
    var p = pet();
    if (!p) return 50;
    var hit = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      var k = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
      var x = p.days && p.days[k];
      if (x && (Number(x.min) > 0 || Object.keys(x.tasks || {}).length > 0)) hit++;
    }
    var base = hit / 7 * 80;
    var bonus = Math.min(20, Number(p.heartBonus) || 0);
    return Math.max(0, Math.min(100, Math.round(base + bonus)));
  }

  function heartTag(v) {
    if (v >= 85) return '很好';
    if (v >= 60) return '还行';
    if (v >= 35) return '有点低';
    return '不太好';
  }

  function isStoryTime() {
    var h = new Date().getHours();
    return h >= 21 || h < 2;
  }

  function refreshHeart() {
    var v = heart();
    var bar = document.querySelector('.pa-heart-bar i');
    if (bar) bar.style.width = v + '%';
    var b = document.querySelector('.pa-heart b');
    if (b) b.textContent = heartTag(v);
  }

  function html() {
    var p = pet();
    if (!p) return '';
    var hv = heart();
    var h = '<div class="pa-wrap">' +
      '<div class="pa-heart">' +
        '<span class="pa-heart-lbl">小岸的心情</span>' +
        '<span class="pa-heart-bar"><i style="width:' + hv + '%"></i></span>' +
        '<b>' + heartTag(hv) + '</b>' +
      '</div>' +
      '<div class="pa-bar">' +
        '<button type="button" class="pa-btn" data-pet-act="pa-head">🤚<em>摸摸头</em></button>' +
        '<button type="button" class="pa-btn" data-pet-act="pa-highfive">🙌<em>击掌</em></button>' +
        '<button type="button" class="pa-btn" data-pet-act="pa-water">🥛<em>递水</em></button>' +
        '<button type="button" class="pa-btn" data-pet-act="pa-feed">🍙<em>投喂</em></button>' +
        '<button type="button" class="pa-btn" data-pet-act="pa-study">📖<em>一起学</em></button>' +
        '<button type="button" class="pa-btn" data-pet-act="pa-praise">⭐<em>夸一句</em></button>' +
        '<button type="button" class="pa-btn" data-pet-act="pa-talk">💬<em>聊两句</em></button>' +
        (isStoryTime() ? '<button type="button" class="pa-btn" data-pet-act="pa-story">🌙<em>睡前故事</em></button>' : '') +
      '</div>' +
      '</div>';
    return h;
  }

  function act(name, el) {
    var p = pet();
    if (!p) return false;

    if (name === 'pa-head') {
      var l1 = coolLeft(p, 'head');
      if (l1 > 0) { say('刚摸过。' + fmtLeft(l1) + '后再来。'); return true; }
      mark(p, 'head');
      p.heartBonus = Math.min(20, (Number(p.heartBonus) || 0) + 1);
      save();
      say(pick('praise'));
      refreshHeart();
      return true;
    }

    if (name === 'pa-talk') {
      var l2 = coolLeft(p, 'talk');
      if (l2 > 0) { say('让我缓一下，' + fmtLeft(l2) + '。'); return true; }
      mark(p, 'talk');
      save();
      var tx = fresh(talkPool(), 'talk');
      if (tx) say(tx.t, tx.a);
      return true;
    }

    if (name === 'pa-study') {
      /* 专注计时在 #/focus，直接跳过去，比在这儿再开一套重复 */
      location.hash = '#/focus';
      return true;
    }

    if (name === 'pa-feed') {
      var l3 = coolLeft(p, 'feed');
      if (l3 > 0) { say('还不饿，' + fmtLeft(l3) + '后再说。'); return true; }
      if ((Number(p.coin) || 0) < FEED_COIN) { say('金币不够，先去做两个任务。'); return true; }
      mark(p, 'feed');
      p.coin = (Number(p.coin) || 0) - FEED_COIN;
      p.exp = (Number(p.exp) || 0) + FEED_EXP;
      p.heartBonus = Math.min(20, (Number(p.heartBonus) || 0) + 3);
      save();
      say('吃了。+' + FEED_EXP + ' EXP，还剩 ' + p.coin + ' 金币。');
      refreshHeart();
      return true;
    }

    if (name === 'pa-story') {
      var l4 = coolLeft(p, 'story');
      if (l4 > 0) { say('刚讲完一个，' + fmtLeft(l4) + '后再来。'); return true; }
      mark(p, 'story');
      save();
      say(pick('night'));
      return true;
    }

    /* ---------- v3.12.0 新增三个动作 ----------
       台词按好感分三档，配置在 js/data-pet2.js 的 acts 里；
       PET2 没加载时回落到老的随机池，不至于点下去没反应。 */
    if (name === 'pa-highfive' || name === 'pa-water' || name === 'pa-praise') {
      var key = name === 'pa-highfive' ? 'highfive' : (name === 'pa-water' ? 'water' : 'praise');
      var l5 = coolLeft(p, key);
      if (l5 > 0) { say('缓一下，' + fmtLeft(l5) + '。'); return true; }
      mark(p, key);
      var line = '';
      try { if (window.ZSB_PET2) line = window.ZSB_PET2.actLine(key); } catch (e) { line = ''; }
      if (!line) line = pick('praise');
      /* 好感加得比摸头多一点：这几个是要动脑子的互动 */
      try { if (window.ZSB_PET2) window.ZSB_PET2.addFav(key === 'praise' ? 2 : 1); } catch (e) {}
      p.heartBonus = Math.min(20, (Number(p.heartBonus) || 0) + (key === 'praise' ? 2 : 1));
      save();
      say(line);
      refreshHeart();
      return true;
    }

    return false;
  }

  window.ZSB_ACTION = {
    html: html,
    act: act,
    heart: heart,
    heartTag: heartTag,
    refreshHeart: refreshHeart,
    /* 给 pet.js 的房间卡戳一戳用：抽一句励志，带软去重 */
    quote: function () { return fresh(quotes(), 'quote'); },
    fresh: fresh
  };
})();
