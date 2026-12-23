'use strict';
/* 3.1: short courses, and "Put the steps in order". No screen code here (tests/v31_test.js runs it on its own); the screens are in v31ui.js.

   A course is a row of days. A day is one or two tricks: it is done when its tricks are learned.
   After the last day comes a test with sums of every trick of the course. Marks: cr:<course> = the best test score.

   Put the steps in order: a sum with the steps of its trick, mixed up. Marks: so:n = rounds played, so:best = most sums without a wrong tap. */

const COURSES = [
  { id: 'pct', name: 'Percents', color: '#ff6f91', icon: 'tag', say: 'From 10% to tips and sale prices.', days: [['frpct'], ['pct10'], ['pct1'], ['off', 'tip'], ['swap', 'fpct']] },
  { id: 'times', name: 'Fast times', color: '#4da3ff', icon: 'bolt', say: 'Times 5, 9, 11, 12, 25 without writing.', days: [['x5'], ['x9'], ['dbl'], ['x11'], ['x12', 'x15'], ['x25'], ['dh']] },
  { id: 'frac', name: 'Fractions', color: '#ff8a4d', icon: 'half', say: 'Parts of a number, and fractions as percents.', days: [['fof'], ['fhalf'], ['fpct'], ['fwhole']] },
  { id: 'plus', name: 'Plus and minus', color: '#3ddc97', icon: 'signs', say: 'Add and take away big numbers in one go.', days: [['round'], ['ltr'], ['tens'], ['gap'], ['shift']] },
  { id: 'div', name: 'Dividing', color: '#b48cff', icon: 'steps', say: 'Divide by 4, 5, 8, 25 and by any small number.', days: [['div5'], ['div4'], ['div25'], ['divp']] },
  { id: 'sq', name: 'Squares and roots', color: '#ffb84d', icon: 'target', say: 'Square any number up to 100 in your head.', days: [['sq5'], ['sqk'], ['sq50'], ['root']] },
  { id: 'life', name: 'Everyday numbers', color: '#5fd4c4', icon: 'compass', say: 'Miles, degrees, pounds and the 24-hour clock.', days: [['miles'], ['temp'], ['lbs'], ['h24']] },
];

const Course = {
  TEST_N: 12, PASS: 10,
  of: id => COURSES.find(c => c.id === id),
  title: c => `${c.name} in ${c.days.length} days`,
  tricks: c => c.days.flat(),
  dayDone: (c, i) => c.days[i].every(trickLearned),
  /* the first day that is not done; days.length when all are done */
  next(c) { const i = c.days.findIndex((d, k) => !this.dayDone(c, k)); return i < 0 ? c.days.length : i; },
  done(c) { return c.days.filter((d, k) => this.dayDone(c, k)).length; },
  /* a later day opens when the day before it is done */
  open(c, i) { return i <= this.next(c); },
  /* the trick of a day that still has to be learned (or its first one) */
  todo(c, i) { return c.days[i].find(id => !trickLearned(id)) || c.days[i][0]; },
  ready(c) { return this.next(c) === c.days.length; },
  best: c => Store.markOf('cr:' + c.id),
  passed(c) { return this.best(c) >= this.PASS; },
  finish(c, right) { return Store.mark('cr:' + c.id, right); },
  count() { return COURSES.filter(c => this.passed(c)).length; },
  /* what a card says about where the player is */
  state(c) {
    if (this.passed(c)) return 'Passed';
    if (this.ready(c)) return 'Test is open';
    const n = this.done(c);
    return n ? `Day ${n + 1} of ${c.days.length}` : `${c.days.length} days`;
  },
  /* the course to go on with: one that is begun, else the first that is not passed */
  cur() { return COURSES.find(c => !this.passed(c) && this.done(c) > 0) || COURSES.find(c => !this.passed(c)) || null; },
  /* the test: sums of every trick of the course, as evenly as it goes, no sum twice, mixed */
  test(c) {
    const ids = this.tricks(c), out = [], seen = new Set();
    for (let i = 0, guard = 0; out.length < this.TEST_N && guard < 600; guard++) {
      const T = trickOf(ids[i % ids.length]), q = T.gen();
      if (seen.has(q.t)) continue;
      seen.add(q.t); q.tr = T.id; out.push(q); i++;
    }
    return shuffle(out);
  },
};

const Order = {
  N: 6,
  count: () => Store.markOf('so:n'),
  best: () => Store.markOf('so:best'),
  /* the tricks to ask about: the learned ones, or the first two groups while there are few */
  pool() { const mine = TRICKS.filter(t => trickLearned(t.id)); return mine.length >= 5 ? mine : TRICKS.filter(t => t.g < 2); },
  nums: s => (String(s).match(/\d+(\.\d+)?/g) || []).map(Number),
  /* one sum of this trick that takes at least three steps, with the steps mixed; null when the trick is too short */
  task(T) {
    for (let i = 0; i < 40; i++) {
      const q = T.gen(), x = sumOf(q), w = T.way(x);
      if (!w || w.length < 3 || w.length > 5) continue;
      const steps = w.map(([l, r, n]) => ({ l, r, n: n || '' }));
      if (new Set(steps.map(s => s.l)).size !== steps.length) continue;
      /* which earlier step makes a number this step uses? (a number that stands in the sum itself is there from the start) */
      steps.forEach((s, k) => {
        s.needs = [];
        for (const v of this.nums(s.l)) {
          if (x.n.includes(v)) continue;
          for (let j = k - 1; j >= 0; j--) if (steps[j].r === v) { if (!s.needs.includes(j)) s.needs.push(j); break; }
        }
      });
      const ids = steps.map((s, k) => k); let order = shuffle(ids.slice());
      for (let g = 0; g < 20 && !this.mixed(steps, order); g++) order = shuffle(ids.slice());
      if (!this.mixed(steps, order)) continue;
      q.tr = T.id;
      return { q, id: T.id, steps, order };
    }
    return null;
  },
  /* is the row mixed up for real: tapping the cards from the top must not solve it */
  mixed(steps, order) { const placed = []; for (const i of order) { if (this.can(steps, i, placed).ok) placed.push(i); else return true; } return false; },
  /* may step i come now? */
  can(steps, i, placed) {
    if (placed.includes(i)) return { ok: false, why: '' };
    const miss = steps[i].needs.find(j => !placed.includes(j));
    if (miss !== undefined) return { ok: false, why: `This step uses ${steps[miss].r}. You do not have ${steps[miss].r} yet.` };
    if (i === steps.length - 1 && placed.length < steps.length - 1) return { ok: false, why: 'That is the last step. It gives the answer.' };
    return { ok: true, why: '' };
  },
  /* a round: different tricks while there are enough, no sum twice */
  set(n = this.N) {
    const out = []; let bag = [], guard = 0;
    while (out.length < n && guard++ < 300) {
      if (!bag.length) bag = shuffle(this.pool().slice());
      const t = this.task(bag.pop());
      if (t && !out.some(o => o.q.t === t.q.t)) out.push(t);
    }
    return out;
  },
  stars: clean => (clean >= 6 ? 3 : clean === 5 ? 2 : clean === 4 ? 1 : 0),
  finish(clean) { Store.data.marks['so:n'] = this.count() + 1; return Store.mark('so:best', clean); },
};
