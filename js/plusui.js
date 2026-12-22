'use strict';
/* The screens of plus.js: the times table map, jump ahead, how fast you are, find your games. */

/* ---------- the times table map ---------- */
const TT_SAY = ['Not asked yet', 'Wrong the last time', 'Right, but slow', 'You know it at once'];
/* the board. sel = the picked cell [a, b]; up = the sums that just turned green (then it is a small picture without buttons) */
function ttBoard({ sel, up } = {}) {
  const N = Array.from({ length: 11 }, (_, i) => i + 2), at = (a, b) => sel && ((sel[0] === a && sel[1] === b));
  const fresh = new Set((up || []).map(p => Tables.key(...p)));
  const cell = (a, b) => {
    const s = Tables.state(a, b), c = `s${s}${at(a, b) ? ' sel' : ''}${fresh.has(Tables.key(a, b)) ? ' new' : ''}`;
    return up ? `<i class="${c}"></i>` : `<button class="${c}" data-act="cell" data-a="${a}" data-b="${b}" tabindex="-1" aria-label="${a} × ${b}. ${TT_SAY[s]}" title="${a} × ${b}: ${TT_SAY[s].toLowerCase()}">${a * b}</button>`;
  };
  if (up) return `<div class="ttb mini" aria-hidden="true">${N.map(a => N.map(b => cell(a, b)).join('')).join('')}</div>`;
  return `<div class="ttb"><b class="x">×</b>${N.map(b => `<b class="${sel && sel[1] === b ? 'on' : ''}">${b}</b>`).join('')}${N.map(a => `<b class="${sel && sel[0] === a ? 'on' : ''}">${a}</b>${N.map(b => cell(a, b)).join('')}`).join('')}</div>`;
}
/* the card on the practice page */
const tablesCard = () => {
  const n = Tables.count(3), of = Tables.all.length, begun = Tables.count(0) < of;
  return `<button class="wcard tcardg" data-act="open-tables"><span class="wc-i">${icon('table', 24)}</span><span class="wc-t"><b>Times table map</b><small>See which sums you know at once. Train only the others.</small></span><span class="wc-r">${begun ? `<b>${n}/${of}</b>` : 'Start'} ${icon('right', 16)}</span></button>`;
};

Screens.tables = ({ back } = {}) => {
  let sel = null;
  const of = Tables.all.length, out = back || (() => go('practice'));
  const draw = () => {
    const [none, red, slow, green] = [0, 1, 2, 3].map(s => Tables.count(s)), weak = red + slow;
    /* what the button does now */
    const [say, sub] = none === of ? ['See what you know', `${Tables.N} quick sums in a round. After about four rounds the board is full.`]
      : green === of ? ['Check them again', 'All green! Sums can slip away, so check now and then.']
      : none ? ['Next round', `${none} ${none === 1 ? 'sum was' : 'sums were'} not asked yet${weak ? `, ${weak} need${weak === 1 ? 's' : ''} training` : ''}.`]
      : [weak === 1 ? 'Train the last one' : `Train these ${weak}`, 'Only what is not green yet.'];
    const info = () => {
      if (!sel) return `<p class="tt-hint">${icon('bulb', 17)} ${tx('Click', 'Tap')} a number to see how to remember it.</p>`;
      const [a, b] = sel, s = Tables.state(a, b), st = howOf({ t: `${a} × ${b}`, a: a * b, k: 'mul' }), tip = Tables.tip(a, b);
      return `<div class="tt-q"><b>${a} × ${b} = ${a * b}</b><span class="s${s}">${TT_SAY[s]}</span></div>${tip ? `<p class="tt-tip">${tip}</p>` : st ? stepsHTML(st) : ''}`;
    };
    const y = UI.root.scrollTop;
    UI.root.innerHTML = `<div class="page" style="--acc:#3ddc97">${topbar('')}
      <div class="sub-head tth"><button class="ibtn" data-act="back" title="Back (Esc)">${icon('left', 20)}</button><div><h1>Times table map</h1><span>Every big sum is made of these small ones.</span></div><div class="sub-r"><b>${green}</b> / ${of} green</div></div>
      <div class="tt">
        <div class="tt-l">${ttBoard({ sel })}</div>
        <div class="tt-r">
          <div class="tt-k">${[[3, 'Known at once', green], [2, 'Right, but slow', slow], [1, 'Wrong', red], [0, 'Not asked yet', none]].map(([s, t, n]) => `<div><i class="s${s}"></i><span>${t}</span><b>${n}</b></div>`).join('')}</div>
          <div class="tt-i ${sel ? 'on' : ''}">${info()}</div>
          <div class="tt-go"><button class="btn primary big" data-act="start">${icon('play', 16, true)} ${say} ${kbd('Enter')}</button><p>${sub}</p></div>
        </div>
      </div>
      <p class="map-note">Green = right in about 3 seconds. Times sums in the levels count too.</p>
    </div>`;
    UI.root.scrollTop = y;
  };
  draw();
  const start = () => go('drill', { kind: 'tables', back });
  const move = (da, db) => { sel = sel ? [clamp(sel[0] + da, 2, 12), clamp(sel[1] + db, 2, 12)] : [7, 8]; sfx('key'); draw(); };
  return {
    acts: { start, back: out, cell: el => { const a = +el.dataset.a, b = +el.dataset.b; sel = sel && sel[0] === a && sel[1] === b ? null : [a, b]; sfx('key'); draw(); } },
    onKey: e => {
      if (e.key === 'Enter') { start(); return true; }
      if (e.key === 'Escape') { out(); return true; }
      const m = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (m) { move(...m); return true; }
      return false;
    },
  };
};

