'use strict';
/* About how much? Rough answers instead of exact ones: six short lessons on rounding, and a quick round of ten.
   A question: { kind, t: the sum, a: the exact answer, r: the rounded sum, est: what the rounded sum gives, options: four numbers, answer: where the closest one stands }.
   A lesson step that asks carries prove: what tests/about_test.js needs to check that the right answer really is the right one.
   No screen code here. The screens are in newui.js. */

const ABOUT_C = '#4fd1c5';
const About = (() => {
  const { Tap, row, col, to, pickOne, card, sum } = HW;
  const fmt = v => String(tidy(v)), opts = l => pickOne(l.map(v => [String(v), fmt(v)]));
  const lead = v => { const p = 10 ** Math.floor(Math.log10(v)); return Math.round(v / p) * p; };          // one strong digit: 48 -> 50, 312 -> 300
  const off = (base, by) => { let v; do v = base + R(-by, by); while (v === base || v <= 0 || lead(v) !== lead(base)); return v; };      // a number near an easy one that still rounds to it

  /* ---------- the quick round ---------- */
  const spread = (est, step, a) => {                                        // four numbers, step apart, the right one anywhere
    const slot = R(0, 3), l = [0, 1, 2, 3].map(i => tidy(est + (i - slot) * step));
    return l[0] > 0 && new Set(l).size === 4 ? { options: l, answer: slot } : null;
  };
  const times = (est, a) => { const f = [0.5, 0.75, 1, 1.5, 2, 3], at = R(0, 2), l = f.slice(at, at + 4).map(k => tidy(est * k)); return l.includes(est) && l.every(Number.isInteger) ? { options: l, answer: l.indexOf(est) } : null; };
  const KINDS = {
    plus() { const A = R(2, 8) * 100, B = R(1, 7) * 100, a = off(A, 38), b = off(B, 38); return { t: `${a} + ${b}`, a: a + b, r: `${A} + ${B}`, est: A + B, o: e => spread(e, 100) }; },
    minus() { const B = R(1, 6) * 100, A = B + R(2, 5) * 100, a = off(A, 38), b = off(B, 38); return { t: `${a} − ${b}`, a: a - b, r: `${A} − ${B}`, est: A - B, o: e => spread(e, 100) }; },
    times() {
      if (R(0, 2) === 0) { const A = R(2, 8) * 100, b = R(3, 9), a = off(A, 30); return { t: `${a} × ${b}`, a: a * b, r: `${A} × ${b}`, est: A * b, o: times }; }
      const A = R(2, 9) * 10, B = R(2, 9) * 10, a = off(A, 3), b = off(B, 3); return { t: `${a} × ${b}`, a: a * b, r: `${A} × ${B}`, est: A * B, o: times };
    },
    div() { const b = R(3, 9), big = R(0, 1), q = R(2, 9) * (big ? 100 : 10), A = b * q, a = off(A, Math.max(2, Math.round(A * 0.025))); return a % b ? { t: `${a} ÷ ${b}`, a: a / b, r: `${A} ÷ ${b}`, est: q, o: e => spread(e, big ? 100 : 10) } : null; },
    pct() { const P = pick([10, 20, 25, 30, 40, 50, 60, 75]), N = R(1, 9) * pick([20, 100, 100, 200]), p = P + pick([-2, -1, 1, 2]), n = off(N, Math.max(2, Math.round(N * 0.04))); return { t: `${p}% of ${n}`, a: p * n / 100, r: `${P}% of ${N}`, est: P * N / 100, o: times }; },
    dec() {
      const A = R(3, 9), B = R(3, 9), a = tidy(A + pick([-0.2, -0.1, 0.1, 0.2])), b = tidy(B + pick([-0.2, -0.1, 0.1, 0.2]));
      return R(0, 1) ? { t: `${a} × ${b}`, a: tidy(a * b), r: `${A} × ${B}`, est: A * B, o: times } : { t: `${tidy(a * 10)} + ${b}`, a: tidy(a * 10 + b), r: `${A * 10} + ${B}`, est: A * 10 + B, o: e => spread(e, 10) };
    },
  };
  /* the closest one must be closest by far: the gap to the exact answer is less than a third of the gap of the next one */
  const clear = (q, by = 3) => { const d = q.options.map(o => Math.abs(o - q.a)), mine = d[q.answer]; return d.every((x, i) => i === q.answer || x > mine * by); };
  const make = kind => {
    for (let i = 0; i < 4000; i++) {
      const g = KINDS[kind](); if (!g) continue;
      const o = g.o(g.est, g.a); if (!o) continue;
      const q = { kind, t: g.t, a: g.a, r: g.r, est: g.est, ...o };
      if (sameNum(String(q.a), q.est) || !clear(q) || Math.abs(q.est - q.a) > q.a * 0.15) continue;                // a sum that is round already is no rough answer
      return q;
    }
    return make('plus');
  };
  const round = () => shuffle(['plus', 'minus', 'times', 'times', 'div', 'div', 'pct', 'pct', 'dec', pick(['plus', 'minus'])]).map(make);

  /* ---------- the lessons ---------- */
  /* which of these is closest to the sum? */
  const near = (o, text, exact, list, right) => ({ ...o, pic: () => sum(text) + opts(list), ok: [String(right)], prove: { kind: 'near', exact, list, right } });
  const flow = (hard, easy, res, l3 = 'close enough') => () => row(col(card(hard), 'hard'), to, col(card(easy), 'easy'), to, col(card(res, 'good'), l3)).replace('class="hr"', 'class="hr abf"');
  const LESSONS = [
    { id: 'round', name: 'Round to an easy number', text: '48 becomes 50. 312 becomes 300.', make() {
      const n = pick([27, 38, 43, 62, 68, 71, 84, 86]), lo = n - n % 10, hi = lo + 10, r1 = n % 10 < 5 ? lo : hi;
      const m = pick([268, 312, 387, 421, 579, 634, 718, 862]), ml = m - m % 100, mr = m % 100 < 50 ? ml : ml + 100;
      const A = pick([200, 300, 400, 500]), B = pick([200, 300, 400]), a = off(A, 14), b = off(B, 14);
      return [
        { t: 'An easy number has one strong digit, then zeros.', p: '48 is close to 50. 312 is close to 300. Swapping them like that is called rounding.', pic: () => row(col(card('48'), 'hard'), to, col(card('50', 'good'), 'easy')) + row(col(card('312'), 'hard'), to, col(card('300', 'good'), 'easy')) },
        near({ t: 'Go to the closer one.', p: `${n} lies between ${lo} and ${hi}.`, ask: 'Which one is closer?', yes: `${n} is only ${Math.abs(n - r1)} away from ${r1}.`, no: `Count the steps from ${n} to each of them.` }, String(n), n, [lo, hi], r1),
        near({ t: 'Big numbers work the same way.', p: 'Look at the tens. 50 or more goes up. Less than 50 goes down.', ask: `Which hundred is ${m} closest to?`, yes: `${m} is only ${Math.abs(m - mr)} away from ${mr}.`, no: `The tens of ${m} are ${m % 100}. Is that 50 or more?` }, String(m), m, [ml, ml + 100, ml + 200], mr),
        near({ t: 'Now a whole sum.', p: 'Round both numbers first. Then add them.', ask: 'About how much is it?', yes: `${A} + ${B} = ${A + B}. The exact answer is ${a + b}.`, no: `Round first: ${A} + ${B}.` }, `${a} + ${b}`, a + b, [A + B - 100, A + B, A + B + 100], A + B),
      ];
    } },
    { id: 'plus', name: 'Plus and minus in a second', text: '612 + 289 is about 900.', make() {
      const A = pick([300, 400, 600, 700]), B = pick([200, 300, 500]), a = off(A, 16), b = off(B, 16);
      const D = pick([200, 300, 400]), C = D + pick([300, 400, 500]), c = off(C, 16), d = off(D, 16);
      const P = shuffle([[19.9, 20], [5.1, 5], [24.8, 25], [9.9, 10], [14.9, 15], [30.2, 30], [39.8, 40]]).slice(0, 3), ex = tidy(P.reduce((s, p) => s + p[0], 0)), es = P.reduce((s, p) => s + p[1], 0);
      const money = v => v.toFixed(2);
      return [
        { t: 'Round both numbers the same way.', p: 'To the hundred for big numbers, to the ten for small ones.', pic: flow('612 + 289', '600 + 300', '900') },
        near({ t: 'Your turn: plus.', p: 'Round each number to the hundred.', ask: 'About how much is it?', yes: `${A} + ${B} = ${A + B}. The exact answer is ${a + b}.`, no: `Round first: ${A} + ${B}.` }, `${a} + ${b}`, a + b, [A + B - 100, A + B, A + B + 100], A + B),
        near({ t: 'Minus works the same way.', p: 'Round both, then take away.', ask: 'About how much is left?', yes: `${C} − ${D} = ${C - D}. The exact answer is ${c - d}.`, no: `Round first: ${C} − ${D}.` }, `${c} − ${d}`, c - d, [C - D - 100, C - D, C - D + 100], C - D),
        near({ t: 'It works for prices too.', p: 'Round each price to whole money. Then add.', ask: 'About how much do you pay?', yes: `${P.map(p => p[1]).join(' + ')} = ${es}. The exact price is ${money(ex)}.`, no: `Round each price: ${P.map(p => p[1]).join(' + ')}.` }, P.map(p => money(p[0])).join(' + '), ex, [es - 10, es, es + 10], es),
      ];
    } },
    { id: 'times', name: 'Times: one strong digit each', text: '48 × 62 is about 50 × 60.', make() {
      const A = pick([30, 40, 60, 70]), B = pick([30, 50, 80]), a = off(A, 2), b = off(B, 2);
      const C = pick([200, 300, 400, 600]), k = R(3, 8), c = off(C, 14);
      const x = R(2, 9), y = R(2, 9), z = x * y * 100;
      return [
        { t: 'Round each number to one strong digit.', p: 'Then it is a small times sum with zeros behind it.', pic: flow('48 × 62', '50 × 60', '3000') },
        near({ t: 'Count the zeros.', p: `${x} × ${y} = ${x * y}. Then put one zero behind it for each zero in the sum.`, ask: 'Which one is right?', yes: `${x} × ${y} = ${x * y}, and two zeros behind it: ${z}.`, no: `There are two zeros in the sum. So two zeros go behind ${x * y}.` }, `${x * 10} × ${y * 10}`, z, [z / 10, z, z * 10], z),
        near({ t: 'Your turn. Round both first.', p: `${a} is about ${A}, and ${b} is about ${B}.`, ask: 'About how much is it?', yes: `${A} × ${B} = ${A * B}. The exact answer is ${a * b}.`, no: `Work out ${A} × ${B}.` }, `${a} × ${b}`, a * b, [A * B / 2, A * B, A * B * 2], A * B),
        near({ t: 'A small number stays as it is.', p: `Only ${c} needs rounding. ${k} is easy already.`, ask: 'About how much is it?', yes: `${C} × ${k} = ${C * k}. The exact answer is ${c * k}.`, no: `Work out ${C} × ${k}.` }, `${c} × ${k}`, c * k, [C * k / 2, C * k, C * k * 2], C * k),
      ];
    } },
    { id: 'div', name: 'Dividing: find a friendly number', text: '417 ÷ 6 is about 420 ÷ 6.', make() {
      const pair = () => { for (;;) { const b = R(3, 9), q = R(3, 9) * 10, A = b * q, a = A + pick([-1, 1]) * R(2, 4), bad = [a - a % 100, a - a % 100 + 100].filter(v => v % b && Math.abs(v - a) > 9); if (a % b && bad.length === 2) return { b, q, A, a, bad }; } };
      const one = pair(), two = pair(), b3 = R(3, 9), q3 = R(2, 9) * 100, A3 = b3 * q3, a3 = tryGen(() => A3 + pick([-1, 1]) * R(6, 19), v => v % b3 > 0, 200);
      return [
        { t: 'Do not round to a hundred. Round to a number that divides well.', p: '417 ÷ 6 is hard. But 420 ÷ 6 is easy, because 6 × 7 = 42.', pic: flow('417 ÷ 6', '420 ÷ 6', '70') },
        { t: 'Look for a number from the times table.', p: `You need a number near ${one.a} that ${one.b} goes into.`, pic: () => sum(`${one.a} ÷ ${one.b}`) + opts([...one.bad, one.A].sort((x, y) => x - y)), ask: `Which one can you divide by ${one.b} with nothing left over?`, ok: [String(one.A)],
          yes: `${one.b} × ${one.q / 10} = ${one.A / 10}. So ${one.A} ÷ ${one.b} = ${one.q}.`, no: k => `${one.b} does not go into ${k}. Think of the ${one.b} times table.`, prove: { kind: 'mult', b: one.b, list: [...one.bad, one.A], right: one.A } },
        near({ t: 'Your turn.', p: `Find the friendly number near ${two.a} first.`, ask: 'About how much is it?', yes: `${two.A} ÷ ${two.b} = ${two.q}. The exact answer is about ${(two.a / two.b).toFixed(1)}.`, no: `${two.b} × ${two.q / 10} = ${two.A / 10}. So use ${two.A}.` }, `${two.a} ÷ ${two.b}`, two.a / two.b, [two.q - 10, two.q, two.q + 10], two.q),
        near({ t: 'Big numbers: the same idea.', p: `${a3} is close to ${A3}.`, ask: 'About how much is it?', yes: `${A3} ÷ ${b3} = ${q3}. The exact answer is about ${Math.round(a3 / b3)}.`, no: `${b3} × ${q3 / 100} = ${A3 / 100}. So use ${A3}.` }, `${a3} ÷ ${b3}`, a3 / b3, [q3 / 2, q3, q3 * 2], q3),
      ];
    } },
    { id: 'pct', name: 'Percent: round both sides', text: '19% of 412 is about 80.', make() {
      const P = pick([20, 30, 40]), N = pick([200, 300, 400, 600]), p = P + pick([-1, 1]), n = off(N, 12), e1 = P * N / 100;
      const bill = pick([[41.8, 40], [58.6, 60], [79.5, 80], [62.3, 60]]), tip = bill[1] * 3 / 20;
      const price = pick([[79, 80], [119, 120], [41, 40], [158, 160]]), offp = pick([24, 26]), q = price[1] / 4;
      return [
        { t: 'Round the percent and the number.', p: '19% is about 20%. 412 is about 400. And 20% of 400 is 80.', pic: flow('19% of 412', '20% of 400', '80') },
        near({ t: 'Start from 10%.', p: `10% of ${N} is ${N / 10}. Then take it ${P / 10} times.`, ask: 'About how much is it?', yes: `${P}% of ${N} = ${e1}. The exact answer is ${tidy(p * n / 100)}.`, no: `Work out ${P}% of ${N}. 10% is ${N / 10}.` }, `${p}% of ${n}`, p * n / 100, [e1 / 2, e1, e1 * 2], e1),
        near({ t: 'A quick tip in a restaurant.', p: `The bill is ${bill[0].toFixed(2)}. Round it to ${bill[1]}. 10% is ${bill[1] / 10}, and half of that is 5%.`, ask: 'About how much is 15%?', yes: `${bill[1] / 10} + ${bill[1] / 20} = ${tip}. The exact tip is ${(Math.round(bill[0] * 15) / 100).toFixed(2)}.`, no: `Add 10% and 5%: ${bill[1] / 10} + ${bill[1] / 20}.` }, `15% of ${bill[0].toFixed(2)}`, bill[0] * 0.15, [tip / 2, tip, tip * 2], tip),
        near({ t: '25% is a quarter.', p: `${offp}% is about 25%, and ${price[0]} is about ${price[1]}.`, ask: 'About how much comes off the price?', yes: `A quarter of ${price[1]} is ${q}. The exact answer is ${tidy(offp * price[0] / 100)}.`, no: `Divide ${price[1]} by 4.` }, `${offp}% off ${price[0]}`, offp * price[0] / 100, [q / 2, q, q * 2], q),
      ];
    } },
    { id: 'side', name: 'Too much or too little?', text: 'Know which way your rough answer is off.', make() {
      const A = pick([30, 40, 60, 70]), B = pick([20, 50, 80]), a = A + R(1, 3), b = B + R(1, 3);
      const C = pick([300, 400, 600]), D = pick([200, 500]), c = C - R(8, 19), d = D - R(8, 19);
      const M = pick([40, 50, 60, 70]), k = R(2, 4), m1 = M - k, m2 = M + k, way = (x, y) => `${x} × ${y}`;
      const sides = (text, rough, exact, right, o) => ({ ...o, pic: () => sum(text) + pickOne([['less', 'Smaller'], ['more', 'Bigger']], 'wide'), ok: [right], prove: { kind: 'side', rough, exact, right } });
      const three = [[M, M], [M - 10, M], [M, M + 10]];
      return [
        { t: 'A rough answer is a bit off. Know which way.', p: 'Did both numbers go up? Then your rough answer is too big.', pic: flow('38 × 49', '40 × 50', '2000', 'a bit too big') },
        sides(`${a} × ${b}`, A * B, a * b, 'more', { t: 'Both numbers went down.', p: `${a} became ${A}, and ${b} became ${B}. The rough answer is ${A * B}.`, ask: `Is the real answer smaller or bigger than ${A * B}?`, yes: `Both went down, so ${A * B} is too small. The exact answer is ${a * b}.`, no: 'Both numbers got smaller. So the rough answer is too small.' }),
        sides(`${c} + ${d}`, C + D, c + d, 'less', { t: 'Both numbers went up.', p: `${c} became ${C}, and ${d} became ${D}. The rough answer is ${C + D}.`, ask: `Is the real answer smaller or bigger than ${C + D}?`, yes: `Both went up, so ${C + D} is too big. The exact answer is ${c + d}.`, no: 'Both numbers got bigger. So the rough answer is too big.' }),
        { t: 'One up and one down is the best.', p: 'Then the two mistakes pull against each other.', pic: () => sum(way(m1, m2)) + pickOne(three.map(([x, y]) => [way(x, y), way(x, y)])), ask: 'Which rough sum lands closest?', ok: [way(M, M)],
          yes: `${M} × ${M} = ${M * M}. The exact answer is ${m1 * m2}. Only ${M * M - m1 * m2} off.`, no: `Here both numbers went the same way. Round ${m1} up and ${m2} down.`, prove: { kind: 'near', exact: m1 * m2, list: three.map(([x, y]) => x * y), right: M * M } },
      ];
    } },
  ];

  const key = id => 'ab:' + id;
  return {
    N: 10, LESSONS, KINDS: Object.keys(KINDS), make, round, clear, lead, fmt,
    key, got: id => Store.markOf(key(id)) > 0,
    count: () => LESSONS.filter(l => Store.markOf(key(l.id)) > 0).length,
    next: () => LESSONS.find(l => !Store.markOf(key(l.id))) || null,
    best: () => Store.markOf('ab:best'),
    /* the line that shows the way: 20% of 400 = 80 */
    line: q => `${q.r} = <b>${fmt(q.est)}</b>`,
    exact: q => isDec(q.a, 2) ? `Exact: ${tidy(q.a)}` : `Exact: about ${q.a.toFixed(1)}`,
  };
})();
