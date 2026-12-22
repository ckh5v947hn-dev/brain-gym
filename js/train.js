'use strict';
/* Training extras with no screen code (so they can be tested on their own):
   math tricks, today's workout, the warm-up, and badges. */


/* ---------- tricks: 16 shortcuts, each with a lesson and its own practice questions ---------- */
const TRICK_GROUPS = [
  { name: 'Starter', color: '#3ddc97' },
  { name: 'Clever', color: '#4da3ff' },
  { name: 'Pro', color: '#ffb84d' },
];
const TRICK_N = 8, TRICK_PASS = 7;       // 8 practice questions, 7 right = learned

const TRICKS = [
  {
    id: 'x5', g: 0, name: 'Times 5', eg: '46 × 5', ans: '230',
    idea: 'Halve the number, then make it ten times bigger.',
    steps: [['Half of 46', '23'], ['23 × 10', '230']],
    more: 'Odd number? Half of 47 is 23.5, so 47 × 5 = 235.',
    why: '5 is half of 10.',
    gen: () => { const n = tryGen(() => R(12, 98), v => v % 10 !== 0); return Q(`${n} × 5`, n * 5); },
  },
  {
    id: 'x9', g: 0, name: 'Times 9', eg: '9 × 37', ans: '333',
    idea: 'Multiply by 10, then take the number away once.',
    steps: [['37 × 10', '370'], ['370 − 37', '333']],
    more: 'The same works for 99: 99 × 7 = 700 − 7 = 693.',
    why: '9 is 10 minus 1.',
    gen: () => { const n = R(12, 78); return Math.random() < 0.5 ? Q(`9 × ${n}`, 9 * n) : Q(`${n} × 9`, 9 * n); },
  },
  {
    id: 'dbl', g: 0, name: 'Times 4 and 8', eg: '4 × 37', ans: '148',
    idea: 'Double it twice for × 4. Double it three times for × 8.',
    steps: [['Double 37', '74'], ['Double 74', '148']],
    more: '8 × 15: double three times. 30, 60, 120.',
    why: '4 is 2 × 2, and 8 is 2 × 2 × 2.',
    gen: () => { if (Math.random() < 0.55) { const n = R(13, 75); return Q(`4 × ${n}`, 4 * n); } const n = R(12, 45); return Q(`8 × ${n}`, 8 * n); },
  },
  {
    id: 'round', g: 0, name: 'Round and fix', eg: '47 + 38', ans: '85',
    idea: 'Round one number to the next ten, then fix the small difference.',
    steps: [['47 + 40', '87'], ['You added 2 too many: 87 − 2', '85']],
    more: 'Minus works the same way: 83 − 29 = 83 − 30 + 1 = 54.',
    why: 'Tens are easy to add. The small fix is easy too.',
    gen: () => {
      if (Math.random() < 0.55) { const a = R(23, 76), b = R(1, 5) * 10 + pick([7, 8, 9]); return Q(`${a} + ${b}`, a + b); }
      const b = R(1, 5) * 10 + pick([8, 9]), a = R(b + 12, 99);
      return Q(`${a} − ${b}`, a - b);
    },
  },
  {
    id: 'div5', g: 0, name: 'Divide by 5', eg: '135 ÷ 5', ans: '27',
    idea: 'Double the number, then divide by 10.',
    steps: [['135 × 2', '270'], ['270 ÷ 10', '27']],
    more: 'Good for sharing a bill by 5: $85 is 170 ÷ 10 = $17 each.',
    why: '5 is half of 10, so you divide twice as much by 10.',
    gen: () => { const n = tryGen(() => R(11, 78), v => v % 10 !== 0); return Q(`${n * 5} ÷ 5`, n); },
  },
  {
    id: 'x11', g: 1, name: 'Times 11', eg: '11 × 43', ans: '473',
    idea: 'Keep the two digits and put their sum in the middle.',
    steps: [['4 + 3', '7'], ['4, then 7, then 3', '473']],
    more: 'Is the sum 10 or more? Carry the 1. 11 × 48: 4, 12, 8 makes 528.',
    why: '11 × 43 is 430 + 43.',
    gen: () => { const n = tryGen(() => R(12, 98), v => v % 10 !== 0); return Math.random() < 0.5 ? Q(`11 × ${n}`, 11 * n) : Q(`${n} × 11`, 11 * n); },
  },
  {
    id: 'x25', g: 1, name: 'Times 25', eg: '25 × 36', ans: '900',
    idea: 'Divide by 4, then make it a hundred times bigger.',
    steps: [['36 ÷ 4', '9'], ['9 × 100', '900']],
    more: 'To divide by 4, halve twice: 36, 18, 9. And 25 × 18: 18 ÷ 4 = 4.5, so 450.',
    why: '25 is a quarter of 100.',
    gen: () => { const n = R(3, 48) * 2; return Q(`25 × ${n}`, 25 * n); },
  },
  {
    id: 'dh', g: 1, name: 'Double and halve', eg: '16 × 35', ans: '560',
    idea: 'Halve one number and double the other. The answer stays the same.',
    steps: [['Half of 16', '8'], ['Double 35', '70'], ['8 × 70', '560']],
    more: 'Do it again if it helps: 12 × 15 = 6 × 30 = 180.',
    why: 'Half as many groups, but each group is twice as big.',
    gen: () => { const e = R(3, 12) * 2, f = pick([15, 25, 35, 45, 55]); return Math.random() < 0.5 ? Q(`${e} × ${f}`, e * f) : Q(`${f} × ${e}`, e * f); },
  },
  {
    id: 'teen', g: 1, name: 'Teens × teens', eg: '13 × 14', ans: '182',
    idea: 'Add the ones of one number to the other number. That many tens. Then multiply the ones and add them.',
    steps: [['13 + 4', '17'], ['17 tens', '170'], ['3 × 4', '12'], ['170 + 12', '182']],
    more: '17 × 15: 17 + 5 = 22, so 220. 7 × 5 = 35. Together 255.',
    why: '13 × 14 is 17 × 10 and 3 × 4.',
    gen: () => { const a = R(12, 19), b = R(12, 19); return Q(`${a} × ${b}`, a * b); },
  },
  {
    id: 'part', g: 1, name: 'Take it apart', eg: '34 × 27', ans: '918',
    idea: 'Split one number into tens and ones. Multiply by each part, then add.',
    steps: [['34 × 20', '680'], ['34 × 7', '238'], ['680 + 238', '918']],
    more: 'Split the one with the smaller digits: 46 × 12 = 460 + 92 = 552.',
    why: '27 rows are 20 rows and 7 more rows.',
    gen: () => { const a = tryGen(() => R(13, 48), v => v % 10 !== 0), b = tryGen(() => R(12, 34), v => v % 10 !== 0); return Q(`${a} × ${b}`, a * b); },
  },
  {
    id: 'gap', g: 1, name: 'Count up', eg: '100 − 37', ans: '63',
    idea: 'Do not take away. Count up from the small number to the big one.',
    steps: [['From 37 up to 40', '3'], ['From 40 up to 100', '60'], ['3 + 60', '63']],
    more: '1000 − 268: 2 up to 270, 30 up to 300, 700 up to 1000. That is 732.',
    why: 'A difference is the distance between two numbers.',
    gen: () => {
      const base = pick([100, 100, 1000, 1000, 200, 500]);
      const n = tryGen(() => base === 100 ? R(11, 89) : base === 1000 ? R(101, 899) : base === 200 ? R(21, 179) : R(51, 449), v => v % 10 !== 0);
      return Q(`${base} − ${n}`, base - n);
    },
  },
  {
    id: 'pct10', g: 1, name: 'Build from 10%', eg: '15% of 80', ans: '12',
    idea: 'Find 10% first. Then build the percent you need from it.',
    steps: [['10% of 80', '8'], ['5% is half of that', '4'], ['8 + 4', '12']],
    more: '20% is 10% twice. 30% is 10% three times. 5% is half of 10%.',
    why: '10% is just the number divided by 10.',
    gen: () => { const p = pick([5, 15, 15, 20, 30, 35]), n = R(1, 15) * 20; return Q(`${p}% of ${n}`, p * n / 100); },
  },
  {
    id: 'off', g: 1, name: 'Percent off', eg: '$80 with 30% off', ans: '$56',
    idea: 'Do not take away. Find the part you still pay.',
    steps: [['100% − 30%', '70%'], ['10% of 80', '8'], ['8 × 7', '56']],
    more: '20% off means you pay 80%. $60 with 20% off: 6 × 8 = $48.',
    why: '30% off leaves 70%.',
    gen: () => { const n = R(2, 15) * 10, p = pick([10, 20, 30, 40, 60]); return Q(`$${n} with ${p}% off`, n - n * p / 100, { pre: '$', expr: false }); },
  },
  {
    id: 'sq5', g: 2, name: 'Squares ending in 5', eg: '65²', ans: '4225',
    idea: 'Take the number in front of the 5. Multiply it by the next number up, then write 25 after it.',
    steps: [['6 × 7', '42'], ['42, then 25', '4225']],
    more: '35²: 3 × 4 = 12, so 1225. 105²: 10 × 11 = 110, so 11025.',
    why: '65 × 65 is 60 × 70 + 25.',
    gen: () => { const n = pick([15, 25, 35, 45, 55, 65, 75, 85, 95, 105, 115]); return Q(pw(n), n * n); },
  },
  {
    id: 'sqk', g: 2, name: 'Any square', eg: '23²', ans: '529',
    idea: 'Go to the nearest round number, and just as far the other way. Multiply those two, then add the step times itself.',
    steps: [['3 down and 3 up', '20 and 26'], ['20 × 26', '520'], ['3 × 3', '9'], ['520 + 9', '529']],
    more: '48²: 2 up and 2 down. 50 × 46 = 2300, plus 4 makes 2304.',
    why: '20 × 26 is 23 × 23 − 3 × 3.',
    gen: () => { const n = R(2, 6) * 10 + pick([-4, -3, -2, -1, 1, 2, 3, 4]); return Q(pw(n), n * n); },
  },
  {
    id: 'root', g: 2, name: 'Find the square root', eg: '√2809', ans: '53',
    idea: 'Find the tens first. Then the last digit leaves only one or two choices.',
    steps: [['50² = 2500, 60² = 3600', 'fifty-something'], ['The 9 at the end', '53 or 57'], ['2809 is closer to 2500', '53']],
    more: 'Ends in 1: 1 or 9. In 4: 2 or 8. In 6: 4 or 6. In 5: always 5.',
    why: 'Only 3 × 3 and 7 × 7 end in 9.',
    gen: () => { const n = tryGen(() => R(16, 79), v => v % 10 !== 0); return Q(`√${n * n}`, n); },
  },
  {
    id: 'swap', g: 2, name: 'Swap the percent', eg: '16% of 25', ans: '4',
    idea: 'You may swap the two numbers. Pick the easy way round.',
    steps: [['Swap it', '25% of 16'], ['A quarter of 16', '4']],
    more: '48% of 50 = 50% of 48 = 24. 12% of 75 = 75% of 12 = 9.',
    why: 'Both ways are the two numbers multiplied, divided by 100.',
    gen: () => {
      const [p, n] = pick([
        () => [pick([16, 24, 32, 36, 44, 48, 64, 72, 84, 88]), 25],
        () => [pick([14, 18, 22, 26, 34, 38, 42, 46, 54, 62, 68, 74, 86]), 50],
        () => [pick([12, 16, 24, 28, 32, 36, 44, 48, 64, 88]), 75],
        () => [pick([15, 35, 45, 55, 65, 85]), 20],
      ])();
      return Q(`${p}% of ${n}`, p * n / 100);
    },
  },
  {
    id: 'twin', g: 2, name: 'Around a round number', eg: '48 × 52', ans: '2496',
    idea: 'Two numbers the same distance from a round number: square the middle, then take away the distance squared.',
    steps: [['The middle is 50, and 50 × 50', '2500'], ['The distance is 2, and 2 × 2', '4'], ['2500 − 4', '2496']],
    more: '19 × 21 = 400 − 1 = 399. 27 × 33 = 900 − 9 = 891.',
    why: '(50 − 2) × (50 + 2) is 50 × 50 − 2 × 2.',
    gen: () => { const n = R(2, 9) * 10, k = R(1, 3); return Math.random() < 0.5 ? Q(`${n - k} × ${n + k}`, n * n - k * k) : Q(`${n + k} × ${n - k}`, n * n - k * k); },
  },
  {
    id: 'avg', g: 2, name: 'Average by guessing', eg: 'Average of 48, 53, 52', ans: '51',
    idea: 'Guess a round middle. See how far each number is from it, and share those gaps.',
    steps: [['Guess 50. The gaps', '−2, +3, +2'], ['−2 + 3 + 2', '3'], ['3 ÷ 3 numbers', '1'], ['50 + 1', '51']],
    more: 'Average of 97, 104, 99: guess 100. The gaps are −3, +4, −1. Together 0, so it is 100.',
    why: 'Small gaps are easier to add than big numbers.',
    gen: () => {
      const m = R(3, 9) * 10, a = R(-6, 6), b = tryGen(() => R(-6, 6), v => v !== a), c = tryGen(() => R(-6, 6), v => v !== a && v !== b && (a + b + v) % 3 === 0);
      return Q(`Average of ${m + a}, ${m + b}, ${m + c}`, m + (a + b + c) / 3, { expr: false });
    },
  },
  {
    id: 'near', g: 2, name: 'Just under 100', eg: '97 × 96', ans: '9312',
    idea: 'See how far each number is from 100. Take one gap away from the other number, then multiply the two gaps.',
    steps: [['The gaps to 100', '3 and 4'], ['97 − 4', '93'], ['3 × 4, as two digits', '12'], ['93, then 12', '9312']],
    more: 'Is the product of the gaps under 10? Write a 0 first. 98 × 97: 95, then 06, makes 9506.',
    why: '97 × 96 is 100 × 93 + 3 × 4.',
    gen: () => { const a = R(91, 99), b = R(91, 99); return Q(`${a} × ${b}`, a * b); },
  },
];
const trickOf = id => TRICKS.find(t => t.id === id);

