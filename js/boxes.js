/* Brain Gym 3.3: four more games. Boxes (cut the board into boxes), Slide (slide the tiles into order), Magic Square (find the missing numbers) and Towers (move the tower). */

/* ==================== Boxes ==================== */
/* n = the side of the board, max = the biggest box */
const BOX_CFG = [{ n: 4, secs: 90, max: 6 }, { n: 5, secs: 150, max: 8 }, { n: 6, secs: 240, max: 10 }, { n: 7, secs: 360, max: 12 }];
/* a box is { r, c, h, w }: its top left square, its height and its width */
const boxCells = (b, n) => { const o = []; for (let y = b.r; y < b.r + b.h; y++) for (let x = b.c; x < b.c + b.w; x++) o.push(y * n + x); return o; };
const boxOf = (a, b, n) => { const r1 = Math.floor(a / n), c1 = a % n, r2 = Math.floor(b / n), c2 = b % n; return { r: Math.min(r1, r2), c: Math.min(c1, c2), h: Math.abs(r1 - r2) + 1, w: Math.abs(c1 - c2) + 1 }; };
const boxSame = (a, b) => a.r === b.r && a.c === b.c && a.h === b.h && a.w === b.w;
/* what a box is: ok, size (wrong number of squares), two (more than one number), none (no number) */
const boxState = (P, b) => { const cs = boxCells(b, P.n), cl = cs.filter(j => P.nums[j]); return cl.length !== 1 ? (cl.length ? 'two' : 'none') : P.nums[cl[0]] === cs.length ? 'ok' : 'size'; };
const boxDone = (P, boxes) => boxes.every(b => boxState(P, b) === 'ok') && boxes.reduce((s, b) => s + b.h * b.w, 0) === P.n * P.n;
/* every box that fits around the number on square i. blocked = squares that are taken */
function boxFits(P, i, blocked) {
  const n = P.n, v = P.nums[i], r0 = Math.floor(i / n), c0 = i % n, out = [];
  for (let h = 1; h <= v; h++) {
    if (v % h) continue;
    const w = v / h; if (h > n || w > n) continue;
    for (let r = Math.max(0, r0 - h + 1); r <= Math.min(r0, n - h); r++) for (let c = Math.max(0, c0 - w + 1); c <= Math.min(c0, n - w); c++) {
      const b = { r, c, h, w }; if (boxCells(b, n).every(j => j === i || (!P.nums[j] && !(blocked && blocked.has(j))))) out.push(b);
    }
  }
  return out;
}
/* how many answers a board has (it stops at cap) */
function boxCount(P, cap = 2) {
  const n = P.n, clues = seqTo(n * n).filter(i => P.nums[i]), cands = clues.map(i => boxFits(P, i).map(b => boxCells(b, n)));
  const used = new Array(n * n).fill(false), done = clues.map(() => false); let count = 0;
  const go = () => {
    const f = used.indexOf(false); if (f < 0) { count++; return; }
    for (let k = 0; k < clues.length; k++) {
      if (done[k]) continue;
      for (const cs of cands[k]) {
        if (!cs.includes(f) || cs.some(j => used[j])) continue;
        cs.forEach(j => { used[j] = true; }); done[k] = true; go(); done[k] = false; cs.forEach(j => { used[j] = false; });
        if (count >= cap) return;
      }
    }
  };
  go(); return count;
}
/* cuts the board into boxes by chance, square after square. Bigger boxes are picked more often */
function boxCut(n, max) {
  const used = new Array(n * n).fill(false), boxes = [];
  for (let f = 0; f < n * n; f++) {
    if (used[f]) continue;
    const r = Math.floor(f / n), c = f % n, opts = []; let room = 0; while (c + room < n && !used[f + room]) room++;
    for (let w = 1; w <= room; w++) for (let h = 1; r + h <= n && w * h <= max; h++) opts.push({ r, c, h, w });
    const big = opts.filter(b => b.h * b.w > 1), pool = big.length ? big.flatMap(b => (b.h > 1 && b.w > 1 ? [b, b, b] : [b])) : opts, b = pick(pool);
    boxCells(b, n).forEach(j => { used[j] = true; }); boxes.push(b);
  }
  return boxes;
}
function makeBoxes(d) {
  const cfg = BOX_CFG[d], n = cfg.n;
  for (let t = 0; ; t++) {
    const sol = boxCut(n, cfg.max), ones = sol.filter(b => b.h * b.w === 1).length, lines = sol.filter(b => b.h === 1 || b.w === 1).length;
    if (t < 500 && (ones > (n > 5 ? 2 : 1) || lines > sol.length * 0.7 || sol.length > n * 2)) continue;
    for (let k = 0; k < 5; k++) {
      const nums = new Array(n * n).fill(0); sol.forEach(b => { nums[pick(boxCells(b, n))] = b.h * b.w; });
      const P = { n, nums, sol }; if (boxCount(P) === 1) return P;
    }
  }
}
/* the next box a person can find: { b, i: the square of its number, say }. boxes = what is drawn */
function boxWhy(P, boxes) {
  const n = P.n, good = boxes.filter(b => P.sol.some(s => boxSame(s, b))), blocked = new Set(good.flatMap(b => boxCells(b, n)));
  let best = null;
  for (const s of P.sol) {
    if (good.some(b => boxSame(s, b))) continue;
    const i = boxCells(s, n).find(j => P.nums[j]), f = boxFits(P, i, blocked).length;
    if (!best || f < best.f) best = { s, i, f };
  }
  if (!best) return null;
  const v = P.nums[best.i];
  return { b: best.s, i: best.i, say: v === 1 ? 'A 1 is a box of one square.' : best.f === 1 ? `Only one box of ${v} fits around this ${v}.` : `The ${v} goes like this. Any other box here leaves no room for the rest.` };
}

