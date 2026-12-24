'use strict';
/* Hints that teach: every hint finds the next step a person could find, does it, and says why. */

/* shows the reason above the board until the next tap (or 9 seconds) and marks the squares it talks about */
const untell = ctx => { if (ctx.untell) ctx.untell(); };
/* is a finger (or the mouse button) down right now? What must not happen under a finger waits in Finger.then */
const Finger = { down: false, then: null };
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('pointerdown', () => { Finger.down = true; Finger.then = null; }, true);
  const up = () => { Finger.down = false; const f = Finger.then; Finger.then = null; if (f) f(); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
}
function tell(ctx, say, hit = [], look = []) {
  untell(ctx);
  let w = ctx.stage.previousElementSibling;
  if (!w || !w.classList.contains('whyw')) { w = document.createElement('div'); w.className = 'whyw'; ctx.stage.before(w); }
  const mark = (l, c, on) => l.forEach(el => el && el.classList.toggle(c, on)), me = {};
  w.innerHTML = `<div class="why">${icon('bulb', 17)}<span>${say}</span></div>`;
  mark(look, 'looked', true); mark(hit, 'hinted', true); ctx.whyNow = me;
  /* never on top of the squares it talks about: then it moves to the other end of the board */
  /* the board moves down a little when the words would lie on it, as far as there is room below.
     It stays there when the words go, so it never moves under a finger. A new board starts in the middle again */
  const glide = (a, z) => { if (a !== z && ctx.stage.animate && typeof Polish !== 'undefined' && !Polish.still()) ctx.stage.animate([{ transform: `translateY(${a}px)` }, { transform: `translateY(${z}px)` }], { duration: 170, easing: 'ease' }); };
  const kids = [...ctx.stage.children].filter(el => el.offsetHeight), was = ctx.stageDown || 0;
  if (kids.length) {
    ctx.stage.style.transform = '';
    const b = w.firstElementChild.getBoundingClientRect(), need = b.bottom + 6 - kids[0].getBoundingClientRect().top, room = ctx.stage.getBoundingClientRect().bottom - kids[kids.length - 1].getBoundingClientRect().bottom - 4;
    const by = Math.max(0, Math.round(Math.min(need, room, 90)));
    ctx.stageDown = by; ctx.stage.style.transform = by ? `translateY(${by}px)` : '';
    ctx.stageTop = kids[0];
    if (!ctx.stageWatch && typeof MutationObserver !== 'undefined') {
      const stage = ctx.stage;
      const back = () => { if (ctx.whyNow || !ctx.stageDown || ctx.stageTop.isConnected) return; const d = ctx.stageDown; ctx.stageDown = 0; stage.style.transform = ''; glide(d, 0); };
      ctx.stageWatch = new MutationObserver(() => { if (Finger.down) Finger.then = back; else back(); });      // small things that come and go (a +1 that floats up) change nothing
      ctx.stageWatch.observe(stage, { childList: true });
    }
  }
  const box = w.firstElementChild, all = [...hit, ...look].filter(Boolean), over = () => { const b = box.getBoundingClientRect(); return all.some(el => { const r = el.getBoundingClientRect(); return r.top < b.bottom && r.bottom > b.top && r.left < b.right && r.right > b.left; }); };
  if (all.length && over()) {
    const end = all[0].parentElement.getBoundingClientRect().bottom;
    box.style.top = `${end - w.getBoundingClientRect().top - box.offsetHeight}px`;
    if (over()) box.style.top = '';
  }
  glide(was, ctx.stageDown || 0);
  ctx.untell = () => { if (ctx.whyNow !== me) return; ctx.whyNow = null; w.innerHTML = ''; mark(look, 'looked', false); mark(hit, 'hinted', false); };
  document.addEventListener('pointerdown', ctx.untell, { capture: true, once: true });      // the next tap closes it
  ctx.later(ctx.untell, 9000);
}
const LONG_LOOK = 'This one takes a longer look.';
const listOf = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

