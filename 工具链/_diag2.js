const fs=require('fs'),vm=require('vm'),path=require('path');
const ROOT=path.join(__dirname,'..','升本工坊-v3.5.0');
const index=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const list=[...index.matchAll(/src="js\/([\w-]+\.js)\?v=/g)].map(m=>m[1]).filter(f=>f.startsWith('data-'));
const ctx={window:{},console,localStorage:{getItem:()=>null,setItem:()=>{}}};ctx.window.window=ctx.window;ctx.window.localStorage=ctx.localStorage;vm.createContext(ctx);
list.forEach(f=>vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f),'utf8'),ctx,{filename:f}));
const ET=ctx.window.EN_TYPE;
for(const k of ['cloze','seven','bank','dialog']){
  const a=ET[k]||[]; const o=a[0]||{};
  console.log(k,'keys',Object.keys(o).join(','),'blanks',a.map(x=>(x.blanks||[]).length).join('/'));
  if(o.blanks&&o.blanks[0]) console.log('   blank0keys',Object.keys(o.blanks[0]).join(','),'opts',(o.blanks[0].opts||[]).length);
}
