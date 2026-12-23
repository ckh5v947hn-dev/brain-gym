'use strict';
/* 3.1: the look (color themes that open with stars), more players on one device, and the numbers of the share card.
   The screens are in v31ui.js and in the settings window (ui.js).

   The theme is a setting, so it stays on this device and belongs to the player.
   Players: Store.data is always the progress of the player who plays now. The others wait in Store.data.people.data,
   each as a whole copy of their progress. Sync belongs to the player who switched it on: it travels with their progress. */

const THEMES = [
  { id: '', name: 'Midnight', need: 0, bg: '#0a0c16', card: '#151930', acc: '#8f7bff' },
  { id: 'ocean', name: 'Ocean', need: 5, bg: '#06121b', card: '#0e2433', acc: '#3fc8ea' },
  { id: 'forest', name: 'Forest', need: 15, bg: '#07120d', card: '#11261c', acc: '#7fdc6c' },
  { id: 'sunset', name: 'Sunset', need: 30, bg: '#160b12', card: '#2b1723', acc: '#ff8f5e' },
  { id: 'day', name: 'Daylight', need: 45, bg: '#f2f3fa', card: '#ffffff', acc: '#6d58e6', light: true },
  { id: 'graphite', name: 'Graphite', need: 60, bg: '#0c0c0f', card: '#1a1a1f', acc: '#6aa5ff' },
  { id: 'rose', name: 'Rose', need: 90, bg: '#170a15', card: '#2b1527', acc: '#ff7fc6' },
  { id: 'royal', name: 'Royal', need: 150, bg: '#110d05', card: '#241c0c', acc: '#ffcf5a' },
];
const Look = {
  of: id => THEMES.find(t => t.id === id) || THEMES[0],
  open: t => Store.stars() >= t.need,
  /* the theme in use: the chosen one while it is open, else the first */
  cur() { const t = this.of((Store.data.settings && Store.data.settings.theme) || ''); return this.open(t) ? t : THEMES[0]; },
  set(id) {
    const t = this.of(id);
    if (t.id !== id || !this.open(t)) return false;
    Store.data.settings.theme = t.id; Store.save(true); this.apply();
    return true;
  },
  count() { return THEMES.filter(t => this.open(t)).length; },
  /* the next one to earn, or null */
  next() { return THEMES.find(t => !this.open(t)) || null; },
  apply() {
    if (typeof document === 'undefined') return;
    const t = this.cur(), root = document.documentElement;
    if (t.id) root.dataset.theme = t.id; else delete root.dataset.theme;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t.bg);
  },
};

const People = {
  MAX: 4, LEN: 14,
  box() { const b = Store.data.people; return b && Array.isArray(b.all) && b.all.length ? b : { cur: 0, all: [{ id: 0, name: '' }], data: {} }; },
  clean: name => String(name || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 14),
  list() { const b = this.box(); return b.all.map((p, i) => ({ id: p.id, name: p.name || `Player ${i + 1}`, cur: p.id === b.cur })); },
  many() { return this.box().all.length > 1; },
  full() { return this.box().all.length >= this.MAX; },
  name() { const me = this.list().find(p => p.cur); return me ? me.name : ''; },
  /* the name a card or a friend may see: only one the player typed */
  shown() { const b = this.box(), me = b.all.find(p => p.id === b.cur); return (me && me.name) || (Store.data.settings && Store.data.settings.name) || ''; },
  taken(name, but) { const n = name.toLowerCase(); return this.list().some(p => p.id !== but && p.name.toLowerCase() === n); },
  rename(id, name) {
    const b = this.box(), n = this.clean(name), p = b.all.find(x => x.id === id);
    if (!p || !n || this.taken(n, id)) return false;
    p.name = n; Store.data.people = b; Store.save(true);
    return true;
  },
  /* puts the progress of the player who plays now away and takes out another one (null = a new, empty one) */
  swap(b, id) {
    const mine = Object.assign({}, Store.data); delete mine.people;
    b.data[b.cur] = JSON.parse(JSON.stringify(mine));
    const next = b.data[id] || null; delete b.data[id];
    b.cur = id;
    Store.data = Store.fresh(next ? JSON.parse(JSON.stringify(next)) : null);
    Store.data.people = b;
    if (typeof Sync !== 'undefined') { clearTimeout(Sync.timer); Sync.again = false; Sync.status = Sync.on() ? 'busy' : 'off'; }
    Store.save(true);
    if (typeof Sync !== 'undefined') Sync.kick(600);
    Look.apply();
  },
  add(name) {
    const b = this.box(), n = this.clean(name);
    if (!n || b.all.length >= this.MAX || this.taken(n)) return false;
    const id = Math.max(...b.all.map(p => p.id)) + 1;
    b.all.push({ id, name: n });
    this.swap(b, id);
    Store.data.settings.name = n; Store.save(true);
    return true;
  },
  to(id) {
    const b = this.box();
    if (id === b.cur || !b.all.some(p => p.id === id)) return false;
    this.swap(b, id);
    return true;
  },
  /* takes a player who is not playing now off this device, with all their progress */
  remove(id) {
    const b = this.box();
    if (id === b.cur || !b.all.some(p => p.id === id)) return false;
    b.all = b.all.filter(p => p.id !== id); delete b.data[id];
    Store.data.people = b.all.length > 1 || b.all[0].name ? b : null;
    Store.save(true);
    return true;
  },
};

