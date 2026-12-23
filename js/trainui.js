'use strict';
/* Screens for the training parts: practice by topic, tricks, fixing mistakes, today's workout, badges. */

/* ---------- today's workout, step by step ---------- */
const Flow = {
  next() { return Workout.steps().find(s => !s.done); },
  go() {
    const s = this.next();
    if (!s) return go('workoutDone');
    if (s.kind === 'warm') return go('drill', { kind: 'warm', wk: true });
    if (s.kind === 'level') return go('level', { diff: s.diff, idx: s.idx, wk: true });
    return go('game', { id: s.id, wk: true });
  },
  label() { const s = this.next(); return s ? `Next: ${s.name}` : 'Finish workout'; },
};

/* ---------- small messages at the top, and paper rain for the big moments ---------- */
function toast(html, color) {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const el = document.createElement('div');
  el.className = 'toast'; el.style.setProperty('--acc', color); el.innerHTML = html;
  box.appendChild(el);
  setTimeout(() => el.classList.add('bye'), 3300);
  setTimeout(() => el.remove(), 3700);
}
function badgeToasts() {
  const l = Badges.fresh();
  if (!l.length) return;
  const b = l[l.length - 1], many = l.length > 1;                    // several at once: one message, so the result stays readable
  setTimeout(() => {
    toast(`<span class="bic">${icon(b.icon, 20, b.icon === 'star')}</span><span><small>${many ? `${l.length} new badges` : 'New badge'}</small><b>${many ? `${b.name} and ${l.length - 1} more` : b.name}</b></span>`, b.color);
    sfx('star');
  }, 900);
}
function celebrate() {
  if (window.__TEST__ || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const box = document.createElement('div'), cols = ['#ffd166', '#3ddc97', '#4da3ff', '#ff6fb1', '#8f7bff', '#ff8a4d'];
  box.className = 'rain';
  box.innerHTML = Array.from({ length: 46 }, () => `<i style="left:${R(0, 100)}%;background:${pick(cols)};animation-delay:${R(0, 500)}ms;animation-duration:${R(1500, 2600)}ms;--dx:${R(-70, 70)}px;--rot:${R(200, 900)}deg"></i>`).join('');
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3300);
}

