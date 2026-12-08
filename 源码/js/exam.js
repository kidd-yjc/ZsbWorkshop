/* ===== 套卷模式：计时 · 答题卡 · 交卷判分 · 逐题解析 ===== */
(function(){
  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var EXAMS = function(){ return window.EXAM_DATA || []; };
  var box = null;              // 当前容器
  var run = null;              // {paper, idx, picks[], startedAt, timerId, submitted, usedSec}

  function tex(root){
    if(!window.renderMathInElement) return;
    try{
      renderMathInElement(root,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});
    }catch(e){}
  }
  function stopTimer(){ if(run && run.timerId){ clearInterval(run.timerId); run.timerId = null; } }
  function say(msg){
    if(window.ZSB && window.ZSB.toast){ window.ZSB.toast(msg); } else { alert(msg); }
  }
  /* 退出本卷：不能只写 location.hash —— 从套卷列表进卷时 hash 已经是 #/exam，
     再赋值同值不会触发 hashchange，按钮会「点了没反应」。 */
  function exitPaper(){
    stopTimer(); run = null;
    var want = '#/exam';
    if(location.hash === want){ if(window.ZSB && window.ZSB.render) window.ZSB.render(); }
    else { location.hash = want; }
  }
  function fmt(s){ s=Math.max(0,s|0); return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); }
  function best(id){
    try{ var o=JSON.parse(localStorage.getItem('zsb-exam-best')||'{}'); return o[id]||null; }catch(e){ return null; }
  }
  function setBest(id, score){
    try{
      var o=JSON.parse(localStorage.getItem('zsb-exam-best')||'{}');
      if(!o[id] || score>o[id].score) o[id]={score:score, at:new Date().toISOString().slice(0,10)};
      localStorage.setItem('zsb-exam-best', JSON.stringify(o));
    }catch(e){}
  }

  /* ---------- 成绩历史（v2.2.0） ----------
     原来只有 zsb-exam-best 的「最高分」一个数字，练了二十套也看不出有没有进步。
     这里每次交卷追加一条，学习报告页据此画正确率折线。
     只留最近 200 条：手机 localStorage 有 5MB 上限，一年也做不了这么多套。 */
  var LOGKEY = 'zsb-exam-log';
  function readLog(){
    try{ var a=JSON.parse(localStorage.getItem(LOGKEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; }
  }
  function pushLog(rec){
    try{
      var a=readLog();
      a.push(rec);
      if(a.length>200) a=a.slice(a.length-200);
      localStorage.setItem(LOGKEY, JSON.stringify(a));
    }catch(e){}
  }
  /* 给报告页用：按时间正序返回 [{at, sub, score, total, right, n, sec}] */
  window.ZSBExams = {
    log: readLog,
    /* 按科目分组，供折线图各画一条 */
    bySub: function(){
      var out = {cs:[], math:[], en:[]};
      readLog().forEach(function(r){ if(out[r.sub]) out[r.sub].push(r); });
      return out;
    },
    clear: function(){ try{ localStorage.removeItem(LOGKEY); }catch(e){} }
  };

  /* ---------- 列表 ---------- */
  function viewExam(view){
    stopTimer(); run = null;
    var list = EXAMS();
    view.innerHTML =
      '<section class="hero-sm">' +
        '<p class="eyebrow">套卷 · ' + list.length + ' 套</p>' +
        '<h1>掐时间做整卷</h1>' +
        '<p class="lede">按四川考纲题型自拟的仿真卷，单选与判断为主，交卷即出分并逐题给解析。做错的题勾一下就能进错题本。真题原卷涉及版权与考试院发布，本站不收录原文，只做同题型的仿真训练。</p>' +
      '</section>' +
      '<div class="exam-list">' +
      list.map(function(p){
        var b = best(p.id);
        return '<article class="exam-card" data-act="exopen" data-id="' + p.id + '">' +
          '<div class="ec-top"><span class="tag ' + p.sub + '">' + ({cs:'计算机',math:'高数',en:'英语'}[p.sub]||'') + '</span>' +
            '<span class="ec-time">' + p.time + ' 分钟 · ' + p.qs.length + ' 题 · ' + p.total + ' 分</span></div>' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<p class="ec-note">' + esc(p.note) + '</p>' +
          '<div class="ec-foot"><span>' + (b ? ('最好成绩 <b>' + b.score + '</b> 分 · ' + b.at) : '还没做过') + '</span><span class="ec-go">开卷 →</span></div>' +
        '</article>';
      }).join('') +
      '</div>' +
      '<div class="print-bar"><span class="pb-t">想打出来在纸上做？</span>' +
        list.map(function(p){
          return '<button class="btn sm" data-act="exprint" data-id="' + p.id + '">打印 ' + esc(p.title) + '</button>';
        }).join('') +
        '<button class="btn sm ghost" data-act="exprintans" data-id="' + list[0].id + '">答案版</button>' +
      '</div>' +
      '<p class="hint" style="margin-top:14px">提示：卷子用浏览器本地存储记成绩，换设备/清缓存会丢，重要成绩建议自己记一下。</p>';
  }

  /* ---------- 开卷 ---------- */
  function openPaper(id){
    var p = EXAMS().filter(function(x){ return x.id===id; })[0];
    if(!p) return;
    run = { paper:p, idx:0, picks:new Array(p.qs.length).fill(null), startedAt:Date.now(), timerId:null, submitted:false, usedSec:0 };
    var view = document.getElementById('view');
    view.innerHTML = '<div class="ex-topbar"><button class="btn sm" data-act="exback">← 退出本卷</button>' +
      '<span class="hint">' + p.qs.length + ' 题 · 满分 ' + p.total + ' 分</span></div><div id="ex-body"></div>';
    /* 这里直接改了 #view，绕过了 ZSB.render()，所以要自己补上导航高亮 */
    var nav = document.getElementById('nav');
    if(nav){
      Array.prototype.forEach.call(nav.querySelectorAll('a'), function(a){
        a.classList.toggle('on', a.getAttribute('data-nav') === 'exam');
      });
    }
    if(window.ZSB && window.ZSB.setCur) window.ZSB.setCur('exam');
    renderRun();
    run.timerId = setInterval(function(){
      var el = document.getElementById('ex-timer');
      /* 用户中途点了别的导航离开本卷时 #ex-body 已经不在了，
         这里要主动停表，否则计时器会一直空转下去。 */
      if(!document.getElementById('ex-body')){ stopTimer(); return; }
      if(!el || !run || run.submitted) return;
      run.usedSec = Math.floor((Date.now()-run.startedAt)/1000);
      el.textContent = fmt(run.usedSec);
      if(run.usedSec >= run.paper.time*60){ clearInterval(run.timerId); submit(true); }
    }, 1000);
  }

  function renderRun(){
    box = document.getElementById('ex-body');
    if(!box || !run) return;
    var p = run.paper, i = run.idx, q = p.qs[i], picked = run.picks[i];
    var done = run.picks.filter(function(v){ return v!==null; }).length;
    box.innerHTML =
      '<div class="ex-bar">' +
        '<div class="ex-bar-l"><span class="ex-name">' + esc(p.title) + '</span>' +
          '<span class="ex-prog">' + done + '/' + p.qs.length + '</span></div>' +
        '<div class="ex-timer" id="ex-timer">' + fmt(run.usedSec) + '</div>' +
      '</div>' +
      '<div class="bar" style="margin:8px 0 16px"><i style="width:' + Math.round(done/p.qs.length*100) + '%;background:var(--ink)"></i></div>' +

      '<div class="q-card">' +
        '<div class="q-head"><span class="q-no">第 ' + (i+1) + ' 题</span><span class="hint">' + esc(q.ch||'') + '</span></div>' +
        '<p class="q-stem">' + esc(q.q) + '</p>' +
        q.opts.map(function(o,k){
          /* 判断题：优先看数据里显式标的 tf，回退到「只有两个选项」的旧约定 */
          var judge = q.tf === true || (q.tf === undefined && q.opts.length === 2);
          return '<button class="opt ' + (picked===k?'on':'') + '" data-act="expick" data-k="' + k + '">' +
            '<span class="k">' + (judge ? (k===0?'对':'错') : 'ABCD'[k]) + '</span><span>' + esc(o) + '</span></button>';
        }).join('') +
        '<div class="ex-nav">' +
          '<button class="btn" data-act="exprev" ' + (i===0?'disabled':'') + '>上一题</button>' +
          '<button class="btn" data-act="exsheet">答题卡</button>' +
          (i===p.qs.length-1
            ? '<button class="btn primary" data-act="exsubmit">交卷</button>'
            : '<button class="btn primary" data-act="exnext">下一题</button>') +
        '</div>' +
      '</div>' +

      '<div class="ex-mask" id="ex-mask" hidden><div class="ex-sheet" id="ex-sheet"></div></div>';

    tex(box);
  }

  function openSheet(){
    var p = run.paper;
    var sheet = document.getElementById('ex-sheet'), mask = document.getElementById('ex-mask');
    if(!sheet||!mask) return;
    sheet.innerHTML = '<div class="ex-sheet-head"><h3>答题卡</h3><button class="btn sm" data-act="exsheet">收起</button></div>' +
      '<div class="ex-grid">' + p.qs.map(function(q,k){
        var cls = run.picks[k]===null ? '' : ' done';
        if(k===run.idx) cls += ' cur';
        return '<button class="sh' + cls + '" data-act="exjump" data-k="' + k + '">' + (k+1) + '</button>';
      }).join('') + '</div>' +
      '<p class="hint">灰色是还没答的，点数字直接跳过去。</p>' +
      '<button class="btn primary" style="width:100%;margin-top:10px" data-act="exsubmit">交卷</button>';
    mask.hidden = false;
  }
  function closeSheet(){ var m=document.getElementById('ex-mask'); if(m) m.hidden = true; }

  /* ---------- 交卷 ---------- */
  function submit(auto){
    if(!run || run.submitted) return;
    var blank = run.picks.filter(function(v){ return v===null; }).length;
    if(!auto && blank>0 && !confirm('还有 ' + blank + ' 题没答，确定交卷？')) return;
    stopTimer();
    run.submitted = true;
    run.usedSec = Math.floor((Date.now()-run.startedAt)/1000);
    var p = run.paper;
    var right = p.qs.reduce(function(s,q,k){ return s + (run.picks[k]===q.ans?1:0); }, 0);
    var score = Math.round(right/p.qs.length*p.total);
    setBest(p.id, score);
    pushLog({at:new Date().toISOString(), sub:p.sub, paper:p.id, title:p.title,
             score:score, total:p.total, right:right, n:p.qs.length, sec:run.usedSec});
    /* 交卷时把每一题的对错按章节累加进 S.stats，报告页热力图直接读。
       套卷和自测（js/app.js 的 qnext）记的是同一个桶，口径一致。 */
    if(window.ZSB && window.ZSB.recordStat){
      p.qs.forEach(function(q, k){ window.ZSB.recordStat(p.sub, q.ch, run.picks[k]===q.ans); });
      window.ZSB.save();
    }
    renderResult(right, score);
  }

  function renderResult(right, score){
    var p = run.paper, total = p.qs.length;
    var wrong = [];
    p.qs.forEach(function(q,k){ if(run.picks[k]!==q.ans) wrong.push({q:q, k:k, pick:run.picks[k]}); });
    var lvl = score>=85 ? '稳了，这套可以放过' : score>=60 ? '及格线附近，错题逐个补' : '基础还有洞，回章节再过一遍';
    box.innerHTML =
      '<div class="panel" style="text-align:center">' +
        '<p class="eyebrow">' + esc(p.title) + '</p>' +
        '<h2 style="font-size:46px;margin:6px 0;color:' + (score>=85?'var(--green)':score>=60?'var(--ink)':'var(--accent)') + '">' + score + '<small style="font-size:16px;color:var(--ink3)"> / ' + p.total + '</small></h2>' +
        '<p class="lede" style="margin:4px auto 6px">答对 ' + right + ' / ' + total + ' 题 · 用时 ' + fmt(run.usedSec) + ' · ' + lvl + '</p>' +
        '<div class="review-actions">' +
          '<button class="btn primary" data-act="exsave">错题存进错题本</button>' +
          '<button class="btn" data-act="exagain">再考一次</button>' +
          '<button class="btn" data-act="exback">换一套</button>' +
          '<button class="btn" data-act="exprint" data-id="' + p.id + '">打印这套</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel"><div class="panel-head"><h2>逐题解析</h2><span class="hint">' + wrong.length + ' 题错</span></div>' +
        p.qs.map(function(q,k){
          var ok = run.picks[k]===q.ans, pick = run.picks[k];
          return '<div class="ex-item ' + (ok?'ok':'no') + '">' +
            '<div class="ei-head"><span class="ei-no">' + (k+1) + '</span>' +
              '<span class="tag ' + p.sub + '">' + esc(q.ch||'') + '</span>' +
              '<span class="ei-flag">' + (ok?'✓ 对':(pick===null?'未答':'✗ 错')) + '</span></div>' +
            '<div class="ei-q">' + esc(q.q) + '</div>' +
            '<div class="ei-a">正确答案：' + esc(q.opts[q.ans]) + (pick===null?'':'　你选：' + esc(q.opts[pick])) + '</div>' +
            '<div class="ei-exp">' + esc(q.exp||'') + '</div>' +
          '</div>';
        }).join('') +
      '</div>';
    tex(box);
    run._wrong = wrong;
  }

  function saveWrong(){
    if(!run || !run._wrong || !run._wrong.length){ say('这套没错题，不用存。'); return; }
    var S = window.ZSB.S, n = 0;
    run._wrong.forEach(function(o){
      var q = o.q;
      if(S.mistakes.some(function(m){ return m.q===q.q; })) return;
      S.mistakes.unshift({
        id:'m'+Date.now()+Math.floor(Math.random()*1000), sub:run.paper.sub, ch:q.ch||'',
        q:q.q, ans:q.opts[q.ans], why:q.exp||'', times:0, last:'',
        created:new Date().toISOString().slice(0,10)
      });
      n++;
    });
    window.ZSB.save();
    say(n ? ('已存入 ' + n + ' 道错题') : '这些题已经在错题本里了');
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-act]');
    if(!t) return;
    var act = t.dataset.act, k;
    if(act==='exopen'){ e.preventDefault(); openPaper(t.dataset.id); return; }
    if(act==='expick'){
      if(!run || run.submitted) return;
      k = Number(t.dataset.k);
      run.picks[run.idx] = k;
      Array.prototype.forEach.call(document.querySelectorAll('[data-act="expick"]'), function(b){
        b.classList.toggle('on', Number(b.dataset.k)===k);
      });
      var n = document.querySelector('.ex-prog');
      if(n) n.textContent = run.picks.filter(function(v){ return v!==null; }).length + '/' + run.paper.qs.length;
      return;
    }
    if(act==='exnext'){ if(!run) return; run.idx = Math.min(run.idx+1, run.paper.qs.length-1); renderRun(); return; }
    if(act==='exprev'){ if(!run) return; run.idx = Math.max(run.idx-1, 0); renderRun(); return; }
    if(act==='exsheet'){ if(!run){ return; } var m=document.getElementById('ex-mask'); if(m && !m.hidden){ closeSheet(); } else { openSheet(); } return; }
    if(act==='exjump'){ if(!run) return; run.idx = Number(t.dataset.k); closeSheet(); renderRun(); return; }
    if(act==='exsubmit'){ if(!run) return; closeSheet(); submit(false); return; }
    if(act==='exsave'){ saveWrong(); return; }
    if(act==='exagain'){ var id=run.paper.id; openPaper(id); return; }
    if(act==='exprint'){
      if(window.ZSB_PRINT_PAPER) window.ZSB_PRINT_PAPER(t.dataset.id, false);
      else say('打印模块没加载');
      return;
    }
    if(act==='exprintans'){
      if(window.ZSB_PRINT_PAPER) window.ZSB_PRINT_PAPER(t.dataset.id, true);
      else say('打印模块没加载');
      return;
    }
    if(act==='exback'){ e.preventDefault(); exitPaper(); return; }
  });

  window.viewExam = viewExam;
  if(window.ZSB && window.ZSB.ROUTES){ window.ZSB.ROUTES.exam = viewExam; if(/^#\/?exam(\/|$)/.test(location.hash)) window.ZSB.render(); }
})();