/* the share card: what stands on it. Nothing here is sent anywhere; the player saves or shares the picture themself */
const Card = {
  W: 1080, H: 1350,
  data() {
    const s = Store.data, t = s.totals, r = Rate.now(), ready = Rate.ready();
    const week = [0, 1, 2, 3, 4, 5, 6].map(i => s.days[dayPlus(i - 6)] || 0);
    const letters = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = new Date(); d.setDate(d.getDate() + i - 6); return 'SMTWTFS'[d.getDay()]; });
    return {
      name: People.shown(), rating: ready ? r.r : null, title: ready ? Rate.name(r.r) : Store.rank().name,
      streak: Store.streak(), stars: Store.stars(), tricks: tricksLearned() + (typeof Think !== 'undefined' ? Think.learned() : 0) + (typeof Memo !== 'undefined' ? Memo.learned() : 0),
      sums: t.answered, right: t.answered ? Math.round(t.correct / t.answered * 100) : 0, week, letters, rounds: week.reduce((a, b) => a + b, 0),
    };
  },
  /* the four small numbers under the big one */
  tiles(d) {
    return [[String(d.streak), d.streak === 1 ? 'day in a row' : 'days in a row'], [String(d.stars), d.stars === 1 ? 'star' : 'stars'], [String(d.tricks), d.tricks === 1 ? 'trick learned' : 'tricks learned'], [d.sums ? d.right + '%' : '0', d.sums ? 'right' : 'sums yet']];
  },
  big(d) { return d.rating === null ? { v: String(d.stars), l: 'STARS' } : { v: String(d.rating), l: 'MIND RATING' }; },
  line(d) { return d.sums ? `${d.sums.toLocaleString('en-US')} sum${d.sums === 1 ? '' : 's'} solved in my head` : 'Just getting started'; },
  /* draws it; t = the theme (colors) */
  draw(cv, d, t) {
    const W = this.W, H = this.H, g = cv.getContext('2d'), light = !!t.light, ink = light ? '#141833' : '#f3f4fb', soft = light ? '#5c6388' : '#979ec0', F = 'ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    cv.width = W; cv.height = H;
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
    const text = (s, x, y, size, weight, color, align = 'center') => { g.font = `${weight} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    glow(120, -60, 900, t.acc, light ? 0.22 : 0.34); glow(W + 80, 260, 760, '#35a0ff', light ? 0.12 : 0.2); glow(W / 2, H + 160, 820, '#ff6fb1', light ? 0.1 : 0.14);
    /* the name of the app, top left */
    const lg = g.createLinearGradient(80, 80, 168, 168); lg.addColorStop(0, t.acc); lg.addColorStop(1, '#4da3ff');
    g.fillStyle = lg; rr(80, 80, 88, 88, 26); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(124 - Math.cos(a) * 24, 124 - Math.sin(a) * 24); g.lineTo(124 + Math.cos(a) * 24, 124 + Math.sin(a) * 24); g.stroke(); }
    text('Brain Gym', 194, 142, 50, 780, ink, 'left');
    if (d.name) text(d.name, W - 80, 140, 40, 650, soft, 'right');
    /* the big number */
    const b = this.big(d);
    text(b.l, W / 2, 330, 34, 760, t.acc);
    text(b.v, W / 2, 560, b.v.length > 4 ? 210 : 250, 800, ink);
    g.font = `720 44px ${F}`; const tw = g.measureText(d.title).width + 76;
    g.fillStyle = t.acc; g.globalAlpha = light ? 0.16 : 0.2; rr(W / 2 - tw / 2, 608, tw, 84, 42); g.fill(); g.globalAlpha = 1;
    text(d.title, W / 2, 665, 44, 720, light ? ink : '#fff');
    /* four small numbers */
    const tiles = this.tiles(d), tw2 = 215, gap = 20, x0 = (W - (tw2 * 4 + gap * 3)) / 2;
    tiles.forEach(([v, l], i) => {
      const x = x0 + i * (tw2 + gap);
      g.fillStyle = t.card; g.globalAlpha = light ? 0.92 : 0.86; rr(x, 760, tw2, 190, 34); g.fill(); g.globalAlpha = 1;
      text(v, x + tw2 / 2, 860, v.length > 4 ? 56 : 70, 780, ink);
      text(l, x + tw2 / 2, 908, 25, 600, soft);
    });
    /* the last seven days */
    const top = Math.max(3, ...d.week), bw = 76, bg2 = 44, bx = (W - (bw * 7 + bg2 * 6)) / 2;
    text('THE LAST 7 DAYS', W / 2, 1020, 26, 740, soft);
    d.week.forEach((n, i) => {
      const x = bx + i * (bw + bg2), h = n ? 26 + Math.round(n / top * 104) : 12;
      g.fillStyle = n ? t.acc : soft; g.globalAlpha = n ? 1 : 0.3; rr(x, 1180 - h, bw, h, Math.min(20, h / 2)); g.fill(); g.globalAlpha = 1;
      text(d.letters[i], x + bw / 2, 1224, 26, 680, soft);
    });
    text(this.line(d), W / 2, 1294, 32, 640, soft);
  },
};
