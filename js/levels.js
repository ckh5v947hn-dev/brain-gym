'use strict';
/* 100 mental-math levels: 4 difficulties x 25 levels.
   Every level is a small question maker. All answers can be worked out in the head. */

const DIFFS = [
  { id: 'easy',   name: 'Easy',       color: '#3ddc97', par: 6,  eg: '7 + 8' },
  { id: 'medium', name: 'Medium',     color: '#4da3ff', par: 9,  eg: '23 × 4' },
  { id: 'hard',   name: 'Hard',       color: '#ffb84d', par: 15, eg: '35% of 80' },
  { id: 'extra',  name: 'Extra Hard', color: '#ff5d8f', par: 24, eg: '47 × 36' },
];
const QUESTIONS_PER_LEVEL = 10;

/* ---------- building blocks ---------- */
const Q = (t, a, o) => Object.assign({ t, a: tidy(a), expr: true }, o);
const fr = (n, d) => `<span class="fr"><b>${n}</b><b>${d}</b></span>`;
const pw = (b, e = 2) => `${b}<sup>${e}</sup>`;
const BOX = '<span class="box"></span>';
const X = '<i class="x">x</i>';
const of = (...xs) => ({ of: xs });
const rng = r => Array.isArray(r) ? R(r[0], r[1]) : pick(r.of);
const mix = (...gs) => () => pick(gs)();

const noCarry = (a, b) => (a % 10) + (b % 10) < 10 && (Math.floor(a / 10) % 10) + (Math.floor(b / 10) % 10) < 10;
const carry = (a, b) => (a % 10) + (b % 10) >= 10;
const noBorrow = (a, b) => (a % 10) >= (b % 10) && (Math.floor(a / 10) % 10) >= (Math.floor(b / 10) % 10);
const borrow = (a, b) => (a % 10) < (b % 10);

const add = (A, B, ok) => () => {
  const [a, b] = tryGen(() => [rng(A), rng(B)], ok && (p => ok(p[0], p[1])));
  return Q(`${a} + ${b}`, a + b);
};
const sub = (A, B, ok) => () => {
  const [a, b] = tryGen(() => { let a = rng(A), b = rng(B); if (b > a) [a, b] = [b, a]; return [a, b]; },
    p => p[0] > p[1] && (!ok || ok(p[0], p[1])));
  return Q(`${a} − ${b}`, a - b);
};
const mul = (A, B, ok, keep) => () => {
  let [a, b] = tryGen(() => [rng(A), rng(B)], ok && (p => ok(p[0], p[1])));
  if (!keep && Math.random() < 0.5) [a, b] = [b, a];
  return Q(`${a} × ${b}`, a * b);
};
const div = (D, Qt) => () => { const d = rng(D), q = rng(Qt); return Q(`${d * q} ÷ ${d}`, q); };
const add3 = A => () => { const a = rng(A), b = rng(A), c = rng(A); return Q(`${a} + ${b} + ${c}`, a + b + c); };
const addSub = (A, B) => () => {
  const a = rng(A), b = rng(B);
  const c = R(Math.ceil(Math.min(a, b) / 2), Math.max(a, b));
  return Q(`${a} + ${b} − ${c}`, a + b - c);
};
const dbl = (lo, hi) => () => { const n = R(lo, hi); return Math.random() < 0.5 ? Q(`Double ${n}`, 2 * n) : Q(`Half of ${2 * n}`, n); };
const tens = () => {
  const a = R(1, 9) * 10, b = R(11, 89);
  return pick([Q(`${a} + ${b}`, a + b), Q(`${b} + ${a}`, a + b), Q(`${a + b} − ${a}`, b)]);
};
const x10 = () => {
  const n = R(3, 99), m = R(2, 20);
  return pick([Q(`${n} × 10`, n * 10), Q(`${m} × 100`, m * 100), Q(`${n * 10} ÷ 10`, n)]);
};
const square = (lo, hi) => () => { const n = R(lo, hi); return Q(pw(n), n * n); };
const root = (lo, hi) => () => { const n = R(lo, hi); return Q(`√${n * n}`, n); };
const cbrt = (lo, hi) => () => { const n = R(lo, hi); return Q(`∛${n ** 3}`, n); };
const pow = list => () => { const [b, e] = pick(list); return Q(pw(b, e), b ** e); };

