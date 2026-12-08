/* ================================================================
   升本工坊 · 功能增强层（必须在 app.js 之后加载）
   1) 手机底部标签栏 + 「更多」抽屉
   2) 深色 / 浅色主题切换
   3) 全局搜索（考点 / 公式 / 单词 / 语法 / 网课）
   4) 学习报告页 #/report
   5) 单词闪卡页 #/drill（带发音）
   6) PWA：可「添加到主屏幕」，也方便后续打 APK
   ================================================================ */
(function(){
  'use strict';
  var Z = window.ZSB;
  if(!Z) return;

  var S = Z.S, esc = Z.esc;
  var q = function(s, r){ return (r || document).querySelector(s); };
  var qa = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
    set: function(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  };

  /* ---------------- 图标 ---------------- */
  var ICON = {
    home: '<svg viewBox="0 0 24 24"><path d="M3.5 10.5 12 3.8l8.5 6.7V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z"/></svg>',
    cs:   '<svg viewBox="0 0 24 24"><rect x="2.6" y="4.2" width="18.8" height="12.6" rx="1.8"/><path d="M8.5 21h7M12 16.8V21"/></svg>',
    math: '<svg viewBox="0 0 24 24"><path d="M17.5 5.5h-9l4.6 6.4-4.6 6.6h9"/></svg>',
    en:   '<svg viewBox="0 0 24 24"><path d="M4 19 9.6 5.6 15.2 19M6.1 14.6h7"/><path d="M17.6 5.6H21"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="5.6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.4" cy="12" r="1.5"/></svg>',
    search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.4 4.4"/></svg>',
    sun:  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.4A8.2 8.2 0 0 1 9.6 4a8.4 8.4 0 1 0 10.4 10.4z"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.2A1.6 1.6 0 0 1 5.6 3.6H19v16.8H5.6A1.6 1.6 0 0 1 4 18.8z"/><path d="M8 3.6v16.8"/></svg>',
    wrong:'<svg viewBox="0 0 24 24"><path d="M5.2 3.6h9.4l4.2 4.2v12.6a1 1 0 0 1-1 1H5.2a1 1 0 0 1-1-1V4.6a1 1 0 0 1 1-1z"/><path d="m9.4 12.6 1.9 1.9 3.6-3.9"/></svg>',
    quiz: '<svg viewBox="0 0 24 24"><rect x="4" y="3.6" width="16" height="16.8" rx="2"/><path d="M8.4 8.6h7.2M8.4 12.4h7.2M8.4 16.2h4.2"/></svg>',
    video:'<svg viewBox="0 0 24 24"><rect x="2.8" y="5.4" width="18.4" height="13.2" rx="2.4"/><path d="m10.4 9.4 4.6 2.6-4.6 2.6z"/></svg>',
    timer:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13.4" r="7.4"/><path d="M12 9.6v3.8l2.4 1.8M9.4 2.6h5.2"/></svg>',
    chart:'<svg viewBox="0 0 24 24"><path d="M4 20.2V4.4M4 20.2h16"/><rect x="7.4" y="12" width="3" height="6"/><rect x="12.4" y="8.4" width="3" height="9.6"/><rect x="17.4" y="5.6" width="3" height="12.4"/></svg>',
    cards:'<svg viewBox="0 0 24 24"><rect x="3.2" y="6.8" width="12.4" height="13.4" rx="2"/><path d="M7.4 3.8h11.4a2 2 0 0 1 2 2v11.4"/></svg>',
    speak:'<svg viewBox="0 0 24 24"><path d="M4.4 9.6h3.2L12 6v12l-4.4-3.6H4.4z"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8.2 5.4 19 12 8.2 18.6z"/></svg>',
    close:'<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>'
  };

  /* ---------------- 主题 ---------------- */
  var TKEY = 'zsb-theme';
  var theme = store.get(TKEY, 'light');
  document.documentElement.setAttribute('data-theme', theme);
  function syncMeta(){
    var m = q('meta[name="theme-color"]');
    if(m) m.setAttribute('content', theme === 'dark' ? '#151318' : '#f5f1e7');
    var b = q('#btn-theme');
    if(b){ b.innerHTML = theme === 'dark' ? ICON.sun : ICON.moon; b.setAttribute('aria-label', theme === 'dark' ? '切换到浅色' : '切换到深色'); }
  }
  function toggleTheme(){
    theme = theme === 'dark' ? 'light' : 'dark';
    store.set(TKEY, theme);
    document.documentElement.setAttribute('data-theme', theme);
    syncMeta();
    Z.toast(theme === 'dark' ? '已切到深色' : '已切到浅色');
  }

  /* ---------------- 顶部工具按钮 ---------------- */
  var metaBox = q('.topbar-meta');
  if(metaBox && !q('#btn-theme')){
    var tools = document.createElement('div');
    tools.className = 'topbar-tools';
    tools.innerHTML =
      '<button class="icon-btn" id="btn-search" aria-label="搜索">' + ICON.search + '</button>' +
      '<button class="icon-btn" id="btn-theme" aria-label="切换主题">' + ICON.moon + '</button>';
    metaBox.appendChild(tools);
    q('#btn-search').addEventListener('click', openSearch);
    q('#btn-theme').addEventListener('click', toggleTheme);
  }
  syncMeta();

  /* ---------------- 底部标签栏 ---------------- */
  var TABS = [
    ['home', '总览', ICON.home],
    ['cs', '计算机', ICON.cs],
    ['math', '高数', ICON.math],
    ['en', '英语', ICON.en],
    ['more', '更多', ICON.more]
  ];
  if(!q('#tabbar')){
    var bar = document.createElement('nav');
    bar.className = 'tabbar';
    bar.id = 'tabbar';
    bar.innerHTML = TABS.map(function(t){
      var href = t[0] === 'more' ? 'javascript:void(0)' : '#/' + t[0];
      return '<a href="' + href + '" data-tab="' + t[0] + '">' + t[2] + '<b>' + t[1] + '</b></a>';
    }).join('');
    document.body.appendChild(bar);
    bar.addEventListener('click', function(e){
      var a = e.target.closest('[data-tab]');
      if(!a) return;
      if(a.getAttribute('data-tab') === 'more'){ e.preventDefault(); openSheet(); }
    });
  }
  function syncTab(){
    var cur = Z.cur();
    /* 新路由（exam / real / plot / topics）也归到「更多」，这里显式列出，
       免得以后加页面时漏掉映射、底部标签栏不高亮 */
    var map = { home:'home', cs:'cs', math:'math', en:'en', report:'more', drill:'more',
                mistakes:'more', quiz:'more', video:'more', focus:'more',
                exam:'more', real:'more', plot:'more', topics:'more' };
    var active = map[cur] || 'more';
    qa('#tabbar a').forEach(function(a){ a.classList.toggle('on', a.getAttribute('data-tab') === active); });
  }

  /* ---------------- 更多抽屉 ---------------- */
  /* 底栏只有「总览 / 计算机 / 高数 / 英语 / 更多」五项，
     所以凡是没进底栏的页，都必须在这里出现，否则用户在 APK 里根本点不到。
     v3.6.0 补回漏掉的「学习小屋 / 音乐 / 主观题」—— 音乐模块一直都在，
     只是这个面板没给入口，等于藏起来了。 */
  var SHEET = [
    ['#/pet', '学习小屋', ICON.home],
    ['#/mistakes', '错题本', ICON.wrong],
    ['#/quiz', '小测', ICON.quiz],
    ['#/exam', '套卷', ICON.cards],
    ['#/mock', '整卷模考', ICON.timer],
    ['#/en/read', '阅读训练', ICON.cards],
    ['#/real', '真题档案', ICON.cards],
    ['#/pro', '主观题', ICON.cards],
    ['#/plot', '图形实验室', ICON.chart],
    ['#/video', '网课', ICON.video],
    ['#/topics', '专题网课', ICON.video],
    ['#/report', '学习报告', ICON.chart],
    ['#/drill', '背单词', ICON.cards],
    ['#/focus', '专注', ICON.timer]
  ];
  var sheetMask, sheetEl;
  function buildSheet(){
    sheetMask = document.createElement('div');
    sheetMask.className = 'sheet-mask';
    sheetEl = document.createElement('div');
    sheetEl.className = 'sheet';
    sheetEl.innerHTML =
      '<div class="sheet-grip"></div>' +
      '<div class="sheet-title">更多功能</div>' +
      '<div class="sheet-grid">' +
        SHEET.map(function(s){
          return '<a href="' + s[0] + '">' + s[2] + '<span>' + s[1] + '</span></a>';
        }).join('') +
      '</div>' +
      '<div class="sheet-title">显示与数据</div>' +
      '<div class="sheet-grid">' +
        '<button data-sheet="theme">' + ICON.moon + '<span>深色 / 浅色</span></button>' +
        '<button data-sheet="ai">' + ICON.search + '<span>AI 接口设置</span></button>' +
        '<button data-sheet="update">' + ICON.chart + '<span>检查更新</span></button>' +
        '<button data-sheet="top">' + ICON.home + '<span>回到顶部</span></button>' +
      '</div>' +
      '<div class="sheet-title">当前版本</div>' +
      '<div class="sheet-ver" id="sheet-ver">…</div>';
    document.body.appendChild(sheetMask);
    document.body.appendChild(sheetEl);
    sheetMask.addEventListener('click', closeSheet);
    sheetEl.addEventListener('click', function(e){
      var b = e.target.closest('[data-sheet]');
      if(!b) return;
      if(b.getAttribute('data-sheet') === 'theme'){ toggleTheme(); closeSheet(); }
      if(b.getAttribute('data-sheet') === 'top'){ window.scrollTo({top:0, behavior:'smooth'}); closeSheet(); }
      if(b.getAttribute('data-sheet') === 'ai'){ closeSheet(); if(window.ZSB_AI_OPEN) window.ZSB_AI_OPEN(true); }
      if(b.getAttribute('data-sheet') === 'update'){
        closeSheet();
        if(window.ZSB_CHECK_UPDATE) window.ZSB_CHECK_UPDATE();
        else Z.toast('检查更新模块没加载');
      }
      if(e.target.closest('a')) closeSheet();
    });
  }
  function openSheet(){
    if(!sheetEl) buildSheet();
    /* 版本号每次打开现读，改了 meta 不用重启 */
    var mv = document.querySelector('meta[name="app-version"]');
    var box = sheetEl.querySelector('#sheet-ver');
    if(box) box.textContent = '升本工坊 v' + ((mv && mv.getAttribute('content')) || '0.0.0') +
      ' · 内容与进度都只存在这台设备上';
    sheetMask.classList.add('on'); sheetEl.classList.add('on');
  }
  function closeSheet(){ if(!sheetEl) return; sheetMask.classList.remove('on'); sheetEl.classList.remove('on'); }

  /* ---------------- 全局搜索 ---------------- */
  var maskEl, boxEl, inputEl, bodyEl, index = null, detailBack = null;

  function buildIndex(){
    var out = [];
    Z.CS().forEach(function(c){ out.push({sub:'cs', t:c.title, d:(c.points || []).join(' '), ch:c.ch, raw:c}); });
    Z.MATH().formulas.forEach(function(f){ out.push({sub:'math', t:f.name, d:f.note || '', ch:'高数公式', raw:f}); });
    var en = Z.EN();
    en.words.forEach(function(w){ out.push({sub:'en', t:w.w, d:(w.pos ? w.pos + ' ' : '') + w.cn, ch:'核心词汇', raw:w}); });
    /* 注意：grammar / templates 的标题字段是 title，不是 name（v2.1.0 修） */
    (en.grammar || []).forEach(function(g){ out.push({sub:'en', t:g.title, d:(g.points || []).join(' '), ch:'语法专题', raw:g}); });
    (en.templates || []).forEach(function(t){ out.push({sub:'en', t:t.title, d:(t.body || '').slice(0, 90), ch:'作文模板', raw:t}); });
    (window.VIDEO_DATA || []).forEach(function(v){ out.push({sub:'video', t:v.title, d:v.desc || '', ch:'网课', raw:v}); });
    return out;
  }

  function buildSearch(){
    maskEl = document.createElement('div');
    maskEl.className = 'search-mask';
    boxEl = document.createElement('div');
    boxEl.className = 'search-box';
    boxEl.innerHTML =
      '<div class="search-head">' + ICON.search +
        '<input id="s-input" type="search" placeholder="搜考点、公式、单词、网课…" autocomplete="off">' +
        '<button class="search-close" id="s-close">关闭</button>' +
      '</div>' +
      '<div class="search-body" id="s-body"></div>';
    document.body.appendChild(maskEl);
    document.body.appendChild(boxEl);
    inputEl = q('#s-input'); bodyEl = q('#s-body');
    maskEl.addEventListener('click', closeSearch);
    q('#s-close').addEventListener('click', closeSearch);
    inputEl.addEventListener('input', function(){ renderResults(inputEl.value.trim()); });
    inputEl.addEventListener('keydown', function(e){
      if(e.key === 'Escape') closeSearch();
      if(e.key === 'Enter'){ pushHist(inputEl.value); renderResults(inputEl.value.trim()); }
    });
  }
  var SUBN = {cs:'计算机基础', math:'高等数学', en:'大学英语', video:'配套网课'};

  /* 搜索历史（参考音乐岛的 readHist/pushHist）：只记确实点开过结果的那次搜索，
     输入过程中的半截词不记，否则历史里全是「补」「补码」「补码的」。 */
  var HKEY = 'zsb-search-hist', HMAX = 8;
  var HOT = ['补码', '子网掩码', '极限', '导数', '虚拟语气', '作文模板', 'VLOOKUP'];

  function readHist(){
    try { var a = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(a) ? a.slice(0, HMAX) : []; }
    catch(e){ return []; }
  }
  function pushHist(kw){
    kw = String(kw || '').trim();
    if(!kw || kw.length > 24) return;
    var a = readHist().filter(function(x){ return x !== kw; });
    a.unshift(kw);
    try { localStorage.setItem(HKEY, JSON.stringify(a.slice(0, HMAX))); } catch(e){}
  }
  function histHtml(){
    var h = readHist(), out = '';
    if(h.length){
      out += '<div class="shist"><div class="sgrp"><span>最近搜过</span>' +
        '<button class="sclr" data-hist-clear="1">清空</button></div><div class="stags">' +
        h.map(function(k){ return '<button class="stag" data-hist="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') +
        '</div></div>';
    }
    out += '<div class="shist"><div class="sgrp"><span>常搜</span></div><div class="stags">' +
      HOT.map(function(k){ return '<button class="stag ghost" data-hist="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') +
      '</div></div>';
    out += '<div class="sempty">输入关键词，三科考点、公式、单词、网课一起搜</div>';
    return out;
  }

  function renderResults(kw){
    if(detailBack) return;
    if(!kw){ bodyEl.innerHTML = histHtml(); return; }
    if(!index) index = buildIndex();
    var low = kw.toLowerCase();
    var hits = index.filter(function(it){
      return (it.t + ' ' + it.d).toLowerCase().indexOf(low) > -1;
    }).slice(0, 40);
    if(!hits.length){ bodyEl.innerHTML = '<div class="sempty">没找到「' + esc(kw) + '」，换个词试试</div>'; return; }
    var groups = {};
    hits.forEach(function(h){ (groups[h.sub] = groups[h.sub] || []).push(h); });
    bodyEl.innerHTML = Object.keys(groups).map(function(sub){
      return '<div class="sgrp">' + SUBN[sub] + ' · ' + groups[sub].length + '</div>' +
        groups[sub].map(function(h, i){
          return '<button class="sres" data-sub="' + sub + '" data-i="' + index.indexOf(h) + '">' +
            '<span class="st">' + esc(h.t) + '</span>' +
            '<span class="sd">' + esc(h.ch + (h.d ? ' · ' + h.d.slice(0, 80) : '')) + '</span>' +
          '</button>';
        }).join('');
    }).join('');
  }

  function showDetail(idx){
    var h = index[idx]; if(!h) return;
    var go = '#/cs', extra = '';
    if(h.sub === 'math') go = '#/math';
    if(h.sub === 'en') go = '#/en';
    if(h.sub === 'video') go = '#/video';
    if(h.sub === 'cs'){ extra = (h.raw.points || []).map(function(p){ return '<p style="margin:6px 0;font-size:13.5px;line-height:1.75;color:var(--ink2)">· ' + p + '</p>'; }).join(''); }
    if(h.sub === 'math'){ extra = '<div class="fx-body" style="white-space:normal;border:1px solid var(--line);border-radius:10px;padding:12px;background:var(--paper);font-size:14px">' + (Array.isArray(h.raw.tex) ? h.raw.tex.join('<br>') : h.raw.tex) + '</div>' + (h.raw.note ? '<p style="margin-top:9px;font-size:13px;color:var(--ink3)">' + esc(h.raw.note) + '</p>' : ''); }
    if(h.sub === 'en' && h.raw.w){ extra = '<p style="font-size:14px;line-height:1.8">' + esc(h.raw.cn || '') + '</p>'; }
    if(h.sub === 'video'){ extra = '<p style="font-size:13.5px;color:var(--ink2);line-height:1.75">' + esc(h.raw.desc || '') + '</p>'; }
    detailBack = bodyEl.innerHTML;
    bodyEl.innerHTML =
      '<div style="padding:12px 13px 4px">' +
        '<button class="search-close" id="s-back" style="margin-bottom:10px">← 返回结果</button>' +
        '<div class="sgrp" style="padding:0 0 6px">' + SUBN[h.sub] + ' · ' + esc(h.ch) + '</div>' +
        '<h3 style="font-size:18px;margin-bottom:8px">' + esc(h.t) + '</h3>' +
        extra +
        '<a class="btn primary" href="' + go + '" style="margin-top:14px" id="s-go">去对应页面</a>' +
      '</div>';
    var back = q('#s-back');
    if(back) back.addEventListener('click', function(){ bodyEl.innerHTML = detailBack; detailBack = null; });
    var g = q('#s-go'); if(g) g.addEventListener('click', closeSearch);
    if(window.renderMathInElement) window.renderMathInElement(bodyEl, {delimiters:[{left:'$',right:'$',display:false}], throwOnError:false});
  }

  function openSearch(){
    if(!boxEl) buildSearch();
    maskEl.classList.add('on'); boxEl.classList.add('on');
    detailBack = null;
    renderResults(inputEl.value.trim());
    setTimeout(function(){ inputEl.focus(); }, 60);
  }
  function closeSearch(){
    if(!boxEl) return;
    maskEl.classList.remove('on'); boxEl.classList.remove('on'); detailBack = null;
  }
  document.addEventListener('click', function(e){
    var r = e.target.closest('.sres');
    if(r){ pushHist(inputEl && inputEl.value); showDetail(Number(r.getAttribute('data-i'))); return; }
    if(e.target.closest('[data-hist-clear]')){
      try { localStorage.removeItem(HKEY); } catch(x){}
      if(inputEl){ inputEl.value = ''; renderResults(''); }
      return;
    }
    var hg = e.target.closest('[data-hist]');
    if(hg && inputEl){
      inputEl.value = hg.getAttribute('data-hist') || '';
      pushHist(inputEl.value);
      renderResults(inputEl.value.trim());
    }
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){ closeSearch(); closeSheet(); }
    if((e.ctrlKey || e.metaKey) && e.key === 'k'){ e.preventDefault(); openSearch(); }
  });

  /* ---------------- 学习报告 ---------------- */
  function donut(pct, color){
    var r = 40, c = 2 * Math.PI * r, off = c * (1 - Math.min(1, Math.max(0, pct / 100)));
    return '<svg viewBox="0 0 100 100">' +
      '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="var(--line2)" stroke-width="11"/>' +
      '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '"/>' +
      '<text class="dnum" x="50" y="50" text-anchor="middle" dominant-baseline="central" transform="rotate(90 50 50)">' + pct + '%</text>' +
    '</svg>';
  }

  /* 套卷成绩走势（v2.2.0）：每科一条折线，取最近 12 次。
     原来只有「最高分」一个数，练多了也看不出是不是在进步。 */
  function spark(rows, color){
    var n = rows.length;
    if(!n) return '';
    var W = 240, H = 46, pad = 4;
    var pts = rows.map(function(r, i){
      var pct = r.total ? (r.score / r.total * 100) : 0;
      var x = n === 1 ? W / 2 : pad + i * ((W - pad * 2) / (n - 1));
      var y = H - pad - (Math.min(100, Math.max(0, pct)) / 100) * (H - pad * 2);
      return { x: x, y: y, pct: pct, r: r };
    });
    var line = pts.map(function(p){ return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
    var dots = pts.map(function(p, i){
      // 最后一个点画大一点，一眼看到「最近一次」
      var big = i === pts.length - 1;
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (big ? 3.4 : 2) +
        '" fill="' + (big ? color : 'var(--paper)') + '" stroke="' + color + '" stroke-width="1.5"><title>' +
        p.r.at.slice(5, 10) + ' · ' + p.r.score + '/' + p.r.total + '（' + Math.round(p.pct) + '%）</title></circle>';
    }).join('');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<line x1="0" y1="' + (H - pad) + '" x2="' + W + '" y2="' + (H - pad) + '" stroke="var(--line)" stroke-width="1"/>' +
      '<polyline points="' + line + '" fill="none" stroke="' + color + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      dots + '</svg>';
  }

  function examTrend(){
    var by = (window.ZSBExams && window.ZSBExams.bySub) ? window.ZSBExams.bySub() : { cs:[], math:[], en:[] };
    var all = (window.ZSBExams && window.ZSBExams.log) ? window.ZSBExams.log() : [];
    if(!all.length){
      return '<div class="panel">' +
        '<div class="panel-head"><h2>套卷走势</h2><span class="hint">还没有记录</span></div>' +
        '<div class="chart-empty">去仿真套卷掐时间做一套，交卷后这里会画出一条折线。</div></div>';
    }
    var subs = ['cs', 'math', 'en'];
    var rows = subs.map(function(s){
      var arr = (by[s] || []).slice(-12);
      if(!arr.length) return '';
      var col = s === 'cs' ? 'var(--cs)' : s === 'math' ? 'var(--math)' : 'var(--en)';
      var last = arr[arr.length - 1];
      var bp = arr.reduce(function(a, b){ return (b.score / b.total) > (a.score / a.total) ? b : a; }, arr[0]);
      var lastPct = last.total ? Math.round(last.score / last.total * 100) : 0;
      var bestPct = bp.total ? Math.round(bp.score / bp.total * 100) : 0;
      // 首尾对比：进步 / 退步 / 持平
      var delta = '';
      if(arr.length >= 2){
        var first = arr[0], fPct = first.total ? first.score / first.total * 100 : 0, lPct = last.total ? last.score / last.total * 100 : 0;
        var d = Math.round(lPct - fPct);
        delta = d > 0 ? '<span class="up">↑' + d + '</span>' : d < 0 ? '<span class="down">↓' + Math.abs(d) + '</span>' : '<span class="flat">持平</span>';
      }
      return '<div class="trend-row">' +
        '<div class="tr-head"><span class="tr-name" style="color:' + col + '">' + Z.SUBMETA[s].short + '</span>' +
          '<span class="tr-num">最近 <b>' + lastPct + '%</b> · 最好 ' + bestPct + '% · ' + arr.length + ' 次 ' + delta + '</span></div>' +
        spark(arr, col) +
      '</div>';
    }).join('');
    var recent = all.slice(-1)[0];
    return '<div class="panel">' +
      '<div class="panel-head"><h2>套卷走势</h2><span class="hint">共 ' + all.length + ' 次 · 每科取最近 12 次</span></div>' +
      rows +
      '<p style="margin-top:10px">最近一次：' + esc(recent.title || '') + ' · ' + recent.score + '/' + recent.total + ' 分 · ' +
        fmtMin(recent.sec) + '</p>' +
      '<p style="font-size:12px;color:var(--ink3);margin-top:8px">只显示按百分比折算的成绩；换设备或清缓存会丢，重要成绩自己留个底。</p>' +
    '</div>';
  }
  function fmtMin(sec){
    sec = Math.max(0, sec | 0);
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ' 分 ' + (s < 10 ? '0' + s : s) + ' 秒';
  }

  /* ---------- 掌握度热力图（v2.4.0） ----------
     和「三科掌握度」的圆环不一样：圆环记的是「点过学会没有」，
     这张图记的是「真做题做对了几成」。红 = 做了但错得多，灰 = 还没测过。
     数据来源：自测每题、套卷每题的 S.stats[sub][章节] = {n, r}。 */
  function heatMap(){
    var subs = ['cs', 'math', 'en'];
    var cells = [], measured = 0, total = 0;
    subs.forEach(function(s){
      var chs = (Z.chaptersOf ? Z.chaptersOf(s) : []);
      chs.forEach(function(ch){
        var st = (Z.statOf ? Z.statOf(s, ch) : null);
        total++;
        if(st) measured++;
        cells.push({ sub: s, ch: ch, st: st });
      });
    });
    if(!measured){
      return '<div class="panel">' +
        '<div class="panel-head"><h2>掌握度热力图</h2><span class="hint">按章节统计正确率</span></div>' +
        '<div class="chart-empty">还没有做题记录。去「自测」做一组，或者掐时间做一套仿真卷，' +
        '这张图会按章节亮起来：越红说明那个考点越该回去补。</div></div>';
    }
    /* 最该补的三个：做过至少 2 题、正确率最低 */
    var weak = cells.filter(function(c){ return c.st && c.st.n >= 2; })
      .sort(function(a, b){ return (a.st.pct - b.st.pct) || (b.st.n - a.st.n); })
      .slice(0, 3);

    function tone(st){
      if(!st) return 'none';
      if(st.pct >= 80) return 'g';
      if(st.pct >= 60) return 'y';
      if(st.pct >= 40) return 'o';
      return 'r';
    }
    function group(s){
      var mine = cells.filter(function(c){ return c.sub === s; });
      if(!mine.length) return '';
      return '<div class="hm-row">' +
        '<div class="hm-sub" style="color:' + (s === 'cs' ? 'var(--cs)' : s === 'math' ? 'var(--math)' : 'var(--en)') + '">' +
        Z.SUBMETA[s].short + '</div>' +
        '<div class="hm-cells">' +
          mine.map(function(c){
            var t = tone(c.st);
            var pct = c.st ? c.st.pct + '%' : '—';
            var detail = c.st ? (c.st.n + ' 题 · 对 ' + c.st.r) : '还没测过';
            /* v2.5：整格可点。原来只是一块颜色，说「这一章最该补」却点不进去，
               用户还得自己翻到错题本里凭记忆找。 */
            return '<button class="hm-cell t-' + t + '" data-act="hm-open" data-sub="' + c.sub +
              '" data-ch="' + Z.esc(c.ch) + '" title="' +
              Z.esc(c.ch + '：' + detail + '（点开看这一章的错题）') + '">' +
              '<span class="hm-pct">' + pct + '</span>' +
              '<span class="hm-ch">' + Z.esc(shortCh(c.ch)) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>';
    }
    function shortCh(ch){
      /* 章节名太长，「一、计算机基础知识」塞不进小方块，只留后半截 */
      var i = ch.indexOf('、');
      return i > 0 ? ch.slice(i + 1) : ch;
    }

    return '<div class="panel">' +
      '<div class="panel-head"><h2>掌握度热力图</h2><span class="hint">' +
        measured + ' / ' + total + ' 个考点有做题记录</span></div>' +
      '<div class="hm-wrap">' + subs.map(group).join('') + '</div>' +
      '<div class="hm-legend">' +
        '<span><i class="t-g"></i>80% 以上</span><span><i class="t-y"></i>60–79%</span>' +
        '<span><i class="t-o"></i>40–59%</span><span><i class="t-r"></i>40% 以下</span>' +
        '<span><i class="t-none"></i>还没测</span>' +
      '</div>' +
      (weak.length ? '<div class="hm-weak"><b>最该补的三个考点</b>' +
        weak.map(function(c){
          return '<button class="hm-weak-item" data-act="hm-open" data-sub="' + c.sub +
            '" data-ch="' + Z.esc(c.ch) + '"><em style="color:' +
            (c.sub === 'cs' ? 'var(--cs)' : c.sub === 'math' ? 'var(--math)' : 'var(--en)') + '">' +
            Z.SUBMETA[c.sub].short + '</em> ' + Z.esc(shortCh(c.ch)) +
            ' <b>' + c.st.pct + '%</b>（' + c.st.n + ' 题）</button>';
        }).join('') + '</div>' : '') +
    '</div>';
  }

  /* 点热力图 / 最该补 → 错题本只看这一章。
     走 Z.openMistakes 而不是自己改 hash，是因为筛选状态在 app.js 里。 */
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('[data-act="hm-open"]') : null;
    if(!t) return;
    e.preventDefault();
    if(Z.openMistakes) Z.openMistakes(t.getAttribute('data-sub'), t.getAttribute('data-ch'));
  });


  /* ---------------- 时间分布（v2.5） ----------------
     专注页只记了「今天多少分钟」，报告页只画了近 14 天。可一天里
     哪个时段坐得住、哪一段总是坐不住，原来完全看不出来——而这恰好
     是排计划最有用的信息。这里按「小时」把最近 60 天叠成一张热力图。 */
  function timePanel(){
    var buckets = Z.hours ? Z.hours.buckets() : new Array(24).fill(0);
    var total = buckets.reduce(function(a,b){ return a+b; }, 0);
    if(!total){
      return '<div class="panel">' +
        '<div class="panel-head"><h2>时段分布</h2><span class="hint">最近 60 天</span></div>' +
        '<div class="chart-empty">还没有记录。坐满一个番茄钟，这里就会亮起一格。</div>' +
      '</div>';
    }
    var max = 1;
    buckets.forEach(function(v){ if(v > max) max = v; });
    var cells = buckets.map(function(v, h){
      var lv = v === 0 ? '' : v / max > 0.75 ? ' l4' : v / max > 0.5 ? ' l3' : v / max > 0.25 ? ' l2' : ' l1';
      var t = h + ':00–' + h + ':59 · ' + (v ? v + ' 分钟' : '没用过');
      return '<div class="hour-cell' + lv + '" title="' + t + '"></div>';
    }).join('');
    var best = Z.hours ? Z.hours.best() : -1;
    var bestTxt = best >= 0
      ? '你最坐得住的时段是 <b>' + best + ':00–' + (best + 1) + ':00</b>，' +
        '这段时间一共坐了 ' + buckets[best] + ' 分钟。'
      : '';
    return '<div class="panel">' +
      '<div class="panel-head"><h2>时段分布</h2><span class="hint">最近 60 天 · 共 ' +
        Math.round(total / 60 * 10) / 10 + ' 小时</span></div>' +
      '<div class="time-wrap">' +
        '<div class="time-box">' +
          '<h3>一天 24 小时，哪格最亮</h3>' +
          '<div class="hour-grid">' + cells + '</div>' +
          '<div class="hour-axis"><span>0 点</span><span>6 点</span><span>12 点</span><span>18 点</span><span>23 点</span></div>' +
        '</div>' +
        '<div class="time-box">' +
          '<h3>按科目分（今天的专注时长）</h3>' +
          '<div class="sub-bars">' + subBars() + '</div>' +
          (bestTxt ? '<div class="best-hour">' + bestTxt + '</div>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* 三科各花了多少：只有套卷和小测记了「用了多久」，所以这里按
     近 30 天的套卷耗时来分。没有记录就明说，不瞎凑。 */
  function subBars(){
    var log = [];
    try{ log = JSON.parse(localStorage.getItem('zsb-exam-log') || '[]'); }catch(e){ log = []; }
    if(!Array.isArray(log)) log = [];
    var cut = new Date(); cut.setDate(cut.getDate() - 30);
    var acc = { cs:0, math:0, en:0 };
    log.forEach(function(r){
      var d = new Date(String(r.at || '').slice(0, 10));
      if(isNaN(d.getTime()) || d < cut) return;
      if(acc[r.sub] != null) acc[r.sub] += Number(r.sec) || 0;
    });
    var top = Math.max(1, acc.cs, acc.math, acc.en);
    if(!acc.cs && !acc.math && !acc.en){
      return '<p class="hint" style="margin:0">近 30 天还没交过卷子，所以分不出各科耗时。' +
        '套卷页交一次卷，这里就有数了。</p>';
    }
    return ['cs','math','en'].map(function(s){
      var v = acc[s], pct = Math.round(v / top * 100);
      var col = s === 'cs' ? 'var(--cs)' : s === 'math' ? 'var(--math)' : 'var(--en)';
      return '<div class="sub-bar"><span class="sb-n">' + Z.SUBMETA[s].short + '</span>' +
        '<span class="bar"><i style="width:' + pct + '%;background:' + col + '"></i></span>' +
        '<span class="sb-v">' + Math.round(v / 60) + ' 分钟</span></div>';
    }).join('');
  }

  function viewReport(view){
    var subs = ['cs', 'math', 'en'];
    var p = { cs: Z.prog('cs'), math: Z.prog('math'), en: Z.prog('en') };
    var totalDays = Object.keys(S.checkin || {}).filter(function(k){ return (S.checkin[k] || 0) > 0; }).length;
    var totalMin = Object.keys(S.checkin || {}).reduce(function(s, k){ return s + (S.checkin[k] || 0); }, 0);

    // 近 14 天时长
    var days = [], maxMin = 1;
    for(var i = 13; i >= 0; i--){
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = Z.dstr(d), m = (S.checkin[k] || 0);
      maxMin = Math.max(maxMin, m);
      days.push({ k: k, m: m, lb: (d.getMonth() + 1) + '/' + d.getDate() });
    }
    var W = 320, H = 120, bw = W / 14 * 0.62, gap = W / 14;
    var bars = days.map(function(d, i){
      var h = d.m ? Math.max(6, Math.round(d.m / maxMin * 84)) : 3;
      var x = i * gap + (gap - bw) / 2, y = 96 - h;
      return '<rect class="cb' + (d.m ? ' hot' : '') + '" x="' + x.toFixed(1) + '" y="' + y +
        '" width="' + bw.toFixed(1) + '" height="' + h + '" rx="2"><title>' + d.lb + ' · ' + d.m + ' 分钟</title></rect>' +
        (i % 2 === 0 ? '<text class="cl" x="' + (x + bw / 2).toFixed(1) + '" y="112" text-anchor="middle">' + d.lb + '</text>' : '');
    }).join('') + '<line x1="0" y1="96.5" x2="' + W + '" y2="96.5" stroke="var(--line)" stroke-width="1"/>';

    var miss = S.mistakes || [];
    var missCount = { cs:0, math:0, en:0 };
    miss.forEach(function(m){ if(missCount[m.sub] != null) missCount[m.sub]++; });

    var goal = store.get('zsb-goal', { min: 60, items: 0 });
    var todayKey = Z.todayStr();
    var todayMin = (S.checkin[todayKey] || 0);

    view.innerHTML =
      '<section class="hero-sm">' +
        '<p class="eyebrow">学习报告</p>' +
        '<h1>把进度摊开看</h1>' +
        '<p class="lede">掌握度、专注时长、错题分布都在这张表上。数字都是你自己点出来的，没有水分。</p>' +
      '</section>' +

      '<div class="rpt-grid">' +
        '<div class="rpt-card"><div class="rc-num">' + totalDays + '<small>天</small></div><div class="rc-lb">累计学习天数</div></div>' +
        '<div class="rpt-card"><div class="rc-num">' + Math.round(totalMin / 60 * 10) / 10 + '<small>小时</small></div><div class="rc-lb">累计专注时长</div></div>' +
        '<div class="rpt-card"><div class="rc-num">' + Z.streak() + '<small>天</small></div><div class="rc-lb">当前连续打卡</div></div>' +
      '</div>' +

      '<div class="panel">' +
        '<div class="panel-head"><h2>三科掌握度</h2><span class="hint">已掌握 / 总数</span></div>' +
        '<div class="donut-row">' +
          subs.map(function(s){
            var col = s === 'cs' ? 'var(--cs)' : s === 'math' ? 'var(--math)' : 'var(--en)';
            return '<div class="donut">' + donut(p[s].okPct, col) +
              '<div style="font-size:12.5px;color:var(--ink2);margin-top:6px">' + Z.SUBMETA[s].short +
              ' ' + p[s].ok + '/' + p[s].total + '</div></div>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="panel">' +
        '<div class="panel-head"><h2>近 14 天专注</h2><span class="hint">单位：分钟</span></div>' +
        (totalMin ? '<svg class="chart" viewBox="0 0 ' + W + ' 120" preserveAspectRatio="none">' + bars + '</svg>'
                  : '<div class="chart-empty">还没有专注记录。去番茄钟坐满 25 分钟，这里就会长出柱子。</div>') +
        '<div class="legend"><span><i></i>当天有专注记录</span><span>灰条 = 那天没开始</span><span>最高 ' + (maxMin === 1 && !totalMin ? 0 : maxMin) + ' 分钟</span></div>' +
      '</div>' +

      timePanel() +

      examTrend() +

      heatMap() +

      '<div class="panel">' +
        '<div class="panel-head"><h2>错题分布</h2><span class="hint">共 ' + miss.length + ' 道</span></div>' +
        '<div class="rpt-grid" style="margin-bottom:0">' +
          subs.map(function(s){
            return '<div class="rpt-card"><div class="rc-num" style="color:' +
              (s === 'cs' ? 'var(--cs)' : s === 'math' ? 'var(--math)' : 'var(--en)') + '">' + missCount[s] +
              '</div><div class="rc-lb">' + Z.SUBMETA[s].short + '错题</div></div>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="panel">' +
        '<div class="panel-head"><h2>今日目标</h2><span class="hint">今天已专注 ' + todayMin + ' 分钟</span></div>' +
        '<div class="goal-row">' +
          '<label style="font-size:13px;color:var(--ink2)">每天</label>' +
          '<input class="input" id="goal-min" type="number" min="0" max="600" value="' + (Number(goal.min) || 60) + '">' +
          '<label style="font-size:13px;color:var(--ink2)">分钟</label>' +
          '<button class="btn primary" id="goal-save">保存目标</button>' +
        '</div>' +
        '<div class="bar" style="margin-top:14px"><i style="width:' +
          Math.min(100, goal.min ? Math.round(todayMin / goal.min * 100) : 0) + '%;background:var(--accent)"></i></div>' +
        '<p style="font-size:12px;color:var(--ink3);margin-top:8px">完成度 ' +
          (goal.min ? Math.min(100, Math.round(todayMin / goal.min * 100)) : 0) + '%，数据只存在这台设备。</p>' +
      '</div>';

    var sv = q('#goal-save');
    if(sv) sv.addEventListener('click', function(){
      var min = Number((q('#goal-min').value || '0'));
      store.set('zsb-goal', { min: isNaN(min) ? 60 : Math.max(0, min), items: 0 });
      Z.toast('目标已保存');
      Z.render();
    });
  }
  Z.ROUTES.report = viewReport;
  Z.timePanel = timePanel;

  /* ---------------- 单词闪卡 ---------------- */
  var drill = { deck: [], i: 0, open: false, ok: 0, no: 0, stamp: '' };
  /* 掌握度的指纹：标记数量变了就说明牌组该重建了 */
  function deckStamp(){
    var m = S.mastery.en || {};
    return String(Object.keys(m).length) + ':' + Z.EN().words.length;
  }
  function buildDeck(){
    var words = Z.EN().words.slice();
    var m = S.mastery.en || {};
    var unmarked = words.filter(function(w){ return !m[w.id]; });
    var marked = words.filter(function(w){ return m[w.id]; });
    drill.deck = Z.shuffle(unmarked).concat(Z.shuffle(marked)).slice(0, 40);
    drill.i = 0; drill.open = false; drill.ok = 0; drill.no = 0;
    drill.stamp = deckStamp();
  }
  function speak(text){
    try{
      if(!('speechSynthesis' in window)){ Z.toast('这台设备不支持朗读'); return; }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = 0.9;
      window.speechSynthesis.speak(u);
    }catch(e){}
  }
  function viewDrill(view){
    /* 从别的页面标记过单词再进来时，旧牌组里还是「没标记优先」的老顺序，
       所以每次进页面都按当前掌握度重建一次。 */
    if(!drill.deck.length || drill.stamp !== deckStamp()) buildDeck();
    var w = drill.deck[drill.i];
    if(!w){
      view.innerHTML =
        '<section class="hero-sm"><p class="eyebrow">背单词</p><h1>这一轮走完了</h1>' +
        '<p class="lede">认识 ' + drill.ok + ' 个，模糊 ' + drill.no + ' 个。</p></section>' +
        '<div class="panel" style="text-align:center;padding:30px">' +
          '<button class="btn primary" id="d-again">再来一轮</button>' +
          '<a class="btn" href="#/en" style="margin-left:8px">回单词表</a>' +
        '</div>';
      var ag = q('#d-again');
      if(ag) ag.addEventListener('click', function(){ buildDeck(); Z.render(); });
      return;
    }
    view.innerHTML =
      '<section class="hero-sm"><p class="eyebrow">背单词 · 闪卡</p><h1>先想中文，再翻面</h1>' +
      '<p class="lede">认识的往右划一档，模糊的下一轮还会回来。手机上可以点卡片翻面。</p></section>' +
      '<div class="drill-wrap">' +
        '<div class="dprog"><span>第 ' + (drill.i + 1) + ' / ' + drill.deck.length + ' 个</span>' +
        '<span>认识 ' + drill.ok + ' · 模糊 ' + drill.no + '</span></div>' +
        '<div class="bar" style="margin-bottom:14px"><i style="width:' +
          Math.round(drill.i / drill.deck.length * 100) + '%;background:var(--ink)"></i></div>' +
        '<div class="dcard' + (drill.open ? ' open' : '') + '" id="dcard">' +
          '<button class="speak-btn" id="d-speak" aria-label="发音">' + ICON.speak + '</button>' +
          '<div class="dw">' + esc(w.w) + '</div>' +
          (w.pos ? '<div class="dpos">' + esc(w.pos) + '</div>' : '') +
          '<div class="dcn">' + esc(w.cn || '') + '</div>' +
          (w.col ? '<div class="dcol">' + esc(w.col) + '</div>' : '') +
          '<div class="dtip">' + (drill.open ? '点一下收起' : '点一下看释义') + '</div>' +
        '</div>' +
        '<div class="dacts">' +
          '<button class="btn primary" id="d-ok">认识（记住）</button>' +
          '<button class="btn" id="d-no">模糊</button>' +
        '</div>' +
      '</div>';

    var card = q('#dcard');
    card.addEventListener('click', function(e){
      if(e.target.closest('#d-speak')) return;
      drill.open = !drill.open;
      card.classList.toggle('open', drill.open);
      q('.dtip').textContent = drill.open ? '点一下收起' : '点一下看释义';
    });
    q('#d-speak').addEventListener('click', function(e){ e.stopPropagation(); speak(w.w); });
    /* 这里自己改了掌握度，要顺手把指纹更新掉，
       否则重渲染时 viewDrill 会以为「别处标记过」，把牌组重置回第 1 张 */
    q('#d-ok').addEventListener('click', function(){
      S.mastery.en[w.id] = 2; Z.save(); drill.ok++; drill.i++; drill.open = false;
      drill.stamp = deckStamp(); Z.render();
    });
    q('#d-no').addEventListener('click', function(){
      S.mastery.en[w.id] = 1; Z.save(); drill.no++; drill.i++; drill.open = false;
      drill.stamp = deckStamp(); Z.render();
    });
  }
  Z.ROUTES.drill = viewDrill;

  /* ---------------- 路由变化后同步 UI ---------------- */
  window.addEventListener('hashchange', function(){ setTimeout(syncTab, 0); });
  var viewEl = q('#view');
  if(viewEl && window.MutationObserver){
    new MutationObserver(function(){ syncTab(); }).observe(viewEl, {childList:true});
  }
  syncTab();

  /* app.js 在本文件之前就渲染过一次，若首屏落在新增路由上需要补渲染 */
  if(/^#\/?(report|drill)(\/|$)/.test(location.hash || '')) Z.render();

  /* ---------------- PWA ---------------- */
  if('serviceWorker' in navigator && location.protocol.indexOf('http') === 0 &&
     document.querySelector('link[rel="manifest"]')){
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').catch(function(){});
    });
  }
})();