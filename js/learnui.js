'use strict';
/* Screens for the three ways to learn: the faster way (faster.js), thinking tricks for the puzzles (think.js), memory tricks (memo.js). */

/* ==================== the faster way ==================== */
const fmtSecs = s => `${s < 10 ? Math.round(s * 10) / 10 : Math.round(s)}<small> s</small>`;
const fastAsk = x => /\?$/.test(x.t) ? `<b>${x.t}</b> That took you ${Faster.secs(x.secs)}.` : `<b>${x.t}</b> took you ${Faster.secs(x.secs)}.`;
/* on the result of a level: the slowest right sum, and how it goes quicker. The others come one after the other */
const fastCard = l => {
  if (!l || !l.length) return '';
  const x = l[0], T = x.id && trickOf(x.id), more = l.length - 1;
  return `<div class="fwc"><div class="fw-t"><h3>${icon('bolt', 14, true)} The faster way</h3>
    <p class="fw-was">${fastAsk(x)}</p>
    <p class="fw-way"><span>Quicker</span> ${Faster.line(x.steps)}</p></div>
    <div class="fw-b"><button class="btn ghost" data-act="fast">Try it once</button>${more || (T && trickLearned(T.id)) ? `<small>${more ? `${more} more after this` : 'You know this trick'}</small>` : ''}</div></div>`;
};
/* back = the result it came from, shown again without the music */
const fastGo = (list, screen, r) => () => { const back = () => go(screen, Object.assign({}, r, { quiet: true })); back.label = 'Back'; go('fast', { list, back }); };

/* the slow sum once more, now the quick way and step by step. Then a new one like it, alone and with the clock */
Screens.fast = ({ list, i = 0, back }) => {
  const x = list[i], T = x.id && trickOf(x.id), q = Faster.twin(x), last = i === list.length - 1;
  const S = makeSession({ title: 'The faster way', sub: T ? T.name : 'Step by step', color: '#ffd166', onQuit: back }), pad = S.pad({ max: 8 });
  let next = null;
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i><i></i>'; if (list.length > 1) S.hud({ text: `${i + 1} / ${list.length}` });
  const seg = (n, c) => { $$('i', S.bar)[n].className = c; };
  const onward = () => last ? back() : go('fast', { list, i: i + 1, back });
  const together = (s, n, head, after) => {
    S.keys = null; S.foot.classList.remove('off', 'waiting'); S.foot.classList.add('walk'); seg(n, 'cur');
    S.stage.innerHTML = `<div class="howto doing"><div class="ht-a">${head}</div><div class="ht-q big">${s.t}</div><div class="ht-s"></div><div class="ht-b"><button class="btn ghost sm" data-act="w-show">Show this step</button></div></div>`;
    walk(S, pad, $('.ht-s', S.stage), s.steps, {
      done: () => {
        sfx('ok', n); seg(n, 'ok');
        $('.ht-a', S.stage).innerHTML = `The answer: <b>${fmtAns(s)}</b>`;
        $('.ht-b', S.stage).innerHTML = `<button class="btn primary" data-act="goon">${n ? 'Go on' : 'Now a new one, on my own'} ${kbd('Enter')}</button>`;
        S.foot.classList.add('waiting');
        S.later(() => { next = () => { next = null; after(); }; }, 300);
      },
    });
  };
  const alone = () => {
    const from = performance.now() - S.away; seg(1, 'cur');
    showQuestion(S, pad, q, {
      cap: T ? `${T.name}: ${T.tip}` : 'The same way, step by step', skip: 'Do it with me',
      answer: v => {
        const ok = v !== null && sameNum(v, q.a), t = Math.round((performance.now() - S.away - from) / 100) / 10;
        pad.lock(true); pad.mark(ok ? 'ok' : 'bad'); seg(1, ok ? 'ok' : 'bad');
        const sk = $('.skip', S.stage); if (sk) sk.remove();
        Faster.done(q, ok, t); sfx(ok ? 'ok' : 'bad', 2);
        if (ok) { S.later(() => end(t), 480); return; }
        if (v !== null) pad.shake();
        const w = Faster.way(q);
        S.later(() => together({ ...q, steps: w ? w.steps : x.steps }, 1, v === null ? 'Together then' : `Not ${q.pre || ''}${v}${q.suf || ''}. Let's do it together.`, () => end(0)), v === null ? 0 : 520);
      },
    });
  };
  /* t = the seconds of the new sum, 0 when it was done together */
  const end = t => {
    const k = t ? x.secs / t : 0, say = !t ? 'Now you have done it twice. Next time you see one like it, try this way first.' : k >= 10 ? 'That is more than 10 times as fast.' : k >= 1.8 ? `That is about ${Math.round(k * 2) / 2} times as fast.` : k > 1.1 ? 'Faster already. It gets quicker each time you use it.' : 'New ways are slow at first. It gets quicker each time you use it.';
    pad.lock(true); pad.clear(); S.foot.classList.remove('walk', 'waiting'); S.foot.classList.add('off');
    S.stage.innerHTML = `<div class="howto fwe"><div class="gicon big">${icon('bolt', 40, true)}</div>
      ${t ? `<div class="fw-v"><div><b>${fmtSecs(x.secs)}</b><span>before</span></div>${icon('right', 24)}<div class="on"><b>${fmtSecs(t)}</b><span>the quick way</span></div></div>` : '<h2>Good work</h2>'}
      <p class="res-tip">${say}</p>
      <div class="res-btns"><button class="btn primary big" data-act="goon">${last ? 'Back to the result' : 'Next slow one'} ${kbd('Enter')}</button>${T && !trickLearned(T.id) ? `<button class="btn ghost" data-act="tr">${icon('bulb', 16)} Learn this trick</button>` : ''}</div></div>`;
    if (t) sfx('star');
    badgeToasts();
    S.later(() => { next = onward; }, 250);
    S.keys = e => { if (e.key === 'Enter' || e.key === ' ') { if (next) next(); return true; } return false; };
  };
  S.acts.tr = () => go('trick', { id: T.id, back });
  pad.onWait = () => { if (next) next(); };
  S.acts.goon = () => { if (next) next(); };
  together(x, 0, T ? `The quick way: ${T.tip[0].toLowerCase() + T.tip.slice(1)}` : 'The quick way, step by step', alone);
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};

