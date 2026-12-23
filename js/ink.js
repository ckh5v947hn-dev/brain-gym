'use strict';
/* 3.1: write the answer with a finger. The player draws digits in a field, the app reads them and types them into the answer.
   It compares what was drawn with a few ways of writing each digit (as clouds of points, so the order and the direction
   of the strokes do not matter). Several digits side by side are split where there is a gap. Nothing leaves the device. */
const Ink = {
  N: 40, LIMIT: 0.17, WAIT: 560, THIN: 0.45, LONG: 6.5, W_LONG: 0.03, W_ENDS: 0.06, ONE: 0.42,
  arc(cx, cy, rx, ry, a0, a1, n = 14) { const out = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return out; },
  /* ways people write each digit: a list of strokes, each a line through points (x to the right, y down) */
  shapes() {
    const A = this.arc.bind(this);
    return {
      0: [[A(.5, .5, .3, .5, -90, 270, 20)], [A(.5, .5, .2, .5, -90, 270, 20)], [A(.5, .5, .42, .5, -90, 270, 20)]],
      1: [[[[.5, 0], [.5, 1]]], [[[.28, .3], [.55, 0], [.55, 1]]], [[[.3, .28], [.55, 0], [.55, 1]], [[.3, 1], [.8, 1]]], [[[.62, 0], [.4, 1]]], [[[.2, .38], [.6, 0], [.6, 1]]]],
      2: [[[[.2, .22], [.35, .05], [.55, 0], [.75, .08], [.82, .25], [.75, .45], [.5, .7], [.2, 1], [.85, 1]]],
        [[[.2, .2], [.4, .02], [.65, .02], [.8, .2], [.72, .45], [.2, 1], [.85, 1]]],
        [[[.2, .25], [.4, .03], [.68, .05], [.76, .28], [.6, .55], [.3, .8], [.15, .95], [.32, .86], [.55, .93], [.85, 1]]]],
      3: [[[[.2, .08], [.5, 0], [.75, .1], [.78, .28], [.6, .45], [.4, .5], [.65, .55], [.8, .72], [.75, .92], [.5, 1], [.2, .92]]],
        [[[.2, 0], [.8, 0], [.45, .4], [.7, .5], [.8, .72], [.7, .93], [.45, 1], [.2, .9]]],
        [[...A(.45, .25, .3, .25, -120, 90, 8), ...A(.45, .75, .34, .25, -90, 120, 8)]]],
      4: [[[[.6, 0], [.15, .65], [.9, .65]], [[.65, .3], [.65, 1]]], [[[.7, 1], [.7, 0], [.15, .65], [.9, .65]]], [[[.25, 0], [.2, .55], [.85, .55]], [[.7, 0], [.7, 1]]], [[[.3, 0], [.18, .5], [.8, .5]], [[.62, .2], [.62, 1]]]],
      5: [[[[.75, 0], [.3, 0], [.25, .42], [.5, .36], [.75, .48], [.82, .7], [.7, .92], [.45, 1], [.2, .9]]],
        [[[.3, 0], [.25, .42], [.5, .36], [.75, .48], [.82, .7], [.7, .92], [.45, 1], [.2, .9]], [[.3, 0], [.8, 0]]],
        [[[.78, 0], [.32, 0], [.28, .4], ...A(.48, .68, .32, .3, -110, 150, 9)]]],
      6: [[[[.7, .02], [.45, .15], [.28, .4], [.2, .68], [.3, .92], [.5, 1], [.72, .9], [.78, .7], [.65, .55], [.45, .52], [.25, .65]]],
        [[[.65, 0], [.4, .2], [.25, .5], ...A(.5, .72, .27, .28, 180, -180, 14)]],
        [[[.75, .08], [.55, 0], [.35, .12], [.22, .4], [.2, .7], ...A(.5, .74, .28, .26, 170, -190, 12)]]],
      7: [[[[.15, 0], [.85, 0], [.4, 1]]], [[[.15, 0], [.85, 0], [.4, 1]], [[.35, .5], [.78, .5]]], [[[.15, .15], [.15, 0], [.85, 0], [.4, 1]]], [[[.15, .02], [.85, 0], [.6, .45], [.48, 1]]]],
      8: [[[[.5, .5], [.28, .3], [.3, .1], [.5, 0], [.7, .1], [.72, .3], [.5, .5], [.25, .72], [.3, .93], [.5, 1], [.72, .93], [.75, .72], [.5, .5]]],
        [[A(.5, .25, .22, .25, 90, 450, 12), A(.5, .75, .27, .25, -90, 270, 12)].flat()],
        [[[.72, .12], [.5, 0], [.3, .1], [.3, .3], [.5, .47], [.72, .68], [.72, .9], [.5, 1], [.28, .9], [.28, .7], [.5, .47], [.7, .3], [.72, .12]]]],
      9: [[[[.75, .3], [.6, .05], [.4, 0], [.25, .15], [.25, .35], [.45, .48], [.7, .4], [.78, .2], [.75, .6], [.7, 1]]],
        [[[.75, .3], [.6, .05], [.4, 0], [.25, .15], [.25, .35], [.45, .48], [.7, .4], [.78, .2], [.75, .6], [.65, .88], [.45, 1], [.25, .92]]],
        [[...A(.48, .27, .26, .27, 0, -360, 14), [.74, .27], [.72, .65], [.66, 1]]]],
    };
  },
  box(strokes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of strokes) for (const [x, y] of s) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  },
  len(s) { let l = 0; for (let i = 1; i < s.length; i++) l += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return l; },
  /* the same number of points for every drawing, spread evenly along the strokes, in a box of size 1 around its middle */
  cloud(strokes) {
    const N = this.N, lens = strokes.map(s => this.len(s)), total = lens.reduce((a, b) => a + b, 0), pts = [];
    if (total <= 0) return null;
    strokes.forEach((s, k) => {
      const n = Math.max(2, Math.round(N * lens[k] / total)), step = lens[k] / (n - 1);
      if (lens[k] <= 0) { pts.push(s[0].slice()); return; }
      let d = 0, want = 0; pts.push(s[0].slice());
      for (let i = 1; i < s.length; i++) {
        const seg = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
        while (seg > 0 && want + step <= d + seg + 1e-9) { want += step; const t = (want - d) / seg; pts.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t]); }
        d += seg;
      }
    });
    /* every digit is stretched to the same box, so a narrow 3 and a wide 3 look alike. Very thin ones (a 1) stay thin */
    const b = this.box([pts]), h = b.h || 1, w = Math.max(b.w, h * this.THIN), tall = Math.max(h, b.w * this.THIN), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    return pts.map(([x, y]) => [(x - cx) / w, (y - cy) / tall]);
  },
  /* how far two clouds are apart: every point looks for the nearest point of the other one */
  apart(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      let best = Infinity;
      for (let j = 0; j < b.length; j++) { const d = (a[i][0] - b[j][0]) ** 2 + (a[i][1] - b[j][1]) ** 2; if (d < best) best = d; }
      sum += Math.sqrt(best);
    }
    return sum / a.length;
  },
  far(a, b) { return Math.max(this.apart(a, b), this.apart(b, a)); },
  /* two more things about a drawing: how long the line is (in heights of the digit), and for one stroke how far its two ends are apart.
     They tell an 8 from a 3 (closed or open) and a scribble from a digit */
  facts(strokes) {
    const b = this.box(strokes), size = Math.max(b.h, b.w) || 1, one = strokes.length === 1 ? strokes[0] : null;
    return { long: strokes.reduce((a, s) => a + this.len(s), 0) / size, ends: one ? Math.hypot(one[0][0] - one[one.length - 1][0], one[0][1] - one[one.length - 1][1]) / size : -1, thin: b.h > 0 ? b.w / b.h : 9 };
  },
  known() {
    if (this._k) return this._k;
    const sh = this.shapes(), out = [];
    for (const d of Object.keys(sh)) for (const s of sh[d]) out.push({ d, c: this.cloud(s), f: this.facts(s) });
    return (this._k = out);
  },
  /* one digit: { d, score (0 = the same) } or null */
  digit(strokes) {
    const c = this.cloud(strokes);
    if (!c) return null;
    const f = this.facts(strokes), best = {};
    if (f.long > this.LONG) return null;                                          // a scribble
    for (const k of this.known()) {
      let v = this.far(c, k.c) + this.W_LONG * Math.min(1.5, Math.abs(f.long - k.f.long));
      if (f.ends >= 0 && k.f.ends >= 0) v += this.W_ENDS * Math.abs(f.ends - k.f.ends);
      if (best[k.d] === undefined || v < best[k.d]) best[k.d] = v;
    }
    const order = Object.keys(best).sort((x, y) => best[x] - best[y]);
    let d = order[0];
    if (strokes.length === 1 && f.thin < 0.2) d = '1';                            // a plain line down
    else if ((d === '7' || d === '1') && (order[1] === '7' || order[1] === '1') && strokes.length === 1) d = f.thin < this.ONE ? '1' : '7';     // a 1 with a flag is narrow, a 7 is wide
    return { d, score: best[d] };
  },
  /* everything in the field: strokes → "407", "3.5" ... or null when something cannot be read. H = the height of the field */
  read(strokes, H, dot = true) {
    const live = strokes.filter(s => s && s.length), items = live.map(s => ({ s, b: this.box([s]) })).sort((p, q) => p.b.x0 - q.b.x0);
    const small = it => it.b.w < H * 0.11 && it.b.h < H * 0.11, groups = [];
    for (const it of items) {
      const g = groups[groups.length - 1];
      if (g && !small(it) && !g.dot && it.b.x0 <= g.x1 + H * 0.035) { g.list.push(it.s); g.x1 = Math.max(g.x1, it.b.x1); }
      else groups.push({ list: [it.s], x1: it.b.x1, dot: small(it) });
    }
    let out = '';
    for (const g of groups) {
      if (g.dot) { if (dot && out && !out.includes('.')) out += '.'; continue; }
      const b = this.box(g.list);
      if (Math.max(b.w, b.h) < H * 0.2) return null;                              // too small to be a digit
      const r = this.digit(g.list);
      if (!r || r.score > this.LIMIT) return null;
      out += r.d;
    }
    return out && !out.endsWith('.') ? out : out.replace(/\.$/, '') || null;
  },

  /* the writing field in the keypad. P = the keypad (ui.js) */
  field(el, P, o = {}) {
    const cv = el.querySelector('canvas'), hint = el.querySelector('.ink-h'), g = cv.getContext('2d');
    let strokes = [], cur = null, timer = 0, W = 0, H = 0;
    const size = () => { const r = el.getBoundingClientRect(), k = window.devicePixelRatio || 1; W = r.width; H = r.height; cv.width = Math.round(W * k); cv.height = Math.round(H * k); g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = getComputedStyle(el).color; };
    const wipe = () => { strokes = []; cur = null; g.clearRect(0, 0, W, H); };
    const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const say = t => { hint.textContent = t; el.classList.toggle('empty', true); };
    const done = () => {
      clearTimeout(timer); timer = 0;
      if (!strokes.length) return;
      const text = Ink.read(strokes, H, o.dot !== false);
      wipe();
      if (text === null) { say('Could not read that. Write it again'); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); if (typeof sfx === 'function') sfx('bad'); return; }
      say('Write the answer here');
      const gen = P.gen;
      for (const ch of text) { if (P.gen !== gen) break; P.press(ch); }      // a right answer may already have gone on to the next sum
    };
    el.addEventListener('pointerdown', e => {
      if (P.locked || P.hold) return;
      e.preventDefault(); clearTimeout(timer);
      if (!strokes.length) size();
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      el.classList.remove('empty', 'no');
      cur = [at(e)]; strokes.push(cur);
      g.beginPath(); g.arc(cur[0][0], cur[0][1], 2.5, 0, 7); g.fillStyle = g.strokeStyle; g.fill();
    });
    el.addEventListener('pointermove', e => {
      if (!cur) return;
      const p = at(e), q = cur[cur.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 2) return;
      g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); g.stroke();
      cur.push(p);
    });
    const up = () => { if (!cur) return; cur = null; clearTimeout(timer); timer = setTimeout(done, Ink.WAIT); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return { flush: done, wipe: () => { clearTimeout(timer); wipe(); el.classList.add('empty'); }, pending: () => strokes.length > 0 };
  },
};
