'use strict';
/* Five more games: Connect, Patterns, Cube Count, Keep Track and Switch. */

/* ---------- Connect: join the pairs, fill the whole board ---------- */
const CONNECT_CFG = [{ n: 5, k: [4, 5], secs: 120 }, { n: 6, k: [5, 6], secs: 180 }, { n: 7, k: [6, 7], secs: 240 }, { n: 8, k: [7, 9], secs: 360 }];
const CONNECT_COLS = ['#ff5d6c', '#4da3ff', '#ffd166', '#3ddc97', '#b07cff', '#ff9340', '#35d7e6', '#ff8fc7', '#c9cede'];
/* cuts one long line into pieces that never touch themselves; null when that did not work out */
function connectCut(p, n, k) {
  const out = []; let s = [p[0]];
  for (let i = 1; i <= p.length; i++) {
    const x = p[i], touch = x !== undefined && gridNext(x, n).some(y => y !== s[s.length - 1] && s.includes(y));
    if (x === undefined || touch || (s.length >= 3 && Math.random() < k[1] / p.length * 1.1)) { if (s.length < 3) return null; out.push(s); s = []; if (out.length > k[1]) return null; }
    if (x !== undefined) s.push(x);
  }
  return out.length < k[0] ? null : out;
}
/* how many ways fill the whole board (stops at max; -1 when it takes too long) */
function connectCount(ends, n, max = 2, budget = 60000) {
  const N = n * n, g = Array(N).fill(-1), next = seqTo(N).map(i => gridNext(i, n)), head = ends.map(e => e[0]), goal = ends.map(e => e[1]), done = ends.map(() => false);
  ends.forEach((e, c) => { g[e[0]] = c; g[e[1]] = c; });
  let found = 0, nodes = 0, left = N - 2 * ends.length;
  const isTip = i => { const c = g[i]; return c >= 0 && !done[c] && (head[c] === i || goal[c] === i); };
  /* an empty square needs two ways in and out */
  const dead = i => { if (g[i] >= 0) return false; let w = 0; for (const x of next[i]) if (g[x] < 0 || isTip(x)) w++; return w < 2; };
  const go_ = () => {
    if (found >= max || nodes++ > budget) return;
    let best = -1, ways = null;
    for (let c = 0; c < ends.length; c++) {
      if (done[c]) continue;
      const w = next[head[c]].filter(x => g[x] < 0 || x === goal[c]);
      if (!w.length) return;
      if (!ways || w.length < ways.length) { best = c; ways = w; if (w.length === 1) break; }
    }
    if (!ways) { if (!left) found++; return; }
    const h = head[best];
    for (const x of ways) {
      if (x === goal[best]) { done[best] = true; if (![...next[h], ...next[x]].some(dead)) go_(); done[best] = false; }
      else {
        /* a line that touches itself could have gone the short way; the makers never use that */
        if (next[x].some(y => y !== h && g[y] === best && y !== goal[best])) continue;
        g[x] = best; head[best] = x; left--;
        if (!next[h].some(dead) && !next[x].some(dead)) go_();
        g[x] = -1; head[best] = h; left++;
      }
    }
  };
  go_();
  return nodes > budget && found < max ? -1 : found;
}
function makeConnect(d) {
  const { n, k } = CONNECT_CFG[d];
  let last = null, line = makePath(n);
  for (let t = 0; t < 60000; t++) {
    if (t % 4 === 3) line = makePath(n, line, n);
    const paths = connectCut(line, n, k);
    if (!paths || paths.some(p => gridNext(p[0], n).includes(p[p.length - 1]))) continue;
    last = shuffle(paths);
    if (connectCount(last.map(p => [p[0], p[p.length - 1]]), n) === 1) break;
  }
  return { n, paths: last, ends: last.map(p => [p[0], p[p.length - 1]]) };
}
const connectDone = (B, lines) => lines.every((l, c) => l.length > 1 && B.ends[c].includes(l[0]) && B.ends[c].includes(l[l.length - 1]) && l[0] !== l[l.length - 1]) && lines.reduce((a, l) => a + l.length, 0) === B.n * B.n;

