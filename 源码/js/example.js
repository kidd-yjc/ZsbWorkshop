/* ===== 专题例题：每个章节 / 语法专题都挂一道典型题 + 解析 + AI 出题 =====
   - 计算机、高数：插在 .chapter-head 之后
   - 英语：插进对应语法折叠面板（.acc）的 .acc-body 里
   - 卡片自带两个动作：AI 出这个专题的题、AI 讲这道题
*/
(function(){
  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var DATA = function(){ return window.EXAMPLE_DATA || []; };

  function mathIdByName(name){
    var chs = (window.MATH_DATA || {}).chapters || [];
    for(var i = 0; i < chs.length; i++){ if(chs[i].name === name) return chs[i].id; }
    return null;
  }
  function find(sub, key){
    var d = DATA();
    for(var i = 0; i < d.length; i++){ if(d[i].sub === sub && d[i].k === key) return d[i]; }
    return null;
  }

  function card(ex, topicLabel){
    return '<div class="exx">' +
      '<div class="exx-top"><span class="exx-tag">例题</span>' +
        '<span class="exx-tag" style="background:transparent">' + esc(topicLabel) + '</span></div>' +
      '<div class="exx-q">' + esc(ex.q) + '</div>' +
      '<details class="exx-body"><summary>看答案与解析</summary>' +
        '<div class="exx-a"><b>答案：</b>' + esc(ex.a) + '<br>' + esc(ex.exp) + '</div>' +
      '</details>' +
      '<div class="exx-acts">' +
        '<button class="exx-btn hot" type="button" data-ex-drill="' + esc(topicLabel) + '">AI 出这个专题的题</button>' +
        '<button class="exx-btn" type="button" data-ex-ask="' + esc(ex.q) + '">AI 讲这道题</button>' +
      '</div>' +
    '</div>';
  }

  function tex(root){
    if(!window.renderMathInElement) return;
    try{ renderMathInElement(root, {delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}], throwOnError:false}); }catch(e){}
  }

  function inject(){
    /* 计算机 / 高数：章节标题下 */
    var heads = document.querySelectorAll('.chapter-head');
    Array.prototype.forEach.call(heads, function(h){
      if(h.getAttribute('data-ex-done')) return;
      var name = (h.querySelector('h2') || h).textContent.trim();
      var mid = mathIdByName(name);
      var ex = mid ? find('math', mid) : find('cs', name);
      if(!ex) return;
      h.setAttribute('data-ex-done', '1');
      var wrap = document.createElement('div');
      wrap.innerHTML = card(ex, name);
      h.parentNode.insertBefore(wrap.firstChild, h.nextSibling);
      tex(h.parentNode);
    });

    /* 英语：语法折叠面板 */
    var accs = document.querySelectorAll('.acc');
    Array.prototype.forEach.call(accs, function(a){
      if(a.getAttribute('data-ex-done')) return;
      var sum = a.querySelector('summary');
      var body = a.querySelector('.acc-body');
      if(!sum || !body) return;
      var title = sum.textContent.trim();
      var ex = find('en', title);
      if(!ex) return;
      a.setAttribute('data-ex-done', '1');
      var div = document.createElement('div');
      div.innerHTML = card(ex, title);
      body.appendChild(div.firstChild);
      tex(body);
    });
  }

  document.addEventListener('click', function(e){
    var d = e.target.closest('[data-ex-drill]');
    if(d){
      e.preventDefault();
      if(window.ZSB_AI_DRILL) window.ZSB_AI_DRILL(d.getAttribute('data-ex-drill'));
      else alert('AI 模块没加载成功，刷新试试');
      return;
    }
    var q = e.target.closest('[data-ex-ask]');
    if(q){
      e.preventDefault();
      if(window.ZSB_AI_ASK) window.ZSB_AI_ASK(q.getAttribute('data-ex-ask'));
      else alert('AI 模块没加载成功，刷新试试');
    }
  });

  var t = null;
  document.addEventListener('DOMContentLoaded', function(){
    var v = document.getElementById('view');
    if(!v) return;
    new MutationObserver(function(){
      clearTimeout(t); t = setTimeout(inject, 260);
    }).observe(v, {childList:true, subtree:true});
    setTimeout(inject, 600);
  });
})();
