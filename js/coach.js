'use strict';
/* The coach: looks at the wrong answers and says what they have in common, how it is done, and what to train next.
   No screen code here (tests/coach_test.js runs it on its own). The screens are in coachui.js. */

/* the question maker of a math level, by its name */
const levelGen = name => LADDER.find(x => x.l.t === name).l.g;
const twoNums = (t, op) => { const m = t.match(new RegExp('^(\\d+) \\' + op + ' (\\d+)$')); return m ? [+m[1], +m[2]] : null; };
const NUMS = t => (t.match(/\d+(\.\d+)?/g) || []).map(Number);
const mostly = l => { const n = {}; l.forEach(x => { n[x] = (n[x] || 0) + 1; }); return +Object.keys(n).sort((a, b) => n[b] - n[a] || b - a)[0]; };
/* a × b where one number is n and the other one is too big for the tables */
const timesN = (...ns) => t => { const m = twoNums(t, '×'); return !!m && Math.max(...m) > 12 && m.some((v, i) => ns.includes(v) && m[1 - i] > 12); };
const trickSkill = (id, topic, test) => { const T = trickOf(id); return { id, topic, test, name: T.name, idea: T.idea, more: T.more, gen: () => T.gen }; };

/* One thing to learn: test(text, topic) = does this question need it? The first one that fits wins, so the narrow ones stand first.
   gen(the player's own questions) gives a maker for new ones of the same size. */
