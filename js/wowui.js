'use strict';
/* The screens that came with version 3.0: See why it works, Find the mistake, Your way, Mind rating, Two on one screen */

/* ---------- See why it works ---------- */
const SEE_C = ['c0', 'c1', 'c2', 'c3'];
/* puts one stage of a picture on the screen. Pieces that were there already move to their new place */
function seeDraw(host, stage) {
  const old = host._els || (host._els = new Map()), still = Polish.still(), now = new Set();
  for (const p of stage.it) {
    let el = old.get(p.id); const fresh = !el;
    if (fresh) { el = document.createElement('div'); el.innerHTML = '<span></span>'; host.appendChild(el); old.set(p.id, el); }
    const cls = `sp ${SEE_C[p.c % 4]} ${p.k}`, t = el.firstChild;
    el.style.left = p.x / See.W * 100 + '%'; el.style.top = p.y / See.H * 100 + '%'; el.style.width = p.w / See.W * 100 + '%'; el.style.height = p.h / See.H * 100 + '%';
    if (t.textContent !== p.t) { t.textContent = p.t; if (!fresh && !still) { t.classList.remove('chg'); void t.offsetWidth; t.classList.add('chg'); } }
    if (fresh && !still) { el.className = cls; void el.offsetWidth; }
    el.className = cls + ' in'; now.add(p.id);
  }
  for (const [id, el] of old) if (!now.has(id)) { old.delete(id); el.classList.remove('in'); if (still) el.remove(); else setTimeout(() => el.remove(), 420); }
}
Screens.see = ({ id, s, back }) => {
  const T = id && trickOf(id), x = s ? Ask.read(s) : null, st = T ? See.of(id) : See.sum2(x), G = T ? TRICK_GROUPS[T.g] : { color: ASK_C };
  const leave = back || (() => (T ? go('trick', { id }) : go('ask', { s })));
  if (!st) { leave(); return {}; }
  let i = 0;
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="gintro lesson seep">
      <button class="btn ghost sm gback" data-act="leave">${icon('left', 16)} ${back && back.label ? back.label : T ? T.name : 'Your sum'}</button>
      <div class="intro-badge">${icon('eye', 15)} See why it works</div>
      <h1 class="see-q ${(T ? trickEg(T) : x.t).length > 15 ? 'long' : ''}">${T ? trickEg(T) : x.t}</h1>
      <div class="see-pic" data-act="pic"></div>
      <p class="see-say"></p>
      <div class="see-dots">${st.map(() => '<i></i>').join('')}</div>
      <div class="lbtns see-b"><button class="btn ghost big" data-act="prev">${icon('left', 16)} Back</button><button class="btn primary big" data-act="next"></button></div>
    </div>
  </div>`;
  const pic = $('.see-pic'), say = $('.see-say'), nb = $('[data-act="next"]'), pb = $('[data-act="prev"]');
  const draw = () => {
    const last = i === st.length - 1;
    seeDraw(pic, st[i]); say.textContent = st[i].say;
    if (!Polish.still()) { say.classList.remove('chg'); void say.offsetWidth; say.classList.add('chg'); }
    $$('.see-dots i').forEach((d, k) => { d.className = k === i ? 'on' : k < i ? 'was' : ''; });
    nb.innerHTML = last ? `Got it ${kbd('Enter')}` : `Next ${kbd('Enter')}`; pb.disabled = !i;
    if (last && T && Store.mark('sw:' + id, 1)) Store.save();
  };
  const next = () => { if (i === st.length - 1) { leave(); return; } i++; sfx('key'); draw(); }, prev = () => { if (i) { i--; sfx('key'); draw(); } };
  draw();
  return { acts: { leave, next, prev, pic: () => { if (i < st.length - 1) next(); } }, onKey: e => {
    if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') { next(); return true; }
    if (e.key === 'ArrowLeft') { prev(); return true; }
    if (e.key === 'Escape') { leave(); return true; }
    return false;
  } };
};

/* ---------- Find the mistake ---------- */
const spotCard = () => { const n = Spot.found(); return `<button class="wcard fcard" style="--c:${SPOT_C}" data-act="open-spot"><span class="wc-i">${icon('flag', 24)}</span><span class="wc-t"><b>Find the mistake</b><small>A sum is worked out step by step. One step is wrong. Find it.</small></span><span class="wc-r">${n ? `<b>${n}</b> found` : 'Play'} ${icon('right', 16)}</span></button>`; };
Screens.spot = ({ back } = {}) => {
  const leave = back || (() => go('practice')), TXT = ['Two or three short steps. Plus, minus and small times sums.', 'Percent, halving and counting up.', 'Big times sums and the fast tricks.'];
  const items = Spot.LEVELS.map((name, lv) => ({ name, ok: Spot.best(lv) >= 4, text: !Spot.open(lv) ? `Opens when you find 4 of ${Spot.N} on ${Spot.LEVELS[lv - 1]}.` : `${TXT[lv]}${Spot.best(lv) ? ` Best: ${Spot.best(lv)} of ${Spot.N}.` : ''}` }));
  const top = Math.max(...[0, 1, 2].filter(Spot.open)), play = lv => { if (Spot.open(lv)) go('spotRound', { lv, back }); else { sfx('bad'); toast(`<span class="bic">${icon('lock', 18)}</span><span><small>${Spot.LEVELS[lv]}</small><b>Find 4 of ${Spot.N} on ${Spot.LEVELS[lv - 1]} first</b></span>`, SPOT_C); } };
  UI.root.innerHTML = lessonPage({
    color: SPOT_C, ic: 'flag', name: 'Find the mistake', sub: 'Somebody worked out a sum in steps, and one step is wrong. Who can check a sum makes fewer mistakes of their own.', back: back && back.label ? back.label : 'Practice',
    items, main: `Play ${Spot.LEVELS[top]}`,
  });
  $$('.ll-i', UI.root).forEach((b, lv) => { if (!Spot.open(lv)) { b.classList.add('shut'); $('i', b).innerHTML = icon('lock', 13); } b.classList.toggle('next', lv === top); });
  return { acts: { leave, main: () => play(top), lesson: el => play(+el.dataset.i) }, onKey: e => { if (e.key === 'Enter') { play(top); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};
Screens.spotRound = (arg = {}) => {
  const lv = arg.lv || 0, list = () => go('spot', { back: arg.back }), qs = Spot.round(lv), N = qs.length;
  const S = makeSession({ title: 'Find the mistake', sub: `${Spot.LEVELS[lv]} · one step is wrong`, color: SPOT_C, onQuit: list, again: () => go('spotRound', arg) });
  let i = 0, right = 0, secs = 0, next = null, locked = false;
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i>'.repeat(N); S.foot.className = 'pfoot off';
  const seg = c => { $$('i', S.bar)[i].className = c; };
  const finish = () => {
    const was = Spot.best(lv), shut = lv < 2 && !Spot.open(lv + 1);
    Spot.save(lv, right); Store.round(N, right, secs); Store.save();
    go('spotEnd', { lv, right, secs, fresh: right > was && was > 0, back: arg.back, opened: shut && Spot.open(lv + 1) });
  };
  const ask = () => {
    const q = qs[i], from = performance.now() - S.away, m = q.money ? '$' : '';
    next = null; locked = false; S.hud({ text: `${i + 1} / ${N}` }); seg('cur');
    S.stage.innerHTML = `<div class="abq spq"><div class="qcap">One step is wrong. ${tx('Click', 'Tap')} it.</div><div class="ht-q big">${q.t}</div>
      <div class="sp-rows">${q.rows.map(([l, v], k) => `<button class="sp-row" data-act="pick" data-k="${k}" tabindex="-1"><i>${k + 1}</i><span>${l}</span><b>= ${v}</b></button>`).join('')}
        <div class="sp-end">So the answer would be <b>${m}${q.got}</b></div></div>
      <div class="w-say" aria-live="polite"></div><div class="w-go"></div></div>`;
    const take = k => {
      if (locked || S.paused || !(k >= 0 && k < q.rows.length)) return; locked = true;
      const ok = k === q.bad; let gone = false;
      secs += (performance.now() - S.away - from) / 1000;
      $$('.sp-row', S.stage).forEach((b, j) => {
        if (j === q.bad) { b.classList.add(ok ? 'yes' : 'bad'); $('b', b).innerHTML = `= <s>${q.rows[j][1]}</s> <u>${q.fix}</u>`; }
        else if (j === k) b.classList.add('miss'); else if (j > q.bad) b.classList.add('carry');
      });
      $('.sp-end', S.stage).innerHTML = `The right answer: ${q.t} = <b>${m}${q.a}</b>`; $('.sp-end', S.stage).classList.add('fix');
      seg(ok ? 'ok' : 'bad'); if (ok) right++; sfx(ok ? 'ok' : 'bad', right);
      $('.w-say', S.stage).innerHTML = `<span class="ab-l">${ok ? '<b>Found it.</b>' : k > q.bad ? `It was step ${q.bad + 1}. Step ${k + 1} only goes on with the wrong number.` : `It was step ${q.bad + 1}. Step ${k + 1} is right.`}</span><small>${q.why}</small>`;
      const on = () => { if (gone) return; gone = true; next = null; i++; if (i < N) ask(); else finish(); };
      $('.w-go', S.stage).innerHTML = `<button class="btn primary" data-act="goon">${i === N - 1 ? 'Finish' : 'Next'} ${kbd('Enter')}</button>`;
      S.later(() => { next = on; }, 300);
    };
    S.acts.pick = b => take(+b.dataset.k);
    S.keys = e => {
      if (/^[1-4]$/.test(e.key)) { take(+e.key - 1); return true; }
      if (e.key === 'Enter' || e.key === ' ') { if (next) next(); return true; }
      return false;
    };
  };
  S.acts.goon = () => { if (next) next(); };
  ask();
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};
Screens.spotEnd = r => {
  const N = Spot.N, all = r.right === N, good = r.right >= 4, list = () => go('spot', { back: r.back }), again = () => go('spotRound', { lv: r.lv, back: r.back }), harder = () => go('spotRound', { lv: r.lv + 1, back: r.back });
  const tip = r.opened ? `That opens ${Spot.LEVELS[r.lv + 1]}.` : all ? 'Every mistake found. Nothing gets past you.' : good ? 'A good eye. Check your own sums the same way.' : 'Do each step again in your head. The wrong one does not add up.';
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${SPOT_C}">
    <div class="res-card pass">
      <div class="res-sub">Find the mistake · ${Spot.LEVELS[r.lv]}</div>
      <div class="gicon big">${icon('flag', 40)}</div>
      <h1>${r.right} of ${N} found</h1>
      <p class="res-tip">${tip}<br>${r.fresh ? 'That is a new best.' : `It took ${fmtTime(Math.round(r.secs))}. Best: ${Spot.best(r.lv)} of ${N}.`}</p>
      <div class="res-btns">
        <button class="btn primary big" data-act="${r.opened ? 'harder' : 'again'}">${r.opened ? `Try ${Spot.LEVELS[r.lv + 1]}` : 'Once more'} ${kbd('Enter')}</button>
        <button class="btn ghost" data-act="list">Levels</button>
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(all ? 'win' : 'star'), 200); if (all || r.opened || (r.fresh && good)) celebrate();
  badgeToasts();
  const main = r.opened ? harder : again, t0 = performance.now();
  return { acts: { again, list, harder }, onKey: e => { if (e.key === 'Enter') { if (performance.now() - t0 > 400) main(); return true; } if (e.key === 'Escape') { list(); return true; } return false; } };
};

/* ---------- Your way ---------- */
const mineCard = () => { const n = Mine.count(); return `<button class="wcard fcard" style="--c:${MINE_C}" data-act="open-mine"><span class="wc-i">${icon('steps', 24)}</span><span class="wc-t"><b>Your way</b><small>Solve a sum in your own steps. Then see if my way is shorter.</small></span><span class="wc-r">${n ? `<b>${n}</b> solved` : 'Try it'} ${icon('right', 16)}</span></button>`; };
/* arg.i: one sum of the list. Without it: the next one the player has not solved */
Screens.mine = (arg = {}) => {
  const leave = arg.back || (() => go('tricks', 'math')), at = arg.i !== undefined ? arg.i : Mine.at(), x = Mine.sum(at);
  const S = makeSession({ title: 'Your way', sub: 'Easy steps to the answer', color: MINE_C, onQuit: leave });
  S.direct = true; S.bar.style.visibility = 'hidden';
  const K = ['1', '2', '3', '+', '−', '4', '5', '6', '×', '÷', '7', '8', '9', '.', 'back', '0'], T = Mine.theirs(x);
  let steps = [], s = '', next = null, lastTouch = -1e6;
  const rows = () => steps.map((t, k) => `<div class="st-r mn-r"><i>${k + 1}</i><span>${stepIs(t.t)} <button class="mn-v" data-act="m-use" data-v="${t.v}" tabindex="-1" title="Use this number">${t.v}</button></span>${k === steps.length - 1 ? `<button class="mn-x" data-act="m-undo" tabindex="-1" aria-label="Take this step back" title="Take this step back">${icon('undo', 15)}</button>` : ''}</div>`).join('');
  const type = () => {
    next = null; S.foot.className = 'pfoot';
    S.foot.innerHTML = `<div class="pad askp minep">${K.map(k => `<button class="key ${/[+−×÷]/.test(k) ? 'op' : ''}" data-k="${k}" ${k === 'back' ? 'aria-label="Delete"' : ''} tabindex="-1">${k === 'back' ? icon('back', 21) : k}</button>`).join('')}<button class="key enter" data-k="enter" aria-label="Take this step" tabindex="-1">${icon('enter', 20)}</button></div>`;
    S.stage.innerHTML = `<div class="askbox mineb"><div class="ask-h">Get to the answer in easy steps</div><div class="ht-q">${x.t} = ?</div><div class="stp mn-steps"></div>
      <div class="ask-d"><span class="ask-v"></span><span class="caret"></span></div><div class="ask-n"></div>
      <button class="ask-o" data-act="m-show">${icon('bulb', 15)}<span>I am stuck. Show me a way</span></button></div>`;
    const box = $('.ask-d', S.stage), note = $('.ask-n', S.stage);
    const draw = bad => {
      $('.mn-steps', S.stage).innerHTML = rows();
      $('.ask-v', box).innerHTML = Mine.show(s); box.classList.toggle('empty', !s);
      note.textContent = bad || (s ? (Mine.parse(s) ? `Now ${tx('press Enter', 'tap the arrow')}.` : '') : steps.length ? `Step ${steps.length + 1}: go on from ${steps[steps.length - 1].v}, or make another piece.` : `Type a small first step, like ${Mine.eg(x)}.`);
      note.classList.toggle('bad', !!bad);
    };
    const no = why => { sfx('bad'); draw(why); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); };
    const press = k => {
      const b = $(`.key[data-k="${k}"]`, S.foot); if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110); }
      if (k === 'enter') {
        if (steps.length >= Mine.MAX) { no(`${Mine.MAX} steps is the most. Take one back.`); return; }
        const r = Mine.step(x, steps, s);
        if (r.err) { no(r.err); return; }
        steps.push(r); s = ''; sfx('ok', steps.length);
        if (r.done) done(); else draw();
        return;
      }
      if (k === 'back' && !s && steps.length) { steps.pop(); sfx('key'); draw('Step taken back.'); return; }
      const was = s; s = Mine.type(s, k); if (s !== was) sfx('key'); draw();
    };
    S.foot.onpointerdown = e => { if (e.pointerType === 'mouse') return; const b = e.target.closest('.key'); if (!b) return; lastTouch = performance.now(); press(b.dataset.k); };
    S.foot.onclick = e => { if (performance.now() - lastTouch < 700) return; const b = e.target.closest('.key'); if (b) press(b.dataset.k); };
    S.keys = e => {
      const k = /^[0-9]$/.test(e.key) ? e.key : e.key === ',' || e.key === '.' ? '.' : e.key === 'Backspace' || e.key === 'Delete' ? 'back' : e.key === 'Enter' || e.key === '=' ? 'enter' : '+−×÷'.includes(ASK_KEYS[e.key]) ? ASK_KEYS[e.key] : null;
      if (!k) return false; press(k); return true;
    };
    S.acts['m-use'] = b => { if (!s || /[+−×÷]$/.test(s)) { s += b.dataset.v; sfx('key'); draw(); } };
    S.acts['m-undo'] = () => { steps.pop(); s = ''; sfx('key'); draw('Step taken back.'); };
    draw();
  };
  /* solved: both ways side by side */
  const done = () => {
    const n = steps.length, m = T.steps.length, trick = T.id && trickOf(T.id);
    if (Mine.at() === at) { Mine.save(n <= m); Store.save(); }
    S.keys = null; S.foot.className = 'pfoot off'; S.foot.innerHTML = ''; S.foot.onpointerdown = S.foot.onclick = null;
    S.stage.innerHTML = `<div class="howto askw minew"><div class="ht-a yes">${n < m ? 'Shorter than my way!' : n === m ? 'Solved, and as short as my way' : 'Solved. My way is a bit shorter'}</div><div class="ht-q">${x.t} = <b>${Ask.answer(x)}</b></div>
      <div class="mn-two"><div><h4>Your way <small>${n} step${n === 1 ? '' : 's'}</small></h4>${stepsHTML(steps.map(t => [t.t, t.v]))}</div>
      <div><h4>My way <small>${m} step${m === 1 ? '' : 's'}${trick ? ` · ${trick.name}` : ''}</small></h4>${stepsHTML(T.steps)}</div></div>
      <div class="ask-b"><button class="btn primary big" data-act="m-next">Next sum ${kbd('Enter')}</button><button class="btn ghost" data-act="m-again">${icon('undo', 16)} Another way</button>${See.sum2(x) ? `<button class="btn ghost" data-act="m-pic">${icon('eye', 16)} As a picture</button>` : ''}</div></div>`;
    setTimeout(() => sfx(n <= m ? 'win' : 'star'), 150); if (n < m) celebrate();
    badgeToasts();
    S.later(() => { next = () => go('mine', { back: arg.back }); }, 350);
    S.keys = e => { if (e.key === 'Enter') { if (next) next(); return true; } return false; };
  };
  S.acts['m-show'] = () => go('ask', { s: x.s, back: Object.assign(() => go('mine', { i: at, back: arg.back }), { label: 'Your way' }) });
  S.acts['m-next'] = () => go('mine', { back: arg.back });
  S.acts['m-again'] = () => { steps = []; s = ''; type(); };
  S.acts['m-pic'] = () => go('see', { s: x.s, back: Object.assign(() => go('mine', { back: arg.back }), { label: 'Next sum' }) });
  type();
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};

/* ---------- Mind rating ---------- */
/* the line on a result screen: where the number stands and what this round did to it */
const rateChip = () => {
  const d = Rate.moved(), r = Rate.now().r;
  return Rate.ready() && d ? `<div class="newbest rtc ${d > 0 ? 'up' : 'down'}">${icon('trend', 15)} Mind rating ${r} <i>${d > 0 ? '+' : '−'}${Math.abs(d)}</i></div>` : '';
};
function rateChart(days) {
  const W = window.innerWidth < 700 ? 340 : 860, H = 170, L = W < 400 ? 38 : 50, B = 30, T = 26, vs = days.map(d => d[1]), step = [20, 50, 100, 200, 500].find(v => (Math.max(...vs) - Math.min(...vs) + 40) / v <= 3.5) || 1000;
  const lo = Math.floor((Math.min(...vs) - 12) / step) * step, hi = Math.ceil((Math.max(...vs) + 12) / step) * step, last = days.length - 1;
  const px = i => L + 16 + i * (W - L - 50) / last, py = v => H - B - (v - lo) / (hi - lo) * (H - B - T), ticks = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  return `<svg class="schart pchart rchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mind rating from ${vs[0]} to ${vs[last]}">
    ${ticks.map(v => `<line x1="${L}" y1="${py(v)}" x2="${W - 10}" y2="${py(v)}"/><text class="t" x="${L - 10}" y="${py(v) + 4}">${v}</text>`).join('')}
    <polyline points="${days.map((d, i) => px(i) + ',' + py(d[1])).join(' ')}"/>
    ${days.map((d, i) => `<g><circle class="hit" cx="${px(i)}" cy="${py(d[1])}" r="16"/><circle cx="${px(i)}" cy="${py(d[1])}" r="${i === last ? 6 : 4.5}"/><title>${Rate.date(d[0])}: ${d[1]}</title></g>`).join('')}
    ${[0, last].map(i => `<text class="v" x="${px(i)}" y="${py(vs[i]) - 13}">${vs[i]}</text><text x="${px(i)}" y="${H - 8}">${Rate.date(days[i][0])}</text>`).join('')}</svg>`;
}
/* the part of the numbers page */
function ratePanel() {
  const { n, r } = Rate.now(), left = Rate.NEED - n;
  if (!Rate.ready()) return `<div class="panel ratep" id="rate"><h3>Mind rating <small>one number for your head sums, like in chess</small></h3>
    <p class="pc-h">Answer <b>${left}</b> more sum${left === 1 ? '' : 's'} and you get your number. Hard sums right move it up. Easy sums wrong move it down.</p><div class="rt-bar"><i style="width:${n / Rate.NEED * 100}%"></i></div></div>`;
  const g = Rate.goal(r), base = Rate.NAMES.filter(y => y[0] <= r).pop()[0], pct = g ? clamp((r - base) / (g[0] - base) * 100, 2, 100) : 100, days = Rate.days(30), top = Rate.top();
  return `<div class="panel ratep" id="rate"><h3>Mind rating <small>one number for your head sums, like in chess</small></h3>
    <div class="rt-top"><div class="rt-n"><b>${r}</b><span>${Rate.name(r)}</span></div>
      <p class="pc-h">${n} sums counted. A hard sum right moves it up a lot. An easy sum wrong moves it down a lot.${top > r ? ` Your highest: <b>${top}</b>.` : ''}</p></div>
    <div class="rt-bar"><i style="width:${pct}%"></i></div>
    <div class="rt-g">${g ? `<span>${Rate.name(r)}</span><span><b>${g[0] - r}</b> more to <b>${g[1]}</b></span>` : `<span>${Rate.name(r)}</span><span>The highest name there is.</span>`}</div>
    ${days.length > 1 ? rateChart(days) : '<p class="rt-one">Play on another day, and you see here how your number moves.</p>'}
  </div>`;
}

/* ---------- Two players, one screen ---------- */
const pairCard = () => `<button class="wcard fcard" style="--c:${PAIR_C[0]}" data-act="open-pair"><span class="wc-i">${icon('duel', 24)}</span><span class="wc-t"><b>Two players, one screen</b><small>The same sum for both. Who finds the answer first?</small></span><span class="wc-r">${Pair.count() ? `<b>${Pair.count()}</b> played` : 'Play'} ${icon('right', 16)}</span></button>`;
Screens.pair = (arg = {}) => {
  const leave = arg.back || (() => go('games')), L = Store.data.last, was = Array.isArray(L.pair) ? L.pair : [];
  let lv = clamp(was[0] | 0, 0, 2), goal = Pair.GOALS.includes(was[1]) ? was[1] : 5;
  const start = () => { L.pair = [lv, goal]; Store.save(); go('pairPlay', { lv, goal, back: arg.back }); };
  const draw = () => {
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${PAIR_C[0]}"><div class="gintro ppi">
      <button class="btn ghost sm gback" data-act="leave">${icon('left', 16)} Games</button>
      <div class="gicon big">${icon('duel', 38)}</div>
      <h1>Two players, one screen</h1>
      <p class="gblurb">Both see the same sum with four answers. The first right answer gets the point. A wrong answer locks you out of that sum.</p>
      <div class="pp-how">${TOUCH ? 'Lay it flat between you. Each player gets one half.' : `<span><b>Left player</b> ${'ASDF'.split('').map(k => `<kbd>${k}</kbd>`).join('')}</span><span><b>Right player</b> ${'JKL;'.split('').map(k => `<kbd>${k}</kbd>`).join('')}</span>`}</div>
      <div class="pp-set"><span>Sums</span><div class="seg small">${Pair.LEVELS.map((n, k) => `<button class="${k === lv ? 'on' : ''}" data-act="lv" data-k="${k}">${n}</button>`).join('')}</div></div>
      <div class="pp-set"><span>First to</span><div class="seg small">${Pair.GOALS.map(n => `<button class="${n === goal ? 'on' : ''}" data-act="goal" data-k="${n}">${n}</button>`).join('')}</div></div>
      <div class="lbtns"><button class="btn primary big" data-act="start">${icon('play', 16, true)} Start ${kbd('Enter')}</button></div>
    </div></div>`;
  };
  draw();
  return { acts: { leave, start, lv: b => { lv = +b.dataset.k; sfx('key'); draw(); }, goal: b => { goal = +b.dataset.k; sfx('key'); draw(); } }, onKey: e => { if (e.key === 'Enter') { start(); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};
Screens.pairPlay = ({ lv = 0, goal = 5, back } = {}) => {
  const flat = TOUCH, seen = new Set(), score = [0, 0], KEYS = ['asdf', 'jkl;'], timers = new Set(), setup = () => go('pair', { back });
  let q = null, live = false, out = [false, false], over = false, alive = true, lastTouch = -1e6;
  const later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); if (alive) f(); }, ms); timers.add(id); };
  const half = p => `<section class="pp-h p${p} wait" style="--acc:${PAIR_C[p]}"><div class="pp-sc"><b class="pp-n">0</b><span class="pp-dots">${'<i></i>'.repeat(goal)}</span></div><div class="pp-q"></div>
    <div class="pp-o">${[0, 1, 2, 3].map(k => `<button class="pp-b" data-p="${p}" data-k="${k}" tabindex="-1">${flat ? '' : `<i class="kn">${KEYS[p][k].toUpperCase()}</i>`}<b></b></button>`).join('')}</div><div class="pp-m">Ready…</div></section>`;
  UI.root.innerHTML = `<div class="pp ${flat ? 'flat' : 'wide'}">${half(0)}<div class="pp-mid"><button class="ibtn" data-act="quit" title="Stop the match" aria-label="Stop the match">${icon('x', 18)}</button><span>First to ${goal}</span></div>${half(1)}</div>`;
  const box = $('.pp', UI.root), H = [0, 1].map(p => $(`.pp-h.p${p}`, box)), say = (p, t) => { $('.pp-m', H[p]).innerHTML = t; };
  const show = () => H.forEach((h, p) => { $('.pp-n', h).textContent = score[p]; $$('.pp-dots i', h).forEach((d, k) => d.classList.toggle('on', k < score[p])); });
  const ask = () => {
    q = Pair.make(lv, seen); live = false; out = [false, false];
    H.forEach((h, p) => { h.className = `pp-h p${p} wait`; $('.pp-q', h).innerHTML = q.t; say(p, 'Ready…'); $$('.pp-b', h).forEach((b, k) => { b.className = 'pp-b'; $('b', b).textContent = q.options[k]; }); });
    later(() => { live = true; H.forEach((h, p) => { h.classList.remove('wait'); say(p, ''); }); }, 800);
  };
  const end = p => {
    over = true; Store.mark('pp:n', Pair.count() + 1); Store.save(); sfx('win'); celebrate();
    H.forEach((h, j) => { h.className = `pp-h p${j} ${j === p ? 'won' : 'lost'} end`; h.insertAdjacentHTML('beforeend', `<div class="pp-end"><b>${j === p ? 'You win!' : 'So close!'}</b><span>${score[j]} : ${score[1 - j]}</span><div><button class="btn primary" data-act="again">Play again</button><button class="btn ghost" data-act="quit">Stop</button></div></div>`); });
  };
  const tap = (p, k) => {
    if (!live || over || out[p] || !q) return;
    const b = $$('.pp-b', H[p])[k];
    if (k !== q.answer) {
      out[p] = true; sfx('bad'); b.classList.add('no'); H[p].classList.add('out'); say(p, 'Wrong. Wait for the next sum.');
      if (out[0] && out[1]) { live = false; H.forEach((h, j) => { $$('.pp-b', h)[q.answer].classList.add('yes'); say(j, `It was ${q.a}. No point.`); }); later(ask, 1900); }
      return;
    }
    live = false; score[p]++; sfx('ok', score[p]); show();
    H.forEach((h, j) => { $$('.pp-b', h)[q.answer].classList.add('yes'); h.classList.add(j === p ? 'won' : 'lost'); say(j, j === p ? 'Point for you!' : `Too slow. It was ${q.a}.`); });
    if (score[p] >= goal) later(() => end(p), 900); else later(ask, 1500);
  };
  box.onpointerdown = e => { const b = e.target.closest('.pp-b'); if (!b) return; if (e.pointerType !== 'mouse') lastTouch = performance.now(); else return; tap(+b.dataset.p, +b.dataset.k); };
  box.onclick = e => { if (performance.now() - lastTouch < 700) return; const b = e.target.closest('.pp-b'); if (b) tap(+b.dataset.p, +b.dataset.k); };
  later(ask, 500);
  return {
    acts: { quit: setup, again: () => go('pairPlay', { lv, goal, back }) }, dispose: () => { alive = false; timers.forEach(clearTimeout); },
    onKey: e => {
      const k = e.key.toLowerCase(), a = KEYS[0].indexOf(k), b = KEYS[1].indexOf(k);
      if (k.length === 1 && a >= 0) { tap(0, a); return true; }
      if (k.length === 1 && b >= 0) { tap(1, b); return true; }
      if (e.key === 'Escape') { setup(); return true; }
      if (e.key === 'Enter' && over) { go('pairPlay', { lv, goal, back }); return true; }
      return false;
    },
  };
};

