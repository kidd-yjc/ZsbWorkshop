/* ===== AI 助手：用户自带 Key，直连大模型 API =====
   默认走 OpenAI 兼容协议（/chat/completions），所以 DeepSeek、通义、智谱、
   月之暗面、本地 Ollama 都能直接用，换 baseURL 和模型名即可。
   Key 只存在本机 localStorage，不上传任何服务器；但它是明文，公用电脑别存。

   v2.3 重构：面板分成三个独立视图
     chat  —— 答疑
     set   —— 接口设置（向导式：选服务商 → 填密钥 → 验证）
     drill —— AI 出卷（结构化题库，能直接在页面上做题、判分、记错题）
*/
(function(){
  'use strict';

  var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };

  var KEY = 'zsb-ai';
  var DEF = {base:'https://api.deepseek.com/v1', model:'deepseek-chat', key:''};
  /* 控制台可以在 js/ai-default.js 里写一份默认地址/模型，用户没填过时用它。 */
  try{
    var D0 = window.ZSB_AI_DEFAULT;
    if(D0 && D0.base && D0.model){ DEF.base = String(D0.base); DEF.model = String(D0.model); }
  }catch(e){}

  var PRESETS = [
    {n:'DeepSeek', tag:'DS', base:'https://api.deepseek.com/v1', model:'deepseek-chat', hint:'便宜、中文稳，推荐先试这个'},
    {n:'通义千问', tag:'QW', base:'https://dashscope.aliyuncs.com/compatible-mode/v1', model:'qwen-plus', hint:'阿里云百炼，有免费额度'},
    {n:'智谱 GLM', tag:'GL', base:'https://open.bigmodel.cn/api/paas/v4', model:'glm-4-flash', hint:'glm-4-flash 免费'},
    {n:'月之暗面', tag:'KM', base:'https://api.moonshot.cn/v1', model:'moonshot-v1-8k', hint:'长文本理解好'},
    {n:'OpenAI', tag:'OA', base:'https://api.openai.com/v1', model:'gpt-4o-mini', hint:'需要能连外网'},
    {n:'本地 Ollama', tag:'OL', base:'http://localhost:11434/v1', model:'qwen2.5:7b', hint:'完全离线，需先跑 ollama'}
  ];

  function loadCfg(){
    try{
      var o = JSON.parse(localStorage.getItem(KEY) || '{}');
      return {base:o.base || DEF.base, model:o.model || DEF.model, key:o.key || ''};
    }catch(e){ return {base:DEF.base, model:DEF.model, key:''}; }
  }
  function saveCfg(c){ try{ localStorage.setItem(KEY, JSON.stringify(c)); }catch(e){} }

  var cfg = loadCfg();
  var history = [];          // 多轮上下文
  var busy = false;
  var pendingCtx = null;
  var view = 'chat';         // chat | set | drill | essay
  var setShown = false;      // API Key 是否明文显示
  /* 苏格拉底模式：不直接给答案，先用问题把思路问出来。
     直接看答案会产生「看懂了」的错觉，考场上还是不会。这个开关就是想多少遍自己做一遍。 */
  var SOC_KEY = 'zsb-ai-socratic';
  var socratic = false;
  try{ socratic = localStorage.getItem(SOC_KEY) === '1'; }catch(e){}

  var SOC_SYS = '现在是「带着走」模式：学生要自己做出来，你只负责提问和指路。' +
    '规则：1) 一次只问一个问题，不要一口气抛三个；2) 不要直接给最终答案，除非学生明确说「我实在做不出来，给我答案」；' +
    '3) 学生答对了就确认一句再问下一步，答错了就指出哪一步出的问题，然后给一个更小的提示问题；' +
    '4) 如果学生只是聊天或问概念定义，正常回答，不用硬套提问；5) 全程中文，短句，不超过 120 字。';

  var maskEl, panelEl, bodyEl, inputEl, chatEl, setEl, drillEl, essayEl;
  var drillState = null;     // {title, qs:[], picked:{}, done:false, sub:'', busy:false}
  var essayState = null;     // {topic, text, busy, err, res:{score,parts,fixes,model}}：作文批改

  var SYS = '你是四川专升本（计算机基础、高等数学、大学英语三科）的辅导老师，面向一名 21 岁的备考学生。' +
    '回答要求：1) 先给结论，再给理由；2) 数学公式用 KaTeX 行内写法 $...$ 或独立写法 $$...$$；' +
    '3) 讲题时把关键步骤写清楚，指出容易错的地方；4) 不确定的内容直说不确定，不要编造考纲或真题；' +
    '5) 中文回答，控制在 300 字以内，除非学生要求展开。';

  var drillSys = '你是四川专升本命题老师，只输出 JSON，不输出任何解释文字、不输出 Markdown 代码围栏。' +
    '所有数学公式用 KaTeX：行内 $...$、独立 $$...$$。';

  /* 作文批改：先给分，再逐句改，最后给一篇可背的范文。
     评分口径按四川专升本英语写作（15 分）常见做法：内容 5、语言 7、结构 3。 */
  var essaySys = '你是四川省统招专升本英语写作阅卷老师，按 15 分制评分：内容切题 5 分、语言准确与丰富 7 分、篇章结构 3 分。' +
    '只输出 JSON，不输出解释文字、不输出 Markdown 代码围栏。评语用中文，改写的句子保留英文。';

  /* 控制台可以写一份「人设」到 js/ai-default.js，这里把它接在上面的默认提示词前面。 */
  try{
    var PER = window.ZSB_AI_DEFAULT && window.ZSB_AI_DEFAULT.persona;
    if(PER){ SYS = String(PER).slice(0, 1200) + '\n' + SYS; }
  }catch(e){}

  /* ---------- 面板骨架 ---------- */
  function build(){
    maskEl = document.createElement('div');
    maskEl.className = 'ai-mask';
    panelEl = document.createElement('div');
    panelEl.className = 'ai-panel';
    panelEl.innerHTML =
      '<div class="ai-head">' +
        '<button class="ai-icon ai-back" data-act="aiback" title="返回" hidden>‹</button>' +
        '<span class="ai-title" id="ai-title">AI 助教</span>' +
        '<span class="ai-model" id="ai-model"></span>' +
        '<button class="ai-icon ai-gear" data-act="aiset" title="接口设置">⚙</button>' +
        '<button class="ai-icon" data-act="aiclose" title="关闭">×</button>' +
      '</div>' +
      '<div class="ai-chat" id="ai-chat">' +
        '<div class="ai-body" id="ai-body"></div>' +
        '<div class="ai-quick" id="ai-quick">' +
          '<button class="ai-qbtn" data-act="aiquick" data-q="帮我把这道题的思路讲一遍">讲题</button>' +
          '<button class="ai-qbtn" data-act="asoc" id="ai-soc" title="不直接给答案，一步步问出来">带着走</button>' +
          '<button class="ai-qbtn" data-act="aidrill" data-sub="math">出高数题</button>' +
          '<button class="ai-qbtn" data-act="aidrill" data-sub="en">出英语题</button>' +
          '<button class="ai-qbtn" data-act="aidrill" data-sub="cs">出计算机题</button>' +
        '</div>' +
        '<div class="ai-foot">' +
          '<textarea id="ai-input" rows="1" placeholder="问点什么，比如：这题的极限为什么等于 3？"></textarea>' +
          '<button class="btn primary sm" data-act="aisend">发送</button>' +
        '</div>' +
        '<div class="ai-note">回答由你自己配置的大模型生成，可能有误，考前以教材和考纲为准。</div>' +
      '</div>' +
      '<div class="ai-sub" id="ai-set" hidden></div>' +
      '<div class="ai-sub" id="ai-drill" hidden></div>' +
      '<div class="ai-sub" id="ai-essay" hidden></div>';
    document.body.appendChild(maskEl);
    document.body.appendChild(panelEl);
    bodyEl  = panelEl.querySelector('#ai-body');
    inputEl = panelEl.querySelector('#ai-input');
    chatEl  = panelEl.querySelector('#ai-chat');
    setEl   = panelEl.querySelector('#ai-set');
    drillEl = panelEl.querySelector('#ai-drill');
    essayEl = panelEl.querySelector('#ai-essay');

    maskEl.addEventListener('click', close);
    inputEl.addEventListener('keydown', function(e){
      if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); send(); }
    });
    panelEl.addEventListener('click', onClick);
    paintModelTag();
    paintBody();
    paintQuick();
  }

  function paintQuick(){
    var q = panelEl && panelEl.querySelector('#ai-quick');
    if(!q) return;
    var on = !!cfg.key;
    Array.prototype.forEach.call(q.querySelectorAll('.ai-qbtn'), function(b){
      b.classList.toggle('off', !on && b.dataset.act === 'aidrill');
    });
    var soc = q.querySelector('#ai-soc');
    if(soc) soc.classList.toggle('on', socratic);
  }

  function paintModelTag(){
    var el = panelEl && panelEl.querySelector('#ai-model');
    if(!el) return;
    el.textContent = cfg.key ? cfg.model : '未配置接口';
    el.classList.toggle('off', !cfg.key);
  }

  function paintBody(){
    if(!bodyEl) return;
    if(!bodyEl.dataset.init){
      bodyEl.dataset.init = '1';
      bodyEl.innerHTML =
        '<div class="ai-empty">' +
          '<div class="ai-empty-ico">✳</div>' +
          '<h3>做题卡住的时候，问我</h3>' +
          '<p>公式看不懂、单词辨析分不清、这道题为什么选 C，都可以直接问。</p>' +
          '<div class="ai-empty-tip">' +
            '<b>还没接上大模型</b>' +
            '<span>点右上角 ⚙ 填一个 API Key，DeepSeek、通义、智谱都能用，Key 只存在这台设备上。</span>' +
            '<button class="btn primary sm" data-act="aiset">去设置接口</button>' +
          '</div>' +
        '</div>';
    }
  }

  /* ---------- 打开 / 关闭 / 切换视图 ---------- */
  function setView(v){
    view = v;
    if(!panelEl) return;
    chatEl.hidden  = v !== 'chat';
    setEl.hidden   = v !== 'set';
    drillEl.hidden = v !== 'drill';
    essayEl.hidden = v !== 'essay';
    panelEl.classList.toggle('wide', v !== 'chat');
    var back = panelEl.querySelector('.ai-back');
    var title = panelEl.querySelector('#ai-title');
    var gear = panelEl.querySelector('.ai-gear');
    if(back)  back.hidden  = v === 'chat';
    if(gear)  gear.hidden  = v !== 'chat';
    if(title) title.textContent = v === 'set' ? 'AI 接口设置' : v === 'drill' ? 'AI 出卷' : v === 'essay' ? '作文批改' : 'AI 助教';
    if(v === 'chat') setTimeout(function(){ if(inputEl) inputEl.focus(); }, 120);
  }

  function open(showSettings){
    if(!panelEl) build();
    maskEl.classList.add('on'); panelEl.classList.add('on');
    setView(showSettings ? 'set' : 'chat');
    if(showSettings) paintSet();
    setTimeout(function(){ if(view === 'chat' && inputEl) inputEl.focus(); }, 200);
  }
  function close(){
    if(!panelEl) return;
    maskEl.classList.remove('on'); panelEl.classList.remove('on');
  }

  function titleOfSub(sub){
    return sub === 'math' ? '高等数学' : sub === 'en' ? '大学英语' : '计算机基础';
  }

  /* ================================================================
     一、接口设置
     ================================================================ */
  function matchedPreset(){
    for(var i = 0; i < PRESETS.length; i++){
      if(PRESETS[i].base === cfg.base) return i;
    }
    return -1;
  }

  /* ============ 拉模型列表（v3.0） ============
     以前的流程是「选服务商 → 填 Key → 猜模型名」，猜错了就只得到一句
     「返回里没有内容，检查模型名是否正确」。现在的流程改成：
     填好 Base URL 和 Key 后点「验证并取模型」，先拿 /models 确认这组
     地址和密钥是通的，再把服务商真正提供的模型名列出来让用户点选。
     通了、也选了，才允许保存。 */
  var MODELS = {list:[], loading:false, err:'', ok:false, note:''};

  function guessBase(){
    var b = setEl && setEl.querySelector('#ai-base');
    return ((b && b.value.trim()) || cfg.base || DEF.base).replace(/\/+$/, '');
  }
  function guessKey(){
    var k = setEl && setEl.querySelector('#ai-key');
    return ((k && k.value.trim()) || cfg.key || '');
  }

  function fetchModels(){
    var base = guessBase(), key = guessKey();
    var msg = setEl && setEl.querySelector('#ai-test-msg');
    if(!key){
      MODELS = {list:[], loading:false, err:'先填 API Key', ok:false, note:''};
      paintSet(); return;
    }
    MODELS = {list:[], loading:true, err:'', ok:false, note:''};
    paintSet();
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 20000) : null;
    fetch(base + '/models', {
      method:'GET',
      headers:{'Authorization':'Bearer ' + key},
      signal: ctrl ? ctrl.signal : undefined
    }).then(function(r){
      return r.text().then(function(txt){
        if(timer) clearTimeout(timer);
        if(!r.ok){
          var m = txt;
          try{ var j = JSON.parse(txt); m = (j.error && (j.error.message || j.error.code)) || txt; }catch(e){}
          throw new Error('HTTP ' + r.status + '：' + String(m).slice(0, 180));
        }
        var data; try{ data = JSON.parse(txt); }catch(e){ throw new Error('返回的不是 JSON'); }
        var arr = (data && (data.data || data.models)) || [];
        var ids = [];
        arr.forEach(function(o){
          var id = typeof o === 'string' ? o : (o.id || o.name || o.model);
          if(id && ids.indexOf(id) < 0) ids.push(String(id));
        });
        /* 有些服务商不实现 /models，但密钥其实是好的。这种情况
           给出「地址和密钥能通，但列不出模型」，让用户手填。 */
        if(!ids.length){
          MODELS = {list:[], loading:false, err:'', ok:true,
            note:'地址和密钥能通，但这个服务商没有开放模型列表，下面的「模型名」自己填一个。'};
          paintSet(); return;
        }
        ids.sort();
        MODELS = {list:ids, loading:false, err:'', ok:true, note:'共 ' + ids.length + ' 个模型，点一个就用它。'};
        paintSet();
      });
    }).catch(function(err){
      if(timer) clearTimeout(timer);
      var m = (err && err.name === 'AbortError') ? '请求 20 秒没响应，检查网络或地址。' :
        (/Failed to fetch|NetworkError|Load failed/i.test(String(err && err.message)) ?
          '连不上这个地址。多半是 CORS：浏览器直连第三方接口常被拦。也可能 Base URL 写错了（注意结尾的 /v1）。' :
          String((err && err.message) || err));
      MODELS = {list:[], loading:false, err:m, ok:false, note:''};
      paintSet();
    });
  }

  function paintSet(){
    if(!setEl) return;
    var cur = matchedPreset();
    var state = cfg.key ? '已填 Key' : '未填 Key';
    setEl.innerHTML =
      '<div class="set-body">' +
        '<div class="set-hero">' +
          '<div class="set-hero-t">接上你自己的大模型</div>' +
          '<div class="set-hero-s">本站不代理、不中转、不收一分钱。请求从这台设备直接发给你选的服务商，Key 只写进本机 localStorage。</div>' +
        '</div>' +

        '<div class="set-step">' +
          '<div class="set-step-n">1</div>' +
          '<div class="set-step-b">' +
            '<div class="set-step-h">选服务商</div>' +
            '<div class="prov-grid">' +
              PRESETS.map(function(p, i){
                return '<button class="prov' + (i === cur ? ' on' : '') + '" data-act="aipreset" data-i="' + i + '">' +
                  '<span class="prov-tag">' + esc(p.tag) + '</span>' +
                  '<span class="prov-n">' + esc(p.n) + '</span>' +
                  '<span class="prov-h">' + esc(p.hint) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="set-step">' +
          '<div class="set-step-n">2</div>' +
          '<div class="set-step-b">' +
            '<div class="set-step-h">填地址和密钥</div>' +
            '<label class="set-field">' +
              '<span class="set-lb">接口地址 Base URL<i>选完服务商会自动填好，一般不用改</i></span>' +
              '<input id="ai-base" autocomplete="off" spellcheck="false" value="' + esc(cfg.base) + '">' +
            '</label>' +
            '<label class="set-field">' +
              '<span class="set-lb">API Key<i>从服务商后台复制，通常以 sk- 开头</i></span>' +
              '<span class="set-key-wrap">' +
                '<input id="ai-key" type="password" autocomplete="off" spellcheck="false" value="' + esc(cfg.key) + '" placeholder="sk-...">' +
                '<button class="set-eye" data-act="aishow" type="button">' + (setShown ? '隐藏' : '显示') + '</button>' +
              '</span>' +
            '</label>' +
          '</div>' +
        '</div>' +

        '<div class="set-step">' +
          '<div class="set-step-n">3</div>' +
          '<div class="set-step-b">' +
            '<div class="set-step-h">验证，然后挑一个模型</div>' +
            '<div class="set-verify">' +
              '<button class="btn" data-act="aitest" id="ai-test-btn"' + (MODELS.loading ? ' disabled' : '') + '>' +
                (MODELS.loading ? '验证中…' : (MODELS.ok ? '再取一次' : '验证并取模型')) +
              '</button>' +
              '<span class="set-msg' + (MODELS.err ? ' bad' : (MODELS.ok ? ' ok' : '')) + '" id="ai-test-msg">' +
                esc(MODELS.err || MODELS.note || '') +
              '</span>' +
            '</div>' +
            (MODELS.list.length ?
              '<div class="mdl-list" id="ai-models">' +
                MODELS.list.map(function(id){
                  return '<button class="mdl' + (id === cfg.model ? ' on' : '') + '" data-act="aimodel" data-id="' + esc(id) + '">' +
                    '<span>' + esc(id) + '</span>' + (id === cfg.model ? '<i>当前使用</i>' : '') +
                  '</button>';
                }).join('') +
              '</div>' :
              '<label class="set-field" style="margin-top:12px">' +
                '<span class="set-lb">模型名<i>验证通过后这里会自动列出可选模型；也可以自己填</i></span>' +
                '<input id="ai-model-in" autocomplete="off" spellcheck="false" value="' + esc(cfg.model) + '">' +
              '</label>') +
          '</div>' +
        '</div>' +

        '<details class="set-faq">' +
          '<summary>连不上怎么办？</summary>' +
          '<p>浏览器直连第三方接口会被 CORS 拦。三种解法：① 换一个允许浏览器调用的服务商；② 用支持跨域的中转地址填进 Base URL；③ 在自己电脑上跑 Ollama（<code>http://localhost:11434/v1</code>），完全离线。</p>' +
          '<p>报 401 是 Key 错了，404 多半是 Base URL 少写或多写了 <code>/v1</code>，超时 60 秒是网络问题。</p>' +
        '</details>' +
      '</div>' +
      '<div class="set-foot">' +
        '<span class="set-state"><i class="dot' + (cfg.key ? ' ok' : '') + '"></i>' + state + '</span>' +
        '<button class="btn ghost sm" data-act="aiclear">清空对话记录</button>' +
        '<button class="btn primary" data-act="aisave">保存并使用</button>' +
      '</div>';
    if(setShown){
      var k = setEl.querySelector('#ai-key'); if(k) k.type = 'text';
    }
  }

  function collect(){
    if(!setEl) return;
    var b = setEl.querySelector('#ai-base'), m = setEl.querySelector('#ai-model-in'), k = setEl.querySelector('#ai-key');
    cfg = {
      base:((b && b.value.trim()) || DEF.base).replace(/\/+$/, ''),
      model:((m && m.value.trim()) || cfg.model || DEF.model),
      key:(k && k.value.trim()) || ''
    };
    saveCfg(cfg); paintModelTag(); paintQuick();
  }

  /* ================================================================
     二、答疑
     ================================================================ */
  function push(role, text){
    history.push({role:role, content:text});
    if(history.length > 12) history.splice(0, history.length - 12);
  }

  function bubble(role, text, cls){
    var d = document.createElement('div');
    d.className = 'ai-msg ' + role + (cls ? ' ' + cls : '');
    d.innerHTML = '<div class="ai-b">' + esc(text).replace(/\n/g, '<br>') + '</div>';
    bodyEl.appendChild(d);
    bodyEl.scrollTop = bodyEl.scrollHeight;
    return d;
  }

  function mathify(el){
    if(!window.renderMathInElement) return;
    try{
      renderMathInElement(el, {delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}], throwOnError:false});
    }catch(e){}
  }

  /* 一次普通调用：返回 Promise<string> */
  function callAI(messages, opts){
    opts = opts || {};
    var url = cfg.base.replace(/\/+$/, '') + '/chat/completions';
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var t = ctrl ? setTimeout(function(){ ctrl.abort(); }, opts.timeout || 90000) : null;
    var body = {model:cfg.model, temperature:(opts.temperature == null ? 0.3 : opts.temperature), messages:messages};
    if(opts.json) body.response_format = {type:'json_object'};
    return fetch(url, {
      method:'POST',
      headers:{'Content-Type':'application/json', 'Authorization':'Bearer ' + cfg.key},
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function(r){
      return r.text().then(function(txt){
        if(t) clearTimeout(t);
        if(!r.ok){
          var m = txt;
          try{ var j = JSON.parse(txt); m = (j.error && (j.error.message || j.error.code)) || txt; }catch(e){}
          throw new Error('HTTP ' + r.status + '：' + String(m).slice(0, 200));
        }
        var data; try{ data = JSON.parse(txt); }catch(e){ throw new Error('返回的不是 JSON，可能是被网关拦截了'); }
        var out = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if(!out) throw new Error('返回里没有内容，检查模型名是否正确');
        return out.trim();
      });
    }).catch(function(err){
      if(t) clearTimeout(t);
      var msg = (err && err.name === 'AbortError') ? '请求超时，换个模型或稍后再试。' :
        (/Failed to fetch|NetworkError|Load failed/i.test(String(err && err.message)) ?
          '连不上接口。多半是被 CORS 拦了，或者 Base URL 写错了。可以换一个支持跨域的中转地址，或按「设置」底部的说明排查。' :
          String((err && err.message) || err));
      throw new Error(msg);
    });
  }

  function send(preset){
    if(busy) return;
    if(!cfg.key){ open(true); return; }
    var q = (typeof preset === 'string' ? preset : (inputEl.value || '')).trim();
    if(!q) return;
    if(typeof preset !== 'string') inputEl.value = '';
    var empty = bodyEl.querySelector('.ai-empty'); if(empty) empty.remove();

    if(pendingCtx && typeof preset !== 'string'){
      q = '【我的资料片段】\n' + pendingCtx + '\n\n【问题】\n' + q;
      pendingCtx = null;
    }

    bubble('me', q);
    var wait = bubble('ai', '思考中…', 'wait');
    busy = true;

    var sys = (socratic ? SOC_SYS + '\n' + SYS : SYS);
    callAI([{role:'system', content:sys}].concat(history, [{role:'user', content:q}]), {})
      .then(function(txt){
        busy = false;
        wait.remove();
        bubble('ai', txt);
        push('user', q); push('assistant', txt);
        mathify(bodyEl);
      }).catch(function(err){
        busy = false;
        wait.remove();
        bubble('ai', err.message, 'err');
      });
  }

  function askAbout(text){
    open(false);
    setView('chat');
    pendingCtx = text.slice(0, 1200);
    var empty = bodyEl.querySelector('.ai-empty'); if(empty) empty.remove();
    bubble('ai', '把这段内容发给我，我讲一遍重点。你想问哪一点？', 'tip');
    if(inputEl) inputEl.focus();
  }

  /* ================================================================
     三、AI 出卷
     ================================================================ */
  var CHAPTERS = {
    cs:  function(){ return (window.CS_DATA || []).map(function(x){ return x.title; }); },
    math:function(){ var m = window.MATH_DATA || {}; return ((m.chapters || []).map(function(c){ return c.name || c.title; })).filter(Boolean); },
    en:  function(){ var e = window.EN_DATA || {}; return ((e.grammar || []).map(function(c){ return c.title || c.name; })).filter(Boolean).slice(0, 40); }
  };

  function openDrill(opts){
    if(!panelEl) build();
    maskEl.classList.add('on'); panelEl.classList.add('on');
    setView('drill');
    opts = opts || {};
    if(!drillState){
      drillState = {
        sub: opts.sub || 'cs',
        ch: '',
        n: 10,
        level: 'std',
        title: '',
        qs: [],
        picked: {},
        done: false,
        loading: false,
        err: ''
      };
    }else if(opts.sub && !drillState.qs.length){
      drillState.sub = opts.sub;
    }
    paintDrill();
    if(opts.topic){
      drillState.topic = opts.topic;
      startGen(true);
    }
  }

  function paintDrill(){
    if(!drillEl || !drillState) return;
    var d = drillState;
    if(d.loading){
      drillEl.innerHTML =
        '<div class="drill-load">' +
          '<div class="dspin"></div>' +
          '<b>正在按你的要求出卷…</b>' +
          '<span>十道题大约要 20–60 秒，慢一点也没关系。</span>' +
        '</div>';
      return;
    }
    if(d.qs.length){ paintPaper(); return; }

    var chs = CHAPTERS[d.sub] ? CHAPTERS[d.sub]() : [];
    drillEl.innerHTML =
      '<div class="drill-body">' +
        '<div class="set-hero">' +
          '<div class="set-hero-t">让 AI 出一套卷子</div>' +
          '<div class="set-hero-s">按考点生成、换数字换问法，不是把原题再问一遍。生成完可以直接在这里做，交卷自动判分，错题一键进错题本。</div>' +
        '</div>' +
        (d.err ? '<div class="drill-err">' + esc(d.err) + '</div>' : '') +
        '<div class="set-step">' +
          '<div class="set-step-n">1</div>' +
          '<div class="set-step-b">' +
            '<div class="set-step-h">哪一科</div>' +
            '<div class="drill-chips">' +
              ['cs','math','en'].map(function(s){
                return '<button class="chip' + (d.sub === s ? ' on' : '') + '" data-act="drsub" data-sub="' + s + '">' + titleOfSub(s) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="set-step">' +
          '<div class="set-step-n">2</div>' +
          '<div class="set-step-b">' +
            '<div class="set-step-h">考点（可不选，不选就是整科）</div>' +
            (chs.length
              ? '<select class="set-sel" id="dr-ch"><option value="">— 整科随机 —</option>' +
                  chs.map(function(c){ return '<option' + (d.topic === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
                '</select>'
              : '<div class="set-hint">这一科没有分章节，直接整科出题。</div>') +
          '</div>' +
        '</div>' +
        '<div class="set-step">' +
          '<div class="set-step-n">3</div>' +
          '<div class="set-step-b">' +
            '<div class="set-step-h">题量与难度</div>' +
            '<div class="drill-chips">' +
              [5,10,15].map(function(n){
                return '<button class="chip' + (d.n === n ? ' on' : '') + '" data-act="drn" data-n="' + n + '">' + n + ' 题</button>';
              }).join('') +
              '<span class="drill-sep"></span>' +
              [['basic','基础'],['std','贴近统考'],['hard','进阶']].map(function(p){
                return '<button class="chip' + (d.level === p[0] ? ' on' : '') + '" data-act="drlevel" data-l="' + p[0] + '">' + p[1] + '</button>';
              }).join('') +
            '</div>' +
            '<label class="set-field" style="margin-top:12px">' +
              '<span class="set-lb">附加要求（可选）<i>比如「多考指针和数组」「只出错题相关的」</i></span>' +
              '<input id="dr-extra" placeholder="留空即可" value="' + esc(d.extra || '') + '">' +
            '</label>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="set-foot">' +
        '<span class="set-state"><i class="dot' + (cfg.key ? ' ok' : '') + '"></i>' + (cfg.key ? cfg.model : '未配置接口') + '</span>' +
        '<button class="btn primary" data-act="drgen">开始出卷</button>' +
      '</div>';
  }

  function parseJSONLoose(txt){
    var s = String(txt).trim();
    s = s.replace(/^```(?:json)?/i, '').replace(/```$/,'').trim();
    var a = s.indexOf('{'), b = s.lastIndexOf('}');
    if(a < 0 || b <= a) throw new Error('模型没有按 JSON 返回');
    var body = s.slice(a, b + 1);
    try{ return JSON.parse(body); }
    catch(e){
      /* 有的模型会在字符串里留裸换行，先试一次宽松修复 */
      var fixed = body.replace(/[\u0000-\u001f]+/g, function(c){ return c === '\n' ? '\\n' : ' '; });
      try{ return JSON.parse(fixed); }catch(e2){ throw new Error('模型返回的 JSON 解析失败'); }
    }
  }

  function normPaper(raw, d){
    var arr = Array.isArray(raw) ? raw : (raw.qs || raw.questions || raw.items || []);
    if(!Array.isArray(arr) || !arr.length) throw new Error('模型没给出题目');
    var qs = [];
    arr.forEach(function(q){
      if(!q || typeof q !== 'object') return;
      var stem = String(q.q || q.stem || q.question || '').trim();
      var opts = q.opts || q.options || [];
      if(!stem) return;
      if(typeof opts === 'object' && !Array.isArray(opts)) opts = ['A','B','C','D'].map(function(k){ return opts[k]; }).filter(function(x){ return x != null; });
      opts = (Array.isArray(opts) ? opts : []).map(function(x){ return String(x == null ? '' : x).trim(); }).filter(Boolean);
      if(opts.length < 2) opts = ['正确','错误'];
      var ans = q.ans;
      if(typeof ans === 'string'){
        var L = ans.trim()[0].toUpperCase();
        ans = 'ABCD'.indexOf(L);
      }
      ans = Number(ans);
      if(!isFinite(ans) || ans < 0 || ans >= opts.length) ans = 0;
      qs.push({
        q: stem.slice(0, 800),
        opts: opts.slice(0, 6).map(function(x){ return x.slice(0, 300); }),
        ans: ans,
        why: String(q.why || q.explain || q.analysis || '').trim().slice(0, 1200)
      });
    });
    if(!qs.length) throw new Error('模型给出的题目格式不对');
    return {title: String(raw.title || (titleOfSub(d.sub) + (d.ch ? ' · ' + d.ch : '') + ' 专项练习')), qs: qs};
  }

  function startGen(fromTopic){
    var d = drillState;
    if(!cfg.key){ setView('set'); paintSet(); return; }
    var chSel = drillEl.querySelector('#dr-ch');
    if(chSel) d.ch = chSel.value || '';
    var ex = drillEl.querySelector('#dr-extra');
    if(ex) d.extra = ex.value.trim();
    if(!fromTopic && d.topic) d.ch = d.topic;

    var lvl = d.level === 'basic' ? '基础巩固，尽量考单一知识点' : d.level === 'hard' ? '进阶，接近统考压轴题' : '难度贴近四川统考真题';
    var scope = d.ch ? ('《' + d.ch + '》这个考点') : ('《' + titleOfSub(d.sub) + '》整科，覆盖面要散开');

    var p = '请为四川专升本考生出一套' + titleOfSub(d.sub) + '练习卷，' + scope + '，共 ' + d.n + ' 题，' + lvl + '。\n' +
      (d.extra ? '附加要求：' + d.extra + '。\n' : '') +
      '严格要求：\n' +
      '1) 每题都是单选，四个选项，只有一个正确；\n' +
      '2) 不要照抄真题原文，同一考点也要换数字或换问法；\n' +
      '3) 解析写清关键一步和这一问最容易错在哪；\n' +
      '4) 数学公式一律 KaTeX：行内 $...$，独立 $$...$$。\n' +
      '只输出一个 JSON 对象，结构如下（不要输出代码围栏、不要输出任何多余文字）：\n' +
      '{"title":"卷子标题","qs":[{"q":"题干","opts":["选项A内容","选项B内容","选项C内容","选项D内容"],"ans":0,"why":"解析"}]}\n' +
      '其中 ans 是正确选项的下标，0 表示第一个选项。';

    d.loading = true; d.err = ''; d.qs = []; d.picked = {}; d.done = false;
    paintDrill();
    callAI([{role:'system', content:drillSys}, {role:'user', content:p}], {temperature:0.6, timeout:120000})
      .then(function(txt){
        var paper = normPaper(parseJSONLoose(txt), d);
        d.loading = false;
        d.title = paper.title;
        d.qs = paper.qs;
        paintDrill();
      }).catch(function(err){
        d.loading = false;
        d.err = err.message;
        paintDrill();
      });
  }

  function paintPaper(){
    var d = drillState, qs = d.qs;
    var right = 0, answered = 0;
    qs.forEach(function(q, i){
      if(d.picked[i] != null){
        answered++;
        if(d.picked[i] === q.ans) right++;
      }
    });
    var pct = qs.length ? Math.round(right / qs.length * 100) : 0;

    drillEl.innerHTML =
      '<div class="drill-body">' +
        '<div class="paper-hd">' +
          '<div>' +
            '<div class="paper-t">' + esc(d.title) + '</div>' +
            '<div class="paper-s">' + qs.length + ' 道 · 单选' + (d.done ? ' · <b>' + right + '/' + qs.length + '（' + pct + ' 分）</b>' : ' · 已答 ' + answered + '/' + qs.length) + '</div>' +
          '</div>' +
          (d.done ? '<div class="paper-score ' + (pct >= 80 ? 'good' : pct >= 60 ? 'mid' : 'bad') + '">' + pct + '</div>' : '') +
        '</div>' +
        '<div class="paper-list">' +
          qs.map(function(q, i){
            var pick = d.picked[i];
            return '<div class="pq' + (d.done ? (pick === q.ans ? ' ok' : ' err') : '') + '">' +
              '<div class="pq-hd"><span class="pq-n">' + (i + 1) + '</span><span class="pq-stem">' + esc(q.q) + '</span></div>' +
              '<div class="pq-opts">' +
                q.opts.map(function(o, oi){
                  var cls = 'pq-opt';
                  if(d.done){
                    if(oi === q.ans) cls += ' right';
                    else if(oi === pick) cls += ' wrong';
                  }else if(oi === pick) cls += ' on';
                  return '<button class="' + cls + '" data-act="dropick" data-i="' + i + '" data-o="' + oi + '"' + (d.done ? ' disabled' : '') + '>' +
                    '<span class="pq-k">' + 'ABCDEF'[oi] + '</span><span class="pq-o">' + esc(o) + '</span></button>';
                }).join('') +
              '</div>' +
              (d.done ? '<div class="pq-why"><b>答案 ' + 'ABCDEF'[q.ans] + '</b>' + (q.why ? ' · ' + esc(q.why) : '') + '</div>' : '') +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="set-foot">' +
        (d.done
          ? '<button class="btn ghost sm" data-act="drgen">再出一套</button>' +
            '<button class="btn sm" data-act="drmist">错的记进错题本</button>' +
            '<button class="btn primary" data-act="drretry">重做这套</button>'
          : '<span class="set-state">答完再交卷，答错会自动进错题本</span>' +
            '<button class="btn primary" data-act="drsubmit">交卷判分</button>') +
      '</div>';
    mathify(drillEl);
  }

  function submitPaper(){
    var d = drillState;
    if(!d || !d.qs.length) return;
    var answered = Object.keys(d.picked).length;
    if(answered < d.qs.length){ toast('还有 ' + (d.qs.length - answered) + ' 题没答'); return; }
    d.done = true;
    paintDrill();
    var right = 0;
    d.qs.forEach(function(q, i){ if(d.picked[i] === q.ans) right++; });
    /* 这套卷子顺手存进本地题库：小测抽题时能抽到，下次不用再花钱重新出 */
    try{
      var Zb = window.ZSB;
      if(Zb && Zb.aiBankAdd){
        var nb = Zb.aiBankAdd(d.qs, d.sub, d.ch || d.title);
        if(nb) toast(nb + ' 道题已存进本地题库');
      }
    }catch(e){}
    /* 答错的自动记进错题本，省得再手工抄一遍 */
    try{
      var Z = window.ZSB;
      if(Z && Z.S && Array.isArray(Z.S.mistakes)){
        var ids = {};
        Z.S.mistakes.forEach(function(m){ ids[m.id] = 1; });
        var added = 0;
        d.qs.forEach(function(q, i){
          if(d.picked[i] === q.ans) return;
          var id = 'ai' + Date.now().toString(36) + i;
          if(ids[id]) return;
          Z.S.mistakes.push({
            id: id, sub: d.sub, ch: d.ch || d.title.slice(0, 40),
            q: q.q, ans: 'ABCDEF'[q.ans] + '. ' + q.opts[q.ans],
            why: q.why || '', times: 1,
            last: Z.todayStr ? Z.todayStr() : '',
            box: 0, next: '', created: Z.todayStr ? Z.todayStr() : ''
          });
          added++;
        });
        if(added){ Z.save(); if(Z.render) Z.render(true); toast(added + ' 道错题已记进错题本'); }
      }
    }catch(e){}
  }

  function mistakesToDrill(){
    var arr = (window.ZSB && window.ZSB.S && Array.isArray(window.ZSB.S.mistakes)) ? window.ZSB.S.mistakes.slice() : [];
    if(!arr.length){ open(true); return; }
    arr.sort(function(a, b){
      var ta = Number(a.times) || 0, tb = Number(b.times) || 0;
      if(ta !== tb) return tb - ta;
      return String(b.last || b.created || '').localeCompare(String(a.last || a.created || ''));
    });
    var picked = arr.slice(0, 15);
    var lines = picked.map(function(m, i){
      var sub = m.sub === 'math' ? '高数' : m.sub === 'en' ? '英语' : '计算机';
      return (i + 1) + '. 【' + sub + (m.ch ? ' · ' + m.ch : '') + '】' + String(m.q || '').replace(/\s+/g, ' ').slice(0, 160);
    }).join('\n');
    drillState = {sub:'cs', ch:'', n:10, level:'std', title:'错题专项巩固卷', qs:[], picked:{}, done:false, loading:false, err:'', extra:''};
    openDrill({});
    drillState.loading = true;
    paintDrill();
    var p = '下面是我最近做错的题（只列题干，不含答案）。请按这些错题暴露出的薄弱考点，为我出一套专项巩固卷。\n\n' +
      '【我的错题】\n' + lines + '\n\n' +
      '【出卷要求】共 10 道单选，必须命中上面某道错题的知识点，但必须换数字或换问法，不要原题重出。\n' +
      '只输出 JSON：{"title":"错题专项巩固卷","qs":[{"q":"题干","opts":["A","B","C","D"],"ans":0,"why":"解析"}]}';
    callAI([{role:'system', content:drillSys}, {role:'user', content:p}], {temperature:0.6, timeout:120000})
      .then(function(txt){
        var paper = normPaper(parseJSONLoose(txt), drillState);
        drillState.loading = false; drillState.title = paper.title; drillState.qs = paper.qs;
        paintDrill();
      }).catch(function(err){
        drillState.loading = false; drillState.err = err.message; paintDrill();
      });
  }

  /* ================================================================
     三、作文批改
     ================================================================ */
  var ESSAY_TOPICS = [
    {k:'letter', t:'书信 / 建议信', d:'给外教或朋友写信，介绍情况、提建议'},
    {k:'argue',  t:'议论文 / 观点类', d:'就一个现象或话题表明立场并论证'},
    {k:'chart',  t:'图表 / 现象说明', d:'描述数据变化，分析原因，给态度'}
  ];

  function openEssay(){
    if(!panelEl) build();
    maskEl.classList.add('on'); panelEl.classList.add('on');
    setView('essay');
    if(!essayState){
      essayState = {topic:'letter', text:'', busy:false, err:'', res:null};
    }
    paintEssay();
  }

  function paintEssay(){
    if(!essayEl || !essayState) return;
    var s = essayState;
    var words = (s.text.match(/[A-Za-z][A-Za-z'-]*/g) || []).length;

    if(s.busy){
      essayEl.innerHTML =
        '<div class="drill-load">' +
          '<div class="dspin"></div>' +
          '<b>正在逐句批改…</b>' +
          '<span>一篇 120 词的作文大约要 20–40 秒。</span>' +
        '</div>';
      return;
    }

    var head =
      '<div class="set-hero">' +
        '<div class="set-hero-t">让 AI 按专升本的标准改一遍</div>' +
        '<div class="set-hero-s">按 15 分制打分（内容 5 · 语言 7 · 结构 3），指出每一处硬伤怎么改，最后给一篇能背的范文。作文只在你点「开始批改」时发出去，不存任何服务器。</div>' +
      '</div>';

    if(!s.res){
      essayEl.innerHTML =
        '<div class="essay-body">' + head +
          (s.err ? '<div class="drill-err">' + esc(s.err) + '</div>' : '') +
          '<div class="set-step"><div class="set-step-n">1</div><div class="set-step-b">' +
            '<div class="set-step-h">这是什么题型</div>' +
            '<div class="drill-chips">' +
              ESSAY_TOPICS.map(function(x){
                return '<button class="chip' + (s.topic === x.k ? ' on' : '') + '" data-act="estopic" data-k="' + x.k + '" title="' + esc(x.d) + '">' + esc(x.t) + '</button>';
              }).join('') +
            '</div>' +
          '</div></div>' +
          '<div class="set-step"><div class="set-step-n">2</div><div class="set-step-b">' +
            '<div class="set-step-h">把你的作文贴进来</div>' +
            '<label class="set-field"><span class="set-lb">英文正文<i>只贴正文，不含题目说明；80–150 词即可</i></span>' +
              '<textarea id="essay-ta" class="note-ta" rows="9" spellcheck="false" placeholder="Dear Tom,\n\nI am writing to...">' + esc(s.text) + '</textarea></label>' +
            '<div class="essay-count">' + words + ' 词 · ' + (words >= 80 && words <= 150 ? '<b class="ok">词数合适</b>' : words < 80 ? '偏短，专升本一般 100 词左右' : '偏长，注意别超太多') + '</div>' +
          '</div></div>' +
        '</div>' +
        '<div class="set-foot">' +
          '<span class="set-state"><i class="dot' + (cfg.key ? ' ok' : '') + '"></i>' + (cfg.key ? cfg.model : '未配置接口') + '</span>' +
          '<button class="btn primary" data-act="esgrade">开始批改</button>' +
        '</div>';
      var ta = essayEl.querySelector('#essay-ta');
      if(ta){
        ta.addEventListener('input', function(){ essayState.text = ta.value; });
      }
      return;
    }

    /* ---- 有结果了 ---- */
    var r = s.res;
    var parts = r.parts || [];
    essayEl.innerHTML =
      '<div class="essay-body">' +
        '<div class="es-score-wrap">' +
          '<div class="es-score ' + (r.score >= 12 ? 'good' : r.score >= 9 ? 'mid' : 'bad') + '">' + r.score + '<small>/15</small></div>' +
          '<div class="es-parts">' +
            parts.map(function(p){
              return '<div class="es-part"><span>' + esc(p.n) + '</span>' +
                '<i class="bar-mini"><b style="width:' + Math.round((p.got / Math.max(1, p.max)) * 100) + '%"></b></i>' +
                '<em>' + p.got + '/' + p.max + '</em></div>';
            }).join('') +
          '</div>' +
        '</div>' +
        (r.overall ? '<p class="es-overall">' + esc(r.overall) + '</p>' : '') +
        (r.fixes && r.fixes.length ? '<div class="es-sec"><div class="es-sec-h">逐句改（' + r.fixes.length + ' 处）</div>' +
          r.fixes.map(function(f, i){
            return '<div class="es-fix">' +
              '<div class="es-fix-n">' + (i + 1) + '</div>' +
              '<div class="es-fix-b">' +
                (f.old ? '<div class="es-old">' + esc(f.old) + '</div>' : '') +
                (f.now ? '<div class="es-new">' + esc(f.now) + '</div>' : '') +
                (f.why ? '<div class="es-why">' + esc(f.why) + '</div>' : '') +
              '</div>' +
            '</div>';
          }).join('') + '</div>' : '') +
        (r.model ? '<div class="es-sec"><div class="es-sec-h">一篇能背的范文</div>' +
          '<p class="es-model">' + esc(r.model) + '</p>' +
          '<div class="es-acts"><button class="btn sm" data-act="escopy">复制范文</button></div></div>' : '') +
      '</div>' +
      '<div class="set-foot">' +
        '<button class="btn ghost sm" data-act="esagain">改一改再批一次</button>' +
        '<button class="btn primary" data-act="esgrade">重新批改</button>' +
      '</div>';
  }

  function normEssay(raw){
    var o = raw || {};
    var score = Number(o.score);
    if(!isFinite(score)) score = 0;
    score = Math.max(0, Math.min(15, Math.round(score)));
    var parts = Array.isArray(o.parts) ? o.parts : [];
    parts = parts.slice(0, 4).map(function(p){
      var max = Number(p && p.max);
      if(!isFinite(max)) max = 5;
      max = Math.max(1, Math.min(15, Math.round(max)));
      var got = Number(p && p.got);
      if(!isFinite(got)) got = 0;
      return {n:String((p && p.n) || '内容').slice(0, 12), got:Math.max(0, Math.min(max, Math.round(got))), max:max};
    });
    var fixes = Array.isArray(o.fixes) ? o.fixes : [];
    fixes = fixes.slice(0, 12).map(function(f){
      return {
        old:String((f && f.old) || '').slice(0, 300),
        now:String((f && f.now) || '').slice(0, 300),
        why:String((f && f.why) || '').slice(0, 200)
      };
    }).filter(function(f){ return f.old || f.now; });
    return {
      score:score, parts:parts,
      overall:String(o.overall || o.comment || '').slice(0, 400),
      fixes:fixes,
      model:String(o.model || o.sample || '').slice(0, 2000)
    };
  }

  function gradeEssay(){
    var s = essayState;
    if(!cfg.key){ setView('set'); paintSet(); return; }
    var text = String(s.text || '').trim();
    var words = (text.match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
    if(words < 30){ s.err = '先贴一篇像样的作文，太短了没法按内容给分。'; paintEssay(); return; }
    if(words > 400){ s.err = '太长了。专升本作文一般 100 词左右，超过 300 词的建议先自己删一遍。'; paintEssay(); return; }

    var topicTitle = (ESSAY_TOPICS.filter(function(x){ return x.k === s.topic; })[0] || ESSAY_TOPICS[0]).t;
    var p = '请批改下面这篇四川专升本英语作文。\n' +
      '【题型】' + topicTitle + '\n' +
      '【正文】\n' + text.slice(0, 4000) + '\n\n' +
      '【批改要求】\n' +
      '1) 按 15 分制给总分（整数），并按 content 5 分、language 7 分、structure 3 分三项拆开；\n' +
      '2) fixes 只列出真正有问题的句子，最多 8 条，old 抄原句、now 给改后的句子（英文）、why 用中文说清错在哪；\n' +
      '3) 总分在 12 分以上的话 fixes 可以少一些，但至少挑 2 处还能更好的；\n' +
      '4) model 给一篇同题型的范文（100–130 词），不要照抄学生原句；\n' +
      '5) 全部用中文点评，只有改写的句子是英文。\n' +
      '只输出 JSON：{"score":11,"parts":[{"n":"内容","got":4,"max":5},{"n":"语言","got":5,"max":7},{"n":"结构","got":2,"max":3}],"overall":"总评","fixes":[{"old":"原句","now":"改后","why":"为什么"}],"model":"范文"}';

    s.busy = true; s.err = ''; s.res = null;
    paintEssay();
    callAI([{role:'system', content:essaySys}, {role:'user', content:p}], {temperature:0.3, timeout:120000})
      .then(function(txt){
        s.busy = false;
        s.res = normEssay(parseJSONLoose(txt));
        paintEssay();
      }).catch(function(err){
        s.busy = false; s.err = err.message;
        paintEssay();
      });
  }

/* ---------- 事件 ---------- */
  function onClick(e){
    var t = e.target.closest('[data-act]');
    if(!t || !panelEl.contains(t)) return;
    var act = t.dataset.act;

    if(act === 'aiset'){ if(view === 'set'){ setView('chat'); } else { setView('set'); paintSet(); } return; }
    if(act === 'aiback'){ setView('chat'); return; }
    if(act === 'aiclose'){ close(); return; }
    if(act === 'aisave'){
      collect();
      if(!cfg.key){
        var m0 = setEl.querySelector('#ai-test-msg');
        if(m0){ m0.className = 'set-msg bad'; m0.textContent = '还没填 API Key，填完先点「验证并取模型」'; }
        return;
      }
      var m1 = setEl.querySelector('#ai-test-msg');
      if(m1){ m1.className = 'set-msg ok'; m1.textContent = '已保存，可以开始用了'; }
      setView('chat');
      toast('接口设置已保存到本机');
      return;
    }
    if(act === 'aishow'){
      setShown = !setShown;
      var kk = setEl.querySelector('#ai-key');
      if(kk) kk.type = setShown ? 'text' : 'password';
      t.textContent = setShown ? '隐藏' : '显示';
      return;
    }
    if(act === 'aipreset'){
      var p = PRESETS[Number(t.dataset.i)];
      if(!p) return;
      setEl.querySelector('#ai-base').value = p.base;
      /* 换服务商时旧模型名一定不适用，先填默认值，等验证后列出来再挑。
         模型列表已经铺开时这个手填框不在页面上，所以要判空。 */
      if(cfg.base !== p.base){
        var mIn = setEl.querySelector('#ai-model-in');
        if(mIn) mIn.value = p.model;
      }
      MODELS = {list:[], loading:false, err:'', ok:false, note:''};
      Array.prototype.forEach.call(setEl.querySelectorAll('.prov'), function(b){ b.classList.toggle('on', b === t); });
      var m0 = setEl.querySelector('#ai-test-msg');
      if(m0){ m0.className = 'set-msg'; m0.textContent = ''; }
      return;
    }
    if(act === 'aimodel'){
      var id = t.dataset.id;
      var mi = setEl.querySelector('#ai-model-in');
      if(mi) mi.value = id;
      cfg.model = id; saveCfg(cfg); paintModelTag();
      Array.prototype.forEach.call(setEl.querySelectorAll('.mdl'), function(b){ b.classList.toggle('on', b === t); });
      var m3 = setEl.querySelector('#ai-test-msg');
      if(m3){ m3.className = 'set-msg ok'; m3.textContent = '已选 ' + id + '，点右下角「保存并使用」'; }
      return;
    }
    if(act === 'aiclear'){
      history = []; bodyEl.innerHTML = ''; bodyEl.dataset.init = '';
      paintBody();
      if(view === 'set'){ var m2 = setEl.querySelector('#ai-test-msg'); if(m2){ m2.className = 'set-msg'; m2.textContent = '对话记录已清空'; } }
      else toast('对话记录已清空');
      return;
    }
    if(act === 'aisend'){ send(); return; }
    if(act === 'aiquick'){ send(t.dataset.q); return; }
    if(act === 'asoc'){
      socratic = !socratic;
      try{ localStorage.setItem(SOC_KEY, socratic ? '1' : '0'); }catch(e){}
      t.classList.toggle('on', socratic);
      toast(socratic ? '带着走：我只提问，不直接给答案' : '已切回直接讲解');
      return;
    }
    if(act === 'aidrill'){ openDrill({sub: t.dataset.sub}); return; }

    if(act === 'drsub'){
      drillState.sub = t.dataset.sub;
      drillState.ch = ''; drillState.topic = '';
      drillState.err = '';
      paintDrill(); return;
    }
    if(act === 'drn'){ drillState.n = Number(t.dataset.n); paintDrill(); return; }
    if(act === 'drlevel'){ drillState.level = t.dataset.l; paintDrill(); return; }
    if(act === 'drgen'){ startGen(false); return; }
    if(act === 'dropick'){
      if(drillState.done) return;
      drillState.picked[Number(t.dataset.i)] = Number(t.dataset.o);
      paintDrill(); return;
    }
    if(act === 'drsubmit'){ submitPaper(); return; }
    if(act === 'drretry'){
      drillState.done = false; drillState.picked = {};
      paintDrill(); return;
    }
    if(act === 'drmist'){
      var n = 0;
      try{
        var Z = window.ZSB;
        if(Z && Z.S && Array.isArray(Z.S.mistakes)){
          var ids = {}; Z.S.mistakes.forEach(function(m){ ids[m.id] = 1; });
          drillState.qs.forEach(function(q, i){
            if(drillState.picked[i] === q.ans) return;
            var id = 'ai' + Date.now().toString(36) + i;
            if(ids[id]) return;
            Z.S.mistakes.push({id:id, sub:drillState.sub, ch:drillState.ch || '', q:q.q,
              ans:'ABCDEF'[q.ans] + '. ' + q.opts[q.ans], why:q.why || '', times:1,
              last:Z.todayStr ? Z.todayStr() : '', box:0, next:'', created:Z.todayStr ? Z.todayStr() : ''});
            n++;
          });
          if(n){ Z.save(); if(Z.render) Z.render(true); }
        }
      }catch(e){}
      toast(n ? n + ' 道题已记进错题本' : '没有新的错题');
      return;
    }
    if(act === 'estopic'){
      essayState.topic = t.dataset.k;
      paintEssay(); return;
    }
    if(act === 'esgrade'){ gradeEssay(); return; }
    if(act === 'esagain'){
      essayState.res = null; essayState.err = '';
      paintEssay(); return;
    }
    if(act === 'escopy'){
      var txt = essayState.res && essayState.res.model;
      if(!txt) return;
      if(navigator.clipboard){
        navigator.clipboard.writeText(txt).then(function(){ toast('范文已复制'); }, function(){ toast('复制失败，手动选中吧'); });
      }else toast('这个浏览器不支持一键复制');
      return;
    }
    if(act === 'aitest'){
      collect();
      MODELS = {list:[], loading:true, err:'', ok:false, note:''};
      paintSet();
      fetchModels();
      return;
    }
  }

  /* ---------- 卡片上挂「问 AI」 ---------- */
  function injectChips(){
    var targets = document.querySelectorAll('.kp, .q-card, .fcard');
    Array.prototype.forEach.call(targets, function(el){
      if(el.querySelector('.ai-chip')) return;
      var btn = document.createElement('button');
      btn.className = 'ai-chip';
      btn.type = 'button';
      btn.textContent = '问 AI';
      btn.addEventListener('click', function(ev){
        ev.preventDefault(); ev.stopPropagation();
        askAbout((el.innerText || '').trim());
      });
      el.appendChild(btn);
    });
  }

  var mt = null;
  document.addEventListener('DOMContentLoaded', function(){
    var v = document.getElementById('view');
    if(!v) return;
    new MutationObserver(function(){
      clearTimeout(mt);
      mt = setTimeout(injectChips, 260);
    }).observe(v, {childList:true, subtree:true});
    setTimeout(injectChips, 400);
  });

  function toast(msg){
    if(window.ZSB && window.ZSB.toast) window.ZSB.toast(msg);
  }

  window.ZSB_AI_OPEN = open;
  window.ZSB_AI_ASK = askAbout;
  window.ZSB_AI_DRILL = function(topic){ drillState = null; openDrill({topic: topic}); };
  window.ZSB_AI_MISTAKES = mistakesToDrill;
  window.ZSB_AI_PAPER = function(sub){ drillState = null; openDrill({sub: sub || 'cs'}); };
  /* 作文批改：从英语页「作文模板」底部按钮进，或者写一篇自己的让 AI 改 */
  window.ZSB_AI_ESSAY = function(text){
    openEssay();
    if(typeof text === 'string' && text.trim()){
      essayState.text = text;
      paintEssay();
    }
  };
  /* 测试钩子：把一份「模型返回」直接喂进批改结果，不发请求 */
  window.ZSB_AI_ESSAY_FEED = function(raw){
    if(!essayState) openEssay();
    essayState.busy = false; essayState.err = '';
    essayState.res = normEssay(typeof raw === 'string' ? parseJSONLoose(raw) : raw);
    paintEssay();
    return essayState.res.score;
  };

  /* 对外接口：晚间点评 / 小屋对话要用同一套 Key、Base URL 和错误处理 */
  window.ZSB_AI = {
    call: callAI,
    open: open,
    openSettings: function(){ open(true); },
    ready: function(){ return !!(cfg.key && cfg.base && cfg.model); },
    model: function(){ return cfg.model || ''; },
    service: function(){ return cfg.service || ''; }
  };

  /* 调试 / 自测钩子：把一份「模型返回」直接喂进解析与判分链路，
     不发请求也不花钱。给 tests 用，页面上没有入口。 */
  window.ZSB_AI_FEED = function(raw){
    if(!drillState) openDrill({sub:'math'});
    var paper = normPaper(typeof raw === 'string' ? parseJSONLoose(raw) : raw, drillState);
    drillState.loading = false; drillState.err = '';
    drillState.title = paper.title; drillState.qs = paper.qs;
    drillState.picked = {}; drillState.done = false;
    paintDrill();
    return paper.qs.length;
  };
  window.ZSB_AI_FEED_RAW = function(text){
    if(!drillState) openDrill({sub:'math'});
    var paper = normPaper(parseJSONLoose(text), drillState);
    drillState.loading = false; drillState.err = '';
    drillState.title = paper.title; drillState.qs = paper.qs;
    drillState.picked = {}; drillState.done = false;
    paintDrill();
    return paper.qs.length;
  };
})();
