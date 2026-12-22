'use strict';
/* Nine more games. Top part = pure logic (testable), bottom part = how each game plays. */

const seqTo = n => Array.from({ length: n }, (_, i) => i);
/* the cells left, right, above and below cell i on a board of n columns */
const gridNext = (i, n, m = n) => { const r = Math.floor(i / n), c = i % n, o = []; if (r > 0) o.push(i - n); if (r < m - 1) o.push(i + n); if (c > 0) o.push(i - 1); if (c < n - 1) o.push(i + 1); return o; };

/* ---------- Merge (the 2048 game) ---------- */
const MERGE_CFG = [{ n: 5 }, { n: 4 }, { n: 4, stone: true }, { n: 3 }];
/* slides one row to the left. cells: 0 = empty, -1 = a stone that never moves.
   Gives the new row, the points, and for each old place where it went (moves) */
function mergeRow(row) {
  const out = row.map(v => v === -1 ? -1 : 0), moves = row.map(() => -1), merged = row.map(() => false);
  let pts = 0, wall = 0;                                            // wall = first place a tile may still slide to
  for (let i = 0; i < row.length; i++) {
    const v = row[i];
    if (v === -1) { wall = i + 1; continue; }
    if (!v) continue;
    let p = i;
    while (p > wall && out[p - 1] === 0) p--;
    if (p > wall && out[p - 1] === v && !merged[p - 1]) { out[p - 1] = v * 2; merged[p - 1] = true; pts += v * 2; moves[i] = p - 1; }
    else { out[p] = v; moves[i] = p; }
  }
  return { out, pts, moves };
}
/* dir: 0 left, 1 up, 2 right, 3 down */
function mergeMove(g, n, dir) {
  const to = Array(n * n).fill(-1), next = Array(n * n).fill(0);
  let pts = 0;
  for (let k = 0; k < n; k++) {
    const line = seqTo(n).map(j => dir === 0 ? k * n + j : dir === 2 ? k * n + n - 1 - j : dir === 1 ? j * n + k : (n - 1 - j) * n + k);
    const r = mergeRow(line.map(i => g[i]));
    pts += r.pts;
    r.out.forEach((v, j) => { next[line[j]] = v; });
    r.moves.forEach((p, j) => { if (p >= 0) to[line[j]] = line[p]; });
  }
  return { grid: next, pts, to, moved: next.some((v, i) => v !== g[i]) };
}
const mergeStuck = (g, n) => ![0, 1, 2, 3].some(d => mergeMove(g, n, d).moved);
const mergeAdd = g => { const free = seqTo(g.length).filter(i => g[i] === 0); if (!free.length) return -1; const i = pick(free); g[i] = Math.random() < 0.9 ? 2 : 4; return i; };

/* ---------- Pairs ---------- */
const PAIR_PICS = ['star', 'heart', 'bolt', 'flame', 'eye', 'key', 'drop', 'trophy', 'flag', 'bulb'];
const PAIR_COLS = ['#ffd166', '#ff5d8f', '#4da3ff', '#ff9340', '#35d7e6', '#b07cff', '#3ddc97', '#ffb84d', '#ff7a66', '#d7dcf5'];
const PAIRS_CFG = [{ pairs: 6, cols: 4, pcols: 3 }, { pairs: 8, cols: 4, pcols: 4 }, { pairs: 8, cols: 4, pcols: 4, sums: 1 }, { pairs: 10, cols: 5, pcols: 4, sums: 2 }];
/* cards = [{ k: which pair, html }] */
function makePairs(d) {
  const cfg = PAIRS_CFG[d];
  if (!cfg.sums) return shuffle(shuffle(seqTo(10)).slice(0, cfg.pairs).flatMap(i => [0, 1].map(() => ({ k: i, pic: i }))));
  const used = new Set(), cards = [];
  while (cards.length < cfg.pairs * 2) {
    const a = R(3, 9), b = R(3, 9), v = a * b;
    if (used.has(v)) continue;
    used.add(v);
    const x = R(6, Math.max(7, v - 3)), y = R(4, 29);
    cards.push({ k: v, t: `${a} × ${b}` }, { k: v, t: cfg.sums === 1 ? `${v}` : v > 14 && Math.random() < 0.6 ? `${x} + ${v - x}` : `${v + y} − ${y}` });
  }
  return shuffle(cards);
}

/* ---------- Echo (n-back) ---------- */
const ECHO_CFG = [{ back: 1, len: 20, ms: 2100 }, { back: 2, len: 22, ms: 2300 }, { back: 3, len: 24, ms: 2400 }, { back: 2, len: 24, ms: 2800, dual: true }];
/* a list of places (0-8) in which about a third repeat the one `back` steps ago */
function makeEcho(len, back) {
  const want = Math.round((len - back) * 0.32), hits = new Set(shuffle(seqTo(len - back).map(i => i + back)).slice(0, want)), s = [];
  for (let i = 0; i < len; i++) {
    if (hits.has(i)) { s.push(s[i - back]); continue; }
    let v; do { v = R(0, 8); } while (i >= back && v === s[i - back]);
    s.push(v);
  }
  return { s, hits };
}
const echoScore = (hits, wrong, all) => Math.max(0, Math.round((hits - wrong) / all * 100));

/* ---------- One Line ---------- */
const LINE1_CFG = [{ n: 4, k: 4, secs: 90 }, { n: 5, k: 6, secs: 120 }, { n: 6, k: 7, secs: 180 }, { n: 7, k: 8, secs: 240 }];
/* a random line through every cell: starts as a snake, then its ends are bent over and over */
function makePath(n, from, turns = n * n * 12) {
  let p = from || [];
  if (!from) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) p.push(r * n + (r % 2 ? n - 1 - c : c));
  for (let t = 0; t < turns; t++) {
    if (Math.random() < 0.5) p.reverse();
    const end = p[p.length - 1], to = pick(gridNext(end, n).filter(x => x !== p[p.length - 2])), i = p.indexOf(to);
    p = [...p.slice(0, i + 1), ...p.slice(i + 1).reverse()];
  }
  return p;
}
function makeLine(d) {
  const { n, k } = LINE1_CFG[d], path = makePath(n), nums = {};
  const inner = shuffle(seqTo(n * n - 2).map(i => i + 1)).slice(0, k - 2).sort((a, b) => a - b);
  [0, ...inner, n * n - 1].forEach((at, i) => { nums[path[at]] = i + 1; });
  return { n, k, path, nums };
}
/* is this line allowed so far? (starts at 1, neighbours only, numbers in order, the last number last) */
function lineOK(L, p) {
  let next = 1;
  for (let i = 0; i < p.length; i++) {
    if (i && !gridNext(p[i - 1], L.n).includes(p[i])) return false;
    if (p.indexOf(p[i]) !== i) return false;
    const v = L.nums[p[i]];
    if (i === 0 && v !== 1) return false;
    if (v) { if (v !== next) return false; next++; if (v === L.k && i !== L.n * L.n - 1) return false; }
  }
  return true;
}
const lineDone = (L, p) => p.length === L.n * L.n && lineOK(L, p);

