'use strict';
/* All screens: home, level map, play, results, stats, settings. */

const UI = { root: null, cur: {}, modal: null };
const Screens = {};

/* a list keeps its place: when you come back to it from a page that lies below it (a game, a level, a trick), it stands where you left it */
/* the Mac app grows with its window. The page only says whether the player wants that (Settings) */
const Fit = {
  can: () => !!(window.__NATIVE__ && window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.fit),
  on: () => !Store.data.settings.nofit,
  tell() { if (this.can()) { try { window.webkit.messageHandlers.fit.postMessage(this.on()); } catch (e) { /* ignore */ } } },
};
const KEEPS_PLACE = new Set(['home', 'games', 'stats', 'map', 'tricks', 'practice', 'know', 'road', 'courses', 'riddles', 'tables', 'plMap', 'duels', 'learn', 'coach']);
const PAGE_AT = {};
function go(name, arg) {
  const key = a => { try { return JSON.stringify(a) || ''; } catch (e) { return ''; } }, from = UI.cur && UI.cur.name;
  if (from && KEEPS_PLACE.has(from)) PAGE_AT[from + key(UI.cur.arg)] = UI.root.scrollTop;
  if (UI.cur && UI.cur.dispose) { try { UI.cur.dispose(); } catch (e) { /* ignore */ } }
  closeModal(true);
  Fit.tell();
  UI.root.innerHTML = '';
  const again = !!UI.cur && UI.cur.name === name && key(UI.cur.arg) === key(arg) && UI.root.classList.contains('settled');
  /* back in the middle of a list: the list stands where it was at once, nothing flies in a second time */
  const back = !again && !!from && KEEPS_PLACE.has(name) && !KEEPS_PLACE.has(from) && PAGE_AT[name + key(arg)] > 0;
  if (!again) { UI.root.classList.remove('settled'); clearTimeout(UI.settle); if (back) UI.root.classList.add('settled'); else UI.settle = setTimeout(() => UI.root.classList.add('settled'), 1000); UI.root.classList.toggle('back', back); }      // a screen comes in once. When it only redraws itself later (after a tap, after Settings, when the other device sent something), nothing flies in again
  UI.cur = Screens[name](arg) || {};
  UI.cur.name = name; UI.cur.arg = arg;
  drawTabs(name);
  UI.root.scrollTop = back ? PAGE_AT[name + key(arg)] : 0;
}

/* ---------- small pieces ---------- */
const diffOf = id => DIFFS.find(d => d.id === id);
const starRow = (n, size = 14) => [1, 2, 3].map(i => `<span class="s ${i <= n ? 'on' : ''}">${icon('star', size, true)}</span>`).join('');
const kbd = t => `<kbd>${t}</kbd>`;

/* the bar at the bottom on a phone (style.css hides it on bigger screens) */
const TABS = [['home', 'Home', 'home'], ['games', 'Games', 'games'], ['stats', 'Stats', 'chart']];
function drawTabs(name) {
  const el = $('#tabs'); if (!el) return;
  const on = { home: 'home', map: 'home', practice: 'home', tricks: 'home', coach: 'home', duels: 'home', tables: 'home', jump: 'home', games: 'games', find: 'games', plMap: 'games', stats: 'stats' }[name];
  document.body.classList.toggle('tabbed', !!on);
  el.innerHTML = on ? TABS.map(([id, t, ic]) => `<button class="${id === on ? 'on' : ''}" data-act="nav-${id}">${icon(ic, 22)}<span>${t}</span></button>`).join('') : '';
}
const topbar = active => `
<header class="top">
  <button class="brand" data-act="nav-home" aria-label="Home">${LOGO}<span>Brain Gym</span></button>
  <nav class="nav">
    ${TABS.map(([id, t, ic]) => `<button class="${active === id ? 'on' : ''}" data-act="nav-${id}">${icon(ic, 17)}<span>${t}</span></button>`).join('')}
  </nav>
  <div class="top-r">
    ${People.many() ? `<button class="chip plr-chip" data-act="who" title="Players">${icon('users', 15)} <b>${People.name()}</b></button>` : ''}
    <div class="chip flame" title="Days in a row. One rest day a week is fine.">${icon('flame', 17)} <b>${Store.streak()}</b></div>
    <div class="chip star" title="Stars collected">${icon('star', 16, true)} <b>${Store.stars()}</b></div>
    <button class="ibtn" data-act="settings" title="Settings">${icon('sliders', 19)}</button>
  </div>
</header>`;

const weekDots = () => {
  const out = [], d = new Date(); d.setDate(d.getDate() - 6);
  for (let i = 0; i < 7; i++) {
    const on = !!Store.data.days[dayKey(d)];
    out.push(`<span class="wd ${on ? 'on' : ''} ${i === 6 ? 'today' : ''}"><i></i>${'SMTWTFS'[d.getDay()]}</span>`);
    d.setDate(d.getDate() + 1);
  }
  return `<div class="week">${out.join('')}</div>`;
};

/* ---------- home ---------- */
const gameCards = (list, tag = {}) => { const begun = GAMES.some(g => Store.game(g.id).plays); return `<div class="games">${list.map(g => {     // to a new player all games are new: then the word says nothing
  const n = gameStars(g.id), lv = BOARDS.has(g.id);                         // the puzzles show the level you are on
  return `<button class="gcard" data-act="open-game" data-id="${g.id}" style="--acc:${g.color}">
    <div class="gicon">${icon(g.icon, 24)}</div>
    <div class="gtxt"><div class="gname">${g.name}${isFav(g.id) ? `<i class="gheart" title="A favorite">${icon('heart', 13, true)}</i>` : ''}</div><div class="gtag">${g.tag}</div></div>
    ${tag[g.id] || Store.game(g.id).plays || begun ? `<div class="gbest ${tag[g.id] ? 'hot' : ''}">${tag[g.id] || (!Store.game(g.id).plays && !(lv && PL.top(g.id)) ? 'New' : lv ? `Level <b>${PL.next(g.id) || PL.N}</b>` : `<span class="gst">${icon('star', 12, true)}</span> <b>${n}</b> / 12`)}</div>` : ''}
    <p>${g.blurb}</p>
  </button>`;
}).join('')}</div>`; };
/* a small line of the last scores */
const spark = (id, d) => {
  const h = (Store.data.hist[id + ':' + d] || []).slice(-10);
  if (h.length < 3) return '';
  const top = Math.max(1, ...h);
  return `<div class="spark" title="Your last ${h.length} scores">${h.map((v, i) => `<i class="${i === h.length - 1 ? 'now' : ''}" style="height:${Math.max(8, Math.round(v / top * 100))}%"></i>`).join('')}</div><div class="spark-l">Your last ${h.length} scores</div>`;
};

