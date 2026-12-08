/* 新阅读篇目的 topic 统一并到阅读页原有的 6 个话题里（教育/科技/环境/文化/健康/社会），
   否则话题筛选点了会是空的 */
const fs = require('fs');
const MAP = {
  '校园生活': '教育', '心理': '健康', '人物': '文化', '饮食': '文化', '城市': '社会',
  '工作': '社会', '动物': '社会', '时间管理': '教育', '志愿服务': '社会',
  '语言学习': '教育', '家庭': '文化', '成长': '教育', '人工智能': '科技', '体育': '健康',
  '环保': '环境'
};
for (const f of ['data-read2.js', 'data-read3.js']) {
  const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\' + f;
  let t = fs.readFileSync(p, 'utf8');
  let n = 0;
  for (const [a, b] of Object.entries(MAP)) {
    const re = new RegExp('topic: "' + a + '"', 'g');
    const m = t.match(re);
    if (m) { t = t.replace(re, 'topic: "' + b + '"'); n += m.length; }
  }
  fs.writeFileSync(p, t, 'utf8');
  console.log(f, '改', n, '处');
}