/* ---------- Patterns: nine pictures, one is missing ---------- */
const PAT_CFG = [{ use: 2, opts: 4, secs: 75 }, { use: 2, opts: 4, secs: 90 }, { use: 3, opts: 6, secs: 120 }, { use: 4, opts: 6, secs: 180 }];
const PAT_COLS = ['#4da3ff', '#ffd166', '#ff5d8f', '#3ddc97'];
const PAT_N = { shape: 5, color: 4, fill: 3, count: 5, turn: 8 };
const PAT_WORD = { shape: 'Shape', color: 'Color', fill: 'Filling', count: 'How many', turn: 'Arrow' };
const PAT_RULES = {
  row: { say: 'the same along each row', f: () => 0 },
  col: { say: 'the same down each column', f: () => 0 },
  each: { say: 'one of each in every row', f: () => 0 },
  more: { say: 'one more with every step', f: () => 0 },
  add: { say: 'the first two together make the third', f: () => 0 },
  turn: { say: 'turns by the same amount every step', f: () => 0 },
};
/* nine values that follow the rule */
function patLay(attr, rule) {
  const n = PAT_N[attr], x = shuffle(seqTo(n)).slice(0, 3), s = pick([1, 2]);
  if (rule === 'row') return seqTo(9).map(i => x[Math.floor(i / 3)]);
  if (rule === 'col') return seqTo(9).map(i => x[i % 3]);
  if (rule === 'each') return seqTo(9).map(i => x[(Math.floor(i / 3) * s + i % 3) % 3]);
  if (rule === 'more') return pick([true, false]) ? seqTo(9).map(i => Math.floor(i / 3) + i % 3) : seqTo(9).map(i => i % 3 + x[Math.floor(i / 3)] % 3);
  if (rule === 'add') { const l = shuffle([[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [1, 3], [2, 3], [3, 2], [4, 1], [1, 4]]).slice(0, 3); return l.flatMap(([a, b]) => [a - 1, b - 1, a + b - 1]); }
  const by = pick([1, 2, 6, 7]), st = shuffle(seqTo(4)).slice(0, 3).map(v => v * 2);            // turn: eighths of a circle
  return seqTo(9).map(i => (st[Math.floor(i / 3)] + i % 3 * by) % 8);
}
/* everything the ninth value could be, for every rule that fits the other eight */
function patGuess(attr, v) {
  const out = new Set(), at = (r, c) => v[r * 3 + c], num = attr === 'count' || attr === 'turn', m = attr === 'turn' ? 8 : 99;
  for (const g of [at, (r, c) => at(c, r)]) {
    const l = [0, 1, 2].map(r => [g(r, 0), g(r, 1), g(r, 2)]);
    if (l[0][0] === l[0][1] && l[0][1] === l[0][2] && l[1][0] === l[1][1] && l[1][1] === l[1][2] && l[2][0] === l[2][1]) out.add(l[2][0]);
    const set = new Set(l[0]);
    if (set.size === 3 && new Set(l[1]).size === 3 && l[1].every(x => set.has(x)) && l[2][0] !== l[2][1] && set.has(l[2][0]) && set.has(l[2][1])) out.add([...set].find(x => x !== l[2][0] && x !== l[2][1]));
    if (num) {
      const df = (a, b) => (b - a + m) % m, d0 = df(l[0][0], l[0][1]);
      if (df(l[0][1], l[0][2]) === d0 && df(l[1][0], l[1][1]) === d0 && df(l[1][1], l[1][2]) === d0 && df(l[2][0], l[2][1]) === d0) out.add((l[2][1] + d0) % m);
    }
    if (attr === 'count' && l[0][0] + l[0][1] + 1 === l[0][2] && l[1][0] + l[1][1] + 1 === l[1][2]) out.add(l[2][0] + l[2][1] + 1);
  }
  return out;
}
function makePattern(d) {
  const cfg = PAT_CFG[d];
  for (;;) {
    const arrows = d > 0 && Math.random() < 0.4;
    const pool = arrows ? ['turn', 'color', 'count'] : ['shape', 'color', 'fill', 'count'];
    const use = shuffle(pool).slice(0, Math.min(cfg.use, pool.length)), rules = {};
    for (const a of use) {
      const l = a === 'turn' ? ['turn'] : [['row', 'col'], ['row', 'col', 'each'], ['col', 'each', 'each'], ['row', 'col', 'each', 'each']][d].slice();
      if (a === 'count') { if (d > 0) l.push('more'); if (d > 1) l.push('add', 'add'); }
      rules[a] = pick(l);
    }
    const vals = Object.values(rules);
    if (d === 0 && vals[0] === vals[1]) continue;                                    // one along the rows, one down the columns
    if (d > 0 && !vals.some(x => x !== 'row' && x !== 'col')) continue;              // at least one rule to think about
    if (d > 1 && vals.filter(x => x !== 'row' && x !== 'col').length < 2) continue;
    const lay = {}, still = { shape: arrows ? 9 : R(0, PAT_N.shape - 1), color: R(0, 3), fill: arrows ? 0 : R(0, 1), count: 0, turn: 0 };
    let ok = true;
    for (const a of use) { lay[a] = patLay(a, rules[a]); if (lay[a].some(x => x >= PAT_N[a])) ok = false; const g = patGuess(a, lay[a]); if (g.size !== 1 || !g.has(lay[a][8])) ok = false; }
    if (!ok) continue;
    const cells = seqTo(9).map(i => { const o = { ...still }; for (const a of use) o[a] = lay[a][i]; return o; });
    const key = o => [o.shape, o.color, o.fill, o.count, o.turn].join(), ans = cells[8], opts = [ans], seen = new Set([key(ans)]);
    for (let t = 0; t < 300 && opts.length < cfg.opts; t++) {
      const o = { ...pick(opts) }, a = pick(use), vs = [...new Set(lay[a])].filter(x => x !== o[a]);
      if (!vs.length) continue;
      o[a] = pick(vs); if (seen.has(key(o))) continue;
      seen.add(key(o)); opts.push(o);
    }
    if (opts.length < cfg.opts) continue;
    const options = shuffle(opts);
    return { cells, use, rules, options, answer: options.indexOf(ans) };
  }
}
const PAT_AT = [[[50, 50]], [[29, 50], [71, 50]], [[50, 30], [29, 69], [71, 69]], [[30, 30], [70, 30], [30, 70], [70, 70]], [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]]];
function patSVG(o) {
  const col = PAT_COLS[o.color], n = o.count, r = [30, 19, 18, 17, 14][n];
  const one = ([x, y]) => {
    const poly = (k, a0, r1 = 1, r2 = 0) => seqTo(r2 ? k * 2 : k).map(i => { const a = (a0 + i * 360 / (r2 ? k * 2 : k)) * Math.PI / 180, q = r2 && i % 2 ? r2 : r1; return `${(x + Math.cos(a) * r * q).toFixed(1)},${(y + Math.sin(a) * r * q).toFixed(1)}`; }).join(' ');
    let s;
    if (o.shape === 9) s = `<path transform="rotate(${o.turn * 45} ${x} ${y})" d="M${x} ${y - r}l${r * .85} ${r * .95}h${-r * .5}v${r * .95}h${-r * .7}v${-r * .95}h${-r * .5}z"/>`;
    else if (o.shape === 0) s = `<circle cx="${x}" cy="${y}" r="${r * .92}"/>`;
    else if (o.shape === 1) s = `<rect x="${x - r * .84}" y="${y - r * .84}" width="${r * 1.68}" height="${r * 1.68}" rx="${r * .16}"/>`;
    else s = `<polygon points="${o.shape === 2 ? poly(3, -90, 1.12) : o.shape === 3 ? poly(4, -90, 1.08) : poly(5, -90, 1.12, .52)}"/>`;
    return s;
  };
  const fill = o.fill === 0 ? `fill="${col}" stroke="${col}"` : o.fill === 1 ? `fill="none" stroke="${col}"` : `fill="url(#pst${o.color})" stroke="${col}"`;
  const stripes = o.fill === 2 ? `<defs><pattern id="pst${o.color}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="9" fill="${col}"/></pattern></defs>` : '';
  return `<svg viewBox="0 0 100 100" class="patp">${stripes}<g ${fill} stroke-width="5" stroke-linejoin="round">${PAT_AT[n].map(one).join('')}</g></svg>`;
}
const patWhy = P => P.use.map(a => `<span><b>${PAT_WORD[a]}:</b> ${PAT_RULES[P.rules[a]].say}</span>`).join('');

