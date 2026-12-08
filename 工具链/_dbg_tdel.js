process.env.ZSB_SITE='升本工坊-v3.0.0';
const { boot } = require('./_harness');
const { sandbox, document, location, drain } = boot();
const view = document.getElementById('view');
function go(h){ location.hash=h; sandbox.ZSB.render(); drain(); }
go('#/focus');
const t = view.querySelector('[data-act="tcustom-toggle"]'); if(t){t.click();drain();}
const f = view.querySelector('#tc-form');
f.querySelector('#tc-min').value='50';
f.dispatchEvent({type:'submit',target:f}); drain();
console.log('after add chips=', view.querySelectorAll('.custom-chip').length);
console.log('timer.custom=', JSON.stringify(sandbox.ZSB && sandbox.ZSB.timer ? sandbox.ZSB.timer.custom : 'n/a'));
const del = view.querySelector('[data-act="tdel"]');
console.log('del exists', !!del, 'dataset.m=', del && del.dataset && del.dataset.m, 'attr=', del && del.getAttribute('data-m'));
del.click(); drain();
console.log('after del chips=', view.querySelectorAll('.custom-chip').length);
console.log('ls=', sandbox.localStorage.getItem('zsb-timer'));
console.log('html has chip?', /custom-chip/.test(view.innerHTML));
