/* 升本工坊 v3.11.0 · 数学扩容（一）：线代例题 + 题型卡补齐
   原来的例题精讲（MATH_EX）只写到 m10，线代四章点进去是空的；
   题型卡 m5–m10 每章只有 2–3 个，也补到 4 个。
   来源：四川省《高等数学》考试要求（含线性代数：行列式、矩阵、向量、线性方程组）
*/
(function () {
  var EX = window.MATH_EX || {};
  window.MATH_EX = EX;

  /* ---------- 十一、行列式 ---------- */
  EX.m11 = [
    { title: "三阶行列式按第一行展开",
      problem: "计算 $D=\\begin{vmatrix}1&2&3\\\\4&5&6\\\\7&8&10\\end{vmatrix}$",
      steps: [
        "按第一行展开：$D=1\\cdot\\begin{vmatrix}5&6\\\\8&10\\end{vmatrix}-2\\cdot\\begin{vmatrix}4&6\\\\7&10\\end{vmatrix}+3\\cdot\\begin{vmatrix}4&5\\\\7&8\\end{vmatrix}$。",
        "逐个算二阶：$5\\times10-6\\times8=2$。",
        "$4\\times10-6\\times7=-2$。",
        "$4\\times8-5\\times7=-3$。",
        "回代：$D=1\\times2-2\\times(-2)+3\\times(-3)=2+4-9=-3$。"
      ],
      answer: "$D=-3$",
      tip: "展开时符号是 $+-+-$ 交替，第二项前面那个负号最容易漏。" },

    { title: "用「某行乘 k 加到另一行」造零再降阶",
      problem: "计算 $D=\\begin{vmatrix}2&4&6\\\\1&3&5\\\\1&2&3\\end{vmatrix}$",
      steps: [
        "观察第一行正好是第三行的 2 倍：$r_1=2r_3$。",
        "做 $r_1-2r_3$，第一行变成 $(0,0,0)$。",
        "有一行全为 0 的行列式等于 0。",
        "结论：$D=0$。"
      ],
      answer: "$D=0$",
      tip: "先找行（列）之间的倍数关系，比硬展开快十倍；两行成比例必为 0。" },

    { title: "上三角行列式等于对角元之积",
      problem: "计算 $D=\\begin{vmatrix}2&5&1&3\\\\0&3&4&2\\\\0&0&5&1\\\\0&0&0&4\\end{vmatrix}$",
      steps: [
        "主对角线下方全为 0，是上三角行列式。",
        "上（下）三角行列式的值等于主对角线元素之积。",
        "$D=2\\times3\\times5\\times4$。",
        "$D=120$。"
      ],
      answer: "$D=120$",
      tip: "用行变换化三角是通用打法，注意「换行要变号、倍加不变号」。" },

    { title: "行列式的倍乘性质",
      problem: "已知 $A$ 是 3 阶矩阵，$|A|=2$，求 $|2A|$。",
      steps: [
        "性质：$|kA|=k^{n}|A|$，其中 $n$ 是阶数，因为每一行都乘了 $k$。",
        "这里 $n=3$，$k=2$。",
        "$|2A|=2^{3}\\times|A|=8\\times2$。",
        "$|2A|=16$。"
      ],
      answer: "$|2A|=16$",
      tip: "最容易错成 $2\\times2=4$：矩阵乘系数是「每一行都乘」，不是只乘一个元素。" },

    { title: "用伴随矩阵求逆",
      problem: "设 $A=\\begin{pmatrix}2&1\\\\1&1\\end{pmatrix}$，求 $A^{-1}$。",
      steps: [
        "先算行列式：$|A|=2\\times1-1\\times1=1\\neq0$，可逆。",
        "二阶矩阵的伴随矩阵是「主对角互换、副对角变号」：$A^{*}=\\begin{pmatrix}1&-1\\\\-1&2\\end{pmatrix}$。",
        "套公式 $A^{-1}=\\dfrac{1}{|A|}A^{*}$。",
        "$A^{-1}=\\begin{pmatrix}1&-1\\\\-1&2\\end{pmatrix}$。",
        "验算：$AA^{-1}=\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}$，正确。"
      ],
      answer: "$A^{-1}=\\begin{pmatrix}1&-1\\\\-1&2\\end{pmatrix}$",
      tip: "二阶求逆有口诀「主对调、副变号、除以行列式」，三阶及以上就老老实实算伴随或行变换。" }
  ];

  /* ---------- 十二、矩阵 ---------- */
  EX.m12 = [
    { title: "矩阵乘法不满足交换律",
      problem: "设 $A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$，$B=\\begin{pmatrix}0&1\\\\1&0\\end{pmatrix}$，求 $AB$ 与 $BA$。",
      steps: [
        "$AB$：第一行乘 B 的各列，$(1,2)\\cdot(0,1)^{T}=2$，$(1,2)\\cdot(1,0)^{T}=1$。",
        "第二行：$(3,4)\\cdot(0,1)^{T}=4$，$(3,4)\\cdot(1,0)^{T}=3$。",
        "所以 $AB=\\begin{pmatrix}2&1\\\\4&3\\end{pmatrix}$。",
        "$BA$：$B$ 只交换两行，$BA=\\begin{pmatrix}3&4\\\\1&2\\end{pmatrix}$。",
        "$AB\\neq BA$，说明矩阵乘法一般不可交换。"
      ],
      answer: "$AB=\\begin{pmatrix}2&1\\\\4&3\\end{pmatrix}$，$BA=\\begin{pmatrix}3&4\\\\1&2\\end{pmatrix}$",
      tip: "只有数量矩阵 $kE$ 与任何同阶矩阵都可交换，这一条常考判断。" },

    { title: "找规律求矩阵的高次幂",
      problem: "设 $A=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$，求 $A^{n}$。",
      steps: [
        "先算低次找规律：$A^{2}=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}=\\begin{pmatrix}1&2\\\\0&1\\end{pmatrix}$。",
        "$A^{3}=A^{2}A=\\begin{pmatrix}1&3\\\\0&1\\end{pmatrix}$。",
        "规律：右上角每次加 1，其余不变，即 $A^{n}=\\begin{pmatrix}1&n\\\\0&1\\end{pmatrix}$。",
        "可用归纳法验证：若 $A^{k}$ 成立，则 $A^{k+1}=A^{k}A$ 右上角为 $k+1$。"
      ],
      answer: "$A^{n}=\\begin{pmatrix}1&n\\\\0&1\\end{pmatrix}$",
      tip: "把 $A$ 写成 $E+N$（$N$ 是幂零矩阵）再用二项式定理，也能得到同一结果。" },

    { title: "用初等行变换求逆矩阵",
      problem: "设 $A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$，求 $A^{-1}$。",
      steps: [
        "构造 $(A\\,|\\,E)=\\begin{pmatrix}1&2&1&0\\\\3&4&0&1\\end{pmatrix}$。",
        "$r_2-3r_1$：$\\begin{pmatrix}1&2&1&0\\\\0&-2&-3&1\\end{pmatrix}$。",
        "$r_2\\div(-2)$：$\\begin{pmatrix}1&2&1&0\\\\0&1&1.5&-0.5\\end{pmatrix}$。",
        "$r_1-2r_2$：$\\begin{pmatrix}1&0&-2&1\\\\0&1&1.5&-0.5\\end{pmatrix}$。",
        "左边化成单位阵，右边就是 $A^{-1}=\\begin{pmatrix}-2&1\\\\1.5&-0.5\\end{pmatrix}$。"
      ],
      answer: "$A^{-1}=\\begin{pmatrix}-2&1\\\\1.5&-0.5\\end{pmatrix}$",
      tip: "只能做行变换；一旦对列动手，右边就不是逆矩阵了。" },

    { title: "求矩阵的秩",
      problem: "求 $A=\\begin{pmatrix}1&2&3\\\\2&4&6\\\\1&1&1\\end{pmatrix}$ 的秩。",
      steps: [
        "$r_2-2r_1$ 得第二行全 0：$\\begin{pmatrix}1&2&3\\\\0&0&0\\\\1&1&1\\end{pmatrix}$。",
        "$r_3-r_1$：$\\begin{pmatrix}1&2&3\\\\0&0&0\\\\0&-1&-2\\end{pmatrix}$。",
        "交换二、三行并整理，得两个非零行，且不成比例。",
        "非零行数为 2，故 $r(A)=2$。"
      ],
      answer: "$r(A)=2$",
      tip: "秩 = 行阶梯形中非零行的个数，与是否继续化成最简形无关。" },

    { title: "解矩阵方程 AX=B",
      problem: "设 $A=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$，$B=\\begin{pmatrix}1\\\\2\\end{pmatrix}$，解 $AX=B$。",
      steps: [
        "$|A|=1\\neq0$，$A$ 可逆，$X=A^{-1}B$。",
        "求逆：$A^{-1}=\\begin{pmatrix}1&-1\\\\0&1\\end{pmatrix}$。",
        "相乘：第一行 $1\\times1+(-1)\\times2=-1$，第二行 $0\\times1+1\\times2=2$。",
        "$X=\\begin{pmatrix}-1\\\\2\\end{pmatrix}$。",
        "代回验算：$AX=\\begin{pmatrix}1\\\\2\\end{pmatrix}=B$，正确。"
      ],
      answer: "$X=\\begin{pmatrix}-1\\\\2\\end{pmatrix}$",
      tip: "$AX=B$ 左乘 $A^{-1}$；若是 $XA=B$，就要右乘，方向搞反结果全错。" }
  ];

  /* ---------- 十三、向量组的线性相关性 ---------- */
  EX.m13 = [
    { title: "用「成比例」秒判线性相关",
      problem: "判断 $\\alpha_1=(1,2,3)^{T}$，$\\alpha_2=(2,4,6)^{T}$ 是否线性相关。",
      steps: [
        "观察分量：$\\alpha_2=2\\alpha_1$。",
        "存在不全为零的数 $k_1=-2,k_2=1$ 使 $-2\\alpha_1+\\alpha_2=0$。",
        "按定义，这组向量线性相关。",
        "等价说法：两个向量相关 ⇔ 对应分量成比例。"
      ],
      answer: "线性相关",
      tip: "含零向量的向量组一定相关；向量个数大于维数也一定相关。" },

    { title: "求极大无关组与秩",
      problem: "求 $\\alpha_1=(1,1,0)^{T}$，$\\alpha_2=(0,1,1)^{T}$，$\\alpha_3=(1,0,-1)^{T}$ 的秩与一个极大无关组。",
      steps: [
        "把向量按列排成矩阵 $A=(\\alpha_1,\\alpha_2,\\alpha_3)$。",
        "做行变换化阶梯形：$r_2-r_1$，$r_3$ 整理后只剩两个非零行。",
        "也可以直接看关系：$\\alpha_1-\\alpha_2=(1,0,-1)^{T}=\\alpha_3$。",
        "所以三向量相关，秩为 2，$\\{\\alpha_1,\\alpha_2\\}$ 是一个极大无关组。"
      ],
      answer: "秩 $r=2$，极大无关组取 $\\{\\alpha_1,\\alpha_2\\}$",
      tip: "极大无关组不唯一，但所含向量个数一定等于秩，这是唯一确定的。" },

    { title: "用秩判断向量组的相关性",
      problem: "设 $\\alpha_1=(1,0,0)^{T}$，$\\alpha_2=(0,1,0)^{T}$，$\\alpha_3=(0,0,1)^{T}$，$\\alpha_4=(1,1,1)^{T}$，判断其相关性。",
      steps: [
        "4 个 3 维向量，向量个数大于维数。",
        "定理：$m$ 个 $n$ 维向量，若 $m>n$，必线性相关。",
        "所以这组向量必定线性相关。",
        "具体关系：$\\alpha_4=\\alpha_1+\\alpha_2+\\alpha_3$。"
      ],
      answer: "线性相关，且 $\\alpha_4=\\alpha_1+\\alpha_2+\\alpha_3$",
      tip: "这条定理能省掉全部计算，看到「个数 > 维数」直接判相关。" },

    { title: "求向量在基下的坐标",
      problem: "在基 $\\alpha_1=(1,1)^{T}$，$\\alpha_2=(1,-1)^{T}$ 下，求 $\\beta=(3,1)^{T}$ 的坐标。",
      steps: [
        "设 $\\beta=x_1\\alpha_1+x_2\\alpha_2$。",
        "分量形式：$x_1+x_2=3$，$x_1-x_2=1$。",
        "两式相加得 $2x_1=4$，$x_1=2$；相减得 $x_2=1$。",
        "坐标为 $(2,1)^{T}$。",
        "验算：$2(1,1)+(1,-1)=(3,1)$，正确。"
      ],
      answer: "坐标为 $(2,1)^{T}$",
      tip: "求坐标本质就是解线性方程组，把基向量按列排成矩阵再解即可。" },

    { title: "施密特正交化",
      problem: "将 $\\alpha_1=(1,1,0)^{T}$，$\\alpha_2=(1,0,1)^{T}$ 正交化并单位化。",
      steps: [
        "取 $\\beta_1=\\alpha_1=(1,1,0)^{T}$。",
        "算内积：$(\\alpha_2,\\beta_1)=1$，$(\\beta_1,\\beta_1)=2$。",
        "$\\beta_2=\\alpha_2-\\dfrac{1}{2}\\beta_1=(1,0,1)^{T}-(0.5,0.5,0)^{T}=(0.5,-0.5,1)^{T}$。",
        "单位化：$\\|\\beta_1\\|=\\sqrt2$，$\\|\\beta_2\\|=\\sqrt{1.5}$。",
        "$e_1=\\dfrac{1}{\\sqrt2}(1,1,0)^{T}$，$e_2=\\dfrac{1}{\\sqrt{1.5}}(0.5,-0.5,1)^{T}$。"
      ],
      answer: "$e_1=\\frac{1}{\\sqrt2}(1,1,0)^{T}$，$e_2=\\frac{1}{\\sqrt{1.5}}(0.5,-0.5,1)^{T}$",
      tip: "减的是在「已正交化」向量上的投影，拿原始向量去减，后面算出来的就不正交了。" }
  ];

  /* ---------- 十四、线性方程组 ---------- */
  EX.m14 = [
    { title: "齐次方程组的基础解系",
      problem: "求齐次方程组 $x_1+x_2+x_3=0$ 的基础解系。",
      steps: [
        "系数矩阵秩 $r=1$，未知数 $n=3$。",
        "基础解系含 $n-r=2$ 个向量。",
        "取 $x_2,x_3$ 为自由未知量，$x_1=-x_2-x_3$。",
        "令 $(x_2,x_3)=(1,0)$，得 $\\xi_1=(-1,1,0)^{T}$。",
        "令 $(x_2,x_3)=(0,1)$，得 $\\xi_2=(-1,0,1)^{T}$。"
      ],
      answer: "$\\xi_1=(-1,1,0)^{T}$，$\\xi_2=(-1,0,1)^{T}$",
      tip: "自由未知量取单位向量最省事；通解写成 $k_1\\xi_1+k_2\\xi_2$。" },

    { title: "非齐次方程组的通解",
      problem: "解方程组 $\\begin{cases}x_1+x_2+x_3=1\\\\x_1-x_2+x_3=1\\end{cases}$",
      steps: [
        "两式相减：$2x_2=0$，得 $x_2=0$。",
        "代回第一式：$x_1+x_3=1$，即 $x_1=1-x_3$。",
        "取一个特解：令 $x_3=0$，得 $\\eta^{*}=(1,0,0)^{T}$。",
        "导出组 $x_1+x_3=0$ 的基础解系：$\\xi=(-1,0,1)^{T}$。",
        "通解 $x=\\eta^{*}+k\\xi=(1,0,0)^{T}+k(-1,0,1)^{T}$。"
      ],
      answer: "$x=(1-k,\\,0,\\,k)^{T}$，$k$ 为任意常数",
      tip: "通解必须是「一个特解 + 导出组通解」，只写特解要扣分。" },

    { title: "含参数方程组的讨论",
      problem: "讨论 $\\lambda$ 取何值时，方程组 $\\begin{cases}x_1+x_2=1\\\\ \\lambda x_1+x_2=\\lambda\\end{cases}$ 有唯一解、无解、无穷多解。",
      steps: [
        "系数行列式 $D=\\begin{vmatrix}1&1\\\\ \\lambda&1\\end{vmatrix}=1-\\lambda$。",
        "$\\lambda\\neq1$ 时 $D\\neq0$，由克拉默法则有唯一解。",
        "$\\lambda=1$ 时两式相同，都是 $x_1+x_2=1$。",
        "此时 $r(A)=r(A|b)=1<2$，有无穷多解，通解 $x_1=1-t,\\ x_2=t$。",
        "本题不存在无解的情形。"
      ],
      answer: "$\\lambda\\neq1$ 唯一解；$\\lambda=1$ 无穷多解；无解情形不出现",
      tip: "含参题必须分「行列式为零 / 不为零」两支，只算一支最多拿一半分。" },

    { title: "用秩判定解的情况",
      problem: "$A$ 是 $3\\times4$ 矩阵，$r(A)=r(A|b)=2$，判断 $Ax=b$ 的解的情况。",
      steps: [
        "先看有没有解：两个秩相等，所以有解。",
        "再看几个解：未知数 $n=4$，$r(A)=2<4$。",
        "秩小于未知数个数，说明有自由未知量。",
        "故有无穷多解，基础解系含 $4-2=2$ 个向量。"
      ],
      answer: "有无穷多解，通解含 2 个自由参数",
      tip: "顺序是「先判有无，再判多少」；$r(A)\\neq r(A|b)$ 时直接无解，不用算下去。" },

    { title: "用行列式判定唯一解并求解",
      problem: "解方程组 $\\begin{cases}x_1+x_2+x_3=6\\\\2x_1-x_2+x_3=3\\\\x_1+2x_2-x_3=2\\end{cases}$",
      steps: [
        "算系数行列式 $D=\\begin{vmatrix}1&1&1\\\\2&-1&1\\\\1&2&-1\\end{vmatrix}$，按第一行展开得 $D=3\\neq0$。",
        "$D\\neq0$，方程组有唯一解。",
        "用消元：$r_2-2r_1$ 得 $-3x_2-x_3=-9$；$r_3-r_1$ 得 $x_2-2x_3=-4$。",
        "联立解得 $x_3=3$，$x_2=2$。",
        "回代第一式：$x_1+2+3=6$，$x_1=1$。"
      ],
      answer: "$x_1=1,\\ x_2=2,\\ x_3=3$",
      tip: "三元一次方程组优先用加减消元，比克拉默法则少算三个行列式。" }
  ];

  /* ---------- 题型卡补齐：m5–m10 各到 4 个 ---------- */
  var MORE_TYPES = [
    { id: "t47", ch: "m5", name: "变上限积分求导", level: "必考",
      sample: "设 $F(x)=\\int_0^{x^2}\\sin t\\,dt$，求 $F'(x)$",
      steps: [
        "把上限看成 $u=x^2$，则 $F(x)=\\int_0^{u}\\sin t\\,dt$。",
        "先对上限求导：$\\dfrac{d}{du}\\int_0^u \\sin t\\,dt=\\sin u$。",
        "再乘上限的导数 $u'=2x$（复合函数链式法则）。",
        "$F'(x)=\\sin(x^2)\\cdot 2x$。"
      ],
      warn: "上限是 $x^2$ 时必须乘 $2x$；只写 $\\sin(x^2)$ 是最常见的丢分。",
      variant: "$F(x)=\\int_x^{1}\\cos t\\,dt$，求 $F'(x)$", ans: "$-\\cos x$" },

    { id: "t48", ch: "m6", name: "一阶线性微分方程", level: "必考",
      sample: "$y'+y=e^{-x}$",
      steps: [
        "标准形 $y'+P(x)y=Q(x)$，这里 $P=1$，$Q=e^{-x}$。",
        "积分因子 $e^{\\int P dx}=e^{x}$。",
        "两边乘 $e^x$：$(ye^{x})'=1$。",
        "积分得 $ye^{x}=x+C$，故 $y=(x+C)e^{-x}$。"
      ],
      warn: "公式里 $e^{-\\int P}$ 与 $\\int Qe^{\\int P}$ 的两个指数符号相反，背串了整题作废。",
      variant: "$y'-2y=0$ 的通解", ans: "$y=Ce^{2x}$" },

    { id: "t49", ch: "m7", name: "求平面方程", level: "必考",
      sample: "过点 $A(1,2,3)$，法向量 $\\vec n=(1,-1,2)$ 的平面",
      steps: [
        "点法式：$A(x-x_0)+B(y-y_0)+C(z-z_0)=0$。",
        "代入：$1(x-1)-1(y-2)+2(z-3)=0$。",
        "展开：$x-y+2z-1+2-6=0$。",
        "整理得 $x-y+2z=5$。"
      ],
      warn: "法向量是平面「垂直方向」，不是平面上的向量；题目给两点时要先叉乘求法向量。",
      variant: "过原点、法向量 $(0,0,1)$ 的平面", ans: "$z=0$" },

    { id: "t50", ch: "m7", name: "直线与平面的位置关系", level: "常考",
      sample: "直线 $\\dfrac{x-1}{2}=\\dfrac{y}{1}=\\dfrac{z+1}{-1}$ 与平面 $x+y+2z=3$ 的关系",
      steps: [
        "方向向量 $\\vec s=(2,1,-1)$，平面法向量 $\\vec n=(1,1,2)$。",
        "算内积：$\\vec s\\cdot\\vec n=2+1-2=1\\neq0$，不平行。",
        "所以直线与平面相交（不垂直，因为 $\\vec s$ 与 $\\vec n$ 不成比例）。",
        "若要交点，把参数式代入平面方程解 $t$ 即可。"
      ],
      warn: "判断平行看 $\\vec s\\cdot\\vec n=0$；判断垂直看 $\\vec s$ 与 $\\vec n$ 成比例，两者别混。",
      variant: "直线方向 $(1,1,1)$ 与平面 $x+y+z=1$ 的关系", ans: "平行（且不在平面上）" },

    { id: "t51", ch: "m8", name: "全微分", level: "必考",
      sample: "$z=x^2y+e^{xy}$，求 $dz$",
      steps: [
        "$\\dfrac{\\partial z}{\\partial x}=2xy+ye^{xy}$。",
        "$\\dfrac{\\partial z}{\\partial y}=x^2+xe^{xy}$。",
        "$dz=\\dfrac{\\partial z}{\\partial x}dx+\\dfrac{\\partial z}{\\partial y}dy$。",
        "代入即得 $dz=(2xy+ye^{xy})dx+(x^2+xe^{xy})dy$。"
      ],
      warn: "对 $x$ 求偏导时把 $y$ 当常数，但 $e^{xy}$ 里仍有 $y$ 这个系数，容易漏乘。",
      variant: "$z=x^2+y^2$ 在 $(1,1)$ 处的全微分", ans: "$dz=2dx+2dy$" },

    { id: "t52", ch: "m8", name: "无条件极值", level: "常考",
      sample: "$z=x^2+y^2-2x-4y$ 的极值",
      steps: [
        "$z_x=2x-2=0$ 得 $x=1$；$z_y=2y-4=0$ 得 $y=2$。",
        "驻点 $(1,2)$。",
        "二阶偏导：$A=z_{xx}=2$，$B=z_{xy}=0$，$C=z_{yy}=2$。",
        "$AC-B^2=4>0$ 且 $A>0$，是极小值点。",
        "$z(1,2)=1+4-2-8=-5$，极小值 $-5$。"
      ],
      warn: "只求驻点不验证 $AC-B^2$ 会漏掉鞍点，那是「驻点但不是极值」的坑。",
      variant: "$z=x^2-y^2$ 在 $(0,0)$ 处", ans: "鞍点，不是极值" },

    { id: "t53", ch: "m9", name: "二重积分化累次积分", level: "必考",
      sample: "$\\iint_D (x+y)\\,d\\sigma$，$D:\\ 0\\le x\\le1,\\ 0\\le y\\le1$",
      steps: [
        "矩形区域，直接化成两次定积分。",
        "$\\int_0^1\\left(\\int_0^1 (x+y)dy\\right)dx$。",
        "内层对 $y$：$xy+\\dfrac{y^2}{2}$，从 0 到 1 得 $x+\\dfrac12$。",
        "外层对 $x$：$\\dfrac{x^2}{2}+\\dfrac{x}{2}$，0 到 1 得 $\\dfrac12+\\dfrac12=1$。"
      ],
      warn: "先画区域图再定积分限，限写反了结果可能差一个负号。",
      variant: "$\\iint_D 1\\,d\\sigma$，$D$ 同上", ans: "$1$（即区域面积）" },

    { id: "t54", ch: "m9", name: "极坐标算圆域二重积分", level: "必考",
      sample: "$\\iint_D (x^2+y^2)\\,d\\sigma$，$D:\\ x^2+y^2\\le1$",
      steps: [
        "区域是圆，用极坐标：$x=r\\cos\\theta$，$y=r\\sin\\theta$，$d\\sigma=r\\,dr\\,d\\theta$。",
        "被积函数 $x^2+y^2=r^2$。",
        "积分限：$0\\le r\\le1$，$0\\le\\theta\\le2\\pi$。",
        "$\\int_0^{2\\pi}d\\theta\\int_0^1 r^2\\cdot r\\,dr=2\\pi\\cdot\\dfrac{1}{4}$。",
        "结果 $\\dfrac{\\pi}{2}$。"
      ],
      warn: "极坐标下 $d\\sigma=r\\,dr\\,d\\theta$，那个 $r$ 忘了乘，结果会小一半以上。",
      variant: "$\\iint_D 1\\,d\\sigma$，$D:x^2+y^2\\le4$", ans: "$4\\pi$" },

    { id: "t55", ch: "m10", name: "求幂级数收敛半径", level: "必考",
      sample: "$\\sum_{n=1}^{\\infty}\\dfrac{x^n}{n}$",
      steps: [
        "记 $a_n=\\dfrac1n$。",
        "用比值法：$\\lim\\left|\\dfrac{a_{n+1}}{a_n}\\right|=\\lim\\dfrac{n}{n+1}=1$。",
        "收敛半径 $R=\\dfrac{1}{1}=1$。",
        "收敛区间为 $(-1,1)$，端点要单独讨论。"
      ],
      warn: "$R$ 只给区间内部，端点 $x=\\pm1$ 必须回到数项级数单独判。",
      variant: "$\\sum \\dfrac{x^n}{2^n}$ 的收敛半径", ans: "$R=2$" },

    { id: "t56", ch: "m10", name: "幂级数求和函数", level: "常考",
      sample: "$\\sum_{n=1}^{\\infty} n x^{n-1}$，$|x|<1$",
      steps: [
        "认出它来自几何级数 $\\sum x^n=\\dfrac{1}{1-x}$ 的逐项求导。",
        "对 $\\dfrac{1}{1-x}$ 求导得 $\\dfrac{1}{(1-x)^2}$。",
        "所以 $\\sum_{n=1}^{\\infty} n x^{n-1}=\\dfrac{1}{(1-x)^2}$。",
        "收敛区间仍是 $|x|<1$。"
      ],
      warn: "先积分再求导、先求导再积分都可以，但要盯住常数项：积分后别忘了定出 $C$。",
      variant: "$\\sum_{n=0}^{\\infty} x^n$，$|x|<1$", ans: "$\\dfrac{1}{1-x}$" }
  ];

  if (window.MATH_TYPE && window.MATH_TYPE.types) {
    window.MATH_TYPE.types = window.MATH_TYPE.types.concat(MORE_TYPES);
  }
})();
