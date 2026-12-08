const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-math.js','data-mathtype.js','data-cs.js','data-pro.js','data-exam.js','data-read.js','data-en.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f});}catch(e){console.log('skip '+f+' '+e.message.slice(0,70));}
});
const W=ctx.window, M=W.MATH_DATA;
console.log('--- 公式卡字段: '+Object.keys(M.formulas[0]).join('/'));
const fc={};M.formulas.forEach(f=>{const k=f.ch||f.chapter||f.m||'?';fc[k]=(fc[k]||0)+1;});
console.log('--- 公式卡按章:');Object.keys(fc).forEach(k=>console.log('   '+k+'  '+fc[k]));
const T=W.MATH_TYPE.types;
console.log('\n--- 题型卡字段: '+Object.keys(T[0]).join('/'));
const tc={};T.forEach(t=>{const k=t.ch||t.chapter||'?';tc[k]=(tc[k]||0)+1;});
console.log('--- 题型卡按章:');Object.keys(tc).forEach(k=>console.log('   '+k+'  '+tc[k]));
console.log('\n--- 计算机考点清单:');
(W.CS_DATA||[]).forEach(c=>console.log('   ['+c.ch.slice(0,6)+'] '+c.title+'  要点'+(c.points||[]).length));
