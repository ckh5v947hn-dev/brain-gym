'use strict';
/* Things that learn from how you play, with no screen code (the screens are in plusui.js):
   Tables = the times table map, Hide = sums that disappear, Jump = skip levels that are too easy,
   Pace = how fast you are now and how fast you were, Find = which games do you like? */

/* ---------- the times table map ---------- */
/* Every sum from 2 × 2 to 12 × 12 has a mark 'tt:7-8' = how often it was asked × 4 + how it went the last time:
   1 = wrong (red), 2 = right but slow (yellow), 3 = known at once (green). The number only goes up, so it stays the same on all devices. */
const Tables = {
  N: 20,                                                           // sums in one round
  OLD: 12,                                                         // at most so many weak ones in a round while there are new ones to find out
  all: Array.from({ length: 11 }, (_, i) => i + 2).flatMap(a => Array.from({ length: 13 - a }, (_, i) => [a, a + i])),      // 7 × 8 and 8 × 7 are the same sum
  key: (a, b) => `tt:${Math.min(a, b)}-${Math.max(a, b)}`,
  /* the two numbers of a question, or null when it is not a sum from the table */
  pair(q) { const m = twoNums(asText(q.t), '×'); return m && m.every(v => v >= 2 && v <= 12) ? m : null; },
  /* a sum on the list of mistakes is red before it was ever asked here */
  state(a, b) { return Store.markOf(this.key(a, b)) % 4 || (Store.data.mistakes.some(x => x.t === `${a} × ${b}` || x.t === `${b} × ${a}`) ? 1 : 0); },
  of(s) { return this.all.filter(p => this.state(...p) === s); },
  count(s) { return this.of(s).length; },
  /* known at once = about three seconds. A longer answer takes longer to type */
  limit: a => 2.5 + String(a).length * 0.5,
  /* one answer. round = a round of the map: there the last answer counts. Anywhere else a slow moment does not take the green away.
     again = it was wrong a moment ago and came back: that is not "at once" */
  note(q, ok, secs, { round, again } = {}) {
    const p = this.pair(q); if (!p) return 0;
    const k = this.key(...p), v = Store.markOf(k);
    let s = !ok ? 1 : secs <= this.limit(q.a) && !again ? 3 : 2;
    if (!round && s === 2 && v % 4 === 3) s = 3;
    Store.mark(k, (Math.floor(v / 4) + 1) * 4 + s);
    Store.mark('tt:top', this.count(3));
    return s;
  },
  ask([a, b], again) {
    const own = Store.data.mistakes.find(x => x.t === `${a} × ${b}` || x.t === `${b} × ${a}`), [x, y] = own ? twoNums(own.t, '×') : Math.random() < 0.5 ? [a, b] : [b, a];
    const q = Q(`${x} × ${y}`, x * y); q.k = 'mul'; if (again) q.again = true; return q;
  },
  /* the sums of one round: first the wrong ones, then the slow ones, then the ones that were never asked. Green ones only fill the gaps */
  round() {
    const weak = [...shuffle(this.of(1)), ...shuffle(this.of(2))], fresh = shuffle(this.of(0)), known = shuffle(this.of(3));
    const want = [...weak.slice(0, fresh.length ? this.OLD : this.N), ...fresh, ...(fresh.length ? weak.slice(this.OLD) : [])].slice(0, this.N);
    const l = want.slice(), n = want.length ? clamp(want.length * 2, 10, this.N) : this.N;
    if (l.length < n) l.push(...shuffle(want).slice(0, n - l.length));                             // few left: each of them twice
    if (l.length < n) l.push(...known.slice(0, n - l.length));
    return this.spread(l).map(p => this.ask(p));
  },
  /* the same sum, or the same answer, not close together */
  spread(l) {
    let best = l, least = 1e9;
    for (let i = 0; i < 80 && least; i++) {
      const o = shuffle(l); let bad = 0;
      o.forEach((p, j) => { if (j && o[j - 1][0] * o[j - 1][1] === p[0] * p[1]) bad++; for (let k = 1; k < 4; k++) if (j >= k && o[j - k] === p) bad += 4 - k; });
      if (bad < least) { least = bad; best = o; }
    }
    return best;
  },
  /* a sum that went wrong comes back three questions later. qs = the round, i = the next question. The round stays as long as it was */
  back(qs, i) {
    const p = this.pair(qs[i - 1]), at = i + 3, same = q => { const m = this.pair(q); return m[0] * m[1] === p[0] * p[1] && Math.min(...m) === Math.min(...p); };
    if (at >= qs.length || qs.slice(i).some(same)) return false;
    qs.splice(at, 0, this.ask([Math.min(...p), Math.max(...p)], true)); qs.pop();
    return true;
  },
  /* how to remember one: [text] for the simple ones, steps for the others (see howOf) */
  tip(a, b) {
    const [x, y] = [Math.min(a, b), Math.max(a, b)];
    if (y === 10 || x === 10) { const n = x === 10 ? y : x; return `Times 10: write a 0 behind the ${n}.`; }
    if (x === 2 && y < 11) return `Two times is double: ${y} + ${y}.`;
    return '';
  },
};