/* ---------- Mini Sudoku ---------- */
function sudokuWhy(g, sol, given, cfg, sel) {
  const { n, bw, bh } = cfg, peers = sudokuPeers(cfg), all = seqTo(n * n), row = i => Math.floor(i / n), col = i => i % n, box = i => Math.floor(row(i) / bh) * (n / bw) + Math.floor(col(i) / bw);
  const wrong = i => g[i] && g[i] !== sol[i], bad = sel >= 0 && wrong(sel) ? sel : all.find(wrong);
  if (bad !== undefined) return { i: bad, v: sol[bad], say: `The ${g[bad]} here was wrong. It is ${sol[bad]}.`, look: [] };
  const free = i => seqTo(n).map(v => v + 1).filter(v => !peers[i].some(j => g[j] === v));
  const units = [[row, 'row'], [col, 'column'], [box, 'box']];
  const easy = i => {
    const f = free(i);
    if (f.length === 1) {
      for (const [of, name] of units) { const l = all.filter(j => of(j) === of(i) && j !== i); if (l.every(j => g[j])) return { say: `It is the last empty square of its ${name}. Only ${f[0]} is missing.`, look: l }; }
      return { say: `Only ${f[0]} fits here. Its row, column and box have all the others.`, look: peers[i].filter(j => g[j]) };
    }
    for (const [of, name] of units) { const l = all.filter(j => of(j) === of(i)); if (!l.some(j => j !== i && !g[j] && free(j).includes(sol[i]))) return { say: `In this ${name}, ${sol[i]} can only go here.`, look: l.filter(j => j !== i) }; }
    return null;
  };
  const empty = all.filter(i => !g[i]), order = sel >= 0 && !g[sel] && !given[sel] ? [sel, ...empty] : empty;
  for (const i of order) { const e = easy(i); if (e) return { i, v: sol[i], ...e }; }
  return order.length ? { i: order[0], v: sol[order[0]], say: `${LONG_LOOK} It is ${sol[order[0]]}.`, look: [] } : null;
}

/* ---------- Cages ---------- */
function cagesWhy(g, P, n, sel) {
  const sol = P.solution, all = seqTo(n * n), wrong = i => g[i] && g[i] !== sol[i], bad = sel >= 0 && wrong(sel) ? sel : all.find(wrong);
  if (bad !== undefined) return { i: bad, v: sol[bad], say: `The ${g[bad]} here was wrong. It is ${sol[bad]}.`, look: [] };
  const line = i => all.filter(j => j !== i && (j % n === i % n || Math.floor(j / n) === Math.floor(i / n))), cage = i => P.cages.find(c => c.cells.includes(i));
  const easy = i => {
    const c = cage(i), others = c.cells.filter(j => j !== i), used = new Set(line(i).map(j => g[j]).filter(Boolean));
    if (!others.length) return { say: `A cage with one square is just its number: ${sol[i]}.`, look: [] };
    if (used.size === n - 1) return { say: `Only ${sol[i]} fits here. Its row and column have all the others.`, look: line(i).filter(j => g[j]) };
    if (others.every(j => g[j]) && seqTo(n).filter(v => !used.has(v + 1) && cageHolds(c.op, c.target, c.cells.map(j => j === i ? v + 1 : g[j]))).length === 1) {
      const fits = seqTo(n).map(v => v + 1).filter(v => cageHolds(c.op, c.target, c.cells.map(j => j === i ? v : g[j]))), out = fits.filter(v => v !== sol[i]);
      return { say: `This cage has ${listOf(others.map(j => g[j]))}. To make ${c.target}${c.op || ''} it needs ${fits.join(' or ')}${out.length ? `, but ${listOf(out)} ${out.length === 1 ? 'is' : 'are'} already in this row or column` : ''}.`, look: others };
    }
    return null;
  };
  const empty = all.filter(i => !g[i]), order = sel >= 0 && !g[sel] ? [sel, ...empty] : empty;
  for (const i of order) { const e = easy(i); if (e) return { i, v: sol[i], ...e }; }
  /* what every cage still lets into its squares */
  const can = seqTo(n * n).map(() => new Set());
  for (const c of P.cages) {
    const t = c.cells.map(i => g[i]), rec = k => {
      if (k === t.length) { if (cageHolds(c.op, c.target, t)) c.cells.forEach((i, q) => can[i].add(t[q])); return; }
      const i = c.cells[k]; if (g[i]) { rec(k + 1); return; }
      const near = line(i);
      for (let v = 1; v <= n; v++) if (!near.some(j => g[j] === v || (c.cells.indexOf(j) >= 0 && c.cells.indexOf(j) < k && t[c.cells.indexOf(j)] === v))) { t[k] = v; rec(k + 1); }
      t[k] = 0;
    };
    rec(0);
  }
  for (const i of order) if (can[i].size === 1) { const c = cage(i); return { i, v: sol[i], say: `Try all the ways to make ${c.target}${c.op || ''} in this cage. This square is always ${sol[i]}.`, look: c.cells.filter(j => j !== i) }; }
  for (const i of order) for (const [of, name] of [[j => Math.floor(j / n), 'row'], [j => j % n, 'column']]) { const l = all.filter(j => of(j) === of(i) && j !== i); if (!l.some(j => !g[j] && can[j].has(sol[i]))) return { i, v: sol[i], say: `In this ${name}, ${sol[i]} can only go here. It does not fit into the other cages.`, look: l }; }
  return order.length ? { i: order[0], v: sol[order[0]], say: `${LONG_LOOK} It is ${sol[order[0]]}.`, look: [] } : null;
}

