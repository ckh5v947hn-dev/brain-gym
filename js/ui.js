'use strict';
/* All screens: home, level map, play, results, stats, settings. */

const UI = { root: null, cur: {}, modal: null };
const Screens = {};

function go(name, arg) {
  if (UI.cur && UI.cur.dispose) { try { UI.cur.dispose(); } catch (e) { /* ignore */ } }
  closeModal(true);
  UI.root.innerHTML = '';
  UI.cur = Screens[name](arg) || {};
  UI.cur.name = name; UI.cur.arg = arg;
  UI.root.scrollTop = 0;
}

/* ---------- small pieces ---------- */
const diffOf = id => DIFFS.find(d => d.id === id);
const starRow = (n, size = 14) => [1, 2, 3].map(i => `<span class="s ${i <= n ? 'on' : ''}">${icon('star', size, true)}</span>`).join('');
const kbd = t => `<kbd>${t}</kbd>`;

const topbar = active => `
<header class="top">
  <button class="brand" data-act="nav-home">${LOGO}<span>Brain Gym</span></button>
  <nav class="nav">
    <button class="${active === 'home' ? 'on' : ''}" data-act="nav-home">${icon('home', 17)}<span>Home</span></button>
    <button class="${active === 'stats' ? 'on' : ''}" data-act="nav-stats">${icon('chart', 17)}<span>Stats</span></button>
  </nav>
  <div class="top-r">
    <div class="chip flame" title="Days in a row">${icon('flame', 17)} <b>${Store.streak()}</b></div>
    <div class="chip star" title="Stars collected">${icon('star', 16, true)} <b>${Store.stars()}</b></div>
    <button class="ibtn" data-act="settings" title="Settings">${icon('sliders', 19)}</button>
  </div>
</header>`;

const ring = (frac, label) => {
  const r = 34, c = 2 * Math.PI * r, f = clamp(frac, 0, 1);
  return `<div class="ring"><svg width="88" height="88" viewBox="0 0 88 88"><circle cx="44" cy="44" r="${r}" class="ring-bg"/><circle cx="44" cy="44" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" transform="rotate(-90 44 44)"/></svg><div class="ring-l">${label}</div></div>`;
};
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
Screens.home = () => {
  const next = Store.nextLevel(), D = diffOf(next.diff), Lv = LEVELS[next.diff][next.idx];
  const today = Store.today(), left = Math.max(0, DAILY_GOAL - today), rank = Store.rank(), stars = Store.stars();
  UI.root.innerHTML = `<div class="page">${topbar('home')}
    <section class="hero" style="--acc:${D.color}">
      <div class="hero-l">
        <div class="eyebrow">${stars || Store.data.totals.rounds ? 'Keep going' : 'Start here'}</div>
        <h1>${D.name} <span>·</span> Level ${next.idx + 1}</h1>
        <p>${Lv.t}</p>
        <button class="btn primary big" data-act="continue">${icon('play', 16, true)} Play ${kbd('Enter')}</button>
      </div>
      <div class="hero-r">
        ${ring(today / DAILY_GOAL, `<b>${Math.min(today, DAILY_GOAL)}</b><small>/${DAILY_GOAL}</small>`)}
        <div class="hero-goal">
          <b>Today's goal</b>
          <span>${left ? `${left} more round${left === 1 ? '' : 's'} to go` : 'Done for today. Nice work!'}</span>
          ${weekDots()}
        </div>
      </div>
    </section>

    <h2 class="sec">Mental math <small>100 levels · do them in your head</small></h2>
    <div class="diffs">${DIFFS.map(d => {
      const p = Store.passedOf(d.id), s = Store.starsOf(d.id);
      return `<button class="dcard" data-act="open-diff" data-id="${d.id}" style="--acc:${d.color}">
        <div class="dcard-top"><span class="dname">${d.name}</span><span class="deg">${d.eg}</span></div>
        <div class="dnum"><b>${p}</b><span>/ 25 levels</span></div>
        <div class="dbar"><i style="width:${p * 4}%"></i></div>
        <div class="dstars">${icon('star', 13, true)} ${s} <span>/ 75</span></div>
      </button>`;
    }).join('')}</div>

    <h2 class="sec">Mind games <small>each one in 4 difficulties</small></h2>
    <div class="games">${GAMES.map(g => {
      const best = Math.max(0, ...Store.game(g.id).best);
      return `<button class="gcard" data-act="open-game" data-id="${g.id}" style="--acc:${g.color}">
        <div class="gicon">${icon(g.icon, 24)}</div>
        <div class="gtxt"><div class="gname">${g.name}</div><div class="gtag">${g.tag}</div></div>
        <div class="gbest">${best ? `Best <b>${best}</b>` : 'New'}</div>
        <p>${g.blurb}</p>
      </button>`;
    }).join('')}</div>

    <footer class="foot">Rank: <b>${rank.name}</b>${rank.next ? ` · ${rank.next.at - stars} more star${rank.next.at - stars === 1 ? '' : 's'} to become <b>${rank.next.name}</b>` : ' · the top rank'}</footer>
  </div>`;
  return {
    acts: { continue: () => go('level', next) },
    onKey: e => { if (e.key === 'Enter') { go('level', next); return true; } return false; },
  };
};

