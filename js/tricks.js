'use strict';
/* The 48 math tricks: what to say about each one, its own practice questions, and how it works a sum out, step by step.
   No screen code here (tests/tricks_test.js runs it on its own). The screens are in trainui.js and guide.js.

   way(x)  the steps for one sum: [what to do, result, small note]. Every result is a number the player can type; the last one is the answer.
   when    the end of the sentence "Use it when ..."
   tip     the trick in a few words (on the buttons of "Which way is easiest?")
   sh      a shorter example for the small cards, when the real one is long
   fam     the tricks that are compared with each other there; left out when the question already gives the trick away
   fit(x)  does the trick help with this sum?
   rest    the way that always works in its family, but takes longer when another one fits */

const TRICK_GROUPS = [
  { name: 'Starter', color: '#3ddc97' },
  { name: 'Clever', color: '#4da3ff' },
  { name: 'Pro', color: '#ffb84d' },
  { name: 'Fractions', color: '#ff8a4d' },
  { name: 'Everyday', color: '#5fd4c4' },
];
const TRICK_N = 8, TRICK_PASS = 7;       // 8 practice questions, 7 right = learned

/* ---------- reading a sum ---------- */
/* { t: plain text, n: all its numbers, a, b: the first two, op: + − × ÷ ² % or '' for a sentence } */
const sumOf = q => {
  const t = asText(q.t), n = (t.match(/\d+(\.\d+)?/g) || []).map(Number), two = t.match(/^\d+ ([+−×÷]) \d+$/);
  return { t, n, a: n[0], b: n[1], op: two ? two[1] : /^\d+\^2$/.test(t) ? '²' : /^\d+% of \d+$/.test(t) ? '%' : /^\d+ \+ \d+ \+ \d+$/.test(t) ? '+' : '' };
};
/* "34 × 27 = 608, 918 or 921?" -> [608, 918, 921]; null for every other question */
const choicesOf = q => { const m = asText(q.t).match(/= (\d+), (\d+) or (\d+)\?$/); return m ? m.slice(1).map(Number) : null; };
const has = (x, ...k) => k.includes(x.a) || k.includes(x.b);
const rest = (x, ...k) => k.includes(x.a) ? x.b : x.a;                                  // the other number
const both = (x, ok) => ok(x.a) && ok(x.b);
/* write one number behind the other: 42, then 25 = 4225. The second one always gets two digits */
const glue = (a, b, note) => { const s = String(b).padStart(2, '0'); return [`${a}, then ${s}`, +(a + s), note]; };
/* add the digits until one digit is left: 38 -> 3 + 8 = 11, then 1 + 1 -> 2 */
const root9 = n => (n % 9) || 9;
const digitSum = (n, note, start) => {
  const out = start ? [start] : []; let s = n;
  while (s > 9) { const d = String(s).split('').map(Number); s = d.reduce((a, b) => a + b, 0); out.push(d.join(' + ') + (s > 9 ? ` = ${s}` : '')); }
  return [out.join(', then '), s, note];
};
/* three answers to choose from, in order, the right one anywhere */
/* fractions for the tricks of 3.1: with whole answers, and with a percent that is easy to say */
const FRACS = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8], [7, 8], [3, 10], [7, 10]];
const PCT_FRACS = [[2, 5], [3, 5], [4, 5], [3, 4], [3, 10], [7, 10], [9, 10], [3, 20], [7, 20], [9, 20], [11, 20], [3, 25], [6, 25], [1, 8], [3, 8], [5, 8], [7, 8], [3, 50], [9, 50]];
const nthOf = d => ({ 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 8: 'eighth', 10: 'tenth', 20: 'twentieth', 25: 'part of 25', 50: 'part of 50' })[d] || 'part';
const choose = (t, a, wrong) => Q(`${t} = ${[a, ...wrong].sort((x, y) => x - y).join(', ').replace(/, (\d+)$/, ' or $1')}?`, a, { expr: false });