/* which trick helps with which level (by level name) */
const LEVEL_TRICK = {
  'Tables 2 · 5 · 10': 'x5', 'Tables 3 · 4': 'dbl', 'Tables 6 to 9': 'x9', 'Divide by 2 · 5 · 10': 'div5', 'Carry the one': 'round', 'Borrow': 'round',
  'Quick sums': 'round', 'Quick minus': 'round', 'Hundreds minus': 'gap', 'Times 5 and 11': 'x11', '10 · 20 · 5 percent': 'pct10', 'More percents': 'pct10', 'Sale prices': 'off', 'Averages': 'avg',
  'Shortcuts': 'x25', 'Teens × teens': 'teen', 'Squares to 25': 'sqk', 'Any percent': 'pct10', 'Tricky percents': 'pct10', 'Smart products': 'twin',
  'Two digits × two digits': 'part', 'Monster multiply': 'part', 'Squares to 60': 'sqk', 'Square roots': 'root', 'Big roots': 'root', 'Friendly giants': 'x25',
};

/* ---------- the warm-up: 10 quick ones from things already passed ---------- */
function warmSet(n = 10) {
  const di = Math.max(0, DIFFS.findIndex(D => D.id === Store.data.last.diff));
  const passed = d => LEVELS[DIFFS[d].id].filter((l, i) => l.topic && Store.levelStars(DIFFS[d].id, i) > 0).map(l => l.g);
  let gs = di > 0 ? passed(di - 1) : [];                      // one step easier than where you are now
  if (gs.length < 3) gs = passed(di);
  if (gs.length < 3) gs = LEVELS.easy.slice(0, 4).map(l => l.g);
  /* up to three old mistakes whose day has come */
  const back = Store.due().slice(0, 3), out = makeSet(() => pick(gs)(), n - back.length);
  back.forEach((q, i) => out.splice(2 + i * 3, 0, Object.assign({}, q, { back: true })));
  return out;
}

