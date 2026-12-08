process.env.ZSB_SITE='升本工坊-v3.0.0';
const { boot } = require('./_harness');
const { sandbox, document, location, drain } = boot();
const view = document.getElementById('view');
function go(h){ location.hash=h; sandbox.ZSB.render(); drain(); }
const W=sandbox.window;
const ENX=W.EN_EX||{};
const words=Object.keys(ENX.words||{});
const counts={};
words.forEach(k=>{ const n=(ENX.words[k].sents||[]).length; counts[n]=(counts[n]||0)+1; });
console.log('sents count dist:', JSON.stringify(counts));
const qcounts={};
words.forEach(k=>{ const n=(ENX.words[k].qs||[]).length; qcounts[n]=(qcounts[n]||0)+1; });
console.log('qs count dist:', JSON.stringify(qcounts));
go('#/words');
console.log('words page classes:', [...new Set([...view.querySelectorAll('*')].map(e=>e.className).filter(c=>typeof c==='string'&&c))].slice(0,25).join(' | '));
console.log('words html len', view.innerHTML.length);
console.log(view.innerHTML.slice(0,600));