/* ---------- sums that disappear ---------- */
const Hide = {
  PEEK: 3,                                                         // looking again costs so many seconds
  on: () => !!Store.data.settings.hide,
  /* two seconds; a longer text stays a bit longer */
  secs(q) { return Math.min(8, 2 + Math.max(0, plain(q.t).length - 10) * 0.12); },
  key: (diff, idx) => `hd:${diff}-${idx}`,
  done: (diff, idx) => Store.markOf(Hide.key(diff, idx)) > 0,
  count: () => Object.keys(Store.data.marks).filter(k => k.startsWith('hd:')).length,
};

/* ---------- jump ahead ---------- */
const Jump = {
  N: 10, PASS: 8, SHOW: 5,
  /* where the player is now: a number from 0 to 99 */
  here() { const n = Store.nextLevel(); return DIFFS.findIndex(D => D.id === n.diff) * 25 + n.idx; },
  /* where the player is in one difficulty: the first level that is not passed, after the last jump */
  front(d) { const id = DIFFS[d].id; for (let i = Store.passedGate(id) + 1; i < 25; i++) if (!Store.levelStars(id, i)) return d * 25 + i; return d * 25 + 25; },
  /* where the jump to a level begins: in the same difficulty when the player has begun it, or else at the next level */
  from(at) { const f = this.front(Math.floor(at / 25)), h = this.here(); return f % 25 || h >= at ? f : h; },
  /* a chapter to jump to: { at: its first level (0 to 99), d, idx, skip: how many levels are jumped over, name } */
  to(at) { const d = Math.floor(at / 25), idx = at % 25; return { at, d, idx, skip: at - this.from(at), name: LEVELS[DIFFS[d].id][idx].ch }; },
  /* the next chapters */
  list(from = this.here()) {
    const out = [];
    for (let at = (Math.floor(from / 5) + 1) * 5; at < 100 && out.length < this.SHOW; at += 5) { const x = this.to(at); if (x.skip > 1) out.push(x); }
    return out;
  },
  /* the one to offer first: a real step, not just one or two levels */
  first(l) { return l.find(x => x.skip >= 4) || l[l.length - 1]; },
  /* ten questions from the levels that would be jumped over, each a bit harder than the one before */
  set(to) {
    const from = this.from(to.at), no = x => x.d * 25 + x.i, end = LADDER.filter(x => no(x) < to.at).length, start = Math.min(LADDER.filter(x => no(x) < from).length, end - 4), pool = LADDER.slice(Math.max(0, start), end);
    return makeSet(Array.from({ length: this.N }, (_, k) => pool[Math.floor((k + 0.5) / this.N * pool.length)].l.g), this.N);
  },
  /* passed: everything before is open, and the next level is the first one of that chapter */
  open(to) { Store.mark('lv:pos', to.d * 20 + to.idx / 5 * 4 + 1); Store.data.last.diff = DIFFS[to.d].id; Store.save(); },
  /* the last three levels before this one were right and fast: then the levels are too easy */
  easy(from = this.here()) {
    let n = 0;
    for (let i = from - 1; i >= 0 && n < 3; i--) {
      const D = DIFFS[Math.floor(i / 25)], idx = i % 25;
      if (Store.levelStars(D.id, idx) < 2 || !(Store.data.times[D.id + '-' + idx] <= (LEVELS[D.id][idx].par || D.par) * QUESTIONS_PER_LEVEL * 0.7)) return false;
      n++;
    }
    return n === 3 && this.list(from).length > 0;
  },
};