/* ---------- the app picks the difficulty of a game ---------- */
/* auto = { d: the difficulty now, m: 1 after a good round, -1 after a bad one, top: where the stars said to begin when it was last set } */
const Auto = {
  /* Merge goes on for days, so there the player picks */
  can: id => id !== 'merge',
  on(id) { return this.can(id) && !Store.game(id).man; },
  /* where the stars say to begin: one step above the last three stars */
  base(id) {
    const s = [0, 1, 2, 3].map(d => scoreStars(id, d, Store.game(id).best[d] || 0)), three = s.lastIndexOf(3), some = s.reduce((a, v, d) => v ? d : a, 0);
    return Math.max(some, Math.min(3, three + 1));
  },
  of(id) {
    const g = Store.game(id), b = this.base(id);
    return g.auto && g.auto.top >= b ? clamp(g.auto.d, 0, 3) : b;            // better stars came from another device: go on from there
  },
  set(id, d, m = 0) { Store.game(id).auto = { d, m, top: this.base(id) }; },
  /* after a round. Three stars: harder at once. Two stars twice: harder. No star twice, or far away from one: easier */
  after(id, d, score) {
    const g = Store.game(id), was = (g.auto && g.auto.d === d && g.auto.m) || 0, stars = scoreStars(id, d, score);
    let to = d, m = 0;
    if (stars === 3 || (stars === 2 && was > 0)) to = Math.min(3, d + 1);
    else if (stars === 2) m = 1;
    else if (stars === 0 && (was < 0 || score < GOALS[id][d][0] / 2)) to = Math.max(0, d - 1);
    else if (stars === 0) m = -1;
    this.set(id, to, m); Store.save();
    return to;
  },
};

