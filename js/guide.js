'use strict';
/* Learning by doing: the steps of a sum that the player fills in (after a mistake and in "Do it with me"),
   and the game "Which way is easiest?". What the tricks are and how they work stands in tricks.js. */

/* ---------- the steps, done by the player ---------- */
/* Draws the steps into host. The one that is asked has a box, the keypad types into it. A right number goes on by itself;
   after two wrong tries the step is shown. done(helped) comes after the last one, empty() when Enter is pressed with nothing typed. */
function walk(S, pad, host, steps, { done, empty }) {
  const tells = (note, r) => new RegExp('(^|[^\\d.])' + String(r).replace('.', '\\.') + '($|[^\\d.]|\\.$)').test(note);      // a note with the answer in it waits
  let at = 0, miss = 0, helped = 0, busy = false, calm = false;
  const now = () => $('.st-in', host), say = t => { $('.w-say', host).innerHTML = t || ''; };
  const mirror = () => { const b = now(); if (b) { b.className = 'st-in'; b.textContent = pad.value; } };
  const draw = () => {
    host.innerHTML = `<div class="stp walk ${steps.length > 4 ? 'many' : ''}">${steps.map(([l, r, note], k) => k < at
      ? `<div class="st-r was"><i>${icon('check', 13)}</i><span>${stepIs(l)} <b>${r}</b></span></div>`
      : k === at ? `<div class="st-r now"><i>${k + 1}</i><span>${stepIs(l)} <b class="st-in"></b>${note && !tells(note, r) ? `<small>${note}</small>` : ''}</span></div>`
        : `<div class="st-r todo"><i>${k + 1}</i><span></span></div>`).join('')}</div><div class="w-say" aria-live="polite"></div>`;
    mirror();
    const b = now(); if (b && S.stage.scrollHeight > S.stage.clientHeight) b.closest('.st-r').scrollIntoView({ block: 'center' });
  };
  const settle = () => { const n = at; calm = false; S.later(() => { if (at === n) calm = true; }, 900); };      // Enter out of habit, right after a number that was already taken, does nothing
  const forward = () => {
    if (!host.isConnected) return;                                                       // the player has already gone on: hands off the next question
    at++; miss = 0; busy = false; pad.clear(); settle();
    pad.hold = true; S.later(() => { pad.hold = false; }, 100);                          // digits typed too much do not land in the next step
    draw();
    if (at < steps.length) return;
    pad.onEnter = pad.onInput = null; pad.lock(true);
    done(helped);
  };
  const tell = () => {                                                                   // shows the number of this step, then goes on
    if (busy || at >= steps.length) return;
    busy = true; helped++; say('');
    const b = now(); b.className = 'st-in told'; b.textContent = steps[at][1];
    S.later(forward, 1100);
  };
  pad.lock(false); pad.mark(null); pad.note(''); pad.clear(); pad.hold = false;
  pad.onInput = v => { if (busy) return; mirror(); say(''); if (v && sameNum(v, steps[at][1]) && !/\.0*$/.test(v)) { sfx('pop'); forward(); } };
  pad.onEnter = v => {
    if (busy) return;
    if (v === '' || v === '.' || v === '0.') { if (!calm) return; if (empty && !at) empty(); else say('Type the number for this step.'); return; }
    if (sameNum(v, steps[at][1])) { sfx('pop'); forward(); return; }
    miss++; sfx('bad'); pad.clear();
    if (miss > 1) { tell(); return; }
    const b = now(); b.className = 'st-in no'; b.textContent = v; void b.offsetWidth; b.classList.add('shake');
    say('Not quite. Try that step again.');
  };
  S.acts['w-show'] = tell;
  settle(); draw();
}

