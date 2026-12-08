/* ===== v3.4 · 音乐（把音乐岛的播放器搬过来）=====
   跟音乐岛的差别：
   1) 那边跑在 WebCatX 里，能用 webcat.network 代理请求；这边是纯网页，网易云没开 CORS
      也不支持 JSONP，所以榜单用 data-music.js 的快照，不实时拉。
   2) 播放不受影响——<audio src=".../outer/url?id=X.mp3"> 吃 302，不需要跨域。
   3) 歌词接口同样跨域，拿不到，所以全屏页放的是转盘封面而不是假歌词。
   4) 视觉从黑玻璃换成宣纸暖色，跟站里其它页一致。
*/
window.ZSB_MUSIC = (function () {
  var DATA = window.MUSIC_DATA || { songs: [] };
  var SONGS = (DATA.songs || []).slice();
  var LIKE_K = 'zsb-music-like', CUR_K = 'zsb-music-cur', MODE_K = 'zsb-music-mode';
  var PAGE = 50;

  var audio = null;
  var cur = -1;          /* SONGS 下标 */
  var list = [];         /* 当前播放队列（SONGS 下标） */
  var li = -1;           /* 队列位置 */
  var mode = 'list';     /* list | shuffle | one */
  var likes = [];
  var tab = 'rank';      /* rank | like */
  var kw = '';
  var shown = PAGE;
  var failStreak = 0;
  var barEl = null, npEl = null, pageHost = null;

  function Z() { return window.ZSB; }
  function esc(s) { return (Z() && Z().esc) ? Z().esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function toast(m) { if (Z() && Z().toast) Z().toast(m); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  likes = load(LIKE_K, []);
  if (!Array.isArray(likes)) likes = [];
  mode = load(MODE_K, 'list');
  if (['list', 'shuffle', 'one'].indexOf(mode) < 0) mode = 'list';

  function fmt(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function isLiked(id) { return likes.indexOf(String(id)) >= 0; }
  function toggleLike(id) {
    id = String(id);
    var i = likes.indexOf(id);
    if (i >= 0) likes.splice(i, 1); else likes.unshift(id);
    save(LIKE_K, likes);
  }
  function songById(id) {
    for (var i = 0; i < SONGS.length; i++) if (String(SONGS[i].id) === String(id)) return i;
    return -1;
  }

  /* ---------------- 播放内核 ---------------- */
  function ensureAudio() {
    if (audio) return audio;
    audio = document.createElement('audio');
    audio.preload = 'none';
    audio.setAttribute('playsinline', '');
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onTime);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onErr);
    audio.addEventListener('play', function () { setPlaying(true); });
    audio.addEventListener('pause', function () { setPlaying(false); });
    document.body.appendChild(audio);
    return audio;
  }

  /* 假 DOM（测试环境）没有 play/pause，真实浏览器有；包一层免得测试一跑就崩 */
  function safePlay() {
    try { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function safePause() { try { audio.pause(); } catch (e) {} }
  function safeSrc(u) { try { audio.src = u; } catch (e) {} }
  function outerUrl(id) {
    return 'https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(id) + '.mp3';
  }
  /* 本地歌带 src（blob URL），在线歌没有，现拼 outer/url */
  function songSrc(s) {
    if (!s) return '';
    return s.src || outerUrl(s.id);
  }

  function onTime() {
    var p = 0, d = 0;
    try { d = audio.duration || 0; p = audio.currentTime || 0; } catch (e) {}
    var pct = d > 0 ? (p / d * 100) : 0;
    var b = document.getElementById('mu-bar-prog');
    if (b) b.style.width = pct.toFixed(2) + '%';
    var sk = document.getElementById('mu-np-seek');
    if (sk && !sk.dataset.dragging) { sk.value = String(Math.round(pct)); }
    var t1 = document.getElementById('mu-t-cur'), t2 = document.getElementById('mu-t-all');
    if (t1) t1.textContent = fmt(p);
    if (t2) t2.textContent = fmt(d || (cur >= 0 ? SONGS[cur].d : 0));
    /* 原生浮层的进度线。内部限了 2 秒一次、且只在展开态才推。 */
    if (window.ZSB_FLOAT) { try { ZSB_FLOAT.syncProgress(); } catch (e) {} }
    syncLyric(false);
  }
  function onEnded() {
    if (mode === 'one') { try { audio.currentTime = 0; } catch (e) {} safePlay(); return; }
    next(true);
  }
  function onErr() {
    if (cur < 0) return;
    failStreak++;
    var s = SONGS[cur];
    /* 本地文件坏了不该自动跳走——得让用户知道是哪一首出问题 */
    if (s && s.kind === 'local') {
      toast('「' + s.n + '」放不出来——文件可能损坏，或这台浏览器不支持这个格式');
      failStreak = 0;
      return;
    }
    toast('「' + (s ? s.n : '这首') + '」放不了——多半是 VIP 或已下架，换一首');
    if (failStreak <= 3) setTimeout(function () { next(true); }, 700);
    else failStreak = 0;
  }
  function setPlaying(v) {
    var b = document.getElementById('mu-bar-play');
    var n = document.getElementById('mu-np-play');
    var d = document.getElementById('mu-disc');
    if (b) b.innerHTML = v ? ICON.pause : ICON.play;
    if (n) n.innerHTML = v ? ICON.pause : ICON.play;
    if (d) d.className = 'mu-disc' + (v ? ' on' : '');
    /* 原生悬浮条跟着变。sync 内部有签名比对，同一首歌不会重复推。 */
    if (window.ZSB_FLOAT) { try { ZSB_FLOAT.sync(); } catch (e) {} }
  }

  /* 队列按当前页签取：榜单只排在线的，本地只排本地的，收藏按收藏顺序。
     'all' 是兜底——当前这首不属于本页签时才用整库排队。 */
  function queueOf(t) {
    var out = [], i, isLocal;
    if (t === 'like') {
      return likes.map(songById).filter(function (x) { return x >= 0; });
    }
    for (i = 0; i < SONGS.length; i++) {
      isLocal = SONGS[i].kind === 'local';
      if (t === 'local' ? isLocal : (t === 'rank' ? !isLocal : true)) out.push(i);
    }
    return out;
  }

  function buildQueue(startIdx) {
    list = queueOf(tab);
    /* 当前这首不在本页签里（刚恢复上次的本地歌、或在收藏页点了首没收藏的），
       换成整库，别把它自己排除在队列外 */
    if (startIdx >= 0 && list.indexOf(startIdx) < 0) list = queueOf('all');
    if (mode === 'shuffle') {
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      /* 点的那首要排在队首 */
      var k = list.indexOf(startIdx);
      if (k > 0) { list.splice(k, 1); list.unshift(startIdx); }
    }
    li = list.indexOf(startIdx);
    if (li < 0) li = 0;
  }

  function playAt(i) {
    if (i < 0 || i >= SONGS.length) return;
    ensureAudio();
    cur = i;
    failStreak = 0;
    var s = SONGS[i];
    safeSrc(songSrc(s));
    safePlay();
    save(CUR_K, s.id);
    buildQueue(i);
    paintAll(true);
  }

  function toggle() {
    ensureAudio();
    if (cur < 0) { playAt(0); return; }
    if (audio.paused) safePlay();
    else safePause();
  }
  function next(auto) {
    if (!list.length) { buildQueue(cur < 0 ? 0 : cur); }
    li++;
    if (li >= list.length) li = 0;
    cur = list[li];
    var s = SONGS[cur]; if (!s) return;
    safeSrc(songSrc(s));
    safePlay();
    save(CUR_K, s.id);
    paintAll(true);
  }
  function prev() {
    if (audio && audio.currentTime > 4) { try { audio.currentTime = 0; } catch (e) {} return; }
    if (!list.length) return;
    li--;
    if (li < 0) li = list.length - 1;
    cur = list[li];
    var s = SONGS[cur]; if (!s) return;
    safeSrc(songSrc(s));
    safePlay();
    paintAll(true);
  }
  function cycleMode() {
    mode = mode === 'list' ? 'shuffle' : (mode === 'shuffle' ? 'one' : 'list');
    save(MODE_K, mode);
    if (list.length) buildQueue(cur < 0 ? 0 : cur);
    paintAll(false);
    toast(mode === 'list' ? '顺序播放' : (mode === 'shuffle' ? '随机播放' : '单曲循环'));
  }

  /* ---------------- 原生 HTTP（APK 里才有） ----------------
     网页版没有 window.ZsbHttp，这里会 reject，调用方各自降级。 */
  var cbSeq = 0, cbMap = {};
  window.__zsbHttp = function (cb, code, body, err) {
    var f = cbMap[cb];
    if (!f) return;
    delete cbMap[cb];
    f(code, body, err);
  };
  function hasNativeHttp() { return !!(window.ZsbHttp && window.ZsbHttp.get); }
  function nativeGet(url) {
    return new Promise(function (res, rej) {
      if (!hasNativeHttp()) { rej(new Error('no-bridge')); return; }
      var id = 'h' + (++cbSeq);
      cbMap[id] = function (code, body, err) {
        if (code >= 200 && code < 400 && body) res(body);
        else rej(new Error(err || ('HTTP ' + code)));
      };
      try { window.ZsbHttp.get(url, id); }
      catch (e) { delete cbMap[id]; rej(e); }
    });
  }

  /* ---------------- 歌词 ---------------- */
  var lyrCache = {};   /* id -> [{t, s}] */
  var lyrCur = -1;

  function parseLrc(txt) {
    if (!txt) return [];
    var out = [], re = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
    var lines = String(txt).split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i], tags = [], mm;
      re.lastIndex = 0;
      while ((mm = re.exec(line))) {
        var frac = 0;
        if (mm[3]) frac = parseInt(mm[3], 10) / (mm[3].length === 3 ? 1000 : 100);
        tags.push(parseInt(mm[1], 10) * 60 + parseInt(mm[2], 10) + frac);
      }
      var body = line.replace(re, '').trim();
      if (!tags.length || !body) continue;
      for (var k = 0; k < tags.length; k++) out.push({ t: tags[k], s: body });
    }
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }

  function loadLyric(id) {
    id = String(id);
    if (lyrCache[id]) return Promise.resolve(lyrCache[id]);
    /* 本地歌的歌词就存在歌曲对象上（.lrc 文件读出来的原文），不走网络 */
    if (id.indexOf('local:') === 0) {
      var ls = null, k;
      for (k = 0; k < SONGS.length; k++) if (String(SONGS[k].id) === id) { ls = SONGS[k]; break; }
      var rows = (ls && ls.lrc) ? parseLrc(ls.lrc) : [];
      lyrCache[id] = rows;
      return Promise.resolve(rows);
    }
    if (!hasNativeHttp()) return Promise.reject(new Error('no-bridge'));
    return nativeGet('https://music.163.com/api/song/lyric?id=' + encodeURIComponent(id) + '&lv=1&kv=1&tv=-1')
      .then(function (txt) {
        var j = JSON.parse(txt);
        var raw = (j.lrc && j.lrc.lyric) || '';
        var lines = parseLrc(raw);
        lyrCache[id] = lines;
        return lines;
      });
  }

  function lyricHtml() {
    var s = cur >= 0 ? SONGS[cur] : null;
    if (!s) return '';
    var lines = lyrCache[String(s.id)];
    /* 本地歌：没 lrc（undefined）或者 lrc 解析后是空数组，都算没配词，得告诉人家怎么配 */
    if (s.kind === 'local' && (!lines || !lines.length)) {
      return '<div class="mu-lyr-empty">这首没配词。把同名的 .lrc 文件和音频一起选中，就会自动配成歌词。</div>';
    }
    if (!lines) {
      return hasNativeHttp()
        ? '<div class="mu-lyr-empty">歌词还在路上…</div>'
        : '<div class="mu-lyr-empty">歌词要 APK 版才能取——网页版跨域拿不到。</div>';
    }
    if (!lines.length) return '<div class="mu-lyr-empty">这首没配词。</div>';
    return lines.map(function (l, i) {
      return '<p class="mu-lyr-line" data-li="' + i + '">' + esc(l.s) + '</p>';
    }).join('');
  }

  function syncLyric(force) {
    var box = document.getElementById('mu-lyr');
    if (!box || cur < 0) return;
    var lines = lyrCache[String(SONGS[cur].id)];
    if (!lines || !lines.length) return;
    var t = 0;
    try { t = audio.currentTime || 0; } catch (e) {}
    var idx = -1;
    for (var i = 0; i < lines.length; i++) { if (lines[i].t <= t + 0.25) idx = i; else break; }
    if (idx === lyrCur && !force) return;
    lyrCur = idx;
    var rows = box.querySelectorAll('.mu-lyr-line');
    for (var j = 0; j < rows.length; j++) rows[j].className = 'mu-lyr-line' + (j === idx ? ' on' : '');
    if (idx >= 0 && rows[idx] && rows[idx].scrollIntoView) {
      try { rows[idx].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }
  }

  /* ---------------- 图标 ---------------- */
  var ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72c0 .8.87 1.29 1.55.87l10.4-6.86a1 1 0 0 0 0-1.74L9.55 4.27A1 1 0 0 0 8 5.14z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></svg>',
    nx: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5.5v13c0 .8.9 1.28 1.56.83L17 13v5.5a1 1 0 0 0 2 0v-13a1 1 0 0 0-2 0V10L7.56 4.67A1 1 0 0 0 6 5.5z"/></svg>',
    pv: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 5.5v13c0 .8-.9 1.28-1.56.83L7 13v5.5a1 1 0 0 1-2 0v-13a1 1 0 0 1 2 0V10l9.44-5.33A1 1 0 0 1 18 5.5z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.65 12 20 12 20z"/></svg>',
    heartOn: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.65 12 20 12 20z"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
    modeList: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h13M4 12h13M4 17h9"/><path d="M19 15v4l3-2z" fill="currentColor" stroke="none"/></svg>',
    modeShuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h4l10 12h2M4 18h4l3-3.6M14 8.4L16 6h4"/><path d="M18 3l3 3-3 3M18 15l3 3-3 3"/></svg>',
    modeOne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M17 3l3 3-3 3"/><path d="M20 6H8a4 4 0 0 0-4 4M7 21l-3-3 3-3"/><path d="M4 18h12a4 4 0 0 0 4-4"/><text x="11" y="15" font-size="8" fill="currentColor" stroke="none" font-weight="700">1</text></svg>',
    listIcon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h11M4 12h11M4 18h11"/><path d="M18 9l3 3-3 3"/></svg>'
  };
  function modeIcon() {
    return mode === 'list' ? ICON.modeList : (mode === 'shuffle' ? ICON.modeShuffle : ICON.modeOne);
  }

  /* ---------------- 页面 ---------------- */
  function hit(s, k) {
    return (s.n + ' ' + s.a + ' ' + (s.al || '')).toLowerCase().indexOf(k) >= 0;
  }
  function visibleSongs() {
    var out = [], i, k = kw.trim().toLowerCase();
    if (tab === 'like') {
      return likes.map(songById).filter(function (i) { return i >= 0; })
        .filter(function (i) { return !k || hit(SONGS[i], k); });
    }
    for (i = 0; i < SONGS.length; i++) {
      /* 榜单页不混本地歌，本地页也不混在线歌 */
      if (tab === 'local' ? SONGS[i].kind !== 'local' : SONGS[i].kind === 'local') continue;
      if (!k || hit(SONGS[i], k)) out.push(i);
    }
    return out;
  }
  function localIdx() {
    var out = [];
    for (var i = 0; i < SONGS.length; i++) if (SONGS[i].kind === 'local') out.push(i);
    return out;
  }

  /* 本地歌没有封面，给个音符占位，别让列表里出现一片破图 */
  function coverHtml(s, cls) {
    if (s && s.p) {
      return '<img class="' + cls + '" src="' + esc(s.p) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">';
    }
    return '<span class="' + cls + ' mu-cov-ph" aria-hidden="true">♪</span>';
  }

  function rowHtml(i, no) {
    var s = SONGS[i];
    var on = i === cur;
    return '<button type="button" class="mu-row' + (on ? ' on' : '') + '" data-mu="play" data-i="' + i + '">' +
      '<span class="mu-no">' + (on ? '<span class="mu-wave"><i></i><i></i><i></i></span>' : (no + 1)) + '</span>' +
      coverHtml(s, 'mu-cov') +
      '<span class="mu-meta"><span class="mu-nm">' + esc(s.n) + '</span><span class="mu-ar">' + esc(s.a) + '</span></span>' +
      '<span class="mu-time">' + (s.d ? fmt(s.d) : '—') + '</span>' +
      '<span class="mu-like' + (isLiked(s.id) ? ' on' : '') + '" data-mu="like" data-id="' + esc(s.id) + '" role="button" aria-label="收藏">' +
        (isLiked(s.id) ? ICON.heartOn : ICON.heart) + '</span>' +
      (tab === 'local'
        ? '<span class="mu-del" data-mu="del" data-id="' + esc(s.id) + '" role="button" aria-label="删除">×</span>'
        : '') +
      '</button>';
  }

  function listHtml() {
    var ids = visibleSongs();
    if (!ids.length) {
      if (tab === 'like') return '<div class="sempty">还没收藏。听到想留的，点右边的红心。</div>';
      if (tab === 'local') {
        return kw.trim()
          ? '<div class="sempty">本地这几首里没有「' + esc(kw) + '」。</div>'
          : '<div class="ml-empty">' +
              '<div class="ml-empty-ico">♪</div>' +
              '<p class="ml-empty-t">还没有本地音乐</p>' +
              '<p class="ml-empty-s">点上面的「添加音乐」，从这台设备里挑几首。<br>' +
              '同名的 <b>.lrc</b> 和音频一起选中，就会自动配成歌词。</p>' +
              '<button type="button" class="ml-empty-btn" data-mu="add">添加音乐</button>' +
            '</div>';
      }
      return '<div class="sempty">没搜到「' + esc(kw) + '」，换个词。</div>';
    }
    var cut = ids.slice(0, shown);
    var h = '<div class="mu-list">' + cut.map(function (i, n) { return rowHtml(i, n); }).join('') + '</div>';
    if (ids.length > shown) h += '<div class="mu-more"><button type="button" data-mu="more">还有 ' + (ids.length - shown) + ' 首，继续</button></div>';
    return h;
  }

  function ledeText() {
    if (tab === 'local') return '自己的歌，存在这台设备的浏览器里。不走任何在线接口，谁家服务停了都不影响你。';
    if (tab === 'like') return '收藏过的歌都在这儿，只记在这台设备上。';
    return '热歌榜 200 首，点一首就能放。放不了的会自己跳下一首——VIP 和已下架的歌拿不到直链，这不是 bug。';
  }

  function fmtSize(b) {
    if (!b) return '';
    return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + 'KB' : (b / 1048576).toFixed(1) + 'MB';
  }

  function heroHtml() {
    var n = localIdx().length, i, mb = 0;
    if (tab === 'local') {
      for (i = 0; i < SONGS.length; i++) if (SONGS[i].kind === 'local') mb += (SONGS[i].size || 0);
      var vol = window.ZSB_LOCAL && window.ZSB_LOCAL.isVolatile();
      return '<div class="mu-hero">' +
        '<h2>本地音乐</h2>' +
        '<p>' + (vol
          ? '这个浏览器不让存文件（隐私模式之类），加进来的歌关掉页面就没了。'
          : '文件存在浏览器里，关掉页面再打开还在。换浏览器或清缓存会丢，重要的原文件自己留一份。') + '</p>' +
        '<div class="mu-tags">' +
          '<span class="mu-tag">' + n + ' 首</span>' +
          (mb ? '<span class="mu-tag">' + fmtSize(mb) + '</span>' : '') +
          '<span class="mu-tag">' + (vol ? '仅本次' : '可离线') + '</span>' +
          '<span class="mu-tag">' + (mode === 'list' ? '顺序' : mode === 'shuffle' ? '随机' : '单曲') + '</span>' +
        '</div>' +
      '</div>';
    }
    if (tab === 'like') {
      return '<div class="mu-hero">' +
        '<h2>收藏</h2>' +
        '<p>听到想留的，点右边的红心。收藏只记在这台设备上，换设备看不到。</p>' +
        '<div class="mu-tags"><span class="mu-tag">' + likes.length + ' 首</span>' +
        '<span class="mu-tag">' + (mode === 'list' ? '顺序' : mode === 'shuffle' ? '随机' : '单曲') + '</span></div>' +
      '</div>';
    }
    return '<div class="mu-hero">' +
      '<h2>' + esc(DATA.rank || '网易云热歌榜') + '</h2>' +
      '<p>' + (hasNativeHttp()
        ? '装在 APK 里能拉到实时榜，点下面「刷新榜」就行。榜单和歌都是网易云的公开接口，VIP 歌照样 404。'
        : '榜单是 ' + esc(DATA.updated || '—') + ' 的快照。网易云没开 CORS，网页版拿不到实时榜；装 APK 版就能刷。歌本身是在线播的。') + '</p>' +
      '<div class="mu-tags"><span class="mu-tag">' + (SONGS.length - localIdx().length) + ' 首</span>' +
      '<span class="mu-tag">已收藏 ' + likes.length + '</span>' +
      '<span class="mu-tag">' + (mode === 'list' ? '顺序' : mode === 'shuffle' ? '随机' : '单曲') + '</span>' +
      '</div>' +
    '</div>';
  }

  function tabsHtml() {
    function tb(k, label) {
      return '<button type="button" class="mu-tab' + (tab === k ? ' on' : '') +
        '" data-mu="tab" data-t="' + k + '">' + label + '</button>';
    }
    return '<div class="mu-tabs">' + tb('rank', '榜单') + tb('like', '收藏') + tb('local', '本地') + '</div>';
  }

  function toolsHtml() {
    var h = '<div class="mu-tools">' +
      '<input class="input" id="mu-q" type="search" placeholder="搜歌名、歌手" value="' + esc(kw) + '">';
    if (tab === 'local') {
      h += '<button type="button" class="ml-add" data-mu="add">+ 添加</button>';
      if (localIdx().length) h += '<button type="button" class="mu-shuffle" data-mu="clear">清空</button>';
    } else if (tab === 'rank' && hasNativeHttp()) {
      h += '<button type="button" class="mu-shuffle" data-mu="refresh">刷新榜</button>';
    }
    return h + '</div>';
  }

  function view(view, arg) {
    if (view) pageHost = view;
    if (arg === 'like' || arg === 'local') tab = arg;
    var host = view || pageHost;
    if (!host) return;
    host.innerHTML =
      '<section class="page-head"><h1>音乐</h1><p class="lede">' + ledeText() + '</p></section>' +
      heroHtml() + tabsHtml() + toolsHtml() +
      '<div id="fl-host"></div>' +
      '<div id="mu-list">' + listHtml() + '</div>';
    paintBar();
    /* 悬浮条设置卡片。浏览器里 avail() 是 false，卡片只留一句「仅 App」。 */
    if (window.ZSB_FLOAT) {
      var fl = document.getElementById('fl-host');
      if (fl) { fl.innerHTML = window.ZSB_FLOAT.html(); window.ZSB_FLOAT.bind(fl); window.ZSB_FLOAT.resume(); }
    }
  }

  /* 文件选择框只建一次，挂在 body 上——不随路由重绘反复创建 */
  var fileEl = null;
  function pickLocal() {
    if (!window.ZSB_LOCAL) { toast('本地音乐模块没加载出来，刷新试试'); return; }
    if (!fileEl) {
      fileEl = document.createElement('input');
      fileEl.type = 'file';
      fileEl.id = 'ml-file';
      fileEl.multiple = true;
      /* 不用 audio/*：安卓上 .lrc 会被一起过滤掉，mp3 的 MIME 也常被标成 octet-stream */
      fileEl.accept = '*/*';
      fileEl.style.display = 'none';
      fileEl.addEventListener('change', function () {
        var fs = fileEl.files, arr = [], i;
        if (fs) for (i = 0; i < fs.length; i++) arr.push(fs[i]);
        try { fileEl.value = ''; } catch (e) {}
        if (!arr.length) return;
        /* addFiles 内部会把新歌推给 addLocal，那边负责重绘，这里不用再管 */
        window.ZSB_LOCAL.addFiles(arr).catch(function (e) {
          toast('导入出错：' + ((e && e.message) || '未知'));
        });
      });
      document.body.appendChild(fileEl);
    }
    try { fileEl.click(); } catch (e) { toast('这台设备打不开文件选择器'); }
  }

  /* ---------------- 播放条 / 全屏页 ---------------- */
  function barHtml() {
    var s = cur >= 0 ? SONGS[cur] : null;
    if (!s) return '';
    return coverHtml(s, 'mu-bar-cov') +
      '<span class="mu-bar-meta"><span class="mu-bar-nm">' + esc(s.n) + '</span>' +
      '<span class="mu-bar-ar">' + esc(s.a) + '</span></span>' +
      '<button type="button" class="mu-btn main" id="mu-bar-play" data-mu="toggle" aria-label="播放/暂停">' +
        (audio && !audio.paused ? ICON.pause : ICON.play) + '</button>' +
      '<button type="button" class="mu-btn" data-mu="next" aria-label="下一首">' + ICON.nx + '</button>' +
      '<div class="mu-bar-prog"><i id="mu-bar-prog"></i></div>';
  }

  function paintBar() {
    if (!barEl) {
      barEl = document.createElement('div');
      barEl.className = 'mu-bar';
      barEl.id = 'mu-bar';
      document.body.appendChild(barEl);
    }
    if (cur < 0) { barEl.className = 'mu-bar'; barEl.innerHTML = ''; return; }
    barEl.innerHTML = barHtml();
    barEl.className = 'mu-bar on';
    onTime();
  }

  function npHtml() {
    var s = cur >= 0 ? SONGS[cur] : null;
    if (!s) return '';
    return '<div class="mu-np-top">' +
        '<button type="button" class="mu-btn" data-mu="close" aria-label="收起">' + ICON.down + '</button>' +
        '<span class="mu-np-t">正在播放</span>' +
        '<button type="button" class="mu-btn" data-mu="like" data-id="' + esc(s.id) + '" aria-label="收藏">' +
          (isLiked(s.id) ? ICON.heartOn : ICON.heart) + '</button>' +
      '</div>' +
      '<div class="mu-np-body">' +
        '<div class="mu-disc' + (audio && !audio.paused ? ' on' : '') + (s.p ? '' : ' no-img') + '" id="mu-disc">' +
          (s.p ? '<img src="' + esc(s.p) + '" alt="">' : '<span class="mu-disc-ph" aria-hidden="true">♪</span>') +
        '</div>' +
        '<div class="mu-np-nm">' + esc(s.n) + '</div>' +
        '<div class="mu-np-ar">' + esc(s.a) + (s.al ? ' · ' + esc(s.al) : '') + '</div>' +
        '<div class="mu-lyr" id="mu-lyr">' + lyricHtml() + '</div>' +
        '<div class="mu-np-seek"><input type="range" id="mu-np-seek" min="0" max="100" value="0"></div>' +
        '<div class="mu-times"><span id="mu-t-cur">0:00</span><span id="mu-t-all">' + fmt(s.d) + '</span></div>' +
      '</div>' +
      '<div class="mu-np-ctrl">' +
        '<button type="button" class="mu-btn" data-mu="mode" aria-label="播放模式">' + modeIcon() + '</button>' +
        '<button type="button" class="mu-btn" data-mu="prev" aria-label="上一首">' + ICON.pv + '</button>' +
        '<button type="button" class="mu-btn main" id="mu-np-play" data-mu="toggle" aria-label="播放/暂停">' +
          (audio && !audio.paused ? ICON.pause : ICON.play) + '</button>' +
        '<button type="button" class="mu-btn" data-mu="next" aria-label="下一首">' + ICON.nx + '</button>' +
        '<button type="button" class="mu-btn" data-mu="list" aria-label="回到列表">' + ICON.listIcon + '</button>' +
      '</div>';
  }

  function openNP() {
    if (cur < 0) return;
    if (!npEl) {
      npEl = document.createElement('div');
      npEl.className = 'mu-np';
      npEl.id = 'mu-np';
      document.body.appendChild(npEl);
    }
    npEl.innerHTML = npHtml();
    npEl.className = 'mu-np on';
    bindSeek();
    refreshLyr();
    onTime();
  }
  function closeNP() { if (npEl) npEl.className = 'mu-np'; }

  /* 拉歌词 + 填进全屏页。
     本地歌：读文件里带出来的 .lrc；在线歌：要 APK 的原生桥，网页版显示「取不到」。 */
  function refreshLyr() {
    var box = document.getElementById('mu-lyr');
    if (!box || cur < 0) return;
    var s = SONGS[cur], id = String(s.id), isLocal = s.kind === 'local';
    lyrCur = -1;
    /* 本地歌第一次进来要解析一遍 .lrc；在线歌没有桥就别白等 */
    if (lyrCache[id] === undefined && (isLocal || hasNativeHttp())) {
      box.innerHTML = '<div class="mu-lyr-empty">歌词还在路上…</div>';
      loadLyric(id).then(function () {
        var b = document.getElementById('mu-lyr');
        if (b && cur >= 0 && String(SONGS[cur].id) === id) {
          b.innerHTML = lyricHtml();
          lyrCur = -1;
          syncLyric(true);
        }
      }).catch(function () {
        var b = document.getElementById('mu-lyr');
        if (b && lyrCache[id] === undefined) b.innerHTML = '<div class="mu-lyr-empty">这首歌词没拉下来，可能没配词。</div>';
      });
      return;
    }
    box.innerHTML = lyricHtml();
    syncLyric(true);
  }

  function bindSeek() {
    var sk = document.getElementById('mu-np-seek');
    if (!sk) return;
    sk.addEventListener('input', function () {
      sk.dataset.dragging = '1';
      var d = 0; try { d = audio.duration || 0; } catch (e) {}
      var t1 = document.getElementById('mu-t-cur');
      if (t1 && d) t1.textContent = fmt(d * sk.value / 100);
    });
    sk.addEventListener('change', function () {
      var d = 0; try { d = audio.duration || 0; } catch (e) {}
      if (d) { try { audio.currentTime = d * sk.value / 100; } catch (e) {} }
      delete sk.dataset.dragging;
    });
  }

  function paintAll(resetShown) {
    if (resetShown) shown = PAGE;
    var host = document.getElementById('mu-list');
    if (host) host.innerHTML = listHtml();
    var q = document.getElementById('mu-q');
    if (q && q.value !== kw) q.value = kw;
    paintBar();
    if (npEl && npEl.className.indexOf('on') >= 0) {
      npEl.innerHTML = npHtml();
      bindSeek();
      refreshLyr();
      onTime();
    }
  }

  /* 实时榜：只有 APK（有 ZsbHttp 桥）才走得通 */
  function refreshRank() {
    if (!hasNativeHttp()) { toast('网页版拿不到实时榜，装 APK 版'); return; }
    toast('正在拉实时榜…');
    var keepId = cur >= 0 ? String(SONGS[cur].id) : null;
    nativeGet('https://music.163.com/api/playlist/detail?id=3778678').then(function (txt) {
      var j = JSON.parse(txt);
      var tr = (j.result && j.result.tracks) || [];
      if (!tr.length) throw new Error('榜单是空的');
      /* 刷榜只换在线的，本地歌别跟着一起冲掉 */
      var locals = SONGS.filter(function (x) { return x.kind === 'local'; });
      SONGS = tr.map(function (t) {
        return {
          id: t.id,
          n: t.name,
          a: (t.artists || []).map(function (x) { return x.name; }).join('/'),
          al: (t.album && t.album.name) || '',
          p: String((t.album && t.album.picUrl) || '').replace(/^http:/, 'https:'),
          d: Math.round((t.duration || 0) / 1000)
        };
      }).concat(locals);
      DATA.rank = (j.result && j.result.name) || DATA.rank;
      var dt = new Date();
      DATA.updated = dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
      if (keepId) { cur = songById(keepId); }
      shown = PAGE; kw = ''; list = []; li = -1;
      paintAll(true);
      toast('已更新：' + SONGS.length + ' 首（在线）');
    }).catch(function (e) {
      toast('刷新失败：' + ((e && e.message) || '网络问题'));
    });
  }

  /* ---------------- 本地曲库 ---------------- */
  function localList() {
    return SONGS.filter(function (s) { return s.kind === 'local'; });
  }

  /* 曲库一变就得整页重绘：hero 上的首数、占用空间、清空按钮都跟着变，
     只刷 #mu-list 会留下「有 2 首但写着 0 首」这种自相矛盾的画面 */
  function repaint() {
    if (pageHost && /^#\/?music(\/|$)/.test(location.hash)) { view(); return; }
    paintAll(false);
  }

  /* 本地歌进曲库。已经有的同 id 跳过——IndexedDB 读回来时不会重复翻倍 */
  function addLocal(arr) {
    if (!arr || !arr.length) return;
    for (var i = 0; i < arr.length; i++) {
      if (!arr[i] || !arr[i].id) continue;
      if (songById(arr[i].id) < 0) SONGS.push(arr[i]);
    }
    repaint();
  }

  /* 删本地歌要顾两件事：正播着这首、以及删掉后面所有下标会整体前移 */
  function dropLocal(ids) {
    if (!ids) return;
    var arr = [].concat(ids);
    var playingId = cur >= 0 ? String(SONGS[cur].id) : null;
    for (var k = 0; k < arr.length; k++) {
      var i = songById(arr[k]);
      if (i >= 0) SONGS.splice(i, 1);
    }
    if (playingId) cur = songById(playingId);
    if (cur < 0) {
      cur = -1;
      list = []; li = -1;
      safePause(); safeSrc('');
      lyrCur = -1;
      closeNP();
      save(CUR_K, '');
    }
    repaint();
  }

  function delLocal(id) {
    var i = songById(id);
    if (i < 0) return;
    var s = SONGS[i];
    if (!window.confirm('把「' + s.n + '」从列表里删掉？原文件不受影响。')) return;
    if (window.ZSB_LOCAL) window.ZSB_LOCAL.remove(id);
    else dropLocal(id);
  }

  function clearLocal() {
    var n = localIdx().length;
    if (!n) return;
    if (!window.confirm('清空这 ' + n + ' 首本地音乐？原文件不受影响，只是从列表里移出去。')) return;
    if (window.ZSB_LOCAL) window.ZSB_LOCAL.clearAll();
    else dropLocal(localList().map(function (x) { return x.id; }));
  }

  /* ---------------- 事件 ---------------- */
  function onAct(ds, el) {
    switch (ds.mu) {
      case 'play': playAt(Number(ds.i) || 0); break;
      case 'like': toggleLike(ds.id); paintAll(false); break;
      case 'toggle': toggle(); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'mode': cycleMode(); break;
      case 'list': closeNP(); if (!/^#\/?music(\/|$)/.test(location.hash)) location.hash = '#/music'; break;
      case 'close': closeNP(); break;
      case 'more': shown += PAGE; paintAll(false); break;
      case 'refresh': refreshRank(); break;
      case 'add': pickLocal(); break;
      case 'del': delLocal(ds.id); break;
      case 'clear': clearLocal(); break;
      case 'tab':
        tab = (ds.t === 'like' || ds.t === 'local') ? ds.t : 'rank';
        kw = ''; shown = PAGE; view();
        break;
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.getAttribute) {
        var mu = t.getAttribute('data-mu');
        if (mu) { onAct({ mu: mu, i: t.getAttribute('data-i'), id: t.getAttribute('data-id'), t: t.getAttribute('data-t') }, t); return; }
        /* 点播放条空白处 = 展开全屏 */
        if (t.id === 'mu-bar' && cur >= 0) { openNP(); return; }
      }
      t = t.parentNode;
    }
  }, false);

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'mu-q') {
      kw = e.target.value; shown = PAGE;
      var host = document.getElementById('mu-list');
      if (host) host.innerHTML = listHtml();
    }
  }, false);

  /* 启动时恢复上次那首（不自动播，浏览器不让） */
  function restore() {
    var id = load(CUR_K, null);
    if (id == null || id === '') return;
    var i = songById(id);
    if (i >= 0) { cur = i; buildQueue(i); paintBar(); }
  }

  /* 注册路由 */
  function boot() {
    if (window.ZSB && window.ZSB.ROUTES) {
      window.ZSB.ROUTES.music = view;
      if (/^#\/?music(\/|$)/.test(location.hash)) window.ZSB.render();
    }
    restore();
    /* 本地歌存在 IndexedDB 里，异步读回来才能恢复。上次听的是本地歌的话，
       上面那次 restore 还找不到它，读完要再补一次。 */
    if (window.ZSB_LOCAL) {
      window.ZSB_LOCAL.boot().then(function (n) {
        if (!n) return;
        if (cur < 0) restore();
        paintAll(false);
      }).catch(function () {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return {
    view: view,
    onAct: onAct,
    playAt: playAt,
    toggle: toggle,
    next: next,
    prev: prev,
    openNP: openNP,
    closeNP: closeNP,
    songs: function () { return SONGS; },
    cur: function () { return cur; },
    likes: function () { return likes.slice(); },
    barHtml: barHtml,
    parseLrc: parseLrc,
    loadLyric: loadLyric,
    refreshRank: refreshRank,
    refreshLyr: refreshLyr,
    hasNativeHttp: hasNativeHttp,
    pickLocal: pickLocal,
    addLocal: addLocal,
    dropLocal: dropLocal,
    localList: localList,
    /* 测试用：不弹 confirm 直接把本地歌删掉 */
    _dropLocalDirect: dropLocal,
    _audio: function () { return audio; }
  };
})();
