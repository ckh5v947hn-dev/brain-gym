'use strict';
/* The 8 mind games. Top part = pure logic (testable), bottom part = how each game plays. */

const fmtAns = q => (q.pre || '') + (q.pre === '$' && !Number.isInteger(q.a) ? q.a.toFixed(2) : q.a) + (q.suf || '');
const qHTML = q => {
  const len = plain(q.t).length;
  const size = len <= 9 ? 'xl' : len <= 16 ? 'lg' : len <= 27 ? 'md' : 'sm';
  return `<div class="q ${size}${len <= 16 ? ' fit' : ''}">${q.t}</div>${q.cap ? `<div class="qcap">${q.cap}</div>` : ''}`;
};

/* ---------- Chain ---------- */
const CHAIN_CFG = [
  { steps: 3, ms: 2000, add: 9,  start: [2, 12], cap: 60 },
  { steps: 4, ms: 1900, add: 12, start: [3, 15], mul: true, mulMax: 3, cap: 100 },
  { steps: 5, ms: 1700, add: 15, start: [4, 20], mul: true, div: true, mulMax: 4, cap: 150 },
  { steps: 6, ms: 1400, add: 25, start: [6, 30], mul: true, div: true, mulMax: 6, cap: 300 },
];
function makeChain(d, steps) {
  const cfg = CHAIN_CFG[d];
  let v = R(cfg.start[0], cfg.start[1]);
  const start = v, ops = [];
  for (let i = 0; i < steps; i++) {
    const divs = cfg.div ? [2, 3, 4, 5, 6, 7, 8, 9].filter(k => v % k === 0 && v / k >= 2) : [];
    const c = ['+'];
    if (v > 3) c.push('−');
    if (cfg.mul && v * 2 <= cfg.cap) c.push('×');
    if (divs.length) c.push('÷', '÷');
    const op = pick(c);
    let k;
    if (op === '+') { k = R(2, cfg.add); v += k; }
    else if (op === '−') { k = R(2, Math.min(cfg.add, v - 1)); v -= k; }
    else if (op === '×') { k = R(2, Math.max(2, Math.min(cfg.mulMax, Math.floor(cfg.cap / v)))); v *= k; }
    else { k = pick(divs); v /= k; }
    ops.push(op + ' ' + k);
  }
  return { start, ops, answer: v };
}

/* ---------- Sequence ---------- */
const seqOf = (f, hint, n = 5) => { const terms = []; for (let i = 0; i < n; i++) terms.push(f(i)); return { terms, next: f(n), hint }; };
const seqRec = (init, stepFn, hint, n = 5) => { const t = init.slice(); while (t.length < n + 1) t.push(stepFn(t, t.length)); return { terms: t.slice(0, n), next: t[n], hint }; };
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
const SEQ = [
  [ // easy
    () => { const s = R(1, 20), k = R(2, 9); return seqOf(i => s + k * i, `+${k} each time`); },
    () => { const k = R(2, 9), s = R(6 * k + 1, 6 * k + 40); return seqOf(i => s - k * i, `−${k} each time`); },
    () => { const s = R(1, 5); return seqOf(i => s * 2 ** i, '×2 each time'); },
    () => { const s = R(1, 9) * 5, k = pick([5, 10, 20, 25]); return seqOf(i => s + k * i, `+${k} each time`); },
  ],
  [ // medium
    () => { const s = R(1, 4); return seqOf(i => s * 3 ** i, '×3 each time'); },
    () => { const s = R(1, 12), f = R(1, 4); return seqOf(i => s + f * i + i * (i - 1) / 2, 'the jump grows by 1'); },
    () => { const s = R(1, 15), a = R(2, 6), b = R(7, 12); return seqOf(i => s + Math.ceil(i / 2) * a + Math.floor(i / 2) * b, `+${a}, +${b}, and again`, 6); },
    () => { const f = R(1, 6); return seqOf(i => (f + i) ** 2, 'square numbers'); },
    () => { const s = R(10, 30), a = R(5, 9), b = R(1, 4); return seqOf(i => s + Math.ceil(i / 2) * a - Math.floor(i / 2) * b, `+${a}, −${b}, and again`, 6); },
    () => { const s = R(2, 9), k = R(11, 19); return seqOf(i => s + k * i, `+${k} each time`); },
    () => { const k = R(11, 19), s = R(6 * k + 1, 6 * k + 30); return seqOf(i => s - k * i, `−${k} each time`); },
  ],
  [ // hard
    () => seqRec([R(1, 6), R(2, 8)], t => t[t.length - 1] + t[t.length - 2], 'add the two numbers before', 6),
    () => { const m = pick([2, 3]), c = pick([1, -1, 2]); return seqRec([R(2, 5)], t => t[t.length - 1] * m + c, `×${m}, then ${c > 0 ? '+' : '−'}${Math.abs(c)}`); },
    () => { const s1 = R(1, 9), k1 = R(2, 5), s2 = R(20, 40), k2 = R(3, 7); return seqOf(i => i % 2 === 0 ? s1 + k1 * (i / 2) : s2 - k2 * ((i - 1) / 2), 'two patterns take turns', 6); },
    () => { const f = R(1, 5), c = R(1, 9); return seqOf(i => (f + i) ** 2 + c, `square numbers + ${c}`); },
    () => { const s = pick([0, 1, 2, 4, 5, 6, 7, 8]); return seqOf(i => PRIMES[s + i], 'prime numbers', 6); },
    () => { const d0 = R(1, 3); return seqRec([R(1, 10)], (t, n) => t[n - 1] + d0 * 2 ** (n - 1), 'the jump doubles'); },
    () => { const f = R(1, 5); return seqOf(i => (f + i) * (f + i + 1) / 2, 'the jump grows by 1', 6); },
  ],
  [ // extra hard
    () => { const a = R(1, 3), b = R(0, 5), c = R(0, 9); return seqOf(i => a * (i + 1) ** 2 + b * (i + 1) + c, `the jump grows by ${2 * a} each time`); },
    () => { const f = R(1, 4), c = R(0, 5); return seqOf(i => (f + i) ** 3 + c, c ? `cube numbers + ${c}` : 'cube numbers'); },
    () => { const a = pick([2, 3]), b = R(1, 5); return seqRec([R(1, 4)], (t, n) => n % 2 === 1 ? t[n - 1] * a : t[n - 1] + b, `×${a}, +${b}, and again`, 6); },
    () => { const s = R(1, 3); return seqRec([s], (t, n) => t[n - 1] * (n + 1), '×2, ×3, ×4, ×5…'); },
    () => seqRec([R(1, 4), R(1, 5), R(2, 6)], t => t[t.length - 1] + t[t.length - 2] + t[t.length - 3], 'add the three numbers before', 6),
    () => { const f = R(1, 6); return seqOf(i => (f + i) * (f + i + 1), 'n × (n + 1)'); },
    () => seqRec([R(1, 10)], (t, n) => t[n - 1] + n * n, 'the jumps are 1, 4, 9, 16…'),
    () => { const s = R(0, 5); return seqRec([R(1, 9)], (t, n) => t[n - 1] + PRIMES[s + n - 1], 'the jumps are prime numbers', 6); },
  ],
];
const makeSeq = (d, seen) => tryGen(() => pick(SEQ[d])(), s => !(seen && seen.has(s.terms.join())) && s.next > 0 && s.next < 100000 && s.terms.every(t => t >= 0), 80);