/* ---------- Sun and Moon ---------- */
function sunWhy(g, P) {
  const { n, sol, signs } = P, name = v => v === 1 ? 'sun' : 'moon', lines = sunLines(n), isRow = l => l[1] === l[0] + 1, all = seqTo(n * n);
  const bad = all.find(i => g[i] && g[i] !== sol[i]);
  if (bad !== undefined) return { i: bad, v: sol[bad], say: `The ${name(g[bad])} here was wrong.`, look: [] };
  for (const s of signs) for (const [a, b] of [[s.a, s.b], [s.b, s.a]]) if (g[a] && !g[b]) return { i: b, v: sol[b], say: s.same ? `“=” means the same as its neighbor, so this is a ${name(sol[b])}.` : `“×” means the opposite of its neighbor, so this is a ${name(sol[b])}.`, look: [a] };
  for (const l of lines) for (let k = 0; k + 2 < n; k++) {
    const [a, b, c] = l.slice(k, k + 3);
    for (const [x, y, z, mid] of [[a, b, c, 0], [b, c, a, 0], [a, c, b, 1]]) if (g[x] && g[x] === g[y] && !g[z]) return { i: z, v: sol[z], say: mid ? `There is a ${name(g[x])} on both sides, so between them goes a ${name(sol[z])}.` : `Two ${name(g[x])}s side by side. Next to them goes a ${name(sol[z])}.`, look: [x, y] };
  }
  for (const l of lines) for (const v of [1, 2]) if (l.filter(i => g[i] === v).length === n / 2) { const i = l.find(k => !g[k]); if (i !== undefined) return { i, v: sol[i], say: `This ${isRow(l) ? 'row' : 'column'} already has its ${n / 2} ${name(v)}s. The rest are ${name(3 - v)}s.`, look: l.filter(k => g[k] === v) }; }
  /* one line at a time: every way to finish it says the same about one square */
  for (const l of lines) {
    const ways = [], t = l.map(i => g[i]), at = i => l.indexOf(i), in_ = signs.filter(s => l.includes(s.a) && l.includes(s.b));
    const rec = k => {
      if (k === n) { if (t.filter(v => v === 1).length === n / 2 && in_.every(s => (t[at(s.a)] === t[at(s.b)]) === s.same)) ways.push(t.slice()); return; }
      const set = g[l[k]] ? [g[l[k]]] : [1, 2];
      for (const v of set) { t[k] = v; if (!(k > 1 && t[k - 1] === v && t[k - 2] === v)) rec(k + 1); }
      t[k] = g[l[k]];
    };
    rec(0);
    const k = l.findIndex((i, q) => !g[i] && ways.length && ways.every(w => w[q] === ways[0][q]));
    if (k >= 0) return { i: l[k], v: sol[l[k]], say: `Try to finish this ${isRow(l) ? 'row' : 'column'}. Every way that works has a ${name(sol[l[k]])} here.`, look: l.filter(i => g[i]) };
  }
  const i = all.find(k => !g[k]);
  return i === undefined ? null : { i, v: sol[i], say: `${LONG_LOOK} It is a ${name(sol[i])}.`, look: [] };
}

