'use strict';
/* The five games of 3.2: Darts, Make 21, Sum Path, Bridges and Pipes. First their rules (no screen code, so they can be tested alone), then how they play. */

/* ---------- Darts: three darts land on the board. Take them away from what is left, down to exactly 0 ---------- */
const DART_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];      // the numbers around a real board, clockwise from the top
const DART_CFG = [
  { start: 101, n: 2, mul: [1], lo: 1, secs: 90 },
  { start: 201, n: 3, mul: [1, 1, 2], lo: 1, secs: 120 },
  { start: 301, n: 3, mul: [1, 2, 3], lo: 5, bull: 0.06, secs: 120 },
  { start: 501, n: 3, mul: [1, 2, 3, 3], lo: 10, bull: 0.08, secs: 150 },
];
const DART_COST = 5;
const dartV = x => x.s * x.m, dartSum = l => l.reduce((a, x) => a + dartV(x), 0);
const dartOne = cfg => cfg.bull && Math.random() < cfg.bull ? { s: 25, m: R(1, 2) } : { s: R(cfg.lo, 20), m: pick(cfg.mul) };
/* a throw that ends the leg: the last dart takes exactly what is left */
function dartFinish(cfg, left) {
  for (let t = 0; t < 300; t++) {
    const l = seqTo(cfg.n - 1).map(() => dartOne(cfg)), rest = left - dartSum(l), opts = [];
    if (rest < 1) continue;
    for (const m of new Set(cfg.mul)) if (rest % m === 0 && rest / m <= 20) opts.push({ s: rest / m, m });
    if (cfg.bull && (rest === 25 || rest === 50)) opts.push({ s: 25, m: rest / 25 });
    if (opts.length) return [...l, pick(opts)];
  }
  return null;
}
/* plain single numbers that make exactly what is left */
function dartSplit(n, left) {
  if (left < n || left > 20 * n) return null;
  const l = []; let rest = left;
  for (let k = n - 1; k >= 0; k--) { const v = k ? R(Math.max(1, rest - 20 * k), Math.min(20, rest - k)) : rest; l.push({ s: v, m: 1 }); rest -= v; }
  return l;
}
/* one whole leg: the throws that take the start number down to 0 */
function makeDartLeg(d, last) {
  const cfg = DART_CFG[d], top = cfg.n * 20 * Math.max(...cfg.mul);
  for (;;) {
    let left = cfg.start, bad = false; const throws = [];
    while (left > 0 && !bad) {
      let l = left <= top * 0.7 ? dartFinish(cfg, left) : null;
      if (!l) { l = tryGen(() => seqTo(cfg.n).map(() => dartOne(cfg)), x => left - dartSum(x) >= cfg.n, 60); if (left - dartSum(l) < cfg.n) l = dartSplit(cfg.n, left); }
      if (!l) { bad = true; break; }
      left -= dartSum(l);
      throws.push({ darts: l.map(x => ({ s: x.s, m: x.m, t: +(Math.random() * 0.7 - 0.35).toFixed(3), u: +(0.15 + Math.random() * 0.7).toFixed(3), inn: Math.random() < 0.4 })), sum: dartSum(l), left });
    }
    if (bad || throws.length < 3 || throws.length > 10) continue;
    if (last && last.throws[0].sum === throws[0].sum) continue;
    return { start: cfg.start, throws };
  }
}
/* where a dart sticks in a board of 200 × 200 */
function dartXY(x) {
  x = { t: 0, u: 0.5, ...x };                                                       // a dart with no place of its own (in a lesson) sits in the middle of its field
  if (x.s === 25) { const r = x.m === 2 ? 2.2 * x.u : 6.6 + 3.6 * x.u, a = x.t * 9; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)]; }
  const a = (DART_ORDER.indexOf(x.s) * 18 + x.t * 18) * Math.PI / 180, r = x.m === 3 ? 42.5 + 5 * x.u : x.m === 2 ? 70.5 + 7 * x.u : x.inn ? 17 + 20 * x.u : 53 + 13 * x.u;
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
}
const dartWhy = (th, before) => `${th.darts.map(dartV).join(' + ')} = <b>${th.sum}</b>. Then ${before} − ${th.sum} = <b>${th.left}</b>.`;
const dartChip = x => `<span class="dart-c m${x.m}"><b>${x.s}</b>${x.m > 1 ? `<i>× ${x.m}</i>` : ''}</span>`;
function dartBoard(darts = []) {
  const P = (r, a) => `${(100 + r * Math.sin(a * Math.PI / 180)).toFixed(2)} ${(100 - r * Math.cos(a * Math.PI / 180)).toFixed(2)}`;
  const ring = (r0, r1, i, cls) => `<path class="${cls}" d="M${P(r0, i * 18 - 9)}L${P(r1, i * 18 - 9)}A${r1} ${r1} 0 0 1 ${P(r1, i * 18 + 9)}L${P(r0, i * 18 + 9)}A${r0} ${r0} 0 0 0 ${P(r0, i * 18 - 9)}Z"/>`;
  return `<svg class="dart-b keep" viewBox="0 0 200 200" aria-hidden="true"><circle class="rim" cx="100" cy="100" r="98"/>${DART_ORDER.map((v, i) => {
    const k = i % 2 ? 'b' : 'a';
    return ring(11, 42, i, 's' + k) + ring(42, 48, i, 'r' + k) + ring(48, 70, i, 's' + k) + ring(70, 78, i, 'r' + k) + `<text x="${(100 + 88 * Math.sin(i * 18 * Math.PI / 180)).toFixed(1)}" y="${(100 - 88 * Math.cos(i * 18 * Math.PI / 180) + 3.6).toFixed(1)}">${v}</text>`;
  }).join('')}<circle class="rb" cx="100" cy="100" r="11"/><circle class="ra" cx="100" cy="100" r="4.6"/>${darts.map((x, i) => { const [cx, cy] = dartXY(x); return `<circle class="dart-m" style="animation-delay:${i * 150}ms" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.4"/>`; }).join('')}</svg>`;
}