/* ==================== Slide ==================== */
/* mix = how many slides away from the right order the board starts. 0 = mixed well */
const SLIDE_CFG = [{ n: 3, mix: 10, secs: 90 }, { n: 3, mix: 0, secs: 150 }, { n: 4, mix: 26, secs: 240 }, { n: 4, mix: 0, secs: 420 }];
/* t = the tile on every square, 0 is the empty square */
const slideHome = n => seqTo(n * n).map(i => (i + 1) % (n * n));
const slideDone = t => t.every((v, i) => v === (i + 1) % t.length);
/* the tile on square i slides towards the empty square, and takes the tiles between along. null = it cannot move */
function slideMove(t, n, i) {
  const g = t.indexOf(0); if (i === g || !(i >= 0 && i < t.length)) return null;
  const row = Math.floor(i / n) === Math.floor(g / n), col = i % n === g % n; if (!row && !col) return null;
  const s = Math.sign(i - g) * (row ? 1 : n), o = t.slice();
  for (let x = g; x !== i; x += s) o[x] = o[x + s];
  o[i] = 0; return o;
}
function makeSlide(d) {
  const cfg = SLIDE_CFG[d], n = cfg.n, need = cfg.mix ? (n === 3 ? 4 : 7) : n * n - 3;
  for (;;) {
    let t = slideHome(n), prev = -1;
    for (let k = 0, steps = cfg.mix || 150 + R(0, 1); k < steps; k++) { const g = t.indexOf(0), j = pick(gridNext(g, n).filter(x => x !== prev)); prev = g; t = slideMove(t, n, j); }
    if (t.filter((v, i) => v && v !== i + 1).length >= need) return { n, t };
  }
}
/* the tiles are brought home in steps: a step is done before the next begins, and stays as it is */
const SLIDE_STEPS = { 3: [[1, 2, 3], [4, 7], [5, 6, 8]], 4: [[1, 2], [3, 4], [5, 9, 13], [6, 7, 8], [10, 11, 12, 14, 15]] };
const SLIDE_SAY = {
  3: ['First the top row: 1, 2 and 3.', 'Now the left side: 4 and 7.', 'The last three turn in a circle.'],
  4: ['First 1 and 2.', 'Now 3 and 4. They go in one after the other.', 'Now the left side: 5, 9 and 13.', 'Now 6, 7 and 8.', 'The last five turn around until they fit.'],
};
/* the next tile to slide: { i: its square, k: which step, say }. It looks for the shortest way to finish the step it is in */
function slideWhy(t, n) {
  const st = SLIDE_STEPS[n], k = st.findIndex(s => s.some(v => t[v - 1] !== v)); if (k < 0) return null;
  const wall = new Set(st.slice(0, k).flat().map(v => v - 1)), tiles = st[k];
  const start = [t.indexOf(0), ...tiles.map(v => t.indexOf(v))], seen = new Map([[start.join(','), -1]]), todo = [start];
  for (let q = 0; q < todo.length; q++) {
    const s = todo[q], first = seen.get(s.join(','));
    if (tiles.every((v, x) => s[x + 1] === v - 1)) return { i: first, k, say: `${SLIDE_SAY[n][k]} Slide the ${t[first]}.` };
    for (const j of gridNext(s[0], n)) {
      if (wall.has(j)) continue;
      const o = s.slice(), x = s.indexOf(j, 1); if (x > 0) o[x] = s[0]; o[0] = j;
      const key = o.join(','); if (!seen.has(key)) { seen.set(key, first < 0 ? j : first); todo.push(o); }
    }
  }
  return null;
}