/* ---------- jump ahead ---------- */
const lvName = x => `${DIFFS[x.d].name} · Level ${x.idx + 1}`;
/* at = a chapter the player picked on the level map */
Screens.jump = ({ at, back } = {}) => {
  const here = Jump.here(), l = Jump.list(here), out = back || (() => go('home'));
  if (at !== undefined && !l.some(x => x.at === at)) { l.push(Jump.to(at)); l.sort((a, b) => a.at - b.at); }
  if (!l.length) return Screens.map(DIFFS[Math.floor(here / 25)].id);              // nothing left to jump over
  let to = l.find(x => x.at === at) || Jump.first(l);
  const eg = x => LEVELS[DIFFS[x.d].id][x.idx].g().t, egs = l.map(eg);
  const draw = () => {
    const y = UI.root.scrollTop;
    UI.root.innerHTML = `<div class="page" style="--acc:${DIFFS[to.d].color}">${topbar('')}
      <div class="sub-head"><button class="ibtn" data-act="back" title="Back (Esc)">${icon('left', 20)}</button><div><h1>Jump ahead</h1><span>Skip the levels that are too easy for you. Where do you want to go?</span></div></div>
      <div class="jl">${l.map((x, i) => `<button class="${x === to ? 'on' : ''}" data-act="pick" data-i="${i}" style="--acc:${DIFFS[x.d].color}" aria-pressed="${x === to}">
        <span class="jl-n"><b>${lvName(x)}</b><small>${x.name}</small></span><span class="jl-e">like <b>${egs[i]}</b></span><span class="jl-s">skips ${x.skip}</span></button>`).join('')}</div>
      <div class="pgo jgo" style="--acc:${DIFFS[to.d].color}">
        <div class="pgo-eg"><b>${Jump.N} questions</b> from the levels in between. Get ${Jump.PASS} right and you are there.</div>
        <button class="btn primary big" data-act="start">${icon('play', 16, true)} Start ${kbd('Enter')}</button>
      </div>
      <p class="map-note">You lose nothing if it does not work. The levels you skip stay open.</p>
    </div>`;
    UI.root.scrollTop = y;
  };
  draw();
  const start = () => go('jumpPlay', { at: to.at, back });
  const step = k => { const x = l[l.indexOf(to) + k]; if (x) { to = x; sfx('key'); draw(); } };
  return {
    acts: { start, back: out, pick: el => { to = l[+el.dataset.i]; sfx('key'); draw(); } },
    onKey: e => {
      if (e.key === 'Enter') { start(); return true; }
      if (e.key === 'Escape') { out(); return true; }
      if (e.key === 'ArrowDown') { step(1); return true; }
      if (e.key === 'ArrowUp') { step(-1); return true; }
      return false;
    },
  };
};
Screens.jumpPlay = ({ at, back }) => {
  const to = Jump.to(at), S = makeSession({ title: 'Jump test', sub: `To ${lvName(to)}`, color: DIFFS[to.d].color, onQuit: () => go('jump', { at, back }) });
  runQuestions(S, Jump.set(to), {
    brief: true,
    onDone: r => {
      const ok = r.correct >= Jump.PASS;
      Store.finishDrill(r.log.length, r.correct, r.time, r.log);
      if (ok) Jump.open(to);
      go('jumpResult', { r, to, ok, back });
    },
  });
  return { acts: S.acts, dispose: S.dispose, freeze: S.freeze, onKey: S.onKey };
};
Screens.jumpResult = ({ r, to, ok, back }) => {
  const D = DIFFS[to.d], lv = Store.nextLevel(), near = !ok && Jump.list().filter(x => x.at < to.at).pop();
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${D.color}">
    <div class="res-card ${ok ? 'pass' : 'fail'}">
      <div class="res-sub">Jump test · ${lvName(to)}</div>
      <div class="gicon big">${icon('jump', 40)}</div>
      <h1>${ok ? 'You are there!' : 'Not yet'}</h1>
      <div class="res-stats">
        <div><b>${r.correct}<small>/${Jump.N}</small></b><span>right</span></div>
        <div><b>${fmtTime(r.time)}</b><span>your time</span></div>
        ${ok ? `<div><b>${to.skip}</b><span>levels skipped</span></div>` : `<div><b>${Jump.PASS}</b><span>needed</span></div>`}
      </div>
      <p class="res-tip">${ok ? `You go on with <b>${to.name}</b>. The levels before it stay open.` : near ? 'Try a shorter jump, or go on level by level.' : 'Go on level by level. You can try again any time.'}</p>
      ${mistakesHTML(r.wrong)}
      <div class="res-btns">
        <button class="btn primary big" data-act="play">Play ${diffOf(lv.diff).name} · Level ${lv.idx + 1} ${kbd('Enter')}</button>
        ${ok ? '<button class="btn ghost" data-act="further">Jump further</button>' : `<button class="btn ghost" data-act="again">Try again</button>${near ? '<button class="btn ghost" data-act="near">A shorter jump</button>' : ''}`}
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(ok ? 'win' : 'lose'), 200);
  if (ok) celebrate();
  badgeToasts();
  const acts = { play: () => go('level', lv), further: () => go('jump'), again: () => go('jumpPlay', { at: to.at, back }), near: () => go('jump', { at: near.at, back }) };
  return { acts, onKey: e => { if (e.key === 'Enter') { acts.play(); return true; } if (e.key === 'Escape') { go('map', ok ? D.id : lv.diff); return true; } return false; } };
};