/* ---------- after a mistake ---------- */
/* doing: the player does the sum again in steps. Otherwise all the steps are shown at once. */
function mistakeCard(S, pad, q, v, doing, onward, ready) {
  const steps = howOf(q), why = Coach.why(q, v), right = `Right answer: <b>${fmtAns(q)}</b>`;
  if (!steps) doing = false;
  S.keys = null; S.foot.classList.remove('off'); S.foot.classList.toggle('walk', doing); S.foot.classList.toggle('waiting', !doing);
  S.stage.innerHTML = `<div class="howto ${doing ? 'doing' : ''}"><div class="ht-q">${q.t}</div><div class="ht-a">${!doing ? right : v === null ? 'Now you do it.' : `Not ${q.pre || ''}${v}${q.suf || ''}. Do it once more with me.`}</div>${why ? `<div class="ht-w">${why}</div>` : ''}
    <div class="ht-s">${steps && !doing ? stepsHTML(steps) : ''}</div>
    <div class="ht-b">${doing ? '<button class="btn ghost sm" data-act="w-all">Just show me</button>' : `${steps ? '<button class="btn ghost" data-act="w-do">Do it with me</button>' : ''}<button class="btn primary" data-act="goon">${onward}</button>`}</div></div>`;
  S.acts['w-all'] = () => mistakeCard(S, pad, q, v, false, onward, ready);
  S.acts['w-do'] = () => mistakeCard(S, pad, q, null, true, onward, ready);
  if (!doing) { pad.onEnter = pad.onInput = null; pad.clear(); pad.lock(true); ready(); return; }
  walk(S, pad, $('.ht-s', S.stage), steps, {
    empty: S.acts['w-all'],
    done: () => {
      sfx('ok', 1);
      $('.ht-a', S.stage).innerHTML = right;
      $('.ht-b', S.stage).innerHTML = `<button class="btn primary" data-act="goon">${onward}</button>`;
      S.foot.classList.add('waiting'); ready();
    },
  });
}

/* ---------- a trick, done together: two sums step by step, then two alone ---------- */
Screens.solve = ({ id, back }) => {
  const T = trickOf(id), eg = T.eg.replace('²', '^2');
  const S = makeSession({ title: T.name, sub: 'Do it with me', color: TRICK_GROUPS[T.g].color, onQuit: () => go('trick', { id, back }) });
  const qs = makeSet(T.gen, 6).filter(q => asText(q.t) !== eg).slice(0, 4), N = qs.length, log = [], pad = S.pad({ max: 8 });
  let i = 0, alone = 0, next = null, secs = 0;
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i>'.repeat(N);
  const seg = c => { $$('i', S.bar)[i].className = c; };
  const on = () => {
    i++;
    if (i < N) { ask(); return; }
    Store.mark('do:' + id, 1);
    Store.finishDrill(log.length, alone, secs, log);
    go('solveDone', { id, back, alone, of: log.length });
  };
  const together = (q, head) => {
    S.keys = null; S.foot.classList.remove('off', 'waiting'); S.foot.classList.add('walk');
    S.stage.innerHTML = `<div class="howto doing"><div class="ht-a">${head}</div><div class="ht-q big">${q.t}</div><div class="ht-s"></div><div class="ht-b"><button class="btn ghost sm" data-act="w-show">Show this step</button></div></div>`;
    walk(S, pad, $('.ht-s', S.stage), T.way(sumOf(q)), {
      done: () => {
        sfx('ok', i); if (i < 2) seg('ok');
        $('.ht-a', S.stage).innerHTML = `The answer: <b>${fmtAns(q)}</b>`;
        $('.ht-b', S.stage).innerHTML = `<button class="btn primary" data-act="goon">${i === 1 ? 'Now on my own' : i === N - 1 ? 'Finish' : 'Next'} ${kbd('Enter')}</button>`;
        S.foot.classList.add('waiting');
        S.later(() => { next = () => { next = null; on(); }; }, 300);
      },
    });
  };
  const ask = () => {
    const q = qs[i];
    next = null; S.hud({ text: `${i + 1} / ${N}` }); seg('cur');
    if (i < 2) { together(q, i ? 'Once more together' : `First one together: ${T.tip[0].toLowerCase() + T.tip.slice(1)}`); return; }
    const from = performance.now() - S.away;
    showQuestion(S, pad, q, {
      cap: i === 2 ? 'Now on your own' : 'And one more', skip: 'Do it with me',
      answer: v => {
        const ok = v !== null && sameNum(v, q.a), t = (performance.now() - S.away - from) / 1000;
        secs += t; log.push([trickTopic(q), ok, Math.round(t * 10) / 10]);
        pad.lock(true); pad.mark(ok ? 'ok' : 'bad'); seg(ok ? 'ok' : 'bad');
        const sk = $('.skip', S.stage); if (sk) sk.remove();
        if (ok) { alone++; sfx('ok', i); S.later(on, 480); return; }
        sfx('bad'); if (v !== null) pad.shake();
        S.later(() => together(q, v === null ? 'Together then' : `Not ${q.pre || ''}${v}. Let's do it together.`), v === null ? 0 : 520);
      },
    });
  };
  pad.onWait = () => { if (next) next(); };
  S.acts.goon = () => { if (next) next(); };
  ask();
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};

