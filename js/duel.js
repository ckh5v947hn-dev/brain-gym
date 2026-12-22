'use strict';
/* Challenge a friend, the part without screens.
   A challenge is a small link. It holds what to play, a seed (it gives both players exactly the same questions) and the score to beat,
   so the friend can play it even when our database can not be reached. Every challenge also has its own secret 12-letter code:
   under that code each player leaves one tiny record online { name, score, time }, and so both see who won without sending anything back.
   The database is the one of sync.js (see sync/README.txt). */

const DUEL_WEB = 'https://ckh5v947hn-dev.github.io/brain-gym/';      // the page a link opens

const Duel = {
  GEN: 1,                      // goes up when the makers of questions change: an older link would then show other questions (tests/duel_test.js watches this)
  HOST: 'challenger',          // the online record of the one who sent the challenge
  KEEP: 30, MAX: 20, CROWD: 30,      // days a challenge stays, how many are kept, how many players one can have

  /* ---------- what is played: k = 'm' ten sums, 'g' a mind game (most points), 'b' one puzzle board (fastest) ---------- */
  games: () => GAMES.filter(g => g.id !== 'merge' && !BOARDS.has(g.id)),      // Merge can go on for days
  boards: () => GAMES.filter(g => BOARDS.has(g.id)),
  valid(o) {
    const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    if (!o || !int(o.d, 0, 3) || !/^[a-z0-9]{4,10}$/.test(o.seed)) return false;
    if (o.k === 'm') return int(o.lv, 0, 25);
    return o.lv === 0 && (o.k === 'g' ? o.id !== 'merge' && GAMES.some(g => g.id === o.id) : o.k === 'b' && BOARDS.has(o.id));
  },
  /* a new one. lv: 1 to 25 = the questions of that math level, 0 = a mix of the whole difficulty */
  make: o => ({ c: Sync.newCode(), k: o.k, id: o.k === 'm' ? '' : o.id, d: o.d, lv: o.lv || 0, seed: o.seed || newSeed(), me: Duel.HOST, from: '', mine: o.mine || null, all: {}, at: dayKey(), out: false, sent: false, seen: 0 }),
  questions: D => withSeed(D.seed, () => D.lv ? levelSet(DIFFS[D.d].id, D.lv - 1) : makeSet(poolGen(D.d), QUESTIONS_PER_LEVEL)),
  game: D => GAMES.find(g => g.id === D.id),
  name: D => D.k === 'm' ? 'Mental math' : Duel.game(D).name,
  icon: D => D.k === 'm' ? 'target' : Duel.game(D).icon,
  color: D => D.k === 'm' ? DIFFS[D.d].color : Duel.game(D).color,
  /* a few words about it */
  note: D => DIFFS[D.d].name + (D.lv ? ` · Level ${D.lv}` : D.k === 'g' && BOARDS.has(D.id) ? ' · against the clock' : ''),
  rule: D => ({ m: 'More right answers win. The same number? Then the faster one wins.', g: 'The higher score wins.', b: 'One board. Whoever solves it faster wins.' })[D.k],

  /* ---------- scores: { s: right answers or points, t: time in tenths of a second } ---------- */
  score: (k, s, secs) => ({ s: k === 'b' ? 0 : clamp(Math.round(s) || 0, 0, 1e7), t: k === 'g' ? 0 : clamp(Math.round(secs * 10) || 0, 1, 360000) }),
  okScore: (k, r) => !!r && Number.isInteger(r.s) && Number.isInteger(r.t) && r.s >= 0 && r.s <= (k === 'm' ? QUESTIONS_PER_LEVEL : k === 'b' ? 0 : 1e7) && (k === 'g' ? r.t === 0 : r.t >= 1 && r.t <= 360000),
  /* above 0: a is better, 0: a draw */
  cmp: (k, a, b) => k === 'm' ? (a.s - b.s) || (b.t - a.t) : k === 'g' ? a.s - b.s : b.t - a.t,
  time: t => t >= 600 ? `${Math.floor(t / 600)}:${String(Math.floor(t % 600 / 10)).padStart(2, '0')}` : `${(t / 10).toFixed(1)}s`,
  /* the big part and the small part of a score */
  parts(D, r) {
    if (D.k === 'm') return [`${r.s} of ${QUESTIONS_PER_LEVEL}`, `in ${this.time(r.t)}`];
    if (D.k === 'b') return [this.time(r.t), 'to solve it'];
    const u = this.game(D).unit; return [r.s.toLocaleString('en-US') + (u === '%' ? '%' : ''), u === '%' ? '' : u];
  },
  words(D, r) { const [a, b] = this.parts(D, r); return D.k === 'b' ? `solved in ${a}` : b ? `${a} ${b}` : a; },
  /* how far apart two scores are, for the line under the result */
  gap(D, a, b) {
    const n = Math.abs(a.s - b.s), t = Math.abs(a.t - b.t), secs = `${t < 100 ? (t / 10).toFixed(1) + ' seconds' : t < 595 ? Math.round(t / 10) + ' seconds' : this.time(t) + ' minutes'} faster`;
    if (D.k === 'g') return n ? `${n.toLocaleString('en-US')}${D.id && this.game(D).unit === '%' ? '%' : ''} more` : 'the same score';
    return D.k === 'm' && n ? `${n} more right` : t ? secs : 'the same time';
  },
  /* everybody who has played, the best first */
  rows(D) {
    const l = Object.keys(D.all).map(p => ({ p, n: D.all[p].n || (p === this.HOST ? 'Your friend' : 'A friend'), s: D.all[p].s, t: D.all[p].t }));
    if (D.mine) l.push({ p: D.me, me: true, n: 'You', s: D.mine.s, t: D.mine.t });
    return l.sort((a, b) => this.cmp(D.k, b, a) || (b.me ? 1 : 0) - (a.me ? 1 : 0));
  },
  others: D => Object.keys(D.all).length,
  /* 1 = I am ahead of everybody, 0 = a draw at the top, -1 = somebody is better, null = nobody else has played */
  state(D) {
    if (!D.mine || !this.others(D)) return null;
    const best = Object.values(D.all).reduce((a, r) => !a || this.cmp(D.k, r, a) > 0 ? r : a, null);
    return Math.sign(this.cmp(D.k, D.mine, best));
  },

  /* ---------- names: they come from other people, so only harmless letters stay ---------- */
  clean: s => [...String(s === null || s === undefined ? '' : s).normalize('NFC').replace(/[<>&"'`\\/{}=\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 14).join('').trim(),
  hex: s => [...new TextEncoder().encode(s)].map(b => b.toString(16).padStart(2, '0')).join(''),
  unhex(h) { try { return this.clean(new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array((h.match(/../g) || []).map(x => parseInt(x, 16))))); } catch (e) { return ''; } },

  /* ---------- the link: letters, numbers and minus signs only, so no chat app breaks it ---------- */
  sum: s => strHash('brain gym ' + s).toString(36),
  code(D, name) {
    const s = [this.GEN, D.k, D.id || 'x', D.d, D.lv, D.seed, D.mine.s, D.mine.t, D.c, this.hex(this.clean(name)) || 'x'].join('-');
    return s + '-' + this.sum(s);
  },
  link(D, name) { return DUEL_WEB + '#vs=' + this.code(D, name); },
  /* reads a link, or a whole message with a link in it: { D } or { bad: 'none' | 'broken' | 'old' | 'new' } */
  read(text) {
    const m = /[#?&]vs=([0-9A-Za-z-]+)/.exec(String(text || '')) || /^\s*(\d+-[mgb]-[0-9A-Za-z-]+)\s*$/.exec(String(text || ''));
    if (!m) return { bad: 'none' };
    const p = m[1].split('-'), num = x => /^\d{1,8}$/.test(x) ? +x : NaN, gen = num(p[0]);
    if (p.length !== 11 || p[10] !== this.sum(p.slice(0, 10).join('-'))) return { bad: 'broken' };
    if (gen !== this.GEN) return { bad: gen > this.GEN ? 'new' : gen >= 0 ? 'old' : 'broken' };
    const D = this.make({ k: p[1], id: p[2], d: num(p[3]), lv: num(p[4]), seed: p[5] }), r = { s: num(p[6]), t: num(p[7]) };
    if (!this.valid(D) || !this.okScore(D.k, r) || Sync.clean(p[8]) !== p[8] || p[8].length !== 12) return { bad: 'broken' };
    D.c = p[8]; D.from = p[9] === 'x' ? '' : this.unhex(p[9]);
    D.me = syncRandom(10, 'abcdefghijklmnopqrstuvwxyz0123456789'); D.out = true;
    D.all[this.HOST] = { n: D.from, s: r.s, t: r.t };
    return { D };
  },
  /* the message that goes with the link */
  invite(D, name) {
    const what = D.k === 'm' ? `10 sums in my head (${this.note(D)})` : `${this.name(D)} (${this.note(D)})`;
    return `Can you beat me? ${what}: ${this.words(D, D.mine)}.\nYou get the same ${D.k === 'b' ? 'board' : 'questions'}. No app, no account:\n${this.link(D, name)}`;
  },
  /* what the friend can send back */
  answer(D) {
    const st = this.state(D);
    return `${st > 0 ? 'I beat you!' : st < 0 ? 'You win this one.' : 'A draw!'} ${this.name(D)} (${this.note(D)}): ${this.words(D, D.mine)}.`;
  },

  /* ---------- the challenges on this device ---------- */
  list: () => Store.data.duels,
  find(c) { return this.list().find(D => D.c === c) || null; },
  /* one that was sent or opened, newest first */
  shown() { return this.list().filter(D => D.out); },
  waiting() { return this.shown().filter(D => !D.mine); },
  news() { return this.shown().filter(D => D.mine && this.others(D) > D.seen); },
  add(D) {
    const l = this.list().filter(x => x.c !== D.c && x.out);              // one that was never sent is forgotten
    l.unshift(D); Store.data.duels = l.slice(0, this.MAX); Store.save(true);
    return this.find(D.c);
  },
  /* opens a challenge from a link; one that is here already stays as it is */
  open(text) {
    const r = this.read(text); if (r.bad) return r;
    const old = this.find(r.D.c); if (old) return { D: old };
    return { D: this.add(r.D) };
  },
  /* my round is over. Only the first try counts. A new challenge of mine still has to be sent (publish) */
  finish(D, r) {
    if (D.mine) return false;
    D.mine = r; D.seen = this.others(D);
    if (D.out) { this.count(); this.won(D); }
    if (!this.find(D.c)) this.add(D);
    Store.save(); this.send(D);
    return true;
  },
  /* the player shares the link: from now on it is a real challenge */
  publish(D, name) {
    name = this.clean(name); if (name !== Store.data.settings.name) { Store.data.settings.name = name; D.sent = false; }
    if (!D.out) { D.out = true; this.count(); }
    Store.save(); return this.send(D);
  },
  count() { Store.mark('vs:n', Store.markOf('vs:n') + 1); },
  /* a won challenge counts once */
  won(D) { if (!D.cup && this.state(D) > 0) { D.cup = true; Store.mark('vs:w', Store.markOf('vs:w') + 1); } },

  /* ---------- online ---------- */
  record: (D, name) => ({ t: Date.now(), data: JSON.stringify({ vs: 1, n: Duel.clean(name), s: D.mine.s, t: D.mine.t }) }),
  /* the records of the other players that make sense */
  others_(D, raw) {
    const out = {};
    for (const p of Object.keys(raw && typeof raw === 'object' ? raw : {}).slice(0, this.CROWD * 2)) {
      if (p === D.me || !/^[a-z0-9]{10}$/.test(p) || Object.keys(out).length >= this.CROWD) continue;
      let x = null; try { x = JSON.parse(raw[p].data); } catch (e) { continue; }
      if (x && x.vs === 1 && this.okScore(D.k, x)) out[p] = { n: this.clean(x.n), s: x.s, t: x.t };
    }
    return out;
  },
  /* leaves my result online; when there is no internet it is tried again later */
  flying: {},
  async send(D) {
    if (!D.out || !D.mine || D.sent || !Sync.ready()) return D.sent;
    if (this.flying[D.c]) return this.flying[D.c];
    const go_ = async () => { try { await Sync.api('PUT', `/saves/${D.c}/${D.me}`, this.record(D, Store.data.settings.name)); D.sent = true; if (this.find(D.c) === D) Store.save(true); } catch (e) { /* later */ } return D.sent; };
    const p = this.flying[D.c] = go_(); p.then(() => { delete this.flying[D.c]; });
    return p;
  },
  /* asks who has played by now; true = there is something new */
  async look(D) {
    let raw = null; try { raw = await Sync.api('GET', '/saves/' + D.c); } catch (e) { return false; }
    if (this.find(D.c) !== D) return false;
    const now = this.others_(D, raw), next = Object.assign({}, D.all, now), was = JSON.stringify(D.all);
    if (JSON.stringify(next) === was) return false;
    D.all = next; this.won(D); Store.save(true);
    return true;
  },
  last: 0, running: false,
  /* now and then: sends what could not be sent, and looks at the challenges of the last two weeks */
  async check(now) {
    if (this.running || !Sync.ready() || (!now && Date.now() - this.last < 45000)) return;
    const l = this.shown().filter(D => D.mine && (!D.sent || (D.me === this.HOST && D.at >= dayPlus(-14)))).slice(0, 10); if (!l.length) return;
    this.running = true; this.last = Date.now();
    try {
      const fresh = [];
      await Promise.all(l.map(async D => { await this.send(D); const had = this.others(D); if (await this.look(D) && this.others(D) > had) fresh.push(D); }));
      if (fresh.length && this.onNews) this.onNews(fresh);
    } finally { this.running = false; }
  },
  /* challenges older than a month go away, here and online */
  tidy() {
    const old = this.list().filter(D => D.at < dayPlus(-this.KEEP)); if (!old.length) return;
    Store.data.duels = this.list().filter(D => D.at >= dayPlus(-this.KEEP)); Store.save(true);
    if (Sync.ready()) old.forEach(D => (D.me === this.HOST ? [D.me, ...Object.keys(D.all)] : [D.me]).forEach(p => { Sync.api('DELETE', `/saves/${D.c}/${p}`).catch(() => {}); }));
  },
};