/* ---------- Make 21: cards come one at a time. Put each on a column, and bring a column to exactly 21 ---------- */
const M21_CFG = [{ cols: 4, sums: true, next: true }, { cols: 4, sums: false, next: true }, { cols: 3, sums: false, next: true }, { cols: 3, sums: false, next: false }];
const M21_SECS = 120, M21_BIN = 5, M21_GOAL = 21;
/* like real playing cards: every third card or so is a 10 */
function makeDeck21(last) {
  for (;;) { const l = shuffle([...seqTo(9).flatMap(i => [i + 1, i + 1]), 10, 10, 10, 10, 10, 10]); if (!last || last.slice(0, 3).join() !== l.slice(0, 3).join()) return l; }
}
const m21Sum = l => l.reduce((a, b) => a + b, 0);
const m21Why = (l, v) => `${[...l, v].join(' + ')} = <b>${m21Sum(l) + v}</b>`;

/* ---------- Sum Path: a line from the start to the flag. The numbers it crosses must make the target ---------- */
const SPATH_CFG = [
  { n: 3, lo: 1, hi: 5, show: true, secs: 90 },
  { n: 4, lo: 1, hi: 9, show: true, secs: 150 },
  { n: 5, lo: 1, hi: 9, show: true, rare: 0.5, secs: 210 },
  { n: 5, lo: 2, hi: 12, show: false, rare: 0.5, secs: 300 },
];
/* every line from one square to another that uses no square twice */
function spathAll(n, from, to, f) {
  const used = Array(n * n).fill(false), p = [from]; used[from] = true;
  (function go(i) {
    if (i === to) { f(p); return; }
    for (const j of gridNext(i, n)) if (!used[j]) { used[j] = true; p.push(j); go(j); p.pop(); used[j] = false; }
  })(from);
}
const spathSum = (P, p) => p.reduce((a, i) => a + P.nums[i], 0);
const spathChain = (P, p) => p.every((v, i) => (!i || gridNext(p[i - 1], P.n).includes(v)) && p.indexOf(v) === i);
const spathDone = (P, p) => p.length > 1 && p[0] === P.from && p[p.length - 1] === P.to && spathChain(P, p) && spathSum(P, p) === P.target;
function makeSumPath(d, last) {
  const cfg = SPATH_CFG[d], n = cfg.n, far = (a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n);
  for (;;) {
    const nums = seqTo(n * n).map(() => R(cfg.lo, cfg.hi)), from = R(0, n * n - 1), to = pick(seqTo(n * n).filter(i => far(i, from) >= n - 1 + (n > 3 ? 1 : 0)));
    if (to === undefined) continue;                                                   // no square is far enough from this start
    const sums = new Map(); let all = 0;
    spathAll(n, from, to, p => { const s = p.reduce((a, i) => a + nums[i], 0), e = sums.get(s); all++; if (!e) sums.set(s, { s, c: 1, way: p.slice() }); else { e.c++; if (Math.random() * e.c < 1) e.way = p.slice(); } });
    let list = [...sums.values()].filter(e => e.way.length > far(from, to) + 1);       // never just the shortest way
    if (!list.length) continue;
    if (cfg.rare) { const sorted = list.slice().sort((a, b) => a.c - b.c), cut = sorted[Math.floor((sorted.length - 1) * cfg.rare)].c; list = list.filter(e => e.c <= cut); }
    else { const pool = []; list.forEach(e => { for (let k = 0; k < Math.min(e.c, 6); k++) pool.push(e); }); list = pool; }      // sums with more ways come a little more often
    const e = pick(list);
    if (last && last.target === e.s && last.from === from) continue;
    return { n, nums, from, to, target: e.s, way: e.way, ways: e.c, all, show: cfg.show };
  }
}
/* a whole right line that begins like this one, or null */
function spathFind(P, begin) {
  if (!begin.length || begin[0] !== P.from || !spathChain(P, begin)) return null;
  const used = Array(P.n * P.n).fill(false), p = begin.slice(); p.forEach(i => { used[i] = true; });
  let out = null;
  (function go(i, s) {
    if (out || s > P.target) return;
    if (i === P.to) { if (s === P.target) out = p.slice(); return; }
    for (const j of shuffle(gridNext(i, P.n))) if (!used[j] && !out) { used[j] = true; p.push(j); go(j, s + P.nums[j]); p.pop(); used[j] = false; }
  })(p[p.length - 1], spathSum(P, p));
  return out;
}