/* ---------- Target (make 24) ---------- */
function solve24(nums, target) {
  const go = items => {
    if (items.length === 1) return items[0].v === target ? items[0].e : null;
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j], rest = items.filter((_, k) => k !== i && k !== j);
      const c = [[a.v + b.v, `(${a.e} + ${b.e})`], [a.v * b.v, `(${a.e} × ${b.e})`], a.v >= b.v ? [a.v - b.v, `(${a.e} − ${b.e})`] : [b.v - a.v, `(${b.e} − ${a.e})`]];      // never below zero: there is always such a way
      if (b.v !== 0 && a.v % b.v === 0) c.push([a.v / b.v, `(${a.e} ÷ ${b.e})`]);
      if (a.v !== 0 && b.v % a.v === 0) c.push([b.v / a.v, `(${b.e} ÷ ${a.e})`]);
      for (const [v, e] of c) { const r = go([...rest, { v, e }]); if (r) return r; }
    }
    return null;
  };
  const r = go(nums.map(v => ({ v, e: String(v) })));
  return r ? r.replace(/^\((.*)\)$/, '$1') : null;
}
function randomCombine(nums) {
  let xs = nums.slice();
  while (xs.length > 1) {
    const i = R(0, xs.length - 1); let j = R(0, xs.length - 2); if (j >= i) j++;
    const a = Math.max(xs[i], xs[j]), b = Math.min(xs[i], xs[j]);
    const ops = ['+', '×', '+', '×'];
    if (a > b) ops.push('−');
    if (b > 1 && a % b === 0) ops.push('÷');
    const op = pick(ops);
    const v = op === '+' ? a + b : op === '×' ? a * b : op === '−' ? a - b : a / b;
    xs = xs.filter((_, k) => k !== i && k !== j); xs.push(v);
  }
  return xs[0];
}
/* n = how many numbers, hi = the biggest one. to: always this target, or lo-top: a target in between */
const T24_CFG = [{ n: 3, hi: 9, lo: 6, top: 40 }, { n: 4, hi: 9, to: 24 }, { n: 4, hi: 13, to: 24, big: true }, { n: 5, hi: 13, lo: 25, top: 120 }];
function make24(d) {
  const c = T24_CFG[d], nums = () => Array.from({ length: c.n }, (_, i) => R(c.n === 3 && i === 2 ? 2 : 1, c.hi));
  if (c.to) return tryGen(() => ({ nums: nums(), target: c.to }), p => (!c.big || p.nums.some(n => n > 9)) && !!solve24(p.nums, c.to));
  return tryGen(() => { const l = nums(); return { nums: l, target: randomCombine(l) }; }, p => p.target >= c.lo && p.target <= c.top && !p.nums.includes(p.target));
}
/* the next step that still leads to the target: { i, j, op, v }. null when there is no way from here */
function next24(slots, target) {
  const at = slots.map((v, i) => i).filter(i => slots[i] !== null);
  for (const i of at) for (const j of at) {
    if (i === j) continue;
    const a = slots[i], b = slots[j];
    for (const op of ['+', '×', '−', '÷']) {
      if ((op === '+' || op === '×') && i > j) continue;                       // the other way round is the same
      if (op === '÷' && (b === 0 || a % b)) continue;
      const v = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
      if (v < 0) continue;
      const left = at.filter(k => k !== i && k !== j).map(k => slots[k]);
      if (left.length ? solve24([v, ...left], target) : v === target) return { i, j, op, v };
    }
  }
  return null;
}