/* ==================== the page Tricks: math, puzzles, memory ==================== */
let trickTab = 'math';
const allLearned = () => tricksLearned() + Think.learned() + Memo.learned();
const trickTabs = () => `<div class="lt" role="tablist">${[['math', 'Math', tricksLearned(), TRICKS.length], ['think', 'Puzzles', Think.learned(), Think.total()], ['memo', 'Memory', Memo.learned(), Memo.total()]].map(([k, name, n, all]) => `<button role="tab" aria-selected="${k === trickTab}" class="${k === trickTab ? 'on' : ''}" data-act="trick-tab" data-k="${k}"><b>${name}</b><small>${n} / ${all}</small></button>`).join('')}</div>`;
const thinkList = () => {
  const l = Think.order(), next = l.find(G => Think.next(G.id));
  return `<p class="lt-p">Small ideas that show you the next step. You try each one on three little boards.</p>
    <div class="lt-g">${l.map(G => { const n = Think.count(G.id), all = THINK[G.id].length; return `<button class="lcard ${n === all ? 'ok' : ''} ${next === G ? 'next' : ''}" data-act="open-think" data-id="${G.id}" style="--acc:${G.color}"><span class="gicon">${icon(G.icon, 23)}</span><span class="lc-t"><b>${G.name}</b><small>${n === all ? 'All learned' : n ? `Next: ${Think.next(G.id).name}` : THINK[G.id][0].name}</small></span><span class="lc-n">${n === all ? icon('check', 17) : `${n}/${all}`}</span></button>`; }).join('')}</div>`;
};
const memoBest = M => { const b = Memo.best(M.id); return b ? `Best: ${b} ${b === 1 ? M.unit.replace(/s$/, '') : M.unit}` : `Goal: ${M.goal.toLowerCase()}`; };
const memoList = () => `<p class="lt-p">The same methods that memory champions use, in small steps.</p>
    <div class="lt-g wide">${MEMO.map(M => { const n = Memo.count(M.id), all = M.lessons.length; return `<button class="lcard big ${n === all && Memo.best(M.id) >= M.most ? 'ok' : ''}" data-act="open-memo" data-id="${M.id}" style="--acc:${M.color}"><span class="gicon">${icon(M.icon, 26)}</span><span class="lc-t"><b>${M.name}</b><small>${M.blurb}</small><em>${memoBest(M)}</em></span><span class="lc-n">${n === all ? icon('check', 17) : `${n}/${all}`}</span></button>`; }).join('')}</div>`;

