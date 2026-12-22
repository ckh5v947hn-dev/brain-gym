'use strict';
/* Sync: the same progress on all of the player's devices.
   Each device writes only its own small record online, under a secret code that the player types once on every device.
   Reading all records of a code and merging them gives the shared progress:
   the best stars, scores and times win; counters (questions, rounds, days, plays) add up; a reset wins over older progress.
   The database and its safety rules are described in sync/README.txt. */

const SYNC_URL = 'https://brain-gym-mfolv7-default-rtdb.europe-west1.firebasedatabase.app';   // empty = sync is not set up
const SYNC_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // code letters: no 0 O 1 I L, easy to read and to type
const SYNC_PROGRESS = ['levels', 'times', 'games', 'days', 'totals', 'marks', 'topics'];

const syncNum = x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0);
const syncZero = () => ({ totals: { answered: 0, correct: 0, seconds: 0, rounds: 0 }, days: {}, plays: {}, ta: {}, tc: {} });     // ta, tc: per topic answered and correct
const syncDayAgo = (n, from) => { const d = from ? new Date(from + 'T12:00:00') : new Date(); d.setDate(d.getDate() - n); return dayKey(d); };
const syncGame = (data, id) => {
  if (!data.games[id]) data.games[id] = { d: 0, plays: 0, best: [0, 0, 0, 0] };
  if (!Array.isArray(data.games[id].best)) data.games[id].best = [0, 0, 0, 0];
  return data.games[id];
};
function syncRandom(n, abc) {
  const v = new Uint32Array(n);
  crypto.getRandomValues(v);
  let s = '';
  for (let i = 0; i < n; i++) s += abc[v[i] % abc.length];
  return s;
}

/* what this device added by itself = what it has now minus what the other devices added (as last seen) */
function syncMine(data, others) {
  const o = others || syncZero(), m = syncZero();
  for (const k of Object.keys(m.totals)) m.totals[k] = Math.max(0, syncNum((data.totals || {})[k]) - syncNum((o.totals || {})[k]));
  for (const k of Object.keys(data.days || {})) { const v = syncNum(data.days[k]) - syncNum((o.days || {})[k]); if (v > 0) m.days[k] = v; }
  for (const id of Object.keys(data.games || {})) { const v = syncNum((data.games[id] || {}).plays) - syncNum((o.plays || {})[id]); if (v > 0) m.plays[id] = v; }
  for (const id of Object.keys(data.topics || {})) {
    const t = data.topics[id] || {}, a = syncNum(t.a) - syncNum((o.ta || {})[id]), c = syncNum(t.c) - syncNum((o.tc || {})[id]);
    if (a > 0) m.ta[id] = a;
    if (c > 0) m.tc[id] = c;
  }
  return m;
}

/* the record a device writes online */
function syncRecord(data, others, today) {
  const best = {};
  for (const id of Object.keys(data.games || {})) best[id] = (data.games[id].best || []).slice(0, 4);
  // the record must stay small: days from more than about a year ago, and yesterday's workout parts, stay at home
  today = today || dayKey();
  const old = syncDayAgo(400, today), mine = syncMine(data, others), marks = {};
  for (const k of Object.keys(mine.days)) if (k < old) delete mine.days[k];
  for (const k of Object.keys(data.marks || {})) {
    if (k.startsWith('w:') && !k.startsWith('w:' + today + ':')) continue;
    if (/^(wd|dc|dp|mr):/.test(k) && k.slice(3) < old) continue;
    marks[k] = data.marks[k];
  }
  return { v: 1, epoch: Math.floor(syncNum(data.epoch)), levels: data.levels, times: data.times, best, bestStreak: syncNum(data.bestStreak), marks, mine };
}

/* Merges the records of the other devices into this device's progress.
   local: the progress here · othersPrev: what the others had added at the last sync · records: { device id: record }.
   Returns { data, others, wiped } and never changes what it was given. */
