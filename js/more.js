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
/* ---------- Odd One Out: four numbers, three share something ---------- */
const oddPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const oddDigits = n => String(n).split('').reduce((a, c) => a + +c, 0);
/* lv: from which difficulty on a rule is asked. lv 9: never asked, only used to see that no second answer hides in the four numbers.
   one: a rule that catches the eye even when just one number has it (the only square, the only number with one digit) */
const ODD_RULES = [
  { lv: 0, say: 'are even', f: n => n % 2 === 0 }, { lv: 0, say: 'are odd', f: n => n % 2 === 1 },
  { lv: 0, say: 'are in the 5 times table', f: n => n % 5 === 0 }, { lv: 0, say: 'end in 0', f: n => n % 10 === 0 },
  ...[3, 4, 6, 7, 9].map(k => ({ lv: 1, say: `are in the ${k} times table`, f: n => n % k === 0 })),
  ...[8, 11, 12].map(k => ({ lv: 2, say: `are in the ${k} times table`, f: n => n % k === 0 })),
  ...[1, 2, 3, 4, 6, 7, 8, 9].map(k => ({ lv: 1, say: `end in ${k}`, f: n => n % 10 === k })),
  { lv: 2, one: 1, say: 'are square numbers', f: n => Number.isInteger(Math.sqrt(n)) }, { lv: 2, one: 1, say: 'are prime numbers', f: oddPrime },
  { lv: 2, one: 1, say: 'have two equal digits', f: n => n > 10 && n < 100 && n % 11 === 0 },
  ...[5, 6, 7, 8, 9, 10, 11, 12, 13].map(k => ({ lv: 3, say: `have digits that add up to ${k}`, f: n => n > 9 && oddDigits(n) === k })),
  { lv: 3, say: 'are one more than a square number', f: n => n > 2 && Number.isInteger(Math.sqrt(n - 1)) },
  { lv: 3, say: 'are in the 13 times table', f: n => n % 13 === 0 },
  { lv: 9, one: 1, f: n => n < 10 }, { lv: 9, one: 1, f: n => n < 100 }, { lv: 9, f: n => n % 5 === 0 && n % 10 !== 0 }, { lv: 9, f: n => Math.floor(n / 10) % 10 === n % 10 },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => ({ lv: 9, f: n => String(n)[0] === String(k) })),
];
const ODD_CFG = [{ lo: 2, hi: 40, min: 0, max: 0 }, { lo: 10, hi: 99, min: 0, max: 1 }, { lo: 10, hi: 99, min: 1, max: 2 }, { lo: 12, hi: 199, min: 2, max: 3 }];
function makeOdd(d, last) {
  const { lo, hi, min, max } = ODD_CFG[d], rules = ODD_RULES.filter(r => r.lv >= min && r.lv <= max), pool = seqTo(hi - lo + 1).map(i => lo + i);
  for (let t = 0; t < 3000; t++) {
    const rule = pick(rules); if (last && last.say === rule.say) continue;
    const yes = shuffle(pool.filter(rule.f)), no = pool.filter(n => !rule.f(n));
    if (yes.length < 4 || !no.length) continue;
    const three = yes.slice(0, 3), odd = pick(no), nums = shuffle([...three, odd]);
    /* no other rule may single out another number: three that share it without that number, or (for the rules that catch the eye: 'one') one alone that has it */
    if (ODD_RULES.some(S => { if (S === rule) return false; const c = nums.filter(S.f); return (S.one && c.length === 1 && c[0] !== odd) || (c.length === 3 && c.includes(odd)); })) continue;
    if (Math.max(...nums) - Math.min(...nums) < 6) continue;
    return { nums, odd, say: rule.say, answer: nums.indexOf(odd), three };
  }
  return { nums: [4, 10, 7, 16], odd: 7, say: 'are even', answer: 2, three: [4, 10, 16] };
}

/* ---------- Best Deal: two offers, which one is cheaper for one piece? ---------- */
const DEAL_THINGS = ['apples', 'pens', 'eggs', 'rolls', 'cans', 'bars', 'lemons', 'bulbs', 'candles', 'cups', 'plants', 'balls'];
const DEAL_CFG = [
  { n: [1, 2, 3, 4, 5], step: 100, lo: 100, hi: 900 },
  { n: [2, 3, 4, 5, 6, 10], step: 50, lo: 100, hi: 600 },
  { n: [2, 3, 4, 5, 6, 8], step: 10, lo: 60, hi: 400 },
  { n: [3, 4, 6, 8, 10, 12, 15, 20], step: 5, lo: 35, hi: 250 },
];
const dealMoney = c => '$' + (c % 100 ? (c / 100).toFixed(2) : c / 100);
function makeDeal(d, last) {
  const { n, step, lo, hi } = DEAL_CFG[d];
  for (;;) {
    const u1 = R(lo / step, hi / step) * step, gap = R(1, d < 2 ? 2 : 6) * step, u2 = u1 + gap, [n1, n2] = shuffle(n.slice());      // u1 is the cheaper piece
    if (u2 > hi || gap / u2 > 0.34 || (d > 1 && gap / u2 < 0.04)) continue;
    const o = shuffle([{ n: n1, p: n1 * u1, u: u1 }, { n: n2, p: n2 * u2, u: u2 }]), big = o[0].n > o[1].n ? o[0] : o[1], small = big === o[0] ? o[1] : o[0];
    if (big.p <= small.p || (last && last.o[0].p === o[0].p)) continue;                                                            // the bigger pack costs more, or it is no question
    if (d > 0 && (o[0].n === 1 || o[1].n === 1)) continue;
    return { thing: pick(DEAL_THINGS.filter(x => !last || x !== last.thing)), o, answer: o[0].u < o[1].u ? 0 : 1 };
  }
}

/* ---------- Number Machine: numbers go in, numbers come out. What does the machine do? ---------- */
const MACHINE_RULES = [
  [() => { const k = R(2, 12); return { f: n => n + k, say: `+ ${k}`, k }; }, () => { const k = R(2, 5); return { f: n => n * k, say: `× ${k}`, k }; }, () => { const k = R(1, 4); return { f: n => n - k, say: `− ${k}`, k, lo: 5 }; }],
  [() => { const k = R(2, 5), b = R(1, 9); return { f: n => n * k + b, say: `× ${k}, then + ${b}`, k }; }, () => { const k = R(3, 5), b = R(1, 2); return { f: n => n * k - b, say: `× ${k}, then − ${b}`, k }; }, () => { const k = R(6, 9); return { f: n => n * k, say: `× ${k}`, k }; }],
  [() => { const k = R(4, 9), b = R(2, 9); return { f: n => n * k + b, say: `× ${k}, then + ${b}`, k }; }, () => { const b = R(1, 5); return { f: n => n * n + b, say: `times itself, then + ${b}`, k: b + 2 }; }, () => { const k = R(2, 5), b = R(1, 4); return { f: n => (n + b) * k, say: `+ ${b}, then × ${k}`, k }; }, () => ({ f: n => n * n, say: 'times itself', k: 3 })],
  [() => { const k = R(7, 12), b = R(3, 12); return { f: n => n * k + b, say: `× ${k}, then + ${b}`, k }; }, () => { const b = R(1, 3); return { f: n => n * n - b, say: `times itself, then − ${b}`, k: b + 3, lo: 3 }; }, () => ({ f: n => n * (n + 1), say: 'times the next number', k: 4 }), () => { const k = R(6, 9), b = R(2, 6); return { f: n => n * k - b, say: `× ${k}, then − ${b}`, k }; }, () => ({ f: n => n * n + n + 1, say: 'times itself, then + itself, then + 1', k: 5 })],
];
function makeMachine(d, last) {
  for (;;) {
    const M = pick(MACHINE_RULES[d])(), lo = M.lo || (d ? 2 : 1), ins = shuffle(seqTo(d < 2 ? 9 : 10).map(i => lo + i)).slice(0, 4), shown = ins.slice(0, 3).sort((x, y) => x - y), x = ins[3], a = M.f(x);
    if (last && last.say === M.say) continue;
    if (shown.some(n => M.f(n) < 1) || a < 1 || shown[2] - shown[0] < 2) continue;
    const near = shuffle([a + 1, a - 1, a + M.k, a - M.k, a + 2, a - 2, a + 10, a - 10, x + M.f(shown[0]) - shown[0]]).filter(v => v > 0 && v !== a), options = shuffle([a, ...[...new Set(near)].slice(0, 3)]);
    if (options.length < 4) continue;
    return { pairs: shown.map(n => [n, M.f(n)]), x, a, say: M.say, options, answer: options.indexOf(a) };
  }
}
const machineHTML = (pairs, x, out = '?') => `<div class="mch">${pairs.map(([i, o]) => `<div class="mch-r"><b>${i}</b><i></i><span>${icon('machine', 22)}</span><i></i><b>${o}</b></div>`).join('')}<div class="mch-r ask"><b>${x}</b><i></i><span>${icon('machine', 22)}</span><i></i><b>${out}</b></div></div>`;

