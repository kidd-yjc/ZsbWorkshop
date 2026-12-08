/* ===== 英语阅读 / 完形 / 七选五 页面（v2.5.0） =====
   题库在 js/data-read.js，这里只管渲染和判分。
   三种题型共用一套界面：上面是短文（挖空处用带圈数字标出来），下面按顺序列空/题。

   - reading   短文 + 4~5 道四选一
   - cloze     短文 + 10 个空，每个空 4 个选项
   - sevenfive 短文 + 5 个空，从 A–G 七句里挑

   判分后：
   - 算进「掌握度」（recordStat，章节名用「阅读理解 / 完形填空 / 七选五」）
   - 错的题可以一键进错题本，带 kp 字段，错题本和热力图都能顺着跳回来
*/
(function(){
  var esc = function(s){
    return String(s==null?'':s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  };
  var Z = function(){ return window.ZSB || {}; };
  var KIND = {reading:'阅读', cloze:'完形', sevenfive:'七选五'};
  var TOPICS = ['教育','科技','环境','文化','健康','社会'];

  /* 每篇的作答状态单独存，切回列表再进来不丢 */
  var st = { kind:'all', topic:'all', open:'', pick:{}, done:false, score:null };

  function READ(){ return (window.READ_DATA && window.READ_DATA.passages) || []; }
  function find(id){ return READ().filter(function(p){ return p.id === id; })[0] || null; }
  function kpOf(p){ return p.kind==='reading' ? '阅读理解' : p.kind==='cloze' ? '完形填空' : '七选五'; }

  /* ---------- 列表 ---------- */
  function paintList(box){
    var arr = READ().filter(function(p){
      if(st.kind !== 'all' && p.kind !== st.kind) return false;
      if(st.topic !== 'all' && p.topic !== st.topic) return false;
      return true;
    });
    var byKind = {reading:0, cloze:0, sevenfive:0};
    READ().forEach(function(p){ byKind[p.kind]++; });

    box.innerHTML =
      '<div class="toolbar" style="margin-top:0">' +
        '<div class="chips" id="rd-kind">' +
          [['all','全部 '+READ().length],['reading','阅读 '+byKind.reading],
           ['cloze','完形 '+byKind.cloze],['sevenfive','七选五 '+byKind.sevenfive]]
            .map(function(a){ return '<button class="chip'+(st.kind===a[0]?' on':'')+'" data-rk="'+a[0]+'">'+a[1]+'</button>'; }).join('') +
        '</div>' +
        '<span class="hint" style="margin-left:auto">先通读，再做题</span>' +
      '</div>' +
      '<div class="chips" id="rd-topic" style="margin:10px 0 16px">' +
        ['all'].concat(TOPICS).map(function(t){
          return '<button class="chip'+(st.topic===t?' on':'')+'" data-rt="'+t+'">'+(t==='all'?'全部话题':t)+'</button>';
        }).join('') +
      '</div>' +
      (arr.length ?
        '<div class="rd-list">' + arr.map(function(p){
          return '<article class="rd-card" data-ropen="' + p.id + '">' +
            '<div class="rd-top"><span class="rd-k k-'+p.kind+'">'+KIND[p.kind]+'</span>' +
              '<span class="rd-topic">'+esc(p.topic)+'</span>' +
              '<span class="rd-lv">'+esc(p.level||'')+'</span></div>' +
            '<h3>'+esc(p.title)+'</h3>' +
            '<p class="rd-abs">'+esc(String(p.text).replace(/\{\{\d+\}\}/g,'___').slice(0,88))+'…</p>' +
            '<div class="rd-foot">' +
              '<span>'+(p.kind==='reading' ? p.qs.length+' 道题' : p.blanks.length+' 个空')+'</span>' +
              '<span class="rd-go">开始 ›</span>' +
            '</div>' +
          '</article>';
        }).join('') + '</div>'
      : '<div class="empty">这个话题下还没有文章。</div>');
  }

  /* ---------- 短文渲染 ---------- */
  function para(p){
    /* 按空行分段；段内的 {{n}} 换成带圈数字，答过的高亮 */
    return String(p.text).split(/\n\s*\n/).map(function(seg){
      var out = '', last = 0, m, re = /\{\{(\d+)\}\}/g;
      while((m = re.exec(seg))){
        out += esc(seg.slice(last, m.index));
        var n = m[1], v = st.pick[n];
        out += '<b class="rd-bk' + (v != null ? ' on' : '') + '" data-bk="' + n + '">' + n + '</b>';
        last = m.index + m[0].length;
      }
      out += esc(seg.slice(last));
      return '<p>' + out.replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function letter(i){ return 'ABCDEFG'[i]; }

  function blankRows(p){
    if(p.kind === 'cloze'){
      return '<div class="clz-wrap">' + p.blanks.map(function(b, i){
        var n = String(i + 1), v = st.pick[n];
        return '<div class="clz' + (st.done ? (v === b.ans ? ' ok' : ' bad') : '') + '">' +
          '<div class="clz-h"><b>' + n + '</b>' +
            (st.done ? '<span class="clz-mark">' + (v === b.ans ? '✓' : '✗ 应选 ' + letter(b.ans)) + '</span>' : '') +
          '</div>' +
          '<div class="clz-opts">' + b.opts.map(function(o, oi){
            return '<button class="clz-o' + (v === oi ? ' on' : '') + (st.done && oi === b.ans ? ' right' : '') +
              (st.done && v === oi && v !== b.ans ? ' wrong' : '') +
              '" data-rb="' + n + '" data-ri="' + oi + '"' + (st.done ? ' disabled' : '') + '>' +
              '<i>' + letter(oi) + '</i><span>' + esc(o) + '</span></button>';
          }).join('') + '</div>' +
          (st.done && b.why ? '<div class="clz-why">' + esc(b.why) + '</div>' : '') +
        '</div>';
      }).join('') + '</div>';
    }
    /* 七选五：5 个空，A–G 七个选项 */
    return '<div class="sf-opts"><div class="sf-opts-h">备选句（A–G）</div>' +
      p.opts.map(function(o, i){
        return '<div class="sf-opt"><i>' + letter(i) + '</i><span>' + esc(String(o).replace(/^[A-G]\.\s*/, '')) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="clz-wrap">' + p.blanks.map(function(b, i){
        var n = String(i + 1), v = st.pick[n];
        var right = 'ABCDEFG'.indexOf(b.ans);
        return '<div class="clz sf' + (st.done ? (v === right ? ' ok' : ' bad') : '') + '">' +
          '<div class="clz-h"><b>' + n + '</b>' +
            (st.done ? '<span class="clz-mark">' + (v === right ? '✓' : '✗ 应选 ' + b.ans) + '</span>' : '') +
          '</div>' +
          '<div class="sf-chips">' + 'ABCDEFG'.split('').map(function(c, ci){
            return '<button class="sf-chip' + (v === ci ? ' on' : '') + (st.done && ci === right ? ' right' : '') +
              (st.done && v === ci && v !== right ? ' wrong' : '') +
              '" data-rb="' + n + '" data-ri="' + ci + '"' + (st.done ? ' disabled' : '') + '>' + c + '</button>';
          }).join('') + '</div>' +
          (st.done && b.why ? '<div class="clz-why">' + esc(b.why) + '</div>' : '') +
        '</div>';
      }).join('') + '</div>';
  }

  function qRows(p){
    return '<div class="rd-qs">' + p.qs.map(function(q, i){
      var n = String(i + 1), v = st.pick['q' + n];
      return '<div class="rd-q' + (st.done ? (v === q.ans ? ' ok' : ' bad') : '') + '">' +
        '<div class="rd-q-h"><b>' + (i + 1) + '</b><span>' + esc(q.q) + '</span></div>' +
        '<div class="rd-opts">' + q.opts.map(function(o, oi){
          return '<button class="rd-o' + (v === oi ? ' on' : '') + (st.done && oi === q.ans ? ' right' : '') +
            (st.done && v === oi && v !== q.ans ? ' wrong' : '') +
            '" data-rq="' + n + '" data-ri="' + oi + '"' + (st.done ? ' disabled' : '') + '>' +
            '<i>' + letter(oi) + '</i><span>' + esc(o) + '</span></button>';
        }).join('') + '</div>' +
        (st.done && q.why ? '<div class="rd-why">' + esc(q.why) + '</div>' : '') +
      '</div>';
    }).join('') + '</div>';
  }

  /* ---------- 单篇 ---------- */
  function paintOne(box, p){
    var total = p.kind === 'reading' ? p.qs.length : p.blanks.length;
    var answered = 0;
    for(var k in st.pick){ if(st.pick[k] != null) answered++; }

    box.innerHTML =
      '<div class="rd-bar">' +
        '<button class="btn sm ghost" data-rback="1">‹ 回到列表</button>' +
        '<span class="rd-bar-t">' + KIND[p.kind] + ' · ' + esc(p.topic) + '</span>' +
        (st.done ? '<span class="rd-score ' + (st.score >= 0.8 ? 'good' : st.score >= 0.5 ? 'mid' : 'bad') + '">' +
          Math.round(st.score * total) + ' / ' + total + '</span>'
        : '<span class="rd-bar-n">已答 ' + answered + ' / ' + total + '</span>') +
      '</div>' +
      '<article class="rd-paper">' +
        '<h2 class="rd-title">' + esc(p.title) + '</h2>' +
        '<div class="rd-text">' + para(p) + '</div>' +
        (p.kind === 'reading' ? qRows(p) : blankRows(p)) +
      '</article>' +
      '<div class="rd-actions">' +
        (st.done
          ? '<button class="btn primary" data-rsubmit="1">再做一次</button>' +
            (st.score < 1 ? '<button class="btn" data-rmist="1">错题记进错题本</button>' : '') +
            '<button class="btn ghost" data-rback="1">换一篇</button>'
          : '<button class="btn primary" data-rsubmit="1"' + (answered < total ? ' disabled' : '') + '>交卷看答案</button>' +
            '<button class="btn ghost" data-rback="1">先不看</button>') +
      '</div>';
  }

  function openReading(id){
    var p = find(id);
    if(!p) return;
    st.open = id; st.pick = {}; st.done = false; st.score = null;
  }

  function grade(p){
    var total = p.kind === 'reading' ? p.qs.length : p.blanks.length;
    var right = 0;
    if(p.kind === 'reading'){
      p.qs.forEach(function(q, i){ if(st.pick['q' + (i + 1)] === q.ans) right++; });
    } else if(p.kind === 'cloze'){
      p.blanks.forEach(function(b, i){ if(st.pick[String(i + 1)] === b.ans) right++; });
    } else {
      p.blanks.forEach(function(b, i){
        if(st.pick[String(i + 1)] === 'ABCDEFG'.indexOf(b.ans)) right++;
      });
    }
    st.score = total ? right / total : 0;
    var z = Z();
    if(z.recordStat) z.recordStat('en', kpOf(p), st.score >= 0.6);
  }

  function toMistakes(p){
    var z = Z();
    if(!z.S || !Array.isArray(z.S.mistakes)) return 0;
    var ids = {};
    z.S.mistakes.forEach(function(m){ if(m.kp) ids[m.kp + '|' + m.q] = 1; });
    var added = 0;
    function put(ch, q, ansTxt, why){
      var key = ch + '|' + q;
      if(ids[key]) return;
      ids[key] = 1;
      var id = 'r' + Date.now().toString(36) + added;
      z.S.mistakes.unshift({
        id: id, sub: 'en', ch: ch, kp: ch,
        q: String(q).slice(0, 300), ans: String(ansTxt).slice(0, 200),
        why: String(why || '').slice(0, 600), times: 0,
        last: '', box: 0,
        next: (function(){ var d = new Date(); d.setDate(d.getDate() + 1);
          return z.dstr ? z.dstr(d) : ''; })(),
        created: z.todayStr ? z.todayStr() : ''
      });
      added++;
    }
    if(p.kind === 'reading'){
      p.qs.forEach(function(q, i){
        if(st.pick['q' + (i + 1)] === q.ans) return;
        put('阅读理解', '【' + p.title + '】' + q.q,
          letter(q.ans) + '. ' + q.opts[q.ans], q.why);
      });
    } else if(p.kind === 'cloze'){
      p.blanks.forEach(function(b, i){
        if(st.pick[String(i + 1)] === b.ans) return;
        put('完形填空', '【' + p.title + '】第 ' + (i + 1) + ' 空',
          letter(b.ans) + '. ' + b.opts[b.ans], b.why);
      });
    } else {
      p.blanks.forEach(function(b, i){
        var right = 'ABCDEFG'.indexOf(b.ans);
        if(st.pick[String(i + 1)] === right) return;
        var optTxt = String(p.opts[right] || '').replace(/^[A-G]\.\s*/, '');
        put('七选五', '【' + p.title + '】第 ' + (i + 1) + ' 空', b.ans + '. ' + optTxt, b.why);
      });
    }
    if(added){ z.save(); }
    return added;
  }

  /* ---------- 事件（委托一次，重绘不用重绑） ---------- */
  function bind(box){
    if(box._rdBound) return;
    box._rdBound = true;
    box.addEventListener('click', function(e){
      var t = e.target;
      if(!t || !box.contains(t)) return;
      var p = find(st.open);
      if(t.getAttribute('data-ropen')){
        openReading(t.getAttribute('data-ropen')); paint(box); return;
      }
      var rk = t.getAttribute('data-rk');
      if(rk){ st.kind = rk; paint(box); return; }
      var rt = t.getAttribute('data-rt');
      if(rt){ st.topic = rt; paint(box); return; }
      if(t.getAttribute('data-rback')){ st.open = ''; st.pick = {}; st.done = false; st.score = null; paint(box); return; }
      if(t.getAttribute('data-rsubmit')){
        if(!p) return;
        if(st.done){ st.pick = {}; st.done = false; st.score = null; paint(box); return; }
        var total = p.kind === 'reading' ? p.qs.length : p.blanks.length;
        var answered = 0;
        for(var k in st.pick){ if(st.pick[k] != null) answered++; }
        if(answered < total){ var z = Z(); if(z.toast) z.toast('还有 ' + (total - answered) + ' 个没答'); return; }
        grade(p); st.done = true; paint(box); return;
      }
      if(t.getAttribute('data-rmist')){
        if(!p) return;
        var n = toMistakes(p);
        var zz = Z();
        if(zz.toast) zz.toast(n ? n + ' 道错题已记进错题本' : '这些题错题本里已经有了');
        if(n && zz.render) zz.render(true);
        return;
      }
      var rb = t.getAttribute('data-rb');
      if(rb && !st.done){
        st.pick[rb] = Number(t.getAttribute('data-ri'));
        paint(box); return;
      }
      var rq = t.getAttribute('data-rq');
      if(rq && !st.done){
        st.pick['q' + rq] = Number(t.getAttribute('data-ri'));
        paint(box); return;
      }
    });
  }

  function paint(box){
    if(!box) return;
    var p = st.open ? find(st.open) : null;
    if(p) paintOne(box, p); else paintList(box);
    bind(box);
    var z = Z();
    if(z.renderMath) z.renderMath(box);
  }

  /* ---------- 独立页面 ---------- */
  function viewRead(view, arg){
    if(arg && find(arg)) openReading(arg);
    if(view.getAttribute('data-view') !== 'read'){
      view.setAttribute('data-view', 'read');
      st.open = st.open && find(st.open) ? st.open : '';
    }
    var total = READ().length;
    var mine = (Z().S && Z().S.stats && Z().S.stats.en) || {};
    var kps = ['阅读理解', '完形填空', '七选五'];
    view.innerHTML =
      '<section class="hero-sm">' +
        '<p class="eyebrow">科目三 · 阅读训练 · ' + total + ' 篇</p>' +
        '<h1>读懂比背完更值钱</h1>' +
        '<p class="lede">四川专升本英语里阅读和完形占的分最多，但光背单词做不动这两块。这里按话题分好，' +
          '每篇都是考试长度，做完立刻给解析——不只说对的为什么对，也说错的为什么错。</p>' +
        '<div class="prog-row">' + kps.map(function(k){
          var s = mine[k];
          var pct = s && s.n ? Math.round(s.r / s.n * 100) : 0;
          return '<div class="pr"><span>' + k + '</span><b>' + (s && s.n ? pct + '<em style="font-size:13px;font-style:normal;color:var(--ink3)"> % · ' + s.r + '/' + s.n + '</em>' : '—') + '</b></div>';
        }).join('') + '</div>' +
      '</section>' +
      '<div id="rd-body"></div>';
    paint(view.querySelector('#rd-body'));
  }

  /* 挂进路由表，导航和「更多」抽屉才认得 #/read */
  if(window.ZSB && window.ZSB.ROUTES) window.ZSB.ROUTES.read = viewRead;

  window.ZSB_READ = {
    view: viewRead,
    /* 英语页的「阅读」页签直接调这个，复用同一套状态 */
    paint: paint,
    state: st,
    reset: function(){ st.open = ''; st.pick = {}; st.done = false; st.score = null; }
  };
})();