/* ==================== the screens ==================== */
const BOX_HUES = [265, 200, 150, 42, 330, 95, 18, 228, 176, 300];
/* the boxes that lie on a board. pre = a box that is being drawn, newest = the one that was just put down */
function boxRects(P, boxes, pre, newest = -1) {
  const n = P.n, clues = seqTo(n * n).filter(i => P.nums[i]);
  const one = (b, cls) => {
    const st = boxState(P, b), k = st === 'ok' ? clues.indexOf(boxCells(b, n).find(j => P.nums[j])) : 0;
    return `<i class="box-r ${st === 'ok' ? 'ok' : 'bad'} ${cls}" style="left:${(b.c / n * 100).toFixed(3)}%;top:${(b.r / n * 100).toFixed(3)}%;width:${(b.w / n * 100).toFixed(3)}%;height:${(b.h / n * 100).toFixed(3)}%;--hue:${BOX_HUES[k % BOX_HUES.length]}"></i>`;
  };
  return boxes.map((b, k) => one(b, k === newest ? 'new' : '')).join('') + (pre ? one(pre, 'pre') : '');
}
const boxBoard = (P, boxes = [], cls = '') => `<div class="box-b ${cls}" style="--n:${P.n}"><div class="box-l">${boxRects(P, boxes)}</div><div class="box-g">${P.nums.map(v => `<span class="box-c">${v ? `<b>${v}</b>` : ''}</span>`).join('')}</div></div>`;
const BOX_SAY = {
  size: (P, b) => `This box has ${b.h * b.w} squares, but its number is ${P.nums[boxCells(b, P.n).find(j => P.nums[j])]}.`,
  two: () => 'A box holds only one number. This one has more.',
  none: () => 'This box has no number in it.',
};
/* the board of Slide. keys: true = the tiles of the game, a list { tile: key } = tiles to tap in a lesson, nothing = a picture */
const slideBoard = (n, t, cls = '', keys = null) => `<div class="sl-b ${cls}" style="--n:${n}">${t.map((v, i) => {
  if (!v) return '';
  const at = `class="sl-t ${v === i + 1 ? 'home' : ''} ${keys && keys !== true && keys[v] ? 'ask' : ''}" style="--x:${i % n};--y:${Math.floor(i / n)}"`;
  return keys === true ? `<button ${at} data-act="slide" data-v="${v}" tabindex="-1">${v}</button>` : keys && keys[v] ? `<button ${at} data-act="h" data-h="${keys[v]}" tabindex="-1">${v}</button>` : `<span ${at}>${v}</span>`;
}).join('')}</div>`;