/* ---------- how fast you are, and how fast you were ---------- */
/* Only sums of the same kind can be compared. Each kind has a mark for every day it was played:
   'sp:t2:20809' = right answers that day × 1000 + the seconds for one, in tenths. It only goes up, like all marks. */
const PACE = [
  ['p1', 'Small plus sums', '7 + 8'], ['p2', 'Two-digit plus', '47 + 38'], ['p3', 'Plus with hundreds', '347 + 285'],
  ['m1', 'Small minus sums', '15 − 8'], ['m2', 'Two-digit minus', '83 − 29'], ['m3', 'Minus with hundreds', '726 − 88'],
  ['t1', 'Times tables', '7 × 8'], ['t2', 'Two digits × one', '46 × 7'], ['t3', 'Two digits × two', '47 × 36'], ['t4', 'Hundreds × one', '324 × 6'],
  ['d1', 'Division tables', '56 ÷ 7'], ['d2', 'Bigger division', '168 ÷ 7'], ['c1', 'Easy percents', '25% of 80'], ['c2', 'Any percent', '35% of 80'],
  ['f1', 'Fractions of a number', '3/4 of 24'], ['s1', 'Squares', '14²'], ['s2', 'Square roots', '√144'],
].map(([id, name, eg]) => ({ id, name, eg }));
const Pace = {
  MIN: 5,                                                          // so many right answers make one point of the chart
  KEEP: 20,                                                        // days that are kept, and the first one
  day: k => { const [y, m, d] = (k || dayKey()).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); },
  date: n => new Date(n * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  /* which kind a question is, or '' */
  kind(q) {
    const t = asText(q.t), size = n => n <= 20 ? 1 : n < 100 ? 2 : n < 1000 ? 3 : 0, two = op => twoNums(t, op);
    let m;
    if ((m = two('+'))) { const s = size(Math.max(...m)); return s ? 'p' + s : ''; }
    if ((m = two('−'))) { const s = size(m[0]); return s ? 'm' + s : ''; }
    if ((m = two('×'))) {
      const [a, b] = [Math.min(...m), Math.max(...m)];
      if (b <= 12) return 't1';
      if (m.some(v => v >= 10 && v % 10 === 0)) return '';            // only zeros to count
      return a < 10 ? (b < 100 ? 't2' : b < 1000 ? 't4' : '') : b < 100 ? 't3' : '';
    }
    if ((m = two('÷'))) return m[1] <= 12 && m[0] / m[1] <= 12 ? 'd1' : m[1] % 10 === 0 ? '' : 'd2';
    if ((m = t.match(/^(\d+)% of \d+$/))) return [10, 20, 25, 50, 75, 100].includes(+m[1]) ? 'c1' : 'c2';
    return /^\d+\/\d+ of \d+$/.test(t) ? 'f1' : /^\d+\^2$/.test(t) ? 's1' : /^√\d+$/.test(t) ? 's2' : '';
  },
  /* a right answer. One long moment (the door, the phone) does not count more than three normal ones */
  note(q, secs, day = this.day()) {
    const id = this.kind(q); if (!id || !(secs > 0) || secs > 90) return;
    const k = `sp:${id}:${day}`, v = Store.markOf(k), n = Math.floor(v / 1000), was = v % 1000 / 10;
    if (n >= 998) return;
    const s = n >= 3 ? Math.min(secs, was * 3) : Math.min(secs, 60);
    Store.mark(k, (n + 1) * 1000 + clamp(Math.round((was * n + s) / (n + 1) * 10), 1, 999));
  },
  days(id) { const p = `sp:${id}:`; return Object.keys(Store.data.marks).filter(k => k.startsWith(p)).map(k => { const v = Store.markOf(k); return { day: +k.slice(p.length), n: Math.floor(v / 1000), s: v % 1000 / 10 }; }).filter(x => x.n && x.day).sort((a, b) => a.day - b.day); },
  /* the points of the chart: days with too few answers go together with the next one */
  line(id) {
    const out = []; let cur = null;
    const add = (p, x) => ({ day: x.day, n: p.n + x.n, s: (p.s * p.n + x.s * x.n) / (p.n + x.n) });
    for (const x of this.days(id)) { cur = cur ? add(cur, x) : { ...x }; if (cur.n >= this.MIN) { out.push(cur); cur = null; } }
    if (cur && out.length) out[out.length - 1] = add(out[out.length - 1], cur);
    return out;
  },
  /* { id, name, from, to, less: how much faster (0.4 = 40%), line } of every kind that was played enough, the best news first */
  all() {
    return PACE.map(P => { const line = this.line(P.id), from = line[0], to = line[line.length - 1]; return { ...P, line, from, to, less: line.length > 1 ? 1 - to.s / from.s : 0 }; })
      .filter(x => x.line.length).sort((a, b) => (b.line.length > 1) - (a.line.length > 1) || b.less - a.less);
  },
  /* the best news, when there is some */
  best() { const x = this.all()[0]; return x && x.less >= 0.08 ? x : null; },
  /* old days go, the first one stays: it is what you compare with */
  trim() { for (const P of PACE) { const l = this.days(P.id); l.slice(1, -this.KEEP).forEach(x => { delete Store.data.marks[`sp:${P.id}:${x.day}`]; }); } },
};

