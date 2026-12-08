const fs=require('fs'),path=require('path'),vm=require('vm');
const src=fs.readFileSync('升本工坊-v3.0.0/js/data-en.js','utf8');
const ctx={window:{}};
vm.createContext(ctx);
vm.runInContext(src.replace(/^var\s+EN_DATA/,'window.EN_DATA'),ctx);
const d=ctx.window.EN_DATA;
const ids=d.words.map(w=>w.id);
const have=new Set();
fs.readdirSync('_gen/out').filter(f=>f.endsWith('.json')).forEach(f=>{
  try{const o=JSON.parse(fs.readFileSync(path.join('_gen/out',f),'utf8'));
    Object.keys(o).forEach(k=>{const v=o[k]; if(v&&Array.isArray(v.sents)&&Array.isArray(v.qs)&&v.sents.length&&v.qs.length)have.add(k);});
  }catch(e){}
});
const missing=ids.filter(i=>!have.has(i));
console.log('words total',ids.length,'covered',ids.filter(i=>have.has(i)).length,'missing',missing.length,'first missing',missing[0]);
