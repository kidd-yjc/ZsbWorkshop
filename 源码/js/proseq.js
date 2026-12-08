/* 升本工坊 v3.2.0 · 主观题训练（计算 / 简答 / 翻译）
   ------------------------------------------------------------------
   客观题点一下就有反馈，主观题不行——得先写出来，再对照。
   所以这一页的核心不是判分，是「给自己一个动笔的地方」：
     数学  → canvas 手写板，写完展开标准步骤逐步比对
     计算机 → 文本框写要点，展开踩分点自己打分
     英语  → 选词填空用下拉、改错逐处对照、翻译先写再比参考译文
   自评结果存 localStorage['zsb-pro']，只用来统计「还差哪几类」。 */
(function () {
  var Z = window.ZSB;
  if (!Z) return;
  var D = window.PRO_DATA || {};
  var KEY = 'zsb-pro';

  var state = { sub: 'math', i: 0 };
  var board = null;   /* {canvas, ctx, drawing, strokes} */

  var SUBS = [
    { id: 'math', name: '数学计算', data: 'math' },
    { id: 'cs', name: '计算机简答', data: 'cs' },
    { id: 'en', name: '英语主观题', data: 'en' }
  ];

  function esc(s) { return Z.esc ? Z.esc(s) : String(s == null ? '' : s); }
  function items(sub) { return (D[sub] || []); }

  function loadMarks() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveMark(id, v) {
    try {
      var m = loadMarks();
      if (v) m[id] = v; else delete m[id];
      localStorage.setItem(KEY, JSON.stringify(m));
    } catch (e) {}
  }

  /* ---------- 手写板 ---------- */
  function initBoard() {
    board = null;
    var cv = document.getElementById('pro-canvas');
    if (!cv || !cv.getContext) return;
    var ctx = null;
    try { ctx = cv.getContext('2d'); } catch (e) { return; }
    if (!ctx) return;

    var dpr = window.devicePixelRatio || 1;
    var w = cv.clientWidth || cv.offsetWidth || 640;
    var h = cv.clientHeight || cv.offsetHeight || 260;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    try { ctx.scale(dpr, dpr); } catch (e) {}
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3a3340';

    board = { canvas: cv, ctx: ctx, drawing: false, strokes: [], cur: null, w: w, h: h };

    function pos(e) {
      var r = cv.getBoundingClientRect ? cv.getBoundingClientRect() : { left: 0, top: 0 };
      var x = (e.clientX != null ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0)) - r.left;
      var y = (e.clientY != null ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0)) - r.top;
      return { x: x, y: y };
    }
    function start(e) {
      if (e && e.preventDefault) e.preventDefault();
      var p = pos(e);
      board.drawing = true;
      board.cur = [p];
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    }
    function move(e) {
      if (!board || !board.drawing) return;
      if (e && e.preventDefault) e.preventDefault();
      var p = pos(e);
      board.cur.push(p);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    function end() {
      if (!board || !board.drawing) return;
      board.drawing = false;
      if (board.cur && board.cur.length) board.strokes.push(board.cur);
      board.cur = null;
    }

    if (cv.addEventListener) {
      cv.addEventListener('pointerdown', start, false);
      cv.addEventListener('pointermove', move, false);
      cv.addEventListener('pointerup', end, false);
      cv.addEventListener('pointerleave', end, false);
      cv.addEventListener('touchstart', start, { passive: false });
      cv.addEventListener('touchmove', move, { passive: false });
      cv.addEventListener('touchend', end, false);
    }
  }

  function redraw() {
    if (!board) return;
    var ctx = board.ctx;
    try { ctx.clearRect(0, 0, board.w, board.h); } catch (e) {}
    ctx.strokeStyle = '#3a3340';
    ctx.lineWidth = 2.2;
    board.strokes.forEach(function (st) {
      if (!st.length) return;
      ctx.beginPath();
      ctx.moveTo(st[0].x, st[0].y);
      for (var i = 1; i < st.length; i++) ctx.lineTo(st[i].x, st[i].y);
      ctx.stroke();
    });
  }

  /* ---------- 各题型的题面 ---------- */
  function mathCard(it, idx, n) {
    var mark = loadMarks()[it.id];
    return '<article class="pro-card" data-id="' + it.id + '">' +
      '<div class="pro-head"><span class="pro-sub">高等数学 · 计算题</span>' +
      '<span class="pro-idx">' + (idx + 1) + ' / ' + n + '</span></div>' +
      '<div class="pro-q">' + it.q + '</div>' +
      '<div class="pro-board-wrap">' +
        '<canvas id="pro-canvas" class="pro-canvas"></canvas>' +
        '<div class="pro-board-bar">' +
          '<span>在框里演算，写完再对答案</span>' +
          '<button type="button" class="pro-mini" data-pro="undo">撤销</button>' +
          '<button type="button" class="pro-mini" data-pro="clear">清空</button>' +
        '</div>' +
      '</div>' +
      '<div class="pro-acts">' +
        '<button type="button" class="btn" data-pro="reveal">对答案</button>' +
        '<span class="pro-mark">' +
          '<button type="button" class="pro-mk' + (mark === 2 ? ' on' : '') + '" data-pro="mark" data-v="2">会了</button>' +
          '<button type="button" class="pro-mk' + (mark === 1 ? ' on' : '') + '" data-pro="mark" data-v="1">还不熟</button>' +
        '</span>' +
      '</div>' +
      '<div class="pro-ans" hidden>' +
        '<div class="pro-steps"><b>步骤</b><ol>' +
          it.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') +
        '</ol></div>' +
        '<div class="pro-final"><b>答案</b><span>' + it.ans + '</span></div>' +
        (it.tip ? '<p class="pro-tip">易错：' + it.tip + '</p>' : '') +
      '</div>' +
      '</article>';
  }

  function csCard(it, idx, n) {
    var mark = loadMarks()[it.id];
    return '<article class="pro-card" data-id="' + it.id + '">' +
      '<div class="pro-head"><span class="pro-sub">计算机基础 · ' + esc(it.ch) + '</span>' +
      '<span class="pro-idx">' + (idx + 1) + ' / ' + n + '</span></div>' +
      '<div class="pro-q">' + esc(it.q) + '</div>' +
      '<textarea class="pro-input" id="pro-text" rows="5" placeholder="先自己写要点，别直接看答案——写不出来才是真的没记住"></textarea>' +
      '<div class="pro-acts">' +
        '<button type="button" class="btn" data-pro="reveal">对照踩分点</button>' +
        '<span class="pro-mark">' +
          '<button type="button" class="pro-mk' + (mark === 2 ? ' on' : '') + '" data-pro="mark" data-v="2">答全了</button>' +
          '<button type="button" class="pro-mk' + (mark === 1 ? ' on' : '') + '" data-pro="mark" data-v="1">漏了要点</button>' +
        '</span>' +
      '</div>' +
      '<div class="pro-ans" hidden>' +
        '<div class="pro-points"><b>踩分点（每点 2 分）</b><ul>' +
          it.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
        '</ul></div>' +
        '<div class="pro-ref"><b>参考答案</b><p>' + esc(it.ans) + '</p></div>' +
        (it.tip ? '<p class="pro-tip">易错：' + esc(it.tip) + '</p>' : '') +
      '</div>' +
      '</article>';
  }

  function enCard(it, idx, n) {
    var mark = loadMarks()[it.id];
    var body = '';

    if (it.type === 'cloze') {
      var opts = '<option value="">—</option>' + it.bank.map(function (w) {
        return '<option value="' + esc(w) + '">' + esc(w) + '</option>';
      }).join('');
      var blanks = '';
      for (var b = 1; b <= it.ans.length; b++) {
        blanks += '<label class="pro-blank"><i>' + b + '</i><select data-pro="blank" data-k="' + (b - 1) + '">' + opts + '</select></label>';
      }
      body = '<div class="pro-passage">' + esc(it.text).replace(/\{\{(\d)\}\}/g, '<mark>{{$1}}</mark>') + '</div>' +
             '<div class="pro-bank"><b>词库</b>' + it.bank.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div>' +
             '<div class="pro-blanks">' + blanks + '</div>' +
             '<div class="pro-acts"><button type="button" class="btn" data-pro="reveal">对答案</button>' +
             '<span class="pro-mark">' +
               '<button type="button" class="pro-mk' + (mark === 2 ? ' on' : '') + '" data-pro="mark" data-v="2">全对</button>' +
               '<button type="button" class="pro-mk' + (mark === 1 ? ' on' : '') + '" data-pro="mark" data-v="1">错了一两个</button>' +
             '</span></div>';
    } else if (it.type === 'proof') {
      body = '<div class="pro-passage">' + esc(it.text) + '</div>' +
             '<div class="pro-acts"><button type="button" class="btn" data-pro="reveal">看改法</button>' +
             '<span class="pro-mark">' +
               '<button type="button" class="pro-mk' + (mark === 2 ? ' on' : '') + '" data-pro="mark" data-v="2">自己找出来了</button>' +
               '<button type="button" class="pro-mk' + (mark === 1 ? ' on' : '') + '" data-pro="mark" data-v="1">没看出来</button>' +
             '</span></div>';
    } else {
      body = '<div class="pro-passage">' + esc(it.text) + '</div>' +
             '<textarea class="pro-input" id="pro-text" rows="3" placeholder="先译成中文/英文，再对照参考译文"></textarea>' +
             '<div class="pro-acts"><button type="button" class="btn" data-pro="reveal">看参考译文</button>' +
             '<span class="pro-mark">' +
               '<button type="button" class="pro-mk' + (mark === 2 ? ' on' : '') + '" data-pro="mark" data-v="2">译得差不多</button>' +
               '<button type="button" class="pro-mk' + (mark === 1 ? ' on' : '') + '" data-pro="mark" data-v="1">差得远</button>' +
             '</span></div>';
    }

    var ans = '<div class="pro-ans" hidden>';
    if (it.type === 'cloze') {
      ans += '<div class="pro-ref"><b>正确顺序</b><p>' + it.ans.map(function (w, i) {
        return (i + 1) + '. ' + esc(w);
      }).join('　') + '</p></div>' +
      '<p class="pro-tip">' + esc(it.why) + '</p>';
    } else if (it.type === 'proof') {
      ans += '<ol class="pro-edits">' + it.edits.map(function (e) {
        return '<li><s>' + esc(e.from) + '</s> → <b>' + esc(e.to) + '</b><em>' + esc(e.why) + '</em></li>';
      }).join('') + '</ol>' + (it.tip ? '<p class="pro-tip">' + esc(it.tip) + '</p>' : '');
    } else {
      ans += '<div class="pro-ref"><b>参考译文</b><p>' + esc(it.ans) + '</p></div>' +
             '<p class="pro-tip">' + esc(it.why) + '</p>';
    }
    ans += '</div>';

    return '<article class="pro-card" data-id="' + it.id + '">' +
      '<div class="pro-head"><span class="pro-sub">大学英语 · ' + esc(it.ch) + '</span>' +
      '<span class="pro-idx">' + (idx + 1) + ' / ' + n + '</span></div>' +
      '<div class="pro-q">' + esc(it.q) + '</div>' +
      body + ans +
      '</article>';
  }

  /* ---------- 页面 ---------- */
  function view(view, arg) {
    var sub = (arg === 'cs' || arg === 'en') ? arg : 'math';
    if (sub !== state.sub) { state.sub = sub; state.i = 0; }
    var arr = items(sub);
    var n = arr.length;
    if (!n) { view.innerHTML = '<p class="empty">这一科还没有主观题。</p>'; return; }
    if (state.i >= n) state.i = 0;
    var it = arr[state.i];

    var marks = loadMarks();
    var okN = 0, halfN = 0;
    arr.forEach(function (x) { if (marks[x.id] === 2) okN++; else if (marks[x.id] === 1) halfN++; });

    var h = '';
    h += '<section class="pro-wrap">';
    h += '<header class="pro-hero">' +
         '<p class="eyebrow">主观题</p>' +
         '<h1>写出来，才算会</h1>' +
         '<p class="pro-desc">客观题靠认，主观题靠写。这一页不判分，只给你一块能下笔的地方，写完自己对照。</p>' +
         '</header>';

    h += '<nav class="pro-tabs">';
    SUBS.forEach(function (s) {
      var c = items(s.data).length;
      h += '<a href="#/pro' + (s.id === 'math' ? '' : '/' + s.id) + '" class="pro-tab' + (s.id === sub ? ' on' : '') + '">' +
           s.name + '<em>' + c + '</em></a>';
    });
    h += '</nav>';

    h += '<div class="pro-prog"><span>会了 <b>' + okN + '</b></span><span>还不熟 <b>' + halfN + '</b></span>' +
         '<span>共 <b>' + n + '</b> 题</span></div>';

    if (sub === 'math') h += mathCard(it, state.i, n);
    else if (sub === 'cs') h += csCard(it, state.i, n);
    else h += enCard(it, state.i, n);

    h += '<div class="pro-nav">' +
         '<button type="button" class="btn ghost" data-pro="prev"' + (state.i === 0 ? ' disabled' : '') + '>上一题</button>' +
         '<button type="button" class="btn ghost" data-pro="next"' + (state.i === n - 1 ? ' disabled' : '') + '>下一题</button>' +
         '</div>';

    h += '<p class="pro-foot">自评只存在这台设备，不会上传；「还不熟」的题下次可以专门挑出来做。</p>';
    h += '</section>';

    view.innerHTML = h;
    if (sub === 'math') initBoard();
    Z.renderMath(view);
  }

  /* ---------- 交互 ---------- */
  function onAct(act, el) {
    if (act === 'prev') { if (state.i > 0) state.i--; Z.render(); return true; }
    if (act === 'next') { if (state.i < items(state.sub).length - 1) state.i++; Z.render(); return true; }
    if (act === 'clear') { if (board) { board.strokes = []; redraw(); } return true; }
    if (act === 'undo') { if (board) { board.strokes.pop(); redraw(); } return true; }
    if (act === 'reveal') {
      var card = el.closest ? el.closest('.pro-card') : null;
      var box = card && card.querySelector ? card.querySelector('.pro-ans') : null;
      if (!box) {
        var all = document.querySelectorAll('.pro-ans');
        box = all && all[0];
      }
      if (box) {
        box.hidden = !box.hidden;
        el.textContent = box.hidden ? (state.sub === 'math' ? '对答案' : state.sub === 'cs' ? '对照踩分点' : '看答案') : '收起';
      }
      return true;
    }
    if (act === 'mark') {
      var card2 = el.closest ? el.closest('.pro-card') : null;
      var id = card2 ? card2.getAttribute('data-id') : '';
      var v = Number(el.getAttribute('data-v'));
      if (!id) return true;
      var cur = loadMarks()[id];
      saveMark(id, cur === v ? 0 : v);
      Z.softRender ? Z.softRender() : Z.render();
      return true;
    }
    return false;
  }

  /* canvas 的 pointer 事件走这里，keydown 不用管 */
  function hook() {
    try {
      document.addEventListener('click', function (e) {
        var el = e.target;
        while (el && el !== document && !(el.getAttribute && el.getAttribute('data-pro'))) el = el.parentNode;
        if (!el || el === document || !el.getAttribute) return;
        var act = el.getAttribute('data-pro');
        if (!act || act === 'blank') return;
        if (onAct(act, el)) {
          if (e.preventDefault) e.preventDefault();
        }
      }, false);
    } catch (e) {}
  }

  hook();

  window.ZSB_PRO = {
    view: view,
    onAct: onAct,
    marks: loadMarks,
    subs: SUBS
  };

  /* 注册路由：app.js 的 render 会调用 fn(view, arg) */
  if (Z.ROUTES) Z.ROUTES.pro = view;
})();