/* ---------- today's workout: warm-up, the next level, the game of the day ---------- */
const Workout = {
  key(i, day) { return 'w:' + (day || dayKey()) + ':' + i; },
  /* another shelf every day, and every game of a shelf gets its turn */
  game(day) {
    const [y, m, d] = (day || dayKey()).split('-').map(Number), n = Math.round(Date.UTC(y, m - 1, d) / 864e5), l = GAMES.filter(g => g.cat === ['num', 'logic', 'mem', 'focus'][n % 4]);
    return l[Math.floor(n / 4) % l.length];
  },
  steps() {
    const next = Store.nextLevel(), D = DIFFS.find(x => x.id === next.diff), g = this.game();
    const done = i => Store.markOf(this.key(i)) > 0;
    return [
      { kind: 'warm', name: 'Warm-up', sub: '10 quick ones', done: done(0) },
      { kind: 'level', name: 'Level', sub: `${D.name} · Level ${next.idx + 1}`, diff: next.diff, idx: next.idx, done: done(1) },
      { kind: 'game', name: g.name, sub: 'Game of the day', id: g.id, done: done(2) },
    ];
  },
  left() { return this.steps().filter(s => !s.done).length; },
  done(day) { return Store.markOf('wd:' + (day || dayKey())) > 0; },
  /* marks one part as done, for the day it was begun; true when that finished the whole workout */
  finish(i, day) {
    Store.mark(this.key(i, day));
    if ([0, 1, 2].every(k => Store.markOf(this.key(k, day)) > 0)) return Store.mark('wd:' + (day || dayKey()));
    return false;
  },
  count() { return Object.keys(Store.data.marks).filter(k => k.startsWith('wd:')).length; },
};