/* ---------- Signs ---------- */
function evalPrec(nums, ops) {
  const terms = [nums[0]], signs = [];
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i], n = nums[i + 1];
    if (o === '×') terms[terms.length - 1] *= n;
    else if (o === '÷') terms[terms.length - 1] /= n;
    else { signs.push(o); terms.push(n); }
  }
  let v = terms[0];
  for (let i = 0; i < signs.length; i++) v = signs[i] === '+' ? v + terms[i + 1] : v - terms[i + 1];
  return v;
}
const SIGN_CFG = [
  { n: 3, ops: ['+', '−'], lo: 1, hi: 9 },
  { n: 3, ops: ['+', '−', '×'], lo: 1, hi: 9 },
  { n: 4, ops: ['+', '−', '×', '÷'], lo: 2, hi: 12 },
  { n: 5, ops: ['+', '−', '×', '÷'], lo: 2, hi: 15 },
];
function makeSigns(d) {
  const cfg = SIGN_CFG[d];
  return tryGen(() => {
    const nums = Array.from({ length: cfg.n }, () => R(cfg.lo, cfg.hi));
    const ops = Array.from({ length: cfg.n - 1 }, () => pick(cfg.ops));
    let exact = true, cur = nums[0];
    for (let i = 0; i < ops.length; i++) {
      if (ops[i] === '×') cur *= nums[i + 1];
      else if (ops[i] === '÷') { if (cur % nums[i + 1]) exact = false; cur /= nums[i + 1]; }
      else cur = nums[i + 1];
    }
    return { nums, ops, target: evalPrec(nums, ops), exact, allowed: cfg.ops };
  }, p => p.exact && Number.isInteger(p.target) && p.target >= 0 && p.target <= 300 && new Set(p.ops).size > (d > 0 ? 1 : 0), 2000);
}

/* ---------- Pyramid ---------- */
const pyrIdx = (r, i) => r * (r + 1) / 2 + i;
function pyrProp(p) {            // can it be solved brick by brick?
  const known = new Set(p.given); let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < p.n - 1; r++) for (let i = 0; i <= r; i++) {
      const t = [pyrIdx(r, i), pyrIdx(r + 1, i), pyrIdx(r + 1, i + 1)];
      if (t.filter(c => known.has(c)).length === 2) { known.add(t.find(c => !known.has(c))); changed = true; }
    }
  }
  return known.size === p.n * (p.n + 1) / 2;
}
function pyrRank(p) {            // does it have exactly one answer?
  const n = p.n, C = (k, j) => { let c = 1; for (let i = 0; i < j; i++) c = c * (k - i) / (i + 1); return c; };
  const rows = [...p.given].map(c => {
    let r = 0; while ((r + 1) * (r + 2) / 2 <= c) r++;
    const i = c - r * (r + 1) / 2, k = n - 1 - r, v = new Array(n).fill(0);
    for (let j = 0; j <= k; j++) v[i + j] = C(k, j);
    return v;
  });
  let rank = 0;
  for (let col = 0; col < n && rank < rows.length; col++) {
    let piv = -1;
    for (let r = rank; r < rows.length; r++) if (Math.abs(rows[r][col]) > 1e-9) { piv = r; break; }
    if (piv < 0) continue;
    [rows[rank], rows[piv]] = [rows[piv], rows[rank]];
    for (let r = rank + 1; r < rows.length; r++) {
      const f = rows[r][col] / rows[rank][col];
      if (f) for (let c = col; c < n; c++) rows[r][c] -= f * rows[rank][c];
    }
    rank++;
  }
  return rank;
}
const PYR_CFG = [{ n: 3, hi: 9 }, { n: 4, hi: 9 }, { n: 5, hi: 12 }, { n: 4, hi: 12, think: true }];
const pyrOk = (p, d) => pyrRank(p) === p.n && (PYR_CFG[d].think ? !pyrProp(p) : pyrProp(p));
function makePyramid(d) {
  const { n, hi } = PYR_CFG[d], total = n * (n + 1) / 2;
  return tryGen(() => {
    const vals = new Array(total);
    for (let i = 0; i < n; i++) vals[pyrIdx(n - 1, i)] = R(1, hi);
    for (let r = n - 2; r >= 0; r--) for (let i = 0; i <= r; i++) vals[pyrIdx(r, i)] = vals[pyrIdx(r + 1, i)] + vals[pyrIdx(r + 1, i + 1)];
    const given = new Set(shuffle([...Array(total).keys()]).slice(0, n));
    return { n, vals, given };
  }, p => pyrOk(p, d), 5000);
}