GAMES.push(
  {
    id: 'boxes', name: 'Boxes', tag: 'Logic', cat: 'logic', color: '#b07cff', icon: 'boxes', unit: 'solved',
    blurb: 'Cut the board into boxes. Every box holds one number, and that is how many squares it has.',
    modes: ['4 × 4 · 1½ minutes', '5 × 5 · 2½ minutes', '6 × 6 · 4 minutes', '7 × 7 · 6 minutes'],
    start(ctx) {
      const cfg = BOX_CFG[ctx.d], N = cfg.n;
      let P = null, boxes = [], from = -1, cur = -1, note = '', newest = -1;
      const paint = () => {
        const pre = from >= 0 && cur !== from ? boxOf(from, cur, N) : null;
        $('.box-l', ctx.stage).innerHTML = boxRects(P, boxes, pre, newest); newest = -1;
        const fit = boxes.filter(b => boxState(P, b) === 'ok').reduce((s, b) => s + b.h * b.w, 0);
        $('#boxcap').innerHTML = pre ? `${pre.h} × ${pre.w} = <b>${pre.h * pre.w}</b> squares` : note || `<b>${fit}</b> of ${N * N} squares are in a box that fits`;
        if (!pre && !T.lock && boxDone(P, boxes)) { $('.box-b', ctx.stage).classList.add('ok'); T.won(); }
      };
      /* a new box takes the place of every box it lies on */
      const put = (b, quiet) => {
        const cs = boxCells(b, N); boxes = boxes.filter(o => !boxCells(o, N).some(j => cs.includes(j))); boxes.push(b); newest = boxes.length - 1;
        const st = boxState(P, b); note = st === 'ok' ? '' : `<span class="r">${BOX_SAY[st](P, b)}</span>`;
        if (!quiet) sfx(st === 'ok' ? 'key' : 'pop');
      };
      const fresh = () => {
        untell(ctx);
        P = ctx.make(() => makeBoxes(ctx.d)); boxes = []; from = cur = -1; note = '';
        ctx.stage.innerHTML = `${boxBoard(P)}<div class="qcap" id="boxcap"></div>${boardTools('hint', 'again', 'skip')}`;
        const b = $('.box-b', ctx.stage);
        const at = (e, clamp) => { const r = b.getBoundingClientRect(); let x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); if (clamp) { x = Math.max(0, Math.min(N - 1, x)); y = Math.max(0, Math.min(N - 1, y)); } return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
        b.onpointerdown = e => { if (T.lock) return; const i = at(e); if (i < 0) return; untell(ctx); try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ } from = cur = i; note = ''; };
        b.onpointermove = e => { if (from < 0) return; const i = at(e, true); if (i !== cur) { cur = i; paint(); } };
        /* a pull draws a box. A tap takes a box away, or makes a box of one square */
        b.onpointerup = () => {
          if (from < 0) return;
          const a = from, z = cur; from = cur = -1; if (T.lock) return;
          const k = a === z ? boxes.findIndex(o => boxCells(o, N).includes(a)) : -1;
          if (k >= 0) { boxes.splice(k, 1); sfx('pop'); } else put(boxOf(a, z, N));
          paint();
        };
        b.onpointercancel = () => { from = cur = -1; paint(); };
        paint();
      };
      /* a hint draws one box of the answer */
      const hint = () => {
        const h = boxWhy(P, boxes); if (!h) return;
        put(h.b, true); note = ''; paint();
        if (!T.lock) tell(ctx, h.say, [$$('.box-r', ctx.stage).pop()]);
      };
      ctx.keep = { get: () => boxes, set: x => { boxes = x; paint(); } };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { boxes = []; note = ''; paint(); } });
      fresh();
    },
  },
  {
    id: 'slide', name: 'Slide', tag: 'Logic', cat: 'logic', color: '#ffd166', icon: 'slide', unit: 'solved',
    blurb: 'Slide the tiles into the empty square until all numbers are in order.',
    modes: ['3 × 3, almost in order · 1½ minutes', '3 × 3, mixed well · 2½ minutes', '4 × 4, a little mixed · 4 minutes', '4 × 4, mixed well · 7 minutes'],
    start(ctx) {
      const cfg = SLIDE_CFG[ctx.d], N = cfg.n;
      let P = null, t = [], moves = 0, down = null, swiped = false;
      const tile = v => $(`.sl-t[data-v="${v}"]`, ctx.stage);
      const paint = () => {
        $$('.sl-t', ctx.stage).forEach(el => { const v = +el.dataset.v, i = t.indexOf(v); el.style.setProperty('--x', i % N); el.style.setProperty('--y', Math.floor(i / N)); el.classList.toggle('home', v === i + 1); el.classList.remove('next'); });
        $('#slcap').innerHTML = `<b>${moves}</b> ${moves === 1 ? 'slide' : 'slides'}`;
        if (!T.lock && slideDone(t)) { $('.sl-b', ctx.stage).classList.add('ok'); T.won(); }
      };
      const move = i => {
        if (T.lock) return true;
        const o = slideMove(t, N, i); if (!o) return false;
        untell(ctx); t = o; moves++; sfx('key'); paint(); return true;
      };
      const fresh = () => {
        untell(ctx);
        P = ctx.make(() => makeSlide(ctx.d)); t = P.t.slice(); moves = 0;
        ctx.stage.innerHTML = `${slideBoard(N, t, '', true)}<div class="qcap" id="slcap"></div>${boardTools('hint', 'back', 'skip')}`;
        /* a tile can be pushed with the finger too: a short pull towards the empty square is enough */
        const b = $('.sl-b', ctx.stage);
        b.onpointerdown = e => { swiped = false; const el = e.target.closest ? e.target.closest('.sl-t') : null; down = el ? { v: +el.dataset.v, x: e.clientX, y: e.clientY } : null; };
        b.onpointermove = e => {
          if (!down || T.lock) return;
          const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
          const i = t.indexOf(down.v), g = t.indexOf(0), flat = Math.abs(dx) > Math.abs(dy), on = (flat ? dx : dy) > 0; down = null;
          const line = flat ? Math.floor(i / N) === Math.floor(g / N) : i % N === g % N;
          if (line && (g > i) === on) { swiped = true; move(i); }
        };
        b.onpointerup = b.onpointercancel = () => { down = null; };
        paint();
      };
      ctx.acts.slide = el => { if (swiped) { swiped = false; return; } if (!move(t.indexOf(+el.dataset.v)) && !T.lock) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } };
      /* an arrow key slides the tile that can go that way */
      ctx.keys = e => {
        const g = t.indexOf(0), i = { ArrowLeft: g % N < N - 1 ? g + 1 : -1, ArrowRight: g % N > 0 ? g - 1 : -1, ArrowUp: g + N, ArrowDown: g - N }[e.key];
        if (i === undefined) return false;
        move(i); return true;
      };
      /* a hint shows the next tile and says which step you are in */
      const hint = () => {
        const h = slideWhy(t, N); if (!h) return;
        const el = tile(t[h.i]); if (!el) return;
        el.classList.add('next'); if (!T.lock) tell(ctx, h.say, [el]);
      };
      ctx.keep = { get: () => [t, moves], set: x => { t = x[0]; moves = x[1]; paint(); } };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { t = P.t.slice(); moves = 0; paint(); } });
      fresh();
    },
  },
);