const SKILLS = [
  { id: 'avg', topic: 'mix', name: 'Averages', test: t => /^Average of/.test(t), idea: 'Add all the numbers. Then divide by how many there are.',
    more: 'Quicker: guess a number in the middle, then see how far the others are above and below it.', gen: () => levelGen('Averages') },
  { id: 'order', topic: 'mix', name: '× and ÷ come first', test: t => /^[\d\s()+−×÷^]+$/.test(t) && /[+−]/.test(t) && /[×÷]/.test(t), idea: 'Do × and ÷ before + and −. Only brackets come even earlier.',
    more: '2 + 3 × 4 is 2 + 12 = 14. With brackets it is another sum: (2 + 3) × 4 = 5 × 4 = 20.',
    gen: () => () => { const a = R(3, 30), b = R(2, 9), c = R(2, 9), p = b * c; return pick([
      () => Q(`${a} + ${b} × ${c}`, a + p), () => Q(`${b} × ${c} + ${a}`, p + a), () => Q(`${p + a} − ${b} × ${c}`, a), () => Q(`${a} + ${p} ÷ ${c}`, a + b),
      () => { const x = R(2, 9), y = R(2, 9); return Q(`(${x} + ${y}) × ${c}`, (x + y) * c); }])(); } },
  { id: 'minus1', topic: 'sub', name: 'Minus over the ten', test: t => { const m = twoNums(t, '−'); return !!m && (m[1] < 10 || m[0] <= 20); }, idea: 'Go down to the ten first. Then take away the rest.',
    more: '31 − 4: take away 1, that is 30. Then 3 more, so 27.',
    gen: own => { const top = own.some(n => n[0] > 20) ? 95 : 18; return () => { const a = tryGen(() => R(11, top), v => v % 10 < 9), b = R(a % 10 + 1, 9); return Q(`${a} − ${b}`, a - b); }; } },
  { id: 'plus1', topic: 'add', name: 'Plus over the ten', test: t => { const m = twoNums(t, '+'); return !!m && Math.min(...m) < 10; }, idea: 'Fill up to the ten first. Then add the rest.',
    more: '8 + 5: 8 and 2 is 10. Then 3 more, so 13.',
    gen: own => { const big = own.some(n => Math.max(...n) > 10); return () => { const a = big ? tryGen(() => R(12, 88), v => v % 10 > 1) : R(3, 9), b = R(10 - a % 10 + 1, 9); return b > 9 ? Q(`${a} + 9`, a + 9) : Q(`${a} + ${b}`, a + b); }; } },
  { id: 'minus', topic: 'sub', name: 'Minus in steps', test: t => !!twoNums(t, '−'), idea: 'Take away the tens first, then the ones. Or round, and fix it after.',
    more: '83 − 29: take away 30, that is 53. One too many, so 54.',
    gen: own => { const big = own.filter(n => Math.max(...n) >= 100).length * 2 >= own.length; return big ? () => { const a = R(150, 990), b = Math.random() < 0.6 ? R(12, 99) : R(101, a - 20); return Q(`${a} − ${b}`, a - b); } : () => { const a = R(31, 99), b = R(12, a - 8); return Q(`${a} − ${b}`, a - b); }; } },
  { id: 'plus', topic: 'add', name: 'Plus in steps', test: t => !!twoNums(t, '+'), idea: 'Add the hundreds and tens first, then the ones. Or round, and fix it after.',
    more: '47 + 38: 47 and 40 is 87. Two too many, so 85.',
    gen: own => { const big = own.filter(n => Math.max(...n) >= 100).length * 2 >= own.length; return big ? () => { const a = R(140, 890), b = Math.random() < 0.6 ? R(15, 99) : R(101, 480); return Q(`${a} + ${b}`, a + b); } : () => { const a = R(15, 89), b = R(13, 79); return Q(`${a} + ${b}`, a + b); }; } },
  { id: 'dec', topic: 'frac', name: 'Sums with a point', test: t => /^[\d.\s+−×÷]+$/.test(t) && /\d\.\d/.test(t), idea: 'Forget the point and calculate. Then put it back.',
    more: '1.2 × 60: 12 × 60 is 720. One digit stood after the point, so 72.0.', gen: () => Math.random() < 0.5 ? levelGen('Decimals') : levelGen('Decimal times') },
  trickSkill('sqk', 'pow', t => /^\d+\^2$/.test(t)),
  trickSkill('root', 'pow', t => /^√\d+$/.test(t)),
  { id: 'zeros', topic: 'mul', name: 'Times 10 and 100', test: t => { const m = twoNums(t, '×') || twoNums(t, '÷'); return !!m && (/^10+$/.test(m[1]) || (/^10+$/.test(m[0]) && /×/.test(t))); }, idea: 'Count the zeros. × 10 adds one zero, × 100 adds two. ÷ takes them away.',
    more: '12 × 100: 12 with two zeros is 1200. And 1200 ÷ 10 is 120.', gen: () => levelGen('Times 10 and 100') },
  { id: 'tables', topic: 'mul', name: 'Times tables', test: t => { const m = twoNums(t, '×'); return !!m && Math.max(...m) <= 12; }, idea: 'Start at one you know and go one step further.',
    more: '7 × 8: you know 7 × 7 is 49. One more 7 makes 56.',
    /* the table that went wrong most */
    gen: own => { const n = mostly(own.flat().filter(v => v > 2 && v !== 10)) || 7; return () => { const x = R(3, 12); return Math.random() < 0.5 ? Q(`${n} × ${x}`, n * x) : Q(`${x} × ${n}`, n * x); }; } },
  trickSkill('x5', 'mul', timesN(5)),
  trickSkill('x9', 'mul', timesN(9, 99)),
  trickSkill('dbl', 'mul', timesN(4, 8)),
  trickSkill('x11', 'mul', timesN(11)),
  trickSkill('x25', 'mul', timesN(25)),
  trickSkill('teen', 'mul', t => { const m = twoNums(t, '×'); return !!m && m.every(v => v > 10 && v < 20); }),
  { id: 'one', topic: 'mul', name: 'Big number × small number', test: t => { const m = twoNums(t, '×'); return !!m && Math.min(...m) < 10; }, idea: 'Split the big number. Multiply the big part first, then the small part.',
    more: '7 × 46: 7 × 40 is 280, 7 × 6 is 42. Together 322.', gen: own => own.some(n => Math.max(...n) >= 100) ? levelGen('Bigger times') : levelGen('Two digits × one') },
  trickSkill('part', 'mul', t => { const m = twoNums(t, '×'); return !!m && m.every(v => v > 10 && v < 100); }),
  trickSkill('div5', 'div', t => { const m = twoNums(t, '÷'); return !!m && m[1] === 5 && m[0] > 60; }),
  { id: 'divt', topic: 'div', name: 'Division tables', test: t => { const m = twoNums(t, '÷'); return !!m && m[1] <= 12 && m[0] / m[1] <= 12; }, idea: 'Turn it around and ask with ×.',
    more: '56 ÷ 7: what times 7 makes 56? It is 8.', gen: () => levelGen('Division tables') },
  { id: 'divl', topic: 'div', name: 'Division in two pieces', test: t => !!twoNums(t, '÷'), idea: 'Take out a big easy piece first. Then divide what is left.',
    more: '168 ÷ 7: 140 ÷ 7 is 20, and 28 ÷ 7 is 4. Together 24.', gen: own => own.some(n => n[0] >= 300) ? levelGen('Long division') : levelGen('Division') },
  trickSkill('off', 'pct', t => /% off$/.test(t)),
  { id: 'quart', topic: 'pct', name: 'Half and quarter percents', test: t => /^(25|50|75)% of \d+$/.test(t), idea: '50% is half. 25% is half of that. 75% is both together.',
    more: '75% of 64: half is 32, a quarter is 16. Together 48.', gen: () => levelGen('25 · 50 · 75 percent') },
  trickSkill('pct10', 'pct', t => /^\d+% of \d+$/.test(t)),
  { id: 'pctq', topic: 'pct', name: 'Percent questions', test: t => /%/.test(t), idea: 'Find 10% or 1% first. Everything else is built from it.',
    more: '40 is what % of 160? 10% of 160 is 16. 40 is two and a half times 16, so 25%.', gen: () => levelGen('What percent?') },
  { id: 'fr', topic: 'frac', name: 'Fractions of a number', test: t => /^\d+\/\d+ of \d+$/.test(t), idea: 'Divide by the bottom number. Then multiply by the top number.',
    more: '3/4 of 24: 24 ÷ 4 is 6, and 6 × 3 is 18.', gen: () => levelGen('Fractions of') },
  { id: 'miss', topic: 'alg', name: 'Missing number', test: t => /=/.test(t) && /□|x/.test(t), idea: 'Do the opposite to get back.',
    more: '□ + 48 = 95: the opposite of + 48 is − 48. So 95 − 48 = 47.', gen: own => own.some(n => n.length > 2) ? levelGen('Solve for x') : levelGen('Find the number') },
  { id: 'word', topic: 'real', name: 'Sums from real life', test: (t, k) => k === 'real', idea: 'Say the sum first, then calculate. What do you have, and what do they ask?',
    more: 'A tip or a sale is a percent. Sharing is ÷. Change is −.', gen: () => levelGen('Shopping and time') },
];
const skillOf = id => SKILLS.find(s => s.id === id);