/* ---------- Crowns ---------- */
function crownWhy(on, P) {
  const { n, reg, sol } = P, good = i => sol[Math.floor(i / n)] === i % n, all = seqTo(n * n), bad = on.find(i => !good(i));
  if (bad !== undefined) return { i: bad, cross: true, say: 'This crown was in the wrong place.', look: [] };
  const row = i => Math.floor(i / n), col = i => i % n;
  const gone = new Set();                                                                // squares that were ruled out on the way
  const left = l => all.filter(i => !gone.has(i) && !l.some(k => row(k) === row(i) || col(k) === col(i) || reg[k] === reg[i] || (Math.abs(row(k) - row(i)) < 2 && Math.abs(col(k) - col(i)) < 2)));
  const units = l => { const f = left(l), out = []; for (const [of, name] of [[i => reg[i], 'color'], [row, 'row'], [col, 'column']]) for (let u = 0; u < n; u++) if (!l.some(k => of(k) === u)) out.push({ name, all: all.filter(i => of(i) === u), free: f.filter(i => of(i) === u) }); return out; };
  const U = units(on).sort((a, b) => a.free.length - b.free.length);
  if (!U.length) return null;
  if (U[0].free.length === 1) return { i: U[0].free[0], say: `This ${U[0].name} has only one square left for its crown.`, look: U[0].all };
  for (const u of U) { const ok = u.free.filter(i => units([...on, i]).every(x => x.free.length)); if (ok.length === 1) return { i: ok[0], say: `Any other square of this ${u.name} would leave a row, a column or a color without room.`, look: u.all }; }
  /* look further: cross out what fails, first at once, then after the crowns that must follow */
  const dies = (l, far) => { for (;;) { const X = units(l); if (X.some(x => !x.free.length)) return true; const one = far && X.find(x => x.free.length === 1); if (!one) return false; l = [...l, one.free[0]]; } };
  for (const far of [false, true]) for (;;) {
    const out = left(on).filter(i => dies([...on, i], far)); if (!out.length) break;
    out.forEach(i => gone.add(i));
    const one = units(on).sort((a, b) => a.free.length - b.free.length)[0];
    if (one.free.length === 1) return { i: one.free[0], say: `Try the other squares of this ${one.name}. A few crowns later, a row, a column or a color has no room left.`, look: one.all };
  }
  const u = U.find(x => x.free.some(good));
  return { i: u.free.find(good), say: LONG_LOOK, look: u.all };
}

/* ---------- Mines ---------- */
function mineWhy(B, open, flag, hit) {
  const off = [...flag].find(i => !B.mines.has(i));
  if (off !== undefined) return { unflag: off, say: 'There is no mine here.', look: [] };
  const known = i => flag.has(i) || hit.has(i), info = [...open].filter(i => B.num[i]).map(i => ({ i, u: B.near[i].filter(k => !open.has(k) && !known(k)), need: B.num[i] - B.near[i].filter(known).length })).filter(x => x.u.length);
  for (const x of info) if (!x.need) return { open: x.u, say: `This ${B.num[x.i]} already touches ${B.num[x.i] === 1 ? 'its mine' : `all its ${B.num[x.i]} mines`}. The other squares around it are safe.`, look: [x.i] };
  for (const x of info) if (x.need === x.u.length) return { flag: x.u, say: `This ${B.num[x.i]} needs every closed square around it. ${x.u.length === 1 ? 'It is a mine.' : 'They are all mines.'}`, look: [x.i] };
  for (const a of info) for (const b of info) {
    if (a === b || !a.u.every(k => b.u.includes(k)) || a.u.length === b.u.length) continue;
    const rest = b.u.filter(k => !a.u.includes(k)), need = b.need - a.need;
    if (!need) return { open: rest, say: `Look at both numbers. Each still needs ${a.need} ${a.need === 1 ? 'mine' : 'mines'}, and every closed square of one also touches the other. So the rest is safe.`, look: [a.i, b.i] };
    if (need === rest.length) return { flag: rest, say: `Look at both numbers. One still needs ${a.need} ${a.need === 1 ? 'mine' : 'mines'}, the other ${b.need}. Only ${need === 1 ? 'this square is' : 'these squares are'} left for the rest.`, look: [a.i, b.i] };
  }
  const safe = seqTo(B.n * B.n).filter(i => !open.has(i) && !B.mines.has(i));
  if (!safe.length) return null;
  const by = safe.filter(i => B.near[i].some(k => open.has(k)));
  return { open: [(by.length ? by : safe)[0]], say: `${LONG_LOOK} This square is safe.`, look: [] };
}

