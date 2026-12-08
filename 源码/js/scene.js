/* 升本工坊 v3.6.0 · 小屋场景
   ------------------------------------------------------------------
   一个场景 = 一层背景 + 一句台词 + 一行提示。
   台词不另起炉灶：PET_DATA.persona 里已经有 20 个场景 × 75 条 = 1500 条，
   morning / night / exam / streak7 / cold 全是现成的，这次只补 day 和 late 两个池子。

   判定顺序：断签 > 冲刺 > 连打 > 时段。
   越特殊的越优先，否则考前那天也会被一句普通的「早上好」盖掉——
   场景的价值就在于「它知道你现在的处境」，不是按时辰换个壁纸。 */
(function () {
  var Z = window.ZSB;
  var D = window.PET_DATA;
  if (!Z || !D) return;

  var SCENES = {
    morning: { name: '清晨', line: 'morning', tip: '天刚亮，书已经翻开了' },
    day:     { name: '白天', line: 'day',     tip: '光最好的时候，别用来刷手机' },
    night:   { name: '夜里', line: 'night',   tip: '台灯开着，人就还在' },
    late:    { name: '深夜', line: 'late',    tip: '这个点还醒着，我陪你到这一页' },
    exam:    { name: '冲刺', line: 'exam',    tip: '离考试不到三十天，稳住比猛冲重要' },
    streak7: { name: '连打', line: 'streak7', tip: '连续七天，习惯正在长出来' },
    cold:    { name: '断签', line: 'cold',    tip: '好几天没来了，书还摊在那儿' }
  };

  function hour() { return new Date().getHours(); }

  /* day / late 两个池子 PET_DATA 里没有，写在这儿。
     其余场景全部复用 persona 现成的 75 条，不重复造。 */
  var BUILTIN = {
    day: [
      '这个点最容易犯困，站起来走两步再坐回来。',
      '下午的正确率本来就比上午低，别拿这个否定自己。',
      '光这么好，别拉窗帘。',
      '上午欠的，下午补得回来；下午欠的，晚上就难了。',
      '别一口气做三科，做完一科歇十分钟。',
      '现在这个时间段，适合做需要动笔的，不适合背书。',
      '你坐多久了？超过一小时就起来一次。',
      '白天学的，晚上忘一半，所以睡前要过一遍。',
      '别把难的都留到晚上，晚上你更不想动。',
      '水杯空了吧，去接一杯。',
      '下午三点是个坎，过了就顺了。',
      '你现在做的事，三个月后会有答案。',
      '别刷手机，刷完你会发现只过了五分钟，但状态没了。',
      '一科做烦了就换一科，别硬扛。',
      '今天的进度还来得及，但再拖两小时就来不及了。',
      '别在书桌前发呆，发呆也算休息，那就趴十分钟。',
      '你现在效率不高，不是你的问题，是时间的问题。',
      '做不完就少做一点，别把计划撕了。',
      '白天的时间是碎的，能抓住二十分钟就是二十分钟。',
      '别一边听歌一边做数学，你自己知道没用。',
      '这一节看完就休息，说好了。',
      '窗外什么天气不重要，你桌上这页才重要。',
      '别问还有多久，问还剩几页。',
      '现在开始，晚饭前还能清一项。'
    ],
    late: [
      '几点了你知道，我不说。',
      '这个点做的题，明天要重做一遍——等于白做。',
      '台灯开着，人就还在；但人该睡了。',
      '你现在学的，是拿明天的效率换的。',
      '别用「再学十分钟」骗自己，你每次都学到一点。',
      '深夜的自我感动最不值钱。',
      '大脑这个点已经不记东西了，你只是在感动自己。',
      '放下笔。现在的你，明天会恨。',
      '我知道你焦虑，但熬夜不解决焦虑，只加重它。',
      '屏幕亮度调低点，眼睛已经在抗议了。',
      '今天少学一小时，明天能多学三小时，这个账你算得过来。',
      '别翻错题本了，翻完你更睡不着。',
      '你现在想的那些事，早上会变得没那么严重。',
      '睡觉也是备考的一部分，这句不是安慰。',
      '明天第一件事写在纸上，然后就去睡。',
      '我陪你到现在，但我不陪你熬到天亮。',
      '关灯。这页明天还在。',
      '你已经够努力了，努力不是用睡眠换的。',
      '再坐下去，明天上午就废了。',
      '深夜的进度是假的，第二天的困是真的。',
      '别开新的一章，开了你就停不下来。',
      '手机放远一点，我知道你在看时间。',
      '今天到这儿。真的到这儿。',
      '睡吧，我把书合上。'
    ]
  };

  function nameOf() {
    try {
      var p = window.ZSB_PET && window.ZSB_PET.get ? window.ZSB_PET.get() : null;
      return (p && p.name) || (D.defaultName || '小岸');
    } catch (e) { return D.defaultName || '小岸'; }
  }

  function pick(key) {
    var arr = (D.persona && D.persona[key]) || null;
    if (!arr || !arr.length) arr = BUILTIN[key] || (D.lines && D.lines[key]) || null;
    if (!arr || !arr.length) return '';
    var s = arr[Math.floor(Math.random() * arr.length)];
    return String(s).replace(/\{name\}/g, nameOf());
  }

  /* 同一天、同一个时段内台词固定：softRender 会重画整页，
     如果每次都 Math.random，点一下任务那句话就换一句，看着像抽风。 */
  function stableIdx(len) {
    var s = String(Z.todayStr ? Z.todayStr() : '') + '#' + hour();
    var n = 7;
    for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 99991;
    return n % Math.max(1, len);
  }

  function pickStable(key) {
    var arr = (D.persona && D.persona[key]) || null;
    if (!arr || !arr.length) arr = BUILTIN[key] || (D.lines && D.lines[key]) || null;
    if (!arr || !arr.length) return '';
    return String(arr[stableIdx(arr.length)]).replace(/\{name\}/g, nameOf());
  }

  /* 传 P（小屋状态）就带上断签 / 连打 / 考前的判断，不传就只按时段 */
  function of(P) {
    var p = P || {};
    var id = 'day';
    var gap = Number(p.gapDays) || 0;
    var cold = !!p.coldAt && p.coldAt === Z.todayStr();
    var streak = (p.streak && Number(p.streak.cur)) || 0;
    var examNear = false;

    try {
      var S = Z.S;
      if (S && S.examDate && Z.daysTo) {
        var d = Z.daysTo(S.examDate);
        examNear = d !== null && d >= 0 && d <= 30;
      }
    } catch (e) {}

    if (gap >= 3 || cold) id = 'cold';
    else if (examNear) id = 'exam';
    else if (streak >= 7) id = 'streak7';
    else {
      var h = hour();
      if (h >= 5 && h < 9) id = 'morning';
      else if (h >= 9 && h < 18) id = 'day';
      else if (h >= 18 && h < 23) id = 'night';
      else id = 'late';
    }

    var meta = SCENES[id] || SCENES.day;
    return { id: id, name: meta.name, tip: meta.tip, line: pickStable(meta.line) };
  }

  /* 画到 hero 上。className 里旧的 sc-* 先清掉，免得来回切页面叠好几层。 */
  function paint(hero, P) {
    if (!hero) return null;
    var sc = of(P);
    var cls = String(hero.className || '').replace(/\s*sc-[a-z0-9]+\b/g, '').trim();
    hero.className = (cls + ' sc-' + sc.id).trim();
    return sc;
  }

  window.ZSB_SCENE = { of: of, paint: paint, list: SCENES };
})();