/* ---------- how fast you are ---------- */
const sec1 = s => s.toFixed(1) + ' s';
/* seconds for one sum, from the first time to now */
function paceChart(line) {
  const W = window.innerWidth < 700 ? 340 : 860, H = 190, L = W < 400 ? 30 : 44, B = 30, T = 26, top = Math.max(...line.map(p => p.s)) * 1.12, step = [0.5, 1, 2, 5, 10, 20, 30].find(v => top / v <= 3.5) || 40;
  const px = i => L + 16 + i * (W - L - 50) / (line.length - 1), py = s => H - B - s / top * (H - B - T), last = line.length - 1;
  const ticks = []; for (let v = 0; v <= top; v += step) ticks.push(v);
  return `<svg class="schart pchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="From ${sec1(line[0].s)} to ${sec1(line[last].s)}">
    ${ticks.map(v => `<line x1="${L}" y1="${py(v)}" x2="${W - 10}" y2="${py(v)}"/><text class="t" x="${L - 10}" y="${py(v) + 4}">${v}</text>`).join('')}
    <polyline points="${line.map((p, i) => px(i) + ',' + py(p.s)).join(' ')}"/>
    ${line.map((p, i) => `<g><circle class="hit" cx="${px(i)}" cy="${py(p.s)}" r="16"/><circle cx="${px(i)}" cy="${py(p.s)}" r="${i === last ? 6 : 4.5}"/><title>${Pace.date(p.day)}: ${sec1(p.s)}, ${p.n} sums</title></g>`).join('')}
    ${[0, last].map(i => `<text class="v" x="${px(i)}" y="${py(line[i].s) - 13}">${line[i].s.toFixed(1)}</text><text x="${px(i)}" y="${H - 8}">${Pace.date(line[i].day)}</text>`).join('')}</svg>`;
}
/* the part of the numbers page. id = the kind that is shown big */
function pacePanel(id) {
  const l = Pace.all(), x = l.find(p => p.id === id) || l[0], many = x && x.line.length > 1;
  const row = p => `<button class="pcrow ${p === x ? 'on' : ''}" data-act="pace" data-id="${p.id}"><span class="pc-n"><b>${p.name}</b><small>${p.eg}</small></span><span class="pc-v">${p.line.length > 1 ? `<s>${sec1(p.from.s)}</s> ${icon('right', 13)} ` : ''}<b class="${p.less >= 0.03 ? 'up' : ''}">${sec1(p.to.s)}</b></span></button>`;
  return `<div class="panel" id="pace"><h3>How fast you are <small>seconds for one sum</small></h3>
    ${!x ? `<p class="wk-l">Play a few rounds. Then you see here how long you need for each kind of sum, and how that gets better.</p>`
    : `<p class="pc-h">${many ? `${x.name} took you <b>${sec1(x.from.s)}</b> on ${Pace.date(x.from.day)}. Now: <b class="${x.less >= 0.03 ? 'up' : ''}">${sec1(x.to.s)}</b>` : `${x.name}: <b>${sec1(x.to.s)}</b> for one sum. Play on another day, and you see here if you got faster.`}</p>
    ${many ? paceChart(x.line) : ''}
    ${l.length > 1 ? `<div class="pcrows">${l.map(row).join('')}</div>` : ''}`}
  </div>`;
}
/* one line at the end of the workout, when there is good news */
const paceLine = () => { const x = Pace.best(); return x ? `<div class="newbest pcl">${icon('trend', 15)} ${x.name}: ${sec1(x.from.s)} ${icon('right', 12)} ${sec1(x.to.s)}</div>` : ''; };

