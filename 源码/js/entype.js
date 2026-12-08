/* 升本工坊 v3.11.0 · 英语题型专练（完形 / 七选五 / 对话 / 改错 / 选词 / 写作） */
(function () {
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  var TABS = [
    ["cloze", "完形填空"],
    ["seven", "选句填空"],
    ["dialog", "补全对话"],
    ["proof", "短文改错"],
    ["bank", "选词填空"],
    ["write", "写作"]
  ];

  var st = { tab: "cloze", idx: 0, ans: {}, shown: {} };

  function data() { return window.EN_TYPE || {}; }
  function list(k) { return (data()[k] || []); }
  function key(k, id) { return k + ":" + id; }

  function blankSel(n, opts, val, labels) {
    var h = '<select class="et-sel" data-et-blank="' + n + '">';
    h += '<option value="">' + (labels ? "选" : "—") + "</option>";
    for (var i = 0; i < opts.length; i++) {
      h += '<option value="' + i + '"' + (String(val) === String(i) ? " selected" : "") + ">" + esc(opts[i]) + "</option>";
    }
    return h + "</select>";
  }

  function renderText(text, bl) {
    return String(text).replace(/\{\{(\d+)\}\}/g, function (m, n) {
      var b = null;
      for (var i = 0; i < bl.length; i++) if (String(bl[i].n) === String(n)) b = bl[i];
      if (!b) return m;
      var val = st.cur && st.cur.ans ? st.cur.ans[n] : "";
      return '<span class="et-blank">' + blankSel(n, b.opts, val) + "</span>";
    });
  }

  function gradeHTML(item, blanks, res) {
    var wrong = [];
    for (var i = 0; i < blanks.length; i++) {
      var b = blanks[i];
      if (String(res[b.n]) !== String(b.ans)) wrong.push(b);
    }
    if (!wrong.length) return '<p class="et-ok">全对。' + blanks.length + " / " + blanks.length + "</p>";
    var h = '<p class="et-bad">对了 ' + (blanks.length - wrong.length) + " / " + blanks.length + "，错这几处：</p><ul class=\"et-why\">";
    for (var j = 0; j < wrong.length; j++) {
      var w = wrong[j];
      h += "<li><b>" + w.n + "</b> 应为 <i>" + esc(w.opts[w.ans]) + "</i> —— " + esc(w.why || "") + "</li>";
    }
    return h + "</ul>";
  }

  function head(item, i, n, extra) {
    return '<div class="et-head"><div><b>' + esc(item.title) + "</b>" +
      (item.level ? '<span class="et-lv">' + esc(item.level) + "</span>" : "") +
      (extra || "") + "</div>" +
      '<div class="et-nav"><button class="et-btn" data-et-go="-1" ' + (i <= 0 ? "disabled" : "") + ">上一" + (n > 1 ? "篇" : "题") + "</button>" +
      '<span class="et-idx">' + (i + 1) + " / " + n + "</span>" +
      '<button class="et-btn" data-et-go="1" ' + (i >= n - 1 ? "disabled" : "") + ">下一" + (n > 1 ? "篇" : "题") + "</button></div></div>";
  }

  function paintCloze(box) {
    var L = list("cloze"), it = L[st.idx]; if (!it) { box.innerHTML = '<p class="empty">还没有完形填空。</p>'; return; }
    var k = key("cloze", it.id), a = st.ans[k] || {};
    st.cur = { ans: a };
    var h = head(it, st.idx, L.length, '<span class="et-tip">每空选一个，做完点「对答案」</span>');
    h += '<div class="et-pass">' + renderText(it.text, it.blanks) + "</div>";
    h += '<div class="et-act"><button class="et-btn hot" data-et-check="1">对答案</button>' +
      '<button class="et-btn" data-et-clear="1">清空</button></div>';
    h += '<div class="et-res" id="et-res"></div>';
    box.innerHTML = h;
    bindBlanks(box, it.blanks, k, "cloze");
  }

  function paintBank(box) {
    var L = list("bank"), it = L[st.idx]; if (!it) { box.innerHTML = '<p class="empty">还没有选词填空。</p>'; return; }
    var k = key("bank", it.id), a = st.ans[k] || {};
    st.cur = { ans: a };
    var h = head(it, st.idx, L.length, '<span class="et-tip">从下面 8 个词里选 6 个，每词只用一次</span>');
    h += '<div class="et-words">' + it.bank.map(function (w) { return '<span class="et-w">' + esc(w) + "</span>"; }).join("") + "</div>";
    h += '<div class="et-pass">' + renderText(it.text, it.bankBlanks) + "</div>";
    h += '<div class="et-act"><button class="et-btn hot" data-et-check="1">对答案</button>' +
      '<button class="et-btn" data-et-clear="1">清空</button></div><div class="et-res" id="et-res"></div>';
    box.innerHTML = h;
    bindBlanks(box, it.bankBlanks, k, "bank");
  }

  function paintSeven(box) {
    var L = list("seven"), it = L[st.idx]; if (!it) { box.innerHTML = '<p class="empty">还没有选句填空。</p>'; return; }
    var k = key("seven", it.id), a = st.ans[k] || {};
    st.cur = { ans: a };
    var letters = it.opts.map(function (o) { return o.charAt(0); });
    var bl = [];
    for (var i = 0; i < it.ans.length; i++) bl.push({ n: i + 1, opts: letters, ans: it.ans[i], why: "" });
    var h = head(it, st.idx, L.length, '<span class="et-tip">七个句子里选五个，有一句多余</span>');
    h += '<div class="et-opts">' + it.opts.map(function (o) {
      var c = o.charAt(0), rest = o.slice(2);
      return '<div class="et-opt"><b>' + c + "</b> " + esc(rest) + "</div>";
    }).join("") + "</div>";
    h += '<div class="et-pass">' + renderText(it.text, bl) + "</div>";
    h += '<div class="et-act"><button class="et-btn hot" data-et-check="1">对答案</button>' +
      '<button class="et-btn" data-et-clear="1">清空</button></div><div class="et-res" id="et-res"></div>';
    box.innerHTML = h;
    bindBlanks(box, bl, k, "seven", it);
  }

  function paintDialog(box) {
    var L = list("dialog"), it = L[st.idx]; if (!it) { box.innerHTML = '<p class="empty">还没有补全对话。</p>'; return; }
    var k = key("dialog", it.id), a = st.ans[k] || {};
    st.cur = { ans: a };
    var h = head(it, st.idx, L.length, '<span class="et-tip">每空选最合适的一句</span>');
    h += '<div class="et-dlg">';
    for (var i = 0; i < it.lines.length; i++) {
      var ln = it.lines[i];
      h += '<div class="et-line ' + (ln.who === "A" || ln.who === "D" || ln.who === "R" || ln.who === "C" ? "l" : "r") + '">' +
        '<span class="et-who">' + esc(ln.who) + "</span>" +
        '<span class="et-say">' + renderText(ln.text, it.blanks) + "</span></div>";
    }
    h += "</div>";
    h += '<div class="et-act"><button class="et-btn hot" data-et-check="1">对答案</button>' +
      '<button class="et-btn" data-et-clear="1">清空</button></div><div class="et-res" id="et-res"></div>';
    box.innerHTML = h;
    bindBlanks(box, it.blanks, k, "dialog");
  }

  function paintProof(box) {
    var L = list("proof"), it = L[st.idx]; if (!it) { box.innerHTML = '<p class="empty">还没有短文改错。</p>'; return; }
    var h = head(it, st.idx, L.length, '<span class="et-tip">每行一处错，先自己改，再点「看答案」</span>');
    h += '<div class="et-act"><button class="et-btn hot" data-et-reveal="1">全部展开 / 收起</button></div>';
    h += '<div class="et-proof">';
    for (var i = 0; i < it.lines.length; i++) {
      var g = it.lines[i];
      h += '<div class="et-pl"><div class="et-pbad"><b>' + (i + 1) + "</b> " + esc(g.bad) + "</div>" +
        '<div class="et-pgood" hidden><span class="et-pfix">' + esc(g.good) + "</span><span class=\"et-pwhy\">" + esc(g.why) + "</span></div></div>";
    }
    h += "</div>";
    box.innerHTML = h;
    var allBtn = box.querySelector("[data-et-reveal]");
    if (allBtn) allBtn.addEventListener("click", function () {
      var rows = box.querySelectorAll(".et-pgood");
      var hide = !rows.length || !rows[0].hidden;
      for (var i = 0; i < rows.length; i++) rows[i].hidden = hide;
    });
    var lines = box.querySelectorAll(".et-pl");
    for (var j = 0; j < lines.length; j++) {
      (function (row) {
        row.addEventListener("click", function () {
          var g = row.querySelector(".et-pgood");
          if (g) g.hidden = !g.hidden;
        });
      })(lines[j]);
    }
  }

  function paintWrite(box) {
    var L = list("write"), it = L[st.idx]; if (!it) { box.innerHTML = '<p class="empty">还没有写作题。</p>'; return; }
    var h = head(it, st.idx, L.length, '<span class="et-tip">建议 ' + (it.words || 120) + " 词左右</span>");
    h += '<div class="et-task"><p class="et-cn">' + esc(it.cn) + "</p>";
    h += '<ul class="et-req">' + (it.req || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>";
    h += '<div class="et-score"><b>评分点</b>' + (it.points || []).map(function (p) { return '<span class="et-pt">' + esc(p) + "</span>"; }).join("") + "</div>";
    h += "</div>";
    h += '<textarea class="et-input" rows="7" placeholder="在这里先写一遍（不判分，写完对照范文）"></textarea>';
    h += '<details class="et-sample"><summary>看范文</summary><pre class="et-pre">' + esc(it.sample) + "</pre></details>";
    box.innerHTML = h;
  }

  function bindBlanks(box, blanks, k, kind, item) {
    var sels = box.querySelectorAll("[data-et-blank]");
    for (var i = 0; i < sels.length; i++) {
      (function (s) {
        s.addEventListener("change", function () {
          var a = st.ans[k] || (st.ans[k] = {});
          if (s.value === "") delete a[s.dataset.etBlank];
          else a[s.dataset.etBlank] = s.value;
          s.classList.remove("ok", "bad");
        });
      })(sels[i]);
    }
    var chk = box.querySelector("[data-et-check]");
    if (chk) chk.addEventListener("click", function () {
      var a = st.ans[k] || {};
      for (var i = 0; i < blanks.length; i++) {
        var b = blanks[i], s = box.querySelector('[data-et-blank="' + b.n + '"]');
        if (!s) continue;
        s.classList.remove("ok", "bad");
        if (a[b.n] === undefined) continue;
        s.classList.add(String(a[b.n]) === String(b.ans) ? "ok" : "bad");
      }
      var res = box.querySelector("#et-res");
      if (res) {
        var html = gradeHTML(item || {}, blanks, a);
        if (kind === "seven" && item) {
          var right = 0;
          for (var j = 0; j < blanks.length; j++) if (String(a[blanks[j].n]) === String(blanks[j].ans)) right++;
          html = right === blanks.length ? '<p class="et-ok">全对。5 / 5</p>'
            : '<p class="et-bad">对了 ' + right + " / 5。正确答案：" +
              blanks.map(function (b) { return b.n + "-" + item.opts[b.ans].charAt(0); }).join("，") + "</p>";
        }
        res.innerHTML = html;
      }
    });
    var clr = box.querySelector("[data-et-clear]");
    if (clr) clr.addEventListener("click", function () {
      st.ans[k] = {};
      for (var i = 0; i < sels.length; i++) { sels[i].value = ""; sels[i].classList.remove("ok", "bad"); }
      var res = box.querySelector("#et-res"); if (res) res.innerHTML = "";
    });
  }

  var GO = {
    cloze: paintCloze, seven: paintSeven, dialog: paintDialog,
    proof: paintProof, bank: paintBank, write: paintWrite
  };

  function paint(box) {
    var h = '<div class="et-tabs">' + TABS.map(function (t) {
      var n = list(t[0]).length;
      return '<button class="et-tab' + (st.tab === t[0] ? " on" : "") + '" data-et-tab="' + t[0] + '">' + t[1] +
        '<i>' + n + "</i></button>";
    }).join("") + "</div><div id=\"et-body\" class=\"et-card\"></div>";
    box.innerHTML = h;
    var tabs = box.querySelectorAll("[data-et-tab]");
    for (var i = 0; i < tabs.length; i++) {
      (function (t) {
        t.addEventListener("click", function () {
          st.tab = t.dataset.etTab; st.idx = 0;
          paint(box);
        });
      })(tabs[i]);
    }
    var body = box.querySelector("#et-body");
    (GO[st.tab] || paintCloze)(body);
    var navs = body.querySelectorAll("[data-et-go]");
    for (var j = 0; j < navs.length; j++) {
      (function (b) {
        b.addEventListener("click", function () {
          var n = list(st.tab).length;
          st.idx = Math.max(0, Math.min(n - 1, st.idx + Number(b.dataset.etGo)));
          paint(box);
        });
      })(navs[j]);
    }
  }

  /* 选词填空的 bank 数据只有词表与答案，这里补出「每空四个候选」用于下拉 */
  (function prep() {
    var L = (data().bank || []);
    for (var i = 0; i < L.length; i++) {
      var it = L[i];
      if (it.bankBlanks) continue;
      var bl = [];
      for (var n = 1; n <= it.ans.length; n++) {
        var right = it.ans[n - 1];
        var pool = [right];
        for (var j = 0; j < it.bank.length && pool.length < 4; j++) {
          if (it.bank[j] !== right && pool.indexOf(it.bank[j]) < 0) pool.push(it.bank[j]);
        }
        bl.push({ n: n, opts: pool, ans: 0, why: "第 " + n + " 空填 " + right });
        /* 打乱，避免答案总在第一个 */
        for (var s = pool.length - 1; s > 0; s--) {
          var r = Math.floor(Math.random() * (s + 1)), tmp = pool[s];
          pool[s] = pool[r]; pool[r] = tmp;
        }
        bl[bl.length - 1].ans = pool.indexOf(right);
        bl[bl.length - 1].why = "第 " + n + " 空填 " + right;
      }
      it.bankBlanks = bl;
    }
  })();

  window.ZSB_ENTYPE = { paint: paint, tabs: TABS };
})();