/* percentages */
const pct = (ps, base, dp = 0) => () => {
  const [p, n] = tryGen(() => [pick(ps), base()], ([p, n]) => isDec(p * n / 100, dp) && p * n > 0);
  return Q(`${p}% of ${n}`, p * n / 100);
};
const whatPct = (ps, base) => () => {
  const [p, n] = tryGen(() => [pick(ps), base()], ([p, n]) => Number.isInteger(p * n / 100));
  return Q(`${p * n / 100} is what % of ${n}?`, p, { expr: false, suf: '%' });
};
const pctUp = (ps, base) => () => {
  const [p, n] = tryGen(() => [pick(ps), base()], ([p, n]) => Number.isInteger(p * n / 100));
  return Math.random() < 0.5 ? Q(`Increase ${n} by ${p}%`, n + p * n / 100) : Q(`Decrease ${n} by ${p}%`, n - p * n / 100);
};
const sale = (ps, base) => () => {
  const [p, n] = tryGen(() => [pick(ps), base()], ([p, n]) => Number.isInteger(p * n / 100));
  return Q(`$${n} with ${p}% off`, n - p * n / 100, { pre: '$' });
};
const revPct = (ps, base) => () => {
  const [p, n] = tryGen(() => [pick(ps), base()], ([p, n]) => Number.isInteger(p * n / 100));
  return Q(`${p}% of ${BOX} = ${p * n / 100}`, n, { expr: false });
};
const origPrice = (ps, base) => () => {
  const [p, n] = tryGen(() => [pick(ps), base()], ([p, n]) => Number.isInteger(n * (100 - p) / 100));
  return Q(`After ${p}% off it costs $${n * (100 - p) / 100}. Price before?`, n, { expr: false, pre: '$' });
};
const afterRise = () => {
  const [p, n] = tryGen(() => [pick([10, 15, 20, 25, 30, 40, 50, 60]), R(2, 30) * 20], ([p, n]) => Number.isInteger(n * (100 + p) / 100));
  return Q(`After a ${p}% rise it is ${n * (100 + p) / 100}. What was it before?`, n, { expr: false });
};
const pctChange = () => {
  const [n, p] = tryGen(() => [pick([20, 40, 50, 60, 80, 120, 150, 160, 200, 240, 250, 400]), pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 75, 12.5])],
    ([n, p]) => Number.isInteger(n * p / 100));
  const up = Math.random() < 0.5;
  const m = up ? n + n * p / 100 : n - n * p / 100;
  return Q(`From ${n} to ${m} is ${BOX}% ${up ? 'more' : 'less'}`, p, { expr: false, suf: '%' });
};
const compound = () => {
  const r = tryGen(() => {
    const n = pick([100, 200, 300, 400, 500, 50, 150, 250, 80, 120]);
    const p = pick([10, 20, 25, 50]) * (Math.random() < 0.5 ? 1 : -1);
    const q = pick([10, 20, 25, 50]) * (Math.random() < 0.5 ? 1 : -1);
    return [n, p, q, n * (1 + p / 100) * (1 + q / 100)];
  }, r => isDec(r[3], 0));
  const sg = x => (x > 0 ? '+' : '−') + Math.abs(x) + '%';
  return Q(`${r[0]} → ${sg(r[1])} → ${sg(r[2])}`, r[3]);
};