/* ---------- what is new: one row on the home page of a player who was here before, until it was opened once ---------- */
const NEWS_NO = 4;                                                             // goes up when there is something new to tell
const newsBar = () => Store.data.totals.rounds && (Store.data.last.news || 0) < NEWS_NO ? `<button class="nbar" data-act="open-news"><span class="gicon">${icon('star', 24)}</span><span class="ttxt"><b>New: courses, fractions and color themes</b><span>Percents in 5 days, 8 new tricks, more players and more</span></span><i class="tmeta hot">See</i></button>` : '';
Screens.news = () => {
  if ((Store.data.last.news || 0) < NEWS_NO) { Store.data.last.news = NEWS_NO; Store.save(); }
  const L = [
    ['Short courses', 'Percents in 5 days, Fast times in 7 days and five more. A few minutes a day, then a final test.', () => go('courses')],
    ['Fractions made easy', 'Four new tricks: a fraction of a number, half and half again, fractions as percents, back to the whole.', () => go('trick', { id: 'fof', back: Object.assign(() => go('news'), { label: 'What is new' }) })],
    ['Everyday numbers', 'Miles and km, Fahrenheit and Celsius, pounds and kilos, the 24-hour clock. Each in two or three easy steps.', () => go('trick', { id: 'miles', back: Object.assign(() => go('news'), { label: 'What is new' }) })],
    ['Put the steps in order', 'The steps of a sum are mixed up. Tap them in the right order.', () => go('order')],
    ['A new look', 'Color themes open as you collect stars. One of them is light. Settings, then Look.', () => openSettings('look')],
    ['More players', 'Someone else can play on this device with their own levels and stars. Settings, then Players.', () => openSettings('people')],
    ['Your card', 'One picture with your numbers, to send to a friend. It is on the Stats page.', () => go('card')],
    ...(TOUCH ? [['Write the answers', 'Draw the digits with your finger and the app types them. Switch it on in Settings. It is new, so tell me how it reads your writing.', () => openSettings()]] : []),
  ];
  UI.root.innerHTML = lessonPage({ color: '#ffd166', ic: 'star', name: 'New in Brain Gym', sub: 'This is what came with the last update. Pick one to try it.', back: 'Home', items: L.map(([name, text]) => ({ name, text, ok: false })), main: 'Show me the courses' });
  $$('.ll-i', UI.root).forEach(b => b.classList.remove('next'));
  return { acts: { leave: () => go('home'), main: () => go('courses'), lesson: el => L[+el.dataset.i][2]() }, onKey: e => { if (e.key === 'Enter') { go('courses'); return true; } if (e.key === 'Escape') { go('home'); return true; } return false; } };
};