/* ---------- the daily challenge: the same 10 questions for everybody, new every day ---------- */
const Daily = {
  PENALTY: 10,                                                     // seconds for a wrong answer
  key(day) { return 'dc:' + (day || dayKey()); },
  set(day) { return withSeed('daily ' + (day || dayKey()), () => [[0, 3], [1, 3], [2, 2], [3, 2]].flatMap(([d, n]) => makeSet(poolGen(d), n))); },
  /* the time that counts, in seconds; null when that day was not played. Saved upside down, because marks only go up. */
  time(day) { const v = Store.markOf(this.key(day)); return v ? (100000 - v) / 10 : null; },
  save(seconds, day) { if (this.time(day) !== null) return false; return Store.mark(this.key(day), 100000 - Math.min(99999, Math.max(1, Math.round(seconds * 10)))); },
  /* a round that was left before the end (this device only): it goes on at the same question, with the same clock */
  open(day = dayKey()) { return this.time(day) === null && Store.data.open[day + ':math'] || null; },
  days() { return Object.keys(Store.data.marks).filter(k => k.startsWith('dc:')).map(k => k.slice(3)).sort(); },
  best() { const l = this.days().map(d => this.time(d)); return l.length ? Math.min(...l) : null; },
};

/* ---------- the puzzle of the day: one logic board, the same for everybody ---------- */
const Puzzle = {
  /* Sunday first. Every weekday has its own game; it starts gently on Monday */
  WEEK: [['mines', 2], ['suns', 1], ['sudoku', 2], ['path', 2], ['crowns', 2], ['pixels', 2], ['out', 2]],
  of(day = dayKey()) { const [y, m, d] = day.split('-').map(Number), [id, lv] = this.WEEK[new Date(y, m - 1, d).getDay()]; return { id, d: lv, game: GAMES.find(g => g.id === id) }; },
  /* the same as Daily: seconds, saved upside down, only the first time you solve it */
  time(day) { const v = Store.markOf('dp:' + (day || dayKey())); return v ? (100000 - v) / 10 : null; },
  save(seconds, day = dayKey()) { if (this.time(day) !== null) return false; return Store.mark('dp:' + day, 100000 - Math.min(99999, Math.max(1, Math.round(seconds * 10)))); },
  /* a board that was left before it was solved */
  open(day = dayKey()) { return this.time(day) === null && Store.data.open[day] || null; },
  days() { return Object.keys(Store.data.marks).filter(k => k.startsWith('dp:')).map(k => k.slice(3)).sort(); },
  /* the best time in this game, over all its days */
  best(id) { const l = this.days().filter(d => this.of(d).id === id).map(d => this.time(d)); return l.length ? Math.min(...l) : null; },
};

