/* ===== 整卷模考（v2.5.0）=====
   套卷页是「一科一套、单独计时」。真实考试是三科连着考：中间不休息，
   时间自己分配，一科花超了另一科就得赶——这件事原来练不到。

   这里把三科各选一套，拼成一份 180 分钟的长卷：一份总倒计时，
   题目按计算机 → 高数 → 英语排下去，交卷后按三科分别给分。

   为什么不做成三份卷子分别计时：那和现有套卷没区别。
   整卷模考的价值就是「在一口长气里自己分配时间」。
*/
(function(){
'use strict';

  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };

  var SUBS = ['cs','math','en'];
  var SUBMETA = {cs:{name:'计算机',cls:'cs'}, math:{name:'高数',cls:'math'}, en:{name:'英语',cls:'en'}};
  var KEY = 'zsb-mock-last';

  var st = {
    stage:'plan',      // plan | run | done
    sel:{cs:'', math:'', en:''},
    items:[],          // [{p, q, k}] 摊平后的题目
    picks:{},          // 键：题号（数字）→ 选中下标
    idx:0,
    total:0,           // 总秒数
    left:0,
    tick:null,
    startedAt:0,
    submitted:false,
    result:null
  };

  function EXAMS(){ return window.EXAM_DATA || []; }
  function papersOf(sub){ return EXAMS().filter(function(p){ return p.sub===sub; }); }

  function defaultSel(){
    var o = {};
    SUBS.forEach(function(s){ var a = papersOf(s); o[s] = a.length ? a[0].id : ''; });
    return o;
  }

  function fmt(sec){
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec/3600), m = Math.floor(sec%3600/60), s = sec%60;
    return h ? (h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'))
             : (String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'));
  }

  /* ---------- 拼卷 ---------- */
  function buildItems(){
    var items = [], total = 0;
    SUBS.forEach(function(s){
      var p = EXAMS().filter(function(x){ return x.id===st.sel[s]; })[0];
      if(!p) return;
      total += (p.time||60)*60;
      p.qs.forEach(function(q){ items.push({p:p, q:q}); });
    });
    st.items = items;
    st.total = total;
    return items.length;
  }

  /* ---------- 列表/计划页 ---------- */
  function viewMock(view){
    st.tick && clearInterval(st.tick);
    st.tick = null;
    if(!Object.keys(st.sel).length || !st.sel.cs) st.sel = defaultSel();
    if(st.stage==='run' && st.items.length) return paintRun(view);
    if(st.stage==='done' && st.result) return paintResult(view);
    paintPlan(view);
  }

  function paintPlan(view){
    var rows = SUBS.map(function(s, i){
      var a = papersOf(s), cur = st.sel[s] || (a[0] && a[0].id) || '';
      return '<div class="mock-seg s-'+s+'">' +
        '<span class="ms-n">'+(i+1)+'</span>' +
        '<b>'+SUBMETA[s].name+'</b>' +
        (a.length
          ? '<select class="ms-sel" data-mock-sub="'+s+'">' + a.map(function(p){
              return '<option value="'+esc(p.id)+'"'+(p.id===cur?' selected':'')+'>' +
                esc(p.title) + '（'+p.time+' 分钟 · '+p.qs.length+' 题 · '+p.total+' 分）</option>';
            }).join('') + '</select>'
          : '<span class="ms-t">这一科还没有卷子</span>') +
        '<span class="ms-t">'+(a.length ? '可选 '+a.length+' 套' : '')+'</span>' +
        '</div>';
    }).join('');

    var totalMin = 0, qn = 0;
    SUBS.forEach(function(s){
      var p = EXAMS().filter(function(x){ return x.id===st.sel[s]; })[0];
      if(p){ totalMin += (p.time||60); qn += p.qs.length; }
    });

    view.innerHTML =
      '<section class="hero-sm mock-hero">' +
        '<p class="eyebrow">整卷模考 · 三科连考</p>' +
        '<h1>'+totalMin+' 分钟，一口气做完三科</h1>' +
        '<p class="lede">套卷页是一科一套、各算各的时间；这里是真考试的节奏——计算机、高数、英语连着考，一份总倒计时，' +
          '时间怎么分配由你自己定。交卷后三科分别给分，哪一科拖了后腿一眼能看出来。</p>' +
      '</section>' +
      '<div class="panel mock-plan"><div class="panel-head"><h2>选卷</h2><span class="hint">默认用各科第一套</span></div>' +
        '<div class="mock-order">' + rows + '</div>' +
        '<p class="hint mock-note">三科按顺序排：计算机 → 高数 → 英语。中途可以跳题、看答题卡，但计时不会停。</p>' +
        '<div class="mock-run"><span>共 <b>'+qn+'</b> 题 · 合计 <b>'+totalMin+'</b> 分钟</span>' +
          '<button class="btn primary" data-act="mkstart"'+(qn?'':' disabled')+'>开始模考</button></div>' +
      '</div>';
  }

  /* ---------- 作答页 ---------- */
  function start(){
    if(!buildItems()){ if(window.ZSB) ZSB.toast('没有可用的卷子'); return; }
    st.stage='run'; st.picks={}; st.idx=0; st.left=st.total; st.submitted=false;
    st.startedAt=Date.now(); st.result=null;
    var v = document.getElementById('view');
    if(v) paintRun(v);
    st.tick = setInterval(function(){
      /* 用户点了别的导航就走了：这里要自己停表，否则计时器空转 */
      if(!document.getElementById('mk-clock')){ clearInterval(st.tick); st.tick=null; return; }
      st.left--;
      var el = document.getElementById('mk-clock');
      if(el){
        el.textContent = fmt(st.left);
        el.className = 'mock-clock' + (st.left<=300?' warn':'');
      }
      if(st.left<=0){ clearInterval(st.tick); st.tick=null; submit(true); }
    }, 1000);
  }

  function paintRun(view){
    var it = st.items[st.idx];
    if(!it){ paintPlan(view); return; }
    var q = it.q, p = it.p, picked = st.picks[st.idx];
    var done = Object.keys(st.picks).length;
    var seg = p.sub;

    view.innerHTML =
      '<div class="mock-paper">' +
        '<div class="mock-top">' +
          '<div><span class="mock-segname s-'+seg+'">'+SUBMETA[seg].name+'</span> ' +
            '<span class="hint">'+esc(p.title)+'</span></div>' +
          '<div class="mock-clock'+(st.left<=300?' warn':'')+'" id="mk-clock">'+fmt(st.left)+'</div>' +
        '</div>' +
        '<div class="bar mock-prog"><i style="width:'+Math.round(done/st.items.length*100)+'%"></i></div>' +
        '<div class="mock-q">' +
          '<div class="mock-q-h"><span>第 '+(st.idx+1)+' / '+st.items.length+' 题</span>' +
            '<span class="hint">'+esc(q.ch||'')+'</span></div>' +
          '<p class="q-stem">'+esc(q.q)+'</p>' +
          '<div class="mock-opts">' + q.opts.map(function(o,k){
            var judge = q.tf===true || (q.tf===undefined && q.opts.length===2);
            return '<button class="mock-o'+(picked===k?' on':'')+'" data-act="mkpick" data-k="'+k+'">' +
              '<i>'+(judge?(k===0?'对':'错'):'ABCD'[k])+'</i><span>'+esc(o)+'</span></button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="mock-foot">' +
          '<button class="btn" data-act="mkprev"'+(st.idx===0?' disabled':'')+'>上一题</button>' +
          '<button class="btn" data-act="mksheet">答题卡</button>' +
          (st.idx===st.items.length-1
            ? '<button class="btn primary" data-act="mksubmit">交卷</button>'
            : '<button class="btn primary" data-act="mknext">下一题</button>') +
        '</div>' +
      '</div>' +
      '<div class="ex-mask" id="mk-mask" hidden><div class="ex-sheet" id="mk-sheet"></div></div>';
    if(window.ZSB && window.ZSB.renderMath) window.ZSB.renderMath(view);
  }

  function openSheet(){
    var mask = document.getElementById('mk-mask'); if(!mask) return;
    var parts = [];
    var lastSub = '';
    st.items.forEach(function(it, k){
      if(it.p.sub !== lastSub){
        lastSub = it.p.sub;
        parts.push('<div class="sh-head">'+SUBMETA[lastSub].name+'</div>');
      }
      var cls = (st.picks[k]!==undefined ? ' done' : '') + (k===st.idx?' cur':'');
      parts.push('<button class="sh'+cls+'" data-act="mkjump" data-k="'+k+'">'+(k+1)+'</button>');
    });
    var sheet = document.getElementById('mk-sheet');
    sheet.innerHTML = '<div class="ex-sheet-head"><h3>答题卡</h3>' +
      '<button class="btn sm" data-act="mksheet">收起</button></div>' +
      '<div class="ex-grid">'+parts.join('')+'</div>' +
      '<p class="hint">灰色是还没答的，点数字直接跳过去。</p>' +
      '<button class="btn primary" style="width:100%;margin-top:10px" data-act="mksubmit">交卷</button>';
    mask.hidden = false;
  }
  function closeSheet(){
    var m = document.getElementById('mk-mask'); if(m) m.hidden = true;
  }

  /* ---------- 交卷 ---------- */
  function submit(auto){
    if(st.submitted || st.stage!=='run') return;
    var blank = st.items.length - Object.keys(st.picks).length;
    if(!auto && blank>0 && !confirm('还有 '+blank+' 题没答，确定交卷？')) return;
    st.submitted = true;
    clearInterval(st.tick); st.tick = null;
    var used = st.total - Math.max(0, st.left);

    var per = {}, rightAll = 0, scoreAll = 0, totalAll = 0;
    st.items.forEach(function(it, k){
      var s = it.p.sub;
      per[s] = per[s] || {n:0, r:0, score:0, total:0};
      var ok = st.picks[k]===it.q.ans;
      per[s].n++;
      per[s].total += it.p.total / it.p.qs.length;
      if(ok){ per[s].r++; rightAll++; per[s].score += it.p.total / it.p.qs.length; }
      if(window.ZSB && window.ZSB.recordStat) window.ZSB.recordStat(s, it.q.ch, ok);
    });
    SUBS.forEach(function(s){ if(per[s]){ per[s].total = Math.round(per[s].total); per[s].score = Math.round(per[s].score); totalAll += per[s].total; } });
    scoreAll = Math.round(totalAll * rightAll / Math.max(1, st.items.length));
    /* 上面用「总分 × 总对率」算总分，比三科各自四舍五入再加起来更稳 */
    SUBS.forEach(function(s){ if(per[s]) per[s].score = Math.round(per[s].total * per[s].r / Math.max(1, per[s].n)); });
    if(window.ZSB && window.ZSB.save) window.ZSB.save();

    st.result = {per:per, right:rightAll, n:st.items.length, score:scoreAll, total:totalAll, used:used};
    try{ localStorage.setItem(KEY, JSON.stringify({at:new Date().toISOString(), score:scoreAll, total:totalAll, used:used})); }catch(e){}
    st.stage = 'done';
    var v = document.getElementById('view');
    if(v) paintResult(v);
  }

  function paintResult(view){
    var r = st.result; if(!r){ paintPlan(view); return; }
    var last = null;
    try{ last = JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){}
    var bars = SUBS.map(function(s){
      var d = r.per[s]; if(!d) return '';
      var pct = Math.round(d.score/Math.max(1,d.total)*100);
      return '<div class="mock-bar mb-'+s+'">' +
        '<span class="mb-n">'+SUBMETA[s].name+'</span>' +
        '<span class="bar"><i style="width:'+pct+'%;background:var(--'+s+')"></i></span>' +
        '<span class="mb-v">'+d.score+' / '+d.total+'</span></div>';
    }).join('');

    view.innerHTML =
      '<section class="mock-report">' +
        '<p class="eyebrow">整卷模考 · 交卷</p>' +
        '<div class="mock-total">' +
          '<div class="mock-big">'+r.score+'<em> / '+r.total+'</em></div>' +
          '<p class="mock-sub">答对 '+r.right+' / '+r.n+' 题 · 用时 '+fmt(r.used)+
            (last?' · 上次 '+last.score+' 分':'')+'</p>' +
        '</div>' +
        '<div class="mock-bars">'+bars+'</div>' +
      '</section>' +
      '<div class="panel"><div class="panel-head"><h2>下一步</h2><span class="hint">错的直接存进错题本，下次按排程复习</span></div>' +
        '<div class="mock-actions"><button class="btn primary" data-act="mksavewrong">错题存进错题本</button>' +
          '<button class="btn" data-act="mkprint">打印三科合集</button>' +
          '<button class="btn" data-act="mkprintans">打印（含答案）</button>' +
          '<button class="btn" data-act="mkagain">再来一遍</button>' +
          '<button class="btn" data-act="mkplan">换卷</button></div>' +
      '</div>';
  }

  function saveWrong(){
    var Z = window.ZSB; if(!Z || !Z.S) return;
    var n = 0;
    st.items.forEach(function(it, k){
      if(st.picks[k]===it.q.ans) return;
      var q = it.q;
      if(Z.S.mistakes.some(function(m){ return m.q===q.q; })) return;
      Z.S.mistakes.unshift({
        id:'m'+Date.now()+Math.floor(Math.random()*1000), sub:it.p.sub, ch:q.ch||'',
        q:q.q, ans:q.opts[q.ans], why:q.exp||'', times:0, last:'',
        box:0, next:'', created:Z.todayStr ? Z.todayStr() : ''
      });
      n++;
    });
    Z.save();
    Z.toast(n ? ('已存入 '+n+' 道错题') : '这些题已经在错题本里了');
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-act]');
    if(!t) return;
    var act = t.dataset.act, k;
    if(act==='mkstart'){ e.preventDefault(); start(); return; }
    if(act==='mkpick'){
      if(st.stage!=='run') return;
      k = Number(t.dataset.k);
      st.picks[st.idx] = k;
      var v = document.getElementById('view'); if(v) paintRun(v);
      return;
    }
    if(act==='mknext'){ st.idx = Math.min(st.idx+1, st.items.length-1); paintRun(document.getElementById('view')); return; }
    if(act==='mkprev'){ st.idx = Math.max(st.idx-1, 0); paintRun(document.getElementById('view')); return; }
    if(act==='mksheet'){
      var m = document.getElementById('mk-mask');
      if(m && !m.hidden) closeSheet(); else openSheet();
      return;
    }
    if(act==='mkjump'){ st.idx = Number(t.dataset.k); closeSheet(); paintRun(document.getElementById('view')); return; }
    if(act==='mksubmit'){ closeSheet(); submit(false); return; }
    if(act==='mksavewrong'){ saveWrong(); return; }
    if(act==='mkprint' || act==='mkprintans'){
      var ids = Object.keys(st.sel).map(function(s){ return st.sel[s]; }).filter(Boolean);
      if(!window.ZSB_PRINT_COMBO){ Z.toast('打印模块没加载'); return; }
      window.ZSB_PRINT_COMBO(ids, act==='mkprintans');
      return;
    }
    if(act==='mkagain'){ st.stage='plan'; st.result=null; st.items=[]; paintPlan(document.getElementById('view')); return; }
    if(act==='mkplan'){ st.stage='plan'; st.result=null; paintPlan(document.getElementById('view')); return; }
  });

  document.addEventListener('change', function(e){
    var t = e.target;
    if(!t || !t.getAttribute) return;
    var s = t.getAttribute('data-mock-sub');
    if(s){ st.sel[s] = t.value; paintPlan(document.getElementById('view')); }
  });

  window.ZSB_MOCK = { view:viewMock, state:st, start:start };
  if(window.ZSB && window.ZSB.ROUTES) window.ZSB.ROUTES.mock = viewMock;
})();
