'use strict';
/* Four board games without numbers to add: Crowns, Sun and Moon, Mines, Way Out.
   Top part = pure logic (testable), bottom part = how each game plays. */

/* ---------- Crowns: one in every row, column and color, and they never touch ---------- */
const CROWN_CFG = [{ n: 5, secs: 150 }, { n: 6, secs: 210 }, { n: 7, secs: 300 }, { n: 8, secs: 420 }];
/* reg[i] = the color of square i. Gives up to `max` answers, each a list: the column of the crown in every row */
function crownSolve(reg, n, max = 2) {
  const out = [], row = Array(n);
  const go_ = (r, cols, regs) => {
    if (r === n) { out.push(row.slice()); return out.length >= max; }
    for (let c = 0; c < n; c++) {
      const g = 1 << reg[r * n + c];
      if ((cols >> c & 1) || (regs & g) || (r && Math.abs(row[r - 1] - c) < 2)) continue;
      row[r] = c;
      if (go_(r + 1, cols | 1 << c, regs | g)) return true;
    }
    return false;
  };
  go_(0, 0, 0);
  return out;
}
/* is every color one piece? */
function crownWhole(reg, n, g) {
  const cells = seqTo(n * n).filter(i => reg[i] === g), seen = new Set([cells[0]]), todo = [cells[0]];
  while (todo.length) for (const k of gridNext(todo.pop(), n)) if (reg[k] === g && !seen.has(k)) { seen.add(k); todo.push(k); }
  return seen.size === cells.length;
}
function makeCrowns(d) {
  const n = CROWN_CFG[d].n;
  for (;;) {
    let p = shuffle(seqTo(n)), guard = 0;
    while (p.some((c, r) => r && Math.abs(p[r - 1] - c) < 2) && guard++ < 500) p = shuffle(seqTo(n));
    if (guard >= 500) continue;
    const reg = Array(n * n).fill(-1), pull = seqTo(n).map(() => 0.25 + Math.random());      // some colors grow big, some stay small
    p.forEach((c, r) => { reg[r * n + c] = r; });
    let left = n * n - n;
    while (left) {
      const i = R(0, n * n - 1); if (reg[i] >= 0) continue;
      const near = gridNext(i, n).filter(k => reg[k] >= 0); if (!near.length) continue;
      const g = reg[pick(near)]; if (Math.random() > pull[g]) continue;
      reg[i] = g; left--;
    }
    const crown = new Set(p.map((c, r) => r * n + c));
    for (let t = 0; t < 120; t++) {
      const alt = crownSolve(reg, n).find(s => s.some((c, r) => c !== p[r]));
      if (!alt) {
        const size = seqTo(n).map(g => reg.filter(x => x === g).length);
        if (size.filter(x => x === 1).length > (d < 2 ? 2 : 1) || Math.max(...size) > n * n * 0.42) break;      // too many free gifts, or one color almost everywhere
        return { n, reg, sol: p };
      }
      /* there is a second answer: give one of its squares to a neighbor color, so it stops working */
      let done = false;
      for (const i of shuffle(alt.map((c, r) => r * n + c).filter(k => !crown.has(k)))) {
        const old = reg[i];
        for (const g of shuffle([...new Set(gridNext(i, n).map(k => reg[k]).filter(x => x !== old))])) {
          reg[i] = g;
          if (crownWhole(reg, n, old)) { done = true; break; }
          reg[i] = old;
        }
        if (done) break;
      }
      if (!done) break;
    }
  }
}
/* which crowns break a rule */
function crownClash(on, reg, n) {
  const l = [...on], bad = new Set();
  l.forEach((a, x) => l.slice(x + 1).forEach(b => {
    const ar = Math.floor(a / n), br = Math.floor(b / n), ac = a % n, bc = b % n;
    if (ar === br || ac === bc || reg[a] === reg[b] || (Math.abs(ar - br) < 2 && Math.abs(ac - bc) < 2)) { bad.add(a); bad.add(b); }
  }));
  return bad;
}

