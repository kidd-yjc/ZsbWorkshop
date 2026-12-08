/* 升本工坊 v3.13.0 · 英语题型扩容（二）：完形填空 cz13–cz20 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.cloze) return;
  T.cloze = T.cloze.concat([

    { id: "cz13", title: "在网上学一门课", level: "基础",
      text: "Two years ago Liu signed up for an online course on programming. The videos were free, the teacher was clear, and the first three lessons felt {{1}}. Then life got busy and she stopped watching. When she came back a month later, she found she had {{2}} most of what she had learned. This is the common fate of online courses: the {{3}} rate is high, and the completion rate is low. The reason is not laziness. In a classroom, a timetable {{4}} you to show up; online, nobody notices if you {{5}}. The students who finish usually do three things. They set a fixed hour, they take notes {{6}}, and they find one person to report to. The third is the most {{7}} of all. Simply telling a friend \"I will finish lesson five by Friday\" makes you far more likely to {{8}} it. Liu tried this and finished the course in ten weeks. Her {{9}} was not that she suddenly became disciplined, but that she made the promise {{10}}.",
      blanks: [
        { n: 1, opts: ["boring", "easy", "long", "wrong"], ans: 1, why: "前三课感觉轻松。" },
        { n: 2, opts: ["learned", "forgotten", "copied", "taught"], ans: 1, why: "隔一个月回来，忘掉大半。" },
        { n: 3, opts: ["success", "sign-up", "price", "pass"], ans: 1, why: "sign-up rate 报名率高，完成率低。" },
        { n: 4, opts: ["forces", "allows", "asks", "helps"], ans: 0, why: "课表迫使你去上课。" },
        { n: 5, opts: ["come", "leave", "pay", "try"], ans: 1, why: "线上没人注意你退出。" },
        { n: 6, opts: ["by hand", "in class", "at once", "for fun"], ans: 0, why: "手写笔记记得牢，与后文呼应。" },
        { n: 7, opts: ["difficult", "expensive", "popular", "powerful"], ans: 3, why: "第三条最有威力。" },
        { n: 8, opts: ["do", "say", "lose", "need"], ans: 0, why: "更可能做到。" },
        { n: 9, opts: ["story", "excuse", "reason", "result"], ans: 2, why: "原因不是突然自律。" },
        { n: 10, opts: ["public", "secret", "easy", "short"], ans: 0, why: "把承诺公开。" }
      ] },

    { id: "cz14", title: "博物馆里的长椅", level: "中等",
      text: "Most visitors to a museum walk for two hours and remember almost nothing. That is not because the art is {{1}}. It is because looking at thirty paintings in one afternoon is like reading thirty poems in one sitting: the eyes move, the mind {{2}}. Some museums now place long benches in the middle of a room, with a small sign: \"Sit down. Look at one thing for ten minutes.\" Visitors who try it {{3}} a different experience. Details appear that they would have {{4}}: the way the light falls, the small mistakes in the background, the expression that changes when you look {{5}}. A curator explained that the bench is not a piece of furniture but a {{6}}. It gives people permission to slow down, which modern life rarely {{7}}. You do not need a museum to test the idea. Choose one painting, one page, or one problem and {{8}} with it for ten minutes without moving. What feels at first like {{9}} usually becomes the most useful part of the day. Attention, unlike time, can be {{10}}.",
      blanks: [
        { n: 1, opts: ["cheap", "bad", "new", "big"], ans: 1, why: "记不住不是因为画不好。" },
        { n: 2, opts: ["rests", "wanders", "expands", "closes"], ans: 1, why: "心不在焉、游走。" },
        { n: 3, opts: ["report", "avoid", "forget", "repeat"], ans: 0, why: "试过的人报告不同的体验。" },
        { n: 4, opts: ["missed", "seen", "found", "bought"], ans: 0, why: "本来会错过的细节。" },
        { n: 5, opts: ["away", "twice", "again", "back"], ans: 1, why: "看第二遍时表情变了。" },
        { n: 6, opts: ["tool", "joke", "rule", "gift"], ans: 0, why: "长椅是一种工具。" },
        { n: 7, opts: ["allows", "needs", "asks", "buys"], ans: 0, why: "现代生活很少允许你慢下来。" },
        { n: 8, opts: ["argue", "stay", "play", "fight"], ans: 1, why: "和它待十分钟。" },
        { n: 9, opts: ["waste", "work", "fun", "luck"], ans: 0, why: "起初像浪费时间。" },
        { n: 10, opts: ["lost", "saved", "trained", "copied"], ans: 2, why: "注意力可以训练。" }
      ] },

    { id: "cz15", title: "一杯茶的距离", level: "基础",
      text: "In Chengdu, tea is not only a drink. It is a way of {{1}} time. A teahouse owner explained that his oldest customer comes every morning at eight, sits in the same bamboo chair, and stays {{2}} noon. He reads the newspaper, argues about football with strangers, and sometimes does nothing at all. \"People in a hurry think he is {{3}} time,\" the owner said. \"But he is the least wasteful person I know.\" There is a {{4}} in the local dialect for this: sitting and drinking tea is described as \"consuming tea\", not \"wasting time\". The difference is {{5}} but important. One word suggests that the hours are {{6}} something; the other suggests that they are thrown away. In a city where everyone seems to be {{7}} somewhere, the teahouse offers a rare thing: a place where arriving late is {{8}}. Tourists often take a photo and leave. If you stay for an hour, you may {{9}} why locals keep coming back. The tea costs twelve yuan; the {{10}} is worth far more.",
      blanks: [
        { n: 1, opts: ["saving", "spending", "killing", "buying"], ans: 1, why: "spend time 是「度过时间」的一种方式。" },
        { n: 2, opts: ["until", "after", "before", "since"], ans: 0, why: "一直待到中午。" },
        { n: 3, opts: ["wasting", "saving", "taking", "making"], ans: 0, why: "匆忙的人以为他在浪费时间。" },
        { n: 4, opts: ["word", "song", "story", "rule"], ans: 0, why: "方言里有个词。" },
        { n: 5, opts: ["small", "huge", "strange", "clear"], ans: 0, why: "差别小但重要。" },
        { n: 6, opts: ["losing", "worth", "costing", "missing"], ans: 1, why: "这些时间是「值得」的。" },
        { n: 7, opts: ["running", "resting", "reading", "waiting"], ans: 0, why: "人人都像在赶路。" },
        { n: 8, opts: ["rude", "normal", "rare", "wrong"], ans: 1, why: "在茶馆里迟到很正常。" },
        { n: 9, opts: ["forget", "understand", "doubt", "avoid"], ans: 1, why: "待一小时就能明白。" },
        { n: 10, opts: ["tea", "price", "chair", "hour"], ans: 3, why: "那一小时更值钱。" }
      ] },

    { id: "cz16", title: "城市里的行道树", level: "中等",
      text: "When a city builds a new road, trees are usually the last thing to be {{1}} and the first to be cut down. Yet a row of street trees does far more than look {{2}}. Measurements in several Chinese cities show that a mature tree can lower the air temperature around it by two or three degrees, {{3}} dust and noise, and give shade to a whole bus stop. The problem is {{4}}: a tree needs ten years to become useful, and a road can be rebuilt in ten months. Officials who want quick results therefore {{5}} to plant small trees in narrow pits. Some cities have started a {{6}} approach. Before a road is designed, the trees are marked on the plan, and the pits are made {{7}} enough for roots to spread. It costs more at the beginning and saves money later, because {{8}} trees live longer and need less care. Residents notice the difference {{9}}. As one old man put it, \"In summer I choose which side of the street to walk on by {{10}} the shade is.\"",
      blanks: [
        { n: 1, opts: ["planted", "painted", "sold", "found"], ans: 0, why: "种树是最后才考虑的。" },
        { n: 2, opts: ["nice", "old", "big", "cheap"], ans: 0, why: "不只是好看。" },
        { n: 3, opts: ["create", "reduce", "collect", "move"], ans: 1, why: "减少灰尘与噪音。" },
        { n: 4, opts: ["time", "money", "weather", "space"], ans: 0, why: "问题在时间尺度不匹配。" },
        { n: 5, opts: ["refuse", "prefer", "fail", "forget"], ans: 1, why: "官员倾向种小树求快。" },
        { n: 6, opts: ["slower", "cheaper", "stranger", "louder"], ans: 0, why: "一种更慢的做法。" },
        { n: 7, opts: ["small", "wide", "deep", "clean"], ans: 1, why: "树坑要够宽让根伸展。" },
        { n: 8, opts: ["young", "healthy", "cheap", "short"], ans: 1, why: "健康的树活得更久。" },
        { n: 9, opts: ["never", "slowly", "immediately", "hardly"], ans: 2, why: "居民马上能感到差别。" },
        { n: 10, opts: ["when", "where", "why", "how"], ans: 1, why: "按「哪里有树荫」选路。" }
      ] },

    { id: "cz17", title: "上台前的三分钟", level: "中等",
      text: "Everyone feels nervous before speaking in public. The mistake most students make is trying to {{1}} the nervousness. They tell themselves \"don't be afraid\", which usually makes the hands {{2}} more. A speech teacher offers a different {{3}}. She asks students to name the feeling out loud: \"I am nervous.\" Saying it {{4}} the feeling from something dangerous to something ordinary. Then she asks them to breathe out slowly three times, because a long {{5}} is a signal to the body that no one is chasing you. The third step is the most useful: {{6}} the first sentence. Not the whole speech, just the first sentence, until it can be said without thinking. Most speakers calm down about forty seconds {{7}} they start. After that the audience is simply people {{8}}. One student said the trick changed nothing about her fear but changed everything about her {{9}}. She still shakes before she speaks. She just no longer {{10}} it.",
      blanks: [
        { n: 1, opts: ["enjoy", "remove", "show", "hide"], ans: 1, why: "想「消除」紧张是常见错误。" },
        { n: 2, opts: ["shake", "rest", "warm", "cool"], ans: 0, why: "手抖得更厉害。" },
        { n: 3, opts: ["job", "answer", "price", "story"], ans: 1, why: "老师给了另一种答案。" },
        { n: 4, opts: ["turns", "keeps", "takes", "puts"], ans: 0, why: "把感受从可怕变成平常。" },
        { n: 5, opts: ["breath", "walk", "speech", "look"], ans: 0, why: "长呼气给身体信号。" },
        { n: 6, opts: ["write", "practise", "forget", "translate"], ans: 1, why: "把第一句练到脱口而出。" },
        { n: 7, opts: ["after", "before", "until", "since"], ans: 0, why: "开口后约四十秒就平静下来。" },
        { n: 8, opts: ["listening", "leaving", "sleeping", "talking"], ans: 0, why: "观众只是听你说话的人。" },
        { n: 9, opts: ["voice", "fear", "grade", "topic"], ans: 1, why: "恐惧没变，对它的态度变了（前半句已经说恐惧）。" },
        { n: 10, opts: ["needs", "fears", "minds", "counts"], ans: 2, why: "她不再在意它。" }
      ] },

    { id: "cz18", title: "二手书摊", level: "基础",
      text: "At the west gate of the university there is a second-hand book stall that opens only on Sundays. The owner, a retired teacher, sells nothing {{1}} than five yuan. Students bring books they no longer need and take others {{2}}. Sometimes they pay a little money; sometimes they simply {{3}} two books for one. The old man keeps a notebook of who took what, but he rarely {{4}} at it. \"Books should move,\" he says. \"A book on my shelf is a dead book.\" His stall has become something {{5}} a shop: a place where students meet, argue about a novel, and leave phone numbers on the inside cover for the next {{6}}. One engineering student found a maths book with thirty pages of notes in the {{7}} handwriting. He wrote a short letter to the unknown owner, put it in the same book, and returned the book to the stall. Two months later a reply {{8}}. The stall had done what a library cannot: it kept a {{9}} going between two people who never met. {{10}} you have books you have finished, bring them here.",
      blanks: [
        { n: 1, opts: ["more", "less", "better", "worse"], ans: 0, why: "nothing more than 5 yuan 不超过五元。" },
        { n: 2, opts: ["away", "home", "back", "out"], ans: 2, why: "take back 换回去。" },
        { n: 3, opts: ["trade", "buy", "sell", "count"], ans: 0, why: "以两本换一本。" },
        { n: 4, opts: ["looks", "works", "stays", "waits"], ans: 0, why: "很少去看那个本子。" },
        { n: 5, opts: ["like", "of", "for", "with"], ans: 0, why: "something like 像……一样的东西。" },
        { n: 6, opts: ["reader", "teacher", "shop", "year"], ans: 0, why: "留给下一个读者。" },
        { n: 7, opts: ["other", "same", "new", "old"], ans: 0, why: "另一个人写的字迹。" },
        { n: 8, opts: ["stopped", "arrived", "failed", "changed"], ans: 1, why: "回信到了。" },
        { n: 9, opts: ["record", "secret", "conversation", "lesson"], ans: 2, why: "两人之间的对话延续下去。" },
        { n: 10, opts: ["If", "Unless", "Although", "Because"], ans: 0, why: "条件句：如果有读完的书。" }
      ] },

    { id: "cz19", title: "机器来了以后", level: "较难",
      text: "Every few months a new study announces that machines will {{1}} a large share of jobs. The headlines usually stop there, leaving readers with a simple picture: people out, robots {{2}}. The reality is more complicated. Most jobs are not single tasks but {{3}} of tasks, and machines rarely replace the whole bundle. A hospital, for example, may use software to read X-rays while still needing people to explain the result to a frightened patient. What disappears is often the {{4}} part of the work, and what remains requires judgement, language and {{5}}. This has two consequences. First, the workers most at {{6}} are not the least skilled but those whose work is entirely routine. Second, the ability to {{7}} new tools becomes as important as any single skill. Schools that only teach facts are preparing students for a world that may not need {{8}}. The useful question is not \"will a machine take my job\" {{9}} \"which part of my job will it take, and what will I do with the time that {{10}}\".",
      blanks: [
        { n: 1, opts: ["create", "replace", "protect", "change"], ans: 1, why: "机器取代大量岗位。" },
        { n: 2, opts: ["out", "in", "up", "off"], ans: 1, why: "人出去，机器人进来，对举结构。" },
        { n: 3, opts: ["lists", "bundles", "copies", "rules"], ans: 1, why: "工作是任务的组合（bundle）。" },
        { n: 4, opts: ["easy", "hard", "best", "last"], ans: 0, why: "消失的常是最机械的部分。" },
        { n: 5, opts: ["speed", "trust", "money", "luck"], ans: 1, why: "判断、语言与信任。" },
        { n: 6, opts: ["work", "home", "risk", "last"], ans: 2, why: "at risk 处于风险中。" },
        { n: 7, opts: ["avoid", "learn", "buy", "repair"], ans: 1, why: "学会用新工具。" },
        { n: 8, opts: ["them", "it", "us", "you"], ans: 0, why: "指代 facts 的复数。" },
        { n: 9, opts: ["and", "but", "or", "so"], ans: 1, why: "not... but... 结构。" },
        { n: 10, opts: ["ends", "costs", "comes", "remains"], ans: 3, why: "剩下的时间怎么用。" }
      ] },

    { id: "cz20", title: "读得慢也没关系", level: "基础",
      text: "There is a strange idea that fast readers are better readers. Book lists are measured in {{1}}, and finishing a book becomes an achievement in itself. But ask anyone who reads a lot and they will tell you the opposite: the books that {{2}} are the ones they read slowly. Slowness is not a {{3}} of ability; it is often a sign of attention. When a sentence stops you, it usually means something in it is {{4}} to you, and that is exactly the place worth {{5}}. A teacher suggests a simple exercise. Read one page and then close the book. Try to say in one sentence what the page {{6}}. If you cannot, read it again. The exercise feels {{7}} at first, because most of us are used to {{8}} pages without asking what they contain. After a month, students report that they remember more and {{9}} less. Speed will come by itself. Understanding will not, {{10}} you slow down for it.",
      blanks: [
        { n: 1, opts: ["pages", "numbers", "hours", "names"], ans: 1, why: "读书清单按数量衡量。" },
        { n: 2, opts: ["stay", "go", "sell", "end"], ans: 0, why: "留下来的是慢慢读的那些。" },
        { n: 3, opts: ["sign", "gift", "result", "way"], ans: 0, why: "慢不是能力差的标志。" },
        { n: 4, opts: ["clear", "new", "far", "easy"], ans: 1, why: "对你是「新的」东西。" },
        { n: 5, opts: ["leaving", "buying", "staying", "writing"], ans: 2, why: "值得停留的地方。" },
        { n: 6, opts: ["said", "needed", "cost", "opened"], ans: 0, why: "用一句话说出这页讲了什么。" },
        { n: 7, opts: ["easy", "silly", "fast", "safe"], ans: 1, why: "起初觉得傻。" },
        { n: 8, opts: ["writing", "turning", "copying", "counting"], ans: 1, why: "习惯翻页。" },
        { n: 9, opts: ["forget", "read", "spend", "worry"], ans: 0, why: "记得更多、忘得更少。" },
        { n: 10, opts: ["if", "unless", "because", "though"], ans: 1, why: "除非你慢下来，否则理解不会自己来。" }
      ] }

  ]);
})();