/* ---------- Cube Count ---------- */
const CUBE_CFG = [{ n: 2, h: 2, lo: 3, hi: 7, wild: 0 }, { n: 3, h: 3, lo: 7, hi: 16, wild: 0 }, { n: 3, h: 4, lo: 12, hi: 24, wild: 5 }, { n: 4, h: 4, lo: 20, hi: 42, wild: 8 }];
/* what the eye sees: all cubes painted from back to front on a grid of small triangles -> what is on every triangle and whose top it is */
function cubesMap(H, n) {
  const map = new Map(), l = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (let k = 1; k <= H[r][c]; k++) l.push([r, c, k]);
  l.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const s of [c - r, c - r + 1]) map.set(s * 100 + r + c, ['f', r * n + c]);
  for (const [r, c, k] of l) { const y = r + c - 2 * k; for (const s of [c - r, c - r + 1]) { const f = s === c - r ? 'l' : 'r'; map.set(s * 100 + y, ['t', r * n + c]); map.set(s * 100 + y + 1, [f, -1]); map.set(s * 100 + y + 2, [f, -1]); } }
  return map;
}
/* is at least half of the top of every tower to be seen? */
function cubesClear(H, n) {
  const m = cubesMap(H, n), own = (r, c, s) => { const x = m.get(s * 100 + r + c - 2 * H[r][c]); return x && x[1] === r * n + c; };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!own(r, c, c - r) && !own(r, c, c - r + 1)) return false;
  return true;
}
const cubesLook = (H, n) => [...cubesMap(H, n)].map(([k, v]) => k + v[0]).sort().join();
/* would other towers give the same picture? changes one or two of them and looks again */
function cubesUnclear(H, n, h) {
  const look = cubesLook(H, n), G = H.map(r => r.slice()), cell = seqTo(n * n);
  for (const i of cell) for (let a = 0; a <= h + 1; a++) {
    const r = Math.floor(i / n), c = i % n; G[r][c] = a;
    if (a !== H[r][c]) {
      if (cubesLook(G, n) === look) return true;
      for (const j of cell) { const q = Math.floor(j / n), e = j % n; if (j <= i || Math.abs(q - r) > 1 || Math.abs(e - c) > 1) continue; for (let b = 0; b <= h + 1; b++) { if (b === H[q][e]) continue; G[q][e] = b; if (cubesLook(G, n) === look) return true; } G[q][e] = H[q][e]; }
    }
    G[r][c] = H[r][c];
  }
  return false;
}
function makeCubes(d) {
  const { n, h, lo, hi, wild } = CUBE_CFG[d];
  for (;;) {
    const H = seqTo(n).map(() => seqTo(n).map(() => R(0, h)));
    H[0][0] = Math.max(2, H[0][0]);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) H[r][c] = Math.min(H[r][c], r ? H[r - 1][c] : 9, c ? H[r][c - 1] : 9);
    for (let t = 0; t < wild; t++) { const r = R(0, n - 1), c = R(0, n - 1), old = H[r][c]; H[r][c] = R(1, h); if (!cubesClear(H, n)) H[r][c] = old; }
    const all = H.flat(), a = all.reduce((x, y) => x + y, 0), top = Math.max(...all);
    if (a < lo || a > hi || top < 2 || new Set(all).size < 2 || (wild && cubesUnclear(H, n, h))) continue;
    const layers = seqTo(top).map(k => all.filter(v => v > k).length);
    /* wrong answers people really give: only what they see, one or two off */
    const seen = all.reduce((x, v, i) => { const r = Math.floor(i / n), c = i % n; for (let k = 1; k <= v; k++) if (k === v || (r === n - 1 || H[r + 1][c] < k) || (c === n - 1 || H[r][c + 1] < k)) x++; return x; }, 0);
    const near = shuffle([a - 1, a + 1, a - 2, a + 2, ...(seen !== a ? [seen, seen] : []), ...(a > 12 ? [a + 3, a - 3] : [])]).filter(x => x > 0);
    const options = shuffle([a, ...[...new Set(near)].filter(x => x !== a).slice(0, 3)]);
    return { H, n, a, layers, options };
  }
}
function cubeSVG(H, n, big = 200) {
  const X = .866, top = Math.max(...H.flat()), p = (r, c, z) => `${((c - r) * X).toFixed(3)},${((c + r) / 2 - z).toFixed(3)}`;
  const f = (pts, cls) => `<polygon class="${cls}" points="${pts.join(' ')}"/>`;
  let s = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) s += f([p(r, c, 0), p(r, c + 1, 0), p(r + 1, c + 1, 0), p(r + 1, c, 0)], 'cf');
  const l = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (let k = 0; k < H[r][c]; k++) l.push([r, c, k]);
  l.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  for (const [r, c, k] of l) s += f([p(r + 1, c, k + 1), p(r + 1, c + 1, k + 1), p(r + 1, c + 1, k), p(r + 1, c, k)], 'cl') + f([p(r, c + 1, k + 1), p(r + 1, c + 1, k + 1), p(r + 1, c + 1, k), p(r, c + 1, k)], 'cr') + f([p(r, c, k + 1), p(r, c + 1, k + 1), p(r + 1, c + 1, k + 1), p(r + 1, c, k + 1)], 'ct');
  const w = 2 * n * X + .2, h = n + top + .2;
  return `<svg class="cubes" viewBox="${(-n * X - .1).toFixed(3)} ${(-top - .1).toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}" style="aspect-ratio:${(w / h).toFixed(3)};--big:${big}px">${s}</svg>`;
}