/* ---------- 3.0: Right Change, Time Jump, Which Way ---------- */
const CHANGE_CFG = [{ pay: [1000, 2000], step: 100 }, { pay: [1000, 2000], step: 25 }, { pay: [2000, 5000], step: 5 }, { pay: [5000, 10000], step: 1 }];
function makeChange(d, last) {
  const { pay, step } = CHANGE_CFG[d];
  for (;;) {
    const P = pick(pay), bill = R(Math.ceil(P * 0.15 / step), Math.floor(P * 0.97 / step)) * step, a = P - bill, c = bill % 100, up = c ? 100 - c : 0;
    if ((d > 0 && !c) || a < step || (last && last.bill === bill)) continue;                                   // from Medium on there are always cents
    /* the mistakes people really make: a dollar too much (the cents were not counted), the cents of the bill taken as they are, a small slip */
    const slip = d === 0 ? [a + 100, a - 100, a + 200, a - 200, a + 300] : [a - 100, Math.floor(a / 100) * 100 + c, a + (d === 1 ? 25 : 10), a - (d === 1 ? 25 : 10), a + (d === 1 ? 50 : 5), a + 200];
    const near = [...new Set((d === 0 ? shuffle(slip) : [a + 100, ...shuffle(slip)]).filter(v => v > 0 && v !== a && v < P))].slice(0, 3), options = shuffle([a, ...near]);
    if (options.length < 4) continue;
    const why = c ? `${dealMoney(bill)} + ${dealMoney(up)} = ${dealMoney(bill + up)}${P - bill - up ? `. Then + ${dealMoney(P - bill - up)} = ${dealMoney(P)}` : ''}. Change: <b>${dealMoney(a)}</b>.` : `${dealMoney(P)} − ${dealMoney(bill)} = <b>${dealMoney(a)}</b>.`;
    return { pay: P, bill, a, options, answer: options.indexOf(a), why };
  }
}
const clockT = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, clockJ = j => [Math.floor(j / 60) ? Math.floor(j / 60) + ' h' : '', j % 60 ? j % 60 + ' min' : ''].filter(Boolean).join(' ');
function clockWhy(kind, t, j, a) {
  const h = Math.floor(j / 60) * 60, m = j % 60;
  if (kind === 'long') {                                                    /* t = from, a = how long, t + a = to */
    const e = t + a, full = Math.ceil(t / 60) * 60;
    return t % 60 === 0 || full >= e ? `From ${clockT(t)} to ${clockT(e)} is <b>${clockJ(a)}</b>.` : `${clockT(t)} to ${clockT(full)} is ${full - t} min. ${clockT(full)} to ${clockT(e)} is ${clockJ(e - full)}. Together <b>${clockJ(a)}</b>.`;
  }
  if (kind === 'later') {
    const t1 = t + h, first = h ? `${clockT(t)} + ${clockJ(h)} = ${m ? clockT(t1) : `<b>${clockT(t1)}</b>`}. ` : '', left = 60 - t1 % 60;
    if (!m) return first.trim();
    if (t1 % 60 === 0 || m < left) return `${first}${clockT(t1)} + ${m} min = <b>${clockT(a)}</b>.`;
    return `${first}${left} min more makes ${clockT(t1 + left)}${m - left ? `, and ${m - left} more: <b>${clockT(a)}</b>` : `: <b>${clockT(a)}</b>`}.`;
  }
  const t1 = t - h, first = h ? `${clockT(t)} − ${clockJ(h)} = ${m ? clockT(t1) : `<b>${clockT(t1)}</b>`}. ` : '', back = t1 % 60;
  if (!m) return first.trim();
  if (back >= m) return `${first}${clockT(t1)} − ${m} min = <b>${clockT(a)}</b>.`;
  if (!back) return `${first}${m} min before ${clockT(t1)} is <b>${clockT(a)}</b>.`;
  return `${first}${back} min back makes ${clockT(t1 - back)}, and ${m - back} more back: <b>${clockT(a)}</b>.`;
}
function makeClock(d, last) {
  for (;;) {
    const kind = d < 2 ? 'later' : d === 2 ? pick(['later', 'later', 'earlier']) : pick(['later', 'earlier', 'long', 'long']);
    const g = d === 0 ? 30 : d === 3 ? 1 : 5, t = R(6 * 60 / g, 20 * 60 / g) * g;
    const j = d === 0 ? R(1, 5) * 60 + pick([0, 0, 30]) : d === 1 ? R(3, 11) * 5 : d === 2 ? R(1, 4) * 60 + R(1, 11) * 5 : R(1, 6) * 60 + R(3, 57);
    const cross = kind === 'earlier' ? t % 60 < j % 60 : t % 60 + j % 60 >= 60;
    if (d > 0 && (t % 60 === 0 || !cross)) continue;                                                           // from Medium on the minutes always go over the full hour
    const e = kind === 'earlier' ? t - j : t + j;
    if (e < 60 || e > 23 * 60 + 59 || (last && last.t === t)) continue;
    const isLong = kind === 'long', a = isLong ? j : e, lo = isLong ? 5 : 0, hi = isLong ? 1e6 : 1439;
    const slip = d === 0 ? [a + 60, a - 60, a + 30, a - 30, a + 120] : [a + 60, a - 60, a + 10, a - 10, a + (d === 3 ? 20 : 5), a - (d === 3 ? 20 : 5), a + 30, a - 30];
    const near = [...new Set([...shuffle(slip.slice(0, 2)).slice(0, d === 0 ? 2 : 1), ...shuffle(slip.slice(2))].filter(v => v >= lo && v <= hi && v !== a && v !== t))].slice(0, 3), options = shuffle([a, ...near]);
    if (options.length < 4) continue;
    return { kind, t, j, e, a, options, opts: options.map(isLong ? clockJ : clockT), answer: options.indexOf(a), why: clockWhy(kind, t, j, a) };
  }
}
const WAY_DIRS = ['North', 'East', 'South', 'West'], WAY_TURNS = { r: [1, 'Turn right', 'turnR'], l: [3, 'Turn left', 'turnL'], b: [2, 'Turn around', 'turnB'] };
const WAY_CFG = [{ n: [2, 3], set: 'rl', any: false }, { n: [3, 3], set: 'rlb', any: false }, { n: [4, 4], set: 'rlb', any: true }, { n: [5, 6], set: 'rlb', any: true }];
function makeWay(d, last) {
  const { n, set, any } = WAY_CFG[d];
  for (;;) {
    const from = any ? R(0, 3) : 0, turns = Array.from({ length: R(n[0], n[1]) }, () => pick([...set]));
    if (turns.some((t, i) => t === 'b' && turns[i - 1] === 'b') || turns.filter(t => t === 'b').length > 2) continue;
    if (last && last.from === from && last.turns.join('') === turns.join('')) continue;
    const path = [from]; turns.forEach(t => path.push((path[path.length - 1] + WAY_TURNS[t][0]) % 4));
    if (d < 2 && last && last.answer === path[path.length - 1] && Math.random() < 0.5) continue;
    return { from, turns, path, answer: path[path.length - 1] };
  }
}
/* ---------- 3.0: Balance. Shapes with weights you have to work out, on a pair of scales ---------- */
const BAL_SHAPE = {
  c: ['#4da3ff', '<circle cx="12" cy="12" r="9"/>', 'circle'], t: ['#ffb454', '<path d="M12 3.2 21.6 20H2.4z"/>', 'triangle'],
  s: ['#3ddc97', '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/>', 'square'], d: ['#f78fb3', '<path d="M12 1.8 22.2 12 12 22.2 1.8 12z"/>', 'diamond'],
};
const balS = (k, size = 26) => `<svg class="bsh" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${BAL_SHAPE[k][0]}" aria-label="${BAL_SHAPE[k][2]}">${BAL_SHAPE[k][1]}</svg>`;
const balRow = (l, size) => l.map(k => balS(k, size)).join(''), balW = (l, w) => l.reduce((n, k) => n + w[k], 0);
const BAL_CFG = [{ max: 3, gap: 2 }, { max: 4, gap: 2 }, { max: 4, gap: 2 }, { max: 4, gap: 3 }];
function makeBalance(d, last) {
  const { max, gap } = BAL_CFG[d], ORDER = 'dstc';
  const same = Math.random() < 0.27;                                                                               // about one in four stays level
  for (;;) {
    const T = d === 0 ? 2 : pick([2, 3]), w = { c: 1, t: T }, facts = [['t', Array(T).fill('c')]];                 // a triangle weighs 2 or 3 circles
    if (d >= 2) { const two = Math.random() < 0.5; w.s = two ? 2 * T : T + 1; facts.push(['s', two ? ['t', 't'] : ['t', 'c']]); }
    if (d === 3) { const withT = Math.random() < 0.5; w.d = w.s + (withT ? T : 1); facts.push(['d', ['s', withT ? 't' : 'c']]); }
    const kinds = Object.keys(w), pan = () => Array.from({ length: R(1, max) }, () => pick(kinds)).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
    const L = pan(), Rt = pan(), wl = balW(L, w), wr = balW(Rt, w), diff = wl - wr;
    if (Math.abs(diff) > gap || wl > 16 || wr > 16 || (diff === 0) !== same) continue;
    /* take away what lies on both sides: something must be left on each, or there is nothing to think about */
    const a = L.slice(), b = Rt.slice(); for (let i = a.length - 1; i >= 0; i--) { const j = b.indexOf(a[i]); if (j >= 0) { a.splice(i, 1); b.splice(j, 1); } }
    if (!a.length || !b.length) continue;
    const used = new Set([...L, ...Rt]);
    if (!used.has(kinds[kinds.length - 1]) || used.size < 2) continue;                                              // the newest shape is always part of the question
    if (last && last.L.join('') === L.join('') && last.R.join('') === Rt.join('')) continue;
    return { facts, L, R: Rt, w, wl, wr, answer: diff > 0 ? 0 : diff === 0 ? 1 : 2 };
  }
}
const balHTML = (L, Rt, cls = '') => `<div class="bal ${cls}"><div class="bal-post"></div><div class="bal-beam"><div class="bal-pan l">${balRow(L)}</div><div class="bal-pan r">${balRow(Rt)}</div></div></div>`;
const balFacts = facts => `<div class="bal-f">${facts.map(([k, l]) => `<span>${balS(k, 22)}<i>=</i>${balRow(l, 22)}</span>`).join('')}</div>`;
const balWhy = q => `${Object.keys(q.w).filter(k => k !== 'c').map(k => `${balS(k, 17)} weighs ${q.w[k]} ${balS('c', 17)}`).join(', ')}. Left: <b>${q.wl}</b> ${balS('c', 17)}. Right: <b>${q.wr}</b> ${balS('c', 17)}.`;
/* ---------- 3.0: Number Rain. Numbers fall down, you tap the ones that fit the rule ---------- */
const RAIN_SECS = 90, RAIN_CFG = [{ fall: 5.4, gap: 1.15, n: 12 }, { fall: 4.8, gap: 1.05, n: 12 }, { fall: 6.4, gap: 1.55, n: 10 }, { fall: 6, gap: 1.5, n: 10 }];
const RAIN_RULES = [
  [{ say: 'even', f: n => n % 2 === 0 }, { say: 'odd', f: n => n % 2 === 1 }, { say: 'bigger than 50', f: n => n > 50 }, { say: 'smaller than 50', f: n => n < 50 }, { say: 'in the 5 times table', f: n => n % 5 === 0 }, { say: 'in the 10 times table', f: n => n % 10 === 0 }],
  [3, 4, 6, 7, 8, 9].map(k => ({ say: `in the ${k} times table`, k, f: n => n % k === 0 })),
];
const RAIN_TARGETS = [24, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60, 63, 64, 72];
function rainSum(v, d) {                                                     /* a small sum that makes v */
  const ways = [() => { const b = R(2, d === 2 ? 9 : 19); return `${v + b} − ${b}`; }];
  if (v >= 4) ways.push(() => { const a = R(2, v - 2); return `${a} + ${v - a}`; });
  const f = seqTo(v).map(i => i + 1).filter(a => a > 1 && a < v && v % a === 0 && a <= 12 && v / a <= 12);
  if (f.length) { const mul = () => { const a = pick(f); return `${a} × ${v / a}`; }; ways.push(mul, mul); }
  if (d === 3) ways.push(() => { const k = R(2, v > 60 ? 2 : v > 45 ? 3 : 4); return `${v * k} ÷ ${k}`; });                // nothing over 200 to divide
  return pick(ways)();
}
function makeRain(d, last) {
  const cfg = RAIN_CFG[d], lanes = [], seen = new Set();
  const lane = () => { let l; do l = R(0, 3); while (lanes.slice(-2).includes(l)); lanes.push(l); return l; };          // never right under the one or two before
  const goods = shuffle(seqTo(cfg.n).map(i => i < cfg.n / 2));                                                           // half of them fit the rule
  if (d < 2) {
    let rule; do rule = pick(RAIN_RULES[d]); while (last && last.say === rule.say);
    const drops = goods.map(good => {
      for (;;) {
        const v = rule.k ? (good ? rule.k * R(2, 12) : rule.k * R(2, 11) + pick([-2, -1, 1, 2].filter(x => Math.abs(x) < rule.k))) : R(2, 99);
        if (rule.f(v) !== good || seen.has(v)) continue;
        seen.add(v); return { t: String(v), v, good, lane: lane() };
      }
    });
    return { say: rule.say, k: rule.k || 0, sum: false, drops };
  }
  let target; do target = d === 2 ? R(8, 20) : pick(RAIN_TARGETS); while (last && last.target === target);
  const drops = goods.map(good => {
    for (;;) {
      const v = good ? target : target + pick([-3, -2, -1, 1, 2, 3]) * (d === 3 && Math.random() < 0.3 ? 2 : 1), t = rainSum(v, d);
      if (seen.has(t)) continue;
      seen.add(t); return { t, v, good, lane: lane() };
    }
  });
  return { say: String(target), target, sum: true, drops };
}
/* what to say after a mistake: tapped = a wrong one was tapped, else a right one fell to the ground */
function rainWhy(w, dr, tapped) {
  if (w.sum) return `${dr.t} = <b>${dr.v}</b>${tapped ? `, not ${w.say}` : ''}`;
  if (w.k) return tapped ? `<b>${dr.v}</b> is not ${w.say}. ${Math.floor(dr.v / w.k) * w.k} and ${Math.floor(dr.v / w.k) * w.k + w.k} are.` : `<b>${dr.v}</b> is ${w.say}: ${w.k} × ${dr.v / w.k}`;
  return `<b>${dr.v}</b> is ${tapped ? 'not ' : ''}${w.say}`;
}
/* ---------- 3.0: Price Tags. A list with prices, then the prices hide and you answer from memory ---------- */
const SHOP_ITEMS = ['milk', 'bread', 'eggs', 'rice', 'apples', 'cheese', 'coffee', 'tea', 'soap', 'pasta', 'butter', 'honey', 'juice', 'fish', 'nuts', 'soup', 'jam', 'flour', 'beans', 'lemons', 'onions', 'grapes', 'cookies', 'socks', 'pens', 'candles'];
const SHOP_LISTS = 4, SHOP_QS = 3;
const SHOP_CFG = [
  { n: 3, lo: 1, hi: 9, per: 3, kinds: ['price', 'price', 'which', 'most'] },
  { n: 4, lo: 2, hi: 15, per: 2.7, kinds: ['price', 'which', 'sum2', 'sum2', 'most'] },
  { n: 5, lo: 2, hi: 20, per: 2.5, kinds: ['price', 'sum2', 'diff', 'change', 'total'] },
  { n: 6, lo: 3, hi: 30, per: 2.3, kinds: ['sum2', 'diff', 'change', 'total', 'sum3'] },
];
const shopCap = t => t[0].toUpperCase() + t.slice(1);
/* four different prices to pick from, the right one among them, smallest first */
function shopNums(a, pool) {
  const got = new Set([a]);
  for (const x of pool) if (got.size < 4 && x > 0) got.add(x);
  for (let k = 1; got.size < 4; k++) got.add(a + k);
  const l = [...got].sort((x, y) => x - y);
  return { options: l.map(x => '$' + x), answer: l.indexOf(a) };
}
function shopQ(kind, items) {
  const n = items.length, ix = shuffle(seqTo(n)), [i, j, k] = ix, A = items[i], B = items[j], C = items[k], near = a => shuffle([a + 1, a - 1, a + 2, a - 2, a + 10, a - 10]);
  const others = shuffle(items.filter(x => x !== A).map(x => x.p)).slice(0, 2);
  const names = right => { const l = n <= 4 ? seqTo(n) : shuffle([right, ...shuffle(seqTo(n).filter(x => x !== right)).slice(0, 3)]).sort((x, y) => x - y); return { options: l.map(x => shopCap(items[x].n)), answer: l.indexOf(right), names: true }; };
  if (kind === 'price') return { key: 'p' + i, t: `What did the ${A.n} cost?`, ...shopNums(A.p, [...others, ...near(A.p)]), why: `The ${A.n} cost <b>$${A.p}</b>.`, show: [i] };
  if (kind === 'which') return { key: 'w' + i, t: `What cost $${A.p}?`, ...names(i), why: `<b>${shopCap(A.n)}</b> cost $${A.p}.`, show: [i] };
  if (kind === 'most') { const top = Math.random() < 0.5, r = seqTo(n).sort((x, y) => (items[x].p - items[y].p) * (top ? -1 : 1))[0]; return { key: 'm', t: `What cost the ${top ? 'most' : 'least'}?`, ...names(r), why: `<b>${shopCap(items[r].n)}</b> cost the ${top ? 'most' : 'least'}: $${items[r].p}.`, show: [r] }; }
  if (kind === 'sum2') { const a = A.p + B.p; return { key: 's' + Math.min(i, j) + Math.max(i, j), t: `What did the ${A.n} and the ${B.n} cost together?`, ...shopNums(a, near(a)), why: `${shopCap(A.n)} $${A.p} + ${B.n} $${B.p} = <b>$${a}</b>`, show: [i, j] }; }
  if (kind === 'sum3') { const a = A.p + B.p + C.p; return { key: 't3', t: `What did the ${A.n}, the ${B.n} and the ${C.n} cost together?`, ...shopNums(a, near(a)), why: `$${A.p} + $${B.p} + $${C.p} = <b>$${a}</b>`, show: [i, j, k] }; }
  if (kind === 'diff') { const [H, Lw, hi, lw] = A.p > B.p ? [A, B, i, j] : [B, A, j, i], a = H.p - Lw.p; return { key: 'd', t: `How much more did the ${H.n} cost than the ${Lw.n}?`, ...shopNums(a, near(a)), why: `${shopCap(H.n)} $${H.p} − ${Lw.n} $${Lw.p} = <b>$${a}</b>`, show: [hi, lw] }; }
  if (kind === 'change') { const sum = A.p + B.p, bill = [10, 20, 50, 100].find(b => b > sum), a = bill - sum; return { key: 'c', t: `You buy the ${A.n} and the ${B.n} and pay with $${bill}. What do you get back?`, ...shopNums(a, [bill - A.p, ...near(a)]), why: `$${A.p} + $${B.p} = $${sum}. $${bill} − $${sum} = <b>$${a}</b>`, show: [i, j] }; }
  const a = items.reduce((t, x) => t + x.p, 0);
  return { key: 'all', t: `What did all ${n} things cost together?`, ...shopNums(a, shuffle([a + 1, a - 1, a + 2, a - 2, a + 5, a - 5, a + 10, a - 10])), why: `${items.map(x => '$' + x.p).join(' + ')} = <b>$${a}</b>`, show: seqTo(n) };
}
function makeTags(d, last) {
  const cfg = SHOP_CFG[d], old = last ? last.items.map(x => x.n) : [];
  const names = shuffle(SHOP_ITEMS.filter(x => !old.includes(x))).slice(0, cfg.n), prices = shuffle(seqTo(cfg.hi - cfg.lo + 1).map(x => x + cfg.lo)).slice(0, cfg.n);
  const items = names.map((n, i) => ({ n, p: prices[i] })), qs = [], kinds = shuffle(cfg.kinds);
  for (let g = 0; qs.length < SHOP_QS && g < 60; g++) { const q = shopQ(kinds[g % kinds.length], items); if (!qs.some(x => x.key === q.key)) qs.push(q); }
  return { items, qs };
}
/* the list as a paper receipt: open = all prices, show = the rows whose price is shown anyway */
const shopPaper = (items, head, open, show = []) => `<div class="rcw"><div class="rc"><div class="rc-h">${head}</div>${items.map((x, i) => { const on = open || show.includes(i); return `<div class="rc-r ${on ? '' : 'hid'}"><span>${shopCap(x.n)}</span><i></i><b>${on ? '$' + x.p : '$?'}</b></div>`; }).join('')}</div></div>`;
/* ---------- 3.0: Dice Flash. Dice show for a moment, then their dots hide. What is the total? ---------- */
const DICE_CFG = [{ n: 3, red: 0, ms: 2600 }, { n: 4, red: 0, ms: 2400 }, { n: 5, red: 1, ms: 2800 }, { n: 6, red: 2, ms: 2600 }];
const DICE_PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
function makeDice(d, last) {
  const cfg = DICE_CFG[d];
  for (;;) {
    const dice = shuffle(seqTo(cfg.n).map(i => ({ v: R(1, 6), red: i < cfg.red, rot: R(-9, 9) })));
    const all = dice.reduce((t, x) => t + x.v, 0), a = dice.reduce((t, x) => t + (x.red ? -x.v : x.v), 0);
    if (a < 2 || (last && last.dice.map(x => x.v).join() === dice.map(x => x.v).join())) continue;
    const got = new Set(cfg.red ? [a, all] : [a]);                                                    // with red dice, "all added" is always there
    for (const x of shuffle([a + 1, a - 1, a + 2, a - 2, a + 3])) if (got.size < 4 && x > 0) got.add(x);
    const l = [...got].sort((x, y) => x - y), w = dice.filter(x => !x.red), r = dice.filter(x => x.red);
    return { dice, a, ms: cfg.ms, options: l, answer: l.indexOf(a), why: `${w.map(x => x.v).join(' + ')}${r.map(x => ` − ${x.v}`).join('')} = <b>${a}</b>` };
  }
}
const dieHTML = x => `<div class="die ${x.red ? 'red' : ''}" style="rotate:${x.rot || 0}deg">${seqTo(9).map(i => `<i class="${DICE_PIPS[x.v].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`;
const diceHTML = (dice, ms) => `<div class="dice n${dice.length}" style="--ms:${ms}ms">${dice.map(dieHTML).join('')}</div>`;
/* ---------- 3.0: Number Line. Tap the line where the number is; close enough counts ---------- */
const NLINE_TOL = [0.06, 0.05, 0.045, 0.04], NLINE_N = 100;                   // how far off still counts (part of the line); the line has 101 places to tap
const NLINE_FR = [['1/4', 1 / 4], ['3/4', 3 / 4], ['1/3', 1 / 3], ['2/3', 2 / 3], ['1/5', 1 / 5], ['2/5', 2 / 5], ['3/5', 3 / 5], ['4/5', 4 / 5], ['1/8', 1 / 8], ['3/8', 3 / 8], ['5/8', 5 / 8], ['7/8', 7 / 8], ['1/6', 1 / 6], ['5/6', 5 / 6], ['1/10', 0.1], ['3/10', 0.3], ['7/10', 0.7], ['9/10', 0.9],
  ['0.35', 0.35], ['0.15', 0.15], ['0.65', 0.65], ['0.85', 0.85], ['0.45', 0.45], ['0.05', 0.05], ['0.95', 0.95], ['0.28', 0.28], ['0.72', 0.72], ['30%', 0.3], ['70%', 0.7], ['15%', 0.15], ['90%', 0.9], ['45%', 0.45], ['55%', 0.55], ['12%', 0.12], ['88%', 0.88]];