/* fractions and decimals */
const fracOf = (fs, k1, k2) => () => { const [n, d] = pick(fs); const k = R(k1, k2); return Q(`${fr(n, d)} of ${d * k}`, n * k); };
const fracPct = fs => () => { const [n, d] = pick(fs); return Q(`${fr(n, d)} = ${BOX}%`, n / d * 100, { expr: false, suf: '%' }); };
const fracDec = fs => () => { const [n, d] = pick(fs); return Q(`${fr(n, d)} as a decimal`, n / d, { expr: false }); };
const decAdd = (lo, hi) => () => {
  const [a, b] = tryGen(() => [R(lo * 10, hi * 10), R(lo * 10, hi * 10)], ([a, b]) => a % 10 && b % 10 && a !== b);
  const [x, y] = a > b ? [a, b] : [b, a];
  return Math.random() < 0.5 ? Q(`${a / 10} + ${b / 10}`, (a + b) / 10) : Q(`${x / 10} − ${y / 10}`, (x - y) / 10);
};
const decMul = lvl => () => {
  const [a, b] = tryGen(() => lvl === 1
    ? [pick([0.5, 1.5, 2.5, 0.25, 0.75, 0.2, 0.4, 1.2, 0.6, 3.5]), R(4, 60)]
    : [R(11, 95) / 10, pick([1.5, 2.5, 0.5, 0.2, 0.4, 0.6, 0.8, 1.2, 3.5, 4.5])],
    ([a, b]) => isDec(a * b, lvl) && !Number.isInteger(a));
  return Q(`${a} × ${b}`, a * b);
};

/* missing numbers and x */
const missAdd = (lo, hi) => () => {
  const a = R(lo, hi), b = R(lo, hi), o = { expr: false };
  return pick([Q(`${BOX} + ${a} = ${a + b}`, b, o), Q(`${a} + ${BOX} = ${a + b}`, b, o), Q(`${a + b} − ${BOX} = ${a}`, b, o), Q(`${BOX} − ${a} = ${b}`, a + b, o)]);
};
const missMul = (A, B) => () => {
  const a = rng(A), b = rng(B), o = { expr: false };
  return pick([Q(`${a} × ${BOX} = ${a * b}`, b, o), Q(`${BOX} × ${a} = ${a * b}`, b, o), Q(`${a * b} ÷ ${BOX} = ${a}`, b, o), Q(`${BOX} ÷ ${a} = ${b}`, a * b, o)]);
};
const lin = (A, Xr, B) => () => {
  const a = rng(A), x = rng(Xr), b = rng(B), o = { expr: false, cap: 'Find x' };
  return (Math.random() < 0.5 || a * x - b <= 0) ? Q(`${a}${X} + ${b} = ${a * x + b}`, x, o) : Q(`${a}${X} − ${b} = ${a * x - b}`, x, o);
};
const lin2 = () => {
  const c = R(2, 6), a = c + R(1, 5), x = R(2, 12), b = R(1, 20), d = (a - c) * x + b;
  return Q(`${a}${X} + ${b} = ${c}${X} + ${d}`, x, { expr: false, cap: 'Find x' });
};

const avg = (n, lo, hi) => () => {
  const xs = []; let s = 0;
  for (let i = 0; i < n - 1; i++) { const v = R(lo, hi); xs.push(v); s += v; }
  const last = tryGen(() => R(lo, hi), v => (s + v) % n === 0);
  xs.push(last);
  return Q(`Average of ${xs.join(', ')}`, (s + last) / n);
};