function syncMerge(local, othersPrev, myId, records) {
  const data = JSON.parse(JSON.stringify(local));
  const all = [];
  for (const id of Object.keys(records || {})) {
    const r = records[id];
    if (r && typeof r === 'object' && !Array.isArray(r)) all.push({ id, r, epoch: Math.floor(syncNum(r.epoch)) });
  }
  const epoch = Math.max(Math.floor(syncNum(data.epoch)), ...all.map(x => x.epoch));
  let wiped = false;
  if (Math.floor(syncNum(data.epoch)) < epoch) {       // the progress was reset on another device: start clean here too
    data.levels = { easy: [], medium: [], hard: [], extra: [] };
    data.times = {}; data.days = {}; data.bestStreak = 0;
    data.totals = syncZero().totals;
    for (const id of Object.keys(data.games || {})) { data.games[id].plays = 0; data.games[id].best = [0, 0, 0, 0]; delete data.games[id].auto; }
    data.marks = {}; data.topics = {};
    if (Array.isArray(data.mistakes)) data.mistakes = [];
    if (data.log) { data.log = {}; data.coach = {}; }
    if (Array.isArray(data.seen)) data.seen = [];
    if (Array.isArray(data.recent)) { data.recent = []; data.hist = {}; }
    othersPrev = null; wiped = true;
  }
  data.epoch = epoch;
  if (!data.games) data.games = {};
  if (!data.marks || typeof data.marks !== 'object') data.marks = {};
  const mine = syncMine(data, othersPrev), others = syncZero();

  for (const x of all) {
    if (x.id === myId || x.epoch !== epoch) continue;       // my own old record, or one from before a reset
    const r = x.r, m = (r.mine && typeof r.mine === 'object') ? r.mine : {};
    // counters add up
    for (const k of Object.keys(others.totals)) others.totals[k] += syncNum((m.totals || {})[k]);
    for (const k of Object.keys(m.days || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) others.days[k] = (others.days[k] || 0) + syncNum(m.days[k]);
    for (const g of Object.keys(m.plays || {})) if (/^[a-z0-9]{1,20}$/.test(g)) others.plays[g] = (others.plays[g] || 0) + syncNum(m.plays[g]);
    for (const g of Object.keys(m.ta || {})) if (/^[a-z]{2,8}$/.test(g)) others.ta[g] = (others.ta[g] || 0) + syncNum(m.ta[g]);
    for (const g of Object.keys(m.tc || {})) if (/^[a-z]{2,8}$/.test(g)) others.tc[g] = (others.tc[g] || 0) + syncNum(m.tc[g]);
    // marks only go up
    for (const k of Object.keys(r.marks || {})) {
      const v = Math.floor(syncNum(r.marks[k]));
      if (v && v < 1e6 && /^[a-z]{1,3}:[a-z0-9:-]{1,24}$/.test(k) && v > syncNum(data.marks[k])) data.marks[k] = v;
    }
    // the best results win
    for (const diff of Object.keys(data.levels)) {
      const theirs = Array.isArray((r.levels || {})[diff]) ? r.levels[diff] : [];
      for (let i = 0; i < Math.min(theirs.length, 25); i++) {
        const s = Math.min(3, Math.floor(syncNum(theirs[i])));
        while (data.levels[diff].length <= i) data.levels[diff].push(0);
        if (s > (data.levels[diff][i] || 0)) data.levels[diff][i] = s;
      }
    }
    for (const k of Object.keys(r.times || {})) {
      const t = syncNum(r.times[k]);
      if (t && /^(easy|medium|hard|extra)-\d{1,2}$/.test(k) && (!data.times[k] || t < data.times[k])) data.times[k] = t;
    }
    for (const g of Object.keys(r.best || {})) {
      if (!/^[a-z0-9]{1,20}$/.test(g) || !Array.isArray(r.best[g])) continue;
      const here = syncGame(data, g);
      for (let d = 0; d < 4; d++) here.best[d] = Math.max(syncNum(here.best[d]), syncNum(r.best[g][d]));
    }
    data.bestStreak = Math.max(syncNum(data.bestStreak), Math.floor(syncNum(r.bestStreak)));
  }

  for (const k of Object.keys(others.totals)) data.totals[k] = mine.totals[k] + others.totals[k];
  const days = {};
  for (const k of new Set([...Object.keys(mine.days), ...Object.keys(others.days)])) days[k] = (mine.days[k] || 0) + (others.days[k] || 0);
  data.days = days;
  for (const g of new Set([...Object.keys(mine.plays), ...Object.keys(others.plays)])) syncGame(data, g).plays = (mine.plays[g] || 0) + (others.plays[g] || 0);
  const topics = {};
  for (const g of new Set([...Object.keys(mine.ta), ...Object.keys(mine.tc), ...Object.keys(others.ta), ...Object.keys(others.tc)])) {
    const a = (mine.ta[g] || 0) + (others.ta[g] || 0), c = (mine.tc[g] || 0) + (others.tc[g] || 0);
    if (a > 0 || c > 0) topics[g] = { a: Math.max(a, c), c };
  }
  data.topics = topics;
  return { data, others, wiped };
}

/* makes target equal to source without replacing target itself (a screen may still be holding it) */
function syncInto(target, source) {
  if (Array.isArray(target)) { target.length = 0; for (const v of source) target.push(v); return; }
  for (const k of Object.keys(target)) if (!(k in source)) delete target[k];
  for (const k of Object.keys(source)) {
    const a = target[k], b = source[k];
    if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) syncInto(a, b);
    else target[k] = (b && typeof b === 'object') ? JSON.parse(JSON.stringify(b)) : b;
  }
}
const syncView = data => JSON.stringify([SYNC_PROGRESS.map(k => data[k]), data.bestStreak, data.epoch]);