/* ---------- level map ---------- */
Screens.map = diff => {
  const D = diffOf(diff), lv = LEVELS[diff];
  const firstOpen = lv.findIndex((_, i) => Store.levelStars(diff, i) === 0);
  UI.root.innerHTML = `<div class="page" style="--acc:${D.color}">${topbar('')}
    <div class="map-head">
      <button class="btn ghost sm" data-act="nav-home">${icon('left', 16)} Home</button>
      <div class="map-title"><h1>${D.name}</h1><span>${Store.passedOf(diff)} / 25 levels · ${icon('star', 13, true)} ${Store.starsOf(diff)} / 75</span></div>
      <div class="seg small">${DIFFS.map(d => `<button class="${d.id === diff ? 'on' : ''}" data-act="open-diff" data-id="${d.id}" style="--acc:${d.color}">${d.name}</button>`).join('')}</div>
    </div>
    <div class="map-grid">${lv.map((l, i) => {
      const st = Store.levelStars(diff, i), open = Store.unlocked(diff, i);
      const cls = [!open ? 'locked' : st ? 'done' : '', i === firstOpen && open ? 'cur' : '', l.cp ? 'cp' : '', l.final ? 'final' : ''].join(' ');
      return `<button class="tile ${cls}" ${open ? `data-act="play-level" data-i="${i}"` : 'disabled'}>
        <span class="tnum">${l.final ? icon('trophy', 15) : l.cp ? icon('flag', 14) : ''}${i + 1}</span>
        <span class="tname">${l.t}</span>
        <span class="tstars">${open ? starRow(st, 14) : icon('lock', 15)}</span>
      </button>`;
    }).join('')}</div>
    <p class="map-note">Pass a level with 7 of 10 right to open the next one. ${icon('star', 12, true)}${icon('star', 12, true)}${icon('star', 12, true)} = all 10 right, and fast.</p>
  </div>`;
  return {
    acts: { 'play-level': el => go('level', { diff, idx: +el.dataset.i }) },
    onKey: e => {
      if (e.key === 'Escape') { go('home'); return true; }
      if (e.key === 'Enter' && firstOpen >= 0 && Store.unlocked(diff, firstOpen)) { go('level', { diff, idx: firstOpen }); return true; }
      return false;
    },
  };
};

