/* 升本工坊 v3.13.0 · 英语题型扩容（五）：补全对话 dg6–dg13 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.dialog) return;
  T.dialog = T.dialog.concat([

    { id: "dg6", title: "在宿舍报修", level: "基础",
      lines: [
        { who: "A", text: "Dormitory office. {{1}}" },
        { who: "B", text: "Hi, the tap in room 402 has been leaking since yesterday." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Nobody is in during the afternoon. We all have classes." },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "Evening would be great, after seven." },
        { who: "A", text: "{{4}} Please leave the door unlocked if you can." },
        { who: "B", text: "Sure. Thank you." }
      ],
      blanks: [
        { n: 1, opts: ["Can I help you?", "Where do you live?", "Are you a student?", "How old are you?"], ans: 0, why: "接电话先问需要什么帮助。" },
        { n: 2, opts: ["We don't repair taps.", "When would be a good time for us to come?", "You should fix it yourself.", "That is not our problem."], ans: 1, why: "维修要约定上门时间。" },
        { n: 3, opts: ["Then it will never be fixed.", "You must stay in all day.", "We can come in the evening instead.", "Call us next term."], ans: 2, why: "对方下午没人在，改到晚上。" },
        { n: 4, opts: ["Sorry, we are closed.", "That works. We will be there around seven thirty.", "You are late again.", "Please pay first."], ans: 1, why: "确认时间并给出具体安排。" }
      ] },

    { id: "dg7", title: "问路去火车站", level: "基础",
      lines: [
        { who: "A", text: "Excuse me, {{1}}" },
        { who: "B", text: "Sure. Go straight along this street and turn left at the second crossing." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "About fifteen minutes on foot, or five minutes by bus." },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "Number 12 stops right in front of the station." },
        { who: "A", text: "Thank you so much." },
        { who: "B", text: "{{4}}" }
      ],
      blanks: [
        { n: 1, opts: ["how can I get to the railway station?", "where are you from?", "what time is it?", "do you like this city?"], ans: 0, why: "问路开场。" },
        { n: 2, opts: ["How much is the ticket?", "How far is it from here?", "Why are you here?", "Is it open today?"], ans: 1, why: "回答给了步行与乘车时间，问的是距离。" },
        { n: 3, opts: ["Which bus should I take?", "Do you have a map?", "Is it raining?", "Can I walk there?"], ans: 0, why: "对方答 12 路，说明问的是公交。" },
        { n: 4, opts: ["You are welcome.", "I don't know.", "Goodbye forever.", "It's my duty."], ans: 0, why: "回应感谢用 You are welcome。" }
      ] },

    { id: "dg8", title: "在诊所看嗓子", level: "中等",
      lines: [
        { who: "A", text: "What seems to be the problem?" },
        { who: "B", text: "{{1}}" },
        { who: "A", text: "How long have you had it?" },
        { who: "B", text: "{{2}}" },
        { who: "A", text: "Let me have a look. Open your mouth, please. It is a little red. {{3}}" },
        { who: "B", text: "Do I need any medicine?" },
        { who: "A", text: "{{4}} Take it three times a day after meals, and drink warm water." },
        { who: "B", text: "Thank you, doctor." }
      ],
      blanks: [
        { n: 1, opts: ["My throat hurts and I have a slight fever.", "I want to buy some books.", "My leg was broken last year.", "I am looking for the library."], ans: 0, why: "主诉症状。" },
        { n: 2, opts: ["Since I was a child.", "For about three days.", "At eight tomorrow.", "Two kilometres."], ans: 1, why: "问持续多久，答时间段。" },
        { n: 3, opts: ["Nothing serious, but you need to rest your voice.", "You must have an operation today.", "It is completely normal to be ill.", "I cannot help you."], ans: 0, why: "轻症说明并给建议。" },
        { n: 4, opts: ["No, never.", "Yes, I will give you a prescription.", "Medicine is useless.", "You should stop eating."], ans: 1, why: "下文说一天三次，说明开了药。" }
      ] },

    { id: "dg9", title: "改约见面时间", level: "中等",
      lines: [
        { who: "A", text: "Hello, this is Chen from the project group. {{1}}" },
        { who: "B", text: "Yes, we said three o'clock tomorrow, right?" },
        { who: "A", text: "{{2}} I have a class that cannot be moved." },
        { who: "B", text: "No problem. When would suit you?" },
        { who: "A", text: "{{3}}" },
        { who: "B", text: "Thursday morning I am free, but not before ten." },
        { who: "A", text: "{{4}}" },
        { who: "B", text: "Perfect. See you then." }
      ],
      blanks: [
        { n: 1, opts: ["Is this a good time to talk?", "How are you today?", "Where are you now?", "Do you like coffee?"], ans: 0, why: "电话开头确认对方是否方便。" },
        { n: 2, opts: ["Yes, that is fine.", "Actually, I need to change it.", "I forgot your name.", "The project is finished."], ans: 1, why: "下文说要改时间。" },
        { n: 3, opts: ["Today at once.", "Would Thursday morning work for you?", "I don't care.", "Let's cancel it forever."], ans: 1, why: "提出新时间。" },
        { n: 4, opts: ["Then we will never meet.", "Ten thirty on Thursday, then?", "You are too busy.", "I will call the teacher."], ans: 1, why: "确认具体时间。" }
      ] },

    { id: "dg10", title: "买一双跑步鞋", level: "基础",
      lines: [
        { who: "A", text: "Good afternoon. {{1}}" },
        { who: "B", text: "I'm looking for running shoes, something for daily training." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Size 42. And I would like something light." },
        { who: "A", text: "These two are the lightest we have. {{3}}" },
        { who: "B", text: "How much are they?" },
        { who: "A", text: "{{4}} The blue ones are on sale this week." },
        { who: "B", text: "I'll try the blue ones." }
      ],
      blanks: [
        { n: 1, opts: ["Can I help you?", "Are you open?", "Where is the exit?", "Do you run?"], ans: 0, why: "店员招呼顾客。" },
        { n: 2, opts: ["How old are you?", "What size do you take?", "How far do you live?", "Do you have money?"], ans: 1, why: "买鞋先问尺码。" },
        { n: 3, opts: ["They are both terrible.", "You can try them on.", "We don't sell shoes.", "Come back tomorrow."], ans: 1, why: "介绍后请顾客试穿。" },
        { n: 4, opts: ["They are free.", "Three hundred and twenty for the white ones.", "I don't know.", "You must buy both."], ans: 1, why: "报价格。" }
      ] },

    { id: "dg11", title: "向老师请教论文", level: "中等",
      lines: [
        { who: "A", text: "Professor Li, do you have a minute? {{1}}" },
        { who: "B", text: "Of course. What is the problem?" },
        { who: "A", text: "{{2}} I am not sure whether my topic is too broad." },
        { who: "B", text: "{{3}} A good topic should be answerable in one paper." },
        { who: "A", text: "Then should I focus on one city?" },
        { who: "B", text: "{{4}} Compare two cities if you can; that gives you a basis for argument." },
        { who: "A", text: "That helps a lot. Thank you." }
      ],
      blanks: [
        { n: 1, opts: ["I'd like to ask about my paper.", "You are late today.", "Can I borrow money?", "The classroom is closed."], ans: 0, why: "说明来意。" },
        { n: 2, opts: ["I have finished everything.", "I am still working on the outline.", "I lost my book.", "I forgot your name."], ans: 1, why: "正在写提纲所以有问题。" },
        { n: 3, opts: ["Broad topics are always better.", "Let me see what you have written.", "You should change major.", "I don't teach that."], ans: 1, why: "老师要看已有内容再判断。" },
        { n: 4, opts: ["No, never narrow it down.", "One city is a good start, but two is stronger.", "You should give up.", "Ask another teacher."], ans: 1, why: "给具体建议并解释理由。" }
      ] },

    { id: "dg12", title: "在银行开卡", level: "中等",
      lines: [
        { who: "A", text: "Good morning. {{1}}" },
        { who: "B", text: "I'd like to open a savings account." },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "Here is my ID card and my student card." },
        { who: "A", text: "Thank you. {{3}}" },
        { who: "B", text: "Yes, I'd like to use mobile banking." },
        { who: "A", text: "{{4}} Please set a password here." },
        { who: "B", text: "All right." }
      ],
      blanks: [
        { n: 1, opts: ["What can I do for you?", "Where are you going?", "How old are you?", "Do you have a job?"], ans: 0, why: "柜台问需办什么业务。" },
        { n: 2, opts: ["Come back tomorrow.", "May I see your ID, please?", "You need a lot of money.", "We are closing."], ans: 1, why: "开户需身份证件。" },
        { n: 3, opts: ["Would you like mobile banking as well?", "Do you want a loan?", "Have you eaten?", "Why are you here?"], ans: 0, why: "下文回答要用手机银行。" },
        { n: 4, opts: ["That costs a lot.", "Sure. I will help you set it up.", "You cannot use it.", "The system is broken."], ans: 1, why: "同意并帮忙设置。" }
      ] },

    { id: "dg13", title: "约同学一起复习", level: "基础",
      lines: [
        { who: "A", text: "Are you free this weekend? {{1}}" },
        { who: "B", text: "Saturday morning is fine. What do you want to review?" },
        { who: "A", text: "{{2}}" },
        { who: "B", text: "I'm weak at that too. {{3}}" },
        { who: "A", text: "Good idea. Let's do the exercises first and check answers together." },
        { who: "B", text: "{{4}}" },
        { who: "A", text: "Third floor of the library, nine o'clock." },
        { who: "B", text: "See you there." }
      ],
      blanks: [
        { n: 1, opts: ["Would you like to study together?", "Can you lend me money?", "Do you like films?", "Are you going home?"], ans: 0, why: "邀请一起学习。" },
        { n: 2, opts: ["Nothing at all.", "The maths chapter on limits.", "My new shoes.", "The weather."], ans: 1, why: "回答复习内容。" },
        { n: 3, opts: ["So let's do it separately.", "Let's start with the exercises together.", "I will skip the exam.", "You should ask a teacher."], ans: 1, why: "提出一起做练习。" },
        { n: 4, opts: ["Where shall we meet?", "Why not?", "I don't know him.", "It is too late."], ans: 0, why: "下文回答地点与时间。" }
      ] }

  ]);
})();