/* ---------- find your games ---------- */
const outButton = id => `<button class="gfav gout ${isOut(id) ? 'on' : ''}" data-act="out" aria-pressed="${isOut(id)}" aria-label="Not for me" title="${isOut(id) ? 'You said: not for me. Press to bring it back.' : 'Not for me. It moves to the end of your games.'}">${icon('down', 18)}</button>`;
const sayOut = id => {
  flipOut(id); sfx('key');
  toast(`<span class="bic">${icon(isOut(id) ? 'down' : 'check', 18)}</span><span><small>${gameOf(id).name}</small><b>${isOut(id) ? 'Moved to the end of your games' : 'Back in your games'}</b></span>`, gameOf(id).color);
};
const gameOf = id => GAMES.find(g => g.id === id);
/* the card on the games page */
const findCard = () => `<button class="wcard fcard" data-act="open-find"><span class="wc-i">${icon('up', 24)}</span><span class="wc-t"><b>Find your games</b><small>Play ${Find.N} games for ${Find.SECS} seconds each. Say which ones you like.</small></span><span class="wc-r">Start ${icon('right', 16)}</span></button>`;

Screens.find = () => {
  const n = Math.min(Find.N, Find.left().length), start = () => n ? go('findTry', { ids: Find.pick(), at: 0, up: [], down: [], played: 0 }) : go('games');
  UI.root.innerHTML = `<div class="page narrow" style="--acc:#ff6fb1">
    <div class="gintro">
      <button class="btn ghost sm gback" data-act="nav-games">${icon('left', 16)} Games</button>
      <div class="gicon big">${icon('up', 40)}</div>
      <h1>Find your games</h1>
      <p class="gblurb">${n ? `${n} game${n === 1 ? '' : 's'}, ${Find.SECS} seconds each. Then you say if you like ${n === 1 ? 'it' : 'them'}.` : `You looked at all ${GAMES.length} games.`}</p>
      ${n ? `<ul class="how"><li>Thumbs up: it stands first in your games.</li><li>Thumbs down: it moves to the end, out of your way.</li><li>You can change your mind any time.</li></ul>` : ''}<div class="sp"></div>
      <button class="btn primary big" data-act="start">${n ? `${icon('play', 16, true)} Start` : 'All games'} ${kbd('Enter')}</button>
    </div>
  </div>`;
  return { acts: { start }, onKey: e => { if (e.key === 'Enter') { start(); return true; } if (e.key === 'Escape') { go('games'); return true; } return false; } };
};
/* F = { ids: the games of this round, at, up: [], down: [], played: how many were really played } */
const findDots = F => `<div class="fdots" aria-label="Game ${F.at + 1} of ${F.ids.length}">${F.ids.map((id, i) => `<i class="${i === F.at ? 'now' : F.up.includes(id) ? 'up' : i < F.at ? 'was' : ''}"></i>`).join('')}</div>`;
const findNext = F => { if (F.at + 1 < F.ids.length) go('findTry', { ...F, at: F.at + 1 }); else go('findDone', F); };