/* ==================== Magic Square ==================== */
/* holes = the empty squares (a 4 × 4 square cannot be found any more with 9), k and add = every number is taken times k, plus add. show = the line to add is marked */
const MAGIC_CFG = [{ n: 3, holes: 3, k: [1, 1], add: [0, 5], show: true, secs: 90 }, { n: 3, holes: 5, k: [2, 3], add: [0, 9], show: false, secs: 120 }, { n: 4, holes: 6, k: [1, 1], add: [0, 6], show: false, secs: 150 }, { n: 4, holes: 8, k: [2, 3], add: [0, 12], show: false, secs: 210 }];
const MAGIC_COST = 5;
const MAGIC_BASE = { 3: [8, 1, 6, 3, 5, 7, 4, 9, 2], 4: [16, 3, 2, 13, 5, 10, 11, 8, 9, 6, 7, 12, 4, 15, 14, 1] };
/* every row, every column and the two diagonals, each with its name */
const magicLines = n => [
  ...seqTo(n).map(r => ({ kind: 'row', c: seqTo(n).map(x => r * n + x) })), ...seqTo(n).map(x => ({ kind: 'column', c: seqTo(n).map(r => r * n + x) })),
  { kind: 'diagonal', c: seqTo(n).map(i => i * n + i) }, { kind: 'diagonal', c: seqTo(n).map(i => i * n + n - 1 - i) },
];
const magicOk = (sq, n) => { const s = magicLines(n).map(l => l.c.reduce((a, i) => a + sq[i], 0)); return s.every(v => v === s[0]) && new Set(sq).size === n * n; };
/* a square turned, flipped and (4 × 4) with rows and columns swapped the same way: it stays magic */
function magicTurn(n) {
  let sq = MAGIC_BASE[n].slice();
  const at = (r, c) => r * n + c, map = f => { const o = sq.slice(); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const [r2, c2] = f(r, c); o[at(r, c)] = sq[at(r2, c2)]; } sq = o; };
  for (let k = R(0, 3); k > 0; k--) map((r, c) => [n - 1 - c, r]);
  if (R(0, 1)) map((r, c) => [r, n - 1 - c]);
  if (n === 4) { const p = pick([[0, 1, 2, 3], [0, 2, 1, 3], [3, 1, 2, 0], [1, 0, 3, 2]]); map((r, c) => [p[r], p[c]]); }
  return sq;
}
/* P = { n, sum, sq: all numbers, holes: [{ i, line }] in the order they are asked }. Every hole is the only empty square of its line when its turn comes */
function makeMagic(d, last) {
  const cfg = MAGIC_CFG[d], n = cfg.n, lines = magicLines(n);
  for (;;) {
    const k = R(cfg.k[0], cfg.k[1]), add = R(cfg.add[0], cfg.add[1]), sq = magicTurn(n).map(v => v * k + add), sum = lines[0].c.reduce((a, i) => a + sq[i], 0);
    if (last && last.sum === sum && last.sq.join() === sq.join()) continue;
    const open = new Set(shuffle(seqTo(n * n)).slice(0, cfg.holes)), holes = [];
    while (open.size) {
      const can = [...open].flatMap(i => lines.filter(l => l.c.includes(i) && l.c.every(j => j === i || !open.has(j))).map(line => ({ i, line })));
      if (!can.length) break;
      const h = pick(can); holes.push(h); open.delete(h.i);
    }
    if (!open.size) return { n, sum, sq, holes };
  }
}
/* the sum that finds a hole: the others of its line, and what is missing to the magic number */
function magicWhy(P, h) {
  const o = h.line.c.filter(j => j !== h.i).map(j => P.sq[j]), s = o.reduce((a, b) => a + b, 0);
  return `This ${h.line.kind} must make ${P.sum}. ${o.join(' + ')} = ${s}, and ${P.sum} − ${s} = <b>${P.sq[h.i]}</b>.`;
}
/* the board. at = how many holes are filled, show = mark the line of the hole that is asked, mark = squares to mark in a picture */
function magicBoard(P, at, show, cls = '', mark = null) {
  const empty = new Set(P.holes.slice(at).map(h => h.i)), got = new Set(P.holes.slice(0, at).map(h => h.i)), ask = P.holes[at];
  return `<div class="mg-b ${cls}" style="--n:${P.n}">${P.sq.map((v, i) => `<span class="mg-c ${ask && i === ask.i ? 'ask' : empty.has(i) ? 'hole' : got.has(i) ? 'got' : ''} ${(show && ask && i !== ask.i && ask.line.c.includes(i)) || (mark && mark.includes(i)) ? 'ln' : ''}">${ask && i === ask.i ? '?' : empty.has(i) ? '' : v}</span>`).join('')}</div>`;
}

