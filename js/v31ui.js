'use strict';
/* The screens that came with version 3.1: courses, Put the steps in order, the look, the share card, players. The logic is in course.js, look.js and ink.js. */

/* ---------- courses ---------- */
const COURSE_C = '#ff8a4d', ORDER_C = '#7fd6ff';
const courseDots = c => `<span class="cs-dots">${c.days.map((d, i) => `<i class="${Course.dayDone(c, i) ? 'on' : ''}"></i>`).join('')}<i class="t ${Course.passed(c) ? 'on' : ''}"></i></span>`;
const courseCard = () => {
  const c = Course.cur(), n = Course.count();
  return `<button class="wcard fcard" style="--c:${COURSE_C}" data-act="open-courses"><span class="wc-i">${icon('route', 24)}</span><span class="wc-t"><b>Courses</b><small>${c ? `${Course.title(c)}. A few minutes a day, then a test.` : 'You passed every course.'}</small></span><span class="wc-r">${n ? `<b>${n}</b> of ${COURSES.length}` : 'Start'} ${icon('right', 16)}</span></button>`;
};
Screens.courses = () => {
  const cur = Course.cur();
  UI.root.innerHTML = `<div class="page">${topbar('')}
    <div class="sub-head"><button class="ibtn" data-act="open-tricks" title="Back (Esc)">${icon('left', 20)}</button><div><h1>Courses</h1><span>${Course.count()} of ${COURSES.length} passed</span></div></div>
    <p class="lt-p">One topic, one trick a day. Every course ends with a test of ${Course.TEST_N} sums.</p>
    <div class="cs-list">${COURSES.map(c => `<button class="cs-row ${Course.passed(c) ? 'ok' : ''} ${c === cur ? 'next' : ''}" style="--c:${c.color}" data-act="open-course" data-id="${c.id}">
      <span class="cs-i">${icon(Course.passed(c) ? 'check' : c.icon, 22)}</span>
      <span class="cs-t"><b>${Course.title(c)}</b><small>${c.say}</small>${courseDots(c)}</span>
      <span class="cs-r">${Course.state(c)} ${icon('right', 15)}</span></button>`).join('')}</div>
  </div>`;
  return {
    acts: { 'open-course': el => go('course', { id: el.dataset.id }) },
    onKey: e => { if (e.key === 'Escape') { go('tricks'); return true; } if (e.key === 'Enter' && cur) { go('course', { id: cur.id }); return true; } return false; },
  };
};
Screens.course = ({ id }) => {
  const c = Course.of(id) || COURSES[0], next = Course.next(c), ready = Course.ready(c), best = Course.best(c), passed = Course.passed(c);
  const back = Object.assign(() => go('course', { id: c.id }), { label: 'To the course' });
  const day = (ids, i) => {
    const done = Course.dayDone(c, i), open = Course.open(c, i);
    return `<div class="cs-day ${done ? 'ok' : ''} ${i === next ? 'next' : ''} ${open ? '' : 'shut'}">
      <span class="cs-n">${done ? icon('check', 16) : open ? i + 1 : icon('lock', 14)}</span>
      <span class="cs-d"><small>Day ${i + 1}</small>${ids.map(t => { const T = trickOf(t), ok = trickLearned(t); return `<button class="cs-tr ${ok ? 'ok' : ''}" data-act="cs-trick" data-id="${t}" data-i="${i}" ${open ? '' : 'tabindex="-1"'}><b>${T.name}</b><em>${trickEg(T)}</em><i>${ok ? `${icon('check', 13)} Learned` : open ? `Learn ${icon('right', 13)}` : ''}</i></button>`; }).join('')}</span>
    </div>`;
  };
  UI.root.innerHTML = `<div class="page cs-page" style="--acc:${c.color};--c:${c.color}">${topbar('')}
    <div class="sub-head"><button class="ibtn" data-act="open-courses" title="Back (Esc)">${icon('left', 20)}</button><div><h1>${Course.title(c)}</h1><span>${c.say}</span></div></div>
    <div class="cs-days">${c.days.map(day).join('')}
      <div class="cs-day test ${passed ? 'ok' : ''} ${ready && !passed ? 'next' : ''} ${ready ? '' : 'shut'}">
        <span class="cs-n">${passed ? icon('check', 16) : icon(ready ? 'trophy' : 'lock', 15)}</span>
        <span class="cs-d"><small>The test</small><button class="cs-tr ${passed ? 'ok' : ''}" data-act="cs-test" ${ready ? '' : 'tabindex="-1"'}><b>${Course.TEST_N} sums from the whole course</b><em>${Course.PASS} right to pass</em><i>${best ? `Best: ${best} of ${Course.TEST_N}` : ready ? `Start ${icon('right', 13)}` : ''}</i></button></span>
      </div>
    </div>
    <p class="cs-note">${passed ? 'Passed. You can take the test again any time.' : ready ? 'Every day is done. The test is open.' : next ? 'One day at a time is enough. It sticks better that way.' : 'Start with day 1. Each day teaches one trick and lets you practice it.'}</p>
    <div class="res-btns"><button class="btn primary big" data-act="cs-go">${ready ? (passed ? 'Take the test again' : 'Take the test') : `Day ${next + 1}`} ${kbd('Enter')}</button></div>
  </div>`;
  const shut = what => { sfx('bad'); toast(`<span class="bic">${icon('lock', 18)}</span><span><small>${Course.title(c)}</small><b>${what}</b></span>`, c.color); };
  const trick = (t, i) => { if (Course.open(c, i)) go('trick', { id: t, back }); else shut(`Finish day ${next + 1} first`); };
  const test = () => { if (ready) go('drill', { kind: 'course', id: c.id }); else shut('Finish every day first'); };
  const main = () => { if (ready) test(); else trick(Course.todo(c, next), next); };
  return {
    acts: { 'cs-trick': el => trick(el.dataset.id, +el.dataset.i), 'cs-test': test, 'cs-go': main, 'open-courses': () => go('courses') },
    onKey: e => { if (e.key === 'Escape') { go('courses'); return true; } if (e.key === 'Enter') { main(); return true; } return false; },
  };
};

