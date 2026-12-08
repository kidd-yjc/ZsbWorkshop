const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-quiz.js','data-quiz2.js'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f}));
const W=ctx.window;const all=(W.QUIZ_DATA||[]).concat(W.QUIZ2_DATA||[]);
['x12','x10','x11','y11'].forEach(id=>{const q=all.find(x=>x.id===id); if(q) console.log(id+': '+q.q+'  ||  '+JSON.stringify(q.opts));});
