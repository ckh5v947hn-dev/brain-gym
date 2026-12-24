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
  /* the three games of version 3.0 */
  HOW.odd = {
    steps: [
      { t: 'Three numbers have something in common. One does not.', p: 'Look: are they even or odd?', pic: () => pickOne([['4', 4], ['10', 10], ['7', 7], ['16', 16]]), ask: `${Tap} the number that does not fit.`, ok: ['7'], yes: '4, 10 and 16 are even. 7 is odd.', no: 'Three of them are even. Which one is odd?' },
      { t: 'Often it is a times table.', p: 'Three of these are in the same table.', pic: () => pickOne([['21', 21], ['35', 35], ['40', 40], ['14', 14]]), ask: `${Tap} the number that does not fit.`, ok: ['40'], yes: '14, 21 and 35 are in the 7 times table. 40 is not.', no: '14 is 2 × 7. Which others are in the 7 times table?' },
    ],
    know: ['Later come last digits, square numbers, primes and digit sums.', 'There is always just one answer.', 'A wrong answer costs 4 seconds.'],
  };
  const deal = (k, n, thing, p, got, each) => b(k, `${n} ${thing}<small>${p}${got.length ? ` · ${each} each` : ''}</small>`);
  HOW.deal = {
    steps: [
      { t: 'Two offers. Which one is cheaper for one piece?', p: 'Divide the price by the number of pieces.', pic: got => `<div class="hcmp hdeal">${deal('a', 2, 'pens', '$6', got, '$3')}<span>or</span>${deal('b', 3, 'pens', '$12', got, '$4')}</div>`, ask: `${Tap} the better deal.`, ok: ['a'], yes: '$6 ÷ 2 is $3 each. $12 ÷ 3 is $4 each.', no: 'One pen costs $3 there, and $4 here.' },
      { t: 'The big pack is not always cheaper.', p: 'Or make the packs the same size: 2 packs of 3 are 6 eggs for $8.', pic: got => `<div class="hcmp hdeal">${deal('a', 3, 'eggs', '$4', got, '$1.33')}<span>or</span>${deal('b', 6, 'eggs', '$9', got, '$1.50')}</div>`, ask: `${Tap} the better deal.`, ok: ['a'], yes: 'Two small packs are 6 eggs for $8. That beats $9.', no: 'Two of the small packs give 6 eggs for $8.' },
    ],
    know: [tx('You can also press ← and → on the keyboard.', 'Tap the left or the right offer.'), 'It is the same in a real shop. Look at the price for one.', 'A wrong pick costs 4 seconds.'],
  };
  HOW.machine = {
    steps: [
      { t: 'A number goes in, another comes out.', p: 'The machine always does the same thing. Here it adds 4.', pic: got => machineHTML([[2, 6], [5, 9], [7, 11]], 10, got.length ? got[0] : '?') + pickOne([['13', 13], ['14', 14], ['15', 15]]), ask: 'What comes out when 10 goes in?', ok: ['14'], yes: 'It adds 4 every time: 10 + 4 = 14.', no: '2 became 6 and 5 became 9. That is 4 more each time.' },
      { t: 'Some machines do two things.', p: 'Look how fast the numbers grow: 1 more in, 3 more out. So it is × 3, and then a bit more.', pic: got => machineHTML([[2, 7], [3, 10], [5, 16]], 4, got.length ? got[0] : '?') + pickOne([['12', 12], ['13', 13], ['14', 14]]), ask: 'What comes out when 4 goes in?', ok: ['13'], yes: 'It does × 3, then + 1: 4 × 3 + 1 = 13.', no: 'It does × 3, then + 1. Try it with 2: 2 × 3 + 1 = 7.' },
    ],
    know: ['First look at how much the output grows when the input grows by 1.', 'On Hard, some machines multiply the number by itself.', 'A wrong answer costs 5 seconds.'],
  };
  const chg = (bill, pay) => `<div class="chg"><div><small>The bill</small><b>${bill}</b></div><i>${icon('right', 20)}</i><div class="pay"><small>You pay with</small><b>${pay}</b></div></div>`;
  HOW.change = {
    steps: [
      { t: 'You pay. How much do you get back?', p: 'Do not take away. Count up from the bill to what you paid.', pic: () => chg('$7', '$10') + pickOne([[2, '$2'], [3, '$3'], [4, '$4']]), ask: `${Tap} the right change.`, ok: ['3'], yes: 'From 7 up to 10 is 3. You get $3 back.', no: 'Count up from 7: 8, 9, 10. That is $3.' },
      { t: 'With cents: first fill up to the next dollar.', p: '$13.65 needs 35 cents to make $14. From $14 to $20 is $6 more.', pic: () => chg('$13.65', '$20') + pickOne([[635, '$6.35'], [735, '$7.35'], [645, '$6.45']]), ask: `${Tap} the right change.`, ok: ['635'], yes: '35 cents and $6 make $6.35.', no: 'First 35 cents up to $14. Then $6 up to $20. Together $6.35.' },
    ],
    know: ['The most common slip is one dollar too much: $20 − $13.65 is not $7.35.', 'On Extra Hard you pay with $50 or $100 and every cent counts.', 'A wrong answer costs 4 seconds.'],
  };
  const clk = (t, j) => `<div class="clk"><b>${t}</b><span>${j}</span></div>`;
  HOW.clock = {
    steps: [
      { t: 'What time is it later?', p: 'Add the hours first. Then the minutes.', pic: () => clk('9:30', '+ 2 h 30 min') + pickOne([[1, '11:30'], [2, '12:00'], [3, '12:30']]), ask: `${Tap} the right time.`, ok: ['2'], yes: '9:30 + 2 h = 11:30. Then 30 min more: 12:00.', no: '9:30 + 2 h = 11:30. Then 30 min more makes 12:00.' },
      { t: 'When the minutes go over the hour, stop at the full hour.', p: 'From 7:45 it is 15 min to 8:00. Of the 40 min, 25 are left.', pic: () => clk('7:45', '+ 40 min') + pickOne([[1, '8:15'], [2, '8:25'], [3, '8:35']]), ask: `${Tap} the right time.`, ok: ['2'], yes: '15 min to 8:00, then 25 more: 8:25.', no: '15 min makes 8:00. Then 25 min are left: 8:25.' },
    ],
    know: ['An hour has 60 minutes, not 100. That is what makes it tricky.', 'The times use the 24 hour clock: 15:00 is 3 in the afternoon.', 'On Extra Hard you are also asked how long it is from one time to another.'],
  };
  const turn = (from, list) => `<div class="trn"><span class="trn-s">You face <b>${from}</b></span>${list.map(t => `<span class="trn-t">${icon(WAY_TURNS[t][2], 17)}${WAY_TURNS[t][1]}</span>`).join('')}</div>`;
  HOW.way = {
    steps: [
      { t: 'You face North and turn. Where do you face now?', p: 'Think of a map: North is up, East is right, South is down, West is left.', pic: () => turn('North', ['r']) + pickOne([['w', 'West'], ['e', 'East'], ['s', 'South']]), ask: `${Tap} where you face after the turn.`, ok: ['e'], yes: 'Right of North is East.', no: 'North is up on the map. One turn to the right is East.' },
      { t: 'Do the turns one after another.', p: 'Turn around means: now you look the other way.', pic: () => turn('North', ['b', 'r']) + pickOne([['w', 'West'], ['e', 'East'], ['s', 'South']]), ask: `${Tap} where you face at the end.`, ok: ['w'], yes: 'North, then East, then the other way: West.', no: 'Right of North is East. Turn around: West.' },
    ],
    know: ['Right and then left takes you back to where you looked before.', 'Careful when you face South: your right is then West.', 'On the keyboard: the arrow keys. Up is North.'],
  };
  HOW.balance = {
    steps: [
      { t: 'The shapes have weights. A triangle weighs as much as two circles.', p: 'The line at the top tells you what you know.', pic: () => balFacts([['t', ['c', 'c']]]) + balHTML(['t'], ['c']) + pickOne([['l', 'Left'], ['m', 'Same'], ['r', 'Right']]), ask: `Which side is heavier? ${Tap} it.`, ok: ['l'], yes: 'A triangle is two circles. Two circles are more than one.', no: 'The triangle on the left weighs as much as two circles. On the right is only one.' },
      { t: 'Count both sides in circles.', p: 'Left: a triangle and a circle. That is 2 + 1 = 3 circles.', pic: () => balFacts([['t', ['c', 'c']]]) + balHTML(['t', 'c'], ['c', 'c', 'c']) + pickOne([['l', 'Left'], ['m', 'Same'], ['r', 'Right']]), ask: `Which side is heavier? ${Tap} it.`, ok: ['m'], yes: '3 circles on each side. The scales stay level.', no: 'Left is 2 + 1 = 3 circles. Right is 3 circles too.' },
    ],
    know: ['Tip: take away what lies on both sides. Then compare the rest.', 'From Hard on there are squares, and what a square weighs is given in triangles.', 'A wrong answer costs 4 seconds.'],
  };
  const rule = t => `<div class="rain-rule">${t}</div>`;
  HOW.rain = {
    steps: [
      { t: 'Numbers fall down. Tap the ones that fit the rule.', p: 'The rule stands at the top.', pic: () => rule('Tap what is <b>even</b>') + pickOne([[7, '7'], [12, '12'], [9, '9']]), ask: `${Tap} the number that fits.`, ok: ['12'], yes: '12 is even. 7 and 9 are odd: let them fall.', no: 'Even numbers end in 0, 2, 4, 6 or 8.' },
      { t: 'Let the others fall. A wrong tap costs a heart.', p: 'A right number that reaches the ground costs a heart too.', pic: () => rule('Tap what is <b>in the 5 times table</b>') + pickOne([[21, '21'], [34, '34'], [35, '35']]), ask: `${Tap} the number that fits.`, ok: ['35'], yes: '35 is 5 × 7. The other two are not in the table.', no: 'Numbers in the 5 times table end in 0 or 5.' },
    ],
    know: ['You have 3 hearts and 90 seconds. It slowly gets faster.', 'The rule changes when the sky is empty. Watch the top line.', 'From Hard on, small sums fall. Tap the ones that make the number.', 'On the keyboard: 1, 2, 3 and 4 tap the lowest number of each column.'],
  };
  const shopDemo = [{ n: 'milk', p: 3 }, { n: 'eggs', p: 5 }, { n: 'tea', p: 2 }];
  HOW.shop = {
    steps: [
      { t: 'You see a list with prices. Remember them.', p: 'After a few seconds the prices hide by themselves.', pic: () => shopPaper(shopDemo, 'List 1 of 4', true) + pickOne([['milk', 'Milk'], ['eggs', 'Eggs'], ['tea', 'Tea']]), ask: `${Tap} the thing that costs the most.`, ok: ['eggs'], yes: 'Eggs, $5. Finding the biggest and the smallest price helps you remember the list.', no: 'Look at the prices on the right: $3, $5 and $2.' },
      { t: 'Now answer from memory.', p: 'Milk, eggs, tea. What was next to the eggs?', pic: () => shopPaper(shopDemo, 'List 1 of 4', false) + `<div class="shop-q">What did the eggs cost?</div>` + pickOne([['2', '$2'], ['3', '$3'], ['5', '$5']]), ask: `${Tap} the price of the eggs.`, ok: ['5'], yes: 'Right, $5. After a mistake the game shows you the price again.', no: 'It was milk $3, eggs $5, tea $2.' },
    ],
    know: ['One round is 4 lists with 3 questions each. The questions have no clock.', 'A tip: say the list in your head like a little song. "Milk three, eggs five, tea two."', 'From Medium on you add prices. From Hard on you also work out the change.', 'On the keyboard: 1 to 4 pick an answer, Enter hides the prices early.'],
  };
  const dc = l => `<div class="dice still">${l.map(([v, red]) => dieHTML({ v, red })).join('')}</div>`;
  HOW.dice = {
    steps: [
      { t: 'Add the dots of all dice.', p: 'In the game the dots hide after about two seconds. So look first, then add.', pic: () => dc([[4], [2], [5]]) + pickOne([['10', '10'], ['11', '11'], ['12', '12']]), ask: `${Tap} the total.`, ok: ['11'], yes: '4 + 2 + 5 = 11.', no: 'Count the dots: 4, 2 and 5.' },
      { t: 'From Hard on: red dice are taken away.', p: 'Add the white dice first. Then take the red one away.', pic: () => dc([[6], [3], [2, 1]]) + pickOne([['7', '7'], ['9', '9'], ['11', '11']]), ask: `${Tap} the total.`, ok: ['7'], yes: '6 + 3 = 9. Take away the red 2: that makes 7.', no: 'White: 6 + 3 = 9. Now take the red 2 away.' },
    ],
    know: ['A tip: look for two dice that make 10, or for the same number twice.', 'You can answer while the dots still show. Fast eyes win time.', 'A wrong answer costs 3 seconds, and the dots come back so you can check.', 'On the keyboard: 1 to 4 pick an answer.'],
  };
  const nl = (q, marks) => `<div class="nlw still"><div class="nl-q">${q.t}</div>${nlineBar(q, marks.map(([l, at]) => `<i class="nl-m let" style="left:${at}%"><b>${l}</b></i>`).join(''))}</div>`;
  HOW.nline = {
    steps: [
      { t: 'Where on the line is the number?', p: 'The line goes from 0 to 100. The middle is 50.', pic: () => nl({ t: '75', ends: ['0', '100'], mid: '50', ticks: 10 }, [['A', 30], ['B', 55], ['C', 75]]) + pickOne([['a', 'A'], ['b', 'B'], ['c', 'C']]), ask: `${Tap} the letter that stands at 75.`, ok: ['c'], yes: '75 is halfway between 50 and 100. In the game you tap the line itself.', no: '75 is more than 50, and halfway to 100.' },
      { t: 'Find the middle first. Then halve again.', p: 'This line goes from 0 to 1000.', pic: () => nl({ t: '250', ends: ['0', '1000'], mid: '500', ticks: 10 }, [['A', 25], ['B', 40], ['C', 65]]) + pickOne([['a', 'A'], ['b', 'B'], ['c', 'C']]), ask: `${Tap} the letter that stands at 250.`, ok: ['a'], yes: 'The middle is 500. Half of that is 250.', no: '250 is half of 500: halfway between the start and the middle.' },
    ],
    know: ['You do not have to hit it exactly. After your tap, the green part shows what counts.', 'A miss costs 3 seconds.', 'On Hard the numbers are fractions, decimals and percent on a line from 0 to 1.', 'On the keyboard: the arrow keys move a marker, Enter sets it.'],
  };
  const cw = (l, r = 5) => crowdHTML({ r, dots: l.map(([x, y, c]) => ({ x, y, c: c || 0 })) }, true);
  HOW.crowd = {
    steps: [
      { t: 'Dots show for a moment. About how many are there?', p: 'In the game they hide after about two seconds. That is too short to count them one by one. Look at the whole cloud and guess.',
        pic: () => cw([[22, 20], [48, 34], [30, 62], [62, 84], [78, 22], [96, 58], [118, 30], [124, 88], [146, 60], [160, 22], [178, 80], [182, 44]]) + pickOne([['5', 'About 5'], ['12', 'About 12'], ['30', 'About 30']]),
        ask: `${Tap} the best guess.`, ok: ['12'], yes: 'Right, there are 12. You do not have to be exact: the answers are far apart.', no: 'Look again. 5 would be only a handful, and 30 would fill the box.' },
      { t: 'A trick: count a small group, then see how often it fits.', p: 'Here four dots stand close together on the left. About three such groups fit into the cloud.',
        pic: () => cw([[20, 22], [38, 30], [24, 46], [42, 52], [84, 20], [104, 34], [88, 58], [110, 70], [150, 28], [172, 40], [156, 66], [178, 84]]) + pickOne([['4', '4'], ['12', '12'], ['24', '24']]),
        ask: `${Tap} how many dots there are in all.`, ok: ['12'], yes: 'Three groups of 4 make 12. That is much faster than counting.', no: 'One group has 4 dots. There are three groups like it.' },
      { t: 'From Hard on: only the yellow dots count.', p: 'The blue ones are only there to distract you. Let your eyes pick out the yellow.',
        pic: () => cw([[22, 22], [50, 40, 1], [30, 70], [70, 86, 1], [80, 24, 1], [98, 56], [120, 28], [126, 86, 1], [148, 58, 1], [162, 22], [178, 82], [184, 46, 1]]) + pickOne([['6', '6'], ['9', '9'], ['12', '12']]),
        ask: `${Tap} how many yellow dots there are.`, ok: ['6'], yes: 'Right: 6 yellow ones. The 6 blue ones do not count.', no: '12 is all of them. Only half are yellow.' },
    ],
    know: ['You can answer while the dots still show. Fast eyes win time.', 'A wrong answer costs 3 seconds, and the dots come back so you can check.', 'It gets easier with practice: your eyes learn what 10, 20 and 40 look like.', 'On the keyboard: 1 to 4 pick an answer.'],
  };
  const mt = (v, t) => `<div class="mates still"><span class="mate on"><b>${v}</b></span><span class="mate-plus">+ ? = ${t}</span></div>`;
  HOW.partner = {
    steps: [
      { t: 'Tap two numbers that make the target together.', p: 'Here the target is 100, and 35 is picked already. Which number is its partner?', pic: () => mt(35, 100) + pickOne([['55', '55'], ['65', '65'], ['75', '75']]), ask: `${Tap} the partner of 35.`, ok: ['65'], yes: '35 + 65 = 100. In the game both tiles go away.', no: 'Add it up: the two must make exactly 100.' },
      { t: 'A fast way: first to the next ten, then to 100.', p: 'From 37 it is 3 to 40. From 40 it is 60 to 100. So the partner is 3 + 60.', pic: () => mt(37, 100) + pickOne([['53', '53'], ['63', '63'], ['73', '73']]), ask: `${Tap} the partner of 37.`, ok: ['63'], yes: 'Right: 37 + 3 = 40, and 40 + 60 = 100.', no: 'Careful: 30 + 70 is 100 already. The ones make the last ten, so the tens only add up to 90.' },
    ],
    know: ['The tens of two partners add up to 90, the ones to 10. Like 37 and 63.', 'When the board is empty, a new one comes. Every pair counts for the stars.', 'A wrong pair costs 3 seconds. Tap a picked number again to let it go.', 'For 1000 it is the same idea: the hundreds make 900, the rest makes 100.'],
  };
})();

