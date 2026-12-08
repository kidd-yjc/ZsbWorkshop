/* 小测面板（v3.0.0）
   单词卡、语法专题、例题都用它：传一组 {q,opts,ans,why} 进来，逐题作答、当场判对错。
   不依赖路由，弹一层浮层，关掉就回到原来那一页。 */
(function(){
  'use strict';

  var host = null, state = null;

  function el(tag, cls, html){
    var d = document.createElement(tag);
    if(cls) d.className = cls;
    if(html != null) d.innerHTML = html;
    return d;
  }
  function esc(s){
    return String(s==null?'':s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function say(text){
    try{
      if(!('speechSynthesis' in window)) return false;
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US'; u.rate = 0.85;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      return true;
    }catch(e){ return false; }
  }

  function ensureHost(){
    if(host) return host;
    host = el('div','drill-mask');
    host.innerHTML = '<div class="drill-box" role="dialog" aria-modal="true"></div>';
    host.addEventListener('click', function(e){ if(e.target === host) close(); });
    document.body.appendChild(host);
    return host;
  }

  function close(){
    if(!host) return;
    host.classList.remove('on');
    document.body.classList.remove('drill-lock');
    state = null;
  }

  function open(opts){
    opts = opts || {};
    var qs = (opts.qs || []).filter(function(q){ return q && q.q && q.opts && q.opts.length; });
    if(!qs.length){ if(window.ZSB && ZSB.toast) ZSB.toast('这组还没有题目'); return; }
    ensureHost();
    state = { title: opts.title || '小测', qs: qs, i: 0, picked: new Array(qs.length).fill(null), wrong: [] };
    host.classList.add('on');
    document.body.classList.add('drill-lock');
    paint();
  }

  function paint(){
    var box = host.querySelector('.drill-box');
    var s = state, i = s.i, q = s.qs[i];

    if(i >= s.qs.length){
      var right = s.qs.length - s.wrong.length;
      var pct = Math.round(right / s.qs.length * 100);
      box.innerHTML =
        '<div class="drill-head"><span>' + esc(s.title) + '</span><button class="drill-x" type="button" data-act="close">×</button></div>' +
        '<div class="drill-done">' +
          '<p class="drill-score">' + right + ' / ' + s.qs.length + '</p>' +
          '<p class="drill-sub">' + (pct === 100 ? '全对，这组可以过了。' : pct >= 60 ? '过线了，错的再回看一眼。' : '错得有点多，回去把这一节重读一遍再来。') + '</p>' +
          (s.wrong.length ? '<div class="drill-wrong">' + s.wrong.map(function(w){
            return '<div class="dw-item"><p class="dw-q">' + esc(w.q) + '</p>' +
              '<p class="dw-a">正确答案：' + esc(w.opts[w.ans]) + '</p>' +
              (w.why ? '<p class="dw-w">' + esc(w.why) + '</p>' : '') + '</div>';
          }).join('') + '</div>' : '') +
          '<div class="drill-acts">' +
            '<button class="btn" type="button" data-act="again">再做一遍</button>' +
            '<button class="btn primary" type="button" data-act="close">关了</button>' +
          '</div>' +
        '</div>';
      bind(box);
      return;
    }

    var picked = s.picked[i];
    var answered = picked !== null;
    box.innerHTML =
      '<div class="drill-head"><span>' + esc(s.title) + '</span><button class="drill-x" type="button" data-act="close">×</button></div>' +
      '<div class="drill-bar"><i style="width:' + Math.round(i / s.qs.length * 100) + '%"></i></div>' +
      '<div class="drill-body">' +
        '<p class="drill-n">第 ' + (i + 1) + ' / ' + s.qs.length + ' 题</p>' +
        '<p class="drill-q">' + esc(q.q) + '</p>' +
        '<div class="drill-opts">' + q.opts.map(function(o, k){
          var cls = 'drill-opt';
          if(answered){
            if(k === q.ans) cls += ' ok';
            else if(k === picked) cls += ' bad';
          }
          return '<button class="' + cls + '" type="button" data-k="' + k + '"' + (answered ? ' disabled' : '') + '>' +
            '<span class="k">' + 'ABCD'[k] + '</span><span>' + esc(o) + '</span></button>';
        }).join('') + '</div>' +
        (answered ? '<div class="drill-why"><b>' + (picked === q.ans ? '对了' : '不对') + '</b>' +
          (q.why ? esc(q.why) : '') + '</div>' : '') +
      '</div>' +
      '<div class="drill-foot">' +
        '<span class="drill-tip">' + (answered ? '看懂了就下一题' : '选一个') + '</span>' +
        '<button class="btn primary" type="button" data-act="next"' + (answered ? '' : ' disabled') + '>' +
          (i === s.qs.length - 1 ? '看结果' : '下一题') + '</button>' +
      '</div>';
    bind(box);
  }

  function bind(box){
    box.querySelectorAll('[data-act="close"]').forEach(function(b){ b.addEventListener('click', close); });
    var again = box.querySelector('[data-act="again"]');
    if(again) again.addEventListener('click', function(){
      state.i = 0; state.picked = new Array(state.qs.length).fill(null); state.wrong = []; paint();
    });
    box.querySelectorAll('.drill-opt').forEach(function(b){
      b.addEventListener('click', function(){
        if(state.picked[state.i] !== null) return;
        var k = Number(b.dataset.k), q = state.qs[state.i];
        state.picked[state.i] = k;
        if(k !== q.ans) state.wrong.push(q);
        paint();
      });
    });
    var nx = box.querySelector('[data-act="next"]');
    if(nx) nx.addEventListener('click', function(){ state.i++; paint(); });
  }

  document.addEventListener('keydown', function(e){
    if(!host || !host.classList.contains('on')) return;
    if(e.key === 'Escape'){ close(); return; }
    if(e.key === 'Enter'){
      var nx = host.querySelector('[data-act="next"]');
      if(nx && !nx.disabled) nx.click();
      return;
    }
    if(/^[1-4]$/.test(e.key)){
      var opts = host.querySelectorAll('.drill-opt');
      var b = opts[Number(e.key) - 1];
      if(b && !b.disabled) b.click();
    }
  });

  window.ZSB_DRILL = { open: open, close: close, say: say };
})();
