const fs=require('fs'),vm=require('vm'),path=require('path');
const SITE=path.join(__dirname,'..','升本工坊-v3.5.0');
const ctx={window:{},console};ctx.window.window=ctx.window;vm.createContext(ctx);
['data-quiz.js','data-quiz2.js'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(SITE,'js',f),'utf8'),ctx,{filename:f}));
const W=ctx.window;
const std=['一、函数、极限与连续','二、一元函数微分学','三、导数的应用','四、不定积分','五、定积分及其应用','六、微分方程','七、向量代数与空间解析几何','八、多元函数微分学','九、二重积分','十、无穷级数','十一、行列式','十二、矩阵','十三、向量组的线性相关性','十四、线性方程组'];
const all=(W.QUIZ_DATA||[]).concat(W.QUIZ2_DATA||[]);
all.filter(q=>q.sub==='math'&&std.indexOf(q.ch)<0).forEach(q=>console.log(q.id+' ['+q.ch+'] '+q.q.slice(0,60)));