/* ==================== 3.2: Darts, Make 21, Sum Path, Bridges, Pipes ==================== */
(() => {
  const { Tap, tap, b, row, col, to, pickOne, yesNo } = HW;
  /* Darts */
  const dartPic = (left, darts, done) => `<div class="dartw"><div class="dart-l"><small>Left</small><b class="${done ? 'new' : ''}">${done ? left - dartSum(darts) : left}</b></div><div class="dart-mid">${dartBoard(darts)}<div class="dart-t">${darts.map(dartChip).join('')}</div></div></div>`;
  HOW.darts = {
    steps: [
      { t: 'You start with a number. Every throw is taken away from it.', p: 'Add the darts first. Then take the sum away.', pic: got => dartPic(101, [{ s: 20, m: 1 }, { s: 5, m: 1 }], got.length) + pickOne([['76', 76], ['81', 81], ['86', 86]]), ask: 'Two darts: 20 and 5. What is left of 101?', ok: ['76'], yes: '20 + 5 = 25. Then 101 − 25 = 76.', no: 'The darts make 25 together. Take 25 away from 101.' },
      { t: 'The thin rings count double and triple.', p: 'Outer ring: the number twice. Inner ring: three times. The chips show it.', pic: got => dartPic(201, [{ s: 20, m: 3 }, { s: 10, m: 2 }, { s: 1, m: 1 }], got.length) + pickOne([['31', 31], ['81', 81], ['91', 91]]), ask: 'How much is this throw worth?', ok: ['81'], yes: '60 + 20 + 1 = 81. So 201 − 81 = 120 is left.', no: 'Triple 20 is 60. Double 10 is 20. Then 1 more.' },
    ],
    know: ['You type what is left. The right number is taken by itself.', 'A round ends at exactly 0. Then a new one starts.', 'A wrong number costs 5 seconds, and you see the sum.', 'The ring in the middle counts 25, its center 50.'],
  };
  /* Make 21 */
  const pile = (k, l, cls = '') => b(k, `${m21Pile(l)}<span class="m21-sum">${m21Sum(l)}</span>`, `m21-col ${cls}`);
  const m21Pic = (card, piles) => `<div class="m21-top"><div class="m21-now"><small>Your card</small><b class="m21-card">${card}</b></div></div><div class="hr m21-l">${piles.join('')}</div>`;
  HOW.make21 = {
    steps: [
      { t: 'Put each card on a pile. A pile of exactly 21 scores.', p: 'Add the card to what the pile has.', pic: got => m21Pic(6, [pile('a', got.length ? [10, 5, 6] : [10, 5], got.length ? 'made' : ''), pile('b', [9, 4])]), ask: `${Tap} the pile where the 6 makes 21.`, ok: ['a'], yes: '10 + 5 + 6 = 21. The pile is cleared and you score.', no: '9 + 4 + 6 is only 19. The other pile makes 21.' },
      { t: 'Never go over 21.', p: 'A pile over 21 is lost, and it costs a heart.', pic: got => m21Pic(9, [pile('a', [10, 6]), pile('b', got.length ? [7, 9] : [7])]), ask: 'Where is the 9 safe?', ok: ['b'], yes: '7 + 9 = 16. Still room for a 5.', no: '10 + 6 + 9 = 25. That is over 21.' },
      { t: 'Good to aim for: a pile of 11.', p: 'Six of the 24 cards are a 10. So a pile of 11 often becomes 21 with the next card.', pic: () => row(col(`<div class="hc m21-col">${m21Pile([5, 6])}<span class="m21-sum">11</span></div>`, 'a pile of 11'), to, col(`<div class="hc m21-col made">${m21Pile([5, 6, 10])}<span class="m21-sum">21</span></div>`, 'a 10 comes')) },
    ],
    know: ['You have 3 hearts and 2 minutes.', 'A card that fits nowhere can be thrown away. That costs 5 seconds.', tx('You can also press 1, 2, 3 and 4 for the piles.', 'From Medium on you add the piles in your head.'), 'On Extra Hard you do not see the next card.'],
  };
  /* Sum Path */
  const SP = { n: 3, nums: [2, 5, 1, 4, 3, 6, 7, 2, 8], from: 0, to: 2, target: 15, way: [0, 3, 4, 1, 2] };
  const spLine = got => [SP.from, ...got.map(k => +k.slice(1))];
  const spPic = (p, keys) => `<div class="spath-t">Make <b>${SP.target}</b></div>${spathBoard(SP, p, keys ? i => (p.includes(i) ? '' : 's' + i) : null, 'mini')}<div class="qcap">Your line: <b>${spathSum(SP, p)}</b> of ${SP.target}</div>`;
  HOW.sumpath = {
    P: SP,
    steps: [
      { t: 'Draw a line from the green ring to the flag.', p: 'It goes up, down, left or right. Never across a corner, and never twice over a square.', pic: () => spPic([0, 1, 2]) },
      { t: 'The numbers on your line must make the target.', p: 'The short way makes only 8. So take a longer way.', pic: got => spPic(spLine(got), true), ask: `${Tap} the squares one after another. Make 15.`, ok: SP.way.slice(1).map(i => 's' + i), order: true, yes: '2 + 4 + 3 + 5 + 1 = 15.',
        no: (k, got) => { const p = spLine(got), i = +k.slice(1); return !gridNext(p[p.length - 1], 3).includes(i) ? 'The line can only go to a square next to its end.' : p.length === 1 ? '2 + 5 + 1 is only 8. Go down to the 4 first.' : 'That way the line does not make 15. Go towards the flag over the 5.'; } },
    ],
    know: [`${Tap} a square of your line to cut the line back to there.`, tx('You can also use the arrow keys.', 'You can also drag your finger over the squares.'), 'On Extra Hard the sum of your line is not shown.', 'A hint draws the next two squares. It costs 15 seconds.'],
  };
  /* Bridges */
  const brg = (n, cells, vals, links) => { const P = { n, isl: cells.map((c, k) => ({ i: c, v: vals[k] })), pairs: bridgePairs(n, cells) }; P.sol = P.pairs.map(p => (links.find(l => (l[0] === p.a && l[1] === p.b) || (l[0] === p.b && l[1] === p.a)) || [0, 0, 0])[2]); return P; };
  const brgPic = (P, w, cls = '') => `<div class="brg-s ${cls}">${bridgeSVG(P, w || P.pairs.map(() => 0))}</div>`;
  const B1 = brg(3, [3, 5], [1, 1], [[0, 1, 1]]), B2 = brg(3, [0, 2, 8], [2, 3, 1], [[0, 1, 2], [1, 2, 1]]), B3 = brg(3, [0, 2, 6, 8], [2, 2, 2, 2], [[0, 1, 1], [0, 2, 1], [1, 3, 1], [2, 3, 1]]);
  const B3no = B3.pairs.map(p => (p.flat ? 2 : 0));
  HOW.bridges = {
    B: [B1, B2, B3], no: B3no,
    steps: [
      { t: 'Join the islands with bridges.', p: 'The number says how many bridges the island gets. A bridge goes straight to the next island.', pic: () => row(col(brgPic(B1), 'before'), to, col(brgPic(B1, B1.sol, 'yes'), 'each 1 has one bridge')) },
      { t: 'Two islands can share one bridge or two.', p: 'The 2 on the left has only one neighbor: the 3.', pic: got => brgPic(B2, got.length ? B2.sol : null, got.length ? 'yes' : '') + pickOne([['one', '1 bridge'], ['two', '2 bridges']], 'wide'), ask: 'How many bridges go from the 2 to the 3?', ok: ['two'], yes: 'Both go to the 3. The 3 needs one more, and that goes down to the 1.', no: 'With one bridge the 2 would never be full. It has no other neighbor.' },
      { t: 'All islands must hang together.', p: 'Here every number fits. But can you walk from every island to every other?', pic: got => (got.length ? row(col(brgPic(B3, B3no, 'no'), 'two groups'), to, col(brgPic(B3, B3.sol, 'yes'), 'one group')) : brgPic(B3, B3no)) + yesNo(), ask: 'Is this solved?', ok: ['no'], yes: 'Right. The top pair and the bottom pair do not touch. One ring joins them all.', no: 'Look again. From the top islands no bridge leads to the bottom ones.' },
    ],
    know: [`${Tap} between two islands: one bridge, then two, then none.`, 'Bridges must not cross each other.', 'A full island turns green. One with too many turns red.', 'A hint builds one bridge and says why. It costs 15 seconds.'],
  };
  /* Pipes */
  const pc = (m, o = {}) => `<${o.k ? `button data-act="h" data-h="${o.k}" tabindex="-1"` : 'div'} class="pipe-c ${o.wet ? 'wet' : ''} ${o.src ? 'src' : ''}">${pipeSVG(m, !!o.src)}</${o.k ? 'button' : 'div'}>`;
  const PB = { n: 3, sol: [6, 8, 4, 5, 4, 5, 3, 11, 9], src: 4 };
  const pbPic = done => { const m = PB.sol.map((v, i) => (i || done ? v : 0)), wet = pipeWet(3, m, PB.src); return `<div class="pipe-b mini" style="--n:3">${m.map((v, i) => (!i && !done ? '<div class="pipe-c ask">?</div>' : pc(v, { wet: wet.has(i), src: i === PB.src }))).join('')}</div>`; };
  HOW.pipes = {
    P: PB,
    steps: [
      { t: 'Water comes from the tap. It runs where two pipes meet.', p: 'Blue pieces have water. Gray pieces are dry.', pic: got => `<div class="pipe-r">${pc(2, { src: true, wet: true })}${pc(10, { k: 'p1', wet: true })}${pc(got.length ? 8 : 4, { k: 'p2', wet: got.length > 0 })}</div>`, ask: `${Tap} the gray piece to turn it.`, ok: ['p2'], yes: 'Now the pipes meet and the water runs through.', no: 'That one has water already. Turn the gray one.' },
      { t: 'Every piece must get water. No pipe may end at a wall.', p: 'So a piece at the wall has only few ways to lie. Start there.', pic: got => pbPic(got.length > 0) + `<div class="ho">${[['ru', 3], ['rd', 6], ['ld', 12], ['lu', 9]].map(([k, m]) => b(k, `<span class="pipe-c">${pipeSVG(m, false)}</span>`, 'ho1 pipe-o')).join('')}</div>`, ask: 'Which way does the corner piece lie?', ok: ['rd'], yes: 'Right and down are the only sides without a wall. Now every piece has water.', no: 'That way a pipe points at the wall. In this corner the walls are up and left.' },
    ],
    know: [`${Tap} a piece to turn it a quarter.`, 'The board is solved when every piece is blue.', 'The piece with the round tap is where the water starts.', 'A hint turns one piece the right way and pins it. It costs 15 seconds.'],
  };
})();

