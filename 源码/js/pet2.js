/* 升本工坊 v3.12.0 · 小岸扩容运行时
   ------------------------------------------------------------------
   静态配置在 js/data-pet2.js（window.PET2），这里只管状态和渲染。
   状态存 localStorage['zsb-pet2']，和养成主存档 zsb-pet 分开，
   这样以后再加东西不会把老存档冲掉。
   对外接口全挂在 window.ZSB_PET2，pet.js / action.js 都从这里取图取字。 */
(function () {
  'use strict';

  var D = window.PET2 || {};
  var KEY = 'zsb-pet2';

  function Z() { return window.ZSB || {}; }
  function pet() { try { return window.ZSB_PET.get(); } catch (e) { return null; } }
  function petSave() { try { window.ZSB_PET.save(); } catch (e) {} }
  function today(s) { return Z().todayStr ? Z().todayStr(s) : (s || new Date().toISOString().slice(0, 10)); }
  function esc(s) {
    if (Z().esc) return Z().esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function clamp(n, a, b) { n = Number(n) || 0; return n < a ? a : (n > b ? b : n); }
  function pick(a) { return a && a.length ? a[Math.floor(Math.random() * a.length)] : ''; }

  /* ================= 状态 ================= */
  var DEF = {
    bg: '',           /* 手动选的背景 id，空表示按时间自动 */
    wear: 'uniform',  /* 服装 id；'form' 表示穿回三档形态原样 */
    acc: [],          /* 已戴上身的配饰 id（最多 2 件） */
    own: [],          /* 已解锁的配饰 id（解锁后一直有） */
    buy: [],          /* 用金币买下的服装/背景 id */
    gift: [],         /* 买下的房间摆件 id */
    diary: {},        /* 'YYYY-MM-DD' -> 文本 */
    mem: {},          /* 回忆节点 id -> 日期 */
    ev: {},           /* 事件 id -> 1（说过就不再说了） */
    evNow: '',        /* 当前待看的事件 id */
    chat: 0,          /* 追问对话游标 */
    chatNote: '',     /* 上一句她的回答 */
    chatTrail: [],    /* 最近三轮问答，追加在面板里，不重绘整页 */
    chatAt: 0,
    memo: [],         /* 本地记忆：[{k,v}] */
    q3: {},           /* 她出的三道题：{day, ids:[], got:0, ok:0, done:0, reveal:-1} */
    pomo: { day: '', cnt: 0, total: 0 },
    base: null,       /* 当天统计基线，用来算今日正确率 */
    sum: {},          /* 'YYYY-MM-DD' -> {min,q,ok,n} 打卡小结用的快照 */
    lastOpen: ''
  };
  var P2 = load();
  function load() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { o = {}; }
    for (var k in DEF) if (o[k] === undefined) o[k] = DEF[k];
    if (!Array.isArray(o.acc)) o.acc = [];
    if (!Array.isArray(o.own)) o.own = [];
    /* 3.12.1：吉他拨片换成学士帽，老存档里的 pick 一律迁到 cap */
    var mig = function (arr) {
      var i = arr.indexOf('pick');
      if (i >= 0) arr[i] = 'cap';
      var seen = {}, out = [];
      arr.forEach(function (v) { if (v && !seen[v]) { seen[v] = 1; out.push(v); } });
      arr.length = 0;
      out.forEach(function (v) { arr.push(v); });
      return arr;
    };
    mig(o.acc); mig(o.own);
    if (!Array.isArray(o.buy)) o.buy = [];
    if (!Array.isArray(o.gift)) o.gift = [];
    if (!Array.isArray(o.memo)) o.memo = [];
    if (typeof o.diary !== 'object' || !o.diary) o.diary = {};
    if (typeof o.mem !== 'object' || !o.mem) o.mem = {};
    if (typeof o.ev !== 'object' || !o.ev) o.ev = {};
    if (typeof o.q3 !== 'object' || !o.q3) o.q3 = {};
    if (typeof o.pomo !== 'object' || !o.pomo) o.pomo = { day: '', cnt: 0, total: 0 };
    return o;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P2)); } catch (e) {} }

  /* ================= 数值口径 ================= */
  var LV = [0, 100, 300, 600, 1000, 1600, 2400, 3500];
  function level() {
    var e = Number((pet() || {}).exp) || 0, lv = 1;
    for (var i = 0; i < LV.length; i++) if (e >= LV[i]) lv = i + 1;
    return lv;
  }
  function streakCur() { return Number(((pet() || {}).streak || {}).cur) || 0; }
  function quizTotal() {
    var st = (Z().S || {}).stats || {}, n = 0;
    ['cs', 'math', 'en'].forEach(function (s) {
      var b = st[s] || {};
      for (var k in b) n += Number(b[k] && b[k].n) || 0;
    });
    return n;
  }
  function masteryMax() {
    var m = (Z().S || {}).mastery || {}, best = 0;
    ['cs', 'math', 'en'].forEach(function (s) {
      var b = m[s] || {}, k = Object.keys(b);
      if (!k.length) return;
      var sum = 0;
      k.forEach(function (x) { sum += Number(b[x]) || 0; });
      var avg = sum / k.length;
      if (avg > best) best = avg;
    });
    return Math.round(best);
  }
  /* 番茄累计：S.pomo 只存当天，这里按天把增量攒进 total */
  function pomoSync() {
    var sp = (Z().S || {}).pomo || {};
    var d = sp.day || '', c = Number(sp.count) || 0;
    if (P2.pomo.day === d) {
      if (c > P2.pomo.cnt) { P2.pomo.total = (Number(P2.pomo.total) || 0) + (c - P2.pomo.cnt); P2.pomo.cnt = c; }
    } else {
      P2.pomo.day = d; P2.pomo.cnt = c;
      P2.pomo.total = (Number(P2.pomo.total) || 0) + c;
    }
  }
  function pomoTotal() { return Number(P2.pomo.total) || 0; }

  function condMet(c) {
    if (!c) return false;
    if (c.type === 'streak') return streakCur() >= c.n;
    if (c.type === 'quiz') return quizTotal() >= c.n;
    if (c.type === 'pomo') return pomoTotal() >= c.n;
    if (c.type === 'master') return masteryMax() >= c.n;
    if (c.type === 'lv') return level() >= c.n;
    if (c.type === 'days') return Object.keys((pet() || {}).days || {}).length >= c.n;
    return false;
  }
  function accOwned(a) { return P2.own.indexOf(a.id) >= 0 || condMet(a.cond); }
  function wearUnlocked(w) {
    if (w.lv <= level()) return true;
    if (P2.buy.indexOf(w.id) >= 0) return true;
    /* 上一级的服装可以提前一级买，别让人为了换件衣服硬刷 */
    if (w.lv <= level() + 1 && P2.buy.indexOf(w.id) >= 0) return true;
    return false;
  }
  function bgUnlocked(b) {
    if (b.lv <= level()) return true;
    if (P2.buy.indexOf(b.id) >= 0) return true;
    return false;
  }
  function ownCost(item) { return 120 + Math.max(0, item.lv - 1) * 90; }

  /* 好感五档 */
  function fav() {
    var v = Number((pet() || {}).intimacy) || 0, out = D.fav[0];
    D.fav.forEach(function (f) { if (v >= f.min) out = f; });
    return out;
  }
  function favIdx() {
    var v = Number((pet() || {}).intimacy) || 0, i = 0;
    D.fav.forEach(function (f, j) { if (v >= f.min) i = j; });
    return i;
  }
  function myName() {
    for (var i = 0; i < P2.memo.length; i++) if (P2.memo[i].k === 'name' && P2.memo[i].v) return P2.memo[i].v;
    return '';
  }
  function callMe() {
    var n = myName(), f = fav();
    if (f.min >= 60 && n) return n;
    return f.call || '你';
  }
  function addFav(n) {
    var p = pet(); if (!p) return;
    p.intimacy = clamp((Number(p.intimacy) || 0) + n, 0, 100);
    petSave();
  }
  function addExp(n) {
    var p = pet(); if (!p) return;
    p.exp = (Number(p.exp) || 0) + n;
    petSave();
  }

  /* ================= 背景 / 立绘 / 配饰 ================= */
  function bgById(id) {
    for (var i = 0; i < D.bgs.length; i++) if (D.bgs[i].id === id) return D.bgs[i];
    return null;
  }
  function wearById(id) {
    for (var i = 0; i < D.wears.length; i++) if (D.wears[i].id === id) return D.wears[i];
    return null;
  }
  function accById(id) {
    for (var i = 0; i < D.accs.length; i++) if (D.accs[i].id === id) return D.accs[i];
    return null;
  }
  function autoBg() {
    var h = new Date().getHours(), lv = level(), want = 'morning';
    var gap = Number((pet() || {}).gapDays) || 0;
    var left = null;
    try { left = Z().daysTo ? Z().daysTo(((Z().S || {}).examDate) || '2027-04-17') : null; } catch (e) { left = null; }
    if (gap > 0) want = 'rain';
    else if (left !== null && left >= 0 && left <= 30 && lv >= 6 && h >= 14 && h < 18) want = 'classroom';
    else if (h >= 5 && h < 10) want = lv >= 5 && new Date().getMonth() <= 1 ? 'snow' : 'morning';
    else if (h >= 10 && h < 12) want = lv >= 3 ? 'lib' : 'morning';
    else if (h >= 12 && h < 14) want = lv >= 6 ? 'canteen' : 'rain';
    else if (h >= 14 && h < 16) want = lv >= 3 ? 'lib' : 'rain';
    else if (h >= 16 && h < 19) want = lv >= 4 ? 'roof' : 'rain';
    else if (h >= 19 && h < 21) want = lv >= 3 ? 'lib' : 'rain';
    else want = 'night';
    if (!bgById(want) || !bgUnlocked(bgById(want))) {
      /* 退回到已解锁里时间最接近的那张 */
      var order = ['morning', 'rain', 'lib', 'roof', 'canteen', 'snow', 'night', 'classroom'];
      for (var i = 0; i < order.length; i++) {
        var b = bgById(order[i]);
        if (b && bgUnlocked(b)) { want = order[i]; break; }
      }
      if (want === 'coat') want = 'rain';
    }
    return want;
  }
  function bgNow() {
    if (P2.bg) { var b = bgById(P2.bg); if (b && bgUnlocked(b)) return b; }
    return bgById(autoBg()) || D.bgs[0];
  }
  function bgSrc() { return (bgNow() || {}).src || 'assets/pet/room.jpg'; }

  function wearNow() {
    /* 'form' 是「穿回本来的样子」，走三档形态老图，不套配饰框 */
    if (!P2.wear || P2.wear === 'form') return null;
    var w = wearById(P2.wear);
    return (w && wearUnlocked(w)) ? w : null;
  }
  function wearSrc() { var w = wearNow(); return w ? w.src : ''; }

  function accList() {
    var out = [];
    P2.acc.forEach(function (id) {
      var a = accById(id);
      if (a && accOwned(a)) out.push(a);
    });
    return out;
  }
  function accHTML(cls) {
    var out = '';
    accList().forEach(function (a) {
      out += '<img class="' + (cls || 'p2-acc') + ' p2-acc-' + a.id + '" src="' + a.src + '" alt="" draggable="false">';
    });
    return out;
  }
  function giftHTML() {
    var out = '';
    (P2.gift || []).forEach(function (id) {
      var g = giftById(id);
      if (!g) return;
      out += '<span class="p2-gift p2-gift-' + g.id + '" style="left:' + g.pos[0] + '%;top:' + g.pos[1] + '%" title="' + esc(g.name) + '"></span>';
    });
    return out;
  }
  function giftById(id) {
    for (var i = 0; i < (D.gifts || []).length; i++) if (D.gifts[i].id === id) return D.gifts[i];
    return null;
  }

  /* ================= 一次性场景事件 ================= */
  function checkEvents() {
    var p = pet(); if (!p) return;
    var lv = level(), sk = streakCur(), gap = Number(p.gapDays) || 0;
    var left = null;
    try { left = Z().daysTo ? Z().daysTo(((Z().S || {}).examDate) || '2027-04-17') : null; } catch (e) {}
    var h = new Date().getHours();
    var fire = function (id) { if (!P2.ev[id]) { P2.ev[id] = 1; if (!P2.evNow) P2.evNow = id; } };
    if (lv >= 2) fire('lvup');
    if (sk >= 7) fire('streak7');
    if (sk >= 30) fire('streak30');
    if (gap > 0) fire('comeback');
    if (left !== null && left <= 100) fire('exam100');
    if (h >= 0 && h < 4) fire('latenight');
    if (P2.evNow && !D.events[P2.evNow]) P2.evNow = '';
  }
  function evHTML() {
    if (!P2.evNow) return '';
    var arr = D.events[P2.evNow] || [];
    if (!arr.length) return '';
    var idx = Number(P2.ev['#' + P2.evNow]) || 0;
    var line = arr[idx % arr.length];
    return '<div class="p2-ev">' +
      '<p class="p2-ev-t">' + esc(line) + '</p>' +
      '<button type="button" class="p2-btn" data-p2="ev-next">' +
        (idx + 1 < arr.length ? '再听一句' : '嗯，知道了') + '</button></div>';
  }

  /* ================= 睡前一句 ================= */
  function isNight() { var h = new Date().getHours(); return h >= 23 || h < 4; }
  function nightLine() {
    var n = callMe();
    var a = [
      '这个点了。' + n + '，今天到这儿。',
      '灯关了吧，明天早上那两页比现在这两页好读。',
      '我不催你，但你眼睛已经不在字上了。',
      '睡前不用复盘，躺着就行。',
      '明天七点我叫你。……开玩笑的，我没有闹钟。'
    ];
    return pick(a);
  }

  /* ================= 追问式对话 ================= */
  function chatCur() {
    var c = D.chat || [];
    if (!c.length) return null;
    return c[(P2.chat | 0) % c.length];
  }
  function chatHTML() {
    var c = chatCur();
    if (!c) return '';
    var trail = Array.isArray(P2.chatTrail) ? P2.chatTrail.slice(-3) : [];
    var h = '<div class="panel p2-chat" id="p2-chatbox">' +
      '<div class="panel-head"><h2>跟她聊两句</h2><span class="hint">选一个，她会接</span></div>';
    if (trail.length) {
      h += '<div class="p2-trail">';
      trail.forEach(function (x) {
        h += '<div class="p2-trow"><span class="p2-tq">' + esc(x.q) + '</span>' +
          '<span class="p2-ta">你：' + esc(x.a || '') + '</span>' +
          '<i>' + esc(x.r) + '</i></div>';
      });
      h += '</div>';
    }
    if (P2.chatNote) {
      h += '<p class="p2-say">「' + esc(P2.chatNote) + '」</p>';
    } else {
      h += '<p class="p2-say">「' + esc(c.q) + '」</p>';
    }
    h += '<div class="p2-opts">';
    c.a.forEach(function (o, i) {
      h += '<button type="button" class="p2-opt" data-p2="chat" data-i="' + i + '">' + esc(o.t) + '</button>';
    });
    h += '</div>';
    h += '<button type="button" class="p2-btn ghost" data-p2="chat-next">换一个话题</button>';
    h += '</div>';
    return h;
  }
  /* 只重画这一块，页面不重建，滚动不动 */
  function paintChat() {
    var box = document.getElementById('p2-chatbox');
    if (!box) { rerender(); return; }
    var tmp = document.createElement('div');
    tmp.innerHTML = chatHTML();
    var nw = tmp.firstChild;
    if (nw && box.parentNode) box.parentNode.replaceChild(nw, box);
  }

  /* ================= 她出题考你（每天三道） ================= */
  function quizPool() {
    var all = [];
    try { all = (Z().QUIZ ? Z().QUIZ() : []) || []; } catch (e) { all = []; }
    return all.filter(function (q) {
      return q && q.q && Array.isArray(q.opts) && q.opts.length >= 2 && typeof q.ans === 'number';
    });
  }
  function q3Today() {
    var d = today();
    if (P2.q3.day === d && Array.isArray(P2.q3.ids) && P2.q3.ids.length) return P2.q3;
    /* 优先从错题本里抽，抽不满再补题库。错题本里的题在 P2 里存了原文，能直接用 */
    var pool = quizPool(), ids = [], seen = {};
    var mis = ((Z().S || {}).mistakes) || [];
    mis.slice(0, 60).forEach(function (m) {
      if (ids.length >= 2) return;
      if (!m || !m.q) return;
      for (var i = 0; i < pool.length; i++) {
        if (pool[i].q === m.q && !seen[pool[i].id]) { ids.push(pool[i].id); seen[pool[i].id] = 1; break; }
      }
    });
    var guard = 0;
    while (ids.length < 3 && pool.length && guard++ < 400) {
      var q = pool[Math.floor(Math.random() * pool.length)];
      if (!q || seen[q.id]) continue;
      ids.push(q.id); seen[q.id] = 1;
    }
    P2.q3 = { day: d, ids: ids, got: 0, ok: 0, done: 0 };
    save();
    return P2.q3;
  }
  /* v3.13.0：答完原地停住，题和选项都在这块面板里换，不整页重绘。
     以前答完调 ZSB.render()，整页重建 → 滚动归零，人被甩回顶上。 */
  function quizCardHTML() {
    var st = q3Today(), pool = quizPool(), q = null;
    for (var i = 0; i < pool.length; i++) if (pool[i].id === st.ids[st.done]) { q = pool[i]; break; }
    var reveal = (st.reveal === undefined || st.reveal === null) ? -1 : Number(st.reveal);
    var last = st.done >= 2;
    var h = '<div class="panel p2-q3" id="p2-q3box">' +
      '<div class="panel-head"><h2>小岸出题</h2><span class="hint">' +
      (st.done >= 3 ? '今天做完了' : '第 ' + (st.done + 1) + ' / 3 题') + '</span></div>';
    if (!q) {
      h += '<p class="p2-note">今天的题做完了。' + (st.ok >= 2 ? '不错。' : '错的我记着，明天再问。') +
        '</p><button type="button" class="p2-btn ghost" data-p2="q3-redo">再抽三道</button>';
    } else {
      h += '<p class="p2-q">' + esc(q.q) + '</p><div class="p2-opts col">';
      q.opts.forEach(function (o, k) {
        var cls = 'p2-opt';
        if (reveal >= 0) {
          if (k === q.ans) cls += ' ok';
          else if (k === reveal) cls += ' bad';
        }
        h += '<button type="button" class="' + cls + '" data-p2="q3" data-i="' + k + '"' +
          (reveal >= 0 ? ' disabled' : '') + '>' + esc(o) + '</button>';
      });
      h += '</div>';
      if (reveal < 0) {
        h += '<p class="p2-note" id="p2-q3-tip">选一个。</p>';
      } else {
        var right = reveal === q.ans;
        h += '<p class="p2-note' + (right ? ' p2-ok' : ' p2-bad') + '">' +
          (right ? '对。' : '不对，答案是「' + esc(q.opts[q.ans]) + '」。') +
          esc(q.exp || '') + '</p>' +
          '<button type="button" class="p2-btn" data-p2="q3-next">' +
          (last ? '看今天的结果' : '下一题') + '</button>';
      }
    }
    h += '</div>';
    return h;
  }
  /* 只换这块面板，不碰页面其它地方，滚动位置一动不动 */
  function paintQuiz() {
    var box = document.getElementById('p2-q3box');
    if (!box) { rerender(); return; }
    var tmp = document.createElement('div');
    tmp.innerHTML = quizCardHTML();
    var nw = tmp.firstChild;
    if (nw && box.parentNode) box.parentNode.replaceChild(nw, box);
  }

  /* ================= 捏一下：吱吱声（Web Audio 现场合成，不加音频文件） =================
   白噪音在 v3.13.0 整块删了（代码留档 _tools/backup/noise-removed-v3130.js），
   这里只借 AudioContext 做一声短促的橡胶鸭子叫：
   一个锯齿波从上往下滑 + 一点点噪声当"橡胶摩擦"，长度 110~170ms 随机，
   基频 620~900Hz 随机，所以连点几下不会听着像同一段录音。
   必须由真实点击触发（tap 是手势路径），创建后立刻 resume()，否则安卓 WebView 会静音。 */
  var DUCK_AC = null;
  function duckAC() {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!DUCK_AC) { try { DUCK_AC = new C(); } catch (e) { return null; } }
    if (DUCK_AC.state === 'suspended') { try { DUCK_AC.resume(); } catch (e) {} }
    return DUCK_AC;
  }
  function squeak() {
    var ac = duckAC();
    if (!ac) return false;
    try {
      var t0 = ac.currentTime;
      var dur = 0.11 + Math.random() * 0.06;
      var f0 = 620 + Math.random() * 280;      /* 起始音高 */
      var f1 = f0 * (1.55 + Math.random() * 0.35); /* 上滑到这儿 */
      var f2 = f0 * (0.78 + Math.random() * 0.18); /* 再掉下来一点，才像被捏扁 */

      var osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, t0);
      osc.frequency.linearRampToValueAtTime(f1, t0 + dur * 0.42);
      osc.frequency.linearRampToValueAtTime(f2, t0 + dur);

      var bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f1 * 1.1, t0);
      bp.Q.value = 2.2;

      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.34, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      /* 橡胶摩擦：极短的噪声爆点，音量很小 */
      var nlen = Math.floor(ac.sampleRate * dur);
      var nbuf = ac.createBuffer(1, nlen, ac.sampleRate);
      var nd = nbuf.getChannelData(0);
      for (var i = 0; i < nlen; i++) {
        var w = Math.random() * 2 - 1;
        nd[i] = w * (1 - i / nlen) * 0.5;
      }
      var nsrc = ac.createBufferSource();
      nsrc.buffer = nbuf;
      var ng = ac.createGain();
      ng.gain.value = 0.08;

      osc.connect(bp); bp.connect(g); g.connect(ac.destination);
      nsrc.connect(ng); ng.connect(ac.destination);

      osc.start(t0); osc.stop(t0 + dur + 0.02);
      nsrc.start(t0); nsrc.stop(t0 + dur);
      return true;
    } catch (e) { return false; }
  }

  /* ================= 日记 / 回忆 / 小结 ================= */
  function dayStat(d) {
    var days = (pet() || {}).days || {};
    var o = days[d] || {};
    return { min: Number(o.min) || 0, q: Number(o.q) || 0, tasks: Object.keys(o.tasks || {}).length };
  }
  function baseSnap() {
    var st = (Z().S || {}).stats || {};
    var o = { day: today(), n: {}, r: {} };
    ['cs', 'math', 'en'].forEach(function (s) {
      var b = st[s] || {}, n = 0, r = 0;
      for (var k in b) { n += Number(b[k] && b[k].n) || 0; r += Number(b[k] && b[k].r) || 0; }
      o.n[s] = n; o.r[s] = r;
    });
    return o;
  }
  function todayRate() {
    if (!P2.base || P2.base.day !== today()) { P2.base = baseSnap(); save(); }
    var st = (Z().S || {}).stats || {}, dn = 0, dr = 0;
    ['cs', 'math', 'en'].forEach(function (s) {
      var b = st[s] || {}, n = 0, r = 0;
      for (var k in b) { n += Number(b[k] && b[k].n) || 0; r += Number(b[k] && b[k].r) || 0; }
      dn += n - (P2.base.n[s] || 0); dr += r - (P2.base.r[s] || 0);
    });
    return { n: Math.max(0, dn), r: Math.max(0, dr), pct: dn > 0 ? Math.round(dr / dn * 100) : 0 };
  }
  function makeDiary(d) {
    var s = dayStat(d), rt = todayRate();
    var q = s.q || rt.n, ok = rt.r, wrong = Math.max(0, q - ok);
    var rate = q > 0 ? Math.round(ok / q * 100) : 0;
    var tpl;
    if (s.min === 0 && q === 0) tpl = D.diary.zero;
    else if (new Date().getHours() >= 23) tpl = D.diary.late;
    else if (s.min < 40) tpl = D.diary.light;
    else if (s.min < 120) tpl = D.diary.mid;
    else tpl = D.diary.heavy;
    return pick(tpl).replace(/\{min\}/g, s.min).replace(/\{q\}/g, q)
      .replace(/\{wrong\}/g, wrong).replace(/\{rate\}/g, rate);
  }
  function diaryOf(d) {
    if (!P2.diary[d]) { P2.diary[d] = makeDiary(d); save(); }
    return P2.diary[d];
  }
  /* v3.13.0：修「前几天七行全是今天」。
     旧代码写的是 today(t)，可 today() 根本不接参数，永远返回今天，
     再叠加 diaryOf() 查不到就回一句占位文案，于是七行长得一模一样。
     现在：日期自己格式化，没数据的日期直接不列。 */
  function dayKey(d) {
    var y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
    return y + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  }
  var WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  /* 用户自己在日记页写的那条（pet.diary[key].text），有就优先用它 */
  function myText(key) {
    var p = pet() || {};
    var r = (p.diary || {})[key];
    return (r && typeof r === 'object' && r.text) ? String(r.text) : '';
  }
  function diaryHTML() {
    var d = today(), s = dayStat(d);
    var h = '<div class="panel p2-diary" id="p2-diary">' +
      '<div class="panel-head"><h2>小岸的日记</h2><span class="hint">她每天替你记一笔</span></div>' +
      '<p class="p2-say">「' + esc(diaryOf(d)) + '」</p>' +
      '<div class="p2-kv"><span>' + s.min + ' 分钟</span><span>' + s.q + ' 道题</span>' +
      '<span>' + s.tasks + ' 个任务</span></div>' +
      '<p class="p2-note">今天的小结：' + esc(summaryLine()) + '</p>' +
      '<a class="p2-btn" href="#/pet/diary">去写今天的日记</a></div>';

    /* 往前翻七天：只列真有记录的那几天 */
    var rows = [], ds = new Date();
    for (var i = 1; i <= 7; i++) {
      var t = new Date(ds.getTime() - i * 86400000);
      var key = dayKey(t);
      var st2 = dayStat(key);
      var own = myText(key);
      var has = own || (P2.diary[key] && typeof P2.diary[key] === 'string') ||
        st2.min > 0 || st2.q > 0 || st2.tasks > 0;
      if (!has) continue;
      var txt = own;
      if (!txt) {
        txt = P2.diary[key] ? String(P2.diary[key]) : '';
        if (!txt) {
          /* 没自动生成过就当场生成，但绝不写回存储 —— 只有真有数据的日子才出现在这儿 */
          txt = makeDiary(key);
        }
      }
      rows.push('<li><b>' + key.slice(5) + '</b><em>' + (own ? '你写的 · ' : '') + WK[t.getDay()] + ' · ' +
        st2.min + ' 分钟 · ' + st2.q + ' 题</em><span>' + esc(txt) + '</span></li>');
    }
    if (rows.length) {
      h += '<div class="panel"><div class="panel-head"><h2>前几天</h2><span class="hint">' +
        rows.length + ' 天有记录</span></div><ul class="p2-dlist">' + rows.join('') + '</ul></div>';
    } else {
      h += '<div class="panel"><div class="panel-head"><h2>前几天</h2><span class="hint">暂无</span></div>' +
        '<p class="p2-note">这几天还没记下什么。今天开个头，明天这里就有东西了。</p></div>';
    }
    return h;
  }
  function memoCheck() {
    (D.memo || []).forEach(function (m) {
      if (!P2.mem[m.id] && condMet(m.cond)) P2.mem[m.id] = today();
    });
  }
  function memoHTML() {
    memoCheck(); save();
    var got = [], rest = [];
    (D.memo || []).forEach(function (m) { (P2.mem[m.id] ? got : rest).push(m); });
    var h = '<div class="panel"><div class="panel-head"><h2>回忆册</h2><span class="hint">' +
      got.length + ' / ' + (D.memo || []).length + '</span></div><div class="p2-memo">';
    got.forEach(function (m) {
      h += '<div class="p2-mcard on"><b>' + esc(m.name) + '</b><em>' + esc(P2.mem[m.id]) + '</em><p>' + esc(m.text) + '</p></div>';
    });
    rest.forEach(function (m) {
      h += '<div class="p2-mcard"><b>' + esc(m.name) + '</b><em>未解锁</em><p>还差一点。</p></div>';
    });
    return h + '</div></div>';
  }

  /* ================= 打卡小结 ================= */
  function summaryLine() {
    var s = dayStat(today()), rt = todayRate();
    var min = s.min, pct = rt.pct;
    if (min === 0) return '今天还没开始。现在开一个二十五分钟的也行。';
    if (min >= 120 && pct >= 80) return '今天又长又准。这种日子不多，记住它的手感。';
    if (min >= 120) return '时间够了，正确率 ' + pct + '%。明天少做点，把错的吃透。';
    if (pct >= 80 && pct > 0) return '做得不多，但基本都对。明天加一点量。';
    if (pct > 0 && pct < 50) return '正确率 ' + pct + '%。别急着刷，先把错的那几个看清。';
    return min + ' 分钟，稳住了。明天同一时间再来。';
  }

  /* ================= 衣橱页 ================= */
  function closetHTML() {
    var lv = level(), p = pet() || {}, coin = Number(p.coin) || 0;
    var h = '<div class="panel"><div class="panel-head"><h2>场景</h2><span class="hint">Lv.' + lv + ' · ' + coin + ' 金币</span></div>' +
      '<div class="p2-bgs">';
    D.bgs.forEach(function (b) {
      var ok = bgUnlocked(b), on = bgNow().id === b.id;
      h += '<button type="button" class="p2-bg' + (on ? ' on' : '') + (ok ? '' : ' lock') + '" data-p2="bg" data-id="' + b.id + '">' +
        '<img src="' + b.src + '" alt=""><b>' + esc(b.name) + '</b>' +
        '<em>' + (ok ? (on ? '正在用' : '换这个') : 'Lv.' + b.lv + ' 解锁 / ' + ownCost(b) + ' 金币') + '</em></button>';
    });
    h += '</div><button type="button" class="p2-btn ghost" data-p2="bg" data-id="">按时间自动换</button></div>';

    h += '<div class="panel"><div class="panel-head"><h2>服装</h2><span class="hint">' +
      (wearNow() ? wearNow().name : '跟着形态走') + '</span></div><div class="p2-wears">';
    D.wears.forEach(function (w) {
      var ok = wearUnlocked(w), on = wearNow() && wearNow().id === w.id;
      h += '<button type="button" class="p2-wear' + (on ? ' on' : '') + (ok ? '' : ' lock') + '" data-p2="wear" data-id="' + w.id + '">' +
        '<img src="' + w.src + '" alt=""><b>' + esc(w.name) + '</b>' +
        '<em>' + (ok ? (on ? '穿着' : '换上') : 'Lv.' + w.lv + ' 解锁 / ' + ownCost(w) + ' 金币') + '</em></button>';
    });
    h += '</div><button type="button" class="p2-btn ghost" data-p2="wear" data-id="form">穿回本来的样子</button>' +
      '<p class="p2-note">服装是外形，等级和形态不影响数值。</p></div>';

    h += '<div class="panel"><div class="panel-head"><h2>配饰</h2><span class="hint">最多戴 2 件</span></div><div class="p2-accs">';
    D.accs.forEach(function (a) {
      var ok = accOwned(a), on = P2.acc.indexOf(a.id) >= 0;
      h += '<button type="button" class="p2-accb' + (on ? ' on' : '') + (ok ? '' : ' lock') + '" data-p2="acc" data-id="' + a.id + '">' +
        '<img src="' + a.src + '" alt=""><b>' + esc(a.name) + '</b><em>' + (ok ? (on ? '戴着' : '戴上') : esc(a.hint)) + '</em></button>';
    });
    h += '</div><p class="p2-note">配饰靠成就解锁，不花金币。</p></div>';

    h += '<div class="panel"><div class="panel-head"><h2>房间摆件</h2><span class="hint">' + P2.gift.length + ' / ' + D.gifts.length + '</span></div><div class="p2-gifts">';
    D.gifts.forEach(function (g) {
      var on = P2.gift.indexOf(g.id) >= 0;
      h += '<button type="button" class="p2-giftb' + (on ? ' on' : '') + '" data-p2="gift" data-id="' + g.id + '">' +
        '<b>' + esc(g.name) + '</b><em>' + (on ? '已摆上' : g.cost + ' 金币') + '</em>' +
        '<span>' + esc(g.note) + '</span></button>';
    });
    h += '</div></div>';

    h += '<div class="panel"><div class="panel-head"><h2>她记得的事</h2><span class="hint">只存本地</span></div>' +
      '<div class="p2-memobox"><input class="p2-in" id="p2-memo-in" placeholder="写一句她会记住的话，比如 我叫大栓 / 我数学最差" maxlength="40">' +
      '<button type="button" class="p2-btn" data-p2="memo-add">记住</button></div><ul class="p2-memolist" id="p2-memolist">';
    P2.memo.forEach(function (m, i) {
      h += '<li><span>' + esc(m.v) + '</span><button type="button" class="p2-x" data-p2="memo-del" data-i="' + i + '">删</button></li>';
    });
    h += '</ul></div>';
    return h;
  }

  /* ================= 对外：房间片段 ================= */
  function stageHTML() { return ''; }

  /* ================= 事件绑定 ================= */
  function bind(root) {
    if (!root || root.__p2bind) return;
    root.__p2bind = 1;
    root.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-p2]') : null;
      if (!el || !root.contains(el)) return;
      var k = el.getAttribute('data-p2');
      var id = el.getAttribute('data-id') || '';
      var i = parseInt(el.getAttribute('data-i') || '-1', 10);
      var p = pet();

      if (k === 'ev-next') {
        var idx = Number(P2.ev['#' + P2.evNow]) || 0;
        var arr = D.events[P2.evNow] || [];
        idx++;
        if (idx + 1 > arr.length) { delete P2.ev['#' + P2.evNow]; P2.evNow = ''; }
        else P2.ev['#' + P2.evNow] = idx;
        save(); rerender(); return;
      }
      if (k === 'chat') {
        var c = chatCur();
        if (c && c.a[i]) {
          if (!Array.isArray(P2.chatTrail)) P2.chatTrail = [];
          P2.chatTrail.push({ q: c.q, a: c.a[i].t, r: c.a[i].r });
          if (P2.chatTrail.length > 3) P2.chatTrail.shift();
          P2.chatNote = c.a[i].r;
          P2.chat = (P2.chat | 0) + 1;
          addFav(1);
          save(); paintChat();
        }
        return;
      }
      if (k === 'chat-next') {
        P2.chat = (P2.chat | 0) + 1; P2.chatNote = ''; save(); paintChat(); return;
      }
      if (k === 'q3') {
        var st = q3Today(), pool = quizPool(), q = null;
        for (var j = 0; j < pool.length; j++) if (pool[j].id === st.ids[st.done]) { q = pool[j]; break; }
        if (!q) return;
        if (st.reveal !== undefined && st.reveal !== null && st.reveal >= 0) return; /* 已经答过，等下一题 */
        var ok = (i === q.ans);
        st.reveal = i;
        if (ok) { st.ok++; addFav(2); addExp(6); }
        else { addFav(1); }
        save(); petSave();
        paintQuiz();
        return;
      }
      if (k === 'q3-next') {
        var st2 = q3Today();
        st2.done = (st2.done | 0) + 1;
        st2.reveal = -1;
        save();
        paintQuiz();
        /* 全做完时顺手刷新一下顶部经验条，但保持滚动位置 */
        if (st2.done >= 3) rerender();
        return;
      }
      if (k === 'q3-redo') {
        P2.q3 = { day: '', ids: [], got: 0, ok: 0, done: 0, reveal: -1 };
        save(); paintQuiz(); return;
      }
      if (k === 'bg') {
        if (id === '') { P2.bg = ''; save(); rerender(); return; }
        var b = bgById(id);
        if (!b) return;
        if (!bgUnlocked(b)) {
          var c1 = ownCost(b);
          if ((Number((p || {}).coin) || 0) < c1) { say('金币不够，' + c1 + ' 才能解锁这张。'); return; }
          p.coin -= c1; P2.buy.push(id); petSave();
          say('买下了。' + b.note);
        }
        P2.bg = id; save(); rerender(); return;
      }
      if (k === 'wear') {
        if (id === '' || id === 'form') { P2.wear = 'form'; save(); rerender(); return; }
        var w = wearById(id);
        if (!w) return;
        if (!wearUnlocked(w)) {
          var c2 = ownCost(w);
          if ((Number((p || {}).coin) || 0) < c2) { say('金币不够，' + c2 + ' 才能解锁这套。'); return; }
          p.coin -= c2; P2.buy.push(id); petSave();
          say('买下了。' + w.note);
        }
        P2.wear = id; addFav(1); save(); rerender(); return;
      }
      if (k === 'acc') {
        var a = accById(id);
        if (!a) return;
        if (!accOwned(a)) { say('还差一点：' + a.hint + '。'); return; }
        var at = P2.acc.indexOf(id);
        if (at >= 0) P2.acc.splice(at, 1);
        else {
          if (P2.acc.length >= 2) P2.acc.shift();
          P2.acc.push(id);
        }
        save(); rerender(); return;
      }
      if (k === 'gift') {
        var g = giftById(id);
        if (!g) return;
        var gt = P2.gift.indexOf(id);
        if (gt >= 0) { P2.gift.splice(gt, 1); save(); rerender(); return; }
        if ((Number((p || {}).coin) || 0) < g.cost) { say('金币不够，' + g.cost + '。'); return; }
        p.coin -= g.cost; petSave(); P2.gift.push(id); save(); rerender(); return;
      }
      if (k === 'memo-add') {
        var inp = root.querySelector('#p2-memo-in');
        var v = inp ? String(inp.value || '').trim().slice(0, 40) : '';
        if (!v) { say('写点什么再按。'); return; }
        P2.memo.push({ k: /^我叫|^我是/.test(v) ? 'name' : 'note', v: v });
        if (P2.memo.length > 20) P2.memo.shift();
        save(); rerender(); return;
      }
      if (k === 'memo-del') {
        if (i >= 0 && P2.memo[i]) { P2.memo.splice(i, 1); save(); rerender(); }
        return;
      }
    });
  }
  function say(t) { try { window.ZSB_PET.bubble(t); } catch (e) {} }
  /* v3.13.0：整页重绘一律带 keepScroll。
     以前这里是不带参数的 ZSB.render()，它就是「点了就跳回最上面」的唯一来源。 */
  function rerender() {
    try {
      if (Z().render) Z().render(true);
      else Z().render();
    } catch (e) {}
    try { if (window.ZSB_PET && window.ZSB_PET.refresh) window.ZSB_PET.refresh(); } catch (e) {}
  }

  /* ================= 每日一次 ================= */
  function dailyTick() {
    var d = today();
    if (P2.lastOpen === d) { pomoSync(); memoCheck(); checkEvents(); save(); return; }
    P2.lastOpen = d;
    P2.base = baseSnap();   /* 换天就把正确率基线归零 */
    pomoSync();
    /* 生成昨天的小结快照，留给回忆和复盘用 */
    var y = new Date(Date.now() - 86400000);
    P2.sum[today(y)] = dayStat(today(y));
    var keys = Object.keys(P2.sum).sort();
    while (keys.length > 60) { delete P2.sum[keys.shift()]; }
    diaryOf(d);             /* 今天这篇先落笔，后面的数字随打卡更新 */
    memoCheck();
    checkEvents();
    save();
  }

  /* 日记会随当天进度变化，所以每次打卡后刷新一次今天那篇 */
  function refreshDiary() {
    P2.diary[today()] = makeDiary(today());
    save();
  }

  /* ================= 导出 ================= */
  window.ZSB_PET2 = {
    get: function () { return P2; },
    save: save,
    bind: bind,
    dailyTick: dailyTick,
    refreshDiary: refreshDiary,

    bgSrc: bgSrc,
    bgName: function () { return (bgNow() || {}).name || '学习房间'; },
    wearSrc: wearSrc,
    accHTML: accHTML,
    giftHTML: giftHTML,
    closetHTML: closetHTML,
    diaryHTML: diaryHTML,
    memoHTML: memoHTML,
    chatHTML: chatHTML,
    quizCardHTML: quizCardHTML,
    evHTML: evHTML,
    summaryLine: summaryLine,
    squeak: squeak,          /* v3.13.0：点她一下的吱吱声 */
    rerender: rerender,

    fav: fav,
    favIdx: favIdx,
    callMe: callMe,
    myName: myName,
    addFav: addFav,

    isNight: isNight,
    nightLine: nightLine,
    level: level,
    quizTotal: quizTotal,
    pomoTotal: pomoTotal,
    masteryMax: masteryMax,
    actLine: function (name) {
      var a = D.acts && D.acts[name];
      if (!a) return '';
      var i = favIdx(), pool = i >= 4 ? a.high : (i >= 2 ? a.mid : a.low);
      return pick(pool);
    },
    diaryOf: diaryOf
  };

  /* 本文件排在 pet.js 之后：pet.js 首帧渲染时这里还不存在，
     所以加载完补一次——先跑每日（写日记 / 判成就 / 认事件），再重画当前页。 */
  try { dailyTick(); } catch (e) {}
  try { if (Z().render) Z().render(); } catch (e) {}

  /* 一起专注：番茄结束的那一刻她接一句。
     计时器在 app.js 里跑，这里不去改它，只盯着 S.pomo.count 有没有涨。 */
  var pomoSeen = -1;
  try {
    setInterval(function () {
      var sp = (Z().S || {}).pomo || {};
      var c = Number(sp.count) || 0;
      if (pomoSeen < 0) { pomoSeen = c; return; }
      if (c > pomoSeen) {
        pomoSeen = c;
        pomoSync(); save();
        addFav(1);
        say(P2.pomo.total >= 10 ? '一个番茄完了。耳机可以戴上了，听点什么吧。'
                               : '一个番茄完了。起来走两步，别坐着。');
      } else if (c < pomoSeen) {
        pomoSeen = c;
      }
    }, 15000);
  } catch (e) {}

  /* 白噪音一离开小岸页就停：不然切到计算机页还在响，又找不到关的地方 */
  try {
    window.addEventListener('hashchange', function () {
      var h = location.hash || '';
      if (P2.noise && h.indexOf('#/pet') !== 0) noiseStop();
    });
  } catch (e) {}
})();