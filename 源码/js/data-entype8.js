/* 升本工坊 v3.13.0 · 英语题型扩容（七）：短文改错 pf7–pf13
   每行一处错：bad 是原句，good 是改后，why 说明考点。 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.proof) return;
  T.proof = T.proof.concat([

    { id: "pf7", title: "第一次坐高铁", level: "基础",
      lines: [
        { bad: "Last month I take the high-speed train to Chongqing.", good: "Last month I took the high-speed train to Chongqing.", why: "Last month 是过去时间，用过去式。" },
        { bad: "The station was so big that I lost mine way.", good: "The station was so big that I lost my way.", why: "lose one's way 用形容词性物主代词 my。" },
        { bad: "A worker kindly showed me where the gate was, and I thanked he.", good: "A worker kindly showed me where the gate was, and I thanked him.", why: "thank 后接宾格 him。" },
        { bad: "The train moved very fast and it is very quiet inside.", good: "The train moved very fast and it was very quiet inside.", why: "全文是过去时，is 要改成 was。" },
        { bad: "I spent two hours to read a book on the train.", good: "I spent two hours reading a book on the train.", why: "spend time doing sth 是固定搭配。" },
        { bad: "It was one of the most comfortable trip I have ever had.", good: "It was one of the most comfortable trips I have ever had.", why: "one of the + 最高级 + 复数名词。" },
        { bad: "When I arrived in Chongqing, my friend was waiting me at the station.", good: "When I arrived in Chongqing, my friend was waiting for me at the station.", why: "wait 是不及物动词，等某人用 wait for sb。" },
        { bad: "This trip was so unforgettable that I want to share it to my classmates.", good: "This trip was so unforgettable that I want to share it with my classmates.", why: "share sth with sb，不用 to。" }
      ] },

    { id: "pf8", title: "我的兼职经历", level: "中等",
      lines: [
        { bad: "Last summer I work in a small bookshop near my home.", good: "Last summer I worked in a small bookshop near my home.", why: "过去时间用过去式。" },
        { bad: "My job was to put the new books on the shelf and help customers finding them.", good: "My job was to put the new books on the shelf and help customers find them.", why: "help sb (to) do sth，不用 doing。" },
        { bad: "At first I was very nervously.", good: "At first I was very nervous.", why: "be 动词后用形容词。" },
        { bad: "A old lady asked me for a book about cooking.", good: "An old lady asked me for a book about cooking.", why: "old 以元音音素开头，用 an。" },
        { bad: "I could not find it, so I asked my manager for helps.", good: "I could not find it, so I asked my manager for help.", why: "help 作名词不可数，不能加 s。" },
        { bad: "By the end of the summer, I had learned how to talk with stranger.", good: "By the end of the summer, I had learned how to talk with strangers.", why: "泛指陌生人用复数。" },
        { bad: "The manager said me that I was the best worker of the month.", good: "The manager told me that I was the best worker of the month.", why: "say 不接双宾语，告诉某人用 tell sb。" },
        { bad: "Working there made me to understand the value of money.", good: "Working there made me understand the value of money.", why: "make sb do sth，不定式不带 to。" }
      ] },

    { id: "pf9", title: "一场篮球赛", level: "基础",
      lines: [
        { bad: "Our class played a basketball match with Class Three last Friday.", good: "Our class played a basketball match against Class Three last Friday.", why: "与对手比赛用 against，with 表示「和……一起」。" },
        { bad: "Both teams played hardly in the first half.", good: "Both teams played hard in the first half.", why: "修饰动词用副词 hard；hardly 意为「几乎不」。" },
        { bad: "In the second half, one of our player hurt his ankle.", good: "In the second half, one of our players hurt his ankle.", why: "one of the + 复数名词。" },
        { bad: "We had only four players left, but nobody want to give up.", good: "We had only four players left, but nobody wanted to give up.", why: "全文是过去时，谓语要用过去式。" },
        { bad: "In the last minute I got the ball and score.", good: "In the last minute I got the ball and scored.", why: "并列谓语时态要一致，都用过去式。" },
        { bad: "We lost the game, and we felt proud of us.", good: "We lost the game, but we felt proud of ourselves.", why: "转折用 but；主语是 we，反身代词用 ourselves。" },
        { bad: "Our coach told us that teamwork is more important than win.", good: "Our coach told us that teamwork is more important than winning.", why: "than 是介词，后接动名词。" },
        { bad: "We are looking forward to play the next match.", good: "We are looking forward to playing the next match.", why: "look forward to 中 to 是介词，后接动名词。" }
      ] },

    { id: "pf10", title: "给朋友的一封邮件", level: "中等",
      lines: [
        { bad: "Dear Tom, I am very glad to hear you again.", good: "Dear Tom, I am very glad to hear from you again.", why: "hear from sb 是「收到某人的来信」。" },
        { bad: "You asked me about my study, so I want to tell you something about it.", good: "You asked me about my studies, so I want to tell you something about them.", why: "学业用复数 studies；后文指代用 them。" },
        { bad: "This term I have four subject: maths, English, computer and politics.", good: "This term I have four subjects: maths, English, computer and politics.", why: "four 后接复数名词。" },
        { bad: "Maths is the most difficult for me, because I always made mistakes in calculation.", good: "Maths is the most difficult for me, because I always make mistakes in calculation.", why: "描述现在的习惯用一般现在时。" },
        { bad: "I practise it every day and I have made a great progress.", good: "I practise it every day and I have made great progress.", why: "progress 是不可数名词，不加 a。" },
        { bad: "I hope you can give me some advices.", good: "I hope you can give me some advice.", why: "advice 不可数，没有复数。" },
        { bad: "I am looking forward to hear from you soon.", good: "I am looking forward to hearing from you soon.", why: "look forward to doing sth。" },
        { bad: "Please write to me as soon as possibly.", good: "Please write to me as soon as possible.", why: "固定短语是 as soon as possible。" }
      ] },

    { id: "pf11", title: "校园志愿者", level: "中等",
      lines: [
        { bad: "Every Saturday, students in our school take part in volunteer works.", good: "Every Saturday, students in our school take part in volunteer work.", why: "volunteer work 是不可数名词。" },
        { bad: "Some of us help clean the park, and others teach children to reading.", good: "Some of us help clean the park, and others teach children to read.", why: "teach sb to do sth，用动词原形。" },
        { bad: "I have joined this activity for two years.", good: "I have taken part in this activity for two years.", why: "join 是短暂动词，延续用 take part in / be in。" },
        { bad: "At the beginning, I felt a little embarrassing.", good: "At the beginning, I felt a little embarrassed.", why: "人感到尴尬用 -ed 形容词。" },
        { bad: "But the children were so friendly that I soon relax.", good: "But the children were so friendly that I soon relaxed.", why: "主句是过去时，从句也要用过去式。" },
        { bad: "Now I believe that helping other people are also helping yourself.", good: "Now I believe that helping other people is also helping yourself.", why: "动名词短语作主语视为单数，用 is。" },
        { bad: "One of the child asked me to teach him English songs.", good: "One of the children asked me to teach him English songs.", why: "one of the + 复数名词。" },
        { bad: "I have learned that helping others is one of the most happy thing in life.", good: "I have learned that helping others is one of the happiest things in life.", why: "one of the + 最高级 + 复数名词。" }
      ] },

    { id: "pf12", title: "我的宿舍生活", level: "基础",
      lines: [
        { bad: "I live in a dormitory with three roommate.", good: "I live in a dormitory with three roommates.", why: "three 后面接可数名词复数。" },
        { bad: "At the first, we had many problems about cleaning.", good: "At first, we had many problems about cleaning.", why: "at first 固定短语，不加 the。" },
        { bad: "Nobody wanted to wash the dishes, and the room became very mess.", good: "Nobody wanted to wash the dishes, and the room became very messy.", why: "become 后接形容词 messy。" },
        { bad: "One evening we have a meeting and made a rule together.", good: "One evening we had a meeting and made a rule together.", why: "并列谓语时态一致，用过去式。" },
        { bad: "Now each of us takes turns to clean the room.", good: "Now each of us takes turns cleaning the room.", why: "take turns doing sth 更自然；take turns to do 亦可，但此处统一为 doing。" },
        { bad: "The room is not only cleaner but also we get along more better.", good: "The room is not only cleaner but we also get along much better.", why: "比较级不能叠用 more better；用 much better。" },
        { bad: "Last week we have a small party for my roommate's birthday.", good: "Last week we had a small party for my roommate's birthday.", why: "Last week 是过去时间，用过去式。" },
        { bad: "He said it was the best birthday he has ever had.", good: "He said it was the best birthday he had ever had.", why: "间接引语中时态要呼应，用过去完成时。" }
      ] },

    { id: "pf13", title: "图书馆的一天", level: "中等",
      lines: [
        { bad: "Yesterday I went to the library to borrowed some books.", good: "Yesterday I went to the library to borrow some books.", why: "不定式 to 后接动词原形。" },
        { bad: "The reading room was full of student preparing for exams.", good: "The reading room was full of students preparing for exams.", why: "full of 后接复数名词。" },
        { bad: "I found a seat near the window and sit down quietly.", good: "I found a seat near the window and sat down quietly.", why: "两个动作都发生在过去，sit 要改 sat。" },
        { bad: "After two hours, I felt tired but I has finished one chapter.", good: "After two hours, I felt tired but I had finished one chapter.", why: "过去完成时表示「过去的过去」，用 had。" },
        { bad: "When I left, the librarian said me to come again.", good: "When I left, the librarian told me to come again.", why: "say 不接双宾语，用 tell sb to do。" },
        { bad: "I think reading in a library is much more effective than at home.", good: "I think reading in a library is much more effective than reading at home.", why: "比较对象要一致：reading 对 reading。" },
        { bad: "There are many books in the library that I don't know what to choose.", good: "There are so many books in the library that I don't know what to choose.", why: "so… that… 结构表示「如此……以至于」。" },
        { bad: "In my opinion, quiet is the most important thing in a reading room.", good: "In my opinion, quietness is the most important thing in a reading room.", why: "主语要用名词 quietness。" }
      ] }

  ]);
})();