const TRICKS = [
  {
    id: 'x5', g: 0, name: 'Times 5', eg: '46 × 5', ans: '230',
    idea: 'Halve the number, then make it ten times bigger.',
    steps: [['Half of 46', '23'], ['23 × 10', '230']],
    more: 'Odd number? Half of 47 is 23.5, so 47 × 5 = 235.',
    why: '5 is half of 10.',
    when: 'one number is 5', tip: 'Half of it, then × 10', fam: '×', fit: x => x.op === '×' && has(x, 5),
    gen: () => { const n = tryGen(() => R(12, 98), v => v % 10 !== 0); return Q(`${n} × 5`, n * 5); },
    way: x => { const n = rest(x, 5); return [[`Half of ${n}`, n / 2], [`${n / 2} × 10`, n * 5]]; },
  },
  {
    id: 'x9', g: 0, name: 'Times 9', eg: '9 × 37', ans: '333',
    idea: 'Multiply by 10, then take the number away once.',
    steps: [['37 × 10', '370'], ['370 − 37', '333']],
    more: 'The same works for 99: 99 × 7 = 700 − 7 = 693.',
    why: '9 is 10 minus 1.',
    when: 'one number is 9', tip: '× 10, then once less', fam: '×', fit: x => x.op === '×' && has(x, 9),
    gen: () => { const n = R(12, 78); return Math.random() < 0.5 ? Q(`9 × ${n}`, 9 * n) : Q(`${n} × 9`, 9 * n); },
    way: x => { const n = rest(x, 9); return [[`${n} × 10`, n * 10], [`${n * 10} − ${n}`, n * 9, `once ${n} less`]]; },
  },
  {
    id: 'dbl', g: 0, name: 'Times 4 and 8', eg: '4 × 37', ans: '148',
    idea: 'Double it twice for × 4. Double it three times for × 8.',
    steps: [['Double 37', '74'], ['Double 74', '148']],
    more: '8 × 15: double three times. 30, 60, 120.',
    why: '4 is 2 × 2, and 8 is 2 × 2 × 2.',
    when: 'one number is 4 or 8', tip: 'Double, and double again', fam: '×', fit: x => x.op === '×' && has(x, 4, 8),
    gen: () => { if (Math.random() < 0.55) { const n = R(13, 75); return Q(`4 × ${n}`, 4 * n); } const n = R(12, 45); return Q(`8 × ${n}`, 8 * n); },
    way: x => { const n = rest(x, 4, 8); return (has(x, 8) ? [1, 2, 4] : [1, 2]).map(k => [`Double ${n * k}`, n * k * 2]); },
  },
  {
    id: 'round', g: 0, name: 'Round and fix', eg: '47 + 38', ans: '85',
    idea: 'Round one number to the next ten, then fix the small difference.',
    steps: [['47 + 40', '87'], ['You added 2 too many: 87 − 2', '85']],
    more: 'Minus works the same way: 83 − 29 = 83 − 30 + 1 = 54.',
    why: 'Tens are easy to add. The small fix is easy too.',
    when: 'a number is just under a ten, like 38 or 29', tip: 'Round up, then fix it', fam: '+', fit: x => x.n.length === 2 && (x.op === '+' ? both(x, () => true) && Math.max(x.a % 10, x.b % 10) > 6 : x.op === '−' && x.b % 10 > 6),
    gen: () => {
      if (Math.random() < 0.55) { const a = tryGen(() => R(23, 76), v => v % 10 > 1), b = R(1, 5) * 10 + pick([7, 8, 9]); return Q(`${a} + ${b}`, a + b); }
      const b = R(1, 5) * 10 + pick([8, 9]), a = R(b + 12, 99);
      return Q(`${a} − ${b}`, a - b);
    },
    way: x => {
      let { a, b } = x;
      if (x.op === '+' && a % 10 > b % 10) [a, b] = [b, a];
      const k = 10 - b % 10, s = x.op === '+' ? 1 : -1;
      return s > 0 ? [[`${a} + ${b + k}`, a + b + k, 'round up'], [`${a + b + k} − ${k}`, a + b, `${k} too many`]] : [[`${a} − ${b + k}`, a - b - k, 'round up'], [`${a - b - k} + ${k}`, a - b, `${k} too many taken`]];
    },
  },
  {
    id: 'ltr', g: 0, name: 'Big parts first', eg: '56 + 35', ans: '91',
    idea: 'Add the tens first, then the ones. Then put both together.',
    steps: [['50 + 30', '80'], ['6 + 5', '11'], ['80 + 11', '91']],
    more: 'With hundreds too: 240 + 350. 200 + 300 is 500, 40 + 50 is 90. Together 590.',
    why: 'After the first step you are already close to the answer.',
    when: 'you add, and no number is just under a ten', tip: 'The tens, then the ones', fam: '+', rest: true, fit: x => x.op === '+',
    gen: () => { const o = R(4, 6), p = R(10 - o, 6); return Math.random() < 0.7 ? (() => { const a = R(2, 8) * 10 + o, b = R(1, 8) * 10 + p; return Q(`${a} + ${b}`, a + b); })() : (() => { const a = R(1, 4) * 100 + R(3, 7) * 10, b = R(1, 4) * 100 + R(3, 7) * 10; return Q(`${a} + ${b}`, a + b); })(); },
    way: x => {
      const u = both(x, v => v >= 100) ? 100 : 10, A = x.a - x.a % u, B = x.b - x.b % u, c = x.a % u, d = x.b % u, S = A + B, s = c + d;
      return !s ? [[`${A} + ${B}`, S]] : [[`${A} + ${B}`, S, u === 10 ? 'the tens' : 'the hundreds'], ...(c && d ? [[`${c} + ${d}`, s, u === 10 ? 'the ones' : 'the rest']] : []), [`${S} + ${s}`, S + s]];
    },
  },
  {
    id: 'tens', g: 0, name: 'Look for tens', eg: '17 + 25 + 13', ans: '55',
    idea: 'Look for two numbers that make a round number. Add those two first.',
    steps: [['17 + 13', '30'], ['30 + 25', '55']],
    more: 'It works with four numbers too: 8 + 36 + 12 + 4. 8 and 12 is 20, 36 and 4 is 40. Together 60.',
    why: 'You may add in any order you like.',
    when: 'you add three numbers or more', tip: 'Find two that make a ten', fam: '+', fit: x => x.op === '+' && x.n.length > 2,
    gen: () => {
      const a = tryGen(() => R(11, 58), v => v % 10), b = R(1, 4) * 10 + 10 - a % 10, c = tryGen(() => R(12, 49), v => v % 10 && (v + a) % 10 && (v + b) % 10);
      return Q(pick([[a, c, b], [a, c, b], [c, a, b], [b, c, a], [a, b, c]]).join(' + '), a + b + c);
    },
    way: x => {
      const [i, j] = [[0, 1], [0, 2], [1, 2]].find(([i, j]) => (x.n[i] + x.n[j]) % 10 === 0) || [0, 1], k = 3 - i - j, s = x.n[i] + x.n[j];
      return [[`${x.n[i]} + ${x.n[j]}`, s, s % 10 ? '' : 'a round number'], [`${s} + ${x.n[k]}`, s + x.n[k]]];
    },
  },
  {
    id: 'zero', g: 0, name: 'Zeros last', eg: '30 × 14', ans: '420',
    idea: 'Leave the zeros away and multiply. Put them back at the end.',
    steps: [['3 × 14', '42'], ['Put the zero back: 42 × 10', '420']],
    more: 'Two zeros away, two zeros back: 40 × 60. 4 × 6 is 24, so 2400.',
    why: '30 is 3 × 10.',
    when: 'a number ends in 0', tip: 'Zeros away, and back at the end', fam: '×', fit: x => x.op === '×' && !both(x, v => v % 10 !== 0),
    gen: () => {
      const t = R(2, 9);
      if (Math.random() < 0.3) { const u = R(3, 9); return Q(`${t}0 × ${u}0`, t * u * 100); }
      const n = tryGen(() => R(12, t > 5 ? 19 : 34), v => v % 10 !== 0);
      return Math.random() < 0.5 ? Q(`${t}0 × ${n}`, t * n * 10) : Q(`${n} × ${t}0`, t * n * 10);
    },
    way: x => {
      const cut = v => { let z = 1; while (v % 10 === 0) { v /= 10; z *= 10; } return [v, z]; }, [a, y] = cut(x.a), [b, z] = cut(x.b);
      return [[`${a} × ${b}`, a * b, 'without the zeros'], [`${a * b} × ${y * z}`, x.a * x.b, y * z > 10 ? 'put the zeros back' : 'put the zero back']];
    },
  },
  {
    id: 'div5', g: 0, name: 'Divide by 5', eg: '135 ÷ 5', ans: '27',
    idea: 'Double the number, then divide by 10.',
    steps: [['135 × 2', '270'], ['270 ÷ 10', '27']],
    more: 'Good for 5 people and one bill: $85 doubled is $170, so $17 each.',
    why: '5 is half of 10, so you divide twice as much by 10.',
    when: 'you divide by 5', tip: 'Double it, then ÷ 10', fam: '÷', fit: x => x.op === '÷' && x.b === 5,
    gen: () => { const n = tryGen(() => R(11, 78), v => v % 10 !== 0); return Q(`${n * 5} ÷ 5`, n); },
    way: x => [[`Double ${x.a}`, x.a * 2], [`${x.a * 2} ÷ 10`, x.a / 5]],
  },
  {
    id: 'div4', g: 0, name: 'Divide by 4 and 8', eg: '132 ÷ 4', ans: '33',
    idea: 'Halve it twice for ÷ 4. Halve it three times for ÷ 8.',
    steps: [['Half of 132', '66'], ['Half of 66', '33']],
    more: '120 ÷ 8: halve three times. 60, 30, 15.',
    why: 'Halving twice makes 4 equal parts, three times makes 8.',
    when: 'you divide by 4 or 8', tip: 'Halve, and halve again', fam: '÷', fit: x => x.op === '÷' && [4, 8].includes(x.b),
    gen: () => { const d = Math.random() < 0.55 ? 4 : 8, n = tryGen(() => d === 4 ? R(13, 95) : R(12, 55), v => v % 10 !== 0); return Q(`${n * d} ÷ ${d}`, n); },
    way: x => (x.b === 8 ? [1, 2, 4] : [1, 2]).map(k => [`Half of ${x.a / k}`, x.a / k / 2]),
  },
  {
    id: 'x12', g: 0, name: 'Times 12', eg: '12 × 34', ans: '408',
    idea: 'Take the number ten times, then add it doubled.',
    steps: [['34 × 10', '340'], ['Double 34', '68'], ['340 + 68', '408']],
    more: '12 × 45: 450 and 90 makes 540. Good for months: $45 a month is $540 a year.',
    why: '12 is 10 plus 2.',
    when: 'one number is 12', tip: '× 10, plus double', fam: '×', fit: x => x.op === '×' && has(x, 12),
    gen: () => { const n = tryGen(() => R(13, 65), v => v % 10 !== 0); return Math.random() < 0.6 ? Q(`12 × ${n}`, 12 * n) : Q(`${n} × 12`, 12 * n); },
    way: x => { const n = rest(x, 12); return [[`${n} × 10`, n * 10], [`Double ${n}`, n * 2], [`${n * 10} + ${n * 2}`, n * 12]]; },
  },
  {
    id: 'x15', g: 0, name: 'Times 15', eg: '15 × 28', ans: '420',
    idea: 'Take the number ten times, then add half of that.',
    steps: [['28 × 10', '280'], ['Half of 280', '140'], ['280 + 140', '420']],
    more: 'Odd numbers work too: 15 × 7 is 70 and 35, so 105.',
    why: '15 is 10 plus half of 10.',
    when: 'one number is 15', tip: '× 10, plus half of that', fam: '×', fit: x => x.op === '×' && has(x, 15),
    gen: () => { const n = tryGen(() => R(12, 64), v => v % 10 !== 0); return Math.random() < 0.6 ? Q(`15 × ${n}`, 15 * n) : Q(`${n} × 15`, 15 * n); },
    way: x => { const n = rest(x, 15); return [[`${n} × 10`, n * 10], [`Half of ${n * 10}`, n * 5], [`${n * 10} + ${n * 5}`, n * 15]]; },
  },
  {
    id: 'check', g: 0, name: 'Can it be right?', eg: '34 × 27 = 608, 918 or 921?', sh: '34 × 27 = 921?', ans: '918',
    idea: 'You need no exact sum to catch a mistake. Look at the last digit, then at the size.',
    steps: [['4 × 7 is 28, so it ends in 8', '608 or 918'], ['30 × 30 is 900, so it is near 900', '918']],
    more: 'Do this with your own answers. It takes two seconds and catches most mistakes.',
    why: 'Only the ones make the last digit. The tens make the size.',
    when: 'you have an answer and want to be sure', tip: 'The last digit, then the size',
    gen: () => {
      const [a, b] = tryGen(() => [R(21, 79), R(21, 59)], ([a, b]) => { const e = Math.round(a / 10) * Math.round(b / 10) * 100; return a % 5 && b % 5 && Math.abs(e - a * b) < 0.06 * a * b; });
      const p = a * b, far = Math.random() < 0.5 ? p - Math.round(p * (0.3 + Math.random() * 0.12) / 10) * 10 : p + Math.round(p * (0.35 + Math.random() * 0.25) / 10) * 10;
      const near = tryGen(() => p + pick([-1, 1]) * R(2, 9), v => v % 10 !== p % 10);
      return choose(`${a} × ${b}`, p, [far, near]);
    },
    way: x => {
      const [a, b] = x.n, c = a % 10, d = b % 10, A = Math.round(a / 10) * 10, B = Math.round(b / 10) * 10;
      return [[`${c} × ${d}`, c * d, 'only the last digits'], [`${A} × ${B}`, A * B, 'rounded, for the size'], [`Ends in ${c * d % 10}, close to ${A * B}`, a * b]];
    },
  },
  {
    id: 'x11', g: 1, name: 'Times 11', eg: '11 × 43', ans: '473',
    idea: 'Keep the two digits and put their sum in the middle.',
    steps: [['4 + 3', '7'], ['4, then 7, then 3', '473']],
    more: 'Is the sum 10 or more? Carry the 1. 11 × 48: 4, 12, 8 makes 528.',
    why: '11 × 43 is 430 + 43.',
    when: 'one number is 11', tip: 'Their sum goes in the middle', fam: '×', fit: x => x.op === '×' && has(x, 11) && Number.isInteger(rest(x, 11)) && rest(x, 11) >= 10 && rest(x, 11) <= 99,
    gen: () => { const n = tryGen(() => R(12, 98), v => v % 10 !== 0); return Math.random() < 0.5 ? Q(`11 × ${n}`, 11 * n) : Q(`${n} × 11`, 11 * n); },
    way: x => { const n = rest(x, 11), t = Math.floor(n / 10), o = n % 10, s = t + o; return [[`${t} + ${o}`, s, s > 9 ? 'carry the 1' : 'this goes in the middle'], [`${s > 9 ? t + 1 : t}, then ${s % 10}, then ${o}`, n * 11]]; },
  },
  {
    id: 'x25', g: 1, name: 'Times 25', eg: '25 × 36', ans: '900',
    idea: 'Divide by 4, then make it a hundred times bigger.',
    steps: [['36 ÷ 4', '9'], ['9 × 100', '900']],
    more: 'To divide by 4, halve twice: 36, 18, 9. And 25 × 18: 18 ÷ 4 = 4.5, so 450.',
    why: '25 is a quarter of 100.',
    when: 'one number is 25', tip: '÷ 4, then × 100', fam: '×', fit: x => x.op === '×' && has(x, 25),
    gen: () => { const n = R(3, 48) * 2; return Q(`25 × ${n}`, 25 * n); },
    way: x => { const n = rest(x, 25); return [[`${n} ÷ 4`, n / 4, 'halve it twice'], [`${n / 4} × 100`, n * 25]]; },
  },
  {
    id: 'dh', g: 1, name: 'Double and halve', eg: '16 × 35', ans: '560',
    idea: 'Halve one number and double the other. The answer stays the same.',
    steps: [['Half of 16', '8'], ['Double 35', '70'], ['8 × 70', '560']],
    more: 'Do it again if it helps: 12 × 15 = 6 × 30 = 180.',
    why: 'Half as many groups, but each group is twice as big.',
    when: 'one number is even and the other ends in 5', tip: 'Halve one, double the other', fam: '×', fit: x => x.op === '×' && (x.a % 2 === 0 && x.b % 10 === 5 || x.b % 2 === 0 && x.a % 10 === 5),
    gen: () => { const e = R(3, 12) * 2, f = pick([15, 25, 35, 45, 55]); return Math.random() < 0.5 ? Q(`${e} × ${f}`, e * f) : Q(`${f} × ${e}`, e * f); },
    way: x => { const e = x.a % 2 ? x.b : x.a, f = x.a % 2 ? x.a : x.b; return [[`Half of ${e}`, e / 2], [`Double ${f}`, f * 2], [`${e / 2} × ${f * 2}`, e * f]]; },
  },
  {
    id: 'teen', g: 1, name: 'Teens × teens', eg: '13 × 14', ans: '182',
    idea: 'Add the ones of one number to the other number. That gives the tens. Then multiply both ones and add that too.',
    steps: [['13 + 4', '17'], ['17 tens', '170'], ['3 × 4', '12'], ['170 + 12', '182']],
    more: '17 × 15: 17 + 5 = 22, so 220. 7 × 5 = 35. Together 255.',
    why: '13 × 14 is 17 × 10 and 3 × 4.',
    when: 'both numbers are between 11 and 19', tip: 'Add the ones: that many tens', fam: '×', fit: x => x.op === '×' && both(x, v => v > 10 && v < 20),
    gen: () => { const a = R(12, 19), b = R(12, 19); return Q(`${a} × ${b}`, a * b); },
    way: ({ a, b }) => { const c = a % 10, d = b % 10; return [[`${a} + ${d}`, a + d], [`${a + d} × 10`, (a + d) * 10, 'that many tens'], [`${c} × ${d}`, c * d, 'the ones'], [`${(a + d) * 10} + ${c * d}`, a * b]]; },
  },
  {
    id: 'part', g: 1, name: 'Take it apart', eg: '34 × 27', ans: '918',
    idea: 'Split one number into tens and ones. Multiply by each part, then add.',
    steps: [['34 × 20', '680'], ['34 × 7', '238'], ['680 + 238', '918']],
    more: 'Split the one with the smaller digits: 46 × 12 = 460 + 92 = 552.',
    why: '27 rows are 20 rows and 7 more rows.',
    when: 'nothing easier fits', tip: 'Tens and ones, then add', fam: '×', rest: true, fit: x => x.op === '×',
    gen: () => { const a = tryGen(() => R(13, 48), v => v % 10 !== 0), b = tryGen(() => R(12, 34), v => v % 10 !== 0); return Q(`${a} × ${b}`, a * b); },
    way: ({ a, b }) => { const n = Math.max(a, b), k = Math.min(a, b), o = k % 10, t = k - o; return [[`${n} × ${t}`, n * t], ...(o > 1 ? [[`${n} × ${o}`, n * o]] : []), [`${n * t} + ${n * o}`, a * b]]; },
  },
  {
    id: 'x99', g: 1, name: 'Times 99 and 101', eg: '99 × 34', ans: '3366',
    idea: 'Multiply by 100. Then take the number away once for 99, or add it once for 101.',
    steps: [['34 × 100', '3400'], ['3400 − 34', '3366']],
    more: '98 is two less than 100: 98 × 15 is 1500 − 30 = 1470.',
    why: '99 is 100 minus 1, and 101 is 100 plus 1.',
    when: 'one number is 99 or 101', tip: '× 100, then once less or more', fam: '×', fit: x => x.op === '×' && has(x, 99, 101),
    gen: () => { const n = R(4, 88), k = pick([99, 99, 101]); return Math.random() < 0.6 ? Q(`${k} × ${n}`, k * n) : Q(`${n} × ${k}`, k * n); },
    way: x => { const n = rest(x, 99, 101); return [[`${n} × 100`, n * 100], has(x, 99) ? [`${n * 100} − ${n}`, n * 99, `once ${n} less`] : [`${n * 100} + ${n}`, n * 101, `once ${n} more`]]; },
  },
  {
    id: 'x19', g: 1, name: 'Next to a ten', eg: '19 × 14', ans: '266',
    idea: 'Use the round number next door. Then take one away, or add one more.',
    steps: [['20 × 14', '280'], ['280 − 14', '266']],
    more: 'Works for 31 too: 31 × 12 is 360 and 12 more, so 372.',
    why: '19 groups are 20 groups without one.',
    when: 'a number is right next to a ten, like 19 or 31', tip: 'The ten, then once less or more', fam: '×', fit: x => x.op === '×' && !both(x, v => !(v > 11 && v < 99 && [1, 9].includes(v % 10))),
    gen: () => { const k = R(2, 5) * 10 + pick([-1, -1, 1]), n = R(12, 18); return Math.random() < 0.6 ? Q(`${k} × ${n}`, k * n) : Q(`${n} × ${k}`, k * n); },
    way: x => {
      const near = v => v > 11 && [1, 9].includes(v % 10), k = near(x.a) ? x.a : x.b, n = near(x.a) ? x.b : x.a, t = Math.round(k / 10) * 10;
      return [[`${t} × ${n}`, t * n], k < t ? [`${t * n} − ${n}`, k * n, `once ${n} less`] : [`${t * n} + ${n}`, k * n, `once ${n} more`]];
    },
  },
  {
    id: 'div25', g: 1, name: 'Divide by 25', eg: '650 ÷ 25', ans: '26',
    idea: 'Take it four times, then divide by 100.',
    steps: [['650 × 4', '2600'], ['2600 ÷ 100', '26']],
    more: 'A quick look: every 100 holds four 25s. So 300 ÷ 25 is 3 × 4 = 12.',
    why: 'Four times 25 is 100.',
    when: 'you divide by 25', tip: '× 4, then ÷ 100', fam: '÷', fit: x => x.op === '÷' && x.b === 25,
    gen: () => { const n = tryGen(() => R(5, 48), v => v % 10 !== 0); return Q(`${n * 25} ÷ 25`, n); },
    way: x => [[`${x.a} × 4`, x.a * 4, 'double it twice'], [`${x.a * 4} ÷ 100`, x.a / 25]],
  },
  {
    id: 'divp', g: 1, name: 'Divide in two parts', eg: '168 ÷ 7', ans: '24',
    idea: 'Take out a big part that is easy to divide. Then divide the rest.',
    steps: [['140 ÷ 7', '20'], ['28 ÷ 7', '4'], ['20 + 4', '24']],
    more: '252 ÷ 6: 240 ÷ 6 is 40, and 12 ÷ 6 is 2. Together 42.',
    why: 'You may share in two rounds. Everyone gets the same in the end.',
    when: 'you divide by a number like 3, 6, 7 or 9', tip: 'A big easy part, then the rest', fam: '÷', rest: true, fit: x => x.op === '÷',
    gen: () => { const b = pick([3, 6, 6, 7, 7, 9, 9]), n = tryGen(() => R(13, 48), v => v % 10 !== 0); return Q(`${n * b} ÷ ${b}`, n); },
    way: ({ a, b }) => { const n = a / b, o = n % 10, t = n - o; return !t || !o ? [[`${a} ÷ ${b}`, n]] : [[`${t * b} ÷ ${b}`, t, 'the big easy part'], [`${o * b} ÷ ${b}`, o, 'the rest'], [`${t} + ${o}`, n]]; },
  },
  {
    id: 'gap', g: 1, name: 'Count up', eg: '100 − 37', ans: '63',
    idea: 'Do not take away. Count up from the small number to the big one.',
    steps: [['From 37 up to 40', '3'], ['From 40 up to 100', '60'], ['3 + 60', '63']],
    more: '1000 − 268: 2 up to 270, 30 up to 300, 700 up to 1000. That is 732.',
    why: 'A difference is the distance between two numbers.',
    when: 'you take away from a round number', tip: 'Go up from the small number', fam: '−', fit: x => x.op === '−',
    gen: () => {
      const base = pick([100, 100, 1000, 1000, 200, 500]);
      const n = tryGen(() => base === 100 ? R(11, 89) : base === 1000 ? R(101, 899) : base === 200 ? R(21, 179) : R(51, 449), v => v % 10 !== 0);
      return Q(`${base} − ${n}`, base - n);
    },
    way: ({ a, b }) => {
      const out = [], sum = []; let at = b;
      for (const u of [10, 100]) { const to = Math.min(a, Math.ceil(at / u) * u); if (to > at) { out.push([`From ${at} up to ${to}`, to - at]); sum.push(to - at); at = to; } }
      if (a > at) { out.push([`From ${at} up to ${a}`, a - at]); sum.push(a - at); }
      return sum.length > 1 ? [...out, [sum.join(' + '), a - b]] : out;
    },
  },
  {
    id: 'shift', g: 1, name: 'Move both numbers', eg: '83 − 47', ans: '36',
    idea: 'Make both numbers bigger by the same step, until the second one is round.',
    steps: [['47 + 3', '50'], ['83 + 3', '86'], ['86 − 50', '36']],
    more: 'Big numbers too: 432 − 198. Make both 2 bigger: 434 − 200 = 234.',
    why: 'When both numbers move by the same step, the distance between them stays the same.',
    when: 'the number you take away is just under a round one', tip: 'Both up by the same step', fam: '−', fit: x => x.op === '−' && x.b % 10 > 5,
    gen: () => {
      if (Math.random() < 0.35) { const b = R(1, 5) * 100 - R(2, 4), a = b + R(31, 340); return Q(`${a} − ${b}`, a - b); }
      const b = R(1, 6) * 10 + pick([6, 7, 8]), a = tryGen(() => R(b + 11, 99), v => v % 10 < b % 10);
      return Q(`${a} − ${b}`, a - b);
    },
    way: ({ a, b }) => { const u = b > 90 && b % 100 > 90 ? 100 : 10, k = u - b % u; return [[`${b} + ${k}`, b + k, 'now it is round'], [`${a} + ${k}`, a + k, 'the other one too'], [`${a + k} − ${b + k}`, a - b]]; },
  },
  {
    id: 'pct10', g: 1, name: 'Build from 10%', eg: '15% of 80', ans: '12',
    idea: 'Find 10% first. Then build the percent you need from it.',
    steps: [['10% of 80', '8'], ['5% is half of that', '4'], ['8 + 4', '12']],
    more: '20% is 10% twice. 30% is 10% three times. 5% is half of 10%.',
    why: '10% is just the number divided by 10.',
    when: 'the percent ends in 5 or 0', tip: '10% first, then build it', fam: '%', fit: x => x.op === '%' && x.a % 5 === 0,
    gen: () => { const p = pick([5, 15, 15, 20, 30, 35]), n = R(1, 15) * 20; return Q(`${p}% of ${n}`, p * n / 100); },
    way: ({ a: p, b: n }) => {
      const t = tidy(n / 10), k = Math.floor(p / 10), out = [[`10% of ${n}`, t]];
      if (k > 1) out.push([k === 2 ? `Double ${t}` : `${t} × ${k}`, tidy(t * k), `${k * 10}%`]);
      if (p % 10) out.push([`Half of ${t}`, tidy(t / 2), '5%']);
      return k && p % 10 ? [...out, [`${tidy(t * k)} + ${tidy(t / 2)}`, tidy(p * n / 100), `${p}%`]] : out;
    },
  },
  {
    id: 'pct1', g: 1, name: 'Build from 1%', eg: '7% of 300', ans: '21',
    idea: 'Find 1% first. Then multiply it by the percent you need.',
    steps: [['1% of 300', '3'], ['3 × 7', '21']],
    more: '9% is 10% without 1%. So 9% of 400 is 40 − 4 = 36.',
    why: '1% is just the number divided by 100.',
    when: 'the percent does not end in 5 or 0', tip: '1% first, then multiply', fam: '%', rest: true, fit: x => x.op === '%',
    gen: () => { const p = pick([2, 3, 4, 6, 7, 8, 9, 11, 12]), n = p % 2 ? R(2, 12) * 100 : R(3, 18) * 50; return Q(`${p}% of ${n}`, p * n / 100); },
    way: ({ a: p, b: n }) => [[`1% of ${n}`, tidy(n / 100)], [`${tidy(n / 100)} × ${p}`, tidy(p * n / 100), `${p}%`]],
  },
  {
    id: 'frpct', g: 1, name: 'Percents are parts', eg: '75% of 48', ans: '36',
    idea: '50% is a half. 25% is a quarter. 75% is three quarters.',
    steps: [['A quarter of 48', '12'], ['12 × 3', '36']],
    more: '20% is a fifth: 20% of 45 is 9. And 12.5% is an eighth: 12.5% of 80 is 10.',
    why: '25% means 25 out of 100. That is one of four equal parts.',
    when: 'the percent is 25, 50 or 75', tip: 'Halves and quarters', fam: '%', fit: x => x.op === '%' && [25, 50, 75].includes(x.a),
    gen: () => { const p = pick([25, 25, 75, 75, 75, 50]), n = p === 50 ? R(13, 70) * 2 : tryGen(() => R(4, 30), v => v !== 10) * 4; return Q(`${p}% of ${n}`, p * n / 100); },
    way: ({ a: p, b: n }) => p === 50 ? [[`Half of ${n}`, n / 2]] : p === 25 ? [[`Half of ${n}`, n / 2, '50%'], [`Half of ${n / 2}`, n / 4, '25%']] : [[`${n} ÷ 4`, n / 4, 'a quarter'], [`${n / 4} × 3`, n / 4 * 3, 'three quarters']],
  },
  {
    id: 'off', g: 1, name: 'Percent off', eg: '$80 with 30% off', ans: '$56',
    idea: 'Do not take away. Find the part you still pay.',
    steps: [['100% − 30%', '70%'], ['10% of 80', '8'], ['8 × 7', '56']],
    more: '20% off means you pay 80%. $60 with 20% off: 6 × 8 = $48.',
    why: '30% off leaves 70%.',
    when: 'something is on sale', tip: 'Find the part you still pay',
    gen: () => { const n = R(2, 15) * 10, p = pick([10, 20, 30, 40, 60]); return Q(`$${n} with ${p}% off`, n - n * p / 100, { pre: '$', expr: false }); },
    way: ({ a: n, b: p }) => [[`100 − ${p}`, 100 - p, `you pay ${100 - p}%`], [`10% of ${n}`, tidy(n / 10)], [`${tidy(n / 10)} × ${(100 - p) / 10}`, tidy(n - n * p / 100), `${100 - p}%`]],
  },
  {
    id: 'tip', g: 1, name: 'Tips', eg: '$60 bill, 15% tip. How much is the tip?', sh: '15% tip on $60', ans: '$9',
    idea: '10% is the bill with the point one place to the left. 5% is half of the 10%. 20% is twice the 10%.',
    steps: [['10% of 60', '6'], ['5% is half of that', '3'], ['6 + 3', '9']],
    more: '18% is 20% without 2%. On $50 that is 10 − 1 = $9.',
    why: 'You only divide by 10. The rest is halving and doubling.',
    when: 'you pay in a restaurant', tip: '10%, and half of it or twice',
    gen: () => {
      const p = pick([15, 15, 20, 20, 18]), n = p === 18 ? R(1, 4) * 50 : p === 15 ? R(2, 14) * 10 : tryGen(() => R(3, 24) * 5, v => v % 10);
      return Q(`$${n} bill, ${p}% tip. How much is the tip?`, p * n / 100, { pre: '$', expr: false });
    },
    way: ({ a: n, b: p }) => {
      const t = tidy(n / 10);
      if (p === 20) return [[`10% of ${n}`, t], [`Double ${t}`, tidy(t * 2), '20%']];
      if (p === 18) return [[`10% of ${n}`, t], [`Double ${t}`, tidy(t * 2), '20%'], [`2% of ${n}`, tidy(n / 50), '20% without the zero'], [`${tidy(t * 2)} − ${tidy(n / 50)}`, tidy(n * 0.18), '18%']];
      return [[`10% of ${n}`, t], [`Half of ${t}`, tidy(t / 2), '5%'], [`${t} + ${tidy(t / 2)}`, tidy(n * 0.15), '15%']];
    },
  },
  {
    id: 'sq5', g: 2, name: 'Squares ending in 5', eg: '65²', ans: '4225',
    idea: 'Take the number in front of the 5. Multiply it by the next number up, then write 25 after it.',
    steps: [['6 × 7', '42'], ['42, then 25', '4225']],
    more: '35²: 3 × 4 = 12, so 1225. 105²: 10 × 11 = 110, so 11025.',
    why: '65 × 65 is 60 × 70 + 25.',
    when: 'the number ends in 5', tip: 'Times the next one, then 25', fam: '²', fit: x => x.op === '²' && x.a % 10 === 5,
    gen: () => { const n = pick([15, 25, 35, 45, 55, 65, 75, 85, 95, 105, 115]); return Q(pw(n), n * n); },
    way: ({ a }) => { const t = (a - 5) / 10; return [[`${t} × ${t + 1}`, t * (t + 1), 'times the next number up'], glue(t * (t + 1), 25)]; },
  },
  {
    id: 'sqk', g: 2, name: 'Any square', eg: '23²', ans: '529',
    idea: 'Go to the nearest round number, and just as far the other way. Multiply those two, then add the step times itself.',
    steps: [['3 down and 3 up', '20 and 26'], ['20 × 26', '520'], ['3 × 3', '9'], ['520 + 9', '529']],
    more: '48²: 2 up and 2 down. 50 × 46 = 2300, plus 4 makes 2304.',
    why: '20 × 26 is 23 × 23 − 3 × 3.',
    when: 'a square does not end in 5 and is far from 50', tip: 'Same step down and up', fam: '²', rest: true, fit: x => x.op === '²',
    gen: () => { const n = R(2, 6) * 10 + pick([-4, -3, -2, -1, 1, 2, 3, 4]); return Q(pw(n), n * n); },
    way: ({ a }) => {
      const r = a % 10, k = r < 5 ? r : 10 - r, lo = a - k, hi = a + k;
      return !k ? [[`${a} × ${a}`, a * a]] : [[`${lo} × ${hi}`, lo * hi, `${k} down and ${k} up`], [`${k} × ${k}`, k * k, 'the step times itself'], [`${lo * hi} + ${k * k}`, a * a]];
    },
  },
  {
    id: 'sq50', g: 2, name: 'Squares near 50', eg: '47²', ans: '2209',
    idea: 'See how far it is from 50. Take that away from 25, or add it when the number is over 50. Then write the gap times itself, as two digits.',
    steps: [['The gap to 50', '3'], ['25 − 3', '22'], ['3 × 3, as two digits', '09'], ['22, then 09', '2209']],
    more: 'Over 50 you add: 54² has a gap of 4. 25 + 4 = 29 and 4 × 4 = 16, so 2916.',
    why: '47 × 47 is 44 × 50 + 3 × 3, and 44 × 50 is 22 hundreds.',
    when: 'the number is between 40 and 60', tip: 'The gap to 50, starting at 25', fam: '²', fit: x => x.op === '²' && x.a > 40 && x.a < 60,
    gen: () => { const n = tryGen(() => R(41, 59), v => v !== 50); return Q(pw(n), n * n); },
    way: ({ a }) => { const g = Math.abs(50 - a), h = a - 25; return [a < 50 ? [`25 − ${g}`, h, `${a} is ${g} under 50`] : [`25 + ${g}`, h, `${a} is ${g} over 50`], [`${g} × ${g}`, g * g, 'the gap times itself'], glue(h, g * g)]; },
  },
  {
    id: 'root', g: 2, name: 'Find the square root', eg: '√2809', ans: '53',
    idea: 'Find the tens first. Then the last digit leaves only one or two choices.',
    steps: [['50² = 2500, 60² = 3600', 'fifty-something'], ['The 9 at the end', '53 or 57'], ['2809 is closer to 2500', '53']],
    more: 'Ends in 1: 1 or 9. In 4: 2 or 8. In 6: 4 or 6. In 5: always 5.',
    why: 'Only 3 × 3 and 7 × 7 end in 9.',
    when: 'you look for a square root', tip: 'The tens, then the last digit',
    gen: () => { const n = tryGen(() => R(16, 79), v => v % 10 !== 0); return Q(`√${n * n}`, n); },
    way: ({ a }) => {
      const r = Math.round(Math.sqrt(a)), t = r - r % 10;
      return [[`${t} × ${t}`, t * t, 'too small'], [`${t + 10} × ${t + 10}`, (t + 10) ** 2, 'too big'], [`√${a}`, r, `it ends in ${{ 1: '1 or 9', 4: '2 or 8', 9: '3 or 7', 6: '4 or 6', 5: '5', 0: '0' }[a % 10]}${a % 5 ? `, and is nearer to ${(r % 10 < 5 ? t : t + 10) ** 2}` : ''}`]];
    },
  },
  {
    id: 'swap', g: 2, name: 'Swap the percent', eg: '16% of 25', ans: '4',
    idea: 'You may swap the two numbers. Pick the easy way round.',
    steps: [['Swap it', '25% of 16'], ['A quarter of 16', '4']],
    more: '48% of 50 = 50% of 48 = 24. 12% of 75 = 75% of 12 = 9.',
    why: 'Both ways are the two numbers multiplied, divided by 100.',
    when: 'the second number is 20, 25, 50 or 75', tip: 'Swap the two numbers', fam: '%', fit: x => x.op === '%' && [20, 25, 50, 75].includes(x.b),
    gen: () => {
      const [p, n] = pick([
        () => [pick([16, 24, 32, 36, 44, 48, 64, 72, 84, 88]), 25],
        () => [pick([14, 18, 22, 26, 34, 38, 42, 46, 54, 62, 68, 74, 86]), 50],
        () => [pick([12, 16, 24, 28, 32, 36, 44, 48, 64, 88]), 75],
        () => [pick([15, 35, 45, 55, 65, 85]), 20],
      ])();
      return Q(`${p}% of ${n}`, p * n / 100);
    },
    way: ({ a: p, b: n }) => {
      const s = `swap it: ${n}% of ${p}`;
      if (n === 50) return [[`Half of ${p}`, p / 2, s]];
      if (n === 20) return [[`10% of ${p}`, tidy(p / 10), s], [`Double ${tidy(p / 10)}`, tidy(p / 5)]];
      return n === 25 ? [[`Half of ${p}`, p / 2, s], [`Half of ${p / 2}`, p / 4]] : [[`${p} ÷ 4`, p / 4, s], [`${p / 4} × 3`, p / 4 * 3]];
    },
  },
  {
    id: 'twin', g: 2, name: 'Around a round number', eg: '48 × 52', ans: '2496',
    idea: 'Two numbers the same distance from a round number: square the middle, then take away the distance squared.',
    steps: [['The middle is 50, and 50 × 50', '2500'], ['The distance is 2, and 2 × 2', '4'], ['2500 − 4', '2496']],
    more: '19 × 21 = 400 − 1 = 399. 27 × 33 = 900 − 9 = 891.',
    why: '(50 − 2) × (50 + 2) is 50 × 50 − 2 × 2.',
    when: 'both are the same step away from a ten', tip: 'Square the middle, minus a bit', fam: '×', fit: x => x.op === '×' && (x.a + x.b) % 20 === 0 && x.a !== x.b && Math.abs(x.a - x.b) < 10,
    gen: () => { const n = R(2, 9) * 10, k = R(1, 3); return Math.random() < 0.5 ? Q(`${n - k} × ${n + k}`, n * n - k * k) : Q(`${n + k} × ${n - k}`, n * n - k * k); },
    way: ({ a, b }) => { const m = (a + b) / 2, d = Math.abs(a - b) / 2; return [[`${m} × ${m}`, m * m, 'the middle'], [`${d} × ${d}`, d * d, `both are ${d} away from ${m}`], [`${m * m} − ${d * d}`, a * b]]; },
  },
  {
    id: 'pal', g: 2, name: 'Ones that make ten', eg: '43 × 47', ans: '2021',
    idea: 'The tens are the same, and the ones make 10? Multiply the tens digit by the next number up. Then write the two ones multiplied, as two digits.',
    steps: [['4 × 5', '20'], ['3 × 7', '21'], ['20, then 21', '2021']],
    more: '62 × 68: 6 × 7 is 42 and 2 × 8 is 16, so 4216. With 1 and 9 write 09: 31 × 39 = 1209.',
    why: '43 × 47 is 40 × 50 + 3 × 7.',
    when: 'the tens are the same and the ones make 10', tip: 'Tens × next one, then the ones', fam: '×', fit: x => x.op === '×' && both(x, v => v > 10 && v < 100) && Math.floor(x.a / 10) === Math.floor(x.b / 10) && x.a % 10 + x.b % 10 === 10,
    gen: () => { const t = R(2, 9), o = tryGen(() => R(1, 9), v => v !== 5); return Q(`${t}${o} × ${t}${10 - o}`, (t * 10 + o) * (t * 10 + 10 - o)); },
    way: ({ a, b }) => { const t = Math.floor(a / 10), c = a % 10, d = b % 10; return [[`${t} × ${t + 1}`, t * (t + 1), 'the tens digit times the next one'], [`${c} × ${d}`, c * d, 'the ones'], glue(t * (t + 1), c * d)]; },
  },
  {
    id: 'near', g: 2, name: 'Just under 100', eg: '97 × 96', ans: '9312',
    idea: 'See how far each number is from 100. Take one gap away from the other number, then multiply the two gaps.',
    steps: [['The gaps to 100', '3 and 4'], ['97 − 4', '93'], ['3 × 4, as two digits', '12'], ['93, then 12', '9312']],
    more: 'Is the product of the gaps under 10? Write a 0 first. 98 × 97: 95, then 06, makes 9506.',
    why: '97 × 96 is 100 × 93 + 3 × 4.',
    when: 'both numbers are just under 100', tip: 'Use the two gaps to 100', fam: '×', fit: x => x.op === '×' && both(x, v => v > 90 && v < 100),
    gen: () => { const a = R(91, 99), b = R(91, 99); return Q(`${a} × ${b}`, a * b); },
    way: ({ a, b }) => { const c = 100 - a, d = 100 - b; return [[`${a} − ${d}`, a - d, `${b} is ${d} under 100`], [`${c} × ${d}`, c * d, 'the two gaps'], glue(a - d, c * d)]; },
  },
  {
    id: 'over', g: 2, name: 'Just over 100', eg: '103 × 104', ans: '10712',
    idea: 'Add what one number has over 100 to the other number. Then write the two extras multiplied, as two digits.',
    steps: [['103 + 4', '107'], ['3 × 4', '12'], ['107, then 12', '10712']],
    more: 'Under 10? Write a 0 first. 102 × 103: 105, then 06, makes 10506.',
    why: '103 × 104 is 100 × 107 + 3 × 4.',
    when: 'both numbers are just over 100', tip: 'Use the two extras over 100', fam: '×', fit: x => x.op === '×' && both(x, v => v > 100 && v < 113),
    gen: () => { const [a, b] = tryGen(() => [R(101, 112), R(101, 112)], ([a, b]) => (a - 100) * (b - 100) < 100); return Q(`${a} × ${b}`, a * b); },
    way: ({ a, b }) => { const c = a - 100, d = b - 100; return [[`${a} + ${d}`, a + d, `${b} is ${d} over 100`], [`${c} × ${d}`, c * d, 'the two extras'], glue(a + d, c * d)]; },
  },
  {
    id: 'avg', g: 2, name: 'Average by guessing', eg: 'Average of 48, 53, 52', sh: 'Avg of 48, 53, 52', ans: '51',
    idea: 'Guess a round middle. See how far each number is from it, and share those gaps.',
    steps: [['Guess 50. The gaps', '−2, +3, +2'], ['−2 + 3 + 2', '3'], ['3 ÷ 3 numbers', '1'], ['50 + 1', '51']],
    more: 'Average of 97, 104, 99: guess 100. The gaps are −3, +4, −1. Together 0, so it is 100.',
    why: 'Small gaps are easier to add than big numbers.',
    when: 'the numbers are close together', tip: 'Guess, then share the gaps',
    gen: () => {
      const m = R(3, 9) * 10, a = R(-6, 6), b = tryGen(() => R(-6, 6), v => v !== a), c = tryGen(() => R(-6, 6), v => v !== a && v !== b && (a + b + v) % 3 === 0);
      const f = a + b + c < 0 ? -1 : 1;                                                  // the round number just under the average is the good guess
      return Q(`Average of ${m + a * f}, ${m + b * f}, ${m + c * f}`, m + (a + b + c) * f / 3, { expr: false });
    },
    /* the guess is the round number just under the average, so what is shared is never below zero */
    way: ({ n }) => {
      const av = n.reduce((a, b) => a + b, 0) / n.length, g = Math.floor(av / 10) * 10, gaps = n.map(v => v - g), s = gaps.reduce((a, b) => a + b, 0);
      const line = gaps.map((v, i) => i ? `${v < 0 ? '−' : '+'} ${Math.abs(v)}` : v < 0 ? `−${-v}` : v).join(' ');
      return [[line, s, `guess ${g}: how far is each one from it?`], [`${s} ÷ ${n.length}`, s / n.length, 'share it'], [`${g} + ${s / n.length}`, av]];
    },
  },
  {
    id: 'updown', g: 2, name: 'Up, then down', eg: '$200 goes up 20%, then down 20%. Price now?', sh: '$200 +20% −20%', ans: '$192',
    idea: 'The same percent up and down does not bring you back. You lose that percent of itself.',
    steps: [['20% of 20%', '4%'], ['4% of 200', '8'], ['200 − 8', '192']],
    more: '10% up and down: 1% lower. 30%: 9% lower. 50%: 25% lower. Down first, then up? The same.',
    why: 'The way down starts from the higher price, so it takes more than the way up gave.',
    when: 'something goes up and down by the same percent', tip: 'Lose that percent of itself',
    gen: () => {
      const p = pick([10, 20, 20, 30, 50]), n = p === 50 ? R(1, 6) * 80 : R(1, 9) * 100, up = Math.random() < 0.6;
      return Q(`$${n} goes ${up ? 'up' : 'down'} ${p}%, then ${up ? 'down' : 'up'} ${p}%. Price now?`, n - n * p * p / 10000, { pre: '$', expr: false });
    },
    way: ({ a: n, b: p }) => { const l = p * p / 100, v = tidy(l * n / 100); return [[`${p}% of ${p}`, l, `so it ends ${l}% lower`], [`${l}% of ${n}`, v], [`${n} − ${v}`, tidy(n - v)]]; },
  },
  {
    id: 'nines', g: 2, name: 'The nine check', eg: '38 × 47 = 1686, 1786 or 1886?', sh: '38 × 47 = 1686?', ans: '1786',
    idea: 'Add the digits of a number until one digit is left. Do that with both numbers, multiply, and add the digits again. The right answer gives the same digit.',
    steps: [['38: 3 + 8 = 11, 1 + 1', '2'], ['47: 4 + 7 = 11, 1 + 1', '2'], ['2 × 2', '4'], ['1786: 22, then 2 + 2 = 4', '1786']],
    more: 'It cannot see two digits that changed places, like 1876. So look at the size too.',
    why: 'The digits added up show what is left when you divide by 9.',
    when: 'two answers look right and you must be sure', tip: 'Add the digits, then compare',
    gen: () => {
      const [a, b] = tryGen(() => [R(23, 78), R(23, 78)], ([a, b]) => a % 10 && b % 10 && a !== b && a * b > 1000), p = a * b;
      const [c, d] = tryGen(() => [pick([-200, -100, -20, -10, 10, 20, 100, 200]), pick([-200, -100, -20, -10, 10, 20, 100, 200])], ([c, d]) => c !== d);
      return choose(`${a} × ${b}`, p, [p + c, p + d]);
    },
    way: x => {
      const [a, b] = x.n, c = root9(a), d = root9(b), r = root9(c * d);
      return [digitSum(a, `the digits of ${a}`), digitSum(b, `the digits of ${b}`), c * d > 9 ? digitSum(c * d, 'the answer gives this too', `${c} × ${d} = ${c * d}`) : [`${c} × ${d}`, c * d, 'the answer gives this too'], [`The one that gives ${r}`, a * b, 'add the digits of all three']];
    },
  },
  {
    id: 'fof', g: 3, name: 'Fraction of a number', eg: '2/3 of 36', ans: '24',
    idea: 'Divide by the bottom number. Then multiply by the top number.',
    steps: [['36 ÷ 3', '12'], ['12 × 2', '24']],
    more: 'The bottom says how many equal parts there are. The top says how many you take. 2/5 of 35 is 7 × 2 = 14.',
    why: 'One third of 36 is 12. Two thirds are twice as much.',
    when: 'you need a part like 2/3 or 3/5', tip: 'Bottom divides, top multiplies',
    gen: () => { const [n, d] = pick(FRACS), k = tryGen(() => R(2, 12), v => v !== 10); return Q(`${fr(n, d)} of ${d * k}`, n * k); },
    way: ({ n: [n, d, v] }) => [[`${v} ÷ ${d}`, v / d, `one ${nthOf(d)}`], ...(n > 1 ? [[`${v / d} × ${n}`, v / d * n, `${n} of them`]] : [])],
  },
  {
    id: 'fhalf', g: 3, name: 'Half and half again', eg: '3/4 of 92', ans: '69',
    idea: 'A quarter is half of the half. Three quarters is the half and the quarter together.',
    steps: [['Half of 92', '46'], ['Half of 46', '23'], ['46 + 23', '69']],
    more: 'For an eighth, halve three times: 1/8 of 120 goes 60, 30, 15.',
    why: 'Cut a half in two and you get two quarters.',
    when: 'the bottom number is 4 or 8', tip: 'Halve, and halve again',
    gen: () => {
      const [n, d] = pick([[3, 4], [3, 4], [1, 4], [1, 8]]), v = d * (d === 8 ? R(3, 30) : tryGen(() => R(6, 70), k => k % 5));
      return Q(`${fr(n, d)} of ${v}`, n * v / d);
    },
    way: ({ n: [n, d, v] }) => d === 8 ? [[`Half of ${v}`, v / 2], [`Half of ${v / 2}`, v / 4, 'a quarter'], [`Half of ${v / 4}`, v / 8, 'an eighth']]
      : n === 1 ? [[`Half of ${v}`, v / 2], [`Half of ${v / 2}`, v / 4, 'a quarter']]
      : [[`Half of ${v}`, v / 2], [`Half of ${v / 2}`, v / 4, 'a quarter'], [`${v / 2} + ${v / 4}`, v / 4 * 3, 'half and quarter']],
  },
  {
    id: 'fpct', g: 3, name: 'Fractions as percents', eg: '3/5 as a percent', ans: '60',
    idea: 'Find what one part is in percent. Then count the parts.',
    steps: [['100 ÷ 5', '20'], ['20 × 3', '60']],
    more: 'Worth knowing by heart: a fifth is 20%, an eighth is 12.5%, a twentieth is 5%. So 7/20 is 5 × 7 = 35%.',
    why: 'The whole is 100%. One fifth of 100 is 20.',
    when: 'you want a fraction as a percent', tip: 'One part of 100, then count',
    gen: () => { const [n, d] = pick(PCT_FRACS); return Q(`${fr(n, d)} as a percent`, n / d * 100, { expr: false, suf: '%' }); },
    way: ({ n: [n, d] }) => [[`100 ÷ ${d}`, tidy(100 / d), `one ${nthOf(d)}`], ...(n > 1 ? [[`${tidy(100 / d)} × ${n}`, tidy(100 / d * n), `${n} of them`]] : [])],
  },
  {
    id: 'fwhole', g: 3, name: 'Back to the whole', eg: '3/4 of a number is 36. What is the number?', sh: 'The whole, if 3/4 is 36', ans: '48',
    idea: 'Divide by the top number to find one part. Then multiply by the bottom number.',
    steps: [['36 ÷ 3', '12'], ['12 × 4', '48']],
    more: 'It is the same for percents. 20% of a number is 9? 20% is a fifth, so the number is 9 × 5 = 45.',
    why: 'Three quarters are 36, so one quarter is 12. The whole has four quarters.',
    when: 'you know a part and want the whole', tip: 'Top divides, bottom multiplies',
    gen: () => { const [n, d] = pick(FRACS), k = tryGen(() => R(2, 12), v => v !== 10); return Q(`${fr(n, d)} of a number is ${n * k}. What is the number?`, d * k, { expr: false }); },
    way: ({ n: [n, d, p] }) => [[`${p} ÷ ${n}`, p / n, `one ${nthOf(d)}`], [`${p / n} × ${d}`, p / n * d, 'the whole']],
  },
  {
    id: 'miles', g: 4, name: 'Miles and km', eg: 'About how many km is 50 miles?', sh: '50 miles in km', ans: '80',
    idea: 'Take the number, half of it and a tenth of it. Add the three.',
    steps: [['Half of 50', '25'], ['A tenth of 50', '5'], ['50 + 25 + 5', '80']],
    more: 'Back to miles: add half of the number and a tenth of it. 80 km is 40 + 8 = about 48 miles. The exact answer is a bit more.',
    why: 'One mile is about 1.6 km. That is the number once, half of it and a tenth of it.',
    when: 'a road sign is in the other unit', tip: 'Add half, add a tenth',
    gen: () => { const n = R(2, 30) * 10; return pick([0, 0, 1]) ? Q(`About how many miles is ${n} km?`, n * 6 / 10, { expr: false }) : Q(`About how many km is ${n} miles?`, n * 16 / 10, { expr: false }); },
    way: ({ t, a: n }) => /miles is/.test(t)
      ? [[`Half of ${n}`, n / 2], [`A tenth of ${n}`, n / 10], [`${n / 2} + ${n / 10}`, n * 6 / 10, 'about 0.6 times']]
      : [[`Half of ${n}`, n / 2], [`A tenth of ${n}`, n / 10], [`${n} + ${n / 2} + ${n / 10}`, n * 16 / 10, 'about 1.6 times']],
  },
  {
    id: 'temp', g: 4, name: 'Fahrenheit and Celsius', eg: '20°C in °F', ans: '68',
    idea: 'To °F: double it, take a tenth of that off, then add 32.',
    steps: [['Double 20', '40'], ['A tenth of 40', '4'], ['40 − 4 + 32', '68']],
    more: 'Back to °C: take 32 off, divide by 9, times 5. 86°F: 54 ÷ 9 = 6, and 6 × 5 = 30°C. In a hurry? Take 30 off and halve.',
    why: 'One degree Celsius is 1.8 degrees Fahrenheit. And 0°C is 32°F.',
    when: 'the weather is in the other scale', tip: 'Double, a tenth off, add 32',
    gen: () => { const k = R(1, 10); return pick([0, 0, 1]) ? Q(`${32 + 9 * k}°F in °C`, 5 * k, { expr: false, suf: '°C' }) : Q(`${5 * k}°C in °F`, 32 + 9 * k, { expr: false, suf: '°F' }); },
    way: ({ t, a: v }) => /°F in/.test(t)
      ? [[`${v} − 32`, v - 32], [`${v - 32} ÷ 9`, (v - 32) / 9], [`${(v - 32) / 9} × 5`, (v - 32) / 9 * 5, '°C']]
      : [[`Double ${v}`, v * 2], [`A tenth of ${v * 2}`, v / 5], [`${v * 2} − ${v / 5} + 32`, v * 9 / 5 + 32, '°F']],
  },
  {
    id: 'lbs', g: 4, name: 'Pounds and kilos', eg: 'About how many pounds is 70 kg?', sh: '70 kg in pounds', ans: '154',
    idea: 'To pounds: double it, then add a tenth of that.',
    steps: [['Double 70', '140'], ['A tenth of 140', '14'], ['140 + 14', '154']],
    more: 'Back to kilos: halve it, then take a tenth of that off. 160 pounds is 80 − 8 = about 72 kg.',
    why: 'One kilo is about 2.2 pounds. That is double, and a tenth of the double.',
    when: 'a weight is in the other unit', tip: 'Double, add a tenth',
    gen: () => pick([0, 0, 1]) ? (n => Q(`About how many kg is ${n} pounds?`, n * 45 / 100, { expr: false }))(R(2, 15) * 20) : (n => Q(`About how many pounds is ${n} kg?`, n * 22 / 10, { expr: false }))(R(2, 24) * 5),
    way: ({ t, a: n }) => /kg is/.test(t)
      ? [[`Half of ${n}`, n / 2], [`A tenth of ${n / 2}`, n / 20], [`${n / 2} − ${n / 20}`, n * 45 / 100, 'about 0.45 times']]
      : [[`Double ${n}`, n * 2], [`A tenth of ${n * 2}`, n / 5], [`${n * 2} + ${n / 5}`, n * 22 / 10, 'about 2.2 times']],
  },
  {
    id: 'h24', g: 4, name: 'The 24-hour clock', eg: '19:00 on a 12-hour clock: which hour?', sh: '19:00 on a 12-hour clock', ans: '7',
    idea: 'After 12, take 2 off the hour. Then take 10 off.',
    steps: [['19 − 2', '17'], ['17 − 10', '7']],
    more: 'The other way: for pm, add 2 and then add 10. 8 pm is 8 + 2 = 10, then 20:00.',
    why: 'The afternoon starts counting again after 12. Taking 12 off is the same as 2 off, then 10 off.',
    when: 'a ticket or a screen shows 24-hour time', tip: 'Take 2 off, then 10',
    gen: () => { const m = pick(['00', '10', '15', '20', '30', '40', '45', '50']); return pick([0, 0, 1]) ? (h => Q(`${h}:${m} pm on a 24-hour clock: which hour?`, h + 12, { expr: false }))(R(1, 11)) : (h => Q(`${h}:${m} on a 12-hour clock: which hour?`, h - 12, { expr: false }))(R(13, 23)); },
    way: ({ t, a: h }) => / pm /.test(t) ? [[`${h} + 2`, h + 2], [`${h + 2} + 10`, h + 12, 'the hour']] : [[`${h} − 2`, h - 2], [`${h - 2} − 10`, h - 12, 'pm']],
  },
];
const trickOf = id => TRICKS.find(t => t.id === id);
const trickLearned = id => Store.markOf('t:' + id) >= TRICK_PASS;
const tricksLearned = () => TRICKS.filter(t => trickLearned(t.id)).length;

