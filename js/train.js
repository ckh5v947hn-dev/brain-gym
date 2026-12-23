'use strict';
/* Training extras with no screen code (so they can be tested on their own):
   today's workout, the warm-up, and badges. The math tricks are in tricks.js. */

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

/* a game the player does not want to see any more (see Find in plus.js) */
const isOut = id => Store.markOf('nx:' + id) % 2 === 1;

/* ---------- today's workout: warm-up, the next level, the game of the day ---------- */
const Workout = {
  key(i, day) { return 'w:' + (day || dayKey()) + ':' + i; },
  /* another shelf every day, and every game of a shelf gets its turn */
  game(day) {
    const [y, m, d] = (day || dayKey()).split('-').map(Number), n = Math.round(Date.UTC(y, m - 1, d) / 864e5), l = GAMES.filter(g => g.cat === ['num', 'logic', 'mem', 'focus'][n % 4]);
    const at = Math.floor(n / 4) % l.length;
    for (let i = 0; i < l.length; i++) { const g = l[(at + i) % l.length]; if (!isOut(g.id)) return g; }      // not a game that was voted away: then it is the next one's turn
    return l[at];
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
const Badges = {
  /* the numbers the badges look at */
  stats() {
    const s = Store.data, all = DIFFS.map(D => s.levels[D.id] || []);
    return {
      rounds: s.totals.rounds, answered: s.totals.answered, stars: Store.stars(),
      perfect: all.reduce((a, l) => a + l.filter(x => x === 3).length, 0),
      easy: Store.passedOf('easy'), medium: Store.passedOf('medium'), hard: Store.passedOf('hard'), extra: Store.passedOf('extra'),
      streak: Math.max(s.bestStreak || 0, Store.streak()),
      courses: typeof Course === 'undefined' ? 0 : Course.count(), orders: Store.markOf('so:best'),
      workouts: Workout.count(), tricks: tricksLearned(), ways: Store.markOf('way:best'), think: Think.learned(), faster: Faster.count(), mnum: Memo.best('num'), mlist: Memo.best('list'), mnames: Memo.best('names'),
      asks: Ask.count(), rough: About.best(), roughHard: About.hardBest(), riddles: Riddle.count(), kept: Know.kept(),
      green: Store.markOf('tt:top'), hidden: Object.keys(s.marks).filter(k => k.startsWith('hd:')).length,
      games: GAMES.filter(g => (s.games[g.id] || {}).plays > 0).length,
      daily: Daily.days().length,
      score: Check.best(),
      duels: Store.markOf('vs:n'), cups: Store.markOf('vs:w'), puzzles: Puzzle.days().length, plevels: PL.total(), known: (s.coach || {}).known || 0,
      gstars: allGameStars(), three: GAMES.filter(g => ((s.games[g.id] || {}).best || []).some((v, i) => i < 4 && scoreStars(g.id, i, v || 0) === 3)).length,
      tile: Store.markOf('g:tile'),
      digits: Math.max(0, ...((s.games.memory || {}).best || []).slice(0, 3)),
      echo: ((s.games.echo || {}).best || [])[1] || 0,
      hunt: Math.max(0, ...((s.games.hunt || {}).best || [])),
      /* what came with 3.0 (these files are not in every test, so each one is asked for first) */
      spotTop: typeof Spot === 'undefined' ? 0 : Math.max(Spot.best(0), Spot.best(1), Spot.best(2)), spots: typeof Spot === 'undefined' ? 0 : Spot.found(),
      mine: typeof Mine === 'undefined' ? 0 : Mine.count(), rating: typeof Rate === 'undefined' || !Rate.ready() ? 0 : Rate.top(),
      newGames: typeof NEW_GAMES === 'undefined' ? 0 : NEW_GAMES.filter(id => (s.games[id] || {}).plays > 0).length,
      fiveGames: typeof FIVE_GAMES === 'undefined' ? 0 : FIVE_GAMES.filter(id => (s.games[id] || {}).plays > 0).length,
      rain: Math.max(0, ...((s.games.rain || {}).best || [])),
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
    { id: 't12',     name: 'Trick master',    desc: 'Learn 20 tricks',           icon: 'bulb',     color: '#ffd166', k: 'tricks',   n: 20 },
    { id: 't40',     name: 'Forty tricks',    desc: 'Learn 40 tricks',           icon: 'bulb',     color: '#ffd166', k: 'tricks',   n: 40 },
    { id: 't48',     name: 'Every trick',     desc: 'Learn all 48 tricks',       icon: 'bulb',     color: '#ffd166', k: 'tricks',   n: 48 },
    { id: 'cr1',     name: 'Course passed',   desc: 'Pass the final test of a course', icon: 'flag', color: '#ff8a4d', k: 'courses', n: 1 },
    { id: 'cr7',     name: 'Every course',    desc: 'Pass all 7 courses',        icon: 'trophy',   color: '#ff8a4d', k: 'courses',  n: 7 },
    { id: 'so6',     name: 'In order',        desc: 'Put the steps of 6 sums in order with no wrong tap', icon: 'order', color: '#7fd6ff', k: 'orders', n: 6 },
    { id: 'way8',    name: 'Good eye',        desc: 'Pick the easiest way 8 of 8 times', icon: 'fork', color: '#ffd166', k: 'ways', n: 8 },
    { id: 'fw5',     name: 'Quick way',       desc: 'Try the faster way 5 times', icon: 'bolt',     color: '#ffd166', k: 'faster',   n: 5 },
    { id: 'k1',      name: 'Good thinking',   desc: 'Learn a trick for a puzzle', icon: 'bulb',     color: '#ff9340', k: 'think',    n: 1 },
    { id: 'k20',     name: 'Sharp mind',      desc: 'Learn 20 tricks for the puzzles', icon: 'bulb', color: '#ff9340', k: 'think',   n: 20 },
    { id: 'k50',     name: 'Sees everything', desc: 'Learn every trick for the puzzles', icon: 'bulb', color: '#ff9340', k: 'think', n: 0 },     // n is set below
    { id: 'mn12',    name: '12 digits',       desc: 'Remember 12 digits in the number test', icon: 'hash', color: '#8f7bff', k: 'mnum', n: 12 },
    { id: 'ml15',    name: 'No paper',        desc: 'Remember 15 things in the shopping test', icon: 'home', color: '#3ddc97', k: 'mlist', n: 15 },
    { id: 'mp8',     name: 'Never forgets',   desc: 'Remember 8 new people in the party test', icon: 'who', color: '#ff8a4d', k: 'mnames', n: 8 },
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
    { id: 'tt33',    name: 'Half green',      desc: 'Turn 33 times table sums green', icon: 'table', color: '#3ddc97', k: 'green', n: 33 },
    { id: 'tt66',    name: 'All green',       desc: 'Turn the whole times table green', icon: 'table', color: '#3ddc97', k: 'green', n: 66 },
    { id: 'hd1',     name: 'Eyes closed',     desc: 'Pass a level with sums that disappear', icon: 'eyeoff', color: '#8f7bff', k: 'hidden', n: 1 },
    { id: 'hd10',    name: 'All in your head', desc: 'Pass 10 levels with sums that disappear', icon: 'eyeoff', color: '#8f7bff', k: 'hidden', n: 10 },
    { id: 'digits',  name: '9 digits',        desc: 'Remember 9 digits in Memory', icon: 'eye',    color: '#8f7bff', k: 'digits',   n: 9 },
    { id: 'echo',    name: 'Elephant',        desc: 'Reach 80% in Echo on Medium', icon: 'echo',     color: '#3ddc97', k: 'echo',     n: 80 },
    { id: 'hunt',    name: 'Eagle eye',       desc: 'Find 60 a minute in Number Hunt', icon: 'search', color: '#ffd166', k: 'hunt', n: 60 },
    { id: 'asks',    name: 'Curious',         desc: 'Ask 10 sums of your own',   icon: 'search',   color: '#7cc4ff', k: 'asks',     n: 10 },
    { id: 'rough',   name: 'Close enough',    desc: 'Get 10 of 10 in About how much?', icon: 'approx', color: '#4fd1c5', k: 'rough', n: 10 },
    { id: 'sharp',   name: 'Sharp eye',       desc: 'Get 9 of 10 in the hard round', icon: 'target', color: '#4fd1c5', k: 'roughHard', n: 9 },
    { id: 'riddle7', name: 'Riddle fan',      desc: 'Solve 7 riddles of the day', icon: 'key',     color: '#c79bff', k: 'riddles',  n: 7 },
    { id: 'riddle30', name: 'Riddle master',  desc: 'Solve 30 riddles of the day', icon: 'key',    color: '#c79bff', k: 'riddles',  n: 30 },
    { id: 'riddle60', name: 'Riddle sage',    desc: 'Solve 60 riddles of the day', icon: 'key',    color: '#c79bff', k: 'riddles',  n: 60 },
    { id: 'kept',    name: 'It sticks',       desc: 'Still know 5 lessons after ten days', icon: 'clock', color: '#6ee7a8', k: 'kept', n: 5 },
    { id: 'games',   name: 'Explorer',        desc: 'Try every mind game',       icon: 'eye',      color: '#35d7e6', k: 'games',    n: 0 },     // n is set below
    { id: 'spot6',   name: 'Sharp eye',       desc: 'Find all 6 mistakes in one round', icon: 'flag',  color: '#ff7a66', k: 'spotTop', n: 6 },
    { id: 'spot50',  name: 'Proofreader',     desc: 'Find 50 mistakes',          icon: 'flag',     color: '#ff7a66', k: 'spots',    n: 50 },
    { id: 'mine10',  name: 'Your own way',    desc: 'Solve 10 sums in your own steps', icon: 'right', color: '#35d7e6', k: 'mine', n: 10 },
    { id: 'rate1',   name: 'Rated',           desc: 'Get your mind rating',      icon: 'target',   color: '#8f7bff', k: 'rating',   n: 1 },
    { id: 'rate12',  name: 'Quick mind',      desc: 'Reach a mind rating of 1200', icon: 'bolt',   color: '#8f7bff', k: 'rating',   n: 1200 },
    { id: 'newall',  name: 'Early bird',      desc: 'Try all 13 new games',      icon: 'star',     color: '#ffd166', k: 'newGames', n: 13 },
    { id: 'rain20',  name: 'Rainmaker',       desc: 'Catch 20 in Number Rain',   icon: 'drop',     color: '#6ea8ff', k: 'rain',     n: 20 },
    { id: 'five',    name: 'High five',       desc: 'Try Darts, Make 21, Sum Path, Bridges and Pipes', icon: 'dart', color: '#ff6b5e', k: 'fiveGames', n: 5 },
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
