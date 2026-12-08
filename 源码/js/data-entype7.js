/* 升本工坊 v3.13.0 · 英语题型扩容（六）：补全对话 dg14–dg20 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.dialog) return;
  T.dialog = T.dialog.concat([

    { id: "dg14", title: "打电话请假", level: "基础",
      lines: [
        { who: "A", text: "Hello, this is the department office. {{1}}" },
        { who: "B", text: "Good morning. This is Wang Lin from Class Two. I cannot come to class today." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "I have a bad cold and a headache." },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "Yes, I saw a doctor last night. Here is the note." },
        { who: "A", text: "{{4}} Take care and rest." },
        { who: "B", text: "Thank you." }
      ],
      blanks: [
        { n: 1, opts: ["Who is speaking, please?", "How much is it?", "Where is the library?", "Do you like tea?"], ans: 0, why: "接电话问对方身份。" },
        { n: 2, opts: ["What is the matter?", "You are welcome.", "See you tomorrow.", "That is expensive."], ans: 0, why: "问原因。" },
        { n: 3, opts: ["Have you seen a doctor?", "Do you have homework?", "Why not come earlier?", "Is it raining?"], ans: 0, why: "下文提到看病与证明。" },
        { n: 4, opts: ["You must come at once.", "I will tell your teacher about it.", "You are punished.", "We don't accept notes."], ans: 1, why: "受理请假并转告老师。" }
      ] },

    { id: "dg15", title: "在快递点取件", level: "基础",
      lines: [
        { who: "A", text: "Next, please. {{1}}" },
        { who: "B", text: "I'm here to pick up a parcel. The message says it arrived yesterday." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "My phone number ends with 3721." },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "That's it. Do I need to sign?" },
        { who: "A", text: "{{4}}" },
        { who: "B", text: "Here you are." }
      ],
      blanks: [
        { n: 1, opts: ["What can I do for you?", "Where are you from?", "How old are you?", "Are you a student?"], ans: 0, why: "柜台招呼。" },
        { n: 2, opts: ["What is your phone number?", "Do you have a car?", "Why so late?", "Is it raining?"], ans: 0, why: "取件核对手机号。" },
        { n: 3, opts: ["We don't have it.", "Yes, here it is. A small box.", "Come back tomorrow.", "It is broken."], ans: 1, why: "找到包裹。" },
        { n: 4, opts: ["No, never.", "Yes, please sign here.", "You must pay again.", "We don't need anything."], ans: 1, why: "需要签收。" }
      ] },

    { id: "dg16", title: "请同学帮忙带饭", level: "基础",
      lines: [
        { who: "A", text: "You're going to the canteen, right? {{1}}" },
        { who: "B", text: "Sure. What do you want?" },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "The noodles are usually sold out by six. Anything else?" },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "No problem. {{4}}" },
        { who: "A", text: "Here you are. Keep the change." }
      ],
      blanks: [
        { n: 1, opts: ["Could you get me something?", "Do you like noodles?", "Where is the library?", "Are you hungry?"], ans: 0, why: "请人带饭。" },
        { n: 2, opts: ["Nothing, thanks.", "A bowl of beef noodles, please.", "I already ate.", "I don't like food."], ans: 1, why: "下文提到面条。" },
        { n: 3, opts: ["Then forget it.", "And a bottle of water if they have cold ones.", "I will go myself.", "You are too slow."], ans: 1, why: "再加一样东西。" },
        { n: 4, opts: ["It costs a hundred yuan.", "That will be twelve yuan in total.", "I paid for you.", "You owe me nothing."], ans: 1, why: "告知总价，下句给钱。" }
      ] },

    { id: "dg17", title: "询问兼职", level: "中等",
      lines: [
        { who: "A", text: "I saw your notice about a part-time assistant. {{1}}" },
        { who: "B", text: "Yes, we still need one person. Are you a student here?" },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Good. {{3}}" },
        { who: "A", text: "Weekday evenings after six, and weekends in the daytime." },
        { who: "B", text: "{{4}}" },
        { who: "A", text: "That's fine. I live ten minutes away." },
        { who: "B", text: "Then come on Thursday at six for a trial shift." }
      ],
      blanks: [
        { n: 1, opts: ["Is the position still open?", "How old are you?", "Where is the shop?", "Do you sell books?"], ans: 0, why: "询问职位是否还在招。" },
        { n: 2, opts: ["No, I work full time.", "Yes, second year, computer science.", "I don't know.", "I am a teacher."], ans: 1, why: "回答学生身份与专业。" },
        { n: 3, opts: ["When are you available?", "Why do you need money?", "Can you cook?", "Do you have a car?"], ans: 0, why: "下文说时间安排。" },
        { n: 4, opts: ["We need someone who can stay late sometimes.", "You must work every night.", "We pay nothing.", "The shop closes at five."], ans: 0, why: "提出要求，对方答住得近。" }
      ] },

    { id: "dg18", title: "在旅行社咨询", level: "中等",
      lines: [
        { who: "A", text: "Good morning. {{1}}" },
        { who: "B", text: "I'm thinking about a short trip during the winter holiday. Three or four days." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Somewhere not too cold, and not too expensive." },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "How much would that cost for two people?" },
        { who: "A", text: "{{4}} It includes the hotel and the train tickets." },
        { who: "B", text: "That sounds reasonable. Let me think about it." }
      ],
      blanks: [
        { n: 1, opts: ["Can I help you?", "Where do you work?", "How are you?", "Do you speak English?"], ans: 0, why: "旅行社招呼。" },
        { n: 2, opts: ["Do you have a passport?", "What kind of place do you have in mind?", "Why do you travel?", "How old are you?"], ans: 1, why: "询问偏好。" },
        { n: 3, opts: ["Nowhere is good in winter.", "How about a small town in the south? It is warm and quiet.", "You should stay at home.", "Everything is sold out."], ans: 1, why: "给出符合要求的推荐。" },
        { n: 4, opts: ["About two thousand yuan in total.", "It is free.", "I cannot say.", "You must decide today."], ans: 0, why: "报价，下文说含住宿与车票。" }
      ] },

    { id: "dg19", title: "宿舍停电", level: "基础",
      lines: [
        { who: "A", text: "Our room has had no electricity since eight. {{1}}" },
        { who: "B", text: "Which building and which room?" },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "{{3}}" },
        { who: "A", text: "We didn't use anything unusual. Just phones and a laptop." },
        { who: "B", text: "Then it is probably the switch downstairs. {{4}}" },
        { who: "A", text: "Great, thank you." }
      ],
      blanks: [
        { n: 1, opts: ["Could you send someone to check it?", "Do you have a charger?", "Where is the canteen?", "Can I borrow a book?"], ans: 0, why: "报修请求。" },
        { n: 2, opts: ["Building 3, room 208.", "I don't remember.", "It is very cold.", "Yes, of course."], ans: 0, why: "回答楼栋与房号。" },
        { n: 3, opts: ["Then you must move out.", "Did anyone use a heavy appliance?", "The whole city is dark.", "We don't repair rooms."], ans: 1, why: "排查跳闸原因。" },
        { n: 4, opts: ["You should pay a fine.", "I will send a worker in ten minutes.", "Call again next week.", "It is your own fault."], ans: 1, why: "安排维修。" }
      ] },

    { id: "dg20", title: "请教学长怎么备考", level: "中等",
      lines: [
        { who: "A", text: "You passed the exam last year, right? {{1}}" },
        { who: "B", text: "I did. Ask me anything." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Start with the subjects you are weakest in, and give them the morning hours." },
        { who: "A", text: "I am worst at maths. {{3}}" },
        { who: "B", text: "{{4}} One hour a day for three months beats ten hours in the last week." },
        { who: "A", text: "That makes sense. Thank you." }
      ],
      blanks: [
        { n: 1, opts: ["Could I ask you a few questions?", "Are you a teacher?", "Do you like maths?", "Where do you live?"], ans: 0, why: "请求请教。" },
        { n: 2, opts: ["I don't want to study.", "How should I plan the three months before the exam?", "What is your name?", "Is the exam difficult for you?"], ans: 1, why: "问备考规划。" },
        { n: 3, opts: ["So I will skip it.", "How much time should I give it each day?", "It is too late.", "I hate numbers."], ans: 1, why: "问每天投入多少时间。" },
        { n: 4, opts: ["Give up maths.", "An hour a day, and never skip two days in a row.", "Only study before the exam.", "Copy your classmates' notes."], ans: 1, why: "给具体可执行的建议。" }
      ] }

  ]);
})();