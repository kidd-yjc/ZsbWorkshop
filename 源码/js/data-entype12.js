/* 升本工坊 v3.13.0 · 英语题型扩容（十一）：写作 wr7–wr13 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.write) return;
  T.write = T.write.concat([

    { id: "wr7", title: "申请加入志愿者协会", level: "中等", words: "100 词左右",
      cn: "假定你是李华，学校志愿者协会正在招新。请用英语写一封申请信，内容包括：1) 你想加入的原因；2) 你的特长；3) 你能参加的时间。",
      req: ["书信格式（称呼、正文、署名）", "说明申请原因与特长", "写清可服务时间", "语气诚恳，100 词左右"],
      sample: "Dear Sir or Madam,\n\nI am Li Hua, a second-year student in the Computer Department. I am writing to apply to join the school volunteer association.\n\nI would like to join because I have benefited a lot from volunteers myself. Last winter, when I was ill, two volunteers helped me carry my books and took notes for me. I want to pass that kindness on. As for my strengths, I am good at computers, so I can design posters and help with online registration. I am also patient and enjoy talking with older people.\n\nI am free on Saturday afternoons and all day Sunday, and I can also work during the winter holiday.\n\nI would be grateful if you could give me a chance.\n\nYours sincerely,\nLi Hua",
      points: ["开头点明身份与写信目的（apply to join）", "原因要具体：用一件小事支撑，不要只说 I want to help others", "特长要与志愿岗位对应（design posters / help with registration）", "结尾用 I would be grateful if… 保持礼貌"] },

    { id: "wr8", title: "给外国朋友介绍成都", level: "中等", words: "100 词左右",
      cn: "你的英国朋友 Peter 计划寒假来四川旅游，请你写信推荐一个城市并说明理由，同时提醒他注意事项。",
      req: ["推荐一座城市并给出两条理由", "介绍一两个可去的地方或可吃的东西", "提醒天气或交通方面的注意事项", "100 词左右"],
      sample: "Dear Peter,\n\nI am glad to hear that you are coming to Sichuan this winter. I would like to recommend Chengdu.\n\nFirst, Chengdu is a city where old and new live together. You can visit the temple in the morning and a modern bookstore in the afternoon. Second, the food here is unforgettable. Hot pot is a must, but if you cannot eat much pepper, you can ask for a mild pot.\n\nDo not miss the Panda Base. Go there before nine in the morning, when the pandas are still active. As for the weather, it is cold and wet in winter, so bring a warm coat. The subway is convenient, and you can buy a card at any station.\n\nWrite to me when you arrive and I will show you around.\n\nYours,\nLi Hua",
      points: ["推荐理由分两层：城市气质 + 美食，避免罗列", "具体到一个可操作的建议（九点前看熊猫）", "提醒要与季节真实对应（冬天湿冷）", "结尾主动提出接待，符合朋友关系"] },

    { id: "wr9", title: "手机该不该带进教室", level: "较难", words: "120 词左右",
      cn: "最近你班就「上课是否允许带手机」展开讨论。请你写一篇短文投稿校英文报，说明两种观点并表达你的看法。",
      req: ["简述支持和反对的两种观点", "给出你自己的立场", "提出一条可行的解决办法", "120 词左右"],
      sample: "Should students be allowed to bring phones into the classroom? Our class had a heated discussion last week.\n\nSome students support the idea. In their opinion, a phone is a useful tool: it can record the teacher's explanation, look up a new word in a second, and remind them of homework. Others disagree strongly. They argue that a single message can break a student's attention for ten minutes, and that games are far more attractive than grammar.\n\nIn my view, the second group is closer to the truth, but a total ban is not realistic. A better solution is a phone box at the front of the classroom. Everyone puts the phone in before class and takes it out afterwards. We keep the tool without keeping the distraction.",
      points: ["两种观点各用一句 In their opinion / They argue that，句式有变化", "自己的立场要明确（closer to the truth）", "解决办法要具体可执行（phone box）", "结尾用对照句收束，比空喊口号有力"] },

    { id: "wr10", title: "一次难忘的失败", level: "中等", words: "100 词左右",
      cn: "英语课要求写一篇记叙文，题目为「一次难忘的失败」。请叙述事情经过，并说明你从中得到的启示。",
      req: ["交代时间、地点、事件", "写出失败的过程与当时的感受", "说明你后来怎么做的", "点出启示，100 词左右"],
      sample: "Last October I took part in the school speech contest. I had written the script and practised it for two weeks, so I was confident.\n\nWhen I walked onto the stage, however, the microphone made a loud noise, and my mind went blank. I stood there for almost ten seconds. When the words finally came back, I had already forgotten the middle part. I finished in a hurry and walked off with a red face.\n\nThat evening I wanted to give up speaking forever. But my teacher asked me one question: \"Did the audience notice your pause as much as you did?\" I did not know. So I signed up again this year. I still feel nervous, but I no longer run away. Failure is not the end; it is information.",
      points: ["记叙文要有具体细节（microphone noise / ten seconds）", "感受要写出来（a red face）", "转折处用 But 引出行动，而不是直接讲道理", "结尾一句点题，不展开说教"] },

    { id: "wr11", title: "图书馆招募通知", level: "中等", words: "90 词左右",
      cn: "假定你是学生会主席，学校图书馆需要周末值班的学生助理。请写一则英文通知，说明工作内容、时间要求和报名方式。",
      req: ["通知格式（标题、正文、落款）", "写清工作内容与时间", "写清报名方式与截止时间", "90 词左右"],
      sample: "NOTICE\n\nStudent Assistants Wanted\n\nThe school library needs six student assistants for the weekend.\n\nThe work includes putting returned books back on the shelves, helping readers find materials, and keeping the reading room quiet. Each assistant works two hours on Saturday or Sunday afternoon, from two to four. Basic computer skills are needed, and first-year students are also welcome.\n\nIf you are interested, please send your name and class to the Student Union office before Friday, December 12. We will inform you of the result by email.\n\nStudent Union",
      points: ["通知要有标题 NOTICE 与落款", "工作内容用动词开头并列（putting / helping / keeping）", "时间、人数、条件写清楚，不要含糊", "截止时间与联系方式必须具体"] },

    { id: "wr12", title: "图表作文：学生课余时间", level: "较难", words: "120 词左右",
      cn: "下图显示某校对 500 名学生课余时间主要活动的调查结果：看手机 45%，运动 25%，阅读 18%，其他 12%。请根据数据写一篇短文，说明现象并分析原因。",
      req: ["描述图表中的主要数据", "分析出现这一现象的原因（至少两条）", "提出你的建议", "120 词左右"],
      sample: "A recent survey of 500 students in our school shows how they spend their spare time. Nearly half of them, 45 percent, spend most of it on their phones. Sport takes second place with 25 percent, reading follows with 18 percent, and the remaining 12 percent choose other activities.\n\nThe figures are not surprising. First, a phone is always within reach, and short videos give pleasure within seconds, while a book demands ten minutes before it becomes interesting. Second, many students are tired after eight hours of classes, so they prefer something that requires no thinking.\n\nThis habit is comfortable but costly. I suggest that every student set aside thirty minutes a day for reading or exercise before touching the phone. Small changes in order, not in willpower, make the difference.",
      points: ["数据要按比例顺序描述，不要逐条抄表", "原因分层：工具特性 + 生理状态", "建议要可执行（先读书再碰手机）", "结尾用 in order, not in willpower 提升语言层次"] },

    { id: "wr13", title: "感谢老师的信", level: "基础", words: "90 词左右",
      cn: "毕业之际，请给你最喜欢的一位老师写一封感谢信，回忆一件具体的事，并表达祝愿。",
      req: ["书信格式", "回忆一件具体的事", "说明这件事对你的影响", "表达祝愿，90 词左右"],
      sample: "Dear Ms. Wang,\n\nI am writing to thank you before I leave school.\n\nI still remember the day you kept me after class in my first year. I had failed a maths test and wanted to give up the subject. You did not tell me to work harder. Instead you asked me to explain one question to you, and then you said, \"You understand it better than you think.\" That sentence changed the way I saw myself.\n\nBecause of you, I stopped being afraid of numbers, and I am now applying to study computer science.\n\nI wish you good health and many happy students.\n\nYours sincerely,\nLi Hua",
      points: ["感谢信的核心是一件具体的事，不是形容词堆砌", "要写出老师的话或动作（引语更真实）", "说明影响要落到可验证的结果（选专业）", "祝愿简短即可"] }

  ]);
})();