/* ---------- a round without stars: warm-up, one topic, a trick, or old mistakes ---------- */
const trickTopic = q => /class="fr"/.test(q.t) ? 'frac' : /^About how many|°|-hour clock/.test(q.t) ? 'mix' : /%/.test(q.t) ? 'pct' : /<sup>|√/.test(q.t) ? 'pow' : /×/.test(q.t) ? 'mul' : /÷/.test(q.t) ? 'div' : /−/.test(q.t) ? 'sub' : /^Average/.test(q.t) ? 'mix' : 'add';
/* how often an old mistake was right since then: three dots */
const dots3 = n => `<span class="d3">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const backNote = q => `<span class="rev">${icon('undo', 13)} From your mistakes ${dots3(q.n || 0)}</span>`;
const Train = {
  /* what each kind of round looks like */
  plan(a) {
    if (a.kind === 'warm') return { title: 'Warm-up', sub: 'Workout · part 1 of 3', color: '#8f7bff', make: () => warmSet(10), quit: () => go('home'), hint: (i, q) => q.back ? backNote(q) : '' };
    if (a.kind === 'trick') {
      const t = trickOf(a.id);
      return { title: t.name, sub: 'Trick practice', color: TRICK_GROUPS[t.g].color, make: () => makeSet(t.gen, TRICK_N).map(q => { q.k = trickTopic(q); q.tr = t.id; return q; }), quit: () => go('trick', { id: a.id, back: a.back }), hint: i => i < 3 ? t.idea : i === 3 ? 'Now without the reminder.' : '' };
    }
    if (a.kind === 'course') { const c = Course.of(a.id); return { title: Course.title(c), sub: 'The test', color: c.color, make: () => Course.test(c).map(q => { q.k = trickTopic(q); return q; }), quit: () => go('course', { id: a.id }) }; }
    if (a.kind === 'fix') return { title: 'Repeat', sub: 'Your mistakes', color: '#ff7a66', make: () => shuffle((a.early ? Store.data.mistakes.slice(a.last ? -a.last : 0) : Store.due()).slice(0, 10)), quit: () => go('coach'), hint: (i, q) => backNote(q) };
    if (a.kind === 'skill') { const s = skillOf(a.id); return { title: s.name, sub: 'Practice with the coach', color: '#ff7a66', make: () => Coach.set(a.id), quit: () => go('learn', a.id), hint: (i, q) => q.back ? 'You had this one wrong before.' : i < 2 ? s.idea : '' }; }
    if (a.kind === 'tables') return { title: 'Times table', sub: 'What is not green yet', color: '#3ddc97', make: () => Tables.round(), quit: () => { Store.save(); go('tables', { back: a.back }); }, hint: (i, q) => q.again ? `<span class="rev">${icon('undo', 13)} Once more</span>` : '' };
    const all = a.topic === 'all', T = TOPICS.find(t => t.id === a.topic), D = DIFFS[a.d];
    return { title: all ? 'Everything' : T.name, sub: `Practice · ${D.name}`, color: all ? '#8f7bff' : T.color, make: () => makeSet(all ? poolGen(a.d) : topicGen(a.topic, a.d), 10), quit: () => go('practice') };
  },
};

Screens.drill = a => {
  if (a.kind === 'fix' && !(a.early ? Store.data.mistakes : Store.due()).length) return Screens.coach();      // nothing left to repeat
  const P = Train.plan(a), S = makeSession({ title: P.title, sub: P.sub, color: P.color, onQuit: P.quit }), day = dayKey();
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    const qs = P.make(), map = a.kind === 'tables', green = map && new Set(Tables.of(3));
    runQuestions(S, qs, {
      caption: P.hint, round: map, hide: a.kind === 'practice' && Hide.on(),
      adapt: map ? (i, last) => { if (last && !last.ok) Tables.back(qs, i); return qs[i]; } : undefined,      // a wrong one comes back in the same round
      onDone: r => {
        if (map) r.wrong = r.wrong.filter((w, i) => r.wrong.findIndex(x => x.q.a === w.q.a && x.q.t.length === w.q.t.length) === i);
        const N = r.log.length, learned = a.kind === 'trick' && trickLearned(a.id), passNew = a.kind === 'course' && !Course.passed(Course.of(a.id)) && r.correct >= Course.PASS;
        if (a.kind === 'course') Course.finish(Course.of(a.id), r.correct);
        if (a.kind === 'warm' && a.wk) Workout.finish(0, day);
        if (a.kind === 'trick') Store.mark('t:' + a.id, r.correct);
        Store.finishDrill(N, r.correct, r.time, r.log);
        const got = a.kind === 'skill' && Coach.done(a.id, r.correct, r.wrong), known = r.log.filter(x => x[3] === 'known').length, later = r.log.filter(x => x[3] === 'later').length;
        go('drillResult', { a, got, known, later, n: N, correct: r.correct, time: r.time, wrong: r.wrong, up: map ? Tables.of(3).filter(p => !green.has(p)) : null, fast: a.kind === 'warm' || (a.kind === 'practice' && !Hide.on()) ? Faster.of(qs, r.log) : [], fresh: a.kind === 'trick' && !learned && r.correct >= TRICK_PASS, passNew });
      },
    });
  };
  if (a.kind === 'warm') {
    S.stage.innerHTML = `<div class="intro">
      <div class="intro-badge">${icon('dumbbell', 15)} Workout · part 1 of 3</div>
      <h2>Warm-up</h2>
      <div class="intro-eg">10 quick ones to wake up your head. No stars, no pressure.</div>
      <div class="wline">${Workout.steps().map((x, i) => `<span class="wstep ${x.done ? 'done' : i === 0 ? 'cur' : ''}"><i>${x.done ? icon('check', 14) : i + 1}</i><span><b>${x.name}</b><small>${x.sub}</small></span></span>`).join('')}</div>
      <button class="btn primary big" data-act="start">Start ${kbd('Enter')}</button>
    </div>`;
  } else begin();
  S.acts.start = begin;
  return {
    acts: S.acts, dispose: S.dispose, freeze: S.freeze,
    onKey: e => { if (!begun && e.key === 'Enter') { begin(); return true; } return S.onKey(e); },
  };
};

Screens.drillResult = r => {
  const a = r.a, P = Train.plan(a), all = r.correct === r.n, left = Store.due().length;
  let title = all ? 'All right!' : r.correct >= r.n * 0.8 ? 'Well done' : r.correct >= r.n * 0.5 ? 'Good practice' : 'Keep at it';
  let tip = '', main = ['Go again', 'again'], more = [['Home', 'home']], ic = 'target';
  if (a.kind === 'warm') { tip = 'Your head is warm. Now the real thing.'; main = [Flow.label(), 'flow']; ic = 'dumbbell'; }
  else if (a.kind === 'tables') {
    const n = Tables.count(3), fresh = Tables.count(0), of = Tables.all.length;
    title = n === of ? 'All green!' : r.up.length ? `${r.up.length} more green` : all ? 'All right!' : 'Keep at it';
    tip = n === of ? 'You know every sum at once. Now the big sums get easier too.' : `${n} of ${of} are green. ${fresh ? `${fresh} ${fresh === 1 ? 'was' : 'were'} not asked yet.` : `${of - n} to go.`}`;
    main = n === of ? ['The board', 'tables'] : ['Next round', 'again']; more = n === of ? [['Home', 'home']] : [['The board', 'tables'], ['Home', 'home']];
  }
  else if (a.kind === 'fix') {
    ic = 'coach';
    title = r.known ? `${r.known} learned for good` : all ? 'All right!' : r.correct ? `${r.correct} of ${r.n} right` : 'Not yet';
    tip = [r.later ? `${r.later === 1 ? 'One comes' : r.later + ' come'} back in a few days.` : '', left ? `${left} more for today.` : a.early ? '' : 'That was all for today.'].filter(Boolean).join(' ') || 'They come back on their days.';
    main = left ? ['Next ones', 'due'] : ['Back to the coach', 'coach']; more = [['Home', 'home']];
  } else if (a.kind === 'skill') {
    ic = 'coach';
    title = r.got ? (all ? 'You have it!' : 'Much better') : 'Not yet';
    tip = r.got ? 'The old ones still come back on their days, so it sticks.' : `Get ${Coach.PASS} of ${Coach.N} right. Have another look at how it works.`;
    main = r.got ? ['Back to the coach', 'coach'] : ['Try again', 'again']; more = r.got ? [['Go again', 'again'], ['Home', 'home']] : [['See how it works', 'learn'], ['Coach', 'coach']];
  } else if (a.kind === 'course') {
    const ok = r.correct >= Course.PASS;
    ic = 'trophy';
    title = ok ? (r.passNew ? 'Course passed!' : 'Passed again') : 'Not yet';
    tip = ok ? 'You know the whole topic now. Its tricks stay on the Tricks page for a quick look.' : `Get ${Course.PASS} of ${Course.TEST_N} right to pass. The mistakes below show what to look at again.`;
    main = ok ? ['All courses', 'courses'] : ['Try again', 'again']; more = ok ? [['Go again', 'again'], ['Home', 'home']] : [['To the course', 'course'], ['Home', 'home']];
  } else if (a.kind === 'trick') {
    ic = 'bulb';
    const ok = trickLearned(a.id), next = TRICKS.find(t => !trickLearned(t.id));
    if (r.fresh) title = 'Trick learned!';
    tip = r.correct >= TRICK_PASS ? (r.fresh ? 'It is yours now. Use it in the levels.' : 'You still know it.') : `Get ${TRICK_PASS} of ${TRICK_N} right to learn it.`;
    if (r.correct >= TRICK_PASS && ok) { main = next ? [`Next: ${next.name}`, 'nexttrick'] : ['All tricks', 'tricks']; more = [r.fresh && tricksLearned() > 2 ? ['Which way is easiest?', 'ways'] : ['Go again', 'again'], ['All tricks', 'tricks']]; if (!next) more.pop(); }
    else { main = ['Try again', 'again']; more = [['See the trick', 'lesson'], ['All tricks', 'tricks']]; }
    const to = a.back && (a.back.label || 'To the level');
    if (a.back) { if (main[1] === 'again') more[1] = [to, 'back']; else { main = [to, 'back']; more = [['Go again', 'again']]; } }      // opened from a level: that is where the player was going
  } else {
    const st = Store.data.topics[a.topic], d2 = a.topic === 'all' ? [0, 1, 2, 3] : topicDiffs(a.topic), up = d2.find(d => d > a.d);
    tip = st && st.a >= 10 ? `${P.title}: ${Math.round(st.c / st.a * 100)}% right over ${st.a} questions.` : 'Every round makes it a little faster.';
    if (all && up !== undefined) { main = [`Try ${DIFFS[up].name}`, 'harder']; more = [['Go again', 'again'], ['Topics', 'topics']]; }
    else more = [['Topics', 'topics'], ['Home', 'home']];
  }
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${P.color}">
    <div class="res-card pass">
      <div class="res-sub">${P.title} · ${P.sub}</div>
      ${a.kind === 'tables' ? ttBoard({ up: r.up }) : `<div class="gicon big">${icon(ic, 40)}</div>`}
      ${r.fresh ? `<div class="newbest">${icon('bulb', 15)} ${tricksLearned()} of ${TRICKS.length} tricks</div>` : ''}${r.passNew ? `<div class="newbest">${icon('trophy', 15)} ${Course.count()} of ${COURSES.length} courses</div>` : ''}
      <h1>${title}</h1>
      <div class="res-stats">
        <div><b>${r.correct}<small>/${r.n}</small></b><span>right</span></div>
        <div><b>${fmtTime(r.time)}</b><span>your time</span></div>
        <div><b>${(r.time / r.n).toFixed(1)}<small>s</small></b><span>each</span></div>
      </div>
      <p class="res-tip">${tip}</p>
      ${mistakesHTML(r.wrong)}
      ${fastCard(r.fast)}
      <div class="res-btns">
        <button class="btn primary big" data-act="${main[1]}">${main[0]} ${kbd('Enter')}</button>
        ${more.map(([t, act]) => `<button class="btn ghost" data-act="${act}">${t}</button>`).join('')}
      </div>
    </div>
  </div>`;
  if (!r.quiet) setTimeout(() => sfx(r.fresh || all ? 'win' : 'star'), 200);
  if (r.fresh || r.passNew || (a.kind === 'tables' && r.up.length && Tables.count(3) === Tables.all.length)) celebrate();
  badgeToasts();
  const acts = {
    fast: fastGo(r.fast, 'drillResult', r), again: () => go('drill', a), due: () => go('drill', { kind: 'fix' }), coach: () => go('coach'), learn: () => go('learn', a.id), home: () => go('home'), flow: () => Flow.go(), topics: () => go('practice'), tables: () => go('tables', { back: a.back }), tricks: () => go('tricks'), ways: () => go('ways'),
    courses: () => go('courses'), course: () => go('course', { id: a.id }),
    lesson: () => go('trick', { id: a.id, back: a.back }), back: a.back, nexttrick: () => { const t = TRICKS.find(x => !trickLearned(x.id)); if (t) go('trick', { id: t.id }); else go('tricks'); },
    harder: () => { const d = (a.topic === 'all' ? [0, 1, 2, 3] : topicDiffs(a.topic)).find(x => x > a.d); Store.data.last.pd = d; go('drill', Object.assign({}, a, { d })); },
  };
  return {
    acts,
    onKey: e => {
      if (e.key === 'Enter') { acts[main[1]](); return true; }
      if (e.key === 'Escape') { if (a.kind === 'tables') acts.tables(); else if (a.back) a.back(); else if (a.kind === 'trick') go('tricks'); else if (a.kind === 'course') go('course', { id: a.id }); else if (a.kind === 'fix' || a.kind === 'skill') go('coach'); else if (a.kind === 'practice') go('practice'); else go('home'); return true; }
      return false;
    },
  };
};