/* what is learned from one answer. o: { round, again } for the times tables, look = the player looked at a hidden sum again.
   The time of those says something else: a round of the map asks the hard ones only */
const learnFrom = (q, ok, secs, o = {}) => { Tables.note(q, ok, secs, o); if (!o.look) Rate.take(q, ok, secs); if (ok && !o.look && !o.round) Pace.note(q, secs); };

/* ---------- favorite games, and games that are not for you ---------- */
/* marks that go up by one with every tap (odd = on), so they stay the same on all devices */
const isFav = id => Store.markOf('f:' + id) % 2 === 1;
const flip = k => Store.mark(k, Store.markOf(k) + 1);
const flipFav = id => { flip('f:' + id); if (isFav(id) && isOut(id)) flip('nx:' + id); Store.save(); };
const flipOut = id => { flip('nx:' + id); if (isOut(id) && isFav(id)) flip('f:' + id); Store.save(); };
const favGames = () => GAMES.filter(g => isFav(g.id));
const Find = {
  N: 8, SECS: 30,
  /* games that were not judged yet */
  left() { return GAMES.filter(g => !Store.markOf('fv:' + g.id) && !isFav(g.id) && !isOut(g.id)); },
  begun: () => Object.keys(Store.data.marks).some(k => k.startsWith('fv:')),
  /* the next eight: from every shelf in turn, the ones that were never played first */
  pick() {
    const fresh = l => shuffle(l).sort((a, b) => !!Store.game(a.id).plays - !!Store.game(b.id).plays), by = shuffle(CATS.map(c => fresh(this.left().filter(g => g.cat === c.id)))), out = [];
    while (out.length < this.N && by.some(l => l.length)) for (const l of by) if (l.length && out.length < this.N) out.push(l.shift().id);
    return out;
  },
  /* up = true, false, or null for "not sure" */
  vote(id, up) {
    Store.mark('fv:' + id);
    if (up !== null && up !== isFav(id)) flipFav(id);
    if (up !== null && !up !== isOut(id)) flipOut(id);
    Store.save();
  },
};