/* before each game: what it is about */
Screens.findTry = F => {
  const id = F.ids[F.at], G = gameOf(id);
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="gintro ftry">
      <button class="btn ghost sm gback" data-act="stop">${icon('x', 15)} Stop</button>
      ${findDots(F)}
      <div class="gicon big">${icon(G.icon, 40)}</div>
      <h1>${G.name}</h1>
      <p class="gblurb">${G.blurb}</p>
      ${demoHTML(id)}
      ${HOW[id] ? Lesson.button(id) : ''}
      <button class="btn primary big" data-act="start">${icon('play', 16, true)} Play ${Find.SECS} seconds ${kbd('Enter')}</button>
      <button class="tlink" data-act="skip">Not this one</button>
    </div>
  </div>`;
  const start = () => go('findPlay', F), stop = () => { if (F.at) go('findDone', { ...F, ids: F.ids.slice(0, F.at) }); else go('games'); };
  return {
    acts: { start, stop, skip: () => { Find.vote(id, null); findNext(F); }, how: () => openHow(id, { end: `Play ${Find.SECS} seconds`, onEnd: start }) },
    onKey: e => { if (e.key === 'Enter') { start(); return true; } if (e.key === 'Escape') { stop(); return true; } return false; },
  };
};
/* the game itself, on Easy. After 30 seconds (or when it is over) comes the question */
Screens.findPlay = F => {
  const id = F.ids[F.at], G = gameOf(id);
  const S = makeSession({ title: G.name, sub: `Game ${F.at + 1} of ${F.ids.length}`, color: G.color, how: id, onQuit: () => go('findTry', F) });
  CLOCK = 'none';                                                                 // a hint costs nothing here
  let end = performance.now() + Find.SECS * 1000, held = null, asking = false, bar = false, more = 0;
  const left = () => Math.max(0, (held !== null ? held : end - performance.now()) / 1000);
  S.clocks.push({ on: () => !asking, stop() { held = Math.max(0, end - performance.now()); }, start() { if (held !== null) { end = performance.now() + held; held = null; } } });
  /* the clock of the game itself stands still: here only the 30 seconds count */
  S.countdown = () => { bar = true; S.bar.className = 'pbar timer'; S.bar.innerHTML = '<i></i>'; return { add() {}, left: () => 3600, stop() {}, reset() {}, rest() {} }; };
  const tick = () => {
    if (asking || held !== null) return;
    const s = Math.ceil(left()); S.hud({ time: fmtTime(s), low: s <= 5 });
    if (bar && $('i', S.bar)) $('i', S.bar).style.width = Math.min(100, left() / Find.SECS * 100) + '%';
    if (s <= 0) ask(false);
  };
  const ask = over => {
    if (asking || !S.alive) return;
    S.freeze(true); asking = true;
    const el = $('.pause', UI.root); el.removeAttribute('data-act'); el.classList.add('fask');
    el.innerHTML = `<div class="pause-card">${findDots(F)}<div class="gicon big">${icon(G.icon, 40)}</div><b>Do you like ${G.name}?</b>
      <div class="fvote"><button class="no" data-act="no">${icon('down', 38)}<span>No</span></button><button class="yes" data-act="yes">${icon('up', 38)}<span>Yes</span></button></div>
      <div class="pause-more"><button class="btn ghost" data-act="maybe">Not sure</button>${over || more > 3 ? '' : `<button class="btn ghost" data-act="more">${icon('clock', 16)} ${Find.SECS} seconds more</button>`}</div></div>`;
    sfx('pop');
  };
  const vote = up => {
    if (!asking) return;
    const g = Store.game(id); if (!g.plays) g.plays = 1; Store.played(id);
    Find.vote(id, up); sfx(up ? 'ok' : 'key');
    findNext({ ...F, played: F.played + 1, up: up ? [...F.up, id] : F.up, down: up === false ? [...F.down, id] : F.down });
  };
  S.acts.yes = () => vote(true); S.acts.no = () => vote(false); S.acts.maybe = () => vote(null);
  S.acts.more = () => { if (!asking) return; asking = false; more++; S.resume(); held = null; end = performance.now() + Find.SECS * 1000; tick(); };
  S.d = 0; S.end = () => ask(true);
  startSeeded(S, G, newSeed());
  S.every(tick, 200); tick();
  return {
    acts: S.acts, dispose: S.dispose, freeze: a => { if (!asking) S.freeze(a); },
    onKey: e => {
      if (!asking) return S.onKey(e);
      if (e.key === 'ArrowRight' || e.key === 'y') vote(true); else if (e.key === 'ArrowLeft' || e.key === 'n') vote(false); else if (e.key === 'Escape') vote(null);
      return true;
    },
  };
};
Screens.findDone = F => {
  const n = F.up.length, left = Find.left().length, first = n && gameOf(F.up[0]), gone = F.down.map(id => gameOf(id).name);
  if (F.played) { Store.round(0, 0, F.played * Find.SECS); Store.save(); }
  UI.root.innerHTML = `<div class="page narrow fdone" style="--acc:#ff6fb1">
    <div class="res-card pass">
      <div class="res-sub">Find your games</div>
      <div class="gicon big">${icon(n ? 'heart' : 'search', 40, !!n)}</div>
      <h1>${n ? `You found ${n === 1 ? 'a game' : `${n} games`}` : 'No favorite yet'}</h1>
      <p class="res-tip">${n ? `${n === 1 ? 'It stands' : 'They stand'} first in your games now.` : left ? 'There are more games to try.' : 'You looked at all of them.'}${gone.length ? ` ${gone.length === 1 ? `${gone[0]} moved` : `${gone.length} games moved`} to the end.` : ''}</p>
      ${n ? `<div class="fgot">${F.up.map(id => { const G = gameOf(id); return `<button data-act="open-game" data-id="${id}" style="--acc:${G.color}"><span class="gicon">${icon(G.icon, 22)}</span><b>${G.name}</b></button>`; }).join('')}</div>` : ''}
      <div class="res-btns">
        ${n ? `<button class="btn primary big" data-act="play">Play ${first.name} ${kbd('Enter')}</button>` : ''}
        ${left ? `<button class="btn ${n ? 'ghost' : 'primary big'}" data-act="open-find">${left < Find.N ? `The last ${left}` : `${Find.N} more games`}${n ? '' : ' ' + kbd('Enter')}</button>` : ''}
        <button class="btn ${n || left ? 'ghost' : 'primary big'}" data-act="nav-games">All games</button>
      </div>
    </div>
  </div>`;
  setTimeout(() => sfx(n ? 'win' : 'star'), 200);
  if (n) celebrate();
  badgeToasts();
  const play = () => go('game', first.id);
  return { acts: { play }, onKey: e => { if (e.key === 'Enter') { n ? play() : go(left ? 'find' : 'games'); return true; } if (e.key === 'Escape') { go('games'); return true; } return false; } };
};
