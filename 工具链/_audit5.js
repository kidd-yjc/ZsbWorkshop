const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-pro.js','data-exam.js','data-read.js','data-en.js','data-quiz.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f});}catch(e){console.log('skip '+f+' '+e.message.slice(0,70));}
});
const W=ctx.window;
const P=W.PRO_DATA||{};
console.log('PRO_DATA 键: '+Object.keys(P).join(','));
Object.keys(P).forEach(k=>{
  const v=P[k];
  if(Array.isArray(v)){console.log('  '+k+' 数组 '+v.length+' 字段 '+(v[0]?Object.keys(v[0]).join('/'):''));
    const t={};v.forEach(x=>{t[x.type||x.kind||'?']=(t[x.type||x.kind||'?']||0)+1;});console.log('     类型分布 '+JSON.stringify(t));}
  else console.log('  '+k+' '+typeof v);
});
console.log('\nEXAM_DATA 9 条: ');
W.EXAM_DATA.forEach(e=>console.log('  ['+(e.sub||'')+'] '+(e.name||e.title||'')+'  题'+(e.qs?e.qs.length:(Array.isArray(e)?e.length:0))));
console.log('\nREAD_DATA passages '+((W.READ_DATA&&W.READ_DATA.passages||[]).length));
const en=(W.QUIZ_DATA||[]).filter(q=>q.sub==='en');
const et={};en.forEach(q=>{et[q.type||q.kind||q.ch||'?']=(et[q.type||q.kind||q.ch||'?']||0)+1;});
console.log('\n英语题按 type/ch:');Object.keys(et).slice(0,40).forEach(k=>console.log('   '+k+' '+et[k]));
