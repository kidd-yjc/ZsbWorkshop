const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-cs.js','data-quiz.js','data-quiz2.js','data-cs2.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f});}
  catch(e){console.log('!! '+f+' '+e.message);}
});
const W=ctx.window;
console.log('CS_DATA '+W.CS_DATA.length);
const by={};W.CS_DATA.forEach(c=>by[c.ch]=(by[c.ch]||0)+1);
Object.keys(by).forEach(k=>console.log('  '+k+' '+by[k]));
const Q=W.QUIZ_DATA.filter(q=>q.sub==='cs');console.log('计算机题 '+Q.length);
const c2={};Q.forEach(q=>c2[q.ch]=(c2[q.ch]||0)+1);Object.keys(c2).forEach(k=>console.log('  题·'+k+' '+c2[k]));
// 校验：id 唯一、ans 合法、opts 4 项
const ids={},bad=[];
W.QUIZ_DATA.forEach(q=>{ if(ids[q.id])bad.push('dup '+q.id); ids[q.id]=1;
  if(!q.opts||q.opts.length!==4)bad.push('opts '+q.id);
  if(typeof q.ans!=='number'||q.ans<0||q.ans>3)bad.push('ans '+q.id);
  if(!q.exp||!q.q)bad.push('field '+q.id);});
console.log(bad.length?('问题: '+bad.slice(0,10).join(', ')):'题库字段全合法');