GAMES.push({
  id: 'magic', name: 'Magic Square', tag: 'Head sums', cat: 'num', color: '#f78fb3', icon: 'magic', unit: 'right',
  blurb: 'Every row, column and diagonal makes the same number. Find the numbers that are missing.',
  modes: ['3 × 3 · the line to add is shown', '3 × 3 · bigger numbers, find the line yourself', '4 × 4 · four numbers in a line', '4 × 4 · bigger numbers, more gaps'],
  start(ctx) {
    const cfg = MAGIC_CFG[ctx.d];
    let P = null, at = 0, n = 0, tries = 0, squares = 0, busy = true;
    const pad = ctx.pad({ max: 3, dot: false });
    const cd = ctx.countdown(cfg.secs, () => ctx.end({ score: n, answered: tries, correct: n, stats: [...secsLeftStats(n, tries), ['Squares finished', squares]] }));
    const show = () => { ctx.stage.innerHTML = `<div class="mgw"><div class="mg-t">Every line makes <b>${P.sum}</b></div>${magicBoard(P, at, cfg.show)}</div>`; pad.clear(); pad.lock(false); pad.mark(null); busy = false; };
    const fresh = () => { P = ctx.make(() => makeMagic(ctx.d, P)); at = 0; show(); };
    const goOn = () => { at++; if (at >= P.holes.length) fresh(); else show(); };
    pad.onInput = v => {
      const h = P.holes[at]; if (busy || v !== String(P.sq[h.i])) return;
      busy = true; n++; tries++; ctx.hud({ score: n }); pad.mark('ok');
      const last = at === P.holes.length - 1, el = $('.mg-c.ask', ctx.stage); if (last) squares++;
      sfx(last ? 'win' : 'ok');
      if (el) { el.textContent = v; el.className = 'mg-c got now'; }
      if (last) { const b = $('.mg-b', ctx.stage); if (b) { b.classList.add('ok'); if (typeof floatUp === 'function' && b.getBoundingClientRect) { const r = b.getBoundingClientRect(); floatUp(`${icon('star', 15)}<b>Magic!</b>`, r.left + r.width / 2, r.top - 4, 'streak'); } } }
      ctx.later(goOn, last ? 950 : 320);
    };
    pad.onEnter = v => {
      if (busy || v === '') return;
      busy = true; tries++; sfx('bad'); pad.mark('bad'); pad.shake(); pad.lock(true); cd.add(-MAGIC_COST); ctx.hud({ score: n });
      $$('.mg-c', ctx.stage).forEach((el, i) => el.classList.toggle('ln', i !== P.holes[at].i && P.holes[at].line.c.includes(i)));
      whyCard(ctx, cd, `<p class="yes">${icon('check', 16)}<span>${magicWhy(P, P.holes[at])}</span></p>`, goOn);
    };
    ctx.hud({ score: 0, label: 'right' });
    fresh();
  },
});

