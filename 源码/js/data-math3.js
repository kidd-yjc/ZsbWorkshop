/* 升本工坊 v3.11.0 · 数学扩容（二）：题库 + 旧章名归并
   1) 14 章每章补 5 题，全题库从 59 道到 129 道。
   2) 早期 21 道题挂在「一、函数与极限 / 二、导数与微分 / 三、积分 / 四、线性代数 / 五、数列」
      这套旧章名上，报告页按 14 章统计时统计不到，这里按 id 逐题归并到官方章名。
   3) y11 是等差数列题，不在四川《高等数学》考试范围内（考纲无「数列」这一块），移出题库。
*/
(function () {
  var M1 = "一、函数、极限与连续";
  var M2 = "二、一元函数微分学";
  var M3 = "三、导数的应用";
  var M4 = "四、不定积分";
  var M5 = "五、定积分及其应用";
  var M6 = "六、微分方程";
  var M7 = "七、向量代数与空间解析几何";
  var M8 = "八、多元函数微分学";
  var M9 = "九、二重积分";
  var M10 = "十、无穷级数";
  var M11 = "十一、行列式";
  var M12 = "十二、矩阵";
  var M13 = "十三、向量组的线性相关性";
  var M14 = "十四、线性方程组";

  var Q = [
    /* ---------- 一、函数、极限与连续 ---------- */
    { id: "m101", sub: "math", ch: M1, q: "$\\lim\\limits_{x\\to0}\\dfrac{\\sin 3x}{x}=$", opts: ["$0$", "$1$", "$3$", "$\\infty$"], ans: 2, exp: "$x\\to0$ 时 $\\sin3x\\sim3x$，原式 $=\\lim\\frac{3x}{x}=3$。" },
    { id: "m102", sub: "math", ch: M1, q: "$\\lim\\limits_{x\\to\\infty}\\left(1+\\dfrac1x\\right)^{x}=$", opts: ["$1$", "$e$", "$e^{2}$", "$0$"], ans: 1, exp: "第二重要极限的标准形式，结果为 $e$。" },
    { id: "m103", sub: "math", ch: M1, q: "函数 $f(x)=\\dfrac{x^{2}-1}{x-1}$ 在 $x=1$ 处：", opts: ["连续", "是可去间断点", "是跳跃间断点", "是无穷间断点"], ans: 1, exp: "约分后 $f(x)=x+1$，$x\\to1$ 时极限为 2，但函数在 $x=1$ 无定义，属可去间断点。" },
    { id: "m104", sub: "math", ch: M1, q: "$\\lim\\limits_{x\\to0}\\dfrac{1-\\cos x}{x^{2}}=$", opts: ["$0$", "$\\dfrac12$", "$1$", "$2$"], ans: 1, exp: "$1-\\cos x\\sim\\dfrac{x^2}{2}$，故极限为 $\\dfrac12$。" },
    { id: "m105", sub: "math", ch: M1, q: "函数 $y=\\dfrac{1}{x-1}$ 的定义域是：", opts: ["$x>1$", "$x\\neq1$", "$x\\ge1$", "全体实数"], ans: 1, exp: "分母不能为 0，故 $x\\neq1$。" },

    /* ---------- 二、一元函数微分学 ---------- */
    { id: "m201", sub: "math", ch: M2, q: "$(x^{3})'=$", opts: ["$3x^{2}$", "$x^{2}$", "$3x$", "$\\dfrac{x^{4}}{4}$"], ans: 0, exp: "幂函数求导：$(x^{n})'=nx^{n-1}$。" },
    { id: "m202", sub: "math", ch: M2, q: "$y=\\sin 2x$ 的导数是：", opts: ["$\\cos 2x$", "$2\\cos 2x$", "$-2\\cos 2x$", "$2\\sin 2x$"], ans: 1, exp: "复合函数：外层 $\\cos$，内层导数 2，乘起来是 $2\\cos2x$。" },
    { id: "m203", sub: "math", ch: M2, q: "曲线 $y=e^{2x}$ 在 $x=0$ 处切线的斜率是：", opts: ["$1$", "$2$", "$e$", "$e^{2}$"], ans: 1, exp: "$y'=2e^{2x}$，$x=0$ 时为 2。" },
    { id: "m204", sub: "math", ch: M2, q: "$y=x\\ln x$ 的导数是：", opts: ["$\\ln x$", "$\\ln x+1$", "$\\dfrac1x$", "$x+\\ln x$"], ans: 1, exp: "乘积法则：$1\\cdot\\ln x+x\\cdot\\dfrac1x=\\ln x+1$。" },
    { id: "m205", sub: "math", ch: M2, q: "由 $x^{2}+y^{2}=1$ 确定的隐函数，$y'=$", opts: ["$\\dfrac{x}{y}$", "$-\\dfrac{x}{y}$", "$-\\dfrac{y}{x}$", "$\\dfrac{y}{x}$"], ans: 1, exp: "两边求导 $2x+2yy'=0$，解出 $y'=-\\dfrac{x}{y}$。" },

    /* ---------- 三、导数的应用 ---------- */
    { id: "m301", sub: "math", ch: M3, q: "$f(x)=x^{3}-3x$ 的极小值点是：", opts: ["$x=-1$", "$x=1$", "$x=0$", "$x=\\pm1$"], ans: 1, exp: "$f'=3x^2-3$，$x=1$ 处由减转增，是极小值点（$f(1)=-2$）。" },
    { id: "m302", sub: "math", ch: M3, q: "$f(x)=x^{2}-2x$ 在 $[0,3]$ 上的最大值是：", opts: ["$0$", "$-1$", "$3$", "$9$"], ans: 2, exp: "驻点 $x=1$ 处 $f=-1$；端点 $f(0)=0$、$f(3)=3$，最大为 3。" },
    { id: "m303", sub: "math", ch: M3, q: "函数 $y=x^{3}$ 在 $(-\\infty,+\\infty)$ 上：", opts: ["单调递增", "单调递减", "先增后减", "不单调"], ans: 0, exp: "$y'=3x^2\\ge0$，仅在 $x=0$ 处为 0，整体仍单调递增。" },
    { id: "m304", sub: "math", ch: M3, q: "曲线 $y=x^{2}$ 的拐点情况是：", opts: ["有一个拐点", "有两个拐点", "没有拐点", "无法判断"], ans: 2, exp: "$y''=2>0$ 恒成立，凹凸性不变，故无拐点。" },
    { id: "m305", sub: "math", ch: M3, q: "$f(x)=x^{3}-3x^{2}$ 的极大值是：", opts: ["$f(0)=0$", "$f(2)=-4$", "$f(1)=-2$", "$f(3)=0$"], ans: 0, exp: "$f'=3x(x-2)$，$x=0$ 由增转减为极大值点，$f(0)=0$。" },

    /* ---------- 四、不定积分 ---------- */
    { id: "m401", sub: "math", ch: M4, q: "$\\int x^{2}\\,dx=$", opts: ["$2x+C$", "$\\dfrac{x^{3}}{3}+C$", "$x^{3}+C$", "$\\dfrac{x^{2}}{2}+C$"], ans: 1, exp: "幂函数积分公式 $\\int x^n dx=\\dfrac{x^{n+1}}{n+1}+C$。" },
    { id: "m402", sub: "math", ch: M4, q: "$\\int\\cos x\\,dx=$", opts: ["$\\sin x+C$", "$-\\sin x+C$", "$\\cos x+C$", "$-\\cos x+C$"], ans: 0, exp: "$(\\sin x)'=\\cos x$，故原函数是 $\\sin x$。" },
    { id: "m403", sub: "math", ch: M4, q: "$\\int\\dfrac1x\\,dx=$", opts: ["$\\ln x+C$", "$\\ln|x|+C$", "$-\\dfrac{1}{x^{2}}+C$", "$\\dfrac{x^{0}}{0}+C$"], ans: 1, exp: "要带绝对值，否则 $x<0$ 时无意义。" },
    { id: "m404", sub: "math", ch: M4, q: "$\\int e^{2x}\\,dx=$", opts: ["$e^{2x}+C$", "$\\dfrac{e^{2x}}{2}+C$", "$2e^{2x}+C$", "$e^{x}+C$"], ans: 1, exp: "凑微分：$\\dfrac12\\int e^{2x}d(2x)=\\dfrac{e^{2x}}{2}+C$。" },
    { id: "m405", sub: "math", ch: M4, q: "$\\int(2x+1)\\,dx=$", opts: ["$x^{2}+x+C$", "$2x^{2}+x+C$", "$x^{2}+C$", "$x^{2}+x$"], ans: 0, exp: "逐项积分：$x^2+x+C$，不定积分别忘了常数 C。" },

    /* ---------- 五、定积分及其应用 ---------- */
    { id: "m501", sub: "math", ch: M5, q: "$\\int_{0}^{1}x\\,dx=$", opts: ["$0$", "$\\dfrac12$", "$1$", "$2$"], ans: 1, exp: "原函数 $\\dfrac{x^2}{2}$，代入 0、1 得 $\\dfrac12$。" },
    { id: "m502", sub: "math", ch: M5, q: "$\\int_{0}^{\\pi}\\sin x\\,dx=$", opts: ["$0$", "$1$", "$2$", "$\\pi$"], ans: 2, exp: "$[-\\cos x]_0^{\\pi}=-(-1)-(-1)=2$。" },
    { id: "m503", sub: "math", ch: M5, q: "$\\dfrac{d}{dx}\\int_{0}^{x}t^{2}\\,dt=$", opts: ["$x^{2}$", "$\\dfrac{x^{3}}{3}$", "$2x$", "$x^{3}$"], ans: 0, exp: "变上限积分求导直接把上限代入被积函数。" },
    { id: "m504", sub: "math", ch: M5, q: "$\\int_{-1}^{1}x^{3}\\,dx=$", opts: ["$0$", "$\\dfrac12$", "$2$", "$-2$"], ans: 0, exp: "奇函数在对称区间上积分为 0。" },
    { id: "m505", sub: "math", ch: M5, q: "$\\int_{0}^{1}e^{x}\\,dx=$", opts: ["$e$", "$e-1$", "$1$", "$e+1$"], ans: 1, exp: "$[e^x]_0^1=e-1$。" },

    /* ---------- 六、微分方程 ---------- */
    { id: "m601", sub: "math", ch: M6, q: "$y'=2x$ 的通解是：", opts: ["$y=x^{2}$", "$y=x^{2}+C$", "$y=2x+C$", "$y=2+C$"], ans: 1, exp: "两边积分得 $y=x^2+C$，一阶方程通解含一个任意常数。" },
    { id: "m602", sub: "math", ch: M6, q: "$y''=0$ 的通解是：", opts: ["$y=C$", "$y=Cx$", "$y=C_{1}x+C_{2}$", "$y=x^{2}+C$"], ans: 2, exp: "积分两次，出现两个独立常数。" },
    { id: "m603", sub: "math", ch: M6, q: "$y'=y$ 的通解是：", opts: ["$y=Cx$", "$y=Ce^{x}$", "$y=e^{x}$", "$y=\\ln x+C$"], ans: 1, exp: "分离变量 $\\dfrac{dy}{y}=dx$，积分得 $\\ln|y|=x+C$，即 $y=Ce^x$。" },
    { id: "m604", sub: "math", ch: M6, q: "$y'+y=0$ 的通解是：", opts: ["$y=Ce^{x}$", "$y=Ce^{-x}$", "$y=-x+C$", "$y=C$"], ans: 1, exp: "特征根 $r=-1$，故 $y=Ce^{-x}$。" },
    { id: "m605", sub: "math", ch: M6, q: "$y'=3x^{2}$ 且 $y(0)=1$ 的特解是：", opts: ["$y=x^{3}$", "$y=x^{3}+1$", "$y=3x^{3}+1$", "$y=x^{2}+1$"], ans: 1, exp: "通解 $y=x^3+C$，代入 $y(0)=1$ 得 $C=1$。" },

    /* ---------- 七、向量代数与空间解析几何 ---------- */
    { id: "m701", sub: "math", ch: M7, q: "过点 $(1,2,3)$、法向量为 $(1,-1,2)$ 的平面方程是：", opts: ["$x-y+2z=5$", "$x+y+2z=8$", "$x-y+2z=0$", "$x-2y+z=0$"], ans: 0, exp: "点法式 $(x-1)-(y-2)+2(z-3)=0$，整理得 $x-y+2z=5$。" },
    { id: "m702", sub: "math", ch: M7, q: "球面 $x^{2}+y^{2}+z^{2}=4$ 的半径是：", opts: ["$1$", "$2$", "$4$", "$16$"], ans: 1, exp: "标准形 $x^2+y^2+z^2=R^2$，$R=2$。" },
    { id: "m703", sub: "math", ch: M7, q: "平面 $x+y+z=1$ 与 $x+y+z=3$ 的位置关系是：", opts: ["相交", "垂直", "平行", "重合"], ans: 2, exp: "法向量相同、常数项不同，两平面平行且不重合。" },
    { id: "m704", sub: "math", ch: M7, q: "直线 $\\dfrac{x-1}{2}=\\dfrac{y}{1}=\\dfrac{z+1}{-1}$ 的方向向量是：", opts: ["$(2,1,-1)$", "$(1,0,-1)$", "$(1,1,1)$", "$(-1,0,1)$"], ans: 0, exp: "对称式分母就是方向向量的分量。" },
    { id: "m705", sub: "math", ch: M7, q: "原点到平面 $x+y+z=1$ 的距离是：", opts: ["$1$", "$\\dfrac{1}{\\sqrt3}$", "$\\sqrt3$", "$\\dfrac13$"], ans: 1, exp: "点面距离公式 $\\dfrac{|0+0+0-1|}{\\sqrt{1+1+1}}=\\dfrac{1}{\\sqrt3}$。" },

    /* ---------- 八、多元函数微分学 ---------- */
    { id: "m801", sub: "math", ch: M8, q: "$z=x^{2}y$ 的 $\\dfrac{\\partial z}{\\partial x}=$", opts: ["$2xy$", "$x^{2}$", "$2x$", "$x^{2}y$"], ans: 0, exp: "对 $x$ 求偏导时把 $y$ 当常数，得 $2xy$。" },
    { id: "m802", sub: "math", ch: M8, q: "$z=x^{2}+y^{2}$ 在点 $(1,1)$ 处的全微分是：", opts: ["$2dx+2dy$", "$dx+dy$", "$2x+2y$", "$4dx$"], ans: 0, exp: "$z_x=2x=2$，$z_y=2y=2$，$dz=2dx+2dy$。" },
    { id: "m803", sub: "math", ch: M8, q: "$z=e^{xy}$ 的 $\\dfrac{\\partial^{2}z}{\\partial x\\partial y}=$", opts: ["$e^{xy}$", "$e^{xy}(1+xy)$", "$xe^{xy}$", "$ye^{xy}$"], ans: 1, exp: "先对 $x$ 得 $ye^{xy}$，再对 $y$ 求导得 $e^{xy}+xy e^{xy}$。" },
    { id: "m804", sub: "math", ch: M8, q: "$z=x^{2}+y^{2}-2x-4y$ 的极小值点是：", opts: ["$(1,2)$", "$(2,1)$", "$(-1,-2)$", "$(0,0)$"], ans: 0, exp: "$z_x=2x-2=0$、$z_y=2y-4=0$，得 $(1,2)$，且 $AC-B^2=4>0$、$A>0$ 为极小。" },
    { id: "m805", sub: "math", ch: M8, q: "在 $x+y=1$ 条件下，$z=xy$ 的最大值是：", opts: ["$\\dfrac12$", "$\\dfrac14$", "$1$", "$0$"], ans: 1, exp: "代入 $y=1-x$，$z=x(1-x)$ 在 $x=\\dfrac12$ 取最大值 $\\dfrac14$。" },

    /* ---------- 九、二重积分 ---------- */
    { id: "m901", sub: "math", ch: M9, q: "$\\iint_D 1\\,d\\sigma$，$D:0\\le x\\le1,\\ 0\\le y\\le2$，等于：", opts: ["$1$", "$2$", "$3$", "$\\dfrac12$"], ans: 1, exp: "被积函数为 1 时积分值等于区域面积 $1\\times2=2$。" },
    { id: "m902", sub: "math", ch: M9, q: "$\\iint_D(x+y)\\,d\\sigma$，$D$ 为单位正方形 $[0,1]\\times[0,1]$，等于：", opts: ["$\\dfrac12$", "$1$", "$2$", "$0$"], ans: 1, exp: "化成累次积分：$\\int_0^1(x+\\dfrac12)dx=\\dfrac12+\\dfrac12=1$。" },
    { id: "m903", sub: "math", ch: M9, q: "$\\iint_D x\\,d\\sigma$，$D:x^{2}+y^{2}\\le1$，等于：", opts: ["$0$", "$\\dfrac{\\pi}{2}$", "$\\pi$", "$1$"], ans: 0, exp: "区域关于 $y$ 轴对称、被积函数是 $x$ 的奇函数，积分为 0。" },
    { id: "m904", sub: "math", ch: M9, q: "$\\int_0^1 dx\\int_0^{x}f(x,y)\\,dy$ 交换积分次序后是：", opts: ["$\\int_0^1 dy\\int_0^{y}f\\,dx$", "$\\int_0^1 dy\\int_y^1 f\\,dx$", "$\\int_0^1 dy\\int_0^{1}f\\,dx$", "$\\int_0^1 dx\\int_x^1 f\\,dy$"], ans: 1, exp: "区域是 $0\\le y\\le x\\le1$，改写为 $y\\le x\\le1$、$0\\le y\\le1$。" },
    { id: "m905", sub: "math", ch: M9, q: "$\\iint_D(x^{2}+y^{2})\\,d\\sigma$，$D:x^{2}+y^{2}\\le1$，等于：", opts: ["$\\dfrac{\\pi}{2}$", "$\\pi$", "$\\dfrac{\\pi}{4}$", "$2\\pi$"], ans: 0, exp: "极坐标：$\\int_0^{2\\pi}d\\theta\\int_0^1 r^3dr=2\\pi\\cdot\\dfrac14=\\dfrac{\\pi}{2}$。" },

    /* ---------- 十、无穷级数 ---------- */
    { id: "m1001", sub: "math", ch: M10, q: "$\\sum\\limits_{n=1}^{\\infty}\\dfrac{1}{2^{n}}=$", opts: ["$1$", "$2$", "$\\dfrac12$", "发散"], ans: 0, exp: "等比级数，首项 $\\dfrac12$、公比 $\\dfrac12$，和为 1。" },
    { id: "m1002", sub: "math", ch: M10, q: "级数 $\\sum\\limits_{n=1}^{\\infty}\\dfrac1n$：", opts: ["收敛", "发散", "条件收敛", "和为 $e$"], ans: 1, exp: "调和级数，$p=1$ 的 $p$ 级数发散。" },
    { id: "m1003", sub: "math", ch: M10, q: "级数 $\\sum\\limits_{n=1}^{\\infty}\\dfrac{(-1)^{n}}{n}$：", opts: ["绝对收敛", "条件收敛", "发散", "和为 0"], ans: 1, exp: "本身交错收敛，但取绝对值后是调和级数发散，故为条件收敛。" },
    { id: "m1004", sub: "math", ch: M10, q: "$\\sum\\limits_{n=1}^{\\infty}\\dfrac{x^{n}}{n}$ 的收敛半径是：", opts: ["$1$", "$2$", "$\\dfrac12$", "$\\infty$"], ans: 0, exp: "$\\lim\\left|\\dfrac{a_{n+1}}{a_n}\\right|=1$，故 $R=1$。" },
    { id: "m1005", sub: "math", ch: M10, q: "级数 $\\sum\\limits_{n=1}^{\\infty}\\dfrac{1}{n^{2}}$：", opts: ["收敛", "发散", "条件收敛", "不确定"], ans: 0, exp: "$p=2>1$ 的 $p$ 级数收敛。" },

    /* ---------- 十一、行列式 ---------- */
    { id: "m1101", sub: "math", ch: M11, q: "$\\begin{vmatrix}1&2\\\\3&4\\end{vmatrix}=$", opts: ["$-2$", "$2$", "$10$", "$-10$"], ans: 0, exp: "二阶行列式 $ad-bc=1\\times4-2\\times3=-2$。" },
    { id: "m1102", sub: "math", ch: M11, q: "$\\begin{vmatrix}2&5&1\\\\0&3&4\\\\0&0&5\\end{vmatrix}=$", opts: ["$10$", "$30$", "$15$", "$0$"], ans: 1, exp: "上三角行列式等于主对角元之积 $2\\times3\\times5=30$。" },
    { id: "m1103", sub: "math", ch: M11, q: "互换行列式的两行，行列式的值：", opts: ["不变", "变号", "变为原来的 2 倍", "变为 0"], ans: 1, exp: "这是行列式的基本性质，交换两行（列）值变号。" },
    { id: "m1104", sub: "math", ch: M11, q: "若行列式有一行元素全为 0，则该行列式：", opts: ["等于 1", "等于 0", "无法确定", "等于对角元之积"], ans: 1, exp: "按该行展开，每一项都含因子 0，故值为 0。" },
    { id: "m1105", sub: "math", ch: M11, q: "设 $A$ 为 3 阶矩阵，$|A|=2$，则 $|2A|=$", opts: ["$4$", "$8$", "$16$", "$2$"], ans: 2, exp: "$|kA|=k^{n}|A|=2^{3}\\times2=16$。" },

    /* ---------- 十二、矩阵 ---------- */
    { id: "m1201", sub: "math", ch: M12, q: "$A$ 为 $3\\times2$ 矩阵，$B$ 为 $2\\times4$ 矩阵，则 $AB$ 是：", opts: ["$2\\times3$", "$3\\times4$", "$4\\times3$", "无法相乘"], ans: 1, exp: "$(m\\times n)(n\\times p)=(m\\times p)$，即 $3\\times4$。" },
    { id: "m1202", sub: "math", ch: M12, q: "$(AB)^{T}=$", opts: ["$A^{T}B^{T}$", "$B^{T}A^{T}$", "$AB$", "$A^{T}+B^{T}$"], ans: 1, exp: "转置要反序：$(AB)^T=B^TA^T$。" },
    { id: "m1203", sub: "math", ch: M12, q: "方阵 $A$ 可逆的充要条件是：", opts: ["$A\\neq0$", "$|A|\\neq0$", "$A$ 是对称阵", "$A$ 的元素全非零"], ans: 1, exp: "行列式非零才有逆矩阵；矩阵非零不代表可逆。" },
    { id: "m1204", sub: "math", ch: M12, q: "$A=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$，则 $A^{2}=$", opts: ["$\\begin{pmatrix}1&2\\\\0&1\\end{pmatrix}$", "$\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$", "$\\begin{pmatrix}2&2\\\\0&2\\end{pmatrix}$", "$\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}$"], ans: 0, exp: "直接相乘：右上角 $1\\times1+1\\times1=2$，其余不变。" },
    { id: "m1205", sub: "math", ch: M12, q: "设 $E$ 为单位矩阵，则 $AE=$", opts: ["$E$", "$A$", "$A^{T}$", "$0$"], ans: 1, exp: "单位矩阵是矩阵乘法的单位元，$AE=EA=A$。" },

    /* ---------- 十三、向量组的线性相关性 ---------- */
    { id: "m1301", sub: "math", ch: M13, q: "$n+1$ 个 $n$ 维向量构成的向量组：", opts: ["必线性无关", "必线性相关", "可能无关", "无法判断"], ans: 1, exp: "向量个数大于维数时必线性相关。" },
    { id: "m1302", sub: "math", ch: M13, q: "$\\alpha_1=(1,2)^{T}$，$\\alpha_2=(2,4)^{T}$ 的关系是：", opts: ["线性无关", "线性相关", "正交", "无法判断"], ans: 1, exp: "$\\alpha_2=2\\alpha_1$，分量成比例，线性相关。" },
    { id: "m1303", sub: "math", ch: M13, q: "$m$ 个 $n$ 维向量组成的向量组，其秩 $r$ 满足：", opts: ["$r=m$", "$r\\le\\min(m,n)$", "$r\\ge n$", "$r=m+n$"], ans: 1, exp: "秩不超过向量个数，也不超过维数。" },
    { id: "m1304", sub: "math", ch: M13, q: "向量组的极大无关组所含向量个数等于：", opts: ["向量组中向量总数", "向量组的秩", "维数", "1"], ans: 1, exp: "极大无关组不唯一，但所含个数恒等于秩。" },
    { id: "m1305", sub: "math", ch: M13, q: "若 $\\alpha_1,\\alpha_2,\\alpha_3$ 线性无关，则 $\\alpha_1+\\alpha_2,\\ \\alpha_2+\\alpha_3,\\ \\alpha_3+\\alpha_1$：", opts: ["线性相关", "线性无关", "秩为 1", "含零向量"], ans: 1, exp: "由它们线性组合出原向量组的系数矩阵行列式为 2≠0，故仍线性无关。" },

    /* ---------- 十四、线性方程组 ---------- */
    { id: "m1401", sub: "math", ch: M14, q: "齐次方程组 $Ax=0$（$A$ 为 $m\\times n$）有非零解的充要条件是：", opts: ["$r(A)=n$", "$r(A)<n$", "$m>n$", "$|A|\\neq0$"], ans: 1, exp: "秩小于未知数个数时存在自由未知量，故有非零解。" },
    { id: "m1402", sub: "math", ch: M14, q: "非齐次方程组 $Ax=b$ 有解的充要条件是：", opts: ["$r(A)=r(A|b)$", "$r(A)=n$", "$|A|\\neq0$", "$b\\neq0$"], ans: 0, exp: "系数矩阵与增广矩阵秩相等才有解。" },
    { id: "m1403", sub: "math", ch: M14, q: "$n=3$，$r(A)=r(A|b)=2$，则方程组：", opts: ["唯一解", "无解", "无穷多解，含 1 个自由参数", "无穷多解，含 2 个自由参数"], ans: 2, exp: "有解且秩小于未知数个数，自由参数个数 $n-r=1$。" },
    { id: "m1404", sub: "math", ch: M14, q: "若 $|A|\\neq0$，则 $Ax=b$：", opts: ["无解", "有无穷多解", "有唯一解", "解不确定"], ans: 2, exp: "系数行列式非零，由克拉默法则得唯一解。" },
    { id: "m1405", sub: "math", ch: M14, q: "齐次方程组 $x_1+x_2+x_3=0$ 的基础解系含几个向量：", opts: ["$1$", "$2$", "$3$", "$0$"], ans: 1, exp: "$r=1$，$n=3$，$n-r=2$。" }
  ];

  window.QUIZ_DATA = (window.QUIZ_DATA || []).concat(Q);

  /* ---------- 旧章名归并 ---------- */
  var FIX = {
    x08: M1, x09: M1, x10: M3, x11: M1, x12: M5, x13: M12, x14: M1,
    y08: M1, y09: M2, y10: M4, y12: M2, y13: M1, y14: M11,
    z08: M2, z09: M2, z10: M2, z11: M1, z12: M3, z13: M5, z14: M12
  };
  var DROP = { y11: 1 };  /* 等差数列，不在四川高数考纲 */

  function tidy(list) {
    if (!list) return list;
    for (var i = list.length - 1; i >= 0; i--) {
      var q = list[i];
      if (!q || q.sub !== "math") continue;
      if (DROP[q.id]) { list.splice(i, 1); continue; }
      if (FIX[q.id]) q.ch = FIX[q.id];
    }
    return list;
  }
  window.QUIZ_DATA = tidy(window.QUIZ_DATA);
  if (window.QUIZ2_DATA) window.QUIZ2_DATA = tidy(window.QUIZ2_DATA);
})();