/* ---------- Bridges: every island gets as many bridges as its number says, and all islands hang together ---------- */
const BRIDGE_CFG = [{ n: 5, k: [5, 6], secs: 120 }, { n: 6, k: [7, 9], secs: 180 }, { n: 7, k: [10, 12], secs: 270 }, { n: 8, k: [13, 16], secs: 390 }];
/* the pairs of islands that see each other: [a, b, the squares between them, lies flat?] and which pairs cross */
function bridgePairs(n, at) {
  const who = new Map(at.map((c, i) => [c, i])), pairs = [];
  at.forEach((c, a) => {
    for (const [step, flat] of [[1, true], [n, false]]) {
      const between = [];
      for (let x = c + step; flat ? Math.floor(x / n) === Math.floor(c / n) : x < n * n; x += step) {
        if (who.has(x)) { if (between.length) pairs.push({ a, b: who.get(x), cells: between, flat }); break; }
        between.push(x);
      }
    }
  });
  pairs.forEach((p, k) => { p.cross = seqTo(pairs.length).filter(j => j !== k && pairs[j].flat !== p.flat && pairs[j].cells.some(c => p.cells.includes(c))); });
  return pairs;
}
const bridgeHas = (P, w, i) => P.pairs.reduce((a, p, k) => a + (p.a === i || p.b === i ? w[k] : 0), 0);
function bridgeJoined(P, w) {
  const seen = new Set([0]), todo = [0];
  while (todo.length) { const i = todo.pop(); P.pairs.forEach((p, k) => { if (!w[k]) return; const o = p.a === i ? p.b : p.b === i ? p.a : -1; if (o >= 0 && !seen.has(o)) { seen.add(o); todo.push(o); } }); }
  return seen.size === P.isl.length;
}
const bridgeFull = (P, w) => P.isl.every((x, i) => bridgeHas(P, w, i) === x.v);
const bridgeDone = (P, w) => bridgeFull(P, w) && bridgeJoined(P, w) && P.pairs.every((p, k) => !w[k] || p.cross.every(j => !w[j]));
/* how many answers a board has (stops at max) */
function bridgeCount(P, max = 2) {
  const { isl, pairs } = P, need = isl.map(x => x.v), cap = isl.map((_, i) => pairs.filter(p => p.a === i || p.b === i).length * 2), w = Array(pairs.length).fill(0);
  let count = 0, steps = 0;
  (function go(k) {
    if (count >= max || ++steps > 200000) return;
    if (k === pairs.length) { if (need.every(v => v === 0) && bridgeJoined(P, w)) count++; return; }
    const p = pairs[k]; cap[p.a] -= 2; cap[p.b] -= 2;
    for (let v = 0; v <= 2; v++) {
      if (v && (need[p.a] < v || need[p.b] < v || p.cross.some(j => j < k && w[j]))) break;
      need[p.a] -= v; need[p.b] -= v; w[k] = v;
      if (need[p.a] <= cap[p.a] && need[p.b] <= cap[p.b]) go(k + 1);
      need[p.a] += v; need[p.b] += v; w[k] = 0;
    }
    cap[p.a] += 2; cap[p.b] += 2;
  })(0);
  return steps > 200000 ? max : count;
}
function bridgeGrow(n, want) {
  const occ = Array(n * n).fill(0), at = [R(0, n * n - 1)], links = []; occ[at[0]] = 1;        // 1 island, 2 bridge
  const row = i => Math.floor(i / n), near = i => gridNext(i, n).some(j => occ[j] === 1);
  for (let guard = 0; at.length < want && guard < 400; guard++) {
    const a = R(0, at.length - 1), step = pick([1, -1, n, -n]), run = [];
    for (let x = at[a] + step; x >= 0 && x < n * n && (Math.abs(step) > 1 || row(x) === row(at[a])) && !occ[x]; x += step) run.push(x);
    const ends = run.filter((x, k) => k >= 1 && !near(x));
    if (!ends.length) continue;
    const to = Math.random() < 0.6 ? ends[0] : pick(ends), k = run.indexOf(to);
    occ[to] = 1; run.slice(0, k).forEach(x => { occ[x] = 2; }); at.push(to); links.push([a, at.length - 1, R(1, 2)]);
  }
  if (at.length < want) return null;
  /* a few more bridges between islands that see each other: they make rings */
  const order = at.map((c, i) => [c, i]).sort((x, y) => x[0] - y[0]), isl = order.map(([c]) => c), newI = new Map(order.map(([, i], k) => [i, k]));
  const pairs = bridgePairs(n, isl), w = Array(pairs.length).fill(0);
  const find = (a, b) => pairs.findIndex(p => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  for (const [a, b, v] of links) { const k = find(newI.get(a), newI.get(b)); if (k < 0) return null; w[k] = v; }
  pairs.forEach((p, k) => { if (!w[k] && p.cells.every(c => !occ[c]) && Math.random() < 0.4) { w[k] = R(1, 2); p.cells.forEach(c => { occ[c] = 2; }); } });
  const P = { n, isl: isl.map(c => ({ i: c, v: 0 })), pairs };
  P.isl.forEach((x, i) => { x.v = bridgeHas(P, w, i); });
  P.sol = w;
  return P;
}
function makeBridges(d) {
  const cfg = BRIDGE_CFG[d];
  for (let t = 0; ; t++) {
    const P = bridgeGrow(cfg.n, R(cfg.k[0], cfg.k[1]));
    if (!P || P.isl.some(x => x.v > 8) || !bridgeDone(P, P.sol)) continue;
    if (bridgeCount(P) !== 1) continue;
    if (t < 60 && P.isl.filter(x => x.v === 1).length > P.isl.length / 2) continue;      // not too many easy ends
    return P;
  }
}
/* the next step a person can find: { k: which pair, v: how many bridges it gets, say, look: islands }. w = what is built */
function bridgeWhy(P, w) {
  const over = P.pairs.findIndex((p, k) => w[k] > P.sol[k]);
  if (over >= 0) return { k: over, v: P.sol[over], say: P.sol[over] ? 'There is one bridge too many here.' : 'No bridge belongs here.', look: [P.pairs[over].a, P.pairs[over].b] };
  const has = P.isl.map((_, i) => bridgeHas(P, w, i)), left = P.isl.map((x, i) => x.v - has[i]);
  const room = (k, i) => { const p = P.pairs[k], o = p.a === i ? p.b : p.a; return p.cross.some(j => w[j]) ? 0 : Math.min(2 - w[k], left[o]); };
  for (let i = 0; i < P.isl.length; i++) {
    if (left[i] <= 0) continue;
    const mine = seqTo(P.pairs.length).filter(k => P.pairs[k].a === i || P.pairs[k].b === i), rooms = mine.map(k => room(k, i)), total = rooms.reduce((a, b) => a + b, 0), open = rooms.filter(r => r > 0).length;
    for (let x = 0; x < mine.length; x++) {
      const must = left[i] - (total - rooms[x]); if (must <= 0) continue;
      const k = mine[x], v = P.isl[i].v;
      const say = open === 1 ? `The ${v} has only one way left. ${left[i] === v ? (v > 1 ? 'Both its bridges' : 'Its bridge') : 'What it still needs'} must go there.`
        : total === left[i] ? `The ${v} needs ${left[i]} more, and that is all its neighbors can take. So every way is full.`
          : `Even when the other ways of the ${v} are full, one bridge is still missing. It must go here.`;
      return { k, v: w[k] + 1, say, look: [i] };
    }
  }
  const k = P.pairs.findIndex((p, j) => w[j] < P.sol[j]);
  return k < 0 ? null : { k, v: w[k] + 1, say: 'All islands must hang together in the end. So a bridge goes here.', look: [P.pairs[k].a, P.pairs[k].b] };
}

/* ---------- Pipes: turn the pieces until the water from the tap reaches every piece. Sides: 1 up, 2 right, 4 down, 8 left ---------- */
const PIPE_CFG = [{ n: 4, secs: 90 }, { n: 5, secs: 150 }, { n: 6, secs: 240 }, { n: 7, secs: 360 }];
const PIPE_SIDES = [1, 2, 4, 8];
const pipeTurn = (m, k) => { k = ((k % 4) + 4) % 4; return ((m << k) | (m >> (4 - k))) & 15; };
const pipeBack = b => pipeTurn(b, 2);
const pipeNext = (i, b, n) => b === 1 ? (i >= n ? i - n : -1) : b === 4 ? (i < n * n - n ? i + n : -1) : b === 2 ? (i % n < n - 1 ? i + 1 : -1) : (i % n ? i - 1 : -1);
/* the pieces the water reaches, from the tap */
function pipeWet(n, m, src) {
  const wet = new Set([src]), todo = [src];
  while (todo.length) { const i = todo.pop(); for (const b of PIPE_SIDES) { const j = pipeNext(i, b, n); if (j >= 0 && (m[i] & b) && (m[j] & pipeBack(b)) && !wet.has(j)) { wet.add(j); todo.push(j); } } }
  return wet;
}
/* how many pieces the water has passed when it reaches a piece (the tap is 0) */
function pipeFar(n, m, src) {
  const far = new Map([[src, 0]]), todo = [src];
  for (let k = 0; k < todo.length; k++) { const i = todo[k]; for (const b of PIPE_SIDES) { const j = pipeNext(i, b, n); if (j >= 0 && (m[i] & b) && (m[j] & pipeBack(b)) && !far.has(j)) { far.set(j, far.get(i) + 1); todo.push(j); } } }
  return far;
}
/* what is still possible for every piece when no pipe may end at a wall or at a closed side. c = the ways each piece may still lie. false = nothing fits */
function pipePrune(n, c) {
  for (let ch = true; ch;) {
    ch = false;
    for (let i = 0; i < c.length; i++) for (const b of PIPE_SIDES) {
      const j = pipeNext(i, b, n), can = c[i].some(m => m & b), must = c[i].every(m => m & b);
      const jcan = j >= 0 && c[j].some(m => m & pipeBack(b)), jmust = j >= 0 && c[j].every(m => m & pipeBack(b));
      if (!jcan && can) { c[i] = c[i].filter(m => !(m & b)); ch = true; }
      if (jmust && !must) { c[i] = c[i].filter(m => m & b); ch = true; }
      if (!c[i].length) return false;
    }
  }
  return true;
}
const pipeWays = m => [...new Set([0, 1, 2, 3].map(k => pipeTurn(m, k)))];
function pipeCount(n, sol, src, max = 2) {
  let count = 0, steps = 0;
  (function go(c) {
    if (count >= max || ++steps > 20000 || !pipePrune(n, c)) return;
    let at = -1; c.forEach((l, i) => { if (l.length > 1 && (at < 0 || l.length < c[at].length)) at = i; });
    if (at < 0) { if (pipeWet(n, c.map(l => l[0]), src).size === n * n) count++; return; }
    for (const m of c[at]) { const x = c.map(l => l.slice()); x[at] = [m]; go(x); }
  })(sol.map(pipeWays));
  return steps > 20000 ? max : count;
}
function makePipes(d) {
  const n = PIPE_CFG[d].n, N = n * n;
  for (;;) {
    /* a tree that reaches every square, grown from a random one: mostly it goes on from the newest end, sometimes from an old one */
    const m = Array(N).fill(0), inT = new Set([R(0, N - 1)]), live = [...inT], deg = i => PIPE_SIDES.filter(b => m[i] & b).length;
    while (inT.size < N && live.length) {
      const k = Math.random() < 0.62 ? live.length - 1 : R(0, live.length - 1), i = live[k], opts = PIPE_SIDES.filter(b => { const j = pipeNext(i, b, n); return j >= 0 && !inT.has(j); });
      if (!opts.length || deg(i) >= 3) { live.splice(k, 1); continue; }
      const b = pick(opts), j = pipeNext(i, b, n); m[i] |= b; m[j] |= pipeBack(b); inT.add(j); live.push(j);
    }
    if (inT.size < N) continue;
    const src = pick(seqTo(N).filter(i => deg(i) > 1));
    if (pipeCount(n, m, src) !== 1) continue;
    const turn = m.map(v => { const ways = [1, 2, 3].filter(k => pipeTurn(v, k) !== v); return ways.length && Math.random() < 0.85 ? pick(ways) : 0; });
    if (turn.filter(Boolean).length < N * 0.6) continue;
    return { n, sol: m, src, turn };
  }
}
/* the next piece a person can be sure of: { i, say }. t = how often each piece was turned, fixed = the pieces that are known */
function pipeWhy(P, t, fixed) {
  const n = P.n, now = P.sol.map((m, i) => pipeTurn(m, t[i])), wrong = i => now[i] !== P.sol[i];
  const edge = P.sol.map((m, i) => pipeWays(m).filter(x => PIPE_SIDES.every(b => !(x & b) || pipeNext(i, b, n) >= 0)));
  const sure = seqTo(n * n).filter(i => wrong(i) && edge[i].length === 1);
  if (sure.length) return { i: pick(sure), say: 'This piece lies at the wall. No pipe may point at the wall, so only one way is left.' };
  /* pure logic: only the walls and the pinned pieces are known */
  const c = P.sol.map((m, i) => fixed.has(i) ? [m] : pipeWays(m));
  if (pipePrune(n, c)) { const next = seqTo(n * n).filter(i => wrong(i) && c[i].length === 1); if (next.length) return { i: pick(next), say: 'Only this way fits. Any other way, a pipe would end at a wall or at a closed side.' }; }
  const rest = seqTo(n * n).filter(wrong);
  return rest.length ? { i: pick(rest), say: 'This piece goes like this.' } : null;
}
/* one piece, drawn in a box of 10 × 10 */
function pipeSVG(m, tap) {
  const arm = { 1: 'M5 5V0', 2: 'M5 5H10', 4: 'M5 5V10', 8: 'M5 5H0' }, n = PIPE_SIDES.filter(b => m & b).length;
  return `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="${PIPE_SIDES.filter(b => m & b).map(b => arm[b]).join('')}"/>${tap ? '<circle class="tap" cx="5" cy="5" r="2.7"/>' : n === 1 ? '<circle class="cap" cx="5" cy="5" r="2"/>' : ''}</svg>`;
}

/* ==================== how they look ==================== */
const dartHTML = (left, th) => `<div class="dartw"><div class="dart-l"><small>Left</small><b>${left}</b></div><div class="dart-mid">${dartBoard(th.darts)}<div class="dart-t">${th.darts.map(dartChip).join('')}</div></div><div class="qcap">What is left after this throw?</div></div>`;
const m21Pile = (l, drop) => `<span class="m21-st">${l.map((v, k) => `<i${drop && k === l.length - 1 ? ' class="in"' : ''}>${v}</i>`).join('')}</span>`;
const m21HTML = (cfg, cols, card, next, flag, note, just = -1) => `<div class="m21w"><div class="m21-top"><div class="m21-now"><small>Your card</small><b class="m21-card">${card}</b></div>${next ? `<div class="m21-nx"><small>Next</small><b class="m21-card sm">${next}</b></div>` : ''}</div>
  <div class="m21-cols n${cfg.cols}">${cols.map((l, c) => { const f = flag && flag.c === c; return `<button class="m21-col ${f ? (flag.ok ? 'made' : 'bust') : ''}" data-act="col" data-i="${c}" tabindex="-1">${m21Pile(l, c === just)}<span class="m21-sum">${l.length && (cfg.sums || f) ? m21Sum(l) : ''}</span>${tx(`<kbd>${c + 1}</kbd>`, '')}</button>`; }).join('')}</div>
  <div class="m21-say">${note}</div><button class="btn ghost m21-bin" data-act="bin">${icon('x', 16)} Throw the card away <small>−${M21_BIN} s</small></button></div>`;
/* the board of Sum Path. p = a line to show, key(i) = the name of a square that can be tapped in a lesson */
function spathBoard(P, p, key, cls = '') {
  const n = P.n, mid = i => `${(i % n) * 10 + 5},${Math.floor(i / n) * 10 + 5}`;
  return `<div class="pboard spath-b ${cls}" style="--n:${n}">${P.nums.map((v, i) => { const cls = `spath-c ${i === P.from ? 'from' : ''} ${i === P.to ? 'to' : ''} ${p && p.includes(i) ? 'on' : ''} ${p && p[p.length - 1] === i ? 'head' : ''}`, k = key && key(i);
    return `<${k ? `button data-act="h" data-h="${k}" tabindex="-1"` : 'div'} class="${cls}"><b>${v}</b>${i === P.to ? icon('flag', 13, true) : ''}</${k ? 'button' : 'div'}>`; }).join('')}<svg viewBox="0 0 ${n * 10} ${n * 10}" class="kline">${p && p.length > 1 ? `<polyline points="${p.map(mid).join(' ')}"/>` : ''}</svg></div>`;
}
function bridgeSVG(P, w) {
  const n = P.n, xy = c => [(c % n) * 10 + 5, Math.floor(c / n) * 10 + 5];
  const lines = P.pairs.map((p, k) => {
    if (!w[k]) return '';
    const [x1, y1] = xy(P.isl[p.a].i), [x2, y2] = xy(P.isl[p.b].i), o = w[k] === 2 ? 1.15 : 0, dx = p.flat ? 0 : o, dy = p.flat ? o : 0;
    return `<g class="brg-l" data-k="${k}">${(o ? [-1, 1] : [0]).map(s => `<line pathLength="1" x1="${x1 + dx * s}" y1="${y1 + dy * s}" x2="${x2 + dx * s}" y2="${y2 + dy * s}"/>`).join('')}</g>`;
  }).join('');
  const isl = P.isl.map((x, i) => { const [cx, cy] = xy(x.i), has = bridgeHas(P, w, i); return `<g class="brg-i ${has === x.v ? 'full' : has > x.v ? 'over' : ''}" data-i="${i}"><circle cx="${cx}" cy="${cy}" r="3.9"/><text x="${cx}" y="${cy + 1.8}">${x.v}</text></g>`; }).join('');
  return `<svg viewBox="0 0 ${n * 10} ${n * 10}" aria-hidden="true">${lines}${isl}</svg>`;
}
/* the board of Pipes. turns = how often each piece is turned, wet = which have water (for a picture that stands still) */
const pipeBoard = (P, turns, wet) => `<div class="pipe-b" style="--n:${P.n}">${P.sol.map((m, i) => `<button class="pipe-c ${i === P.src ? 'src' : ''} ${wet && wet.has(i) ? 'wet' : ''}" data-act="pipe" data-i="${i}" tabindex="-1" style="--q:${turns ? turns[i] : 0}">${pipeSVG(m, i === P.src)}</button>`).join('')}</div>`;

GAMES.push(
  {
    id: 'darts', name: 'Darts', tag: 'Head sums', cat: 'num', color: '#ff6b5e', icon: 'dart', unit: 'right',
    blurb: 'Darts land on the board. Take them away from your number and bring it down to exactly 0.',
    modes: ['From 101 · 2 darts, plain numbers', 'From 201 · 3 darts, some count double', 'From 301 · doubles and triples', 'From 501 · big throws'],
    start(ctx) {
      const cfg = DART_CFG[ctx.d];
      let leg = null, ti = 0, left = 0, n = 0, tries = 0, legs = 0, busy = true;
      const pad = ctx.pad({ max: 3, dot: false });
      const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: n, answered: tries, correct: n, stats: [...secsLeftStats(n, tries), ['Rounds finished', legs]] }));
      const show = () => { ctx.stage.innerHTML = dartHTML(left, leg.throws[ti]); pad.clear(); pad.lock(false); pad.mark(null); busy = false; };
      const newLeg = () => { leg = ctx.make(() => makeDartLeg(ctx.d, leg)); ti = 0; left = leg.start; show(); };
      const goOn = () => { left = leg.throws[ti].left; ti++; if (ti >= leg.throws.length) newLeg(); else show(); };
      pad.onInput = v => {
        const th = leg.throws[ti]; if (busy || v !== String(th.left)) return;
        busy = true; n++; tries++; ctx.hud({ score: n }); pad.mark('ok');
        const out = th.left === 0, L = $('.dart-l b', ctx.stage); if (out) legs++;
        sfx(out ? 'win' : 'ok');
        if (L) { L.textContent = th.left; L.classList.add('new'); if (out && typeof floatUp === 'function' && L.getBoundingClientRect) { const r = L.getBoundingClientRect(); floatUp(`${icon('trophy', 15)}<b>Down to 0!</b>`, r.left + r.width / 2, r.top - 4, 'streak'); } }
        ctx.later(goOn, out ? 950 : 360);
      };
      pad.onEnter = v => {
        if (busy || v === '') return;
        const th = leg.throws[ti]; busy = true; tries++; sfx('bad'); pad.mark('bad'); pad.shake(); pad.lock(true); cd.add(-DART_COST); ctx.hud({ score: n });
        whyCard(ctx, cd, `<p class="yes">${icon('check', 16)}<span>${dartWhy(th, left)}</span></p>`, goOn);
      };
      ctx.hud({ score: 0, label: 'right' });
      newLeg();
    },
  },
  {
    id: 'make21', name: 'Make 21', tag: 'Head sums', cat: 'num', color: '#3ddc97', icon: 'cards', unit: 'made',
    blurb: 'Cards come one at a time. Put each on a pile and bring a pile to exactly 21. Never more.',
    modes: ['4 piles, the totals are shown', '4 piles, you add them yourself', '3 piles', '3 piles, and the next card is a secret'],
    start(ctx) {
      const cfg = M21_CFG[ctx.d];
      let deck = [], lastDeck = null, cols = seqTo(cfg.cols).map(() => []), made = 0, bust = 0, lives = 3, placed = 0, lock = false, over = false, flag = null, note = '', just = -1;
      const fill = () => { while (deck.length < 2) { lastDeck = ctx.make(() => makeDeck21(lastDeck)); deck = deck.concat(lastDeck); } };
      const finish = () => { if (over) return; over = true; ctx.end({ score: made, answered: made + bust, correct: made, stats: [['Piles of 21', made], ['Over 21', bust], ['Cards played', placed]] }); };
      const cd = ctx.countdown(M21_SECS, finish);
      const hud = () => ctx.hud({ lives, score: made, label: 'made' });
      const render = () => { fill(); ctx.stage.innerHTML = m21HTML(cfg, cols, deck[0], cfg.next ? deck[1] : null, flag, note, just); just = -1; };
      const put = c => {
        if (lock || over || !(c >= 0 && c < cfg.cols)) return;
        const card = deck.shift(), l = cols[c], s = m21Sum(l) + card; placed++; cols[c] = [...l, card]; just = c;
        if (s < M21_GOAL) { note = ''; flag = null; sfx('key'); render(); return; }
        lock = true; flag = { c, ok: s === M21_GOAL };
        if (flag.ok) { made++; note = `<b class="g">${m21Why(l, card)}</b>`; sfx('win'); } else { bust++; lives--; note = `<b class="r">${m21Why(l, card)}</b>. That is over 21.`; sfx('bad'); }
        hud(); render();
        ctx.later(() => { cols[c] = []; flag = null; lock = false; if (lives <= 0) { cd.stop(); finish(); return; } render(); }, s === M21_GOAL ? 560 : 1500);
      };
      ctx.acts.col = el => put(+el.dataset.i);
      ctx.acts.bin = () => { if (lock || over) return; deck.shift(); cd.add(-M21_BIN); note = ''; sfx('pop'); render(); };
      ctx.keys = e => { const i = '1234'.indexOf(e.key); if (e.key.length === 1 && i >= 0 && i < cfg.cols) { put(i); return true; } if (e.key === 'Backspace' || e.key === '0') { ctx.acts.bin(); return true; } return false; };
      hud(); render();
    },
  },
  {
    id: 'sumpath', name: 'Sum Path', tag: 'Numbers', cat: 'num', color: '#7c9cff', icon: 'steppath', unit: 'solved',
    blurb: 'Draw a line from the start to the flag. The numbers on your way must add up to the target.',
    modes: ['3 × 3 · 1½ minutes', '4 × 4 · 2½ minutes', '5 × 5 · 3½ minutes', '5 × 5, bigger numbers, and you add in your head · 5 minutes'],
    start(ctx) {
      const cfg = SPATH_CFG[ctx.d], N = cfg.n;
      let P = null, p = [], down = false;
      const head = () => p[p.length - 1], mid = i => `${(i % N) * 10 + 5},${Math.floor(i / N) * 10 + 5}`;
      const paint = () => {
        const s = spathSum(P, p), at = head() === P.to;
        $$('.spath-c', ctx.stage).forEach((el, i) => { el.classList.toggle('on', p.includes(i)); el.classList.toggle('head', i === head()); });
        $('.kline', ctx.stage).innerHTML = p.length > 1 ? `<polyline points="${p.map(mid).join(' ')}"/>` : '';
        $('#spcap').innerHTML = at && s !== P.target ? `<span class="r">Your line makes <b>${s}</b>. That is ${Math.abs(P.target - s)} too ${s < P.target ? 'little' : 'much'}.</span>`
          : P.show ? `Your line: <b class="${s > P.target ? 'r' : ''}">${s}</b> of <b>${P.target}</b>` : `Make <b>${P.target}</b>. Your line has ${p.length} square${p.length === 1 ? '' : 's'}. Add them in your head.`;
        if (spathDone(P, p)) { down = false; $('.spath-b', ctx.stage).classList.add('ok'); T.won(); }
      };
      /* one step of the line: back to a square it has, or on to a neighbor */
      const step = i => {
        if (T.lock || i < 0 || i >= N * N) return false;
        const k = p.indexOf(i);
        if (k >= 0) { if (k === p.length - 1) return true; p = p.slice(0, k + 1); untell(ctx); sfx('key'); paint(); return true; }
        if (head() === P.to || !gridNext(head(), N).includes(i)) return false;
        p = [...p, i]; untell(ctx); sfx(i === P.to ? 'pop' : 'key'); paint(); return true;
      };
      const drag = i => {
        if (i < 0 || T.lock) return;
        const h = head(); if (i === h) return;
        if (p.includes(i) || gridNext(h, N).includes(i)) { step(i); return; }
        const dr = Math.floor(i / N) - Math.floor(h / N), dc = i % N - h % N, s = dr ? Math.sign(dr) * N : Math.sign(dc);      // a fast finger skips squares
        if (dr && dc) return;
        for (let x = h + s; ; x += s) { if (!step(x) || x === i) break; }
      };
      const fresh = () => {
        untell(ctx);
        P = ctx.make(() => makeSumPath(ctx.d, P)); p = [P.from]; down = false;
        ctx.stage.innerHTML = `<div class="spath-t">Make <b>${P.target}</b></div>${spathBoard(P)}<div class="qcap" id="spcap"></div>${boardTools('hint', 'again', 'skip')}`;
        const b = $('.spath-b', ctx.stage), at = e => { const r = b.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
        b.onpointerdown = e => { if (T.lock) return; const i = at(e); if (i < 0) return; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ } down = true; drag(i); };
        b.onpointermove = e => { if (down) drag(at(e)); };
        b.onpointerup = b.onpointercancel = () => { down = false; };
        paint();
      };
      /* a hint draws the next two squares of a line that works */
      const hint = () => {
        for (let k = p.length; k >= 1; k--) {
          const way = spathFind(P, p.slice(0, k)); if (!way) continue;
          const back = k < p.length; p = way.slice(0, Math.min(way.length, k + 2)); paint();
          if (!T.lock) { const e = $$('.spath-c', ctx.stage); tell(ctx, back ? 'From there the line could not make the target. It goes on like this.' : 'One way goes on like this.', p.slice(k).map(i => e[i])); }
          return;
        }
      };
      ctx.keys = e => {
        if (e.key === 'Backspace') { if (p.length > 1) step(p[p.length - 2]); return true; }
        const d = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return false;
        const h = head(), j = h + d; if (j >= 0 && j < N * N && (Math.abs(d) > 1 || Math.floor(j / N) === Math.floor(h / N))) step(j);
        return true;
      };
      ctx.keep = { get: () => p, set: x => { p = x; paint(); } };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { p = [P.from]; paint(); } });
      fresh();
    },
  },
  {
    id: 'bridges', name: 'Bridges', tag: 'Logic', cat: 'logic', color: '#35d7e6', icon: 'bridge', unit: 'solved',
    blurb: 'Join the islands with bridges. Every island gets as many as its number says.',
    modes: ['5 × 5 · 2 minutes', '6 × 6 · 3 minutes', '7 × 7 · 4½ minutes', '8 × 8 · 6½ minutes'],
    start(ctx) {
      const cfg = BRIDGE_CFG[ctx.d], N = cfg.n;
      let P = null, w = [], from = null, note = '', last = -1, was = new Set();
      const paint = () => {
        const b = $('.brg', ctx.stage), fullNow = new Set(seqTo(P.isl.length).filter(i => bridgeHas(P, w, i) === P.isl[i].v)), full = fullNow.size;
        b.innerHTML = bridgeSVG(P, w);
        if (last >= 0) { const g = b.querySelector(`.brg-l[data-k="${last}"]`); if (g) g.classList.add('new'); }
        fullNow.forEach(i => { if (!was.has(i) && last >= 0) { const g = b.querySelector(`.brg-i[data-i="${i}"]`); if (g) g.classList.add('now'); } });
        was = fullNow; last = -1;
        $('#brgcap').innerHTML = note || (full === P.isl.length && !bridgeJoined(P, w) ? 'All numbers fit, but the islands are in two groups. They must all hang together.' : `<b>${full}</b> of ${P.isl.length} islands are full`);
        note = '';
        if (bridgeDone(P, w)) { b.classList.add('ok'); T.won(); }
      };
      /* none, one bridge, two bridges, none … */
      const cycle = k => {
        untell(ctx);
        if (!w[k] && P.pairs[k].cross.some(j => w[j])) { const b = $('.brg', ctx.stage); sfx('bad'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); note = '<span class="r">Bridges must not cross.</span>'; paint(); return; }
        w[k] = (w[k] + 1) % 3; sfx(w[k] ? 'key' : 'pop'); last = k; paint();
      };
      const fresh = () => {
        untell(ctx);
        P = ctx.make(() => makeBridges(ctx.d)); w = P.pairs.map(() => 0); from = null; note = '';
        ctx.stage.innerHTML = `<div class="brg" style="--n:${N}"></div><div class="qcap" id="brgcap"></div>${boardTools('hint', 'again', 'skip')}`;
        const b = $('.brg', ctx.stage), pos = e => { const r = b.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width * N, fy = (e.clientY - r.top) / r.height * N, x = Math.floor(fx), y = Math.floor(fy); return x < 0 || y < 0 || x >= N || y >= N ? null : { c: y * N + x, fx, fy, dx: fx - x - 0.5, dy: fy - y - 0.5 }; };
        b.onpointerdown = e => {
          if (T.lock) return;
          const q = pos(e); if (!q) return;
          const i = P.isl.findIndex(x => x.i === q.c);
          if (i >= 0) { from = { i, fx: q.fx, fy: q.fy }; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ } return; }
          /* a tap between two islands. Where two ways meet, the nearer line counts, or the one that has a bridge */
          const ks = seqTo(P.pairs.length).filter(k => P.pairs[k].cells.includes(q.c)); if (!ks.length) return;
          const built = ks.filter(k => w[k]);
          cycle(ks.length === 1 ? ks[0] : built.length === 1 ? built[0] : ks.find(k => P.pairs[k].flat === (Math.abs(q.dy) < Math.abs(q.dx))));
        };
        /* a drag from an island towards a neighbor */
        b.onpointermove = e => {
          if (!from || T.lock) return;
          const r = b.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width * N - from.fx, dy = (e.clientY - r.top) / r.height * N - from.fy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.55) return;
          const flat = Math.abs(dx) > Math.abs(dy), on = (flat ? dx : dy) > 0, k = P.pairs.findIndex(p => p.flat === flat && (on ? p.a : p.b) === from.i);
          from = null; if (k >= 0) cycle(k);
        };
        b.onpointerup = b.onpointercancel = () => { from = null; };
        paint();
      };
      const hint = () => {
        const h = bridgeWhy(P, w); if (!h) return;
        w[h.k] = h.v; paint();
        if (!T.lock) { const b = $('.brg', ctx.stage); tell(ctx, h.say, [$(`.brg-l[data-k="${h.k}"]`, b)], h.look.map(i => $(`.brg-i[data-i="${i}"]`, b))); }
      };
      ctx.keep = { get: () => w, set: x => { w = x; paint(); } };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { w = P.pairs.map(() => 0); paint(); } });
      fresh();
    },
  },
  {
    id: 'pipes', name: 'Pipes', tag: 'Logic', cat: 'logic', color: '#4da3ff', icon: 'pipe', unit: 'solved',
    blurb: 'Turn the pieces until the water from the tap reaches every pipe.',
    modes: ['4 × 4 · 1½ minutes', '5 × 5 · 2½ minutes', '6 × 6 · 4 minutes', '7 × 7 · 6 minutes'],
    start(ctx) {
      const cfg = PIPE_CFG[ctx.d], N = cfg.n;
      let P = null, t = [], ang = [], fixed = new Set();
      const paint = () => {
        const far = pipeFar(N, P.sol.map((m, i) => pipeTurn(m, t[i])), P.src), wet = new Set(far.keys()), els = $$('.pipe-c', ctx.stage);
        const fresh1 = [...wet].filter(i => !els[i].classList.contains('wet')), base = fresh1.length ? Math.min(...fresh1.map(i => far.get(i))) : 0;      // the water runs on from the first new piece
        els.forEach((el, i) => { el.style.setProperty('--d', wet.has(i) && fresh1.includes(i) ? Math.min(16, far.get(i) - base) : 0); el.classList.toggle('wet', wet.has(i)); el.classList.toggle('pin', fixed.has(i)); el.style.setProperty('--q', ang[i]); });
        $('#pipecap').innerHTML = `<b>${wet.size}</b> of ${N * N} pieces have water`;
        if (wet.size === N * N) { $('.pipe-b', ctx.stage).classList.add('ok'); T.won(); }
      };
      const fresh = () => {
        untell(ctx);
        P = ctx.make(() => makePipes(ctx.d)); t = P.turn.slice(); ang = t.slice(); fixed = new Set();
        ctx.stage.innerHTML = `${pipeBoard(P, t)}<div class="qcap" id="pipecap"></div>${boardTools('hint', 'again', 'skip')}`;
        paint();
      };
      ctx.acts.pipe = el => {
        const i = +el.dataset.i; if (T.lock || !(i >= 0 && i < N * N)) return;
        untell(ctx);
        if (fixed.has(i)) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
        t[i] = (t[i] + 1) % 4; ang[i]++; sfx('key'); paint();
      };
      /* a hint turns one piece the right way and pins it there */
      const hint = () => {
        const h = pipeWhy(P, t, fixed); if (!h) return;
        ang[h.i] += (4 - t[h.i]) % 4; t[h.i] = 0; fixed.add(h.i); paint();
        if (!T.lock) tell(ctx, h.say, [$$('.pipe-c', ctx.stage)[h.i]]);
      };
      ctx.keep = { get: () => [t, [...fixed]], set: x => { t = x[0]; ang = t.slice(); fixed = new Set(x[1]); paint(); } };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { t = P.turn.slice(); ang = ang.map((a, i) => a + ((t[i] - a) % 4 + 4) % 4); fixed = new Set(); paint(); } });
      fresh();
    },
  },
);

/* the games that came with 3.2: the games page shows them first, before the ones of 3.0 */
const FIVE_GAMES = ['darts', 'make21', 'sumpath', 'bridges', 'pipes'];
Object.assign(GOALS, {
  darts:   [[5, 9, 13], [4, 7, 10], [3, 6, 9], [3, 5, 8]],
  make21:  [[3, 5, 8], [3, 5, 7], [2, 4, 6], [2, 3, 5]],
  sumpath: [[3, 6, 9], [2, 4, 7], [2, 4, 6], [1, 3, 5]],
  bridges: [[2, 4, 6], [1, 3, 5], [1, 2, 4], [1, 2, 3]],
  pipes:   [[2, 4, 6], [2, 3, 5], [1, 2, 4], [1, 2, 3]],
});
