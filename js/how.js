'use strict';
/* How to play: a short lesson for every game. This file holds the pieces of the pictures and the games with numbers, memory and focus; howlogic.js holds the logic games.
   One step: { t: what it is about, p: a little more, pic(got, first): the picture, and, when the player tries it:
     ask: what to do, ok: [keys] (all of them; order: true = in this order) or any: [keys] (one is enough), yes: said when right, no: said when wrong (a text, or (key, got) => text), wait: ms until it starts }
   got = the right keys so far. The key sq = a square of a board that has its answers under it. know = good to know, shown on the last page. */
const HOW = {};
const HW = (() => {
  const Tap = tx('Click', 'Tap'), tap = tx('click', 'tap');
  const C = { pink: '#ff5d8f', blue: '#4da3ff', green: '#3ddc97', gold: '#ffd166', purple: '#b07cff', orange: '#ff9340', red: '#ff5468' };
  /* a square, card or button that has a key */
  const b = (k, html = '', cls = '', style = '') => `<button class="hc ${cls}" data-act="h" data-h="${k}" style="${style}" tabindex="-1">${html}</button>`;
  const board = (n, cells, cls = '', size = 60, rows = n) => `<div class="hb ${cls}" style="--n:${n};--m:${rows};--z:${size}px">${cells.join('')}</div>`;
  const row = (...l) => `<div class="hr">${l.join('')}</div>`;
  const col = (pic, text, cls = '') => `<div class="hcol ${cls}">${pic}<small>${text}</small></div>`;
  const to = `<span class="hto">${icon('right', 24)}</span>`;
  /* answers under a picture: [[key, text], ...] */
  const pickOne = (l, cls = '') => `<div class="ho ${cls}">${l.map(([k, t]) => b(k, t, 'ho1')).join('')}</div>`;
  const yesNo = (no = 'No', yes = 'Yes') => pickOne([['no', no], ['yes', yes]], 'wide');
  const card = (html, cls = '') => `<div class="hcard ${cls}">${html}</div>`;
  const sum = s => `<div class="hsum">${s}</div>`;
  const num = (v, cls = '') => `<span class="hn ${cls}">${v}</span>`;
  const q = (v, right) => v === null || v === undefined ? num('?', 'ask') : num(v, right ? 'right' : '');
  return { Tap, tap, C, b, board, row, col, to, pickOne, yesNo, card, sum, num, q };
})();