/* one big button for what comes next, what else is new today, and small doors to the rest */
Screens.home = () => {
  roadTick();
  const N = Today.next(), lv = Store.nextLevel(), D = diffOf(lv.diff), stars = Store.stars(), today = Store.today(), streak = Store.streak();
  const steps = Workout.steps(), at = steps.findIndex(x => !x.done), begun = steps.some(x => x.done), wk = ['warm', 'level', 'game'].includes(N.kind), fresh = !stars && !Store.data.totals.rounds;
  const dt = Daily.time(), pt = Puzzle.time(), PG = Puzzle.of().game, nDue = Store.due().length, nLearn = Coach.patterns().length, G = N.kind === 'game' && GAMES.find(g => g.id === N.id);
  const L = LEVELS[lv.diff][lv.idx], about = L.cp ? `Checkpoint: a mix of the last ${L.of.length} levels` : L.final ? `The last ${D.name} level: a mix of everything` : L.t;
  const level = () => [`${D.name} <span>·</span> Level ${lv.idx + 1}`, about, D.color];
  /* what it is, one line about it, its color, and where the button goes */
  const [h, p, color, run] = {
    warm: () => ['Warm-up', '10 quick sums to wake up your head', '#8f7bff', () => Flow.go()],
    level: () => [...level(), () => Flow.go()],
    game: () => [G.name, G.blurb, G.color, () => Flow.go()],
    daily: () => ['Daily math', Daily.open() ? 'You started it. Go on where you stopped.' : '10 new questions, the same for everybody', '#ff6fb1', () => go('daily')],
    puzzle: () => ['Daily puzzle', Puzzle.open() ? `${PG.name}. Go on where you stopped.` : `Today it is ${PG.name}`, PG.color, () => go('puzzle')],
    due: () => ['Repeat your mistakes', `${N.n} sum${N.n === 1 ? '' : 's'} you had wrong before`, '#ff7a66', () => go('drill', { kind: 'fix' })],
    more: () => [...level(), () => go('level', lv)],
  }[N.kind]();
  const goOn = wk ? begun : N.kind === 'daily' ? !!Daily.open() : N.kind === 'puzzle' && !!Puzzle.open();
  const goal = !today && streak ? `Play today to keep your <b>${streak}-day streak</b>` : today >= DAILY_GOAL ? 'Goal reached for today' : `<b>${today}</b> of ${DAILY_GOAL} rounds today`;
  /* the other things of today; what the big button starts is not here a second time */
  const also = [
    N.kind !== 'daily' && ['open-daily', 'calendar', '#ff6fb1', 'Daily math', dt !== null ? 'Done for today' : Daily.open() ? 'Started, go on' : '10 new questions', dt === null ? '' : fmtTime(Math.round(dt))],
    N.kind !== 'puzzle' && ['open-puzzle', PG.icon, PG.color, 'Daily puzzle', pt !== null ? 'Solved' : Puzzle.open() ? `${PG.name}, go on` : PG.name, pt === null ? '' : fmtTime(Math.round(pt))],
    N.kind !== 'due' && nDue && ['open-coach', 'coach', '#ff7a66', 'Repeat your mistakes', `${nDue} today`, ''],
    ...todayCards(),
  ].filter(Boolean);
  const doors = [
    ['open-diff', 'dumbbell', '#4da3ff', 'Math levels', `${DIFFS.reduce((n, d) => n + Store.passedOf(d.id), 0)} of 100`, lv.diff],
    ['nav-games', 'games', '#ff8a4d', 'Mind games', GAMES.filter(g => Store.game(g.id).plays).length < 8 && !Find.begun() ? 'Find yours' : `${GAMES.length} games`],
    ['open-practice', 'target', '#3ddc97', 'Practice', 'Tables, topics'],
    ['open-tricks', 'bulb', '#ffd166', 'Tricks', allLearned() ? `${allLearned()} learned` : 'Think faster'],
    ['open-coach', 'coach', '#ff7a66', 'Coach', nLearn ? `${nLearn} to learn` : 'Your week', '', nLearn],
    ['open-duels', 'duel', '#35d7e6', 'Challenge', 'a friend'],
  ];
  UI.root.innerHTML = `<div class="page hm">${topbar('home')}
    ${duelBar() || newsBar()}
    <section class="hero" style="--acc:${color}">
      <div class="hero-l">
        <div class="eyebrow">${wk ? (fresh ? 'Start here' : 'Do this now') : `${icon('check', 14)} ${N.kind === 'more' ? 'All done for today' : "Today's workout is done"}`}</div>
        <h1>${h}</h1>
        <p>${p}</p>
        <button class="btn primary big" data-act="now">${icon('play', 17, true)} ${goOn ? 'Continue' : N.kind === 'more' ? 'Play one more' : 'Start'} ${kbd('Enter')}</button>
      </div>
      <div class="hero-r">
        ${wk ? `<div class="hsteps"><b>Today's workout</b><div>${steps.map((x, i) => `<span class="${x.done ? 'done' : i === at ? 'cur' : ''}"><i></i>${x.done ? icon('check', 12) : ''}${x.name}</span>`).join('')}</div></div>` : ''}
        <div class="hweek"><span>${goal}</span>${weekDots()}</div>
      </div>
    </section>

    <h2 class="sec">Also today</h2>
    <div class="also n${also.length}">${also.map(([act, ic, c, name, sub, time]) => `<button class="tcard ${time ? 'okay' : ''}" data-act="${act}" style="--acc:${c}"><div class="gicon">${icon(ic, 22)}</div><div class="ttxt"><b>${name}</b><span>${sub}</span></div>${time ? `<i class="tmeta">${icon('check', 12)} ${time}</i>` : `<i class="go">${icon('right', 18)}</i>`}</button>`).join('')}</div>

    <h2 class="sec">Or pick something</h2>
    <div class="doors">${doors.map(([act, ic, c, name, sub, id, hot]) => `<button data-act="${act}" ${id ? `data-id="${id}"` : ''} style="--acc:${c}"><span class="gicon">${icon(ic, 23)}</span><b>${name}</b><small class="${hot ? 'hot' : ''}">${sub}</small></button>`).join('')}</div>
  </div>`;
  return { acts: { now: run }, onKey: e => { if (e.key === 'Enter') { run(); return true; } return false; } };
};

/* ---------- level map ---------- */
Screens.map = diff => {
  const D = diffOf(diff), lv = LEVELS[diff];
  const gate = Store.passedGate(diff), cur = lv.findIndex((_, i) => i > gate && Store.levelStars(diff, i) === 0), di = DIFFS.indexOf(D), easy = cur >= 0 && Jump.here() === di * 25 + cur && Jump.easy();
  UI.root.innerHTML = `<div class="page" style="--acc:${D.color}">${topbar('')}
    <div class="map-head">
      <button class="btn ghost sm" data-act="nav-home">${icon('left', 16)} Home</button>
      <div class="map-title"><h1>${D.name}</h1><span>${Store.passedOf(diff)} / 25 levels · ${icon('star', 13, true)} ${Store.starsOf(diff)} / 75</span></div>
      <div class="seg small">${DIFFS.map(d => `<button class="${d.id === diff ? 'on' : ''}" data-act="open-diff" data-id="${d.id}" style="--acc:${d.color}">${d.name}</button>`).join('')}</div>
    </div>
    ${easy ? `<button class="wcard jcard" data-act="open-jump"><span class="wc-i">${icon('jump', 24)}</span><span class="wc-t"><b>Too easy for you?</b><small>Your last three levels were fast. Answer 10 harder questions and jump ahead.</small></span><span class="wc-r">Jump ${icon('right', 16)}</span></button>` : ''}
    ${CHAPTERS[diff].map(([name], c) => {
      const from = c * 5, shut = c > 0 && !Store.unlocked(diff, from) && !Store.levelStars(diff, from), got = lv.slice(from, from + 5).reduce((n, _, k) => n + Store.levelStars(diff, from + k), 0);
      return `<section class="chap"><h2>${name} <small>${got} / 15 ${icon('star', 12, true)}</small>${shut ? `<button class="btn ghost sm jhere" data-act="jump-to" data-at="${di * 25 + from}">${icon('jump', 14)} Jump here</button>` : ''}</h2><div class="map-grid">${lv.slice(from, from + 5).map((l, k) => {
        const i = from + k, st = Store.levelStars(diff, i), open = Store.unlocked(diff, i);
        const cls = [!open ? 'locked' : st ? 'done' : '', i === cur && open ? 'cur' : '', l.cp ? 'cp' : '', l.final ? 'final cp' : ''].join(' ');
        return `<button class="tile ${cls}" ${open ? `data-act="play-level" data-i="${i}"` : 'disabled'}>
          <span class="tnum">${l.final ? icon('trophy', 15) : l.cp ? icon('flag', 14) : ''}${i + 1}${Hide.done(diff, i) ? `<i class="thid" title="Passed with sums that disappear">${icon('eyeoff', 14)}</i>` : ''}</span>
          <span class="tname">${l.t}</span>
          <span class="tstars">${open ? starRow(st, 14) : icon('lock', 15)}</span>
        </button>`;
      }).join('')}</div></section>`;
    }).join('')}
    <p class="map-note">Pass a level with 7 of 10 right to open the next one. Too easy? A test of 10 questions lets you jump to a closed chapter. ${icon('star', 12, true)}${icon('star', 12, true)}${icon('star', 12, true)} = all 10 right, and fast.</p>
  </div>`;
  return {
    acts: { 'play-level': el => go('level', { diff, idx: +el.dataset.i }), 'jump-to': el => go('jump', { at: +el.dataset.at, back: () => go('map', diff) }), 'open-jump': () => go('jump', { back: () => go('map', diff) }) },
    onKey: e => {
      if (e.key === 'Escape') { go('home'); return true; }
      if (e.key === 'Enter' && cur >= 0 && Store.unlocked(diff, cur)) { go('level', { diff, idx: cur }); return true; }
      return false;
    },
  };
};

/* ---------- the play screen shell (used by levels and games) ---------- */
function makePad(host, o = {}) {
  const inkOn = !o.raw && !!Store.data.settings.ink;                            // write the digits with a finger (ink.js)
  host.classList.toggle('inking', inkOn);
  host.innerHTML = `${o.raw ? '' : `<div class="ans empty" id="ans"><span class="pre"></span><span class="val" data-ph="?"></span><span class="caret"></span><span class="suf"></span></div><div class="ans-note" id="ansNote"></div>`}
    ${inkOn ? `<div class="pad inkpad"><div class="ink empty" id="ink"><canvas></canvas><span class="ink-h">Write the answer here</span></div><button class="key" data-k="back" aria-label="Delete" tabindex="-1">${icon('back', 21)}</button><button class="key" data-k="keys" aria-label="Number keys" tabindex="-1">123</button><button class="key enter" data-k="enter" aria-label="Enter" tabindex="-1">${icon('enter', 20)}</button></div>` : ''}
    <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map(k => `<button class="key ${k === '.' && o.dot === false ? 'off' : ''}" data-k="${k}" ${k === 'back' ? 'aria-label="Delete"' : ''} tabindex="-1">${k === 'back' ? icon('back', 21) : k}</button>`).join('')}<button class="key enter" data-k="enter" aria-label="Enter" tabindex="-1">${icon('enter', 20)}</button></div>`;
  const ans = $('#ans', host), val = ans && $('.val', ans), note = $('#ansNote', host);
  const P = { value: '', locked: false, max: o.max || 8, onInput: null, onEnter: null, onKey: null, gen: 0 };
  const field = inkOn ? Ink.field($('#ink', host), P, o) : null;
  const render = () => { if (!ans) return; val.textContent = P.value; ans.classList.toggle('empty', P.value === ''); };
  P.clear = () => { P.value = ''; P.gen++; if (field) field.wipe(); render(); };
  P.lock = b => { P.locked = b; host.classList.toggle('locked', b); };
  P.mark = k => { if (ans) { ans.classList.remove('ok', 'bad'); if (k) ans.classList.add(k); } };
  P.shake = () => { if (!ans) return; ans.classList.remove('shake'); void ans.offsetWidth; ans.classList.add('shake'); };
  P.affix = (pre, suf) => { if (!ans) return; $('.pre', ans).textContent = pre || ''; $('.suf', ans).textContent = suf || ''; };
  P.placeholder = t => { if (val) val.dataset.ph = t; };
  P.note = html => { if (note) note.innerHTML = html || ''; };
  P.press = k => {
    if (P.hold) return;                                                       // the last digits of a step that is already right
    if (P.locked) { if (k === 'enter' && P.onWait) P.onWait(); return; }
    if (o.raw) { if (P.onKey) P.onKey(k); return; }
    if (k === 'keys') { host.classList.remove('inking'); if (field) field.wipe(); return; }      // the number keys, until the next screen
    if (k === 'enter' && field && field.pending()) field.flush();                 // read what is written first
    if (k === 'enter') { if (P.onEnter) P.onEnter(P.value); return; }
    if (k === 'back') { if (P.value === '') return; P.value = P.value.slice(0, -1); }
    else if (k === '.') { if (o.dot === false || P.value.includes('.') || P.value.length >= P.max) return; P.value += P.value === '' ? '0.' : '.'; }
    else { if (P.value.length >= P.max) return; P.value += k; }
    render(); sfx('key');
    if (P.onInput) P.onInput(P.value);
  };
  P.handleKey = e => {
    let k = null;
    if (/^[0-9]$/.test(e.key)) k = e.key;
    else if (e.key === '.' || e.key === ',') k = '.';
    else if (e.key === 'Backspace' || e.key === 'Delete') k = 'back';
    else if (e.key === 'Enter') k = 'enter';
    if (k === null) return false;
    const b = $(`.key[data-k="${k}"]`, host);
    if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110); }
    P.press(k);
    return true;
  };
  let lastTouch = -1e6;
  host.onpointerdown = e => {
    if (e.pointerType === 'mouse') return;
    const b = e.target.closest('.key'); if (!b) return;
    lastTouch = performance.now(); P.press(b.dataset.k);
  };
  host.onclick = e => { if (performance.now() - lastTouch < 700) return; const b = e.target.closest('.key'); if (b) P.press(b.dataset.k); };
  return P;
}

/* again: what "Start again" in the pause menu does (left out where a second try would not be fair) */
function makeSession({ title, sub, color, onQuit, again, how }) {
  CLOCK = 'down'; Rate.delta = 0;
  UI.root.innerHTML = `<div class="play" style="--acc:${color}">
    <header class="ptop">
      <button class="ibtn" data-act="quit" title="${tx('Pause or quit (Esc)', 'Pause or quit')}" aria-label="Pause or quit"><span class="i-x">${icon('x', 20)}</span><span class="i-p">${icon('pause', 18, true)}</span></button>
      <div class="ptitle"><b>${title}</b><span>${sub || ''}</span></div>
      <div class="hud" id="hud"></div>
      ${how ? `<button class="ibtn hq" data-act="how" title="How to play" aria-label="How to play">?</button>` : ''}
    </header>
    <div class="pbar" id="pbar"></div>
    <main class="stage" id="stage"></main>
    <footer class="pfoot" id="pfoot"></footer>
  </div>`;
  const timers = new Set(), ivals = new Set(), hs = {};
  const S = {
    make: f => f(),                                                           // makes a board; without a clock it is made from a seed, so it can come back
    alive: true, paused: false, clocks: [], away: 0, stage: $('#stage'), foot: $('#pfoot'), bar: $('#pbar'), acts: {}, keys: null, padObj: null,
    /* stops the running clocks while the player is away (phone locked, another app in front) */
    freeze(always) {
      if (S.paused || !S.alive) return;
      const on = S.clocks.filter(c => c.on());
      if (!always && !on.length && !timers.size && !$('.play', UI.root).classList.contains('timed')) return;
      S.paused = true; S.held = on; S.pauseAt = performance.now();
      on.forEach(c => c.stop());
      timers.forEach(t => { clearTimeout(t.id); t.left = Math.max(0, t.left - (S.pauseAt - t.at)); });      // what was being shown gets the rest of its time later
      const el = document.createElement('div');
      el.className = 'pause'; el.dataset.act = 'resume';
      el.innerHTML = `<div class="pause-card">${icon('pause', 34, true)}<b>Paused</b><span>${S.saved || 'The clock is stopped.'}</span><button class="btn primary big" data-act="resume">Continue ${kbd('Enter')}</button><div class="pause-more">${how ? `<button class="btn ghost" data-act="how">${icon('bulb', 16)} How to play</button>` : ''}${again ? `<button class="btn ghost" data-act="p-again">${icon('undo', 16)} Start again</button>` : ''}<button class="btn ghost" data-act="p-quit">${icon('x', 16)} Quit</button></div></div>`;
      $('.play', UI.root).appendChild(el);
    },
    resume() {
      if (!S.paused) return;
      S.paused = false; S.away += performance.now() - S.pauseAt;
      const el = $('.pause', UI.root); if (el) el.remove();
      (S.held || []).forEach(c => c.start()); S.held = null;
      timers.forEach(t => t.run());
    },
    later(fn, ms) {
      if (!S.alive) return;
      const t = { left: ms || 0, at: 0, id: 0, run() { t.at = performance.now(); t.id = setTimeout(() => { timers.delete(t); if (S.alive) fn(); }, t.left); } };
      timers.add(t); if (!S.paused) t.run();
    },
    every(fn, ms) { const id = setInterval(() => { if (S.alive && !S.paused) fn(); }, ms); ivals.add(id); return id; },
    hud(o) {
      if (!S.alive) return;
      const gain = typeof o.score === 'number' && typeof hs.score === 'number' ? o.score - hs.score : 0;
      Object.assign(hs, o);
      const out = [];
      if (hs.text) out.push(`<span class="hchip">${hs.text}</span>`);
      if (hs.lives !== undefined) out.push(`<span class="hchip lives">${[0, 1, 2].map(i => `<i class="${i < hs.lives ? 'on' : ''}">${icon('heart', 15, true)}</i>`).join('')}</span>`);
      if (hs.time !== undefined) out.push(`<span class="hchip time ${hs.low ? 'low' : ''}">${icon('clock', 15)} <b>${hs.time}</b></span>`);
      if (hs.score !== undefined) out.push(`<span class="hchip score${gain > 0 ? ' up' : ''}"><b>${hs.score}</b> ${hs.label || ''}</span>`);
      $('#hud').innerHTML = out.join('');
      if (gain > 0) { const c = $('#hud .score'), r = c && c.getBoundingClientRect(); if (r) floatUp('+' + gain, r.left + r.width / 2, r.bottom - 2, 'plus', getComputedStyle(c).getPropertyValue('--acc')); }
      $('.play', UI.root).classList.add('timed');                          // it has begun: the X becomes a pause button
    },
    pad(opts) { S.padObj = makePad(S.foot, opts); return S.padObj; },
    countdown(secs, onEnd) {
      let end = performance.now() + secs * 1000, done = false, last = -1, held = null, rests = null;
      S.bar.className = 'pbar timer'; S.bar.innerHTML = '<i></i>';
      const fill = $('i', S.bar);
      const tick = () => {
        if (done || held !== null || rests !== null) return;
        const left = Math.max(0, (end - performance.now()) / 1000), sec = Math.ceil(left);
        fill.style.width = Math.min(100, left / secs * 100) + '%';
        if (sec !== last) { last = sec; S.hud({ time: fmtTime(sec), low: sec <= Math.min(10, secs / 3) }); if (sec <= 5 && sec > 0) sfx('tick'); }
        if (left <= 0) { done = true; onEnd(); }
      };
      S.clocks.push({ on: () => !done && rests === null, stop() { held = Math.max(0, end - performance.now()); }, start() { if (held !== null) { end = performance.now() + held; held = null; } } });
      S.every(tick, 100); tick();
      return {
        add(s) { end += s * 1000; fill.classList.add('hit'); S.later(() => fill.classList.remove('hit'), 350); S.later(tick, 0); },
        left: () => Math.max(0, (rests !== null ? rests : held !== null ? held : end - performance.now()) / 1000),
        rest(on) { if (on && rests === null) rests = Math.max(0, end - performance.now()); else if (!on && rests !== null) { end = performance.now() + rests; rests = null; tick(); } },      // stands still while the player reads
        stop() { done = true; },
        reset(s) { secs = s; end = performance.now() + s * 1000; last = -1; done = false; held = null; tick(); },
      };
    },
    dispose() { S.alive = false; timers.forEach(t => clearTimeout(t.id)); ivals.forEach(clearInterval); },
    onKey(e) {
      if (e.key === 'Escape') { if (S.paused) onQuit(); else S.leave(); return true; }
      if (S.paused) { if (e.key === 'Enter' || e.key === ' ') S.resume(); return true; }
      if (S.keys && S.keys(e)) return true;
      if (S.padObj && S.padObj.handleKey(e)) return true;
      return false;
    },
  };
  /* a running game stops first and asks; a game that has not begun, or has no clock, just closes */
  S.leave = () => { if (!S.direct) S.freeze($('.play', UI.root).classList.contains('timed')); if (!S.paused) onQuit(); };
  S.acts.quit = () => S.leave();
  S.acts['p-quit'] = () => onQuit();
  S.acts['p-again'] = () => again && again();
  S.acts.resume = () => S.resume();
  /* the clock stands still while the lesson is open; without a clock the game goes on right after it */
  S.acts.how = () => { const was = S.paused; S.freeze(true); const back = () => { if (S.direct && !was) S.resume(); }; openHow(how, { end: 'Back to the game', onEnd: back, onClose: back }); };
  return S;
}

/* ---------- asking questions: used by the levels and by every kind of practice ---------- */
/* one question on the stage. answer(v) gets a number, or null when the player asks for help (skip = the words on that button).
   A question with three answers in it gets three buttons instead of the keypad. */
function showQuestion(S, pad, q, { cap, skip, answer, look }) {
  const ch = choicesOf(q);
  S.foot.classList.remove('waiting', 'walk'); S.foot.classList.toggle('off', !!ch);
  S.stage.innerHTML = (ch ? qHTML({ t: q.t.replace(/ = .*/, '') + ' = ?' }) : qHTML(q)) + (cap ? `<div class="qcap hint">${cap}</div>` : '')
    + (ch ? `<div class="wopts nums">${ch.map((v, k) => `<button class="wopt" data-act="choose" data-v="${v}" tabindex="-1"><i class="kn">${'ABC'[k]}</i><b>${v}</b></button>`).join('')}</div>` : '') + (look ? '<div class="peekb"></div>' : '') + `<button class="skip" data-act="skip" tabindex="-1">${skip}</button>`;
  pad.clear(); pad.mark(null); pad.note(''); pad.affix(q.pre, q.suf); pad.lock(false);
  const take = v => { if (pad.locked) return; $$('.wopt', S.stage).forEach(b => { if (+b.dataset.v === q.a) b.classList.add('yes'); else if (+b.dataset.v === v) b.classList.add('no'); }); answer(v); };
  S.acts.choose = b => take(+b.dataset.v);
  S.acts.skip = () => { if (!pad.locked) answer(null); };
  let typed = '';
  S.keys = ch ? e => {                                                                   // A, B, C pick an answer; typing the number itself works too
    if (pad.locked) return false;
    const k = e.key.toLowerCase(), n = k.length === 1 ? 'abc'.indexOf(k) : -1, starts = t => ch.some(v => String(v).startsWith(t));
    if (n >= 0) { take(ch[n]); return true; }
    if (k === 'backspace') typed = typed.slice(0, -1); else if (/^[0-9]$/.test(k)) typed = starts(typed + k) ? typed + k : starts(k) ? k : '';
    $$('.wopt', S.stage).forEach(b => { const v = b.dataset.v; $('b', b).innerHTML = typed && v.startsWith(typed) ? `<u>${typed}</u>${v.slice(typed.length)}` : v; });
    if (ch.some(v => String(v) === typed)) take(+typed);
    return true;
  } : null;
  pad.onEnter = v => { if (v !== '' && v !== '.' && v !== '0.') answer(v); };
  pad.onInput = Store.data.settings.auto ? v => { if (v && sameNum(v, q.a) && !/\.0*$/.test(v)) pad.onEnter(v); } : null;      // right: go on without Enter
}
/* onDone gets { correct, time, wrong: [{ q, v }], log: [[topic, right?], ...] } */
/* o: caption(i) small text under the question; onDone(result); adapt(i, last) makes question i while playing; n how many; brief = no steps after a mistake;
   before(i, q, next) = something to do before the question comes, the clock waits; hide = the sums disappear; round = a round of the times table map */
/* saved = what S.place() gave when the round was left: goes on from there */
function runQuestions(S, qs, { caption, onDone, adapt, n, brief, saved, before, hide, round }) {
  const N = n || qs.length, wrong = [], log = [];
  let i = 0, correct = 0, row = 0, elapsed = 0, t0 = 0, running = false, held = false, over = false, from = 0, last = null, next = null, card = 0;
  const time = () => elapsed + (running ? (performance.now() - t0) / 1000 : 0);
  S.clocks.push({
    on: () => !over,
    stop() { held = running; if (running) { elapsed = time(); running = false; } },
    start() { if (held) { held = false; t0 = performance.now(); running = true; } },
  });
  S.bar.className = 'pbar segs'; S.bar.innerHTML = '<i></i>'.repeat(N);
  const pad = S.pad({ max: 8 });
  /* the sum goes away after two seconds. "Look again" (or the space bar) brings it back for as long, and costs a few seconds */
  const cover = q => {
    const c = card, el = $('.q', S.stage), bar = $('.peekb', S.stage), ms = Hide.secs(q) * 1000, keys = S.keys;
    let gone = false;
    const watch = () => {
      gone = false; el.classList.remove('gone'); bar.innerHTML = `<i><u style="animation-duration:${ms}ms"></u></i>`;
      S.later(() => { if (c !== card || pad.locked) return; gone = true; el.classList.add('gone'); bar.innerHTML = `<button class="look" data-act="look" tabindex="-1">${icon('eye', 16)} Look again <small>+${Hide.PEEK} s</small></button>`; }, ms);
    };
    const again = () => { if (!gone || c !== card || pad.locked) return; elapsed += Hide.PEEK; sfx('key'); watch(); };
    S.acts.look = again;
    S.keys = e => { if (e.key === ' ') { again(); return true; } return keys ? keys(e) : false; };
    watch();
  };
  const ask = () => {
    if (adapt) qs[i] = adapt(i, last);
    const q = qs[i];
    next = null; card++;
    S.hud({ text: `${i + 1} / ${N}` });
    $$('i', S.bar)[i].className = 'cur';
    const show = () => {
      showQuestion(S, pad, q, { cap: caption && caption(i, q), skip: brief ? 'I do not know' : 'Show me how', answer, look: hide });
      from = elapsed; t0 = performance.now(); running = true;
      if (hide) cover(q);
    };
    if (before) before(i, q, show); else show();
  };
  const go_ = () => { if (!over) ask(); else onDone({ correct, time: elapsed, wrong, log }); };
  const answer = v => {                                                                  // v = null: skipped
    const q = qs[i], ok = v !== null && sameNum(v, q.a);
    elapsed = time(); running = false; last = { ok, secs: elapsed - from };
    log.push([q.k, ok, Math.round(last.secs * 10) / 10]);
    pad.lock(true); pad.mark(ok ? 'ok' : 'bad');
    $$('i', S.bar)[i].className = ok ? 'ok' : 'bad';
    learnFrom(q, ok, last.secs, { round, again: q.again, look: hide });
    const sk = $('.skip', S.stage); if (sk) sk.remove();
    if (hide) { $('.q', S.stage).classList.remove('gone'); $('.peekb', S.stage).innerHTML = ''; }
    if (ok) {
      correct++; sfx('ok', row++);
      const f = Store.fixed(q.t); if (f) log[log.length - 1].push(f);
      if (f === 'known') pad.note(`<span class="inrow">${icon('check', 14)} Learned for good</span>`); else if (row >= 3) pad.note(`<span class="inrow">${icon('flame', 14, true)} ${row} in a row</span>`);
    }
    else { row = 0; sfx('bad'); if (v !== null) pad.shake(); wrong.push({ q, v }); Store.miss(q, v); }
    i++; over = i >= N;
    if (ok || brief) { if (!ok) pad.note(`Right answer: <b>${fmtAns(q)}</b>`); S.later(go_, ok ? 380 : 1500); return; }
    /* a mistake: the clock stands still, and the sum is done again step by step. Goes on when the player is ready. */
    const more = () => { const c = ++card; next = null; S.later(() => { if (c === card) next = () => { next = null; card++; go_(); }; }, 350); };      // so a double tap does not jump over it
    const onward = `${over ? 'Finish' : 'Next question'} ${kbd('Enter')}`;
    if (v !== null && Store.data.settings.walk) S.later(() => mistakeCard(S, pad, q, v, true, onward, more), choicesOf(q) ? 650 : 0); else mistakeCard(S, pad, q, v, false, onward, more);
  };
  pad.onWait = () => { if (next) next(); };
  S.acts.goon = () => { if (next) next(); };
  S.place = () => ({ log, wrong: wrong.map(w => [qs.indexOf(w.q), w.v]), time: Math.round(time() * 10) / 10 });
  if (saved) {
    elapsed = saved.time; i = saved.log.length; over = i >= N;
    saved.log.forEach((x, j) => { const ok = x[1]; log.push(x); if (ok) correct++; $$('i', S.bar)[j].className = ok ? 'ok' : 'bad'; });
    saved.wrong.forEach(([j, v]) => wrong.push({ q: qs[j], v }));
  }
  S.hud({ time: fmtTime(Math.floor(elapsed)) });
  S.every(() => S.hud({ time: fmtTime(Math.floor(time())) }), 250);
  if (over) S.later(go_, 0); else ask();
}
/* "34 × 20 =", but "Ends in 8, close to 900:" */
const stepIs = l => l + (/\?$/.test(l) ? '' : /^(Ends|The one)/.test(l) ? ':' : ' =');
const stepsHTML = steps => `<div class="stp ${steps.length > 4 ? 'many' : ''}">${steps.map(([l, r, note], k) => `<div class="st-r" style="animation-delay:${k * 140}ms"><i>${k + 1}</i><span>${stepIs(l)} <b>${r}</b>${note ? `<small>${note}</small>` : ''}</span></div>`).join('')}</div>`;
const mistakesHTML = wrong => wrong.length ? `<div class="mistakes"><h3>Look at these again</h3>${wrong.map(w => {
  const st = howOf(w.q), why = Coach.why(w.q, w.v), row = `<span class="mq">${w.q.t}</span><span class="ma">${fmtAns(w.q)}</span><span class="my">${w.v === null ? 'skipped' : 'you: ' + w.v}</span>`;
  return st || why ? `<details class="misd"><summary class="mis">${row}<span class="mhow">How? ${icon('right', 13)}</span></summary>${why ? `<div class="ht-w">${why}</div>` : ''}${st ? stepsHTML(st) : ''}</details>` : `<div class="mis">${row}</div>`;
}).join('')}<p class="mis-n">${icon('coach', 14)} They come back tomorrow, so they stick.</p></div>` : '';

/* ---------- playing a math level ---------- */
/* the switch "Sums disappear": on the start page of a level and in Practice */
const hideSwitch = () => `<button class="autos hidesw ${Hide.on() ? 'on' : ''}" data-act="hide" role="switch" aria-checked="${Hide.on()}"><span>${icon('eyeoff', 17)} Sums disappear after 2 seconds</span><span class="switch ${Hide.on() ? 'on' : ''}"><i></i></span></button>`;
const flipHide = el => { Store.data.settings.hide = !Hide.on(); Store.save(true); sfx('key'); el.outerHTML = hideSwitch(); };
Screens.level = ({ diff, idx, wk }) => {
  const D = diffOf(diff), Lv = LEVELS[diff][idx], NQ = QUESTIONS_PER_LEVEL;
  const par = (Lv.par || D.par) * NQ, day = dayKey();
  const S = makeSession({ title: `${D.name} · <i class="lvw">Level </i>${idx + 1}`, sub: Lv.t, color: D.color, onQuit: () => wk ? go('home') : go('map', diff), again: () => go('level', { diff, idx, wk }) });
  const trick = trickOf(LEVEL_TRICK[Lv.t]), mixed = MIXED_LEVELS.includes(Lv.t);
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    const hide = Hide.on(), seed = newSeed(), qs = withSeed(seed, () => levelSet(diff, idx));      // the seed: so a friend can get the same questions
    runQuestions(S, qs, {
      hide,
      caption: i => qs[i].rev ? `<span class="rev">${icon('undo', 13)} From before: ${qs[i].rev}</span>` : '',
      onDone: ({ correct, time, wrong, log }) => {
        const st = correct >= NQ && time <= par ? 3 : correct >= 9 ? 2 : correct >= 7 ? 1 : 0;
        if (wk) Workout.finish(1, day);
        if (hide && st) Store.mark(Hide.key(diff, idx), st);
        const r = Store.finishLevel(diff, idx, st, time, correct, log);
        go('levelResult', { diff, idx, stars: st, correct, time, par, wrong, before: r.before, wk, seed, hide, fast: hide ? [] : Faster.of(qs, log) });
      },
    });
  };
  const easy = !wk && !Store.levelStars(diff, idx) && Jump.here() === DIFFS.indexOf(D) * 25 + idx && Jump.easy();
  const best = Store.levelStars(diff, idx);
  S.stage.innerHTML = `<div class="intro">
    <div class="intro-badge">${wk ? `${icon('dumbbell', 15)} Workout · part 2 of 3` : `${Lv.final ? icon('trophy', 15) : Lv.cp ? icon('flag', 14) : ''} ${D.name} · ${Lv.ch}`}</div>
    <h2>${Lv.t}</h2>
    <div class="intro-eg">${Lv.cp ? `10 questions from <b>${Lv.ch}</b>` : Lv.final ? 'A bit of everything. Good luck!' : `10 questions like <b>${Lv.g().t}</b>`}</div>
    ${trick ? `<button class="tiplink" data-act="tip">${icon('bulb', 15)} There is a trick for this: <b>${trick.name}</b></button>` : mixed ? `<button class="tiplink" data-act="ways">${icon('fork', 15)} Every sum has its trick. <b>Which way is easiest?</b></button>` : ''}
    <div class="rules">
      <div><span class="stars">${starRow(1, 16)}</span><span>7 right</span></div>
      <div><span class="stars">${starRow(2, 16)}</span><span>9 right</span></div>
      <div><span class="stars">${starRow(3, 16)}</span><span>all 10 right in under ${fmtTime(par)}</span></div>
    </div>
    ${hideSwitch()}
    <button class="btn primary big" data-act="start">Start ${kbd('Enter')}</button>
    <div class="intro-best">${easy ? `<button class="tlink" data-act="open-jump">Too easy for you? Jump ahead</button>` : best ? `Your best here: <span class="stars">${starRow(best, 14)}</span>` : tx('Type the answer, then press Enter.', 'Type the answer, then tap ↵')}</div>
  </div>`;
  S.acts.start = begin;
  S.acts.hide = flipHide;
  const here = () => go('level', { diff, idx, wk });
  S.acts.tip = () => go('trick', { id: trick.id, back: here });
  S.acts.ways = () => go('ways', { back: here });
  return {
    acts: S.acts, dispose: S.dispose, freeze: S.freeze,
    onKey: e => { if (!begun && e.key === 'Enter') { begin(); return true; } return S.onKey(e); },
  };
};

Screens.levelResult = r => {
  const D = diffOf(r.diff), Lv = LEVELS[r.diff][r.idx];
  const passed = r.stars > 0, di = DIFFS.indexOf(D), nextD = DIFFS[di + 1];
  const title = r.stars === 3 ? 'Perfect!' : r.stars === 2 ? 'Great job!' : r.stars === 1 ? 'Level passed' : 'Not yet';
  let tip;
  if (r.stars === 0) tip = `You need 7 right to pass. You got ${r.correct}.`;
  else if (r.stars === 1) tip = 'Get 9 right for 2 stars.';
  else if (r.stars === 2) tip = r.correct < 10 ? `All 10 right in under ${fmtTime(r.par)} gives 3 stars.` : `All right! Be under ${fmtTime(r.par)} for 3 stars.`;
  else tip = 'All 10 right, and fast. Three stars.';
  let primary, pAct;
  if (!passed) { primary = 'Try again'; pAct = 'retry'; }
  else if (r.idx < 24) { primary = 'Next level'; pAct = 'next'; }
  else if (nextD) { primary = `Go to ${nextD.name}`; pAct = 'nextdiff'; }
  else { primary = 'All levels'; pAct = 'levels'; }
  if (r.wk) { primary = Flow.label(); pAct = 'flow'; }
  const easy = r.stars > 1 && Jump.here() === di * 25 + r.idx + 1 && Jump.easy();
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${D.color}">
    <div class="res-card ${passed ? 'pass' : 'fail'}">
      <div class="res-sub">${r.wk ? 'Workout · part 2 of 3 · ' : ''}${D.name} · Level ${r.idx + 1} · ${Lv.t}</div>
      <div class="bigstars">${[1, 2, 3].map(n => `<span class="${n <= r.stars ? 'on' : ''}" style="animation-delay:${150 + n * 190}ms">${icon('star', 62, true)}</span>`).join('')}</div>
      <h1>${title}</h1>
      ${r.before > 0 && r.stars > r.before ? `<div class="newbest">${icon('trophy', 15)} More stars than last time</div>` : ''}
      ${r.hide && passed ? `<div class="newbest hid">${icon('eyeoff', 15)} All in your head</div>` : ''}
      ${rateChip()}
      <div class="res-stats">
        <div><b>${r.correct}<small>/10</small></b><span>right</span></div>
        <div><b>${fmtTime(r.time)}</b><span>your time</span></div>
        <div><b>${fmtTime(r.par)}</b><span>3-star time</span></div>
      </div>
      <p class="res-tip">${tip}</p>
      ${easy ? `<button class="tiplink" data-act="open-jump">${icon('jump', 15)} Three fast levels. <b>Jump ahead?</b></button>` : ''}
      ${mistakesHTML(r.wrong)}
      ${easy ? '' : fastCard(r.fast)}
      <div class="res-btns">
        <button class="btn primary big" data-act="${pAct}">${primary} ${kbd('Enter')}</button>
        ${passed || r.wk ? `<button class="btn ghost" data-act="retry">${icon('undo', 16)} ${passed ? 'Play again' : 'Try again'}</button>` : ''}
        ${pAct !== 'levels' && !r.wk ? `<button class="btn ghost" data-act="levels">All levels</button>` : ''}
        ${passed && r.seed && !r.wk ? duelLink() : ''}
      </div>
    </div>
  </div>`;
  if (!r.quiet) setTimeout(() => sfx(passed ? 'win' : 'lose'), 250);
  if (r.stars === 3 && r.before < 3 && !r.quiet) celebrate();
  badgeToasts();
  const acts = {
    fast: fastGo(r.fast, 'levelResult', r),
    flow: () => Flow.go(),
    retry: () => go('level', { diff: r.diff, idx: r.idx, wk: r.wk }),
    next: () => go('level', { diff: r.diff, idx: r.idx + 1 }),
    nextdiff: () => go('map', nextD.id),
    levels: () => go('map', r.diff),
    duel: () => duelFrom({ k: 'm', d: di, lv: r.idx + 1, seed: r.seed, mine: Duel.score('m', r.correct, r.time) }),
  };
  return {
    acts,
    onKey: e => {
      if (e.key === 'Enter') { acts[pAct](); return true; }
      if (e.key === 'Escape') { if (r.wk) go('home'); else acts.levels(); return true; }
      return false;
    },
  };
};

