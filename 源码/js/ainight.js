/* ===== v3.2.0 晚间点评 + 小屋对话 =====
   用 ai.js 已有的 Key / Base URL 调模型，不另开一套设置。
   没配接口时走离线版：按当天分钟数、错题章节、复盘内容拼一段点评，
   有内容但不假装是模型写的——卡片上会标注。
*/
window.ZSB_AINIGHT = (function () {
  var KEY = 'zsb-ainight';
  var hist = [];                 // 本次会话的对话（不落库，刷新就清）
  var st = { busy: false, err: '', text: '', mode: '', date: '', chat: [] };

  function Z() { return window.ZSB; }
  function P() { return (window.ZSB_PET && window.ZSB_PET.get()) || {}; }
  function esc(s) { return (Z() && Z().esc) ? Z().esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function today() { return (Z() && Z().todayStr) ? Z().todayStr() : new Date().toISOString().slice(0, 10); }
  function toast(m) { if (Z() && Z().toast) Z().toast(m); }

  /* ---------- 今天的账 ---------- */
  function collect() {
    var z = Z(), p = P(), d = today();
    var day = (p.days && p.days[d]) || {};
    var rec = (p.diary && p.diary[d]) || null;
    var all = (z && z.S && z.S.mistakes) || [];
    var wrong = all.filter(function (m) { return m && m.last === d; });
    var byCh = {}, bySub = {};
    wrong.forEach(function (m) {
      var c = m.ch || '未标章节';
      byCh[c] = (byCh[c] || 0) + 1;
      bySub[m.sub || 'other'] = (bySub[m.sub || 'other'] || 0) + 1;
    });
    var top = Object.keys(byCh).sort(function (a, b) { return byCh[b] - byCh[a]; })[0] || '';
    var left = null;
    try { left = (z && z.daysTo && z.S && z.S.examDate) ? z.daysTo(z.S.examDate) : null; } catch (e) { left = null; }
    /* streak 是 {cur,max} 对象，老存档里可能是数字，两种都认 */
    var sk = p.streak, streakN = 0;
    if (typeof sk === 'number') streakN = sk;
    else if (sk && typeof sk === 'object') streakN = Number(sk.cur) || 0;
    return {
      d: d,
      min: Number(day.min) || 0,
      streak: streakN,
      wrong: wrong,
      byCh: byCh,
      bySub: bySub,
      top: top,
      topN: top ? byCh[top] : 0,
      rec: rec,
      left: (typeof left === 'number' && isFinite(left)) ? left : null
    };
  }

  /* ---------- 离线版：不调接口也能给出有指向的点评 ---------- */
  function localText(c) {
    var s = [];
    if (c.min > 0) s.push('今天坐了 ' + c.min + ' 分钟，' + (c.streak > 1 ? '连着第 ' + c.streak + ' 天。' : '算是重新开了个头。'));
    else s.push('今天一分钟没记上。不是批评，是账面上确实空着。');

    if (c.wrong.length) {
      s.push('错了 ' + c.wrong.length + ' 道，最集中的是「' + c.top + '」，' + c.topN + ' 道。这块不是不会，是没记牢——明天把它单独拎出来过一遍，别夹在整套卷子里。');
    } else if (c.min > 0) {
      s.push('今天没错题，要么是没做题，要么是做的都是会的。两种都正常，但明天该往不会的地方挪一步。');
    }

    if (c.rec && c.rec.stuck) {
      s.push('你自己写卡在「' + c.rec.stuck + '」。这句话比任何分析都准，明天第一件事就从它开始，二十分钟，不许绕。');
    } else if (c.rec && c.rec.next) {
      s.push('你说明天先做「' + c.rec.next + '」。写下来了就按它来，别再临时改计划。');
    } else if (c.min > 0) {
      s.push('今天没写复盘，所以我能说的只有数字。明天写完再来，那样我才知道你到底卡在哪。');
    }

    if (c.left !== null && c.left >= 0 && c.left <= 30) {
      s.push('还有 ' + c.left + ' 天。这段时间别再开新章，把错题和会做的题做熟就够了。');
    }
    s.push('明天不用加码，按今天这个量再走一天。');
    return s.join('');
  }

  /* ---------- 拼提示词 ---------- */
  function sysPrompt() {
    return [
      '你是「小岸」，四川专升本备考小屋里陪着用户自习的角色。',
      '用户：21 岁，计算机应用技术专业大三，备考四川师范大学专升本（计算机/数学/英语三科），同时准备三支一扶。',
      '说话方式：平静、克制、短句。像一起自习的同学，不像老师，也不像恋人。',
      '绝对不要：喊口号、撒娇、说「加油」「相信你」「一定能上岸」、承诺提分、编造数据。',
      '你只能依据给你的数字和文字说话，没给的不要猜。'
    ].join('\n');
  }

  function factLine(c) {
    var a = [];
    a.push('日期：' + c.d);
    a.push('今日学习：' + c.min + ' 分钟');
    a.push('连续打卡：' + c.streak + ' 天');
    a.push('今日错题：' + c.wrong.length + ' 道' + (c.top ? ('，最集中在「' + c.top + '」' + c.topN + ' 道') : ''));
    if (c.left !== null) a.push('距考试：' + c.left + ' 天');
    if (c.rec) {
      a.push('今日复盘——学了：' + ((c.rec.learn && c.rec.learn.length) ? c.rec.learn.join('、') : '没记'));
      a.push('心情：' + (c.rec.mood || '没记'));
      a.push('卡在：' + (c.rec.stuck || '没写'));
      a.push('明天第一件事：' + (c.rec.next || '没写'));
    } else {
      a.push('今天没有写复盘。');
    }
    return a.join('\n');
  }

  function reviewPrompt(c) {
    return factLine(c) + '\n\n请写一段 150–220 字的晚间点评。要求：\n' +
      '1. 第一句陈述今天一个具体事实，不要评价。\n' +
      '2. 中间指出一个最该改的地方，具体到科目和动作。\n' +
      '3. 最后给明天一件 20 分钟内能做完的事。\n' +
      '4. 不要分点列条，就一段话。不要用「加油」这类词。';
  }

  /* ---------- 存储 ---------- */
  function loadRec() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || '{}');
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }
  function saveRec(d, text, mode) {
    var o = loadRec();
    o[d] = { text: text, mode: mode, t: Date.now() };
    /* 只留最近 30 天 */
    var ks = Object.keys(o).sort();
    while (ks.length > 30) { delete o[ks.shift()]; }
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }

  /* ---------- 入口卡（挂在复盘页底部） ---------- */
  function mountHtml() {
    var c = collect(), saved = loadRec()[c.d];
    var h = '<section class="panel an-entry">';
    h += '<div class="panel-head"><h2>让 AI 说说今天</h2><span class="hint">' +
      (hasKey() ? '用你自己配的接口' : '还没配接口，先给离线版') + '</span></div>';
    h += '<p class="an-sub">把今天的分钟数、错题和复盘交出去，换一段不客气的晚间点评。数据只发给你配置的那个模型。</p>';
    if (saved) h += '<div class="an-saved"><span class="an-tag">' + (saved.mode === 'ai' ? '模型' : '离线') + '</span>' + esc(saved.text) + '</div>';
    h += '<div class="an-btns"><button type="button" class="btn" data-an="open">打开晚间点评</button>' +
      '<button type="button" class="btn ghost" data-an="chat">直接聊两句</button></div>';
    h += '</section>';
    return h;
  }

  function hasKey() {
    return !!(window.ZSB_AI && window.ZSB_AI.ready && window.ZSB_AI.ready());
  }

  /* ---------- 浮层 ---------- */
  function sheetHtml() {
    var c = collect();
    var h = '<div class="an-mask" id="an-mask"><div class="an-sheet" role="dialog" aria-label="晚间点评">';
    h += '<div class="an-head"><b>小岸 · 晚间点评</b><span class="an-date">' + c.d + '</span>' +
      '<button type="button" class="an-x" data-an="close" aria-label="关闭">×</button></div>';

    h += '<div class="an-stats">' +
      '<div class="an-stat"><b>' + c.min + '</b><span>分钟</span></div>' +
      '<div class="an-stat"><b>' + c.streak + '</b><span>连续天</span></div>' +
      '<div class="an-stat"><b>' + c.wrong.length + '</b><span>今日错题</span></div>' +
      '<div class="an-stat"><b>' + (c.left === null ? '—' : c.left) + '</b><span>距考试</span></div>' +
      '</div>';

    h += '<div class="an-body" id="an-body">' + bodyHtml() + '</div>';

    h += '<div class="an-foot">' +
      '<input type="text" id="an-input" placeholder="跟小岸说点什么…" autocomplete="off">' +
      '<button type="button" class="btn" data-an="send">发</button></div>';
    h += '<div class="an-tip">' + (hasKey() ? '当前模型：' + esc(window.ZSB_AI.model()) : '未配置接口，点评走离线规则；对话需要先填 Key') + '</div>';
    h += '</div></div>';
    return h;
  }

  function bodyHtml() {
    var h = '';
    if (st.busy) {
      h += '<div class="an-loading">小岸正在看今天的账…</div>';
    } else if (st.text) {
      h += '<div class="an-review">';
      h += '<div class="an-tagrow"><span class="an-tag ' + (st.mode === 'ai' ? '' : 'off') + '">' +
        (st.mode === 'ai' ? '模型点评' : '离线版') + '</span>' +
        '<button type="button" class="an-mini" data-an="regen">重写</button></div>';
      h += '<p>' + esc(st.text) + '</p></div>';
    } else {
      h += '<p class="an-empty">还没生成。点下面的按钮，把小岸叫醒。</p>';
      h += '<button type="button" class="btn" data-an="gen">生成今天的点评</button>';
      if (!hasKey()) h += '<button type="button" class="btn ghost" data-an="set">去配接口</button>';
    }

    if (st.err) h += '<div class="an-err">' + esc(st.err) + '</div>';

    if (st.chat.length) {
      h += '<div class="an-chat">';
      st.chat.forEach(function (m) {
        h += '<div class="an-msg ' + (m.role === 'user' ? 'me' : 'pet') + '"><span>' + esc(m.content) + '</span></div>';
      });
      h += '</div>';
    }
    return h;
  }

  function paint() {
    var b = document.getElementById('an-body');
    if (b) b.innerHTML = bodyHtml();
    var f = document.querySelector('.an-foot');
    if (f) f.style.display = hasKey() ? '' : 'none';
    var tip = document.querySelector('.an-tip');
    if (tip) tip.textContent = hasKey() ? ('当前模型：' + window.ZSB_AI.model()) : '未配置接口，点评走离线规则；对话需要先填 Key';
  }

  function open(viaChat) {
    close();
    var p = document.createElement('div');
    p.innerHTML = sheetHtml();
    document.body.appendChild(p.firstChild);
    var box = document.getElementById('an-body');
    if (box) box.innerHTML = bodyHtml();
    try { document.body.classList.add('an-lock'); } catch (e) {}
    if (viaChat && hasKey()) {
      var inp = document.getElementById('an-input');
      if (inp) { try { inp.focus(); } catch (e) {} }
    }
  }

  function close() {
    var m = document.getElementById('an-mask');
    if (m && m.parentNode) m.parentNode.removeChild(m);
    try { document.body.classList.remove('an-lock'); } catch (e) {}
  }

  /* ---------- 生成 ---------- */
  function gen() {
    if (st.busy) return;
    var c = collect();
    st.err = '';
    if (!hasKey()) {
      st.text = localText(c); st.mode = 'local';
      saveRec(c.d, st.text, 'local');
      paint();
      if (Z() && Z().render) setTimeout(function () { try { Z().render(); } catch (e) {} }, 60);
      return;
    }
    st.busy = true; paint();
    window.ZSB_AI.call([
      { role: 'system', content: sysPrompt() },
      { role: 'user', content: reviewPrompt(c) }
    ], { temperature: 0.5, timeout: 60000 }).then(function (txt) {
      st.busy = false; st.text = txt; st.mode = 'ai';
      saveRec(c.d, txt, 'ai');
      paint();
      if (Z() && Z().render) setTimeout(function () { try { Z().render(); } catch (e) {} }, 60);
    }).catch(function (e) {
      st.busy = false;
      st.err = String((e && e.message) || e);
      st.text = localText(c); st.mode = 'local';
      paint();
    });
  }

  /* ---------- 对话 ---------- */
  function send() {
    var inp = document.getElementById('an-input');
    var v = inp ? String(inp.value || '').trim() : '';
    if (!v) return;
    if (!hasKey()) { open(true); return; }
    if (st.busy) return;
    inp.value = '';
    st.chat.push({ role: 'user', content: v });
    st.busy = true; st.err = ''; paint();

    var c = collect();
    var msgs = [{ role: 'system', content: sysPrompt() + '\n\n' + factLine(c) + '\n\n只能基于上面的数据回答；用户问到你不知道的事，就说不知道。' }];
    st.chat.slice(-8).forEach(function (m) { msgs.push({ role: m.role, content: m.content }); });

    window.ZSB_AI.call(msgs, { temperature: 0.6, timeout: 60000 }).then(function (txt) {
      st.busy = false;
      st.chat.push({ role: 'assistant', content: txt });
      paint();
    }).catch(function (e) {
      st.busy = false;
      st.err = String((e && e.message) || e);
      st.chat.pop();   /* 失败就别留这条，免得下次上下文错位 */
      var i2 = document.getElementById('an-input');
      if (i2) i2.value = v;
      paint();
    });
  }

  /* ---------- 事件 ---------- */
  function onAct(a) {
    if (a === 'open') { open(false); gen(); }
    else if (a === 'chat') { open(true); }
    else if (a === 'close') { close(); }
    else if (a === 'gen' || a === 'regen') { gen(); }
    else if (a === 'send') { send(); }
    else if (a === 'set') { close(); if (window.ZSB_AI) window.ZSB_AI.openSettings(); }
  }

  function hook() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== document) {
        if (t.getAttribute && t.getAttribute('data-an')) { onAct(t.getAttribute('data-an')); return; }
        t = t.parentNode;
      }
    }, false);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Enter' && e.target && e.target.id === 'an-input') { e.preventDefault(); send(); }
    }, false);
    /* 点遮罩关闭 */
    document.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'an-mask') close();
    }, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();

  return {
    mountHtml: mountHtml,
    open: open,
    close: close,
    gen: gen,
    send: send,
    collect: collect,
    localText: localText,
    reviewPrompt: reviewPrompt,
    hasKey: hasKey,
    onAct: onAct,
    _st: st
  };
})();
