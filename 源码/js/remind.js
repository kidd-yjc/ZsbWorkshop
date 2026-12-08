/* 升本工坊 v3.2.0 · 每日简报 + 定时提醒
   ------------------------------------------------------------------
   能力边界（写在这里，免得以后自己骗自己）：
   纯网页 / WebView 在应用被完全关掉后无法准点触发。能做到的是：
     1) 应用开着时轮询到点弹卡片；
     2) 下次打开时把漏掉的集中补给你（catchUp）；
     3) 安静时段内不打扰，醒来再给。
   要真正推到通知栏，得在 APK 外壳里用原生 AlarmManager + Notification，那是另一套工程。 */
(function () {
  var Z = window.ZSB;
  if (!Z) return;

  var POLL = 20000;
  var SNOOZE_MS = 10 * 60 * 1000;
  var LATE_LIMIT = 3 * 3600 * 1000;   /* 晚了三小时以上就不弹了，只记一笔 */

  /* v3.6.0：安静时段改成能自己设。存在小屋数据上（P.quiet），跟小屋备份一起走。
     以前是写死的 { start:'23:30', end:'07:00' }，页面上那行字只是个摆设，改不了。 */
  var QUIET_DEF = { start: '23:30', end: '07:00', on: true };
  function quiet() {
    var p = pet();
    var q = p && p.quiet;
    if (!q || typeof q !== 'object') {
      return { start: QUIET_DEF.start, end: QUIET_DEF.end, on: true };
    }
    return {
      start: toMin(q.start) === null ? QUIET_DEF.start : q.start,
      end: toMin(q.end) === null ? QUIET_DEF.end : q.end,
      on: q.on !== false
    };
  }

  var DEFAULT_REMIND = [
    { id: 'r-check', title: '今天还没打卡', at: '21:00', repeat: 'daily', on: true, kind: 'check' },
    { id: 'r-sleep', title: '该收工睡觉了', at: '23:30', repeat: 'daily', on: true, kind: 'sleep' },
    { id: 'r-word', title: '早读：二十分钟单词', at: '07:30', repeat: 'daily', on: false, kind: 'word' }
  ];

  var activePopup = null;
  var popCb = { ack: null, snooze: null };

  function closePopup() {
    if (activePopup && activePopup.parentNode) activePopup.parentNode.removeChild(activePopup);
    activePopup = null;
    popCb.ack = null;
    popCb.snooze = null;
  }

  function pet() { return window.ZSB_PET ? window.ZSB_PET.get() : null; }

  /* APK 里才有 ZsbNative。有它就把提醒交给系统，应用关掉也响 */
  function nativeOn() { return !!(window.ZsbNative && window.ZsbNative.setReminders); }

  function syncNative() {
    if (!nativeOn()) return;
    var p = pet();
    if (!p) return;
    var list = (p.remind || []).filter(function (r) {
      return r && r.on && r.at;
    }).map(function (r) {
      return { time: r.at, title: r.title || '该学习了' };
    });
    try { window.ZsbNative.setReminders(JSON.stringify(list)); } catch (e) {}
  }

  function save() {
    if (window.ZSB_PET) window.ZSB_PET.save();
    syncNative();
  }
  function esc(s) { return Z.esc ? Z.esc(s) : String(s == null ? '' : s); }
  function today() { return Z.todayStr ? Z.todayStr() : new Date().toISOString().slice(0, 10); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(now) { return pad2(now.getHours()) + ':' + pad2(now.getMinutes()); }
  function toMin(s) {
    var m = String(s || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return (Number(m[1]) % 24) * 60 + Number(m[2]);
  }
  function nowMin(d) { return d.getHours() * 60 + d.getMinutes(); }

  function isQuiet(now) {
    var Q = quiet();
    if (!Q.on) return false;
    var a = toMin(Q.start), b = toMin(Q.end);
    if (a === null || b === null || a === b) return false;
    var c = nowMin(now);
    /* 同日区间（如 01:00–06:00）就是夹在中间；
       跨夜区间（23:30–07:00）是「晚于起点 或 早于终点」，不是取反 */
    if (a < b) return c >= a && c < b;
    return c >= a || c < b;
  }

  function ensure(p) {
    if (!p) return [];
    var created = false;
    if (!Array.isArray(p.remind)) {
      p.remind = JSON.parse(JSON.stringify(DEFAULT_REMIND));
      p.remind.forEach(function (r) { r.last = ''; r.snooze = 0; r.done = false; });
      created = true;
    }
    /* 老存档缺字段时补齐，不重排 */
    p.remind.forEach(function (r) {
      if (typeof r.on !== 'boolean') r.on = true;
      if (!r.repeat) r.repeat = 'daily';
      if (typeof r.last !== 'string') r.last = '';
      if (typeof r.snooze !== 'number') r.snooze = 0;
      if (!r.id) r.id = 'r' + Math.random().toString(36).slice(2, 8);
      if (!r.title) r.title = '提醒';
      if (!r.at) r.at = '21:00';
    });
    if (!p.brief || typeof p.brief !== 'object') { p.brief = { last: '', missed: 0, seen: '' }; created = true; }
    /* 新建出来的默认配置当场落盘，否则关掉页面就没了 */
    if (created) save();
    return p.remind;
  }

  /* ---------- 简报 ---------- */
  function yesterday() {
    var d = new Date(); d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function briefData() {
    var p = pet();
    var D = window.PET_DATA || {};
    if (!p) return null;
    var t = today(), y = yesterday();
    var dy = (p.days && p.days[y]) || {};
    var dt = (p.days && p.days[t]) || {};
    var tasks = D.tasks || [];
    var doneToday = Object.keys(dt.tasks || {}).length;
    var left = 0;
    try { left = Z.daysTo ? Z.daysTo(Z.S && Z.S.examDate) : 0; } catch (e) { left = 0; }
    return {
      left: left,
      yMin: Number(dy.min) || 0,
      yQ: Number(dy.q) || 0,
      todayMin: Number(dt.min) || 0,
      todayQ: Number(dt.q) || 0,
      done: doneToday,
      total: tasks.length || 6,
      streak: (p.streak && p.streak.cur) || 0,
      gap: Number(p.gapDays) || 0
    };
  }

  function briefLine(b) {
    var L = (window.PET_DATA && window.PET_DATA.briefLines) || {};
    var pool;
    if (!b.streak && b.done === 0) pool = L.start || L.normal || [];
    else if (b.streak >= 7) pool = L.streak || L.normal || [];
    else if (b.done >= b.total) pool = L.done || L.normal || [];
    else if (b.yMin === 0) pool = L.back || L.normal || [];
    else pool = L.normal || [];
    if (!pool.length) return '先把书翻开，别的等会儿再说。';
    return String(pool[Math.floor(Math.random() * pool.length)]);
  }

  function briefHtml() {
    var b = briefData();
    if (!b) return '';
    var h = '<div class="br-strip" data-pet-act="goDiary" role="button" tabindex="0">';
    h += '<div class="br-left"><span class="br-tag">今日</span>' +
         '<b>' + (b.left > 0 ? '距考试 ' + b.left + ' 天' : '考试日期没设') + '</b></div>';
    h += '<p class="br-text">' + esc(briefLine(b)) + '</p>';
    h += '<div class="br-facts">' +
         '<span>昨天 <b>' + b.yMin + '</b> 分钟</span>' +
         '<span>任务 <b>' + b.done + '/' + b.total + '</b></span>' +
         '<span>连续 <b>' + b.streak + '</b> 天</span>' +
         '</div>';
    h += '<i class="br-go">›</i>';
    h += '</div>';
    return h;
  }

  /* ---------- 提醒视图 ---------- */
  function listHtml(p) {
    var arr = ensure(p);
    var h = '<section class="panel rm-list"><div class="panel-head"><h2>提醒</h2>' +
            '<span class="hint">' + (nativeOn() ? '交给系统，关掉也响' : '应用开着才会响') + '</span></div>';
    arr.forEach(function (r) {
      h += '<div class="rm-row' + (r.on ? ' on' : '') + '">';
      h += '<button type="button" class="rm-switch" data-rm="toggle" data-k="' + esc(r.id) + '" ' +
           'aria-label="开关"><i></i></button>';
      h += '<div class="rm-main"><b>' + esc(r.title) + '</b>' +
           '<em>' + esc(r.at) + ' · ' + (r.repeat === 'weekly' ? '每周' : r.repeat === 'once' ? '只一次' : '每天') + '</em></div>';
      h += '<input class="rm-time" type="time" value="' + esc(r.at) + '" data-k="' + esc(r.id) + '">';
      if (r.id && r.id.indexOf('r-') !== 0) {
        h += '<button type="button" class="rm-del" data-rm="del" data-k="' + esc(r.id) + '" aria-label="删除">×</button>';
      }
      h += '</div>';
    });
    h += '</section>';
    return h;
  }

  function view() {
    var p = pet();
    var h = '';
    if (!p) return '<p class="dg-empty">小屋数据还没起来，回首页再进来。</p>';
    h += listHtml(p);

    h += '<section class="panel rm-new">' +
         '<div class="panel-head"><h2>加一条</h2><span class="hint">最多 8 条</span></div>' +
         '<div class="rm-form">' +
         '<input class="input" id="rm-title" maxlength="16" placeholder="提醒什么，比如「做一套数学卷」">' +
         '<input class="input" id="rm-at" type="time" value="20:00">' +
         '<button type="button" class="btn" data-rm="add">加上</button>' +
         '</div></section>';

    /* v3.6.0：安静时段可自己设。两个时间框 + 一个开关，改完点保存立即生效；
       关掉开关就一整夜都不拦，适合考前冲刺。 */
    var Q = quiet();
    h += '<section class="panel rm-quiet">' +
         '<div class="panel-head"><h2>安静时段</h2><span class="hint">' +
         (Q.on ? Q.start + ' – ' + Q.end : '已关闭') + '</span></div>' +
         '<div class="rm-quiet-form">' +
           '<div class="rm-q-fields' + (Q.on ? '' : ' off') + '">' +
             '<label><span>从</span><input class="input" type="time" id="rm-q-start" value="' + esc(Q.start) + '"' + (Q.on ? '' : ' disabled') + '></label>' +
             '<label><span>到</span><input class="input" type="time" id="rm-q-end" value="' + esc(Q.end) + '"' + (Q.on ? '' : ' disabled') + '></label>' +
           '</div>' +
           '<div class="rm-q-acts">' +
             '<button class="rm-switch' + (Q.on ? ' on' : '') + '" type="button" data-rm="quietOn" aria-label="安静时段开关"><i></i></button>' +
             '<button class="btn" type="button" data-rm="quietSave">保存</button>' +
           '</div>' +
         '</div>' +
         '<p class="rm-note">这段时间里到点的提醒先压着，安静时段一结束再给你。' +
         '跨夜也认（比如 23:30 到 07:00）。半夜提醒你学习不叫陪读。</p>' +
         '</section>';

    h += '<section class="panel rm-native">' +
         '<div class="panel-head"><h2>关掉也能响</h2><span class="hint">' +
         (nativeOn() ? '已接系统通知' : '当前是网页版') + '</span></div>' +
         (nativeOn()
           ? '<p class="rm-note">提醒已经交给手机系统：应用划掉、屏幕锁着，到点也会弹通知。' +
             '但国产系统会拦后台，得给「升本工坊」开三项：<b>自启动</b>、<b>省电无限制</b>、<b>允许通知</b>。开了就一直准点，不开就时灵时不灵。</p>' +
             '<div class="rm-btns"><button type="button" class="btn ghost" data-rm="sys">去开这三项</button>' +
             '<button type="button" class="btn" data-rm="ics">导出到系统日历</button></div>'
           : '<p class="rm-note">网页关掉不会响。两个办法：装 APK（走系统通知，关掉也响），' +
             '或者把提醒导进系统日历——日历负责响，跟装不装这个应用没关系。</p>' +
             '<div class="rm-btns"><button type="button" class="btn" data-rm="ics">导出到系统日历</button></div>') +
         '</section>';

    h += '<section class="panel rm-preview">' +
         '<div class="panel-head"><h2>试试看</h2><span class="hint">不会真的到点</span></div>' +
         '<button type="button" class="btn ghost" data-rm="test">弹一张提醒卡给我看看</button>' +
         '</section>';

    h += '<p class="dg-foot">提醒只存在这台设备。导出日历会在系统日历里生成每天重复的日程，想停就去日历里删。</p>';
    return h;
  }

  /* ---------- 导出 .ics ---------- */
  function pad2n(n) { return (n < 10 ? '0' : '') + n; }

  function utcStamp(d) {
    return d.getUTCFullYear() + pad2n(d.getUTCMonth() + 1) + pad2n(d.getUTCDate()) + 'T' +
      pad2n(d.getUTCHours()) + pad2n(d.getUTCMinutes()) + pad2n(d.getUTCSeconds()) + 'Z';
  }

  function icsEsc(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\').replace(/;/g, '\\;')
      .replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }

  /* 下一个该响的时刻（今天还没到就今天，过了就明天） */
  function nextAt(time) {
    var hm = String(time || '21:00').split(':');
    var h = parseInt(hm[0], 10); if (isNaN(h)) h = 21;
    var m = parseInt(hm[1], 10); if (isNaN(m)) m = 0;
    var d = new Date();
    d.setHours(h, m, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    return d;
  }

  function icsText(list) {
    var L = [];
    L.push('BEGIN:VCALENDAR');
    L.push('VERSION:2.0');
    L.push('PRODID:-//ShengBen Workshop//ZSB//CN');
    L.push('CALSCALE:GREGORIAN');
    L.push('METHOD:PUBLISH');
    list.forEach(function (r, i) {
      var s = nextAt(r.time);
      var e = new Date(s.getTime() + 10 * 60000);
      L.push('BEGIN:VEVENT');
      L.push('UID:zsb-' + i + '-' + String(r.time).replace(':', '') + '@shengben.local');
      L.push('DTSTAMP:' + utcStamp(new Date()));
      L.push('DTSTART:' + utcStamp(s));
      L.push('DTEND:' + utcStamp(e));
      L.push('RRULE:FREQ=DAILY');
      L.push('SUMMARY:' + icsEsc(r.title || '该学习了'));
      L.push('DESCRIPTION:' + icsEsc('升本工坊 · 小岸在等你'));
      L.push('BEGIN:VALARM');
      L.push('TRIGGER:PT0M');
      L.push('ACTION:DISPLAY');
      L.push('DESCRIPTION:' + icsEsc(r.title || '该学习了'));
      L.push('END:VALARM');
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n');
  }

  function onList() {
    var p = pet();
    if (!p) return [];
    return (p.remind || []).filter(function (r) { return r && r.on && r.at; })
      .map(function (r) { return { time: r.at, title: r.title || '该学习了' }; });
  }

  function exportIcs() {
    var list = onList();
    if (!list.length) { Z.toast('先把要导出的提醒打开'); return; }
    var text = icsText(list);
    /* APK 里走系统分享面板，网页里走 Blob 下载 */
    if (window.ZsbNative && window.ZsbNative.shareIcs) {
      try { window.ZsbNative.shareIcs('升本工坊-提醒.ics', text); return; } catch (e) {}
    }
    try {
      var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '升本工坊-提醒.ics';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); } catch (e) {}
      }, 4000);
      Z.toast('已导出，用系统日历打开这个文件');
    } catch (e) {
      Z.toast('这台设备不支持导出');
    }
  }

  /* ---------- 弹窗 ---------- */
  function pickRemindLine(kind, title) {
    var L = (window.PET_DATA && window.PET_DATA.remindLines) || {};
    var pool = L[kind] || L.normal || [];
    if (!pool.length) pool = ['{title}。', '到点了：{title}。'];
    var s = pool[Math.floor(Math.random() * pool.length)];
    return String(s).replace(/\{title\}/g, title || '该做点事了');
  }

  function popup(opts) {
    opts = opts || {};
    if (!document || !document.body) return;
    closePopup();
    var mask = document.createElement('div');
    mask.className = 'rm-mask';
    var card = document.createElement('div');
    card.className = 'rm-card';

    var head = document.createElement('div');
    head.className = 'rm-head';
    head.innerHTML = '<img class="rm-ava" src="assets/pet/form2.webp" alt="">' +
      '<div><b>' + esc((window.PET_DATA && window.PET_DATA.defaultName) || '小岸') + '</b>' +
      '<em>' + esc(opts.time || hhmm(new Date())) + '</em></div>';

    var body = document.createElement('p');
    body.className = 'rm-body';
    body.textContent = opts.text || '';

    var acts = document.createElement('div');
    acts.className = 'rm-acts';

    /* 不用 el.onclick：假 DOM 的 dispatchEvent 只走 addEventListener，
       统一交给 document 上的委托处理，真浏览器和回归脚本走同一条路。 */
    function btn(label, ghost, kind) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rm-btn' + (ghost ? ' ghost' : '');
      b.textContent = label;
      b.setAttribute('data-rm-act', kind);
      acts.appendChild(b);
    }

    if (opts.title) {
      var t = document.createElement('div');
      t.className = 'rm-title';
      t.textContent = '⏰ ' + opts.title;
      card.appendChild(head);
      card.appendChild(body);
      card.appendChild(t);
    } else {
      card.appendChild(head);
      card.appendChild(body);
    }

    popCb.ack = opts.onAck || null;
    popCb.snooze = opts.allowSnooze === false ? null : (opts.onSnooze || null);

    btn('知道啦', false, 'ack');
    if (opts.allowSnooze !== false) btn('10 分钟后再提', true, 'snooze');

    card.appendChild(acts);
    mask.appendChild(card);
    document.body.appendChild(mask);
    activePopup = mask;
  }

  /* ---------- 到点判定 ---------- */
  function fire(r) {
    popup({
      title: r.title,
      text: pickRemindLine(r.kind, r.title),
      time: hhmm(new Date()),
      onAck: function () {
        r.last = today();
        r.snooze = 0;
        if (r.repeat === 'once') r.on = false;
        save();
      },
      onSnooze: function () {
        r.snooze = Date.now() + SNOOZE_MS;
        r.last = today();
        save();
        Z.toast && Z.toast('十分钟后再叫你');
      }
    });
  }

  function tick(silent) {
    var p = pet();
    if (!p) return;
    var arr = ensure(p);
    var now = new Date();
    var quiet = isQuiet(now);

    /* 贪睡优先：到点就弹，不受安静时段限制之外的限制 */
    for (var i = 0; i < arr.length; i++) {
      var r = arr[i];
      if (!r.on || !r.snooze) continue;
      if (r.snooze <= Date.now()) {
        if (quiet && !silent) { r.snooze = 0; r.pending = 1; save(); return; }
        r.snooze = 0;
        fire(r);
        return;
      }
    }

    for (var j = 0; j < arr.length; j++) {
      var x = arr[j];
      if (!x.on) continue;
      if (x.last === today()) continue;
      var at = toMin(x.at);
      if (at === null) continue;
      var diff = nowMin(now) - at;
      if (diff < 0) continue;                    /* 还没到 */
      if (diff > 180) { x.last = today(); save(); continue; }  /* 过太久，今天不补 */

      if (quiet) { x.pending = 1; save(); return; }
      x.pending = 0;
      fire(x);
      return;                                     /* 一轮只弹一张 */
    }
  }

  /* 打开应用时补漏：昨天静默期里攒下的 */
  function catchUp() {
    var p = pet();
    if (!p) return;
    var arr = ensure(p);
    var n = arr.filter(function (r) { return r.pending; }).length;
    if (!n) return;
    arr.forEach(function (r) { r.pending = 0; r.last = today(); });
    save();
    popup({
      text: '昨晚你睡了以后有 ' + n + ' 件事没提醒到。现在补一句：今天别欠着。',
      time: '补漏',
      allowSnooze: false,
      onAck: function () {}
    });
  }

  function addFromForm() {
    var p = pet();
    if (!p) return;
    var arr = ensure(p);
    if (arr.length >= 8) { Z.toast('最多 8 条'); return; }
    var tEl = document.getElementById('rm-title');
    var aEl = document.getElementById('rm-at');
    var title = tEl ? String(tEl.value || '').trim() : '';
    var at = aEl ? String(aEl.value || '') : '';
    if (!title) { Z.toast('先写提醒什么'); return; }
    if (toMin(at) === null) { Z.toast('时间没填对'); return; }
    arr.push({
      id: 'r' + Date.now().toString(36),
      title: title.slice(0, 16),
      at: at,
      repeat: 'daily',
      on: true,
      kind: 'custom',
      last: '',
      snooze: 0
    });
    save();
    Z.toast('加上了');
    Z.softRender ? Z.softRender() : Z.render();
  }

  function onAct(act, el) {
    var k = el.getAttribute('data-k');
    var p = pet();
    if (act === 'ack' || act === 'snooze') {
      var fn = act === 'ack' ? popCb.ack : popCb.snooze;
      closePopup();
      if (fn) { try { fn(); } catch (e) {} }
      return true;
    }
    /* v3.6.0：安静时段开关 / 保存 */
    if (act === 'quietOn' && p) {
      var q0 = quiet();
      p.quiet = { start: q0.start, end: q0.end, on: !q0.on };
      save();
      if (Z.toast) Z.toast(q0.on ? '安静时段已关闭，到点就提醒' : '安静时段已打开');
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'quietSave' && p) {
      var sEl = document.getElementById('rm-q-start');
      var eEl = document.getElementById('rm-q-end');
      var sv = sEl ? sEl.value : '';
      var ev = eEl ? eEl.value : '';
      if (toMin(sv) === null || toMin(ev) === null) { if (Z.toast) Z.toast('时间没填好'); return true; }
      if (sv === ev) { if (Z.toast) Z.toast('起止时间不能一样'); return true; }
      p.quiet = { start: sv, end: ev, on: true };
      save();
      if (Z.toast) Z.toast('安静时段改成 ' + sv + ' – ' + ev);
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'toggle' && p) {
      ensure(p).forEach(function (r) { if (r.id === k) r.on = !r.on; });
      save();
      el.classList.toggle('on');
      return true;
    }
    if (act === 'del' && p) {
      p.remind = ensure(p).filter(function (r) { return r.id !== k; });
      save();
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    if (act === 'add') { addFromForm(); return true; }
    if (act === 'ics') { exportIcs(); return true; }
    if (act === 'sys') {
      if (window.ZsbNative && window.ZsbNative.openAppSettings) {
        try { window.ZsbNative.openAppSettings(); } catch (e) { Z.toast('打不开系统设置，手动去「设置 → 应用 → 升本工坊」'); }
      } else {
        Z.toast('只有装到手机上的 APK 才有这一项');
      }
      return true;
    }
    if (act === 'test') {
      popup({
        title: '一条测试提醒',
        text: '就是这样。到点我会弹这么一张卡，你可以点「知道啦」，也可以让我十分钟后再来。',
        time: hhmm(new Date()),
        onAck: function () { Z.toast && Z.toast('收到'); }
      });
      return true;
    }
    if (act === 'goDiary') { location.hash = '#/pet/diary'; return true; }
    return false;
  }

  /* 时间输入框改了就存 */
  function bind() {
    try {
      document.addEventListener('change', function (e) {
        var el = e.target;
        if (!el || !el.getAttribute) return;
        if (!el.classList || !el.classList.contains('rm-time')) return;
        var p = pet(); if (!p) return;
        var k = el.getAttribute('data-k');
        var v = String(el.value || '');
        if (toMin(v) === null) return;
        ensure(p).forEach(function (r) { if (r.id === k) { r.at = v; r.last = ''; } });
        save();
        Z.toast && Z.toast('时间改成 ' + v);
      }, false);
    } catch (e) {}
  }

  function init() {
    bind();
    /* APK 冷启动时把时间表再同步一遍：系统可能清过闹钟，也可能刚被授权通知 */
    try { syncNative(); } catch (e) {}
    try { setTimeout(catchUp, 1200); } catch (e) {}
    try { setInterval(function () { if (!document.hidden) tick(false); }, POLL); } catch (e) {}
    try { tick(false); } catch (e) {}
    try {
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { catchUp(); tick(true); }
      }, false);
    } catch (e) {}
  }

  window.ZSB_REMIND = {
    view: view,
    onAct: onAct,
    briefHtml: briefHtml,
    tick: tick,
    catchUp: catchUp,
    popup: popup,
    ensure: ensure,
    isQuiet: isQuiet,
    syncNative: syncNative,
    nativeOn: nativeOn,
    icsText: icsText,
    exportIcs: exportIcs,
    DEFAULT: DEFAULT_REMIND
  };
})();