/* ---------- workout done ---------- */
Screens.workoutDone = () => {
  const t = new Date(); t.setDate(t.getDate() + 1);
  const G = Workout.game(dayKey(t)), n = Workout.count(), streak = Store.streak(), today = Store.today();
  UI.root.innerHTML = `<div class="page narrow" style="--acc:#8f7bff">
    <div class="res-card pass">
      <div class="res-sub">Today's workout</div>
      <div class="done-ring">${icon('check', 54)}</div>
      <h1>Workout done!</h1>
      <div class="res-stats">
        <div><b>${streak}</b><span>day streak</span></div>
        <div><b>${n}</b><span>workout${n === 1 ? '' : 's'}</span></div>
        <div><b>${today}</b><span>today</span></div>
      </div>
      ${paceLine()}
      <p class="res-tip">Tomorrow's game: <b>${G.name}</b></p>
      <div class="res-btns">
        <button class="btn primary big" data-act="nav-home">Home ${kbd('Enter')}</button>
        <button class="btn ghost" data-act="more">Play one more level</button>
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx('win'), 200);
  celebrate(); badgeToasts();
  return {
    acts: { more: () => go('level', Store.nextLevel()) },
    onKey: e => { if (e.key === 'Enter' || e.key === 'Escape') { go('home'); return true; } return false; },
  };
};

/* ---------- practice one topic ---------- */
/* the topic with the lowest score, once there is enough to judge */
const weakTopic = () => TOPICS.map(t => ({ id: t.id, s: Store.data.topics[t.id] })).filter(x => x.s && x.s.a >= 10 && x.s.c / x.s.a < 0.9).sort((p, q) => p.s.c / p.s.a - q.s.c / q.s.a).map(x => x.id)[0];

Screens.practice = arg => {
  const last = Store.data.last, weak = weakTopic(), list = [{ id: 'all', name: 'Everything', sym: '∞', color: '#8f7bff' }, ...TOPICS];
  if (arg && arg.topic) { last.topic = arg.topic; delete arg.topic; }
  let topic = list.some(t => t.id === last.topic) ? last.topic : weak || 'all';
  let d = last.pd >= 0 ? last.pd : Math.max(0, DIFFS.findIndex(x => x.id === last.diff));
  const has = () => topic === 'all' ? [0, 1, 2, 3] : topicDiffs(topic);
  const fit = () => { const h = has(); if (!h.includes(d)) d = h.reduce((b, x) => Math.abs(x - d) < Math.abs(b - d) ? x : b, h[0]); };
  const keep = () => { last.topic = topic; last.pd = d; };
  const draw = () => {
    fit(); keep();
    const T = list.find(t => t.id === topic), h = has();
    const eg = (topic === 'all' ? poolGen(d) : topicGen(topic, d))();
    const y = $('#app') ? $('#app').scrollTop : 0;
    UI.root.innerHTML = `<div class="page">${topbar('')}
      <div class="sub-head"><button class="ibtn" data-act="nav-home" title="Back (Esc)">${icon('left', 20)}</button><div><h1>Practice</h1><span>No stars, just training.</span></div></div>
      ${tablesCard()}${aboutCard()}${spotCard()}
      <h2 class="sec">Or one topic</h2>
      <div class="topics">${list.map(t => {
        const s = Store.data.topics[t.id], a = s ? s.a : 0;
        return `<button class="topic ${t.id === topic ? 'on' : ''}" data-act="topic" data-id="${t.id}" style="--acc:${t.color}">
          <span class="tsym">${t.sym}</span><b>${t.name}</b><small>${t.id === 'all' ? 'all topics mixed' : a ? `${Math.round(s.c / a * 100)}% right` : 'new'}</small>${t.id === weak ? '<i class="weak">weakest</i>' : ''}</button>`;
      }).join('')}</div>
      ${hideSwitch()}
      <div class="pgo" style="--acc:${T.color}">
        <div class="seg">${DIFFS.map((x, i) => `<button class="${i === d ? 'on' : ''}" data-act="set-d" data-d="${i}" style="--acc:${x.color}" ${h.includes(i) ? '' : 'disabled'}>${x.name}</button>`).join('')}</div>
        <div class="pgo-eg">like <b>${eg.t}</b></div>
        <button class="btn primary big" data-act="start">${icon('play', 16, true)} Start ${kbd('Enter')}</button>
      </div>
    </div>`;
    if ($('#app')) $('#app').scrollTop = y;
  };
  draw();
  const start = () => { keep(); Store.save(true); go('drill', { kind: 'practice', topic, d }); };
  return {
    acts: { hide: flipHide, topic: el => { topic = el.dataset.id; sfx('key'); draw(); }, 'set-d': el => { d = +el.dataset.d; sfx('key'); draw(); }, start },
    onKey: e => {
      if (e.key === 'Enter') { start(); return true; }
      if (e.key === 'Escape') { go('home'); return true; }
      const h = has(), i = h.indexOf(d);
      if (e.key === 'ArrowRight') { if (i < h.length - 1) { d = h[i + 1]; draw(); } return true; }
      if (e.key === 'ArrowLeft') { if (i > 0) { d = h[i - 1]; draw(); } return true; }
      return false;
    },
  };
};

/* ---------- tricks ---------- */
Screens.tricks = tab => {
  if (tab) trickTab = tab;
  const n = tricksLearned(), next = TRICKS.find(t => !trickLearned(t.id));
  UI.root.innerHTML = `<div class="page">${topbar('')}
    <div class="sub-head"><button class="ibtn" data-act="nav-home" title="Back (Esc)">${icon('left', 20)}</button><div><h1>Tricks</h1><span>${n + Think.learned() + Memo.learned()} learned so far</span></div></div>
    ${trickTabs()}
    ${trickTab === 'think' ? thinkList() : trickTab === 'memo' ? memoList() : `<p class="lt-p">${n === TRICKS.length ? 'You know them all.' : 'Shortcuts that turn hard sums into easy ones.'}</p>${courseCard()}<div class="tgrid">${askCard()}${mineCard()}${waysCard()}${orderCard()}</div>${mathTricks(next)}`}
  </div>`;
  return { onKey: e => {
    if (e.key === 'Escape') { go('home'); return true; }
    if (e.key === 'Enter' && trickTab === 'math' && next) { go('trick', { id: next.id }); return true; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const l = ['math', 'think', 'memo'], k = l.indexOf(trickTab) + (e.key === 'ArrowLeft' ? -1 : 1); if (l[k]) { sfx('key'); go('tricks', l[k]); } return true; }
    return false;
  } };
};
const mathTricks = next => `${TRICK_GROUPS.map((G, g) => `<h2 class="sec" style="color:${G.color}">${G.name}</h2>
      <div class="tricks">${TRICKS.filter(t => t.g === g).map(t => {
        const m = Store.markOf('t:' + t.id), ok = m >= TRICK_PASS;
        return `<button class="trick ${ok ? 'ok' : ''} ${next && next.id === t.id ? 'next' : ''}" data-act="open-trick" data-id="${t.id}" style="--acc:${G.color}">
          <span class="tr-top"><b>${t.name}</b>${ok ? `<i class="tr-ok">${icon('check', 14)}</i>` : m ? `<i class="tr-m">${m}/${TRICK_N}</i>` : ''}</span>
          <span class="tr-eg ${(trickEg(t) + (ok ? t.ans : '?')).length > 13 ? 'long' : ''}">${trickEg(t)}${/\?$/.test(trickEg(t)) ? ` <strong>${ok ? 'No' : ''}</strong>` : ` <span><em>=</em> <strong>${ok ? t.ans : '?'}</strong></span>`}</span></button>`;
      }).join('')}</div>`).join('')}`;

Screens.trick = ({ id, back }) => {
  const i = TRICKS.findIndex(t => t.id === id), T = TRICKS[i], G = TRICK_GROUPS[T.g], ok = trickLearned(id), done = Store.markOf('do:' + id) > 0, first = !ok && !done;
  const leave = back || (() => go('tricks'));
  const two = [[`${icon('play', 16, true)} Practice it`, 'start'], [`${icon('steps', 18)} Do it with me`, 'with']];
  if (first) two.reverse();                                                              // new trick: first together, then alone
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="gintro lesson">
      <button class="btn ghost sm gback" data-act="leave">${icon('left', 16)} ${back ? back.label || 'Level' : 'Tricks'}</button>
      ${back ? '' : `<div class="tnav"><button class="ibtn" data-act="prev" title="Previous trick" ${i ? '' : 'disabled'}>${icon('left', 18)}</button><button class="ibtn" data-act="next" title="Next trick" ${i < TRICKS.length - 1 ? '' : 'disabled'}>${icon('right', 18)}</button></div>`}
      <div class="intro-badge">${ok ? `${icon('check', 14)} Learned` : `${icon('bulb', 15)} Trick ${i + 1} of ${TRICKS.length}`}</div>
      <h1>${T.name}</h1>
      <p class="gblurb">${T.idea}</p>
      <div class="ex">
        <div class="ex-q ${T.eg.length > 15 ? 'long' : ''}">${T.eg}</div>
        ${T.steps.map((s, k) => `<div class="ex-s" style="animation-delay:${250 + k * 320}ms"><i>${k + 1}</i><span>${s[0]}</span><b>${s[1]}</b></div>`).join('')}
      </div>
      <p class="ex-more">${T.more}</p>
      <p class="ex-why">${icon('bulb', 14)} Why it works: ${T.why}</p>
      ${See.has(id) ? `<button class="see-link" data-act="see">${icon('eye', 16)} See why it works${Store.markOf('sw:' + id) ? ` <i>${icon('check', 12)} seen</i>` : ''}</button>` : ''}
      <p class="ex-when">${icon('fork', 14)} Use it when ${T.when}.</p>
      <div class="lbtns"><button class="btn primary big" data-act="${two[0][1]}">${two[0][0]} ${kbd('Enter')}</button><button class="btn ghost big" data-act="${two[1][1]}">${two[1][0]}</button></div>
      <div class="best-line">${ok ? 'You know this one.' : first ? 'First together, step by step. Then on your own.' : `${TRICK_N} questions. Get ${TRICK_PASS} right and the trick is yours.`}</div>
    </div>
  </div>`;
  const hop = k => { if (!back && TRICKS[i + k]) go('trick', { id: TRICKS[i + k].id }); };
  const acts = { leave, see: () => go('see', { id, back: Object.assign(() => go('trick', { id, back }), { label: T.name }) }), start: () => go('drill', { kind: 'trick', id, back }), with: () => go('solve', { id, back }), prev: () => hop(-1), next: () => hop(1) };
  return {
    acts,
    onKey: e => {
      if (e.key === 'Enter') { acts[two[0][1]](); return true; }
      if (e.key === 'Escape') { leave(); return true; }
      if (e.key === 'ArrowLeft') { hop(-1); return true; }
      if (e.key === 'ArrowRight') { hop(1); return true; }
      return false;
    },
  };
};

