'use strict';
/* Find the mistake: a sum worked out step by step, and one step is wrong. The steps after it carry the mistake on, so only that one step is false.
   A kind makes { t, steps }. A step is { l: v => what is worked out, f: v => the number, s: [slips] }, v = the numbers of the steps before it.
   A slip is { f: (v, r) => the wrong number, y: (r, w, v) => why it is wrong }, r = the right number. */
const SPOT_C = '#ff8a4d';
const Spot = {
  N: 6, LEVELS: ['Easy', 'Medium', 'Hard'],
  not: lab => ({ y: (r, w) => `${lab} is ${r}, not ${w}.` }),
  KINDS: [
    { id: 'addr', lv: 0, make() {
      const a = tryGen(() => R(23, 68), v => v % 10 !== 0), b = R(1, 4) * 10 + pick([7, 8, 9]), up = Math.ceil(b / 10) * 10, over = up - b;
      return { t: `${a} + ${b}`, steps: [
        { l: () => `${a} + ${up}`, f: () => a + up, s: [10, -10].map(d => ({ f: () => a + up + d, y: (r, w) => `${a} + ${up} is ${r}, not ${w}. Only the tens change.` })) },
        { l: v => `${over} too many, so ${v[0]} − ${over}`, f: v => v[0] - over, s: [{ f: v => v[0] + over, y: (r, w, v) => `${up} is ${over} more than ${b}. So ${over} must come off again: ${v[0]} − ${over} = ${r}.` }] },
      ] };
    } },
    { id: 'subr', lv: 0, make() {
      const b = R(1, 4) * 10 + pick([7, 8, 9]), a = R(b + 14, 96), up = Math.ceil(b / 10) * 10, over = up - b;
      return { t: `${a} − ${b}`, steps: [
        { l: () => `${a} − ${up}`, f: () => a - up, s: [10, -10].map(d => ({ f: () => a - up + d, y: (r, w) => `${a} − ${up} is ${r}, not ${w}. Only the tens change.` })) },
        { l: v => `${over} too many taken, so ${v[0]} + ${over}`, f: v => v[0] + over, s: [{ f: v => v[0] - over, y: (r, w, v) => `${up} is ${over} more than ${b}. So ${over} must come back: ${v[0]} + ${over} = ${r}.` }] },
      ] };
    } },
    { id: 'part1', lv: 0, make() {
      const T = R(2, 8) * 10, o = R(2, 9), k = R(3, 8);
      return { t: `${T + o} × ${k}`, steps: [
        { l: () => `${T} × ${k}`, f: () => T * k, s: [{ f: () => T * k / 10, y: r => `${T} × ${k} is ${T / 10} × ${k} with a zero behind: ${r}. The zero got lost.` }] },
        { l: () => `${o} × ${k}`, f: () => o * k, s: [1, -1].map(d => ({ f: () => o * (k + d), y: (r, w) => `${o} × ${k} is ${r}, not ${w}.` })) },
        { l: v => `${v[0]} + ${v[1]}`, f: v => v[0] + v[1], s: [10, -10].map(d => ({ f: v => v[0] + v[1] + d, y: (r, w, v) => `${v[0]} + ${v[1]} is ${r}, not ${w}. Count the tens again.` })) },
      ] };
    } },
    { id: 'x5', lv: 0, make() {
      const n = tryGen(() => R(6, 49) * 2, v => v % 10 !== 0);
      return { t: `${n} × 5`, steps: [
        { l: () => `${n} × 10`, f: () => n * 10, s: [{ f: () => n * 100, y: r => `Times 10 puts one zero behind the number, not two: ${r}.` }] },
        { l: v => `Half of ${v[0]}`, f: v => v[0] / 2, s: [10, -10, 5].map(d => ({ f: v => v[0] / 2 + d, y: (r, w, v) => `Half of ${v[0]} is ${r}, not ${w}.` })) },
      ] };
    } },
    { id: 'x9', lv: 1, make() {
      const n = tryGen(() => R(13, 48), v => v % 10 !== 0);
      return { t: `${n} × 9`, steps: [
        { l: () => `${n} × 10`, f: () => n * 10, s: [{ f: () => n * 10 + n, y: r => `${n} × 10 is just ${n} with a zero behind: ${r}.` }] },
        { l: v => `${v[0]} − ${n}`, f: v => v[0] - n, s: [{ f: v => v[0] + n, y: (r, w, v) => `9 is one less than 10. So ${n} comes off once: ${v[0]} − ${n} = ${r}.` }, { f: v => v[0] - n + 10, y: (r, w, v) => `${v[0]} − ${n} is ${r}, not ${w}. Count the tens again.` }] },
      ] };
    } },
    { id: 'pct15', lv: 1, make() {
      const n = R(2, 12) * 20;
      return { t: `15% of ${n}`, steps: [
        { l: () => `10% of ${n}`, f: () => n / 10, s: [{ f: () => n / 100, y: (r, w) => `10% is the number divided by 10. That is ${r}, not ${w}.` }] },
        { l: v => `5% is half of ${v[0]}`, f: v => v[0] / 2, s: [{ f: v => v[0] * 2, y: (r, w, v) => `5% is half of 10%, not double. Half of ${v[0]} is ${r}.` }] },
        { l: v => `${v[0]} + ${v[1]}`, f: v => v[0] + v[1], s: [1, -1].map(d => ({ f: v => v[0] + v[1] + d, y: (r, w, v) => `${v[0]} + ${v[1]} is ${r}, not ${w}.` })) },
      ] };
    } },
    { id: 'off', lv: 1, make() {
      const P = pick([40, 50, 60, 80, 90, 120, 150, 200]), d = pick([20, 30, 40]);
      return { t: `$${P} with ${d}% off`, steps: [
        { l: () => `10% of ${P}`, f: () => P / 10, s: [{ f: () => P / 5, y: (r, w) => `10% is the number divided by 10. That is ${r}, not ${w}.` }] },
        { l: v => `${d}% is ${d / 10} × ${v[0]}`, f: v => v[0] * d / 10, s: [1, -1].map(k => ({ f: v => v[0] * (d / 10 + k), y: (r, w, v) => `${d / 10} × ${v[0]} is ${r}, not ${w}.` })) },
        { l: v => `${P} − ${v[1]}`, f: v => P - v[1], s: [{ f: v => P + v[1], y: (r, w, v) => `"Off" means the price goes down: ${P} − ${v[1]} = ${r}.` }, { f: v => P - v[1] + 10, y: (r, w, v) => `${P} − ${v[1]} is ${r}, not ${w}.` }] },
      ] };
    } },
    { id: 'div4', lv: 1, make() {
      const n = R(13, 49) * 4;
      const half = { s: [10, -10, 5, -5].map(d => ({ f: (v, r) => r + d, y: (r, w, v, lab) => `${lab} is ${r}, not ${w}.` })) };
      return { t: `${n} ÷ 4`, steps: [
        Object.assign({ l: () => `Half of ${n}`, f: () => n / 2 }, half),
        Object.assign({ l: v => `Half of ${v[0]}`, f: v => v[0] / 2 }, half),
      ] };
    } },
    { id: 'gap', lv: 1, make() {
      const b = pick([100, 100, 200]), a = tryGen(() => R(23, b - 22), v => v % 10 !== 0), mid = Math.ceil(a / 10) * 10, one = a % 10;
      return { t: `${b} − ${a}`, steps: [
        { l: () => `From ${a} up to ${mid}`, f: () => mid - a, s: [{ f: () => (one === 5 ? 6 : one), y: (r, w) => `From ${a} up to ${mid} is ${r}, because ${one} + ${r} = 10. Not ${w}.` }, { f: () => mid - a + 1, y: (r, w) => `From ${a} up to ${mid} is ${r}, not ${w}.` }] },
        { l: () => `From ${mid} up to ${b}`, f: () => b - mid, s: [10, -10].map(d => ({ f: () => b - mid + d, y: (r, w) => `From ${mid} up to ${b} is ${r}, not ${w}.` })) },
        { l: v => `${v[0]} + ${v[1]}`, f: v => v[0] + v[1], s: [10, -1].map(d => ({ f: v => v[0] + v[1] + d, y: (r, w, v) => `${v[0]} + ${v[1]} is ${r}, not ${w}.` })) },
      ] };
    } },
    { id: 'pct1', lv: 1, make() {
      const n = pick([200, 300, 400, 500, 600, 800]), p = R(3, 9);
      return { t: `${p}% of ${n}`, steps: [
        { l: () => `1% of ${n}`, f: () => n / 100, s: [{ f: () => n / 10, y: (r, w) => `1% is the number divided by 100. That is ${r}, not ${w}.` }] },
        { l: v => `${v[0]} × ${p}`, f: v => v[0] * p, s: [1, -1].map(d => ({ f: v => v[0] * (p + d), y: (r, w, v) => `${v[0]} × ${p} is ${r}, not ${w}.` })) },
      ] };
    } },
    { id: 'frac', lv: 1, make() {
      const n = R(6, 24) * 4;
      return { t: `75% of ${n}`, steps: [
        { l: () => `A quarter of ${n}`, f: () => n / 4, s: [{ f: () => n / 2, y: (r, w) => `A quarter is half of the half. Half of ${n} is ${w}, and half of that is ${r}.` }, { f: () => n / 4 + 1, y: (r, w) => `A quarter of ${n} is ${r}, not ${w}.` }] },
        { l: v => `75% is three quarters: ${v[0]} × 3`, f: v => v[0] * 3, s: [{ f: v => v[0] * 2, y: (r, w, v) => `${v[0]} × 3 is ${r}. ${w} is only two quarters, and that is 50%.` }, { f: v => v[0] * 3 + 3, y: (r, w, v) => `${v[0]} × 3 is ${r}, not ${w}.` }] },
      ] };
    } },
    { id: 'part2', lv: 2, make() {
      const a = tryGen(() => R(12, 49), v => v % 10 !== 0), bt = R(2, 6) * 10, bo = R(2, 8);
      return { t: `${a} × ${bt + bo}`, steps: [
        { l: () => `${a} × ${bt}`, f: () => a * bt, s: [{ f: () => a * bt / 10, y: r => `${a} × ${bt} is ${a} × ${bt / 10} with a zero behind: ${r}. The zero got lost.` }, { f: () => a * bt + 100, y: (r, w) => `${a} × ${bt} is ${r}, not ${w}.` }] },
        { l: () => `${a} × ${bo}`, f: () => a * bo, s: [1, -1].map(d => ({ f: () => a * (bo + d), y: (r, w) => `${a} × ${bo} is ${r}, not ${w}. That is one ${a} too ${d > 0 ? 'many' : 'few'}.` })) },
        { l: v => `${v[0]} + ${v[1]}`, f: v => v[0] + v[1], s: [100, -100, 10].map(d => ({ f: v => v[0] + v[1] + d, y: (r, w, v) => `${v[0]} + ${v[1]} is ${r}, not ${w}.` })) },
      ] };
    } },
    { id: 'sq5', lv: 2, make() {
      const t = R(2, 9);
      return { t: `${t}5²`, steps: [
        { l: () => `${t} × ${t + 1}`, f: () => t * (t + 1), s: [{ f: () => t * (t + 1) + (t > 5 ? -1 : 1) * (t + 1), y: (r, w) => `${t} × ${t + 1} is ${r}, not ${w}.` }] },
        { l: v => `${v[0]}, then 25`, f: v => v[0] * 100 + 25, s: [{ f: v => v[0] * 100 + 50, y: r => `5 × 5 is 25. So the number ends in 25, not in 50: ${r}.` }] },
      ], pre: [{ f: () => t * t, y: r => `It is ${t} × ${t + 1} = ${r}: the tens digit times the next number up. Not ${t} × ${t}.` }] };
    } },
    { id: 'near', lv: 2, make() {
      const p = R(2, 9), q = tryGen(() => R(2, 9), v => v !== p), a = 100 - p, b = 100 - q, two = n => String(n).padStart(2, '0');
      return { t: `${a} × ${b}`, steps: [
        { l: () => `${a} − ${q}`, f: () => a - q, s: [{ f: () => a - p, y: r => `Take away the gap of the other number. ${b} is ${q} short of 100, so ${a} − ${q} = ${r}.` }] },
        { l: () => `The gaps: ${p} × ${q}`, f: () => p * q, s: [{ f: () => p + q, y: r => `The two gaps are multiplied, not added: ${p} × ${q} = ${r}.` }] },
        { l: v => `${v[0]}, then ${two(v[1])}`, f: v => v[0] * 100 + v[1], s: [{ f: v => v[0] * 100 + v[1] + 100, y: (r, w, v) => `${v[0]}, then ${two(v[1])} gives ${r}, not ${w}.` }] },
      ] };
    } },
    { id: 'x11', lv: 2, make() {
      const a = R(1, 7), b = tryGen(() => R(1, 8), v => v !== a && a + v <= 9 && a + v >= 3);
      return { t: `11 × ${a}${b}`, steps: [
        { l: () => `${a} + ${b}`, f: () => a + b, s: [{ f: () => a + b - 1, y: (r, w) => `${a} + ${b} is ${r}, not ${w}.` }] },
        { l: v => `${a}, then ${v[0]}, then ${b}`, f: v => a * 100 + v[0] * 10 + b, s: [{ f: v => b * 100 + v[0] * 10 + a, y: r => `The digits keep their places: ${a} in front and ${b} at the end. That gives ${r}.` }] },
      ] };
    } },
    { id: 'x25', lv: 2, make() {
      const n = R(3, 24) * 4;
      return { t: `${n} × 25`, steps: [
        { l: () => `${n} ÷ 4`, f: () => n / 4, s: [{ f: () => n / 2, y: r => `25 is a quarter of 100. So divide by 4, not by 2: ${n} ÷ 4 = ${r}.` }, { f: () => n / 4 + 1, y: (r, w) => `${n} ÷ 4 is ${r}, not ${w}.` }] },
        { l: v => `${v[0]} × 100`, f: v => v[0] * 100, s: [{ f: v => v[0] * 10, y: r => `Times 100 puts two zeros behind the number: ${r}.` }] },
      ] };
    } },
    { id: 'dh', lv: 2, make() {
      const a = pick([12, 14, 16, 18]), b = pick([15, 25, 35, 45]);
      return { t: `${a} × ${b}`, steps: [
        { l: () => `Half of ${a}`, f: () => a / 2, s: [{ f: () => a / 2 + 1, y: (r, w) => `Half of ${a} is ${r}, not ${w}.` }] },
        { l: () => `Double ${b}`, f: () => b * 2, s: [10, -10].map(d => ({ f: () => b * 2 + d, y: (r, w) => `Double ${b} is ${r}, not ${w}.` })) },
        { l: v => `${v[0]} × ${v[1]}`, f: v => v[0] * v[1], s: [1, -1].map(d => ({ f: v => v[0] * v[1] + d * v[1], y: (r, w, v) => `${v[0]} × ${v[1]} is ${r}, not ${w}.` })) },
      ] };
    } },
  ],
  /* one sum with its mistake. K = a kind. null when no clean mistake came out (the caller tries again) */
  build(K) {
    const M = K.make(), n = M.steps.length, right = [];
    M.steps.forEach(s => right.push(tidy(s.f(right))));
    const i = R(0, n - 1), S = M.steps[i], slips = [...S.s, ...(i === 0 && M.pre ? M.pre : [])], sl = pick(slips), before = right.slice(0, i), w = tidy(sl.f(before, right[i]));
    const fine = v => Number.isFinite(v) && v > 0 && isDec(v, 1) && v < 100000;
    if (!fine(w) || w === right[i]) return null;
    const vals = [...before, w];
    for (let j = i + 1; j < n; j++) vals.push(tidy(M.steps[j].f(vals)));
    if (!vals.every(fine) || !right.every(fine) || vals[n - 1] === right[n - 1]) return null;
    const lab = S.l(before);
    return { id: K.id, t: M.t, rows: M.steps.map((s, j) => [s.l(vals), vals[j]]), bad: i, fix: right[i], why: sl.y(right[i], w, before, lab), a: right[n - 1], got: vals[n - 1], money: /^\$/.test(M.t) };
  },
  one(K) { return tryGen(() => this.build(K), x => !!x, 200); },
  /* the sums of one round: mostly of that level, the first one a level easier, and the mistake not always in the same place */
  round(lv) {
    const own = shuffle(this.KINDS.filter(k => k.lv === lv)), low = shuffle(this.KINDS.filter(k => k.lv === Math.max(0, lv - 1)));
    const kinds = lv === 0 ? [...own, ...shuffle(own.slice())].slice(0, this.N) : [low[0], ...own, ...own].slice(0, this.N), out = [];
    for (const K of [kinds[0], ...shuffle(kinds.slice(1))]) {
      const prev = out[out.length - 1];
      out.push(tryGen(() => this.one(K), x => x && !out.some(o => o.t === x.t) && !(prev && out.length > 1 && prev.bad === x.bad && out[out.length - 2].bad === x.bad), 30));
    }
    return out;
  },
  key: lv => 'fm:' + lv,
  best: lv => Store.markOf('fm:' + lv),
  found: () => Store.markOf('fm:n'),
  open: lv => lv === 0 || Spot.best(lv - 1) >= 4,                 // 4 of 6 opens the next level
  save(lv, right) { Store.mark('fm:' + lv, right); Store.mark('fm:n', this.found() + right); },
};