/* ---------- Sun and Moon: 0 = empty, 1 = sun, 2 = moon ---------- */
const SUN_CFG = [{ n: 4, signs: 2, extra: 1, deep: false, secs: 120 }, { n: 6, signs: 4, extra: 3, deep: false, secs: 180 }, { n: 6, signs: 7, extra: 0, deep: false, secs: 240 }, { n: 8, signs: 9, extra: 0, deep: true, secs: 420 }];
const sunLines = n => [...seqTo(n).map(r => seqTo(n).map(c => r * n + c)), ...seqTo(n).map(c => seqTo(n).map(r => r * n + c))];
/* squares and signs that break a rule. signs = [{ a, b, same }] */
function sunBad(g, n, signs) {
  const cells = new Set(), sg = new Set();
  for (const l of sunLines(n)) {
    for (let i = 0; i + 2 < n; i++) if (g[l[i]] && g[l[i]] === g[l[i + 1]] && g[l[i]] === g[l[i + 2]]) [0, 1, 2].forEach(k => cells.add(l[i + k]));
    for (const v of [1, 2]) { const w = l.filter(i => g[i] === v); if (w.length > n / 2) w.forEach(i => cells.add(i)); }
  }
  signs.forEach((s, k) => { if (g[s.a] && g[s.b] && (g[s.a] === g[s.b]) !== s.same) sg.add(k); });
  return { cells, signs: sg, ok: !cells.size && !sg.size };
}
/* fills in everything that is certain, without ever guessing. Gives false when it runs into a contradiction */
function sunThink(g, n, signs, lines) {
  let moved = true;
  const set = (i, v) => { if (g[i] === v) return true; if (g[i]) return false; g[i] = v; moved = true; return true; };
  while (moved) {
    moved = false;
    for (const l of lines) {
      for (let i = 0; i + 2 < n; i++) {
        const [a, b, c] = [l[i], l[i + 1], l[i + 2]];
        if (g[a] && g[a] === g[b] && !set(c, 3 - g[a])) return false;
        if (g[b] && g[b] === g[c] && !set(a, 3 - g[b])) return false;
        if (g[a] && g[a] === g[c] && !set(b, 3 - g[a])) return false;
      }
      for (const v of [1, 2]) {
        const have = l.filter(i => g[i] === v).length;
        if (have > n / 2) return false;
        if (have === n / 2) for (const i of l) if (!g[i] && !set(i, 3 - v)) return false;
      }
    }
    for (const s of signs) {
      if (g[s.a] && !set(s.b, s.same ? g[s.a] : 3 - g[s.a])) return false;
      if (g[s.b] && !set(s.a, s.same ? g[s.b] : 3 - g[s.b])) return false;
    }
  }
  return true;
}
/* can a person solve it? deep = also "if this were a sun, it would go wrong" */
function sunSolve(start, n, signs, deep) {
  const g = start.slice(), lines = sunLines(n);
  if (!sunThink(g, n, signs, lines)) return null;
  for (let again = true; again && deep && g.includes(0);) {
    again = false;
    for (let i = 0; i < g.length && !again; i++) if (!g[i]) for (const v of [1, 2]) {
      const t = g.slice(); t[i] = v;
      if (!sunThink(t, n, signs, lines)) { g[i] = 3 - v; if (!sunThink(g, n, signs, lines)) return null; again = true; break; }
    }
  }
  return g.includes(0) ? null : g;
}
function sunFull(n) {
  const g = Array(n * n).fill(0);
  const fits = i => {
    const r = Math.floor(i / n), c = i % n, v = g[i];
    if (c > 1 && g[i - 1] === v && g[i - 2] === v) return false;
    if (r > 1 && g[i - n] === v && g[i - 2 * n] === v) return false;
    let a = 0, b = 0;
    for (let k = 0; k <= c; k++) if (g[r * n + k] === v) a++;
    for (let k = 0; k <= r; k++) if (g[k * n + c] === v) b++;
    return a <= n / 2 && b <= n / 2;
  };
  const fill = i => { if (i === n * n) return true; for (const v of shuffle([1, 2])) { g[i] = v; if (fits(i) && fill(i + 1)) return true; } g[i] = 0; return false; };
  fill(0);
  return g;
}
function makeSuns(d) {
  const { n, signs: want, extra, deep } = SUN_CFG[d], sol = sunFull(n);
  const pairs = seqTo(n * n).flatMap(i => [i % n < n - 1 ? [i, i + 1] : null, i + n < n * n ? [i, i + n] : null].filter(Boolean)), used = new Set(), signs = [];
  for (const [a, b] of shuffle(pairs)) { if (signs.length >= want) break; if (used.has(a) || used.has(b)) continue; used.add(a); used.add(b); signs.push({ a, b, same: sol[a] === sol[b] }); }
  const g = sol.slice(), gone = [];
  for (const i of shuffle(seqTo(n * n))) { const v = g[i]; g[i] = 0; if (sunSolve(g, n, signs, deep)) gone.push(i); else g[i] = v; }
  for (const i of shuffle(gone).slice(0, extra)) g[i] = sol[i];
  return { n, sol, signs, given: g };
}

/* ---------- Mines: always solvable without a guess ---------- */
const MINE_CFG = [{ n: 6, mines: 6, secs: 120 }, { n: 8, mines: 11, secs: 180 }, { n: 9, mines: 16, secs: 270 }, { n: 10, mines: 22, secs: 390 }];
const MINE_COST = 15;
const mineNear = (i, n) => { const r = Math.floor(i / n), c = i % n, o = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && r + a >= 0 && r + a < n && c + b >= 0 && c + b < n) o.push((r + a) * n + c + b); return o; };
/* opens square i, and everything around it when no mine is near. Changes `open`, gives the new squares */
function mineOpen(B, open, i) {
  const todo = [i], fresh = [];
  while (todo.length) { const k = todo.pop(); if (open.has(k) || B.mines.has(k)) continue; open.add(k); fresh.push(k); if (!B.num[k]) todo.push(...B.near[k]); }
  return fresh;
}
/* plays the board with pure logic. easy = only "this number is full" and "these must all be mines" */
function mineSolve(B, easy) {
  const open = new Set(), flag = new Set(); mineOpen(B, open, B.first);
  const all = B.n * B.n;
  for (;;) {
    let moved = false; const rules = [];
    for (const i of open) {
      if (!B.num[i]) continue;
      const hid = B.near[i].filter(k => !open.has(k) && !flag.has(k)), need = B.num[i] - B.near[i].filter(k => flag.has(k)).length;
      if (!hid.length) continue;
      if (need === 0) { hid.forEach(k => mineOpen(B, open, k)); moved = true; } else if (need === hid.length) { hid.forEach(k => flag.add(k)); moved = true; } else rules.push({ i, hid, need });
    }
    if (open.size === all - B.mines.size) return true;
    if (moved) continue;
    if (easy) return false;
    /* two numbers together: when all squares of one also belong to the other, the rest is known */
    for (const a of rules) for (const b of rules) {
      if (a === b || a.hid.length >= b.hid.length || Math.abs(a.i % B.n - b.i % B.n) > 2 || Math.abs(Math.floor(a.i / B.n) - Math.floor(b.i / B.n)) > 2 || !a.hid.every(k => b.hid.includes(k))) continue;
      const rest = b.hid.filter(k => !a.hid.includes(k)), need = b.need - a.need;
      if (need === 0) { rest.forEach(k => mineOpen(B, open, k)); moved = true; } else if (need === rest.length) { rest.forEach(k => { if (!flag.has(k)) { flag.add(k); moved = true; } }); }
      if (moved) break;
    }
    if (!moved) return false;
  }
}
function makeMines(d) {
  const { n, mines } = MINE_CFG[d], near = seqTo(n * n).map(i => mineNear(i, n));
  for (let t = 0; ; t++) {
    const first = R(1, n - 2) * n + R(1, n - 2), safe = new Set([first, ...near[first]]);
    const m = new Set(shuffle(seqTo(n * n).filter(i => !safe.has(i))).slice(0, mines));
    const B = { n, first, mines: m, near, num: seqTo(n * n).map(i => near[i].filter(k => m.has(k)).length) };
    if (mineSolve(B, d === 0)) return B;
  }
}

