'use strict';
/* Thinking tricks for the 14 puzzle games. THINK[game] = [{ id, name, idea, make }].
   make(k) builds a new small board (k = 0, 1, 2: which try) and gives one page for the lesson player, written like a step in how.js:
   { t, p, pic(got), ask, ok | any, order, yes, no }. eg() and egSay: the picture and the words on the first page, when the solved board would not say enough. d = the board in numbers, so tests/think_test.js can check every answer with the rules of the game. */
const THINK = {};
const Think = {
  TRIES: 3,
  key: (g, id) => `pt:${g}:${id}`,
  of: (g, id) => THINK[g].find(t => t.id === id),
  got: (g, id) => Store.markOf(Think.key(g, id)) > 0,
  count: g => THINK[g].filter(t => Think.got(g, t.id)).length,
  next: g => THINK[g].find(t => !Think.got(g, t.id)),
  total: () => GAMES.reduce((n, G) => n + (THINK[G.id] ? THINK[G.id].length : 0), 0),
  learned: () => GAMES.reduce((n, G) => n + (THINK[G.id] ? Think.count(G.id) : 0), 0),
  /* the games in the order they matter to this player: the one played most comes first */
  order: () => GAMES.filter(G => THINK[G.id]).map((G, i) => ({ G, i, n: PL.solved(G.id) * 2 + Store.game(G.id).plays, out: isOut(G.id) })).sort((a, b) => a.out - b.out || b.n - a.n || (a.G.id === 'connect' ? -1 : b.G.id === 'connect' ? 1 : a.i - b.i)).map(x => x.G),
};