/* ---------- the one thing to do now: what the big button on the home page starts ---------- */
const Today = {
  /* the workout comes first, then what is new today, then the old mistakes, and then simply the next level */
  next() {
    const s = Workout.done() ? null : Workout.steps().find(x => !x.done);
    if (s) return s;
    if (Daily.time() === null) return { kind: 'daily' };
    if (Puzzle.time() === null) return { kind: 'puzzle' };
    const n = Store.due().length;
    return n ? { kind: 'due', n } : { kind: 'more', ...Store.nextLevel() };
  },
};

/* ---------- the math check: questions that adapt, and a score from 1 to 100 ---------- */
const Check = {
  N: 12,
  /* a right answer moves up the ladder of 80 levels, a wrong one down; the moves get smaller and smaller */
  MOVE: [16, 13, 11, 9, 7, 6, 5, 5, 4, 4, 3, 3],
  start() { const s = this.last(); return s === null ? 12 : clamp((s - 1) / 99 * 79 - 6, 0, 74); },
  par(pos) { const x = LADDER[Math.round(pos)]; return x.l.par || DIFFS[x.d].par; },
  question(pos) { return LADDER[Math.round(pos)].l.g(); },
  move(pos, i, right, secs) { return clamp(pos + (right ? (secs <= this.par(pos) * 1.6 ? 1 : 0.5) : -1) * this.MOVE[i], 0, 79); },
  /* the middle of the last places, so one lucky answer does not decide */
  place(path) { const l = path.slice(-5); return l.reduce((a, b) => a + b, 0) / l.length; },
  score(place) { return Math.round(1 + place / 79 * 99); },
  save(place) { const s = this.score(place); Store.mark('mr:' + dayKey(), s); Store.mark('lv:pos', Math.max(1, Math.round(place) - 3)); return s; },
  days() { return Object.keys(Store.data.marks).filter(k => k.startsWith('mr:')).map(k => k.slice(3)).sort(); },
  last() { const d = this.days(); return d.length ? Store.markOf('mr:' + d[d.length - 1]) : null; },
  best() { return Math.max(0, ...this.days().map(d => Store.markOf('mr:' + d))); },
};

/* ---------- badges ---------- */
const trickLearned = id => Store.markOf('t:' + id) >= TRICK_PASS;
const tricksLearned = () => TRICKS.filter(t => trickLearned(t.id)).length;

