/* ===== v3.5 · 本地音乐 =====
   为什么要有这个：在线那套靠网易云 outer/url 免费外链，VIP 歌一律 404，
   而且随时可能因为平台改规则失效。自己手里的 mp3 不受任何人影响。

   存储：IndexedDB 存文件本体（blob），刷新后用 URL.createObjectURL 重建播放地址。
   没有 indexedDB（隐私模式 / 测试环境）时退化成内存数组，本次会话有效，会明说。

   文件命名建议「歌手 - 歌名.mp3」，解析出来就是歌手和歌名；不带「-」就整段当歌名。
   同名 .lrc 一并选中，会自动配成歌词。
*/
window.ZSB_LOCAL = (function () {
  var DB_NAME = 'zsb-local-music', DB_VER = 1, STORE = 'songs';
  var MEM = [];              /* 没有 IDB 时的兜底 */
  var volatile = false;      /* true = 只在本次会话有效 */
  var hydrated = false;      /* 是否已从 IDB 读进 ZSB_MUSIC */
  var URLS = {};             /* id -> objectURL，切歌/删除时 revoke */
  var busy = false;

  var AUDIO_EXT = ['mp3', 'm4a', 'aac', 'flac', 'wav', 'ogg', 'opus', 'wma', 'mp4'];
  var MAX_MB = 60;           /* 单首上限，太大存 IDB 会卡住整页 */

  function Z() { return window.ZSB; }
  function toast(m) { if (Z() && Z().toast) Z().toast(m); }
  function M() { return window.ZSB_MUSIC; }

  function ext(name) {
    var m = /\.([a-z0-9]+)$/i.exec(String(name || ''));
    return m ? m[1].toLowerCase() : '';
  }
  function baseName(name) { return String(name || '').replace(/\.[^.]+$/, ''); }
  function fmtMB(n) { return (n / 1048576).toFixed(1) + 'MB'; }

  /* ---------------- IndexedDB ---------------- */
  function hasIDB() {
    try { return !!(window.indexedDB && window.indexedDB.open); } catch (e) { return false; }
  }

  function openDB() {
    return new Promise(function (res, rej) {
      if (!hasIDB()) { rej(new Error('no-idb')); return; }
      var r;
      try { r = window.indexedDB.open(DB_NAME, DB_VER); }
      catch (e) { rej(e); return; }
      r.onupgradeneeded = function () {
        try {
          var db = r.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
        } catch (e) {}
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error || new Error('idb-open-failed')); };
      r.onblocked = function () { rej(new Error('idb-blocked')); };
    });
  }

  function tx(mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (res, rej) {
        var t, st;
        try {
          t = db.transaction(STORE, mode);
          st = t.objectStore(STORE);
        } catch (e) { rej(e); return; }
        var out;
        try { out = fn(st); } catch (e) { rej(e); return; }
        t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { rej(t.error || new Error('idb-tx-failed')); };
        t.onabort = function () { rej(t.error || new Error('idb-abort')); };
      });
    });
  }

  function dbAll() { return tx('readonly', function (st) { return st.getAll(); }); }
  function dbPut(rec) { return tx('readwrite', function (st) { st.put(rec); return {}; }); }
  function dbDel(id) { return tx('readwrite', function (st) { st.delete(id); return {}; }); }
  function dbClear() { return tx('readwrite', function (st) { st.clear(); return {}; }); }

  /* ---------------- 记录 ↔ 站内歌曲对象 ---------------- */
  function makeId() {
    return 'local:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function parseName(filename) {
    var b = baseName(filename);
    var parts = b.split(/\s*-\s*/);
    if (parts.length >= 2) {
      var a = parts[0].trim(), t = parts.slice(1).join(' - ').trim();
      if (a && t) return { artist: a, title: t };
    }
    return { artist: '本地音乐', title: b || filename };
  }

  /* 记录 → 站内 song 结构。src 是 blob URL，播放内核认这个字段。 */
  function toSong(rec) {
    var url = URLS[rec.id];
    if (!url) {
      try { url = URL.createObjectURL(rec.blob); URLS[rec.id] = url; }
      catch (e) { url = ''; }
    }
    return {
      id: rec.id,
      kind: 'local',
      n: rec.title || rec.name,
      a: rec.artist || '本地音乐',
      al: '',
      p: '',
      d: rec.dur || 0,
      lrc: rec.lrc || '',
      src: url,
      size: rec.size || 0
    };
  }

  /* ---------------- 读时长（批量时串行，别一次开几十个 audio） ---------------- */
  function probeDur(file) {
    return new Promise(function (res) {
      var a, u = '', done = false;
      function fin(d) {
        if (done) return;
        done = true;
        if (u) { try { URL.revokeObjectURL(u); } catch (e) {} }
        res(Math.max(0, Math.round(d || 0)));
      }
      try {
        a = document.createElement('audio');
        u = URL.createObjectURL(file);
        a.preload = 'metadata';
        a.onloadedmetadata = function () { fin(a.duration); };
        a.onerror = function () { fin(0); };
        a.src = u;
      } catch (e) { fin(0); return; }
      /* 有些文件读不出元数据也永远不 error，兜个底 */
      setTimeout(function () { fin(0); }, 4000);
    });
  }

  /* ---------------- 读文件：先分音频和 .lrc ---------------- */
  function pickFiles(files) {
    var audio = [], lrc = {}, i, f, name, e;
    for (i = 0; i < files.length; i++) {
      f = files[i];
      if (!f) continue;
      name = f.name || '';
      e = ext(name);
      if (e === 'lrc') {
        lrc[baseName(name).toLowerCase()] = f;
      } else if (AUDIO_EXT.indexOf(e) >= 0) {
        audio.push(f);
      }
    }
    return { audio: audio, lrc: lrc };
  }

  function readText(file) {
    return new Promise(function (res) {
      try {
        var r = new FileReader();
        r.onload = function () { res(String(r.result || '')); };
        r.onerror = function () { res(''); };
        r.readAsText(file);
      } catch (e) { res(''); }
    });
  }

  /* ---------------- 添加 ---------------- */
  function addFiles(fileList) {
    if (busy) { toast('正在导入，稍等'); return Promise.resolve({ added: 0, skipped: 0 }); }
    var files = [];
    for (var i = 0; i < (fileList ? fileList.length : 0); i++) files.push(fileList[i]);
    if (!files.length) return Promise.resolve({ added: 0, skipped: 0 });

    var pk = pickFiles(files);
    if (!pk.audio.length) {
      toast('没选中音频文件——要 mp3 / m4a / flac / wav 这些');
      return Promise.resolve({ added: 0, skipped: files.length });
    }

    busy = true;
    var added = [], skipped = 0, idx = 0;

    function step() {
      if (idx >= pk.audio.length) return Promise.resolve();
      var f = pk.audio[idx++];
      if (f.size > MAX_MB * 1048576) {
        skipped++;
        toast('「' + f.name + '」有 ' + fmtMB(f.size) + '，超过 ' + MAX_MB + 'MB，跳过了');
        return step();
      }
      var meta = parseName(f.name);
      var lrcFile = pk.lrc[baseName(f.name).toLowerCase()];
      var lrcP = lrcFile ? readText(lrcFile) : Promise.resolve('');

      return Promise.all([probeDur(f), lrcP]).then(function (r) {
        var rec = {
          id: makeId(),
          name: f.name,
          title: meta.title,
          artist: meta.artist,
          size: f.size,
          mime: f.type || 'audio/mpeg',
          dur: r[0],
          lrc: r[1] || '',
          added: Date.now(),
          blob: f
        };
        if (volatile) { MEM.push(rec); return rec; }
        return dbPut(rec).then(function () { return rec; }).catch(function () {
          /* 写 IDB 失败（配额满 / 私有模式）→ 退内存，别让整批挂掉 */
          volatile = true;
          MEM.push(rec);
          return rec;
        });
      }).then(function (rec) {
        added.push(toSong(rec));
        return step();
      });
    }

    return step().then(function () {
      busy = false;
      if (added.length) {
        if (M()) M().addLocal(added);
        toast('加进来 ' + added.length + ' 首' + (skipped ? '，跳过 ' + skipped + ' 首' : '') +
              (volatile ? '（本浏览器存不住，下次打开要重新加）' : ''));
      } else if (skipped) {
        toast('这些文件都没加进来');
      }
      return { added: added.length, skipped: skipped };
    }).catch(function (e) {
      busy = false;
      toast('导入失败：' + ((e && e.message) || '未知错误'));
      return { added: added.length, skipped: skipped };
    });
  }

  /* ---------------- 删除 ---------------- */
  function remove(id) {
    id = String(id);
    var i;
    for (i = 0; i < MEM.length; i++) if (MEM[i].id === id) { MEM.splice(i, 1); break; }
    if (URLS[id]) { try { URL.revokeObjectURL(URLS[id]); } catch (e) {} delete URLS[id]; }
    if (M()) M().dropLocal(id);
    if (volatile || !hasIDB()) return Promise.resolve();
    return dbDel(id).catch(function () {});
  }

  function clearAll() {
    var ids = [];
    var l = M() ? M().localList() : [];
    for (var i = 0; i < l.length; i++) ids.push(l[i].id);
    for (var k in URLS) { try { URL.revokeObjectURL(URLS[k]); } catch (e) {} }
    URLS = {};
    MEM = [];
    if (M()) M().dropLocal(ids);
    if (volatile || !hasIDB()) return Promise.resolve();
    return dbClear().catch(function () {});
  }

  /* ---------------- 启动：把存档读回站内 ---------------- */
  function boot() {
    if (hydrated) return Promise.resolve(0);
    hydrated = true;
    if (!hasIDB()) { volatile = true; return Promise.resolve(0); }

    return dbAll().then(function (recs) {
      recs = (recs || []).filter(function (r) { return r && r.id && r.blob; });
      if (!recs.length) return 0;
      recs.sort(function (a, b) { return (a.added || 0) - (b.added || 0); });
      var songs = recs.map(toSong);
      if (M()) M().addLocal(songs);
      return songs.length;
    }).catch(function () {
      volatile = true;
      return 0;
    });
  }

  return {
    boot: boot,
    addFiles: addFiles,
    remove: remove,
    clearAll: clearAll,
    hasIDB: hasIDB,
    isVolatile: function () { return volatile; },
    isBusy: function () { return busy; },
    parseName: parseName,
    pickFiles: pickFiles,
    probeDur: probeDur,
    toSong: toSong
  };
})();
