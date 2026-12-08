const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-example.js','data-extra.js'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f}));
const W=ctx.window;
console.log('EXAMPLE_DATA 条数 '+W.EXAMPLE_DATA.length);
const by={};W.EXAMPLE_DATA.forEach(e=>{const k=e.sub+'/'+(e.k||'?');by[k]=(by[k]||0)+1;});
Object.keys(by).sort().forEach(k=>console.log('  '+k+'  '+by[k]));
console.log('\nMATH_EX 章数 '+Object.keys(W.MATH_EX||{}).join(','));