/* ---------- all games ---------- */
Screens.games = () => {
  let cat = Store.data.last.cat || 'all';
  let q = '', rest = '';                                    // what stands in the search box, and the list without a search
  /* every word must be in the name, the kind or the short text; a name that starts with it comes first */
  const hits = () => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), rank = g => { const n = g.name.toLowerCase(), x = q.toLowerCase(); return n.startsWith(x) ? 0 : n.includes(x) ? 1 : 2; };
    return GAMES.filter(g => { const t = (g.name + ' ' + g.tag + ' ' + (CATS.find(c => c.id === g.cat) || { name: '' }).name + ' ' + g.blurb).toLowerCase(); return w.every(x => t.includes(x)); }).sort((a, b) => rank(a) - rank(b));
  };
  const found = () => { const l = hits(); return l.length ? `<h2 class="sec"><span>${l.length} game${l.length === 1 ? '' : 's'}</span> <small>found${TOUCH || !l.length ? '' : ` · ${kbd('Enter')} opens ${l[0].name}`}</small></h2>${gameCards(l, { [Workout.game().id]: 'Today' })}` : `<p class="gnone">No game like that. Try another word, like <b>memory</b> or <b>dice</b>.</p>`; };
  const tried = GAMES.filter(g => Store.game(g.id).plays).length;
  const draw = () => {
    const y = UI.root.scrollTop, favs = cat === 'all' ? favGames() : [], shelves = CATS.filter(c => cat === 'all' || c.id === cat), day = Workout.game(), on = GAMES.filter(g => cat === 'all' || g.cat === cat), out = on.filter(g => isOut(g.id)), left = Find.left().length;
    const fresh = cat === 'all' ? JUST_ADDED.map(id => GAMES.find(g => g.id === id)).filter(g => g && !Store.game(g.id).plays && !isOut(g.id)) : [];
    rest = `${cat === 'all' && left && !Find.begun() ? findCard() : ''}
      ${cat === 'all' ? pairCard() : ''}
      ${fresh.length ? `<h2 class="sec"><span class="new-h">Just added</span> <small>${fresh.length} new game${fresh.length === 1 ? '' : 's'} to try</small>${fresh.length > 4 ? `<button class="sec-all" data-act="gnew">See all ${icon('right', 14)}</button>` : ''}</h2>${gameCards(fresh.slice(0, 4))}` : ''}
      ${favs.length ? `<h2 class="sec"><span class="fav-h">Favorites</span> <small>the ones you gave a heart</small></h2>${gameCards(favs, { [day.id]: 'Today' })}` : ''}
      ${shelves.map(c => `<h2 class="sec"><span style="color:${c.color}">${c.name}</span> <small>${c.note}</small></h2>${gameCards(GAMES.filter(g => g.cat === c.id && !isOut(g.id)), { [day.id]: 'Today' })}`).join('')}
      ${cat === 'all' && left && Find.begun() ? `<button class="btn ghost fmore" data-act="open-find">${icon('up', 16)} Find more games you like (${left} left)</button>` : ''}
      ${out.length ? `<details class="gaway"><summary>${icon('right', 15)} Not for you <small>${out.length} game${out.length === 1 ? '' : 's'}</small></summary>${gameCards(out)}</details>` : ''}`;
    UI.root.innerHTML = `<div class="page">${topbar('games')}
      <div class="sub-head games-h"><div><h1>Mind games</h1><span>${tried ? `${icon('star', 13, true)} ${allGameStars()} of ${GAMES.length * 12} stars · ${tried === GAMES.length ? 'all tried' : `${tried} of ${GAMES.length} tried`}` : `${GAMES.length} games, each in 4 difficulties.`}</span></div><button class="btn ghost" data-act="any">${icon('spin', 16)} Surprise me</button></div>
      <div class="cats">${[{ id: 'all', name: 'All', color: '#f3f4fb' }, ...CATS].map(c => `<button class="${c.id === cat ? 'on' : ''}" data-act="cat" data-id="${c.id}" style="--acc:${c.color}">${c.name} <i>${c.id === 'all' ? GAMES.length : GAMES.filter(g => g.cat === c.id).length}</i></button>`).join('')}</div>
      <label class="gfind ${q ? 'has' : ''}">${icon('search', 17)}<input id="gq" type="text" placeholder="Find a game" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Find a game">${tx(kbd('/'), '')}<button class="gfind-x" data-act="gclear" aria-label="Clear">${icon('x', 14)}</button></label>
      <div id="glist">${q ? found() : rest}</div>
    </div>`;
    UI.root.scrollTop = y;
    const box = $('#gq'); box.value = q;
    box.addEventListener('input', () => { q = box.value.trim(); $('#glist').innerHTML = q ? found() : rest; box.parentNode.classList.toggle('has', !!q); });      // only the list is drawn again: the cursor stays in the box
  };
  draw();
  const any = () => { const l = GAMES.filter(g => !isOut(g.id)), fresh = l.filter(g => !Store.game(g.id).plays); go('game', pick(fresh.length ? fresh : l.length ? l : GAMES).id); };
  return {
    acts: { gclear: () => { const had = !!q; q = ''; const b = $('#gq'); b.value = ''; b.parentNode.classList.remove('has'); $('#glist').innerHTML = rest; if (had && !TOUCH) b.focus(); },
      /* all the new games on one page */
      gnew: () => { const l = JUST_ADDED.map(id => GAMES.find(g => g.id === id)).filter(g => g && !isOut(g.id)); q = ''; $('#gq').value = ''; $('.gfind').classList.remove('has'); $('#glist').innerHTML = `<h2 class="sec"><span class="new-h">Just added</span> <small>${l.length} new games</small><button class="sec-all" data-act="gclear">${icon('left', 14)} All games</button></h2>${gameCards(l, { [Workout.game().id]: 'Today' })}`; UI.root.scrollTop = 0; sfx('key'); }, cat: el => { q = ''; cat = el.dataset.id; Store.data.last.cat = cat; sfx('key'); UI.root.scrollTop = 0; draw(); }, any },
    onKey: e => {
      if (e.key === '/') { const b = $('#gq'); if (b) { b.focus(); b.select(); } return true; }
      if (e.key === 'Enter' && q) { const l = hits(); if (l.length) go('game', l[0].id); return true; }
      if (e.key === 'Escape' && q) { UI.cur.acts.gclear(); return true; }
      if (e.key === 'Escape') { go('home'); return true; }
      const ids = ['all', ...CATS.map(c => c.id)], i = ids.indexOf(cat), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
      if (ids[j]) { cat = ids[j]; Store.data.last.cat = cat; draw(); return true; }
      return false;
    },
  };
};