/* ---------- Way Out: slide the blocks so the red one can leave ----------
   One board = the least number of moves, then three signs per block: a/b = lies, 2/3 long; c/d = stands, 2/3 long; its row; its column. The first is the red one. */
const OUT_CFG = [{ secs: 150 }, { secs: 240 }, { secs: 330 }, { secs: 480 }];
const OUT_BOARDS = [
  '3a20c23c30c00c12 3a21c00a04c23a02c14c01 3a21a10c24c15c31 3a20a01c00d22c25 3a21b12a04a34c15 3a20a33c22a14b53c25a12 3a22a43b00a14c24 3a21b13c01c25b52a31c23 3a22a04c41a44c15 3a21c41c13c14a34c10 3a20c02d23c01c22 3a21a34c13c14a54d31 3a20a34c23b42c00a03a54 3a21a13c10c25a50c23a00 3a21c15d23a10d30c31 3a21a10c40b03a43c23 3a21b13a04a01c25c24 3a20a43c24a53a13a50c30 3a20d25c30a10d31c12 3a20c40a02c01c22b12d05 3a20a00d24c30a54 3a20b30a02c23a42b11 3a20d23a13c31c40c25 3a20d03d30c01c12 3a20d35c23c15d31 4a22a01c32a34c14a04 4a20a01b53c13c12c25 4a20a40a53c22c23c25 4a20b53d31d15a11b43 4a21b13b42c24a31c25 4a21d10c25c41c24c13 4a20c23c00c30d15b11c14 4a20c15a10d30b41a02c22 4a20c12d03c14c42 4a22d00d15a12a54c31a44 4a21c34c23c14b02 4a21d30c24d23c10a53 5a21a44d05b01b33b52b41 5a20a12b42c25c22a54c14 5a21a03c33b53c30d15c13 5a21c31c15c13c00a34d04 5a21c40a32c02d14c31b43 5a21b52d14a00d23c15 5a21c44c33b03c01c35c24 5a20a54d15c13c12 5a20a54c43d25c23 5a20c41a34a52c14d05b31 5a20b02b11c14a43c23a34 5a20c01a12c23c15c22c14 5a20b52c41d24c22'.split(' '),
  '7a22c05c21a54c41c30c14c33c25a44 7a20a54b42c24c12c30c41a13a31 7a21b42d30c15a34d04b11c23c45 7a22c25c44b41c24c10a14c03a52a50 7a20c25a12c23c43a02c22c41d14 7a20c42b31c34a10a53c14c45d03c15 7a22b43c41c05c42c14c21c25c10a32 7a21c20a33b42c14c02d31c25a04 7a22b40c45c00a33c14c03a04c15 7a21a54c20c14d05a34a32b02b11 7a20a43d25d30a10b32c12b01c14 7a20a04c22c45d13a43c42a11 7a22c01c04c25c33a52c21a44c24a50 7a21a41c43b13c23a00c02a03 7a20a53a42d25d24d03b00b10a14b31 7a20a04c13a02d24c35c22c15 7a20b41a44c00b12c24a53a01a03 7a20a54c13b02c14d31c43c15c00 7a22b31b02d15b50a10a44c43 7a22c03a14c25c24a32b51c45 8a21a40c45b32a14d03a43a04 8a22c40d05b11a34d04b53c33c20 8a20a04a32d03c15d35d14c31c12a10 8a22a12c42c05d24c25d33a54 8a20c14a42d03a04c15c12d35b31 8a20c15c23c30c31b50b12b43a34c00 8a22c24c04d33a44c25d10a12a01c05 8a22d34c14c03a04c21a32d15 8a20c32a34c40b53b01c12d05a51 9a20d30d04c32a02c15c13b33c31c12 9a20c25a04d23a14c01c00a12d22c45 9a20c43d25b31a04c00b01a54c13 9a20d25a40a13a42c22c02c34 9a22a04c14b41c25d34c21c03c30a50 9a20c43c05c25c13a44c24b50b02b31 10a20b51b41a03a13c35c23c34c00d02 10a21d14b02c23a12c01d20a44c42 10a21c14c45c32c13c15a04a02c20a43 10a20a00c25b42a33c02c45c41c14c22 10a21c10a11c25b43a54a33d03c42 10a20a44d33a54d14c41c32a03 10a20c05c24b12c30c23c01c32a44c25 10a21c24c31c10a44a50d13c04c05c25 10a20d02a00a40b30c13c04b42d05 10a21c34b11a04b53d23c41a31c00 10a21c23b43c32d15a52a54a12c24 10a21b13c23c30a31c02c44c24a03c10 10a20c01c40a41c44c24d25c12a13 10a22c02c24a51b03a13c30c21a32c44 10a20b50b42d12a10c30c35c05b00c23'.split(' '),
  '13a20b30c05c00a02c24c42a44c12a54c25 13a20b41d13a14c45b01c25d30a04c24a53a51 13a20b52b42a12d31b33c01c22a04c45c00a02 13a20d22c05a44c25c14a12c43a33c01 13a20d12c01c24c44c23d30b51a13d35 13a20a41d33c05a02b12a54c01d30c00c35c22 13a22c11d14a44c43a51a54d30a03a12d05a01 13a22a43a54c11b30a50c15d14c35c42 13a22c42a54d33c20c35d14a04a11c03a31c15 13a22a30a42c24c15b51c11c03a54a04a32c35 13a21a53c30c10a34a00c03b43a51d04c23c15 13a21d14a52a54a11b30c40c35c41c15b42 13a20a32c31a51c05b10c14b02d30a34a00 13a22c33c11b40b53a00d05c02b30a51a44 13a22a34b43a03a10c20d05a32c14c31c02a50 13a21c43c23c01a51d25c04c24c00d20a12 13a20c35b53a14d30a41a43c23c24a04c03 13a21a31b11c43a02d15c23c04c42a44c24 13a21c02c44b41a04a14c23b51c03d25c24 13a22d05c40c33a51c21a44b11a53d14a00a03 13a21c31b51a01a11c05c32c14b43c23a03 13a21c03c02a04a42d31c35c10c23c44 13a20c33a31a03b51c45c44a34a41d02 13a22a13a44a54a32b03a30c40d15c00c24c43 13a20b40d12a33a51c43c45c15c01c00 13a22a32b03c10c11c15c44a13c24c31c02 14a20a32d14a03a30c40c15a44a42a54 14a20c41c03d35d22c02c14a33b52a30a04 14a20a53b11c45a01a34d23c00c31a03a50c22 14a22d00a03b51c45c44d01c02c24a30c15a40 14a21a50c43a00c15d04a34c10a32a44c30c31 14a20d04c25c40a11c05c22a41b00a54a51 14a20d25a14a04c12b42c41c00c40b31a54a02 14a20c41c02c23c15c22c45d34a42c30 14a22a11c40c15a52c21a44d14c33a54a41 14a20c42c05c23c41d25c22b01c40a54d14 14a20c40b30c12d04b52a00c23b42a02d25c05 14a20a42c22d24c02c23d25c05b52c41 14a21a42d20d14c25a54b31a10c41a44a52c05 14a22c41c34c14d33d32d25a11c40a54c21c20 14a20a04c44c01c22c00c15a02a42a50a34c31 14a21c02c05c25a54c13a44d14c31a03a42a52 14a20c03a53d14c15a43c32d35a04c23c12 14a22c42a50b31c10a43d01c03d14c30 15a22c32d04c41d05a11c40c21c20a44a00b53 15a20a42a12c44a03c31c22c30a01a33c00 15a22a11c42a44d04d30c05a54b01c10c21c41 15a22b02a44a53c21a00c25c05a11c24a50c32 15a20c42c00c14c23a31c01d30b43a12c15 15a22a30c11a32c41a54c42d24a03c43c10 15a20c15a03c41d02c00a13b31a54c43c30c34 16a21c23d04b43a12a00a02d05c42d20c31a50 16a21b43a11a54b31d15c42c24d03a04 16a21a10a12d23b53c42c14c05c20a44a31 16a20c25a14c23b52a04c03d22a43c45c24 16a20c04c24c12c01d05c32c33a30a02 16a22c43d15c14a33c40c02b03a44c11a31 16a22a44c14a33d15a54c40a04b41b30c03 16a20c42c05c43c22a11a00a54a44b02c25 16a21a14a43a50d32c03a11c10c30c45c24 16a20c00c14d31c22a11c45c13c34c42a01c25 16a21a13a32b02a50a44d10c24a00d05c42 16a20c33c01a03c00a31c34c12c30c13d25c05 16a20c32b33d04a54c41c43c12d30c15 16a20d15d22a33a30c00c43a04a54a12c14a02 16a20a43c23a54d04d05c22a12c42a34b01 16a21a01d34c23a42c41c10c03d25c40 17a20d12c31c30a33b51a14d25a04a42c44 17a20c42d23a30c25c04a53c00c45a02c24c12 17a20a13b01b43b33a30a53d05c12c40a41 17a20c00b53d03c40c12a42d25c41d24 17a21d20c04d13c42a00b53c02d05a34 17a22c03b51d01a43c45d14c15c10c32c40a30 17a22b51d15d01c40c33a31c20a44a04 17a20c00c31d04c25b42c22a02a12c23b51c45 17a20d03c40a42c24c05c12c35c44b00b51a30 17a21c25a51c10c01c02a04d03c44a42c31b32 17a20d13c02a42c22c45c44c30c31b03 17a21c13c32a30a34a53a44c33d04c41 17a21c13a44d05c42c43b32c31c40a02'.split(' '),
  '20a20c42a02c22b53c33d04c25c01c13c00c05 20a22a30d14d33a51c32c25d00a12c05a02a44 20a20a43c12c03d05c14c23a34a51c30a53c31c32 20a21c42d23c15a30c10c40d24c41c35a54 20a20c34c43c15a30a03a12c01c23c22c42c14 20a20b00a41c04a43c12c25c03c40c23b30 20a22a04c44a52c33c32d35c02c15d00d11c24a50 20a20d15b30c03a33c00c41a01b43c12c04 20a22b00c05c20c25a54c42c40a44d04b10c21 20a20d04c03c12a43a30c40c32c35c41a52c23 20a21a14c40c45d10a42c03c23d24c25b00a31b52 20a21b52c13c32a02c20c04a10a00b33c45a40a50 20a20b02c30d14d23c05c25c01c42c12a44a53 20a22a31a50a12c42c33d00d15c11b01c30a04a44 20a22d25c14c10c11a54c02b31c30a04c34c43 20a20a43b51d30c23a41d05c04a10a02a34a12a54 20a22a54a32c40c35d21c15c42a11d24d10b00c03 20a20c23c40a54c41c25a52c34c03c14d02a42 20a21c13a14c30a00c10a50a11c24d32a43c45a02 20a20c04c13d24a30a02c01a41d25c22a54a51c40 20a20a12a04c40b30a01d15b41c34c23a10c14 20a20c41a14c25a52a30c45b42a12c00c24a04c22 20a22c31c43c34a54c11c02a32a04d15d20c14 20a21c41c03d14a53d35a43a30c23c32d00 20a20c41c24a14a30c12c35c03c32c23a43a01c00 21a21c31a42c02a54b13c10d30d25a52c23 21a21c10c01a30c13c05d32c40a02c34c04c33c25 21a22c20c03c11c42a43a14c25c45b31c24 21a21d35c42a32a14a50c13c24a43d20c31c00 21a20c15c35c01c32c43a13c23c00a30c12a02 21a20c25b13d24d31a04c00c12a01a42a54a52 21a21c01b43a30b50c25c23d00d14c05c32a03 21a21b13a50b42c25c30c02c24c10a03c31c23c45 21a20a11b40c00c15b50c22a02a04c35c33c44 21a20c34c13b53c22b40d25c33a11a02a51c00 21a22c42b53d04a10c40b00c41c20c21a43d25c05 21a20c25b02a30c14b11a42c05a54a44c22c40 21a21d23c24b13c02a44c41c10a00b52a30a03c25 21a20c01a02c04c05c12d30a54c43d25a41d24 21a21a04a43c23d14b30c00a53c03c35c42 21a20c04a02c40a44b30c23c12c01c25c24b52c05 22a20a03d34b30a50a40c00c23a42b12a52 22a20c01c04c00c32c12c24c23a02c05d25c43a54 22a22a43b10a52a54d04c32c35c40a30c05 22a21c02c34b13a40c23a00c10a30b52a42c35 22a20c13c30c33a02c34c01b53c04c25a31c42 22a20a03c12a33a31b00c05c30a41a50c43c35 22a20c33c05c13c04a30c01d25a02c32c12c24c00 22a20d03c14a42c45d02c15c31c34a04c40 22a20c24b31a02c04c15a51c12c01a40a54c43 22a22a43d14d00a04d01c32a30b52c45a02 22a20c25d32c43c01a54c05c12d04c13c00a02 22a21a40a00a30c02b13c23c34c45c10b51a42 22a22c42c00c05c02b30c25a03c24a44c33c11b53 22a20c35b12a30c24a53a43c01c23c40c22a41a02 22a20a01b30d15b43c00c23c42a53a04a12d14 23a22c24c42b31c11a04c00a43c03a14c30c25c45 23a20c23c42b30d14c01a53c15a12a43c35 23a21a10d23a52a34c02b40c45b03c20c44c15a50 23a20a51b03a42c31d13d02c15c45c40a53c34 23a21a32c40c03d24c43d25a04c42c02a54a30c41 23a20c42a11a34b00c30c04c31c05a44c22 23a21c35d04a00c32c15a33c43a40c13c20b50a10 23a22c11c10c32c43c02c05c45c44c24b50a03a30 23a20c12a41b00d25b53c40c05a03c34c33 23a20d12b02a13c44a42a34a50c30c23a52 24a20d23a50a13d12c30c45c44a52a34a41 24a21b43c24a13c31c10c05b02a11a32a00c42a50 24a22c33a51c21b11d04a53a00c10c45a34c32 24a22c03a50b40c24c25d10c02a52c45a14a43 24a20c43c01c25d24c42c05a54c00c23a02c22c04 24a22d15c03b43c42a54c00d14a50c31d20a32a04 24a21a00c04c02c41a54d05a34c23a42a52c03 25a21a44a50b11a00a54c42d04c05c25d20a02c43 25a21a54d32c23c05c43a30c01c40c04a02c25c24 25a21a04a43b30c23a53d00d14a12c25c01c42 25a22a33b52d04c11c32d35c20b00c31c15 26a20d34c15b40a02c43a32c45a04c00a51c12 26a20d04a44c05a33c03c25b00c12a52c40c32a54 27a21a00b13a30a42d35c23c41a03c34c10c02'.split(' '),
];
function outRead(s) {
  const [, least, rest] = s.match(/^(\d+?)([a-d].*)$/);
  return { least: +least, cars: rest.match(/.../g).map(x => ({ h: x[0] < 'c', len: 'ac'.includes(x[0]) ? 2 : 3, r: +x[1], c: +x[2] })) };
}
/* the same board upside down is a new puzzle with the same least number of moves */
const outFlip = B => ({ least: B.least, cars: B.cars.map(k => ({ ...k, r: k.h ? 5 - k.r : 6 - k.len - k.r })) });
const makeOut = (d, i) => { const B = outRead(OUT_BOARDS[d][i]); return Math.random() < 0.5 ? outFlip(B) : B; };
/* how far block i can slide: [least place, biggest place] along its own line */
function outRange(cars, i) {
  const occ = new Set(cars.flatMap((k, x) => x === i ? [] : seqTo(k.len).map(j => k.h ? k.r * 6 + k.c + j : (k.r + j) * 6 + k.c)));
  const k = cars[i], at = v => k.h ? k.r * 6 + v : v * 6 + k.c; let lo = k.h ? k.c : k.r, hi = lo;
  while (lo > 0 && !occ.has(at(lo - 1))) lo--;
  while (hi + k.len < 6 && !occ.has(at(hi + k.len))) hi++;
  return [lo, hi];
}
/* the least number of moves from here (used by the tests) */
function outLeast(cars) {
  const key = l => l.map(k => k.h ? k.c : k.r).join(''), seen = new Set([key(cars)]); let now = [cars];
  for (let step = 0; now.length; step++) {
    const next = [];
    for (const l of now) {
      if (l[0].c === 4) return step;
      l.forEach((k, i) => { const [lo, hi] = outRange(l, i); for (let v = lo; v <= hi; v++) { if (v === (k.h ? k.c : k.r)) continue; const q = l.map((x, j) => j === i ? { ...x, [x.h ? 'c' : 'r']: v } : x), s = key(q); if (!seen.has(s)) { seen.add(s); next.push(q); } } });
    }
    now = next;
  }
  return -1;
}

