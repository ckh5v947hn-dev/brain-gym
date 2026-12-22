'use strict';
/* Challenge a friend, the screens: pick what to play, the round, sending the link, opening a friend's link, who won. */

/* the row on the home page. When a friend has played or waits for you it stands at the top (up), else further down */
function duelBar(up) {
  const news = Duel.news(), wait = Duel.waiting(), D = news[0] || wait[0], n = D && Object.keys(D.all).filter(p => p !== Duel.HOST).length - (news[0] ? D.seen : 0);
  const [b, s, hot] = news[0] ? [n > 1 ? `${n} friends played your challenge` : `${duelNew(D)} played your challenge`, `${Duel.name(D)} · see who won`, 'New']
    : wait[0] ? [`${D.from || 'A friend'} challenges you`, `${Duel.name(D)} · ${Duel.words(D, D.all[Duel.HOST])}`, 'Play'] : ['Challenge a friend', 'The same questions for both of you. Who wins?', ''];
  if (!!hot !== up) return '';
  return `<button class="vsbar ${hot ? 'hot' : ''}" data-act="${D ? 'open-duel' : 'open-duels'}" data-id="${D ? D.c : ''}"><span class="gicon">${icon('duel', 24)}</span><span class="ttxt"><b>${b}</b><span>${s}</span></span>${hot ? `<i class="tmeta hot">${hot}</i>` : `<i class="go">${icon('right', 18)}</i>`}</button>`;
}
/* the name of the one who played last */
const duelNew = D => { const l = Object.keys(D.all).filter(p => p !== D.me); return (l.length && D.all[l[l.length - 1]].n) || 'A friend'; };
/* the small button under a finished round, and what it does: the round just played becomes the challenge */
const duelLink = () => `<button class="btn ghost vsb" data-act="duel">${icon('duel', 17)} Challenge a friend</button>`;
function duelFrom(o) { const D = Duel.add(Duel.make(o)); go('duel', { c: D.c }); }
/* a link that was tapped: true = it was a challenge */
function openDuelLink(hash) {
  if (!/[#?&]vs=/.test(hash || '')) return false;
  const r = Duel.open(hash);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* only the look of the address */ }
  if (r.bad) go('duelBad', r.bad); else go(r.D.mine ? 'duel' : 'duelIn', { c: r.D.c });
  return true;
}
/* somebody has played one of my challenges */
Duel.onNews = l => {
  const D = l[0], st = Duel.state(D), at = UI.cur.name, one = Duel.others(D) === 1;
  if (UI.modal || /Play$|^level$|^drill$/.test(at)) return;                       // never in the middle of a round: the home page tells it later
  if (at === 'home' || at === 'duels') { const y = UI.root.scrollTop; go(at, UI.cur.arg); UI.root.scrollTop = y; }
  if (at === 'duel' && UI.cur.arg.c === D.c) { go('duel', { ...UI.cur.arg }); return; }
  toast(`<span class="bic">${icon('duel', 20)}</span><span><small>${duelNew(D)} played your challenge</small><b>${!one ? 'See who won' : st > 0 ? 'You win!' : st < 0 ? `${duelNew(D)} wins` : 'A draw!'}</b></span>`, '#35d7e6');
  sfx('star');
};
/* one player's score, big */
const vsSide = (D, x, win) => { const [a, b] = Duel.parts(D, x); return `<div class="vsp ${win ? 'win' : ''} ${x.me ? 'me' : ''}"><span class="vsn">${win ? icon('trophy', 15) : ''}${x.n}</span><b>${a}</b><small>${b}</small></div>`; };
const nameBox = who => `<label class="vsname"><span>Your name</span><input id="vsname" class="vs-in" maxlength="14" value="${Store.data.settings.name}" placeholder="${who}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>`;
const readName = () => { const i = $('#vsname'); return Duel.clean(i ? i.value : Store.data.settings.name); };

/* ---------- the page with everything about challenges ---------- */
Screens.duels = arg => {
  const last = Store.data.last, was = last.vs || {};
  let k = (arg && arg.k) || was.k || 'm', d = arg && arg.d >= 0 ? arg.d : was.d >= 0 ? was.d : Math.max(0, DIFFS.findIndex(x => x.id === last.diff));
  const id = { g: Duel.games().some(g => g.id === was.g) ? was.g : 'sprint', b: Duel.boards().some(g => g.id === was.b) ? was.b : 'sudoku' };
  if (arg && arg.id && (k === 'g' || k === 'b')) id[k] = arg.id;
  const KINDS = [['m', 'Mental math', '10 sums'], ['g', 'Mind game', 'most points'], ['b', 'Puzzle', 'who is faster']];
  const keep = () => { last.vs = { k, d, g: id.g, b: id.b }; };
  const state = D => {
    if (!D.mine) return ['Your turn', 'hot'];
    const st = Duel.state(D), n = Duel.others(D); if (st === null) return ['Waiting', ''];
    if (n > D.seen) return ['New', 'hot'];
    return st > 0 ? ['You won', 'ok'] : st === 0 ? ['Draw', ''] : ['Lost', 'no'];
  };
  const who = D => { const l = Object.keys(D.all).filter(p => p !== D.me); return l.length > 1 ? `${l.length} friends` : l.length ? (D.all[l[0]].n || 'A friend') : ''; };
  /* a friend's challenge and new results stand at the top, all others below */
  const list = l => `<div class="vsl">${l.map(D => { const [t, c] = state(D); return `<button class="vsr" data-act="open-duel" data-id="${D.c}" style="--acc:${Duel.color(D)}"><i class="gicon mini">${icon(Duel.icon(D), 15)}</i><span class="vsr-t"><b>${who(D) || Duel.name(D)}</b><small>${who(D) ? Duel.name(D) + ' · ' : ''}${Duel.note(D)}</small></span><i class="tmeta ${c}">${t}</i></button>`; }).join('')}</div>`;
  const draw = () => {
    keep();
    const y = UI.root.scrollTop, G = k === 'm' ? null : GAMES.find(g => g.id === id[k]), col = G ? G.color : DIFFS[d].color, shown = Duel.shown(), now = shown.filter(D => state(D)[1] === 'hot').slice(0, 4), rest = shown.filter(D => !now.includes(D));
    UI.root.innerHTML = `<div class="page" style="--acc:${col}">${topbar('')}
      <div class="sub-head"><button class="ibtn" data-act="nav-home" title="Back (Esc)">${icon('left', 20)}</button><div><h1>Challenge a friend</h1><span>You both get the same questions. Who wins?</span></div><button class="btn ghost sm sub-r" data-act="paste">${icon('link', 15)} I got a link</button></div>
      ${now.length ? list(now) : shown.length ? '' : `<ol class="vs3"><li><b>Play a round</b><span>That is the score to beat.</span></li><li><b>Send the link</b><span>No app, no account.</span></li><li><b>See who wins</b><span>The result comes to you.</span></li></ol>`}
      <h2 class="sec ${now.length || !shown.length ? '' : 'first'}">New challenge</h2>
      <div class="vsk">${KINDS.map(([x, t, s]) => `<button class="${x === k ? 'on' : ''}" data-act="kind" data-k="${x}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
      ${k === 'm' ? '' : `<div class="vsg">${(k === 'g' ? Duel.games() : Duel.boards()).map(g => `<button class="${g.id === id[k] ? 'on' : ''}" data-act="pick-g" data-id="${g.id}" style="--acc:${g.color}">${icon(g.icon, 19)}<span>${g.name}</span></button>`).join('')}</div>`}
      <div class="pgo vsgo">
        <div class="seg">${DIFFS.map((x, i) => `<button class="${i === d ? 'on' : ''}" data-act="set-d" data-d="${i}" style="--acc:${x.color}">${x.name}</button>`).join('')}</div>
        <div class="pgo-eg">${G ? `${G.name}: <span class="nt">${k === 'b' ? G.modes[d].split(' · ')[0] : G.modes[d]}</span>` : `10 like <b>${poolGen(d)().t}</b>`}</div>
        <button class="btn primary big" data-act="start">${icon('play', 16, true)} Play first ${kbd('Enter')}</button>
      </div>
      ${rest.length ? `<h2 class="sec">Your challenges</h2>${list(rest)}` : ''}
    </div>`;
    UI.root.scrollTop = y;
  };
  draw();
  const start = () => { keep(); Store.save(true); go('duelPlay', Duel.make({ k, id: k === 'm' ? '' : id[k], d })); };
  return {
    acts: { kind: el => { k = el.dataset.k; sfx('key'); draw(); }, 'pick-g': el => { id[k] = el.dataset.id; sfx('key'); draw(); }, 'set-d': el => { d = +el.dataset.d; sfx('key'); draw(); }, start, paste: () => openPaste() },
    onKey: e => {
      if (e.key === 'Enter') { start(); return true; }
      if (e.key === 'Escape') { go('home'); return true; }
      if (e.key === 'ArrowRight' && d < 3) { d++; draw(); return true; }
      if (e.key === 'ArrowLeft' && d > 0) { d--; draw(); return true; }
      return false;
    },
  };
};

/* a link from a friend, pasted by hand: links open in the web browser, not in the Mac app or in the app on the Home Screen */
function openPaste() {
  if (UI.modal) return;
  const el = document.createElement('div'); el.className = 'modal-bg typing';
  el.innerHTML = `<div class="modal">
      <h2>I got a link</h2>
      <p class="sync-p">Paste the link of your friend here, or the whole message.</p>
      <input class="vs-in" id="vslink" placeholder="Paste it here" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="sync-err" id="vserr"></div>
      <button class="btn primary" data-act="use">Open the challenge</button>
      <button class="btn ghost sm" data-act="close">Back</button>
    </div>`;
  const use = () => {
    const text = $('#vslink', el).value, r = Duel.open(text);
    if (!r.bad) { closeModal(true); go(r.D.mine ? 'duel' : 'duelIn', { c: r.D.c }); return; }
    $('#vserr', el).textContent = !text.trim() ? 'Paste the link first.' : DUEL_BAD[r.bad][1]; sfx('bad');
  };
  document.body.appendChild(el);
  el.addEventListener('mousedown', e => { if (e.target === el) closeModal(true); });
  $('#vslink', el).oninput = () => { $('#vserr', el).textContent = ''; };
  UI.modal = { el, acts: { use, close: () => closeModal(true) }, join: use };
  $('#vslink', el).focus();
}
const DUEL_BAD = {
  none: ['No challenge here', 'This is not a challenge link.'],
  broken: ['The link is not complete', 'A part of the link is missing. Ask your friend to send it again.'],
  old: ['This challenge is too old', 'It was made with an older Brain Gym. Ask your friend for a new one.'],
  new: ['Please update first', 'This challenge needs the newest Brain Gym. Close it, open it again and try the link once more.'],
};
Screens.duelBad = why => {
  const [h, p] = DUEL_BAD[why] || DUEL_BAD.none, out = () => go(!Store.data.totals.rounds && !Store.data.settings.met ? 'welcome' : 'home');
  UI.root.innerHTML = `<div class="page narrow" style="--acc:#35d7e6"><div class="res-card fail"><div class="gicon big">${icon('link', 40)}</div><h1>${h}</h1><p class="res-tip">${p}</p><div class="res-btns"><button class="btn primary big" data-act="out">To Brain Gym ${kbd('Enter')}</button></div></div></div>`;
  return { acts: { out }, onKey: e => { if (e.key === 'Enter' || e.key === 'Escape') { out(); return true; } return false; } };
};

/* ---------- a friend challenges you ---------- */
Screens.duelIn = ({ c }) => {
  const D = Duel.find(c); if (!D) return Screens.duels();
  if (D.mine) return Screens.duel({ c });
  const G = D.k === 'm' ? null : Duel.game(D), who = D.from || 'Your friend', kept = Store.data.open['vs:' + c], teach = G && !kept && Lesson.fresh(G.id), [a, b] = Duel.parts(D, D.all[Duel.HOST]);
  const draw = () => {
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${Duel.color(D)}">
    <div class="gintro vsin">
      <button class="btn ghost sm gback" data-act="nav-home">${icon('left', 16)} Home</button>
      <div class="intro-badge">${icon('duel', 15)} Challenge</div>
      <h1>${who} challenges you</h1>
      <p class="gblurb">${Duel.name(D)} · ${Duel.note(D)}</p>
      <div class="vsbeat"><span>Beat this</span><b>${a}</b><small>${b}</small></div>
      <ul class="how"><li>${D.k === 'm' ? '10 sums, all in your head. You' : D.k === 'b' ? 'You' : `${G.blurb} You`} get the same ${D.k === 'm' ? 'ones' : D.k === 'b' ? 'board' : 'questions'}.</li><li>${Duel.rule(D)}</li><li>Only your first try counts. ${who} will see your name and your score.</li></ul>
      ${nameBox('So your friend knows it was you')}
      ${teach ? `<button class="btn primary big" data-act="how">${icon('bulb', 18)} Show me how to play ${kbd('Enter')}</button><button class="btn ghost howp" data-act="start">I know it. Start</button>`
        : `${G ? Lesson.button(G.id) : ''}<button class="btn primary big" data-act="start">${icon('play', 16, true)} ${kept ? 'Go on' : 'Start'} ${kbd('Enter')}</button>`}
      <div class="best-line">${kept ? 'You have begun. Your place is saved.' : 'No account needed.'}</div>
    </div>
  </div>`;
  };
  draw();
  const keepName = () => { Store.data.settings.name = readName(); Store.save(true); };
  const start = () => { keepName(); go('duelPlay', D); };
  const how = () => { keepName(); openHow(G.id, { end: 'Start', onEnd: start, onClose: draw }); };
  return { acts: { start, how }, onKey: e => { if (e.key === 'Enter') { if (teach) how(); else start(); return true; } if (e.key === 'Escape') { go('home'); return true; } return false; } };
};

/* ---------- the round itself ---------- */
Screens.duelPlay = D => {
  const G = D.k === 'm' ? null : Duel.game(D), host = D.me === Duel.HOST, key = 'vs:' + D.c, t0 = performance.now(), kept = !host && Store.data.open[key];
  if (D.mine) return Screens.duel({ c: D.c });
  const S = makeSession({
    title: Duel.name(D), sub: host ? 'Your challenge' : `Against ${D.from || 'a friend'}`, color: Duel.color(D), how: G ? G.id : undefined,
    again: host ? () => go('duelPlay', Duel.make({ k: D.k, id: D.id, d: D.d, lv: D.lv })) : undefined, onQuit: () => host ? go('duels') : go('duelIn', { c: D.c }),
  });
  let over = false, keep = () => {};
  const done = (score, wrong) => { over = true; delete Store.data.open[key]; Duel.finish(D, score); go('duel', { c: D.c, just: true, wrong }); };
  /* the friend has only one try: a round that was left waits at the same place. store(what, sig): saves it */
  const store = (s, sig, more) => { Store.data.open[key] = Object.assign({ sig, s }, more); Store.save(true); };
  if (D.k === 'm') {
    const qs = Duel.questions(D), sig = strHash(qs.map(q => q.t).join('|'));
    runQuestions(S, qs, {
      saved: kept && kept.sig === sig ? JSON.parse(JSON.stringify(kept.s)) : null,
      onDone: r => { over = true; Store.finishDrill(r.log.length, r.correct, r.time, r.log); done(Duel.score('m', r.correct, r.time), r.wrong); },
    });
    if (!host) keep = () => { const s = S.place(); if (!over && s.log.length) store(s, sig); };
  } else if (D.k === 'g') {
    S.d = D.d;
    S.end = res => {
      if (!S.alive || over) return;
      const g = Store.game(G.id), was = g.d;
      Store.finishGame(G.id, D.d, res.score, res.answered, res.correct, (performance.now() - t0 - S.away) / 1000); g.d = was;      // the difficulty the player had picked stays
      done(Duel.score('g', res.score));
    };
    startSeeded(S, G, D.seed);
  } else {
    $('.play', UI.root).classList.add('oneoff');                             // one board only: no skipping
    S.d = D.d; S.end = () => {};
    let sig = 0, start = null, last = '';
    freeClock(S, 'up', secs => {
      over = true;
      const later = S.later; S.later = () => {};                             // no second board comes after this one
      Store.game(G.id).plays += 1; Store.played(G.id); Store.round(1, 1, secs); Store.save();
      later(() => done(Duel.score('b', 0, secs)), G.id === 'pixels' ? 1400 : 1000);
    });
    withSeed(D.seed, () => G.start(S)); S.acts.skip = () => {};
    start = last = JSON.stringify(S.keep.get()); for (const ch of S.stage.innerHTML) sig = (sig * 31 + ch.charCodeAt(0)) | 0;
    if (kept && kept.sig === sig) { S.from(kept.secs); S.keep.set(JSON.parse(JSON.stringify(kept.s))); }
    if (!host) keep = () => {
      if (over || S.solved) return;
      const s = JSON.stringify(S.keep.get()); if (s === last && last === start) return; last = s;
      store(JSON.parse(s), sig, { secs: Math.round(S.secs() * 10) / 10 });
    };
  }
  if (!host && D.k !== 'g') { S.every(() => keep(), 5000); S.saved = `The clock is stopped. Your ${D.k === 'm' ? 'place' : 'board'} stays saved.`; }
  return { acts: S.acts, dispose: () => { keep(); S.dispose(); }, freeze: a => { keep(); S.freeze(a); }, onKey: S.onKey };
};

/* ---------- my score, the link, and who won ---------- */
Screens.duel = ({ c, just, wrong }) => {
  const D = Duel.find(c); if (!D || !D.mine) return D ? Screens.duelIn({ c }) : Screens.duels();
  const host = D.me === Duel.HOST, rows = Duel.rows(D), n = Duel.others(D), st = Duel.state(D), [a, b] = Duel.parts(D, D.mine), fresh = n > D.seen || just;
  if (n !== D.seen) { D.seen = n; Store.save(true); }
  const top = `${Duel.name(D)} · ${Duel.note(D)}`, newbie = !Store.data.settings.met && Store.data.totals.rounds < 3;
  let main, more = [];
  if (!n) {                                                                        // nobody else has played yet
    main = [D.out ? 'Send it again' : tx('Copy the link', 'Send the link'), 'send'];
    more = D.out ? [['New challenge', 'new'], ['Home', 'nav-home']] : [['Not now', 'out']];
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${Duel.color(D)}">
      <div class="res-card pass">
        <div class="res-sub">${top}</div>
        <div class="gicon big">${icon(Duel.icon(D), 40)}</div>
        <div class="vsbeat"><span>The score to beat</span><b>${a}</b><small>${b}</small></div>
        ${D.out ? `<div class="vswait"><i></i><i></i><i></i> Waiting for your friend</div><p class="res-tip">When they have played, you see here who won. One link works for many friends.</p>`
          : `<p class="res-tip">Now send it to a friend. They get the same ${D.k === 'b' ? 'board' : 'questions'}.</p>${nameBox('So they know it is you')}`}
        <div class="res-btns"><button class="btn primary big" data-act="${main[1]}">${icon(tx('link', 'share'), 18)} ${main[0]} ${kbd('Enter')}</button>${more.map(([t, act]) => `<button class="btn ghost" data-act="${act}">${t}</button>`).join('')}</div>
        ${wrong ? mistakesHTML(wrong) : ''}
      </div>
    </div>`;
  } else {
    const best = rows.find(x => !x.me), two = n === 1, win = st > 0, x = two ? (D.k === 'm' && best.s === D.mine.s ? `Both ${D.mine.s} of 10. ` : '') : '';
    const mine = D.k === 'm' && best.s === D.mine.s || D.k === 'b' ? 'were' : 'had', gap = Duel.gap(D, D.mine, best);
    const line = st === 0 ? 'Exactly the same score. That is rare!' : win ? `${x}You ${mine} ${gap}${two ? '' : ` than ${best.n}`}.` : `${x}${best.n} ${mine === 'were' ? 'was' : 'had'} ${gap}${D.k === 'g' || D.k === 'm' ? '' : ' than you'}.`;
    main = host ? ['New challenge', 'new'] : ['Challenge back', 'back'];
    more = host ? [['Send to others', 'send'], ['Home', 'nav-home']] : [[`${icon('share', 16)} ${tx('Copy answer', 'Send answer')}`, 'tell'], newbie ? ['See Brain Gym', 'see'] : ['Home', 'nav-home']];
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${Duel.color(D)}">
      <div class="res-card ${st >= 0 ? 'pass' : ''}">
        <div class="res-sub">${top}</div>
        <h1>${win ? 'You win!' : st === 0 ? 'A draw!' : `${best.n} ${best.n === 'You' ? 'win' : 'wins'}`}</h1>
        ${two ? `<div class="vs2">${vsSide(D, rows.find(r => r.me), win)}<span class="vsx">vs</span>${vsSide(D, best, st < 0)}</div>`
          : `<div class="vsrank">${rows.map((r, i) => { const [p, q] = Duel.parts(D, r); return `<div class="${r.me ? 'me' : ''}"><i>${1 + rows.findIndex(o => Duel.cmp(D.k, o, r) === 0)}</i><b>${r.n}</b><span>${p} <small>${q}</small></span></div>`; }).join('')}</div>`}
        <p class="res-tip">${line}</p>
        <div class="vsnet" id="vsnet"></div>
        <div class="res-btns"><button class="btn primary big" data-act="${main[1]}">${main[0]} ${kbd('Enter')}</button>${more.map(([t, act]) => `<button class="btn ghost" data-act="${act}">${t}</button>`).join('')}</div>
        ${wrong ? mistakesHTML(wrong) : ''}
      </div>
    </div>`;
    if (fresh) { setTimeout(() => sfx(win ? 'win' : st === 0 ? 'star' : 'lose'), 250); if (win) celebrate(); }
  }
  if (just) badgeToasts();
  /* the friend sees that the score has arrived */
  const net = ok => { const el = $('#vsnet'); if (el && !host && UI.cur.arg && UI.cur.arg.c === c) el.innerHTML = ok ? `${icon('check', 14)} ${D.from || 'Your friend'} can see your score now` : 'No internet right now. Your score goes out later.'; };
  if (!host && just) Duel.send(D).then(net);
  /* while this page is open: look every few seconds if somebody has played */
  let alive = true;
  const look = async () => { if (!alive || !D.out || document.hidden || UI.modal) return; if (await Duel.look(D) && alive && !UI.modal) go('duel', { c, wrong }); };
  const timer = setInterval(look, 8000); if (!window.__TEST__ || window.__SYNC_URL__) setTimeout(look, host ? 300 : 2500);
  const acts = {
    send: () => { const name = D.out ? Store.data.settings.name : readName(), text = Duel.invite(D, name), first = !D.out; shareText(text); Duel.publish(D, name); if (first) { badgeToasts(); go('duel', { c }); } },
    new: () => go('duels', { k: D.k === 'g' && BOARDS.has(D.id) ? 'b' : D.k, id: D.id, d: D.d }),
    back: () => go('duelPlay', Duel.make({ k: D.k, id: D.id, d: D.d, lv: D.lv })),
    tell: () => shareText(Duel.answer(D)), see: () => go('welcome'), out: () => go('duels'),
  };
  return {
    acts, dispose: () => { alive = false; clearInterval(timer); },
    onKey: e => { if (e.key === 'Enter') { acts[main[1]](); return true; } if (e.key === 'Escape') { go('duels'); return true; } return false; },
  };
};
