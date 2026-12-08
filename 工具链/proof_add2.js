/* 给 v3.13.1 新增的 14 篇短文改错各补 2 行，凑到 8 行（与 pf1–pf6 一致） */
const fs = require('fs');

const EXTRA = {
  pf7: [
    '{ bad: "When I arrived in Chongqing, my friend was waiting me at the station.", good: "When I arrived in Chongqing, my friend was waiting for me at the station.", why: "wait 是不及物动词，等某人用 wait for sb。" }',
    '{ bad: "This trip was so unforgettable that I want to share it to my classmates.", good: "This trip was so unforgettable that I want to share it with my classmates.", why: "share sth with sb，不用 to。" }'
  ],
  pf8: [
    '{ bad: "The manager said me that I was the best worker of the month.", good: "The manager told me that I was the best worker of the month.", why: "say 不接双宾语，告诉某人用 tell sb。" }',
    '{ bad: "Working there made me to understand the value of money.", good: "Working there made me understand the value of money.", why: "make sb do sth，不定式不带 to。" }'
  ],
  pf9: [
    '{ bad: "Our coach told us that teamwork is more important than win.", good: "Our coach told us that teamwork is more important than winning.", why: "than 是介词，后接动名词。" }',
    '{ bad: "We are looking forward to play the next match.", good: "We are looking forward to playing the next match.", why: "look forward to 中 to 是介词，后接动名词。" }'
  ],
  pf10: [
    '{ bad: "I am looking forward to hear from you soon.", good: "I am looking forward to hearing from you soon.", why: "look forward to doing sth。" }',
    '{ bad: "Please write to me as soon as possibly.", good: "Please write to me as soon as possible.", why: "固定短语是 as soon as possible。" }'
  ],
  pf11: [
    '{ bad: "One of the child asked me to teach him English songs.", good: "One of the children asked me to teach him English songs.", why: "one of the + 复数名词。" }',
    '{ bad: "I have learned that helping others is one of the most happy thing in life.", good: "I have learned that helping others is one of the happiest things in life.", why: "one of the + 最高级 + 复数名词。" }'
  ],
  pf12: [
    '{ bad: "Last week we have a small party for my roommate\'s birthday.", good: "Last week we had a small party for my roommate\'s birthday.", why: "Last week 是过去时间，用过去式。" }',
    '{ bad: "He said it was the best birthday he has ever had.", good: "He said it was the best birthday he had ever had.", why: "间接引语中时态要呼应，用过去完成时。" }'
  ],
  pf13: [
    '{ bad: "There are many books in the library that I don\'t know what to choose.", good: "There are so many books in the library that I don\'t know what to choose.", why: "so… that… 结构表示「如此……以至于」。" }',
    '{ bad: "In my opinion, quiet is the most important thing in a reading room.", good: "In my opinion, quietness is the most important thing in a reading room.", why: "主语要用名词 quietness。" }'
  ],
  pf14: [
    '{ bad: "Some students even wake up in the middle night to check messages.", good: "Some students even wake up in the middle of the night to check messages.", why: "固定短语是 in the middle of the night。" }',
    '{ bad: "If we want to sleep well, we should keep away our phones.", good: "If we want to sleep well, we should keep away from our phones.", why: "keep away from sth 表示远离。" }'
  ],
  pf15: [
    '{ bad: "Riding a bike is not only cheap but also good for our healthy.", good: "Riding a bike is not only cheap but also good for our health.", why: "介词 for 后接名词 health。" }',
    '{ bad: "I hope more and more people will choose to ride instead of drive.", good: "I hope more and more people will choose to ride instead of driving.", why: "instead of 后接动名词。" }'
  ],
  pf16: [
    '{ bad: "My parents were surprising when they saw the table.", good: "My parents were surprised when they saw the table.", why: "人感到惊讶用 -ed 形容词。" }',
    '{ bad: "I will keep practise until I can cook well.", good: "I will keep practising until I can cook well.", why: "keep doing sth 用动名词。" }'
  ],
  pf17: [
    '{ bad: "Now I am not afraid of speak English in public.", good: "Now I am not afraid of speaking English in public.", why: "be afraid of doing sth。" }',
    '{ bad: "The English corner has became a part of my life.", good: "The English corner has become a part of my life.", why: "现在完成时用过去分词 become。" }'
  ],
  pf18: [
    '{ bad: "Getting up early is not easy, but it is worth to try.", good: "Getting up early is not easy, but it is worth trying.", why: "be worth doing sth。" }',
    '{ bad: "Now I can read English for half a hour before class.", good: "Now I can read English for half an hour before class.", why: "hour 前用 an。" }'
  ],
  pf19: [
    '{ bad: "The book was written by a teacher who have many years of experience.", good: "The book was written by a teacher who has many years of experience.", why: "先行词是单数 a teacher，从句谓语用 has。" }',
    '{ bad: "Now I have a habit of write down my thoughts after reading.", good: "Now I have a habit of writing down my thoughts after reading.", why: "介词 of 后接动名词。" }'
  ],
  pf20: [
    '{ bad: "The canteen also provides much more kinds of food than before.", good: "The canteen also provides many more kinds of food than before.", why: "kinds 是可数名词复数，用 many 修饰。" }',
    '{ bad: "I hope the canteen will keep improve its service.", good: "I hope the canteen will keep improving its service.", why: "keep doing sth。" }'
  ]
};

function patch(file) {
  let t = fs.readFileSync(file, 'utf8');
  let n = 0;
  t = t.replace(/(\{ id: "(pf\d+)",[\s\S]*?lines: \[)([\s\S]*?)(\n      \] \})/g, (m, head, id, body, tail) => {
    const add = EXTRA[id];
    if (!add) return m;
    if (body.includes(add[0].slice(0, 40))) return m;
    n++;
    return head + body + ',\n        ' + add[0] + ',\n        ' + add[1] + tail;
  });
  fs.writeFileSync(file, t, 'utf8');
  console.log(file.split('\\').pop(), '补了', n, '篇');
}

patch('C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\data-entype8.js');
patch('C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\data-entype9.js');