(() => {
  const { Tap, tap, C, b, board, row, col, to, pickOne } = HW;
  const has = (got, k) => got.includes(String(k)), keys = l => l.map(String), nums = got => got.map(Number);
  const find = f => { for (let i = 0; i < 20000; i++) { const x = f(i); if (x) return x; } throw new Error('no board found'); };
  const some = (l, n) => shuffle(l).slice(0, n), same = (a, c) => a.length === c.length && a.every(x => c.includes(x));
  const rc = (i, n) => [Math.floor(i / n), i % n], list = l => l.length < 2 ? String(l[0]) : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
  const HOT = (l, i) => l.includes(i) ? 'hot' : '';
  const Letters = 'ABC';

  /* ==================== Connect and One Line: lines on a board ==================== */
  /* ls = [{ p: squares, c: color }], dots = [[square, color, text]] */
  const net = (n, ls, dots, o = {}) => {
    const mid = i => `${(i % n) * 10 + 5},${Math.floor(i / n) * 10 + 5}`, z = o.size || 58, cell = (i, cls, st) => o.still ? `<i class="hc ${cls}" style="${st}"></i>` : b(i, (o.abc || []).includes(i) ? Letters[o.abc.indexOf(i)] : '', cls, st);
    return `<div class="hlin"><div class="hb frame" style="--n:${n};--m:${n};--z:${z}px">${seqTo(n * n).map(i => { const l = ls.find(x => x.p.includes(i)); return cell(i, `ln ${HOT(o.hot || [], i)}`, l ? `background:color-mix(in srgb, ${l.c} 20%, transparent)` : ''); }).join('')}</div><svg viewBox="0 0 ${n * 10} ${n * 10}">${ls.map(l => l.p.length > 1 ? `<polyline points="${l.p.map(mid).join(' ')}" stroke="${l.c}"/>` : '').join('')}${dots.map(([i, c, t]) => { const [x, y] = mid(i).split(','); return `<circle cx="${x}" cy="${y}" r="2.9" fill="${c}"/>${t ? `<text x="${x}" y="${+y + 1.15}">${t}</text>` : ''}`; }).join('')}</svg></div>`;
  };
  const cnDots = B => B.ends.flatMap((e, c) => e.map(i => [i, CONNECT_COLS[c], c + 1])), cnLines = L => L.map((p, c) => ({ p, c: CONNECT_COLS[c] })).filter(l => l.p.length);
  const corners = n => [0, n - 1, n * n - n, n * n - 1];
  /* where a line could still go through: free squares, and the ends of lines that are not finished */
  const cnState = (B, L) => {
    const full = new Set(L.flat()), end = {}; B.ends.forEach((e, c) => e.forEach(i => { end[i] = c; }));
    const done = c => L[c].length > 1 && B.ends[c].includes(L[c][L[c].length - 1]), free = i => !full.has(i) && end[i] === undefined;
    const tips = B.ends.map((e, c) => done(c) ? [] : L[c].length ? [L[c][L[c].length - 1], e.find(i => i !== L[c][0])] : e);
    const tip = i => tips.findIndex(t => t.includes(i)), ways = i => gridNext(i, B.n).filter(x => free(x) || tip(x) >= 0).length;
    return { free, tips, tip, ways, done };
  };
  const solved5 = () => makeConnect(0), none = B => B.paths.map(() => []);
  const wayFrom = (B, c, e) => B.paths[c][0] === e ? B.paths[c] : B.paths[c].slice().reverse();

  THINK.connect = [
    { id: 'corner', name: 'Free corners', idea: 'A corner has only two neighbors. If it is empty, a line comes in from one and goes out to the other.',
      make: () => find(() => {
        const B = solved5(), S = cnState(B, none(B)), l = [];
        for (const x of corners(5)) for (const u of gridNext(x, 5)) { const v = gridNext(x, 5).find(k => k !== u), c = S.tip(u); if (S.free(x) && c >= 0 && S.free(v)) l.push({ x, u, v, c }); }
        if (!l.length) return null;
        const { x, u, v, c } = pick(l), N = c + 1;
        return { t: `Dot ${N} stands next to an empty corner.`, p: 'Only its line can fill that corner. It goes in, and out on the other side.', ask: `${Tap} the next 2 squares of line ${N}.`, ok: keys([x, v]), order: true,
          pic: got => net(5, [{ p: [u, ...nums(got)], c: CONNECT_COLS[c] }], cnDots(B), { hot: got.length ? [] : [u] }), yes: 'The corner is filled, and the line knows its way.',
          no: (k, got) => got.length ? 'From the corner there is only one way on.' : 'Then the corner would stay empty.', d: { kind: 'connect', B, c, from: u, next: [x, v] } };
      }) },
    { id: 'oneway', name: 'Only one way out', idea: 'Look for a dot with only one open side. Its line has to go there, so you can draw it at once.',
      make: k => find(() => {
        const B = solved5(), L = none(B); some(seqTo(B.paths.length), k ? 2 : 1).forEach(c => { L[c] = B.paths[c]; });
        const S = cnState(B, L), l = [];
        S.tips.forEach((t, c) => t.forEach(e => { const o = gridNext(e, 5).filter(x => S.free(x) || (B.ends[c].includes(x) && x !== e)); if (o.length === 1) l.push({ c, e, x: o[0] }); }));
        if (!l.length || l.length > 2 || l.some(y => l.some(z => z !== y && z.x === y.x)) || S.tips.flat().length < 5) return null;
        return { t: 'One dot has only one open side.', p: 'Its line can go nowhere else.', ask: `${Tap} the square where that line must go.`, any: keys(l.map(y => y.x)),
          pic: got => { const M = L.slice(); nums(got).forEach(x => { const y = l.find(z => z.x === x); M[y.c] = [y.e, x]; }); return net(5, cnLines(M), cnDots(B)); }, yes: 'You can draw this part without thinking about the rest.',
          no: q => B.ends.flat().includes(+q) ? `${Tap} the empty square next to the dot, not the dot.` : !S.free(+q) ? 'A line is there already.' : gridNext(+q, 5).some(x => S.tips.flat().includes(x)) ? 'The dots next to it have other open sides too.' : 'No open dot stands next to this square.', d: { kind: 'forced', B, L, l } };
      }) },
    { id: 'alone', name: 'Leave no square alone', idea: 'Every empty square needs two open sides: one to come in, one to go out. Never take one of them away.',
      make: () => find(() => {
        const B = solved5(), order = shuffle(seqTo(B.paths.length)), c = order[0], P = wayFrom(B, c, pick(B.ends[c])); if (P.length < 4) return null;
        const L = none(B); order.slice(1, 1 + R(0, 2)).forEach(x => { L[x] = B.paths[x]; });
        const at = R(1, P.length - 3); L[c] = P.slice(0, at);
        const S = cnState(B, L), h = P[at - 1], opts = gridNext(h, 5).filter(S.free), s = P[at]; if (opts.length !== 2 || !S.free(s)) return null;
        const dead = o => { const M = L.slice(); M[c] = [...L[c], o]; const Q = cnState(B, M); return gridNext(h, 5).concat(gridNext(o, 5)).some(z => Q.free(z) && Q.ways(z) < 2); };
        const bad = opts.find(o => o !== s); if (!dead(bad) || dead(s)) return null;
        return { t: `Line ${c + 1} can go to one of two squares.`, p: 'One of them leaves an empty square with only one open side.', ask: `Which one is right? ${Tap} it.`, ok: keys([s]),
          pic: got => net(5, cnLines(L.map((x, y) => y === c ? [...x, ...nums(got)] : x)), cnDots(B), { hot: got.length ? [] : opts }), yes: 'Every empty square still has a way in and a way out.',
          no: q => +q === bad ? 'Then a square next to the line has only one open side left.' : `${Tap} one of the two marked squares.`, d: { kind: 'choice', B, L, c, h, good: s, bad } };
      }) },
    { id: 'cut', name: 'Never cut a pair apart', idea: 'A line is like a wall. Two dots with the same number must stay on the same side of it.',
      make: () => find(() => {
        const B = solved5(), c = R(0, B.paths.length - 1), [a, z] = B.ends[c], P = B.paths[c]; if (P.length < 4) return null;
        const S = cnState(B, none(B)), prev = { [a]: a }, todo = [a];
        while (todo.length) { const i = todo.shift(); if (i === z) break; for (const x of shuffle(gridNext(i, 5))) if (prev[x] === undefined && (S.free(x) || x === z)) { prev[x] = i; todo.push(x); } }
        if (prev[z] === undefined) return null;
        const alt = [z]; while (alt[0] !== a) alt.unshift(prev[alt[0]]);
        const apart = L => B.ends.findIndex((e, k) => { if (k === c) return false; const seen = new Set([e[0]]), go1 = [e[0]]; while (go1.length) for (const x of gridNext(go1.pop(), 5)) if (!seen.has(x) && !L.includes(x) && (S.free(x) || e.includes(x))) { seen.add(x); go1.push(x); } return !seen.has(e[1]); });
        const cut = apart(alt); if (cut < 0 || apart(P) >= 0) return null;
        const two = shuffle([['good', P], ['bad', alt]]), one = (k, p, cls = '') => b(k, net(5, [{ p, c: CONNECT_COLS[c] }], cnDots(B), { size: 29, still: 1 }), `bdc ${cls}`);
        return { t: `Which way is right for line ${c + 1}?`, p: 'One of them cuts another pair apart.', ask: `${Tap} the board that can still be solved.`, ok: ['good'],
          pic: got => `<div class="hr bds">${two.map(([k, p]) => one(k, p, got.length ? (k === 'good' ? 'good' : 'dim') : '')).join('')}</div>`, yes: 'All the other pairs can still find each other.', no: `Look at the two dots with ${cut + 1}. The line stands between them.`, d: { kind: 'cut', B, c, alt, cut } };
      }) },
  ];

  /* ---------- One Line ---------- */
  const PV = '#b07cff', plDots = L => Object.entries(L.nums).map(([i, v]) => [+i, '#f3f4fb', v]);
  const plLine = (L, p, o) => net(L.n, [{ p, c: PV }], plDots(L), { size: L.n > 4 ? 56 : 66, ...o });
  /* the squares the line may go to now, and what is still empty after going to o */
  const plNext = (L, p) => { const v = p.filter(i => L.nums[i]).length + 1; return gridNext(p[p.length - 1], L.n).filter(x => !p.includes(x) && (!L.nums[x] || (L.nums[x] === v && (v < L.k || p.length === L.n * L.n - 1)))); };
  const plDead = (L, p) => { const h = p[p.length - 1], open = x => !p.includes(x) || x === h; return seqTo(L.n * L.n).filter(i => !p.includes(i) && L.nums[i] !== L.k && gridNext(i, L.n).filter(open).length < 2); };
  const plSplit = (L, p) => { const left = seqTo(L.n * L.n).filter(i => !p.includes(i)), seen = new Set(left.slice(0, 1)), todo = [...seen]; while (todo.length) for (const x of gridNext(todo.pop(), L.n)) if (!seen.has(x) && !p.includes(x)) { seen.add(x); todo.push(x); } return left.filter(i => !seen.has(i)); };
  const plChoice = test => find(() => {
    const L = makeLine(pick([0, 1])), at = R(3, L.n * L.n - 5), p = L.path.slice(0, at), s = L.path[at], opts = plNext(L, p); if (opts.length !== 2) return null;
    const bad = opts.find(x => x !== s); return !plDead(L, [...p, s]).length && !plSplit(L, [...p, s]).length && test(L, [...p, bad]) ? { L, p, s, bad, opts } : null;
  });
  THINK.path = [
    { id: 'corner', name: 'Do not forget the corner', idea: 'The line reaches a corner from one side and leaves it on the other. Are you next to an empty corner? Go in now.',
      make: () => find(() => {
        const L = makeLine(pick([0, 1])), n = L.n, at = R(2, n * n - 4), h = L.path[at - 1], x = L.path[at], v = L.path[at + 1];
        if (!corners(n).includes(x) || L.nums[x] === L.k || plNext(L, L.path.slice(0, at)).length < 2) return null;
        const p = L.path.slice(0, at);
        return { t: 'The line stands next to an empty corner.', p: 'If it goes past, the corner has only one open side. Then you can never fill it.', ask: `${Tap} the next 2 squares.`, ok: keys([x, v]), order: true,
          pic: got => plLine(L, [...p, ...nums(got)], { hot: got.length ? [] : [h] }), yes: 'In and out again. The corner is done.', no: (k, got) => got.length ? 'From the corner there is only one way on.' : 'Then the corner would stay empty.', d: { kind: 'line', L, p, next: [x, v] } };
      }) },
    { id: 'dead', name: 'Two open sides', idea: 'Every empty square needs two open sides, one to come in and one to go out. Only the last number needs one.',
      make: () => { const { L, p, s, bad, opts } = plChoice((B, q) => plDead(B, q).length); return { t: 'The line can go to one of two squares.', p: 'One of them leaves an empty square with only one open side.', ask: `Which one is right? ${Tap} it.`, ok: keys([s]),
        pic: got => plLine(L, [...p, ...nums(got)], { hot: got.length ? [] : opts }), yes: 'Every empty square still has a way in and a way out.', no: k => +k === bad ? 'Then a square next to it can be entered, but never left.' : `${Tap} one of the two marked squares.`, d: { kind: 'line', L, p, next: [s], bad } }; } },
    { id: 'split', name: 'Do not cut the board', idea: 'The line is a wall. All empty squares must stay together in one piece, or you cannot reach them all.',
      make: () => { const { L, p, s, bad, opts } = plChoice((B, q) => !plDead(B, q).length && plSplit(B, q).length); return { t: 'One way cuts the empty squares into two parts.', p: 'Then the line can reach only one of the parts.', ask: `Which square is right? ${Tap} it.`, ok: keys([s]),
        pic: got => plLine(L, [...p, ...nums(got)], { hot: got.length ? [] : opts }), yes: 'All empty squares are still in one piece.', no: k => +k === bad ? 'Then a part of the board is locked away behind the line.' : `${Tap} one of the two marked squares.`, d: { kind: 'line', L, p, next: [s], bad } }; } },
  ];

  /* ==================== Crowns ==================== */
  const crPic = (P, col_, on, no, o = {}) => board(P.n, P.reg.map((r, i) => b(i, on.includes(i) ? icon('crown', 22, true) : (o.abc || []).includes(i) ? Letters[o.abc.indexOf(i)] : no.includes(i) ? '<em></em>' : '',
    `cr ${i % P.n && P.reg[i - 1] !== r ? 'el' : ''} ${i >= P.n && P.reg[i - P.n] !== r ? 'et' : ''} ${HOT(o.hot || [], i)} ${(o.good || []).includes(i) ? 'good' : ''} ${(o.abc || []).includes(i) ? 'abc' : ''}`, `--c:${col_[r]}`)), 'frame', o.size || 56);
  const crOut = (P, i) => seqTo(P.n * P.n).filter(k => k !== i && (Math.floor(k / P.n) === Math.floor(i / P.n) || k % P.n === i % P.n || P.reg[k] === P.reg[i] || mineNear(i, P.n).includes(k)));
  /* a board with some crowns on it already, and dots on everything they rule out */
  const crStart = m => {
    const P = makeCrowns(0), n = P.n, sol = P.sol.map((c, r) => r * n + c), on = some(sol, m), no = [...new Set(on.flatMap(i => crOut(P, i)))].filter(i => !on.includes(i)), free = seqTo(n * n).filter(i => !on.includes(i) && !no.includes(i));
    const left = seqTo(n).filter(g => !on.some(i => P.reg[i] === g)), cells = g => free.filter(i => P.reg[i] === g);
    return { P, n, sol, on, no, free, left, cells, col_: shuffle(CROWN_COLS) };
  };
  const crData = (S, x) => ({ kind: 'crowns', reg: S.P.reg, n: S.n, sol: S.sol, on: S.on, ...x });
  THINK.crowns = [
    { id: 'last', name: 'The last free square', idea: 'Every row, every column and every color needs a crown. Is only one square left in one of them? Then it goes there.',
      make: k => find(() => {
        const S = crStart(k ? 2 : 1), { P, n, on, no, free, left, cells, col_ } = S, units = [];
        for (let r = 0; r < n; r++) { units.push(free.filter(i => rc(i, n)[0] === r), free.filter(i => i % n === r)); } left.forEach(g => units.push(cells(g)));
        const any = [...new Set(units.filter(u => u.length === 1).map(u => u[0]))]; if (!any.length || free.length < any.length + 3) return null;
        return { t: 'One crown has only one free square left.', p: 'Check every row, every column and every color. The dots cannot be crowns.', ask: `${Tap} a square that must be a crown.`, any: keys(any),
          pic: got => crPic(P, col_, [...on, ...nums(got)], no, { good: nums(got) }), yes: 'There is no other place left for this crown.', no: q => on.includes(+q) ? 'This crown is there already.' : no.includes(+q) ? 'A dot means: no crown can be here.' : 'Its row, its column and its color still have other free squares.', d: crData(S, { crown: any }) };
      }) },
    { id: 'onerow', name: 'A color in one line', idea: 'Do all free squares of a color lie in one row? Then the crown of this row belongs to that color, and to no other.',
      make: k => find(() => {
        const S = crStart(k ? 1 : 0), { P, n, on, no, free, left, cells, col_ } = S, down = Math.random() < 0.5, line = i => rc(i, n)[down ? 1 : 0], l = [];
        for (const g of left) { const c = cells(g); if (c.length < 2 || c.some(i => line(i) !== line(c[0]))) continue; const o = free.filter(i => line(i) === line(c[0]) && P.reg[i] !== g); if (o.length && o.length < 4) l.push({ c, o }); }
        if (!l.length) return null;
        const { c, o } = pick(l), w = down ? 'column' : 'row';
        return { t: `The marked color fits only in one ${w}.`, p: `So the crown of this ${w} is one of the marked squares.`, ask: `Put a dot on ${o.length > 1 ? `the ${o.length} other free squares` : 'the other free square'} of that ${w}.`, ok: keys(o),
          pic: got => crPic(P, col_, on, [...no, ...nums(got)], { hot: c }), yes: `No other color can have its crown in this ${w}.`, no: q => c.includes(+q) ? 'This is the marked color. Its crown can be here.' : no.includes(+q) || on.includes(+q) ? 'This square is taken care of already.' : `This square is not in that ${w}.`, d: crData(S, { empty: o }) };
      }) },
    { id: 'touch', name: 'No room for a color', idea: 'Imagine a crown on a square. If it rules out every free square of another color, then no crown can be there.',
      make: k => find(() => {
        const S = crStart(k ? 1 : 0), { P, on, no, free, left, cells, col_ } = S, kills = (i, g) => { const o = crOut(P, i); return P.reg[i] !== g && cells(g).every(x => o.includes(x)); }, l = [];
        for (const g of left) if (cells(g).length > 1 && cells(g).length < 5) for (const i of free) if (kills(i, g)) l.push({ g, i });
        if (!l.length) return null;
        const { g, i } = pick(l), fine = free.filter(x => P.reg[x] !== g && !left.some(y => y !== P.reg[x] && kills(x, y))); if (fine.length < 2) return null;
        const abc = [i, ...some(fine, 2)].sort((x, y) => x - y);
        return { t: 'One letter would leave no room for the marked color.', p: 'A crown rules out its row, its column and the squares around it.', ask: `${Tap} the letter that cannot be a crown.`, ok: keys([i]),
          pic: got => crPic(P, col_, on, [...no, ...nums(got)], { hot: cells(g), abc: abc.filter(x => !has(got, x)) }), yes: 'A crown there would rule out every marked square. So it gets a dot.', no: q => abc.includes(+q) ? 'With a crown there, one of the marked squares stays free.' : `${Tap} one of the letters.`, d: crData(S, { empty: [i] }) };
      }) },
    { id: 'two', name: 'Two colors, two rows', idea: 'Do two colors fit only in the same two rows? Then these two rows are taken. All other colors stay out.',
      make: k => find(() => {
        const S = crStart(k > 1 ? 1 : 0), { P, n, on, no, free, left, cells, col_ } = S, down = Math.random() < 0.5, line = i => rc(i, n)[down ? 1 : 0], l = [];
        for (const g of left) for (const h of left) if (g < h) { const c = [...cells(g), ...cells(h)], rows = [...new Set(c.map(line))], lone = x => new Set(cells(x).map(line)).size < 2; if (rows.length !== 2 || lone(g) || lone(h) || c.length > 9) continue; const o = free.filter(i => rows.includes(line(i)) && !c.includes(i)), rest = free.filter(i => !rows.includes(line(i))); if (o.length && rest.length > 1) l.push({ c, o, rest }); }
        if (!l.length) return null;
        const { c, o, rest } = pick(l), x = pick(o), abc = [x, ...some(rest, 2)].sort((p, q) => p - q), w = down ? 'columns' : 'rows';
        return { t: `Two colors fit only in the same two ${w}.`, p: `They are marked. Each of these ${w} gets one of their crowns.`, ask: `Which letter is surely empty? ${Tap} it.`, ok: keys([x]),
          pic: got => crPic(P, col_, on, [...no, ...nums(got)], { hot: c, abc: abc.filter(y => !has(got, y)) }), yes: `Both ${w} are taken by the two marked colors.`, no: q => abc.includes(+q) ? `This letter is not in the two ${w} of the marked colors.` : `${Tap} one of the letters.`, d: crData(S, { empty: [x] }) };
      }) },
  ];

  /* ==================== Sun and Moon: one row of six ==================== */
  const SunI = icon('sun', 26, true), MoonI = icon('moon', 26, true), sName = v => v === 1 ? 'sun' : 'moon', sNames = v => sName(v) + 's';
  /* l = [0 empty, 1 sun, 2 moon], signs = { i: '=' or '×' } between i and i + 1 */
  const suPic = (l, signs, o = {}) => board(6, l.map((v, i) => { const cls = `su ${v ? sName(v) : ''} ${HOT(o.hot || [], i)} ${(o.good || []).includes(i) ? 'good' : ''}`, html = (v === 1 ? SunI : v === 2 ? MoonI : '') + (signs[i] ? `<u class="sgn">${signs[i]}</u>` : ''); return o.tap ? b(i, html, cls) : `<i class="hc ${cls}">${html}</i>`; }), 'surow', 48, 1);
  const suPick = pickOne([['sun', SunI], ['moon', MoonI]], 'sm');
  const suOK = (l, signs) => [1, 2].every(v => l.filter(x => x === v).length <= 3) && !l.some((v, i) => v && v === l[i + 1] && v === l[i + 2]) && Object.entries(signs).every(([i, s]) => !l[i] || !l[+i + 1] || (l[i] === l[+i + 1]) === (s === '='));
  const suAll = (l, signs) => { const i = l.indexOf(0); if (!suOK(l, signs)) return []; if (i < 0) return [l]; return [1, 2].flatMap(v => suAll(l.map((x, k) => k === i ? v : x), signs)); };
  const suSure = (l, signs) => { const all = suAll(l, signs); return all.length ? seqTo(6).filter(i => !l[i] && all.every(a => a[i] === all[0][i])) : []; };
  const suStep = (t, p, l, signs, hot, v, yes, no) => { const set = got => got.length ? l.map((x, i) => hot.includes(i) ? v : x) : l; return { t, p, ask: hot.length > 1 ? 'What goes into the marked squares?' : 'What goes into the marked square?', ok: [sName(v)], pic: got => suPic(set(got), signs, got.length ? { good: hot } : { hot }) + suPick, yes, no, d: { kind: 'suns', l, signs, hot, v } }; };
  THINK.suns = [
    { id: 'same', name: '= pairs next to something', idea: '= means two of the same. If the square next to the pair is a sun too, there would be three. So the pair is moons.',
      make: k => find(() => {
        const v = k ? R(1, 2) : 1, i = R(0, 3), left = Math.random() < 0.5, l = Array(6).fill(0); l[left ? i : i + 2] = v; const a = left ? i + 1 : i, signs = { [a]: '=' };
        if (k) { const f = pick(seqTo(6).filter(x => !l[x] && x !== a && x !== a + 1)); l[f] = R(1, 2); }
        const all = suAll(l, signs); if (!all.length || !all.every(x => x[a] === 3 - v)) return null;
        return suStep(`A = pair stands next to a ${sName(v)}.`, 'Both squares of the pair are the same. Which one works?', l, signs, [a, a + 1], 3 - v, `Two more ${sNames(v)} would make three side by side.`, `Then there would be three ${sNames(v)} side by side.`);
      }) },
    { id: 'cross', name: '× counts for one of each', idea: 'A × pair is always one sun and one moon. You do not know which is which, but you can count it.',
      make: k => find(() => {
        const v = k ? R(1, 2) : 1, a = R(0, 4), signs = { [a]: '×' }, l = Array(6).fill(0), rest = shuffle(seqTo(6).filter(i => i !== a && i !== a + 1)); l[rest[0]] = v; l[rest[1]] = v;
        const hot = rest.slice(2).sort((x, y) => x - y), all = suAll(l, signs); if (all.length < 2 || !all.every(x => hot.every(i => x[i] === 3 - v))) return null;
        return suStep(`Count: 2 ${sNames(v)}, and one more in the × pair.`, 'The row needs 3 suns and 3 moons.', l, signs, hot, 3 - v, `2 and 1 make 3. All ${sNames(v)} are used, so the rest are ${sNames(3 - v)}.`, `Count again: the × pair has a ${sName(v)} too. That makes 3 already.`);
      }) },
    { id: 'one', name: 'Only one left', idea: 'Is only one sun left for a row? Try it in every free square. Where it leaves three moons side by side, it cannot be.',
      make: k => find(() => {
        const v = k ? R(1, 2) : 1, l = shuffle([v, v, v, 3 - v, 3 - v, 3 - v]); if (!suOK(l, {})) return null;
        const at = l.map((x, i) => i), sv = some(at.filter(i => l[i] === v), 1), om = some(at.filter(i => l[i] !== v), R(1, 2)), g = l.map((x, i) => (x === v && !sv.includes(i)) || (x !== v && !om.includes(i)) ? x : 0), sure = suSure(g, {}).filter(i => suAll(g, {})[0][i] !== v);
        const free = at.filter(i => !g[i]); if (!sure.length || free.length < 3 || sure.length === free.length || !sure.every(i => g.map((x, k) => x || (k === i ? v : 3 - v)).join('').includes(String(3 - v).repeat(3)))) return null;
        return { t: `Only one ${sName(v)} is left for this row.`, p: `Try it in every free square. Somewhere it leaves three ${sNames(3 - v)} side by side.`, ask: `${Tap} a square that is surely a ${sName(3 - v)}.`, any: keys(sure), pic: got => suPic(g.map((x, i) => has(got, i) ? 3 - v : x), {}, { tap: 1, good: nums(got) }),
          yes: `With the ${sName(v)} there, three ${sNames(3 - v)} would stand side by side.`, no: q => g[+q] ? 'This square is filled already.' : `The ${sName(v)} could be here. Nothing goes wrong.`, d: { kind: 'sunsTap', l: g, v: 3 - v, sure, free } };
      }) },
    { id: 'ends', name: 'Look at both ends', idea: 'In a row of six, two suns at the right places are enough. The third sun must stop the moons from being three in a row.',
      make: k => {
        const v = R(1, 2), w = k % 3, l = Array(6).fill(0); let hot, t;
        if (w === 0) { l[0] = l[5] = v; hot = [1, 4]; t = `There is a ${sName(v)} at both ends.`; } else { const r = Math.random() < 0.5; (r ? [0, 1] : [4, 5]).forEach(i => { l[i] = v; }); hot = [r ? 5 : 0]; t = `Two ${sNames(v)} stand at one end.`; if (w === 2) { l[r ? 2 : 3] = 3 - v; t = `Two ${sNames(v)} and a ${sName(3 - v)} stand at one end.`; } }
        return suStep(t, `One ${sName(v)} is left. What if you put it into ${hot.length > 1 ? 'a' : 'the'} marked square?`, l, {}, hot, 3 - v, `With a ${sName(v)} there, the other squares would be three ${sNames(3 - v)} side by side.`, `Then all ${sNames(v)} are used, and three ${sNames(3 - v)} stand side by side.`);
      } },
  ];

  /* ==================== Mines: a strip of the board. The outer line is closed, the rest is open ==================== */
  /* the strip lies or stands, so every try looks different: at(r, c) = the square on the picture */
  const mnMake = o => {
    const w = 5, turn = R(0, 3), n = turn < 2 ? { cols: w, rows: 3 } : { cols: 3, rows: w }, at = (r, c) => turn === 0 ? r * w + c : turn === 1 ? (2 - r) * w + c : turn === 2 ? c * 3 + r : c * 3 + 2 - r;
    const mines = seqTo(w).filter(() => Math.random() < o.p), open0 = seqTo(w).filter(c => !mines.includes(c) && Math.random() < (o.open || 0)), flags = mines.filter(() => Math.random() < (o.flag || 0));
    const near = c => [c - 1, c, c + 1].filter(x => x >= 0 && x < w), num = c => near(c).filter(x => mines.includes(x)).length, hid = c => near(c).filter(x => !open0.includes(x) && !flags.includes(x)), need = c => num(c) - near(c).filter(x => flags.includes(x)).length;
    const pic = (got, sel, o2) => { const cells = Array(15); const flag = o2 === 'flag' ? [...flags, ...got] : flags, op = o2 === 'open' ? [...open0, ...got] : open0;
      seqTo(w).forEach(c => { const side = [c - 1, c + 1].filter(x => mines.includes(x)).length; cells[at(0, c)] = op.includes(c) ? b(at(0, c), side || '', `mn open n${side}`) : b(at(0, c), flag.includes(c) ? icon('flag', 18, true) : '', `mn ${got.includes(c) ? 'good' : ''}`); cells[at(1, c)] = b(at(1, c), num(c) || '', `mn open n${num(c)} ${HOT(sel, c)}`); cells[at(2, c)] = b(at(2, c), '', 'mn open'); });
      return board(n.cols, cells, 'thin', 56, n.rows); };
    const back = k => seqTo(w).find(c => at(0, c) === +k);
    return { w, mines, open0, flags, near, num, hid, need, pic, at, back };
  };
  const mnStep = (M, x) => { const sq = c => M.at(0, c); return { ...x, ok: keys(x.cells.map(sq)), pic: got => M.pic(got.map(M.back), x.sel, x.flag ? 'flag' : 'open'), no: k => { const c = M.back(k); return c === undefined || M.open0.includes(c) ? 'This square is open already.' : M.flags.includes(c) ? 'This flag stands on a mine.' : x.other(c); }, d: { kind: 'mines', w: M.w, mines: M.mines, open0: M.open0, flags: M.flags, sel: x.sel, cells: x.cells, flag: !!x.flag } }; };
  THINK.mines = [
    { id: 'full', name: 'As many squares as mines', idea: 'Count the closed squares around a number. Are they as many as the number says? Then all of them are mines.',
      make: k => find(() => { const M = mnMake({ p: 0.6, open: 0.5 }), c = R(0, 4), n = M.num(c); if (n < 2 || M.hid(c).length !== n || (k === 2 && n < 3) || !M.open0.length) return null;
        return mnStep(M, { t: `The marked ${n} touches exactly ${n} closed squares.`, p: 'It must touch that many mines. So there is no choice.', ask: `Put a flag on ${n === 2 ? 'both' : 'all three'}: ${tap} them.`, cells: M.hid(c), sel: [c], flag: 1, yes: `${n} closed squares and ${n} mines. All of them are mines.`, other: () => 'This one does not touch the marked number.' }); }) },
    { id: 'minus', name: 'Take the flags away', idea: 'A flag is a mine you know. Take it away from the number. What is left is much easier to read.',
      make: k => find(() => { const M = mnMake({ p: 0.55, open: 0.25, flag: 0.6 }), c = R(0, 4), n = M.num(c), f = n - M.need(c), h = M.hid(c), left = M.need(c); if (!f || !h.length || (k % 2 ? left !== h.length : left !== 0)) return null;
        const fl = f === 1 ? '1 flag' : `${f} flags`; return mnStep(M, { t: `The marked ${n} touches ${fl} already.`, p: `${n} − ${f} = ${left}. ${left ? `So ${left} ${left > 1 ? 'mines are' : 'mine is'} still missing.` : 'So no mine is missing.'}`, ask: left ? `Where ${left > 1 ? 'are they' : 'is it'}? ${Tap} ${left > 1 ? 'the squares' : 'the square'}.` : `${Tap} what is safe now.`, cells: h, sel: [c], flag: left, yes: left ? 'Only that many closed squares are left, so all of them are mines.' : 'All its mines are found. The rest around it is safe.', other: () => 'This one does not touch the marked number.' }); }) },
    ...[['oneone', 'Two numbers that share', 'Two numbers side by side say 1 and 1. If the first one sees only squares the second one sees too, the rest is safe.', 0], ['onetwo', 'One more than its neighbor', 'A 1 and a 2 side by side. The 2 sees one square more, and needs one mine more. So the mine is there.', 1]].map(([id, name, idea, more]) => ({ id, name, idea,
      make: k => find(() => { const M = mnMake({ p: more ? 0.5 : 0.32, open: k ? 0.35 : 0, flag: k > 1 ? 0.35 : 0 }), l = [];
        for (let a = 0; a < 5; a++) for (const z of [a - 1, a + 1]) { if (z < 0 || z > 4) continue; const A = M.hid(a), Z = M.hid(z), rest = Z.filter(x => !A.includes(x)); if (A.length > 1 && A.every(x => Z.includes(x)) && rest.length && M.need(a) === 1 && M.need(z) - M.need(a) === (more ? rest.length : 0) && A.length > M.need(a) && (more || Z.length > M.need(z))) l.push({ a, z, A, rest }); }
        if (!l.length) return null; const { a, z, A, rest } = pick(l), fl = M.num(a) !== M.need(a) || M.num(z) !== M.need(z);
        return mnStep(M, { t: more ? 'The second number needs one mine more.' : 'Both marked numbers still need one mine.', p: `${fl ? 'Take the flags away first. ' : ''}${more ? 'It touches one closed square that the other one does not.' : 'Every closed square around one of them also touches the other.'}`, ask: more ? `${Tap} the square that must be a mine.` : `${Tap} what is surely safe.`, cells: rest, sel: [a, z], flag: more,
          yes: more ? 'One mine lies in the squares they share. The other one must be here.' : 'Their mine lies in the squares they share. So the rest is safe.', other: c => A.includes(c) ? 'Both numbers touch this one. They do not tell us what it is.' : 'The marked numbers do not touch this one.' }); }) })),
  ];

  /* ==================== Mini Sudoku ==================== */
  const SD = { n: 6, bw: 3, bh: 2 }, sdBox = i => { const [r, c] = rc(i, 6); return Math.floor(r / 2) * 2 + Math.floor(c / 3); }, sdFull = () => { const o = []; sudokuSolve(SD, Array(36).fill(0), 1, o, true); return Array.isArray(o[0]) ? o[0] : o; };
  const sdPic = (g, o = {}) => board(6, g.map((v, i) => { const [r, c] = rc(i, 6); return b(i, v || '', `sd ${c === 2 ? 'br' : ''} ${r % 2 && r < 5 ? 'bb' : ''} ${HOT(o.hot || [], i)} ${(o.lit || []).includes(i) ? 'near' : ''} ${(o.good || []).includes(i) ? 'good' : ''}`); }), 'frame', 48);
  const sdSeen = (g, i) => new Set(sudokuPeers(SD)[i].map(k => g[k]).filter(Boolean)), sdCan = (g, i) => { const s = sdSeen(g, i); return seqTo(6).map(x => x + 1).filter(v => !s.has(v)); };
  const sdWhy = (g, i, v) => { const [r, c] = rc(i, 6); return seqTo(36).some(k => g[k] === v && rc(k, 6)[0] === r) ? `There is a ${v} in this row already.` : seqTo(36).some(k => g[k] === v && k % 6 === c) ? `There is a ${v} in this column already.` : ''; };
  THINK.sudoku = [
    { id: 'where', name: 'Where can it go?', idea: 'Take one number and one box. Every other square with that number blocks a row and a column. Often one square is left.',
      make: () => find(() => {
        const F = sdFull(), v = R(1, 6), B = R(0, 5), box = seqTo(36).filter(i => sdBox(i) === B), t = box.find(i => F[i] === v), g = Array(36).fill(0);
        seqTo(36).filter(i => F[i] === v && i !== t && Math.random() < 0.7).forEach(i => { g[i] = v; }); some(box.filter(i => i !== t), R(1, 2)).forEach(i => { g[i] = F[i]; }); some(seqTo(36).filter(i => !box.includes(i) && !g[i] && F[i] !== v), 5).forEach(i => { g[i] = F[i]; });
        const free = box.filter(i => !g[i]), can = free.filter(i => !sdSeen(g, i).has(v)); if (can.length !== 1 || free.length < 4 || sdCan(g, t).length < 2) return null;
        return { t: `Where can the ${v} go in the marked box?`, p: `Look along the rows and columns of every other ${v}.`, ask: `${Tap} the only square for the ${v}.`, ok: keys([t]), pic: got => sdPic(g.map((x, i) => has(got, i) ? v : x), { lit: box, good: nums(got) }), yes: `Another ${v} blocks every other free square of this box.`,
          no: k => !box.includes(+k) ? 'Look only at the marked box.' : g[+k] ? 'There is a number here already.' : sdWhy(g, +k, v), d: { kind: 'sudoku', g, box, v, t } };
      }) },
    { id: 'left', name: 'What is left?', idea: 'Take a square where a lot is known around it. Cross out what its row, column and box have. Is only one number left?',
      make: () => find(() => {
        const F = sdFull(), g = F.slice(); some(seqTo(36), 20).forEach(i => { g[i] = 0; }); const free = seqTo(36).filter(i => !g[i]), one = free.filter(i => sdCan(g, i).length === 1), more = free.filter(i => sdCan(g, i).length > 1); if (!one.length || more.length < 2) return null;
        const t = pick(one), abc = [t, ...some(more, 2)], s = [...sdSeen(g, t)].sort();
        return { t: 'One of the marked squares has only one number left.', p: 'Its row, its column and its box have all the others.', ask: `Which one is it? ${Tap} it.`, ok: keys([t]), pic: got => sdPic(g.map((x, i) => has(got, i) ? F[i] : x), got.length ? { good: [t] } : { hot: abc }), yes: `${list(s)} are there already, so it is ${F[t]}.`,
          no: k => abc.includes(+k) ? `Here ${list(sdCan(g, +k))} are all still possible.`.replace(/^(Here \d and \d are) all/, '$1 both') : `${Tap} one of the three marked squares.`, d: { kind: 'sudokuLeft', g, t, v: F[t], abc } };
      }) },
    { id: 'twins', name: 'Twins', idea: 'Two squares in a row can only be 2 or 5? Then the 2 and the 5 are used up there. Cross them out everywhere else in that row.',
      make: () => find(() => {
        const F = shuffle([1, 2, 3, 4, 5, 6]), at = shuffle(seqTo(6)), [a, z, m, o] = at, tw = [F[a], F[z]].sort(), notes = {}; notes[a] = notes[z] = tw; notes[m] = [F[m], ...(Math.random() < 0.5 ? tw : [pick(tw)])].sort(); notes[o] = [F[m], F[o], ...(Math.random() < 0.5 ? [pick(tw)] : [])].sort();
        const cells = got => F.map((v, i) => notes[i] ? got.length && i === m ? `<i class="hc sd ${i === 2 ? 'br' : ''} good">${v}</i>` : `<i class="hc sd nts ${i === 2 ? 'br' : ''} ${i === m && !got.length ? 'hot' : ''} ${i === a || i === z ? 'near' : ''}"><small>${notes[i].join(' ')}</small></i>` : `<i class="hc sd ${i === 2 ? 'br' : ''}">${v}</i>`), opts = [...new Set([...notes[m], ...notes[o]])].sort().slice(0, 4);
        if (!opts.includes(F[m])) return null;
        return { t: `Two squares can only be ${tw[0]} or ${tw[1]}.`, p: 'The small numbers are what is still possible. This is one row.', ask: 'Which number goes into the marked square?', ok: [String(F[m])], pic: got => board(6, cells(got), 'frame', 54, 1) + pickOne(opts.map(v => [v, v])), yes: `The ${tw[0]} and the ${tw[1]} belong to the twins. Only ${F[m]} is left.`,
          no: k => tw.includes(+k) ? `The twins need the ${k}. It is used up.` : 'This number is not among the small numbers of that square.', d: { kind: 'twins', F, notes, m, v: F[m] } };
      }) },
    { id: 'point', name: 'One box helps the next', idea: 'Is a number in one box only possible in its lower row? Then in the box next to it, it must be in the upper row.',
      make: () => find(() => {
        const F = sdFull(), v = R(1, 6), t = pick(seqTo(36).filter(i => F[i] === v)), [r, c] = rc(t, 6), r2 = r % 2 ? r - 1 : r + 1, left = c < 3, mine = seqTo(36).filter(i => sdBox(i) === sdBox(t)), other = seqTo(36).filter(i => { const [y, x] = rc(i, 6); return (y === r || y === r2) && (x < 3) !== left; }), g = Array(36).fill(0);
        const mates = shuffle(mine.filter(i => rc(i, 6)[0] === r && i !== t)), shut = seqTo(36).find(i => F[i] === v && i % 6 === mates[0] % 6);
        other.filter(i => rc(i, 6)[0] === r).forEach(i => { g[i] = F[i]; }); some(other.filter(i => rc(i, 6)[0] === r2 && F[i] !== v), R(0, 1)).forEach(i => { g[i] = F[i]; });
        g[shut] = v; if (Math.random() < 0.5) g[mates[1]] = F[mates[1]]; else { const q = seqTo(36).find(i => F[i] === v && i % 6 === mates[1] % 6); g[q] = v; }
        some(mine.filter(i => rc(i, 6)[0] === r2), R(0, 1)).forEach(i => { g[i] = F[i]; }); some(seqTo(36).filter(i => ![r, r2].includes(rc(i, 6)[0]) && F[i] !== v), 5).forEach(i => { g[i] = F[i]; });
        const free = mine.filter(i => !g[i]), could = free.filter(i => !sdSeen(g, i).has(v)); if (could.length < 2 || could.some(i => i !== t && rc(i, 6)[0] === r) || sdCan(g, t).length < 2 || other.some(i => g[i] === v)) return null;
        const up = r2 < r, L = left ? 'right' : 'left', M = left ? 'left' : 'right';
        return { t: `Where does the ${v} go in the marked box?`, p: `In the ${L} box, the ${v} can only be in the ${up ? 'upper' : 'lower'} row. So that row has its ${v}.`, ask: `${Tap} the square for the ${v} in the ${M} box.`, ok: keys([t]), pic: got => sdPic(g.map((x, i) => has(got, i) ? v : x), { lit: mine, good: nums(got) }), yes: `The ${up ? 'upper' : 'lower'} row gets its ${v} in the other box. So it is here.`,
          no: k => !mine.includes(+k) ? 'Look only at the marked box.' : g[+k] ? 'There is a number here already.' : sdWhy(g, +k, v) || `This row gets its ${v} in the other box.`, d: { kind: 'point', g, box: mine, v, t } };
      }) },
  ];

  /* ==================== Cages: numbers 1 to n ==================== */
  const pairsOf = (n, op, t) => { const o = []; for (let a = 1; a <= n; a++) for (let z = a + 1; z <= n; z++) if (cageHolds(op, t, [a, z])) o.push([a, z]); return o; };
  const cgCell = (v, lab, cls) => `<i class="hc cg ${cls}">${lab ? `<small>${lab}</small>` : ''}${v || ''}</i>`;
  const signText = { '+': (a, z) => `${a} + ${z} is ${a + z}`, '×': (a, z) => `${a} × ${z} is ${a * z}`, '−': (a, z) => `${z} − ${a} is ${z - a}`, '÷': (a, z) => z % a ? `${z} ÷ ${a} does not work` : `${z} ÷ ${a} is ${z / a}` };
  const cagePair = (ops, words) => k => find(() => {
    const n = k ? pick([4, 5]) : 4, op = ops[k % ops.length], a = R(1, n), z = R(1, n); if (a >= z) return null; const t = op === '+' ? a + z : op === '×' ? a * z : op === '−' ? z - a : z / a; if (t !== Math.floor(t) || pairsOf(n, op, t).length !== 1 || (op === '÷' && t < 2)) return null;
    const all = pairsOf(n, '+', 0).concat(seqTo(n).flatMap(x => seqTo(n).filter(y => y > x).map(y => [x + 1, y + 1]))).filter(([x, y]) => x !== a || y !== z), opts = [[a, z], ...some(all, 2)].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return { t: `A cage of two squares says ${t}${op}.`, p: `${words(op, t)} The numbers go from 1 to ${n}.`, ask: 'Which two numbers are in it?', ok: [`${a}${z}`], pic: got => board(2, [cgCell(got.length ? a : 0, `${t}${op}`, got.length ? 'good' : ''), cgCell(got.length ? z : 0, '', got.length ? 'good' : '')], 'frame', 74, 1) + pickOne(opts.map(([x, y]) => [`${x}${y}`, `${x} and ${y}`]), 'wide'),
      yes: `${signText[op](a, z)}. No other pair works.`, no: q => `${signText[op](+q[0], +q[1])}${/not work/.test(signText[op](+q[0], +q[1])) ? '' : `, not ${t}`}.`, d: { kind: 'pair', n, op, t, a, z } };
  });
  const cgAsk = 'Which number goes into the marked square?';
  THINK.cages = [
    { id: 'pair', name: 'Cages with only one pair', idea: 'Very small and very big sums have only one way. In a 4 × 4 board, 3+ is always 1 and 2, and 7+ is always 3 and 4.', make: cagePair(['+', '×', '+'], op => op === '+' ? 'The two numbers make this sum.' : 'The two numbers, times each other.') },
    { id: 'minus', name: '− and ÷ tell a lot', idea: 'Only a few pairs fit a − or a ÷. In a 4 × 4 board, 3− is always 1 and 4, and 3÷ is always 1 and 3.', make: cagePair(['−', '÷', '−'], (op, t) => op === '−' ? `The big one minus the small one is ${t}.` : `The big one is ${t} times the small one.`) },
    { id: 'row', name: 'Every row makes 10', idea: '1 + 2 + 3 + 4 = 10. Add up the cages that lie in a row. What is missing up to 10 is the last square.',
      make: k => {
        const F = shuffle([1, 2, 3, 4]), three = k !== 1, last = pick([0, 3]), cells = last ? [0, 1, 2] : [1, 2, 3], s = F[cells[0]] + F[cells[1]] + F[cells[2]], one = F[cells[2]], lab = {}; if (three) lab[cells[0]] = `${s}+`; else { lab[cells[0]] = `${F[cells[0]] + F[cells[1]]}+`; lab[cells[2]] = String(one); }
        const edge = i => i && !(cells.includes(i) && cells.includes(i - 1) && (three || i !== cells[2])) ? 'el' : '';
        return { t: three ? `Three squares of this row make ${s}.` : `One cage makes ${s - one}, and one square is ${one}.`, p: 'The whole row is 1 + 2 + 3 + 4 = 10.', ask: cgAsk, ok: [String(F[last])], pic: got => board(4, F.map((v, i) => cgCell(i === last ? (got.length ? v : 0) : !three && i === cells[2] ? v : 0, lab[i], `${edge(i)} ${i === last ? (got.length ? 'good' : 'hot') : ''}`)), 'frame', 66, 1) + pickOne([1, 2, 3, 4].map(v => [v, v])),
          yes: `10 − ${s} = ${F[last]}.`, no: q => `${s} + ${q} is ${s + +q}. The row must make 10.`, d: { kind: 'row', s, v: F[last] } };
      } },
    { id: 'used', name: 'A cage uses numbers up', idea: 'You know the two numbers of a cage, but not their order? Never mind. In that row, nobody else can have them.',
      make: () => find(() => {
        const [op, t, a, z] = pick([['+', 3, 1, 2], ['+', 7, 3, 4], ['+', 4, 1, 3], ['+', 6, 2, 4], ['−', 3, 1, 4], ['÷', 3, 1, 3], ['×', 12, 3, 4], ['×', 2, 1, 2]]), rest = shuffle([1, 2, 3, 4].filter(v => v !== a && v !== z)), left = Math.random() < 0.5, m = left ? 2 : 0, x = pick([m, m + 1]), low = Array(4).fill(0); low[x] = rest[1];
        const cage = left ? 0 : 2, top = got => seqTo(4).map(i => cgCell(i === x && got.length ? rest[0] : 0, i === cage ? `${t}${op}` : '', `${i === 2 || i === m || i === m + 1 ? 'el' : ''} ${i === x ? (got.length ? 'good' : 'hot') : ''}`));
        return { t: `${t}${op} is always ${a} and ${z}.`, p: 'So they are used up in the upper row. Then look down the column.', ask: cgAsk, ok: [String(rest[0])], pic: got => board(4, [...top(got).map((h, i) => i ? h : h.replace(' el ', ' ')), ...low.map((v, i) => cgCell(v, '', `et ${i ? 'el' : ''}`))], 'frame', 66, 2) + pickOne([1, 2, 3, 4].map(v => [v, v])),
          yes: `${list(rest.slice().sort())} are left for the row. The ${rest[1]} is in this column, so it is ${rest[0]}.`, no: q => +q === a || +q === z ? `The ${q} is used up by the cage.` : `There is a ${q} in this column already.`, d: { kind: 'used', op, t, a, z, v: rest[0], colHas: rest[1] } };
      }) },
  ];

  /* ==================== Pixels: one row ==================== */
  const pxPic = (clue, l, o = {}) => `<div class="hpx"><b>${clue.join(' ')}</b>${board(l.length, l.map((v, i) => o.still ? `<i class="hc px ${v === 1 ? 'on' : ''}"></i>` : b(i, v === 2 ? '×' : '', `px ${v === 1 ? 'on' : v ? 'no' : ''}`)), 'thin', 42, 1)}</div>`;
  /* l: 0 not known, 1 full, 2 surely empty. What is sure in every way to lay the clue */
  const pxFit = (clue, l) => pixWays(clue, l.length).filter(w => w.every((v, i) => !l[i] || (l[i] === 1) === !!v)), pxSure = (clue, l, v) => { const ways = pxFit(clue, l); return seqTo(l.length).filter(i => !l[i] && ways.length && ways.every(w => w[i] === v)); };
  const pxStep = (x, clue, l, sure, v) => ({ ...x, ok: keys(sure), pic: got => pxPic(clue, l.map((c, i) => has(got, i) ? (v ? 1 : 2) : c)), d: { kind: 'pixels', clue, l, sure, v } });
  THINK.pixels = [
    { id: 'slide', name: 'Slide it', idea: 'Push the blocks all the way to the left, then all the way to the right. A square that is full both times is sure.',
      make: k => find(() => {
        const n = k ? 8 : 7, clue = k === 2 ? [R(2, 4), R(2, 4)] : [R(4, n - 1)], l = Array(n).fill(0), ways = pixWays(clue, n); if (ways.length < 2) return null; const sure = pxSure(clue, l, 1); if (sure.length < 1 || sure.length > 4) return null;
        const w = clue.length > 1 ? `Blocks of ${clue[0]} and ${clue[1]} in ${n} squares.` : `${clue[0]} together in a row of ${n}.`;
        return pxStep({ t: w, p: 'Think of the blocks pushed to the left, and then pushed to the right.', ask: `${Tap} the ${sure.length > 1 ? `${sure.length} squares that are` : 'square that is'} full both times.`, yes: 'You can fill these, even if you do not know the exact place.', no: 'Pushed to one side, this square is empty.' }, clue, l, sure, 1);
      }) },
    { id: 'wall', name: 'Start at the wall', idea: 'Is a square near the wall full? The first block has no room to go further out. So it must grow away from the wall.',
      make: k => find(() => {
        const n = 7, a = R(3, 5), clue = k ? [a, R(1, 2)] : [a], back = Math.random() < 0.5, j = R(0, Math.min(1, a - 2)), l = Array(n).fill(0), cl = back ? clue.slice().reverse() : clue; l[back ? n - 1 - j : j] = 1; if (!pxFit(cl, l).length) return null;
        const sure = pxSure(cl, l, 1); if (sure.length !== a - 1 - j) return null;
        return pxStep({ t: `The ${back ? 'last' : 'first'} block has ${a} squares. One of them is full.`, p: `It lies ${j ? 'close to' : 'right at'} the wall, so the block can only grow the other way.`, ask: `${Tap} what must be full too.`, yes: 'There is not enough room on the side of the wall.', no: q => l[+q] === 1 ? 'This one is full.' : pxFit(cl, l).some(w => w[+q]) ? 'We cannot be sure about this one yet.' : 'This one stays empty. The block does not reach it.' }, cl, l, sure, 1);
      }) },
    { id: 'gap', name: 'Too small a gap', idea: 'A × closes the row. If the gap between two of them is smaller than the block, nothing fits in there.',
      make: () => find(() => {
        const n = 8, a = R(3, 4), clue = [a], l = Array(n).fill(0), x = some(seqTo(n - 2).map(i => i + 1), R(1, 2)); x.forEach(i => { l[i] = 2; }); const sure = pxSure(clue, l, 0), gaps = l.map(v => v ? ' ' : 'o').join('').split(' ').filter(Boolean).map(s => s.length), small = gaps.filter(s => s < a).reduce((p, q) => p + q, 0);
        if (pxFit(clue, l).length < 2 || sure.length < 1 || sure.length > 3 || sure.length !== small) return null;
        return pxStep({ t: `A block of ${a}. The × squares are surely empty.`, p: 'Look at the gaps between them. Where is there not enough room?', ask: `Mark ${sure.length > 1 ? `the ${sure.length} squares that are` : 'the square that is'} empty too.`, yes: `This gap is too small for ${a}.`, no: q => l[+q] ? 'This one is marked already.' : `There are ${a} squares or more together here. The block fits.` }, clue, l, sure, 0);
      }) },
    { id: 'far', name: 'Too far away', idea: 'One square of the block is full? Count from there. What the block cannot reach stays empty.',
      make: () => find(() => {
        const n = 8, a = R(3, 5), clue = [a], l = Array(n).fill(0), p = R(0, n - 1); l[p] = 1; const sure = pxSure(clue, l, 0); if (sure.length < 1 || sure.length > 3 || pxFit(clue, l).length < 2) return null;
        return pxStep({ t: `One block of ${a}, and one of its squares is full.`, p: `It reaches at most ${a - 1} more squares to each side.`, ask: `Mark ${sure.length > 1 ? `the ${sure.length} squares` : 'the square'} it cannot reach.`, yes: 'Too far away, so they stay empty.', no: q => +q === p ? 'This one is full.' : 'The block could still reach this one.' }, clue, l, sure, 0);
      }) },
  ];

  /* ==================== Pour ==================== */
  const tbPic = (ts, o = {}) => `<div class="hr tb">${ts.map((t, i) => b('abcde'[i], t.map(c => `<i style="background:${POUR_COLS[(o.col || seqTo(9))[c]]}"></i>`).join(''), `htube ${(o.good || []).includes(i) ? 'good' : ''} ${o.sel === i ? 'sel' : ''}`)).join('')}</div>`, tbAt = k => 'abcde'.indexOf(k);
  const heads = t => t[t.length - 1], random4 = (cols, tubes, max = 4) => { const all = shuffle(seqTo(cols).flatMap(c => Array(4).fill(c))), ts = seqTo(tubes).map(() => []); all.forEach(c => { const l = ts.filter(t => t.length < max); pick(l).push(c); }); return ts; };
  /* pours tube a empty, layer by layer, onto tubes that are not empty. Gives the tubes after it, or null */
  const drain = (ts, a) => { let s = ts; for (let g = 0; g < 5; g++) { if (!s[a].length) return s; const z = s.findIndex((t, i) => i !== a && t.length && pourCan(s, a, i) && 4 - t.length >= pourTop(s[a])); if (z < 0) return null; s = pourDo(s, a, z); } return null; };
  THINK.pour = [
    { id: 'free', name: 'Free a tube first', idea: 'An empty tube takes any color. So before anything else, look for a tube that you can pour empty.',
      make: k => find(() => {
        const ts = random4(3, 4); if (ts.some(t => !t.length || (t.length === 4 && pourTop(t) === 4))) return null; const can = ts.map((_, i) => drain(ts, i)), l = seqTo(4).filter(i => can[i]); if (l.length !== 1 || (k && ts[l[0]].length < 2)) return null; const a = l[0], col_ = shuffle(seqTo(8));
        return { t: 'No tube is empty. Which one can you pour empty?', p: 'Every color in it must fit on top of the same color in another tube.', ask: `${Tap} that tube.`, ok: ['abcd'[a]], eg: () => tbPic(ts, { good: [a], col: col_ }), egSay: 'You can pour the marked tube empty. Every color in it fits on top of another tube.', pic: got => got.length ? tbPic(can[a], { good: [a], col: col_ }) : tbPic(ts, { col: col_ }), yes: 'Now you have an empty tube. That makes the rest much easier.', no: 'In this one is a color that does not fit anywhere yet.', d: { kind: 'free', ts, a } };
      }) },
    { id: 'worth', name: 'What lies under it?', idea: 'Do not waste the empty tube. Pour the color away that hides something you can use right after it.',
      make: () => find(() => {
        const ts = random4(3, 4); if (ts.some(t => !t.length || (t.length > 1 && pourTop(t) === t.length))) return null; const five = [...ts, []], at4 = seqTo(4); if (at4.some(i => at4.some(z => z !== i && pourCan(five, i, z)))) return null;
        const opens = i => { const q = pourDo(five, i, 4); return q[i].length > 0 && at4.some(z => z !== i && pourCan(q, i, z)); }, l = at4.filter(opens); if (l.length !== 2) return null; const col_ = shuffle(seqTo(8));
        return { t: 'One tube is empty. What do you pour into it?', p: 'Look at the color that comes out under the top one. Does it fit on another tube?', ask: `${Tap} a good tube to pour from.`, any: l.map(i => 'abcd'[i]), eg: () => tbPic(five, { good: l.slice(0, 1), col: col_ }), egSay: 'Pour the top of the marked tube away. The color under it then fits on another tube.', pic: got => got.length ? tbPic(pourDo(five, tbAt(got[0]), 4), { good: [tbAt(got[0])], col: col_ }) : tbPic(five, { col: col_ }), yes: 'The next color of this tube has a place to go right away.', no: q => q === 'e' ? 'That is the empty one.' : ts['abcd'.indexOf(q)].length === pourTop(ts['abcd'.indexOf(q)]) ? 'Nothing lies under it. That does not help.' : 'Under its top is a color that still has no place.', d: { kind: 'worth', ts: five, l } };
      }) },
    { id: 'finish', name: 'Finish a color', idea: 'Is the rest of a color on top of other tubes? Then finish it now. A full tube never gets in your way again.',
      make: () => find(() => {
        const ts = random4(3, 4); if (ts.some(t => !t.length || (t.length === 4 && pourTop(t) === 4))) return null;
        const can = seqTo(4).filter(i => { const t = ts[i]; if (pourTop(t) !== t.length) return false; return ts.reduce((n, x, j) => n + (j !== i && heads(x) === t[0] ? pourTop(x) : 0), 0) === 4 - t.length; }); if (can.length !== 1 || ts.filter(t => pourTop(t) === t.length).length < 2) return null;
        const a = can[0], c = ts[a][0], end = ts.map((t, i) => i === a ? [c, c, c, c] : heads(t) === c ? t.slice(0, -pourTop(t)) : t), col_ = shuffle(seqTo(8));
        return { t: 'One color can be finished right now.', p: 'It is alone in its tube, and all the rest of it is on top somewhere.', ask: `Which tube gets full? ${Tap} it.`, ok: ['abcd'[a]], eg: () => tbPic(ts, { good: [a], col: col_ }), egSay: 'The marked color is alone in its tube, and all the rest of it is on top. So you can finish it now.', pic: got => got.length ? tbPic(end, { good: [a], col: col_ }) : tbPic(ts, { col: col_ }), yes: 'All four come together here. This tube is done.', no: q => { const t = ts[tbAt(q)]; return pourTop(t) === t.length ? 'A part of this color is still hidden under another one.' : 'There are two colors in this one.'; }, d: { kind: 'finish', ts, a } };
      }) },
  ];

  /* ==================== Way Out ==================== */
  const outCols = ['#ff4a60', '#3f7fc4', '#2f8f7a', '#a8813c', '#7a5fc0', '#4a8f3c', '#b0608f', '#3c8fa0', '#8a6a55', '#6b78b8', '#9a8a30', '#5a6c8c', '#a05f4a'];
  const ouPic = (cars, o = {}) => `<div class="hout">${seqTo(36).map(() => '<i></i>').join('')}<span class="hgate" style="top:${cars[0].r / 6 * 100}%">${icon('right', 20)}</span>${cars.map((k, i) => b(i, '<b></b>', `hcar ${HOT(o.hot || [], i)} ${(o.good || []).includes(i) ? 'lit' : ''}`, `left:${k.c / 6 * 100}%;top:${k.r / 6 * 100}%;width:${(k.h ? k.len : 1) / 6 * 100}%;height:${(k.h ? 1 : k.len) / 6 * 100}%;--k:${outCols[i % outCols.length]}`)).join('')}</div>`;
  const ouCells = k => seqTo(k.len).map(j => k.h ? k.r * 6 + k.c + j : (k.r + j) * 6 + k.c), ouBoard = d => { const B = outRead(pick(OUT_BOARDS[d])); return B.cars; };
  /* the blocks that lie on these squares */
  const ouOn = (cars, cells) => seqTo(cars.length).filter(i => i && ouCells(cars[i]).some(x => cells.includes(x)));
  const ouGate = cars => { const r = cars[0]; return seqTo(6 - r.c - r.len).map(j => r.r * 6 + r.c + r.len + j); };
  /* small boards where only one block can go first (tests/think_test.js plays them): board : block : where it goes */
  const CHAINS = '3a21d03c35a53c20:3:0 3a20c01c40a43d14:3:1 3a21c05a50a42a54d25:4:2 3a22b12d00c35c43c44c24:1:1 3a20d30a54d14b10:2:1 4a22d04c41a00b53:2:1 4a20d24d03c32a54c01c00:4:0 4a21b41c04a54d20d03:4:0 4a20d12d04c33a54:4:0 3a20d03c32a44b53:4:0 4a21d10d04c02b53d05c40:4:1 3a22d31d15c20b53c00:4:2 3a21b50c24a12c04b42a01:5:0 4a21c31b51d13a03d30:5:0 3a21a33b50a04c01c45c25:3:2 3a22b01a44d14c00:2:0 3a20d15b53a04c31c03:2:0 3a21d35b51d03c02:2:0 4a22b43c01d04c41:4:2 4a21c42c34d13c04b01b53:1:3 3a20c05a41c22b02b33:2:0 3a22a03c41c34c14a11d10:1:0 3a20d15b43a32a50:2:0 3a20d30b43b12c31c23:3:0 3a20c45a43c23c03c04:2:0 4a22c03c05b43c00c25d04:3:0 3a21b30d14b52c40a00:3:1 3a20c31d03b51c45:3:0 3a21a40b52c32c45d24:2:0 3a21c02c31b52d14c01b03:3:0'.split(' ');
  THINK.out = [
    { id: 'gate', name: 'Start at the gate', idea: 'Do not push blocks around at random. First look only at the red row: what stands between red and the gate?',
      make: k => find(() => {
        const cars = ouBoard(k ? 1 : 0), l = ouOn(cars, ouGate(cars)); if (l.length !== (k ? 2 : 1 + (k % 2)) && !(k && l.length === 3)) return null;
        return { t: l.length > 1 ? `${l.length} blocks stand between red and the gate.` : 'One block stands between red and the gate.', p: l.length > 1 ? 'Only these matter for now.' : 'Only this one matters for now.', ask: `${Tap} ${l.length > 1 ? 'them' : 'it'}.`, ok: keys(l), pic: got => ouPic(cars, { good: nums(got) }), yes: `Now you know what has to move. The other ${cars.length - 1 - l.length} blocks can wait.`, no: q => +q === 0 ? 'That is the red one. What is in its way?' : 'This one is not in the red row on the way to the gate.', d: { kind: 'gate', cars, l } };
      }) },
    { id: 'long', name: 'Long blocks go all the way', idea: 'A standing block of 3 always covers the red row, unless it stands at the very bottom. So everything under it must go.',
      make: k => find(() => {
        const cars = ouBoard(k ? R(0, 1) : 0), i = ouOn(cars, ouGate(cars)).find(x => cars[x].len === 3 && !cars[x].h); if (!i) return null; const l = ouOn(cars.map((c, j) => j === i ? { ...c, r: 9 } : c), [3, 4, 5].map(r => r * 6 + cars[i].c)).filter(x => x !== i); if (!l.length || l.length > 2) return null;
        return { t: 'The marked block has 3 squares. It must go to the bottom.', p: 'Up does not help: above the red row there are only 2 squares.', ask: `What is in its way down? ${Tap} ${l.length > 1 ? 'both blocks' : 'that block'}.`, ok: keys(l), pic: got => ouPic(cars, { hot: [i], good: nums(got) }), yes: 'When that is out of the way, the long block can go down.', no: q => +q === i ? 'That is the long block. What lies under it?' : 'This one is not in the column under the long block.', d: { kind: 'long', cars, i, l } };
      }) },
    { id: 'two', name: 'Up or down?', idea: 'A standing block of 2 can leave the red row upwards or downwards. Check both ways. Take the one that is free.',
      make: () => find(() => {
        const cars = ouBoard(R(0, 1)), l = ouOn(cars, ouGate(cars)).filter(x => cars[x].len === 2 && !cars[x].h); for (const i of shuffle(l)) { const [lo, hi] = outRange(cars, i), up = lo === 0, down = hi >= 3; if (up === down) continue; const k = up ? 'up' : 'down';
          return { t: 'The marked block must leave the red row.', p: 'It needs 2 free squares above the red row, or 2 free squares below it.', ask: 'Which way is free now?', ok: [k], eg: () => ouPic(cars, { hot: [i] }), egSay: `The marked block can only go ${k}. ${up ? 'Below' : 'Above'} it, another block is in the way.`, pic: got => ouPic(got.length ? cars.map((c, j) => j === i ? { ...c, r: up ? 0 : 3 } : c) : cars, { hot: [i] }) + pickOne([['up', 'Up'], ['down', 'Down']], 'wide'), yes: 'It slides out of the red row at once.', no: `${up ? 'Below' : 'Above'} it, another block is in the way.`, d: { kind: 'two', cars, i, k } }; } return null;
      }) },
    { id: 'chain', name: 'Think backwards', idea: 'What is in the way of red? What is in the way of that one? Go on until you find a block that can move. That one goes first.',
      make: () => {
        const [code, w, to_] = pick(CHAINS).split(':'), B = outRead(code), i = +w, cars = B.cars, next = cars.map((c, j) => j === i ? { ...c, [c.h ? 'c' : 'r']: +to_ } : c);
        return { t: `Red can be out in ${B.least} moves. Which block goes first?`, p: 'Start at the gate and ask again and again: what is in the way of this one?', ask: `${Tap} the block that moves first.`, ok: [String(i)], eg: () => ouPic(cars, { hot: [i] }), egSay: 'The marked block goes first. Then the next one has room, and at the end the red row is free.', pic: got => ouPic(got.length ? next : cars, { good: nums(got) }), yes: 'Now the next one has room, and then the red row is free.', no: q => +q === 0 ? 'Red goes last. What is in its way?' : 'That does not help yet. Follow the chain from the gate.', d: { kind: 'chain', cars, least: B.least, i, next } };
      } },
  ];

  /* ==================== Lights Out, 3 × 3 ==================== */
  const liPic = (g, o = {}) => board(3, g.map((v, i) => b(i, '', `lm ${v ? 'on' : ''} ${HOT(o.hot || [], i)}`)), 'gap', 66), liDo = (g, l) => { const n = g.slice(); l.forEach(i => lightsTap(n, 3, i)); return n; }, dark9 = Array(9).fill(0), liShape = i => seqTo(9).filter(x => liDo(dark9, [i])[x]);
  const liStep = (x, l) => { const g = liDo(dark9, l); return { ...x, eg: () => liPic(g, { hot: l }), ok: keys(l), pic: got => liPic(liDo(g, nums(got))), d: { kind: 'lights', g, l } }; };
  THINK.lights = [
    { id: 'shape', name: 'See the shapes', idea: `Every ${tap} leaves a shape. A corner lights 3, an edge lights 4, the middle lights 5. Find the shape, and you know the ${tap}.`,
      make: k => k < 2 ? liStep({ t: 'These lights come from one single light.', p: 'It lights itself and the ones next to it. What is in the middle of the shape?', ask: `${Tap} that one, and all go off.`, yes: `One ${tap}, and everything is dark.`, egSay: `The marked one is the middle of this shape. One ${tap} there, and everything is dark.`, no: `A ${tap} there makes another shape.` }, [k ? pick([0, 2, 6, 8]) : pick([1, 3, 5, 7, 4])])
        : find(() => { const l = some(seqTo(9), 2); return liShape(l[0]).some(i => liShape(l[1]).includes(i)) ? null : liStep({ t: 'Two shapes, side by side.', p: `Every light belongs to one of two ${tap}s. Find the shapes: 3, 4 or 5 lights.`, ask: `${Tap} the middle of both shapes.`, yes: 'Two shapes, two taps.'.replace('taps', tap + 's'), no: `That is not the middle of one of the shapes.` }, l); }) },
    { id: 'meet', name: 'Where two shapes meet', idea: `A light that two ${tap}s hit is switched twice, so it is as before. That is why shapes can have holes.`,
      make: () => find(() => { const l = some(seqTo(9), 2), n = liShape(l[0]).filter(i => liShape(l[1]).includes(i)).length; return n ? liStep({ t: `Two shapes overlap, in ${n === 1 ? 'one light' : `${n} lights`}.`, p: `Where they meet, the light is dark. Think of ${n === 1 ? 'it' : 'them'} as part of both shapes.`, ask: `${Tap} the 2 lights that turn everything off.`, yes: 'Two shapes, with a dark place where they meet.', egSay: `${Tap} both marked lights and everything is dark. Where their shapes meet, it was dark before too.`, no: 'That leaves lights on. Which two shapes could it be?' }, l) : null; }) },
    { id: 'chase', name: 'Chase them down', idea: `Go row by row. Is a light on? ${Tap} the one right below it, and it goes off. This also works on big boards.`,
      make: () => find(() => {
        const g = liDo(dark9, seqTo(9).filter(() => Math.random() < 0.5)), top = [0, 1, 2].filter(i => g[i]), l = top.map(i => i + 3); if (!l.length || (l.length === 3 && Math.random() < 0.7)) return null;
        return { t: 'Turn off the first row, from below.', p: 'Never touch the first row itself. That would switch its neighbors too.', ask: `${Tap} in the second row, right below every light that is on.`, ok: keys(l), eg: () => liPic(g, { hot: l }), egSay: `${Tap} the marked ${l.length > 1 ? 'ones' : 'one'}. Then the first row is dark, and you go on with the next one.`, pic: got => liPic(liDo(g, nums(got))), yes: 'The first row is dark. Now do the same with the next row.', no: q => +q < 3 ? 'Leave the first row alone. Use the row below it.' : +q > 5 ? 'Only the second row this time.' : 'The light above this one is off already.', d: { kind: 'chase', g, l } };
      }) },
  ];

  /* ==================== Pyramid ==================== */
  const pyPic = rows => `<div class="hpyr ${rows.length > 3 ? 'four' : ''}">${rows.map(r => `<div>${r.map(([v, cls]) => `<i class="hc brk ${cls || ''}">${v === null ? '' : v}</i>`).join('')}</div>`).join('')}</div>`;
  const near3 = (v, l = [1, 2, 3, 4, 5]) => { const o = [v]; for (const d of shuffle(l.flatMap(x => [x, -x]))) if (o.length < 3 && v + d > 0 && !o.includes(v + d)) o.push(v + d); return o.sort((a, z) => a - z).map(x => [x, x]); };
  THINK.pyramid = [
    { id: 'three', name: 'Two of three', idea: 'Every brick belongs to a small triangle: two below, one on top. Two of them always give you the third.',
      make: k => {
        const a = R(2, 9), m = R(2, 9), z = R(2, 9), l = a + m, r = m + z, T = l + r, hot = got => got.length ? 'good' : 'hot';
        const x = k === 0 ? { v: l, rows: g => [[[null]], [[g.length ? l : '?', hot(g)], [r]], [[a], [m], [null]]], yes: `${a} + ${m} = ${l}.`, no: `Add the two bricks under it: ${a} + ${m}.` } : k === 1 ? { v: r, rows: g => [[[T]], [[l], [g.length ? r : '?', hot(g)]], [[a], [null], [null]]], yes: `${T} − ${l} = ${r}.`, no: `The top is ${T}. Take away ${l}.` } : { v: m, rows: g => [[[null]], [[l], [null]], [[a], [g.length ? m : '?', hot(g)], [z]]], yes: `${l} − ${a} = ${m}.`, no: `The brick above both is ${l}. Take away ${a}.` };
        return { t: 'Find the triangle with two numbers.', p: 'Going up you add. Going down you take away.', ask: 'What is the marked brick?', ok: [String(x.v)], pic: got => pyPic(x.rows(got)) + pickOne(near3(x.v)), yes: x.yes, no: x.no, d: { kind: 'pyr', v: x.v, rows: [[T], [l, r], [a, m, z]], show: x.rows([]).map(q => q.map(c => c[0])) } };
      } },
    { id: 'mid', name: 'The middle counts twice', idea: 'In a pyramid of three rows, the brick in the middle of the bottom goes into both bricks above it. So the top has it twice.',
      make: () => {
        const a = R(1, 9), m = R(2, 9), z = R(1, 9), T = a + 2 * m + z;
        return { t: `The top is ${a} + ${z} + two times the middle.`, p: `Take ${a} and ${z} away from ${T}. Half of the rest is the middle.`, ask: 'What is the marked brick?', ok: [String(m)], pic: got => pyPic([[[T]], [[got.length ? a + m : null], [got.length ? m + z : null]], [[a], [got.length ? m : '?', got.length ? 'good' : 'hot'], [z]]]) + pickOne(near3(m)), yes: `${T} − ${a} − ${z} = ${2 * m}. Half of it is ${m}.`, no: `${T} − ${a} − ${z} = ${2 * m}. Now halve it.`, d: { kind: 'pyr', v: m, rows: [[T], [a + m, m + z], [a, m, z]], show: [[T], [null, null], [a, '?', z]] } };
      } },
    { id: 'four', name: 'One, three, three, one', idea: 'With four bricks at the bottom, the two in the middle count three times each. The two at the ends count once.',
      make: () => {
        const l = [R(1, 6), R(2, 7), R(1, 6), R(1, 6)], h = pick([1, 2]), o = 3 - h, T = l[0] + 3 * l[1] + 3 * l[2] + l[3], two = [l[0] + l[1], l[1] + l[2], l[2] + l[3]], one = [two[0] + two[1], two[1] + two[2]], rest = 3 * l[h];
        return { t: `The top is ${l[0]} + ${l[3]}, and the two in the middle three times each.`, p: `${l[0]} + ${l[3]} + 3 × ${l[o]} = ${T - rest}. What is missing up to ${T} is 3 times the marked brick.`, ask: 'What is the marked brick?', ok: [String(l[h])], pic: got => { const g = got.length > 0, s = v => [g ? v : null]; return pyPic([[[T]], one.map(s), two.map(s), l.map((v, i) => i === h ? [g ? v : '?', g ? 'good' : 'hot'] : [v])]) + pickOne(near3(l[h])); },
          yes: `${T} − ${T - rest} = ${rest}, and ${rest} ÷ 3 = ${l[h]}.`, no: `${T} − ${T - rest} = ${rest}. That is 3 times the brick.`, d: { kind: 'pyr', v: l[h], rows: [[T], one, two, l], show: [[T], [null, null], [null, null, null], l.map((v, i) => i === h ? '?' : v)] } };
      } },
  ];

  /* ==================== Target ==================== */
  const tgPic = (goal, tiles, got, o = {}) => `<div class="h24"><p>Make <b>${goal}</b></p><div class="hr">${tiles.map((v, i) => o.still ? `<i class="hc tl ${HOT(o.hot || [], i)}">${v}</i>` : b(i, v, `tl ${has(got, i) ? 'good' : ''}`)).join('')}</div></div>`;
  THINK.target = [
    { id: 'rest', name: 'What must the others make?', idea: 'Keep one tile for the end. The goal is 24 and you have a 4? 4 × 6 = 24, so the other tiles only have to make 6.',
      make: k => find(() => {
        const G = k ? pick([24, 24, 18, 20, 30, 36]) : 24, a = pick([2, 3, 4, 5, 6, 8].filter(v => G % v === 0)), m = G / a; if (m < 3 || m > 12) return null; const o = [R(1, 9), R(1, 9), R(1, 9)], [x, y, z] = o, ways = [[x + y + z, `${x} + ${y} + ${z}`], [x + y - z, `${x} + ${y} − ${z}`], [x * y - z, `${x} × ${y} − ${z}`], [x * y + z, `${x} × ${y} + ${z}`]].filter(w => w[0] === m); if (!ways.length || o.includes(a) || x === z || y === z) return null;
        const tiles = [a, ...o], opts = near3(m, [1, 2, 3]);
        return { t: `The last step could be ${a} × something.`, p: `${a} × ? = ${G}.`, ask: 'What must the other three tiles make?', ok: [String(m)], pic: got => tgPic(G, tiles, got, { still: 1, hot: [0] }) + pickOne(opts), yes: `${ways[0][1]} = ${m}, and ${a} × ${m} = ${G}.`, no: q => `${a} × ${q} is ${a * q}, not ${G}.`, d: { kind: 'rest', G, a, m, o, say: ways[0][1] } };
      }) },
    { id: 'spare', name: 'Make a 0 or a 1', idea: 'Two tiles make the goal already? Turn the others into 0 or 1. Then + 0 or × 1 changes nothing.',
      make: k => find(() => {
        const G = k ? pick([24, 24, 18, 20, 30]) : 24, a = R(2, 9), z = R(2, 9), p = R(2, 9), q = pick([p, p - 1]); if (a * z !== G || q < 1 || [p, q].some(v => v === a || v === z) || a === z) return null; const l = shuffle([a, z, p, q]), two = []; l.forEach((x, i) => l.forEach((y, j) => { if (i < j && [x + y, x * y, x - y, y - x, x / y, y / x].includes(G)) two.push([i, j]); })); if (two.length !== 1) return null;
        return { t: `Two tiles make ${G} all alone.`, p: 'Find them first. The other two will become a 0 or a 1.', ask: `${Tap} the two tiles that make ${G}.`, ok: keys(two[0]), pic: got => tgPic(G, l, got), yes: `${a} × ${z} = ${G}. And ${p} − ${q} = ${p - q}: ${p === q ? '+ 0' : '× 1'} changes nothing.`, no: `This one does not make ${G} with another tile.`, d: { kind: 'spare', G, l, two: two[0], p, q } };
      }) },
    { id: 'near', name: 'Get close, then fix it', idea: 'Look for a × that lands near the goal. Then see if the last tile is just what is missing, or too much.',
      make: k => find(() => {
        const G = k ? R(15, 40) : 24, l = [R(2, 9), R(2, 9), R(1, 9)]; if (new Set(l).size < 3) return null; const ways = [[0, 1, 2], [0, 2, 1], [1, 2, 0]].filter(([i, j, z]) => Math.abs(l[i] * l[j] - G) === l[z]); if (ways.length !== 1) return null; const [i, j, z] = ways[0], m = l[i] * l[j], pos = shuffle([0, 1, 2]), t = pos.map(x => l[x]), at = [pos.indexOf(i), pos.indexOf(j)].sort();
        return { t: `Which two tiles, times each other, come close to ${G}?`, p: 'The third tile must be the difference.', ask: `${Tap} the two tiles.`, ok: keys(at), pic: got => tgPic(G, t, got), yes: `${l[i]} × ${l[j]} = ${m}, and ${m} ${m < G ? '+' : '−'} ${l[z]} = ${G}.`, no: `The ${l[z]} is the one that fixes it at the end.`, d: { kind: 'near', G, t, at } };
      }) },
  ];

  /* ==================== Number Cross ==================== */
  /* the square of 5 × 5 places: numbers, signs and = . val = the nine numbers, 0 = empty */
  const xSpot = [0, 2, 4, 10, 12, 14, 20, 22, 24], xOps = [1, 11, 21, 5, 7, 9], xEq = [3, 13, 23, 15, 17, 19];
  const xPic = (P, val, o = {}) => `<div class="hcrs hx" style="--w:5">${seqTo(25).map(i => { const n = xSpot.indexOf(i), s = xOps.indexOf(i), e = xEq.indexOf(i); return n >= 0 ? (P.given[n] ? `<span class="hn">${val[n]}</span>` : b(n, val[n] || (o.ask === n ? '?' : ''), `xn ${val[n] ? 'good' : ''}`)) : s >= 0 ? `<i>${P.ops[s]}</i>` : e >= 0 ? '<i>=</i>' : '<i></i>'; }).join('')}</div>`;
  const xTiles = l => `<div class="hr tls">${l.map(t => `<i class="hc ho1">${t}</i>`).join('')}</div>`;
  THINK.cross = [
    { id: 'gap', name: 'One gap first', idea: 'A sum with only one empty square has only one answer. Work it out, and the next sum gets easier too.',
      make: () => find(() => {
        const P = makeCross(0), un = l => l.slice(0, 3).filter(i => !P.given[i]), any = [...new Set(CROSS_LINES.map(un).filter(u => u.length === 1).map(u => u[0]))], open = seqTo(9).filter(i => !P.given[i]); if (!any.length || any.length === open.length) return null;
        return { t: 'Look for a sum with only one empty square.', p: 'Check all three rows and all three columns.', ask: `${Tap} an empty square that you can work out now.`, any: keys(any), pic: got => xPic(P, P.given.map((v, i) => has(got, i) ? P.sol[i] : v)), yes: 'Its sum has two numbers already. So there is only one answer.', no: 'Both sums of this square have another empty square.', d: { kind: 'xgap', P, any } };
      }) },
    { id: 'pair', name: 'Is the partner there?', idea: 'Two empty squares in one sum? Go through your tiles. For each one, look if the partner it needs is there too.',
      make: k => find(() => {
        const op = k === 1 ? '×' : '+', tiles = some(seqTo(op === '×' ? 9 : 14).map(i => i + 2), 5).sort((p, q) => p - q), t = op === '+' ? R(8, 22) : pick([12, 15, 18, 20, 24, 28, 30, 32, 35, 36, 40]), l = []; tiles.forEach((x, i) => tiles.forEach((y, j) => { if (i < j && (op === '+' ? x + y : x * y) === t) l.push([x, y]); })); if (l.length !== 1) return null;
        return { t: `Two tiles are missing in this sum.`, p: `Start with the smallest tile. What does it need to make ${t}?`, ask: `${Tap} the two tiles that fit.`, ok: keys(l[0]), pic: got => `<div class="hcrs" style="--w:5">${[0, 1].map(i => `<span class="hn ${got[i] ? 'right' : 'ask'}">${got[i] || ''}</span>`).join(`<i>${op}</i>`)}<i>=</i><span class="hn">${t}</span></div><div class="hr tls">${tiles.map(x => b(x, x, `ho1 ${has(got, x) ? 'gone' : ''}`)).join('')}</div>`,
          yes: `${l[0][0]} ${op} ${l[0][1]} = ${t}. No other two tiles do that.`, no: q => op === '+' ? (t - q > 0 ? (t - q === +q ? `It needs another ${q}, and there is only one.` : `It needs a ${t - q}, and there is no such tile.`) : 'This one alone is too much already.') : t % q ? `${t} cannot be divided by ${q}.` : t / q === +q ? `It needs another ${q}, and there is only one.` : `It needs a ${t / q}, and there is no such tile.`, d: { kind: 'xpair', op, t, tiles, l: l[0] } };
      }) },
    { id: 'big', name: 'The biggest tile first', idea: 'Small tiles fit in many places. The biggest tile fits almost nowhere. So ask where that one can go.',
      make: () => find(() => {
        const P = makeCross(pick([0, 1])), T = Math.max(...P.tiles), open = seqTo(9).filter(i => !P.given[i]); if (P.tiles.filter(x => x === T).length > 1 || open.length < 4) return null; const rest = P.tiles.slice(); rest.splice(rest.indexOf(T), 1);
        /* can tile T lie on square s? Every sum through s must be possible with the tiles that are left */
        const can = s => CROSS_LINES.filter(l => l.slice(0, 3).includes(s)).every(l => { const v = P.given.slice(); v[s] = T; const u = l.slice(0, 3).filter(i => !v[i]); const go1 = (k, left) => k === u.length ? crossOK(v, P.ops, l) : left.some((x, i) => { v[u[k]] = x; const ok = go1(k + 1, left.filter((_, j) => j !== i)); v[u[k]] = 0; return ok; }); return go1(0, rest); });
        const l = open.filter(can); if (l.length !== 1) return null;
        return { t: `The biggest tile is ${T}. Where does it fit?`, p: 'In most places it makes a sum far too big.', ask: `${Tap} the only square for the ${T}.`, ok: keys(l), pic: got => xPic(P, P.given.map((v, i) => has(got, i) ? T : v)) + xTiles(P.tiles.slice().sort((x, y) => x - y)), yes: 'Everywhere else, one of the sums would not work.', no: `With ${T} there, one of its two sums does not work.`, d: { kind: 'xbig', P, T, s: l[0] } };
      }) },
  ];
})();
{ const b = typeof Badges !== 'undefined' && Badges.list.find(x => x.id === 'k50'); if (b) b.n = Think.total(); }
