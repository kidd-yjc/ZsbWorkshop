(function(){
'use strict';

/* ============ 基础工具 ============ */
const $ = (s,r)=> (r||document).querySelector(s);
const $$ = (s,r)=> Array.prototype.slice.call((r||document).querySelectorAll(s));
const pad = n => String(n).padStart(2,'0');
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dstr = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const todayStr = () => dstr(new Date());
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));

function shuffle(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}

let toastTimer=null;
function toast(msg){
  const el=$('#toast'); if(!el) return;
  el.textContent=msg; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove('on'),1800);
}

/* ============ 数据访问 ============ */
const CS   = () => window.CS_DATA || [];
const MATH = () => window.MATH_DATA || {chapters:[],formulas:[]};
const EN   = () => window.EN_DATA || {words:[],grammar:[],patterns:[],templates:[]};
const QUIZ = () => (window.QUIZ_DATA || []).concat(window.QUIZ2_DATA || []).concat(aiBank());
/* v3.0.0：例句/小测/例题的扩充内容单独放 js/data-extra.js，没加载也不会崩 */
const ENX  = () => window.EN_EX || {words:{},grammar:{}};
const exWord = id => (ENX().words||{})[id] || null;
const exGram = id => (ENX().grammar||{})[id] || null;
const MATHX = () => window.MATH_EX || {};
const CSX   = () => window.CS_EX || {};

/* ---------- AI 出的题存进本地题库（v2.4） ----------
   AI 出卷原来是「做完就没了」，同一批错题下次还得重新花钱让它出。
   这里把做过的卷子留下来，进小测的抽题池：越用越多，也更贴自己的薄弱点。
   只存题干/选项/答案/解析，不存来源密钥。每题带 src:'ai'，界面上标出来。 */
const AIBANK_KEY='zsb-ai-bank';
let _aiBankCache=null;
function aiBank(){
  if(_aiBankCache) return _aiBankCache;
  let arr=[];
  try{
    const o=JSON.parse(localStorage.getItem(AIBANK_KEY)||'[]');
    if(Array.isArray(o)) arr=o;
  }catch(e){ arr=[]; }
  arr=arr.filter(q=>q && typeof q==='object' && q.q && Array.isArray(q.opts) && q.opts.length>=2
    && Number.isFinite(Number(q.ans)) && Number(q.ans)>=0 && Number(q.ans)<q.opts.length);
  _aiBankCache=arr;
  return arr;
}
function aiBankSave(list){
  const cut=list.slice(-600);   // 最多留 600 道，别把 localStorage 撑爆
  _aiBankCache=cut;
  try{ localStorage.setItem(AIBANK_KEY, JSON.stringify(cut)); }catch(e){}
}
function aiBankAdd(qs,sub,ch){
  if(!Array.isArray(qs) || !qs.length) return 0;
  const cur=aiBank().slice();
  const seen=new Set(cur.map(q=>String(q.q).replace(/\s+/g,' ').trim()));
  let n=0;
  qs.forEach(q=>{
    const stem=String(q.q||'').replace(/\s+/g,' ').trim();
    if(!stem || stem.length<4 || seen.has(stem)) return;
    seen.add(stem);
    cur.push({
      id:'ai'+Date.now().toString(36)+n,
      sub:['cs','math','en'].includes(sub)?sub:'cs',
      ch:String(ch||'AI 出的题').slice(0,40),
      q:stem.slice(0,600),
      opts:q.opts.slice(0,6).map(x=>String(x).slice(0,240)),
      ans:Number(q.ans)|0,
      exp:String(q.why||'').slice(0,800),
      src:'ai', created:todayStr()
    });
    n++;
  });
  if(n) aiBankSave(cur);
  return n;
}
function aiBankClear(){ aiBankSave([]); }
/* 备份导出/导入也带上 AI 题库 —— 它是用户花过钱的东西 */
function aiBankDump(){
  return aiBank().map(q=>({
    sub:q.sub, ch:q.ch, q:q.q, opts:q.opts.slice(0,6), ans:q.ans,
    exp:q.exp, src:'ai', created:q.created
  }));
}
function aiBankRestore(src){
  if(!Array.isArray(src)) return 0;
  const clean=[];
  src.slice(0,600).forEach(q=>{
    if(!q || typeof q!=='object') return;
    const stem=String(q.q||'').slice(0,600);
    const opts=(Array.isArray(q.opts)?q.opts:[]).slice(0,6).map(x=>String(x).slice(0,240));
    const ans=Number(q.ans);
    if(stem.length<4 || opts.length<2 || !Number.isFinite(ans) || ans<0 || ans>=opts.length) return;
    clean.push({
      id:'ai'+Date.now().toString(36)+clean.length,
      sub:['cs','math','en'].includes(q.sub)?q.sub:'cs',
      ch:String(q.ch||'AI 出的题').slice(0,40), q:stem, opts:opts, ans:ans|0,
      exp:String(q.exp||q.why||'').slice(0,800), src:'ai',
      created:isDateStr(q.created)?q.created:todayStr()
    });
  });
  /* 与已有题库合并去重，别把本机攒的题冲掉 */
  const cur=aiBank().slice();
  const seen=new Set(cur.map(q=>String(q.q).replace(/\s+/g,' ').trim()));
  clean.forEach(q=>{
    const k=String(q.q).replace(/\s+/g,' ').trim();
    if(seen.has(k)) return;
    seen.add(k); cur.push(q);
  });
  aiBankSave(cur);
  return clean.length;
}

const SUBMETA = {
  cs:  {name:'计算机基础', short:'计算机', color:'var(--cs)',   soft:'var(--cs-soft)'},
  math:{name:'高等数学',   short:'高数',   color:'var(--math)', soft:'var(--math-soft)'},
  en:  {name:'大学英语',   short:'英语',   color:'var(--en)',   soft:'var(--en-soft)'}
};

function itemsOf(sub){
  if(sub==='cs') return CS();
  if(sub==='math') return MATH().formulas;
  if(sub==='en') return EN().words;
  return [];
}

/* ============ 状态 ============ */
const KEY='zsb-workshop-v1';
const DEF={examDate:'2027-04-17',mastery:{cs:{},math:{},en:{}},stats:{cs:{},math:{},en:{}},mistakes:[],checkin:{},pomo:{day:'',count:0}};

function loadState(){
  try{
    const raw=localStorage.getItem(KEY);
    if(!raw) return JSON.parse(JSON.stringify(DEF));
    const o=JSON.parse(raw);
    return {
      examDate:o.examDate||DEF.examDate,
      mastery:{cs:(o.mastery&&o.mastery.cs)||{},math:(o.mastery&&o.mastery.math)||{},en:(o.mastery&&o.mastery.en)||{}},
      stats:{cs:(o.stats&&o.stats.cs)||{},math:(o.stats&&o.stats.math)||{},en:(o.stats&&o.stats.en)||{}},
      mistakes:Array.isArray(o.mistakes)?o.mistakes:[],
      checkin:o.checkin||{},
      pomo:o.pomo||{day:'',count:0}
    };
  }catch(e){ return JSON.parse(JSON.stringify(DEF)); }
}
let S = loadState();
function save(){
  try{ localStorage.setItem(KEY,JSON.stringify(S)); }
  catch(e){ toast('浏览器存储不可用，这次的改动没有保存'); }
}

/* ============ 进度 / 打卡 ============ */
function prog(sub){
  const arr=itemsOf(sub), m=S.mastery[sub]||{};
  let ok=0,fuzzy=0;
  arr.forEach(it=>{const v=m[it.id]||0; if(v===2)ok++; else if(v===1)fuzzy++;});
  const total=arr.length||1;
  return {total:arr.length,ok,fuzzy,pct:Math.round((ok+fuzzy)/total*100),okPct:Math.round(ok/total*100)};
}

/* ============ 掌握度统计（v2.4） ============
   mastery 只记「学过没学过」，分不出「学了但一直做错」。
   这里单独记一个 {n, r}：n = 做过几道，r = 对了几道，按「科目 + 章节」聚合。
   数据只在本地，和错题本一样不进云。 */
function chaptersOf(sub){
  try{
    if(sub==='cs'){
      const seen=[];
      CS().forEach(it=>{ if(it.ch && seen.indexOf(it.ch)<0) seen.push(it.ch); });
      return seen;
    }
    if(sub==='math') return MATH().chapters.map(c=>c.name).filter(Boolean);
    /* 英语没有「章节」概念，用语法点当统计单位：题库里的 ch + 套卷里的 ch。
       两边起的名字是同一套（时态语态/定语从句/…），能合并。 */
    const seen=[];
    QUIZ().forEach(q=>{ if(q.sub==='en' && q.ch && seen.indexOf(q.ch)<0) seen.push(q.ch); });
    (window.EXAM_DATA||[]).forEach(p=>{ if(p.sub!=='en') return;
      p.qs.forEach(q=>{ if(q.ch && seen.indexOf(q.ch)<0) seen.push(q.ch); }); });
    return seen;
  }catch(e){ return []; }
}
function recordStat(sub,ch,ok){
  if(!sub || !ch) return;
  const box=S.stats[sub]||(S.stats[sub]={});
  const rec=box[ch]||(box[ch]={n:0,r:0});
  rec.n=Math.max(0,(rec.n|0))+1;
  if(ok) rec.r=Math.max(0,(rec.r|0))+1;
}
function statOf(sub,ch){
  const box=S.stats[sub]||{};
  const rec=box[ch];
  if(!rec || !rec.n) return null;
  return {n:rec.n, r:rec.r, pct:Math.round(rec.r/rec.n*100)};
}
function daysTo(dateStr){
  const t=new Date(); t.setHours(0,0,0,0);
  const d=new Date(dateStr+'T00:00:00');
  if(isNaN(d.getTime())) return null;
  return Math.round((d-t)/86400000);
}
function streak(){
  let n=0, guard=0; const d=new Date();
  for(;;){
    const k=dstr(d);
    if((S.checkin[k]||0)>0){ n++; d.setDate(d.getDate()-1); }
    else if(n===0 && k===todayStr()){ d.setDate(d.getDate()-1); }
    else break;
    if(++guard>500) break;
  }
  return n;
}
function addMinutes(min){
  const k=todayStr();
  S.checkin[k]=(S.checkin[k]||0)+min;
  const today=todayStr();
  if(!S.pomo.day || S.pomo.day!==today){ S.pomo={day:today,count:1}; }
  else { S.pomo.count=(S.pomo.count||0)+1; }
  hourAdd(min);
  save();
}

/* ---------- 时段分布（v2.5.0） ----------
   checkin 只记「某天学了几分钟」，看不出「几点效率高」。
   这里按小时开桶：一天 24 格，只留最近 60 天。
   用一个独立键存，避免每记一分钟就重写整个主状态。 */
const HOURS_KEY='zsb-hours';
function hoursAll(){
  try{ const o=JSON.parse(localStorage.getItem(HOURS_KEY)||'{}'); return (o&&typeof o==='object')?o:{}; }
  catch(e){ return {}; }
}
function hoursSave(o){
  /* 只留最近 60 天：再往前翻没有意义，还占空间 */
  const keys=Object.keys(o).sort();
  if(keys.length>60){ const cut=keys.slice(0,keys.length-60);
    cut.forEach(k=>{ delete o[k]; }); }
  try{ localStorage.setItem(HOURS_KEY,JSON.stringify(o)); }catch(e){}
}
function hourAdd(min){
  const n=Math.max(0,Math.round(Number(min)||0));
  if(!n) return;
  const o=hoursAll(), d=todayStr();
  const arr=o[d]||(o[d]=new Array(24).fill(0));
  /* 番茄钟可能是几分钟的碎片，也可能横跨整点；记在「结束时刻」那一格，
     误差最多一小时，做趋势够用。 */
  const h=new Date().getHours();
  arr[h]=(arr[h]||0)+n;
  hoursSave(o);
}
function hoursBuckets(){
  const o=hoursAll(), out=new Array(24).fill(0);
  Object.keys(o).forEach(d=>{
    const arr=o[d]||[];
    for(let i=0;i<24;i++) out[i]+=Number(arr[i])||0;
  });
  return out;
}
function bestHour(){
  const b=hoursBuckets();
  let i=-1, max=0;
  b.forEach((v,k)=>{ if(v>max){ max=v; i=k; } });
  return i;
}

/* ============ 路由 ============ */
const ROUTES={home:viewHome,cs:viewCS,math:viewMath,en:viewEN,mistakes:viewMistakes,quiz:viewQuiz,focus:viewFocus, video:(window.viewVideo||viewHome)};
let current='home';

/* 标题栏跟着路由走：手机切到别的页签时，一眼能看出停在哪儿 */
const TITLES={
  home:'升本工坊 · 四川专升本三科备考台',
  cs:'计算机基础 · 升本工坊',
  math:'高等数学 · 升本工坊',
  en:'大学英语 · 升本工坊',
  mistakes:'错题本 · 升本工坊',
  exam:'仿真套卷 · 升本工坊',
  real:'真题档案 · 升本工坊',
  quiz:'小测 · 升本工坊',
  video:'网课 · 升本工坊',
  topics:'专题网课 · 升本工坊',
  plot:'图形实验室 · 升本工坊',
  report:'学习报告 · 升本工坊',
  drill:'背单词 · 升本工坊',
  focus:'专注 · 升本工坊',
  read:'阅读训练 · 升本工坊',
  mock:'整卷模考 · 升本工坊',
  pet:'学习小屋 · 升本工坊',
  pro:'主观题 · 升本工坊'
};

/* 章节 ⇄ 错题 双向跳转（v2.5.0）
   字符串就是键：热力图、错题本、章节标题三处用的都是 chaptersOf() 里的同一份名字。 */
function gotoChapter(sub, ch){
  if(!sub || !ch) return;
  if(sub==='cs'){
    location.hash='#/cs';
    /* 等这一帧画完再滚，否则目标节点还不存在 */
    setTimeout(()=>{
      const uniq=[...new Set(CS().map(i=>i.ch))];
      const i=uniq.indexOf(ch);
      const head=i>=0?$('#cs-ch-'+i):null;
      if(head && head.scrollIntoView) head.scrollIntoView({behavior:'smooth', block:'start'});
    }, 60);
    return;
  }
  if(sub==='math'){
    mathState.ch=ch; mathState.mode='cards';
    location.hash='#/math/cards';
    return;
  }
  /* 英语：ch 是语法点名字，先看看语法专题里有没有同名的 */
  const g=EN().grammar||[];
  if(g.some(x=>(x.t||x.title)===ch)){ enState.tab='grammar'; location.hash='#/en'; }
  else { enState.tab='words'; location.hash='#/en/words'; }
}
function openMistakes(sub, ch){
  mf.sub = (sub && sub!=='all') ? sub : 'all';
  mf.kp  = ch || '';
  mf.box = 'all';
  if(current==='mistakes') softRender(); else location.hash='#/mistakes';
}

