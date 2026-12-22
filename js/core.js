'use strict';
/* Saved progress, sounds and icons. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DAILY_GOAL = 5;

/* ---------- saved progress ---------- */
const Store = {
  key: 'braingym.v1',
  data: null,
  blank() {
    return {
      v: 1,
      levels: { easy: [], medium: [], hard: [], extra: [] },   // stars per level (0 = not passed)
      times: {},                                                  // best time per level
      games: {},                                                  // { id: { d, plays, best: [..4] } }
      days: {},                                                   // rounds finished per day
      bestStreak: 0,
      totals: { answered: 0, correct: 0, seconds: 0, rounds: 0 },
      settings: { sound: true, unlockAll: false },
      last: { diff: 'easy' },
      epoch: 0,                                                   // goes up at every reset, so a reset reaches the other devices
      sync: null,                                                 // { on, code, id, others, at } once sync was switched on
    };
  },
  load() {
    let d = null;
    try {
      if (window.__NATIVE__) { if (window.__SAVED__ && typeof window.__SAVED__ === 'object') d = window.__SAVED__; }
      else { const raw = localStorage.getItem(this.key); if (raw) d = JSON.parse(raw); }
    } catch (e) { d = null; }
    const b = this.blank();
    if (d && typeof d === 'object') {
      for (const k of Object.keys(b)) {
        if (d[k] === undefined || d[k] === null) continue;
        b[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) ? Object.assign(b[k], d[k]) : d[k];
      }
    }
    this.data = b;
  },
  save() {
    const s = JSON.stringify(this.data);
    if (!window.__NATIVE__) { try { localStorage.setItem(this.key, s); } catch (e) { /* ignore */ } }
    try { if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.save) window.webkit.messageHandlers.save.postMessage(s); } catch (e) { /* ignore */ }
    if (typeof Sync !== 'undefined' && !Sync.applying) Sync.kick();      // tell the other devices soon
  },
  reset() {
    const old = this.data || {};
    this.data = this.blank();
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
  unlocked(diff, i) { return i === 0 || this.data.settings.unlockAll || this.levelStars(diff, i - 1) > 0; },
  /* the next level to play: first unfinished one in the difficulty played last */
  nextLevel() {
    const order = [this.data.last.diff, ...DIFFS.map(d => d.id).filter(id => id !== this.data.last.diff)];
    for (const diff of order) {
      for (let i = 0; i < 25; i++) if (this.levelStars(diff, i) === 0) return { diff, idx: i };
    }
    return { diff: this.data.last.diff, idx: 24 };
  },
  streak() {
    let n = 0; const d = new Date();
    if (!this.data.days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (this.data.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
  today() { return this.data.days[dayKey()] || 0; },
  round(answered, correct, seconds) {
    const t = this.data.totals;
    t.answered += answered; t.correct += correct; t.seconds += Math.round(seconds); t.rounds += 1;
    this.data.days[dayKey()] = (this.data.days[dayKey()] || 0) + 1;
    this.data.bestStreak = Math.max(this.data.bestStreak, this.streak());
  },
  finishLevel(diff, idx, stars, seconds, correct) {
    const arr = this.data.levels[diff];
    while (arr.length <= idx) arr.push(0);
    const before = arr[idx] || 0;
    arr[idx] = Math.max(before, stars);
    const k = diff + '-' + idx;
    if (stars > 0 && (!this.data.times[k] || seconds < this.data.times[k])) this.data.times[k] = Math.round(seconds * 10) / 10;
    this.data.last.diff = diff;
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
  finishGame(id, d, score, answered, correct, seconds) {
    const g = this.game(id);
    const before = g.best[d] || 0;
    g.plays += 1; g.d = d;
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
  play(name) {
    if (window.__TEST__ || !Store.data || !Store.data.settings.sound) return;
    try {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const t = this.ctx.currentTime + 0.005;
      switch (name) {
        case 'key': this.tone(880, t, 0.035, 'sine', 0.035); break;
        case 'ok': this.tone(660, t, 0.09, 'sine', 0.11); this.tone(990, t + 0.075, 0.16, 'sine', 0.11); break;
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
const sfx = n => Sfx.play(n);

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
  signs: '<path d="M12 3.5v9"/><path d="M7.5 8h9"/><path d="M7.5 19h9"/>',
  pyramid: '<rect x="9" y="3" width="6" height="5" rx="1.2"/><rect x="5.5" y="9.5" width="6" height="5" rx="1.2"/><rect x="12.5" y="9.5" width="6" height="5" rx="1.2"/><rect x="2" y="16" width="6" height="5" rx="1.2"/><rect x="9" y="16" width="6" height="5" rx="1.2"/><rect x="16" y="16" width="6" height="5" rx="1.2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  sound: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  reset: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  sync: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  unlock: '<rect width="16" height="10" x="4" y="11" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/>',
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