/* ---------- mind games ---------- */
const NEED = { right: 'Right answers you need for the stars', solved: 'Boards to solve for the stars', cleared: 'Boards to clear for the stars', points: 'Points you need for the stars', rounds: 'Rounds you need for the stars',
  digits: 'Digits to remember for the stars', squares: 'Squares to remember for the stars', '%': 'Percent you need for the stars', 'a minute': 'Numbers a minute for the stars', steps: 'Steps to climb for the stars' };
Screens.game = arg => {
  const id = typeof arg === 'string' ? arg : arg.id, wk = typeof arg === 'object' && !!arg.wk, timed = BOARDS.has(id);      // timed: a puzzle against the clock
  if (timed && !arg.clock) return levelIntro(id, wk);
  const G = GAMES.find(g => g.id === id), st = Store.game(id);
  const auto = () => Auto.on(id);
  let d = auto() ? Auto.of(id) : clamp(st.d || 0, 0, 3), teach = false;
  const draw = () => {
    const best = st.best[d] || 0, kept = !wk && Store.data.open[openKey(id, d)];
    teach = !kept && Lesson.fresh(id);
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
      <div class="gintro">
        <button class="btn ghost sm gback" data-act="${timed ? 'levels' : wk ? 'nav-home' : 'nav-games'}">${icon('left', 16)} ${timed ? 'Levels' : wk ? 'Home' : 'Games'}</button>
        <button class="gfav ${isFav(id) ? 'on' : ''}" data-act="fav" aria-pressed="${isFav(id)}" aria-label="Favorite" title="${isFav(id) ? 'A favorite. It stands first in your games.' : 'Make it a favorite'}">${icon('heart', 19, isFav(id))}</button>
        ${outButton(id)}
        ${wk ? `<div class="intro-badge">${icon('dumbbell', 15)} Workout · part 3 of 3</div>` : timed ? `<div class="intro-badge">${icon('clock', 15)} Against the clock</div>` : ''}
        <div class="gicon big">${icon(G.icon, 40)}</div>
        <h1>${G.name}</h1>
        <p class="gblurb">${timed ? 'Solve as many boards as you can.' : G.blurb}</p>
        ${demoHTML(id)}
        ${teach ? '' : howRow(id)}
        ${auto() ? `<div class="autod" style="--acc:${DIFFS[d].color}"><b>${DIFFS[d].name}</b><span>${G.modes[d]}</span></div>`
        : `<div class="seg">${DIFFS.map((x, i) => `<button class="${i === d ? 'on' : ''}" data-act="set-d" data-d="${i}" style="--acc:${x.color}">${x.name}</button>`).join('')}</div>
        <div class="seg-note">${G.modes[d]}</div>`}
        ${Auto.can(id) ? `<button class="autos ${auto() ? 'on' : ''}" data-act="auto" role="switch" aria-checked="${auto()}"><span>${auto() ? 'It adapts to how you play' : 'Pick the difficulty for me'}</span><span class="switch ${auto() ? 'on' : ''}"><i></i></span></button>` : ''}
        ${teach ? `<button class="btn primary big" data-act="how">${icon('bulb', 18)} Show me how to play ${kbd('Enter')}</button><button class="btn ghost howp" data-act="start">I know it. Play</button>`
        : `<button class="btn primary big" data-act="start">${icon('play', 16, true)} ${kept ? 'Go on' : 'Play'} ${kbd('Enter')}</button>`}
        ${kept ? `<div class="kept"><span>Your game is saved at <b>${kept.score.toLocaleString('en-US')}</b> ${G.unit}.</span><button class="btn ghost sm" data-act="anew">New game</button></div>` : ''}
        ${spark(id, d)}
        <div class="goals">${GOALS[id][d].map((v, i) => `<span class="${best >= v ? 'got' : ''}"><span class="stars">${starRow(i + 1, 13)}</span>${v.toLocaleString('en-US')}</span>`).join('')}</div>
        <div class="best-line">${best ? `Your best on ${DIFFS[d].name}: <b>${best.toLocaleString('en-US')} ${G.unit}</b>` : ({ sprint: 'Sums to solve for the stars', signs: 'Sums to solve for the stars', symbols: 'Puzzles to solve for the stars', target: 'Puzzles to solve for the stars' }[id] || NEED[G.unit]) || `This is what the stars take (${G.unit})`}</div>
      </div>
    </div>`;
  };
  draw();
  const out = () => timed ? go('game', wk ? { id, wk } : id) : go(wk ? 'home' : 'games');
  const start = () => { if (!auto()) st.d = d; Store.save(true); go('gamePlay', { id, d, wk }); };
  const how = () => openHow(id, { end: `Play ${DIFFS[d].name}`, onEnd: start, onClose: draw });
  return {
    acts: { fav: () => { flipFav(id); sfx(isFav(id) ? 'ok' : 'key'); draw(); }, out: () => { sayOut(id); draw(); }, 'set-d': el => { d = +el.dataset.d; sfx('key'); draw(); }, /* the player picks: begin at what the app had picked */
      auto: () => { if (auto()) { st.man = 1; st.d = d; } else { delete st.man; d = Auto.of(id); } Store.save(); sfx('key'); draw(); }, levels: out, start, how, think: learnGo(id, wk || timed ? arg : undefined), anew: () => { delete Store.data.open[openKey(id, d)]; start(); } },
    onKey: e => {
      if (e.key === 'Enter') { if (teach) how(); else start(); return true; }
      if (e.key === 'Escape') { out(); return true; }
      if (auto()) return false;
      if (e.key === 'ArrowRight' && d < 3) { d++; draw(); return true; }
      if (e.key === 'ArrowLeft' && d > 0) { d--; draw(); return true; }
      return false;
    },
  };
};

/* the place of a saved game */
const openKey = (id, d) => id + ':' + d;
/* the countdown of a game becomes a clock that counts up (kind 'up', the daily puzzle) or no clock at all (kind 'none', the levels: there S.helps counts the hints) */
function freeClock(S, kind, onSolved, from = 0) {
  CLOCK = kind;
  let t0 = performance.now(), extra = from, held = null, end = null;
  const secs = () => extra + ((end !== null ? end : held !== null ? held : performance.now()) - t0) / 1000, hud = S.hud;
  const show = () => hud(kind === 'up' ? { time: fmtTime(Math.floor(secs())), score: undefined } : { time: undefined });
  S.clocks.push({ on: () => end === null, stop() { held = performance.now(); }, start() { if (held !== null) { t0 += performance.now() - held; held = null; } } });
  S.countdown = () => ({ add(s) { if (s < 0) { if (kind === 'none') { S.helps++; S.onHelp(); } else extra -= s; } show(); }, left: () => 3600, stop() {}, reset() {}, rest() {} });
  S.hud = o => {
    if (o.score !== undefined) { const more = o.score > S.solved; S.solved = o.score; if (more && kind === 'none') { hud({ ...o, score: undefined }); onSolved(); return; } }
    if (kind === 'none') { hud({ ...o, score: undefined }); return; }
    if (o.score > 0 && end === null) { end = performance.now(); show(); onSolved(secs()); }
  };
  S.bar.style.visibility = 'hidden'; S.solved = 0; S.helps = 0; S.direct = kind === 'none'; S.secs = secs; S.from = s => { extra += s; show(); };
  if (kind === 'up') S.every(show, 250);
  show();
}

/* starts a game with the luck of a seed: the first, second, third … question is the same for everybody who plays this seed, however they answer */
const startSeeded = (S, G, seed) => { let i = 0; S.make = f => withSeed(seed + ' ' + i++, f); withSeed(seed, () => G.start(S)); };
Screens.gamePlay = ({ id, d, wk }) => {
  const seed = newSeed();
  const G = GAMES.find(g => g.id === id), t0 = performance.now(), day = dayKey(), timed = BOARDS.has(id), key = openKey(id, d); let over = false, last = '';
  const S = makeSession({ title: G.name, sub: DIFFS[d].name + (timed ? ' <i class="nar">· against the clock</i>' : ''), color: G.color, how: id, again: () => { over = true; if (!wk) delete Store.data.open[key]; go('gamePlay', { id, d, wk }); }, onQuit: () => { if (wk) go('home'); else go('game', timed ? { id, clock: true } : id); } });
  S.d = d;
  const had = !wk && Store.data.open[key];
  S.end = res => {
    if (!S.alive) return;
    over = true;
    if (wk) Workout.finish(2, day); else delete Store.data.open[key];
    const r = Store.finishGame(id, d, res.score, res.answered, res.correct, (performance.now() - t0 - S.away) / 1000), to = Auto.on(id) ? Auto.after(id, d, res.score) : null;
    go('gameResult', { id, d, score: res.score, stats: res.stats || [], before: r.before, isBest: r.isBest, wk, to, seed });
  };
  startSeeded(S, G, seed);
  /* a long game stays saved when you leave it */
  const long = !wk && S.keep && S.keep.long, keep = () => {
    if (!long || over) return;
    const s = S.keep.get(), t = JSON.stringify(s); if (t === last) return; last = t;
    if (t === 'null') { if (!Store.data.open[key]) return; delete Store.data.open[key]; } else Store.data.open[key] = { score: s.score, s: JSON.parse(t) };
    Store.save(true);
  };
  if (long && had) S.keep.set(JSON.parse(JSON.stringify(had.s)));
  if (long) { S.every(keep, 5000); S.saved = 'Your game stays saved when you quit.'; }
  return { acts: S.acts, dispose: () => { keep(); S.dispose(); }, onKey: S.onKey, freeze: a => { keep(); S.freeze(a); } };
};

Screens.gameResult = r => {
  const G = GAMES.find(g => g.id === r.id), stars = scoreStars(r.id, r.d, r.score), had = scoreStars(r.id, r.d, r.before), goal = GOALS[r.id][r.d][stars], auto = r.to !== null && r.to !== undefined, up = !auto && stars === 3 && r.d < 3, timed = BOARDS.has(r.id);
  const moved = auto && r.to !== r.d, name = d => DIFFS[d].name;
  const want = goal && `Get <b>${goal.toLocaleString('en-US')}</b> for ${stars ? `${stars + 1} stars` : 'the first star'}.`;
  const tip = moved ? (r.to > r.d ? `${stars === 3 ? 'Three stars!' : 'Two good rounds.'} The next round is a bit harder.` : 'That was a tough one. The next round is a bit easier.') : goal ? (r.score > 0 && goal - r.score <= Math.max(1, goal * 0.15) ? 'So close! ' : '') + want : up ? `Three stars. You are ready for ${DIFFS[r.d + 1].name}.` : 'Three stars on Extra Hard. Wow.';
  const more = r.stats.filter(s => !(String(s[1]) === String(r.score) && /^(Solved|Right|Rounds|Per minute|Pyramids solved)$/.test(s[0])));      // not the same number twice
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="res-card pass">
      <div class="res-sub">${r.wk ? 'Workout · part 3 of 3 · ' : ''}${G.name} · ${DIFFS[r.d].name}</div>
      <div class="bigstars mid">${[1, 2, 3].map(n => `<span class="${n <= stars ? 'on' : ''}" style="animation-delay:${150 + n * 190}ms">${icon('star', 46, true)}</span>`).join('')}</div>
      ${r.isBest ? `<div class="newbest">${icon('trophy', 15)} New best!</div>` : ''}
      <div class="res-score"><b>${r.score.toLocaleString('en-US')}</b><span>${G.unit}</span></div>
      <div class="res-stats">
        ${more.map(s => `<div><b>${s[1]}</b><span>${s[0]}</span></div>`).join('')}
        <div><b>${Math.max(r.before, r.score).toLocaleString('en-US')}</b><span>Your best</span></div>
      </div>
      ${spark(r.id, r.d)}
      <p class="res-tip">${tip}</p>
      <div class="res-btns">
        ${r.wk ? `<button class="btn primary big" data-act="flow">${Flow.label()} ${kbd('Enter')}</button>
        <button class="btn ghost" data-act="again">${icon('undo', 16)} Play again</button>` : auto ? `<button class="btn primary big" data-act="next">${moved ? `Next: ${name(r.to)}` : 'Play again'} ${kbd('Enter')}</button>
        ${moved ? `<button class="btn ghost" data-act="again">${name(r.d)} again</button>` : `<button class="btn ghost" data-act="pick">Change difficulty</button>`}` : `<button class="btn primary big" data-act="${up ? 'up' : 'again'}">${up ? `Try ${name(r.d + 1)}` : 'Play again'} ${kbd('Enter')}</button>
        <button class="btn ghost" data-act="${up ? 'again' : 'pick'}">${up ? 'Play again' : 'Change difficulty'}</button>`}
        <button class="btn ghost" data-act="${r.wk ? 'nav-home' : timed ? 'levels' : 'nav-games'}">${r.wk ? 'Home' : timed ? 'Levels' : 'All games'}</button>
        ${r.seed && r.score > 0 && !r.wk && r.id !== 'merge' ? duelLink() : ''}
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(r.isBest ? 'win' : 'star'), 200);
  if (stars > had || (r.isBest && r.before > 0)) celebrate();
  badgeToasts();
  const page = () => go('game', timed ? { id: r.id, clock: true } : r.id);
  const acts = { again: () => go('gamePlay', { id: r.id, d: r.d, wk: r.wk }), next: () => go('gamePlay', { id: r.id, d: r.to }), pick: page, up: () => { Store.game(r.id).d = r.d + 1; page(); }, flow: () => Flow.go(), levels: () => go('game', r.id), duel: () => duelFrom({ k: 'g', id: r.id, d: r.d, seed: r.seed, mine: Duel.score('g', r.score) }) };
  return {
    acts,
    onKey: e => {
      if (e.key === 'Enter') { if (r.wk) acts.flow(); else if (auto) acts.next(); else if (up) acts.up(); else acts.again(); return true; }
      if (e.key === 'Escape') { if (timed && !r.wk) acts.levels(); else go(r.wk ? 'home' : 'games'); return true; }
      return false;
    },
  };
};

/* ---------- stats ---------- */
Screens.stats = () => {
  const s = Store.data, t = s.totals, rank = Store.rank();
  const acc = t.answered ? Math.round(t.correct / t.answered * 100) : 0;
  const mins = Math.round(t.seconds / 60), timeTxt = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  const cells = [], d = new Date(); d.setDate(d.getDate() - 34);
  for (let i = 0; i < 35; i++) {
    const n = s.days[dayKey(d)] || 0, lv = n === 0 ? 0 : n < 3 ? 1 : n < DAILY_GOAL ? 2 : 3;
    cells.push(`<i class="a${lv} ${i === 34 ? 'today' : ''}" title="${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${n} round${n === 1 ? '' : 's'}"></i>`);
    d.setDate(d.getDate() + 1);
  }
  const tile = (ic, v, l, c) => `<div class="stile" style="--acc:${c}"><div class="sic">${icon(ic, 20, ic === 'star')}</div><b>${v}</b><span>${l}</span></div>`;
  const untried = GAMES.filter(g => !Store.game(g.id).plays).length;
  const wsum = from => { let n = 0; const x = new Date(); x.setDate(x.getDate() - from); for (let i = 0; i < 7; i++) { n += s.days[dayKey(x)] || 0; x.setDate(x.getDate() - 1); } return n; }, w0 = wsum(0), w1 = wsum(7);
  const badges = Badges.all(), got = badges.filter(x => x.got).length, wk = Workout.count();
  UI.root.innerHTML = `<div class="page">${topbar('stats')}
    <h2 class="sec first">Your numbers<button class="sec-all" data-act="open-card">${icon('share', 14)} Share card</button></h2>
    <div class="tiles">
      ${tile('flame', Store.streak(), 'day streak', '#ff8a4d')}
      ${tile('trophy', s.bestStreak, 'best streak', '#ffb84d')}
      ${tile('star', `${Store.stars()}<small>/300</small>`, 'stars', '#ffd166')}
      ${tile('check', t.answered, 'questions', '#3ddc97')}
      ${tile('target', acc + '<small>%</small>', 'right', '#4da3ff')}
      ${tile('clock', timeTxt, 'trained', '#8f7bff')}
    </div>
    ${ratePanel()}
    ${pacePanel()}
    <div class="two">
      <div class="panel">
        <h3>Last 5 weeks</h3>
        <div class="act-grid">${cells.join('')}</div>
        <div class="act-key"><span>less</span><i class="a0"></i><i class="a1"></i><i class="a2"></i><i class="a3"></i><span>more</span></div>
        <p class="wk-l"><b>${w0}</b> round${w0 === 1 ? '' : 's'} in the last 7 days${w1 ? `, <b>${w1}</b> in the 7 before` : ''}</p>
      </div>
      <div class="panel">
        <h3>Math levels</h3>
        ${DIFFS.map(x => `<button class="lvrow" data-act="open-diff" data-id="${x.id}" style="--acc:${x.color}">
          <span class="lvname">${x.name}</span><span class="dbar"><i style="width:${Store.passedOf(x.id) * 4}%"></i></span>
          <span class="lvnum">${Store.passedOf(x.id)}/25</span><span class="lvstar">${icon('star', 12, true)} ${Store.starsOf(x.id)}</span></button>`).join('')}
      </div>
    </div>
    <div class="panel">
      <h3>Math score <small>from the math check, 1 to 100</small></h3>
      ${scoreChart()}
      <button class="btn ghost sm try" data-act="open-check">${Check.last() === null ? 'Do the math check' : 'Check again'} ${icon('right', 15)}</button>
    </div>
    <div class="panel">
      <h3>Puzzle levels <small>${PL.total()} of ${BOARDS.size * PL.N} solved</small></h3>
      <div class="plst">${GAMES.filter(g => BOARDS.has(g.id)).map(g => `<button class="lvrow" data-act="open-game" data-id="${g.id}" style="--acc:${g.color}"><i class="gicon mini">${icon(g.icon, 15)}</i><span class="lvname">${g.name}</span><span class="dbar"><i style="width:${PL.solved(g.id) / PL.N * 100}%"></i></span><span class="lvnum">${PL.solved(g.id)}/${PL.N}</span></button>`).join('')}</div>
    </div>
    <div class="panel">
      <h3>What you learned <small>lessons, riddles and rough answers</small></h3>
      <div class="plst">${learnedRows()}</div>
    </div>
    <div class="panel">
      <h3>Mind games <small>${icon('star', 13, true)} ${allGameStars()} of ${GAMES.length * 12}</small></h3>
      <div class="shelf">${CATS.map(c => { const l = GAMES.filter(g => g.cat === c.id), n = allGameStars(l), of = l.length * 12; return `<div style="--acc:${c.color}"><span>${c.name}</span><div class="dbar"><i style="width:${n / of * 100}%"></i></div><b>${n}<small> / ${of}</small></b></div>`; }).join('')}</div>
      <div class="gtable ${GAMES.some(g => Store.game(g.id).plays) ? '' : 'gone'}">
        <div class="gt-row head"><span></span>${DIFFS.map(x => `<span style="color:${x.color}"><i class="w">${x.name}</i><i class="n">${{ medium: 'Med', extra: 'Extra' }[x.id] || x.name}</i></span>`).join('')}<span>Plays</span></div>
        ${GAMES.filter(g => Store.game(g.id).plays).map(g => { const st = Store.game(g.id); return `<button class="gt-row" data-act="open-game" data-id="${g.id}" style="--acc:${g.color}">
          <span class="gt-name"><i class="gicon mini">${icon(g.icon, 15)}</i>${g.name}</span>${[0, 1, 2, 3].map(i => `<span>${st.best[i] >= 10000 ? (st.best[i] / 1000).toFixed(st.best[i] < 100000 ? 1 : 0).replace('.0', '') + 'k' : st.best[i] ? st.best[i].toLocaleString('en-US') : '<em>-</em>'}</span>`).join('')}<span>${st.plays}</span></button>`; }).join('')}
      </div>
      ${untried ? `<button class="btn ghost sm try" data-act="nav-games">${untried} game${untried === 1 ? '' : 's'} you have not tried yet ${icon('right', 15)}</button>` : ''}
    </div>
    <div class="panel">
      <h3>Your topics <small>${tx('click', 'tap')} one to practice it</small></h3>
      <div class="trows">${TOPICS.map(x => { const st = s.topics[x.id], a = st ? st.a : 0, pc = a ? Math.round(st.c / a * 100) : 0; return `<button class="trow" data-act="practice-topic" data-id="${x.id}" style="--acc:${x.color}">
        <span class="tsym sm">${x.sym}</span><span class="trname">${x.name}</span><span class="dbar"><i style="width:${pc}%"></i></span><span class="trp">${a ? pc + '%' : '<em>-</em>'}</span><span class="trn">${a ? a + ' done' : 'new'}</span></button>`; }).join('')}</div>
    </div>
    <div class="panel">
      <h3>Badges <small>${got} of ${badges.length} · ${wk} workout${wk === 1 ? '' : 's'} done</small></h3>
      <div class="badges">${badges.map(x => `<div class="badge ${x.got ? 'got' : ''}" style="--acc:${x.color}"><span class="bic">${icon(x.icon, 20, x.icon === 'star')}</span><b>${x.name}</b><small>${x.desc}${x.got || x.n === 1 ? '' : ` · ${x.have}/${x.n}`}</small></div>`).join('')}</div>
    </div>
    <footer class="foot">Rank: <b>${rank.name}</b>${rank.next ? ` · ${rank.next.at - Store.stars()} more star${rank.next.at - Store.stars() === 1 ? '' : 's'} to become <b>${rank.next.name}</b>` : ' · the top rank'}</footer>
  </div>`;
  return { acts: { pace: el => { $('#pace').outerHTML = pacePanel(el.dataset.id); sfx('key'); } }, onKey: e => { if (e.key === 'Escape') { go('home'); return true; } return false; } };
};

/* ---------- settings ---------- */
function closeModal(silent) {
  if (!UI.modal) return;
  UI.modal.el.remove(); UI.modal = null;
  if (!silent && ['home', 'stats', 'map', 'plMap', 'coach'].includes(UI.cur.name)) go(UI.cur.name, UI.cur.arg);
}
function openSettings(start) {
  if (UI.modal) return;
  const el = document.createElement('div');
  el.className = 'modal-bg';
  let armed = false, view = ['sync', 'people', 'look'].includes(start) ? start : 'main', typed = '', note = '', armedId = null, adding = false;
  /* another player plays now: every number on the screen is theirs */
  const switched = () => { const name = People.name(); closeModal(true); go(!Store.data.totals.rounds && !Store.data.settings.met ? 'welcome' : 'home'); toast(`<span class="bic">${icon('users', 18)}</span><span><small>Playing now</small><b>${name}</b></span>`, '#8f7bff'); };
  const savePlayer = () => {
    const n = People.clean(typed), err = $('#syncerr', el), me = People.box().cur;
    if (!n) { if (err) err.textContent = 'Type a name first.'; return; }
    if (People.taken(n, adding ? undefined : me)) { if (err) err.textContent = 'Another player has this name.'; return; }
    if (adding) { if (People.add(n)) { sfx('ok'); switched(); } return; }
    People.rename(me, n); sfx('ok'); view = 'people'; draw();
  };
  const draw = () => {
    const s = Store.data.settings, c = Store.data.sync, on = Sync.on();
    el.classList.toggle('typing', view === 'join' || view === 'pname');
    if (view === 'main') {
      el.innerHTML = `<div class="modal">
      <h2>Settings</h2>
      <div class="row"><span>${icon('sound', 18)} Sounds</span><button class="switch ${s.sound ? 'on' : ''}" data-act="toggle" data-k="sound" role="switch" aria-checked="${!!s.sound}" aria-label="Sounds"><i></i></button></div>
      <div class="row"><span>${icon('bolt', 18)} Quick answers<small>A right answer goes on by itself, no ${tx('Enter', '↵')} needed</small></span><button class="switch ${s.auto ? 'on' : ''}" data-act="toggle" data-k="auto" role="switch" aria-checked="${!!s.auto}" aria-label="Quick answers"><i></i></button></div>
      <div class="row"><span>${icon('coach', 18)} Do mistakes again<small>After a mistake you do the sum step by step</small></span><button class="switch ${s.walk ? 'on' : ''}" data-act="toggle" data-k="walk" role="switch" aria-checked="${!!s.walk}" aria-label="Do mistakes again"><i></i></button></div>
      <div class="row"><span>${icon('unlock', 18)} Open all levels<small>Play any level without passing the one before</small></span><button class="switch ${s.unlockAll ? 'on' : ''}" data-act="toggle" data-k="unlockAll" role="switch" aria-checked="${!!s.unlockAll}" aria-label="Open all levels"><i></i></button></div>
      <div class="row"><span>${icon('palette', 18)} Look<small>${Look.cur().name} · ${Look.count()} of ${THEMES.length} open</small></span><button class="btn ghost sm" data-act="look-view">Open</button></div>
      <div class="row"><span>${icon('users', 18)} Players<small>${People.many() ? `Playing now: ${People.name()}` : 'Someone else can play here with their own progress'}</small></span><button class="btn ghost sm" data-act="people-view">Open</button></div>
      ${Fit.can() ? `<div class="row"><span>${icon('grid', 18)} Fit the window<small>A bigger window shows everything bigger</small></span><button class="switch ${Fit.on() ? 'on' : ''}" data-act="fit" role="switch" aria-checked="${Fit.on()}" aria-label="Fit the window"><i></i></button></div>` : ''}
      ${TOUCH || s.ink ? `<div class="row"><span>${icon('pen', 18)} Write the answers<small>Draw the digits with your finger. New, try it</small></span><button class="switch ${s.ink ? 'on' : ''}" data-act="toggle" data-k="ink" role="switch" aria-checked="${!!s.ink}" aria-label="Write the answers"><i></i></button></div>` : ''}
      ${Sync.ready() ? `<div class="row"><span>${icon('sync', 18)} Sync devices<small id="syncline">${on ? Sync.line() : 'Same levels and scores on all your devices'}</small></span><button class="btn ghost sm" data-act="sync-view">${on ? 'Open' : 'Set up'}</button></div>` : ''}
      <div class="row"><span>${icon('reset', 18)} Reset progress<small>Deletes all stars, scores and streaks${on ? ' on all your devices' : ''}</small></span><button class="btn danger sm" data-act="reset">${armed ? tx('Sure? Click again', 'Sure? Tap again') : 'Reset'}</button></div>
      <button class="btn primary" data-act="close">Done</button>
      <p class="mod-n">No ads, no tracking. Your scores stay on this device${on ? ' and the ones you synced' : ' unless you turn on Sync'}. A challenge puts your name and that one score online for your friend.<br>Version 3.4</p>
    </div>`;
    } else if (view === 'look') {
      const stars = Store.stars(), cur = Look.cur(), nx = Look.next();
      el.innerHTML = `<div class="modal">
      <h2>Look</h2>
      <p class="sync-p">New looks open as you collect stars in the levels. You have ${stars} ${stars === 1 ? 'star' : 'stars'}${nx ? `, the next one opens at ${nx.need}` : ''}.</p>
      <div class="lk-grid">${THEMES.map(t => { const open = Look.open(t), on = t === cur; return `<button class="lk ${on ? 'on' : ''} ${open ? '' : 'shut'}" data-act="look-set" data-id="${t.id}" style="--b:${t.bg};--k:${t.card};--a:${t.acc}"><span class="lk-p"><i></i><i></i><u></u></span><b>${t.name}</b><small>${on ? 'In use' : open ? 'Open' : `${icon('lock', 11)} ${t.need} stars`}</small></button>`; }).join('')}</div>
      <div class="sync-err" id="lkerr">${note}</div>
      <button class="btn primary" data-act="back">Done</button>
    </div>`;
    } else if (view === 'people') {
      el.innerHTML = `<div class="modal">
      <h2>Players</h2>
      <p class="sync-p">Each player has their own levels, stars and scores on this device.${on ? ' Sync stays with the player who switched it on.' : ''}</p>
      <div class="plr-list">${People.list().map(p => `<div class="plr ${p.cur ? 'on' : ''}">
        <button class="plr-b" data-act="pp-to" data-id="${p.id}"><i>${p.name.slice(0, 1).toUpperCase()}</i><span><b>${p.name}</b><small>${p.cur ? 'Playing now' : armedId === p.id ? 'All their progress will be deleted' : tx('Click to switch', 'Tap to switch')}</small></span></button>
        ${p.cur ? `<button class="btn ghost sm" data-act="pp-name">Name</button>` : `<button class="btn danger sm" data-act="pp-del" data-id="${p.id}">${armedId === p.id ? 'Sure?' : 'Remove'}</button>`}</div>`).join('')}</div>
      ${People.full() ? `<p class="mod-n">${People.MAX} players is the most.</p>` : `<button class="btn ghost" data-act="pp-add">Add a player</button>`}
      <button class="btn primary" data-act="back">Done</button>
    </div>`;
    } else if (view === 'pname') {
      el.innerHTML = `<div class="modal">
      <h2>${adding ? 'New player' : 'Your name'}</h2>
      <p class="sync-p">${adding ? 'The new player starts from zero. Your own progress stays as it is.' : 'The name the other players on this device see.'}</p>
      <input class="sync-in plr-in" id="ppin" placeholder="Name" maxlength="${People.LEN}" value="${typed}" autocapitalize="words" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="sync-err" id="syncerr"></div>
      <button class="btn primary" data-act="pp-save">${adding ? 'Add and start' : 'Save'}</button>
      <button class="btn ghost sm" data-act="people-view">Back</button>
    </div>`;
      const inp = $('#ppin', el);
      inp.oninput = () => { typed = People.clean(inp.value) === inp.value.trim() ? inp.value : People.clean(inp.value); if (typed !== inp.value) inp.value = typed; $('#syncerr', el).textContent = ''; };
      inp.focus();
    } else if (view === 'sync' && on) {
      el.innerHTML = `<div class="modal">
      <h2>Sync devices</h2>
      <p class="sync-p">Type this code on your other device, in Settings → Sync devices → I have a code.</p>
      <div class="sync-code">${Sync.pretty(c.code)}</div>
      <div class="sync-state" id="syncline">${Sync.line()}</div>
      <div class="sync-btns"><button class="btn ghost" data-act="sync-now">Sync now</button><button class="btn danger" data-act="sync-off">Turn off</button></div>
      <button class="btn primary" data-act="back">Done</button>
    </div>`;
    } else if (view === 'sync') {
      el.innerHTML = `<div class="modal">
      <h2>Sync devices</h2>
      <p class="sync-p">Keeps your levels, stars and scores the same on all your devices. It needs internet now and then.</p>
      ${c && c.code ? `<button class="btn primary" data-act="sync-again">Turn on again</button>` : `<button class="btn primary" data-act="sync-new">Start on this device</button>`}
      <button class="btn ghost" data-act="sync-join-view">I have a code</button>
      <button class="btn ghost sm" data-act="back">Back</button>
    </div>`;
    } else {
      el.innerHTML = `<div class="modal">
      <h2>Type your code</h2>
      <p class="sync-p">You find it on your other device, in Settings → Sync devices.</p>
      <input class="sync-in" id="syncin" placeholder="XXXX-XXXX-XXXX" maxlength="14" value="${typed}" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="sync-err" id="syncerr"></div>
      <button class="btn primary" data-act="sync-join">Use this code</button>
      <button class="btn ghost sm" data-act="sync-view">Back</button>
    </div>`;
      const inp = $('#syncin', el);
      inp.oninput = () => { typed = Sync.pretty(Sync.clean(inp.value)); inp.value = typed; $('#syncerr', el).textContent = ''; };
      inp.focus();
    }
  };
  const join = async () => {
    const code = Sync.clean(typed), btn = $('[data-act="sync-join"]', el), err = $('#syncerr', el);
    if (!btn || btn.disabled) return;
    if (code.length < 12) { err.textContent = 'The code has 12 letters and numbers.'; return; }
    btn.disabled = true; btn.textContent = 'Checking…';
    let found = null;
    try { found = await Sync.exists(code); } catch (e) { found = null; }
    if (!UI.modal || UI.modal.el !== el || view !== 'join') return;
    if (found) { Sync.start(code); view = 'sync'; draw(); sfx('ok'); return; }
    btn.disabled = false; btn.textContent = 'Use this code';
    err.textContent = found === false ? 'No device uses this code. Check it and try again.' : 'No internet. Try again in a moment.';
  };
  draw();
  document.body.appendChild(el);
  el.addEventListener('mousedown', e => { if (e.target === el) closeModal(); });
  UI.modal = {
    el,
    acts: {
      toggle: b => { const k = b.dataset.k; Store.data.settings[k] = !Store.data.settings[k]; Store.save(); draw(); sfx('key'); },
      fit: () => { Store.data.settings.nofit = Fit.on(); Store.save(); Fit.tell(); draw(); sfx('key'); },
      reset: () => { if (!armed) { armed = true; draw(); return; } Store.reset(); armed = false; closeModal(); go('home'); },
      close: () => closeModal(),
      back: () => { view = 'main'; armed = false; armedId = null; note = ''; draw(); },
      'look-view': () => { view = 'look'; note = ''; draw(); },
      'look-set': b => {
        const t = Look.of(b.dataset.id);
        if (!Look.open(t)) { const n = t.need - Store.stars(); note = `${n} more ${n === 1 ? 'star' : 'stars'} to open ${t.name}.`; sfx('bad'); draw(); return; }
        note = ''; Look.set(t.id); sfx('ok'); draw();
      },
      'people-view': () => { view = 'people'; armedId = null; draw(); },
      'pp-add': () => { adding = true; typed = ''; view = 'pname'; draw(); },
      'pp-name': () => { adding = false; typed = People.box().all.find(p => p.id === People.box().cur).name || ''; view = 'pname'; draw(); },
      'pp-save': () => savePlayer(),
      'pp-to': b => { const id = +b.dataset.id; if (People.to(id)) { sfx('ok'); switched(); } },
      'pp-del': b => { const id = +b.dataset.id; if (armedId !== id) { armedId = id; draw(); return; } People.remove(id); armedId = null; sfx('key'); draw(); },
      'sync-view': () => { view = 'sync'; draw(); },
      'sync-join-view': () => { view = 'join'; typed = ''; draw(); },
      'sync-new': () => { Sync.start(Sync.newCode()); view = 'sync'; draw(); },
      'sync-again': () => { Sync.start(Store.data.sync.code); view = 'sync'; draw(); },
      'sync-join': () => join(),
      'sync-now': () => Sync.kick(0),
      'sync-off': () => { Sync.stop(); view = 'main'; draw(); },
    },
    join: () => (view === 'pname' ? savePlayer() : join()),
    onSync: () => { const l = $('#syncline', el); if (l && Sync.on()) l.textContent = Sync.line(); },
  };
}

/* ---------- wiring ---------- */
const Global = {
  'nav-home': () => go('home'),
  'nav-stats': () => go('stats'),
  'nav-games': () => go('games'),
  'open-daily': () => go('daily'),
  'open-check': () => go('check'),
  'open-puzzle': () => go('puzzle'),
  settings: () => openSettings(),
  'open-diff': el => go('map', el.dataset.id),
  'open-game': el => go('game', el.dataset.id),
  'open-practice': () => go('practice'),
  'practice-topic': el => go('practice', { topic: el.dataset.id }),
  'open-tricks': () => go('tricks'),
  'trick-tab': el => { if (el.dataset.k !== trickTab) { sfx('key'); go('tricks', el.dataset.k); } },
  'open-think': el => go('think', { id: el.dataset.id }),
  'open-memo': el => go('memo', { id: el.dataset.id }),
  'open-trick': el => go('trick', { id: el.dataset.id }),
  'open-ways': () => go('ways'),
  who: () => openSettings('people'),
  'open-ask': () => go('ask'),
  'open-spot': () => go('spot'),
  'open-news': () => go('news'),
  'open-mine': () => go('mine'),
  'open-pair': () => go('pair'),
  'open-about': () => go('about'),
  'open-riddle': () => go('riddle'),
  'open-riddles': () => go('riddles'),
  'open-road': () => go('road'),
  'open-know': () => go('know'),
  'open-tables': () => go('tables'),
  'open-jump': () => go('jump'),
  'open-find': () => go('find'),
  'open-coach': () => go('coach'),
  'open-duels': () => go('duels'),
  'open-duel': el => { const D = Duel.find(el.dataset.id); go(D ? (D.mine ? 'duel' : 'duelIn') : 'duels', D && { c: D.c }); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  if (UI.modal) { if (UI.modal.acts[a] && UI.modal.el.contains(el)) UI.modal.acts[a](el, e); return; }
  const h = (UI.cur.acts && UI.cur.acts[a]) || Global[a];
  if (h) { if (el.blur) el.blur(); h(el, e); }
});
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (UI.modal) {
    if (UI.modal.onKey) { UI.modal.onKey(e); e.preventDefault(); return; }      // a lesson
    if (e.key === 'Escape') { closeModal(); e.preventDefault(); return; }
    if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter') UI.modal.join(); return; }     // typing the sync code
    if (e.key === 'Enter') closeModal();
    e.preventDefault(); return;
  }
  if (e.target && e.target.tagName === 'INPUT') {                                  // typing a name
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.target.blur(); if (TOUCH || e.key === 'Escape') return;
  }
  if (UI.cur.onKey) UI.cur.onKey(e);
  e.preventDefault();            // also stops the Mac "bonk" sound for unused keys
});
document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });

/* Shrink wide rows (long sums, number tiles, pyramids) so they always fit a narrow screen. */
function fitAll() {
  if (!UI.root) return;
  $$('.fit', UI.root).forEach(el => {
    el.style.zoom = '';
    const box = el.closest('.stage') || el.parentElement, room = box.clientWidth, need = el.offsetWidth;
    if (need > room) el.style.zoom = (room / need).toFixed(3);
  });
  const st = $('.stage', UI.root), el = st && $('.fit', st);       // short phones: not taller than the room either
  if (el) for (let i = 0; i < 6 && st.scrollHeight > st.clientHeight + 1; i++) {
    el.style.zoom = ((parseFloat(el.style.zoom) || 1) * Math.max(0.8, st.clientHeight / st.scrollHeight)).toFixed(3);
  }
}

/* ---------- polish: the numbers on end cards and on the Stats page count up ---------- */
/* a small thing that flies up and is gone: "+1" under the score, "4 in a row" over the question. It lives outside the screen that draws itself again and again */
function floatUp(html, x, y, cls = '', color = '') {
  if (Polish.still()) return;
  if (cls) document.querySelectorAll('.floatup.' + cls).forEach(e => e.remove());                 // never two of a kind on top of each other
  const f = document.createElement('div'); f.className = 'floatup ' + cls; f.innerHTML = html; f.style.left = x + 'px'; f.style.top = y + 'px'; if (color) f.style.setProperty('--acc', color);
  const out = () => f.remove(); f.addEventListener('animationend', out); setTimeout(out, 1500); document.body.appendChild(f);
}
const Polish = {
  still: () => !!window.__TEST__ || (!!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  /* only a plain whole number that stands first in its element, like 81 or 97<small>%</small> */
  count(el) {
    const t = el.firstChild; if (!t || t.nodeType !== 3 || !/^(\d{1,6}|\d{1,3}(,\d{3})+)$/.test(t.nodeValue)) return;
    const was = t.nodeValue, n = +was.replace(/,/g, ''), show = v => was.includes(',') ? v.toLocaleString('en-US') : String(v), ms = Math.min(950, 380 + n * 9), t0 = performance.now(); if (n < 4) return;
    const step = now => { const k = Math.min(1, Math.max(0, now - t0) / ms); if (k < 1 && el.isConnected) { t.nodeValue = show(Math.round(n * (1 - (1 - k) ** 3))); requestAnimationFrame(step); } else t.nodeValue = was; };
    t.nodeValue = '0'; requestAnimationFrame(step);
  },
  scan(root) { if (root.querySelectorAll) root.querySelectorAll('.res-score b, .res-stats b, .tiles .stile b, .rt-n b').forEach(el => this.count(el)); },
  watch() {
    if (this.still() || !window.MutationObserver) return;
    new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.classList.contains('page') || n.classList.contains('res-card') || n.classList.contains('play') || (n.firstElementChild && n.firstElementChild.classList.contains('res-card')))) this.scan(n); }).observe(UI.root, { childList: true, subtree: true });
  },
};

window.addEventListener('DOMContentLoaded', () => {
  if (window.__NATIVE__) document.documentElement.classList.add('native');
  if (TOUCH) document.documentElement.classList.add('touch');
  document.addEventListener('touchstart', () => {}, { passive: true });           // lets buttons show their pressed look on phones
  document.addEventListener('gesturestart', e => e.preventDefault());             // no pinch zoom
  document.addEventListener('touchend', () => Sfx.unlock(), { passive: true });
  document.addEventListener('click', () => Sfx.unlock());
  if (window.__TEST__) document.documentElement.classList.add('test');     // quiet test mode: no motion, no sound
  UI.root = $('#app'); Polish.watch();
  if (!TOUCH && !Polish.still()) document.addEventListener('pointermove', e => {             // a soft light under the mouse on the cards
    const c = e.pointerType === 'mouse' && e.target.closest ? e.target.closest('.gcard, .tcard, .wcard, .lcard, .doors button') : null; if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', Math.round(e.clientX - r.left) + 'px'); c.style.setProperty('--my', Math.round(e.clientY - r.top) + 'px');
  }, { passive: true });
  Store.load();
  Pace.trim();
  Badges.settle();                                                                 // badges from earlier days do not pop up again
  const away = () => { if (!window.__TEST__ && UI.cur && UI.cur.freeze) UI.cur.freeze(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
  window.addEventListener('blur', away);
  if (TOUCH && window.matchMedia) window.matchMedia('(orientation: landscape) and (max-height: 500px)').addEventListener('change', e => { if (e.matches) away(); });      // "turn your phone upright" covers the game
  let day = dayKey();
  const newDay = () => { if (document.hidden || UI.modal || dayKey() === day) return; day = dayKey(); Sync.refresh(); };      // the app stayed open over night
  document.addEventListener('visibilitychange', newDay); window.addEventListener('focus', newDay); setInterval(newDay, 60000);
  UI.root.addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', UI.root.scrollTop > 6), { passive: true });
  if (navigator.standalone) {                                                      // the iPhone app: is the page shorter than the screen? (style.css, bug 301108)
    let t = 0; const root = document.documentElement;
    const look = () => { const top = parseFloat(getComputedStyle(root).getPropertyValue('--sat')) || 0, gap = screen.height - window.innerHeight; root.classList.toggle('short', top > 0 && gap > 20 && gap < 130 && window.innerHeight > window.innerWidth); };
    const soon = ms => { clearTimeout(t); t = setTimeout(look, ms); };
    soon(1300); window.addEventListener('resize', () => soon(400)); document.addEventListener('visibilitychange', () => soon(700));
  }
  new MutationObserver(fitAll).observe(UI.root, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', fitAll);
  Look.apply();
  Duel.tidy();
  if (!openDuelLink(location.hash)) go(!Store.data.totals.rounds && !Store.data.sync && !Store.data.settings.met ? 'welcome' : 'home');
  window.addEventListener('hashchange', () => openDuelLink(location.hash));       // a second link while the app is open
  setTimeout(() => Duel.check(true), 900);                                          // did a friend play?
  const look = () => { if (!document.hidden) Duel.check(); };
  document.addEventListener('visibilitychange', look); window.addEventListener('focus', look); window.addEventListener('online', look); setInterval(look, 60000);
  Sync.kick(600);                                                                  // get what the other devices did
  // as a Home Screen app on a phone: keep a copy of the files so it also opens with no internet
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
});
