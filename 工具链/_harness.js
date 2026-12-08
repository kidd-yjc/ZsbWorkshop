/* 假 DOM + 全局环境：给 dom-smoke.js / interact-smoke.js 共用 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
/* 被测站点在哪儿：优先取环境变量 ZSB_SITE（指向 四川专升本/ 下的某个子目录），
   否则自动挑 四川专升本/升本工坊-v*.*.* 里版本号最大的那个（不再写死 v2.5.0，
   否则升到 v3.0.0 之后冒烟还在测老目录，新文件全都「不存在」），
   再退回到本目录的上一级。
   例：ZSB_SITE="升本工坊-v2.5.0" node _tools/dom-smoke.js */
const BASE = path.dirname(__dirname);
function pickLatestSite(){
  let best = null, bestVer = null;
  try{
    for(const name of fs.readdirSync(BASE)){
      const m = /^升本工坊-v(\d+(?:\.\d+)*)$/.exec(name);
      if(!m) continue;
      if(!fs.existsSync(path.join(BASE, name, 'index.html'))) continue;
      const ver = m[1].split('.').map(Number);
      let newer = false;
      if(!bestVer) newer = true;
      else{
        for(let i = 0; i < Math.max(ver.length, bestVer.length); i++){
          const a = ver[i] || 0, b = bestVer[i] || 0;
          if(a !== b){ newer = a > b; break; }
        }
      }
      if(newer){ best = name; bestVer = ver; }
    }
  }catch(e){}
  return best;
}
const ROOT = process.env.ZSB_SITE
  ? path.resolve(BASE, process.env.ZSB_SITE)
  : (()=>{ const d = pickLatestSite(); return d ? path.join(BASE, d) : BASE; })();