/* ---------- the daily challenge ---------- */
const niceDay = day => (day ? new Date(day + 'T12:00') : new Date()).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const secs1 = t => t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${t.toFixed(1)}s`;
function weekBars() {
  const out = [], d = new Date(); d.setDate(d.getDate() - 6);
  const l = seqTo(7).map(() => { const r = { t: Daily.time(dayKey(d)), n: 'SMTWTFS'[d.getDay()] }; d.setDate(d.getDate() + 1); return r; });
  const top = Math.max(1, ...l.map(x => x.t || 0));
  l.forEach((x, i) => out.push(`<div class="wb ${i === 6 ? 'today' : ''}"><em>${x.t ? secs1(x.t) : ''}</em><i class="${x.t ? '' : 'none'}" style="height:${x.t ? Math.max(10, Math.round(x.t / top * 62)) : 5}px"></i><span>${x.n}</span></div>`));
  return `<div class="wbars">${out.join('')}</div>`;
}
Screens.daily = () => {
  const t = Daily.time(), best = Daily.best(), n = Daily.days().length, kept = Daily.open();
  UI.root.innerHTML = `<div class="page narrow" style="--acc:#ff6fb1">
    <div class="gintro">
      <button class="btn ghost sm gback" data-act="nav-home">${icon('left', 16)} Home</button>
      <div class="intro-badge">${niceDay()}</div>
      <div class="gicon big">${icon('calendar', 40)}</div>
      <h1>Daily math</h1>
      <p class="gblurb">${t === null ? 'The same 10 questions for everyone, new every day.' : 'You did today\'s challenge. New questions tomorrow.'}</p>
      ${t === null ? `<ul class="how"><li>It starts easy and ends extra hard.</li><li>Your time counts. A wrong answer adds ${Daily.PENALTY} seconds.</li><li>Only your first try of the day counts.</li></ul>` : `<div class="res-score"><b>${secs1(t)}</b><span>${t === best && n > 1 ? 'your best time so far!' : 'your time today'}</span></div>`}
      ${n ? weekBars() : '<div class="sp"></div>'}
      ${t === null ? `<button class="btn primary big" data-act="start">${icon('play', 16, true)} ${kept ? 'Go on' : 'Start'} ${kbd('Enter')}</button>` : `<div class="res-btns"><button class="btn primary big" data-act="nav-home">Home ${kbd('Enter')}</button><button class="btn ghost" data-act="start">Play it again for fun</button></div>`}
      <div class="best-line">${kept ? `Your place is saved: question <b>${Math.min(10, kept.s.log.length + 1)}</b> of 10, clock at <b>${fmtTime(Math.floor(kept.s.time))}</b>.` : n ? `Your best: <b>${secs1(best)}</b> · ${n} day${n === 1 ? '' : 's'} played` : 'Good luck!'}</div>
    </div>
  </div>`;
  const start = () => go('dailyPlay');
  return { acts: { start }, onKey: e => { if (e.key === 'Enter') { if (t === null) start(); else go('home'); return true; } if (e.key === 'Escape') { go('home'); return true; } return false; } };
};
Screens.dailyPlay = () => {
  const day = dayKey(), first = Daily.time(day) === null;
  const S = makeSession({ title: 'Daily math', sub: first ? niceDay() : 'Just for fun', color: '#ff6fb1', onQuit: () => go('daily') });
  const kinds = [...Array(3).fill(0), ...Array(3).fill(1), 2, 2, 3, 3], qs = Daily.set(day), sig = strHash(qs.map(q => q.t).join('|')), was = first && Daily.open(day), key = day + ':math';
  /* only the first try counts, so it cannot be started again: when you leave, it waits for you */
  const keep = () => {
    if (!first || Daily.time(day) !== null) return;
    const s = S.place(); if (!s.log.length) return;
    Store.data.open[key] = { sig, s }; Store.save(true);
  };
  runQuestions(S, qs, {
    saved: was && was.sig === sig ? JSON.parse(JSON.stringify(was.s)) : null,
    caption: i => `<span style="color:${DIFFS[kinds[i]].color}">${DIFFS[kinds[i]].name}</span>`,
    onDone: r => {
      const total = r.time + (r.log.length - r.correct) * Daily.PENALTY, old = Daily.best();
      if (first) Daily.save(total, day);
      delete Store.data.open[key];
      Store.finishDrill(r.log.length, r.correct, r.time, r.log);
      go('dailyResult', { r, total, first, best: old, day, fast: Faster.of(qs, r.log) });
    },
  });
  if (first) { S.every(keep, 5000); S.saved = 'The clock is stopped. Your place stays saved.'; }
  return { acts: S.acts, dispose: () => { keep(); S.dispose(); }, freeze: a => { keep(); S.freeze(a); }, onKey: S.onKey };
};
Screens.dailyResult = a => {
  const { r, total, first, best, day } = a;
  const isBest = first && best !== null && total < best, wrong = r.log.length - r.correct;
  UI.root.innerHTML = `<div class="page narrow" style="--acc:#ff6fb1">
    <div class="res-card pass">
      <div class="res-sub">Daily math · ${first ? niceDay(day) : 'just for fun'}</div>
      ${isBest ? `<div class="newbest">${icon('trophy', 15)} Your best time!</div>` : ''}
      <div class="res-score"><b>${secs1(total)}</b><span>${wrong ? `${secs1(r.time)} + ${wrong * Daily.PENALTY}s for ${wrong} mistake${wrong === 1 ? '' : 's'}` : 'no mistakes'}</span></div>
      ${weekBars()}
      ${mistakesHTML(r.wrong)}
      ${fastCard(a.fast)}
      <div class="res-btns"><button class="btn primary big" data-act="nav-home">Home ${kbd('Enter')}</button><button class="btn ghost" data-act="share">${icon('share', 16)} ${tx('Copy result', 'Share')}</button>${r.wrong.length ? `<button class="btn ghost" data-act="open-fix">Fix my mistakes</button>` : ''}</div>
    </div>
  </div>`;
  if (!a.quiet) setTimeout(() => sfx('win'), 200);
  if ((isBest || (first && !wrong)) && !a.quiet) celebrate();
  badgeToasts();
  return { acts: { fast: fastGo(a.fast, 'dailyResult', a), share: () => shareText(dailyText(r, total)), 'open-fix': () => go('drill', { kind: 'fix', early: true, last: r.wrong.length }) }, onKey: e => { if (e.key === 'Enter' || e.key === 'Escape') { go('home'); return true; } return false; } };
};

/* ---------- the puzzle of the day ---------- */
/* the last seven days: which game, and is it solved */
function puzzleWeek(day) {
  const d = new Date(), now = dayKey(); d.setDate(d.getDate() - 6);
  return `<div class="pzw">${seqTo(7).map(() => { const k = dayKey(d), P = Puzzle.of(k), t = Puzzle.time(k), l = 'SMTWTFS'[d.getDay()]; d.setDate(d.getDate() + 1); const tag = k > now ? 'div' : 'button'; return `<${tag} class="pzd ${k === now ? 'now' : ''} ${k === day ? 'cur' : ''} ${t !== null ? 'done' : k < now ? 'open' : ''} ${k > now ? 'later' : ''}" ${k > now ? '' : `data-act="day" data-k="${k}"`} style="--acc:${P.game.color}" title="${P.game.name}"><span>${l}</span><i>${icon(t !== null ? 'check' : P.game.icon, 17)}</i></${tag}>`; }).join('')}</div>`;
}
/* one of these days that was missed can still be solved */
const shortDay = day => new Date(day + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const dayName = day => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' }); };
Screens.puzzle = arg => {
  const now = dayKey(), day = arg && arg.day && arg.day < now ? arg.day : now, old = day !== now, P = Puzzle.of(day), G = P.game, t = Puzzle.time(day), best = Puzzle.best(P.id), n = Puzzle.days().length, kept = Puzzle.open(day), teach = t === null && !kept && Lesson.fresh(P.id);
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="gintro">
      <button class="btn ghost sm gback" data-act="nav-home">${icon('left', 16)} Home</button>
      <div class="intro-badge">${shortDay(day)}</div>
      <div class="gicon big">${icon(G.icon, 40)}</div>
      <h1>${G.name}</h1>
      <p class="gblurb">${old ? (t === null ? `${kept ? '' : 'You missed this one. '}${G.blurb}` : 'Solved.') : t === null ? `Today's puzzle. ${G.blurb}` : 'Solved. A new puzzle comes tomorrow.'}</p>
      ${t === null ? `${demoHTML(P.id)}${teach ? '' : Lesson.button(P.id)}` : `<div class="res-score"><b>${secs1(t)}</b><span>${old ? 'your time' : 'your time today'}</span></div>`}
      ${puzzleWeek(day)}
      ${t === null ? (teach ? `<button class="btn primary big" data-act="how">${icon('bulb', 18)} Show me how to play ${kbd('Enter')}</button><button class="btn ghost howp" data-act="start">I know it. Start</button>` : `<button class="btn primary big" data-act="start">${icon('play', 16, true)} ${kept ? 'Go on' : 'Start'} ${kbd('Enter')}</button>`) : `<div class="res-btns"><button class="btn primary big" data-act="nav-home">Home ${kbd('Enter')}</button><button class="btn ghost" data-act="more">More ${G.name}</button></div>`}
      <div class="best-line">${kept ? `Your board is saved. The clock stands at <b>${fmtTime(Math.floor(kept.secs))}</b>.` : n ? `${best !== null ? `Your best ${G.name}: <b>${secs1(best)}</b> · ` : ''}${n} puzzle${n === 1 ? '' : 's'} solved` : 'A different game every day of the week.'}</div>
    </div>
  </div>`;
  const start = () => go('puzzlePlay', { day });
  const how = () => openHow(P.id, { end: 'Start the puzzle', onEnd: start, onClose: () => go('puzzle', arg) });
  return { acts: { start, how, more: () => go('game', P.id), day: el => { sfx('key'); go('puzzle', { day: el.dataset.k }); } }, onKey: e => { if (e.key === 'Enter') { if (teach) how(); else if (t === null) start(); else go('home'); return true; } if (e.key === 'Escape') { go('home'); return true; } return false; } };
};
Screens.puzzlePlay = arg => {
  const day = (arg && arg.day) || dayKey(), P = Puzzle.of(day), G = P.game;
  const S = makeSession({ title: G.name, sub: `Daily puzzle · ${DIFFS[P.d].name}`, color: G.color, how: P.id, onQuit: () => go('puzzle', { day }) });
  $('.play', UI.root).classList.add('oneoff');                               // no skipping
  S.d = P.d; S.end = () => {};
  const kept = Puzzle.open(day); let start = null, sig = 0, last = '';
  /* what is on the board stays saved, so the puzzle can be finished later */
  const keep = () => {
    if (start === null || S.solved || Puzzle.time(day) !== null) return;
    const s = JSON.stringify(S.keep.get()); if (s === last && last === start) return;
    last = s;
    if (s === start) delete Store.data.open[day]; else Store.data.open[day] = { sig, secs: Math.round(S.secs() * 10) / 10, s: JSON.parse(s) };
    Store.save(true);
  };
  freeClock(S, 'up', secs => {
    const before = Puzzle.best(P.id), first = Puzzle.time(day) === null;
    if (first) Puzzle.save(secs, day);
    delete Store.data.open[day];
    Store.round(1, 1, secs); Store.save();
    setTimeout(() => { if (S.alive) go('puzzleResult', { P, secs, first, before, day }); }, 950);
  });
  withSeed('puzzle ' + day, () => G.start(S));
  S.acts.skip = () => {};
  start = last = JSON.stringify(S.keep.get()); for (const c of S.stage.innerHTML) sig = (sig * 31 + c.charCodeAt(0)) | 0;
  if (kept && kept.sig === sig) { S.from(kept.secs); S.keep.set(JSON.parse(JSON.stringify(kept.s))); }       // only on the very same board
  S.every(keep, 5000); S.saved = 'The clock is stopped. Your board stays saved.';
  return { acts: S.acts, dispose: () => { keep(); S.dispose(); }, freeze: a => { keep(); S.freeze(a); }, onKey: S.onKey };
};
Screens.puzzleResult = ({ P, secs, first, before, day = dayKey() }) => {
  const G = P.game, rec = first && before !== null && secs < before;
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="res-card pass">
      <div class="res-sub">Daily puzzle · ${day === dayKey() ? niceDay() : dayName(day)}</div>
      <div class="gicon big">${icon(G.icon, 40)}</div>
      ${rec ? `<div class="newbest">${icon('trophy', 15)} Your fastest ${G.name}!</div>` : ''}
      <div class="res-score"><b>${secs1(secs)}</b><span>${G.name} solved</span></div>
      ${puzzleWeek(day)}
      <div class="res-btns"><button class="btn primary big" data-act="nav-home">Home ${kbd('Enter')}</button><button class="btn ghost" data-act="share">${icon('share', 16)} ${tx('Copy result', 'Share')}</button><button class="btn ghost" data-act="more">More ${G.name}</button></div>
    </div>
  </div>`;
  celebrate(); badgeToasts();
  const text = `Brain Gym puzzle, ${new Date(day + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}\n${G.name} solved in ${secs1(secs)}${shareLink()}`;
  return { acts: { share: () => shareText(text), more: () => go('game', P.id), day: el => go('puzzle', { day: el.dataset.k }) }, onKey: e => { if (e.key === 'Enter' || e.key === 'Escape') { go('home'); return true; } return false; } };
};