/* ---------- 3.3: Boxes and Slide ---------- */
(() => {
  const { Tap, row, col, to, pickOne } = HW;
  const L1 = { n: 3, nums: [4, 0, 3, 0, 0, 0, 0, 2, 0], sol: [{ r: 0, c: 0, h: 2, w: 2 }, { r: 0, c: 2, h: 3, w: 1 }, { r: 2, c: 0, h: 1, w: 2 }] };
  const L2 = { n: 3, nums: [0, 6, 0, 0, 0, 0, 0, 3, 0], sol: [{ r: 0, c: 0, h: 2, w: 3 }, { r: 2, c: 0, h: 1, w: 3 }] };
  const bx = (P, boxes, cls = '') => boxBoard(P, boxes, 'mini ' + cls);
  HOW.boxes = {
    L: [L1, L2],
    steps: [
      { t: 'Cut the board into boxes.', p: 'Every box holds one number. The number says how many squares the box has.', pic: () => row(col(bx(L1), 'before'), to, col(bx(L1, L1.sol, 'ok'), 'the 4 has four squares')) },
      { t: 'A box must not take a second number.', p: 'The box of the 4 is drawn. Now look at the 3 in the corner.', pic: got => bx(L1, got.length ? L1.sol.slice(0, 2) : L1.sol.slice(0, 1)) + pickOne([['left', 'To the left'], ['down', 'Down']], 'wide'), ask: 'Which way does the box of the 3 go?', ok: ['down'], yes: 'Down. To the left it would run into the 4.', no: 'To the left it would run into the 4. A box holds only one number.' },
      { t: 'The same number can make different boxes.', p: 'A 6 can be 2 rows of 3, 3 rows of 2 or one line of 6.', pic: got => bx(L2, got.length ? L2.sol : []) + pickOne([['wide', '2 rows of 3'], ['tall', '3 rows of 2']], 'wide'), ask: 'Which box of 6 leaves room for the 3?', ok: ['wide'], yes: 'The top two rows. The 3 gets the row at the bottom.', no: 'Three rows of two would take the 3 as well. A box holds only one number.' },
    ],
    know: ['Pull from one corner of a box to the other to draw it.', `${Tap} a box to take it away.`, 'A box that fits gets a color. One that does not fit turns red.', 'Start with numbers that have only one way, like those in a corner.'],
  };
  const S1 = [1, 2, 3, 4, 5, 6, 7, 0, 8], S0 = [1, 2, 3, 4, 0, 6, 7, 5, 8];
  const sl = (t, keys, cls = '') => slideBoard(3, t, 'mini ' + cls, keys);
  HOW.slide = {
    S: [S0, S1],
    steps: [
      { t: 'Slide the tiles until the numbers are in order.', p: 'Only a tile next to the empty square can move. It slides into the empty square.', pic: () => row(col(sl(S0), 'mixed'), to, col(sl([1, 2, 3, 4, 5, 6, 7, 8, 0], null, 'ok'), 'in order')) },
      { t: 'Try the last slide.', p: 'Three tiles lie next to the empty square. Only one of them is in the wrong place.', pic: got => sl(got.length ? [1, 2, 3, 4, 5, 6, 7, 8, 0] : S1, got.length ? null : { 5: 't5', 7: 't7', 8: 't8' }, got.length ? 'ok' : ''), ask: `${Tap} the tile that must slide.`, ok: ['t8'], yes: 'The 8 slides to the left. Now all numbers are in order.', no: 'That tile is at home already. The 8 is the one in the wrong place.' },
      { t: 'Work from the top, row by row.', p: 'Bring the top row home first and leave it there. Then the left side. The last tiles turn in a circle.', pic: () => row(col(sl([1, 2, 3, 6, 4, 0, 7, 5, 8]), 'top row done'), to, col(sl([1, 2, 3, 4, 6, 8, 7, 0, 5]), 'left side done')) },
    ],
    know: [`${Tap} a tile next to the empty square to slide it. Or push it there.`, 'A whole line of tiles can slide at once.', 'A tile turns green when it is in its place.', 'A hint shows the next tile and says which step you are in. It costs 15 seconds.'],
  };
})();