/* ==================== how they play ==================== */
const CROWN_COLS = ['#ff5d8f', '#4da3ff', '#3ddc97', '#ffd166', '#b07cff', '#ff9340', '#35d7e6', '#aab3dd'];
const boardTools = (...names) => `<div class="t24-tools">${names.map(n => ({
  hint: hintBtn(),
  again: `<button class="btn ghost" data-act="again">${icon('undo', 17)} Clear</button>`,
  back: `<button class="btn ghost" data-act="again">${icon('undo', 17)} Start again</button>`,
  skip: `<button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button>`,
}[n])).join('')}</div>`;
/* what all "solve as many as you can" boards share: the clock, solved, skip and hint. b = { secs, fresh(), clear(), hint() } */
function boardGame(ctx, b) {
  const T = { solved: 0, skipped: 0, hints: 0, lock: false };
  T.cd = ctx.countdown(b.secs, () => ctx.end({ score: T.solved, answered: T.solved + T.skipped, correct: T.solved, stats: b.stats ? b.stats(T) : [['Solved', T.solved], ['Skipped', T.skipped], ['Hints', T.hints]] }));
  T.won = (ms = 1100) => { untell(ctx); T.lock = true; T.solved++; ctx.hud({ score: T.solved }); sfx('win'); ctx.later(() => { T.lock = false; b.fresh(); }, ms); };
  ctx.acts.skip = () => { if (T.lock) return; T.skipped++; sfx('pop'); b.fresh(); };
  ctx.acts.again = () => { if (T.lock) return; sfx('pop'); b.clear(); };
  if (b.hint) ctx.acts.hint = () => { if (T.lock) return; T.hints++; T.cd.add(-HINT_COST); sfx('pop'); b.hint(); };
  ctx.hud({ score: 0, label: 'solved' });
  return T;
}

