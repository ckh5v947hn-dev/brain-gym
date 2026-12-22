'use strict';
/* Number Cross: nine numbers in a square. Every row and every column is a sum, and every tile is used once. */
const CROSS_CFG = [
  { hi: 9, top: 20, ops: ['+', '+', '−'], blanks: 4, step: true, secs: 120 },
  { hi: 20, top: 60, ops: ['+', '−'], blanks: 5, step: true, secs: 180 },
  { hi: 12, top: 99, ops: ['+', '−', '×'], blanks: 6, times: 2, secs: 270 },
  { hi: 12, top: 144, ops: ['+', '−', '×', '÷'], blanks: 7, times: 3, secs: 390 },
];
/* the six sums: three places and the number of their sign. Signs 0-2 stand in the rows, 3-5 in the columns. */
const CROSS_LINES = [[0, 1, 2, 0], [3, 4, 5, 1], [6, 7, 8, 2], [0, 3, 6, 3], [1, 4, 7, 4], [2, 5, 8, 5]];
/* a whole number over 0, or 0 when it does not work */
const crossDo = (a, op, b) => op === '+' ? a + b : op === '−' ? Math.max(0, a - b) : op === '×' ? a * b : a % b ? 0 : a / b;
const crossOK = (v, ops, l) => crossDo(v[l[0]], ops[l[3]], v[l[1]]) === v[l[2]];
/* counts the ways to lay the tiles, no further than 2 */
function crossCount(ops, given, tiles) {
  const v = given.slice(), free = seqTo(9).filter(i => !v[i]), left = tiles.slice().sort((a, b) => a - b); let found = 0;
  const go1 = k => {
    if (k === free.length) { found++; return found > 1; }
    for (let t = 0; t < left.length; t++) {
      if (!left[t] || (t && left[t] === left[t - 1])) continue;
      const x = left[t]; v[free[k]] = x; left[t] = 0;
      const ok = CROSS_LINES.every(l => !v[l[0]] || !v[l[1]] || !v[l[2]] || crossOK(v, ops, l)), stop = ok && go1(k + 1);
      left[t] = x; v[free[k]] = 0; if (stop) return true;
    }
    return false;
  };
  go1(0);
  return found;
}
/* can it be done sum by sum, always with just one number missing? */
function crossSteps(given) {
  const know = given.map(Boolean);
  for (let more = true; more;) { more = false; for (const l of CROSS_LINES) { const un = l.slice(0, 3).filter(i => !know[i]); if (un.length === 1) { know[un[0]] = true; more = true; } } }
  return know.every(Boolean);
}
function makeCross(d) {
  const cfg = CROSS_CFG[d];
  for (;;) {
    const ops = seqTo(6).map(() => pick(cfg.ops)), v = Array(9).fill(0);
    if (cfg.times && ops.filter(o => o === '×' || o === '÷').length < cfg.times) continue;
    if (!ops.includes('−') || new Set(ops).size < Math.min(3, new Set(cfg.ops).size)) continue;
    let hit = false;
    for (let t = 0; t < 60 && !hit; t++) {
      for (const i of [0, 1, 3, 4]) v[i] = R(cfg.times ? 2 : 1, i === 4 || Math.random() < 0.6 ? cfg.hi : cfg.hi * (d === 3 ? 4 : 1));
      v[2] = crossDo(v[0], ops[0], v[1]); v[5] = crossDo(v[3], ops[1], v[4]); v[6] = crossDo(v[0], ops[3], v[3]); v[7] = crossDo(v[1], ops[4], v[4]);
      if (!v[2] || !v[5] || !v[6] || !v[7]) continue;
      v[8] = crossDo(v[6], ops[2], v[7]);
      hit = v[8] > 0 && v[8] === crossDo(v[2], ops[5], v[5]) && Math.max(...v) <= cfg.top && new Set(v).size > 5 && (!cfg.times || v.filter(x => x === 1).length < 2);
    }
    if (!hit) continue;
    for (let t = 0; t < 12; t++) {
      const gone = new Set(shuffle(seqTo(9)).slice(0, cfg.blanks)), given = v.map((x, i) => gone.has(i) ? 0 : x), tiles = shuffle([...gone].map(i => v[i]));
      if (cfg.step ? !crossSteps(given) : crossSteps(given)) continue;                                    // easy: sum by sum. hard: the tiles have to help
      if (crossCount(ops, given, tiles) === 1) return { ops, sol: v.slice(), given, tiles };
    }
  }
}
/* val = what lies on the nine places now (0 = nothing), left = the tiles that are still free */
function crossWhy(P, val, left) {
  const { ops, sol, given } = P, bad = seqTo(9).find(i => !given[i] && val[i] && val[i] !== sol[i]);
  if (bad !== undefined) return { i: bad, v: sol[bad], say: `The ${val[bad]} here was wrong. It is ${sol[bad]}.`, look: [] };
  const text = (l, f) => `${f(l[0])} ${ops[l[3]]} ${f(l[1])} = ${f(l[2])}`, un = l => l.slice(0, 3).filter(i => !val[i]);
  for (const l of CROSS_LINES) { const u = un(l); if (u.length === 1) return { i: u[0], v: sol[u[0]], say: `${text(l, i => val[i] || '?')}. Only ${sol[u[0]]} is right.`, look: l.slice(0, 3).filter(i => i !== u[0]) }; }
  /* two places are empty: only one pair of tiles makes the sum right */
  for (const l of CROSS_LINES) {
    const u = un(l); if (u.length !== 2) continue;
    const ways = new Set(); left.forEach((x, a) => left.forEach((y, b) => { if (a === b) return; const t = val.slice(); t[u[0]] = x; t[u[1]] = y; if (crossOK(t, ops, l)) ways.add(x + '/' + y); }));
    if (ways.size === 1) return { i: u[0], v: sol[u[0]], say: `Only two tiles fit into this sum: ${text(l, i => val[i] || sol[i])}.`, look: l.slice(0, 3).filter(i => i !== u[0]) };
  }
  const i = seqTo(9).find(k => !val[k]);
  return i === undefined ? null : { i, v: sol[i], say: `${LONG_LOOK} It is ${sol[i]}.`, look: [] };
}

