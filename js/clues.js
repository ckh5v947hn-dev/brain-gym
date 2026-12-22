'use strict';
/* Two games of clues, Who Did It? (who tells the truth) and Scales (which shape is the heaviest), and one of memory: What's New? */

/* ---------- Who Did It? ----------
   Everybody says one thing. How many tell the truth is known, so only one of them can have done it. */
const WHO_CFG = [
  { n: 3, truth: [1, 2], meta: 0, or: 1, secs: 120 },
  { n: 4, truth: [1, 3], meta: 0, or: 1, secs: 150 },
  { n: 4, truth: [1, 2, 3], meta: 1, or: 1, secs: 210 },
  { n: 5, truth: [1, 2, 3, 4], meta: 2, or: 2, secs: 270 },
];
const WHO_NAMES = ['Ann', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gia', 'Hugo'], WHO_COLS = ['#ff5d8f', '#4da3ff', '#3ddc97', '#ffd166', '#b07cff'];
const WHO_ASK = ['Who ate the cake?', 'Who took the keys?', 'Who broke the vase?', 'Who hid the remote?', 'Who let the dog out?', 'Who took the last cookie?', 'Who left the light on?', 'Who drank the juice?'];
/* a statement: { t: 'is' | 'not' | 'or' | 'lies' | 'true', x, y }. Is it true when c did it? lies / true talk about somebody who says a plain thing. */
const whoTrue = (says, i, c) => { const s = says[i]; return s.t === 'is' ? c === s.x : s.t === 'not' ? c !== s.x : s.t === 'or' ? c === s.x || c === s.y : whoTrue(says, s.x, c) === (s.t === 'true'); };
const whoTell = (says, c) => says.map((_, i) => i).filter(i => whoTrue(says, i, c));
const whoFits = (says, k) => says.map((_, c) => c).filter(c => whoTell(says, c).length === k);
function whoSay(q, i) {
  const s = q.says[i], n = q.names, him = x => x === i ? 'me' : n[x];
  return s.t === 'is' ? `It was ${him(s.x)}.` : s.t === 'not' ? `It was not ${him(s.x)}.` : s.t === 'or' ? `It was ${n[s.x]} or ${n[s.y]}.` : s.t === 'lies' ? `${n[s.x]} is lying.` : `${n[s.x]} tells the truth.`;
}
const whoRule = q => q.k === 1 ? 'Only one of them tells the truth.' : q.k === q.names.length - 1 ? 'Only one of them is lying.' : `${['', 'One', 'Two', 'Three'][q.k]} of them tell the truth, ${['', 'one is', 'two are', 'three are'][q.names.length - q.k]} lying.`;
function makeWho(d, last) {
  const cfg = WHO_CFG[d], n = cfg.n, all = seqTo(n);
  for (;;) {
    const meta = new Set(shuffle(all).slice(0, cfg.meta)), plain = all.filter(i => !meta.has(i)); let ors = cfg.or;
    const says = all.map(i => {
      if (meta.has(i)) return { t: pick(['lies', 'lies', 'true']), x: pick(plain) };
      if (ors > 0 && Math.random() < 0.5) { ors--; const [x, y] = shuffle(all.filter(k => k !== i)); return { t: 'or', x, y }; }
      return { t: pick(['is', 'not', 'not']), x: pick(all) };
    });
    const k = pick(cfg.truth), fits = whoFits(says, k);
    if (fits.length !== 1) continue;
    if (says.filter((s, i) => s.t === 'is' && s.x === i).length > (d ? 1 : 0)) continue;                    // "It was me" at most once
    if (new Set(says.map((_, i) => all.map(c => +whoTrue(says, i, c)).join(''))).size < (d < 2 ? n : n - 1)) continue;        // everybody says something else
    const q = { names: shuffle(WHO_NAMES).slice(0, n), ask: pick(WHO_ASK.filter(a => !last || a !== last.ask)), says, k, answer: fits[0] };
    if (new Set(all.map(i => whoSay(q, i))).size < n) continue;                                              // and in other words
    if (last && d === 0 && says.map(s => s.t + s.x).join() === last.says.map(s => s.t + s.x).join()) continue;
    return q;
  }
}
/* what follows if it was this one, in the words of the rule: who tells the truth, or who lies */
function whoIf(q, c) {
  const n = q.names.length, lies = q.k === n - 1, t = whoTell(q.says, c), l = lies ? seqTo(n).filter(i => !t.includes(i)) : t, want = lies ? 1 : q.k, names = listOf(l.map(i => `<b>${q.names[i]}</b>`));
  const who = !l.length ? (lies ? 'nobody lies' : 'nobody tells the truth') : l.length === n ? (lies ? 'everybody lies' : 'everybody tells the truth') : `${l.length === 1 ? 'only ' : ''}${names} ${l.length === 1 ? (lies ? 'lies' : 'tells the truth') : lies ? 'lie' : 'tell the truth'}`;
  return `<p class="${c === q.answer ? 'yes' : 'no'}">${icon(c === q.answer ? 'check' : 'x', 16)}<span>If it was <b>${q.names[c]}</b>: ${who}. ${c === q.answer ? 'That fits.' : `It must be ${['', 'one', 'two', 'three'][want]}.`}</span></p>`;
}

/* ---------- Scales ----------
   Nothing about the weights is told, only which side goes down. The answer is sure for all weights that fit. */
const SCALE_CFG = [{ n: 3, b: 2, side: 1, low: false, secs: 75 }, { n: 4, b: 3, side: 1, low: true, secs: 90 }, { n: 4, b: 3, side: 2, low: true, secs: 150 }, { n: 5, b: 4, side: 2, low: true, secs: 210 }];
const WEIGHTS = [...SHAPES, { name: 'hexagon', c: '#b07cff', d: '<path d="M8.2 3.4h7.6a2 2 0 0 1 1.7 1l3.7 6.6a2 2 0 0 1 0 2l-3.7 6.6a2 2 0 0 1-1.7 1H8.2a2 2 0 0 1-1.7-1L2.8 13a2 2 0 0 1 0-2l3.7-6.6a2 2 0 0 1 1.7-1z"/>' }];
const weightIc = (i, s = 34) => `<svg class="shic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${WEIGHTS[i].c}" role="img" aria-label="${WEIGHTS[i].name}">${WEIGHTS[i].d}</svg>`;
/* every way to give n shapes a weight from 1 to max */
const allWeights = (() => { const kept = {}; return (n, max) => kept[n + '/' + max] || (kept[n + '/' + max] = Array.from({ length: max ** n }, (_, k) => { const w = []; for (let i = 0; i < n; i++) { w.push(k % max + 1); k = Math.floor(k / max); } return w; })); })();
const scaleSum = (l, w) => l.reduce((s, i) => s + w[i], 0);
const scaleHolds = (s, w) => { let x = 0; for (const i of s.l) x += w[i]; for (const i of s.r) x -= w[i]; return Math.sign(x) === s.t; };                        // t: 1 = the left side is heavier, 0 = the same, -1 = the right side
const scaleFits = (scales, n, max) => scales.reduce((ws, s) => ws.filter(w => scaleHolds(s, w)), allWeights(n, max));
/* the one shape that is the heaviest (or lightest) for all these weights; -1 when it is not sure */
function scaleSure(ws, low) {
  let sure = -1;
  for (const w of ws) { const m = low ? Math.min(...w) : Math.max(...w), i = w.indexOf(m); if (w.lastIndexOf(m) !== i || (sure >= 0 && sure !== i)) return -1; sure = i; }
  return sure;
}
/* an exact proof, for all weights there are, not only small whole numbers. A rule is { c, hard }: the sum of c[i] * weight[i] is over 0 (hard) or at least 0.
   Takes one weight after the other out of the rules; if "0 is over 0" is left, no weights can fit. */
function weightsCan(rules, n) {
  let l = rules;
  for (let k = 0; k < n; k++) {
    const up = l.filter(r => r.c[k] > 0), dn = l.filter(r => r.c[k] < 0), next = new Map();
    const keep = (c, hard) => { const g = c.reduce((a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }, 0); if (!g) return !hard; const m = c.map(x => x / g), id = m.join(); const had = next.get(id); if (!had) next.set(id, { c: m, hard }); else if (hard) had.hard = true; return true; };
    for (const r of l) if (!r.c[k] && !keep(r.c, r.hard)) return false;
    for (const a of up) for (const b of dn) if (!keep(a.c.map((x, i) => x * -b.c[k] + b.c[i] * a.c[k]), a.hard || b.hard)) return false;
    l = [...next.values()];
  }
  return true;
}
function scaleRules(scales, n) {
  const l = seqTo(n).map(i => ({ c: seqTo(n).map(k => +(k === i)), hard: true }));                        // every weight is over 0
  for (const s of scales) { const c = seqTo(n).map(i => s.l.filter(x => x === i).length - s.r.filter(x => x === i).length), not = c.map(x => -x); if (s.t) l.push({ c: s.t > 0 ? c : not, hard: true }); else l.push({ c, hard: false }, { c: not, hard: false }); }
  return l;
}
/* is x surely heavier than y? */
const surelyOver = (rules, n, x, y) => !weightsCan([...rules, { c: seqTo(n).map(i => +(i === y) - +(i === x)), hard: false }], n);
const surelySame = (rules, n, x, y) => [[x, y], [y, x]].every(([a, b]) => !weightsCan([...rules, { c: seqTo(n).map(i => +(i === a) - +(i === b)), hard: true }], n));
function makeScales(d, last) {
  const cfg = SCALE_CFG[d], n = cfg.n;
  for (;;) {
    const low = cfg.low && Math.random() < 0.5, w = seqTo(n).map(() => R(1, 5)), scales = []; if (w.filter(x => x === (low ? Math.min(...w) : Math.max(...w))).length > 1) continue;
    for (let k = 0; k < cfg.b; k++) {
      const sh = shuffle(seqTo(n)), a = R(1, cfg.side), b = d === 3 && Math.random() < 0.4 ? 1 : R(1, cfg.side), l = sh.slice(0, a), r = sh.slice(a, a + b);
      scales.push({ l, r, t: Math.sign(scaleSum(l, w) - scaleSum(r, w)) });
    }
    if (scales.filter(s => s.t === 0).length > (d ? 1 : 0) || new Set(scales.flatMap(s => [...s.l, ...s.r])).size < n) continue;
    if (d > 1 && scales.filter(s => s.l.length + s.r.length > 2).length < 2) continue;
    if ([3, 4].some(m => { const f = scaleFits(scales, n, m); return f.length && scaleSure(f, low) < 0; })) continue;          // a quick look first
    if (scales.some((_, k) => scaleSure(scaleFits(scales.filter((_, j) => j !== k), n, 4), low) >= 0)) continue;           // every scale is needed
    const ws = scaleFits(scales, n, 5), a = scaleSure(ws, low), rules = scaleRules(scales, n); if (a < 0) continue;
    if (seqTo(n).some(i => i !== a && !(low ? surelyOver(rules, n, i, a) : surelyOver(rules, n, a, i)))) continue;
    const order = seqTo(n).sort((x, y) => ws[0][y] - ws[0][x]), sure = order.every((x, k) => !k || (ws[0][order[k - 1]] === ws[0][x] ? surelySame : surelyOver)(rules, n, order[k - 1], x));
    const q = { n, low, scales, options: shuffle(seqTo(n)), order: sure ? order : null, eg: ws.reduce((x, y) => scaleSum(seqTo(n), y) < scaleSum(seqTo(n), x) ? y : x) };
    q.answer = q.options.indexOf(a); q.a = a;
    if (last && last.a === a && last.low === low && Math.random() < 0.6) continue;
    return q;
  }
}
function scaleSVG(s) {
  const t = s.t * 9, pan = (x, y, l) => { const g = 25, x0 = x - (l.length * g - 3) / 2; return `<path d="M${x} ${y}l-24 34h48z" class="rope"/><path d="M${x - 29} ${y + 34}h58" class="tray"/>${l.map((i, k) => `<svg x="${x0 + k * g}" y="${y + 9}" width="22" height="22" viewBox="0 0 24 24" fill="${WEIGHTS[i].c}">${WEIGHTS[i].d}</svg>`).join('')}`; };
  const word = s.t ? `${(s.t > 0 ? s.l : s.r).map(i => WEIGHTS[i].name).join(' and ')} heavier than ${(s.t > 0 ? s.r : s.l).map(i => WEIGHTS[i].name).join(' and ')}` : `${s.l.map(i => WEIGHTS[i].name).join(' and ')} as heavy as ${s.r.map(i => WEIGHTS[i].name).join(' and ')}`;
  return `<svg class="scale" viewBox="0 0 160 92" role="img" aria-label="${word}"><path d="M80 24v58M62 85h36" class="post"/><path d="M36 ${24 + t}L124 ${24 - t}" class="beam"/><circle cx="80" cy="24" r="4.5" class="hub"/>${pan(36, 24 + t, s.l)}${pan(124, 24 - t, s.r)}</svg>`;
}
const scaleWhy = q => q.order
  ? `<p class="yes">${icon('check', 16)}<span>From heavy to light: ${q.order.map((i, k) => `${k ? (q.eg[q.order[k - 1]] === q.eg[i] ? ' = ' : ' &gt; ') : ''}${weightIc(i, 20)}`).join('')}</span></p>`
  : `<p class="yes">${icon('check', 16)}<span>${weightIc(q.a, 20)} is always the ${q.low ? 'lightest' : 'heaviest'}. These weights fit, for example: ${q.eg.map((v, i) => `${weightIc(i, 20)} ${v}`).join(' &nbsp;')}</span></p>`;

GAMES.push(
  {
    id: 'who', name: 'Who Did It?', tag: 'Logic', cat: 'logic', color: '#ff9340', icon: 'who', unit: 'right',
    blurb: 'Some of them are lying. Find out who did it.',
    how: ['Read how many tell the truth.', 'Ask yourself: “What if it was Ann?” Then count who would tell the truth.', 'The number must fit. A wrong pick costs 8 seconds.'],
    modes: ['3 people · 2 minutes', '4 people · 2½ minutes', '4 people who talk about each other · 3½ minutes', '5 people · 4½ minutes'],
    start(ctx) {
      quickGame(ctx, {
        secs: WHO_CFG[ctx.d].secs, cost: 8, ok: 700, hold: true, make: last => makeWho(ctx.d, last), why: (q, i) => whoIf(q, i) + whoIf(q, q.answer),
        draw: q => `<div class="who n${q.names.length}"><h2>${q.ask}</h2><div class="who-r">${whoRule(q)}</div>${q.names.map((n, i) => `<button class="opt" data-act="pick" data-i="${i}" style="--c:${WHO_COLS[i]}"><i>${n[0]}</i><span><b>${n}</b><em>“${whoSay(q, i)}”</em></span></button>`).join('')}</div>`,
      });
    },
  },
  {
    id: 'scales', name: 'Scales', tag: 'Logic', cat: 'logic', color: '#3ddc97', icon: 'scales', unit: 'right',
    blurb: 'The heavier side goes down. Which shape weighs the most?',
    how: ['The same shape always weighs the same.', 'Go step by step: if A is heavier than B, and B is heavier than C, then A is heavier than C.', 'Read the question: heaviest or lightest? A wrong pick costs 6 seconds.'],
    modes: ['3 shapes · 75 seconds', '4 shapes, heaviest or lightest · 90 seconds', '4 shapes, fuller scales · 2½ minutes', '5 shapes, fuller scales · 3½ minutes'],
    start(ctx) {
      quickGame(ctx, {
        secs: SCALE_CFG[ctx.d].secs, cost: 6, ok: 550, hold: true, make: last => makeScales(ctx.d, last), why: scaleWhy,
        draw: q => `<div class="scs"><div class="scg n${q.scales.length}">${q.scales.map(s => `<div>${scaleSVG(s)}</div>`).join('')}</div><h2>Which one is the <b>${q.low ? 'lightest' : 'heaviest'}</b>?</h2><div class="sco n${q.n}">${q.options.map((s, i) => `<button class="opt" data-act="pick" data-i="${i}">${weightIc(s, 36)}</button>`).join('')}</div></div>`,
      });
    },
  },
);
Object.assign(GOALS, {
  who:    [[4, 8, 12], [4, 7, 11], [4, 7, 10], [3, 6, 9]],
  scales: [[8, 13, 19], [6, 10, 15], [5, 8, 12], [4, 7, 11]],
});

/* ---------- What's New? ----------
   Every round shows pictures you have seen and one you have not. It becomes one of the old ones. */
const NEW_CFG = [{ first: 2, cap: 9 }, { first: 3, cap: 12 }, { first: 3, cap: 12 }, { first: 4, cap: 16 }];
const NEW_ICONS = 'heart star bolt sun moon crown flag key home eye flame trophy bulb drop dumbbell calendar cube puzzle mine lock clock tube cage pyramid spin medal podium climb route search games target scales who power cards link'.split(' ');
const NEW_COLS = ['#ff5d8f', '#4da3ff', '#3ddc97', '#ffd166', '#b07cff', '#ff9340'];
/* all pictures there are, by their names */
const newPool = d => d < 2 ? NEW_ICONS.map((x, i) => `${x}/${d ? '#e8ebfb' : NEW_COLS[i * 5 % 6]}`) : seqTo(5).flatMap(a => seqTo(4).flatMap(b => seqTo(3).flatMap(c => (d < 3 ? [0] : seqTo(4)).map(n => [a, b, c, n].join('/')))));
const newPic = (d, k) => { const p = k.split('/'); return d < 2 ? `<span style="color:${p[1]}">${icon(p[0], 40)}</span>` : patSVG({ shape: +p[0], color: +p[1], fill: +p[2], count: +p[3], turn: 0 }); };
/* a new picture that is close to an old one on Hard and Extra Hard: only one thing is different */
function makeNew(d, seen) {
  const cfg = NEW_CFG[d], pool = shuffle(newPool(d).filter(k => !seen.includes(k))); if (!pool.length) return null;
  const off = (a, b) => { const x = a.split('/'), y = b.split('/'); return x.filter((v, i) => v !== y[i]).length; };
  const fresh = (d > 1 && Math.random() < 0.75 && pool.find(k => seen.some(o => off(o, k) === 1))) || pool[0];
  const items = shuffle([fresh, ...shuffle(seen).slice(0, cfg.cap - 1)]);
  return { items, fresh, answer: items.indexOf(fresh) };
}
GAMES.push({
  id: 'fresh', name: "What's New?", tag: 'Memory', cat: 'mem', color: '#ff6fb1', icon: 'fresh', unit: 'rounds',
  blurb: 'Tap the picture you have not seen before.',
  how: ['First look at a few pictures and remember them.', 'Every round has one new picture. It is an old one from then on.', '3 lives. No hurry.'],
  modes: ['Pictures in color', 'Pictures without color', 'Shapes that look alike', 'Shapes that look very much alike'],
  start(ctx) {
    const d = ctx.d, cfg = NEW_CFG[d]; let seen = shuffle(newPool(d)).slice(0, cfg.first), q = null, won = 0, played = 0, lives = 3, lock = true;
    const hud = () => ctx.hud({ lives, score: won, label: 'rounds' });
    const show = (items, text, off) => { const n = items.length === 3 ? 3 : items.length <= 4 ? 2 : items.length <= 9 ? 3 : 4; ctx.stage.innerHTML = `<div class="nwg" style="--n:${n}">${items.map((k, i) => `<button class="opt" ${off ? 'disabled' : `data-act="pick" data-i="${i}"`} tabindex="-1">${newPic(d, k)}</button>`).join('')}</div><div class="qcap">${text}</div>`; };
    const over = () => ctx.end({ score: won, answered: played, correct: won, stats: [['Rounds', won], ['Pictures seen', seen.length]] });
    const next = () => { q = makeNew(d, seen); if (!q) { over(); return; } lock = false; show(q.items, `<b>One</b> of them is new. ${tx('Click', 'Tap')} it.`); };
    ctx.acts.pick = el => {
      if (lock) return; lock = true; played++;
      const i = +el.dataset.i, ok = i === q.answer, o = $$('.opt', ctx.stage); o[q.answer].classList.add('ok'); seen.push(q.fresh);
      if (ok) { won++; sfx('ok', Math.min(won, 8)); } else { lives--; sfx('bad'); o[i].classList.add('bad', 'shake'); $('.qcap', ctx.stage).innerHTML = 'You have seen that one. The green one is new.'; }
      hud(); ctx.later(lives > 0 ? next : over, ok ? 480 : 1900);
    };
    hud(); show(seen, 'Remember these', true); ctx.later(next, 1400 + cfg.first * 600);
  },
});
GOALS.fresh = [[10, 17, 25], [9, 15, 22], [7, 12, 18], [6, 10, 15]];
