/* 升本工坊 v3.2.0 · 主观题（计算 / 简答 / 翻译）
   ------------------------------------------------------------------
   客观题考「知不知道」，主观题考「写不写得出来」。
   三类题的作答方式不同，所以数据结构不同：

   数学 calc：q 题干 / steps 步骤 / ans 最终答案 / tip 易错点
              → 手写演算板上写，写完展开答案逐步对照
   计算机 short：q 题干 / points 踩分点数组 / ans 参考答案 / tip
              → 文本框作答，展开答案后按踩分点自评
   英语：type 分 cloze 选词填空 / proof 短文改错 / trans 翻译
        edit 是待改的句子数组（[{from,to,why}]），供改错题逐处对照

   所有题都带 ch，和章节名对齐，方便以后按章抽题。
*/
window.PRO_DATA = {

  /* ================= 高等数学 · 计算与解答 ================= */
  math: [
    { id:'pm01', ch:'m1', type:'calc',
      q:'求 $\\lim_{x\\to 0}\\dfrac{1-\\cos 2x}{x^{2}}$。',
      ans:'$2$',
      steps:[
        '认出 $1-\\cos 2x$ 是 $1-\\cos u$ 的形式，$u=2x\\to0$。',
        '用等价无穷小：$1-\\cos u\\sim\\dfrac{u^{2}}{2}=\\dfrac{4x^{2}}{2}=2x^{2}$。',
        '除掉分母：$\\dfrac{2x^{2}}{x^{2}}=2$。'
      ],
      tip:'$1-\\cos x\\sim\\frac{x^{2}}{2}$，系数 2 平方后变 4，再除以 2 得 2——这一步最容易漏。' },

    { id:'pm02', ch:'m1', type:'calc',
      q:'求 $\\lim_{x\\to\\infty}\\left(1+\\dfrac{2}{x}\\right)^{x}$。',
      ans:'$e^{2}$',
      steps:[
        '底数 →1，指数 →∞，是 $1^{\\infty}$ 型。',
        '套第二重要极限的推广：$\\lim\\left(1+\\frac{a}{x}\\right)^{x}=e^{a}$。',
        '这里 $a=2$，所以极限是 $e^{2}$。'
      ],
      tip:'也可以写 $e^{\\lim x\\ln(1+2/x)}$，指数上有加减时这条路更稳。' },

    { id:'pm03', ch:'m2', type:'calc',
      q:'设 $y=x^{2}e^{x}$，求 $y\'$ 与 $y\'\'$。',
      ans:'$y\'=(x^{2}+2x)e^{x}$，$y\'\'=(x^{2}+4x+2)e^{x}$',
      steps:[
        '乘积法则：$y\'=2xe^{x}+x^{2}e^{x}=(x^{2}+2x)e^{x}$。',
        '再求一次：$y\'\'=(2x+2)e^{x}+(x^{2}+2x)e^{x}$。',
        '合并：$(x^{2}+4x+2)e^{x}$。'
      ],
      tip:'每次求导都要对 $x^{2}$ 和 $e^{x}$ 各求一次，漏掉一边就少一项。' },

    { id:'pm04', ch:'m3', type:'calc',
      q:'求 $f(x)=x^{3}-3x^{2}+1$ 的单调区间与极值。',
      ans:'增区间 $(-\\infty,0)$ 与 $(2,+\\infty)$，减区间 $(0,2)$；极大值 $f(0)=1$，极小值 $f(2)=-3$',
      steps:[
        '$f\'(x)=3x^{2}-6x=3x(x-2)$，驻点 $x=0,2$。',
        '列表判号：$x<0$ 正，$0<x<2$ 负，$x>2$ 正。',
        '先增后减取极大：$f(0)=1$；先减后增取极小：$f(2)=8-12+1=-3$。'
      ],
      tip:'区间端点不算极值点；写单调区间时用开区间。' },

    { id:'pm05', ch:'m4', type:'calc',
      q:'求 $\\displaystyle\\int x\\ln x\\,dx$。',
      ans:'$\\dfrac{x^{2}}{2}\\ln x-\\dfrac{x^{2}}{4}+C$',
      steps:[
        '分部积分，按「反对幂三指」取 $u=\\ln x$，$dv=x\\,dx$。',
        '$du=\\dfrac{1}{x}dx$，$v=\\dfrac{x^{2}}{2}$。',
        '原式 $=\\dfrac{x^{2}}{2}\\ln x-\\int\\dfrac{x^{2}}{2}\\cdot\\dfrac{1}{x}dx=\\dfrac{x^{2}}{2}\\ln x-\\dfrac{x^{2}}{4}+C$。'
      ],
      tip:'对数一定要当 $u$，当 $dv$ 积不出来；最后别忘 $+C$。' },

    { id:'pm06', ch:'m5', type:'calc',
      q:'求 $\\displaystyle\\int_{0}^{1}xe^{x}\\,dx$。',
      ans:'$1$',
      steps:[
        '分部积分：$u=x$，$dv=e^{x}dx$，$v=e^{x}$。',
        '原函数 $=xe^{x}-e^{x}$。',
        '代入上下限：$(e-e)-(0-1)=1$。'
      ],
      tip:'定积分分部积分要带着上下限走，别算完原函数忘了代值。' },

    { id:'pm07', ch:'m6', type:'calc',
      q:'求微分方程 $y\'\'-3y\'+2y=0$ 的通解。',
      ans:'$y=C_{1}e^{x}+C_{2}e^{2x}$',
      steps:[
        '特征方程 $r^{2}-3r+2=0$。',
        '因式分解：$(r-1)(r-2)=0$，$r_1=1,r_2=2$。',
        '两个不同实根，通解 $y=C_{1}e^{x}+C_{2}e^{2x}$。'
      ],
      tip:'重根要写 $(C_1+C_2x)e^{rx}$，共轭复根要写三角函数，三种情况别混。' },

    { id:'pm08', ch:'m8', type:'calc',
      q:'设 $z=x^{2}y+e^{xy}$，求全微分 $dz$。',
      ans:'$dz=(2xy+ye^{xy})dx+(x^{2}+xe^{xy})dy$',
      steps:[
        '对 $x$ 求偏导（$y$ 当常数）：$z_x=2xy+ye^{xy}$。',
        '对 $y$ 求偏导（$x$ 当常数）：$z_y=x^{2}+xe^{xy}$。',
        '$dz=z_x dx+z_y dy$，代进去即可。'
      ],
      tip:'$e^{xy}$ 对 $x$ 求导要乘内层导数 $y$，对 $y$ 求导要乘 $x$，这是主要失分点。' },

    { id:'pm09', ch:'m9', type:'calc',
      q:'计算 $\\displaystyle\\iint_{D}(x+y)\\,d\\sigma$，其中 $D=[0,1]\\times[0,1]$。',
      ans:'$1$',
      steps:[
        '矩形区域可直接拆成累次积分：$\\int_0^1dx\\int_0^1(x+y)dy$。',
        '内层：$\\left[xy+\\dfrac{y^{2}}{2}\\right]_0^1=x+\\dfrac{1}{2}$。',
        '外层：$\\dfrac{1}{2}+\\dfrac{1}{2}=1$。'
      ],
      tip:'矩形域先积谁都行；非矩形域必须先画图定限。' },

    { id:'pm10', ch:'m11', type:'calc',
      q:'计算三阶行列式 $\\begin{vmatrix}2&1&0\\\\1&2&1\\\\0&1&2\\end{vmatrix}$。',
      ans:'$4$',
      steps:[
        '按第一行展开：$2\\begin{vmatrix}2&1\\\\1&2\\end{vmatrix}-1\\begin{vmatrix}1&1\\\\0&2\\end{vmatrix}+0$。',
        '两个二阶：$4-1=3$，$2-0=2$。',
        '$2\\times3-1\\times2=4$。'
      ],
      tip:'展开符号是「正负正」；这一题也可以先化三角，但直接展开更快。' },

    { id:'pm11', ch:'m12', type:'calc',
      q:'设 $A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$，求 $A^{-1}$。',
      ans:'$\\begin{pmatrix}-2&1\\\\1.5&-0.5\\end{pmatrix}$',
      steps:[
        '$|A|=1\\times4-2\\times3=-2\\neq0$，可逆。',
        '二阶口诀：主对角互换，副对角变号，得 $\\begin{pmatrix}4&-2\\\\-3&1\\end{pmatrix}$。',
        '除以 $|A|=-2$：$\\begin{pmatrix}-2&1\\\\1.5&-0.5\\end{pmatrix}$。'
      ],
      tip:'除以的是行列式，不是 2；副对角两个元素变号后位置不动。' },

    { id:'pm12', ch:'m14', type:'calc',
      q:'求齐次线性方程组 $\\begin{cases}x_1+x_2+x_3=0\\\\x_1-x_2+x_3=0\\end{cases}$ 的基础解系。',
      ans:'$\\xi=(-1,0,1)^{T}$，基础解系含 1 个向量',
      steps:[
        '系数矩阵化行阶梯形：两式相减得 $2x_2=0$，即 $x_2=0$。',
        '回代得 $x_1+x_3=0$，即 $x_1=-x_3$。',
        '秩 $r=2$，未知数 $n=3$，基础解系含 $n-r=1$ 个向量。',
        '取 $x_3=1$，得 $\\xi=(-1,0,1)^{T}$。'
      ],
      tip:'基础解系个数一定是 $n-r$，写多了写少了都说明秩算错了。' }
  ],

  /* ================= 计算机基础 · 简答与综合应用 ================= */
  cs: [
    { id:'pc01', ch:'一、计算机基础知识', type:'short',
      q:'简述冯·诺依曼体系结构的五大部件及其作用。',
      points:['运算器：完成算术与逻辑运算','控制器：取指、译码、发控制信号','存储器：存放程序和数据','输入设备：把外部信息送进计算机','输出设备：把结果送出'],
      ans:'运算器与控制器合称 CPU，负责运算和控制；存储器存放程序与数据；输入设备负责送入信息；输出设备负责输出结果。核心思想是「程序存储」：程序和数据一样以二进制形式存在存储器里，按地址顺序执行。',
      tip:'五个部件少写一个就扣一分；「程序存储」这个核心思想要单独说一句。' },

    { id:'pc02', ch:'一、计算机基础知识', type:'short',
      q:'原码、反码、补码有什么区别？为什么计算机用补码存负数？',
      points:['正数三码相同','负数反码是原码按位取反','负数补码是反码末位加 1','补码把减法变成加法','补码的 0 只有一种表示'],
      ans:'正数的原码、反码、补码完全一样。负数：反码是原码除符号位外按位取反，补码是反码加 1。用补码的好处有两条：一是减法可以统一成加法，硬件只需一套加法器；二是 0 只有唯一表示，不会出现 +0 和 −0 两个零。',
      tip:'「符号位不变」这个前提不能漏；补码的 0 唯一是很常考的加分点。' },

    { id:'pc03', ch:'二、计算机软硬件基础', type:'short',
      q:'简述存储器的层次结构，并说明这样分层的原因。',
      points:['寄存器—Cache—主存—辅存 四层','越靠上越快越贵容量越小','Cache 解决速度差','局部性原理是分层依据'],
      ans:'从快到慢依次是寄存器、高速缓存 Cache、主存、辅存。越往上速度越快、价格越高、容量越小。分层的依据是程序访问的局部性原理：短时间内集中访问少量数据，所以把热数据放在快而小的存储里，用低成本换来接近高成本的速度。',
      tip:'要答出「局部性原理」，只说「为了快」拿不到满分。' },

    { id:'pc04', ch:'四、网络与信息安全', type:'short',
      q:'简述 OSI 七层模型的层次名称，并说明 TCP/IP 四层如何对应。',
      points:['物理层、数据链路层、网络层、传输层、会话层、表示层、应用层','TCP/IP：网络接口层、网际层、传输层、应用层','OSI 是理论参考模型，TCP/IP 是实际使用的协议栈'],
      ans:'OSI 自下而上为物理层、数据链路层、网络层、传输层、会话层、表示层、应用层。TCP/IP 四层把 OSI 的物理层与数据链路层合并为网络接口层，把会话层、表示层、应用层合并为应用层，网络层对应网际层，传输层不变。',
      tip:'顺序不能颠倒；「OSI 理论、TCP/IP 实际」这句话是标准答案的收尾。' },

    { id:'pc05', ch:'四、网络与信息安全', type:'short',
      q:'某公司分到 192.168.10.0/24，需要划分成 4 个等长子网，写出子网掩码和每个子网的地址范围。',
      points:['借 2 位主机位，掩码 255.255.255.192','块大小 64','四个子网：.0/.64/.128/.192','每个子网可用主机 62 个'],
      ans:'划分 4 个子网要借 2 位，掩码变成 /26，即 255.255.255.192。块大小 256−192=64，四个子网网络地址是 192.168.10.0、.64、.128、.192，广播地址分别是 .63、.127、.191、.255，每个子网可用主机 62 个。',
      tip:'可用主机数是 2^6−2=62，减 2 是去掉网络地址和广播地址。' },

    { id:'pc06', ch:'四、网络与信息安全', type:'short',
      q:'计算机病毒有哪些主要特征？日常如何防范？',
      points:['传染性、潜伏性、隐蔽性、破坏性、可触发性','不点陌生链接与附件','及时打补丁、更新杀毒库','重要数据定期备份','U 盘等移动介质先查毒'],
      ans:'主要特征：传染性（能自我复制传播）、潜伏性（可长期不动）、隐蔽性（不易被发现）、破坏性（破坏数据或系统）、可触发性（特定条件才发作）。防范上：不打开陌生链接和附件，系统和软件及时打补丁，杀毒软件保持更新，重要数据定期离线备份，移动存储设备接入前先扫描。',
      tip:'五个特征答全；防范措施要落到「备份」和「补丁」这两个具体动作上。' },

    { id:'pc07', ch:'五、算法与程序设计', type:'short',
      q:'什么是时间复杂度？比较冒泡排序与快速排序在最好、最坏情况下的复杂度。',
      points:['时间复杂度描述运算次数随规模增长的趋势','冒泡：最好 O(n)（加标志位）、最坏 O(n²)、平均 O(n²)','快排：最好/平均 O(n log n)、最坏 O(n²)','快排最坏出现在已有序且取端点为基准'],
      ans:'时间复杂度是算法执行的基本运算次数随问题规模 n 增长的量级，用大 O 表示，关注的是趋势不是具体秒数。冒泡排序加标志位后最好情况 O(n)，最坏与平均都是 O(n²)。快速排序平均和最好 O(n log n)，最坏 O(n²)，出现在每次划分极不均衡时（例如已有序且取端点为基准）。',
      tip:'快排最坏是 O(n²)，别写成 O(n log n)；「已有序时取端点作基准」是标准反例。' },

    { id:'pc08', ch:'六、数据库技术', type:'short',
      q:'简述数据库的三级模式结构与两级映像，并说明它们的作用。',
      points:['外模式（用户视图）','模式（概念模式，全局逻辑结构）','内模式（物理存储结构）','外模式/模式映像 → 逻辑独立性','模式/内模式映像 → 物理独立性'],
      ans:'三级模式是外模式（面向用户的局部视图）、模式（全局逻辑结构）、内模式（物理存储结构）。两级映像是外模式/模式映像和模式/内模式映像。前者保证逻辑独立性——模式改变时只需改映像，应用程序不动；后者保证物理独立性——存储结构改变时模式可以不变。',
      tip:'两个独立性要分别对应到两个映像，写反了等于没答。' },

    { id:'pc09', ch:'六、数据库技术', type:'short',
      q:'主键、外键、候选键分别是什么？举例说明外键的作用。',
      points:['候选键：能唯一标识元组且无冗余的属性组','主键：从候选键中选定的一个','外键：本表中引用另一表主键的属性','外键保证参照完整性'],
      ans:'候选键是能唯一标识一条元组、且不含多余属性的属性组，一个表可以有多个；主键是从中选定的那一个；外键是本表中引用另一张表主键（或候选键）的属性。外键的作用是保证参照完整性：例如「选课」表里的学号必须是「学生」表里存在的学号，不能凭空出现。',
      tip:'要举一个具体例子，只背定义拿不到满分。' },

    { id:'pc10', ch:'六、数据库技术', type:'short',
      q:'写出 SQL：查询「计算机」专业成绩大于 80 分的学生的学号与姓名，按成绩降序排列。',
      points:['SELECT 学号, 姓名','FROM 学生表 JOIN 成绩表 ON 学号','WHERE 专业=\'计算机\' AND 成绩>80','ORDER BY 成绩 DESC'],
      ans:"SELECT S.学号, S.姓名 FROM 学生 S JOIN 成绩 C ON S.学号=C.学号 WHERE S.专业='计算机' AND C.成绩>80 ORDER BY C.成绩 DESC;",
      tip:'ORDER BY 必须放最后；DESC 不能省，省了就是升序。' },

    { id:'pc11', ch:'七、计算机新技术', type:'short',
      q:'云计算有哪三种服务模式？各举一个例子。',
      points:['IaaS 基础设施即服务','PaaS 平台即服务','SaaS 软件即服务','例子：云服务器 / 应用托管平台 / 在线办公套件'],
      ans:'IaaS（基础设施即服务）提供虚拟机、存储、网络等底层资源，例如云服务器；PaaS（平台即服务）提供运行环境和中间件，开发者只部署代码，例如应用托管平台；SaaS（软件即服务）直接提供可用的软件，用户通过浏览器使用，例如在线文档与在线办公套件。',
      tip:'三层是从底层到上层，越往上用户管得越少；例子要对应正确层级。' },

    { id:'pc12', ch:'七、计算机新技术', type:'short',
      q:'大数据「4V」指什么？大数据与云计算是什么关系？',
      points:['Volume 体量大','Variety 类型多样','Velocity 速度快','Value 价值密度低','云计算提供算力，大数据提供分析对象'],
      ans:'4V 是 Volume（数据体量大）、Variety（类型多样，结构化与非结构化并存）、Velocity（产生和处理速度快）、Value（单条价值密度低但整体价值高）。两者的关系是互补：大数据是分析对象，云计算提供存储与算力，没有云计算很难处理大数据。',
      tip:'Value 要说明「密度低、总价值高」，只说「有价值」等于没说。' }
  ],

  /* ================= 大学英语 · 主观题型 ================= */
  en: [
    /* ---- 选词填空：从 5 个词里选 4 个填进短文 ---- */
    { id:'pe01', ch:'选词填空', type:'cloze',
      q:'从下面五个词中选四个，填入短文的空格（每个词只用一次）。',
      bank:['achieve','balance','challenge','effort','opportunity'],
      text:'Studying for the entrance exam is a real {{1}}. What matters is not how long you sit at the desk, but whether you can keep a {{2}} between study and rest. Every small {{3}} adds up, and the {{4}} to sit the exam is itself a privilege.',
      ans:['challenge','balance','effort','opportunity'],
      why:'第 1 空需要名词作表语，与 real 搭配的是 challenge；keep a balance 是固定搭配；small effort 搭配自然；the opportunity to do sth. 是固定结构。achieve 是动词，五空里没有谓语位置需要它。' },

    { id:'pe02', ch:'选词填空', type:'cloze',
      q:'从下面五个词中选四个，填入短文的空格（每个词只用一次）。',
      bank:['available','concentrate','distract','effective','review'],
      text:'A quiet room makes it easier to {{1}} on what you are reading. Phones are the most common {{2}} source: a single notification is enough to break your attention. A short {{3}} after each chapter is more {{4}} than reading the whole book twice.',
      ans:['concentrate','distract','review','effective'],
      why:'concentrate on 是固定搭配；distract 作定语修饰 source，表示「让人分心的」；a short review 名词搭配；more effective than 比较级。available 是形容词，四个空里没有合适位置。' },

    { id:'pe03', ch:'选词填空', type:'cloze',
      q:'从下面五个词中选四个，填入短文的空格（每个词只用一次）。',
      bank:['demand','independent','motivate','pressure','progress'],
      text:'Unlike high school, college study is far more {{1}}: nobody checks your homework. What {{2}} you forward is not the teacher but your own goal. Under this kind of {{3}}, some students make rapid {{4}}, while others fall behind quietly.',
      ans:['independent','motivate','pressure','progress'],
      why:'more independent 形容词作表语；what motivates you 需要第三人称单数动词；under pressure 固定搭配；make progress 是不可数名词搭配。demand 与 under 搭配不通。' },

    { id:'pe04', ch:'选词填空', type:'cloze',
      q:'从下面五个词中选四个，填入短文的空格（每个词只用一次）。',
      bank:['accurate','approach','confident','improve','method'],
      text:'The best {{1}} to vocabulary is not memorising a list, but meeting words again and again in context. Keep a small notebook, and be {{2}} about what you really know. With a {{3}} that suits you, your reading speed will {{4}} within weeks.',
      ans:['approach','accurate','method','improve'],
      why:'the best approach to 是固定搭配；be accurate about 表示「对……有准确判断」；a method that suits you 名词被定语从句修饰；will improve 需要动词原形。confident 与 be...about 搭配不如 accurate 贴切。' },

    /* ---- 短文改错：逐处改 ---- */
    { id:'pe05', ch:'短文改错', type:'proof',
      q:'下面一段有 3 处错误，找出并改正。',
      text:'I have been studied English for six years. Last week I find a good way to remember new words. Now I review them every night, and it works much more better than before.',
      edits:[
        { from:'have been studied', to:'have been studying', why:'现在完成进行时，be 后面要用动词的 -ing 形式。' },
        { from:'I find', to:'I found', why:'时间状语 Last week 是过去时间，谓语要用一般过去时。' },
        { from:'much more better', to:'much better', why:'better 已经是比较级，前面不能再加 more，much 用来修饰比较级。' }
      ],
      tip:'改错先看时态，再看搭配，最后看比较级和冠词——这三类占改错题的大半。' },

    { id:'pe06', ch:'短文改错', type:'proof',
      q:'下面一段有 3 处错误，找出并改正。',
      text:'There are many students who fond of playing games at night. If I were you, I will go to bed before eleven. Enough sleep is the base of efficient study, and it is also the key of good health.',
      edits:[
        { from:'who fond of', to:'who are fond of', why:'定语从句缺系动词，be fond of 是固定搭配。' },
        { from:'I will go', to:'I would go', why:'If I were you 是虚拟语气，主句要用 would + 动词原形。' },
        { from:'the key of', to:'the key to', why:'the key to sth. 是固定搭配，表示「……的关键」。' }
      ],
      tip:'看到 If I were you 就要条件反射地找 would；the key to 是高频固定搭配。' },

    { id:'pe07', ch:'短文改错', type:'proof',
      q:'下面一段有 3 处错误，找出并改正。',
      text:'My teacher suggested me to read English novels. At first I could hardly understand nothing. But after two months, I am used to read twenty minutes every day and I enjoy it.',
      edits:[
        { from:'suggested me to read', to:'suggested that I (should) read', why:'suggest 不能接 sb. to do，要接从句或动名词。' },
        { from:'understand nothing', to:'understand anything', why:'hardly 本身是否定词，双重否定会变成肯定，要用 anything。' },
        { from:'used to read', to:'used to reading', why:'be used to doing 表示「习惯于」，to 是介词。' }
      ],
      tip:'suggest / advise 的搭配要分清；be used to doing 与 used to do 意思完全不同。' },

    { id:'pe08', ch:'短文改错', type:'proof',
      q:'下面一段有 3 处错误，找出并改正。',
      text:'Comparing with last term, my grades have improved a lot. The reason why I made progress is because I changed my study habits. Now I spend more time on review than I do on doing new exercises.',
      edits:[
        { from:'Comparing with', to:'Compared with', why:'compare 与主语是被动关系，用过去分词作状语。' },
        { from:'is because', to:'is that', why:'The reason why... is that... 是固定句式，不能用 because。' },
        { from:'than I do on doing', to:'than on doing', why:'比较结构前后要对称，前面是 spend time on review，后面不需要再补 do。' }
      ],
      tip:'Compared with / compared to 作状语是固定用法，不能用 Comparing。' },

    /* ---- 英译汉 ---- */
    { id:'pe09', ch:'英译汉', type:'trans',
      q:'把下面这句话译成中文，注意 it 的形式主语。',
      text:'It is not how much time you spend that matters, but how much you actually get done.',
      ans:'重要的不是你花了多少时间，而是你实际完成了多少。',
      why:'It is ... that ... 是强调句，强调的部分是 not how much time you spend；not...but... 译成「不是……而是……」。matter 在这里是动词「要紧、重要」。' },

    { id:'pe10', ch:'英译汉', type:'trans',
      q:'把下面这句话译成中文，注意被动语态的处理。',
      text:'Students who are constantly compared with others are more likely to lose confidence in themselves.',
      ans:'经常被拿来和别人比较的学生，更容易对自己失去信心。',
      why:'who 引导的定语从句前置译成「……的学生」更符合中文习惯；be likely to 译成「更容易」；lose confidence in oneself 是「对自己失去信心」。' },

    { id:'pe11', ch:'英译汉', type:'trans',
      q:'把下面这句话译成中文，注意 as long as 引导的条件。',
      text:'As long as you review what you have learned every week, you will not forget it as quickly as you fear.',
      ans:'只要你每周复习学过的东西，它就不会像你担心的那样忘得那么快。',
      why:'as long as 是「只要」；what you have learned 译成「学过的东西」；not as...as 是「不像……那样」。' },

    { id:'pe12', ch:'英译汉', type:'trans',
      q:'把下面这句话译成中文，注意 rather than 的对比。',
      text:'The purpose of the exam is to check what you can do, rather than to rank you among your classmates.',
      ans:'考试的目的是检验你能做什么，而不是把你在同学中排名。',
      why:'rather than 连接两个并列的不定式，译成「而不是」；rank 作动词是「排名、排列」；among your classmates 是「在同学之中」。' },

    /* ---- 汉译英 ---- */
    { id:'pe13', ch:'汉译英', type:'trans',
      q:'把下面这句话译成英文，用上 not...until 结构。',
      text:'直到考试前一个月，我才意识到基础有多重要。',
      ans:'It was not until one month before the exam that I realized how important the basics were.',
      why:'「直到……才」用 not...until；为了强调时间状语可以用 It was not until... that... 的强调句。realize 后面接宾语从句，注意时态一致（过去时）。' },

    { id:'pe14', ch:'汉译英', type:'trans',
      q:'把下面这句话译成英文，用上 the more...the more 结构。',
      text:'你练得越多，考场上就越不容易紧张。',
      ans:'The more you practise, the less nervous you will be in the exam.',
      why:'「越……越……」用 The more..., the more... 结构，两个分句都用陈述语序；nervous 的比较级是 less nervous（表示「不那么紧张」）。' },

    { id:'pe15', ch:'汉译英', type:'trans',
      q:'把下面这句话译成英文，注意「值得」的表达。',
      text:'这本书值得再读一遍，它改变了我对时间的看法。',
      ans:'This book is worth reading again; it changed the way I look at time.',
      why:'be worth doing 后面接动名词，不能接 to do；「改变了我对……的看法」用 change the way I look at...，way 后面是定语从句。' },

    { id:'pe16', ch:'汉译英', type:'trans',
      q:'把下面这句话译成英文，用上强调句。',
      text:'正是那些看起来没用的小习惯，最后决定了结果。',
      ans:'It is those small habits that seem useless that decide the final result in the end.',
      why:'强调句 It is ... that ...；被强调部分是 those small habits，后面跟定语从句 that seem useless。注意两个 that 的作用不同，一个引导强调句，一个引导定语从句。' }
  ]
};
