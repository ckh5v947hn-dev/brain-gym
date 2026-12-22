'use strict';
/* The screens of the coach: what to do now, the days of the mistakes, what they have in common, the week; and the page that teaches one thing. */

Screens.coach = () => {
  const N = Coach.next(), all = Store.data.mistakes, pats = Coach.patterns(), W = Coach.week(), known = Store.data.coach.known || 0, lv = Store.nextLevel();
  const T = id => TOPICS.find(t => t.id === id);
  const now = {
    due: () => ({ h: `${N.n} sum${N.n === 1 ? '' : 's'} to repeat today`, p: 'You had them wrong before. Now they come back until they stick.', b: N.n > 10 ? 'Repeat 10 now' : 'Repeat now', go: () => go('drill', { kind: 'fix' }) }),
    learn: () => { const s = skillOf(N.id); return { h: `Learn: ${s.name}`, p: `${N.n === 1 ? 'One of your mistakes has' : `${N.n} of your mistakes have`} to do with this.`, b: 'Show me how', go: () => go('learn', s.id) }; },
    topic: () => ({ h: `Train: ${T(N.id).name}`, p: 'This was your weakest topic this week.', b: 'Practice it', go: () => go('practice', { topic: N.id }) }),
    game: () => { const G = GAMES.find(g => g.id === N.id); return { h: `Try ${G.name}`, p: `You played no game for ${{ num: 'numbers', logic: 'logic', mem: 'memory', focus: 'focus' }[N.shelf.id]} this week.`, b: `Open ${G.name}`, go: () => go('game', G.id) }; },
    level: () => ({ h: all.length ? 'Nothing to repeat today' : 'No mistakes waiting', p: 'Go on with your next math level.', b: `${diffOf(lv.diff).name} · Level ${lv.idx + 1}`, go: () => go('level', lv) }),
  }[N.kind]();
  const row = x => {
    const st = howOf(x), why = Coach.why(x, x.v), s = Coach.skill(x);
    return `<details class="misd"><summary class="mis"><span class="mq">${x.t}</span><span class="ma">${fmtAns(x)}</span>${dots3(x.n || 0)}<span class="mw ${Store.isDue(x) ? 'hot' : ''}">${Coach.when(x)}</span></summary>
      <div class="mis-b">${x.v !== undefined ? `<div class="ht-w">You said <b>${x.v}</b>. ${why}</div>` : ''}${st ? stepsHTML(st) : ''}${s ? `<button class="btn ghost sm" data-act="learn" data-id="${s.id}">${icon('bulb', 15)} ${s.name}</button>` : ''}</div></details>`;
  };
  UI.root.innerHTML = `<div class="page" style="--acc:#ff7a66">${topbar('')}
    <div class="sub-head"><button class="ibtn" data-act="nav-home" title="Back (Esc)">${icon('left', 20)}</button><div><h1>Coach</h1><span>Learns from your mistakes, so you do not make them again.</span></div></div>
    <section class="cnow">
      <div class="gicon big">${icon('coach', 40)}</div>
      <div class="cnow-t"><h2>${now.h}</h2><p>${now.p}</p></div>
      <button class="btn primary big" data-act="now">${now.b} ${kbd('Enter')}</button>
    </section>
    ${pats.length ? `<h2 class="sec">What I see <small>mistakes that have something in common</small></h2>
    <div class="cpat">${pats.slice(0, 6).map(({ s, list }) => `<button class="tcard" data-act="learn" data-id="${s.id}" style="--acc:${T(s.topic).color}"><div class="gicon"><span class="tsym sm">${T(s.topic).sym}</span></div><div class="ttxt"><b>${s.name}</b><span>${list.slice(-2).reverse().map(x => asText(x.t)).join(' · ')}${list.length > 2 ? ` and ${list.length - 2} more` : ''}</span></div><i class="tmeta hot">Learn</i></button>`).join('')}</div>` : ''}
    <h2 class="sec">Your week <small>the last 7 days</small></h2>
    <div class="panel cweek">
      ${W.rounds ? `<p class="wk-l"><b>${W.rounds}</b> round${W.rounds === 1 ? '' : 's'} on <b>${W.days}</b> day${W.days === 1 ? '' : 's'}${W.before ? `. The week before: <b>${W.before}</b>` : ''}</p>` : '<p class="wk-l">Play a few rounds, then I tell you here what got better.</p>'}
      ${W.news.map(x => `<div class="cnew" style="--acc:${x.color}"><span class="bic">${icon(x.ic, 18, x.ic === 'star')}</span><span><b>${x.t}</b><small>${x.s}</small></span>${x.topic ? `<button class="btn ghost sm" data-act="practice-topic" data-id="${x.topic}">Practice</button>` : ''}</div>`).join('')}
    </div>
    <h2 class="sec">Your mistakes <small>they come back after 1, 3 and 7 days</small></h2>
    <div class="panel">
      <div class="cdays">${Coach.ahead().map(([l, n], i) => `<div class="${n ? 'on' : ''} ${i ? '' : 'now'}"><b>${n}</b><span>${l}</span></div>`).join('')}<div class="ok"><b>${known}</b><span>Learned</span></div></div>
      ${all.length ? `<div class="clist">${all.slice().sort((a, b) => Coach.inDays(a) - Coach.inDays(b)).map(row).join('')}</div>
      ${Store.due().length ? '' : `<button class="btn ghost sm try" data-act="early">Repeat some now ${icon('right', 15)}</button>`}` : `<p class="wk-l">${known ? 'The list is empty. You learned them all.' : 'The list is empty. When a sum goes wrong, it comes here.'}</p>`}
      <p class="cwhy">Right three times, days apart: then a sum is learned for good ${dots3(3)}</p>
    </div>
  </div>`;
  return {
    acts: { now: now.go, learn: el => go('learn', el.dataset.id), early: () => go('drill', { kind: 'fix', early: true }) },
    onKey: e => { if (e.key === 'Enter') { now.go(); return true; } if (e.key === 'Escape') { go('home'); return true; } return false; },
  };
};

