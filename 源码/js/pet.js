/* 升本工坊 v3.1.0 · 学习小屋（养成 / 打卡 / 陪伴）
   ------------------------------------------------------------------
   设计边界：
   1) 不碰主状态结构。养成数据单独放 localStorage['zsb-pet']，
      主站的分钟、题数只「读」，需要补写时才写 S.checkin。
   2) 不动 app.js 的路由表：把 Z.ROUTES.home 包一层，在首页最前面插房间卡。
   3) 所有 DOM 取用都判空；任何异常都吞掉，不能因为小屋挂了把整站带崩。
   4) 文案只做陪伴与记录，不承诺提分、保过。 */
(function () {
  var D = window.PET_DATA;
  var Z = window.ZSB;
  if (!D || !Z) return;

  var KEY = 'zsb-pet';
  var S = Z.S;
  var TASKS = D.tasks;
  var ACH = D.achievements;
  var LINES = D.lines;

  /* ================= 状态 ================= */
  function blank() {
    return {
      v: 1, name: '', exp: 0, coin: 0, earned: 0, intimacy: 0,
      streak: { cur: 0, best: 0, last: '' },
      days: {}, snapQ: 0, ach: {}, born: Z.todayStr(), lastOpen: '',
      /* v3.1 互动增强：当天已经说过的那句台词、断签提醒的日期、上次离开隔了几天 */
      lastLine: { d: '', key: '', t: '' }, coldAt: '', gapDays: 0
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return blank();
      var b = blank();
      return {
        v: 1,
        name: typeof o.name === 'string' ? o.name.slice(0, D.nameMax) : '',
        exp: Math.max(0, Number(o.exp) || 0),
        coin: Math.max(0, Number(o.coin) || 0),
        earned: Math.max(0, Number(o.earned) || 0),
        intimacy: Math.min(100, Math.max(0, Number(o.intimacy) || 0)),
        streak: {
          cur: Math.max(0, (o.streak && Number(o.streak.cur)) || 0),
          best: Math.max(0, (o.streak && Number(o.streak.best)) || 0),
          last: (o.streak && typeof o.streak.last === 'string') ? o.streak.last : ''
        },
        days: (o.days && typeof o.days === 'object') ? o.days : {},
        snapQ: Math.max(0, Number(o.snapQ) || 0),
        ach: (o.ach && typeof o.ach === 'object') ? o.ach : {},
        born: typeof o.born === 'string' ? o.born : b.born,
        lastOpen: typeof o.lastOpen === 'string' ? o.lastOpen : '',
        lastLine: (o.lastLine && typeof o.lastLine === 'object') ? {
          d: typeof o.lastLine.d === 'string' ? o.lastLine.d : '',
          key: typeof o.lastLine.key === 'string' ? o.lastLine.key : '',
          t: typeof o.lastLine.t === 'string' ? o.lastLine.t : ''
        } : b.lastLine,
        coldAt: typeof o.coldAt === 'string' ? o.coldAt : '',
        gapDays: Math.max(0, Number(o.gapDays) || 0),
        /* v3.2.0 时间感：复盘 / 提醒 / 周报。
           load() 是白名单重建，新字段不在这里列一遍，写进去下次就读不出来。 */
        diary: (o.diary && typeof o.diary === 'object' && !Array.isArray(o.diary)) ? o.diary : {},
        week: (o.week && typeof o.week === 'object' && !Array.isArray(o.week)) ? o.week : {},
        remind: Array.isArray(o.remind) ? o.remind : null,
        brief: (o.brief && typeof o.brief === 'object' && !Array.isArray(o.brief)) ? o.brief : null,
        /* v3.6.0：安静时段、互动加成、动作冷却。
           注意 load() 是白名单重建，新字段不在这里列一遍，写进去下次就读不出来。 */
        quiet: (o.quiet && typeof o.quiet === 'object' && !Array.isArray(o.quiet)) ? {
          start: typeof o.quiet.start === 'string' ? o.quiet.start : '',
          end: typeof o.quiet.end === 'string' ? o.quiet.end : '',
          on: o.quiet.on !== false
        } : null,
        heartBonus: Math.max(0, Math.min(20, Number(o.heartBonus) || 0)),
        acts: (o.acts && typeof o.acts === 'object' && !Array.isArray(o.acts)) ? o.acts : {},
        /* 主动日程的三个时间戳（打招呼 / 起身 / 便条），同样不能漏 */
        sched: (o.sched && typeof o.sched === 'object' && !Array.isArray(o.sched)) ? o.sched : {}
      };
    } catch (e) { return blank(); }
  }
  var P = load();
  var lastRaw = (function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } })();
  function save() {
    /* v3.13.0：返回是否真的写进去了，日记带图存不下时外面要能知道 */
    try { var s = JSON.stringify(P); localStorage.setItem(KEY, s); lastRaw = s; return true; }
    catch (e) { return false; }
  }
  /* 从错题本导入备份时 app.js 只重渲染、不刷新页面，
     这里靠比对原始串把内存里的 P 换成新的，否则界面还显示旧等级。 */
  function reloadIfChanged() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw !== lastRaw) { lastRaw = raw; P = load(); }
  }
  function day(k) {
    k = k || Z.todayStr();
    if (!P.days[k] || typeof P.days[k] !== 'object') {
      P.days[k] = { min: 0, q: 0, tasks: {}, exp: 0, coin: 0, mExp: 0, qExp: 0, snapM: 0, bonus: 0, comm: null, tap: 0 };
    }
    var d = P.days[k];
    if (!d.tasks || typeof d.tasks !== 'object') d.tasks = {};
    return d;
  }
  function dayCount() { return Object.keys(P.days).length; }
  function taskById(id) {
    for (var i = 0; i < TASKS.length; i++) if (TASKS[i].id === id) return TASKS[i];
    return null;
  }
  function petName() { return P.name || D.defaultName; }

  /* ================= 等级 / 形态 ================= */
  function levelOf(exp) {
    var L = D.levels, i, cur = L[0], next = null;
    for (i = 0; i < L.length; i++) {
      if (exp >= L[i].need) cur = L[i];
      else { next = L[i]; break; }
    }
    var from = cur.need;
    var to = next ? next.need : cur.need;
    var span = Math.max(1, to - from);
    return {
      lv: cur.lv, title: cur.title, from: from, to: to, next: next,
      into: Math.max(0, exp - from), span: span,
      pct: next ? Math.min(100, Math.round((exp - from) / span * 100)) : 100,
      isMax: !next
    };
  }
  function formOf(lv) {
    var f = D.forms[0];
    for (var i = 0; i < D.forms.length; i++) if (lv >= D.forms[i].minLv) f = D.forms[i];
    return f;
  }
  function intimacyTag() {
    /* v3.12.0：好感从 4 档改 5 档，名字和衣橱页共用一份配置 */
    try { if (window.ZSB_PET2) return window.ZSB_PET2.fav().name; } catch (e) {}
    var n = P.intimacy;
    if (n >= 81) return '心照不宣';
    if (n >= 51) return '默契';
    if (n >= 21) return '熟悉';
    return '初识';
  }

  /* ================= 一档：状态台词 / 每日委托 / 点击回话 ================= */
  function fillName(s) { return String(s == null ? '' : s).replace(/\{name\}/g, petName()); }
  function yesterdayStr() { var d = new Date(); d.setDate(d.getDate() - 1); return Z.dstr(d); }

  /* 断签：以前打过卡、有过连续记录，但昨天和今天都没记 */
  function isCold() {
    var st = P.streak, t = Z.todayStr(), y = yesterdayStr();
    return !!(st.best > 0 && st.cur === 0 && st.last && st.last !== t && st.last !== y);
  }
  /* 今天是什么情况：台词按这个挑，不是随机抽一句糊弄 */
  function stateKey() {
    var t = Z.todayStr(), d = day(t), done = Object.keys(d.tasks || {}).length;
    var h = new Date().getHours(), L = levelOf(P.exp);
    if (!dayCount() || (dayCount() <= 1 && done === 0 && P.exp === 0)) return 'fresh';
    if (P.gapDays >= 3) return 'gap3';
    if (isCold()) return 'cold';
    if (done >= TASKS.length) return 'allDone';
    if (done === 0) return 'noneToday';
    if (P.streak.cur >= 7) return 'streak7';
    if (!L.isMax && (L.to - P.exp) <= 50) return 'nearLv';
    if (h >= 23 || h < 5) return 'night';
    if (h < 10) return 'morning';
    if (done >= Math.ceil(TASKS.length / 2)) return 'halfway';
    return 'noneToday';
  }
  /* 同一天、同一状态复用同一句：状态变了才换，不然每次重渲染都换台词像抽奖 */
  function stateLine() {
    var t = Z.todayStr(), k = stateKey();
    if (P.lastLine && P.lastLine.d === t && P.lastLine.key === k && P.lastLine.t) return P.lastLine.t;
    var pk = (k === 'fresh') ? 'greet' : k;   /* 首次进来的场景在 persona 里叫 greet */
    var pool = (D.persona && D.persona[pk]) || null;
    var arr = (pool && pool.length) ? pool : ((D.stateLines && D.stateLines[k]) || (D.stateLines && D.stateLines.noneToday) || []);
    var txt = arr.length ? fillName(arr[Math.floor(Math.random() * arr.length)]) : '';
    P.gapDays = 0;   /* 隔了几天这句话只说一次 */
    P.lastLine = { d: t, key: k, t: txt };
    save();
    return txt;
  }
  /* v3.9.0：房间卡戳一戳。
     原来只有 4/4/4 条，随手点两下就撞；现在六成概率冒一句励志（200 条池），
     剩下四成留小岸自己的反应——全是名言就不像人了。 */
  function tapLine() {
    if (window.ZSB_ACTION && window.ZSB_ACTION.quote && Math.random() < 0.6) {
      var q = window.ZSB_ACTION.quote();
      if (q && q.t) return '「' + q.t + '」' + (q.a ? ' —— ' + q.a : '');
    }
    var L = D.tapLines || {};
    var arr = P.intimacy >= 81 ? L.high : (P.intimacy >= 21 ? L.mid : L.low);
    if (!arr || !arr.length) arr = L.low || ['嗯？'];
    var pool = [], i;
    for (i = 0; i < arr.length; i++) pool.push({ t: String(arr[i]), a: '' });
    var x = (window.ZSB_ACTION && window.ZSB_ACTION.fresh)
      ? window.ZSB_ACTION.fresh(pool, 'tapsay')
      : null;
    return fillName(x ? x.t : arr[Math.floor(Math.random() * arr.length)]);
  }

  /* 每日委托：按日期固定挑一条，达成后才结算，只给一次 */
  function commissionOf(d) {
    if (d.comm && d.comm.id) return d.comm;
    var list = D.commissions || [];
    if (!list.length) return null;
    var s = Z.todayStr(), seed = 7;
    for (var i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) % 99991;
    d.comm = { id: list[seed % list.length].id, done: 0 };
    return d.comm;
  }
  function commissionDef(id) {
    var list = D.commissions || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function commissionOk(id, d) {
    var done = Object.keys(d.tasks || {}).length;
    if (id === 'c45') return (Number(d.min) || 0) >= 45;
    if (id === 'c20') return (Number(d.q) || 0) >= 20;
    if (id === 'cnote') return !!(d.note && String(d.note).trim().length >= 2);
    if (id === 'c2') return done >= 2;
    if (id === 'cwe') return !!(d.tasks && d.tasks.word && d.tasks.read);
    return false;
  }
  function checkCommission() {
    var d = day(Z.todayStr()), c = commissionOf(d);
    if (!c || c.done) return null;
    if (!commissionOk(c.id, d)) return null;
    var def = commissionDef(c.id);
    if (!def) return null;
    c.done = 1;
    var r = finish(def.exp, def.coin, { skipAch: true });
    r.commission = def;
    return r;
  }

  /* ================= 二档：它记得你说过的话 ================= */
  function lastNote() {
    var keys = Object.keys(P.days).sort(), t = Z.todayStr();
    for (var i = keys.length - 1; i >= 0; i--) {
      var k = keys[i];
      if (k >= t) continue;
      var dd = P.days[k];
      if (!dd || !dd.note) continue;
      var n = String(dd.note).trim();
      if (n.length < 2) continue;
      var gap = Z.daysTo(k);
      if (gap !== null && Math.abs(gap) <= 7) return { date: k, note: n };
    }
    return null;
  }
  function memoLine() {
    var m = lastNote();
    if (!m) return null;
    var arr = D.memoLines || [];
    if (!arr.length) return null;
    /* 按日期定句，同一条备注不会每次刷新换说法 */
    var seed = 0, s = m.date;
    for (var i = 0; i < s.length; i++) seed = (seed * 17 + s.charCodeAt(i)) % 997;
    return { date: m.date, note: m.note, line: String(arr[seed % arr.length]).replace(/\{note\}/g, m.note) };
  }

  /* 房间的时段：晚上调暗、傍晚偏暖，台灯只在夜里亮 */
  function phaseOf() {
    var h = new Date().getHours();
    if (h >= 22 || h < 6) return 'night';
    if (h >= 17) return 'dusk';
    return 'day';
  }

  /* ================= 自动经验 ================= */
  function totalQ() {
    var n = 0;
    try {
      ['cs', 'math', 'en'].forEach(function (sub) {
        var box = (S.stats && S.stats[sub]) || {};
        Object.keys(box).forEach(function (ch) {
          n += Math.max(0, Number(box[ch] && box[ch].n) || 0);
        });
      });
    } catch (e) {}
    return n;
  }
  /* 对账：学习分钟和做题数都是主站自己记的，这里只算「比上次多出来多少」，
     再按 1 EXP/分钟、2 EXP/题 折算。每天有上限，防一次性灌满。 */
  function syncAuto(quiet) {
    var got = 0, t = Z.todayStr(), d = day(t);
    try {
      var curM = Math.max(0, Number(S.checkin && S.checkin[t]) || 0);
      var prevM = Math.max(0, Number(d.snapM) || 0);
      if (curM > prevM) {
        var raw = curM - prevM;
        var room = Math.max(0, D.auto.minCap - (d.mExp || 0));
        var add = Math.min(raw * D.auto.perMinute, room);
        if (add > 0) { d.mExp = (d.mExp || 0) + add; got += add; }
        d.snapM = curM;
        d.min = Math.max(Number(d.min) || 0, curM);
      }
      var curQ = totalQ();
      var prevQ = Math.max(0, Number(P.snapQ) || 0);
      if (curQ > prevQ) {
        var rawQ = curQ - prevQ;
        var roomQ = Math.max(0, D.auto.qCap - (d.qExp || 0));
        var addQ = Math.min(rawQ * D.auto.perQuestion, roomQ);
        if (addQ > 0) { d.qExp = (d.qExp || 0) + addQ; got += addQ; }
        d.q = Math.max(Number(d.q) || 0, curQ);
        P.snapQ = curQ;
      }
    } catch (e) {}
    if (got > 0) {
      var before = levelOf(P.exp).lv;
      P.exp += got;
      d.exp = (Number(d.exp) || 0) + got;
      save();
      /* 边学边涨也可能顺手完成「学满 45 分钟」这类委托，就地结算 */
      var cr = checkCommission();
      if (cr) {
        setBubble('委托完成：' + cr.commission.text + '，+' + cr.commission.coin + ' 金币');
        burst();
      }
      paintHome();
      if (!quiet) {
        var now = levelOf(P.exp).lv;
        if (now > before) showReward({ exp: got, coin: 0, lvUp: true, lv: now, title: levelOf(P.exp).title, ach: [] });
      }
    }
    return got;
  }

  /* ================= 打卡结算 ================= */
  function touchStreak() {
    var t = Z.todayStr(), st = P.streak;
    if (st.last === t) return st.cur;
    var y = new Date(); y.setDate(y.getDate() - 1);
    var ys = Z.dstr(y);
    st.cur = (st.last === ys) ? (st.cur + 1) : 1;
    st.last = t;
    if (st.cur > st.best) st.best = st.cur;
    return st.cur;
  }
  function checkAch() {
    var out = [], lv = levelOf(P.exp).lv, dc = dayCount();
    var hasAllTask = false;
    Object.keys(P.days).forEach(function (k) {
      var dd = P.days[k];
      if (dd && dd.tasks && Object.keys(dd.tasks).length >= TASKS.length) hasAllTask = true;
    });
    var maxMin = 0;
    Object.keys(P.days).forEach(function (k) {
      maxMin = Math.max(maxMin, Number(P.days[k] && P.days[k].min) || 0);
    });
    var hit = {
      first: dc >= 1,
      s3: P.streak.cur >= 3, s7: P.streak.cur >= 7, s14: P.streak.cur >= 14,
      s30: P.streak.cur >= 30, s100: P.streak.cur >= 100,
      d10: dc >= 10, d50: dc >= 50, d100: dc >= 100,
      min120: maxMin >= 120, lv5: lv >= 5, lv8: lv >= 8,
      alltask: hasAllTask, coin500: P.earned >= 500
    };
    ACH.forEach(function (a) {
      if (P.ach[a.code] || !hit[a.code]) return;
      P.ach[a.code] = Date.now();
      if (a.coin > 0) { P.coin += a.coin; P.earned += a.coin; }
      out.push(a);
    });
    return out;
  }
  /* 一次打卡的统一出口：经验、金币、连续、亲密度、成就、升级都在这儿算 */
  function finish(exp, coin, opt) {
    opt = opt || {};
    var before = levelOf(P.exp);
    P.exp += Math.max(0, exp | 0);
    P.coin += Math.max(0, coin | 0);
    P.earned += Math.max(0, coin | 0);
    var t = Z.todayStr(), d = day(t);
    d.exp = (Number(d.exp) || 0) + Math.max(0, exp | 0);
    d.coin = (Number(d.coin) || 0) + Math.max(0, coin | 0);

    var streakNow = P.streak.cur;
    if (opt.touch) streakNow = touchStreak();

    if (opt.touch && P.intimacy < 100) P.intimacy = Math.min(100, P.intimacy + 3);

    var ach = opt.skipAch ? [] : checkAch();
    var after = levelOf(P.exp);
    save();
    return {
      exp: Math.max(0, exp | 0), coin: Math.max(0, coin | 0),
      lvUp: after.lv > before.lv, lv: after.lv, title: after.title,
      ach: ach, streak: streakNow, form: formOf(after.lv)
    };
  }
  function bonusForStreak(cur) {
    var b = D.streakBonus[cur];
    if (!b) return 0;
    var d = day(Z.todayStr());
    if (d.bonus === cur) return 0;
    d.bonus = cur;
    return b;
  }

  /* ================= 打卡动作 ================= */
  function doTasks(ids, opt) {
    opt = opt || {};
    var t = Z.todayStr(), d = day(t), gotExp = 0, gotCoin = 0, names = [], i;
    for (i = 0; i < ids.length; i++) {
      var task = taskById(ids[i]);
      if (!task || d.tasks[ids[i]]) continue;
      d.tasks[ids[i]] = 1;
      gotExp += task.exp;
      gotCoin += task.coin;
      names.push(task.name);
    }
    if (!names.length) return null;

    /* 表单里的学习时长：主站当天还没记过分钟才补写，避免和番茄钟重复计 */
    if (opt.min > 0) {
      d.min = Math.max(Number(d.min) || 0, Number(opt.min) || 0);
      try {
        if (!(Number(S.checkin && S.checkin[t]) > 0)) {
          S.checkin[t] = Math.max(0, Math.round(opt.min));
          if (Z.hours && Z.hours.add) Z.hours.add(Math.round(opt.min));
          Z.save();
        }
      } catch (e) {}
    }
    if (opt.q > 0) d.q = Math.max(Number(d.q) || 0, Number(opt.q) || 0);
    if (opt.note) {
      d.note = String(opt.note).slice(0, 60);
    }

    var bonus = bonusForStreak(P.streak.last === t ? P.streak.cur : P.streak.cur + 1);
    var wasCold = isCold();
    var res = finish(gotExp + bonus, gotCoin, { touch: true });
    res.tasks = names;

    /* 全清奖励：只在第一次全清那天给一次 */
    if (Object.keys(d.tasks).length >= TASKS.length && !d.allDone) {
      d.allDone = 1;
      var extra = finish(0, 0, { skipAch: true });
      res.ach = res.ach.concat(checkAch());
      save();
    }
    /* 每日委托：这次打卡刚好满足条件，奖励并进同一个弹窗，不另开一次 */
    var cr = checkCommission();
    if (cr) {
      res.exp += cr.exp; res.coin += cr.coin;
      res.commission = cr.commission;
      res.lvUp = cr.lvUp || res.lvUp;
      res.lv = cr.lv; res.title = cr.title;
      res.ach = (res.ach || []).concat(cr.ach || []);
    }
    /* 断签后补上第一天，不训人，但要说一句 */
    res.line = wasCold ? '回来了就好。今天算第一天。' : pickLine('succeed');
    return res;
  }
  function pickLine(kind) {
    /* v3.2.0：persona 是大池（每场景 75 条），优先用；没有这个场景再回落旧池 */
    var big = D.persona && D.persona[kind];
    var arr = (big && big.length) ? big : (LINES[kind] || LINES.tap);
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* ================= 首页卡 ================= */
  function formSrc() {
    /* v3.12.0：衣柜里选了服装就用服装图，没选还是走三档形态 */
    try { if (window.ZSB_PET2) { var w = window.ZSB_PET2.wearSrc(); if (w) return w; } } catch (e) {}
    return 'assets/pet/' + formOf(levelOf(P.exp).lv).key + '.webp';
  }

  /* ---------- v3.12.0 场景 / 换装 ---------- */
  function roomSrc() {
    try { if (window.ZSB_PET2) return window.ZSB_PET2.bgSrc(); } catch (e) {}
    return 'assets/pet/room.jpg';
  }
  function roomName() {
    try { if (window.ZSB_PET2) return window.ZSB_PET2.bgName(); } catch (e) {}
    return '学习房间';
  }
  /* 立绘外面必须套一个固定 3:4 的框，配饰才能按百分比贴到脸上；
     PET2 没加载时回落到老的单张 img，别整页没角色 */
  function spriteHTML(lv) {
    var cls = formClass(lv);
    var plain = '<img class="pet-sprite ' + cls + '" id="pet-sprite" src="' + formSrc() +
      '" alt="' + Z.esc(petName()) + '" draggable="false">';
    if (!window.ZSB_PET2) return plain;
    /* 没穿衣服就走老图：三档形态是竖长的，硬塞进 3:4 框会显得很瘦 */
    try { if (!window.ZSB_PET2.wearSrc()) return plain; } catch (e) { return plain; }
    var acc = '';
    try { acc = window.ZSB_PET2.accHTML('p2-acc'); } catch (e) { acc = ''; }
    return '<div class="p2-dress ' + cls + '" id="pet-sprite">' +
      '<img class="p2-body" src="' + formSrc() + '" alt="' + Z.esc(petName()) + '" draggable="false">' +
      acc + '</div>';
  }
  function giftHTML() {
    try { if (window.ZSB_PET2) return window.ZSB_PET2.giftHTML(); } catch (e) {}
    return '';
  }
  /* 幼体、少年、上岸三档的站位和大小不一样：幼体是只小团子，
     不能画得比「我」还高，否则比例一眼假 */
  function formClass(lv) { return lv >= 6 ? 'f3' : (lv >= 3 ? 'f2' : 'f1'); }

  function questHtml() {
    var d = day(Z.todayStr()), out = '';
    TASKS.forEach(function (t) {
      var done = !!d.tasks[t.id];
      out += '<li class="pq-item' + (done ? ' done' : '') + '" data-pet-act="task" data-id="' + t.id + '">' +
        '<span class="pq-ico">' + t.ico + '</span>' +
        '<span class="pq-txt"><b>' + t.name + '</b><em>' + t.goal + '</em></span>' +
        '<span class="pq-exp">+' + t.exp + '</span>' +
        '<span class="pq-tick">✓</span>' +
        '</li>';
    });
    return out;
  }
  function homeHtml() {
    var L = levelOf(P.exp), f = formOf(L.lv), d = day(Z.todayStr());
    var done = Object.keys(d.tasks || {}).length;
    var tip = stateLine();
    var cd = commissionOf(d), cdef = cd ? commissionDef(cd.id) : null;
    var commHtml = cdef ? ('<div class="pet-comm' + (cd.done ? ' done' : '') + '" id="pet-comm">' +
      '<span class="pc-tag">今日委托</span>' +
      '<span class="pc-txt">' + Z.esc(cdef.text) + '</span>' +
      '<span class="pc-rew">+' + cdef.coin + ' 🪙</span></div>') : '';
    var mm = memoLine();
    /* 便签只在「今天还没动手」时出现：一旦开始，就轮到你做事了 */
    var memoHtml2 = (mm && done === 0) ? ('<div class="pet-memo" id="pet-memo" data-pet-act="goPet">' +
      '<b>记得</b><span>' + Z.esc(mm.line) + '</span></div>') : '';
    var brief = '';
    try { if (window.ZSB_REMIND) brief = window.ZSB_REMIND.briefHtml(); } catch (e) {}
    return brief + '' +
      '<section class="pet-card" id="pet-card">' +
        '<div class="pet-head">' +
          '<div class="pet-id">' +
            '<span class="pet-face"><img src="' + formSrc() + '" alt="' + Z.esc(petName()) + '"></span>' +
            '<span class="pet-name"><b>' + Z.esc(petName()) + '</b>' +
              '<em>Lv.' + L.lv + ' · ' + L.title + '</em></span>' +
          '</div>' +
          '<div class="pet-chips">' +
            '<span class="pet-chip fire">🔥 连续 <b id="pet-streak">' + P.streak.cur + '</b> 天</span>' +
            '<span class="pet-chip coin">🪙 <b id="pet-coin">' + P.coin + '</b></span>' +
            '<span class="pet-chip heart">💗 <b id="pet-intimacy">' + P.intimacy + '</b></span>' +
          '</div>' +
        '</div>' +

        '<div class="pet-stage ph-' + phaseOf() + '" id="pet-stage">' +
          '<img class="pet-room" src="' + roomSrc() + '" alt="学习房间" draggable="false">' +
          '<span class="pet-lamp"></span>' +
          '<span class="pet-tag">' + Z.esc(roomName()) + '</span>' +
          spriteHTML(L.lv) +
          '<img class="pet-me" src="assets/pet/me.webp" alt="我" draggable="false">' +
          giftHTML() +
          '<span class="pet-shadow"></span>' +
          '<div class="pet-bubble" id="pet-bubble">' + Z.esc(tip) + '</div>' +
          '<button class="pet-hit" type="button" data-pet-act="tap" aria-label="和小岸说句话"></button>' +
        '</div>' +

        '<div class="pet-exp">' +
          '<div class="pet-exp-top"><span>EXP</span>' +
            '<b id="pet-exp-num">' + P.exp + (L.isMax ? ' · 已满级' : ' / ' + L.to) + '</b></div>' +
          '<div class="pet-exp-bar"><i id="pet-exp-fill" style="width:' + L.pct + '%"></i></div>' +
        '</div>' +

        '<div class="pet-quest">' +
          '<div class="pet-quest-head"><b>今日任务</b>' +
            '<span id="pet-quest-count">' + done + '/' + TASKS.length + ' · 今天 <b id="pet-today-min">' + (d.min || (S.checkin && S.checkin[Z.todayStr()]) || 0) + '</b> 分钟</span></div>' +
          commHtml +
          '<ul class="pet-quest-list" id="pet-quest-list">' + questHtml() + '</ul>' +
        '</div>' +

        memoHtml2 +

        '<div class="pet-actions">' +
          '<button class="btn primary pet-go" type="button" data-pet-act="checkin">立即打卡</button>' +
          '<a class="btn ghost pet-more" href="#/pet">看成长 →</a>' +
        '</div>' +
      '</section>';
  }

  /* 只改数字，不整块重绘，避免学习时页面跳动 */
  function paintHome() {
    var L = levelOf(P.exp), d = day(Z.todayStr());
    var el;
    el = document.getElementById('pet-exp-fill'); if (el) el.style.width = L.pct + '%';
    el = document.getElementById('pet-exp-num');
    if (el) el.textContent = P.exp + (L.isMax ? ' · 已满级' : ' / ' + L.to);
    el = document.getElementById('pet-coin'); if (el) el.textContent = P.coin;
    el = document.getElementById('pet-intimacy'); if (el) el.textContent = P.intimacy;
    el = document.getElementById('pet-streak'); if (el) el.textContent = P.streak.cur;
    el = document.getElementById('pet-quest-count');
    if (el) el.innerHTML = Object.keys(d.tasks || {}).length + '/' + TASKS.length +
      ' · 今天 <b>' + ((d.min || 0) || 0) + '</b> 分钟';
    el = document.getElementById('pet-sprite');
    if (el) { el.src = formSrc(); el.className = 'pet-sprite ' + formClass(L.lv); }
    el = document.querySelector('.pet-face img'); if (el) el.src = formSrc();
    /* 委托做成没做成，就地改样式；便签在开始做事后收起 */
    el = document.getElementById('pet-comm');
    if (el) el.classList.toggle('done', !!(d.comm && d.comm.done));
    el = document.getElementById('pet-memo');
    if (el && Object.keys(d.tasks || {}).length > 0 && el.parentNode) el.parentNode.removeChild(el);
    /* 任务行的勾选状态就地改，不重建列表——重建会把动画和滚动位置弄丢 */
    var items = document.querySelectorAll('.pq-item');
    for (var i = 0; i < items.length; i++) {
      var id = items[i].getAttribute('data-id');
      if (id) items[i].classList.toggle('done', !!d.tasks[id]);
    }
  }
  function setBubble(text) {
    var b = document.getElementById('pet-bubble');
    if (!b) return;
    b.textContent = text;
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
  }
  function cssVar(node, k, v) {
    if (!node || !node.style) return;
    if (typeof node.style.setProperty === 'function') node.style.setProperty(k, v);
    else node.style[k] = v;   /* 冒烟测试的假 DOM 只认直接赋值 */
  }
  function burst() {
    var stage = document.getElementById('pet-stage');
    if (!stage) return;
    for (var i = 0; i < 12; i++) {
      var s = document.createElement('i');
      s.className = 'pet-particle';
      s.style.left = (30 + Math.random() * 40) + '%';
      s.style.top = (46 + Math.random() * 16) + '%';
      cssVar(s, '--dx', (Math.random() * 160 - 80).toFixed(0) + 'px');
      cssVar(s, '--dy', (-60 - Math.random() * 90).toFixed(0) + 'px');
      s.style.animationDelay = (Math.random() * 0.18).toFixed(2) + 's';
      stage.appendChild(s);
      (function (node) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 1400); })(s);
    }
  }

  /* ================= 弹窗：打卡表单 / 奖励 ================= */
  function closeModal() {
    var m = document.getElementById('pet-modal');
    if (m && m.parentNode) m.parentNode.removeChild(m);
  }
  function openSheet() {
    closeModal();
    var d = day(Z.todayStr()), picks = '';
    TASKS.forEach(function (t) {
      picks += '<button class="pk' + (d.tasks[t.id] ? ' on' : '') + '" type="button" data-pet-act="pick" data-id="' + t.id + '">' +
        '<span>' + t.ico + '</span>' + t.name + '</button>';
    });
    var html = '' +
      '<div class="pet-modal" id="pet-modal">' +
        '<div class="pet-mask" data-pet-act="close"></div>' +
        '<div class="pet-sheet">' +
          '<div class="ps-head"><b>今天学了什么</b><button type="button" class="ps-x" data-pet-act="close">×</button></div>' +
          '<p class="ps-tip">选任务，填时长，我记进小屋。已经打过的会自动跳过。</p>' +
          '<div class="ps-picks" id="ps-picks">' + picks + '</div>' +
          '<div class="ps-row"><label>学习时长</label>' +
            '<input id="ps-min" class="input" type="number" min="0" max="600" placeholder="分钟">' +
            '<span>分钟</span></div>' +
          '<div class="ps-row"><label>刷题数量</label>' +
            '<input id="ps-q" class="input" type="number" min="0" max="500" placeholder="道">' +
            '<span>道</span></div>' +
          '<div class="ps-row"><label>备注</label>' +
            '<input id="ps-note" class="input" type="text" maxlength="30" placeholder="今天卡在哪了（可不填）"></div>' +
          '<button class="btn primary ps-submit" type="button" data-pet-act="submit">完成打卡</button>' +
        '</div>' +
      '</div>';
    var box = document.createElement('div');
    box.innerHTML = html;
    document.body.appendChild(box.firstChild);
    var first = document.querySelector('#ps-picks .pk');
    if (first) first.classList.add('cur');
  }
  function submitSheet() {
    var picks = [], nodes = document.querySelectorAll('#ps-picks .pk');
    for (var i = 0; i < nodes.length; i++) if (nodes[i].classList.contains('cur')) picks.push(nodes[i].getAttribute('data-id'));
    if (!picks.length) { Z.toast('先选一个任务'); return; }
    var minEl = document.getElementById('ps-min'), qEl = document.getElementById('ps-q'), noteEl = document.getElementById('ps-note');
    var res = doTasks(picks, {
      min: minEl ? Math.max(0, Math.min(600, Number(minEl.value) || 0)) : 0,
      q: qEl ? Math.max(0, Math.min(500, Number(qEl.value) || 0)) : 0,
      note: noteEl ? noteEl.value : ''
    });
    closeModal();
    if (!res) { Z.toast('这些任务今天已经记过了'); return; }
    burst();
    setBubble(res.line);
    paintHome();
    showReward(res);
  }
  function showReward(res) {
    closeModal();
    if (res.lvUp) setBubble(pickLine('levelup'));
    var head = res.lvUp ? '升到 Lv.' + res.lv + ' · ' + res.title : '打卡成功';
    var achHtml = '';
    if (res.ach && res.ach.length) {
      achHtml = '<div class="pm-ach"><b>解锁成就</b>' + res.ach.map(function (a) {
        return '<span>🏅 ' + a.name + (a.coin ? ' <i>+' + a.coin + '</i>' : '') + '</span>';
      }).join('') + '</div>';
    }
    var commHtml = res.commission ? ('<div class="pr-comm">🎯 委托完成 · ' + Z.esc(res.commission.text) +
      ' <i>+' + res.commission.coin + ' 金币</i></div>') : '';
    /* 升级不再只给一句，给三句小对话，像角色真的在跟你说话 */
    var talk = null;
    if (res.lvUp) {
      var TL = D.talks || {};
      talk = TL[res.lv] || TL.default || null;
    }
    var talkHtml = '';
    if (talk && talk.length) {
      talkHtml = '<div class="pr-talk">' + talk.map(function (s, i) {
        return '<p style="animation-delay:' + (0.12 + i * 0.35).toFixed(2) + 's">' + Z.esc(s) + '</p>';
      }).join('') + '</div>';
    }
    var line = res.line || (res.lvUp ? pickLine('levelup') : pickLine('succeed'));
    var html = '' +
      '<div class="pet-modal" id="pet-modal">' +
        '<div class="pet-mask" data-pet-act="close"></div>' +
        '<div class="pet-reward">' +
          '<div class="pr-ico">' + (res.lvUp ? '🌟' : '📖') + '</div>' +
          '<p class="pr-eyebrow">' + (res.lvUp ? '成长了' : '记上了') + '</p>' +
          '<h3>' + head + '</h3>' +
          '<div class="pr-gain">' +
            '<span>+<b>' + res.exp + '</b> EXP</span>' +
            '<span>+<b>' + res.coin + '</b> 金币</span>' +
            (res.streak ? '<span>连续 <b>' + res.streak + '</b> 天</span>' : '') +
          '</div>' +
          achHtml + commHtml +
          (talkHtml || ('<p class="pr-line">「' + Z.esc(line) + '」</p>')) +
          '<button class="btn primary" type="button" data-pet-act="close">收下</button>' +
        '</div>' +
      '</div>';
    var box = document.createElement('div');
    box.innerHTML = html;
    document.body.appendChild(box.firstChild);
  }

  /* ================= 成长页 ================= */
  function calHtml() {
    var out = '', today = new Date();
    for (var i = 29; i >= 0; i--) {
      var d = new Date(); d.setDate(today.getDate() - i);
      var k = Z.dstr(d), dd = P.days[k];
      var lvl = 0;
      if (dd) {
        var m = Number(dd.min) || 0;
        lvl = m >= 120 ? 3 : (m >= 45 ? 2 : (m > 0 || Object.keys(dd.tasks || {}).length ? 1 : 0));
      }
      out += '<i class="cal-d l' + lvl + '" title="' + k + '"></i>';
    }
    return out;
  }
  function achHtml() {
    return ACH.map(function (a) {
      var on = !!P.ach[a.code];
      return '<div class="ach-i' + (on ? ' on' : '') + '">' +
        '<span class="ach-ico">' + (on ? '🏅' : '🔒') + '</span>' +
        '<b>' + a.name + '</b><em>' + a.desc + '</em></div>';
    }).join('');
  }
  function formsHtml() {
    var lv = levelOf(P.exp).lv;
    return D.forms.map(function (f) {
      var on = lv >= f.minLv;
      return '<div class="form-i' + (on ? ' on' : '') + '">' +
        '<img src="assets/pet/' + f.key + '.webp" alt="' + f.tag + '">' +
        '<b>' + f.tag + '</b><em>' + (on ? f.desc : 'Lv.' + f.minLv + ' 解锁') + '</em></div>';
    }).join('');
  }
  /* 成长页的「小岸记得」：把你写过的备注按时间倒序列出来，证明它真的在听 */
  function memoListHtml() {
    var keys = Object.keys(P.days).sort().reverse(), out = '', n = 0;
    for (var i = 0; i < keys.length && n < 5; i++) {
      var k = keys[i], dd = P.days[k];
      if (!dd || !dd.note) continue;
      var txt = String(dd.note).trim();
      if (txt.length < 2) continue;
      n++;
      out += '<li><b>' + k.slice(5) + '</b><span>' + Z.esc(txt) + '</span></li>';
    }
    if (!out) out = '<li class="empty">还没有。下次打卡时在备注里写一句，我会记住。</li>';
    return '<ul class="pg-memo">' + out + '</ul>';
  }
  function tabBar(cur) {
    var tabs = [
      { id: 'room', name: '小屋', href: '#/pet' },
      /* v3.12.0：衣柜和回忆册各单开一页，一个小屋塞不下 */
      { id: 'closet', name: '衣橱', href: '#/pet/closet' },
      { id: 'diary', name: '复盘', href: '#/pet/diary' },
      { id: 'memo', name: '回忆', href: '#/pet/memo' },
      { id: 'remind', name: '提醒', href: '#/pet/remind' },
      /* v3.8.0：小岸主动发来的话，也放这儿。未读数由 petmsg.js 自己标。 */
      { id: 'messages', name: '消息', href: '#/pet/messages' }
    ];
    var h = '<nav class="pet-tabs" role="tablist">';
    tabs.forEach(function (t) {
      /* 消息 tab 上有未读就点一个红点。unread() 自己带缓存，不会每帧都读盘 */
      var dot = '';
      if (t.id === 'messages' && window.ZSB_PETMSG) {
        try { if (window.ZSB_PETMSG.unread() > 0) dot = '<i class="pet-dot"></i>'; } catch (e) {}
      }
      h += '<a href="' + t.href + '" class="pet-tab' + (t.id === cur ? ' on' : '') + '" role="tab" data-pet-tab="' + t.id + '">' + t.name + dot + '</a>';
    });
    return h + '</nav>';
  }

  function viewPet(view, arg) {
    reloadIfChanged();
    var tab = (arg === 'diary' || arg === 'remind' || arg === 'messages' ||
               arg === 'closet' || arg === 'memo') ? arg : 'room';

    /* v3.12.0：衣橱 / 回忆册，渲染不了就回落到小屋 */
    if ((tab === 'closet' || tab === 'memo') && window.ZSB_PET2) {
      try {
        view.innerHTML = tabBar(tab) + '<section class="pet-grow">' +
          (tab === 'closet' ? window.ZSB_PET2.closetHTML() : window.ZSB_PET2.memoHTML()) +
          '</section>';
        Z.renderMath(view);
        window.ZSB_PET2.bind(view);
        return;
      } catch (e) {}
    }

    /* 复盘 / 提醒 / 消息是独立页，各自渲染；任一模块挂了都回落到小屋，别让整页白屏 */
    if (tab === 'messages' && window.ZSB_PETMSG) {
      try {
        view.innerHTML = tabBar(tab) + '<section class="pet-grow">' + window.ZSB_PETMSG.view() + '</section>';
        Z.renderMath(view);
        window.ZSB_PETMSG.bind(view);
        return;
      } catch (e) {}
    }
    if (tab === 'diary' && window.ZSB_DIARY) {
      try {
        view.innerHTML = tabBar(tab) + '<section class="pet-grow">' + window.ZSB_DIARY.view() + '</section>';
        Z.renderMath(view);
        return;
      } catch (e) {}
    }
    if (tab === 'remind' && window.ZSB_REMIND) {
      try {
        view.innerHTML = tabBar(tab) + '<section class="pet-grow">' + window.ZSB_REMIND.view() + '</section>';
        Z.renderMath(view);
        return;
      } catch (e) {}
    }

    var L = levelOf(P.exp), f = formOf(L.lv);
    var totalMin = 0, totalQn = 0;
    Object.keys(P.days).forEach(function (k) {
      totalMin += Number(P.days[k] && P.days[k].min) || 0;
      totalQn += Number(P.days[k] && P.days[k].q) || 0;
    });
    var d0 = day(Z.todayStr());
    var todayDone = Object.keys(d0.tasks || {}).length;
    var todayMin = Number(d0.min) || 0;
    var todayExp = (Number(d0.mExp) || 0) + (Number(d0.qExp) || 0);
    var todayPct = Math.min(100, Math.round(todayDone / Math.max(1, D.tasks.length) * 100));
    /* v3.2.0 每日简报：小屋页的第一屏就该看见倒计时和昨天的账。
       之前加在了 homeHtml() 里，但 viewPet 走的是自己拼的这条路，所以一直没显示。 */
    var briefHtml = '';
    try { if (window.ZSB_REMIND) briefHtml = window.ZSB_REMIND.briefHtml(); } catch (e) { briefHtml = ''; }

    /* v3.6.0：场景（清晨 / 白天 / 夜里 / 深夜 + 冲刺 / 连打 / 断签）挂在 hero 上，
       背景、名字、台词都跟着变。判定逻辑在 js/scene.js，这里只负责画。 */
    var SC = (window.ZSB_SCENE && window.ZSB_SCENE.of)
      ? window.ZSB_SCENE.of(P)
      : { id: 'day', name: '白天', tip: '', line: '' };
    /* v3.12.0：场景事件（升级 / 连打 / 断签回来 / 考前百天 / 凌晨）只说一次，
       睡前一句到点就把整页压成一句话，别在半夜还铺一堆卡片 */
    var p2ev = '', p2night = '';
    if (window.ZSB_PET2) {
      try { p2ev = window.ZSB_PET2.evHTML(); } catch (e) { p2ev = ''; }
      try {
        if (window.ZSB_PET2.isNight()) {
          p2night = '<div class="p2-night"><p>「' + Z.esc(window.ZSB_PET2.nightLine()) + '」</p>' +
            '<a class="p2-btn ghost" href="#/home">去首页收个尾</a></div>';
        }
      } catch (e) { p2night = ''; }
    }
    var html = tabBar('room') + briefHtml + p2ev + p2night + '' +
      '<section class="pet-grow">' +
        '<div class="pg-hero sc-' + SC.id + '">' +
          '<div class="pg-glow"></div>' +
          /* v3.12.0：穿了衣服才套 3:4 框，配饰才能贴准；没穿就走回老的单张大图 */
          (function () {
            var dressed = false;
            try { dressed = !!(window.ZSB_PET2 && window.ZSB_PET2.wearSrc()); } catch (e) { dressed = false; }
            if (!dressed) {
              return '<img class="pg-sprite" id="pg-sprite" src="' + formSrc() + '" alt="' + Z.esc(petName()) + '">';
            }
            var acc = '';
            try { acc = window.ZSB_PET2.accHTML('p2-acc'); } catch (e) { acc = ''; }
            return '<div class="p2-heroimg" id="pg-sprite">' +
              '<img class="p2-body" src="' + formSrc() + '" alt="' + Z.esc(petName()) + '">' + acc + '</div>';
          })() +
          '<div class="pg-meta">' +
            '<p class="eyebrow">' + Z.esc(roomName()) + ' · 学习小屋</p>' +
            '<h1>' + Z.esc(petName()) + ' · ' + f.tag + '</h1>' +
            '<p class="pg-desc">' + f.desc + '</p>' +
            '<div class="pg-badges">' +
              '<span class="pet-chip">Lv.' + L.lv + ' ' + L.title + '</span>' +
              '<span class="pet-chip">💗 ' + P.intimacy + ' · ' + intimacyTag() + '</span>' +
              '<span class="pet-chip">🔥 连续 ' + P.streak.cur + ' 天（最长 ' + P.streak.best + '）</span>' +
            '</div>' +
            (SC.line ? '<p class="pg-scene-say" id="pg-say">「' + Z.esc(SC.line) + '」</p>' : '') +
          '</div>' +
          '<div class="pg-today">' +
            '<div class="pg-ring" style="--p:' + todayPct + '">' +
              '<b>' + todayDone + '/' + D.tasks.length + '</b><em>今日任务</em>' +
            '</div>' +
            '<ul class="pg-today-li">' +
              '<li><b>' + todayMin + '</b><em>今日分钟</em></li>' +
              '<li><b>+' + todayExp + '</b><em>今日 EXP</em></li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
        (window.ZSB_ACTION ? window.ZSB_ACTION.html() : '') +

        /* v3.12.0：聊两句 / 她出题 / 她的日记三块，都挂在动作条下面。
           v3.13.0 起白噪音整块下线（见 _tools/backup/noise-removed-v3130.js） */
        (function () {
          if (!window.ZSB_PET2) return '';
          var out = '';
          try { out += window.ZSB_PET2.chatHTML(); } catch (e) {}
          try { out += window.ZSB_PET2.quizCardHTML(); } catch (e) {}
          try { out += window.ZSB_PET2.diaryHTML(); } catch (e) {}
          return out;
        })() +

        '<div class="pg-grid">' +
          '<div class="panel pg-panel">' +
            '<div class="panel-head"><h2>等级</h2><span class="hint">' + P.exp + ' EXP</span></div>' +
            '<div class="bar"><i style="width:' + L.pct + '%"></i></div>' +
            '<p class="pg-note">' + (L.isMax ? '已经满级，剩下的路靠你自己走了。' :
              '还差 ' + Math.max(0, L.to - P.exp) + ' EXP 升到 Lv.' + (L.lv + 1) + '「' + (L.next ? L.next.title : '') + '」。') + '</p>' +
          '</div>' +
          '<div class="panel pg-panel">' +
            '<div class="panel-head"><h2>亲密度</h2><span class="hint">' + intimacyTag() + '</span></div>' +
            '<div class="bar"><i style="width:' + P.intimacy + '%;background:#d98ba0"></i></div>' +
            '<p class="pg-note">每次打卡 +3，每天最多 +15。攒到 81 会解锁更放松的说话方式。</p>' +
          '</div>' +
          '<div class="panel pg-panel">' +
            '<div class="panel-head"><h2>账本</h2><span class="hint">只在本机</span></div>' +
            '<ul class="pg-stats">' +
              '<li><b>' + dayCount() + '</b><em>累计打卡天数</em></li>' +
              '<li><b>' + Math.round(totalMin) + '</b><em>累计学习分钟</em></li>' +
              '<li><b>' + totalQn + '</b><em>累计做题（含主站）</em></li>' +
              '<li><b>' + P.coin + '</b><em>现有金币</em></li>' +
            '</ul>' +
          '</div>' +
        '</div>' +

        '<section class="panel pg-wide">' +
          '<div class="panel-head"><h2>成长形态</h2><span class="hint">Lv.3 / Lv.6 各换一次</span></div>' +
          '<div class="pg-forms">' + formsHtml() + '</div>' +
        '</section>' +

        '<section class="panel pg-wide">' +
          '<div class="panel-head"><h2>最近 30 天</h2><span class="hint">深色 = 学得久</span></div>' +
          '<div class="pg-cal">' + calHtml() + '</div>' +
        '</section>' +

        '<section class="panel pg-wide">' +
          '<div class="panel-head"><h2>小岸记得</h2><span class="hint">最近 5 条备注</span></div>' +
          memoListHtml() +
        '</section>' +

        '<section class="panel pg-wide">' +
          '<div class="panel-head"><h2>成就</h2><span class="hint">' + Object.keys(P.ach).length + ' / ' + ACH.length + '</span></div>' +
          '<div class="pg-ach">' + achHtml() + '</div>' +
        '</section>' +

        '<section class="panel pg-wide">' +
          '<div class="panel-head"><h2>小屋设置</h2><span class="hint">只存在这台设备</span></div>' +
          '<div class="pg-set">' +
            '<label>TA 的名字</label>' +
            '<input class="input" id="pg-name" maxlength="' + D.nameMax + '" value="' + Z.esc(petName()) + '">' +
            '<button class="btn" type="button" data-pet-act="rename">改名</button>' +
            '<span class="pg-sep"></span>' +
            '<button class="btn ghost" type="button" data-pet-act="export">导出小屋数据</button>' +
            '<button class="btn ghost" type="button" data-pet-act="reset">重新养一只</button>' +
          '</div>' +
          '<p class="pg-note">重新养会把经验、金币、连续天数清空，打卡记录一起删掉；主站的错题和进度不受影响。</p>' +
        '</section>' +
      '</section>';
    view.innerHTML = html;
    Z.renderMath(view);
    /* v3.12.0：衣橱 / 聊天 / 出题 / 日记这些新块的点击都在 PET2 里代理 */
    try { if (window.ZSB_PET2) window.ZSB_PET2.bind(view); } catch (e) {}
    /* v3.6.0：让她主动说句话。延后一点，等 DOM 挂好再弹。 */
    if (window.ZSB_SCHED) {
      setTimeout(function () { try { window.ZSB_SCHED.check(); } catch (e) {} }, 600);
    }
  }

  /* ================= 事件 ================= */
  function onAct(e) {
    var el = e.target;

    /* v3.2.0：复盘页（data-dg）和提醒页（data-rm）的按钮先接管，避免和 data-pet-act 抢 */
    var g = el;
    while (g && g !== document && !(g.getAttribute && (g.getAttribute('data-dg') || g.getAttribute('data-rm') || g.getAttribute('data-rm-act')))) g = g.parentNode;
    if (g && g !== document && g.getAttribute) {
      var dg = g.getAttribute('data-dg');
      if (dg && window.ZSB_DIARY && window.ZSB_DIARY.onAct(dg, g)) return;
      var rm = g.getAttribute('data-rm');
      if (rm && window.ZSB_REMIND && window.ZSB_REMIND.onAct(rm, g)) return;
      var rma = g.getAttribute('data-rm-act');
      if (rma && window.ZSB_REMIND && window.ZSB_REMIND.onAct(rma, g)) return;
    }

    while (el && el !== document && !(el.getAttribute && el.getAttribute('data-pet-act'))) el = el.parentNode;
    if (!el || el === document || !el.getAttribute) return;
    var act = el.getAttribute('data-pet-act');
    if (!act) return;

    /* v3.6.0：动作菜单。冷却和数值由 action.js 自己管，这里只转发。
       不重绘整页——重绘会把刚说出口的那句话冲掉。 */
    if (act.indexOf('pa-') === 0 && window.ZSB_ACTION) {
      if (window.ZSB_ACTION.act(act, el)) return;
    }

    if (act === 'tap') {
      /* v3.13.0：捏一下要出声。合成在 pet2.js 里，现场生成，不加音频文件 */
      try { if (window.ZSB_PET2 && window.ZSB_PET2.squeak) window.ZSB_PET2.squeak(); } catch (e) {}
      /* 戳一下亲密度 +1，每天只算一次，防止刷 */
      var td = day(Z.todayStr());
      if (!td.tap) {
        td.tap = 1;
        if (P.intimacy < 100) P.intimacy = Math.min(100, P.intimacy + 1);
        save();
        paintHome();
      }
      setBubble(tapLine());
      var sp = document.getElementById('pet-sprite');
      if (sp) {
        sp.classList.remove('bounce');
        void sp.offsetWidth;
        sp.classList.add('bounce');
        setTimeout(function () { sp.classList.remove('bounce'); }, 780);
      }
      return;
    }
    if (act === 'goPet') { location.hash = '#/pet'; return; }
    if (act === 'goDiary') { location.hash = '#/pet/diary'; return; }
    if (act === 'checkin') { openSheet(); return; }
    if (act === 'close') { closeModal(); return; }
    if (act === 'pick') {
      el.classList.toggle('cur');
      return;
    }
    if (act === 'submit') { submitSheet(); return; }
    if (act === 'task') {
      var id = el.getAttribute('data-id');
      var res = doTasks([id], {});
      if (!res) { Z.toast('这个今天已经记过了'); return; }
      burst(); setBubble(res.line); paintHome(); showReward(res);
      return;
    }
    if (act === 'rename') {
      var inp = document.getElementById('pg-name');
      var v = inp ? String(inp.value || '').replace(/\s+/g, '').slice(0, D.nameMax) : '';
      if (!v) { Z.toast('名字不能空着'); return; }
      P.name = v; save();
      Z.toast('以后就叫「' + v + '」了');
      Z.render();
      return;
    }
    if (act === 'export') {
      try {
        var blob = new Blob([JSON.stringify({ app: '升本工坊', kind: 'pet', at: new Date().toISOString(), data: P }, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = '小岸-' + Z.todayStr() + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
        Z.toast('已导出小屋数据');
      } catch (err) { Z.toast('导出失败，换个浏览器试试'); }
      return;
    }
    if (act === 'reset') {
      if (!window.confirm('确定重新养一只？经验、金币、连续天数都会清零。')) return;
      P = blank(); save(); Z.toast('小屋重新开始了'); Z.render();
      return;
    }
  }

  /* ================= 挂载 ================= */
  var origHome = Z.ROUTES.home;
  Z.ROUTES.home = function (view, arg) {
    origHome(view, arg);
    try {
      reloadIfChanged();
      syncAuto(true);
      /* 在首页最前面插房间卡。不能用「card + view.innerHTML」整块重写：
         那会把 app.js 才绑好的计划勾选、删除、添加监听器全丢掉（v2.2 回归会挂）。
         真浏览器走 insertAdjacentHTML；假 DOM 没有这个方法，就用一个容器插到最前。 */
      var card = homeHtml();
      if (typeof view.insertAdjacentHTML === 'function') {
        view.insertAdjacentHTML('afterbegin', card);
      } else {
        var box = document.createElement('div');
        box.className = 'pet-home-wrap';
        box.innerHTML = card;
        if (view.firstChild) view.insertBefore(box, view.firstChild); else view.appendChild(box);
      }
    } catch (e) {}
  };
  Z.ROUTES.pet = viewPet;

  document.addEventListener('click', onAct, false);

  /* v3.2.0：提醒轮询、安静时段、打开补漏 */
  try { if (window.ZSB_REMIND && window.ZSB_REMIND.init) window.ZSB_REMIND.init(); } catch (e) {}

  /* 页面开着学习时，主站记的分钟/题数要能实时反映到小屋 */
  try {
    setInterval(function () {
      if (document.hidden) return;
      if (Z.cur && Z.cur() !== 'home' && Z.cur() !== 'pet') return;
      syncAuto(true);
    }, D.auto.checkInterval);
  } catch (e) {}

  /* 久未打开：隔了三天以上，先叹一句 */
  try {
    if (P.lastOpen) {
      var gap = Z.daysTo(P.lastOpen);
      if (gap !== null) {
        P.gapDays = Math.abs(gap);
        if (P.gapDays >= 3) setTimeout(function () { setBubble(pickLine('idle')); }, 1200);
      }
    }
    P.lastOpen = Z.todayStr();
    /* 断签：扣 2 点亲密度，一天只扣一次，不叠加惩罚 */
    if (isCold() && P.coldAt !== Z.todayStr()) {
      P.coldAt = Z.todayStr();
      P.intimacy = Math.max(0, P.intimacy - 2);
      if (P.lastLine) P.lastLine.key = '';   /* 逼它重新挑一句冷话 */
    }
    save();
  } catch (e) {}

  /* app.js 在 pet.js 之前就执行过 render()，那会儿 ROUTES.pet 还不存在，
     所以直接开 #/pet 会先被画成首页。这里补一次重渲染。
     首页同理：第一屏就该有小屋，不能等用户切一次路由才出现。 */
  /* 先把接口挂出去，再重渲染。
     顺序反了会出这个问题：render() 里问 window.ZSB_PET 要小屋数据，
     那一刻还是 undefined，于是首屏简报空白、提醒页显示「小屋数据还没想起来」。 */
  window.ZSB_PET = {
    get: function () { return P; },
    save: save,
    refresh: function () { syncAuto(true); paintHome(); },
    reward: showReward,
    bubble: setBubble
  };

  try {
    var h = location.hash || '';
    if (h === '' || h === '#/' || h === '#/home' || /^#\/?pet(\/|$)/.test(h)) Z.render();
  } catch (e) {}
})();
