/* ===== 可选：PHP 后端云同步 =====
   不配置也能用，本站默认全部存在浏览器 localStorage。
   只有在 PHP 环境里（php -S 或装 XAMPP/宝塔）才连得上 api/api.php。
   同步键存在本机，换设备时把它抄过去就能取回同一份进度。 */
(function(){
  var API = (window.ZSB_API || 'api/api.php');
  var KEYNAME = 'zsb-sync-key';

  function synckey(){
    var k = localStorage.getItem(KEYNAME);
    if(!k){
      k = 'd' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      localStorage.setItem(KEYNAME, k);
    }
    return k;
  }

  function tip(msg){
    var el = document.getElementById('toast');
    if(!el){ alert(msg); return; }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(tip._t);
    tip._t = setTimeout(function(){ el.classList.remove('on'); }, 2200);
  }

  function local(){
    try { return JSON.parse(localStorage.getItem('zsb-workshop-v1') || 'null'); }
    catch(e){ return null; }
  }

  function online(){
    return location.protocol !== 'file:';
  }

  function push(){
    if(window.ZSB_SYNC_OFF){ tip('这个版本没接后端，用「导出备份」带走数据'); return; }
    var st = local();
    if(!st){ tip('本机还没有可上传的数据'); return; }
    if(!online()){ tip('本地打开（file://）无法连 PHP，请用 php -S 或宝塔起站点'); return; }
    tip('正在上传…');
    fetch(API + '?action=save&key=' + encodeURIComponent(synckey()), {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify(st)
    }).then(function(r){ return r.json(); }).then(function(j){
      if(j && j.ok) tip('已上传到服务器（同步键 ' + synckey() + '）');
      else tip('上传失败：' + ((j && j.error) || '服务端未就绪'));
    }).catch(function(){
      tip('连不上 api/api.php，确认 PHP 已运行');
    });
  }

  function pull(){
    if(window.ZSB_SYNC_OFF){ tip('这个版本没接后端，「导入备份」可用'); return; }
    if(!online()){ tip('本地打开（file://）无法连 PHP'); return; }
    tip('正在取回…');
    fetch(API + '?action=load&key=' + encodeURIComponent(synckey()))
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(!j || !j.ok || !j.state){ tip('服务器上没有这份数据：' + ((j && j.error) || '空')); return; }
        localStorage.setItem('zsb-workshop-v1', JSON.stringify(j.state));
        tip('已取回，正在刷新…');
        setTimeout(function(){ location.reload(); }, 700);
      }).catch(function(){
        tip('连不上 api/api.php，确认 PHP 已运行');
      });
  }

  function copykey(){
    var k = synckey();
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(k).then(function(){ tip('同步键已复制：' + k); });
    } else {
      tip('同步键：' + k);
    }
  }

  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-sync]');
    if(!b) return;
    e.preventDefault();
    var act = b.getAttribute('data-sync');
    if(act === 'up') push();
    if(act === 'down') pull();
    if(act === 'key') copykey();
  });

  window.ZSBSync = {push:push, pull:pull, key:synckey};
})();