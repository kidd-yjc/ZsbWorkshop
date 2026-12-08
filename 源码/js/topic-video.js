/* ===== 专题网课：把 B 站课程挂到每一个章节/专题上 =====
   1) 章节标题下自动插入一条「本专题网课」，点一下就在站内播放器打开；
   2) #/topics 页把三科 25 个专题和对应课程列全。
*/
(function(){
  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };

  function all(){ return window.VIDEO_DATA || []; }

  function mathIdByName(name){
    var chs = (window.MATH_DATA || {}).chapters || [];
    for(var i = 0; i < chs.length; i++){ if(chs[i].name === name) return chs[i].id; }
    return null;
  }

  function forChapter(name, sub){
    var key = String(name||'').trim();
    var mid = mathIdByName(key);          // 高数章节标题是中文名，先反查成 m1~m10
    if(mid) return forMathId(mid);
    return all().filter(function(v){
      if(sub && v.sub !== sub) return false;
      if(v.mch && /^m\d+$/.test(key)) return v.mch.indexOf(key) >= 0;
      return (v.chs || []).indexOf(key) >= 0;
    });
  }
  function forMathId(id){ return all().filter(function(v){ return (v.mch||[]).indexOf(id) >= 0; }); }

  function bar(v, label){
    return '<button class="topic-video" data-tv="' + esc(v.bv) + '" data-tt="' + esc(v.title) + '" data-ts="' + v.sub + '">' +
      '<span class="tv-badge">' + esc(v.type) + '</span>' +
      '<span class="tv-title">' + esc(v.title) + '</span>' +
      '<span class="tv-go">' + (label || '播放') + ' ›</span>' +
    '</button>';
  }

  /* ---------- 章节内注入 ---------- */
  function inject(){
    var heads = document.querySelectorAll('.chapter-head');
    Array.prototype.forEach.call(heads, function(h){
      if(h.nextElementSibling && h.nextElementSibling.classList && h.nextElementSibling.classList.contains('topic-video-wrap')) return;
      if(h.hasAttribute('data-tv-done')) return;
      var name = (h.querySelector('h2') || h).textContent.trim();
      var list = forChapter(name);
      if(!list.length) return;
      var v = list[0];
      var node = document.createElement('div');
      node.className = 'topic-video-wrap';
      node.innerHTML = bar(v, '本专题') + (list.length > 1 ? '<span class="tv-more">还有 ' + (list.length-1) + ' 节 · <a href="#/topics">看全表</a></span>' : '');
      h.setAttribute('data-tv-done','1');
      h.parentNode.insertBefore(node, h.nextSibling);
    });

    /* 英语语法专题：折叠面板里挂一条 */
    var accs = document.querySelectorAll('.acc');
    Array.prototype.forEach.call(accs, function(a){
      if(a.getAttribute('data-tv-done')) return;
      var sum = a.querySelector('summary');
      var body = a.querySelector('.acc-body');
      if(!sum || !body) return;
      /* 标题只取 <summary> 里的第一个 <span>：v3.0.0 起 summary 右侧多了一个
         「N 例句 · M 题」的 <em class="acc-tag">，用 textContent 会把标签文字
         一起拼进标题，forChapter 按名字就匹配不到网课了（曾经整块静默失效）。 */
      var tEl = sum.querySelector('span') || sum;
      var title = tEl.textContent.trim();
      var list = forChapter(title, 'en');
      if(!list.length) return;
      a.setAttribute('data-tv-done','1');
      var wrap = document.createElement('div');
      wrap.className = 'topic-video-wrap';
      wrap.innerHTML = bar(list[0], '本专题') + (list.length > 1 ? '<span class="tv-more">还有 ' + (list.length-1) + ' 节 · <a href="#/topics">看全表</a></span>' : '');
      body.appendChild(wrap);
    });
  }

  /* ---------- #/topics 全表 ---------- */
  function viewTopics(view){
    var CS = window.CS_DATA || [];
    var MATH = (window.MATH_DATA || {chapters:[]}).chapters || [];
    var EN = window.EN_DATA || {grammar:[], words:[], templates:[]};

    function group(title, rows){
      return '<div class="panel"><div class="panel-head"><h2>' + title + '</h2><span class="hint">' + rows.length + ' 个专题</span></div>' +
        rows.map(function(r){
          return '<div class="topic-row"><div class="tr-name">' + esc(r.name) + '<span class="tr-cnt">' + r.vs.length + ' 节</span></div>' +
            (r.vs.length ? r.vs.map(function(v){ return bar(v, '播放'); }).join('') : '<p class="hint">这个专题暂时只挂到整门精讲课，去网课页按科目挑。</p>') +
          '</div>';
        }).join('') + '</div>';
    }

    var csRows = Array.from(new Set(CS.map(function(c){ return c.ch; }))).map(function(ch){
      return {name: ch, vs: forChapter(ch, 'cs')};
    });
    var mRows = MATH.map(function(ch){ return {name: ch.name, vs: forMathId(ch.id)}; });
    var enRows = (EN.grammar || []).map(function(g){ return {name: g.title, vs: forChapter(g.title, 'en')}; });
    enRows.push({name:'核心词汇', vs: forChapter('核心词汇', 'en')});
    enRows.push({name:'作文模板', vs: forChapter('作文模板', 'en')});

    view.innerHTML =
      '<section class="hero-sm">' +
        '<p class="eyebrow">专题网课</p>' +
        '<h1>一章一课，跟着走</h1>' +
        '<p class="lede">每个章节都挂了对应的 B 站公开课，点开就在站内播放器里看，不用来回找。课程版权归 UP 主，本站只做嵌入与索引；换课改 <b>js/data-video.js</b> 里的 bv 就行。</p>' +
      '</section>' +
      group('计算机基础 · 7 章', csRows) +
      group('高等数学 · 10 章', mRows) +
      group('大学英语 · 8 个语法专题 + 词汇写作', enRows) +
      '<p class="hint">提示：高数的整门精讲课（v07）覆盖全部十章，所以每章都会出现它；想看真题讲解就点同章下面的「真题」那条。</p>';
  }

  window.viewTopics = viewTopics;
  if(window.ZSB && window.ZSB.ROUTES){ window.ZSB.ROUTES.topics = viewTopics; if(/^#\/?topics(\/|$)/.test(location.hash)) window.ZSB.render(); }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-tv]');
    if(!b) return;
    e.preventDefault();
    if(window.ZSB_PLAY) window.ZSB_PLAY(b.getAttribute('data-tv'), b.getAttribute('data-tt'), b.getAttribute('data-ts'));
  });

  /* ---------- 自动注入 ---------- */
  var t = null;
  document.addEventListener('DOMContentLoaded', function(){
    var v = document.getElementById('view');
    if(!v) return;
    new MutationObserver(function(){
      clearTimeout(t);
      t = setTimeout(inject, 200);
    }).observe(v, {childList:true, subtree:true});
    setTimeout(inject, 500);
  });
})();



