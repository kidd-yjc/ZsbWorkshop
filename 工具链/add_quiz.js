/* 把新增的小测题库拼进 data-quiz.js。
   题库从 30 题扩到 120 题（计算机 42 / 高数 39 / 英语 39），每题 4 选项 + 解析。
   用法： node _tools/add_quiz.js   （可重复执行，已拼过会跳过）
   回退： node _tools/reset_quiz.js */
const fs = require('fs');
const path = require('path');

const BASE = path.dirname(__dirname);
const SITE = process.env.ZSB_SITE || '升本工坊-v2.5.0';
const FILE = path.resolve(BASE, SITE, 'js', 'data-quiz.js');

const NEW = [
  /* ===== 计算机（+30，q31–q60）===== */
  ['cs', '二进制数 101101 对应的十进制是：', ['43', '45', '46', '53'], 1, '按位权展开：32+8+4+1=45。'],
  ['cs', '十进制 45 对应的二进制是：', ['101101', '110101', '100101', '111101'], 0, '45=32+8+4+1，对应位为 1 的是第 5、3、2、0 位，即 101101。'],
  ['cs', '十六进制数 2F 对应的十进制是：', ['31', '45', '47', '63'], 2, '2×16+15=47，F 表示 15。'],
  ['cs', '大写字母 A 的 ASCII 码值是：', ['61', '65', '97', '48'], 1, 'A~Z 是 65~90，a~z 是 97~122。'],
  ['cs', '在 GB2312 编码中，一个汉字占用的字节数是：', ['1', '2', '3', '4'], 1, '国标码用两个字节表示一个汉字。'],
  ['cs', '1 KB 等于：', ['1000 B', '1024 B', '1024 MB', '1000 MB'], 1, '存储容量按 1024 进制：1 KB=1024 B。'],
  ['cs', '中央处理器 CPU 主要由哪两部分组成：', ['运算器和控制器', '内存和硬盘', '输入设备和输出设备', '寄存器和主板'], 0, 'CPU=运算器（ALU）+控制器（CU），外加寄存器组和高速缓存。'],
  ['cs', '下列存储器中，断电后信息会丢失的是：', ['ROM', 'RAM', '硬盘', 'U 盘'], 1, 'RAM 是易失性存储器，断电内容全部丢失。'],
  ['cs', '高速缓冲存储器 Cache 的主要作用是：', ['扩大内存容量', '缓和 CPU 与主存之间的速度差异', '永久保存数据', '提高显示分辨率'], 1, 'Cache 存放 CPU 近期常用数据，减少访问主存的等待时间。'],
  ['cs', '操作系统属于：', ['应用软件', '系统软件', '工具软件', '杀毒软件'], 1, '操作系统是最基本的系统软件，管理硬件并提供运行环境。'],
  ['cs', '在 Windows 中，把选中内容复制到剪贴板的快捷键是：', ['Ctrl+X', 'Ctrl+C', 'Ctrl+V', 'Ctrl+Z'], 1, 'Ctrl+C 复制、Ctrl+X 剪切、Ctrl+V 粘贴、Ctrl+Z 撤销。'],
  ['cs', '在 Windows 中，撤销上一步操作的快捷键是：', ['Ctrl+A', 'Ctrl+S', 'Ctrl+Z', 'Ctrl+P'], 2, 'Ctrl+Z 撤销；Ctrl+A 全选、Ctrl+S 保存、Ctrl+P 打印。'],
  ['cs', '关于回收站，下列说法正确的是：', ['删除的文件立即彻底消失', '回收站中的文件可以还原', '回收站清空后文件还能还原', 'U 盘删除的文件也会进入回收站'], 1, '回收站保留被删除的文件，可还原；清空后才释放。U 盘删除不进回收站。'],
  ['cs', '在 Word 中，要把文档换名保存到其他位置，应使用：', ['保存', '另存为', '打印', '导出为 PDF'], 1, '「另存为」可以改文件名和保存位置，原文件保持不变。'],
  ['cs', '在 Excel 中，求 A1 到 A5 之和的正确公式是：', ['=SUM(A1:A5)', '=ADD(A1:A5)', '=TOTAL(A1:A5)', '=COUNT(A1:A5)'], 0, 'SUM 是求和函数，冒号表示连续区域。'],
  ['cs', '在 Excel 中，COUNT 函数统计的是：', ['区域中所有单元格个数', '区域中数值型单元格个数', '区域中文本单元格个数', '区域中非空单元格个数'], 1, 'COUNT 只数数值；数非空用 COUNTA。'],
  ['cs', '在 Excel 中，根据条件返回不同结果的函数是：', ['IF', 'SUM', 'AVERAGE', 'MAX'], 0, 'IF(条件, 真值, 假值) 是条件判断函数。'],
  ['cs', 'PowerPoint 演示文稿的默认扩展名是：', ['.docx', '.xlsx', '.pptx', '.pdf'], 2, '.pptx 是 PowerPoint 2007 之后的默认格式。'],
  ['cs', 'IPv4 地址的长度是：', ['16 位', '32 位', '64 位', '128 位'], 1, 'IPv4 是 32 位，点分十进制四段；IPv6 是 128 位。'],
  ['cs', 'IPv6 地址的长度是：', ['32 位', '64 位', '128 位', '256 位'], 2, 'IPv6 用 128 位地址，写成 8 组十六进制。'],
  ['cs', '在域名 www.sc.gov.cn 中，gov 表示：', ['商业机构', '政府部门', '教育机构', '网络服务商'], 1, 'gov=政府、com=商业、edu=教育、org=非营利、net=网络。'],
  ['cs', '发送电子邮件使用的协议是：', ['SMTP', 'POP3', 'HTTP', 'FTP'], 0, 'SMTP 负责发送，POP3/IMAP 负责接收。'],
  ['cs', '从邮件服务器接收邮件使用的协议是：', ['SMTP', 'POP3', 'DNS', 'TCP'], 1, 'POP3 用于收信，可把邮件下载到本地。'],
  ['cs', '局域网的英文缩写是：', ['WAN', 'LAN', 'MAN', 'VPN'], 1, 'LAN=局域网、MAN=城域网、WAN=广域网。'],
  ['cs', '计算机病毒最本质的特征是：', ['传染性', '可读性', '可移植性', '易用性'], 0, '传染性是病毒区别于普通程序的核心特征。'],
  ['cs', '防火墙的主要作用是：', ['提高 CPU 速度', '控制网络访问、阻挡非法连接', '扩大硬盘容量', '清理系统垃圾'], 1, '防火墙在网络边界按规则放行或阻断流量。'],
  ['cs', 'SQL 中用于查询数据的语句是：', ['INSERT', 'UPDATE', 'SELECT', 'DELETE'], 2, 'SELECT 查询、INSERT 插入、UPDATE 修改、DELETE 删除。'],
  ['cs', '冒泡排序的平均时间复杂度是：', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 3, '冒泡排序要两两比较约 n²/2 次，平均 O(n²)。'],
  ['cs', '使用二分查找的前提条件是：', ['数据无序', '数据已按关键字有序', '数据必须是整数', '数据量必须小于 1000'], 1, '二分查找每次砍掉一半，必须建立在有序序列上。'],
  ['cs', '下列文件扩展名中，属于音频文件的是：', ['.jpg', '.mp3', '.mp4', '.docx'], 1, '.mp3/.wav 是音频，.jpg 是图像，.mp4 是视频。'],

  /* ===== 高数（+30，q61–q90）===== */
  ['math', 'lim(x→0) sin x / x 等于：', ['0', '1', '∞', '不存在'], 1, '第一重要极限，答案是 1。'],
  ['math', 'lim(x→∞) (1 + 1/x)^x 等于：', ['1', 'e', 'e²', '∞'], 1, '第二重要极限，极限为自然常数 e。'],
  ['math', 'lim(x→0) (1 - cos x) / x² 等于：', ['0', '1/2', '1', '2'], 1, '1-cos x ~ x²/2，所以极限是 1/2。'],
  ['math', 'lim(x→∞) (2x² + 1) / (x² - 3) 等于：', ['0', '1', '2', '∞'], 2, '分子分母同除 x²，最高次系数之比 2/1=2。'],
  ['math', '当 x→0 时，x - sin x 是 x 的：', ['同阶无穷小', '二阶无穷小', '三阶无穷小', '等价无穷小'], 2, 'sin x = x - x³/6 + …，故 x - sin x ~ x³/6，是 x 的三阶无穷小。'],
  ['math', '函数 f(x)=|x| 在 x=0 处：', ['连续且可导', '连续但不可导', '不连续但可导', '既不连续也不可导'], 1, '左右极限都等于 0 所以连续；左导 -1、右导 1，不可导。'],
  ['math', 'y = x³ 的导数是：', ['3x²', 'x²', '3x', 'x⁴/4'], 0, '(x^n)\' = n·x^(n-1)，故为 3x²。'],
  ['math', 'y = e^(2x) 的导数是：', ['e^(2x)', '2e^(2x)', '2xe^(2x)', 'e^(2x)/2'], 1, '复合函数求导，外层再乘内层导数 2。'],
  ['math', 'y = ln x 的导数是：', ['1/x', 'x', 'ln x', '1/ln x'], 0, '(ln x)\' = 1/x，定义域 x>0。'],
  ['math', 'y = arctan x 的导数是：', ['1/(1+x²)', '1/√(1-x²)', '-1/(1+x²)', '1/(1-x²)'], 0, '(arctan x)\' = 1/(1+x²)，注意分母是加号。'],
  ['math', '∫ cos x dx 等于：', ['sin x + C', '-sin x + C', 'cos x + C', '-cos x + C'], 0, 'cos x 的原函数是 sin x，加任意常数 C。'],
  ['math', '∫ (1/x) dx 等于：', ['ln|x| + C', '1/x² + C', 'x ln x + C', '-1/x² + C'], 0, '1/x 的原函数是 ln|x|，绝对值不能漏。'],
  ['math', '∫ x³ dx 等于：', ['x⁴ + C', 'x⁴/4 + C', '3x² + C', 'x⁴/3 + C'], 1, '幂函数积分：指数加 1 再除以新指数。'],
  ['math', '∫₀¹ x dx 等于：', ['0', '1/2', '1', '2'], 1, '原函数 x²/2，代入上下限得 1/2。'],
  ['math', '∫₀^π sin x dx 等于：', ['0', '1', '2', 'π'], 2, '原函数 -cos x，代入得 -cos π + cos 0 = 1 + 1 = 2。'],
  ['math', 'd/dx ∫₀^x t² dt 等于：', ['x²', 'x³/3', '2x', 'x³'], 0, '变上限积分求导直接把上限代入被积函数，得 x²。'],
  ['math', '定积分 ∫ₐᵇ f(x)dx 的几何意义是：', ['曲线长度', '曲边梯形的面积（带符号）', '切线斜率', '平均变化率'], 1, 'x 轴上方取正、下方取负，代数和就是曲边梯形面积的代数和。'],
  ['math', '罗尔定理的三个条件是：', ['闭区间连续、开区间可导、两端点函数值相等', '闭区间连续、开区间可导、两端点异号', '函数单调、有界、连续', '二阶可导、恒正、有界'], 0, '罗尔定理要求端点值相等，此时存在 ξ 使 f\'(ξ)=0。'],
  ['math', '拉格朗日中值定理的结论是存在 ξ 使得：', ['f\'(ξ) = 0', 'f\'(ξ) = [f(b)-f(a)]/(b-a)', 'f\'(ξ) = f(b)-f(a)', 'f(ξ) = 0'], 1, '即平均变化率等于某点的瞬时变化率。'],
  ['math', '可导函数在极值点处的导数：', ['一定为 0', '一定不存在', '可能为 0 也可能不存在', '一定为 1'], 0, '可导前提下，极值点必是驻点，即 f\'(x)=0。'],
  ['math', '若 f\'\'(x) > 0，则曲线在该区间内：', ['上凸（凹）', '下凸（凹向上）', '是直线', '单调递减'], 1, '二阶导为正说明切线斜率递增，曲线凹向上。'],
  ['math', '微分方程 y\'=2x 满足 y(0)=0 的特解是：', ['y = x²', 'y = x² + 1', 'y = 2x', 'y = x² - 1'], 0, '通解 y=x²+C，代入 y(0)=0 得 C=0。'],
  ['math', '微分方程 y\'\'=0 的通解是：', ['y = C', 'y = C₁x + C₂', 'y = Cx²', 'y = e^x'], 1, '积分两次：先得 y\'=C₁，再得 y=C₁x+C₂。'],
  ['math', 'z = x²y 对 x 的偏导数是：', ['2xy', 'x²', '2x', 'x²y'], 0, '对 x 求偏导时把 y 视为常数，得 2xy。'],
  ['math', 'z = x² + y² 在点 (1,2) 处的全微分 dz 等于：', ['2dx + 4dy', '2dx + 2dy', 'dx + 2dy', '4dx + 2dy'], 0, 'z_x=2x=2、z_y=2y=4，故 dz = 2dx + 4dy。'],
  ['math', '若被积函数恒为 1，则二重积分 ∬_D 1 dσ 等于：', ['1', '区域 D 的面积', '区域 D 的周长', '0'], 1, '被积函数为 1 时，二重积分就是区域面积。'],
  ['math', '级数 Σ (1/2)^n（n 从 0 到无穷）的和是：', ['1', '2', '1/2', '发散'], 1, '等比级数 a/(1-q)，首项 1、公比 1/2，和为 2。'],
  ['math', '级数 Σ 1/n（n 从 1 到无穷）是：', ['收敛', '发散', '条件收敛', '绝对收敛'], 1, '调和级数，p 级数中 p=1 的临界情形，发散。'],
  ['math', '函数 y = x³ - 3x 的极大值点是：', ['x = -1', 'x = 0', 'x = 1', 'x = 3'], 0, 'y\'=3x²-3，驻点 x=±1；y\'\'=6x，在 x=-1 处为 -6<0，取极大值。'],

  /* ===== 英语（+30，q91–q120）===== */
  ['en', 'He ______ here since 2020.', ['works', 'worked', 'has worked', 'is working'], 2, 'since + 时间点，表示从过去持续到现在，用现在完成时。'],
  ['en', 'The novel ______ by a young writer in 2019.', ['wrote', 'was written', 'has written', 'is written'], 1, '小说是被写的对象，且时间在过去，用一般过去时的被动语态。'],
  ['en', 'If I ______ about it earlier, I would have told you.', ['know', 'knew', 'had known', 'have known'], 2, '与过去事实相反的虚拟语气，if 从句用 had done。'],
  ['en', 'The man ______ is standing at the gate is my teacher.', ['which', 'who', 'whom', 'whose'], 1, '先行词是人且在从句中作主语，用 who。'],
  ['en', '______ from the top of the hill, the city looks beautiful.', ['Seeing', 'Seen', 'To see', 'See'], 1, '城市是「被看」的对象，用过去分词作状语。'],
  ['en', 'Hardly ______ when it began to rain.', ['he had arrived', 'had he arrived', 'he arrived', 'did he arrive'], 1, 'hardly 置于句首，主句部分倒装，且用过去完成时。'],
  ['en', 'Neither he nor I ______ right about this.', ['is', 'are', 'am', 'be'], 2, 'neither...nor 遵循就近原则，靠近 I，用 am。'],
  ['en', 'The more you practise, ______ progress you will make.', ['the more', 'more', 'the most', 'much more'], 0, 'the + 比较级, the + 比较级，表示「越……越……」。'],
  ['en', 'Success in study largely depends ______ good habits.', ['in', 'on', 'at', 'for'], 1, 'depend on 是固定搭配，表示「取决于」。'],
  ['en', 'The word "abandon" is closest in meaning to：', ['give up', 'take up', 'pick up', 'set up'], 0, 'abandon 意为放弃、抛弃，与 give up 同义。'],
  ['en', 'The word "reluctant" is closest in meaning to：', ['unwilling', 'ready', 'eager', 'curious'], 0, 'reluctant 意为不情愿的。'],
  ['en', 'The word "essential" is closest in meaning to：', ['necessary', 'optional', 'ordinary', 'extra'], 0, 'essential 意为必不可少的。'],
  ['en', 'The word "approximately" is closest in meaning to：', ['about', 'exactly', 'seldom', 'hardly'], 0, 'approximately 意为大约、近似。'],
  ['en', 'The phrase "look up to" means：', ['respect', 'search for', 'visit', 'ignore'], 0, 'look up to sb 意为敬仰、钦佩某人。'],
  ['en', 'The phrase "put off" means：', ['postpone', 'turn on', 'take off', 'give away'], 0, 'put off 意为推迟，与 postpone 同义。'],
  ['en', 'The phrase "run out of" means：', ['use up', 'run away', 'go out', 'come out'], 0, 'run out of 意为用完、耗尽。'],
  ['en', 'The phrase "turn down" means：', ['refuse', 'turn on', 'turn up', 'turn around'], 0, 'turn down 意为拒绝（请求）或调低（音量）。'],
  ['en', 'The noun form of "decide" is：', ['decision', 'decisive', 'decidedly', 'deciding'], 0, 'decide → decision（名词），decisive 是形容词。'],
  ['en', 'The adjective form of "success" is：', ['successful', 'successfully', 'succeed', 'succession'], 0, 'success → successful（形容词），successfully 是副词。'],
  ['en', 'The noun form of "able" is：', ['ability', 'ably', 'enable', 'disabled'], 0, 'able → ability（能力），enable 是动词。'],
  ['en', 'It took us ______ hour to finish the work.', ['a', 'an', 'the', '/'], 1, 'hour 首音是元音音素，用 an。'],
  ['en', 'You ______ finish the task today; there is no hurry.', ['must', 'needn\'t', 'can\'t', 'shouldn\'t'], 1, '后半句说不用急，说明不必今天完成，用 needn\'t。'],
  ['en', 'He is a student, ______?', ['is he', 'isn\'t he', 'does he', 'doesn\'t he'], 1, '前肯后否，谓语是 is，反意疑问用 isn\'t he。'],
  ['en', '______ it was raining hard, they went on working.', ['Although', 'Because', 'So', 'Unless'], 0, '前后是让步关系：尽管下雨仍继续工作。'],
  ['en', '______ he said at the meeting is quite important.', ['That', 'What', 'Which', 'It'], 1, '主语从句中 said 缺宾语，用 what 充当成分。'],
  ['en', 'It was in the library ______ I met him yesterday.', ['where', 'that', 'which', 'when'], 1, '强调句型 It is/was ... that ...，强调地点状语也用 that。'],
  ['en', 'By the end of last year, he ______ from college.', ['graduates', 'graduated', 'had graduated', 'has graduated'], 2, 'by the end of + 过去时间，主句用过去完成时。'],
  ['en', 'The girl ______ hair is long is my sister.', ['who', 'whose', 'which', 'whom'], 1, '表示「她的头发」，用关系代词所有格 whose。'],
  ['en', 'I would rather you ______ tomorrow.', ['come', 'came', 'will come', 'coming'], 1, 'would rather + 从句用一般过去时表示对现在的虚拟。'],
  ['en', 'No sooner ______ the station than the train left.', ['he reached', 'had he reached', 'he had reached', 'did he reach'], 1, 'no sooner 置于句首倒装，且用过去完成时 had he reached。']
];

let src = fs.readFileSync(FILE, 'utf8');
if (/id:"q31"/.test(src)) {
  console.log('已经拼过了（存在 q31），跳过。');
  process.exit(0);
}

const startId = 31;
const lines = NEW.map(([sub, q, opts, ans, exp], i) => {
  const id = 'q' + String(startId + i).padStart(2, '0');
  return JSON.stringify({ id, sub, q, opts, ans, exp });
});

// 用 ts 记时间仅为可读性，实际拼接保留原有结构
const head = src.replace(/\];\s*$/, '').replace(/\s+$/, '');
src = head + '\n,\n' + lines.join(',\n') + '\n];\n';
fs.writeFileSync(FILE, src);
console.log('已追加 ' + NEW.length + ' 道题（q31–q' + (startId + NEW.length - 1) + '），文件 ' + fs.statSync(FILE).size + ' 字节');
