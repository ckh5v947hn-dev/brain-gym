'use strict';
/* Ask any sum: the player types a sum, and the app finds the easiest way to do it in the head.
   It uses the tricks (tricks.js), the quick ways (faster.js) and the steps (explain.js), and has its own way for what they leave out.
   No screen code here (tests/ask_test.js runs it on its own). The screens are in newui.js. */

const ASK_EG = ['47×63', '15%240', '1000−387', '96÷4', '35²', '25×16', '298+457', '19×21', '18%50', '84÷6', '99×7', '6000−2750'];
const ASK_EG2 = ['240+15%', '80−25%', '48+27+52', '25×13×4', '100−37−13', '60+10%', '4×17×25', '36+58−36', '12+3×4', '50−36÷4', '6×7+8'];          // the kinds that came with version 2.9
const ASK_KEYS = { '+': '+', '-': '−', '−': '−', '*': '×', x: '×', X: '×', '×': '×', '/': '÷', ':': '÷', '÷': '÷', '%': '%', '^': '²', '²': '²' };
const Ask = {
  LEN: 14,
  /* the text after one more key. A key that does not fit changes nothing */
  /* was the key refused only because the sum is full? Then it would fit into a longer one */
  full(s, k) { const L = this.LEN; this.LEN = L + 3; try { return this.type(s, k) !== s; } catch (e) { return false; } finally { this.LEN = L; } },
  /* a word for a key that was not taken, when the reason is the length */
  refused(s, k) {
    if (k === 'back' || this.type(s, k) !== s) return undefined;
    if (this.full(s, k)) return 'The sum is full. Make a number shorter.';
    if ((k === '+' || k === '-' || k === '−') && /^\d+÷\d+$/.test(s) && +s.split('÷')[1] && +s.split('÷')[0] % +s.split('÷')[1]) return `${s.replace('÷', ' ÷ ')} does not come out even, so nothing can follow.`;
    const f = s.split(/[+−×÷%²]/).pop().split('.'); return /^\d$/.test(k) && !/[²]$/.test(s) && (f[1] === undefined ? f[0].length >= 6 : f[1].length >= 2) ? (f[1] === undefined ? 'A number has 6 digits at most.' : 'Two digits behind the point at most.') : undefined;
  },
  type(s, k) {
    if (k === 'back') return s.slice(0, -1);
    const signs = s.match(/[+−×÷%²]/g) || [], sign = signs.length > 0, last = s.slice(-1), num = s.split(/[+−×÷%²]/).pop(), full = s.length >= this.LEN;
    const off = /[+−].*%$/.test(s), fam = t => t === '×' ? 2 : t === '+' || t === '−' ? 1 : 0;      // 240+15% is finished
    const pair = (p, q) => '+−'.includes(p) ? '+−×÷'.includes(q) : p === '×' ? '+−×'.includes(q) : p === '÷' && '+−'.includes(q);      // the two signs of a sum with three numbers: 48+27+52, 25×13×4, 12+3×4, 36÷4−5
    if (/^\d$/.test(k)) {
      if (last === '²' || off) return s;
      if (num === '0') return s.slice(0, -1) + k;                                          // no number starts with 0
      const [i, f] = num.split('.'); return full || (f === undefined ? i.length >= 6 : f.length >= 2) ? s : s + k;
    }
    const room = n => s.length + n < this.LEN;                                              // a sign or a point needs room for a digit behind it
    if (k === '.') return last === '²' || off || signs.length > 1 || num.includes('.') || !room(num === '' ? 2 : 1) ? s : s + (num === '' ? '0.' : '.');
    const o = ASK_KEYS[k]; if (!o) return s;
    if (!sign) return num === '' || last === '.' || (o === '²' ? full || num.includes('.') : !room(1)) || (o === '%' && Steps.dp(+num) > 1) ? s : s + o;      // 9.18% is no percent to work with
    if (off || last === '²' || o === '²') return s;
    if (/[+−×÷%]$/.test(s)) return (signs.length === 1 || pair(signs[0], o)) && !(o === '%' && signs.length === 1 && Steps.dp(+s.slice(0, -1)) > 1) ? s.slice(0, -1) + o : s;      // another sign takes the place of the one at the end
    if (signs.length > 1 || last === '.' || full) return s;
    if (o === '%') return fam(signs[0]) === 1 && Steps.dp(+num) <= 1 ? s + o : s;           // 240+15%
    if (signs[0] === '÷' && /^\d+÷\d+$/.test(s) && (!+num || +s.split('÷')[0] % +num)) return s;      // 7 ÷ 2 + … can never come out
    return pair(signs[0], o) && /^\d+[+−×÷]\d+$/.test(s) && room(1) ? s + o : s;        // 48+27+52 or 12+3×4, whole numbers only
  },
  /* 47×63 -> 47 × 63, 15%240 -> 15% of 240, 240+15% -> 240 + 15% */
  show: s => (/[+−].*%$/.test(s) ? s.replace(/([+−])/, ' $1 ') : s.replace(/([+−×÷])/g, ' $1 ').replace('%', '% of ')).replace('²', '<sup>2</sup>').trim(),
  /* what was typed: { t, a, op, n: [the numbers], and neg / rem / dec for the sums that do not come out plain }, or { err } */
  read(s) {
    const sq = s.match(/^(\d+)²$/), m = s.match(/^(\d+(?:\.\d+)?)([+−×÷%])(\d+(?:\.\d+)?)$/);
    if (sq) { const n = +sq[1]; return n > 999 ? { err: 'Squares work up to 999.' } : { s, t: `${n}<sup>2</sup>`, a: n * n, op: '²', n: [n] }; }
    const up = s.match(/^(\d+(?:\.\d+)?)([+−])(\d+(?:\.\d+)?)%$/), c3 = s.match(/^(\d+)([+−×÷])(\d+)([+−×÷])(\d+)$/), hi = o => o === '×' || o === '÷';
    const ch = c3 && !(hi(c3[2]) !== hi(c3[4]) || c3[2] === '÷' || c3[4] === '÷') ? c3 : null;      // only + and −, or only ×
    if (up) {                                                                              // a number plus or minus a percent of itself
      const a = +up[1], p = +up[3], part = tidy(a * p / 100), v = tidy(up[2] === '+' ? a + part : a - part);
      if (Steps.dp(p) > 1) return { err: 'Use a simpler percent, like 12.5%.' }; if (up[2] === '−' && p > 100) return { err: 'You cannot take off more than 100%.' };
      if (Steps.dp(part) > 2 || Steps.dp(v) > 2) return { err: 'Too many digits behind the point.' };
      return { s, op: up[2] + '%', n: [a, p], t: `${a} ${up[2]} ${p}%`, a: v, part };
    }
    if (c3 && hi(c3[2]) !== hi(c3[4])) {                                                   // 12 + 3 × 4: times and divided come first
      const n = [+c3[1], +c3[3], +c3[5]], ops = [c3[2], c3[4]], k = hi(ops[0]) ? 0 : 1, o = ops[k], lo = ops[1 - k], p0 = n[k], p1 = n[k + 1], rest = n[k ? 0 : 2];
      if (o === '÷' && !p1) return { err: 'Nothing can be divided by 0.' }; if (o === '÷' && p0 % p1) return { err: `${p0} ÷ ${p1} does not come out even. Try other numbers.` };
      const p = o === '×' ? p0 * p1 : p0 / p1, v = k ? (lo === '+' ? rest + p : rest - p) : (lo === '+' ? p + rest : p - rest);
      const alone = this.read(`${p0}${o}${p1}`); if (alone.err) return { err: alone.err };      // 1234 × 5678 + 1: the times part alone is already too much
      if (v >= 1e8) return { err: 'Too big for the head. Make one number smaller.' }; if (v < 0) return { err: 'It goes below zero. Make the first number bigger.' };
      return { s, op: ops.join(''), ops, n, t: `${n[0]} ${ops[0]} ${n[1]} ${ops[1]} ${n[2]}`, a: v, mix: k, p };
    }
    if (c3 && !ch) return { err: 'Use + or − together with × or ÷, or only ×.' };
    if (ch) {                                                                              // three numbers
      const n = [+ch[1], +ch[3], +ch[5]], ops = [ch[2], ch[4]], sg = o => o === '+' ? 1 : -1;
      if ((ops[0] === '×') !== (ops[1] === '×')) return { err: 'Use only + and −, or only ×.' };
      const v = ops[0] === '×' ? n[0] * n[1] * n[2] : n[0] + sg(ops[0]) * n[1] + sg(ops[1]) * n[2];
      if (v >= 1e8) return { err: 'Too big for the head. Make one number smaller.' }; if (v < 0) return { err: 'It goes below zero. Make the first number bigger.' };
      return { s, op: ops.join(''), ops, n, t: `${n[0]} ${ops[0]} ${n[1]} ${ops[1]} ${n[2]}`, a: v, chain: true };
    }
    if (!m) return { err: !s ? 'Type a sum first.' : /^\d+[+−×÷]\d+[+−×÷]$/.test(s) ? 'Now the third number.' : /[+−×÷%]$/.test(s) ? 'Now the second number.' : /[+−×÷%]/.test(s) || /\.$/.test(s) ? 'Finish the number.' : /\./.test(s) ? 'Now a sign: + − × ÷ or %' : 'Now a sign: + − × ÷ % or ²' };
    const a = +m[1], op = m[2], b = +m[3], whole = Number.isInteger(a) && Number.isInteger(b), x = { s, op, n: [a, b], t: op === '%' ? `${a}% of ${b}` : `${a} ${op} ${b}` };
    const fine = v => Steps.dp(v) > 2 ? { err: 'Too many digits behind the point.' } : { ...x, a: v };
    if (op === '%') { if (Steps.dp(a) > 1) return { err: 'Use a simpler percent, like 12.5%.' }; return fine(tidy(a * b / 100)); }
    if (op === '÷') {
      if (!b) return { err: 'Nothing can be divided by 0.' };
      if (!whole) {                                                                        // 4.5 ÷ 1.5 is 45 ÷ 15: the point moves in both numbers
        const k = 10 ** Math.max(Steps.dp(a), Steps.dp(b)), A = Math.round(a * k), B = Math.round(b * k), v = A / B;
        return isDec(v, 3) ? { ...x, a: tidy(v), scaled: [A, B, Math.round(Math.log10(k))], ...(Number.isInteger(v) ? {} : { dec: Steps.dp(tidy(v)) }) } : { err: 'It does not come out even. Try other numbers.' };
      }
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
  /* 240 + 15%: first the part, then on or off */
  pctWay(x) {
    const [a, p] = x.n, up = x.op === '+%', one = note => ({ id: null, steps: [[x.t, x.a]], plain: true, note });
    if (!p) return one('0% of a number is nothing. So it stays as it is.'); if (!a) return one('A part of nothing is nothing.');
    if (p === 100) return one(up ? 'Plus 100% is the same as double.' : '100% off leaves nothing.');
    const px = this.read(`${p}%${a}`), pw = px.err ? null : this.way(px), use = !!pw && !pw.plain && pw.steps.length <= 4;
    return { id: use ? pw.id : null, steps: [...(use ? pw.steps : [[`${p}% of ${a}`, x.part]]), [`${a} ${up ? '+' : '−'} ${x.part}`, x.a, up ? 'add it on' : 'take it off']], note: `First find ${p}% of ${a}. Then ${up ? 'add it on' : 'take it off'}.` };
  },
  /* three numbers: look for the two that make a round number, and start with them */
  chainWay(x) {
    const n = x.n, [a, b, c] = n, round = v => !v ? 5 : v % 100 === 0 ? 4 : v % 10 === 0 ? 3 : 0, PAIRS = [[0, 1, 2], [0, 2, 1], [1, 2, 0]];
    if (x.ops[0] === '×') {
      if (!x.a) return { id: null, steps: [[x.t, 0]], plain: true, note: 'Anything times 0 is 0.' };
      const best = PAIRS.map(([i, j, k]) => ({ i, j, k, v: n[i] * n[j], sc: /^10+$/.test(String(n[i] * n[j])) ? 5 : round(n[i] * n[j]) })).sort((p, q) => q.sc - p.sc || p.v - q.v)[0], { i, j, k, v, sc } = best;
      const lastOne = [[`${v} × ${n[k]}`, x.a]], apart = this.hard(lastOne) ? this.parts(v, n[k]) : null, rest = apart && apart.length <= 4 && this.good(apart, x.a) ? apart : lastOne;
      return { id: null, pair: [i, j], tag: `x${sc}:${i}${j}`, steps: [[`${n[i]} × ${n[j]}`, v, sc >= 3 ? 'a round number' : 'the two small ones'], ...rest],
        note: sc === 5 ? `${n[i]} × ${n[j]} is ${v}. Start there, and the rest is easy.` : sc >= 3 ? `${n[i]} × ${n[j]} makes a round number. Start there.` : 'No round pair here. Take the two smallest numbers first.' };
    }
    if (n.filter(v => !v).length > 1) return { id: null, steps: [[x.t, x.a]], plain: true, note: 'Zero changes nothing.' };
    const sg = [1, x.ops[0] === '+' ? 1 : -1, x.ops[1] === '+' ? 1 : -1], sign = v => v > 0 ? '+' : '−';
    if (n.some(v => !v)) { const t = n.map((v, i) => [sg[i], v]).filter(p => p[1]).sort((p, q) => q[0] - p[0]); return { id: null, steps: [[x.t, x.a]], plain: true, note: `Zero changes nothing. Leave it out: ${t[0][1]} ${sign(t[1][0])} ${t[1][1]}.` }; }
    const tries = PAIRS.map(([i, j, k]) => {
      const v = sg[i] * n[i] + sg[j] * n[j], same = sg[i] === sg[j], P = sg[i] > 0 ? n[i] : n[j], Q = sg[i] > 0 ? n[j] : n[i];
      if (i === 0 && v < 0) return null;                                                   // it would dip below zero on the way
      const first = same ? [`${n[i]} + ${n[j]}`, Math.abs(v)] : v >= 0 ? [`${P} − ${Q}`, v] : [`${Q} − ${P}`, -v];
      const last = i === 0 ? `${v} ${sign(sg[k])} ${n[k]}` : `${a} ${sign(v || 1)} ${Math.abs(v)}`;
      return { i, j, k, v, sc: round(Math.abs(v)), same, first, last };
    }).filter(Boolean), best = tries.slice().sort((p, q) => q.sc - p.sc)[0], { i, j, k, v, sc, same } = best, away = i === 1 && same && sg[1] < 0;
    const note = sc === 5 ? `${best.first[0]} is 0. These two cancel, so only the ${n[k]} is left.` : sc >= 3 && away ? `${b} and ${c} both go away. Together they are a round ${Math.abs(v)}.` : sc >= 3 ? `${n[i]} and ${n[j]} make a round number. Start with them.`
      : i === 0 && j === 1 ? 'No round pair here. Go from left to right.' : 'From left to right it would dip below zero. So start with another pair.';
    return { id: null, pair: [i, j], tag: `+${sc}:${i}${j}${away ? 'n' : ''}`, steps: [[...best.first, sc === 5 ? 'these two cancel' : away ? 'what goes away in all' : sc >= 3 ? 'a round number' : undefined].filter(e => e !== undefined), [best.last, x.a]], note };
  },
  /* a number of the same size and shape */
  like(v) {
    const s = String(v), [i, f = ''] = s.split('.'), d = i.length, lead = /^[1-9]0*$/.test(i) && !f;
    if (i === '0' && f) return +('0.' + (f.length === 1 ? R(1, 9) : R(1, 9) + '' + R(1, 9)));      // 0.4 stays under 1
    if (lead) return d === 1 ? R(2, 9) : +(R(1, 9) + '0'.repeat(d - 1));                 // 6000 stays a round number
    const end = +i % 10 === 0 ? 0 : +i % 10 === 5 ? 5 : -1;
    let n = d === 1 ? R(2, 9) : R(10 ** (d - 1), 10 ** d - 1); if (end >= 0 && d > 1) n = n - n % 10 + end; else if (d > 1 && n % 10 === 0) n += R(1, 9);
    return f ? +(n + '.' + (f.length === 1 ? R(1, 9) : R(1, 9) + '' + R(1, 9))) : n;
  },
  /* three new numbers with the same kind of pair in them */
  /* 12 + 3 × 4: first the times or the divided, wherever it stands, then the plus or minus */
  /* the part of a mixed sum that needs no steps: 3 × 4, 36 ÷ 4, 2 × 25, 17 × 1 */
  byHeart: (o, p0, p1, p) => o === '×' ? Math.max(p0, p1) <= 12 || Math.min(p0, p1) <= 2 : (p1 <= 12 && p <= 12) || p1 === 1,
  mixWay(x) {
    const k = x.mix, o = x.ops[k], lo = x.ops[1 - k], p0 = x.n[k], p1 = x.n[k + 1], rest = x.n[k ? 0 : 2], p = x.p, W = o === '×' ? 'Times' : 'Dividing', L = lo === '+' ? 'plus' : 'minus';
    const plain = note => ({ id: null, steps: [[asText(x.t), x.a]], plain: true, note });
    if (!p) return plain(o === '×' ? `Anything times 0 is 0. So only the ${rest} is left.` : `0 divided by anything is 0. So only the ${rest} is left.`);
    const small = this.byHeart(o, p0, p1, p); let sub = small ? null : this.way(this.read(`${p0}${o}${p1}`));      // 3 × 4 is known by heart: one step
    if (sub && sub.id && o === '×') { const s = this.parts(p0, p1); sub = this.good(s, p) ? { steps: s } : null; }      // a trick has its own page: here the part is taken apart the plain way
    const part = sub && !sub.plain && sub.steps.length <= 4 ? sub.steps.map(r => r.slice()) : [[`${p0} ${o} ${p1}`, p]];
    if (!rest) return part.length > 1 ? { id: null, mixed: true, steps: part, note: `Zero changes nothing. Only ${p0} ${o} ${p1} is left.` } : plain(`Zero changes nothing. Only ${p0} ${o} ${p1} is left.`);
    if (part.length === 1) part[0][2] = k ? `${W.toLowerCase()} comes first` : 'this part first'; else if (!part[part.length - 1][2]) part[part.length - 1][2] = `that is ${p0} ${o} ${p1}`;
    const end = k ? `${rest} ${lo} ${p}` : `${p} ${lo} ${rest}`;
    return { id: null, mixed: true, steps: [...part, [end, x.a, `then the ${L}`]],
      note: k ? `${W} comes before ${L}, also when it stands behind. So first ${p0} ${o} ${p1}.` : `${W} comes before ${L}. Here it already stands in front, so go left to right.` };
  },
  mixTwin(x, w) {
    const k = x.mix, o = x.ops[k], lo = x.ops[1 - k]; let spare = null;
    for (let t = 0; t < 400; t++) {
      const one = v => v === 1 && t < 200, n = x.n.map(v => !v || one(v) ? v : this.like(v)), easy = this.byHeart(o, x.n[k], x.n[k + 1], x.p), tab = v => !v || one(v) ? v : v <= 12 ? R(2, 12) : this.like(v);      // a 1 stays a 1, unless nothing new comes of it: 1 ÷ 1 − 1
      if (easy) { n[k] = tab(x.n[k]); n[k + 1] = tab(x.n[k + 1]); }                         // 12 × 12 + 5 stays in the times table
      if (o === '÷' && n[k + 1]) n[k] = n[k + 1] * (!x.p ? 0 : easy ? tab(x.p) : this.like(x.p));      // the division comes out even
      const p = o === '×' ? n[k] * n[k + 1] : n[k + 1] ? n[k] / n[k + 1] : 0, r = k ? 0 : 2;
      if (lo === '−' && x.n[r] && (k ? n[0] < p : p < n[2])) n[r] = k ? p + R(x.a ? 1 : 0, Math.max(1, Math.min(99, x.a || 1))) : Math.max(p ? 1 : 0, p - R(x.a ? 1 : 0, Math.max(1, Math.min(p, 99))));      // not below zero
      if (!x.a && lo === '−') n[r] = p;                                                     // 3 × 12 − 36 ends at zero: the new one too
      if (n.some(v => String(v).length > 6)) continue;
      const y = this.read(`${n[0]}${x.ops[0]}${n[1]}${x.ops[1]}${n[2]}`); if (y.err || y.s === x.s || !!y.a !== !!x.a || this.byHeart(o, n[k], n[k + 1], y.p) !== easy) continue;
      const v = this.way(y); if (!!v.plain !== !!w.plain) continue; if (v.steps.length === w.steps.length) return y; if (!spare) spare = y;
    }
    return spare;
  },
  chainTwin(x, w) {
    const mul = x.ops[0] === '×', POOL = [2, 4, 5, 6, 8, 12, 14, 15, 16, 18, 20, 25, 35, 45, 50, 75, 125], sg = [1, x.ops[0] === '+' ? 1 : -1, x.ops[1] === '+' ? 1 : -1], sc = w.tag ? +w.tag[1] : 0, [i, j] = w.pair || [0, 1], mod = (v, m) => ((v % m) + m) % m;
    let spare = null;
    for (let t = 0; t < 700; t++) {
      const n = x.n.map(v => !v ? 0 : this.like(v));
      if (sc >= 3 && mul) { n[i] = pick(POOL); n[j] = pick(POOL); }
      else if (sc === 5) n[j] = n[i];
      else if (sc >= 3) { const M = sc === 4 ? 100 : 10; n[j] = sg[i] === sg[j] ? n[j] - mod(n[i] + n[j], M) + M : n[j] - mod(n[j] - n[i], M) + (n[j] - mod(n[j] - n[i], M) <= 0 ? M : 0); }
      if (!mul) {                                                                          // 96 + 8 − 104: not below zero, and at zero again when the first sum ended there
        const tot = n.reduce((u, v, k) => u + sg[k] * v, 0), free = k => sc < 3 || (k !== i && k !== j), extra = () => x.a ? R(1, 9) : 0;
        if (tot < 0 || (!x.a && tot > 0)) {
          const m = [1, 2].filter(k => sg[k] < 0 && free(k)).sort((p, q) => n[q] - n[p])[0];
          if (m !== undefined && n[m] + tot > 0) n[m] += tot - (tot < 0 ? extra() : 0) > 0 - n[m] ? tot - (tot < 0 && n[m] + tot > 9 ? extra() : 0) : 0;
          else if (tot < 0 && free(0)) n[0] += -tot + extra();                                // 999 + 14 − 1004: only the first number is free
        }
      }
      const y = this.read(`${n[0]}${x.ops[0]}${n[1]}${x.ops[1]}${n[2]}`); if (y.err || y.s === x.s || y.s.length > this.LEN || n.some((v, q) => String(v).length > Math.min(6, String(x.n[q]).length + 1))) continue;
      if (!!y.a !== !!x.a || (!mul && x.n[0] + sg[1] * x.n[1] >= 0 && n[0] + sg[1] * n[1] < 0)) continue;                  // 56 − 54 + 4 does not become 13 − 19 + 7
      const v = this.way(y); if (!!v.plain !== !!w.plain) continue; if (v.tag === w.tag) return y; if (!spare) spare = y;
    }
    if (!spare && !mul && !x.a && sg[2] < 0) for (let t = 0; t < 80; t++) {                // 94327 − 50 − 94277: the last number is what the first two leave
      const n = x.n.map(v => v <= 1 ? v : this.like(v)); n[2] = n[0] + sg[1] * n[1];
      const y = n[2] > 0 && String(n[2]).length <= 6 ? this.read(`${n[0]}${x.ops[0]}${n[1]}${x.ops[1]}${n[2]}`) : { err: 'no' }; if (y.err || y.s === x.s || y.s.length > this.LEN || y.a) continue;
      if (!!this.way(y).plain === !!w.plain) return y;
    }
    return spare;
  },
  /* the easiest way: { id: the trick or null, steps, note: one line before the steps, plain: nothing to work out, small: best known by heart } */
  /* what to say about a sum that has no steps */
  plain(x) {
    const [a, b = a] = x.n, lo = Math.min(a, b), hi = Math.max(a, b), round = v => v >= 10 && v % 10 === 0;
    if (x.op === '−' && lo >= 10 && a > b && a - b <= 10 && Number.isInteger(a) && Number.isInteger(b)) return `The two lie close together. Count up from ${b} to ${a}.`;
    if (x.op === '+' || x.op === '−') return lo < 10 ? `Nothing to take apart here. Just count ${x.op === '+' ? 'on' : 'back'}.` : round(a) || round(b) ? `One number is round. ${x.op === '+' ? 'Add it' : 'Take it away'} in one go.` : 'Go place by place: first the big part, then the small one.';
    if (x.op === '%') return a % 100 === 0 ? `${a}% is ${a / 100} times as much.` : `Find 1% first: move the point 2 places to the left. Then times ${a}.`;
    if (x.op === '÷') return hi <= 144 ? 'Small enough to know from the times table.' : `Think the other way round: what times ${b} gives ${a}?`;
    return hi <= 12 ? 'Small enough to know by heart.' : 'No shortcut for this one. Work it out part by part.';
  },
  /* 7 × 198: 198 is nearly 200, so times 200 and take the little extra away */
  near(a, b) {
    if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
    const is = v => v > 100 && v < 1000 && v % 100 >= 97, i = is(a) ? 0 : is(b) ? 1 : -1; if (i < 0) return null;
    const n = [a, b][i], m = [a, b][1 - i], H = n - n % 100 + 100, d = H - n;
    if (m < 2 || m > 999) return null;
    return { i, steps: d === 1 ? [[`${m} × ${H}`, m * H, `${H} is easier than ${n}`], [`${m * H} − ${m}`, m * n, `once ${m} too much`]] : [[`${m} × ${H}`, m * H, `${H} is easier than ${n}`], [`${m} × ${d}`, m * d, 'that was too much'], [`${m * H} − ${m * d}`, m * n]], note: `${n} is nearly ${H}. Work with ${H}, then take the extra ${d === 1 ? 'one' : d} away.` };
  },
  /* a second way to the same answer, or null. People do not all think alike, and a second way is also a check */
  other(x, w) {
    if (w.plain || x.chain || x.mix !== undefined || x.part !== undefined || x.scaled || x.neg || x.rem !== undefined || x.dec || x.err) return null;
    const [a, b] = x.n; if (!Number.isInteger(a) || (x.op !== '²' && !Number.isInteger(b))) return null;
    const sig = s => s.map(r => r[1]).join(), was = sig(w.steps), names = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'], name = p => names[String(p).length - 1];
    const fit = (s, min = 2) => this.good(s, x.a) && s.length >= min && sig(s) !== was && !this.hard(s) && s.every(r => r[0].length <= 34 && (r[2] || '').length <= 40);
    const out = (steps, note, min) => fit(steps, min) ? { id: null, steps, note, second: true } : null;
    if (x.op === '+') {
      const [n, k] = a >= b ? [a, b] : [b, a], ps = Steps.parts(k); if (ps.length < 2 || ps.length > 4) return null;
      let t = n; return out(ps.map(p => [`${t} + ${p}`, t += p, `the ${name(p)}`]), `Or add ${k} piece by piece, the big end first.`);
    }
    if (x.op === '−') {
      const hops = [], round = v => v % 100000 === 0 ? 'hundred thousand' : v % 10000 === 0 ? 'ten thousand' : v % 1000 === 0 ? 'thousand' : v % 100 === 0 ? 'hundred' : 'ten'; let c = b;
      for (const m of [10, 100, 1000, 10000]) { const up = c % m ? c - c % m + m : c; if (up !== c && up <= a) { hops.push([c, up - c, m]); c = up; } }
      if (c < a) hops.push([c, a - c, 0]);
      const up = hops.length < 2 || hops.length > 4 || /^From /.test(w.steps[0][0]) ? null : out([...hops.map(([from, d, m]) => [`${from} + ${d}`, from + d, m ? `up to the next ${round(from + d)}` : `and on to ${a}`]), [hops.map(h => h[1]).join(' + '), x.a, 'all the hops together']],
        `Or count up from ${b} to ${a}, like giving change. Then add the hops.`);
      if (up) return up;
      const ps = Steps.parts(b); if (ps.length < 2 || ps.length > 4) return null;
      let t = a; return out(ps.map(p => [`${t} − ${p}`, t -= p, `the ${name(p)}`]), `Or take ${b} away piece by piece, the big end first.`);
    }
    if (x.op === '×') {
      const tries = [];
      for (const [n, m] of [[a, b], [b, a]]) {                                               // one number is just under a round one
        const e = n % 10, H = n - e + 10, d = H - n;
        if (n > 16 && n < 100 && e >= 7 && m > 1 && m < 100) tries.push([d === 1 ? [[`${m} × ${H}`, m * H, `${H} is easier than ${n}`], [`${m * H} − ${m}`, x.a, `once ${m} too much`]] : [[`${m} × ${H}`, m * H, `${H} is easier than ${n}`], [`${m} × ${d}`, m * d, 'that was too much'], [`${m * H} − ${m * d}`, x.a]], `Or make ${n} round: ${H}. Then take the extra ${d === 1 ? 'one' : d} away.`]);
      }
      for (const [n, k] of [[a, b], [b, a]]) {                                               // take the other number apart
        const ps = Steps.parts(k); if (ps.length >= 2 && ps.length <= 4 && n > 1 && String(n).replace(/0/g, '').length <= 2) tries.push([[...ps.map(p => [`${n} × ${p}`, n * p]), [ps.map(p => n * p).join(' + '), x.a]], `Or take ${k} apart: ${ps.join(' and ')}.`]);
      }
      if (a % 2 === 0 && b % 2 && a > 2 && b > 2) tries.push([[[`Half of ${a}`, a / 2], [`Double ${b}`, b * 2], [`${a / 2} × ${b * 2}`, x.a]], 'Or halve one and double the other. The answer stays the same.']);
      for (const [s, note] of tries) { const o = out(s, note); if (o && o.steps.every(r => r[1] < 1e7)) return o; }
      return null;
    }
    if (x.op === '÷') {
      if (a % 2 === 0 && b % 2 === 0 && b > 4 && b / 2 <= 12 && a / b > 1) { const o = out([[`Half of ${a}`, a / 2], [`Half of ${b}`, b / 2], [`${a / 2} ÷ ${b / 2}`, x.a]], 'Or halve both numbers first. The answer stays the same.'); if (o) return o; }
      let s = null; try { s = explain({ t: x.t, a: x.a }); } catch (e) { s = null; }
      return s && !(s.length === 1) ? out(s, 'Or take the big number apart into easy pieces.') : null;
    }
    if (x.op === '%') {
      const nice = [1, 5, 10, 20, 25, 50, 75];
      if (nice.includes(b) && !nice.includes(a) && a !== 100) { const y = this.read(`${b}%${a}`), v = y.err ? null : this.way(y); if (v && !/^swap/.test(w.steps[0][2] || '')) { const o = out(v.plain ? [[`${b}% of ${a}`, x.a]] : v.steps, `Or swap them: ${a}% of ${b} is the same as ${b}% of ${a}.`, 1); if (o) return o; } }
      const one = tidy(b / 100);
      if (a >= 2 && a <= 12 && Number.isInteger(a) && Steps.dp(one) <= 2) return out([[`1% of ${b}`, one, 'move the point 2 places'], [`${one} × ${a}`, x.a]], `Or find 1% first. Then take it ${a} times.`);
      return null;
    }
    if (x.op === '²') {
      const u = a % 10, t = a - u; if (a < 11 || a > 99 || !u) return null;
      return out([[`${t} × ${t}`, t * t], [`2 × ${t} × ${u}`, 2 * t * u, 'both parts, twice'], [`${u} × ${u}`, u * u], [`${t * t} + ${2 * t * u} + ${u * u}`, x.a]], `Or take it apart: ${t} and ${u}. Square both, and add twice ${t} × ${u}.`);
    }
    return null;
  },
  way(x) {
    const [a, b] = x.n;
    if (x.chain) return this.chainWay(x); if (x.mix !== undefined) return this.mixWay(x); if (x.part !== undefined) return this.pctWay(x);
    if (x.scaled) {
      const say = this.easy(x); if (say) return { id: null, steps: [[asText(x.t), x.a]], plain: true, note: say };
      if (b === 0.1 || b === 0.01) { const p = b === 0.1 ? 1 : 2; return { id: null, steps: [[asText(x.t), x.a]], plain: true, note: `Dividing by ${b} is the same as times ${p === 1 ? 10 : 100}. Move the point ${p} place${p > 1 ? 's' : ''} to the right.` }; }
      if (b === 0.5) return { id: null, steps: [[`${a} × 2`, x.a, 'double it']], note: 'Dividing by a half is the same as doubling. Two halves fit into every one.' };
      if (b === 0.25) return { id: null, steps: [[`${a} × 2`, tidy(a * 2), 'double it'], [`${tidy(a * 2)} × 2`, x.a, 'and once more']], note: 'Dividing by a quarter is the same as times 4. Four quarters fit into every one.' };
      const [A, B, k] = x.scaled, w = this.way(this.read(`${A}÷${B}`));
      return { id: w.id, steps: w.plain ? [[`${A} ÷ ${B}`, x.a]] : w.steps, note: `Move the point ${k} place${k > 1 ? 's' : ''} to the right in both numbers: ${A} ÷ ${B}. The answer stays the same.` };
    }
    if (x.neg) { const w = this.way(this.read(`${b}−${a}`)); return { ...w, note: `${b} is bigger than ${a}. So work out ${b} − ${a} and put a minus in front.` }; }
    if (x.rem !== undefined && !x.a) return { id: null, steps: [[asText(x.t), 0]], plain: true, note: `${b} is bigger than ${a}. It fits 0 times, and all of the ${a} is left over.` };
    if (x.rem !== undefined) {
      const q = x.a, big = q > 12 && q % 10 ? q - q % 10 : 0, out = [];
      if (big) out.push([`${b} × ${big}`, b * big, 'a big easy part'], [`${a} − ${b * big}`, a - b * big, 'what is still there']);
      const left = a - b * big, k = q - big;
      out.push([`${b} × ${k}`, b * k, `the most that fits into ${left}`]); if (big) out.push([`${big} + ${k}`, q, `so ${b} fits ${q} times`]);
      out.push([`${left} − ${b * k}`, x.rem, 'what is left over']);
      return { id: null, steps: out, note: `${b} does not go into ${a} without something left over.` };
    }
    const say = this.easy(x); if (say) return { id: null, steps: [[asText(x.t), x.a]], plain: true, note: say };
    if (x.dec) {
      const q0 = Math.floor(x.a), left = a - b * q0, k = 10 ** x.dec, part = tidy(left / b);
      if (!q0) return { id: null, steps: [[`${a * k} ÷ ${b}`, tidy(x.a * k), `${k === 10 ? 'ten' : k === 100 ? 'a hundred' : 'a thousand'} times as much`], [`${tidy(x.a * k)} ÷ ${k}`, x.a, 'put the point back']], note: `${b} is bigger than ${a}, so the answer is smaller than 1. As a percent: ${tidy(x.a * 100)}%.` };
      return { id: null, steps: [[`${b} × ${q0}`, b * q0, `the most that fits into ${a}`], [`${a} − ${b * q0}`, left, 'what is left over'],
        [`${left} ÷ ${b}`, part, left * 2 === b ? 'that is a half' : left * 4 === b ? 'that is a quarter' : (t => t.length > 40 ? 'then the point goes back in' : t)(`${left * k} ÷ ${b} = ${tidy(part * k)}, then the point`)], [`${q0} + ${part}`, x.a]], note: 'It does not come out whole. Share out what is left over too.' };
    }
    if (x.op === '−' && Number.isInteger(a) && Number.isInteger(b) && b > 0 && b < 10 && a >= 10 && a % 10 === 0) return { id: null, steps: [[asText(x.t), x.a]], plain: true, note: `Just count back ${b} from ${a}.` };      // 100 − 1 needs no trick
    const q = { t: x.t, a: x.a }; let w = null;
    try { w = Faster.way(q); } catch (e) { w = null; }
    const empty = s => !!x.a && Array.isArray(s) && s.some(r => r[1] === 0);              // 20 − 19 as 20 − 20 = 0, 0 + 1 = 1
    if (w && (!this.good(w.steps, x.a) || empty(w.steps))) w = null;
    if (!w) { let s = null; try { s = explain(q); } catch (e) { s = null; } if (this.good(s, x.a) && !empty(s) && !(s.length === 1 && s[0][0] === asText(x.t))) w = { id: null, steps: s }; }
    if (x.op === '×' && (!w || (!w.id && this.hard(w.steps)))) { const s = this.parts(a, b); if (this.good(s, x.a) && (!w || !this.hard(s))) w = { id: null, steps: s }; }
    if (x.op === '×' && (!w || !w.id)) { const s = this.halves(a, b); if (this.good(s, x.a)) w = { id: null, steps: s }; }
    if (x.op === '²' && (!w || !w.id)) { const s = this.sq3(a); if (this.good(s, x.a)) w = { id: null, steps: s }; }
    if (x.op === '×' && (!w || !w.id || this.hard(w.steps))) { const s = this.near(a, b); if (s && this.good(s.steps, x.a)) w = { id: null, steps: s.steps, note: s.note, near: s.i }; }
    if (!w && x.op === '%') { const s = [[`1% of ${b}`, tidy(b / 100), 'move the point 2 places'], [`${tidy(b / 100)} × ${a}`, x.a]]; if (a > 1 && this.good(s, x.a)) w = { id: null, steps: s }; }
    if (!w) return { id: null, steps: [[asText(x.t), x.a]], plain: true, note: this.plain(x) };
    return { ...w, small: Faster.small(asText(x.t), x.a) };
  },
  /* another sum of the same kind: the same sign, numbers of the same size, and if possible the same way through it */
  twin(x, w) {
    const keep = [0.25, 0.5, 0.75, 1, 1.5, 2.5, 5, 9, 10, 11, 12.5, 15, 20, 25, 50, 75, 99, 100, 101, 125, 1000];
    if (x.chain) return this.chainTwin(x, w); if (x.mix !== undefined) return this.mixTwin(x, w);
    const like = v => this.like(v), table = z => z.n.every(Number.isInteger) && (z.op === '×' ? Math.max(...z.n) <= 12 : z.op === '÷' && z.rem === undefined && Number.isInteger(z.a) && z.n[1] <= 12 && z.a <= 12);      // a sum from the times table gets one from the times table
    const make = (loose, close) => {
      if (close) { const m = x.n.map(v => keep.includes(v) || !Number.isInteger(v) ? v : Math.max(2, v + R(-8, 8))); return this.read(x.op === '²' ? `${m[0]}²` : x.part !== undefined ? `${m[0]}${x.op[0]}${m[1]}%` : `${m[0]}${x.op}${m[1]}`); }
      const n = x.n.map(v => (w.plain && [0, 1, 10, 100, 1000].includes(v)) || (keep.includes(v) && (!loose || Math.random() < 0.5)) || (loose && Math.random() < 0.3) ? v : like(v));      // late tries also keep a number as it is: 75 × 12 needs its 12
      if (w.id === 'twin' && x.op === '×' && !loose) { const mid = (x.n[0] + x.n[1]) / 2, M = like(mid), d = R(1, Math.min(4, M - 1)), up = x.n[0] > x.n[1]; n[0] = up ? M + d : M - d; n[1] = up ? M - d : M + d; }      // two numbers the same distance from a round one
      else if (w.id === 'gap' && x.op === '−' && !loose && Number.isInteger(x.n[0]) && Number.isInteger(x.n[1]) && Math.max(...x.n) % 10 === 0 && Math.abs(x.n[0] - x.n[1]) < 20) { const hi = like(Math.max(...x.n)), G = R(1, Math.min(9, hi - 1)), up = x.n[0] < x.n[1]; n[0] = up ? hi - G : hi; n[1] = up ? hi : hi - G; }      // 60 − 55: a short hop up to a round number
      else if (table(x) && x.op === '×' && !w.id) { n[0] = x.n[0] <= 1 ? x.n[0] : R(2, 12); n[1] = x.n[1] <= 1 ? x.n[1] : R(2, 12); }      // 12 × 12, and 0 × 11 keeps its 0
      else if (w.id === 'pal' && !loose) { const t = R(1, 9), o = x.n[0] === x.n[1] ? 5 : R(1, 9); n[0] = t * 10 + o; n[1] = t * 10 + 10 - o; }      // 75 × 75, 34 × 36: the same tens, and the ones make 10
      else if (w.plain && x.op === '−' && Number.isInteger(x.n[0]) && x.n[0] >= 10 && x.n[0] % 10 === 0 && x.n[1] > 0 && x.n[1] < 10) { n[0] = like(x.n[0]); n[1] = R(1, 9); }      // 100 − 1
      else if (w.near !== undefined) { n[w.near] = R(1, 9) * 100 + R(97, 99); const o = x.n[1 - w.near]; n[1 - w.near] = o <= 12 ? R(2, 12) : like(o); }      // 7 × 198 stays near a hundred
      else if (w.plain && x.n[0] === x.n[1] && '÷−'.includes(x.op)) { if (x.op === '÷' && table(x) && x.n[0] > 1) n[0] = R(2, 12); n[1] = n[0]; }                                    // 7 ÷ 7 stays a number and itself
      else if (x.scaled) { if (Math.random() < 0.7) n[1] = x.n[1]; n[0] = tidy(n[1] * like(x.a)); if (Steps.dp(n[0]) > 2 || n[0] >= 1e6 || !n[1]) return { err: 'no' }; }      // built from its answer too
      else if (x.op === '÷' && !x.dec && !(w.plain && [10, 100, 1000].includes(n[1]))) { if (table(x)) n[1] = (w.id && x.a > 1) || x.n[1] === 1 ? x.n[1] : R(2, 12); const q = table(x) ? (x.a <= 1 ? x.a : R(2, 12)) : x.a ? like(x.a) : 0, r = x.rem === undefined ? 0 : R(1, Math.max(1, n[1] - 1)); n[0] = n[1] * q + r; if (n[0] > 999999) return { err: 'no' }; }      // a division is built from its answer
      return this.read(x.op === '²' ? `${n[0]}²` : x.part !== undefined ? `${n[0]}${x.op[0]}${n[1]}%` : `${n[0]}${x.op}${n[1]}`);
    };
    const small = table(x), kind = Faster.kind(w.steps), same = y => !y.err && y.s !== x.s && !!y.neg === !!x.neg && (y.rem === undefined) === (x.rem === undefined) && !!y.dec === !!x.dec && (!!y.scaled === !!x.scaled || (!!x.scaled && x.a < 1 && y.a > 0 && y.a < 1)) && (y.a !== x.a || !x.a || !!w.plain) && (!!y.a === !!x.a || !w.plain) && (!small || table(y));
    let spare = null;
    for (let i = 0; i < 900; i++) {
      const y = make(i > 500, !!w.id && !x.scaled && i % 3 === 2); if (!same(y)) continue;
      const v = this.way(y); if (v.plain !== w.plain || (v.near === undefined) !== (w.near === undefined)) continue;
      if (v.id === w.id && (i > 450 || Faster.kind(v.steps) === kind)) return y;
      if (!spare && !w.id) spare = y;
    }
    return spare;
  },
  count: () => Store.markOf('ask:n'),
  /* the last sums, newest first: the ones that were hard are worth asking again */
  last: () => (Store.data.asked || []).filter(s => !Ask.read(s).err),
  asked(s) { if (s) Store.data.asked = [s, ...(Store.data.asked || []).filter(v => v !== s)].slice(0, 8); Store.mark('ask:n', this.count() + 1); Store.save(); },
};