/* ---------- sharing the daily result: only when the player taps the button ---------- */
async function shareText(text) {
  try { if (tx(0, 1) && navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(t); t.select();
    try { ok = document.execCommand('copy'); } catch (x) { /* no copying here */ }
    t.remove();
  }
  toast(`<span class="bic">${icon(ok ? 'check' : 'x', 20)}</span><span><small>${ok ? 'Copied' : 'Could not copy'}</small><b>${ok ? 'Now paste it to a friend' : 'This device does not allow it'}</b></span>`, ok ? '#3ddc97' : '#ff5c72');
}
const shareLink = () => /^https:/.test(location.protocol) ? `\n${location.origin}${location.pathname.replace(/index\.html$/, '')}` : '';
const dailyText = (r, total) => {
  return `Brain Gym daily, ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}\n${r.log.map(l => l[1] ? '🟩' : '🟥').join('')}\n${r.correct} of ${r.log.length} in ${secs1(total)}${shareLink()}`;
};

/* ---------- the math check ---------- */
function scoreChart() {
  const l = Check.days().slice(-10).map(d => ({ d, s: Store.markOf('mr:' + d) }));
  if (!l.length) return '<p class="wk-l">No score yet. The check takes about 2 minutes.</p>';
  const W = 560, H = 150, px = i => l.length === 1 ? W / 2 : 26 + i * (W - 52) / (l.length - 1), py = v => H - 34 - v / 100 * (H - 62);
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  return `<svg class="schart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your math scores">${[0, 50, 100].map(v => `<line x1="0" x2="${W}" y1="${py(v)}" y2="${py(v)}"/>`).join('')}
    ${l.length > 1 ? `<polyline points="${l.map((x, i) => `${px(i)},${py(x.s)}`).join(' ')}"/>` : ''}
    ${l.map((x, i) => `<circle cx="${px(i)}" cy="${py(x.s)}" r="${i === l.length - 1 ? 6 : 4}"/><text class="v" x="${px(i)}" y="${py(x.s) - 12}">${x.s}</text>${i === 0 || i === l.length - 1 || l.length < 6 ? `<text x="${px(i)}" y="${H - 8}">${day(x.d)}</text>` : ''}`).join('')}</svg>`;
}
Screens.check = () => {
  const last = Check.last(), n = Check.days().length;
  UI.root.innerHTML = `<div class="page narrow" style="--acc:#8f7bff">
    <div class="gintro">
      <button class="btn ghost sm gback" data-act="nav-home">${icon('left', 16)} Home</button>
      <div class="gicon big">${icon('route', 40)}</div>
      <h1>Math check</h1>
      <p class="gblurb">${last === null ? 'Find out where you stand. It takes about 2 minutes.' : 'See if your math score goes up.'}</p>
      <ul class="how"><li>${Check.N} questions that adapt to you.</li><li>Right: the next one is harder. Wrong: easier.</li><li>Mistakes are normal here. Do not guess, skip.</li></ul>
      ${n ? `<div class="schart-w">${scoreChart()}</div>` : '<div class="sp"></div>'}
      <button class="btn primary big" data-act="start">${icon('play', 16, true)} Start ${kbd('Enter')}</button>
      <div class="best-line">${last === null ? 'You get a math score from 1 to 100.' : `Last score: <b>${last}</b> · best: <b>${Check.best()}</b>`}</div>
    </div>
  </div>`;
  const start = () => go('checkPlay');
  return { acts: { start }, onKey: e => { if (e.key === 'Enter') { start(); return true; } if (e.key === 'Escape') { go('home'); return true; } return false; } };
};
Screens.checkPlay = () => {
  const S = makeSession({ title: 'Math check', sub: 'It adapts to you', color: '#8f7bff', onQuit: () => go('home') });
  let pos = Check.start(); const path = [], seen = new Set();
  runQuestions(S, [], {
    n: Check.N, brief: true,
    adapt: (i, last) => {
      if (last) { pos = Check.move(pos, i - 1, last.ok, last.secs); path.push(pos); }
      const q = tryGen(() => Check.question(pos), x => !seen.has(x.t), 40); seen.add(q.t);
      return q;
    },
    onDone: r => {
      const l = r.log[r.log.length - 1];
      pos = Check.move(pos, Check.N - 1, l[1], 0); path.push(pos);
      const place = Check.place(path), before = Check.last(), score = Check.score(place);
      Check.save(place);
      const x = LADDER[Math.round(place)];
      if (!Store.stars()) Store.data.last.diff = DIFFS[x.d].id;
      Store.data.settings.met = true;
      Store.finishDrill(r.log.length, r.correct, r.time, r.log);
      go('checkResult', { r, score, before, d: x.d, ch: x.l.ch });
    },
  });
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};
Screens.checkResult = ({ r, score, before, d, ch }) => {
  const D = DIFFS[d], up = before !== null && score > before, next = Store.nextLevel();
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${D.color}">
    <div class="res-card pass">
      <div class="res-sub">Math check</div>
      ${up ? `<div class="newbest">${icon('trophy', 15)} Up by ${score - before}!</div>` : ''}
      <div class="res-score"><b>${score}</b><span>of 100</span></div>
      <div class="ladder"><i style="left:${score}%"></i>${DIFFS.map(x => `<span style="--acc:${x.color}" class="${x === D ? 'on' : ''}">${x.name}</span>`).join('')}</div>
      <p class="res-tip">You are at <b>${D.name}</b>, around “${ch}”.${before === null ? ' Easier levels are open now, so you can start right there.' : ''}</p>
      ${mistakesHTML(r.wrong)}
      <div class="res-btns"><button class="btn primary big" data-act="play">Play ${diffOf(next.diff).name} · Level ${next.idx + 1} ${kbd('Enter')}</button><button class="btn ghost" data-act="nav-home">Home</button></div>
    </div>
  </div>`;
  setTimeout(() => sfx('win'), 200);
  if (up || before === null) celebrate();
  badgeToasts();
  const play = () => go('level', next);
  return { acts: { play }, onKey: e => { if (e.key === 'Enter') { play(); return true; } if (e.key === 'Escape') { go('home'); return true; } return false; } };
};

/* ---------- the very first start ---------- */
Screens.welcome = () => {
  const met = () => { Store.data.settings.met = true; Store.save(true); };
  UI.root.innerHTML = `<div class="page narrow welcome">
    <div class="wel">
      <div class="wel-logo">${LOGO}</div>
      <h1>Brain Gym</h1>
      <p>Train your head for 5 minutes a day.</p>
      <div class="wel-l">
        <div style="--acc:#4da3ff"><span class="gicon">${icon('target', 22)}</span><span><b>100 math levels</b><small>All in your head, from 7 + 8 to 47 × 36</small></span></div>
        <div style="--acc:#ff8a4d"><span class="gicon">${icon('games', 22)}</span><span><b>${GAMES.length} mind games</b><small>Numbers, logic, memory and focus</small></span></div>
        <div style="--acc:#ffd166"><span class="gicon">${icon('bulb', 22)}</span><span><b>It shows you how</b><small>Every mistake comes with the easy way</small></span></div>
      </div>
      <button class="btn primary big" data-act="find">Find my level ${kbd('Enter')}</button>
      <button class="btn ghost" data-act="begin">Start from the beginning</button>
      ${Sync.ready() ? '<button class="tlink" data-act="have">I already play on another device</button>' : ''}
      <div class="wel-n">No ads. No account needed.</div>
    </div>
  </div>`;
  const find = () => { met(); go('check'); };
  return { acts: { find, begin: () => { met(); go('home'); }, have: () => { met(); go('home'); openSettings('sync'); } }, onKey: e => { if (e.key === 'Enter') { find(); return true; } return false; } };
};
