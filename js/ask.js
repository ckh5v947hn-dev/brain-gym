'use strict';
/* Ask any sum: the player types a sum, and the app finds the easiest way to do it in the head.
   It uses the tricks (tricks.js), the quick ways (faster.js) and the steps (explain.js), and has its own way for what they leave out.
   No screen code here (tests/ask_test.js runs it on its own). The screens are in newui.js. */

const ASK_EG = ['47×63', '15%240', '1000−387', '96÷4', '35²', '25×16', '298+457', '19×21', '18%50', '84÷6', '99×7', '6000−2750'];
const ASK_KEYS = { '+': '+', '-': '−', '−': '−', '*': '×', x: '×', X: '×', '×': '×', '/': '÷', ':': '÷', '÷': '÷', '%': '%', '^': '²', '²': '²' };
const Ask = {
  LEN: 14,
  /* the text after one more key. A key that does not fit changes nothing */
  type(s, k) {
    if (k === 'back') return s.slice(0, -1);
    const sign = /[+−×÷%²]/.test(s), last = s.slice(-1), num = s.split(/[+−×÷%²]/).pop(), full = s.length >= this.LEN;
    if (/^\d$/.test(k)) {
      if (last === '²') return s;
      if (num === '0') return s.slice(0, -1) + k;                                          // no number starts with 0
      const [i, f] = num.split('.'); return full || (f === undefined ? i.length >= 6 : f.length >= 2) ? s : s + k;
    }
    if (k === '.') return last === '²' || num.includes('.') || full ? s : s + (num === '' ? '0.' : '.');
    const o = ASK_KEYS[k]; if (!o) return s;
    if (sign) return /[+−×÷%]$/.test(s) && o !== '²' ? s.slice(0, -1) + o : s;              // another sign, as long as no second number stands there
    if (num === '' || last === '.' || full || (o === '²' && num.includes('.'))) return s;
    return s + o;
  },
  /* 47×63 -> 47 × 63, 15%240 -> 15% of 240 */
  show: s => s.replace(/([+−×÷])/, ' $1 ').replace('%', '% of ').replace('²', '<sup>2</sup>').trim(),
  /* what was typed: { t, a, op, n: [the numbers], and neg / rem / dec for the sums that do not come out plain }, or { err } */
  read(s) {
    const sq = s.match(/^(\d+)²$/), m = s.match(/^(\d+(?:\.\d+)?)([+−×÷%])(\d+(?:\.\d+)?)$/);
    if (sq) { const n = +sq[1]; return n > 999 ? { err: 'Squares work up to 999.' } : { s, t: `${n}<sup>2</sup>`, a: n * n, op: '²', n: [n] }; }
    if (!m) return { err: !s ? 'Type a sum first.' : /[+−×÷%]$/.test(s) ? 'Now the second number.' : /[+−×÷%]/.test(s) ? 'Finish the number.' : 'Now a sign: + − × ÷ % or ²' };
    const a = +m[1], op = m[2], b = +m[3], whole = Number.isInteger(a) && Number.isInteger(b), x = { s, op, n: [a, b], t: op === '%' ? `${a}% of ${b}` : `${a} ${op} ${b}` };
    const fine = v => Steps.dp(v) > 2 ? { err: 'Too many digits behind the point.' } : { ...x, a: v };
    if (op === '%') { if (Steps.dp(a) > 1) return { err: 'Use a simpler percent, like 12.5%.' }; return fine(tidy(a * b / 100)); }
    if (op === '÷') {
      if (!b) return { err: 'Nothing can be divided by 0.' }; if (!whole) return { err: 'For ÷, use whole numbers.' };
      const q = a / b; if (Number.isInteger(q)) return { ...x, a: q }; if (isDec(q, 3)) return { ...x, a: tidy(q), dec: Steps.dp(tidy(q)) };
      return { ...x, a: Math.floor(q), rem: a - b * Math.floor(q) };
    }
    if (op === '×' && (Math.min(a, b) >= 1000 || a * b >= 1e8)) return { err: 'Too big for the head. Make one number smaller.' };
    if (op === '−' && b > a) return { ...x, a: tidy(a - b), neg: true };
    return fine(tidy(op === '+' ? a + b : op === '−' ? a - b : a * b));
  },
  /* the answer as words: 2961, −13, 7 remainder 1 */
  answer: x => x.rem ? `${x.a} remainder ${x.rem}` : x.neg ? `−${tidy(-x.a)}` : String(x.a),
  good: (s, a) => Array.isArray(s) && s.length > 0 && s.length <= 5 && s.every(r => typeof r[1] === 'number' && isFinite(r[1]) && r[1] >= 0 && Steps.dp(r[1]) <= 2) && sameNum(String(s[s.length - 1][1]), a),
  /* a step where two awkward numbers meet, like 347 × 340 */
  hard: s => s.some(([l]) => { const m = l.match(/^(\d+) × (\d+)$/), nz = v => v.replace(/0/g, '').length; return !!m && nz(m[1]) > 1 && nz(m[2]) > 1 && Math.min(+m[1], +m[2]) > 20; }),
  /* a big times sum: take the easier number apart, hundreds, tens, ones */
  parts(a, b) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || !a || !b) return null;
    const nz = v => String(v).replace(/0/g, '').length, [n, k] = nz(a) < nz(b) || (nz(a) === nz(b) && a < b) ? [b, a] : [a, b], ps = Steps.parts(k);
    if (ps.length > 4) return null;
    if (ps.length === 1) { const d = +String(k)[0], z = k / d; return d === 1 || z === 1 ? null : [[`${n} × ${d}`, n * d], [`${n * d} × ${z}`, n * k, 'now the zeros']]; }
    return [...ps.map(p => [`${n} × ${p}`, n * p]), [ps.map(p => n * p).join(' + '), n * k]];
  },
  /* a big square: 347 = 300 + 47, so 300 × 300, twice 300 × 47, and 47 × 47 */
  bigSq(n) {
    const h = n - n % 100, r = n % 100; if (!h || !r) return null;
    return [[`${h} × ${h}`, h * h], [`2 × ${h} × ${r}`, 2 * h * r, 'both parts, twice'], [`${r} × ${r}`, r * r], [`${h * h} + ${2 * h * r} + ${r * r}`, n * n]];
  },
  /* a sum that needs no steps at all: what there is to say about it, or '' */
  easy(x) {
    const [a, b] = x.n, ten = v => [10, 100, 1000].includes(v), zeros = v => String(v).length - 1, s = k => k > 1 ? 's' : '';
    if (x.op === '×') {
      if (!a || !b) return 'Anything times 0 is 0.'; if (a === 1 || b === 1) return 'Times 1 changes nothing.';
      const t = ten(a) ? a : ten(b) ? b : 0, o = t === a ? b : a, k = zeros(t);
      if (t) return Number.isInteger(o) ? `Write ${k} zero${s(k)} behind the ${o}.` : `Move the point ${k} place${s(k)} to the right.`;
    }
    if (x.op === '÷') {
      if (!a) return '0 shared out is still 0.'; if (b === 1) return 'Divided by 1 changes nothing.'; if (a === b) return 'A number divided by itself is 1.';
      if (ten(b) && x.rem === undefined) { const k = zeros(b); return x.dec ? `Move the point ${k} place${s(k)} to the left.` : `Take ${k} zero${s(k)} away.`; }
    }
    if ((x.op === '+' || x.op === '−') && (!a || !b)) return 'Zero changes nothing.';
    if (x.op === '−' && a === b) return 'A number minus itself is 0.';
    if (x.op === '%') { if (a === 100) return '100% is all of it.'; if (!a || !b) return 'That leaves nothing: 0.'; }
    if (x.op === '²' && a < 2) return `${a} × ${a} is ${a}.`;
    return '';
  },
  /* 12.5 × 4: double one, halve the other */
  halves(a, b) {
    const [h, e] = Steps.dp(a) === 1 && String(a).endsWith('.5') ? [a, b] : [b, a];
    if (Steps.dp(h) !== 1 || !String(h).endsWith('.5') || !Number.isInteger(e) || e % 2 || e < 2) return null;
    return e === 2 ? [[`${h} × 2`, h * 2, 'double it']] : [[`${h} × 2`, h * 2, 'double this one'], [`${e} ÷ 2`, e / 2, 'halve the other'], [`${h * 2} × ${e / 2}`, tidy(a * b)]];
  },
  /* a square over 100: near a hundred it is one easy product, else take it apart */
  sq3(n) {
    const r = n % 100, H = n - r + (r > 50 ? 100 : 0), d = Math.abs(n - H);
    if (n <= 100 || !r || n % 10 === 5) return null;
    if (d <= 12) { const o = 2 * n - H; return [[`${o} × ${H}`, o * H, `${d} ${n > H ? 'up' : 'down'}, ${d} ${n > H ? 'down' : 'up'}`], [`${o * H} + ${d * d}`, n * n, `plus ${d} × ${d}`]]; }
    return n % 10 ? this.bigSq(n) : null;
  },
  /* the easiest way: { id: the trick or null, steps, note: one line before the steps, plain: nothing to work out, small: best known by heart } */
  /* what to say about a sum that has no steps */
  plain(x) {
    const [a, b = a] = x.n, lo = Math.min(a, b), hi = Math.max(a, b), round = v => v >= 10 && v % 10 === 0;
    if (x.op === '+' || x.op === '−') return lo < 10 ? `Nothing to take apart here. Just count ${x.op === '+' ? 'on' : 'back'}.` : round(a) || round(b) ? `One number is round. ${x.op === '+' ? 'Add it' : 'Take it away'} in one go.` : 'Go place by place: first the big part, then the small one.';
    if (x.op === '%') return a % 100 === 0 ? `${a}% is ${a / 100} times as much.` : `Find 1% first: move the point 2 places to the left. Then times ${a}.`;
    if (x.op === '÷') return hi <= 144 ? 'Small enough to know from the times table.' : `Think the other way round: what times ${b} gives ${a}?`;
    return hi <= 12 ? 'Small enough to know by heart.' : 'No shortcut for this one. Work it out part by part.';
  },
  way(x) {
    const [a, b] = x.n;
    if (x.neg) { const w = this.way(this.read(`${b}−${a}`)); return { ...w, note: `${b} is bigger than ${a}. So work out ${b} − ${a} and put a minus in front.` }; }
    if (x.rem !== undefined && !x.a) return { id: null, steps: [[asText(x.t), 0]], plain: true, note: `${b} is bigger than ${a}. It fits 0 times, and all of the ${a} is left over.` };
    if (x.rem !== undefined) {
      const q = x.a, big = q > 12 ? q - q % 10 : 0, out = [];
      if (big) out.push([`${b} × ${big}`, b * big, 'a big easy part'], [`${a} − ${b * big}`, a - b * big, 'what is still there']);
      const left = a - b * big, k = q - big;
      out.push([`${b} × ${k}`, b * k, `the most that fits into ${left}`]); if (big) out.push([`${big} + ${k}`, q, `so ${b} fits ${q} times`]);
      out.push([`${left} − ${b * k}`, x.rem, 'what is left over']);
      return { id: null, steps: out, note: `${b} does not go into ${a} without something left over.` };
    }
    const say = this.easy(x); if (say) return { id: null, steps: [[asText(x.t), x.a]], plain: true, note: say };
    if (x.dec) {
      const q0 = Math.floor(x.a), left = a - b * q0, k = 10 ** x.dec, part = tidy(left / b);
      if (!q0) return { id: null, steps: [[`${a * k} ÷ ${b}`, tidy(x.a * k), `${k === 10 ? 'ten' : k === 100 ? 'a hundred' : 'a thousand'} times as much`], [`${tidy(x.a * k)} ÷ ${k}`, x.a, 'put the point back']], note: `${b} is bigger than ${a}, so the answer is smaller than 1.` };
      return { id: null, steps: [[`${b} × ${q0}`, b * q0, `the most that fits into ${a}`], [`${a} − ${b * q0}`, left, 'what is left over'],
        [`${left} ÷ ${b}`, part, left * 2 === b ? 'that is a half' : left * 4 === b ? 'that is a quarter' : `${left * k} ÷ ${b} = ${tidy(part * k)}, then the point`], [`${q0} + ${part}`, x.a]], note: 'It does not come out whole. Share out what is left over too.' };
    }
    const q = { t: x.t, a: x.a }; let w = null;
    try { w = Faster.way(q); } catch (e) { w = null; }
    if (w && !this.good(w.steps, x.a)) w = null;
    if (!w) { let s = null; try { s = explain(q); } catch (e) { s = null; } if (this.good(s, x.a) && !(s.length === 1 && s[0][0] === asText(x.t))) w = { id: null, steps: s }; }
    if (x.op === '×' && (!w || (!w.id && this.hard(w.steps)))) { const s = this.parts(a, b); if (this.good(s, x.a) && (!w || !this.hard(s))) w = { id: null, steps: s }; }
    if (x.op === '×' && (!w || !w.id)) { const s = this.halves(a, b); if (this.good(s, x.a)) w = { id: null, steps: s }; }
    if (x.op === '²' && (!w || !w.id)) { const s = this.sq3(a); if (this.good(s, x.a)) w = { id: null, steps: s }; }
    if (!w && x.op === '%') { const s = [[`1% of ${b}`, tidy(b / 100), 'move the point 2 places'], [`${tidy(b / 100)} × ${a}`, x.a]]; if (a > 1 && this.good(s, x.a)) w = { id: null, steps: s }; }
    if (!w) return { id: null, steps: [[asText(x.t), x.a]], plain: true, note: this.plain(x) };
    return { ...w, small: Faster.small(asText(x.t), x.a) };
  },
  /* another sum of the same kind: the same sign, numbers of the same size, and if possible the same way through it */
  twin(x, w) {
    const keep = [0.25, 0.5, 0.75, 1, 1.5, 2.5, 5, 9, 10, 11, 12.5, 15, 20, 25, 50, 75, 99, 100, 101, 125, 1000];
    const like = v => {
      const s = String(v), [i, f = ''] = s.split('.'), d = i.length, lead = /^[1-9]0*$/.test(i) && !f;
      if (lead) return d === 1 ? R(2, 9) : +(R(1, 9) + '0'.repeat(d - 1));                 // 6000 stays a round number
      const end = +i % 10 === 0 ? 0 : +i % 10 === 5 ? 5 : -1;
      let n = d === 1 ? R(2, 9) : R(10 ** (d - 1), 10 ** d - 1); if (end >= 0 && d > 1) n = n - n % 10 + end; else if (d > 1 && n % 10 === 0) n += R(1, 9);
      return f ? +(n + '.' + (f.length === 1 ? R(1, 9) : R(1, 9) + '' + R(1, 9))) : n;
    };
    const make = loose => {
      const n = x.n.map(v => (w.plain && [0, 1, 10, 100, 1000].includes(v)) || (keep.includes(v) && (!loose || Math.random() < 0.5)) ? v : like(v));
      if (w.plain && x.n[0] === x.n[1] && '÷−'.includes(x.op)) n[1] = n[0];                                    // 7 ÷ 7 stays a number and itself
      else if (x.op === '÷' && !x.dec && !(w.plain && [10, 100, 1000].includes(n[1]))) { const q = x.a ? like(x.a) : 0, r = x.rem === undefined ? 0 : R(1, Math.max(1, n[1] - 1)); n[0] = n[1] * q + r; }      // a division is built from its answer
      return this.read(x.op === '²' ? `${n[0]}²` : `${n[0]}${x.op}${n[1]}`);
    };
    const kind = Faster.kind(w.steps), same = y => !y.err && y.s !== x.s && !!y.neg === !!x.neg && (y.rem === undefined) === (x.rem === undefined) && !!y.dec === !!x.dec && (y.a !== x.a || !x.a || !!w.plain);
    let spare = null;
    for (let i = 0; i < 900; i++) {
      const y = make(i > 500); if (!same(y)) continue;
      const v = this.way(y); if (v.plain !== w.plain) continue;
      if (v.id === w.id && (i > 450 || Faster.kind(v.steps) === kind)) return y;
      if (!spare && !w.id) spare = y;
    }
    return spare;
  },
  count: () => Store.markOf('ask:n'),
  asked() { Store.mark('ask:n', this.count() + 1); Store.save(); },
};