/* one page with a list of small lessons: the thinking tricks of a game, or a memory course. items: [{ name, text, ok }] */
const lessonPage = ({ color, ic, name, sub, back, items, main, more = '', under = '' }) => {
  const next = items.findIndex(x => !x.ok);
  return `<div class="page narrow" style="--acc:${color}"><div class="gintro llist">
      <button class="btn ghost sm gback" data-act="leave">${icon('left', 16)} ${back}</button>
      <div class="gicon big">${icon(ic, 38)}</div>
      <h1>${name}</h1><p class="gblurb">${sub}</p>
      <div class="ll">${items.map((x, i) => `<button class="ll-i ${x.ok ? 'ok' : ''} ${i === next ? 'next' : ''}" data-act="lesson" data-i="${i}"><i>${x.ok ? icon('check', 15) : i + 1}</i><span><b>${x.name}</b><small>${x.text}</small></span>${icon('right', 17)}</button>`).join('')}</div>
      ${main || more ? `<div class="lbtns">${main ? `<button class="btn primary big" data-act="main">${main} ${kbd('Enter')}</button>` : ''}${more}</div>` : ''}
      ${under}
    </div></div>`;
};
/* the last page of a lesson: learned, or once more with new boards */
const lessonEnd = ({ ok, name, text, end, onEnd, more = [] }) => ({
  html: `<div class="hwg ${ok ? '' : 'again'}">${icon(ok ? 'check' : 'undo', 34)}</div><h2>${ok ? `You know it now: ${name}` : 'Almost. Once more?'}</h2><p>${text}</p>${more.length ? `<div class="hmore">${more.map(([t], i) => `<button class="btn ghost" data-act="h-x" data-x="${i}">${t}</button>`).join('')}</div>` : ''}`,
  end, onEnd, acts: more.map(x => x[1]),
});

