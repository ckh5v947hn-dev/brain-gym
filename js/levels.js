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
  const [p, n] = tryGen(() => [pick([10, 20, 25, 30, 40, 50, 60]), R(2, 30) * 20], ([p, n]) => Number.isInteger(n * (100 + p) / 100));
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
  return Q(`${r[0]} → ${sg(r[1])} → ${sg(r[2])}`, r[3], { cap: 'first one change, then the other' });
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
    return Q(`$${n} bill + ${p}% tip. Total?`, n + n * p / 100, { pre: '$' });
  },
  () => { const p = R(6, 24), m = R(2, 6) * 3; return Q(`Buy 3, pay for 2. $${p} each. Price of ${m}?`, m / 3 * 2 * p, { expr: false, pre: '$' }); },
  () => { const [a, b] = pick([[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 5], [2, 7], [3, 4], [3, 5], [3, 7], [4, 5]]), k = R(4, 25); return Q(`$${(a + b) * k} split ${a} : ${b}. Bigger share?`, b * k, { expr: false, pre: '$' }); },
])();
const rate = () => pick([
  () => { const v = pick([40, 50, 60, 80, 90, 120]), t = pick([1.5, 2.5, 3.5, 4.5, 1.5, 2.5]); return Q(`${v * t} km in ${t} hours. Speed in km/h?`, v, { expr: false }); },
  () => {
    const [v, m] = tryGen(() => [pick([40, 60, 80, 90, 120, 48, 72]), pick([15, 45, 20, 40, 10, 90, 50, 75, 25, 35])], ([v, m]) => Number.isInteger(v * m / 60));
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

/* everyday sums: money, time, sharing. o = no plain sum, so Sprint and Bigger leave them out */
const clock = m => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
const timeGap = (lo, hi, step) => () => { const a = R(7 * 12, Math.min(20 * 12, Math.floor((24 * 60 - 5 - hi) / 5))) * 5 + (step === 1 ? R(0, 4) : 0), n = R(Math.ceil(lo / step), Math.floor(hi / step)) * step; return Q(`How many minutes from ${clock(a)} to ${clock(a + n)}?`, n, { expr: false }); };
const LIFE = [
  [
    () => { const p = pick([10, 20, 50]), n = R(Math.ceil(p / 5), p - 1); return Q(`You pay $${p} for $${n}. Change?`, p - n, { expr: false, pre: '$' }); },
    () => { const n = R(2, 6), p = R(2, 12); return Q(`${n} tickets at $${p} each?`, n * p, { expr: false, pre: '$' }); },
    () => { const n = R(2, 5), p = R(3, 15); return Q(`$${n * p} shared by ${n} friends. Each pays?`, p, { expr: false, pre: '$' }); },
    timeGap(10, 55, 5),
    () => { const n = R(6, 40) * 2; return Q(`$${n} at half price?`, n / 2, { expr: false, pre: '$' }); },
  ],
  [
    () => { const p = pick([20, 50, 100]), n = R(Math.ceil(p / 4), p - 2) + 0.5; return Q(`You pay $${p} for $${n.toFixed(2)}. Change?`, p - n, { expr: false, pre: '$' }); },
    () => { const n = R(3, 8), p = R(11, 25); return Q(`$${n * p} shared by ${n} friends. Each pays?`, p, { expr: false, pre: '$' }); },
    () => { const n = R(2, 12) * 10, p = pick([10, 20]); return Q(`$${n} bill, ${p}% tip. How much is the tip?`, n * p / 100, { expr: false, pre: '$' }); },
    timeGap(50, 150, 5),
    () => { const k = R(2, 5), u = R(2, 9), m = tryGen(() => R(3, 10), v => v % k !== 0); return Q(`${k} cost $${k * u}. Price of ${m}?`, m * u, { expr: false, pre: '$' }); },
    () => { const h = R(1, 4), m = pick([10, 15, 20, 30, 40, 45]); return Q(`${h} h ${m} min. How many minutes?`, h * 60 + m, { expr: false }); },
  ],
  [
    () => { const [n, p] = tryGen(() => [R(2, 24) * 10, pick([15, 20, 25, 5])], ([n, p]) => isDec(n * p / 100, 1)); return Q(`$${n} bill + ${p}% tip. Total?`, n + n * p / 100, { expr: false, pre: '$' }); },
    () => { const k = pick([4, 6, 8]), g = k * R(5, 20) * 5, m = pick([4, 6, 8, 10, 12].filter(x => x !== k)); return Q(`${k} people need ${g} g of rice. ${m} people?`, g / k * m, { expr: false }); },
    () => { const p = R(3, 25); return Q(`$${p} a week. How much in a year (52 weeks)?`, p * 52, { expr: false, pre: '$' }); },
    timeGap(95, 330, 1),
    () => { const n = R(3, 9), p = R(2, 19) + 0.95; return Q(`${n} things at $${p.toFixed(2)} each?`, tidy(n * p), { expr: false, pre: '$' }); },
    () => { const h = R(5, 9), w = R(11, 24); return Q(`${h} hours at $${w}.50 an hour?`, h * (w + 0.5), { expr: false, pre: '$' }); },
  ],
];
const life = d => () => pick(LIFE[d])();

/* ---------- the 100 levels ---------- */
/* Each difficulty has 5 chapters of 4 levels, and each chapter ends with a checkpoint.
   A level: name, topic, question maker, seconds per question for 3 stars. */
const L = (t, topic, g, par) => ({ t, topic, g, par });

const CHAPTERS = {
  easy: [
    ['Plus and minus',
      L('Small sums', 'add', add([2, 9], [2, 9]), 5),
      L('Take away', 'sub', sub([5, 15], [2, 9]), 5),
      L('Sums past ten', 'add', add([11, 49], [3, 9]), 5),
      L('Minus ones', 'sub', sub([20, 60], [3, 9]), 6)],
    ['Times tables',
      L('Tables 2 · 5 · 10', 'mul', mul(of(2, 5, 10), [2, 10]), 5),
      L('Double and half', 'mul', dbl(6, 40), 5),
      L('Tables 3 · 4', 'mul', mul(of(3, 4), [2, 10]), 5),
      L('Tables 6 to 9', 'mul', mul([6, 9], [2, 10]), 5)],
    ['Two digits',
      L('Tens', 'add', tens, 5),
      L('Two-digit sums', 'add', add([11, 88], [11, 88], noCarry)),
      L('Two-digit minus', 'sub', sub([25, 99], [11, 88], (a, b) => noBorrow(a, b) && a - b > 9)),
      L('Times 10 and 100', 'mul', x10, 5)],
    ['Divide and share',
      L('Divide by 2 · 5 · 10', 'div', div(of(2, 5, 10), [2, 10]), 5),
      L('Division tables', 'div', div([3, 9], [2, 10]), 5),
      L('Half, third, quarter', 'frac', fracOf([[1, 2], [1, 3], [1, 4]], 2, 12)),
      L('10% and 50%', 'pct', pct([10, 50], () => R(1, 20) * 10))],
    ['One step further',
      L('Carry the one', 'add', add([15, 79], [15, 79], carry), 7),
      L('Borrow', 'sub', sub([21, 99], [12, 89], borrow), 8),
      L('Missing number', 'alg', missAdd(4, 25), 7),
      L('Easy percents', 'pct', pct([10, 25, 50], () => pick([R(1, 20) * 10, R(2, 25) * 4, R(1, 10) * 20])), 7)],
  ],
  medium: [
    ['Faster plus and minus',
      L('Quick sums', 'add', add([25, 99], [25, 99], carry), 7),
      L('Quick minus', 'sub', sub([40, 99], [15, 89], borrow), 8),
      L('Hundreds plus', 'add', add([100, 899], [11, 99])),
      L('Hundreds minus', 'sub', sub([110, 999], [11, 99], (a, b) => a - b > 40), 10)],
    ['Times and divide',
      L('Tables to 12', 'mul', mul([6, 12], [6, 12]), 6),
      L('Two digits × one', 'mul', mul([12, 39], [3, 7])),
      L('Division', 'div', div([3, 9], [11, 25])),
      L('Times 5 and 11', 'mul', mix(mul([12, 62], of(11), null, true), mul([12, 98], of(5), null, true)))],
    ['Parts of a number',
      L('10 · 20 · 5 percent', 'pct', pct([10, 20, 5], () => R(2, 40) * 10)),
      L('25 · 50 · 75 percent', 'pct', pct([25, 50, 75], () => R(2, 50) * 4)),
      L('Fractions of', 'frac', fracOf([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8]], 2, 10)),
      L('More percents', 'pct', pct([15, 30, 40, 60, 70, 80, 90], () => R(1, 20) * 10), 11)],
    ['Squares and signs',
      L('Squares to 15', 'pow', square(3, 15), 6),
      L('Square roots', 'pow', root(4, 15), 6),
      L('Order of operations', 'mix', mix(T.apbxc, T.axbmc, T.paren)),
      L('Find the number', 'alg', mix(missMul([2, 9], [3, 12]), missAdd(15, 60)))],
    ['Everyday math',
      L('Decimals', 'frac', decAdd(1, 9)),
      L('Sale prices', 'pct', sale([10, 20, 25, 50], () => R(1, 10) * 20), 11),
      L('Averages', 'mix', avg(3, 4, 30), 13),
      L('Shopping and time', 'real', life(1), 14)],
  ],
  hard: [
    ['Big numbers',
      L('Big sums', 'add', add([120, 899], [120, 899])),
      L('Big minus', 'sub', sub([300, 999], [120, 890], (a, b) => a - b > 60 && b % 10 > 0)),
      L('Bigger times', 'mul', mix(mul([24, 99], [4, 9]), mul([101, 250], [3, 6]))),
      L('Long division', 'div', div([3, 9], [26, 120]))],
    ['Two-digit times',
      L('Shortcuts', 'mul', mix(mul([23, 99], of(11), null, true), mul([13, 40], of(12), null, true), () => { const n = R(6, 30) * 2; return Q(`${n} × 15`, n * 15); }, mul([5, 40], of(25), null, true))),
      L('Teens × teens', 'mul', mul([11, 19], [11, 19])),
      L('Squares to 25', 'pow', square(11, 25), 12),
      L('Divide by two digits', 'div', div(of(11, 12, 13, 14, 15, 16, 18, 25), [4, 24]))],
    ['Percent power',
      L('Any percent', 'pct', pct([35, 45, 65, 85, 12, 8, 6, 4, 3, 7, 30, 70, 60, 15], () => pick([50, 60, 80, 120, 150, 200, 250, 300, 400, 40, 20]))),
      L('Up and down', 'pct', pctUp([10, 15, 20, 25, 30, 40, 5], () => R(2, 30) * 20)),
      L('What percent?', 'pct', whatPct([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80], () => pick([20, 40, 60, 80, 120, 200, 50, 150, 160, 240]))),
      L('Tricky percents', 'pct', pct([15, 5, 35, 45, 12, 18, 22, 55], () => R(6, 90) * 2, 1), 18)],
    ['Fractions and x',
      L('Fractions', 'frac', mix(
        fracOf([[3, 8], [5, 8], [7, 8], [5, 6], [2, 7], [3, 7], [4, 9], [5, 9], [7, 12], [5, 12]], 3, 12),
        fracPct([[2, 5], [3, 5], [4, 5], [1, 20], [3, 20], [7, 20], [9, 20], [1, 25], [3, 25], [6, 25], [1, 8], [3, 8], [5, 8], [7, 8]]))),
      L('Decimal times', 'frac', decMul(1)),
      L('Brackets', 'mix', mix(T.paren2, T.twoProd, T.parenSub, T.divMix)),
      L('Solve for x', 'alg', lin([2, 9], [2, 12], [1, 20]))],
    ['Think smart',
      L('Smart products', 'mul', smart),
      L('Powers and roots', 'pow', mix(pow([[2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8], [2, 9], [2, 10], [3, 3], [3, 4], [4, 3], [5, 3], [6, 3], [10, 3], [10, 4]]), root(11, 25))),
      L('Bills, work and recipes', 'real', life(2), 20),
      L('Work backwards', 'pct', mix(revPct([10, 20, 25, 50, 5, 40], () => R(2, 30) * 20), origPrice([10, 20, 25, 50], () => R(2, 25) * 20)), 18)],
  ],
  extra: [
    ['Huge numbers',
      L('Triple sums', 'add', mix(addSub([200, 900], [120, 700]), () => { const a = R(1000, 4999), b = R(201, 899), c = R(101, 799); return Q(`${a} + ${b} − ${c}`, a + b - c); })),
      L('Two digits × two digits', 'mul', mul([12, 35], [12, 35])),
      L('Big times', 'mul', mul([123, 999], [4, 9])),
      L('Big division', 'div', mix(div([6, 9], [111, 500]), div([12, 25], [12, 40])))],
    ['Monster times',
      L('Friendly giants', 'mul', giants),
      L('Squares to 60', 'pow', square(26, 60)),
      L('Big roots', 'pow', mix(root(26, 60), cbrt(4, 12))),
      L('Monster multiply', 'mul', mul([21, 79], [21, 79], (a, b) => a * b < 5000), 32)],
    ['Percent master',
      L('Wild percents', 'pct', pct([17, 13, 23, 35, 45, 65, 7.5, 12.5, 2.5, 37.5, 62.5, 125, 150, 175], () => pick([200, 300, 400, 80, 160, 240, 120, 600, 800, 40, 500, 60]), 1)),
      L('Percent change', 'pct', mix(pctChange, compound)),
      L('Backwards percents', 'pct', mix(origPrice([15, 30, 35, 40, 60, 12.5], () => R(2, 25) * 20), afterRise, revPct([15, 35, 45, 60, 75, 12.5], () => R(2, 30) * 20))),
      L('Money math', 'real', money)],
    ['Fractions and formulas',
      L('Fractions and decimals', 'frac', mix(
        fracOf([[7, 8], [5, 6], [11, 12], [7, 9], [9, 16], [5, 16], [13, 20], [7, 15]], 4, 15),
        fracDec([[1, 8], [3, 8], [5, 8], [7, 8], [3, 20], [7, 20], [9, 20], [9, 25], [7, 25], [3, 40], [7, 40], [11, 40], [3, 50]]))),
      L('Decimal products', 'frac', decMul(2)),
      L('Two-sided x', 'alg', mix(lin2, lin([6, 15], [3, 15], [10, 60]))),
      L('Long chains', 'mix', mix(T.long1, T.long2, T.sqDiff, T.twoProdBig), 30)],
    ['Grandmaster',
      L('Powers', 'pow', pow([[2, 7], [2, 8], [2, 9], [2, 10], [2, 11], [2, 12], [3, 4], [3, 5], [3, 6], [4, 4], [4, 5], [5, 4], [6, 3], [7, 3], [8, 3], [9, 3], [11, 3], [12, 3], [15, 3]])),
      L('Three steps', 'mix', mix(T.three1, T.three2, T.three3, T.three4), 30),
      L('Speed and rates', 'real', rate, 26),
      L('Number series', 'mix', series, 26)],
  ],
};

/* What each level trains. Used by Practice and by the stats. */
const TOPICS = [
  { id: 'add',  name: 'Plus',      sym: '+',   color: '#3ddc97', eg: '47 + 38' },
  { id: 'sub',  name: 'Minus',     sym: '−',   color: '#35d7e6', eg: '83 − 29' },
  { id: 'mul',  name: 'Times',     sym: '×',   color: '#4da3ff', eg: '23 × 4' },
  { id: 'div',  name: 'Divide',    sym: '÷',   color: '#8f7bff', eg: '96 ÷ 8' },
  { id: 'pct',  name: 'Percent',   sym: '%',   color: '#ffb84d', eg: '35% of 80' },
  { id: 'frac', name: 'Fractions', sym: '½',   color: '#ff8a4d', eg: '¾ of 48 · 0.6 + 1.7' },
  { id: 'pow',  name: 'Squares',   sym: 'x²',  color: '#ff6fb1', eg: '14² · √169' },
  { id: 'alg',  name: 'Find x',    sym: '?',   color: '#ff7a66', eg: '3x + 4 = 19' },
  { id: 'real', name: 'Real life', sym: '$',   color: '#5ad1a5', eg: 'tips · change · time' },
  { id: 'mix',  name: 'Mixed',     sym: '( )', color: '#b9c0e4', eg: '(7 + 5) × 4 · averages' },
];
/* sums that are not in the levels of that difficulty, but good to practice */
const TOPIC_EXTRA = { real: { 0: [life(0)] } };

/* Levels 5, 10, 15 and 20 are checkpoints (a mix of the chapter), level 25 is the final (a mix of the whole difficulty). */
const LEVELS = {};
for (const D of DIFFS) {
  const out = [], all = [];
  CHAPTERS[D.id].forEach(([chapter, ...group], gi) => {
    group.forEach(l => {
      const make = l.g;
      l.ch = chapter;
      l.g = () => { const q = make(); q.k = l.topic; return q; };    // every question knows its topic
      out.push(l); all.push(l);
    });
    if (gi < 4) out.push({ t: `Checkpoint ${gi + 1}`, ch: chapter, g: mix(...group.map(l => l.g)), of: group, cp: true });
    else out.push({ t: `${D.name} final`, ch: chapter, g: mix(...all.map(l => l.g)), of: all, final: true });
  });
  LEVELS[D.id] = out;
}
/* all 80 normal levels from the first to the last: a ladder that only goes up */
const LADDER = DIFFS.flatMap((D, d) => LEVELS[D.id].map((l, i) => ({ l, d, i })).filter(x => x.l.topic));

/* n different questions for one round. gen: one question maker, or a list with one for each place */
function makeSet(gen, n) {
  // no repeats, no mirrored twins (6 + 8 then 8 + 6), and not the same answer twice in a row
  const seen = new Set(), sigs = new Set(), out = [];
  const sig = q => { const p = plain(q.t); return p.replace(/[\d.]+/g, '#') + '|' + (p.match(/[\d.]+/g) || []).sort().join(','); };
  while (out.length < n) {
    const prev = out[out.length - 1], g = Array.isArray(gen) ? gen[out.length % gen.length] : gen;
    const fresh = q => !seen.has(q.t) && !sigs.has(sig(q)) && !(prev && prev.a === q.a);
    let q = tryGen(g, fresh, 60);
    if (!fresh(q)) q = tryGen(g, q => !seen.has(q.t), 60);
    seen.add(q.t); sigs.add(sig(q)); out.push(q);
  }
  return out;
}

/* a rough guess of how much work a question is, to put the lighter ones first */
function effort(q) {
  const p = plain(q.t), ns = (p.match(/\d+(\.\d+)?/g) || []);
  let e = Math.log2(2 + Math.abs(q.a)) * 0.35;
  ns.forEach(n => { const s = n.replace('.', '').replace(/^0+|0+$/g, ''); e += s.length - (/^[125]$/.test(s) ? 0.6 : 0) + (n.includes('.') ? 0.3 : 0); });
  if (ns.length === 2 && / \+ /.test(p) && carry(+ns[0], +ns[1])) e += 0.8;
  if (ns.length === 2 && / − /.test(p) && borrow(+ns[0], +ns[1])) e += 0.8;
  return e;
}
/* n questions that slowly get heavier */
function rampSet(gen, n) {
  const seen = new Set(), all = makeSet(gen, n * 2).filter(q => !seen.has(q.t) && seen.add(q.t)).map(q => ({ q, e: effort(q) })).sort((x, y) => x.e - y.e), out = [];
  if (all.length < n) return makeSet(gen, n);
  const step = all.length / n;                                       // small levels (squares) have fewer than 2n different questions
  for (let i = 0; i < n; i++) { const a = Math.floor(i * step), b = Math.floor((i + 1) * step) - 1; out.push(all[R(a, Math.max(a, b))].q); }
  for (let i = 1; i < n - 1; i++) if (out[i].a === out[i - 1].a) [out[i], out[i + 1]] = [out[i + 1], out[i]];
  return out;
}
/* The 10 questions of a level. New things get heavier step by step, and question 4 and 8 come from earlier levels:
   mixing old and new is what makes it stick. A checkpoint asks about every level of its chapter. */
function levelSet(diff, idx) {
  const lv = LEVELS[diff], l = lv[idx], N = QUESTIONS_PER_LEVEL;
  if (l.of) return makeSet(shuffle([...shuffle(l.of), ...shuffle(l.of), ...shuffle(l.of)].slice(0, N)).map(x => x.g), N);
  const d = DIFFS.findIndex(D => D.id === diff), at = LADDER.findIndex(x => x.d === d && x.i === idx);
  const near = shuffle(LADDER.slice(Math.max(0, at - 10), at)), old = [...near.filter(x => x.l.topic !== l.topic), ...near.filter(x => x.l.topic === l.topic)].slice(0, 2);
  const out = rampSet(l.g, N - old.length), texts = new Set(out.map(q => q.t));
  old.forEach((x, i) => { const q = tryGen(x.l.g, q => !texts.has(q.t), 40); q.rev = x.l.t; texts.add(q.t); out.splice(i ? 7 : 3, 0, q); });
  return out;
}

/* one topic only, for Practice: which difficulties have it, and a question maker */
const topicGens = (id, d) => [...LEVELS[DIFFS[d].id].filter(l => l.topic === id).map(l => l.g), ...((TOPIC_EXTRA[id] || {})[d] || []).map(g => () => { const q = g(); q.k = id; return q; })];
const topicDiffs = id => DIFFS.map((_, d) => d).filter(d => topicGens(id, d).length);
const topicGen = (id, d) => { const gs = topicGens(id, d); return () => pick(gs)(); };

const poolGen = d => { const lv = LEVELS[DIFFS[d].id]; return () => pick(lv).g(); };
/* short "plain sum" questions only: used by Sprint and Bigger */
const exprGen = d => { const g = poolGen(d); return () => tryGen(g, q => q.expr && plain(q.t).length <= 20); };
