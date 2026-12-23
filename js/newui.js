'use strict';
/* The screens that came with version 2.8: Ask any sum, About how much?, Riddle of the day, Today's lesson, Do you still know it? */

/* ---------- Ask any sum ---------- */
const ASK_C = '#7cc4ff';
const askCard = () => `<button class="wcard fcard" style="--c:${ASK_C}" data-act="open-ask"><span class="wc-i">${icon('search', 24)}</span><span class="wc-t"><b>Ask any sum</b><small>Type a sum. See the easiest way to do it in your head.</small></span><span class="wc-r">${Ask.count() ? `<b>${Ask.count()}</b> asked` : 'Try it'} ${icon('right', 16)}</span></button>`;

Screens.ask = (arg = {}) => {
  const leave = arg.back || (() => go('tricks', 'math'));
  const S = makeSession({ title: 'Ask any sum', sub: 'The easiest way, step by step', color: ASK_C, onQuit: leave });
  S.direct = true; S.bar.style.visibility = 'hidden';
  let next = null;
  const head = x => `${x.t} = <b>${Ask.answer(x)}</b>`;
  const btns = (x, w, main) => `<div class="ask-b"><button class="btn primary big" data-act="a-try">${main} ${kbd('Enter')}</button>${w.plain ? '' : `<button class="btn ghost" data-act="a-with">${icon('steps', 17)} Do it with me</button>`}<button class="btn ghost" data-act="a-new">${icon('search', 16)} Ask another</button></div>`;

  /* typing the sum */
  const type = (s = '') => {
    const mine = Ask.last().slice(0, 4), egs = shuffle([...shuffle(ASK_EG.slice()).slice(0, mine.length ? 1 : 2), pick(ASK_EG2)]).filter(e => !mine.includes(e)), K = ['1', '2', '3', '+', '−', '4', '5', '6', '×', '÷', '7', '8', '9', '%', '²', '.', '0', 'back'];
    S.keys = null; S.padObj = null; next = null;
    S.foot.className = 'pfoot'; S.foot.onpointerdown = S.foot.onclick = null;
    S.foot.innerHTML = `<div class="pad askp">${K.map(k => `<button class="key ${/[+−×÷%²]/.test(k) ? 'op' : ''}" data-k="${k}" ${k === 'back' ? 'aria-label="Delete"' : ''} tabindex="-1">${k === 'back' ? icon('back', 21) : k === '²' ? 'x²' : k}</button>`).join('')}<button class="key enter" data-k="enter" aria-label="Show the way" tabindex="-1">${icon('enter', 20)}</button></div>`;
    S.stage.innerHTML = `<div class="askbox"><div class="ask-h">Which sum is hard for you?</div><div class="ask-d"><span class="ask-v"></span><span class="caret"></span></div><div class="ask-n"></div>
      ${mine.length ? `<div class="ask-eg mine"><span>Your last sums</span>${mine.map(e => `<button class="chip" data-act="a-eg" data-s="${e}" tabindex="-1"><span>${Ask.show(e)}</span></button>`).join('')}</div>` : ''}
      <div class="ask-eg"><span>${mine.length ? 'Or try' : 'For example'}</span>${egs.map(e => `<button class="chip" data-act="a-eg" data-s="${e}" tabindex="-1"><span>${Ask.show(e)}</span></button>`).join('')}</div></div>`;
    const box = $('.ask-d', S.stage), note = $('.ask-n', S.stage);
    const draw = bad => {
      const x = s ? Ask.read(s) : null;
      $('.ask-v', box).innerHTML = Ask.show(s); box.classList.toggle('empty', !s);
      note.textContent = bad || (!s ? tx('Type it, or click the keys.', 'Tap the keys.') : x.err ? (/^(Now|Finish)/.test(x.err) ? x.err : '') : `Now ${tx('press Enter', 'tap the arrow')} to see the way.`);
      note.classList.toggle('bad', !!bad);
    };
    const press = k => {
      const b = $(`.key[data-k="${k}"]`, S.foot); if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110); }
      if (k === 'enter') {
        const x = Ask.read(s);
        if (x.err) { sfx('bad'); draw(x.err); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); return; }
        sfx('ok', 1); Ask.asked(x.s); show(x); return;
      }
      const was = s; s = Ask.type(s, k); if (s !== was) sfx('key'); draw(s === was ? Ask.refused(s, k) : undefined);
    };
    let lastTouch = -1e6;
    S.foot.onpointerdown = e => { if (e.pointerType === 'mouse') return; const b = e.target.closest('.key'); if (!b) return; lastTouch = performance.now(); press(b.dataset.k); };
    S.foot.onclick = e => { if (performance.now() - lastTouch < 700) return; const b = e.target.closest('.key'); if (b) press(b.dataset.k); };
    S.keys = e => {
      const k = /^[0-9]$/.test(e.key) ? e.key : e.key === ',' || e.key === '.' ? '.' : e.key === 'Backspace' || e.key === 'Delete' ? 'back' : e.key === 'Enter' || e.key === '=' ? 'enter' : ASK_KEYS[e.key];
      if (!k) return false; press(k); return true;
    };
    S.acts['a-eg'] = b => { s = b.dataset.s; draw(); press('enter'); };
    draw();
  };

  /* the answer and the way to it */
  const show = (x, say, alt) => {
    const first = Ask.way(x), second = Ask.other(x, first), w = alt && second ? second : first, T = w.id && trickOf(w.id);
    S.padObj = null; S.foot.className = 'pfoot off'; S.foot.innerHTML = ''; S.foot.onpointerdown = S.foot.onclick = null;
    S.stage.innerHTML = `<div class="howto askw"><div class="ht-a ${say ? (/^Right/.test(say) ? 'yes' : 'no') : ''}">${say || (w.second ? 'Another way' : w.plain ? 'This one needs no trick' : 'The easiest way')}</div><div class="ht-q">${head(x)}</div>
      ${w.note ? `<div class="ht-w">${w.note}</div>` : ''}
      <div class="ht-s">${w.plain ? '' : stepsHTML(w.steps)}</div>
      ${w.small ? '<div class="ask-sm">Best of all: know this one by heart.</div>' : ''}
      ${second ? `<button class="ask-o" data-act="a-other">${icon('fork', 15)}<span>${w.second ? 'Back to the easiest way' : 'Show another way'}</span></button>` : ''}
      ${See.sum2(x) ? `<button class="ask-o" data-act="a-see">${icon('eye', 15)}<span>See it as a picture</span></button>` : ''}
      ${T ? `<button class="ask-t" data-act="a-trick">${icon('bulb', 16)}<span>This is the trick <b>${T.name}</b></span><i>${trickLearned(T.id) ? `${icon('check', 13)} You know it` : `Learn it ${icon('right', 14)}`}</i></button>` : ''}
      ${btns(x, w, say ? 'Another like it' : 'Try one like it')}</div>`;
    S.acts['a-try'] = () => tryOne(x, first);
    S.acts['a-with'] = () => together(x, w, first);
    S.acts['a-other'] = () => { sfx('key'); show(x, null, !w.second); };
    S.acts['a-new'] = () => type();
    S.acts['a-see'] = () => go('see', { s: x.s, back: Object.assign(() => go('ask', { s: x.s, back: arg.back }), { label: 'Your sum' }) });
    S.acts['a-trick'] = () => go('trick', { id: w.id, back: Object.assign(() => go('ask', { s: x.s, back: arg.back }), { label: 'Your sum' }) });
    S.keys = e => { if (e.key === 'Enter') { tryOne(x, first); return true; } if (/^[0-9]$/.test(e.key)) { type(e.key); return true; } return false; };
  };

  /* the same sum once more, the player types each step */
  const together = (x, w, first) => {
    const pad = S.pad({ max: Math.max(9, ...w.steps.map(r => String(r[1]).length)) });      // room for the longest step
    S.keys = null; S.foot.className = 'pfoot walk';
    S.stage.innerHTML = `<div class="howto doing"><div class="ht-a">${w.note || 'Type the number for each step.'}</div><div class="ht-q big">${x.t}</div><div class="ht-s"></div><div class="ht-b"><button class="btn ghost sm" data-act="w-show">Show this step</button></div></div>`;
    walk(S, pad, $('.ht-s', S.stage), w.steps, {
      done: () => {
        sfx('ok', 1);
        $('.ht-a', S.stage).innerHTML = 'That is the whole way.'; $('.ht-q', S.stage).innerHTML = head(x); $('.ht-q', S.stage).classList.remove('big');
        $('.ht-b', S.stage).outerHTML = btns(x, { plain: true }, 'Try one like it');
        S.foot.className = 'pfoot off';
        S.later(() => { next = () => tryOne(x, first || w); }, 300);
      },
    });
    S.acts['a-try'] = () => tryOne(x, first || w); S.acts['a-new'] = () => type();
    pad.onWait = () => { if (next) { const f = next; next = null; f(); } };
  };

  /* a new sum of the same kind, alone */
  const tryOne = (x, w) => {
    const y = Ask.twin(x, w); next = null;
    if (!y || y.err) { toast('No other sum like this one. Ask a new one.', ASK_C); return; }
    const pad = S.pad({ max: Math.max(9, String(y.a).length) }), q = { t: y.t, a: y.neg ? tidy(-y.a) : y.a, pre: y.neg ? '−' : '' };
    S.foot.className = 'pfoot';
    showQuestion(S, pad, q, {
      cap: y.rem !== undefined ? 'Type how often it fits. Leave out what is left over.' : w.plain ? 'Now you.' : 'Now you. Go the same way.', skip: 'Show me the way',
      answer: v => {
        const ok = v !== null && sameNum(v, q.a);
        pad.lock(true); pad.mark(ok ? 'ok' : 'bad'); const sk = $('.skip', S.stage); if (sk) sk.remove();
        if (ok) { sfx('ok', 2); S.later(() => show(y, 'Right!'), 520); return; }
        sfx('bad'); if (v !== null) pad.shake();
        S.later(() => show(y, v === null ? 'This is the way' : `Not ${q.pre}${v}. This is the way`), v === null ? 0 : 560);
      },
    });
  };

  const first = arg.s ? Ask.read(arg.s) : null;
  if (first && !first.err) show(first); else type();
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};

