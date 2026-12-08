const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
fs.readdirSync(path.join(SITE,'js')).filter(f=>f.startsWith('data-')).forEach(f=>{
  try{vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f});}catch(e){console.log('skip '+f+' '+e.message.slice(0,60));}
});
const W=ctx.window;
Object.keys(W).filter(k=>/^[A-Z_0-9]+$/.test(k)).forEach(k=>{
  const v=W[k];
  console.log(k+' : '+(Array.isArray(v)?('数组 '+v.length):(typeof v==='object'&&v?('对象 '+Object.keys(v).slice(0,8).join('|')):(typeof v))));
});
const M=W.MATH_DATA;
if(M&&M.chapters&&M.chapters[0]){console.log('\n章节字段: '+Object.keys(M.chapters[0]).join(','));
 console.log('第一章节选: '+JSON.stringify(M.chapters[0]).slice(0,600));}
