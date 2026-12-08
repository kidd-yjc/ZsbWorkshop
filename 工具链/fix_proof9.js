/* 把 data-entype9.js 里 bad===good 的空行换成真错行（短文改错每行都该有一处错） */
const fs = require('fs');
const p = 'C:\\Users\\ASUS\\Desktop\\四川专升本\\升本工坊-v3.5.0\\js\\data-entype9.js';
let t = fs.readFileSync(p, 'utf8');

const pairs = [
  ['{ bad: "Many students keep their phones beside the bed at night.", good: "Many students keep their phones beside the bed at night.", why: "" }',
   '{ bad: "Many students keep their phones beside the bed in night.", good: "Many students keep their phones beside the bed at night.", why: "「在夜里」用 at night，不用 in。" }'],
  ['{ bad: "The government has made new rules to solve this problem.", good: "The government has made new rules to solve this problem.", why: "" }',
   '{ bad: "The government have made new rules to solve this problem.", good: "The government has made new rules to solve this problem.", why: "government 作为一个整体，谓语用单数。" }'],
  ['{ bad: "Companies are also asked to move the bikes that are wrongly parked.", good: "Companies are also asked to move the bikes that are wrongly parked.", why: "" }',
   '{ bad: "Companies are also asked to move the bikes that are wrong parked.", good: "Companies are also asked to move the bikes that are wrongly parked.", why: "修饰动词 parked 要用副词 wrongly。" }'],
  ['{ bad: "If everyone follows the rules, shared bikes will be more convenient than before.", good: "If everyone follows the rules, shared bikes will be more convenient than before.", why: "" }',
   '{ bad: "If everyone follow the rules, shared bikes will be more convenient than before.", good: "If everyone follows the rules, shared bikes will be more convenient than before.", why: "everyone 作主语视为单数，谓语加 s。" }'],
  ['{ bad: "Last Sunday I decided to cook dinner for my family.", good: "Last Sunday I decided to cook dinner for my family.", why: "" }',
   '{ bad: "Last Sunday I decided to cooking dinner for my family.", good: "Last Sunday I decided to cook dinner for my family.", why: "decide to do sth 用动词原形。" }'],
  ['{ bad: "The kitchen soon filled with smoke and I opened all the windows.", good: "The kitchen soon filled with smoke and I opened all the windows.", why: "" }',
   '{ bad: "The kitchen soon filled of smoke and I opened all the windows.", good: "The kitchen soon filled with smoke and I opened all the windows.", why: "be filled with 是固定搭配。" }'],
  ['{ bad: "I answered in a low voice, and she smiled and said it was fine.", good: "I answered in a low voice, and she smiled and said it was fine.", why: "" }',
   '{ bad: "I answered in a low voice, and she smiled and said it is fine.", good: "I answered in a low voice, and she smiled and said it was fine.", why: "叙述过去的事，间接引语里用 was。" }'],
  ['{ bad: "Last month I made a plan to get up at six every morning.", good: "Last month I made a plan to get up at six every morning.", why: "" }',
   '{ bad: "Last month I made a plan to getting up at six every morning.", good: "Last month I made a plan to get up at six every morning.", why: "plan to do sth 用动词原形。" }'],
  ['{ bad: "I realized that the problem was not the alarm but me.", good: "I realized that the problem was not the alarm but me.", why: "" }',
   '{ bad: "I realized that the problem was not the alarm but I.", good: "I realized that the problem was not the alarm but me.", why: "与 the alarm 并列作表语，用宾格 me。" }'],
  ['{ bad: "My teacher asked us to write a reading report every month.", good: "My teacher asked us to write a reading report every month.", why: "" }',
   '{ bad: "My teacher asked us writing a reading report every month.", good: "My teacher asked us to write a reading report every month.", why: "ask sb to do sth 用不定式。" }'],
  ['{ bad: "I only copied the introduction from the internet.", good: "I only copied the introduction from the internet.", why: "" }',
   '{ bad: "I only copied the introduction from internet.", good: "I only copied the introduction from the internet.", why: "the internet 前要加定冠词 the。" }'],
  ['{ bad: "I could not answer, because I had not really read it.", good: "I could not answer, because I had not really read it.", why: "" }',
   '{ bad: "I could not answer, because I did not really read it.", good: "I could not answer, because I had not really read it.", why: "「没读过」发生在「答不出」之前，用过去完成时。" }'],
  ['{ bad: "Our canteen has changed a lot since last term.", good: "Our canteen has changed a lot since last term.", why: "" }',
   '{ bad: "Our canteen has changed a lot since last term ago.", good: "Our canteen has changed a lot since last term.", why: "since 后面不再加 ago。" }'],
  ['{ bad: "However, the food tastes much better than it used to.", good: "However, the food tastes much better than it used to.", why: "" }',
   '{ bad: "However, the food tastes much more better than it used to.", good: "However, the food tastes much better than it used to.", why: "比较级不能叠用 more better。" }'],
  ['{ bad: "Students are happy because they can choose what they want to eat.", good: "Students are happy because they can choose what they want to eat.", why: "" }',
   '{ bad: "Students are happy because they can choose what do they want to eat.", good: "Students are happy because they can choose what they want to eat.", why: "宾语从句要用陈述语序。" }']
];

let hit = 0;
for (const [a, b] of pairs) {
  if (t.includes(a)) { t = t.split(a).join(b); hit++; } else console.log('未命中:', a.slice(0, 50));
}
fs.writeFileSync(p, t, 'utf8');
const left = (t.match(/why: ""/g) || []).length;
console.log('替换', hit, '处；剩余空解析', left);