/* order of operations */
const T = {
  apbxc: () => { const a = R(2, 20), b = R(2, 9), c = R(2, 9); return Q(`${a} + ${b} × ${c}`, a + b * c); },
  axbmc: () => { const a = R(3, 9), b = R(3, 9), c = R(2, a * b - 2); return Q(`${a} × ${b} − ${c}`, a * b - c); },
  paren: () => { const a = R(2, 9), b = R(2, 9), c = R(2, 6); return Q(`(${a} + ${b}) × ${c}`, (a + b) * c); },
  paren2: () => { const a = R(6, 25), b = R(4, 20), c = R(3, 9); return Q(`(${a} + ${b}) × ${c}`, (a + b) * c); },
  twoProd: () => { const a = R(3, 9), b = R(4, 9), c = R(3, 9), d = R(4, 9); return Q(`${a} × ${b} + ${c} × ${d}`, a * b + c * d); },
  parenSub: () => { const a = R(20, 60), b = R(5, 18), c = R(3, 8); return Q(`(${a} − ${b}) × ${c}`, (a - b) * c); },
  divMix: () => { const d = R(3, 9), q = R(4, 12), a = R(5, 30), b = R(2, 9); return Q(`${d * q} ÷ ${d} + ${a} × ${b}`, q + a * b); },
  long1: () => { const a = R(6, 15), b = R(6, 15), d = R(3, 9), q = R(5, 14), e = R(5, 30); return Q(`${a} × ${b} − ${d * q} ÷ ${d} + ${e}`, a * b - q + e); },
  long2: () => { const a = R(12, 40), b = R(5, 25), c = R(12, 30), d = R(3, 11); return Q(`(${a} + ${b}) × (${c} − ${d})`, (a + b) * (c - d)); },
  sqDiff: () => { const b = R(4, 30), a = b + R(1, 12); return Q(`${pw(a)} − ${pw(b)}`, a * a - b * b); },
  twoProdBig: () => { const a = R(11, 19), b = R(6, 12), c = R(11, 19), d = R(6, 12); return Q(`${a} × ${b} + ${c} × ${d}`, a * b + c * d); },
  three1: () => {
    const d = R(3, 9), q = R(12, 30);
    const [a, b] = tryGen(() => [R(3, 12), R(3, 12)], ([a, b]) => a * b < d * q - 2);
    return Q(`(${a} × ${b} + ${d * q - a * b}) ÷ ${d}`, q);
  },
  three2: () => {
    const [p, a, b] = tryGen(() => [pick([10, 20, 25, 50, 75, 5, 15]), R(4, 15), R(4, 12)], ([p, a, b]) => Number.isInteger(p * a * b / 100));
    return Q(`${p}% of (${a} × ${b})`, p * a * b / 100);
  },
  three3: () => { const a = R(11, 25), b = R(6, 15), c = R(6, 15); return Q(`${pw(a)} + ${b} × ${c}`, a * a + b * c); },
  three4: () => {
    const [n, d] = pick([[3, 4], [2, 3], [5, 6], [3, 8], [5, 8], [4, 5], [3, 5], [7, 8]]);
    const k = R(6, 15), total = d * k, a = R(8, total - 8);
    return Q(`${fr(n, d)} of (${a} + ${total - a})`, n * k);
  },
};

