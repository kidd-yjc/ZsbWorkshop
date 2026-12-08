/* 升本工坊 v3.13.0 · 英语题型扩容（三）：七选五 sv4–sv12
   正文 {{1}}–{{5}} 五个空，opts 是 A–G 七句，ans 是每个空选中的 opts 下标。 */
(function () {
  var T = window.EN_TYPE;
  if (!T || !T.seven) return;
  T.seven = T.seven.concat([

    { id: "sv4", title: "怎么记住背过的单词", level: "基础",
      text: "Most students forget new words within a week. {{1}} The problem is not memory but method. First, learn words in sentences, not in lists. {{2}} A word with a context has many more hooks in the brain. Second, review at the right moment. {{3}} Reviewing a word one day later and again one week later works far better than reading it ten times in one evening. Third, use the word. {{4}} Write one sentence about your own life with it, and you will keep it much longer. Finally, accept that forgetting is normal. {{5}} Each time you meet a word again, the memory gets stronger, not weaker.",
      opts: [
        "A. A list gives you meaning; a sentence gives you a situation.",
        "B. This is why so many word books fail.",
        "C. The best time is just before you would forget it.",
        "D. Speaking it once is worth reading it ten times.",
        "E. Do not be afraid of looking a word up for the fifth time.",
        "F. Some words are simply harder than others.",
        "G. Words learned at night are always remembered better."
      ],
      ans: [1, 0, 2, 3, 4] },

    { id: "sv5", title: "一个人自习的效率", level: "中等",
      text: "Studying alone sounds efficient, but many students waste the first hour just deciding what to do. {{1}} A short plan made the night before removes that hour entirely. Write three tasks, and mark the hardest one. {{2}} Your mind is freshest at the beginning, so give the difficult task the best hour you have. Then work in blocks of twenty-five minutes. {{3}} During a block, nothing else exists: no messages, no snacks, no \"just one video\". When the block ends, stand up and walk for three minutes. {{4}} Finally, end each day by writing down where you stopped. {{5}} Tomorrow you will begin in thirty seconds instead of thirty minutes.",
      opts: [
        "A. Short breaks keep the next block sharp.",
        "B. Do that one first, before you are tired.",
        "C. The rest of the day follows the first ten minutes.",
        "D. A clear stopping point is a gift to your future self.",
        "E. A timer is better than a clock on the wall.",
        "F. Study with friends if you cannot concentrate.",
        "G. This is the single biggest waste in self-study."
      ],
      ans: [6, 1, 4, 0, 3] },

    { id: "sv6", title: "怎么读一篇英文长文", level: "中等",
      text: "Long English articles frighten many students, and they give up in the second paragraph. {{1}} Read the title and the first sentence of each paragraph first. {{2}} This takes two minutes and gives you a map. Then read the whole text once without stopping. {{3}} Do not look up every new word; guess from the sentence around it. After that, go back to the parts that matter. {{4}} Finally, close the article and say in Chinese what it was about. {{5}} If you cannot, you have read words but not meaning.",
      opts: [
        "A. A map makes the journey much shorter.",
        "B. Speed on the first reading is more useful than accuracy.",
        "C. Underline the sentences that answer the questions.",
        "D. This one habit improves comprehension more than vocabulary.",
        "E. Use a dictionary for every word you do not know.",
        "F. Reading fast is always better than reading carefully.",
        "G. The problem is usually the method, not the vocabulary."
      ],
      ans: [6, 0, 1, 2, 3] },

    { id: "sv7", title: "把手机放远一点", level: "基础",
      text: "The phone is not the enemy; its position is. {{1}} A phone in your pocket is a phone you will check. Put it in another room, or in a bag behind you. {{2}} The second rule is about notifications. Turn off everything except calls from two or three people. {{3}} The third rule is a small ritual: when you sit down to study, put the phone face down and say out loud what you are about to do. {{4}} It sounds silly, and it works. {{5}} You are not fighting your phone; you are changing the room it lives in.",
      opts: [
        "A. Distance does most of the work for you.",
        "B. Every sound you do not need is a small tax on attention.",
        "C. Naming the task makes it harder to drift away from it.",
        "D. Rules like these are more reliable than willpower.",
        "E. A phone on the desk is a phone you will check.",
        "F. You should delete all social apps immediately.",
        "G. Silence is the best study music."
      ],
      ans: [4, 0, 1, 2, 3] },

    { id: "sv8", title: "考前一天做什么", level: "中等",
      text: "The day before an exam is not the day to learn something new. {{1}} Instead, do three things. First, review your own mistakes. {{2}} They are the most personal and most useful material you have. Second, read the exam requirements once, slowly. {{3}} Third, prepare the physical things: ID card, pens, and the route to the exam room. {{4}} Then sleep early, even if you do not feel sleepy. {{5}} A tired brain loses more marks than a nervous one.",
      opts: [
        "A. Knowing where to sit removes a surprising amount of fear.",
        "B. Your error notebook is worth more than a new book.",
        "C. It is the day to protect what you already know.",
        "D. Many students lose points simply because they misread the task.",
        "E. Lie down and let the body rest even if the mind is busy.",
        "F. You should study until midnight to feel safe.",
        "G. New questions are the best way to relax."
      ],
      ans: [2, 1, 3, 0, 4] },

    { id: "sv9", title: "在食堂吃得省钱又健康", level: "基础",
      text: "Eating well in a canteen is a skill, and it costs less than most students think. {{1}} Start with the vegetable dishes, which are usually the cheapest. {{2}} Then add one source of protein: eggs, tofu, chicken or fish. {{3}} Rice or noodles come last, and a smaller portion is enough. {{4}} Drink water instead of sweet drinks; a bottle of tea costs more than a plate of vegetables. {{5}} With these five habits, a student can eat better on twenty yuan a day than on forty.",
      opts: [
        "A. Protein keeps you full for much longer than rice.",
        "B. Fill half of the plate before you think about meat.",
        "C. The order you choose food changes what you end up eating.",
        "D. Sweet drinks are the biggest hidden cost in a canteen.",
        "E. Small changes, repeated daily, beat one expensive meal.",
        "F. You should always choose the most expensive dish.",
        "G. Breakfast is not important for students."
      ],
      ans: [2, 1, 0, 3, 4] },

    { id: "sv10", title: "面试里最容易被忽略的部分", level: "中等",
      text: "Candidates spend hours preparing answers and almost no time preparing questions. {{1}} At the end of an interview you will almost certainly be asked: \"Do you have any questions for us?\" {{2}} A good question shows that you have thought about the job, not just the salary. Ask how the team measures success in the first three months. {{3}} Ask what happened to the person who did this job before. {{4}} Then listen carefully to the answers; they tell you more than the job description. {{5}} An interview is a conversation between two sides, not an exam with one judge.",
      opts: [
        "A. That question is part of the test.",
        "B. It also tells you whether the job is worth taking.",
        "C. Silence here is the most common mistake.",
        "D. The answer often reveals the real working conditions.",
        "E. Prepare two questions before you walk in.",
        "F. You should never ask about money.",
        "G. The interviewer is always right."
      ],
      ans: [2, 0, 4, 3, 1] },

    { id: "sv11", title: "怎么和室友相处", level: "基础",
      text: "Most conflicts in a dormitory start with small things nobody mentions. {{1}} The first week is the best time to talk about them: sleeping hours, cleaning, guests, and noise. {{2}} Write the agreed rules on a piece of paper and stick it on the door. {{3}} When something goes wrong later, you can point at the paper instead of at a person. {{4}} If a problem continues, talk to the person alone, not in the group chat. {{5}} A roommate you can talk to is worth more than a roommate you like.",
      opts: [
        "A. A rule everyone agreed on is easier to defend.",
        "B. Public criticism makes people defend themselves instead of listening.",
        "C. Dishes, alarms, and phone calls at midnight.",
        "D. It feels formal, and it prevents most arguments.",
        "E. Nobody expects you to become best friends.",
        "F. You should change rooms as soon as possible.",
        "G. Silence always solves the problem."
      ],
      ans: [2, 3, 0, 1, 4] },

    { id: "sv12", title: "为什么计划总是完不成", level: "中等",
      text: "Almost everyone has made a plan that lasted three days. {{1}} The plan was probably too large. A list of ten tasks looks motivating on Sunday and impossible on Tuesday. {{2}} Cut it to three, and put the hardest one first. {{3}} The second reason is that plans rarely include time for rest. {{4}} The third reason is silence: nobody knows about your plan, so nobody notices when it quietly dies. {{5}} Tell one friend what you will finish this week, and report back on Friday.",
      opts: [
        "A. Rest is part of the plan, not a reward for finishing it.",
        "B. A plan without witnesses is a plan without pressure.",
        "C. Three finished tasks feel better than ten half-done ones.",
        "D. The failure is usually in the design, not in the person.",
        "E. You should make a new plan every day.",
        "F. Motivation is the only thing that matters.",
        "G. Long plans are always better than short ones."
      ],
      ans: [3, 2, 0, 1, 4] }

  ]);
})();