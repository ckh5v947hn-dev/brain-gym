'use strict';
/* Mind rating: one number for how strong the player is at sums in the head. It works like a chess rating:
   every sum has a rating too. A right answer to a hard sum moves the number up a lot, a wrong answer to an easy sum moves it down a lot.
   Kept as the mark 'mr:v' = sums rated × 4000 + the rating, so the device that has seen more answers wins when devices sync.
   'mr:d:<day number>' is the same number at the end of that day, for the small chart. */
const RATE_C = '#ffd166';
const Rate = {
  START: 1000, NEED: 10, delta: 0,
  NAMES: [[0, 'Starter'], [900, 'Counter'], [1050, 'Solver'], [1200, 'Quick mind'], [1350, 'Sharp mind'], [1500, 'Expert'], [1700, 'Master'], [1900, 'Grandmaster']],
  /* how hard a sum is, on the same scale as the player's rating */
  of(q) {
    const p = plain(q.t), big = (p.match(/\d+(\.\d+)?/g) || []).filter(n => n.replace('.', '').replace(/0+$/, '').length >= 2).length;
    let d = 330 + 118 * effort(q);
    if (/×/.test(p)) d += big >= 2 ? 400 : 110; else if (/÷/.test(p)) d += 170;
    if (/%/.test(p)) d += 230;
    if (/²|³|√/.test(p) || /<sup>/.test(q.t)) d += 260;
    if (['frac', 'alg', 'mix', 'real'].includes(q.k)) d += 190;
    return clamp(Math.round(d), 500, 2400);
  },
  split: m => ({ n: Math.floor(m / 4000), r: m % 4000 }),
  now() { const m = Store.markOf('mr:v'); return m ? this.split(m) : { n: 0, r: this.START }; },
  dayNo: (d = new Date()) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime() / 864e5),
  /* how much one answer counts: right and quick = 1, right but slow a bit less, wrong = 0 */
  score(ok, secs, d) { if (!ok) return 0; const fair = 5 + (d - 500) / 90; return secs <= fair ? 1 : Math.max(0.7, 1 - (secs - fair) / (fair * 5)); },
  expect: (r, d) => 1 / (1 + 10 ** ((d - r) / 400)),
  next(r, n, d, s) { const k = n < 30 ? 32 : 16; return clamp(Math.round(r + k * (s - this.expect(r, d))), 100, 3900); },
  /* one answered sum */
  take(q, ok, secs) {
    if (!q || typeof q.t !== 'string' || q.a === undefined) return;
    const { n, r } = this.now(), d = this.of(q), to = this.next(r, n, d, this.score(ok, secs, d)), m = (n + 1) * 4000 + to;
    Store.mark('mr:v', m); Store.mark('mr:d:' + this.dayNo(), m);
    this.delta += to - r;
  },
  date: n => new Date(n * 864e5 + 432e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  ready() { return this.now().n >= this.NEED; },
  name(r) { let x = this.NAMES[0]; for (const y of this.NAMES) if (r >= y[0]) x = y; return x[1]; },
  goal(r) { return this.NAMES.find(y => y[0] > r) || null; },
  /* the rating at the end of each day that has one, oldest first: [[day number, rating], ...] */
  days(k = 30) {
    return Object.keys(Store.data.marks).filter(m => /^mr:d:\d+$/.test(m)).map(m => [+m.slice(5), this.split(Store.data.marks[m]).r]).sort((a, b) => a[0] - b[0]).slice(-k);
  },
  top() { return Math.max(this.now().r, ...this.days(400).map(d => d[1])); },
  /* what the last round did to the number. Asked once on the result screen */
  moved() { const d = this.delta; this.delta = 0; return d; },
};
