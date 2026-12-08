const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SITE,'js','data-en.js'),'utf8'),ctx,{filename:'en'});
const E=ctx.window.EN_DATA;
console.log('grammar 字段: '+Object.keys(E.grammar[0]).join('/'));
E.grammar.forEach(g=>console.log('  '+JSON.stringify(g).slice(0,60)));
console.log('\npatterns 字段: '+Object.keys(E.patterns[0]).join('/'));
console.log('  示例 '+JSON.stringify(E.patterns[0]).slice(0,100));
