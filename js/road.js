'use strict';
/* Today's lesson: one road through every small lesson of the app (math tricks, puzzle tricks, memory, rounding), one lesson a day.
   Do you still know it? A lesson that was learned comes back after 3 days, and then once more a week later, with one quick question.
   An item of the road: { k: t math trick, p puzzle trick, m memory lesson, a rounding lesson, id, name, where, color, icon }.
   No screen code here. The screens are in newui.js. */

const ROAD_C = '#ffb454', KNOW_C = '#6ee7a8';
const Road = {
  list: null,
  /* the four kinds take turns, so that each of them is spread over the whole road. It starts with a math trick. */
  all() {
    if (this.list) return this.list;
    const L = [
      TRICKS.map(t => ({ k: 't', id: t.id, name: t.name, where: 'Math trick', color: TRICK_GROUPS[t.g].color, icon: 'bulb' })),
      GAMES.filter(G => THINK[G.id]).flatMap(G => THINK[G.id].map(t => ({ k: 'p', id: `${G.id}:${t.id}`, name: t.name, where: `Trick for ${G.name}`, color: G.color, icon: G.icon }))),
      MEMO.flatMap(M => M.lessons.map(l => ({ k: 'm', id: `${M.id}:${l.id}`, name: l.name, where: `Memory: ${M.name}`, color: M.color, icon: M.icon }))),
      About.LESSONS.map(l => ({ k: 'a', id: l.id, name: l.name, where: 'Rough answers', color: ABOUT_C, icon: 'approx' })),
    ], at = [0, 0, 0, 0], out = [];
    for (;;) {
      let best = -1, low = 9;
      L.forEach((l, i) => { const v = (at[i] + (i ? 0.5 : 0.4)) / l.length; if (at[i] < l.length && v < low - 1e-9) { low = v; best = i; } });
      if (best < 0) break;
      out.push(L[best][at[best]++]);
    }
    return (this.list = out);
  },
  ok(it) {
    const [a, b] = it.id.split(':');
    return it.k === 't' ? trickLearned(it.id) : it.k === 'p' ? Think.got(a, b) : it.k === 'm' ? Memo.got(a, b) : About.got(it.id);
  },
  total() { return this.all().length; },
  count() { return this.all().filter(it => this.ok(it)).length; },
  next() { return this.all().find(it => !this.ok(it)) || null; },
  /* rl:day holds today and how many lessons were known at the first look of today, in one number that only grows */
  look() { const d = dayNo() + 1; if (!stampIsToday(Math.floor(Store.markOf('rl:day') / 200))) Store.mark('rl:day', d * 200 + Math.min(199, this.count())); },
  doneToday() { const m = Store.markOf('rl:day'); return stampIsToday(Math.floor(m / 200)) && this.count() > m % 200; },
  /* the part of the road around today: the last two that are known, then the next ones */
  near(n = 6) {
    const l = this.all(), at = l.findIndex(it => !this.ok(it)), from = at < 0 ? l.length : at, was = l.slice(0, from).filter(it => this.ok(it)).slice(-2), to = l.slice(from).filter(it => !this.ok(it)).slice(0, n);
    return { items: [...was, ...to], rest: l.filter(it => !this.ok(it)).length - to.length };
  },
};

const Know = {
  GAP: [3, 7], MAX: 5,
  key: it => `kn:${it.k}:${it.id}`,
  /* the day it was learned or last asked, and how often it came back already: 0, 1, or 2 = it stays */
  of(it) { const m = Store.markOf(this.key(it)); return { day: Math.floor(m / 10), stage: m % 10, any: m > 0 }; },
  /* every lesson that is known gets its day. What was learned before this version starts counting today. */
  stamp() { const d = dayNo() + 1; let n = 0; Road.all().forEach(it => { if (Road.ok(it) && !Store.markOf(this.key(it)) && Store.mark(this.key(it), d * 10)) n++; }); return n; },
  dueDay(it) { const s = this.of(it); return s.any && s.stage < 2 ? s.day + this.GAP[s.stage] : null; },
  /* what comes back today, the longest wait first */
  due() { const d = dayNo() + 1; return Road.all().filter(it => Road.ok(it)).map(it => ({ it, on: this.dueDay(it) })).filter(x => x.on !== null && x.on <= d).sort((a, b) => a.on - b.on).map(x => x.it); },
  /* kd:n holds today and how many were asked today, in one number that only grows */
  asked() { const m = Store.markOf('kd:n'); return stampIsToday(Math.floor(m / 10)) ? m % 10 : 0; },
  today() { return this.due().slice(0, Math.max(0, this.MAX - this.asked())); },
  /* in how many days the next one comes back, or null */
  wait() { const d = dayNo() + 1, l = Road.all().filter(it => Road.ok(it)).map(it => this.dueDay(it)).filter(v => v !== null); return l.length ? Math.max(0, Math.min(...l) - d) : null; },
  /* still known: it moves on. Forgotten: the same wait once more. */
  tick() { const m = Store.markOf('kd:n'), d = stampIsToday(Math.floor(m / 10)) ? Math.floor(m / 10) : dayNo() + 1; Store.mark('kd:n', d * 10 + Math.min(9, this.asked() + 1)); },
  pass(it) { this.tick(); Store.mark(this.key(it), (dayNo() + 1) * 10 + Math.min(2, this.of(it).stage + 1)); Store.save(); },
  fail(it) { this.tick(); Store.mark(this.key(it), (dayNo() + 1) * 10 + this.of(it).stage); Store.save(); },
  kept() { return Road.all().filter(it => this.of(it).stage >= 2).length; },
  /* what to say after a question */
  after(it, ok) { const s = this.of(it); return ok ? (s.stage >= 2 ? 'It sits. This one will not come back.' : 'It comes back once more, in a week.') : `It comes back in ${this.GAP[Math.min(1, s.stage)]} days.`; },
};

/* once a day, when the home page opens */
function roadTick() { const a = Store.markOf('rl:day'); Road.look(); if (Know.stamp() || Store.markOf('rl:day') !== a) Store.save(); }