/* ---------- About how much? ---------- */
const aboutCard = () => {
  const b = About.best(), n = About.count();
  return `<button class="wcard fcard" style="--c:${ABOUT_C}" data-act="open-about"><span class="wc-i">${icon('approx', 24)}</span><span class="wc-t"><b>About how much?</b><small>Fast rough answers. Often that is all you need.</small></span><span class="wc-r">${b ? `Best <b>${b}/${About.N}</b>` : n ? `<b>${n}/${About.LESSONS.length}</b>` : 'Start'} ${icon('right', 16)}</span></button>`;
};
Screens.about = (arg = {}) => {
  const back = arg.back, next = About.next(), leave = back || (() => go('practice')), best = About.best(), hbest = About.hardBest(), open8 = best >= About.OPEN;
  UI.root.innerHTML = lessonPage({
    color: ABOUT_C, ic: 'approx', name: 'About how much?', sub: 'In real life a rough answer is often enough. Round first, then the sum is easy.', back: back ? back.label : 'Practice',
    items: About.LESSONS.map(l => ({ name: l.name, text: l.text, ok: About.got(l.id) })),
    main: next ? (About.count() ? 'Next lesson' : 'Start') : '',
    under: `<div class="mtest ${next ? '' : 'now'}"><div><b>${icon('bolt', 17)} Quick round</b><small>${About.N} sums. Pick the closest answer. ${best ? `<em>Best: ${best} of ${About.N}</em>` : ''}</small></div>
      <div class="mt-b"><button class="btn ${next ? 'ghost' : 'primary'}" data-act="test">${best ? 'Play again' : 'Play'}</button></div></div>
      <div class="mtest ${open8 ? '' : 'shut'}"><div><b>${icon(open8 ? 'target' : 'lock', 17)} Hard round</b><small>${open8 ? `The four answers lie close together. Round with care. ${hbest ? `<em>Best: ${hbest} of ${About.N}</em>` : ''}` : `Opens when you get ${About.OPEN} of ${About.N} in the quick round.`}</small></div>
      ${open8 ? `<div class="mt-b"><button class="btn ghost" data-act="hard">${hbest ? 'Play again' : 'Play'}</button></div>` : ''}</div>`,
  });
  const test = () => go('aboutRound', { back }), hard = () => { if (open8) go('aboutRound', { back, hard: true }); }, open = l => openAbout(l.id, { back }), main = () => next ? open(next) : test();
  return { acts: { leave, main, lesson: el => open(About.LESSONS[+el.dataset.i]), test, hard }, onKey: e => { if (e.key === 'Enter') { main(); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};
function openAbout(id, { back, onDone } = {}) {
  const L = About.LESSONS.find(x => x.id === id), list = () => go('about', { back });
  openPages({
    name: 'About how much?', sub: `Lesson ${About.LESSONS.indexOf(L) + 1} of ${About.LESSONS.length}`, color: ABOUT_C, careful: true, onClose: onDone ? () => onDone(false) : list, steps: L.make(),
    last: helped => {
      if (helped) return lessonEnd({ ok: false, text: 'Do it once more with new numbers. It gets easier every time.', end: 'Once more', onEnd: () => { if (!onDone) list(); openAbout(id, { back, onDone }); }, more: [[onDone ? 'Later' : 'All lessons', onDone ? () => onDone(false) : list]] });
      Store.mark(About.key(id), 1); Store.save();
      const next = About.next(), n = About.count(); setTimeout(() => { sfx('star'); badgeToasts(); }, 120);
      if (onDone) return lessonEnd({ ok: true, name: L.name, text: `${n} of ${About.LESSONS.length} rounding lessons done.`, end: 'Done', onEnd: () => onDone(true) });
      return lessonEnd({ ok: true, name: L.name, text: next ? `${n} of ${About.LESSONS.length} lessons done.` : 'That was the last lesson. Now try the quick round.', end: next ? `Next: ${next.name}` : 'Quick round', onEnd: next ? () => { list(); openAbout(next.id, { back }); } : () => go('aboutRound', { back }), more: [['All lessons', list]] });
    },
  });
}
Screens.aboutRound = (arg = {}) => {
  const hard = !!arg.hard, list = () => go('about', { back: arg.back }), qs = About.round(hard), N = qs.length;
  const S = makeSession({ title: 'About how much?', sub: hard ? 'Hard round: the answers lie close together' : 'Pick the closest answer', color: ABOUT_C, onQuit: list, again: () => go('aboutRound', arg) });
  let i = 0, right = 0, secs = 0, next = null, locked = false;
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i>'.repeat(N); S.foot.className = 'pfoot off';
  const seg = c => { $$('i', S.bar)[i].className = c; };
  const finish = () => {
    const was = hard ? About.hardBest() : About.best(), shut = About.best() < About.OPEN;
    Store.mark(hard ? 'ab:hard' : 'ab:best', right); Store.round(N, right, secs); Store.save();
    go('aboutEnd', { right, secs, fresh: right > was && was > 0, back: arg.back, hard, opened: !hard && shut && right >= About.OPEN });
  };
  const ask = () => {
    const q = qs[i], from = performance.now() - S.away;
    next = null; locked = false; S.hud({ text: `${i + 1} / ${N}` }); seg('cur');
    S.stage.innerHTML = `<div class="abq"><div class="qcap">About how much is</div><div class="ht-q big">${q.t}</div>
      <div class="wopts nums ab4">${q.options.map((v, k) => `<button class="wopt" data-act="pick" data-k="${k}" tabindex="-1"><i class="kn">${'ABCD'[k]}</i><b>${About.fmt(v)}</b></button>`).join('')}</div>
      <div class="w-say"></div><div class="w-go"></div></div>`;
    const take = k => {
      if (locked || S.paused) return; locked = true;
      const ok = k === q.answer; let gone = false;
      secs += (performance.now() - S.away - from) / 1000;
      $$('.wopt', S.stage).forEach((b, j) => { if (j === q.answer) b.classList.add('yes'); else if (j === k) b.classList.add('no'); });
      seg(ok ? 'ok' : 'bad'); if (ok) right++; sfx(ok ? 'ok' : 'bad', i);
      $('.w-say', S.stage).innerHTML = `<span class="ab-l">${About.line(q)}</span><small>${About.exact(q)}</small>`;
      const on = () => { if (gone) return; gone = true; next = null; i++; if (i < N) ask(); else finish(); };
      if (ok) { S.later(on, 1500); S.later(() => { next = on; }, 250); return; }
      $('.w-go', S.stage).innerHTML = `<button class="btn primary" data-act="goon">${i === N - 1 ? 'Finish' : 'Next'} ${kbd('Enter')}</button>`;
      S.later(() => { next = on; }, 300);
    };
    S.acts.pick = b => take(+b.dataset.k);
    S.keys = e => {
      const k = e.key.toLowerCase(), n = k.length === 1 ? Math.max('abcd'.indexOf(k), '1234'.indexOf(k)) : -1;
      if (n >= 0) { take(n); return true; }
      if (e.key === 'Enter' || e.key === ' ') { if (next) next(); return true; }
      return false;
    };
  };
  S.acts.goon = () => { if (next) next(); };
  ask();
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};
Screens.aboutEnd = r => {
  const N = About.N, all = r.right === N, good = r.right >= N - 2, list = () => go('about', { back: r.back }), again = () => go('aboutRound', { back: r.back, hard: r.hard }), harder = () => go('aboutRound', { back: r.back, hard: true });
  const tip = r.opened ? 'That opens the hard round. There the four answers lie close together.' : r.hard ? (all ? 'Every one right, and in the hard round. That is sharp.' : good ? 'Good. You round with care.' : 'Round one number up and the other down. Then you land closer.') : all ? 'Every one right. Rough answers are your thing.' : good ? 'Good. Rounding first makes it quick.' : About.next() ? 'The lessons show how to round each kind of sum.' : 'Round first, then pick. Do not work out the exact answer.';
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${ABOUT_C}">
    <div class="res-card pass">
      <div class="res-sub">About how much? · ${r.hard ? 'Hard round' : 'Quick round'}</div>
      <div class="gicon big">${icon('approx', 40)}</div>
      <h1>${r.right} of ${N} right</h1>
      <p class="res-tip">${tip}<br>${r.fresh ? 'That is a new best.' : `It took ${fmtTime(Math.round(r.secs))}. Best: ${r.hard ? About.hardBest() : About.best()} of ${N}.`}</p>
      <div class="res-btns">
        <button class="btn primary big" data-act="${r.opened ? 'harder' : good || !About.next() ? 'again' : 'list'}">${r.opened ? 'Try the hard round' : good || !About.next() ? 'Once more' : 'To the lessons'} ${kbd('Enter')}</button>
        <button class="btn ghost" data-act="${good || !About.next() ? 'list' : 'again'}">${good || !About.next() ? 'Lessons' : 'Once more'}</button>
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(all ? 'win' : 'star'), 200); if (all || r.opened || (r.fresh && good)) celebrate();
  badgeToasts();
  const main = r.opened ? harder : good || !About.next() ? again : list, t0 = performance.now();           // an Enter that was meant for the last sum does nothing
  return { acts: { again, list, harder }, onKey: e => { if (e.key === 'Enter') { if (performance.now() - t0 > 400) main(); return true; } if (e.key === 'Escape') { list(); return true; } return false; } };
};

/* ---------- Riddle of the day ---------- */
/* arg.id: an earlier riddle from the list (it changes no marks). Without it: today's riddle. */
Screens.riddle = (arg = {}) => {
  const daily = !arg.id, R0 = daily ? Riddle.today() : Riddle.of(arg.id), N = RIDDLES.length, no = RIDDLES.indexOf(R0) + 1;
  const leave = arg.back || (() => go(daily ? 'home' : 'riddles'));
  let wrong = [], hints = 0, state = (daily ? Riddle.doneToday() : !arg.fresh) ? 'known' : 'open', say = '';       // open, right, shown (the answer was asked for), known (solved before)
  const over = () => state !== 'open';
  const draw = () => {
    const y = $('#app') ? $('#app').scrollTop : 0, left = R0.h.length - hints;
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${RIDDLE_C}"><div class="gintro rd">
      <button class="btn ghost sm gback" data-act="leave">${icon('left', 16)} ${arg.back ? arg.back.label : daily ? 'Home' : 'Riddles'}</button>
      <div class="intro-badge">${icon('key', 15)} ${daily ? 'Riddle of the day' : 'Riddle'} · No. ${no} of ${N}</div>
      <h1>${R0.n}</h1>
      <p class="rd-x">${R0.x}</p>
      <p class="rd-q">${R0.q}</p>
      <div class="rd-o">${R0.o.map((t, k) => `<button class="${over() && k === R0.a ? 'yes' : wrong.includes(k) ? 'no' : ''}" data-act="pick" data-k="${k}" ${over() || wrong.includes(k) ? 'disabled' : ''}><i>${'ABCD'[k]}</i><span>${t}</span></button>`).join('')}</div>
      ${hints ? `<div class="rd-h">${R0.h.slice(0, hints).map((t, k) => `<div class="rd-hint">${icon('bulb', 16)}<span><b>Hint ${k + 1}.</b> ${t}</span></div>`).join('')}</div>` : ''}
      <div class="rd-say ${state === 'right' ? 'yes' : 'no'}" aria-live="polite">${say}</div>
      ${over() ? `<div class="rd-w"><b>Step by step</b><ol>${R0.w.map((t, k) => `<li><i>${k + 1}</i><span>${t}</span></li>`).join('')}</ol></div>` : ''}
      <div class="lbtns">${over()
        ? `<button class="btn primary big" data-act="leave">Done ${kbd('Enter')}</button>${daily ? `<button class="btn ghost big" data-act="list">${icon('key', 16)} All my riddles</button>` : `<button class="btn ghost big" data-act="again">${icon('undo', 16)} Try it again</button>`}`
        : `<button class="btn ghost big" data-act="${left ? 'hint' : 'show'}">${left ? `${icon('bulb', 16)} ${hints ? 'Another hint' : 'Give me a hint'}` : `${icon('eye', 16)} Show the answer`}</button>`}</div>
      ${over() && daily ? '<div class="best-line">A new riddle comes tomorrow.</div>' : !over() ? `<div class="best-line">${tx('Click', 'Tap')} the answer you think is right. Take your time.</div>` : ''}
    </div></div>`;
    if ($('#app')) $('#app').scrollTop = y;
  };
  const end = how => {
    const clean = how === 'right' && !wrong.length && !hints;
    state = how; say = how === 'shown' ? 'Here is the answer.' : clean ? 'Right, at the first go!' : 'Right!';
    if (daily) { Riddle.solve(R0.id, clean); setTimeout(badgeToasts, 300); }
    sfx(how === 'right' ? 'win' : 'pop'); draw(); if (clean) celebrate();
    const w = $('.rd-w', UI.root); if (w) w.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const pick = k => {
    if (over() || wrong.includes(k) || !R0.o[k]) return;
    if (k === R0.a) { end('right'); return; }
    wrong.push(k); sfx('bad'); say = R0.h.length > hints ? 'Not this one. A hint can help.' : 'Not this one. Think again.'; draw();
  };
  const acts = {
    leave, pick: b => pick(+b.dataset.k), list: () => go('riddles'),
    hint: () => { if (over() || hints >= R0.h.length) return; hints++; say = ''; sfx('pop'); draw(); },
    show: () => { if (!over()) end('shown'); },
    again: () => go('riddle', { id: R0.id, fresh: true, back: arg.back }),
  };
  draw();
  return { acts, onKey: e => {
    const k = e.key.toLowerCase(), n = k.length === 1 ? Math.max('abcd'.indexOf(k), '1234'.indexOf(k)) : -1;
    if (e.key === 'Escape') { leave(); return true; }
    if (over()) { if (e.key === 'Enter') { leave(); return true; } return false; }
    if (n >= 0) { pick(n); return true; }
    if (k === 'h') { if (hints < R0.h.length) acts.hint(); else acts.show(); return true; }
    return false;
  } };
};
Screens.riddles = () => {
  const seen = Riddle.seen(), N = RIDDLES.length, T = Riddle.today(), done = Riddle.doneToday(), leave = () => go('home');
  UI.root.innerHTML = lessonPage({
    color: RIDDLE_C, ic: 'key', name: 'Riddles', sub: seen.length ? `${seen.length} of ${N} solved. One new riddle every day.` : 'One new riddle every day. No math needed, only thinking.', back: 'Home',
    items: seen.map(r => ({ name: r.n, text: Riddle.got(r.id) > 1 ? 'Solved at the first go' : 'Solved with some help', ok: true })),
    main: done ? '' : "Today's riddle",
    under: done ? '<div class="best-line">Today\'s riddle is solved. A new one comes tomorrow.</div>' : seen.length ? '' : '<div class="best-line">The riddles you solve are kept here.</div>',
  });
  const main = () => { if (!done) go('riddle'); };
  return { acts: { leave, main, lesson: el => go('riddle', { id: seen[+el.dataset.i].id }) }, onKey: e => { if (e.key === 'Enter') { main(); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};

/* ---------- Today's lesson ---------- */
const roadBack = () => Object.assign(() => go('road'), { label: "Today's lesson" });
function roadOpen(it, back = roadBack()) {
  const [a, b] = it.id.split(':');
  if (it.k === 't') go('trick', { id: it.id, back });
  else if (it.k === 'p') { go('think', { id: a, back }); openThink(a, b, { back }); }
  else if (it.k === 'm') { go('memo', { id: a, back }); openMemo(a, b, { back }); }
  else { go('about', { back }); openAbout(it.id, { back }); }
}
Screens.road = () => {
  roadTick();
  const N = Road.total(), n = Road.count(), next = Road.next(), done = Road.doneToday(), { items, rest } = Road.near(5), leave = () => go('home');
  UI.root.innerHTML = lessonPage({
    color: ROAD_C, ic: 'route', name: "Today's lesson", sub: next ? 'One short lesson a day. Math tricks, puzzle tricks, memory and rough answers take turns.' : 'You have learned every lesson there is. Well done.', back: 'Home',
    items: items.map(it => ({ name: it.name, text: it.where, ok: Road.ok(it) })),
    main: next ? (done ? 'One more lesson' : n ? "Start today's lesson" : 'Start the first lesson') : '',
    under: `<div class="rbar" role="img" aria-label="${n} of ${N} lessons learned"><i style="width:${Math.max(n ? 2 : 0, n / N * 100)}%"></i></div><div class="best-line"><b>${n}</b> of ${N} lessons learned.${rest > 0 ? ` After these, ${rest} more wait for you.` : ''}${done && next ? '<br>Today is done. The next one is for tomorrow.' : ''}</div>`,
  });
  const main = () => { if (next) roadOpen(next); };
  return { acts: { leave, main, lesson: el => roadOpen(items[+el.dataset.i]) }, onKey: e => { if (e.key === 'Enter') { main(); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};

/* ---------- Do you still know it? ---------- */
let knowRun = null;                                                          // today's questions: { day, list, at, res: [right or not] }
const knowBack = () => Object.assign(() => go('know'), { label: 'Back' });
function knowDone(it, ok) { if (ok) Know.pass(it); else Know.fail(it); knowRun.res[knowRun.at] = ok; knowRun.at++; }
function knowNext() {
  const r = knowRun; if (!r || r.at >= r.list.length) { go('know'); return; }
  const it = r.list[r.at];
  if (it.k === 't') { go('knowSum', it); return; }
  go('know'); knowAsk(it);
}
/* one question from a puzzle trick, a memory lesson or a rounding lesson */
function knowAsk(it) {
  const [a, b] = it.id.split(':'); let miss = 0, told = null;
  const asks = () => (it.k === 'm' ? Memo.of(a).lessons.find(x => x.id === b) : About.LESSONS.find(x => x.id === it.id)).make().filter(s => s.ask);
  const src = it.k === 'p' ? Think.of(a, b).make(R(0, Think.TRIES - 1)) : it.k === 'm' ? asks().pop() : pick(asks());
  const step = { ...src, no: (k, got) => { miss++; return typeof src.no === 'function' ? src.no(k, got) : src.no; } }, lot = (src.ok || []).length > 4;
  openPages({
    name: it.name, sub: 'Do you still know it?', color: KNOW_C, careful: true, steps: [step], onClose: () => go('know'),
    last: helped => {
      if (told) return told;
      const ok = !helped && miss <= (lot ? 1 : 0); knowDone(it, ok); setTimeout(() => { sfx(ok ? 'star' : 'pop'); badgeToasts(); }, 120);
      return (told = { html: `<div class="hwg ${ok ? '' : 'again'}">${icon(ok ? 'check' : 'undo', 34)}</div><h2>${ok ? 'Still there' : 'It slipped a bit'}</h2><p><b>${it.name}.</b> ${Know.after(it, ok)}</p>${ok ? '' : '<div class="hmore"><button class="btn ghost" data-act="h-x" data-x="0">See the lesson again</button></div>'}`,
        end: knowRun.at < knowRun.list.length ? 'Next' : 'Done', onEnd: knowNext, acts: ok ? [] : [() => roadOpen(it, knowBack())] });
    },
  });
}
/* one sum from a math trick, typed */
Screens.knowSum = it => {
  const T = trickOf(it.id), q = T.gen(), hub = () => go('know');
  const S = makeSession({ title: 'Do you still know it?', sub: T.name, color: KNOW_C, onQuit: hub });
  S.direct = true; S.bar.style.visibility = 'hidden';
  const pad = S.pad({ max: 9 }); let next = null;
  const result = (ok, v) => {
    knowDone(it, ok);
    const more = knowRun.at < knowRun.list.length, way = ok ? null : T.way(sumOf(q));
    S.keys = null; S.padObj = null; S.foot.className = 'pfoot off';
    S.stage.innerHTML = `<div class="howto askw"><div class="ht-a ${ok ? 'yes' : 'no'}">${ok ? 'Still there' : v === null ? 'It slipped a bit' : `Not ${q.pre || ''}${v}${q.suf || ''}. It slipped a bit`}</div><div class="ht-q">${q.t.replace(/ = .*/, '')} = <b>${fmtAns(q)}</b></div>
      <div class="ht-s">${way ? stepsHTML(way) : ''}</div><div class="ask-sm"><b>${T.name}.</b> ${Know.after(it, ok)}</div>
      <div class="ask-b"><button class="btn primary big" data-act="goon">${more ? 'Next' : 'Done'} ${kbd('Enter')}</button>${ok ? '' : '<button class="btn ghost" data-act="again">See the trick again</button>'}</div></div>`;
    S.later(() => { next = knowNext; }, 300);
    S.keys = e => { if (e.key === 'Enter') { if (next) next(); return true; } return false; };
    setTimeout(badgeToasts, 300);
  };
  S.acts.goon = () => { if (next) next(); };
  S.acts.again = () => go('trick', { id: it.id, back: knowBack() });
  showQuestion(S, pad, q, {
    cap: `From the trick <b>${T.name}</b>`, skip: 'I forgot',
    answer: v => {
      const ok = v !== null && sameNum(v, q.a);
      pad.lock(true); pad.mark(ok ? 'ok' : 'bad'); const sk = $('.skip', S.stage); if (sk) sk.remove();
      sfx(ok ? 'ok' : 'bad', 1); if (!ok && v !== null) pad.shake();
      S.later(() => result(ok, v), v === null ? 0 : 520);
    },
  });
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};
Screens.know = () => {
  roadTick();
  const d = dayNo(), leave = () => go('home');
  if (!knowRun || knowRun.day !== d || (knowRun.at >= knowRun.list.length && !knowRun.seen)) { if (knowRun && knowRun.day === d && knowRun.at >= knowRun.list.length && knowRun.list.length) knowRun.seen = true; else knowRun = { day: d, list: Know.today(), at: 0, res: [] }; }
  const r = knowRun, n = r.list.length, over = r.at >= n, right = r.res.filter(Boolean).length, wait = Know.wait(), kept = Know.kept();
  if (over && n && right === n && !r.cheered) { r.cheered = true; celebrate(); }                // all still there: once
  const sub = !n ? (wait === null ? 'Learn a trick first. A few days later it comes back here, with one quick question.' : wait ? `Nothing for today. The next one comes back in ${wait} day${wait === 1 ? '' : 's'}.` : 'That was all for today.')
    : over ? `${right} of ${n} still there.${right < n ? ' The others come back soon.' : ''}` : `${n} quick question${n === 1 ? '' : 's'}. Each one is from a lesson you learned some days ago.`;
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${KNOW_C}"><div class="gintro llist">
      <button class="btn ghost sm gback" data-act="leave">${icon('left', 16)} Home</button>
      <div class="gicon big">${icon('clock', 38)}</div>
      <h1>Do you still know it?</h1><p class="gblurb">${sub}</p>
      ${n ? `<div class="ll">${r.list.map((it, i) => `<div class="ll-i kn-i ${i < r.at ? (r.res[i] ? 'ok' : 'bad') : i === r.at ? 'next' : ''}"><i>${i < r.at ? icon(r.res[i] ? 'check' : 'undo', 15) : i + 1}</i><span><b>${it.name}</b><small>${i < r.at ? Know.after(it, r.res[i]) : it.where}</small></span></div>`).join('')}</div>` : ''}
      <div class="lbtns"><button class="btn primary big" data-act="main">${!n || over ? 'Done' : r.at ? 'Go on' : 'Start'} ${kbd('Enter')}</button></div>
      <div class="best-line">${kept ? `<b>${kept}</b> lesson${kept === 1 ? ' sits' : 's sit'} for good.` : 'A lesson comes back after 3 days, and once more a week later.'}</div>
    </div></div>`;
  const main = () => { if (!n || over) leave(); else knowNext(); };
  return { acts: { leave, main }, onKey: e => { if (e.key === 'Enter') { main(); return true; } if (e.key === 'Escape') { leave(); return true; } return false; } };
};

/* ---------- the home page: what version 2.8 adds to "Also today" ---------- */
function todayCards() {
  const next = Road.next(), done = Road.doneToday(), T = Riddle.today(), solved = Riddle.doneToday(), due = Know.today().length;
  return [
    next && ['open-road', 'route', ROAD_C, "Today's lesson", done ? 'Done for today' : next.name, done ? `${Road.count()}/${Road.total()}` : ''],
    ['open-riddle', 'key', RIDDLE_C, 'Riddle of the day', solved ? 'Solved' : T.n, solved ? `${Riddle.count()}/${RIDDLES.length}` : ''],
    due && ['open-know', 'clock', KNOW_C, 'Do you still know it?', `${due} quick question${due === 1 ? '' : 's'}`, ''],
  ].filter(Boolean);
}

/* ---------- the Stats page: what the lessons, riddles and rough answers add up to ---------- */
function learnedRows() {
  const row = (act, ic, c, name, have, of, text) => `<button class="lvrow" data-act="${act}" style="--acc:${c}"><i class="gicon mini">${icon(ic, 15)}</i><span class="lvname">${name}</span><span class="dbar"><i style="width:${Math.min(100, of ? have / of * 100 : 0)}%"></i></span><span class="lvnum">${text || `${have}/${of}`}</span></button>`;
  const road = Road.count(), all = Road.total(), kept = Know.kept(), asks = Ask.count();
  return [
    row('open-road', 'route', ROAD_C, 'Lessons', road, all),
    row('open-know', 'clock', KNOW_C, 'Still known', kept, Math.max(road, 1), `${kept}/${road}`),
    row('open-riddles', 'key', RIDDLE_C, 'Riddles', Riddle.count(), RIDDLES.length),
    row('open-about', 'approx', ABOUT_C, 'Rough answers', About.best(), About.N),
    row('open-about', 'target', ABOUT_C, 'Hard round', About.hardBest(), About.N),
    row('open-ask', 'search', ASK_C, 'Sums asked', Math.min(asks, 10), 10, String(asks)),
  ].join('');
}
