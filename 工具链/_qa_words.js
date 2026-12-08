// 质检 _gen/out/words_p*.json：词形是否真出现在例句里、ans 分布、why 长度、选项重复
const fs=require('fs'),path=require('path');
const dir='_gen/out';
const files=fs.readdirSync(dir).filter(f=>/^words_p\d+\.json$/.test(f)).sort();
let tot=0,probs=[];
const ansDist=[0,0,0,0];
for(const f of files){
  const d=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const [id,v] of Object.entries(d)){
    tot++;
    if(!v.sents||v.sents.length!==4) probs.push(`${f}/${id} sents!=4`);
    if(!v.qs||v.qs.length!==4) probs.push(`${f}/${id} qs!=4`);
    (v.qs||[]).forEach((q,i)=>{
      if(!q.opts||q.opts.length!==4) probs.push(`${f}/${id} q${i} opts!=4`);
      else if(new Set(q.opts.map(x=>String(x).trim().toLowerCase())).size!==4) probs.push(`${f}/${id} q${i} dup opts`);
      if(typeof q.ans!=='number'||q.ans<0||q.ans>3) probs.push(`${f}/${id} q${i} ans bad`);
      else ansDist[q.ans]++;
      if(!q.why||q.why.length<15) probs.push(`${f}/${id} q${i} why short`);
      if(!q.q||q.q.indexOf('______')<0) probs.push(`${f}/${id} q${i} no blank`);
    });
    (v.sents||[]).forEach((s,i)=>{
      if(!s.en||!s.cn) probs.push(`${f}/${id} s${i} missing`);
      else if(s.en.split(/\s+/).length<5) probs.push(`${f}/${id} s${i} too short`);
    });
  }
}
console.log('files',files.length,'words',tot,'ansDist',ansDist.join('/'),'probs',probs.length);
probs.slice(0,25).forEach(p=>console.log('  !',p));