/* ---------- 假 DOM ---------- */
class El {
  constructor(tag){ this.tagName=(tag||'div').toUpperCase(); this.children=[]; this.parentNode=null;
    this._cls=new Set(); this.attrs={}; this.dataset={}; this.style={}; this._html=''; this._text='';
    this.listeners={}; this.hidden=false; this._value=''; this._valueSet=false; }
  get className(){ return [...this._cls].join(' '); }
  set className(v){ this._cls=new Set(String(v).split(/\s+/).filter(Boolean)); }
  /* 真实浏览器里 el.id = 'x' 等价于 setAttribute('id','x')，
     假 DOM 原来只当普通属性存，导致 getElementById 找不到动态建出来的节点 */
  get id(){ return this.attrs.id||''; }
  set id(v){ this.attrs.id=String(v); }
  get classList(){ const s=this._cls; return {
    add:(...c)=>c.forEach(x=>s.add(x)), remove:(...c)=>c.forEach(x=>s.delete(x)),
    contains:c=>s.has(c), toggle:(c,f)=>{ const on=f===undefined?!s.has(c):!!f; on?s.add(c):s.delete(c); return on; } }; }
  setAttribute(k,v){ this.attrs[k]=String(v);
    if(k==='class'){ this._cls=new Set(String(v).split(/\s+/).filter(Boolean)); }
    if(k==='id'){ this.attrs.id=String(v); }
    /* 真实浏览器里 hidden 是「内容属性 → 布尔属性」反射的，
       写上 hidden 属性 el.hidden 立刻变 true。假 DOM 原来只存 attrs，
       导致 `if(m && !m.hidden) closeSheet()` 这类分支永远走反。 */
    if(k==='hidden'){ this.hidden = true; }
    /* 所有 data-* 都要映射到 dataset，跟浏览器一致（原来只映射了几个常见的，
       导致 data-ex / data-mode / data-m 这种读出来是 undefined） */
    if(k.indexOf('data-')===0) this.dataset[camel(k.slice(5))]=String(v); }
  getAttribute(k){ return this.attrs[k]!==undefined?this.attrs[k]:null; }
  hasAttribute(k){ return this.attrs[k]!==undefined; }
  removeAttribute(k){ delete this.attrs[k]; if(k==='hidden') this.hidden = false; }
  get innerHTML(){ return this._html; }
  set innerHTML(v){ this._html=String(v); this.children=[]; if(this._html) PARSER.parseInto(this._html,this); document._fireMut(this); }
  /* 真实浏览器的 textContent 会把所有后代的文本拼起来，
     注入脚本靠 summary.textContent 取章节名，这里必须照做 */
  /* 真实浏览器里 textarea 的 value 初值就是标签之间的文本，
     假 DOM 原来 value 恒为 ''，导致「保存后重绘有没有回填」这类检查必然失败。
     没被赋过值的 textarea 回落到 textContent，赋值过就以赋的为准。 */
  get value(){ return this._valueSet ? this._value : (this.tagName === 'TEXTAREA' ? this.textContent : ''); }
  set value(v){ this._valueSet = true; this._value = String(v); }
  get textContent(){
    if(this.children.length || this._html) return stripTags(this._html || '') + this.children.map(c=>c.textContent).join('');
    return this._text || '';
  }
  set textContent(v){ this._text=String(v); this._html=''; this.children=[]; }
  get innerText(){ return this.textContent; }
  appendChild(c){ c.parentNode=this; this.children.push(c); document._fireMut(this); return c; }
  removeChild(c){ const i=this.children.indexOf(c); if(i>=0)this.children.splice(i,1); return c; }
  insertBefore(c,ref){ c.parentNode=this; const i=this.children.indexOf(ref);
    if(i<0) this.children.push(c); else this.children.splice(i,0,c); return c; }
  remove(){ if(this.parentNode) this.parentNode.removeChild(this); }
  get nextSibling(){ if(!this.parentNode) return null; const i=this.parentNode.children.indexOf(this);
    return this.parentNode.children[i+1]||null; }
  get nextElementSibling(){ return this.nextSibling; }
  get firstChild(){ return this.children[0]||null; }
  get firstElementChild(){ return this.children[0]||null; }
  closest(sel){ let n=this; while(n){ if(match(n,sel)) return n; n=n.parentNode; } return null; }
  contains(n){ let x=n; while(x){ if(x===this) return true; x=x.parentNode; } return false; }
  get tagNameUpper(){ return String(this.tagName).toUpperCase(); }
  matches(sel){ return match(this,sel); }
  querySelector(sel){ const out=[]; walk(this,n=>{ if(n!==this&&match(n,sel)) out.push(n); }); return out[0]||null; }
  querySelectorAll(sel){ const out=[]; walk(this,n=>{ if(n!==this&&match(n,sel)) out.push(n); }); return out; }
  addEventListener(t,f){ (this.listeners[t]=this.listeners[t]||[]).push(f); }
  removeEventListener(){}
  /* 真实浏览器里 click 会往上冒泡，事件委托全靠这个。
     假 DOM 必须自己也冒泡，否则 document 上的委托永远收不到。 */
  dispatchEvent(ev){
    ev.target = ev.target || this;
    let stopped = false;
    ev.stopPropagation = function(){ stopped = true; };
    ev.preventDefault = ev.preventDefault || function(){};
    let n = this;
    while(n && !stopped){
      (n.listeners && n.listeners[ev.type] ? n.listeners[ev.type] : []).forEach(f=>f(ev));
      n = n.parentNode;
    }
    return true;
  }
  click(){ this.dispatchEvent({type:'click',target:this,currentTarget:this,key:''}); }
  focus(){} blur(){}
  get scrollHeight(){ return 100; }
  set scrollTop(v){}
  get scrollTop(){ return 0; }
  get datasetLast(){ return this.dataset; }
  /* canvas 相关：返回一个记录调用的空 2D 上下文，用于验证绘图代码不抛错 */
  getContext(type){
    if(String(this.tagName) !== 'CANVAS') return null;
    if(this._ctx) return this._ctx;
    const store = { fillStyle:'#000', strokeStyle:'#000', lineWidth:1, globalAlpha:1, font:'10px sans-serif', textAlign:'left', textBaseline:'alphabetic', lineCap:'butt', lineJoin:'miter' };
    this._ctx = new Proxy(store, { get(t,k){ if(k in t) return t[k];
      if(k==='canvas') return this;
      if(k==='measureText') return ()=>({width:10});
      if(k==='createLinearGradient') return ()=>({addColorStop(){}});
      return ()=>undefined; }, set(t,k,v){ t[k]=v; return true; } });
    return this._ctx;
    const noop = () => {};
    return { canvas:this, save:noop, restore:noop, beginPath:noop, closePath:noop, moveTo:noop,
      lineTo:noop, stroke:noop, fill:noop, arc:noop, rect:noop, fillRect:noop, clearRect:noop,
      strokeRect:noop, fillText:noop, strokeText:noop, setLineDash:noop, translate:noop,
      scale:noop, rotate:noop, quadraticCurveTo:noop, bezierCurveTo:noop, ellipse:noop,
      measureText:()=>({width:10}), createLinearGradient:()=>({addColorStop:noop}),
      set fillStyle(v){}, get fillStyle(){ return '#000'; },
      set strokeStyle(v){}, get strokeStyle(){ return '#000'; },
      set lineWidth(v){}, get lineWidth(){ return 1; },
      set globalAlpha(v){}, get globalAlpha(){ return 1; },
      set font(v){}, get font(){ return '10px sans-serif'; },
      set textAlign(v){}, get textAlign(){ return 'left'; },
      set textBaseline(v){}, get textBaseline(){ return 'alphabetic'; },
      set lineCap(v){}, set lineJoin(v){}, set shadowBlur(v){}, set shadowColor(v){} };
  }
  get width(){ return this._w || 600; } set width(v){ this._w = v; }
  get height(){ return this._h || 400; } set height(v){ this._h = v; }
  getBoundingClientRect(){ return {left:0, top:0, width:this.width||600, height:this.height||400, right:600, bottom:400}; }
}
function stripTags(h){ return String(h).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(); }
function walk(node, fn){ fn(node); node.children.forEach(c=>walk(c,fn)); }

