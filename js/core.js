'use strict';
/* Saved progress, sounds and icons. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DAILY_GOAL = 5;
const WAITS = [1, 3, 7];               // a wrong sum comes back after 1 day, then after 3, then after 7. After that it is known

/* ---------- saved progress ---------- */
const Store = {
  key: 'braingym.v1',
  data: null,
  blank() {
    return {
      v: 1,
      levels: { easy: [], medium: [], hard: [], extra: [] },   // stars per level (0 = not passed)
      times: {},                                                  // best time per level
      games: {},                                                  // { id: { d, plays, best: [..4], auto: { d, m, top }, man } }   auto = the difficulty the app picks (see Auto in train.js), man = the player picks it
      days: {},                                                   // rounds finished per day
      bestStreak: 0,
      totals: { answered: 0, correct: 0, seconds: 0, rounds: 0 },
      settings: { sound: true, unlockAll: false, auto: false, walk: true, hide: false, name: '', theme: '', ink: false },      // walk = do a sum again step by step after a mistake; hide = sums disappear after two seconds; name = what friends see in a challenge
      last: { diff: 'easy' },
      open: {},                                                   // what is not finished yet: daily puzzles { day: { sig, secs, s } }, puzzle levels { 'lv:game:7': { n, helps, secs, sig, s } }, games. Only on this device
      marks: {},                                                  // biggest number wins: tricks learned, workout parts done
      topics: {},                                                 // { topic: { a: answered, c: correct } }
      mistakes: [],                                               // questions to repeat: { t, a, k, v: the wrong answer, n: how often right since, at: the day, due: the day it comes back } (this device only)
      log: {},                                                    // a diary of the last two weeks for the coach: { day: { t: { topic: [asked, right, seconds, timed] }, g: { shelf: games }, l, p, f, b } } (this device only)
      coach: {},                                                  // { skill: the day it was practiced, known: how many mistakes are learned for good } (this device only)
      seen: [],                                                   // badges already shown (this device only)
      recent: [],                                                 // games played last, newest first (this device only)
      hist: {},                                                   // { 'game:difficulty': the last 12 scores } (this device only)
      duels: [],                                                  // challenges with friends, newest first, see duel.js (this device only)
      asked: [],                                                  // the last sums typed into Ask any sum, newest first (this device only)
      epoch: 0,                                                   // goes up at every reset, so a reset reaches the other devices
      sync: null,                                                 // { on, code, id, others, at } once sync was switched on
      people: null,                                               // more players on this device: { cur, all: [{ id, name }], data: { id: their whole progress } }, see look.js (this device only)
    };
  },
  load() {
    let d = null;
    try {
      if (window.__NATIVE__) { if (window.__SAVED__ && typeof window.__SAVED__ === 'object') d = window.__SAVED__; }
      else { const raw = localStorage.getItem(this.key); if (raw) d = JSON.parse(raw); }
    } catch (e) { d = null; }
    this.data = this.fresh(d);
  },
  /* a whole, tidy progress made from what was stored (null = a new one) */
  fresh(d) {
    const b = this.blank();
    if (d && typeof d === 'object') {
      for (const k of Object.keys(b)) {
        if (d[k] === undefined || d[k] === null) continue;
        b[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) ? Object.assign(b[k], d[k]) : d[k];
      }
    }
    for (const k of ['mistakes', 'seen', 'recent', 'duels', 'asked']) if (!Array.isArray(b[k])) b[k] = [];
    b.asked = b.asked.filter(s => typeof s === 'string' && s.length > 0 && s.length <= 14).slice(0, 8);
    for (const k of ['marks', 'topics', 'hist', 'log', 'coach']) if (!b[k] || typeof b[k] !== 'object' || Array.isArray(b[k])) b[k] = {};
    for (const k of Object.keys(b.open)) if (k < dayPlus(-7) || k.startsWith('free:') || !b.open[k] || !b.open[k].s) delete b.open[k];
    for (const k of Object.keys(b.log)) if (k < dayPlus(-15) || !b.log[k] || !b.log[k].t || !b.log[k].g) delete b.log[k];
    b.mistakes = b.mistakes.filter(x => x && typeof x.t === 'string' && x.a !== undefined);
    b.duels = b.duels.filter(D => D && typeof D.c === 'string' && typeof D.k === 'string' && typeof D.at === 'string' && D.all && typeof D.all === 'object');
    for (const k of Object.keys(b.open)) if (k.startsWith('vs:') && !b.duels.some(D => 'vs:' + D.c === k && !D.mine)) delete b.open[k];
    const today = 'w:' + dayKey() + ':';
    for (const k of Object.keys(b.marks)) if (k.startsWith('w:') && !k.startsWith(today)) delete b.marks[k];     // old workout parts
    if (!b.people || typeof b.people !== 'object' || !Array.isArray(b.people.all) || !b.people.all.length || !b.people.data || typeof b.people.data !== 'object') b.people = null;
    return b;
  },
  /* local = only things that stay on this device changed, so the other devices need not hear of it */
  save(local) {
    const s = JSON.stringify(this.data);
    if (!window.__NATIVE__) { try { localStorage.setItem(this.key, s); } catch (e) { /* ignore */ } }
    try { if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.save) window.webkit.messageHandlers.save.postMessage(s); } catch (e) { /* ignore */ }
    if (!local && typeof Sync !== 'undefined' && !Sync.applying) Sync.kick();      // tell the other devices soon
  },
  reset() {
    const old = this.data || {};
    this.data = this.blank();
    this.data.people = old.people || null;      // the other players keep their progress
    if (old.sync) {                       // with sync: the reset must win over the progress still stored on the other devices
      this.data.sync = Object.assign({}, old.sync, { others: null });
      this.data.epoch = (old.epoch || 0) + 1;
    }
    this.save();
  },

  starsOf(diff) { return (this.data.levels[diff] || []).reduce((a, b) => a + (b || 0), 0); },
  passedOf(diff) { return (this.data.levels[diff] || []).filter(s => s > 0).length; },
  stars() { return DIFFS.reduce((a, d) => a + this.starsOf(d.id), 0); },
  levelStars(diff, i) { return (this.data.levels[diff] || [])[i] || 0; },
  /* the last checkpoint that was passed; everything up to there is open, even when it was jumped over */
  passedGate(diff) {
    let g = -1; for (let i = 4; i < 25; i += 5) if (this.levelStars(diff, i) > 0) g = i;
    const pos = this.markOf('lv:pos') - 1, d = DIFFS.findIndex(x => x.id === diff), done = Math.floor(clamp(pos - d * 20, 0, 20) / 4);   // from the math check: whole chapters below your place
    return Math.max(g, done * 5 - 1);
  },
  unlocked(diff, i) { return i === 0 || this.data.settings.unlockAll || this.levelStars(diff, i - 1) > 0 || i <= this.passedGate(diff) + 1; },
  /* the next level to play: first unfinished one in the difficulty played last */
  nextLevel() {
    const order = [this.data.last.diff, ...DIFFS.map(d => d.id).filter(id => id !== this.data.last.diff)];
    for (const diff of order) {
      for (let i = this.passedGate(diff) + 1; i < 25; i++) if (this.levelStars(diff, i) === 0) return { diff, idx: i };
    }
    for (const diff of order) for (let i = 0; i < 25; i++) if (this.levelStars(diff, i) === 0) return { diff, idx: i };      // the ones that were jumped over
    return { diff: this.data.last.diff, idx: 24 };
  },
  /* days in a row. One missed day is forgiven when the 6 days played before it (or after it) are full: a rest day a week */
  streak() {
    let n = 0, since = 6; const d = new Date(), on = x => !!this.data.days[dayKey(x)], back = () => d.setDate(d.getDate() - 1);
    if (!on(d)) back();                                                   // today is still open
    for (;;) {
      if (on(d)) { n++; since++; back(); continue; }
      const e = new Date(d); e.setDate(e.getDate() - 1);
      if (since < 6 || !on(e)) return n;                                  // two days missed, or the last rest day was less than a week ago
      since = 0; back();
    }
  },
  today() { return this.data.days[dayKey()] || 0; },
  round(answered, correct, seconds) {
    const t = this.data.totals;
    t.answered += answered; t.correct += correct; t.seconds += Math.round(seconds); t.rounds += 1;
    this.data.days[dayKey()] = (this.data.days[dayKey()] || 0) + 1;
    this.data.bestStreak = Math.max(this.data.bestStreak, this.streak());
  },
  /* marks: a number that only ever goes up (and is the same on all devices) */
  mark(k, v = 1) { if ((this.data.marks[k] || 0) >= v) return false; this.data.marks[k] = v; return true; },
  markOf(k) { return this.data.marks[k] || 0; },
  /* the page of today in the diary. note('p') counts one more puzzle level, 'l' a math level, 'f' a mistake that is learned for good */
  diary() { const k = dayKey(); return this.data.log[k] || (this.data.log[k] = { t: {}, g: {} }); },
  note(k, n = 1) { const d = this.diary(); d[k] = (d[k] || 0) + n; },
  /* log = [[topic, right?, seconds], ...] of one finished round */
  tally(log) {
    const today = this.diary().t;
    for (const [k, ok, secs] of log || []) {
      if (!k) continue;
      const t = this.data.topics[k] || (this.data.topics[k] = { a: 0, c: 0 }), x = today[k] || (today[k] = [0, 0, 0, 0]);
      t.a += 1; if (ok) t.c += 1;
      x[0]++; if (ok) x[1]++;
      if (secs > 0 && secs < 90) { x[2] = Math.round((x[2] + secs) * 10) / 10; x[3]++; }
    }
  },
  /* a wrong answer goes on the list and comes back tomorrow. v = what the player typed */
  miss(q, v) {
    const m = this.data.mistakes, i = m.findIndex(x => x.t === q.t);
    if (i >= 0) m.splice(i, 1);
    const x = { t: q.t, a: q.a, pre: q.pre, suf: q.suf, cap: q.cap, k: q.k, n: 0, at: dayKey(), due: dayPlus(WAITS[0]) };
    if (q.tr) x.tr = q.tr;                                       // it came from a trick: it is explained that way
    if (v !== null && v !== undefined) x.v = v;
    m.push(x);
    while (m.length > 60) m.shift();
  },
  isDue(x) { return !x.due || x.due <= dayKey(); },
  /* the ones to repeat today, the longest waiting first */
  due() { return this.data.mistakes.filter(x => this.isDue(x)).sort((a, b) => (a.due || '') < (b.due || '') ? -1 : (a.due || '') > (b.due || '') ? 1 : 0); },
  /* a right answer: when it was due, it goes on to the next wait, or off the list ('known'). Right too early changes nothing */
  fixed(t) {
    const m = this.data.mistakes, i = m.findIndex(x => x.t === t);
    if (i < 0 || !this.isDue(m[i])) return '';
    const n = (m[i].n || 0) + 1;
    if (n >= WAITS.length) { m.splice(i, 1); this.note('f'); this.data.coach.known = (this.data.coach.known || 0) + 1; return 'known'; }
    m[i].n = n; m[i].due = dayPlus(WAITS[n]); return 'later';
  },
  /* a round without stars: warm-up, practice, a trick, fixing mistakes */
  finishDrill(answered, correct, seconds, log) {
    this.tally(log);
    this.round(answered, correct, seconds);
    this.save();
  },
  finishLevel(diff, idx, stars, seconds, correct, log) {
    const arr = this.data.levels[diff];
    while (arr.length <= idx) arr.push(0);
    const before = arr[idx] || 0;
    arr[idx] = Math.max(before, stars);
    const k = diff + '-' + idx;
    if (stars > 0 && (!this.data.times[k] || seconds < this.data.times[k])) this.data.times[k] = Math.round(seconds * 10) / 10;
    this.data.last.diff = diff;
    if (stars > 0 && !before) this.note('l');
    this.tally(log);
    this.round(QUESTIONS_PER_LEVEL, correct, seconds);
    this.save();
    return { before, now: arr[idx] };
  },
  game(id) {
    if (!this.data.games[id]) this.data.games[id] = { d: 0, plays: 0, best: [0, 0, 0, 0] };
    const g = this.data.games[id];
    if (!Array.isArray(g.best)) g.best = [0, 0, 0, 0];
    return g;
  },
  /* remembers which game was played last, and on which shelf it stands */
  played(id) {
    this.data.recent = [id, ...this.data.recent.filter(x => x !== id)].slice(0, 8);
    const G = GAMES.find(g => g.id === id), t = this.diary().g; if (G) t[G.cat] = (t[G.cat] || 0) + 1;
  },
  finishGame(id, d, score, answered, correct, seconds) {
    const g = this.game(id);
    const before = g.best[d] || 0;
    g.plays += 1; g.d = d;
    const h = this.data.hist, k = id + ':' + d; h[k] = [...(Array.isArray(h[k]) ? h[k] : []), score].slice(-12);
    this.played(id);
    if (score > before && before > 0) { const l = this.diary(); l.b = [...(l.b || []).filter(x => x[0] !== id), [id, d, score]].slice(-12); }
    g.best[d] = Math.max(before, score);
    this.round(answered || 0, correct || 0, seconds || 0);
    this.save();
    return { before, isBest: score > before && score > 0 };
  },
  rank() {
    const s = this.stars();
    const R_ = [[0, 'Rookie'], [12, 'Thinker'], [36, 'Quick Mind'], [75, 'Number Cruncher'], [120, 'Mathlete'], [180, 'Mastermind'], [240, 'Human Calculator'], [300, 'Genius']];
    let cur = R_[0], next = null;
    for (let i = 0; i < R_.length; i++) { if (s >= R_[i][0]) { cur = R_[i]; next = R_[i + 1] || null; } }
    return { name: cur[1], next: next ? { name: next[1], at: next[0] } : null };
  },
};

