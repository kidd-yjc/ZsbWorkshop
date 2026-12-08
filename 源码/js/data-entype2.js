/* 升本工坊 v3.13.0 · 英语题型扩容（一）：完形填空 cz5–cz12
   结构同 data-entype.js：text 里的 {{n}} 是空位，blanks 逐空给选项与解析。 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.cloze) return;
  T.cloze = T.cloze.concat([

    { id: "cz5", title: "把闹钟提前二十分钟", level: "基础",
      text: "For years Lin got up at the last possible minute. She would rush through breakfast, {{1}} the bus and arrive at class already tired. One morning she decided to move her alarm {{2}} twenty minutes earlier. The first week was {{3}}. Her body refused to obey, and twice she turned the alarm off without thinking. But she kept the new {{4}}, and by the third week something had shifted. She now had time to eat, to walk to the station and even to {{5}} the news. The extra twenty minutes did not {{6}} her day longer; it made the same day calmer. Small changes like this rarely feel {{7}} at the beginning. They only look obvious {{8}} they have already worked. If you want to start tomorrow, do not plan a whole new {{9}}. Just move one thing a little {{10}}.",
      blanks: [
        { n: 1, opts: ["miss", "catch", "drive", "clean"], ans: 1, why: "catch the bus 赶公交，与前文匆忙相呼应。" },
        { n: 2, opts: ["by", "to", "at", "for"], ans: 0, why: "提前二十分钟用 by twenty minutes 表示幅度。" },
        { n: 3, opts: ["easy", "hard", "quiet", "cheap"], ans: 1, why: "后文说身体不听使唤，说明第一周很难。" },
        { n: 4, opts: ["job", "rule", "habit", "price"], ans: 2, why: "keep the new habit 指把新习惯坚持下去。" },
        { n: 5, opts: ["watch", "read", "write", "draw"], ans: 1, why: "read the news 读新闻，与「有时间」对应。" },
        { n: 6, opts: ["make", "take", "give", "find"], ans: 0, why: "make the day longer 使一天变长。" },
        { n: 7, opts: ["wrong", "important", "strange", "useful"], ans: 3, why: "开头往往感觉不到有用，后来才明显。" },
        { n: 8, opts: ["before", "after", "unless", "though"], ans: 1, why: "已经见效之后才显得理所当然。" },
        { n: 9, opts: ["life", "plan", "book", "class"], ans: 1, why: "不要一下子安排一整套新计划。" },
        { n: 10, opts: ["earlier", "later", "slower", "higher"], ans: 0, why: "把一件事提前一点，呼应全文主题。" }
      ] },

    { id: "cz6", title: "注意力被偷走了", level: "中等",
      text: "You sit down to study. Two minutes later your phone lights up, and you pick it up \"just to check\". Twenty minutes pass. Nothing terrible has happened, {{1}} you have lost the thread of what you were reading. Researchers call this a {{2}} of attention, and it is more expensive than it looks. After each interruption the brain needs time to {{3}} where it stopped. Some studies suggest it takes more than twenty minutes to return to full {{4}}. The {{5}} is not to throw the phone away, but to make the interruption {{6}}. Put it in another room while you work. If you need it for a timer, turn off the {{7}}. You will still be tempted, {{8}} the temptation will be a little further away. Focus is not a {{9}} you are born with; it is a muscle you train {{10}} repetition.",
      blanks: [
        { n: 1, opts: ["so", "but", "because", "if"], ans: 1, why: "没什么大事发生，但思路断了，转折关系。" },
        { n: 2, opts: ["gift", "loss", "prize", "story"], ans: 1, why: "loss of attention 注意力流失。" },
        { n: 3, opts: ["forget", "remember", "hide", "copy"], ans: 1, why: "大脑要重新想起停下的位置。" },
        { n: 4, opts: ["speed", "silence", "focus", "sleep"], ans: 2, why: "return to full focus 回到完全专注。" },
        { n: 5, opts: ["answer", "question", "problem", "reason"], ans: 0, why: "the answer is... 引出解决办法。" },
        { n: 6, opts: ["easier", "harder", "longer", "louder"], ans: 1, why: "让打扰变得更难发生。" },
        { n: 7, opts: ["light", "notifications", "screen", "case"], ans: 1, why: "关掉通知，而不是关掉屏幕。" },
        { n: 8, opts: ["and", "or", "but", "for"], ans: 2, why: "诱惑仍在，但离得远一点，转折。" },
        { n: 9, opts: ["talent", "habit", "rule", "lesson"], ans: 0, why: "专注不是天生的才能。" },
        { n: 10, opts: ["through", "against", "without", "beyond"], ans: 0, why: "train through repetition 靠重复训练。" }
      ] },

    { id: "cz7", title: "图书馆里的一小时", level: "基础",
      text: "The town library opens at nine, and by ten every seat near the window is {{1}}. Most people come for the same reason: at home there is always something {{2}} to do. Here the silence does the work for you. One student said she could finish in an hour what used to {{3}} her a whole afternoon. The library also lends more than books. You can borrow a {{4}}, a charger, even a pair of headphones. The librarian explains that these small things {{5}} a big difference to people who cannot afford them. {{6}} the library is not only for studying. Retired workers read newspapers, children listen to stories, and job hunters {{7}} out forms at the computers. On rainy days the reading room is {{8}}. It is one of the few places in town where nobody {{9}} you to buy anything. You can simply sit, and {{10}}.",
      blanks: [
        { n: 1, opts: ["free", "taken", "clean", "broken"], ans: 1, why: "座位被占：every seat is taken。" },
        { n: 2, opts: ["better", "else", "easy", "new"], ans: 1, why: "家里总有别的事可做：something else to do。" },
        { n: 3, opts: ["cost", "pay", "take", "spend"], ans: 2, why: "take sb. time 花费某人时间。" },
        { n: 4, opts: ["desk", "laptop", "chair", "window"], ans: 1, why: "与 charger、headphones 并列的可借物品。" },
        { n: 5, opts: ["take", "make", "do", "get"], ans: 1, why: "make a difference 固定搭配。" },
        { n: 6, opts: ["So", "But", "Or", "For"], ans: 1, why: "下面讲的不只是学习功能，转折。" },
        { n: 7, opts: ["fill", "write", "put", "give"], ans: 0, why: "fill out forms 填表。" },
        { n: 8, opts: ["empty", "closed", "full", "quiet"], ans: 2, why: "下雨天阅览室坐满人。" },
        { n: 9, opts: ["asks", "tells", "wants", "helps"], ans: 0, why: "没人要求你买东西。" },
        { n: 10, opts: ["leave", "read", "pay", "wait"], ans: 1, why: "坐下读书，呼应全文。" }
      ] },

    { id: "cz8", title: "一个瓶子的四百年", level: "较难",
      text: "A plastic bottle used for five minutes can stay in the environment for four hundred years. That {{1}} is easy to say and hard to imagine. Scientists found bottles from the 1970s still {{2}} on the sea floor, with the labels gone but the shape {{3}}. Plastic does not disappear; it breaks into smaller and smaller {{4}}, which fish mistake for food. The pieces then travel up the food {{5}} until they reach our plates. Some countries now {{6}} single-use bottles in schools and offices. Others {{7}} money for returned bottles, and the return rate rises quickly {{8}} there is a small reward. Neither policy is perfect, {{9}} both point in the same direction: make the convenient choice {{10}} the careless one.",
      blanks: [
        { n: 1, opts: ["number", "story", "price", "way"], ans: 0, why: "four hundred years 是个数字。" },
        { n: 2, opts: ["lie", "lying", "lay", "lain"], ans: 1, why: "find sth doing 结构，用现在分词 lying。" },
        { n: 3, opts: ["gone", "wrong", "clear", "new"], ans: 2, why: "标签没了但形状还清楚。" },
        { n: 4, opts: ["pieces", "colors", "shops", "ships"], ans: 0, why: "碎成越来越小的碎片。" },
        { n: 5, opts: ["chain", "shop", "trip", "list"], ans: 0, why: "food chain 食物链。" },
        { n: 6, opts: ["sell", "ban", "buy", "wash"], ans: 1, why: "禁用一次性瓶。" },
        { n: 7, opts: ["save", "pay", "borrow", "lose"], ans: 1, why: "退瓶给钱，pay money for returned bottles。" },
        { n: 8, opts: ["before", "unless", "once", "though"], ans: 2, why: "一旦有小奖励，回收率就上升。" },
        { n: 9, opts: ["and", "so", "but", "because"], ans: 2, why: "两种政策都不完美，但方向一致。" },
        { n: 10, opts: ["more", "less", "harder", "slower"], ans: 1, why: "让「省事的选择」变得不那么随手。" }
      ] },

    { id: "cz9", title: "第一次面试", level: "中等",
      text: "Wang had prepared for the interview for three days. He memorised answers, printed his resume twice and arrived forty minutes {{1}}. Waiting in the hall, he felt his hands go cold. When his name was called, the first question was not about skills at all. \"Tell me about a time you {{2}},\" the manager said. Wang froze. He had prepared for success, not for {{3}}. Then he remembered a group project that had gone badly in his second year. He described what he had done {{4}}, what he had learned, and what he would do {{5}}. The manager nodded and wrote something down. Later Wang understood: the question was never about the failure itself, {{6}} about how he handled it. Nobody expects a student to be {{7}}. What they want to see is whether you can look at your own mistakes {{8}} and change. He did not get every answer right that day, {{9}} he left the room feeling that he had been {{10}}.",
      blanks: [
        { n: 1, opts: ["late", "early", "again", "alone"], ans: 1, why: "提前四十分钟到：arrive early。" },
        { n: 2, opts: ["failed", "studied", "travelled", "worked"], ans: 0, why: "后文谈失败经历，故为 failed。" },
        { n: 3, opts: ["money", "failure", "travel", "praise"], ans: 1, why: "他只准备了成功，没准备失败。" },
        { n: 4, opts: ["wrong", "well", "quickly", "late"], ans: 0, why: "讲自己哪里做错了。" },
        { n: 5, opts: ["differently", "again", "later", "too"], ans: 0, why: "下次会怎么做，用 differently。" },
        { n: 6, opts: ["and", "or", "but", "so"], ans: 2, why: "not about... but about... 结构。" },
        { n: 7, opts: ["perfect", "honest", "quiet", "lucky"], ans: 0, why: "没人指望学生完美。" },
        { n: 8, opts: ["angrily", "honestly", "slowly", "loudly"], ans: 1, why: "诚实看待自己的错误。" },
        { n: 9, opts: ["so", "but", "for", "or"], ans: 1, why: "不是每题都对，但感觉被听见。" },
        { n: 10, opts: ["paid", "heard", "chosen", "tested"], ans: 1, why: "be heard 被认真听见。" }
      ] },

    { id: "cz10", title: "睡不够的大脑", level: "中等",
      text: "Students often treat sleep as something to {{1}} when there is too much to do. The maths seems simple: two more hours of study instead of two hours in bed. The brain, {{2}}, does not work that way. During sleep the day's information is {{3}} and stored. Cut the sleep and the storage fails, which is why a whole night of memorising can {{4}} into nothing. One experiment asked two groups to learn the same list of words. The group that slept eight hours remembered about a third {{5}} than the group that stayed up. Lack of sleep also makes people {{6}}: small problems feel larger, and patience runs out faster. The {{7}} advice is boring and reliable. Keep a fixed bedtime, put the phone {{8}} the bed, and stop drinking coffee after four in the afternoon. None of this feels like {{9}}. It is simply the cheapest way to make your study hours {{10}}.",
      blanks: [
        { n: 1, opts: ["cut", "add", "buy", "keep"], ans: 0, why: "把睡眠当作可削减的东西。" },
        { n: 2, opts: ["therefore", "however", "besides", "otherwise"], ans: 1, why: "大脑并不这么运作，转折。" },
        { n: 3, opts: ["forgotten", "sorted", "hidden", "copied"], ans: 1, why: "睡眠中白天的信息被分类整理。" },
        { n: 4, opts: ["turn", "grow", "come", "look"], ans: 0, why: "turn into nothing 化为乌有。" },
        { n: 5, opts: ["less", "more", "better", "worse"], ans: 1, why: "睡了的一组记得多三分之一。" },
        { n: 6, opts: ["calmer", "angrier", "taller", "quieter"], ans: 1, why: "缺觉让人更易怒。" },
        { n: 7, opts: ["best", "latest", "funniest", "longest"], ans: 0, why: "最好的建议往往很无聊。" },
        { n: 8, opts: ["on", "under", "away from", "next to"], ans: 2, why: "把手机放远离床。" },
        { n: 9, opts: ["progress", "exercise", "rest", "fun"], ans: 0, why: "这些做起来不像「进步」。" },
        { n: 10, opts: ["shorter", "longer", "count", "end"], ans: 2, why: "让学习时间真正算数。" }
      ] },

    { id: "cz11", title: "跑步教会我的事", level: "基础",
      text: "I started running because a friend said it would help me relax. The first week I could not {{1}} two kilometres without stopping. My legs hurt, my breathing was {{2}}, and I wanted to quit after every run. What kept me going was not willpower but a {{3}}: I wrote every run on the calendar, even the bad ones. Seeing the row of marks grow made skipping a day feel like {{4}} something away. Three months later I ran my first ten kilometres. The surprising part was not the distance; it was how {{5}} my mind had become. Problems that used to circle in my head for hours now {{6}} themselves while I ran. I still do not enjoy every kilometre. {{7}} I have learned that the hardest part is always the first ten minutes, and that the body {{8}} far more than the mind believes. If you are thinking about starting, choose a {{9}} goal, put on your shoes, and go {{10}} today's excuse.",
      blanks: [
        { n: 1, opts: ["run", "walk", "swim", "jump"], ans: 0, why: "跑不了两公里。" },
        { n: 2, opts: ["deep", "short", "slow", "easy"], ans: 1, why: "呼吸又短又急。" },
        { n: 3, opts: ["habit", "friend", "prize", "photo"], ans: 0, why: "在日历上记录形成习惯。" },
        { n: 4, opts: ["giving", "taking", "making", "putting"], ans: 0, why: "skip a day 像把什么丢掉：give away。" },
        { n: 5, opts: ["tired", "quiet", "busy", "strong"], ans: 1, why: "心里变安静了。" },
        { n: 6, opts: ["answer", "solve", "help", "ask"], ans: 1, why: "问题在跑步时自己解决了。" },
        { n: 7, opts: ["And", "But", "So", "For"], ans: 1, why: "并非每公里都享受，转折。" },
        { n: 8, opts: ["costs", "needs", "can", "must"], ans: 2, why: "身体能做到的比想象多。" },
        { n: 9, opts: ["small", "huge", "final", "secret"], ans: 0, why: "定个小目标开始。" },
        { n: 10, opts: ["with", "for", "to", "without"], ans: 3, why: "别带着今天的借口出门。" }
      ] },

    { id: "cz12", title: "志愿者的两个小时", level: "中等",
      text: "Every Saturday morning, Zhou spends two hours at a community centre helping older people use smartphones. He teaches them how to make a video call, how to pay a bill and how to {{1}} a photo to their children. The work is repetitive, and some lessons {{2}} three or four times. Yet he keeps coming back. \"They {{3}} me like a grandson,\" he says. \"That is worth more than the two hours.\" Volunteering like this is often described as {{4}} work, which makes it sound one-sided. In fact both sides {{5}}. The older people get help; the students get practice in patience and in explaining things {{6}}. They also hear stories that no textbook {{7}}. Researchers who study volunteering find that people who give time regularly report {{8}} stress and a stronger sense of purpose. The {{9}} is small: two hours a week. The {{10}} is a relationship that lasts longer than the lesson.",
      blanks: [
        { n: 1, opts: ["send", "take", "make", "draw"], ans: 0, why: "send a photo 发照片。" },
        { n: 2, opts: ["end", "repeat", "begin", "change"], ans: 1, why: "有的课要重复三四次。" },
        { n: 3, opts: ["treat", "call", "ask", "teach"], ans: 0, why: "treat sb. like... 把某人当……" },
        { n: 4, opts: ["easy", "charity", "office", "team"], ans: 1, why: "charity work 公益工作。" },
        { n: 5, opts: ["fail", "win", "benefit", "leave"], ans: 2, why: "双方都受益。" },
        { n: 6, opts: ["clearly", "loudly", "slowly", "quietly"], ans: 0, why: "把事讲清楚。" },
        { n: 7, opts: ["has", "offers", "tells", "shows"], ans: 1, why: "课本给不了的故事。" },
        { n: 8, opts: ["more", "less", "same", "higher"], ans: 1, why: "志愿者的压力更小。" },
        { n: 9, opts: ["cost", "price", "money", "time"], ans: 0, why: "the cost is small 代价很小。" },
        { n: 10, opts: ["reward", "problem", "reason", "answer"], ans: 0, why: "回报是一段更长久的关系。" }
      ] }

  ]);
})();