/* special sets */
const smart = () => pick([
  () => { const n = pick([15, 25, 35, 45, 55, 65, 75, 85, 95]); return Q(pw(n), n * n); },
  () => { const n = pick([20, 30, 40, 50, 60]), k = R(1, 3); return Q(`${n - k} × ${n + k}`, n * n - k * k); },
  () => { const n = R(3, 9), m = pick([99, 98, 101, 102]); return Q(`${m} × ${n}`, m * n); },
  () => { const n = R(12, 48); return Q(`${n} × 50`, n * 50); },
])();
const giants = () => pick([
  () => { const n = R(2, 12) * 4; return Q(`125 × ${n}`, 125 * n); },
  () => { const n = R(12, 96); return Q(`25 × ${n}`, 25 * n); },
  () => { const n = R(12, 60); return Q(`99 × ${n}`, 99 * n); },
  () => { const n = R(12, 89); return Q(`101 × ${n}`, 101 * n); },
  () => { const n = pick([12, 13, 14, 21, 22, 23, 24, 31, 32, 33, 34, 41, 42, 43]); return Q(`111 × ${n}`, 111 * n); },
  () => { const n = R(3, 12) * 4; return Q(`250 × ${n}`, 250 * n); },
  () => { const n = R(11, 45) * 2; return Q(`${n} × 35`, n * 35); },
])();
const money = () => pick([
  () => {
    const r = tryGen(() => { const n = pick([80, 100, 120, 160, 200, 240, 300, 400]), p = pick([10, 20, 25, 50]), q = pick([10, 20, 25, 50]); return [n, p, q, n * (1 - p / 100) * (1 - q / 100)]; }, r => isDec(r[3], 0));
    return Q(`$${r[0]}, ${r[1]}% off, then ${r[2]}% off`, r[3], { pre: '$' });
  },
  () => {
    const [n, p] = tryGen(() => [R(1, 10) * 20, pick([15, 18, 20, 12.5, 22])], ([n, p]) => isDec(n * p / 100, 1));
    return Q(`$${n} bill + ${p}% tip`, n + n * p / 100, { pre: '$' });
  },
  () => { const k = R(3, 8), u = R(3, 15), m = tryGen(() => R(4, 12), v => v !== k); return Q(`${k} cost $${k * u}. Price of ${m}?`, m * u, { expr: false, pre: '$' }); },
  () => { const a = R(1, 5), b = a + R(1, 4), k = R(4, 25); return Q(`$${(a + b) * k} split ${a} : ${b}. Bigger share?`, b * k, { expr: false, pre: '$' }); },
])();
const rate = () => pick([
  () => { const v = pick([40, 50, 60, 80, 90, 120]), t = pick([1.5, 2.5, 0.5, 3, 4, 3.5]); return Q(`${v * t} km in ${t} hours. Speed in km/h?`, v, { expr: false }); },
  () => {
    const [v, m] = tryGen(() => [pick([40, 60, 80, 90, 120, 48, 72]), pick([15, 30, 45, 20, 40, 10, 90, 50, 75])], ([v, m]) => Number.isInteger(v * m / 60));
    return Q(`${v} km/h for ${m} minutes. How many km?`, v * m / 60, { expr: false });
  },
  () => {
    const [d, v] = tryGen(() => [pick([30, 45, 60, 90, 120, 150, 20, 40, 75]), pick([40, 60, 80, 90, 120, 50, 100])], ([d, v]) => Number.isInteger(d * 60 / v));
    return Q(`${d} km at ${v} km/h. How many minutes?`, d * 60 / v, { expr: false });
  },
  () => { const k = R(3, 8), u = R(2, 9), m = R(k + 1, 15); return Q(`${k} machines make ${k * u * 10} parts an hour. ${m} machines?`, m * u * 10, { expr: false }); },
])();
const series = () => pick([
  () => { const n = pick([10, 12, 15, 20, 25, 30, 40, 50, 100]); return Q(`1 + 2 + 3 + … + ${n}`, n * (n + 1) / 2); },
  () => { const n = R(5, 15); return Q(`2 + 4 + 6 + … + ${2 * n}`, n * (n + 1)); },
  () => { const n = R(5, 12); return Q(`1 + 3 + 5 + … + ${2 * n - 1}`, n * n); },
  () => { const a = R(3, 9), n = R(5, 10); return Q(`${a} + ${2 * a} + ${3 * a} + … + ${n * a}`, a * n * (n + 1) / 2); },
])();

/* ---------- the 100 levels ---------- */
const L = (t, g, par) => ({ t, g, par });