/* ---------- sounds (made in code, no files) ---------- */
const Sfx = {
  ctx: null,
  tone(f, t0, dur, type = 'sine', vol = 0.12, f2) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  },
  unlock() {
    if (window.__TEST__ || !Store.data || !Store.data.settings.sound) return;
    try {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); }
      if (this.ctx.state !== 'running') this.ctx.resume();
    } catch (e) { /* ignore */ }
  },
  play(name, k = 0) {
    if (window.__TEST__ || !Store.data || !Store.data.settings.sound) return;
    try {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const t = this.ctx.currentTime + 0.005;
      switch (name) {
        case 'key': this.tone(880, t, 0.035, 'sine', 0.035); break;
        case 'ok': { const up = 2 ** ([0, 2, 4, 7, 9, 12][Math.min(k, 5)] / 12); this.tone(587 * up, t, 0.09, 'sine', 0.11); this.tone(880 * up, t + 0.075, 0.16, 'sine', 0.11); break; }      // k = how many right in a row before this one
        case 'bad': this.tone(210, t, 0.24, 'triangle', 0.16, 130); break;
        case 'pop': this.tone(520, t, 0.08, 'sine', 0.08, 820); break;
        case 'star': this.tone(1175, t, 0.07, 'sine', 0.1); this.tone(1568, t + 0.06, 0.26, 'sine', 0.1); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.1, 0.26, 'sine', 0.11)); break;
        case 'lose': this.tone(330, t, 0.2, 'triangle', 0.12); this.tone(247, t + 0.17, 0.38, 'triangle', 0.12); break;
        case 'tick': this.tone(1300, t, 0.03, 'square', 0.025); break;
      }
    } catch (e) { /* sound is optional */ }
  },
};
const sfx = (n, k) => Sfx.play(n, k);

