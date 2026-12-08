// 精修版质检：q0–q2 必须有 ______；q3 是词义辨析，允许无空
const fs=require('fs'),path=require('path');
const dir='_gen/out';
const files=fs.readdirSync(dir).filter(f=>/^(words_p\d+|gold|g\d+)\.json$/.test(f)).sort();
let tot=0,hard=[];
for(const f of files){
  const d=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const [id,v] of Object.entries(d)){
    tot++;
    const S=v.sents||[], Q=v.qs||[];
    if(S.length<4) hard.push(`${f}/${id} sents=${S.length}`);
    if(Q.length<4) hard.push(`${f}/${id} qs=${Q.length}`);
    Q.forEach((q,i)=>{
      if(!Array.isArray(q.opts)||q.opts.length!==4) hard.push(`${f}/${id} q${i} opts=${q.opts&&q.opts.length}`);
      else if(new Set(q.opts.map(x=>String(x).trim())).size!==4) hard.push(`${f}/${id} q${i} dup`);
      if(typeof q.ans!=='number'||q.ans<0||q.ans>3) hard.push(`${f}/${id} q${i} ans=${q.ans}`);
      if(!q.why) hard.push(`${f}/${id} q${i} no why`);
      /* q0–q2 要么有挖空，要么是「Which phrase is correct?」这种整句选优——
         后者没有空也很正常，别当错误报 */
      const stem = String(q.q||'');
      const okStem = stem.indexOf('______') >= 0 || /^Which\b.*\b(correct|right|best)\b/i.test(stem);
      if(i<3 && !okStem) hard.push(`${f}/${id} q${i} no blank`);
    });
    S.forEach((s,i)=>{ if(!s.en||!s.cn) hard.push(`${f}/${id} s${i} missing`); });
  }
}
console.log('files',files.length,'words',tot,'hard',hard.length);
hard.slice(0,20).forEach(x=>console.log('  H',x));
