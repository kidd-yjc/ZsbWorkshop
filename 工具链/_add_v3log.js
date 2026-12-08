/* 往 更新日志.md 顶部插入 v3.0.0 条目。跑一次即可。 */
const fs = require('fs');
const p = '升本工坊-v3.0.0/docs/更新日志.md';
let s = fs.readFileSync(p, 'utf8');
if (s.indexOf('## v3.0.0') >= 0) { console.log('已存在，跳过'); process.exit(0); }
const marker = '---\n\n## v2.5.0';
const head = s.indexOf(marker);
if (head < 0) { console.error('找不到 v2.5.0 锚点'); process.exit(1); }

const entry = [
'## v3.0.0 · 2026-12-07',
'',
'> 这一轮只做一件事：**把「只有题、没有讲解」的地方补上内容**。',
'> 英语 1822 个单词从「一个词 + 一条中文」变成「4 条例句 + 4 道小测」，',
'> 高数 10 章补 50 道例题精讲、计算机 7 章补 28 个真实场景、英语语法 8 个专题补 64 条例句，',
'> 并且全部在页面里点得开、读得出声、练得完。',
'',
'### 一、英语单词：从「卡片」到「能练」',
'- `js/data-extra.js` 新增 `window.EN_EX.words`：每个词 `{sents:[{en,cn}], qs:[{q,opts,ans,why}]}`。',
'- 词卡上多出 **例句区**：默认折叠，点开看前 3 条，每条右侧 🔊 直接朗读（走 `speakPlain`，不碰麦克风权限）。',
'- 词卡底部 **「练这个词 · N 题」**：弹出 `ZSB_DRILL` 浮层，四选一，答完立刻判对错并给解析，退出不打断背词进度。',
'- 为什么这么做：原来的词卡只有「认识/不认识」两个动作，学生分不清「见过」和「会用」。例句给语境，小测给即时反馈。',
'',
'### 二、高数：每章 5 道「例题精讲」',
'- `window.MATH_EX`：m1–m10 共 50 道，字段 `{title,problem,steps,answer,tip}`。',
'- 章节页每张题型卡下面铺一层 `.mex`：题面 → 折叠的「看步骤」→ 答案 → 易错提醒。',
'- 为什么这么做：题型卡只讲「这类题怎么想」，真到手上还是不会算。例题把「想」落到「算」的每一步。',
'',
'### 三、计算机：每章 4 个「真实场景」',
'- `window.CS_EX`：7 章共 28 条，字段 `{title,case,steps,tk}`。',
'- 渲染成 `.cex` 卡片：场景一句话 → 分步操作 → 「落到考点：xxx」。',
'- 为什么这么做：计算机卷子一半是操作题，教材讲原理、不教「在哪个菜单点哪一下」。',
'',
'### 四、英语语法：8 个专题 64 条例句 + 48 道专项题',
'- `window.EN_EX.grammar`：每个专题 `{examples:[{en,cn,note}], qs:[...]}`。',
'- 折叠面板标题右侧多一个「N 例句 · M 题」角标；展开后是例句列表（可朗读）+「练这个专题」按钮。',
'- **修复**：`js/topic-video.js` 取折叠面板标题时用了 `summary.textContent`，v3 新增的角标文字被一起拼进标题，导致语法专题挂不上网课条（静默失效，界面不报错）。改成只取 `summary` 里的第一个 `<span>`。',
'',
'### 五、样式与缓存',
'- 新增 `css/v30.css`（约 200 行）：例句区、小测浮层、例题卡、场景卡、语法例句，含深色主题。',
'- `sw.js` `VERSION` → `zsb-v17`，SHELL 补 `js/data-extra.js`、`js/wdrill.js`。',
'- `index.html` 全部 `?v=17`。',
'',
''
].join('\n');

s = s.slice(0, head) + '---\n\n' + entry + s.slice(head + 4);
fs.writeFileSync(p, s);
console.log('ok', s.length);
