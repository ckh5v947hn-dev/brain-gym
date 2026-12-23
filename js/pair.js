'use strict';
/* Two on one screen: two players, the same sum, four answers each. The first right tap gets the point. A wrong tap locks you out of that sum. */
const PAIR_C = ['#4da3ff', '#ff8a4d'];
const Pair = {
  GOALS: [5, 7, 10], LEVELS: ['Easy', 'Medium', 'Hard'],
  /* wrong answers that look possible: one off, ten off, the digits swapped, a neighbour in the times table */
  wrongs(q) {
    const a = q.a, p = plain(q.t), ns = (p.match(/\d+/g) || []).map(Number), out = new Set(), add = v => { if (Number.isInteger(v) && v >= 0 && v !== a && v < 100000) out.add(v); };
    const pool = [a + 1, a - 1, a + 10, a - 10, a + 2, a - 2];
    if (a >= 12) { const s = String(a), t = s.slice(0, -2) + s.slice(-1) + s.slice(-2, -1); if (t[0] !== '0') pool.push(+t); }
    if (/×/.test(p) && ns.length === 2) pool.push(a + ns[0], a - ns[0], a + ns[1], a - ns[1]);
    if (a >= 100) pool.push(a + 100, a - 100);
    for (const v of shuffle(pool)) { add(v); if (out.size === 3) break; }
    for (let k = 3; out.size < 3; k++) add(a + k);
    return [...out];
  },
  /* one sum with four answers. seen = the sums asked already */
  make(lv, seen = new Set()) {
    const g = exprGen(lv), q = tryGen(g, x => Number.isInteger(x.a) && x.a >= 0 && x.a < 10000 && !choicesOf(x) && !x.pre && !x.suf && !seen.has(x.t), 300);
    const options = shuffle([q.a, ...this.wrongs(q)]);
    seen.add(q.t);
    return { t: q.t, a: q.a, options, answer: options.indexOf(q.a) };
  },
  count: () => Store.markOf('pp:n'),
};
