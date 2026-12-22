'use strict';
/* The faster way: after a round, the sums that were right but slow come back with a quicker way to do them.
   No screen code here (tests/faster_test.js runs it on its own). The screens are in learnui.js. */

/* sums in words, and the trick that helps with them (the others say it themselves with fit, see tricks.js) */
const FAST_WORDS = [
  [/^\$\d+ with \d+% off$/, 'off'], [/^\$\d+ bill, \d+% tip\. How much is the tip\?$/, 'tip'], [/^Average of \d+, \d+, \d+$/, 'avg'], [/^√\d{3,4}$/, 'root'],
  [/^\$\d+ goes (up|down) \d+%, then (up|down) \d+%\. Price now\?$/, 'updown'],
];
/* the tricks work for more sums than they are good for: here a trick has to be really quicker */
const FAST_IF = {
  x5: x => rest(x, 5) % 10, dbl: x => rest(x, 4, 8) % 10, x25: x => rest(x, 25) % 2 === 0, zero: x => !has(x, 10, 100, 1000),
  round: x => Math.min(x.a, x.b) > 9 && x.a % 10 && x.b % 10 && (x.op === '+' || x.a % 10 < x.b % 10), ltr: x => Math.min(x.a, x.b) > 9 && x.a % 10 && x.b % 10,
  gap: x => x.b % 10 && (x.a % 100 === 0 || (x.a - x.b < 20 && x.a % 10 < x.b % 10)), shift: x => x.b % 10 > 5 && x.b > 100,
  part: x => both(x, v => v > 10), x19: x => x.a % 10 && x.b % 10, sqk: x => x.a > 12 && x.a % 10, divp: x => x.b !== 10 && x.a / x.b > 10, root: x => x.a > 160 && x.a % 100,
  pct10: x => x.a !== 10, pct1: x => x.a < 13 && x.a !== 10 && x.b % 50 === 0, swap: x => x.a !== 10, off: x => ![50, 25, 75].includes(x.b), tip: x => x.b !== 10 && x.b !== 50,
  avg: x => Math.max(...x.n) - Math.min(...x.n) < 13,
};
/* questions without a trick of their own, but with a good way through them (from explain.js) */
const FAST_MORE = [
  /^\d+ [+−×÷] \d+$/, /^\d+\^2$/, /^Double \d+$/, /^[\d.]+% of \d+$/, /^(Increase|Decrease) \d+ by \d+%$/, /^\d+ is what % of \d+\?$/, /^\$\d+ bill \+ (10|15|20|25)% tip\. Total\?$/, /^\$\d+ with \d+% off$/,
  /^After .*%/, /^From \d+ to \d+ is □%/, /… \+ \d+$/, /^How many minutes from/, /^\d+ things at \$/, /^\d+\^2 − \d+\^2$/, /^(0\.5|0\.25|0\.75|1\.5|2\.5) × [\d.]+$/, /^[\d.]+ × (0\.5|0\.25|0\.75|1\.5|2\.5)$/,
  /^\d+ km\/h for \d+ minutes/, /^\d+ km at \d+ km\/h/, /weeks\)\?$/,
];
const Faster = {
  N: 3,                                                            // at most so many after one round
  LEAST: 5,                                                        // nothing under so many seconds is called slow
  AWAY: 100,                                                       // and nothing over this: the player was not there
  /* about how long the quick way takes: a moment to see it, the steps, and typing the answer */
  goal: (steps, a) => 1.3 + steps.length * 1.1 + String(a).length * 0.35,
  /* small sums are learned by heart (that is what the times table map is for) */
  small(t, a) {
    const m = twoNums(t, '×') || twoNums(t, '÷'); if (m) return t.includes('×') ? Math.max(...m) <= 12 : m[1] <= 12 && a <= 12;
    const s = twoNums(t, '+') || twoNums(t, '−'), p = t.match(/^(\d+)\^2$/); return (!!s && Math.max(...s) <= 20) || (!!p && +p[1] <= 12);
  },
  /* the quickest way for a question: { id: the trick or null, steps }, or null when there is nothing better */
  way(q) {
    const t = asText(q.t), x = sumOf(q); if (choicesOf(q) || this.small(t, q.a)) return null;
    const all = [], add = (id, s, more) => {
      if (!s || !s.length || s.length > 5 || !sameNum(String(s[s.length - 1][1]), q.a) || s.some(r => !(r[1] > 0) || this.dp(r[1]) > 2)) return;
      if (s.length === 1 && s[0][0] === t) return;                                                                  // that is the question itself
      all.push({ id, steps: s, cost: s.length + more });
    };
    const trick = T => { if (!FAST_IF[T.id] || FAST_IF[T.id](x)) try { add(T.id, T.way(x), T.rest ? 0.4 : 0); } catch (e) { /* not for this sum */ } };
    if (x.op) TRICKS.forEach(T => { if (T.fit && T.fit(x)) trick(T); });
    for (const [re, id] of FAST_WORDS) if (re.test(t)) trick(trickOf(id));
    if (FAST_MORE.some(re => re.test(t))) { const s = explain(q); if (s && s.length > 1) add(null, s, 0.2); }
    all.sort((a, b) => a.cost - b.cost);
    return all[0] ? { id: all[0].id, steps: all[0].steps } : null;
  },
  dp: v => (String(tidy(v)).split('.')[1] || '').length,
  /* what to show after a round. qs = the questions, log = [[topic, right?, seconds], ...]: { t, a, pre, suf, k, secs, id, steps }, the slowest first, every trick once */
  of(qs, log) {
    const out = [];
    log.forEach(([, ok, secs], i) => {
      const q = qs[i]; if (!q || !ok || q.tr || secs < this.LEAST || secs > this.AWAY) return;
      const w = this.way(q); if (!w) return;
      const slow = secs / this.goal(w.steps, q.a); if (slow >= 1.6) out.push({ t: q.t, a: q.a, pre: q.pre, suf: q.suf, k: q.k, secs, slow, ...w });
    });
    out.sort((a, b) => b.slow - a.slow);
    return out.filter((x, i) => out.findIndex(y => (y.id || asText(y.t).replace(/\d+/g, '#')) === (x.id || asText(x.t).replace(/\d+/g, '#'))) === i).slice(0, this.N);
  },
  /* the quick way in one line: "16 ÷ 4 = 4, then 4 × 100" */
  line(steps) {
    const N = steps.length, low = s => /^(Half|Double|From|Guess|The) /.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
    const say = ([l, r], i) => {
      const m = l.match(/^(\d+), then (\d+)$/), three = l.match(/^(\d+), then (\d+), then (\d+)$/), end = i === N - 1;
      if (m) return `write ${m[2]} behind ${m[1]}`; if (three) return `${/carry/.test(steps[0][2]) ? 'carry the 1 and ' : ''}write ${three.slice(1).join(', ')}`;
      const s = i ? low(l) : l; return end ? s : `${s} = ${r}`;
    };
    if (/^√/.test(steps[N - 1][0])) return `${say(steps[0], 0)} and ${say(steps[1], 1)}. ${steps[2][2][0].toUpperCase() + steps[2][2].slice(1)}`;      // a root lies between two tens
    const l = steps.map(say); return N < 2 ? l[0] : `${l.slice(0, -1).join(', ')}, then ${l[N - 1]}`;
  },
  /* another sum for the same way, as close to the first one as possible */
  shape: t => asText(t).replace(/\d+/g, m => '#'.repeat(Math.min(m.length, 3))),
  kind: steps => steps.map(r => r[0].replace(/\d+\.\d+/g, '#.').replace(/\d+/g, '#')).join(),              // what is done in the steps, without the numbers
  twin(x) {
    const T = x.id && trickOf(x.id), was = asText(x.t), s = sumOf(x), look = this.shape(x.t), loose = t => this.shape(t).replace(/#+/g, '#'), kind = this.kind(x.steps);
    const fair = q => { if (asText(q.t) === was || q.a === x.a || loose(q.t) !== loose(x.t)) return false; const w = this.way(q); return !!w && w.id === x.id && w; };
    const alike = q => { const w = fair(q); return !!w && this.kind(w.steps) === kind; };
    const near = q => this.shape(q.t) === look && (q.a % 100 !== 0 || x.a % 100 === 0) && alike(q) && (!T || !s.op || s.op === '−' || sumOf(q).n.some(v => s.n.includes(v)));
    /* first from the trick itself, then from the levels */
    const from = (gen, test, n) => { for (let i = 0; i < n; i++) { const q = gen(); if (test(q)) return q; } return null; };
    const gens = DIFFS.flatMap(D => LEVELS[D.id].filter(l => !l.cp && !l.final)).filter(L => from(L.g, q => loose(q.t) === loose(x.t), 12)).map(L => L.g);
    const levels = test => { for (const g of gens) { const q = from(g, test, 80); if (q) return q; } return null; };
    const q = (T && from(T.gen, near, 200)) || levels(near) || (T && from(T.gen, alike, 200)) || levels(alike) || levels(fair) || { t: x.t, a: x.a, pre: x.pre, suf: x.suf };
    q.k = x.k || trickTopicOf(q); return q;
  },
  /* 9.04 -> "9 seconds" */
  secs: s => { const v = s < 10 ? Math.round(s * 10) / 10 : Math.round(s); return `${v} second${v === 1 ? '' : 's'}`; },
  count: () => Store.markOf('fw:n'),
  /* the new sum was answered alone */
  done(q, ok, secs) {
    const t = Store.data.totals; t.answered++; t.seconds += Math.round(secs); if (ok) { t.correct++; Store.mark('fw:n', this.count() + 1); }
    Store.tally([[q.k, ok, secs]]); Store.save();
  },
};
const trickTopicOf = q => /%/.test(q.t) ? 'pct' : /<sup>|√/.test(q.t) ? 'pow' : /×/.test(q.t) ? 'mul' : /÷/.test(q.t) ? 'div' : /−/.test(q.t) ? 'sub' : /^Average/.test(q.t) ? 'mix' : 'add';