/* ---------- put the steps in order ---------- */
const orderCard = () => `<button class="wcard fcard" style="--c:${ORDER_C}" data-act="open-order"><span class="wc-i">${icon('order', 24)}</span><span class="wc-t"><b>Put the steps in order</b><small>The steps of a trick are mixed up. Tap them in the right order.</small></span><span class="wc-r">${Order.count() ? `Best <b>${Order.best()}</b> of ${Order.N}` : 'Play'} ${icon('right', 16)}</span></button>`;
Screens.order = () => {
  const S = makeSession({ title: 'Steps in order', sub: 'Tap the steps in the right order', color: ORDER_C, onQuit: () => go('tricks'), again: () => go('order') });
  const set = Order.set(), N = set.length, missed = [];
  let k = 0, clean = 0, secs = 0;
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i>'.repeat(N); S.foot.className = 'pfoot off';
  const finish = () => {
    const was = Order.best();
    Order.finish(clean); Store.round(0, 0, secs); Store.save();
    go('orderDone', { clean, n: N, secs, missed, fresh: clean > was && was > 0 });
  };
  const show = () => {
    const T = set[k], placed = [], from = performance.now() - S.away;
    let slips = 0, done = false;
    $$('i', S.bar)[k].className = 'cur';
    S.stage.innerHTML = `${qHTML(T.q)}<div class="qcap hint">${trickOf(T.id).name}: which step comes first?</div>
      <ol class="so-done"></ol><div class="so-pick"></div><div class="w-say so-say" aria-live="polite"></div><div class="w-go"></div>`;
    const list = $('.so-done', S.stage), pick = $('.so-pick', S.stage), say = $('.so-say', S.stage);
    const left = () => T.order.filter(i => !placed.includes(i));
    const cards = () => { pick.innerHTML = left().map((i, n) => `<button class="so-card" data-act="so" data-i="${i}" tabindex="-1"><i class="kn">${n + 1}</i><span>${T.steps[i].l}</span></button>`).join(''); };
    const next = () => { if (!done) return; S.keys = null; k++; if (k < N) show(); else finish(); };
    const take = i => {
      if (done || placed.includes(i)) return;
      const c = Order.can(T.steps, i, placed), el = $(`.so-card[data-i="${i}"]`, pick);
      if (!c.ok) {
        slips++; sfx('bad'); say.innerHTML = c.why; say.classList.add('no');
        if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
        return;
      }
      placed.push(i); sfx('ok', placed.length - 1); say.classList.remove('no');
      const s = T.steps[i], li = document.createElement('li');
      li.innerHTML = `<b>${s.l}</b><em>= ${s.r}</em>${s.n ? `<small>${s.n}</small>` : ''}`;
      list.appendChild(li);
      $('.qcap', S.stage).textContent = `${trickOf(T.id).name}`;
      if (placed.length < T.steps.length) { cards(); say.innerHTML = placed.length === T.steps.length - 1 ? 'One step left.' : 'Right. What comes next?'; return; }
      done = true; secs += (performance.now() - S.away - from) / 1000;
      if (slips) missed.push({ t: T.q.t, id: T.id }); else clean++;
      $$('i', S.bar)[k].className = slips ? 'bad' : 'ok';
      li.classList.add('last'); pick.innerHTML = '';
      say.innerHTML = slips ? `In order now, after ${slips === 1 ? 'one wrong tap' : slips + ' wrong taps'}.` : '<b>Right order, first try.</b>';
      $('.w-go', S.stage).innerHTML = `<button class="btn primary" data-act="so-next">${k < N - 1 ? 'Next sum' : 'Finish'} ${kbd('Enter')}</button>`;
    };
    S.acts.so = b => take(+b.dataset.i);
    S.acts['so-next'] = next;
    S.keys = e => {
      if (e.key === 'Enter' || e.key === ' ') { next(); return true; }
      if (/^[1-9]$/.test(e.key)) { const l = left(); if (l[e.key - 1] !== undefined) take(l[e.key - 1]); return true; }
      return false;
    };
    cards();
  };
  if (N) show(); else finish();
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};
Screens.orderDone = r => {
  const all = r.clean === r.n && r.n > 0, title = all ? 'Every step in place' : r.clean >= r.n - 2 ? 'Well ordered' : 'Keep at it';
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${ORDER_C}">
    <div class="res-card pass">
      <div class="res-sub">Put the steps in order</div>
      <div class="gicon big">${icon('order', 40)}</div>
      ${r.fresh ? `<div class="newbest">${icon('trophy', 15)} New best</div>` : ''}
      <h1>${title}</h1>
      <div class="res-stats">
        <div><b>${r.clean}<small>/${r.n}</small></b><span>first try</span></div>
        <div><b>${fmtTime(r.secs)}</b><span>your time</span></div>
      </div>
      <p class="res-tip">${all ? 'You know the way, not only the answer.' : 'Look at the numbers: a step can only use what is already there.'}</p>
      ${r.missed.length ? `<div class="mistakes"><h3>Have another look at these</h3>${r.missed.map(m => `<button class="mis wm" data-act="open-trick" data-id="${m.id}"><span class="mq">${m.t}</span><span class="mhow">${trickOf(m.id).name} ${icon('right', 13)}</span></button>`).join('')}</div>` : ''}
      <div class="res-btns"><button class="btn primary big" data-act="again">Go again ${kbd('Enter')}</button><button class="btn ghost" data-act="open-tricks">All tricks</button></div>
    </div>
  </div>`;
  setTimeout(() => sfx(all ? 'win' : 'star'), 200);
  if (all) celebrate();
  badgeToasts();
  const acts = { again: () => go('order') };
  return { acts, onKey: e => { if (e.key === 'Enter') { acts.again(); return true; } if (e.key === 'Escape') { go('tricks'); return true; } return false; } };
};

Global['open-courses'] = () => go('courses');
Global['open-order'] = () => go('order');

/* ---------- the share card ---------- */
Screens.card = () => {
  const d = Card.data(), native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.picture, canShare = TOUCH && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${Look.cur().acc}">
    <div class="res-card pass">
      <button class="btn ghost sm gback" data-act="leave">${icon('left', 16)} Stats</button>
      <div class="res-sub">Your card</div>
      <div class="card-w"><canvas class="card-cv keep" id="cardcv" aria-label="A picture with your numbers"></canvas>
      <p class="card-n">${d.rating === null ? `Your Mind rating shows here after ${Rate.NEED} rated sums. ` : ''}The picture is made on this device. Nobody sees it until you send it.</p></div>
      <div class="res-btns">${canShare ? `<button class="btn primary big" data-act="card-share">${icon('share', 17)} Share</button><button class="btn ghost" data-act="card-save">Save picture</button>`
        : `<button class="btn primary big" data-act="card-copy">Copy picture ${kbd('Enter')}</button><button class="btn ghost" data-act="card-save">Save picture</button>`}</div>
    </div>
  </div>`;
  const cv = $('#cardcv');
  Card.draw(cv, d, Look.cur());
  const say = (t, ok = true) => toast(`<span class="bic">${icon(ok ? 'check' : 'x', 18)}</span><span><small>Your card</small><b>${t}</b></span>`, ok ? '#3ddc97' : '#ff5d6c');
  const blob = () => new Promise(res => cv.toBlob(res, 'image/png'));
  const post = kind => { try { native.postMessage({ kind, data: cv.toDataURL('image/png').split(',')[1] }); return true; } catch (e) { return false; } };
  const down = async () => { const b = await blob(); if (!b) return false; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'brain-gym-card.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true; };
  const acts = {
    leave: () => go('stats'),
    'card-copy': async () => {
      if (native) { if (post('copy')) say('Copied. Paste it into a message.'); return; }
      try { const b = await blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); say('Copied. Paste it into a message.'); } catch (e) { if (await down()) say('Saved as a picture.'); else say('That did not work here.', false); }
    },
    'card-save': async () => { if (native) { post('save'); return; } if (await down()) say('Saved as a picture.'); else say('That did not work here.', false); },
    'card-share': async () => {
      try {
        const f = new File([await blob()], 'brain-gym-card.png', { type: 'image/png' });
        if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      if (await down()) say('Saved as a picture.'); else say('That did not work here.', false);
    },
  };
  return { acts, onKey: e => { if (e.key === 'Escape') { go('stats'); return true; } if (e.key === 'Enter') { (acts[canShare ? 'card-share' : 'card-copy'])(); return true; } return false; } };
};
Global['open-card'] = () => go('card');
