const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-math.js','data-mathtype.js','data-example.js','data-cs.js','data-pro.js','data-quiz.js','data-quiz2.js','data-exam.js','data-extra.js','data-read.js','data-en.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f});}catch(e){console.log('skip '+f+' '+e.message.slice(0,70));}
});
const W=ctx.window;
const M=W.MATH_DATA;
console.log('formulas 类型 '+(Array.isArray(M.formulas)?'数组 '+M.formulas.length:'对象 '+Object.keys(M.formulas).join(',')));
const fk=Array.isArray(M.formulas)?null:Object.keys(M.formulas);
if(fk) fk.slice(0,20).forEach(k=>{
  const v=M.formulas[k];
  console.log('  '+k+' : '+(Array.isArray(v)?('数组 '+v.length+'  首条 '+JSON.stringify(v[0]).slice(0,120)):typeof v));
});
const T=W.MATH_TYPE.types;
console.log('\nMATH_TYPE.types '+(Array.isArray(T)?'数组 '+T.length:'对象 '+Object.keys(T).join(',')));
if(!Array.isArray(T)) Object.keys(T).forEach(k=>console.log('  '+k+' : '+(Array.isArray(T[k])?'数组 '+T[k].length:typeof T[k])));
console.log('\nMATH_EX 每章例/题:');
Object.keys(W.MATH_EX).forEach(k=>{
  const c=W.MATH_EX[k];
  console.log('  '+k+' : '+(Array.isArray(c)?('数组 '+c.length+' 字段 '+(c[0]?Object.keys(c[0]).join('/'):'')):'对象 '+Object.keys(c).join(',')));
});
console.log('\n数学题按 ch:');
const mc={};
(W.QUIZ_DATA||[]).filter(q=>q.sub==='math').forEach(q=>{mc[q.ch||'?']=(mc[q.ch||'?']||0)+1;});
(W.QUIZ2_DATA||[]).filter(q=>q.sub==='math').forEach(q=>{mc[q.ch||'?']=(mc[q.ch||'?']||0)+1;});
Object.keys(mc).forEach(k=>console.log('  '+k+' '+mc[k]));
