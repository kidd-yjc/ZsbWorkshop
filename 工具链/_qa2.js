// 严格质检：结构性错误 + 例句里是否真的用到了这个词
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir='_gen/out';
const ctx={window:{}}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('升本工坊-v3.0.0/js/data-en.js','utf8'),ctx);
const EN=ctx.window.EN_DATA; const words=EN.words;
const meta={}; (Array.isArray(words)?words:Object.values(words)).forEach(w=>{meta[w.id]=w;});
const files=fs.readdirSync(dir).filter(f=>/^(words_p\d+|gold|g\d+)\.json$/.test(f)).sort();
let tot=0; const hard=[],soft=[];
function stem(w){return String(w||'').toLowerCase().replace(/[^a-z]/g,'');}
for(const f of files){
  const d=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const [id,v] of Object.entries(d)){
    tot++;
    if(!v.sents||v.sents.length!==4) hard.push(`${f}/${id} sents=${v.sents&&v.sents.length}`);
    if(!v.qs||v.qs.length!==4) hard.push(`${f}/${id} qs=${v.qs&&v.qs.length}`);
    (v.qs||[]).forEach((q,i)=>{
      if(!Array.isArray(q.opts)||q.opts.length!==4) hard.push(`${f}/${id} q${i} opts`);
      else if(new Set(q.opts.map(x=>String(x).trim().toLowerCase())).size!==4) hard.push(`${f}/${id} q${i} dup`);
      if(typeof q.ans!=='number'||q.ans<0||q.ans>3) hard.push(`${f}/${id} q${i} ans`);
      if(!q.why||q.why.length<12) soft.push(`${f}/${id} q${i} why`);
      if(!q.q) hard.push(`${f}/${id} q${i} empty`);
    });
    const w=meta[id]; const base=stem(w&&w.w);
    (v.sents||[]).forEach((s,i)=>{
      if(!s.en||!s.cn) hard.push(`${f}/${id} s${i} missing`);
      else{
        const t=stem(s.en);
        if(base && base.length>2 && t.indexOf(base.slice(0,Math.max(4,base.length-2)))<0) soft.push(`${f}/${id} s${i} 未用到 ${w.w}`);
      }
    });
  }
}
console.log('files',files.length,'words',tot);
console.log('hard',hard.length); hard.slice(0,20).forEach(x=>console.log('  H',x));
console.log('soft',soft.length); soft.slice(0,20).forEach(x=>console.log('  S',x));
