/* 升本工坊 v3.11.0 · 英语扩容（一）：语法专题 8→14 + 词汇语法 60 题
   原 8 个专题：时态、被动、非谓语、定语从句、名词性从句、状语从句、虚拟、倒装强调主谓一致。
   补 6 个考纲里必考但没成专题的：冠词、代词、介词、形容词副词比较、情态动词、连词并列。
*/
(function () {
  var E = window.EN_DATA || {};
  window.EN_DATA = E;
  E.grammar = E.grammar || [];

  var G = [
    { id: "g9", title: "冠词：a / an / the 与零冠词",
      points: [
        "a 用于辅音音素前，an 用于元音音素前——看读音不看字母：an hour、a university、an honest man。",
        "特指、上文提过、独一无二、序数词与最高级前用 the：the sun、the first time、the best way。",
        "零冠词：泛指复数或不可数名词、三餐、球类、学科、by bus/by air 这类交通方式。",
        "固定搭配：in the morning 但 at night；go to school（上学）与 go to the school（去那所学校）。",
        "the + 形容词表示一类人：the rich、the young，作主语时谓语用复数。"
      ],
      note: "冠词题九成在考「特指还是泛指」，先判断听的人能不能确定是哪一个。" },

    { id: "g10", title: "代词与 it 的用法",
      points: [
        "人称代词主格作主语、宾格作宾语；形容词性物主代词后必须跟名词，名词性物主代词单独用。",
        "反身代词作宾语或同位语：enjoy oneself、by oneself、help yourself；不能单独作主语。",
        "it 可作形式主语/形式宾语：It is important to learn English. / I find it hard to focus.",
        "不定代词：both（两者都）、either（两者之一）、neither（两者都不）、all/none（三者及以上）。",
        "one/ones 替代前面出现过的可数名词，that/those 替代特指的那一类。"
      ],
      note: "neither...nor 与 either...or 连接主语时，谓语按「就近原则」。" },

    { id: "g11", title: "介词与介词短语搭配",
      points: [
        "时间：in + 年月季节、on + 具体某天、at + 时刻；in the past few years 用现在完成时。",
        "地点：in 大地点、at 小地点、on 平面接触；arrive in 大地方 / arrive at 小地方。",
        "常考搭配：be good at、be interested in、depend on、consist of、result in（导致）/ result from（由…引起）。",
        "介词后接动词要用动名词：look forward to doing、be used to doing、devote oneself to doing。",
        "by / with / in 表方式：by 手段（by bus）、with 工具（with a pen）、in 材料或语言（in English）。"
      ],
      note: "to 后面是动名词还是不定式，只看 to 是介词还是不定式符号：look forward to 里是介词。" },

    { id: "g12", title: "形容词与副词：比较级与最高级",
      points: [
        "单音节加 -er/-est，多音节前加 more/most；good→better→best，bad→worse→worst，far→farther/further。",
        "比较级前可加 much、far、a lot、even、still 加强语气，不能用 very。",
        "as + 原级 + as 表示同级比较；not as/so ... as 表示不如。",
        "the + 比较级, the + 比较级：The more you read, the more you know.",
        "最高级前要加 the，且常跟 in/of 短语限定范围；比较级不能与最高级混用。"
      ],
      note: "「比较级 + than any other + 单数」等于最高级含义，这是作文里最稳的升级句式。" },

    { id: "g13", title: "情态动词",
      points: [
        "must 表必须/肯定推测；mustn't 是禁止，不是「不必」；不必用 needn't 或 don't have to。",
        "can/could 表能力与许可；may/might 表许可与可能性（might 更弱）。",
        "should/ought to 表建议；had better do 表最好做，否定是 had better not do。",
        "情态动词 + have done 表对过去的推测：must have done（一定做过）、can't have done（不可能做过）、needn't have done（本不必做却做了）。",
        "will/would 表意愿与请求；used to 表过去常常，be used to doing 表习惯于。"
      ],
      note: "must 的否定回答用 needn't，不能用 mustn't——这是选择题的固定考点。" },

    { id: "g14", title: "连词与并列结构",
      points: [
        "并列连词：and（并列）、but（转折）、or（选择）、so（结果）、for（原因，书面）。",
        "关联连词要成对出现：both...and、not only...but also、either...or、neither...nor。",
        "not only...but also 连接主语时，谓语按就近原则；连接句子且 not only 放句首时，前半句要部分倒装。",
        "从属连词引导状语从句：because/although 不能与 so/but 连用。",
        "however 是副词，不能连接两个句子；要连接得用 but 或分号。"
      ],
      note: "although 与 but 同时出现是中式英语里最高频的错误，写作里出现一次就掉档。" }
  ];
  E.grammar = E.grammar.concat(G);

  /* ---------- 词汇与语法结构 60 题 ---------- */
  var Q = [
    { id: "e101", sub: "en", ch: "冠词与限定词", q: "He is ____ honest man, and he works in ____ university in Chengdu.", opts: ["a; an", "an; a", "an; an", "a; a"], ans: 1, exp: "honest 的 h 不发音，以元音音素开头用 an；university 以 /j/ 开头用 a。" },
    { id: "e102", sub: "en", ch: "冠词与限定词", q: "____ sun rises in ____ east.", opts: ["The; the", "A; the", "The; an", "A; an"], ans: 0, exp: "独一无二的事物与方位词前都用 the。" },
    { id: "e103", sub: "en", ch: "冠词与限定词", q: "We usually have ____ breakfast at seven, then go to ____ school.", opts: ["a; the", "the; a", "不填; 不填", "不填; the"], ans: 2, exp: "三餐与 go to school（上学）都不加冠词。" },
    { id: "e104", sub: "en", ch: "冠词与限定词", q: "This is ____ best film I have ever seen.", opts: ["a", "the", "an", "不填"], ans: 1, exp: "最高级前要用 the。" },
    { id: "e105", sub: "en", ch: "代词", q: "The book is ____, not mine.", opts: ["her", "she", "hers", "herself"], ans: 2, exp: "此处作表语，用名词性物主代词 hers。" },
    { id: "e106", sub: "en", ch: "代词", q: "I found ____ difficult to finish the work in one day.", opts: ["that", "it", "this", "one"], ans: 1, exp: "it 作形式宾语，真正宾语是 to finish..." },
    { id: "e107", sub: "en", ch: "代词", q: "Neither of the two answers ____ correct.", opts: ["are", "is", "were", "be"], ans: 1, exp: "neither of + 复数名词作主语时，正式用法谓语用单数。" },
    { id: "e108", sub: "en", ch: "代词", q: "You should believe in ____, or you will never succeed.", opts: ["you", "your", "yourself", "yours"], ans: 2, exp: "believe in oneself 表示相信自己，用反身代词。" },
    { id: "e109", sub: "en", ch: "介词搭配", q: "She is good ____ playing the piano.", opts: ["in", "at", "on", "for"], ans: 1, exp: "be good at doing 是固定搭配。" },
    { id: "e110", sub: "en", ch: "介词搭配", q: "I am looking forward to ____ from you soon.", opts: ["hear", "hearing", "heard", "be heard"], ans: 1, exp: "look forward to 中 to 是介词，后接动名词。" },
    { id: "e111", sub: "en", ch: "介词搭配", q: "The accident resulted ____ the death of two workers.", opts: ["from", "in", "of", "to"], ans: 1, exp: "result in 导致；result from 由…引起。" },
    { id: "e112", sub: "en", ch: "介词搭配", q: "We arrived ____ the small village at midnight.", opts: ["in", "at", "on", "to"], ans: 1, exp: "arrive at 用于小地点，arrive in 用于大地方。" },
    { id: "e113", sub: "en", ch: "比较结构", q: "This problem is ____ more difficult than that one.", opts: ["very", "much", "too", "so"], ans: 1, exp: "修饰比较级用 much/far/even/still，不用 very。" },
    { id: "e114", sub: "en", ch: "比较结构", q: "____ you practise, ____ you will improve.", opts: ["The more; the better", "More; better", "The much; the well", "The most; the best"], ans: 0, exp: "the + 比较级, the + 比较级 表示「越…越…」。" },
    { id: "e115", sub: "en", ch: "比较结构", q: "He is the tallest ____ all the students in his class.", opts: ["in", "of", "at", "for"], ans: 1, exp: "最高级后跟 of + 同类群体，in + 范围/地点。" },
    { id: "e116", sub: "en", ch: "情态动词", q: "— Must I hand in the paper today?  — No, you ____.", opts: ["mustn't", "needn't", "can't", "shouldn't"], ans: 1, exp: "must 的否定回答用 needn't 或 don't have to。" },
    { id: "e117", sub: "en", ch: "情态动词", q: "You ____ have told him the news; he already knew it.", opts: ["mustn't", "needn't", "can't", "shouldn't"], ans: 1, exp: "needn't have done 表示本不必做却做了。" },
    { id: "e118", sub: "en", ch: "情态动词", q: "He ____ be at home now, for the light is on.", opts: ["can", "must", "need", "would"], ans: 1, exp: "有客观依据的肯定推测用 must。" },
    { id: "e119", sub: "en", ch: "情态动词", q: "You'd better ____ late again.", opts: ["not be", "not to be", "don't be", "not being"], ans: 0, exp: "had better not do 是固定结构。" },
    { id: "e120", sub: "en", ch: "时态语态", q: "By the end of last year, he ____ in that company for ten years.", opts: ["worked", "has worked", "had worked", "works"], ans: 2, exp: "过去某时间点之前完成的动作用过去完成时。" },
    { id: "e121", sub: "en", ch: "时态语态", q: "Listen! Someone ____ at the door.", opts: ["knocks", "is knocking", "knocked", "has knocked"], ans: 1, exp: "Listen 提示此刻正在发生，用现在进行时。" },
    { id: "e122", sub: "en", ch: "时态语态", q: "The bridge ____ next year.", opts: ["builds", "will build", "will be built", "is building"], ans: 2, exp: "桥是被建，将来时的被动语态 will be built。" },
    { id: "e123", sub: "en", ch: "时态语态", q: "I ____ him since he left for Beijing.", opts: ["didn't see", "haven't seen", "don't see", "hadn't seen"], ans: 1, exp: "since 引导的从句用一般过去时，主句用现在完成时。" },
    { id: "e124", sub: "en", ch: "非谓语动词", q: "____ from the top of the hill, the city looks beautiful.", opts: ["Seeing", "Seen", "To see", "See"], ans: 1, exp: "城市是被看，用过去分词作状语。" },
    { id: "e125", sub: "en", ch: "非谓语动词", q: "He kept me ____ for two hours.", opts: ["wait", "waiting", "to wait", "waited"], ans: 1, exp: "keep sb doing 表示让某人一直做某事。" },
    { id: "e126", sub: "en", ch: "非谓语动词", q: "I have a lot of homework ____ tonight.", opts: ["do", "doing", "to do", "done"], ans: 2, exp: "不定式作后置定语，表示将要做的动作。" },
    { id: "e127", sub: "en", ch: "非谓语动词", q: "____ the exam, she felt much relaxed.", opts: ["Finishing", "Having finished", "Finished", "To finish"], ans: 1, exp: "动作发生在谓语之前，用现在分词的完成式。" },
    { id: "e128", sub: "en", ch: "定语从句", q: "This is the house ____ we lived in last year.", opts: ["where", "which", "when", "what"], ans: 1, exp: "从句中 in 缺宾语，用 which/that；where 不能与 in 并存。" },
    { id: "e129", sub: "en", ch: "定语从句", q: "The reason ____ he was late is unknown.", opts: ["why", "which", "what", "when"], ans: 0, exp: "先行词是 reason，从句缺原因状语，用 why。" },
    { id: "e130", sub: "en", ch: "定语从句", q: "He has two sons, ____ work as doctors.", opts: ["both of them", "both of whom", "both of which", "both of who"], ans: 1, exp: "非限制性定语从句指人，介词后只能用 whom。" },
    { id: "e131", sub: "en", ch: "名词性从句", q: "____ he will come is still a question.", opts: ["That", "Whether", "If", "What"], ans: 1, exp: "主语从句表「是否」只能用 whether，if 不行。" },
    { id: "e132", sub: "en", ch: "名词性从句", q: "The teacher told us ____ we should do next.", opts: ["that", "what", "which", "whether"], ans: 1, exp: "从句缺 do 的宾语，用 what。" },
    { id: "e133", sub: "en", ch: "状语从句", q: "____ it rains tomorrow, we will stay at home.", opts: ["If", "Whether", "Unless", "Though"], ans: 0, exp: "条件状语从句用 if 引导。" },
    { id: "e134", sub: "en", ch: "状语从句", q: "____ he is young, he knows a lot.", opts: ["Although", "But", "Because", "So"], ans: 0, exp: "although 与 but 不能连用，此处只能选 Although。" },
    { id: "e135", sub: "en", ch: "虚拟语气", q: "If I ____ you, I would take the job.", opts: ["am", "was", "were", "be"], ans: 2, exp: "与现在事实相反的虚拟，be 动词一律用 were。" },
    { id: "e136", sub: "en", ch: "虚拟语气", q: "He insisted that the meeting ____ put off.", opts: ["is", "was", "be", "will be"], ans: 2, exp: "insist 表「坚持要求」时，从句用 (should) + 动词原形。" },
    { id: "e137", sub: "en", ch: "倒装", q: "Never ____ such a wonderful performance.", opts: ["I have seen", "have I seen", "I saw", "did I saw"], ans: 1, exp: "否定词放句首，主句部分倒装。" },
    { id: "e138", sub: "en", ch: "倒装", q: "Not until he came back ____ the truth.", opts: ["did we know", "we knew", "we did know", "knew we"], ans: 0, exp: "Not until 置于句首，主句部分倒装且用过去时。" },
    { id: "e139", sub: "en", ch: "主谓一致", q: "Each of the students ____ a dictionary.", opts: ["have", "has", "are having", "were"], ans: 1, exp: "each of + 复数名词作主语，谓语用单数。" },
    { id: "e140", sub: "en", ch: "主谓一致", q: "The number of the students in our school ____ about 3000.", opts: ["are", "is", "were", "have"], ans: 1, exp: "the number of 作主语谓语用单数；a number of 才用复数。" },
    { id: "e141", sub: "en", ch: "词汇辨析", q: "Please ____ me if I have made any mistakes.", opts: ["correct", "connect", "collect", "control"], ans: 0, exp: "correct 意为改正，符合语境。" },
    { id: "e142", sub: "en", ch: "词汇辨析", q: "The doctor ____ him to give up smoking.", opts: ["advised", "suggested", "insisted", "ordered"], ans: 0, exp: "advise sb to do；suggest 后不接不定式作宾补。" },
    { id: "e143", sub: "en", ch: "词汇辨析", q: "We should ____ the environment for future generations.", opts: ["protect", "prevent", "provide", "produce"], ans: 0, exp: "protect the environment 保护环境。" },
    { id: "e144", sub: "en", ch: "词汇辨析", q: "His words ____ me deeply.", opts: ["affected", "effected", "offered", "afforded"], ans: 0, exp: "affect 是动词「影响」；effect 多作名词。" },
    { id: "e145", sub: "en", ch: "固定搭配", q: "____ his help, we finished the task on time.", opts: ["Thanks to", "Thank for", "Because", "According to"], ans: 0, exp: "thanks to 意为「多亏、由于」。" },
    { id: "e146", sub: "en", ch: "固定搭配", q: "He is always the first to ____ to help others.", opts: ["come up", "turn up", "put up", "take up"], ans: 0, exp: "come up to help 意为主动上前帮忙。" },
    { id: "e147", sub: "en", ch: "固定搭配", q: "Don't ____ what you can't finish.", opts: ["take on", "take off", "take in", "take over"], ans: 0, exp: "take on 承担；take off 起飞/脱下；take over 接管。" },
    { id: "e148", sub: "en", ch: "固定搭配", q: "The meeting was ____ because of the storm.", opts: ["called off", "called on", "called for", "called up"], ans: 0, exp: "call off 取消；call on 拜访；call for 需要。" },
    { id: "e149", sub: "en", ch: "词形变化", q: "His ____ (decide) surprised all of us.", opts: ["decide", "decision", "decisive", "decided"], ans: 1, exp: "物主代词后需要名词，decide 的名词是 decision。" },
    { id: "e150", sub: "en", ch: "词形变化", q: "The film is really ____ (interest).", opts: ["interest", "interested", "interesting", "interestingly"], ans: 2, exp: "修饰物用 -ing 形容词，修饰人用 -ed。" },
    { id: "e151", sub: "en", ch: "词形变化", q: "He speaks English ____ (fluent).", opts: ["fluent", "fluently", "fluency", "fluentness"], ans: 1, exp: "修饰动词用副词。" },
    { id: "e152", sub: "en", ch: "词形变化", q: "It is ____ (necessity) to review what you have learned.", opts: ["necessity", "necessary", "necessarily", "necessitate"], ans: 1, exp: "It is + 形容词 + to do 句型，需要形容词。" },
    { id: "e153", sub: "en", ch: "反意疑问句", q: "She hardly ever goes out at night, ____?", opts: ["does she", "doesn't she", "is she", "isn't she"], ans: 0, exp: "hardly 是否定词，前否后肯。" },
    { id: "e154", sub: "en", ch: "强调句", q: "It was in the library ____ he met his old friend.", opts: ["that", "which", "where", "when"], ans: 0, exp: "强调句型 It was ... that ...，无论强调什么成分都用 that。" },
    { id: "e155", sub: "en", ch: "词汇辨析", q: "The price of the house is too ____ for young people.", opts: ["high", "expensive", "dear", "costly"], ans: 0, exp: "price 与 high/low 搭配，expensive 修饰物品本身。" },
    { id: "e156", sub: "en", ch: "词汇辨析", q: "He ____ his bike and hurt his leg.", opts: ["fell off", "fell down", "fell into", "fell over"], ans: 0, exp: "fall off 从…上摔下来，后接宾语。" },
    { id: "e157", sub: "en", ch: "固定搭配", q: "We are ____ of the importance of teamwork.", opts: ["aware", "afraid", "fond", "proud"], ans: 0, exp: "be aware of 意识到；be proud of 为…自豪。" },
    { id: "e158", sub: "en", ch: "词形变化", q: "With the ____ (develop) of technology, our life has changed a lot.", opts: ["develop", "developed", "development", "developing"], ans: 2, exp: "the ... of 结构中间需要名词 development。" },
    { id: "e159", sub: "en", ch: "比较结构", q: "The ____ you work, the ____ progress you will make.", opts: ["harder; greater", "hard; great", "hardest; greatest", "more hard; more great"], ans: 0, exp: "the + 比较级, the + 比较级。" },
    { id: "e160", sub: "en", ch: "主谓一致", q: "Not only the students but also the teacher ____ interested in it.", opts: ["are", "is", "were", "be"], ans: 1, exp: "not only...but also 连接主语按就近原则，靠近 teacher 用单数。" }
  ];

  window.QUIZ_DATA = (window.QUIZ_DATA || []).concat(Q);
})();