const Badges = {
  /* the numbers the badges look at */
  stats() {
    const s = Store.data, all = DIFFS.map(D => s.levels[D.id] || []);
    return {
      rounds: s.totals.rounds, answered: s.totals.answered, stars: Store.stars(),
      perfect: all.reduce((a, l) => a + l.filter(x => x === 3).length, 0),
      easy: Store.passedOf('easy'), medium: Store.passedOf('medium'), hard: Store.passedOf('hard'), extra: Store.passedOf('extra'),
      streak: Math.max(s.bestStreak || 0, Store.streak()),
      workouts: Workout.count(), tricks: tricksLearned(),
      games: GAMES.filter(g => (s.games[g.id] || {}).plays > 0).length,
      daily: Daily.days().length,
      score: Check.best(),
      duels: Store.markOf('vs:n'), cups: Store.markOf('vs:w'), puzzles: Puzzle.days().length, plevels: PL.total(), known: (s.coach || {}).known || 0,
      gstars: allGameStars(), three: GAMES.filter(g => ((s.games[g.id] || {}).best || []).some((v, i) => i < 4 && scoreStars(g.id, i, v || 0) === 3)).length,
      tile: Store.markOf('g:tile'),
      digits: Math.max(0, ...((s.games.memory || {}).best || []).slice(0, 3)),
      echo: ((s.games.echo || {}).best || [])[1] || 0,
      hunt: Math.max(0, ...((s.games.hunt || {}).best || [])),
    };
  },
  list: [
    { id: 'first',   name: 'First round',     desc: 'Finish a round',            icon: 'play',     color: '#3ddc97', k: 'rounds',   n: 1 },
    { id: 'r25',     name: 'Regular',         desc: 'Finish 25 rounds',          icon: 'check',    color: '#3ddc97', k: 'rounds',   n: 25 },
    { id: 'r100',    name: 'Hooked',          desc: 'Finish 100 rounds',         icon: 'check',    color: '#3ddc97', k: 'rounds',   n: 100 },
    { id: 'q500',    name: '500 answers',     desc: 'Answer 500 questions',      icon: 'target',   color: '#4da3ff', k: 'answered', n: 500 },
    { id: 'q2000',   name: '2000 answers',    desc: 'Answer 2000 questions',     icon: 'target',   color: '#4da3ff', k: 'answered', n: 2000 },
    { id: 's25',     name: '25 stars',        desc: 'Collect 25 stars',          icon: 'star',     color: '#ffd166', k: 'stars',    n: 25 },
    { id: 's100',    name: '100 stars',       desc: 'Collect 100 stars',         icon: 'star',     color: '#ffd166', k: 'stars',    n: 100 },
    { id: 's200',    name: '200 stars',       desc: 'Collect 200 stars',         icon: 'star',     color: '#ffd166', k: 'stars',    n: 200 },
    { id: 's300',    name: 'Every star',      desc: 'Collect all 300 stars',     icon: 'star',     color: '#ffd166', k: 'stars',    n: 300 },
    { id: 'p1',      name: 'Perfect level',   desc: 'Get 3 stars on a level',    icon: 'bolt',     color: '#ff8a4d', k: 'perfect',  n: 1 },
    { id: 'p25',     name: 'Perfectionist',   desc: 'Get 3 stars on 25 levels',  icon: 'bolt',     color: '#ff8a4d', k: 'perfect',  n: 25 },
    { id: 'easy',    name: 'Easy done',       desc: 'Pass all 25 Easy levels',   icon: 'flag',     color: '#3ddc97', k: 'easy',     n: 25 },
    { id: 'medium',  name: 'Medium done',     desc: 'Pass all 25 Medium levels', icon: 'flag',     color: '#4da3ff', k: 'medium',   n: 25 },
    { id: 'hard',    name: 'Hard done',       desc: 'Pass all 25 Hard levels',   icon: 'flag',     color: '#ffb84d', k: 'hard',     n: 25 },
    { id: 'extra',   name: 'Extra Hard done', desc: 'Pass all 25 Extra Hard levels', icon: 'trophy', color: '#ff5d8f', k: 'extra',  n: 25 },
    { id: 'd3',      name: '3 days',          desc: 'Play 3 days in a row',      icon: 'flame',    color: '#ff9a5c', k: 'streak',   n: 3 },
    { id: 'd7',      name: 'A full week',     desc: 'Play 7 days in a row',      icon: 'flame',    color: '#ff9a5c', k: 'streak',   n: 7 },
    { id: 'd30',     name: 'A full month',    desc: 'Play 30 days in a row',     icon: 'flame',    color: '#ff9a5c', k: 'streak',   n: 30 },
    { id: 'w1',      name: 'First workout',   desc: 'Finish a daily workout',    icon: 'dumbbell', color: '#8f7bff', k: 'workouts', n: 1 },
    { id: 'w7',      name: '7 workouts',      desc: 'Finish 7 daily workouts',   icon: 'dumbbell', color: '#8f7bff', k: 'workouts', n: 7 },
    { id: 'w30',     name: '30 workouts',     desc: 'Finish 30 daily workouts',  icon: 'dumbbell', color: '#8f7bff', k: 'workouts', n: 30 },
    { id: 't1',      name: 'First trick',     desc: 'Learn a math trick',        icon: 'bulb',     color: '#ffd166', k: 'tricks',   n: 1 },
    { id: 't12',     name: 'Trick master',    desc: 'Learn all 20 tricks',       icon: 'bulb',     color: '#ffd166', k: 'tricks',   n: 20 },
    { id: 'c1',      name: 'Challenger',      desc: 'Play the daily math',    icon: 'calendar', color: '#ff7a66', k: 'daily',    n: 1 },
    { id: 'c10',     name: 'Ten days',   desc: 'Play the daily math 10 times',  icon: 'calendar', color: '#ff7a66', k: 'daily',    n: 10 },
    { id: 'g25',     name: '25 game stars',   desc: 'Collect 25 stars in the mind games', icon: 'games', color: '#35d7e6', k: 'gstars', n: 25 },
    { id: 'g100',    name: '100 game stars',  desc: 'Collect 100 stars in the mind games', icon: 'games', color: '#35d7e6', k: 'gstars', n: 100 },
    { id: 'g3',      name: 'All-rounder',     desc: 'Get 3 stars in 10 different games', icon: 'trophy', color: '#ffd166', k: 'three', n: 10 },
    { id: 'pz7',     name: 'Puzzle week',     desc: 'Solve 7 daily puzzles',     icon: 'puzzle',  color: '#ff9340', k: 'puzzles',  n: 7 },
    { id: 'pz30',    name: 'Puzzle month',    desc: 'Solve 30 daily puzzles',    icon: 'puzzle',  color: '#ff9340', k: 'puzzles',  n: 30 },
    { id: 'pl10',    name: 'Ten levels',      desc: 'Solve 10 puzzle levels',    icon: 'flag',     color: '#4da3ff', k: 'plevels',  n: 10 },
    { id: 'pl50',    name: 'Fifty levels',    desc: 'Solve 50 puzzle levels',    icon: 'flag',     color: '#4da3ff', k: 'plevels',  n: 50 },
    { id: 'pl200',   name: 'Puzzle master',   desc: 'Solve 200 puzzle levels',   icon: 'trophy',   color: '#4da3ff', k: 'plevels',  n: 200 },
    { id: 'pl700',   name: 'Every puzzle',    desc: 'Solve all 700 puzzle levels', icon: 'trophy', color: '#ffd166', k: 'plevels',  n: 700 },
    { id: 'fix10',   name: 'Never again',     desc: 'Learn 10 mistakes for good', icon: 'coach',   color: '#ff7a66', k: 'known',    n: 10 },
    { id: 'vs1',     name: 'Good sport',      desc: 'Play a challenge with a friend', icon: 'duel',  color: '#35d7e6', k: 'duels', n: 1 },
    { id: 'vs5',     name: 'Champion',        desc: 'Win 5 challenges',          icon: 'trophy',   color: '#ffd166', k: 'cups',     n: 5 },
    { id: 'ms40',    name: 'Score 40',        desc: 'Reach 40 in the math check', icon: 'target',  color: '#8f7bff', k: 'score',    n: 40 },
    { id: 'ms75',    name: 'Score 75',        desc: 'Reach 75 in the math check', icon: 'target',  color: '#8f7bff', k: 'score',    n: 75 },
    { id: 'tile',    name: 'Tile 512',        desc: 'Make a 512 tile in Merge',  icon: 'merge',    color: '#ff9340', k: 'tile',     n: 512 },
    { id: 'digits',  name: '9 digits',        desc: 'Remember 9 digits in Memory', icon: 'eye',    color: '#8f7bff', k: 'digits',   n: 9 },
    { id: 'echo',    name: 'Elephant',        desc: 'Reach 80% in Echo on Medium', icon: 'echo',     color: '#3ddc97', k: 'echo',     n: 80 },
    { id: 'hunt',    name: 'Eagle eye',       desc: 'Find 60 a minute in Number Hunt', icon: 'search', color: '#ffd166', k: 'hunt', n: 60 },
    { id: 'games',   name: 'Explorer',        desc: 'Try every mind game',       icon: 'eye',      color: '#35d7e6', k: 'games',    n: 0 },     // n is set below
  ],
  /* every badge with how far along it is */
  all() {
    const st = this.stats();
    return this.list.map(b => { const have = Math.min(st[b.k] || 0, b.n); return Object.assign({}, b, { have, got: have >= b.n }); });
  },
  /* badges earned since the last look; they are marked as shown */
  fresh() {
    const seen = Store.data.seen, out = this.all().filter(b => b.got && !seen.includes(b.id));
    if (out.length) { out.forEach(b => seen.push(b.id)); Store.save(true); }
    return out;
  },
  /* marks what is earned as shown without a word (progress that came from another device) */
  settle() { const seen = Store.data.seen; this.all().forEach(b => { if (b.got && !seen.includes(b.id)) seen.push(b.id); }); },
};
Badges.list.find(b => b.id === 'games').n = typeof GAMES !== 'undefined' ? GAMES.length : 8;