/* ---------- Pixels ---------- */
function pixWhy(g, P) {
  const n = P.n, bad = g.findIndex((v, i) => (v === 1 && !P.grid[i]) || (v === 2 && P.grid[i]));
  if (bad >= 0) return { set: [[bad, P.grid[bad] ? 1 : 2]], say: P.grid[bad] ? 'This square was crossed out, but it is filled.' : 'This square was filled, but it stays empty.', look: [] };
  const lines = [...P.rows.map((c, r) => ({ c, name: 'row', at: seqTo(n).map(i => r * n + i) })), ...P.cols.map((c, k) => ({ c, name: 'column', at: seqTo(n).map(i => i * n + k) }))];
  let best = null;
  for (const L of lines) {
    const ways = pixWays(L.c, n).filter(w => w.every((v, i) => !g[L.at[i]] || (g[L.at[i]] === 1) === !!v));
    const set = L.at.map((at, i) => !g[at] && ways.every(w => w[i] === ways[0][i]) ? [at, ways[0][i] ? 1 : 2] : null).filter(Boolean), fill = set.filter(x => x[1] === 1).length;
    if (!set.length) continue;
    const score = fill * 10 + set.length + (ways.length === 1 ? 5 : 0);
    if (!best || score > best.score) best = { score, set, look: L.at, say: ways.length === 1 ? `“${L.c.join(' ')}” fits into this ${L.name} in only one way.` : fill ? `However you put “${L.c.join(' ')}” into this ${L.name}, ${fill === 1 ? 'this square is' : 'these squares are'} always filled.` : `“${L.c.join(' ')}” can never reach ${set.length === 1 ? 'this square' : 'these squares'}.` };
  }
  return best;
}

/* ---------- Way Out: the first move of a shortest way ---------- */
function outWhy(cars) {
  /* a board is one number: the place of every block, written in base 6. Keeps the search fast. */
  const n = cars.length, pow = cars.map((_, i) => 6 ** i), at = l => l.reduce((s, k, i) => s + (k.h ? k.c : k.r) * pow[i], 0);
  const start = at(cars), seen = new Map([[start, null]]), pos = new Array(n), occ = new Uint8Array(36); let now = [start];
  for (let step = 0; now.length; step++) {
    const next = [];
    for (const s of now) {
      let x = s; for (let i = 0; i < n; i++) { pos[i] = x % 6; x = (x - pos[i]) / 6; }
      if (pos[0] === 4) return seen.get(s) && { ...seen.get(s), left: step };
      occ.fill(0);
      for (let i = 0; i < n; i++) { const k = cars[i]; for (let j = 0; j < k.len; j++) occ[k.h ? k.r * 6 + pos[i] + j : (pos[i] + j) * 6 + k.c] = 1; }
      for (let i = 0; i < n; i++) {
        const k = cars[i], cell = v => k.h ? k.r * 6 + v : v * 6 + k.c, add = v => { const t = s + (v - pos[i]) * pow[i]; if (!seen.has(t)) { seen.set(t, seen.get(s) || { i, v }); next.push(t); } };
        for (let v = pos[i] - 1; v >= 0 && !occ[cell(v)]; v--) add(v);
        for (let v = pos[i] + 1; v + k.len <= 6 && !occ[cell(v + k.len - 1)]; v++) add(v);
      }
    }
    now = next;
  }
  return null;
}

