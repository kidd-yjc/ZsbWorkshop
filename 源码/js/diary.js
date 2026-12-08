/* 升本工坊 v3.2.0 · 每日复盘（日记的备考版）
   ------------------------------------------------------------------
   和 kidd 的日记区别：
   1) 不问「心情 + 天气」，问「学了什么 / 卡在哪 / 明天第一件事」——这三句能直接指导第二天。
   2) 月历按当天学习时长上色，不是按心情，看的是投入不是情绪。
   3) 每周日自动把七天摘成一段，存下来能回看；考前会串成一条长线。
   数据挂在 zsb-pet 的 diary 字段，跟小屋一起导出、一起备份，不另开存储键。 */
(function () {
  var Z = window.ZSB;
  if (!Z) return;

  /* v3.13.0：日记按参考图重做，心情改成四档（阴郁 / 平静 / 开心 / 狂喜）。
     老存档里还留着 1~5 的旧档，badge 用 OLDMOOD 兜底显示，不丢数据。 */
  var MOODS = [
    { id: 1, emoji: '😔', label: '阴郁', color: '#7a86a8' },
    { id: 2, emoji: '😐', label: '平静', color: '#9c9a90' },
    { id: 3, emoji: '🙂', label: '开心', color: '#7fa87a' },
    { id: 4, emoji: '🤩', label: '狂喜', color: '#c9873f' }
  ];
  var OLDMOOD = { 1: '很糟', 2: '有点累', 3: '还行', 4: '顺利', 5: '很爽' };

  /* 天气四种，跟参考图一致 */
  var WX = [
    { id: 'sun', name: '晴天', emoji: '☀️' },
    { id: 'cloud', name: '阴天', emoji: '☁️' },
    { id: 'rain', name: '雨天', emoji: '🌧️' },
    { id: 'snow', name: '雪天', emoji: '❄️' }
  ];

  /* 分类胶囊：前七个固定，用户可以自己加 */
  var TAGS = ['日常', '生活', '旅行', '工作', '学习', '心情', '随笔'];
  var MAXIMG = 2;   /* 图片存 dataURL，压到 640px；两条差不多 60KB，不会再撑爆 localStorage */

  /* 复盘时点选的学习项，和六任务不完全对应，允许更细 */
  var LEARN = ['数学', '计算机', '英语', '背单词', '阅读', '刷卷', '错题', '笔记'];

  /* 危机词：命中就不当普通复盘处理，先把人接住 */
  var CRISIS = ['不想活', '活着没意思', '自杀', '跳楼', '想死', '结束生命', '撑不下去', '活不下去'];

  var draft = { learn: [], stuck: '', next: '', mood: 0, text: '', tags: [], wx: '', imgs: [] };
  var editDate = '';
  var writing = '';        /* 正在全屏写的那一天，空表示没在写 */
  var myTags = null;       /* 用户自己加的分类，存在 pet 里 */
  var calCursor = null;
  var weekOpen = '';

  function pet() { return window.ZSB_PET ? window.ZSB_PET.get() : null; }
  function save() { return window.ZSB_PET ? window.ZSB_PET.save() : false; }
  function bag() {
    var p = pet();
    if (!p) return {};
    if (!p.diary || typeof p.diary !== 'object' || Array.isArray(p.diary)) p.diary = {};
    return p.diary;
  }
  function today() { return Z.todayStr ? Z.todayStr() : new Date().toISOString().slice(0, 10); }
  function esc(s) { return Z.esc ? Z.esc(s) : String(s == null ? '' : s); }

  /* ---------- 日期小工具 ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parse(s) {
    var a = String(s || '').split('-');
    return new Date(Number(a[0]), Number(a[1]) - 1, Number(a[2]));
  }
  function addDays(s, n) {
    var d = parse(s); d.setDate(d.getDate() + n); return ymd(d);
  }
  /* 周一为一周起点，返回该周周一的日期 */
  function mondayOf(s) {
    var d = parse(s);
    var w = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - w);
    return ymd(d);
  }

  /* ---------- 读写 ---------- */
  function recOf(date) {
    var b = bag();
    return b[date] || null;
  }
  function put(date, obj) {
    var b = bag();
    b[date] = obj;
    return save();
  }

  function minOf(date) {
    var p = pet();
    var d = p && p.days && p.days[date];
    return d ? (Number(d.min) || 0) : 0;
  }

  /* ---------- 表单入口 ---------- */
  function allTags() {
    var p = pet();
    if (!myTags) myTags = (p && Array.isArray(p.dgTags)) ? p.dgTags.slice() : [];
    return TAGS.concat(myTags.filter(function (x) { return TAGS.indexOf(x) < 0; }));
  }
  function launchHtml(date) {
    var r = recOf(date);
    var isToday = date === today();
    var h = '<section class="panel dg-launch">';
    h += '<div class="panel-head"><h2>日记</h2><span class="hint">' +
      (isToday ? '今天' : '补写 ' + date) + '</span></div>';
    if (r && r.text) {
      var tx = String(r.text);
      h += '<div class="dg-lpre">' + esc(tx.length > 110 ? tx.slice(0, 110) + '…' : tx) + '</div>';
      h += '<div class="dg-lmeta">' + (r.mood ? esc(moodLabel(r.mood)) + ' · ' : '') +
        (r.wx ? esc(wxLabel(r.wx)) + ' · ' : '') + tx.length + ' 字</div>';
    } else {
      h += '<p class="dg-lhint">今天发生了什么？写下来才算过完。不想写字，选个心情也算记了一笔。</p>';
    }
    h += '<button type="button" class="btn dg-lbtn" data-dg="open">' +
      (r && r.text ? '接着写这一天' : '写日记') + '</button>';
    h += '</section>';
    return h;
  }

  function moodLabel(id) {
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i].id === Number(id)) return MOODS[i].label;
    return OLDMOOD[Number(id)] || '';
  }
  function wxLabel(id) {
    for (var i = 0; i < WX.length; i++) if (WX[i].id === id) return WX[i].name;
    return '';
  }

  /* ---------- 全屏写作页（按参考图：日期头 / 大输入框 / 字数 / 图片 / 分类 / 心情 / 天气） ---------- */
  function composerHtml() {
    var date = writing || today();
    var d = parse(date);
    var wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    var text = draft.text || '';
    var tags = draft.tags || [];
    var imgs = draft.imgs || [];
    var h = '<div class="dg-write" id="dg-write">';
    h += '<div class="dgw-head">' +
      '<button type="button" class="dgw-ic" data-dg="close" aria-label="返回">‹</button>' +
      '<b>' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 <em>' + wd + '</em></b>' +
      '<button type="button" class="dgw-ic dgw-ok" data-dg="save" aria-label="保存">✓</button>' +
      '</div>';

    h += '<div class="dgw-body" id="dgw-body">';
    h += '<textarea class="dgw-ta" id="dg-text" autocomplete="off" rows="6" placeholder="今天发生了什么有趣的事？记录下这一刻吧...">' +
      esc(text) + '</textarea>';
    h += '<div class="dgw-count"><span id="dg-count">共 ' + text.length + ' 字</span></div>';

    h += '<div class="dgw-sec"><div class="dgw-h">图片</div><div class="dgw-imgs" id="dg-imgs">';
    imgs.forEach(function (src, i) {
      h += '<span class="dgw-img"><img src="' + src + '" alt=""><button type="button" data-dg="img-del" data-k="' + i + '">×</button></span>';
    });
    if (imgs.length < MAXIMG) {
      h += '<button type="button" class="dgw-add" data-dg="img-add">＋</button>';
    }
    h += '</div></div>';

    h += '<div class="dgw-sec"><div class="dgw-h">分类</div><div class="dgw-chips" id="dg-tags">';
    allTags().forEach(function (t) {
      h += '<button type="button" class="dgw-chip' + (tags.indexOf(t) >= 0 ? ' on' : '') +
        '" data-dg="tag" data-k="' + esc(t) + '">' + esc(t) + '</button>';
    });
    h += '<button type="button" class="dgw-chip add" data-dg="cat-add">＋ 新增分类</button>';
    h += '</div></div>';

    h += '<div class="dgw-sec"><div class="dgw-h">心情</div><div class="dgw-chips" id="dg-mood">';
    MOODS.forEach(function (m) {
      h += '<button type="button" class="dgw-chip mood' + (Number(draft.mood) === m.id ? ' on' : '') +
        '" data-dg="mood" data-k="' + m.id + '"><i>' + m.emoji + '</i>' + m.label + '</button>';
    });
    h += '</div></div>';

    h += '<div class="dgw-sec"><div class="dgw-h">天气</div><div class="dgw-chips" id="dg-wx">';
    WX.forEach(function (w) {
      h += '<button type="button" class="dgw-chip' + (draft.wx === w.id ? ' on' : '') +
        '" data-dg="wx" data-k="' + w.id + '"><i>' + w.emoji + '</i>' + w.name + '</button>';
    });
    h += '</div></div>';

    h += '<div class="dgw-sec dg-slim"><div class="dgw-h">备考复盘（可选）</div>';
    h += '<div class="dgw-chips" id="dg-learn">';
    LEARN.forEach(function (k) {
      h += '<button type="button" class="dgw-chip' + ((draft.learn || []).indexOf(k) >= 0 ? ' on' : '') +
        '" data-dg="learn" data-k="' + esc(k) + '">' + esc(k) + '</button>';
    });
    h += '</div>';
    h += '<input class="input dgw-in" type="text" autocomplete="off" id="dg-stuck" maxlength="80" placeholder="卡在哪了，一句话就够" value="' + esc(draft.stuck || '') + '">';
    h += '<input class="input dgw-in" type="text" autocomplete="off" id="dg-next" maxlength="80" placeholder="明天第一件事，越具体越好" value="' + esc(draft.next || '') + '">';
    h += '</div>';

    h += '</div>';

    h += '<div class="dgw-foot">' +
      '<span>开启后自动记录位置天气</span>' +
      '<button type="button" class="dgw-sw' + (draft.autoWx ? ' on' : '') + '" data-dg="auto">' +
      (draft.autoWx ? '开' : '关') + '</button></div>';

    h += '<input type="file" id="dg-file" accept="image/*" hidden>';
    h += '</div>';
    return h;
  }

  /* ---------- 月历 ---------- */
  function calHtml() {
    var t = today();
    if (!calCursor) { var n = parse(t); calCursor = { y: n.getFullYear(), m: n.getMonth() }; }
    var y = calCursor.y, m = calCursor.m;
    var first = new Date(y, m, 1);
    var start = (first.getDay() + 6) % 7;   /* 周一开头 */
    var days = new Date(y, m + 1, 0).getDate();
    var b = bag();

    /* 本月最大时长，用来算着色梯度 */
    var maxMin = 1;
    for (var i = 1; i <= days; i++) {
      var mm = minOf(y + '-' + pad2(m + 1) + '-' + pad2(i));
      if (mm > maxMin) maxMin = mm;
    }

    var h = '<section class="panel dg-cal-panel">';
    h += '<div class="dg-cal-head">' +
         '<button type="button" class="icon-btn" data-dg="prev">‹</button>' +
         '<b>' + y + ' 年 ' + (m + 1) + ' 月</b>' +
         '<button type="button" class="icon-btn" data-dg="next">›</button></div>';
    h += '<div class="dg-cal">';
    ['一', '二', '三', '四', '五', '六', '日'].forEach(function (d) {
      h += '<div class="dow">' + d + '</div>';
    });
    for (var s = 0; s < start; s++) h += '<div class="cell pad"></div>';
    for (var dd = 1; dd <= days; dd++) {
      var ds = y + '-' + pad2(m + 1) + '-' + pad2(dd);
      var mn = minOf(ds);
      var has = !!b[ds];
      var lvl = mn <= 0 ? 0 : Math.min(4, Math.ceil(mn / (maxMin / 4)) || 1);
      var cls = 'cell lv' + lvl + (ds === t ? ' today' : '') + (ds === editDate ? ' sel' : '') +
                (ds > t ? ' future' : '') + (has ? ' has' : '');
      h += '<div class="' + cls + '"' + (ds > t ? '' : ' data-dg="day" data-k="' + ds + '"') + '>' +
           '<span>' + dd + '</span>' + (has ? '<i class="dot"></i>' : '') + '</div>';
    }
    h += '</div>';
    h += '<p class="dg-cal-tip">格子越深 = 那天学得越久；有小点 = 写了复盘。</p>';
    h += '</section>';
    return h;
  }

  /* ---------- 当天回看 ---------- */
  function detailHtml(date) {
    var r = recOf(date);
    var h = '<section class="panel dg-detail">';
    h += '<div class="panel-head"><h2>' + esc(date) + '</h2><span class="hint">学了 ' + minOf(date) + ' 分钟</span></div>';
    if (!r) {
      h += '<p class="dg-empty">这天没有记录。' + (date === today() ? '上面就能写。' : '想补的话点下面的按钮。') + '</p>';
      if (date !== today()) h += '<button type="button" class="btn ghost" data-dg="pick" data-k="' + esc(date) + '">补写这一天</button>';
    } else {
      var mo = null;
      MOODS.forEach(function (x) { if (x.id === r.mood) mo = x; });
      var moTxt = mo ? (mo.emoji + ' ' + mo.label) : (OLDMOOD[r.mood] || '没记');
      if (r.text) {
        h += '<div class="dg-readtext">' + esc(String(r.text)) + '</div>';
      }
      if ((r.tags && r.tags.length) || r.wx) {
        h += '<div class="dg-readtags">';
        if (r.wx) h += '<span>' + esc(wxLabel(r.wx)) + '</span>';
        (r.tags || []).forEach(function (t) { h += '<span>#' + esc(t) + '</span>'; });
        h += '</div>';
      }
      h += '<div class="dg-read">';
      h += '<div class="dg-line"><b>学了</b><span>' + (r.learn && r.learn.length ? esc(r.learn.join(' · ')) : '没记') + '</span></div>';
      h += '<div class="dg-line"><b>心情</b><span>' + esc(moTxt) + '</span></div>';
      h += '<div class="dg-line"><b>卡在</b><span>' + (r.stuck ? esc(r.stuck) : '没写') + '</span></div>';
      h += '<div class="dg-line"><b>明天</b><span>' + (r.next ? esc(r.next) : '没写') + '</span></div>';
      if (r.imgs && r.imgs.length) {
        h += '<div class="dgw-imgs">';
        r.imgs.forEach(function (src) { h += '<span class="dgw-img"><img src="' + src + '" alt=""></span>'; });
        h += '</div>';
      }
      if (r.reply) h += '<p class="dg-reply">' + esc(r.reply) + '</p>';
      h += '</div>';
      h += '<button type="button" class="btn ghost" data-dg="pick" data-k="' + esc(date) + '">改这一天的</button>';
    }
    h += '</section>';
    return h;
  }

  /* ---------- 周报 ---------- */
  function weekStats(mon) {
    var b = bag();
    var days = [], wrote = 0, minSum = 0, best = '', bestMin = -1;
    var stuckWord = {};
    for (var i = 0; i < 7; i++) {
      var ds = addDays(mon, i);
      if (ds > today()) break;
      var mn = minOf(ds);
      var r = b[ds];
      days.push({ date: ds, min: mn, wrote: !!r, mood: r ? r.mood : 0 });
      if (r) {
        wrote++;
        if (r.stuck) {
          String(r.stuck).split(/[\s，。、,.;；]+/).forEach(function (w) {
            if (w && w.length >= 2 && w.length <= 8) stuckWord[w] = (stuckWord[w] || 0) + 1;
          });
        }
      }
      minSum += mn;
      if (mn > bestMin) { bestMin = mn; best = ds; }
    }
    var top = Object.keys(stuckWord).sort(function (a, c) { return stuckWord[c] - stuckWord[a]; })[0] || '';
    return { days: days, wrote: wrote, minSum: minSum, best: best, bestMin: Math.max(0, bestMin), top: top };
  }

  function weekHtml() {
    var t = today();
    var mon = mondayOf(t);
    var w = weekStats(mon);
    var h = '<section class="panel dg-week">';
    h += '<div class="panel-head"><h2>这周</h2><span class="hint">' + mon + ' 起</span></div>';
    h += '<div class="dg-week-bar">';
    w.days.forEach(function (d) {
      var hh = Math.max(3, Math.min(46, Math.round(d.min / 2)));
      h += '<div class="dg-wcol' + (d.date === t ? ' today' : '') + '">' +
           '<i style="height:' + hh + 'px"></i><em>' + d.date.slice(8) + '</em></div>';
    });
    h += '</div>';
    h += '<p class="dg-week-line">' +
         '写了 <b>' + w.wrote + '</b> 天 · 共学 <b>' + w.minSum + '</b> 分钟' +
         (w.bestMin > 0 ? ' · 最久的一天是 <b>' + w.best.slice(5) + '</b>（' + w.bestMin + ' 分钟）' : '') +
         (w.top ? ' · 最常卡在「<b>' + esc(w.top) + '</b>」' : '') +
         '</p>';
    h += '</section>';
    return h;
  }

  /* 周日（或本周已过完）生成一句周报，存进 P.week，能回看 */
  function rollWeek() {
    var p = pet(); if (!p) return null;
    var t = today();
    var d = parse(t);
    var mon = mondayOf(t);
    var isSunday = d.getDay() === 0;
    if (!isSunday) return null;
    if (!p.week || typeof p.week !== 'object') p.week = {};
    if (p.week[mon]) return p.week[mon];
    var w = weekStats(mon);
    var parts = [];
    parts.push('这周你写了 ' + w.wrote + ' 天，共 ' + w.minSum + ' 分钟。');
    if (w.bestMin > 0) parts.push('最久的一天是 ' + w.best.slice(5) + '，' + w.bestMin + ' 分钟。');
    if (w.top) parts.push('卡住最多的是「' + w.top + '」，下周从这里开始。');
    if (w.wrote === 0) parts.push('一天都没写。不是要你自责，下周挑一天试试。');
    var text = parts.join('');
    p.week[mon] = { text: text, ts: Date.now() };
    save();
    return p.week[mon];
  }

  function weekHistoryHtml() {
    var p = pet();
    var wk = (p && p.week) || {};
    var keys = Object.keys(wk).sort().reverse().slice(0, 8);
    if (!keys.length) return '';
    var h = '<section class="panel dg-weeklog"><div class="panel-head"><h2>往期周报</h2><span class="hint">每周日自动生成</span></div>';
    keys.forEach(function (k) {
      h += '<div class="dg-wlog"><b>' + esc(k) + '</b><p>' + esc(wk[k].text) + '</p></div>';
    });
    h += '</section>';
    return h;
  }

  /* ---------- 危机兜底 ---------- */
  function hitCrisis(text) {
    var s = String(text || '');
    for (var i = 0; i < CRISIS.length; i++) if (s.indexOf(CRISIS[i]) >= 0) return true;
    return false;
  }

  function crisisCard() {
    var h = '<div class="dg-crisis" id="dg-crisis">';
    h += '<div class="dg-crisis-card">';
    h += '<h3>先停一下</h3>';
    h += '<p>你写下的这句话，比任何一张卷子都重要。今天可以什么都不做。</p>';
    h += '<p>如果现在很难受，找个人说说话——不用是认识的人：</p>';
    h += '<ul><li>四川省心理援助热线 <b>96111</b></li><li>全国 24 小时心理援助 <b>12356</b></li><li>紧急情况 <b>120</b></li></ul>';
    h += '<p class="dg-crisis-foot">这条不会记进你的复盘，也不会影响连续天数。</p>';
    h += '<button type="button" class="btn" data-dg="crisisClose">我知道了</button>';
    h += '</div></div>';
    return h;
  }

  /* ---------- 主视图 ---------- */
  function view() {
    var t = today();
    if (!editDate) editDate = t;
    if (!draft.touched) syncDraft(editDate);
    rollWeek();

    var h = '';
    h += launchHtml(editDate);
    h += calHtml();
    h += detailHtml(editDate);
    h += weekHtml();
    h += weekHistoryHtml();
    /* v3.6.0：回忆时间线挂在这里，数据从 days/streak/diary 现算 */
    if (window.ZSB_MEMO) h += window.ZSB_MEMO.html();
    h += '<p class="dg-foot">日记只存在这台设备。字数不重要，写下来才算想过一遍。</p>';
    h += '<div id="dg-crisis-slot"></div>';
    if (window.ZSB_AINIGHT && window.ZSB_AINIGHT.mountHtml) h += window.ZSB_AINIGHT.mountHtml();
    /* v3.13.0：全屏写作页盖在最上面 */
    if (writing) h += composerHtml();
    return h;
  }

  function syncDraft(date) {
    var r = recOf(date);
    draft = {
      learn: r && r.learn ? r.learn.slice() : [],
      stuck: r && r.stuck ? r.stuck : '',
      next: r && r.next ? r.next : '',
      mood: r && r.mood ? r.mood : 0,
      text: r && r.text ? String(r.text) : '',
      tags: r && Array.isArray(r.tags) ? r.tags.slice() : [],
      wx: (r && r.wx) || '',
      imgs: r && Array.isArray(r.imgs) ? r.imgs.slice() : [],
      autoWx: !!(r && r.autoWx),
      touched: false
    };
  }

  /* ---------- 交互 ---------- */
  function onAct(act, el) {
    var k = el.getAttribute('data-k');
    if (act === 'learn') {
      var i = draft.learn.indexOf(k);
      if (i >= 0) draft.learn.splice(i, 1); else draft.learn.push(k);
      draft.touched = true;
      el.classList.toggle('on');
      return true;
    }
    if (act === 'mood') {
      draft.mood = Number(k) || 0;
      draft.touched = true;
      var box = el.parentNode;
      if (box) {
        var sib = box.querySelectorAll('.dg-chip');
        for (var j = 0; j < sib.length; j++) sib[j].classList.remove('on');
      }
      el.classList.add('on');
      return true;
    }
    if (act === 'save') { doSave(); return true; }
    /* ---- v3.13.0 全屏写作页 ---- */
    if (act === 'open') {
      writing = editDate || today();
      draft.touched = false;
      syncDraft(writing);
      Z.softRender ? Z.softRender() : Z.render();
      setTimeout(function () {
        var ta = document.getElementById('dg-text');
        if (ta) { try { ta.focus(); } catch (e) {} }
      }, 60);
      return true;
    }
    if (act === 'close') {
      /* 关掉前把正文收进草稿，别让人白打一段字 */
      grabText();
      writing = '';
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'tag') {
      var at = draft.tags.indexOf(k);
      if (at >= 0) draft.tags.splice(at, 1); else draft.tags.push(k);
      el.classList.toggle('on');
      return true;
    }
    if (act === 'wx') {
      draft.wx = (draft.wx === k) ? '' : k;
      var wbox = document.getElementById('dg-wx');
      if (wbox) {
        var ws = wbox.querySelectorAll('.dgw-chip');
        for (var q = 0; q < ws.length; q++) ws[q].classList.remove('on');
      }
      if (draft.wx) el.classList.add('on');
      return true;
    }
    if (act === 'cat-add') {
      var nm = window.prompt ? window.prompt('新分类的名字（两个字最好记）', '') : '';
      nm = String(nm || '').replace(/\s+/g, '').slice(0, 6);
      if (!nm) return true;
      var p0 = pet();
      if (p0) {
        if (!Array.isArray(p0.dgTags)) p0.dgTags = [];
        if (p0.dgTags.indexOf(nm) < 0 && TAGS.indexOf(nm) < 0) p0.dgTags.push(nm);
        myTags = p0.dgTags.slice();
        save();
      }
      if (draft.tags.indexOf(nm) < 0) draft.tags.push(nm);
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'dgw-chip on';
      btn.setAttribute('data-dg', 'tag'); btn.setAttribute('data-k', nm);
      btn.textContent = nm;
      var box2 = document.getElementById('dg-tags');
      var addb = box2 ? box2.querySelector('.add') : null;
      if (box2) box2.insertBefore(btn, addb);
      return true;
    }
    if (act === 'auto') {
      draft.autoWx = !draft.autoWx;
      el.classList.toggle('on');
      el.textContent = draft.autoWx ? '开' : '关';
      if (draft.autoWx) {
        /* 离线版不联网取天气，只按当前钟点给个合理默认，随时能改 */
        var hh = new Date().getHours();
        draft.wx = (hh >= 6 && hh < 18) ? 'sun' : 'cloud';
        var wb = document.getElementById('dg-wx');
        if (wb) {
          var bs = wb.querySelectorAll('.dgw-chip');
          for (var z = 0; z < bs.length; z++) {
            bs[z].classList.toggle('on', bs[z].getAttribute('data-k') === draft.wx);
          }
        }
        Z.toast('已按时间填好天气，想改直接点');
      }
      return true;
    }
    if (act === 'img-add') {
      var f = document.getElementById('dg-file');
      if (f) f.click();
      return true;
    }
    if (act === 'img-del') {
      if (k >= 0) draft.imgs.splice(Number(k), 1);
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'prev') {
      if (calCursor.m === 0) { calCursor.y--; calCursor.m = 11; } else calCursor.m--;
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'next') {
      if (calCursor.m === 11) { calCursor.y++; calCursor.m = 0; } else calCursor.m++;
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'day' || act === 'pick') {
      editDate = k;
      draft.touched = false;
      syncDraft(k);
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'del') {
      if (!window.confirm) return true;
      if (!window.confirm('删掉 ' + k + ' 的复盘？')) return true;
      var b = bag();
      delete b[k];
      save();
      Z.toast('已删掉这天');
      syncDraft(k);
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'crisisClose') {
      var c = document.getElementById('dg-crisis');
      if (c && c.parentNode) c.parentNode.removeChild(c);
      return true;
    }
    return false;
  }

  function grabText() {
    var ta = document.getElementById('dg-text');
    if (ta) draft.text = String(ta.value || '');
    var s = document.getElementById('dg-stuck');
    if (s) draft.stuck = String(s.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    var n = document.getElementById('dg-next');
    if (n) draft.next = String(n.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    return draft.text;
  }

  function doSave() {
    grabText();
    var text = String(draft.text || '').replace(/\u00a0/g, ' ').slice(0, 4000);
    var stuck = draft.stuck || '';
    var next = draft.next || '';

    if (!text && !draft.learn.length && !draft.mood && !stuck && !next && !draft.wx && !draft.tags.length) {
      Z.toast('写一句，或者选个心情');
      return;
    }

    /* 危机优先：不写库，不扣连续，先出求助卡 */
    if (hitCrisis(text) || hitCrisis(stuck) || hitCrisis(next)) {
      var slot = document.getElementById('dg-crisis-slot');
      if (slot) slot.innerHTML = crisisCard();
      if (Z.renderMath) Z.renderMath(slot);
      var w0 = document.getElementById('dg-write');
      if (w0) w0.classList.add('dg-hide');
      return;
    }

    var date = writing || editDate || today();
    var old = recOf(date) || {};
    var reply = pickReply(draft.mood, stuck, next);

    var rec = {
      learn: (draft.learn || []).slice(),
      mood: Number(draft.mood) || 0,
      stuck: stuck,
      next: next,
      text: text,
      tags: (draft.tags || []).slice(),
      wx: draft.wx || '',
      imgs: (draft.imgs || []).slice(0, MAXIMG),
      autoWx: !!draft.autoWx,
      ts: Date.now(),
      reply: reply
    };

    /* 空间不够时先丢图片再报错，别让人辛辛苦苦写的正文一起没了 */
    if (!put(date, rec)) {
      rec.imgs = [];
      if (!put(date, rec)) { Z.toast('这台设备的存储满了，先去设置里清一点'); return; }
      Z.toast('图片太大存不下，正文已经保住了');
    }

    /* 存完把草稿对齐到刚存的内容，重进页面才不会显示旧值 */
    editDate = date;
    writing = '';
    draft.touched = false;
    syncDraft(date);

    Z.toast(old.ts ? '这一天改了' : '记下了');
    Z.softRender ? Z.softRender() : Z.render();
  }

  /* 回应只从台词池里挑，不编内容；按心情分档 */
  function pickReply(mood, stuck, next) {
    var L = (window.PET_DATA && window.PET_DATA.diaryLines) || {};
    var pool = mood >= 4 ? (L.good || []) : (mood === 3 ? (L.normal || []) : (L.low || []));
    if (!pool.length) pool = L.normal || [];
    if (!pool.length) return '';
    var s = pool[Math.floor(Math.random() * pool.length)] || '';
    return String(s).replace(/\{next\}/g, next || '明天那件事').replace(/\{stuck\}/g, stuck || '那道题');
  }

  /* 考前把最近若干天的复盘串成一条，给小屋用 */
  function recent(n) {
    var b = bag();
    return Object.keys(b).sort().slice(-(n || 7));
  }

  /* ---------- v3.6.1：软键盘把输入框盖住 ----------
     只在真机 APK 里出现，网页端复现不了（浏览器没有软键盘）。
     安卓 WebView 弹键盘时只是把可视区压矮，不会主动把焦点框带进视野，
     于是「卡在哪了／明天一件事」这两个框一半压在键盘底下，
     手指点得到、光标也在闪，但人看不见自己打的字，体感就是「写不了」。
     这里在 focus 之后等 320ms（键盘动画走完）再把框滚到屏幕中间。 */
  var focusScrollBound = false;
  function bindFocusScroll() {
    if (focusScrollBound || !document.addEventListener) return;
    focusScrollBound = true;

    function mark(t) {
      if (!t || !t.classList || !t.id) return;
      if (t.id !== 'dg-stuck' && t.id !== 'dg-next') return;
      /* 用类不用 :focus —— 真机 WebView 和 headless 的焦点模型不一样，
         :focus 有时套不上样式，人就看不出光标到底进没进去。 */
      t.classList.add('is-focus');
      setTimeout(function () {
        try {
          t.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } catch (x) {
          try { t.scrollIntoView(); } catch (y) {}
        }
      }, 320);
    }

    document.addEventListener('focusin', function (e) { mark(e.target); });

    /* 双保险：有些 WebView 在 touch 之后才 focus，等 focusin 会晚半拍，
       pointerdown 时先亮起来，手感上更跟手。 */
    document.addEventListener('pointerdown', function (e) { mark(e.target); }, true);

    document.addEventListener('focusout', function (e) {
      var t = e.target;
      if (t && t.classList) t.classList.remove('is-focus');
    });
  }

  try { bindFocusScroll(); } catch (e) {}

  /* ---------- v3.13.0：写作页里只更新局部，别整页重绘 ----------
     字数、图片都走这里，输入一个字重绘一次页面会跳、会丢光标。 */
  function compressImg(file, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var max = 640;
            var w = img.width || 1, h = img.height || 1;
            var s = Math.min(1, max / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
            var cv = document.createElement('canvas');
            cv.width = cw; cv.height = ch;
            cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
            cb(cv.toDataURL('image/jpeg', 0.62));
          } catch (e) { cb(''); }
        };
        img.onerror = function () { cb(''); };
        img.src = fr.result;
      };
      fr.onerror = function () { cb(''); };
      fr.readAsDataURL(file);
    } catch (e) { cb(''); }
  }

  var composerBound = false;
  function bindComposer() {
    if (composerBound || !document.addEventListener) return;
    composerBound = true;

    document.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || t.id !== 'dg-text') return;
      draft.text = String(t.value || '');
      var c = document.getElementById('dg-count');
      if (c) c.textContent = '共 ' + draft.text.length + ' 字';
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || t.id !== 'dg-file') return;
      var f = t.files && t.files[0];
      if (!f) return;
      if ((draft.imgs || []).length >= MAXIMG) { Z.toast('最多两张图'); return; }
      Z.toast('正在压图…');
      compressImg(f, function (src) {
        if (!src) { Z.toast('这张图读不出来'); return; }
        draft.imgs.push(src);
        var box = document.getElementById('dg-imgs');
        if (box) {
          var sp = document.createElement('span');
          sp.className = 'dgw-img';
          sp.innerHTML = '<img src="' + src + '" alt=""><button type="button" data-dg="img-del" data-k="' +
            (draft.imgs.length - 1) + '">×</button>';
          var add = box.querySelector('.dgw-add');
          if (add) box.insertBefore(sp, add); else box.appendChild(sp);
          if (draft.imgs.length >= MAXIMG && add) add.remove();
        }
        t.value = '';
      });
    });
  }
  try { bindComposer(); } catch (e) {}

  window.ZSB_DIARY = {
    view: view,
    onAct: onAct,
    weekStats: weekStats,
    hitCrisis: hitCrisis,
    crisisCard: crisisCard,
    moods: MOODS
  };
})();