/* ====================================================================== */
/* How each game plays. `ctx` comes from the play screen (see ui.js).      */
/* ====================================================================== */
const GAMES = [
  {
    id: 'sprint', name: 'Sprint', tag: 'Speed', color: '#ff8a4d', icon: 'bolt', unit: 'solved',
    blurb: 'Solve as many as you can before the time runs out.',
    modes: ['60 seconds · easy sums', '60 seconds · medium sums', '90 seconds · hard sums', '120 seconds · extra hard sums'],
    start(ctx) {
      const secs = [60, 60, 90, 120][ctx.d], gen = exprGen(ctx.d), seen = new Set();
      let n = 0, q = null;
      const pad = ctx.pad({ max: 8 });
      const next = () => {
        q = ctx.make(() => tryGen(gen, x => !seen.has(x.t), 40)); seen.add(q.t);
        ctx.stage.innerHTML = qHTML(q); pad.clear(); pad.affix(q.pre, q.suf);
      };
      pad.onInput = v => {
        if (!sameNum(v, q.a) || v.endsWith('.')) return;
        n++; ctx.hud({ score: n }); sfx('ok');
        pad.mark('ok'); ctx.later(() => pad.mark(null), 170);
        next();
      };
      pad.onEnter = v => { if (v === '') return; sfx('bad'); pad.shake(); pad.clear(); };
      ctx.hud({ score: 0, label: 'solved' });
      ctx.countdown(secs, () => ctx.end({ score: n, answered: n, correct: n, stats: [['Solved', n], ['Per minute', Math.round(n * 600 / secs) / 10]] }));
      next();
    },
  },
  {
    id: 'bigger', name: 'Bigger', tag: 'Speed', color: '#ff6fb1', icon: 'bigger', unit: 'right',
    blurb: 'Two sums. Pick the bigger one. Fast.',
    modes: ['45 seconds · easy sums', '60 seconds · medium sums', '75 seconds · hard sums', '90 seconds · extra hard sums'],
    start(ctx) {
      const secs = [45, 60, 75, 90][ctx.d], gen = exprGen(ctx.d);
      let n = 0, tries = 0, pair = null, lock = false;
      const cd = ctx.countdown(secs, () => ctx.end({ score: n, answered: tries, correct: n, stats: [['Right', n], ['Wrong', tries - n]] }));
      const next = () => {
        const best = ctx.make(() => {
          let best = null;
          for (let i = 0; i < 60 && !(best && best.rel < 0.3 && i >= 4); i++) {
            const a = gen(), b = gen();
            if (a.a === b.a || a.t === b.t) continue;
            const rel = Math.abs(a.a - b.a) / Math.max(a.a, b.a, 1);
            if (!best || rel < best.rel) best = { a, b, rel };
          }
          return best;
        });
        if (!best) return next();
        pair = best; lock = false;
        const card = (s, q) => `<button class="cmpc" data-act="pick" data-s="${s}"><span class="q md">${q.t}</span><em>&nbsp;</em></button>`;
        ctx.stage.innerHTML = `<div class="cmp">${card('a', pair.a)}<span class="cmp-or">or</span>${card('b', pair.b)}</div><div class="qcap">Which is bigger?${tx(' Use ← and →', '')}</div>`;
      };
      const choose = s => {
        if (lock || !pair) return; lock = true; tries++;
        const right = pair.a.a > pair.b.a ? 'a' : 'b', ok = s === right;
        $$('.cmpc', ctx.stage).forEach(el => {
          const k = el.dataset.s;
          el.classList.add(k === right ? 'win' : 'lose');
          if (k === s && !ok) el.classList.add('shake');
          $('em', el).textContent = '= ' + fmtAns(pair[k]);
        });
        if (ok) { n++; sfx('ok'); } else { sfx('bad'); cd.add(-3); }
        ctx.hud({ score: n });
        ctx.later(next, ok ? 520 : 1150);
      };
      ctx.acts.pick = el => choose(el.dataset.s);
      ctx.keys = e => {
        if (e.key === 'ArrowLeft' || e.key === '1') { choose('a'); return true; }
        if (e.key === 'ArrowRight' || e.key === '2') { choose('b'); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'right' });
      next();
    },
  },
  {
    id: 'chain', name: 'Chain', tag: 'Memory', color: '#35d7e6', icon: 'link', unit: 'points',
    blurb: 'Follow the steps in your head, then type the result.',
    modes: ['3 steps · plus and minus', '4 steps · with ×', '5 steps · with × and ÷', '6 steps · fast, bigger numbers'],
    start(ctx) {
      const cfg = CHAIN_CFG[ctx.d], ROUNDS = 8;
      let lives = 3, round = 0, score = 0, steps = cfg.steps, right = 0, longest = 0, ch = null;
      const pad = ctx.pad({ max: 6, dot: false });
      const hud = () => ctx.hud({ score, lives, label: 'points', text: `${tx('Chain ', '')}${Math.min(round + 1, ROUNDS)}/${ROUNDS}` });
      const render = (html, i, total, cap, cls = '') => {
        ctx.stage.innerHTML = `<div class="chain"><div class="chain-dots">${Array.from({ length: total }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'cur' : ''}"></i>`).join('')}</div>
          <div class="chain-card ${cls}">${html}</div><div class="qcap">${cap}</div></div>`;
      };
      const finish = () => ctx.end({ score, answered: round, correct: right, stats: [['Chains right', `${right}/${round}`], ['Longest chain', longest ? `${longest} steps` : '-']] });
      const run = () => {
        ch = ctx.make(() => makeChain(ctx.d, steps));
        pad.clear(); pad.mark(null); pad.lock(true); pad.placeholder('…'); hud();
        const frames = [`<small>Start with</small>${ch.start}`, ...ch.ops];
        let i = 0;
        const step = () => {
          if (i < frames.length) {
            render(frames[i], i, frames.length, i === 0 ? 'Keep the running total in your head' : 'Keep going…');
            sfx('pop'); i++;
            ctx.later(step, i === 1 ? cfg.ms + 300 : cfg.ms);
          } else {
            render('= ?', frames.length, frames.length, tx('Type the result, then press Enter', 'Type the result, then tap ↵'), 'ask');
            pad.lock(false); pad.placeholder('?');
          }
        };
        step();
      };
      pad.onEnter = v => {
        if (v === '') return;
        pad.lock(true);
        const ok = sameNum(v, ch.answer); round++;
        if (ok) { right++; score += steps * 10; longest = Math.max(longest, steps); steps = Math.min(steps + 1, cfg.steps + 5); sfx('ok'); pad.mark('ok'); }
        else { lives--; sfx('bad'); pad.mark('bad'); pad.shake(); }
        render(`<span class="chain-full">${ch.start} → ${ch.ops.join(' → ')} = <b>${ch.answer}</b></span>`, 99, ch.ops.length + 1, ok ? 'Correct!' : `It was ${ch.answer}`, ok ? 'ok' : 'bad');
        ctx.hud({ score, lives });
        ctx.later(() => (lives <= 0 || round >= ROUNDS) ? finish() : run(), ok ? 1200 : 2800);
      };
      run();
    },
  },
  {
    id: 'memory', name: 'Memory', tag: 'Memory', color: '#8f7bff', icon: 'eye', unit: 'digits',
    blurb: 'A number flashes. Type it from memory.',
    modes: ['Starts at 3 digits', 'Starts at 5 digits', 'Starts at 6 digits · shown faster', 'Type it backwards'],
    start(ctx) {
      const cfg = [{ len: 3 }, { len: 5 }, { len: 6, fast: true }, { len: 4, rev: true }][ctx.d];
      let len = cfg.len, lives = 3, best = 0, rounds = 0, right = 0, num = '';
      const pad = ctx.pad({ max: 20, dot: false });
      const hud = () => ctx.hud({ score: best, lives, label: 'digits' });
      const cls = () => len > 13 ? 'vlong' : len > 9 ? 'long' : '';
      const run = () => {
        num = ctx.make(() => { let n = String(R(1, 9)); while (n.length < len) { const g = String(R(0, 9)); if (g !== n[n.length - 1]) n += g; } return n; });
        pad.clear(); pad.mark(null); pad.lock(true); pad.placeholder('…'); pad.max = len; hud();
        const ms = cfg.fast ? 500 + len * 420 : 800 + len * 600;
        ctx.stage.innerHTML = `<div class="mem"><div class="mem-num fit ${cls()}">${num}</div><div class="mem-bar"><i style="animation-duration:${ms}ms"></i></div>
          <div class="qcap">Remember this number${cfg.rev ? '. You will type it <b>backwards</b>' : ''}</div></div>`;
        sfx('pop');
        ctx.later(() => {
          ctx.stage.innerHTML = `<div class="mem"><div class="mem-num fit hidden ${cls()}">${'•'.repeat(len)}</div><div class="mem-bar off"></div><div class="qcap">${cfg.rev ? 'Type it <b>backwards</b>' : 'Type the number'}</div></div>`;
          pad.lock(false); pad.placeholder('?');
        }, ms);
      };
      pad.onInput = v => {
        if (v.length < len) return;
        pad.lock(true); rounds++;
        const want = cfg.rev ? num.split('').reverse().join('') : num, ok = v === want;
        if (ok) { right++; best = Math.max(best, len); sfx('ok'); pad.mark('ok'); }
        else { lives--; sfx('bad'); pad.mark('bad'); pad.shake(); }
        ctx.stage.innerHTML = `<div class="mem"><div class="mem-num fit ${ok ? 'ok' : 'bad'} ${cls()}">${want}</div><div class="mem-bar off"></div><div class="qcap">${ok ? 'Correct! One more digit…' : 'This was the right answer'}</div></div>`;
        if (ok) len++;
        hud();
        ctx.later(() => lives <= 0 ? ctx.end({ score: best, answered: rounds, correct: right, stats: [['Longest number', best ? `${best} digits` : '-'], ['Rounds right', `${right}/${rounds}`]] }) : run(), ok ? 950 : 2400);
      };
      run();
    },
  },
  {
    id: 'sequence', name: 'Sequence', tag: 'Logic', color: '#3ddc97', icon: 'trend', unit: 'points',
    blurb: 'Find the rule and type the next number.',
    modes: ['Simple steps', 'Growing and mixed steps', 'Hidden rules', 'Deep rules'],
    start(ctx) {
      const N = 10, seen = new Set();
      let i = 0, score = 0, right = 0, cur = null, t0 = 0;
      const pad = ctx.pad({ max: 7, dot: false });
      const hud = () => ctx.hud({ score, label: 'points', text: `${Math.min(i + 1, N)}/${N}` });
      const ask = () => {
        cur = ctx.make(() => makeSeq(ctx.d, seen)); seen.add(cur.terms.join());
        ctx.stage.innerHTML = `<div class="seq fit">${cur.terms.map(t => `<span>${t}</span>`).join('')}<span class="seq-q">?</span></div><div class="qcap" id="seqcap">What comes next?</div>`;
        pad.clear(); pad.mark(null); pad.lock(false); t0 = performance.now() - ctx.away; hud();
      };
      pad.onEnter = v => {
        if (v === '') return;
        pad.lock(true);
        const ok = sameNum(v, cur.next), secs = (performance.now() - ctx.away - t0) / 1000;
        if (ok) { right++; score += 100 + Math.round(50 * clamp(1 - secs / 20, 0, 1)); sfx('ok'); pad.mark('ok'); }
        else { sfx('bad'); pad.mark('bad'); pad.shake(); }
        const qm = $('.seq-q', ctx.stage); qm.textContent = cur.next; qm.classList.add(ok ? 'ok' : 'bad');
        $('#seqcap', ctx.stage).textContent = (ok ? 'Yes: ' : 'The rule: ') + cur.hint;
        i++; ctx.hud({ score });
        ctx.later(() => i >= N ? ctx.end({ score, answered: N, correct: right, stats: [['Right', `${right}/${N}`]] }) : ask(), ok ? 1050 : 2800);
      };
      ask();
    },
  },
  {
    id: 'signs', name: 'Signs', tag: 'Logic', color: '#ffb84d', icon: 'signs', unit: 'solved',
    blurb: 'Put the right signs between the numbers.',
    modes: ['3 numbers · + −', '3 numbers · + − ×', '4 numbers · + − × ÷', '5 numbers · + − × ÷'],
    start(ctx) {
      let solved = 0, tries = 0, P = null, fill = [], active = 0, lock = false;
      const cd = ctx.countdown(90, () => ctx.end({ score: solved, answered: tries, correct: solved, stats: [['Solved', solved], ['Wrong tries', tries - solved]] }));
      const draw = () => {
        let h = '<div class="signs"><div class="signs-row fit">';
        P.nums.forEach((n, i) => {
          h += `<span class="snum">${n}</span>`;
          if (i < fill.length) h += `<button class="slot ${fill[i] ? 'full' : ''} ${i === active ? 'cur' : ''}" data-act="slot" data-i="${i}">${fill[i] || ''}</button>`;
        });
        h += `<span class="seq-eq">=</span><span class="snum tgt">${P.target}</span></div>`;
        h += `<div class="t24-ops">${P.allowed.map(o => `<button class="op24" data-act="op" data-o="${o}">${o}</button>`).join('')}</div>`;
        h += `<div class="qcap">Fill in the signs.${P.allowed.includes('×') ? ' × and ÷ are done first.' : ''}</div></div>`;
        ctx.stage.innerHTML = h;
      };
      const fresh = () => { P = ctx.make(() => makeSigns(ctx.d)); fill = P.ops.map(() => null); active = 0; lock = false; draw(); };
      const put = o => {
        if (lock || !P.allowed.includes(o) || active < 0) return;
        fill[active] = o; sfx('key');
        const empty = fill.findIndex(f => !f);
        if (empty !== -1) { active = empty; draw(); return; }
        tries++; lock = true; active = -1; draw();
        const ok = Math.abs(evalPrec(P.nums, fill) - P.target) < 1e-9;
        const row = $('.signs-row', ctx.stage);
        if (ok) { solved++; ctx.hud({ score: solved }); sfx('ok'); row.classList.add('ok'); ctx.later(fresh, 620); }
        else {
          sfx('bad'); cd.add(-3); row.classList.add('bad', 'shake');
          ctx.later(() => { fill = fill.map(() => null); active = 0; lock = false; draw(); }, 850);
        }
      };
      ctx.acts.op = el => put(el.dataset.o);
      ctx.acts.slot = el => { if (lock) return; active = +el.dataset.i; fill[active] = null; draw(); };
      ctx.keys = e => {
        const m = { '+': '+', '-': '−', '*': '×', 'x': '×', 'X': '×', '/': '÷' }[e.key];
        if (m) { put(m); return true; }
        if (e.key === 'Backspace' && !lock) {
          let k = -1; fill.forEach((f, i) => { if (f) k = i; });
          if (k >= 0) { fill[k] = null; active = k; draw(); }
          return true;
        }
        return false;
      };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'target', name: 'Target 24', tag: 'Logic', color: '#4da3ff', icon: 'target', unit: 'solved',
    blurb: 'Use every number once to make the target.',
    modes: ['3 numbers, small target · 2 minutes', '4 numbers, make 24 · 3 minutes', '4 bigger numbers, make 24 · 3 minutes', '5 numbers, big target · 4 minutes'],
    start(ctx) {
      const secs = [120, 180, 180, 240][ctx.d];
      let solved = 0, skipped = 0, hints = 0, P = null, slots = [], hist = [], selA = null, op = null, lock = false;
      const cd = ctx.countdown(secs, () => ctx.end({ score: solved, answered: solved + skipped, correct: solved, stats: [['Solved', solved], ['Skipped', skipped], ['Hints', hints]] }));
      const show = v => String(v).replace('-', '−');
      const draw = msg => {
        ctx.stage.innerHTML = `<div class="t24">
          <div class="t24-target"><small>Make</small><b>${P.target}</b></div>
          <div class="t24-tiles fit">${slots.map((v, i) => v === null ? '<span class="tile24 gone"></span>' : `<button class="tile24 ${selA === i ? 'sel' : ''}" data-act="tile" data-i="${i}">${show(v)}</button>`).join('')}</div>
          <div class="t24-ops">${['+', '−', '×', '÷'].map(o => `<button class="op24 ${op === o ? 'sel' : ''}" data-act="op" data-o="${o}">${o}</button>`).join('')}</div>
          <div class="t24-tools"><button class="btn ghost sm" data-act="undo">${icon('undo', 16)} Undo</button>${hintBtn().replace('btn ghost', 'btn ghost sm')}<button class="btn ghost sm" data-act="skip">${icon('skip', 16)} Skip</button></div>
          <div class="qcap">${msg || 'Pick a number, a sign, then another number.'}</div></div>`;
      };
      const restart = () => { slots = P.nums.slice(); hist = []; selA = null; op = null; lock = false; draw(); };
      const fresh = () => { P = ctx.make(() => make24(ctx.d)); restart(); };
      const setOp = o => {
        if (lock) return;
        if (selA === null) { draw('Pick a number first.'); return; }
        op = op === o ? null : o; sfx('key'); draw();
      };
      const undo = () => { if (lock || !hist.length) return; slots = hist.pop(); selA = null; op = null; draw(); };
      ctx.acts.tile = el => {
        const i = +el.dataset.i;
        if (lock || slots[i] === null) return;
        if (selA === null || op === null) { selA = i; sfx('key'); draw(); return; }
        if (i === selA) { op = null; draw(); return; }
        const a = slots[selA], b = slots[i];
        if (op === '÷' && (b === 0 || a % b !== 0)) { sfx('bad'); draw(`${show(a)} ÷ ${show(b)} is not a whole number.`); return; }
        const v = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
        put(selA, i, v);
      };
      /* two tiles become one */
      const put = (from, to, v, msg) => {
        hist.push(slots.slice());
        slots[from] = null; slots[to] = v; selA = to; op = null; sfx('pop');
        const left = slots.filter(x => x !== null);
        if (left.length > 1) { draw(msg); return; }
        lock = true; selA = null;
        if (left[0] === P.target) {
          solved++; ctx.hud({ score: solved }); sfx('ok'); draw('Solved!');
          $('.tile24:not(.gone)', ctx.stage).classList.add('ok');
          ctx.later(fresh, 850);
        } else {
          sfx('bad'); draw(`${show(left[0])} is not ${P.target}. Try again.`);
          $('.tile24:not(.gone)', ctx.stage).classList.add('bad', 'shake');
          ctx.later(restart, 1200);
        }
      };
      ctx.keep = { get: () => [slots, hist], set: x => { [slots, hist] = x; selA = null; op = null; draw(); } };
      ctx.acts.op = el => setOp(el.dataset.o);
      ctx.acts.undo = undo;
      /* a hint does one step that still leads to the target */
      ctx.acts.hint = () => {
        if (lock) return;
        const w = next24(slots, P.target); if (!w) { sfx('bad'); draw('This way does not lead there. <b>Undo</b> a step.'); return; }
        hints++; cd.add(-HINT_COST);
        put(w.i, w.j, w.v, `<b>${show(slots[w.i])} ${w.op} ${show(slots[w.j])} = ${show(w.v)}</b> is a good step. Go on from there.`);
      };
      ctx.acts.skip = () => {
        if (lock) return;
        lock = true; skipped++; selA = null; op = null;
        draw(`One way: <b>${solve24(P.nums, P.target) || '?'} = ${P.target}</b>`);
        ctx.later(fresh, 3000);
      };
      ctx.keys = e => {
        const m = { '+': '+', '-': '−', '*': '×', 'x': '×', 'X': '×', '/': '÷' }[e.key];
        if (m) { setOp(m); return true; }
        if (e.key === 'Backspace') { undo(); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'pyramid', name: 'Pyramid', tag: 'Logic', color: '#ff7a66', icon: 'pyramid', unit: 'solved',
    blurb: 'Each brick is the sum of the two bricks under it.',
    modes: ['3 rows · 3 minutes', '4 rows · 3 minutes', '5 rows · 4 minutes', '4 rows, you must think ahead · 5 minutes'],
    start(ctx) {
      const secs = [180, 180, 240, 300][ctx.d];
      let solved = 0, P = null, vals = {}, active = -1, hints = 0, lock = false;
      const cd = ctx.countdown(secs, () => ctx.end({ score: solved, answered: solved, correct: solved, stats: [['Pyramids solved', solved], ['Hints', hints]] }));
      ctx.acts.hint = () => {
        if (lock) return;
        const w = pyrWhy(P, vals); if (!w) return;
        hints++; cd.add(-HINT_COST); vals[w.c] = String(P.vals[w.c]); active = w.c; sfx('pop');
        if (allRight()) return win();
        const e = blanks().find(c => !vals[c]); if (e !== undefined) active = e;
        draw(); const at = c => $$('.brick', ctx.stage)[c]; tell(ctx, w.say, [at(w.c)], w.look.map(at));
      };
      const pad = ctx.pad({ raw: true });
      const blanks = () => [...Array(P.vals.length).keys()].filter(c => !P.given.has(c));
      const draw = wrong => {
        let h = `<div class="pyr fit n${P.n}">`;
        for (let r = 0; r < P.n; r++) {
          h += '<div class="pyr-row">';
          for (let i = 0; i <= r; i++) {
            const c = pyrIdx(r, i);
            h += P.given.has(c) ? `<span class="brick given">${P.vals[c]}</span>`
              : `<button class="brick ${c === active ? 'cur' : ''} ${wrong && wrong.has(c) ? 'bad' : ''} ${vals[c] ? 'full' : ''}" data-act="brick" data-c="${c}">${vals[c] || ''}</button>`;
          }
          h += '</div>';
        }
        ctx.stage.innerHTML = h + `</div><div class="qcap">${wrong ? 'The red bricks are wrong.' : 'Each brick = the two bricks under it, added.'}</div><button class="skip" data-act="hint" tabindex="-1">${CLOCK === 'none' ? 'Show me one' : `Show me one <small>${CLOCK === 'up' ? '+' : '−'}${HINT_COST} s</small>`}</button>`;
      };
      const fresh = () => { untell(ctx); P = ctx.make(() => makePyramid(ctx.d)); vals = {}; active = blanks()[0]; lock = false; draw(); };
      const move = dir => { const b = blanks(), k = b.indexOf(active); active = b[(k + dir + b.length) % b.length]; draw(); };
      const allRight = () => blanks().every(c => vals[c] && +vals[c] === P.vals[c]);
      const win = () => {
        lock = true; solved++; ctx.hud({ score: solved }); sfx('ok'); active = -1; draw();
        $('.pyr', ctx.stage).classList.add('ok');
        ctx.later(fresh, 950);
      };
      pad.onKey = k => {
        if (lock) return;
        const b = blanks();
        if (k === 'enter') {
          if (b.every(c => vals[c])) {
            if (allRight()) return win();
            sfx('bad'); draw(new Set(b.filter(c => +vals[c] !== P.vals[c])));
          } else {
            const at = b.indexOf(active);
            for (let j = 1; j <= b.length; j++) { const c = b[(at + j) % b.length]; if (!vals[c]) { active = c; break; } }
            draw();
          }
          return;
        }
        if (active < 0) return;
        if (k === 'back') { vals[active] = (vals[active] || '').slice(0, -1); draw(); return; }
        if (k === '.' || (vals[active] || '').length >= 4) return;
        vals[active] = (vals[active] || '') + k; sfx('key');
        if (allRight()) return win();
        draw();
      };
      ctx.keep = { get: () => vals, set: x => { vals = x; const e = blanks().find(c => !vals[c]); active = e === undefined ? blanks()[0] : e; draw(); } };
      ctx.acts.brick = el => { if (lock) return; active = +el.dataset.c; draw(); };
      ctx.keys = e => {
        if (lock) return false;
        if (e.key === 'Tab' || e.key === 'ArrowRight' || e.key === 'ArrowDown') { move(e.shiftKey ? -1 : 1); return true; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { move(-1); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
];