/* ---------- Pixels (nonogram) ---------- */
const PIX_CFG = [{ n: 5, fill: 0.66, secs: 120 }, { n: 5, fill: 0.52, secs: 120 }, { n: 7, fill: 0.58, secs: 240 }, { n: 8, fill: 0.56, secs: 360 }];
const pixClue = line => { const o = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { o.push(k); k = 0; } } if (k) o.push(k); return o.length ? o : [0]; };
const pixLines = (g, n) => ({ rows: seqTo(n).map(r => g.slice(r * n, r * n + n)), cols: seqTo(n).map(c => seqTo(n).map(r => g[r * n + c])) });
/* every way to lay a clue in a line of n */
function pixWays(clue, n) {
  if (clue[0] === 0) return [Array(n).fill(0)];
  const out = [], rec = (i, line) => {
    if (i === clue.length) { out.push([...line, ...Array(n - line.length).fill(0)]); return; }
    const rest = clue.slice(i).reduce((a, b) => a + b, 0) + clue.length - i - 1;
    for (let gap = 0; line.length + gap + rest <= n; gap++) rec(i + 1, [...line, ...Array(gap).fill(0), ...Array(clue[i]).fill(1), ...(i < clue.length - 1 ? [0] : [])]);
  };
  rec(0, []);
  return out;
}
/* true when it can be solved line by line, without a guess (so there is one answer only) */
function pixSolvable(rows, cols, n) {
  const g = Array(n * n).fill(-1), lines = [...rows.map((c, r) => [c, seqTo(n).map(i => r * n + i)]), ...cols.map((c, k) => [c, seqTo(n).map(i => i * n + k)])].map(([c, at]) => ({ at, ways: pixWays(c, n) }));
  for (let changed = true; changed;) {
    changed = false;
    for (const L of lines) {
      L.ways = L.ways.filter(w => w.every((v, i) => g[L.at[i]] === -1 || g[L.at[i]] === v));
      if (!L.ways.length) return false;
      L.at.forEach((at, i) => { if (g[at] === -1 && L.ways.every(w => w[i] === L.ways[0][i])) { g[at] = L.ways[0][i]; changed = true; } });
    }
  }
  return !g.includes(-1);
}
function makePix(d) {
  const { n, fill } = PIX_CFG[d];
  for (;;) {
    const mirror = Math.random() < 0.7;                              // the same left and right looks like a little creature
    const g = Array(n * n).fill(0);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) g[r * n + c] = mirror && c >= Math.ceil(n / 2) ? g[r * n + n - 1 - c] : +(Math.random() < fill);
    const { rows, cols } = pixLines(g, n), R1 = rows.map(pixClue), C1 = cols.map(pixClue);
    if ([...R1, ...C1].filter(c => c[0] === 0).length > 0 || [...R1, ...C1].filter(c => c[0] === n).length > (d === 0 ? 3 : 2)) continue;
    if (pixSolvable(R1, C1, n)) return { n, grid: g, rows: R1, cols: C1 };
  }
}