/* ---------- 3.3: Magic Square ---------- */
(() => {
  const { row, col, pickOne } = HW;
  const M = { n: 3, sum: 15, sq: [8, 1, 6, 3, 5, 7, 4, 9, 2], holes: [{ i: 2, line: magicLines(3)[0] }, { i: 4, line: magicLines(3)[6] }] };
  const full = { ...M, holes: [] };
  HOW.magic = {
    M,
    steps: [
      { t: 'In a magic square every line makes the same number.', p: 'Every row, every column and both diagonals. In this square each of them makes 15.', pic: () => row(col(magicBoard(full, 0, false, 'mini', [0, 1, 2]), '8 + 1 + 6 = 15'), col(magicBoard(full, 0, false, 'mini', [0, 4, 8]), '8 + 5 + 2 = 15')) },
      { t: 'One number is missing. Find it.', p: 'The top row must make 15. It has 8 and 1 already.', pic: got => magicBoard({ ...M, holes: [M.holes[0]] }, got.length ? 1 : 0, true, 'mini') + pickOne([['5', 5], ['6', 6], ['7', 7]]), ask: 'Which number is missing?', ok: ['6'], yes: '8 + 1 = 9, and 15 − 9 = 6.', no: 'Add what is there: 8 + 1 = 9. How much is missing to 15?' },
      { t: 'Look for a line with only one empty square.', p: 'The middle is empty too. Its diagonal has 8 and 2.', pic: got => magicBoard({ ...M, holes: [M.holes[1]] }, got.length ? 1 : 0, true, 'mini') + pickOne([['4', 4], ['5', 5], ['6', 6]]), ask: 'Which number goes in the middle?', ok: ['5'], yes: '8 + 2 = 10, and 15 − 10 = 5.', no: 'The diagonal has 8 and 2. That makes 10. How much is missing to 15?' },
    ],
    know: ['Every row, every column and both diagonals make the same number.', 'Find a line with only one empty square.', 'Add what is there. Take it away from the magic number.', 'A wrong answer costs 5 seconds and shows the sum.'],
  };
})();