function parseHash(){
  const h=(location.hash||'').replace(/^#\/?/,'');
  const parts=h.split('/');
  if(parts[0]!=='en') return {name:parts[0]||'home', arg:parts[1]||''};
  /* v2.5.0：「#/en/read」= 英语页的阅读子页。它复用英语这一个路由，
     但导航里又给了它独立入口，所以 current 要按子页取，
     否则顶栏「阅读训练」永远不高亮。 */
  if(parts[1]==='read'){
    enState.tab='read';
    return {name:'en', arg:'read', nav:'read'};
  }
  return {name:'en', arg:parts[1]||'', nav:'en'};
}
function render(keepScroll){
  const y=window.scrollY;
  const {name,arg,nav}=parseHash();
  /* v3.10：音乐页下线了。老书签、历史记录里的 #/music 还在，
     与其让用户看见一个空的总览，不如直接把地址也换掉。 */
  if(name==='music'){ try{ location.replace('#/home'); }catch(e){} return; }
  const fn=ROUTES[name]||ROUTES.home;
  current=ROUTES[name]?name:'home';
  const view=$('#view');
  view.innerHTML='';
  fn(view,arg);
  $$('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.nav===(nav||current)));
  if(!timer.running) document.title=TITLES[current]||TITLES.home;
  updateMeta();
  renderMath(view);
  window.scrollTo({top: keepScroll?y:0, behavior:'auto'});
}
function softRender(){ render(true); }

function updateMeta(){
  const d=daysTo(S.examDate);
  const md=$('#meta-days'); if(md) md.innerHTML = d===null?'<span>未设考试日期</span>':'距考试 <b>'+d+'</b> 天';
  const ms=$('#meta-streak'); if(ms) ms.innerHTML='连续打卡 <b>'+streak()+'</b> 天';
}
function renderMath(root){
  if(!window.renderMathInElement) return;
  try{
    renderMathInElement(root,{
      delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],
      throwOnError:false
    });
  }catch(e){}
}

/* ============ 视图：总览 ============ */
function viewHome(view){
  const d=daysTo(S.examDate);
  const st=streak();
  const pk=['cs','math','en'].map(k=>({k,p:prog(k)}));
  const totalItems=pk.reduce((s,x)=>s+x.p.total,0);
  const totalOk=pk.reduce((s,x)=>s+x.p.ok,0);

  const needCS=CS().filter(i=>!(S.mastery.cs[i.id])).slice(0,4);
  const needMath=MATH().formulas.filter(i=>!(S.mastery.math[i.id])).slice(0,4);
  const needEN=EN().words.filter(i=>!(S.mastery.en[i.id])).slice(0,4);
  const due=srsDueCount();

  const heat=[]; const now=new Date();
  for(let i=27;i>=0;i--){
    const d2=new Date(now); d2.setDate(d2.getDate()-i);
    const m=S.checkin[dstr(d2)]||0;
    const lv=m>=60?4:m>=40?3:m>=15?2:m>0?1:0;
    heat.push('<i data-l="'+lv+'" title="'+dstr(d2)+' · '+m+' 分钟"></i>');
  }

  view.innerHTML = `
  <div id="daily-host"></div>

  <section class="hero">
    <div class="hero-main">
      <p class="eyebrow">四川普通高校专升本 · 统考三科</p>
      <h1>把三科拆成<br><em>能打卡的进度</em></h1>
      <p class="lede">计算机基础按考纲七个模块拆成 ${CS().length} 个考点；高数 ${MATH().formulas.length} 张公式卡配口诀与翻卡自测；英语 ${EN().words.length} 个高频词、${EN().grammar.length} 个语法专题和 ${EN().templates.length} 套作文模板。标记过的考点、翻过的卡、错过的题，全部留在你这台设备上。</p>
      <div class="hero-actions">
        <a class="btn primary" href="#/cs">从计算机开始</a>
        <a class="btn" href="#/math/review">直接翻卡自测</a>
      </div>
    </div>
    <aside class="countdown">
      <div>
        <p class="eyebrow" style="margin-bottom:6px">距 ${esc(S.examDate)}</p>
        <div class="cd-num">${d===null?'—':(d>=0?d:'已过')}</div>
        <p class="cd-sub">${d===null?'考试日期没填对，重新选一个':(d>0?'天 · 按 2027 年 4 月中旬估算，官方公布后记得改':'天 · 日期已经过去了，改一下')}</p>
      </div>
      <div class="cd-stats">
        <div class="cst"><span>三科已掌握</span><b>${totalOk} <em style="font-style:normal;font-size:13px;color:var(--ink3)">/ ${totalItems}</em></b></div>
        <div class="cst"><span>今日专注</span><b>${S.checkin[todayStr()]||0} <em style="font-style:normal;font-size:13px;color:var(--ink3)">分钟</em></b></div>
      </div>
      <div class="cd-edit">
        <label for="exam-date">考试日</label>
        <input id="exam-date" type="date" value="${esc(S.examDate)}">
        <button class="btn sm" data-act="set-date">保存</button>
      </div>
    </aside>
  </section>

  ${bakTipHtml()}

  <section class="grid3">
    ${pk.map(({k,p})=>{
      const m=SUBMETA[k];
      return `<a class="subcard" href="#/${k}" style="--c:${m.color}">
        <div class="sc-top"><h3>${m.name}</h3><span class="sc-tag">${k==='cs'?'7 模块':k==='math'?'10 章':'8 专题'}</span></div>
        <div class="sc-num"><strong>${p.ok}</strong><span>/ ${p.total} 已掌握</span></div>
        <div class="bar"><i style="width:${p.pct}%"></i></div>
        <div class="sc-foot"><span>接触过 ${p.pct}%</span><span>${p.fuzzy?'模糊 '+p.fuzzy+' 个':(p.ok?'标记过的都记住了':'还没开始')}</span></div>
      </a>`;
    }).join('')}
  </section>

  <section class="panel">
    <div class="panel-head">
      <h2>今天的四件事</h2>
      <span class="hint">按「还没标记」的内容自动排，做完再点一次标记就算过</span>
    </div>
    <div class="todo">
      <div class="todo-col">
        <div class="tc-head"><strong>计算机 · 4 个考点</strong><span class="hint">${prog('cs').ok}/${prog('cs').total}</span></div>
        <ol>${needCS.length?needCS.map(i=>'<li><span>'+esc(i.title)+'</span></li>').join(''):'<li>本科目已全部标记，去小测里过一遍</li>'}</ol>
        <div class="tc-foot"><a class="btn sm" href="#/cs">去学</a></div>
      </div>
      <div class="todo-col">
        <div class="tc-head"><strong>高数 · 4 张公式卡</strong><span class="hint">${prog('math').ok}/${prog('math').total}</span></div>
        <ol>${needMath.length?needMath.map(i=>'<li><span>'+esc(i.name)+'</span></li>').join(''):'<li>公式卡已全部掌握，去翻卡自测巩固</li>'}</ol>
        <div class="tc-foot"><a class="btn sm" href="#/math">去背</a></div>
      </div>
      <div class="todo-col">
        <div class="tc-head"><strong>英语 · 4 个词</strong><span class="hint">${prog('en').ok}/${prog('en').total}</span></div>
        <ol>${needEN.length?needEN.map(i=>'<li><span>'+esc(i.w)+' <em style="font-style:normal;color:var(--ink3)">'+esc(i.pos)+'</em></span></li>').join(''):'<li>词汇已全部标记，去语法和作文模板</li>'}</ol>
        <div class="tc-foot"><a class="btn sm" href="#/en">去背</a></div>
      </div>
    </div>
  </section>

  ${(()=>{
    const pl=planLoad(), dn=pl.items.filter(x=>x.done).length, tot=pl.items.length||1;
    const pct=Math.round(dn/tot*100);
    return `<section class="panel plan-panel">
    <div class="panel-head">
      <h2>今日计划</h2>
      <span class="hint">${dn}/${pl.items.length} 完成 · ${pct}%</span>
    </div>
    <div class="bar" style="margin-bottom:12px"><i style="width:${pct}%;background:var(--accent)"></i></div>
    <ul class="plan-list">
      ${pl.items.map(it=>`<li class="${it.done?'done':''}">
        <label class="plan-chk"><input type="checkbox" data-plan="${esc(it.id)}" ${it.done?'checked':''}><span>${esc(it.t)}</span></label>
        ${it.href?`<a class="btn sm ${it.done?'ghost':''}" href="${esc(it.href)}">去</a>`:''}
        <button class="plan-x" data-plan-del="${esc(it.id)}" title="删掉这条" aria-label="删掉这条">×</button>
      </li>`).join('')}
    </ul>
    <form class="plan-add" id="plan-add">
      <input class="input" name="t" maxlength="80" placeholder="加一条自己的计划，例如：背 20 个第 3 章的词">
      <button class="btn sm" type="submit">添加</button>
    </form>
    <p class="hint" style="margin-top:8px">每天零点自动换成新的一天，只保留当天的勾。</p>
  </section>`;
  })()}

  ${(()=>{
    const w=weekPlan();
    /* 按每天这个推进量，到考试日能不能把剩下的过完。
       过不完就直说，并给出「怎么办」——只报数字不给办法等于白说。 */
    const behind=[];
    if(w.csLeft>w.capCs) behind.push('计算机还差 '+(w.csLeft-w.capCs)+' 个考点没排进去');
    if(w.mtLeft>w.capMt) behind.push('高数还差 '+(w.mtLeft-w.capMt)+' 张卡没排进去');
    if(w.enLeft>w.capEn) behind.push('英语还有 '+(w.enLeft-w.capEn)+' 个词没排进去');
    return `<section class="panel week-plan">
    <details class="week-acc">
    <summary>
      <h2>本周该推到哪</h2>
      <span class="hint">${w.left==null?'还没填考试日':(w.left>0?'还剩 '+w.left+' 天 · 约 '+w.weeks+' 周':'考试日已过')} · 每天 ${w.perDayMin} 分钟</span>
    </summary>
    ${behind.length?`<p class="warn-line">按现在每天的量，到考试日${behind.join('；')}。单词这块不用全背——先把套卷和阅读里反复出现的认熟，剩下的靠语境记。</p>`:''}
    <ol class="wday-list">
      ${w.days.map(d=>`<li class="wday${d.today?' today':''}">
        <div class="wday-h"><b>${d.today?'今天':d.dow}</b><span>${d.md}</span></div>
        <ul>${d.items.map(it=>`<li><a href="${esc(it.href)}">${esc(it.t)}</a></li>`).join('')}</ul>
      </li>`).join('')}
    </ol>
    <p class="hint" style="margin-top:10px">这张表是按「还没标记的内容 ÷ 剩余天数」现算的，标记一变它就跟着变。想改每天投入，去学习报告里调。</p>
    </details>
  </section>`;
  })()}

  ${due>0?`<section class="panel">
    <div class="panel-head">
      <h2>错题复习</h2>
      <span class="hint">按记忆曲线排的，不是随便翻</span>
    </div>
    <div class="srs-bar" style="border:0;background:none;padding:0">
      <div>今天有 <b>${due}</b> 道错题到了该再看一眼的时候</div>
      <a class="btn primary sm" href="#/mistakes" data-act="srs-start">去复习</a>
    </div>
  </section>`:''}

  <section class="panel">
    <div class="panel-head">
      <h2>最近 28 天</h2>
      <span class="hint">连续 ${st} 天 · 今天 ${S.checkin[todayStr()]||0} 分钟 · 总掌握 ${totalOk}/${totalItems}</span>
    </div>
    <div class="heat">${heat.join('')}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:12px;flex-wrap:wrap">
      <span class="hint">浅→深：0 / &lt;15 / 15-40 / 40-60 / 60+ 分钟</span>
      <a class="btn sm" href="#/focus">开一个 25 分钟番茄</a>
    </div>
  </section>`;

  $$('[data-act="set-date"]').forEach(b=>b.addEventListener('click',()=>{
    const v=$('#exam-date').value;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v)){ toast('日期格式不对'); return; }
    S.examDate=v; save(); toast('考试日已改为 '+v); softRender();
  }));
  /* 首页的「去复习」：先把错题本筛选切到「今天该复习」再跳过去，
     否则点进去看到的是全部错题，等于没点到 */
  $$('[data-act="srs-start"]').forEach(b=>b.addEventListener('click',()=>{
    mf.sub='all'; mf.box='due';
  }));

  if(window.ZSB_DAILY) ZSB_DAILY.paint(document.getElementById('daily-host'));

  /* 今日计划：勾选就地更新，不整页重绘，避免打勾时页面跳回顶部 */
  $$('[data-plan]').forEach(cb=>cb.addEventListener('change',()=>{
    planToggle(cb.dataset.plan);
    const li=cb.closest('li');
    if(li) li.classList.toggle('done',cb.checked);
    const p=planDone();
    const hint=$('.plan-panel .panel-head .hint');
    if(hint) hint.textContent=p.done+'/'+p.total+' 完成 · '+Math.round(p.done/Math.max(1,p.total)*100)+'%';
    const bar=$('.plan-panel .bar i');
    if(bar) bar.style.width=Math.round(p.done/Math.max(1,p.total)*100)+'%';
    if(p.done===p.total && p.total>0) toast('今天的计划全清了，稳');
  }));
  $$('[data-plan-del]').forEach(b=>b.addEventListener('click',()=>{
    planDel(b.dataset.planDel); softRender();
  }));
  const pf=$('#plan-add');
  if(pf) pf.addEventListener('submit',e=>{
    e.preventDefault();
    /* 用 querySelector 取输入框，不依赖 form.t 这种命名访问（有些内嵌 WebView 不支持） */
    const inp=$('[name="t"]',pf);
    const t=(inp?inp.value:'').trim();
    if(!t){ toast('先写点什么'); return; }
    planAdd(t); toast('已加进今日计划'); softRender();
  });
}

/* ============ 视图：计算机 ============ */
let csState={q:'',f:'all'};

function markBtns(sub,id){
  const v=(S.mastery[sub]||{})[id]||0;
  const t='再点一次可以取消标记';
  return `<div class="mark" data-mark-sub="${sub}" data-mark-id="${id}">
    <button title="${t}" data-act="mark" data-sub="${sub}" data-id="${id}" data-v="2" data-on="${v===2?1:0}">会</button>
    <button class="is-fuzzy" title="${t}" data-act="mark" data-sub="${sub}" data-id="${id}" data-v="1" data-on="${v===1?1:0}">模糊</button>
  </div>`;
}

function viewCS(view){
  const p=prog('cs');
  view.innerHTML=`
  <section class="hero-sm">
    <p class="eyebrow">科目一 · 计算机基础</p>
    <h1>七个模块，${CS().length} 个考点</h1>
    <p class="lede">按四川省《计算机基础》考试要求分章：基础与数制、软硬件、办公自动化、网络与信息安全、算法与程序设计、数据库、新技术。选择题和判断题多从这里出，先把「会 / 模糊 / 没印象」标出来，复习才有重点。</p>
    <div class="prog-row">
      <div class="pr"><span>已掌握</span><b>${p.ok}<em style="font-size:13px;font-style:normal;color:var(--ink3)"> / ${p.total}</em></b></div>
      <div class="pr"><span>接触过</span><b>${p.pct}%</b></div>
      <div class="pr" style="flex:1;min-width:180px"><span>进度</span><div class="bar" style="--c:var(--cs)"><i style="width:${p.pct}%"></i></div></div>
    </div>
  </section>

  <div class="toolbar">
    <input class="input" id="cs-q" type="search" placeholder="搜考点，例如 补码 / 子网掩码 / VLOOKUP / 邮件合并" value="${esc(csState.q)}">
    <div class="chips" id="cs-chips">
      ${chipHTML('all','全部')}${chipHTML('todo','没标记')}${chipHTML('fuzzy','模糊')}${chipHTML('ok','已掌握')}
    </div>
  </div>

  <div class="split">
    <aside class="toc" id="cs-toc"></aside>
    <div class="cards" id="cs-list"></div>
  </div>`;

  $('#cs-q').addEventListener('input',e=>{ csState.q=e.target.value.trim(); paintCSList(); });
  $$('#cs-chips .chip').forEach(c=>c.addEventListener('click',()=>{
    csState.f=c.dataset.f;
    $$('#cs-chips .chip').forEach(x=>x.classList.toggle('on',x===c));
    paintCSList();
  }));
  $$('#cs-chips .chip').forEach(x=>x.classList.toggle('on',x.dataset.f===csState.f));
  paintTOC(); paintCSList();
}

function chipHTML(f,label){ return `<button class="chip" data-f="${f}">${label}</button>`; }

function paintTOC(){
  const toc=$('#cs-toc'); if(!toc) return;
  const chapters=[...new Set(CS().map(i=>i.ch))];
  toc.innerHTML=chapters.map((ch,idx)=>{
    const arr=CS().filter(i=>i.ch===ch);
    const ok=arr.filter(i=>(S.mastery.cs[i.id]||0)===2).length;
    /* 这里不能用 href="#cs-ch-N"：hash 路由会把 cs-ch-N 当成一个路由名，
       找不到就回落到首页，点目录等于把页面刷掉。改成按钮 + scrollIntoView。 */
    return `<a href="javascript:void(0)" data-act="tocjump" data-ch="${idx}"><span>${esc(ch)}</span><span class="toc-n">${ok}/${arr.length}</span></a>`;
  }).join('');
}

function paintCSList(){
  const list=$('#cs-list'); if(!list) return;
  const q=csState.q.toLowerCase();
  let arr=CS().filter(i=>{
    if(q){
      const hit=(i.title+' '+i.ch+' '+(i.points||[]).join(' ')+' '+(i.tip||'')).toLowerCase().includes(q);
      if(!hit) return false;
    }
    const v=S.mastery.cs[i.id];
    if(csState.f==='todo' && v!==undefined) return false;
    if(csState.f==='fuzzy' && v!==1) return false;
    if(csState.f==='ok' && v!==2) return false;
    return true;
  });
  if(!arr.length){ list.innerHTML='<div class="empty">这个筛选下没有考点，换个词或切回「全部」。</div>'; return; }

  const groups=[];
  arr.forEach(i=>{
    let g=groups.find(x=>x.ch===i.ch);
    if(!g){ g={ch:i.ch,items:[]}; groups.push(g); }
    g.items.push(i);
  });

  list.innerHTML=groups.map(g=>{
    const ci=[...new Set(CS().map(i=>i.ch))].indexOf(g.ch);
    return `<div class="chapter-head" id="cs-ch-${ci}"><h2>${esc(g.ch)}</h2><span>${g.items.length} 个考点</span></div>`
      + g.items.map(i=>{
        const idx=CS().indexOf(i)+1;
        return `<article class="kp">
          <div class="kp-head">
            <span class="kp-idx">${String(idx).padStart(2,'0')}</span>
            <h3>${esc(i.title)}</h3>
            ${markBtns('cs',i.id)}
          </div>
          <ul class="points">${(i.points||[]).map(t=>'<li><span>'+esc(t)+'</span></li>').join('')}</ul>
          ${i.tip?`<p class="tip"><span class="tip-k">易错</span><span>${esc(i.tip)}</span></p>`:''}
          ${noteBlock('cs',i.id)}
        </article>`;
      }).join('') + csExHTML(g.ch);
  }).join('');
  bindNotes(list);
  renderMath(list);
}

/* 计算机实例（v3.0.0）：每章 4 条「真实场景 → 分步怎么算/怎么操作 → 对应哪个考点」。
   考点条目讲的是「是什么」，这块讲的是「拿到题先写哪一步」，
   两边标题一致（都用 CS_DATA 的 ch 原文），所以能直接对齐。 */