/* ---------- Shape Sums ---------- */
const SHAPES = [
  { name: 'circle', c: '#ff5d8f', d: '<circle cx="12" cy="12" r="9"/>' },
  { name: 'square', c: '#4da3ff', d: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/>' },
  { name: 'triangle', c: '#3ddc97', d: '<path d="M10.3 4.2a2 2 0 0 1 3.4 0l7.3 13a2 2 0 0 1-1.7 3H4.7a2 2 0 0 1-1.7-3z"/>' },
  { name: 'star', c: '#ffd166', d: '<path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z"/>' },
];
const shapeIc = (i, s = 34) => `<svg class="shic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${SHAPES[i].c}" role="img" aria-label="${SHAPES[i].name}">${SHAPES[i].d}</svg>`;
const SHAPE_CFG = [{ n: 2, max: 9, secs: 90 }, { n: 3, max: 12, secs: 100 }, { n: 3, max: 12, mul: true, both: true, secs: 120 }, { n: 4, max: 15, mul: true, both: true, secs: 150 }];
/* each row: { parts: [shape, sign, shape, ...], sum }. The rows are enough to find every shape. */
const rowValue = (parts, v) => { let t = v[parts[0]]; for (let i = 1; i < parts.length; i += 2) { const b = v[parts[i + 1]]; t = parts[i] === '+' ? t + b : parts[i] === '−' ? t - b : t * b; } return t; };
function makeShapeSum(d) {
  const cfg = SHAPE_CFG[d];
  for (;;) {
    const kinds = shuffle(seqTo(4)).slice(0, cfg.n), v = {}, rows = [];
    shuffle(seqTo(cfg.max - 1)).slice(0, cfg.n).forEach((x, i) => { v[kinds[i]] = x + 2; });
    let from = 1;
    if (cfg.both && Math.random() < 0.6) {                            // the first two shapes only come out together: a + b and a − b
      const [a, b] = v[kinds[0]] > v[kinds[1]] ? [kinds[0], kinds[1]] : [kinds[1], kinds[0]];
      rows.push([a, '+', b], [a, '−', b]); from = 2;
    } else rows.push(Math.random() < 0.5 ? [kinds[0], '+', kinds[0]] : [kinds[0], '+', kinds[0], '+', kinds[0]]);
    for (let i = from; i < cfg.n; i++) {
      const a = kinds[R(0, i - 1)], b = kinds[i];
      rows.push(cfg.mul && Math.random() < 0.45 ? [a, '×', b] : v[b] > v[a] + 1 && Math.random() < 0.35 ? [b, '−', a] : Math.random() < 0.5 ? [a, '+', b] : [b, '+', a]);
    }
    const last = kinds[cfg.n - 1], other = kinds[R(0, cfg.n - 2)];
    const ask = d === 0 ? (Math.random() < 0.5 ? [last] : [last, '+', last]) : d === 1 ? pick([[last], [last, '+', other]]) : pick([[last, '+', other], [last, '×', other], [last, '+', last, '+', other]]);
    const val = rowValue(ask, v);
    const same = r => r.filter((_, i) => i % 2 === 0).sort().join() + '|' + [...new Set(r.filter((_, i) => i % 2))].join();
    if (rows.some(r => rowValue(r, v) < 1 || rowValue(r, v) > 180) || val > 200 || rows.some(r => same(r) === same(ask))) continue;
    return { rows: rows.map(parts => ({ parts, sum: rowValue(parts, v) })), ask, a: val, values: v };
  }
}

/* ---------- Pour ---------- */
const POUR_COLS = ['#ff5468', '#4d9dff', '#35d98f', '#ffdb5c', '#b07cff', '#ff9340', '#35d7e6', '#ff9ad5', '#d7dcf5'];
const POUR_CFG = [{ c: 3, free: 2, secs: 120 }, { c: 5, free: 2, secs: 180 }, { c: 7, free: 2, secs: 240 }, { c: 9, free: 2, secs: 300 }];
const POUR_CAP = 4;
const pourTop = t => { if (!t.length) return 0; let k = 1; while (k < t.length && t[t.length - 1 - k] === t[t.length - 1]) k++; return k; };          // how many of the same color lie on top
const pourCan = (ts, a, b) => a !== b && ts[a].length > 0 && ts[b].length < POUR_CAP && (!ts[b].length || ts[b][ts[b].length - 1] === ts[a][ts[a].length - 1]);
function pourDo(ts, a, b) { const k = Math.min(pourTop(ts[a]), POUR_CAP - ts[b].length), n = ts.map(t => t.slice()); for (let i = 0; i < k; i++) n[b].push(n[a].pop()); return n; }
const pourDone = ts => ts.every(t => !t.length || (t.length === POUR_CAP && pourTop(t) === POUR_CAP));
/* looks for a way to the end; null when none was found within the limit */
function pourSolve(start, limit = 6000) {
  const seen = new Set(), key = ts => ts.map(t => t.join('')).sort().join('|');
  let left = limit;
  const go1 = (ts, path) => {
    if (pourDone(ts)) return path;
    const k = key(ts);
    if (seen.has(k) || left-- <= 0) return null;
    seen.add(k);
    const mv = [];
    for (let a = 0; a < ts.length; a++) {
      if (!ts[a].length || (ts[a].length === POUR_CAP && pourTop(ts[a]) === POUR_CAP)) continue;
      let empty = false;
      for (let b = 0; b < ts.length; b++) {
        if (!pourCan(ts, a, b)) continue;
        if (!ts[b].length) { if (empty || pourTop(ts[a]) === ts[a].length) continue; empty = true; }       // one empty tube is as good as another
        mv.push([ts[b].length ? (pourTop(ts[a]) <= POUR_CAP - ts[b].length ? 0 : 1) : 2, a, b]);
      }
    }
    mv.sort((x, y) => x[0] - y[0]);
    for (const [, a, b] of mv) { const r = go1(pourDo(ts, a, b), [...path, [a, b]]); if (r) return r; if (left <= 0) return null; }
    return null;
  };
  return go1(start, []);
}
function makePour(d) {
  const cfg = POUR_CFG[d];
  for (;;) {
    const all = shuffle(seqTo(cfg.c).flatMap(i => Array(POUR_CAP).fill(i))), ts = seqTo(cfg.c).map(i => all.slice(i * POUR_CAP, i * POUR_CAP + POUR_CAP));
    for (let i = 0; i < cfg.free; i++) ts.push([]);
    if (ts.some(t => t.length && pourTop(t) === POUR_CAP)) continue;
    const way = pourSolve(ts);
    if (way && way.length) return { tubes: ts, way };
  }
}

/* ---------- Cages (KenKen) ---------- */
const CAGE_CFG = [{ n: 3, ops: ['+'], size: 3, secs: 120 }, { n: 4, ops: ['+', '−'], size: 3, secs: 210 }, { n: 4, ops: ['+', '−', '×', '÷'], size: 3, secs: 240 }, { n: 5, ops: ['+', '−', '×', '÷'], size: 3, secs: 420 }];
const cageHolds = (op, target, vals) => {
  if (op === '') return vals[0] === target;
  if (op === '+') return vals.reduce((a, b) => a + b, 0) === target;
  if (op === '×') return vals.reduce((a, b) => a * b, 1) === target;
  const [a, b] = [Math.max(...vals), Math.min(...vals)];
  return op === '−' ? a - b === target : a / b === target;
};
/* counts the answers, no further than 2 */
function cagesCount(n, cages, max = 2) {
  const g = Array(n * n).fill(0), of1 = {}; let found = 0, work = 0;
  cages.forEach(c => c.cells.forEach(i => { of1[i] = c; }));
  const step = i => {
    if (work++ > 150000) { found = 99; return true; }
    if (i === n * n) return ++found >= max;
    const r = Math.floor(i / n), c = i % n, cage = of1[i];
    for (let v = 1; v <= n; v++) {
      let ok = true;
      for (let k = 0; k < c && ok; k++) if (g[r * n + k] === v) ok = false;
      for (let k = 0; k < r && ok; k++) if (g[k * n + c] === v) ok = false;
      if (!ok) continue;
      g[i] = v;
      const vals = cage.cells.map(x => g[x]);
      if (!vals.includes(0)) ok = cageHolds(cage.op, cage.target, vals);
      else if (cage.op === '+') ok = vals.reduce((a, b) => a + b, 0) < cage.target;
      else if (cage.op === '×') ok = cage.target % v === 0;
      if (ok && step(i + 1)) return true;
      g[i] = 0;
    }
    return false;
  };
  step(0);
  return found;
}
function makeCages(d) {
  const cfg = CAGE_CFG[d], n = cfg.n;
  for (;;) {
    const rs = shuffle(seqTo(n)), cs = shuffle(seqTo(n)), sym = shuffle(seqTo(n)), sol = seqTo(n * n).map(i => sym[(rs[Math.floor(i / n)] + cs[i % n]) % n] + 1);
    const free = new Set(seqTo(n * n)), cages = [];
    for (const s of shuffle(seqTo(n * n))) {
      if (!free.has(s)) continue;
      const cells = [s]; free.delete(s);
      const want = Math.random() < 0.12 ? 1 : R(2, cfg.size);
      while (cells.length < want) { const o = cells.flatMap(x => gridNext(x, n)).filter(x => free.has(x)); if (!o.length) break; const x = pick(o); cells.push(x); free.delete(x); }
      const v = cells.map(x => sol[x]);
      let op = '', target = v[0];
      if (cells.length > 1) {
        const can = cfg.ops.filter(o => o === '+' || o === '×' || (cells.length === 2 && (o === '−' || Math.max(...v) % Math.min(...v) === 0)));
        op = pick(can);
        target = op === '+' ? v.reduce((a, b) => a + b, 0) : op === '×' ? v.reduce((a, b) => a * b, 1) : op === '−' ? Math.max(...v) - Math.min(...v) : Math.max(...v) / Math.min(...v);
      }
      cages.push({ cells: cells.sort((a, b) => a - b), op, target });
    }
    if (cages.filter(c => c.cells.length === 1).length > n - 1) continue;
    if (cagesCount(n, cages) === 1) return { n, cages, solution: sol };
  }
}

/* ---------- Number Hunt ---------- */
const HUNT_CFG = [{ n: 4 }, { n: 5 }, { n: 6 }, { n: 5, move: true }];

/* ================= how they play ================= */
/* a clock that counts up and stops during a pause */
function stopwatch(ctx) {
  let t = 0, t0 = performance.now(), on = true;
  const w = { time: () => t + (on ? (performance.now() - t0) / 1000 : 0), add: s => { t += s; }, stop() { t = w.time(); on = false; } };
  let run = true;
  ctx.clocks.push({ on: () => run && on, stop() { t = w.time(); on = false; }, start() { t0 = performance.now(); on = true; } });
  w.end = () => { w.stop(); run = false; };
  ctx.every(() => ctx.hud({ time: fmtTime(Math.floor(w.time())) }), 200);
  ctx.hud({ time: '0:00' });
  return w;
}
const solvedStats = (solved, skipped) => [['Solved', solved], ['Skipped', skipped]];

GAMES.push(
  {
    id: 'symbols', name: 'Shape Sums', tag: 'Numbers', cat: 'num', color: '#ff5d8f', icon: 'shapes', unit: 'solved',
    blurb: 'Every shape hides a number. Find them out.',
    how: ['The same shape is always the same number.', 'Start with the row that has only one unknown shape.', 'A wrong answer costs 5 seconds.'],
    modes: ['2 shapes · 90 seconds', '3 shapes · 100 seconds', '3 shapes, with × and tricky pairs · 2 minutes', '4 shapes · 2½ minutes'],
    start(ctx) {
      let q = null, n = 0, tries = 0;
      const pad = ctx.pad({ max: 4, dot: false });
      const cd = ctx.countdown(SHAPE_CFG[ctx.d].secs, () => ctx.end({ score: n, answered: tries, correct: n, stats: [['Right', n], ['Wrong', tries - n]] }));
      const row = parts => parts.map((p, i) => i % 2 ? `<em>${p}</em>` : shapeIc(p)).join('');
      const next = () => {
        q = makeShapeSum(ctx.d);
        pad.clear(); pad.mark(null); pad.note(''); pad.lock(false);
        ctx.stage.innerHTML = `<div class="shsum">${q.rows.map(r => `<div class="shrow">${row(r.parts)}<em>=</em><b>${r.sum}</b></div>`).join('')}<div class="shrow ask">${row(q.ask)}<em>=</em><b>?</b></div></div>`;
      };
      pad.onEnter = v => {
        if (v === '') return;
        tries++; pad.lock(true);
        const ok = sameNum(v, q.a);
        pad.mark(ok ? 'ok' : 'bad');
        if (ok) { n++; sfx('ok'); } else { sfx('bad'); pad.shake(); cd.add(-5); const put = p => p.map((x, i) => i % 2 ? x : q.values[x]).join(' '); whyCard(ctx, cd, `<p class="yes">${icon('check', 16)}<span>${Object.entries(q.values).map(([k, x]) => `<span class="nw">${shapeIc(+k, 19)} = <b>${x}</b></span>`).join('')}<br>So ${put(q.ask)} = <b>${q.a}</b></span></p>`, next); return; }
        ctx.hud({ score: n });
        ctx.later(next, 500);
      };
      ctx.hud({ score: 0, label: 'solved' });
      next();
    },
  },
  {
    id: 'cages', name: 'Cages', tag: 'Numbers and logic', cat: 'num', color: '#ffb84d', icon: 'cage', unit: 'solved',
    blurb: 'Fill the board so that every cage makes its number.',
    how: ['No number twice in a row or a column.', '“6+” means: the numbers in this cage add up to 6.', 'With − and ÷ the order does not matter.'],
    modes: ['3 × 3, only plus · 2 minutes', '4 × 4, plus and minus · 3½ minutes', '4 × 4, all four signs · 4 minutes', '5 × 5, all four signs · 7 minutes'],
    start(ctx) {
      const cfg = CAGE_CFG[ctx.d], N = cfg.n;
      let P = null, g = [], sel = 0, solved = 0, skipped = 0, hints = 0, lock = false;
      const peers = i => seqTo(N * N).filter(j => j !== i && (Math.floor(j / N) === Math.floor(i / N) || j % N === i % N));
      const clash = i => g[i] && peers(i).some(j => g[j] === g[i]);
      const cageOf = i => P.cages.findIndex(c => c.cells.includes(i));
      const cageBad = c => c.cells.every(i => g[i]) && !cageHolds(c.op, c.target, c.cells.map(i => g[i]));
      const draw = cls => {
        const own = seqTo(N * N).map(cageOf);
        ctx.stage.innerHTML = `<div class="sud cages n${N} ${cls || ''}" style="--n:${N}">${g.map((v, i) => {
          const c = P.cages[own[i]], r = i >= N, edge = [r && own[i - N] !== own[i] ? 'ct' : '', i % N && own[i - 1] !== own[i] ? 'cl' : ''].join(' ');
          return `<button class="scell ${edge} ${i === sel ? 'sel' : sel >= 0 && own[sel] === own[i] ? 'near' : ''} ${clash(i) ? 'clash' : ''}" data-act="cell" data-i="${i}" tabindex="-1">${c.cells[0] === i ? `<small class="${cageBad(c) ? 'no' : ''}">${c.target}${c.op}</small>` : ''}${v || ''}</button>`;
        }).join('')}</div>`;
        ctx.foot.innerHTML = `<div class="spad" style="--n:${N}">${seqTo(N).map(i => `<button class="key" data-act="num" data-v="${i + 1}" tabindex="-1">${i + 1}</button>`).join('')}</div>
          <div class="cbtns"><button class="btn ghost" data-act="num" data-v="0">${icon('back', 17)} Erase</button>${hintBtn()}<button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button></div>`;
      };
      const fresh = () => { untell(ctx); P = ctx.make(() => makeCages(ctx.d)); g = Array(N * N).fill(0); sel = 0; lock = false; draw(); };
      const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: solved, answered: solved + skipped, correct: solved, stats: [...solvedStats(solved, skipped), ['Hints', hints]] }));
      ctx.acts.hint = () => {
        if (lock) return;
        const w = cagesWhy(g, P, N, sel); if (!w) return;
        sel = w.i; hints++; cd.add(-HINT_COST); g[sel] = 0; put(w.v);
        if (!lock) { const c = $$('.scell', ctx.stage); tell(ctx, w.say, [c[w.i]], w.look.map(i => c[i])); }
      };
      const put = v => {
        if (lock || sel < 0) return;
        g[sel] = g[sel] === v ? 0 : v;
        const c = P.cages[cageOf(sel)];
        if (g[sel] && (clash(sel) || cageBad(c))) sfx('bad'); else sfx('key');
        if (g.every(Boolean) && !g.some((_, i) => clash(i)) && !P.cages.some(cageBad)) { lock = true; solved++; sel = -1; ctx.hud({ score: solved }); sfx('win'); draw('ok'); ctx.later(fresh, 1000); } else draw();
      };
      ctx.keep = { get: () => g, set: x => { g = x; sel = Math.max(0, g.indexOf(0)); draw(); } };
      ctx.acts.cell = el => { if (lock) return; sel = +el.dataset.i; sfx('key'); draw(); };
      ctx.acts.num = el => put(+el.dataset.v);
      ctx.acts.skip = () => { if (lock) return; skipped++; sfx('pop'); fresh(); };
      ctx.keys = e => {
        const to = { ArrowLeft: sel % N ? sel - 1 : sel, ArrowRight: sel % N < N - 1 ? sel + 1 : sel, ArrowUp: sel - N, ArrowDown: sel + N }[e.key];
        if (to !== undefined) { if (!lock && to >= 0 && to < N * N) { sel = to; draw(); } return true; }
        if (/^[1-9]$/.test(e.key)) { if (+e.key <= N) put(+e.key); return true; }
        if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { put(0); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'merge', name: 'Merge', tag: 'Numbers', cat: 'num', color: '#ff9340', icon: 'merge', unit: 'points',
    blurb: 'Slide the tiles. Two of the same become one, twice as big.',
    how: [tx('Use the arrow keys, or drag with the mouse.', 'Swipe up, down, left or right.'), 'After every move a new tile appears.', 'No clock. You can take back a move 3 times.'],
    modes: ['5 × 5, lots of room', '4 × 4, the classic', '4 × 4, with a stone in the way', '3 × 3, very tight'],
    start(ctx) {
      const cfg = MERGE_CFG[ctx.d], N = cfg.n;
      let g = Array(N * N).fill(0), ids = Array(N * N).fill(0), nid = 1, score = 0, undo = 3, past = null, over = false, moves = 0;
      const top = () => Math.max(...g);
      if (cfg.stone) g[pick([5, 6, 9, 10])] = -1;
      const spawn = () => { const i = mergeAdd(g); if (i >= 0) ids[i] = nid++; return i; };
      ctx.stage.innerHTML = `<div class="mboard" style="--n:${N}"><div class="mback">${g.map(v => `<i class="${v === -1 ? 'stone' : ''}"></i>`).join('')}</div><div class="mtiles"></div></div>`;
      ctx.foot.innerHTML = '';
      const box = $('.mtiles', ctx.stage), board = $('.mboard', ctx.stage);
      const place = (el, i) => { el.style.transform = `translate(${(i % N) * 100}%, ${Math.floor(i / N) * 100}%)`; };
      const tile = (i, cls) => { const el = document.createElement('div'); el.className = 'mt'; el.dataset.id = ids[i]; const v = g[i]; el.innerHTML = `<b class="${cls || ''} v${Math.min(v, 4096)} ${v > 999 ? 'l4' : v > 99 ? 'l3' : ''}">${v}</b>`; place(el, i); box.appendChild(el); return el; };
      const foot = () => { ctx.foot.innerHTML = `<div class="cbtns"><button class="btn ghost" data-act="undo" ${undo && past ? '' : 'disabled'}>${icon('undo', 17)} Undo · ${undo}</button><button class="btn ghost" data-act="finish">${icon('flag', 16)} Finish</button></div>`; };
      const redraw = () => { box.innerHTML = ''; g.forEach((v, i) => { if (v > 0) tile(i); }); };
      /* makes the picture match the board: old tiles go, new ones pop up. Runs after the slide, or at once when the next move comes sooner */
      let born = {}, turn = 0;
      const settle = () => {
        const want = new Set(ids.filter((x, i) => g[i] > 0).map(String));
        $$('.mt', box).forEach(el => { if (!want.has(el.dataset.id)) el.remove(); });
        g.forEach((v, i) => { if (v > 0 && !$(`.mt[data-id="${ids[i]}"]`, box)) tile(i, born[ids[i]] || ''); });
        born = {};
      };
      const hud = () => ctx.hud({ score, label: 'points', text: `${tx('Biggest ', '')}<b>${Math.max(0, top())}</b>` });
      const finish = () => { if (over && over !== 'wait') return; over = true; Store.mark('g:tile', Math.max(0, top())); ctx.end({ score, answered: 0, correct: 0, stats: [['Biggest tile', Math.max(0, top())], ['Moves', moves]] }); };
      const stuck = () => { over = 'wait'; sfx('lose'); board.classList.add('stuck'); ctx.later(finish, 1500); };
      const move = dir => {
        if (over) return;
        const m = mergeMove(g, N, dir);
        if (!m.moved) return;
        settle();
        past = { g: g.slice(), ids: ids.slice(), score }; moves++;
        const nids = Array(N * N).fill(0);
        m.to.forEach((t, i) => {
          if (t < 0) return;
          const el = $(`.mt[data-id="${ids[i]}"]`, box); if (el) place(el, t);
          if (nids[t]) { nids[t] = nid++; born[nids[t]] = 'pop2'; } else nids[t] = ids[i];
        });
        g = m.grid; ids = nids; score += m.pts;
        const at = spawn(); if (at >= 0) born[ids[at]] = 'new';
        const mine = ++turn; ctx.later(() => { if (mine === turn) settle(); }, 105);
        sfx(m.pts ? 'pop' : 'key'); hud(); foot();
        if (mergeStuck(g, N)) stuck();
      };
      ctx.acts.undo = () => { if (over || !undo || !past) return; undo--; g = past.g; ids = past.ids; score = past.score; past = null; turn++; born = {}; sfx('pop'); redraw(); hud(); foot(); };
      ctx.acts.finish = finish;
      ctx.keep = {
        long: true,                                                         // a game that may last for days
        get: () => over === true || !moves ? null : { g, ids, nid, score, undo, moves },
        set: x => { ({ g, ids, nid, score, undo, moves } = x); past = null; born = {}; turn++; $$('.mback i', ctx.stage).forEach((el, i) => el.classList.toggle('stone', g[i] === -1)); redraw(); hud(); foot(); if (mergeStuck(g, N)) stuck(); },
      };
      ctx.keys = e => { const d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key]; if (d === undefined) return false; move(d); return true; };
      let from = null;
      ctx.stage.style.touchAction = 'none';
      ctx.stage.onpointerdown = e => { from = [e.clientX, e.clientY]; };
      ctx.stage.onpointermove = e => {
        if (!e.buttons) from = null;
        if (!from) return;
        const x = e.clientX - from[0], y = e.clientY - from[1];
        if (Math.max(Math.abs(x), Math.abs(y)) < 26) return;
        from = null; move(Math.abs(x) > Math.abs(y) ? (x < 0 ? 0 : 2) : (y < 0 ? 1 : 3));
      };
      ctx.stage.onpointerup = ctx.stage.onpointercancel = () => { from = null; };
      spawn(); spawn(); redraw(); hud(); foot();
    },
  },
  {
    id: 'path', name: 'One Line', tag: 'Logic', cat: 'logic', color: '#8f7bff', icon: 'path', unit: 'solved',
    blurb: 'Draw one line through every square, with the numbers in order.',
    how: ['Start at 1 and drag. End at the biggest number.', 'Every square must be used, and only once.', 'Drag back, or tap the line, to change your mind.'],
    modes: ['4 × 4 · 90 seconds', '5 × 5 · 2 minutes', '6 × 6 · 3 minutes', '7 × 7 · 4 minutes'],
    start(ctx) {
      const cfg = LINE1_CFG[ctx.d], N = cfg.n;
      let L = null, p = [], solved = 0, skipped = 0, lock = false, drag = false, svg = null;
      const mid = i => [(i % N) * 10 + 5, Math.floor(i / N) * 10 + 5];
      const paint = () => {
        svg.innerHTML = p.length > 1 ? `<polyline points="${p.map(i => mid(i).join()).join(' ')}"/>` : '';
        const on = new Set(p), head = p[p.length - 1];
        $$('.pcell', ctx.stage).forEach((el, i) => { el.classList.toggle('on', on.has(i)); el.classList.toggle('head', i === head); });
        $('#pcap').innerHTML = `<b>${p.length}</b> of ${N * N} squares`;
      };
      const fresh = () => {
        untell(ctx);
        L = ctx.make(() => makeLine(ctx.d)); lock = false; drag = false; p = [+Object.keys(L.nums).find(k => L.nums[k] === 1)];
        ctx.stage.innerHTML = `<div class="pboard" style="--n:${N}">${seqTo(N * N).map(i => `<div class="pcell">${L.nums[i] ? `<b>${L.nums[i]}</b>` : ''}</div>`).join('')}<svg viewBox="0 0 ${N * 10} ${N * 10}" class="pline"></svg></div><div class="qcap" id="pcap"></div>
          <div class="t24-tools">${hintBtn()}<button class="btn ghost" data-act="again">${icon('undo', 17)} Clear</button><button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button></div>`;
        svg = $('.pline', ctx.stage);
        const b = $('.pboard', ctx.stage), at = e => { const r = b.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
        b.onpointerdown = e => { drag = true; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ } touch(at(e)); };
        b.onpointermove = e => { if (drag) touch(at(e)); };
        b.onpointerup = b.onpointercancel = () => { drag = false; };
        paint();
      };
      const step = i => {
        const q = [...p, i];
        if (!lineOK(L, q)) return false;
        p = q; paint(); sfx('key');
        if (lineDone(L, p)) { lock = true; drag = false; solved++; ctx.hud({ score: solved }); sfx('win'); $('.pboard', ctx.stage).classList.add('ok'); ctx.later(fresh, 1000); }
        return true;
      };
      const touch = i => {
        if (lock || i < 0) return;
        const k = p.indexOf(i);
        if (k >= 0) { if (k < p.length - 1) { p = p.slice(0, k + 1); paint(); sfx('key'); } return; }
        if (step(i)) return;
        const h = p[p.length - 1], dr = Math.floor(i / N) - Math.floor(h / N), dc = i % N - h % N;      // a fast finger skips squares: walk the straight line to it
        if (dr && dc) return;
        const s = dr ? Math.sign(dr) * N : Math.sign(dc);
        for (let x = h + s; s && x !== i + s; x += s) if (lock || p.includes(x) || !step(x)) break;
      };
      let hints = 0;
      const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: solved, answered: solved + skipped, correct: solved, stats: [...solvedStats(solved, skipped), ['Hints', hints]] }));
      ctx.acts.hint = () => {
        if (lock) return;
        const w = lineWhy(p, L); hints++; cd.add(-HINT_COST); drag = false; sfx('pop');
        if (lineDone(L, w.p)) { p = w.p.slice(0, -1); step(w.p[w.p.length - 1]); return; }
        p = w.p; paint(); const c = $$('.pcell', ctx.stage); tell(ctx, w.say, w.add.map(i => c[i]));
      };
      ctx.keep = { get: () => p, set: x => { p = x; paint(); } };
      ctx.acts.again = () => { if (lock) return; p = p.slice(0, 1); sfx('pop'); paint(); };
      ctx.acts.skip = () => { if (lock) return; skipped++; sfx('pop'); fresh(); };
      ctx.keys = e => {
        const h = p[p.length - 1], to = { ArrowLeft: h % N ? h - 1 : -1, ArrowRight: h % N < N - 1 ? h + 1 : -1, ArrowUp: h - N, ArrowDown: h + N < N * N ? h + N : -1 }[e.key];
        if (to !== undefined) { if (to >= 0 && !lock) { if (to === p[p.length - 2]) { p = p.slice(0, -1); paint(); sfx('key'); } else step(to); } return true; }
        if (e.key === 'Backspace') { if (!lock && p.length > 1) { p = p.slice(0, -1); paint(); sfx('key'); } return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'pixels', name: 'Pixels', tag: 'Logic', cat: 'logic', color: '#35d7e6', icon: 'pixels', unit: 'solved',
    blurb: 'The numbers tell which squares to fill. Uncover the picture.',
    how: ['“3 1” means: 3 filled squares in a row, a gap, then 1 more.', `${tx('Click', 'Tap')} to fill, ${tx('click', 'tap')} again for a cross (surely empty).`, 'You never have to guess.'],
    modes: ['5 × 5 · 2 minutes', '5 × 5, more gaps · 2 minutes', '7 × 7 · 4 minutes', '8 × 8 · 6 minutes'],
    start(ctx) {
      const cfg = PIX_CFG[ctx.d], N = cfg.n;
      let P = null, g = [], solved = 0, skipped = 0, lock = false, brush = -1, seen = null;
      const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
      const paint = () => {
        const { rows, cols } = pixLines(g.map(v => +(v === 1)), N);
        const ok = [...rows.map((l, i) => same(pixClue(l), P.rows[i])), ...cols.map((l, i) => same(pixClue(l), P.cols[i]))];
        $$('.xclue', ctx.stage).forEach((el, i) => el.classList.toggle('ok', ok[i]));
        $$('.xcell', ctx.stage).forEach((el, i) => { el.className = 'xcell' + (g[i] === 1 ? ' on' : g[i] === 2 ? ' no' : '') + ((i % N) === 4 && N > 5 ? ' br' : '') + (Math.floor(i / N) === 4 && N > 5 ? ' bb' : ''); });
        return ok.every(Boolean);
      };
      const fresh = () => {
        untell(ctx);
        P = ctx.make(() => makePix(ctx.d)); g = Array(N * N).fill(0); lock = false;
        const deep = Math.max(...P.cols.map(c => c.length)), wide = Math.max(...P.rows.map(c => c.length));
        ctx.stage.innerHTML = `<div class="xwrap" style="--n:${N};--cw:${wide};--ch:${deep}">
          ${P.rows.map((c, i) => `<div class="xclue r" style="grid-area:${i + 2}/1">${c.map(x => `<i>${x}</i>`).join('')}</div>`).join('')}
          ${P.cols.map((c, i) => `<div class="xclue c" style="grid-area:1/${i + 2}">${c.map(x => `<i>${x}</i>`).join('')}</div>`).join('')}
          ${g.map((_, i) => `<div class="xcell" data-i="${i}" style="grid-area:${Math.floor(i / N) + 2}/${i % N + 2}"></div>`).join('')}</div>
          <div class="t24-tools">${hintBtn()}<button class="btn ghost" data-act="again">${icon('undo', 17)} Clear</button><button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button></div>`;
        const w = $('.xwrap', ctx.stage), at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.classList.contains('xcell') ? +el.dataset.i : -1; };
        w.onpointerdown = e => { const i = at(e); if (i < 0 || lock) return; e.preventDefault(); brush = (g[i] + 1) % 3; seen = g[i]; set(i); };
        w.onpointermove = e => { if (!e.buttons) brush = -1; if (brush < 0 || lock) return; const i = at(e); if (i >= 0 && g[i] !== brush && g[i] === seen) set(i); };
        paint();
      };
      const set = i => { g[i] = brush; sfx('key'); check(); };
      const check = () => {
        if (paint()) { lock = true; brush = -1; solved++; ctx.hud({ score: solved }); sfx('win'); $('.xwrap', ctx.stage).classList.add('ok'); ctx.later(fresh, 1500); }
      };
      ctx.stage.onpointerup = ctx.stage.onpointercancel = () => { brush = -1; };
      let hints = 0;
      const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: solved, answered: solved + skipped, correct: solved, stats: [...solvedStats(solved, skipped), ['Hints', hints]] }));
      ctx.acts.hint = () => {
        if (lock) return;
        const w = pixWhy(g, P); if (!w) return;
        hints++; cd.add(-HINT_COST); brush = -1; w.set.forEach(([i, v]) => { g[i] = v; }); sfx('pop'); check();
        if (!lock) { const c = $$('.xcell', ctx.stage); tell(ctx, w.say, w.set.map(([i]) => c[i]), w.look.map(i => c[i])); }
      };
      ctx.keep = { get: () => g, set: x => { g = x; paint(); } };
      ctx.acts.again = () => { if (lock) return; g = Array(N * N).fill(0); sfx('pop'); paint(); };
      ctx.acts.skip = () => { if (lock) return; skipped++; sfx('pop'); fresh(); };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'pour', name: 'Pour', tag: 'Logic', cat: 'logic', color: '#4da3ff', icon: 'tube', unit: 'solved',
    blurb: 'Pour the colors until every tube holds just one.',
    how: ['Pick a tube, then the tube to pour into.', 'You can only pour onto the same color or into an empty tube.', 'Undo as often as you like.'],
    modes: ['3 colors · 2 minutes', '5 colors · 3 minutes', '7 colors · 4 minutes', '9 colors · 5 minutes'],
    start(ctx) {
      const cfg = POUR_CFG[ctx.d];
      let P = null, ts = [], past = [], sel = -1, solved = 0, skipped = 0, hints = 0, lock = false;
      const draw = cls => {
        ctx.stage.innerHTML = `<div class="tubes k${ts.length} ${cls || ''}">${ts.map((t, i) => `<button class="tube ${i === sel ? 'sel' : ''} ${t.length === POUR_CAP && pourTop(t) === POUR_CAP ? 'full' : ''}" data-act="tube" data-i="${i}" tabindex="-1">${t.map(c => `<i style="background:${POUR_COLS[c]}">${c + 1}</i>`).join('')}</button>`).join('')}</div>
          <div class="t24-tools">${hintBtn()}<button class="btn ghost" data-act="undo" ${past.length ? '' : 'disabled'}>${icon('undo', 17)} Undo</button><button class="btn ghost" data-act="again" ${past.length ? '' : 'disabled'}>Restart</button><button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button></div>`;
      };
      const fresh = () => { untell(ctx); P = ctx.make(() => makePour(ctx.d)); ts = P.tubes; past = []; sel = -1; lock = false; draw(); };
      const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: solved, answered: solved + skipped, correct: solved, stats: [...solvedStats(solved, skipped), ['Hints', hints]] }));
      const pour = (a, b) => {
        past.push(ts); ts = pourDo(ts, a, b); sel = -1; sfx('pop');
        if (pourDone(ts)) { lock = true; solved++; ctx.hud({ score: solved }); sfx('win'); draw('ok'); ctx.later(fresh, 1000); } else draw();
      };
      ctx.acts.hint = () => {
        if (lock) return;
        const w = pourWhy(P, ts, past); if (!w) return;
        hints++; cd.add(-HINT_COST);
        if (w.back) { ts = past[past.length - w.back]; past = past.slice(0, -w.back); sel = -1; sfx('pop'); draw(); tell(ctx, w.say); return; }
        pour(w.a, w.b); const t = $$('.tube', ctx.stage); if (!lock) tell(ctx, w.say, [t[w.b]], [t[w.a]]);
      };
      ctx.keep = { get: () => [ts, past], set: x => { [ts, past] = x; sel = -1; draw(); } };
      ctx.acts.tube = el => {
        const i = +el.dataset.i;
        if (lock) return;
        if (sel < 0) { if (!ts[i].length) return; sel = i; sfx('key'); draw(); return; }
        if (sel === i) { sel = -1; draw(); return; }
        if (!pourCan(ts, sel, i)) { if (ts[i].length) { sel = i; sfx('key'); } else sel = -1; draw(); return; }
        pour(sel, i);
      };
      ctx.acts.undo = () => { if (lock || !past.length) return; ts = past.pop(); sel = -1; sfx('key'); draw(); };
      ctx.acts.again = () => { if (lock || !past.length) return; ts = P.tubes; past = []; sel = -1; sfx('pop'); draw(); };
      ctx.acts.skip = () => { if (lock) return; skipped++; sfx('pop'); fresh(); };
      ctx.keys = e => { if (e.key === 'Backspace' || (e.key === 'z' && (e.metaKey || e.ctrlKey))) { ctx.acts.undo(); return true; } return false; };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'pairs', name: 'Pairs', tag: 'Memory', cat: 'mem', color: '#ff6fb1', icon: 'cards', unit: 'points',
    blurb: 'Turn two cards. Find all the pairs in as few tries as you can.',
    how: ['The board is worth 100 points if you never miss.', 'On Hard, a sum and its answer are a pair.'],
    modes: ['6 pairs of pictures', '8 pairs of pictures', '8 pairs: a sum and its answer', '10 pairs: two sums with the same answer'],
    start(ctx) {
      const cfg = PAIRS_CFG[ctx.d], cards = makePairs(ctx.d), sw = stopwatch(ctx), found = new Set();
      let open = [], tries = 0, lock = false;
      const known = new Set();                                          // cards seen before: a first look costs nothing
      let slips = 0;
      const face = c => c.pic !== undefined ? `<span style="color:${PAIR_COLS[c.pic]}">${icon(PAIR_PICS[c.pic], 34, ['star', 'heart', 'bolt', 'flame', 'drop'].includes(PAIR_PICS[c.pic]))}</span>` : `<b>${c.t}</b>`;
      ctx.stage.innerHTML = `<div class="cards ${cfg.sums ? 'sums' : ''}" style="--n:${cfg.cols};--pn:${cfg.pcols}">${cards.map((c, i) => `<button class="pcard" data-act="card" data-i="${i}" tabindex="-1"><span class="cb"></span><span class="cf">${face(c)}</span></button>`).join('')}</div>`;
      const els = $$('.pcard', ctx.stage), hud = () => ctx.hud({ text: `<b>${found.size}</b>/${cfg.pairs}` });
      const points = () => Math.max(5, Math.round(100 * cfg.pairs / (cfg.pairs + slips * 0.75)));
      ctx.acts.card = el => {
        const i = +el.dataset.i;
        if (lock || open.includes(i) || found.has(cards[i].k)) return;
        els[i].classList.add('up'); sfx('key'); open.push(i);
        if (open.length < 2) return;
        tries++; lock = true;
        const [a, b] = open, ok = cards[a].k === cards[b].k;
        if (ok) {
          found.add(cards[a].k); ctx.later(() => { [a, b].forEach(x => els[x].classList.add('ok')); sfx('ok'); open = []; lock = false; }, 240); hud();
          if (found.size === cfg.pairs) { lock = true; sw.end(); ctx.later(() => ctx.end({ score: points(), answered: tries, correct: cfg.pairs, stats: [['Tries', tries], ['Time', fmtTime(sw.time())]] }), 1100); }
        } else {
          if (known.has(b) || seqTo(cards.length).some(x => x !== a && cards[x].k === cards[a].k && known.has(x))) slips++;      // you could have known this one
          ctx.later(() => { [a, b].forEach(x => els[x].classList.remove('up')); open = []; lock = false; }, cfg.sums ? 1150 : 850);
        }
        known.add(a); known.add(b);
      };
      hud();
    },
  },
  {
    id: 'echo', name: 'Echo', tag: 'Memory', cat: 'mem', color: '#3ddc97', icon: 'echo', unit: '%',
    blurb: 'Was it in the same place a few steps ago?',
    how: [`Squares light up one after another. ${tx('Press Space', 'Tap “Same”')} when it repeats.`, 'Do nothing when it does not.', 'This one is hard for everybody. Do not worry about misses.'],
    modes: ['The same as 1 step ago', 'The same as 2 steps ago', 'The same as 3 steps ago', '2 steps ago: the place and the number'],
    start(ctx) {
      const cfg = ECHO_CFG[ctx.d], A = makeEcho(cfg.len, cfg.back), B = cfg.dual ? makeEcho(cfg.len, cfg.back) : null, all = A.hits.size + (B ? B.hits.size : 0);
      let i = -1, hits = 0, wrong = 0, said = [false, false];
      const word = cfg.back === 1 ? '1 step' : `${cfg.back} steps`;
      ctx.stage.innerHTML = `<div class="fgrid echo" style="--n:3">${seqTo(9).map(() => '<div class="fcell"></div>').join('')}</div><div class="qcap">Get ready…</div>`;
      ctx.foot.innerHTML = `<div class="ebtns"><button class="btn big ebtn" data-act="same" data-w="0">${cfg.dual ? `Same place ${kbd('A')}` : `Same as ${word} ago ${kbd('Space')}`}</button>${cfg.dual ? `<button class="btn big ebtn" data-act="same" data-w="1">Same number ${kbd('L')}</button>` : ''}</div>`;
      const cells = $$('.fcell', ctx.stage), btns = $$('.ebtn', ctx.foot);
      const hud = () => ctx.hud({ text: `${Math.max(0, i + 1)} / ${cfg.len}`, score: echoScore(hits, wrong, all), label: '%' });
      const isHit = w => (w ? B : A).hits.has(i);
      const flash = (w, cls) => { btns[w].classList.remove('ok', 'bad'); btns[w].classList.add(cls); ctx.later(() => btns[w].classList.remove(cls), 420); };
      const close = () => { [0, 1].forEach(w => { if (i >= 0 && (w === 0 || B) && isHit(w) && !said[w]) flash(w, 'miss'); }); };
      const next = () => {
        close(); i++; said = [false, false];
        if (i >= cfg.len) { ctx.later(() => ctx.end({ score: echoScore(hits, wrong, all), answered: all + wrong, correct: hits, stats: [['Caught', `${hits}/${all}`], ['Wrong taps', wrong]] }), 600); return; }
        const c = cells[A.s[i]]; c.classList.add('lit'); if (B) c.textContent = B.s[i] + 1;
        sfx('pop'); hud();
        $('.qcap', ctx.stage).innerHTML = i < cfg.back ? `Remember this one (${i + 1} of ${cfg.back})` : `Same as <b>${word}</b> ago?`;
        ctx.later(() => { c.classList.remove('lit'); c.textContent = ''; }, cfg.dual ? 1100 : 700);
        ctx.later(next, cfg.ms);
      };
      const say = w => {
        if (i < cfg.back || i >= cfg.len || said[w] || (w && !B)) return;
        said[w] = true;
        if (isHit(w)) { hits++; sfx('ok'); flash(w, 'ok'); } else { wrong++; sfx('bad'); flash(w, 'bad'); }
        hud();
      };
      ctx.acts.same = el => say(+el.dataset.w);
      ctx.keys = e => {
        const k = e.key.toLowerCase();
        if (!B && (k === ' ' || k === 'enter')) { say(0); return true; }
        if (B && (k === 'a' || k === 'arrowleft')) { say(0); return true; }
        if (B && (k === 'l' || k === 'arrowright')) { say(1); return true; }
        return false;
      };
      hud(); ctx.later(next, 1300);
    },
  },
  {
    id: 'hunt', name: 'Number Hunt', tag: 'Focus', cat: 'focus', color: '#ffd166', icon: 'search', unit: 'a minute',
    blurb: 'Tap the numbers in order, as fast as you can.',
    how: ['Look at the middle of the board and use the corners of your eyes.', 'A wrong tap adds 1 second.', 'Your score: how many numbers you would find in a minute.'],
    modes: ['1 to 16', '1 to 25', '1 to 36', '1 to 25, and the board keeps changing'],
    start(ctx) {
      const cfg = HUNT_CFG[ctx.d], N = cfg.n, all = N * N, sw = stopwatch(ctx);
      let at = 1, wrong = 0, order = shuffle(seqTo(all).map(i => i + 1)), over = false;
      const draw = () => {
        ctx.stage.innerHTML = `<div class="hunt-n">Find <b>${at}</b></div><div class="hunt" style="--n:${N}">${order.map(v => `<button class="hcell ${v < at ? 'done' : ''}" data-act="num" data-v="${v}" tabindex="-1">${v}</button>`).join('')}</div>`;
      };
      ctx.acts.num = el => {
        const v = +el.dataset.v;
        if (over || v < at) return;
        if (v !== at) { wrong++; sw.add(1); sfx('bad'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake', 'bad'); ctx.later(() => el.classList.remove('bad', 'shake'), 400); return; }
        at++; sfx(at > all ? 'win' : 'key');
        if (at > all) {
          over = true; sw.end(); const t = sw.time();
          ctx.hud({ time: fmtTime(Math.floor(t)) }); el.classList.add('done'); $('.hunt-n', ctx.stage).innerHTML = '<b>Done!</b>';
          ctx.later(() => ctx.end({ score: Math.round(all / t * 60), answered: all + wrong, correct: all, stats: [['Time', `${t.toFixed(1)}s`], ['Wrong taps', wrong]] }), 700);
          return;
        }
        if (cfg.move) { order = shuffle(order); draw(); } else { el.classList.add('done'); $('.hunt-n b', ctx.stage).textContent = at; }
      };
      draw();
    },
  },
);

GAMES.push({
  id: 'climb', name: 'Climb', tag: 'Endurance', cat: 'num', color: '#5ad1a5', icon: 'climb', unit: 'steps',
  blurb: 'Every right answer makes the next one harder. How high can you get?',
  how: ['A right answer takes you up. A fast one takes you up twice.', 'Every question has its own clock.', 'Three mistakes and the climb is over.'],
  modes: ['Starts at the bottom', 'Starts at Medium', 'Starts at Hard', 'Starts at Extra Hard'],
  start(ctx) {
    const from = ctx.d * 20; let at = from, top = from, lives = 3, score = 0, right = 0, tries = 0, q = null, limit = 0, t = 0, lock = false;
    const pad = ctx.pad({ max: 8 }), seen = new Set(), log = [];
    const cd = ctx.countdown(20, () => answer(null));
    const next = () => {
      const x = LADDER[Math.min(79, at)], par = x.l.par || DIFFS[x.d].par;
      q = tryGen(x.l.g, v => !seen.has(v.t), 40); seen.add(q.t);
      limit = Math.max(12, Math.round(par * 2.2)); t = par * 0.8;
      ctx.stage.innerHTML = qHTML(q) + `<div class="qcap"><span style="color:${DIFFS[x.d].color}">${DIFFS[x.d].name}</span> · ${x.l.t}</div>`;
      pad.clear(); pad.mark(null); pad.note(''); pad.affix(q.pre, q.suf); pad.lock(false); lock = false;
      cd.reset(limit);
    };
    const answer = v => {
      if (lock) return;
      lock = true; tries++;
      const ok = v !== null && sameNum(v, q.a), fast = cd.left() > limit - t;
      cd.stop(); pad.lock(true); pad.mark(ok ? 'ok' : 'bad'); log.push([q.k, ok]);
      if (ok) { const up = fast ? 2 : 1; right++; score += up; at += up; top = Math.max(top, at); sfx(fast ? 'star' : 'ok'); }
      else { lives--; at = Math.max(from, at - 2); sfx('bad'); pad.shake(); pad.note(`${v === null ? 'Too late. ' : ''}Right answer: <b>${fmtAns(q)}</b>`); Store.miss(q); }
      ctx.hud({ score, lives });
      ctx.later(() => { if (lives > 0) next(); else { Store.tally(log); ctx.end({ score, answered: tries, correct: right, stats: [['Right answers', right], ['Got to', DIFFS[LADDER[Math.min(79, top)].d].name]] }); } }, ok ? 420 : 2200);
    };
    pad.onEnter = v => { if (v !== '' && v !== '.') answer(v); };
    ctx.hud({ score: 0, label: 'steps', lives });
    next();
  },
});

/* which shelf each game stands on */
const CATS = [
  { id: 'num', name: 'Numbers', note: 'think fast with numbers', color: '#ff8a4d' },
  { id: 'logic', name: 'Logic', note: 'no sums, just thinking', color: '#8f7bff' },
  { id: 'mem', name: 'Memory', note: 'hold it in your head', color: '#35d7e6' },
  { id: 'focus', name: 'Focus', note: 'sharp eyes, quick mind', color: '#ffd166' },
];
Object.entries({ num: 'sprint bigger sequence signs target pyramid closest', logic: 'sudoku code lights lineup', mem: 'memory chain grid', focus: 'trap spin' })
  .forEach(([cat, ids]) => ids.split(' ').forEach(id => { GAMES.find(g => g.id === id).cat = cat; }));