/* ---------- 3.3: Towers ---------- */
(() => {
  const { Tap, row, col, to, pickOne } = HW;
  const T1 = { n: 3, pos: [0, 0, 0], goal: 2 };
  const tw = (pos, o = {}) => towerBoard(T1, pos, { cls: 'mini', ...o });
  HOW.towers = {
    T: T1,
    steps: [
      { t: 'Move the whole tower to the peg with the flag.', p: 'One disc at a time. Only the top disc of a peg can move.', pic: () => row(col(tw([0, 0, 0]), 'before'), to, col(tw([2, 2, 2], { cls: 'mini ok' }), 'after')) },
      { t: 'A bigger disc never lies on a smaller one.', p: 'The 2 is lifted. The 1 lies on the middle peg. The right peg is empty.', pic: got => tw(got.length ? [1, 2, 0] : [1, 0, 0], { up: got.length ? 0 : 2 }) + pickOne([['mid', 'On the 1'], ['right', 'On the empty peg']], 'wide'), ask: 'Where may the 2 go?', ok: ['right'], yes: 'Right. The 2 is bigger than the 1, so it cannot lie on it.', no: 'The 2 is bigger than the 1. It may only go to the empty peg.' },
      { t: 'The trick: park the small discs on the spare peg.', p: 'The 1 and the 2 wait in the middle. Now the 3 is free, and so is the peg with the flag.', pic: got => tw(got.length ? [1, 1, 2] : [1, 1, 0]) + pickOne([['one', 'The 1'], ['three', 'The 3']], 'wide'), ask: 'Which disc moves now?', ok: ['three'], yes: 'The 3 goes to the flag. Then the 2 and the 1 follow it.', no: 'The 1 would only go back and forth. The big 3 is free: bring it home first.' },
    ],
    know: [`${Tap} a peg to lift its top disc. ${Tap} the peg it goes to, or pull the disc there.`, 'A bigger disc never lies on a smaller one.', 'To move a big disc, first park the smaller ones on the third peg.', 'The shortest way has 7 moves with 3 discs, 15 with 4 and 31 with 5.'],
  };
})();
