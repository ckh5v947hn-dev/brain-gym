'use strict';
/* The screens of the puzzle levels: the start screen of a puzzle game, the map with its 50 levels, the board, the result. */

const plStars = (id, n, size = 12) => starRow(PL.stars(id, n), size);
const LV = n => `Level ${n}`;

/* the start screen: the next level is one button away */
function levelIntro(id, wk) {
  const G = GAMES.find(g => g.id === id), next = PL.next(id), kept = next && PL.kept(id, next), done = PL.solved(id), stars = PL.allStars(id);
  const teach = !kept && !done && Lesson.fresh(id), play = `${kept ? 'Go on with' : 'Play'} level ${next}`;
  const draw = () => {
    UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
      <div class="gintro">
        <button class="btn ghost sm gback" data-act="${wk ? 'nav-home' : 'nav-games'}">${icon('left', 16)} ${wk ? 'Home' : 'Games'}</button>
        <button class="gfav ${isFav(id) ? 'on' : ''}" data-act="fav" aria-pressed="${isFav(id)}" aria-label="Favorite" title="${isFav(id) ? 'A favorite. It stands first in your games.' : 'Make it a favorite'}">${icon('heart', 19, isFav(id))}</button>
        ${outButton(id)}
        ${wk ? `<div class="intro-badge">${icon('dumbbell', 15)} Workout · part 3 of 3</div>` : ''}
        <div class="gicon big">${icon(G.icon, 40)}</div>
        <h1>${G.name}</h1>
        <p class="gblurb">${G.blurb}</p>
        ${demoHTML(id)}
        ${teach ? '' : howRow(id)}
        <div class="plnow">
          <div class="plnow-t"><b>${next ? LV(next) : 'All levels solved'}</b><span>${next ? PL.note(id, next) : 'Wow!'}</span></div>
          <div class="dbar"><i style="width:${done / PL.N * 100}%"></i></div>
          <div class="plnow-b"><span>${done} of ${PL.N} solved</span><span>${icon('star', 13, true)} ${stars} / ${PL.N * 3}</span></div>
        </div>
        ${!next ? `<button class="btn primary big" data-act="map">See all levels ${kbd('Enter')}</button>`
        : teach ? `<button class="btn primary big" data-act="how">${icon('bulb', 18)} Show me how to play ${kbd('Enter')}</button><button class="btn ghost howp" data-act="start">I know it. ${play}</button>`
        : `<button class="btn primary big" data-act="start">${icon('play', 16, true)} ${play} ${kbd('Enter')}</button>`}
        <div class="pltwo">${next ? `<button class="btn ghost" data-act="map">${icon('grid', 16)} All levels</button>` : ''}${wk && next ? '' : `<button class="btn ghost" data-act="clock">${icon('clock', 16)} Against the clock</button>`}</div>
        <div class="best-line">${kept ? 'Your board is saved.' : 'One board per level. No clock, take your time.'}</div>
      </div>
    </div>`;
  };
  draw();
  const map = () => go('plMap', id), start = () => next ? go('plPlay', { id, n: next, wk }) : map();
  const how = () => openHow(id, { end: next ? `Play level ${next}` : 'Play', onEnd: start, onClose: draw });
  return {
    acts: { fav: () => { flipFav(id); sfx(isFav(id) ? 'ok' : 'key'); draw(); }, out: () => { sayOut(id); draw(); }, start, how, think: learnGo(id, wk ? { id, wk } : undefined), map, clock: () => go('game', { id, clock: true, wk }) },
    onKey: e => {
      if (e.key === 'Enter') { if (teach) how(); else start(); return true; }
      if (e.key === 'Escape') { go(wk ? 'home' : 'games'); return true; }
      return false;
    },
  };
}

/* ---------- the map: five parts with ten levels ---------- */
Screens.plMap = id => {
  const G = GAMES.find(g => g.id === id), cur = PL.next(id);
  UI.root.innerHTML = `<div class="page" style="--acc:${G.color}">${topbar('')}
    <div class="map-head">
      <button class="btn ghost sm" data-act="open-game" data-id="${id}">${icon('left', 16)} ${G.name}</button>
      <div class="map-title"><h1>All levels</h1><span>${PL.solved(id)} / ${PL.N} levels · ${icon('star', 13, true)} ${PL.allStars(id)} / ${PL.N * 3}</span></div>
    </div>
    ${PL.PARTS.map((name, c) => {
      const from = c * PL.STEP;
      return `<section class="chap"><h2>${name} <small>${PL.span(id, from + 1, from + PL.STEP)}</small></h2><div class="plgrid">${seqTo(PL.STEP).map(k => {
        const n = from + k + 1, st = PL.stars(id, n), open = PL.open(id, n), jump = PL.jump(id, n);
        return `<button class="pl ${!open && !jump ? 'locked' : st ? 'done' : ''} ${jump ? 'jump' : ''} ${n === cur ? 'cur' : ''}" aria-label="${LV(n)}" ${open || jump ? `data-act="play-pl" data-i="${n}"` : 'disabled'}><b>${n}</b><span class="tstars">${open ? plStars(id, n) : jump ? 'Try' : icon('lock', 13)}</span></button>`;
      }).join('')}</div></section>`;
    }).join('')}
    <p class="map-note">Solve a level to open the next one. Too easy? Try 11, 21, 31 or 41 to jump ahead. ${icon('star', 12, true)}${icon('star', 12, true)}${icon('star', 12, true)} = solved without a hint.</p>
  </div>`;
  return {
    acts: { 'play-pl': el => go('plPlay', { id, n: +el.dataset.i }) },
    onKey: e => {
      if (e.key === 'Escape') { go('game', id); return true; }
      if (e.key === 'Enter' && cur) { go('plPlay', { id, n: cur }); return true; }
      return false;
    },
  };
};

/* ---------- one level: one board, no clock ---------- */
Screens.plPlay = ({ id, n, wk }) => {
  const G = GAMES.find(g => g.id === id), { d, seed } = PL.of(id, n), key = PL.key(id, n), day = dayKey(), had = PL.kept(id, n);
  let over = false, sig = 0, last = '';
  const S = makeSession({ title: G.name, sub: `${LV(n)} <i class="nar">· ${PL.note(id, n)}</i>`, color: G.color, how: id, again: () => { over = true; delete Store.data.open[key]; go('plPlay', { id, n, wk }); }, onQuit: () => go('game', wk ? { id, wk } : id) });
  $('.play', UI.root).classList.add('oneoff', 'free');                         // one board only: no skipping
  freeClock(S, 'none', () => {
    over = true; delete Store.data.open[key];
    const later = S.later, helps = S.helps; S.later = () => {};                 // no second board comes after this one
    if (wk) Workout.finish(2, day);
    const r = PL.finish(id, n, helps, Math.min(900, S.secs()));
    later(() => go('plResult', { id, n, wk, helps, ...r }), id === 'pixels' ? 1400 : 1000);
  });
  /* the stars that are still possible stand at the top */
  S.onHelp = () => S.hud({ text: `<span class="stars" title="${S.helps ? 'Hints cost stars' : 'Solve it without a hint for 3 stars'}">${starRow(PL.starsFor(S.helps), 16)}</span>` });
  S.d = d; S.at = seed; S.end = () => {}; S.acts.skip = () => {};
  S.make = f => { const p = PL.roll(id, seed, f); sig = strHash(JSON.stringify(p)); return p; };
  G.start(S);
  S.acts.skip = () => {};
  const state = () => JSON.stringify(S.keep.get()), start = state();
  if (had && had.sig === sig) { S.helps = had.helps || 0; S.from(had.secs || 0); S.keep.set(JSON.parse(JSON.stringify(had.s))); }       // only on the very same board
  S.onHelp();
  /* what is on the board stays saved until the level is solved */
  const keep = () => {
    if (over) return;
    const s = state(); if (s + S.helps === last) return; last = s + S.helps;
    if (s === start && !S.helps) { if (!Store.data.open[key]) return; delete Store.data.open[key]; }
    else Store.data.open[key] = { n, helps: S.helps, secs: Math.min(900, Math.round(S.secs())), sig, s: JSON.parse(s) };
    Store.save(true);
  };
  S.every(keep, 5000); S.saved = 'Your board stays saved.';
  return { acts: S.acts, dispose: () => { keep(); S.dispose(); }, freeze: a => { keep(); if (a) S.freeze(a); }, onKey: S.onKey };      // nothing runs here, so nothing has to stop when the player looks away
};

/* ---------- solved ---------- */
Screens.plResult = r => {
  const { id, n, wk, helps, stars } = r, G = GAMES.find(g => g.id === id), next = PL.next(id), done = PL.solved(id), full = done === PL.N && !r.before, tenth = !r.before && done % PL.STEP === 0;
  const grows = next && next === n + 1 && PL.of(id, next).d !== PL.of(id, n).d;
  const tip = full ? `All ${PL.N} levels of ${G.name}. That is something very few people do.` : stars === 3 ? 'No hints. All your own work.' : `${helps === 1 ? 'One hint' : helps + ' hints'}${id === 'mines' ? ' or mines' : ''}. Solve it without ${helps === 1 ? 'one' : 'them'} for 3 stars.`;
  const main = wk ? [Flow.label(), 'flow'] : next ? [`${LV(next)}`, 'next'] : ['All levels', 'map'];
  UI.root.innerHTML = `<div class="page narrow" style="--acc:${G.color}">
    <div class="res-card pass">
      <div class="res-sub">${wk ? 'Workout · part 3 of 3 · ' : ''}${G.name} · ${LV(n)}</div>
      <div class="bigstars">${[1, 2, 3].map(k => `<span class="${k <= stars ? 'on' : ''}" style="animation-delay:${150 + k * 190}ms">${icon('star', 62, true)}</span>`).join('')}</div>
      <h1>${full ? 'All solved!' : stars === 3 ? 'Solved!' : 'You did it'}</h1>
      ${tenth && !full ? `<div class="newbest">${icon('flag', 15)} ${done} levels solved</div>` : r.before && stars > r.before ? `<div class="newbest">${icon('trophy', 15)} More stars than last time</div>` : ''}
      <p class="res-tip">${tip}</p>
      <div class="plnow"><div class="plnow-t"><b>${done} of ${PL.N}</b><span>${grows ? `Next: ${PL.note(id, next)}` : 'levels solved'}</span></div><div class="dbar"><i style="width:${done / PL.N * 100}%"></i></div></div>
      <div class="res-btns">
        <button class="btn primary big" data-act="${main[1]}">${main[0]} ${kbd('Enter')}</button>
        ${stars < 3 ? `<button class="btn ghost" data-act="again">${icon('undo', 16)} Play again</button>` : ''}
        ${main[1] === 'map' ? '' : wk ? `<button class="btn ghost" data-act="next">${next ? 'One more level' : 'All levels'}</button>` : '<button class="btn ghost" data-act="map">All levels</button>'}
        ${wk ? '' : duelLink()}
      </div>
      ${!wk && stars < 3 && THINK[id] && Think.next(id) ? `<button class="tlink tli" data-act="think">${icon('bulb', 16)} Learn a trick for ${G.name}</button>` : ''}
    </div>
  </div>`;
  setTimeout(() => sfx('win'), 200);
  if (tenth || (stars === 3 && r.first)) celebrate();
  badgeToasts();
  const acts = { think: learnGo(id), flow: () => Flow.go(), next: () => next ? go('plPlay', { id, n: next }) : go('plMap', id), again: () => go('plPlay', { id, n, wk }), map: () => go('plMap', id), duel: () => go('duels', { k: 'b', id, d: Math.min(3, Math.floor((n - 1) / 13)) }) };
  return {
    acts,
    onKey: e => {
      if (e.key === 'Enter') { acts[main[1]](); return true; }
      if (e.key === 'Escape') { go(wk ? 'home' : 'game', wk ? undefined : id); return true; }
      return false;
    },
  };
};