/* ==================== thinking tricks for the puzzles ==================== */
Screens.think = ({ id, back }) => {
  const G = GAMES.find(g => g.id === id), l = THINK[id], next = Think.next(id), leave = back || (() => { trickTab = 'think'; go('tricks'); });
  UI.root.innerHTML = lessonPage({
    color: G.color, ic: G.icon, name: G.name, sub: next ? 'Learn to see the next step by yourself.' : `You know all ${l.length} tricks. Now use them.`, back: back ? back.label || G.name : 'Tricks',
    items: l.map(t => ({ name: t.name, text: t.short || t.idea.split(/(?<=[.?!]) /)[0], ok: Think.got(id, t.id) })),
    main: next ? (Think.count(id) ? 'Next trick' : 'Show me the first one') : `Play ${G.name}`,
    more: next ? `<button class="btn ghost big" data-act="play">Play ${G.name}</button>` : '',
  });
  const play = () => go('game', id), open = t => openThink(id, t.id, { back }), main = () => next ? open(next) : play();
  return { acts: { leave, main, play, lesson: el => open(l[+el.dataset.i]) }, onKey: e => { if (e.key === 'Enter') { main(); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};
/* one trick: the idea with a solved example, three small boards to try, the end */
function openThink(id, t, { back } = {}) {
  const G = GAMES.find(g => g.id === id), T = Think.of(id, t), ex = T.make(0), done = ex.ok || ex.any.slice(0, 1), list = () => go('think', { id, back }), was = Think.got(id, t);
  const idea = { t: T.name, p: T.idea, pic: () => `<div class="hex">${ex.eg ? ex.eg() : ex.pic(done)}</div>`, say: ex.egSay || `<b>${ex.t}</b> ${ex.yes}` };
  openPages({
    name: G.name, sub: was ? 'Thinking trick' : `Trick ${THINK[id].indexOf(T) + 1} of ${THINK[id].length}`, color: G.color, careful: true, onClose: list,
    steps: [idea, ...seqTo(Think.TRIES).map(k => T.make(k))],
    last: helped => {
      const again = () => { list(); openThink(id, t, { back }); };
      if (helped) return lessonEnd({ ok: false, text: 'Try it on three new boards. The trick is yours when you find all of them alone.', end: `Try new boards`, onEnd: again, more: [['All tricks', list]] });
      Store.mark(Think.key(id, t), 1); Store.save();
      const next = Think.next(id), n = Think.count(id); setTimeout(() => { sfx('star'); badgeToasts(); }, 120);
      return lessonEnd({ ok: true, name: T.name, text: next ? `${n} of ${THINK[id].length} tricks for ${G.name}. Look for it in your next game.` : `These were all ${n} tricks for ${G.name}. Now you see much more on every board.`,
        end: next ? `Next: ${next.name}` : `Play ${G.name}`, onEnd: next ? () => { list(); openThink(id, next.id, { back }); } : () => go('game', id), more: [['All tricks', list], ...(next ? [[`Play ${G.name}`, () => go('game', id)]] : [])] });
    },
  });
}
/* the button on the start page of a game, next to How to play */
const learnBtn = id => THINK[id] ? `<button class="btn ghost howb" data-act="think">${icon('bulb', 17)} ${Think.next(id) ? `Tricks <small>${Think.count(id)}/${THINK[id].length}</small>` : 'Tricks'}</button>` : id === 'memory' ? `<button class="btn ghost howb" data-act="think">${icon('bulb', 17)} Tricks <small>${Memo.count('num')}/${Memo.of('num').lessons.length}</small></button>` : '';
const howRow = id => { const b = learnBtn(id); return b ? `<div class="hbtns">${Lesson.button(id).replace(icon('bulb', 17), icon('steps', 17))}${b}</div>` : Lesson.button(id); };
const learnGo = (id, arg) => () => { const back = () => go('game', arg === undefined ? id : arg); back.label = GAMES.find(g => g.id === id).name; if (THINK[id]) go('think', { id, back }); else go('memo', { id: 'num', back }); };

/* ==================== memory tricks ==================== */
const MEMO_TEST = { num: [0], list: [5, 10, 15], names: [4, 6, 8] };
Screens.memo = ({ id, back }) => {
  const M = Memo.of(id), next = Memo.next(id), leave = back || (() => { trickTab = 'memo'; go('tricks'); }), best = Memo.best(id), sizes = MEMO_TEST[id], want = sizes.find(n => n > best) || sizes[sizes.length - 1];
  UI.root.innerHTML = lessonPage({
    color: M.color, ic: M.icon, name: M.name, sub: M.blurb, back: back ? back.label : 'Tricks',
    items: M.lessons.map(l => ({ name: l.name, text: l.text, ok: Memo.got(id, l.id) })),
    main: next ? (Memo.count(id) ? 'Next lesson' : 'Start') : '',
    under: `<div class="mtest ${next ? '' : 'now'}"><div><b>${icon('trophy', 17)} ${M.test.name}</b><small>${M.test.text} ${best ? `<em>${memoBest(M)}</em>` : ''}</small></div>
      <div class="mt-b">${sizes.map(n => `<button class="btn ${!next && (sizes.length < 2 || n === want) ? 'primary' : 'ghost'}" data-act="test" data-n="${n}">${n ? `${n} ${M.unit}` : 'Start the test'}${n && best >= n ? ` ${icon('check', 14)}` : ''}</button>`).join('')}</div></div>${next ? '' : `<p class="ex-when">${icon('bulb', 14)} ${M.test.real}</p>`}`,
  });
  const test = n => go({ num: 'memoNum', list: 'memoShop', names: 'memoNames' }[id], { n, back }), open = l => openMemo(id, l.id, { back }), main = () => next ? open(next) : test(want);
  return { acts: { leave, main, lesson: el => open(M.lessons[+el.dataset.i]), test: el => test(+el.dataset.n) }, onKey: e => { if (e.key === 'Enter') { main(); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};
function openMemo(id, l, { back } = {}) {
  const M = Memo.of(id), L = M.lessons.find(x => x.id === l), list = () => go('memo', { id, back });
  openPages({
    name: M.name, sub: `Lesson ${M.lessons.indexOf(L) + 1} of ${M.lessons.length}`, color: M.color, careful: true, onClose: list, steps: L.make(),
    last: helped => {
      if (helped) return lessonEnd({ ok: false, text: 'Do it once more with new ones. It gets easier every time.', end: 'Once more', onEnd: () => { list(); openMemo(id, l, { back }); }, more: [['All lessons', list]] });
      Store.mark(Memo.key(id, l), 1); Store.save();
      const next = Memo.next(id), n = Memo.count(id); setTimeout(() => { sfx('star'); badgeToasts(); }, 120);
      return lessonEnd({ ok: true, name: L.name, text: next ? `${n} of ${M.lessons.length} lessons done.` : `That was the last lesson. Now the real thing: ${M.goal.toLowerCase()}.`, end: next ? `Next: ${next.name}` : M.test.name, onEnd: next ? () => { list(); openMemo(id, next.id, { back }); } : () => go({ num: 'memoNum', list: 'memoShop', names: 'memoNames' }[id], { n: MEMO_TEST[id][0], back }), more: [['All lessons', list]] });
    },
  });
}
/* the frame of the three tests: a stage, one main button, Enter presses it */
function memoSession(id, title, sub, back) {
  const M = Memo.of(id), leave = () => go('memo', { id, back }), S = makeSession({ title, sub, color: M.color, onQuit: leave });
  let main = null;
  S.foot.classList.add('off');
  S.leaveTo = leave; S.go = (html, f) => { main = null; S.stage.innerHTML = html; S.stage.scrollTop = 0; S.later(() => { main = f || null; }, 200); };
  S.acts.main = () => { const f = main; if (f) { main = null; f(); } };
  S.keys = e => { if (e.key === 'Enter' || (e.key === ' ' && !S.padObj)) { S.acts.main(); return true; } return false; };
  S.main = (t, cls = '') => `<button class="btn primary big ${cls}" data-act="main">${t} ${kbd('Enter')}</button>`;
  S.done = () => ({ acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey });
  return S;
}
/* --- numbers: 4 digits, then 2 more every time --- */
let memoPics = null;                                                          // show the pictures under the digits?
Screens.memoNum = ({ back }) => {
  const M = Memo.of('num'), from = Memo.best('num'), S = memoSession('num', 'Number test', 'Pairs and pictures', back); let n = clamp(from - 4, 4, 12), miss = 0, top = 0, l = [];
  if (memoPics === null) memoPics = from < 8;
  const pad = S.pad({ max: 20, dot: false }), cells = (f, big) => `<div class="mnum big n${l.length}">${l.map((p, i) => f(p, i)).join('')}</div>`, off = on => S.foot.classList.toggle('off', on);
  const look = () => {
    l = makeDigits(n); off(true); pad.lock(true); pad.clear(); pad.mark(null); S.hud({ score: top || from, label: top ? 'digits' : 'best' });
    const show = () => S.go(`<div class="mstage"><h2>${n} digits</h2><p>Take your time. One scene for every pair.</p>${cells(p => `<b>${p}<small>${memoPics ? digitEmo(p).join('') : ''}</small></b>`)}<button class="tlink tli" data-act="pics">${icon(memoPics ? 'eyeoff' : 'eye', 16)} ${memoPics ? 'Hide the pictures' : 'Show the pictures'}</button>${S.main('I have it')}</div>`, ask);
    S.acts.pics = () => { memoPics = !memoPics; sfx('key'); show(); }; show(); sfx('pop');
  };
  const ask = () => {
    off(false); pad.max = n; pad.lock(false); pad.placeholder('?');
    const slots = v => cells((p, i) => { const s = v.slice(i * 2, i * 2 + 2); return `<b class="${s.length === 2 ? 'on' : s ? 'cur' : ''}">${s || '·'}</b>`; });
    const draw = v => { S.stage.innerHTML = `<div class="mstage typing"><p>Play your film and type the number.</p>${slots(v)}</div>`; }; draw('');
    pad.onInput = v => { draw(v); if (v.length === n) { pad.lock(true); S.later(() => check(v), 260); } };
  };
  const check = v => {
    const ok = v === l.join(''); off(true);
    if (ok) { top = Math.max(top, n); const best = n > Memo.best('num'); Store.mark('mb:num', n); Store.save(); sfx(n >= 12 && best ? 'win' : 'star'); if (n === M.most && best) celebrate(); badgeToasts(); S.hud({ score: top, label: 'digits' }); }
    else { miss++; sfx('bad'); }
    const bad = l.map((p, i) => v.slice(i * 2, i * 2 + 2) !== p), end = (ok && n >= 20) || (!ok && miss > 1);
    S.go(`<div class="mstage"><h2 class="${ok ? 'good' : ''}">${ok ? (n === M.most ? 'Twelve digits. Wow!' : `Right. ${n} digits!`) : 'Not quite'}</h2><p>${ok ? (n === M.most ? 'Most people stop at seven.' : 'Two more now?') : 'This was the number:'}</p>${cells((p, i) => `<b class="${ok || !bad[i] ? 'ok' : 'no'}">${p}<small>${digitEmo(p).join('')}</small></b>`)}
      ${ok ? '' : `<div class="mlines">${l.map((p, i) => bad[i] ? `<div class="mline st"><span><span class="memo2">${digitEmo(p).join('')}</span></span><p><b>${p}</b> ${digitScene(p)}</p></div>` : '').join('')}</div>`}
      ${S.main(end ? 'See the result' : ok ? `${n + 2} digits` : `Once more with ${n}`)}</div>`, () => { if (end) { go('memoEnd', { id: 'num', got: top, before: from, back }); return; } if (ok) n += 2; look(); });
  };
  look();
  return S.done();
};
/* --- the shopping list: 5, 10 or 15 things --- */
Screens.memoShop = ({ n = 5, back }) => {
  const S = memoSession('list', 'Shopping test', `${n} things`, back), per = n / 5, L = makeShop(per), from = Memo.best('list'), all = L.flat(), extra = shuffle(SHOP.filter(x => !all.includes(x))); let right = 0; const miss = [];
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i>'.repeat(5); const seg = (i, c) => { $$('i', S.bar)[i].className = c; };
  const look = p => { seg(p, 'cur'); S.go(`<div class="mstage"><div class="mbig">${HOME_WAY[p].e}</div><h2>${HOME_WAY[p].name}</h2><div class="mlines">${L[p].map((x, k) => `<div class="mline"><span>${x.e}</span><p>${shopDoes(x, p, k).replace(new RegExp(`^The ${x.name}`), `<b>The ${x.name}</b>`)}</p></div>`).join('')}</div>${S.main(p < 4 ? 'Next place' : 'I have them all')}</div>`, () => { sfx('pop'); if (p < 4) look(p + 1); else { $$('i', S.bar).forEach(x => { x.className = ''; }); S.go(`<div class="mstage"><div class="gicon big">${icon('home', 38)}</div><h2>Now walk back in</h2><p>Go from place to place in your head. What happens there?</p>${S.main('Open the front door')}</div>`, () => ask(0)); } }); };
  const ask = p => {
    const mine = L[p], tiles = shuffle([...mine, ...shuffle([...all.filter(x => !mine.includes(x)), ...extra]).slice(0, (per > 1 ? 9 : 6) - per)]), got = new Set(); let locked = false; seg(p, 'cur');
    S.go(`<div class="mstage"><div class="mbig">${HOME_WAY[p].e}</div><h2>${HOME_WAY[p].name}</h2><p>${per > 1 ? `Pick the ${per} things that are here.` : 'What is here?'}</p><div class="mtls ${tiles.length === 9 ? 'g3' : ''}">${tiles.map((x, i) => `<button class="hc mtl" data-act="t" data-i="${i}"><span class="mth"><span>${x.e}</span><small>${x.name}</small></span></button>`).join('')}</div><div class="mafter"></div></div>`);
    S.acts.t = el => {
      if (locked) return; const i = +el.dataset.i; if (got.has(i)) got.delete(i); else got.add(i); el.classList.toggle('sel', got.has(i)); sfx('key'); if (got.size < per) return;
      locked = true; S.later(() => {
        const ok = [...got].filter(k => mine.includes(tiles[k])).length, full = ok === per; right += ok; seg(p, full ? 'ok' : 'bad'); sfx(full ? 'ok' : 'bad', p); S.hud({ score: right, label: `of ${(p + 1) * per}` });
        $$('.mtl', S.stage).forEach((b, k) => { const m = mine.includes(tiles[k]); b.classList.remove('sel'); b.classList.add(m ? (got.has(k) ? 'good' : 'miss') : got.has(k) ? 'bad' : 'dim'); });
        const on = () => p < 4 ? ask(p + 1) : go('memoEnd', { id: 'list', got: right, of: n, miss, before: from, back });
        if (full) { S.later(on, 900); return; }
        const lost = mine.map((x, k) => [x, k]).filter(([x]) => ![...got].some(k => tiles[k] === x)); lost.forEach(([x, k]) => miss.push([x.e, shopDoes(x, p, k)]));
        const f = S.stage.querySelector('.mafter'); f.innerHTML = `<p>${lost.map(([x, k]) => `${x.e} ${shopDoes(x, p, k)}`).join('<br>')}</p>${S.main(p < 4 ? 'Next place' : 'See the result')}`; S.acts.main = () => on();
      }, 240);
    };
  };
  const base = S.acts.main, wrap = S.go; S.go = (h, f) => { S.acts.main = base; wrap(h, f); };                // after a wrong place the button goes on at once
  look(0);
  return S.done();
};
/* --- names: 4, 6 or 8 new people --- */
Screens.memoNames = ({ n = 4, back }) => {
  const S = memoSession('names', 'Party test', `${n} new people`, back), P = makePeople(n), Q = shuffle(P), from = Memo.best('names'), extra = shuffle(NAME_PICS.filter(x => !P.some(p => p.name === x.name))).map(x => x.name); let right = 0; const miss = [];
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i>'.repeat(n); const seg = (i, c) => { $$('i', S.bar)[i].className = c; };
  const base = S.acts.main, wrap = S.go; S.go = (h, f) => { S.acts.main = base; wrap(h, f); };
  const meet = (i, help) => { const p = P[i]; seg(i, 'cur'); S.go(`<div class="mstage"><div class="mperson big">${faceSVG(p)}<b>${p.name}${help ? ` ${p.e}` : ''}</b><p>${help ? nameIdea(p) : `<button class="tlink tli" data-act="idea">${icon('bulb', 16)} Show me an idea</button>`}</p></div>${S.main(i < n - 1 ? 'Next person' : 'I know them all')}</div>`, () => { sfx('pop'); if (i < n - 1) meet(i + 1); else { $$('i', S.bar).forEach(x => { x.className = ''; }); S.go(`<div class="mstage"><div class="gicon big">${icon('who', 38)}</div><h2>An hour later…</h2><p>They come back, in another order. Who is who?</p>${S.main('Say hello')}</div>`, () => ask(0)); } }); S.acts.idea = () => { sfx('key'); meet(i, true); }; };
  const ask = i => {
    const p = Q[i], names = shuffle([p.name, ...shuffle([...P.filter(x => x !== p).map(x => x.name), ...extra.slice(0, 2)]).slice(0, 5)]); let locked = false; seg(i, 'cur');
    S.go(`<div class="mstage"><div class="mperson big">${faceSVG(p)}</div><h2>Who is this?</h2><div class="mtls">${names.map(x => `<button class="hc mtl nm" data-act="t" data-k="${x}">${x}</button>`).join('')}</div><div class="mafter"></div></div>`);
    S.acts.t = el => {
      if (locked) return; locked = true; const ok = el.dataset.k === p.name; if (ok) right++; else miss.push([p.e, `<b>${p.name}</b> ${nameIdea(p)}`, p]); seg(i, ok ? 'ok' : 'bad'); sfx(ok ? 'ok' : 'bad', i); S.hud({ score: right, label: `of ${i + 1}` });
      $$('.mtl', S.stage).forEach(b => b.classList.add(b.dataset.k === p.name ? 'good' : b === el ? 'bad' : 'dim'));
      const on = () => i < n - 1 ? ask(i + 1) : go('memoEnd', { id: 'names', got: right, of: n, miss, before: from, back });
      if (ok) { S.later(on, 850); return; }
      S.stage.querySelector('.mafter').innerHTML = `<p>${p.e} ${nameIdea(p)}</p>${S.main(i < n - 1 ? 'Next person' : 'See the result')}`; S.acts.main = on;
    };
  };
  meet(0, !from);
  return S.done();
};
/* --- how it went --- */
Screens.memoEnd = ({ id, got, of, miss = [], before, back }) => {
  const M = Memo.of(id), full = of && got === of; Store.mark('mb:' + id, got); Store.save();
  const best = got > before, sizes = MEMO_TEST[id], bigger = full && sizes.find(n => n > of), leave = () => go('memo', { id, back }), screen = { num: 'memoNum', list: 'memoShop', names: 'memoNames' }[id];
  const say = id === 'num' ? (got >= 12 ? 'Most people stop at seven digits.' : got ? 'Every pair is one little scene. The sillier, the longer it stays.' : 'Go slower. See every scene for two seconds.') : full ? (bigger ? 'Nothing was missing. Ready for more?' : 'All of them, without any paper.') : got > of * 0.6 ? 'Very good. Make the pictures sillier, then nothing gets lost.' : 'Take more time for every picture. Really see it for a moment.';
  const main = bigger ? [`Now ${bigger}`, () => go(screen, { n: bigger, back })] : ['Once more', () => go(screen, { n: of, back })];
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${M.color}"><div class="res-card pass">
      <div class="res-sub">${M.name} · ${M.test.name}</div>
      ${best && got ? `<div class="newbest">${icon('trophy', 15)} ${before ? 'New best!' : 'Your first result'}</div>` : ''}
      <div class="res-score"><b>${got}${of ? `<small> / ${of}</small>` : ''}</b><span>${M.unit}</span></div>
      <p class="res-tip">${say}</p>
      ${miss.length ? `<div class="mistakes"><h3>${id === 'names' ? 'Say hello again' : 'These got lost'}</h3><div class="mlines">${miss.map(([e, t, p]) => `<div class="mline ${p ? 'pf' : ''}"><span>${p ? faceSVG(p) : e}</span><p>${t}</p></div>`).join('')}</div></div>` : ''}
      <div class="res-btns"><button class="btn primary big" data-act="main">${main[0]} ${kbd('Enter')}</button><button class="btn ghost" data-act="leave">All lessons</button></div>
      <p class="ex-when">${icon('bulb', 14)} ${M.test.real}</p>
    </div></div>`;
  setTimeout(() => sfx(got ? 'win' : 'star'), 200); if ((full && of === M.most) || (id === 'num' && got >= 12 && best)) celebrate();
  badgeToasts();
  return { acts: { main: main[1], leave }, onKey: e => { if (e.key === 'Enter') { main[1](); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};