Screens.solveDone = r => {
  const T = trickOf(r.id), all = r.alone === r.of;
  const title = all ? 'You can do it alone' : r.alone ? 'Nearly there' : 'Good to do it together';
  const tip = all ? 'The last two were right without any help.' : r.alone ? 'One of the last two was right without help.' : 'The last two needed some help. Another round makes it easier.';
  const go1 = ['Practice it', 'start'], again = ['Once more together', 'with'], [main, other] = r.alone ? [go1, again] : [again, go1];
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${TRICK_GROUPS[T.g].color}">
    <div class="res-card pass">
      <div class="res-sub">${T.name} · Do it with me</div>
      <div class="gicon big">${icon('bulb', 40)}</div>
      <h1>${title}</h1>
      <p class="res-tip">${tip}${trickLearned(r.id) ? '' : `<br>Now ${TRICK_N} on your own. Get ${TRICK_PASS} right and the trick is yours.`}</p>
      <div class="res-btns">
        <button class="btn primary big" data-act="${main[1]}">${main[0]} ${kbd('Enter')}</button>
        <button class="btn ghost" data-act="${other[1]}">${other[0]}</button>
        <button class="btn ghost" data-act="lesson">See the trick</button>
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(all ? 'win' : 'star'), 200);
  badgeToasts();
  const acts = { start: () => go('drill', { kind: 'trick', id: r.id, back: r.back }), with: () => go('solve', { id: r.id, back: r.back }), lesson: () => go('trick', { id: r.id, back: r.back }) };
  return { acts, onKey: e => { if (e.key === 'Enter') { acts[main[1]](); return true; } if (e.key === 'Escape') { acts.lesson(); return true; } return false; } };
};

/* ---------- which way is easiest? ---------- */
const waysCard = () => {
  const b = Store.markOf('way:best');
  return `<button class="wcard" data-act="open-ways"><span class="wc-i">${icon('fork', 24)}</span><span class="wc-t"><b>Which way is easiest?</b><small>You see a sum. Pick the trick that fits, then solve it.</small></span><span class="wc-r">${b ? `Best <b>${b}/${Ways.N}</b>` : 'Play'} ${icon('right', 16)}</span></button>`;
};
/* the example on the small cards */
const trickEg = t => t.sh || t.eg;

