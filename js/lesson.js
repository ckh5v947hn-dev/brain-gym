'use strict';
/* Shows the lessons from how.js and howlogic.js: one page after another, the player tries things out, the last page says what else is good to know. */
const Lesson = {
  seen: id => Store.markOf('h:' + id) > 0,
  done: id => { if (!Lesson.seen(id)) { Store.mark('h:' + id, 1); Store.save(); } },
  /* a game the player does not know yet: then the lesson comes first */
  fresh: id => !!HOW[id] && !Lesson.seen(id) && !gameStars(id) && Store.game(id).plays < 3,
  size: id => HOW[id].steps.length,
  /* the button on the start screens */
  button: (id, cls = '') => `<button class="btn ghost howb ${cls}" data-act="how">${icon('bulb', 17)} How to play</button>`,
};
/* what is true for many games */
function lessonNotes(id) {
  const l = HOW[id].know.slice();
  if (BOARDS.has(id)) {
    l.push(id === 'target' || id === 'pyramid' ? '' : 'Stuck? Press <b>Hint</b>. It shows the next step and tells you why.');
    l.push('No hurry? Turn on <b>Play without a clock</b> before you start.');
  }
  return l.filter(Boolean);
}
/* end: the text of the last button, onEnd: what it does, onClose: when the lesson is closed without it */
function openHow(id, { end = 'Play', onEnd, onClose } = {}) {
  if (UI.modal || !HOW[id]) return;
  const G = GAMES.find(g => g.id === id), steps = HOW[id].steps, N = steps.length, el = document.createElement('div');
  el.className = 'hw'; el.style.setProperty('--acc', G.color);
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'How to play ' + G.name);
  let at = 0, got = [], say = '', mood = '', busy = false, timer = 0;
  const step = () => steps[at], asks = s => !!(s && s.ask), need = s => s.ok || s.any.slice(0, 1);
  const solved = () => { const s = step(); return !asks(s) || (s.any ? got.length > 0 : got.length === s.ok.length); };
  const pic = first => { $('.hpic', el).innerHTML = step().pic(got, first); $$('.ho .hc', el).forEach(x => x.classList.toggle('won', got.includes(x.dataset.h))); };      // the picked answers turn green
  /* the line under the picture and the buttons */
  const talk = () => {
    const s = step(), ok = solved(), line = $('.hsay', el), next = $('[data-act="h-next"]', el);
    line.className = 'hsay ' + (ok && asks(s) ? 'yes' : mood);
    line.innerHTML = ok && asks(s) ? `<span>${icon('check', 19)} ${s.yes}</span>` : say ? `<span>${say}</span>` : '';
    const q = $('.hask', el);
    if (q) { q.classList.toggle('done', ok); q.innerHTML = busy ? `${icon('eye', 17)}<span>Watch them…</span>` : `<b>${ok ? 'Done' : 'Your turn'}</b><span>${s.ask}</span>`; }
    next.className = 'btn big ' + (ok ? 'primary' : 'ghost');
    next.innerHTML = ok ? `Next ${icon('right', 18)}` : 'Show me';
    el.classList.toggle('solved', ok);
  };
  const draw = () => {
    clearTimeout(timer); busy = false; got = []; say = ''; mood = '';
    const last = at === N, s = step();
    el.innerHTML = `<header class="hwt">
        <button class="ibtn" data-act="h-close" title="${tx('Close (Esc)', 'Close')}" aria-label="Close">${icon('x', 20)}</button>
        <div class="hwn"><b>${G.name}</b><span>How to play</span></div>
        <div class="hwd" aria-label="Page ${at + 1} of ${N + 1}">${seqTo(N + 1).map(i => `<i class="${i < at ? 'was' : i === at ? 'now' : ''}"></i>`).join('')}</div>
      </header>
      <main class="hwm"><div class="hwi">${last ? `<div class="hwg">${icon('check', 34)}</div><h2>That is all you need.</h2><ul class="hknow">${lessonNotes(id).map(k => `<li>${k}</li>`).join('')}</ul><p class="hagain">You can open this again while you play: press <b>?</b> at the top.</p>`
        : `<h2>${s.t}</h2>${s.p ? `<p>${s.p}</p>` : ''}${asks(s) ? '<div class="hask"></div>' : ''}<div class="hpic"></div><div class="hsay" aria-live="polite"></div>`}</div></main>
      <footer class="hwf"><button class="btn ghost big" data-act="h-back" ${at ? '' : 'disabled'}>${icon('left', 18)} Back</button><button class="btn primary big" data-act="h-next">${end}</button></footer>`;
    if (last) { Lesson.done(id); return; }
    if (s.wait && !window.__TEST__) { busy = true; timer = setTimeout(() => { busy = false; if (UI.modal && UI.modal.el === el) talk(); }, s.wait); }
    if (asks(s)) {                                                            // room for the solved picture and its words, so nothing jumps later
      const p = $('.hpic', el), l = $('.hsay', el); got = need(s).slice(); pic(); talk();
      const h = [p.offsetHeight, l.offsetHeight]; got = []; pic(true); talk();
      p.style.minHeight = Math.max(h[0], p.offsetHeight) + 'px'; l.style.minHeight = h[1] + 'px';
    } else { pic(true); talk(); }
    el.scrollTop = 0; $('.hwm', el).scrollTop = 0;
  };
  const move = k => { const to = clamp(at + k, 0, N); if (to === at) return; at = to; sfx('key'); draw(); };
  const right = () => { say = ''; mood = ''; pic(); talk(); if (solved()) { const w = $('.hpic', el); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); } };
  const acts = {
    'h-close': () => shut(),
    'h-back': () => move(-1),
    'h-next': () => {
      if (at === N) { closeModal(true); if (onEnd) onEnd(); return; }
      if (solved()) { move(1); return; }
      clearTimeout(timer); busy = false; got = need(step()).slice(); sfx('pop'); right();      // Show me
    },
    h: b => {
      const s = step(), k = b.dataset.h;
      if (!s || !asks(s) || busy || solved() || got.includes(k)) return;
      if (k === 'sq') { say = `${tx('Click', 'Tap')} one of the answers under the picture.`; mood = ''; talk(); return; }
      const ok = s.any ? s.any.includes(k) : s.order ? s.ok[got.length] === k : s.ok.includes(k);
      if (ok) { got.push(k); sfx(solved() ? 'ok' : 'pop'); right(); return; }
      say = typeof s.no === 'function' ? s.no(k, got) : s.no; mood = 'no'; sfx('bad'); talk();
      b.classList.remove('hno'); void b.offsetWidth; b.classList.add('hno');
    },
  };
  const shut = () => { clearTimeout(timer); closeModal(true); if (onClose) onClose(); };
  document.body.appendChild(el);
  UI.modal = {
    el, acts,
    onKey: e => {
      if (e.key === 'Escape') shut();
      else if (e.key === 'Enter' || e.key === ' ' || (e.key === 'ArrowRight' && at < N && solved())) { if (!e.repeat) acts['h-next'](); }
      else if (e.key === 'ArrowLeft') acts['h-back']();
    },
  };
  draw();
}
