const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-quiz.js','data-quiz2.js','data-exam.js','data-pro.js'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f}));
const W=ctx.window;
function tally(arr,sub){const d={};(arr||[]).filter(q=>q.sub===sub).forEach(q=>{const k=q.ch||'?';d[k]=(d[k]||0)+1;});return d;}
console.log('计算机客观题按章:');
const c=tally(W.QUIZ_DATA,'cs'), c2=tally(W.QUIZ2_DATA,'cs');
Object.keys(c).forEach(k=>console.log('  '+k+'  '+(c[k]+(c2[k]||0))));
console.log('\n套卷题目数:');
(W.EXAM_DATA||[]).forEach(e=>console.log('  ['+e.sub+'] '+(e.name||'')+'  '+((e.qs||[]).length)+' 题'));
