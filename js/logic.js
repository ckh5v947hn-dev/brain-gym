'use strict';
/* Eight more games. Seven need no sums at all (nomath), one is about estimating.
   Top part = pure logic (testable), bottom part = how each game plays. */

/* ---------- Flash Grid ---------- */
const GRID_CFG = [
  { n: 3, k: 3, ms: 1300 },
  { n: 4, k: 4, ms: 1400 },
  { n: 5, k: 6, ms: 1300 },
  { n: 4, k: 3, order: true },
];
const gridSize = (n, k) => { while (k > n * n * 0.45 && n < 6) n++; return n; };          // the board grows with the pattern
const makeGrid = (n, k) => shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, k);

/* ---------- Code Breaker ---------- */
const CODE_CFG = [
  { len: 3, cols: 4, tries: 6 },
  { len: 4, cols: 5, tries: 7 },
  { len: 4, cols: 6, tries: 7 },
  { len: 4, cols: 6, tries: 8, rep: true },
];
const makeCode = c => c.rep ? Array.from({ length: c.len }, () => R(0, c.cols - 1)) : shuffle(Array.from({ length: c.cols }, (_, i) => i)).slice(0, c.len);
/* hit = right color in the right place, near = right color in the wrong place */
function scoreGuess(code, guess) {
  let hit = 0, near = 0;
  const a = {}, b = {};
  code.forEach((c, i) => { if (guess[i] === c) hit++; else { a[c] = (a[c] || 0) + 1; b[guess[i]] = (b[guess[i]] || 0) + 1; } });
  for (const k of Object.keys(a)) near += Math.min(a[k], b[k] || 0);
  return { hit, near };
}

/* ---------- Mini Sudoku ---------- */
const SUDOKU_CFG = [
  { n: 4, bw: 2, bh: 2, givens: 8, secs: 120 },
  { n: 4, bw: 2, bh: 2, givens: 5, secs: 150 },
  { n: 6, bw: 3, bh: 2, givens: 18, secs: 300 },
  { n: 6, bw: 3, bh: 2, givens: 12, secs: 420 },
];
/* the cells that share a row, a column or a box with cell i */
const sudokuPeers = (() => {
  const memo = {};
  return ({ n, bw, bh }) => memo[n] || (memo[n] = Array.from({ length: n * n }, (_, i) => {
    const r = Math.floor(i / n), c = i % n, out = [];
    for (let j = 0; j < n * n; j++) {
      const y = Math.floor(j / n), x = j % n;
      if (j !== i && (y === r || x === c || (Math.floor(y / bh) === Math.floor(r / bh) && Math.floor(x / bw) === Math.floor(c / bw)))) out.push(j);
    }
    return out;
  }));
})();
/* how many ways to fill the board, counting no further than max; the last full board is kept in out */
function sudokuSolve(cfg, board, max = 2, out = null, random = false) {
  const peers = sudokuPeers(cfg), g = board.slice();
  let found = 0;
  const options = i => { const used = new Set(peers[i].map(j => g[j])); const o = []; for (let v = 1; v <= cfg.n; v++) if (!used.has(v)) o.push(v); return o; };
  const step = () => {
    let best = -1, opts = null;
    for (let i = 0; i < g.length; i++) {
      if (g[i]) continue;
      const o = options(i);
      if (!opts || o.length < opts.length) { best = i; opts = o; if (o.length < 2) break; }
    }
    if (best < 0) { found++; if (out) { out.length = 0; out.push(...g); } return found >= max; }
    for (const v of random ? shuffle(opts) : opts) { g[best] = v; if (step()) return true; }
    g[best] = 0;
    return false;
  };
  step();
  return found;
}
function makeSudoku(d) {
  const cfg = SUDOKU_CFG[d], full = [];
  sudokuSolve(cfg, Array(cfg.n * cfg.n).fill(0), 1, full, true);
  let best = null;
  for (let t = 0; t < 6; t++) {                                    // take numbers away while there is still only one answer
    const g = full.slice();
    let left = g.length;
    for (const i of shuffle(g.map((_, k) => k))) {
      if (left <= cfg.givens) break;
      const v = g[i]; g[i] = 0;
      if (sudokuSolve(cfg, g) === 1) left--; else g[i] = v;
    }
    if (!best || left < best.left) best = { puzzle: g, left };
    if (left <= cfg.givens) break;
  }
  return { puzzle: best.puzzle, solution: full, givens: best.left };
}

/* ---------- Lights Out ---------- */
const LIGHTS_CFG = [
  { n: 3, k: [2, 3], secs: 90 },
  { n: 3, k: [4, 5], secs: 120 },
  { n: 4, k: [3, 5], secs: 150 },
  { n: 5, k: [4, 6], secs: 180 },
];
function lightsTap(g, n, i) {
  const r = Math.floor(i / n), c = i % n;
  [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([y, x]) => { const a = r + y, b = c + x; if (a >= 0 && b >= 0 && a < n && b < n) g[a * n + b] ^= 1; });
  return g;
}
/* the fewest taps that turn everything off: tries every first row, the rest follows from it */
function lightsSolve(g, n) {
  let best = null;
  for (let m = 0; m < 1 << n; m++) {
    const t = g.slice(), l = [];
    for (let i = 0; i < n * n; i++) if (i < n ? m >> i & 1 : t[i - n]) { lightsTap(t, n, i); l.push(i); }
    if (!t.some(Boolean) && (!best || l.length < best.length)) best = l;
  }
  return best;
}
function makeLights(d) {
  const { n, k } = LIGHTS_CFG[d], taps = R(k[0], k[1]);
  for (;;) {
    const cells = shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, taps), g = Array(n * n).fill(0);
    cells.forEach(i => lightsTap(g, n, i));
    const best = lightsSolve(g, n);
    if (g.filter(Boolean).length >= 3 && best.length >= k[0]) return { n, grid: g, taps: best.length, cells: best };
  }
}