/* how a sum is worked out: a question of a trick goes the way of that trick, every other one the usual way */
const howOf = q => { const T = q.tr && trickOf(q.tr); return T ? T.way(sumOf(q)) : explain(q); };

/* which trick helps with which level (by level name) */
const LEVEL_TRICK = {
  'Tables 2 · 5 · 10': 'x5', 'Tables 3 · 4': 'dbl', 'Tables 6 to 9': 'x9', 'Divide by 2 · 5 · 10': 'div5', 'Carry the one': 'round', 'Borrow': 'round', 'Two-digit sums': 'ltr', 'Tens': 'ltr', 'Times 10 and 100': 'zero', 'Easy percents': 'frpct', 'Half, third, quarter': 'fof',
  'Quick sums': 'round', 'Quick minus': 'round', 'Hundreds plus': 'ltr', 'Two digits × one': 'part', 'Hundreds minus': 'gap', 'Division': 'divp', 'Times 5 and 11': 'x11', '10 · 20 · 5 percent': 'pct10', '25 · 50 · 75 percent': 'frpct', 'More percents': 'pct10', 'Sale prices': 'off', 'Averages': 'avg', 'Fractions of': 'fof',
  'Long division': 'divp', 'Big sums': 'ltr', 'Bigger times': 'part', 'Divide by two digits': 'divp', 'Powers and roots': 'root', 'Teens × teens': 'teen', 'Squares to 25': 'sqk', 'Any percent': 'pct10', 'Tricky percents': 'pct10', 'Big minus': 'shift',
  'Two digits × two digits': 'part', 'Monster multiply': 'part', 'Squares to 60': 'sqk', 'Square roots': 'root', 'Big roots': 'root', 'Big times': 'part', 'Big division': 'divp',
};
/* levels where every sum has its own trick: they point to "Which way is easiest?" */
const MIXED_LEVELS = ['Shortcuts', 'Smart products', 'Friendly giants'];