Screens.ways = ({ back } = {}) => {
  const S = makeSession({ title: 'Which way?', sub: 'Pick a trick, then solve it', color: '#ffd166', onQuit: back || (() => go('tricks')) });
  const set = Ways.set(), picks = [];
  set.forEach(w => { w.q.k = trickTopic(w.q); });
  runQuestions(S, set.map(w => w.q), {
    caption: i => `${trickOf(set[i].id).name}: ${trickOf(set[i].id).tip}`,
    before: (i, q, next) => {
      const w = set[i]; let got = null, open = false;
      const solve = () => { if (open) { open = false; S.keys = null; next(); } };
      const take = id => {
        if (got || !w.opts.includes(id)) return;
        got = id; const ok = id === w.id;
        picks.push({ i, id, ok }); sfx(ok ? 'ok' : 'bad', ok ? picks.filter(p => p.ok).length - 1 : 0);
        $$('.wopt', S.stage).forEach(b => { b.classList.add(b.dataset.id === w.id ? 'yes' : b.dataset.id !== id ? 'off' : trickOf(id).rest ? 'mid' : 'no'); });
        $('.w-say', S.stage).innerHTML = Ways.say(w, id);
        $('.w-go', S.stage).innerHTML = `<button class="btn primary" data-act="w-next">Solve it ${kbd('Enter')}</button>`;
        S.later(() => { open = true; }, 250);
      };
      S.foot.classList.remove('waiting', 'walk'); S.foot.classList.add('off');
      S.stage.innerHTML = `${qHTML(q)}<div class="qcap hint">Which way is easiest?</div>
        <div class="wopts">${w.opts.map((id, k) => `<button class="wopt way" data-act="pick" data-id="${id}" tabindex="-1"><i class="kn">${k + 1}</i><span><b>${trickOf(id).name}</b><small>${trickOf(id).tip}</small></span></button>`).join('')}</div>
        <div class="w-say" aria-live="polite"></div><div class="w-go"></div>`;
      S.acts.pick = b => take(b.dataset.id);
      S.acts['w-next'] = solve;
      S.keys = e => {
        if (e.key === 'Enter' || e.key === ' ') { solve(); return true; }
        if (/^[0-9]$/.test(e.key)) { if (w.opts[e.key - 1]) take(w.opts[e.key - 1]); return true; }
        return false;
      };
    },
    onDone: r => {
      const n = picks.filter(p => p.ok).length, was = Store.markOf('way:best');
      Store.mark('way:best', n);
      Store.finishDrill(r.log.length, r.correct, r.time, r.log);
      go('waysDone', { back, n, of: set.length, correct: r.correct, time: r.time, wrong: r.wrong, best: n > was && was > 0, miss: picks.filter(p => !p.ok).map(p => ({ t: set[p.i].q.t, id: set[p.i].id })) });
    },
  });
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};

Screens.waysDone = r => {
  const all = r.n === r.of, title = all ? 'You see it at once' : r.n >= r.of - 2 ? 'Good eye' : r.n >= r.of / 2 ? 'Getting there' : 'Keep looking';
  UI.root.innerHTML = `<div class="page narrow" style="--acc:#ffd166">
    <div class="res-card pass">
      <div class="res-sub">Which way is easiest?</div>
      <div class="gicon big">${icon('fork', 40)}</div>
      ${r.best ? `<div class="newbest">${icon('trophy', 15)} New best</div>` : ''}
      <h1>${title}</h1>
      <div class="res-stats">
        <div><b>${r.n}<small>/${r.of}</small></b><span>best way picked</span></div>
        <div><b>${r.correct}<small>/${r.of}</small></b><span>solved</span></div>
        <div><b>${fmtTime(r.time)}</b><span>solving</span></div>
      </div>
      <p class="res-tip">${all ? 'You picked the best trick every time.' : 'First look at the numbers, then calculate.'}</p>
      ${r.miss.length ? `<div class="mistakes"><h3>The trick for these</h3>${r.miss.map(m => `<button class="mis wm" data-act="open-trick" data-id="${m.id}"><span class="mq">${m.t}</span><span class="mhow">${trickOf(m.id).name} ${icon('right', 13)}</span></button>`).join('')}</div>` : ''}
      ${mistakesHTML(r.wrong)}
      <div class="res-btns">
        ${r.back ? `<button class="btn primary big" data-act="back">To the level ${kbd('Enter')}</button><button class="btn ghost" data-act="again">Go again</button>`
          : `<button class="btn primary big" data-act="again">Go again ${kbd('Enter')}</button><button class="btn ghost" data-act="open-tricks">All tricks</button>`}
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(all ? 'win' : 'star'), 200);
  if (all) celebrate();
  badgeToasts();
  const acts = { again: () => go('ways', { back: r.back }), back: r.back };
  return { acts, onKey: e => { if (e.key === 'Enter') { (r.back || acts.again)(); return true; } if (e.key === 'Escape') { r.back ? r.back() : go('tricks'); return true; } return false; } };
};