/* ---------- One Line: goes back to where the line was still right, then on to the next number ---------- */
function lineWhy(p, L) {
  const own = p.every((v, i) => L.path[i] === v) ? L.path : lineFinish(L, p); if (own) L.path = own;                                    // there are many right lines: the player's own one counts
  let k = 0; while (k < p.length && p[k] === L.path[k]) k++;
  let e = k; while (e < L.path.length && !L.nums[L.path[e]]) e++;
  const to = L.nums[L.path[Math.min(e, L.path.length - 1)]];
  return { p: L.path.slice(0, e + 1), add: L.path.slice(k, e + 1), say: k < p.length ? `${own === null ? 'Try it another way.' : 'The line took a wrong turn.'} This way leads to ${to}.` : `This way leads to ${to}.` };
}
function lineFinish(L, start, budget = 20000) {            // a full good line that begins with `start`; false = there is none, null = not sure
  const N = L.n * L.n, nb = seqTo(N).map(i => gridNext(i, L.n)), on = new Set(start), p = start.slice(); let next = p.filter(i => L.nums[i]).length + 1, nodes = 0;
  const alive = () => {
    const h = p[p.length - 1], free = seqTo(N).filter(i => !on.has(i)); if (!free.length) return true;
    const seen = new Set([free[0]]), todo = [free[0]]; while (todo.length) for (const x of nb[todo.pop()]) if (!on.has(x) && !seen.has(x)) { seen.add(x); todo.push(x); }
    return seen.size === free.length && free.every(i => { const w = nb[i].filter(x => !on.has(x) || x === h).length; return w > 1 || (w === 1 && L.nums[i] === L.k); });
  };
  const go1 = () => {
    if (p.length === N) return true; if (nodes++ > budget) return null;
    for (const x of nb[p[p.length - 1]]) {
      const v = L.nums[x]; if (on.has(x) || (v && (v !== next || (v === L.k && p.length !== N - 1)))) continue;
      on.add(x); p.push(x); if (v) next++; const r = alive() ? go1() : false; if (r !== false) return r; on.delete(x); p.pop(); if (v) next--;
    }
    return false;
  };
  const r = alive() ? go1() : false; return r ? p : r;
}

/* ---------- Pour: the next pour of a way to the end, or how far to go back ---------- */
function pourWhy(P, ts, past) {
  const key = t => t.map(x => x.join('')).join('|'), full = (t, a, b) => { const n = pourDo(t, a, b)[b]; return n.length === POUR_CAP && pourTop(n) === POUR_CAP; };
  let way = P.plan && P.planAt === key(ts) ? P.plan : pourSolve(ts, 20000);
  if (!way) { for (let k = 1; k <= past.length; k++) { way = pourSolve(past[past.length - k], 20000); if (way) return { back: k, say: `That was a dead end. ${k === 1 ? 'The last pour is' : `The last ${k} pours are`} undone.` }; } return null; }
  if (!way.length) return null;
  const [a, b] = way[0], after = pourDo(ts, a, b); P.plan = way.slice(1); P.planAt = key(after);
  const c = ts[a][ts[a].length - 1] + 1;
  return { a, b, say: full(ts, a, b) ? `Number ${c} goes here. That fills the tube with one color.` : !ts[b].length ? `Number ${c} goes into the empty tube, to free what is under it.` : after[a].length ? `Number ${c} goes onto number ${c}. That frees a ${after[a][after[a].length - 1] + 1}.` : `Number ${c} goes onto number ${c}. That makes an empty tube.` };
}

/* ---------- Pyramid ---------- */
function pyrWhy(P, vals) {
  const { n, given } = P, V = P.vals, all = seqTo(V.length), typed = c => !given.has(c) && vals[c], bad = all.find(c => typed(c) && +vals[c] !== V[c]);
  if (bad !== undefined) return { c: bad, say: `The ${vals[bad]} here was wrong. It is ${V[bad]}.`, look: [] };
  const know = c => given.has(c) || !!vals[c];
  for (let r = 0; r < n - 1; r++) for (let i = 0; i <= r; i++) {
    const t = pyrIdx(r, i), a = pyrIdx(r + 1, i), b = pyrIdx(r + 1, i + 1), un = [t, a, b].filter(c => !know(c));
    if (un.length !== 1) continue;
    if (un[0] === t) return { c: t, say: `The two bricks under it: ${V[a]} + ${V[b]} = ${V[t]}.`, look: [a, b] };
    const o = un[0] === a ? b : a; return { c: un[0], say: `The brick above minus the one next to it: ${V[t]} − ${V[o]} = ${V[un[0]]}.`, look: [t, o] };
  }
  for (let r = 0; r < n - 2; r++) for (let i = 0; i <= r; i++) {
    const t = pyrIdx(r, i), a = pyrIdx(r + 2, i), m = pyrIdx(r + 2, i + 1), b = pyrIdx(r + 2, i + 2);
    if (know(t) && know(a) && know(b) && !know(m)) return { c: m, say: `The ${V[t]} two rows up holds this brick twice, plus ${V[a]} and ${V[b]}: (${V[t]} − ${V[a]} − ${V[b]}) ÷ 2 = ${V[m]}.`, look: [t, a, b] };
  }
  const c = all.find(x => !know(x));
  return c === undefined ? null : { c, say: `${LONG_LOOK} It is ${V[c]}.`, look: [] };
}