/* ---------- Color Trap ---------- */
const COLORS = [
  { name: 'Red', c: '#ff5468' }, { name: 'Blue', c: '#4d9dff' }, { name: 'Green', c: '#35d98f' },
  { name: 'Yellow', c: '#ffdb5c' }, { name: 'Purple', c: '#b07cff' }, { name: 'Orange', c: '#ff9340' },
];
function makeTrap(d, last) {
  const n = d === 3 ? 6 : 4;
  for (;;) {
    const word = R(0, n - 1), same = d === 0 ? Math.random() < 0.5 : Math.random() < 0.12;
    let ink = word;
    while (!same && ink === word) ink = R(0, n - 1);
    const ask = d < 2 ? 'ink' : pick(['ink', 'word']);
    if (last && last.word === word && last.ink === ink) continue;                            // never the same card twice in a row
    const order = Array.from({ length: n }, (_, i) => i);
    return { word, ink, ask, options: d === 3 ? shuffle(order) : order, answer: d === 0 ? (word === ink ? 1 : 0) : ask === 'ink' ? ink : word };
  }
}

/* ---------- Spin: shapes made of squares ---------- */
const shNorm = s => { const x = Math.min(...s.map(p => p[0])), y = Math.min(...s.map(p => p[1])); return s.map(p => [p[0] - x, p[1] - y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const shKey = s => shNorm(s).map(p => p.join()).join(' ');
const shTurn = (s, t = 1) => { let o = s; for (let i = 0; i < ((t % 4) + 4) % 4; i++) o = o.map(([x, y]) => [-y, x]); return shNorm(o); };
const shFlip = s => shNorm(s.map(([x, y]) => [-x, y]));
const shSame = (a, b) => [0, 1, 2, 3].some(t => shKey(shTurn(a, t)) === shKey(b));           // the same shape, only turned
const shSize = s => { const n = shNorm(s); return [Math.max(...n.map(p => p[0])) + 1, Math.max(...n.map(p => p[1])) + 1]; };
function makeShape(n) {
  for (;;) {
    const s = [[0, 0]], has = new Set(['0,0']);
    while (s.length < n) {
      const [x, y] = pick(s), [a, b] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), k = `${x + a},${y + b}`;
      if (!has.has(k)) { has.add(k); s.push([x + a, y + b]); }
    }
    const [w, h] = shSize(s);
    if (w <= 4 && h <= 4 && !shSame(s, shFlip(s))) return shNorm(s);                          // its mirror image must be a different shape
  }
}
const SPIN_CFG = [{ cells: [4, 5], opts: 2 }, { cells: [5, 5], opts: 3 }, { cells: [5, 6], opts: 4 }, { cells: [6, 7], opts: 4 }];
function makeSpin(d) {
  const cfg = SPIN_CFG[d];
  for (;;) {
    const n = R(cfg.cells[0], cfg.cells[1]), shape = makeShape(n), right = shTurn(shape, R(1, 3));
    if (shKey(right) === shKey(shape)) continue;
    const opts = [right], keys = new Set([shKey(shape), shKey(right)]);
    for (let t = 0; t < 80 && opts.length < cfg.opts; t++) {
      // mostly the mirror image; now and then another shape with as many squares
      const w = opts.length < 2 || Math.random() < 0.6 ? shTurn(shFlip(shape), R(0, 3)) : shTurn(makeShape(n), R(0, 3));
      if (keys.has(shKey(w)) || shSame(shape, w)) continue;
      keys.add(shKey(w)); opts.push(w);
    }
    if (opts.length < cfg.opts) continue;
    const mixed = shuffle(opts);
    return { shape, options: mixed, answer: mixed.indexOf(right) };
  }
}
const shSVG = (s, size = 120) => {
  const n = shNorm(s), [w, h] = shSize(n), u = 22, g = 2.4, m = Math.max(w, h, 4) * u;
  const ox = (m - w * u) / 2, oy = (m - h * u) / 2;
  return `<svg class="shp" width="${size}" height="${size}" viewBox="0 0 ${m} ${m}" aria-hidden="true">${n.map(([x, y]) => `<rect x="${ox + x * u + g / 2}" y="${oy + y * u + g / 2}" width="${u - g}" height="${u - g}" rx="4.6"/>`).join('')}</svg>`;
};

/* ---------- Line Up: who came where? ---------- */
const PEOPLE = ['Ana', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gia', 'Hugo', 'Iris', 'Jack'];
const PLACES = ['first', 'second', 'third', 'fourth', 'last'];
const placeName = (i, n) => i === n - 1 ? 'last' : PLACES[i];
const permsOf = a => a.length < 2 ? [a] : a.flatMap((x, i) => permsOf([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
const LINE_CFG = [
  { n: 3, kinds: ['beat'], ask: [0, 2], secs: 90 },
  { n: 4, kinds: ['beat', 'beat', 'not'], ask: [0, 3], secs: 100 },
  { n: 4, kinds: ['beat', 'not', 'next', 'mid'], ask: [0, 1, 2, 3], secs: 120 },
  { n: 5, kinds: ['beat', 'not', 'next', 'mid', 'mid'], ask: [0, 1, 2, 3, 4], secs: 180 },
];
/* a clue is true for a line-up o (o[0] = who came first) */
const clueTrue = (c, o) => {
  const p = c.who.map(x => o.indexOf(x));
  if (c.kind === 'beat') return p[0] < p[1];
  if (c.kind === 'next') return p[1] === p[0] + 1;
  if (c.kind === 'not') return p[0] !== c.at;
  return (p[0] > p[1] && p[0] < p[2]) || (p[0] > p[2] && p[0] < p[1]);                         // mid: between the two others
};
const clueText = (c, n) => {
  const [a, b, d] = c.who.map(x => `<b>${x}</b>`);
  if (c.kind === 'beat') return c.alt ? `${b} finished behind ${a}.` : `${a} finished ahead of ${b}.`;
  if (c.kind === 'next') return `${b} came right after ${a}.`;
  if (c.kind === 'not') return `${a} was not ${placeName(c.at, n)}.`;
  return `${a} finished between ${b} and ${d}.`;
};
function makeLineUp(d) {
  const cfg = LINE_CFG[d];
  for (;;) {
    const order = shuffle(PEOPLE).slice(0, cfg.n), all = permsOf(order), at = pick(cfg.ask), clues = [], seen = new Set();
    const open = cs => new Set(all.filter(o => cs.every(c => clueTrue(c, o))).map(o => o[at]));       // who could still be in that place
    for (let t = 0; t < 60 && open(clues).size > 1; t++) {
      const kind = pick(cfg.kinds);
      let c;
      if (kind === 'not') { const w = pick(order), i = pick([0, cfg.n - 1]); if (order[i] === w) continue; c = { kind, who: [w], at: i }; }
      else if (kind === 'next') { const i = R(0, cfg.n - 2); c = { kind, who: [order[i], order[i + 1]] }; }
      else if (kind === 'mid') { const i = R(1, cfg.n - 2), a = R(0, i - 1), b = R(i + 1, cfg.n - 1); c = { kind, who: [order[i], ...shuffle([order[a], order[b]])] }; }
      else { const i = R(0, cfg.n - 2), j = R(i + 1, cfg.n - 1); c = { kind, who: [order[i], order[j]], alt: Math.random() < 0.4 }; }
      const key = c.kind + c.who.join() + c.at;
      if (seen.has(key)) continue;
      seen.add(key);
      const before = all.filter(o => clues.every(x => clueTrue(x, o))).length, after = all.filter(o => clueTrue(c, o) && clues.every(x => clueTrue(x, o))).length;
      if (after < before) clues.push(c);                                                       // only clues that tell something new
    }
    for (let i = clues.length - 1; i >= 0; i--) { const less = clues.filter((_, k) => k !== i); if (open(less).size === 1) clues.splice(i, 1); }     // no clue too many
    if (open(clues).size !== 1 || clues.length < [2, 2, 2, 3][d] || clues.length > 5) continue;
    return { order, clues: shuffle(clues), at, answer: order[at], options: shuffle(order), n: cfg.n };
  }
}

/* ---------- Close Enough: estimate ---------- */
const round2 = v => { const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };       // two leading digits
const CLOSE_GEN = [
  () => pick([
    () => { const a = R(21, 98), b = R(21, 98); return [`${a} + ${b}`, a + b]; },
    () => { const b = R(12, 58), a = R(b + 25, b + 98); return [`${a} − ${b}`, a - b]; },
    () => { const a = R(3, 9), b = R(12, 39); return [`${a} × ${b}`, a * b]; },
  ])(),
  () => pick([
    () => { const a = R(12, 49), b = R(12, 39); return [`${a} × ${b}`, a * b]; },
    () => { const a = R(120, 890), b = R(120, 890); return [`${a} + ${b}`, a + b]; },
    () => { const b = R(4, 9), a = R(120, 780); return [`${a} ÷ ${b}`, a / b]; },
    () => { const p = pick([9, 11, 19, 21, 24, 26, 49, 51]), n = R(6, 60) * 10 + R(1, 9); return [`${p}% of ${n}`, p * n / 100]; },
  ])(),
  () => pick([
    () => { const a = R(23, 98), b = R(23, 98); return [`${a} × ${b}`, a * b]; },
    () => { const b = R(12, 48), a = R(600, 4900); return [`${a} ÷ ${b}`, a / b]; },
    () => { const p = R(12, 88), n = R(120, 990); return [`${p}% of ${n}`, p * n / 100]; },
    () => { const a = R(110, 480), b = R(6, 19); return [`${a} × ${b}`, a * b]; },
  ])(),
  () => pick([
    () => { const a = R(110, 790), b = R(23, 98); return [`${a} × ${b}`, a * b]; },
    () => { const a = R(23, 79); return [pw(a), a * a]; },
    () => { const p = R(12, 97), n = R(1200, 9800); return [`${p}% of ${n}`, p * n / 100]; },
    () => { const b = R(13, 89), a = R(4000, 48000); return [`${a} ÷ ${b}`, a / b]; },
    () => { const n = R(400, 9000); return [`√${n}`, Math.sqrt(n)]; },
  ])(),
];
const CLOSE_GAP = [0.3, 0.26, 0.2, 0.15];                          // how far apart the choices are
function makeClose(d) {
  for (;;) {
    const [t, a] = CLOSE_GEN[d]();
    if (a < 12) continue;
    const right = round2(a), g = CLOSE_GAP[d], slot = R(0, 3);       // slot = where the right one stands when sorted
    const opts = [0, 1, 2, 3].map(i => i === slot ? right : round2(right * (1 + g) ** (i - slot)));
    if (new Set(opts).size < 4) continue;
    const err = Math.abs(right - a), next = Math.min(...opts.filter(o => o !== right).map(o => Math.abs(o - a)));
    if (err * 2.5 > next) continue;                                  // the right one is clearly the closest
    return { t, a, options: opts, answer: slot };
  }
}

/* ================= how they play ================= */
GAMES.find(g => g.id === 'memory').nomath = true;
const secsLeftStats = (solved, tries) => [['Right', solved], ['Wrong', tries - solved]];
const LETTERS = 'ABCDEFGH';

let CLOCK = 'down';                                                       // down = a normal game, up = the puzzle of the day, none = no clock
const HINT_COST = 15;                                                  // seconds a hint costs
const hintBtn = () => `<button class="btn ghost" data-act="hint">${icon('bulb', 17)} Hint${CLOCK === 'none' ? '' : ` <small>${CLOCK === 'up' ? '+' : '−'}${HINT_COST} s</small>`}</button>`;
GAMES.push(
  {
    id: 'closest', name: 'Close Enough', tag: 'Estimate', color: '#ff7a66', icon: 'approx', unit: 'right',
    blurb: 'Do not work it out. Pick the number that is closest.',
    how: ['Round the numbers in your head, then pick.', '60 seconds. A wrong pick costs 3 seconds.'],
    modes: ['Plus, minus and small times', '2-digit times, percents', 'Bigger numbers, closer choices', 'Big numbers and square roots'],
    start(ctx) {
      let q = null, n = 0, tries = 0, lock = false;
      const cd = ctx.countdown(60, () => ctx.end({ score: n, answered: tries, correct: n, stats: secsLeftStats(n, tries) }));
      const next = () => {
        q = makeClose(ctx.d); lock = false;
        ctx.stage.innerHTML = `${qHTML(q)}<div class="qcap">is about…</div>
          <div class="opts4">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o.toLocaleString('en-US')}</b></button>`).join('')}</div>`;
      };
      const choose = i => {
        if (lock || i > 3) return;
        lock = true; tries++;
        const ok = i === q.answer, els = $$('.opt', ctx.stage), real = Math.round(q.a * 10) / 10;
        els[q.answer].classList.add('ok');
        if (ok) { n++; sfx('ok'); } else { els[i].classList.add('bad', 'shake'); sfx('bad'); cd.add(-3); }
        $('.qcap', ctx.stage).innerHTML = `exactly <b>${Number.isInteger(q.a) ? '' : '≈ '}${real.toLocaleString('en-US')}</b>`;
        ctx.hud({ score: n });
        ctx.later(next, ok ? 620 : 1700);
      };
      ctx.acts.pick = el => choose(+el.dataset.i);
      ctx.keys = e => { if (/^[1-4]$/.test(e.key)) { choose(+e.key - 1); return true; } return false; };
      ctx.hud({ score: 0, label: 'right' });
      next();
    },
  },
  {
    id: 'grid', name: 'Flash Grid', tag: 'Memory', color: '#35d7e6', icon: 'grid', unit: 'squares', nomath: true,
    blurb: 'Squares light up. Remember where, then tap them.',
    how: ['Each pattern you get right adds one more square.', '3 lives. Your score is the biggest pattern you remembered.'],
    modes: ['Starts with 3 squares', 'Starts with 4 on a bigger board', 'Starts with 6 squares', 'They light up one by one. Tap them in that order'],
    start(ctx) {
      const cfg = GRID_CFG[ctx.d];
      let k = cfg.k, lives = 3, best = 0, rounds = 0, right = 0, n = 0, cells = [], got = [], open = false;
      const hud = () => ctx.hud({ score: best, lives, label: 'squares' });
      const finish = () => ctx.end({ score: best, answered: rounds, correct: right, stats: [['Biggest pattern', best || '-'], ['Patterns right', `${right}/${rounds}`]] });
      const el = i => $(`.fcell[data-i="${i}"]`, ctx.stage);
      const cap = t => { $('.qcap', ctx.stage).innerHTML = t; };
      const ready = () => { open = true; cap(cfg.order ? 'Tap them in the same order' : `Tap the ${k} squares`); };
      const run = () => {
        n = gridSize(cfg.n, k); cells = makeGrid(n, k); got = []; open = false; hud();
        ctx.stage.innerHTML = `<div class="fgrid" style="--n:${n}">${Array.from({ length: n * n }, (_, i) => `<button class="fcell" data-act="cell" data-i="${i}" tabindex="-1"></button>`).join('')}</div><div class="qcap">Watch…</div>`;
        if (cfg.order) {
          const gap = Math.max(420, 640 - k * 20);
          cells.forEach((c, i) => {
            ctx.later(() => { el(c).classList.add('lit'); sfx('pop'); }, 550 + i * gap);
            ctx.later(() => el(c).classList.remove('lit'), 550 + i * gap + gap * 0.72);
          });
          ctx.later(ready, 550 + cells.length * gap);
        } else {
          ctx.later(() => { cells.forEach(c => el(c).classList.add('lit')); sfx('pop'); }, 450);
          ctx.later(() => { cells.forEach(c => el(c).classList.remove('lit')); ready(); }, 450 + cfg.ms + k * 90);
        }
      };
      ctx.acts.cell = b => {
        const i = +b.dataset.i;
        if (!open || got.includes(i)) return;
        const ok = cfg.order ? cells[got.length] === i : cells.includes(i);
        if (ok) {
          got.push(i); b.classList.add('hit'); if (cfg.order) b.textContent = got.length;
          if (got.length < k) { sfx('key'); return; }
          open = false; rounds++; right++; best = Math.max(best, k); k = Math.min(k + 1, 16); sfx('ok'); cap('<b>Right!</b> One more square…'); hud();
          ctx.later(run, 800);
        } else {
          open = false; rounds++; lives--; sfx('bad'); b.classList.add('miss', 'shake');
          cells.forEach((c, j) => { if (!got.includes(c)) { el(c).classList.add('was'); if (cfg.order) el(c).textContent = j + 1; } });
          cap('These were the squares'); hud();
          ctx.later(lives > 0 ? run : finish, 2000);
        }
      };
      run();
    },
  },
  {
    id: 'code', name: 'Code Breaker', tag: 'Logic', color: '#ff6fb1', icon: 'key', unit: 'points', nomath: true,
    blurb: 'Find the secret color code. Every try gives you a clue.',
    how: ['A full dot: right color, right place.', 'A ring: right color, wrong place.', '3 codes. Fewer tries give more points.'],
    modes: ['3 places, 4 colors', '4 places, 5 colors', '4 places, 6 colors', '4 places, 6 colors, a color can be there twice'],
    start(ctx) {
      const cfg = CODE_CFG[ctx.d], CODES = 3;
      let code = [], rows = [], cur = [], round = 0, score = 0, broke = 0, used = 0, lock = false;
      const peg = (c, extra = '') => c === undefined || c === null ? `<i class="peg empty" ${extra}></i>` : `<i class="peg" style="--c:${COLORS[c].c}" ${extra}>${c + 1}</i>`;
      const dots = r => `<span class="cdots">${Array.from({ length: cfg.len }, (_, i) => `<i class="${i < r.hit ? 'hit' : i < r.hit + r.near ? 'near' : ''}"></i>`).join('')}</span>`;
      const draw = msg => {
        const list = [];
        for (let i = 0; i < cfg.tries; i++) {
          const r = rows[i], now = i === rows.length && !lock;
          list.push(`<div class="crow ${r ? 'past' : now ? 'now' : ''} ${r && r.hit === cfg.len ? 'win' : ''}"><small>${i + 1}</small><span class="cpegs">${Array.from({ length: cfg.len }, (_, k) => r ? peg(r.guess[k]) : now ? peg(cur[k], `data-act="slot" data-i="${k}"`) : peg()).join('')}</span>${r ? dots(r) : '<span class="cdots none"></span>'}</div>`);
        }
        ctx.stage.innerHTML = `<div class="code"><div class="crows">${list.join('')}</div><div class="qcap">${msg || `<i class="lgd hit"></i> right place &nbsp; <i class="lgd near"></i> wrong place`}</div></div>`;
        const full = cur.filter(x => x !== null && x !== undefined).length === cfg.len;
        ctx.foot.innerHTML = `<div class="cpal">${COLORS.slice(0, cfg.cols).map((c, i) => `<button class="peg big ${!cfg.rep && cur.includes(i) ? 'usedup' : ''}" style="--c:${c.c}" data-act="color" data-i="${i}" tabindex="-1" title="${c.name}">${i + 1}</button>`).join('')}</div>
          <div class="cbtns"><button class="btn ghost" data-act="undo">${icon('back', 17)} Undo</button><button class="btn primary" data-act="check" ${full && !lock ? '' : 'disabled'}>Check ${kbd('Enter')}</button></div>`;
        ctx.hud({ score, label: 'points', text: `${tx('Code ', '')}${Math.min(round + 1, CODES)}/${CODES}` });
      };
      const fresh = () => { code = makeCode(cfg); rows = []; cur = Array(cfg.len).fill(null); lock = false; draw(); };
      const over = () => ctx.end({ score, answered: CODES, correct: broke, stats: [['Codes broken', `${broke}/${CODES}`], ['Tries per code', broke ? Math.round(used / broke * 10) / 10 : '-']] });
      const add = c => {
        if (lock || c >= cfg.cols || (!cfg.rep && cur.includes(c))) return;
        const i = cur.indexOf(null); if (i < 0) return;
        cur[i] = c; sfx('key'); draw();
      };
      const undo = () => { if (lock) return; for (let i = cfg.len - 1; i >= 0; i--) if (cur[i] !== null) { cur[i] = null; sfx('key'); draw(); return; } };
      const check = () => {
        if (lock || cur.includes(null)) return;
        const r = Object.assign({ guess: cur }, scoreGuess(code, cur));
        rows.push(r); cur = Array(cfg.len).fill(null);
        if (r.hit === cfg.len) {
          lock = true; broke++; used += rows.length;
          const pts = (cfg.tries - rows.length + 1) * 10; score += pts; sfx('win'); draw(`<b>You broke it!</b> +${pts} points`);
          round++; ctx.later(round < CODES ? fresh : over, 1700);
        } else if (rows.length >= cfg.tries) {
          lock = true; sfx('lose'); draw(`The code was <span class="cpegs in">${code.map(c => peg(c)).join('')}</span>`);
          round++; ctx.later(round < CODES ? fresh : over, 3200);
        } else { sfx('pop'); draw(); }
      };
      ctx.acts.color = el => add(+el.dataset.i);
      ctx.acts.slot = el => { const i = +el.dataset.i; if (!lock && cur[i] !== null) { cur[i] = null; sfx('key'); draw(); } };
      ctx.acts.undo = undo; ctx.acts.check = check;
      ctx.keys = e => {
        if (/^[1-6]$/.test(e.key)) { add(+e.key - 1); return true; }
        if (e.key === 'Backspace') { undo(); return true; }
        if (e.key === 'Enter') { check(); return true; }
        return false;
      };
      fresh();
    },
  },
  {
    id: 'sudoku', name: 'Mini Sudoku', tag: 'Logic', color: '#4da3ff', icon: 'hash', unit: 'solved', nomath: true,
    blurb: 'Small sudokus. No number twice in a row, a column or a box.',
    how: ['Pick an empty square, then a number.', 'A number that cannot be there turns red.', 'Solve as many as you can before the time is up.'],
    modes: ['4 × 4, an easy start · 2 minutes', '4 × 4, fewer numbers · 2½ minutes', '6 × 6 · 5 minutes', '6 × 6, very few numbers · 7 minutes'],
    start(ctx) {
      const cfg = SUDOKU_CFG[ctx.d], N = cfg.n, peers = sudokuPeers(cfg);
      let P = null, g = [], sel = -1, solved = 0, skipped = 0, hints = 0, lock = false;
      const clash = i => g[i] && peers[i].some(j => g[j] === g[i]);
      const draw = cls => {
        ctx.stage.innerHTML = `<div class="sud n${N} ${cls || ''}" style="--n:${N}">${g.map((v, i) => {
          const r = Math.floor(i / N), c = i % N, near = sel >= 0 && (peers[sel].includes(i));
          return `<button class="scell ${P.puzzle[i] ? 'given' : ''} ${i === sel ? 'sel' : near ? 'near' : ''} ${v && sel >= 0 && g[sel] === v ? 'same' : ''} ${!P.puzzle[i] && clash(i) ? 'clash' : ''} ${(c + 1) % cfg.bw === 0 && c < N - 1 ? 'br' : ''} ${(r + 1) % cfg.bh === 0 && r < N - 1 ? 'bb' : ''}" data-act="cell" data-i="${i}" tabindex="-1">${v || ''}</button>`;
        }).join('')}</div>`;
        const count = v => g.filter(x => x === v).length;
        ctx.foot.innerHTML = `<div class="spad" style="--n:${N}">${Array.from({ length: N }, (_, i) => `<button class="key ${count(i + 1) >= N ? 'off' : ''}" data-act="num" data-v="${i + 1}" tabindex="-1">${i + 1}</button>`).join('')}</div>
          <div class="cbtns"><button class="btn ghost" data-act="num" data-v="0">${icon('back', 17)} Erase</button>${hintBtn()}<button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button></div>`;
      };
      const firstFree = () => g.findIndex(v => !v);
      const fresh = () => { untell(ctx); P = ctx.make(() => makeSudoku(ctx.d)); g = P.puzzle.slice(); sel = firstFree(); lock = false; draw(); };
      const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: solved, answered: solved + skipped, correct: solved, stats: [['Solved', solved], ['Skipped', skipped], ['Hints', hints]] }));
      ctx.acts.hint = () => {
        if (lock) return;
        const w = sudokuWhy(g, P.solution, P.puzzle, cfg, sel); if (!w) return;
        sel = w.i; hints++; cd.add(-HINT_COST); g[sel] = 0; put(w.v);
        if (!lock) { const c = $$('.scell', ctx.stage); tell(ctx, w.say, [c[w.i]], w.look.map(i => c[i])); }
      };
      const put = v => {
        if (lock || sel < 0 || P.puzzle[sel]) return;
        g[sel] = g[sel] === v ? 0 : v;
        if (g[sel] && clash(sel)) sfx('bad'); else sfx('key');
        if (g.every(Boolean) && !g.some((_, i) => clash(i))) {
          lock = true; solved++; sel = -1; ctx.hud({ score: solved }); sfx('win'); draw('ok'); ctx.later(fresh, 1000);
        } else draw();
      };
      ctx.keep = { get: () => g, set: x => { g = x; sel = firstFree(); draw(); } };
      ctx.acts.cell = el => { if (lock) return; sel = +el.dataset.i; sfx('key'); draw(); };
      ctx.acts.num = el => put(+el.dataset.v);
      ctx.acts.skip = () => { if (lock) return; skipped++; sfx('pop'); fresh(); };
      ctx.keys = e => {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key];
        if (step) { if (lock) return true; const t = Math.max(0, sel) + step; if (t >= 0 && t < N * N && (Math.abs(step) > 1 || Math.floor(t / N) === Math.floor(Math.max(0, sel) / N))) { sel = t; draw(); } return true; }
        if (/^[1-9]$/.test(e.key)) { if (+e.key <= N) put(+e.key); return true; }
        if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { put(0); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'lights', name: 'Lights Out', tag: 'Logic', color: '#ffd166', icon: 'power', unit: 'solved', nomath: true,
    blurb: 'Turn every light off. Each tap also flips the lights next to it.',
    how: ['Think a few taps ahead. The order of the taps does not matter.', 'Tapping the same light twice changes nothing.', 'Stuck? A hint shows you a right tap.'],
    modes: ['3 × 3, 2 or 3 taps · 90 seconds', '3 × 3, 4 or 5 taps · 2 minutes', '4 × 4 · 2½ minutes', '5 × 5 · 3 minutes'],
    start(ctx) {
      const cfg = LIGHTS_CFG[ctx.d];
      let P = null, g = [], taps = 0, solved = 0, skipped = 0, clean = 0, hints = 0, helped = false, lock = false;
      const draw = cls => {
        ctx.stage.innerHTML = `<div class="lights ${cls || ''}" style="--n:${P.n}">${g.map((v, i) => `<button class="lamp ${v ? 'on' : ''}" data-act="lamp" data-i="${i}" tabindex="-1"></button>`).join('')}</div><div class="qcap" id="lcap"></div>
          <div class="t24-tools">${hintBtn()}<button class="btn ghost" data-act="again">${icon('undo', 17)} Restart</button><button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button></div>`;
        cap();
      };
      const cap = t => { $('#lcap').innerHTML = t || `<b>${taps}</b> tap${taps === 1 ? '' : 's'} · can be done in <b>${P.taps}</b>`; };
      const fresh = () => { untell(ctx); P = ctx.make(() => makeLights(ctx.d)); g = P.grid.slice(); taps = 0; helped = false; lock = false; draw(); };
      const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: solved, answered: solved + skipped, correct: solved, stats: [['No wasted tap', clean], ['Skipped', skipped], ['Hints', hints]] }));
      ctx.acts.hint = () => {
        if (lock) return;
        const way = lightsSolve(g, P.n), c = $$('.lamp', ctx.stage); if (!way || !way.length) return;
        hints++; helped = true; cd.add(-HINT_COST); ctx.acts.lamp(c[way[0]]);
        if (!lock) tell(ctx, `This tap is part of the shortest way. After it, ${way.length - 1} more to go.`, [c[way[0]]]);
      };
      ctx.keep = { get: () => [g, taps, helped], set: x => { [g, taps, helped] = x; draw(); } };
      ctx.acts.lamp = el => {
        if (lock) return;
        lightsTap(g, P.n, +el.dataset.i); taps++;
        $$('.lamp', ctx.stage).forEach((b, i) => b.classList.toggle('on', !!g[i]));
        if (g.some(Boolean)) { sfx('key'); cap(); return; }
        const good = taps <= P.taps && !helped; lock = true; solved++; if (good) clean++;
        sfx('ok'); $('.lights', ctx.stage).classList.add('ok'); ctx.hud({ score: solved });
        cap(good ? '<b>Perfect!</b> Not one tap too many' : `<b>Solved</b> in ${taps} taps`);
        ctx.later(fresh, 1000);
      };
      ctx.acts.again = () => { if (lock) return; g = P.grid.slice(); taps = 0; sfx('pop'); draw(); };
      ctx.acts.skip = () => { if (lock) return; skipped++; sfx('pop'); fresh(); };
      ctx.keys = e => { if (e.key === 'r' || e.key === 'R') { ctx.acts.again(); return true; } return false; };
      ctx.hud({ score: 0, label: 'solved' });
      fresh();
    },
  },
  {
    id: 'trap', name: 'Color Trap', tag: 'Focus', color: '#b07cff', icon: 'drop', unit: 'right', nomath: true,
    blurb: 'The word says one color, the paint is another. Do not fall for it.',
    how: ['Read the rule, then answer fast.', '60 seconds. A wrong answer costs 3 seconds.'],
    modes: ['Is the word written in its own color? Yes or no', 'Pick the color of the paint', 'The rule keeps changing: paint or word', '6 colors, the rule and the buttons keep changing'],
    start(ctx) {
      const d = ctx.d;
      let q = null, n = 0, tries = 0, run = 0, top = 0, lock = false;
      const cd = ctx.countdown(60, () => ctx.end({ score: n, answered: tries, correct: n, stats: [...secsLeftStats(n, tries), ['Best run', top]] }));
      const next = () => {
        q = makeTrap(d, q); lock = false;
        const rule = d === 0 ? 'Is the word written in its own color?' : q.ask === 'ink' ? 'Which color is the <b>paint</b>?' : 'Which color does the <b>word</b> say?';
        ctx.stage.innerHTML = `<div class="trap ${d > 1 ? q.ask : ''}"><div class="trule">${rule}</div><div class="tword" style="color:${COLORS[q.ink].c}">${COLORS[q.word].name}</div>
          <div class="topts ${d === 0 ? 'two2' : q.options.length > 4 ? 'six' : ''}">${d === 0 ? `<button class="opt" data-act="pick" data-i="0"><b>No</b></button><button class="opt" data-act="pick" data-i="1"><b>Yes</b></button>` : q.options.map(i => `<button class="opt" data-act="pick" data-i="${i}"><b>${COLORS[i].name}</b></button>`).join('')}</div></div>`;
      };
      const choose = i => {
        if (lock) return;
        lock = true; tries++;
        const ok = i === q.answer, el = k => $(`.opt[data-i="${k}"]`, ctx.stage);
        el(q.answer).classList.add('ok');
        if (ok) { n++; run++; top = Math.max(top, run); sfx('ok'); } else { run = 0; el(i).classList.add('bad', 'shake'); sfx('bad'); cd.add(-3); }
        ctx.hud({ score: n });
        ctx.later(next, ok ? 230 : 1000);
      };
      ctx.acts.pick = el => choose(+el.dataset.i);
      ctx.keys = e => {
        if (d === 0) {
          if (e.key === 'ArrowLeft' || e.key === '1' || e.key === 'n') { choose(0); return true; }
          if (e.key === 'ArrowRight' || e.key === '2' || e.key === 'y') { choose(1); return true; }
        } else if (/^[1-6]$/.test(e.key) && q.options[+e.key - 1] !== undefined) { choose(q.options[+e.key - 1]); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'right' });
      next();
    },
  },
  {
    id: 'spin', name: 'Spin', tag: 'Space', color: '#3ddc97', icon: 'spin', unit: 'right', nomath: true,
    blurb: 'Turn the shape in your head. Which one is the same?',
    how: ['The right one is only turned. The others are mirrored or different.', '75 seconds. A wrong pick costs 4 seconds.'],
    modes: ['2 choices, small shapes', '3 choices', '4 choices', '4 choices, bigger shapes'],
    start(ctx) {
      let q = null, n = 0, tries = 0, lock = false;
      const cd = ctx.countdown(75, () => ctx.end({ score: n, answered: tries, correct: n, stats: secsLeftStats(n, tries) }));
      const next = () => {
        q = makeSpin(ctx.d); lock = false;
        ctx.stage.innerHTML = `<div class="spin"><div class="spin-t">${shSVG(q.shape, 150)}</div><div class="qcap">Which one is this shape, only turned?</div>
          <div class="spin-o o${q.options.length}">${q.options.map((s, i) => `<button class="opt shape" data-act="pick" data-i="${i}">${shSVG(s, 108)}<small>${LETTERS[i]}</small></button>`).join('')}</div></div>`;
      };
      const choose = i => {
        if (lock || i >= q.options.length) return;
        lock = true; tries++;
        const ok = i === q.answer, els = $$('.opt', ctx.stage);
        els[q.answer].classList.add('ok');
        if (ok) { n++; sfx('ok'); } else { els[i].classList.add('bad', 'shake'); sfx('bad'); cd.add(-4); }
        ctx.hud({ score: n });
        ctx.later(next, ok ? 450 : 1700);
      };
      ctx.acts.pick = el => choose(+el.dataset.i);
      ctx.keys = e => {
        const i = /^[1-4]$/.test(e.key) ? +e.key - 1 : 'abcd'.indexOf(e.key.toLowerCase());
        if (e.key.length === 1 && i >= 0) { choose(i); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'right' });
      next();
    },
  },
  {
    id: 'lineup', name: 'Line Up', tag: 'Logic', color: '#ff9340', icon: 'podium', unit: 'right', nomath: true,
    blurb: 'A race is over. Read the clues and work out who came where.',
    how: ['The clues are always enough to know the answer.', 'A wrong answer costs 5 seconds.'],
    modes: ['3 runners · 90 seconds', '4 runners · 100 seconds', '4 runners, trickier clues · 2 minutes', '5 runners · 3 minutes'],
    start(ctx) {
      let q = null, n = 0, tries = 0, lock = false;
      const cd = ctx.countdown(LINE_CFG[ctx.d].secs, () => ctx.end({ score: n, answered: tries, correct: n, stats: secsLeftStats(n, tries) }));
      const next = () => {
        q = makeLineUp(ctx.d); lock = false;
        ctx.stage.innerHTML = `<div class="line"><div class="clues">${q.clues.map(c => `<div>${clueText(c, q.n)}</div>`).join('')}</div>
          <div class="line-q">Who came <b>${placeName(q.at, q.n)}</b>?</div>
          <div class="line-o">${q.options.map(p => `<button class="opt" data-act="pick" data-p="${p}"><b>${p}</b></button>`).join('')}</div></div>`;
      };
      const choose = p => {
        if (lock || !p) return;
        lock = true; tries++;
        const ok = p === q.answer, el = x => $(`.opt[data-p="${x}"]`, ctx.stage);
        el(q.answer).classList.add('ok');
        if (ok) { n++; sfx('ok'); } else { el(p).classList.add('bad', 'shake'); sfx('bad'); cd.add(-5); whyCard(ctx, cd, `<p class="yes">${icon('check', 16)}<span><b>${q.answer}</b> came ${placeName(q.at, q.n)}. This order fits all the clues:<br>${q.order.map((x, i) => `<span class="nw">${i + 1}. ${x === q.answer ? `<b>${x}</b>` : x}</span>`).join('')}</span></p>`, next); return; }
        ctx.hud({ score: n });
        ctx.later(next, 650);
      };
      ctx.acts.pick = el => choose(el.dataset.p);
      ctx.keys = e => { if (/^[1-5]$/.test(e.key)) { choose(q.options[+e.key - 1]); return true; } return false; };
      ctx.hud({ score: 0, label: 'right' });
      next();
    },
  },
);
