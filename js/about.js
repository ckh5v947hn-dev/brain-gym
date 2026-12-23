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
  /* the hard round: four answers that lie close together, about 6% apart */
  const tight = est => { const want = est * 0.06, p = 10 ** Math.floor(Math.log10(want)), m = want / p; return spread(est, tidy((m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p)); };
  const KINDS = {
    price() { const n = pick([3, 4, 5, 6, 7, 8, 9, 11, 12, 15, 20]), P = R(2, 12), c = tidy(P + pick([-0.1, -0.05, 0.05, 0.1])); return { t: `${n} × ${c.toFixed(2)}`, a: tidy(n * c), r: `${n} × ${P}`, est: n * P, o: times }; },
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
  const make = (kind, hard) => {
    for (let i = 0; i < 4000; i++) {
      const g = KINDS[kind](); if (!g) continue;
      const o = hard ? tight(g.est) : g.o(g.est, g.a); if (!o || o.options.some(v => Steps.dp(v) > 1)) continue;
      const q = { kind, t: g.t, a: g.a, r: g.r, est: g.est, ...o };
      if (sameNum(String(q.a), q.est) || !clear(q) || Math.abs(q.est - q.a) > q.a * 0.15) continue;                // a sum that is round already is no rough answer
      return q;
    }
    return make('plus', hard);
  };
  const round = hard => shuffle(['plus', 'minus', 'times', 'price', 'div', 'div', 'pct', 'pct', 'dec', pick(['plus', 'minus', 'times'])]).map(k => make(k, !!hard));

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
    /* ---------- real life (version 2.9) ---------- */
    { id: 'shop', name: 'In the shop: is it enough?', text: 'Know the total before you pay.', make() {
      const PR = [[4.95, 5], [11.9, 12], [7.9, 8], [2.95, 3], [14.8, 15], [8.95, 9], [5.9, 6], [19.9, 20], [3.1, 3], [6.05, 6], [9.2, 9], [12.1, 12]], money = v => v.toFixed(2);
      const all = shuffle(PR.slice()), one = all.slice(0, 4), two = all.slice(4, 7), ex = l => tidy(l.reduce((t, x) => t + x[0], 0)), es = l => l.reduce((t, x) => t + x[1], 0), rs = l => l.map(x => x[1]).join(' + ');
      const have = es(two) + pick([-4, -3, -2, 2, 3, 5]), enough = have >= es(two), T = R(12, 38), tot = tidy(T + pick([-0.2, -0.15, -0.05, 0.1, 0.15]));
      return [
        { t: 'Round each price to whole money.', p: 'Then the basket is a small plus sum. You know the total before you stand at the till.', pic: flow('4.95 + 11.90', '5 + 12', '17') },
        near({ t: 'Four things in the basket.', p: 'Round each price, then add them one by one.', ask: 'About how much is the basket?', yes: `${rs(one)} = ${es(one)}. The exact total is ${money(ex(one))}.`, no: `Round each price: ${rs(one)}.` }, one.map(x => money(x[0])).join(' + '), ex(one), [es(one) - 10, es(one), es(one) + 10], es(one)),
        { t: 'Is the money in your pocket enough?', p: `You have ${have} with you. Add up the basket roughly and compare.`, pic: () => sum(two.map(x => money(x[0])).join(' + ')) + pickOne([['no', 'Not enough'], ['yes', 'Enough']], 'wide'), ask: `Is ${have} enough for this basket?`, ok: [enough ? 'yes' : 'no'],
          yes: `${rs(two)} = ${es(two)}. That is ${enough ? 'less' : 'more'} than ${have}.`, no: `Round each price and add: ${rs(two)}.`, prove: { kind: 'enough', exact: ex(two), have, right: enough ? 'yes' : 'no' } },
        near({ t: 'The change.', p: `The total is ${money(tot)}. You pay with a 50 note. Round the total first.`, ask: 'About how much do you get back?', yes: `50 − ${T} = ${50 - T}. The exact change is ${money(50 - tot)}.`, no: `Round ${money(tot)} to ${T}. Then take it from 50.` }, `50 − ${money(tot)}`, tidy(50 - tot), [50 - T - 10, 50 - T, 50 - T + 10], 50 - T),
      ];
    } },
    { id: 'cheaper', name: 'Which pack is cheaper?', text: 'Find the price of one piece.', make() {
      const money = v => v.toFixed(2), pack = (k, E) => ({ k, E, p: tidy(k * E + pick([-0.1, -0.05, 0.05, 0.1])) }), say = o => `${o.k} for ${money(o.p)}`;
      const one = pack(R(3, 8), R(2, 9)), ka = R(2, 5), a = pack(ka, R(3, 8)), b = pack(ka + R(1, 4), a.E + pick([-1, 1])), low = a.E < b.E ? 'a' : 'b';
      const n = pick([6, 8, 12, 20]), E = R(2, 9), c = tidy(E + pick([-0.05, 0.05, -0.1]));
      return [
        { t: 'Find the price of one piece.', p: 'Round the price of the pack. Then divide by the number of pieces in it.', pic: flow('6 for 11.90', '12 ÷ 6', '2 each', 'about') },
        near({ t: 'Your turn.', p: `Round ${money(one.p)} to ${one.k * one.E}. Then divide by ${one.k}.`, ask: 'About how much is one piece?', yes: `${one.k * one.E} ÷ ${one.k} = ${one.E}. The exact price of one is about ${money(one.p / one.k)}.`, no: `Work out ${one.k * one.E} ÷ ${one.k}.` }, say(one), one.p / one.k, [one.E - 1, one.E, one.E + 1], one.E),
        { t: 'Two packs. The big one is not always the cheap one.', p: 'Find the price of one piece for each pack. Then compare.', pic: () => pickOne([['a', say(a)], ['b', say(b)]], 'wide'), ask: 'In which pack is one piece cheaper?', ok: [low],
          yes: `${a.k * a.E} ÷ ${a.k} = ${a.E}, and ${b.k * b.E} ÷ ${b.k} = ${b.E}. So ${say(low === 'a' ? a : b)} is the better buy.`, no: `Work out both: ${a.k * a.E} ÷ ${a.k} and ${b.k * b.E} ÷ ${b.k}.`, prove: { kind: 'cheaper', a: a.p / a.k, b: b.p / b.k, right: low } },
        near({ t: 'The other way round: many pieces.', p: `One piece costs ${money(c)}. Round it to ${E}.`, ask: `About how much are ${n} pieces?`, yes: `${n} × ${E} = ${n * E}. The exact price is ${money(n * c)}.`, no: `Work out ${n} × ${E}.` }, `${n} × ${money(c)}`, tidy(n * c), [n * E / 2, n * E, n * E * 2], n * E),
      ];
    } },
    { id: 'travel', name: 'How far? How long?', text: 'Speed times time, with easy numbers.', make() {
      const V = pick([50, 60, 80, 100, 120]), H = R(2, 5), early = H > 2 && R(0, 1), v = V + (early ? 1 : -1) * R(2, 4),          // a little under the hour goes with a little over the speed, so the rough answer lands close
       hText = early ? `${H - 1} h 50 min` : `${H} h 10 min`, far = v * (H + (early ? -1 : 1) / 6);
      const V2 = pick([50, 60, 80, 100]), H2 = R(2, 6), D2 = V2 * H2, d2 = D2 + pick([-1, 1]) * R(5, 12);
      const L = R(5, 9), l = tidy(L + pick([-0.2, -0.1, 0.1, 0.2])), K = R(2, 6), km = K * 100 + pick([-1, 1]) * R(6, 14);
      return [
        { t: 'Distance is speed times time.', p: '96 km an hour for almost 3 hours: think 100 × 3. That is about 300 km.', pic: flow('96 km/h, 2 h 50', '100 × 3', '300 km') },
        near({ t: 'How far do you get?', p: `You drive ${v} km an hour for ${hText}. Round both.`, ask: 'About how many km is that?', yes: `${V} × ${H} = ${V * H}. The exact answer is about ${Math.round(far)} km.`, no: `Work out ${V} × ${H}.` }, `${v} km/h for ${hText}`, far, [V * H / 2, V * H, V * H * 2], V * H),
        near({ t: 'How long does it take?', p: `Find a friendly number near ${d2} that ${V2} goes into.`, ask: 'About how many hours is that?', yes: `${D2} ÷ ${V2} = ${H2}. The exact time is about ${(d2 / V2).toFixed(1)} hours.`, no: `${V2} × ${H2} = ${D2}. So use ${D2}.` }, `${d2} km at ${V2} km/h`, d2 / V2, [H2 - 1, H2, H2 + 1], H2),
        near({ t: 'Fuel for a trip.', p: `The car needs ${l} litres for 100 km. The trip is ${km} km. That is about ${K} hundreds.`, ask: 'About how many litres is that?', yes: `${L} × ${K} = ${L * K}. The exact answer is about ${(l * km / 100).toFixed(1)} litres.`, no: `Work out ${L} × ${K}.` }, `${km} km, ${l} litres per 100 km`, l * km / 100, [L * K / 2, L * K, L * K * 2], L * K),
      ];
    } },
    { id: 'year', name: 'A day, a month, a year', text: 'Small prices add up. See how much.', make() {
      const money = v => v.toFixed(2), C = R(2, 6), c = tidy(C + pick([-0.1, -0.05, 0.1])), M = pick([8, 9, 11, 13, 15, 18, 20, 25]), m = tidy(M + pick([-0.01, -0.05, 0.05])), W = pick([10, 15, 20, 30, 40]), w = tidy(W + pick([-0.5, -0.25, 0.25, 0.5]));
      return [
        { t: 'Small prices add up over time.', p: 'A coffee for 3.90 every day: think 4 × 30. That is about 120 a month.', pic: flow('3.90 × 30', '4 × 30', '120') },
        near({ t: 'From a day to a month.', p: `You spend ${money(c)} every day. Round it to ${C}. A month has about 30 days.`, ask: 'About how much is that in a month?', yes: `${C} × 30 = ${C * 30}. The exact answer is ${money(c * 30)}.`, no: `Work out ${C} × 30.` }, `${money(c)} × 30`, tidy(c * 30), [C * 15, C * 30, C * 60], C * 30),
        near({ t: 'From a month to a year.', p: `${money(m)} is about ${M}. And ${M} × 12 is ${M} × 10 plus ${M} × 2.`, ask: 'About how much is that in a year?', yes: `${M * 10} + ${M * 2} = ${M * 12}. The exact answer is ${money(m * 12)}.`, no: `Work out ${M} × 10, then add ${M} × 2.` }, `${money(m)} × 12`, tidy(m * 12), [M * 6, M * 12, M * 24], M * 12),
        near({ t: 'From a week to a year.', p: `You spend ${money(w)} a week. A year has 52 weeks. Think of ${W} × 50.`, ask: 'About how much is that in a year?', yes: `${W} × 50 = ${W * 50}. The exact answer is ${money(w * 52)}. A bit more, as 52 is more than 50.`, no: `Work out ${W} × 50. That is ${W} × 100, halved.` }, `${money(w)} × 52`, tidy(w * 52), [W * 25, W * 50, W * 100], W * 50),
      ];
    } },
  ];

  const key = id => 'ab:' + id;
  return {
    N: 10, LESSONS, KINDS: Object.keys(KINDS), make, round, clear, lead, fmt,
    key, got: id => Store.markOf(key(id)) > 0,
    count: () => LESSONS.filter(l => Store.markOf(key(l.id)) > 0).length,
    next: () => LESSONS.find(l => !Store.markOf(key(l.id))) || null,
    best: () => Store.markOf('ab:best'), hardBest: () => Store.markOf('ab:hard'), OPEN: 8,          // 8 of 10 in the quick round opens the hard one
    /* the line that shows the way: 20% of 400 = 80 */
    line: q => `${q.r} = <b>${fmt(q.est)}</b>`,
    exact: q => isDec(q.a, 2) ? `Exact: ${tidy(q.a)}` : `Exact: about ${q.a.toFixed(1)}`,
  };
})();
