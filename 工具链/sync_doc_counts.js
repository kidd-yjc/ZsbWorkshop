/* 用 data-extra.js 的真实规模去校正文档里的数字。
   用法：node _tools/sync_doc_counts.js [--write]
   不加 --write 只打印将要改的地方。 */
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..');
const SITE=path.join(ROOT,'升本工坊-v3.0.0');
const ctx={window:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SITE,'js/data-extra.js'),'utf8'),ctx);
const EX=ctx.window.EN_EX||{}, MATH=ctx.window.MATH_EX||{}, CS=ctx.window.CS_EX||{};
const W=EX.words||{}, G=EX.grammar||{};
const nW=Object.keys(W).length;
const nS=Object.values(W).reduce((s,v)=>s+(v.sents||[]).length,0);
const nQ=Object.values(W).reduce((s,v)=>s+(v.qs||[]).length,0);
const nG=Object.keys(G).length;
const nGS=Object.values(G).reduce((s,v)=>s+(v.examples||[]).length,0);
const nGQ=Object.values(G).reduce((s,v)=>s+(v.qs||[]).length,0);
const nM=Object.keys(MATH).length, nMq=Object.values(MATH).reduce((s,v)=>s+v.length,0);
const nC=Object.keys(CS).length, nCq=Object.values(CS).reduce((s,v)=>s+v.length,0);
console.log({nW,nS,nQ,nG,nGS,nGQ,nM,nMq,nC,nCq});
const stats={nW,nS,nQ,nG,nGS,nGQ,nM,nMq,nC,nCq};
module.exports=stats;
if(process.argv.includes('--write')) fs.writeFileSync(path.join(ROOT,'_tools/_doc_counts.json'),JSON.stringify(stats,null,1));
