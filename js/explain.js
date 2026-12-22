'use strict';
/* How to work a question out in the head, step by step.
   explain(q) gives a list of steps [what to do, result, small note] or null when there is nothing to add.
   The last result is always the answer. tests/explain_test.js checks every step. */

const asText = t => plain(String(t)
  .replace(/<span class="fr"><b>(\d+)<\/b><b>(\d+)<\/b><\/span>/g, '$1/$2')
  .replace(/<sup>(\d+)<\/sup>/g, '^$1')
  .replace(/<span class="box"><\/span>/g, '□'));

const Steps = {
  /* 347 -> [300, 40, 7] */
  parts(n) { return String(n).split('').map((c, i, all) => +c * 10 ** (all.length - 1 - i)).filter(Boolean); },
  dp(n) { const s = String(tidy(n)); return s.includes('.') ? s.split('.')[1].length : 0; },
  /* decimals: work with whole numbers, then put the point back */
  scaled(a, b, op, fn) {
    const k = 10 ** Math.max(this.dp(a), this.dp(b)), A = tidy(a * k), B = tidy(b * k), r = op === '+' ? A + B : A - B;
    return [...(fn(A, B) || [[`${A} ${op} ${B}`, r]]), [`${r} ÷ ${k}`, tidy(r / k), 'put the point back']];
  },
  add(a, b) {
    if (this.dp(a) || this.dp(b)) return this.scaled(a, b, '+', (x, y) => this.add(x, y));
    if (b > a) [a, b] = [b, a];
    if (b < 10) {
      const up = (10 - a % 10) % 10;
      return !up || b <= up ? null : [[`${a} + ${up}`, a + up, 'up to the next ten'], [`${a + up} + ${b - up}`, a + b]];
    }
    for (const [x, y] of [[a, b], [b, a]]) {                                               // 198 + 660: 200 is right next to it
      const k = 100 - y % 100;
      if (k <= 3 && x > 100) return [[`${x} + ${y + k}`, x + y + k, 'round up'], [`${x + y + k} − ${k}`, a + b, `${k} too many`]];
    }
    if (a % 10 && a % 10 + b % 10 >= 10) {                                                // round the one that is closest to a ten
      if (a % 10 > b % 10) [a, b] = [b, a];
      const k = 10 - b % 10;
      if (k <= 3) return [[`${a} + ${b + k}`, a + b + k, 'round up'], [`${a + b + k} − ${k}`, a + b, `${k} too many`]];
    }
    return this.oneByOne(a, this.parts(b), 1) || this.tens(a, b, 1);
  },
  sub(a, b) {
    if (this.dp(a) || this.dp(b)) return this.scaled(a, b, '−', (x, y) => this.sub(x, y));
    if (b < 10) { const d = a % 10; return d && b > d ? [[`${a} − ${d}`, a - d, 'down to the ten'], [`${a - d} − ${b - d}`, a - b]] : null; }
    const k = 10 - b % 10;
    if (k <= 3 && a % 10 < b % 10 && a >= b + k) return [[`${a} − ${b + k}`, a - b - k, 'round up'], [`${a - b - k} + ${k}`, a - b, `${k} too many taken`]];
    if (a % 100 === 0 && b % 10) {                                                        // from a round number: count up
      const ten = Math.ceil(b / 10) * 10, out = [[`From ${b} up to ${ten}`, ten - b]];
      if (a > ten) out.push([`From ${ten} up to ${a}`, a - ten], [`${ten - b} + ${a - ten}`, a - b]);
      return out;
    }
    return this.oneByOne(a, this.parts(b), -1) || this.tens(a, b, -1);
  },
  /* 781 + 90 and 419 − 80: only tens, but over the edge of a hundred */
  tens(a, b, sign) {
    const t = a % 100 - a % 10, to = sign > 0 ? 100 - t : t;                              // so many tens until the edge
    if (b >= 100 || b % 10 || b <= to || (sign < 0 && a < 100)) return null;
    const op = sign > 0 ? '+' : '−', back = sign > 0 ? '−' : '+', edge = a + sign * to;
    if (b >= 70 || !to) return [[`${a} ${op} 100`, a + sign * 100, 'a round 100'], [`${a + sign * 100} ${back} ${100 - b}`, a + sign * b, `${100 - b} too many${sign > 0 ? '' : ' taken'}`]];
    return [[`${a} ${op} ${to}`, edge, sign > 0 ? 'up to the hundred' : 'down to the hundred'], [`${edge} ${op} ${b - to}`, a + sign * b, 'the rest']];
  },
  oneByOne(a, parts, sign) {
    if (parts.length < 2) return null;
    let s = a;
    return parts.map(p => { const r = [`${s} ${sign > 0 ? '+' : '−'} ${p}`, s + sign * p]; s += sign * p; return r; });
  },
  mul(a, b) {
    const da = this.dp(a), db = this.dp(b);
    if (da || db) {
      const m = [0.5, 0.25, 0.75, 1.5, 2.5].find(x => x === a || x === b);
      if (m) {
        const n = m === a ? b : a, h = tidy(n / 2), q = tidy(n / 4), ans = tidy(m * n);
        if (m === 0.5) return [[`${n} ÷ 2`, h, 'half of it']];
        if (m === 0.25) return [[`${n} ÷ 4`, q, 'halve it twice']];
        if (m === 0.75) return [[`${n} ÷ 4`, q, 'a quarter'], [`${q} × 3`, ans]];
        if (m === 1.5) return [[`${n} ÷ 2`, h, 'half of it'], [`${n} + ${h}`, ans]];
        return [[`${n} × 2`, tidy(2 * n)], [`${n} ÷ 2`, h, 'half of it'], [`${tidy(2 * n)} + ${h}`, ans]];
      }
      const A = tidy(a * 10 ** da), B = tidy(b * 10 ** db), k = 10 ** (da + db);
      return [...(this.mul(A, B) || [[`${A} × ${B}`, A * B]]), [`${A * B} ÷ ${k}`, tidy(a * b), 'put the point back']];
    }
    const has = x => a === x || b === x, other = x => a === x ? b : a, ans = a * b;
    if (has(1) || has(10) || has(100) || has(1000)) return null;
    if (a <= 10 && b <= 10) {
      const k = Math.min(a, b), n = Math.max(a, b);
      if (k === 2) return null;
      if (k === 3) return [[`2 × ${n}`, 2 * n], [`${2 * n} + ${n}`, ans]];
      if (k === 4) return [[`2 × ${n}`, 2 * n], [`2 × ${2 * n}`, ans, 'double it again']];
      if (k === 5) return [[`10 × ${n}`, 10 * n], [`${10 * n} ÷ 2`, ans]];
      if (n === 9) return [[`10 × ${k}`, 10 * k], [`${10 * k} − ${k}`, ans]];
      return [[`5 × ${n}`, 5 * n], [`${k - 5} × ${n}`, (k - 5) * n], [`${5 * n} + ${(k - 5) * n}`, ans]];
    }
    for (const [x, f] of [
      [5, n => [[n % 2 ? `${n} × 10` : `${n} ÷ 2`, n % 2 ? n * 10 : n / 2], [n % 2 ? `${n * 10} ÷ 2` : `${n / 2} × 10`, ans]]],
      [50, n => [[`${n} × 100`, n * 100], [`${n * 100} ÷ 2`, ans]]],
      [25, n => n % 4 ? [[`${n} × 100`, n * 100], [`${n * 100} ÷ 4`, ans, 'halve it twice']] : [[`${n} ÷ 4`, n / 4], [`${n / 4} × 100`, ans]]],
      [125, n => n % 8 ? [[`${n} ÷ 4`, n / 4], [`${n / 4} × 500`, ans]] : [[`${n} ÷ 8`, n / 8], [`${n / 8} × 1000`, ans]]],
      [250, n => [[`${n} ÷ 4`, n / 4], [`${n / 4} × 1000`, ans]]],
      [11, n => [[`${n} × 10`, n * 10], [`${n * 10} + ${n}`, ans]]],
      [111, n => [[`${n} × 100`, n * 100], [`${n} × 10`, n * 10], [`${n * 100} + ${n * 10} + ${n}`, ans]]],
      [9, n => [[`${n} × 10`, n * 10], [`${n * 10} − ${n}`, ans]]],
      [99, n => [[`${n} × 100`, n * 100], [`${n * 100} − ${n}`, ans]]],
      [98, n => [[`${n} × 100`, n * 100], [`${n * 100} − ${2 * n}`, ans]]],
      [101, n => [[`${n} × 100`, n * 100], [`${n * 100} + ${n}`, ans]]],
      [102, n => [[`${n} × 100`, n * 100], [`${n * 100} + ${2 * n}`, ans]]],
    ]) if (has(x) && !(x === 25 && other(x) < 10 && other(x) % 4) && Number.isInteger(x === 250 || x === 125 ? other(x) / 4 : 1)) return f(other(x));
    const mid = (a + b) / 2, d = Math.abs(a - b) / 2;
    if (d && d <= 3 && mid % 10 === 0) return [[`${mid} × ${mid}`, mid * mid, 'the round number in the middle'], [`${mid * mid} − ${d * d}`, ans, `${d} × ${d} less`]];
    if (has(15)) { const n = other(15); return [[`${n} × 10`, n * 10], [`${n * 10} ÷ 2`, n * 5, `that is ${n} × 5`], [`${n * 10} + ${n * 5}`, ans]]; }
    if (a % 10 === 0 || b % 10 === 0) { const [r, n] = a % 10 === 0 ? [a, b] : [b, a]; const u = r / 10; return u * n <= 10 ? null : [...(this.short(u, n) || []), [`${u * n} × 10`, ans]]; }
    let [n, k] = a >= b ? [a, b] : [b, a];
    if (k < 10) {                                                                         // hundreds, tens, ones, then together
      const ps = this.parts(n), out = ps.map(p => [`${p} × ${k}`, p * k]);
      return ps.length < 2 ? out : [...out, [ps.map(p => p * k).join(' + '), ans]];
    }
    if (n < 100 && n % 10 < k % 10) [n, k] = [k, n];                                       // take the easier one apart
    const o = k % 10, up = 10 - o;
    if (up <= 2) return [[`${n} × ${k + up}`, n * (k + up)], [`${n * (k + up)} − ${n * up}`, ans, up === 1 ? `once ${n} less` : `twice ${n} less`]];
    return [[`${n} × ${k - o}`, n * (k - o)], [`${n} × ${o}`, n * o], [`${n * (k - o)} + ${n * o}`, ans]];
  },
  /* one line for a small product inside a longer way */
  short(a, b) { return a === 1 ? null : [[`${a} × ${b}`, a * b]]; },
  div(a, b) {
    const q = a / b;
    if (b === 1 || b === 10 || b === 100) return null;
    if (!Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(q)) return null;
    if (q <= 12) return [[`What times ${b} is ${a}?`, q, `${b} × ${q} = ${a}`]];
    if (b === 2 && a % 20 === 0) return [[`${a / 10} ÷ 2`, a / 20], [`${a / 20} × 10`, q]];
    const ps = this.parts(q).filter(Boolean);
    if (ps.length < 2) return [[`${a / 10} ÷ ${b}`, q / 10], [`${q / 10} × 10`, q]];
    const two = [ps[0], q - ps[0]];
    return [[`${two[0] * b} ÷ ${b}`, two[0], 'take out a big easy part'], [`${two[1] * b} ÷ ${b}`, two[1], 'then the rest'], [`${two[0]} + ${two[1]}`, q]];
  },
  pct(p, n) {
    const ans = tidy(p * n / 100), t = tidy(n / 10), o = tidy(n / 100);
    const easy = {
      50: () => [[`${n} ÷ 2`, ans]], 25: () => [[`${n} ÷ 4`, ans, 'halve it twice']], 75: () => [[`${n} ÷ 4`, tidy(n / 4), '25%'], [`${tidy(n / 4)} × 3`, ans]],
      10: () => [[`${n} ÷ 10`, ans]], 20: () => [[`${n} ÷ 10`, t, '10%'], [`${t} × 2`, ans]], 5: () => [[`${n} ÷ 10`, t, '10%'], [`${t} ÷ 2`, ans]],
      12.5: () => [[`${n} ÷ 8`, ans, 'halve it three times']], 37.5: () => [[`${n} ÷ 8`, tidy(n / 8), '12.5%'], [`${tidy(n / 8)} × 3`, ans]], 62.5: () => [[`${n} ÷ 8`, tidy(n / 8), '12.5%'], [`${tidy(n / 8)} × 5`, ans]],
      2.5: () => [[`${n} ÷ 10`, t, '10%'], [`${t} ÷ 4`, ans]], 7.5: () => [[`${n} ÷ 10`, t, '10%'], [`${t} ÷ 4`, tidy(t / 4), '2.5%'], [`${t} − ${tidy(t / 4)}`, ans]],
      125: () => [[`${n} ÷ 4`, tidy(n / 4), '25%'], [`${n} + ${tidy(n / 4)}`, ans]], 150: () => [[`${n} ÷ 2`, tidy(n / 2), '50%'], [`${n} + ${tidy(n / 2)}`, ans]], 175: () => [[`${n} ÷ 4`, tidy(n / 4), '25%'], [`${n} × 2`, 2 * n, '200%'], [`${2 * n} − ${tidy(n / 4)}`, ans]],
    };
    if (easy[p]) return easy[p]();
    if ([25, 50, 75, 20].includes(n) && p % 10) return [[`${n}% of ${p}`, ans, 'swap them, it is the same'], ...(this.pct(n, p) || [])].slice(0, 3);
    if (p === 90) return [[`${n} ÷ 10`, t, '10%'], [`${n} − ${t}`, ans]];
    const T = Math.floor(p / 10), r = tidy(p % 10), out = [], sum = [];
    if (T) { out.push([`${n} ÷ 10`, t, '10%']); if (T > 1) out.push([`${t} × ${T}`, tidy(t * T), `${T * 10}%`]); sum.push(tidy(t * T)); }
    if (r === 5) { out.push([`${t} ÷ 2`, tidy(t / 2), '5%']); sum.push(tidy(t / 2)); }
    else if (r) { out.push([`${n} ÷ 100`, o, '1%']); if (r > 1) out.push([`${o} × ${r}`, tidy(o * r), `${r}%`]); sum.push(tidy(o * r)); }
    if (sum.length > 1) out.push([sum.join(' + '), ans]);
    return out;
  },
  /* p% is v. How much is 100%? */
  back(p, v) {
    const u = (p % 25 ? [20, 10, 5, 12.5, 2.5, 1] : [25]).find(x => Number.isInteger(tidy(p / x))), k = tidy(p / u), one = tidy(v / k), m = tidy(100 / u);
    const out = k > 1 ? [[`${v} ÷ ${k}`, one, `that is ${u}%`]] : [];
    return p === 50 || p === 25 || p === 20 ? [[`${v} × ${100 / p}`, tidy(v * 100 / p)]] : [...out, [`${one} × ${m}`, tidy(one * m)]];
  },
  sq(n) {
    if (n <= 10) return n < 4 ? null : this.mul(n, n);
    const r = n % 10;
    if (r === 0) return [[`${n / 10} × ${n / 10}`, n * n / 100], [`${n * n / 100} × 100`, n * n]];
    if (r === 5) { const t = (n - 5) / 10; return [[`${t} × ${t + 1}`, t * (t + 1)], [`${t * (t + 1)}, then 25`, n * n, 'squares that end in 5']]; }
    const k = r < 5 ? r : 10 - r, lo = n - k, hi = n + k;
    return [[`${lo} × ${hi}`, lo * hi, `${k} down, ${k} up`], [`${lo * hi} + ${k * k}`, n * n, `plus ${k} × ${k}`]];
  },
  pow(b, e) {
    const h = Math.ceil(e / 2), l = e - h, rep = k => Array(k).fill(b).join(' × ');
    if (b === 10) return null;
    if (e === 3) return [[`${b} × ${b}`, b * b], [`${b * b} × ${b}`, b ** 3]];
    const out = [[rep(h), b ** h]];
    if (l !== h) out.push([rep(l), b ** l]);
    return [...out, [`${b ** h} × ${b ** l}`, b ** e]];
  },
  /* a longer sum: brackets first, then × and ÷, then + and − from left to right */
  chain(text) {
    let s = text, end = null; const out = [], N = '\\d+(?:\\.\\d+)?';
    const val = (a, op, b) => tidy(op === '×' ? a * b : op === '÷' ? a / b : op === '+' ? a + b : a - b);
    const once = re => {
      const m = s.match(re); if (!m) return false;
      const v = val(+m[1], m[2], +m[3]), left = `${m[1]} ${m[2]} ${m[3]}`, more = m[2] === '×' && +m[1] > 10 && +m[3] > 10 && this.mul(+m[1], +m[3]); for (const x of more || [[left, v]]) { end = x; if (!out.some(o => o[0] === x[0])) out.push(x); }
      s = s.slice(0, m.index) + v + s.slice(m.index + m[0].length); return true;
    };
    for (let i = 0; i < 12; i++) {
      const sq = s.match(/(\d+)\^2/);
      if (sq) { const n = +sq[1]; out.push([`${n} × ${n}`, n * n]); s = s.replace(sq[0], n * n); continue; }
      const br = s.match(/\(([^()]*)\)/);
      if (br) {
        const keep = s; s = br[1];
        const ok = once(new RegExp(`(${N}) ([×÷]) (${N})`)) || once(new RegExp(`(${N}) ([+−]) (${N})`));
        if (!ok) return null;
        s = keep.slice(0, br.index) + (/^[\d.]+$/.test(s) ? s : `(${s})`) + keep.slice(br.index + br[0].length); continue;
      }
      if (once(new RegExp(`(${N}) ([×÷]) (${N})`)) || once(new RegExp(`(${N}) ([+−]) (${N})`))) continue;
      break;
    }
    if (end && out[out.length - 1][1] !== end[1]) out.push(end);                          // the last step is always the answer, even when that sum came up before
    return /^[\d.]+$/.test(s) ? out : null;
  },
};

