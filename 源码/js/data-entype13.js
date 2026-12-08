/* 升本工坊 v3.13.0 · 英语题型扩容（十二）：写作 wr14–wr20 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.write) return;
  T.write = T.write.concat([

    { id: "wr14", title: "介绍你的学习方法", level: "中等", words: "100 词左右",
      cn: "校英文报「学习园地」栏目征稿：请介绍你在备考中总结出的一种学习方法，并说明它为什么有效。",
      req: ["说清方法的具体步骤", "说明原理或效果", "举一个自己的例子", "100 词左右"],
      sample: "In the past I reviewed new words by reading a long list again and again, and I forgot most of them within a week. Then I tried a method called spaced review.\n\nThe rule is simple. After learning a word, I review it on the same day, then on the second day, the fourth day and the seventh day. Each review takes only two minutes. I write the word in a small notebook and cross out the days as I finish them.\n\nThe reason it works is that forgetting is fastest at the beginning. If I meet a word exactly when I am about to forget it, the memory lasts much longer. In one month my vocabulary test score rose from 62 to 81.\n\nIt is not a shortcut, but it is the shortest road I have found.",
      points: ["先写旧方法的失败，形成对比", "步骤要能照着做（哪几天、几分钟）", "解释原理用常识语言（forgetting is fastest at the beginning）", "用数据证明效果，比形容词可靠"] },

    { id: "wr15", title: "校园环保倡议书", level: "中等", words: "100 词左右",
      cn: "假定你是学生会成员，请写一份英文倡议书，号召同学们减少一次性餐具的使用，并给出三条具体做法。",
      req: ["说明当前问题", "提出三条可执行做法", "发出号召", "100 词左右"],
      sample: "Dear fellow students,\n\nEvery noon our canteen throws away more than a thousand plastic boxes and paper cups. Most of them are used for less than twenty minutes but stay in the ground for hundreds of years.\n\nWe can change this with three small habits. First, bring your own bowl or lunch box; the canteen will fill it for the same price. Second, carry a water bottle instead of buying bottled water. Third, if you order takeaway, choose the option \"no disposable tableware\".\n\nNone of these takes extra time, but together they can remove half of our daily rubbish. Let us start with tomorrow's lunch.\n\nStudent Union",
      points: ["用具体数字开头，比「环境很重要」有力", "三条做法必须是「不用额外努力」的", "每条给出对应结果（same price / half of the rubbish）", "号召落在最近的行动上（tomorrow's lunch）"] },

    { id: "wr16", title: "日记：考完试的一天", level: "基础", words: "80 词左右",
      cn: "请用英语写一篇日记，记录考试结束当天的经历与心情。",
      req: ["日记格式（日期、星期、天气）", "记录当天做过的事", "写出心情变化", "80 词左右"],
      sample: "December 8, Monday, Cloudy\n\nThis afternoon I finished the last exam of the term. When the bell rang, I did not feel as happy as I had expected. I sat there for a moment, looking at the paper I had just handed in.\n\nAfterwards four of us went to a small restaurant near the school and ate hot pot. We talked about the questions we were not sure about, and then we stopped talking and just ate.\n\nNow I am back in my room. The desk is clean for the first time in three months. I am tired, but my mind is quiet, and I think I can sleep well tonight.",
      points: ["日记必须有日期、星期与天气", "心情写「和预期不同」，比直接写 happy 真实", "用一个细节代替抒情（桌子的整洁）", "结尾落在当下的状态"] },

    { id: "wr17", title: "给室友的一封建议信", level: "中等", words: "100 词左右",
      cn: "你的室友每晚很晚才睡，影响了你的休息。请给他写一封简短的英文信，说明情况并提出建议，语气要友善。",
      req: ["说明问题，不指责", "提出两到三条建议", "表达愿意配合", "100 词左右"],
      sample: "Dear Zhang Wei,\n\nI am writing about something small, but I hope you will not mind my mentioning it.\n\nFor the past two weeks I have found it hard to fall asleep, because the light from your desk stays on until after one. I know you are preparing for the exam and I admire your effort, so I do not want you to stop studying. Would it be possible to use a small desk lamp after eleven, and to wear headphones when you watch videos? I could also go to bed earlier so that the light bothers me less.\n\nIf you have any suggestions for me, please tell me honestly. We share this room, and I would rather talk than complain.\n\nYours,\nWang Lin",
      points: ["开头先降低冲突（something small / I hope you will not mind）", "先肯定对方再提要求，避免指责语气", "建议要具体（desk lamp / headphones）", "主动承担一部分（I could go to bed earlier）"] },

    { id: "wr18", title: "介绍一项中国传统节日", level: "中等", words: "110 词左右",
      cn: "你校将举办「中国文化周」，请写一篇英文介绍稿，向外国学生介绍一个中国传统节日，包括时间、习俗与意义。",
      req: ["说明节日时间", "介绍两项习俗", "说明节日的意义", "110 词左右"],
      sample: "Good morning, everyone. Today I would like to introduce the Dragon Boat Festival, which falls on the fifth day of the fifth lunar month.\n\nOn that morning, many families hang a kind of grass beside the door to keep illness away. At noon we eat zongzi, rice wrapped in bamboo leaves, which can be sweet or salty depending on the region. In the afternoon, if there is a river nearby, you will hear drums: teams of twenty row a long narrow boat and race to the finish.\n\nThe festival remembers Qu Yuan, a poet who loved his country. But for most people today it simply means family, food and the beginning of summer. If you are interested, I will teach you how to wrap a zongzi this afternoon.",
      points: ["介绍稿要有开场问候与结尾邀请", "习俗按时间顺序排（早上、中午、下午）", "用定语从句补充信息（which falls on…）", "意义部分落到今天的生活，不止历史"] },

    { id: "wr19", title: "线上学习还是线下学习", level: "较难", words: "120 词左右",
      cn: "疫情期间线上学习成为常态。请你就「线上学习能否取代课堂学习」写一篇短文，说明观点并给出理由。",
      req: ["明确回答能否取代", "给出两条理由", "承认对方观点的一点合理性", "120 词左右"],
      sample: "Can online learning replace the classroom? My answer is no.\n\nAdmittedly, online courses have real advantages. They save the time spent on the road, and a recorded lesson can be watched again and again. For a student in a small town, a good teacher is now only one click away.\n\nHowever, two things cannot be sent through a screen. The first is attention. In a classroom, a teacher sees who is confused and slows down; online, a student can quietly disappear. The second is company. Much of what we learn at school comes from arguing with a classmate or eating lunch beside him.\n\nSo the future is not one or the other. The screen is a useful supplement, but the classroom is still where learning lives.",
      points: ["开头直接回答，态度鲜明", "用 Admittedly 先让步，再转折，结构清晰", "理由要具体到场景（老师放慢速度 / 一起吃午饭）", "结尾用 supplement 与 lives 对比，立住立场"] },

    { id: "wr20", title: "关于校园快递点的投诉信", level: "中等", words: "100 词左右",
      cn: "学校快递点经常排长队且丢件。请给后勤管理处写一封英文信，反映问题并提出改进建议。",
      req: ["说明具体问题", "举出一个例子", "提出两条改进建议", "100 词左右"],

      sample: "Dear Sir or Madam,\n\nI am writing to report a problem with the parcel center on campus.\n\nFor the past month, the queue outside the center has been longer than thirty minutes at noon. Last Thursday I waited forty minutes, and when my turn came, the staff could not find my parcel. It appeared two days later, but nobody explained what had happened.\n\nI would like to suggest two changes. First, add a second counter during the lunch hour, when most students are free. Second, send a short message with the shelf number before students come, so that they can pick up their parcels in one minute.\n\nI hope these suggestions will be considered, as the center serves thousands of us every day.\n\nYours faithfully,\nLi Hua",
      points: ["投诉信要先讲事实、再讲建议，避免情绪化", "举例要有时间、时长、结果三个要素", "建议要针对问题（中午加窗口 / 提前发取件码）", "结尾说明影响范围，增强说服力"] }

  ]);
})();