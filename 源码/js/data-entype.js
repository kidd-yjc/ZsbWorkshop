/* 升本工坊 v3.11.0 · 英语题型专练数据
   四川《大学英语》考试要求列的题型池：补全对话、词汇与语法结构、阅读理解、
   选词填空、选句填空、完形填空、短文改错（另有翻译与写作）。
   本站原来只有词汇、语法、阅读、翻译句型、作文模板，缺了四类，这里补上。
   标记约定：正文里的 {{1}} {{2}} … 就是空位。
*/
window.EN_TYPE = {
  /* ================= 完形填空 ================= */
  cloze: [
    { id: "cz1", title: "四十岁重回课堂", level: "中等",
      text: "At forty, Daniel decided to go back to school. He had left school at sixteen, and for years he believed that books were not for people like him. {{1}} his friends laughed at the idea, he signed up for a night class. The first term was {{2}}. He read each page three times and still forgot what he had read. But he kept a notebook and wrote down one sentence every night. By the end of the year, something had {{3}}. He began to {{4}} the writer's argument before finishing the chapter. Now he reads on the bus, {{5}} he used to scroll through his phone. \u201cThe pages don't change,\u201d he says. \u201c{{6}} I read them differently.\u201d His teacher believes that adult learners often {{7}} faster than teenagers, because they know why they are studying. Daniel {{8}} agrees. He is not {{9}} to be the best student in the room. He only wants to {{10}} his own record from last month.",
      blanks: [
        { n: 1, opts: ["Because", "Although", "Unless", "Since"], ans: 1, why: "前后是让步关系：朋友笑他，他还是报名了。" },
        { n: 2, opts: ["easy", "short", "hard", "safe"], ans: 2, why: "后文说读三遍还记不住，说明第一学期很难。" },
        { n: 3, opts: ["changed", "left", "failed", "waited"], ans: 0, why: "something had changed 表示「有些东西变了」。" },
        { n: 4, opts: ["copy", "guess", "doubt", "follow"], ans: 3, why: "follow the argument 指跟上作者的论证。" },
        { n: 5, opts: ["which", "where", "what", "when"], ans: 1, why: "先行词是 the bus，从句缺地点状语，用 where。" },
        { n: 6, opts: ["So", "Or", "But", "For"], ans: 2, why: "书没变，但读法变了，转折关系。" },
        { n: 7, opts: ["progress", "arrive", "escape", "apologize"], ans: 0, why: "progress 作动词表示取得进步。" },
        { n: 8, opts: ["hardly", "never", "completely", "seldom"], ans: 2, why: "completely agrees 完全同意，与后文解释一致。" },
        { n: 9, opts: ["trying", "afraid", "able", "ready"], ans: 0, why: "is not trying to be 表示不打算成为。" },
        { n: 10, opts: ["break", "beat", "hold", "lose"], ans: 1, why: "beat a record 打破纪录是固定搭配。" }
      ] },

    { id: "cz2", title: "遗忘不是故障", level: "较难",
      text: "Most people think memory is like a box: once something is put in, it stays there. Scientists now {{1}} a different picture. Forgetting is not a {{2}}; it is part of how the brain works. Every time we recall something, the memory becomes {{3}} again and can be slightly rewritten. That is why two people who saw the same event may {{4}} it differently. Sleep plays a key {{5}}. During deep sleep the brain {{6}} what you learned during the day, keeping what matters and {{7}} the rest. Students who study all night often remember {{8}} than those who sleep. So the best {{9}} for an exam may be simple: review, then sleep. Your brain will do the rest {{10}} you.",
      blanks: [
        { n: 1, opts: ["draw", "paint", "build", "describe"], ans: 0, why: "draw a picture 是固定搭配，意为「描绘一幅图景」。" },
        { n: 2, opts: ["rule", "failure", "prize", "story"], ans: 1, why: "下文说遗忘是大脑工作方式的一部分，所以它不是「失败」。" },
        { n: 3, opts: ["stable", "silent", "active", "empty"], ans: 2, why: "回忆时记忆被重新激活，才能被轻微改写。" },
        { n: 4, opts: ["tell", "remember", "write", "hear"], ans: 1, why: "同一事件的两个人记法不同。" },
        { n: 5, opts: ["role", "word", "note", "step"], ans: 0, why: "play a key role 起关键作用。" },
        { n: 6, opts: ["ignores", "sorts", "hides", "copies"], ans: 1, why: "sort 表示分类整理，与后面「留下重要的」对应。" },
        { n: 7, opts: ["keeping", "dropping", "finding", "counting"], ans: 1, why: "与 keeping 并列，dropping the rest 丢掉其余。" },
        { n: 8, opts: ["better", "less", "more", "worse"], ans: 1, why: "熬夜的人记得更少，than those who sleep 作对比。" },
        { n: 9, opts: ["gift", "reason", "advice", "answer"], ans: 2, why: "对考试最好的建议，advice 不可数。" },
        { n: 10, opts: ["to", "for", "with", "at"], ans: 1, why: "do the rest for you 替你做剩下的。" }
      ] },

    { id: "cz3", title: "走路的安静力量", level: "中等",
      text: "Walking is the most {{1}} form of exercise, and perhaps the most useful. It needs no equipment and no special {{2}}. A twenty-minute walk after lunch can {{3}} the way you feel all afternoon. Writers and scientists have long {{4}} that ideas arrive more easily when the body is moving. Charles Darwin built a path behind his house and walked it every day, {{5}} he called his \u201cthinking path\u201d. Walking also {{6}} stress: the rhythm of steps slows breathing and gives the mind something simple to {{7}}. You do not need to walk fast. What {{8}} is doing it often. If you can {{9}} a walk into your daily routine, you will {{10}} notice the difference in a month.",
      blanks: [
        { n: 1, opts: ["expensive", "simple", "dangerous", "modern"], ans: 1, why: "后文说不需要器材，说明它「简单」。" },
        { n: 2, opts: ["price", "clothes", "skill", "place"], ans: 2, why: "与 equipment 并列，指不需要特别技巧。" },
        { n: 3, opts: ["change", "copy", "waste", "hide"], ans: 0, why: "change the way you feel 改变你的感受。" },
        { n: 4, opts: ["doubted", "noticed", "refused", "forgotten"], ans: 1, why: "作家和科学家早就注意到这一现象。" },
        { n: 5, opts: ["which", "who", "what", "where"], ans: 0, why: "非限制性定语从句指前面整件事，用 which。" },
        { n: 6, opts: ["creates", "reduces", "measures", "doubles"], ans: 1, why: "走路减压，reduce stress。" },
        { n: 7, opts: ["follow", "avoid", "break", "hide"], ans: 0, why: "让大脑有个简单的东西可以跟随，即脚步节奏。" },
        { n: 8, opts: ["costs", "matters", "fails", "waits"], ans: 1, why: "What matters is... 重要的是……。" },
        { n: 9, opts: ["cut", "fit", "throw", "keep"], ans: 1, why: "fit sth into your routine 把某事挤进日常。" },
        { n: 10, opts: ["hardly", "probably", "never", "suddenly"], ans: 1, why: "一个月后你大概会注意到变化。" }
      ] },

    { id: "cz4", title: "学会说不", level: "中等",
      text: "For years Lin said yes to everything. When a classmate asked her to {{1}} a poster at midnight, she agreed. When her boss added one more task, she {{2}}. She thought saying no would make people dislike her. Then she became ill, and no one {{3}} why she was so tired. Her doctor asked a simple question: \u201cWhat do you really {{4}}?\u201d Lin could not answer. She started small. The next time a friend asked for a favour she could not {{5}}, she said, \u201cI can't this week, but I can next Monday.\u201d To her {{6}}, nothing bad happened. People simply found another way. Saying no is not {{7}} others; it is being honest about what you can do. A clear \u201cno\u201d is often more {{8}} than a promise you cannot keep. Lin now keeps a short list of what {{9}} most, and she checks it before she {{10}}.",
      blanks: [
        { n: 1, opts: ["put up", "take down", "give away", "look after"], ans: 0, why: "put up a poster 张贴海报。" },
        { n: 2, opts: ["refused", "argued", "agreed", "left"], ans: 2, why: "与前句 she agreed 呼应，她又答应了。" },
        { n: 3, opts: ["asked", "understood", "remembered", "explained"], ans: 1, why: "没人明白她为什么这么累。" },
        { n: 4, opts: ["want", "earn", "lose", "owe"], ans: 0, why: "医生问：你真正想要什么。" },
        { n: 5, opts: ["refuse", "afford", "manage", "accept"], ans: 2, why: "manage a favour 指腾不出手去帮这个忙。" },
        { n: 6, opts: ["surprise", "anger", "sadness", "fear"], ans: 0, why: "to her surprise 令她惊讶的是。" },
        { n: 7, opts: ["helping", "hurting", "trusting", "teaching"], ans: 1, why: "拒绝不是伤害别人。" },
        { n: 8, opts: ["useful", "common", "difficult", "expensive"], ans: 0, why: "明确的「不」比做不到的承诺更有用。" },
        { n: 9, opts: ["costs", "matters", "changes", "fails"], ans: 1, why: "what matters most 最重要的事。" },
        { n: 10, opts: ["speaks", "answers", "decides", "leaves"], ans: 2, why: "做决定前先看清单。" }
      ] }
  ],

  /* ================= 选句填空（七选五） ================= */
  seven: [
    { id: "sv1", title: "怎么把读书变成习惯", level: "中等",
      text: "Reading is like any other skill: it grows with practice. {{1}} Here is how to make it a daily habit.\n\nFirst, start small. Ten pages a night is enough. {{2}} A short session you finish is better than a long one you abandon.\n\nSecond, keep the book where you can see it. {{3}} If it is hidden in a drawer, you will forget it exists.\n\nThird, read what you enjoy. {{4}} You can always move to harder books later.\n\nFinally, talk about what you read. {{5}} Explaining an idea to someone else is the fastest way to remember it.",
      opts: ["A. A book left on the table is a silent reminder.", "B. But most people give up in the first week.", "C. Nobody starts with classic literature.", "D. Tell a friend one thing you learned today.", "E. Ten pages will not change your life overnight, but they keep the habit alive.", "F. The goal is to return to the page tomorrow, not to finish today.", "G. So the first step is to accept that you will read slowly."],
      ans: [1, 5, 0, 2, 3] },

    { id: "sv2", title: "小组学习为什么会失败", level: "较难",
      text: "Studying with friends sounds like a good idea. {{1}} The problem is that a group can easily become a party.\n\nA useful group needs a clear task. {{2}} \u201cReview Chapter 5 and explain it to each other\u201d works; \u201cstudy together\u201d does not.\n\nIt also needs a time limit. {{3}} A two-hour session with a break in the middle is usually enough.\n\nMost importantly, everyone should prepare alone first. {{4}} Coming to a group with nothing to say wastes everyone's time.\n\n{{5}} Used well, a group can catch mistakes that you would never notice alone.",
      opts: ["A. Without one, the talk drifts to films and food.", "B. Together they can be more than the sum of the parts.", "C. But it often turns into an hour of chatting and ten minutes of work.", "D. Reading the chapter alone before the meeting gives you something to contribute.", "E. After that, the group should stop, even if the work is unfinished.", "F. A group is a tool, not a habit.", "G. Someone should be responsible for keeping time."],
      ans: [2, 0, 6, 3, 5] },

    { id: "sv3", title: "新工作的第一周", level: "中等",
      text: "Your first week at a new job is mostly about learning names and rules. {{1}}\n\nAsk questions early. {{2}} People would rather answer a question now than fix a mistake later.\n\nWrite things down. {{3}} You will not remember where the printer is after being told once.\n\nEat lunch with your new colleagues. {{4}} It is the easiest way to learn how things really work.\n\nAnd be patient with yourself. {{5}} Nobody expects you to be productive in the first month.",
      opts: ["A. A small notebook saves you from asking the same thing twice.", "B. It is also the week when people form their first impression of you.", "C. The first question is always the hardest to ask.", "D. The conversation at the table tells you more than any handbook.", "E. Every workplace has its own language, and you are not expected to speak it yet.", "F. So ask before you are sure, not after you are lost.", "G. You may feel useless for a while, and that is normal."],
      ans: [1, 5, 0, 3, 6] }
  ],

  /* ================= 补全对话 ================= */
  dialog: [
    { id: "dg1", title: "在图书馆借书",
      lines: [
        { who: "A", text: "Good morning. {{1}}" },
        { who: "B", text: "Yes, I'd like to borrow these two books." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Here you are. How long can I keep them?" },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "Can I renew them online?" },
        { who: "A", text: "{{4}} Just log in with your student number." },
        { who: "B", text: "Great, thanks." }
      ],
      blanks: [
        { n: 1, opts: ["Can I help you?", "Are you a student?", "Where are you going?", "Do you like reading?"], ans: 0, why: "服务台开场询问需要什么帮助。" },
        { n: 2, opts: ["Your books are late.", "May I see your card?", "I don't know.", "Please be quiet."], ans: 1, why: "借书要出示借阅卡。" },
        { n: 3, opts: ["Two weeks.", "Two yuan.", "Two books.", "Two hours."], ans: 0, why: "回答 How long，只能是时间长度。" },
        { n: 4, opts: ["No, you can't.", "Only once.", "Yes, twice at most.", "It's broken."], ans: 2, why: "后文告诉他怎么登录，说明可以续借。" }
      ] },

    { id: "dg2", title: "问路去火车站",
      lines: [
        { who: "A", text: "Excuse me, could you tell me how to get to the train station?" },
        { who: "B", text: "{{1}} It's about ten minutes on foot." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Go straight and turn left at the second crossing." },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "Yes, you'll see a bank on the corner. The station is opposite it." },
        { who: "A", text: "{{4}}" },
        { who: "B", text: "You're welcome. Have a good trip." }
      ],
      blanks: [
        { n: 1, opts: ["Sorry, I'm new here.", "Sure.", "I don't think so.", "Never mind."], ans: 1, why: "后面直接给距离，说明愿意指路。" },
        { n: 2, opts: ["How far is it?", "Which way should I go?", "How much is it?", "Where are you from?"], ans: 1, why: "下一句回答怎么走，问的应是方向。" },
        { n: 3, opts: ["Is it far?", "Is there a bank near it?", "Is it open?", "Is it safe?"], ans: 1, why: "回答以 Yes, you'll see a bank 开头，问的是附近有没有银行。" },
        { n: 4, opts: ["Thank you very much.", "I'm sorry.", "Not at all.", "See you."], ans: 0, why: "对方说 You're welcome，前面应是道谢。" }
      ] },

    { id: "dg3", title: "在诊所",
      lines: [
        { who: "D", text: "What seems to be the problem?" },
        { who: "P", text: "{{1}}" },
        { who: "D", text: "How long have you had it?" },
        { who: "P", text: "{{2}}" },
        { who: "D", text: "Let me have a look. {{3}}" },
        { who: "P", text: "Is it serious?" },
        { who: "D", text: "{{4}} Take this medicine twice a day and rest." }
      ],
      blanks: [
        { n: 1, opts: ["I have a headache and a sore throat.", "I'm fine, thank you.", "I lost my keys.", "I want some water."], ans: 0, why: "医生问哪里不舒服，要答症状。" },
        { n: 2, opts: ["For about three days.", "At home.", "Very well.", "Yes, I do."], ans: 0, why: "回答 How long，用时间段。" },
        { n: 3, opts: ["You should go home.", "Open your mouth, please.", "I'll call you later.", "That's too expensive."], ans: 1, why: "检查喉咙要说张嘴。" },
        { n: 4, opts: ["Nothing serious, but you need rest.", "You must stay in hospital.", "I have no idea.", "Never mind."], ans: 0, why: "后面只开药并让休息，说明不严重。" }
      ] },

    { id: "dg4", title: "订房间",
      lines: [
        { who: "R", text: "Good afternoon. Can I help you?" },
        { who: "G", text: "{{1}}" },
        { who: "R", text: "Single or double?" },
        { who: "G", text: "{{2}}" },
        { who: "R", text: "For how many nights?" },
        { who: "G", text: "{{3}}" },
        { who: "R", text: "That's 480 yuan in total. {{4}}" },
        { who: "G", text: "By card, please." }
      ],
      blanks: [
        { n: 1, opts: ["I'd like to book a room.", "I'm just looking.", "I lost my bag.", "The lift is broken."], ans: 0, why: "前台问需要什么，客人要订房。" },
        { n: 2, opts: ["Two nights.", "A single room, please.", "By card.", "Thank you."], ans: 1, why: "对方问单人间还是双人间。" },
        { n: 3, opts: ["Two nights, from Friday.", "A single room.", "480 yuan.", "Yes, please."], ans: 0, why: "问住几晚，答晚数与入住日。" },
        { n: 4, opts: ["How would you like to pay?", "Where are you from?", "When will you leave?", "What's your name?"], ans: 0, why: "下一句 By card 是付款方式。" }
      ] },

    { id: "dg5", title: "机场值机",
      lines: [
        { who: "C", text: "Good morning. May I see your ticket and passport?" },
        { who: "P", text: "{{1}}" },
        { who: "C", text: "How many bags are you checking in?" },
        { who: "P", text: "{{2}}" },
        { who: "C", text: "Please put them on the scale. {{3}}" },
        { who: "P", text: "Window seat, please." },
        { who: "C", text: "Here is your boarding pass. {{4}}" },
        { who: "P", text: "Thank you. Where is the gate?" }
      ],
      blanks: [
        { n: 1, opts: ["Here you are.", "No, thanks.", "I'm sorry.", "Not yet."], ans: 0, why: "递证件时说 Here you are。" },
        { n: 2, opts: ["Just one.", "Two hours.", "Yes, I am.", "On the desk."], ans: 0, why: "问托运几件，答件数。" },
        { n: 3, opts: ["Do you have a seat preference?", "Where are you going?", "How old are you?", "What time is it?"], ans: 0, why: "客人回答 Window seat，问的是座位偏好。" },
        { n: 4, opts: ["Boarding starts at 9:20.", "The flight is cancelled.", "Please pay here.", "You are too late."], ans: 0, why: "递登机牌后告知登机时间。" }
      ] }
  ],

  /* ================= 短文改错 ================= */
  proof: [
    { id: "pf1", title: "我的英语学习", level: "基础",
      lines: [
        { bad: "I have learned English for three year.", good: "I have learned English for three years.", why: "three 后面的可数名词要用复数。" },
        { bad: "Last week I join a reading club.", good: "Last week I joined a reading club.", why: "Last week 是过去时间，动词用过去式。" },
        { bad: "There are many book in the club.", good: "There are many books in the club.", why: "many 修饰可数名词复数。" },
        { bad: "The members are very friend to me.", good: "The members are very friendly to me.", why: "be 动词后要用形容词 friendly。" },
        { bad: "I go there two time a week.", good: "I go there twice a week.", why: "「两次」用 twice，或 two times。" },
        { bad: "Reading English books help me a lot.", good: "Reading English books helps me a lot.", why: "动名词作主语视为单数，谓语加 s。" },
        { bad: "I also learned how to express me clearly.", good: "I also learned how to express myself clearly.", why: "express oneself 表达自己，用反身代词。" },
        { bad: "I will keep read every day.", good: "I will keep reading every day.", why: "keep doing sth 是固定搭配。" }
      ] },

    { id: "pf2", title: "我们的学校", level: "基础",
      lines: [
        { bad: "Our school is locating in the east of Chengdu.", good: "Our school is located in the east of Chengdu.", why: "be located in 表示位于，用过去分词。" },
        { bad: "It built in 1958 and has a long history.", good: "It was built in 1958 and has a long history.", why: "学校是被建的，用被动语态过去时。" },
        { bad: "There is four buildings in our school.", good: "There are four buildings in our school.", why: "主语是复数，there be 用 are。" },
        { bad: "The library is the most quiet place here.", good: "The library is the quietest place here.", why: "单音节词 quiet 的最高级用 -est。" },
        { bad: "Students can borrow books as more as they like.", good: "Students can borrow as many books as they like.", why: "as ... as 中间用原级，books 可数用 many。" },
        { bad: "I often go to the library reading in the afternoon.", good: "I often go to the library to read in the afternoon.", why: "表示目的用不定式 to read。" },
        { bad: "The teachers there are very kindly.", good: "The teachers there are very kind.", why: "be 动词后作表语用形容词 kind。" },
        { bad: "We all enjoy to study in such a beautiful school.", good: "We all enjoy studying in such a beautiful school.", why: "enjoy doing sth，不接不定式。" }
      ] },

    { id: "pf3", title: "云南之行", level: "中等",
      lines: [
        { bad: "Last summer I go to Yunnan with my family.", good: "Last summer I went to Yunnan with my family.", why: "last summer 是过去时间。" },
        { bad: "The weather there was warm and comfortably.", good: "The weather there was warm and comfortable.", why: "与 warm 并列作表语，用形容词。" },
        { bad: "We visit a small village near Dali.", good: "We visited a small village near Dali.", why: "全文是过去时，此处也用过去式。" },
        { bad: "The people in the village were friendlier than we expect.", good: "The people in the village were friendlier than we had expected.", why: "比过去更早的预期，用过去完成时。" },
        { bad: "There were many kind of flowers in the garden.", good: "There were many kinds of flowers in the garden.", why: "many 后接复数 kinds。" },
        { bad: "My sister took a lot of photo.", good: "My sister took a lot of photos.", why: "a lot of 后可数名词用复数。" },
        { bad: "We didn't want leave.", good: "We didn't want to leave.", why: "want to do sth，不定式不能省 to。" },
        { bad: "It was one of the best trip I have ever had.", good: "It was one of the best trips I have ever had.", why: "one of the + 最高级 + 复数名词。" }
      ] },

    { id: "pf4", title: "健康习惯", level: "中等",
      lines: [
        { bad: "Many students don't have enough sleeps.", good: "Many students don't have enough sleep.", why: "sleep 作名词表睡眠时不可数。" },
        { bad: "They stay up late, that is bad for health.", good: "They stay up late, which is bad for health.", why: "非限制性定语从句指整句，用 which。" },
        { bad: "Some of them even don't eat breakfast.", good: "Some of them don't even eat breakfast.", why: "even 应放在所强调的动词前。" },
        { bad: "Eating a good breakfast help you focus in class.", good: "Eating a good breakfast helps you focus in class.", why: "动名词作主语，谓语用单数。" },
        { bad: "You should also take exercise regular.", good: "You should also take exercise regularly.", why: "修饰动词用副词。" },
        { bad: "Drink more water and eat more vegetables are important.", good: "Drinking more water and eating more vegetables are important.", why: "作主语要用动名词形式。" },
        { bad: "Besides, keep a good mood is necessary.", good: "Besides, keeping a good mood is necessary.", why: "动名词作主语。" },
        { bad: "If you follow these advices, you will feel better.", good: "If you follow this advice, you will feel better.", why: "advice 是不可数名词，没有复数形式。" }
      ] },

    { id: "pf5", title: "保护环境", level: "中等",
      lines: [
        { bad: "Plastic bags are harmful for the environment.", good: "Plastic bags are harmful to the environment.", why: "be harmful to 是固定搭配。" },
        { bad: "We should use fewer plastic bags and more paper one.", good: "We should use fewer plastic bags and more paper ones.", why: "替代复数 bags 要用 ones。" },
        { bad: "Many supermarkets have stopped to provide free bags.", good: "Many supermarkets have stopped providing free bags.", why: "stop doing 停止做某事；stop to do 是停下来去做。" },
        { bad: "It is everyone's duty protect our environment.", good: "It is everyone's duty to protect our environment.", why: "It is ... to do 句型，不定式不能省 to。" },
        { bad: "If we don't take action now, the problem will become more worse.", good: "If we don't take action now, the problem will become worse.", why: "worse 已是比较级，不能再加 more。" },
        { bad: "Recycling is a good way to reduce waste, and it also save energy.", good: "Recycling is a good way to reduce waste, and it also saves energy.", why: "主语 it 是第三人称单数。" },
        { bad: "Everyone can do something, no matter how small is it.", good: "Everyone can do something, no matter how small it is.", why: "从句要用陈述语序。" },
        { bad: "Let's to start from today.", good: "Let's start from today.", why: "Let's 后接动词原形。" }
      ] },

    { id: "pf6", title: "朋友", level: "基础",
      lines: [
        { bad: "I have a best friend who name is Li Ming.", good: "I have a best friend whose name is Li Ming.", why: "表示「他的」用关系代词 whose。" },
        { bad: "We have known each other since we are children.", good: "We have known each other since we were children.", why: "since 从句用一般过去时。" },
        { bad: "He is one of the most clever student in our class.", good: "He is one of the most clever students in our class.", why: "one of the + 最高级 + 复数名词。" },
        { bad: "Whenever I have trouble, he always help me out.", good: "Whenever I have trouble, he always helps me out.", why: "主语 he 是第三人称单数。" },
        { bad: "Last month I failed in a exam.", good: "Last month I failed in an exam.", why: "exam 以元音音素开头，用 an。" },
        { bad: "He encouraged me not giving up.", good: "He encouraged me not to give up.", why: "encourage sb to do，否定是 not to do。" },
        { bad: "With his help, I passed the exam final.", good: "With his help, I finally passed the exam.", why: "修饰动词用副词 finally。" },
        { bad: "A friend in need is a friend in indeed.", good: "A friend in need is a friend indeed.", why: "谚语固定说法，多了一个 in。" }
      ] }
  ],

  /* ================= 选词填空 ================= */
  bank: [
    { id: "bk1", title: "关于时间的提醒", level: "中等",
      text: "Everyone has the same 24 hours, but some people seem to get far more done. The {{1}} is not speed but focus. When you switch tasks every few minutes, your brain spends energy {{2}} where it was. A simple fix is to work in blocks: 25 minutes on one task, then a short {{3}}. During the block, close the door and put the phone away. You may feel {{4}} at first, but the habit forms quickly. At the end of the day, write down the three things you {{5}}. This small {{6}} makes progress visible.",
      bank: ["answer", "break", "habit", "achieved", "remembering", "uncomfortable", "forgetting", "surprised"],
      ans: ["answer", "remembering", "break", "uncomfortable", "achieved", "habit"] },

    { id: "bk2", title: "讲出来才算懂", level: "中等",
      text: "Students often understand a topic only after they try to {{1}} it to someone else. This is why study groups work: explaining forces you to find the holes in your own {{2}}. A good way to test yourself is to close the book and write down everything you {{3}}. Then open the book and check what you missed. The gaps you find are exactly what you need to {{4}}. Teachers call this the \u201ctesting effect\u201d, and it is one of the most {{5}} findings in education research. It costs nothing and works for almost every {{6}}.",
      bank: ["explain", "understanding", "remember", "review", "reliable", "subject", "forget", "guess"],
      ans: ["explain", "understanding", "remember", "review", "reliable", "subject"] },

    { id: "bk3", title: "小城的慢早晨", level: "中等",
      text: "I moved to a small city last year, and the first thing I noticed was the {{1}}. In the big city I used to eat breakfast standing up. Here people sit down, read the paper and talk to the {{2}} of the shop. At first I found it {{3}}, but after a month I began to enjoy it. Nothing here is in a hurry. The bus comes when it comes, and the {{4}} is always the same. I still work hard, but I no longer {{5}} about being late. Sometimes a slower {{6}} is exactly what a person needs.",
      bank: ["pace", "owner", "strange", "weather", "worry", "life", "crowded", "hurry"],
      ans: ["pace", "owner", "strange", "weather", "worry", "life"] },

    { id: "bk4", title: "拖延不是懒", level: "较难",
      text: "Procrastination is not laziness. It is a way of {{1}} bad feelings. When a task makes you anxious, your brain prefers to do something {{2}} instead. That is why you clean your desk before writing an essay. The {{3}} is to make the first step tiny. Instead of \u201cwrite the essay\u201d, try \u201copen the document and write one sentence\u201d. Once you {{4}}, the anxiety usually drops. Another {{5}} is to set a timer for ten minutes and promise yourself you can stop after that. Most people {{6}} once they start.",
      bank: ["avoiding", "pleasant", "solution", "start", "trick", "continue", "finish", "difficult"],
      ans: ["avoiding", "pleasant", "solution", "start", "trick", "continue"] },

    { id: "bk5", title: "免费App的代价", level: "中等",
      text: "Free apps are never really free. You pay with your {{1}}, which is collected, packaged and sold. A weather app may ask for your location; a flashlight app may ask for your {{2}}. Most people click \u201cagree\u201d without reading. The {{3}} is simple: give an app only what it needs. If a game asks to read your messages, say no. You can also check the {{4}} settings once a month and remove apps you no longer use. These habits take a few minutes, but they {{5}} a lot of trouble later. Privacy is not about hiding; it is about {{6}}.",
      bank: ["data", "contacts", "rule", "privacy", "prevent", "control", "money", "save"],
      ans: ["data", "contacts", "rule", "privacy", "prevent", "control"] },

    { id: "bk6", title: "在公交车上读书", level: "基础",
      text: "I do most of my reading on the bus. Twenty minutes in the morning and twenty in the evening add up to more than four hours a week. The {{1}} is always with me, so I never need to plan. I read in short {{2}}, which suits non-fiction better than novels. When a paragraph is {{3}}, I read it twice; when it is dull, I skip it. Nobody checks my {{4}}, so I read what I like. Over a year this habit took me through twelve books. The point is not to read {{5}}; the point is to read {{6}}.",
      bank: ["book", "pieces", "difficult", "progress", "fast", "often", "interesting", "slowly"],
      ans: ["book", "pieces", "difficult", "progress", "fast", "often"] }
  ],

  /* ================= 写作 ================= */
  write: [
    { id: "wr1", title: "建议信：给学弟学妹的学习建议", level: "必练", words: 120,
      cn: "你的表弟刚进入专科一年级，对专升本完全没有头绪。请给他写一封建议信，内容包含：1) 尽早确定目标院校与专业；2) 三科如何分配时间；3) 一句鼓励。",
      req: ["书信格式：称呼、正文、结尾、署名", "三点建议各写 2–3 句，别只罗列", "至少用 1 个连接词（First / Besides / Most importantly）", "结尾要有鼓励句"],
      sample: "Dear Ming,\n\nI heard that you have just started your first year at college. Let me share a few things I wish I had known earlier.\n\nFirst, decide on your target school and major as early as possible. Once you know the score you need, every study hour has a direction.\n\nBesides, plan your time by subject, not by mood. Maths and computer science need daily practice, while English grows slowly and steadily. Thirty minutes of English every morning is worth more than three hours on Sunday.\n\nMost importantly, do not wait until the last month. The exam rewards people who start early and keep going.\n\nYou are young and you have time. Start today, and you will be surprised where you stand next spring.\n\nYours,\nLi Hua",
      points: ["称呼与署名（2 分）", "三点内容齐全（6 分）", "连接词与句式变化（4 分）", "语言准确、无中式表达（3 分）"] },

    { id: "wr2", title: "议论文：大学生该不该做兼职", level: "必练", words: 150,
      cn: "有人支持大学生做兼职，认为能锻炼能力；也有人反对，认为耽误学习。请写一篇短文，说明两种观点并给出你的看法。",
      req: ["第一段引出话题", "第二段两种观点各一句并给理由", "第三段明确你的立场 + 一条理由", "用 however / in my opinion 等衔接"],
      sample: "Should college students take part-time jobs? Opinions differ.\n\nSome people believe that a part-time job teaches skills no classroom can offer. Students learn to manage time, deal with customers and understand how money is earned. Others argue that study should come first, because a heavy workload leaves little energy for books and may even affect health.\n\nIn my opinion, the answer depends on the job and the hours. A weekend job related to your major is worth trying, but late-night work that ruins your sleep is not. If a student can keep study as the priority, a part-time job is a useful teacher rather than a burden.\n\nAfter all, college is a place to learn, and work is one of the classrooms.",
      points: ["观点呈现清楚（6 分）", "正反两面都给理由（6 分）", "立场明确（3 分）", "衔接与句式（3 分）"] },

    { id: "wr3", title: "现象说明：熬夜的大学生", level: "必练", words: 150,
      cn: "现在很多大学生习惯熬夜，白天上课没有精神。请写一篇短文：描述现象、分析两个原因、提出一条建议。",
      req: ["第一段描述现象（可用数据感表达 many / most）", "第二段两个原因（手机、作业压力）", "第三段一条具体建议", "结尾一句总结"],
      sample: "Walking through any dormitory at midnight, you will still see lights on. Many college students go to bed after one o'clock, and then struggle to stay awake in morning classes.\n\nTwo reasons explain this habit. First, phones make it easy to keep watching \u201cone more video\u201d until the screen is the only light in the room. Second, students often put off their work until the deadline, so the night becomes the only quiet time to finish it.\n\nThe simplest suggestion is to set a fixed \u201cscreen-off\u201d time and keep the charger outside the bed. Small changes are easier to keep than grand plans.\n\nSleep is not wasted time; it is the price of a clear mind tomorrow.",
      points: ["现象描述具体（4 分）", "两个原因清楚（6 分）", "建议可执行（4 分）", "语言与衔接（4 分）"] },

    { id: "wr4", title: "申请信：加入志愿者协会", level: "常考", words: 120,
      cn: "学校志愿者协会正在招新。请写一封申请信：说明你想加入的原因、你能做什么、希望得到什么。",
      req: ["开头说明写信目的", "两点个人优势（经历 + 能力）", "表达期待", "正式语气"],
      sample: "Dear Sir or Madam,\n\nI am writing to apply to join the Volunteer Association of our college.\n\nI have taken part in two community service projects in my hometown, where I helped organize books in a village library and taught primary school children to read. These experiences taught me to be patient and to work with people of different ages. I am also good at taking photos and writing short reports, which may be useful for the association's publicity work.\n\nI hope to meet more students who care about the same things, and to learn how a real project is planned and carried out.\n\nThank you for your time.\n\nYours sincerely,\nLi Hua",
      points: ["书信格式规范（4 分）", "原因与优势具体（6 分）", "期待表达得体（3 分）", "语言准确（4 分）"] },

    { id: "wr5", title: "介绍信：介绍你的家乡", level: "常考", words: 120,
      cn: "你的英语老师想了解同学们的家乡。请写一篇短文介绍你的家乡：位置、一个特色、以及你最喜欢的一点。",
      req: ["说明位置与规模", "写一个特色（食物 / 风景 / 节日）", "写你最喜欢的一点并给理由", "用 there be 与定语从句各一处"],
      sample: "My hometown is a small county in the north of Sichuan, about two hours by bus from the city. It is not famous, but it has its own quiet beauty.\n\nA river runs through the town, and on summer evenings people walk along it, buying cold noodles from small stalls. The food there is simple but unforgettable: fresh vegetables, home-made sauce, and a kind of sweet cake that my grandmother still makes every spring.\n\nWhat I like most is the pace of life. Nobody hurries, and a shop owner will spend ten minutes talking to you about the weather. Whenever I go back, I feel that time has slowed down.\n\nIt is a small place, but it is the place that made me.",
      points: ["位置与规模（3 分）", "特色具体（6 分）", "最喜欢的点有理由（4 分）", "句式与词汇（5 分）"] },

    { id: "wr6", title: "感谢信：谢谢帮我补数学的人", level: "基础", words: 100,
      cn: "同班的李华这学期每周末帮你补高等数学，你的成绩明显提高。请写一封感谢信：说明感谢的原因、具体帮助、以及你打算怎么回报。",
      req: ["开头直接道谢", "写两件具体的事", "结尾表达回报意愿", "语气真诚不空泛"],
      sample: "Dear Li Hua,\n\nI am writing to say thank you for helping me with advanced maths every weekend this term.\n\nIn September I could not even follow the limits chapter. You lent me your notes, and you explained the same exercise three times without losing patience. Because of your help, I passed the mid-term exam with a score I had never expected.\n\nWhat you gave me is not only a better grade but also the confidence to keep going. Next term, if you need help with English writing, I will be glad to return the favour.\n\nThank you again.\n\nYours,\nWang Ming",
      points: ["道谢明确（3 分）", "两件具体事（6 分）", "回报意愿（3 分）", "语言准确（3 分）"] }
  ]
};