/* ---------- which way is easiest? ---------- */
/* does a trick that does not fit look as if it could? Those make the best wrong buttons */
const LOOKS = (() => {
  const some = (x, ok) => ok(x.a) || ok(x.b), by = (...ks) => x => some(x, v => ks.some(k => v !== k && (Math.abs(v - k) <= Math.max(1, k * 0.12) || (v > 10 && v % 10 === k % 10))));
  return {
    x5: by(5), x9: by(9), dbl: by(4, 8), x12: by(12), x15: by(15), x11: x => by(11)(x) || some(x, v => v > 11 && v % 11 === 0), x25: by(25), x99: x => some(x, v => v > 85), zero: x => some(x, v => v > 15 && [1, 9].includes(v % 10)),
    dh: x => some(x, v => v % 10 === 5) || both(x, v => v % 2 === 0), teen: x => some(x, v => v > 10 && v < 20), x19: x => some(x, v => v > 15 && [2, 8].includes(v % 10)), twin: x => Math.abs(x.a - x.b) < 13 && some(x, v => v > 12),
    pal: x => both(x, v => v > 10) && (Math.floor(x.a / 10) === Math.floor(x.b / 10) || x.a % 10 + x.b % 10 === 10), near: x => some(x, v => v > 80), over: x => some(x, v => v > 95), sq50: x => x.a > 34 && x.a < 66,
  };
})();
const Ways = {
  N: 8, MIN: 11,                                                                         // 8 sums a round; at least 11 tricks to choose from
  all: TRICKS.filter(t => t.fam && t.fam !== '−'),                                       // for minus the tricks are equally good, so there is nothing to pick
  /* the tricks that can be the answer: the learned ones, and from the easy end as many as are missing */
  pool() {
    const mine = this.all.filter(t => trickLearned(t.id)), more = this.all.filter(t => !mine.includes(t));
    return [...mine, ...more.slice(0, Math.max(0, this.MIN - mine.length))];
  },
  /* one sum for this trick with two other tricks next to it, or null. Another trick that fits just as well is never on a button */
  ask(T, pool) {
    const fam = this.all.filter(t => t.fam === T.fam && t !== T);
    for (let i = 0; i < 80; i++) {
      const q = T.gen(), x = sumOf(q);
      if (!T.fit(x) || (T.fam === '+' && x.op !== '+') || (T.rest && fam.some(t => t.fit(x)))) continue;                    // the long way is only right when nothing shorter fits
      const no = shuffle(fam.filter(t => !t.rest && !t.fit(x))), slow = fam.filter(t => t.rest && !T.rest);
      const good = t => (LOOKS[t.id] && LOOKS[t.id](x) ? 2 : 0) + pool.includes(t);       // the ones that look right come first, then the ones the player knows
      no.sort((a, b) => good(b) - good(a));
      const others = (slow.length && (no.length < 2 || Math.random() < 0.6) ? [slow[0], ...no] : no).slice(0, 2);
      if (others.length < 2) continue;
      q.tr = T.id;
      return { q, id: T.id, opts: shuffle([T.id, ...others.map(t => t.id)]) };
    }
    return null;
  },
  /* a round: as many different tricks as there are, no sum twice */
  set(n = this.N) {
    const pool = this.pool(), out = []; let bag = [], guard = 0;
    while (out.length < n && guard++ < 200) {
      if (!bag.length) bag = shuffle(pool.slice());
      const w = this.ask(bag.pop(), pool);
      if (w && !out.some(o => o.q.t === w.q.t)) out.push(w);
    }
    return out;
  },
  /* what to say after a pick */
  say(w, id) {
    const T = trickOf(w.id), P = trickOf(id), here = `<b>${T.name}</b> fits here: ${T.when}.`;
    return id === w.id ? `Yes. ${here}` : `${P.rest ? 'That works too, but it takes longer.' : `<b>${P.name}</b> is for when ${P.when}.`} ${here}`;
  },
};
