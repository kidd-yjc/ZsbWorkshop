/* ===== 图形实验室：函数图像 / 隐式方程 / 散点 =====
   自写轻量绘图内核，不依赖任何 CDN，离线与 APK 内都能跑。
   GitHub 上的同类开源项目（想换更专业的可以替换本节）：
   - function-plot（MIT，支持函数与数据点，最接近 Desmos 的轻量版）
   - JSXGraph（LGPL，几何作图能力强，支持拖动点）
   - MathBox（MIT，Three.js 之上的 3D 数学可视化）
   - Mafs（MIT，React 组件，交互式坐标系）
*/
(function(){
  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };

  var COLORS = ['#c0392b', '#1f6f54', '#2b5fa8', '#8a5a1c', '#6c3f9c', '#0b7a75'];
  var FNS = [
    {ex:'x^2', color:COLORS[0], on:true}
  ];
  var PTS = '';
  var view = {cx:0, cy:0, span:8};
  var compiled = [];
  var dragging = null;

  /* ---------- 系数滑块（v3.13.1） ----------
     写 kx、ax^2+bx+c 这类式子时，k/a/b/c/m/n 会自动变成滑杆，拖一下就能看图像怎么动。
     专升本最爱问的就是「k 变了抛物线怎么变」，这样不用改公式也能看见。 */
  var PARAMS = ['k', 'a', 'b', 'c', 'm', 'n'];
  var PVAL = {k: 1, a: 1, b: 0, c: 0, m: 1, n: 0};
  var PMIN = -5, PMAX = 5, PSTEP = 0.1;
  var usedParams = [];

  /* 隐式乘法：2x / 2(x+1) / x(x+1) / (x+1)(x-1) / 3sin(x) 都当乘号处理。
     以前输 2x 会直接 SyntaxError（Invalid or unexpected token），这就是「公式一变就报错」的根因。 */
  var FN_NAMES = ['asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'sqrt', 'abs', 'exp',
                  'ln', 'lg', 'log', 'floor', 'ceil', 'round', 'pow', 'max', 'min'];
  /* 按长度从长到短试，保证 sin 不被拆成 s*i*n、exp 不被当成 e*x*p */
  var NAME_TOKENS = FN_NAMES.slice().concat(['pi']).sort(function(a, b){ return b.length - a.length; });
  function implicitMul(t){
    var out = '', prev = '', i = 0;
    while(i < t.length){
      var ch = t[i];
      if(/[0-9.]/.test(ch)){
        var num = '';
        while(i < t.length && /[0-9.]/.test(t[i])) { num += t[i]; i++; }
        if(prev === 'v' || prev === ')') out += '*';
        out += num; prev = 'n';
        continue;
      }
      if(/[a-z]/.test(ch)){
        /* 按字母逐个走：kx 要拆成 k*x，但 sin / pi 这种整体词不能被拆开 */
        var word = null;
        for(var q = 0; q < NAME_TOKENS.length; q++){
          var w0 = NAME_TOKENS[q];
          if(t.substr(i, w0.length) === w0 && !/[a-z0-9_]/.test(t.charAt(i + w0.length))){ word = w0; break; }
        }
        if(word){
          if(prev === 'n' || prev === 'v' || prev === ')') out += '*';
          out += word;
          prev = (word === 'pi') ? 'v' : 'f';
          i += word.length;
          continue;
        }
        if(prev === 'n' || prev === 'v' || prev === ')') out += '*';
        out += ch; prev = 'v'; i++;
        continue;
      }
      if(ch === '('){
        if(prev === 'n' || prev === 'v' || prev === ')') out += '*';
        out += '('; prev = '('; i++; continue;
      }
      if(ch === ')'){ out += ')'; prev = ')'; i++; continue; }
      if(ch === '*' || ch === '/' || ch === '+' || ch === '-' || ch === ','){
        out += ch; prev = 'op'; i++; continue;
      }
      i++;
    }
    return out;
  }

  /* ---------- 表达式编译 ---------- */
  function compile(raw){
    var s = String(raw||'').trim();
    if(!s) return null;
    s = s.replace(/π/g, 'pi').replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[，]/g, ' ')
         .replace(/[×∗·]/g, '*').replace(/[÷]/g, '/').replace(/[−–—]/g, '-').replace(/[＋]/g, '+');
    var implicit = false;
    var yform = s.match(/^\s*y\s*=\s*(.+)$/i);
    if(yform && yform[1].toLowerCase().indexOf('y') < 0){
      s = yform[1];                     // y = f(x) 按显函数处理
    }else if(s.indexOf('=') >= 0){
      var p = s.split('=');
      if(p.length !== 2) throw new Error('只能有一个等号');
      s = '(' + p[0] + ')-(' + p[1] + ')';
      implicit = true;
    }
    var t = s.toLowerCase();
    if(/[^0-9a-z_+\-*\/().,\s^]/.test(t)) throw new Error('只能输入数字、x、y、括号和 + - * / ^');
    if(/\b(window|document|eval|function|constructor|proto|localstorage|fetch|this|new)\b/.test(t)) throw new Error('这个写法不支持');
    if(t.indexOf('y') >= 0) implicit = true;
    t = t.replace(/\^/g, '**');
    /* 空格先留着传给隐式乘法，这样 2pi x 里 pi 和 x 不会粘成一个词；乘号补完再去空格 */
    t = implicitMul(t).replace(/\s+/g, '');
    var used = PARAMS.filter(function(p){
      return new RegExp('(^|[^a-z0-9_])' + p + '([^a-z0-9_]|$)').test(t);
    });
    t = t.replace(/\bpi\b/g, 'PI').replace(/\be\b/g, 'E');
    var args = ['x', 'y'].concat(PARAMS);
    var body = 'var LN=Math.log,LG=Math.log10,ln=Math.log,lg=Math.log10;with(Math){return (' + t + ');}';
    var fn = new Function(args.join(','), body);
    return {
      f: function(x, y){ return fn(x, y, PVAL.k, PVAL.a, PVAL.b, PVAL.c, PVAL.m, PVAL.n); },
      implicit: implicit,
      params: used
    };
  }

  function recompile(){
    compiled = FNS.map(function(o){
      if(!o.on) return {ok:false, off:true};
      try{
        var c = compile(o.ex);
        if(!c) return {ok:false, err:'空表达式'};
        // 试算一次，抓 ReferenceError 之类的运行期错误
        c.f(0.37, 0.11);
        return {ok:true, f:c.f, implicit:c.implicit, color:o.color, params:c.params};
      }catch(e){
        var msg = (e && e.message) || '表达式有误';
        /* 原来直接把 JS 的英文报错（Invalid or unexpected token）贴到界面上，
           学生根本不知道错在哪。现在换成能照着改的提示。 */
        if(/is not defined/i.test(msg)) msg = '有不认识的字母：只支持 x、y 和系数 k a b c m n';
        else if(/Invalid or unexpected token|Unexpected (token|number|end)|Unexpected end of input/i.test(msg))
          msg = '这条公式看不懂：检查一下乘号和括号，2x 和 2*x 都行，平方用 x^2';
        else if(/Unexpected|SyntaxError|missing \)/i.test(msg)) msg = '公式写法有问题，试试 2*x^2 这种写法';
        else if(/只能输入|只能有|不支持/.test(msg)) { /* 自己抛的中文错误，原样显示 */ }
        else msg = '这条公式暂时算不了：' + msg;
        return {ok:false, err:msg};
      }
    });
  }

  /* ---------- 视图工具 ---------- */
  function bounds(W, H){
    var ySpan = view.span * H / Math.max(1, W);
    return {
      x0: view.cx - view.span/2, x1: view.cx + view.span/2,
      y0: view.cy - ySpan/2,    y1: view.cy + ySpan/2
    };
  }
  function niceStep(raw){
    var p = Math.pow(10, Math.floor(Math.log(raw)/Math.LN10));
    var n = raw / p;
    var m = n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10;
    return m * p;
  }

  /* ---------- 绘制 ---------- */
  function draw(){
    var cvs = document.getElementById('plot-cv');
    if(!cvs) return;
    var boxEl = cvs.parentNode;
    var W = boxEl.clientWidth || 320, H = boxEl.clientHeight || 320;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(W*dpr); cvs.height = Math.round(H*dpr);
    cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
    var g = cvs.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    /* 画布原来深色主题下是纯黑 #151318，一块黑框压在纸色页面上很突兀。
       现在统一成「纸感」：浅色是米白图纸，深色是偏冷的深蓝灰而不是纯黑，
       网格和坐标轴也跟着调淡，看起来像一张方格纸而不是黑屏。 */
    var bg = dark ? '#1f242d' : '#fcf9f2';
    var grid = dark ? 'rgba(198,214,236,.13)' : 'rgba(33,31,27,.09)';
    var axis = dark ? 'rgba(198,214,236,.46)' : 'rgba(33,31,27,.38)';
    var label = dark ? '#96a3b5' : '#8a857c';
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    var b = bounds(W, H);
    var X = function(x){ return (x - b.x0) / (b.x1 - b.x0) * W; };
    var Y = function(y){ return H - (y - b.y0) / (b.y1 - b.y0) * H; };

    /* 网格 */
    var step = niceStep(view.span / 8);
    g.lineWidth = 1; g.strokeStyle = grid;
    var x = Math.ceil(b.x0/step)*step;
    for(; x <= b.x1; x += step){
      var px = Math.round(X(x)) + .5;
      g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke();
    }
    var y = Math.ceil(b.y0/step)*step;
    for(; y <= b.y1; y += step){
      var py = Math.round(Y(y)) + .5;
      g.beginPath(); g.moveTo(0, py); g.lineTo(W, py); g.stroke();
    }

    /* 坐标轴 */
    g.strokeStyle = axis; g.lineWidth = 1.2;
    var zx = Y(0), zy = X(0);
    if(zx >= 0 && zx <= H){ g.beginPath(); g.moveTo(0, zx+.5); g.lineTo(W, zx+.5); g.stroke(); }
    if(zy >= 0 && zy <= W){ g.beginPath(); g.moveTo(zy+.5, 0); g.lineTo(zy+.5, H); g.stroke(); }

    /* 刻度数字 */
    g.fillStyle = label; g.font = '10px ui-sans-serif,system-ui,sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'top';
    for(x = Math.ceil(b.x0/step)*step; x <= b.x1; x += step){
      if(Math.abs(x) < step/1000) continue;
      var lx = X(x);
      if(lx < 14 || lx > W-14) continue;
      g.fillText(fmtNum(x), lx, Math.min(Math.max(zx + 4, 2), H-13));
    }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for(y = Math.ceil(b.y0/step)*step; y <= b.y1; y += step){
      if(Math.abs(y) < step/1000) continue;
      var ly = Y(y);
      if(ly < 8 || ly > H-8) continue;
      g.fillText(fmtNum(y), Math.min(Math.max(zy - 5, 22), W-3), ly);
    }

    /* 函数曲线 */
    recompile();
    compiled.forEach(function(c){
      if(!c || !c.ok) return;
      g.strokeStyle = c.color; g.lineWidth = 2; g.lineJoin = 'round';
      if(c.implicit){ drawImplicit(g, c.f, b, W, H); return; }
      g.beginPath();
      var pen = false;
      for(var px2 = 0; px2 <= W; px2++){
        var xx = b.x0 + (b.x1 - b.x0) * px2 / W;
        var yy;
        try{ yy = c.f(xx, 0); }catch(e){ pen = false; continue; }
        if(typeof yy !== 'number' || !isFinite(yy) || Math.abs(yy) > 1e7){ pen = false; continue; }
        var sy = Y(yy);
        if(sy < -H*4 || sy > H*5){ pen = false; continue; }
        if(!pen){ g.moveTo(px2, sy); pen = true; }
        else g.lineTo(px2, sy);
      }
      g.stroke();
    });

    /* 散点 */
    var pts = parsePoints(PTS);
    if(pts.length){
      g.fillStyle = dark ? '#f0eae0' : '#211f1b';
      g.strokeStyle = dark ? '#151318' : '#fffdf7';
      g.lineWidth = 1.5;
      pts.forEach(function(p){
        var cxp = X(p[0]), cyp = Y(p[1]);
        g.beginPath(); g.arc(cxp, cyp, 4, 0, Math.PI*2); g.fill(); g.stroke();
      });
    }

    /* 交点：先算再画，圆点 + 坐标，画完同步到右边（横屏）/下面（竖屏）的列表 */
    var ints = intersections(b);
    ints.list.forEach(function(p){
      var px2 = X(p.x), py2 = Y(p.y);
      if(px2 < -20 || px2 > W + 20 || py2 < -20 || py2 > H + 20) return;
      g.beginPath(); g.arc(px2, py2, 5, 0, Math.PI * 2);
      g.fillStyle = p.color; g.fill();
      g.lineWidth = 2; g.strokeStyle = dark ? '#1f242d' : '#ffffff'; g.stroke();
      var tx = '(' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ')';
      g.font = '11px ui-sans-serif,system-ui,sans-serif';
      g.textAlign = 'left'; g.textBaseline = 'bottom';
      var tw = g.measureText(tx).width;
      var bx = px2 + 8, by = py2 - 7;
      if(bx + tw > W - 4) bx = px2 - 8 - tw;
      if(by < 12) by = py2 + 16;
      g.fillStyle = dark ? 'rgba(31,36,45,.82)' : 'rgba(255,253,247,.92)';
      g.fillRect(bx - 3, by - 12, tw + 6, 14);
      g.fillStyle = p.color;
      g.fillText(tx, bx, by);
    });
    var sig = ints.pairs + '|' + ints.list.map(function(p){ return p.x.toFixed(2) + ',' + p.y.toFixed(2); }).join(';');
    if(sig !== draw._sig){ draw._sig = sig; paintInts(ints); }

    /* 空状态 */
    if(!compiled.some(function(c){ return c && c.ok; }) && !pts.length){
      g.fillStyle = label; g.font = '13px ui-sans-serif,system-ui,sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('在上面输入 y=x^2 或 x^2+y^2=4，再点「绘制」', W/2, H/2);
    }
  }

  function fmtNum(v){
    var a = Math.abs(v);
    if(a >= 10000 || (a > 0 && a < 0.001)) return v.toExponential(0);
    /* v3.13.0：刻度统一两位小数，-0.00 这种负零直接归零 */
    if(a < 1e-9) return '0.00';
    return v.toFixed(2);
  }

  /* ---------- 交点（v3.13.0） ----------
     两条显函数都有效时，沿当前视野横向扫描差值 f1-f2，
     符号一变就在这一小段里二分 60 次，误差能压到 1e-12 量级。
     取到的点再校验落在视野内，按 x 距离去重，避免同一点被标两次。 */
  function intersections(b){
    var ok = [];
    compiled.forEach(function(c, i){
      if(c && c.ok && !c.implicit) ok.push({f:c.f, color:c.color, i:i});
    });
    if(ok.length < 2) return {list:[], pairs:0};
    var N = 900, list = [], pairs = 0;
    for(var a = 0; a < ok.length; a++){
      for(var d = a + 1; d < ok.length; d++){
        pairs++;
        var f1 = ok[a].f, f2 = ok[d].f;
        var diff = function(x){
          var v1, v2;
          try{ v1 = f1(x, 0); v2 = f2(x, 0); }catch(e){ return NaN; }
          if(typeof v1 !== 'number' || typeof v2 !== 'number') return NaN;
          if(!isFinite(v1) || !isFinite(v2)) return NaN;
          return v1 - v2;
        };
        var prevX = b.x0, prevV = diff(prevX);
        for(var k = 1; k <= N; k++){
          var xx = b.x0 + (b.x1 - b.x0) * k / N;
          var vv = diff(xx);
          if(isFinite(prevV) && isFinite(vv) && prevV === 0){
            pushInt(prevX);
          }
          if(isFinite(prevV) && isFinite(vv) && prevV * vv < 0){
            var lo = prevX, hi = xx, flo = prevV;
            for(var it = 0; it < 60; it++){
              var mid = (lo + hi) / 2, fm = diff(mid);
              if(!isFinite(fm)) break;
              if(flo * fm <= 0){ hi = mid; } else { lo = mid; flo = fm; }
            }
            pushInt((lo + hi) / 2);
          }
          prevX = xx; prevV = vv;
        }

        function pushInt(x){
          var y;
          try{ y = f1(x, 0); }catch(e){ return; }
          if(typeof y !== 'number' || !isFinite(y)) return;
          if(y < b.y0 - Math.abs(b.y1 - b.y0) || y > b.y1 + Math.abs(b.y1 - b.y0)) return;
          for(var q = 0; q < list.length; q++){
            if(Math.abs(list[q].x - x) < Math.abs(b.x1 - b.x0) / 4000) return;
          }
          list.push({x:x, y:y, color:ok[a].color});
        }
      }
    }
    list.sort(function(p, q){ return p.x - q.x; });
    return {list:list.slice(0, 8), pairs:pairs};
  }

  function paintInts(res){
    var box = document.getElementById('plot-ints');
    if(!box) return;
    if(!res || !res.pairs){
      box.innerHTML = '<p class="hint">把两条曲线都填上，交点会自动算出来。</p>';
      return;
    }
    if(!res.list.length){
      box.innerHTML = '<p class="hint">当前的视野里这两条没有交点。把某一条改一下，或者缩小一点再看。</p>';
      return;
    }
    box.innerHTML = res.list.map(function(p, i){
      return '<div class="plot-int-row"><i style="background:' + p.color + '"></i>' +
        '<b>(' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ')</b>' +
        '<span>第 ' + (i + 1) + ' 个交点</span></div>';
    }).join('');
  }

  /* 隐函数 F(x,y)=0：网格 + marching squares */
  function drawImplicit(g, f, b, W, H){
    var nx = 140, ny = 110;
    var dx = (b.x1 - b.x0) / nx, dy = (b.y1 - b.y0) / ny;
    var vals = [], i, j, v;
    for(j = 0; j <= ny; j++){
      vals[j] = [];
      for(i = 0; i <= nx; i++){
        v = NaN;
        try{ v = f(b.x0 + i*dx, b.y0 + j*dy); }catch(e){ v = NaN; }
        vals[j][i] = (typeof v === 'number' && isFinite(v)) ? v : NaN;
      }
    }
    var X = function(x){ return (x - b.x0) / (b.x1 - b.x0) * W; };
    var Y = function(y){ return H - (y - b.y0) / (b.y1 - b.y0) * H; };
    g.beginPath();
    function seg(x1, y1, x2, y2){ g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); }
    for(j = 0; j < ny; j++){
      for(i = 0; i < nx; i++){
        var a = vals[j][i], bb = vals[j][i+1], c = vals[j+1][i+1], d = vals[j+1][i];
        if(isNaN(a) || isNaN(bb) || isNaN(c) || isNaN(d)) continue;
        var cxp = b.x0 + i*dx, cyp = b.y0 + j*dy;
        var hits = [];
        function edge(v1, v2, p1x, p1y, p2x, p2y){
          if((v1 < 0) !== (v2 < 0)){
            var t = v1 / (v1 - v2);
            hits.push([p1x + (p2x - p1x)*t, p1y + (p2y - p1y)*t]);
          }
        }
        edge(a, bb, cxp, cyp, cxp+dx, cyp);
        edge(bb, c, cxp+dx, cyp, cxp+dx, cyp+dy);
        edge(c, d, cxp+dx, cyp+dy, cxp, cyp+dy);
        edge(d, a, cxp, cyp+dy, cxp, cyp);
        if(hits.length === 2) seg(hits[0][0], hits[0][1], hits[1][0], hits[1][1]);
        else if(hits.length === 4){
          seg(hits[0][0], hits[0][1], hits[1][0], hits[1][1]);
          seg(hits[2][0], hits[2][1], hits[3][0], hits[3][1]);
        }
      }
    }
    g.stroke();
  }

  function parsePoints(txt){
    var out = [];
    String(txt||'').split(/\n|;/).forEach(function(line){
      var m = line.trim().match(/^-?\d*\.?\d+\s*[,，\s]\s*-?\d*\.?\d+$/);
      if(!m) return;
      var nums = line.trim().split(/[,，\s]+/);
      var a = parseFloat(nums[0]), b = parseFloat(nums[1]);
      if(isFinite(a) && isFinite(b)) out.push([a, b]);
    });
    return out;
  }

  /* ---------- 页面 ---------- */
  function viewPlot(viewEl){
    viewEl.innerHTML =
      '<section class="hero-sm hero-plot">' +
        '<p class="eyebrow">图形实验室</p>' +
        '<h1>把方程画出来</h1>' +
        '<p class="lede">输 <b>y=x^2</b> 看函数图像，输 <b>x^2+y^2=4</b> 看隐式曲线，也可以在下面贴一串 (x, y) 点。乘号能省，<b>2x</b> 就是 2*x；写 <b>y=kx+b</b> 会出现系数滑杆，拖着看图像怎么变。拖动平移、双指或滚轮缩放，全离线计算。</p>' +
      '</section>' +

      '<div class="plot-wrap">' +
        '<div class="plot-canvas-box"><canvas id="plot-cv"></canvas>' +
          '<div class="plot-tip">拖动画布平移 · 双指/滚轮缩放</div>' +
        '</div>' +
        '<div class="panel plot-panel plot-side">' +
          '<div class="panel-head"><h2>函数</h2><span class="hint">y=x^2 · sin(x) · x^2+y^2=4</span></div>' +
          '<div id="plot-inputs"></div>' +
          '<div id="plot-params" class="plot-params" style="display:none"></div>' +
          '<button class="btn sm" data-act="plotadd" style="margin-top:8px">+ 再加一条曲线</button>' +
          '<div class="panel-head" style="margin-top:14px"><h2>交点</h2><span class="hint">自动算，两位小数</span></div>' +
          '<div id="plot-ints" class="plot-ints"><p class="hint">把两条曲线都填上，交点会自动算出来。</p></div>' +
          '<div class="plot-presets">' +
            ['y=x^2','y=sin(x)','y=1/x','y=ln(x)','x^2+y^2=4','y=e^x'].map(function(p){
              return '<button class="chip" data-act="plotpreset" data-ex="' + esc(p) + '">' + esc(p) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="panel-head" style="margin-top:18px"><h2>散点</h2><span class="hint">一行一个，如 1,3</span></div>' +
          '<textarea id="plot-pts" rows="3" placeholder="0,0&#10;1,3&#10;2,8">' + esc(PTS) + '</textarea>' +
          '<div class="plot-actions">' +
            '<button class="btn primary" data-act="plotdraw">绘制</button>' +
            '<button class="btn" data-act="plotreset">重置视图</button>' +
          '</div>' +
          '<p class="hint" style="margin-top:10px">乘号可以省：2x、3(x+1)、(x+1)(x-1) 都认。支持 sin cos tan asin acos atan sqrt abs exp ln lg floor，圆周率写 pi，常数写 e。写 kx 或 ax^2+bx+c 时下面会出现系数滑杆，拖着看图像怎么变。隐式曲线用网格逐步逼近，形状对但边界略毛，属正常。</p>' +
        '</div>' +
      '</div>';

    paintInputs();
    requestAnimationFrame(function(){ draw(); });
  }

  function paintParams(){
    var boxEl = document.getElementById('plot-params');
    if(!boxEl) return;
    var used = [];
    compiled.forEach(function(c){
      if(c && c.ok && c.params) c.params.forEach(function(p){ if(used.indexOf(p) < 0) used.push(p); });
    });
    used = PARAMS.filter(function(p){ return used.indexOf(p) >= 0; });
    usedParams = used;
    if(!used.length){ boxEl.innerHTML = ''; boxEl.style.display = 'none'; return; }
    boxEl.style.display = '';
    var h = '<div class="plot-params-h">拖动系数，看图像怎么变</div>';
    used.forEach(function(p){
      h += '<div class="plot-param">' +
        '<b>' + p + '</b>' +
        '<input type="range" data-param="' + p + '" min="' + PMIN + '" max="' + PMAX + '" step="' + PSTEP + '" value="' + PVAL[p] + '">' +
        '<em data-pv="' + p + '">' + fmtNum(PVAL[p]) + '</em>' +
      '</div>';
    });
    boxEl.innerHTML = h;
    Array.prototype.forEach.call(boxEl.querySelectorAll('input[type=range]'), function(r){
      r.addEventListener('input', function(){
        var p = r.getAttribute('data-param');
        PVAL[p] = Number(r.value);
        var em = boxEl.querySelector('[data-pv="' + p + '"]');
        if(em) em.textContent = fmtNum(PVAL[p]);
        /* 只重算不和重画输入行：重画输入行会把正在拖的滑块换掉，手会断 */
        recompile(); draw();
      });
    });
  }

  function paintInputs(){
    var boxEl = document.getElementById('plot-inputs');
    if(!boxEl) return;
    boxEl.innerHTML = FNS.map(function(o, i){
      var c = compiled[i];
      var bad = c && !c.ok && !c.off ? c.err : '';
      return '<div class="plot-row' + (o.on ? '' : ' off') + '">' +
        '<button class="plot-dot" data-act="plotcolor" data-i="' + i + '" style="background:' + o.color + '" title="换个颜色"></button>' +
        '<input class="input" data-i="' + i + '" value="' + esc(o.ex) + '" placeholder="y = ...">' +
        '<button class="plot-del" data-act="plotdel" data-i="' + i + '" title="删掉这条">×</button>' +
        (bad ? '<p class="plot-err">' + esc(bad) + '</p>' : '') +
      '</div>';
    }).join('');

    Array.prototype.forEach.call(boxEl.querySelectorAll('input'), function(inp){
      inp.addEventListener('input', function(){
        var i = Number(inp.getAttribute('data-i'));
        if(!FNS[i]) return;
        FNS[i].ex = inp.value; FNS[i].on = true;
        clearTimeout(inp._t);
        inp._t = setTimeout(function(){
          /* 350ms 里可能已经删行/重绘过，这时 inp 早就从文档里摘掉了，
             再按下标去写 FNS 会写到别的曲线上 */
          if(!document.body.contains(inp)) return;
          recompile();
          paintInputs();   /* 不重画输入行的话，报错文案永远不出现 */
          draw();
        }, 350);
      });
    });
    paintParams();
  }

  /* ---------- 交互 ---------- */
  function bindCanvas(){
    var cvs = document.getElementById('plot-cv');
    if(!cvs || cvs._bound) return;
    cvs._bound = true;
    var last = null, pinch = null;

    cvs.addEventListener('pointerdown', function(e){
      if(e.pointerType === 'touch' && e.isPrimary === false) return;
      last = {x:e.clientX, y:e.clientY};
      cvs.setPointerCapture && cvs.setPointerCapture(e.pointerId);
    });
    cvs.addEventListener('pointermove', function(e){
      if(!last) return;
      var W = cvs.clientWidth, H = cvs.clientHeight;
      var dx = e.clientX - last.x, dy = e.clientY - last.y;
      var ySpan = view.span * H / Math.max(1, W);
      view.cx -= dx / W * view.span;
      view.cy += dy / H * ySpan;
      last = {x:e.clientX, y:e.clientY};
      draw();
    });
    ['pointerup','pointercancel','pointerleave'].forEach(function(ev){
      cvs.addEventListener(ev, function(){ last = null; });
    });
    cvs.addEventListener('wheel', function(e){
      e.preventDefault();
      var f = Math.exp((e.deltaY || 0) * 0.0012);
      view.span = Math.min(400, Math.max(0.05, view.span * f));
      draw();
    }, {passive:false});

    cvs.addEventListener('touchstart', function(e){
      if(e.touches.length === 2){
        last = null;
        var a = e.touches[0], b = e.touches[1];
        pinch = {d: Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY), span: view.span};
      }
    }, {passive:true});
    cvs.addEventListener('touchmove', function(e){
      if(e.touches.length === 2 && pinch){
        var a = e.touches[0], b = e.touches[1];
        var d = Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY);
        if(d > 10){
          view.span = Math.min(400, Math.max(0.05, pinch.span * (pinch.d / d)));
          draw();
        }
      }
    }, {passive:true});
    cvs.addEventListener('touchend', function(e){
      if(e.touches.length < 2) pinch = null;
    });
    /* resize 只在模块里绑一次：原来每次进 #/plot 都往 window 加一个监听，
       来回切页会越积越多，拖窗口时 draw 被调好几遍 */
    if(!bindCanvas._resizeBound){
      bindCanvas._resizeBound = true;
      window.addEventListener('resize', function(){
        if(document.getElementById('plot-cv')) draw();
      });
    }
  }

  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-act]');
    if(!t) return;
    var act = t.dataset.act;

    if(act === 'plotadd'){
      if(FNS.length >= 6){ if(window.ZSB) ZSB.toast('最多 6 条曲线，先删一条'); return; }
      FNS.push({ex:'', color: COLORS[FNS.length % COLORS.length], on:true});
      compiled = []; paintInputs(); requestAnimationFrame(draw); return;
    }
    if(act === 'plotdel'){
      var i = Number(t.dataset.i);
      if(FNS.length <= 1){ FNS[0].ex = ''; FNS[0].on = false; }
      else FNS.splice(i, 1);
      recompile(); paintInputs(); draw(); return;
    }
    if(act === 'plotcolor'){
      var k = Number(t.dataset.i);
      var ci = COLORS.indexOf(FNS[k].color);
      FNS[k].color = COLORS[(ci + 1) % COLORS.length];
      recompile(); paintInputs(); draw(); return;
    }
    if(act === 'plotpreset'){
      var ex = t.dataset.ex;
      // 追加而不是覆盖：已有空行就填进去，否则新增一条（最多 6 条）
      var slot = -1;
      for(var n = 0; n < FNS.length; n++){ if(!FNS[n].ex){ slot = n; break; } }
      if(slot >= 0){ FNS[slot].ex = ex; FNS[slot].on = true; }
      else if(FNS.length < 6){ FNS.push({ex:ex, color:COLORS[FNS.length % COLORS.length], on:true}); }
      else FNS[0] = {ex:ex, color:FNS[0].color, on:true};
      view = {cx:0, cy:0, span: (ex.indexOf('ln') >= 0 || ex.indexOf('1/x') >= 0) ? 6 : 8};
      recompile(); paintInputs(); draw(); return;
    }
    if(act === 'plotdraw' || act === 'plotreset'){
      var ta = document.getElementById('plot-pts');
      if(ta) PTS = ta.value;
      if(act === 'plotreset') view = {cx:0, cy:0, span:8};
      recompile(); draw(); return;
    }
  });

  window.viewPlot = viewPlot;
  window.viewPlotRedraw = draw;
  if(window.ZSB && window.ZSB.ROUTES){ window.ZSB.ROUTES.plot = viewPlot; if(/^#\/?plot(\/|$)/.test(location.hash)) window.ZSB.render(); }

  // 视图切换后绑定画布（路由渲染是替换 innerHTML，画布每次都是新的）
  var mo = new MutationObserver(function(){
    if(document.getElementById('plot-cv')){ bindCanvas(); draw(); }
  });
  document.addEventListener('DOMContentLoaded', function(){
    var v = document.getElementById('view');
    if(v) mo.observe(v, {childList:true});
  });
})();