const Sync = {
  status: 'off',            // off · busy · ok · offline · error
  running: false, again: false, timer: null, applying: false, lastOk: 0,

  url() { return (typeof window !== 'undefined' && window.__SYNC_URL__) || SYNC_URL; },
  ready() { return !!this.url(); },
  cfg() { return (Store.data && Store.data.sync) || null; },
  on() { const c = this.cfg(); return !!(this.ready() && c && c.on && c.code && c.id); },
  newCode() { return syncRandom(12, SYNC_ABC); },
  clean(text) { return String(text || '').toUpperCase().split('').filter(ch => SYNC_ABC.includes(ch)).join('').slice(0, 12); },
  pretty(code) { return String(code || '').replace(/(.{4})(?=.)/g, '$1-'); },

  /* turns sync on with a new or a typed code */
  start(code) {
    const old = this.cfg() || {};
    Store.data.sync = {
      on: true, code,
      id: old.id || syncRandom(10, 'abcdefghijklmnopqrstuvwxyz0123456789'),
      others: old.code === code ? (old.others || null) : null,      // same code as before: nothing is counted twice
      at: 0,
    };
    this.status = 'busy';
    Store.save();
    this.kick(0);
  },
  stop() {
    const c = this.cfg();
    clearTimeout(this.timer);
    if (c) { c.on = false; Store.save(); }
    this.status = 'off';
    this.changed();
  },
  /* does any device use this code yet? */
  async exists(code) {
    const raw = await this.api('GET', '/saves/' + code);
    return !!(raw && typeof raw === 'object' && Object.keys(raw).length);
  },

  kick(ms) {
    if (!this.on()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), ms == null ? 1200 : ms);
  },
  wake() { if (this.on() && Date.now() - this.lastOk > 15000) this.kick(200); },

  async api(method, path, body) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(this.url() + path + '.json', { method, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, cache: 'no-store' });
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  },

  /* one round: read all devices' records, merge them into the progress here, write this device's record */
  async run() {
    if (!this.on()) return;
    if (this.running) { this.again = true; return; }
    this.running = true; this.again = false; this.status = 'busy'; this.changed();
    const c = this.cfg();
    try {
      const raw = (await this.api('GET', '/saves/' + c.code)) || {};
      if (this.cfg() !== c || !c.on) return;                       // switched off or changed while waiting
      const records = {};
      for (const k of Object.keys(raw)) { try { records[k] = JSON.parse(raw[k].data); } catch (e) { /* skip a broken record */ } }

      const before = syncView(Store.data);
      const m = syncMerge(Store.data, c.others, c.id, records);
      for (const k of SYNC_PROGRESS) syncInto(Store.data[k], m.data[k]);
      if (m.wiped) { Store.data.mistakes.length = 0; Store.data.seen.length = 0; Store.data.recent = []; Store.data.hist = {}; Store.data.open = {}; Store.data.log = {}; Store.data.coach = {}; }
      Store.data.epoch = m.data.epoch;
      Store.data.bestStreak = Math.max(m.data.bestStreak || 0, Store.streak());
      c.others = m.others; c.at = Date.now();
      const changed = syncView(Store.data) !== before;
      if (changed && typeof Badges !== 'undefined') Badges.settle();
      this.applying = true; Store.save(); this.applying = false;

      const mine = JSON.stringify(syncRecord(Store.data, c.others));
      if (!raw[c.id] || raw[c.id].data !== mine) await this.api('PUT', '/saves/' + c.code + '/' + c.id, { t: Date.now(), data: mine });
      this.status = 'ok'; this.lastOk = Date.now();
      if (changed) this.refresh();
    } catch (e) {
      const off = (typeof navigator !== 'undefined' && navigator.onLine === false) || (e && (e.name === 'AbortError' || e instanceof TypeError));
      this.status = off ? 'offline' : 'error';
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.run(), 45000);            // try again later
    } finally {
      this.applying = false; this.running = false;
      this.changed();
      if (this.again) this.kick(300);
    }
  },

  /* a short line for the settings window */
  line() {
    const c = this.cfg();
    if (!this.on()) return 'Off';
    if (this.status === 'busy') return 'Syncing…';
    if (this.status === 'offline') return 'No internet. It will sync later.';
    if (this.status === 'error') return 'Sync problem. It will try again.';
    if (!c.at) return 'Waiting…';
    const min = Math.floor((Date.now() - c.at) / 60000);
    return 'Synced ' + (min < 1 ? 'just now' : min < 60 ? min + ' min ago' : min < 1440 ? Math.floor(min / 60) + ' h ago' : Math.floor(min / 1440) + ' d ago');
  },
  /* the settings window shows the state; the open screen shows the new numbers */
  changed() { if (typeof UI !== 'undefined' && UI.modal && UI.modal.onSync) UI.modal.onSync(); },
  refresh() {
    if (typeof UI === 'undefined' || UI.modal || !UI.root) return;
    if (['home', 'map', 'stats', 'tricks', 'practice', 'tables', 'games', 'daily', 'check', 'puzzle', 'plMap', 'coach'].includes(UI.cur.name)) { const y = UI.root.scrollTop; go(UI.cur.name, UI.cur.arg); UI.root.scrollTop = y; }
  },
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('online', () => Sync.kick(300));
  window.addEventListener('focus', () => Sync.wake());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Sync.wake(); });
  setInterval(() => { if (!document.hidden) Sync.wake(); }, 60000);      // while the game is open: look once a minute
}