function csExHTML(ch){
  const list=CSX()[ch];
  if(!list || !list.length) return '';
  return `<div class="cex-wrap">
    ${list.map((e,i)=>`
      <article class="cex">
        <header><span class="cex-n">例 ${i+1}</span><span class="cex-t">${esc(e.title)}</span></header>
        <p class="cex-case">${esc(e.case)}</p>
        <details class="cex-d"><summary>看怎么一步步做（${e.steps.length} 步）</summary>
          <ol class="csteps">${e.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        </details>
        ${e.takeaway?`<p class="cex-tk"><b>落到考点</b> ${esc(e.takeaway)}</p>`:''}
      </article>`).join('')}
  </div>`;
}
let mathState={mode:'cards',queue:[],i:0,flip:false,ok:0,no:0,ch:'all',typeCh:'all'};

function viewMath(view,arg){
  if(arg==='review') mathState.mode='review';
  else if(arg==='cards') mathState.mode='cards';
  else if(arg==='types') mathState.mode='types';
  const p=prog('math');
  const chapters=MATH().chapters;
  const nType=(window.MATH_TYPE&&MATH_TYPE.types)?MATH_TYPE.types.length:0;

  view.innerHTML=`
  <section class="hero-sm">
    <p class="eyebrow">科目二 · 高等数学</p>
    <h1>${MATH().formulas.length} 张公式卡，按章串起来背</h1>
    <p class="lede">每张卡正面是公式，背面是该背的口诀和用法。先按章过一遍，再用翻卡自测抽查——只出你标成「没印象 / 模糊」的，答完自动记进度。</p>
    <div class="prog-row">
      <div class="pr"><span>已掌握</span><b>${p.ok}<em style="font-size:13px;font-style:normal;color:var(--ink3)"> / ${p.total}</em></b></div>
      <div class="pr"><span>接触过</span><b>${p.pct}%</b></div>
      <div class="pr" style="flex:1;min-width:180px"><span>进度</span><div class="bar" style="--c:var(--math)"><i style="width:${p.pct}%"></i></div></div>
    </div>
  </section>

  <div class="tabs">
    <button data-act="math-mode" data-mode="cards" class="${mathState.mode==='cards'?'on':''}">按章看公式</button>
    <button data-act="math-mode" data-mode="types" class="${mathState.mode==='types'?'on':''}">题型与例题${nType?' '+nType:''}</button>
    <button data-act="math-mode" data-mode="review" class="${mathState.mode==='review'?'on':''}">翻卡自测</button>
  </div>

  <div id="math-body"></div>`;

  $$('[data-act="math-mode"]').forEach(b=>b.addEventListener('click',()=>{
    mathState.mode=b.dataset.mode;
    if(mathState.mode==='review' && !mathState.queue.length) startReview();
    /* 深链接进来时 hash 里带着 mode（#/math/review），如果不同步改掉，
       softRender() 里 viewMath(view,arg) 又会被 arg 覆盖回旧模式，点了等于没点。 */
    if(history.replaceState) history.replaceState(null,'','#/math/'+mathState.mode);
    softRender();
  }));

  if(mathState.mode==='cards') paintMathCards();
  else if(mathState.mode==='types') paintMathTypes();
  else paintReview();
}

/* 题型卡：每道题按「例题 → 步骤（点开看）→ 变式（自己算，可翻答案）」走一遍，
   比只看公式有用得多——考场上卡住的多半不是公式忘了，是不知道从哪一步下笔。 */
function paintMathTypes(){
  const box=$('#math-body'); if(!box) return;
  if(!(window.MATH_TYPE&&MATH_TYPE.types&&MATH_TYPE.types.length)){
    box.innerHTML='<p class="hint">题型卡没加载。</p>'; return;
  }
  const all=MATH_TYPE.types;
  const chs=MATH().chapters.filter(c=>all.some(t=>t.ch===c.id));
  const cur=mathState.typeCh;
  box.innerHTML=`
    <div class="type-filter">
      <button class="chip ${cur==='all'?'on':''}" data-act="mtype" data-ch="all">全部 ${all.length}</button>
      ${chs.map(c=>`<button class="chip ${cur===c.id?'on':''}" data-act="mtype" data-ch="${c.id}">${esc(c.name.replace(/^[一二三四五六七八九十]+、/,''))}</button>`).join('')}
    </div>
    ${(cur==='all'?chs:chs.filter(c=>c.id===cur)).map(c=>{
      const list=all.filter(t=>t.ch===c.id);
      if(!list.length) return '';
      return `<div class="chapter-head"><h2>${esc(c.name)}</h2><span>${list.length} 个题型</span></div>
        <div class="type-list">${list.map(t=>`
          <article class="tcard" data-tid="${t.id}">
            <header>
              <span class="tcard-n">${esc(t.name)}</span>
              ${t.level?`<span class="tcard-lv">${esc(t.level)}</span>`:''}
            </header>
            <div class="tcard-q">${t.sample}</div>
            <details class="tcard-steps"><summary>看解题步骤（${t.steps.length} 步）</summary>
              <ol class="tsteps">${t.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
              ${t.warn?`<p class="twarn"><b>扣分点</b> ${t.warn}</p>`:''}
            </details>
            <div class="tcard-v">
              <p class="tv-q">变式：${t.variant}</p>
              <button class="btn sm ghost" type="button" data-act="tshow" data-tid="${t.id}">看答案</button>
              <p class="tv-a" data-ans="${t.id}" hidden>${t.ans}</p>
            </div>
          </article>`).join('')}</div>`
        + mathExHTML(c);
    }).join('')}`;
  bindTypeHandlers(box);
}

/* 例题精讲（v3.0.0）：题型卡下面再铺一层「同一考点、不同题面」的例题，
   全部是完整解答，不是只给答案——考场上真正缺的是下笔顺序。 */
function mathExHTML(c){
  const list=MATHX()[c.id];
  if(!list || !list.length) return '';
  return `<div class="mex-wrap">
    <div class="chapter-head sub"><h2>例题精讲</h2><span>${list.length} 道 · 带完整步骤</span></div>
    ${list.map((e,i)=>`
      <article class="mex">
        <header><span class="mex-n">${i+1}</span><span class="mex-t">${esc(e.title)}</span></header>
        <div class="mex-q">${e.problem}</div>
        <details class="mex-d"><summary>看解答（${e.steps.length} 步）</summary>
          <ol class="msteps">${e.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
          <p class="mex-a"><b>答案</b> ${e.answer}</p>
          ${e.tip?`<p class="twarn"><b>提醒</b> ${esc(e.tip)}</p>`:''}
        </details>
      </article>`).join('')}
  </div>`;
}

function bindTypeHandlers(box){
  $$('[data-act="mtype"]',box).forEach(b=>b.addEventListener('click',()=>{
    mathState.typeCh=b.dataset.ch; paintMathTypes();
  }));
  $$('[data-act="tshow"]',box).forEach(b=>b.addEventListener('click',()=>{
    const a=$('[data-ans="'+b.dataset.tid+'"]',box);
    if(!a) return;
    if(a.hasAttribute('hidden')){ a.removeAttribute('hidden'); b.textContent='收起答案'; }
    else { a.setAttribute('hidden',''); b.textContent='看答案'; }
  }));
  if(typeof renderMath==='function') renderMath(box);
}

function paintMathCards(){
  const box=$('#math-body'); if(!box) return;
  const chs=MATH().chapters;
  box.innerHTML=chs.map(ch=>{
    const list=MATH().formulas.filter(f=>f.ch===ch.id);
    if(!list.length) return '';
    return `<div class="chapter-head"><h2>${esc(ch.name)}</h2><span>${list.length} 张${ch.tag?' · '+esc(ch.tag):''}</span></div>
      <div class="fx-grid">${list.map(f=>{
        /* 长公式（比如偏导数定义、复合求导）在 280px 的格子里放不下，
           横着滚很难看。这里按「去掉 LaTeX 记号后的字数」判断，
           超过 40 字的卡片横跨两列，字号也降一点。 */
        const lines=Array.isArray(f.tex)?f.tex:[f.tex];
        const plain=lines.join('').replace(/\\[a-zA-Z]+/g,'').replace(/[{}$\\]/g,'').length;
        const wide=plain>40;
        return `
        <article class="fx${wide?' wide':''}">
          <header><span class="fx-name">${esc(f.name)}</span></header>
          <div class="fx-body">${lines.map(l=>'<div class="fx-line">'+l+'</div>').join('')}</div>
          ${f.note?`<p class="fx-note"><b>记法</b> ${esc(f.note)}</p>`:''}
          ${markBtns('math',f.id)}
          ${noteBlock('math',f.id)}
        </article>`;}).join('')}</div>`;
  }).join('');
  bindNotes(box);
}

function startReview(){
  const pool=MATH().formulas.filter(f=>(S.mastery.math[f.id]||0)<2);
  const src=pool.length?pool:MATH().formulas;
  mathState.queue=shuffle(src).slice(0,20);
  mathState.i=0; mathState.flip=false; mathState.ok=0; mathState.no=0;
}

function paintReview(){
  const box=$('#math-body'); if(!box) return;
  if(!mathState.queue.length) startReview();
  const q=mathState.queue, i=mathState.i;
  if(i>=q.length){
    box.innerHTML=`<div class="panel" style="text-align:center">
      <p class="eyebrow">本轮结束</p>
      <h2 style="font-size:24px;margin-bottom:8px">会 ${mathState.ok} 张 · 没记住 ${mathState.no} 张</h2>
      <p class="lede" style="margin:0 auto 18px">没记住的已经退回「模糊」，下次自测还会抽到它们。</p>
      <div class="review-actions">
        <button class="btn primary" data-act="review-restart">再来一轮</button>
        <a class="btn" href="#/math/cards">回到公式墙</a>
      </div></div>`;
    $$('[data-act="review-restart"]').forEach(b=>b.addEventListener('click',()=>{ startReview(); paintReview(); }));
    return;
  }
  const f=q[i], ch=MATH().chapters.find(c=>c.id===f.ch);
  box.innerHTML=`
  <div class="flash-wrap">
    <div class="review-bar"><span>第 ${i+1} / ${q.length} 张</span><span>会 ${mathState.ok} · 不会 ${mathState.no}</span></div>
    <div class="flash" data-act="flip">
      <div class="flash-inner">
        ${mathState.flip
          ? `<div><div class="fx-body">${(Array.isArray(f.tex)?f.tex:[f.tex]).map(l=>'<div class="fx-line">'+l+'</div>').join('')}</div>${f.note?`<p class="fx-note" style="margin-top:12px"><b>记法</b> ${esc(f.note)}</p>`:''}</div>`
          : `<div><div class="big">${esc(f.name)}</div><p class="hint">${esc(ch?ch.name:'')} · 先在纸上默写，再点卡片看答案</p></div>`}
      </div>
    </div>
    <div class="review-actions">
      <button class="btn" data-act="rate" data-v="2">记住了</button>
      <button class="btn" data-act="rate" data-v="1">模糊</button>
      <button class="btn danger" data-act="rate" data-v="0">完全不会</button>
    </div>
    <p class="hint" style="text-align:center;margin-top:14px">点卡片翻面 · 快捷键：空格翻面，1 会 / 2 模糊 / 3 不会</p>
  </div>
  <div style="height:1px"></div>`;
  renderMath(box);
}

/* ============ 视图：英语 ============ */
let enState={tab:'words',f:'all',open:{},show:60};

function viewEN(view,arg){
  if(arg && ['words','read','grammar','patterns','templates','type'].includes(arg)) enState.tab=arg;
  /* 从导航点进 #/en（不带子页）时回到词汇页，别停在上次看的模板页上 */
  else if(!arg) enState.tab='words';
  const p=prog('en');
  const RD=(window.READ_DATA&&window.READ_DATA.passages)||[];
  const tabs=[['words','词汇 '+EN().words.length],['read','阅读 '+RD.length],['grammar','语法 '+EN().grammar.length],['patterns','句型 '+EN().patterns.length],['templates','模板 '+EN().templates.length],['type','题型 '+(window.ZSB_ENTYPE?ZSB_ENTYPE.tabs.length:6)]];
  view.innerHTML=`
  <section class="hero-sm">
    <p class="eyebrow">科目三 · 大学英语</p>
    <h1>词汇、语法、翻译、写作，一次配齐</h1>
    <p class="lede">词卡点一下翻面看释义和搭配；语法按专题过；句型 214 条按十类归纳；作文模板 23 套直接套。词汇掌握度会算进总进度。</p>
    <div class="prog-row">
      <div class="pr"><span>词汇已掌握</span><b>${p.ok}<em style="font-size:13px;font-style:normal;color:var(--ink3)"> / ${p.total}</em></b></div>
      <div class="pr"><span>接触过</span><b>${p.pct}%</b></div>
      <div class="pr" style="flex:1;min-width:180px"><span>进度</span><div class="bar" style="--c:var(--en)"><i style="width:${p.pct}%"></i></div></div>
    </div>
  </section>
  <div class="tabs tabs-wrap">${tabs.map(([k,label])=>`<button data-act="en-tab" data-tab="${k}" class="${enState.tab===k?'on':''}">${label}</button>`).join('')}</div>
  <div id="en-body"></div>`;

  $$('[data-act="en-tab"]').forEach(b=>b.addEventListener('click',()=>{
    enState.tab=b.dataset.tab; enState.open={};
    if(history.replaceState) history.replaceState(null,'','#/en/'+enState.tab);
    softRender();
  }));
  paintEN();
}

function paintEN(){
  const box=$('#en-body'); if(!box) return;
  if(enState.tab==='words') return paintWords(box);
  if(enState.tab==='read'){
    if(!window.ZSB_READ){ box.innerHTML='<div class="empty">阅读模块没加载</div>'; return; }
    return window.ZSB_READ.paint(box);
  }
  if(enState.tab==='grammar') return paintGrammar(box);
  if(enState.tab==='patterns') return paintPatterns(box);
  if(enState.tab==='type'){
    if(!window.ZSB_ENTYPE){ box.innerHTML='<div class="empty">题型专练模块没加载</div>'; return; }
    return window.ZSB_ENTYPE.paint(box);
  }
  return paintTemplates(box);
}

function paintWords(box){
  const due=wSrsDueCount();
  const filters=[['all','全部'],['due','今天复习'+(due?' '+due:'')],['todo','没标记'],['fuzzy','模糊'],['ok','已掌握']];
  let arr=EN().words.filter(w=>{
    const v=S.mastery.en[w.id];
    if(enState.f==='fuzzy' && v!==1) return false;
    if(enState.f==='ok' && v!==2) return false;
    if(enState.f==='todo' && v!==undefined) return false;
    /* 「今天复习」只捞排过队的词：没标记的还没开始学，不该混进来 */
    if(enState.f==='due' && !(wSrsOf(w.id) && wSrsDue(w.id))) return false;
    return true;
  });
  box.innerHTML=`
  ${due?`<div class="srs-word-bar">
    <span class="swb-n">今天该再过一遍 <b>${due}</b> 个词</span>
    <button class="btn primary sm" data-act="wreview">开始复习</button>
  </div>`:''}
  <div class="toolbar" style="margin-top:0">
    <div class="chips" id="w-chips">${filters.map(([k,l])=>`<button class="chip ${enState.f===k?'on':''}" data-f="${k}">${l}</button>`).join('')}</div>
    <span class="hint" style="margin-left:auto">点卡片翻面 · 共 ${arr.length} 个词</span>
  </div>
  <div class="word-grid">
    ${arr.slice(0,enState.show).map(w=>{
      const open=!!enState.open[w.id], v=S.mastery.en[w.id]||0;
      const nx=wSrsNext(w.id), isDue=wSrsOf(w.id)&&wSrsDue(w.id);
      return `<div class="wcard ${open?'open':''}${isDue?' due':''}" data-act="word" data-id="${w.id}">
        <span class="w">${esc(w.w)}</span>
        ${w.ph?`<span class="ph">${esc(w.ph)}</span>`:''}
        <span class="pos">${esc(w.pos||'')}</span>
        <span class="cn">${esc(w.cn||'')}</span>
        ${w.col?`<span class="col">${esc(w.col)}</span>`:''}
        ${(()=>{const x=exWord(w.id); if(!x) return '';
          return `<span class="w-ex">${x.sents.slice(0,3).map((s,i)=>
            `<span class="w-ex-row"><button class="w-ex-play" type="button" data-act="wplay" data-w="${esc(s.en)}" title="读这一句">🔊</button><span class="w-ex-en">${esc(s.en)}</span><span class="w-ex-cn">${esc(s.cn)}</span></span>`).join('')}</span>
            <button class="w-drill" type="button" data-act="wdrill" data-id="${w.id}">练这个词 · ${x.qs.length} 题</button>`;
        })()}
        <span class="state">${v===2?'✓ 已掌握':v===1?'～ 模糊':'未标记'}${isDue?'<i class="wdue-chip">今天</i>':''}</span>
        ${nx&&!isDue?`<span class="next-rev">下次 ${nx.slice(5)}</span>`:''}
        <div class="mark" data-mark-sub="en" data-mark-id="${w.id}">
          <button data-act="mark" data-sub="en" data-id="${w.id}" data-v="2" data-on="${v===2?1:0}">会</button>
          <button class="is-fuzzy" data-act="mark" data-sub="en" data-id="${w.id}" data-v="1" data-on="${v===1?1:0}">模糊</button>
        </div>
        ${noteGet('en',w.id)?`<span class="note-dot" title="已记笔记">✎</span>`:''}
        <span class="w-btns">
          <button class="w-play" type="button" data-act="wplay" data-w="${esc(w.w)}" title="听一遍标准读音">🔊</button>
        </span>
        ${noteBlock('en',w.id)}
      </div>`;
    }).join('')||'<div class="empty">这个筛选下没有词。</div>'}
  </div>
  ${arr.length>enState.show?`<div class="more-wrap"><button class="btn ghost" type="button" data-act="wmore">再看 60 个（还剩 ${arr.length-enState.show} 个）</button></div>`:''}`;

  $$('#w-chips .chip').forEach(c=>c.addEventListener('click',()=>{ enState.f=c.dataset.f; enState.show=60; paintEN(); }));
  /* 「开始复习」= 切到「今天复习」筛选，不另做一套流程：
     单词卡本来就能翻面、能标「会/模糊」，加一层答题反而慢 */
  const wrev=$('[data-act="wreview"]',box);
  if(wrev) wrev.addEventListener('click',()=>{ enState.f='due'; enState.show=60; paintEN(); });
  /* 1822 个词一次全渲染会卡好几秒，所以先铺 60 个，点了再铺下一批 */
  const wmore=$('[data-act="wmore"]',box);
  if(wmore) wmore.addEventListener('click',()=>{ enState.show+=60; paintEN(); });
  /* v3.6.0：跟读按钮去掉了。安卓 WebView 没有 webkitSpeechRecognition，
     在那个壳里点「跟读」永远只弹「这台设备不支持听写打分」，等于一个永远打不了分的按钮。
     只留 🔊 听单词（走 playWordSound，朗读不需要麦克风权限）。 */
  /* 只读音不打分：连点两下就重听，不弹麦克风权限 */
  $$('[data-act="wplay"]').forEach(b=>b.addEventListener('click',ev=>{
    ev.preventDefault(); ev.stopPropagation();
    playWordSound(b.dataset.w, ()=>{
      b.classList.add('playing');
      setTimeout(()=>b.classList.remove('playing'), 900);
    });
  }));
  /* 这个词的例句小测（v3.0.0）。没写例句的词就不出这个按钮，免得点了空 */
  $$('[data-act="wdrill"]').forEach(b=>b.addEventListener('click',ev=>{
    ev.preventDefault(); ev.stopPropagation();
    const x=exWord(b.dataset.id);
    if(!x || !window.ZSB_DRILL) return;
    const w=EN().words.find(o=>o.id===b.dataset.id);
    ZSB_DRILL.open({ title:(w?w.w+' · ':'')+'例句小测', qs:x.qs });
  }));
  bindNotes(box);
}

function paintGrammar(box){
  box.innerHTML=EN().grammar.map(g=>{
    const x=exGram(g.id);
    return `
    <details class="acc">
      <summary><span>${esc(g.title)}</span>${x?`<em class="acc-tag">${x.examples.length} 例句 · ${x.qs.length} 题</em>`:''}</summary>
      <div class="acc-body">
        <ul class="points">${(g.points||[]).map(t=>'<li><span>'+esc(t)+'</span></li>').join('')}</ul>
        ${g.note?`<p class="tip"><span class="tip-k">提醒</span><span>${esc(g.note)}</span></p>`:''}
        ${x?`<div class="g-ex">
          <p class="g-ex-h">例句</p>
          ${x.examples.map(e=>`<div class="g-ex-item">
            <div class="g-ex-line"><button class="g-ex-play" type="button" data-act="gplay" data-t="${esc(e.en)}" title="读一遍">🔊</button>
              <span class="g-ex-en">${esc(e.en)}</span></div>
            <p class="g-ex-cn">${esc(e.cn)}</p>
            ${e.note?`<p class="g-ex-note">${esc(e.note)}</p>`:''}
          </div>`).join('')}
          <button class="btn primary sm" type="button" data-act="gdrill" data-id="${g.id}">练这个专题 · ${x.qs.length} 题</button>
        </div>`:''}
      </div>
    </details>`;
  }).join('');
  $$('[data-act="gplay"]').forEach(b=>b.addEventListener('click',ev=>{
    ev.preventDefault(); ev.stopPropagation();
    if(!speakPlain(b.dataset.t, 0.82)) toast('这台设备的浏览器不支持朗读');
  }));
  $$('[data-act="gdrill"]').forEach(b=>b.addEventListener('click',ev=>{
    ev.preventDefault(); ev.stopPropagation();
    const g=EN().grammar.find(o=>o.id===b.dataset.id), x=exGram(b.dataset.id);
    if(!g||!x||!window.ZSB_DRILL) return;
    ZSB_DRILL.open({ title:g.title+' · 专项小测', qs:x.qs });
  }));
}

function paintPatterns(box){
  box.innerHTML=`<div class="panel" style="padding:6px 18px 18px">
    <table class="tbl">
      <thead><tr><th>中文题干</th><th>英文句式</th></tr></thead>
      <tbody>${EN().patterns.map(p=>`<tr><td><span>${esc(p.cn)}</span></td><td><span>${esc(p.en)}</span>${p.note?`<br><em style="font-style:normal;font-size:11.5px;color:var(--ink3)">${esc(p.note)}</em>`:''}</td></tr>`).join('')}</tbody>
    </table></div>`;
}

function paintTemplates(box){
  box.innerHTML=EN().templates.map(t=>`
    <div class="panel">
      <div class="panel-head"><h2>${esc(t.title)}</h2><button class="btn sm" data-act="copy" data-id="${esc(t.id)}">复制全文</button></div>
      <p style="font-size:13.5px;color:var(--ink2);white-space:pre-wrap;line-height:1.9">${esc(t.body)}</p>
      ${t.note?`<p class="tip"><span class="tip-k">注意</span><span>${esc(t.note)}</span></p>`:''}
    </div>`).join('')+
    `<div class="panel" style="border:1px dashed var(--line);background:transparent;text-align:center">
      <p style="font-size:13.5px;color:var(--ink2);margin:0 0 10px">模板背下来了，真写出来是什么水平？贴给 AI 按 15 分制改一遍，它会指出每一处硬伤，再给一篇能背的范文。</p>
      <button class="btn primary" data-act="ai-essay">让 AI 批改我的作文</button>
    </div>`;
  $$('[data-act="copy"]').forEach(b=>b.addEventListener('click',()=>{
    const t=EN().templates.find(x=>x.id===b.dataset.id);
    if(!t) return;
    if(navigator.clipboard){ navigator.clipboard.writeText(t.body).then(()=>toast('已复制模板'),()=>toast('复制失败，手动选中吧')); }
    else toast('这个浏览器不支持一键复制');
  }));
  $$('[data-act="ai-essay"]').forEach(b=>b.addEventListener('click',()=>{
    if(window.ZSB_AI_ESSAY) window.ZSB_AI_ESSAY();
    else toast('AI 模块没加载');
  }));
}

/* ============ 视图：错题本 ============ */
let mf={sub:'all',box:'all',kp:''};

/* ---------- 间隔复习（SRS，v2.2.0） ----------
   原来只有「又复习一次」把 times+1、last 记成今天，存了数据却从来没算过
   「什么时候该再见一面」。这里加一档 1→3→7→15→30 天的阶梯：
   记住了升一档，还是错就退回第 0 档，下次隔天再来。
   不用闹钟、不发通知，只在首页和错题本顶部提示「今天该复习 N 道」。 */
const SRS_STEPS=[1,3,7,15,30];
const isDateStr=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

function srsBox(m){
  const b=Number(m&&m.box);
  return Number.isFinite(b)?clamp(Math.round(b),0,SRS_STEPS.length-1):0;
}
/* 下次该复习的日期。老数据没有 box/next 字段，按创建日 + 第 0 档（1 天）推算，
   这样升级后不会一次性把所有旧错题都堆到「今天到期」。 */
function srsNext(m){
  if(isDateStr(m.next)) return m.next;
  const base=isDateStr(m.created)?m.created:(isDateStr(m.last)?m.last:todayStr());
  const d=new Date(base+'T00:00:00');
  if(isNaN(d.getTime())) return todayStr();
  d.setDate(d.getDate()+SRS_STEPS[srsBox(m)]);
  return dstr(d);
}
function srsDue(m){ return srsNext(m)<=todayStr(); }
/* ok=true 记住了 → 升一档；ok=false 还是错 → 退回第 0 档，明天再来 */
function srsApply(m,ok){
  const nb=ok?Math.min(SRS_STEPS.length-1,srsBox(m)+1):0;
  m.box=nb;
  m.times=Math.max(0,Number(m.times)||0)+1;
  m.last=todayStr();
  const d=new Date(); d.setDate(d.getDate()+SRS_STEPS[nb]);
  m.next=dstr(d);
}
function srsDueCount(){
  return (S.mistakes||[]).filter(srsDue).length;
}

/* ---------- 单词的复习排程（v2.5.0） ----------
   1822 个词原来只有「会 / 模糊 / 没标记」三种静态状态，标完之后就没有下文了：
   第二天打开还是同一批词，从头翻。这里给每个词单独记一个复习日期。

   为什么单独存一个键：1822 条记录塞进主状态 S 会让每次点「会」都重写几十 KB，
   和笔记（zsb-notes）分开存是同一个道理。只有学过的词才有记录。

   阶梯和错题本一致（SRS_STEPS 1→3→7→15→30 天）：记住了升一档，模糊退回第 0 档。 */
const WSRS_KEY='zsb-word-srs';
function wSrsAll(){
  try{ const o=JSON.parse(localStorage.getItem(WSRS_KEY)||'{}'); return (o&&typeof o==='object')?o:{}; }
  catch(e){ return {}; }
}
function wSrsSave(o){
  try{ localStorage.setItem(WSRS_KEY,JSON.stringify(o||{})); }catch(e){}
}
function wSrsOf(id){ return wSrsAll()[id]||null; }
function wSrsBox(rec){
  const b=Number(rec&&rec.box);
  return Number.isFinite(b)?clamp(Math.round(b),0,SRS_STEPS.length-1):0;
}
/* 没有记录的词：算「今天到期」，因为它们从来没排上队 */
function wSrsDue(id){
  const rec=wSrsOf(id);
  if(!rec) return true;
  const n=rec.next;
  return isDateStr(n) ? n<=todayStr() : true;
}
function wSrsNext(id){
  const rec=wSrsOf(id);
  if(!rec) return '';
  return isDateStr(rec.next)?rec.next:'';
}
function wSrsDueCount(){
  let n=0;
  EN().words.forEach(w=>{ if(wSrsOf(w.id) && wSrsDue(w.id)) n++; });
  return n;
}
/* 记住了 → 升档；模糊 → 回第 0 档明天再来 */
function wSrsApply(id,ok){
  const o=wSrsAll();
  const rec=o[id]||{box:0,next:'',last:'',times:0};
  const nb=ok?Math.min(SRS_STEPS.length-1,wSrsBox(rec)+1):0;
  rec.box=nb;
  rec.times=Math.max(0,Number(rec.times)||0)+1;
  rec.last=todayStr();
  const d=new Date(); d.setDate(d.getDate()+SRS_STEPS[nb]);
  rec.next=dstr(d);
  o[id]=rec;
  wSrsSave(o);
}
window.ZSB_WSRS={ all:wSrsAll, of:wSrsOf, due:wSrsDue, dueCount:wSrsDueCount, apply:wSrsApply, next:wSrsNext };

/* ---------- 我的笔记（v2.2.0） ----------
   笔记按「科目/条目 id」存，单独一个键，不塞进主状态 S：
   S 是整体覆盖写入的，笔记混进去会让每次点「会/模糊」都连带重写几千字笔记。 */
const NOTES_KEY='zsb-notes';
function notesAll(){
  try{ const o=JSON.parse(localStorage.getItem(NOTES_KEY)||'{}'); return (o&&typeof o==='object'&&!Array.isArray(o))?o:{}; }
  catch(e){ return {}; }
}
function noteGet(sub,id){
  const o=notesAll()[sub+'/'+id];
  return (o&&typeof o.t==='string')?o.t:'';
}
function noteSet(sub,id,t){
  const all=notesAll(), k=sub+'/'+id;
  if(t && t.trim()) all[k]={t:String(t).slice(0,4000), at:todayStr()};
  else delete all[k];
  try{ localStorage.setItem(NOTES_KEY,JSON.stringify(all)); }
  catch(e){ toast('浏览器存储不可用，笔记没存上'); }
}
function noteCount(sub){
  const all=notesAll();
  return Object.keys(all).filter(k=>k.indexOf(sub+'/')===0).length;
}
function noteBlock(sub,id){
  const t=noteGet(sub,id);
  const shown=t?('已记 '+t.length+' 字'):'点开写两句';
  return `<details class="acc note-acc" data-note="${esc(sub)}/${esc(id)}">
    <summary><span>我的笔记 · ${shown}</span></summary>
    <div class="acc-body">
      <textarea class="input note-ta" rows="3" maxlength="4000" placeholder="只存在这台设备：记错因、记口诀、记老师强调的点">${esc(t)}</textarea>
      <div class="note-actions">
        <button class="btn sm primary" type="button" data-act="note-save">保存笔记</button>
        <button class="btn sm ghost" type="button" data-act="note-del">删除</button>
        <span class="hint note-msg"></span>
      </div>
    </div>
  </details>`;
}
/* 笔记块是纯 DOM 事件，统一在容器上挂一次，避免每次重绘重复绑定 */
function bindNotes(root){
  const box=root||document;
  $$('[data-act="note-save"]',box).forEach(b=>b.addEventListener('click',()=>{
    const wrap=b.closest('[data-note]'); if(!wrap) return;
    const key=wrap.dataset.note||'';
    const i=key.indexOf('/'); if(i<0) return;
    const ta=$('.note-ta',wrap);
    noteSet(key.slice(0,i),key.slice(i+1),ta?ta.value:'');
    const m=$('.note-msg',wrap); if(m) m.textContent='已保存';
    toast('笔记已保存');
  }));
  $$('[data-act="note-del"]',box).forEach(b=>b.addEventListener('click',()=>{
    const wrap=b.closest('[data-note]'); if(!wrap) return;
    const key=wrap.dataset.note||'';
    const i=key.indexOf('/'); if(i<0) return;
    const ta=$('.note-ta',wrap); if(ta) ta.value='';
    noteSet(key.slice(0,i),key.slice(i+1),'');
    const m=$('.note-msg',wrap); if(m) m.textContent='已删除';
    toast('笔记已删除');
  }));
}

/* ---------- 今日计划（v2.2.0） ----------
   每天 4 条默认计划（错题复习 / 公式翻卡 / 单词 / 小测），完成度存 zsb-plan。
   过零点自动换新的一天，旧的一天只留一段完成率，不堆积具体条目。 */
const PLAN_KEY='zsb-plan';
function planLoad(){
  let o=null;
  try{ o=JSON.parse(localStorage.getItem(PLAN_KEY)||'null'); }catch(e){}
  const today=todayStr();
  if(!o || typeof o!=='object' || o.day!==today || !Array.isArray(o.items)){
    o={day:today, items:planDefault()};
    planSave(o);
  }
  return o;
}
function planSave(o){
  try{ localStorage.setItem(PLAN_KEY,JSON.stringify(o)); }catch(e){}
}
function planDefault(){
  const due=srsDueCount();
  const wdue=wSrsDueCount();
  const m=S.mastery;
  const csLeft=CS().filter(i=>!m.cs[i.id]).length;
  const mtLeft=MATH().formulas.filter(i=>!m.math[i.id]).length;
  const enLeft=EN().words.filter(i=>!m.en[i.id]).length;
  return [
    {id:'p-srs', t:due?('清掉今天到期的 '+due+' 道错题'):'错题本今天没有到期的，复习 3 道旧题', href:'#/mistakes', done:false},
    {id:'p-en', t:wdue?('过一遍今天到期的 '+wdue+' 个词'):('英语背 15 个词'+(enLeft?('（还剩 '+enLeft+' 个没标记）'):'')), href:'#/en/words', done:false},
    {id:'p-math', t:'高数翻卡 10 张'+(mtLeft?('（还剩 '+mtLeft+' 张没标记）'):''), href:'#/math/review', done:false},
    {id:'p-quiz', t:'小测 10 道，错的直接记进错题本', href:'#/quiz', done:false}
  ];
}
function planToggle(id){
  const o=planLoad();
  const it=o.items.find(x=>x.id===id);
  if(!it) return;
  it.done=!it.done;
  planSave(o);
}
function planAdd(text){
  const o=planLoad();
  o.items.push({id:'p'+Date.now(), t:String(text).slice(0,80), href:'', done:false});
  planSave(o);
}
function planDel(id){
  const o=planLoad();
  o.items=o.items.filter(x=>x.id!==id);
  planSave(o);
}
function planDone(){
  const o=planLoad(), n=o.items.filter(x=>x.done).length;
  return {done:n,total:o.items.length};
}

/* ============ 周计划（v2.4） ============
   今日计划是「今天干这四件」，周计划回答的是「照这个速度，能不能在考试日前过完」。
   做法很土但可靠：拿还剩多少天、还剩多少没标记的内容，除一下，得出每天该推进多少。
   不存 localStorage —— 每天重新算，标记一变数字就跟着变，不用维护一份会过期的计划表。 */
const WEEK_KEY='zsb-week';
function weekPlan(){
  const DOW=['周日','周一','周二','周三','周四','周五','周六'];
  const left=daysTo(S.examDate);
  const dl=(left==null?0:Math.max(1,left));          // 还剩几天（含今天）
  const weeks=Math.max(1,Math.ceil(dl/7));
  /* 每天打算投入多少分钟，报告页那个目标里拿；没设过就按 60 分钟算 */
  let goalMin=60;
  try{
    const g=JSON.parse(localStorage.getItem('zsb-goal')||'null');
    if(g && Number.isFinite(Number(g.min))) goalMin=Number(g.min);
  }catch(e){}
  const perDayMin=Math.max(10,Math.round(goalMin));

  const m=S.mastery;
  const csLeft=CS().filter(i=>!m.cs[i.id]);
  const mtLeft=MATH().formulas.filter(i=>!m.math[i.id]);
  const enLeft=EN().words.filter(i=>!m.en[i.id]);

  /* 每天推进的量：向上取整，至少 1，最多一次别超过 4 个/30 词——
     否则临近考试会被排成「一天 40 个考点」，看一眼就不想做了。 */
  const csN=Math.min(4,Math.max(csLeft.length?1:0,Math.ceil(csLeft.length/dl)));
  const mtN=Math.min(4,Math.max(mtLeft.length?1:0,Math.ceil(mtLeft.length/dl)));
  const enN=Math.min(30,Math.max(enLeft.length?1:0,Math.ceil(enLeft.length/dl)));
  /* 套卷：剩下 9 套，按天数摊；不足 7 天就隔天一套 */
  const paperEvery=Math.max(1,Math.min(7,Math.floor(dl/9)||1));

  const days=[];
  const base=new Date(); base.setHours(0,0,0,0);
  for(let d=0; d<7; d++){
    const date=new Date(base); date.setDate(base.getDate()+d);
    const iso=dstr(date);
    const items=[];
    if(d===0 && srsDueCount()){
      items.push({t:'清掉今天到期的 '+srsDueCount()+' 道错题', href:'#/mistakes'});
    }
    if(csN){
      const pick=csLeft.slice(d*csN,(d+1)*csN);
      if(pick.length) items.push({t:'计算机 '+pick.length+' 个考点：'+pick.map(i=>i.title).join('、'), href:'#/cs'});
    }
    if(mtN){
      const pick=mtLeft.slice(d*mtN,(d+1)*mtN);
      if(pick.length) items.push({t:'高数 '+pick.length+' 张卡：'+pick.map(i=>i.name).join('、'), href:'#/math'});
    }
    if(enN){
      const from=enLeft.length?d*enN:0;
      const pick=enLeft.slice(from,from+enN);
      if(pick.length) items.push({t:'英语 '+pick.length+' 个词：'+pick.slice(0,4).map(w=>w.w).join(' / ')+(pick.length>4?' …':''), href:'#/drill'});
    }
    if((d % paperEvery)===0){
      items.push({t:'掐时间做一套仿真卷（'+perDayMin+' 分钟以上）', href:'#/exam'});
    }else{
      items.push({t:'小测 10 道，错的当场记进错题本', href:'#/quiz'});
    }
    if(!items.length) items.push({t:'全部标记完了，今天做一套卷保持手感', href:'#/exam'});
    days.push({iso:iso, dow:DOW[date.getDay()], md:(date.getMonth()+1)+'/'+date.getDate(),
      today:d===0, items:items});
  }

  return {
    days:days, left:left, weeks:weeks, perDayMin:perDayMin,
    csN:csN, mtN:mtN, enN:enN, paperEvery:paperEvery,
    csLeft:csLeft.length, mtLeft:mtLeft.length, enLeft:enLeft.length,
    /* 照这个速度能不能过完：每天推进量够不够在剩余天数里清零 */
    capCs:csN*dl, capMt:mtN*dl, capEn:enN*dl
  };
}

function viewMistakes(view){
  const arr=S.mistakes||[];
  const counts={all:arr.length,cs:arr.filter(m=>m.sub==='cs').length,math:arr.filter(m=>m.sub==='math').length,en:arr.filter(m=>m.sub==='en').length};
  const due=srsDueCount();
  view.innerHTML=`
  <section class="hero-sm">
    <p class="eyebrow">贯穿三科 · 错题本</p>
    <h1>错过的题，别再错第二次</h1>
    <p class="lede">三科共用一个本子：记题干、正确答案和错因，复习时按科目筛。${due?`<b style="color:var(--accent)">今天有 ${due} 道到了复习期</b>，先清这批再记新的。`:'记满一道，第二天就会开始提醒你复习。'}存的是本机，换设备前用下面的「导出备份」带走。</p>
  </section>

  ${mf.kp?`<div class="kp-filter"><span>只看章节：<b>${esc(mf.kp)}</b></span>
    <button class="btn sm ghost" data-act="m-clear-kp">看全部</button></div>`:''}

  ${due?`<div class="srs-bar" id="srs-bar">
    <div><b>${due}</b> 道该复习了</div>
    <button class="btn primary sm" data-act="srs-start">开始复习</button>
  </div>`:''}

  <div class="panel">
    <div class="panel-head"><h2>记一道新错题</h2><span class="hint">题干可以只写关键条件</span></div>
    <form class="mist-form" id="mf">
      <div class="field"><label>科目</label>
        <select name="sub"><option value="cs">计算机基础</option><option value="math">高等数学</option><option value="en">大学英语</option></select>
      </div>
      <div class="field"><label>章节 / 考点（选填）</label>
        <input type="text" name="ch" list="ch-list" placeholder="例如：数制与进制转换">
        <datalist id="ch-list">${(chaptersOf('cs').concat(chaptersOf('math'))).map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist>
      </div>
      <div class="field full"><label>题干</label><textarea name="q" required placeholder="题目或你当时做的错误步骤"></textarea></div>
      <div class="field full"><label>正确答案 / 正确解法</label><textarea name="ans" placeholder="标准答案、正确公式或正确表达"></textarea></div>
      <div class="field full"><label>错因（选填）</label><textarea name="why" placeholder="例如：把补码范围记成了 -127~127"></textarea></div>
      <div class="full" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" type="submit">加入错题本</button>
        <button class="btn" type="button" data-act="export">导出备份</button>
        <label class="btn" style="cursor:pointer">导入备份<input id="imp" type="file" accept="application/json" style="display:none"></label>
        <button class="btn ghost" type="button" data-sync="up" title="需要 PHP 环境">上传到服务器</button>
        <button class="btn ghost" type="button" data-sync="down" title="需要 PHP 环境">从服务器取回</button>
        <button class="btn ghost" type="button" data-sync="key" title="换设备时用它取回进度">复制同步键</button>
        ${arr.length?`<button class="btn" type="button" data-act="ai-paper" title="把错题交给 AI，出一套换过数的新题">让 AI 按错题出套卷</button>`:''}
      </div>
    </form>
  </div>

  <div class="toolbar">
    <div class="chips" id="m-chips">
      ${[['all','全部 '+counts.all],['cs','计算机 '+counts.cs],['math','高数 '+counts.math],['en','英语 '+counts.en]].map(([k,l])=>`<button class="chip ${mf.sub===k?'on':''}" data-s="${k}">${l}</button>`).join('')}
    </div>
    <div class="chips" style="margin-left:auto">
      ${[['all','所有'],['due','今天该复习'],['new','没复习过'],['hot','错了 2 次以上']].map(([k,l])=>`<button class="chip ${mf.box===k?'on':''}" data-b="${k}">${l}</button>`).join('')}
    </div>
  </div>
  <div class="mist-tools">
    <span class="hint">打印出来贴在桌上，或者复制成文本发到手机备忘录</span>
    <button class="btn sm" type="button" data-act="mprint" title="按当前筛选打印，不含表单和按钮">打印当前这一屏</button>
    <button class="btn sm" type="button" data-act="mcopy" title="复制成纯文本">复制成文本</button>
  </div>
  <div id="m-list"></div>`;

  $('#mf').addEventListener('submit',e=>{
    e.preventDefault();
    const f=e.target;
    /* 用 querySelector 取值，不靠 form 的命名属性——内嵌 WebView 里 form.q 有时取不到 */
    const _fq=k=>{ const el=$('[name="'+k+'"]',f); return el?(el.value||''):''; };
    const q=_fq('q').trim();
    if(!q){ toast('题干不能为空'); return; }
    const _sub=_fq('sub')||'cs', _ch=_fq('ch').trim();
    S.mistakes.unshift({
      id:'m'+Date.now(),
      sub:_sub,
      ch:_ch,
      /* v2.5.0：章节本身就是串联点——热力图点一个格子 → 这里筛出这一章的错题；
         反过来，错题上点章节 → 跳回那一章的考点。两边用同一个字符串对齐。 */
      kp:_ch,
      q:q,
      ans:_fq('ans').trim(),
      why:_fq('why').trim(),
      times:0,
      last:'',
      /* box=0 表示阶梯第 0 档，next=明天；这样新记的题第二天就进复习队列 */
      box:0,
      next:(()=>{ const d=new Date(); d.setDate(d.getDate()+SRS_STEPS[0]); return dstr(d); })(),
      created:todayStr()
    });
    /* 老 WebView 的 form.reset 偶尔失效，直接逐个清空更稳 */
    ['q','ans','why','ch'].forEach(k=>{ const el=$('[name="'+k+'"]',f); if(el) el.value=''; });
    save(); toast('已加入错题本'); softRender();
  });

  /* 科目换了，章节候选也要跟着换，否则英语的错题会看到高数的章名 */
  const _sel=$('#mf [name="sub"]'), _dl=$('#ch-list');
  if(_sel && _dl) _sel.addEventListener('change',()=>{
    const list=chaptersOf(_sel.value);
    _dl.innerHTML=list.map(c=>`<option value="${esc(c)}"></option>`).join('');
  });
  $$('#m-chips .chip[data-s]').forEach(c=>c.addEventListener('click',()=>{ mf.sub=c.dataset.s; softRender(); }));
  $$('#m-chips .chip[data-b]').forEach(c=>c.addEventListener('click',()=>{ mf.box=c.dataset.b; softRender(); }));

  /* 「开始复习」= 切到「今天该复习」筛选，不另做一套答题流程：
     错题本本来就能直接看题干、答案、错因，加个翻页反而更绕 */
  const srsBtn=$('[data-act="srs-start"]');
  if(srsBtn) srsBtn.addEventListener('click',()=>{ mf.sub='all'; mf.box='due'; softRender(); });

  /* 打印 / 复制：原来只有 @media print 样式，没有任何入口，
     想打印错题得自己按 Ctrl+P，还会把表单和按钮一起打出来。 */
  const prBtn=$('[data-act="mprint"]');
  if(prBtn) prBtn.addEventListener('click',()=>{
    if(!(S.mistakes||[]).length){ toast('错题本还是空的'); return; }
    toast('在打印对话框里选「仅当前页」，就只印这一屏');
    setTimeout(()=>{ try{ window.print(); }catch(e){} }, 260);
  });
  const cpBtn=$('[data-act="mcopy"]');
  if(cpBtn) cpBtn.addEventListener('click',()=>{
    const txt=mistakesText();
    if(!txt){ toast('错题本还是空的'); return; }
    if(navigator.clipboard){
      navigator.clipboard.writeText(txt).then(()=>toast('已复制 '+txt.split('\n\n').length+' 道错题'),()=>toast('复制失败，手动选中吧'));
    }else toast('这个浏览器不支持一键复制');
  });

  $('[data-act="export"]').addEventListener('click',exportBackup);
  const aiPaper=$('[data-act="ai-paper"]');
  if(aiPaper) aiPaper.addEventListener('click',()=>{
    if(window.ZSB_AI_MISTAKES) window.ZSB_AI_MISTAKES();
    else toast('AI 模块没加载，刷新一下页面');
  });
  const imp=$('#imp');
  imp.addEventListener('change',e=>{
    const file=e.target.files[0]; if(!file) return;
    const r=new FileReader();
    r.onload=()=>{
      try{
        const o=JSON.parse(r.result);
        if(!o || typeof o!=='object') throw new Error('bad');
        /* 备份文件是可以被手改的，导入进来的每一个字段都会进 innerHTML。
           所以这里只挑认识的结构、只认认识的键，字符串一律截断长度，
           否则一个 id:'x" onclick="...' 就能在页面里插脚本。 */
        const SUBS=['cs','math','en'];
        const isStr=s=>typeof s==='string';
        const cut=(s,n)=>isStr(s)?s.slice(0,n):'';
        if(Array.isArray(o.mistakes)){
          const ids=new Set(S.mistakes.map(m=>m.id));
          o.mistakes.forEach(m=>{
            if(!m || !isStr(m.q) || !m.q) return;
            const id=(isStr(m.id) && m.id)?m.id:'m'+Date.now()+Math.random().toString(36).slice(2,7);
            if(ids.has(id)) return;
            ids.add(id);
            S.mistakes.push({
              id:id,
              sub:SUBS.includes(m.sub)?m.sub:'cs',
              ch:cut(m.ch,40),
              q:cut(m.q,600),
              ans:cut(m.ans,200),
              why:cut(m.why,600),
              times:Number.isFinite(Number(m.times))?Math.max(0,Number(m.times)|0):0,
              last:cut(m.last,10),
              box:Number.isFinite(Number(m.box))?clamp(Math.round(Number(m.box)),0,SRS_STEPS.length-1):0,
              next:isDateStr(m.next)?m.next:'',
              created:cut(m.created,10) || todayStr()
            });
          });
        }
        if(o.mastery && typeof o.mastery==='object'){
          SUBS.forEach(k=>{
            const src=o.mastery[k];
            if(!src || typeof src!=='object') return;
            Object.keys(src).forEach(id=>{
              const v=Number(src[id]);
              if(v===1||v===2) S.mastery[k][id]=v;  // 其它值一律丢掉，别把脏数据写进去
            });
          });
        }
        if(o.stats && typeof o.stats==='object'){
          /* 热力图的数据：只认 {n,r} 两个非负整数，其它一律丢掉，
             而且不覆盖本地已有的记录（换设备导入时不该把这边练过的抹掉）。 */
          SUBS.forEach(k=>{
            const src=o.stats[k];
            if(!src || typeof src!=='object') return;
            Object.keys(src).slice(0,200).forEach(ch=>{
              const rec=src[ch];
              if(!rec || typeof rec!=='object') return;
              const n=Number(rec.n), r=Number(rec.r);
              if(!Number.isFinite(n) || !Number.isFinite(r)) return;
              const box=S.stats[k]||(S.stats[k]={});
              const cur=box[ch]||(box[ch]={n:0,r:0});
              cur.n=Math.max(cur.n|0, Math.min(99999,Math.round(n)));
              cur.r=Math.min(cur.n, Math.max(cur.r|0, Math.min(99999,Math.round(r))));
            });
          });
        }
        if(o.checkin && typeof o.checkin==='object'){
          Object.keys(o.checkin).forEach(k=>{
            const v=Number(o.checkin[k]);
            if(/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(v) && v>=0) S.checkin[k]=Math.min(1440,Math.round(v));
          });
        }
        if(isStr(o.examDate) && /^\d{4}-\d{2}-\d{2}$/.test(o.examDate)) S.examDate=o.examDate;
        save();
        /* v2 信封：state 之外还带了成绩、主题、目标、同步键。
           老备份没有 v 字段，解出来就是 S 本身，走上面的分支就够了。 */
        if(Number(o.v)>=2){
          restoreExtra(o);
          toast('备份已恢复（含成绩与设置）');
        } else {
          toast('备份已合并（旧格式，只含进度）');
        }
        render();
      }catch(err){ toast('文件读不出来，确认是从这里导出的 JSON'); }
    };
    r.readAsText(file);
  });

  paintMistakes();
}

/* 恢复 v2 信封里的附加数据。每个键都单独 try，坏一个不影响其它。
   AI 的 Key 刻意不导出也不导入：备份经常被转发，明文 Key 泄露比重新填一次危险。 */
function restoreExtra(o){
  const put=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  // 套卷最佳分：按「分数更高才覆盖」合并，别把已经考好的成绩盖掉
  if(o.examBest && typeof o.examBest==='object'){
    try{
      const cur=JSON.parse(localStorage.getItem('zsb-exam-best')||'{}');
      Object.keys(o.examBest).forEach(id=>{
        const s=o.examBest[id];
        if(!s || !Number.isFinite(Number(s.score))) return;
        if(!cur[id] || Number(s.score)>Number(cur[id].score)) cur[id]={score:Number(s.score)|0, at:isDateStr(s.at)?s.at:todayStr()};
      });
      put('zsb-exam-best',cur);
    }catch(e){}
  }
  // 成绩历史：按「时间+卷子」去重后合并，保留两边的记录
  if(Array.isArray(o.examLog)){
    try{
      const cur=JSON.parse(localStorage.getItem('zsb-exam-log')||'[]');
      const seen=new Set((Array.isArray(cur)?cur:[]).map(r=>String(r&&r.at)+'|'+String(r&&r.paper)));
      const add=(Array.isArray(o.examLog)?o.examLog:[]).filter(r=>r && typeof r==='object')
        .map(r=>({
          at:typeof r.at==='string'?r.at.slice(0,32):'', sub:['cs','math','en'].includes(r.sub)?r.sub:'cs',
          paper:typeof r.paper==='string'?r.paper.slice(0,40):'',
          title:typeof r.title==='string'?r.title.slice(0,80):'',
          score:Number.isFinite(Number(r.score))?clamp(Number(r.score),0,1000):0,
          total:Number.isFinite(Number(r.total))&&Number(r.total)>0?Number(r.total):100,
          right:Number.isFinite(Number(r.right))?Math.max(0,Number(r.right)|0):0,
          n:Number.isFinite(Number(r.n))?Math.max(0,Number(r.n)|0):0,
          sec:Number.isFinite(Number(r.sec))?Math.max(0,Number(r.sec)|0):0
        }))
        .filter(r=>!seen.has(String(r.at)+'|'+String(r.paper)));
      const merged=(Array.isArray(cur)?cur:[]).concat(add).slice(-200);
      put('zsb-exam-log',merged);
    }catch(e){}
  }
  // 主题、每日目标、同步键：这几个是单值，直接覆盖（用户既然导入，就是要这套设置）
  /* 学习小屋：整份覆盖，不合并。养成是一条连续的时间线，
     两边合并会造出「打卡天数涨了但经验没涨」的怪状态。 */
  if(o.pet && typeof o.pet==='object' && !Array.isArray(o.pet)){
    try{ put('zsb-pet',o.pet); }catch(e){}
  }
  if(o.theme==='dark'||o.theme==='light') put('zsb-theme',o.theme);
  if(o.goal && typeof o.goal==='object' && Number.isFinite(Number(o.goal.min))) put('zsb-goal',{min:clamp(Number(o.goal.min),0,600), items:0});
  if(typeof o.syncKey==='string' && /^[A-Za-z0-9_-]{6,64}$/.test(o.syncKey)) put('zsb-sync-key',o.syncKey);

  /* 笔记：只收「科目/条目id」这种结构的键，正文截断 4000 字。
     不合并而是并入已有笔记（同键以导入的为准），否则换设备会把本地笔记清空。 */
  if(o.notes && typeof o.notes==='object' && !Array.isArray(o.notes)){
    try{
      const cur=JSON.parse(localStorage.getItem(NOTES_KEY)||'{}');
      const box=(cur&&typeof cur==='object'&&!Array.isArray(cur))?cur:{};
      Object.keys(o.notes).forEach(k=>{
        if(!/^(cs|math|en)\/[A-Za-z0-9_-]{1,40}$/.test(k)) return;
        const v=o.notes[k];
        if(!v || typeof v.t!=='string' || !v.t.trim()) return;
        box[k]={t:v.t.slice(0,4000), at:isDateStr(v.at)?v.at:todayStr()};
      });
      put(NOTES_KEY,box);
    }catch(e){}
  }
  /* 今日计划：只认当天的（导入昨天的计划没有意义），条目逐条白名单 */
  if(o.plan && typeof o.plan==='object' && Array.isArray(o.plan.items) && o.plan.day===todayStr()){
    const items=o.plan.items.filter(it=>it && typeof it==='object' && it.t)
      .slice(0,20).map(it=>({
        id:typeof it.id==='string'?it.id.slice(0,40):'p'+Math.random().toString(36).slice(2,9),
        t:String(it.t).slice(0,80),
        href:typeof it.href==='string'&&/^#[\/A-Za-z0-9_-]{0,40}$/.test(it.href)?it.href:'',
        done:!!it.done
      }));
    if(items.length) put(PLAN_KEY,{day:todayStr(),items:items});
  }
  /* AI 出的题：合并进本地题库，按题干去重（这块是花过 API 额度换来的，别覆盖） */
  if(Array.isArray(o.aiBank)){
    try{ aiBankRestore(o.aiBank); }catch(e){}
  }
}

/* 把当前筛选下的错题拼成纯文本：贴到备忘录、发到微信、或者塞进打印页都靠它 */
function mistakesText(){
  let arr=(S.mistakes||[]).slice();
  if(mf.sub!=='all') arr=arr.filter(m=>m.sub===mf.sub);
  if(mf.box==='new') arr=arr.filter(m=>(m.times||0)===0);
  if(mf.box==='hot') arr=arr.filter(m=>(m.times||0)>=2);
  if(mf.box==='due') arr=arr.filter(srsDue).sort((a,b)=>srsNext(a)<srsNext(b)?-1:1);
  if(mf.kp) arr=arr.filter(m=>(m.kp||m.ch)===mf.kp);
  if(!arr.length) return '';
  const head='升本工坊 · 错题本 · '+todayStr()+' · 共 '+arr.length+' 道';
  return head+'\n\n'+arr.map((m,i)=>{
    const meta=SUBMETA[m.sub]||SUBMETA.cs;
    const lines=[(i+1)+'. 【'+meta.name+(m.ch?' · '+m.ch:'')+'】'+(m.q||'')];
    if(m.ans) lines.push('   答案：'+m.ans);
    if(m.why) lines.push('   错因：'+m.why);
    lines.push('   复习 '+(m.times||0)+' 次 · 下次 '+srsNext(m));
    return lines.join('\n');
  }).join('\n\n');
}

/* 单词发音三档（v3.2.0）：
   1) assets/audio/<word>.mp3 —— 离线音频包，网页和 APK 都稳
   2) ZsbNative 原生 TTS —— APK 里 WebView 没有 speechSynthesis，靠这层
   3) 浏览器 speechSynthesis —— 桌面 Chrome / Edge 可用
   全都失败才提示。句子不查 mp3，直接走 2/3。 */
function playWordSound(text, cb){
  var raw = String(text || '');
  var isWord = /^[A-Za-z][A-Za-z'\-]*$/.test(raw);
  var done = false;
  function ok(){ if(done) return; done = true; if(cb) cb(); }
  function fb(){
    if(done) return;
    if(speakPlain(raw, 0.82)) { ok(); return; }
    done = true;
    toast('这台设备没有可用的朗读引擎，装个语音包或用 APK 版');
  }
  if(isWord){
    try{
      var key = raw.toLowerCase().replace(/[^a-z]/g, '');
      var a = new Audio('assets/audio/' + key + '.mp3');
      a.oncanplaythrough = function(){ try{ a.play(); }catch(e){} ok(); };
      a.onerror = fb;
      return;
    }catch(e){}
  }
  fb();
}

/* 朗读：单词的 🔊 和听力句子都走这里。
   先问 APK 外壳的原生 TTS 桥（WebView 没有 speechSynthesis），读不了再退浏览器那一套。 */
function speakPlain(text, rate){
  /* APK 外壳（v3.2.0）：WebView 没有 speechSynthesis，走原生 TextToSpeech 桥。
     先问桥，桥说能读就走它，读不了再退浏览器那套。 */
  try{
    var N=window.ZsbNative;
    if(N && typeof N.speak==='function' && (!N.ready || N.ready())){
      if(N.speak(String(text), rate||0.9)) return true;
    }
  }catch(e){}
  try{
    if(!('speechSynthesis' in window)) return false;
    window.speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='en-US'; u.rate=rate||0.9;
    window.speechSynthesis.speak(u);
    return true;
  }catch(e){ return false; }
}
/* v3.6.0：跟读打分整条链路下线（wordSim / speakWord / _rec 一起删）。
   安卓 WebView 没有 webkitSpeechRecognition，SR 恒为 undefined，
   这条路在壳里永远只弹「这台设备不支持听写打分」，是个打不了分的按钮。
   现在只保留 🔊 听单词，走 playWordSound → speakPlain。 */


function paintMistakes(){
  const box=$('#m-list'); if(!box) return;
  let arr=(S.mistakes||[]).slice();
  if(mf.sub!=='all') arr=arr.filter(m=>m.sub===mf.sub);
  if(mf.box==='new') arr=arr.filter(m=>(m.times||0)===0);
  if(mf.box==='hot') arr=arr.filter(m=>(m.times||0)>=2);
  if(mf.box==='due') arr=arr.filter(srsDue).sort((a,b)=>srsNext(a)<srsNext(b)?-1:1);
  if(mf.kp) arr=arr.filter(m=>(m.kp||m.ch)===mf.kp);
  if(!arr.length){
    box.innerHTML = mf.kp
      ? `<div class="empty">「${esc(mf.kp)}」这一章还没有错题。<button class="btn sm" data-act="m-clear-kp" style="margin-left:8px">看全部</button></div>`
      : '<div class="empty">这里还是空的。做错一道就记一道，比刷十道新题有用。</div>';
    const c=$('[data-act="m-clear-kp"]',box);
    if(c) c.addEventListener('click',()=>{ mf.kp=''; softRender(); });
    return;
  }
  const today=todayStr();
  box.innerHTML=arr.map(m=>{
    const meta=SUBMETA[m.sub]||SUBMETA.cs;
    const due=srsDue(m), nx=srsNext(m);
    /* 到期 / 没到期用不同文案，比一个「复习 3 次」有用得多：
       用户关心的是「今天要不要看这道」，不是「历史上看了几次」 */
    const when=due?'今天该复习':(nx===today?'今天该复习':nx+' 再看');
    return `<article class="mist-item${due?' due':''}">
      <div class="mi-head">
        <span class="tag ${esc(m.sub)}">${meta.name}</span>
        ${m.ch?`<button class="tag link" data-act="m-goto" data-sub="${esc(m.sub)}" data-ch="${esc(m.ch)}" title="跳到这一章的考点，回去把这块补一遍">${esc(m.ch)} →</button>`:''}
        <span class="tag${due?' hot':''}">${due?'● 到期':'下一次 '+esc(when)}</span>
        <span class="tag">复习 ${m.times||0} 次</span>
        <span class="tag">记于 ${esc(m.created||'')}</span>
      </div>
      <div class="mi-q">${esc(m.q)}</div>
      ${m.ans?`<div class="mi-a">✓ ${esc(m.ans)}</div>`:''}
      ${m.why?`<div class="mi-w">错因：${esc(m.why)}</div>`:''}
      <div class="mi-foot">
        <button class="btn sm primary" data-act="srs-ok" data-id="${esc(m.id)}">记住了（升一档）</button>
        <button class="btn sm" data-act="srs-no" data-id="${esc(m.id)}">还是错（退回明天）</button>
        <button class="btn sm danger" data-act="m-del" data-id="${esc(m.id)}">删除</button>
      </div>
    </article>`;
  }).join('');

  $$('[data-act="srs-ok"]').forEach(b=>b.addEventListener('click',()=>{
    const m=S.mistakes.find(x=>x.id===b.dataset.id); if(!m) return;
    srsApply(m,true); save(); toast('记住了，'+srsNext(m)+' 再复习'); softRender();
  }));
  $$('[data-act="srs-no"]').forEach(b=>b.addEventListener('click',()=>{
    const m=S.mistakes.find(x=>x.id===b.dataset.id); if(!m) return;
    srsApply(m,false); save(); toast('已退回第一档，明天再来'); softRender();
  }));
  $$('[data-act="m-del"]').forEach(b=>b.addEventListener('click',()=>{
    if(!confirm('确定删除这道题？')) return;
    S.mistakes=S.mistakes.filter(x=>x.id!==b.dataset.id); save(); softRender();
  }));
}

/* ---------- 备份（v2.2.0） ----------
   原来只导出 S（zsb-workshop-v1）一个键，套卷最佳分、成绩历史、
   主题、每日目标、同步键、AI 配置都会丢。换手机等于前功尽弃。
   现在打进一个 v2 信封，导入时按版本分支处理，老备份（只有 S 字段）继续兼容。
   注意：AI 的 API Key 默认不导出——备份文件经常被发到聊天群里，
   一个明文 Key 泄露的代价比「换设备重填一次」大得多。 */
/* ---------- 备份提醒（v2.5）----------
   数据只在这台设备上，清一次缓存就全没了。原来只有「导出备份」一个按钮，
   没人提醒就没人会点。这里记一下上次导出的日子：
   超过 30 天、或者攒了 20 道以上错题还没备份过，首页顶部就出一条提示。
   只用 localStorage 记日期，不联网。 */
const BAK_LAST_KEY='zsb-bak-last';
function bakLast(){
  const v=localStorage.getItem(BAK_LAST_KEY);
  return isDateStr(v)?v:'';
}
function bakDays(){                 /* 距上次导出多少天；从没导出过返回 -1 */
  const last=bakLast();
  if(!last) return -1;
  const a=new Date(last+'T00:00:00'), b=new Date(todayStr()+'T00:00:00');
  return Math.round((b-a)/86400000);
}
function bakWarn(){
  const days=bakDays();
  const n=(S.mistakes||[]).length;
  if(days<0) return n>=20 || Object.keys(S.mastery.cs||{}).length>=10;
  return days>=30;
}
function bakMark(){
  try{ localStorage.setItem(BAK_LAST_KEY, todayStr()); }catch(e){}
}
function bakTipHtml(){
  if(!bakWarn()) return '';
  const days=bakDays();
  const n=(S.mistakes||[]).length;
  const when = days<0 ? '还没导出过' : ('上次导出是 '+days+' 天前');
  return `<section class="bak-tip">
    <span class="bt-txt"><b>该留一份备份了。</b>${when}，目前有 ${n} 道错题和 ${Object.keys(S.mastery.cs||{}).length+Object.keys(S.mastery.math||{}).length+Object.keys(S.mastery.en||{}).length} 个标记。清缓存、换手机都会丢，导出一个 json 存到网盘最省事。</span>
    <button class="btn primary sm" type="button" data-act="bak-now">现在导出</button>
    <button class="btn ghost sm" type="button" data-act="bak-later">过几天再说</button>
  </section>`;
}

const BAK_KEYS={
  'zsb-workshop-v1':'state',
  'zsb-exam-best':'examBest',
  'zsb-exam-log':'examLog',
  'zsb-theme':'theme',
  'zsb-goal':'goal',
  'zsb-sync-key':'syncKey',
  'zsb-notes':'notes',
  'zsb-plan':'plan',
  'zsb-ai-bank':'aiBank',
  /* v3.1.0：学习小屋（书灵养成）。不导出的话换设备等于重养一只 */
  'zsb-pet':'pet'
};
function exportBackup(){
  const pack={v:2, at:new Date().toISOString(), app:'升本工坊', site:'zsb'};
  Object.keys(BAK_KEYS).forEach(k=>{
    try{ const raw=localStorage.getItem(k); if(raw!=null) pack[BAK_KEYS[k]]=JSON.parse(raw); }
    catch(e){ /* 单个键坏了不该拖垮整次导出 */ }
  });
  /* AI 题库单独走一遍清洗，避免把内部字段/坏数据带进备份文件 */
  try{ if(aiBank().length) pack.aiBank=aiBankDump(); }catch(e){}
  const blob=new Blob([JSON.stringify(pack,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='升本工坊-备份-'+todayStr()+'.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  bakMark();
  toast('已导出备份（含成绩与设置）');
}

/* ============ 视图：专注 ============ */
const TIMER_KEY='zsb-timer';
const TIMER_PRESETS=[15,25,45,60];

function loadTimer(){
  try{
    const raw=localStorage.getItem(TIMER_KEY);
    const o=JSON.parse(raw||'{}');
    const custom=Array.isArray(o.custom)?o.custom.filter(n=>Number.isFinite(n)&&n>0&&n<=180).slice(0,6):[];
    return {
      mode:Number(o.mode)>0?clamp(Number(o.mode),1,180):25,
      kind:o.kind==='break'?'break':'work',
      /* 第一次打开还没有存过设置时，先给两个常用时长垫着，
         否则「自定义时长」那块是空的，看着像坏了 */
      custom:(raw && Array.isArray(o.custom))?custom:[50,90],
      alarm:o.alarm!==false
    };
  }catch(e){ return {mode:25,kind:'work',custom:[50,90],alarm:true}; }
}
function saveTimer(){
  try{ localStorage.setItem(TIMER_KEY,JSON.stringify({mode:timer.mode,kind:timer.kind,custom:timer.custom,alarm:timer.alarm!==false})); }catch(e){}
}
let timer=(()=>{
  const t=loadTimer();
  const total=t.mode*60;
  return {total:total,left:total,running:false,tick:null,mode:t.mode,kind:t.kind,custom:t.custom,alarm:t.alarm!==false};
})();
/* v3.10：计时状态落盘。之前 left 只在内存里，切出去再回来就归零了，
   悬浮条要显示「还剩多久」就必须有个能读到的地方。
   存的是 endAt 绝对时间戳，所以进程被杀、隔半小时再打开，算出来的剩余秒数还是对的。 */
const TIMER_RUN_KEY='zsb-timer-run';
function saveRun(){
  try{
    localStorage.setItem(TIMER_RUN_KEY,JSON.stringify({
      running:!!timer.running, endAt:timer.endAt||0,
      left:timer.left, total:timer.total, mode:timer.mode, kind:timer.kind
    }));
  }catch(e){}
}
function loadRun(){
  try{
    const o=JSON.parse(localStorage.getItem(TIMER_RUN_KEY)||'{}');
    if(!o||!o.total) return null;
    if(o.running&&o.endAt){
      const left=Math.max(0,Math.ceil((o.endAt-Date.now())/1000));
      /* 已经跑完了的不自动续上——一打开应用就响铃很吓人，让它安安静静归位 */
      if(left>0) return {left:left,total:o.total,mode:o.mode,kind:o.kind,endAt:o.endAt};
    }
    return null;
  }catch(e){ return null; }
}
/* 每秒刷新的那一段单独抽出来：开始计时和「刷新后接着走」都要用它 */
function startTick(){
  if(timer.tick) clearInterval(timer.tick);
  timer.tick=setInterval(()=>{
    const left=Math.max(0,Math.ceil((timer.endAt-Date.now())/1000));
    if(left===timer.left) return;
    timer.left=left;
    if(left<=0){
      stopTimer();
      timer.left=0;
      paintRing();
      finishPomodoro();
      return;
    }
    paintRing();
    saveRun();
  },1000);
}
/* 给悬浮条读的只读入口。没这个，浮条只能看着 localStorage 里几个静态字段发呆。 */
window.ZSB_TIMER={
  get:function(){
    return {running:!!timer.running, left:timer.left, total:timer.total,
            mode:timer.mode, kind:timer.kind, endAt:timer.endAt||0};
  },
  toggle:toggleTimer,
  reset:function(){ stopTimer(); timer.left=timer.total; saveRun(); if(current==='focus') softRender(); }
};
/* 重开应用时接着上次的进度走。等一拍再起 tick，免得 DOM 还没渲染就去摸 #ring。 */
(function(){
  const r=loadRun();
  if(!r) return;
  timer.total=r.total; timer.left=r.left; timer.mode=r.mode; timer.kind=r.kind;
  timer.endAt=r.endAt; timer.running=true;
  setTimeout(function(){
    startTick();
    if(current==='focus') softRender();
  },0);
})();

function timerSet(mode,kind){
  if(timer.running) return toast('先暂停再换时长');
  timer.mode=clamp(Math.round(mode),1,180);
  timer.kind=kind||'work';
  timer.total=timer.mode*60; timer.left=timer.total;
  saveTimer(); softRender();
}

/* 专注页的临时界面状态（不落盘）：自定义时长输入框开没开 */
const focusUI={customOpen:false};

function viewFocus(view){  const today=S.checkin[todayStr()]||0;
  const week=[];
  for(let i=6;i>=0;i--){
    const d=new Date(); d.setDate(d.getDate()-i);
    const m=S.checkin[dstr(d)]||0;
    week.push({label:'日一二三四五六'[d.getDay()],m:m,isToday:i===0});
  }
  const max=Math.max(60,...week.map(w=>w.m));
  const isBreak=timer.kind==='break';
  const customList=timer.custom.filter(m=>!TIMER_PRESETS.includes(m));
  /* 自定义时长输入框默认收着，点「＋」才展开——手机上一屏放不下太多控件 */
  const customOpen=!!focusUI.customOpen;

  view.innerHTML=`
  <section class="focus-hero">
    <div>
      <p class="eyebrow">专注 · 计时</p>
      <h1>${isBreak?'这一轮，起来走走':'坐下，只做这一件事'}</h1>
      <p class="lede">一轮结束自动记账，打卡热力条和连续天数都从这里来。手机放远点。</p>
    </div>
    <div class="focus-quick">
      <div class="fq-item"><b>${today}</b><span>今日分钟</span></div>
      <div class="fq-item"><b>${S.pomo.day===todayStr()?(S.pomo.count||0):0}</b><span>今日番茄</span></div>
      <div class="fq-item"><b>${streak()}</b><span>连续打卡</span></div>
    </div>
  </section>

  <div id="fl-host"></div>

  <div class="focus-grid">
    <div class="timer-card ${isBreak?'is-break':''} ${timer.running?'running':''}">
      <div class="t-top">
        <span class="t-mode">${isBreak?'休息':'专注'} · ${timer.mode} 分钟</span>
        <span class="t-dot"></span>
      </div>
      <div class="ring-wrap">
        <svg viewBox="0 0 260 260" aria-hidden="true">
          <circle class="ring-bg" cx="130" cy="130" r="112"></circle>
          <circle id="ring" class="ring-fg" cx="130" cy="130" r="112"
            stroke-dasharray="703.72" stroke-dashoffset="0"></circle>
        </svg>
        <div class="t-center">
          <div class="t-num" id="t-num">${fmtLeft(timer.left)}</div>
          <div class="t-label" id="t-label">${timer.running?'进行中':'准备开始'}</div>
        </div>
      </div>

      <div class="timer-modes" role="group" aria-label="选择时长">
        ${TIMER_PRESETS.map(m=>`<button class="tm ${timer.kind==='work'&&timer.mode===m?'on':''}" data-act="tmode" data-m="${m}">${m}</button>`).join('')}
        ${customList.map(m=>`<button class="tm ${timer.kind==='work'&&timer.mode===m?'on':''}" data-act="tmode" data-m="${m}">${m}</button>`).join('')}
        <button class="tm tm-add" data-act="tcustom-toggle" title="自己填一个时长">＋</button>
        <button class="tm tm-break ${isBreak?'on':''}" data-act="tmbreak" title="休息 5 分钟">休息</button>
      </div>

      <form class="timer-custom ${customOpen?'on':''}" id="tc-form">
        <input type="number" id="tc-min" min="1" max="180" step="1" inputmode="numeric"
          placeholder="填 1–180 分钟" value="${customOpen?'':''}">
        <button class="btn primary sm" type="submit">就这个时长</button>
      </form>

      <div class="timer-actions">
        <button class="btn primary t-go" data-act="tstart" ${timer.running?'':''}>${timer.running?'暂停':'开始'}</button>
        <button class="btn ghost" data-act="treset">重置</button>
        <button class="btn ghost t-bell ${timer.alarm!==false?'on':''}" data-act="talarm"
          title="${timer.alarm!==false?'到点会响铃+震动':'已静音，到点不响'}"
          aria-pressed="${timer.alarm!==false?'true':'false'}">${timer.alarm!==false?'🔔 响铃开':'🔕 响铃关'}</button>
      </div>
      <p class="t-hint">${isBreak?'休息不记账，只是让眼睛离开屏幕。':'完成一轮会把分钟数记进今天。'}${
        timer.alarm!==false?(window.ZSBAlarm?' 装到手机上时，退出应用也会响。':' 页面开着才响；装成 APK 后退出应用也能闹醒你。'):''}</p>
    </div>

    <div class="focus-side">
      <div class="panel">
        <div class="panel-head"><h2>我的时长</h2><span class="hint">点「＋」加新的，最多 6 个</span></div>
        <div class="custom-list">
          ${customList.length?customList.map(m=>`<span class="custom-chip">${m} 分钟<button data-act="tdel" data-m="${m}" title="删除">×</button></span>`).join(''):'<span class="hint">还没有自定义时长，点计时卡上的「＋」加一个。</span>'}
        </div>
        <p class="t-hint" style="margin:0">常用的几个时长会排在计时卡上，点一下就换过去。</p>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>最近 7 天</h2><span class="hint">单位：分钟</span></div>
        <div class="week-chart">
          ${week.map(w=>`<div class="wc-col">
            <span class="wc-v">${w.m||''}</span>
            <span class="wc-bar ${w.isToday?'today':''}" style="height:${Math.max(3,Math.round(w.m/max*84))}px"></span>
            <span class="wc-d ${w.isToday?'today':''}">${w.label}</span>
          </div>`).join('')}
        </div>
      </div>
    </div>
  </div>`;

  paintRing();
  $$('[data-act="tmode"]').forEach(b=>b.addEventListener('click',()=>timerSet(Number(b.dataset.m),'work')));
  $$('[data-act="tmbreak"]').forEach(b=>b.addEventListener('click',()=>timerSet(5,'break')));
  $$('[data-act="tdel"]').forEach(b=>b.addEventListener('click',()=>{
    if(timer.running) return toast('先暂停再改时长');
    timer.custom=timer.custom.filter(m=>String(m)!==b.dataset.m);
    saveTimer(); softRender();
  }));
  $('[data-act="tstart"]').addEventListener('click',toggleTimer);
  $('[data-act="treset"]').addEventListener('click',()=>{
    stopTimer(); timer.left=timer.total; softRender();
  });
  /* 铃铛：一键静音 / 恢复，存进 zsb-timer，下次进来还是这个状态 */
  const bell=$('[data-act="talarm"]');
  if(bell) bell.addEventListener('click',()=>{
    timer.alarm=timer.alarm===false;
    saveTimer(); softRender();
    toast(timer.alarm?'到点会响铃并震动':'已静音，到点只弹提示');
    if(timer.alarm) playAlarm('work');   /* 顺手放一声，让人知道开的是什么声 */
  });
  /* 「＋」展开自定义输入框 */
  const cToggle=$('[data-act="tcustom-toggle"]');
  if(cToggle) cToggle.addEventListener('click',()=>{
    focusUI.customOpen=!focusUI.customOpen;
    softRender();
    if(focusUI.customOpen){ const i=$('#tc-min'); if(i) try{ i.focus(); }catch(e){} }
  });
  const tcForm=$('#tc-form');
  if(tcForm) tcForm.addEventListener('submit',e=>{
    e.preventDefault();
    if(timer.running) return toast('先暂停再改时长');
    const inp=$('#tc-min',tcForm);
    let n=Number((inp&&inp.value)||'');
    if(!n||n<1||n>180) return toast('填 1–180 之间的分钟数');
    n=Math.round(n);
    if(!TIMER_PRESETS.includes(n) && !timer.custom.includes(n)){
      if(timer.custom.length>=6) return toast('自定义最多 6 个，先删一个');
      timer.custom.push(n); timer.custom.sort((a,b)=>a-b);
    }
    focusUI.customOpen=false;
    saveTimer(); timerSet(n,'work');
  });

  /* 悬浮条设置卡。挂在这儿是因为它现在报的是「距考试 / 番茄 / 今日任务」，
     跟音乐没关系了，放在专注页才找得到。 */
  var flHost=$('#fl-host');
  if(flHost && window.ZSB_FLOAT){
    flHost.innerHTML=window.ZSB_FLOAT.html();
    window.ZSB_FLOAT.bind(flHost);
    window.ZSB_FLOAT.resume();
  }
}

function paintRing(){
  const ring=$('#ring'), num=$('#t-num');
  const C=2*Math.PI*112;
  const ratio=clamp(timer.left/timer.total,0,1);
  if(ring){
    ring.setAttribute('stroke-dasharray',C.toFixed(2));
    ring.setAttribute('stroke-dashoffset',(C*(1-ratio)).toFixed(2));
  }
  if(num) num.textContent=fmtLeft(timer.left);
  /* 跑计时的时候顺手写进标题栏：切到别的页也能看见还剩多久 */
  if(timer.running) document.title='⏳ '+fmtLeft(timer.left)+' · 升本工坊';
  else if(current==='focus') document.title='专注 · 升本工坊';
}
function fmtLeft(sec){
  const s=Math.max(0,Math.round(sec));
  const h=Math.floor(s/3600), m=Math.floor(s%3600/60), r=s%60;
  return h>0 ? h+':'+pad(m)+':'+pad(r) : pad(m)+':'+pad(r);
}

/* 计时以「结束时刻」为准，而不是每秒减一。
   手机浏览器和后台标签页都会把 setInterval 节流到 1 次/分钟甚至更慢，
   按滴答数减秒会让 25 分钟的番茄走成 40 分钟；拿 Date.now() 对表就不会。 */
function toggleTimer(){
  if(timer.running){ stopTimer(); toast('已暂停'); softRender(); return; }
  timer.running=true;
  timer.endAt=Date.now()+timer.left*1000;
  startTick();
  saveRun();
  const lbl=$('#t-label'); if(lbl) lbl.textContent='进行中';
  const b=$('[data-act="tstart"]'); if(b) b.textContent='暂停';
  const card=$('.timer-card'); if(card) card.classList.add('running');
  paintRing();
  /* 只在真正的点击里申请通知权限（浏览器要求用户手势），
     被拒绝过一次就不再问，免得每次点开始都弹 */
  try{
    if(timer.alarm!==false && window.Notification && Notification.permission==='default'){
      Notification.requestPermission().then(()=>{});
    }
  }catch(e){}
  /* 第一次开计时先把音频上下文唤醒，iOS 规定必须由用户手势触发 */
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(AC){ _alarmCtx=_alarmCtx||new AC(); if(_alarmCtx.state==='suspended') _alarmCtx.resume(); }
  }catch(e){}
}
function stopTimer(){
  /* 暂停时把剩余秒数按真实时间结算一次，接着点「开始」才不会多算 */
  if(timer.running && timer.endAt) timer.left=Math.max(0,Math.ceil((timer.endAt-Date.now())/1000));
  timer.running=false; timer.endAt=0;
  if(timer.tick){ clearInterval(timer.tick); timer.tick=null; }
  saveRun();
  const card=$('.timer-card'); if(card) card.classList.remove('running');
  if(document.title.indexOf('⏳')===0) document.title=(TITLES[current]||'升本工坊');
}
function finishPomodoro(){
  const isBreak=timer.kind==='break';
  if(!isBreak){
    addMinutes(timer.mode);
    toast('完成一个 '+timer.mode+' 分钟番茄，已记 '+timer.mode+' 分钟');
  } else {
    toast('休息结束，回来继续');
  }
  if(timer.alarm!==false) ringAlarm(isBreak);
  document.title='✅ 这一轮结束了 · 升本工坊';  setTimeout(()=>{
    timer.left=timer.total;
    saveRun();
    /* 完成时如果人已经跑到别的页面了，只更新顶部数字，
       别 softRender()——那会把当前页（可能正在填错题表单）整个重画。 */
    if(current==='focus') softRender(); else updateMeta();
    document.title=(TITLES[current]||'升本工坊');
  },1500);
}

/* ---- 到点提醒（v3.0）----
   浏览器能做三件事：响铃（Web Audio 合成，不用音频文件）、震动、
   弹通知。三样里能用的都用上，手机放口袋里也能感觉到。
   APK 里还多一条：通过 ZSBAlarm 桥交给原生 AlarmManager，
   这样进程被系统杀掉也能响——单靠网页做不到这件事。 */
let _alarmCtx=null;
function beepAt(ctx, at, freq, dur, vol){
  const o=ctx.createOscillator(), g=ctx.createGain();
  o.type='sine'; o.frequency.value=freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at+0.02);
  g.gain.exponentialRampToValueAtTime(0.001, at+dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(at); o.stop(at+dur+0.02);
}
/* 三声「叮—叮—叮」，休息结束用更柔和的两声低音 */
function playAlarm(kind){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return false;
    _alarmCtx=_alarmCtx||new AC();
    const ctx=_alarmCtx;
    if(ctx.state==='suspended') ctx.resume();
    const t0=ctx.currentTime+0.03;
    if(kind==='break'){
      [0,0.34].forEach(d=>beepAt(ctx,t0+d,620,0.26,0.22));
    } else {
      [0,0.26,0.52].forEach(d=>{ beepAt(ctx,t0+d,880,0.2,0.3); beepAt(ctx,t0+d,1320,0.2,0.14); });
    }
    return true;
  }catch(e){ return false; }
}
function ringAlarm(isBreak){
  const rang=playAlarm(isBreak?'break':'work');
  if(navigator.vibrate){
    try{ navigator.vibrate(isBreak?[120,120,120]:[260,120,260,120,260]); }catch(e){}
  }
  /* APK 原生桥：把「提醒」登记成系统通知，锁屏也能看到 */
  try{
    if(window.ZSBAlarm && window.ZSBAlarm.notify){
      window.ZSBAlarm.notify(isBreak?'休息结束':'这一轮完成了',
        isBreak?'回来接着做下一轮':'记了 '+timer.mode+' 分钟，歇 5 分钟再继续');
    }
  }catch(e){}
  if(!rang){ toast('到点了（这台设备不能自动响铃）'); }
  /* 网页通知：用户授权过才弹，没授权就算了，不反复打扰 */
  try{
    if(window.Notification && Notification.permission==='granted'){
      new Notification(isBreak?'休息结束 · 升本工坊':'这一轮完成了 · 升本工坊', {
        body:isBreak?'回来接着做下一轮':'记了 '+timer.mode+' 分钟，站起来走两步',
        tag:'zsb-pomo', silent:false
      });
    }
  }catch(e){}
}

/* ============ 视图：小测 ============ */
let qz={started:false,list:[],i:0,picked:[],sub:'all'};

/* v2.5：题库里多了三种题型（多选 / 填空 / 判断），判分口径各不相同，
   所以统一收在这里，渲染和算分都走同一套函数。 */

/* 把一道题的正确答案写成一句话：错题本里存的就是这句话 */
function ansText(q){
  const t=qType(q);
  if(t==='multi') return (Array.isArray(q.ans)?q.ans:[]).map(k=>'ABCD'[k]+'. '+q.opts[k]).join(' / ');
  if(t==='fill')  return (Array.isArray(q.ans)?q.ans:[q.ans]).join(' 或 ');
  if(t==='judge') return q.opts[q.ans];
  return q.opts[q.ans];
}

/* 明天（本地日期），给 SRS 第 0 档用 */
function tomorrowStr(){
  const d=new Date(); d.setDate(d.getDate()+1); return dstr(d);
}
function qType(q){ return q.type==='multi' || q.type==='fill' || q.type==='judge' ? q.type : 'single'; }
function normFill(v){
  return String(v==null?'':v)
    .replace(/[\s,，。．.、；;：:!！?？"'“”‘’()（）]/g,'')
    .toLowerCase();
}
function fillOk(q,v){
  const t=normFill(v);
  if(!t) return false;
  const list=(Array.isArray(q.ans)?q.ans:[q.ans]).map(normFill);
  return list.indexOf(t)>=0;
}
function qAnswered(q,v){
  const t=qType(q);
  if(t==='multi') return Array.isArray(v) && v.length>0;
  if(t==='fill')  return typeof v==='string' && v.trim()!=='';
  return v!==null && v!==undefined;
}
function qRight(q,v){
  const t=qType(q);
  if(t==='multi'){
    if(!Array.isArray(v)) return false;
    const a=(q.ans||[]).slice().sort(), b=v.slice().sort();
    return a.length===b.length && a.every((x,i)=>x===b[i]);
  }
  if(t==='fill') return fillOk(q,v);
  return Number(v)===q.ans;
}

function viewQuiz(view){
  const pool=QUIZ().filter(q=>qz.sub==='all'||q.sub===qz.sub);
  const bank=aiBank().length;
  const total=QUIZ().length;
  const byType={multi:0,fill:0,judge:0};
  QUIZ().forEach(q=>{ const t=qType(q); if(byType[t]!==undefined) byType[t]++; });
  const mix=byType.multi+byType.fill+byType.judge;
  view.innerHTML=`
  <section class="hero-sm">
    <p class="eyebrow">自测 · ${total} 道题</p>
    <h1>三科混测，10 道一组</h1>
    <p class="lede">从题库里随机抽 10 道，交完立刻给解析。错的题可以一键塞进错题本，比抄一遍省事。${mix?`<b>其中多选 ${byType.multi} 道、填空 ${byType.fill} 道、判断 ${byType.judge} 道。</b>`:''}${bank?`<b>还有 ${bank} 道是 AI 给你出过的题，已经留下来一起抽。</b>`:''}</p>
  </section>
  ${!qz.started?`
  <div class="panel">
    <div class="panel-head"><h2>选范围</h2><span class="hint">题库 ${pool.length} 道可用</span></div>
    <div class="chips" style="margin-bottom:16px">
      ${[['all','三科混测'],['cs','只考计算机'],['math','只考高数'],['en','只考英语']].map(([k,l])=>`<button class="chip ${qz.sub===k?'on':''}" data-act="qsub" data-s="${k}">${l}</button>`).join('')}
    </div>
    <button class="btn primary" data-act="qstart" ${pool.length<1?'disabled':''}>开始 10 题</button>
    ${bank?`<button class="btn ghost sm" data-act="qbank" style="margin-left:8px">清掉 AI 题库（${bank} 道）</button>`:''}
  </div>`:`
  <div id="q-body"></div>`}`;

  $$('[data-act="qsub"]').forEach(b=>b.addEventListener('click',()=>{ qz.sub=b.dataset.s; softRender(); }));
  const qb=$('[data-act="qbank"]');
  if(qb) qb.addEventListener('click',()=>{
    if(!confirm(`清掉 ${aiBank().length} 道 AI 出的题？小测里就只剩自带题库了。`)) return;
    aiBankClear(); toast('AI 题库已清空'); softRender();
  });
  const sb=$('[data-act="qstart"]');
  if(sb) sb.addEventListener('click',()=>{
    const src=QUIZ().filter(q=>qz.sub==='all'||q.sub===qz.sub);
    qz.list=shuffle(src).slice(0,Math.min(10,src.length));
    qz.i=0; qz.picked=new Array(qz.list.length).fill(null); qz.started=true;
    softRender();
  });
  if(qz.started) paintQuiz();
}

/* 一道题的作答区。三种题型各一套控件，但都写进 qz.picked[i]。 */
function quizStem(q){
  /* 填空题把空格点出来，多选提示「选全才算对」 */
  const t=qType(q);
  const badge = q.src==='ai' ? `<span class="tag aiq">AI 出的</span> `
    : t==='multi' ? `<span class="tag multi">多选</span> `
    : t==='fill' ? `<span class="tag fill">填空</span> `
    : t==='judge' ? `<span class="tag judge">判断</span> ` : '';
  return badge+esc(q.q);
}

function paintQuiz(){
  const box=$('#q-body'); if(!box) return;
  const i=qz.i, q=qz.list[i];
  if(!q){
    const right=qz.list.reduce((s,x,idx)=>s+(qRight(x,qz.picked[idx])?1:0),0);
    const wrong=qz.list.map((x,idx)=>({x,idx})).filter(o=>!qRight(o.x,qz.picked[o.idx]));
    box.innerHTML=`
    <div class="panel" style="text-align:center">
      <p class="eyebrow">本轮成绩</p>
      <h2 style="font-size:42px;color:${right>=8?'var(--green)':right>=5?'var(--ink)':'var(--accent)'}">${right} / ${qz.list.length}</h2>
      <p class="lede" style="margin:8px auto 18px">${right===qz.list.length?'全对，这组可以放过了。':'错的那几道，下面可以直接进错题本。'}</p>
      <div class="review-actions">
        <button class="btn primary" data-act="qagain">再抽一组</button>
        <button class="btn" data-act="qsave">把错题存进错题本</button>
      </div>
    </div>
    ${wrong.length?`<div class="panel"><div class="panel-head"><h2>错题回顾</h2><span class="hint">${wrong.length} 道</span></div>
      ${wrong.map(o=>`<div class="mist-item">
        <div class="mi-head"><span class="tag ${o.x.sub}">${SUBMETA[o.x.sub].name}</span></div>
        <div class="mi-q">${esc(o.x.q)}</div>
        <div class="mi-a">✓ ${esc(ansText(o.x))}</div>
        <div class="mi-w">${esc(o.x.exp||'')}</div>
      </div>`).join('')}</div>`:''}`;

    $('[data-act="qagain"]').addEventListener('click',()=>{
      const src=QUIZ().filter(x=>qz.sub==='all'||x.sub===qz.sub);
      qz.list=shuffle(src).slice(0,Math.min(10,src.length));
      qz.i=0; qz.picked=new Array(qz.list.length).fill(null);
      softRender();
    });
    $('[data-act="qsave"]').addEventListener('click',()=>{
      let n=0;
      wrong.forEach(o=>{
        if(S.mistakes.some(m=>m.q===o.x.q)) return;
        S.mistakes.unshift({id:'m'+Date.now()+Math.floor(Math.random()*1000),sub:o.x.sub,ch:o.x.ch||'',kp:o.x.ch||'',
          q:o.x.q,ans:ansText(o.x),why:o.x.exp||'',times:0,last:'',box:0,next:tomorrowStr(),created:todayStr()});
        n++;
      });
      save(); toast(n?('已存入 '+n+' 道错题'):'这些题已经在错题本里了');
    });
    return;
  }

  const picked=qz.picked[i], t=qType(q);
  let answerUi='';
  if(t==='fill'){
    answerUi=`<div class="fill-wrap">
      <input id="q-fill" class="fill-in" type="text" autocomplete="off" spellcheck="false"
             placeholder="在这里写答案" value="${esc(typeof picked==='string'?picked:'')}">
      <p class="hint">大小写、空格、标点都不计较，写对关键词就行。</p>
    </div>`;
  } else if(t==='judge'){
    answerUi=q.opts.map((o,k)=>`<button class="opt judge ${picked===k?'on':''}" data-act="qpick" data-k="${k}">
      <span class="k">${k===0?'√':'×'}</span><span>${esc(o)}</span></button>`).join('');
  } else if(t==='multi'){
    const arr=Array.isArray(picked)?picked:[];
    answerUi=q.opts.map((o,k)=>`<button class="opt multi ${arr.indexOf(k)>=0?'on':''}" data-act="qtoggle" data-k="${k}">
      <span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')
      + `<p class="hint multi-hint">多选：选全才给分，选错也不给分。</p>`;
  } else {
    answerUi=q.opts.map((o,k)=>`<button class="opt ${picked===k?'on':''}" data-act="qpick" data-k="${k}">
      <span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('');
  }

  const answered=qz.picked.filter((v,idx)=>qAnswered(qz.list[idx],v)).length;

  box.innerHTML=`
  <div class="panel" style="padding:14px 20px">
    <div class="review-bar"><span>第 ${i+1} / ${qz.list.length} 题 · ${SUBMETA[q.sub].name}</span><span>已答 ${answered}</span></div>
    <div class="bar" style="margin-top:10px"><i style="width:${Math.round((i)/qz.list.length*100)}%;background:var(--ink)"></i></div>
  </div>
  <div class="q-card">
    <p class="q-stem">${quizStem(q)}</p>
    ${answerUi}
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:8px">
      <span class="hint">${t==='multi'?'选完点下一题':t==='fill'?'写完点下一题':'选一个再看下一题'}</span>
      <button class="btn primary" data-act="qnext" ${qAnswered(q,picked)?'':'disabled style="opacity:.45"'}>${i===qz.list.length-1?'交卷':'下一题'}</button>
    </div>
  </div>`;

  $$('[data-act="qpick"]').forEach(b=>b.addEventListener('click',()=>{
    qz.picked[qz.i]=Number(b.dataset.k);
    $$('[data-act="qpick"]').forEach(x=>x.classList.toggle('on',Number(x.dataset.k)===Number(b.dataset.k)));
    const nb=$('[data-act="qnext"]'); if(nb){ nb.disabled=false; nb.removeAttribute('style'); }
  }));
  $$('[data-act="qtoggle"]').forEach(b=>b.addEventListener('click',()=>{
    const k=Number(b.dataset.k);
    const cur=Array.isArray(qz.picked[qz.i])?qz.picked[qz.i].slice():[];
    const at=cur.indexOf(k);
    if(at>=0) cur.splice(at,1); else cur.push(k);
    qz.picked[qz.i]=cur.sort();
    b.classList.toggle('on', at<0);
    const nb=$('[data-act="qnext"]'); if(nb){ const ok=cur.length>0; nb.disabled=!ok; if(ok) nb.removeAttribute('style'); else nb.setAttribute('style','opacity:.45'); }
  }));
  const fin=$('#q-fill');
  if(fin){
    fin.value = typeof picked==='string'?picked:'';
    fin.addEventListener('input',()=>{
      qz.picked[qz.i]=fin.value;
      const nb=$('[data-act="qnext"]'); if(nb){ const ok=fin.value.trim()!==''; nb.disabled=!ok; if(ok) nb.removeAttribute('style'); else nb.setAttribute('style','opacity:.45'); }
    });
    fin.addEventListener('keydown',ev=>{ if(ev.key==='Enter'){ ev.preventDefault(); const nb=$('[data-act="qnext"]'); if(nb && !nb.disabled) nb.click(); } });
  }
  $('[data-act="qnext"]').addEventListener('click',()=>{
    if(!qAnswered(q,qz.picked[qz.i])) return;
    /* 答一题记一题：报告页的热力图就是靠这里的 n/r 算出来的。
       放在「下一题」而不是「交卷」，是因为中途退出也该算数。 */
    recordStat(q.sub, q.ch, qRight(q,qz.picked[qz.i]));
    save();
    qz.i++;
    softRender();
  });
}

/* ============ 全局事件 ============ */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');
  if(!t) return;
  const act=t.dataset.act;

  if(act==='tocjump'){
    e.preventDefault();
    const head=$('#cs-ch-'+t.dataset.ch);
    if(head && head.scrollIntoView) head.scrollIntoView({behavior:'smooth', block:'start'});
    else if(head) window.scrollTo({top:head.offsetTop - 80, behavior:'smooth'});
    return;
  }

  /* 错题上的章节点进去：回那一章。cs 有锚点能滚过去；
     math 直接把章节筛选设好；en 的「章节」其实是语法点，落到语法页。 */
  if(act==='m-goto'){
    e.preventDefault();
    gotoChapter(t.dataset.sub, t.dataset.ch);
    return;
  }
  if(act==='m-clear-kp'){ e.preventDefault(); mf.kp=''; softRender(); return; }

  if(act==='bak-now'){ e.preventDefault(); exportBackup(); setTimeout(()=>softRender(),400); return; }
  if(act==='bak-later'){
    /* 「过几天再说」把日期推到 7 天后，别天天弹 */
    e.preventDefault();
    const d=new Date(); d.setDate(d.getDate()-23);
    try{ localStorage.setItem(BAK_LAST_KEY, dstr(d)); }catch(err){}
    softRender(); return;
  }

  if(act==='mark'){
    e.preventDefault(); e.stopPropagation();
    const sub=t.dataset.sub, id=t.dataset.id, v=Number(t.dataset.v);
    const cur=(S.mastery[sub]||{})[id];
    S.mastery[sub][id] = (cur===v) ? undefined : v;
    if(S.mastery[sub][id]===undefined) delete S.mastery[sub][id];
    /* 单词有了排程（v2.5）：标记的同时把这道题排进复习队列，
       否则「会」只改了状态，第二天还是不知道什么时候该再看一眼 */
    if(sub==='en' && (window.ZSB_WSRS)) window.ZSB_WSRS.apply(id, v===2);
    save();
    /* 单词卡点「会」之后会整页重渲染，enState.open 不清空的话，
       重渲染出来的那张卡还是翻开状态。清掉就行，不用手动改 class。 */
    if(sub==='en' && enState.tab==='words') enState.open={};
    softRender();
    return;
  }

  if(act==='flip'){ mathState.flip=!mathState.flip; paintReview(); return; }

  if(act==='rate'){
    const v=Number(t.dataset.v);
    const f=mathState.queue[mathState.i];
    if(f){
      /* 评「没印象」时直接删掉这条记录，别在 mastery 里留一个 0，
         否则导出的备份里会堆一堆没意义的键 */
      if(v===0) delete S.mastery.math[f.id]; else S.mastery.math[f.id]=v;
      save(); if(v===2) mathState.ok++; else mathState.no++;
    }
    mathState.i++; mathState.flip=false;
    paintReview(); return;
  }

  if(act==='word'){
    /* 原来的 if(t.dataset.markSub) return; 永远为假：mark 按钮先被上面的 mark 分支
       截走，能走到这里的只有整张卡。删掉即可。 */
    const id=t.dataset.id;
    enState.open[id]=!enState.open[id];
    t.classList.toggle('open',!!enState.open[id]);
    return;
  }
});

/* 快捷键只在翻卡自测页生效。这里用 querySelector + 判空而不是可选链（?.），
   是为了兼容 iOS 12 / Android 7 以下的内核——可选链在那些浏览器里是语法错误，
   会让整份 app.js 直接不执行。 */
document.addEventListener('keydown',e=>{
  if(current!=='math'||mathState.mode!=='review') return;
  if(e.code==='Space'){ e.preventDefault(); mathState.flip=!mathState.flip; paintReview(); }
  const hit=v=>{ const b=document.querySelector('[data-act="rate"][data-v="'+v+'"]'); if(b) b.click(); };
  if(e.key==='1') hit(2);
  if(e.key==='2') hit(1);
  if(e.key==='3') hit(0);
});

window.addEventListener('hashchange',()=>render());
window.addEventListener('load',()=>{ if(window.renderMathInElement) renderMath($('#view')); });

/* 首次进入 */
if(!location.hash) location.hash='#/home';
render();

/* ============ 对外暴露，供 js/features.js 扩展 ============ */
window.ZSB={
  S:S, save:save, render:render, softRender:softRender, toast:toast, esc:esc,
  pad:pad, prog:prog, itemsOf:itemsOf, SUBMETA:SUBMETA, ROUTES:ROUTES,
  daysTo:daysTo, streak:streak, todayStr:todayStr, dstr:dstr, shuffle:shuffle,
  CS:CS, MATH:MATH, EN:EN, QUIZ:QUIZ,
  cur:()=>current, setCur:v=>{current=v},
  /* v2.2.0 新增，方便扩展模块与调试台调用，不用再自己解析 localStorage */
  srs:{ due:srsDue, next:srsNext, box:srsBox, dueCount:srsDueCount, apply:srsApply },
  notes:{ all:notesAll, get:noteGet, set:noteSet, count:noteCount },
  plan:{ load:planLoad, save:planSave, toggle:planToggle, add:planAdd, del:planDel, done:planDone },
  /* v2.4.0：掌握度热力图。套卷（js/exam.js）也调这两个，统计口径和自测一致。 */
  recordStat:recordStat, statOf:statOf, chaptersOf:chaptersOf,
  /* v2.4.0：周计划是按剩余天数现算的，不落盘；导出方便测试与将来做小程序版本 */
  weekPlan:weekPlan,
  /* v2.4.0：错题本「复制成文本」与打印共用这一段，导出来方便测 */
  mistakesText:mistakesText,
  /* v2.4.0：AI 出的题留在本地题库里，小测抽题会用到 */
  aiBank:aiBank, aiBankAdd:aiBankAdd, aiBankClear:aiBankClear,
  exportBackup:exportBackup,
  bak:{ days:bakDays, mark:bakMark, warn:bakWarn, html:bakTipHtml },
  /* v2.4.0：备份导入的附加数据，测试与将来的云同步都能复用 */
  restoreExtra:restoreExtra,
  /* v2.5.0：单词复习排程（zsb-word-srs），独立存储，不塞进主状态 */
  wsrs:{ all:wSrsAll, of:wSrsOf, due:wSrsDue, dueCount:wSrsDueCount, apply:wSrsApply, next:wSrsNext },
  /* v2.5.0：新模块（阅读、模考）渲染完要自己排公式 */
  renderMath:renderMath,
  /* v2.5.0：章节 ⇄ 错题 双向跳转。热力图点一格就调这个 */
  gotoChapter:gotoChapter, openMistakes:openMistakes,
  hours:{ all:hoursAll, buckets:hoursBuckets, best:bestHour, add:hourAdd }
};
})();