/* ---------- Keep Track ---------- */
const TRACK_CFG = [{ m: 2, n: 6, v: 16 }, { m: 3, n: 8, v: 20 }, { m: 4, n: 10, v: 24 }, { m: 5, n: 12, v: 28 }];
const TRACK_R = 5.4;                                                       // the size of a ball on a field of 100 × 100
function makeBalls(n, v) {
  const l = [];
  for (let t = 0; l.length < n; t++) {
    if (t > 900) { l.length = 0; t = 0; }
    const b = { x: 9 + Math.random() * 82, y: 9 + Math.random() * 82 };
    if (l.some(o => Math.hypot(o.x - b.x, o.y - b.y) < TRACK_R * 3)) continue;
    const a = Math.random() * 6.283; l.push({ ...b, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
  }
  return l;
}
/* balls bounce off the walls and off each other, and always keep their speed */
function moveBalls(l, dt, v) {
  for (const b of l) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < TRACK_R) { b.x = TRACK_R; b.vx = Math.abs(b.vx); } if (b.x > 100 - TRACK_R) { b.x = 100 - TRACK_R; b.vx = -Math.abs(b.vx); }
    if (b.y < TRACK_R) { b.y = TRACK_R; b.vy = Math.abs(b.vy); } if (b.y > 100 - TRACK_R) { b.y = 100 - TRACK_R; b.vy = -Math.abs(b.vy); }
  }
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, min = TRACK_R * 2.1;
    if (d >= min) continue;
    const nx = dx / d, ny = dy / d, push = (min - d) / 2, k = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    if (k > 0) { a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; }
  }
  for (const b of l) { const s = Math.hypot(b.vx, b.vy) || 1; b.vx *= v / s; b.vy *= v / s; b.x = clamp(b.x, TRACK_R, 100 - TRACK_R); b.y = clamp(b.y, TRACK_R, 100 - TRACK_R); }
}

/* ---------- Switch ---------- */
const SWITCH_RULES = [
  { name: 'Blue', c: '#4da3ff', q: 'Is it even?', f: v => v % 2 === 0 },
  { name: 'Orange', c: '#ff9340', q: 'Is it more than 5?', q2: 'Is it more than 50?', f: (v, d) => v > (d ? 50 : 5) },
  { name: 'Green', c: '#3ddc97', q: 'Can you divide it by 3?', f: v => v % 3 === 0 },
  { name: 'Pink', c: '#ff6fb1', q: 'Is the first digit bigger than the last?', f: v => Math.floor(v / 10) > v % 10 },
];
const SWITCH_CFG = [{ rules: 2, turn: 0.4 }, { rules: 2, turn: 0.5 }, { rules: 3, turn: 0.6 }, { rules: 4, turn: 0.75 }];
/* the next card: about as many yes as no, and not the same card twice */
function makeSwitch(d, last) {
  const cfg = SWITCH_CFG[d], rule = last && Math.random() >= cfg.turn ? last.rule : pick(seqTo(cfg.rules).filter(r => !last || r !== last.rule)), yes = Math.random() < 0.5;
  for (;;) { const v = d ? R(10, 99) : R(1, 9); if ((d ? v === 50 : v === 5) || (last && v === last.v)) continue; if (SWITCH_RULES[rule].f(v, d) === yes) return { v, rule, yes }; }
}
const switchQ = (r, d) => (d && SWITCH_RULES[r].q2) || SWITCH_RULES[r].q;

/* after a mistake: the clock stands still and a card says why. next() runs when the player is ready. */
function whyCard(ctx, cd, html, next) {
  const el = document.createElement('div'), end = cd.left() <= 0, keys = ctx.keys; let ready = false;
  const go1 = () => { if (!ready) return; ready = false; ctx.keys = keys; el.remove(); cd.rest(false); if (ctx.alive && !end) next(); };
  el.className = 'qsheet'; el.innerHTML = `<div class="qs-t">${html}</div><button class="btn primary" data-act="goon">${end ? 'Finish' : 'Next'} ${kbd('Enter')}</button>`;
  cd.rest(true); ctx.stage.parentElement.appendChild(el);
  ctx.acts.goon = go1; ctx.keys = e => { if (e.key === 'Enter') { go1(); return true; } return false; };
  ctx.later(() => { ready = true; }, 350);                                  // so a double tap does not jump over it
}