const LEVEL_GROUPS = {
  easy: [
    [ L('Small sums', add([1, 9], [1, 9])),
      L('Take away', sub([3, 12], [1, 9])),
      L('Sums past ten', add([10, 40], [2, 9])),
      L('Minus ones', sub([11, 50], [2, 9])) ],
    [ L('Tables 2 · 5 · 10', mul(of(2, 5, 10), [2, 10])),
      L('Tables 3 · 4', mul(of(3, 4), [2, 10])),
      L('Double and half', dbl(6, 40)),
      L('Divide by 2 · 5 · 10', div(of(2, 5, 10), [2, 10])) ],
    [ L('Tens', tens),
      L('Two-digit sums', add([11, 88], [11, 88], noCarry)),
      L('Two-digit minus', sub([25, 99], [11, 88], noBorrow)),
      L('Tables 6 to 9', mul([6, 9], [2, 10])) ],
    [ L('Division tables', div([3, 9], [2, 10])),
      L('10% and 50%', pct([10, 50], () => R(1, 20) * 10)),
      L('Halves and quarters', fracOf([[1, 2], [1, 3], [1, 4]], 2, 12)),
      L('Missing number', missAdd(2, 12)) ],
    [ L('Carry the one', add([15, 79], [15, 79], carry)),
      L('Borrow', sub([21, 99], [12, 89], borrow)),
      L('Three numbers', mix(add3([2, 9]), x10)),
      L('Easy percents', pct([10, 25, 50], () => pick([R(1, 20) * 10, R(1, 25) * 4, R(1, 10) * 20]))) ],
  ],
  medium: [
    [ L('Quick sums', add([25, 99], [25, 99], carry)),
      L('Quick minus', sub([40, 99], [15, 89], borrow)),
      L('Hundreds plus', add([100, 899], [11, 99])),
      L('Hundreds minus', sub([100, 999], [11, 99])) ],
    [ L('Tables to 12', mul([6, 12], [6, 12])),
      L('Two digits × one', mul([12, 39], [3, 7])),
      L('Division', div([3, 9], [11, 25])),
      L('Times 5 and 11', mix(mul([12, 62], of(11), null, true), mul([12, 98], of(5), null, true))) ],
    [ L('10 · 20 · 5 percent', pct([10, 20, 5], () => R(2, 40) * 10)),
      L('25 · 50 · 75 percent', pct([25, 50, 75], () => R(2, 50) * 4)),
      L('Fractions of', fracOf([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8]], 2, 10)),
      L('More percents', pct([15, 30, 40, 60, 70, 80, 90], () => R(1, 20) * 10)) ],
    [ L('Squares to 15', square(3, 15)),
      L('Order of operations', mix(T.apbxc, T.axbmc, T.paren)),
      L('Find the number', mix(missMul([2, 9], [3, 12]), missAdd(15, 60))),
      L('Decimals', decAdd(1, 9)) ],
    [ L('Sale prices', sale([10, 20, 25, 50], () => R(1, 10) * 20)),
      L('Three in a row', addSub([20, 80], [11, 60])),
      L('Square roots', root(4, 15)),
      L('Averages', avg(3, 4, 30)) ],
  ],
  hard: [
    [ L('Big sums', add([120, 899], [120, 899])),
      L('Big minus', sub([300, 999], [120, 890])),
      L('Bigger times', mix(mul([24, 99], [4, 9]), mul([101, 250], [3, 6]))),
      L('Long division', div([3, 9], [26, 120])) ],
    [ L('Teens × teens', mul([11, 19], [11, 19])),
      L('Shortcuts', mix(mul([23, 99], of(11), null, true), mul([13, 40], of(12), null, true), () => { const n = R(6, 30) * 2; return Q(`${n} × 15`, n * 15); }, mul([5, 40], of(25), null, true))),
      L('Squares to 25', square(11, 25)),
      L('Divide by two digits', div(of(11, 12, 13, 14, 15, 16, 18, 25), [4, 24])) ],
    [ L('Any percent', pct([35, 45, 65, 85, 12, 8, 6, 4, 3, 7, 30, 70, 60, 15], () => pick([50, 60, 80, 120, 150, 200, 250, 300, 400, 40, 20]))),
      L('Tricky percents', pct([15, 5, 35, 45, 12, 18, 22, 55], () => R(6, 90) * 2, 1)),
      L('What percent?', whatPct([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80], () => pick([20, 40, 60, 80, 120, 200, 50, 150, 160, 240]))),
      L('Up and down', pctUp([10, 15, 20, 25, 30, 40, 5], () => R(2, 30) * 20)) ],
    [ L('Fractions', mix(
        fracOf([[3, 8], [5, 8], [7, 8], [5, 6], [2, 7], [3, 7], [4, 9], [5, 9], [7, 12], [5, 12]], 3, 12),
        fracPct([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10], [1, 20], [3, 20], [1, 25], [1, 8], [3, 8]]))),
      L('Brackets', mix(T.paren2, T.twoProd, T.parenSub, T.divMix)),
      L('Decimal times', decMul(1)),
      L('Solve for x', lin([2, 9], [2, 12], [1, 20])) ],
    [ L('Smart products', smart),
      L('Powers and roots', mix(pow([[2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8], [2, 9], [2, 10], [3, 3], [3, 4], [4, 3], [5, 3], [6, 3], [10, 3], [10, 4]]), root(11, 25))),
      L('Averages', mix(avg(4, 10, 60), avg(5, 10, 50))),
      L('Work backwards', mix(revPct([10, 20, 25, 50, 5, 40], () => R(2, 30) * 20), origPrice([10, 20, 25, 50], () => R(2, 25) * 20))) ],
  ],
  extra: [
    [ L('Triple sums', mix(addSub([200, 900], [120, 700]), add([1000, 5000], [200, 999]))),
      L('Two digits × two digits', mul([12, 35], [12, 35])),
      L('Big times', mul([123, 999], [4, 9])),
      L('Big division', mix(div([6, 9], [111, 500]), div([12, 25], [12, 40]))) ],
    [ L('Monster multiply', mul([21, 79], [21, 79], (a, b) => a * b < 5000), 32),
      L('Squares to 60', square(26, 60)),
      L('Wild percents', pct([17, 13, 23, 35, 45, 65, 7.5, 12.5, 2.5, 37.5, 62.5, 125, 150, 175], () => pick([200, 300, 400, 80, 160, 240, 120, 600, 800, 40, 500, 60]), 1)),
      L('Percent change', mix(pctChange, compound)) ],
    [ L('Fractions and decimals', mix(
        fracOf([[7, 8], [5, 6], [11, 12], [7, 9], [9, 16], [5, 16], [13, 20], [7, 15]], 4, 15),
        fracDec([[1, 8], [3, 8], [5, 8], [7, 8], [3, 20], [7, 20], [9, 20], [9, 25], [7, 25], [3, 40], [7, 40], [11, 40], [3, 50]]))),
      L('Long chains', mix(T.long1, T.long2, T.sqDiff, T.twoProdBig), 30),
      L('Two-sided x', mix(lin2, lin([6, 15], [3, 15], [10, 60]))),
      L('Backwards percents', mix(origPrice([15, 30, 35, 40, 60, 12.5], () => R(2, 25) * 20), afterRise, revPct([15, 35, 45, 60, 75, 12.5], () => R(2, 30) * 20))) ],
    [ L('Big roots', mix(root(26, 60), cbrt(2, 12))),
      L('Decimal products', decMul(2)),
      L('Powers', pow([[2, 7], [2, 8], [2, 9], [2, 10], [2, 11], [2, 12], [3, 4], [3, 5], [3, 6], [4, 4], [4, 5], [5, 4], [6, 3], [7, 3], [8, 3], [9, 3], [11, 3], [12, 3], [15, 3]])),
      L('Three steps', mix(T.three1, T.three2, T.three3, T.three4), 30) ],
    [ L('Friendly giants', giants),
      L('Money math', money),
      L('Speed and rates', rate),
      L('Number series', series) ],
  ],
};

