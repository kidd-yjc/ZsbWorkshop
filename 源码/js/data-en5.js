/* 升本工坊 v3.13.0 · 写作模板扩容：tw01–tw20
   body 里的 ______ 是需要自己替换的内容 */
(function () {
  var D = window.EN_DATA;
  if (!D || !D.templates) return;
  D.templates = D.templates.concat([

    { id: "tw01", title: "书信 · 申请参加活动", body: "Dear ______,\n\nI am ______, a student from ______. I am writing to apply for ______.\n\nI would very much like to take part because ______. As for my strengths, I am good at ______, and I am used to ______.\n\nI am free on ______, so there will be no problem with the time. If I am chosen, I will ______.\n\nI would be grateful if you could consider my application.\n\nYours sincerely,\n______", note: "三个支点：为什么想参加、我有什么长处、我什么时间方便。" },

    { id: "tw02", title: "书信 · 感谢", body: "Dear ______,\n\nI am writing to express my thanks for ______.\n\nI still remember that ______. At that time I ______, and I did not know what to do. You ______. Because of what you did, I ______.\n\nYour help was not just a small thing to me; it ______.\n\nThank you again, and I hope one day I can do the same for someone else.\n\nYours sincerely,\n______", note: "感谢信一定要写一件具体的事，并写出它对你的实际影响。" },

    { id: "tw03", title: "书信 · 道歉", body: "Dear ______,\n\nI am writing to say sorry for ______.\n\nI promised to ______, but I ______. There is no good excuse for it. I know you had ______ for me, and I wasted your time.\n\nTo make up for it, I would like to ______. Please tell me whether ______ is convenient for you.\n\nOnce again, I am really sorry.\n\nYours,\n______", note: "先承认，再解释（不找借口），最后给出补偿方案。" },

    { id: "tw04", title: "书信 · 建议信", body: "Dear ______,\n\nI am glad to hear that ______. I would like to offer a few suggestions.\n\nFirst, ______. In this way, ______. Second, ______, which will help you ______. Finally, ______.\n\nI hope these suggestions will be of some help. If you need any further information, please feel free to contact me.\n\nYours,\n______", note: "每条建议后加一句结果（In this way / which will help），避免空话。" },

    { id: "tw05", title: "书信 · 投诉", body: "Dear Sir or Madam,\n\nI am writing to complain about ______.\n\nOn ______, I ______. However, ______. As a result, ______. This is not the first time; ______.\n\nI would like to suggest two changes. First, ______. Second, ______.\n\nI hope this matter will be dealt with as soon as possible, as ______.\n\nYours faithfully,\n______", note: "投诉信的原则：只写事实与要求，不写情绪。" },

    { id: "tw06", title: "书信 · 邀请", body: "Dear ______,\n\nI am writing to invite you to ______, which will be held ______.\n\nThe activity will start at ______ and last about ______. We will ______, and then ______. I believe you will enjoy it because ______.\n\nPlease let me know whether you can come before ______. I am looking forward to your reply.\n\nYours,\n______", note: "邀请信必须写清四件事：什么活动、什么时间、什么内容、怎么回复。" },

    { id: "tw07", title: "通知 · 活动招募", body: "NOTICE\n\n______ Wanted\n\nWe are looking for ______ for ______.\n\nThe work includes ______, ______ and ______. Each person works ______ on ______.\n\nIf you are interested, please ______ before ______. We will inform you of the result by ______.\n\n______\n______", note: "通知要素：目的、内容、时间、条件、报名方式、落款。" },

    { id: "tw08", title: "演讲稿 · 倡议行动", body: "Good morning, everyone.\n\nToday I would like to talk about ______.\n\nAs we all know, ______. For example, ______. This is not a small problem, because ______.\n\nWhat can we do? First, ______. Second, ______. Third, ______. None of these takes much time, but together they ______.\n\nLet us start with ______, beginning today. Thank you.", note: "演讲要有称呼、例子、三个可执行动作、明确的开始时间。" },

    { id: "tw09", title: "议论文 · 双边讨论", body: "______ has aroused wide discussion recently. People hold different views on it.\n\nSome people support it. In their opinion, ______, because ______. What is more, ______.\n\nOthers disagree. They argue that ______. According to them, ______.\n\nAs far as I am concerned, ______. The reason is that ______. Therefore, ______.", note: "双边讨论的骨架：一派观点 + 理由，另一派观点 + 理由，我的立场 + 理由。" },

    { id: "tw10", title: "议论文 · 利弊分析", body: "Nowadays, ______ has become common in our life. Like everything else, it has two sides.\n\nOn the one hand, it brings real benefits. ______. Besides, ______.\n\nOn the other hand, it also causes problems. ______. For instance, ______.\n\nIn my view, the advantages outweigh the disadvantages, but only if ______. Otherwise, ______.", note: "利弊作文最后一定要加条件（only if…），否则结论太空。" },

    { id: "tw11", title: "议论文 · 原因与对策", body: "In recent years, ______ has become a serious problem.\n\nThere are several reasons. First, ______. Second, ______. Third, ______.\n\nTo solve it, both ______ and ______ should take action. On the one hand, ______. On the other hand, ______.\n\nOnly in this way can we ______.", note: "原因三条、对策两条，结尾用 Only in this way 倒装。" },

    { id: "tw12", title: "图表作文 · 描述与分析", body: "As is shown in the chart, ______ accounts for ______, while ______ takes up ______. Only ______ percent of ______ choose ______.\n\nSeveral reasons can explain this. First, ______. Second, ______.\n\nIn my opinion, ______. I suggest that ______, so that ______.", note: "先按比例从大到小描述，再给两条原因，最后一句建议。" },

    { id: "tw13", title: "记叙文 · 一次难忘的经历", body: "It was ______ when ______. I still remember it clearly.\n\nAt first, ______. I felt ______, because ______. Then ______. At that moment, I ______.\n\nAfterwards, ______. That day taught me ______. Since then, I have ______.", note: "记叙文三段：场景 + 经过与感受 + 影响与改变。" },

    { id: "tw14", title: "记叙文 · 一次失败", body: "Last ______, I ______. I had prepared for ______, so I was confident.\n\nHowever, ______. I ______, and I wanted to ______. For a moment I ______.\n\nLater I understood that ______. I tried again, and this time ______. Failure is not the end; it is ______.", note: "失败类记叙文结尾要落在「我改变了什么做法」，不要只讲道理。" },

    { id: "tw15", title: "说明文 · 介绍一个地方", body: "I would like to introduce ______, which is located in ______.\n\nIt is famous for ______. Every year, ______ come here to ______. The best time to visit is ______, because ______.\n\nWhat I like most about it is ______. If you have a chance to visit, do not miss ______.", note: "介绍地方：位置、特点、最佳时间、个人推荐。" },

    { id: "tw16", title: "说明文 · 介绍一项技能/爱好", body: "My favourite ______ is ______. I have been doing it for ______.\n\nTo begin with, you need ______. Then ______. The most important thing is ______, because ______.\n\nIt is not easy at first. I once ______. But after ______, I found that ______.\n\nThis hobby has given me ______, and it has taught me ______.", note: "说明 + 个人体验结合，避免写成说明书。" },

    { id: "tw17", title: "日记", body: "______ (date), ______ (weekday), ______ (weather)\n\nThis ______ I ______. At first, ______. I felt ______.\n\nLater, ______. What surprised me most was that ______.\n\nNow I am ______. I think I will remember this day for a long time.", note: "日记必须有日期、星期、天气，语气可以比作文随意。" },

    { id: "tw18", title: "范文结构 · 对比两类做法", body: "When it comes to ______, there are two common ways: ______ and ______.\n\nThe first way ______. It has an obvious advantage: ______. However, ______.\n\nThe second way ______. Compared with the first one, it ______, though ______.\n\nIn my case, I prefer ______, because ______.", note: "对比结构：两种做法各说优缺点，最后按自己的情况选择。" },

    { id: "tw19", title: "范文结构 · 观点 + 举例 + 让步 + 结论", body: "I believe that ______.\n\nThe best example is ______. ______. This shows that ______.\n\nAdmittedly, ______. But this does not change the fact that ______.\n\nTherefore, ______.", note: "四段式万能骨架，任何议论文都能套。" },

    { id: "tw20", title: "范文结构 · 从现象到建议（备考型）", body: "Many students ______. As a result, ______.\n\nIn my own experience, ______. I once ______, and it ______.\n\nSo I would suggest three things. First, ______. Second, ______. Third, ______.\n\nIt is not a shortcut, but it is the shortest road I have found.", note: "适合「学习方法 / 时间管理」类命题，结尾句很有力。" }

  ]);
})();