(() => {
  const { Tap, tap, C, b, board, row, col, to, pickOne, yesNo, card, sum, num, q } = HW;
  const has = (got, k) => got.includes(k);

  /* ==================== numbers ==================== */
  HOW.sprint = {
    steps: [
      { t: 'Type the answer. The next question comes by itself.', p: 'You do not need to press Enter.', pic: () => row(col(card('7 + 5'), 'the question'), to, col(card('12', 'good'), 'you type it'), to, col(card('9 + 6'), 'the next one')) },
      { t: 'Try one.', pic: got => sum(`8 + 6 = ${q(got.length ? 14 : null, true)}`) + pickOne([['13', 13], ['14', 14], ['16', 16]]), ask: 'What is it?', ok: ['14'], yes: 'Right. In the game you type it.', no: 'Not quite. 8 + 2 is 10, and 4 more.' },
    ],
    know: ['Solve as many as you can before the clock runs out.', 'A typo costs nothing. Delete it and go on.'],
  };
  HOW.bigger = {
    steps: [
      { t: 'You see two sums. Find the bigger one.', pic: got => `<div class="hcmp">${b('a', `7 × 8${got.length ? '<small>= 56</small>' : ''}`)}<span>or</span>${b('b', `6 × 9${got.length ? '<small>= 54</small>' : ''}`)}</div>`, ask: `${Tap} the bigger one.`, ok: ['a'], yes: '7 × 8 is 56, and 6 × 9 is 54.', no: '6 × 9 is 54. The other one is a little more.' },
      { t: 'Often you do not need the exact numbers.', p: 'Round them. One is about 80, the other is about 70.', pic: got => `<div class="hcmp">${b('b', `52 + 19${got.length ? '<small>= 71</small>' : ''}`)}<span>or</span>${b('a', `48 + 35${got.length ? '<small>= 83</small>' : ''}`)}</div>`, ask: `${Tap} the bigger one.`, ok: ['a'], yes: 'Right, and you did not have to work it out.', no: '50 + 20 is about 70. The other one is more.' },
    ],
    know: [tx('You can also press ← and → on the keyboard.', 'Tap the left or the right card.'), 'A wrong pick costs 3 seconds.'],
  };
  HOW.sequence = {
    steps: [
      { t: 'The numbers follow a rule. Find it.', p: 'Look at the steps between them: 3 more, 3 more, 3 more.', pic: got => `<div class="hseq">${num(3)}<i>+3</i>${num(6)}<i>+3</i>${num(9)}<i>+3</i>${num(12)}<i>+3</i>${q(got.length ? 15 : null, true)}</div>` + pickOne([['13', 13], ['15', 15], ['18', 18]]), ask: 'Which number comes next?', ok: ['15'], yes: '12 + 3 = 15.', no: 'Add 3 to the last number.' },
      { t: 'Sometimes every number is doubled.', pic: got => `<div class="hseq">${num(2)}<i>× 2</i>${num(4)}<i>× 2</i>${num(8)}<i>× 2</i>${num(16)}<i>× 2</i>${q(got.length ? 32 : null, true)}</div>` + pickOne([['18', 18], ['24', 24], ['32', 32]]), ask: 'Which number comes next?', ok: ['32'], yes: '16 × 2 = 32.', no: 'Double the last number.' },
      { t: 'Sometimes two steps take turns.', p: 'First 1 more, then 3 more, then 1 more again.', pic: got => `<div class="hseq">${num(1)}<i>+1</i>${num(2)}<i>+3</i>${num(5)}<i>+1</i>${num(6)}<i>+3</i>${num(9)}<i>${got.length ? '+1' : '?'}</i>${q(got.length ? 10 : null, true)}</div>` + pickOne([['10', 10], ['12', 12], ['13', 13]]), ask: 'Which number comes next?', ok: ['10'], yes: 'The last step was +3, so now it is +1.', no: 'The last step was +3. Whose turn is it now?' },
    ],
    know: ['One game has 10 number patterns.', 'Faster answers give more points.', 'After a wrong answer you see the rule.'],
  };
  HOW.signs = {
    steps: [
      { t: 'The signs are missing. Put them in.', p: 'The sum must be right in the end.', pic: got => sum(`5 ${q(got[0], true)} 3 ${q(got[1], true)} 1 = 7`) + pickOne([['+', '+'], ['−', '−']], 'sq'), ask: 'Fill the two gaps, from left to right.', ok: ['+', '−'], order: true, yes: '5 + 3 is 8, and 8 − 1 is 7.', no: (k, got) => got.length ? '5 + 3 + 1 is 9. That is too much.' : '5 − 3 is only 2. From there you never get to 7.' },
      { t: '× and ÷ are always worked out first.', p: 'Even when they stand at the end.', pic: got => sum(`2 + <u>3 × 4</u> = ${q(got.length ? 14 : null, true)}`) + pickOne([['14', 14], ['20', 20]]), ask: 'So what is it?', ok: ['14'], yes: 'First 3 × 4 = 12. Then 2 + 12 = 14.', no: 'Do 3 × 4 first. Then add 2.' },
    ],
    know: [tx('You can also press + − * / on the keyboard.', 'Tap a gap to change its sign.'), 'A wrong try costs 3 seconds.'],
  };
  const t24 = (goal, tiles, got) => `<div class="h24"><p>Make <b>${goal}</b></p><div class="hr">${tiles.map(v => b(v, v, `tl ${has(got, String(v)) ? 'sel' : ''}`)).join('')}</div><div class="hr">${['+', '−', '×', '÷'].map(o => b(o, o, `op ${has(got, o) ? 'sel' : ''}`)).join('')}</div></div>`;
  HOW.target = {
    steps: [
      { t: 'Make 24. Use every number once.', p: 'Two numbers and a sign become one new number.', pic: got => got.length < 3 ? t24(24, [8, 2, 4], got) : t24(24, [6, 4], []), ask: `${Tap} 8, then −, then 2.`, ok: ['8', '−', '2'], order: true, yes: '8 − 2 = 6. Now you have a 6 and a 4.', no: (k, got) => `Next comes ${['8', 'the sign −', '2'][got.length]}.` },
      { t: 'Go on until one number is left.', p: 'It must be 24.', pic: got => got.length < 3 ? t24(24, [6, 4], got) : `<div class="h24"><p>Make <b>24</b></p><div class="hr">${b('x', 24, 'tl good')}</div></div>`, ask: 'How do you make 24 from 6 and 4?', ok: ['6', '×', '4'], yes: '6 × 4 = 24. Solved!', no: k => ({ '+': '6 + 4 is only 10.', '−': '6 − 4 is only 2.', '÷': '6 ÷ 4 is not a whole number.' }[k] || 'Try another way.') },
    ],
    know: ['Wrong way? <b>Undo</b> takes back one step.', '<b>Skip</b> shows you one way to do it.', 'Big targets often need a ×. Look for it first.'],
  };
  const brick = (v, k, cls = '') => b(k, v, 'brk ' + cls), pyr = rows => `<div class="hpyr">${rows.map(r => `<div>${r.join('')}</div>`).join('')}</div>`;
  HOW.pyramid = {
    steps: [
      { t: 'A brick is the two bricks under it, added.', pic: got => pyr([[brick(got.length ? 8 : '?', 'x', got.length ? 'good' : 'hot')], [brick(3, 'x'), brick(5, 'x')]]) + pickOne([['2', 2], ['8', 8], ['15', 15]]), ask: 'Which number is on top?', ok: ['8'], yes: '3 + 5 = 8.', no: 'Add the two bricks under it: 3 + 5.' },
      { t: 'Is a brick below missing? Take away.', p: '4 and something make 9.', pic: got => pyr([[brick(9, 'x')], [brick(4, 'x'), brick(got.length ? 5 : '?', 'x', got.length ? 'good' : 'hot')]]) + pickOne([['5', 5], ['9', 9], ['13', 13]]), ask: 'Which number is missing?', ok: ['5'], yes: '9 − 4 = 5.', no: 'Work it out: 9 − 4.' },
      { t: 'Start where you know two of the three.', pic: got => pyr([[brick('?', 't')], [brick(7, 'x'), brick(got.length ? 6 : '?', 'm', got.length ? 'good' : '')], [brick(3, 'x'), brick(4, 'x'), brick(2, 'x')]]), ask: `Which empty brick can you work out now? ${Tap} it.`, ok: ['m'], yes: '4 + 2 = 6. After that the top is 7 + 6 = 13.', no: k => k === 't' ? 'Not yet. You know only one of the two bricks under it.' : `${Tap} a brick with a question mark.` },
    ],
    know: [tx('Click a brick and type its number. Tab or the arrows go to the next one.', 'Tap a brick and type its number.'), 'It is solved the moment every brick is right.'],
  };
  HOW.closest = {
    steps: [
      { t: 'You do not need the exact answer.', p: 'Round the numbers first. Then it is easy.', pic: () => row(col(card('49 × 21'), 'hard'), to, col(card('50 × 20'), 'easy'), to, col(card('1000', 'good'), 'close enough')) },
      { t: 'Your turn. Round first.', p: '31 is about 30, and 19 is about 20.', pic: () => sum('31 × 19') + pickOne([['450', 450], ['600', 600], ['900', 900]]), ask: 'Which number is the closest?', ok: ['600'], yes: '30 × 20 = 600. The exact answer is 589.', no: 'Work out 30 × 20.' },
    ],
    know: ['Be fast. You do not have to be exact.', 'A wrong pick costs 3 seconds.'],
  };
  const sh = i => shapeIc(i, 40), shp = (l, r, cls = '') => `<div class="hshp ${cls}">${l} <em>=</em> <b>${r}</b></div>`;
  HOW.symbols = {
    steps: [
      { t: 'Every shape hides a number.', p: 'The same shape is always the same number.', pic: got => shp(`${sh(0)} + ${sh(0)}`, 8) + shp(sh(0), got.length ? 4 : '?', 'ask') + pickOne([['2', 2], ['4', 4], ['8', 8]]), ask: 'Two circles make 8. What is one circle?', ok: ['4'], yes: '4 + 4 = 8.', no: 'Both circles are the same number. Half of 8.' },
      { t: 'Use what you know in the next row.', p: 'The circle is 4.', pic: got => shp(`${sh(0)} + ${sh(1)}`, 9) + shp(sh(1), got.length ? 5 : '?', 'ask') + pickOne([['4', 4], ['5', 5], ['9', 9]]), ask: 'So what is the square?', ok: ['5'], yes: '4 + 5 = 9.', no: 'Put 4 in for the circle: 4 + ? = 9.' },
      { t: 'The last row is the question.', p: 'The circle is 4 and the square is 5.', pic: got => shp(`${sh(1)} + ${sh(0)}`, got.length ? 9 : '?', 'ask') + shp(`${sh(1)} + ${sh(1)}`, got.length > 1 ? 10 : '?', 'ask') + pickOne([['8', 8], ['9', 9], ['10', 10]]), ask: 'Answer the first one, then the second one.', ok: ['9', '10'], order: true, yes: '5 + 4 = 9, and 5 + 5 = 10.', no: 'Put the numbers in: the square is 5, the circle is 4.' },
    ],
    know: ['Start with the row that has only one unknown shape.', 'A wrong answer costs 5 seconds. Then you see what every shape was.'],
  };
  /* Cages: a 3 × 3 board, solved it is 1 2 3 / 2 3 1 / 3 1 2 */
  const CG = { cages: [{ l: '3+', c: [0, 1] }, { l: '3', c: [2] }, { l: '5+', c: [3, 6] }, { l: '4+', c: [4, 5] }, { l: '3+', c: [7, 8] }], sol: [1, 2, 3, 2, 3, 1, 3, 1, 2] };
  const cages = (vals, hot = [], good = []) => {
    const own = i => CG.cages.findIndex(c => c.c.includes(i));
    return board(3, seqTo(9).map(i => b('sq', `${CG.cages[own(i)].c[0] === i ? `<small>${CG.cages[own(i)].l}</small>` : ''}${vals[i] || ''}`, `cg ${i % 3 && own(i - 1) !== own(i) ? 'el' : ''} ${i > 2 && own(i - 3) !== own(i) ? 'et' : ''} ${hot.includes(i) ? 'hot' : ''} ${good.includes(i) ? 'good' : ''}`)), 'frame', 72);
  };
  HOW.cages = {
    CG,
    steps: [
      { t: 'Fill the board with 1, 2 and 3.', p: 'No number twice in a row, and no number twice in a column.', pic: () => board(3, CG.sol.map((v, i) => b(i, v, 'cg')), 'frame', 72) },
      { t: 'The thick lines make cages.', p: '“5+” means: the numbers in this cage make 5 together.', pic: got => cages([0, 0, 3, 2, 0, 0, got.length ? 3 : 0], got.length ? [] : [6], got.length ? [6] : []) + pickOne([['1', 1], ['2', 2], ['3', 3]]), ask: 'One square is 2. Which number goes into the marked one?', ok: ['3'], yes: '2 + 3 = 5.', no: 'The two squares must make 5 together.' },
      { t: 'Now use both rules.', p: '“3+” in two squares can only be 1 and 2.', pic: got => cages([got.length ? 1 : 0, 0, 3, 2, 0, 0, 3], got.length ? [] : [0], got.length ? [0] : []) + pickOne([['1', 1], ['2', 2], ['3', 3]]), ask: 'Which one goes into the marked square?', ok: ['1'], yes: 'There is already a 2 in this column, so it is 1.', no: k => k === '2' ? 'There is already a 2 in this column.' : '3 is too much for this cage.' },
    ],
    know: ['A cage with just one square tells you its number.', '“2−” means: the big one minus the small one is 2. “2÷” works the same way.', 'A number that cannot be there turns red.'],
  };
  const DIRS = { left: 0, up: 1, right: 2, down: 3 };
  const merge = (g, got) => { const d = got[0], r = d ? mergeMove(g, 3, DIRS[d]).grid : g; return board(3, r.map((v, i) => `<i class="hc mg v${v}">${v || ''}</i>`), 'frame gap', 66) + `<div class="hdir">${['left', 'up', 'down', 'right'].map(k => b(k, `<span class="d-${k}">${icon('right', 22)}</span>`, 'op')).join('')}</div>`; };
  HOW.merge = {
    FULL: [2, 4, 2, 8, 16, 4, 2, 8, 2],
    steps: [
      { t: 'All tiles slide together.', p: 'Two tiles with the same number become one.', pic: got => merge([0, 0, 0, 2, 0, 2, 0, 0, 0], got), ask: 'Which way do the two 2s meet?', any: ['right', 'left'], yes: '2 + 2 = 4. You get 4 points.', no: 'That way they never meet.' },
      { t: 'Now make an 8.', pic: got => merge([0, 4, 0, 0, 0, 0, 0, 4, 2], got), ask: 'Which way do the two 4s meet?', any: ['up', 'down'], yes: '4 + 4 = 8. All the other tiles move too.', no: 'That way they never meet.' },
      { t: 'After every move a new tile appears.', p: 'Is the board full, and nothing can move? Then the game is over.', pic: () => board(3, HOW.merge.FULL.map(v => `<i class="hc mg v${v}">${v}</i>`), 'frame gap', 66) },
    ],
    know: [tx('Use the arrow keys, or drag with the mouse.', 'Swipe up, down, left or right.'), 'Keep your biggest tile in a corner. That makes it much easier.', 'You can take back a move 3 times. There is no clock.'],
  };
  HOW.climb = {
    steps: [
      { t: 'Every right answer takes you up.', p: 'A fast one takes you up twice.', pic: () => row(col(card(icon('check', 30), 'good'), 'right:<br>1 step up'), col(card(icon('bolt', 30, true), 'good'), 'right and fast:<br>2 steps up'), col(card(icon('heart', 30, true), 'bad'), 'wrong:<br>1 life less')) },
      { t: 'Every question has its own clock.', p: 'The bar at the top shows it. The questions get harder the higher you are.', pic: got => `<div class="hbar"><i></i></div>` + sum(`6 × 7 = ${q(got.length ? 42 : null, true)}`) + pickOne([['36', 36], ['42', 42], ['48', 48]]), ask: 'Take your first step.', ok: ['42'], yes: 'One step up!', no: '5 × 7 is 35, and 7 more.' },
    ],
    know: ['Three mistakes and the climb is over.', 'Your score is how many steps you climbed.'],
  };
  HOW.cubes = {
    steps: [
      { t: 'Count the cubes. No cube floats.', p: 'Under the high cube there is one more, even if you see only a part of it.', pic: () => cubeSVG([[2, 1], [1, 0]], 2, 170) + pickOne([['3', 3], ['4', 4], ['5', 5]]), ask: 'How many cubes are there?', ok: ['4'], yes: '3 on the floor and 1 on top.', no: 'Count the floor first: 3. Then what stands on top.' },
      { t: 'Count floor by floor.', p: 'First all the towers, then the ones that are 2 high.', pic: () => cubeSVG([[2, 2], [2, 1]], 2, 170) + pickOne([['6', 6], ['7', 7], ['8', 8]]), ask: 'How many cubes are there?', ok: ['7'], yes: '4 on the floor and 3 on top of them.', no: '4 towers stand on the floor. How many of them are 2 high?' },
    ],
    know: ['Or count tower by tower: 2 + 2 + 2 + 1.', 'A wrong answer costs 4 seconds.'],
  };
  /* Number Cross */
  const crs = (cells, tiles, got, w) => `<div class="hcrs" style="--w:${w}">${cells.map(c => c === '' ? '<i></i>' : c === '?' ? num(got.length ? got[0] : '', got.length ? 'right' : 'ask') : /^\d/.test(c) ? num(c) : `<i>${c}</i>`).join('')}</div><div class="hr tls">${tiles.map(t => b(t, t, `ho1 ${has(got, t) ? 'gone' : ''}`)).join('')}</div>`;
  HOW.cross = {
    steps: [
      { t: 'Every row is a sum.', pic: got => crs(['4', '+', '?', '=', '9'], ['3', '5', '7'], got, 5), ask: `${Tap} the tile that fits.`, ok: ['5'], yes: '4 + 5 = 9.', no: k => `4 + ${k} is ${4 + +k}, not 9.` },
      { t: 'Every column is a sum too.', p: 'This square belongs to both. Read down: ? + 2 = 6.', pic: got => crs(['3', '+', '?', '=', '7', '', '', '+', '', '', '', '', '2', '', '', '', '', '=', '', '', '', '', '6', '', ''], ['2', '4', '6'], got, 5), ask: 'Which tile fits both ways?', ok: ['4'], yes: '3 + 4 = 7, and 4 + 2 = 6.', no: k => `3 + ${k} is ${3 + +k}, not 7.` },
    ],
    know: [`${Tap} an empty square, then a tile. Each tile is used once.`, `${Tap} a tile on the board to take it back.`, 'Start with a sum that has only one empty square.'],
  };

  /* ==================== memory ==================== */
  const dots = (n, at) => `<div class="hdots">${seqTo(n).map(i => `<i class="${i < at ? 'on' : i === at ? 'now' : ''}"></i>`).join('')}</div>`;
  HOW.chain = {
    steps: [
      { t: 'You see a number. Keep it in your head.', p: 'In the game it is gone after a moment.', pic: () => dots(3, 0) + card('<small>Start with</small>7', 'huge') },
      { t: 'Then the steps come, one after another.', p: '7 + 5. Now you have 12 in your head.', pic: () => dots(3, 1) + card('+ 5', 'huge') },
      { t: 'The last step.', p: 'Take the 12 from before.', pic: got => dots(3, got.length ? 3 : 2) + card(got.length ? '= 24' : '× 2', 'huge') + pickOne([['14', 14], ['19', 19], ['24', 24]]), ask: 'Which number do you have now?', ok: ['24'], yes: '7 + 5 = 12, and 12 × 2 = 24.', no: 'You had 12. Now double it.' },
    ],
    know: ['Do every step at once. Do not try to remember all the steps.', 'After a right answer the next chain is one step longer.', 'One game has 8 chains, and you have 3 lives.'],
  };
  HOW.memory = {
    steps: [
      { t: 'A number shows for a moment.', p: 'Say it in your head: four, eight, two. Then press Next.', pic: () => card('482', 'huge') },
      { t: 'Now it is gone.', pic: got => card(got.length ? '482' : '• • •', 'huge' + (got.length ? ' good' : '')) + pickOne([['428', 428], ['482', 482], ['842', 842]]), ask: 'Which number was it?', ok: ['482'], yes: 'Right. In the game you type it.', no: 'Close. Press Back to look once more.' },
    ],
    know: ['Every right answer adds one more digit.', 'You have 3 lives. Your score is the longest number you remembered.', 'On Extra Hard you type it backwards.'],
  };
  const flash = (n, on, cls = 'lit', size = 72, key = true) => board(n, seqTo(n * n).map(i => key ? b(i, '', on.includes(i) ? cls : '') : `<i class="hc ${on.includes(i) ? cls : ''}"></i>`), 'gap', size);
  HOW.grid = {
    steps: [
      { t: 'Some squares light up.', p: 'Remember where they are. Then press Next.', pic: () => flash(3, [1, 6, 8]) },
      { t: 'Now they are dark again.', pic: got => flash(3, got.map(Number), 'good'), ask: `${Tap} the 3 squares that were lit.`, ok: ['1', '6', '8'], yes: 'All three!', no: 'That one was dark. Press Back to look once more.' },
    ],
    know: ['Every time you are right, one more square lights up.', 'You have 3 lives.', `On Extra Hard they light up one by one. ${Tap} them in the same order.`],
  };
  const pcard = (i, pic, cls = '') => b(i, pic ? `<span style="color:${pic[1]}">${icon(pic[0], 34, true)}</span>` : '', `pc ${pic ? 'up' : ''} ${cls}`), STAR = ['star', C.gold], HEART = ['heart', C.pink];
  HOW.pairs = {
    steps: [
      { t: 'Turn two cards.', p: 'A star and a heart are not a pair. They turn back, so remember where they are.', pic: () => board(3, seqTo(6).map(i => pcard(i, i === 0 ? STAR : i === 4 ? HEART : null)), 'gap', 80, 2) },
      { t: 'Next try. You turn a card, and it is a star.', pic: got => board(3, seqTo(6).map(i => pcard(i, i === 2 || (i === 0 && got.length) ? STAR : null, got.length && (i === 0 || i === 2) ? 'good' : '')), 'gap', 80, 2), ask: `Where was the other star? ${Tap} it.`, ok: ['0'], yes: 'A pair! It stays open.', no: k => k === '4' ? 'That was the heart.' : k === '2' ? 'That is the star you just turned. Find the other one.' : 'You have not seen this one yet.' },
    ],
    know: ['Find all the pairs. A card you could have known costs points.', 'The first look at a card is always free.', 'On Hard, a sum and its answer are a pair, like 6 × 7 and 42.'],
  };
  HOW.echo = {
    steps: [
      { t: 'Squares light up, one after another.', p: 'Remember where this one is. Then press Next.', pic: () => flash(3, [2], 'lit', 64, false) },
      { t: 'Here is the next one.', pic: () => flash(3, [6], 'lit', 64, false) + yesNo('Another place', 'Same place'), ask: 'Is it in the same place as the one before?', ok: ['no'], yes: 'Right. In the game you do nothing then. Just wait.', no: 'The one before was at the top right.' },
      { t: 'And the next one.', pic: () => flash(3, [6], 'lit', 64, false) + yesNo('Another place', 'Same place'), ask: 'Is it in the same place as the one before?', ok: ['yes'], yes: `Right! Now you ${tx('press Space or the button', 'tap the button')}.`, no: 'Look again. The one before was at the bottom left too.' },
      { t: 'On Medium you compare with 2 steps ago.', p: 'Number 3 is the same as number 1. So you say “same”.', pic: () => row(col(flash(3, [2], 'good', 26, false), '1'), col(flash(3, [4], 'lit', 26, false), '2'), col(flash(3, [2], 'good', 26, false), '3')) },
    ],
    know: ['Do nothing when it is another place.', 'A wrong tap costs points, so tap only when you are sure.', 'This one is hard for everybody. Do not worry about misses.'],
  };
  const pic3 = (l, got, good) => board(l.length > 3 ? 2 : l.length, l.map(([k, c]) => b(k, `<span style="color:${c}">${icon(k, 40, true)}</span>`, got.includes(k) && k === good ? 'good' : '')), 'gap', 84, l.length > 3 ? 2 : 1);
  HOW.fresh = {
    steps: [
      { t: 'Look at these pictures and remember them.', p: 'Then press Next.', pic: () => pic3([['heart', C.pink], ['sun', C.gold]], [], '') },
      { t: 'One picture is new.', pic: got => pic3([['sun', C.gold], ['flag', C.blue], ['heart', C.pink]], got, 'flag'), ask: `${Tap} the one you have not seen.`, ok: ['flag'], yes: 'The flag was new. From now on it is an old one.', no: 'You have seen that one already.' },
      { t: 'And again: one is new.', pic: got => pic3([['heart', C.pink], ['flag', C.blue], ['moon', C.purple], ['sun', C.gold]], got, 'moon'), ask: `${Tap} the new one.`, ok: ['moon'], yes: 'The moon. So there is always one more to remember.', no: 'You have seen that one already.' },
    ],
    know: ['There is no clock. Take your time.', 'You have 3 lives.', 'On Hard the pictures look very much alike.'],
  };

  /* ==================== focus ==================== */
  const word = (t, c) => `<div class="hword" style="color:${c}">${t}</div>`, cols = l => pickOne(l.map(i => [COLORS[i].name, COLORS[i].name]), 'four');
  HOW.trap = {
    steps: [
      { t: 'The word says one color. The paint is another.', p: 'Read it, then look at the color of the letters.', pic: () => word('GREEN', COLORS[1].c) + yesNo(), ask: 'Is this word written in its own color?', ok: ['no'], yes: 'Right. It says green, but the letters are blue.', no: 'It says green. Are the letters green?' },
      { t: 'On Medium you pick the paint.', pic: () => word('YELLOW', COLORS[0].c) + cols([0, 1, 2, 3]), ask: 'Which color is the <b>paint</b>?', ok: ['Red'], yes: 'The letters are red. The word itself does not matter.', no: 'Do not read the word. Look only at the color of the letters.' },
      { t: 'On Hard the question changes.', p: 'So read the question first.', pic: () => word('BLUE', COLORS[2].c) + cols([0, 1, 2, 3]), ask: 'Which color does the <b>word</b> say?', ok: ['Blue'], yes: 'This time the word counts, not the paint.', no: 'This time the question is what the word says.' },
    ],
    know: ['You have 60 seconds.', 'A wrong answer costs 3 seconds.'],
  };
  const SP = [[0, 0], [0, 1], [0, 2], [1, 2]], SP2 = [[1, 0], [1, 1], [0, 1], [1, 2], [2, 2]];
  HOW.spin = {
    SP, SP2,
    steps: [
      { t: 'Turn the shape in your head.', p: 'Turned is still the same shape. Mirrored is not.', pic: () => row(col(`<div class="hsh">${shSVG(SP, 92)}</div>`, 'the shape'), to, col(`<div class="hsh good">${shSVG(shTurn(SP, 1), 92)}</div>`, 'the same,<br>only turned'), col(`<div class="hsh bad">${shSVG(shTurn(shFlip(SP), 1), 92)}</div>`, 'mirrored:<br>not the same')) },
      { t: 'Your turn.', p: 'Pick one corner of the shape and follow it while you turn.', pic: () => `<div class="hsh">${shSVG(SP2, 104)}</div><div class="hr">${b('a', shSVG(shTurn(shFlip(SP2), 1), 88), 'hsh')}${b('b', shSVG(shTurn(SP2, 3), 88), 'hsh')}</div>`, ask: 'Which one is this shape, only turned?', ok: ['b'], yes: 'Right. The other one is its mirror image.', no: 'That one is mirrored. However you turn it, it never fits.' },
    ],
    know: ['Only one is right. The others are mirrored or different.', 'A wrong pick costs 4 seconds.'],
  };
  const HUNT = [5, 2, 8, 1, 9, 4, 7, 3, 6];
  HOW.hunt = {
    steps: [
      { t: 'Find the numbers in order.', pic: got => `<div class="hfind">Find <b>${Math.min(got.length + 1, 5)}</b></div>` + board(3, HUNT.map(v => b(v, v, `hu ${has(got, String(v)) ? 'dim' : ''}`)), 'gap', 74), ask: `${Tap} 1, then 2, then 3, then 4.`, ok: ['1', '2', '3', '4'], order: true, yes: 'Just like that. In the game you go on to the last number.', no: (k, got) => `Now you look for ${got.length + 1}.` },
    ],
    know: ['Look at the middle of the board and use the corners of your eyes.', 'A wrong tap adds 1 second.', 'Your score: how many numbers you would find in a minute.'],
  };
  /* Keep Track: where the balls start, pass by and stop */
  const BALLS = [[[24, 28], [48, 60], [72, 70]], [[70, 22], [40, 26], [20, 34]], [[46, 50], [70, 40], [52, 18]], [[78, 62], [60, 84], [30, 74]], [[24, 76], [18, 50], [84, 36]]];
  const balls = (at, cls, go) => `<div class="hfield">${BALLS.map((l, i) => { const [x, y] = l[at]; return b(i, '', `hball ${cls(i)} ${go ? 'go' : ''}`, `left:${x}%;top:${y}%;--a:${l[0][0]}%;--b:${l[0][1]}%;--c:${l[1][0]}%;--d:${l[1][1]}%`); }).join('')}</div>`;
  HOW.track = {
    steps: [
      { t: 'Two balls light up.', p: 'Remember them. Press Next, and then watch them move.', pic: () => balls(0, i => i === 0 || i === 3 ? 'gold' : '') },
      { t: 'Now they all look the same.', p: 'Do not lose your two.', wait: 3300, pic: (got, first) => balls(2, i => has(got, String(i)) ? 'good' : '', first), ask: 'Which two were lit?', ok: ['0', '3'], yes: 'You did not lose them!', no: 'Not that one. Press Back to watch once more.' },
    ],
    know: ['Look at the middle and keep all of them in the corner of your eye.', 'It gets faster with every round.', 'You have 3 lives.'],
  };
  const sw = (c, v, text) => `<div class="hsw" style="--c:${c}"><b>${v}</b>${text ? `<small>${text}</small>` : ''}</div>`;
  HOW.switch = {
    steps: [
      { t: 'The color of the card is the question.', p: 'Blue asks: is the number even? Even is 2, 4, 6, 8…', pic: () => sw(SWITCH_RULES[0].c, 8, 'Is it even?') + yesNo(), ask: 'Is it even?', ok: ['yes'], yes: '8 is even.', no: '2, 4, 6, 8 are even.' },
      { t: 'Orange asks something else.', p: 'Is the number more than 5?', pic: () => sw(SWITCH_RULES[1].c, 4, 'More than 5?') + yesNo(), ask: 'Is it more than 5?', ok: ['no'], yes: '4 is less than 5.', no: 'It is even, but orange does not ask that.' },
      { t: 'Look at the color first, then at the number.', p: 'From Medium on, the question is not on the card. Blue still asks: is it even?', pic: () => sw(SWITCH_RULES[0].c, 7, '') + yesNo(), ask: 'What do you answer now?', ok: ['no'], yes: 'Blue asks for even, and 7 is not even.', no: 'It is more than 5, but blue asks: is it even?' },
    ],
    know: [tx('You can also press ← for no and → for yes.', 'Tap No or Yes.'), 'The color keeps changing. You have 60 seconds.', 'A wrong answer costs 3 seconds.'],
  };
  const arrs = (l, c) => `<div class="harr">${l.map(k => arrowSVG(k, c)).join('')}</div>`, ways = pickOne([['left', arrowSVG(3, 'currentColor')], ['right', arrowSVG(1, 'currentColor')]], 'arr');
  HOW.arrows = {
    steps: [
      { t: 'Look only at the arrow in the middle.', p: 'The others try to trick you.', pic: () => arrs([3, 3, 1, 3, 3], ARROW_RULES[0].c) + ways, ask: 'Which way does the middle one point?', ok: ['right'], yes: 'Right! The others do not count.', no: 'That is where the others point. Look at the middle one.' },
      { t: 'On Hard, a red arrow means: the other way.', pic: () => arrs([3, 3, 3, 3, 3], ARROW_RULES[1].c) + ways, ask: 'It points left, and it is red. Which way do you answer?', ok: ['right'], yes: 'Red turns it around.', no: 'It is red. So answer the other way.' },
    ],
    know: [tx('You can also press the arrow keys.', 'You can also swipe that way.'), 'On Extra Hard, yellow means one turn to the right.', 'A wrong answer costs 2 seconds.'],
  };
})();
