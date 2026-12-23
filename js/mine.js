'use strict';
/* Your way: the player builds an own way to a sum, one easy step at a time (40 × 6, then 7 × 6, then 240 + 42). The app works out each step,
   checks that it is fair, and at the end compares with the way it would go itself. */
const MINE_C = '#5ad1a5';
const Mine = {
  MAX: 6,
  /* sums with more than one good way, from easy to hard */
  LIST: ['47+38', '83−29', '47×6', '56+35', '46×5', '100−37', '23×4', '72−48', '9×37', '64+29', '132÷4', '38×3',
    '15×28', '12×34', '168÷7', '4×37', '25×36', '99×7', '135÷5', '19×14', '1000−286', '16×35', '248+375', '11×43',
    '34×27', '48×52', '65×65', '43×47', '13×14', '97×96', '23×23', '99×34', '650÷25', '36×45', '72×25', '503−278'],
  nz: n => String(n).replace(/[.0]/g, '').length,                                // how many digits are not zero
  show: s => s.replace(/([+−×÷])/g, ' $1 '),
  val: (a, o, b) => tidy(o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : a / b),
  parse(s) { const m = String(s).match(/^(\d+(?:\.\d+)?)([+−×÷])(\d+(?:\.\d+)?)$/); return m ? { a: +m[1], o: m[2], b: +m[3] } : null; },
  /* a rough count of the work in one step: columns that both have something, carries, pieces of a product */
  cost(a, o, b) {
    const p10 = n => /^10*$/.test(String(n));
    if (o === '×') return p10(a) || p10(b) ? 0 : a === 2 || b === 2 ? 1 : this.nz(a) * this.nz(b);
    if (o === '÷') return p10(b) ? 0 : b === 2 ? 1 : this.nz(tidy(a / b)) * this.nz(b) + 1;
    const dp = n => (String(n).split('.')[1] || '').length, k = 10 ** Math.max(dp(a), dp(b)), A = String(Math.round(a * k)).split('').reverse().map(Number), B = String(Math.round(b * k)).split('').reverse().map(Number);
    let c = 0, carry = 0, n = 0;
    for (let i = 0; i < Math.max(A.length, B.length); i++) { const x = A[i] || 0, y = B[i] || 0; if (x && y) c++; carry = o === '+' ? (x + y + carry > 9 ? 1 : 0) : (x - carry < y ? 1 : 0); n += carry; }
    return c + n;
  },
  /* the numbers a player may start from: the numbers of the sum, their parts (47 = 40 and 7), their round neighbours (38 → 40, 30),
     the gap to those (2), their half and double, and every result so far */
  tied(n, x, steps) {
    if (steps.some(s => s.v === n)) return true;
    for (const k of x.n) {
      if (n === k || n === k * 2 || n * 2 === k) return true;
      const str = String(k);
      if (Number.isInteger(k)) for (let i = 0; i < str.length; i++) { const d = +str[i] * 10 ** (str.length - 1 - i); if (d && (n === d || n === +str[i])) return true; if (i && (n === +str.slice(i) || n === k - +str.slice(i))) return true; }
      for (const r of [10, 100, 1000]) if (r < k * 10) for (const e of [Math.floor(k / r) * r, Math.ceil(k / r) * r]) if (e && (n === e || (n === Math.abs(k - e) && n))) return true;
    }
    return false;
  },
  /* may this number stand in a step? It must come from somewhere: the sum, an earlier step, or it is simple */
  from(n, x, steps) {
    if (this.nz(n) <= 1 || (Number.isInteger(n) && n <= 20)) return true;
    if (Number.isInteger(n)) for (let k = 2; k <= 12; k++) if (n % k === 0 && this.nz(n / k) <= 1) return true;                  // out of the times table: 140 is 7 × 20
    const known = [...x.n, ...steps.map(s => s.v)];
    if (x.n.some(k => Math.abs(n - k) <= 3)) return true;
    return known.some(k => n === k || n === k * 2 || n * 2 === k || [10, 100, 1000].some(r => r < k * 10 && [Math.round(k / r) * r, Math.floor(k / r) * r, Math.ceil(k / r) * r].includes(n)));
  },
  /* one typed step. x = the sum (from Ask.read), steps = the ones before. Gives { err } or { a, o, b, v, t, done } */
  step(x, steps, s) {
    const p = this.parse(s);
    if (!p) return { err: 'Type a small sum, like 40 × 6.' };
    const { a, o, b } = p, [m, n] = x.n, same = o === x.op && ((a === m && b === n) || ((o === '+' || o === '×') && a === n && b === m));
    if (same) return { err: 'That is the sum itself. Cut it into easier steps.' };
    if (o === '÷' && b === 0) return { err: 'Nothing can be divided by 0.' };
    if (((o === '+' || o === '−') && (a === 0 || b === 0)) || ((o === '×' || o === '÷') && (a === 1 || b === 1))) return { err: 'That step changes nothing. Try another one.' };
    const v = this.val(a, o, b);
    if (v < 0) return { err: 'That goes below zero. Try another step.' };
    if (!isDec(v, 2)) return { err: `${a} ÷ ${b} does not come out even. Try another step.` };
    for (const q of [a, b]) if (!this.from(q, x, steps)) return { err: `Where does ${q} come from? Make it in a step first.` };
    if (!this.tied(a, x, steps) && !this.tied(b, x, steps)) return { err: 'Start from a number of the sum, or from a step you made.' };
    if (this.cost(a, o, b) > this.cost(m, x.op, n)) return { err: 'That step is harder than the sum itself. Find an easier one.' };
    if (steps.some(t => t.a === a && t.o === o && t.b === b)) return { err: 'You have that step already.' };
    return { a, o, b, v, t: `${a} ${o} ${b}`, done: v === x.a };
  },
  /* typing a step: digits, one sign, one point per number */
  type(s, k) {
    if (k === 'back') return s.slice(0, -1);
    const m = s.match(/^([\d.]*)([+−×÷]?)([\d.]*)$/), cur = m[2] ? m[3] : m[1];
    if ('+−×÷'.includes(k)) return !m[1] || /\.$/.test(m[1]) ? s : m[2] ? (m[3] ? s : m[1] + k) : s + k;
    if (k === '.') return !cur || cur.includes('.') ? s : s + k;
    if (!/^\d$/.test(k)) return s;
    if (cur === '0') return s.slice(0, -1) + k;
    return cur.replace('.', '').length >= 6 || (cur.split('.')[1] || '').length >= 2 ? s : s + k;
  },
  sum(i) { return Ask.read(this.LIST[((i % this.LIST.length) + this.LIST.length) % this.LIST.length]); },
  /* how the app would do it: the number of steps and the steps */
  theirs(x) { const w = Ask.way(x); return w && w.steps && w.steps.length ? w : null; },
  /* a first step to show as an example: a part of the first number with the second one */
  eg(x) {
    const [a, b] = x.n, top = n => { const k = 10 ** (String(n).length - 1); return Math.floor(n / k) * k; };
    if (x.op === '×') return a >= 20 ? `${top(a)} × ${b}` : `${a} × ${top(b)}`;
    if (x.op === '÷') return `${Math.floor(a / (b * 10)) * b * 10} ÷ ${b}`;
    return `${a} ${x.op} ${top(b)}`;
  },
  count: () => Store.markOf('yw:n'),
  short: () => Store.markOf('yw:s'),
  at() { return this.count(); },                      // the place in the list: one further with every sum solved
  save(asShort) { Store.mark('yw:n', this.count() + 1); if (asShort) Store.mark('yw:s', this.short() + 1); },
};
