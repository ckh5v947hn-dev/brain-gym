'use strict';
/* A small picture of the rule on each game's start screen. Games that explain themselves have none. */
const DEMO = (() => {
  const box = (n, cells, cls = '', style = '') => `<span class="dg ${cls}" style="--n:${n};${style}">${cells.join('')}</span>`;
  const c = (t = '', cls = '', style = '') => `<i class="${cls}" style="${style}">${t}</i>`;
  const t = s => `<span class="dt">${s}</span>`, to = `<span class="dto">${icon('right', 18)}</span>`, chip = (s, cls = '') => `<b class="dc ${cls}">${s}</b>`;
  const cap = s => `<small>${s}</small>`, stack = (a, s) => `<span class="ds">${a}${cap(s)}</span>`;
  const dots = (n, on, cls = 'on') => box(n, Array.from({ length: n * n }, (_, i) => c('', on.includes(i) ? cls : '')));
  const dot = (col, ring) => `<em class="dp" style="${ring ? `border:3px solid ${col}` : `background:${col}`}"></em>`;
  const PINK = '#ff5d8f', BLUE = '#4da3ff', GREEN = '#3ddc97', GOLD = '#ffd166', PURPLE = '#b07cff', W = '#f3f4fb';
  const tube = l => `<span class="dtube">${l.map(x => `<i style="background:${x}"></i>`).join('')}</span>`;
  return {
    chain: () => chip('7') + chip('+ 5') + chip('× 2') + to + chip('24', 'good'),
    sequence: () => t('3, 6, 12, 24,') + chip('48', 'good'),
    signs: () => t('8') + chip('÷', 'good') + t('2') + chip('+', 'good') + t('3 = 7'),
    target: () => chip('8') + chip('2') + chip('4') + chip('1') + to + t('(8 − 2) × 4 × 1 = <u>24</u>'),
    pyramid: () => `<span class="dpyr"><span>${chip('8', 'good')}</span><span>${chip('3')}${chip('5')}</span></span>` + t('3 + 5 = 8'),
    closest: () => t('49 × 21') + to + t('about 50 × 20') + to + chip('1000', 'good'),
    grid: () => stack(dots(3, [1, 3, 8]), 'look') + to + stack(dots(3, []), 'wait') + to + stack(dots(3, [1, 3, 8], 'good'), 'tap'),
    code: () => `<span class="drow">${dot(PINK)}${dot(BLUE)}${dot(GOLD)}</span>` + stack(`<span class="drow">${dot(W)}</span>`, 'right') + stack(`<span class="drow">${dot(W, true)}</span>`, 'wrong place'),
    sudoku: () => box(4, [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1].map((v, i) => c(v, i === 10 ? 'good' : Math.floor(i / 2) % 2 === Math.floor(i / 8) % 2 ? 'alt' : '')), 'big'),
    lights: () => stack(dots(3, [4], 'here'), 'tap here') + to + stack(dots(3, [1, 3, 4, 5, 7], 'gold'), 'these flip'),
    trap: () => `<span class="dt" style="color:${BLUE};font-weight:800">RED</span>` + to + t('the paint is') + chip('Blue', 'good'),
    spin: () => { const f = (tr, k) => `<span class="df ${k}"><i style="transform:${tr}">F</i></span>`; return f('none', '') + to + stack(f('rotate(90deg)', 'good'), 'same') + stack(f('rotate(90deg) scaleX(-1)', 'no'), 'mirrored'); },
    symbols: () => { const s = `<em class="dp" style="background:${PINK}"></em>`, q = `<em class="dp sq" style="background:${BLUE}"></em>`; return stack(`<span class="drow">${s}+${s}= 8</span>`, 'so a circle is 4') + stack(`<span class="drow">${s}+${q}= 9</span>`, 'so a square is 5'); },
    cages: () => box(2, [c('<small>3+</small>1', 'l'), c('2', 'l'), c('<small>2×</small>2', 'l'), c('1', 'l')], 'big cage') + `<span class="dl">${t('1 + 2 = 3')}${t('2 × 1 = 2')}</span>`,
    merge: () => chip('2') + chip('2') + to + chip('4', 'good') + t('&nbsp;') + chip('4') + chip('4') + to + chip('8', 'good'),
    path: () => `<svg class="dsvg" viewBox="0 0 90 90" width="78" height="78"><rect x="1" y="1" width="88" height="88" rx="12"/><path d="M30 2v86M60 2v86M2 30h86M2 60h86"/><polyline points="15,15 45,15 75,15 75,45 45,45 15,45 15,75 45,75 75,75"/><circle cx="15" cy="15" r="10"/><circle cx="45" cy="45" r="10"/><circle cx="75" cy="75" r="10"/><text x="15" y="20">1</text><text x="45" y="50">2</text><text x="75" y="80">3</text></svg>` + t('1 to 2 to 3,<br>every square once'),
    pixels: () => t('2 1') + to + box(5, [c('', 'on'), c('', 'on'), c('×'), c('', 'on'), c('×')], 'wide'),
    pour: () => tube([PINK, BLUE]) + tube([BLUE]) + to + tube([PINK]) + tube([BLUE, BLUE]),
    echo: () => stack(dots(3, [2]), '1') + stack(dots(3, [6]), '2') + stack(dots(3, [6], 'good'), 'same!'),
    climb: () => stack(chip('✓'), '1 step up') + stack(chip('✓ fast', 'good'), '2 steps up') + stack(chip('×', 'no'), 'a life less'),
    crowns: () => { const reg = 'AAABACBBCCCDCDDD', col = { A: PINK, B: BLUE, C: GREEN, D: GOLD }; return box(4, [...reg].map((r, i) => c([1, 7, 8, 14].includes(i) ? icon('crown', 13, true) : '', 'full', `background:color-mix(in srgb, ${col[r]} 62%, #12152a)`)), 'big tight'); },
    suns: () => { const S = c(icon('sun', 16, true), '', 'color:#ffc23d'), M = c(icon('moon', 16, true), '', 'color:#7fb0ff'); return stack(box(4, [S, S, M, M], 'wide'), 'good') + stack(box(4, [S, S, S, M], 'wide wrong'), 'three in a row'); },
    mines: () => box(3, [1, 1, 1, 1, 0, 1, 1, 1, 1].map(v => c(v || icon('flag', 12, true), v ? '' : 'gold'))) + t('Each 1 touches<br>this one mine.'),
    out: () => `<svg class="dsvg" viewBox="0 0 132 90" width="118" height="80"><rect x="1" y="1" width="118" height="88" rx="12"/><rect class="r" x="8" y="33" width="50" height="24" rx="7"/><rect class="b" x="66" y="33" width="24" height="50" rx="7"/><path class="a" d="M78 27V9M72 14l6-6 6 6M97 45h26M117 39l7 6-7 6"/></svg>` + t('Move the blue one up,<br>then red can leave.'),
  };
})();
Object.assign(DEMO, {
  connect: () => '<svg class="dsvg" viewBox="0 0 90 90" width="84" height="84"><rect x="1" y="1" width="88" height="88" rx="12"/><path d="M30 2v86M60 2v86M2 30h86M2 60h86"/><g fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15,15 45,15 75,15 75,45" style="stroke:#ff5d6c"/><polyline points="45,45 15,45 15,75 45,75 75,75" style="stroke:#4da3ff"/></g><g stroke="none">' + [[15, 15, '#ff5d6c'], [75, 45, '#ff5d6c'], [45, 45, '#4da3ff'], [75, 75, '#4da3ff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="10" style="fill:${c}"/>`).join('') + '</g></svg>' + '<span class="dt">Join, never cross,<br>leave nothing empty.</span>',
  pattern: () => `<span class="dpat">${[[0, 0, 0], [0, 0, 1], [0, 0, 2], [1, 1, 0], [1, 1, 1], [1, 1, 2]].map(([shape, color, count]) => `<i>${patSVG({ shape, color, count, fill: 0, turn: 0 })}</i>`).join('')}</span><span class="dt">Rows: same shape.<br>Columns: one more.</span>`,
  cubes: () => cubeSVG([[2, 1], [1, 0]], 2, 84) + '<span class="dt">3 below + 1 on top<br>= <u>4</u></span>',
  track: () => { const f = (lit, cls) => `<span class="dfield">${[[20, 30], [55, 20], [78, 62], [32, 74]].map(([x, y], i) => `<em class="${lit.includes(i) ? cls : ''}" style="left:${x}%;top:${y}%"></em>`).join('')}</span>`; const c = (a, s) => `<span class="ds">${a}<small>${s}</small></span>`, to = `<span class="dto">${icon('right', 18)}</span>`; return c(f([0, 2], 'on'), 'look') + to + c(f([], ''), 'follow') + to + c(f([1, 3], 'good'), 'tap'); },
  arrows: () => `<span class="darr">${[3, 3, 1, 3, 3].map((k, i) => arrowSVG(k, i === 2 ? '#3ddc97' : '#56628f')).join('')}</span><span class="dt">The middle one<br>points <u>right</u>.</span>`,
  switch: () => { const c = (v, q, a, col) => `<span class="ds"><b class="dc" style="background:color-mix(in srgb, ${col} 30%, transparent);color:#fff">${v}</b><small>${q} ${a}</small></span>`; return c(8, 'Is it even?', '<b>Yes</b>', '#4da3ff') + `<span class="dto">${icon('right', 18)}</span>` + c(3, 'More than 5?', '<b>No</b>', '#ff9340'); },
});
Object.assign(DEMO, {
  who: () => { const p = (n, c, say, ok) => `<span class="dwho${ok ? ' ok' : ''}"><i style="--c:${c}">${n[0]}</i><small>“${say}”</small></span>`; return `<span class="dwhol">${p('Ann', '#ff5d8f', 'It was Ben.')}${p('Ben', '#4da3ff', 'It was not me.', 1)}${p('Cleo', '#3ddc97', 'It was not me.')}</span><span class="dt">Only one tells<br>the truth: <u>Ben</u>.<br>So it was Cleo.</span>`; },
  cross: () => { const c = (v, k = '') => `<i class="${k}">${v}</i>`; return `<span class="dcrs">${c(4)}${c('+', 's')}${c(5, 'u')}${c('=', 's')}${c(9)}</span><span class="dt">4 + <u>5</u> = 9<br>The tile 5 fits.</span>`; },
  fresh: () => { const p = (n, c, k = '') => `<i class="${k}" style="color:${c}">${icon(n, 17)}</i>`; return `<span class="dnew">${p('heart', '#ff5d8f')}${p('sun', '#ffd166')}</span><span class="dnew">${p('sun', '#ffd166')}${p('key', '#4da3ff', 'u')}${p('heart', '#ff5d8f')}</span><span class="dt">The <u>key</u><br>is new.</span>`; },
  scales: () => scaleSVG({ l: [0], r: [1], t: 1 }) + `<span class="dt">${weightIc(0, 17)} goes down:<br>it is heavier.</span>`,
});
const demoHTML = id => DEMO[id] ? `<div class="demo">${DEMO[id]()}</div>` : '';
/* 3.2: the five new games */
Object.assign(DEMO, {
  darts: () => `<b class="dc">20</b><b class="dc">5</b><span class="dt">101 − 25<br>= <u>76</u> left</span>`,
  make21: () => `<b class="dc">10</b><b class="dc">5</b><b class="dc good">6</b><span class="dt">10 + 5 + 6<br>= <u>21</u></span>`,
  sumpath: () => `<b class="dc">2</b><b class="dc">4</b><b class="dc">3</b><b class="dc">5</b><b class="dc">1</b><span class="dt">make <u>15</u></span>`,
  bridges: () => { const P = HOW.bridges.B[1]; return `<div class="brg-s">${bridgeSVG(P, P.sol)}</div><span class="dt">The 3 has<br><u>three</u> bridges.</span>`; },
  pipes: () => { const c = (m, src) => `<div class="pipe-c wet ${src ? 'src' : ''}">${pipeSVG(m, src)}</div>`; return `<div class="pipe-r">${c(2, true)}${c(10)}${c(12)}</div><span class="dt">Water must reach<br><u>every</u> piece.</span>`; },
});
/* 3.3: Boxes and Slide */
Object.assign(DEMO, {
  boxes: () => { const P = HOW.boxes.L[0]; return `${boxBoard(P, P.sol, 'mini')}<span class="dt">The 4 gets<br><u>four</u> squares.</span>`; },
  slide: () => `${slideBoard(3, HOW.slide.S[1], 'mini')}<span class="dt">Slide the 8<br><u>home</u>.</span>`,
});
Object.assign(DEMO, {
  magic: () => `<b class="dc">8</b><b class="dc">1</b><b class="dc good">?</b><span class="dt">every line<br>makes <u>15</u></span>`,
});
Object.assign(DEMO, {
  towers: () => `${towerBoard(HOW.towers.T, [1, 1, 0], { cls: 'mini' })}<span class="dt">Park the small ones.<br>Then the <u>3</u> can go.</span>`,
});
