/* ===== 真题档案：2021–2025 五年 · 三科 =====
   本站不收录真题原文（命题方与出版方持有版权），这里做的是：
   1) 按年份 × 科目列出「站内已挂的真题讲解网课」；
   2) 给出原卷的正规获取渠道；
   3) 指向同题型的仿真卷，先练手再看真题。
*/
(function(){
  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };

  function vmap(){
    var m = {};
    (window.VIDEO_DATA || []).forEach(function(v){ m[v.id] = v; });
    return m;
  }

  /* 每年每科挂了哪些真题讲解（bv 来自 data-video.js） */
  var YEARS = [
    {y:2025, cs:['v03','v04'], math:['v08','v09','v10'], en:['v12']},
    {y:2024, cs:[], math:[], en:[]},
    {y:2023, cs:['v05'], math:[], en:[]},
    {y:2022, cs:[], math:[], en:[]},
    {y:2021, cs:[], math:[], en:[]}
  ];

  /* 没挂讲解的年份不能只写「原卷需自取」——那等于告诉学生「这年白费」。
     题型的骨架年年一样：2021/2022 的计算机也是那七个模块，高数也是那十章。
     所以空年份改成「按题型找同类讲解」：从已挂的课里挑覆盖同样题型的那几节，
     学生对着练，等真的讲解挂上来再换。 这些是「同类题型」而不是「这一年的真题」，
     标签必须写清楚，不能让学生误以为是原年讲解。 */
  var SIM = {
    cs:   ['v01','v02','v06'],
    math: ['v07'],
    en:   ['v11','v13','v14']
  };
  var SIM_NOTE = {
    cs:   '计算机七个模块的题面结构近年没大改，用这几节先把硬件、进制、网络、办公软件的顺序过一遍',
    math: '高数按十章走，极限、导数、积分三块的固定套路先立住，再看当年题型说明',
    en:   '英语单选的考点重复率很高，这几节按语法点讲，比只刷某一年的卷子更划算'
  };

  function cell(label, ids, vm, sub, allowSim){
    var has = ids && ids.length;
    var html = '<div class="ry-cell' + (has ? ' has' : '') + '">' +
      '<i>' + (has ? '本站有讲解 ' + ids.length + ' 节' : '原卷需自取') + '</i>' +
      '<b>' + esc(label) + '</b><br>';
    if(has){
      html += ids.map(function(id){
        var v = vm[id];
        if(!v) return '';
        return '<button class="exx-btn" type="button" data-tv="' + esc(v.bv) + '" data-tt="' + esc(v.title) + '" data-ts="' + v.sub + '">' + esc(v.title.slice(0, 18)) + '… ›</button>';
      }).join('<br>');
    } else {
      html += '<span style="color:var(--ink3);font-size:11.5px">去下方渠道买正版卷，或用 <a href="#/exam">仿真卷</a> 先按同题型练</span>';
      /* 空年份补「同类题型」课：不写清楚会让学生以为是这一年的讲解 */
      var sims = allowSim && SIM[sub] ? SIM[sub].map(function(id){ return vm[id]; }).filter(Boolean) : [];
      if(sims.length){
        html += '<div class="sim-note">' +
          '<span class="sim-k">题型相近</span>' +
          '<em>' + esc(SIM_NOTE[sub] || '') + '</em>' +
          sims.map(function(v){
            return '<button class="exx-btn sim" type="button" data-tv="' + esc(v.bv) + '" data-tt="' + esc(v.title) + '" data-ts="' + v.sub + '">' + esc(v.title.slice(0, 20)) + ' ›</button>';
          }).join('') +
        '</div>';
      }
    }
    return html + '</div>';
  }

  function yearBlock(r, vm){
    var n = (r.cs.length + r.math.length + r.en.length);
    return '<div class="real-year">' +
      '<div class="ry-head"><b>' + r.y + '</b><span>四川省统招专升本 · 三科 · ' + (n ? '站内讲解 ' + n + ' 节' : '暂无站内讲解，先自取原卷') + '</span></div>' +
      '<div class="ry-grid">' +
        cell('计算机基础', r.cs, vm, 'cs', !n) +
        cell('高等数学', r.math, vm, 'math', !n) +
        cell('大学英语', r.en, vm, 'en', !n) +
      '</div>' +
    '</div>';
  }

  function viewReal(view){
    var vm = vmap();
    /* 有讲解的年份展开，一条都没有的年份折起来。
       v2.1 之前的五个年份全是整块占位，2021/2022/2024 三块空表格
       把有内容的 2025/2023 挤到下面，看起来像「整个档案都是空的」。 */
    var filled = YEARS.filter(function(r){ return r.cs.length || r.math.length || r.en.length; });
    var empty  = YEARS.filter(function(r){ return !(r.cs.length || r.math.length || r.en.length); });
    var totalBlogs = filled.reduce(function(s, r){ return s + r.cs.length + r.math.length + r.en.length; }, 0);

    view.innerHTML =
      '<section class="hero-sm">' +
        '<p class="eyebrow">真题档案 · 2021—2025</p>' +
        '<h1>五年真题，按年份排好</h1>' +
        '<p class="lede">真题原卷的版权在命题方和出版方手里，本站不放扫描件；但每一年每一科「到哪儿拿原卷、站内有没有讲解」都给你列清楚了。真题讲解课全部是 B 站公开课，点开就在站内播放。<b>' + filled.length + ' 个年份有站内讲解，共 ' + totalBlogs + ' 节。</b></p>' +
      '</section>' +

      '<div class="rpt-grid" style="margin-bottom:18px">' +
        '<div class="rpt-card"><div class="rc-num">' + filled.length + '<small>/' + YEARS.length + '</small></div><div class="rc-lb">年份有讲解</div></div>' +
        '<div class="rpt-card"><div class="rc-num">' + totalBlogs + '<small>节</small></div><div class="rc-lb">真题讲解课</div></div>' +
        '<div class="rpt-card"><div class="rc-num">' + (YEARS.length - filled.length) + '<small>年</small></div><div class="rc-lb">待补讲解</div></div>' +
      '</div>' +

      '<div class="panel" style="padding:14px 16px">' +
        '<p class="hint" style="margin:0 0 8px">用法建议：先按 <b>仿真卷 → 错题本 → 真题讲解</b> 的顺序走。真题留着当"体检"，别一上来就刷完。</p>' +
        '<div class="exx-acts" style="margin-top:0">' +
          '<a class="exx-btn hot" href="#/exam">先做三科仿真卷</a>' +
          '<a class="exx-btn" href="#/mistakes">看我的错题本</a>' +
          '<a class="exx-btn" href="#/topics">专题网课全表</a>' +
        '</div>' +
      '</div>' +

      filled.map(function(r){ return yearBlock(r, vm); }).join('') +

      (empty.length ? (
        '<details class="real-empty">' +
          '<summary>' + empty.map(function(r){ return r.y; }).join(' / ') + ' 年：站内暂无讲解' +
            '<span class="hint" style="font-weight:400">（点开看该年份怎么自取原卷）</span></summary>' +
          empty.map(function(r){ return yearBlock(r, vm); }).join('') +
          '<p class="hint" style="margin-top:10px">这几年的课还没挂上来。缺的年份会随网课更新补上；在那之前，用仿真卷按同题型练，效果不比刷原卷差。</p>' +
        '</details>'
      ) : '') +

      '<div class="panel"><div class="panel-head"><h2>原卷去哪拿</h2><span class="hint">按可靠程度排序</span></div>' +
        '<ul class="points">' +
          '<li><span><b>四川省教育考试院官网</b>：每年的考试说明、题型示例、政策文件都以这里为准，报考前先看一遍今年的考试大纲有没有变。</span></li>' +
          '<li><span><b>报考院校的教务处 / 继续教育学院</b>：部分学校会在官网挂参考教材、往年题型说明，考试范围以学校当年发的文件为准。</span></li>' +
          '<li><span><b>正版真题汇编教辅</b>：出版社的《四川省专升本历年真题》类图书，纸质卷最完整，几十块，比到处找 PDF 靠谱。</span></li>' +
          '<li><span><b>B 站真题讲解</b>：站内已挂 2025 计算机、2025 高数（三节）、2025 英语单选、2023 计算机大题，跟着老师对答案最快。</span></li>' +
        '</ul>' +
      '</div>' +

      '<p class="hint">说明：这里只做索引与讲解聚合，不提供、也不代传任何真题原文；年份与科目以你报考当年的官方文件为准。缺的年份会随着网课更新陆续补上。</p>';

    if(window.renderMathInElement){ /* 本页无公式 */ }
  }

  window.viewReal = viewReal;
  if(window.ZSB && window.ZSB.ROUTES){
    window.ZSB.ROUTES.real = viewReal;
    if(/^#\/?real(\/|$)/.test(location.hash)) window.ZSB.render();
  }
})();