const EXPLAIN = [
  ['# + #', (a, b) => Steps.add(a, b)],
  ['# − #', (a, b) => Steps.sub(a, b)],
  ['# × #', (a, b) => Steps.mul(a, b)],
  ['# ÷ #', (a, b) => Steps.div(a, b)],
  ['Double #', a => a < 20 || a % 10 === 0 ? null : [[`2 × ${a - a % 10}`, 2 * (a - a % 10)], [`2 × ${a % 10}`, 2 * (a % 10)], [`${2 * (a - a % 10)} + ${2 * (a % 10)}`, 2 * a]]],
  ['Half of #', a => Steps.div(a, 2)],
  ['#% of #', (p, n) => Steps.pct(p, n)],
  ['#% of (# × #)', (p, a, b) => [[`${a} × ${b}`, a * b], ...Steps.pct(p, a * b)]],
  ['#/# of #', (n, d, m) => n === 1 ? Steps.div(m, d) : [[`${m} ÷ ${d}`, m / d, `one of ${d} parts`], [`${m / d} × ${n}`, m / d * n]]],
  ['#/# of (# + #)', (n, d, a, b) => [[`${a} + ${b}`, a + b], [`${a + b} ÷ ${d}`, (a + b) / d, `one of ${d} parts`], [`${(a + b) / d} × ${n}`, (a + b) / d * n]]],
  ['#/# = □%', (n, d) => n === 1 ? [[`100 ÷ ${d}`, tidy(100 / d)]] : [[`100 ÷ ${d}`, tidy(100 / d), `one of ${d} parts`], [`${tidy(100 / d)} × ${n}`, tidy(100 * n / d)]]],
  ['#/# as a decimal', (n, d) => n === 1 ? [[`1 ÷ ${d}`, tidy(1 / d)]] : [[`1 ÷ ${d}`, tidy(1 / d), `one of ${d} parts`], [`${tidy(1 / d)} × ${n}`, tidy(n / d)]]],
  ['#^2 − #^2', (a, b) => [[`${a} − ${b}`, a - b], [`${a} + ${b}`, a + b], [`${a - b} × ${a + b}`, a * a - b * b, 'a shortcut for two squares']]],
  ['#^2', n => Steps.sq(n)],
  ['#^#', (b, e) => Steps.pow(b, e)],
  ['√#', n => {                                                                          // small ones are the table backwards; bigger ones: the tens, then the last digit
    const r = Math.round(Math.sqrt(n)), t = r - r % 10;
    if (r <= 12 || r % 10 === 0) return [[`□ × □ = ${n}, so □`, r, `${r} × ${r} = ${n}`]];
    const ends = { 1: '1 or 9', 4: '2 or 8', 9: '3 or 7', 6: '4 or 6', 5: '5' }[n % 10];
    return [[`${t} × ${t}`, t * t, 'too small'], [`${t + 10} × ${t + 10}`, (t + 10) ** 2, 'too big'], [`√${n}`, r, `it ends in ${ends}${n % 5 ? `, and is nearer to ${(r % 10 < 5 ? t : t + 10) ** 2}` : ''}`]];
  }],
  ['∛#', n => { const r = Math.round(Math.cbrt(n)); return [[`□ × □ × □ = ${n}, so □`, r, `${r} × ${r} × ${r} = ${n}`]]; }],
  ['# is what % of #?', (a, b) => a * 2 === b ? [[`${a} × 2`, b, 'so it is half'], ['100 ÷ 2', 50]] : a * 4 === b ? [[`${b} ÷ 4`, a, 'so it is a quarter'], ['100 ÷ 4', 25]] : a * 4 === b * 3 ? [[`${b} ÷ 4`, b / 4, '25%'], [`${a} ÷ ${b / 4}`, a * 4 / b, 'how many times 25%'], [`${a * 4 / b} × 25`, a / b * 100]] : [[`${b} ÷ 10`, tidy(b / 10), '10%'], [`${a} ÷ ${tidy(b / 10)}`, tidy(a / b * 10), 'how many times 10%'], [`${tidy(a / b * 10)} × 10`, tidy(a / b * 100)]]],
  ['Increase # by #%', (n, p) => Steps.change(n, p, 1)],
  ['Decrease # by #%', (n, p) => Steps.change(n, p, -1)],
  ['$# with #% off', (n, p) => Steps.change(n, p, -1)],
  ['$# bill + #% tip. Total?', (n, p) => Steps.change(n, p, 1)],
  ['Buy 3, pay for 2. $# each. Price of #?', (p, m) => [[`${m} ÷ 3`, m / 3], [`${m / 3} × 2`, m / 3 * 2, 'the ones you pay for'], [`${m / 3 * 2} × ${p}`, m / 3 * 2 * p]]],
  ['$# bill, #% tip. How much is the tip?', (n, p) => Steps.pct(p, n)],
  ['$#, #% off, then #% off', (n, p, r) => [...Steps.change(n, p, -1, true), ...Steps.change(tidy(n * (1 - p / 100)), r, -1, true)]],
  ['#% of □ = #', (p, v) => Steps.back(p, v)],
  ['After #% off it costs $#. Price before?', (p, c) => [[`100 − ${p}`, 100 - p, `you pay ${100 - p}%`], ...Steps.back(100 - p, c)]],
  ['After a #% rise it is #. What was it before?', (p, c) => [[`100 + ${p}`, 100 + p, `that is ${100 + p}%`], ...Steps.back(100 + p, c)]],
  ['□ + # = #', (b, c) => [[`${c} − ${b}`, c - b]]],
  ['# + □ = #', (a, c) => [[`${c} − ${a}`, c - a]]],
  ['# − □ = #', (a, c) => [[`${a} − ${c}`, a - c]]],
  ['□ − # = #', (b, c) => [[`${c} + ${b}`, c + b]]],
  ['# × □ = #', (a, c) => [[`${c} ÷ ${a}`, c / a]]],
  ['□ × # = #', (a, c) => [[`${c} ÷ ${a}`, c / a]]],
  ['# ÷ □ = #', (a, c) => [[`${a} ÷ ${c}`, a / c]]],
  ['□ ÷ # = #', (b, c) => [[`${c} × ${b}`, c * b]]],
  ['#x + # = #', (a, b, c) => [[`${c} − ${b}`, c - b, `${a}x`], [`${c - b} ÷ ${a}`, (c - b) / a, 'x']]],
  ['#x − # = #', (a, b, c) => [[`${c} + ${b}`, c + b, `${a}x`], [`${c + b} ÷ ${a}`, (c + b) / a, 'x']]],
  ['#x + # = #x + #', (a, b, c, d) => [[`${a} − ${c}`, a - c, `keep ${a - c}x on one side`], [`${d} − ${b}`, d - b, `${a - c}x`], ...(a - c > 1 ? [[`${d - b} ÷ ${a - c}`, (d - b) / (a - c), 'x']] : [])]],
  ['1 + 2 + 3 + … + #', n => [[`1 + ${n}`, n + 1, 'first and last'], [`${n + 1} × ${n}`, n * (n + 1)], [`${n * (n + 1)} ÷ 2`, n * (n + 1) / 2]]],
  ['2 + 4 + 6 + … + #', m => [[`${m} ÷ 2`, m / 2, 'so many numbers'], [`${m / 2} × ${m / 2 + 1}`, m / 2 * (m / 2 + 1)]]],
  ['1 + 3 + 5 + … + #', m => [[`${m + 1} ÷ 2`, (m + 1) / 2, 'so many numbers'], [`${(m + 1) / 2} × ${(m + 1) / 2}`, ((m + 1) / 2) ** 2]]],
  ['# + # + # + … + #', (a, b, c, z) => { const n = z / a, s = a + z; return [[`${z} ÷ ${a}`, n, 'so many numbers'], [`${a} + ${z}`, s, 'first and last'], [`${s} × ${n}`, s * n], [`${s * n} ÷ 2`, s * n / 2]]; }],
  ['You pay $# for $#. Change?', (p, n) => Steps.sub(p, n) || [[`${p} − ${n}`, tidy(p - n)]]],
  ['# tickets at $# each?', (n, p) => Steps.mul(n, p) || [[`${n} × ${p}`, n * p]]],
  ['# things at $# each?', (n, p) => { const r = Math.ceil(p); return [[`${n} × ${r}`, n * r, 'round up'], [`${n} × ${tidy(r - p)}`, tidy(n * (r - p)), 'too much'], [`${n * r} − ${tidy(n * (r - p))}`, tidy(n * p)]]; }],
  ['$# shared by # friends. Each pays?', (a, b) => Steps.div(a, b) || [[`${a} ÷ ${b}`, a / b]]],
  ['$# at half price?', a => Steps.div(a, 2)],
  ['# cost $#. Price of #?', (k, c, m) => [[`${c} ÷ ${k}`, tidy(c / k), 'the price of one'], [`${tidy(c / k)} × ${m}`, tidy(c / k * m)]]],
  ['# h # min. How many minutes?', (h, m) => [[`${h} × 60`, h * 60], [`${h * 60} + ${m}`, h * 60 + m]]],
  ['# people need # g of rice. # people?', (k, g, m) => [[`${g} ÷ ${k}`, g / k, 'for one'], [`${g / k} × ${m}`, g / k * m]]],
  ['$# a week. How much in a year (52 weeks)?', p => [[`50 × ${p}`, 50 * p], [`2 × ${p}`, 2 * p], [`${50 * p} + ${2 * p}`, 52 * p]]],
  ['# hours at $# an hour?', (h, w) => { const a = Math.floor(w), r = tidy(w - a); return [[`${h} × ${a}`, h * a], [`${h} × ${r}`, tidy(h * r)], [`${h * a} + ${tidy(h * r)}`, tidy(h * w)]]; }],
  ['$# split # : #. Bigger share?', (n, a, b) => [[`${a} + ${b}`, a + b, 'parts'], [`${n} ÷ ${a + b}`, n / (a + b), 'one part'], [`${n / (a + b)} × ${Math.max(a, b)}`, n / (a + b) * Math.max(a, b)]]],
  ['# km in # hours. Speed in km/h?', (d, t) => t === 0.5 ? [[`${d} × 2`, d * 2, 'half an hour, so twice as far']] : Number.isInteger(t) ? [[`${d} ÷ ${t}`, tidy(d / t)]] : [[`${d} × 2`, d * 2, `in ${t * 2} hours`], [`${d * 2} ÷ ${t * 2}`, tidy(d / t)]]],
  ['# km/h for # minutes. How many km?', (v, m) => { let g = m, r = 60; while (r) [g, r] = [r, g % r]; const x = v * g / 60; if (g === 60) return [[`${v} × ${m / 60}`, v * m / 60, 'full hours']]; return [[`${v} ÷ ${60 / g}`, x, `in ${g} minutes`], ...(m > g ? [[`${x} × ${m / g}`, x * m / g]] : [])]; }],
  ['# km at # km/h. How many minutes?', (d, v) => { let g = d, r = v; while (r) [g, r] = [r, g % r]; const x = 60 * g / v; if (g === v) return [[`${d} ÷ ${v}`, d / v, 'hours'], [`${d / v} × 60`, d / v * 60, 'minutes']]; return [[`60 ÷ ${v / g}`, x, `minutes for ${g} km`], ...(d > g ? [[`${x} × ${d / g}`, x * d / g]] : [])]; }],
  ['# machines make # parts an hour. # machines?', (k, n, m) => [[`${n} ÷ ${k}`, n / k, 'one machine'], [`${n / k} × ${m}`, n / k * m]]],
].map(([pattern, fn]) => [new RegExp('^' + pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/#/g, '(\\d+(?:\\.\\d+)?)') + '$'), fn]);

/* n plus or minus p percent; short = the percent in one line */
Steps.change = (n, p, sign, short) => {
  const x = tidy(p * n / 100), way = short ? null : Steps.pct(p, n);
  return [...(way && way.length > 1 ? way : [[`${p}% of ${n}`, x]]), [`${n} ${sign > 0 ? '+' : '−'} ${x}`, tidy(n + sign * x)]];
};

function explain(q) {
  const t = asText(q.t), nums = (t.match(/\d+(\.\d+)?/g) || []).map(Number);
  for (const [re, fn] of EXPLAIN) { const m = t.match(re); if (m) return fn(...m.slice(1).map(Number)) || null; }
  let m = t.match(/^Average of /);
  if (m) { const s = nums.reduce((a, b) => a + b, 0); return [[nums.join(' + '), s], [`${s} ÷ ${nums.length}`, tidy(s / nums.length)]]; }
  if ((m = t.match(/^From (\d+) to (\d+) is □% (more|less)$/))) {
    const [a, b] = [+m[1], +m[2]], d = Math.abs(a - b), one = tidy(a / 10);
    return [[`${Math.max(a, b)} − ${Math.min(a, b)}`, d, 'the change'], [`${a} ÷ 10`, one, '10%'], [`${d} ÷ ${one}`, tidy(d / one), 'how many times 10%'], [`${tidy(d / one)} × 10`, tidy(d / a * 100)]];
  }
  if ((m = t.match(/^(\d+) → ([+−])(\d+)% → ([+−])(\d+)%$/))) {
    const n = +m[1], s1 = m[2] === '+' ? 1 : -1, s2 = m[4] === '+' ? 1 : -1;
    return [...Steps.change(n, +m[3], s1, true), ...Steps.change(tidy(n * (1 + s1 * m[3] / 100)), +m[5], s2, true)];
  }
  if ((m = t.match(/^How many minutes from (\d+):(\d+) to (\d+):(\d+)\?$/))) {
    const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4], up = Math.ceil(a / 60) * 60, down = Math.floor(b / 60) * 60;
    if (up >= b || up === a) return up === a && down > a && b > down ? [[`${clock(a)} to ${clock(down)}`, down - a], [`${down - a} + ${b - down}`, b - a]] : null;
    const out = [[`${clock(a)} to ${clock(up)}`, up - a, 'to the full hour']], sum = [up - a];
    if (down > up) { out.push([`${clock(up)} to ${clock(down)}`, down - up]); sum.push(down - up); }
    if (b > down) { out.push([`${clock(down)} to ${clock(b)}`, b - down]); sum.push(b - down); }
    if (sum.length > 1) out.push([sum.join(' + '), b - a]);
    return out;
  }
  if (/^[\d.\s()+−×÷^]+$/.test(t)) return Steps.chain(t);
  return null;
}