/* ==================== Towers ==================== */
const TOWER_CFG = [{ n: 3, secs: 90 }, { n: 4, secs: 150 }, { n: 5, secs: 240 }, { n: 6, secs: 420 }];
const TOWER_PEG = ['left', 'middle', 'right'];
const TOWER_HUES = [190, 265, 330, 42, 150, 12];
/* pos[k - 1] = the peg (0, 1, 2) of disc k. Disc 1 is the smallest. Every such list is a board that is allowed: on a peg the discs lie big to small */
const towerPegs = pos => [0, 1, 2].map(p => seqTo(pos.length).filter(i => pos[i] === p).map(i => i + 1).reverse());
const towerTop = (pos, p) => pos.indexOf(p) + 1;                                  // the smallest disc of a peg, 0 = the peg is empty
const towerCan = (pos, from, to) => { const a = towerTop(pos, from), b = towerTop(pos, to); return from !== to && a > 0 && (b === 0 || b > a); };
const towerDone = (pos, goal) => pos.every(p => p === goal);
/* the next move of the shortest way: { k: the disc, from, to, big: the biggest disc that is not home yet }. null = all are home */
function towerNext(pos, goal) {
  let t = goal, mv = null, big = 0;
  for (let k = pos.length; k >= 1; k--) { const p = pos[k - 1]; if (p === t) continue; if (!big) big = k; mv = { k, from: p, to: t, big }; t = 3 - p - t; }
  return mv;
}
const towerFar = (pos, goal) => { let n = 0; for (let x = pos.slice(), m = towerNext(x, goal); m; m = towerNext(x, goal)) { x[m.k - 1] = m.to; n++; } return n; };
function towerWhy(pos, goal) {
  const m = towerNext(pos, goal); if (!m) return null;
  return { ...m, say: m.k === m.big ? `The ${m.k} is free and its place is free. Move it to the ${TOWER_PEG[m.to]} peg.` : `The ${m.big} must go to the ${TOWER_PEG[goal]} peg. First the smaller discs make way: move the ${m.k} to the ${TOWER_PEG[m.to]} peg.` };
}
/* P = { n, pos, goal, best: the moves of the shortest way }. The first board is the whole tower on one peg. Later ones can start mixed */
function makeTowers(d, last) {
  const n = TOWER_CFG[d].n, full = 2 ** n - 1;
  for (;;) {
    const goal = R(0, 2), whole = !last || R(0, 2) === 0, from = pick([0, 1, 2].filter(p => p !== goal));
    const pos = whole ? seqTo(n).map(() => from) : seqTo(n).map(() => R(0, 2)), best = towerFar(pos, goal);
    if (best < Math.ceil(full * 0.6) || (last && last.goal === goal && last.pos.join() === pos.join())) continue;
    return { n, pos, goal, best };
  }
}
/* the board. o.live = pegs to tap, o.up = a disc that is lifted, o.keys = { peg: key } to tap in a lesson */
function towerBoard(P, pos, o = {}) {
  const n = P.n, pegs = towerPegs(pos);
  const peg = p => {
    const k = o.keys && o.keys[p], tag = o.live || k ? 'button' : 'span', at = o.live ? `data-act="peg" data-i="${p}" tabindex="-1"` : k ? `data-act="h" data-h="${k}" tabindex="-1"` : '';
    return `<${tag} class="tw-p ${p === P.goal ? 'goal' : ''} ${k ? 'ask' : ''}" ${at}>${p === P.goal ? icon('flag', 16) : ''}${o.live ? tx(`<kbd>${p + 1}</kbd>`, '') : ''}</${tag}>`;
  };
  return `<div class="tw-b ${o.cls || ''}" style="--n:${n}">${[0, 1, 2].map(peg).join('')}${seqTo(n).map(i => `<i class="tw-d keep ${o.up === i + 1 ? 'up' : ''}" data-k="${i + 1}" style="--p:${pos[i]};--h:${pegs[pos[i]].indexOf(i + 1)};--w:${(34 + 62 * (i + 1) / n).toFixed(1)};--hue:${TOWER_HUES[i % TOWER_HUES.length]}"><b>${i + 1}</b></i>`).join('')}</div>`;
}