GAMES.push({
  id: 'cross', name: 'Number Cross', tag: 'Numbers', cat: 'num', color: '#b07cff', icon: 'cross', unit: 'solved',
  blurb: 'A crossword of sums. Put every tile in its place.',
  how: ['Every row and every column is a sum.', 'Pick an empty square, then a tile. Each tile is used once.', `${tx('Click', 'Tap')} a tile on the board to take it back.`],
  modes: ['4 tiles, small numbers · 2 minutes', '5 tiles · 3 minutes', '6 tiles, with × · 4½ minutes', '7 tiles, with × and ÷ · 6½ minutes'],
  start(ctx) {
    const cfg = CROSS_CFG[ctx.d];
    let P = null, on = [], sel = -1;                                        // on[i] = the tile that lies on place i, or -1
    const val = () => seqTo(9).map(i => P.given[i] || (on[i] >= 0 ? P.tiles[on[i]] : 0)), empty = () => seqTo(9).find(i => !P.given[i] && on[i] < 0);
    const draw = cls => {
      const v = val(), full = CROSS_LINES.filter(l => l.slice(0, 3).every(i => v[i])), right = full.filter(l => crossOK(v, P.ops, l)), wrong = full.filter(l => !crossOK(v, P.ops, l)), has = (ls, i) => ls.some(l => l.slice(0, 3).includes(i));
      const signOf = (r, c) => r % 2 === 0 ? (c === 1 ? 0 : 1) : (r === 1 ? 0 : 1);          // 0 = the sign, 1 = the =
      ctx.stage.innerHTML = `<div class="crs ${cls || ''}">${seqTo(25).map(k => {
        const r = Math.floor(k / 5), c = k % 5;
        if (r % 2 && c % 2) return '<i></i>';
        if (r % 2 || c % 2) { const n = r % 2 ? 3 + c / 2 : r / 2, l = CROSS_LINES[n]; return `<i class="${right.includes(l) ? 'good' : wrong.includes(l) ? 'no' : ''}">${signOf(r, c) ? '=' : P.ops[n]}</i>`; }
        const i = r / 2 * 3 + c / 2;
        return P.given[i] ? `<span class="crn given">${v[i]}</span>` : `<button class="crn ${v[i] ? 'full' : ''} ${i === sel && !cls ? 'sel' : ''} ${has(wrong, i) ? 'bad' : v[i] && has(right, i) ? 'good' : ''}" data-act="place" data-i="${i}" tabindex="-1">${v[i] || ''}</button>`;
      }).join('')}</div>
      <div class="crt">${P.tiles.map((x, t) => `<button class="crtile ${on.includes(t) ? 'gone' : ''}" data-act="tile" data-i="${t}" tabindex="-1">${x}</button>`).join('')}</div>${boardTools('hint', 'again', 'skip')}`;
      if (!cls && right.length === 6) { sel = -1; draw('ok'); T.won(1200); }
    };
    const fresh = () => { untell(ctx); P = ctx.make(() => makeCross(ctx.d)); on = Array(9).fill(-1); sel = empty(); draw(); };
    const hint = () => {
      const w = crossWhy(P, val(), P.tiles.filter((_, t) => !on.includes(t))); if (!w) return;
      on[w.i] = -1;
      let t = P.tiles.findIndex((x, k) => x === w.v && !on.includes(k));
      if (t < 0) { const j = seqTo(9).find(k => on[k] >= 0 && P.tiles[on[k]] === w.v && P.sol[k] !== w.v); t = on[j]; on[j] = -1; }       // it lies on a wrong place
      on[w.i] = t; const e = empty(); sel = e === undefined ? -1 : e; draw();
      if (!T.lock) { const at = i => $('.crs', ctx.stage).children[Math.floor(i / 3) * 10 + i % 3 * 2]; tell(ctx, w.say, [at(w.i)], w.look.map(at)); }
    };
    const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { on = Array(9).fill(-1); sel = empty(); draw(); } });
    ctx.keep = { get: () => on, set: x => { on = x; const e = empty(); sel = e === undefined ? -1 : e; draw(); } };
    ctx.acts.place = el => { if (T.lock) return; const i = +el.dataset.i; if (on[i] >= 0) on[i] = -1; sel = i; sfx('key'); draw(); };
    ctx.acts.tile = el => {
      if (T.lock || sel < 0) return;
      on[sel] = +el.dataset.i; sfx('key');
      const n = [...seqTo(9).slice(sel + 1), ...seqTo(sel + 1)].find(i => !P.given[i] && on[i] < 0); sel = n === undefined ? -1 : n;
      draw(); if (!T.lock && sel < 0) sfx('bad');
    };
    ctx.keys = e => {
      if (T.lock) return false;
      const blanks = seqTo(9).filter(i => !P.given[i]), step = { ArrowRight: 1, ArrowDown: 1, Tab: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step) { const k = blanks.indexOf(sel); sel = blanks[(k + step + blanks.length) % blanks.length]; draw(); return true; }
      if (e.key === 'Backspace') { const i = sel >= 0 && on[sel] >= 0 ? sel : [...blanks].reverse().find(k => on[k] >= 0); if (i !== undefined) { on[i] = -1; sel = i; sfx('key'); draw(); } return true; }
      return false;
    };
    fresh();
  },
});
GOALS.cross = [[4, 7, 10], [3, 6, 9], [2, 4, 7], [1, 3, 5]];