/* ---------- the play screen shell (used by levels and games) ---------- */
function makePad(host, o = {}) {
  host.innerHTML = `${o.raw ? '' : `<div class="ans empty" id="ans"><span class="pre"></span><span class="val" data-ph="?"></span><span class="caret"></span><span class="suf"></span></div><div class="ans-note" id="ansNote"></div>`}
    <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map(k => `<button class="key ${k === '.' && o.dot === false ? 'off' : ''}" data-k="${k}" tabindex="-1">${k === 'back' ? icon('back', 21) : k}</button>`).join('')}<button class="key enter" data-k="enter" tabindex="-1">${icon('enter', 20)}</button></div>`;
  const ans = $('#ans', host), val = ans && $('.val', ans), note = $('#ansNote', host);
  const P = { value: '', locked: false, max: o.max || 8, onInput: null, onEnter: null, onKey: null };
  const render = () => { if (!ans) return; val.textContent = P.value; ans.classList.toggle('empty', P.value === ''); };
  P.clear = () => { P.value = ''; render(); };
  P.lock = b => { P.locked = b; host.classList.toggle('locked', b); };
  P.mark = k => { if (ans) { ans.classList.remove('ok', 'bad'); if (k) ans.classList.add(k); } };
  P.shake = () => { if (!ans) return; ans.classList.remove('shake'); void ans.offsetWidth; ans.classList.add('shake'); };
  P.affix = (pre, suf) => { if (!ans) return; $('.pre', ans).textContent = pre || ''; $('.suf', ans).textContent = suf || ''; };
  P.placeholder = t => { if (val) val.dataset.ph = t; };
  P.note = html => { if (note) note.innerHTML = html || ''; };
  P.press = k => {
    if (P.locked) return;
    if (o.raw) { if (P.onKey) P.onKey(k); return; }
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
  let lastTouch = 0;
  host.onpointerdown = e => {
    if (e.pointerType === 'mouse') return;
    const b = e.target.closest('.key'); if (!b) return;
    lastTouch = performance.now(); P.press(b.dataset.k);
  };
  host.onclick = e => { if (performance.now() - lastTouch < 700) return; const b = e.target.closest('.key'); if (b) P.press(b.dataset.k); };
  return P;
}

function makeSession({ title, sub, color, onQuit }) {
  UI.root.innerHTML = `<div class="play" style="--acc:${color}">
    <header class="ptop">
      <button class="ibtn" data-act="quit" title="Quit (Esc)">${icon('x', 20)}</button>
      <div class="ptitle"><b>${title}</b><span>${sub || ''}</span></div>
      <div class="hud" id="hud"></div>
    </header>
    <div class="pbar" id="pbar"></div>
    <main class="stage" id="stage"></main>
    <footer class="pfoot" id="pfoot"></footer>
  </div>`;
  const timers = new Set(), ivals = new Set(), hs = {};
  const S = {
    alive: true, stage: $('#stage'), foot: $('#pfoot'), bar: $('#pbar'), acts: {}, keys: null, padObj: null,
    later(fn, ms) { const id = setTimeout(() => { timers.delete(id); if (S.alive) fn(); }, ms); timers.add(id); return id; },
    every(fn, ms) { const id = setInterval(() => { if (S.alive) fn(); }, ms); ivals.add(id); return id; },
    hud(o) {
      Object.assign(hs, o);
      const out = [];
      if (hs.text) out.push(`<span class="hchip">${hs.text}</span>`);
      if (hs.lives !== undefined) out.push(`<span class="hchip lives">${[0, 1, 2].map(i => `<i class="${i < hs.lives ? 'on' : ''}">${icon('heart', 15, true)}</i>`).join('')}</span>`);
      if (hs.time !== undefined) out.push(`<span class="hchip time ${hs.low ? 'low' : ''}">${icon('clock', 15)} <b>${hs.time}</b></span>`);
      if (hs.score !== undefined) out.push(`<span class="hchip score"><b>${hs.score}</b> ${hs.label || ''}</span>`);
      $('#hud').innerHTML = out.join('');
    },
    pad(opts) { S.padObj = makePad(S.foot, opts); return S.padObj; },
    countdown(secs, onEnd) {
      let end = performance.now() + secs * 1000, done = false, last = -1;
      S.bar.className = 'pbar timer'; S.bar.innerHTML = '<i></i>';
      const fill = $('i', S.bar);
      const tick = () => {
        if (done) return;
        const left = Math.max(0, (end - performance.now()) / 1000), sec = Math.ceil(left);
        fill.style.width = Math.min(100, left / secs * 100) + '%';
        if (sec !== last) { last = sec; S.hud({ time: fmtTime(sec), low: sec <= 10 }); if (sec <= 5 && sec > 0) sfx('tick'); }
        if (left <= 0) { done = true; onEnd(); }
      };
      S.every(tick, 100); tick();
      return {
        add(s) { end += s * 1000; fill.classList.add('hit'); S.later(() => fill.classList.remove('hit'), 350); tick(); },
        left: () => Math.max(0, (end - performance.now()) / 1000),
        stop() { done = true; },
      };
    },
    dispose() { S.alive = false; timers.forEach(clearTimeout); ivals.forEach(clearInterval); },
    onKey(e) {
      if (e.key === 'Escape') { onQuit(); return true; }
      if (S.keys && S.keys(e)) return true;
      if (S.padObj && S.padObj.handleKey(e)) return true;
      return false;
    },
  };
  S.acts.quit = () => onQuit();
  return S;
}

/* ---------- playing a math level ---------- */
Screens.level = ({ diff, idx }) => {
  const D = diffOf(diff), Lv = LEVELS[diff][idx], NQ = QUESTIONS_PER_LEVEL;
  const par = (Lv.par || D.par) * NQ;
  const S = makeSession({ title: `${D.name} · <i class="lvw">Level </i>${idx + 1}`, sub: Lv.t, color: D.color, onQuit: () => go('map', diff) });
  let qs = null, i = 0, correct = 0, elapsed = 0, t0 = 0, running = false, pad = null;
  const wrong = [];
  const time = () => elapsed + (running ? (performance.now() - t0) / 1000 : 0);

  const ask = () => {
    const q = qs[i];
    S.stage.innerHTML = qHTML(q);
    pad.clear(); pad.mark(null); pad.note(''); pad.affix(q.pre, q.suf); pad.lock(false);
    S.hud({ text: `${i + 1} / ${NQ}` });
    $$('i', S.bar)[i].className = 'cur';
    t0 = performance.now(); running = true;
  };
  const finish = () => {
    const st = correct >= NQ && elapsed <= par ? 3 : correct >= 9 ? 2 : correct >= 7 ? 1 : 0;
    const r = Store.finishLevel(diff, idx, st, elapsed, correct);
    go('levelResult', { diff, idx, stars: st, correct, time: elapsed, par, wrong, before: r.before });
  };
  const submit = v => {
    if (v === '' || v === '.') return;
    const q = qs[i];
    elapsed += (performance.now() - t0) / 1000; running = false;
    const ok = sameNum(v, q.a);
    pad.lock(true); pad.mark(ok ? 'ok' : 'bad');
    $$('i', S.bar)[i].className = ok ? 'ok' : 'bad';
    if (ok) { correct++; sfx('ok'); }
    else { sfx('bad'); pad.shake(); pad.note(`Right answer: <b>${fmtAns(q)}</b>`); wrong.push({ q, v }); }
    S.later(() => { i++; if (i < NQ) ask(); else finish(); }, ok ? 380 : 1600);
  };
  const begin = () => {
    if (qs) return;
    qs = makeSet(Lv.g, NQ);
    S.bar.className = 'pbar segs'; S.bar.innerHTML = Array.from({ length: NQ }, () => '<i></i>').join('');
    pad = S.pad({ max: 8 }); pad.onEnter = submit;
    S.hud({ time: '0:00' });
    S.every(() => S.hud({ time: fmtTime(Math.floor(time())) }), 250);
    ask();
  };
  const best = Store.levelStars(diff, idx);
  S.stage.innerHTML = `<div class="intro">
    <div class="intro-badge">${Lv.final ? icon('trophy', 15) : Lv.cp ? icon('flag', 14) : ''} ${D.name} · Level ${idx + 1} of 25</div>
    <h2>${Lv.t}</h2>
    <div class="intro-eg">10 questions like <b>${Lv.g().t}</b></div>
    <div class="rules">
      <div><span class="stars">${starRow(1, 16)}</span><span>7 right</span></div>
      <div><span class="stars">${starRow(2, 16)}</span><span>9 right</span></div>
      <div><span class="stars">${starRow(3, 16)}</span><span>all 10 right in under ${fmtTime(par)}</span></div>
    </div>
    <button class="btn primary big" data-act="start">Start ${kbd('Enter')}</button>
    <div class="intro-best">${best ? `Your best here: <span class="stars">${starRow(best, 14)}</span>` : tx('Type the answer, then press Enter.', 'Type the answer, then tap ↵')}</div>
  </div>`;
  S.acts.start = begin;
  return {
    acts: S.acts, dispose: S.dispose,
    onKey: e => { if (!qs && e.key === 'Enter') { begin(); return true; } return S.onKey(e); },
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
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${D.color}">
    <div class="res-card ${passed ? 'pass' : 'fail'}">
      <div class="res-sub">${D.name} · Level ${r.idx + 1} · ${Lv.t}</div>
      <div class="bigstars">${[1, 2, 3].map(n => `<span class="${n <= r.stars ? 'on' : ''}" style="animation-delay:${150 + n * 190}ms">${icon('star', 62, true)}</span>`).join('')}</div>
      <h1>${title}</h1>
      <div class="res-stats">
        <div><b>${r.correct}<small>/10</small></b><span>right</span></div>
        <div><b>${fmtTime(r.time)}</b><span>your time</span></div>
        <div><b>${fmtTime(r.par)}</b><span>3-star time</span></div>
      </div>
      <p class="res-tip">${tip}</p>
      ${r.wrong.length ? `<div class="mistakes"><h3>Look at these again</h3>${r.wrong.map(w => `<div class="mis"><span class="mq">${w.q.t}</span><span class="ma">${fmtAns(w.q)}</span><span class="my">you: ${w.v}</span></div>`).join('')}</div>` : ''}
      <div class="res-btns">
        <button class="btn primary big" data-act="${pAct}">${primary} ${kbd('Enter')}</button>
        ${passed ? `<button class="btn ghost" data-act="retry">${icon('undo', 16)} Play again</button>` : ''}
        ${pAct !== 'levels' ? `<button class="btn ghost" data-act="levels">All levels</button>` : ''}
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(passed ? 'win' : 'lose'), 250);
  const acts = {
    retry: () => go('level', { diff: r.diff, idx: r.idx }),
    next: () => go('level', { diff: r.diff, idx: r.idx + 1 }),
    nextdiff: () => go('map', nextD.id),
    levels: () => go('map', r.diff),
  };
  return {
    acts,
    onKey: e => {
      if (e.key === 'Enter') { acts[pAct](); return true; }
      if (e.key === 'Escape') { acts.levels(); return true; }
      return false;
    },
  };
};

/* ---------- mind games ---------- */
Screens.game = id => {
  const G = GAMES.find(g => g.id === id), st = Store.game(id);
  let d = clamp(st.d || 0, 0, 3);
  const draw = () => {
    const best = st.best[d] || 0;
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
      <div class="gintro">
        <button class="btn ghost sm gback" data-act="nav-home">${icon('left', 16)} Home</button>
        <div class="gicon big">${icon(G.icon, 40)}</div>
        <h1>${G.name}</h1>
        <p class="gblurb">${G.blurb}</p>
        <ul class="how">${G.how.map(h => `<li>${h}</li>`).join('')}</ul>
        <div class="seg">${DIFFS.map((x, i) => `<button class="${i === d ? 'on' : ''}" data-act="set-d" data-d="${i}" style="--acc:${x.color}">${x.name}</button>`).join('')}</div>
        <div class="seg-note">${G.modes[d]}</div>
        <button class="btn primary big" data-act="start">${icon('play', 16, true)} Play ${kbd('Enter')}</button>
        <div class="best-line">${best ? `Your best on ${DIFFS[d].name}: <b>${best} ${G.unit}</b>` : `No score on ${DIFFS[d].name} yet`}</div>
      </div>
    </div>`;
  };
  draw();
  const start = () => { st.d = d; Store.save(); go('gamePlay', { id, d }); };
  return {
    acts: { 'set-d': el => { d = +el.dataset.d; sfx('key'); draw(); }, start },
    onKey: e => {
      if (e.key === 'Enter') { start(); return true; }
      if (e.key === 'Escape') { go('home'); return true; }
      if (e.key === 'ArrowRight' && d < 3) { d++; draw(); return true; }
      if (e.key === 'ArrowLeft' && d > 0) { d--; draw(); return true; }
      return false;
    },
  };
};

Screens.gamePlay = ({ id, d }) => {
  const G = GAMES.find(g => g.id === id), t0 = performance.now();
  const S = makeSession({ title: G.name, sub: DIFFS[d].name, color: G.color, onQuit: () => go('game', id) });
  S.d = d;
  S.end = res => {
    if (!S.alive) return;
    const r = Store.finishGame(id, d, res.score, res.answered, res.correct, (performance.now() - t0) / 1000);
    go('gameResult', { id, d, score: res.score, stats: res.stats || [], before: r.before, isBest: r.isBest });
  };
  G.start(S);
  return { acts: S.acts, dispose: S.dispose, onKey: S.onKey };
};

Screens.gameResult = r => {
  const G = GAMES.find(g => g.id === r.id);
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="res-card pass">
      <div class="res-sub">${G.name} · ${DIFFS[r.d].name}</div>
      <div class="gicon big">${icon(G.icon, 40)}</div>
      ${r.isBest ? `<div class="newbest">${icon('trophy', 15)} New best!</div>` : ''}
      <div class="res-score"><b>${r.score}</b><span>${G.unit}</span></div>
      <div class="res-stats">
        ${r.stats.map(s => `<div><b>${s[1]}</b><span>${s[0]}</span></div>`).join('')}
        <div><b>${Math.max(r.before, r.score)}</b><span>best</span></div>
      </div>
      <div class="res-btns">
        <button class="btn primary big" data-act="again">Play again ${kbd('Enter')}</button>
        <button class="btn ghost" data-act="pick">Change difficulty</button>
        <button class="btn ghost" data-act="nav-home">Home</button>
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(r.isBest ? 'win' : 'star'), 200);
  const acts = { again: () => go('gamePlay', { id: r.id, d: r.d }), pick: () => go('game', r.id) };
  return {
    acts,
    onKey: e => {
      if (e.key === 'Enter') { acts.again(); return true; }
      if (e.key === 'Escape') { go('home'); return true; }
      return false;
    },
  };
};

/* ---------- stats ---------- */
Screens.stats = () => {
  const s = Store.data, t = s.totals;
  const acc = t.answered ? Math.round(t.correct / t.answered * 100) : 0;
  const mins = Math.round(t.seconds / 60), timeTxt = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  const cells = [], d = new Date(); d.setDate(d.getDate() - 34);
  for (let i = 0; i < 35; i++) {
    const n = s.days[dayKey(d)] || 0, lv = n === 0 ? 0 : n < 3 ? 1 : n < DAILY_GOAL ? 2 : 3;
    cells.push(`<i class="a${lv} ${i === 34 ? 'today' : ''}" title="${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${n} round${n === 1 ? '' : 's'}"></i>`);
    d.setDate(d.getDate() + 1);
  }
  const tile = (ic, v, l, c) => `<div class="stile" style="--acc:${c}"><div class="sic">${icon(ic, 20, ic === 'star')}</div><b>${v}</b><span>${l}</span></div>`;
  UI.root.innerHTML = `<div class="page">${topbar('stats')}
    <h2 class="sec first">Your numbers</h2>
    <div class="tiles">
      ${tile('flame', Store.streak(), 'day streak', '#ff8a4d')}
      ${tile('trophy', s.bestStreak, 'best streak', '#ffb84d')}
      ${tile('star', `${Store.stars()}<small>/300</small>`, 'stars', '#ffd166')}
      ${tile('check', t.answered, 'questions', '#3ddc97')}
      ${tile('target', acc + '<small>%</small>', 'right', '#4da3ff')}
      ${tile('clock', timeTxt, 'trained', '#8f7bff')}
    </div>
    <div class="two">
      <div class="panel">
        <h3>Last 5 weeks</h3>
        <div class="act-grid">${cells.join('')}</div>
        <div class="act-key"><span>less</span><i class="a0"></i><i class="a1"></i><i class="a2"></i><i class="a3"></i><span>more</span></div>
      </div>
      <div class="panel">
        <h3>Math levels</h3>
        ${DIFFS.map(x => `<button class="lvrow" data-act="open-diff" data-id="${x.id}" style="--acc:${x.color}">
          <span class="lvname">${x.name}</span><span class="dbar"><i style="width:${Store.passedOf(x.id) * 4}%"></i></span>
          <span class="lvnum">${Store.passedOf(x.id)}/25</span><span class="lvstar">${icon('star', 12, true)} ${Store.starsOf(x.id)}</span></button>`).join('')}
      </div>
    </div>
    <div class="panel">
      <h3>Mind games · your best scores</h3>
      <div class="gtable">
        <div class="gt-row head"><span></span>${DIFFS.map(x => `<span style="color:${x.color}"><i class="w">${x.name}</i><i class="n">${{ medium: 'Med', extra: 'Extra' }[x.id] || x.name}</i></span>`).join('')}<span>Plays</span></div>
        ${GAMES.map(g => { const st = Store.game(g.id); return `<button class="gt-row" data-act="open-game" data-id="${g.id}" style="--acc:${g.color}">
          <span class="gt-name"><i class="gicon mini">${icon(g.icon, 15)}</i>${g.name}</span>${[0, 1, 2, 3].map(i => `<span>${st.best[i] || '<em>-</em>'}</span>`).join('')}<span>${st.plays}</span></button>`; }).join('')}
      </div>
    </div>
    <footer class="foot">Rank: <b>${Store.rank().name}</b></footer>
  </div>`;
  return { onKey: e => { if (e.key === 'Escape') { go('home'); return true; } return false; } };
};

/* ---------- settings ---------- */
function closeModal(silent) {
  if (!UI.modal) return;
  UI.modal.el.remove(); UI.modal = null;
  if (!silent && ['home', 'stats', 'map'].includes(UI.cur.name)) go(UI.cur.name, UI.cur.arg);
}
function openSettings() {
  if (UI.modal) return;
  const el = document.createElement('div');
  el.className = 'modal-bg';
  let armed = false, view = 'main', typed = '';
  const draw = () => {
    const s = Store.data.settings, c = Store.data.sync, on = Sync.on();
    el.classList.toggle('typing', view === 'join');
    if (view === 'main') {
      el.innerHTML = `<div class="modal">
      <h2>Settings</h2>
      <div class="row"><span>${icon('sound', 18)} Sounds</span><button class="switch ${s.sound ? 'on' : ''}" data-act="toggle" data-k="sound"><i></i></button></div>
      <div class="row"><span>${icon('unlock', 18)} Open all levels<small>Play any level without passing the one before</small></span><button class="switch ${s.unlockAll ? 'on' : ''}" data-act="toggle" data-k="unlockAll"><i></i></button></div>
      ${Sync.ready() ? `<div class="row"><span>${icon('sync', 18)} Sync devices<small id="syncline">${on ? Sync.line() : 'Same levels and scores on all your devices'}</small></span><button class="btn ghost sm" data-act="sync-view">${on ? 'Open' : 'Set up'}</button></div>` : ''}
      <div class="row"><span>${icon('reset', 18)} Reset progress<small>Deletes all stars, scores and streaks${on ? ' on all your devices' : ''}</small></span><button class="btn danger sm" data-act="reset">${armed ? tx('Sure? Click again', 'Sure? Tap again') : 'Reset'}</button></div>
      <button class="btn primary" data-act="close">Done</button>
    </div>`;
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
      reset: () => { if (!armed) { armed = true; draw(); return; } Store.reset(); armed = false; closeModal(); go('home'); },
      close: () => closeModal(),
      back: () => { view = 'main'; armed = false; draw(); },
      'sync-view': () => { view = 'sync'; draw(); },
      'sync-join-view': () => { view = 'join'; typed = ''; draw(); },
      'sync-new': () => { Sync.start(Sync.newCode()); view = 'sync'; draw(); },
      'sync-again': () => { Sync.start(Store.data.sync.code); view = 'sync'; draw(); },
      'sync-join': () => join(),
      'sync-now': () => Sync.kick(0),
      'sync-off': () => { Sync.stop(); view = 'main'; draw(); },
    },
    join,
    onSync: () => { const l = $('#syncline', el); if (l && Sync.on()) l.textContent = Sync.line(); },
  };
}

/* ---------- wiring ---------- */
const Global = {
  'nav-home': () => go('home'),
  'nav-stats': () => go('stats'),
  settings: () => openSettings(),
  'open-diff': el => go('map', el.dataset.id),
  'open-game': el => go('game', el.dataset.id),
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
    if (e.key === 'Escape') { closeModal(); e.preventDefault(); return; }
    if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter') UI.modal.join(); return; }     // typing the sync code
    if (e.key === 'Enter') closeModal();
    e.preventDefault(); return;
  }
  if (UI.cur.onKey) UI.cur.onKey(e);
  e.preventDefault();            // also stops the Mac "bonk" sound for unused keys
});
document.addEventListener('contextmenu', e => e.preventDefault());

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

window.addEventListener('DOMContentLoaded', () => {
  if (window.__NATIVE__) document.documentElement.classList.add('native');
  if (TOUCH) document.documentElement.classList.add('touch');
  document.addEventListener('touchstart', () => {}, { passive: true });           // lets buttons show their pressed look on phones
  document.addEventListener('gesturestart', e => e.preventDefault());             // no pinch zoom
  document.addEventListener('touchend', () => Sfx.unlock(), { passive: true });
  document.addEventListener('click', () => Sfx.unlock());
  if (window.__TEST__) document.documentElement.classList.add('test');     // quiet test mode: no motion, no sound
  UI.root = $('#app');
  Store.load();
  new MutationObserver(fitAll).observe(UI.root, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', fitAll);
  go('home');
  Sync.kick(600);                                                                  // get what the other devices did
  // as a Home Screen app on a phone: keep a copy of the files so it also opens with no internet
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
});