const Coach = {
  N: 8, PASS: 6,                                                   // questions in a practice round, and how many must be right
  /* what a question needs, or null */
  skill(q) { const t = asText(q.t); return SKILLS.find(s => s.test(t, q.k)) || null; },

  /* what probably went wrong, in one short sentence ('' = no idea). v = what the player typed */
  why(q, v) {
    if (v === undefined || v === null || v === '' || v === '.') return '';
    const t = asText(q.t), a = +q.a, w = +v, off = tidy(a - w), s = this.skill(q), plus = twoNums(t, '+'), minus = twoNums(t, '−'), times = twoNums(t, '×');
    if (!isFinite(w) || !off) return '';
    if (s && s.id === 'order') {
      const first = /×/.test(t) ? '×' : '÷';
      if (!/[(^]/.test(t) && leftToRight(t) === w) return `You went from left to right. But ${first} comes first.`;
      if (/\(/.test(t) && !/\^/.test(t) && evalPlain(t.replace(/[()]/g, '')) === w) return 'The brackets come first.';
    }
    if (minus) {
      const [x, y] = minus;
      if (w === x + y) return 'You added. But it says minus.';
      const dig = n => String(n).padStart(String(x).length, '0').split('').map(Number), A = dig(x), B = dig(y);
      if (+A.map((c, i) => Math.abs(c - B[i])).join('') === w) return 'You took the small digit from the big one. Here you have to borrow a ten.';
      if (off === -10 || off === -100) return `You are ${-off} too high. Did you forget what you borrowed?`;
    }
    if (plus) {
      if (w === Math.abs(plus[0] - plus[1])) return 'You took away. But it says plus.';
      if (off === 10 || off === 100) return `You are ${off} too low. Did you forget to carry?`;
    }
    if (times) {
      const [x, y] = times;
      if (w === x + y) return 'You added. But it says times.';
      for (const [n, m] of [[x, y], [y, x]]) if (n > 1 && w === n * (m + 1)) return `That is ${n} × ${m + 1}. One step too far.`; else if (n > 1 && m > 1 && w === n * (m - 1)) return `That is ${n} × ${m - 1}. One step too few.`;
    }
    for (const k of [10, 100]) if (w === tidy(a * k) || w === tidy(a / k)) return /\./.test(String(a) + t) ? 'The digits are right. Only the point is in the wrong place.' : 'The digits are right. Only the zeros are not.';
    if (Math.abs(off) === 10 || Math.abs(off) === 100) return `You are ${Math.abs(off)} too ${off > 0 ? 'low' : 'high'}. The rest is right.`;
    return Math.abs(off) === 1 && a > 9 ? 'Only one away. Check the last digit.' : '';
  },

  /* what several mistakes have in common: [{ s, list }], the biggest first. A mistake that was practiced with the coach (ok) does not count any more */
  patterns() {
    const by = new Map();
    for (const x of Store.data.mistakes) { if (x.ok) continue; const s = this.skill(x); if (s) by.set(s, [...(by.get(s) || []), x]); }
    return [...by].map(([s, list]) => ({ s, list })).filter(p => p.list.length > 1 || (p.s.id === 'order' && / first\.$/.test(this.why(p.list[0], p.list[0].v)))).sort((a, b) => b.list.length - a.list.length);
  },
  own(id) { return Store.data.mistakes.filter(x => { const s = this.skill(x); return s && s.id === id; }).reverse(); },
  /* 8 questions about one thing: new ones, and up to three of the player's own */
  set(id) {
    const s = skillOf(id), own = this.own(id), back = shuffle(own.slice(0, 6)).slice(0, 3), texts = new Set(back.map(q => q.t)), g = s.gen(own.map(x => NUMS(asText(x.t))));
    const out = makeSet(() => tryGen(g, q => !texts.has(q.t), 40), this.N - back.length).map(q => Object.assign(q, { k: s.topic }));
    back.forEach((q, i) => out.splice(2 + i * 2, 0, Object.assign({}, q, { back: true })));
    return out;
  },
  /* after such a round: enough right = the coach stops talking about these mistakes (they still come back on their days) */
  done(id, correct, wrong) {
    if (correct < this.PASS) return false;
    const again = new Set(wrong.map(w => w.q.t));
    this.own(id).forEach(x => { if (!again.has(x.t)) x.ok = 1; });
    Store.data.coach[id] = dayKey(); Store.save();
    return true;
  },

  /* ---------- the days ---------- */
  inDays(x) { return Store.isDue(x) ? 0 : Math.round((new Date(x.due + 'T12:00') - new Date(dayKey() + 'T12:00')) / 864e5); },
  when(x) { const n = this.inDays(x); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`; },
  ahead() { const l = Store.data.mistakes.map(x => this.inDays(x)), k = (a, b) => l.filter(n => n >= a && n <= b).length; return [['Today', k(0, 0)], ['Tomorrow', k(1, 1)], ['In 2-3 days', k(2, 3)], ['Later', k(4, 99)]]; },

  /* ---------- the week ---------- */
  /* adds up the diary of 7 days; back = how many days ago the last of them was */
  sum(back) {
    const out = { t: {}, g: {}, l: 0, p: 0, f: 0, b: [], rounds: 0, days: 0 };
    for (let i = back + 6; i >= back; i--) {
      const k = dayPlus(-i), x = Store.data.log[k], n = Store.data.days[k] || 0;
      out.rounds += n; if (n) out.days++;
      if (!x) continue;
      for (const c of Object.keys(x.t)) { const o = out.t[c] || (out.t[c] = [0, 0, 0, 0]); x.t[c].forEach((v, j) => { o[j] += v; }); }
      for (const c of Object.keys(x.g)) out.g[c] = (out.g[c] || 0) + x.g[c];
      for (const c of ['l', 'p', 'f']) out[c] += x[c] || 0;
      out.b = [...out.b.filter(y => !(x.b || []).some(z => z[0] === y[0])), ...(x.b || [])];
    }
    return out;
  },
  /* the news of the week, the best first: [{ ic, color, t: text, s: small text, topic }] */
  week() {
    const now = this.sum(0), was = this.sum(7), out = [], MIN = 8, pc = o => Math.round(o[1] / o[0] * 100), sp = o => o[3] ? o[2] / o[3] : 0;
    const name = id => TOPICS.find(t => t.id === id), l = Object.keys(now.t).filter(id => name(id) && now.t[id][0] >= MIN);
    const better = l.filter(id => was.t[id] && was.t[id][0] >= MIN).flatMap(id => {
      const a = now.t[id], b = was.t[id], up = pc(a) - pc(b), quick = sp(a) && sp(b) ? 1 - sp(a) / sp(b) : 0;
      return up >= 4 ? [{ id, v: up / 8, s: `${pc(a)}% right. The week before: ${pc(b)}%.` }] : quick >= 0.1 && up > -4 ? [{ id, v: quick * 5, s: `${sp(a).toFixed(1)} s per question. The week before: ${sp(b).toFixed(1)} s.` }] : [];
    }).sort((x, y) => y.v - x.v);
    better.slice(0, 2).forEach(x => out.push({ ic: 'trend', color: '#3ddc97', t: `${name(x.id).name} got better`, s: x.s }));
    if (!better.length && l.length) { const id = l.slice().sort((x, y) => pc(now.t[y]) - pc(now.t[x]) || now.t[y][0] - now.t[x][0])[0]; if (pc(now.t[id]) >= 80) out.push({ ic: 'star', color: '#ffd166', t: `Strongest: ${name(id).name}`, s: `${pc(now.t[id])}% of ${now.t[id][0]} questions right.` }); }
    const some = [now.l && `${now.l} math level${now.l === 1 ? '' : 's'}`, now.p && `${now.p} puzzle level${now.p === 1 ? '' : 's'}`].filter(Boolean);
    if (some.length) out.push({ ic: 'flag', color: '#4da3ff', t: `${some.join(' and ')} passed`, s: 'New ones, for the first time.' });
    if (now.f) out.push({ ic: 'check', color: '#3ddc97', t: `${now.f} mistake${now.f === 1 ? '' : 's'} learned for good`, s: 'Right three times, days apart.' });
    now.b.slice(-2).reverse().forEach(([id, d, v]) => { const G = GAMES.find(g => g.id === id); if (G) out.push({ ic: 'trophy', color: G.color, t: `New best in ${G.name}: ${v.toLocaleString('en-US')}`, s: `${DIFFS[d].name} · ${G.unit}` }); });
    const weak = this.weak(now); if (weak) out.push({ ic: 'target', color: '#ff8a4d', t: `Needs work: ${name(weak).name}`, s: `${pc(now.t[weak])}% of ${now.t[weak][0]} questions right.`, topic: weak });
    return { rounds: now.rounds, days: now.days, before: was.rounds, news: out };
  },
  weak(now) { const pc = o => o[1] / o[0]; return Object.keys(now.t).filter(id => TOPICS.some(t => t.id === id) && now.t[id][0] >= 8 && pc(now.t[id]) < 0.85).sort((x, y) => pc(now.t[x]) - pc(now.t[y]))[0]; },

  /* the one thing to do now */
  next() {
    const due = Store.due().length, p = this.patterns()[0];
    if (due) return { kind: 'due', n: due };
    if (p) return { kind: 'learn', id: p.s.id, n: p.list.length };
    const now = this.sum(0), weak = this.weak(now);
    if (weak) return { kind: 'topic', id: weak };
    const shelf = CATS.filter(c => GAMES.some(g => g.cat === c.id && !isOut(g.id)) && !now.g[c.id]);
    if (now.rounds >= 5 && shelf.length) { const c = shelf[strHash(dayKey()) % shelf.length], l = GAMES.filter(g => g.cat === c.id && !isOut(g.id)).sort((a, b) => Store.game(a.id).plays - Store.game(b.id).plays); return { kind: 'game', id: l[0].id, shelf: c }; }
    return { kind: 'level' };
  },
};

/* 5 + 8 × 9 the wrong way: one after another, like reading */
function leftToRight(t) { const p = t.split(' '); let v = +p[0]; for (let i = 1; i < p.length; i += 2) { const n = +p[i + 1]; v = p[i] === '+' ? v + n : p[i] === '−' ? v - n : p[i] === '×' ? v * n : v / n; } return v; }
/* a sum without brackets the right way */
function evalPlain(t) { const p = t.trim().split(/\s+/), nums = [+p[0]], ops = []; for (let i = 1; i < p.length; i += 2) { const n = +p[i + 1]; if (p[i] === '×') nums[nums.length - 1] *= n; else if (p[i] === '÷') nums[nums.length - 1] /= n; else { ops.push(p[i]); nums.push(n); } } return nums.reduce((v, n, i) => i ? (ops[i - 1] === '+' ? v + n : v - n) : n, 0); }