GAMES.push(
  {
    id: 'crowns', name: 'Crowns', tag: 'Logic', cat: 'logic', color: '#ffd166', icon: 'crown', unit: 'solved',
    blurb: 'One crown in every row, every column and every color.',
    how: ['Crowns never touch, not even at a corner.', `${tx('Click', 'Tap')} for a cross (surely empty), ${tx('click', 'tap')} again for a crown.`, 'You never have to guess.'],
    modes: ['5 × 5 · 2½ minutes', '6 × 6 · 3½ minutes', '7 × 7 · 5 minutes', '8 × 8 · 7 minutes'],
    start(ctx) {
      const cfg = CROWN_CFG[ctx.d], N = cfg.n;
      let P = null, g = [], down = -1, moved = false;                       // 0 empty, 1 cross, 2 crown
      const on = () => seqTo(N * N).filter(i => g[i] === 2);
      const paint = () => {
        const bad = crownClash(on(), P.reg, N);
        $$('.wcell', ctx.stage).forEach((el, i) => { el.classList.toggle('x', g[i] === 1); el.classList.toggle('on', g[i] === 2); el.classList.toggle('bad', bad.has(i)); el.innerHTML = g[i] === 2 ? icon('crown', 24, true) : ''; });
        const n = on().length;
        $('#wcap').innerHTML = `<b>${n}</b> of ${N} crowns`;
        if (n === N && !bad.size) { $('.wboard', ctx.stage).classList.add('ok'); T.won(); }
        return bad;
      };
      const fresh = () => {
        untell(ctx);
        let col; P = ctx.make(() => { const p = makeCrowns(ctx.d); col = shuffle(CROWN_COLS); return p; }); g = Array(N * N).fill(0); down = -1;
        ctx.stage.innerHTML = `<div class="wboard" style="--n:${N}">${P.reg.map((r, i) => `<div class="wcell ${i % N && P.reg[i - 1] !== r ? 'el' : ''} ${i >= N && P.reg[i - N] !== r ? 'et' : ''}" style="--c:${col[r]}"></div>`).join('')}</div><div class="qcap" id="wcap"></div>${boardTools('hint', 'again', 'skip')}`;
        const b = $('.wboard', ctx.stage), at = e => { const r = b.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
        /* a tap changes one square; a drag puts crosses on all the empty ones it passes */
        b.onpointerdown = e => { if (T.lock) return; down = at(e); moved = false; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ } };
        b.onpointermove = e => {
          if (down < 0 || T.lock) return;
          const i = at(e); if (i < 0 || (i === down && !moved)) return;
          let ch = false;
          for (const k of moved ? [i] : [down, i]) if (!g[k]) { g[k] = 1; ch = true; }
          moved = true; if (ch) { sfx('key'); paint(); }
        };
        b.onpointerup = () => { if (down >= 0 && !moved && !T.lock) { g[down] = (g[down] + 1) % 3; const bad = paint(); if (!T.lock) sfx(g[down] === 2 && bad.has(down) ? 'bad' : 'key'); } down = -1; };
        b.onpointercancel = () => { down = -1; };
        paint();
      };
      const hint = () => {
        const w = crownWhy(on(), P); if (!w) return;
        g[w.i] = w.cross ? 1 : 2; paint();
        if (!T.lock) { const c = $$('.wcell', ctx.stage); tell(ctx, w.say, [c[w.i]], w.look.map(i => c[i])); }
      };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { g = Array(N * N).fill(0); paint(); } });
      ctx.keep = { get: () => g, set: x => { g = x; paint(); } };
      fresh();
    },
  },
  {
    id: 'suns', name: 'Sun and Moon', tag: 'Logic', cat: 'logic', color: '#ff9340', icon: 'sun', unit: 'solved',
    blurb: 'Fill the board with suns and moons.',
    how: ['Every row and column has as many suns as moons.', 'Never three of the same next to each other.', '“=” means the same on both sides, “×” means different.'],
    modes: ['4 × 4 · 2 minutes', '6 × 6 · 3 minutes', '6 × 6, fewer hints on the board · 4 minutes', '8 × 8 · 7 minutes'],
    start(ctx) {
      const cfg = SUN_CFG[ctx.d], N = cfg.n;
      let P = null, g = [];
      const paint = () => {
        const bad = sunBad(g, N, P.signs);
        $$('.ucell', ctx.stage).forEach((el, i) => { el.innerHTML = g[i] ? icon(g[i] === 1 ? 'sun' : 'moon', 26, true) : ''; el.className = `ucell ${g[i] === 1 ? 'sun' : g[i] ? 'moon' : ''} ${P.given[i] ? 'fix' : ''} ${bad.cells.has(i) ? 'bad' : ''}`; });
        $$('.usign', ctx.stage).forEach((el, k) => el.classList.toggle('bad', bad.signs.has(k)));
        if (!g.includes(0) && bad.ok) { $('.uboard', ctx.stage).classList.add('ok'); T.won(); }
        return bad;
      };
      const fresh = () => {
        untell(ctx);
        P = ctx.make(() => makeSuns(ctx.d)); g = P.given.slice();
        ctx.stage.innerHTML = `<div class="uboard" style="--n:${N}">${g.map((_, i) => `<button class="ucell" data-act="cell" data-i="${i}" tabindex="-1"></button>`).join('')}${P.signs.map(s => { const r = Math.floor(s.a / N), c = s.a % N, side = s.b === s.a + 1; return `<i class="usign" style="left:${(c + (side ? 1 : 0.5)) / N * 100}%;top:${(r + (side ? 0.5 : 1)) / N * 100}%">${s.same ? '=' : '×'}</i>`; }).join('')}</div>${boardTools('hint', 'again', 'skip')}`;
        paint();
      };
      ctx.acts.cell = el => {
        const i = +el.dataset.i; if (T.lock) return;
        if (P.given[i]) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
        g[i] = (g[i] + 1) % 3; const bad = paint(); if (!T.lock) sfx(bad.cells.has(i) ? 'bad' : 'key');
      };
      const hint = () => {
        const w = sunWhy(g, P); if (!w) return;
        g[w.i] = w.v; paint();
        if (!T.lock) { const c = $$('.ucell', ctx.stage); tell(ctx, w.say, [c[w.i]], w.look.map(i => c[i])); }
      };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { g = P.given.slice(); paint(); } });
      ctx.keep = { get: () => g, set: x => { g = x; paint(); } };
      fresh();
    },
  },
  {
    id: 'mines', name: 'Mines', tag: 'Logic', cat: 'logic', color: '#35d7e6', icon: 'mine', unit: 'cleared',
    blurb: 'Open every safe square. The numbers tell where the mines are.',
    how: ['A “2” touches exactly 2 mines, corners count too.', `${tx('Right-click', 'Hold')} a square to put a flag on it, or switch to flags.`, `You never have to guess. A mine costs ${MINE_COST} seconds.`],
    modes: ['6 × 6, 6 mines · 2 minutes', '8 × 8, 11 mines · 3 minutes', '9 × 9, 16 mines · 4½ minutes', '10 × 10, 22 mines · 6½ minutes'],
    start(ctx) {
      const cfg = MINE_CFG[ctx.d], N = cfg.n;
      let B = null, open = new Set(), flag = new Set(), hit = new Set(), hits = 0, flagging = false, down = -1, held = false, press = 0;
      const paint = () => {
        $$('.ncell', ctx.stage).forEach((el, i) => {
          const o = open.has(i);
          el.className = `ncell ${o ? 'open n' + B.num[i] : hit.has(i) ? 'boom' : flag.has(i) ? 'flag' : ''}`;
          el.innerHTML = o ? B.num[i] || '' : hit.has(i) ? icon('mine', 18) : flag.has(i) ? icon('flag', 16, true) : '';
        });
        $('#ncap').innerHTML = `<b>${Math.max(0, cfg.mines - flag.size - hit.size)}</b> mines left`;
        $$('.nmode button', ctx.stage).forEach((el, k) => el.classList.toggle('on', !!k === flagging));
        if (open.size === N * N - cfg.mines) { $('.nboard', ctx.stage).classList.add('ok'); T.won(); }
      };
      const dig = i => {
        if (flag.has(i) || hit.has(i)) return;
        let list = [i];
        if (open.has(i)) {                                                  // a number whose mines are all marked opens the rest around it
          if (!B.num[i] || B.near[i].filter(k => flag.has(k) || hit.has(k)).length !== B.num[i]) return;
          list = B.near[i].filter(k => !open.has(k) && !flag.has(k) && !hit.has(k)); if (!list.length) return;
        }
        let boom = false;
        for (const k of list) if (B.mines.has(k)) { hit.add(k); hits++; boom = true; T.cd.add(-MINE_COST); } else mineOpen(B, open, k);
        flag.forEach(k => { if (open.has(k)) flag.delete(k); });
        paint();
        if (!T.lock) sfx(boom ? 'bad' : 'key');
        if (boom) { const b = $('.nboard', ctx.stage); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      };
      const mark = i => { if (open.has(i) || hit.has(i)) return; if (!flag.delete(i)) flag.add(i); sfx('pop'); paint(); };
      const reset = () => { open = new Set(); flag = new Set(); hit = new Set(); mineOpen(B, open, B.first); paint(); };
      const fresh = () => {
        untell(ctx);
        B = ctx.make(() => makeMines(ctx.d)); down = -1;
        ctx.stage.innerHTML = `<div class="nboard" style="--n:${N}">${seqTo(N * N).map(() => '<div class="ncell"></div>').join('')}</div><div class="qcap" id="ncap"></div>
          <div class="nmode seg"><button data-act="dig" style="--acc:#35d7e6">Open</button><button data-act="flags" style="--acc:#ffb84d">${icon('flag', 15, true)} Flags</button></div>${boardTools('hint', 'skip')}`;
        const b = $('.nboard', ctx.stage), at = e => { const r = b.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
        b.onpointerdown = e => {
          if (T.lock) return;
          const i = at(e); if (i < 0) return;
          if (e.button === 2) { mark(i); return; }
          down = i; held = false; const me = ++press;
          ctx.later(() => { if (down === i && press === me && !held && !T.lock) { held = true; mark(i); } }, 380);
        };
        b.onpointermove = e => { if (down >= 0 && at(e) !== down) { down = -1; press++; } };
        b.onpointerup = e => { const i = down; down = -1; if (i < 0 || held || T.lock || at(e) !== i) return; if (flagging && !open.has(i)) mark(i); else dig(i); };
        b.onpointercancel = () => { down = -1; };
        reset();
      };
      ctx.acts.dig = () => { flagging = false; sfx('key'); paint(); };
      ctx.acts.flags = () => { flagging = true; sfx('key'); paint(); };
      ctx.keys = e => { if (e.key === 'f' || e.key === 'F') { flagging = !flagging; sfx('key'); paint(); return true; } return false; };
      const hint = () => {
        const w = mineWhy(B, open, flag, hit); if (!w) return;
        const l = w.open || w.flag || [w.unflag];
        if (w.open) w.open.forEach(k => mineOpen(B, open, k)); else if (w.flag) w.flag.forEach(k => flag.add(k)); else flag.delete(w.unflag);
        flag.forEach(k => { if (open.has(k)) flag.delete(k); }); paint();
        if (!T.lock) { const c = $$('.ncell', ctx.stage); tell(ctx, w.say, l.map(i => c[i]), w.look.map(i => c[i])); }
      };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: reset, stats: t => [['Mines hit', hits], ['Skipped', t.skipped], ['Hints', t.hints]] });
      ctx.keep = { get: () => [[...open], [...flag], [...hit]], set: x => { open = new Set(x[0]); flag = new Set(x[1]); hit = new Set(x[2]); paint(); } };
      fresh();
    },
  },
  {
    id: 'out', name: 'Way Out', tag: 'Logic', cat: 'logic', color: '#ff5468', icon: 'exit', unit: 'solved',
    blurb: 'Slide the blocks away so the red one can leave.',
    how: ['Drag a block. It only slides along its own line.', 'The red block leaves on the right.', 'Every board shows the least number of moves.'],
    modes: ['Up to 5 moves · 2½ minutes', 'Up to 10 moves · 4 minutes', '13 moves and more · 5½ minutes', '20 moves and more · 8 minutes'],
    start(ctx) {
      const cfg = OUT_CFG[ctx.d], order = shuffle(seqTo(OUT_BOARDS[ctx.d].length));
      let B = null, cars = [], past = [], turn = 0, perfect = 0, drag = null, helped = false;
      const put = (el, k) => { el.style.left = k.c / 6 * 100 + '%'; el.style.top = k.r / 6 * 100 + '%'; };
      const paint = () => {
        $$('.car', ctx.stage).forEach((el, i) => { el.style.transform = ''; put(el, cars[i]); });
        $('#ocap').innerHTML = `Moves: <b>${past.length}</b> · least: <b>${B.least}</b>`;
      };
      const move = (i, v) => {
        past.push(cars); cars = cars.map((x, j) => j === i ? { ...x, [x.h ? 'c' : 'r']: v } : x); paint();
        if (cars[0].c !== 4) return;
        const best = past.length <= B.least && !helped; if (best) perfect++;
        $('#ocap').innerHTML = best ? `<b>Perfect!</b> ${past.length} moves` : `Out in <b>${past.length}</b> moves. The least is ${B.least}.`;
        $('.oboard', ctx.stage).classList.add('ok'); $('.car.red', ctx.stage).style.left = '110%'; T.won(1500);
      };
      const fresh = () => {
        untell(ctx);
        helped = false;
        B = ctx.make(() => makeOut(ctx.d, ctx.free ? pick(order.slice().sort((a, b) => a - b)) : order[turn++ % order.length])); cars = B.cars; past = []; drag = null;
        ctx.stage.innerHTML = `<div class="oboard">${seqTo(36).map(() => '<i></i>').join('')}<span class="ogate" style="top:${cars[0].r / 6 * 100}%">${icon('right', 18)}</span>${cars.map((k, i) => `<div class="car ${i ? 'k' + i % 5 : 'red'}" data-i="${i}" style="width:${(k.h ? k.len : 1) / 6 * 100}%;height:${(k.h ? 1 : k.len) / 6 * 100}%"><b></b></div>`).join('')}</div><div class="qcap" id="ocap"></div>
          <div class="t24-tools">${hintBtn()}<button class="btn ghost" data-act="undo">${icon('undo', 17)} Undo</button><button class="btn ghost" data-act="again">Restart</button><button class="btn ghost" data-act="skip">${icon('skip', 17)} Skip</button></div>`;
        const b = $('.oboard', ctx.stage);
        b.onpointerdown = e => {
          const el = e.target.closest('.car'); if (!el || T.lock) return;
          const i = +el.dataset.i, [lo, hi] = outRange(cars, i), k = cars[i], s = b.clientWidth / 6, now = k.h ? k.c : k.r;
          drag = { el, i, k, s, x: e.clientX, y: e.clientY, a: (lo - now) * s, b: (hi - now) * s, v: 0 };
          el.classList.add('go'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ }
        };
        b.onpointermove = e => { if (!drag) return; const v = clamp(drag.k.h ? e.clientX - drag.x : e.clientY - drag.y, drag.a, drag.b); drag.v = v; drag.el.style.transform = drag.k.h ? `translateX(${v}px)` : `translateY(${v}px)`; };
        b.onpointerup = b.onpointercancel = () => {
          if (!drag) return;
          const { el, i, k, s, v } = drag, by = Math.round(v / s); drag = null; el.classList.remove('go');
          if (by && !T.lock) { sfx('key'); move(i, (k.h ? k.c : k.r) + by); } else paint();
        };
        paint();
      };
      const hint = () => {
        const w = outWhy(cars); if (!w) return;
        helped = true; drag = null; const k = cars[w.i], by = w.v - (k.h ? k.c : k.r); move(w.i, w.v);
        if (!T.lock) tell(ctx, `${w.i ? 'This block' : 'The red block'} goes ${k.h ? (by > 0 ? 'right' : 'left') : by > 0 ? 'down' : 'up'}. After that, ${w.left - 1} move${w.left === 2 ? '' : 's'} to go.`, [$$('.car', ctx.stage)[w.i]]);
      };
      const T = boardGame(ctx, { secs: cfg.secs, fresh, hint, clear: () => { cars = B.cars; past = []; paint(); }, stats: t => [['Least moves', perfect], ['Skipped', t.skipped], ['Hints', t.hints]] });
      ctx.keep = { get: () => [cars, past, helped], set: x => { cars = x[0]; past = x[1]; helped = x[2]; paint(); } };
      ctx.acts.undo = () => { if (T.lock || !past.length) return; cars = past.pop(); sfx('key'); paint(); };
      ctx.keys = e => { if (e.key === 'Backspace' || (e.key === 'z' && (e.metaKey || e.ctrlKey))) { ctx.acts.undo(); return true; } return false; };
      fresh();
    },
  },
);