/* 选择器：只支持本工程用到的几种 —— #id / .cls / tag / [attr="v"] 及其组合（空格为后代） */
function match(el, sel){
  sel = String(sel).trim();
  if(sel.includes(',')) return sel.split(',').some(s=>match(el,s));
  const parts = sel.split(/\s+/).filter(Boolean);
  if(parts.length === 1) return matchCompound(el, parts[0]);
  // 后代选择器：最后一个必须匹配自身，其余在祖先里找
  const last = parts[parts.length-1];
  if(!matchCompound(el,last)) return false;
  let n = el.parentNode, i = parts.length-2;
  while(n && i >= 0){ if(matchCompound(n,parts[i])) i--; n = n.parentNode; }
  return i < 0;
}
function matchCompound(el, s){
  const m = s.match(/^([a-zA-Z][\w-]*)?((?:[#.\[][^#.\[]*)*)$/);
  if(!m) return false;
  if(m[1] && el.tagName !== m[1].toUpperCase()) return false;
  const rest = m[2]||'';
  const re = /([#.])([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g;
  let r;
  while((r = re.exec(rest))){
    if(r[1]==='#'){ if((el.attrs.id||'') !== r[2]) return false; }
    else if(r[1]==='.'){ if(!el._cls.has(r[2])) return false; }
    else {
      const name = r[3];
      const val = r[4];
      const dv = name.startsWith('data-') ? el.dataset[camel(name.slice(5))] : el.attrs[name];
      if(val === undefined){ if(dv === undefined && el.attrs[name] === undefined) return false; }
      else if(String(dv) !== val) return false;
    }
  }
  return true;
}
function camel(s){ return s.replace(/-([a-z])/g, (_,c)=>c.toUpperCase()); }

/* ---------- 极简 HTML 解析：够解析本工程的静态片段 ---------- */
const PARSER = {
  parseInto(html, parent){
    const stack = [parent];
    const re = /<\/?([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g;
    let m;
    while((m = re.exec(html))){
      if(m[4] !== undefined){
        const txt = m[4];
        if(txt.trim()) stack[stack.length-1]._text = (stack[stack.length-1]._text||'') + txt;
        continue;
      }
      const tag = m[1].toLowerCase(), attrs = m[2]||'', selfClose = m[3]==='/';
      const VOID = ['br','img','input','meta','link','hr','source','area','base','col','embed','track','wbr'];
      if(m[0][1] === '/'){
        for(let i = stack.length-1; i > 0; i--){ if(stack[i].tagName === tag.toUpperCase()){ stack.length = i; break; } }
        continue;
      }
      const el = new El(tag);
      const ar = /([\w-]+)(?:="([^"]*)")?/g; let a;
      while((a = ar.exec(attrs))){ if(!a[1]) continue; el.setAttribute(a[1], a[2]===undefined?'':a[2]); }
      stack[stack.length-1].appendChild(el);
      if(!selfClose && !VOID.includes(tag)) stack.push(el);
    }
  }
};

function serialize(node){
  let out = '';
  walk(node, n => { if(n._html) out += n._html; out += (n._text||''); });
  return out;
}
/* ---------- 全局环境 ---------- */
const document = new El('document');
document.documentElement = new El('html');
document.body = new El('body');
document.head = new El('head');
document.createElement = t => new El(t);
document.createTextNode = t => { const e = new El('#text'); e.textContent = t; return e; };
document.getElementById = id => document.querySelector('#'+id);
document.querySelector = sel => document.documentElement.querySelector(sel);
document.querySelectorAll = sel => document.documentElement.querySelectorAll(sel);
document.addEventListener = (t,f) => document.body.addEventListener(t,f);
document.readyState = 'complete';
document.dispatchEvent = ev => document.body.dispatchEvent(ev);

const store = {};
const localStorage = { getItem:k=>store[k]===undefined?null:store[k], setItem:(k,v)=>{store[k]=String(v)},
  removeItem:k=>{delete store[k]}, clear:()=>{Object.keys(store).forEach(k=>delete store[k])} };

const location = { hash:'', protocol:'file:', href:'file:///index.html', origin:'null',
  host:'', hostname:'', pathname:'/index.html', search:'' };
const timers = [];
const sandbox = {
  console, localStorage, location, document,
  navigator: { userAgent:'node-smoke', clipboard:null, serviceWorker:undefined },
  window: null,
  setTimeout: (f,ms)=>{ timers.push({f,ms,type:'timeout'}); return timers.length; },
  clearTimeout: id=>{ if(timers[id-1]) timers[id-1].cancelled=true; },
  setInterval: (f,ms)=>{ timers.push({f,ms,type:'interval'}); return timers.length; },
  clearInterval: id=>{ if(timers[id-1]) timers[id-1].cancelled=true; },
  fetch: ()=>{},
  alert: m=>{ throw new Error('alert() 被调用：' + m); },
  confirm: ()=>true,
  MutationObserver: class {
    constructor(cb){ this.cb = cb; this.targets = []; (document._mos = document._mos || []).push(this); }
    observe(el, opt){ this.targets.push({el:el, opt:opt||{}}); }
    disconnect(){ this.targets = []; }
  },
  Response: class { constructor(b,o){ this.body=b; this.headers=(o||{}).headers||{}; } },
  Date, Math, JSON, Set, Map, Promise, Number, String, Object, Array, RegExp, Error, isNaN, parseInt, parseFloat,
  requestAnimationFrame: f=>{ f(); return 1; },
  matchMedia: ()=>({matches:false, addEventListener(){}, addListener(){}}),
  /* 真实浏览器的 replaceState 会改地址栏但**不触发** hashchange，
     假 DOM 也照这个来，否则页签同步的逻辑测不出来 */
  history: {
    replaceState(st, title, url){ if(typeof url === 'string' && url.indexOf('#') >= 0) location.hash = url.slice(url.indexOf('#')); },
    pushState(st, title, url){ if(typeof url === 'string' && url.indexOf('#') >= 0) location.hash = url.slice(url.indexOf('#')); }
  },
  localStorage2: null,
  addEventListener: (t,f)=>{ (sandbox.__win_ev[t]=sandbox.__win_ev[t]||[]).push(f); },
  removeEventListener: ()=>{},
  dispatchEvent: ()=>{},
  __win_ev: {},
  innerWidth: 1200, innerHeight: 800,
  scrollY: 0, scrollTo: ()=>{},
  devicePixelRatio: 1,
  getComputedStyle: ()=>({ getPropertyValue:()=>'' }),
  /* 导出备份会用到 Blob + URL.createObjectURL，假环境里给个最小实现，
     方便测试直接读出导出的 JSON 文本 */
  Blob: class { constructor(parts,o){ this._parts=parts||[]; this.type=(o&&o.type)||''; }
    text(){ return Promise.resolve(this._parts.map(p=>typeof p==='string'?p:String(p)).join('')); } },
  URL: { _last:null,
    createObjectURL(b){ this._last=b; return 'blob:mock/1'; },
    revokeObjectURL(){ /* noop */ } },
  /* 导入备份走 FileReader，假环境同步回调，测试里不用等异步 */
  FileReader: class { readAsText(f){ this.result = f && f._text !== undefined ? f._text : ''; this.onload && this.onload({target:this}); } },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
sandbox.document.defaultView = sandbox;

/* 让 document.dispatchEvent('DOMContentLoaded') 之类的能跑 */
/* document 上的 DOMContentLoaded 监听是登记在 document.body 上的（见上面的 addEventListener），
   但实时事件（如 load）又走 __win_ev。两边都要触发，否则 #view 的后置注入脚本收不到 DOMContentLoaded。 */
document.dispatchEvent = ev => {
  document.body.dispatchEvent(ev);
  (sandbox.__win_ev[ev.type]||[]).forEach(f=>f(ev));
};

/* 假 DOM 里变更也要通知 MutationObserver：#view 的内联脚本靠它做后置注入。
   同步回调（真实浏览器是异步批处理），测试里更好预测。 */
document._fireMut = function(node){
  const mos = document._mos || [];
  const inside = (n,p)=>{ while(n){ if(n===p) return true; n=n.parentNode; } return false; };
  for(const mo of mos){
    for(const t of mo.targets){
      const opt = t.opt || {};
      if(opt.childList && (node === t.el || (opt.subtree && inside(node, t.el)))){
        try{ mo.cb([{type:'childList'}]); }catch(e){ console.error('MutationObserver 回调抛错：', e.message); }
        break;
      }
    }
  }
};

const ctx = vm.createContext(sandbox);


/* 把 index.html 的静态结构装进来，再按顺序求值所有本地脚本，最后返回环境句柄 */
function boot(){
  const indexHtml = fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
  /* head 里的 meta（app-version / description / theme-color）也要装进来，
     否则 update.js 读不到当前版本，检查更新的测验就没法做。 */
  const headStart = indexHtml.indexOf('<head>');
  const headEnd = indexHtml.indexOf('</head>');
  if(headStart >= 0 && headEnd > headStart){
    document.head.innerHTML = indexHtml.slice(headStart + 6, headEnd);
    document.documentElement.appendChild(document.head);
  }

  const bodyStart = indexHtml.indexOf('<body>');
  const bodyEnd = indexHtml.indexOf('</body>');
  const bodyHtml = indexHtml.slice(bodyStart + 6, bodyEnd).replace(/<script[\s\S]*?<\/script>/g,'');
  document.body.innerHTML = bodyHtml;
  document.documentElement.appendChild(document.body);

  const ctx = vm.createContext(sandbox);
  const scripts = [...indexHtml.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)]
    .map(m=>m[1]).filter(s=>!s.startsWith('http'));
  for(const s of scripts){
    const p = path.join(ROOT, s.split('?')[0]);
    if(!fs.existsSync(p)) throw new Error('缺文件：' + s);
    vm.runInContext(fs.readFileSync(p,'utf8'), ctx, {filename:s});
  }
  document.dispatchEvent({type:'DOMContentLoaded'});
  (sandbox.__win_ev['load']||[]).forEach(f=>f({type:'load'}));

  function drain(){ let guard=0;
    while(timers.some(t=>t.type==='timeout'&&!t.cancelled&&!t.done) && guard++<80){
      const t = timers.find(x=>x.type==='timeout'&&!x.cancelled&&!x.done); if(!t) break;
      t.done = true; t.f(); } }  function flushIntervals(){ const live = timers.filter(t=>t.type==='interval'&&!t.cancelled);
    live.forEach(t=>{ try{ t.f(); }catch(e){} }); }
  const view = document.getElementById('view');
  const click = (el)=>{ el.click(); drain(); };
  function q(sel){ return document.querySelector(sel); }
  return { ctx, sandbox, document, location, timers, drain, flushIntervals, view, click, q,
           serialize, walk, localStorage };
}
module.exports = { boot, ROOT };
