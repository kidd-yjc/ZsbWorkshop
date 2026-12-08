/* ===== 套卷导出 A4 纸卷（v2.5.0）=====
   原来只能在屏幕上做，做完就关掉。想提前打出来在纸上做、或者带到自习室，
   就得自己截图拼。这里把一套卷排成 A4 版式，浏览器「打印 → 另存为 PDF」即可。

   做法：不在新窗口里 document.write（file:// 下内嵌 WebView 常被拦），
   而是在当前页塞一个 #paper-print 容器，用 @media print 只留它。
   屏幕上不可见，打印时才出现。
*/
(function(){
'use strict';

  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };

  function box(){
    var el = document.getElementById('paper-print');
    if(el) return el;
    el = document.createElement('div');
    el.id = 'paper-print';
    el.className = 'paper-print';
    el.setAttribute('aria-hidden','true');
    document.body.appendChild(el);
    return el;
  }

  function head(title, sub){
    return '<div class="pp-head">' +
      '<div class="pp-title">'+esc(title)+'</div>' +
      '<div class="pp-sub">'+esc(sub)+'</div>' +
      '<div class="pp-line"><span>姓名 ______________</span><span>日期 ______________</span>' +
      '<span>得分 ________</span></div>' +
    '</div>';
  }

  /* 只出题干和答题卡，不含卷头和页脚——三科合集要用它拼 */
  function partHtml(p, withAns){
    var body = p.qs.map(function(q, k){
      var judge = q.tf===true || (q.tf===undefined && q.opts.length===2);
      return '<div class="pp-q">' +
        '<div class="pp-q-h"><b>'+(k+1)+'.</b>'+(q.ch?'<span class="pp-ch">'+esc(q.ch)+'</span>':'')+'</div>' +
        '<div class="pp-stem">'+esc(q.q)+'</div>' +
        (judge
          ? '<div class="pp-opts pp-judge">（　）对　　（　）错</div>'
          : '<div class="pp-opts">'+q.opts.map(function(o,k2){
              return '<div><b>'+'ABCD'[k2]+'.</b> '+esc(o)+'</div>';
            }).join('')+'</div>') +
        (withAns
          ? '<div class="pp-ans">答案：'+esc(q.opts[q.ans])+(q.exp?'<br>解析：'+esc(q.exp):'')+'</div>'
          : '') +
      '</div>';
    }).join('');

    var sheet = '';
    if(!withAns){
      var n = p.qs.length;
      sheet = '<div class="pp-sheet"><div class="pp-sheet-h">答题卡</div><div class="pp-grid">' +
        p.qs.map(function(q,k){
          var judge = q.tf===true || (q.tf===undefined && q.opts.length===2);
          return '<div class="pp-cell"><span class="pp-no">'+(k+1)+'</span>' +
            (judge ? '<span class="pp-box">对</span><span class="pp-box">错</span>'
                   : '<span class="pp-box">A</span><span class="pp-box">B</span><span class="pp-box">C</span><span class="pp-box">D</span>') +
          '</div>';
        }).join('') + '</div></div>';
    }
    return (p.note ? '<p class="pp-note">'+esc(p.note)+'</p>' : '') + body + sheet;
  }

  function qsHtml(p, withAns){
    return head(p.title, (p.sub==='cs'?'计算机基础':p.sub==='math'?'高等数学':'英语') +
      ' · '+p.qs.length+' 题 · 满分 '+p.total+' 分 · 建议 '+p.time+' 分钟') +
      partHtml(p, withAns) +
      '<div class="pp-foot">升本工坊 · 仿真卷（按四川考纲自拟，非真题原卷）</div>';
  }

  /* 三科连着打：整卷模考那种长卷 */
  function comboHtml(ids, withAns){
    var list = (window.EXAM_DATA||[]).filter(function(p){ return ids.indexOf(p.id)>=0; });
    if(!list.length) return '';
    var order = ['cs','math','en'];
    list.sort(function(a,b){ return order.indexOf(a.sub)-order.indexOf(b.sub); });
    var min = list.reduce(function(s,p){ return s+(p.time||60); }, 0);
    var total = list.reduce(function(s,p){ return s+p.total; }, 0);
    var n = list.reduce(function(s,p){ return s+p.qs.length; }, 0);
    return head('专升本三科 · 整卷模考', '共 '+n+' 题 · 满分 '+total+' 分 · 建议 '+min+' 分钟（三科连考）') +
      list.map(function(p){
        return '<div class="pp-sec">— '+(p.sub==='cs'?'计算机基础':p.sub==='math'?'高等数学':'英语')+' · '+esc(p.title)+' —</div>' +
          partHtml(p, withAns);
      }).join('') +
      '<div class="pp-foot">升本工坊 · 仿真卷（按四川考纲自拟，非真题原卷）</div>';
  }

  function print(html){
    var el = box();
    el.innerHTML = html;
    /* 打印样式里 @page 定了 A4，但屏幕上看不见；这里只负责把内容换进去 */
    setTimeout(function(){ try{ window.print(); }catch(e){} }, 60);
  }

  /* 对外：一套卷。withAns 为真时附答案与解析（教师版） */
  window.ZSB_PRINT_PAPER = function(id, withAns){
    var p = (window.EXAM_DATA||[]).filter(function(x){ return x.id===id; })[0];
    if(!p){ if(window.ZSB) ZSB.toast('没有这套卷'); return; }
    print(qsHtml(p, !!withAns));
  };

  /* 对外：三科合集 */
  window.ZSB_PRINT_COMBO = function(ids, withAns){
    var html = comboHtml(ids||[], !!withAns);
    if(!html){ if(window.ZSB) ZSB.toast('没有选中的卷'); return; }
    print(html);
  };
})();