/* ---------- icons (simple line icons) ---------- */
const IC = {
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  play: '<polygon points="7 4 20 12 7 20 7 4"/>',
  lock: '<rect width="16" height="10" x="4" y="11" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  star: '<polygon points="12 2.5 14.95 8.6 21.6 9.5 16.75 14.15 17.95 20.8 12 17.6 6.05 20.8 7.25 14.15 2.4 9.5 9.05 8.6 12 2.5"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  sliders: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><polyline points="12 6.5 12 12 15.5 14"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
  back: '<path d="M20 5H9l-7 7 7 7h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Z"/><line x1="18" x2="12" y1="9" y2="15"/><line x1="12" x2="18" y1="9" y2="15"/>',
  enter: '<polyline points="9 10 4 15 9 20"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  chart: '<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="15"/>',
  home: '<path d="m3 9.5 9-7 9 7V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 13 15 13 15 22"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.5"/>',
  bigger: '<path d="m7 5 11 7-11 7"/>',
  odd: '<circle cx="7" cy="7" r="3.2"/><circle cx="17" cy="7" r="3.2"/><circle cx="7" cy="17" r="3.2"/><rect width="6.4" height="6.4" x="13.8" y="13.8" rx="1.4"/>',
  tag: '<path d="M3.5 11.6V5.4a1.9 1.9 0 0 1 1.9-1.9h6.2a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-6.1 6.1a2 2 0 0 1-2.8 0l-7-7a2 2 0 0 1-.6-1.4z"/><circle cx="8" cy="8" r="1.3"/>',
  machine: '<rect width="13" height="11" x="5.5" y="8" rx="2.6"/><path d="M2 13.5h3.5M18.5 13.5H22M12 3.5V8"/><circle cx="12" cy="3.3" r="1"/><circle cx="12" cy="13.5" r="2.3"/>',
  coin: '<circle cx="12" cy="12" r="9.5"/><path d="M14.9 9.4c-.5-1-1.6-1.6-2.9-1.6-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.3 5.8 4.3 0 1.3-1.3 2.1-3 2.1-1.4 0-2.5-.6-3-1.6M12 5.6v12.8"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5z"/>',
  turnR: '<path d="M6 20.5V11a4 4 0 0 1 4-4h9.5M15.5 3l4 4-4 4"/>',
  turnL: '<path d="M18 20.5V11a4 4 0 0 0-4-4H4.5M8.5 3l-4 4 4 4"/>',
  north: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  turnB: '<path d="M6 20.5V9a5 5 0 0 1 10 0v9.5M12 15l4 4 4-4"/>',
  signs: '<path d="M12 3.5v9"/><path d="M7.5 8h9"/><path d="M7.5 19h9"/>',
  pyramid: '<rect x="9" y="3" width="6" height="5" rx="1.2"/><rect x="5.5" y="9.5" width="6" height="5" rx="1.2"/><rect x="12.5" y="9.5" width="6" height="5" rx="1.2"/><rect x="2" y="16" width="6" height="5" rx="1.2"/><rect x="9" y="16" width="6" height="5" rx="1.2"/><rect x="16" y="16" width="6" height="5" rx="1.2"/>',
  eyeoff: '<path d="M4 4l16 16"/><path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4"/><path d="M6.3 6.7C3.500 8.500 2 12 2 12s3.500 7 10 7c1.700 0 3.200-.5 4.500-1.200"/><path d="M9.9 9.9a3 3 0 0 0 4.200 4.200"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="3.5"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  jump: '<path d="M5 5l7 7-7 7"/><path d="M12 5l7 7-7 7"/>',
  up: '<path d="M7 10.500v10H4.500A1.500 1.500 0 0 1 3 19v-7a1.500 1.500 0 0 1 1.500-1.500z"/><path d="M7 10.500 11.500 2.800A2.700 2.700 0 0 1 14 5.500V9h5.200a2 2 0 0 1 2 2.300l-1.300 7.600a2 2 0 0 1-2 1.600H7"/>',
  down: '<path d="M17 13.500v-10h2.500A1.500 1.500 0 0 1 21 5v7a1.500 1.500 0 0 1-1.500 1.500z"/><path d="M17 13.500 12.500 21.200A2.700 2.700 0 0 1 10 18.500V15H4.800a2 2 0 0 1-2-2.300l1.300-7.600a2 2 0 0 1 2-1.600H17"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  sound: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  reset: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  sync: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  shapes: '<circle cx="7" cy="17" r="4"/><rect width="8" height="8" x="13" y="13" rx="1.8"/><path d="M12 3 7.6 10h8.8z"/>',
  cage: '<rect width="18" height="18" x="3" y="3" rx="3"/><path d="M12 3v9H3"/><path d="M12 12h9"/>',
  merge: '<rect width="11" height="11" x="3" y="10" rx="2.4"/><path d="M8 6.5V5.4A2.4 2.4 0 0 1 10.4 3h8.2A2.4 2.4 0 0 1 21 5.4v8.2a2.4 2.4 0 0 1-2.4 2.4H17.5"/>',
  path: '<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h8.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H17"/>',
  pixels: '<path d="M3 3h6v6H3z"/><path d="M15 3h6v6h-6z"/><path d="M9 9h6v6H9z"/><path d="M3 15h6v6H3z"/><path d="M15 15h6v6h-6z"/>',
  tube: '<path d="M8.5 2h7"/><path d="M14.5 2v16a2.5 2.5 0 0 1-5 0V2"/><path d="M9.5 13h5"/>',
  cards: '<rect width="12" height="15" x="8.5" y="3" rx="2.4"/><path d="M5.6 7.2 4.7 7.5a2 2 0 0 0-1.3 2.5l3 9.4a2 2 0 0 0 2.5 1.3l5-1.5"/>',
  echo: '<circle cx="12" cy="12" r="2"/><path d="M8 8a5.6 5.6 0 0 0 0 8"/><path d="M16 8a5.6 5.6 0 0 1 0 8"/><path d="M5 5a9.9 9.9 0 0 0 0 14"/><path d="M19 5a9.9 9.9 0 0 1 0 14"/>',
  crown: '<path d="M3 7.5l4.6 3.6L12 4.5l4.4 6.6L21 7.5l-2 10.5H5z"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M5.4 18.6l1.5-1.5M17.1 6.9l1.5-1.5" stroke-width="2.2"/>',
  moon: '<path d="M20 14.3A8.4 8.4 0 1 1 9.7 4 6.6 6.6 0 0 0 20 14.3z"/>',
  mine: '<circle cx="10" cy="14.5" r="6.8"/><path d="m14.8 9.7 2.4-2.4"/><path d="M16 6.1 18.4 8.5"/><path d="M18.6 5.9c.9-1 .6-2.2 1.9-2.9"/><path d="M6.9 14a3.4 3.4 0 0 1 3-3"/>',
  exit: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M3.5 12H14M10 8l4 4-4 4"/>',
  puzzle: '<path d="M9.5 4.5a2 2 0 1 1 4 0V6H18v4.5h1.5a2 2 0 1 1 0 4H18V20h-4.5v-1.5a2 2 0 1 0-4 0V20H4.5v-5.5H6a2 2 0 1 0 0-4H4.5V6h5z"/>',
  connect: '<circle cx="5" cy="5" r="2.4"/><circle cx="19" cy="19" r="2.4"/><path d="M7.4 5H16a3 3 0 0 1 3 3v8.6M5 12v4a3 3 0 0 0 3 3h3"/><circle cx="5" cy="12" r=".6"/>',
  pattern: '<circle cx="6" cy="6" r="3"/><rect x="15" y="3" width="6" height="6" rx="1.4"/><rect x="3" y="15" width="6" height="6" rx="1.4"/><path d="M16.2 16.4a1.9 1.9 0 1 1 2.6 1.9c-.6.3-.8.6-.8 1.2M18 21.4v.1"/>',
  cross: '<rect x="3" y="8.5" width="18" height="7" rx="2"/><rect x="8.5" y="3" width="7" height="18" rx="2"/>',
  fresh: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/><path d="M17.2 3v7.5M13.5 6.7H21"/>',
  duel: '<circle cx="8" cy="7.5" r="3.5"/><path d="M1.8 20a6.2 6.2 0 0 1 12.4 0"/><path d="M15 4.3a3.5 3.5 0 0 1 0 6.4"/><path d="M17.2 14.3a6.2 6.2 0 0 1 5 5.7"/>',
  who: '<circle cx="9" cy="8" r="4"/><path d="M2.5 20.5a6.5 6.5 0 0 1 11-4.7"/><path d="M16 10.8a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.8M18.5 18.6v.1"/>',
  scales: '<path d="M12 4v16M8 20.5h8M4 9l16-4"/><path d="M4 9l-2.2 5.5a2.5 2.5 0 0 0 4.4 0zM20 5l-2.2 5.5a2.5 2.5 0 0 0 4.4 0z"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  balls: '<circle cx="6.5" cy="7.5" r="3.5" fill="currentColor"/><circle cx="17.5" cy="7.5" r="3.5"/><circle cx="6.5" cy="17" r="3.5"/><circle cx="17.5" cy="17" r="3.5" fill="currentColor"/>',
  arrows: '<path d="M4 12h15M14.5 7.5L19 12l-4.500 4.500"/><path d="M8.500 3L6.500 5l2 2M14 3l-2 2 2 2M8.500 17l-2 2 2 2M14 17l-2 2 2 2"/>',
  swap: '<path d="M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
  climb: '<path d="m8 3 4 8 5-5 5 15H2z"/><path d="M4.1 15.1c2.6-1.4 5.3-1.4 7.9.5 2.6 1.9 5.2 1.9 7.8.5"/>',
  route: '<path d="M12 21s-6.5-5.4-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
  search: '<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.6-4.6"/>',
  calendar: '<rect width="18" height="17" x="3" y="4" rx="3"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/>',
  games: '<path d="M6.5 11h4"/><path d="M8.5 9v4"/><path d="M15.5 12h.01"/><path d="M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6C2.6 9.4 2 14.5 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.4-1.4a2 2 0 0 1 1.4-.6h4.4a2 2 0 0 1 1.4.6L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.5-.6-6.6-.7-7.4a4 4 0 0 0-4-3.6z"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1.6"/><rect width="7" height="7" x="14" y="3" rx="1.6"/><rect width="7" height="7" x="14" y="14" rx="1.6"/><rect width="7" height="7" x="3" y="14" rx="1.6"/>',
  hash: '<path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="m16 3-2 18"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
  receipt: '<path d="M5.5 3.5h13v17l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5z"/><path d="M9 8.5h6M9 12.5h6"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.4" cy="8.4" r=".9" fill="currentColor"/><circle cx="15.6" cy="8.4" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="8.4" cy="15.6" r=".9" fill="currentColor"/><circle cx="15.6" cy="15.6" r=".9" fill="currentColor"/>',
  ruler: '<path d="M2.5 15.5 15.5 2.5l6 6-13 13z"/><path d="m7 14 1.6 1.6M10 11l1.6 1.6M13 8l1.6 1.6"/>',
  crowd: '<circle cx="6" cy="7" r="1.7" fill="currentColor"/><circle cx="13" cy="5" r="1.7" fill="currentColor"/><circle cx="18.5" cy="10" r="1.7" fill="currentColor"/><circle cx="10" cy="12" r="1.7" fill="currentColor"/><circle cx="5" cy="17" r="1.7" fill="currentColor"/><circle cx="13" cy="19" r="1.7" fill="currentColor"/><circle cx="19" cy="17" r="1.7" fill="currentColor"/>',
  mates: '<rect x="2.5" y="7" width="8" height="10" rx="2.2"/><rect x="13.5" y="7" width="8" height="10" rx="2.2"/><path d="M10.5 12h3"/>',
  drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  spin: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  podium: '<path d="M9 21V6h6v15"/><path d="M3 21v-8h6"/><path d="M15 10h6v11"/><path d="M2 21h20"/>',
  approx: '<path d="M4 9.5c2.7-3 5.3-3 8 0s5.3 3 8 0"/><path d="M4 16.5c2.7-3 5.3-3 8 0s5.3 3 8 0"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  steps: '<path d="M3 20h4.5v-5H12v-5h4.5V5H21"/>',
  half: '<circle cx="12" cy="12" r="9.5"/><path d="M12 2.5v19"/><path d="M12 7h7.6M12 12h9.5M12 17h7.6"/>',
  order: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M3.5 5l1.5-1v4M3.2 11.2c.2-1 2.6-1.200 2.600.2 0 .9-2.600 1.500-2.600 2.600h2.800M3.300 16.200h2.500l-1.500 1.800c1.300-.1 1.800.6 1.700 1.300-.2 1.300-2.300 1.300-2.800.3"/>',
  palette: '<path d="M12 2.5a9.500 9.500 0 1 0 0 19c1.400 0 2.100-1 2.100-2 0-1.500-1.300-1.800-1.300-3 0-1 .8-1.700 1.900-1.700H17a4.500 4.500 0 0 0 4.500-4.500C21.500 6 17.200 2.500 12 2.500z"/><circle cx="7.5" cy="11.5" r="1.1"/><circle cx="10.5" cy="7.2" r="1.1"/><circle cx="15.500" cy="7.700" r="1.1"/>',
  users: '<circle cx="9" cy="8" r="3.600"/><path d="M2.500 20.500c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6"/><path d="M15.800 4.700a3.600 3.600 0 0 1 0 6.600M18 14.900c2.100.8 3.500 2.800 3.500 5.600"/>',
  pen: '<path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 3L8 18.500z"/><path d="M14.500 6l3.500 3.500"/><path d="M12 20h8"/>',
  fork: '<path d="M12 21v-7"/><path d="M12 14c0-4-6-3-6-9"/><path d="M12 14c0-4 6-3 6-9"/><path d="M3 8l3-3 3 3"/><path d="M15 8l3-3 3 3"/>',
  coach: '<path d="M2 9.5 12 5l10 4.5L12 14 2 9.5z"/><path d="M6 11.4V16c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-4.6"/><path d="M22 9.5V15"/>',
  medal: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  dumbbell: '<path d="M6.5 6v12"/><path d="M17.5 6v12"/><path d="M3 9v6"/><path d="M21 9v6"/><path d="M6.5 12h11"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/>',
  unlock: '<rect width="16" height="10" x="4" y="11" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/>',
  towers: '<path d="M2.5 20h19M7 20V5M17 20V5"/><path d="M3.5 16.5h7M4.5 13h5M5.5 9.5h3M14 16.5h6"/>',
  magic: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/><path d="M11 12h2M12 11v2"/>',
  boxes: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 10.5h9M12 3v18M12 15h9"/>',
  slide: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 12h18M12 3v9"/><path d="M8 16.5h7M12.5 14l2.5 2.5-2.5 2.5"/>',
  dart: '<circle cx="10.5" cy="13.5" r="8"/><circle cx="10.5" cy="13.5" r="3.6"/><path d="M10.5 13.5 20 4M17 3.5v3.5h3.5"/>',
  bridge: '<path d="M2 17.5h20M5 17.5V8M19 17.5V8M5 9c3.5 5 10.500 5 14 0M9.500 12.300v5.200M14.500 12.300v5.200"/>',
  pipe: '<path d="M3 7.500h6.500a5 5 0 0 1 5 5V21M3 4v7M11 21h7"/><path d="M19 5.500c1.300 1.600 2 2.600 2 3.500a2 2 0 0 1-4 0c0-.900.700-1.900 2-3.500z"/>',
  steppath: '<path d="M5.500 7.500v5h6.500v5h4"/><circle cx="5.500" cy="5" r="2.300"/><circle cx="18.500" cy="17.500" r="2.300"/>',
};
const icon = (name, size = 20, fill = false) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${fill ? 1.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name] || ''}</svg>`;

/* the app mark: a small "neuron" made of dots */
const LOGO = `<svg class="logo" width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
  <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b7bff"/><stop offset="1" stop-color="#4da3ff"/></linearGradient></defs>
  <rect x="2" y="2" width="60" height="60" rx="17" fill="url(#lg)"/>
  <g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9">
    <line x1="32" y1="32" x2="32" y2="15"/><line x1="32" y1="32" x2="46.7" y2="23.5"/><line x1="32" y1="32" x2="46.7" y2="40.5"/>
    <line x1="32" y1="32" x2="32" y2="49"/><line x1="32" y1="32" x2="17.3" y2="40.5"/><line x1="32" y1="32" x2="17.3" y2="23.5"/>
  </g>
  <circle cx="32" cy="32" r="6.5" fill="#fff"/>
  <circle cx="32" cy="15" r="4.2" fill="#fff"/><circle cx="46.7" cy="23.5" r="4.2" fill="#ffd166"/><circle cx="46.7" cy="40.5" r="4.2" fill="#fff"/>
  <circle cx="32" cy="49" r="4.2" fill="#fff"/><circle cx="17.3" cy="40.5" r="4.2" fill="#7ef0d3"/><circle cx="17.3" cy="23.5" r="4.2" fill="#fff"/>
</svg>`;