GAMES.push({
  id: 'towers', name: 'Towers', tag: 'Logic', cat: 'logic', color: '#ff9340', icon: 'towers', unit: 'solved',
  blurb: 'Move the tower to the peg with the flag, one disc at a time. A big disc never lies on a small one.',
  modes: ['3 discs · 1½ minutes', '4 discs · 2½ minutes', '5 discs · 4 minutes', '6 discs · 7 minutes'],
  start(ctx) {
    const cfg = TOWER_CFG[ctx.d];
    let P = null, pos = [], held = 0, moves = 0, note = '', drag = null, dragged = false;
    const disc = k => $(`.tw-d[data-k="${k}"]`, ctx.stage);
    const paint = () => {
      const pegs = towerPegs(pos);
      $$('.tw-d', ctx.stage).forEach(el => { const k = +el.dataset.k; el.style.setProperty('--p', pos[k - 1]); el.style.setProperty('--h', pegs[pos[k - 1]].indexOf(k)); el.classList.toggle('up', k === held); el.classList.remove('next'); });
      $$('.tw-p', ctx.stage).forEach(el => el.classList.remove('next'));
      $('#twcap').innerHTML = note || `<b>${moves}</b> ${moves === 1 ? 'move' : 'moves'} · the shortest way has ${P.best}`; note = '';
      if (!T.lock && !held && towerDone(pos, P.goal)) {
        const b = $('.tw-b', ctx.stage); b.classList.add('ok');
        if (moves === P.best) {      // not one move too many
          $('#twcap').innerHTML = `<b>${moves}</b> moves · <span class="g">the shortest way</span>`;
          if (typeof floatUp === 'function' && b.getBoundingClientRect) { const r = b.getBoundingClientRect(); floatUp(`${icon('star', 15)}<b>Shortest way!</b>`, r.left + r.width / 2, r.top + 8, 'streak'); }
        }
        T.won();
      }
    };
    /* the first tap lifts the top disc of a peg, the second puts it down */
    const tap = p => {
      if (T.lock || !(p >= 0 && p < 3)) return;
      untell(ctx);
      if (!held) { held = towerTop(pos, p); if (held) { sfx('key'); paint(); } return; }
      const from = pos[held - 1];
      if (p === from) { held = 0; sfx('pop'); paint(); return; }
      if (!towerCan(pos, from, p)) { const b = $('.tw-b', ctx.stage); sfx('bad'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); note = `<span class="r">The ${held} is bigger than the ${towerTop(pos, p)}. It cannot lie on it.</span>`; paint(); return; }
      pos[held - 1] = p; held = 0; moves++; sfx('key'); paint();
    };
    const fresh = () => {
      untell(ctx);
      P = ctx.make(() => makeTowers(ctx.d, P)); pos = P.pos.slice(); held = 0; moves = 0; note = '';
      ctx.stage.innerHTML = `${towerBoard(P, pos, { live: true })}<div class="qcap" id="twcap"></div>${boardTools('hint', 'back', 'skip')}`;
      /* a disc can be carried with the finger too: pull from its peg to another peg and let go */
      const b = $('.tw-b', ctx.stage), over = e => { const r = b.getBoundingClientRect(); return Math.max(0, Math.min(2, Math.floor((e.clientX - r.left) / (r.width / 3)))); };
      const lit = p => $$('.tw-p', b).forEach((g, i) => g.classList.toggle('over', i === p));
      b.onpointerdown = e => { dragged = false; drag = T.lock ? null : { p: over(e), x: e.clientX, y: e.clientY, on: false }; };
      b.onpointermove = e => {
        if (!drag || T.lock) return;
        if (!drag.on) {
          if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 14) return;
          if (!held) { held = towerTop(pos, drag.p); if (!held) { drag = null; return; } untell(ctx); sfx('key'); paint(); }
          drag.on = true; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ }
        }
        const el = disc(held), p = over(e); if (el) { el.style.setProperty('--p', p); lit(p === pos[held - 1] ? -1 : p); }
      };
      b.onpointerup = e => {
        const d = drag; drag = null; if (!d || !d.on || !held) return;
        dragged = true; lit(-1);
        const p = over(e), ok = p === pos[held - 1] || towerCan(pos, pos[held - 1], p);
        tap(p);
        if (!ok) { const say = $('#twcap').innerHTML; held = 0; note = say; paint(); }      // a disc that may not lie there goes back to its peg
      };
      b.onpointercancel = () => { if (drag && drag.on) { held = 0; lit(-1); paint(); } drag = null; };
      paint();
    };
    ctx.acts.peg = el => { if (dragged) { dragged = false; return; } tap(+el.dataset.i); };
    ctx.keys = e => { const i = '123'.indexOf(e.key); if (e.key.length !== 1 || i < 0) return false; tap(i); return true; };
    /* a hint shows the next disc and where it goes, and says why */
    const hint = () => {
      held = 0; paint();
      const h = towerWhy(pos, P.goal); if (!h) return;
      const el = disc(h.k), to = $$('.tw-p', ctx.stage)[h.to]; el.classList.add('next'); to.classList.add('next');
      if (!T.lock) tell(ctx, h.say, [el]);
    };
    ctx.keep = { get: () => [pos, moves], set: x => { pos = x[0]; moves = x[1]; held = 0; paint(); } };
    const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { pos = P.pos.slice(); held = 0; moves = 0; note = ''; paint(); } });
    fresh();
  },
});

/* the games that came with 3.3 stand first on the games page, then those of 3.2 and 3.0 */
const TWO_GAMES = ['boxes', 'slide', 'magic', 'towers'];
const JUST_ADDED = [...TWO_GAMES, ...FIVE_GAMES, ...NEW_GAMES];
Object.assign(GOALS, {
  boxes: [[2, 4, 6], [2, 3, 5], [1, 2, 4], [1, 2, 3]],
  slide: [[2, 4, 7], [1, 3, 5], [1, 2, 4], [1, 2, 3]],
  magic: [[6, 11, 16], [6, 10, 14], [6, 10, 14], [5, 9, 13]],
  towers: [[2, 4, 6], [1, 3, 5], [1, 2, 3], [1, 2, 3]],
});