/* ---------- Arrows: only the middle one counts. Ways: 0 up, 1 right, 2 down, 3 left ---------- */
const DIR_WORD = ['up', 'right', 'down', 'left'];
const ARROW_RULES = [{ c: '#4da3ff', name: 'where it points', add: 0, say: '' }, { c: '#ff5d6c', name: 'the other way', add: 2, say: 'red means the other way' }, { c: '#ffd166', name: 'one turn to the right', add: 1, say: 'yellow means one turn to the right' }];
const arrowSVG = (dir, c) => `<svg viewBox="0 0 24 24" style="transform:rotate(${dir * 90}deg)" aria-hidden="true"><path d="M12 3.2l7.6 8.4h-4.4v8.6H8.8v-8.6H4.4z" fill="${c}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
function makeArrows(d, last) {
  for (;;) {
    const ways = d ? [0, 1, 2, 3] : [1, 3], dir = pick(ways), rule = d < 2 ? 0 : R(0, d - 1), n = d ? 9 : 5;
    const other = Math.random() < 0.3 ? dir : pick(ways.filter(x => x !== dir)), mess = d === 3 && Math.random() < 0.5;      // the others mostly point somewhere else
    if (last && last.dir === dir && last.rule === rule && last.other === other) continue;
    const cells = seqTo(n).map(i => i === (n - 1) / 2 ? { dir, rule } : { dir: mess ? pick(ways) : other, rule: d === 3 ? R(0, 2) : rule });
    return { dir, rule, other, cells, ask: (dir + ARROW_RULES[rule].add) % 4 };
  }
}

/* a game of quick questions with one right button: g = { secs, cost, make(last) -> q with .answer, draw(q), why(q, picked), wait, ok, hold }
   hold: after a mistake the clock stands still and a card says why. It goes on when the player is ready. */
function quickGame(ctx, g) {
  let q = null, n = 0, tries = 0, lock = false, run = 0, top = 0;
  const cd = ctx.countdown(g.secs, () => ctx.end({ score: n, answered: tries, correct: n, stats: [...secsLeftStats(n, tries), ['Best run', top]] }));
  const next = () => { q = g.make(q); lock = false; ctx.stage.innerHTML = g.draw(q); };
  const choose = i => {
    const els = $$('.opt', ctx.stage); if (lock || i < 0 || i >= els.length) return;
    lock = true; tries++;
    const ok = i === q.answer;
    els[q.answer].classList.add('ok');
    if (ok) { n++; run++; top = Math.max(top, run); sfx('ok', Math.min(run, 8)); } else { run = 0; els[i].classList.add('bad', 'shake'); sfx('bad'); cd.add(-g.cost); if (g.hold) { ctx.hud({ score: n }); whyCard(ctx, cd, g.why(q, i), next); if (g.shown) g.shown(q); return; } const w = $('.qwhy', ctx.stage); if (w && g.why) { w.innerHTML = g.why(q); w.classList.add('on'); } }
    ctx.hud({ score: n });
    ctx.later(next, ok ? g.ok || 420 : g.wait || 1400);
  };
  ctx.acts.pick = el => choose(+el.dataset.i);
  ctx.keys = e => { const i = g.keys ? g.keys(e, q) : /^[1-9]$/.test(e.key) ? +e.key - 1 : -1; if (i >= 0) { choose(i); return true; } return false; };
  ctx.hud({ score: 0, label: 'right' });
  next();
}

GAMES.push(
  {
    id: 'connect', name: 'Connect', tag: 'Logic', cat: 'logic', color: '#ff5d6c', icon: 'connect', unit: 'solved',
    blurb: 'Join the pairs with lines and fill the whole board.',
    how: ['Drag from a dot to the other dot with the same number.', 'Lines never cross.', 'Every square must be used.'],
    modes: ['5 × 5 · 2 minutes', '6 × 6 · 3 minutes', '7 × 7 · 4 minutes', '8 × 8 · 6 minutes'],
    start(ctx) {
      const cfg = CONNECT_CFG[ctx.d], N = cfg.n;
      let B = null, L = [], cols = [], cur = -1, moved = false;
      const mid = i => `${(i % N) * 10 + 5},${Math.floor(i / N) * 10 + 5}`, owner = i => L.findIndex(l => l.includes(i)), dotOf = i => B.ends.findIndex(e => e.includes(i));
      const joined = c => L[c].length > 1 && B.ends[c].includes(L[c][L[c].length - 1]);
      const paint = () => {
        $('.kline', ctx.stage).innerHTML = L.map((l, c) => l.length > 1 ? `<polyline points="${l.map(mid).join(' ')}" stroke="${cols[c]}"/>` : '').join('');
        $$('.kcell', ctx.stage).forEach((el, i) => { const c = owner(i); el.style.background = c >= 0 && L[c].length > 1 ? `color-mix(in srgb, ${cols[c]} 17%, transparent)` : ''; });
        const used = L.reduce((a, l) => a + (l.length > 1 ? l.length : 0), 0), pairs = L.filter((_, c) => joined(c)).length;
        $('#kcap').innerHTML = pairs === L.length && used < N * N ? `All joined, but <b>${N * N - used}</b> square${N * N - used === 1 ? ' is' : 's are'} still empty` : `<b>${pairs}</b> of ${L.length} pairs · <b>${used}</b> of ${N * N} squares`;
        if (connectDone(B, L)) { cur = -1; $('.kboard', ctx.stage).classList.add('ok'); T.won(); }
      };
      /* one step of the line that is being drawn */
      const step = i => {
        const l = L[cur], h = l[l.length - 1];
        if (i === h) return true;
        const back = l.indexOf(i);
        if (back >= 0) { L[cur] = l.slice(0, back + 1); sfx('key'); paint(); return true; }
        if (joined(cur) || !gridNext(h, N).includes(i)) return false;
        const dot = dotOf(i); if (dot >= 0 && dot !== cur) return false;
        const o = owner(i); if (o >= 0) L[o] = L[o].slice(0, L[o].indexOf(i));          // cuts another line
        L[cur] = [...l, i]; moved = true; sfx(dot === cur ? 'ok' : 'key'); paint(); return true;
      };
      const drag = i => {
        if (cur < 0 || i < 0 || T.lock) return;
        const h = L[cur][L[cur].length - 1]; if (i === h) return;
        if (L[cur].includes(i) || gridNext(h, N).includes(i)) { step(i); return; }
        const dr = Math.floor(i / N) - Math.floor(h / N), dc = i % N - h % N, s = dr ? Math.sign(dr) * N : Math.sign(dc);   // a fast finger skips squares
        if (dr && dc) return;
        for (let x = h + s; ; x += s) { if (cur < 0 || !step(x) || x === i) break; }
      };
      const fresh = () => {
        untell(ctx);
        B = ctx.make(() => { const b = makeConnect(ctx.d); cols = shuffle(CONNECT_COLS); return b; }); L = B.ends.map(() => []); cur = -1;
        ctx.stage.innerHTML = `<div class="pboard kboard" style="--n:${N}">${seqTo(N * N).map(i => { const c = dotOf(i); return `<div class="kcell">${c >= 0 ? `<b style="background:${cols[c]}">${c + 1}</b>` : ''}</div>`; }).join('')}<svg viewBox="0 0 ${N * 10} ${N * 10}" class="kline"></svg></div><div class="qcap" id="kcap"></div>${boardTools('hint', 'again', 'skip')}`;
        const b = $('.kboard', ctx.stage), at = e => { const r = b.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
        b.onpointerdown = e => {
          if (T.lock) return;
          const i = at(e); if (i < 0) return;
          try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ }
          const dot = dotOf(i), o = owner(i); moved = false;
          if (dot >= 0) { cur = dot; L[dot] = [i]; sfx('pop'); paint(); } else if (o >= 0) { cur = o; L[o] = L[o].slice(0, L[o].indexOf(i) + 1); paint(); }
        };
        b.onpointermove = e => { if (cur >= 0) drag(at(e)); };
        b.onpointerup = b.onpointercancel = () => { if (cur >= 0 && L[cur] && L[cur].length === 1) { L[cur] = []; paint(); } cur = -1; };
        paint();
      };
      /* a hint draws one whole line */
      const hint = () => {
        cur = -1;
        const right = c => L[c].length === B.paths[c].length && L[c].every(i => B.paths[c].includes(i)), c = shuffle(seqTo(L.length)).find(x => !right(x));
        if (c === undefined) return;
        L = L.map((l, k) => { const i = l.findIndex(x => B.paths[c].includes(x)); return k !== c && i >= 0 ? l.slice(0, i) : l; }).map(l => l.length < 2 ? [] : l);
        L[c] = B.paths[c].slice(); paint();
        if (!T.lock) { const e = $$('.kcell', ctx.stage); tell(ctx, `This is the line for number ${c + 1}.`, B.ends[c].map(i => e[i])); }
      };
      ctx.keep = { get: () => L.map(l => l.length > 1 ? l : []), set: x => { L = x; cur = -1; paint(); } };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { L = B.ends.map(() => []); cur = -1; paint(); } });
      fresh();
    },
  },
  {
    id: 'pattern', name: 'Patterns', tag: 'Logic', cat: 'logic', color: '#4da3ff', icon: 'pattern', unit: 'right',
    blurb: 'Find the rule. Which picture is missing?',
    how: ['Look along the rows, then down the columns.', 'Check one thing at a time: shape, color, filling, how many.', 'A wrong pick costs 6 seconds.'],
    modes: ['2 easy rules · 75 seconds', '2 rules · 90 seconds', '3 rules · 2 minutes', 'Up to 4 rules · 3 minutes'],
    start(ctx) {
      quickGame(ctx, {
        secs: PAT_CFG[ctx.d].secs, cost: 6, ok: 650, hold: true, make: () => makePattern(ctx.d), why: q => `<p class="qrules">${patWhy(q)}</p>`, shown: q => { const a = $('.patg .ask', ctx.stage); a.classList.add('ok'); a.innerHTML = patSVG(q.options[q.answer]); },
        draw: q => `<div class="pat"><div class="patg">${q.cells.map((c, i) => i < 8 ? `<i>${patSVG(c)}</i>` : '<i class="ask">?</i>').join('')}</div><div class="pato o${q.options.length}">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}">${patSVG(o)}</button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'cubes', name: 'Cube Count', tag: 'Space', cat: 'num', color: '#35d7e6', icon: 'cube', unit: 'right',
    blurb: 'How many cubes are in the pile?',
    how: ['No cube floats. Under a high cube there are more cubes.', 'Count tower by tower, or floor by floor.', 'A wrong answer costs 4 seconds.'],
    modes: ['Up to 7 cubes · 75 seconds', 'Up to 16 cubes · 75 seconds', 'Up to 24 cubes · 90 seconds', 'Up to 42 cubes · 2 minutes'],
    start(ctx) {
      quickGame(ctx, {
        secs: [75, 75, 90, 120][ctx.d], cost: 4, ok: 420, hold: true, make: () => { const q = makeCubes(ctx.d); q.answer = q.options.indexOf(q.a); return q; },
        why: q => `<p class="yes">${icon('check', 16)}<span>${q.layers.length > 1 ? `Floor by floor: ${q.layers.join(' + ')} = <b>${q.a}</b>` : `One floor: <b>${q.a}</b>`} cubes</span></p>`,
        draw: q => `<div class="cubew">${cubeSVG(q.H, q.n)}<div class="opts4">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'track', name: 'Keep Track', tag: 'Focus', cat: 'focus', color: '#3ddc97', icon: 'balls', unit: 'rounds',
    blurb: 'Some balls light up. Do not lose them when they all move.',
    how: ['Look at the middle and keep all of them in the corner of your eye.', 'When they stop, tap the ones that were lit.', 'It gets faster. You have 3 lives.'],
    modes: ['Follow 2 of 6', 'Follow 3 of 8', 'Follow 4 of 10', 'Follow 5 of 12'],
    start(ctx) {
      const cfg = TRACK_CFG[ctx.d];
      let l = [], lit = [], got = new Set(), round = 0, won = 0, lives = 3, found = 0, asked = 0, live = false, v = cfg.v, left = 0, at = 0;
      const hud = () => ctx.hud({ lives, score: won, label: 'rounds' });
      ctx.stage.innerHTML = `<div class="field"></div><div class="qcap" id="tcap"></div>`;
      const F = $('.field', ctx.stage), say = s => { $('#tcap').innerHTML = s; };
      const place = () => $$('.ball', F).forEach((el, i) => { el.style.left = l[i].x + '%'; el.style.top = l[i].y + '%'; });
      const next = () => {
        v = cfg.v * (1 + Math.min(round, 14) * 0.11); round++; got = new Set(); live = false;
        l = makeBalls(cfg.n, v); lit = shuffle(seqTo(cfg.n)).slice(0, cfg.m); asked += cfg.m;
        F.innerHTML = l.map((_, i) => `<button class="ball ${lit.includes(i) ? 'lit' : ''}" data-act="ball" data-i="${i}" tabindex="-1"></button>`).join(''); F.classList.remove('ask'); place();
        say(`Remember these <b>${cfg.m}</b>`); sfx('pop'); hud();
        ctx.later(() => { $$('.ball', F).forEach(el => el.classList.remove('lit')); say('Keep your eyes on them'); }, 1700);
        ctx.later(() => { left = Math.min(4 + round * 0.25, 7); at = performance.now(); }, 2100);
      };
      ctx.every(() => {
        if (left <= 0) return;
        const now = performance.now(); let dt = Math.min(left, (now - at) / 1000, 3); at = now; left -= dt;
        for (; dt > 0; dt -= 0.02) moveBalls(l, Math.min(dt, 0.02), v);
        place();
        if (left <= 0.0001) { left = 0; live = true; F.classList.add('ask'); say(`Which <b>${cfg.m}</b> were lit?`); }
      }, 16);
      ctx.clocks.push({ on: () => left > 0, stop() {}, start() { at = performance.now(); } });
      const over = ok => {
        live = false; hud();
        if (lives <= 0) { ctx.later(() => ctx.end({ score: won, answered: asked, correct: found, stats: [['Rounds', won], ['Balls found', `${found}/${asked}`], ['Rounds played', round]] }), 1500); return; }
        ctx.later(next, ok ? 900 : 1800);
      };
      ctx.acts.ball = el => {
        const i = +el.dataset.i; if (!live || got.has(i)) return;
        got.add(i);
        if (lit.includes(i)) {
          found++; el.classList.add('good'); const n = [...got].filter(x => lit.includes(x)).length;
          if (n < cfg.m) { sfx('key'); say(`<b>${cfg.m - n}</b> more`); return; }
          won++; sfx('win'); say('All found!'); over(true);
        } else { lives--; el.classList.add('no', 'shake'); lit.forEach(x => $$('.ball', F)[x].classList.add(got.has(x) ? 'good' : 'miss')); sfx('bad'); say('It was one of the others'); over(false); }
      };
      hud(); next();
    },
  },
  {
    id: 'switch', name: 'Switch', tag: 'Focus', cat: 'focus', color: '#ff9340', icon: 'swap', unit: 'right',
    blurb: 'The color of the card tells you the question. It keeps changing.',
    how: [`Answer yes or no${tx(' with the arrow keys', '')}.`, 'Look at the color first, then at the number.', '60 seconds. A wrong answer costs 3 seconds.'],
    modes: ['2 questions, written on the card', '2 questions, bigger numbers', '3 questions', '4 questions'],
    start(ctx) {
      const d = ctx.d, k = SWITCH_CFG[d].rules;
      quickGame(ctx, {
        secs: 60, cost: 3, ok: 200, wait: 1300, make: last => { const q = makeSwitch(d, last); q.answer = q.yes ? 1 : 0; return q; },
        why: q => `<span>${switchQ(q.rule, d)} <b>${q.yes ? 'Yes' : 'No'}</b></span>`,
        keys: e => e.key === 'ArrowLeft' || e.key === 'n' || e.key === '1' ? 0 : e.key === 'ArrowRight' || e.key === 'y' || e.key === '2' ? 1 : -1,
        draw: q => `<div class="swi">${d ? `<div class="swl">${seqTo(k).map(r => `<span style="--c:${SWITCH_RULES[r].c}"><i></i>${switchQ(r, d)}</span>`).join('')}</div>` : ''}<div class="swc" style="--c:${SWITCH_RULES[q.rule].c}"><b>${q.v}</b>${d ? '' : `<small>${switchQ(q.rule, d)}</small>`}</div><div class="qwhy"></div><div class="topts two2"><button class="opt" data-act="pick" data-i="0"><b>No</b></button><button class="opt" data-act="pick" data-i="1"><b>Yes</b></button></div></div>`,
      });
    },
  },
  {
    id: 'arrows', name: 'Arrows', tag: 'Focus', cat: 'focus', color: '#4da3ff', icon: 'arrows', unit: 'right',
    blurb: 'Which way does the middle arrow point? The others try to trick you.',
    how: ['Look only at the arrow in the middle.', tx('Press the arrow keys, or click.', 'Tap an arrow, or swipe that way.'), '60 seconds. A wrong answer costs 2 seconds.'],
    modes: ['Left or right', 'Up, down, left or right', 'A red arrow means the other way', 'Three colors, three rules, and more mess'],
    start(ctx) {
      const d = ctx.d, dirs = d ? [0, 3, 1, 2] : [3, 1];
      quickGame(ctx, {
        secs: 60, cost: 2, ok: 170, wait: 1500, make: last => { const q = makeArrows(d, last); q.answer = dirs.indexOf(q.ask); return q; },
        why: q => `<span>The middle one points ${DIR_WORD[q.dir]}${q.rule ? `, and ${ARROW_RULES[q.rule].say}: <b>${DIR_WORD[q.ask]}</b>` : ''}.</span>`,
        keys: e => dirs.indexOf(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key)),
        draw: q => `<div class="arw">${d > 1 ? `<div class="swl">${ARROW_RULES.slice(0, d).map(r => `<span style="--c:${r.c}"><i></i>${r.name}</span>`).join('')}</div>` : ''}<div class="arg ${d ? '' : 'row'}">${q.cells.map(c => arrowSVG(c.dir, ARROW_RULES[c.rule].c)).join('')}</div><div class="qwhy"></div><div class="arb ${d ? 'four' : ''}">${dirs.map((k, i) => `<button class="opt to${k}" data-act="pick" data-i="${i}" aria-label="${DIR_WORD[k]}" tabindex="-1">${arrowSVG(k, 'currentColor')}</button>`).join('')}</div></div>`,
      });
      /* a swipe anywhere on the board answers too */
      let from = null;
      ctx.stage.style.touchAction = 'none';
      ctx.stage.onpointerdown = e => { from = [e.clientX, e.clientY]; };
      ctx.stage.onpointermove = e => {
        if (!e.buttons) from = null;
        if (!from) return;
        const x = e.clientX - from[0], y = e.clientY - from[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 34) return;
        from = null; const el = $(`.arb .to${Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0}`, ctx.stage); if (el) ctx.acts.pick(el);
      };
      ctx.stage.onpointerup = ctx.stage.onpointercancel = () => { from = null; };
    },
  },
);

/* ---------- stars for the mind games: what one, two and three stars take, for every difficulty ---------- */
const GOALS = {
  sprint:   [[10, 18, 26], [6, 12, 18], [5, 10, 16], [4, 8, 14]],
  bigger:   [[12, 20, 28], [12, 20, 28], [8, 14, 22], [6, 12, 18]],
  chain:    [[120, 250, 410], [150, 300, 480], [180, 350, 550], [200, 390, 620]],
  memory:   [[5, 7, 9], [6, 8, 10], [6, 7, 9], [4, 6, 8]],
  sequence: [[500, 900, 1250], [450, 850, 1200], [400, 800, 1150], [350, 700, 1100]],
  signs:    [[8, 14, 20], [6, 11, 16], [3, 6, 10], [2, 4, 7]],
  target:   [[4, 8, 13], [3, 6, 10], [2, 5, 8], [2, 4, 7]],
  pyramid:  [[5, 9, 13], [2, 4, 6], [1, 3, 5], [1, 3, 5]],
  closest:  [[10, 16, 22], [8, 13, 18], [7, 11, 16], [6, 10, 14]],
  grid:     [[5, 7, 10], [6, 8, 11], [7, 9, 12], [4, 6, 8]],
  code:     [[60, 100, 130], [60, 100, 130], [50, 90, 120], [60, 100, 140]],
  sudoku:   [[3, 5, 8], [2, 4, 7], [1, 2, 4], [1, 2, 4]],
  lights:   [[5, 9, 14], [3, 6, 10], [2, 5, 8], [2, 4, 7]],
  trap:     [[20, 32, 45], [15, 25, 35], [12, 20, 30], [9, 16, 25]],
  spin:     [[10, 17, 25], [8, 14, 20], [6, 11, 16], [5, 9, 13]],
  lineup:   [[6, 10, 15], [4, 7, 11], [3, 6, 10], [3, 6, 9]],
  symbols:  [[6, 10, 15], [3, 6, 9], [3, 5, 8], [2, 4, 6]],
  cages:    [[2, 4, 6], [1, 3, 5], [1, 2, 4], [1, 2, 3]],
  merge:    [[2000, 8000, 20000], [1000, 3000, 7000], [600, 1500, 3500], [200, 500, 1000]],
  path:     [[4, 8, 12], [3, 6, 9], [2, 5, 8], [2, 4, 6]],
  pixels:   [[2, 4, 7], [2, 4, 6], [1, 3, 5], [1, 3, 5]],
  pour:     [[4, 7, 11], [3, 5, 8], [2, 4, 6], [1, 3, 5]],
  pairs:    [[60, 75, 90], [55, 70, 85], [55, 70, 85], [50, 65, 80]],
  echo:     [[50, 75, 90], [40, 60, 80], [30, 50, 70], [30, 50, 70]],
  hunt:     [[25, 40, 60], [25, 40, 55], [20, 32, 45], [15, 25, 38]],
  climb:    [[10, 22, 38], [6, 15, 28], [5, 12, 24], [4, 10, 20]],
  crowns:   [[2, 4, 7], [2, 4, 6], [1, 3, 5], [1, 3, 5]],
  suns:     [[3, 6, 9], [1, 3, 5], [1, 3, 5], [1, 2, 4]],
  mines:    [[2, 4, 6], [1, 3, 5], [1, 2, 4], [1, 2, 4]],
  out:      [[4, 7, 11], [3, 6, 9], [2, 4, 6], [1, 3, 5]],
  connect:  [[4, 7, 11], [3, 6, 9], [2, 4, 7], [2, 4, 6]],
  pattern:  [[6, 10, 15], [5, 9, 13], [4, 7, 11], [4, 8, 12]],
  cubes:    [[10, 16, 22], [7, 11, 16], [5, 8, 12], [5, 8, 12]],
  track:    [[3, 6, 10], [3, 6, 9], [2, 4, 7], [1, 3, 6]],
  arrows:   [[35, 50, 65], [30, 42, 55], [22, 32, 42], [16, 25, 34]],
  switch:   [[20, 30, 42], [18, 28, 38], [15, 24, 33], [12, 20, 28]],
};
const scoreStars = (id, d, score) => GOALS[id][d].filter(x => score >= x).length;
/* stars of one game, of all its difficulties together (at most 12) */
const gameStars = id => { const b = (Store.data.games[id] || {}).best || []; return [0, 1, 2, 3].reduce((a, d) => a + scoreStars(id, d, b[d] || 0), 0); };
const allGameStars = (list = GAMES) => list.reduce((a, g) => a + gameStars(g.id), 0);