/* one thing to learn: the idea, then the player's own mistake step by step */
Screens.learn = id => {
  const s = skillOf(id), own = Coach.own(id), T = TOPICS.find(t => t.id === s.topic), x = own.find(q => howOf(q) && Coach.why(q, q.v)) || own.find(q => howOf(q)) || own[0], st = x && howOf(x), why = x && Coach.why(x, x.v);
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${T.color}">
    <div class="gintro lesson">
      <button class="btn ghost sm gback" data-act="open-coach">${icon('left', 16)} Coach</button>
      <div class="intro-badge">${icon('coach', 15)} Learn it once</div>
      <h1>${s.name}</h1>
      <p class="gblurb">${s.idea}</p>
      ${x ? `<div class="ex">
        <div class="ex-l">${x.v !== undefined ? 'Your mistake' : 'You had this one wrong'}</div>
        <div class="ex-q">${x.t}</div>
        ${x.v !== undefined ? `<p class="ex-v">You said <s>${x.v}</s>${why ? `<span>${why}</span>` : ''}</p>` : ''}
        ${(st || [['The answer is', fmtAns(x)]]).map((r, k) => `<div class="ex-s" style="animation-delay:${250 + k * 320}ms"><i>${k + 1}</i><span>${r[0]}${r[2] ? ` <small>${r[2]}</small>` : ''}</span><b>${r[1]}</b></div>`).join('')}
      </div>` : ''}
      <p class="ex-more">${s.more}</p>
      ${['tables', 'divt'].includes(id) ? `<button class="tiplink" data-act="map">${icon('table', 15)} See the <b>times table map</b></button>` : ''}
      <button class="btn primary big" data-act="start">${icon('play', 16, true)} Practice it ${kbd('Enter')}</button>
      <div class="best-line">${Coach.N} questions${own.length ? ', some of them your own old ones' : ''}.</div>
    </div>
  </div>`;
  const start = () => go('drill', { kind: 'skill', id });
  return { acts: { start, map: () => go('tables', { back: () => go('learn', id) }) }, onKey: e => { if (e.key === 'Enter') { start(); return true; } if (e.key === 'Escape') { go('coach'); return true; } return false; } };
};