const NLINE_RANGES = [[200, 600], [30, 90], [-50, 50], [100, 500], [40, 120], [-20, 20], [250, 750], [1000, 5000], [60, 100], [-100, 0], [500, 900], [-10, 30]];
const nlineNum = v => (v < 0 ? '−' : '') + Math.abs(v);
function makeNLine(d, last) {
  for (;;) {
    let q;
    if (d === 0) { const v = R(4, 96); q = { lo: 0, hi: 100, v, t: String(v), mid: '50', ticks: 10 }; }
    else if (d === 1) { const v = 10 * R(4, 96); q = { lo: 0, hi: 1000, v, t: String(v), mid: '500', ticks: 10 }; }
    else if (d === 2) { const [t, v] = pick(NLINE_FR); q = { lo: 0, hi: 1, v, t, mid: '½', ticks: 2 }; }
    else { const [lo, hi] = pick(NLINE_RANGES), v = lo + (hi - lo) / 20 * pick([2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18]); q = { lo, hi, v, t: nlineNum(v), mid: '', ticks: 2 }; }
    q.f = (q.v - q.lo) / (q.hi - q.lo); q.ends = [nlineNum(q.lo), nlineNum(q.hi)]; q.tol = NLINE_TOL[d];
    if (Math.abs(q.f - 0.5) < 0.02 || (last && (last.t === q.t || Math.abs(last.f - q.f) < 0.08))) continue;      // never the middle, never the same place twice
    return q;
  }
}
/* how far off, in the numbers of the line */
const nlineOff = (q, off) => q.hi - q.lo === 1 ? off.toFixed(2) : String(Math.round(off * (q.hi - q.lo)));
const nlineBar = (q, more = '') => `<div class="nl"><div class="nl-bar"></div>${seqTo(q.ticks + 1).map(k => `<i class="nl-t ${k % (q.ticks / 2) ? '' : 'big'}" style="left:${k / q.ticks * 100}%"></i>`).join('')}<span class="nl-e" style="left:0">${q.ends[0]}</span><span class="nl-e" style="left:100%">${q.ends[1]}</span>${q.mid ? `<span class="nl-e" style="left:50%">${q.mid}</span>` : ''}${more}</div>`;
const nlineHTML = q => `<div class="nlw"><div class="qcap">Where is this number? Tap the line.</div><div class="nl-q">${q.t}</div>${nlineBar(q, `<div class="nl-hit">${seqTo(NLINE_N + 1).map(i => `<button class="nl-s" data-act="put" data-i="${i}" tabindex="-1" aria-label="${i} of ${NLINE_N}"></button>`).join('')}</div>`)}<div class="nl-say"></div></div>`;
/* ---------- 3.0: How Many? Dots show for a moment. About how many were there? ---------- */
const CROWD_W = 200, CROWD_H = 110;
const CROWD_CFG = [{ lo: 8, hi: 16, step: 0, other: 0, ms: 1700 }, { lo: 14, hi: 30, step: 0.32, other: 0, ms: 1600 }, { lo: 14, hi: 28, step: 0.34, other: 1, ms: 1700 }, { lo: 22, hi: 48, step: 0.27, other: 1, ms: 1600 }];
/* dots that do not touch: each one is tried in free places until one fits */
function crowdSpots(n) {
  const gap = Math.min(24, Math.sqrt(CROWD_W * CROWD_H / n) * 0.62);
  for (;;) {
    const l = [];
    for (let i = 0; i < n; i++) {
      let ok = false;
      for (let t = 0; t < 300 && !ok; t++) { const x = R(8, CROWD_W - 8), y = R(8, CROWD_H - 8); if (l.every(o => (o.x - x) ** 2 + (o.y - y) ** 2 >= gap * gap)) { l.push({ x, y }); ok = true; } }
      if (!ok) break;
    }
    if (l.length === n) return { l, gap };
  }
}
function makeCrowd(d, last) {
  const cfg = CROWD_CFG[d];
  for (;;) {
    const a = R(cfg.lo, cfg.hi); if (last && last.a === a) continue;
    const b = cfg.other ? R(Math.round(a * 0.5), Math.round(a * 1.1)) : 0, room = Math.floor((a - 2) / 3), step = cfg.step ? Math.max(3, Math.min(Math.round(a * cfg.step), room)) : Math.min(3, room), at = R(0, 3);      // room: the right answer must be able to stand in every place, also as the biggest
    const l = seqTo(4).map(i => a + (i - at) * step); if (l[0] < 2) continue;
    const S = crowdSpots(a + b), dots = shuffle(S.l).map((o, i) => ({ x: o.x, y: o.y, c: i < a ? 0 : 1 }));
    return { a, b, dots, gap: S.gap, r: +(S.gap * 0.3).toFixed(2), ms: cfg.ms, options: l, answer: at, why: `There were <b>${a}</b>${cfg.other ? ' yellow' : ''} dots.` };
  }
}
const crowdHTML = (q, still) => `<svg class="crowd ${still ? 'still' : ''}" viewBox="0 0 ${CROWD_W} ${CROWD_H}" style="--ms:${q.ms || 0}ms" aria-hidden="true">${q.dots.map(o => `<circle class="c${o.c}" cx="${o.x}" cy="${o.y}" r="${q.r}"/>`).join('')}</svg>`;
/* ---------- 3.0: Number Partners. A board of numbers: tap two that make the target together, until the board is empty ---------- */
const PARTNER_CFG = [{ t: 20, n: 5, lo: 1, hi: 9, by: 1, near: 0 }, { t: 100, n: 6, lo: 5, hi: 45, by: 5, near: 0 }, { t: 100, n: 6, lo: 11, hi: 49, by: 1, near: 1 }, { t: 1000, n: 6, lo: 105, hi: 495, by: 5, near: 1 }];
/* every small number is on the board once, and so is its partner: so each tile has exactly one partner */
function makePartner(d, last) {
  const cfg = PARTNER_CFG[d];
  for (;;) {
    const got = new Set();
    for (let guard = 0; got.size < cfg.n && guard < 400; guard++) {
      let a = R(cfg.lo / cfg.by, cfg.hi / cfg.by) * cfg.by;
      if (cfg.near && got.size && got.size % 2) { const o = pick([...got]); a = o + pick(cfg.t === 1000 ? [-100, 100, -10, 10, -5, 5] : [-1, 1, -10, 10]); }      // a look-alike of one that is there: 37 next to 47 or 38
      if (a >= cfg.lo && a <= cfg.hi && a * 2 !== cfg.t && !(cfg.near && cfg.t === 100 && a % 10 === 0)) got.add(a);
    }
    if (got.size < cfg.n) continue;
    const tiles = shuffle([...got].flatMap(a => [a, cfg.t - a]));
    if (last && last.tiles.join() === tiles.join()) continue;
    return { t: cfg.t, tiles };
  }
}
const partnerHTML = q => `<div class="matew"><div class="qcap">Tap two numbers that make <b>${q.t}</b></div><div class="mates n${q.tiles.length}">${q.tiles.map((v, i) => `<button class="mate" data-act="mate" data-i="${i}" style="--i:${i}"><b>${v}</b></button>`).join('')}</div><div class="mate-say"></div></div>`;
function quickGame(ctx, g) {
  let q = null, n = 0, tries = 0, lock = false, run = 0, top = 0;
  const cd = ctx.countdown(g.secs, () => ctx.end({ score: n, answered: tries, correct: n, stats: [...secsLeftStats(n, tries), ['Best run', top]] }));
  const next = () => { q = ctx.make(() => g.make(q)); lock = false; ctx.stage.innerHTML = g.draw(q); };
  const choose = i => {
    const els = $$('.opt', ctx.stage); if (lock || i < 0 || i >= els.length) return;
    lock = true; tries++;
    const ok = i === q.answer;
    els[q.answer].classList.add('ok');
    if (ok) { n++; run++; top = Math.max(top, run); sfx('ok', Math.min(run, 8)); if (run >= 3 && typeof floatUp === 'function' && ctx.stage.getBoundingClientRect) { const r = ctx.stage.getBoundingClientRect(); floatUp(`${icon('flame', 15)}<b>${run}</b> in a row`, r.left + r.width / 2, r.top + 14, 'streak'); } } else { run = 0; els[i].classList.add('bad', 'shake'); sfx('bad'); cd.add(-g.cost); if (g.hold) { ctx.hud({ score: n }); whyCard(ctx, cd, g.why(q, i), next); if (g.shown) g.shown(q); return; } const w = $('.qwhy', ctx.stage); if (w && g.why) { w.innerHTML = g.why(q); w.classList.add('on'); } }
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
        ctx.make(() => { l = makeBalls(cfg.n, v); lit = shuffle(seqTo(cfg.n)).slice(0, cfg.m); return [l, lit]; }); asked += cfg.m;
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
  {
    id: 'odd', name: 'Odd One Out', tag: 'Logic', cat: 'logic', color: '#c77dff', icon: 'odd', unit: 'right',
    blurb: 'Three numbers have something in common. Which one does not fit?',
    modes: ['Even, odd and the 5 times table', 'All times tables and last digits', 'Squares, primes and harder tables', 'Digit sums and bigger numbers'],
    start(ctx) {
      quickGame(ctx, {
        secs: [60, 75, 90, 90][ctx.d], cost: 4, ok: 380, hold: true, make: last => makeOdd(ctx.d, last),
        why: q => `<p class="yes">${icon('check', 16)}<span><b>${q.three.join(', ')}</b> ${q.say}. <b>${q.odd}</b> does not fit.</span></p>`,
        draw: q => `<div class="cubew oddw"><div class="qcap">Which number does not fit?</div><div class="opts4">${q.nums.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'deal', name: 'Best Deal', tag: 'Real life', cat: 'num', color: '#3ddc97', icon: 'tag', unit: 'right',
    blurb: 'Two offers in the shop. Which one is cheaper for one piece?',
    modes: ['Whole dollars, small packs', 'Half dollars', 'Dimes and bigger packs', 'Big packs, close prices'],
    start(ctx) {
      quickGame(ctx, {
        secs: [60, 75, 90, 120][ctx.d], cost: 4, ok: 380, wait: 2100, make: last => makeDeal(ctx.d, last),
        why: q => `<span>${q.o.map(x => `${dealMoney(x.p)} ÷ ${x.n} = <b>${dealMoney(x.u)}</b> each`).join(' · ')}</span>`,
        keys: e => e.key === 'ArrowLeft' || e.key === '1' ? 0 : e.key === 'ArrowRight' || e.key === '2' ? 1 : -1,
        draw: q => `<div class="cubew dealw"><div class="qcap">Which is the better deal?${tx(' Use ← and →', '')}</div><div class="opts2">${q.o.map((x, i) => `<button class="opt" data-act="pick" data-i="${i}"><small>${x.n} ${x.n === 1 ? q.thing.replace(/s$/, '') : q.thing}</small><b>${dealMoney(x.p)}</b></button>`).join('<span class="cmp-or">or</span>')}</div><div class="qwhy"></div></div>`,
      });
    },
  },
  {
    id: 'machine', name: 'Number Machine', tag: 'Logic', cat: 'num', color: '#4da3ff', icon: 'machine', unit: 'right',
    blurb: 'A number goes in, another comes out. Find out what the machine does.',
    modes: ['One step: plus, minus or times', 'Two steps: times, then plus', 'Times itself, and bigger steps', 'Tricky machines'],
    start(ctx) {
      quickGame(ctx, {
        secs: [75, 90, 120, 120][ctx.d], cost: 5, ok: 420, hold: true, make: last => makeMachine(ctx.d, last),
        why: q => `<p class="yes">${icon('check', 16)}<span>The machine does <b>${q.say}</b>. So ${q.x} becomes <b>${q.a}</b>.</span></p>`,
        draw: q => `<div class="cubew mchw">${machineHTML(q.pairs, q.x)}<div class="opts4">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'change', name: 'Right Change', tag: 'Real life', cat: 'num', color: '#ffc857', icon: 'coin', unit: 'right',
    blurb: 'You pay in the shop. How much money do you get back?',
    modes: ['Whole dollars', 'Quarters, from $10 or $20', 'Any price, from $20 or $50', 'Every cent, from $50 or $100'],
    start(ctx) {
      quickGame(ctx, {
        secs: [60, 75, 90, 120][ctx.d], cost: 4, ok: 380, hold: true, make: last => makeChange(ctx.d, last),
        why: q => `<p class="yes">${icon('check', 16)}<span>Count up from the bill. ${q.why}</span></p>`,
        draw: q => `<div class="cubew chw"><div class="qcap">How much change do you get?</div><div class="chg"><div><small>The bill</small><b>${dealMoney(q.bill)}</b></div><i>${icon('right', 20)}</i><div class="pay"><small>You pay with</small><b>${dealMoney(q.pay)}</b></div></div><div class="opts4">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${dealMoney(o)}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'clock', name: 'Time Jump', tag: 'Real life', cat: 'num', color: '#ff9f6b', icon: 'clock', unit: 'right',
    blurb: 'What time is it later? How long does it take? Count with hours and minutes.',
    modes: ['Whole and half hours', 'Minutes over the full hour', 'Hours and minutes, later and earlier', 'Every minute, and how long it takes'],
    start(ctx) {
      quickGame(ctx, {
        secs: [60, 75, 90, 120][ctx.d], cost: 4, ok: 380, hold: true, make: last => makeClock(ctx.d, last),
        why: q => `<p class="yes">${icon('check', 16)}<span>${q.why}</span></p>`,
        draw: q => `<div class="cubew clkw"><div class="qcap">${q.kind === 'long' ? 'How long is that?' : q.kind === 'later' ? 'What time is it then?' : 'What time was it then?'}</div><div class="clk">${q.kind === 'long' ? `<b>${clockT(q.t)}</b><i>${icon('right', 22)}</i><b>${clockT(q.e)}</b>` : `<b>${clockT(q.t)}</b><span>${q.kind === 'later' ? '+' : '−'} ${clockJ(q.j)}</span>`}</div><div class="opts4${q.kind === 'long' ? ' wide' : ''}">${q.opts.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'way', name: 'Which Way', tag: 'Focus', cat: 'focus', color: '#5ad1e6', icon: 'compass', unit: 'right',
    blurb: 'You turn right, left and around. Where do you face at the end?',
    modes: ['Two or three turns, from North', 'Three turns, also turn around', 'Four turns, from any side', 'Five or six turns'],
    start(ctx) {
      quickGame(ctx, {
        secs: [60, 60, 75, 90][ctx.d], cost: 4, ok: 380, hold: true, make: last => makeWay(ctx.d, last),
        why: q => `<p class="yes">${icon('check', 16)}<span>${q.path.map((v, i) => i === q.path.length - 1 ? `<b>${WAY_DIRS[v]}</b>` : WAY_DIRS[v]).join(' → ')}</span></p>`,
        keys: e => ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key),
        draw: q => `<div class="cubew wayw"><div class="qcap">Where do you face at the end?${tx(' Use the arrow keys', '')}</div><div class="trn"><span class="trn-s">You face <b>${WAY_DIRS[q.from]}</b></span>${q.turns.map(t => `<span class="trn-t">${icon(WAY_TURNS[t][2], 17)}${WAY_TURNS[t][1]}</span>`).join('')}</div>
          <div class="way4">${WAY_DIRS.map((n, i) => `<button class="opt w${i}" data-act="pick" data-i="${i}"><b>${n}</b></button>`).join('')}<span class="way-me" style="--turn:${q.from * 90}deg">${icon('north', 26)}</span></div></div>`,
      });
    },
  },
  {
    id: 'balance', name: 'Balance', tag: 'Logic', cat: 'logic', color: '#f78fb3', icon: 'scales', unit: 'right',
    blurb: 'You know what the shapes weigh. Which side of the scales goes down?',
    modes: ['Circles and triangles', 'A triangle can weigh 3 circles', 'Three shapes', 'Four shapes'],
    start(ctx) {
      quickGame(ctx, {
        secs: [60, 75, 90, 120][ctx.d], cost: 4, ok: 720, hold: true, make: last => makeBalance(ctx.d, last),
        why: q => `<p class="yes">${icon('check', 16)}<span class="bal-w">${balWhy(q)}</span></p>`,
        keys: e => e.key === 'ArrowLeft' || e.key === '1' ? 0 : e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === '2' ? 1 : e.key === 'ArrowRight' || e.key === '3' ? 2 : -1,
        draw: q => `<div class="cubew balw"><div class="qcap">Which side is heavier?${tx(' Use ← ↓ →', '')}</div>${balFacts(q.facts)}${balHTML(q.L, q.R)}<div class="opts3">${['Left', 'Same', 'Right'].map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'rain', name: 'Number Rain', tag: 'Speed', cat: 'focus', color: '#6ea8ff', icon: 'drop', unit: 'right',
    blurb: 'Numbers fall down. Tap the ones that fit the rule before they reach the ground.',
    modes: ['Even, odd, bigger, smaller', 'Times tables', 'Small sums that make a number', 'Harder sums, bigger numbers'],
    start(ctx) {
      const cfg = RAIN_CFG[ctx.d];
      let wave = null, queue = [], live = [], lives = 3, score = 0, taps = 0, missed = 0, t = 0, nextAt = 0.7, at = performance.now(), over = false, hold = 0, waves = 0;
      const newWave = () => { wave = ctx.make(() => makeRain(ctx.d, wave)); queue = wave.drops.slice(); waves++; };
      newWave();
      const finish = () => { if (over) return; over = true; cd.stop(); ctx.later(() => ctx.end({ score, answered: taps + missed, correct: score, stats: [['Right taps', score], ['Missed', missed], ['Wrong taps', taps - score]] }), lives <= 0 ? 1200 : 350); };
      const cd = ctx.countdown(RAIN_SECS, finish);
      ctx.stage.innerHTML = `<div class="rainw"><div class="rain-rule"></div><div class="nrain"><div class="rain-floor"></div>${tx([0, 1, 2, 3].map(i => `<i class="rain-k" style="left:${14 + i * 24}%">${i + 1}</i>`).join(''), '')}</div><div class="rain-say"></div></div>`;
      const F = $('.nrain', ctx.stage), ruleEl = $('.rain-rule', ctx.stage), sayEl = $('.rain-say', ctx.stage);
      const showRule = () => { ruleEl.innerHTML = wave.sum ? `Tap what makes <b>${wave.say}</b>` : `Tap what is <b>${wave.say}</b>`; ruleEl.classList.remove('new'); void ruleEl.offsetWidth; ruleEl.classList.add('new'); if (waves > 1) sfx('pop'); };
      const hud = () => ctx.hud({ lives, score, label: 'right' });
      const say = (html, cls) => { sayEl.className = 'rain-say ' + cls; sayEl.innerHTML = html; hold = t + 2.6; };
      const lose = () => { lives--; hud(); sfx('bad'); F.classList.remove('hit'); void F.offsetWidth; F.classList.add('hit'); if (lives <= 0) finish(); };
      const drop = dr => { live = live.filter(x => x !== dr); dr.gone = true; const el = dr.el; ctx.later(() => el.remove(), 420); };
      ctx.acts.drop = el => {
        const dr = live.find(x => x.el === el); if (over || !dr || dr.gone) return;
        taps++; drop(dr);
        if (dr.good) { score++; sfx('ok', Math.min(score, 8)); el.classList.add('pop'); hud(); } else { el.classList.add('bad'); say(rainWhy(wave, dr, true), 'no'); lose(); }
      };
      F.addEventListener('pointerdown', e => { const b = e.target && e.target.closest && e.target.closest('.drop'); if (b) ctx.acts.drop(b); });   // a tap counts when the finger goes down: the number may have moved on when it lifts
      ctx.keys = e => { const i = '1234'.indexOf(e.key); if (i < 0 || e.key.length !== 1) return false; const dr = live.filter(x => x.lane === i).sort((a, b) => b.y - a.y)[0]; if (dr) ctx.acts.drop(dr.el); return true; };
      ctx.every(() => {
        if (over) return;
        const now = performance.now(), dt = Math.min(Math.max(0, now - at) / 1000, 0.1); at = now; t += dt;
        const H = F.clientHeight || 360, fast = Math.max(0.72, 1 - (waves - 1) * 0.05);
        if (hold && t > hold) { hold = 0; sayEl.innerHTML = ''; }
        if (!queue.length && !live.length) { newWave(); showRule(); nextAt = t + 1; }                       // the rule only changes when the sky is empty
        if (queue.length && t >= nextAt) {
          const dr = queue.shift(), el = document.createElement('button');
          el.className = 'drop' + (wave.sum ? ' sum' : ''); el.dataset.act = 'drop'; el.tabIndex = -1; el.textContent = dr.t; el.style.left = 14 + dr.lane * 24 + '%';
          F.appendChild(el); live.push(Object.assign({ el, y: -56 }, dr)); nextAt = t + cfg.gap * fast;
        }
        const v = (H + 56) / (cfg.fall * fast);
        for (const dr of live.slice()) {
          dr.y += v * dt; dr.el.style.transform = `translate(-50%, ${dr.y.toFixed(1)}px)`;
          if (dr.y >= H - 58) { drop(dr); if (dr.good) { missed++; dr.el.classList.add('miss'); say(rainWhy(wave, dr, false), 'miss'); lose(); } else dr.el.classList.add('fade'); }
        }
      }, 16);
      ctx.clocks.push({ on: () => !over, stop() {}, start() { at = performance.now(); } });
      showRule(); hud();
    },
  },
  {
    id: 'shop', name: 'Price Tags', tag: 'Memory', cat: 'mem', color: '#7ee0a1', icon: 'receipt', unit: 'right',
    blurb: 'Look at the prices. Then they hide, and you answer the questions from memory.',
    modes: ['3 things. What did it cost?', '4 things. Add two prices', '5 things. Add, take away, change', '6 things and bigger prices'],
    start(ctx) {
      const cfg = SHOP_CFG[ctx.d], lists = [];
      for (let i = 0; i < SHOP_LISTS; i++) lists.push(ctx.make(() => makeTags(ctx.d, lists[i - 1])));
      let li = -1, qi = 0, score = 0, tries = 0, lock = true, L = null, tok = 0, phase = '';
      const head = () => `List ${li + 1} of ${SHOP_LISTS}`, hud = () => ctx.hud({ score, label: 'right' });
      const ask = () => {
        const q = L.qs[qi]; lock = false; phase = 'ask';
        ctx.stage.innerHTML = `<div class="shopw">${shopPaper(L.items, head(), false)}<div class="shop-q">${q.t}</div><div class="opts4 ${q.names ? 'wide' : ''} n${q.options.length}">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div><div class="qwhy"></div></div>`;
      };
      const hide = () => { tok++; sfx('pop'); ask(); };
      const nextList = () => {
        li++; if (li >= SHOP_LISTS) { phase = 'over'; ctx.end({ score, answered: tries, correct: score, stats: [['Right', `${score}/${tries}`], ['Lists', SHOP_LISTS]] }); return; }
        L = lists[li]; qi = 0; lock = true; phase = 'show'; const my = ++tok, ms = Math.round(cfg.n * cfg.per * 1000);
        ctx.stage.innerHTML = `<div class="shopw">${shopPaper(L.items, head(), true)}<div class="shop-bar"><i style="animation-duration:${ms}ms"></i></div><div class="shop-q dim">Remember the prices. Then they hide.</div><button class="btn primary" data-act="ready">I know them ${kbd('Enter')}</button></div>`;
        hud(); ctx.later(() => { if (my === tok && phase === 'show') hide(); }, ms);
      };
      const choose = i => {
        const q = L && L.qs[qi], els = $$('.opt', ctx.stage); if (phase !== 'ask' || lock || !q || i < 0 || i >= els.length) return;
        lock = true; tries++; const ok = i === q.answer; els[q.answer].classList.add('ok');
        if (ok) { score++; sfx('ok', Math.min(score, 8)); }
        else {
          els[i].classList.add('bad', 'shake'); sfx('bad');
          const w = $('.qwhy', ctx.stage); w.innerHTML = `<span>${q.why}</span>`; w.classList.add('on');
          $$('.rc-r', ctx.stage).forEach((r, k) => { if (q.show.includes(k)) { r.classList.remove('hid'); r.classList.add('shown'); $('b', r).textContent = '$' + L.items[k].p; } });
        }
        hud();
        ctx.later(() => { qi++; if (qi >= L.qs.length) nextList(); else ask(); }, ok ? 520 : 2600);
      };
      ctx.acts.pick = el => choose(+el.dataset.i);
      ctx.acts.ready = () => { if (phase === 'show') hide(); };
      ctx.keys = e => { if (phase === 'show' && e.key === 'Enter') { hide(); return true; } if (/^[1-4]$/.test(e.key)) { choose(+e.key - 1); return true; } return false; };
      nextList();
    },
  },
  {
    id: 'dice', name: 'Dice Flash', tag: 'Memory', cat: 'mem', color: '#ff8f70', icon: 'dice', unit: 'right',
    blurb: 'Dice show for a moment, then the dots hide. What do they add up to?',
    modes: ['3 dice', '4 dice', '5 dice. The red one is taken away', '6 dice. Two red ones are taken away'],
    start(ctx) {
      const red = DICE_CFG[ctx.d].red;
      quickGame(ctx, {
        secs: [60, 60, 75, 75][ctx.d], cost: 3, ok: 480, wait: 2000, make: last => makeDice(ctx.d, last),
        why: q => `<span>${q.why}</span>`,
        draw: q => `<div class="dicew"><div class="qcap">Add the dice.${red ? ` Take the red ${red > 1 ? 'ones' : 'one'} away.` : ''}</div>${diceHTML(q.dice, q.ms)}<div class="qwhy"></div><div class="opts4">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'nline', name: 'Number Line', tag: 'Number sense', cat: 'num', color: '#b79cff', icon: 'ruler', unit: 'right',
    blurb: 'A number and an empty line. Tap the line where the number is. Close enough counts.',
    modes: ['A line from 0 to 100', 'A line from 0 to 1000', 'Fractions, decimals and percent', 'Lines that start anywhere'],
    start(ctx) {
      let q = null, n = 0, tries = 0, lock = true, miss = 0, run = 0, cur = -1;
      const cd = ctx.countdown([60, 60, 75, 75][ctx.d], () => ctx.end({ score: n, answered: tries, correct: n, stats: [...secsLeftStats(n, tries), ['Average miss', tries ? `${Math.round(miss / tries * 100)}%` : '-']] }));
      const next = () => { q = ctx.make(() => makeNLine(ctx.d, q)); lock = false; cur = -1; ctx.stage.innerHTML = nlineHTML(q); };
      const put = i => {
        if (lock || !(i >= 0 && i <= NLINE_N)) return;
        lock = true; tries++;
        const off = Math.abs(i / NLINE_N - q.f), ok = off <= q.tol + 1e-9, L = $('.nl', ctx.stage); miss += off;
        L.classList.add('done', ok ? 'ok' : 'no');
        L.insertAdjacentHTML('beforeend', `<i class="nl-z" style="left:${((q.f - q.tol) * 100).toFixed(2)}%;width:${(q.tol * 200).toFixed(2)}%"></i><i class="nl-m you" style="left:${i}%"></i><i class="nl-m true" style="left:${(q.f * 100).toFixed(2)}%"><b>${q.t}</b></i>`);
        $('.nl-say', ctx.stage).innerHTML = off <= 0.015 ? '<b class="g">Spot on!</b>' : ok ? `<b class="g">Close enough.</b> Off by ${nlineOff(q, off)}.` : `<b class="r">Too far.</b> Off by ${nlineOff(q, off)}. The green part counts.`;
        if (ok) { n++; run++; sfx('ok', Math.min(run, 8)); } else { run = 0; sfx('bad'); cd.add(-3); }
        ctx.hud({ score: n }); ctx.later(next, ok ? 900 : 1900);
      };
      ctx.acts.put = el => put(+el.dataset.i);
      ctx.keys = e => {                                                       // arrow keys move a marker, Enter sets it
        const step = { ArrowLeft: -2, ArrowRight: 2, ArrowDown: -10, ArrowUp: 10 }[e.key];
        if (step && !lock) { cur = Math.max(0, Math.min(NLINE_N, (cur < 0 ? 50 : cur) + step)); const L = $('.nl', ctx.stage); let c = $('.nl-c', L); if (!c) { L.insertAdjacentHTML('beforeend', '<i class="nl-m nl-c"></i>'); c = $('.nl-c', L); } c.style.left = cur + '%'; return true; }
        if ((e.key === 'Enter' || e.key === ' ') && cur >= 0 && !lock) { put(cur); return true; }
        return false;
      };
      ctx.hud({ score: 0, label: 'right' });
      next();
    },
  },
  {
    id: 'crowd', name: 'How Many?', tag: 'Number sense', cat: 'num', color: '#5fd4c4', icon: 'crowd', unit: 'right',
    blurb: 'Dots show for a moment. No time to count: about how many were there?',
    modes: ['8 to 16 dots', '14 to 30 dots', 'Two colors. Only the yellow ones count', 'Two colors, up to 48 yellow dots'],
    start(ctx) {
      const two = CROWD_CFG[ctx.d].other;
      quickGame(ctx, {
        secs: 60, cost: 3, ok: 480, wait: 2000, make: last => makeCrowd(ctx.d, last),
        why: q => `<span>${q.why}</span>`,
        draw: q => `<div class="crowdw"><div class="qcap">${two ? 'How many <b class="cy">yellow</b> dots?' : 'How many dots?'}</div>${crowdHTML(q)}<div class="qwhy"></div><div class="opts4">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}"><b>${o}</b></button>`).join('')}</div></div>`,
      });
    },
  },
  {
    id: 'partner', name: 'Number Partners', tag: 'Head sums', cat: 'num', color: '#ff9fd0', icon: 'mates', unit: 'pairs',
    blurb: 'Tap two numbers that make the target together. Clear the board, then comes the next one.',
    modes: ['Make 20', 'Make 100, in steps of 5', 'Make 100, any numbers', 'Make 1000'],
    start(ctx) {
      let q = null, n = 0, tries = 0, sel = -1, lock = true, run = 0, boards = 0, left = 0;
      const cd = ctx.countdown(60, () => ctx.end({ score: n, answered: tries, correct: n, stats: [...secsLeftStats(n, tries), ['Boards cleared', boards]] }));
      const el = i => $(`.mate[data-i="${i}"]`, ctx.stage), say = h => { const e = $('.mate-say', ctx.stage); if (e) e.innerHTML = h; };
      const next = () => { q = ctx.make(() => makePartner(ctx.d, q)); sel = -1; left = q.tiles.length; lock = false; ctx.stage.innerHTML = partnerHTML(q); };
      ctx.acts.mate = b => {
        const i = +b.dataset.i; if (lock || !(i >= 0 && i < q.tiles.length) || b.classList.contains('gone')) return;
        if (sel < 0) { sel = i; b.classList.add('on'); sfx('key'); return; }
        if (sel === i) { sel = -1; b.classList.remove('on'); return; }
        const a = q.tiles[sel], c = q.tiles[i], A = el(sel); tries++;
        if (a + c === q.t) {
          n++; run++; left -= 2; sfx('ok', Math.min(run, 8)); [A, b].forEach(e => { e.classList.remove('on'); e.classList.add('gone'); e.disabled = true; });
          say(`<b class="g">${a} + ${c} = ${q.t}</b>`); ctx.hud({ score: n }); sel = -1;
          if (!left) { boards++; lock = true; ctx.later(next, 520); }
        } else {
          run = 0; sfx('bad'); cd.add(-3); lock = true; [A, b].forEach(e => { e.classList.remove('on'); e.classList.add('no'); });
          say(`<b class="r">${a} + ${c} = ${a + c}</b>, not ${q.t}.`);
          ctx.later(() => { [A, b].forEach(e => e.classList.remove('no')); sel = -1; lock = false; }, 700);
        }
      };
      ctx.hud({ score: 0, label: 'pairs' });
      next();
    },
  },
);

/* the games that came with 3.0: the games page shows them first, until each was played once */
const NEW_GAMES = ['rain', 'shop', 'dice', 'nline', 'partner', 'crowd', 'balance', 'odd', 'machine', 'deal', 'change', 'clock', 'way'];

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
  odd:      [[5, 9, 13], [5, 9, 13], [4, 7, 11], [3, 6, 9]],
  deal:     [[6, 10, 14], [5, 9, 13], [4, 7, 11], [3, 6, 9]],
  machine:  [[5, 9, 13], [4, 7, 11], [3, 6, 9], [2, 4, 7]],
  change:   [[5, 9, 13], [5, 8, 12], [4, 7, 10], [3, 6, 9]],
  clock:    [[5, 9, 13], [5, 8, 12], [4, 7, 10], [3, 5, 8]],
  way:      [[6, 11, 16], [5, 9, 13], [5, 8, 12], [4, 7, 10]],
  balance:  [[6, 10, 15], [5, 9, 13], [4, 7, 11], [3, 6, 9]],
  rain:     [[8, 14, 20], [9, 16, 23], [6, 10, 15], [6, 10, 15]],
  shop:     [[7, 10, 12], [7, 10, 12], [6, 9, 11], [5, 8, 11]],
  dice:     [[7, 11, 15], [6, 10, 14], [6, 10, 14], [5, 8, 12]],
  nline:    [[7, 11, 15], [7, 11, 15], [6, 10, 14], [6, 10, 13]],
  crowd:    [[7, 11, 15], [6, 10, 14], [6, 9, 13], [5, 8, 12]],
  partner:  [[10, 16, 22], [9, 14, 20], [7, 11, 15], [6, 9, 13]],
};
const scoreStars = (id, d, score) => GOALS[id][d].filter(x => score >= x).length;
/* stars of one game, of all its difficulties together (at most 12) */
const gameStars = id => { const b = (Store.data.games[id] || {}).best || []; return [0, 1, 2, 3].reduce((a, d) => a + scoreStars(id, d, b[d] || 0), 0); };
const allGameStars = (list = GAMES) => list.reduce((a, g) => a + gameStars(g.id), 0);
