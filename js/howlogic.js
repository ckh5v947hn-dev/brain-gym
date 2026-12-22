'use strict';
/* How to play, part 2: the logic games. The rules of a step are written at the top of how.js. */
(() => {
  const { Tap, tap, C, b, board, row, col, to, pickOne, yesNo, card } = HW;
  const has = (got, k) => got.includes(String(k));

  /* ---------- Mines: one small board that the player solves from the start to the end ---------- */
  const MB = (() => { const n = 4, mines = new Set([2, 15]), near = seqTo(16).map(i => mineNear(i, n)), B = { n, first: 12, mines, near, num: seqTo(16).map(i => near[i].filter(k => mines.has(k)).length) }; B.open = new Set(); mineOpen(B, B.open, 12); return B; })();
  const mines = (open, flag, hot = [], o = {}) => board(4, seqTo(16).map(i => open.has(i) ? b(o.sq || i, MB.num[i] || '', `mn open n${MB.num[i]} ${hot.includes(i) ? 'hot' : ''}`) : b(o.sq || i, flag.has(i) ? icon('flag', 18, true) : '', `mn ${o.ok ? 'good' : ''}`)), 'thin', o.size || 58);
  const around = (mid, at, pic) => board(3, seqTo(9).map(i => i === 4 ? b(i, mid, 'mn open n2 hot') : b(i, at.includes(i) ? pic : '', 'mn')), 'thin', 58);
  const allSafe = new Set(seqTo(16).filter(i => !MB.mines.has(i)));
  HOW.mines = {
    MB,
    steps: [
      { t: 'Some of these squares hide a mine.', p: 'Open all the other squares, and the board is solved.', pic: () => row(col(mines(new Set(), new Set(), [], { size: 34 }), 'the start'), to, col(mines(allSafe, MB.mines, [], { size: 34, ok: 1 }), 'solved')) },
      { t: 'A number tells how many mines touch it.', p: 'Touching means: the 8 squares around it. Corners count too.', pic: () => col(around(2, [2, 3], icon('mine', 22)), 'Two of the 8 squares hide a mine, so it says 2.') },
      { t: 'Look at the marked 1. It touches one mine.', p: 'But only one closed square touches it. So the mine must be there.', pic: got => mines(MB.open, new Set(got.map(Number)), [1]), ask: `Where is the mine? ${Tap} it.`, ok: ['2'], yes: 'Right! We put a flag on it, so nobody opens it.', no: k => MB.open.has(+k) ? 'This one is open already. The mine is under a closed square.' : 'This one does not touch the marked 1.' },
      { t: 'Now this 1. Its mine is found: the flag.', p: 'It touches only one mine. So all the other closed squares around it are safe.', pic: got => mines(new Set([...MB.open, ...got.map(Number)]), new Set([2]), [6]), ask: `${Tap} the 3 safe squares to open them.`, ok: ['3', '7', '11'], yes: 'That is the whole trick: find a mine, then open what is safe.', no: k => k === '2' ? 'Careful, that is the mine.' : k === '15' ? 'This one does not touch the marked 1. We do not know it yet.' : 'This one is open already. Look for closed squares.' },
      { t: 'One closed square is left.', p: 'The marked 1 touches one mine, and no other closed square.', pic: got => mines(allSafe, new Set(got.length ? [2, 15] : [2]), got.length ? [] : [10], { ok: got.length, sq: 'sq' }) + pickOne([['safe', 'It is safe'], ['mine', 'It is a mine']], 'wide'), ask: 'So what is it?', ok: ['mine'], yes: 'Solved! You did not have to guess once.', no: 'Then the 1 would touch no mine at all. So it must be one.' },
      { t: tx('Click opens a square. Right-click puts a flag.', 'Tap opens a square. Hold puts a flag.'), p: 'Or use the buttons under the board: “Open” and “Flags”.', pic: () => row(col(board(1, [b(0, '', 'mn')], 'thin', 58), 'closed'), to, col(board(1, [b(0, 1, 'mn open n1')], 'thin', 58), tx('click', 'tap')), col(board(1, [b(0, icon('flag', 22, true), 'mn')], 'thin', 58), tx('right-click', 'hold'))) },
    ],
    know: ['You never have to guess. One square is always sure.', 'An empty open square touches no mine at all.', `Did you open a mine? That costs ${MINE_COST} seconds, and you go on.`],
  };

  /* ---------- Crowns ---------- */
  const CR = { n: 4, reg: [...'AAABACBBCCCDCDDD'].map(x => 'ABCD'.indexOf(x)), sol: [1, 7, 8, 14] }, crCols = [C.pink, C.blue, C.green, C.gold];
  const crowns = (on, no = [], good = [], size = 58) => board(4, CR.reg.map((r, i) => b(i, on.includes(i) ? icon('crown', 24, true) : no.includes(i) ? '<em></em>' : '', `cr ${i % 4 && CR.reg[i - 1] !== r ? 'el' : ''} ${i > 3 && CR.reg[i - 4] !== r ? 'et' : ''} ${good.includes(i) ? 'good' : ''}`, `--c:${crCols[r]}`)), 'frame', size);
  /* all squares that a crown on i rules out */
  const crOut = i => seqTo(16).filter(k => k !== i && (Math.floor(k / 4) === Math.floor(i / 4) || k % 4 === i % 4 || CR.reg[k] === CR.reg[i] || mineNear(i, 4).includes(k)));
  const crNo = on => [...new Set(on.flatMap(crOut))].filter(k => !on.includes(k));
  HOW.crowns = {
    CR, crNo,
    steps: [
      { t: 'Put one crown in every row, every column and every color.', p: 'This board is solved. Count: 4 rows, 4 columns, 4 colors, 4 crowns.', pic: () => crowns(CR.sol) },
      { t: 'Two crowns never touch.', p: 'Not even at a corner. So the 8 squares around a crown stay empty.', pic: () => board(3, seqTo(9).map(i => i === 4 ? `<i class="hc cr" style="--c:${C.purple}">${icon('crown', 24, true)}</i>` : '<i class="hc mn open bad">×</i>'), 'thin', 58) },
      { t: 'One crown rules out many squares.', p: 'Its row, its column, its color and everything around it. They get a dot.', pic: got => crowns([1, ...got.map(Number)], got.length ? crNo([1, 7]) : crNo([1]), got.map(Number)), ask: `Blue has only one free square left. ${Tap} it.`, ok: ['7'], yes: 'Right. And this crown rules out more squares.', no: k => +k === 1 ? 'That is the crown we have. Find the free blue square.' : crNo([1]).includes(+k) ? 'A dot means: no crown can be here.' : 'This one is free, but it is not blue.' },
      { t: 'Two crowns are left: green and yellow.', p: 'Yellow has only one free square. Then look at green again.', pic: got => crowns([1, 7, ...got.map(Number)], crNo([1, 7, ...got.map(Number)]), got.map(Number)), ask: `${Tap} the last two crowns. Yellow first.`, ok: ['14', '8'], order: true, yes: 'Solved! Every row, column and color has one.', no: (k, got) => crNo([1, 7, ...got.map(Number)]).includes(+k) ? 'A dot means: no crown can be here.' : got.length ? 'Now find the free green square.' : 'Yellow first. It has only one free square.' },
      { t: `${Tap} once for a dot, twice for a crown.`, p: 'The dots are only notes for you. They help you see what is left.', pic: () => row(col(board(1, [b(0, '', 'cr', `--c:${C.blue}`)], '', 58), 'empty'), to, col(board(1, [b(0, '<em></em>', 'cr', `--c:${C.blue}`)], '', 58), 'no crown'), to, col(board(1, [b(0, icon('crown', 24, true), 'cr', `--c:${C.blue}`)], '', 58), 'crown')) },
    ],
    know: ['Start with the smallest color. It has the fewest free squares.', 'You never have to guess.', `Drag over many squares to put dots on all of them.`],
  };

  /* ---------- Sun and Moon ---------- */
  const S = icon('sun', 28, true), M = icon('moon', 28, true), sm = (v, cls = '') => `<i class="hc su ${v === 1 ? 'sun' : v === 2 ? 'moon' : ''} ${cls}">${v === 1 ? S : v === 2 ? M : ''}</i>`;
  const smRow = l => board(l.length, l.map(v => Array.isArray(v) ? sm(v[0], v[1]) : sm(v)), '', 62, 1), smPick = pickOne([['sun', S], ['moon', M]], 'sm');
  const SUN = [1, 1, 2, 2, 2, 2, 1, 1, 1, 2, 1, 2, 2, 1, 2, 1], hole = (got, v) => got.length ? [v, 'good'] : [0, 'hot'];
  HOW.suns = {
    SUN,
    steps: [
      { t: 'Fill the board with suns and moons.', p: 'Every row and every column gets the same number of both. Here: 2 suns and 2 moons.', pic: () => board(4, SUN.map(v => sm(v)), '', 56) },
      { t: 'Never three of the same side by side.', p: 'Here are two suns next to each other.', pic: got => smRow([1, 1, hole(got, 2), 0]) + smPick, ask: 'What must come next?', ok: ['moon'], yes: 'A moon. With a sun there would be three in a row.', no: 'Then there would be three suns in a row.' },
      { t: 'The same rule works in the middle.', p: 'A moon, an empty square, a moon.', pic: got => smRow([2, hole(got, 1), 2, 0]) + smPick, ask: 'What must go in between?', ok: ['sun'], yes: 'A sun. With a moon there would be three in a row.', no: 'Then there would be three moons in a row.' },
      { t: 'Count the row.', p: 'It needs 2 suns and 2 moons.', pic: got => smRow([1, 2, hole(got, 2), 1]) + smPick, ask: 'What is missing?', ok: ['moon'], yes: 'The two suns are there already, so it is a moon.', no: 'There are already 2 suns.' },
      { t: 'Signs between two squares help too.', p: '<b>=</b> means: both are the same. <b>×</b> means: they are different.', pic: got => `<div class="hr">${sm(1)}<span class="hsg">=</span>${sm(1)}</div><div class="hr">${sm(1)}<span class="hsg">×</span>${sm(got.length ? 2 : 0, got.length ? 'good' : 'hot')}</div>` + smPick, ask: 'What goes into the marked square?', ok: ['moon'], yes: '× means different, so next to a sun is a moon.', no: '× means different.' },
    ],
    know: [`${Tap} once for a sun, twice for a moon, three times to clear it.`, 'Look for two of the same side by side. They always tell you something.', 'You never have to guess.'],
  };

  /* ---------- Way Out: cars = { k, h: lies, len, r, c } ---------- */
  const OUTC = {
    one: [{ k: 'red', h: 1, len: 2, r: 2, c: 0 }, { k: 'blue', h: 0, len: 2, r: 2, c: 3 }, { k: 'green', h: 1, len: 3, r: 5, c: 1 }, { k: 'gold', h: 1, len: 2, r: 0, c: 3 }],
    two: [{ k: 'red', h: 1, len: 2, r: 2, c: 0 }, { k: 'blue', h: 0, len: 3, r: 1, c: 3 }, { k: 'green', h: 1, len: 2, r: 5, c: 3 }, { k: 'gold', h: 1, len: 2, r: 0, c: 3 }],
  };
  const outMove = (l, ch) => l.map(k => ch[k.k] ? { ...k, ...ch[k.k] } : k), outCol = { red: '#ff4a60', blue: '#3f7fc4', green: '#2f8f7a', gold: '#a8813c' };
  const out = (cars, gone) => `<div class="hout">${seqTo(36).map(() => '<i></i>').join('')}<span class="hgate">${icon('right', 20)}</span>${cars.map(k => b(k.k, '<b></b>', 'hcar', `left:${(gone && k.k === 'red' ? 6.4 : k.c) / 6 * 100}%;top:${k.r / 6 * 100}%;width:${(k.h ? k.len : 1) / 6 * 100}%;height:${(k.h ? 1 : k.len) / 6 * 100}%;--k:${outCol[k.k]}`)).join('')}</div>`;
  HOW.out = {
    OUTC, outMove,
    steps: [
      { t: 'The red block wants to get out.', p: 'It leaves through the gate on the right. But the blue one is in its way.', pic: () => out(OUTC.one) },
      { t: 'Blocks slide only along their own line.', p: 'A lying one goes left or right. A standing one goes up or down.', pic: () => row(col(`<div class="hslide">${icon('left', 22)}<i style="width:84px;height:40px;background:${outCol.green}"></i>${icon('right', 22)}</div>`, 'left or right'), col(`<div class="hslide up">${icon('left', 22)}<i style="width:40px;height:84px;background:${outCol.blue}"></i>${icon('right', 22)}</div>`, 'up or down')) },
      { t: 'Make room for the red one.', pic: got => out(got.length ? outMove(OUTC.one, { blue: { r: 3 } }) : OUTC.one, got.length), ask: `Which block must move? ${Tap} it.`, ok: ['blue'], yes: 'It slides down, and the red one is free.', no: k => k === 'red' ? 'It cannot go. The blue one is still in its way.' : 'This one is not in the way.' },
      { t: 'Sometimes another block must move first.', p: 'The blue one is long. It has to go all the way down, but there is no room.', pic: got => out(outMove(OUTC.two, { ...(got.length ? { green: { c: 1 } } : {}), ...(got.length > 1 ? { blue: { r: 3 } } : {}) }), got.length > 1), ask: `${Tap} the block that moves first, then the blue one.`, ok: ['green', 'blue'], order: true, yes: 'Green to the left, blue down, and red is out.', no: k => k === 'blue' ? 'It cannot go down yet. Something lies under it.' : k === 'red' ? 'It cannot go yet.' : 'This one does not help.' },
    ],
    know: [`${tx('Drag', 'Drag')} a block with ${tx('the mouse', 'your finger')} to slide it.`, 'Start from the gate and think backwards: what is in the way, and what is in the way of that?', 'You see the least number of moves. It is fine to need more.'],
  };

  /* ---------- Mini Sudoku ---------- */
  const SU = { full: [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1], ask: [0, 0, 0, 1, 0, 4, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0] };
  const sudo = (g, o = {}) => board(4, g.map((v, i) => b('sq', v || '', `sd ${i % 4 === 1 ? 'br' : ''} ${Math.floor(i / 4) === 1 ? 'bb' : ''} ${(o.hot || []).includes(i) ? 'hot' : ''} ${(o.lit || []).includes(i) ? 'near' : ''} ${(o.good || []).includes(i) ? 'good' : ''}`)), 'frame', o.size || 56);
  HOW.sudoku = {
    SU,
    steps: [
      { t: 'Every row has 1, 2, 3 and 4.', p: 'So no number is there twice.', pic: got => sudo([0, 0, 0, 0, 3, 4, got.length ? 1 : 0, 2, 0, 0, 0, 0, 0, 0, 0, 0], { lit: [4, 5, 6, 7], hot: got.length ? [] : [6], good: got.length ? [6] : [] }) + pickOne([1, 2, 3, 4].map(v => [v, v])), ask: 'Which number is missing in this row?', ok: ['1'], yes: '3, 4, 2 are there, so it is 1.', no: k => `The ${k} is already in this row.` },
      { t: 'Every column and every box too.', p: 'The board has 4 boxes, with thick lines between them.', pic: () => row(col(sudo(SU.full, { lit: [1, 5, 9, 13], size: 34 }), 'a column'), col(sudo(SU.full, { lit: [2, 3, 6, 7], size: 34 }), 'a box')) },
      { t: 'Now look at all three together.', p: 'The row has a 1, the column has a 2, and the box has a 4.', pic: got => sudo(SU.ask.map((v, i) => i === 0 && got.length ? 3 : v), { lit: [1, 2, 3, 4, 5, 8, 12], hot: got.length ? [] : [0], good: got.length ? [0] : [] }) + pickOne([1, 2, 3, 4].map(v => [v, v])), ask: 'Which number goes into the marked square?', ok: ['3'], yes: '1, 2 and 4 cannot be there. Only 3 is left.', no: k => ({ 1: 'There is a 1 in this row.', 2: 'There is a 2 in this column.', 4: 'There is a 4 in this box.' }[k]) },
    ],
    know: [`${Tap} an empty square, then a number.`, 'A number that cannot be there turns red.', 'Start where the most numbers are already there.'],
  };

  /* ---------- Lights Out ---------- */
  const lamps = (g, hot = []) => board(3, g.map((v, i) => b(i, '', `lm ${v ? 'on' : ''} ${hot.includes(i) ? 'hot' : ''}`)), 'gap', 66), tapped = l => { const g = Array(9).fill(0); l.forEach(i => lightsTap(g, 3, i)); return g; };
  HOW.lights = {
    tapped,
    steps: [
      { t: 'Turn all the lights off.', p: `A ${tap} switches the light and the ones next to it: above, below, left and right.`, pic: got => lamps(tapped([4, ...got.map(Number)]), got.length ? [] : [4]), ask: `${Tap} the light in the middle.`, ok: ['4'], yes: 'All five went off. Solved!', no: 'Try the marked one in the middle.' },
      { t: 'What is dark goes on again.', p: `A ${tap} flips all of them: on goes off, and off goes on.`, pic: () => row(col(board(3, tapped([0]).map((v, i) => `<i class="hc lm ${v ? 'on' : ''} ${i === 1 ? 'hot' : ''}"></i>`), 'gap', 38), `${tap} the marked one`), to, col(board(3, tapped([0, 1]).map(v => `<i class="hc lm ${v ? 'on' : ''}"></i>`), 'gap', 38), 'some off, some on')) },
      { t: 'This board needs two moves.', p: 'Look for the corners: each group belongs to one move.', pic: got => lamps(tapped([0, 8, ...got.map(Number)])), ask: `Which two lights turn everything off? ${Tap} them.`, ok: ['0', '8'], yes: 'Solved in two moves.', no: 'That would switch on more lights. Look at the corner of each group.' },
    ],
    know: ['The order of the taps does not matter.', `${Tap} the same light twice, and nothing has changed.`, 'You see how few taps are enough. It is fine to need more.'],
  };

  /* ---------- Code Breaker: 0 red, 1 blue, 2 green, 3 yellow ---------- */
  const CODE = [0, 1, 2], peg = c => c === null ? '<i class="hpeg empty">?</i>' : `<i class="hpeg" style="--c:${COLORS[c].c}"></i>`, pegs = l => `<span class="hpegs">${l.map(peg).join('')}</span>`;
  const clue = (hit, near) => `<span class="hclue">${seqTo(3).map(i => `<i class="${i < hit ? 'hit' : i < hit + near ? 'near' : ''}"></i>`).join('')}</span>`, clueOf = g => { const r = scoreGuess(CODE, g); return clue(r.hit, r.near); };
  const tryRow = (name, l, end) => `<div class="htry"><small>${name}</small>${pegs(l)}${end}</div>`, none = '<span class="hclue none"></span>';
  HOW.code = {
    CODE, TRIES: [[0, 2, 3], [2, 0, 1], [0, 1, 3]],
    steps: [
      { t: 'A secret code of colors is hidden.', p: 'You try some colors. After every try you get a clue.', pic: () => tryRow('the code', [null, null, null], none) + tryRow('your try', [0, 2, 3], clueOf([0, 2, 3])) },
      { t: 'The dots are the clue.', p: '<b>Full dot:</b> right color, right place. <b>Ring:</b> right color, wrong place.', pic: () => tryRow('the code', CODE, none) + tryRow('a try', [0, 2, 3], clueOf([0, 2, 3])) + '<p class="hnote">Red is in the right place: a full dot.<br>Green is in the code, but in another place: a ring.<br>Yellow is not in the code: nothing.</p>' },
      { t: 'Your turn. The code is the same.', pic: got => tryRow('the code', CODE, none) + tryRow('a try', [2, 0, 1], got.length ? clueOf([2, 0, 1]) : '<span class="hclue qm">?</span>') + pickOne([['3/0', clue(3, 0)], ['1/2', clue(1, 2)], ['0/3', clue(0, 3)]], 'cl'), ask: 'Which clue does this try get?', ok: ['0/3'], yes: 'All three colors are right, but none is in its place.', no: 'All colors are in the code. But is any one in the right place?' },
      { t: 'The dots do not tell which color they mean.', p: 'Two full dots: two of the three are right. You do not know which two.', pic: () => tryRow('the code', [null, null, null], none) + tryRow('your try', [0, 1, 3], clueOf([0, 1, 3])) + pickOne([['one', 'One color'], ['all', 'All of them']], 'wide'), ask: 'What do you change in the next try?', ok: ['one'], yes: 'Keep two and change one. The next clue tells you if it was the right one.', no: 'Two of them are right already. Do not throw them away.' },
    ],
    know: ['One game has 3 codes. Fewer tries give more points.', 'Every color is in the code only once, except on Extra Hard.', 'Use all your clues: the next try should fit every one of them.'],
  };

  /* ---------- Line Up ---------- */
  const runner = (n, cls = '') => `<span class="hrun ${cls}">${n}</span>`, clues = (...l) => `<div class="hclues">${l.map(c => `<div>${clueText(c, 3)}</div>`).join('')}</div>`;
  const LU = [{ kind: 'beat', who: ['Ana', 'Ben'] }, { kind: 'beat', who: ['Ben', 'Cleo'], alt: true }], place = l => `<div class="hr">${l.map((n, i) => col(runner(n || '?', n ? '' : 'ask'), ['first', 'second', 'last'][i])).join('')}</div>`;
  HOW.lineup = {
    LU, ORDER: ['Ana', 'Ben', 'Cleo'],
    steps: [
      { t: 'A race is over. The clues tell who came where.', p: '“Ahead of” means: faster. So Ana comes before Ben.', pic: () => clues(LU[0]) + `<div class="hr">${runner('Ana')}${to}${runner('Ben')}</div>` },
      { t: 'Read the next clue and put it in.', p: '“Behind” means: slower.', pic: got => clues(LU[0], LU[1]) + (got.length ? place(['Ana', 'Ben', 'Cleo']) : `<div class="hr">${runner('Ana')}${to}${runner('Ben')}</div>`) + pickOne([['a', 'Before Ana'], ['b', 'Between'], ['c', 'After Ben']], 'wide'), ask: 'Where does Cleo go?', ok: ['c'], yes: 'Now the order is clear: Ana, Ben, Cleo.', no: 'Cleo was slower than Ben.' },
      { t: 'Then answer the question.', pic: () => clues(LU[0], LU[1]) + pickOne(['Ben', 'Cleo', 'Ana'].map(n => [n, n]), 'wide'), ask: 'Who came <b>first</b>?', ok: ['Ana'], yes: 'Ana was ahead of Ben, and Ben was ahead of Cleo.', no: 'Somebody was ahead of this one.' },
    ],
    know: ['The clues are always enough to know the answer.', 'Read the question well: first, second or last?', 'A wrong answer costs 5 seconds. Then you see the right order.'],
  };

  /* ---------- One Line and Connect: lines on a board ---------- */
  const lines = (n, ls, dots, o = {}) => { const mid = i => `${(i % n) * 10 + 5},${Math.floor(i / n) * 10 + 5}`; return `<div class="hlin"><div class="hb frame" style="--n:${n};--m:${n};--z:72px">${seqTo(n * n).map(i => { const l = ls.find(x => x.p.includes(i)); return b(i, '', `ln ${(o.empty || []).includes(i) ? 'bad' : ''} ${o.ok ? 'good' : ''}`, l ? `background:color-mix(in srgb, ${l.c} 20%, transparent)` : ''); }).join('')}</div><svg viewBox="0 0 ${n * 10} ${n * 10}">${ls.map(l => l.p.length > 1 ? `<polyline points="${l.p.map(mid).join(' ')}" stroke="${o.ok ? C.green : l.c}"/>` : '').join('')}${dots.map(([i, c, t]) => `<circle cx="${mid(i).split(',')[0]}" cy="${mid(i).split(',')[1]}" r="2.9" fill="${c}"/>${t ? `<text x="${mid(i).split(',')[0]}" y="${+mid(i).split(',')[1] + 1.15}">${t}</text>` : ''}`).join('')}</svg></div>`; };
  const PL = { n: 3, nums: { 0: 1, 4: 2, 8: 3 }, path: [0, 1, 2, 5, 4, 3, 6, 7, 8], wrong: [0, 1, 4, 7, 8] }, plDots = Object.entries(PL.nums).map(([i, v]) => [+i, '#f3f4fb', v]);
  HOW.path = {
    PL,
    steps: [
      { t: 'Draw one line from 1 to the last number.', p: 'Go through the numbers in order: 1, 2, 3. And go through every square.', pic: () => lines(3, [{ p: PL.path, c: C.purple }], plDots, { ok: 1 }) },
      { t: 'This is not solved.', p: 'The numbers are in order, but four squares are still empty.', pic: () => lines(3, [{ p: PL.wrong, c: C.purple }], plDots, { empty: [2, 3, 5, 6] }) },
      { t: 'The line goes from square to square.', p: 'Up, down, left or right. Never across a corner, and never twice through one square.', pic: got => lines(3, [{ p: [...PL.path.slice(0, 5), ...got.map(Number)], c: C.purple }], plDots, { ok: got.length === 4 }), ask: `Finish the line. ${Tap} the next 4 squares, one by one.`, ok: ['3', '6', '7', '8'], order: true, yes: 'Every square is used, and the line ends at 3. Solved!', no: (k, got) => k === '7' && !got.length ? 'Then the two squares on the left stay empty.' : [...PL.path.slice(0, 5), ...got.map(Number)].includes(+k) ? 'The line has been there already.' : 'The next square must touch the end of the line.' },
    ],
    know: [`Start at 1 and ${tx('drag with the mouse', 'draw with your finger')}.`, 'Changed your mind? Go back along the line.', 'Watch the corners. They are easy to forget.'],
  };
  const KN = { n: 3, red: [0, 1, 2, 5], blue: [4, 3, 6, 7, 8], wrong: [4, 7, 8] }, knDots = [[0, C.red, 1], [5, C.red, 1], [4, C.blue, 2], [8, C.blue, 2]];
  HOW.connect = {
    KN,
    steps: [
      { t: 'Join the two dots of every color.', p: 'Lines never cross, and every square is used.', pic: () => lines(3, [{ p: KN.red, c: C.red }, { p: KN.blue, c: C.blue }], knDots) },
      { t: 'Joined, but not solved.', p: 'Two squares are still empty.', pic: () => lines(3, [{ p: KN.red, c: C.red }, { p: KN.wrong, c: C.blue }], knDots, { empty: [3, 6] }) },
      { t: 'So the blue line has to go the long way.', pic: got => lines(3, [{ p: KN.red, c: C.red }, { p: [4, ...got.map(Number)], c: C.blue }], knDots), ask: `Start at the blue dot in the middle. ${Tap} the next 4 squares.`, ok: ['3', '6', '7', '8'], order: true, yes: 'Nothing is empty. Solved!', no: (k, got) => k === '7' && !got.length ? 'Then the two squares on the left stay empty.' : KN.red.includes(+k) ? 'The red line is there already.' : 'The next square must touch the end of the blue line.' },
    ],
    know: [`${tx('Drag', 'Draw')} from a dot to the other dot with the same number.`, 'Draw over another line to cut it.', 'Start with the dots at the edge. They often have only one way to go.'],
  };

  /* ---------- Pixels ---------- */
  const PX = [...'0101011111111110111000100'].map(Number), pxRow = (text, cells, key) => `<div class="hpx"><b>${text}</b>${board(5, cells.map((v, i) => key ? b(i, v === 2 ? '×' : '', `px ${v === 1 ? 'on' : ''}`) : `<i class="hc px ${v === 1 ? 'on' : ''}">${v === 2 ? '×' : ''}</i>`), 'thin', 50, 1)}</div>`;
  const pxFull = () => { const { rows, cols } = pixLines(PX, 5); return `<div class="hpix"><i></i>${cols.map(c => `<b class="c">${pixClue(c).join('<br>')}</b>`).join('')}${rows.map((r, k) => `<b>${pixClue(r).join(' ')}</b>${r.map(v => `<i class="hc px ${v ? 'on' : ''}"></i>`).join('')}`).join('')}</div>`; };
  HOW.pixels = {
    PX,
    steps: [
      { t: 'Fill the right squares, and a picture comes out.', p: 'Numbers on the left are for the row. Numbers on top are for the column.', pic: pxFull },
      { t: '“2 1” means: 2 together, a gap, then 1.', p: 'The gap is at least one empty square. It can be bigger.', pic: () => pxRow('2 1', [1, 1, 2, 1, 2]) + pxRow('2 1', [1, 1, 2, 2, 1]) + pxRow('2 1', [2, 1, 1, 2, 1]) },
      { t: 'Start with the big numbers.', p: '3, a gap and 1 make 5 squares. That fills the whole row, so there is only one way.', pic: got => pxRow('3 1', seqTo(5).map(i => has(got, i) ? 1 : got.length === 4 ? 2 : 0), 1), ask: `${Tap} the 4 squares to fill.`, ok: ['0', '1', '2', '4'], yes: '3, a gap, then 1.', no: 'That one is the gap.' },
      { t: 'You can be sure even without the exact place.', p: '4 together: from the left or from the right. The 3 in the middle are full in both.', pic: got => `<div class="hways">${pxRow('4', [1, 1, 1, 1, 0])}${pxRow('4', [0, 1, 1, 1, 1])}</div>` + pxRow('4', seqTo(5).map(i => has(got, i) ? 1 : 0), 1), ask: `Which 3 are sure? ${Tap} them in the last row.`, ok: ['1', '2', '3'], yes: 'Then the columns tell you the rest.', no: 'This one is empty in one of the two ways.' },
    ],
    know: [`${Tap} to fill a square. ${Tap} again for a cross: surely empty.`, 'Do the rows and the columns in turns.', 'You never have to guess.'],
  };

  /* ---------- Pour ---------- */
  const tube = (k, l, cls = '') => b(k, l.map(c => `<i style="background:${POUR_COLS[c]}"></i>`).join(''), `htube ${cls}`), tubes = (...l) => `<div class="hr tb">${l.join('')}</div>`;
  HOW.pour = {
    steps: [
      { t: 'Sort the colors.', p: 'In the end every tube holds only one color.', pic: () => row(col(tubes(tube('x', [0, 1, 0, 1]), tube('x', [1, 0, 1, 0]), tube('x', [])), 'the start'), to, col(tubes(tube('x', [0, 0, 0, 0], 'good'), tube('x', [1, 1, 1, 1], 'good'), tube('x', [])), 'solved')) },
      { t: 'Pick a tube. Then pick where to pour.', p: 'Only the color on top moves.', pic: got => got.length < 2 ? tubes(tube('a', [0, 0, 1], got.length ? 'sel' : ''), tube('b', [1, 1])) : tubes(tube('a', [0, 0]), tube('b', [1, 1, 1])), ask: `${Tap} the left tube, then the right one.`, ok: ['a', 'b'], order: true, yes: 'Blue went on top of blue.', no: 'First the left tube. That is where the blue comes from.' },
      { t: 'You can pour only onto the same color, or into an empty tube.', pic: got => got.length ? tubes(tube('a', [0, 1]), tube('b', [2, 0]), tube('c', [3], 'good')) : tubes(tube('a', [0, 1, 3], 'sel'), tube('b', [2, 0]), tube('c', [])), ask: 'The left tube is picked. Where can its yellow go?', ok: ['c'], yes: 'An empty tube takes any color.', no: k => k === 'a' ? 'That is the tube it comes from.' : 'The color on top is another one. That does not work.' },
    ],
    know: ['Undo as often as you like.', 'Keep one tube empty as long as you can. It gets you out of trouble.', 'Several layers of one color pour together.'],
  };

  /* ---------- Patterns ---------- */
  const PT = seqTo(9).map(i => ({ shape: Math.floor(i / 3), color: Math.floor(i / 3), count: i % 3, fill: 0, turn: 0 })), patBoard = (last, hot) => board(3, PT.map((c, i) => `<i class="hc pt ${hot(i) ? 'near' : ''} ${i === 8 ? (last ? 'good' : 'hot') : ''}">${i < 8 || last ? patSVG(c) : '?'}</i>`), 'gap', 64);
  HOW.pattern = {
    PT,
    steps: [
      { t: 'Look along a row. What stays the same?', p: 'Here every row has its own shape and color.', pic: () => patBoard(false, i => i < 3) },
      { t: 'Now look down a column. What stays the same?', p: 'First column: always 1. Second column: always 2. So the third column always has 3.', pic: got => patBoard(got.length, i => i % 3 === 2) + pickOne([['a', patSVG({ ...PT[8], count: 1 })], ['b', patSVG(PT[5])], ['c', patSVG(PT[8])]], 'pics'), ask: 'So which picture is missing?', ok: ['c'], yes: 'Three pink triangles. The row says which shape, the column says how many.', no: k => k === 'a' ? 'The shape is right, but it must be 3 of them.' : 'The number is right, but this row has triangles.' },
    ],
    know: ['Check one thing at a time: shape, color, filling, how many.', 'On Hard there are more rules at once.', 'A wrong pick costs 6 seconds. Then you see the rules.'],
  };

  /* ---------- Who Did It? ---------- */
  const WH = { names: ['Ann', 'Ben', 'Cleo'], says: [{ t: 'is', x: 1 }, { t: 'not', x: 1 }, { t: 'not', x: 2 }], k: 1, answer: 2 };
  /* mark = what each of them would be if it was this one */
  const who = c => `<div class="hwho"><div class="hrule">Only one of them tells the truth.</div>${WH.names.map((n, i) => { const t = c === undefined ? null : whoTrue(WH.says, i, c); return `<div class="${i === c ? 'now' : ''}"><i style="--c:${WHO_COLS[i]}">${n[0]}</i><span><small>${n}</small>“${whoSay(WH, i)}”</span>${t === null ? '' : `<em class="${t ? 'yes' : 'no'}">${t ? 'true' : 'a lie'}</em>`}</div>`; }).join('')}</div>`;
  HOW.who = {
    WH,
    steps: [
      { t: 'Who ate the cake?', p: 'Everybody says something, but only one tells the truth. The other two lie.', pic: () => who() },
      { t: 'Try them one by one. What if it was Ben?', p: 'Then check what everybody said: is it true or a lie?', pic: () => who(1) + pickOne([['1', 1], ['2', 2], ['3', 3]]), ask: 'How many would tell the truth?', ok: ['2'], yes: 'Two. But only one may tell the truth, so it was not Ben.', no: 'Count the ones that say “true”.' },
      { t: 'What if it was Cleo?', pic: () => who(2) + yesNo('No', 'Yes, it was Cleo'), ask: 'Only one may tell the truth. Does that fit?', ok: ['yes'], yes: 'Only Ben tells the truth. So it was Cleo!', no: 'Count again: only Ben tells the truth. That is one.' },
    ],
    know: ['Try one after another until the number fits.', 'The rule changes. Sometimes only one of them lies, so read it first.', 'A wrong pick costs 8 seconds. Then you see why.'],
  };

  /* ---------- Scales: 0 circle, 1 square, 2 triangle ---------- */
  const SC = [{ l: [0], r: [1], t: 1 }, { l: [2], r: [1], t: -1 }], shapes = l => pickOne(l.map(i => [i, weightIc(i, 38)]), 'sm'), scale = s => `<div class="hsc">${scaleSVG(s)}</div>`;
  HOW.scales = {
    SC,
    steps: [
      { t: 'The heavier side goes down.', pic: () => scale(SC[0]) + shapes([0, 1]), ask: 'Which one is heavier?', ok: ['0'], yes: 'The circle is heavier than the square.', no: 'The square went up, so it is lighter.' },
      { t: 'Put two scales together.', p: 'The circle is heavier than the square. The square is heavier than the triangle.', pic: () => `<div class="hr">${SC.map(scale).join('')}</div>` + shapes([1, 2, 0]), ask: 'Which one is the heaviest of all?', ok: ['0'], yes: 'The circle beats the square, and the square beats the triangle.', no: k => k === '1' ? 'The circle is heavier than the square.' : 'The square is heavier than the triangle.' },
      { t: 'Sometimes the question is: which is the lightest?', pic: () => `<div class="hr">${SC.map(scale).join('')}</div>` + shapes([1, 2, 0]), ask: 'Which one is the <b>lightest</b>?', ok: ['2'], yes: 'The triangle is lighter than the square, and the square is lighter than the circle.', no: k => k === '1' ? 'The triangle is lighter than the square.' : 'The circle is the heaviest.' },
    ],
    know: ['The same shape always weighs the same.', 'Read the question: heaviest or lightest?', 'A wrong pick costs 6 seconds. Then you see the right order.'],
  };
})();
