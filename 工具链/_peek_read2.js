const fs=require('fs'),vm=require('vm'),path=require('path');
const ROOT=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console,localStorage:{getItem:()=>null,setItem:()=>{}}};ctx.window.window=ctx.window;ctx.window.localStorage=ctx.localStorage;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,'js','data-read.js'),'utf8'),ctx,{filename:'data-read.js'});
const P=ctx.window.READ_DATA.passages;
P.forEach(p=>{
  const b=p.blanks||[];
  console.log((p.title||p.id).padEnd(18),'qs '+(p.qs||[]).length,'blanks '+b.length, b.length?('keys '+Object.keys(b[0]).join(',')):'');
});
const nb=P.find(p=>(p.blanks||[]).length);
console.log('blank sample', JSON.stringify(nb.blanks[0]).slice(0,300));
