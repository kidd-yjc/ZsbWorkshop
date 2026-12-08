/* ===== 网课视图：三科 B 站课程，站内直接播 =====
   由 app.js 的路由以 video:(window.viewVideo||viewHome) 挂载，
   本文件必须在 app.js 之前加载。 */
(function(){
  var STATE = { sub:'all', bv:null, title:'' };
  var SUBS = [
    ['all','全部'],
    ['cs','计算机基础'],
    ['math','高等数学'],
    ['en','大学英语']
  ];
  var TYPES = ['基础','真题','练习','冲刺'];
  var SUBNAME = {cs:'计算机基础', math:'高等数学', en:'大学英语'};

  function rerender(){
    window.dispatchEvent(new Event('hashchange'));
  }

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }

  function card(v){
    return '<article class="v-card" data-sub="' + v.sub + '">'
      + '<div class="v-thumb">'
      +   '<span class="v-sub">' + SUBNAME[v.sub] + '</span>'
      +   '<span class="v-badge ' + v.sub + '">' + v.type + '</span>'
      +   '<span class="v-bv">' + v.bv + '</span>'
      + '</div>'
      + '<div class="v-body">'
      +   '<h3 class="v-title">' + esc(v.title) + '</h3>'
      +   '<p class="v-meta">UP：' + esc(v.up) + '</p>'
      +   '<p class="v-desc">' + esc(v.desc) + '</p>'
      +   '<div class="v-acts">'
      +     '<button class="btn primary" data-play="' + v.bv + '" data-title="' + esc(v.title) + '">在站内播放</button>'
      +     '<a class="btn" href="https://www.bilibili.com/video/' + v.bv + '/" target="_blank" rel="noopener">去 B 站看</a>'
      +   '</div>'
      + '</div>'
      + '</article>';
  }

  function player(){
    if(!STATE.bv) {
      return '<div class="player-empty">选一节下面任意一节课，点「在站内播放」，不用跳转就能看。</div>';
    }
    return '<div class="player-wrap"><iframe src="https://player.bilibili.com/player.html?bvid='
      + STATE.bv + '&page=1&high_quality=1&danmaku=0&autoplay=0"'
      + ' allowfullscreen="true" scrolling="no" frameborder="0"></iframe></div>'
      + '<p class="v-note" style="margin:10px 0 0">一直黑屏就 <a href="https://www.bilibili.com/video/'
      + STATE.bv + '/" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline">在 B 站打开这一集</a>'
      + '——App 内置浏览器和旧版 WebView 常拦第三方播放器。</p>';
  }

  window.viewVideo = function(view, arg){
    if(arg && SUBNAME[arg]) STATE.sub = arg;
    var all = window.VIDEO_DATA || [];
    var list = all.filter(function(v){ return STATE.sub === 'all' || v.sub === STATE.sub; });
    var count = function(s){ return all.filter(function(v){ return v.sub === s; }).length; };

    view.innerHTML =
      '<section class="hero-sm">'
      + '<p class="eyebrow">配套网课 · 哔哩哔哩</p>'
      + '<h1>三科网课，边看边背</h1>'
      + '<p class="lede">挑了 14 门公开课：每科都有系统精讲和四川真题讲解，按「看完哪一章就来这里点哪一节」的节奏用。视频版权归 UP 主，本站只做嵌入。</p>'
      + '</section>'

      + '<div class="tabs" id="v-tabs">'
      + SUBS.map(function(p){
          var label = p[0] === 'all' ? '全部 ' + all.length : p[1] + ' ' + count(p[0]);
          return '<button data-vsub="' + p[0] + '" class="' + (STATE.sub === p[0] ? 'on' : '') + '">' + label + '</button>';
        }).join('')
      + '</div>'

      + '<div class="panel v-player">'
      +   '<div class="panel-head"><h2>' + (STATE.title ? esc(STATE.title) : '播放器') + '</h2>'
      +   '<span class="hint">' + (STATE.bv ? STATE.bv : '未选择课程') + '</span></div>'
      +   player()
      + '</div>'

      + '<div class="v-grid" id="v-grid">' + list.map(card).join('') + '</div>'

      + '<p class="v-note">加载不出来时，多为网络或 App 内核对 B 站播放器的限制，点「去 B 站看」就能正常打开；网页版 Chrome / Edge 一般直接可播。</p>';

    var tabs = view.querySelector('#v-tabs');
    if(tabs){
      tabs.addEventListener('click', function(e){
        var b = e.target.closest('[data-vsub]');
        if(!b) return;
        STATE.sub = b.getAttribute('data-vsub');
        rerender();
      });
    }

    var grid = view.querySelector('#v-grid');
    if(grid){
      grid.addEventListener('click', function(e){
        var b = e.target.closest('[data-play]');
        if(!b) return;
        STATE.bv = b.getAttribute('data-play');
        STATE.title = b.getAttribute('data-title') || '';
        rerender();
        var box = document.querySelector('.v-player');
        if(box){
          var y = box.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo(0, y > 0 ? y : 0);
        }
      });
    }
  };
  /* 供专题页 / 章节网课条调用：直接定位到某节课并跳到播放器 */
  window.ZSB_PLAY = function(bv, title, sub){
    if(!bv) return;
    if(sub) STATE.sub = sub;
    STATE.bv = bv;
    STATE.title = title || '';
    var h = '#/video' + (STATE.sub && STATE.sub !== 'all' ? '/' + STATE.sub : '');
    if(location.hash === h) rerender();
    else location.hash = h;
    setTimeout(function(){
      var box = document.querySelector('.v-player');
      if(box){
        var y = box.getBoundingClientRect().top + window.scrollY - 70;
        window.scrollTo(0, y > 0 ? y : 0);
      }
    }, 120);
  };
})();