/* 5 groups of 4 topics. After groups 1-4 comes a checkpoint (mix of that group),
   after group 5 comes the final (mix of everything in that difficulty). */
const LEVELS = {};
for (const D of DIFFS) {
  const out = [], all = [];
  LEVEL_GROUPS[D.id].forEach((group, gi) => {
    group.forEach(l => { out.push(l); all.push(l.g); });
    if (gi < 4) out.push({ t: `Checkpoint ${gi + 1}`, g: mix(...group.map(l => l.g)), cp: true });
    else out.push({ t: `${D.name} final`, g: mix(...all), final: true });
  });
  LEVELS[D.id] = out;
}

/* n different questions for one round */
function makeSet(gen, n) {
  // no repeats, no mirrored twins (6 + 8 then 8 + 6), and not the same answer twice in a row
  const seen = new Set(), sigs = new Set(), out = [];
  const sig = q => { const p = plain(q.t); return p.replace(/[\d.]+/g, '#') + '|' + (p.match(/[\d.]+/g) || []).sort().join(','); };
  while (out.length < n) {
    const prev = out[out.length - 1];
    const fresh = q => !seen.has(q.t) && !sigs.has(sig(q)) && !(prev && prev.a === q.a);
    let q = tryGen(gen, fresh, 60);
    if (!fresh(q)) q = tryGen(gen, q => !seen.has(q.t), 60);
    seen.add(q.t); sigs.add(sig(q)); out.push(q);
  }
  return out;
}

const poolGen = d => { const lv = LEVELS[DIFFS[d].id]; return () => pick(lv).g(); };
/* short "plain sum" questions only: used by Sprint and Bigger */
const exprGen = d => { const g = poolGen(d); return () => tryGen(g, q => q.expr && plain(q.t).length <= 20); };
